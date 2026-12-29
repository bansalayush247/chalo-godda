import { sell } from '../deal';
import { bench, counter, register, type Fill, type Shop, type Side } from '../parts';
import { light } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { block, blockAt, boards, clamp, cycleAt, HALF, hoop, link, spin, wheel, type Plan, type V3 } from './worksKit';

/** Bicycle works: cycles hang from the ceiling, chains, saddles and bells on the wall, a wheel turns on the truing stand. */
const cycleLoft: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const o = -m as Side;
  f.look({ wall: pick(r, ['#8fc0ae', '#e0c078', '#a8bcd4']), dado: '#f0ead8', floor: 'red', ceiling: '#efe8d6' });
  const deep = d > 3.1;
  const D = deep ? 0.5 : 0.3;
  const t = q.back();
  t.box(w - 0.06, 0.05, D + 0.03, '#8f6a42', 0, 0.86, D / 2).box(w - 0.08, 0.83, D - 0.04, '#3f5f58', 0, 0.42, D / 2 - 0.02);
  const cell = 0.34;
  const cells = Math.floor((w - 0.2) / cell);
  for (let k = 0; k < 3; k++) for (let i = 0; i < cells; i++) t.box(cell - 0.03, 0.23, 0.02, (i + k) % 4 ? '#5f8a80' : '#d9a92f', (i + 0.5 - cells / 2) * cell, 0.16 + k * 0.265, D - 0.03).box(0.08, 0.03, 0.03, STEEL, (i + 0.5 - cells / 2) * cell, 0.19 + k * 0.265, D - 0.015);
  for (let i = 0; i < Math.floor((w - 0.5) / 0.36); i++) { const x = (i + 0.5) * 0.36 - (Math.floor((w - 0.5) / 0.36) * 0.36) / 2; if (i % 3 === 0) hoop(t, 0.1, 0.02, '#23262a', x, 0.92, D * 0.5, { flat: true, n: 9, seg: 0 }); else if (i % 3 === 1) t.box(0.22, 0.12, 0.18, pick(r, BRIGHT), x, 0.945, D * 0.5, 0.2); else t.rod(0.045, 0.16, pick(r, ['#e2a72e', '#2d6aa8', '#c8362c']), x, 0.965, D * 0.5, 9).rod(0.015, 0.06, '#23262a', x, 1.07, D * 0.5, 6); }
  f.solid(-w / 2, -d, w / 2, -d + D + 0.04);
  const [k, turn, step] = [clamp((h - (deep ? 1.05 : 1.45)) / 1.72, 0.62, 0.96), deep ? 0.8 : 0.22, deep ? 0.74 : 0.98];
  const n = Math.max(1, Math.floor((w - 0.45) / step));
  const hz = -d + (deep ? 0.62 : 0.33);
  s.at(0, 0).box(w - 0.04, 0.09, 0.09, '#6d5138', 0, h - 0.05, hz);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * Math.min(step * 1.25, (w - 0.45) / n);
    s.at(x, hz, turn * m);
    cycleAt(s, 0.5 * k, h - 0.16 - 0.85 * k, 0, ['#c8202c', '#2458a8', '#1f1f22', '#2f8a4a', '#d9762a', '#7a3f8a'][(i + (f.plan.seed % 6)) % 6], { k, a: HALF });
    s.rod(0.008, 0.12, STEEL, 0.17 * k, h - 0.13, 0, 5);
  }
  const L = d - D - 0.75;
  if (L > 0.7) {
    const g = q.side(m, -0.66 - L / 2);
    g.box(L, 1.22, 0.025, '#f4efe0', 0, 1.66, 0.014).box(L, 0.05, 0.04, '#6d5138', 0, 2.27, 0.02);
    for (let i = 0; i < Math.floor(L / 0.2); i++) { const [x, c] = [(i + 0.5 - Math.floor(L / 0.2) / 2) * 0.2, i % 4 === 2 ? '#a88a3a' : '#4a4c50']; g.box(0.016, 0.5, 0.016, c, x - 0.028, 1.95, 0.05).box(0.016, 0.5, 0.016, c, x + 0.028, 1.95, 0.05).box(0.058, 0.016, 0.016, c, x, 1.7, 0.05); }
    for (let i = 0; i < Math.floor(L / 0.3); i++) { const [x, c] = [(i + 0.5 - Math.floor(L / 0.3) / 2) * 0.3, ['#2a211c', '#7a3a22', '#1f1f22', '#8a2a32'][i % 4]]; g.box(0.2, 0.07, 0.13, c, x, 1.46, 0.13).box(0.085, 0.055, 0.15, c, x, 1.465, 0.25).box(0.03, 0.1, 0.03, STEEL, x, 1.39, 0.12); }
    g.box(L * 0.9, 0.2, 0.012, '#c8202c', 0, 1.2, 0.03);
    for (let i = 0; i < Math.min(14, Math.floor((L * 0.9) / 0.13)); i++) g.rod(0.045, 0.035, '#e3e7ea', (i + 0.5 - Math.min(14, Math.floor((L * 0.9) / 0.13)) / 2) * 0.13, 1.2 + (i % 2) * 0.05 - 0.025, 0.055, 7, 0.6, HALF);
    const a = q.side(o, -0.66 - L / 2);
    const c = Math.floor(L / 0.52);
    for (let i = 0; i < c; i++) {
      const x = (i + 0.5 - c / 2) * 0.52;
      hoop(a, 0.3, 0.014, '#dfe3e6', x, 1.98, 0.05 + (i % 2) * 0.04, { n: 12, seg: 0 });
      for (let e = 0; e < 5; e++) a.box(0.59, 0.006, 0.006, '#b4babd', x, 1.98, 0.05 + (i % 2) * 0.04, 0, 0, e * 0.628);
      a.rod(0.03, 0.09, STEEL, x, 1.98, 0.06, 6, 1, HALF);
      for (let e = 0; e < 2; e++) hoop(a, 0.205 - e * 0.015, 0.022, ['#23262a', '#c8362c', '#23262a', '#2d6aa8', '#3f8a52'][(i + e) % 5], x + (e - 0.5) * 0.06, 1.36 - e * 0.02, 0.05 + e * 0.05, { n: 10, seg: 0 });
    }
  }
  const beside = w >= 3.7;
  const [tx, tz] = [m * (beside ? clamp(w / 2 - 1.35, 0.5, 1.15) : Math.min(0.42, w / 2 - 0.75)), -clamp(d * 0.5, 1.5, 2.3)];
  s.at(tx, tz).box(0.46, 0.05, 0.34, '#3a3f45', 0, 0.025, 0).box(0.05, 0.5, 0.05, '#3a3f45', 0, 0.28, 0).box(0.06, 0.05, 0.22, '#3a3f45', 0, 0.54, 0);
  for (const e of [-1, 1]) s.box(0.045, 0.5, 0.03, '#5f8a80', 0, 0.78, e * 0.09).box(0.05, 0.05, 0.05, '#c9a24a', 0, 1.02, e * 0.09);
  s.box(0.36, 0.025, 0.025, '#c8362c', m * -0.18, 0.62, 0.1).box(0.025, 0.12, 0.025, '#c8362c', m * -0.35, 0.68, 0.1);
  const turning = new Stock();
  wheel(turning, 0.36, 0, 0, 0, { r: 0.026, rim: '#e3e7ea', spokes: 7 });
  turning.box(0.03, 0.07, 0.03, '#f0d04a', 0, 0.27, 0.02);
  spin(q, turning, [tx, 0.98, tz], 'z', 2.6);
  blockAt(q, tx, tz, 0.62, 0.36);
  const [kx, kz, face] = beside ? [tx + m * 0.66, tz - 0.08, m * HALF] : [tx, Math.max(-d + D + 0.3, tz - 0.58), Math.PI];
  s.at(kx, kz).rod(0.17, 0.05, '#8f6a42', 0, 0.42, 0, 12);
  for (let i = 0; i < 3; i++) link(s, [Math.cos(i * 2.09) * 0.1, 0.42, Math.sin(i * 2.09) * 0.1], [Math.cos(i * 2.09) * 0.18, 0, Math.sin(i * 2.09) * 0.18], 0.02, '#6d5138');
  s.at(tx + o * 0.32, tz + 0.36);
  for (let i = 0; i < 4; i++) s.box(0.02, 0.014, 0.2, STEEL, (i - 1.5) * 0.09, 0.01, 0, i * 0.4);
  s.rod(0.09, 0.05, '#c9a24a', 0.28, 0.03, 0.05, 10, 1.15);
  if (w > 3.9 && d > 3.9) {
    s.at(0, 0);
    const [x, z] = [o * (w / 2 - 0.26), -1.75];
    bench(s, x, z, 1.25, HALF);
    blockAt(q, x, z, 0.36, 1.28);
    f.person({ x: x + m * 0.02, z: z - 0.2, turn: o * HALF, pose: 'sit', seatY: 0.44, look: { woman: true, scale: 0.86, wear: 'salwar', over: 'sweater', head: 'bare', top: '#eef0f2', low: '#eef0f2', accent: '#23457f' } });
    s.at(x, z + 0.38).box(0.26, 0.3, 0.13, '#23457f', 0, 0.62, 0, 0.3).box(0.2, 0.14, 0.15, '#c8362c', 0, 0.56, 0.01, 0.3);
  }
  const sw = clamp(L, 1, 1.7);
  boards(q, [{ w: sw, h: sw * 0.21, x: o * (w / 2 - 0.02), y: Math.min(h - 0.24, 2.56), z: -0.62 - sw / 2, turn: -o * HALF, bg: '#2f5a50', fg: '#fff6d8', edge: '#d9a92f', rows: [['साइकिल मरम्मत', 0.5, 0.37, 0.46], ['Cycle repairs', 0.5, 0.78, 0.25]] }]);
  light(q, Math.max(tz + 0.5, -d * 0.4), 9);
  s.at(0, 0);
  const keeper = f.person({ x: kx, z: kz, turn: face, look: { woman: false, wear: 'shirt', over: 'vest', head: 'cap', face: 'beard', accent: '#4a5a3a' }, act: 'stir' });
  sell(q, { keeper, home: [kx, kz, face], rest: 'sit', restY: 0.43, buyer: beside ? [tx + o * 0.72, tz + 0.1] : [clamp(tx + o * 0.2, -w / 2 + 0.4, w / 2 - 0.4), tz + 0.62], goods: ['saddle', 'bell', 'cyclelock', 'pump', 'patch', 'tube'], way: 'fit', hello: ['The wheel wobbles? I will true it.', 'चक्का टेढ़ा है? अभी सीधा करते हैं।'], label: ['Cycle repairs', 'साइकिल ठीक कराइए'], from: () => [kx, kz], desk: [tx, 0.62, tz] });
};

