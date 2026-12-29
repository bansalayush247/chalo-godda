import * as THREE from 'three';
import { canvas, FONT, texture } from '../../city';
import { rng } from '../../world';
import { good } from '../goods';
import { BRIGHT, type R } from '../stock';

type G = CanvasRenderingContext2D;
type Draw = (g: G, W: number, H: number, r: R) => void;
type P3 = [number, number, number];
/** The sheet is 16 units wide; a unit has 128 pixels. */
const [U, COLS] = [128, 16];
const INK = '#23262a';

const rect = (g: G, c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const dot = (g: G, c: string, x: number, y: number, rx: number, ry = rx, a = 0): void => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
const shape = (g: G, c: string, p: number[]): void => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
const text = (g: G, t: string, x: number, y: number, size: number, c: string, wide: number, align: CanvasTextAlign = 'center'): void => { g.font = `700 ${size}px ${FONT}`; g.textAlign = align; g.fillStyle = c; g.fillText(t, x, y, wide); };
const line = (g: G, c: string, wide: number, p: number[]): void => { g.strokeStyle = c; g.lineWidth = wide; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const flower = (g: G, x: number, y: number, R0: number, c: string, eye: string, n = 6): void => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; dot(g, c, x + Math.cos(a) * R0 * 0.6, y + Math.sin(a) * R0 * 0.6, R0 * 0.46, R0 * 0.3, a); } dot(g, eye, x, y, R0 * 0.28); };
const bricks: Draw = (g, W, H, r) => { rect(g, '#c4b79f', 0, 0, W, H); for (let y = 0; y < 16; y++) for (let x = -1; x < 5; x++) rect(g, ['#a85a3c', '#9a4f35', '#b5664a', '#8f4a34'][Math.floor(r() * 4)], x * 51.2 + (y % 2) * 25.6 + 2, y * 16 + 2, 47, 12); };

