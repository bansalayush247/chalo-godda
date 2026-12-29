import * as THREE from 'three';
import { glow, paint } from '../../models';
import { sell } from '../deal';
import { hangShirt, stool, strings, type Shop } from '../parts';
import { BRIGHT, CLOTHS, pick, STEEL, Stock, WOOD, type R } from '../stock';
import { board, BRASS, clamp, DARK, disc, face, flank, HALF, other, part, solidAt, work, type Plan } from './goodsKit';

/** A painted cloth under the pen: a garden with a white arch, or a lake at dusk seen from a balcony. */
function backdrop(s: Stock, W: number, H: number, dusk: boolean, r: R): void {
  const sky = dusk ? ['#27315c', '#454878', '#7f5480', '#c9766a', '#efb277'] : ['#6fa9d6', '#8fc0e2', '#b0d6ea', '#cfe7ee', '#e6f1ea'];
  sky.forEach((c, i) => face(s, W, H * 0.145, 0.02, c, 0, H * (0.93 - i * 0.143), 0.03));
  const [far, near, lawn] = dusk ? ['#4a4468', '#2f3352', '#23304a'] : ['#93adb4', '#7d9f7c', '#7aa04e'];
  for (let i = 0; i < 4; i++) s.ball(W * 0.17, i % 2 ? far : near, (i - 1.5) * W * 0.22, H * 0.3, 0.03, 0.42 + (i % 2) * 0.2, 1, 0.02);
  s.box(W, H * 0.12, 0.024, dusk ? '#b0687a' : '#8cc6da', 0, H * 0.27, 0.036).box(W, H * 0.22, 0.028, lawn, 0, H * 0.11, 0.036);
  if (dusk) {
    s.ball(W * 0.05, '#fff3cc', W * 0.2, H * 0.8, 0.045, 1, 1, 0.1);
    for (let i = 0; i < 4; i++) s.box(W * (0.12 - i * 0.02), 0.018, 0.006, '#ffe2b0', W * 0.2, H * (0.3 - i * 0.03), 0.052);
    for (const e of [-1, 1]) { const [x, y] = [e * W * 0.36, H * 0.74]; s.box(0.05, H * 0.6, 0.012, '#1d2038', x, H * 0.45, 0.05, 0, 0, e * 0.05); for (let k = 0; k < 7; k++) s.box(0.05, 0.42, 0.01, '#1d2038', x + Math.sin((k - 3) * 0.55) * 0.18, y + Math.cos((k - 3) * 0.55) * 0.14, 0.052, 0, 0, -(k - 3) * 0.62); }
    return;
  }
  for (const e of [-1, 1]) {
    s.box(0.08, H * 0.34, 0.012, '#6d4c30', e * W * 0.4, H * 0.34, 0.046);
    for (let k = 0; k < 4; k++) s.ball(W * (0.075 + (k % 2) * 0.014), k % 2 ? '#4f7d3a' : '#649248', e * W * 0.385 + ((k % 2) - 0.5) * W * 0.06, H * (0.52 + k * 0.055), 0.05, 1.15, 1, 0.12);
    for (let k = 0; k < 7; k++) s.ball(0.045, pick(r, ['#e87a9c', '#f0c23c', '#f4f1ea', '#d9483c']), e * W * (0.16 + k * 0.045), H * (0.17 + (k % 3) * 0.025), 0.058, 1, 1, 0.2);
    s.box(0.07, H * 0.42, 0.014, '#f6f3ea', e * 0.5, H * 0.42, 0.062);
  }
  for (let k = 0; k < 9; k++) { const a = ((k + 0.5) / 9) * Math.PI; s.box(0.2, 0.07, 0.014, '#f6f3ea', Math.cos(a) * 0.5, H * 0.62 + Math.sin(a) * 0.42, 0.062, 0, 0, a + HALF).ball(0.05, k % 2 ? '#e87a9c' : '#5f8a42', Math.cos(a) * 0.54, H * 0.63 + Math.sin(a) * 0.46, 0.07, 1, 1, 0.2); }
  s.box(0.6, H * 0.2, 0.01, '#dcc795', 0, H * 0.1, 0.052);
}
/** The gilded chair every family portrait is taken on, facing the pen's front. */
function throne(s: Stock, x: number, z: number, cloth: string): void {
  s.box(0.56, 0.1, 0.5, cloth, x, 0.42, z).box(0.6, 0.06, 0.54, BRASS, x, 0.35, z).box(0.5, 0.74, 0.08, cloth, x, 0.86, z - 0.24).box(0.4, 0.2, 0.08, BRASS, x, 1.3, z - 0.25).ball(0.07, BRASS, x, 1.44, z - 0.25);
  for (const e of [-1, 1]) s.box(0.06, 1.24, 0.07, BRASS, x + e * 0.27, 0.68, z - 0.25).ball(0.05, BRASS, x + e * 0.27, 1.33, z - 0.25).box(0.07, 0.06, 0.46, BRASS, x + e * 0.3, 0.66, z).box(0.05, 0.6, 0.05, BRASS, x + e * 0.3, 0.33, z + 0.22).ball(0.045, BRASS, x + e * 0.3, 0.66, z + 0.24);
}
/** A flash umbrella on a stand, turned towards a point. */
function umbrella(q: Shop, x: number, z: number, tx: number, tz: number, y: number): void {
  const { s, f } = q;
  const a = Math.atan2(tx - x, tz - z);
  s.at(x, z).rod(0.015, y, DARK, 0, y / 2, 0, 6);
  for (let i = 0; i < 3; i++) s.rod(0.01, 0.42, DARK, Math.sin(i * 2.1) * 0.13, 0.14, Math.cos(i * 2.1) * 0.13, 5, 1, Math.cos(i * 2.1) * 0.8, -Math.sin(i * 2.1) * 0.8);
  s.at(x, z, a, y).rod(0.44, 0.22, '#1c1d20', 0, 0, -0.08, 10, 0.12, -HALF - 0.25).box(0.1, 0.12, 0.2, DARK, 0, -0.04, 0.16);
  f.glow.cyl(0.4, 0.4, 0.012, '#fff6e2', 0, 0.02, 0, 10, [HALF + 0.25, a, 0], [x, y, z]);
  s.at(0, 0);
}
const portrait = (s: Stock, x: number, y: number, W: number, H: number, frame: string, bg: string, cloth: string, two: boolean): void => { face(s.box(W + 0.08, H + 0.08, 0.035, frame, x, y, 0.02), W, H, 0.038, bg, x, y, 0.02); for (const e of two ? [-0.2, 0.2] : [0]) { disc(s, W * 0.14, 0.041, '#17120f', x + e * W, y + H * 0.2, 0.02, 12); disc(s, W * 0.13, 0.044, '#a06a45', x + e * W, y + H * 0.14, 0.02, 12, 1.2); face(s, W * 0.36, H * 0.34, 0.047, e > 0 ? '#c4577f' : cloth, x + e * W, y - H * 0.2, 0.02); } };

