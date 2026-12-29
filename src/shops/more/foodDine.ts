import * as THREE from 'three';
import { sell } from '../deal';
import { calendar, chair, register, type Shop, type Side } from '../parts';
import { flame, steam } from '../plans';
import { pick, STEEL, Stock } from '../stock';
import { block, board, BRASS, dish, FRONT, HALF, MEN, pile, tubes, type Plan } from './foodKit';

/** A rolled dosa on a banana leaf with two bowls and a tumbler. */
function dosaLeaf(s: Stock, x: number, y: number, z: number, turn = 0): void {
  const [c, n] = [Math.cos(turn), Math.sin(turn)];
  s.box(0.36, 0.012, 0.21, '#5a9440', x, y + 0.008, z, turn).rod(0.036, 0.29, '#d08c3c', x + n * 0.03, y + 0.046, z + c * 0.03, 6, 1, 0, HALF, turn);
  s.rod(0.036, 0.034, '#c8662a', x - c * 0.08 - n * 0.06, y + 0.03, z + n * 0.08 - c * 0.06, 6, 1.15).rod(0.036, 0.034, '#eef0e0', x + c * 0.02 - n * 0.06, y + 0.03, z - n * 0.02 - c * 0.06, 6, 1.15);
}

/** South Indian diner: the griddle and its cook stand open at the street door, guests eat standing at high tables. */
export const dosaFront: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: '#f6e3a6', dado: '#2f6f4a', floor: 'tiles', ceiling: '#fdfaf0' });
  const [way, D, H] = [w < 3 ? 0.54 : 0.7, w < 3 ? 0.54 : 0.72, 0.84];
  const edge = w / 2 - way - D;
  const z0 = edge > 1.12 ? FRONT : -1.25;
  const z1 = -Math.min(d - 0.12, 2.75 - z0);
  const [L, mid, cx, kx] = [z0 - z1, (z0 + z1) / 2, m * (edge + D / 2), m * (w / 2 - way / 2)];
  const pen = (): Stock => s.at(cx, mid, -m * HALF);
  const R = D * 0.46;
  const G = Math.max(2 * R + 0.01, Math.min(1.5, L * 0.6));
  const [T, at] = [H + 0.04, L / 2 - G / 2 - 0.05];
  const g = m * at;
  pen().box(L - 0.06, 0.66, D - 0.1, '#e3e7e8', 0, 0.4, 0).box(L - 0.1, 0.08, D - 0.2, '#3a3a3c', 0, 0.04, 0).box(L, 0.05, D, STEEL, 0, H - 0.045, 0).box(G * 0.9, 0.13, 0.02, '#1d1a18', g, H - 0.17, D / 2 - 0.05);
  s.box(G - 2 * R, 0.04, 2 * R + 0.06, '#9aa0a4', g, H, 0).box(G - 2 * R, 0.05, 2 * R, '#29292b', g, H + 0.015, 0);
  for (const e of [-1, 1]) s.rod(R + 0.03, 0.04, '#9aa0a4', g + e * (G / 2 - R), H, 0, 14).rod(R, 0.05, '#29292b', g + e * (G / 2 - R), H + 0.015, 0, 14);
  const n = Math.round(L / 0.24);
  for (let i = 0; i < n; i++) s.box(L / n - 0.012, 0.13, 0.012, i % 2 ? '#2f6f4a' : '#f0c83a', ((i + 0.5) / n - 0.5) * (L - 0.06), 0.42, D / 2 - 0.045);
  const k = Math.max(1, Math.round(G / 0.46));
  const rr = Math.min(0.2, (G / k) * 0.45, R * 0.74);
  for (let i = 0; i < k; i++) {
    const x = g + m * ((i + 0.5) / k - 0.5) * (G - 0.06);
    if (i % 3 === 0) s.rod(rr, 0.008, '#e9dcb8', x, T + 0.004, 0, 14).rod(rr * 0.72, 0.012, '#fbf4e0', x, T + 0.004, 0, 12).rod(rr * 0.36, 0.016, '#e3d2a4', x, T + 0.004, 0, 10);
    else if (i % 3 === 1) s.rod(rr, 0.01, '#c9853a', x, T + 0.004, 0, 14).rod(rr * 0.84, 0.014, '#e8b766', x, T + 0.004, 0, 12).box(rr * 1.3, 0.03, 0.08, '#e2b23a', x, T + 0.018, 0);
    else s.rod(0.045, rr * 2.1, '#cf8a3a', x, T + 0.045, 0, 8, 1, 0, HALF);
    flame(q, cx - m * (D / 2 - 0.035), H - 0.18, mid + at + ((i + 0.5) / k - 0.5) * G * 0.85, 1.1);
  }
  pen();
  const mist: [number, number, number][] = [[cx, T + 0.05, mid + at]];
  const pots = Math.floor((L - G - 0.14) / 0.31);
  for (let i = 0; i < pots; i++) {
    const t = -L / 2 + 0.2 + i * 0.31;
    if (pots > 2 && i === pots - 1) { s.rod(0.15, 0.3, '#b8bec2', m * t, H + 0.13, 0, 12).rod(0.156, 0.02, '#8d9296', m * t, H + 0.12, 0, 12).rod(0.15, 0.08, '#c9ced1', m * t, H + 0.32, 0, 12, 0.45).box(0.05, 0.03, 0.03, '#23262a', m * t, H + 0.375, 0); mist.push([cx, H + 0.38, mid + t]); continue; }
    s.rod(0.125, 0.2, STEEL, m * t, H + 0.08, 0, 10, 1.12).rod(0.128, 0.02, ['#f8f3e4', '#c8662a', '#eef0e0', '#a8382a'][i % 4], m * t, H + 0.18, 0, 10).box(0.014, 0.3, 0.014, '#aab0b4', m * t + 0.05, H + 0.28, 0.02, 0, 0.25, -0.25);
  }
  steam(q, mist);
  block(q, cx, mid, D, L);
  const t = q.side(m, mid);
  t.box(L, 1.0, 0.012, '#f2f5f0', 0, 1.42, 0.008);
  for (let i = 1; i < L / 0.25; i++) t.box(0.012, 1.0, 0.014, '#c3d0c6', i * 0.25 - L / 2, 1.42, 0.009);
  for (let i = 0; i < 4; i++) t.box(L, 0.012, 0.014, '#c3d0c6', 0, 1.02 + i * 0.25, 0.009);
  t.box(L * 0.94, 0.025, 0.24, STEEL, 0, 1.62, 0.13);
  for (let i = 0; i < Math.floor(L / 0.34); i++) { const x = (i + 0.5) * 0.34 - L / 2 + 0.04; if (i % 3 === 2) for (let a = 0; a < 3; a++) t.rod(0.035, 0.1, '#b8a05a', x - 0.08 + a * 0.08, 1.685, 0.12, 6, 1.15); else pile(t, x, 1.635, 0.13, 0.11, 0.1 + (i % 2) * 0.05, i % 3 ? '#d3d8da' : '#5a9440'); }
  if (w > 3.6) { const y = Math.min(h - 0.42, 2.18); pen().box(G + 0.08, 0.05, D * 0.95, '#c9ced1', g, y, -0.04).box(G * 0.8, 0.05, D * 0.6, '#b8bec2', g, y + 0.05, -0.1).box(G * 0.55, 0.05, D * 0.35, '#aab0b4', g, y + 0.1, -0.14).rod(0.11, h - y - 0.1, '#aab0b4', g, (h + y + 0.1) / 2, -0.14, 10); }

  const back = d > 4.6 ? -d + 1.35 : d > 3.4 ? -d + 0.5 : -d;
  const cols = Math.floor((w - 0.5) / 1.6);
  const tables: [number, number][] = [];
  if (cols > 1) for (let a = 0; a < cols; a++) for (let z = -1.9 - (a % 2) * 0.75; z > back + 0.9; z -= w > 6.5 ? 2 : 1.6) {
    const x = (a / (cols - 1) - 0.5) * (w - 1.3);
    if ((x * m > edge - 0.95 && z > z1 - 0.7) || (Math.abs(x) < 0.75 && z > -2.5)) continue;
    tables.push([x, z]);
  }
  s.at(0, 0);
  tables.forEach(([x, z], i) => {
    s.rod(0.32, 0.035, '#dfe4e5', x, 1.04, z, 14).rod(0.03, 1, '#8d9296', x, 0.51, z, 6).rod(0.21, 0.035, '#4a4d50', x, 0.02, z, 10, 0.8);
    if (i % (w > 6.5 ? 2 : 3) !== 1) { dosaLeaf(s, x + 0.05, 1.057, z + 0.06, i); s.rod(0.03, 0.09, '#b8a05a', x - 0.17, 1.1, z - 0.12, 6, 1.2); }
    block(q, x, z, 0.46, 0.46);
  });
  const guest = (i: number, along: number, act: 'eat' | 'talk' | 'drink', look = MEN[i % MEN.length]): void => {
    const p = tables[i];
    if (!p) return;
    const a = Math.abs(p[0]) > w / 2 - 1.2 ? (along > 0 ? 0.35 : Math.PI - 0.35) * -Math.sign(p[0]) : along > 0 ? 1.2 : -1.9;
    f.person({ x: p[0] + Math.sin(a) * 0.54, z: p[1] + Math.cos(a) * 0.54, turn: a, act, look });
  };
  guest(0, 1, 'eat', { woman: true, wear: 'salwar', over: 'shawl', head: 'bare' });
  guest(tables.length > 3 ? 3 : 1, -1, 'eat');
  if (!tables.length) {
    const [a0, a1, x] = [w / 2 - 0.3 > 1.12 ? FRONT : -1.3, (d > 3.4 ? back + 0.35 : -d) + 0.1, -m * (w / 2 - 0.15)];
    const [span, z] = [a0 - a1, (a0 + a1) / 2];
    s.box(0.3, 0.04, span, '#dfe4e5', x, 1.04, z).box(0.28, 0.02, span, '#8d9296', x, 1.01, z);
    for (const e of [-1, 1]) s.box(0.24, 0.04, 0.04, '#8d9296', x, 0.92, z + e * (span / 2 - 0.15), 0, 0, m * 0.6);
    for (let i = 0; i < Math.floor(span / 0.5); i++) if (i % 3 !== 1) dosaLeaf(s, x, 1.06, a0 - 0.3 - i * 0.5, HALF);
    block(q, x, z, 0.3, span);
    if (d > 3.2 || w > 4) f.person({ x: -m * (w / 2 - 0.62), z: Math.max(z - 0.3, a1 + 0.35), turn: m * HALF, act: 'eat', look: MEN[2] });
  }
  const bw = Math.min(z1 < back + 0.75 ? w / 2 + edge - 0.1 : w - 1.25, 3.6);
  const bx = -m * (w / 2 - bw / 2 - 0.03);
  if (d > 3.4) {
    const deep = d > 4.6;
    const z = deep ? -d + 1.1 : -d + 0.24;
    s.at(bx, z).box(bw, 0.84, 0.44, '#e9b93a', 0, 0.42, 0).box(bw + 0.04, 0.045, 0.5, '#4a5a50', 0, 0.86, 0);
    const gems = Math.floor((bw - 0.06) / 0.31);
    for (let i = 0; i < gems; i++) s.box(0.2, 0.2, 0.012, '#2f6f4a', (i + 0.5 - gems / 2) * 0.31, 0.45, 0.222, 0, 0, HALF / 2);
    s.rod(0.15, 0.34, BRASS, -bw * 0.3, 1.05, 0, 12).rod(0.165, 0.03, '#e0b45a', -bw * 0.3, 1.23, 0, 12).rod(0.135, 0.2, BRASS, -bw * 0.3, 1.34, 0, 12).rod(0.135, 0.07, '#d9a94a', -bw * 0.3, 1.475, 0, 12, 0.3).rod(0.014, 0.1, '#e0b45a', -bw * 0.3, 0.98, 0.18, 5, 1, HALF);
    for (let i = 0; i < 6; i++) s.rod(0.03, 0.085, STEEL, -bw * 0.12 + (i % 3) * 0.08, 0.925, i < 3 ? 0.02 : 0.12, 6, 1.25);
    s.rod(0.2, 0.02, STEEL, bw * 0.32, 0.895, 0, 12);
    for (let i = 0; i < 6; i++) s.rod(0.055, 0.035, '#b5722c', bw * 0.32 + Math.cos(i * 1.26) * (i < 5 ? 0.115 : 0), 0.925 + (i < 5 ? 0 : 0.035), Math.sin(i * 1.26) * (i < 5 ? 0.115 : 0), 6);
    f.solid(bx - bw / 2, -d, bx + bw / 2, z + 0.25);
    if (deep) f.person({ x: bx - bw * 0.2, z: -d + 0.5, turn: Math.PI, act: 'stir', look: { woman: false, wear: 'shirt', over: 'apron', head: 'bare', neck: 'none', face: 'moustache' } });
    if (deep && w > 3.6) {
      const [px, pz] = [m * (w / 2 - 0.42), -d + 0.42];
      s.at(0, 0).rod(0.21, 0.32, '#a3452f', px, 0.16, pz, 10, 1.2).rod(0.07, 1.0, '#8aa653', px, 0.8, pz, 7, 0.75);
      for (let i = 0; i < 6; i++) { const a = -m * HALF + (i - 2.5) * 0.62; const c = i % 2 ? '#4f8a3a' : '#66a34a'; const [u, v] = [Math.sin(a), Math.cos(a)]; if (pz + v * 0.4 < -d + 0.1) continue; s.box(0.13, 0.015, 0.5, c, px + u * 0.16, 1.5, pz + v * 0.16, a, -1.05).box(0.2, 0.015, 0.46, c, px + u * 0.4, 1.75 - (i % 2) * 0.06, pz + v * 0.4, a, 0.35); }
      block(q, px, pz, 0.42, 0.42);
    }
  }
  const W = Math.min(bw, 2.5, (h - 1.6) * 2);
  board(q, 'dosa', [['मसाला डोसा', 'Masala dosa ₹90'], ['प्याज़ उत्तपम', 'Onion uttapam ₹70'], ['इडली साँभर', 'Idli sambar ₹40'], ['वड़ा साँभर', 'Vada sambar ₹45'], ['फ़िल्टर कॉफ़ी', 'Filter coffee ₹30']], '#22513a', '#fbe9a8', W, bx, 1.55 + W / 4, -d + 0.03);
  s.at(0, 0).box(0.95, 0.01, 0.95, '#a3452f', 0, 0.006, -0.9, HALF / 2);
  for (let i = 0; i < 4; i++) s.box(0.02, 0.012, 0.62, '#fbf7ec', 0, 0.007, -0.9, i * HALF * 0.5);
  for (let i = 0; i < 8; i++) s.box(0.09, 0.012, 0.09, i % 2 ? '#f0c83a' : '#fbf7ec', Math.sin(i * HALF * 0.5) * 0.36, 0.007, -0.9 + Math.cos(i * HALF * 0.5) * 0.36, i * HALF * 0.5 + HALF / 2);
  const [hy, hz] = [Math.min(h - 0.05, 2.9), -d * (d > 6 ? 0.3 : 0.45) - 0.25];
  const gap = w > 6.5 ? 0.3 : 0.17;
  for (let i = 0; i < Math.floor((w - 0.1) / gap); i++) { const x = -w / 2 + 0.12 + i * gap; const y = hy - 0.05 - Math.abs(Math.sin((i / 6) * Math.PI)) * 0.13; if (i % 3) s.box(0.055, 0.2, 0.012, i % 2 ? '#4f8a3a' : '#5f9a44', x, y - 0.08, hz, 0, 0, (i % 2 ? 1 : -1) * 0.12); else s.rod(0.045, 0.07, '#f0951e', x, y - 0.03, hz, 6, 0.6); }
  if (d > 3.4 && w > 3) q.side(-m as Side, -d * 0.42).box(1.16, 0.76, 0.02, '#a8743f', 0, 1.72, 0.012).box(1.08, 0.68, 0.024, '#9fd0e0', 0, 1.72, 0.012).box(1.08, 0.2, 0.028, '#2f8fa8', 0, 1.58, 0.012).box(1.08, 0.12, 0.03, '#e6cf98', 0, 1.44, 0.012).box(0.035, 0.42, 0.034, '#7a5a3a', 0.26, 1.66, 0.012, 0, 0, 0.16).box(0.42, 0.05, 0.036, '#3f8a4a', 0.23, 1.88, 0.012, 0, 0, 0.35).box(0.42, 0.05, 0.036, '#4f9a54', 0.23, 1.88, 0.012, 0, 0, -0.5).box(0.12, 0.12, 0.03, '#f4c04a', -0.3, 1.9, 0.012, 0, 0, 0.6);
  tubes(q, -d * (d > 6 ? 0.3 : 0.45));
  if (d > 6) f.tube(0, h - 0.18, -d * 0.72);
  const zg = Math.min(-1.0, mid + at);
  const keeper = f.person({ x: kx, z: zg, turn: m * HALF, act: 'stir', look: { woman: false, wear: 'dhoti', top: '#f6f2e6', low: '#f4efe0', over: 'none', head: 'gamcha', neck: 'none', face: 'moustache' } });
  sell(q, { keeper, home: [kx, zg, m * HALF], buyer: [m * (edge - 0.44), zg], goods: ['dosa', 'thali', 'coffee', 'adrak', 'dahi', 'laddu'], way: 'serve', hello: ['Dosa straight off the griddle?', 'गरमा-गरम डोसा, सीधे तवे से!'], label: ['Eat a dosa', 'डोसा खाइए'], from: (i) => [kx, Math.max(z1 + 0.3, zg - (i % 3) * 0.35)], desk: [cx, T, zg] });
};

