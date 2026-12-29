import * as THREE from 'three';
import { makeVehicle, paint } from '../../models';
import { sell } from '../deal';
import { bench, books, calendar, chair, rack, wallClock, type Shop, type Side } from '../parts';
import { light } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { block, blockAt, boards, clamp, HALF, hoop, link, puddle, sag, spin, type Plan } from './worksKit';

/** One litre can of oil with a spout. */
function oilCan(s: Stock, x: number, y: number, z: number, c: string, band: string): void {
  s.box(0.19, 0.24, 0.11, c, x, y + 0.12, z).box(0.192, 0.09, 0.112, band, x, y + 0.12, z).rod(0.025, 0.04, '#23262a', x - 0.05, y + 0.26, z, 6).box(0.08, 0.02, 0.03, c, x + 0.03, y + 0.265, z);
}
/** Cash office of a fuel station: a cage with a pay window, a safe and ledgers, oil cans in a pyramid, fire buckets. */
const cashOffice: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const o = -m as Side;
  const tone = pick(r, ['#9a3a2c', '#2f5f8a', '#3f6f4a']);
  f.look({ wall: '#e6ecdf', dado: tone, floor: 'mosaic', ceiling: '#fbfaf4' });
  const bw = clamp(w * 0.55, Math.min(1.7, w - 0.04), 3.4);
  const [bx, front, top] = [m * (w / 2 - bw / 2 - 0.02), -clamp(d * 0.42, 1.36, 2.1), Math.min(h - 0.08, 2.5)];
  const wx = o * Math.min(0.35, bw / 2 - 0.5);
  s.at(bx, front - 0.2).box(bw, 0.98, 0.34, '#8f6a42', 0, 0.49, 0).box(bw + 0.02, 0.05, 0.46, '#3f3028', 0, 1.005, 0);
  for (let i = 0; i < Math.round(bw / 0.5); i++) s.box((bw / Math.round(bw / 0.5)) * 0.8, 0.66, 0.02, i % 2 ? '#a07c50' : '#9a7446', (i + 0.5 - Math.round(bw / 0.5) / 2) * (bw / Math.round(bw / 0.5)), 0.5, 0.175);
  for (const x of [-bw / 2 + 0.03, wx - 0.31, wx + 0.31, bw / 2 - 0.03]) s.box(0.05, top - 1, 0.05, '#3f4a52', x, 1.02 + (top - 1.02) / 2, 0.12);
  for (const y of [1.66, top - 0.42, top - 0.02]) s.box(bw, 0.045, 0.05, '#3f4a52', 0, y, 0.12);
  const bars = Math.round(bw / 0.135);
  for (let i = 0; i < bars; i++) { const x = (i + 0.5 - bars / 2) * (bw / bars); const low = Math.abs(x - wx) < 0.31 ? 1.66 : 1.03; s.box(0.014, top - 0.42 - low, 0.014, '#5f6a72', x, (top - 0.42 + low) / 2, 0.12); }
  s.box(0.4, 0.012, 0.2, '#c3c8cb', wx, 1.036, 0.08).box(0.15, 0.03, 0.07, '#a79ac4', wx + 0.08, 1.055, 0.04, 0.3).box(0.15, 0.05, 0.07, '#8c9a86', wx - 0.3, 1.055, -0.1, 0.1).box(0.15, 0.04, 0.07, '#e0a030', wx - 0.3, 1.05, -0.19, -0.1);
  s.box(0.22, 0.03, 0.17, '#23262a', wx + 0.42, 1.045, -0.06, 0.15).box(0.18, 0.012, 0.05, '#9fc4a8', wx + 0.42, 1.064, -0.11, 0.15);
  block(q, bx - bw / 2, front - 0.4, bx + bw / 2, front);
  const sx = bx - m * (bw / 2 - 0.02);
  const deep = d + front - 0.4;
  if (w - bw > 0.7) {
    const [z, L] = [front - 0.4 - deep / 2, deep];
    s.at(0, 0).box(0.05, 1, L, '#8f6a42', sx, 0.5, z).box(0.06, 0.05, L, '#3f3028', sx, 1.01, z).box(0.05, 0.045, L, '#3f4a52', sx, top - 0.02, z).box(0.05, 0.045, L, '#3f4a52', sx, top - 0.42, z);
    const k = Math.round(L / 0.14);
    for (let i = 0; i < k; i++) s.box(0.014, top - 1.03, 0.014, '#5f6a72', sx, (top + 1.03) / 2, front - 0.4 - (i + 0.5) * (L / k));
    f.solid(sx - 0.05, -d, sx + 0.05, front - 0.38);
  }
  const back = q.back(m * (w / 2 - 0.42));
  back.box(0.7, 1.14, 0.56, '#33523f', 0, 0.59, 0.3).box(0.62, 1.02, 0.03, '#3f6a50', 0, 0.6, 0.585).box(0.03, 0.2, 0.04, '#c9a24a', m * 0.27, 0.9, 0.6).box(0.03, 0.2, 0.04, '#c9a24a', m * 0.27, 0.32, 0.6).rod(0.05, 0.04, '#c9ced1', o * 0.12, 0.86, 0.61, 12, 1, HALF).rod(0.02, 0.06, '#23262a', o * 0.12, 0.86, 0.61, 8, 1, HALF);
  hoop(back, 0.1, 0.014, '#d5dade', o * 0.08, 0.6, 0.64, { n: 12, seg: 0 });
  for (let i = 0; i < 3; i++) back.box(0.2, 0.016, 0.016, '#d5dade', o * 0.08, 0.6, 0.64, 0, 0, i * 1.047);
  back.box(0.3, 0.2, 0.24, '#c9a06a', -0.12, 1.26, 0.3).box(0.2, 0.05, 0.28, '#a8283a', 0.16, 1.19, 0.3, 0.2);
  block(q, m * (w / 2), -d, m * (w / 2 - 0.8), -d + 0.62);
  const rw = Math.min(bw - 1, 1.9);
  if (rw > 0.5 && deep > 0.9) {
    rack(q, q.back(m * (w / 2 - 0.9 - rw / 2)), rw, 1.25, Math.min(h - 0.2, 2.35), 0.26, 3, '#8a6a48', books, 0.3, '#c9b48a');
    const low = q.back(m * (w / 2 - 0.9 - rw / 2));
    low.box(rw, 0.76, 0.4, '#8f9aa0', 0, 0.38, 0.22).box(rw + 0.02, 0.04, 0.44, '#6d5138', 0, 0.78, 0.22);
    for (let i = 0; i < Math.floor(rw / 0.42); i++) for (const y of [0.24, 0.55]) low.box(0.38, 0.27, 0.02, '#a3adb2', (i + 0.5 - Math.floor(rw / 0.42) / 2) * 0.42, y, 0.425).box(0.1, 0.02, 0.03, '#3f4a52', (i + 0.5 - Math.floor(rw / 0.42) / 2) * 0.42, y + 0.06, 0.44);
    for (let i = 0; i < 3; i++) low.box(0.24, 0.035, 0.32, ['#a8283a', '#2f6a45', '#a8283a'][i], -rw / 4, 0.82 + i * 0.036, 0.22, i * 0.12);
  }
  wallClock(q, q.back(m * (w / 2 - 0.42)), 0, 1.95, 0.05, '#3f3028');
  const L0 = w - bw - 0.75;
  if (L0 > 0.9) {
    const base = clamp(Math.floor(L0 / 0.215), 3, 6);
    const [px, pz] = [o * (w / 2 - 0.3 - (base * 0.215) / 2), -d + 0.42];
    s.at(px, pz).box(base * 0.215 + 0.12, 0.3, 0.42, tone, 0, 0.15, 0).box(base * 0.215 + 0.13, 0.05, 0.43, '#f0d04a', 0, 0.24, 0);
    const colors = [['#c8202c', '#f4f1ea'], ['#f0c030', '#c8202c'], ['#2458a8', '#f4f1ea'], ['#2f8a4a', '#f0d04a']];
    for (let k = 0; k < base; k++) for (let i = 0; i < base - k; i++) { const [a, b] = colors[(k + (f.plan.seed % 4)) % 4]; oilCan(s, (i - (base - k - 1) / 2) * 0.215, 0.3 + k * 0.275, 0, a, b); }
    blockAt(q, px, pz, base * 0.215 + 0.14, 0.46);
  }
  const g = q.side(o, -2.25);
  if (d > 3.6) {
    g.rod(0.022, 1.75, '#c8202c', 0, 1.42, 0.2, 6, 1, 0, HALF);
    for (const e of [-1, 1]) g.box(0.04, 0.04, 0.2, '#c8202c', e * 0.8, 1.42, 0.1);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.43; g.rod(0.115, 0.24, '#d0242e', x, 1.05, 0.2, 12, 1.32).rod(0.146, 0.02, '#d8b878', x, 1.166, 0.2, 12, 0.9).box(0.12, 0.1, 0.004, '#f4f1ea', x, 1.06, 0.342, 0, 0.22); hoop(g, 0.15, 0.006, '#8d9296', x, 1.2, 0.2, { n: 10, seg: 0 }); }
    for (const x of [-0.95, 0.98]) g.rod(0.075, 0.46, '#c8202c', x, 0.72, 0.12, 10).rod(0.05, 0.1, '#23262a', x, 1, 0.12, 8, 0.5).box(0.1, 0.14, 0.02, '#f4f1ea', x, 0.74, 0.19);
  }
  const bh = clamp(w - bw - 0.6, 0.8, 1.5);
  const aside = w - bw < 1.3;
  boards(q, [
    { w: Math.min(bw - 0.1, 2.6), h: Math.min(bw - 0.1, 2.6) * 0.135, x: bx, y: top - 0.22, z: front - 0.05, bg: tone, fg: '#fff6d8', rows: [['नकद यहाँ जमा करें · Cash', 0.5, 0.52, 0.62]] },
    { w: bh, h: bh * 0.56, x: o * (w / 2 - (aside ? 0.02 : 0.3 + bh / 2)), y: Math.min(h - 0.48, 2.44), z: aside ? -0.66 - bh / 2 : -d + 0.03, turn: aside ? -o * HALF : 0, px: 420, bg: '#1b2226', fg: '#ffe066', edge: '#c9ced1', rows: [['पेट्रोल  ₹ 98.62', 0.5, 0.26, 0.24], ['डीज़ल  ₹ 93.38', 0.5, 0.56, 0.24], ['Petrol · Diesel, per litre', 0.5, 0.85, 0.12, '#e8ecee']] },
    ...(d > 3.6 ? [{ w: 0.95, h: 0.3, x: o * (w / 2 - 0.02), y: 1.72, z: -2.25, turn: -o * HALF, px: 300, bg: '#c8202c', fg: '#ffffff', rows: [['आग · FIRE', 0.5, 0.54, 0.62] as [string, number, number, number]] }] : []),
  ]);
  if (w > 4.4) {
    const [cx, cz] = [o * (w / 2 - 0.36), -0.98];
    chair(s.at(0, 0), cx, cz, o * HALF, '#2458a8');
    blockAt(q, cx, cz, 0.44, 0.44);
    const guest = f.person({ x: cx, z: cz, turn: o * HALF, pose: 'sit', seatY: 0.45, act: 'count', look: { woman: false, wear: 'lungi', over: 'shawl', head: 'gamcha', face: 'beard' } });
    guest.hold(new Stock().box(0.34, 0.24, 0.006, '#ece6d4', 0, 0.1, 0).box(0.3, 0.03, 0.008, '#23262a', 0, 0.19, 0).box(0.13, 0.1, 0.008, '#8d9296', -0.07, 0.08, 0).mesh());
  }
  if (w > 3.4 && d > 3) f.fan(o * w * 0.18, -d * 0.45, 1.1, '#8a6a4a');
  light(q, front + 0.3, 10);
  f.lamp(bx, h - 0.4, -d + 0.9, 7);
  s.at(0, 0);
  const [kx, kz] = [bx + wx, Math.max(front - 0.78, -d + 0.36)];
  s.rod(0.19, 0.06, '#7a3a22', kx, 0.57, kz, 12).rod(0.03, 0.54, '#5f666a', kx, 0.28, kz, 6).rod(0.2, 0.03, '#5f666a', kx, 0.02, kz, 10);
  if (deep > 1.6 && bw > 2.6) f.person({ x: m * (w / 2 - 0.62), z: -d + 0.98, turn: 0, pose: 'squat', act: 'count', look: { woman: false, wear: 'uniform', over: 'none', head: 'bare', top: tone, low: '#2b2f3a' } });
  const keeper = f.person({ x: kx, z: kz, turn: Math.PI, look: { woman: r() < 0.5, over: 'sweater', head: 'bare' }, act: 'count' });
  sell(q, { keeper, home: [kx, kz, Math.PI], rest: 'sit', restY: 0.6, buyer: [kx, front + 0.47], goods: ['engine', 'map', 'torch', 'battery', 'biscuit', 'namkeen'], way: 'fetch', hello: ['Pay here. Oil or a map too?', 'पैसा यहाँ दीजिए। मोबिल या नक्शा भी चाहिए?'], label: ['Cash office', 'कैश काउंटर'], from: (i) => [bx + m * (i % 2 ? 0.1 : -0.3), Math.max(-d + 0.75, front - 1.4)], desk: [kx, 1.05, front - 0.12] });
};