/** The studio: a dark room with a lit set at the back, velvet curtains, a gilded chair and a mirror with bulbs to comb your hair. */
const studio: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#4a4058', '#3b4c56', '#573c44']), dado: '', floor: 'wood', ceiling: '#6a6470' });
  const o = other(m);
  const W = Math.min(w - 0.06, 3.5);
  const cx = (m * (w - W)) / 2 - m * 0.03;
  const H = Math.min(h - 0.22, 2.5);
  const deep = clamp(d * 0.34, 0.95, 1.7);
  const dusk = r() < 0.5;
  const velvet = pick(r, ['#8c1f2c', '#1f4a5a', '#5a2458']);
  backdrop(q.back(cx), W - 0.34, H - 0.08, dusk, r);
  s.at(cx, -d + deep / 2).box(W, 0.016, deep, dusk ? '#5a3a44' : '#8aa85c', 0, 0.01, 0);
  const t = q.back(cx);
  const gap = Math.min(0.62, W * 0.24);
  const fold = `#${new THREE.Color(velvet).multiplyScalar(0.72).getHexString()}`;
  for (const e of [-1, 1]) {
    const [a, b] = [gap, W / 2 - 0.3];
    t.box(0.02, H + 0.12, 0.5, fold, e * (W / 2 - 0.012), (H + 0.12) / 2, 0.255);
    if (b - a > 0.25) { const [L, x] = [b - a, (e * (a + b)) / 2]; t.box(L, 0.07, 0.14, '#f3efe4', x, 0.66, 0.34).box(L, 0.06, 0.14, '#f3efe4', x, 0.05, 0.34); const n = Math.max(2, Math.round(L / 0.16)); for (let i = 0; i < n; i++) t.rod(0.045, 0.56, '#f3efe4', x + ((i + 0.5) / n - 0.5) * L, 0.35, 0.34, 7, 0.55); for (const g of [-1, 1]) t.box(0.12, 0.76, 0.17, '#f3efe4', x + (g * L) / 2, 0.38, 0.34); t.rod(0.1, 0.16, '#b5643c', x + (e * L) / 2, 0.84, 0.34, 8, 1.3); for (let i = 0; i < 5; i++) t.ball(0.055, ['#e87a9c', '#f0c23c', '#5f8a42', '#d9483c', '#5f8a42'][i], x + (e * L) / 2 + Math.cos(i * 1.3) * 0.08, 0.98 + (i % 2) * 0.06, 0.34 + Math.sin(i * 1.3) * 0.08); }
    for (let i = 0; i < 4; i++) t.box(0.07, H, 0.09, i % 2 ? velvet : fold, e * (W / 2 - 0.05 - i * 0.065), H / 2, 0.5 + (i % 2) * 0.05);
    t.box(0.3, 0.06, 0.17, BRASS, e * (W / 2 - 0.14), 1.02, 0.52);
  }
  const folds = Math.round(W / 0.3);
  for (let i = 0; i < folds; i++) t.rod(W / folds / 2, 0.08, velvet, ((i + 0.5) / folds - 0.5) * W, H - 0.06, 0.52, 10, 1, HALF).box(W / folds, 0.16, 0.08, velvet, ((i + 0.5) / folds - 0.5) * W, H + 0.06, 0.52);
  t.box(W, 0.03, 0.1, BRASS, 0, H + 0.14, 0.52).box(W, 0.02, 0.5, fold, 0, H + 0.12, 0.26);
  const [sx, sz] = [cx, -d + Math.max(0.62, deep * 0.55)];
  throne(s.at(0, 0), sx, sz, dusk ? '#1f5a5a' : '#a3202c');
  f.solid(cx - W / 2, -d, cx + W / 2, -d + 0.42);
  const camz = Math.min(-1.32, -d + deep + 0.55);
  const camx = sx + o * 0.36;
  for (let i = 0; i < 3; i++) s.rod(0.014, 1.28, DARK, camx + Math.cos(i * 2.1) * 0.18, 0.63, camz + Math.sin(i * 2.1) * 0.18, 5, 1, Math.sin(i * 2.1) * -0.28, Math.cos(i * 2.1) * 0.28);
  s.box(0.2, 0.14, 0.12, '#17181a', camx, 1.34, camz).box(0.07, 0.05, 0.08, '#17181a', camx, 1.43, camz).rod(0.055, 0.17, DARK, camx, 1.34, camz - 0.13, 10, 1, HALF).rod(0.06, 0.02, '#8d9296', camx, 1.34, camz - 0.21, 10, 1, HALF);
  f.solid(camx - 0.2, camz - 0.2, camx + 0.2, camz + 0.2);
  const [ly, lz] = [Math.min(h - 0.49, 2.12), -d + deep + 0.1];
  for (const e of w > 2.9 ? [-1, 1] : [m]) umbrella(q, cx + e * (W / 2 - 0.34), lz, sx, sz, ly - (e > 0 ? 0.1 : 0));
  const { z0, L } = flank(q, 0.5, -d + deep + 0.35);
  if (L > 0.75) {
    const long = Math.min(L, 1.1);
    const z = z0 - long / 2;
    const p = q.side(m, z);
    p.box(long, 0.05, 0.4, WOOD[1], 0, 0.76, 0.21).box(long - 0.06, 0.14, 0.36, WOOD[0], 0, 0.67, 0.2).box(0.05, 0.74, 0.34, WOOD[0], -long / 2 + 0.05, 0.37, 0.2).box(0.05, 0.74, 0.34, WOOD[0], long / 2 - 0.05, 0.37, 0.2);
    p.box(long * 0.86, 0.98, 0.04, WOOD[0], 0, 1.36, 0.025).box(long * 0.86 - 0.16, 0.82, 0.045, '#c4d8e2', 0, 1.36, 0.026).box(0.05, 0.7, 0.047, '#e4eff4', -0.1, 1.38, 0.027, 0, 0, -0.18);
    for (let i = 0; i < 5; i++) for (const e of [-1, 1]) f.glow.ball(0.034, '#fff2cf', m * (w / 2 - 0.07), 0.96 + i * 0.2, z + e * (long * 0.43 - 0.04), undefined, 6);
    p.box(0.17, 0.012, 0.035, '#1d1d1f', 0.1, 0.792, 0.3, 0.3).box(0.16, 0.012, 0.03, '#c8362c', -0.16, 0.792, 0.28, -0.4).rod(0.04, 0.05, '#f0c8d0', -long * 0.3, 0.81, 0.16, 10).rod(0.02, 0.13, '#3f8a52', long * 0.3, 0.85, 0.15, 8).rod(0.02, 0.1, '#d9a92f', long * 0.36, 0.835, 0.2, 8);
    solidAt(q, m, 0.42, z0, z0 - long);
    f.lamp(m * (w / 2 - 0.45), 1.6, z, 4);
    if (w > 3) f.person({ x: m * (w / 2 - 0.78), z, turn: -m * HALF, act: 'drink', look: { woman: false, wear: 'shirt', top: '#e9ecef', over: 'jacket', accent: '#2b2f3a', neck: 'tie', head: 'bare', face: 'moustache' } }).hold(new Stock().box(0.02, 0.012, 0.15, '#1d1d1f', 0, 0, 0).mesh());
  }
  const rail = flank(q, 0.42, -d + deep + 0.4);
  if (rail.L > 0.7) {
    const [p, long] = [q.side(o, rail.mid), Math.min(rail.L, 1.9)];
    for (const e of [-1, 1]) p.box(0.035, 1.6, 0.035, STEEL, (e * long) / 2, 0.82, 0.24).box(0.05, 0.035, 0.42, STEEL, (e * long) / 2, 0.03, 0.24);
    strings(q, p, -long / 2, long / 2, 1.62, 0.24, 0.3, hangShirt(q, p, 0.24));
    solidAt(q, o, 0.42, rail.mid + long / 2, rail.mid - long / 2);
    for (let i = 0; i < Math.floor(long / 0.6); i++) portrait(p, (i + 0.5 - Math.floor(long / 0.6) / 2) * 0.62, 2.02, 0.4, 0.48, pick(r, ['#c9a24a', '#23262a', '#8a5a32']), pick(r, ['#9fc4d8', '#e8b86a', '#c88a9a']), pick(r, CLOTHS), i % 2 === 1);
  }
  s.at(0, 0);
  const sign = Math.min(1.6, W * 0.52);
  board(q, 'smile', ['#fff3d6', '#8c1d18', '#23457f'], ['मुस्कुराइए!', 'Smile, please'], [], sign, [cx, H + 0.03, -d + 0.61]);
  f.lamp(sx, 2.1, sz + 0.75, 12);
  f.lamp(-cx * 0.7, h - 0.5, -Math.min(1.2, d * 0.35), 5);
  const [hx, hz] = d > 3.4 ? [camx + o * 0.06, camz + 0.46] : [camx + o * Math.min(0.42, w / 2 - Math.abs(camx) - 0.2), camz + 0.05];
  const home: [number, number, number] = [hx, hz, Math.atan2(hx - sx, hz - sz)];
  const keeper = q.person(...home, { woman: false, wear: 'shirt', over: 'vest', head: 'cap', neck: 'muffler', face: 'beard' });
  work(q, keeper, 'pray');
  if (w > 3.7 && d > 3.8) {
    const boy = f.person({ x: sx + o * Math.min(1.15, W / 2 - 0.45), z: sz + 0.62, turn: Math.atan2(o * 1.1, 0.9), act: 'carry', look: { woman: false, wear: 'shirt', over: 'sweater', head: 'bare', scale: 0.92 } });
    boy.hold(new Stock().rod(0.34, 0.014, '#dfe5e8', -0.2, 0.16, 0, 16, 1, HALF).rod(0.35, 0.01, '#23262a', -0.2, 0.16, 0.004, 16, 1, HALF).mesh());
  }
  const back: [number, number] = [sx + m * 0.28, Math.min(-0.66, camz + 1.3)];
  sell(q, { keeper, home, buyer: back, goods: ['photo', 'selfie', 'calendar', 'tower'], way: 'flash', hello: ['Comb your hair, then sit up straight. Which photo?', 'बाल ठीक कर लीजिए, फिर सीधे बैठिए। कौन-सी फ़ोटो?'], label: ['Sit for a portrait', 'स्टूडियो में फ़ोटो खिंचवाइए'], from: () => [hx, hz], desk: [cx + (w > 2.9 ? o : m) * (W / 2 - 0.34), ly, lz], seat: [sx, sz, 0.47, camx, camz], r: 1.6 });
};

