import * as THREE from 'three';
import { sell } from './deal';
import { bench, books, bottles, calendar, cans, cartons, chair, counter, digital, drugs, gear, jars, packs, pots, rack, register, sack, stool, strings, strip, switches, table, tins, toys, tyre, wallClock, type Shop } from './parts';
import { keeperLook, lane, light, screen, split, steam, wall } from './plans';
import { BRIGHT, pick, STEEL, Stock, WOOD } from './stock';

type Plan = (q: Shop) => void;
const HALF = Math.PI / 2;
const phones = (s: Stock, x: number, y: number, z: number, w: number, _h: number, r: () => number, i: number): void => { s.box(w * 0.5, 0.012, 0.15, pick(r, ['#17181a', '#2d4a78', '#c9ced1', '#7a2f5a']), x, y + 0.03, z, 0, 0.35).box(w * 0.42, 0.013, 0.125, i % 2 ? '#8fc8ea' : '#bfe0c8', x, y + 0.034, z, 0, 0.35).box(w * 0.4, 0.05, 0.012, '#f4f1ea', x, y + 0.03, z + 0.11); };

const PHONE = ['phone1', 'phone2', 'charger', 'ear', 'cover', 'glass', 'power'];
/** Phone shop one: bright, a lit case across, walls of covers on hooks. */
const mobileCase: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#f4f4f0', '#dce8f4', '#f6e8c8']), dado: '', floor: 'tiles', ceiling: '#ffffff' });
  const b = split(q, 0.5);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 0.98, 'glass', pick(r, ['#1f3f9a', '#d9652a', '#23262a', '#1f8f95']), phones);
  wall(q, b);
  f.glow.box(w - 0.3, 0.015, 0.02, '#eaf6ff', 0, 0.955, b.front - 0.05);
  const t = q.back();
  t.box(w - 0.1, 1.5, 0.03, '#23262a', 0, 1.6, 0.02);
  const n = Math.floor((w - 0.2) / 0.15);
  for (let k = 0; k < 5; k++) for (let i = 0; i < n; i++) if (r() > 0.08) t.box(0.1, 0.2, 0.02, pick(r, BRIGHT), ((i + 0.5) / n - 0.5) * (w - 0.24), 0.99 + k * 0.29, 0.05).box(0.07, 0.03, 0.022, '#f4f1ea', ((i + 0.5) / n - 0.5) * (w - 0.24), 1.09 + k * 0.29, 0.05);
  for (const e of [-1, 1] as const) { const L = -b.front - 0.7; if (L > 0.6) { const g = q.side(e, b.front / 2 - 0.35); g.box(L, 1.2, 0.03, pick(r, ['#c8202c', '#1f3f9a', '#f0c030']), 0, 1.6, 0.015).box(0.4, 0.8, 0.035, '#17181a', 0, 1.62, 0.02).box(0.35, 0.72, 0.04, '#8fd0f0', 0, 1.62, 0.02); } }
  s.at(m * w * 0.28, b.z).box(0.3, 0.02, 0.22, '#3a3a3c', 0, 1, 0, 0.2).box(0.3, 0.2, 0.012, '#3a3a3c', -0.03, 1.1, -0.1, 0.2, -0.2);
  f.glow.box(0.27, 0.17, 0.004, '#a8d8f8', m * w * 0.28 - 0.028, 1.1, b.z - 0.09);
  s.at(0, 0);
  light(q, b.front, 12);
  if (w > 4) f.tube(-m * w * 0.3, h - 0.18, b.front);
  const keeper = q.person(-m * 0.1, b.kz, Math.PI, { woman: r() < 0.3, wear: 'shirt', over: 'jacket', head: 'bare', face: 'clean' });
  if (d > 3.6 && w > 3.4) f.person({ x: m * (w * 0.28), z: b.bz, turn: 0, act: 'count' });
  sell(q, { keeper, home: [-m * 0.1, b.kz, Math.PI], buyer: [-m * 0.1, b.bz], goods: PHONE, way: 'unbox', hello: ['A new phone or a cover?', 'नया फ़ोन दिखाएँ या कवर?'], label: ['Look at phones', 'मोबाइल देखिए'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 0.9), Math.min(b.kz, -d + 0.45)], desk: [-m * 0.1, 0.99, b.z] });
};
/** Phone shop two: a repair bench under a lamp with opened phones, recharge posters all around. */
const mobileRepair: Plan = (q) => {
  const { f, w, d, r, s, m } = q;
  f.look({ wall: pick(r, ['#c8dcc0', '#e8c8c0', '#c0d0e4']), dado: pick(r, ['#3a5a8a', '#8a3a3a']), floor: 'cement' });
  const b = split(q, 0.42);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 0.94, 'plank', '#6d5138');
  wall(q, b);
  s.at(0, b.z).box(0.6, 0.01, 0.34, '#3f8a6a', -m * 0.1, 0.945, 0);
  for (let i = 0; i < 9; i++) s.box(0.07, 0.012, 0.14, i % 2 ? '#17181a' : '#5a8a5a', (i / 8 - 0.5) * (w - 0.7), 0.955, 0.1 * Math.sin(i * 2), i).box(0.03, 0.013, 0.05, '#c9a24a', (i / 8 - 0.5) * (w - 0.7), 0.96, 0.1 * Math.sin(i * 2), i);
  s.rod(0.012, 0.4, STEEL, -m * 0.5, 1.14, -0.1, 6, 1, 0, 0.25).rod(0.09, 0.1, '#c8362c', -m * 0.42, 1.36, -0.05, 10, 0.4);
  f.glow.ball(0.035, '#fff3c0', -m * 0.42, 1.31, b.z - 0.05);
  f.lamp(-m * 0.42, 1.35, b.z, 4);
  s.at(m * (w / 2 - 0.45), b.z).box(0.5, 0.4, 0.3, '#23262a', 0, 1.15, -0.05).box(0.42, 0.3, 0.31, '#4a5a5f', 0, 1.15, -0.05);
  rack(q, q.back(), w - 0.08, 0.9, 2.2, b.sd * 0.8, 4, '#d8d2c0', (t, x, y, z, cw, ch, rr, i) => (i % 3 ? packs(t, x, y, z, cw, ch * 0.8, rr, i) : gear(t, x, y, z, cw, ch, rr, i)), 0.24);
  for (const e of [-1, 1] as const) for (let k = 0; k < 6; k++) { const L = -b.front; const g = q.side(e, -0.35 - (k % 3) * Math.min(0.5, L / 3.4)); g.box(0.34, 0.46, 0.01, pick(r, BRIGHT), 0, 1.4 + Math.floor(k / 3) * 0.52, 0.012 + (k % 2) * 0.004, 0, 0, (r() - 0.5) * 0.08).box(0.26, 0.12, 0.012, '#f8f5ea', 0, 1.46 + Math.floor(k / 3) * 0.52, 0.016); }
  s.at(0, 0);
  strings(q, s, -w / 2 + 0.1, w / 2 - 0.1, 2.35, b.front, 0.16, (x, y, i) => { if (Math.abs(x) > 0.45) s.box(0.09, 0.16, 0.02, BRIGHT[i % 10], x, y - 0.1, b.front).rod(0.004, 0.16, '#23262a', x + 0.02, y - 0.25, b.front, 4); });
  light(q, b.front - 0.2, 8);
  const keeper = q.person(-m * 0.1, b.kz, Math.PI, { woman: false, over: 'sweater', face: 'glasses', head: pick(r, ['bare', 'cap']) });
  sell(q, { keeper, home: [-m * 0.1, b.kz, Math.PI], buyer: [-m * 0.05, b.bz], goods: ['glass', 'cover', 'charger', 'ear', 'phone1', 'battery', 'power'], way: 'unbox', hello: ['Repair, recharge or something new?', 'रिपेयर, रिचार्ज या कुछ नया?'], label: ['Look at phones', 'मोबाइल देखिए'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 0.9), Math.min(b.kz, -d + 0.45)], desk: [-m * 0.1, 0.96, b.z] });
};