/** A striped quilt over somebody whose feet point to -z: an arch in soft folds that hangs straight down outside the bench. */
function quilt(L: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(1, L, 14, 20).rotateX(-HALF);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [col, feet] = [(i % 15) - 7, p.getZ(i) + L / 2];
    const [lean, hang] = [Math.min(Math.abs(col) / 5, 1) * HALF, Math.max(0, Math.abs(col) - 5)];
    const body = 0.27 + 0.05 * Math.exp(-(((feet - 0.14) / 0.09) ** 2)) - 0.012 * Math.exp(-(((feet - 0.5) / 0.2) ** 2)) - 0.045 * clamp((feet - 1.2) / 0.22, 0, 1) + 0.008 * (1 + Math.sin(col * 1.3 + feet * 11));
    p.setX(i, Math.sign(col) * (0.372 * Math.sin(lean) + hang * 0.007));
    p.setY(i, 0.012 + body * Math.cos(lean) * clamp(feet / 0.07, 0.1, 1) - hang * (0.064 + Math.sin(feet * 8) * 0.007));
  }
  g.computeVertexNormals();
  const cloth = g.toNonIndexed();
  const [n, c] = [cloth.attributes.position.count, new THREE.Color()];
  const paints = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const row = Math.floor(i / 84); c.set(row > 17 ? '#e8d8b0' : ['#7a2f3a', '#7a2f3a', '#d8b878', '#4f2436', '#7a2f3a'][row % 5]).toArray(paints, i * 3); }
  cloth.setAttribute('color', new THREE.BufferAttribute(paints, 3));
  const m = new THREE.Mesh(cloth, paint);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Oil and air corner of a fuel station: a motorcycle having its oil changed, drums, a hose reel, a driver asleep. */