/** A lit tank with fish going round in it. */
function aquarium(q: Shop, x: number, z: number, W: number): void {
  const { s, f } = q;
  s.at(0, 0).box(W, 0.72, 0.36, '#4a3222', x, 0.36, z).box(W * 0.46, 0.56, 0.012, '#7a5638', x - W * 0.24, 0.38, z + 0.182).box(W * 0.46, 0.56, 0.012, '#7a5638', x + W * 0.24, 0.38, z + 0.182);
  s.box(W, 0.03, 0.36, '#23262a', x, 0.735, z).box(W - 0.05, 0.06, 0.31, '#e2bd7f', x, 0.775, z).box(W, 0.07, 0.36, '#23262a', x, 1.3, z);
  for (const e of [-1, 1]) for (const o of [-1, 1]) s.box(0.025, 0.55, 0.025, '#23262a', x + e * (W / 2 - 0.013), 1.0, z + o * 0.167);
  f.glow.box(W - 0.05, 0.46, 0.012, '#1f7fb0', x, 1.035, z - 0.16).box(W - 0.05, 0.16, 0.014, '#3fa8d4', x, 1.18, z - 0.159).box(W - 0.12, 0.015, 0.05, '#e6f8ff', x, 1.258, z + 0.08);
  const n = Math.round(W / 0.13);
  for (let i = 0; i < n; i++) if (i % 4 !== 2) { const H = 0.16 + ((i * 7) % 5) * 0.045; s.box(0.035, H, 0.012, i % 2 ? '#3f9a4a' : '#2f7a3f', x + ((i + 0.5) / n - 0.5) * (W - 0.16), 0.8 + H / 2, z - 0.1, 0, 0, (i % 3) * 0.12 - 0.12); }
  s.rod(0.07, 0.09, '#b5643c', x + W * 0.3, 0.84, z - 0.05, 7, 0.7);
  for (let i = 0; i < 4; i++) f.glow.box(0.014, 0.014, 0.014, '#dff6ff', x + W * 0.36 + (i % 2) * 0.02, 0.88 + i * 0.09, z);
  const fish = new Stock();
  for (let i = 0; i < 6; i++) { const [a, y, c] = [i * 1.05, (i % 3) * 0.1 - 0.1, ['#f07a1e', '#f4d03a', '#f4f1ea', '#e8452c'][i % 4]]; fish.at(Math.cos(a) * 0.11, Math.sin(a) * 0.11, -a, y).rod(0.026, 0.05, c, 0, 0, 0, 6, 0.3, HALF).box(0.008, 0.045, 0.016, c, 0, 0, -0.03); }
  const [bowl, shoal] = [new THREE.Group(), fish.mesh()];
  bowl.position.set(x, 1.03, z);
  bowl.scale.set((W / 2 - 0.14) / 0.12, 1, 0.95);
  bowl.add(shoal);
  f.add(bowl);
  f.tick((dt) => { shoal.rotation.y += dt * 0.55; });
  block(q, x, z, W, 0.36);
}

