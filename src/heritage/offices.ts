import * as THREE from 'three';
import { Kit, type V3 } from '../models';
import type { Play } from '../play';
import { notice, wall } from './college';
import { Frame, House, words, type P2 } from './frame';
import { arch, flagpole, hoop, pane } from './shapes';

const PAPER = ['#fffdf2', '#e8eef6', '#fff6c9', '#fbe6e0'];

function flag(f: Frame, x: number, z: number, h: number): void {
  f.kit.stamp(flagpole(h), x, f.low(x, z), z);
  f.solid(x - 0.55, z - 0.55, x + 0.55, z + 0.55);
}
/** A tiled roof with two slopes. The ridge runs along z, or along x when across is set. */
function gable(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, rise: number, tile: string, wallColor: string, across = false): void {
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [half, L] = across ? [Math.abs(z1 - z0) / 2, Math.abs(x1 - x0)] : [Math.abs(x1 - x0) / 2, Math.abs(z1 - z0)];
  const turn: V3 = [0, across ? Math.PI / 2 : 0, 0];
  const over = 0.65;
  const drop = (rise * over) / half;
  k.prism([[-half - over, -drop], [0, rise], [half + over, -drop], [half + over, -drop - 0.13], [0, rise - 0.2], [-half - over, -drop - 0.13]], L + over * 1.6, tile, 0, 0, 0, turn, [cx, y + 0.16, cz]);
  k.prism([[-half, 0], [0, rise - 0.08], [half, 0]], L - 0.04, wallColor, 0, 0, 0, turn, [cx, y, cz]);
  const pitch = Math.atan2(rise, half);
  const slope = Math.hypot(half + over, rise + drop);
  const n = Math.round(L / 0.95);
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(slope, 0.07, 0.2), i % 3 ? '#8f452e' : '#b5654a').last((g) => g.rotateZ(-s * pitch).translate(s * (half + over) * 0.5, (rise - drop) / 2 + 0.17, -L / 2 + (L * i) / n).rotateY(turn[1]).translate(cx, y, cz));
  k.box(0.34, 0.16, L + over * 1.6, '#8f452e', 0, rise + 0.17, 0, turn, [cx, y, cz]);
  for (const e of [-1, 1]) k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14), '#4f4a42', 0, 0, 0, [Math.PI / 2, 0, 0]).last((g) => g.translate(0, rise * 0.42, e * (L / 2)).rotateY(turn[1]).translate(cx, y, cz));
}