const PAINT = ['#e8303a', '#2f7ad8', '#f0b020', '#e85a9a', '#2fa86a', '#8a4ad0', '#ff7a2a'];
/** A child's first cycle with stabilisers and a basket. */
function smallCycle(s: Stock, y: number, color: string, other: string, k = 1): void {
  for (const u of [-0.29, 0.29]) s.rod(0.187 * k, 0.042, '#1d1d1f', u * k, y + 0.19 * k, 0, 12, 1, HALF).rod(0.138 * k, 0.048, u < 0 ? other : '#f4f1ea', u * k, y + 0.19 * k, 0, 10, 1, HALF).box(0.24 * k, 0.018, 0.07, color, u * k, y + 0.395 * k, 0, 0, 0, u < 0 ? 0.25 : -0.25);
  const bar = (a: V3, b: V3, R = 0.022, c = color): void => link(s, [a[0] * k, y + a[1] * k, a[2]], [b[0] * k, y + b[1] * k, b[2]], R, c, 4);
  bar([-0.29, 0.19, 0], [-0.05, 0.2, 0]); bar([-0.05, 0.2, 0], [-0.13, 0.52, 0]); bar([-0.05, 0.2, 0], [0.2, 0.5, 0], 0.028); bar([0.29, 0.19, 0], [0.18, 0.62, 0], 0.018, STEEL);
  s.box(0.17 * k, 0.05, 0.11, other, -0.14 * k, y + 0.55 * k, 0).box(0.03, 0.025, 0.36 * k, '#23262a', 0.17 * k, y + 0.64 * k, 0).box(0.13 * k, 0.12 * k, 0.18 * k, other, 0.29 * k, y + 0.55 * k, 0);
  for (const e of [-1, 1]) s.rod(0.05 * k, 0.02, '#23262a', -0.3 * k, y + 0.055 * k, e * 0.13, 7, 1, HALF).box(0.03, 0.02, 0.09, e > 0 ? '#f0d04a' : '#e85a9a', 0.17 * k, y + 0.64 * k, e * 0.2 * k);
}
/** A tricycle with a bin behind the seat; the front wheel leads along +x. */
function tricycle(s: Stock, color: string, other: string, k = 1): void {
  s.rod(0.16 * k, 0.045, '#23262a', 0.26 * k, 0.16 * k, 0, 11, 1, HALF).rod(0.1 * k, 0.05, other, 0.26 * k, 0.16 * k, 0, 8, 1, HALF);
  for (const e of [-1, 1]) s.rod(0.11 * k, 0.04, '#23262a', -0.24 * k, 0.11 * k, e * 0.2 * k, 9, 1, HALF).rod(0.065 * k, 0.045, other, -0.24 * k, 0.11 * k, e * 0.2 * k, 7, 1, HALF).box(0.03, 0.03, 0.09, '#23262a', 0.12 * k, 0.6 * k, e * 0.18 * k).box(0.07, 0.03, 0.06, '#23262a', 0.26 * k, 0.16 * k, e * 0.06);
  s.box(0.06, 0.05, 0.44 * k, color, -0.24 * k, 0.15 * k, 0);
  link(s, [-0.24 * k, 0.15 * k, 0], [0.13 * k, 0.38 * k, 0], 0.028, color);
  link(s, [0.26 * k, 0.16 * k, 0], [0.12 * k, 0.6 * k, 0], 0.022, color);
  s.box(0.24 * k, 0.05, 0.26 * k, other, -0.08 * k, 0.34 * k, 0).box(0.05, 0.2 * k, 0.26 * k, other, -0.2 * k, 0.44 * k, 0).box(0.2 * k, 0.14 * k, 0.3 * k, color, -0.33 * k, 0.27 * k, 0).box(0.03, 0.03, 0.32 * k, '#c3c8cb', 0.12 * k, 0.6 * k, 0);
}
const locks: Fill = (s, x, y, z, w, h, r, i) => { const c = pick(r, BRIGHT); if (i % 3 === 0) s.box(w * 0.4, 0.07, 0.05, '#c9a24a', x, y + 0.04, z).box(0.012, 0.07, 0.012, STEEL, x - w * 0.13, y + 0.1, z).box(0.012, 0.07, 0.012, STEEL, x + w * 0.13, y + 0.1, z).box(w * 0.32, 0.012, 0.012, STEEL, x, y + 0.135, z); else if (i % 3 === 1) s.rod(0.045, 0.06, '#23262a', x, y + 0.06, z, 8, 1, HALF).rod(0.036, 0.065, '#fdf4c0', x, y + 0.06, z, 8, 1, HALF); else s.box(w * 0.6, h * 0.4, 0.14, c, x, y + h * 0.2, z).box(w * 0.4, h * 0.2, 0.145, '#f4f1ea', x, y + h * 0.2, z); };
/** Children's cycles: rows of them on red steps, tricycles, cartons half opened, flags overhead, a child trying one out. */
const cycleKids: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const o = -m as Side;
  f.look({ wall: pick(r, ['#bfe0f4', '#fbe2a8', '#f6cfd8']), dado: pick(r, ['#2f7ad8', '#e8603a', '#2fa07a']), floor: 'tiles', ceiling: '#ffffff' });
  const big = d > 3.6;
  const [D, rows, k] = [big ? 0.46 : 0.36, d > 4 ? 3 : 2, big ? 1 : 0.86];
  const cw = clamp(w * 0.34, 0.85, 1.5);
  const front = -clamp(d * 0.34, 1.24, 1.6);
  const [x0, x1] = [o * (w / 2 - 0.02), big ? m * (w / 2 - 0.02) : m * (w / 2 - cw - 0.12)];
  const [mid, W] = [(x0 + x1) / 2, Math.abs(x1 - x0)];
  for (let j = 0; j < rows; j++) {
    const [H, z] = [0.14 + (rows - 1 - j) * 0.3, -d + D * (rows - 1 - (rows - 1 - j)) + D / 2];
    s.at(mid, z).box(W, H, D, '#c8202c', 0, H / 2, 0).box(W, 0.03, 0.02, '#f0d04a', 0, H - 0.015, D / 2);
    const n = Math.max(1, Math.floor((W - 0.1) / (1.02 * k)));
    for (let i = 0; i < n; i++) { s.at(mid + (i + 0.5 - n / 2) * ((W - 0.1) / n), z, (j % 2 ? 0.28 : -0.28) + (r() - 0.5) * 0.12); smallCycle(s, H, PAINT[(i * 2 + j * 3 + (f.plan.seed % 7)) % 7], PAINT[(i + j + 4) % 7], k * (0.88 + r() * 0.1)); }
  }
  const steps = -d + D * rows;
  block(q, x0, -d, x1, steps + 0.02);
  const cx = m * (w / 2 - cw / 2 - 0.03);
  counter(q, s.at(cx, front - 0.2), cw, 0.4, 0.94, 'glass', pick(r, ['#2f7ad8', '#e8603a']), locks);
  s.box(0.2, 0.16, 0.24, PAINT[1], m * (cw / 2 - 0.16), 1.03, 0).ball(0.13, PAINT[(f.plan.seed + 3) % 7], o * (cw / 2 - 0.18), 1.02, 0, 0.8);
  blockAt(q, cx, front - 0.2, cw, 0.4);
  register(s, o * 0.02, 0.96, 0.04);
  s.at(0, 0);
  const kz = Math.max(front - 0.85, big ? steps + 0.34 : -d + 0.34);
  const g = q.side(m, front - 0.75);
  if (big) { g.box(0.9, 0.03, 0.22, '#f4f1ea', 0, 1.5, 0.11).box(0.9, 0.03, 0.22, '#f4f1ea', 0, 1.95, 0.11); for (let i = 0; i < 4; i++) { g.ball(0.1, PAINT[(i + 1) % 7], (i - 1.5) * 0.22, 1.6, 0.12, 0.85).box(0.16, 0.2, 0.14, PAINT[(i + 4) % 7], (i - 1.5) * 0.22, 2.07, 0.11).box(0.1, 0.08, 0.145, '#f4f1ea', (i - 1.5) * 0.22, 2.08, 0.11); } }
  const play = w > 4.1 && d > 3.7;
  const [ax, az] = [o * (w / 2 - 0.62), -1.75];
  const free = steps - -0.62;
  if (play) {
    const ride = new Stock();
    tricycle(ride, '#e8303a', '#f0c030', 1.05);
    const trike = f.add(ride.mesh());
    const child = f.person({ x: ax, z: az, turn: Math.PI, pose: 'sit', seatY: 0.52, look: { woman: false, scale: 0.6, wear: 'shirt', over: 'sweater', head: 'monkey', face: 'clean', accent: '#2f7ad8' } });
    const reach = Math.min(0.45, -free / 2 - 0.55);
    let time = r() * 6;
    f.tick((dt) => { time += dt * 0.9; const z = az + Math.sin(time) * reach; trike.position.set(ax, 0, z); trike.rotation.set(0, -HALF, 0); child.object.position.set(ax, 0, z - 0.09); });
    trike.position.set(ax, 0, az);
    trike.rotation.y = -HALF;
    blockAt(q, ax, az, 0.55, 0.9 + reach * 2);
    f.person({ x: ax + m * 0.72, z: Math.max(az - 0.35, steps + 0.95), turn: o * HALF - o * 0.9, act: 'talk', look: { woman: true, wear: 'saree', over: 'shawl', head: 'bare' } });
  }
  if (big) {
    const n = Math.floor((w - (play ? 1.75 : 0.9) - (d < 4.6 ? cw : 0)) / 0.84);
    for (let i = 0; i < n; i++) { const x = o * (w / 2 - (play ? 1.45 : 0.55) - i * 0.84); s.at(x, steps + 0.36, -1.15 * m + (i % 2) * 0.3); tricycle(s, PAINT[(i * 3 + 2) % 7], PAINT[(i * 2 + 5) % 7]); blockAt(q, x, steps + 0.34, 0.6, 0.6); }
  }
  if (!play && w > 2.9) {
    const t = q.side(o, Math.max(-1.15, steps + 0.5));
    t.box(0.92, 0.6, 0.18, '#c9a06a', 0, 0.3, 0.12, 0, -0.05).box(0.5, 0.24, 0.185, '#c8302a', 0, 0.32, 0.125, 0, -0.05).box(0.92, 0.2, 0.012, '#d9b27a', 0, 0.66, 0.26, 0, 0.9).box(0.2, 0.16, 0.012, '#d9b27a', -0.5, 0.6, 0.12, 0, 0, 0.5);
    hoop(t, 0.15, 0.022, '#1d1d1f', 0.2, 0.66, 0.12, { n: 11, seg: 0 });
    block(q, o * (w / 2), Math.max(-1.15, steps + 0.5) - 0.46, o * (w / 2 - 0.26), Math.max(-1.15, steps + 0.5) + 0.46);
  } else if (play) {
    s.at(m * (w / 2 - 0.35), front - 1.35 > steps ? front - 1.2 : -0.86, 0.12);
    const [bw, bh] = [0.5, 0.56];
    s.box(bw, bh, 0.4, '#c9a06a', 0, bh / 2, 0).box(bw - 0.06, 0.01, 0.34, '#5a4630', 0, bh + 0.002, 0).box(bw, 0.18, 0.012, '#d9b27a', 0, bh + 0.05, 0.27, 0, 1).box(bw, 0.18, 0.012, '#d9b27a', 0, bh + 0.05, -0.27, 0, -1).box(0.3, 0.2, 0.402, '#2f7ad8', 0, 0.3, 0.002).box(0.2, 0.05, 0.404, '#f4f1ea', 0, 0.32, 0.002);
    hoop(s, 0.16, 0.022, '#1d1d1f', -0.05, bh + 0.08, 0, { n: 11, seg: 0, ry: 0.4 });
    link(s, [0.12, bh - 0.05, 0.05], [0.16, bh + 0.3, 0.02], 0.018, '#e8303a');
    s.box(0.03, 0.025, 0.34, '#23262a', 0.16, bh + 0.3, 0.02, 0.5);
    blockAt(q, m * (w / 2 - 0.35), front - 1.35 > steps ? front - 1.2 : -0.86, 0.56, 0.5);
  }
  s.at(0, 0);
  const px = o * (big ? w / 2 - 0.2 : w / 2 - 0.16);
  const pz = big ? -0.72 : steps + 0.2;
  s.rod(0.028, 0.56, '#2f7ad8', px, 0.3, pz, 8).box(0.2, 0.02, 0.09, '#23262a', px, 0.01, pz).box(0.22, 0.026, 0.026, '#23262a', px, 0.74, pz).rod(0.008, 0.2, STEEL, px, 0.64, pz, 5);
  const top = Math.min(h - 0.1, 2.75);
  const flags = (a: V3, b: V3, n: number, c0: number): void => {
    let was = a;
    for (let i = 1; i <= n; i++) {
      const p = i / n;
      const now: V3 = [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p - Math.sin(Math.PI * p) * 0.16, a[2] + (b[2] - a[2]) * p];
      link(s, was, now, 0.005, '#8d9296', 3);
      s.rod(0.075, 0.17, PAINT[(i + c0) % 7], (was[0] + now[0]) / 2, (was[1] + now[1]) / 2 - 0.09, (was[2] + now[2]) / 2, 3, 0, Math.PI);
      was = now;
    }
  };
  const run = Math.max(6, Math.round(w / 0.34));
  flags([-w / 2 + 0.05, top, -0.75], [w / 2 - 0.05, top, -d * 0.55], run, 0);
  flags([w / 2 - 0.05, top, -0.75], [-w / 2 + 0.05, top, -d * 0.55], run, 3);
  for (let i = 0; i < 4; i++) s.ball(0.125, PAINT[(i * 2 + 1) % 7], o * (w / 2 - 0.2 - (i % 2) * 0.17), top - 0.18 - i * 0.13, -d + 0.17 + (i % 2) * 0.1, 1.15);
  const bw = Math.min(2.4, w - 0.9);
  boards(q, [{ w: bw, h: bw * 0.19, x: 0, y: Math.min(h - 0.62, 2.04), z: -d + 0.025, bg: '#ffffff', fg: '#c8202c', edge: '#2f7ad8', rows: [['बच्चों की साइकिल', 0.5, 0.38, 0.48], ["Children's cycles", 0.5, 0.79, 0.26, '#23457f']] }]);
  light(q, -d * 0.42, 11);
  s.at(0, 0);
  const keeper = q.person(cx, kz, Math.PI, { woman: false, wear: 'shirt', over: 'jacket', head: 'bare', face: 'moustache', accent: PAINT[1] });
  sell(q, { keeper, home: [cx, kz, Math.PI], buyer: [cx, front + 0.46], goods: ['cyclelock', 'bell', 'pump', 'toycar', 'saddle', 'helmet'], way: 'unbox', hello: ['Is it for a birthday?', 'बच्चे का जन्मदिन है? अंदर आइए, चला के देखिए!'], label: ["Children's cycles", 'बच्चों की साइकिल'], from: (i) => [cx + (i % 2 ? 0.25 : -0.25), Math.max(big ? steps + 0.3 : -d + 0.34, kz - 0.35)], desk: [cx, 0.96, front - 0.2] });
};

export const cycles: Plan[] = [cycleLoft, cycleKids];
