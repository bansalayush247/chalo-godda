import { glow } from '../../models';
import { aside, sell } from '../deal';
import { chair, counter, rack, register, stool, type Fill, type Shop } from '../parts';
import { light, split } from '../plans';
import { BRIGHT, pick, STEEL, Stock, WOOD } from '../stock';
import { board, clamp, DARK, face, flank, HALF, ladder, other, part, solidAt, work, type Plan } from './goodsKit';

const COVERS = ['#c8362c', '#2d6aa8', '#3f8a52', '#e0a52c', '#8c3f86', '#1f8f95', '#d9652a', '#5a6f8a', '#b8577a', '#7a8f3a'] as const;
/** Bundles of new schoolbooks tied with string, piled against the wall under the pen; every fourth lies loose. */
function piles(q: Shop, s: Stock, x0: number, x1: number, top: number, D: number, low: number): void {
  if (x1 - x0 < 0.2) return;
  const n = Math.max(1, Math.round((x1 - x0) / 0.31));
  const [{ r }, W] = [q, (x1 - x0) / n];
  for (let i = 0; i < n; i++) {
    const [x, H] = [x0 + (i + 0.5) * W, top * (low + r() * (1 - low))];
    let y = 0;
    while (y < H - 0.16) {
      const [t, j, c] = [0.18 + r() * 0.13, (r() - 0.5) * 0.025, pick(r, COVERS)];
      if (r() < 0.22) for (let k = 0; k < 3; k++) s.box(W * 0.8, t / 3 - 0.006, D * 0.9, pick(r, COVERS), x + (r() - 0.5) * 0.03, y + ((k + 0.5) * t) / 3, D / 2, (r() - 0.5) * 0.1);
      else face(s.box(W * 0.86, t - 0.008, D * 0.92, c, x + j, y + t / 2, D / 2), W * 0.76, t * 0.4, D * 0.93, '#f3ecd8', x + j, y + t * 0.42, D / 2);
      y += t;
    }
    s.box(0.012, y, D * 0.95, '#c9b083', x, y / 2, D / 2);
  }
}
/** A school bag hung on a hook at height y. */
function satchel(s: Stock, x: number, y: number, c: string, c2: string): void {
  s.box(0.27, 0.34, 0.13, c, x, y - 0.24, 0.09).box(0.2, 0.13, 0.05, c2, x, y - 0.32, 0.17).box(0.27, 0.1, 0.145, c2, x, y - 0.1, 0.09).box(0.02, 0.1, 0.02, c, x - 0.05, y - 0.02, 0.06, 0, 0, -0.4).box(0.02, 0.1, 0.02, c, x + 0.05, y - 0.02, 0.06, 0, 0, 0.4).box(0.05, 0.03, 0.03, STEEL, x, y + 0.02, 0.04);
}

