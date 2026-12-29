import * as THREE from 'three';
import { sell } from '../deal';
import { rack, stool, type Fill } from '../parts';
import { steam } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { block, board, BRASS, HALF, MEN, perch, tubes, type Plan } from './foodKit';

const TURN = Math.PI * 2;
/** A ring of short bars in the plane of the wall. */
function hoop(s: Stock, x: number, y: number, z: number, R: number, c: string, n = 12, thick = 0.02): void {
  for (let i = 0; i < n; i++) { const a = (i / n) * TURN; s.box(((TURN * R) / n) * 1.08, thick, thick, c, x + Math.cos(a) * R, y + Math.sin(a) * R, z, 0, 0, a + HALF); }
}
/** A sitting soft toy; k is its size, long gives it rabbit ears. */
function plush(s: Stock, x: number, y: number, z: number, k: number, c: string, light: string, long: boolean): void {
  s.ball(0.2 * k, c, x, y + 0.21 * k, z, 1.08).ball(0.155 * k, c, x, y + 0.53 * k, z);
  s.rod(0.12 * k, 0.04 * k, light, x, y + 0.22 * k, z + 0.185 * k, 8, 1, HALF).rod(0.07 * k, 0.09 * k, light, x, y + 0.49 * k, z + 0.15 * k, 7, 0.8, HALF).box(0.035 * k, 0.03 * k, 0.02 * k, '#1d1d1f', x, y + 0.515 * k, z + 0.2 * k);
  for (const e of [-1, 1]) {
    s.box(0.026 * k, 0.03 * k, 0.02 * k, '#1d1d1f', x + e * 0.06 * k, y + 0.585 * k, z + 0.14 * k);
    if (long) s.box(0.055 * k, 0.26 * k, 0.03 * k, c, x + e * 0.07 * k, y + 0.78 * k, z, 0, 0, -e * 0.16);
    else s.rod(0.06 * k, 0.04 * k, c, x + e * 0.115 * k, y + 0.66 * k, z, 7, 1, HALF);
    s.rod(0.055 * k, 0.22 * k, c, x + e * 0.2 * k, y + 0.27 * k, z + 0.07 * k, 6, 1, 0, e * 0.7).rod(0.07 * k, 0.24 * k, c, x + e * 0.13 * k, y + 0.07 * k, z + 0.2 * k, 6, 1, HALF).rod(0.06 * k, 0.012, light, x + e * 0.13 * k, y + 0.07 * k, z + 0.325 * k, 6, 1, HALF);
  }
}
/** A paper kite with a spar, a bow and a small tail. */
function kite(s: Stock, x: number, y: number, z: number, k: number, c: string, tail: string, tilt: number): void {
  s.box(0.36 * k, 0.36 * k, 0.008, c, x, y, z, 0, 0, HALF / 2 + tilt).box(0.012, 0.5 * k, 0.012, '#8a6a42', x, y, z + 0.004, 0, 0, tilt).box(0.5 * k, 0.012, 0.012, '#8a6a42', x, y + 0.03, z + 0.004, 0, 0, tilt).box(0.13 * k, 0.13 * k, 0.009, tail, x + Math.sin(tilt) * 0.3 * k, y - Math.cos(tilt) * 0.3 * k, z, 0, 0, HALF / 2 + tilt);
}
const games: Fill = (s, x, y, z, w, h, r) => { let at = y; for (let k = 0; at < y + h * 0.62; k++) { const t = 0.045 + (k % 2) * 0.03; const c = pick(r, BRIGHT); s.box(w * 0.9, t, 0.24, c, x, at + t / 2, z).box(w * 0.4, t * 0.5, 0.244, '#f4ecd6', x - w * 0.12, at + t / 2, z); at += t + 0.004; } };
/** Small wooden and tin toys, by turns. */
function trinket(s: Stock, x: number, y: number, z: number, i: number): void {
  if (i % 4 === 0) for (let j = 0; j < 5; j++) s.rod(0.1 - j * 0.016, 0.04, BRIGHT[(j * 3 + 1) % 10], x, y + 0.02 + j * 0.042, z, 9);
  else if (i % 4 === 1) s.box(0.3, 0.05, 0.13, '#23262a', x, y + 0.035, z).box(0.18, 0.12, 0.14, '#f0c83a', x + 0.055, y + 0.12, z).box(0.09, 0.12, 0.13, '#c8362c', x - 0.095, y + 0.12, z);
  else if (i % 4 === 2) s.rod(0.11, 0.13, '#c8362c', x, y + 0.075, z, 10).rod(0.116, 0.022, '#f0c83a', x, y + 0.14, z, 10).rod(0.116, 0.022, '#f0c83a', x, y + 0.02, z, 10);
  else for (let j = 0; j < 4; j++) s.box(0.09, 0.09, 0.09, BRIGHT[(j * 3 + i) % 10], x + [(-0.055), 0.055, 0, 0.01][j], y + [0.045, 0.045, 0.137, 0.229][j], z, j * 0.3);
}

