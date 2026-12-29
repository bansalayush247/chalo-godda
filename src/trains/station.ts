import * as THREE from 'three';
import { board, Buffer, canvas, FONT, texture } from '../city';
import { CLIP, glow, Kit, type V3 } from '../models';
import type { Play } from '../play';
import { inRing } from '../world';
import type { P3, Tracks, Way } from './line';

/** Height of the platforms above the rails. */
export const RISE = 0.84;
/** From the middle of a track to the platform edge. */
export const EDGE = 1.76;
const BRIDGE_Z = -92;
const SPAN = 6;

export interface Seat { x: number; y: number; z: number; h: number }
export interface Platforms {
  /** West and east edge of a platform at z. */
  edges: (plat: 0 | 1, z: number) => [number, number];
  /** Height of the platform at z, ramps left out. */
  top: (z: number) => number;
  /** The platform beside each track: its number, the side of the track it is on (1 east, -1 west). */
  side: { plat: 0 | 1; east: 1 | -1 }[];
  seats: Seat[];
  lamps: P3[];
  /** Way down to the forecourt. */
  exits: P3[];
  stall: { x: number; y: number; z: number; h: number };
  range: [number, number][];
}

const CEMENT = '#b8b2a5';
const pavers = (): THREE.CanvasTexture => {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#857e72';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const v = ((i * 7 + j * 13) % 5) * 4;
    g.fillStyle = (i + j) % 4 === 0 ? `rgb(${164 - v},${108 - v},${92 - v})` : `rgb(${182 - v},${176 - v},${164 - v})`;
    g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);
  }
  g.fillStyle = 'rgba(60,50,40,.16)';
  for (let i = 0; i < 260; i++) g.fillRect((i * 97) % 256, (i * 61) % 256, 2 + (i % 5), 2);
  return texture(c);
};
const own = (map: THREE.Texture, lit = false): THREE.Material => {
  const m = lit ? new THREE.MeshBasicMaterial({ map, clippingPlanes: CLIP }) : new THREE.MeshLambertMaterial({ map, clippingPlanes: CLIP });
  m.userData.own = true;
  return m;
};

/** The yellow board every Indian station has; the height above the sea stays blank because we do not know it. */
function nameplate(): THREE.Material {
  const [c, g] = canvas(512, 288);
  g.fillStyle = '#f2c81d';
  g.fillRect(0, 0, 512, 288);
  g.strokeStyle = g.fillStyle = '#15130f';
  g.lineWidth = 7;
  g.strokeRect(9, 9, 494, 270);
  g.textAlign = 'center';
  g.font = `700 104px ${FONT}`;
  g.fillText('गोड्डा', 256, 112);
  g.font = `700 74px ${FONT}`;
  g.fillText('GODDA', 256, 200);
  g.font = `600 22px ${FONT}`;
  g.fillText('समुद्र तल से ऊँचाई ................ मीटर', 256, 254);
  return own(texture(c, false));
}