/** Chemist: white drawers and hundreds of small boxes, a fridge, a counter with a grille. */
const medicine: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#e4efe8', '#f2f2ea', '#dfe8f0']), dado: pick(r, ['#6fa88a', '#5f8fae']), floor: 'tiles', ceiling: '#ffffff' });
  const b = split(q, 0.44);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 1.02, pick(r, ['glass', 'tile'] as const), '#e8efea', drugs);
  wall(q, b);
  const fridge = w > 3.2 ? 0.7 : 0;
  rack(q, q.back((-m * fridge) / 2), w - 0.08 - fridge, 0.95, Math.min(h - 0.25, 2.5), b.sd * 0.8, 6, '#f4f4f0', drugs, 0.26, '#dfe8e2');
  const t = q.back((-m * fridge) / 2);
  const n = Math.floor((w - 0.1 - fridge) / 0.24);
  for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) t.box(0.22, 0.2, 0.3, '#eef2ee', ((i + 0.5) / n - 0.5) * (w - 0.1 - fridge), 0.12 + k * 0.215, 0.16).box(0.05, 0.02, 0.02, '#8d9296', ((i + 0.5) / n - 0.5) * (w - 0.1 - fridge), 0.13 + k * 0.215, 0.32);
  if (fridge) { q.back(m * (w / 2 - 0.36)).box(0.62, 1.7, 0.55, '#f4f6f6', 0, 0.86, 0.3).box(0.52, 1.4, 0.02, '#a8c8d4', 0, 0.95, 0.58); f.glow.box(0.5, 0.02, 0.01, '#e8f8ff', m * (w / 2 - 0.36), 1.68, -d + 0.6); }
  for (const e of [-1, 1] as const) { const L = -b.front - 0.6; if (L > 0.7) rack(q, q.side(e, b.front / 2 - 0.3), L, 1, 2.2, 0.18, 4, '#f4f4f0', e === m ? bottles : drugs, 0.26); }
  s.at(m * (w * 0.3), b.z).box(0.36, 0.26, 0.02, '#17181a', 0, 1.24, -0.06).box(0.05, 0.1, 0.05, '#17181a', 0, 1.08, -0.06).box(0.36, 0.015, 0.14, '#d8d4c8', 0, 1.035, 0.1);
  f.glow.box(0.31, 0.21, 0.005, '#c8e8f0', m * (w * 0.3), 1.24, b.z - 0.045);
  s.at(0, b.z).box(0.24, 0.03, 0.16, '#cfe3e6', -m * 0.5, 1.04, 0.05);
  s.at(0, 0);
  if (d > 3.6) { bench(s, -m * (w / 2 - 0.2), -0.95, 0.9, HALF, '#9fc4c0'); f.solid(-m * (w / 2 - 0.2) - 0.16, -1.4, -m * (w / 2 - 0.2) + 0.16, -0.5); }
  light(q, b.front, 12);
  const keeper = q.person(0, b.kz, Math.PI, { woman: r() < 0.3, wear: 'coat', over: 'none', head: 'bare', face: 'glasses' });
  if (d > 3.4 && w > 3.4) f.person({ x: m * (w * 0.3), z: b.kz, turn: Math.PI, act: 'write', look: { woman: false, over: 'sweater' } });
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: ['tablet', 'syrup', 'balm', 'ors', 'bandage', 'mask', 'chyawan', 'soap'], way: 'fetch', hello: ['Do you have a prescription?', 'पर्चा है? क्या चाहिए?'], label: ['Buy medicine', 'दवा लीजिए'], from: (i) => [((i % 5) / 4 - 0.5) * (w - 1 - fridge), Math.min(b.kz, -d + b.sd + 0.3)], desk: [0, 1.03, b.z] });
};