/** Bricks where the plaster has come off; the rest of the piece stays empty. */
const broken = (seed: number): Draw => (g, W, H) => {
  const r = rng(seed);
  const [p, q] = [r() * 6, r() * 6];
  const path = (): void => { g.beginPath(); for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283; const k = 0.7 + 0.15 * Math.sin(a * 2 + p) + 0.09 * Math.sin(a * 5 + q) + rim[i]; g.lineTo(W / 2 + Math.cos(a) * W * 0.48 * k, H / 2 + Math.sin(a) * H * 0.48 * k); } g.closePath(); };
  const rim = Array.from({ length: 48 }, () => r() * 0.05);
  g.save();
  path();
  g.clip();
  bricks(g, W, H, r);
  for (let i = 0; i < 12; i++) dot(g, 'rgba(50,40,30,.16)', r() * W, r() * H, 20 + r() * 30);
  g.restore();
  path();
  g.lineWidth = 9;
  g.strokeStyle = '#d8ccb4';
  g.stroke();
  g.lineWidth = 2.5;
  g.strokeStyle = '#7d6c55';
  g.stroke();
};
/** Bare plaster at the foot of a wall where damp has lifted the paint. */
const damp: Draw = (g, W, H, r) => {
  const top = (x: number): number => H * (0.42 + 0.12 * Math.sin((x / W) * 6.283 + 1) + 0.055 * Math.sin((x / W) * 18.85) + 0.018 * Math.sin((x / W) * 43.98 + 2) + 0.007 * Math.sin((x / W) * 119.4));
  const flake = (x: number, y: number, k: number): void => shape(g, '#a39a86', [x - k, y, x - k * 0.2, y - k * 0.7, x + k, y - k * 0.2, x + k * 0.5, y + k * 0.7, x - k * 0.5, y + k * 0.6]);
  for (const [c, up] of [['#d8d0bc', 5], ['#a39a86', 0]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, top(x) - up); g.lineTo(W, H); g.fill(); }
  for (let i = 0; i < 9; i++) { const x = r() * W; flake(x, top(x) - 12 - r() * 34, 3 + r() * 7); }
  for (let i = 0; i < 240; i++) { const [x, k] = [r() * W, r()]; const y = top(x) + 8 + k * (H - top(x)); if (y < H) dot(g, k > 0.5 ? 'rgba(74,70,54,.16)' : 'rgba(226,218,198,.2)', x, y, 4 + r() * 16, 2 + r() * 9); }
};
const bust = (g: G, x: number, y: number, k: number, c: string, veil: boolean): void => { dot(g, c, x, y, 11 * k, 14 * k); g.fillStyle = c; g.beginPath(); g.moveTo(x - 26 * k, y + 48 * k); g.quadraticCurveTo(x - 24 * k, y + 18 * k, x, y + 15 * k); g.quadraticCurveTo(x + 24 * k, y + 18 * k, x + 26 * k, y + 48 * k); g.fill(); if (veil) dot(g, c, x, y - 3 * k, 15 * k, 17 * k); };
/** An old photograph: dark outlines of people on brown paper, no faces. */
const photo = (people: [x: number, y: number, size: number, veil: boolean][]): Draw => (g, W, H) => { rect(g, '#e9e0cc', 0, 0, W, H); rect(g, '#b8ab90', 9, 9, W - 18, H - 18); dot(g, '#d3c8ae', W / 2, H * 0.45, 44, 48); people.forEach(([x, y, k, veil], i) => bust(g, x, y, k, ['#4a3d30', '#5d4c3b', '#3b3027'][i % 3], veil)); rect(g, '#e9e0cc', 0, H - 9, W, 9); };
const hills = (sky: string, sun: string, far: string, mid: string, front: string): Draw => (g, W, H) => { rect(g, sky, 0, 0, W, H); dot(g, sun, W * 0.72, H * 0.28, 13); shape(g, far, [0, 70, 30, 40, 58, 66, 84, 34, 128, 70, 128, 128, 0, 128]); shape(g, mid, [0, 86, 50, 68, 128, 92, 128, 128, 0, 128]); shape(g, front, [0, 104, 128, 96, 128, 128, 0, 128]); };
const DAYS = ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'];
/** The days of December; the first is a Tuesday. */
const month = (g: G, W: number, y: number, step: number, ink: string): void => { const x = (i: number): number => 14 + (i * (W - 28)) / 6; DAYS.forEach((t, i) => text(g, t, x(i), y, 11, i === 6 ? '#c0262a' : '#555555', 17)); for (let k = 1; k <= 31; k++) text(g, String(k), x(k % 7), y + 15 + Math.floor(k / 7) * step, 12, k % 7 === 6 ? '#c0262a' : ink, 17); };
/** A chalk board. Its prices are those the player pays in the game. */
const board = (hi: string, en: string, rows: [hi: string, en: string, id: string][], wood = '#7a5233'): Draw => (g, W, H, r) => {
  rect(g, wood, 0, 0, W, H);
  rect(g, '#24352c', 10, 10, W - 20, H - 20);
  for (let i = 0; i < 26; i++) dot(g, 'rgba(230,240,230,.05)', r() * W, r() * H, 12 + r() * 30, 6 + r() * 10, r() * 3);
  text(g, hi, W / 2, 32, 27, '#f6e27a', W - 40);
  text(g, en, W / 2, 54, 13, '#cfe0d4', W - 60);
  rect(g, '#dfe8df', 34, 65, W - 68, 2);
  rows.forEach(([a, b, id], i) => { const y = 85 + i * ((H - 100) / rows.length); text(g, a, 21, y, 21, '#eef2ea', 112, 'left'); text(g, b, 140, y + 1, 13, '#a8c0b0', 52, 'left'); text(g, `₹${good(id).price}`, W - 20, y, 20, i % 3 === 1 ? '#f3b0a0' : '#eef2ea', 58, 'right'); });
};
const sign = (bg: string, ink: string, hi: string, en: string, mark = ink): Draw => (g, W, H) => { rect(g, bg, 0, 0, W, H); g.strokeStyle = mark; g.lineWidth = 6; g.strokeRect(7, 7, W - 14, H - 14); text(g, hi, W / 2, 52, 40, ink, W - 30); text(g, en, W / 2, 98, 20, mark, W - 34); };
const rangoli = (c: string[], n: number): Draw => (g, W) => { const m = W / 2; for (let k = 4; k >= 1; k--) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + (k % 2) * (Math.PI / n); dot(g, c[k % c.length], m + Math.cos(a) * k * 25, m + Math.sin(a) * k * 25, 21, 7 + k * 3.4, a); dot(g, '#ffffff', m + Math.cos(a) * (k * 25 + 13), m + Math.sin(a) * (k * 25 + 13), 4); } dot(g, c[0], m, m, 20); flower(g, m, m, 17, '#ffffff', c[1], 8); };
const band = (n: number, one: (g: G, x: number, i: number) => void): Draw => (g, W, H) => { rect(g, '#ffffff', 0, 0, W, 5); rect(g, '#ffffff', 0, H - 5, W, 5); for (let i = 0; i < n; i++) one(g, ((i + 0.5) * W) / n, i); };
const [CREAM, SOOT, OCHRE] = ['#f1e8d4', '#20160f', '#e2a72e'];
/** Cattle or birds, leaves and combed lines, as people here paint them on mud walls. */
const mural = (base: string, birds: boolean): Draw => (g, W, H, r) => {
  rect(g, base, 0, 0, W, H);
  for (let i = 0; i < 60; i++) dot(g, 'rgba(40,20,10,.07)', r() * W, r() * H, 6 + r() * 22);
  for (const y of [6, H - 14]) { rect(g, CREAM, 0, y, W, 8); for (let i = 0; i < 16; i++) shape(g, SOOT, [i * 16, y + 8, i * 16 + 8, y, i * 16 + 16, y + 8]); }
  const comb = (x: number, y: number, rx: number, ry: number): void => { dot(g, CREAM, x, y, rx, ry); for (let a = 7 - rx; a < rx - 4; a += 7) { const t = ry * Math.sqrt(1 - (a / rx) ** 2) - 4; line(g, SOOT, 2, [x + a, y - t, x + a, y + t]); } };
  for (const [x, y, e] of birds ? [[70, 92, 1], [186, 172, -1]] : [[74, 88, 1], [180, 182, -1]]) {
    if (birds) {
      comb(x, y, 34, 18);
      dot(g, CREAM, x + e * 38, y - 22, 11);
      shape(g, OCHRE, [x + e * 47, y - 27, x + e * 64, y - 21, x + e * 47, y - 16]);
      for (let i = 0; i < 6; i++) { const [tx, ty] = [x - e * (64 + (i % 2) * 8), y - 34 + i * 13]; line(g, CREAM, 4, [x - e * 28, y, tx, ty]); dot(g, OCHRE, tx, ty, 5); }
      for (const a of [-7, 7]) rect(g, CREAM, x + a, y + 16, 3, 20);
    } else {
      comb(x, y, 46, 24);
      dot(g, CREAM, x + e * 52, y - 14, 15, 12);
      dot(g, SOOT, x + e * 56, y - 16, 2.5);
      g.strokeStyle = CREAM;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x + e * 54, y - 38, 14, 0.2, 2.9);
      g.stroke();
      for (const a of [-34, -20, 20, 34]) rect(g, CREAM, x + a - 3, y + 18, 7, 28);
      line(g, CREAM, 4, [x - e * 44, y - 8, x - e * 58, y + 6, x - e * 55, y + 28]);
    }
  }
  for (const [x, y] of birds ? [[190, 74], [60, 196]] : [[200, 76], [50, 190]]) { rect(g, CREAM, x - 1, y - 30, 3, 58); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) dot(g, i % 2 ? OCHRE : CREAM, x + e * 11, y - 26 + i * 11, 10, 4.5, e * -0.6); }
};
const HEADS = ['ठंड बढ़ी, कोहरा छाया', 'आज का भाव', 'खेल समाचार', 'गाँव और शहर', 'मौसम', 'नई सड़क बनेगी'];
const page = (g: G, x: number, y: number, w: number, h: number, i: number): void => {
  rect(g, i % 2 ? '#e6dfcc' : '#dcd4be', x, y, w, h);
  text(g, HEADS[i % HEADS.length], x + w / 2, y + 13, 15, '#2a2622', w - 8);
  const n = Math.max(2, Math.round(w / 38));
  const at = (c: number): number => x + 4 + (c * (w - 6)) / n;
  for (let c = 0; c < n; c++) for (let k = 0; k * 5 < h - 32; k++) if (c !== i % n || k < 3 || k > 8) rect(g, '#8f8878', at(c), y + 26 + k * 5, (w - 6) / n - 5 - ((k * 7 + c) % 4) * 2, 1.7);
  rect(g, '#9a9384', at(i % n), y + 40, (w - 6) / n - 5, 30);
};

