import * as THREE from 'three';
import { sell } from '../deal';
import { basket, counter, digital, jars, rack, sack, strings, switches, type Fill, type Shop } from '../parts';
import { flame, keeperLook } from '../plans';
import { pick, STEEL, Stock, WOOD, type R } from '../stock';
import { block, board, BRASS, FRONT, HALF, MEN, perch, tubes, type Plan } from './foodKit';

const CRUST = ['#c98f4a', '#b5762f', '#d9a860'] as const;
const ICING = ['#f0b8c6', '#7a4a32', '#fbf7ee', '#e8909c', '#f2d25a', '#b8dcd0'] as const;

/** A brick oven with an arched, glowing mouth and a chimney; its front faces the room. */
function oven(q: Shop, x: number, W: number, D: number): void {
  const { s, f, d, h, m } = q;
  const [z, H, mw] = [-d + D, 1.42, Math.min(0.66, W * 0.46)];
  const [R, y] = [mw / 2, 1.0];
  s.at(0, 0).box(W, H, D, '#a4523a', x, H / 2, -d + D / 2).box(W + 0.08, 0.08, D + 0.05, '#7f3d2b', x, H, -d + D / 2 + 0.02);
  for (let k = 0; k < 9; k++) {
    const cy = 0.155 * (k + 1);
    if (cy < H) s.box(W + 0.006, 0.012, D + 0.006, '#cba88c', x, cy, -d + D / 2);
    for (let i = 0; i < Math.floor(W / 0.27); i++) { const bx = x - W / 2 + (i + (k % 2 ? 0.5 : 1)) * 0.27; if (bx < x + W / 2 - 0.04) s.box(0.012, 0.143, 0.008, '#cba88c', bx, cy - 0.077, z + 0.002); }
  }
  s.box(mw + 0.44, 0.09, 0.26, '#978d7d', x, y - 0.3, z + 0.1).box(mw + 0.1, 0.24, 0.02, '#231510', x, y - 0.135, z + 0.012).rod(R + 0.05, 0.02, '#231510', x, y - 0.02, z + 0.012, 20, 1, HALF);
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; s.box(0.115, 0.17, 0.07, i % 2 ? '#b8613f' : '#8f4630', x + Math.cos(a) * (R + 0.12), y - 0.02 + Math.sin(a) * (R + 0.12), z + 0.02, 0, 0, a - HALF); }
  f.glow.cyl(R, R, 0.01, '#e8641c', 0, 0, 0, 20, [HALF, 0, 0], [x, y - 0.02, z + 0.026]).box(mw, 0.22, 0.012, '#e8641c', x, y - 0.13, z + 0.026).cyl(R * 0.68, R * 0.68, 0.01, '#ffa53c', 0, 0, 0, 18, [HALF, 0, 0], [x, y - 0.07, z + 0.033]).box(mw * 0.8, 0.07, 0.014, '#ffd98a', x, y - 0.2, z + 0.036);
  for (let i = 0; i < 4; i++) s.box(0.12, 0.07, 0.03, '#7a4a22', x + (i - 1.5) * mw * 0.21, y - 0.17, z + 0.045);
  s.box(0.42, 0.26, 0.02, '#1d1410', x, 0.3, z + 0.01).box(0.5, 0.04, 0.05, '#7f3d2b', x, 0.45, z + 0.02);
  for (let i = 0; i < 3; i++) s.rod(0.035, 0.36, '#6d4a30', x + (i - 1) * 0.1, 0.22 + (i % 2) * 0.04, z + 0.12, 7, 1, HALF);
  flame(q, x - 0.06, 0.3, z + 0.03, 1.5);
  flame(q, x + 0.09, 0.28, z + 0.03, 1.1);
  const cx = x + m * (W / 2 - 0.34);
  s.box(0.5, h - H, 0.44, '#96492f', cx, (h + H) / 2, -d + 0.24).box(0.56, 0.07, 0.5, '#7f3d2b', cx, H + 0.1, -d + 0.26).box(0.3, h - H - 0.3, 0.012, '#5a3324', cx, (h + H) / 2 + 0.1, -d + 0.466);
  f.lamp(x, y + 0.1, z + 0.55, 6);
  block(q, x, -d + D / 2, W, D + 0.04);
}
/** A tall trolley full of baking trays: buns and rusk by turns. */
function trolley(q: Shop, x: number, z: number, turn: number): void {
  const { s, r } = q;
  s.at(x, z, turn);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.03, 1.72, 0.03, '#8d9296', a * 0.29, 0.94, b * 0.23).rod(0.045, 0.03, '#1d1d1f', a * 0.29, 0.045, b * 0.23, 8, 1, 0, HALF);
  s.box(0.62, 0.03, 0.03, '#8d9296', 0, 1.8, 0.23).box(0.62, 0.03, 0.03, '#8d9296', 0, 1.8, -0.23);
  for (let k = 0; k < 8; k++) {
    const y = 0.16 + k * 0.205;
    s.box(0.57, 0.018, 0.47, '#5f666a', 0, y, 0).box(0.57, 0.03, 0.012, '#8d9296', 0, y + 0.012, 0.235);
    if (k % 3 === 1) for (let i = 0; i < 10; i++) s.box(0.04, 0.075, 0.4, i % 2 ? '#d9a860' : '#c98a3a', (i - 4.5) * 0.054, y + 0.047, 0, 0, 0, 0.16);
    else for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) s.box(0.125, 0.07, 0.135, pick(r, CRUST), (a - 1.5) * 0.132, y + 0.044, (b - 1) * 0.145).box(0.1, 0.02, 0.11, '#dcae6a', (a - 1.5) * 0.132, y + 0.086, (b - 1) * 0.145);
  }
  block(q, x, z, 0.6, 0.6);
}

/** A round pizza: crust, sauce, cheese and toppings. */
const pie = (s: Stock, x: number, y: number, z: number, size: number, turn = 0): void => {
  s.rod(size, 0.02, '#d9a860', x, y + 0.01, z, 14).rod(size * 0.86, 0.008, '#c8452a', x, y + 0.022, z, 14).rod(size * 0.78, 0.008, '#f0c85a', x, y + 0.027, z, 12);
  for (let i = 0; i < 7; i++) { const [a, k] = [turn + i * 0.9, i % 2 ? 0.55 : 0.26]; s.rod(size * 0.14, 0.008, i % 3 ? '#b8321f' : '#4f7a35', x + Math.cos(a) * size * k, y + 0.032, z + Math.sin(a) * size * k, 7); }
};

