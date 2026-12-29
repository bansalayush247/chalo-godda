import { sell } from '../deal';
import { calendar, chair, register, type Shop, type Side } from '../parts';
import { light } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { block, blockAt, boards, bulb, clamp, HALF, hoop, link, spin, type Plan } from './worksKit';

const PINE = ['#c89a5a', '#b5834a', '#d8b070', '#a8733e', '#c08a4e'];
/** A bed without its legs, lying on two trestles; some slats are still missing. */
function bedFrame(s: Stock, x: number, z: number, L: number, wood: string): void {
  s.at(x, z);
  for (const e of [-1, 1]) {
    s.box(1.5, 0.08, 0.1, '#7a5233', 0, 0.52, e * L * 0.3);
    for (const a of [-1, 1]) for (const b of [-1, 1]) link(s, [a * 0.62, 0.5, e * L * 0.3], [a * 0.7, 0, e * L * 0.3 + b * 0.2], 0.028, '#7a5233', 4);
    s.box(0.05, 0.17, L, wood, e * 0.64, 0.65, 0);
  }
  s.box(1.38, 0.98, 0.055, wood, 0, 0.98, -L / 2).box(1.12, 0.6, 0.02, '#e2bf84', 0, 1.02, -L / 2 + 0.03).box(1.5, 0.08, 0.09, '#a8733e', 0, 1.49, -L / 2).box(1.38, 0.42, 0.055, wood, 0, 0.7, L / 2).box(1.5, 0.06, 0.08, '#a8733e', 0, 0.93, L / 2);
  for (let i = 0; i < 6; i++) s.box(0.09, 0.27, 0.025, '#a8733e', Math.sin((i / 6) * 6.283) * 0.14, 1.03 + Math.cos((i / 6) * 6.283) * 0.14, -L / 2 + 0.045, 0, 0, -(i / 6) * 6.283);
  s.rod(0.07, 0.03, '#d8a85a', 0, 1.03, -L / 2 + 0.06, 10, 1, HALF);
  for (const e of [-1, 1]) for (const k of [-1, 1]) s.rod(0.045, k < 0 ? 1.14 : 0.6, '#a8733e', e * 0.7, k < 0 ? 0.98 : 0.66, (k * L) / 2, 8).ball(0.06, '#a8733e', e * 0.7, k < 0 ? 1.6 : 1.01, (k * L) / 2);
  const n = Math.floor(L / 0.21);
  for (let i = 1; i < n - 2; i++) s.box(1.24, 0.028, 0.1, PINE[i % 5], (i % 3 - 1) * 0.012, 0.735, -L / 2 + (i + 0.5) * 0.21, i === n - 3 ? 0.16 : 0);
}
/** Carpenter: he planes a board on his bench, a bed frame stands on trestles, planks lean at the back. */
const carpenter: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#c8a486', '#b9a894', '#c2b28a']), dado: '', floor: 'cement', tint: '#ecd3a2', ceiling: '#9a825e' });
  const o = -m as Side;
  const t = q.back();
  const reach = d > 3 ? 0.42 : 0.24;
  for (let x = -w / 2 + 0.16; x < w / 2 - 0.12;) {
    const [W, H] = [0.15 + r() * 0.15, Math.min(h - 0.12, 1.75 + r() * 0.85)];
    const out = reach * (0.6 + r() * 0.4);
    const lean = Math.asin(out / H);
    t.box(W, H, 0.034, pick(r, PINE), x + W / 2 - 0.08, (H / 2) * Math.cos(lean) + 0.01, 0.03 + out / 2, 0, -lean);
    if (r() < 0.4) t.box(W * 0.5, H * 0.94, 0.05, pick(r, PINE), x + W * 0.3, (H * 0.94 / 2) * Math.cos(lean) + 0.01, 0.075 + out / 2, 0.06, -lean);
    x += W * (0.86 + r() * 0.3);
  }
  f.solid(-w / 2, -d, w / 2, -d + reach + 0.06);
  const bw = clamp(w * 0.38, 1.35, 2.1);
  const [bx, bz] = [o * (w / 2 - bw / 2 - 0.03), -clamp(d * 0.42, 1.5, 2.35)];
  s.at(bx, bz).box(bw, 0.1, 0.52, '#8f6238', 0, 0.76, 0).box(bw - 0.2, 0.05, 0.4, '#6d4a2c', 0, 0.2, 0).box(bw * 0.82, 0.045, 0.2, '#e8c88c', 0, 0.835, 0.03);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.1, 0.72, 0.1, '#6d4a2c', a * (bw / 2 - 0.1), 0.36, b * 0.18);
  s.box(0.12, 0.2, 0.05, '#6d4a2c', m * (bw / 2 - 0.2), 0.7, 0.32).rod(0.016, 0.2, STEEL, m * (bw / 2 - 0.2), 0.68, 0.38, 6, 1, HALF).rod(0.01, 0.2, '#c9a24a', m * (bw / 2 - 0.2), 0.68, 0.46, 5, 1, 0, HALF);
  s.box(0.04, 0.03, 0.24, '#8a5a32', -m * (bw / 2 - 0.14), 0.825, -0.12, 0.5).box(0.1, 0.05, 0.05, '#4b4f52', -m * (bw / 2 - 0.2), 0.835, -0.02, 0.5).rod(0.05, 0.12, '#e8e2d2', -m * (bw / 2 - 0.4), 0.87, -0.16, 8);
  for (let i = 0; i < 5; i++) s.box(0.02, 0.24, 0.02, i % 2 ? '#c8362c' : '#f0d04a', -bw * 0.2 + i * 0.06, 0.835, -0.19, HALF + i * 0.12, HALF);
  blockAt(q, bx, bz, bw, 0.56);
  const plane = f.add(new Stock().box(0.24, 0.05, 0.075, '#6d3f22', 0, 0.025, 0).box(0.03, 0.08, 0.05, '#c3c8cb', 0.01, 0.075, 0, 0, 0, 0.5).box(0.05, 0.06, 0.03, '#3f2616', -0.08, 0.075, 0).ball(0.022, '#3f2616', 0.085, 0.065, 0).mesh());
  let time = r() * 4;
  const slide = bw * 0.26;
  f.tick((dt) => { time += dt; plane.position.set(bx + Math.sin(time * 3.5) * slide, 0.858, bz + 0.03); });
  s.at(0, 0);
  for (let i = 0; i < 46; i++) { const [a, R] = [r() * 6.283, 0.25 + r() * 0.75]; const [x, z] = [clamp(bx + Math.cos(a) * R * 1.3, -w / 2 + 0.1, w / 2 - 0.1), clamp(bz + 0.2 + Math.sin(a) * R, -d + 0.5, -0.25)]; if (i % 3) s.rod(0.02, 0.045, i % 2 ? '#f0d9a4' : '#e2bf84', x, 0.02, z, 6, 1, HALF, 0, r() * 3); else s.box(0.1, 0.006, 0.03, '#f0d9a4', x, 0.008, z, r() * 3, 0, 0.12); }
  for (const [x, z, R] of [[bx, bz - 0.02, 0.4], [bx + m * 0.5, bz + 0.45, 0.24]]) s.ball(R, '#cfae72', x, 0, z, 0.12);
  const kz = Math.max(-d + reach + 0.18, bz - 0.55);
  const big = w >= 3.7 && d >= 3.9;
  if (big) {
    const [x, L] = [m * (w / 2 - 0.86), 1.95];
    bedFrame(s, x, -1.3 - L / 2, L, '#c08a4e');
    blockAt(q, x, -1.3 - L / 2, 1.54, L + 0.1);
    s.at(0, 0);
    for (let i = 0; i < 3; i++) { const z = -0.62 - i * 0.12; s.rod(0.035, 0.52, '#a8733e', x + m * 0.35, 0.045, z, 8, 1, 0, HALF).rod(0.05, 0.05, '#8f6238', x + m * 0.35 - 0.1, 0.05, z, 8, 1, 0, HALF).rod(0.05, 0.05, '#8f6238', x + m * 0.35 + 0.14, 0.05, z, 8, 1, 0, HALF); }
    if (w > 4.9) f.person({ x: x - m * 1.05, z: -2.75, turn: -m * HALF, act: 'hammer', look: { woman: false, scale: 0.92, wear: 'shirt', over: 'sweater', head: 'bare', face: 'clean' } });
  } else {
    const g = q.side(m, -Math.min(1.75, d - 0.85));
    for (let i = 0; i < 2; i++) { g.box(0.78, 1.92, 0.04, PINE[i + 2], i * 0.1 - 0.05, 0.95, 0.16 - i * 0.08, 0, -0.07); if (!i) for (const x of [-0.18, 0.18]) for (const y of [0.42, 1.02, 1.58]) g.box(0.26, 0.42, 0.05, '#a8733e', x - 0.05, y, 0.165 - (y - 0.95) * 0.07, 0, -0.07); }
    block(q, m * (w / 2), -Math.min(1.75, d - 0.85) - 0.45, m * (w / 2 - 0.26), -Math.min(1.75, d - 0.85) + 0.45);
  }
  const g = q.side(o, bz - 0.05);
  const room = Math.min(1.5, d - 1.1);
  g.box(room, 0.72, 0.02, '#7a5233', 0, 1.62, 0.012);
  for (let i = 0; i < Math.floor(room / 0.13); i++) { const [x, k] = [(i + 0.5) * 0.13 - room / 2, i % 4]; if (k === 0) g.box(0.1, 0.42, 0.008, '#c3c8cb', x, 1.55, 0.035, 0, 0, 0.12).box(0.11, 0.12, 0.03, '#8a5a32', x + 0.02, 1.81, 0.035); else if (k === 1) g.rod(0.014, 0.12, '#c8362c', x, 1.76, 0.04, 6).box(0.018, 0.2, 0.01, STEEL, x, 1.6, 0.04); else if (k === 2) g.box(0.026, 0.3, 0.026, '#8a5a32', x, 1.6, 0.04).box(0.1, 0.045, 0.04, '#4b4f52', x, 1.77, 0.045); else g.box(0.02, 0.34, 0.012, '#e2bf84', x, 1.64, 0.035).box(0.12, 0.02, 0.012, '#e2bf84', x + 0.05, 1.8, 0.035); }
  g.box(0.9, 0.025, 0.012, STEEL, 0, 2.16, 0.05).box(0.96, 0.03, 0.03, '#a8733e', 0, 2.42, 0.05).box(0.035, 0.34, 0.035, '#a8733e', -0.46, 2.28, 0.05).box(0.035, 0.34, 0.035, '#a8733e', 0.46, 2.28, 0.05).box(0.03, 0.34, 0.03, '#a8733e', 0, 2.28, 0.05);
  const spare = w > 3.6 ? Math.min(2, Math.floor((-bz - 0.95) / 0.55)) : 0;
  for (let i = 0; i < spare; i++) chair(q.side(o, -0.92 - i * 0.55), 0, 0.33, Math.PI, PINE[i * 3]);
  if (spare) block(q, o * (w / 2), -0.66 - spare * 0.55, o * (w / 2 - 0.58), -0.66);
  if (d > 4.3) {
    const c = q.side(o, -d + 1.5);
    const seat = Math.min(3, Math.floor((d - 3) / 0.55));
    c.box(seat * 0.55, 0.05, 0.5, '#7a5233', 0, 0.95, 0.25);
    for (const e of [-1, 1]) c.box(0.06, 0.95, 0.46, '#6d4a2c', e * (seat * 0.275 - 0.05), 0.47, 0.25);
    for (let i = 0; i < seat; i++) for (const y of [0, 0.98]) chair(s.at(o * (w / 2 - 0.27), -d + 1.5 + (i + 0.5 - seat / 2) * 0.55, o * HALF, y), 0, 0, 0, PINE[(i + (y ? 1 : 3)) % 5]);
    block(q, o * (w / 2), -d + 1.5 - seat * 0.28, o * (w / 2 - 0.54), -d + 1.5 + seat * 0.28);
  }
  if (big && d > 4.7) {
    const [x, z] = [m * (w / 2 - 0.95), -d + 1.05];
    s.at(x, z).box(1.5, 0.08, 0.22, '#3f5f4a', 0, 0.78, 0).box(0.24, 0.34, 0.26, '#3f5f4a', -m * 0.6, 0.98, 0).box(0.12, 0.28, 0.2, '#3f5f4a', m * 0.6, 0.95, 0).rod(0.03, 0.14, STEEL, m * 0.5, 1, 0, 6, 1, 0, HALF);
    for (const e of [-1, 1]) s.box(0.1, 0.74, 0.3, '#5f666a', e * 0.55, 0.37, 0);
    const leg = new Stock();
    for (const [x0, L, R] of [[-0.36, 0.16, 0.05], [-0.25, 0.05, 0.03], [-0.17, 0.1, 0.056], [-0.09, 0.05, 0.026], [0.08, 0.28, 0.042], [0.25, 0.05, 0.028], [0.34, 0.12, 0.05]]) leg.box(L, R * 1.75, R * 1.75, '#d8a868', x0, 0, 0).box(L * 0.98, R * 1.75, R * 1.75, '#c08a4e', x0, 0, 0, 0, HALF / 2);
    spin(q, leg, [x + m * 0.02, 1, z], 'x', 14);
    blockAt(q, x, z, 1.56, 0.4);
  }
  boards(q, [{ w: 0.92, h: 0.66, x: m * (w / 2 - 0.02), y: big ? 1.95 : Math.min(h - 0.38, 2.36), z: big ? -2.35 : -Math.min(d - 0.8, 1.4), turn: -m * HALF, bg: '#26332c', fg: '#f4f1ea', edge: '#8a5a32', rows: [['नाप', 0.5, 0.18, 0.2, '#f0d04a'], ['पलंग  6 × 5', 0.5, 0.42, 0.17], ['दरवाज़ा  7 × 3', 0.5, 0.62, 0.17], ['Bed · Door · Table', 0.5, 0.84, 0.11]] }]);
  bulb(q, bx * 0.55, bz + 0.25, 11, '#c8a03a');
  if (d > 3.8) bulb(q, m * w * 0.2, -d * 0.72, 9, '#c8a03a');
  const keeper = f.person({ x: bx, z: kz, turn: Math.PI, look: { woman: false, wear: 'dhoti', over: 'vest', head: 'bare', face: 'glasses', top: '#e8dcc0', accent: '#7a5a3a' }, act: 'sweep' });
  sell(q, { keeper, home: [bx, kz, Math.PI], buyer: [bx + m * 0.3, bz + 0.72], goods: ['stool', 'shelf', 'mirror', 'doll', 'toycar'], way: 'mix', hello: ['Give me the size and I will build it.', 'नाप बता दीजिए, साल की लकड़ी में बना देंगे।'], label: ['Carpenter', 'बढ़ई से बनवाइए'], from: (i) => [bx + (i % 2 ? 0.45 : -0.45), Math.max(kz - 0.3, -d + reach + 0.18)], desk: [bx, 0.86, bz + 0.06] });
};