/** Hardware one: tools on a peg board, pipes in a corner, tins of paint in pyramids. */
const hardwareBoard: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#c8b89a', '#a8b8c0', '#d0c0a0']), dado: '#5f666a', floor: 'cement' });
  const b = split(q, 0.5);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 0.94, 'plank', '#5d3f28');
  wall(q, b);
  const t = q.back();
  t.box(w - 0.1, 1.35, 0.03, '#d9b27a', 0, 1.65, 0.02);
  for (let i = 0; i < Math.floor((w - 0.3) / 0.2) * 3; i++) {
    const n = Math.floor((w - 0.3) / 0.2);
    const [x, y, c, k] = [((i % n) + 0.5) * 0.2 - (n * 0.2) / 2, 2.12 - Math.floor(i / n) * 0.43, pick(r, ['#c8362c', '#d9a92f', '#2d6aa8', '#23262a']), i % 5];
    if (k === 0) t.box(0.03, 0.26, 0.02, '#8a5a32', x, y - 0.05, 0.05).box(0.12, 0.04, 0.03, STEEL, x, y + 0.09, 0.05);
    else if (k === 1) t.box(0.02, 0.2, 0.02, STEEL, x - 0.02, y + 0.03, 0.05, 0, 0, 0.12).box(0.02, 0.2, 0.02, STEEL, x + 0.02, y + 0.03, 0.05, 0, 0, -0.12).box(0.025, 0.13, 0.025, c, x - 0.035, y - 0.1, 0.05, 0, 0, -0.2).box(0.025, 0.13, 0.025, c, x + 0.035, y - 0.1, 0.05, 0, 0, 0.2);
    else if (k === 2) t.rod(0.018, 0.12, c, x, y + 0.05, 0.05, 6).rod(0.008, 0.18, STEEL, x, y - 0.1, 0.05, 5);
    else if (k === 3) t.box(0.12, 0.24, 0.012, STEEL, x, y, 0.045).box(0.08, 0.09, 0.03, c, x, y + 0.14, 0.05);
    else t.rod(0.075, 0.03, c, x, y, 0.05, 12, 1, HALF).rod(0.04, 0.035, '#f4ecd6', x, y, 0.05, 10, 1, HALF);
  }
  rack(q, q.back(), w - 0.1, 0.05, 0.92, b.sd, 4, '#8d9296', (g, x, y, z, cw, ch, rr) => { g.box(cw * 0.9, ch * 0.75, 0.24, pick(rr, ['#5f8fa8', '#c8583a', '#6d7073']), x, y + ch * 0.38, z).box(cw * 0.3, ch * 0.2, 0.25, '#f4ecd6', x, y + ch * 0.4, z); }, 0.22);
  s.at(0, 0);
  for (let i = 0; i < 9; i++) s.rod(0.02 + (i % 3) * 0.012, Math.min(h - 0.4, 2.4), i % 3 === 1 ? '#e8e2d2' : i % 3 ? '#6d7073' : '#2d6aa8', m * (w / 2 - 0.12 - (i % 5) * 0.075), Math.min(h - 0.4, 2.4) / 2, b.front + 0.14 + Math.floor(i / 5) * 0.09, 6, 1, -0.06);
  f.solid(m * (w / 2 - 0.45) - (m > 0 ? 0 : 0.42) , b.front, m * (w / 2 - 0.45) + (m > 0 ? 0.42 : 0), b.front + 0.3);
  if (w > 3) { const x = -m * (w / 2 - 0.5); for (const [a, y, c] of [[-0.2, 0, '#2d6aa8'], [0, 0, '#c8362c'], [0.2, 0, '#3f8a52'], [-0.1, 0.2, '#d9a92f'], [0.1, 0.2, '#e8e2d2'], [0, 0.4, '#8c3f86']] as [number, number, string][]) s.rod(0.095, 0.19, c, x + a, y + 0.1, b.front + 0.24, 10).rod(0.097, 0.015, STEEL, x + a, y + 0.195, b.front + 0.24, 10); f.solid(x - 0.3, b.front, x + 0.3, b.front + 0.35); }
  digital(q, m * w * 0.25, 0.95, b.z);
  s.at(0, 0);
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, h - 0.2, b.front - 0.1, 0.4, (x, y, i) => { if (i % 2) s.rod(0.13, 0.05, pick(r, ['#c9a766', '#2d6aa8', '#e8e2d2']), x, y - 0.15, b.front - 0.1, 12, 1, HALF); else s.rod(0.11, 0.18, pick(r, BRIGHT), x, y - 0.16, b.front - 0.1, 10, 1.25); });
  switches(q.side(-m as 1 | -1, b.front * 0.5), 0, 1.6, 0.02);
  light(q, b.front - 0.1, 9);
  const keeper = q.person(0, b.kz, Math.PI, { woman: false, wear: 'shirt', over: 'vest', head: 'cap' });
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: ['hammer', 'paint', 'paint2', 'nails', 'lock', 'tap', 'rope', 'khurpi'], way: 'mix', hello: ['What needs mending?', 'क्या मरम्मत करनी है?'], label: ['Tools and paint', 'औज़ार और पेंट'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 1), Math.min(b.kz, -d + b.sd + 0.3)], desk: [-m * 0.3, 0.96, b.z] });
};
/** Hardware two: a paint shop with a colour card wall and shelves of cans; cement at the side. */
const hardwarePaint: Plan = (q) => {
  const v = lane(q);
  if (!v) return hardwareBoard(q);
  const { f, w, d, h, r, s } = q;
  f.look({ wall: '#f0ece0', dado: pick(r, ['#c8583a', '#2d6a8a']), floor: 'cement', ceiling: '#fbfaf6' });
  counter(q, s.at(v.x, v.mid, v.e < 0 ? HALF : -HALF), v.L, v.D, 0.94, 'steel', '#2d6aa8');
  f.solid(v.x - v.D / 2, v.z1, v.x + v.D / 2, v.z0);
  rack(q, q.side(v.e, v.mid), v.L, 0.15, Math.min(h - 0.4, 2.35), 0.3, 6, STEEL, cans, 0.22);
  rack(q, q.back(), w - 0.1, 0.15, Math.min(h - 0.4, 2.35), 0.32, 5, STEEL, cans, 0.27);
  const o = (-v.e) as 1 | -1;
  const g = q.side(o, v.mid);
  for (let i = 0; i < 48; i++) g.box(v.L / 12 - 0.02, 0.17, 0.012, `hsl(${Math.round((i % 12) * 30)}, ${38 + Math.floor(i / 12) * 9}%, ${78 - Math.floor(i / 12) * 14}%)`, ((i % 12) + 0.5) * (v.L / 12) - v.L / 2, 2.1 - Math.floor(i / 12) * 0.2, 0.012);
  s.at(0, 0);
  const x = o * (w / 2 - 0.36);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 2; i++) s.box(0.62, 0.15, 0.42, k % 2 ? '#a9a197' : '#b5ada0', x, 0.08 + k * 0.155, -d + 0.65 + i * 0.46, (k % 2) * 0.05);
  f.solid(x - 0.32, -d, x + 0.32, -d + 1.35);
  f.solid(-w / 2, -d, w / 2, -d + 0.33);
  s.rod(0.13, 0.5, '#8d9296', v.x, 1.2, v.z1 + 0.35, 12).box(0.34, 0.5, 0.34, '#c8362c', v.x, 1.15, v.z1 + 0.35).box(0.26, 0.12, 0.36, '#f4f1ea', v.x, 1.25, v.z1 + 0.35);
  light(q, -d * 0.5, 10);
  const keeper = q.person(v.kx, v.mid, (v.e * Math.PI) / 2, keeperLook(r));
  sell(q, { keeper, home: [v.kx, v.mid, (v.e * Math.PI) / 2], buyer: [v.bx, v.mid], goods: ['paint', 'paint2', 'hammer', 'nails', 'tap', 'lock', 'rope'], way: 'mix', hello: ['Which shade shall I mix?', 'कौन-सा रंग बना दें?'], label: ['Tools and paint', 'औज़ार और पेंट'], from: (i) => [v.kx, v.z0 - 0.2 - (i / 7) * (v.L - 0.4)], desk: [v.x, 0.96, v.mid] });
};

const BOOKS = ['copy', 'pen', 'colour', 'novel', 'guide', 'map', 'paper', 'bagb', 'calendar'];
/** Bookshop: exercise books in towers on the counter, spines to the ceiling, bags overhead. */
const bookshop: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#e8dcb8', '#c8d8c8', '#e0c8b8']), dado: '', floor: pick(r, ['mosaic', 'red']) });
  const b = split(q, 0.44);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 0.92, 'wood', pick(r, WOOD));
  wall(q, b);
  rack(q, q.back(), w - 0.06, 0.12, Math.min(h - 0.15, 2.7), b.sd, 7, '#8a6a48', books, 0.32, '#6d5138');
  for (const e of [-1, 1] as const) { const L = -b.front - 0.55; if (L > 0.7) rack(q, q.side(e, b.front / 2 - 0.27), L, 0.75, Math.min(h - 0.4, 2.35), 0.24, 5, '#8a6a48', books, 0.32); }
  s.at(0, b.z);
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3, m * 0.85]) if (Math.abs(x) > 0.5) for (let k = 0; k < 9; k++) s.box(0.2, 0.032, 0.27, pick(r, BRIGHT), x + (r() - 0.5) * 0.02, 0.94 + k * 0.034, 0, (r() - 0.5) * 0.2);
  for (let i = 0; i < 5; i++) s.rod(0.045, 0.11, pick(r, BRIGHT), -m * (0.55 + i * 0.12), 0.975, 0.12, 8, 1.1).rod(0.03, 0.16, '#f0d04a', -m * (0.55 + i * 0.12), 1.06, 0.12, 6, 1.4);
  s.at(0, 0);
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, Math.min(h - 0.15, 2.7), b.front - 0.15, 0.42, (x, y) => { const c = pick(r, BRIGHT); s.box(0.28, 0.34, 0.12, c, x, y - 0.24, b.front - 0.15).box(0.2, 0.14, 0.13, pick(r, BRIGHT), x, y - 0.32, b.front - 0.15); });
  q.side(-m as 1 | -1, -0.3).box(0.02, 0.02, 0.02, '#8a6a48', 0, 1, 0.02);
  if (d > 3.6) s.at(m * (w / 2 - 0.4), -0.95).rod(0.02, 0.7, WOOD[0], 0, 0.35, 0, 6).ball(0.17, '#4a8ab8', 0, 0.86, 0).ball(0.172, '#6fa85a', 0.02, 0.87, 0.01, 0.7).rod(0.14, 0.03, WOOD[0], 0, 0.02, 0, 10);
  light(q, b.front - 0.1, 9);
  const keeper = q.person(0, b.kz, Math.PI, { woman: r() < 0.4, over: 'sweater', face: 'glasses', head: 'bare' });
  if (d > 3.4 && w > 3.2) f.person({ x: -m * (w / 2 - 0.55), z: b.bz - 0.02, turn: 0, act: 'count', look: { scale: 0.8, over: 'sweater' } });
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: BOOKS, way: 'fetch', hello: ['Which class are the books for?', 'कौन-सी किताब चाहिए?'], label: ['Books and pens', 'किताब-कॉपी लीजिए'], from: (i) => [((i % 5) / 4 - 0.5) * (w - 0.9), Math.min(b.kz, -d + b.sd + 0.3)], desk: [0, 0.93, b.z] });
};

