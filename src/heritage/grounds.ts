import * as THREE from 'three';
import { Kit, type V3 } from '../models';
import type { Play } from '../play';
import { inRing, type Wall } from '../world';
import { ways } from './college';
import { Frame, words, type P2 } from './frame';
import { kalash, kiosk } from './shapes';

export interface Pond { y: number; pts: number[] }

/** The mapped pond around a point. */
export const pondAt = (play: Play, x: number, z: number): Pond | undefined => play.world.raw.water.find((q) => inRing(x, z, q.pts));

function edge(x: number, z: number, p: number[]): number {
  let best = 1e9;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const [ex, ez] = [p[j] - p[i], p[j + 1] - p[i + 1]];
    const t = Math.max(0, Math.min(1, ((x - p[i]) * ex + (z - p[i + 1]) * ez) / (ex * ex + ez * ez || 1)));
    best = Math.min(best, Math.hypot(x - p[i] - ex * t, z - p[i + 1] - ez * t));
  }
  return best;
}

/** Gives a mapped pond a real bed and earth banks: the height map is flat across water, so its surface lay under dry ground. */
export function dig(play: Play, pond: Pond, earth: string): void {
  const { world, scene } = play;
  const { x0, z0, step, nx, nz } = world.raw.grid;
  const [xs, zs] = [pond.pts.filter((_, i) => !(i % 2)), pond.pts.filter((_, i) => i % 2)];
  const [i0, i1, j0, j1] = [Math.floor((Math.min(...xs) - x0) / step) - 1, Math.ceil((Math.max(...xs) - x0) / step) + 1, Math.floor((Math.min(...zs) - z0) / step) - 1, Math.ceil((Math.max(...zs) - z0) / step) + 1];
  const tint = new Map<number, number>();
  for (let j = Math.max(0, j0); j <= Math.min(nz - 1, j1); j++)
    for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) {
      const [x, z, k] = [x0 + i * step, z0 + j * step, j * nx + i];
      const d = edge(x, z, pond.pts);
      if (inRing(x, z, pond.pts) && d > 0.8) { world.height[k] = Math.min(world.height[k], pond.y - 0.7 - Math.min(1.3, d * 0.06)); tint.set(k, 0.8); }
      else if (d < 13) { if (!world.nearest(x, z, 7)) world.height[k] = Math.max(world.height[k], pond.y + 0.45); tint.set(k, 0.75 * (1 - d / 16)); }
    }
  const c = new THREE.Color(earth);
  for (const o of scene.children) {
    if (!(o instanceof THREE.Mesh) || o.castShadow || !o.geometry.attributes.color) continue;
    const g = o.geometry as THREE.BufferGeometry;
    const [p, n, col] = [g.attributes.position, g.attributes.normal, g.attributes.color] as THREE.BufferAttribute[];
    const [ci, cj] = [(p.getX(0) - x0) / step, (p.getZ(0) - z0) / step];
    const land = Math.abs(ci / 48 - Math.round(ci / 48)) < 1e-4 && Math.abs(cj / 48 - Math.round(cj / 48)) < 1e-4 && Math.abs(p.getX(1) - p.getX(0) - step) < 1e-3;
    let hit = false;
    for (let v = 0; v < p.count; v++) {
      const [x, z] = [p.getX(v), p.getZ(v)];
      if (x < x0 + i0 * step || x > x0 + i1 * step || z < z0 + j0 * step || z > z0 + j1 * step) continue;
      if (!land) { if (p.getY(v) > pond.y + 0.05 && inRing(x, z, pond.pts)) { p.setY(v, pond.y - 4); hit = true; } continue; }
      const [i, j] = [Math.round((x - x0) / step), Math.round((z - z0) / step)];
      const k = j * nx + i;
      const [sx, sz] = [world.height[k] - world.height[Math.min(k + 1, world.height.length - 1)], world.height[k] - world.height[Math.min(k + nx, world.height.length - 1)]];
      const l = Math.hypot(sx, step, sz);
      p.setY(v, world.height[k]);
      n.setXYZ(v, sx / l, step / l, sz / l);
      const t = tint.get(k);
      if (t) col.setXYZ(v, col.getX(v) + (c.r - col.getX(v)) * t, col.getY(v) + (c.g - col.getY(v)) * t, col.getZ(v) + (c.b - col.getZ(v)) * t);
      hit = true;
    }
    if (hit) { p.needsUpdate = n.needsUpdate = col.needsUpdate = true; g.computeBoundingSphere(); }
  }
}

