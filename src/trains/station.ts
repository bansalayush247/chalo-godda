import * as THREE from 'three';
import { board, Buffer, canvas, FONT, texture } from '../city';
import { CLIP, glow, Kit, type V3 } from '../models';
import type { Play } from '../play';
import { plaster, platform } from '../street/masonry';
import { Fields } from '../street/props';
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
  /** Burning tubes and lamps, for the hours of the dark. */
  shine: THREE.Object3D;
}

const CEMENT = '#b8b2a5';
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
  const [white, grey] = ['#ffffff', '#8f897d'].map((c) => new THREE.Color(c));
  for (const plat of [0, 1] as const) {
    const [a, b] = rims[plat];
    const n = Math.round((b - a) / SPAN);
    const row = Array.from({ length: n + 1 }, (_, i) => { const z = a + ((b - a) * i) / n; const [x0, x1] = edges(plat, z); return { z, x0, x1, y: height(plat, z) }; });
    const face = (out: Buffer, q: V3[], nx: number, ny: number, c: THREE.Color, scale: number): void => { const v = q.map(([x, y, z]) => out.vert(x, y, z, nx, ny, 0, ny ? x / scale : y / scale, z / scale, c)); out.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
    for (let i = 0; i < n; i++) {
      const [r, s] = [row[i], row[i + 1]];
      /** uv counts metres from the edge beside the track. */
      const strip = (f0: (q: typeof r) => number, f1: (q: typeof r) => number, d0: (q: typeof r) => number, d1: (q: typeof r) => number): void => {
        const v = [[f0(r), r, d0(r)], [f0(s), s, d0(s)], [f1(s), s, d1(s)], [f1(r), r, d1(r)]] as [number, typeof r, number][];
        const n4 = v.map(([x, q, d]) => floor.vert(x, q.y, q.z, 0, 1, 0, d, q.z, white));
        floor.i.push(n4[0], n4[1], n4[2], n4[0], n4[2], n4[3]);
      };
      const middle = (q: typeof r): number => (plat ? (q.x0 + q.x1) / 2 : q.x1);
      strip((q) => q.x0 - 0.05, middle, () => 0, (q) => middle(q) - q.x0);
      if (plat) strip(middle, (q) => q.x1 + 0.05, (q) => q.x1 - middle(q), () => 0);
      const wall = (x: (q: typeof r) => number, nx: number): void => { const low = (q: typeof r): number => world.ground(x(q), q.z) - 0.6; const v: V3[] = [[x(r), low(r), r.z], [x(s), low(s), s.z], [x(s), s.y, s.z], [x(r), r.y, r.z]]; face(walls, nx > 0 ? [v[1], v[0], v[3], v[2]] : v, nx, 0, grey, 3); };
      wall((q) => q.x0, -1);
      wall((q) => q.x1, 1);
      world.raise({ pts: [r.x0, r.z, r.x1, r.z, s.x1, s.z, s.x0, s.z], y: (_, z) => r.y + (s.y - r.y) * Math.min(1, Math.max(0, (z - r.z) / (s.z - r.z))), solid: true });
    }
    for (const [z, f] of [[a, -1], [b, 1]]) { const [x0, x1] = edges(plat, z); const y = height(plat, z); const v = [[x0, y - 1, z], [x1, y - 1, z], [x1, y, z], [x0, y, z]].map(([x, h, q]) => walls.vert(x, h, q, 0, 0, f, 0, 0, grey)); walls.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  }
    const decks = new THREE.Group().add(floor.mesh(platform(), false), walls.mesh(plaster()));
  scene.add(decks);
  city.streamed.push({ x: -2220, z: 40, far: 1700, o: decks });

  const [k, lit, rough] = [new Kit(), new Kit(), new Kit()];
  const things = new Fields();
  const seats: Seat[] = [];
  const lamps: P3[] = [];
  const poles: [number, number, number, number, number][] = [];
  const near = (plat: 0 | 1, z: number, f: number): [number, number, number] => { const [x0, x1] = edges(plat, z); return [x0 + (x1 - x0) * f, height(plat, z), z]; };

  /** A gull-wing shelter on paired posts, open on all sides. */
  const shelter = (x: number, z0: number, z1: number, w: number, roof: string, post: string, style: number): void => {
    const n = Math.max(2, Math.round((z1 - z0) / 7));
    for (let i = 0; i <= n; i++) {
      const z = z0 + 1 + ((z1 - z0 - 2) * i) / n;
      const y = top(z);
      if (style === 0) { things.put('wing', x, y, z, 0, post, [w / 7.4, 1, 1]); poles.push([x, z, 0.14, y, y + 4]); }
      else { things.put('gable', x, y, z, 0, post, [w / 7.2, 1, 1]); for (const s of [-1, 1]) poles.push([x + (s * w) / 3, z, 0.12, y, y + 4]); }
      if (i < n) {
        const m = z + (z1 - z0 - 2) / n / 2;
        const hang = style === 0 ? 3.9 : 3.62;
        things.put('tube-long', x, top(m) + hang, m);
        lit.cyl(0.02, 0.02, 1.16, '#f6fbff', 0, 0, 0, 6, [Math.PI / 2, 0, 0], [x, top(m) + hang - 0.46, m]);
        if (i % 2 === 0) lamps.push({ x, y: top(m) + 3.2, z: m });
        else for (const s of [-1, 1]) things.put('fan', x + s * 1.7, top(m) + (style === 0 ? 4.1 : 3.95), m, i);
      }
    }
    const [from, long] = [z0 - 0.3, z1 - z0 + 0.6];
    const n1 = Math.round(long);
    for (let i = 0; i < n1; i++) {
      const z = from + ((i + 0.5) * long) / n1;
      things.put(style === 0 ? 'tin-up' : 'tin-down', x, top(z), z, 0, roof, [w / (style === 0 ? 7.4 : 7.2), 1, long / n1], Math.atan2(top(z - 1) - top(z + 1), 2));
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
    things.put(['bench-steel', 'bench-slats', 'bench-stone'][kind], x, y, z, -h);
    for (const s of [-0.55, 0.05, 0.6]) seats.push({ x: x + Math.cos(h) * s, y, z: z + Math.sin(h) * s, h });
    world.block([{ x0: x - Math.cos(h) * 0.8, z0: z - Math.sin(h) * 0.8, x1: x + Math.cos(h) * 0.8, z1: z + Math.sin(h) * 0.8, r: 0.26, y0: y - 0.2, y1: y + 1 }]);
  };
  for (const [i, z] of [-120, -40, -24, -8, 8, 40, 108, 120, 132, 190].entries()) { const q = near(0, z, z > 90 && z < 140 ? 0.62 : 0.52); bench(q[0] + 1, q[1], q[2], -Math.PI / 2, i % 3 === 2 ? 2 : i % 3); }
  for (const [i, z] of [-120, -52, -40, -22, -10, 54, 66, 84, 150].entries()) for (const s of [-1, 1]) if (i % 3 || s > 0) { const q = near(1, z + s * 1.4, 0.5); bench(q[0] + s * 0.42, q[1], q[2], (s * Math.PI) / 2, i % 3); }

  const post = (plat: 0 | 1, z: number): void => {
    const [x, y] = near(plat, z, plat ? 0.5 : 0.72);
    things.put('lamppost', x, y, z, 0, '#4d6b7a');
    for (const s of [-1, 1]) lit.box(0.48, 0.014, 0.16, '#fff3d6', 0, 0, 0, [0, 0, -s * 0.105], [x + s * 1.35, y + 5.254, z]);
    lamps.push({ x, y: y + 5, z });
    poles.push([x, z, 0.14, y, y + 5]);
  };
  for (const z of [-262, -226, -190, -154, 40, 78, 168, 204, 240, 276]) post(0, z);
  for (const z of [-190, -154, -72, 20, 118, 156, 194, 232, 270, 308, 340]) post(1, z);

  const plate = nameplate();
  const sign = (x: number, y: number, z: number, ry: number, w: number): void => {
    const mid = y + (1.05 * w) / 3 + w * 0.28125;
    for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.985, w * 0.5625 * 0.985), plate); m.position.set(x + Math.sin(ry + s) * 0.062, mid, z + Math.cos(ry + s) * 0.062); m.rotation.y = ry + s; names.add(m); }
    things.put('nameframe', x, y, z, ry, '', w / 3);
    world.block([{ x0: x - Math.cos(ry) * w * 0.45, z0: z + Math.sin(ry) * w * 0.45, x1: x + Math.cos(ry) * w * 0.45, z1: z - Math.sin(ry) * w * 0.45, r: 0.12, y0: y - 0.2, y1: y + 2.4 }]);
  };
  const names = new THREE.Group();
  for (const [plat, z] of [[0, -240], [0, 270], [1, -186], [1, 330]] as [0 | 1, number][]) { const [x, y] = near(plat, z, 0.5); sign(x, y, z, 0, 3); }
  for (const [plat, z, f] of [[0, -138, 0.7], [0, 64, 0.8], [1, 30, 0.5]] as [0 | 1, number, number][]) { const [x, y] = near(plat, z, f); sign(x, y, z, Math.PI / 2, 3.4); }

  /** Two sided display hanging from a shelter. */
  const hang = (x: number, z: number, m: THREE.Material, w: number, h: number, ry: number): void => {
    const y = top(z) + 3.05;
    for (const s of [0, Math.PI]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x + Math.sin(ry + s) * 0.09, y, z + Math.cos(ry + s) * 0.09); q.rotation.y = ry + s; names.add(q); }
    things.put('screenbox', x, y, z, ry, '', [w, h, 1]);
    for (const s of [-1, 1]) k.cyl(0.012, 0.012, 0.8, '#8e9396', 0, 0, 0, 8).last((g) => g.translate((s * w) / 3, h / 2 + 0.4, 0).rotateY(ry).translate(x, y, z));
  };
  hang(near(0, -6, 0.5)[0], -6, indicator, 2.6, 0.65, 0);
  hang(near(1, -33, 0.5)[0], -33, indicator, 2.6, 0.65, 0);
  hang(near(0, 120, 0.55)[0], 120, clock, 0.9, 0.45, 0);
  hang(near(0, -28, 0.5)[0], -28, clock, 0.9, 0.45, 0);
  hang(near(1, 70, 0.5)[0], 70, clock, 0.9, 0.45, 0);

  const tap = (plat: 0 | 1, z: number, f: number): void => {
    const [x, y] = near(plat, z, f);
    things.put('taps', x, y, z, 0, '#5e8fae');
    for (const e of [-1, 1]) { const s = board('पीने का पानी', 'DRINKING WATER', 2, 1.9, 0.44); s.position.set(x + e * 0.87, y + 2.14, z); s.rotation.y = (-e * Math.PI) / 2; names.add(s); }
    world.block([{ x0: x, z0: z - 0.9, x1: x, z1: z + 0.9, r: 0.6, y0: y - 0.2, y1: y + 2 }]);
  };
  tap(0, 90, 0.8);
  tap(1, 106, 0.5);
  for (const [plat, z] of [[0, -60], [0, 32], [0, 112], [1, -14], [1, 78]] as [0 | 1, number][]) {
    const [x, y] = near(plat, z, plat ? 0.42 : 0.64);
    things.put('bins', x, y, z, plat ? -Math.PI / 2 : Math.PI / 2);
  }
  const trolley = (x: number, y: number, z: number, ry: number, load: number): void => {
    things.put(load ? 'barrow-full' : 'barrow', x, y, z, ry);
    world.block([{ x0: x - Math.sin(ry) * 0.6, z0: z - Math.cos(ry) * 0.6, x1: x + Math.sin(ry) * 0.6, z1: z + Math.cos(ry) * 0.6, r: 0.5, y0: y - 0.2, y1: y + 1.4 }]);
  };
  for (const [plat, z, f, ry, n] of [[0, 30, 0.86, 0.1, 8], [0, 34, 0.86, 0.5, 0], [0, -118, 0.8, 1.2, 10], [1, 12, 0.5, 0.2, 5]] as [0 | 1, number, number, number, number][]) { const [x, y] = near(plat, z, f); trolley(x, y, z, ry, n); }
  for (const [plat, z, f] of [[0, -100, 0.92], [1, 100, 0.5]] as [0 | 1, number, number][]) {
    const [x, y] = near(plat, z, f);
    things.put('buckets', x, y, z, plat ? -Math.PI / 2 : Math.PI / 2);
  }

  const stall = { x: near(0, 12, 0.56)[0], y: top(12), z: 12, h: -Math.PI / 2 };
  bridge(play, things, lit, near, top, poles);
  const exits: P3[] = [];
  /** Wide steps from the forecourt side up to platform 1. */
  for (const z of [20, -84]) {
    const [, x1] = edges(0, z);
    const [y, low] = [top(z), world.ground(x1 + 3, z)];
    const n = Math.ceil((y - low) / 0.16);
    const run = n * 0.32;
    for (let i = 0; i < n; i++) rough.box(0.34, y - low + 0.4, 4.4, i % 2 ? '#a39d92' : '#aca69a', x1 + 0.16 + i * 0.32, y - (i + 1) * 0.16 - (y - low + 0.4) / 2 + 0.08, z);
    world.raise({ pts: [x1 - 0.3, z - 2.2, x1 + run + 0.3, z - 2.2, x1 + run + 0.3, z + 2.2, x1 - 0.3, z + 2.2], y: (x) => y - (y - low) * Math.min(1, Math.max(0, (x - x1) / run)) });
    for (const s of [-2.25, 2.25]) {
      const slope = Math.atan2(y - low, run);
      for (const [up, r] of [[1, 0.026], [0.55, 0.016]]) k.cyl(r, r, Math.hypot(run, y - low), '#b9bdbf', 0, 0, 0, 10, [0, 0, Math.PI / 2 - slope], [x1 + run / 2, (y + low) / 2 + up, z + s]);
      for (let i = 0; i <= 3; i++) k.cyl(0.022, 0.022, 1, '#b9bdbf', x1 + (run * i) / 3, y - ((y - low) * i) / 3 + 0.5, z + s, 10);
      world.block([{ x0: x1 + 0.1, z0: z + s, x1: x1 + run, z1: z + s, r: 0.05, y0: low - 0.2, y1: y + 0.6 }]);
    }
    exits.push({ x: x1 + run + 0.8, y: low, z });
    const s = board(z > 0 ? 'प्रवेश' : 'प्लेटफार्म', z > 0 ? 'ENTRANCE, PLATFORM 1' : 'PLATFORM 1, 2, 3', 3, 2.6, 0.6);
    s.position.set(x1 + 0.4, y + 2.75, z);
    s.rotation.y = -Math.PI / 2;
    names.add(s);
    for (const e of [-1.5, 1.5]) k.cyl(0.05, 0.05, 3, '#4d6b7a', x1 + 0.3, y + 1.5, z + e, 12);
  }
  /** A low fence along the back of platform 1, open at the steps. */
  const [fa, fb] = rims[0];
  for (let z = fa + 14; z < fb - 14; z += 3) {
    if ([20, -84].some((g) => Math.abs(z + 1.5 - g) < 4)) continue;
    const [[, x], [, x2]] = [edges(0, z), edges(0, z + 3)];
    const [y, y2] = [top(z), top(z + 3)];
    things.put('fence', (x + x2) / 2 - 0.12, (y + y2) / 2, z + 1.5, Math.atan2(x2 - x, 3), '#3f6a86', [1, 1, Math.hypot(x2 - x, 3) / 3], Math.atan2(y - y2, 3));
    world.block([{ x0: x - 0.12, z0: z, x1: x2 - 0.12, z1: z + 3, r: 0.06, y0: y - 0.2, y1: y + 1.1 }]);
  }
  for (const [x, z, r, y0, y1] of poles) world.block([{ x0: x, z0: z, x1: x, z1: z, r, y0, y1 }]);
  for (const g of things.groups()) {
    scene.add(g);
    city.roofs.add(g);
    city.streamed.push({ x: g.position.x, z: g.position.z, far: 1200, o: g });
  }
  const solid = new THREE.Group().add(k.mesh(), rough.mesh(plaster()));
  const shine = lit.mesh(glow);
  shine.visible = false;
  scene.add(solid, shine, names);
  city.streamed.push({ x: -2222, z: 40, far: 1200, o: solid }, { x: -2222, z: 40, far: 420, o: names });
  return { edges, top, side: [{ plat: 0, east: 1 }, { plat: 1, east: -1 }, { plat: 1, east: 1 }], seats, lamps, exits, stall, range: rims, shine };
}

