import * as THREE from 'three';
import { paint } from '../../models';
import { sell } from '../deal';
import { hangShirt, looking, photos, stool, strings, type Shop } from '../parts';
import { BRIGHT, pick, STEEL, Stock, WOOD, type R } from '../stock';
import { board, BRASS, clamp, DARK, face, flank, HALF, other, solidAt, work, type Plan } from './goodsKit';

/** The gilded chair every family portrait is taken on, facing the pen's front. */
function throne(s: Stock, x: number, z: number, cloth: string): void {
  s.afar(() => s.box(0.56, 0.4, 0.5, cloth, x, 0.24, z).box(0.56, 0.9, 0.08, cloth, x, 0.9, z - 0.24)).fit('throne', x, 0, z - 0.04, 0.8, 1.62, 0.7, 0, cloth);
}
/** A flash on a stand, turned towards a point. */
function flash(q: Shop, x: number, z: number, tx: number, tz: number, y: number, soft: boolean): void {
  const { s } = q;
  const a = Math.atan2(tx - x, tz - z);
  s.at(x, z, a).afar(() => s.rod(0.015, y, '#23262a', 0, y / 2, 0, 6).rod(0.4, 0.2, '#fff6e2', 0, y, 0, 10, 0.12, -HALF)).fit(soft ? 'softbox' : 'umbrella-light', 0, 0, 0, 0, y + 0.2, 0);
  s.at(0, 0);
}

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
  q.back(cx).afar(() => s.box(W - 0.34, H - 0.08, 0.03, dusk ? '#7f5480' : '#8fc0e2', 0, H / 2, 0.03)).fit(dusk ? 'backdrop1' : 'backdrop0', 0, 0, 0.05, W - 0.34, H - 0.06, 0.06);
  s.at(cx, -d + deep / 2).box(W, 0.016, deep, dusk ? '#5a3a44' : '#8aa85c', 0, 0.01, 0);
  const t = q.back(cx);
  const gap = Math.min(0.62, W * 0.24);
  const fold = `#${new THREE.Color(velvet).multiplyScalar(0.72).getHexString()}`;
  for (const e of [-1, 1]) {
    const [a, b] = [gap, W / 2 - 0.3];
    t.box(0.02, H + 0.12, 0.5, fold, e * (W / 2 - 0.012), (H + 0.12) / 2, 0.255);
    if (b - a > 0.25) { const [L, x] = [b - a, (e * (a + b)) / 2]; t.box(L, 0.07, 0.14, '#f3efe4', x, 0.66, 0.34).box(L, 0.06, 0.14, '#f3efe4', x, 0.05, 0.34); const n = Math.max(2, Math.round(L / 0.16)); for (let i = 0; i < n; i++) t.rod(0.045, 0.3, '#f3efe4', x + ((i + 0.5) / n - 0.5) * L, 0.22, 0.34, 12, 0.5).rod(0.022, 0.26, '#f3efe4', x + ((i + 0.5) / n - 0.5) * L, 0.5, 0.34, 12, 1.7); for (const g of [-1, 1]) t.box(0.12, 0.76, 0.17, '#f3efe4', x + (g * L) / 2, 0.38, 0.34); t.fit(e > 0 ? 'plant' : 'vase1', x + (e * L) / 2, 0.76, 0.34, 0, 0.4, 0, 0, '#b5643c'); }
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
  s.afar(() => s.rod(0.014, 1.28, '#23262a', camx, 0.63, camz, 5).box(0.2, 0.14, 0.12, '#17181a', camx, 1.34, camz)).model('camera-stand', camx, 0, camz, Math.atan2(sx - camx, sz - camz), '', 0.95);
  f.solid(camx - 0.2, camz - 0.2, camx + 0.2, camz + 0.2);
  const [ly, lz] = [Math.min(h - 0.49, 2.12), -d + deep + 0.1];
  for (const e of w > 2.9 ? [-1, 1] : [m]) flash(q, cx + e * (W / 2 - 0.34), lz, sx, sz, ly - (e > 0 ? 0.1 : 0), e === m);
  const { z0, L } = flank(q, 0.5, -d + deep + 0.35);
  if (L > 0.75) {
    const long = Math.min(L, 1.1);
    const z = z0 - long / 2;
    const p = q.side(m, z);
    p.box(long, 0.05, 0.4, WOOD[1], 0, 0.76, 0.21).box(long - 0.06, 0.14, 0.36, WOOD[0], 0, 0.67, 0.2).box(0.05, 0.74, 0.34, WOOD[0], -long / 2 + 0.05, 0.37, 0.2).box(0.05, 0.74, 0.34, WOOD[0], long / 2 - 0.05, 0.37, 0.2);
    p.box(long * 0.86, 0.98, 0.04, WOOD[0], 0, 1.36, 0.025);
    looking(p, 0, 1.36, 0.05, long * 0.86 - 0.12, 0.9);
    for (let i = 0; i < 5; i++) for (const e of [-1, 1]) f.glow.ball(0.034, '#fff2cf', m * (w / 2 - 0.07), 0.96 + i * 0.2, z + e * (long * 0.43 - 0.04), undefined, 6);
    p.box(0.17, 0.012, 0.035, '#1d1d1f', 0.1, 0.792, 0.3, 0.3).box(0.16, 0.012, 0.03, '#c8362c', -0.16, 0.792, 0.28, -0.4).model('tin1', -long * 0.3, 0.785, 0.16, 0, '', 0.7).model('shampoo', long * 0.3, 0.785, 0.15, 0, '#3f8a52', 0.8).model('spraycan', long * 0.4, 0.785, 0.2, 0.3, '', 0.75);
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
    photos(p, 'portrait', 0, 2.08, 0.012, Math.floor(long / 0.4), 1, Math.floor(r() * 8));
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
  s.afar(() => s.box(pw - 0.2, 0.5, 0.44, '#3a4046', 0, 0.95, 0)).fit('plotter', 0, 0, 0, pw, 1.12, 0.62);
  prints(q, px, pz + 0.33, pw - 0.7, 0.8, 0.24);
  f.solid(px - pw / 2, -d, px + pw / 2, pz + 0.3);
  const t = q.back(px);
  if (h > 2.3) { const [bw, bh] = [pw - 0.2, Math.min(h - 1.5, 1.05)]; t.afar(() => t.box(bw, bh, 0.012, '#f2b45c', 0, 1.36 + bh / 2, 0.02)).model(`view${Math.floor(r() * 8)}`, 0, 1.36 + bh, 0.02, 0, '', [bw / 0.6, bh / 0.37, 1]); for (const e of [-1, 1]) t.box(0.03, bh + 0.04, 0.03, DARK, (e * bw) / 2, 1.36 + bh / 2, 0.02); }
  const rest = w - pw - 0.2;
  const ox = o * (w / 2 - rest / 2 - 0.04);
  const desk = rest > 1.15 && !small;
  if (desk) {
    const u = q.back(ox);
    const L = Math.min(rest - 0.05, 1.9);
    u.box(L, 0.04, 0.55, '#c9a06a', 0, 0.74, 0.3).box(0.04, 0.72, 0.5, '#5f666a', -L / 2 + 0.04, 0.36, 0.28).box(0.04, 0.72, 0.5, '#5f666a', L / 2 - 0.04, 0.36, 0.28).fit('computer', 0, 0.76, 0.28, 0.66, 0, 0);
    f.solid(ox - L / 2, -d, ox + L / 2, -d + 0.58);
    stool(s.at(0, 0), ox, -d + 0.92, 0.46, '#23262a');
    work(q, f.person({ x: ox, z: -d + 0.92, turn: 0, pose: 'sit', seatY: 0.46, look: { woman: true, wear: 'salwar', over: 'sweater', head: 'bare' } }), 'count');
    photos(u, 'portrait', 0, 1.86, 0.012, Math.max(1, Math.floor(L / 0.38)), 1, 2);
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
  s.box(0.34, 0.006, 0.035, STEEL, m * 0.32, 0.841, T * 0.28, 0.2).model('tape', -m * 0.44, 0.838, T * 0.2, 0.7, '', 0.8).model('stapler', m * 0.34, 0.838, T * 0.08, 0.5, '#c8362c');
  if (!small) { s.box(0.2, 0.05, 0.3, '#3a4046', m * tw * 0.36, 0.855, -T * 0.1).box(0.02, 0.26, 0.1, '#c8362c', m * tw * 0.36, 1.0, -T * 0.16, 0, 0.5).rod(0.09, 0.012, STEEL, m * tw * 0.36, 0.95, -T * 0.02, 14, 1, 0, HALF).box(0.22, 0.32, 0.004, '#d8ecf0', -m * tw * 0.38, 0.98, -T * 0.32, 0, -0.2); }
  f.solid(tx - tw / 2, tz - T / 2, tx + tw / 2, tz + T / 2);
  const shelf = flank(q, 0.44, small ? tz + T / 2 + 0.1 : desk ? -d + 1.3 : -d + 0.55);
  if (shelf.L > 0.6) {
    const p = q.side(o, shelf.mid);
    p.box(shelf.L, 0.72, 0.3, '#e9e6dc', 0, 0.36, 0.16).box(shelf.L, 0.03, 0.42, '#c9a06a', 0, 0.88, 0.22, 0, 0.5).box(shelf.L, 0.05, 0.03, '#8f6238', 0, 0.8, 0.4).box(shelf.L, 0.26, 0.03, '#e9e6dc', 0, 0.84, 0.03);
    const n = Math.max(1, Math.floor(shelf.L / 0.52));
    for (let i = 0; i < n; i++) { album(p, ((i + 0.5) / n - 0.5) * shelf.L, 0.915, 0.215, r, Math.min(1, shelf.L / n / 0.5)); p.box((shelf.L / n) * 0.9, 0.6, 0.012, i % 2 ? '#d8d2c0' : '#f7f5ee', ((i + 0.5) / n - 0.5) * shelf.L, 0.36, 0.312); }
    photos(p, 'view', 0, 1.66, 0.012, Math.max(1, Math.floor(shelf.L / 0.68)), 2, Math.floor(r() * 8));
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
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, Math.min(h - 0.12, 2.75), small ? -1 : tz + 0.2, 0.2, (x, y, i) => { s.afar(() => s.box(0.13, 0.17, 0.006, BRIGHT[(i * 3) % 10], x, y - 0.12, small ? -1 : tz + 0.2)).model(i % 2 ? `portrait${i % 8}` : `poster${i % 8}`, x, y - 0.03, small ? -1 : tz + 0.2, 0, '', i % 2 ? 0.46 : 0.38).box(0.02, 0.05, 0.02, '#c9a06a', x, y - 0.02, small ? -1 : tz + 0.2); });
  f.tube(tx, h - 0.14, small ? -d * 0.45 : tz + 0.1, 0, 12);
  if (w > 3.6 || d > 3.6) f.tube(px, h - 0.14, -d + 0.75, 0, 9);
  const aisle = pz + 0.3 - (tz - T / 2);
  const home: [number, number, number] = small && aisle > -0.62 ? [tx + m * (tw / 2 + 0.28), tz - 0.04, m * HALF] : [tx, tz - T / 2 - 0.32, Math.PI];
  const keeper = q.person(...home, { woman: false, wear: 'shirt', over: 'apron', head: 'bare', face: 'glasses' });
  work(q, keeper, small ? 'write' : 'stir');
  sell(q, { keeper, home, buyer: small ? [tx + m * tw * 0.2, -0.82] : [tx - m * 0.1, tz + T / 2 + 0.44], goods: ['selfie', 'tower', 'poster', 'photo', 'calendar', 'mirror'], way: 'mix', hello: ['Print, frame or album? Ready in ten minutes.', 'प्रिंट, फ़्रेम या एल्बम? दस मिनट में तैयार।'], label: ['Prints and frames', 'प्रिंट और फ़्रेम'], from: () => (small ? [clamp(home[0], px - pw / 2 + 0.3, px + pw / 2 - 0.3), Math.min(home[1], pz + 0.6)] : [clamp(px - m * 0.2, -w / 2 + 0.5, w / 2 - 0.5), Math.min(home[1], pz + 0.66)]), desk: small ? [tx + m * tw * 0.3, 0.84, tz] : [tx + m * 0.28, 0.84, tz + 0.05] });
};

export const PHOTO: Plan[] = [studio, lab];