/** A bicycle drawn from its side, standing along the pen's x. */
function bicycle(s: Stock, x: number, y: number, z: number, color: string, k = 1): void {
  for (const e of [-0.5, 0.5]) s.rod(0.32 * k, 0.025, '#1d1d1f', x + e * k, y + 0.33 * k, z, 16, 1, HALF).rod(0.29 * k, 0.03, '#cfcabc', x + e * k, y + 0.33 * k, z, 16, 1, HALF).rod(0.035, 0.07, STEEL, x + e * k, y + 0.33 * k, z, 6, 1, HALF);
  const bar = (ax: number, ay: number, bx: number, by: number, c = color): void => { const L = Math.hypot(bx - ax, by - ay) * k; s.rod(0.016, L, c, x + ((ax + bx) / 2) * k, y + ((ay + by) / 2) * k, z, 6, 1, 0, Math.atan2(-(bx - ax), by - ay)); };
  bar(-0.5, 0.33, -0.18, 0.82); bar(-0.5, 0.33, -0.05, 0.3); bar(-0.05, 0.3, -0.2, 0.9); bar(-0.05, 0.3, 0.36, 0.8); bar(-0.16, 0.78, 0.36, 0.82); bar(0.5, 0.33, 0.35, 0.98);
  s.box(0.24 * k, 0.05, 0.11, '#3a2a24', x - 0.2 * k, y + 0.94 * k, z).box(0.05, 0.03, 0.46, '#23262a', x + 0.33 * k, y + 1.0 * k, z).box(0.28 * k, 0.02, 0.14, STEEL, x - 0.56 * k, y + 0.7 * k, z).rod(0.08, 0.02, STEEL, x - 0.05 * k, y + 0.3 * k, z + 0.04, 10, 1, HALF);
}
/** Bicycle works: one cycle upside down on the floor, wheels and tyres on every wall. */
const cycle: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#b8a88a', '#9fb0b0', '#c8a888']), dado: '#4a4a4c', floor: 'cement', ceiling: '#a89a80' });
  const t = q.back();
  for (let i = 0; i < Math.floor((w - 0.2) / 0.6); i++) for (let k = 0; k < 2; k++) { const [x, y] = [(i + 0.5) * 0.6 - (Math.floor((w - 0.2) / 0.6) * 0.6) / 2, 2.15 - k * 0.62]; t.rod(0.28, 0.04, '#1d1d1f', x, y, 0.05, 16, 1, HALF).rod(0.245, 0.045, k ? '#c8362c' : '#cfcabc', x, y, 0.05, 16, 1, HALF).rod(0.21, 0.05, '#b8a88a', x, y, 0.05, 14, 1, HALF); }
  s.at(0, 0);
  const bz = -Math.min(1.9, d * 0.6);
  const bx = m * Math.min(0.45, w * 0.14);
  bicycle(s.at(bx, bz, m > 0 ? 0.25 : -0.25), 0, 0, 0, pick(r, ['#2d6aa8', '#23262a', '#a8283a']), Math.min(1, w / 2.9));
  f.solid(bx - 0.75, bz - 0.2, bx + 0.75, bz + 0.2);
  if (d > 3.5) { bicycle(q.side(-m as 1 | -1, -d * 0.62), 0, 0.02, 0.3, pick(r, ['#3f8a52', '#d9652a', '#8c3f86']), 0.9); f.solid(-m * (w / 2 - 0.1) - 0.35, -d * 0.62 - 0.7, -m * (w / 2 - 0.1) + 0.35, -d * 0.62 + 0.7); }
  if (d > 4.2) { const g = s.at(m * (w / 2 - 0.22), -d + 1.1, m < 0 ? HALF : -HALF); counter(q, g, 1.6, 0.4, 0.8, 'plank', '#5d3f28'); g.box(0.24, 0.12, 0.2, '#3f4a42', 0.4, 0.88, 0).box(0.05, 0.03, 0.3, STEEL, 0.4, 0.96, 0.02); f.solid(m * (w / 2) - (m > 0 ? 0.42 : 0), -d + 0.3, m * (w / 2) + (m > 0 ? 0 : 0.42), -d + 1.9); }
  s.at(0, 0);
  const tx = -m * (w / 2 - 0.3);
  s.box(0.42, 0.2, 0.28, '#c8362c', tx, 0.1, -1.15).box(0.38, 0.03, 0.05, STEEL, tx, 0.23, -1.15).rod(0.035, 0.6, '#2d6aa8', tx + m * 0.36, 0.32, -1.05, 8).box(0.2, 0.03, 0.03, '#23262a', tx + m * 0.36, 0.64, -1.05);
  for (let i = 0; i < 4; i++) s.box(0.02, 0.015, 0.2, STEEL, bx - 0.2 + i * 0.1, 0.01, bz + 0.45, i * 0.7);
  const L = Math.min(1.9, d - 1.6);
  if (L > 0.8) {
    const g = q.side(m, -0.75 - L / 2);
    g.box(L, 0.8, 0.03, '#6d5138', 0, 1.62, 0.015).box(L, 0.03, 0.22, '#8a6a48', 0, 1.14, 0.12);
    for (let i = 0; i < Math.floor(L / 0.15); i++) { const [a, k] = [(i + 0.5) * 0.15 - L / 2, i % 4]; g.box(0.022, 0.2 + k * 0.05, 0.02, k % 2 ? STEEL : '#c8362c', a, 1.76 - k * 0.025, 0.04).box(k === 2 ? 0.09 : 0.05, 0.045, 0.025, k === 2 ? '#23262a' : STEEL, a, 1.88, 0.04).box(0.1, 0.09 + k * 0.02, 0.14, pick(r, BRIGHT), a, 1.2 + k * 0.01, 0.12); }
    for (let i = 0; i < Math.floor(L / 0.32); i++) g.rod(0.12, 0.05, '#8d9296', (i + 0.5) * 0.32 - L / 2, 1.42, 0.05, 12, 1, HALF).rod(0.04, 0.055, '#23262a', (i + 0.5) * 0.32 - L / 2, 1.42, 0.05, 6, 1, HALF);
    const o = q.side(-m as 1 | -1, -0.8 - L / 2);
    for (let i = 0; i < Math.max(1, Math.floor(L / 0.95)); i++) bicycle(o, (i + 0.5 - Math.max(1, Math.floor(L / 0.95)) / 2) * 0.95, 1.35, 0.14, pick(r, BRIGHT), 0.56);
  }
  s.at(0, 0);
  if (w > 3.4 && d > 3.4) { for (let k = 0; k < 6; k++) tyre(s, -m * (w / 2 - 0.42), 0.04 + k * 0.065, -d + 0.45, 0.31, true); f.solid(-m * (w / 2 - 0.4) - 0.34, -d, -m * (w / 2 - 0.4) + 0.34, -d + 0.8); s.at(0, 0); }
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, Math.min(h - 0.15, 2.7), -d * 0.45, 0.3, (x, y, i) => { s.rod(0.12, 0.03, i % 2 ? '#23262a' : '#a8283a', x, y - 0.14, -d * 0.45, 12, 1, HALF); });
  light(q, bz + 0.4, 8);
  const home: [number, number, number] = [bx, Math.max(bz - 0.62, -d + 0.35), Math.PI];
  const keeper = f.person({ x: home[0], z: home[1], turn: Math.PI, look: { woman: false, wear: 'shirt', over: 'vest', head: 'gamcha' }, act: 'hammer' });
  sell(q, { keeper, home, buyer: [bx - m * 0.1, bz + 0.82], goods: ['bell', 'pump', 'patch', 'cyclelock', 'saddle', 'tube'], way: 'fit', hello: ['Air, a puncture, or a new part?', 'हवा, पंचर या नया सामान?'], label: ['Bicycle parts', 'साइकिल का सामान'], from: (i) => [Math.max(-w / 2 + 0.4, Math.min(w / 2 - 0.4, bx + (i % 2 ? 0.7 : -0.7))), Math.max(-d + 0.45, bz - 0.55)], desk: [bx, 0.5, bz] });
};

