import * as THREE from 'three';
import { FONT } from '../city';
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

/** The gateway of Godda College: a plain grey-white frame with the name in Hindi, after press photographs of October 2026. */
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
  const [PALE, EDGE] = ['#d9d9d4', '#b9bab5'];
  const base = Math.min(f.low(-4, 0), f.low(4, 0));
  for (const s of [-1, 1]) {
    k.box(1.1, 6.1 - base, 1, PALE, s * 3.9, (6.1 + base) / 2, 0).box(1.24, 0.5, 1.14, EDGE, s * 3.9, base + 0.5, 0).box(0.7, 3.6, 0.04, '#e6e6e2', s * 3.9, 2.7, 0.51).box(0.7, 3.6, 0.04, '#e6e6e2', s * 3.9, 2.7, -0.51);
    f.solid(s * 3.9 - 0.56, -0.5, s * 3.9 + 0.56, 0.5);
    k.box(0.8, 2.7 - base, 0.7, PALE, s * 6.4, (2.7 + base) / 2, 0).box(0.94, 0.14, 0.84, EDGE, s * 6.4, 2.75, 0);
    k.box(1.76, 0.4, 0.6, PALE, s * 5.2, 2.5, 0);
    f.solid(s * 6.4 - 0.4, -0.35, s * 6.4 + 0.4, 0.35);
    wall(f, [s * 6.8, 0], [s * 27, 0], 1.75, '#dcdcd6', EDGE);
    f.lamp(s * 3.9, 6.95, 0, 0.12);
    for (let i = 0; i < 9; i++) k.box(0.03, 2, 0.03, '#2c3a33', s * 3.36, 1.15, 0.7 + i * 0.32);
    for (const y of [0.25, 1.2, 2.1]) k.box(0.035, 0.04, 2.7, '#2c3a33', s * 3.36, y, 1.98);
    f.solid(s * 3.36 - 0.05, 0.6, s * 3.36 + 0.05, 3.3);
  }
  k.box(9.1, 1.5, 0.9, PALE, 0, 5.95, 0).box(9.4, 0.18, 1.2, EDGE, 0, 6.78, 0).box(9.2, 0.08, 1, EDGE, 0, 5.2, 0);
  const text = (g: CanvasRenderingContext2D, w: number, h: number): void => { g.fillStyle = '#e3e3de'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a1f1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.62}px ${FONT}`; g.fillText('गोड्डा कॉलेज, गोड्डा', w / 2, h * 0.54, w * 0.94); };
  f.sign(6.6, 0.98, 0, 5.98, 0.47, text, 0, 1024);
  f.sign(6.6, 0.98, 0, 5.98, -0.47, text, Math.PI, 1024);
  const [bx, bz] = [8.6, 3.1];
  const by = f.low(bx, bz);
  for (const [y, h, c] of [[0.35, 0.7, '#1f7a3f'], [1.05, 0.7, '#f2f2ee'], [2.2, 0.3, '#ef8a2c']] as const) k.box(1.5, h, 1.5, c, bx, by + y, bz);
  for (const e of [-1, 1]) for (const d of [-1, 1]) k.box(0.1, 0.75, 0.1, '#f2f2ee', bx + e * 0.7, by + 1.7, bz + d * 0.7);
  k.box(1.36, 0.66, 1.36, '#33424a', bx, by + 1.72, bz).add(new THREE.CylinderGeometry(0.1, 1.3, 0.55, 4).rotateY(Math.PI / 4), '#ef8a2c', bx, by + 2.6, bz);
  f.solid(bx - 0.78, bz - 0.78, bx + 0.78, bz + 0.78);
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
