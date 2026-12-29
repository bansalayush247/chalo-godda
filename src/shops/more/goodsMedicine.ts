import { glow } from '../../models';
import { measures } from '../../street/props';
import { sell } from '../deal';
import { bench, calendar, chair, cooler, counter, rack, register, sack, scales, stool, type Fill, type Shop } from '../parts';
import { lane, split } from '../plans';
import { pick, STEEL, Stock } from '../stock';
import { board, BRASS, clamp, crates, face, flank, HALF, other, part, pendant, shell, sitter, solidAt, work, type Plan } from './goodsKit';

const WALNUT = ['#5a3a26', '#65432c', '#523522', '#6e4a30'] as const;
/** Small drawers with paper labels and brass knobs over a row of cupboards, against the wall under the pen. */
function drawers(q: Shop, s: Stock, W: number, D: number): void {
  if (W < 0.4) return;
  const [y0, y1] = [0.72, 1.86];
  const [n, doors] = [Math.max(2, Math.round(W / 0.26)), Math.max(1, Math.round(W / 0.6))];
  const [cw, ch, dw] = [W / n, (y1 - y0) / 7, W / doors];
  s.box(W, y0, D + 0.04, '#3f2a1c', 0, y0 / 2, D / 2 + 0.02).box(W, y1 - y0, D, '#2a1b12', 0, (y0 + y1) / 2, D / 2).box(W, 0.05, D + 0.06, '#6e4a30', 0, y1 + 0.02, D / 2 + 0.03);
  for (let i = 0; i < doors; i++) { const x = (i + 0.5) * dw - W / 2; s.box(dw * 0.92, y0 - 0.14, 0.02, WALNUT[i % 4], x, y0 / 2 + 0.03, D + 0.045).box(0.02, 0.1, 0.03, BRASS, x + (i % 2 ? -0.38 : 0.38) * dw, y0 / 2 + 0.1, D + 0.06); }
  for (let k = 0; k < 7; k++) for (let i = 0; i < n; i++) {
    const [x, y, out] = [(i + 0.5) * cw - W / 2, y0 + (k + 0.5) * ch, q.d > 3 && q.r() < 0.04 ? 0.13 : 0.02];
    shell(s, cw * 0.9, ch * 0.86, out, pick(q.r, WALNUT), x, y, D + out / 2);
    face(s, cw * 0.56, ch * 0.3, 0.006, '#f0e4c6', x, y + ch * 0.17, D + out);
    shell(s, 0.03, 0.022, 0.026, BRASS, x, y - ch * 0.2, D + out + 0.01);
  }
}
/** Brown bottles and porcelain pots of the old kind. */
const amber: Fill = (s, x, y, z, w, h, r) => {
  const [R, H, c] = [w * 0.35, h * (0.52 + r() * 0.14), pick(r, ['#7a4416', '#8a5420', '#2f4f72', '#6a3a14', '#d9d2bc'])];
  s.afar(() => s.rod(R, H, c, x, y + H / 2, z, 6, 1));
  const name = pick(r, ['syrup0', 'jar3', 'syrup1', 'bottle0', 'jar5', 'syrup0', 'tin1', 'jar1']);
  const [mw, mh] = measures(name);
  const n = name.startsWith('jar') ? 1 : 2;
  const k = Math.min((w * 0.94) / n / mw, (h * 0.88) / mh);
  for (let i = 0; i < n; i++) s.model(name, x + ((i + 0.5) / n - 0.5) * w * 0.94, y, z, i * 0.1, '#5a3a22', k);
};