/** Toys and sports: no counter; a low table with a running train, a stand of bats, soft toys on steps, balls in nets. */
export const toySports: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#a9d3ea', '#f3dc92', '#bfe0c4']), dado: '#4a9650', floor: 'cement', ceiling: '#fbfdff', tint: '#a4cc86' });
  const own = -m as 1 | -1;
  const [n, big] = [d > 4 ? 3 : d > 3.2 ? 2 : 1, w >= 3.4 && d > 4];
  const SD = 0.02 + n * 0.32;
  const W = w < 3.4 ? 0.66 : 1.1;
  const z0 = w / 2 - W - 0.06 > 1.12 ? -0.7 : -1.3;
  const D = Math.min(1.35, d + z0 - 0.62);
  const [tx, tz] = [own * (w / 2 - W / 2 - 0.06), z0 - D / 2];
  s.at(tx, tz).box(W, 0.045, D, '#f0c83a', 0, 0.455, 0).box(W - 0.06, 0.06, D - 0.06, '#2d6aa8', 0, 0.405, 0).box(W - 0.06, 0.01, D - 0.06, '#7dbb6a', 0, 0.479, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.06, 0.38, 0.06, '#c8362c', a * (W / 2 - 0.07), 0.19, b * (D / 2 - 0.07));
  block(q, tx, tz, W, D);
  const rail = D > 0.85;
  const R = rail ? Math.min(0.37, W / 2 - 0.12, D / 2 - 0.1) : 0;
  if (rail) {
    const cz = D / 2 - R - 0.11;
    const ties = Math.round(R * 48);
    s.rod(R + 0.065, 0.008, '#a8926a', 0, 0.487, cz, 18).rod(R - 0.065, 0.01, '#7dbb6a', 0, 0.488, cz, 16).box(0.15, 0.1, 0.1, '#e8e2d2', 0, 0.54, cz).rod(0.115, 0.07, '#c8362c', 0, 0.625, cz, 4, 0.2, 0, 0, HALF / 2);
    for (let i = 0; i < ties; i++) { const a = (i / ties) * TURN; s.box(0.1, 0.008, 0.022, '#5a3d2a', Math.sin(a) * R, 0.494, cz + Math.cos(a) * R, a - HALF); }
    const train = new Stock();
    for (let i = 0; i < 4; i++) {
      const a = (-i * 0.165) / R;
      train.at(Math.sin(a) * R, Math.cos(a) * R, a).box(0.145, 0.02, 0.06, '#1d1d1f', 0, 0.012, 0);
      if (i) train.box(0.13, 0.05, 0.066, ['#2d6aa8', '#f0c83a', '#3f8a52'][i - 1], 0, 0.047, 0).box(0.1, 0.02, 0.045, ['#e8e2d2', '#c8362c', '#d9652a'][i - 1], 0, 0.078, 0);
      else train.box(0.14, 0.04, 0.06, '#c8362c', 0, 0.04, 0).rod(0.027, 0.08, '#23262a', 0.025, 0.08, 0, 8, 1, 0, HALF).box(0.045, 0.075, 0.066, '#c8362c', -0.045, 0.09, 0).box(0.055, 0.012, 0.076, '#f0c83a', -0.045, 0.132, 0).rod(0.009, 0.045, '#f0c83a', 0.05, 0.12, 0, 6, 1.7);
    }
    const loco = f.add(train.mesh());
    loco.position.set(tx, 0.498, tz + cz);
    f.tick((dt) => { loco.rotation.y += dt * 0.9; });
  }
  const [rows, cars] = [Math.floor((D - 2 * R - (rail ? 0.2 : 0.06)) / 0.25), Math.floor((W - 0.08) / 0.165)];
  s.at(tx, tz);
  for (let i = 0; i < rows * cars; i++) {
    if (i === cars - 1) continue;
    const [x, z, c] = [own * (W / 2 - 0.04 - ((i % cars) + 0.5) * 0.165), 0.16 - D / 2 + Math.floor(i / cars) * 0.25, BRIGHT[(i * 7 + 2) % 10]];
    s.box(0.1, 0.05, 0.2, c, x, 0.525, z).box(0.084, 0.045, 0.1, '#e6eef0', x, 0.572, z - 0.01).box(0.114, 0.04, 0.04, '#1d1d1f', x, 0.505, z + 0.06).box(0.114, 0.04, 0.04, '#1d1d1f', x, 0.505, z - 0.06);
  }
  const seated = d + z0 - D > 0.95;
  const home: [number, number, number] = [tx, z0 - D - (seated ? 0.56 : 0.34), Math.PI];

  const SW = Math.min(2.5, w - 1.15);
  const sx = m * (w / 2 - SW / 2 - 0.04);
  s.at(sx, -d);
  for (let k = 0; k < n; k++) { const H = (n - k) * 0.34; s.box(SW, H, 0.32, ['#e8705a', '#f4efe2', '#4a9ad0'][k], 0, H / 2, 0.18 + k * 0.32).box(SW + 0.012, 0.03, 0.332, '#f0c83a', 0, H - 0.015, 0.18 + k * 0.32); }
  const nb = Math.max(1, Math.floor(SW / 0.68));
  const FUR: [string, string][] = [['#b5793f', '#ecd3a4'], ['#f0a8bc', '#fdf1f0'], ['#f4f1ea', '#e8c9b8'], ['#8fb8dc', '#f4f6f8'], ['#7a5a48', '#d9b894']];
  for (let i = 0; i < nb; i++) plush(s, ((i + 0.5) / nb - 0.5) * SW, n * 0.34, 0.215, 0.95, ...FUR[i % 5], i % 2 === 1);
  if (n > 1) for (let i = 1; i < nb; i++) plush(s, (i / nb - 0.5) * SW, (n - 1) * 0.34, 0.5, 0.62, ...FUR[(i + 2) % 5], i % 2 === 0);
  if (n > 2) { const k = Math.floor(SW / 0.48); for (let i = 0; i < k; i++) trinket(s, ((i + 0.5) / k - 0.5) * SW, 0.34, 0.82, i); }
  f.solid(sx - SW / 2, -d, sx + SW / 2, -d + SD);

  const b0 = w / 2 - 0.42 > 1.12 ? -0.7 : -1.3;
  const BL = Math.min(2.3, d - SD + b0 - (big ? 0.85 : 0.12));
  const t = q.side(m, b0 - BL / 2);
  t.box(BL, 0.1, 0.32, '#2d6aa8', 0, 0.05, 0.17).box(BL, 0.05, 0.05, '#2d6aa8', 0, 0.9, 0.05);
  const bats = Math.floor(BL / 0.19);
  for (let i = 0; i < bats; i++) {
    const x = ((i + 0.5) / bats - 0.5) * BL;
    t.box(0.11, 0.56, 0.036, '#e3c98f', x, 0.375, 0.21, 0, -0.2).box(0.032, 0.27, 0.03, BRIGHT[(i * 3) % 10], x, 0.782, 0.128, 0, -0.2).box(0.113, 0.13, 0.04, BRIGHT[(i * 3 + 1) % 10], x, 0.46, 0.193, 0, -0.2);
  }
  const rings = Math.floor(BL / 0.74);
  for (let i = 0; i < rings; i++) hoop(t, ((i + 0.5) / rings - 0.5) * BL, 1.52, 0.03, 0.32, ['#d14f7c', '#f0c83a', '#2d6aa8'][i % 3], 14, 0.026);
  block(q, m * (w / 2 - 0.17), b0 - BL / 2, 0.34, BL);

  s.at(0, 0);
  const net = (x: number, z: number, k: number): void => {
    const y = h - 0.56 * k - 0.1;
    for (let i = 0; i < 5; i++) { const a = i * 1.571; const o = i < 4 ? 0.105 * k : 0; s.ball(0.1 * k, ['#f4f1ea', '#d9652a', '#c8362c', '#f0d04a', '#2d6aa8'][i], x + Math.cos(a) * o, y + (i < 4 ? (i % 2) * 0.06 : -0.13) * k, z + Math.sin(a) * o); if (i < 4) s.box(0.007, 0.42 * k, 0.007, '#f4f1ea', x + Math.cos(a) * 0.1 * k, y + 0.21 * k, z + Math.sin(a) * 0.1 * k, a, 0, 0.45); }
    s.box(0.012, 0.18 * k + 0.1, 0.012, '#f4f1ea', x, h - 0.09 * k - 0.05, z);
  };
  net(m * (w / 2 - 0.5), b0 - 0.35, h > 2.7 ? 1 : 0.7);
  if (big) net(own * (w / 2 - 0.42), z0 - 0.3, 0.9);
  const wings = Math.floor(SW / 0.62);
  const ky = Math.min(h - 0.36, n * 0.34 + 1.28);
  for (let i = 0; i < wings; i++) kite(s, sx + ((i + 0.5) / wings - 0.5) * SW, ky - (i % 2) * 0.16, -d + 0.03, 1, BRIGHT[(i * 3 + 1) % 10], BRIGHT[(i * 3 + 5) % 10], (i % 2 ? 0.2 : -0.25));
  if (big) {
    const [px, wz] = [own * 0.25, -d + SD + 0.42];
    const L = -1.3 - wz;
    s.box(0.84, 0.006, L, '#dcc48e', px, 0.004, wz + L / 2).box(0.84, 0.008, 0.04, '#fbfbf4', px, 0.005, wz + 0.45).box(0.84, 0.008, 0.04, '#fbfbf4', px, 0.005, -1.5).box(0.3, 0.04, 0.1, '#23262a', px, 0.02, wz).box(0.2, 0.018, 0.02, '#f0c83a', px, 0.625, wz).ball(0.036, '#c8281c', px + 0.2, 0.04, -1.75);
    for (let i = -1; i < 2; i++) s.rod(0.015, 0.6, '#f0c83a', px + i * 0.085, 0.32, wz, 6);
    const boy = f.person({ x: px + own * 0.26, z: wz + 0.42, turn: Math.PI + own * 0.5, act: 'stir', look: { ...MEN[1], over: 'none', wear: 'shirt', top: '#f7f6f0', low: '#eceade', face: 'clean', hair: '#15110e', scale: 0.74 } });
    boy.hold(new Stock().box(0.034, 0.24, 0.032, '#c8362c', 0, -0.02, 0).box(0.105, 0.5, 0.036, '#e3c98f', 0, -0.38, 0).box(0.107, 0.12, 0.04, '#2d6aa8', 0, -0.3, 0).mesh());
    const rw = Math.min(1.5, w - SW - 0.4);
    if (rw > 0.5) rack(q, q.back(own * (w / 2 - rw / 2 - 0.03)), rw, 0.32, 1.48, 0.3, 4, '#f4efe2', games, 0.37);
    if (rw > 0.5) f.solid(own * (w / 2), -d, own * (w / 2 - rw - 0.05), -d + 0.32);
    const [bx, bz] = [own * (w / 2 - 0.3), home[1] - 0.76];
    if (bz > -d + 0.75) {
      s.at(0, 0).rod(0.23, 0.42, '#d14f7c', bx, 0.21, bz, 10, 1.18);
      for (let i = 0; i < 5; i++) s.ball(0.13, ['#f4f1ea', '#d9652a', '#3f8a52', '#f0d04a', '#c8362c'][i], bx + Math.cos(i * 1.571) * (i < 4 ? 0.13 : 0), i < 4 ? 0.46 : 0.6, bz + Math.sin(i * 1.571) * (i < 4 ? 0.13 : 0));
      block(q, bx, bz, 0.5, 0.5);
    }
    if (w > 4.2) f.person({ x: m * (w / 2 - 0.95), z: -d + SD + 0.36, turn: 0, act: 'give', look: { woman: true, wear: 'salwar', over: 'sweater', head: 'bare' } });
  }
  if (big) {
    const line = q.side(own, tz - 0.22).box(1.7, 0.03, 0.03, '#8d9296', 0, 2.14, 0.06);
    for (let i = 0; i < 3; i++) { const [x, c] = [(i - 1) * 0.58, ['#2d6aa8', '#e0a72e', '#c8362c'][i]]; line.box(0.36, 0.5, 0.04, c, x, 1.82, 0.05).box(0.15, 0.05, 0.05, '#fbf7ee', x, 2.06, 0.05); for (const e of [-1, 1]) line.box(0.17, 0.17, 0.038, c, x + e * 0.22, 1.96, 0.05, 0, 0, e * -0.5); }
  }
  const bw = Math.min(1.5, w - SW - 0.12, (h - 1.7) * 2);
  const sign = (W: number, x: number, y: number, z: number, turn = 0): void => board(q, 'toys', [['क्रिकेट बैट', 'Cricket bat ₹350'], ['फ़ुटबॉल', 'Football ₹280'], ['पतंग, लटाई', 'Kite and reel ₹30'], ['टेडी बियर', 'Teddy bear ₹450']], '#fff6d8', '#1f5f9a', W, x, y, z, turn);
  if (bw > 0.8) sign(bw, own * (w / 2 - bw / 2 - 0.05), Math.min(h - 0.12 - bw / 4, 2.2), -d + 0.03);
  else if (BL > 1.1 && h > 2.4) sign(1.1, own * (w / 2 - 0.03), 1.75, tz, -own * HALF);
  tubes(q, -d * 0.4, 8);
  const keeper = q.person(...home, { woman: false, wear: 'shirt', top: '#e8b02a', over: 'none', head: 'cap', neck: 'none', face: 'clean' });
  keeper.act('count', Infinity);
  if (seated) perch(q, keeper, home[0], home[1] - 0.02, -Math.min(0.28, home[1] + d - 0.2), (p) => stool(p, 0, 0, 0.4, '#c8362c'));
  sell(q, { keeper, home, rest: seated ? 'sit' : 'stand', restY: 0.4, buyer: [own * (w / 2 - W - 0.5), Math.max(tz - D / 2 + 0.3, -d + 0.5)], goods: ['toycar', 'doll', 'balloon', 'colour', 'novel', 'bagb', 'clock2'], way: 'unbox', hello: ['The train is running. What will the children like?', 'रेलगाड़ी चल रही है! बच्चों के लिए क्या दें?'], label: ['Toys and sports', 'खिलौने और खेल का सामान'], from: (i) => (big ? [own * (SW + 0.65 - w / 2 + (i % 3) * 0.12), -d + 0.74] : [sx + ((i % 3) - 1) * SW * 0.28, -d + SD + 0.32]), desk: [tx - own * (W / 2 - 0.13), 0.485, tz - D / 2 + 0.17], r: 1.6 });
};