/** Water as grey-green daylight on a pond, drawn over the plain sheet of the town. */
function surface(play: Play, pond: Pond): void {
  const ring = Array.from({ length: pond.pts.length / 2 }, (_, i) => new THREE.Vector2(pond.pts[i * 2], -pond.pts[i * 2 + 1]));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(ring)).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#7b7f72', specular: '#aab4b0', shininess: 45 }));
  m.position.y = pond.y + 0.03;
  m.receiveShadow = true;
  play.scene.add(m);
}

/** Earth that slopes from the back of a landing down to the ground behind it. */
function apron(f: Frame, x0: number, x1: number, z0: number, deep: number, color: string): void {
  const [n, m] = [Math.ceil((x1 - x0) / 2), 5];
  const y = (x: number, z: number): number => { const t = Math.min(1, Math.max(0, (z0 - z) / deep)); return f.low(x, z) * t + 0.06 * t * (1 - t); };
  const p: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [x, z] = [x0 + ((x1 - x0) * i) / n, z0 - (deep * j) / m]; p.push(x, y(x, z), z); if (i && j) { const q = i * (m + 1) + j; ix.push(q, q - m - 2, q - 1, q, q - m - 1, q - m - 2); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.setIndex(ix.flatMap((_, i) => (i % 3 ? [] : [ix[i], ix[i + 2], ix[i + 1]]))); g.computeVertexNormals(); }
  f.kit.add(g, color);
  f.deck([[x0, z0 + 0.05], [x1, z0 + 0.05], [x1, z0 - deep], [x0, z0 - deep]], y, true);
}

/** Stops feet and wheels along the line where the ground meets the water. Steps that lead in have their own edge. */
export function shore(play: Play, pond: Pond, f: Frame, spans: [number, number, number][]): void {
  const { world } = play;
  const [xs, zs] = [pond.pts.filter((_, i) => !(i % 2)), pond.pts.filter((_, i) => i % 2)];
  const S = 2.5;
  const walls: Wall[] = [];
  const at = (x: number, z: number): number => { const g = world.ground(x, z) - pond.y - 0.04; return edge(x, z, pond.pts) > 0.4 && !inRing(x, z, pond.pts) ? Math.min(1, Math.max(0.05, g)) : g; };
  for (let x = Math.min(...xs) - S; x < Math.max(...xs) + S; x += S)
    for (let z = Math.min(...zs) - S; z < Math.max(...zs) + S; z += S) {
      const c: [number, number, number][] = [[x, z, at(x, z)], [x + S, z, at(x + S, z)], [x + S, z + S, at(x + S, z + S)], [x, z + S, at(x, z + S)]];
      const cut: P2[] = [];
      for (let i = 0; i < 4; i++) { const [a, b] = [c[i], c[(i + 1) % 4]]; if (a[2] > 0 !== b[2] > 0) { const t = a[2] / (a[2] - b[2]); cut.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
      for (let i = 0; i + 1 < cut.length; i += 2) {
        const mid: P2 = [(cut[i][0] + cut[i + 1][0]) / 2, (cut[i][1] + cut[i + 1][1]) / 2];
        const [lx, lz] = f.local(...mid);
        if (spans.some(([a, b, deep]) => lx > a && lx < b && lz > 0 && lz < deep)) continue;
        walls.push({ x0: cut[i][0], z0: cut[i][1], x1: cut[i + 1][0], z1: cut[i + 1][1], r: 0.12 });
      }
    }
  world.block(walls);
}

/** Takes trees and roof tanks out of the rectangles the models need. */
export function clear(play: Play, frames: Frame[]): void {
  const m = new THREE.Matrix4();
  const gone = new THREE.Matrix4().makeScale(0, 0, 0);
  const at = new THREE.Vector3();
  for (const { x, z, o } of play.city.streamed) {
    if (!(o instanceof THREE.InstancedMesh)) continue;
    const near = frames.filter((f) => f.bare.length && Math.hypot(f.x - x, f.z - z) < 330);
    const roads = ways.filter((q) => q.pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < 260));
    if (!near.length && !roads.length) continue;
    let hit = false;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m);
      at.setFromMatrixPosition(m);
      if (!near.some((f) => { const [lx, lz] = f.local(at.x, at.z); return f.bare.some(([a, b, c, d]) => lx > a && lx < c && lz > b && lz < d); }) && !roads.some((q) => edge(at.x, at.z, [...q.pts.flat(), ...q.pts.slice(1, -1).reverse().flat()]) < q.w / 2 + 0.7)) continue;
      o.setMatrixAt(i, gone);
      hit = true;
    }
    if (hit) o.instanceMatrix.needsUpdate = true;
  }
}