/** Civil Court: faded brick and cream, a tall white portico, two storeys. */
export function court(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[13398], 0.5);
  const k = f.kit;
  const [B, C] = ['#b9654c', '#f3e9d3'];
  const [H, m] = [7.2, 0];
  f.walls(H, B).roof(H, 0.2, '#c9c0ad').band(-1.6, 1.62, 0.09, '#8a8478').band(0.02, 0.3, 0.05, C, undefined, true).band(3.35, 0.24, 0.1, C).band(H - 0.25, 0.3, 0.32, C).band(H + 0.05, 0.12, 0.42, C).band(H + 0.17, 0.2, 0.0, B).band(H + 0.85, 0.12, 0.08, C);
  const rail = new Kit().lathe([[0.09, 0], [0.05, 0.1], [0.1, 0.26], [0.05, 0.42], [0.09, 0.5]], C, 0, 0, -0.06, 7);
  for (const s of f.sides()) f.row(s.i, Math.round(s.L / 0.42), H + 0.36, rail, 0.3);
  const quoin = new Kit();
  for (let i = 0; i < 9; i++) quoin.box(i % 2 ? 0.62 : 0.42, 0.34, 0.09, C, 0, 0.6 + i * 0.74, 0.03);
  for (const x of [f.left + 0.3, f.right - 0.3]) k.stamp(quoin, x, 0, 0.2);
  const low = pane({ w: 1.05, h: 1.65, frame: C, shut: '#3f5f78', bars: '#4b4a48', arch: true });
  const up = pane({ w: 1.05, h: 1.5, frame: C, shut: '#3f5f78', bars: '#4b4a48', hood: C });
  for (const x of [-6.35, -4.2, 4.2, 6.2]) k.stamp(low, x, 1.65, 0.2).stamp(up, x, 5.1, 0.2).prism(hoop(0.72, 0, 0.16, 0.72, 10), 0.14, C, x, 2.5, 0.24);
  for (const i of [1, 3]) f.row(i, 2, 5.1, up, 1.4).row(i, 2, 1.8, low, 1.4);
  f.row(2, 5, 5.1, up, 1.6).row(2, 5, 1.8, low, 1.6);
  const z1 = 3.3;
  k.box(6.6, 2, z1, '#a39c8f', m, -1.01, z1 / 2 + 0.1).box(6.7, 0.07, z1 + 0.1, '#c9c2b4', m, -0.03, z1 / 2 + 0.12);
  const col = new Kit().box(0.78, 0.22, 0.78, C, 0, 0.11, 0).cyl(0.36, 0.38, 0.14, C, 0, 0.29, 0, 16).cyl(0.26, 0.32, 5.5, '#faf4e6', 0, 3.1, 0, 16).cyl(0.4, 0.27, 0.26, C, 0, 5.95, 0, 16).box(0.84, 0.16, 0.84, C, 0, 6.15, 0);
  for (const x of [-2.85, -1.35, 1.35, 2.85]) { k.stamp(col, x, 0, z1 - 0.35); f.post(x, z1 - 0.35, 0.36); }
  k.box(6.9, 0.62, z1 + 0.35, C, m, 6.54, z1 / 2 + 0.2).box(7.2, 0.14, z1 + 0.65, B, m, 6.92, z1 / 2 + 0.3).prism([[-3.6, 0], [0, 1.65], [3.6, 0]], 0.5, C, m, 6.99, z1 + 0.15).prism([[-2.8, 0.18], [0, 1.4], [2.8, 0.18]], 0.06, B, m, 6.99, z1 + 0.42).prism([[-3.6, 0], [0, 1.65], [3.6, 0]], z1, '#b8ad98', m, 6.98, z1 / 2);
  const g = '#e3b84a';
  k.box(0.05, 0.86, 0.04, g, m, 7.68, z1 + 0.47).box(1.2, 0.05, 0.04, g, m, 8.0, z1 + 0.47).ball(0.07, g, m, 8.14, z1 + 0.47).box(0.44, 0.06, 0.05, g, m, 7.27, z1 + 0.47);
  for (const s of [-1, 1]) { for (const e of [-1, 1]) k.box(0.02, 0.34, 0.02, g, 0, 0, 0, [0, 0, e * 0.45], [m + s * 0.58 + e * 0.075, 7.84, z1 + 0.47]); k.prism([[-0.2, 0], [0.2, 0], [0.1, -0.1], [-0.1, -0.1]], 0.05, g, m + s * 0.58, 7.68, z1 + 0.47); }
  k.box(5.6, 0.16, 1.5, C, m, 3.42, 0.95);
  for (let x = -2.6; x <= 2.6; x += 0.26) k.box(0.04, 0.8, 0.04, '#4b4a48', x, 3.9, 1.62);
  k.box(5.5, 0.06, 0.07, '#4b4a48', m, 4.32, 1.62).stamp(pane({ w: 1.5, h: 2, frame: C, shut: '#3f5f78' }), 0, 4.75, 0.2);
  f.sign(5.9, 0.56, 0, 6.54, z1 + 0.4, words('#f3e9d3', '#7a2a1f', 'व्यवहार न्यायालय, गोड्डा', 'CIVIL COURT, GODDA', '#f3e9d3'));
  f.deck([[-3.3, 0.1], [3.3, 0.1], [3.3, z1], [-3.3, z1]], 0).fence([[-3.3, 0.2], [-3.3, z1 - 0.2]]).fence([[3.3, 0.2], [3.3, z1 - 0.2]]);
  f.stairs(-2.5, 2.5, z1, '#bdb5a6', '#aba394');
  for (const s of [-1, 1]) { const y = f.low(s * 2.9, z1 + 0.5); k.box(0.75, 0.5 - y, 1.1, B, s * 2.9, (0.1 + y) / 2, z1 + 0.56).box(0.85, 0.1, 1.2, C, s * 2.9, 0.1, z1 + 0.56); f.solid(s * 2.9 - 0.37, z1, s * 2.9 + 0.37, z1 + 1.1); }
  f.door('#5b3a26', '#6d4a30');
  flag(f, 5.6, 6, 8);
  notice(f, 5.8, 1.5, PAPER, 2.4);
  const [tx, tz] = [-4.7, 6.4];
  const y = f.low(tx, tz);
  for (const [x, z] of [[-1.4, -1.2], [1.4, -1.2], [-1.4, 1.2], [1.4, 1.2]]) { k.cyl(0.03, 0.035, 2.3, '#b08a52', tx + x, y + 1.15, tz + z, 6); f.post(tx + x, tz + z, 0.06); }
  k.box(3.2, 0.03, 1.5, '#2f6fb0', 0, 0, 0, [0.22, 0, 0], [tx, y + 2.42, tz + 0.7]).box(3.2, 0.03, 1.5, '#2b66a4', 0, 0, 0, [-0.22, 0, 0], [tx, y + 2.42, tz - 0.7]).box(1.3, 0.05, 0.7, '#8a6240', tx, y + 0.74, tz);
  for (const [x, z] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) k.box(0.05, 0.74, 0.05, '#6d4a30', tx + x, y + 0.37, tz + z);
  k.box(0.38, 0.12, 0.32, '#3a3f45', tx - 0.2, y + 0.82, tz).box(0.42, 0.05, 0.05, '#1c1c1e', tx - 0.2, y + 0.92, tz + 0.12).box(0.24, 0.26, 0.01, '#fffdf2', 0, 0, 0, [-0.25, 0, 0], [tx - 0.2, y + 1.02, tz + 0.12]).box(0.24, 0.09, 0.3, '#e8dcc0', tx + 0.38, y + 0.81, tz).box(0.6, 0.45, 0.36, '#2f7f8f', tx, y + 0.24, tz - 0.85);
  f.solid(tx - 0.7, tz - 0.4, tx + 0.7, tz + 0.4, 1);
  f.souls.push({ x: tx, z: tz - 0.85, turn: Math.PI, seed: 21, pose: 'sit', seatY: 0.46, act: 'write', look: { woman: false, wear: 'shirt', over: 'vest', head: 'bare', face: 'glasses' } });
  f.souls.push({ x: 1.2, z: 6.6, seed: 22, way: [[-1.6, 5.6], [3.6, 5.2], [3.2, 8.6], [-1.2, 8.8]], pace: 0.85, look: { woman: false, wear: 'shirt', top: '#f4f2ec', low: '#23242a', over: 'jacket', accent: '#1d1d22', head: 'bare', neck: 'none', face: 'glasses' }, hold: () => new Kit().box(0.05, 0.3, 0.24, '#c9a86a', 0, -0.05, 0).mesh() });
  for (const x of [-2.1, 2.1]) f.lamp(x, 3.2, 1.6, 0.1, '#f4f8ff');
  f.lamp(0, 5.7, 1.6, 0.12, '#f4f8ff');
  f.yard = 10;
  f.finish(1000);
  return [f];
}