/** A wrapped present with ribbon and bow. */
function gift(s: Stock, x: number, y: number, z: number, W: number, H: number, D: number, c: string, band: string, turn = 0): void {
  s.box(W, H, D, c, x, y + H / 2, z, turn).box(W + 0.006, H + 0.006, D * 0.15, band, x, y + H / 2, z, turn).box(W * 0.13, H + 0.006, D + 0.006, band, x, y + H / 2, z, turn);
  for (const e of [-1, 1]) s.box(W * 0.27, 0.035, 0.065, band, x + e * W * 0.12 * Math.cos(turn), y + H + 0.024, z - e * W * 0.12 * Math.sin(turn), turn, 0, e * 0.5);
}
const PAPER = ['#d14f7c', '#2d8a9a', '#e8b02a', '#7a4fa0', '#c8362c', '#4f9a5a', '#e87a3a', '#3a5fa8'] as const;
const presents: Fill = (s, x, y, z, w, h, _r, i) => gift(s, x, y, z, w * (0.62 + (i % 3) * 0.1), h * (0.4 + ((i * 5) % 4) * 0.1), 0.2, PAPER[(i * 3) % 8], i % 2 ? '#f7e6a8' : '#fbf7ee', (i % 3) * 0.12 - 0.12);

/** Party goods: presents are wrapped at a long table under paper lamps, among rolls, ribbons and a turning card stand. */
export const partyWrap: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const [paint, trim] = pick(r, [['#7a5a96', '#f0b23a'], ['#3f7f94', '#f08a5a'], ['#a34a62', '#f2c14e']] as const);
  f.look({ wall: paint, dado: '', floor: 'carpet', ceiling: '#f7ead2' });
  const own = -m as 1 | -1;
  const wide = w >= 3.2 && d >= 3.1;
  const [TW, TL] = wide ? [0.92, Math.min(1.9, d - 1.85)] : [Math.min(1.15, w * 0.48), 0.5];
  const [tx, tz] = wide ? [m * (w / 2 - 0.7 - TW / 2), -1.3 - TL / 2] : [m * (w / 2 - TW / 2 - 0.03), Math.min(-1.55, -d + 0.92)];
  s.at(tx, tz).box(TW, 0.05, TL, '#f4ead6', 0, 0.77, 0).box(TW - 0.08, 0.22, TL - 0.08, trim, 0, 0.64, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.rod(0.035, 0.56, '#8a5a32', a * (TW / 2 - 0.08), 0.28, b * (TL / 2 - 0.08), 6, 1.4);
  const pz = wide && TL > 1.6 ? TL / 2 - 0.3 : 0;
  s.box(0.62, 0.006, pz ? 0.5 : 0.4, PAPER[0], 0, 0.799, pz).box(0.3, 0.15, 0.2, '#f7f2e4', 0, 0.875, pz, 0.08).box(0.3, 0.006, 0.17, PAPER[0], 0, 0.9, pz + 0.17, 0.08, -0.75).box(0.3, 0.006, 0.15, PAPER[0], 0, 0.91, pz - 0.16, 0.08, 0.9).rod(0.035, 0.6, PAPER[0], 0, 0.835, pz - (pz ? 0.25 : 0.2), 8, 1, 0, HALF);
  for (let i = 0; i < 8; i++) s.box(0.03, 0.007, 0.03, '#fbf0c0', ((i % 4) - 1.5) * 0.16, 0.8, pz + (i < 4 ? 0.2 : -0.14), i);
  s.box(0.02, 0.012, 0.2, '#c3c8cb', -TW / 2 + 0.1, 0.803, pz, 0.35).box(0.02, 0.012, 0.2, '#c3c8cb', -TW / 2 + 0.1, 0.803, pz, -0.1).rod(0.04, 0.03, '#d9a92f', TW / 2 - 0.09, 0.812, pz + 0.1, 8);
  block(q, tx, tz, TW, TL);

  const RL = wide ? TL - 0.1 : TW - 0.1;
  const p = wide ? q.side(m, tz) : q.back(tx);
  for (const e of [-1, 1]) p.box(0.05, 1.25, 0.06, '#8a5a32', e * (RL / 2 + 0.02), 1.52, 0.04);
  for (let i = 0; i < 7; i++) {
    const y = 0.98 + i * 0.17;
    p.rod(0.052, RL, PAPER[i], 0, y, 0.09, 8, 1, 0, HALF);
    p.rod(0.0535, 0.1, i % 2 ? '#fbf0c0' : '#fbf7ee', RL * (((i * 3) % 7) / 7 - 0.42) * 0.8, y, 0.09, 8, 1, 0, HALF);
  }
  const barrel = (x: number, z: number, i: number): void => {
    s.at(0, 0).rod(0.2, 0.44, '#a5743c', x, 0.22, z, 10, 1.1).rod(0.212, 0.03, '#5f666a', x, 0.12, z, 10).rod(0.221, 0.03, '#5f666a', x, 0.34, z, 10);
    for (let k = 0; k < 7; k++) { const a = k * 1.05; const o = k < 6 ? 0.11 : 0; s.rod(0.034, 0.62 + ((k * 5) % 3) * 0.09, PAPER[(k + i * 3) % 8], x + Math.cos(a) * o, 0.7, z + Math.sin(a) * o, 6, 1, Math.sin(a) * o * 0.9, -Math.cos(a) * o * 0.9); }
    block(q, x, z, 0.42, 0.42);
  };
  const sign = (W: number, x: number, y: number): void => board(q, 'party', [['गिफ्ट पैकिंग', 'Gift wrapping ₹20'], ['झालर, लालटेन', 'Garland, lantern ₹40'], ['ग्रीटिंग कार्ड', 'Greeting card ₹15'], ['रिबन, प्रति मीटर', 'Ribbon ₹5 a metre']], '#fff3d6', '#a3265a', W, x, y, -d + 0.03);
  if (wide || w - TW > 0.95) barrel(own * (w / 2 - 0.26), -d + 0.26, 0);
  if (wide && w > 3.6) barrel(own * (w / 2 - 0.76), -d + 0.26, 1);
  if (wide) {
    const rw = Math.min(1.5, w * 0.36);
    const t = q.back(own * (w / 2 - rw / 2 - 0.06));
    for (let k = 0; k < 3; k++) {
      const [y, c] = [1.36 + k * 0.24, Math.floor(rw / 0.17)];
      t.rod(0.012, rw, STEEL, 0, y, 0.11, 5, 1, 0, HALF);
      for (let i = 0; i < c; i++) t.rod(0.09, 0.062, PAPER[(i * 3 + k * 2) % 8], ((i + 0.5) / c - 0.5) * (rw - 0.06), y, 0.11, 7, 1, 0, HALF);
    }
    for (const e of [-1, 1]) t.box(0.04, 0.72, 0.14, '#8a5a32', (e * rw) / 2, 1.6, 0.07);
    const gw = Math.min(1.9, w - rw - 0.5);
    rack(q, q.back(m * (w / 2 - gw / 2 - 0.04)), gw, 0.12, 1.5, 0.3, 4, '#f7ead2', presents, 0.47);
    f.solid(m * (w / 2), -d, m * (w / 2 - gw - 0.06), -d + 0.32);
    const bw = Math.min(gw, 1.7, (h - 1.62) * 2);
    sign(bw, m * (w / 2 - gw / 2 - 0.04), 1.6 + bw / 4);
  } else if (w > 3.6) sign(1.3, own * 0.35, 1.75);

  const front = w / 2 - 0.62 > 1.12;
  const cardZ = front ? -1.02 : -1.56;
  const stand = d > 2.9 || front;
  if (stand) {
    const spin = new Stock().rod(0.016, 1.42, STEEL, 0, 0.75, 0, 6).rod(0.09, 0.03, trim, 0, 1.47, 0, 8, 0.4);
    for (let a = 0; a < 6; a++) for (let k = 0; k < 5; k++) { const t = (a / 6) * TURN; spin.at(Math.sin(t) * 0.16, Math.cos(t) * 0.16, t).box(0.125, 0.17, 0.01, ['#fbf7ee', '#f7d6de', '#d6e8f0', '#fbeec2'][(a + k) % 4], 0, 0.52 + k * 0.205, 0).box(0.06, 0.06, 0.013, PAPER[(a * 2 + k) % 8], 0, 0.54 + k * 0.205, 0, 0, 0, k % 2 ? 0.78 : 0); }
    const cards = f.add(spin.mesh());
    cards.position.set(own * (w / 2 - 0.34), 0, cardZ);
    f.tick((dt) => { cards.rotation.y += dt * 0.35; });
    s.at(0, 0).rod(0.2, 0.03, '#5f666a', own * (w / 2 - 0.34), 0.015, cardZ, 10);
    block(q, own * (w / 2 - 0.34), cardZ, 0.4, 0.4);
  }
  s.at(0, 0);
  const g0 = stand ? cardZ - 0.62 : -1.5;
  const heap = Math.min(4, Math.floor((d + g0 - 0.5) / 0.44));
  for (let i = 0; i < heap; i++) for (let k = 0; k < Math.min(3, heap - i + (i % 2)); k++) gift(s, own * (w / 2 - 0.27) + ((i + k) % 2) * 0.02, [0, 0.27, 0.5][k], g0 - i * 0.44, 0.44 - k * 0.09, [0.27, 0.23, 0.17][k], 0.38 - k * 0.07, PAPER[(i * 3 + k * 2 + 1) % 8], (i + k) % 2 ? '#fbf7ee' : '#f2d25a', (k - 1) * 0.12);
  if (heap > 0) f.solid(own * (w / 2), g0 + 0.2, own * (w / 2 - 0.5), g0 - heap * 0.44 + 0.24);

  const hub: [number, number] = [0, -d * 0.5];
  const top = h - 0.07;
  for (const [x, z] of [[-w / 2 + 0.06, -0.8], [w / 2 - 0.06, -0.8], [-w / 2 + 0.06, -d + 0.08], [w / 2 - 0.06, -d + 0.08]] as const) {
    const [dx, dz] = [hub[0] - x, hub[1] - z];
    const L = Math.hypot(dx, dz);
    const links = Math.round(L / 0.19);
    for (let i = 0; i < links; i++) { const t = (i + 0.5) / links; s.box(0.2, 0.055, 0.012, [trim, '#fbf7ee', PAPER[0], PAPER[1]][i % 4], x + dx * t, top - 0.95 * t * (1 - t), z + dz * t, Math.atan2(-dz, dx), i % 2 ? HALF : 0, (0.95 * (2 * t - 1)) / L); }
  }
  s.rod(0.2, 0.05, trim, hub[0], top + 0.02, hub[1], 10, 0.7);
  const lamps: [number, number, number, string][] = wide ? [[own * w * 0.2, h - 0.62, -d * 0.3, '#ffd27a'], [m * 0.1, h - 0.66, -d * 0.5, '#ff9f7a'], [own * w * 0.17, h - 0.56, -d * 0.72, '#ffc0a0']] : [[0, h - 0.5, -d * 0.62, '#ffd27a']];
  for (const [x, y, z, c] of lamps) {
    f.glow.ball(0.19, c, x, y, z, [1, 0.88, 1], 10);
    for (const o of [0.055, -0.055]) s.rod(0.183, 0.007, '#b5652a', x, y + o, z, 12);
    s.rod(0.075, 0.025, '#5a3420', x, y + 0.165, z, 8).rod(0.075, 0.025, '#5a3420', x, y - 0.165, z, 8).box(0.03, 0.15, 0.03, trim, x, y - 0.25, z).box(0.008, h - y - 0.17, 0.008, '#3a2a1c', x, (h + y + 0.17) / 2, z);
    f.lamp(x, y - 0.28, z, wide ? 6.5 : 8);
  }
  if (wide) { const [x, y, z] = [m * w * 0.3, h - 0.6, -0.95]; for (let i = 0; i < 5; i++) f.glow.cyl(0, 0.085, 0.22, i % 2 ? '#ffb04a' : '#ff7a4a', 0, 0.17, 0, 4, [0, 0, (i * TURN) / 5], [x, y, z]); f.glow.cyl(0.09, 0.09, 0.07, '#fff0b8', 0, 0, 0, 10, [HALF, 0, 0], [x, y, z]); s.box(0.007, 0.34, 0.007, '#3a2a1c', x, h - 0.17, z); }

  const home: [number, number, number] = wide ? [m * (w / 2 - 0.38), tz, m * HALF] : [tx, -d + 0.36, Math.PI];
  const keeper = q.person(...home, { woman: false, wear: 'kurta', top: '#f3ead6', over: 'vest', accent: '#5a2f4a', head: 'bare', neck: 'none', face: 'moustache' });
  keeper.act('count', Infinity);
  if (wide && w > 3.6 && d > 4) {
    f.person({ x: tx, z: tz - TL / 2 - 0.38, turn: Math.PI, act: 'count', look: { woman: true, wear: 'saree', over: 'none', head: 'bare' } });
    f.person({ x: own * (w / 2 - 0.95), z: cardZ - 0.12, turn: -own * HALF, act: 'point', look: { woman: true, wear: 'salwar', over: 'sweater', head: 'bare', hair: '#15110e', scale: 0.8 } });
  }
  sell(q, { keeper, home, buyer: wide ? [tx - m * (TW / 2 + 0.42), tz] : [tx, tz + 0.72], goods: ['novel', 'doll', 'clock2', 'vase', 'mirror', 'tower', 'balloon'], way: wide ? 'unroll' : 'unbox', hello: ['A present? I will wrap it right away.', 'गिफ्ट है? अभी पैक कर देते हैं!'], label: ['Gifts, nicely wrapped', 'गिफ्ट पैक करवाइए'], from: (i) => (wide ? [m * (w / 2 - 0.42 - (i % 3) * 0.1), Math.min(tz - TL / 2 - 0.3, -d + 0.62)] : [tx + ((i % 3) - 1) * TW * 0.25, -d + 0.36]), desk: wide ? [tx, 0.806, tz - TL / 2 + 0.28] : [tx, 0.806, tz + 0.12], r: 1.6 });
};
