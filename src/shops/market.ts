import * as THREE from 'three';
import { canvas, scrap, texture } from '../city';
import { glow, Human, SPECS, type Look } from '../models';
import type { Play, Stage, Use, Vehicle } from '../play';
import { rng } from '../world';
import { aside, brisk, pass, settle } from './deal';
import { good, thing, type Good } from './goods';
import { basket, bench, packs, rack, sack, stool, type Shop } from './parts';
import { BRIGHT, pick, STEEL, Stock, WOOD, type R } from './stock';

type Kind = 'mat' | 'cart' | 'fruit' | 'tea' | 'paan' | 'golgappa' | 'litti' | 'balloon' | 'peanut';
export interface Stall { kind: Kind; x: number; z: number; h: number; seed: number; at: string }
interface Live { stall: Stall; group: THREE.Group; goods: THREE.Object3D[]; seller: Human; others: Human[]; bulb: THREE.Object3D; use: Use; undo: () => void; open: boolean }

const VEG = ['aloo', 'pyaz', 'tamatar', 'gobhi', 'palak', 'baingan', 'matar', 'mooli'];
const FRUIT = ['kela', 'seb', 'santra', 'amrud', 'papita'];
/** Half size of the ground each stall takes. */
const SIZE: Record<Kind, number> = { mat: 1.35, cart: 1.15, fruit: 1.15, tea: 1.3, paan: 0.95, golgappa: 1, litti: 1.2, balloon: 0.45, peanut: 0.6 };
const SELLS: Record<Kind, { goods: string[]; hello: [string, string]; label: [string, string]; bargain?: boolean }> = {
  mat: { goods: VEG, hello: ['Fresh from the field this morning!', 'सुबह खेत से आई है, ताज़ी है!'], label: ['Buy vegetables', 'सब्ज़ी लीजिए'], bargain: true },
  cart: { goods: VEG, hello: ['Take a look, no need to buy!', 'देख तो लीजिए, देखने का पैसा नहीं!'], label: ['Buy vegetables', 'सब्ज़ी लीजिए'], bargain: true },
  fruit: { goods: FRUIT, hello: ['Sweet as sugar!', 'एकदम मीठा है, चख के देखिए!'], label: ['Buy fruit', 'फल लीजिए'], bargain: true },
  tea: { goods: ['chai', 'adrak', 'biscuit', 'samosa'], hello: ['One hot tea?', 'एक गरम चाय?'], label: ['Tea', 'चाय पीजिए'] },
  paan: { goods: ['paan', 'toffee', 'match', 'namkeen', 'paper'], hello: ['Sweet or plain?', 'मीठा लगाएँ?'], label: ['Paan and small things', 'पान-टॉफ़ी लीजिए'] },
  golgappa: { goods: ['golgappa', 'chaat', 'samosa'], hello: ['Very spicy or mild?', 'तीखा कि मीठा?'], label: ['Golgappa', 'गोलगप्पा खाइए'] },
  litti: { goods: ['litti', 'dhuska', 'pakora', 'chai'], hello: ['Straight from the coals!', 'सीधे अंगीठी से!'], label: ['Litti and chokha', 'लिट्टी-चोखा खाइए'] },
  balloon: { goods: ['balloon', 'toycar', 'doll'], hello: ['Which colour, brother?', 'कौन-सा रंग वाला भैया?'], label: ['Balloons and toys', 'गुब्बारा लीजिए'], bargain: true },
  peanut: { goods: ['peanut', 'chana'], hello: ['Warm peanuts for a cold day!', 'ठंड में गरम मूंगफली!'], label: ['Roasted peanuts', 'मूंगफली लीजिए'] },
};
const HOURS: Record<Kind, [number, number]> = { mat: [6, 19], cart: [6, 19], fruit: [7, 20], tea: [6, 21], paan: [7, 22], golgappa: [11, 20], litti: [8, 21], balloon: [9, 18], peanut: [10, 21] };

/** Free ground: nothing solid, off every road, and clear of doors. */
export function free(play: Play, x: number, z: number, r: number): boolean {
  const { world } = play;
  if (world.push(x, z, r).hit) return false;
  const n = world.nearest(x, z, 24);
  if (n && n.dist < n.road.w / 2 + r * 0.82 + 0.1) return false;
  if (Math.hypot(x - play.me.x, z - play.me.z) < r + 3 || play.vehicles.some((v) => !v.ai && Math.hypot(v.x - x, v.z - z) < SPECS[v.kind].L + r + 0.8)) return false;
  return !world.raw.places.some((p) => Math.hypot(p.dx - x, p.dz - z) < r + 0.9);
}