/** Old Collectorate: one long storey under tiled roofs with a deep pillared verandah. */
export function oldCollectorate(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[10756], 0.4);
  const k = f.kit;
  const [L, R, T, G] = ['#e9dfc6', '#9a4a34', '#a5563b', '#3f6a55'];
  const H = 3.95;
  f.walls(H, L).band(-1.6, 1.62, 0.12, '#8f8576').band(0.02, 0.9, 0.03, R, undefined, true).band(H - 0.14, 0.14, 0.12, '#cfc3a6');
  gable(k, -20.6, -11, -5.4, 19.3, H, 3, T, L);
  gable(k, -5.5, -11, 5.5, 0.2, H, 2.7, T, L);
  gable(k, -16, -70, -4.5, -10.4, H, 2.6, T, L);
  gable(k, -21.9, -80.1, 4.1, -69.4, H, 2.8, T, L, true);
  const win = pane({ w: 1.15, h: 1.9, frame: '#f4ecd8', shut: G, bars: '#5b5a56', hood: T });
  const slim = pane({ w: 0.9, h: 1.9, frame: '#f4ecd8', shut: G, bars: '#5b5a56' });
  for (const s of f.sides()) if (!s.front && s.L > 5) f.row(s.i, Math.max(2, Math.floor(s.L / 4.6)), 2.05, s.i === 6 ? slim : win, 1.9);
  const column = new Kit().box(0.56, 0.3, 0.56, R, 0, 0.15, 0).cyl(0.2, 0.25, 2.1, '#f6f0e0', 0, 1.35, 0, 12).cyl(0.29, 0.21, 0.14, '#f6f0e0', 0, 2.46, 0, 12).box(0.6, 0.12, 0.6, '#f6f0e0', 0, 2.6, 0);
  const lean = (x0: number, z0: number, x1: number, z1: number, n: number, gap: number, along: boolean): void => {
    const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
    const y = Math.min(f.low(x0, z0), f.low(x1, z1), f.low(x1, z0), f.low(x0, z1));
    k.box(w, 0.6 - y, d, '#a39a8a', cx, (y - 0.6) / 2 - 0.01, cz).box(w + 0.1, 0.05, d + 0.1, R, cx, -0.03, cz);
    f.deck([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0);
    for (let i = 0; i < n; i++) {
      const t = -0.5 + i / (n - 1);
      if (Math.abs(t) * (along ? d : w) < gap) continue;
      const [px, pz] = along ? [x1 - 0.32, cz + t * (d - 0.7)] : [cx + t * (w - 0.7), z1 - 0.32];
      k.stamp(column, px, 0, pz);
      f.post(px, pz, 0.27);
    }
    if (along) k.box(0.24, 0.24, d, '#6d4a34', x1 - 0.32, 2.76, cz).box(w + 1.05, 0.12, d + 0.7, T, 0, 0, 0, [0, 0, -0.32], [cx + 0.2, 3.2, cz]);
    else k.box(w, 0.24, 0.24, '#6d4a34', cx, 2.76, z1 - 0.32).box(w + 0.7, 0.12, d + 1.05, T, 0, 0, 0, [0.32, 0, 0], [cx, 3.2, cz + 0.2]);
    const m = Math.round((along ? d : w) / 0.95);
    for (let i = 0; i <= m; i++) { const q = -0.5 + i / m; if (along) k.box(w + 1.05, 0.06, 0.2, i % 3 ? '#8f452e' : '#b5654a', 0, 0.08, 0, [0, 0, -0.32], [cx + 0.2, 3.2, cz + q * d]); else k.box(0.2, 0.06, d + 1.05, i % 3 ? '#8f452e' : '#b5654a', 0, 0.08, 0, [0.32, 0, 0], [cx + q * w, 3.2, cz + 0.2]); }
  };
  lean(-5.35, 0.2, 5.5, 2.9, 6, 1.2, false);
  lean(-4.4, -68.9, -1.7, -11.2, 19, -1, true);
  k.prism(arch(3.4, 1.3, 1.25, -0.2, 0.75), 0.2, '#f6f0e0', 0, 2.55, 2.95).prism([[-1.9, 0], [0, 1.15], [1.9, 0]], 0.26, '#f6f0e0', 0, 3.85, 2.95).prism([[-1.98, 0], [0, 1.24], [1.98, 0], [1.98, 0.14], [0, 1.4], [-1.98, 0.14]], 0.5, T, 0, 3.86, 2.95);
  f.sign(3.3, 0.6, 0, 3.55, 3.07, words('#f6f0e0', '#7a2f22', 'पुराना समाहरणालय, गोड्डा', 'OLD COLLECTORATE, GODDA', '#9a4a34'));
  f.stairs(-1.5, 1.5, 2.9, '#a39a8a', '#8f8576');
  f.door('#f4ecd8', G, (w, h) => { const d = new Kit().box(w - 0.02, h - 0.03, 0.05, G, w / 2, h / 2, 0); for (let y = 0.95; y < h - 0.15; y += 0.1) d.box(w * 0.72, 0.035, 0.05, '#5b8a72', w / 2, y, 0.03, [0, 0, 0]); return d.box(w * 0.72, 0.6, 0.07, '#4f7a64', w / 2, 0.45, 0); });
  k.box(1.7, 0.06, 0.4, '#8a6240', -3.4, 0.46, 0.75).box(1.7, 0.34, 0.05, '#7a5233', -3.4, 0.74, 0.55);
  for (const x of [-4.1, -2.7]) k.box(0.07, 0.46, 0.36, '#6d4a30', x, 0.23, 0.75);
  f.solid(-4.3, 0.5, -2.5, 0.95, 1);
  for (const [x, z, y] of [[-13, 6, 6.4], [-10.2, -30, 6.1], [-10.2, -52, 6.1]]) k.box(0.9, 1.5, 0.9, '#a8553c', x, y + 0.6, z).box(1.1, 0.2, 1.1, '#cfc3a6', x, y + 1.4, z);
  notice(f, 7.4, 2.6, PAPER, 2.1, 0.5);
  const [px, pz] = [-3.9, 5.6];
  const py = f.low(px, pz);
  k.cyl(0.09, 0.09, 0.9, '#3f7a5a', px, py + 0.45, pz, 9).cyl(0.13, 0.13, 0.26, '#3f7a5a', px, py + 0.98, pz, 9).box(0.05, 0.05, 0.75, '#3f7a5a', 0, 0, 0, [-0.35, 0.6, 0], [px + 0.2, py + 1.2, pz + 0.28]).cyl(0.045, 0.045, 0.26, '#3f7a5a', 0, 0, 0, 7, [0, 0, 1.2], [px - 0.17, py + 0.86, pz]).box(1.7, 0.12, 1.5, '#b3aa9a', px - 0.3, py + 0.05, pz);
  f.post(px, pz, 0.16);
  flag(f, 8.2, 6.2, 7.5);
  f.souls.push({ x: -3.4, z: 0.78, turn: Math.PI, seed: 23, pose: 'sit', seatY: 0.47, look: { woman: false, wear: 'dhoti', over: 'shawl', head: 'gamcha', face: 'moustache' } });
  f.souls.push({ x: 3, z: 1.5, seed: 24, way: [[3.6, 1.4], [-1.8, 1.5]], pace: 0.6, look: { woman: false, wear: 'shirt', over: 'sweater', head: 'bare', face: 'glasses' }, hold: () => new Kit().box(0.05, 0.3, 0.24, '#b5402f', 0, -0.05, 0).box(0.05, 0.3, 0.24, '#c9a86a', 0.06, -0.05, 0).mesh() });
  for (const x of [-2.6, 2.6]) f.lamp(x, 2.5, 1.6, 0.09, '#ffdf9e');
  for (let z = -64; z < -12; z += 13) f.lamp(-3, 2.5, z, 0.1, '#ffdf9e');
  f.yard = 8;
  f.finish(1000);
  return [f];
}

