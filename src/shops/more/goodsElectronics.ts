import * as THREE from 'three';
import { glow, paint } from '../../models';
import { sell } from '../deal';
import { chair, counter, gear, rack, strings, type Fill, type Shop, type Side } from '../parts';
import { screen, split } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { board, clamp, crates, DARK, disc, face, flank, HALF, other, part, solidAt, work, type Plan } from './goodsKit';

const WIRES = ['#c23c30', '#1d1d1f', '#e0b02c', '#2f8a4a', '#2f62a8', '#e8e2d2', '#d9652a'] as const;
/** Ceiling fans of many colours, drawn as one mesh; two of three turn. */
function fans(q: Shop, spots: [number, number, number][]): void {
  const one = new Stock().box(0.022, 0.36, 0.022, '#e8e8e8', 0, 0.2, 0).rod(0.1, 0.12, '#ffffff', 0, 0, 0, 8, 0.8);
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; face(one.box(0.12, 0.012, 0.34, '#ffffff', Math.sin(a) * 0.26, 0, Math.cos(a) * 0.26, a, 0.1), 0.12, 0.05, 0, '#c9a24a', Math.sin(a) * 0.379, -0.019, Math.cos(a) * 0.379, a, HALF + 0.1); }
  const m = new THREE.InstancedMesh(one.mesh().geometry, paint, spots.length);
  const at = new THREE.Matrix4();
  spots.forEach((p, i) => { m.setColorAt(i, new THREE.Color(pick(q.r, ['#7a4a2c', '#f0eadc', '#2f4f6a', '#8a2f2a', '#c9b07a', '#3f5f4a', '#f0eadc']))); m.setMatrixAt(i, at.makeRotationY(q.r() * 6).setPosition(...p)); });
  let t = q.r() * 9;
  q.f.tick((dt) => {
    t += dt;
    for (let i = 0; i < spots.length; i++) if (i % 3 !== 1) m.setMatrixAt(i, at.makeRotationY(-t * (2.2 + (i % 4) * 1.6)).setPosition(spots[i][0], spots[i][1], spots[i][2]));
    m.instanceMatrix.needsUpdate = true;
  });
  m.frustumCulled = false;
  q.f.add(m);
}
/** A desert cooler with straw sides, its back to the wall under the pen. */
function cooler(s: Stock, x: number, c: string): void {
  s.box(0.6, 0.16, 0.5, '#5f6a70', x, 0.17, 0.28).box(0.58, 0.76, 0.48, c, x, 0.62, 0.28).box(0.586, 0.48, 0.32, '#9a7a44', x, 0.6, 0.27).rod(0.2, 0.02, '#26323a', x, 0.62, 0.525, 12, 1, HALF).box(0.44, 0.06, 0.02, DARK, x, 0.92, 0.525);
  for (let i = 0; i < 3; i++) s.box(0.07, 0.34, 0.012, '#6fb0cc', x, 0.62, 0.538, 0, 0, i * 1.05 + 0.3).box(0.42, 0.01, 0.012, '#e2e6e2', x, 0.52 + i * 0.1, 0.55);
  for (const e of [-0.24, 0.24]) s.box(0.04, 0.09, 0.4, DARK, x + e, 0.045, 0.27).box(0.035, 0.035, 0.02, '#e8e2d2', x + e * 0.4, 0.92, 0.54, 0, 0, 0.6);
  s.box(0.17, 0.11, 0.012, '#f0d04a', x + 0.16, 1.03, 0.45, 0, -0.2);
}
/** An old picture-tube set with a paper tag, waiting for repair. */
function oldSet(s: Stock, x: number, y: number, k: number, r: () => number): void {
  s.box(0.56 * k, 0.44 * k, 0.24 * k, pick(r, ['#3a2d26', '#2b2d31', '#6a5a4c']), x, y + 0.22 * k, 0.34).box(0.36 * k, 0.32 * k, 0.24 * k, '#1f2124', x, y + 0.2 * k, 0.14).box(0.4 * k, 0.33 * k, 0.02, '#4f5f58', x - 0.05 * k, y + 0.23 * k, 0.345 + 0.12 * k).box(0.08, 0.12, 0.012, '#f4ecd6', x + 0.2 * k, y + 0.34 * k, 0.35 + 0.12 * k, 0, 0, 0.15);
  for (let i = 0; i < 3; i++) s.box(0.026, 0.026, 0.02, '#b8b0a0', x + 0.22 * k, y + (0.1 + i * 0.05) * k, 0.35 + 0.12 * k);
}
const lampsIn: Fill = (s, x, y, z, w, h, r, i) => { if (i % 3 === 1) for (let k = 0; k < 3; k++) s.box(w * 0.88, h * 0.14, 0.1, k % 2 ? '#2d6aa8' : '#f4f1ea', x, y + h * (0.08 + k * 0.16), z); else if (i % 3 === 2) face(s.box(w * 0.7, h * 0.6, 0.16, pick(r, ['#f4f1ea', '#2d6aa8', '#c9a06a']), x, y + h * 0.3, z), w * 0.4, h * 0.2, 0.164, '#e0b02c', x, y + h * 0.3, z); else for (const e of [-0.24, 0.2]) s.rod(h * 0.1, h * 0.4, '#fbf8ee', x + e * w, y + h * 0.5, z, 6, 1.7).box(h * 0.16, h * 0.3, h * 0.16, '#c9ced1', x + e * w, y + h * 0.16, z); };

