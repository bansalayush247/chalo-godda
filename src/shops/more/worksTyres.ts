import { sell } from '../deal';
import { bench, chair, laid, photos, register, table, tools, type Shop } from '../parts';
import { flame, light, steam } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { block, blockAt, boards, bubbles, bulb, clamp, HALF, hoop, link, puddle, shine, spin, wheel, type Plan } from './worksKit';

const RUBBER = ['#1d1d1f', '#232326', '#2b2725', '#1a1b1e'];
/** The puncture man: he sits at a water tub under rows of hanging tubes, in a shed of tin sheets. */
const puncture: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#b09a78', '#9f9284', '#b88a66']), dado: '#5a4a3c', floor: 'mud', ceiling: '#7f7a70' });
  const o = -m as 1 | -1;
  const t = q.back();
  const ribs = Math.floor((w - 0.06) / 0.12);
  t.box(w - 0.02, h - 0.06, 0.012, '#6f7478', 0, (h - 0.06) / 2, 0.008);
  for (let i = 0; i < ribs; i++) t.box(0.065, h - 0.08, 0.04, ['#9aa0a3', '#a8764e', '#7f9aa0', '#b0b4b4'][(Math.floor(i / 7) + (f.plan.seed % 4)) % 4], (i + 0.5 - ribs / 2) * 0.12, (h - 0.08) / 2, 0.022);
  const hang = Math.min(h - 0.18, 2.62);
  t.rod(0.03, w - 0.1, '#b08a4a', 0, hang, 0.26, 6, 1, 0, HALF);
  const n = Math.floor((w - 0.3) / 0.3);
  for (let i = 0; i < n; i++) { const R = 0.19 + r() * 0.08; hoop(t, R, 0.028, i % 5 === 3 ? '#6a2f26' : RUBBER[i % 4], (i + 0.5 - n / 2) * 0.3, hang - R, 0.26, { ry: 0.5 + r() * 0.5, n: 11 }); }
  const bw = Math.min(1.7, w - 0.9);
  boards(q, [{ w: bw, h: 0.62, x: o * Math.max(0, w / 2 - bw / 2 - 0.45) * 0.5, y: 1.62, z: -d + 0.075, bg: '#1f3a66', fg: '#ffffff', edge: '#f0c030', rows: [['पंचर · हवा', 0.5, 0.38, 0.46], ['Punctures · Air', 0.5, 0.79, 0.2, '#f0c030']] }]);
  const [tx, tz] = [m * Math.min(0.66, w / 2 - 0.56), -clamp(d * 0.5, 1.6, 2.35)];
  s.at(0, 0).rod(0.36, 0.26, '#8fa0a6', tx, 0.13, tz, 32, 1.16).rod(0.405, 0.008, '#4f7478', tx, 0.264, tz, 32);
  hoop(s, 0.41, 0.018, '#c3c8cb', tx, 0.27, tz, { flat: true, n: 16, seg: 5 });
  hoop(s, 0.25, 0.045, '#1d1d1f', tx, 0.36, tz + 0.03, { ry: m * 0.35, n: 14, seg: 6 });
  bubbles(q, tx + o * 0.16, 0.275, tz + 0.12, 0.13);
  blockAt(q, tx, tz, 0.84, 0.84);
  puddle(s, '#8a6c46', [[tx + o * 0.06, tz + 0.08, 0.5], [tx + o * 0.4, tz + 0.38, 0.24], [tx + o * 0.02, tz + 0.54, 0.17]]);
  const kz = Math.max(-d + 0.42, tz - 0.72);
  s.box(0.36, 0.05, 0.28, '#8f6a42', tx, 0.33, kz).box(0.05, 0.31, 0.24, '#5d3f28', tx - 0.13, 0.155, kz).box(0.05, 0.31, 0.24, '#5d3f28', tx + 0.13, 0.155, kz);
  if (w > 3.1) {
    const [px, pz] = [tx + m * 0.68, tz - 0.16];
    s.box(0.32, 0.3, 0.3, '#5d3f28', px, 0.15, pz).box(0.26, 0.04, 0.2, '#3a3a3c', px, 0.32, pz).box(0.22, 0.05, 0.16, '#5a2a22', px, 0.36, pz).box(0.2, 0.04, 0.16, '#5f666a', px, 0.41, pz).rod(0.018, 0.3, STEEL, px, 0.56, pz, 6).box(0.24, 0.03, 0.03, STEEL, px, 0.71, pz).box(0.04, 0.34, 0.05, '#3a3a3c', px - 0.13, 0.48, pz).box(0.04, 0.34, 0.05, '#3a3a3c', px + 0.13, 0.48, pz).box(0.3, 0.04, 0.05, '#3a3a3c', px, 0.65, pz);
    flame(q, px, 0.47, pz, 0.8);
    steam(q, [[px, 0.6, pz]]);
    blockAt(q, px, pz, 0.36, 0.36);
  }
  const [cx, cz] = [o * (w / 2 - 0.42), -d + 0.46];
  const green = pick(r, ['#2f7a52', '#c86a1e', '#2d5a8a']);
  s.at(cx, cz).afar(() => s.rod(0.25, 0.86, green, 0, 0.6, 0, 14)).model('compressor', 0, 0, 0, 0, green, [1.05, 1.1, 0.62]);
  blockAt(q, cx, cz, 0.56, 0.6);
  const way: [number, number][] = [[cx + m * 0.05, cz + 0.32], [cx + m * 0.25, cz + 0.62], [cx + m * 0.1, tz - 0.05], [tx + o * 0.62, tz - 0.3], [tx + o * 0.46, tz + 0.1]];
  s.at(0, 0);
  link(s, [cx, 0.4, cz + 0.25], [way[0][0], 0.02, way[0][1]], 0.016, '#c8362c');
  for (let i = 1; i < way.length; i++) link(s, [way[i - 1][0], 0.02, way[i - 1][1]], [way[i][0], 0.02, way[i][1]], 0.016, '#c8362c');
  if (w > 2.9) { s.model('tyre-car', m * (w / 2 - 0.16), 0, -1.12, HALF, '', 1.45).afar(() => hoop(s, 0.36, 0.11, '#1d1d1f', m * (w / 2 - 0.15), 0.48, -1.12, { ry: HALF })); block(q, m * (w / 2), -1.6, m * (w / 2 - 0.3), -0.65); }
  if (d > 3.3) for (let k = 0; k < 4; k++) { const [x, R] = [(cx + tx) / 2 + (r() - 0.5) * 0.08, 0.24 + (k % 2) * 0.03]; hoop(s, R, 0.05, RUBBER[k], x, 0.06 + k * 0.1, -d + 0.42, { flat: true, n: 11 }); if (!k) blockAt(q, x, -d + 0.4, 0.62, 0.62); }
  const g = q.side(o, -Math.min(1.45, d * 0.42));
  g.box(0.86, 0.5, 0.025, '#7a5a3a', 0, 1.62, 0.015);
  tools(g, 0, 1.6, 0.025, 0.82);
  s.at(0, 0);
  if (w > 3.5 && d > 3.5) {
    const [x, z] = [o * Math.min(w / 2 - 1.05, 0.9), tz - 0.62];
    s.rod(0.17, 0.1, '#5d3f28', x, 0.05, z, 16).afar(() => hoop(s, 0.27, 0.05, '#1d1d1f', x, 0.16, z, { flat: true })).model('tyre-bike', x, 0.15, z - 0.31, 0, '', 1, HALF);
    for (const e of [0.7, -0.3]) s.model('spanner', x + 0.28 * Math.sign(e), 0.02, z + 0.28, e);
    laid(s, 'hammer', x + 0.1, 0, z + 0.42, 1.3);
    blockAt(q, x, z, 0.62, 0.62);
    if (z - 0.6 > -d + 0.8) f.person({ x, z: z - 0.58, turn: Math.PI, pose: 'squat', act: 'hammer', look: { woman: false, scale: 0.84, wear: 'shirt', over: 'sweater', head: 'monkey', face: 'clean' } });
    bench(s, o * (w / 2 - 0.24), -1.35, 1.1, HALF);
    blockAt(q, o * (w / 2 - 0.24), -1.35, 0.34, 1.12);
  }
  const top = q.side(m, -Math.min(1.7, d * 0.5));
  top.box(1.1, 0.03, 0.2, '#7a5a3a', 0, 1.42, 0.1).box(1.1, 0.03, 0.2, '#7a5a3a', 0, 1.8, 0.1);
  for (const x of [-0.5, 0.5]) top.box(0.03, 0.46, 0.18, '#5d3f28', x, 1.6, 0.1);
  for (let i = 0; i < 6; i++) { const [x, k] = [(i - 2.5) * 0.165, i % 3]; top.fit(['oil-litre', 'lubricant', 'box3', 'tin2', 'spraycan', 'oilcan'][i], x, 1.436, 0.1, k === 1 ? 0.09 : 0.14, 0, 0, 0.2, pick(r, BRIGHT)); hoop(top, 0.1, 0.022, RUBBER[i % 4], x, 1.93, 0.1, { ry: 0.9, n: 8, seg: 0 }); }
  s.at(0, 0);
  const pump = tx + m * Math.min(0.55, w / 2 - Math.abs(tx) - 0.12);
  s.rod(0.03, 0.55, '#c8362c', pump, 0.29, tz + 0.5, 8).box(0.2, 0.02, 0.09, '#23262a', pump, 0.02, tz + 0.5).box(0.2, 0.025, 0.025, '#23262a', pump, 0.72, tz + 0.5).rod(0.008, 0.18, STEEL, pump, 0.63, tz + 0.5, 5);
  bulb(q, tx * 0.4, tz + 0.1, 11);
  if (w > 4 || d > 4) f.lamp(-tx, h - 0.6, -d + 1, 6);
  const keeper = f.person({ x: tx, z: kz, turn: Math.PI, look: { woman: false, wear: 'lungi', over: 'vest', head: 'gamcha', face: 'moustache', accent: '#6d5a3a' }, act: 'stir' });
  sell(q, { keeper, home: [tx, kz, Math.PI], rest: 'sit', restY: 0.37, buyer: [tx + o * 0.62, tz + 0.55], goods: ['patch', 'tube', 'pump', 'tyre', 'rag'], way: 'fit', hello: ['Puncture? I will find the hole.', 'पंचर है? पानी में डालकर छेद ढूँढ देते हैं।'], label: ['Mend a puncture', 'पंचर बनवाइए'], from: () => [tx, kz], desk: [tx, 0.4, tz] });
};