/** Picks free spots around a real place, nearest first, facing the street or the lane between the rows. */
function lay(play: Play, at: string, cx: number, cz: number, reach: number, kinds: Kind[], out: Stall[]): void {
  const spots: [number, number, number][] = [];
  for (let a = -reach; a <= reach; a += 1) for (let b = -reach; b <= reach; b += 1) { const d = Math.hypot(a, b); if (d <= reach) spots.push([cx + a, cz + b, d]); }
  spots.sort((p, q) => p[2] - q[2]);
  const { world } = play;
  const rows = at === 'mandi' || at === 'hatia';
  const face = (x: number, z: number): number | null => {
    if (rows) return Math.floor((z - cz + 400) / 4.4) % 2 ? 0 : Math.PI;
    const n = world.nearest(x, z, 60);
    return n && n.dist < n.road.w / 2 + 14 ? Math.atan2(n.x - x, -(n.z - z)) : null;
  };
  kinds.forEach((kind, i) => {
    const r = SIZE[kind];
    const hit = spots.find(([x, z]) => {
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < SIZE[o.kind] + r + 0.75) || !free(play, x, z, r)) return false;
      const h = face(x, z);
      if (h === null) return false;
      const [bx, bz] = [x + Math.sin(h) * (r + 0.35), z - Math.cos(h) * (r + 0.35)];
      return !world.push(bx, bz, 0.34).hit && !out.some((o) => Math.hypot(o.x - bx, o.z - bz) < SIZE[o.kind] + 0.3);
    });
    if (!hit) return;
    out.push({ kind, x: hit[0], z: hit[1], h: face(hit[0], hit[1]) ?? 0, seed: Math.abs(Math.round(cx * 7 + cz * 13)) + i * 101 + 7, at });
  });
}

/** Bamboo poles with a sheet over them. */
function tarp(s: Stock, r: R, W: number, D: number, H = 2.15): void {
  const c = pick(r, ['#2d6aa8', '#e08a2a', '#3f8f6a', '#c8b48a', '#d9c23a', '#4a8fb8']);
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.rod(0.03, H + z * 0.14, '#a5854e', (x * W) / 2, (H + z * 0.14) / 2, (z * D) / 2, 6, 1, 0, x * 0.03);
  s.box(W + 0.35, 0.014, D + 0.45, c, 0, H - 0.02, 0, 0, -0.13).box(W + 0.35, 0.16, 0.012, c, 0, H - 0.24, -D / 2 - 0.2).box(0.08, 0.02, D + 0.45, '#e8e2d2', W * 0.3, H - 0.008, 0, 0, -0.13);
}
function thela(s: Stock, c: string, H = 0.8, W = 1.75, D = 0.95): void {
  s.box(W, 0.06, D, c, 0, H, 0).box(W, 0.1, 0.05, WOOD[2], 0, H + 0.05, D / 2).box(W, 0.1, 0.05, WOOD[2], 0, H + 0.05, -D / 2).box(0.05, 0.1, D, WOOD[2], -W / 2, H + 0.05, 0).box(0.05, 0.1, D, WOOD[2], W / 2, H + 0.05, 0).box(W * 0.86, 0.05, 0.05, WOOD[0], 0, H - 0.28, D * 0.36).box(W * 0.86, 0.05, 0.05, WOOD[0], 0, H - 0.28, -D * 0.36);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { s.rod(0.29, 0.03, '#23262a', x * W * 0.33, 0.29, z * D * 0.52, 14, 1, Math.PI / 2).rod(0.25, 0.035, '#8d9296', x * W * 0.33, 0.29, z * D * 0.52, 12, 1, Math.PI / 2).rod(0.21, 0.04, '#5f564a', x * W * 0.33, 0.29, z * D * 0.52, 12, 1, Math.PI / 2).box(0.05, H - 0.28, 0.05, WOOD[0], x * W * 0.33, H / 2 + 0.12, z * D * 0.44); }
  for (const z of [-0.3, 0.3]) s.box(0.5, 0.04, 0.05, WOOD[0], W / 2 + 0.24, H + 0.02, z);
}
/** A pyramid of round things. */
function heap(s: Stock, x: number, y: number, z: number, R: number, c: string, n = 3): void {
  for (let k = 0; k < n; k++) for (let i = 0; i < Math.max(1, (n - k) * 3 - 2); i++) { const a = (i / Math.max(1, (n - k) * 3 - 2)) * 6.28 + k; const q = R * (1 - k / n) * 0.72; s.ball(R * 0.3, c, x + Math.cos(a) * q, y + R * 0.24 + k * R * 0.42, z + Math.sin(a) * q); }
}