/** Everything a passenger walks on or beside: platforms, footbridge, shelters and furniture. */
export function buildStation(play: Play, tracks: Tracks, indicator: THREE.Material, clock: THREE.Material): Platforms {
  const { world, scene, city } = play;
  const p: P3 = { x: 0, y: 0, z: 0 };
  /** The point of a track at a given z, by halving: z only falls on the way north. */
  const lane = (w: Way, z: number): P3 => { let [lo, hi] = [7000, w.len]; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (w.at(m, p).z > z) lo = m; else hi = m; } return w.at(lo, p); };
  const shapes = world.raw.marks.filter((m) => m.kind === 'platform').sort((a, b) => Math.max(...b.pts.filter((_, i) => i % 2 === 0)) - Math.max(...a.pts.filter((_, i) => i % 2 === 0)));
  const rims = shapes.map((s) => { const zs = s.pts.filter((_, i) => i % 2); return [Math.min(...zs) + 0.5, Math.max(...zs) - 0.5] as [number, number]; });
  const east = (z: number): number => { const q = shapes[0].pts; let best = -1e9; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z) best = Math.max(best, q[i] + ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1])); return best; };
  const edges = (plat: 0 | 1, z: number): [number, number] => (plat === 0 ? [lane(tracks.ways[0], z).x + EDGE, Math.max(lane(tracks.ways[0], z).x + EDGE + 3, east(z))] : [lane(tracks.ways[2], z).x + EDGE, lane(tracks.ways[1], z).x - EDGE]);
  const top = (z: number): number => lane(tracks.ways[1], z).y + RISE;
  const RAMP = 13;
  const height = (plat: 0 | 1, z: number): number => {
    const [a, b] = rims[plat];
    const [x0, x1] = edges(plat, z);
    const low = Math.max(world.ground(x0, z), world.ground(x1, z)) + 0.04;
    return low + (top(z) - low) * Math.min(1, (z - a) / RAMP, (b - z) / RAMP);
  };
  const [floor, walls] = [new Buffer(), new Buffer()];
  const [white, yellow, pale, grey] = ['#ffffff', '#e9b913', '#e6e0d2', '#9f988b'].map((c) => new THREE.Color(c));
  for (const plat of [0, 1] as const) {
    const [a, b] = rims[plat];
    const n = Math.round((b - a) / SPAN);
    const row = Array.from({ length: n + 1 }, (_, i) => { const z = a + ((b - a) * i) / n; const [x0, x1] = edges(plat, z); return { z, x0, x1, y: height(plat, z) }; });
    const face = (out: Buffer, q: V3[], nx: number, ny: number, c: THREE.Color, scale: number): void => { const v = q.map(([x, y, z]) => out.vert(x, y, z, nx, ny, 0, ny ? x / scale : y / scale, z / scale, c)); out.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
    for (let i = 0; i < n; i++) {
      const [r, s] = [row[i], row[i + 1]];
      const band = (f0: (q: typeof r) => number, f1: (q: typeof r) => number, c: THREE.Color, up: number, out = floor): void => face(out, [[f0(r), r.y + up, r.z], [f0(s), s.y + up, s.z], [f1(s), s.y + up, s.z], [f1(r), r.y + up, r.z]], 0, 1, c, 2.4);
      band((q) => q.x0, (q) => q.x1, white, 0);
      const both = plat ? [0, 1] : [0];
      for (const e of both) {
        const o = (d: number) => (q: typeof r): number => (e ? q.x1 - d : q.x0 + d);
        const put = (d0: number, d1: number, c: THREE.Color, up: number): void => (e ? band(o(d1), o(d0), c, up, walls) : band(o(d0), o(d1), c, up, walls));
        put(-0.05, 0.5, i % 2 ? pale : yellow, 0.014);
        put(0.95, 1.3, yellow, 0.016);
      }
      const wall = (x: (q: typeof r) => number, nx: number): void => { const low = (q: typeof r): number => world.ground(x(q), q.z) - 0.6; const v: V3[] = [[x(r), low(r), r.z], [x(s), low(s), s.z], [x(s), s.y, s.z], [x(r), r.y, r.z]]; face(walls, nx > 0 ? [v[1], v[0], v[3], v[2]] : v, nx, 0, grey, 3); };
      wall((q) => q.x0, -1);
      wall((q) => q.x1, 1);
      world.raise({ pts: [r.x0, r.z, r.x1, r.z, s.x1, s.z, s.x0, s.z], y: (_, z) => r.y + (s.y - r.y) * Math.min(1, Math.max(0, (z - r.z) / (s.z - r.z))), solid: true });
    }
    for (const [z, f] of [[a, -1], [b, 1]]) { const [x0, x1] = edges(plat, z); const y = height(plat, z); const v = [[x0, y - 1, z], [x1, y - 1, z], [x1, y, z], [x0, y, z]].map(([x, h, q]) => walls.vert(x, h, q, 0, 0, f, 0, 0, grey)); walls.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  }
  const flat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const pave = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: pavers() });
  const decks = new THREE.Group().add(floor.mesh(pave, false), walls.mesh(flat));
  scene.add(decks);
  city.streamed.push({ x: -2220, z: 40, far: 1700, o: decks });

  const [k, lit] = [new Kit(), new Kit()];
  const seats: Seat[] = [];
  const lamps: P3[] = [];
  const poles: [number, number, number, number, number][] = [];
  const near = (plat: 0 | 1, z: number, f: number): [number, number, number] => { const [x0, x1] = edges(plat, z); return [x0 + (x1 - x0) * f, height(plat, z), z]; };
  const steel = '#7f8a90';

  /** A gull-wing shelter on paired posts, open on all sides. */
  const shelter = (x: number, z0: number, z1: number, w: number, roof: string, post: string, style: number): void => {
    const n = Math.max(2, Math.round((z1 - z0) / 7));
    for (let i = 0; i <= n; i++) {
      const z = z0 + 1 + ((z1 - z0 - 2) * i) / n;
      const y = top(z);
      if (style === 0) {
        k.cyl(0.11, 0.13, 3.9, post, x, y + 1.95, z, 10).box(0.44, 0.1, 0.44, CEMENT, x, y + 0.05, z);
        for (const s of [-1, 1]) k.box(w / 2 + 0.1, 0.09, 0.1, post, (s * w) / 4, 0, 0, [0, 0, s * 0.16], [x, y + 3.9, z]).box(1.3, 0.06, 0.06, post, s * 0.55, 0, 0, [0, 0, s * 0.75], [x, y + 3.1, z]);
        poles.push([x, z, 0.14, y, y + 4]);
      } else {
        for (const s of [-1, 1]) { k.box(0.16, 3.5, 0.16, post, x + (s * w) / 3, y + 1.75, z); poles.push([x + (s * w) / 3, z, 0.12, y, y + 4]); }
        k.box(w, 0.14, 0.12, post, x, y + 3.55, z).box(0.1, 0.62, 0.1, post, x, y + 3.85, z);
        for (const s of [-1, 1]) k.box(w / 2 + 0.2, 0.09, 0.09, post, (s * w) / 4, 0, 0, [0, 0, -s * 0.2], [x, y + 4.02, z]);
      }
      if (i < n) {
        const m = z + (z1 - z0 - 2) / n / 2;
        lit.cyl(0.02, 0.02, 1.2, '#f6fbff', 0, 0, 0, 6, [Math.PI / 2, 0, 0], [x, top(m) + 3.36, m]);
        k.box(0.09, 0.05, 1.26, '#e9e6dc', x, top(m) + 3.42, m);
        if (i % 2 === 0) lamps.push({ x, y: top(m) + 3.2, z: m });
      }
    }
    const [y, m, long] = [(top(z0) + top(z1)) / 2, (z0 + z1) / 2, z1 - z0];
    const tilt = Math.atan2(top(z0) - top(z1), long);
    for (const s of [-1, 1]) {
      const slope = style === 0 ? s * 0.16 : -s * 0.2;
      k.box(w / 2 + 0.35, 0.05, long + 0.6, roof, (s * w) / 4, 0, 0, [tilt, 0, slope], [x, y + (style === 0 ? 3.98 : 4.12), m]);
      for (let q = 0; q < Math.floor(long / 0.9); q++) k.box(w / 2 + 0.35, 0.03, 0.1, roof, (s * w) / 4, 0.035, -long / 2 + 0.5 + q * 0.9, [tilt, 0, slope], [x, y + (style === 0 ? 3.98 : 4.12), m]);
    }
  };
  for (const [index, style] of [[3127, 0], [3128, 0]]) {
    const b = world.buildings[index];
    if (!b || !inRing(b.cx, b.cz, b.pts)) continue;
    const zs = b.pts.filter((_, i) => i % 2);
    city.replace(index, new THREE.Group());
    world.remove(b);
    play.rooms.force.set(index, '-');
    if (b.place >= 0) city.signs.skip.add(world.raw.places[b.place].id);
    shelter(b.cx - 1.2, Math.min(...zs), Math.max(...zs), 7.4, index === 3127 ? '#8fa9b5' : '#b9c3c4', '#3f6a86', style);
  }
  shelter(near(1, -30, 0.5)[0], -62, -4, 7.2, '#a9683f', '#6d4a34', 1);
  shelter(near(1, 70, 0.5)[0], 46, 92, 6.6, '#7d9a86', '#3f5d4a', 0);

  const bench = (x: number, y: number, z: number, h: number, kind: number): void => {
    const turn: V3 = [0, -h, 0];
    if (kind === 0) {
      for (let i = 0; i < 3; i++) k.box(0.54, 0.05, 0.46, steel, (i - 1) * 0.58, 0.44, 0, turn, [x, y, z]).box(0.54, 0.46, 0.04, steel, (i - 1) * 0.58, 0.72, 0.25, turn, [x, y, z]);
      for (const s of [-0.7, 0.7]) k.box(0.06, 0.42, 0.44, '#54595c', s, 0.21, 0.02, turn, [x, y, z]);
      k.box(1.8, 0.05, 0.06, '#54595c', 0, 0.38, 0.05, turn, [x, y, z]);
    } else {
      k.box(1.9, 0.08, 0.5, '#7a3f38', 0, 0.45, 0, turn, [x, y, z]).box(1.9, 0.5, 0.08, '#8c4a41', 0, 0.76, 0.24, turn, [x, y, z]);
      for (const s of [-0.65, 0.65]) k.box(0.3, 0.42, 0.42, '#c9c0ae', s, 0.21, 0, turn, [x, y, z]);
    }
    for (const s of [-0.55, 0.05, 0.6]) seats.push({ x: x + Math.cos(h) * s, y, z: z + Math.sin(h) * s, h });
    world.block([{ x0: x - Math.cos(h) * 0.8, z0: z - Math.sin(h) * 0.8, x1: x + Math.cos(h) * 0.8, z1: z + Math.sin(h) * 0.8, r: 0.26, y0: y - 0.2, y1: y + 1 }]);
  };
  for (const [i, z] of [-120, -40, -24, -8, 8, 40, 108, 120, 132, 190].entries()) { const q = near(0, z, z > 90 && z < 140 ? 0.62 : 0.52); bench(q[0] + 1, q[1], q[2], -Math.PI / 2, i % 3 === 2 ? 1 : 0); }
  for (const [i, z] of [-120, -52, -40, -22, -10, 54, 66, 84, 150].entries()) for (const s of [-1, 1]) if (i % 3 || s > 0) { const q = near(1, z + s * 1.4, 0.5); bench(q[0] + s * 0.42, q[1], q[2], (s * Math.PI) / 2, i % 2); }

  const post = (plat: 0 | 1, z: number): void => {
    const [x, y] = near(plat, z, plat ? 0.5 : 0.72);
    k.cyl(0.07, 0.1, 5.4, '#4d6b7a', x, y + 2.7, z, 10).cyl(0.2, 0.24, 0.3, CEMENT, x, y + 0.15, z, 10).box(2.5, 0.07, 0.07, '#4d6b7a', x, y + 5.3, z);
    for (const s of [-1, 1]) { k.box(0.62, 0.09, 0.24, '#dcdad2', x + s * 1.3, y + 5.28, z); lit.box(0.54, 0.03, 0.18, '#fff3d6', x + s * 1.3, y + 5.22, z); }
    lamps.push({ x, y: y + 5, z });
    poles.push([x, z, 0.14, y, y + 5]);
  };
  for (const z of [-262, -226, -190, -154, 40, 78, 168, 204, 240, 276]) post(0, z);
  for (const z of [-190, -154, -72, 20, 118, 156, 194, 232, 270, 308, 340]) post(1, z);

  const plate = nameplate();
  const sign = (x: number, y: number, z: number, ry: number, w: number): void => {
    for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5625), plate); m.position.set(x + Math.sin(ry + s) * 0.07, y + 1.05 + w * 0.28, z + Math.cos(ry + s) * 0.07); m.rotation.y = ry + s; names.add(m); }
    k.box(w + 0.1, w * 0.5625 + 0.1, 0.12, '#d2a90f', 0, 0, 0, [0, ry, 0], [x, y + 1.05 + w * 0.28, z]);
    for (const s of [-1, 1]) k.box(0.14, 1.9, 0.14, '#c9c2b2', (s * w) / 2 - s * 0.2, 0.8, -0.1, [0, ry, 0], [x, y, z]);
    world.block([{ x0: x - Math.cos(ry) * w * 0.45, z0: z + Math.sin(ry) * w * 0.45, x1: x + Math.cos(ry) * w * 0.45, z1: z - Math.sin(ry) * w * 0.45, r: 0.12, y0: y - 0.2, y1: y + 2.4 }]);
  };
  const names = new THREE.Group();
  for (const [plat, z] of [[0, -240], [0, 270], [1, -186], [1, 330]] as [0 | 1, number][]) { const [x, y] = near(plat, z, 0.5); sign(x, y, z, 0, 3); }
  for (const [plat, z, f] of [[0, -138, 0.7], [0, 64, 0.8], [1, 30, 0.5]] as [0 | 1, number, number][]) { const [x, y] = near(plat, z, f); sign(x, y, z, Math.PI / 2, 3.4); }

  /** Two sided display hanging from a shelter. */
  const hang = (x: number, z: number, m: THREE.Material, w: number, h: number, ry: number): void => {
    const y = top(z) + 3.05;
    for (const s of [0, Math.PI]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x + Math.sin(ry + s) * 0.09, y, z + Math.cos(ry + s) * 0.09); q.rotation.y = ry + s; names.add(q); }
    k.box(w + 0.08, h + 0.08, 0.16, '#1b1c1e', 0, 0, 0, [0, ry, 0], [x, y, z]);
    for (const s of [-1, 1]) k.box(0.03, 0.7, 0.03, '#4b4f52', (s * w) / 3, h / 2 + 0.3, 0, [0, ry, 0], [x, y, z]);
  };
  hang(near(0, -6, 0.5)[0], -6, indicator, 2.6, 0.65, 0);
  hang(near(1, -33, 0.5)[0], -33, indicator, 2.6, 0.65, 0);
  hang(near(0, 120, 0.55)[0], 120, clock, 0.9, 0.45, 0);
  hang(near(0, -28, 0.5)[0], -28, clock, 0.9, 0.45, 0);
  hang(near(1, 70, 0.5)[0], 70, clock, 0.9, 0.45, 0);

  const tap = (plat: 0 | 1, z: number, f: number): void => {
    const [x, y] = near(plat, z, f);
    k.box(1.1, 1.05, 2.4, '#dfe6e8', x, y + 0.52, z).box(1.4, 0.1, 2.7, '#5e8fae', x, y + 1.08, z).box(1, 0.5, 2.3, '#c3cfd4', x, y + 1.35, z).box(0.3, 0.12, 2.6, '#8a8f92', x - 0.7, y + 0.5, z);
    for (let i = 0; i < 4; i++) k.cyl(0.025, 0.025, 0.2, '#c9a24a', 0, 0, 0, 6, [0, 0, Math.PI / 2], [x - 0.62, y + 0.92, z - 0.9 + i * 0.6]).box(0.03, 0.08, 0.03, '#c9a24a', x - 0.72, y + 0.88, z - 0.9 + i * 0.6);
    for (const e of [-1, 1]) { const s = board('पीने का पानी', 'DRINKING WATER', 2, 1.9, 0.44); s.position.set(x + e * 0.05, y + 1.95, z); s.rotation.y = (-e * Math.PI) / 2; names.add(s); }
    k.box(0.05, 0.4, 0.05, steel, x, y + 1.7, z - 0.8).box(0.05, 0.4, 0.05, steel, x, y + 1.7, z + 0.8);
    world.block([{ x0: x, z0: z - 0.9, x1: x, z1: z + 0.9, r: 0.6, y0: y - 0.2, y1: y + 2 }]);
  };
  tap(0, 90, 0.8);
  tap(1, 106, 0.5);
  for (const [plat, z] of [[0, -60], [0, 32], [0, 112], [1, -14], [1, 78]] as [0 | 1, number][]) {
    const [x, y] = near(plat, z, plat ? 0.42 : 0.64);
    for (const [i, c] of ['#2f7d4a', '#2d62a8'].entries()) k.cyl(0.24, 0.2, 0.72, c, x, y + 0.5, z + i * 0.6, 10).ring(0.25, 0.03, '#d9d9d4', x, y + 0.86, z + i * 0.6, [Math.PI / 2, 0, 0]).box(0.04, 0.5, 0.04, '#54595c', x + 0.27, y + 0.25, z + i * 0.6);
  }
  const trolley = (x: number, y: number, z: number, ry: number, load: number): void => {
    const [t, q]: [V3, V3] = [[0, ry, 0], [x, y, z]];
    k.box(1, 0.07, 1.9, '#8a5a34', 0, 0.42, 0, t, q);
    for (const s of [-1, 1]) for (const e of [-0.65, 0.65]) k.add(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 12).rotateZ(Math.PI / 2), '#262626', s * 0.44, 0.19, e, t, q);
    k.box(0.05, 0.9, 0.05, '#4b4f52', -0.45, 0.85, 0.92, t, q).box(0.05, 0.9, 0.05, '#4b4f52', 0.45, 0.85, 0.92, t, q).box(0.95, 0.05, 0.05, '#4b4f52', 0, 1.28, 0.92, t, q);
    const stuff = ['#7a3a2a', '#2f4a6b', '#c9b48a', '#5a6a3f', '#8f8f94', '#a8542f'];
    for (let i = 0; i < load; i++) k.box(0.42 + (i % 3) * 0.08, 0.3 + (i % 2) * 0.12, 0.5, stuff[i % 6], (i % 2 ? 0.24 : -0.24), 0.62 + Math.floor(i / 6) * 0.36, -0.6 + (Math.floor(i / 2) % 3) * 0.55, t, q);
    world.block([{ x0: x - Math.sin(ry) * 0.6, z0: z - Math.cos(ry) * 0.6, x1: x + Math.sin(ry) * 0.6, z1: z + Math.cos(ry) * 0.6, r: 0.5, y0: y - 0.2, y1: y + 1.4 }]);
  };
  for (const [plat, z, f, ry, n] of [[0, 30, 0.86, 0.1, 8], [0, 34, 0.86, 0.5, 0], [0, -118, 0.8, 1.2, 10], [1, 12, 0.5, 0.2, 5]] as [0 | 1, number, number, number, number][]) { const [x, y] = near(plat, z, f); trolley(x, y, z, ry, n); }
  for (const [plat, z, f] of [[0, -100, 0.92], [1, 100, 0.5]] as [0 | 1, number, number][]) {
    const [x, y] = near(plat, z, f);
    k.box(0.06, 1.3, 0.06, '#b3261e', x, y + 0.65, z - 0.8).box(0.06, 1.3, 0.06, '#b3261e', x, y + 0.65, z + 0.8).box(0.06, 0.06, 1.7, '#b3261e', x, y + 1.3, z);
    for (let i = 0; i < 4; i++) k.cyl(0.14, 0.1, 0.26, '#c9281f', x, y + 1.05, z - 0.6 + i * 0.4, 10);
  }

  const stall = { x: near(0, 12, 0.56)[0], y: top(12), z: 12, h: -Math.PI / 2 };
  bridge(play, k, lit, near, top, poles, steel);
  const exits: P3[] = [];
  /** Wide steps from the forecourt side up to platform 1. */
  for (const z of [20, -84]) {
    const [, x1] = edges(0, z);
    const [y, low] = [top(z), world.ground(x1 + 3, z)];
    const n = Math.ceil((y - low) / 0.16);
    const run = n * 0.32;
    for (let i = 0; i < n; i++) k.box(0.34, y - low + 0.4, 4.4, i % 2 ? '#b0aa9d' : '#bdb7aa', x1 + 0.16 + i * 0.32, y - (i + 1) * 0.16 - (y - low + 0.4) / 2 + 0.08, z);
    world.raise({ pts: [x1 - 0.3, z - 2.2, x1 + run + 0.3, z - 2.2, x1 + run + 0.3, z + 2.2, x1 - 0.3, z + 2.2], y: (x) => y - (y - low) * Math.min(1, Math.max(0, (x - x1) / run)) });
    for (const s of [-2.25, 2.25]) {
      k.box(run + 0.4, 0.06, 0.06, '#c9b23a', 0, 0, 0, [0, 0, -Math.atan2(y - low, run)], [x1 + run / 2, (y + low) / 2 + 1, z + s]);
      for (let i = 0; i <= 3; i++) k.box(0.05, 1, 0.05, '#c9b23a', x1 + (run * i) / 3, y - ((y - low) * i) / 3 + 0.5, z + s);
      world.block([{ x0: x1 + 0.1, z0: z + s, x1: x1 + run, z1: z + s, r: 0.05, y0: low - 0.2, y1: y + 0.6 }]);
    }
    exits.push({ x: x1 + run + 0.8, y: low, z });
    const s = board(z > 0 ? 'प्रवेश' : 'प्लेटफार्म', z > 0 ? 'ENTRANCE, PLATFORM 1' : 'PLATFORM 1, 2, 3', 3, 2.6, 0.6);
    s.position.set(x1 + 0.4, y + 2.75, z);
    s.rotation.y = -Math.PI / 2;
    names.add(s);
    for (const e of [-1.5, 1.5]) k.box(0.1, 3, 0.1, '#4d6b7a', x1 + 0.3, y + 1.5, z + e);
  }
  /** A low fence along the back of platform 1, open at the steps. */
  const [fa, fb] = rims[0];
  for (let z = fa + 14; z < fb - 14; z += 3) {
    if ([20, -84].some((g) => Math.abs(z + 1.5 - g) < 4)) continue;
    const [[, x], [, x2]] = [edges(0, z), edges(0, z + 3)];
    const [y, y2] = [top(z), top(z + 3)];
    k.box(0.09, 1.15, 0.09, '#d9d3c4', x - 0.12, y + 0.57, z);
    const [len, ry] = [Math.hypot(x2 - x, 3), Math.atan2(x2 - x, 3)];
    for (const h of [0.4, 0.75, 1.08]) k.box(0.05, 0.05, len, h > 1 ? '#3f6a86' : '#8fa0a8', 0, 0, 0, [0, ry, 0], [(x + x2) / 2 - 0.12, (y + y2) / 2 + h, z + 1.5]);
    world.block([{ x0: x - 0.12, z0: z, x1: x2 - 0.12, z1: z + 3, r: 0.06, y0: y - 0.2, y1: y + 1.1 }]);
  }
  for (const [x, z, r, y0, y1] of poles) world.block([{ x0: x, z0: z, x1: x, z1: z, r, y0, y1 }]);
  const solid = k.mesh();
  const shine = lit.mesh(glow);
  scene.add(solid, shine, names);
  city.roofs.add(solid);
  city.streamed.push({ x: -2222, z: 40, far: 1200, o: solid }, { x: -2222, z: 40, far: 1000, o: shine }, { x: -2222, z: 40, far: 420, o: names });
  return { edges, top, side: [{ plat: 0, east: 1 }, { plat: 1, east: -1 }, { plat: 1, east: 1 }], seats, lamps, exits, stall, range: rims };
}