/** Baking house: the brick oven burns at the back, a baker kneads at the flour table, bread is sold off a side table. */
export const bakeHouse: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const pizza = /pizza/i.test(f.plan.place?.name ?? '');
  f.look({ wall: pick(r, ['#d9bd9a', '#cdbfa6', '#d8b096']), dado: '', floor: 'red', ceiling: '#a08c74', tint: '#cdbfae' });
  const [deep, along] = [d >= 4, d >= 2.9];
  const [W, D] = [w < 3.3 ? 1.05 : Math.min(2.05, w * 0.42), d >= 4.2 ? 1.2 : d > 3 ? 0.95 : 0.7];
  const ox = m * (w / 2 - W / 2 - 0.04);
  oven(q, ox, W, D);
  const tw = deep ? Math.min(1.5, w * 0.42) : 1.05;
  const [tx, tz, bz] = deep ? [m * Math.max(w / 2 - tw / 2 - 0.55, tw / 2 + 0.1), -d + D + 1.35, -d + D + 0.72] : [m * (w / 2 - W - 0.24 - tw / 2), -d + 0.98, -d + 0.42];
  if (deep || (along && w >= 3.3)) {
    s.at(tx, tz).box(tw, 0.07, 0.66, '#b98f5a', 0, 0.8, 0).box(tw - 0.1, 0.1, 0.56, '#8f6a42', 0, 0.72, 0).box(tw - 0.12, 0.03, 0.5, '#8f6a42', 0, 0.22, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.08, 0.76, 0.08, '#7a5233', a * (tw / 2 - 0.08), 0.38, b * 0.25);
    s.box(tw * 0.62, 0.006, 0.44, '#f8f4ea', 0.03, 0.839, 0, 0.12).ball(0.15, '#f3e7cd', -0.02, 0.87, -0.06, 0.55, 1.3);
    if (pizza) pie(s, -tw / 2 + 0.22, 0.842, 0.14, 0.15);
    else for (let i = 0; i < 6; i++) s.rod(0.055, 0.06, '#f3e7cd', -tw / 2 + 0.16 + (i % 3) * 0.125, 0.865, 0.1 + Math.floor(i / 3) * 0.12, 8, 0.5);
    s.rod(0.035, 0.42, '#c9a06a', tw / 2 - 0.28, 0.875, 0.18, 8, 1, 0, HALF, 0.4).rod(0.13, 0.12, STEEL, tw / 2 - 0.2, 0.895, -0.14, 10, 1.25).rod(0.14, 0.02, '#fbf8ee', tw / 2 - 0.2, 0.95, -0.14, 10);
    for (let i = 0; i < 2; i++) s.box(0.5, 0.17, 0.34, i ? '#f1ead6' : '#e4dac0', (i - 0.5) * 0.24, 0.32 + i * 0.17, 0, i * 0.15).box(0.2, 0.1, 0.345, '#2d6aa8', (i - 0.5) * 0.24, 0.32 + i * 0.17, 0, i * 0.15);
    block(q, tx, tz, tw, 0.68);
    f.person({ x: tx - 0.02, z: bz, turn: Math.PI, act: 'stir', look: { woman: false, wear: 'dhoti', top: '#f0ece2', over: 'apron', head: 'gamcha', neck: 'none', face: 'moustache' } });
    s.at(0, 0);
    for (let i = 0; i < 6; i++) s.rod(0.05 + r() * 0.12, 0.004, '#f1e8d6', Math.max(-w / 2 + 0.18, Math.min(w / 2 - 0.18, tx + (r() - 0.5) * tw * 1.2)), 0.004, tz + 0.45 + r() * 0.35, 8);
  }
  const px = ox - m * (W / 2 + 0.12);
  if (along) s.at(0, 0).rod(0.017, 1.7, '#a07c50', px, 0.93, -d + 0.16, 6, 1, -0.08).box(0.24, 0.36, 0.016, '#b98f5a', px, 1.86, -d + 0.08, 0, -0.08);

  const L = along ? Math.min(1.7, d - 2.15) : Math.min(1.3, w - W - 0.32);
  const [sx, sz] = along ? [-m * (w / 2 - 0.25), -1.25 - L / 2] : [-m * (w / 2 - L / 2 - 0.02), -1.47];
  const own = -m as 1 | -1;
  const pen = (): Stock => (along ? q.side(own, sz) : s.at(sx, sz - 0.25));
  const t = pen();
  const lx = (o: number): number => m * o;
  t.box(L, 0.06, 0.5, '#a07c50', 0, 0.74, 0.25).box(L - 0.04, 0.5, 0.02, pick(r, ['#c8583a', '#3f7a6a', '#d9a03a']), 0, 0.46, 0.47).box(L - 0.04, 0.05, 0.022, '#f4ecd6', 0, 0.3, 0.472);
  for (const e of [-1, 1]) t.box(0.06, 0.72, 0.42, '#7a5233', e * (L / 2 - 0.06), 0.36, 0.24);
  const loaves = Math.max(2, Math.floor((L * 0.45) / 0.15));
  if (pizza) {
    for (let k = 0; k < 6; k++) t.box(0.34, 0.036, 0.34, k % 2 ? '#d8b98a' : '#e6cda4', lx(L / 2 - 0.2), 0.79 + k * 0.038, 0.24, (k % 3 - 1) * 0.05).box(0.16, 0.037, 0.16, '#c8362c', lx(L / 2 - 0.2), 0.7905 + k * 0.038, 0.24, (k % 3 - 1) * 0.05);
    if (L > 1.25) pie(t.box(0.36, 0.012, 0.36, '#e6cda4', lx(L / 2 - 0.6), 0.777, 0.25), lx(L / 2 - 0.6), 0.783, 0.25, 0.165, 0.4);
  } else for (let i = 0; i < loaves; i++) for (let k = 0; k < 2; k++) if (k === 0 || i % 3 !== 2) t.box(0.125, 0.11, 0.3, pick(r, CRUST), lx(L / 2 - 0.12 - i * 0.15), 0.83 + k * 0.115, 0.24).box(0.128, 0.06, 0.16, ['#f4ecd6', '#e8b0a0', '#f2d98a'][i % 3], lx(L / 2 - 0.12 - i * 0.15), 0.83 + k * 0.115, 0.24);
  t.rod(0.19, 0.12, '#a5814e', lx(-L / 2 + 0.24), 0.83, 0.25, 12, 1.25);
  for (let i = 0; i < 9; i++) t.rod(0.066, 0.07, CRUST[i % 3], lx(-L / 2 + 0.24) + Math.cos(i * 0.9) * (i < 7 ? 0.14 : 0.04), 0.905 + (i < 7 ? 0 : 0.06), 0.25 + Math.sin(i * 0.9) * (i < 7 ? 0.14 : 0.04), 8, 0.6);
  if (L > 1.25) { t.rod(0.09, 0.22, '#d9a860', lx(-0.02), 0.88, 0.12, 10).rod(0.075, 0.04, '#c8362c', lx(-0.02), 1.01, 0.12, 10); s.at(0, 0); if (along) digital(q, sx - m * 0.02, 0.77, sz + 0.26); }
  if (h > 2.6 && along) { const n = Math.max(2, Math.floor(L / 0.32)); pen().box(L, 0.03, 0.28, '#8f6a42', 0, 1.42, 0.15).box(L, 0.03, 0.28, '#8f6a42', 0, 1.8, 0.15); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * L; jars(s, x, 1.435, 0.15, 0.27, 0.3, r, i); s.box(0.24, 0.2, 0.22, i % 2 ? '#d9b27a' : '#e8dcc0', x, 1.92, 0.15).box(0.14, 0.08, 0.225, '#b8402f', x, 1.92, 0.15); } }
  if (along) block(q, sx, sz, 0.5, L); else block(q, sx, sz, L, 0.5);
  const side = w / 2 - 0.72 > 1.12;
  if (deep) trolley(q, own * (w / 2 - 0.36), -d + 0.34, 0);
  else if (side && d > 2.9) trolley(q, m * (w / 2 - 0.36), -0.96, 0);
  if (d > 4.45 && side) {
    s.at(m * (w / 2 - 0.38), -1.08);
    for (let k = 0; k < 7; k++) s.box(0.6, 0.17, 0.42, k % 2 ? '#f1ead6' : '#e4dac0', 0, 0.09 + Math.floor(k / 2) * 0.17, (k % 2) * 0.44 - 0.22 - (k > 5 ? -0.2 : 0), (k % 3) * 0.05 - 0.04).box(0.24, 0.1, 0.425, '#2d6aa8', 0, 0.09 + Math.floor(k / 2) * 0.17, (k % 2) * 0.44 - 0.22 - (k > 5 ? -0.2 : 0), (k % 3) * 0.05 - 0.04);
    f.solid(m * (w / 2), -1.52, m * (w / 2 - 0.68), -0.64);
    const pegs = q.side(m, -1.4).box(1.5, 0.06, 0.03, '#7a5233', 0, 1.86, 0.015);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.3;
      pegs.box(0.025, 0.025, 0.09, '#5a3d2a', x, 1.85, 0.06);
      if (i % 2) pegs.box(0.27, 0.36, 0.025, '#f4efe2', x, 1.4, 0.05).box(0.15, 0.2, 0.025, '#f4efe2', x, 1.68, 0.05).box(0.28, 0.025, 0.03, '#b8402f', x, 1.55, 0.052);
      else pegs.rod(0.13 - i * 0.012, 0.05, '#8d9296', x, 1.7, 0.05, 12, 1.12, HALF).rod(0.1 - i * 0.012, 0.01, '#5f666a', x, 1.7, 0.079, 12, 1, HALF);
    }
    if (w > 4.4) {
      const boy = f.person({ x: own * (w / 2 - 1.12), z: -d + 0.5, turn: m * HALF, act: 'carry', look: { ...MEN[0], face: 'clean', scale: 0.94 } });
      const tray = new Stock().box(0.44, 0.02, 0.36, '#5f666a', 0, 0, -0.1);
      for (let i = 0; i < 6; i++) tray.box(0.12, 0.07, 0.14, CRUST[i % 3], (i % 3) * 0.135 - 0.135, 0.045, Math.floor(i / 3) * 0.16 - 0.18);
      boy.hold(tray.mesh());
    }
  }
  const by = Math.min(2.05, h - 0.45);
  const bw = Math.min(1.7, w - W - 0.5, (h - by - 0.05) * 4);
  if (bw > 0.8) board(q, pizza ? 'pizza' : 'bake', pizza ? [['गरम पिज़्ज़ा', 'Pizza ₹149'], ['गरम पैटीज़', 'Hot patty ₹20'], ['ताज़ी ब्रेड', 'Bread ₹45'], ['कॉफ़ी', 'Coffee ₹30']] : [['ताज़ी ब्रेड', 'Bread ₹45'], ['रस्क', 'Rusk ₹40'], ['नानखटाई', 'Nankhatai ₹60'], ['गरम पैटीज़', 'Hot patty ₹20']], '#5a2f1f', '#fbe3b4', bw, own * (w / 2 - Math.max(0.08, (w - W - 0.34 - bw) / 2) - bw / 2), by, -d + 0.03);
  tubes(q, -Math.min(1.7, d * 0.45), 8);
  const home: [number, number, number] = along ? [own * (w / 2 - 0.42), sz - L / 2 - 0.34, Math.PI] : [sx, -d + 0.34, Math.PI];
  const keeper = q.person(...home, { woman: r() < 0.5, over: 'sweater', head: 'bare' });
  sell(q, { keeper, home, buyer: along ? [own * (w / 2 - 0.98), Math.max(sz, -1.7)] : [sx, -0.8], goods: pizza ? ['pizza', 'patty', 'loaf', 'coffee'] : ['loaf', 'toast', 'cookie', 'patty', 'cake'], way: 'fetch', hello: ['Straight out of the oven. How many?', 'भट्ठी से अभी निकला है! कितने दें?'], label: pizza ? ['Order a pizza', 'पिज़्ज़ा मँगवाइए'] : ['Buy fresh bread', 'ताज़ी ब्रेड लीजिए'], from: (i) => (deep ? (i % 2 ? [own * (w / 2 - 0.75), -d + 1.0] : [px, -d + D + 0.45]) : [home[0] + m * 0.12 * (i % 2), Math.max(-d + 0.34, home[1] - 0.15)]), desk: [sx, 0.79, sz], r: 1.6 });
};