/** Television and appliance shop: a wall of screens showing the same moving picture. */
const electronics: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#dfe4ea', '#e8dcd0', '#d0dcd8']), dado: '', floor: 'tiles', ceiling: '#fbfaf6' });
  const v = screen();
  const wide = Math.min(w - 0.5, 4.8);
  const cols = Math.max(2, Math.floor(wide / 0.95));
  const t = q.back();
  t.box(wide + 0.1, 1.75, 0.05, '#2c2f36', 0, 1.55, 0.03);
  const face = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), v.mat, cols * 2);
  const at = new THREE.Matrix4();
  for (let i = 0; i < cols * 2; i++) { const W = i % 3 ? 0.72 : 0.84; const [x, y] = [((i % cols) + 0.5 - cols / 2) * (wide / cols), i < cols ? 1.98 : 1.2]; t.box(W + 0.05, W * 0.56 + 0.05, 0.05, '#0f1012', x, y, 0.08); face.setMatrixAt(i, at.makeTranslation(x, y, -d + 0.112).scale(new THREE.Vector3(W, W * 0.56, 1))); }
  f.add(face);
  f.tick(v.run);
  const z = -d + 0.35;
  const n = Math.floor((w - 0.6) / 0.7);
  for (let i = 0; i < n; i++) s.at((i + 0.5 - n / 2) * 0.7, z).box(0.6, 0.6, 0.5, pick(r, ['#c9a06a', '#d9b27a', '#e8e2d2']), 0, 0.3, 0).box(0.4, 0.3, 0.51, '#2d4a78', 0, 0.32, 0);
  f.solid(-w / 2, -d, w / 2, z + 0.26);
  const L = d - 1.5;
  const e = m;
  if (L > 0.8) for (let i = 0; i < Math.floor(L / 0.75); i++) { const p = q.side(e, -1.1 - i * 0.75 - 0.2); if (i % 2) p.box(0.62, 1.55, 0.6, pick(r, ['#a8283a', '#c9ced1', '#3a4a5a']), 0, 0.79, 0.32).box(0.6, 0.02, 0.61, '#1d1d1f', 0, 1.1, 0.32).box(0.03, 0.35, 0.04, STEEL, 0.24, 0.85, 0.63); else p.box(0.6, 0.82, 0.56, '#eef0f0', 0, 0.42, 0.3).rod(0.19, 0.03, '#4a5a66', 0, 0.42, 0.59, 14, 1, HALF).rod(0.15, 0.035, '#9fb8c4', 0, 0.42, 0.59, 14, 1, HALF).box(0.5, 0.07, 0.02, '#23262a', 0, 0.75, 0.585); }
  if (L > 0.8) f.solid(e * (w / 2) - (e > 0 ? 0.62 : 0), -d, e * (w / 2) + (e > 0 ? 0 : 0.62), -0.95);
  s.at(0, 0);
  const cx = -m * (w / 2 - Math.min(0.55, w * 0.2));
  const cw = Math.min(1, w * 0.36);
  const cz = -Math.min(d - 1.25, 1.95);
  counter(q, s.at(cx, cz), cw, 0.42, 0.94, 'wood', '#3a4a5a');
  register(s, 0, 0.95, 0);
  f.solid(cx - cw / 2, cz - 0.21, cx + cw / 2, cz + 0.21);
  strings(q, s.at(0, 0), -w / 2 + 0.3, w / 2 - 0.3, h - 0.12, -d * 0.5, 0.36, (x, y, i) => { s.ball(0.055, i % 2 ? '#fdfbf0' : '#ffe8a0', x, y - 0.16 - (i % 3) * 0.08, -d * 0.5).rod(0.004, 0.12 + (i % 3) * 0.08, '#23262a', x, y - 0.06 - (i % 3) * 0.04, -d * 0.5, 4); });
  rack(q, q.side(-m as 1 | -1, cz - 0.1), Math.min(1.7, d - 1.3), 1.25, 2.3, 0.26, 3, STEEL, (k, x, y, zz, cw2, ch, rr, i) => (i % 2 ? packs(k, x, y, zz, cw2, ch, rr, i) : gear(k, x, y, zz, cw2, ch, rr, i)), 0.3);
  light(q, -d * 0.4, 9);
  const home: [number, number, number] = [cx, Math.max(cz - 0.55, z + 0.5), Math.PI];
  const keeper = q.person(home[0], home[1], home[2], { woman: false, wear: 'shirt', over: 'jacket', head: 'bare' });
  if (d > 3.8 && w > 3.6) f.person({ x: m * 0.2, z: -d + 1.5, turn: 0, act: 'point' });
  sell(q, { keeper, home, buyer: [cx + m * Math.min(0.25, w * 0.08), cz + 0.7], goods: ['bulb', 'torch', 'radio', 'iron', 'heater', 'clock', 'clock2', 'tv'], way: 'unbox', hello: ['Everything has a guarantee.', 'सब पर गारंटी है। क्या दिखाएँ?'], label: ['Lights and appliances', 'बिजली का सामान'], from: (i) => [cx + m * (0.3 + (i % 3) * 0.2), z + 0.5], desk: [cx, 0.95, cz] });
};

/** Pots and pans: towers of steel on the floor, brass on the shelves, ladles on hooks. */
const utensils: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#e0d0b0', '#c8d4dc']), dado: '#8a5a3a', floor: 'mosaic' });
  const b = split(q, 0.56);
  rack(q, q.back(), w - 0.06, 0.4, Math.min(h - 0.2, 2.55), b.sd, 5, '#8f6a42', pots, 0.34, '#5d3f28');
  for (const e of [-1, 1] as const) { const L = d - b.sd - 0.75; if (L > 0.6) rack(q, q.side(e, -0.6 - L / 2), L, 0.9, 2.2, 0.26, 3, '#8f6a42', e === m ? tins : pots, 0.32); }
  const cw = Math.min(1.5, w * 0.48);
  counter(q, s.at(0, b.z), cw, b.D, 0.7, 'plank', '#6d5138');
  wall(q, b);
  s.at(0, 0);
  digital(q, m * cw * 0.25, 0.71, b.z);
  for (const e of [-1, 1]) for (let i = 0; i < Math.floor((w / 2 - cw / 2) / 0.42); i++) { const [x, big] = [e * (cw / 2 + 0.25 + i * 0.42), 0.2 - (i % 2) * 0.04]; const c = i % 2 ? '#c9973e' : STEEL; for (let k = 0; k < 6; k++) s.rod(big * (1 - k * 0.05), 0.13, k % 2 && e > 0 ? pick(r, BRIGHT) : c, x, 0.08 + k * 0.14, b.z, 12, 1.12); }
  strings(q, s, -w / 2 + 0.15, w / 2 - 0.15, Math.min(h - 0.15, 2.55), b.front - 0.05, 0.19, (x, y, i) => { if (i % 3) s.rod(0.006, 0.26, STEEL, x, y - 0.13, b.front - 0.05, 4).rod(0.045, 0.03, STEEL, x, y - 0.28, b.front - 0.05, 8, 1.3); else s.rod(0.09, 0.06, '#3a3a3c', x, y - 0.18, b.front - 0.05, 10, 1, HALF).box(0.02, 0.16, 0.02, '#23262a', x, y - 0.05, b.front - 0.05); });
  light(q, b.front, 9);
  const keeper = q.person(0, b.kz, Math.PI, keeperLook(r));
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: ['steel', 'cooker', 'bucket', 'flask', 'kadhai', 'diya', 'vase'], way: 'weigh', hello: ['Steel, brass or iron?', 'स्टील, पीतल या लोहा?'], label: ['Pots and lamps', 'बर्तन लीजिए'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 0.9), Math.min(b.kz, -d + b.sd + 0.3)], desk: [-m * cw * 0.2, 0.71, b.z] });
};