/** School books: bundles to the ceiling, a boy up the ladder, a table where sets are tied with string, the classes on a blackboard. */
const schoolBooks: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#cfe0e2', '#e8dcb4', '#d8e2c2']), dado: '', floor: 'cement', ceiling: '#f2efe4' });
  const [o, D, top] = [other(m), d > 3 ? 0.32 : 0.24, Math.min(h - 0.08, 3)];
  const W = clamp(w * 0.32, 0.86, 1.3);
  const bx = m * Math.min(0.2, w * 0.04);
  const t = q.back();
  piles(q, t, -w / 2 + 0.03, bx - W / 2 - 0.02, top, D, 0.86);
  piles(q, t, bx + W / 2 + 0.02, w / 2 - 0.03, top, D, 0.86);
  piles(q, t, bx - W / 2, bx + W / 2, 1.24, D, 0.9);
  const tall = board(q, 'classes', ['#1f3a30', '#f6f3e6', '#f0d04a'], ['किताबों के सेट', 'Book sets by class'], [['कक्षा 1 से 3', '₹310'], ['कक्षा 4 और 5', '₹460'], ['कक्षा 6', '₹620'], ['कक्षा 7', '₹680'], ['कक्षा 8', '₹740'], ['कक्षा 9', '₹890'], ['कक्षा 10', '₹950'], ['इंटर', 'पूछिए, ask']], W, [bx, 1.3 + W * 0.449, -d + 0.05]);
  q.back(bx).box(W + 0.08, tall + 0.08, 0.03, '#7a5233', 0, 1.3 + W * 0.449, 0.028);
  f.solid(-w / 2, -d, w / 2, -d + D);
  const lx = o * (w / 2 - Math.min(0.62, w * 0.17));
  const out = d > 3 ? 0.62 : 0.4;
  const on = ladder(q.back(), lx, Math.min(top - 0.1, 2.5), out, D + 0.04);
  f.solid(lx - 0.24, -d, lx + 0.24, -d + D + out);
  const boy = f.person({ x: lx, z: -d + on(0.84) + 0.17, y: 0.84, turn: 0, act: 'reach', look: { woman: false, wear: 'shirt', over: 'sweater', head: 'bare', scale: 0.9 } });
  boy.hold(new Stock().box(0.2, 0.08, 0.26, '#2d6aa8', 0, 0.04, 0).box(0.012, 0.084, 0.265, '#e8dcc0', 0, 0.04, 0).mesh(), 'left');
  const b = split(q, 0.54);
  const side = flank(q, D + 0.04, -d + D + 0.1);
  const deep = side.L > 0.8 ? D : 0;
  if (deep) { const p = q.side(m, side.mid); piles(q, p, -side.L / 2, side.L / 2, Math.min(top, 2.1), D, 0.5); solidAt(q, m, D, side.z0, -d); }
  const tw = clamp(w - 1 - deep, 1.1, 1.7);
  const tx = m * (w / 2 - deep - 0.06 - tw / 2);
  const T = b.D + 0.14;
  const tz = b.front - T / 2;
  s.at(tx, tz).box(tw, 0.05, T, '#a07c50', 0, 0.8, 0).box(tw - 0.1, 0.1, 0.03, WOOD[0], 0, 0.72, T / 2 - 0.05).box(tw - 0.14, 0.03, T - 0.1, WOOD[1], 0, 0.2, 0);
  for (const e of [-1, 1]) for (const g of [-1, 1]) s.box(0.07, 0.78, 0.07, WOOD[0], e * (tw / 2 - 0.06), 0.39, g * (T / 2 - 0.06));
  for (let i = 0; i < Math.floor((tw - 0.2) / 0.27); i++) s.box(0.22, 0.24 + (i % 3) * 0.07, T - 0.18, pick(r, COVERS), (i + 0.5 - Math.floor((tw - 0.2) / 0.27) / 2) * 0.27, 0.34 + (i % 3) * 0.035, 0).box(0.19, 0.1, T - 0.17, '#f3ecd8', (i + 0.5 - Math.floor((tw - 0.2) / 0.27) / 2) * 0.27, 0.34, 0);
  const kx = -m * tw * 0.08;
  for (let i = 0; i < 6; i++) s.box(0.2, 0.034, 0.26, COVERS[(i * 3) % 10], kx, 0.843 + i * 0.036, 0, (r() - 0.5) * 0.06).box(0.19, 0.022, 0.262, '#f3ecd8', kx, 0.843 + i * 0.036, 0);
  s.box(0.012, 0.222, 0.275, '#c9b083', kx, 0.934, 0).box(0.215, 0.222, 0.012, '#c9b083', kx, 0.934, 0).ball(0.065, '#d9c49a', kx + m * 0.26, 0.885, 0.08).rod(0.003, 0.24, '#c9b083', kx + m * 0.13, 0.9, 0.05, 4, 1, 0, HALF);
  s.rod(0.05, 0.62, '#b98d56', m * tw * 0.27, 0.876, -T * 0.27, 10, 1, 0, HALF).box(0.34, 0.006, 0.3, '#c39a63', m * tw * 0.27, 0.83, 0.05).box(0.02, 0.008, 0.16, STEEL, kx - m * 0.24, 0.832, 0.06, 0.5).box(0.02, 0.008, 0.16, STEEL, kx - m * 0.24, 0.834, 0.06, 0.1);
  register(s, -m * (tw / 2 - 0.2), 0.825, 0);
  f.solid(tx - tw / 2, tz - T / 2, tx + tw / 2, tz + T / 2);
  s.at(0, 0);
  const rail = flank(q, 0.34, -d + D + out + 0.2);
  if (rail.L > 0.6) {
    const [p, n] = [q.side(o, rail.mid), Math.max(2, Math.floor(rail.L / 0.36))];
    p.box(rail.L, 0.06, 0.03, WOOD[0], 0, 1.86, 0.02);
    for (let i = 0; i < n; i++) satchel(p, ((i + 0.5) / n - 0.5) * rail.L, 1.84, pick(r, ['#2d4a78', '#a8283a', '#1f6b5f', '#d9652a', '#6f2f6b']), pick(r, ['#f0d04a', '#e8e2d2', '#23262a', '#d14f7c']));
    rack(q, p, rail.L, 0.06, 1.1, 0.27, 3, '#8f6a42', (a, x, y, z, cw, ch, rr) => { const c = pick(rr, COVERS); const N = 2 + Math.floor(rr() * 3); for (let k = 0; k < N; k++) a.box(cw * 0.84, ch * 0.15, 0.2, k % 2 ? '#f3ecd8' : c, x, y + ch * 0.08 + k * ch * 0.16, z); }, 0.3);
    solidAt(q, o, 0.3, rail.z0, rail.z0 - rail.L);
  }
  s.at(0, 0);
  light(q, b.front + 0.2, 11);
  const home: [number, number, number] = [tx + kx, Math.max(tz - T / 2 - 0.32, -d + D + 0.2), Math.PI];
  const keeper = q.person(...home, { woman: false, wear: 'shirt', over: 'vest', head: 'bare', neck: 'none', face: 'glasses' });
  work(q, keeper, 'stir');
  const [cz, room] = [b.front + 0.42, d > 3.3 && tw > 1.4];
  if (room) {
    const [x, c] = [tx + m * 0.34, pick(r, ['#a8283a', '#2d4a78'])];
    f.person({ x: x + m * 0.12, z: cz, turn: 0, act: 'point', look: { woman: false, wear: 'shirt', over: 'jacket', head: 'bare', neck: 'muffler', face: 'moustache' } });
    const child = f.person({ x: x - m * 0.42, z: cz + 0.12, turn: -m * 0.3, look: { woman: false, wear: 'shirt', top: '#f0ece2', low: '#2b3560', over: 'none', head: 'bare', neck: 'none', face: 'clean', scale: 0.7 } });
    child.object.add(new Stock().box(0.26, 0.32, 0.13, c, 0, 0.82, 0.15).box(0.18, 0.12, 0.04, '#f0d04a', 0, 0.75, 0.225).mesh());
  }
  sell(q, { keeper, home, buyer: [tx - m * (room ? 0.5 : 0.1), b.front + 0.46], goods: ['copy', 'guide', 'novel', 'colour', 'pen', 'map', 'bagb'], way: 'mix', hello: ['Which class? The whole set, tied and ready.', 'कौन-सी कक्षा? पूरा सेट बाँध देता हूँ।'], label: ['Buy school books', 'स्कूल की किताबें'], from: (i) => [tx + ((i % 4) / 3 - 0.5) * (tw - 0.5), Math.min(home[1], -d + D + 0.24)], desk: [tx + kx - m * 0.42, 0.825, tz] });
};