/** Draws what stays all night and what is packed away in the evening. */
const DRAW: Record<Kind, (base: Stock, ware: Stock, r: R, shine: Stock) => void> = {
  mat(b, s, r) {
    if (r() < 0.72) tarp(b, r, 2.5, 1.9);
    s.box(2.3, 0.02, 1.5, pick(r, ['#8a7a5a', '#5a7a9a', '#a8543a']), 0, 0.015, -0.2);
    const cs = ['#b08a56', '#a8485a', '#cf3a26', '#f0ead2', '#4a2350', '#5f9a3a', '#e08a2a', '#6fae4a'];
    const first = Math.floor(r() * 8);
    for (let i = 0; i < 6; i++) { const [x, z, c] = [((i % 3) - 1) * 0.72, -0.62 + Math.floor(i / 3) * 0.62, cs[(first + i) % 8]]; if (i % 4 === 1) basket(s, x, z, 0.26, c, r, 8, 0.02); else heap(s, x, 0.02, z, 0.27, c); }
    for (let i = 0; i < 7; i++) s.box(0.05, 0.03, 0.3, '#3f7a34', -0.98 + i * 0.06, 0.05 + (i % 2) * 0.03, 0.3, 0.2);
    s.box(0.44, 0.1, 0.32, '#c9a06a', 0.75, 0.05, 0.42);
    s.box(0.02, 0.4, 0.02, '#3a3a3c', 0.32, 0.26, 0.2).box(0.4, 0.015, 0.015, '#c9973e', 0.32, 0.46, 0.2).rod(0.1, 0.02, '#c9973e', 0.13, 0.24, 0.2, 10, 1.2).rod(0.1, 0.02, '#c9973e', 0.51, 0.24, 0.2, 10, 1.2);
  },
  cart(b, s, r) {
    thela(b, pick(r, ['#5f8fa8', '#a8543a', '#8f6a42', '#4a7a5a']));
    const cs = ['#cf3a26', '#6fae4a', '#f0ead2', '#4a2350', '#b08a56', '#e08a2a', '#a8485a', '#5f9a3a'];
    const first = Math.floor(r() * 8);
    for (let i = 0; i < 6; i++) heap(s, ((i % 3) - 1) * 0.55, 0.83, i < 3 ? -0.22 : 0.22, 0.24, cs[(first + i) % 8], 2 + (i % 2));
    s.rod(0.02, 1.5, STEEL, 0.78, 1.55, 0.35, 6).box(0.4, 0.02, 0.02, STEEL, 0.6, 2.25, 0.35).rod(0.004, 0.3, '#8d9296', 0.45, 2.1, 0.35, 4).rod(0.13, 0.03, '#c9973e', 0.45, 1.9, 0.35, 10, 1.2);
  },
  fruit(b, s, r) {
    thela(b, '#2f6b8a');
    const W = 1.6;
    for (let k = 0; k < 3; k++) { s.box(W, 0.03, 0.28, '#3f8a52', 0, 0.92 + k * 0.15, -0.28 + k * 0.28); const c = [['#c0302a', '#e8851e', '#a8c060'], ['#e8851e', '#d9b83a', '#c0302a'], ['#8fae3a', '#c0302a', '#4a2350']][k]; for (let i = 0; i < 12; i++) s.ball(0.062, c[Math.floor(i / 4)], ((i + 0.5) / 12 - 0.5) * W, 0.99 + k * 0.15, -0.31 + k * 0.28).ball(0.055, c[Math.floor(i / 4)], ((i + 1) / 12.5 - 0.5) * W, 1.02 + k * 0.15, -0.21 + k * 0.28); }
    for (const x of [-0.8, 0.8]) s.box(0.035, 1.35, 0.035, WOOD[0], x, 1.45, 0.4);
    s.box(1.75, 0.03, 0.04, WOOD[0], 0, 2.1, 0.4).box(1.9, 0.02, 1.2, pick(r, ['#e08a2a', '#c8362c', '#d9c23a']), 0, 2.2, -0.05, 0, -0.18);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) s.box(0.045, 0.17, 0.045, '#e6c22e', -0.55 + i * 0.37 + Math.sin(k * 1.8) * 0.06, 1.95 - k * 0.055, 0.36 + Math.cos(k * 1.8) * 0.06, 0, 0.3, Math.sin(k) * 0.35);
  },
  tea(b, s, r, g) {
    tarp(b, r, 2.3, 1.8, 2.2);
    b.box(1.5, 0.05, 0.6, WOOD[1], 0, 0.82, 0.1);
    for (const x of [-0.7, 0.7]) for (const z of [-0.15, 0.35]) b.box(0.05, 0.8, 0.05, WOOD[2], x, 0.4, z);
    bench(b, -0.65, -0.85, 1, 0, WOOD[0]);
    s.rod(0.17, 0.16, '#5f666a', 0.35, 0.93, 0.1, 10).rod(0.13, 0.15, '#aab0b4', 0.35, 1.08, 0.1, 12, 1.1).rod(0.012, 0.24, '#23262a', 0.57, 1.12, 0.1, 6, 1, 0, Math.PI / 2);
    g.rod(0.05, 0.07, '#ff9a3a', 0.35, 1.0, -0.07, 6, 0.1);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) s.rod(0.034, 0.06, '#b5643c', -0.6 + i * 0.085, 0.88 + k * 0.05, -0.05, 7, 1.35);
    for (let i = 0; i < 3; i++) s.rod(0.085, 0.22, pick(r, BRIGHT), -0.55 + i * 0.21, 0.96, 0.27, 8).rod(0.075, 0.04, '#23262a', -0.55 + i * 0.21, 1.09, 0.27, 8);
    s.rod(0.2, 0.42, '#2d6aa8', 0.95, 0.21, 0.4, 10);
  },
  paan(b, s, r, g) {
    const c = pick(r, ['#2f7a4a', '#1f6f8a', '#a8362c']);
    for (const x of [-0.55, 0.55]) for (const z of [-0.35, 0.35]) b.box(0.08, 0.7, 0.08, WOOD[2], x, 0.35, z);
    b.box(1.3, 0.07, 0.95, WOOD[0], 0, 0.72, 0).box(1.3, 1.3, 0.05, c, 0, 1.4, 0.45).box(0.05, 1.3, 0.92, c, -0.63, 1.4, 0).box(0.05, 1.3, 0.92, c, 0.63, 1.4, 0).box(1.5, 0.05, 1.35, '#8d9296', 0, 2.08, -0.12, 0, 0.09).box(1.3, 0.26, 0.04, '#f0d04a', 0, 1.95, -0.47).box(0.9, 0.12, 0.045, '#a8362c', 0, 1.95, -0.48).box(1.3, 0.3, 0.04, c, 0, 0.55, -0.46);
    rack({ r } as Shop, s.at(0, 0.42, Math.PI), 1.2, 1.15, 1.85, 0.16, 3, '#f4f1ea', packs, 0.17);
    s.at(0, 0).box(1.2, 0.03, 0.3, '#b5643c', 0, 0.78, -0.3).rod(0.09, 0.05, '#c9973e', -0.35, 0.82, -0.3, 10).rod(0.09, 0.05, '#c9973e', -0.12, 0.82, -0.3, 10);
    for (let i = 0; i < 6; i++) s.box(0.12, 0.01, 0.1, '#3f8a3c', 0.15 + (i % 3) * 0.11, 0.8 + i * 0.006, -0.3, i);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) s.box(0.09, 0.09, 0.02, k % 2 ? BRIGHT[i % 10] : BRIGHT[(i + 4) % 10], -0.48 + i * 0.24, 1.74 - k * 0.1, -0.44);
    g.ball(0.035, '#fff3c0', 0, 1.86, -0.1);
  },
  golgappa(b, s, r, g) {
    thela(b, pick(r, ['#c8362c', '#d9a92f']), 0.82, 1.5, 0.85);
    b.box(1.5, 0.35, 0.02, '#a8283a', 0, 0.64, -0.44);
    for (let i = 0; i < 7; i++) b.box(0.12, 0.12, 0.025, '#f0d04a', -0.65 + i * 0.217, 0.5, -0.445, 0, 0, Math.PI / 4);
    for (const x of [-0.72, -0.05]) for (const z of [-0.36, 0.3]) s.box(0.02, 0.75, 0.02, STEEL, x, 1.24, z);
    s.box(0.7, 0.02, 0.7, STEEL, -0.385, 1.62, -0.03);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 16; i++) s.ball(0.045, '#d8a452', -0.62 + (i % 4) * 0.155, 0.93 + k * 0.1, -0.27 + Math.floor(i / 4) * 0.15 + (k % 2) * 0.05);
    s.rod(0.2, 0.34, '#a8483a', 0.35, 1.02, 0.05, 12, 0.85).rod(0.14, 0.02, '#4a6a2a', 0.35, 1.2, 0.05, 10).rod(0.1, 0.1, STEEL, 0.62, 0.9, -0.2, 10, 1.2);
    g.rod(0.02, 0.3, '#f4f8ff', -0.385, 1.59, -0.03, 6, 1, 0, Math.PI / 2);
  },
  litti(b, s, r, g) {
    tarp(b, r, 2.2, 1.7, 2.2);
    thela(b, '#4a4a4c', 0.8, 1.6, 0.85);
    s.box(0.85, 0.1, 0.5, '#2c2c2e', -0.3, 0.9, 0);
    g.box(0.78, 0.02, 0.44, '#e8501e', -0.3, 0.945, 0);
    for (let i = 0; i < 15; i++) s.ball(0.055, i % 4 ? '#b8854a' : '#6a4a2a', -0.62 + (i % 5) * 0.16, 0.985, -0.14 + Math.floor(i / 5) * 0.14);
    s.rod(0.16, 0.14, '#8a5a3a', 0.45, 0.92, -0.1, 12, 1.15).rod(0.15, 0.02, '#5a3a2a', 0.45, 1.0, -0.1, 12);
    for (let k = 0; k < 6; k++) s.rod(0.12, 0.012, '#d3d8da', 0.45, 0.86 + k * 0.016, 0.26, 12, 1.1);
    stool(b, 0.95, -0.85, 0.42, '#c8362c');
  },
  balloon(_b, s, r) {
    for (let i = 0; i < 18; i++) { const [a, q] = [i * 2.4, 0.16 + (i % 3) * 0.16]; s.ball(0.14, BRIGHT[i % 10], 0.3 + Math.cos(a) * q, 2.15 + (i % 5) * 0.17, 0.2 + Math.sin(a) * q, 1.18); }
    s.rod(0.02, 2.2, '#a5854e', 0.3, 1.1, 0.2, 6);
    void r;
  },
  peanut(b, s, r, g) {
    b.box(0.6, 0.5, 0.45, WOOD[1], 0, 0.25, 0);
    s.rod(0.34, 0.14, '#a5814e', 0, 0.58, 0, 12, 1.25);
    for (let i = 0; i < 26; i++) s.ball(0.035, i % 3 ? '#c9a06a' : '#a8784a', Math.cos(i * 2.4) * (0.08 + (i % 5) * 0.06), 0.68 + (i % 5 < 2 ? 0.05 : 0), Math.sin(i * 2.4) * (0.08 + (i % 5) * 0.06), 0.8);
    s.rod(0.09, 0.12, '#6a4030', 0.1, 0.76, 0, 8);
    g.rod(0.07, 0.02, '#ff7a2a', 0.1, 0.825, 0, 8);
    for (let i = 0; i < 6; i++) s.rod(0.04, 0.14, '#e6dcc0', -0.42, 0.35 + i * 0.045, 0.05, 7, 1, Math.PI);
    sack(s, 0.55, 0.15, 0.17, 0.36, '#c9a06a');
    void r;
  },
};
const SELLER: Record<Kind, Partial<Look>> = { mat: { over: 'shawl' }, cart: { over: 'sweater' }, fruit: { over: 'vest', head: 'gamcha' }, tea: { over: 'sweater', head: 'monkey' }, paan: { woman: false, over: 'shawl', head: 'cap' }, golgappa: { woman: false, over: 'apron', head: 'cap' }, litti: { over: 'vest', neck: 'gamcha' }, balloon: { woman: false, over: 'jacket', head: 'monkey' }, peanut: { over: 'shawl' } };