/** The footbridge: two real stairs, a deck above the wires, rails and a roof. */
function bridge(play: Play, k: Kit, lit: Kit, near: (plat: 0 | 1, z: number, f: number) => [number, number, number], top: (z: number) => number, poles: [number, number, number, number, number][], steel: string): void {
  const { world } = play;
  const [wide, rise, half] = [2.5, 6, 1.35];
  const z = BRIDGE_Z;
  const [a, b] = [near(1, z, 0.5)[0], near(0, z, 0.62)[0]];
  const y = top(z) + rise;
  const [x0, x1] = [a - wide / 2 - 0.1, b + wide / 2 + 0.1];
  const rail = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number): void => { world.block([{ x0: ax, z0: az, x1: bx, z1: bz, r: 0.06, y0, y1 }]); };
  world.raise({ pts: [x0, z - half, x1, z - half, x1, z + half, x0, z + half], y: () => y });
  k.box(x1 - x0, 0.16, half * 2, '#a9a396', (x0 + x1) / 2, y - 0.08, z);
  for (const s of [-1, 1]) {
    k.box(x1 - x0, 0.36, 0.14, '#4d6b7a', (x0 + x1) / 2, y - 0.3, z + s * half);
    const n = Math.round((x1 - x0) / 1.9);
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      k.box(0.09, 2.6, 0.09, '#4d6b7a', x, y + 1.3, z + s * half);
      if (i < n) k.box(Math.hypot((x1 - x0) / n, 1.05), 0.05, 0.05, '#6d8a98', 0, 0, 0, [0, 0, (i % 2 ? 1 : -1) * Math.atan2(1.05, (x1 - x0) / n)], [x + (x1 - x0) / n / 2, y + 0.55, z + s * half]);
    }
    for (const h of [1.1, 2.6]) k.box(x1 - x0, 0.07, 0.08, '#4d6b7a', (x0 + x1) / 2, y + h, z + s * half);
    k.box(x1 - x0 + 0.6, 0.05, half + 0.4, '#9fb1b8', 0, 0, (s * half) / 2, [s * 0.22, 0, 0], [(x0 + x1) / 2, y + 2.82, z]);
    for (let i = 0; i < 24; i++) k.box(0.06, 0.03, half + 0.4, '#8ba0a8', 0, 0.04, (s * half) / 2, [s * 0.22, 0, 0], [x0 + ((x1 - x0) * (i + 0.5)) / 24, y + 2.82, z]);
  }
  rail(x0, z - half, x1, z - half, y - 0.3, y + 1.3);
  for (let i = 0; i < 4; i++) lit.box(0.9, 0.03, 0.1, '#f6fbff', x0 + ((x1 - x0) * (i + 0.5)) / 4, y + 2.6, z);
  rail(a + wide / 2, z + half, b - wide / 2, z + half, y - 0.3, y + 1.3);
  rail(x0, z - half, x0, z + half, y - 0.3, y + 1.3);
  rail(x1, z - half, x1, z + half, y - 0.3, y + 1.3);
  for (const x of [a, b]) {
    for (const e of [-1, 1]) for (const s of [-1, 1]) { k.cyl(0.16, 0.18, rise, '#8b9499', x + e * 1.05, y - rise / 2 - 0.1, z + s * 1.1, 10); poles.push([x + e * 1.05, z + s * 1.1, 0.2, y - rise, y - 1]); }
    const [from, tread, n, flat] = [z + half, 0.3, 18, 1.5];
    const step = (rise - (top(z) - top(z + 14))) / (n * 2);
    let [at, h] = [from, y];
    for (const part of [0, 1]) {
      const [z0, h0] = [at, h];
      for (let i = 0; i < n; i++) k.box(wide, 0.06, tread + 0.03, '#b3ad9f', x, h - step * (i + 1) + 0.0, at + tread * (i + 0.5)).box(wide, step, 0.03, '#8f897c', x, h - step * (i + 0.5), at + tread * i + 0.015);
      at += tread * n;
      h -= step * n;
      const [z1, h1] = [at, h];
      world.raise({ pts: [x - wide / 2, z0, x + wide / 2, z0, x + wide / 2, z1 + 0.05, x - wide / 2, z1 + 0.05], y: (_, q) => h0 + (h1 - h0) * Math.min(1, Math.max(0, (q - z0) / (z1 - z0))) });
      const [len, tilt] = [Math.hypot(z1 - z0, h1 - h0), Math.atan2(h0 - h1, z1 - z0)];
      for (const s of [-1, 1]) {
        const sx = x + (s * wide) / 2;
        k.box(0.08, 0.34, len, '#4d6b7a', 0, 0, 0, [tilt, 0, 0], [sx, (h0 + h1) / 2 - 0.16, (z0 + z1) / 2]).box(0.06, 0.06, len, '#c9b23a', 0, 0, 0, [tilt, 0, 0], [sx, (h0 + h1) / 2 + 1, (z0 + z1) / 2]).box(0.04, 0.04, len, steel, 0, 0, 0, [tilt, 0, 0], [sx, (h0 + h1) / 2 + 0.55, (z0 + z1) / 2]);
        for (let i = 0; i <= 4; i++) k.box(0.05, 1, 0.05, '#4d6b7a', sx, h0 + ((h1 - h0) * i) / 4 + 0.5, z0 + ((z1 - z0) * i) / 4);
        for (let i = 0; i < 3; i++) { const [q0, q1] = [z0 + ((z1 - z0) * i) / 3, z0 + ((z1 - z0) * (i + 1)) / 3]; const [u0, u1] = [h0 + ((h1 - h0) * i) / 3, h0 + ((h1 - h0) * (i + 1)) / 3]; rail(sx, q0, sx, q1, u1 - 0.5, u0 + 1.1); }
      }
      if (part) break;
      world.raise({ pts: [x - wide / 2, at, x + wide / 2, at, x + wide / 2, at + flat, x - wide / 2, at + flat], y: () => h1 });
      k.box(wide, 0.14, flat + 0.04, '#a9a396', x, h - 0.05, at + flat / 2);
      for (const s of [-1, 1]) { k.box(0.06, 0.06, flat, '#c9b23a', x + (s * wide) / 2, h + 1, at + flat / 2).cyl(0.1, 0.1, h - top(at) + 0.02, '#8b9499', x + s * 1.05, (h + top(at)) / 2 - 0.1, at + flat / 2, 8); rail(x + (s * wide) / 2, at, x + (s * wide) / 2, at + flat, h1 - 0.5, h1 + 1.1); poles.push([x + s * 1.05, at + flat / 2, 0.14, top(at), top(at) + 2]); }
      at += flat;
    }
  }
}