/** A bicycle with a carrier. */
const cycle = (color: string): Kit => {
  const k = new Kit();
  for (const z of [-0.52, 0.52]) { k.ring(0.32, 0.022, '#1b1b1c', 0, 0.34, z, [0, Math.PI / 2, 0]).cyl(0.03, 0.03, 0.09, '#9a9da0', 0, 0, 0, 7, [0, 0, Math.PI / 2], [0, 0.34, z]); for (let i = 0; i < 4; i++) k.box(0.006, 0.62, 0.006, '#c9ccd0', 0, 0, 0, [(i * Math.PI) / 4, 0, 0], [0, 0.34, z]); }
  const bar = (a: V3, b: V3): unknown => k.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], 0.018, color, 5);
  bar([0, 0.34, -0.52], [0, 0.98, -0.36]); bar([0, 0.85, -0.39], [0, 0.86, 0.2]); bar([0, 0.8, -0.4], [0, 0.32, 0.08]); bar([0, 0.92, 0.22], [0, 0.32, 0.08]); bar([0, 0.34, 0.52], [0, 0.82, 0.2]); bar([0, 0.34, 0.52], [0, 0.32, 0.08]);
  return k.box(0.46, 0.025, 0.025, '#c9ccd0', 0, 1.02, -0.34).box(0.13, 0.06, 0.24, '#2a211b', 0, 0.96, 0.24).box(0.2, 0.02, 0.42, '#5b5f63', 0, 0.72, 0.55).box(0.3, 0.28, 0.34, '#b08a52', 0, 0.88, 0.56);
};