const papers: Fill = (s, x, y, z0, w, h, r, i) => {
  const z = Math.max(z0, 0.125);
  if (i % 3 === 0) for (let k = 0; k < 3; k++) { const c = pick(r, ['#2d4a78', '#23262a', '#a8283a', '#3f7a52', '#d9a92f']); face(s.box(w * 0.25, h * 0.82, 0.24, c, x + (k - 1) * w * 0.29, y + h * 0.41, z), w * 0.12, h * 0.22, 0.246, '#f6f3ea', x + (k - 1) * w * 0.29, y + h * 0.56, z); }
  else { const n = 2 + Math.floor(r() * 2); for (let k = 0; k < n; k++) face(s.box(w * 0.78, h * 0.25, 0.24, '#f3f4f2', x, y + h * (0.13 + k * 0.265), z), w * 0.78, h * 0.1, 0.244, pick(r, ['#2d6aa8', '#c8362c', '#3f8a52']), x, y + h * (0.13 + k * 0.265), z); }
};
const pens: Fill = (s, x, y, z, w, h, r, i) => {
  if (i % 3 === 2) { for (let k = 0; k < 4; k++) s.box(w * 0.8, h * 0.09, 0.24, pick(r, BRIGHT), x, y + h * (0.06 + k * 0.1), z); return; }
  s.box(w * 0.8, h * 0.2, 0.2, i % 3 ? '#f4f1ea' : DARK, x, y + h * 0.1, z);
  for (let k = 0; k < 5; k++) s.box(w * 0.07, h * 0.06, 0.17, pick(r, ['#2d6aa8', '#c8362c', '#23262a', '#3f8a52', '#f0d04a']), x + (k - 2) * w * 0.14, y + h * 0.24, z);
};
/** A sheet of eight passport photos under the pen, standing at height y. */
function portraits(s: Stock, x: number, y: number, z: number, k: number, r: () => number): void {
  s.box(0.46 * k, 0.3 * k, 0.008, '#fbfaf6', x, y, z);
  const [bg, top] = [pick(r, ['#9cc4e8', '#f0efe9', '#d86a5a']), pick(r, ['#2f5f8f', '#a8283a', '#3f7d55', '#23262a'])];
  for (let i = 0; i < 8; i++) { const [a, b] = [x + ((i % 4) - 1.5) * 0.108 * k, y + (i < 4 ? 0.07 : -0.07) * k]; face(s, 0.092 * k, 0.118 * k, 0.01, bg, a, b, z); face(s, 0.034 * k, 0.044 * k, 0.012, '#96623f', a, b + 0.012 * k, z); face(s, 0.064 * k, 0.034 * k, 0.012, top, a, b - 0.04 * k, z); face(s, 0.036 * k, 0.014 * k, 0.0125, '#17120f', a, b + 0.036 * k, z); }
}