interface Flight { w: number; colors: string[]; edge: string; tread: number; under: number }
/** A flight of steps into the water. The frame looks towards the water; gives how far the steps reach and where the water begins. */
function flight(f: Frame, pond: Pond, x: number, o: Flight): { deep: number; wet: number } {
  const drop = f.y - pond.y + o.under;
  const n = Math.ceil(drop / 0.17);
  const rise = drop / n;
  let tread = o.tread;
  const clearOf = (t: number): boolean => { for (let i = 1; i < n; i++) for (const e of [-0.5, -0.25, 0, 0.25, 0.5]) if (f.low(x + e * o.w, i * t) > -rise * i - 0.03 && -rise * i > pond.y - f.y) return false; return true; };
  while (tread < 0.75 && !clearOf(tread)) tread += 0.03;
  for (let i = 0; i < n; i++) f.kit.box(o.w, 1.3, tread + 0.01, o.colors[i % o.colors.length], x, -rise * (i + 1) - 0.65 + rise * 0.5, (i + 0.5) * tread).box(o.w, 0.03, 0.05, o.edge, x, -rise * (i + 1) + rise * 0.5 + 0.005, (i + 1) * tread - 0.03);
  const deep = n * tread;
  f.deck([[x - o.w / 2, -0.05], [x + o.w / 2, -0.05], [x + o.w / 2, deep], [x - o.w / 2, deep]], (_, z) => -drop * Math.min(1, Math.max(0, z / deep)));
  return { deep, wet: (deep * (f.y - pond.y + 0.12)) / drop };
}
const alongShore = (pond: Pond, x: number, z: number): { x: number; z: number; ry: number } => {
  const p = pond.pts;
  let best = { d: 1e9, x, z, ry: 0 };
  const cx = p.filter((_, i) => !(i % 2)).reduce((a, b) => a + b, 0) / (p.length / 2);
  const cz = p.filter((_, i) => i % 2).reduce((a, b) => a + b, 0) / (p.length / 2);
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const [ex, ez] = [p[j] - p[i], p[j + 1] - p[i + 1]];
    const l = Math.hypot(ex, ez) || 1;
    const t = Math.max(0, Math.min(1, ((x - p[i]) * ex + (z - p[i + 1]) * ez) / (l * l)));
    const [qx, qz] = [p[i] + ex * t, p[i + 1] + ez * t];
    const d = Math.hypot(x - qx, z - qz);
    if (d >= best.d) continue;
    let [nx, nz] = [-ez / l, ex / l];
    if ((cx - qx) * nx + (cz - qz) * nz < 0) [nx, nz] = [-nx, -nz];
    best = { d, x: qx, z: qz, ry: Math.atan2(nx, nz) };
  }
  return best;
};