/** Furniture: beds, cupboards and chairs piled along the walls, a carpenter's desk by the door. */
const furniture: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#d8ccb0', '#b8c4b0', '#d4b8a0']), dado: '', floor: 'cement', ceiling: '#c9b89a' });
  const n = Math.floor((w - 0.1) / 0.95);
  for (let i = 0; i < n; i++) {
    const t = q.back((i + 0.5 - n / 2) * 0.95);
    const c = pick(r, WOOD);
    if (i % 3 === 0) t.box(0.88, Math.min(h - 0.5, 1.95), 0.5, '#8d9a9f', 0, Math.min(h - 0.5, 1.95) / 2, 0.27).box(0.4, 1.7, 0.02, '#a3b0b5', -0.21, 1, 0.53).box(0.4, 1.7, 0.02, '#a3b0b5', 0.21, 1, 0.53).box(0.26, 0.9, 0.024, '#d3e4ec', 0.21, 1.2, 0.535).box(0.04, 0.1, 0.03, '#c9a24a', -0.03, 1, 0.55);
    else if (i % 3 === 1) t.box(0.88, 0.75, 0.42, c, 0, 0.38, 0.22).box(0.8, 0.2, 0.02, '#a07c50', 0, 0.58, 0.44).box(0.8, 0.2, 0.02, '#a07c50', 0, 0.3, 0.44).box(0.7, 0.9, 0.04, c, 0, 1.3, 0.05).box(0.6, 0.8, 0.045, '#d3e4ec', 0, 1.3, 0.055);
    else t.box(0.86, 1.8, 0.3, c, 0, 0.9, 0.16).box(0.78, 0.03, 0.31, '#caa671', 0, 0.6, 0.17).box(0.78, 0.03, 0.31, '#caa671', 0, 1.05, 0.17).box(0.78, 0.03, 0.31, '#caa671', 0, 1.45, 0.17);
  }
  f.solid(-w / 2, -d, w / 2, -d + 0.55);
  s.at(0, 0);
  const L = Math.min(1.95, d - 1.6);
  if (w > 3.3 && L > 1.2) { const [x, z] = [m * (w / 2 - 0.62), -1.0 - L / 2]; s.box(1.15, 0.12, L, '#7a5233', x, 0.36, z).box(1.08, 0.16, L - 0.1, pick(r, ['#5f8f8f', '#c98a9a', '#d9d4c7']), x, 0.5, z).box(1.15, 0.85, 0.07, '#5d3f28', x, 0.55, z - L / 2).box(0.9, 0.5, 0.075, '#8f6a42', x, 0.66, z - L / 2).box(0.8, 0.1, 0.28, '#f4f1ea', x, 0.62, z - L / 2 + 0.25); for (const a of [-0.5, 0.5]) for (const c of [-L / 2 + 0.08, L / 2 - 0.08]) s.box(0.08, 0.32, 0.08, '#5d3f28', x + a, 0.16, z + c); f.solid(x - 0.58, z - L / 2, x + 0.58, z + L / 2); }
  const cx = -m * (w / 2 - 0.35);
  for (let k = 0; k < 7; k++) chair(s.at(0, 0, 0, k * 0.085), cx, -d + 1.05, HALF * m, k % 2 ? '#c8362c' : '#a8283a');
  s.at(0, 0);
  const dz = -Math.min(1.7, d * 0.45);
  table(s, cx + m * 0.12, dz, 0.75, 0.5, '#a07c50', 0.74);
  register(s, cx + m * 0.12, 0.77, dz);
  f.solid(cx + m * 0.12 - 0.38, dz - 0.25, cx + m * 0.12 + 0.38, dz + 0.25);
  if (d > 4.2) { const x = -m * 0.35; table(s, x, -d + 1.35, 1.1, 0.7, '#8f6a42', 0.72); stool(s, x, -d + 1.35, 1.17, '#caa671'); f.solid(x - 0.55, -d + 0.95, x + 0.55, -d + 1.7); }
  if (w > 4.8 && d > 4.4) {
    const [x, z] = [m * 0.15, -1.75];
    s.rod(0.36, 0.04, '#b8854a', x, 0.42, z, 14).rod(0.05, 0.4, '#8f6a42', x, 0.2, z, 6).rod(0.22, 0.03, '#8f6a42', x, 0.02, z, 12).rod(0.05, 0.16, '#5f8f8f', x, 0.52, z, 8, 0.6).ball(0.07, '#d9a0a8', x, 0.65, z);
    for (const a of [0.5, 2.6]) { const [px, pz] = [x + Math.cos(a) * 0.62, z - Math.sin(a) * 0.5]; s.rod(0.24, 0.05, '#c99a5a', px, 0.4, pz, 12).rod(0.2, 0.38, '#a87a42', px, 0.19, pz, 8, 0.8); for (let i = 0; i < 5; i++) { const b = a - 0.9 + i * 0.45; s.box(0.05, 0.42, 0.03, '#c99a5a', px + Math.cos(b) * 0.22, 0.62, pz - Math.sin(b) * 0.22, b); } }
    f.solid(x - 0.72, z - 0.62, x + 0.72, z + 0.36);
  }
  for (const e of [-1, 1] as const) for (let i = 0; i < Math.floor((d - 1.2) / 0.8); i++) { const g = q.side(e, -0.95 - i * 0.8); const c = pick(r, WOOD); if ((i + (e > 0 ? 1 : 0)) % 2) g.box(0.5, 0.72, 0.04, c, 0, 1.75, 0.02).box(0.4, 0.62, 0.045, '#d3e4ec', 0, 1.75, 0.022).box(0.3, 0.08, 0.05, c, 0, 2.15, 0.02); else { g.box(0.62, 0.03, 0.2, c, 0, 1.45, 0.1).box(0.62, 0.03, 0.2, c, 0, 1.8, 0.1).box(0.03, 0.5, 0.2, c, -0.3, 1.62, 0.1).box(0.03, 0.5, 0.2, c, 0.3, 1.62, 0.1); for (let k = 0; k < 3; k++) g.rod(0.045, 0.14, pick(r, BRIGHT), (k - 1) * 0.18, 1.54, 0.1, 8, 0.7); } }
  s.at(0, 0);
  if (d > 5) for (let i = 0; i < 4; i++) s.rod(0.15, 1.05, pick(r, ['#c98a9a', '#7a9ab8', '#d9c48a', '#8fae7a']), m * (w / 2 - 0.62), 0.16 + Math.floor(i / 2) * 0.27, -d + 0.8 + (i % 2) * 0.31, 10, 1, 0, HALF).rod(0.06, 1.06, '#f4f1ea', m * (w / 2 - 0.62), 0.16 + Math.floor(i / 2) * 0.27, -d + 0.8 + (i % 2) * 0.31, 8, 1, 0, HALF);
  calendar(q.side(-m as 1 | -1, dz - 0.4), 0, 1.7, 0.03, r);
  light(q, -d * 0.5, 9);
  const home: [number, number, number] = [cx + m * 0.12, Math.max(dz - 0.55, -d + 0.8), Math.PI];
  const keeper = q.person(home[0], home[1], home[2], { woman: false, wear: 'kurta', over: 'vest', head: 'bare', face: 'beard' });
  sell(q, { keeper, home, buyer: [Math.max(-w / 2 + 0.45, Math.min(w / 2 - 0.45, cx + m * 0.3)), dz + 0.72], goods: ['stool', 'shelf', 'mirror', 'mattress', 'pillow', 'doll'], way: 'fetch', hello: ['Real sal wood. Knock on it!', 'असली साल की लकड़ी है, ठोक के देखिए!'], label: ['Furniture', 'फर्नीचर देखिए'], from: (i) => [Math.max(-w / 2 + 0.6, Math.min(w / 2 - 0.6, cx + m * (0.6 + (i % 3) * 0.3))), Math.max(-d + 0.95, home[1] - 0.6)], desk: [cx + m * 0.12, 0.77, dz] });
};