/** The copy shop: a humming photocopier, a clerk who fills in forms, pens in the glass, passport photos on the wall. */
const copyShop: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#eef1f2', '#f2efe4', '#e6eef2']), dado: pick(r, ['#2f62a8', '#2f8a7a', '#7a4a8a']), floor: 'tiles', ceiling: '#ffffff' });
  const [o, b] = [other(m), split(q, d > 4 ? 0.62 : 0.54)];
  const [cx, long] = [-m * 0.38, w - 0.8];
  counter(q, s.at(cx, b.z), long, b.D, 0.96, 'glass', '#d5dadd', pens);
  f.solid(-w / 2, b.front - b.D, w / 2, b.front);
  const [mx, mz] = [m * (w / 2 - 0.38), b.front - Math.max(0.29, b.D / 2)];
  s.at(mx, mz).box(0.68, 0.64, 0.58, '#e2e5e4', 0, 0.37, 0).box(0.68, 0.17, 0.58, '#3a4046', 0, 0.775, 0).box(0.7, 0.05, 0.6, '#c9cecd', 0, 0.885, 0).box(0.6, 0.04, 0.5, DARK, 0, 0.03, 0);
  for (let i = 0; i < 3; i++) s.box(0.6, 0.15, 0.02, i ? '#f4f6f5' : '#cfd4d3', 0, 0.17 + i * 0.18, 0.288).box(0.16, 0.025, 0.03, '#5f666a', 0, 0.2 + i * 0.18, 0.292);
  s.box(0.6, 0.045, 0.48, '#d5dad9', 0, 1.13, -0.17, 0, -0.95).box(0.54, 0.012, 0.42, '#f8f9f8', 0, 1.115, -0.148, 0, -0.95).box(0.66, 0.05, 0.12, '#e2e5e4', 0, 0.93, 0.25, 0, 0.3).box(0.2, 0.052, 0.07, '#23384a', 0.16, 0.932, 0.252, 0, 0.3);
  f.glow.box(0.5, 0.006, 0.36, '#4f8a6a', mx, 0.913, mz + 0.0).box(0.12, 0.004, 0.04, '#9ff0c8', mx + 0.16, 0.962, mz + 0.262);
  s.box(0.32, 0.025, 0.4, '#3a4046', -m * 0.48, 0.98, 0).box(0.03, 0.05, 0.4, '#3a4046', -m * 0.63, 1, 0);
  for (let i = 0; i < 4; i++) s.box(0.22, 0.004, 0.3, '#ffffff', -m * 0.49, 0.995 + i * 0.005, 0, (r() - 0.5) * 0.08);
  const beam = part(q, new Stock().box(0.05, 0.008, 0.36, '#eafff2', 0, 0, 0).box(0.14, 0.004, 0.36, '#8fe8b8', 0, 0, 0), mx, 0.922, mz, glow);
  const sheet = part(q, new Stock().box(0.21, 0.003, 0.29, '#ffffff', 0, 0, 0), mx, 1.02, mz);
  let time = r() * 2;
  f.tick((dt) => {
    time = (time + dt) % 2.4;
    beam.position.x = mx + (Math.abs(((time * 0.8333) % 2) - 1) * 2 - 1) * 0.21;
    sheet.position.set(mx - m * (0.26 + Math.min(1, time * 1.4) * 0.23), 1.05 - Math.min(1, time * 1.4) * 0.033, mz);
  });
  const shelf = clamp(h - 0.72, 1.72, 2.1);
  rack(q, q.back(), w - 0.06, 0.08, shelf, b.sd, 5, '#cfd5d8', papers, 0.36, '#e2e6e6');
  const bw = Math.min(1.24, w * 0.44);
  board(q, 'copies', ['#fffdf4', '#1f3f7a', '#c23c30'], ['फ़ोटोकॉपी और फ़ॉर्म', 'Copies and online forms'], [['फ़ोटोकॉपी', 'copy ₹2'], ['रंगीन प्रिंट', 'colour ₹10'], ['पासपोर्ट फ़ोटो 8', 'photos ₹60'], ['ऑनलाइन फ़ॉर्म', 'forms ₹30'], ['लैमिनेशन', 'laminate ₹20']], bw, [o * Math.min(w / 2 - bw / 2 - 0.05, w * 0.22), Math.min(h - 0.03 - bw * 0.315, shelf + 0.05 + bw * 0.315), -d + 0.06]);
  const desk = flank(q, 0.62, b.front + 0.6);
  const office = desk.L > 1.05 && w > 3.7;
  if (office) {
    const L = Math.min(1.4, desk.L);
    const z = desk.z0 - L / 2;
    const p = q.side(o, z);
    p.box(L, 0.04, 0.56, '#b98d5a', 0, 0.74, 0.29).box(0.04, 0.72, 0.52, '#8f6a42', -L / 2 + 0.03, 0.36, 0.29).box(0.04, 0.72, 0.52, '#8f6a42', L / 2 - 0.03, 0.36, 0.29).box(L - 0.1, 0.3, 0.02, '#8f6a42', 0, 0.55, 0.06);
    p.box(0.52, 0.33, 0.03, DARK, o * 0.12, 1.04, 0.14).box(0.06, 0.12, 0.05, DARK, o * 0.12, 0.82, 0.12).box(0.42, 0.02, 0.15, '#2f343a', o * 0.12, 0.77, 0.4).box(0.07, 0.025, 0.1, '#2f343a', o * -0.2, 0.775, 0.4).box(0.36, 0.2, 0.32, '#e6e8e6', -o * 0.42, 0.86, 0.24).box(0.24, 0.012, 0.3, '#ffffff', -o * 0.42, 0.97, 0.34, 0, 0.25);
    f.glow.box(0.006, 0.28, 0.47, '#eef6fb', o * (w / 2 - 0.158), 1.04, z + 0.12).box(0.004, 0.05, 0.47, '#2f62a8', o * (w / 2 - 0.162), 1.155, z + 0.12);
    for (let i = 0; i < 4; i++) f.glow.box(0.004, 0.018, 0.3 - (i % 2) * 0.1, i === 3 ? '#e08a2c' : '#8fa8bc', o * (w / 2 - 0.163), 1.09 - i * 0.05, z + 0.16 - (i % 2) * 0.05);
    solidAt(q, o, 0.58, z + L / 2, z - L / 2);
    const x = o * (w / 2 - 0.86);
    chair(s.at(0, 0), x, z + 0.12, -o * HALF, '#2a2e34');
    const clerk = f.person({ x, z: z + 0.12, turn: -o * HALF, pose: 'sit', seatY: 0.45, look: { woman: r() < 0.5, wear: 'shirt', over: 'sweater', head: 'bare', neck: 'none' } });
    work(q, clerk, 'count');
    stool(s, x + o * 0.06, z - L / 2 - 0.02, 0.45, '#c8362c');
    f.person({ x: x + o * 0.06, z: z - L / 2 - 0.02, turn: -o * (HALF + 0.6), pose: 'sit', seatY: 0.45, act: 'talk', look: { woman: false, over: 'shawl', head: 'cap' } });
    for (let i = 0; i < 3; i++) portraits(q.side(o, z), (i - 1) * 0.52, 1.72 + (i % 2) * 0.04, 0.012, 1, r);
  } else {
    s.at(o * (w / 2 - 0.36), b.z).box(0.44, 0.28, 0.025, DARK, 0, 1.2, -b.D * 0.1).box(0.05, 0.12, 0.05, DARK, 0, 1.02, -b.D * 0.14).box(0.36, 0.018, 0.13, '#2f343a', 0, 0.99, -b.D * 0.34);
    for (let i = 0; i < 2; i++) if (b.front < -1.24 - i) portraits(q.side(o, -1.42 - i * 0.55), 0, 1.62, 0.012, 1, r);
  }
  const booth = flank(q, 0.7, b.front + 0.62);
  const forms = (e: 1 | -1, z0: number, z1: number): void => {
    const [L, n] = [z0 - z1, Math.floor((z0 - z1) / 0.27)];
    if (n < 2) return;
    const p = q.side(e, (z0 + z1) / 2);
    p.box(L, 1.16, 0.015, '#cfd5d8', 0, 1.5, 0.01);
    for (let k = 0; k < 4; k++) { p.box(L, 0.05, 0.05, STEEL, 0, 0.96 + k * 0.28, 0.05); for (let i = 0; i < n; i++) if (r() > 0.08) p.box(0.21, 0.27, 0.012, pick(r, ['#fbfaf4', '#f6e3a8', '#cfe4f4', '#f8d0d8', '#d6efcf', '#fbfaf4']), ((i + 0.5) / n - 0.5) * L, 1.1 + k * 0.28, 0.045, 0, -0.12).box(0.15, 0.02, 0.014, pick(r, ['#1f3f7a', '#a8283a']), ((i + 0.5) / n - 0.5) * L, 1.18 + k * 0.28, 0.037, 0, -0.12).box(0.13, 0.08, 0.013, '#c9cfd2', ((i + 0.5) / n - 0.5) * L, 1.08 + k * 0.28, 0.049, 0, -0.12); }
  };
  if (booth.L > 0.95 && w > 3.7) {
    const p = q.side(m, booth.z0 - 0.6);
    p.box(1.16, 1.9, 0.02, '#7fb2e0', 0, 1.15, 0.03).rod(0.02, 1.26, STEEL, 0, 2.12, 0.05, 6, 1, 0, HALF).box(1.1, 0.02, 0.6, '#7fb2e0', 0, 0.012, 0.32);
    for (let i = 0; i < 6; i++) p.box(0.02, 1.9, 0.02, '#6a9fd0', (i - 2.5) * 0.2, 1.15, 0.045);
    stool(p, 0, 0.42, 0.5, '#e8e2d2');
    f.solid(m * (w / 2 - 0.24), booth.z0 - 0.42, m * (w / 2 - 0.62), booth.z0 - 0.78);
    forms(m, booth.z0 - 1.26, b.front + 0.02);
  } else forms(m, -0.62, b.front + 0.04);
  s.at(0, 0);
  light(q, b.front + 0.1, 13);
  const kx = m * (w / 2 - 1.2);
  const keeper = q.person(kx, b.kz, Math.PI, { woman: false, wear: 'shirt', over: 'jacket', head: 'bare', face: 'clean' });
  const { play } = f;
  f.use({ x: mx - m * 0.1, z: b.bz, r: 0.75, en: 'Copy a page, ₹2', hi: 'एक पन्ने की फ़ोटोकॉपी, ₹2', run: async () => {
    if (!play.pay(2)) return;
    await play.act(async (stage) => {
      aside(play, stage, Math.atan2(m * 0.1, b.bz - mz) - f.plan.ry, m);
      await stage.go('me', mx - m * 0.1, b.bz, 2);
      await stage.face('me', mx, mz);
      const page = new Stock().box(0.21, 0.003, 0.29, '#fffdf2', 0, 0.02, 0).box(0.15, 0.004, 0.012, '#5f666a', 0, 0.02, -0.08).box(0.15, 0.004, 0.012, '#5f666a', 0, 0.02, -0.03).mesh();
      play.me.human.act('give', 1.2);
      keeper.act('stir', 2.4);
      play.noise(420, 1.4, 0.05);
      time = 0;
      await stage.wait(1.5);
      play.tone([880, 1175], 0.12, 0.03, 'sine');
      play.me.human.hold(page);
      play.me.human.act('count', 1.2);
      await stage.wait(1.2);
      play.me.human.hold(null);
      page.geometry.dispose();
    });
    play.say('One copy, still warm.', 'लीजिए, कॉपी अभी गरम है।');
  } });
  sell(q, { keeper, home: [kx, b.kz, Math.PI], buyer: [kx - m * 0.1, b.bz], goods: ['pen', 'copy', 'photo', 'colour', 'paper', 'map', 'calendar'], way: 'fetch', hello: ['Copy, form or photo? Two minutes.', 'कॉपी, फ़ॉर्म या फ़ोटो? दो मिनट लगेंगे।'], label: ['Pens, files and photos', 'कलम, फ़ाइल और फ़ोटो'], from: (i) => [clamp(kx - m * (i % 4) * 0.42, -w / 2 + 0.4, w / 2 - 0.4), Math.min(b.kz, -d + b.sd + 0.3)], desk: [kx, 0.97, b.z] });
};

export const BOOKS: Plan[] = [schoolBooks, copyShop];