const palm = (h: number, seed: number): Kit => {
  const k = new Kit().tube([[0, 0, 0], [0.12, h * 0.35, 0.05], [0.3, h * 0.7, 0], [0.55, h, -0.1]], 0.16, '#8b7358', 7).cyl(0.2, 0.28, 0.9, '#f0ece2', 0.02, 0.45, 0, 9);
  for (let i = 0; i < 15; i++) { const [a, d] = [(i / 15) * Math.PI * 2 + seed, 0.15 + (i % 3) * 0.42]; for (let q = 0; q < 3; q++) k.box(0.42 - q * 0.1, 0.02, 1.1, i % 2 ? '#6d8440' : '#5c7436', 0, 0, 0, [-d - q * 0.45, a, 0], [0.55 - Math.sin(a) * (0.5 + q * 0.95) * Math.cos(d * 0.6), h + 0.25 - q * q * 0.28 * (0.5 + d) + Math.sin(-d) * 0.2, -0.1 - Math.cos(a) * (0.5 + q * 0.95) * Math.cos(d * 0.6)]); }
  for (let i = 0; i < 5; i++) k.ball(0.14, '#8a7a3a', 0.55 + Math.sin(i * 1.3) * 0.24, h - 0.12, -0.1 + Math.cos(i * 1.3) * 0.24, undefined, 6);
  return k;
};

/** Muller's Tank: wide pale steps, a high earth bank, the white pavilion and palms, after a photograph. */
export function muller(play: Play): Frame[] {
  const pond = pondAt(play, 339, 269);
  if (!pond) return [];
  dig(play, pond, '#8a7056');
  const s = alongShore(pond, 281, 240.5);
  const back = 3.2;
  const [ox, oz] = [s.x - Math.sin(s.ry) * back, s.z - Math.cos(s.ry) * back];
  let y = -1e9;
  for (let i = -13; i <= 20; i += 3) for (const q of [-0.5, 1]) y = Math.max(y, play.world.ground(ox + Math.cos(s.ry) * i + Math.sin(s.ry) * q, oz - Math.sin(s.ry) * i + Math.cos(s.ry) * q));
  const f = new Frame(play, ox, y + 0.05, oz, s.ry);
  const k = f.kit;
  const tones = ['#bdb29d', '#aa9e88', '#c6bba7', '#b2a690'];
  const a = flight(f, pond, 0, { w: 25, colors: tones, edge: '#d2c9b6', tread: 0.42, under: 0.6 });
  const b = flight(f, pond, 17.4, { w: 7.6, colors: ['#a4977f', '#978a73', '#aea189'], edge: '#c3b8a2', tread: 0.42, under: 0.6 });
  k.box(36, 2.4, 3.4, '#b0a590', 4.3, -1.21, -1.75).box(36.2, 0.05, 3.5, '#bfb49f', 4.3, 0, -1.75);
  f.deck([[-13.7, -3.45], [22.3, -3.45], [22.3, 0.02], [-13.7, 0.02]], 0);
  apron(f, -13.7, 22.3, -3.4, 6.5, '#9a8061');
  for (const [x, h, deep] of [[-13.1, 0.42, a.deep], [13.1, 0.5, Math.max(a.deep, b.deep)], [21.7, 0.36, b.deep]]) {
    for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12; const drop = (f.y - pond.y + 0.6) * t; k.box(0.75, 1.5, deep / 12 + 0.02, i % 3 ? '#a59a85' : '#8f8674', x, h - drop - 0.75 + (i % 2) * 0.09, deep * t); }
    f.fence([[x, -0.2], [x, deep + 1]], 0.34);
  }
  const wet = a.wet;
  f.fence([[-13.4, wet], [13.4, wet]], 0.1).fence([[13.1, b.wet], [22, b.wet]], 0.1).fence([[-13.4, a.deep + 0.9], [13.4, a.deep + 0.9]], 0.1).fence([[13.1, b.deep + 0.9], [22, b.deep + 0.9]], 0.1);
  const [px, pz] = [-19, -4.2];
  const g = Math.max(f.low(px - 2.6, pz + 1.7), f.low(px + 2.6, pz + 1.7), f.low(px, pz - 1.7), f.low(px - 2.6, pz - 1.7), f.low(px + 2.6, pz - 1.7));
  k.box(6, 1.4, 4, '#ddd6c6', px, g - 0.45, pz).box(6.3, 0.14, 4.3, '#c4bba8', px, g + 0.22, pz);
  for (const x of [-2.5, -0.85, 0.85, 2.5]) for (const z of [-1.5, 1.5]) { k.box(0.28, 2.5, 0.28, '#f3efe6', px + x, g + 1.5, pz + z); f.post(px + x, pz + z, 0.17); }
  k.box(6.6, 0.55, 4.6, '#f5f1e9', px, g + 2.98, pz).box(6.9, 0.1, 4.9, '#d8d1c2', px, g + 3.3, pz).box(4.6, 0.42, 0.45, '#b9b0a0', px, g + 0.5, pz - 1.1);
  f.deck([[px - 3.15, pz - 2.15], [px + 3.15, pz - 2.15], [px + 3.15, pz + 2.15], [px - 3.15, pz + 2.15]], g + 0.29);
  f.sign(4.4, 0.46, px, g + 2.98, pz + 2.31, words('#f5f1e9', '#4a4a52', "मूलर्स टैंक", "Muller's Tank", '#f5f1e9'));
  f.lamp(px, g + 2.6, pz, 0.12);
  for (const [x, z, h, q] of [[-13.9, -2.6, 8.6, 1], [23.4, -2.4, 6.4, 3], [-27, -5, 7.4, 5]]) { k.stamp(palm(h, q), x, f.low(x, z), z); f.post(x, z, 0.24); }
  for (let i = 0; i < 6; i++) { const [x, z] = [-17.5 - i * 4.4, 0.4 + (i % 2) * 0.6]; const lo = f.low(x, z); for (let q = 0; q < 6; q++) { const e = (q / 6) * Math.PI * 2; k.box(0.035, 1.15, 0.035, '#6d4a34', x + Math.sin(e) * 0.36, lo + 0.55, z + Math.cos(e) * 0.36); } k.ring(0.36, 0.02, '#6d4a34', x, lo + 1.05, z, [1.57, 0, 0]).ring(0.36, 0.02, '#6d4a34', x, lo + 0.45, z, [1.57, 0, 0]).cyl(0.02, 0.03, 1.2, '#6d5138', x, lo + 0.6, z, 5).ball(0.34, '#5d7a3c', x, lo + 1.35, z, [1, 1.1, 1], 6); }
  for (const [x, z] of [[-8, 3], [-3.5, 5], [4, 4.2], [9, 6], [16, 3.4], [-20, 5]]) k.cyl(0.035, 0.045, 3.4, '#cfc6b0', 0, 0, 0, 6, [0.04, x, 0.05], [x, pond.y - f.y + 0.9, wet + z]);
  k.stamp(kiosk(1.1, 1.05, { wall: '#f3efe6', trim: '#c9803a', dome: '#e9b04a', tip: '#c9803a' }, 10, 3), 25.6, f.low(25.6, -2.6), -2.6);
  f.solid(25, -3.2, 26.2, -2);
  f.souls.push({ x: -6, z: wet - 1.2, turn: Math.PI, seed: 61, pose: 'squat', act: 'hammer', look: { woman: true, wear: 'saree', head: 'pallu', low: '#3f7d55' } });
  f.souls.push({ x: 6.5, z: wet - 2, turn: Math.PI * 0.8, seed: 62, pose: 'sit', seatY: 0.1, look: { woman: false, wear: 'lungi', over: 'shawl', head: 'gamcha' } });
  f.bare.push([-24, -7.5, 27, a.deep + 4]);
  f.place('muller', 900);
  surface(play, pond);
  shore(play, pond, f, [[-13.1, 13.1, a.deep + 0.9], [13.1, 21.7, b.deep + 0.9]]);
  return [f];
}