/** The old chemist: a dark wall of labelled drawers, brown jars above, patients on a bench under the clock. */
const oldChemist: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#d8c79c', '#cdd0ac', '#d9bf9c']), dado: pick(r, ['#5f7358', '#7a4a3a']), floor: 'red', ceiling: '#e9dfc8' });
  const [l, bar] = [lane(q), split(q, 0.5)];
  const [o, sd] = [other(m), d > 3 ? 0.26 : 0.2];
  const cold = l && w > 3.5 ? 0.68 : 0;
  const jars = clamp(h - 0.14, 2.2, 2.75);
  const dress = (t: Stock, W: number, D: number, rows: number): void => { const y = rows > 1 ? jars : Math.min(jars, 2.32); drawers(q, t, W, D); rack(q, t, W, 1.92, y, D, rows, '#4a3020', amber, 0.25, '#3a2618'); t.box(W + 0.02, 0.07, D + 0.07, '#6e4a30', 0, y + 0.02, D / 2 + 0.03); };
  dress(q.back((m * cold) / 2), w - 0.06 - cold, sd, jars > 2.5 ? 2 : 1);
  f.solid(-w / 2, -d, w / 2, -d + sd + 0.05);
  const L = l ? l.L : clamp(w - 1, 1.15, 3);
  const [cx, cz, D] = l ? [l.x, l.mid, l.D] : [m * (w / 2 - L / 2), bar.z, bar.D];
  if (l) {
    const long = d - sd - 1.34;
    dress(q.side(m, -1.3 - long / 2), long, 0.2, 1);
    f.solid(l.edge, l.z0, (m * w) / 2, l.z1);
    solidAt(q, m, 0.26, -1.3, -d);
  } else f.solid((m * w) / 2, -d, m * (w / 2 - L), bar.front);
  counter(q, s.at(cx, cz, l ? -m * HALF : 0), L, D, 1, 'wood', '#4a3020');
  const near = l ? m * (L / 2 - 0.24) : -m * (L / 2 - 0.2);
  s.rod(0.016, L - 0.1, BRASS, 0, 0.17, D / 2 + 0.06, 6, 1, 0, HALF).box(L, 0.025, 0.02, BRASS, 0, 0.985, D / 2 + 0.03);
  s.rod(0.06, 0.015, '#3a2618', near, 1.008, 0.05, 12).ball(0.046, BRASS, near, 1.02, 0.05, 1.1).rod(0.008, 0.03, BRASS, near, 1.075, 0.05, 6);
  scales(s, -near * 0.62, 1, -0.06);
  s.fit('mortar', -near * 0.18, 1, -0.08, 0, 0.24, 0, 0.6, '#f0ece2');
  if (L > 1.6) for (let i = 0; i < 5; i++) s.box(0.09, 0.02, 0.13, i % 2 ? '#f0e4c6' : '#d8c8a0', near * 0.3, 1.012 + i * 0.018, 0.04, i * 0.3);
  const hz = l ? clamp(l.mid, -2.5, -2.05) : bar.kz;
  if (l) register(s.at(0, 0), l.x, 1, hz + 0.45, 1.4);
  if (cold) {
    const [t, x] = [q.back(o * (w / 2 - 0.35)), o * (w / 2 - 0.35)];
    cooler(t, 0, 0.32, 0.62, '#e6e0c8', 1, ['syrup1', 'syrup0', 'pills1', 'syrup1']);
    f.lamp(x, 1.2, -d + 0.9, 2);
    f.solid(o * w / 2, -d, o * (w / 2 - 0.66), -d + 0.58);
  }
  const { z0, L: free } = flank(q, 0.36, -d + (cold ? 0.62 : sd + 0.06));
  if (free > 0.62) {
    const long = Math.min(free - 0.04, 2);
    const z = z0 - long / 2 - (free - long) * 0.35;
    bench(s.at(0, 0), o * (w / 2 - 0.2), z, long, HALF, '#6e4a30');
    solidAt(q, o, 0.36, z + long / 2, z - long / 2);
    sitter(q, o, z - (long > 1.2 ? 0.32 : 0), { woman: false, wear: 'dhoti', over: 'shawl', head: 'monkey', neck: 'none', face: 'moustache' });
    if (long > 1.2) sitter(q, o, z + 0.36, { woman: true, wear: 'saree', over: 'shawl', head: 'pallu' }, 'talk');
    const t = q.side(o, z);
    t.box(0.34, 0.9, 0.13, '#4a2f1d', 0, 1.88, 0.07).box(0.26, 0.42, 0.135, '#1f140d', 0, 1.68, 0.072).rod(0.13, 0.02, '#f6efdb', 0, 2.1, 0.14, 16, 1, HALF).box(0.012, 0.08, 0.01, '#222222', 0, 2.13, 0.155).box(0.07, 0.012, 0.01, '#222222', 0.03, 2.1, 0.155).box(0.4, 0.05, 0.16, '#6e4a30', 0, 2.35, 0.08);
    const swing = part(q, new Stock().box(0.012, 0.24, 0.006, BRASS, 0, -0.12, 0).rod(0.042, 0.012, BRASS, 0, -0.26, 0, 12, 1, HALF), o * (w / 2 - 0.15), 1.87, z);
    swing.rotation.y = -o * HALF;
    let time = r() * 6;
    f.tick((dt) => { time += dt; swing.rotation.z = Math.sin(time * 3.6) * 0.16; });
    if (long > 1.5) for (const e of [-1, 1]) t.box(0.42, 0.34, 0.02, '#3a2618', e * 0.62, 1.8, 0.012).box(0.35, 0.27, 0.024, '#f3ead0', e * 0.62, 1.8, 0.012).box(0.22, 0.02, 0.028, '#8c1d18', e * 0.62, 1.87, 0.012).box(0.26, 0.012, 0.028, '#6b655b', e * 0.62, 1.8, 0.012).box(0.26, 0.012, 0.028, '#6b655b', e * 0.62, 1.76, 0.012);
  }
  s.at(0, 0);
  pendant(q, l ? l.edge - m * 0.25 : cx, Math.min(h - 0.4, 2.35), l ? hz + 0.1 : bar.front + 0.15, '#2f5f4a', 11);
  if (l) pendant(q, 0, Math.min(h - 0.4, 2.35), -d + 1.1, '#2f5f4a', 8);
  const keeper = q.person(l ? l.kx : cx, hz, l ? m * HALF : Math.PI, { woman: false, wear: 'kurta', over: 'vest', head: 'bare', neck: 'none', face: 'glasses', hair: '#c9c4ba' });
  const at = l ? l.x : cx;
  const bell: [number, number] = l ? [l.edge - m * 0.42, l.mid + L / 2 - 0.24] : [cx - m * (L / 2 - 0.2), bar.bz];
  f.use({ x: bell[0], z: bell[1], r: 0.7, en: 'Ring the brass bell', hi: 'पीतल की घंटी बजाइए', run: () => { f.play.tone([2090, 4180, 6270], 1.1, 0.03, 'sine'); f.play.me.human.act('give', 0.6); keeper.act('wave', 1.3); f.play.say('"Coming, coming! No need to wake the whole bazaar."', '“आ रहा हूँ भाई, पूरा बाज़ार मत जगाइए।”'); } });
  sell(q, { keeper, home: [l ? l.kx : cx, hz, l ? m * HALF : Math.PI], buyer: l ? [l.bx, hz] : [cx, bar.bz], goods: ['syrup', 'balm', 'tablet', 'chyawan', 'bandage', 'ors', 'soap'], way: 'fetch', hello: ['Third row, fourth drawer. What is the trouble?', 'तीसरी क़तार, चौथी दराज़। क्या तकलीफ़ है?'], label: ['Ask the old chemist', 'पुराने दवाख़ाने से दवा'], from: (i) => (l ? [l.kx - m * 0.05 * (i % 3), -d + sd + 0.42] : [cx + ((i % 4) / 3 - 0.5) * (L - 0.9), Math.min(bar.kz, -d + sd + 0.3)]), desk: [at, 1.01, l ? hz : bar.z] });
};