/** Every pattern and picture: its size in units and how it is painted. White takes the colour asked for later. */
const ART = {
  tile: [2, 2, (g, W, H) => { rect(g, '#a9b0ac', 0, 0, W, H); for (let i = 0; i < 16; i++) { const [x, y] = [(i % 4) * 64, Math.floor(i / 4) * 64]; rect(g, '#fbfbf8', x + 2, y + 2, 60, 60); rect(g, '#ffffff', x + 6, y + 6, 20, 5); if ((i + Math.floor(i / 4)) % 2) flower(g, x + 32, y + 34, 21, '#7f98b4', '#d9a92f'); else for (const [a, b] of [[9, 9], [55, 9], [9, 55], [55, 55]]) dot(g, '#a8bacb', x + a, y + b, 6); } }],
  check: [2, 2, (g, W, H) => { rect(g, '#7c7c78', 0, 0, W, H); for (let i = 0; i < 64; i++) rect(g, (i + Math.floor(i / 8)) % 2 ? '#ffffff' : '#7f8186', (i % 8) * 32 + 1, Math.floor(i / 8) * 32 + 1, 30, 30); }],
  scales: [2, 2, (g, W, H) => { rect(g, '#8d9490', 0, 0, W, H); for (let y = 9; y >= 0; y--) for (let x = -1; x < 9; x++) { const [cx, cy] = [x * 32 + (y % 2) * 16, y * 28]; dot(g, '#8d9490', cx, cy, 17, 30); dot(g, (x * 3 + y * 5) % 7 ? '#ffffff' : '#b9c4c0', cx, cy, 15, 28); dot(g, 'rgba(120,130,126,.25)', cx, cy + 14, 9, 9); } }],
  damask: [2, 2, (g, W, H) => { rect(g, '#fbf8f0', 0, 0, W, H); for (let i = 0; i < 24; i++) { const [x, y] = [((i % 4) + (Math.floor(i / 4) % 2 ? 0.5 : 0)) * 85.3 - 21, Math.floor(i / 4) * 42.7 + 21]; flower(g, x, y, 17, '#a8987a', '#fbf8f0', 5); for (const e of [-1, 1]) dot(g, '#c3b698', x + e * 26, y + 10, 11, 4, e * 0.7); } }],
  stripes: [2, 2, (g, W, H) => { rect(g, '#fdfaf4', 0, 0, W, H); for (let i = 0; i < 4; i++) { rect(g, '#b9ab90', i * 64, 0, 26, H); rect(g, '#857858', i * 64 + 29, 0, 2, H); for (let k = 0; k < 6; k++) flower(g, i * 64 + 47, k * 43 + 21, 10, '#9a8a6a', '#fdfaf4', 5); } }],
  planks: [2, 2, (g, W, H, r) => { for (let i = 0; i < 8; i++) { rect(g, ['#c29a68', '#b58c5b', '#cda878', '#a97f50'][Math.floor(r() * 4)], i * 32, 0, 32, H); for (let k = 0; k < 9; k++) rect(g, 'rgba(80,50,25,.2)', i * 32 + 3 + r() * 26, r() * H * 0.6, 1.3, 40 + r() * 120); if (r() < 0.6) dot(g, '#7d5632', i * 32 + 16, r() * H, 4, 7); rect(g, '#4f3820', i * 32, 0, 2, H); } }],
  boards: [2, 2, (g, W, H, r) => { for (let i = 0; i < 8; i++) { rect(g, ['#ffffff', '#f2f0ea', '#e9e6dd'][Math.floor(r() * 3)], 0, i * 32, W, 32); for (let k = 0; k < 7; k++) rect(g, 'rgba(90,80,60,.13)', r() * W * 0.6, i * 32 + 5 + r() * 22, 40 + r() * 100, 1.4); rect(g, '#6f6a5e', 0, i * 32, W, 2.5); for (const x of [10, 138]) dot(g, '#6f6a5e', x, i * 32 + 16, 2); } }],
  news: [2, 2, (g) => { rect(g, '#d6cdb6', 0, 0, 256, 256); [[0, 0, 132, 128], [130, 0, 126, 96], [0, 126, 96, 130], [94, 94, 162, 100], [94, 192, 162, 64]].forEach(([x, y, w, h], i) => page(g, x, y, w, h, i)); }],
  brick: [2, 2, bricks],
  stone: [2, 2, (g, W, H, r) => { rect(g, '#4f4a44', 0, 0, W, H); for (let y = 0; y < 11; y++) for (let x = -20 - (y % 3) * 14; x < W; ) { const w = 34 + r() * 46; rect(g, ['#8f877c', '#7f7a72', '#a0927f', '#6f7070', '#97836a'][Math.floor(r() * 5)], x + 1.5, y * 23.3 + 1.5, w - 3, 20); rect(g, 'rgba(255,255,255,.16)', x + 1.5, y * 23.3 + 1.5, w - 3, 3); x += w; } }],
  tin: [2, 2, (g, W, H, r) => { for (let x = 0; x < W; x += 2) rect(g, `hsl(200,6%,${Math.round(66 + Math.sin((x / 16) * 6.283) * 17)}%)`, x, 0, 2, H); for (let i = 0; i < 46; i++) dot(g, `rgba(150,84,44,${0.08 + r() * 0.16})`, Math.floor(r() * 16) * 16 + 8, H - r() ** 2 * H, 4, 10 + r() * 34); for (let i = 0; i < 8; i++) dot(g, '#4f5558', i * 32 + 12, 14, 2.6); }],
  weave: [2, 2, (g) => { for (let i = 0; i < 256; i++) { const [x, y, a] = [(i % 16) * 16, Math.floor(i / 16) * 16, (i + Math.floor(i / 16)) % 2]; rect(g, a ? '#d9b878' : '#b9924f', x, y, 16, 16); for (let k = 0; k < 4; k++) rect(g, 'rgba(90,60,20,.35)', a ? x : x + k * 4, a ? y + k * 4 : y, a ? 16 : 1, a ? 1 : 16); } }],
  cattle: [2, 2, mural('#96543a', false)],
  birds: [2, 2, mural('#8a6a48', true)],
  alpana: [2, 2, (g) => {
    for (const x of [64, 192]) {
      for (let k = 0; k < 4; k++) { g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.arc(x, 256, 22 + k * 22, Math.PI, 0); g.stroke(); }
      for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; dot(g, '#ffffff', x + Math.cos(a) * 106, 256 + Math.sin(a) * 106, 10, 5, a); }
      rect(g, '#ffffff', x - 2, 56, 5, 88);
      for (let k = 0; k < 4; k++) for (const e of [-1, 1]) dot(g, '#ffffff', x + e * 15, 64 + k * 20, 14, 5, e * -0.7);
      dot(g, '#ffffff', x + 64, 200, 6);
    }
  }],
  broken: [2, 2, broken(91)],
  broken2: [2, 2, broken(417)],
  damp: [2, 2, damp],
  patch: [2, 2, (g, W, H, r) => {
    for (let i = 0; i < 16; i++) {
      const [x, y] = [(i % 4) * 64, Math.floor(i / 4) * 64]; rect(g, BRIGHT[Math.floor(r() * 10)], x, y, 64, 64);
      if (i % 3 === 0) flower(g, x + 32, y + 32, 20, '#fbf3e0', '#d9a92f');
      else if (i % 3 === 1) for (let k = 0; k < 4; k++) rect(g, 'rgba(255,255,255,.45)', x + 6 + k * 15, y, 6, 64);
      else for (let k = 0; k < 9; k++) dot(g, 'rgba(255,255,255,.6)', x + 12 + (k % 3) * 20, y + 12 + Math.floor(k / 3) * 20, 4);
    }
    g.setLineDash([5, 4]); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
    for (let i = 0; i <= 4; i++) { g.strokeRect(i * 64, -2, 64, H + 4); g.strokeRect(-2, i * 64, W + 4, 64); } g.setLineDash([]);
  }],
  canopy: [2, 2, (g, W, H) => {
    rect(g, '#c23a2c', 0, 0, W, H);
    for (let i = 0; i < 4; i++) {
      const [x, y] = [(i % 2) * 128, Math.floor(i / 2) * 128]; rect(g, i % 3 ? '#e2a72e' : '#c23a2c', x, y, 128, 128);
      rect(g, '#f6ecd4', x, y, 128, 5); rect(g, '#f6ecd4', x, y, 5, 128);
      shape(g, '#f6ecd4', [x + 64, y + 14, x + 114, y + 64, x + 64, y + 114, x + 14, y + 64]);
      shape(g, '#1f5f7a', [x + 64, y + 28, x + 100, y + 64, x + 64, y + 100, x + 28, y + 64]); flower(g, x + 64, y + 64, 26, '#f6ecd4', '#c23a2c', 8);
    }
  }],
  menu: [2, 2, board('आज का नाश्ता', 'Snacks today', [['चाय', 'Tea', 'chai'], ['अदरक चाय', 'Ginger', 'adrak'], ['समोसा, 2', 'Samosa', 'samosa'], ['पकौड़ी', 'Fritters', 'pakora'], ['लिट्टी चोखा', 'Litti', 'litti']])],
  sweet: [2, 2, board('मिठाई', 'Sweets, 250 g', [['जलेबी', 'Jalebi', 'jalebi'], ['पेड़ा', 'Peda', 'peda'], ['लड्डू', 'Laddu', 'laddu'], ['तिलकुट', 'Tilkut', 'tilkut'], ['काजू बर्फी', 'Barfi', 'barfi']], '#a8402c')],
  rates: [2, 2, board('आज का भाव', 'Prices today', [['चावल 5 कि.', 'Rice', 'rice'], ['आटा 5 कि.', 'Flour', 'atta'], ['अरहर दाल', 'Dal', 'dal'], ['सरसों तेल', 'Oil', 'oil'], ['चीनी', 'Sugar', 'sugar'], ['गुड़', 'Jaggery', 'gur']], '#5f666a')],
  cuts: [2, 2, board('बाल और दाढ़ी', 'Hair and beard', [['क्लीन शेव', 'Shave', 'cut1'], ['मूँछ', 'Trim', 'cut2'], ['दाढ़ी', 'Beard', 'cut3'], ['मेहंदी', 'Henna', 'cut4'], ['नई कटिंग', 'New cut', 'cut5']], '#2d4a78')],
  parts: [2, 2, board('सामान का दाम', 'Parts', [['पंचर किट', 'Patch', 'patch'], ['नया ट्यूब', 'Tube', 'tube'], ['हवा पंप', 'Pump', 'pump'], ['इंजन ऑयल', 'Oil', 'engine'], ['सीट कवर', 'Cover', 'rag']], '#4b4f52')],
  sewn: [2, 2, board('सिलाई', 'Stitched for you', [['पैंट', 'Trousers', 'pant'], ['कुर्ता', 'Kurta', 'kurta'], ['बंडी', 'Waistcoat', 'vest'], ['सूट', 'Suit', 'suit']], '#6f2f6b')],
  round: [2, 2, rangoli(['#c8362c', '#f0d04a', '#2d6aa8', '#d14f7c'], 8)],
  star: [2, 2, rangoli(['#3f8a52', '#f6f1e4', '#d9652a', '#8c3f86'], 12)],
  rug: [2, 2, (g, W, H) => {
    rect(g, '#7a2430', 0, 0, W, H); rect(g, '#e0c890', 10, 10, W - 20, H - 20); rect(g, '#23385a', 18, 18, W - 36, H - 36);
    rect(g, '#a8323a', 34, 34, W - 68, H - 68);
    for (let i = 0; i < 9; i++) { const [x, y] = [70 + (i % 3) * 58, 70 + Math.floor(i / 3) * 58]; shape(g, '#e0c890', [x, y - 24, x + 24, y, x, y + 24, x - 24, y]); shape(g, '#23385a', [x, y - 13, x + 13, y, x, y + 13, x - 13, y]); }
    for (let i = 0; i < 26; i++) for (const y of [0, H - 7]) rect(g, '#f1e8d4', i * 10 + 2, y, 5, 7);
  }],
  durrie: [2, 2, (g, W, H) => {
    ['#2f5f8f', '#f0e4c8', '#c8502c', '#f0e4c8', '#3f7d55', '#f0e4c8', '#e2a72e', '#23262a'].forEach((c, i) => { rect(g, c, 0, i * 32, W, 32); for (let k = 0; k < 16; k++) if (i % 2) shape(g, '#a8283a', [k * 16, i * 32 + 16, k * 16 + 8, i * 32 + 6, k * 16 + 16, i * 32 + 16, k * 16 + 8, i * 32 + 26]); });
    for (let i = 0; i < 26; i++) for (const y of [0, H - 7]) rect(g, '#f1e8d4', i * 10 + 2, y, 5, 7);
  }],
  slips: [2, 1.5, (g, W, H, r) => {
    rect(g, '#7a5233', 0, 0, W, H); rect(g, '#c79a62', 9, 9, W - 18, H - 18);
    for (let i = 0; i < 260; i++) dot(g, 'rgba(90,55,25,.3)', 9 + r() * (W - 18), 9 + r() * (H - 18), 1.4);
    ['कमरा किराए पर', 'साइकिल बिकाऊ', 'ट्यूशन क्लास', 'मिस्त्री: 3 बजे', 'बिजली बिल', 'दूध का हिसाब'].forEach((t, i) => {
      g.save(); g.translate(52 + (i % 3) * 76, 56 + Math.floor(i / 3) * 78); g.rotate((r() - 0.5) * 0.3);
      rect(g, ['#fdfaf0', '#f8e58a', '#bfe0ee', '#f6c8d0', '#d8ecc8', '#fdfaf0'][i], -33, -30, 66, 60); text(g, t, 0, -13, 14, INK, 60);
      for (let k = 0; k < 4; k++) rect(g, '#8f8a80', -26, 3 + k * 7, 34 + ((k * 13) % 18), 1.6);
      dot(g, '#c8202c', 0, -27, 3.5); g.restore();
    });
  }],
  cal1: [1, 1.5, (g, W, H) => { rect(g, '#fbfaf4', 0, 0, W, H); rect(g, '#c8362c', 0, 0, W, 48); text(g, 'दिसंबर', W / 2, 18, 25, '#ffffff', 120); text(g, 'December', W / 2, 38, 13, '#ffe9c0', 110); month(g, W, 64, 25, INK); }],
  cal2: [1, 1.5, (g, W, H, r) => { g.save(); g.scale(1, 0.66); hills('#a8d4ea', '#fff3c8', '#7f97ae', '#6f9a5a', '#4f7a3f')(g, 128, 128, r); g.restore(); rect(g, '#fbfaf4', 0, 84, W, 108); text(g, 'दिसंबर  December', W / 2, 95, 14, '#17488c', 122); month(g, W, 111, 15, '#17488c'); }],
  cal3: [1, 1.5, (g, W, H) => {
    rect(g, '#f6efd8', 0, 0, W, H); rect(g, '#1f6b3f', 0, 0, W, 60); flower(g, 24, 30, 17, '#f0d04a', '#c8362c');
    flower(g, 104, 30, 17, '#f0d04a', '#c8362c'); text(g, 'शुभ', 64, 20, 21, '#ffffff', 50); text(g, 'नव वर्ष', 64, 44, 20, '#ffffff', 62);
    text(g, 'Happy New Year', 64, 71, 12, '#8c1d18', 116);
    for (let i = 0; i < 12; i++) { const [x, y] = [7 + (i % 3) * 39, 82 + Math.floor(i / 3) * 27]; rect(g, i % 2 ? '#c8362c' : '#17488c', x, y, 36, 5); for (let k = 0; k < 28; k++) rect(g, '#8f8a80', x + 1 + (k % 7) * 5, y + 8 + Math.floor(k / 7) * 4, 3, 2); }
  }],
  udhar: [2, 1, sign('#f6e27a', '#a8202c', 'आज नकद, कल उधार', 'Cash today, credit tomorrow')],
  price: [2, 1, sign('#1f4f8a', '#ffffff', 'एक दाम', 'Fixed price', '#f6e27a')],
  coins: [2, 1, sign('#ffffff', '#1f6b3f', 'खुले पैसे दीजिए', 'Exact change, please', '#c8362c')],
  smile: [2, 1, sign('#2a2320', '#f3b63f', 'मुस्कुराते रहिए', 'Keep smiling', '#e8e2d2')],
  smoke: [2, 1, (g, W, H) => { rect(g, '#ffffff', 0, 0, W, H); g.strokeStyle = '#c8202c'; g.lineWidth = 9; g.beginPath(); g.arc(56, 64, 38, 0, 7); g.stroke(); rect(g, INK, 32, 60, 48, 9); line(g, '#c8202c', 9, [30, 38, 83, 91]); text(g, 'धूम्रपान मना है', 175, 48, 27, INK, 150); text(g, 'No smoking', 175, 88, 20, '#c8202c', 140); }],
  spit: [2, 1, sign('#c8362c', '#ffffff', 'थूकना मना है', 'No spitting')],
  hello: [2, 1, sign('#8c1d18', '#ffe9a8', 'स्वागतम्', 'Welcome', '#f0a83a')],
  mat: [2, 1, (g, W, H, r) => { rect(g, '#6d4a2c', 0, 0, W, H); for (let i = 0; i < 500; i++) rect(g, r() < 0.5 ? '#7d5836' : '#5a3b22', r() * W, r() * H, 2, 5); g.strokeStyle = '#2a1c12'; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20); text(g, 'स्वागत', W / 2, 54, 50, '#1d130c', 200); text(g, 'Welcome', W / 2, 100, 20, '#1d130c', 200); }],
  family: [1, 1, photo([[40, 46, 1, false], [86, 48, 0.95, true], [62, 74, 0.62, false]])],
  couple: [1, 1, photo([[44, 48, 1.1, false], [84, 52, 1.05, true]])],
  elder: [1, 1, photo([[64, 48, 1.45, true]])],
  school: [1, 1, photo([[24, 44, 0.6, false], [50, 42, 0.6, false], [76, 44, 0.6, true], [102, 43, 0.6, false], [36, 72, 0.62, false], [64, 74, 0.62, true], [92, 72, 0.62, false]])],
  dawn: [1, 1, hills('#f6c79a', '#fff3c8', '#8f7fa0', '#6d7f6a', '#3f5f3f')],
  snow: [1, 1, hills('#7fb4dc', '#ffffff', '#eef3f8', '#5f8a6a', '#7fae5a')],
  sea: [1, 1, (g, W, H) => { rect(g, '#f0a86a', 0, 0, W, 60); dot(g, '#fff0b8', 64, 58, 18); rect(g, '#2f6f94', 0, 60, W, H); for (let i = 0; i < 9; i++) rect(g, '#f4d9a0', 40 + (i % 3) * 14, 64 + i * 6, 26 - i, 2); shape(g, '#2a201a', [22, 88, 66, 88, 58, 98, 30, 98]); shape(g, '#f4ecd6', [44, 86, 44, 44, 66, 82]); }],
  falls: [1, 1, (g, W, H) => { rect(g, '#bfe0ea', 0, 0, W, H); shape(g, '#4a6a45', [0, 20, 48, 28, 50, 128, 0, 128]); shape(g, '#3f5f3c', [128, 16, 82, 28, 80, 128, 128, 128]); rect(g, '#6f6a5f', 46, 28, 38, 74); for (let i = 0; i < 6; i++) rect(g, i % 2 ? '#ffffff' : '#dff0f6', 48 + i * 6, 26, 6, 80); dot(g, '#7fc0d8', 64, 112, 46, 14); }],
  hut: [1, 1, (g, W, H) => { rect(g, '#a8d0e8', 0, 0, W, 76); rect(g, '#7faa50', 0, 74, W, H); rect(g, '#c98f5a', 34, 58, 46, 32); shape(g, '#8a6a36', [26, 62, 57, 34, 88, 62]); rect(g, '#5a3a22', 50, 68, 13, 22); rect(g, '#7a5a34', 100, 36, 5, 54); for (let i = 0; i < 7; i++) dot(g, '#3f7a3a', 102 + Math.cos(i * 0.9) * 15, 34 + Math.sin(i * 0.9) * 9, 15, 4, i * 0.9); dot(g, '#5f9fc8', 24, 108, 30, 9); }],
  river: [1, 1, (g, W, H) => {
    rect(g, '#1c2c4c', 0, 0, W, H); dot(g, '#f6efd0', 90, 28, 13); for (let i = 0; i < 14; i++) dot(g, '#e8ecf6', (i * 37) % 128, (i * 23) % 50, 1.2);
    rect(g, '#2a4a70', 0, 66, W, H); for (let i = 0; i < 7; i++) rect(g, '#d8dcc0', 78 + (i % 3) * 5, 70 + i * 7, 22 - i * 2, 2);
    shape(g, '#0f1828', [0, 66, 20, 50, 48, 58, 60, 66]); shape(g, '#0f1420', [24, 92, 72, 92, 64, 101, 32, 101]); dot(g, '#0f1420', 46, 76, 4.5);
    shape(g, '#0f1420', [40, 92, 43, 80, 50, 80, 53, 92]); dot(g, '#ffb040', 62, 88, 2.6);
  }],
  train: [1, 1, (g, W, H) => {
    rect(g, '#cfe3ea', 0, 0, W, 84); rect(g, '#8a9a5a', 0, 84, W, H);
    for (let i = 0; i < 5; i++) dot(g, `rgba(120,120,126,${0.8 - i * 0.13})`, 34 + i * 18, 34 - i * 4, 9 + i * 2.5);
    rect(g, '#1f2225', 22, 62, 56, 20); rect(g, '#1f2225', 28, 44, 9, 20); rect(g, '#a8283a', 78, 48, 24, 34); rect(g, '#f0d9a0', 84, 54, 11, 10);
    for (const x of [34, 54, 74, 94]) dot(g, '#a8283a', x, 84, 8); rect(g, '#4a4038', 0, 92, W, 4);
  }],
  vase: [1, 1, (g, W, H) => { rect(g, '#f4e6d0', 0, 0, W, H); rect(g, '#b8855a', 0, 100, W, 28); dot(g, '#2d5a9a', 64, 94, 17, 20); ([[46, 48, '#d14f7c'], [70, 36, '#e2a72e'], [88, 56, '#c8362c'], [58, 64, '#9a7ac0'], [36, 68, '#d9652a']] as const).forEach(([x, y, c]) => flower(g, x, y, 14, c, '#f6e27a')); }],
  fruit: [1, 1, (g, W, H) => { rect(g, '#2f4a40', 0, 0, W, H); for (const [x, y, k, c] of [[44, 66, 17, '#c8362c'], [74, 62, 18, '#e8902a'], [98, 72, 14, '#7fae3a'], [58, 50, 14, '#f0d04a']] as const) dot(g, c, x, y, k); for (let i = 0; i < 9; i++) dot(g, '#7a4a9a', 26 + (i % 3) * 9, 74 + Math.floor(i / 3) * 8, 5.5); shape(g, '#b08a50', [14, 84, 114, 84, 98, 112, 30, 112]); }],
  cricket: [1, 1, (g, W, H) => {
    rect(g, '#f0a83a', 0, 0, W, H); rect(g, '#3f8a4a', 0, 92, W, 36);
    const c = '#1d2a44'; dot(g, c, 56, 36, 10); shape(g, c, [44, 48, 70, 46, 72, 76, 48, 78]); shape(g, c, [50, 76, 60, 76, 46, 112, 36, 112]);
    shape(g, c, [60, 76, 71, 74, 84, 110, 75, 112]); shape(g, c, [66, 50, 88, 34, 92, 40, 70, 60]);
    shape(g, '#e8d2a0', [86, 38, 108, 8, 116, 13, 93, 43]); dot(g, '#c8202c', 26, 30, 6);
  }],
  letters: [1, 1, (g, W, H) => { rect(g, '#fbf7e8', 0, 0, W, H); [...'कखगघचछजझटठडढतथदध'].forEach((t, i) => { const [x, y] = [(i % 4) * 32, Math.floor(i / 4) * 32]; rect(g, ['#f6d0c0', '#cfe3f0', '#d8ecc8', '#f6e6a8'][(i + Math.floor(i / 4)) % 4], x + 2, y + 2, 28, 28); text(g, t, x + 16, y + 18, 21, INK, 28); }); }],
  sums: [1, 1, (g, W, H) => { rect(g, '#1f4f8a', 0, 0, W, H); for (let i = 0; i < 20; i++) { const [x, y] = [(i % 5) * 25.6, Math.floor(i / 5) * 32]; rect(g, i % 2 ? '#fbf7e8' : '#f6e27a', x + 2, y + 2, 21.6, 28); text(g, String(i + 1).replace(/\d/g, (n) => '०१२३४५६७८९'[Number(n)]), x + 13, y + 17, 17, '#a8202c', 20); } }],
  bloom: [1, 1, (g, W, H) => { rect(g, '#d8ecd0', 0, 0, W, H); flower(g, 64, 46, 38, '#d14f7c', '#f0d04a', 8); dot(g, '#4f8a45', 34, 84, 20, 7, 0.5); dot(g, '#4f8a45', 96, 84, 20, 7, -0.5); text(g, 'सुप्रभात', 64, 102, 21, '#8c1d18', 120); text(g, 'Good morning', 64, 119, 12, '#8c1d18', 120); }],
  kites: [1, 1, (g, W, H) => { rect(g, '#8cc6e8', 0, 0, W, H); ([[34, 34, 20, '#c8362c'], [88, 26, 16, '#f0d04a'], [70, 70, 22, '#8c3f86']] as const).forEach(([x, y, k, c]) => { shape(g, c, [x, y - k, x + k, y, x, y + k, x - k, y]); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + k); g.quadraticCurveTo(x + 12, y + 40, x - 6, 128); g.stroke(); }); }],
  sheet: [1, 1, (g) => page(g, 0, 0, 128, 128, 0)],
  award: [1, 1, (g, W, H) => { rect(g, '#fbf5e0', 0, 0, W, H); g.strokeStyle = '#c99a3a'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16); text(g, 'प्रमाण पत्र', 64, 34, 22, '#8c1d18', 100); text(g, 'Certificate', 64, 53, 12, '#8c1d18', 90); for (let i = 0; i < 4; i++) rect(g, '#8f8a80', 28 + i * 4, 66 + i * 8, 72 - i * 8, 2); dot(g, '#c8202c', 96, 104, 10); dot(g, '#f0d04a', 96, 104, 6); }],
  vine: [2, 0.5, band(6, (g, x, i) => { flower(g, x, 32, 15, '#ffffff', '#d9a92f'); dot(g, '#c9c9c9', x + 21, i % 2 ? 22 : 42, 9, 4, 0.5); })],
  gems: [2, 0.5, band(8, (g, x, i) => { shape(g, i % 2 ? '#ffffff' : '#b4b4b4', [x - 15, 32, x, 12, x + 15, 32, x, 52]); dot(g, '#5a5a5a', x, 32, 4); })],
  mango: [2, 0.5, band(7, (g, x, i) => { dot(g, '#ffffff', x, 36, 13, 15); shape(g, '#ffffff', [x - 11, 30, x + 14, 11, x + 12, 34]); dot(g, i % 2 ? '#8f8f8f' : '#d9a92f', x, 37, 6); })],
  steps: [2, 0.5, band(8, (g, x) => shape(g, '#ffffff', [x - 16, 57, x - 16, 44, x - 8, 44, x - 8, 30, x, 30, x, 14, x + 8, 14, x + 8, 30, x + 16, 30, x + 16, 57]))],
  plain: [1, 0.5, (g, W, H) => rect(g, '#ffffff', 0, 0, W, H)],
} satisfies Record<string, [w: number, h: number, draw: Draw]>;
export type Art = keyof typeof ART;
const PIECES: Record<Art, [w: number, h: number, draw: Draw]> = ART;