/** The bathing steps of the Shivganga pond behind Ratneshwar Nath Mandir. */
export function shivganga(play: Play): Frame[] {
  const pond = pondAt(play, 281, -1059);
  if (!pond) return [];
  dig(play, pond, '#a08762');
  const s = alongShore(pond, 326, -1016);
  const back = 1.6;
  const [ox, oz] = [s.x - Math.sin(s.ry) * back, s.z - Math.cos(s.ry) * back];
  let y = -1e9;
  for (let i = -6; i <= 6; i += 2) for (const q of [-1.5, 0]) y = Math.max(y, play.world.ground(ox + Math.cos(s.ry) * i + Math.sin(s.ry) * q, oz - Math.sin(s.ry) * i + Math.cos(s.ry) * q));
  const f = new Frame(play, ox, y + 0.12, oz, s.ry);
  const k = f.kit;
  const a = flight(f, pond, 0, { w: 11.4, colors: ['#b4664a', '#a85c42', '#bd7256'], edge: '#f1e6cf', tread: 0.4, under: 0.55 });
  k.box(17, 1.9, 2.2, '#c9bda4', 0, -0.96, -1.15).box(17.2, 0.06, 2.3, '#b4664a', 0, 0, -1.15);
  for (const x of [-7.2, 7.2]) k.box(2.8, 2.6, 0.3, '#c9bda4', x, -1.3, 0.1);
  f.deck([[-8.6, -2.3], [8.6, -2.3], [8.6, 0.02], [-8.6, 0.02]], 0);
  apron(f, -8.6, 8.6, -2.25, 3.2, '#b39a74');
  for (const e of [-1, 1]) {
    const [x, z] = [e * 7.6, a.deep * 0.42];
    k.cyl(2.05, 2.25, 3.4, '#f3ecdc', x, 0.16 - 1.7, z, 8).cyl(2.2, 2.2, 0.16, '#e58a2e', x, 0.16, z, 8).cyl(2.12, 2.12, 0.14, '#b4664a', x, -0.6, z, 8);
    f.fence(Array.from({ length: 9 }, (_, i): P2 => [x + Math.sin((i / 8) * Math.PI * 2) * 2.1, z + Math.cos((i / 8) * Math.PI * 2) * 2.1]), 0.12);
    if (e < 0) { k.cyl(0.05, 0.06, 2.5, '#b08a52', x, 1.4, z, 7).add(new THREE.ConeGeometry(1.75, 0.65, 12), '#d97a34', x, 2.85, z).add(new THREE.ConeGeometry(1.79, 0.3, 12, 1, true), '#f4e3b8', x, 2.62, z).box(1.3, 0.35, 1, '#8a6240', x, 0.42, z + 0.3); }
    else k.box(1.1, 0.8, 1.1, '#f8f3e7', x, 0.62, z).box(1.24, 0.1, 1.24, '#e58a2e', x, 1.05, z).stamp(kiosk(0.95, 0.95, { wall: '#f8f3e7', trim: '#e58a2e', dome: '#e58a2e', tip: '#d9a92f' }, 10, 3), x, 1.08, z);
    f.fence([[e * 5.72, -0.1], [e * 5.72, a.deep + 1]], 0.1);
    k.box(0.4, 1.4, a.deep * 0.62, '#f3ecdc', 0, 0, 0, [0.32, 0, 0], [e * 5.85, -a.deep * 0.13 - 0.55, a.deep * 0.31]);
    f.lamp(x, 1.6, z, 0.1);
  }
  f.fence([[-5.8, a.wet], [5.8, a.wet]], 0.1).fence([[-5.8, a.deep + 0.9], [5.8, a.deep + 0.9]], 0.1);
  for (const [x, z] of [[-2.2, 0.6], [2.6, 1.1], [0.4, a.wet - 0.7]] as P2[]) k.lathe([[0.05, 0], [0.1, 0.02], [0.12, 0.09]], '#c9893a', x, -((f.y - pond.y + 0.55) * z) / a.deep + 0.1, z, 8);
  k.stamp(kalash('#d9a92f', 0.3), 0, 0.02, -2);
  const glint: V3[] = Array.from({ length: 9 }, (_, i): V3 => [-5.4 + i * 1.35, 0.1, -0.1]);
  for (const [x, yy, z] of glint) { k.lathe([[0.045, 0], [0.085, 0.045]], '#a8492c', x, 0.02, z, 7); f.lamp(x, yy, z, 0.04, '#ffb347'); }
  f.souls.push({ x: -1.4, z: a.wet - 0.9, turn: Math.PI, seed: 63, act: 'pray', look: { woman: false, wear: 'dhoti', over: 'shawl', head: 'bare', accent: '#d9d4c7' } });
  f.bare.push([-10, -4, 10, a.deep + 5]);
  f.place('shivganga');
  surface(play, pond);
  shore(play, pond, f, [[-5.7, 5.7, a.deep + 0.9]]);
  return [f];
}