/** Six narrow steps along the wall under the pen, full of bottles as small as a thumb. */
function steps(q: Shop, s: Stock, W: number, y0: number, D: number): void {
  const n = Math.floor(W / 0.092);
  for (let k = 0; k < 6; k++) {
    const [deep, y] = [D * (1 - k / 6), y0 + k * 0.15];
    s.box(W, 0.15, deep, k % 2 ? '#8a6238' : '#7a5530', 0, y + 0.075, deep / 2);
    for (let i = 0; i < n; i++) if (q.r() > 0.06) { const [x, z, brown] = [((i + 0.5) / n - 0.5) * W, deep - D / 12, q.r() < 0.35]; s.afar(() => shell(s, 0.046, 0.078, 0.044, brown ? '#a8622a' : '#dfe9e2', x, y + 0.189, z)).model(brown ? 'syrup0' : 'syrup1', x, y + 0.15, z, i, '', brown ? 0.8 : 0.74); }
  }
}
const porcelain: Fill = (s, x, y, z, w, h, _r, i) => {
  const [R, H] = [Math.min(w * 0.42, 0.14), h * 0.62];
  if (i % 3 === 1) { s.afar(() => s.rod(R, H, '#c9b48a', x, y + H / 2, z, 8)).fit(`bigjar${i % 2 ? 0 : 2}`, x, y, z, 0, h * 0.9, 0, i, '#7a4a2c'); return; }
  s.rod(R, H * 0.8, '#f1efe8', x, y + H * 0.4, z, 18, 0.98).rod(R * 0.98, H * 0.2, '#f1efe8', x, y + H * 0.9, z, 18, 0.62).rod(R * 0.66, H * 0.12, '#2f5f9a', x, y + H * 1.05, z, 18).rod(R * 0.16, H * 0.07, '#f1efe8', x, y + H * 1.14, z, 8);
  for (let k = -2.5; k < 3; k++) { const a = (k * Math.PI) / 4; face(s, R * 0.76, H * 0.06, 0, '#2f5f9a', x + Math.sin(a) * R * 0.935, y + H * 0.66, z + Math.cos(a) * R * 0.935, a); face(s, R * 0.76, H * 0.03, 0, '#2f5f9a', x + Math.sin(a) * R * 0.935, y + H * 0.2, z + Math.cos(a) * R * 0.935, a); }
};