/** Family restaurant: wooden booths with half curtains and low lamps, a lit fish tank, a cashier by the door. */
export const boothRoom: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#8fb0a6', '#c9a58a', '#a8a07a']), dado: '#5a3d2a', floor: 'wood', ceiling: '#f3e6cc' });
  const [cushion, cloth] = pick(r, [['#2f6b74', '#d99a3a'], ['#8a4a2a', '#e6d3a0'], ['#3f6a45', '#e0b04a']] as const);
  const [wide, both] = [w >= 4.3, w >= 3.6];
  const B = wide ? Math.min(1.45, w / 2 - 1.1) : Math.min(1.2, w - 1.42);
  const [xb, A] = [w / 2 - B / 2, w / 2 - B];
  const kitchen = d >= 5 && w >= 3.9;
  const zk = kitchen ? -d + 1.25 : -d;
  const tables: [x: number, za: number, zb: number, full: boolean][] = [];
  const booth = (e: Side, za: number, L: number, full: boolean): void => {
    const [x, zb, edge, zc] = [e * xb, za - L, e * (A + 0.03), za - L / 2];
    const mid = full ? zc : zb + 0.82;
    const T = full ? Math.min(0.92, L - 1.1) : 0.5;
    s.at(0, 0).box(B, 1.12, 0.05, '#8a5f3c', x, 0.56, zb + 0.025).box(B, 0.05, 0.08, '#5d3f28', x, 1.14, zb + 0.025).box(B, 0.05, 0.08, '#5d3f28', x, 1.54, zb + 0.025);
    for (let i = 0; i < 5; i++) s.box(0.04, 0.37, 0.028, '#a07c50', x + ((i + 0.5) / 5 - 0.5) * B, 1.34, zb + 0.025);
    for (const o of full ? [1, -1] : [-1]) { const c = o > 0 ? za - 0.27 : zb + 0.3; s.box(B - 0.05, 0.3, 0.4, '#4a3222', x, 0.17, c).box(B - 0.04, 0.13, 0.46, cushion, x, 0.39, c).box(B - 0.04, 0.5, 0.09, cushion, x, 0.74, c + o * 0.2); }
    s.box(B - 0.1, 0.05, T, '#b07a44', x, 0.74, mid).box(B - 0.08, 0.03, T + 0.02, '#5d3f28', x, 0.715, mid).box(0.09, 0.7, 0.09, '#3a2a20', x, 0.35, mid);
    for (const z of tables.some(([a, , b]) => a === x && Math.abs(b - za) < 0.05) ? [zb + 0.03] : [za - 0.03, zb + 0.03]) s.box(0.06, 1.95, 0.06, '#5d3f28', edge, 0.975, z);
    s.box(0.03, 0.05, L, '#5d3f28', edge, 1.93, zc).box(0.02, 0.17, L - 0.08, cloth, edge, 1.82, zc);
    for (let i = 0; i < 4; i++) s.box(0.035, 0.86, 0.09, i % 2 ? cloth : cushion, edge + (i % 2 ? 0.018 : -0.012), 1.4, zb + 0.12 + i * 0.085);
    s.box(0.07, 0.05, 0.3, cloth, edge, 1.16, zb + 0.25);
    s.box(0.01, h - 1.72, 0.01, '#23262a', x, (h + 1.72) / 2, mid).rod(0.16, 0.17, cloth, x, 1.66, mid, 10, 0.28);
    f.glow.cyl(0.13, 0.13, 0.012, '#ffdf9a', x, 1.572, mid, 8);
    if (tables.length % 2 === 0) q.side(e, mid).box(0.56, 0.4, 0.02, BRASS, 0, 1.45, 0.012).box(0.5, 0.34, 0.024, pick(r, ['#e8b27a', '#9fc4d8', '#d8c48a']), 0, 1.45, 0.012).box(0.5, 0.12, 0.028, pick(r, ['#5f8a4a', '#6d7f5a', '#8a6a4a']), 0, 1.34, 0.012).box(0.07, 0.07, 0.028, '#f4e2a0', 0.12, 1.53, 0.012, 0, 0, 0.78);
    s.at(0, 0).rod(0.035, 0.15, STEEL, x + 0.05, 0.84, mid - 0.16, 6).box(0.1, 0.07, 0.05, '#f4f1ea', x - 0.12, 0.8, mid - 0.18);
    block(q, x, zc, B, L);
    tables.push([x, za, zb, full]);
  };
  const row = (e: Side, za: number): void => {
    const len = za - zk - 0.08;
    const n = Math.floor(len / (d > 7 ? 1.9 : 1.52));
    if (n < 1) { if (len > 0.8) booth(e, za, len, false); return; }
    for (let i = 0; i < n; i++) booth(e, za - i * Math.min(2.25, len / n), Math.min(2.25, len / n), true);
  };
  row(m, wide ? FRONT : -1.25);
  const first = tables.length;

  const [dw, dx, dz] = wide ? [B - 0.15, -m * xb, -0.95] : [0.64, -m * (w / 2 - 0.34), -1.5];
  s.at(0, 0).box(dw, 0.98, 0.42, '#6d4a30', dx, 0.49, dz).box(dw + 0.05, 0.04, 0.5, '#efe4cc', dx, 1.0, dz).box(dw * 0.84, 0.62, 0.02, cushion, dx, 0.5, dz + 0.21).box(dw * 0.7, 0.03, 0.025, BRASS, dx, 0.72, dz + 0.215);
  register(s, dx + m * dw * 0.24, 1.02, dz - 0.03);
  const bowl = dx - m * dw * 0.24;
  s.rod(0.085, 0.06, STEEL, bowl, 1.05, dz + 0.06, 10, 1.4).rod(0.11, 0.012, '#8fa653', bowl, 1.076, dz + 0.06, 10).box(0.012, 0.012, 0.13, '#dfe3e6', bowl + 0.06, 1.1, dz + 0.02, 0.7, 0.35);
  for (let i = 0; i < 9; i++) s.box(0.02, 0.012, 0.02, ['#f4f1ea', '#d14f7c', '#f0d04a'][i % 3], bowl + Math.cos(i * 2.4) * 0.06, 1.085, dz + 0.06 + Math.sin(i * 2.4) * 0.06, i);
  s.rod(0.045, 0.03, BRASS, dx, 1.035, dz + 0.12, 8, 0.4);
  block(q, dx, dz, dw, 0.46);
  f.person({ x: dx, z: dz - 0.5, turn: Math.PI, act: 'count', look: { woman: false, wear: 'kurta', over: 'vest', head: 'bare', neck: 'none', face: 'moustache' } });
  const tank = A >= 2.2 && kitchen ? 'wall' : both && d > 3.2 ? 'side' : d > 3.4 ? 'back' : '';
  if (both) row(-m as Side, dz - (tank === 'side' ? 1.42 : 0.95));
  if (tank === 'side') aquarium(q, -m * xb, dz - 1.12, B - 0.08);
  else if (tank === 'wall') aquarium(q, -m * 0.2, zk + 0.24, 1.7);
  else if (tank === 'back') aquarium(q, -m * (w / 2 - 0.52), -d + 0.24, 0.9);

  if (kitchen) {
    const [hw, hu] = A >= 1.6 ? [1.5, A - 0.9] : [Math.min(1.5, 2 * A - 0.3), 0];
    const door = A >= 1.6 ? -A + 0.62 : 0;
    const panel = (u0: number, u1: number, y0: number, y1: number): void => { if (u1 - u0 > 0.02) s.box(u1 - u0, y1 - y0, 0.08, '#b98a5c', (m * (u0 + u1)) / 2, (y0 + y1) / 2, zk); };
    s.at(0, 0);
    panel(-w / 2, door ? door - 0.42 : hu - hw / 2, 0, h);
    if (door) { panel(door - 0.42, door + 0.42, 2.05, h); panel(door + 0.42, hu - hw / 2, 0, h); for (let i = 0; i < 7; i++) s.box(0.13, 1.98, 0.02, i % 2 ? cloth : cushion, m * (door - 0.36 + i * 0.12), 1.04, zk + (i % 2) * 0.02, 0.12); }
    panel(hu - hw / 2, hu + hw / 2, 0, 1.0);
    panel(hu - hw / 2, hu + hw / 2, 1.78, h);
    panel(hu + hw / 2, w / 2, 0, h);
    for (let u = -A + 0.05; u < A; u += 0.42) if (Math.abs(u - hu) > hw / 2 + 0.1 && (!door || Math.abs(u - door) > 0.5)) s.box(0.045, h, 0.03, '#8a5f3c', m * u, h / 2, zk + 0.05);
    s.box(w, 0.07, 0.03, '#8a5f3c', 0, h - 0.12, zk + 0.052).box(hw + 0.16, 0.05, 0.42, STEEL, m * hu, 1.02, zk + 0.1).box(hw + 0.16, 0.08, 0.12, '#5d3f28', m * hu, 1.8, zk);
    for (const e of [-1, 1]) s.box(0.08, 0.8, 0.12, '#5d3f28', m * hu + e * (hw / 2 + 0.04), 1.4, zk);
    for (let i = 0; i < 3; i++) dish(s, m * hu + (i - 1) * hw * 0.3, 1.045, zk + 0.18, ['#d9752f', '#c98a3a', '#4f7a35'][i]);
    f.glow.box(hw - 0.1, 0.03, 0.04, '#ffe6a8', m * hu, 1.74, zk - 0.06);
    q.back(m * hu).box(hw + 0.3, 1.0, 0.02, '#eef2ee', 0, 1.5, 0.012).box(hw, 0.03, 0.2, STEEL, 0, 1.6, 0.1).box(hw + 0.2, 0.9, 0.5, '#8d9296', 0, 0.45, 0.26);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * hw * 0.24; s.rod(0.12, 0.13, i % 2 ? '#b8bec2' : BRASS, x, 1.68, 0.12, 8, 1.1); if (i < 3) s.rod(0.16, 0.18, i % 2 ? '#3a3a3c' : '#aab0b4', (i - 1) * hw * 0.32, 0.99, 0.26, 10, 1.15); }
    steam(q, [[m * hu, 1.1, -d + 0.26], [m * hu + hw * 0.3, 1.1, -d + 0.26]]);
    f.solid(-w / 2, -d, w / 2, zk + 0.06);
    f.solid(m * hu - hw / 2, zk, m * hu + hw / 2, zk + 0.31);
    if (d < 7 && w < 6.5) f.person({ x: m * hu, z: -d + 0.78, turn: Math.PI, act: 'stir', look: { woman: false, wear: 'shirt', over: 'apron', head: 'bare', neck: 'none', face: 'clean', top: '#f4f1ea' } });
    f.lamp(m * hu, 1.9, -d + 0.7, 5);
    if (h > 2.75) { const W = Math.min(1.9, (h - 1.98) * 2, 2 * A - 0.4); board(q, 'booth', [['पनीर मसाला, नान', 'Paneer, naan ₹180'], ['मछली भात', 'Fish and rice ₹110'], ['चाउमीन', 'Noodles ₹60'], ['सादी थाली', 'Thali ₹70']], '#2a1f1a', '#f3d38a', W, m * hu, 1.9 + W / 4, zk + 0.075); }
  } else if (d > 3.4) q.back(both ? 0 : m * (A - 0.35)).box(0.86, 2.05, 0.05, '#5d3f28', 0, 1.02, 0.02).box(0.7, 1.95, 0.06, '#8fb8a8', 0, 0.98, 0.03).box(0.03, 1.95, 0.065, '#5d3f28', 0, 0.98, 0.03);
  const rounds: [number, number][] = [];
  if (A >= 2.2 && zk < -4.05) rounds.push([-0.4 * m, -2.65]);
  rounds.forEach(([x, z]) => {
    s.at(0, 0).rod(0.68, 0.045, '#b07a44', x, 0.74, z, 18).rod(0.66, 0.03, '#5d3f28', x, 0.705, z, 18).rod(0.05, 0.7, '#3a2a20', x, 0.36, z, 6).rod(0.32, 0.03, '#3a2a20', x, 0.02, z, 12).rod(0.27, 0.025, '#efe4cc', x, 0.785, z, 14);
    for (let k = 0; k < 4; k++) s.rod(0.055, 0.055, ['#d9752f', '#d8a03a', '#4f7a35', '#f3efe2'][k], x + Math.cos(k * HALF) * 0.15, 0.825, z + Math.sin(k * HALF) * 0.15, 7, 1.2);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + 0.3; chair(s, x + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95, a, k % 2 ? '#6d4a30' : '#7a5233'); if (k % 3 !== 2) s.rod(0.12, 0.014, '#f4f1ea', x + Math.sin(a) * 0.48, 0.77, z + Math.cos(a) * 0.48, 9, 1.1); }
    f.glow.cyl(0.24, 0.24, 0.04, '#ffe9bf', x, h - 0.03, z, 12);
    block(q, x, z, 1.75, 1.75);
  });
  if (A >= 2.2 && zk < -6) {
    const z = -4.9;
    s.at(0, 0).box(1.7, 0.5, 0.34, '#6d4a30', 0, 0.25, z).box(1.62, 0.02, 0.26, '#3a2a1c', 0, 0.505, z).box(1.74, 0.05, 0.38, '#8a5f3c', 0, 0.48, z);
    for (let i = 0; i < 13; i++) s.box(0.07, 0.5 + (i % 3) * 0.13, 0.014, i % 2 ? '#3f7a3a' : '#5f9a44', (i - 6) * 0.125, 0.72 + (i % 3) * 0.06, z + ((i * 5) % 3 - 1) * 0.07, i * 0.7, 0, ((i * 7) % 5 - 2) * 0.12);
    block(q, 0, z, 1.74, 0.38);
  }
  for (const [z, on] of [[-d * 0.22, true], [-d * 0.62, d > 4.4]] as const) if (on) { f.lamp(0, h - 0.55, z, 9); if (!rounds.length) f.glow.cyl(0.2, 0.2, 0.04, '#ffe9bf', 0, h - 0.03, z, 12); }
  for (const e of both ? [-1, 1] : [m]) f.glow.box(0.05, 0.03, -zk - 0.4, '#ffdca0', e * (w / 2 - 0.06), h - 0.05, zk / 2);
  const pair = tables.length > first ? first : 1;
  tables.forEach(([x, za, zb, full], i) => { if (i && (i < 3 || i === first)) { const z = full ? (za + zb) / 2 : zb + 0.82; for (const o of [-1, 1]) dish(s.at(0, 0), x + o * 0.2, 0.765, z + o * 0.13, ['#d9752f', '#c98a3a', '#4f7a35'][i % 3]); } });
  const t = tables[pair];
  if (t?.[3]) {
    f.person({ x: t[0] - m * 0.1, z: t[2] + 0.33, turn: Math.PI, pose: 'sit', seatY: 0.46, act: 'eat', look: { woman: true, wear: 'saree', over: 'none', head: 'bare' } });
    f.person({ x: t[0] + m * 0.15, z: t[1] - 0.3, turn: 0, pose: 'sit', seatY: 0.46, act: 'talk', look: MEN[2] });
  }
  const [bx, za, zb, full] = tables[0] ?? [m * xb, -1.25, -d + 0.1, false];
  const zc = (za + zb) / 2;
  const keeper = q.person(m * (A - 0.42), zc - 0.1, -m * HALF, { woman: false, wear: 'shirt', top: '#f4f1ea', over: 'vest', accent: '#3a2a20', head: 'bare', neck: 'tie', face: 'clean' });
  sell(q, { keeper, home: [m * (A - 0.42), zc - 0.1, -m * HALF], buyer: [m * Math.max(-0.35, A - 0.55), Math.min(-0.7, zc + 0.75)], goods: ['paneer', 'chow', 'thali', 'machh', 'egg', 'pizza', 'coffee'], way: 'serve', hello: ['Please take the booth. What shall I bring?', 'आइए, केबिन में बैठिए! क्या लाऊँ?'], label: ['Eat with the family', 'परिवार के साथ खाइए'], from: () => (kitchen ? [m * (A >= 1.6 ? A - 0.9 : 0), zk + 0.65] : [0, -d + 0.55]), desk: [bx, 0.77, zc], seat: full ? [bx, za - 0.3, 0.46, bx, zb + 0.3] : [bx, zb + 0.33, 0.46, bx, zb + 1.3], r: 1.7 });
};