/** A round cake with a band of cream and a cherry. */
function cake(s: Stock, x: number, y: number, z: number, R: number, i: number): void {
  s.rod(R, R * 0.8, ICING[i % 6], x, y + R * 0.4, z, 10).rod(R * 1.04, R * 0.2, ICING[(i + 2) % 6], x, y + R * 0.8, z, 10, 0.94).box(R * 0.3, R * 0.3, R * 0.3, '#c8202c', x, y + R * 1.02, z, 0.7);
}
const pastries: Fill = (s: Stock, x: number, y: number, z: number, w: number, h: number, r: R, i: number) => {
  if (i % 2) { const R = w * 0.36; s.rod(R, h * 0.34, ICING[(i + Math.floor(r() * 6)) % 6], x, y + h * 0.17, z, 9).rod(R * 1.04, 0.022, '#fbf7ee', x, y + h * 0.35, z, 9); return; }
  for (const a of [-1, 1]) s.box(w * 0.34, h * 0.26, 0.2, ICING[(i + 1) % 6], x + a * w * 0.21, y + h * 0.13, z).box(w * 0.345, 0.014, 0.204, a > 0 ? '#fbf7ee' : '#7a4a32', x + a * w * 0.21, y + h * 0.27, z);
};

/** Cake house: a round lit tower of cakes, a counter bent round the corner, a birthday corner under a balloon arch. */
export const cakeHouse: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const [pink, trim, candy] = pick(r, [['#fbdfe6', '#d1668a', '#f0a9bd'], ['#e6dcf4', '#8a6ab0', '#c3ace4'], ['#d9f0ea', '#3f9a8a', '#93d3c0']] as const);
  f.look({ wall: pink, dado: '', floor: 'marble', ceiling: '#fffdf8', tint: '#cfc4c0' });
  const small = w < 2.9 || d < 2.9;
  const own = -m as 1 | -1;
  const C = small ? 0 : Math.min(1.75, w * 0.5, d - 1.45);
  const cw = Math.min(1.5, w * 0.5);
  const [ax, az] = [m * (w / 2 - 0.07), -d + 0.07];
  const K = C * Math.SQRT1_2;
  const [deskX, deskZ] = small ? [m * (w / 2 - cw / 2 - 0.02), Math.min(-1.42, -d + 0.95)] : [ax - m * K, az + K];
  if (small) { counter(q, s.at(deskX, deskZ), cw, 0.36, 1.02, 'glass', trim, pastries); block(q, deskX, deskZ, cw, 0.36); }
  else {
    const n = C > 1.5 ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * HALF;
      const [x, z] = [ax - m * Math.sin(a) * C, az + Math.cos(a) * C];
      counter(q, s.at(x, z, -m * a), 2 * (C + 0.18) * Math.sin(HALF / n / 2) + 0.01, 0.4, 1.02, 'glass', trim, pastries);
      block(q, x, z, 0.44, 0.44);
    }
    s.at(0, 0);
    for (const [a, i] of [[0.32, 1], [1.25, 3]] as const) { const [x, z] = [ax - m * Math.sin(a) * C, az + Math.cos(a) * C]; s.rod(0.05, 0.1, STEEL, x, 1.08, z, 8).rod(0.17, 0.016, '#fbfbf8', x, 1.135, z, 14); cake(s, x, 1.143, z, 0.12, i); }
    const wall = q.side(m, -d + 0.05 + (C - 0.3) / 2);
    for (const y of [1.45, 1.85]) { wall.box(C - 0.3, 0.03, 0.24, '#fbfbf8', 0, y, 0.13).box(C - 0.3, 0.05, 0.02, trim, 0, y, 0.25); for (let i = 0; i < Math.floor((C - 0.3) / 0.28); i++) { const x = (i + 0.5) * 0.28 - (C - 0.3) / 2; wall.box(0.23, 0.15, 0.2, ['#fbf7ee', '#f0b8c6', '#f2d25a'][(i + (y > 1.5 ? 1 : 0)) % 3], x, y + 0.09, 0.13).box(0.235, 0.025, 0.03, trim, x, y + 0.12, 0.13).box(0.03, 0.155, 0.205, trim, x, y + 0.09, 0.13); } }
  }
  s.at(0, 0);
  digital(q, deskX, 1.035, deskZ);

  const room = small ? w - cw - 0.1 : w - C - 0.2;
  const party = room > 2.85 && h > 2.4;
  const T = room < 1.6 ? Math.min(0.42, room * 0.32) : small ? 0.48 : 0.56;
  const [cx, cz] = small ? [party ? m * (w / 2 - cw - 0.2 - T) : own * (w / 2 - T - 0.12), -d + T + 0.1] : party ? (d > 4.3 ? [own * 0.28, -d + 1.5] : [m * (w / 2 - C - 0.2 - T - 0.02), -d + T + 0.06]) : [own * (w / 2 - T - 0.16), -d + T + 0.16];
  const tiers: [number, number, number][] = [[T, 0.5, T < 0.45 ? 6 : 8], [T * 0.76, 0.93, T < 0.45 ? 5 : 6], [T * 0.5, 1.3, 3]];
  s.at(0, 0).rod(T * 0.92, 0.44, '#fbfbf8', cx, 0.24, cz, 20).rod(T * 0.94, 0.06, trim, cx, 0.05, cz, 20).rod(0.045, 1.2, '#e0b45a', cx, 1.0, cz, 8);
  tiers.forEach(([R, y, k], t) => {
    s.rod(R, 0.03, '#fbfbf8', cx, y, cz, 20).rod(R + 0.012, 0.018, '#e0b45a', cx, y - 0.012, cz, 20);
    f.glow.cyl(R * 0.97, R * 0.97, 0.008, '#fff1d0', cx, y - 0.026, cz, 16);
    for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2 + t * 0.4; cake(s, cx + Math.cos(a) * R * 0.72, y + 0.016, cz + Math.sin(a) * R * 0.72, Math.min(0.12, R * 0.25), i + t * 2); }
  });
  for (const [R, y, i] of [[0.17, 1.62, 2], [0.12, 1.76, 0], [0.075, 1.88, 2]] as const) s.rod(R, 0.13, ICING[i], cx, y, cz, 14).rod(R * 1.06, 0.028, i ? '#e8909c' : '#fbf7ee', cx, y - 0.055, cz, 14);
  s.rod(0.2, 0.02, '#e0b45a', cx, 1.55, cz, 14).rod(0.03, 0.05, '#c8202c', cx, 1.965, cz, 6, 0.4);
  block(q, cx, cz, T * 1.75, T * 1.75);

  if (party) {
    const [bx, A] = [own * (w / 2 - 0.92), 0.76];
    const top = Math.min(h - 0.28, 2.32);
    const t = q.back(bx);
    for (let i = 0; i < 15; i++) t.box(0.1, 1.85, 0.012, i % 3 ? (i % 2 ? '#f2d27a' : '#fbeec2') : trim, (i - 7) * 0.1, 1.05, 0.02 + (i % 2) * 0.012);
    for (let i = 0; i < 15; i++) { const a = (i / 14) * Math.PI; t.ball(0.125 + (i % 3) * 0.022, [trim, '#fbf7ee', '#f2d25a', '#f0b8c6'][i % 4], Math.cos(a) * A, 1.0 + Math.sin(a) * (top - 1.0), 0.18 + (i % 2) * 0.09, 1.12); }
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) t.ball(0.135 - (k % 2) * 0.02, [trim, '#f2d25a', '#fbf7ee', '#f0b8c6'][(k + (e > 0 ? 1 : 0)) % 4], e * (A - (k % 2) * 0.05), 0.15 + k * 0.27, 0.18 + (k % 2) * 0.06, 1.12);
    t.rod(0.36, 0.03, '#fbf7ee', 0, 0.72, 0.52, 16).rod(0.37, 0.34, trim, 0, 0.55, 0.52, 16, 0.97).rod(0.05, 0.5, '#e0b45a', 0, 0.25, 0.52, 6).rod(0.22, 0.03, '#e0b45a', 0, 0.02, 0.52, 12);
    cake(s, 0, 0.735, 0.52, 0.2, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; s.box(0.014, 0.08, 0.014, i % 2 ? '#2d6aa8' : '#f2d25a', Math.cos(a) * 0.13, 0.96, 0.52 + Math.sin(a) * 0.13); f.glow.cyl(0.002, 0.012, 0.035, '#ffc860', bx + Math.cos(a) * 0.13, 1.018, -d + 0.52 + Math.sin(a) * 0.13, 5); }
    for (let i = 0; i < 2; i++) t.rod(0.055, 0.16, BRIGHTS[i], i ? 0.2 : -0.22, 0.815, 0.6, 8, 0);
    block(q, bx, -d + 0.4, 1.6, 0.8);
    board(q, 'birthday', [['जन्मदिन की', 'Happy'], ['हार्दिक बधाई', 'birthday']], '#fff6e2', '#c2375f', 1.0, bx, 1.52, -d + 0.05);
  }
  const seats: [number, number][] = [];
  const px = own * (w / 2 - 0.52);
  const last = party ? -d + 1.75 : -d + T * 2 + 0.95;
  for (let z = w / 2 - 0.95 > 1.12 ? -1.6 : -2.2; z > last && seats.length < 2; z -= 1.55) seats.push([px, z]);
  seats.forEach(([x, z], i) => {
    s.at(0, 0).rod(0.31, 0.035, '#fbfbf8', x, 0.475, z, 14).rod(0.32, 0.018, trim, x, 0.455, z, 14).rod(0.04, 0.44, '#e0b45a', x, 0.23, z, 6).rod(0.2, 0.025, '#e0b45a', x, 0.015, z, 12);
    const pouf = (p: Stock): unknown => p.rod(0.21, 0.34, i ? '#f2d25a' : trim, 0, 0.17, 0, 12, 1.06).rod(0.225, 0.05, '#fbf7ee', 0, 0.35, 0, 12);
    pouf(s.at(x, z - 0.52));
    if (i) pouf(s.at(x, z + 0.52)); else perch(q, f.play.me.human, x, z + 0.52, 0.28, pouf);
    s.at(0, 0);
    s.rod(0.1, 0.012, '#fbfbf8', x - 0.08, 0.5, z + 0.1, 10, 1.15).box(0.13, 0.035, 0.1, '#d8a452', x - 0.08, 0.525, z + 0.1, 0.5).rod(0.03, 0.08, '#7a4a2a', x + 0.12, 0.535, z - 0.06, 6, 1.2);
    f.solid(x - 0.25, z - 0.7, x + 0.25, z + (i ? 0.7 : 0.95));
    if (!i) f.person({ x, z: z - 0.52, turn: Math.PI, pose: 'sit', seatY: 0.38, act: 'eat', look: { woman: true, wear: 'salwar', over: 'none', head: 'bare' } });
    else f.person({ x, z: z + 0.52, turn: 0, pose: 'sit', seatY: 0.38, act: 'talk', look: { ...MEN[0], face: 'clean', hair: '#15110e', scale: 0.72 } });
  });
  const [SL, bands] = [d - 0.64, Math.round((d - 0.64) / 0.3)];
  for (const e of [-1, 1] as const) {
    const t = q.side(e, -0.62 - SL / 2).box(SL, 0.045, 0.03, trim, 0, 1.14, 0.015);
    for (let i = 0; i < bands; i += 2) t.box(SL / bands, 1.12, 0.003, candy, ((i + 0.5) / bands - 0.5) * SL, 0.56, 0.003);
    if (e === own && d > 3.2) for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.68;
      t.box(0.52, 0.52, 0.025, '#fbfbf8', x, 1.72, 0.014).box(0.45, 0.45, 0.03, ['#f7c6d2', '#bfdcea', '#f7e3a4'][i], x, 1.72, 0.014).box(0.25, 0.12, 0.036, ['#7a4a32', '#e8909c', '#c98f4a'][i], x, 1.66, 0.014);
      t.box(0.27, 0.04, 0.04, '#fffaf0', x, 1.735, 0.014).box(0.04, 0.05, 0.04, '#c8202c', x, 1.78, 0.014).box(0.34, 0.016, 0.04, '#e0b45a', x, 1.592, 0.014);
    }
  }
  const zs = -d * 0.42 - 0.3;
  s.at(0, 0);
  strings(q, s, -w / 2 + 0.1, w / 2 - 0.1, Math.min(h - 0.08, 2.86), zs, 0.26, (x, y, i) => { s.box(0.15, 0.15, 0.01, [trim, '#f2d25a', '#fbf7ee', '#7ac0b0'][i % 4], x, y - 0.06, zs, 0, 0, HALF / 2); });
  tubes(q, -d * 0.42, 6.5);
  const k = 0.74 * Math.SQRT1_2;
  const home: [number, number, number] = small ? [deskX, -d + 0.33, Math.PI] : [ax - m * k, az + k, Math.PI + m * 0.75];
  const keeper = q.person(...home, { woman: false, wear: 'shirt', top: '#fbf7ee', over: 'apron', head: 'bare', neck: 'none', face: 'clean' });
  const B = (C + 0.62) * Math.SQRT1_2;
  const seat = seats[0];
  sell(q, { keeper, home, buyer: small ? [deskX, deskZ + 0.7] : [ax - m * B, Math.min(-0.6, az + B)], goods: ['cake', 'pastry', 'patty', 'cookie', 'waffle', 'pizza', 'coffee'], way: 'fetch', hello: ['A birthday, or just a sweet tooth?', 'जन्मदिन है या यूँ ही मन कर गया?'], label: ['Choose a cake', 'केक देखिए'], from: (i) => (small ? [deskX + (i % 3 - 1) * cw * 0.3, -d + 0.33] : [ax - m * (0.42 + (i % 3) * 0.12), az + 0.42 + (i % 2) * 0.2]), desk: [deskX, 1.04, deskZ], seat: seat ? [seat[0], seat[1] + 0.52, 0.38, seat[0], seat[1]] : undefined, r: 1.6 });
};
const BRIGHTS = ['#2d6aa8', '#d14f7c', '#3f8a52'];