/** Homeopathy and ayurveda: the vaidya on his low stage, bottles in steps behind him, roots in sacks, herbs overhead. */
const vaidya: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#c4d09e', '#d9ca90', '#bccfb6']), dado: pick(r, ['#5f7a3f', '#7a5a2f']), floor: 'mud', ceiling: '#e8e2cc' });
  const [o, deep, half] = [other(m), clamp(d - 1.32, 0.85, 1.7), w > 3.5];
  const z0 = -d + deep;
  const W = half ? clamp(w * 0.52, 2, 2.7) : w - 0.06;
  const cx = half ? m * (w / 2 - W / 2 - 0.03) : 0;
  s.at(cx, z0 - deep / 2).box(W, 0.23, deep, '#7a5a38', 0, 0.115, 0).box(W - 0.08, 0.05, deep - 0.06, '#efe6cf', 0, 0.255, 0.01);
  for (let i = 0; i < Math.floor(W / 0.4); i++) s.box(0.34, 0.15, 0.02, i % 2 ? '#8f6a42' : '#6a4c2e', (i + 0.5 - Math.floor(W / 0.4) / 2) * 0.4, 0.115, deep / 2 + 0.005);
  f.solid(cx - W / 2, -d, cx + W / 2, z0);
  const t = q.back(cx);
  steps(q, t, W - 0.06, 1.24, 0.34);
  if (deep > 1.2) rack(q, t, W - 0.06, 0.3, 1.22, 0.32, 2, '#6a4c2e', porcelain, 0.32, '#a5855a');
  if (h > 2.75) rack(q, t, W - 0.06, 2.16, 2.62, 0.24, 1, '#6a4c2e', porcelain, 0.3);
  const [kx, kz] = [half ? cx : -m * Math.min(0.32, W * 0.13), Math.max(z0 - 0.68, -d + 0.47)];
  s.at(kx, z0 - 0.18).box(0.78, 0.03, 0.3, '#8f4f2c', 0, 0.58, 0, 0, 0.06).box(0.03, 0.29, 0.28, '#6e3c22', -0.36, 0.42, 0).box(0.03, 0.29, 0.28, '#6e3c22', 0.36, 0.42, 0);
  s.box(0.2, 0.05, 0.11, '#2c2e30', -m * 0.26, 0.62, 0).box(0.14, 0.02, 0.06, '#c9b48a', -m * 0.26, 0.645, 0).rod(0.012, 0.14, '#3f4446', -m * 0.24, 0.68, 0.01, 6, 1, 0, 0.7);
  for (let i = 0; i < 4; i++) s.model(i % 2 ? 'syrup0' : 'syrup1', m * (0.14 + i * 0.06), 0.595, 0.03, i, '', 0.75);
  s.fit('ledger', m * 0.02, 0.6, 0.06, 0.26, 0, 0, Math.PI);
  if (deep > 1.2) s.fit('roll', m * 0.56, 0.28, kz - z0 + 0.1, 0.62, 0.24, 0.24, HALF, '#a8402c');
  s.at(0, 0);
  const pole = Math.min(h - 0.12, 2.85);
  s.rod(0.022, W, '#b89a5a', cx, pole, z0 - 0.05, 6, 1, 0, HALF);
  const n = Math.floor(W / 0.21);
  for (let i = 0; i < n; i++) {
    const [x, L, c, y] = [cx + ((i + 0.5) / n - 0.5) * W, 0.24 + r() * 0.14, pick(r, ['#6f7f3a', '#8a8a4a', '#9a6a3a', '#5f7a4a', '#a8903f']), pole - 0.05];
    for (const e of [-2, -1, 0, 1, 2]) s.box(0.034, L, 0.02, c, x + e * L * 0.09, y - L * 0.52, z0 - 0.05 + (e % 2) * 0.02, 0, 0, e * 0.19);
    s.box(0.03, 0.05, 0.05, '#e8dcc0', x, y - 0.03, z0 - 0.05);
  }
  if (half) {
    const [side, x] = [w - W - 0.12, o * (w / 2 - (w - W) / 2)];
    rack(q, q.back(x), side, 0.32, Math.min(h - 0.3, 2.3), 0.32, 4, '#6a4c2e', porcelain, 0.34, '#a5855a');
    f.solid(x - side / 2, -d, x + side / 2, -d + 0.34);
    s.at(0, 0);
    if (d > 3.2) {
      const mz = -d + 1.42;
      s.at(x, mz).afar(() => s.rod(0.2, 0.42, '#4a4f52', 0, 0.21, 0, 12, 1.12)).fit('mortar', 0, 0, 0, 0, 0.72, 0, 0.4, '#6a6f70');
      s.at(0, 0);
      f.solid(x - 0.24, mz - 0.24, x + 0.24, mz + 0.24);
      const boy = f.person({ x, z: mz - 0.52, turn: Math.PI, pose: 'squat', look: { woman: false, wear: 'dhoti', over: 'sweater', head: 'gamcha', neck: 'none' }, act: 'hammer' });
      const pestle = new Stock().rod(0.026, 0.62, '#8f6a42', 0, -0.05, 0, 8).mesh();
      boy.hold(pestle);
    }
  }
  const left = flank(q, 0.52, z0 + 0.08);
  const jute = Math.min(5, Math.floor(left.L / 0.5));
  for (let i = 0; i < jute; i++) sack(s, o * (w / 2 - 0.27), left.z0 - 0.26 - i * 0.5, 0.21, 0.34 + (i % 2) * 0.08, ['#8a5a2e', '#b89a4a', '#5a3a22', '#7a8a3a', '#c9763a'][i], '#c2a878');
  if (jute > 0) solidAt(q, o, 0.5, left.z0, left.z0 - jute * 0.5);
  const name: [string, string, string] = ['#f3ead0', '#2f5a2a', '#a8402c'];
  if (left.L > 1) board(q, 'vaidya', name, ['आयुर्वेद और होमियोपैथी', 'Ayurveda and homeopathy'], [['नाड़ी देखी जाती है', 'pulse reading'], ['जड़ी-बूटी, चूर्ण', 'herbs, powders'], ['मीठी गोली', 'sweet pills'], ['रविवार बंद नहीं', 'open on Sunday']], 1.1, [o * (w / 2 - 0.02), 1.72, left.z0 - Math.min(left.L / 2, 1)], -o * HALF);
  const right = flank(q, 0.36, z0 + 0.12);
  if (right.L > 0.8) {
    const long = Math.min(right.L - 0.1, 1.5);
    bench(s, m * (w / 2 - 0.2), right.z0 - long / 2, long, HALF, '#8f6a42');
    solidAt(q, m, 0.36, right.z0, right.z0 - long);
    if (!half || d <= 3.2) sitter(q, m, right.z0 - long * 0.4, { woman: true, wear: 'saree', over: 'shawl', head: 'pallu', hair: '#c9c4ba' });
    calendar(q.side(m, right.z0 - long / 2), 0, 1.7, 0.012, r);
  }
  s.at(0, 0);
  if (z0 < -1.7) { const [x, z] = [kx + m * 0.62, z0 + 0.32]; stool(s, x, z, 0.45); f.solid(x - 0.17, z - 0.17, x + 0.17, z + 0.17); f.person({ x, z: z + 0.02, turn: 0, pose: 'sit', seatY: 0.45, act: 'give', look: { woman: false, wear: 'shirt', over: 'shawl', head: 'gamcha', neck: 'none' } }); }
  pendant(q, kx + m * 0.1, Math.min(h - 0.45, 2.3), z0 + 0.3, '#c98a2c', 10);
  f.lamp(-kx * 0.6, h - 0.5, -d * 0.45, 6);
  const keeper = q.person(kx, kz, Math.PI, { woman: false, wear: 'kurta', top: '#f0e6cc', low: '#f0e6cc', over: 'shawl', accent: '#a8602c', head: 'bare', face: 'beard', hair: '#d8d4ca' }, 0.27);
  work(q, keeper, 'stir');
  sell(q, { keeper, home: [kx, kz, Math.PI], rest: 'floor', buyer: [o * Math.min(o * (kx - m * 0.25), w / 2 - 0.86), z0 + 0.46], goods: ['chyawan', 'balm', 'syrup', 'tablet', 'ors', 'tea', 'agar', 'gur'], way: 'mix', hello: ['Show me your tongue. How is your sleep?', 'ज़रा जीभ दिखाइए। नींद ठीक आती है?'], label: ['Ask the vaidya', 'वैद्य जी से दवा'], from: (i) => [kx - m * ((i % 4) / 3) * Math.min(0.8, W / 2 - 0.3 - Math.abs(kx - cx)), -d + (deep > 1.2 ? 0.55 : 0.52)], desk: [kx, 0.6, z0 - 0.18] });
};