/** Fans, coolers and repairs: a sky of fans, coils of wire, and a set lying open under the lamp. */
const fanShop: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#d3dfcf', '#e6d5a4', '#dcc6ba']), dado: pick(r, ['#3f6a7a', '#7a4a3a', '#54683f']), floor: 'mosaic', ceiling: '#f4f1e6' });
  const [o, b] = [other(m), split(q, 0.54)];
  const wa = clamp(w * 0.48, 1.15, 2.3);
  const wb = w - wa - 0.05;
  const [ax, bx] = [m * (w / 2 - wa / 2 - 0.02), o * (w / 2 - wb / 2 - 0.02)];
  counter(q, s.at(ax, b.z), wa - 0.03, b.D + 0.05, 0.8, 'plank', '#6a4c2e');
  counter(q, s.at(bx, b.z), wb - 0.02, b.D, 0.96, 'glass', '#5f7f8a', lampsIn);
  f.solid(-w / 2, b.front - b.D, w / 2, b.front);
  const k = Math.min(1, b.D / 0.48);
  const tx = -m * wa * 0.06;
  s.at(ax, b.z).box(0.56, 0.44, 0.07, '#2b2d31', tx, 1.03, -b.D * 0.42).rod(0.21, 0.22 * k, '#454b50', tx, 1.03, -b.D * 0.42 + 0.14 * k, 12, 0.35, HALF).rod(0.09, 0.05, '#b8692c', tx, 1.03, -b.D * 0.42 + 0.25 * k, 10, 1, HALF).rod(0.035, 0.16 * k, '#6a5a4a', tx, 1.03, -b.D * 0.42 + 0.34 * k, 8, 1, HALF);
  s.box(0.5, 0.012, 0.24, '#2c7a48', tx, 0.82, b.D * 0.24);
  for (let i = 0; i < 11; i++) s.box(0.03 + r() * 0.03, 0.03 + r() * 0.04, 0.03, pick(r, ['#1d1d1f', '#c9a24a', '#c8d0d4', '#a8402c', '#2f4f8a']), tx - 0.2 + (i % 6) * 0.08, 0.845, b.D * 0.17 + (i > 5 ? 0.12 : 0));
  for (let i = 0; i < 4; i++) s.rod(0.005, 0.26, WIRES[i], tx + 0.12 + i * 0.02, 0.95, b.D * 0.05, 4, 1, 0.7, 0.3 - i * 0.2);
  s.box(0.11, 0.04, 0.17, '#e0a52c', tx + m * 0.42, 0.825, 0.06, 0.4).box(0.07, 0.042, 0.05, '#a8b8a8', tx + m * 0.41, 0.826, 0.01, 0.4);
  s.rod(0.045, 0.02, '#3a3a3c', tx - m * 0.4, 0.82, 0, 10).rod(0.009, 0.2, '#2f62a8', tx - m * 0.4, 0.9, 0.02, 6, 1, 0.5, 0.4);
  s.rod(0.07, 0.03, DARK, tx + m * 0.55, 0.82, -0.12, 10).rod(0.01, 0.5, STEEL, tx + m * 0.55, 1.07, -0.12, 6).rod(0.01, 0.42, STEEL, tx + m * 0.38, 1.36, -0.1, 6, 1, 0, m * 1.2).rod(0.1, 0.1, '#d9652a', tx + m * 0.18, 1.41, -0.08, 12, 0.4);
  f.glow.ball(0.04, '#fff3c0', ax + tx + m * 0.18, 1.36, b.z - 0.08);
  f.lamp(ax + tx + m * 0.18, 1.34, b.z + 0.1, 5);
  const spark = part(q, new Stock().ball(0.016, '#ffd070', 0, 0, 0).box(0.05, 0.004, 0.004, '#fff0b0', 0, 0.01, 0, 0, 0, 0.7).box(0.05, 0.004, 0.004, '#fff0b0', 0, 0.01, 0, 0, 0, -0.7), ax + tx - m * 0.16, 0.87, b.z + b.D * 0.2, glow);
  let time = 0;
  f.tick((dt) => { time += dt; spark.visible = time % 2.3 < 0.9 && Math.floor(time * 17) % 3 !== 0; });
  const t = q.back(ax);
  const [coilW, top] = [wa - 0.1, Math.min(h - 0.5, 2.3)];
  t.box(coilW, top - 0.86, 0.02, '#dccfae', 0, (top + 0.86) / 2, 0.015);
  const [cols, rows] = [Math.max(3, Math.floor(coilW / 0.345)), Math.floor((top - 0.9) / 0.345)];
  for (let i = 0; i < cols * rows; i++) if (r() > 0.05) { const [x, y, c, R] = [(((i % cols) + 0.5) / cols - 0.5) * coilW, 1.07 + Math.floor(i / cols) * 0.345, pick(r, WIRES), 0.13 + r() * 0.025]; t.rod(R, 0.08, c, x, y, 0.07, 10, 1, HALF); disc(t, R * 0.52, 0.084, '#cbbd98', x, y, 0.07, 8); face(t, 0.02, R * 0.52, 0.086, '#f4ecd6', x, y - R * 0.76, 0.07); }
  rack(q, q.back(bx), wb - 0.1, 0.1, 1.62, b.sd * 0.9, 4, '#8f6a42', (a, x, y, z0, cw, ch, rr, i) => { const z = Math.max(z0, 0.12); if (i % 2) gear(a, x, y, z, cw, ch, rr, i); else face(a.box(cw * 0.86, ch * 0.7, 0.22, pick(rr, ['#c9a06a', '#f4f1ea', '#d9b27a']), x, y + ch * 0.35, z), cw * 0.5, ch * 0.3, 0.224, pick(rr, BRIGHT), x, y + ch * 0.36, z); }, 0.32, '#c8b890');
  const n = Math.max(3, Math.floor((wb - 0.24) / 0.3));
  q.back(bx).box(wb - 0.14, 0.52, 0.03, '#6a4326', 0, 1.96, 0.02);
  for (let i = 0; i < n * 2; i++) { const [x, y] = [(((i % n) + 0.5) / n - 0.5) * (wb - 0.24), i < n ? 1.84 : 2.08]; s.box(0.06, 0.06, 0.05, DARK, x, y, 0.06); if (r() > 0.14) f.glow.ball(0.055, pick(r, ['#fff0b8', '#ffffff', '#ffd98a', '#ff6a55', '#6abfff', '#7fe890']), bx + x, y, -d + 0.14, undefined, 6); else s.box(0.07, 0.09, 0.07, '#b9beb8', x, y, 0.13); }
  s.at(0, 0);
  const cold = flank(q, 0.56, b.front + 0.62);
  const many = Math.floor(cold.L / 0.7);
  for (let i = 0; i < many; i++) cooler(q.side(o, cold.z0 - 0.35 - i * 0.7), 0, pick(r, ['#e9e4d2', '#a8c4cc', '#d8d2c0', '#e9e4d2']));
  if (many > 0) solidAt(q, o, 0.56, cold.z0, cold.z0 - many * 0.7);
  const sets = flank(q, 0.6, b.front + 0.5);
  const piles = Math.floor(sets.L / 0.66);
  for (let i = 0; i < piles; i++) { const p = q.side(m, sets.z0 - 0.33 - i * 0.66); let y = 0; for (let j = 0; j < 3 - (i % 2); j++) { const size = 1.06 - j * 0.12; oldSet(p, (r() - 0.5) * 0.06, y, size, r); y += 0.44 * size; } }
  if (piles > 0) solidAt(q, m, 0.5, sets.z0, sets.z0 - piles * 0.66);
  const hung = Math.floor((-b.front - 0.62) / 0.42);
  for (let i = 0; i < hung; i++) {
    const z = -0.62 - (i + 0.5) * ((-b.front - 0.62) / hung);
    const p = q.side(o, z);
    for (const y of h > 2.7 ? [1.5, 1.98] : [1.62]) { disc(p.box(0.36, 0.36, 0.07, pick(r, ['#8d9296', '#5f7f8a', '#d8d4c8']), 0, y, 0.035), 0.155, 0.075, '#20262a', 0, y, 0.037, 12); for (let k = 0; k < 2; k++) face(p, 0.07, 0.27, 0.01, '#b8bec0', 0, y, 0.078, 0, 0, k * HALF + i); }
    q.side(m, z).box(0.09, 0.06, 0.05, '#e8e6de', 0, 1.36, 0.03).box(0.09, 0.06, 0.05, '#e8e6de', 0, 2.2, 0.03);
    f.glow.box(0.026, 0.78, 0.026, ['#ffffff', '#ff9ad0', '#8fc8ff', '#ffe08a', '#9af0b0', '#ffffff'][i % 6], m * (w / 2 - 0.035), 1.78, z);
  }
  s.at(0, 0);
  const spots: [number, number, number][] = [];
  const [nx, nz] = [Math.max(2, Math.floor((w - 0.1) / 1.12)), Math.max(2, Math.floor((d - 0.3) / 1.12))];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) spots.push([((i + 0.5) / nx - 0.5) * (w - 0.1), h - 0.4 - ((i + j) % 2) * 0.07, -0.2 - ((j + 0.5) / nz) * (d - 0.35)]);
  fans(q, spots);
  f.tube(clamp(ax, 0.66 - w / 2, w / 2 - 0.66), h - 0.08, b.front + 0.1, 0, 10);
  if (w > 4 || d > 4) f.tube(clamp(bx, 0.66 - w / 2, w / 2 - 0.66), h - 0.08, b.front + 0.9, 0, 7);
  const hx = bx + m * 0.1;
  const keeper = q.person(hx, b.kz, Math.PI, { woman: false, wear: 'shirt', over: 'sweater', head: 'bare', neck: 'muffler', face: 'clean' });
  const hand = f.person({ x: ax + tx, z: b.kz, turn: Math.PI, look: { woman: false, wear: 'shirt', over: 'vest', head: 'bare', neck: 'none', face: 'moustache', hair: '#c9c4ba' } });
  work(q, hand, 'write');
  if (w > 3.6 && d > 3.6) f.person({ x: ax - m * 0.3, z: b.front + 0.5, turn: 0, act: 'point', look: { woman: true, wear: 'salwar', over: 'shawl' } });
  sell(q, { keeper, home: [hx, b.kz, Math.PI], buyer: [hx, b.bz], goods: ['bulb', 'torch', 'iron', 'heater', 'radio', 'charger', 'battery', 'clock2'], way: 'fetch', hello: ['Fan, bulb, or something to repair?', 'पंखा, बल्ब या कुछ बनवाना है?'], label: ['Fans, wire and bulbs', 'पंखे, तार और बल्ब'], from: (i) => [bx + ((i % 4) / 3 - 0.5) * Math.max(0.2, wb - 0.8), Math.min(b.kz, -d + b.sd + 0.3)], desk: [hx, 0.97, b.z] });
};