/** Head Post Office: low, flat roofed, in the red and cream of Indian post offices, with a red pillar box outside. */
export function postOffice(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[14283], 0.34);
  const k = f.kit;
  const [C, R, D] = ['#f1e3bd', '#b7261f', '#8a1a17'];
  const H = 3.95;
  f.walls(H, C).roof(H, 0.2, '#c9c0ad').band(-1.6, 1.62, 0.08, D).band(0.02, 0.5, 0.03, R, undefined, true).band(H - 0.2, 0.95, 0.5, R).band(H + 0.75, 0.08, 0.56, C).band(H - 0.28, 0.08, 0.56, C);
  const fin = new Kit().box(0.14, 3.1, 0.5, R, 0, 2.05, 0.22);
  const strip = pane({ w: 0.85, h: 1.7, frame: '#fbf3dc', bars: '#5b5a56' });
  for (const x of [-4.95, -3.75, -2.55, 2.45, 3.65, 4.85]) k.stamp(fin, x, 0, 0.2);
  for (const x of [-4.35, -3.15, 3.05, 4.25]) k.stamp(strip, x, 1.95, 0.2);
  for (const s of f.sides()) if (!s.front && s.L > 5) { const n = Math.floor(s.L / 2.2); f.row(s.i, n, 1.95, strip, 1.2); f.row(s.i, n + 1, 0, fin, 0.25); }
  k.box(4.9, 1.2, 2.1, '#a08a74', 0, -0.61, 1.2).box(5, 0.05, 2.2, D, 0, -0.03, 1.2).box(5.6, 0.16, 3, C, 0, 0, 0, [-0.1, 0, 0], [0, 2.95, 1.6]).box(5.7, 0.26, 0.12, R, 0, 3.08, 3.08);
  for (const s of [-1, 1]) for (const e of [-0.42, 0.42]) k.box(0.17, 3.05, 0.17, R, 0, 0, 0, [0, 0, -e * 0.62], [s * 2.02 + e * 0.98, 1.42, 1.95]);
  for (const s of [-1, 1]) f.post(s * 2.02, 1.95, 0.22);
  f.deck([[-2.45, 0.1], [2.45, 0.1], [2.45, 2.25], [-2.45, 2.25]], 0);
  f.stairs(-2.45, 1.0, 2.25, '#b8ae9d', '#a39a8a', 0, 0.3);
  f.sign(8.6, 0.84, 0, H + 0.27, 0.735, words(R, '#fff3cf', 'प्रधान डाकघर, गोड्डा', 'HEAD POST OFFICE, GODDA', '#f2c230'), 0, 1024);
  f.door('#6d4a34', '#8a1a17');
  const [bx, bz] = [3.55, 1.7];
  const y = f.low(bx, bz);
  k.cyl(0.33, 0.35, 0.26, '#1b1b1c', bx, y + 0.13, bz, 20).cyl(0.29, 0.29, 1.12, '#c8201b', bx, y + 0.8, bz, 20).cyl(0.33, 0.33, 0.07, '#a01713', bx, y + 1.36, bz, 20).lathe([[0.35, 0], [0.34, 0.05], [0.2, 0.15], [0.001, 0.2]], '#c8201b', bx, y + 1.39, bz, 20).box(0.3, 0.045, 0.05, '#1b1b1c', bx, y + 1.19, bz + 0.275).box(0.34, 0.03, 0.09, '#a01713', bx, y + 1.235, bz + 0.29).ring(0.025, 0.008, '#e3b84a', bx + 0.13, y + 0.6, bz + 0.285);
  f.sign(0.32, 0.36, bx, y + 0.92, bz + 0.297, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a1a17'; g.font = `700 ${h * 0.2}px "Kohinoor Devanagari",sans-serif`; g.fillText('लेटर बॉक्स', w / 2, h * 0.38, w * 0.9); g.font = `700 ${h * 0.14}px sans-serif`; g.fillText('LETTER BOX', w / 2, h * 0.68, w * 0.9); }, 0, 128);
  f.post(bx, bz, 0.34);
  for (const [i, c] of ['#c8201b', '#2456a4', '#2f8a4e'].entries()) k.box(0.32, 0.44, 0.22, c, -2.0 + i * 0.4, 1.35, 0.33).box(0.22, 0.03, 0.02, '#111', -2.0 + i * 0.4, 1.48, 0.45);
  k.stamp(cycle('#a01713'), 4.75, f.low(4.75, 1.9), 1.9, 0.5);
  f.solid(4.5, 1.2, 5.05, 2.6, 1);
  notice(f, -4.1, 1.35, PAPER, 1.7);
  flag(f, -6.9, 1.4, 7);
  f.souls.push({ x: 4.1, z: 2.5, turn: 0.4, seed: 25, act: 'count', look: { woman: false, wear: 'uniform', top: '#a88d5c', low: '#a88d5c', over: 'sweater', accent: '#5a5030', head: 'monkey', neck: 'none', face: 'moustache' }, hold: () => new Kit().box(0.02, 0.12, 0.2, '#fffdf2', 0, 0, 0).box(0.02, 0.11, 0.19, '#e8dcc0', 0.02, 0.01, 0.01).mesh() });
  f.souls.push({ x: -1.2, z: 1.2, turn: 0.2, seed: 26, look: { woman: true, wear: 'saree', over: 'shawl', head: 'pallu', low: '#2f7f8f' }, hold: () => new Kit().box(0.015, 0.11, 0.2, '#fffdf2', 0, 0, 0).mesh() });
  for (const x of [-1.6, 1.6]) f.lamp(x, 2.75, 1.4, 0.1, '#f4f8ff');
  f.yard = 4;
  f.finish(900);
  return [f];
}