const bins: Fill = (s, x, y, z, w, h, r) => { const c = pick(r, ['#2f62a8', '#2f62a8', '#e0b02c', '#c23c30']); shell(s, w * 0.9, h * 0.44, 0.2, c, x, y + h * 0.22, z); shell(s, w * 0.9, h * 0.34, 0.03, c, x, y + h * 0.5, z - 0.1); face(s, w * 0.4, 0.03, 0.206, '#f4f1ea', x, y + h * 0.2, z); s.afar(() => shell(s, w * 0.6, h * 0.36, 0.12, '#f4f1ea', x, y + h * 0.42, z)).fit(`pills${Math.floor(r() * 6)}`, x, y + 0.02, z - 0.01, w * 0.8, Math.min(0.2, h * 0.78), 0.12); };
/** Steel bars from the counter to the beam, with a framed hatch at hx. */
function grille(q: Shop, z: number, y0: number, y1: number, hx: number, color: string): void {
  const { s, w } = q;
  const n = Math.round(w / 0.115);
  for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * (w - 0.04); const y = Math.abs(x - hx) < 0.3 ? y0 + 0.46 : y0; s.box(0.017, y1 - y, 0.017, color, x, (y + y1) / 2, z); }
  for (const y of [y0 + 0.47, y0 + 0.47 + (y1 - y0 - 0.47) * 0.5, y1]) s.box(w, 0.035, 0.026, color, 0, y, z);
  for (const e of [-0.31, 0.31]) s.box(0.05, 0.47, 0.07, '#e2a72e', hx + e, y0 + 0.235, z);
  s.box(0.67, 0.05, 0.07, '#e2a72e', hx, y0 + 0.47, z).box(0.6, 0.025, 0.26, STEEL, hx, y0 + 0.02, z + 0.1);
}