/** Two runs of a flat belt between pulleys that turn about z. */
function belt(s: Stock, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, z: number): void {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const [L, a] = [Math.hypot(dx, dy), Math.atan2(dy, dx)];
  for (const e of [-1, 1]) s.box(L, 0.012, 0.055, '#1d1d1f', (x0 + x1) / 2 - Math.sin(a) * e * (r0 + r1) * 0.5, (y0 + y1) / 2 + Math.cos(a) * e * (r0 + r1) * 0.5, z, 0, 0, a + Math.atan((e * (r1 - r0)) / L));
}
/** An electric motor on its slide rails; the shaft points along z. */
function motor(s: Stock, x: number, z: number): void {
  s.box(0.46, 0.06, 0.3, '#5f666a', x, 0.03, z).rod(0.15, 0.36, '#3f6f8f', x, 0.23, z, 14, 1, HALF).rod(0.155, 0.04, '#2c4f68', x, 0.23, z - 0.16, 14, 1, HALF).box(0.14, 0.1, 0.12, '#2c4f68', x, 0.4, z);
  for (let i = 0; i < 6; i++) s.box(0.32, 0.012, 0.26, '#35607d', x, 0.23, z, 0, 0, (i / 6) * Math.PI);
}
/** A closed, full sack lying on its side. */
function lying(s: Stock, x: number, y: number, z: number, turn: number, c: string, mark = ''): void {
  s.box(0.6, 0.15, 0.38, c, x, y + 0.1, z, turn).box(0.52, 0.2, 0.3, c, x, y + 0.1, z, turn);
  if (mark) s.box(0.24, 0.09, 0.384, mark, x, y + 0.1, z, turn);
}