/** Flour mill: hopper, belt and motor; sacks and tins of grain waiting with their owners' marks. */
const mill: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: '#d8d0bc', dado: '', floor: 'cement', ceiling: '#b0a48c' });
  const x = m * Math.min(w / 2 - 0.6, 0.85);
  const z = -Math.min(d - 0.75, Math.max(1.75, d * 0.56));
  s.at(0, 0).box(0.8, 0.5, 0.7, '#5f666a', x, 0.25, z).rod(0.36, 0.3, '#a8543a', x, 0.66, z, 14).rod(0.38, 0.04, '#23262a', x, 0.82, z, 14).rod(0.18, 0.5, '#c9c4b6', x, 1.18, z, 4, 2.1).rod(0.36, 0.03, '#d8a85a', x, 1.4, z, 4, 1, 0, 0, HALF / 2).box(0.16, 0.07, 0.34, STEEL, x, 0.52, z + 0.45, 0, 0.4);
  s.box(0.42, 0.34, 0.36, '#2d6a4a', x - m * 1.02, 0.2, z - 0.1).rod(0.17, 0.05, '#23262a', x - m * 1.02, 0.42, z + 0.12, 12, 1, HALF).rod(0.24, 0.05, '#23262a', x - m * 0.3, 0.8, z + 0.36, 12, 1, HALF);
  s.box(0.85, 0.02, 0.05, '#1d1d1f', x - m * 0.66, 0.72, z + 0.24, 0, 0, m * -0.42).box(0.85, 0.02, 0.05, '#1d1d1f', x - m * 0.66, 0.44, z + 0.24, 0, 0, m * -0.3);
  sack(s, x, z + 0.68, 0.17, 0.3, '#f0e2c4', '#e8e0cc');
  f.solid(Math.min(x - 0.42, x - m * 1.25), z - 0.38, Math.max(x + 0.42, x - m * 1.25), z + 0.4);
  f.solid(x - 0.2, z + 0.38, x + 0.2, z + 0.86);
  for (let i = 0; i < Math.floor((d - 1.2) / 0.46); i++) { const sx = -m * (w / 2 - 0.26); const sz = -0.95 - i * 0.46; if (Math.abs(sz - z) < 0.6 && w < 3.4) continue; if (i % 3 === 1) s.rod(0.17, 0.42, '#c9ced1', sx, 0.21, sz, 10).rod(0.175, 0.03, '#8d9296', sx, 0.43, sz, 10).box(0.12, 0.08, 0.35, pick(r, BRIGHT), sx, 0.24, sz); else sack(s, sx, sz, 0.2, 0.36 + (i % 2) * 0.14, pick(r, ['#d8a85a', '#e6c25a', '#e8dcc0', '#c98a3a'])); f.solid(sx - 0.2, sz - 0.2, sx + 0.2, sz + 0.2); }
  rack(q, q.back(), w - 0.3, 1.35, 2.3, 0.26, 2, '#8a6a48', (t, a, y, b, cw, ch, rr, i) => (i % 2 ? packs(t, a, y, b, cw, ch, rr, i) : jars(t, a, y, b, cw, ch, rr, i)), 0.3);
  if (d > 3) {
    const [gx, gz] = [m * (w / 2 - 0.36), -0.95];
    s.at(gx, gz, -m * HALF).box(0.42, 0.07, 0.5, '#3f5f7a', 0, 0.06, 0.05).box(0.38, 0.02, 0.46, '#8d9296', 0, 0.105, 0.05).box(0.06, 0.95, 0.06, '#3f5f7a', 0, 0.55, -0.22).rod(0.17, 0.06, '#f4f1ea', 0, 1.12, -0.2, 14, 1, HALF).box(0.012, 0.13, 0.065, '#c8362c', 0.02, 1.16, -0.2, 0, 0, -0.4);
    f.solid(gx - 0.28, gz - 0.25, gx + 0.28, gz + 0.25);
    const g = q.side(m, -1.9);
    for (let i = 0; i < 3; i++) g.rod(0.19 - i * 0.02, 0.05, ['#c9973e', '#8f6a42', '#8d9296'][i], -0.3 + i * 0.42, 1.75, 0.04, 14, 1, HALF).rod(0.16 - i * 0.02, 0.054, '#d8d0bc', -0.3 + i * 0.42, 1.75, 0.04, 14, 1, HALF);
  }
  if (w > 4 && d > 3.6) {
    const px = -m * (w / 2 - 0.95);
    s.at(px, -d + 0.5).box(1, 0.08, 0.7, '#8a6a48', 0, 0.05, 0);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - k; i++) s.box(0.3, 0.2, 0.55, pick(r, ['#e8dcc0', '#d9cba4', '#c9b48a', '#f0e8d4']), (i - (2 - k) / 2) * 0.32, 0.19 + k * 0.2, 0, (i + k) * 0.05).box(0.15, 0.08, 0.552, pick(r, BRIGHT), (i - (2 - k) / 2) * 0.32, 0.2 + k * 0.2, 0.004, (i + k) * 0.05);
    f.solid(px - 0.5, -d, px + 0.5, -d + 0.86);
  }
  if (d > 3) for (let k = 0; k < 2; k++) for (let i = 0; i < Math.floor((d - 1.4) / 0.62); i++) q.side(-m as 1 | -1, -1 - i * 0.62).box(0.36, 0.44, 0.012, pick(r, BRIGHT), 0, 1.95 - k * 0.5, 0.01).box(0.26, 0.16, 0.016, '#f4ecd6', 0, 2.0 - k * 0.5, 0.01).rod(0.06, 0.018, '#d8a85a', 0, 1.83 - k * 0.5, 0.01, 8, 1, HALF);
  s.at(0, 0);
  for (let i = 0; i < 5; i++) s.ball(0.02, '#e8dcc0', x + Math.cos(i) * 0.5, 0.01, z + 0.7 + Math.sin(i) * 0.3, 0.3, 5, 5);
  digital(q, x - m * 1.02, 0.38, z - 0.1);
  steam(q, [[x, 0.62, z + 0.6]]);
  const wheel = f.add(new Stock().rod(0.26, 0.04, '#3a3a3c', 0, 0, 0, 12, 1, HALF).box(0.44, 0.05, 0.05, '#c9ced1', 0, 0, 0.01).box(0.05, 0.44, 0.05, '#c9ced1', 0, 0, 0.01).mesh());
  wheel.position.set(x - m * 0.3, 0.8, z + 0.4);
  f.tick((dt) => { wheel.rotation.z -= dt * 7; });
  light(q, z + 0.6, 8);
  const home: [number, number, number] = [x - m * 0.62, Math.max(z - 0.62, -d + 0.32), Math.PI];
  const keeper = q.person(home[0], home[1], home[2], { woman: false, wear: 'lungi', over: 'vest', head: 'gamcha', accent: '#d8cfb8' });
  sell(q, { keeper, home, buyer: [Math.max(-w / 2 + 0.75, Math.min(w / 2 - 0.75, x - m * 0.72)), Math.min(-0.5, z + 0.8)], goods: ['atta', 'sattu', 'besan', 'makka', 'chokar', 'oil'], way: 'grind', hello: ['What shall I grind?', 'क्या पीस दें?'], label: ['Fresh flour', 'आटा पिसवाइए'], from: () => [x - m * 0.5, home[1]], desk: [x, 0.33, z + 0.68] });
};