/** The footbridge: two real stairs, a deck above the wires, rails and a roof. */
function bridge(play: Play, things: Fields, lit: Kit, near: (plat: 0 | 1, z: number, f: number) => [number, number, number], top: (z: number) => number, poles: [number, number, number, number, number][]): void {
  const { world } = play;
  const [wide, rise, half] = [2.5, 6, 1.35];
  const z = BRIDGE_Z;
  const [a, b] = [near(1, z, 0.5)[0], near(0, z, 0.62)[0]];
  const y = top(z) + rise;
  const [x0, x1] = [a - wide / 2 - 0.1, b + wide / 2 + 0.1];
  const rail = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number): void => { world.block([{ x0: ax, z0: az, x1: bx, z1: bz, r: 0.06, y0, y1 }]); };
  world.raise({ pts: [x0, z - half, x1, z - half, x1, z + half, x0, z + half], y: () => y });
  const BLUE = '#4d6b7a';
  const fields = (from: number, to: number, side: 1 | -1): void => { const n = Math.max(1, Math.round((to - from) / 1.9)); for (let i = 0; i < n; i++) things.put('truss', from + ((i + 0.5) * (to - from)) / n, y, z + side * half, side < 0 ? 0 : Math.PI, BLUE, [(to - from) / n / 1.9, 1, 1]); };
  fields(x0, x1, -1);
  fields(a + wide / 2, b - wide / 2, 1);
  for (const [x, s] of [[x0, -1], [x1, 1]]) things.put('truss', x, y, z, (-s * Math.PI) / 2, BLUE, [(half * 2) / 1.9, 1, 1]);
  const decks = Math.round(x1 - x0);
  for (let i = 0; i < decks; i++) things.put('deck', x0 + ((i + 0.5) * (x1 - x0)) / decks, y, z, 0, BLUE, [(x1 - x0) / decks, 1, 1]);
  rail(x0, z - half, x1, z - half, y - 0.3, y + 1.3);
  for (let i = 0; i < 4; i++) lit.box(0.9, 0.03, 0.1, '#f6fbff', x0 + ((x1 - x0) * (i + 0.5)) / 4, y + 2.6, z);
  rail(a + wide / 2, z + half, b - wide / 2, z + half, y - 0.3, y + 1.3);
  rail(x0, z - half, x0, z + half, y - 0.3, y + 1.3);
  rail(x1, z - half, x1, z + half, y - 0.3, y + 1.3);
  for (const x of [a, b]) {
    for (const e of [-1, 1]) for (const s of [-1, 1]) { things.put('column', x + e * 1.05, y - rise, z + s * 1.1, 0, BLUE, [1, rise - 0.25, 1]).put('footing', x + e * 1.05, y - rise, z + s * 1.1, 0, BLUE); poles.push([x + e * 1.05, z + s * 1.1, 0.2, y - rise, y - 1]); }
    const [from, tread, n, flat] = [z + half, 0.3, 18, 1.5];
    const step = (rise - (top(z) - top(z + 14))) / (n * 2);
    let [at, h] = [from, y];
    for (const part of [0, 1]) {
      const [z0, h0] = [at, h];
      things.put('flight', x, h0, z0, 0, BLUE, [1, (step * n) / 3, 1]);
      at += tread * n;
      h -= step * n;
      const [z1, h1] = [at, h];
      world.raise({ pts: [x - wide / 2, z0, x + wide / 2, z0, x + wide / 2, z1 + 0.05, x - wide / 2, z1 + 0.05], y: (_, q) => h0 + (h1 - h0) * Math.min(1, Math.max(0, (q - z0) / (z1 - z0))) });
      for (const s of [-1, 1]) {
        const sx = x + (s * wide) / 2;
        for (let i = 0; i < 3; i++) { const [q0, q1] = [z0 + ((z1 - z0) * i) / 3, z0 + ((z1 - z0) * (i + 1)) / 3]; const [u0, u1] = [h0 + ((h1 - h0) * i) / 3, h0 + ((h1 - h0) * (i + 1)) / 3]; rail(sx, q0, sx, q1, u1 - 0.5, u0 + 1.1); }
      }
      if (part) break;
      world.raise({ pts: [x - wide / 2, at, x + wide / 2, at, x + wide / 2, at + flat, x - wide / 2, at + flat], y: () => h1 });
      things.put('landing', x, h, at, 0, BLUE);
      for (const s of [-1, 1]) { things.put('column', x + s * 1.05, top(at), at + flat / 2, 0, BLUE, [0.8, h - top(at) - 0.12, 0.8]).put('footing', x + s * 1.05, top(at) - 0.12, at + flat / 2, 0, BLUE, 0.8); rail(x + (s * wide) / 2, at, x + (s * wide) / 2, at + flat, h1 - 0.5, h1 + 1.1); poles.push([x + s * 1.05, at + flat / 2, 0.14, top(at), top(at) + 2]); }
      at += flat;
    }
  }
}