const POOL = new THREE.CircleGeometry(2.7, 24).rotateX(-Math.PI / 2).translate(0, 0.02, -0.5);
/** Lamplight on the ground, bright in the middle. */
const SPILL = ((): THREE.MeshBasicMaterial => {
  const [c, g] = canvas(64, 64);
  const f = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  f.addColorStop(0, 'rgba(255,205,130,.55)');
  f.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: texture(c, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
})();

/** Stalls at the two real market places and beside the busiest spots in town. */
export class Market {
  readonly stalls: Stall[] = [];
  readonly live = new Map<Stall, Live>();
  /** One real light that moves to the nearest open stall after dark. */
  private lamp = new THREE.PointLight('#ffd49a', 0, 10, 1.5);
  constructor(private play: Play) {
    const s = this.stalls;
    play.scene.add(this.lamp);
    lay(play, 'mandi', -84, 376, 34, ['mat', 'mat', 'cart', 'mat', 'fruit', 'mat', 'mat', 'tea', 'cart', 'mat', 'mat', 'peanut'], s);
    lay(play, 'hatia', 101, -518, 34, ['mat', 'cart', 'mat', 'mat', 'fruit', 'mat', 'golgappa', 'mat', 'cart', 'mat', 'balloon', 'tea'], s);
    lay(play, 'chowk', 0, 0, 60, ['fruit', 'golgappa', 'balloon', 'paan', 'peanut', 'tea'], s);
    lay(play, 'hospital', 59, 618, 60, ['fruit', 'tea', 'paan'], s);
    lay(play, 'bus stand', -5, 317, 45, ['litti', 'tea', 'peanut', 'paan'], s);
    lay(play, 'station', -2150, -34, 60, ['tea', 'litti', 'fruit', 'peanut', 'balloon'], s);
    play.claims.push(...s.map((o) => ({ x: o.x, z: o.z, r: SIZE[o.kind] })));
  }
  private isOpen(k: Kind): boolean {
    const [a, b] = HOURS[k];
    return this.play.hour >= a && this.play.hour < b;
  }
  slow(): void {
    const { me } = this.play;
    const gap = (s: Stall): number => Math.hypot(s.x - me.x, s.z - me.z);
    const missing = this.stalls.filter((s) => !this.live.has(s) && gap(s) < 130).sort((a, b) => gap(a) - gap(b));
    for (const s of missing.slice(0, 2)) this.live.set(s, this.build(s));
    for (const s of this.stalls) {
      const d = gap(s);
      const l = this.live.get(s);
      if (l && d > 170 && !this.play.busy) { l.undo(); this.live.delete(s); continue; }
      if (l) this.show(l, this.isOpen(s.kind));
    }
    const dark = this.play.light < 0.5;
    let [next, best]: [Live | null, number] = [null, 45];
    this.live.forEach((l, s) => {
      l.bulb.visible = dark && l.open;
      const d = Math.hypot(s.x - me.x, s.z - me.z);
      if (l.bulb.visible && d < best) [next, best] = [l, d];
    });
    this.shine(next);
  }
  private shine(l: Live | null): void {
    this.lamp.intensity = l ? 12 * (1 - this.play.light) : 0;
    if (!l) return;
    const [x, z] = this.spot(l.stall, 0.15, -0.55);
    this.lamp.position.set(x, l.group.position.y + 2, z);
  }
  private show(l: Live, open: boolean): void {
    if (l.open === open || this.play.busy) return;
    l.open = open;
    for (const o of [...l.goods, l.seller.object, ...l.others.map((h) => h.object)]) o.visible = open;
  }
  update(dt: number): void {
    const { me } = this.play;
    this.live.forEach((l, s) => {
      if (!l.open || Math.hypot(s.x - me.x, s.z - me.z) > 60) return;
      l.seller.update(dt);
      for (const h of l.others) h.update(dt);
    });
  }
  /** A point beside a stall in world coordinates; -z of the stall is where buyers stand. */
  spot(s: Stall, x: number, z: number): [number, number] {
    const [sn, c] = [Math.sin(-s.h), Math.cos(-s.h)];
    return [s.x + x * c + z * sn, s.z - x * sn + z * c];
  }
  private build(s: Stall): Live {
    const { play } = this;
    const { world, scene } = play;
    const r = rng(s.seed);
    const [base, ware, shine] = [new Stock(), new Stock(), new Stock()];
    DRAW[s.kind](base, ware, r, shine);
    const group = new THREE.Group();
    group.position.set(s.x, world.ground(s.x, s.z) + 0.03, s.z);
    group.rotation.y = -s.h;
    const goods = [ware, shine].filter((k) => k.size).map((k) => k.mesh(k === shine ? glow : undefined));
    group.add(...goods);
    if (base.size) group.add(base.mesh());
    const bulb = new THREE.Group().add(new Stock().ball(0.05, '#fff2cc', 0.15, 1.92, -0.35).rod(0.006, 0.3, '#6a6458', 0.15, 2.1, -0.35, 4).mesh(glow), new THREE.Mesh(POOL, SPILL));
    bulb.visible = false;
    group.add(bulb);
    scene.add(group);
    const person = (x: number, z: number, turn: number, look: Partial<Look>, seed: number): Human => {
      const h = new Human(seed, look);
      const [wx, wz] = this.spot(s, x, z);
      h.object.position.set(wx, world.ground(wx, wz) + 0.03, wz);
      h.object.rotation.y = turn - s.h;
      scene.add(h.object);
      return h;
    };
    const seat = s.kind === 'mat' || s.kind === 'paan' ? 0 : 0.78;
    const seller = person(s.kind === 'balloon' ? 0 : 0.05, s.kind === 'mat' ? 0.55 : s.kind === 'paan' ? 0.1 : seat, 0, SELLER[s.kind], s.seed % 9000);
    if (s.kind === 'mat') seller.pose('floor');
    if (s.kind === 'paan') { seller.pose('floor'); seller.object.position.y += 0.74; }
    if (s.kind === 'balloon') seller.act('wave', Infinity);
    if (['tea', 'litti', 'golgappa', 'peanut'].includes(s.kind)) seller.act('stir', Infinity);
    const others: Human[] = [];
    if (s.kind === 'tea') { const h = person(-0.65, -0.85, Math.PI, {}, s.seed + 5); h.pose('sit', 0.45); h.act('drink', Infinity); others.push(h); }
    else if (r() < 0.4 && s.kind !== 'balloon') { const h = person(0.75, -SIZE[s.kind] - 0.32, 0.15, {}, s.seed + 9); h.act('talk', Infinity); others.push(h); }
    const w = SIZE[s.kind] * (s.kind === 'balloon' ? 0.4 : 0.72);
    const line = (ax: number, az: number, bx: number, bz: number): { x0: number; z0: number; x1: number; z1: number; r: number } => { const [p, q] = [this.spot(s, ax, az), this.spot(s, bx, bz)]; return { x0: p[0], z0: p[1], x1: q[0], z1: q[1], r: 0.3 }; };
    const wall = world.block([line(-w, 0.1, w, 0.1)]);
    const sells = SELLS[s.kind];
    const [ux, uz] = this.spot(s, s.kind === 'tea' ? 0.35 : 0, -SIZE[s.kind] - 0.1);
    const live: Live = { stall: s, group, goods, seller, others, bulb, open: true, use: { x: ux, z: uz, r: 1.7, en: sells.label[0], hi: sells.label[1], when: () => live.open, run: () => this.sell(live) }, undo: () => { wall(); play.uses.delete(live.use); seller.free(); others.forEach((h) => h.free()); scrap(group); } };
    play.uses.add(live.use);
    return live;
  }
  private async sell(l: Live): Promise<void> {
    const { play } = this;
    const { stall: s, seller } = l;
    const sells = SELLS[s.kind];
    seller.act('talk', 1.4);
    play.speak(sells.hello[1]);
    const list = sells.goods.map(good);
    const i = await play.menu(...sells.hello, list.map(({ en, hi, price }) => ({ en, hi, price })));
    if (i < 0) return this.idle(l);
    const g = list[i];
    let price = g.price;
    if (sells.bargain && price >= 10) {
      const low = Math.max(5, Math.round((price * 0.75) / 5) * 5);
      const k = await play.menu(`${g.en}: ₹${price}`, `${g.hi}: ₹${price}, एक दाम!`, [{ en: 'All right', hi: 'ठीक है, दे दीजिए', price }, { en: 'Give it for a little less', hi: 'कुछ कम कीजिए भैया', price: low }]);
      if (k < 0) return this.idle(l);
      if (k === 1) {
        const yes = Math.random() < 0.55;
        await play.act(async (t) => {
          aside(play, t, s.h + Math.PI, s.seed % 2 ? 1 : -1);
          await t.face('me', ...this.spot(s, 0, 0.5));
          play.me.human.act('talk', 1.1);
          await t.wait(1); 
          seller.act(yes ? 'point' : 'wave', 1.1);
          await t.tween(1, (q) => { seller.glance = yes ? 0 : Math.sin(q * 15) * 0.5; });
          seller.glance = 0;
        });
        if (yes) price = low;
        play.say(yes ? `"For you, ₹${low} then."` : `"No, brother, I paid more myself. ₹${price}."`, yes ? `चलिए, आप ही के लिए ₹${low}` : `नहीं भैया, इतने में घर भी नहीं पड़ता। ₹${price}`);
      }
    }
    if (play.money < price) { play.pay(price); return this.idle(l); }
    const now = Boolean(g.energy) && !VEG.includes(g.id.slice(2)) && (['tea', 'golgappa', 'litti', 'paan'].includes(s.kind) || (await play.menu('Eat here or take it with you?', 'यहीं खाइएगा या बाँध दें?', [{ en: 'Here', hi: 'यहीं' }, { en: 'Pack it', hi: 'बाँध दीजिए' }])) === 0);
    await play.act((t) => { aside(play, t, s.h + Math.PI, s.seed % 2 ? 1 : -1); return this.scene(brisk(t, 0.75), l, g, price, now); });
    play.say(now ? `${g.en}: energy ${Math.round(play.energy)}` : `${g.en} is in your bag (B)`, now ? `${g.hi}: मज़ा आ गया!` : `${g.hi} थैले में है (B)`);
    this.idle(l);
  }
  private idle(l: Live): void {
    const k = l.stall.kind;
    l.seller.act(k === 'balloon' ? 'wave' : ['tea', 'litti', 'golgappa', 'peanut'].includes(k) ? 'stir' : null, Infinity);
  }
  private async scene(t: Stage, l: Live, g: Good, price: number, now: boolean): Promise<void> {
    const { play } = this;
    const me = play.me.human;
    const { stall: s, seller, group } = l;
    await t.go('me', l.use.x, l.use.z, 2);
    await t.face('me', ...this.spot(s, 0, 0.5));
    const o = thing(g);
    const top = s.kind === 'mat' ? 0.05 : s.kind === 'paan' ? 0.8 : s.kind === 'peanut' ? 0.66 : 0.86;
    if (s.kind === 'balloon') {
      seller.act('reach', 1.1);
      play.noise(2200, 0.3, 0.03);
      await t.wait(1.1);
    } else if (g.id === 's.chai' || g.id === 's.adrak') {
      const at = new THREE.Vector3(0.1, top, -0.18);
      const pot = new Stock().rod(0.09, 0.11, '#aab0b4', 0, 0, 0, 12, 1.15).rod(0.012, 0.24, '#23262a', 0.2, 0.03, 0, 6, 1, 0, Math.PI / 2).mesh();
      const jet = new Stock().rod(0.007, 1, '#a8683a', 0, 0.5, 0, 5).mesh();
      o.position.copy(at);
      jet.position.copy(at).setY(top + 0.06);
      group.add(o, pot, jet);
      seller.act('reach', 2);
      play.noise(1500, 1.2, 0.03);
      await t.tween(1.8, (q) => { const h = 0.2 + Math.sin(q * Math.PI) * 0.62; pot.position.set(at.x + 0.14, top + h + 0.05, at.z); pot.rotation.z = Math.min(0.9, q * 3); jet.scale.y = h; });
      scrap(pot);
      scrap(jet);
      o.removeFromParent();
      o.position.set(0, 0, 0);
    } else if (['mat', 'cart', 'fruit', 'peanut'].includes(s.kind)) {
      const scale = new Stock().box(0.02, 0.36, 0.02, '#3a3a3c', 0, 0.18, 0).box(0.44, 0.016, 0.016, '#c9973e', 0, 0.36, 0).rod(0.11, 0.02, '#c9973e', -0.2, 0.1, 0, 10, 1.2).rod(0.11, 0.02, '#c9973e', 0.2, 0.1, 0, 10, 1.2).box(0.09, 0.08, 0.07, '#5f666a', 0.2, 0.15, 0).mesh();
      scale.position.set(0, top + 0.12, 0.12);
      group.add(scale);
      seller.act('stir', 2);
      for (let n = 0; n < 3; n++) { play.noise(900, 0.1, 0.05); const b = new Stock().ball(0.05, g.color, 0, 0, 0).mesh(); group.add(b); await t.tween(0.34, (q) => { b.position.set(0.4 - q * 0.6 + n * 0.03, top + 0.12 + Math.sin(q * Math.PI) * 0.25 + q * 0.14, -0.3 + q * 0.42); }); scale.rotation.z = 0.12 - n * 0.09; b.userData.keep = n; scale.add(b); b.position.set(-0.2 + (n - 1) * 0.05, 0.15, 0); }
      await t.tween(0.6, (q) => { scale.rotation.z = Math.sin(q * 12) * 0.08 * (1 - q); });
      scrap(scale);
    } else if (s.kind === 'golgappa') {
      seller.act('stir', 1.8);
      for (let n = 0; n < 3; n++) { play.noise(3800, 0.07, 0.08); await t.wait(0.5); }
    } else {
      seller.act('count', 1.6);
      play.noise(2400, 0.4, 0.03);
      await t.wait(1.5);
    }
    seller.hold(o);
    await settle(t, { play }, seller, price);
    await pass(t, seller, me, o, 0.4);
    if (now) {
      me.act(o && (g.shape === 'cup' || g.shape === 'glass') ? 'drink' : 'eat', 2.8);
      await t.tween(2.6, (q) => { o.scale.setScalar(1 - q * 0.55); });
      play.feed(g.energy ?? 0);
    } else play.give(g.id);
    me.hold(null);
    scrap(o);
  }
}