/** Godda Nagar Thana: three storeys banded red and blue, a radio mast, sandbags and a jeep at the gate. */
export function thana(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[12931], 0.3);
  const k = f.kit;
  const [W, R, B] = ['#efeadd', '#c22f27', '#1d3f86'];
  const H = 10;
  f.walls(H, W).roof(H, 0.2, '#c9c0ad').band(-1.6, 1.62, 0.07, B).band(0.02, 0.62, 0.03, B, undefined, true).band(0.64, 0.24, 0.035, R, undefined, true).band(H - 0.1, 0.12, 0.3, W).band(H + 0.02, 0.75, 0.02, W).band(H + 0.77, 0.12, 0.07, B);
  for (const y of [3.05, 6.25]) f.band(y, 0.3, 0.06, R).band(y + 0.3, 0.3, 0.06, B);
  const cell = pane({ w: 1.25, h: 1.25, frame: B, bars: '#4b4a48', hood: W, dark: '#1f272c' });
  const shut = pane({ w: 1.1, h: 1.3, frame: W, shut: '#6b7f98', bars: '#4b4a48', hood: W });
  for (const x of [-3.7, 3.45]) { k.stamp(cell, x, 1.85, 0.2).stamp(shut, x, 4.95, 0.2).stamp(shut, x, 8.15, 0.2); }
  for (const i of [1, 3]) f.row(i, 2, 4.95, shut, 1.6).row(i, 2, 8.15, shut, 1.6).row(i, 2, 1.85, cell, 1.6);
  f.row(2, 3, 4.95, shut, 1.8).row(2, 3, 8.15, shut, 1.8);
  k.box(3.1, 6.6, 0.24, W, -0.1, 6.75, 0.55).box(3.1, 0.2, 0.62, B, -0.1, 3.5, 0.45);
  for (let r = 0; r < 14; r++) for (let c = 0; c < 7; c++) if (r % 7 !== 6) k.box(0.24, 0.26, 0.03, '#3b444a', -1.3 + c * 0.4, 4.1 + r * 0.42, 0.68);
  k.box(4, 0.22, 2.6, W, 0, 2.95, 1.4).box(4.1, 0.34, 0.12, R, 0, 2.95, 2.72).box(4.1, 0.12, 0.13, B, 0, 2.72, 2.72);
  for (const x of [-1.8, 1.8]) { k.box(0.34, 2.85, 0.34, W, x, 1.42, 2.4).box(0.38, 0.5, 0.38, B, x, 0.25, 2.4).box(0.38, 0.22, 0.38, R, x, 0.61, 2.4); f.post(x, 2.4, 0.22); }
  k.box(4, 1, 2.5, '#9b958a', 0, -0.51, 1.4);
  f.deck([[-2, 0.1], [2, 0.1], [2, 2.65], [-2, 2.65]], 0);
  f.stairs(-2, 2, 2.65, '#a8a195', '#948d80', 0, 0.3);
  f.sign(3.9, 0.85, 0, 3.52, 2.76, words(B, '#ffffff', 'गोड्डा नगर थाना', 'GODDA NAGAR THANA (POLICE)', R));
  k.box(4, 0.95, 0.08, '#17336d', 0, 3.52, 2.7);
  f.door('#4b4a48', '#5b6a78', (w, h) => { const d = new Kit().box(w - 0.02, 0.9, 0.05, '#4a5a68', w / 2, 0.46, 0).box(w - 0.02, 0.07, 0.05, '#3a444c', w / 2, h - 0.06, 0); for (let x = 0.06; x < w; x += 0.1) d.box(0.022, h - 0.95, 0.03, '#3a444c', x, 0.9 + (h - 0.95) / 2, 0); return d; });
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [0, 0.4]]) k.cyl(0.03, 0.04, 8.5, '#c22f27', 0, 0, 0, 5, [z * 0.05, 0, -x * 0.05], [x + 2.6, H + 4.4, z - 4.2]);
  for (let i = 0; i < 12; i++) { const s = 1 - i * 0.045; for (let q = 0; q < 3; q++) k.box(0.7 * s, 0.03, 0.03, i % 4 < 2 ? '#c22f27' : '#f4f0e6', 0, 0, 0.2 * s, [0, (q / 3) * Math.PI * 2, 0.5], [2.6, H + 0.6 + i * 0.7, -4.2]); }
  k.cyl(0.015, 0.02, 2.6, '#d6d9dc', 2.6, H + 9.7, -4.2, 5).box(1.2, 0.025, 0.025, '#d6d9dc', 2.6, H + 8.4, -4.2).box(0.8, 0.025, 0.025, '#d6d9dc', 2.6, H + 8.8, -4.2);
  k.cyl(0.55, 0.6, 1.1, '#23262a', -3.4, H + 1.2, -4.4, 12).box(1.4, 0.5, 1.4, '#a9a197', -3.4, H + 0.4, -4.4);
  const gz = 6.0;
  for (const s of [-1, 1]) {
    wall(f, [s * 2.2, gz], [s * (s < 0 ? -f.left : f.right), gz], 1.0, W, B, 0.2, 1.6);
    const y = f.low(s * 2.2, gz);
    for (let i = 0; i < 4; i++) k.box(0.5, 0.55, 0.5, i % 2 ? R : B, s * 2.2, y + 0.27 + i * 0.55, gz);
    k.box(0.62, 0.12, 0.62, W, s * 2.2, y + 2.26, gz).ball(0.17, '#f4f0e6', s * 2.2, y + 2.48, gz);
    f.solid(s * 2.2 - 0.25, gz - 0.25, s * 2.2 + 0.25, gz + 0.25).lamp(s * 2.2, y + 2.48, gz, 0.18, s < 0 ? '#ff5a4a' : '#5a8aff');
    for (let i = 0; i < 9; i++) k.box(0.03, 1.55, 0.03, B, s * 1.93, y + 0.9, gz - 0.2 - i * 0.18).cyl(0.001, 0.03, 0.12, R, s * 1.93, y + 1.73, gz - 0.2 - i * 0.18, 5);
    for (const q of [0.3, 1.4]) k.box(0.04, 0.05, 1.6, B, s * 1.93, y + q, gz - 0.95);
    f.fence([[s * 1.93, gz - 0.2], [s * 1.93, gz - 1.75]], 0.06);
  }
  const sy = f.low(3.9, 4.6);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 7 - (r > 3 ? 1 : 0); i++) { const a = -0.9 + ((i + (r % 2) * 0.5) / 6.5) * 3.2; k.ball(1, i % 3 ? '#a8956a' : '#b8a57a', 3.9 + Math.sin(a) * 0.95, sy + 0.12 + r * 0.2, 4.35 + Math.cos(a) * 0.95, [0.25, 0.12, 0.17], 6); }
  f.fence(Array.from({ length: 8 }, (_, i): P2 => { const a = -0.9 + (i / 7) * 3.2; return [3.9 + Math.sin(a) * 0.95, 4.35 + Math.cos(a) * 0.95]; }), 0.18);
  const j = new Kit().box(1.6, 0.62, 3.6, B, 0, 0.72, 0).box(1.62, 0.16, 3.62, R, 0, 0.78, 0).box(1.5, 0.66, 2.3, '#1f282d', 0, 1.32, 0.4).box(1.54, 0.08, 2.4, W, 0, 1.68, 0.4).box(1.66, 0.14, 0.14, '#2c2c2e', 0, 0.45, -1.82).box(0.6, 0.1, 0.2, '#3a3f45', 0, 1.77, 0).box(0.26, 0.12, 0.2, '#d8322a', -0.17, 1.83, 0).box(0.26, 0.12, 0.2, '#2f62d8', 0.17, 1.83, 0);
  for (const x of [-0.74, 0.74]) j.wheel(0.36, 0.2, x, -1.15).wheel(0.36, 0.2, x, 1.15).ball(0.1, '#fff3c4', x * 0.76, 0.82, -1.8);
  k.stamp(j, -3.75, f.low(-3.75, 3.4), 3.3, Math.PI);
  f.solid(-4.55, 1.5, -2.95, 5.1, 1.7);
  for (const s of [-1, 1]) f.sign(1.1, 0.26, -3.75 + s * 0.812, f.low(-3.75, 3.4) + 0.98, 3.3, words(B, '#ffffff', 'पुलिस', '', B), s * Math.PI / 2, 128);
  notice(f, 3.6, 0.75, PAPER, 1.7);
  flag(f, 4.35, 8.6 - 5.9, 9);
  f.souls.push({ x: 3.8, z: 4.2, turn: Math.PI, seed: 27, look: { woman: false, wear: 'uniform', top: '#a88d5c', low: '#8f7547', over: 'none', head: 'police', neck: 'none', face: 'moustache' }, hold: () => new Kit().cyl(0.02, 0.025, 1.1, '#6b4a2c', 0, 0.1, 0, 7).mesh() });
  f.souls.push({ x: 0, z: 4.8, seed: 28, way: [[-1.2, 4.6], [1.6, 4.5]], pace: 0.7, look: { woman: true, wear: 'uniform', top: '#a88d5c', low: '#8f7547', over: 'sweater', accent: '#5a5030', head: 'police', neck: 'none' } });
  for (const x of [-1.2, 1.2]) f.lamp(x, 2.78, 1.5, 0.1, '#f4f8ff');
  f.lamp(2.6, H + 11, -4.2, 0.12, '#ff3a2a');
  f.yard = 6.5;
  f.finish(1000);
  return [f];
}