/** The night chemist: bars from wall to wall with one hatch, a green lamp, and the day's deliveries still in cartons. */
const nightHatch: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#9fb0b4', '#b4b8a8', '#a8a4b0']), dado: pick(r, ['#3f5a66', '#4a4a5a']), floor: 'cement', ceiling: '#c9ccc4' });
  const [o, front, D] = [other(m), -clamp(d * 0.4, 1.28, 2.1), d > 3 ? 0.42 : 0.34];
  const inner = front - D;
  const hx = w > 2.8 ? m * w * 0.16 : 0;
  const beam = clamp(h - 0.52, 1.98, 2.35);
  s.at(0, front - D / 2).box(w - 0.02, 0.95, D - 0.06, '#40606c', 0, 0.475, 0).box(w - 0.02, 0.04, D + 0.03, STEEL, 0, 0.965, 0);
  for (let i = 0; i < Math.floor(w / 0.16); i++) s.box(0.035, 0.86, 0.03, '#36525d', (i + 0.5 - Math.floor(w / 0.16) / 2) * 0.16, 0.48, D / 2 - 0.02);
  s.at(0, 0);
  grille(q, front - 0.05, 0.985, beam, hx, '#dfe3e2');
  f.solid(-w / 2, -d, w / 2, front);
  s.box(w, h - beam, 0.05, '#e9efe9', 0, (h + beam) / 2, front - 0.07).box(w, 0.07, 0.07, '#1f8a4c', 0, beam + 0.04, front - 0.07);
  const [size, cy] = [clamp(h - beam - 0.16, 0.34, 0.72), beam + 0.09 + clamp(h - beam - 0.16, 0.34, 0.72) / 2];
  const cross = (k: number, c: string, z: number): unknown => f.glow.box(size * 0.3 * k, size * k ** 0.25, 0.02, c, hx, cy, z).box(size * k ** 0.25, size * 0.3 * k, 0.02, c, hx, cy, z);
  s.box(size + 0.08, size + 0.08, 0.06, '#101614', hx, cy, front - 0.02);
  cross(1, '#2fe07a', front + 0.02);
  cross(0.72, '#0c3a22', front + 0.032);
  const pulse = part(q, new Stock().box(size * 0.13, size * 0.78, 0.01, '#8dffc0', 0, 0, 0).box(size * 0.78, size * 0.13, 0.01, '#8dffc0', 0, 0, 0), hx, cy, front + 0.048, glow);
  let time = r() * 3;
  f.tick((dt) => { time += dt; pulse.visible = time % 1.6 < 1; });
  if (w > 3) board(q, 'night', ['#f4f8f2', '#14603a', '#c23c30'], ['दवा की खिड़की', 'Medicine hatch, open till 11 at night'], [], Math.min(1.5, w * 0.36), [-hx - m * 0.1, beam + 0.09 + Math.min(1.5, w * 0.36) * 0.09, front - 0.03]);
  const gap = Math.max(0, d + inner);
  const columns = gap > 1.5 ? 3 : gap > 1.1 ? 2 : 1;
  for (const e of [-1, 1] as const) for (let k = 0; k < columns; k++) crates(q, q.side(e, -d + 0.24 + k * 0.42), 0, 4 + Math.floor(r() * 3), 0.4, 0.4);
  if (w > 4.4) for (const e of [-1, 1]) crates(q, q.back(e * (w / 2 - 0.66)), 0, 5 + Math.floor(r() * 2), 0.42, 0.36);
  const stock = w - 0.96 - (w > 4.4 ? 0.86 : 0);
  const sd = d > 3 ? 0.34 : 0.22;
  rack(q, q.back(), stock, 0.2, Math.min(h - 0.25, 2.3), sd, 8, '#8d9296', bins, 0.27, '#5f6a70');
  s.at(0, 0);
  const kz = -Math.min(d - sd - 0.2, -inner + 0.36);
  s.at(hx, front - D / 2).model('ledger', -m * 0.6, 0.985, 0, Math.PI + 0.1, '', 0.75).model('calculator', -m * 0.36, 0.985, -0.02, Math.PI);
  s.fit('pills2', m * 0.52, 0.985, -0.03, 0.26, 0, 0, Math.PI).fit('syrup1', m * 0.72, 0.985, 0.02, 0, 0.13, 0).fit('syrup0', m * 0.79, 0.985, -0.04, 0, 0.13, 0);
  s.at(0, 0);
  const wide = w / 2 - 1.15 > 0.75;
  if (wide) {
    const x = o * (w / 2 - 0.62);
    crates(q, q.side(o, -0.82), 0, 3, 0.42, 0.36);
    if (front < -1.6) crates(q, q.side(o, -1.32), 0, 2, 0.42, 0.36);
    s.at(x + o * 0.02, -0.84).box(0.46, 0.26, 0.4, '#c39a63', 0, 0.13, 0).box(0.4, 0.02, 0.34, '#5a4326', 0, 0.262, 0).box(0.46, 0.012, 0.18, '#d0aa74', 0, 0.3, 0.27, 0, 0.5).box(0.46, 0.012, 0.18, '#d0aa74', 0, 0.3, -0.27, 0, -0.5);
    for (let i = 0; i < 4; i++) s.fit(`pills${i + 1}`, i % 2 ? 0.1 : -0.1, 0.23, i < 2 ? -0.08 : 0.08, 0.19, 0.12, 0.13);
    s.at(0, 0);
    solidAt(q, o, 0.86, -0.56, front < -1.6 ? -1.52 : -1.12);
    f.person({ x: x - o * 0.56, z: -0.86, turn: -o * HALF, pose: 'squat', act: 'stir', look: { woman: false, wear: 'shirt', over: 'sweater', head: 'cap' } });
  } else if (w > 2.9) {
    const boy = f.person({ x: -hx, z: kz, turn: Math.PI, act: 'carry', look: { woman: false, wear: 'shirt', over: 'sweater', head: 'cap' } });
    boy.hold(new Stock().box(0.36, 0.26, 0.3, '#c39a63', -0.17, 0.02, -0.08).box(0.06, 0.262, 0.302, '#dcc79c', -0.17, 0.02, -0.08).mesh());
  }
  const wait = flank(q, 0.5, front + 0.15);
  if (wait.L > 0.55) {
    const n = Math.min(3, Math.floor(wait.L / 0.55));
    for (let i = 0; i < n; i++) chair(s, m * (w / 2 - 0.27), wait.z0 - 0.28 - i * 0.55, m * HALF, i % 2 ? '#c8362c' : '#2f62a8');
    solidAt(q, m, 0.46, wait.z0, wait.z0 - n * 0.55);
    f.person({ x: m * (w / 2 - 0.27), z: wait.z0 - 0.28 - (n - 1) * 0.55, turn: m * HALF, pose: 'sit', seatY: 0.45, act: 'sleep', look: { woman: false, wear: 'shirt', over: 'jacket', head: 'monkey', neck: 'muffler' } });
  }
  f.tube(0, Math.min(h - 0.16, beam + 0.3), (inner - d) / 2, 0, 12);
  if (w > 4.6) f.tube(-hx * 1.6, Math.min(h - 0.16, beam + 0.3), (inner - d) / 2, 0, 6);
  f.lamp(hx, beam - 0.1, front + 0.5, 4);
  const keeper = q.person(hx, kz, Math.PI, { woman: r() < 0.35, wear: 'shirt', over: 'jacket', head: 'bare', neck: 'none' });
  sell(q, { keeper, home: [hx, kz, Math.PI], buyer: [hx, front + 0.44], goods: ['tablet', 'syrup', 'ors', 'bandage', 'mask', 'balm', 'soap'], way: 'fetch', hello: ['Pass the prescription through the hatch.', 'पर्ची खिड़की से दीजिए।'], label: ['Knock at the hatch', 'खिड़की पर दवा माँगिए'], from: (i) => [((i % 4) / 3 - 0.5) * Math.max(0.2, stock - 0.6), Math.min(kz, -d + sd + 0.28)], desk: [hx, 1, front - D / 2] });
};

export const MEDICINE: Plan[] = [oldChemist, vaidya, nightHatch];