/** Oil mill: a pestle turns in the iron bowl, driven by belt and motor; fresh mustard oil runs into a tub. */
export const oilMill: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#c9b07a', '#bfae8a', '#c4a878']), dado: '#6d5a38', floor: 'cement', ceiling: '#8f7f60', tint: '#d8c8a0' });
  const R = w < 2.5 || d < 2.5 ? 0.36 : w < 3.2 ? 0.42 : 0.58;
  const deep = d > 3.7;
  const [x, z] = [m * (w / 2 - R - (w < 3.2 ? 0.22 : 0.36)), -d + R + (deep ? 0.5 : 0.18)];
  const top = Math.min(h - 0.3, 2.15);
  s.at(0, 0).rod(R + 0.1, 0.46, '#a39b8c', x, 0.23, z, 18, 0.92).rod(R * 0.72, 0.4, '#4b4f52', x, 0.64, z, 18, 1.36).rod(R, 0.07, '#6a7074', x, 0.86, z, 20).rod(R * 0.9, 0.03, '#2f2417', x, 0.885, z, 18);
  for (let i = 0; i < 26; i++) { const a = i * 2.4; const e = R * 0.82 * Math.sqrt((i + 1) / 26); s.box(0.035, 0.012, 0.035, i % 3 ? '#c9a02a' : '#8a6a1e', x + Math.cos(a) * e, 0.905, z + Math.sin(a) * e, a); }
  const P = R + 0.1;
  for (const e of [-1, 1]) s.box(0.09, top, 0.12, '#2d6a4a', x + e * P, top / 2, z).box(0.2, 0.03, 0.24, '#23262a', x + e * P, 0.015, z);
  s.box(P * 2 + 0.09, 0.12, 0.14, '#2d6a4a', x, top, z).rod(0.09, 0.16, '#5f666a', x, top - 0.02, z, 12);
  const arm = new Stock().rod(0.04, top - 0.9, STEEL, 0, (top + 0.9) / 2 - 0.06, 0, 10).rod(0.085, 0.95, '#aab0b4', R * 0.34, 1.28, 0, 12, 0.8, 0, 0.42).rod(0.1, 0.1, '#5f666a', R * 0.62, 0.9, 0, 12).box(R * 0.75, 0.07, 0.09, '#c8362c', R * 0.18, 1.62, 0).box(0.05, 0.34, 0.05, '#c8362c', -R * 0.2, 1.46, 0).rod(R * 0.62, 0.05, '#c8362c', 0, top - 0.17, 0, 20).rod(R * 0.5, 0.054, '#9a2a22', 0, top - 0.17, 0, 20);
  for (let i = 0; i < 14; i++) arm.box(0.05, 0.05, 0.05, '#c8362c', Math.cos(i * 0.449) * R * 0.64, top - 0.17, Math.sin(i * 0.449) * R * 0.64, -i * 0.449);
  const mill = f.add(arm.mesh());
  mill.position.set(x, 0, z);
  const wide = w > 3.6;
  let wheel: THREE.Mesh | null = null;
  if (wide) {
    const [wx, wz, mx] = [x - m * (P + 0.3), z - 0.02, x - m * (P + 0.42)];
    s.box(0.42, 0.06, 0.06, STEEL, x - m * (P + 0.2), top, z);
    motor(s, mx, wz - 0.2);
    s.rod(0.09, 0.07, '#23262a', mx, 0.23, wz + 0.02, 12, 1, HALF);
    belt(s, mx, 0.23, 0.09, wx, top - 0.02, 0.28, wz + 0.02);
    const spokes = new Stock().rod(0.28, 0.06, '#3a3a3c', 0, 0, 0, 20, 1, HALF).rod(0.22, 0.064, '#c9b07a', 0, 0, 0, 18, 1, HALF).rod(0.06, 0.1, '#5f666a', 0, 0, 0, 10, 1, HALF);
    for (let i = 0; i < 3; i++) spokes.box(0.46, 0.05, 0.07, '#3a3a3c', 0, 0, 0, 0, 0, (i * Math.PI) / 3);
    wheel = f.add(spokes.mesh());
    wheel.position.set(wx, top - 0.02, wz + 0.02);
    block(q, mx, wz - 0.15, 0.5, 0.42);
  }
  const [ux, uz] = deep ? [x, z + R + 0.42] : [x - m * (R + 0.2), -d + 0.24];
  const [far, A] = [Math.hypot(ux - x, uz - z), Math.atan2(ux - x, uz - z)];
  const [gx, gz] = [x + Math.sin(A) * (far - 0.24), z + Math.cos(A) * (far - 0.24)];
  s.box(0.12, 0.03, 0.46, STEEL, gx, 0.56, gz, A, 0.32).box(0.16, 0.05, 0.03, '#aab0b4', x + Math.sin(A) * (R * 0.9), 0.63, z + Math.cos(A) * (R * 0.9), A);
  s.rod(0.19, 0.22, '#aab0b4', ux, 0.11, uz, 14, 1.18).rod(0.205, 0.02, '#dc9a16', ux, 0.2, uz, 14).rod(0.232, 0.015, '#8d9296', ux, 0.225, uz, 14).rod(0.009, 0.27, '#e8ac24', ux, 0.34, uz, 6);
  const drop = f.add(new Stock().ball(0.018, '#ffc83a', 0, 0, 0, 1.6).rod(0.06, 0.004, '#f0bc3a', 0, -0.012, 0, 10).mesh());
  drop.position.set(ux, 0.4, uz);
  let t = 0;
  f.tick((dt) => { t = (t + dt * 1.7) % 1; mill.rotation.y += dt * 1.5; if (wheel) wheel.rotation.z -= dt * 5; drop.position.y = 0.46 - t * t * 0.24; });
  block(q, x, z, (R + 0.12) * 2, (R + 0.08) * 2);
  block(q, ux, uz, 0.32, 0.36);

  const cw = Math.min(1.75, w < 3.2 ? w - 2 * R - 0.6 : w * 0.4);
  const cz = -Math.max(1.5, Math.min(2.35, d * 0.46));
  const cx = -m * (w / 2 - cw / 2 - 0.02);
  const own = -m as 1 | -1;
  s.at(cx, cz).box(cw, 0.06, 0.52, '#8f6a42', 0, 0.76, 0).box(cw - 0.06, 0.6, 0.03, '#a8743f', 0, 0.44, 0.22).box(cw - 0.06, 0.05, 0.035, '#6d4a30', 0, 0.44, 0.222).box(cw * 0.9, 0.012, 0.4, '#c9a24a', 0, 0.795, 0);
  for (const e of [-1, 1]) s.box(0.07, 0.74, 0.44, '#6d4a30', e * (cw / 2 - 0.06), 0.37, 0);
  const dx = own * (cw / 2 - 0.3);
  s.box(0.34, 0.1, 0.34, '#6d4a30', dx, 0.84, -0.04).rod(0.2, 0.42, '#c3c8cb', dx, 1.1, -0.04, 16).rod(0.208, 0.03, '#8d9296', dx, 1.0, -0.04, 16).rod(0.208, 0.03, '#8d9296', dx, 1.2, -0.04, 16).rod(0.17, 0.03, '#aab0b4', dx, 1.32, -0.04, 16).rod(0.018, 0.12, BRASS, dx, 0.96, 0.2, 7, 1, HALF).box(0.06, 0.014, 0.014, BRASS, dx, 0.99, 0.23);
  const rows = Math.floor((cw - 0.75) / 0.115);
  for (let i = 0; i < rows; i++) for (let k = 0; k < 2; k++) { const bx = -own * (cw / 2 - 0.12 - i * 0.115); s.rod(0.04, 0.2, i % 4 === 3 ? '#e8c04a' : '#d9951a', bx, 0.9, 0.06 - k * 0.12, 8).rod(0.016, 0.06, '#d9951a', bx, 1.02, 0.06 - k * 0.12, 6).rod(0.02, 0.025, k ? '#c8362c' : '#f4f1ea', bx, 1.055, 0.06 - k * 0.12, 6); }
  for (let i = 0; i < 3; i++) s.rod(0.03 + i * 0.012, 0.06 + i * 0.02, '#c3c8cb', dx - own * (0.32 + i * 0.1), 0.83 + i * 0.01, 0.14, 8).box(0.01, 0.12, 0.01, '#8d9296', dx - own * (0.32 + i * 0.1), 0.9 + i * 0.02, 0.1);
  block(q, cx, cz, cw, 0.52);

  const tin = (tx: number, y: number, tz: number, i: number): void => { s.box(0.24, 0.35, 0.24, i % 3 ? '#d9b04a' : '#c3c8cb', tx, y + 0.175, tz).box(0.245, 0.16, 0.245, ['#c8362c', '#3f7a45', '#f0d04a'][i % 3], tx, y + 0.18, tz).box(0.14, 0.02, 0.02, '#8d9296', tx, y + 0.36, tz); };
  s.at(0, 0);
  const line = Math.floor((d + cz - 1.0) / 0.26);
  for (let i = 0; i < line; i++) for (let k = 0; k < Math.min(4, 1 + Math.floor((line - i) * 1.2)); k++) tin(own * (w / 2 - 0.15), k * 0.355, -d + 0.16 + i * 0.26, i + k * 2);
  if (line > 0) f.solid(own * (w / 2), -d, own * (w / 2 - 0.29), -d + line * 0.26);
  if (w > 4.2 && deep) {
    const kx = own * (w / 2 - 0.86);
    s.box(1, 0.07, 0.5, WOOD[1], kx, 0.06, -d + 0.3);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 9 - i * 3; k++) s.rod(0.2, 0.05, k % 2 ? '#6a5830' : '#5a4a28', kx + (i - 0.5) * 0.46 + (k % 2) * 0.012, 0.12 + k * 0.055, -d + 0.3, 14);
    block(q, kx, -d + 0.3, 1, 0.5);
  }
  if (w / 2 - 0.62 > 1.12 && d > 2.9) {
    const gx = m * (w / 2 - 0.34);
    sack(s, gx, -0.92, 0.25, 0.5, '#3a2c18');
    for (let i = 0; i < 8; i++) s.box(0.03, 0.016, 0.03, '#c9a02a', gx + Math.cos(i * 1.7) * 0.13, 0.55, -0.92 + Math.sin(i * 1.7) * 0.13, i);
    block(q, gx, -0.92, 0.48, 0.48);
    if (d > 3.9) { lying(s, gx - m * 0.02, 0, -1.62, HALF, '#c9b48a', '#a8402c'); lying(s, gx - m * 0.02, 0.2, -1.62, HALF + 0.05, '#d3c09a'); block(q, gx, -1.62, 0.4, 0.62); f.person({ x: gx, z: -1.62, turn: m * HALF, pose: 'sit', seatY: 0.42, act: 'talk', look: { woman: false, wear: 'dhoti', over: 'shawl' } }); }
  }
  if (w / 2 - 0.62 > 1.12 && cz < -1.9) {
    const [ox, oz] = [own * (w / 2 - 0.34), -0.98];
    s.at(ox, oz).rod(0.28, 0.86, '#2d5f8f', 0, 0.43, 0, 14).rod(0.29, 0.03, '#23476b', 0, 0.29, 0, 14).rod(0.29, 0.03, '#23476b', 0, 0.58, 0, 14).rod(0.25, 0.02, '#8a5a2a', 0, 0.862, 0, 14);
    s.rod(0.02, 0.5, STEEL, 0, 1.1, 0, 6).rod(0.045, 0.1, '#c8362c', 0, 1.38, 0, 8).box(0.02, 0.02, 0.2, STEEL, 0, 1.33, 0.12).box(0.02, 0.08, 0.02, STEEL, 0, 1.3, 0.21).box(0.02, 0.2, 0.02, '#23262a', own * 0.06, 1.45, 0, 0, 0, -own * 0.6);
    block(q, ox, oz, 0.56, 0.56);
    const rail = q.side(own, -1.28).box(1.3, 0.05, 0.03, '#6d4a30', 0, 1.86, 0.015);
    for (let i = 0; i < 4; i++) rail.box(0.012, 0.1, 0.012, '#8d9296', (i - 1.5) * 0.32, 1.8, 0.05).rod(0.022, 0.13 + i * 0.012, i % 2 ? '#c3c8cb' : BRASS, (i - 1.5) * 0.32, 1.68, 0.1, 9, 4.2).rod(0.014, 0.1, '#8d9296', (i - 1.5) * 0.32, 1.57, 0.1, 6);
  }
  if (d > 4.2) {
    const wires = q.side(m, -2.42);
    wires.box(0.56, 0.7, 0.03, '#6d4a30', 0, 1.6, 0.015).box(0.22, 0.32, 0.1, '#5f666a', -0.13, 1.56, 0.08).box(0.03, 0.22, 0.03, '#c8362c', 0.01, 1.6, 0.13, 0, 0.5).box(0.17, 0.2, 0.08, '#d8d4c8', 0.16, 1.66, 0.07).rod(0.055, 0.02, '#f4f1ea', 0.16, 1.69, 0.115, 10, 1, HALF).box(0.035, h - 1.95, 0.03, '#3a3a3c', -0.13, (h + 1.95) / 2, 0.02).box(0.26, 0.07, 0.012, '#f0d04a', 0.13, 1.4, 0.034);
    const spare = q.side(m, -1.3).box(1.2, 0.05, 0.03, '#6d4a30', 0, 2.0, 0.015);
    for (let i = 0; i < 3; i++) spare.box(0.34, 0.6, 0.04, ['#8f7346', '#a08350', '#7f653c'][i], (i - 1) * 0.39, 1.67, 0.04).box(0.36, 0.16, 0.07, ['#a08350', '#8f7346', '#957a4a'][i], (i - 1) * 0.39, 1.91, 0.045).box(0.2, 0.12, 0.045, i % 2 ? '#3f7a45' : '#b8402f', (i - 1) * 0.39, 1.58, 0.04);
  }
  const W = Math.min(1.9, w - 2 * R - 0.9, (h - 1.62) * 2);
  if (W > 0.7) board(q, 'oil', [['शुद्ध सरसों तेल', 'Mustard oil ₹182'], ['पेराई, प्रति किलो', 'Pressing ₹8 a kg'], ['खली, प्रति किलो', 'Oil cake ₹32 a kg']], '#f2d98a', '#6a2a14', W, own * (w / 2 - W / 2 - 0.14), 1.58 + W / 4, -d + 0.03);
  tubes(q, -d * 0.42, 8);
  const kz = Math.max(cz - 0.56, -d + 0.36);
  const keeper = q.person(cx, kz, Math.PI, { woman: false, wear: 'lungi', over: 'vest', head: 'bare', face: 'moustache', neck: 'gamcha' });
  sell(q, { keeper, home: [cx, kz, Math.PI], buyer: [cx + m * 0.1, cz + 0.72], goods: ['oil', 'sattu', 'besan', 'gur', 'peanut'], way: 'pour', hello: ['Pressed this morning. How much oil?', 'आज सुबह का पेरा हुआ तेल है! कितना दें?'], label: ['Fresh mustard oil', 'ताज़ा सरसों तेल'], from: () => [cx, kz], desk: [cx, 0.8, cz + 0.05], r: 1.6 });
};