/** A tall steel rack along the pen's wall with tyres standing like books, paper bands on the new ones. */
function shelves(q: Shop, s: Stock, L: number, R: number, top: number): void {
  const { r } = q;
  const step = R * 2 + 0.1;
  const rows = Math.max(1, Math.floor((top - 0.12) / step));
  const [D, H] = [R * 2 + 0.04, 0.12 + rows * step];
  const posts = Math.max(1, Math.round(L / 1.2));
  for (let i = 0; i <= posts; i++) for (const z of [0.05, D - 0.03]) s.box(0.05, H, 0.05, '#2d5a9a', (i / posts - 0.5) * (L - 0.05), H / 2, z);
  for (let k = 0; k <= rows; k++) for (const z of [R * 0.45, R * 1.6]) s.box(L, 0.045, 0.045, '#d9752a', 0, 0.12 + k * step - (k === rows ? 0.02 : 0), z);
  for (let k = 0; k < rows; k++) for (let x = -L / 2 + 0.05; x < L / 2 - 0.2;) {
    const [W, q0] = [0.16 + r() * 0.06, R * (0.9 + r() * 0.1)];
    const [at, y, end] = [x + W / 2, 0.14 + k * step + q0, x < -L / 2 + 0.06 || x + W > L / 2 - 0.2];
    if (end || r() > 0.07) {
      s.afar(() => s.rod(q0, W * 0.93, RUBBER[Math.floor(r() * 4)], at, y, R + 0.02, 12, 1, 0, HALF)).fit('tyre-car', at, y - q0, R + 0.02, q0 * 2, q0 * 2, W * 0.95, HALF);
      if (!end && r() < 0.3) s.rod(q0 * 1.006, W * 0.36, pick(r, ['#f0d04a', '#e8e2d2', '#c8362c', '#4a9ad0']), at, y, R + 0.02, 24, 1, 0, HALF);
    }
    x += W + 0.008;
  }
}
/** Tyre dealer: tall racks, bright alloy wheels on the wall, a balancing machine at work, an office table. */
const tyreDealer: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: '#f0f2ee', dado: pick(r, ['#c8362c', '#e8b02a', '#2d6aa8']), floor: 'tiles', ceiling: '#fbfbf8' });
  const o = -m as 1 | -1;
  const R = w < 3 ? 0.25 : 0.3;
  const deep = R * 2 + 0.06;
  const z0 = w / 2 - deep > 1.12 ? -0.62 : -1.25;
  const L = d + z0 - 0.06;
  shelves(q, q.side(m, z0 - L / 2), L, R, Math.min(h - 0.1, 2.75));
  block(q, m * (w / 2), -d, m * (w / 2 - deep), z0);
  const [a0, a1] = [-o * (w / 2 - deep - 0.05), o * (w / 2 - 0.05)];
  const [mid, W] = [(a0 + a1) / 2, Math.abs(a1 - a0)];
  const t = q.back(mid);
  t.box(W, 1.3, 0.04, '#23272e', 0, 1.85, 0.03).box(W, 0.05, 0.12, '#e8b02a', 0, 1.18, 0.06);
  const n = Math.max(1, Math.floor(W / 0.6));
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
    const [x, y, c] = [(i + 0.5 - n / 2) * (W / n), 2.17 - k * 0.6, (i + k) % 3 ? '#d5dade' : '#c9a24a'];
    t.model('alloy', x, y, 0.13, 0, c, 1.12);
    t.afar(() => hoop(t, 0.235, 0.025, c, x, y, 0.09));
  }
  shine(q, new Stock().at(mid, -d).box(W, 0.025, 0.05, '#fff4d0', 0, 2.52, 0.06));
  s.at(0, 0);
  const wide = w > 3.4;
  const shift = wide ? m * clamp(w / 2 - deep - 0.95, 0.1, 0.85) : mid + o * 0.05;
  const behind = d > 3.6 && W > 1.3;
  const spots = Math.floor((W - 0.2) / 0.86);
  for (let i = 0; i < spots; i++) {
    const [x, k1] = [mid + (i + 0.5 - spots / 2) * 0.86, 3 + ((i * 2 + (f.plan.seed % 3)) % 3)];
    if (!behind && (w < 4.2 || Math.abs(x - shift) < 1.15)) continue;
    for (let k = 0; k < k1; k++) { const y = 0.02 + k * 0.215; s.afar(() => s.rod(0.38, 0.2, '#1d1d1f', x, y + 0.1, -d + 0.44, 14)).model('tyre-new', x, y, -d + 0.44, k * 1.3, '', [1.16, 1.1, 1.16]); }
    blockAt(q, x, -d + 0.42, 0.8, 0.84);
  }
  const [dw, dz] = [wide ? 1.15 : Math.min(0.95, W - 0.1), -clamp(d - (behind ? 1.95 : 0.95), 1.5, 2.95)];
  s.at(0, 0);
  table(s, shift, dz, dw, 0.52, '#a9b4ba', 0.76);
  s.box(dw - 0.06, 0.4, 0.02, '#8d9aa2', shift, 0.55, dz + 0.22);
  register(s, shift - 0.2, 0.785, dz + 0.02);
    if (dw > 1) s.model('lubricant', shift + 0.42, 0.785, dz - 0.08, 0, '#c8362c').model('pens', shift - 0.42, 0.785, dz - 0.12, 0, '', 0.7);
  blockAt(q, shift, dz, dw, 0.52);
  const kz = Math.max(-d + 0.36, dz - 0.56);
  chair(s, shift, kz, Math.PI, '#7a2f26');
  if (wide && (d > 3.6 || (w > 4.2 && d > 3))) {
    const [x, z] = [o * (w / 2 - 0.5), -1.85];
    s.at(0, 0).box(0.62, 0.82, 0.5, '#2d5a9a', x, 0.41, z).box(0.66, 0.05, 0.54, '#c9ced1', x, 0.84, z).box(0.05, 0.6, 0.05, '#c9ced1', x, 1.12, z - 0.18).box(0.46, 0.34, 0.06, '#23262a', x, 1.52, z - 0.16).rod(0.03, 0.26, STEEL, x, 0.62, z + 0.36, 8, 1, HALF).box(0.6, 0.05, 0.42, '#e8b02a', x, 1.02, z + 0.46, 0, 0.1);
    for (let k = 0; k < 3; k++) s.box(0.12, 0.03, 0.14, ['#c8362c', '#8d9296', '#f4f1ea'][k], x + (k - 1) * 0.17, 0.875, z + 0.05);
    for (const [k, c] of [[-0.11, '#7cff9a'], [0.11, '#ff6a4a']] as [number, string][]) f.glow.box(0.13, 0.17, 0.01, '#0d1a14', x + k, 1.53, z - 0.125).box(0.02, 0.11, 0.012, c, x + k - 0.03, 1.53, z - 0.122).box(0.07, 0.02, 0.012, c, x + k, 1.585, z - 0.122).box(0.07, 0.02, 0.012, c, x + k, 1.475, z - 0.122).box(0.02, 0.11, 0.012, c, x + k + 0.03, 1.53, z - 0.122);
    const turning = new Stock();
    wheel(turning, 0.3, 0, 0, 0, { r: 0.05, rim: '#d5dade', spokes: 3 });
    turning.box(0.05, 0.06, 0.11, '#f0d04a', 0.2, 0.05, 0);
    spin(q, turning, [x, 0.62, z + 0.5], 'z', 5);
    blockAt(q, x, z + 0.17, 0.66, 0.95);
    f.person({ x: x + m * 0.68, z: z + 0.2, turn: -m * HALF * 0.7, act: 'count', look: { woman: false, wear: 'uniform', over: 'none', top: '#2d4a78', low: '#2d4a78', head: 'cap', accent: '#c8362c' } });
    s.at(0, 0);
  }
  photos(q.side(o, -d + 1.45), 'poster', 0, 1.72, 0.012, 2, 1, f.plan.seed % 8);
  light(q, -d * 0.45, 11);
  const keeper = f.person({ x: shift, z: kz, turn: Math.PI, look: { woman: false, wear: 'shirt', over: 'jacket', head: 'bare', face: 'glasses' }, act: 'write' });
  sell(q, { keeper, home: [shift, kz, Math.PI], rest: 'sit', restY: 0.45, buyer: [shift, dz + 0.68], goods: ['tyre', 'tube', 'battery', 'engine', 'helmet', 'rag'], way: 'fetch', hello: ['For a bike, a car or a truck?', 'बाइक का टायर, कार का या ट्रक का?'], label: ['Tyres', 'नए टायर देखिए'], from: (i) => [shift + (i % 2 ? 0.35 : -0.35), Math.min(kz, behind ? -d + 1.1 : kz)], desk: [shift, 0.8, dz] });
};

export const tyres: Plan[] = [puncture, tyreDealer];