/** Where each piece lies on the sheet: rows are filled from the left. */
const AREA = {} as Record<Art, [x: number, y: number, w: number, h: number]>;
let ROWS = 0;
{
  let [x, y] = [0, 0];
  for (const id of Object.keys(ART) as Art[]) {
    const [w, h] = PIECES[id];
    if (x + w > COLS || (ROWS > y && h < ROWS - y)) [x, y] = [0, ROWS];
    AREA[id] = [x, y, w, h];
    ROWS = Math.max(ROWS, y + h);
    x += w;
  }
}
const SHEET = ((): THREE.MeshLambertMaterial => {
  const [c, g] = canvas(COLS * U, ROWS * U);
  g.textBaseline = 'middle';
  (Object.keys(ART) as Art[]).forEach((id, i) => {
    const [x, y, w, h] = AREA[id];
    g.save();
    g.beginPath();
    g.rect(x * U, y * U, w * U, h * U);
    g.clip();
    g.translate(x * U, y * U);
    PIECES[id][2](g, w * U, h * U, rng(i * 131 + 7));
    g.restore();
  });
  return new THREE.MeshLambertMaterial({ map: texture(c, false), vertexColors: true, alphaTest: 0.5, emissive: '#fff0d8', emissiveIntensity: 0.07 });
})();