/** Rice and spice mill: a tall huller fed by an elevator, a wall of sacks, a platform scale and a chilli grinder. */
export const riceMill: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: '#e8e2d2', dado: pick(r, ['#8fa8a0', '#b88a6a', '#8a9ab0']), floor: 'cement', ceiling: '#9aa3a6' });
  const paintC = pick(r, ['#2d6aa8', '#3f7a4a', '#b8502f']);
  const x = m * Math.min(w / 2 - 0.78, 1.15);
  const z = -d + (d < 2.9 ? 0.4 : 0.5);
  const top = Math.min(h - 0.06, 2.85);
  s.at(0, 0).box(0.72, 0.1, 0.56, '#3a3a3c', x, 0.05, z).box(0.6, 0.78, 0.52, paintC, x, 0.88, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.07, 0.42, 0.07, '#3a3a3c', x + a * 0.27, 0.3, z + b * 0.22);
  s.box(0.46, 0.3, 0.02, '#e2dcc8', x, 1.02, z + 0.265).box(0.3, 0.05, 0.024, '#c8362c', x, 1.1, z + 0.266).rod(0.055, 0.03, '#f4f1ea', x + 0.16, 0.96, z + 0.28, 12, 1, HALF).rod(0.13, 0.66, '#aab0b4', x, 0.52, z + 0.2, 14, 1, 0, HALF).rod(0.14, 0.05, '#5f666a', x - 0.32, 0.52, z + 0.2, 14, 1, 0, HALF).rod(0.14, 0.05, '#5f666a', x + 0.32, 0.52, z + 0.2, 14, 1, 0, HALF);
  s.rod(0.19, 0.42, '#e0b23a', x, 1.48, z, 4, 2.0, 0, 0, HALF / 2).box(0.58, 0.05, 0.58, '#c99a2a', x, 1.7, z).box(0.5, 0.03, 0.5, '#d8b45a', x, 1.72, z).ball(0.2, '#dcb964', x, 1.72, z, 0.5);
  const ex = x + m * 0.52;
  s.box(0.22, top, 0.24, '#c8d0d2', ex, top / 2, z - 0.06).box(0.24, 0.05, 0.26, '#8d9296', ex, top * 0.33, z - 0.06).box(0.24, 0.05, 0.26, '#8d9296', ex, top * 0.66, z - 0.06).box(0.3, 0.3, 0.32, paintC, ex, top - 0.15, z - 0.06).box(0.62, 0.12, 0.13, '#c8d0d2', x + m * 0.26, top - 0.34, z - 0.06, 0, 0, m * 0.62);
  s.rod(0.075, 0.9, '#8d9296', x - m * 0.16, 1.55, -d + 0.13, 10).rod(0.075, 0.2, '#8d9296', x - m * 0.16, 2.0, -d + 0.11, 10, 1, HALF);
  const tight = d < 2.6;
  s.box(0.24, 0.035, tight ? 0.26 : 0.42, '#d3d8da', x, 0.5, z + (tight ? 0.38 : 0.5), 0, 0.55);
  const [bx, bR] = [x, tight ? 0.17 : 0.24];
  const bz = Math.min(z + 0.8, -1.22 - bR * 1.25);
  s.rod(bR, 0.2, '#a5814e', bx, 0.1, bz, 14, 1.25).rod(bR * 1.12, 0.15, '#f8f4e6', bx, 0.24, bz, 14, 0.12).rod(0.022, 0.24, '#f8f4e6', bx, 0.36, bz - 0.04, 7, 0.7);
  const tray = f.add(new Stock().box(0.44, 0.03, 0.3, STEEL, 0, 0, 0).box(0.44, 0.07, 0.02, paintC, 0, 0.03, 0.15).box(0.02, 0.07, 0.3, paintC, -0.22, 0.03, 0).box(0.02, 0.07, 0.3, paintC, 0.22, 0.03, 0).box(0.38, 0.02, 0.24, '#f2ecd8', 0, 0.025, 0).mesh());
  tray.position.set(x, 0.7, z + 0.42);
  let t = 0;
  f.tick((dt) => { t += dt; tray.position.x = x + Math.sin(t * 34) * 0.014; });
  f.solid(x - 0.38, -d, x + 0.38, z + 0.28);
  f.solid(ex - 0.14, -d, ex + 0.14, z + 0.1);
  block(q, bx, bz, bR * 1.8, bR * 1.6);

  const own = -m as 1 | -1;
  const span = Math.max(1, Math.min(3, Math.floor((w / 2 + Math.abs(x) - 0.5) / 0.63)));
  const lines = d > 4 ? 2 : 1;
  for (let b = 0; b < lines; b++) for (let a = 0; a < span; a++) {
    const tall = 7 - b * 3 - a - (d < 3 ? 2 : 0);
    for (let k = 0; k < tall; k++) lying(s, own * (w / 2 - 0.33 - a * 0.63) + ((k * 7 + a) % 3) * 0.012, k * 0.2, -d + 0.23 + b * 0.42, ((k + a) % 3) * 0.03 - 0.03, ['#d3c09a', '#c9b48a', '#ddd0b0'][(k + a + b) % 3], (k + a) % 3 ? '' : pick(r, ['#a8402c', '#2d6aa8', '#3f7a45']));
  }
  f.solid(own * (w / 2), -d, own * (w / 2 - span * 0.63 - 0.02), -d + lines * 0.42 + 0.03);

  const scale = d > 3.4;
  const [px, pz] = [own * Math.max(0.55, w / 2 - 1.55), -d + lines * 0.42 + 0.72];
  if (scale) {
    s.at(px, pz).box(0.62, 0.09, 0.5, '#3f5f7a', 0, 0.07, 0).box(0.58, 0.02, 0.46, '#8d9296', 0, 0.125, 0).box(0.07, 1.1, 0.07, '#3f5f7a', 0, 0.62, -0.28).box(0.62, 0.05, 0.05, '#3f5f7a', 0.1, 1.17, -0.28).box(0.58, 0.022, 0.03, BRASS, 0.1, 1.12, -0.25).rod(0.045, 0.06, BRASS, 0.2, 1.1, -0.25, 10).rod(0.05, 0.03, '#5f666a', 0.37, 0.98, -0.25, 10).rod(0.004, 0.14, '#5f666a', 0.37, 1.05, -0.25, 4);
    lying(s, 0, 0.135, 0.02, 0.06, '#ddd0b0', '#a8402c');
    block(q, px, pz - 0.02, 0.62, 0.6);
  }
  if (w >= 3.4 && d > 2.9) {
    const gz = -Math.min(2.2, d - 1.86);
    const g = q.side(m, gz);
    g.box(0.5, 1.3, 0.012, '#c98a6a', 0, 1.0, 0.008).box(0.46, 0.5, 0.44, '#8a3a2a', 0, 0.25, 0.26).box(0.52, 0.05, 0.5, '#6d2a20', 0, 0.52, 0.26).rod(0.17, 0.2, '#5f666a', 0, 0.68, 0.24, 14, 1, HALF).rod(0.18, 0.04, '#3a3a3c', 0, 0.68, 0.36, 14, 1, HALF).rod(0.09, 0.26, '#d8d2c0', 0, 0.98, 0.2, 4, 2.1, 0, 0, HALF / 2).box(0.24, 0.02, 0.24, '#c8281c', 0, 1.1, 0.2);
    g.rod(0.07, 0.3, '#e8dcc0', 0, 0.42, 0.52, 9, 0.8).rod(0.13, 0.2, '#c3c8cb', 0, 0.1, 0.56, 12).rod(0.12, 0.07, '#c8361c', 0, 0.22, 0.56, 12, 0.2).rod(0.06, 0.1, '#23262a', 0.24, 0.68, 0.24, 10, 1, 0, HALF).box(0.02, 0.5, 0.05, '#1d1d1f', 0.25, 0.48, 0.24, 0, 0, 0.05);
    block(q, m * (w / 2 - 0.34), gz, 0.68, 0.5);
    s.at(0, 0);
    for (let i = 0; i < 3; i++) { const bz2 = gz + 0.55 + i * 0.4; if (bz2 > FRONT - 0.22 || (bz2 > -1.25 && w / 2 - 0.44 < 1.12)) continue; const c = ['#b8261a', '#e0a41e', '#8a7a42'][i]; basket(s, m * (w / 2 - 0.24), bz2, 0.19, c, r, 9); block(q, m * (w / 2 - 0.24), bz2, 0.38, 0.36); }
  }
  const sit = d > 3.2 && w > 3;
  if (sit) for (let i = 0; i < (d > 4.2 ? 2 : 1); i++) {
    const [sx, sz] = [own * (w / 2 - 0.26), (w / 2 - 0.5 > 1.12 ? -0.95 : -1.6) - i * 0.85];
    s.at(0, 0);
    lying(s, sx, 0, sz, HALF, '#c9b48a', i ? '#3f7a45' : '');
    lying(s, sx, 0.2, sz, HALF + 0.06, '#ddd0b0', i ? '' : '#2d6aa8');
    block(q, sx, sz, 0.42, 0.64);
    f.person({ x: sx, z: sz, turn: own * HALF, pose: 'sit', seatY: 0.42, act: i ? 'count' : 'talk', look: i ? { woman: true, wear: 'saree', head: 'pallu' } : { woman: false, over: 'shawl' } });
  }
  s.at(0, 0);
  for (let i = 0; i < 9; i++) s.rod(0.04 + r() * 0.1, 0.004, '#f4eeda', bx + (r() - 0.5) * 1.1, 0.004, bz + (r() - 0.2) * 0.7, 8);
  if (h > 2.45 && d >= 2.9) rack(q, q.side(own, -Math.min(d - 1.1, 2.4)), Math.min(1.4, d - 1.9), 1.55, 2.2, 0.22, 2, '#8a6a48', jars, 0.24);
  const W = Math.min(1.7, w / 2 + Math.abs(x) - 0.55, (h - 1.75) * 2);
  if (W > 0.7) board(q, 'rice', [['धान कुटाई', 'Rice hulling ₹3 a kg'], ['हल्दी पिसाई', 'Turmeric ₹20 a kg'], ['मिर्च पिसाई', 'Chilli ₹25 a kg'], ['चूड़ा, दलिया', 'Flattened rice']], '#23457f', '#fdf6dc', W, own * (w / 2 - W / 2 - 0.1), 1.7 + W / 4, -d + 0.03);
  switches(q.back(x - m * 0.62), 0, Math.min(1.5, h - 1.15), 0.02);
  tubes(q, -d * 0.45, 9);
  const home: [number, number, number] = [x - m * 0.62, Math.min(-1.0, z + 0.86), Math.PI - m * 0.25];
  const keeper = q.person(...home, { ...keeperLook(r), woman: false, head: 'gamcha' });
  sell(q, { keeper, home, buyer: [Math.max(-0.5, Math.min(0.5, x - m * (d < 2.9 ? 1.05 : 0.75))), Math.min(-0.65, home[1] + 0.95)], goods: ['rice', 'chokar', 'makka', 'besan', 'atta', 'dal'], way: 'grind', hello: ['Rice to hull, or spices to grind?', 'धान कुटवाना है या मसाला पिसवाना है?'], label: ['Rice and spice mill', 'धान-मसाला मिल'], from: () => [x - m * 0.5, z + 0.62], desk: [bx, 0.2, bz], r: 1.6 });
};
