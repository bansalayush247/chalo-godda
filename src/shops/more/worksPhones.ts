import { sell } from '../deal';
import { packs, rack, type Shop } from '../parts';
import { light } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { block, blockAt, boards, clamp, HALF, hoop, link, sag, shine, spin, type Board, type Plan } from './worksKit';

/** Recharge and money counter: a ticket window with a painted header, a clerk at his screen, a rope for the queue. */
const moneyWindow: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const tone = pick(r, ['#1f4f9a', '#a8302a', '#1f7a5a']);
  f.look({ wall: pick(r, ['#f0c85a', '#f0b088', '#b8dcc0']), dado: '', floor: 'mosaic', ceiling: '#fbf4e4' });
  const full = w < 3.2;
  const bw = full ? w - 0.04 : clamp(w * 0.5, 1.75, 2.5);
  const bx = full ? 0 : m * (w / 2 - bw / 2 - 0.02);
  const D = d > 2.8 ? 0.5 : 0.4;
  const front = -clamp(d * 0.46, 1.26, 2.2);
  const z = front - D / 2;
  const top = Math.min(h - 0.08, 2.52);
  s.at(bx, z).box(bw, 0.76, D - 0.06, tone, 0, 0.38, 0).box(bw, 0.05, D + 0.08, '#e8dcc0', 0, 0.785, 0).box(bw - 0.1, 0.05, 0.012, '#f7f2e2', 0, 0.6, D / 2 - 0.024).box(bw - 0.1, 0.05, 0.012, '#f0c030', 0, 0.5, D / 2 - 0.024);
  for (const x of [-bw / 2 + 0.04, -0.36, 0.36, bw / 2 - 0.04]) s.box(0.06, top - 0.8, 0.06, '#e6e8ea', x, 0.8 + (top - 0.8) / 2, D / 2 - 0.06);
  s.box(bw, 0.42, 0.14, tone, 0, top - 0.21, D / 2 - 0.06).box(bw, 0.03, 0.05, '#e6e8ea', 0, 1.42, D / 2 - 0.06);
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) if (bw / 2 - 0.5 > 0.25) s.box(0.012, 0.42, 0.008, '#ffffff', e * (0.36 + (bw / 2 - 0.4) * 0.45) + k * 0.05, 1.1 + k * 0.03, D / 2 - 0.06, 0, 0, -0.5);
  s.box(0.44, 0.3, 0.035, '#17181a', -m * 0.56, 1.03, -0.08, -m * 0.25).box(0.06, 0.12, 0.05, '#17181a', -m * 0.56, 0.86, -0.1).box(0.34, 0.015, 0.13, '#d8d4c8', -m * 0.2, 0.82, -0.12);
  s.box(0.1, 0.05, 0.13, '#23262a', m * 0.2, 0.835, D / 2 - 0.02).box(0.17, 0.12, 0.17, '#3a3f45', m * 0.5, 0.87, 0).box(0.09, 0.16, 0.004, '#fbfaf4', m * 0.5, 0.98, 0.05, 0, 0.35).box(0.26, 0.03, 0.12, '#8f9a86', -m * 0.05, 0.825, 0.1).box(0.24, 0.02, 0.1, '#e0a030', -m * 0.05, 0.845, 0.1);
  const g = new Stock().at(bx, z).box(0.055, 0.012, 0.07, '#ff4a3a', m * 0.2, 0.86, D / 2 - 0.02).box(0.1, 0.05, 0.01, '#7cff9a', m * 0.5, 0.9, 0.088).box(bw - 0.2, 0.02, 0.03, '#fff6d8', 0, top - 0.43, D / 2 - 0.06);
  shine(q, g);
  block(q, bx - bw / 2, front - D, bx + bw / 2, front);
  const words: Board[] = [{ w: bw - 0.1, h: 0.38, x: bx, y: top - 0.21, z: front + 0.018, bg: tone, fg: '#fff6d8', rows: [['पैसा भेजें · रिचार्ज', 0.5, 0.36, 0.5], ['Send money · Recharge', 0.5, 0.79, 0.26]] }];
  const kz = Math.max(-d + 0.36, front - D - 0.4);
  const back = q.back(bx);
  back.box(bw - 0.12, 1.5, 0.03, '#f4efe2', 0, 1.62, 0.02);
  const n = Math.floor((bw - 0.2) / 0.17);
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    const [x, y, c] = [(i + 0.5 - n / 2) * 0.17, 2.16 - k * 0.46, pick(r, BRIGHT)];
    if (k === 1) hoop(back, 0.062, 0.007, i % 3 ? '#23262a' : c, x, y, 0.07, { n: 8, seg: 0 });
    else if (r() > 0.07) back.box(0.09, 0.18, 0.02, c, x, y, 0.06, 0, 0, (r() - 0.5) * 0.3).box(0.035, 0.035, 0.022, '#23262a', x - 0.018, y + 0.05, 0.061);
    back.box(0.012, 0.03, 0.05, STEEL, x, y + 0.11, 0.05);
  }
  s.at(bx, kz).rod(0.03, 0.4, '#23262a', 0, 0.22, 0, 6).rod(0.24, 0.03, '#23262a', 0, 0.03, 0, 5).box(0.44, 0.07, 0.42, '#3a4a5a', 0, 0.42, 0).box(0.42, 0.5, 0.05, '#3a4a5a', 0, 0.78, -0.2);
  const o = -m as 1 | -1;
  if (!full) {
    const [cx, cz] = [o * (w / 2 - 0.5), -d + 0.52];
    const tree = new Stock().rod(0.018, 1.7, STEEL, 0, 0.85, 0, 6);
    for (let k = 0; k < 4; k++) for (let e = 0; e < 4; e++) { tree.at(0, 0, e * HALF).box(0.34, 0.012, 0.012, STEEL, 0, 0.62 + k * 0.34, 0.15); for (let i = 0; i < 3; i++) tree.box(0.085, 0.17, 0.016, BRIGHT[(i * 3 + k + e * 2) % 10], (i - 1) * 0.11, 0.52 + k * 0.34, 0.165 + (i % 2) * 0.012); }
    spin(q, tree, [cx, 0, cz], 'y', 0.45);
    s.at(0, 0).rod(0.24, 0.05, '#23262a', cx, 0.025, cz, 14);
    blockAt(q, cx, cz, 0.5, 0.5);
    const room = w - bw - 0.9;
    if (d > 3.4 && room > 0.5) words.push({ w: clamp(room + 0.35, 0.9, 1.25), h: 1.25, x: o * (w / 2 - clamp(room + 0.35, 0.9, 1.25) / 2 - 0.55), y: 1.78, z: -d + 0.035, px: 300, bg: '#fbf6e6', fg: '#1d2f5a', edge: tone, rows: [['सेवाएँ', 0.5, 0.14, 0.15, tone], ['पैसा निकालें', 0.5, 0.33, 0.125], ['बिजली बिल', 0.5, 0.49, 0.125], ['रेल टिकट', 0.5, 0.65, 0.125], ['फ़ोटोकॉपी', 0.5, 0.81, 0.125], ['Bills · Tickets · Copies', 0.5, 0.93, 0.06]] });
    const L = Math.min(1.65, d - 2.35);
    if (L > 0.9) {
      const t = q.side(o, -1.35 - L / 2);
      const c = Math.floor(L / 0.54);
      t.box(c * 0.55, 0.04, 0.06, STEEL, 0, 0.36, 0.3);
      for (let i = 0; i < c; i++) t.box(0.5, 0.03, 0.42, '#9aa4aa', (i + 0.5 - c / 2) * 0.55, 0.42, 0.32).box(0.5, 0.42, 0.03, '#9aa4aa', (i + 0.5 - c / 2) * 0.55, 0.68, 0.1, 0, 0.14);
      for (const e of [-1, 1]) t.box(0.05, 0.36, 0.4, '#5f666a', e * (c * 0.275 - 0.1), 0.18, 0.3);
      block(q, o * (w / 2), -1.35 - L, o * (w / 2 - 0.55), -1.35);
      const wait = f.person({ x: o * (w / 2 - 0.32), z: -1.35 - L / 2 - ((c - 1) / 2) * 0.55, turn: o * HALF, pose: 'sit', seatY: 0.43, act: 'count', look: { woman: r() < 0.5, over: 'shawl' } });
      wait.hold(new Stock().box(0.12, 0.015, 0.17, '#2d6aa8', 0, 0, 0).box(0.11, 0.017, 0.16, '#f6f0df', 0.01, 0, 0).mesh());
    }
  }
  const by = front + 0.47;
  if (front < -1.95 && bw > 1.6) for (const e of [-1, 1]) {
    const x = bx + e * 0.62;
    if (Math.abs(x) > w / 2 - 0.25) continue;
    s.at(0, 0);
    for (const pz of [front + 0.16, front + 0.77]) s.rod(0.14, 0.03, '#c9a24a', x, 0.015, pz, 12).rod(0.02, 0.9, '#c9a24a', x, 0.46, pz, 6).ball(0.035, '#c9a24a', x, 0.93, pz);
    sag(s, [x, 0.86, front + 0.16], [x, 0.86, front + 0.77], 0.14, 0.018, '#a8283a');
    blockAt(q, x, front + 0.46, 0.14, 0.78);
  }
  if (w > 4.3 && d > 3.6) f.person({ x: bx + m * 0.96, z: front + 0.36, turn: m * 0.15, act: 'write', look: { woman: false, wear: 'kurta', over: 'vest' } });
  boards(q, words);
  light(q, front + 0.35, 10);
  s.at(0, 0);
  const keeper = f.person({ x: bx, z: kz, turn: Math.PI, look: { woman: r() < 0.35, wear: 'shirt', over: 'sweater', head: 'bare', face: 'glasses' }, act: 'write' });
  sell(q, { keeper, home: [bx, kz, Math.PI], rest: 'sit', restY: 0.45, buyer: [bx, by], goods: ['cover', 'glass', 'ear', 'charger', 'power', 'phone1'], way: 'fetch', hello: ['Recharge, or something for the phone?', 'रिचार्ज करना है या कुछ सामान चाहिए?'], label: ['Recharge counter', 'रिचार्ज काउंटर'], from: (i) => [bx + ((i % 3) - 1) * Math.min(0.5, bw / 2 - 0.4), Math.min(kz, -d + 0.45)], desk: [bx, 0.82, z] });
};