/** A steel plate with rice, bread and two bowls. */
function thali(s: Stock, x: number, y: number, z: number, i: number): void {
  s.rod(0.165, 0.014, '#d9dee0', x, y + 0.008, z, 11, 1.06).rod(0.055, 0.04, '#f8f4e8', x - 0.03, y + 0.034, z + 0.05, 6, 0.5).rod(0.062, 0.012, '#d9b27a', x + 0.075, y + 0.022, z + 0.03, 7);
  for (let k = 0; k < 2; k++) s.rod(0.038, 0.034, ['#d8a03a', '#4f7a35', '#b8502f', '#f3efe2'][(i + k * 2 + 1) % 4], x + (k - 0.5) * 0.11, y + 0.03, z - 0.09, 6, 1.1);
}

/** Thali hall: long shared tables with benches, big lidded pots at the back, a wash basin with a mirror. */
export const thaliHall: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#d6e6d2', '#d2e2ea', '#f0dcc4']), dado: '#3f8a86', floor: 'mosaic', ceiling: '#f6f7f1' });
  const deep = d > 3.5;
  const kw = deep ? Math.min(w - 1.05, 4.2) : Math.max(1.15, Math.min(w * 0.5, 2.4));
  const kz = -d + (deep ? 1.2 : 0.86);
  const kx = m * (w / 2 - kw / 2);
  s.at(kx, kz).box(kw, 0.82, 0.46, '#f0eee6', 0, 0.41, 0).box(kw, 0.045, 0.54, STEEL, 0, 0.845, 0);
  const n = Math.round(kw / 0.36);
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) s.box(kw / n - 0.02, 0.34, 0.012, (i + k) % 2 ? '#3f8a86' : '#f8f7f2', ((i + 0.5) / n - 0.5) * kw, 0.22 + k * 0.37, 0.232);
  const pots = Math.max(2, Math.floor((kw - 0.3) / 0.52));
  for (let i = 0; i < pots; i++) {
    const [x, c] = [-kw / 2 + 0.29 + i * 0.52, i % 3 === 1 ? BRASS : '#b8bec2'];
    s.rod(0.21, 0.22, c, x, 0.98, 0, 12, 1.06).rod(0.222, 0.08, c, x, 1.13, 0, 12, 0.86);
    if (i === 1) s.rod(0.19, 0.08, '#f8f5ea', x, 1.18, 0, 10, 0.4).box(0.016, 0.34, 0.016, '#8d9296', x + 0.09, 1.3, 0.02, 0, 0.3, -0.4);
    else s.rod(0.205, 0.07, '#d3d8da', x, 1.2, 0, 12, 0.35).box(0.06, 0.03, 0.03, '#23262a', x, 1.25, 0);
  }
  const spare = kw - 0.06 - pots * 0.52;
  if (spare > 0.24) pile(s, kw / 2 - spare / 2 - 0.02, 0.87, 0, 0.13, 0.24);
  steam(q, [[kx - kw / 2 + 0.81, 1.22, kz], [kx - kw / 2 + 0.29, 1.24, kz]]);
  f.solid(kx - kw / 2, -d, kx + kw / 2, kz + 0.27);
  const W = Math.min(kw, 2.6, (h - 1.55) * 2);
  board(q, 'thali', [['सादी थाली', 'Plain thali ₹70'], ['लिट्टी चोखा', 'Litti chokha ₹40'], ['धुस्का, छोला', 'Dhuska, chickpeas ₹35'], ['मछली भात', 'Fish and rice ₹110'], ['दाल-भात दोबारा मुफ़्त', 'Second helping free']], '#f7f3e2', '#a81f18', W, kx, 1.5 + W / 4, -d + 0.03);

  const seats: [x: number, z: number, e: Side, tx: number][] = [];
  const line = (x: number, za: number, zb: number, sides: Side[]): void => {
    const [L, z] = [za - zb, (za + zb) / 2];
    if (L < 0.7) return;
    s.at(0, 0).box(0.46, 0.04, L, '#dfe4e2', x, 0.745, z).box(0.42, 0.05, L - 0.04, '#7a8a8a', x, 0.705, z);
    const legs = Math.max(2, Math.round(L / 1.5) + 1);
    for (let i = 0; i < legs; i++) { const lz = z + (i / (legs - 1) - 0.5) * (L - 0.24); s.box(0.36, 0.05, 0.05, '#5f6f6f', x, 0.05, lz).box(0.05, 0.7, 0.05, '#5f6f6f', x, 0.36, lz); for (const e of sides) s.box(0.22, 0.42, 0.05, '#6d4a30', x + e * 0.44, 0.21, lz); }
    const places = Math.max(1, Math.floor(L / 0.64));
    for (const e of sides) {
      s.box(0.28, 0.05, L, '#a8743f', x + e * 0.44, 0.445, z);
      for (let i = 0; i < places; i++) seats.push([x + e * 0.44, za - ((i + 0.5) / places) * L, e, x]);
    }
    for (let i = 0; i < Math.max(1, Math.floor(L / 1.4)); i++) { const jz = za - 0.64 - i * 1.4; if (jz > zb + 0.1) s.rod(0.062, 0.17, STEEL, x, 0.85, jz, 8, 0.75).rod(0.05, 0.05, '#d3d8da', x, 0.955, jz, 8, 1.3).box(0.014, 0.13, 0.014, '#aab0b4', x, 0.87, jz - 0.085); }
    const [lo, hi] = [Math.min(0, ...sides) * 0.58, Math.max(0, ...sides) * 0.58];
    f.solid(x + Math.min(lo, -0.23), zb, x + Math.max(hi, 0.23), za);
  };
  const end = deep ? kz + 1.2 : -d + 0.1;
  const own = -m as Side;
  if (w >= 5 && deep) {
    const cols = w >= 7.6 ? 3 : 2;
    for (let a = 0; a < cols; a++) { const x = cols === 2 ? (a ? 1 : -1) * m * Math.max(1.32, w / 4) : (a - 1) * (w / 2 - 1.25) * m; line(x, Math.abs(x) - 0.58 > 1.12 ? FRONT : cols === 3 ? -2 : -1.3, end, [m, own]); }
  } else {
    const start = w / 2 - 0.84 > 1.12 ? FRONT : -1.28;
    line(own * (w / 2 - 0.24), start, end, [m]);
    if (deep && w >= 3.3) line(m * (w / 2 - 0.24), start, end, [own]);
  }
  const mine = seats.reduce((best, [x, z], i) => (z < -1.2 && (best < 0 || Math.abs(x) < Math.abs(seats[best][0]) - 0.05) ? i : best), -1);
  const crowd = [MEN[1], { woman: true, wear: 'saree', over: 'none', head: 'bare' } as const, MEN[3], MEN[0]].slice(0, d > 6 || w > 6.5 ? 2 : 3);
  let guests = 0;
  seats.forEach(([x, z, e, tx], i) => {
    if (i === mine) return;
    const sit = guests < crowd.length && z < -1.4 && i % 3 === 1 && Math.abs(i - mine) > 1;
    if (sit || (i * 7) % 10 < Math.min(4, 80 / seats.length)) { thali(s.at(0, 0), tx + e * 0.06, 0.767, z, i); s.rod(0.03, 0.09, STEEL, tx + e * 0.12, 0.81, z - 0.24, 6, 1.2); }
    if (sit) { f.person({ x, z, turn: e * HALF, pose: 'sit', seatY: 0.46, act: guests % 3 === 2 ? 'talk' : 'eat', look: crowd[guests] }); guests++; }
  });
  if (deep) {
    const x = own * (w / 2 - 0.5);
    q.back(x).box(0.8, 1.5, 0.012, '#eef4f2', 0, 1.25, 0.008).box(0.56, 0.66, 0.03, '#6d4a30', 0, 1.62, 0.02).box(0.48, 0.58, 0.034, '#bfdbe6', 0, 1.62, 0.022).box(0.1, 0.5, 0.036, '#dcecf2', -0.08, 1.62, 0.022, 0, 0, -0.2);
    s.box(0.52, 0.16, 0.38, '#fbfbf8', 0, 0.8, 0.21).box(0.42, 0.02, 0.28, '#cfdadd', 0, 0.875, 0.22).rod(0.09, 0.72, '#f1f1ec', 0, 0.36, 0.17, 8, 1.2).rod(0.014, 0.16, STEEL, 0, 0.97, 0.06, 5).rod(0.014, 0.13, STEEL, 0, 1.04, 0.12, 5, 1, HALF).box(0.08, 0.03, 0.055, '#d14f7c', 0.19, 0.89, 0.08);
    s.box(0.34, 0.02, 0.03, '#8d9296', 0.0, 1.2, 0.05).box(0.2, 0.4, 0.02, '#d9553a', 0.24, 1.0, 0.05).box(0.2, 0.05, 0.024, '#f0e8d4', 0.24, 0.88, 0.05);
    block(q, x, -d + 0.2, 0.55, 0.4);
    const t = q.side(own, -d + 1.5);
    t.box(0.5, 0.86, 0.36, '#c9ced1', 0, 0.95, 0.19).box(0.52, 0.05, 0.38, '#8d9296', 0, 1.4, 0.19).box(0.46, 0.5, 0.3, '#5f6f6f', 0, 0.26, 0.19).box(0.4, 0.03, 0.16, '#8d9296', 0, 0.56, 0.42);
    for (const e of [-1, 1]) t.rod(0.016, 0.08, '#e0b45a', e * 0.12, 0.7, 0.4, 5, 1, HALF).box(0.05, 0.015, 0.015, '#b3261e', e * 0.12, 0.72, 0.42);
    block(q, own * (w / 2 - 0.22), -d + 1.5, 0.44, 0.52);
  }
  for (const x of w > 5 ? [-w * 0.25, w * 0.25] : [0]) f.fan(x, -d * 0.5, x > 0 ? 0.8 : 0.7, '#e8e4d8');
  for (const e of [-1, 1] as const) q.side(e, -d / 2).box(d - 0.1, 0.05, 0.012, '#b8502f', 0, 1.22, 0.006);
  if (d > 4.4) { calendar(q.side(m, -d * 0.4), 0, 1.75, 0.012, r); q.side(own, -d * 0.36).box(0.9, 0.62, 0.02, '#6d4a30', 0, 1.75, 0.012).box(0.82, 0.54, 0.024, '#f0d9a8', 0, 1.75, 0.012).box(0.82, 0.2, 0.028, '#5f8a4a', 0, 1.58, 0.012).box(0.2, 0.2, 0.027, '#8a7a5a', -0.12, 1.7, 0.012, 0, 0, HALF / 2).box(0.3, 0.3, 0.026, '#a08c6a', 0.14, 1.68, 0.012, 0, 0, HALF / 2); }
  for (const [x, z] of w > 5 ? [[-w * 0.25, -d * 0.3], [w * 0.25, -d * 0.3], [0, -d * 0.68]] : [[0, -d * 0.36], ...(d > 4.5 ? [[0, -d * 0.74]] : [])]) f.tube(x, h - 0.14, z, HALF, 8);
  const served = deep || w - kw > 1.6;
  if (served) f.person({ x: kx + m * kw * 0.12, z: -d + (deep ? 0.5 : 0.36), turn: Math.PI, act: 'stir', look: { woman: false, wear: 'shirt', over: 'apron', head: 'gamcha', neck: 'none', face: 'moustache' } });
  const [sx, sz, se, tx] = seats[mine] ?? seats[0] ?? [own * (w / 2 - 0.68), -1.6, m, own * (w / 2 - 0.24)];
  const hx = sx + se * 0.62;
  const home: [number, number, number] = served ? [hx, sz - 0.3, se * HALF] : [kx, -d + 0.36, Math.PI];
  const keeper = q.person(...home, { woman: false, wear: 'shirt', over: served ? 'vest' : 'apron', head: 'bare', neck: 'gamcha', face: 'clean' });
  sell(q, { keeper, home, buyer: [hx, Math.min(-0.8, sz + 0.6)], goods: ['thali', 'litti', 'dhuska', 'machh', 'egg', 'dahi'], way: 'serve', hello: ['Sit anywhere on the bench. Thali?', 'कहीं भी बैठ जाइए! थाली लगा दें?'], label: ['Sit down to eat', 'बैठकर खाइए'], from: () => (served ? [Math.min(kx + kw / 2 - 0.3, Math.max(kx - kw / 2 + 0.3, hx)), kz + (deep ? 0.7 : 0.6)] : [kx + m * 0.25, -d + 0.36]), desk: [tx, 0.77, sz], seat: [sx, sz, 0.46, tx - se * 0.05, sz], r: 1.7 });
};