/** A moulded plastic chair with arms; without legs when it sits inside a stack. */
function plastic(s: Stock, x: number, y: number, z: number, turn: number, c: string, legs: boolean): void {
  const p = (lx: number, lz: number): [number, number] => [x + lx * Math.cos(turn) + lz * Math.sin(turn), z - lx * Math.sin(turn) + lz * Math.cos(turn)];
  const put = (w: number, h: number, d: number, lx: number, ly: number, lz: number, rx = 0): void => { const [a, b] = p(lx, lz); s.box(w, h, d, c, a, y + ly, b, turn, rx); };
  put(0.44, 0.03, 0.42, 0, 0.42, 0);
  put(0.46, 0.4, 0.025, 0, 0.66, 0.21, 0.16);
  for (const e of [-0.24, 0.24]) { put(0.05, 0.025, 0.4, e, 0.62, 0); put(0.04, 0.22, 0.035, e, 0.52, -0.17); }
  if (legs) for (const e of [-0.2, 0.2]) for (const b of [-0.18, 0.18]) put(0.05, 0.42, 0.05, e, 0.21, b);
}
const PAINTS = ['#8d9aa0', '#6f8f72', '#8a4a4a', '#4f6f92', '#b5a07a', '#6f5a7a'];
/** Steel cupboards in a row, towers of plastic chairs, rolled mattresses, painted trunks, a folding bed. */
const steelPlastic: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#d8e6ee', '#f0e2c8', '#dcecd8']), dado: pick(r, ['#2f6f8a', '#8a3f4a', '#4a7a5a']), floor: 'tiles', ceiling: '#fbfaf6' });
  const o = -m as Side;
  const z0 = w > 3.3 ? -0.62 : -1.25;
  const n = Math.max(1, Math.floor((d + z0 - 0.02) / 0.86));
  for (let i = 0; i < n; i++) {
    const [t, c] = [q.side(m, z0 - (i + 0.5) * 0.86), PAINTS[(i + (f.plan.seed % 6)) % 6]];
    const H = Math.min(h - 0.3, 1.95);
    t.box(0.84, H, 0.46, c, 0, H / 2 + 0.05, 0.24).box(0.8, 0.06, 0.4, '#23262a', 0, 0.03, 0.24).box(0.012, H - 0.12, 0.012, '#23262a', 0, H / 2 + 0.05, 0.472).box(0.86, 0.04, 0.5, c, 0, H + 0.06, 0.25);
    for (const e of [-1, 1]) t.box(0.03, 0.16, 0.035, STEEL, e * 0.07, 1.02, 0.485).box(0.33, 0.012, 0.008, '#e8ecee', e * 0.21, H - 0.1, 0.473).box(0.33, 0.012, 0.008, '#e8ecee', e * 0.21, 0.24, 0.473);
    if (i % 2 === 0) t.box(0.3, 1.05, 0.01, '#cfe2ea', 0.21, 1.25, 0.474).box(0.05, 0.9, 0.012, '#f4fafc', 0.16, 1.25, 0.474, 0, 0, -0.12);
    if (h > 2.6 && i % 3 !== 1) t.box(0.6, Math.min(0.32, h - H - 0.15), 0.38, pick(r, ['#c9a06a', '#2f7a5a', '#a8302a']), 0, H + 0.08 + Math.min(0.32, h - H - 0.15) / 2, 0.24).box(0.2, 0.1, 0.39, '#f4ecd6', 0, H + 0.24, 0.24);
  }
  block(q, m * (w / 2), z0 - n * 0.86, m * (w / 2 - 0.5), z0);
  const far = -d + 0.02;
  const [x0, x1] = [-m * (w / 2 - 0.06), m * (w / 2 - (z0 - n * 0.86 < -d + 1.2 ? 0.56 : 0.06))];
  const [mid, span] = [(x0 + x1) / 2, Math.abs(x1 - x0)];
  const cloth = ['#c4577f', '#3f7f9a', '#d9a04a', '#5f8f5a', '#8a5a9a', '#c8503a'];
  if (d > 3.5) {
    const [R, L] = [0.2, 0.95];
    const base = Math.min(6, Math.floor((span - 0.1) / (R * 2)));
    s.at(mid, far + L / 2 + 0.03);
    for (let k = 0; k < Math.min(4, base); k++) for (let i = 0; i < base - k; i++) {
      const [x, y, c] = [(i - (base - k - 1) / 2) * R * 2.02, R + k * R * 1.76, cloth[(i * 2 + k * 3 + (f.plan.seed % 5)) % 6]];
      s.rod(R, L - r() * 0.08, c, x, y, 0, 12, 1, HALF).rod(R * 0.93, L, '#f0e8d4', x, y, 0.004, 12, 1, HALF).rod(R * 1.014, 0.035, '#f4f1ea', x, y, 0.2, 12, 1, HALF);
      hoop(s, R * 0.62, 0.007, '#b8a888', x, y, L / 2 + 0.006, { n: 9, seg: 0 });
      hoop(s, R * 0.3, 0.007, '#b8a888', x, y, L / 2 + 0.006, { n: 6, seg: 0 });
    }
    blockAt(q, mid, far + L / 2 + 0.03, base * R * 2.05, L + 0.06);
  } else {
    const c = Math.floor((span - 0.1) / 0.36);
    for (let i = 0; i < c; i++) { const [x, H, k] = [mid + (i + 0.5 - c / 2) * 0.36, 1.05 + (i % 3) * 0.12, cloth[(i + (f.plan.seed % 6)) % 6]]; s.at(x, -d + 0.2).rod(0.17, H, k, 0, H / 2, 0, 12).rod(0.155, H + 0.01, '#f0e8d4', 0, H / 2, 0, 12); hoop(s, 0.09, 0.007, '#b8a888', 0, H + 0.008, 0, { flat: true, n: 8, seg: 0 }); for (const y of [0.3, 0.72]) s.rod(0.173, 0.025, '#f4f1ea', 0, y, 0, 12); }
    block(q, x0, -d, x1, -d + 0.38);
  }
  boards(q, [{ w: clamp(span - 0.4, 1, 2.7), h: clamp(span - 0.4, 1, 2.7) * 0.2, x: mid, y: Math.min(h - 0.4, 2.45), z: -d + 0.03, bg: '#a8283a', fg: '#fff6d8', edge: '#f0c030', rows: [['आलमारी · गद्दे · कुर्सी', 0.5, 0.38, 0.42], ['Cupboards · Mattresses · Chairs', 0.5, 0.78, 0.22]] }]);
  const towers = w > 3.3 ? Math.max(0, Math.floor((d - (d > 3.5 ? 2.45 : 1.85)) / 0.62)) : 0;
  s.at(0, 0);
  for (let i = 0; i < towers; i++) {
    const [z, c, K] = [-1.72 - i * 0.62, ['#c8202c', '#2458a8', '#7a3a22', '#1f8a5a', '#e8e4d8'][(i + (f.plan.seed % 5)) % 5], 4 + ((i * 5 + (f.plan.seed % 4)) % 7)];
    for (let k = 0; k < Math.min(K, Math.floor((h - 1) / 0.115)); k++) plastic(s, o * (w / 2 - 0.34) + k * o * -0.006, k * 0.115, z, o * HALF, c, k === 0);
  }
  if (towers) block(q, o * (w / 2), -1.42 - towers * 0.62, o * (w / 2 - 0.62), -1.38);
  if (w > 3.3) {
    for (let k = 0; k < 4; k++) {
      const [W, c] = [0.74 - k * 0.07, ['#2f7a5a', '#2458a8', '#a8302a', '#c88a2a'][(k + (f.plan.seed % 4)) % 4]];
      s.at(o * (w / 2 - 0.27), -1, -o * HALF, k * 0.27).box(W, 0.25, 0.42 - k * 0.03, c, 0, 0.125, 0).box(W + 0.01, 0.014, 0.43 - k * 0.03, '#f0d04a', 0, 0.18, 0).box(0.05, 0.08, 0.02, STEEL, 0, 0.17, 0.215 - k * 0.015);
      for (const e of [-1, 1]) for (let a = 0; a < 2; a++) s.box(0.11, 0.03, 0.006, a ? '#f4f1ea' : '#f0a0b0', e * W * 0.3, 0.09, 0.213 - k * 0.015, 0, 0, a * HALF + 0.4);
    }
    block(q, o * (w / 2), -1.38, o * (w / 2 - 0.5), -0.62);
  }
  const tx = o * (w / 2 - (w > 3.3 ? 1.12 : 0.45));
  const [tz, td] = d < 2.8 ? [-1.44, 0.44] : [-clamp(d * 0.45, 1.5, 2.35), 0.56];
  s.at(tx, tz).box(0.78, 0.04, td, '#f4f1ea', 0, 0.72, 0).box(0.7, 0.06, td - 0.08, '#e0dccf', 0, 0.68, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.05, 0.7, 0.05, '#e0dccf', a * 0.33, 0.35, b * (td / 2 - 0.06));
  register(s, m * 0.14, 0.74, 0.02);
  s.box(0.09, 0.02, 0.17, '#23262a', -m * 0.2, 0.75, 0.05, 0.3).rod(0.035, 0.12, '#2d6aa8', -m * 0.26, 0.8, -0.14, 8);
  blockAt(q, tx, tz, 0.8, td + 0.02);
  const kz = Math.max(-d + (d > 3.5 ? 1.4 : 0.6), tz - 0.58);
  s.at(0, 0);
  plastic(s, tx, 0, kz, Math.PI, '#7a3a22', true);
  if (w > 4.5 && d > (w > 5.5 ? 3.9 : 4.3)) {
    const [x, z] = [m * (w / 2 - 1.6), -clamp(d - 2.1, 1.9, 2.3)];
    s.at(x, z);
    for (const e of [-1, 1]) s.rod(0.018, 1.85, '#3a4a5a', e * 0.36, 0.4, 0, 6, 1, HALF);
    for (const b of [-0.88, 0, 0.88]) { s.rod(0.018, 0.74, '#3a4a5a', 0, 0.4, b, 6, 1, 0, HALF); for (const e of [-1, 1]) link(s, [e * 0.36, 0.4, b * 0.92], [e * 0.33, 0, b * 0.92 + (b ? Math.sign(b) * -0.1 : 0)], 0.016, '#3a4a5a'); s.rod(0.016, 0.66, '#3a4a5a', 0, 0.02, b * 0.92 + (b ? Math.sign(b) * -0.1 : 0), 6, 1, 0, HALF); }
    for (let i = 0; i < 17; i++) s.box(0.7, 0.008, 0.07, i % 2 ? '#2f7ab8' : '#f4f1ea', 0, 0.418, -0.84 + i * 0.105);
    for (let i = 0; i < 6; i++) s.box(0.05, 0.01, 1.78, i % 2 ? '#2f7ab8' : '#f4f1ea', -0.29 + i * 0.116, 0.421, 0);
    s.box(0.44, 0.09, 0.26, '#f4f1ea', 0, 0.47, -0.72).box(0.44, 0.03, 0.262, '#c4577f', 0, 0.47, -0.72);
    blockAt(q, x, z, 0.8, 1.9);
  }
  if (w > 5 && d > 4.6) {
    const boy = f.person({ x: tx + o * 0.05, z: -d + 1.55, turn: Math.PI + m * 0.5, act: 'carry', look: { woman: false, scale: 0.94, wear: 'shirt', over: 'sweater', head: 'cap', face: 'clean' } });
    const pile = new Stock();
    for (let k = 0; k < 3; k++) plastic(pile, 0, -0.35 + k * 0.115, -0.1, 0, '#1f8a5a', !k);
    boy.hold(pile.mesh());
  }
  if (towers && d > 4) calendar(q.side(o, -1.3), 0, 1.95, 0.02, r);
  light(q, -d * 0.4, 10);
  if (w > 4.4) f.tube(o * w * 0.28, h - 0.16, -d * 0.7, 0, 8);
  s.at(0, 0);
  if (w > 3.3) for (let i = 0; i < 6; i++) s.box(0.27 - i * 0.004, 0.03, 0.27 - i * 0.004, BRIGHT[(i + f.plan.seed) % 10], tx + m * 0.72, 0.3 + i * 0.05, tz - 0.05, i * 0.03);
  if (w > 3.3) for (const a of [-0.1, 0.1]) for (const b of [-0.1, 0.1]) s.box(0.035, 0.3, 0.035, BRIGHT[f.plan.seed % 10], tx + m * 0.72 + a, 0.15, tz - 0.05 + b);
  const keeper = f.person({ x: tx, z: kz, turn: Math.PI, look: { woman: r() < 0.4, over: 'shawl', head: 'bare' }, act: 'count' });
  sell(q, { keeper, home: [tx, kz, Math.PI], rest: 'sit', restY: 0.43, buyer: [tx + m * 0.1, tz + 0.7], goods: ['mattress', 'pillow', 'stool', 'shelf', 'blanket', 'mirror'], way: 'fetch', hello: ['A cupboard, a mattress or chairs?', 'आलमारी चाहिए, गद्दा या कुर्सी?'], label: ['Cupboards and chairs', 'आलमारी और कुर्सी'], from: (i) => [tx + m * (0.55 + (i % 2) * 0.3), Math.max(-d + (d > 3.5 ? 1.35 : 0.66), kz - 0.3)], desk: [tx, 0.75, tz] });
};

export const rooms: Plan[] = [carpenter, steelPlastic];