const SHADES = [205, 285, 20, 150, 335, 48];
/** One phone on its stand, screen lit. */
function demo(s: Stock, g: Stock, x: number, y: number, z: number, ry: number, i: number): void {
  s.box(0.09, 0.02, 0.09, '#cfd6dc', x, y + 0.01, z, ry).box(0.03, 0.08, 0.03, '#cfd6dc', x, y + 0.05, z, ry).box(0.085, 0.17, 0.012, '#0f1116', x, y + 0.14, z, ry, -0.35);
  g.box(0.073, 0.15, 0.017, `hsl(${SHADES[i % 6]}, 75%, 62%)`, x, y + 0.14, z, ry, -0.35);
}
/** Phone showroom: a dark wall of glowing giant phones, demo tables, a sofa, light panels in the ceiling. */
const phoneShowroom: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const tone = pick(r, ['#e8542a', '#2a62d8', '#128a68', '#c8245a']);
  f.look({ wall: '#f6f8fa', dado: '', floor: 'marble', ceiling: '#ffffff', tint: '#d8e0ea' });
  const g = new Stock();
  const top = Math.min(h - 0.06, 2.8);
  const n = Math.max(2, Math.floor((w - 0.3) / 0.8));
  const step = (w - 0.24) / n;
  q.back().box(w - 0.04, top, 0.05, '#141a30', 0, top / 2, 0.03);
  g.at(0, -d);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * step;
    const c = SHADES[(i + (f.plan.seed % 6)) % 6];
    s.box(0.5, 1, 0.05, '#05060a', x, 1.5, 0.08);
    for (let k = 0; k < 6; k++) g.box(0.45, 0.158, 0.012, `hsl(${c + k * 9}, 78%, ${34 + k * 7}%)`, x, 1.105 + k * 0.158, 0.105);
    g.rod(0.12, 0.014, `hsl(${c + 60}, 90%, 78%)`, x + (i % 2 ? 0.07 : -0.06), 1.66 - (i % 3) * 0.09, 0.108, 14, 1, HALF).box(0.45, 0.018, 0.02, '#ffffff', x, 0.93, 0.07).box(0.12, 0.018, 0.014, '#ffffff', x, 1.08, 0.11);
  }
  boards(q, [
    { w: Math.min(w - 0.3, 3.4), h: 0.42, x: 0, y: top - 0.32, z: -d + 0.06, bg: '#141a30', fg: '#ffffff', rows: [['नए फ़ोन · आसान किस्त', 0.5, 0.36, 0.52], ['New phones · Easy instalments', 0.5, 0.8, 0.27, '#ffc85a']] },
    { w: w - 0.24, h: 0.24, x: 0, y: 0.77, z: -d + 0.06, bg: '#141a30', fg: '#ffd45a', rows: Array.from({ length: n }, (_, i): [string, number, number, number] => [`₹ ${['8,499', '11,999', '14,499', '6,999', '18,999', '9,799'][(i + f.plan.seed) % 6]}`, (i + 0.5) / n, 0.5, 0.66]) },
  ], true);
  const [nx, nz] = [Math.max(1, Math.round(w / 1.7)), Math.max(1, Math.round(d / 1.7))];
  g.at(0, 0);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) g.box(0.62, 0.02, 0.62, '#ffffff', ((i + 0.5) / nx - 0.5) * w, h - 0.015, -((k + 0.5) / nz) * d);
  f.lamp(0, h - 0.4, -d * 0.35, 12);
  f.lamp(0, h - 0.5, -d + 0.9, 7);
  s.at(0, 0);
  const long = w >= 3.1 && d >= 3;
  const look = { woman: false, wear: 'shirt', over: 'vest', head: 'bare', face: 'clean', top: '#f4f6f8', accent: tone, low: '#23262a' } as const;
  const shelf = (e: 1 | -1, z0: number, L: number): void => {
    const t = q.side(e, z0 - L / 2);
    t.box(L, 0.05, 0.34, '#ffffff', 0, 0.93, 0.17).box(L, 0.86, 0.04, '#e4e9ee', 0, 0.47, 0.3).box(L, 0.86, 0.26, '#dfe5ea', 0, 0.45, 0.14).box(L, 0.95, 0.03, tone, 0, 1.72, 0.02);
    g.at((e * w) / 2, z0 - L / 2, e < 0 ? HALF : -HALF).box(L, 0.025, 0.05, '#ffffff', 0, 2.22, 0.03).box(L, 0.012, 0.012, '#dff0ff', 0, 0.9, 0.335);
    for (let i = 0; i < Math.floor(L / 0.27); i++) demo(t, g, (i + 0.5 - Math.floor(L / 0.27) / 2) * 0.27, 0.955, 0.2, 0, i);
    for (let i = 0; i < Math.floor(L / 0.62); i++) { const x = (i + 0.5 - Math.floor(L / 0.62) / 2) * 0.62; t.box(0.3, 0.62, 0.02, '#ffffff', x, 1.72, 0.04).box(0.2, 0.42, 0.014, '#14161c', x, 1.74, 0.05); g.box(0.175, 0.38, 0.01, `hsl(${SHADES[(i + 2) % 6]}, 75%, 58%)`, x, 1.74, 0.056); }
    block(q, e * (w / 2), z0 - L, e * (w / 2 - 0.36), z0);
  };
  const legs = (x: number, z: number, a: number, b: number): void => { s.at(0, 0).box(a, 0.06, b, '#ffffff', x, 0.9, z).box(a - 0.02, 0.02, b - 0.02, tone, x, 0.86, z); for (const i of [-1, 1]) for (const k of [-1, 1]) s.box(0.05, 0.86, 0.05, '#c9a878', x + i * (a / 2 - 0.08), 0.43, z + k * (b / 2 - 0.08)); blockAt(q, x, z, a, b); };
  const goods = ['phone2', 'phone1', 'ear', 'power', 'charger', 'cover', 'glass'];
  const talk: { goods: string[]; way: 'unbox'; hello: [string, string]; label: [string, string] } = { goods, way: 'unbox', hello: ['Try it in your own hand!', 'हाथ में लेकर देखिए! कौन-सा पसंद है?'], label: ['Try the phones', 'फ़ोन देखिए'] };
  if (long) {
    const [z0, z1] = [-1.35, -(d - 0.95)];
    const [tx, tz, L] = [m * (w / 2 - 1.5), (z0 + z1) / 2, z0 - z1];
    legs(tx, tz, 0.6, L);
    const c = Math.max(1, Math.floor(L / 0.32));
    for (let i = 0; i < c; i++) for (const e of [-1, 1]) if (Math.abs(i - (c - 1) / 2) > 0.6 || c < 3) demo(s, g, tx + e * 0.17, 0.93, tz + (i + 0.5 - c / 2) * 0.32, e * HALF, i + (e > 0 ? 2 : 0));
    shelf(m, -0.7, d - 1.5);
    if (w > 3.9 && d > 3.5) {
      const t = q.side(-m as 1 | -1, -2.05);
      t.box(1.5, 0.24, 0.68, tone, 0, 0.3, 0.42).box(1.5, 0.5, 0.18, tone, 0, 0.62, 0.12).box(1.5, 0.1, 0.5, '#3a3f4a', 0, 0.05, 0.42);
      for (const e of [-1, 1]) t.box(0.16, 0.5, 0.7, tone, e * 0.72, 0.4, 0.42).box(0.32, 0.3, 0.1, '#f4f1ea', e * 0.42, 0.6, 0.26, 0, -0.25);
      block(q, -m * (w / 2), -2.85, -m * (w / 2 - 0.8), -1.25);
      const guest = f.person({ x: -m * (w / 2 - 0.42), z: -2.05 - m * 0.05, turn: -m * HALF, pose: 'sit', seatY: 0.42, act: 'count', look: { woman: true, wear: 'salwar', over: 'sweater', head: 'bare' } });
      guest.hold(new Stock().box(0.08, 0.16, 0.012, '#17181a', 0, 0.05, 0).box(0.07, 0.14, 0.014, '#9fd0ea', 0, 0.05, 0).mesh());
      const [lx, lz] = [-m * (w / 2 - 0.45), -d + 0.55];
      s.at(0, 0);
      for (let i = 0; i < 3; i++) link(s, [lx, 0.75, lz], [lx + Math.cos(i * 2.1 + 0.5) * 0.26, 0.01, lz + Math.sin(i * 2.1 + 0.5) * 0.26], 0.012, '#23262a');
      link(s, [lx, 0.7, lz], [lx, 1.32, lz], 0.014, '#23262a');
      s.box(0.09, 0.18, 0.012, '#17181a', lx, 1.55, lz);
      hoop(g.at(0, 0), 0.2, 0.022, '#fffaf0', lx, 1.55, lz, { n: 16, seg: 4, ry: m * 0.5 });
      blockAt(q, lx, lz, 0.4, 0.4);
    }
    const [kx, turn] = [m * (w / 2 - 0.78), m * HALF];
    if (w > 4.4) f.person({ x: tx - m * 0.72, z: z1 + 0.4, turn: -m * HALF, act: 'point', look: { woman: r() < 0.5, over: 'jacket' } });
    shine(q, g);
    const keeper = q.person(kx, tz, turn, look);
    sell(q, { ...talk, keeper, home: [kx, tz, turn], buyer: [tx - m * 0.72, tz], from: (i) => [kx, clamp(tz + ((i % 3) - 1) * 0.6, z1, z0)], desk: [tx, 0.94, tz] });
    return;
  }
  const z = -clamp(d * 0.45, 1.52, 2.6);
  const tw = w - 0.75;
  const tx = m * (w / 2 - tw / 2 - 0.03);
  legs(tx, z, tw, 0.46);
  const c = Math.floor(tw / 0.3);
  for (let i = 0; i < c; i++) if (Math.abs(i - (c - 1) / 2) > 0.6) demo(s, g, tx + (i + 0.5 - c / 2) * 0.3, 0.93, z + 0.06, 0, i);
  if (-z - 1.3 > 0.8) shelf(-m as 1 | -1, -0.6, -z - 1.3);
  else for (const e of [-1, 1] as const) {
    q.side(e, -0.98).box(0.72, 1.2, 0.03, tone, 0, 1.62, 0.016).box(0.4, 0.82, 0.03, '#0b0c10', 0, 1.62, 0.03);
    g.at((e * w) / 2, -0.98, -e * HALF);
    for (let k = 0; k < 5; k++) g.box(0.35, 0.146, 0.01, `hsl(${SHADES[(e + 2) % 6] + k * 10}, 78%, ${40 + k * 7}%)`, 0, 1.328 + k * 0.146, 0.047);
    g.box(0.6, 0.02, 0.03, '#ffffff', 0, 2.25, 0.03);
  }
  if (d + z > 2) rack(q, q.side(m, (z - 0.8 - d) / 2), d + z - 0.9, 0.9, 2.2, 0.26, 4, '#e4e9ee', packs, 0.26);
  shine(q, g);
  const kz = Math.max(-d + 0.36, z - 0.62);
  const keeper = q.person(tx, kz, Math.PI, look);
  sell(q, { ...talk, keeper, home: [tx, kz, Math.PI], buyer: [tx, z + 0.7], from: (i) => [tx + ((i % 3) - 1) * 0.5, Math.min(kz, -d + 0.45)], desk: [tx, 0.94, z] });
};

export const phones: Plan[] = [moneyWindow, phoneShowroom];