/** Little pictures sliding down the paper of the printer; one mesh. */
function prints(q: Shop, cx: number, z: number, W: number, top: number, low: number): void {
  const one = face(face(face(face(new Stock(), 0.36, 0.2, 0.006, '#ffffff', 0, 0, 0), 0.36, 0.07, 0.008, '#6f7f6a', 0, -0.065, 0), 0.05, 0.05, 0.01, '#fff4c8', 0.09, 0.045, 0, 0, 0, 0.78), 0.07, 0.1, 0.01, '#8a5a40', -0.08, -0.03, 0);
  const cols = Math.max(2, Math.floor(W / 0.42));
  const m = new THREE.InstancedMesh(one.mesh().geometry, paint, cols * 3);
  for (let i = 0; i < m.count; i++) m.setColorAt(i, new THREE.Color(pick(q.r, ['#8fc4ec', '#f0b070', '#f0d890', '#c8a0d8', '#98d0a8', '#f09a9a'])));
  const at = new THREE.Matrix4();
  let t = q.r();
  const draw = (dt: number): void => {
    t = (t + dt * 0.09) % 1;
    for (let i = 0; i < m.count; i++) {
      const p = (t + Math.floor(i / cols) / 3) % 1;
      const y = top - p * (top - low);
      const k = Math.max(0.001, Math.min(1, (top - y) / 0.1, (y - low) / 0.1));
      m.setMatrixAt(i, at.makeScale(1, k, 1).setPosition(cx + (((i % cols) + 0.5) / cols - 0.5) * W, y, z));
    }
    m.instanceMatrix.needsUpdate = true;
  };
  draw(0);
  m.frustumCulled = false;
  q.f.add(m);
  q.f.tick(draw);
}
/** An open album on a slanting board under the pen. */
function album(s: Stock, x: number, y: number, z: number, r: R, k = 1): void {
  s.box(0.46 * k, 0.016, 0.3 * k, pick(r, ['#6a1f2c', '#23262a', '#2b3f6a']), x, y, z, 0, 0.5);
  for (const e of [-1, 1]) { s.box(0.2 * k, 0.018, 0.27 * k, '#f8f5ec', x + e * 0.108 * k, y + 0.006, z, 0, 0.5); for (let i = 0; i < 2; i++) s.box(0.15 * k, 0.018, 0.1 * k, pick(r, ['#9fc4d8', '#e8b86a', '#c88a9a', '#a8c48a', '#d98a70']), x + e * 0.108 * k, y + 0.01 - (i - 0.5) * 0.065 * k, z + (i - 0.5) * 0.115 * k, 0, 0.5); }
}