/** Tyre and puncture shop: towers of tyres, a water tub, compressor and a bike on its stand. */
const tyreShop: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#8f9a9f', '#b0a088', '#a8b0a0']), dado: '#2c2f33', floor: 'cement', ceiling: '#8f8a80' });
  s.at(0, 0);
  const n = Math.floor((w - 0.2) / 0.72);
  for (let i = 0; i < n; i++) { const x = (i + 0.5 - n / 2) * 0.72; const k0 = 5 + ((i * 3 + (f.plan.seed % 4)) % 8); for (let k = 0; k < k0; k++) tyre(s, x + (r() - 0.5) * 0.04, 0.07 + k * 0.128, -d + 0.4, 0.32, true); }
  for (let i = 0; i < Math.floor((w - 0.3) / 0.62); i++) tyre(q.back(), (i + 0.5) * 0.62 - (Math.floor((w - 0.3) / 0.62) * 0.62) / 2, Math.min(h - 0.45, 2.3), 0.12, 0.28, false);
  f.solid(-w / 2, -d, w / 2, -d + 0.74);
  s.at(0, 0);
  const cx = m * (w / 2 - 0.42);
  s.rod(0.2, 0.75, '#c8362c', cx, 0.42, -Math.min(1.5, d * 0.5), 12, 1, HALF).rod(0.09, 0.2, '#23262a', cx, 0.7, -Math.min(1.5, d * 0.5), 8).rod(0.05, 0.06, '#f4f1ea', cx, 0.83, -Math.min(1.5, d * 0.5), 10);
  f.solid(cx - 0.24, -Math.min(1.5, d * 0.5) - 0.4, cx + 0.24, -Math.min(1.5, d * 0.5) + 0.4);
  const bx = -m * (w / 2 - 0.5);
  const bz = -Math.min(1.6, d * 0.5);
  s.rod(0.32, 0.22, '#3f6a8a', bx, 0.11, bz, 14, 1.1).rod(0.34, 0.01, '#5a7a7a', bx, 0.215, bz, 14);
  tyre(s, bx + 0.02, 0.3, bz + 0.05, 0.27, false, 0.6);
  f.solid(bx - 0.34, bz - 0.34, bx + 0.34, bz + 0.34);
  if (d > 3.7) { counter(q, s.at(m * (w / 2 - 0.22), -d + 1.45, m < 0 ? HALF : -HALF), 1.2, 0.4, 0.82, 'plank', '#3a3a3c'); s.box(0.2, 0.18, 0.15, '#3f4a52', -0.3, 0.92, 0).box(0.2, 0.18, 0.15, '#c8362c', 0, 0.92, 0).rod(0.05, 0.2, '#d9a92f', 0.3, 0.93, 0, 8); f.solid(m * (w / 2) - (m > 0 ? 0.42 : 0), -d + 0.8, m * (w / 2) + (m > 0 ? 0 : 0.42), -d + 2.1); }
  rack(q, q.side(-m as 1 | -1, -d * 0.55), Math.min(1.6, d - 1.4), 1.2, 2.1, 0.24, 2, STEEL, (t, x, y, z, cw, ch, rr, i) => (i % 2 ? bottles(t, x, y, z, cw, ch, rr, i) : cartons(t, x, y, z, cw, ch, rr, i)), 0.26);
  s.at(0, 0);
  for (let i = 0; i < 6; i++) s.box(0.025, 0.015, 0.22, STEEL, (i - 2.5) * 0.12, 0.01, bz - 0.35, i * 0.5);
  light(q, bz, 8);
  const hz = Math.max(-d + 1.05, bz - 0.5);
  const keeper = f.person({ x: 0, z: hz, turn: Math.PI, look: { woman: false, wear: 'shirt', over: 'sweater', head: 'cap', top: '#3f4a52', low: '#2b2f3a' }, act: 'hammer' });
  sell(q, { keeper, home: [0, hz, Math.PI], buyer: [0, Math.min(-0.55, hz + 1.05)], goods: ['tube', 'tyre', 'engine', 'battery', 'patch', 'rag', 'helmet'], way: 'fit', hello: ['Puncture or a new tyre?', 'पंचर है या नया टायर?'], label: ['Tyres and parts', 'टायर-पार्ट्स लीजिए'], from: (i) => [(i % 2 ? 1 : -1) * Math.min(0.7, w / 2 - 0.5), Math.min(hz, -d + 1.05)], desk: [0, 0.3, hz + 0.4] });
};

/** Gifts, toys, bangles and clocks: small bright things from floor to ceiling. */
const gifts: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#f0c8d8', '#d8d0f0', '#c8e8dc']), dado: '', floor: 'tiles', ceiling: '#fffaf4' });
  const b = split(q, 0.5);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 0.96, 'glass', '#8c3f86', (t, x, y, z, cw, _h, rr, i) => { const c = pick(rr, BRIGHT); if (i % 2) for (let k = 0; k < 4; k++) t.rod(0.04, 0.02, k % 2 ? c : '#f0c040', x, y + 0.02 + k * 0.022, z, 10); else t.box(cw * 0.7, 0.05, 0.12, c, x, y + 0.03, z).ball(0.02, '#f4f1ea', x, y + 0.07, z); });
  wall(q, b);
  rack(q, q.back(), w - 0.06, 0.95, Math.min(h - 0.2, 2.55), b.sd, 4, '#f4f1ea', toys, 0.27, '#e0a8c0');
  for (const e of [-1, 1] as const) { const L = -b.front - 0.6; if (L > 0.7) { rack(q, q.side(e, b.front / 2 - 0.3), L, 0.7, 2.2, 0.22, 4, '#f4f1ea', e === m ? toys : jars, 0.24); } }
  const t = q.back();
  wallClock(q, t, -m * 0.4, h - 0.32, 0.05, '#8a2f26');
  s.at(0, 0);
  strings(q, s, -w / 2 + 0.15, w / 2 - 0.15, Math.min(h - 0.12, 2.8), b.front, 0.3, (x, y, i) => { if (i % 3 === 0) s.ball(0.12, BRIGHT[i % 10], x, y - 0.2, b.front, 1.15); else if (i % 3 === 1) strip(q, s, b.front, 0.4)(x, y); else s.box(0.02, 0.26, 0.02, '#e8c65a', x, y - 0.12, b.front).box(0.14, 0.14, 0.02, BRIGHT[(i * 3) % 10], x, y - 0.3, b.front, 0, 0, HALF / 2); });
  light(q, b.front, 11);
  const keeper = q.person(0, b.kz, Math.PI, { woman: true, wear: 'saree', over: 'shawl', head: 'bare' });
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: ['toycar', 'doll', 'clock', 'clock2', 'tower', 'bangle', 'jhumka', 'mirror', 'soap'], way: 'fetch', hello: ['Is it a present?', 'किसी को देना है क्या?'], label: ['Gifts and toys', 'गिफ्ट-खिलौने देखिए'], from: (i) => [((i % 5) / 4 - 0.5) * (w - 0.9), Math.min(b.kz, -d + b.sd + 0.3)], desk: [0, 0.98, b.z] });
};

export const WARES = { mobile: [mobileCase, mobileRepair], medicine: [medicine], hardware: [hardwareBoard, hardwarePaint], books: [bookshop], cycle: [cycle], electronics: [electronics], utensils: [utensils], furniture: [furniture], mill: [mill], tyre: [tyreShop], gift: [gifts] };