const airCorner: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const o = -m as Side;
  f.look({ wall: pick(r, ['#c4d2d0', '#d8ceb0', '#c8cce0']), dado: pick(r, ['#24405f', '#3f3f42', '#2f5a48']), floor: 'cement', tint: '#d4cec2', ceiling: '#d8d4c8' });
  const bw = w < 2.8 ? 1.1 : clamp(w - 2.4, 1.4, 3);
  const t = q.back(0);
  t.box(bw, 0.07, 0.6, '#7a5233', 0, 0.86, 0.32).box(bw - 0.1, 0.05, 0.5, '#5d3f28', 0, 0.26, 0.32).box(bw, 0.84, 0.03, '#d9a92f', 0, 1.66, 0.02);
  for (const x of [-bw / 2 + 0.07, bw / 2 - 0.07]) for (const z of [0.1, 0.55]) t.box(0.08, 0.83, 0.08, '#5d3f28', x, 0.415, z);
  const n = Math.floor((bw - 0.2) / 0.16);
  for (let i = 0; i < n; i++) { const [x, L] = [(i + 0.5 - n / 2) * 0.16, 0.44 - (i / n) * 0.24]; t.box(0.03, L, 0.014, '#5f666a', x, 1.94 - L / 2, 0.045).box(0.07, 0.05, 0.016, '#4b5256', x, 1.94, 0.045).box(0.06, 0.045, 0.016, '#4b5256', x, 1.94 - L, 0.045); if (i % 2) t.rod(0.016, 0.13, '#c8202c', x, 1.42, 0.05, 6).rod(0.007, 0.12, STEEL, x, 1.32, 0.05, 4); }
  t.box(0.2, 0.09, 0.14, '#2458a8', -m * (bw / 2 - 0.3), 0.94, 0.42).box(0.05, 0.12, 0.16, '#2458a8', -m * (bw / 2 - 0.24), 1.03, 0.42).box(0.05, 0.12, 0.16, '#2458a8', -m * (bw / 2 - 0.37), 1.03, 0.42).rod(0.012, 0.2, STEEL, -m * (bw / 2 - 0.3), 1.03, 0.55, 5, 1, HALF);
  for (let i = 0; i < 5; i++) oilCan(t, m * (bw / 2 - 0.2 - i * 0.22), 0.895, 0.2, BRIGHT[(i * 3 + f.plan.seed) % 10], '#f4f1ea');
  for (let i = 0; i < 3; i++) t.rod(0.13, 0.17, ['#3a3f45', '#8a5a32', '#3f5f4a'][i], (i - 1) * 0.34, 0.37, 0.32, 10, 0.9);
  f.solid(-bw / 2, -d, bw / 2, -d + 0.64);
  const cool = m * (w / 2 - 0.36);
  const cold = w > 3.4 && d > 2.85;
  if (cold) {
    q.back(cool).box(0.56, 1.24, 0.48, '#c9d0d4', 0, 0.72, 0.28).box(0.58, 0.05, 0.5, '#8d989e', 0, 1.36, 0.28).box(0.5, 0.26, 0.02, '#e8ecee', 0, 0.98, 0.525).box(0.46, 0.04, 0.16, '#8d989e', 0, 0.62, 0.58);
    for (const x of [-0.12, 0.12]) s.rod(0.016, 0.1, '#c9a24a', x, 0.83, 0.57, 6, 1, HALF).box(0.018, 0.07, 0.018, '#c9a24a', x, 0.8, 0.61);
    s.rod(0.035, 0.09, '#dfe4e6', 0.2, 0.69, 0.6, 9, 1.2);
    for (const x of [-0.24, 0.24]) s.box(0.05, 0.12, 0.05, '#23262a', x, 0.05, 0.3);
    block(q, m * (w / 2), -d, m * (w / 2 - 0.68), -d + 0.68);
  }
  const drums = Math.min(3, Math.floor((w - bw) / 2 / 0.4));
  for (let i = 0; i < drums; i++) {
    const [x, z, c] = [o * (w / 2 - 0.34 - (i % 2) * 0.62), -d + 0.36 + (i === 2 ? 0.62 : 0), ['#2458a8', '#c8202c', '#2f7a4a'][(i + (f.plan.seed % 3)) % 3]];
    if (i === 1 && w / 2 - 1.28 < bw / 2) continue;
    s.at(x, z).rod(0.28, 0.88, c, 0, 0.45, 0, 18).rod(0.255, 0.02, '#23262a', 0, 0.895, 0, 16);
    for (const y of [0.03, 0.31, 0.6, 0.88]) s.rod(0.292, 0.03, c, 0, y, 0, 18);
    s.box(0.26, 0.2, 0.02, '#f4f1ea', 0, 0.46, 0.275);
    if (i === 0) { s.rod(0.03, 0.62, '#c9ced1', 0.08, 1.2, 0, 8).box(0.09, 0.14, 0.09, '#5f666a', 0.08, 1.44, 0).rod(0.012, 0.2, STEEL, 0.08, 1.44, 0.13, 5, 1, HALF).box(0.02, 0.16, 0.02, '#c8202c', 0.08, 1.38, 0.22); link(s, [0.08, 1.4, 0], [0.24, 1.28, 0.1], 0.016, '#5f666a'); }
    blockAt(q, x, z, 0.58, 0.58);
  }
  const reel = -clamp(d * 0.36, 1.68, 1.9);
  const g = q.side(m, reel);
  g.rod(0.3, 0.7, '#2458a8', 0, 0.55, 0.36, 16, 1, 0, HALF).rod(0.24, 0.8, '#2458a8', 0, 0.55, 0.36, 14, 1, 0, HALF).box(0.5, 0.05, 0.3, '#3a3f45', 0, 0.88, 0.36).box(0.17, 0.26, 0.2, '#5f666a', -0.14, 1.03, 0.36).box(0.17, 0.26, 0.2, '#5f666a', 0.1, 1.03, 0.36);
  for (const x of [-0.14, 0.1]) for (let k = 0; k < 3; k++) g.box(0.2, 0.014, 0.23, '#9aa2a6', x, 0.96 + k * 0.07, 0.36);
  for (const x of [-0.26, 0.26]) for (const z of [0.2, 0.52]) g.rod(0.09, 0.05, '#23262a', x, 0.09, z, 10, 1, HALF).box(0.04, 0.2, 0.04, '#3a3f45', x, 0.2, z);
  g.rod(0.05, 0.012, '#f4f1ea', 0.28, 0.96, 0.52, 12, 1, HALF);
  for (let k = 0; k < 4; k++) hoop(g, 0.25 - k * 0.012, 0.02, k % 2 ? '#c8202c' : '#d8362c', 0, 1.86, 0.08 + k * 0.042, { n: 14, seg: 0 });
  g.rod(0.07, 0.26, '#3a3f45', 0, 1.86, 0.13, 10, 1, HALF);
  sag(g, [0.25, 1.8, 0.2], [0.34, 1.02, 0.4], -0.05, 0.016, '#c8202c', 5);
  g.rod(0.13, 0.03, '#f4f1ea', -0.58, 1.86, 0.02, 18, 1, HALF).rod(0.145, 0.02, '#23262a', -0.58, 1.86, 0.014, 18, 1, HALF);
  for (let i = 0; i < 7; i++) g.box(0.012, 0.03, 0.004, '#23262a', -0.58 - Math.sin((i - 3) * 0.7) * 0.1, 1.86 + Math.cos((i - 3) * 0.7) * 0.1, 0.037, 0, 0, (i - 3) * 0.7);
  const fly = spin(q, new Stock().at(0, 0, HALF).rod(0.19, 0.035, '#23262a', 0, 0, 0, 14, 1, HALF).box(0.34, 0.035, 0.045, '#c9ced1', 0, 0, 0).box(0.035, 0.34, 0.045, '#c9ced1', 0, 0, 0), [m * (w / 2 - 0.62), 1.02, reel], 'x', 8);
  fly.castShadow = false;
  block(q, m * (w / 2), reel - 0.46, m * (w / 2 - 0.68), reel + 0.46);
  const needle = f.add(new Stock().at(0, 0, -m * HALF).box(0.01, 0.085, 0.006, '#c8202c', 0, 0.035, 0).mesh());
  needle.position.set(m * (w / 2 - 0.04), 1.86, reel + 0.58 * -m);
  let time = r() * 5;
  f.tick((dt) => { time += dt; needle.rotation.x = 0.4 + Math.sin(time * 0.6) * 0.5 + Math.sin(time * 9) * 0.03; });
  const cot = -Math.min(1.72, d - 1.2);
  const cx = o * (w / 2 - 0.4);
  const wide = w > 3.9 && d > 3.3;
  if (wide) {
    s.at(cx, cot).box(0.7, 0.05, 1.95, '#a07c50', 0, 0.4, 0);
    for (const e of [-1, 1]) { s.box(0.05, 0.09, 1.95, '#6d4a2c', e * 0.34, 0.39, 0); for (const b of [-1, 1]) s.box(0.07, 0.4, 0.07, '#6d4a2c', e * 0.32, 0.2, b * 0.93); }
    s.box(0.42, 0.11, 0.26, '#d9553a', 0, 0.48, 0.8).box(0.44, 0.03, 0.262, '#f0e6d0', 0, 0.48, 0.8).box(0.68, 0.03, 1.4, '#5a2430', 0, 0.44, -0.24);
    const cover = f.add(quilt(1.42));
    cover.position.set(cx, 0.44, cot - 0.24);
    f.tick(() => { cover.scale.y = 1 + Math.sin(time * 1.5) * 0.045; });
    f.person({ x: cx, z: cot + 0.02, turn: 0, pose: 'lie', seatY: 0.42, act: 'sleep', look: { woman: false, wear: 'lungi', over: 'none', head: 'bare', face: 'moustache', scale: 0.98 } });
    s.at(cx, cot + 0.793).box(0.112, 0.012, 0.125, '#e8dcc4', 0, 0.662, 0);
    for (const e of [-1, 1]) for (const [x, y, L, a, c] of [[0.07, 0.634, 0.066, 1.07, '#e8dcc4'], [0.105, 0.578, 0.07, 0.94, '#e8dcc4'], [0.139, 0.547, 0.03, 0.1, '#b5402f'], [0.171, 0.545, 0.036, 0, '#e8dcc4']] as const) s.box(L, 0.012, 0.125, c, e * x, y, 0, 0, 0, -e * a);
    blockAt(q, cx, cot, 0.74, 2);
    s.at(cx + m * 0.55, cot + 0.5);
    for (const e of [-1, 1]) s.box(0.09, 0.02, 0.24, '#2458a8', e * 0.085, 0.012, e * 0.03, e * 0.06 + 0.3).box(0.08, 0.02, 0.03, '#f4f1ea', e * 0.085, 0.035, e * 0.03 - 0.04, 0.3);
    const wall = q.side(o, cot - 0.5);
    wall.box(0.9, 0.04, 0.04, '#6d4a2c', 0, 1.72, 0.03).box(0.34, 0.6, 0.05, '#c8a83a', -0.2, 1.42, 0.07).box(0.34, 0.05, 0.055, '#7a2f3a', -0.2, 1.2, 0.07).box(0.26, 0.34, 0.12, '#4a5a3a', 0.24, 1.5, 0.1).box(0.2, 0.12, 0.13, '#3a4a2c', 0.24, 1.46, 0.105);
    calendar(q.side(o, cot + 0.45), 0, 1.7, 0.02, r);
  } else if (d > 2.9) {
    bench(s.at(0, 0), o * (w / 2 - 0.22), -1.7, 0.9, HALF);
    blockAt(q, o * (w / 2 - 0.22), -1.7, 0.36, 0.94);
  }
  const bike = wide && d > 4.1;
  const [ix, iz] = [m * 0.42, -Math.min(2.55, d - 2.1)];
  if (bike) {
    const machine = f.add(makeVehicle('bike', f.plan.seed));
    machine.position.set(ix, 0.06, iz);
    machine.rotation.y = HALF * m + 0.3 * m;
    s.at(ix, iz, 0.3 * m).box(0.9, 0.06, 0.34, '#3a3f45', 0, 0.03, 0).rod(0.2, 0.06, '#23262a', 0.05, 0.09, 0.02, 14, 1.15).rod(0.19, 0.01, '#5a3a1a', 0.05, 0.125, 0.02, 14);
    blockAt(q, ix, iz, 1.9, 0.72);
    s.at(0, 0);
    puddle(s, '#4a443c', [[ix + 0.02, iz + 0.24, 0.17], [ix + 0.17, iz + 0.32, 0.1], [ix - 0.12, iz + 0.36, 0.08], [ix + 0.02, iz + 0.45, 0.04]]);
    oilCan(s, ix - m * 0.25, 0, iz + 0.62, '#f0c030', '#c8202c');
    f.person({ x: ix + m * 0.15, z: iz - 0.62, turn: Math.PI, pose: 'squat', act: 'stir', look: { woman: false, scale: 0.92, wear: 'uniform', over: 'none', head: 'cap', top: '#3f5f8a', low: '#2b3548', accent: '#c8202c' } });
  }
  boards(q, [
    { w: 1.05, h: 0.34, x: m * (w / 2 - 0.02), y: 2.32, z: reel, turn: -m * HALF, bg: '#f0c030', fg: '#23262a', edge: '#23262a', rows: [['हवा मुफ़्त', 0.5, 0.4, 0.5], ['Free air', 0.5, 0.79, 0.26]] },
    ...(cold ? [{ w: 0.48, h: 0.24, x: cool, y: 0.98, z: -d + 0.538, px: 300, bg: '#2f7ab8', fg: '#ffffff', rows: [['ठंडा पानी', 0.5, 0.38, 0.42], ['Cold water', 0.5, 0.79, 0.24]] as [string, number, number, number][] }] : []),
    { w: Math.min(bw, 2.2), h: Math.min(bw, 2.2) * 0.13, x: 0, y: Math.min(h - 0.2, 2.34), z: -d + 0.03, bg: '#24405f', fg: '#ffffff', rows: [['मोबिल बदलें · Oil change', 0.5, 0.52, 0.62]] },
  ]);
  light(q, -d * 0.4, 9);
  if (w > 4.4) f.tube(m * w * 0.3, h - 0.16, -d * 0.72, 0, 7);
  s.at(0, 0);
  const [kx, kz] = [o * Math.min(0.62, bw / 2 - 0.35), -d + 0.98];
  const keeper = f.person({ x: kx, z: kz, turn: 0, look: { woman: false, wear: 'shirt', over: 'vest', head: 'gamcha', face: 'moustache', top: '#3f5f8a', low: '#2b3548', accent: '#4a4a4c' }, act: 'hammer' });
  sell(q, { keeper, home: [kx, kz, 0], buyer: [kx + o * 0.1, Math.min(kz + 0.85, -0.6)], goods: ['engine', 'tube', 'battery', 'pump', 'patch', 'rag', 'helmet'], way: 'fetch', hello: ['The air is free. New oil too?', 'हवा मुफ़्त है। मोबिल भी बदल दें?'], label: ['Oil and air', 'हवा और मोबिल'], from: (i) => [kx + ((i % 3) - 1) * 0.35, kz], desk: [kx, 0.9, -d + 0.34] });
};

export const fuels: Plan[] = [cashOffice, airCorner];