/** A fridge under the pen with its back at z = 0. */
function fridge(s: Stock, c: string, H: number): void {
  const line = H * 0.68;
  s.box(0.64, H, 0.56, c, 0, H / 2 + 0.05, 0.3).box(0.645, 0.014, 0.565, '#15171a', 0, line, 0.3).box(0.54, 0.06, 0.46, DARK, 0, 0.03, 0.3).box(0.028, 0.34, 0.04, STEEL, 0.25, line - 0.26, 0.6).box(0.028, 0.2, 0.04, STEEL, 0.25, line + 0.18, 0.6);
  face(face(face(s, 0.2, 0.12, 0.012, '#f0d04a', -0.12, line - 0.2, 0.587), 0.14, 0.03, 0.014, '#c8202c', -0.12, line - 0.18, 0.588), 0.1, 0.012, 0.014, DARK, -0.12, line - 0.225, 0.588);
}
/** A washing machine, loaded from the front or the top. */
function washer(s: Stock, c: string, front: boolean): void {
  s.box(0.6, 0.82, 0.55, c, 0, 0.45, 0.3).box(0.5, 0.05, 0.44, DARK, 0, 0.025, 0.3);
  if (front) s.rod(0.2, 0.03, STEEL, 0, 0.44, 0.58, 18, 1, HALF).rod(0.16, 0.034, '#22303c', 0, 0.44, 0.58, 16, 1, HALF).box(0.56, 0.1, 0.02, '#2a2e34', 0, 0.8, 0.577).rod(0.035, 0.03, STEEL, 0.17, 0.8, 0.59, 10, 1, HALF).box(0.16, 0.05, 0.022, '#9fd8e8', -0.08, 0.8, 0.578);
  else s.box(0.5, 0.03, 0.36, '#9ab6c4', 0, 0.87, 0.34).box(0.58, 0.1, 0.12, '#3a3f48', 0, 0.91, 0.09).rod(0.03, 0.03, '#f0f0ec', -0.16, 0.975, 0.09, 8).rod(0.03, 0.03, '#f0f0ec', 0.02, 0.975, 0.09, 8).box(0.3, 0.012, 0.03, '#f0f0ec', 0, 0.3, 0.578).box(0.3, 0.012, 0.03, '#f0f0ec', 0, 0.24, 0.578);
  face(face(s, 0.16, 0.1, 0.012, '#f0d04a', 0.18, front ? 0.18 : 0.58, 0.582), 0.11, 0.025, 0.014, '#c8202c', 0.18, front ? 0.2 : 0.6, 0.583);
}
const small: Fill = (s, x, y, z, w, h, r, i) => {
  const c = pick(r, ['#c8362c', '#e8e2d2', '#2d6aa8', '#3a3f48', '#e0913a']);
  if (i % 4 === 0) s.rod(w * 0.26, h * 0.4, c, x, y + h * 0.2, z, 10, 0.85).rod(w * 0.2, h * 0.32, '#c9dbe0', x, y + h * 0.56, z, 10, 1.15).rod(w * 0.24, h * 0.06, DARK, x, y + h * 0.74, z, 10);
  else if (i % 4 === 1) s.box(w * 0.36, h * 0.2, 0.2, c, x, y + h * 0.1, z).box(w * 0.3, h * 0.06, 0.1, DARK, x, y + h * 0.32, z).box(w * 0.06, h * 0.16, 0.03, DARK, x, y + h * 0.24, z);
  else if (i % 4 === 2) s.box(w * 0.8, h * 0.5, 0.2, '#e9ebea', x, y + h * 0.25, z).box(w * 0.48, h * 0.36, 0.204, '#2a333a', x - w * 0.12, y + h * 0.25, z).box(w * 0.08, h * 0.08, 0.21, c, x + w * 0.26, y + h * 0.34, z);
  else s.rod(w * 0.27, h * 0.5, '#d5dadc', x, y + h * 0.25, z, 10, 0.75).ball(w * 0.05, DARK, x, y + h * 0.53, z).box(w * 0.05, h * 0.36, 0.04, DARK, x + w * 0.3, y + h * 0.3, z);
};

