import * as THREE from 'three';
import { Kit, type V3 } from '../models';
import type { Play } from '../play';
import { along, Frame, House, words, type P2 } from './frame';
import { arch, flagpole, hoop, pane, path } from './shapes';

const [MAROON, WHITE] = ['#6b2523', '#f1ece1'];

/** Every paved way, so that trees can be kept off it. */
export const ways: { pts: P2[]; w: number }[] = [];

/** A strip of paving along points of the world, in slightly different patches. */
export function pave(play: Play, pts: P2[], w: number, tones: string[], lift = 0.07): void {
  const k = new Kit();
  ways.push({ pts, w });
  for (let i = 0; i + 1 < pts.length; i++) k.add(path((a, b) => play.world.ground(a, b), [pts[i], pts[i + 1]], w, lift + (i % 2) * 0.012), tones[i % tones.length]);
  for (const [x, z] of pts.slice(1, -1)) { const g = new THREE.CircleGeometry(w / 2, 14).rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, play.world.ground(x + p.getX(i), z + p.getZ(i)) + lift + 0.006); k.add(g, tones[0], x, 0, z); }
  const m = k.mesh();
  m.castShadow = false;
  play.scene.add(m);
  const mid = pts[Math.floor(pts.length / 2)];
  play.city.streamed.push({ x: mid[0], z: mid[1], far: 700, o: m });
}
/** A boundary wall that steps with the ground, solid along its whole length. */
export function wall(f: Frame, a: P2, b: P2, h: number, color: string, cap: string, thick = 0.22, bay = 3.2): void {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(L / bay));
  const ry = Math.atan2(a[1] - b[1], b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const [x, z] = at((i + 0.5) / n);
    const y = Math.max(f.low(...at(i / n)), f.low(...at((i + 1) / n)));
    f.kit.box(L / n, h + 1.4, thick, color, 0, 0, 0, [0, ry, 0], [x, y + h / 2 - 0.7, z]).box(L / n, 0.1, thick + 0.12, cap, 0, 0, 0, [0, ry, 0], [x, y + h + 0.05, z]);
    const [px, pz] = at(i / n);
    f.kit.box(0.36, h + 1.6, 0.36, cap, 0, 0, 0, [0, ry, 0], [px, y + h / 2 - 0.62, pz]);
  }
  f.kit.box(0.36, h + 1.6, 0.36, cap, 0, 0, 0, [0, ry, 0], [b[0], f.low(...b) + h / 2 - 0.62, b[1]]);
  f.fence([a, b], thick / 2 + 0.05);
}