/** Width divided by height of a piece. */
export const shapeOf = (id: Art): number => PIECES[id][0] / PIECES[id][1];
/** How a piece is laid; part is the share of it that is shown, from its lower left corner. */
interface Lay { color?: string; part?: [number, number]; roll?: number; face?: 'wall' | 'floor' | 'ceiling' }

/** Collects flat pieces of the sheet and makes one mesh of them. */
export class Cards {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly t: number[] = [];
  private readonly c: number[] = [];
  private pen = { x: 0, y: 0, z: 0, s: 0, c: 1 };
  at(x: number, z: number, turn = 0, y = 0): this {
    this.pen = { x, y, z, s: Math.sin(turn), c: Math.cos(turn) };
    return this;
  }
  /** Lays a piece with its middle at x, y, z of the pen; on a wall it looks along +z. */
  put(id: Art, x: number, y: number, z: number, w: number, h: number, { color = '#ffffff', part = [1, 1], roll = 0, face = 'wall' }: Lay = {}): this {
    const [ax, ay, aw, ah] = AREA[id];
    const { pen } = this;
    const [u0, v0] = [(ax * U + 2) / (COLS * U), 1 - ((ay + ah) * U - 2) / (ROWS * U)];
    const [u1, v1] = [u0 + ((aw * U - 4) / (COLS * U)) * part[0], v0 + ((ah * U - 4) / (ROWS * U)) * part[1]];
    const [tint, sr, cr] = [new THREE.Color(color), Math.sin(roll), Math.cos(roll)];
    const [nx, ny, nz]: P3 = face === 'wall' ? [pen.s, 0, pen.c] : [0, face === 'floor' ? 1 : -1, 0];
    for (const [a, b, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) {
      const [lx, ly] = [(a * w * cr - b * h * sr) / 2, (a * w * sr + b * h * cr) / 2];
      const [px, py, pz]: P3 = face === 'wall' ? [x + lx, y + ly, z] : [x + lx, y, face === 'floor' ? z - ly : z + ly];
      this.p.push(pen.x + px * pen.c + pz * pen.s, pen.y + py, pen.z - px * pen.s + pz * pen.c);
      this.n.push(nx, ny, nz);
      this.t.push(u, v);
      this.c.push(tint.r, tint.g, tint.b);
    }
    return this;
  }
  /** Fills a W by H field, its lower left corner at x, y, with copies of a piece that are size metres wide. */
  fill(id: Art, x: number, y: number, z: number, W: number, H: number, size: number, o: Lay = {}): this {
    const high = size / shapeOf(id);
    for (let a = 0; a < W - 0.01; a += size) for (let b = 0; b < H - 0.01; b += high) {
      const [w, h] = [Math.min(size, W - a), Math.min(high, H - b)];
      const [mx, my] = [x + a + w / 2, y + b + h / 2];
      const lay: Lay = { ...o, part: [w / size, h / high] };
      if (o.face && o.face !== 'wall') this.put(id, mx, z, o.face === 'floor' ? -my : my, w, h, lay);
      else this.put(id, mx, my, z, w, h, lay);
    }
    return this;
  }
  /** Number of pieces laid so far. */
  get size(): number {
    return this.p.length / 12;
  }
  mesh(): THREE.Mesh | null {
    const n = this.size;
    if (!n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const ix: number[] = [];
    for (let i = 0; i < n * 4; i += 4) ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
    g.setIndex(ix);
    const m = new THREE.Mesh(g, SHEET);
    m.receiveShadow = true;
    return m;
  }
}