/** Big appliances: two rows with a way between them, screens over the washing machines, the price desk before lit shelves. */
const appliances: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#4b5666', '#564b5c', '#445a5e']), dado: '', floor: 'marble', ceiling: '#f2f4f5' });
  const o = other(m);
  const inner = w > 4.5 ? Math.min(1.5, w / 2 - 0.86) : w / 2 - 0.66;
  const z0 = inner > 1.12 ? -0.58 : -1.26;
  const n = Math.max(1, Math.floor((z0 + d - 0.36) / 0.68));
  const cell = (z0 + d - 0.36) / n;
  const row = (e: Side, z: number): Stock => s.at(e * (inner + 0.64), z, -e * HALF);
  const L = n * cell;
  const mid = z0 - L / 2;
  const open = inner > 1.15 && n > 2 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const z = z0 - (i + 0.5) * cell;
    const [p, H, c] = [row(m, z), 1.5 + (i % 3) * 0.12, ['#b9c0c4', '#8f2430', '#2c323c', '#e9ebea', '#2f5478', '#6a4a5c'][(i + Math.floor(r() * 2)) % 6]];
    if (i !== open) { fridge(p, c, H); continue; }
    p.box(0.64, H, 0.5, c, 0, H / 2 + 0.05, 0.27).box(0.56, H - 0.12, 0.02, '#f4fbfd', 0, H / 2 + 0.05, 0.52).box(0.06, H, 0.58, c, -m * 0.35, H / 2 + 0.05, 0.84).box(0.03, H - 0.2, 0.46, '#eef4f5', -m * 0.31, H / 2 + 0.05, 0.84);
    for (let j = 0; j < 4; j++) { p.box(0.56, 0.014, 0.05, '#a8c8d4', 0, 0.36 + j * 0.3, 0.55); for (let g = 0; g < 5; g++) p.box(0.07, 0.1 + r() * 0.08, 0.05, pick(r, BRIGHT), -0.22 + g * 0.11, 0.43 + j * 0.3, 0.555); if (j < 3) for (let g = 0; g < 4; g++) p.rod(0.028, 0.16, pick(r, ['#c8362c', '#3f8a52', '#e8e2d2', '#d9652a']), -m * 0.27, 0.5 + j * 0.36, 0.66 + g * 0.11, 6); }
    f.glow.box(0.012, 0.03, 0.5, '#f2fcff', m * (inner + 0.1), H - 0.02, z).box(0.012, 0.03, 0.5, '#f2fcff', m * (inner + 0.1), 0.2, z);
    f.lamp(m * (inner - 0.1), H * 0.7, z, 3);
    f.solid(m * inner, z - 0.4, m * (inner - 0.52), z - 0.28);
  }
  for (let i = 0; i < n; i++) washer(row(o, z0 - (i + 0.5) * cell), pick(r, ['#eef0ef', '#c3c8cc', '#eef0ef', '#7a3a4a', '#8fa8bc']), i % 2 === 0);
  const [bx, by] = [o * (inner + 0.04), 0.44];
  const drum = part(q, new Stock().ball(0.07, '#d14f7c', 0.06, 0.03, 0, 0.8, 1, 0.25).ball(0.06, '#e2a72e', -0.07, 0.02, 0, 1, 1, 0.25).ball(0.065, '#8fc0e8', 0, -0.07, 0, 0.8, 1, 0.25), bx, by, z0 - cell / 2);
  drum.rotation.y = -o * HALF;
  let time = 0;
  f.tick((dt) => { time += dt; drum.rotation.z = time * 3 + Math.sin(time * 0.7) * 2; });
  const top = Math.min(h - 0.1, 2.42);
  const v = screen();
  row(o, mid).box(L, top - 0.02, 0.05, '#1b1f26', 0, top / 2, -0.02);
  const sets: [number, number, number][] = [];
  if (L > 2.5) { sets.push([0, 1.62, Math.min(1.7, L * 0.5)]); const W = Math.min(0.86, (L - sets[0][2]) / 2 - 0.08); for (const e of [-1, 1]) for (const y of [1.36, 1.89]) sets.push([e * (sets[0][2] / 2 + W / 2 + 0.05), y, W]); } else { const [c, W] = [Math.max(1, Math.round(L / 0.95)), Math.min(0.92, L / Math.max(1, Math.round(L / 0.95)) - 0.06)]; for (let i = 0; i < c * 2; i++) sets.push([((i % c) + 0.5 - c / 2) * (L / c), i < c ? 1.32 : 1.89, W]); }
  const shown = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), v.mat, sets.length);
  const [at, turn, size] = [new THREE.Matrix4(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -o * HALF), new THREE.Vector3()];
  sets.forEach(([x, y, W], i) => { s.box(W + 0.04, W * 0.56 + 0.04, 0.05, '#0a0b0d', x, y, 0.03); shown.setMatrixAt(i, at.compose(new THREE.Vector3(o * (inner + 0.64 - 0.06), y, mid + o * x), turn, size.set(W, W * 0.56, 1))); });
  f.add(shown);
  f.tick(v.run);
  const back = w / 2 - inner - 0.68;
  if (back > 0.42) for (const e of [-1, 1] as const) for (let i = 0; i < Math.floor(L / 0.66); i++) crates(q, q.side(e, z0 - 0.33 - i * 0.66), 0, 5 + (i % 2), 0.66, Math.min(back - 0.04, 0.6));
  for (const e of [-1, 1]) f.solid(e * inner, z0, (e * w) / 2, -d);
  const shelf = q.back();
  const colour = pick(r, ['#b3372c', '#d9752a', '#1f7f8f']);
  rack(q, shelf, inner * 2 - 0.02, 0.94, Math.min(h - 0.42, 2.1), 0.26, 3, '#f4f4f2', small, 0.34, colour);
  shelf.box(inner * 2 - 0.02, 0.92, 0.28, colour, 0, 0.46, 0.14).box(inner * 2 - 0.02, 0.05, 0.3, '#f4f4f2', 0, 0.93, 0.15);
  const step = (Math.min(h - 0.42, 2.1) - 0.94) / 3;
  for (let i = 1; i <= 3; i++) f.glow.box(inner * 2 - 0.1, 0.014, 0.02, '#f2faff', 0, 0.94 + i * step - 0.022, -d + 0.25);
  f.solid(-inner, -d, inner, -d + 0.3);
  const long = Math.min(1.8, inner * 2);
  board(q, 'sale', ['#f0d04a', '#b3201c', '#23262a'], ['सेल! सब पर गारंटी', 'Sale! Guarantee on everything'], [], long, [0, Math.min(h - 0.42, 2.1) + 0.03 + long * 0.09, -d + 0.05]);
  const dw = Math.min(1.35, inner * 2 - 0.08);
  const T = clamp(d - 1.9, 0.28, 0.4);
  const dz = -Math.max(1.26 + T / 2, d - 1.08);
  const kz = Math.max(dz - 0.5, -d + 0.47);
  s.at(0, dz).box(dw, 0.7, T, '#f4f4f2', 0, 0.36, 0).box(dw + 0.04, 0.04, T + 0.04, '#2a2e34', 0, 0.74, 0).box(dw * 0.9, 0.24, 0.012, colour, 0, 0.44, T / 2 + 0.002);
  s.box(0.42, 0.27, 0.02, DARK, -m * dw * 0.24, 0.99, -0.04).box(0.05, 0.1, 0.05, DARK, -m * dw * 0.24, 0.81, -0.05).box(0.16, 0.05, 0.22, '#d8d4c8', m * dw * 0.3, 0.785, 0.02).box(0.08, 0.1, 0.012, '#f8f6f0', m * dw * 0.3, 0.85, 0.06, 0, -0.3);
  f.glow.box(dw * 0.92, 0.018, 0.012, '#7fd0ff', 0, 0.1, dz + T / 2 + 0.005).box(0.38, 0.23, 0.006, '#bfe4f4', -m * dw * 0.24, 0.99, dz - 0.053);
  f.solid(-dw / 2, dz - T / 2, dw / 2, dz + T / 2);
  const seated = inner > 0.75;
  s.at(0, 0);
  if (seated) chair(s, 0, kz, Math.PI, '#2a2e34');
  strings(q, s, -inner - 0.3, inner + 0.3, h - 0.06, -Math.min(1.5, d * 0.4), 0.2, (x, y, i) => { s.box(0.12, 0.12, 0.008, BRIGHT[i % 10], x, y - 0.07, -Math.min(1.5, d * 0.4), 0, 0, Math.PI / 4); });
  s.at(0, 0);
  for (const e of [-1, 1]) f.glow.box(0.06, 0.014, d - 1, '#f6fbff', e * Math.min(0.7, inner * 0.7), h - 0.012, -d / 2);
  f.lamp(0, h - 0.3, -d * 0.26, 10);
  if (d > 3) f.lamp(0, h - 0.3, -d * 0.72, 9);
  const keeper = q.person(0, kz, Math.PI, { woman: true, wear: 'salwar', over: 'jacket', head: 'bare' });
  if (open > 0) {
    const z = z0 - 1.5 * cell;
    f.person({ x: m * (inner - 0.62), z: z + 0.42, turn: -m * 1.9, act: 'point', look: { woman: false, wear: 'shirt', top: '#e9ecef', over: 'none', neck: 'tie', accent: '#8f2430', head: 'bare' } });
    if (w > 5 && z - 0.25 > dz + 0.6) f.person({ x: m * (inner - 1.3), z: z - 0.25, turn: -m * 1.2, act: 'talk', look: { woman: true, wear: 'saree', over: 'shawl' } });
  }
  sell(q, { keeper, home: [0, kz, Math.PI], rest: seated ? 'sit' : 'stand', restY: 0.45, buyer: [0, dz + 0.62], goods: ['tv', 'heater', 'iron', 'radio', 'power', 'torch', 'clock'], way: 'unbox', hello: ['Fridge, washing machine, television? Easy instalments.', 'फ्रिज, मशीन, टीवी? आसान किस्तों पर भी।'], label: ['Ask at the price desk', 'दाम पूछिए और ख़रीदिए'], from: (i) => [(i % 2 ? 1 : -1) * Math.min(i % 4 > 1 ? 0.8 : 0.46, inner - 0.3), Math.min(kz, -d + 0.56)], desk: [0, 0.77, dz] });
};

export const ELECTRONICS: Plan[] = [fanShop, appliances];
