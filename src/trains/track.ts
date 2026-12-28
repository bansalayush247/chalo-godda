import * as THREE from 'three';
import { canvas, scrap, texture } from '../city';
import { Kit, paint } from '../models';
import type { Play } from '../play';
import { rng, type Crossing } from '../world';
import { BEYOND, type P3, type Tracks, type Way } from './line';

const p: P3 = { x: 0, y: 0, z: 0 };
const PIECE = 240;

function gravel(): THREE.MeshLambertMaterial {
  const [c, g] = canvas(256, 256);
  const r = rng(90125);
  g.fillStyle = '#8a8378';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const s = 2 + r() * 5;
    g.fillStyle = ['#a59d90', '#6d675e', '#968e82', '#7b7266', '#b3a999', '#5c564f'][i % 6];
    g.globalAlpha = 0.5 + r() * 0.5;
    g.beginPath();
    g.moveTo(r() * 256, r() * 256);
    const [x, y] = [r() * 256, r() * 256];
    g.ellipse(x, y, s, s * 0.7, r() * 3, 0, 7);
    g.fill();
  }
  return new THREE.MeshLambertMaterial({ map: texture(c), side: THREE.DoubleSide });
}

/** Sweeps a cross-section of [side, up] points along a way and gives plain triangles. */
function sweep(way: Way, from: number, to: number, step: number, lines: [number, number][][], u = 2.4): THREE.BufferGeometry {
  const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
  const n = Math.max(1, Math.ceil((to - from) / step));
  const wide = lines.reduce((a, l) => a + l.length, 0);
  for (let i = 0; i <= n; i++) {
    const s = from + ((to - from) * i) / n;
    way.at(s, p);
    const h = way.dir(Math.min(s, way.len - 1));
    let q = 0;
    for (const l of lines) l.forEach(([side, up], k) => {
      pos.push(p.x + Math.cos(h) * side, p.y + up, p.z + Math.sin(h) * side);
      uv.push(side / u, s / u);
      if (i && k) { const [a, b] = [i * wide + q, (i - 1) * wide + q]; idx.push(b - 1, a - 1, a, b - 1, a, b); }
      q++;
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const BED: [number, number][] = [[-2.9, -0.75], [-1.75, -0.2], [1.75, -0.2], [2.9, -0.75]];
const rail = (x: number): [number, number][] => [[x - 0.075, -0.17], [x - 0.036, -0.02], [x - 0.036, 0], [x + 0.036, 0], [x + 0.036, -0.02], [x + 0.075, -0.17]];

/** Ballast, rails and sleepers instead of the plain ribbons, cut into pieces that only show near the player. */
export function layTracks(play: Play, tracks: Tracks): void {
  const { city, scene } = play;
  scrap(city.rails);
  const stone = gravel();
  const steel = new THREE.MeshLambertMaterial({ color: '#6b5a4c' });
  const tie = new Kit().box(2.6, 0.16, 0.24, '#a29c90', 0, -0.22, 0).box(0.34, 0.05, 0.16, '#6d5a48', -0.84, -0.15, 0).box(0.34, 0.05, 0.16, '#6d5a48', 0.84, -0.15, 0).geometry();
  const m = new THREE.Matrix4();
  tracks.drawn.forEach((way, line) => {
    for (let from = 0; from < way.len - 1; from += PIECE) {
      const to = Math.min(way.len, from + PIECE);
      way.at((from + to) / 2, p);
      const at = { x: p.x, z: p.z };
      const bed = new THREE.Mesh(sweep(way, from, to, 6, [BED]), stone);
      bed.receiveShadow = true;
      const rails = new THREE.Mesh(sweep(way, from, to, 4, [rail(-0.84), rail(0.84)]), steel);
      rails.receiveShadow = true;
      const n = Math.floor((to - from) / 0.65);
      const ties = new THREE.InstancedMesh(tie, paint, n);
      for (let i = 0; i < n; i++) {
        const s = from + (i + 0.5) * ((to - from) / n);
        way.at(s, p);
        ties.setMatrixAt(i, m.makeRotationY(-way.dir(s)).setPosition(p.x, p.y + (line ? 0.004 : 0), p.z));
      }
      ties.receiveShadow = true;
      ties.computeBoundingSphere();
      ties.visible = false;
      const both = new THREE.Group().add(bed, rails);
      scene.add(both, ties);
      city.streamed.push({ ...at, far: 1700, o: both }, { ...at, far: 330, o: ties });
    }
  });
  skirt(play, tracks.ways[1]);
}

/** Plain land under the line beyond the edge of the map, so a train does not come out of nothing. */
function skirt(play: Play, way: Way): void {
  const { world, scene } = play;
  const { minX, maxZ } = world.raw.bounds;
  const [pos, idx]: [number[], number[]] = [[], []];
  const rows = [0, 60, 200, 700, BEYOND];
  rows.forEach((d, i) => {
    for (let q = 0; q <= 24; q++) {
      const x = -2800 + q * 70;
      const s = way.near(x, maxZ + d).s;
      way.at(s, p);
      const edge = world.ground(Math.max(minX, x), maxZ);
      const near = Math.min(1, Math.abs(x - p.x) / 160);
      pos.push(x, d ? (p.y - 1.1) * (1 - near) + edge * near - (d > 60 ? 0.3 : 0) : edge, maxZ + d - (d ? 0 : 0.5));
      if (i && q) { const a = i * 25 + q; idx.push(a - 26, a - 1, a, a - 26, a, a - 25); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const land = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#8f8462', side: THREE.DoubleSide }));
  land.receiveShadow = true;
  scene.add(land);
}

/** Concrete box bridges where a street dips under the line: walls and slab, with the cutting filled on both sides. */
export function boxBridges(play: Play, way: Way): void {
  const { world, scene, city } = play;
  for (const c of world.raw.crossings.filter((q: Crossing) => q.kind === 'under')) {
    const k = new Kit();
    const s = way.near(c.x, c.z).s;
    way.at(s, p);
    const [h, x, y, z] = [way.dir(s), p.x, p.y, p.z];
    const at = (side: number, ahead: number): [number, number] => [x + Math.cos(h) * side + Math.sin(h) * ahead, z + Math.sin(h) * side - Math.cos(h) * ahead];
    const turn: [number, number, number] = [0, -h, 0];
    const put = (w: number, hh: number, d: number, color: string, side: number, up: number, ahead: number): void => { const [px, pz] = at(side, ahead); k.box(w, hh, d, color, 0, 0, 0, turn, [px, y + up, pz]); };
    const [open, half] = [c.w / 2 + 1, 3.9];
    put(half * 2, 0.55, open * 2 + 1.4, '#b9b3a6', 0, -0.98, 0);
    for (const e of [-1, 1]) {
      let end = open + 2;
      while (end < 32 && Math.min(...[-3, 0, 3].map((o) => { const [gx, gz] = at(o, end * e); return world.ground(gx, gz) - y; })) < -0.95) end += 1;
      const long = end - open + 1.5;
      put(half * 2, 5.6, long, '#a9a295', 0, -0.72 - 2.8, e * (open + long / 2));
      put(half * 2 + 0.1, 0.24, long, '#c3bcae', 0, -0.76, e * (open + long / 2));
      for (const f of [-1, 1]) {
        put(0.18, 0.12, open * 2 + long * 2, '#d8d2c2', f * (half - 0.1), 0.34, 0);
        for (let q = open - 0.4; q < open + long; q += 2.2) put(0.14, 1.1, 0.14, '#d8d2c2', f * (half - 0.1), -0.2, e * q);
        put(0.06, 0.4, 0.9, '#e8c22c', f * (half + 0.02), -1, e * (open - 0.6));
      }
      for (let q = 0; q < 6; q++) put(half * 2 + 0.03, 0.03, 0.02, '#8b8578', 0, -1.6 - q * 0.6, e * (open + 0.001));
      const [a, b, q, r] = [at(-half, e * open), at(half, e * open), at(half, e * (open + long)), at(-half, e * (open + long))];
      const line = (m: [number, number], n: [number, number]) => ({ x0: m[0], z0: m[1], x1: n[0], z1: n[1], r: 0.1, y1: y - 0.8 });
      world.block([line(a, b), line(b, q), line(q, r), line(r, a)]);
    }
    const span = open + 14;
    world.raise({ pts: [...at(-half, -span), ...at(half, -span), ...at(half, span), ...at(-half, span)], y: (gx, gz) => (Math.abs((gx - x) * Math.sin(h) - (gz - z) * Math.cos(h)) < open + 1 || world.ground(gx, gz) < y - 0.9 ? y - 0.45 : -1e3) });
    const [tx, tz] = at(0, 0);
    put(1.5, 0.45, 0.05, '#f0e6c4', half - 0.6, -0.95, open + 0.02);
    const mesh = k.mesh();
    scene.add(mesh);
    city.streamed.push({ x: tx, z: tz, far: 900, o: mesh });
  }
}

/** Masts with their arms and the two wires, merged by stretch. */
export function hangWires(play: Play, tracks: Tracks, extra: { way: Way; from: number; to: number }[]): void {
  const { scene, city, world } = play;
  const main = tracks.ways[1];
  const end = main.len - 24;
  const level = world.raw.crossings.find((c) => c.kind === 'level');
  const gate = level ? main.near(level.x, level.z).s : 0;
  const stretch = (way: Way, from: number, to: number, masts: boolean): void => {
    for (let a = BEYOND - 480; a < end - 5; a += PIECE * 2) {
      const b = Math.min(end, a + PIECE * 2);
      if (b < from || a > to) continue;
      const n = Math.max(1, Math.round((b - a) / 54));
      const step = (b - a) / n;
      const k = new Kit();
      const wire: number[] = [];
      /** Masts keep off the road at the level crossing. */
      const mast = (i: number): number => { const s = a + i * step; const near = i && i < n && gate ? s - gate : 99; return Math.abs(near) < 9 ? gate + 9 * (near < 0 ? -1 : 1) : s; };
      const pt = (s: number, side: number, up: number): [number, number, number] => { way.at(s, p); const h = way.dir(Math.min(s, way.len - 1)); return [p.x + Math.cos(h) * side, p.y + up, p.z + Math.sin(h) * side]; };
      for (let i = 0; i <= n; i++) {
        const [s, e2] = [mast(i), mast(i + 1)];
        if (s < from || s + step > to + 60) continue;
        const zig = i % 2 ? 0.2 : -0.2;
        if (i < n) for (let q = 0; q < 6; q++) {
          const [t, u] = [q / 6, (q + 1) / 6];
          const sag = (f: number): number => 6.75 - 4 * 0.95 * f * (1 - f);
          const off = (f: number): number => zig * (1 - 2 * f);
          const [m, w] = [s + t * (e2 - s), s + u * (e2 - s)];
          wire.push(...pt(m, off(t), 5.5), ...pt(w, off(u), 5.5), ...pt(m, off(t), sag(t)), ...pt(w, off(u), sag(u)), ...pt(m, off(t), 5.5), ...pt(m, off(t), sag(t)));
        }
        if (!masts || i === n) continue;
        const h = way.dir(s);
        const [x, y, z] = pt(s, -2.95, 0);
        const turn: [number, number, number] = [0, -h, 0];
        world.block([{ x0: x, z0: z, x1: x, z1: z, r: 0.22 }]);
        for (const e of extra) {
          if (s < e.from || s > e.to) continue;
          e.way.at(s, p);
          const gap = (p.x - x) * Math.cos(h) + (p.z - z) * Math.sin(h) - 2.95;
          if (gap > 0) k.tube([pt(s, -2.8, 7.25), pt(s, gap + 0.3, 7.3)], 0.045, '#7b8083', 4).tube([pt(s, gap, 7.3), pt(s, gap, 6.75)], 0.02, '#7b8083', 4).tube([pt(s, 1.6, 7.3), pt(s, gap, 5.52)], 0.02, '#7b8083', 4);
          else k.tube([pt(s, -2.95, 7.25), pt(s, gap - 0.3, 7.3)], 0.045, '#7b8083', 4).tube([pt(s, gap, 7.3), pt(s, gap, 6.75)], 0.02, '#7b8083', 4).tube([pt(s, gap + 1.6, 7.3), pt(s, gap, 5.52)], 0.02, '#7b8083', 4);
        }
        for (const e of [-0.13, 0.13]) k.box(0.05, 8.2, 0.16, '#8e9396', e, 3.4, 0, turn, [x, y, z]);
        for (let q = 0; q < 9; q++) k.box(0.3, 0.03, 0.02, '#8e9396', 0, 0, 0, [0, -h, q % 2 ? 0.7 : -0.7], [x, y + 0.6 + q * 0.8, z]);
        k.box(0.7, 0.9, 0.7, '#b9b3a6', 0, -0.6, 0, turn, [x, y, z]).box(0.4, 0.3, 0.02, '#1f5fa8', 0, 1.9, 0.12, turn, [x, y, z]);
        k.tube([pt(s, -2.8, 5.35), pt(s, -0.9, 6.55), pt(s, zig, 6.75)], 0.03, '#7b8083', 4).tube([pt(s, -2.8, 6.85), pt(s, -0.1, 6.8)], 0.02, '#7b8083', 4).tube([pt(s, -1.7, 5.95), pt(s, zig, 5.52)], 0.02, '#7b8083', 4);
        for (const [side, up] of [[-2.62, 5.45], [-2.62, 6.85]]) { const [ix, iy, iz] = pt(s, side, up); k.box(0.34, 0.12, 0.12, '#7a3a2a', 0, 0, 0, turn, [ix, iy, iz]); }
      }
      way.at((a + b) / 2, p);
      const at = { x: p.x, z: p.z };
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
      const lines = new THREE.LineSegments(g, thread);
      scene.add(lines);
      city.streamed.push({ ...at, far: 520, o: lines });
      if (!k.size) continue;
      const mesh = k.mesh();
      scene.add(mesh);
      city.streamed.push({ ...at, far: 1300, o: mesh });
    }
  };
  stretch(main, 0, end, true);
  for (const e of extra) stretch(e.way, e.from, e.to, false);
}
const thread = new THREE.LineBasicMaterial({ color: '#3a3532' });