/** The maroon and white arch of Godda College on the highway, after a photograph. */
export function collegeGate(play: Play): Frame[] {
  const { world } = play;
  const n = world.nearest(-585, 3195, 220, (r) => r.w >= 7);
  if (!n) return [];
  let [ox, oz] = [n.dz, -n.dx];
  if ((-585 - n.x) * ox + (3195 - n.z) * oz > 0) [ox, oz] = [-ox, -oz];
  const back = n.road.w / 2 + 4.6;
  const [x, z] = [n.x - ox * back, n.z - oz * back];
  const f = new Frame(play, x, world.ground(x, z) + 0.02, z, Math.atan2(ox, oz));
  const k = f.kit;
  const panel = (w: number, h: number, y: number, px: number, up: boolean, d: number): void => {
    const m = Math.round((up ? w : h) / 0.13);
    for (const s of [-1, 1]) { k.box(w, h, 0.02, WHITE, px, y, s * (d / 2 + 0.005)); for (let i = 0; i < m; i++) k.box(up ? 0.05 : w, up ? h : 0.05, 0.05, '#ffffff', up ? px - w / 2 + ((i + 0.5) * w) / m : px, up ? y : y - h / 2 + ((i + 0.5) * h) / m, s * (d / 2 + 0.03)); }
  };
  for (const s of [-1, 1]) {
    const p = s * 3.2;
    const lo = f.low(p, 0);
    k.box(1.2, 4.2 - lo, 0.95, MAROON, p, (4.2 + lo) / 2 - 0.2, 0).box(0.03, 3.7, 0.8, WHITE, p - s * 0.605, 2.0, 0).box(0.03, 3.7, 0.8, WHITE, p + s * 0.605, 2.0, 0);
    for (let i = 0; i < 4; i++) k.box(0.05, 0.14, 0.14, '#5b5a56', p - s * 0.61, 0.7 + i * 0.75, 0.05);
    panel(0.86, 1.9, 2.85, p, true, 0.95);
    panel(0.86, 1.25, 0.95, p, false, 0.95);
    k.box(1.3, 0.22, 1.05, WHITE, p, 4.1, 0).box(1.95, 0.42, 1.2, MAROON, p + s * 0.22, 4.4, 0).box(2.0, 0.06, 1.25, '#5d1d1b', p + s * 0.22, 4.62, 0);
    f.solid(p - 0.6, -0.48, p + 0.6, 0.48);
    const q = s * 6.05;
    const l2 = f.low(q, 0);
    k.box(0.95, 3 - l2, 0.75, MAROON, q, (3 + l2) / 2, 0).box(1.15, 0.2, 0.9, WHITE, q, 3.05, 0).box(1.3, 0.16, 1, MAROON, q, 3.22, 0);
    panel(0.66, 1.25, 2.1, q, true, 0.75);
    panel(0.66, 1.05, 0.78, q, false, 0.75);
    f.solid(q - 0.48, -0.38, q + 0.48, 0.38);
    k.prism(Array.from({ length: 11 }, (_, i): P2 => { const t = i / 10; return [-0.95 + 1.9 * t, 2.72 + Math.sin(t * Math.PI) * 0.42 + 0.3]; }).concat(Array.from({ length: 11 }, (_, i): P2 => { const t = 1 - i / 10; return [-0.95 + 1.9 * t, 2.72 + Math.sin(t * Math.PI) * 0.42]; })), 0.42, MAROON, s * 4.69, 0, 0);
    wall(f, [s * 6.55, 0], [s * 27, 0], 1.75, '#e8dfc8', MAROON);
    f.lamp(p, 4.75, 0.45, 0.11).lamp(p, 4.75, -0.45, 0.11);
  }
  const [R, cy] = [3.95, 1.72];
  const arc = (r: number, i: number): P2 => { const a = Math.acos(3.05 / R) + (i / 20) * (Math.PI - 2 * Math.acos(3.05 / R)); return [Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const band = (r0: number, r1: number, d: number, c: string): unknown => k.prism([...Array.from({ length: 21 }, (_, i) => arc(r1, i)), ...Array.from({ length: 21 }, (_, i) => arc(r0, 20 - i))], d, c, 0, 0, 0);
  band(R, R + 0.66, 0.6, MAROON);
  band(R + 0.62, R + 0.7, 0.68, '#5d1d1b');
  band(R - 0.03, R + 0.04, 0.66, '#d9c8b8');
  const text = (g: CanvasRenderingContext2D, w: number): void => { const m = w / 6.2; along(g, 'गोड्डा कॉलेज गोड्डा स्थापित-१९५४', m * 0.5, '#fbf7ee', (px) => (6.7 - cy - Math.sqrt((R + 0.3) ** 2 - (px / m - 3.1) ** 2)) * m, w, w * 0.92); };
  f.sign(6.2, 2.3, 0, 6.7 - 1.15, 0.315, text, 0, 1024, true);
  f.sign(6.2, 2.3, 0, 6.7 - 1.15, -0.315, text, Math.PI, 1024, true);
  const top = cy + R + 0.95;
  for (const s of [-1, 1]) for (const [i, [r, c]] of ([[0.78, '#5d1d1b'], [0.7, '#e9dfc9'], [0.62, MAROON], [0.47, '#efe6d2'], [0.4, '#8a5a3a'], [0.35, '#f1ead9'], [0.12, '#8a5a3a']] as [number, string][]).entries()) k.add(new THREE.CylinderGeometry(r, r, 0.08, 28), c, 0, 0, 0, [Math.PI / 2, 0, 0], [0, top, s * (0.16 + i * 0.012)]);
  k.add(new THREE.CylinderGeometry(0.78, 0.78, 0.3, 28), '#5d1d1b', 0, 0, 0, [Math.PI / 2, 0, 0], [0, top, 0]);
  for (let i = 0; i < 24; i++) k.box(0.05, 0.1, 0.02, '#f3ead6', 0, 0.54, 0, [0, 0, (i / 24) * Math.PI * 2], [0, top, 0.225]);
  for (let i = 0; i < 15; i++) { const [gx, gy] = arc(R - 0.02, 2 + i * 1.14); const h = 0.35 + ((i * 7) % 5) * 0.17; k.box(0.05, h, 0.05, i % 3 ? '#8a5a2c' : '#b5772f', gx, gy - h / 2, 0.2 - (i % 2) * 0.35).ball(0.07, '#a8662c', gx, gy - h, 0.2 - (i % 2) * 0.35, undefined, 5); }
  f.string(Array.from({ length: 11 }, (_, i): V3 => { const [gx, gy] = arc(R + 0.75, i * 2); return [gx, gy, 0.36]; }), ['#ffd98a'], 0.36);
  f.bare.push([-8, -3, 8, 6]);
  f.souls.push({ x: 4.6, z: 1.5, turn: 2.6, seed: 51, act: 'talk', look: { woman: false, wear: 'shirt', over: 'jacket', head: 'bare', neck: 'muffler' } });
  f.place('college gate', 800);
  const [gx, gz] = f.world(0, 4.4);
  const [ix, iz] = f.world(0, -3);
  pave(play, [[gx, gz], [ix, iz], [-478, 3228], [-503, 3212], [-535, 3206.5], [-560, 3181], [-569, 3167.8]], 3.6, ['#bfb092', '#b7a789', '#c4b79c']);
  return [f, collegeHall(play)];
}

/** The nearest college block: pale yellow, one storey, an arcaded verandah in front. */
function collegeHall(play: Play): Frame {
  const f = new House(play, play.world.buildings[7952], 0.42);
  const k = f.kit;
  const [Y, C, B] = ['#ecd88e', '#f7efd6', '#8a4a34'];
  f.walls(4.1, Y).roof(4.1, 0.16, '#c9c0ad').band(-1.6, 1.62, 0.06, B).band(0.02, 0.85, 0.03, '#d9b968', undefined, true).band(3.95, 0.16, 0.42, C).band(4.11, 0.62, 0.03, Y).band(4.73, 0.1, 0.09, B);
  const w = pane({ w: 1.15, h: 1.65, frame: C, shut: '#4f7a5e', bars: '#5b5a56', hood: C });
  for (const i of [1, 3]) f.row(i, 5, 2.05, w, 2.2);
  f.row(2, 4, 2.05, w, 2.2);
  f.row(0, 4, 2.05, pane({ w: 1.05, h: 1.6, frame: C, shut: '#4f7a5e', bars: '#5b5a56' }), 1.9, 0, 2.2);
  const [z0, z1] = [0.2, 3.1];
  k.box(15.2, 1.8, z1 - z0, '#a08a74', 0, -0.91, (z0 + z1) / 2).box(15.3, 0.06, z1 - z0 + 0.1, '#a8452f', 0, -0.02, (z0 + z1) / 2);
  const piers = [-7.35, -5.2, -3.3, -1.35, 1.35, 3.3, 5.2, 7.35];
  for (const x of piers) { k.box(0.46, 2.7, 0.46, Y, x, 1.35, z1 - 0.3).box(0.58, 0.34, 0.58, B, x, 0.17, z1 - 0.3).box(0.58, 0.14, 0.58, C, x, 1.95, z1 - 0.3); f.solid(x - 0.23, z1 - 0.53, x + 0.23, z1 - 0.07); }
  piers.slice(1).forEach((b, i) => { const a = piers[i]; const half = (b - a) / 2 - 0.23; k.prism(arch(b - a, 1.35, half, 0, Math.min(half, 0.95)), 0.36, Y, (a + b) / 2, 2.02, z1 - 0.3).prism(hoop(half, 0, 0.09, Math.min(half, 0.95)), 0.42, C, (a + b) / 2, 2.02, z1 - 0.3); if (i !== 3) k.box(b - a - 0.4, 0.07, 0.1, C, (a + b) / 2, 0.82, z1 - 0.3).box(b - a - 0.4, 0.07, 0.1, C, (a + b) / 2, 0.45, z1 - 0.3); });
  for (const [i, a] of piers.slice(0, -1).entries()) if (i !== 3) f.fence([[a, z1 - 0.3], [piers[i + 1], z1 - 0.3]]);
  k.box(15.6, 0.2, z1 - z0 + 0.5, C, 0, 3.46, (z0 + z1) / 2 + 0.15).box(15.3, 0.5, 0.16, Y, 0, 3.8, z1 + 0.05).box(15.5, 0.1, 0.26, B, 0, 4.08, z1 + 0.05);
  k.prism([[-2.9, 0], [-2.9, 0.95], [-2.1, 1.05], [-1.5, 1.5], [0, 1.85], [1.5, 1.5], [2.1, 1.05], [2.9, 0.95], [2.9, 0]], 0.24, Y, 0, 3.7, z1 + 0.06).prism([[-2.9, 0.95], [-2.1, 1.05], [-1.5, 1.5], [0, 1.85], [1.5, 1.5], [2.1, 1.05], [2.9, 0.95], [2.9, 1.06], [2.1, 1.17], [1.5, 1.62], [0, 1.98], [-1.5, 1.62], [-2.1, 1.17], [-2.9, 1.06]], 0.34, B, 0, 3.7, z1 + 0.06);
  f.sign(4.5, 0.86, 0, 4.33, z1 + 0.2, words(Y, '#6d2a22', 'गोड्डा कॉलेज, गोड्डा', 'GODDA COLLEGE, GODDA  ESTD. 1954', '#ecd88e'));
  f.deck([[-7.6, 0.1], [7.6, 0.1], [7.6, z1], [-7.6, z1]], 0).fence([[-7.6, 0.2], [-7.6, z1 - 0.3]]).fence([[7.6, 0.2], [7.6, z1 - 0.3]]);
  const deep = f.stairs(-1.7, 1.7, z1, '#a8452f', '#95402c');
  for (const s of [-1, 1]) { const y = f.low(s * 2.1, z1 + 0.6); k.box(0.7, 0.75 - y, 1.2, '#d9b968', s * 2.12, (0.35 + y) / 2, z1 + 0.62).lathe([[0.2, 0], [0.26, 0.24], [0.3, 0.26]], '#b4664a', s * 2.12, 0.6, z1 + 0.62, 10).ball(0.32, '#5d7a3c', s * 2.12, 1.06, z1 + 0.62, [1, 1, 1], 7); f.solid(s * 2.12 - 0.35, z1, s * 2.12 + 0.35, z1 + 1.2); }
  f.door('#6d4a34', '#4f7a5e');
  const [px, pz] = [-5.4, z1 + deep + 3.6];
  k.stamp(flagpole(7.5), px, f.low(px, pz), pz);
  f.solid(px - 0.55, pz - 0.55, px + 0.55, pz + 0.55);
  notice(f, 4.9, z1 + 2.2, ['#fffdf2', '#dfe9f4', '#fff6c9'], 2.4);
  for (const x of [-5.2, 5.2]) f.lamp(x, 3.2, 1.6, 0.09, '#f4f8ff');
  f.lamp(0, 3.2, 1.6, 0.1, '#f4f8ff');
  f.souls.push({ x: 3.6, z: z1 + 2.9, turn: Math.PI * 1.15 + Math.PI, seed: 52, act: 'point', look: { woman: false, wear: 'shirt', over: 'sweater' } }, { x: 4.5, z: z1 + 3.3, turn: 0, seed: 53, look: { woman: true, wear: 'salwar', over: 'sweater', head: 'bare' } });
  f.yard = 9;
  f.finish(900);
  return f;
}

/** A glass-less notice board on two legs with papers pinned to it. */
export function notice(f: Frame, x: number, z: number, papers: string[], w = 1.8, turn = 0): void {
  const y = f.low(x, z);
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const at = (a: number, up: number, out: number): V3 => [x + a * c + out * s, y + up, z - a * s + out * c];
  for (const e of [-1, 1]) f.kit.box(0.07, 2.2, 0.07, '#4a5a52', 0, 0, 0, [0, turn, 0], at(e * (w / 2), 1, 0));
  f.kit.box(w, 1.1, 0.06, '#5b7a66', 0, 0, 0, [0, turn, 0], at(0, 1.5, 0)).box(w + 0.3, 0.05, 0.45, '#8d9296', 0, 0, 0, [0.2, turn, 0], at(0, 2.16, 0.05));
  for (let i = 0; i < Math.floor(w / 0.3) * 2; i++) f.kit.box(0.22, 0.3, 0.012, papers[i % papers.length], 0, 0, 0, [0, turn, ((i * 7) % 5) * 0.03 - 0.06], at(-w / 2 + 0.2 + (i % Math.floor(w / 0.3)) * 0.3, 1.74 - Math.floor(i / Math.floor(w / 0.3)) * 0.42, 0.04));
  f.fence([[x - (w / 2) * c, z + (w / 2) * s], [x + (w / 2) * c, z - (w / 2) * s]], 0.08);
}