/** The print lab: a wide printer that never stops, frames cut on a table, album samples on a slanting shelf. */
const lab: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: '#f3f4f1', dado: pick(r, ['#e0662c', '#2f8f8a', '#d9a02c']), floor: 'cement', ceiling: '#ffffff' });
  const o = other(m);
  const small = d < 3.3;
  const pw = clamp(w * 0.52, 1.5, 2.6);
  const px = m * (w / 2 - pw / 2 - 0.08);
  const pz = -d + 0.32;
  s.at(px, pz);
  for (const e of [-1, 1]) s.box(0.1, 0.74, 0.46, '#3a4046', e * (pw / 2 - 0.16), 0.37, 0).box(0.3, 0.42, 0.52, e > 0 ? '#2f62a8' : '#e4e7e6', e * (pw / 2 - 0.15), 0.98, 0).box(0.14, 0.06, 0.6, '#3a4046', e * (pw / 2 - 0.16), 0.03, 0);
  s.box(pw - 0.58, 0.1, 0.44, '#3a4046', 0, 0.86, 0).box(pw - 0.58, 0.1, 0.4, '#e4e7e6', 0, 1.14, -0.02).box(pw - 0.58, 0.2, 0.02, '#20262a', 0, 1.0, -0.12).box(pw - 0.6, 0.02, 0.02, STEEL, 0, 1.0, 0.1);
  s.box(pw - 0.64, 0.66, 0.008, '#fbfaf5', 0, 0.52, 0.235).rod(0.075, pw - 0.5, '#fbfaf5', 0, 0.17, 0.2, 12, 1, 0, HALF).rod(0.02, pw - 0.3, STEEL, 0, 0.17, 0.2, 6, 1, 0, HALF).rod(0.09, pw - 0.5, '#f0ead8', 0, 0.5, -0.12, 12, 1, 0, HALF);
  f.glow.box(0.16, 0.1, 0.01, '#9fe0f4', px + pw / 2 - 0.15, 1.06, pz + 0.265);
  prints(q, px, pz + 0.244, pw - 0.7, 0.84, 0.24);
  const head = part(q, new Stock().box(0.2, 0.14, 0.16, '#d9452c', 0, 0, 0).box(0.14, 0.03, 0.164, '#f4f1ea', 0, 0.02, 0).box(0.05, 0.02, 0.05, DARK, 0, 0.08, 0), px, 1.02, pz + 0.13);
  const line = part(q, new Stock().box(0.18, 0.012, 0.03, '#b8f0ff', 0, 0, 0), px, 0.935, pz + 0.2, glow);
  let time = r() * 5;
  f.tick((dt) => { time += dt; head.position.x = line.position.x = px + Math.sin(time * 1.5) * (pw / 2 - 0.42); });
  f.solid(px - pw / 2, -d, px + pw / 2, pz + 0.3);
  const t = q.back(px);
  if (h > 2.3) { const [bw, bh] = [pw - 0.2, Math.min(h - 1.5, 1.05)]; t.box(bw, bh, 0.012, '#f2b45c', 0, 1.36 + bh / 2, 0.02).box(bw, bh * 0.34, 0.014, '#d9643c', 0, 1.36 + bh * 0.17, 0.02).ball(bh * 0.24, '#fff0b8', bw * 0.2, 1.36 + bh * 0.42, 0.024, 1, 1, 0.05).box(bw, bh * 0.2, 0.016, '#4a3a58', 0, 1.36 + bh * 0.1, 0.02); for (let i = 0; i < 5; i++) t.box(bw * 0.12, bh * 0.1, 0.018, '#2d3a5a', -bw * 0.38 + i * bw * 0.13, 1.36 + bh * 0.26, 0.02).box(bw * 0.03, bh * 0.04, 0.02, '#ffe9a0', -bw * 0.38 + i * bw * 0.13, 1.36 + bh * 0.27, 0.02); for (const e of [-1, 1]) t.box(0.03, bh + 0.04, 0.03, DARK, (e * bw) / 2, 1.36 + bh / 2, 0.02); }
  const rest = w - pw - 0.2;
  const ox = o * (w / 2 - rest / 2 - 0.04);
  const desk = rest > 1.15 && !small;
  if (desk) {
    const u = q.back(ox);
    const L = Math.min(rest - 0.05, 1.9);
    u.box(L, 0.04, 0.55, '#c9a06a', 0, 0.74, 0.3).box(0.04, 0.72, 0.5, '#5f666a', -L / 2 + 0.04, 0.36, 0.28).box(0.04, 0.72, 0.5, '#5f666a', L / 2 - 0.04, 0.36, 0.28).box(0.78, 0.5, 0.035, DARK, 0, 1.12, 0.16).box(0.07, 0.14, 0.06, DARK, 0, 0.82, 0.14).box(0.44, 0.02, 0.15, '#2f343a', 0, 0.77, 0.42);
    f.glow.box(0.71, 0.43, 0.006, '#8fb8d8', ox, 1.12, -d + 0.18).box(0.71, 0.14, 0.004, '#6a9a5a', ox, 0.975, -d + 0.184).box(0.13, 0.05, 0.006, '#17120f', ox, 1.225, -d + 0.186).box(0.11, 0.13, 0.005, '#a06a45', ox, 1.16, -d + 0.186).box(0.24, 0.16, 0.005, '#c83a5a', ox, 1.0, -d + 0.187).box(0.09, 0.43, 0.005, '#2a3038', ox + 0.31, 1.12, -d + 0.187);
    for (let i = 0; i < 4; i++) f.glow.box(0.05, 0.05, 0.004, ['#e05a4a', '#f0c04a', '#5ab06a', '#5a9ae0'][i], ox + 0.31, 1.27 - i * 0.09, -d + 0.191);
    f.solid(ox - L / 2, -d, ox + L / 2, -d + 0.58);
    stool(s.at(0, 0), ox, -d + 0.92, 0.46, '#23262a');
    work(q, f.person({ x: ox, z: -d + 0.92, turn: 0, pose: 'sit', seatY: 0.46, look: { woman: true, wear: 'salwar', over: 'sweater', head: 'bare' } }), 'count');
    for (let i = 0; i < Math.floor(L / 0.52); i++) portrait(u, (i + 0.5 - Math.floor(L / 0.52) / 2) * 0.54, 1.86, 0.34, 0.42, pick(r, ['#c9a24a', '#23262a', '#f4f1ea', '#7a3a2a']), pick(r, ['#9fc4d8', '#e8b86a', '#c88a9a', '#a8c48a']), pick(r, CLOTHS), i % 2 === 0);
  } else if (rest > 0.3) {
    const u = q.back(ox);
    for (let i = 0; i < Math.floor((rest - 0.08) / 0.15); i++) u.rod(0.06, 1.2 + (i % 3) * 0.14, ['#fbfaf5', '#cfd8dc', '#f0ead8', '#7fa8c8'][i % 4], (i + 0.5 - Math.floor((rest - 0.08) / 0.15) / 2) * 0.15, 0.66 + (i % 3) * 0.07, 0.2 + (i % 2) * 0.1, 9, 1, -0.06);
    f.solid(ox - rest / 2, -d, ox + rest / 2, -d + 0.42);
  }
  const T = small ? 0.42 : 0.72;
  const tw = small ? clamp(w * 0.5, 1.05, 1.5) : clamp(w * 0.36, 1.05, 1.7);
  const tz = small ? -1.26 - T / 2 : -clamp(d * 0.47, 1.7, 2.5);
  const tx = small ? o * (w / 2 - tw / 2 - 0.06) : -o * Math.min(0.25, w * 0.05);
  s.at(tx, tz).box(tw, 0.06, T, '#d8b27c', 0, 0.8, 0).box(tw - 0.1, 0.04, T - 0.1, '#b98d5a', 0, 0.3, 0).box(tw * 0.62, 0.008, T * 0.66, '#2f7a5a', 0, 0.834, T * 0.06);
  for (const e of [-1, 1]) for (const g of [-1, 1]) s.box(0.06, 0.78, 0.06, '#5f666a', e * (tw / 2 - 0.06), 0.39, g * (T / 2 - 0.06));
  for (let i = 0; i < 5; i++) s.box(tw * 0.62, 0.002, 0.006, '#bfe0cc', 0, 0.8395, T * 0.06 + (i / 4 - 0.5) * T * 0.56).box(0.006, 0.002, T * 0.64, '#bfe0cc', (i / 4 - 0.5) * tw * 0.56, 0.8395, T * 0.06);
  const [fw, fh] = [0.42, T * 0.44];
  s.box(fw, 0.006, fh, '#9fc4d8', -m * 0.05, 0.844, T * 0.05).box(fw * 0.98, 0.007, fh * 0.35, '#7aa35a', -m * 0.05, 0.845, T * 0.05 + fh * 0.3).box(fw + 0.08, 0.03, 0.045, '#c9a24a', -m * 0.05, 0.852, T * 0.05 - fh / 2).box(0.045, 0.03, fh + 0.08, '#c9a24a', -m * 0.05 - fw / 2, 0.852, T * 0.05).box(fw + 0.08, 0.03, 0.045, '#c9a24a', -m * 0.05 + 0.03, 0.852, T * 0.05 + fh / 2 + 0.04, 0.08);
  for (let i = 0; i < 6; i++) s.box(tw * (0.7 + (i % 3) * 0.1), 0.028, 0.036, ['#c9a24a', '#23262a', '#7a4a2c', '#f0ece2', '#8a2f26', '#b8bec0'][i], 0, 0.336 + Math.floor(i / 3) * 0.03, ((i % 3) - 1) * 0.06);
  s.box(0.34, 0.012, 0.035, STEEL, m * 0.32, 0.842, T * 0.28, 0.2).box(0.14, 0.03, 0.03, '#e0a52c', -m * 0.42, 0.85, T * 0.2, 0.7).box(0.05, 0.012, 0.03, STEEL, -m * 0.35, 0.848, T * 0.26, 0.7);
  if (!small) { s.box(0.2, 0.05, 0.3, '#3a4046', m * tw * 0.36, 0.855, -T * 0.1).box(0.02, 0.26, 0.1, '#c8362c', m * tw * 0.36, 1.0, -T * 0.16, 0, 0.5).rod(0.09, 0.012, STEEL, m * tw * 0.36, 0.95, -T * 0.02, 14, 1, 0, HALF).box(0.22, 0.32, 0.004, '#d8ecf0', -m * tw * 0.38, 0.98, -T * 0.32, 0, -0.2); }
  f.solid(tx - tw / 2, tz - T / 2, tx + tw / 2, tz + T / 2);
  const shelf = flank(q, 0.44, small ? tz + T / 2 + 0.1 : desk ? -d + 1.3 : -d + 0.55);
  if (shelf.L > 0.6) {
    const p = q.side(o, shelf.mid);
    p.box(shelf.L, 0.72, 0.3, '#e9e6dc', 0, 0.36, 0.16).box(shelf.L, 0.03, 0.42, '#c9a06a', 0, 0.88, 0.22, 0, 0.5).box(shelf.L, 0.05, 0.03, '#8f6238', 0, 0.8, 0.4).box(shelf.L, 0.26, 0.03, '#e9e6dc', 0, 0.84, 0.03);
    const n = Math.max(1, Math.floor(shelf.L / 0.52));
    for (let i = 0; i < n; i++) { album(p, ((i + 0.5) / n - 0.5) * shelf.L, 0.915, 0.215, r, Math.min(1, shelf.L / n / 0.5)); p.box((shelf.L / n) * 0.9, 0.6, 0.012, i % 2 ? '#d8d2c0' : '#f7f5ee', ((i + 0.5) / n - 0.5) * shelf.L, 0.36, 0.312); }
    for (let i = 0; i < Math.floor(shelf.L / 0.66); i++) portrait(p, (i + 0.5 - Math.floor(shelf.L / 0.66) / 2) * 0.68, 1.66, 0.46, 0.56, pick(r, ['#c9a24a', '#23262a', '#7a4a2c']), pick(r, ['#8fb8d8', '#e8c88a', '#c9a0b0', '#b8c8a0']), pick(r, CLOTHS), i % 2 === 0);
    solidAt(q, o, 0.42, shelf.z0, shelf.z0 - shelf.L);
    if (w > 3.3 && shelf.L > 1.2) f.person({ x: o * (w / 2 - 0.76), z: shelf.mid + 0.2, turn: -o * HALF, act: 'count', look: { woman: true, wear: 'saree', over: 'shawl', head: 'bare' } });
  }
  const wall = flank(q, 0.3, -d + 0.72);
  if (wall.L > 0.5) {
    const [L, p] = [Math.min(wall.L, 2.2), q.side(m, wall.z0 - Math.min(wall.L, 2.2) / 2)];
    p.box(L, 1.02, 0.02, '#4a4f55', 0, 1.62, 0.012);
    const n = Math.max(2, Math.floor(L / 0.24));
    for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const [x, y, c] = [((i + 0.5) / n - 0.5) * L, 1.28 + k * 0.23, pick(r, ['#c9a24a', '#e0c070', '#1d1d1f', '#7a4a2c', '#f0ece2', '#8a2f26', '#b8bec0', '#3f5a4a'])]; for (const e of [-1, 1]) p.box(0.15, 0.036, 0.03, c, x + e * 0.045, y - 0.045, 0.035, 0, 0, -e * 0.785); }
    p.box(Math.min(L, 0.9), 0.4, 0.26, '#8f6a42', 0, 0.2, 0.15);
    for (let i = 0; i < 8; i++) p.box(0.034, 1 + (i % 4) * 0.09, 0.03, ['#c9a24a', '#23262a', '#7a4a2c', '#f0ece2', '#8a2f26'][i % 5], (i / 7 - 0.5) * Math.min(L, 0.9) * 0.8, 0.62 + (i % 4) * 0.045, 0.1 + (i % 2) * 0.08, 0, -0.05);
    solidAt(q, m, 0.3, wall.z0 - L / 2 + 0.45, wall.z0 - L / 2 - 0.45);
  }
  s.at(0, 0);
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, Math.min(h - 0.12, 2.75), small ? -1 : tz + 0.2, 0.2, (x, y, i) => { s.box(0.13, 0.17, 0.006, '#fbfaf5', x, y - 0.12, small ? -1 : tz + 0.2, 0, 0, (r() - 0.5) * 0.16).box(0.11, 0.12, 0.008, BRIGHT[(i * 3) % 10], x, y - 0.11, small ? -1 : tz + 0.2).box(0.02, 0.05, 0.02, '#c9a06a', x, y - 0.02, small ? -1 : tz + 0.2); });
  f.tube(tx, h - 0.14, small ? -d * 0.45 : tz + 0.1, 0, 12);
  if (w > 3.6 || d > 3.6) f.tube(px, h - 0.14, -d + 0.75, 0, 9);
  const aisle = pz + 0.3 - (tz - T / 2);
  const home: [number, number, number] = small && aisle > -0.62 ? [tx + m * (tw / 2 + 0.28), tz - 0.04, m * HALF] : [tx, tz - T / 2 - 0.32, Math.PI];
  const keeper = q.person(...home, { woman: false, wear: 'shirt', over: 'apron', head: 'bare', face: 'glasses' });
  work(q, keeper, small ? 'write' : 'stir');
  sell(q, { keeper, home, buyer: small ? [tx + m * tw * 0.2, -0.82] : [tx - m * 0.1, tz + T / 2 + 0.44], goods: ['selfie', 'tower', 'poster', 'photo', 'calendar', 'mirror'], way: 'mix', hello: ['Print, frame or album? Ready in ten minutes.', 'प्रिंट, फ़्रेम या एल्बम? दस मिनट में तैयार।'], label: ['Prints and frames', 'प्रिंट और फ़्रेम'], from: () => (small ? [clamp(home[0], px - pw / 2 + 0.3, px + pw / 2 - 0.3), Math.min(home[1], pz + 0.6)] : [clamp(px - m * 0.2, -w / 2 + 0.5, w / 2 - 0.5), Math.min(home[1], pz + 0.66)]), desk: small ? [tx + m * tw * 0.3, 0.84, tz] : [tx + m * 0.28, 0.84, tz + 0.05] });
};

export const PHOTO: Plan[] = [studio, lab];
