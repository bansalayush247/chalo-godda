import * as THREE from 'three';
import { Kit } from '../models';
import { rng } from '../world';
import { measures } from '../street/props';
import { cut, ratio } from './prints';
import { item, PI, type Item, type Piece } from './space';

export const WOODS = ['#7a5233', '#8a6240', '#5b3a22', '#a67c4e', '#6d4a34'] as const;
export const STEELS = ['#7d8a8f', '#5f7a6b', '#8a8f94', '#6b7f96', '#9a8f7a'] as const;
export const SEATS = ['#b3362a', '#2f5f8f', '#3f7d55', '#e8e2d2', '#7a4a2c', '#c98a2a'] as const;
const SPINES = ['#b5402f', '#2f5f8f', '#e0b23c', '#3f7d55', '#d9d4c7', '#7a3f6d', '#3a3f4a', '#8a6a3f'];
const flat = (i: Item, name: string, w: number, x: number, y: number, z: number, turn = 0, h?: number): void => { i.ink.add(cut(name, w, h), '#ffffff', 0, 0, 0, [-PI / 2, turn, 0], [x, y, z]); };
const up = (i: Item, name: string, w: number, x: number, y: number, z: number, lit = false, tilt = 0, turn = 0): void => { (lit ? i.lit : i.ink).add(cut(name, w), '#ffffff', 0, 0, 0, [tilt, turn, 0], [x, y, z]); };
const legs = (k: Kit, w: number, d: number, h: number, c: string, t = 0.05, z = d / 2): void => { for (const x of [-1, 1]) for (const e of [-1, 1]) k.box(t, h, t, c, x * (w / 2 - t), h / 2, z + e * (d / 2 - t)); };

export type Chair = 'plastic' | 'wood' | 'office' | 'steel' | 'stool';
/** Centred on the seat, looking along +z. */
export const chair = (kind: Chair, c: string): Item => item(`chair ${kind} ${c}`, ({ far: k, real }) => {
  if (kind === 'plastic') real('chair-plastic', 0, 0, 0, 0.56, 0, 0, 0, c); else if (kind === 'wood') real('chair-wood', 0, 0, 0, 0, 0.92, 0, 0, c); else if (kind === 'office') real('chair-office', 0, 0, 0, 0, 1.14, 0, 0, c); else if (kind === 'steel') real('chair-school', 0, 0, 0, 0, 0.88); else real('stool-wood', 0, 0, 0, 0.36, 0.47, 0.36, 0, c);
  if (kind === 'plastic') { k.box(0.46, 0.04, 0.44, c, 0, 0.43, 0).box(0.46, 0.44, 0.04, c, 0, 0.68, -0.23, [0, 0, 0]).box(0.05, 0.04, 0.42, c, -0.25, 0.64, 0).box(0.05, 0.04, 0.42, c, 0.25, 0.64, 0); for (const x of [-0.21, 0.21]) for (const z of [-0.2, 0.2]) k.box(0.045, z > 0 ? 0.64 : 0.44, 0.045, c, x * 1.1, z > 0 ? 0.32 : 0.22, z); }
  else if (kind === 'wood') { k.box(0.44, 0.04, 0.42, c, 0, 0.44, 0).box(0.44, 0.07, 0.03, c, 0, 0.9, -0.2).box(0.44, 0.05, 0.03, c, 0, 0.72, -0.2); for (const x of [-0.19, 0.19]) k.box(0.045, 0.94, 0.045, c, x, 0.47, -0.2).box(0.045, 0.44, 0.045, c, x, 0.22, 0.18); }
  else if (kind === 'office') { k.box(0.48, 0.09, 0.46, c, 0, 0.45, 0).box(0.46, 0.58, 0.07, c, 0, 0.82, -0.24).cyl(0.03, 0.03, 0.34, '#33363a', 0, 0.24, 0, 8); for (let i = 0; i < 5; i++) k.box(0.05, 0.04, 0.28, '#33363a', 0, 0.06, 0.14, [0, i * 1.257, 0]); k.box(0.05, 0.04, 0.3, '#33363a', -0.27, 0.64, 0).box(0.05, 0.04, 0.3, '#33363a', 0.27, 0.64, 0); }
  else if (kind === 'steel') { k.box(0.5, 0.03, 0.46, c, 0, 0.44, 0).box(0.5, 0.42, 0.03, c, 0, 0.72, -0.24).box(0.04, 0.44, 0.4, '#5a5e63', 0, 0.22, 0); }
  else { k.cyl(0.17, 0.17, 0.05, c, 0, 0.45, 0, 12); for (let i = 0; i < 4; i++) k.box(0.03, 0.44, 0.03, '#3a3d42', Math.cos(i * 1.57 + 0.78) * 0.13, 0.22, Math.sin(i * 1.57 + 0.78) * 0.13); }
});
export const table = (w: number, d: number, c: string, h = 0.74): Item => item(`table ${w} ${d} ${c} ${h}`, ({ far: k, real }) => { real(h < 0.55 ? 'table-wood' : 'table-plate', 0, 0, d / 2, w, h + 0.02, d, 0, c); k.box(w, 0.04, d, c, 0, h, d / 2).box(w - 0.12, 0.09, d - 0.12, c, 0, h - 0.06, d / 2); legs(k, w, d, h, c); });
/** An office desk with drawers; its closed side looks along +z towards the visitor. */
export const desk = (w: number, c: string, steel = false): Item => item(`desk ${w} ${c} ${steel}`, ({ far: k, real }) => {
  real('desk', 0, 0, 0.33, w, 0.782, 0.68, 0, steel ? '#8c8f8a' : '');
  k.box(w, 0.045, 0.66, steel ? '#8c8f8a' : c, 0, 0.76, 0.33).box(w - 0.06, 0.5, 0.03, c, 0, 0.48, 0.62);
  for (const s of [-1, 1]) { k.box(0.38, 0.68, 0.56, c, s * (w / 2 - 0.22), 0.38, 0.32); for (let i = 0; i < 3; i++) k.box(0.32, 0.18, 0.02, steel ? '#a9aca6' : '#c19a63', s * (w / 2 - 0.22), 0.18 + i * 0.21, 0.035).box(0.1, 0.02, 0.02, '#2a2522', s * (w / 2 - 0.22), 0.18 + i * 0.21, 0.02); }
});
/** Papers, register, pen stand and stamp for a desk top. */
export const papers = (n: number): Item => item(`papers ${n}`, (i) => {
  const r = rng(n * 71 + 5);
  for (let q = 0; q < 3 + (n % 3); q++) i.real('ledger', -0.42 + (r() - 0.5) * 0.03, 0.782 + q * 0.03, 0.28, 0.34, 0.03, 0.26, (r() - 0.5) * 0.16, ['#8c1d18', '#2b3560', '#6a4a2a'][(q + n) % 3]);
  i.real('pens', 0.46, 0.782, 0.2);
  i.real('stapler', 0.36, 0.782, 0.46, 0, 0, 0, 0.5);
  for (let q = 0; q < 3 + (n % 3); q++) i.far.box(0.24, 0.03, 0.32, ['#e8dcc4', '#d9b98a', '#c9d3d9'][q % 3], -0.42 + (r() - 0.5) * 0.05, 0.795 + q * 0.032, 0.26, [0, 0, 0]);
  flat(i, n % 2 ? 'ledger' : 'form', n % 2 ? 0.4 : 0.22, 0.02, 0.788, 0.3, PI + (r() - 0.5) * 0.3);
  i.far.box(0.16, 0.05, 0.08, '#2a2522', 0.36, 0.81, 0.5).cyl(0.022, 0.03, 0.08, '#7a3b2c', 0.36, 0.86, 0.5, 8).cyl(0.035, 0.035, 0.1, ['#2f5f8f', '#b3362a', '#3f7d55'][n % 3], 0.5, 0.83, 0.2, 8).box(0.008, 0.16, 0.008, '#17120f', 0.49, 0.9, 0.2).box(0.008, 0.15, 0.008, '#b3261e', 0.51, 0.9, 0.21);
});
export const computer = (n: number): Item => item(`pc ${n}`, (i) => { i.real('computer', 0, 0.782, 0.3, 0, 0, 0, PI); i.far.box(0.46, 0.32, 0.04, '#23262a', 0, 1.02, 0.2).box(0.05, 0.12, 0.05, '#23262a', 0, 0.83, 0.18).box(0.22, 0.015, 0.16, '#23262a', 0, 0.79, 0.18).box(0.38, 0.02, 0.13, '#3a3d42', 0, 0.79, 0.4); });
/** The same screen turned to the front. */
export const monitor = (n: number): Item => item(`mon ${n}`, (i) => { i.real('computer', 0, 0.782, 0.28); i.far.box(0.46, 0.32, 0.04, '#23262a', 0, 1.02, 0.14).box(0.05, 0.12, 0.05, '#23262a', 0, 0.83, 0.12).box(0.22, 0.015, 0.16, '#23262a', 0, 0.79, 0.14).box(0.38, 0.02, 0.13, '#3a3d42', 0, 0.79, 0.36).box(0.06, 0.02, 0.1, '#3a3d42', 0.28, 0.79, 0.36); });
export const cupboard = (c: string, glass = false): Item => item(`cupboard ${c} ${glass}`, (i) => {
  if (glass) i.real('cupboard', 0, 0, 0.24, 0.92, 1.94, 0.48); else i.real('almirah', 0, 0, 0.24, 0.92, 1.94, 0.48, 0, c);
  i.far.box(0.9, 1.9, 0.45, c, 0, 1, 0.225).box(0.86, 0.1, 0.4, '#3a3d42', 0, 0.05, 0.22);
  if (glass) { for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) i.far.box(0.1, 0.28, 0.05, SPINES[(x * 3 + y) % 8], -0.34 + x * 0.135, 0.38 + y * 0.42, 0.44); i.far.box(0.03, 1.8, 0.03, c, 0, 1, 0.475).box(0.9, 0.04, 0.03, c, 0, 1.9, 0.475); }
  else i.far.box(0.012, 1.8, 0.01, '#2a2522', 0, 1, 0.452).box(0.04, 0.16, 0.04, '#d8d2c0', 0.08, 1.05, 0.47).box(0.5, 0.012, 0.01, '#3a3d42', -0.2, 1.7, 0.455);
});
export type Load = 'files' | 'books' | 'medicine' | 'parcels' | 'bottles' | 'trophies' | 'bundles' | 'pots' | 'cloth';
/** What lies on the shelves: name, share of the free height and greatest width. */
const LOADS: Record<Load, [string, number, number][]> = {
  files: [['binder', 0.88, 0], ['binder', 0.88, 0], ['ledger', 0.9, 0.34]], books: [0, 1, 2, 3].flatMap((i): [string, number, number][] => [[`books${i}`, 0.8, 0], [`books${i}`, 0.7, 0], [`bookpile${i}`, 0.7, 0.26]]),
  medicine: [...[0, 1, 2, 3, 4, 5].map((i): [string, number, number] => [`pills${i}`, 0.7, 0]), ['syrup0', 0.7, 0], ['syrup1', 0.7, 0]], bottles: [['syrup0', 0.7, 0], ['syrup1', 0.7, 0], ['bottle0', 0.8, 0], ['bottle2', 0.8, 0]],
  parcels: [0, 1, 2, 3].map((i): [string, number, number] => [`box${i}`, 0.85, 0.36]), trophies: [['trophy', 0.85, 0]], bundles: [['ledger', 0.9, 0.36], ['binder', 0.85, 0]], pots: [['patilas', 0.8, 0], ['handi', 0.7, 0], ['dabba', 0.9, 0], ['handi-brass', 0.7, 0], ['lota', 0.6, 0]], cloth: [['fold', 0.9, 0.3]],
};
/** Open shelves w wide, loaded with things of one sort. */
export const shelf = (w: number, h: number, c: string, load: Load, n = 0): Item => item(`shelf ${w} ${h} ${c} ${load} ${n}`, ({ k: wood, far: k, real }) => {
  const [r, rows] = [rng(n * 97 + load.length), Math.max(2, Math.round((h - 0.2) / (load === 'medicine' || load === 'bottles' ? 0.3 : 0.4)))];
  const gap = (h - 0.12) / rows;
  wood.box(0.04, h, 0.36, c, -w / 2 + 0.02, h / 2, 0.18).box(0.04, h, 0.36, c, w / 2 - 0.02, h / 2, 0.18).box(w, h, 0.02, c, 0, h / 2, 0.01);
  for (let y = 0; y <= rows; y++) wood.box(w, 0.03, 0.36, c, 0, 0.1 + y * gap, 0.18);
  const [r2, set] = [rng(n * 53 + load.length + 9), LOADS[load]];
  for (let y = 0; y < rows; y++) for (let x = -w / 2 + 0.05; x < w / 2 - 0.1;) {
    const [name, high, wide] = set[Math.floor(r2() * set.length)];
    const m = measures(name);
    const s = Math.min(1, (gap * high) / m[1], (wide || 9) / m[0], 0.32 / m[2]);
    if (x + m[0] * s > w / 2 - 0.04) break;
    const tall = name === 'fold' || name === 'ledger' ? Math.max(1, Math.floor((gap * (0.4 + r2() * 0.4)) / (m[1] * s))) : 1;
    for (let q = 0; q < tall; q++) real(name, x + (m[0] * s) / 2, 0.117 + y * gap + q * m[1] * s, 0.19, m[0] * s, m[1] * s, m[2] * s, (r2() - 0.5) * 0.1, name === 'fold' || name === 'binder' ? SPINES[Math.floor(r2() * 8)] : '');
    x += m[0] * s + 0.008 + (r2() < 0.12 ? 0.12 : 0);
  }
  for (let y = 0; y < rows; y++) {
    const y0 = 0.115 + y * gap;
    let x = -w / 2 + 0.1;
    while (x < w / 2 - 0.12) {
      const c1 = SPINES[Math.floor(r() * 8)];
      if (load === 'books' || load === 'files') { const run = load === 'books' ? 0.12 + r() * 0.22 : 0.09; const bh = gap * (0.62 + r() * 0.2); if (r() < 0.92 && x + run < w / 2 - 0.05) k.box(run - 0.012, bh, 0.24, load === 'files' ? ['#c9b48a', '#a8906a', '#d8d2c0', '#8a5a4a'][Math.floor(r() * 4)] : c1, x + run / 2, y0 + bh / 2, 0.18); x += run; }
      else if (load === 'medicine') { const bw = 0.09 + r() * 0.1; const bh = gap * (0.35 + r() * 0.4); k.box(bw - 0.012, bh, 0.2, ['#ffffff', '#dfe9f2', '#f2dfe0', '#dff0e0', c1][Math.floor(r() * 5)], x + bw / 2, y0 + bh / 2, 0.2); if (r() < 0.5) k.box(bw - 0.012, bh * 0.25, 0.005, c1, x + bw / 2, y0 + bh / 2, 0.303); x += bw + 0.01; }
      else if (load === 'bottles') { k.cyl(0.03, 0.03, gap * 0.5, ['#7a4a1f', '#3f6b4a', '#e8dcc4', '#5a2f1f'][Math.floor(r() * 4)], x + 0.03, y0 + gap * 0.25, 0.2, 7).cyl(0.016, 0.02, 0.05, '#f2efe6', x + 0.03, y0 + gap * 0.5 + 0.02, 0.2, 6); x += 0.085; }
      else if (load === 'trophies') { const s = 0.7 + r() * 0.5; k.box(0.1 * s, 0.05, 0.1 * s, '#2a1a10', x + 0.09, y0 + 0.025, 0.2).cyl(0.015, 0.02, 0.1 * s, '#d9a92f', x + 0.09, y0 + 0.05 + 0.05 * s, 0.2, 6).cyl(0.07 * s, 0.03 * s, 0.12 * s, r() < 0.6 ? '#e0b23c' : '#c9ccd0', x + 0.09, y0 + 0.05 + 0.16 * s, 0.2, 10); x += 0.2 + r() * 0.08; }
      else if (load === 'parcels') { const s = 0.16 + r() * 0.2; const bh = Math.min(gap * 0.85, s * (0.6 + r() * 0.5)); if (x + s < w / 2 - 0.03) { k.box(s, bh, 0.26, ['#c19a63', '#b58a52', '#d9c39a', '#e8e2d2'][Math.floor(r() * 4)], x + s / 2, y0 + bh / 2, 0.19).box(0.03, bh + 0.004, 0.264, '#e6dcc0', x + s / 2, y0 + bh / 2, 0.19); } x += s + 0.03; }
      else if (load === 'pots') { const s = 0.07 + r() * 0.05; k.lathe([[0.4 * s, 0], [s, 0.5 * s], [s, 1.1 * s], [0.7 * s, 1.5 * s], [0.8 * s, 1.7 * s]], ['#c9ccd0', '#c9ccd0', '#d9a92f', '#b5653f'][Math.floor(r() * 4)], x + s, y0, 0.19, 10); x += s * 2 + 0.03; }
      else if (load === 'cloth') { k.box(0.24, gap * 0.6, 0.28, c1, x + 0.12, y0 + gap * 0.3, 0.19); x += 0.27; }
      else { const bh = gap * 0.6; k.box(0.24, bh, 0.27, ['#b3362a', '#a8542f', '#c9b48a', '#b3362a'][Math.floor(r() * 4)], x + 0.12, y0 + bh / 2, 0.19).box(0.245, 0.02, 0.275, '#efe6cf', x + 0.12, y0 + bh * 0.55, 0.19); x += 0.265; }
    }
  }
});
/** A service counter: closed front along +z, ledge on top, glass with a hatch when asked. */
export const counter = (w: number, c: string, top: string, style: 'plain' | 'glass' | 'grille' | 'panel' = 'plain', d = 0.6): Item => item(`counter ${w} ${c} ${top} ${style} ${d}`, ({ k }) => {
  k.box(w, 1, d, c, 0, 0.5, d / 2).box(w + 0.06, 0.05, d + 0.08, top, 0, 1.02, d / 2).box(w - 0.02, 0.1, d + 0.01, '#3a332b', 0, 0.05, d / 2);
  const n = Math.max(1, Math.round(w / 0.75));
  for (let i = 0; i < n; i++) k.box(w / n - 0.12, 0.68, 0.02, top, -w / 2 + (w * (i + 0.5)) / n, 0.54, d + (style === 'panel' ? 0.02 : 0.005));
  if (style === 'glass' || style === 'grille') {
    const wins = Math.max(1, Math.round(w / 1.3));
    for (let i = 0; i <= wins; i++) k.box(0.05, 0.95, 0.05, style === 'glass' ? '#b9bcc0' : c, -w / 2 + (w * i) / wins, 1.5, d * 0.7);
    k.box(w, 0.06, 0.06, style === 'glass' ? '#b9bcc0' : c, 0, 1.98, d * 0.7).box(w, 0.04, 0.04, style === 'glass' ? '#b9bcc0' : c, 0, 1.36, d * 0.7);
    if (style === 'grille') for (let x = -w / 2 + 0.09; x < w / 2; x += 0.11) k.box(0.014, 0.6, 0.014, '#5a5e63', x, 1.67, d * 0.7);
    else for (let i = 0; i < wins; i++) k.box(0.03, 0.5, 0.008, '#dfeaf0', -w / 2 + (w * (i + 0.25)) / wins, 1.66, d * 0.7, [0, 0, 0]);
  }
});
export const bench = (w: number, c: string, back = false): Item => item(`bench ${w} ${c} ${back}`, ({ far: k, real }) => { const n = Math.max(1, Math.round(w / 1.3)); for (let i = 0; i < n; i++) real(back ? 'bench-old' : 'bench', ((i + 0.5) / n - 0.5) * w, 0, 0.23, w / n, back ? 0.86 : 0.45, back ? 0.46 : 0.38); k.box(w, 0.05, 0.36, c, 0, 0.44, 0.22); for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) k.box(0.06, 0.42, 0.32, c, x, 0.21, 0.22); if (back) { k.box(w, 0.1, 0.03, c, 0, 0.82, 0.03).box(w, 0.1, 0.03, c, 0, 0.64, 0.03); for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) k.box(0.05, 0.86, 0.04, c, x, 0.43, 0.03); } });
/** Joined steel seats as in halls and waiting rooms. */
export const row = (n: number, c: string): Item => item(`row ${n} ${c}`, ({ far: k, real }) => { for (let i = 0; i < n; i++) real('chair-plastic', (i - (n - 1) / 2) * 0.56, 0, 0.27, 0.54, 0.84, 0.54, 0, c); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.56; k.box(0.5, 0.03, 0.44, c, x, 0.44, 0.27, [0, 0, 0]).box(0.5, 0.42, 0.03, c, x, 0.72, 0.03); } k.box(n * 0.56, 0.05, 0.05, '#4a4d52', 0, 0.38, 0.26); for (const x of [-1, 1]) k.box(0.05, 0.4, 0.46, '#4a4d52', x * (n * 0.28 - 0.2), 0.2, 0.26); });
export const sofa = (w: number, c: string): Item => item(`sofa ${w} ${c}`, ({ far: k, real }) => { real('sofa', 0, 0, 0.37, w, 0.84, 0.72, 0, c); k.box(w, 0.3, 0.7, c, 0, 0.27, 0.38).box(w, 0.5, 0.18, c, 0, 0.62, 0.1).box(0.16, 0.36, 0.72, c, -w / 2 + 0.08, 0.48, 0.38).box(0.16, 0.36, 0.72, c, w / 2 - 0.08, 0.48, 0.38); const n = Math.max(1, Math.round((w - 0.3) / 0.6)); for (let i = 0; i < n; i++) k.box((w - 0.36) / n - 0.02, 0.1, 0.54, '#e8dcc4', -w / 2 + 0.18 + ((w - 0.36) * (i + 0.5)) / n, 0.45, 0.45); for (const x of [-1, 1]) k.box(0.06, 0.12, 0.6, '#2a1a10', x * (w / 2 - 0.12), 0.06, 0.38); });
const QUILTS = ['#4f8a7a', '#8a3b3f', '#a8683a', '#3f5f8a', '#6d6489'];
export const bed = (kind: 'ward' | 'wood' | 'charpai', sheet: string, w = 0.95): Item => item(`bed ${kind} ${sheet} ${w}`, (i) => {
  const k = i.far;
  const top = kind === 'ward' ? 0.44 : kind === 'wood' ? 0.4 : 0.44;
  if (kind === 'ward') { i.real('cot', 0, 0, 1.02, w, 0.45, 1.98); for (const z of [0.05, 1.99]) { const high = z < 1 ? 1.02 : 0.82; for (const x of [-1, 1]) i.k.cyl(0.016, 0.016, high, '#dfe3e6', x * (w / 2 - 0.03), high / 2, z, 10); i.k.cyl(0.014, 0.014, w - 0.06, '#dfe3e6', 0, high, z, 10, [0, 0, PI / 2]).cyl(0.01, 0.01, w - 0.06, '#dfe3e6', 0, high - 0.2, z, 8, [0, 0, PI / 2]); } }
  else if (kind === 'wood') i.real('bed', 0, 0, 1.05, w + 0.06, 1.06, 2.1);
  else i.real('charpai', 0, 0, 1, w, 0.47, 1.95);
  i.real('mattress', 0, top, 1.04, w - 0.05, 0.13, 1.86, 0, kind === 'ward' ? '#eceae4' : '#d8cfb8');
  i.real('mattress', 0, top + 0.05, 1.38, w - 0.02, 0.11, 1.14, 0, QUILTS[(sheet.charCodeAt(sheet.length - 1) + kind.length) % QUILTS.length]);
  i.real('mattress', 0, top + 0.12, 0.32, w * 0.62, 0.11, 0.34, 0, '#f2efe8');
  if (kind === 'ward') { k.box(w, 0.06, 2, '#c9ccd0', 0, 0.5, 1.02).box(w - 0.06, 0.12, 1.94, '#e9e6dc', 0, 0.58, 1.02); for (const z of [0.05, 2]) { k.box(w, 0.04, 0.04, '#dfe3e6', 0, z < 1 ? 1.05 : 0.85, z); for (const x of [-1, 1]) k.box(0.045, z < 1 ? 1.05 : 0.86, 0.045, '#dfe3e6', x * (w / 2 - 0.03), z < 1 ? 0.52 : 0.43, z); for (let q = 1; q < 5; q++) k.box(0.02, 0.4, 0.02, '#dfe3e6', -w / 2 + (w * q) / 5, z < 1 ? 0.84 : 0.66, z); } }
  else if (kind === 'wood') { k.box(w, 0.26, 2, '#6d4a34', 0, 0.28, 1.04).box(w - 0.06, 0.16, 1.92, '#e8e2d2', 0, 0.48, 1.04).box(w + 0.06, 0.95, 0.07, '#5b3a22', 0, 0.55, 0.035).box(w + 0.06, 0.5, 0.06, '#5b3a22', 0, 0.3, 2.06).box(w * 0.7, 0.3, 0.02, '#a67c4e', 0, 0.78, 0.08); }
  else { for (const x of [-1, 1]) { k.box(0.06, 0.06, 1.95, '#7a5233', x * (w / 2 - 0.03), 0.46, 1); for (const z of [0.06, 1.94]) k.cyl(0.04, 0.03, 0.56, '#7a5233', x * (w / 2 - 0.04), 0.28, z, 8); } k.box(w, 0.06, 0.06, '#7a5233', 0, 0.46, 0.06).box(w, 0.06, 0.06, '#7a5233', 0, 0.46, 1.94).box(w - 0.1, 0.02, 1.86, '#d9c39a', 0, 0.47, 1).box(w - 0.12, 0.07, 1.84, '#b5653f', 0, 0.52, 1); }
  k.box(w * 0.66, 0.11, 0.36, '#f4f1ea', 0, kind === 'ward' ? 0.7 : 0.62, 0.3);
});
export const plant = (n: number): Item => item(`plant ${n}`, ({ far: k, real }) => { real(['plant-tall', 'plant-bushy'][n % 2], 0, 0, 0.22, 0, [0.95, 0.72, 0.8][n % 3], 0, n); const r = rng(n + 3); k.cyl(0.17, 0.12, 0.28, n % 2 ? '#b5653f' : '#e8e2d2', 0, 0.14, 0.18, 10).cyl(0.15, 0.15, 0.02, '#4a3a2a', 0, 0.28, 0.18, 10); for (let i = 0; i < 9; i++) { const [a, t] = [i * 0.7, 0.3 + r() * 0.5]; k.box(0.1, 0.012, 0.42 + r() * 0.2, i % 2 ? '#4a7a3a' : '#5f8f45', 0, 0, 0.2, [-t - 0.3, a, 0], [0, 0.3 + r() * 0.25, 0.18]); } });
export const filter = item.bind(null, 'filter', ({ far: k, real }) => { real('dispenser', 0, 0, 0.21, 0, 1.24); k.box(0.5, 0.62, 0.4, '#6d5138', 0, 0.31, 0.2).cyl(0.16, 0.16, 0.28, '#c9ccd0', 0, 0.77, 0.2, 14).cyl(0.165, 0.165, 0.27, '#d8dbde', 0, 1.05, 0.2, 14).cyl(0.05, 0.17, 0.07, '#c9ccd0', 0, 1.22, 0.2, 14).ball(0.025, '#2a2522', 0, 1.27, 0.2).cyl(0.014, 0.014, 0.08, '#d9a92f', 0, 0, 0, 6, [PI / 2, 0, 0], [0, 0.69, 0.39]).cyl(0.03, 0.025, 0.1, '#c9ccd0', 0.17, 0.67, 0.28, 8).cyl(0.03, 0.025, 0.1, '#c9ccd0', -0.17, 0.67, 0.28, 8); }) as () => Item;
export const matka = item.bind(null, 'matka', ({ far: k, real }) => { real('stool', 0, 0, 0.21, 0.34, 0.36, 0.34); real('matka', 0, 0.36, 0.21); real('tumbler', 0.02, 0.745, 0.21); for (let i = 0; i < 3; i++) k.box(0.03, 0.4, 0.03, '#4a4d52', Math.cos(i * 2.1) * 0.17, 0.2, 0.2 + Math.sin(i * 2.1) * 0.17); k.ring(0.17, 0.015, '#4a4d52', 0, 0.38, 0.2, [PI / 2, 0, 0]).lathe([[0.08, 0], [0.21, 0.13], [0.22, 0.24], [0.1, 0.36], [0.12, 0.4]], '#b5653f', 0, 0.32, 0.2, 14).cyl(0.13, 0.13, 0.015, '#c9ccd0', 0, 0.73, 0.2, 12).cyl(0.035, 0.03, 0.1, '#c9ccd0', 0, 0.79, 0.2, 8); }) as () => Item;
export const bin = item.bind(null, 'bin', ({ far: k, real }) => { real('bucket-new', 0, 0, 0.18, 0, 0.36, 0, 0, '#2f7a4a'); k.cyl(0.16, 0.12, 0.42, '#2f7a4a', 0, 0.21, 0.17, 10).cyl(0.165, 0.165, 0.03, '#225a36', 0, 0.43, 0.17, 10); }) as () => Item;
export const cooler = item.bind(null, 'cooler', ({ far: k, real }) => { real('cooler', 0, 0, 0.27); k.box(0.62, 0.95, 0.5, '#d8dcd8', 0, 0.62, 0.26).box(0.5, 0.5, 0.02, '#2a3a42', 0, 0.75, 0.52); for (let i = 0; i < 6; i++) k.box(0.5, 0.02, 0.03, '#e9ece9', 0, 0.55 + i * 0.08, 0.53); legs(k, 0.6, 0.48, 0.15, '#4a4d52', 0.05, 0.26); k.cyl(0.03, 0.03, 0.03, '#2a2522', 0.2, 0.36, 0.52, 8, [0, 0, 0]); }) as () => Item;
export const trunk = (c: string): Item => item(`trunk ${c}`, ({ far: k, real }) => { real('trunk', 0, 0, 0.245, 0.82, 0, 0, 0, c); k.box(0.8, 0.36, 0.46, c, 0, 0.2, 0.24).box(0.82, 0.08, 0.48, c, 0, 0.42, 0.24).box(0.05, 0.12, 0.02, '#c9ccd0', 0, 0.36, 0.48).box(0.82, 0.02, 0.485, '#2a2522', 0, 0.37, 0.24); for (const x of [-0.3, 0.3]) k.box(0.04, 0.44, 0.485, '#c9ccd0', x, 0.23, 0.24); });
export const sacks = (n: number): Item => item(`sacks ${n}`, ({ far: k, real }) => { for (let i = 0; i < 2; i++) real('sack-full', (i - 0.5) * 0.52, 0, 0.26, 0.5, 0.56, 0.5, i * 2 + n); real('sack-full', 0.04, 0.5, 0.25, 0.44, 0.46, 0.44, n + 1); for (let i = 0; i < 4; i++) k.ball(1, ['#c9b48a', '#d9c9a2', '#b59a6a'][(i + n) % 3], (i % 3) * 0.36 - 0.34, 0.24 + (i > 2 ? 0.4 : 0), 0.26, [0.21, 0.28, 0.2], 10).cyl(0.05, 0.08, 0.1, '#a8854e', (i % 3) * 0.36 - 0.34, 0.5 + (i > 2 ? 0.4 : 0), 0.26, 7); });
export const tv = item.bind(null, 'tv', (i) => { i.k.box(0.86, 0.52, 0.05, '#17181a', 0, 0, 0.05).box(0.2, 0.1, 0.05, '#17181a', 0, 0, 0.02); up(i, 'tv', 0.8, 0, 0, 0.078, true); }) as () => Item;
export const lamp = (c = '#d9a92f'): Item => item(`desk lamp ${c}`, ({ k, glow }) => { k.cyl(0.07, 0.08, 0.02, c, 0, 0.01, 0, 10).cyl(0.01, 0.01, 0.3, c, 0, 0.16, 0, 6).cyl(0.05, 0.11, 0.12, '#2f6b52', 0, 0.35, 0, 12); glow.cyl(0.095, 0.095, 0.006, '#fff0c4', 0, 0.29, 0, 10); });
export const diya = item.bind(null, 'diya', ({ k, glow }) => { k.lathe([[0.012, 0], [0.045, 0.012], [0.052, 0.035]], '#b5653f', 0, 0, 0, 10); glow.ball(0.013, '#ffb94a', 0.03, 0.055, 0, [1, 2.2, 1], 6); }) as () => Item;
/** Fresh marigolds strung along a line; x runs along the string. */
export const garland = (w: number, drop = 0.18): Item => item(`garland ${w} ${drop}`, ({ k }) => { const n = Math.round(w / 0.07); for (let i = 0; i <= n; i++) { const t = i / n; const sag = Math.abs(Math.sin(t * PI * Math.max(1, Math.round(w / 0.8)))); k.ball(0.036, i % 4 === 3 ? '#fff3d6' : i % 2 ? '#e88a1f' : '#f2b52a', (t - 0.5) * w, -sag * drop, 0, undefined, 5); } });

/** Wall pieces: any item that simply stands with its back to a wall. */
export const stand = (it: () => Item, w: number, d: number, tall = 0): Piece => ({ w, d, tall: tall || undefined, draw: (t) => { t.put(it()); } });
export const wallPieces = {
  cupboard: (c: string = STEELS[0], glass = false): Piece => stand(() => cupboard(c, glass), 0.94, 0.5, 2),
  shelf: (load: Load, n: number, w = 1.3, h = 1.9, c: string = WOODS[1]): Piece => stand(() => shelf(w, h, c, load, n % 4), w + 0.04, 0.4, h),
  bench: (w = 1.5, c: string = WOODS[0], back = false): Piece => stand(() => bench(w, c, back), w, 0.46),
  seats: (n = 3, c: string = '#8a9299'): Piece => stand(() => row(n, c), n * 0.56, 0.54),
  sofa: (w = 1.7, c: string = '#7a2f3a'): Piece => stand(() => sofa(w, c), w + 0.04, 0.78),
  filter: (): Piece => stand(filter, 0.52, 0.42, 1.3), matka: (): Piece => stand(matka, 0.46, 0.44), bin: (): Piece => stand(bin, 0.36, 0.36), cooler: (): Piece => stand(cooler, 0.66, 0.56, 1.1), plant: (n: number): Piece => stand(() => plant(n % 5), 0.5, 0.48),
  trunk: (c = '#2f5f8f'): Piece => stand(() => trunk(c), 0.84, 0.5), sacks: (n: number): Piece => stand(() => sacks(n % 3), 1.12, 0.52),
};
const roundTable = (c: string): Item => item(`round ${c}`, ({ far: k, real }) => { real('table-round', 0, 0, 0.85, 0.82, 0.72, 0.82, 0, c); k.cyl(0.4, 0.4, 0.035, c, 0, 0.7, 0.85, 18).cyl(0.04, 0.05, 0.68, '#4a4d52', 0, 0.35, 0.85, 8); });
const sportsBox = item.bind(null, 'sports', ({ real }) => { real('crate-wood', 0, 0, 0.24, 0.94, 0.4, 0.42); for (let i = 0; i < 3; i++) real('bat', -0.34 + i * 0.12, 0.12 + i * 0.02, 0.2 + i * 0.05); real('football', 0.1, 0.3, 0.26); real('beachball', 0.32, 0.3, 0.24); real('ball', 0.24, 0.42, 0.34, 0.07); }) as () => Item;
const shoeRack = item.bind(null, 'shoes', ({ k, real }) => { for (const y of [0.08, 0.36, 0.64]) k.box(1.26, 0.03, 0.3, WOODS[0], 0, y, 0.18); for (const x of [-0.62, 0.62]) k.box(0.03, 0.68, 0.3, WOODS[0], x, 0.34, 0.18); for (let i = 0; i < 8; i++) real(['pair-formal', 'pair-sport', 'pair-sandal', 'slippers'][i % 4], -0.46 + (i % 4) * 0.3, 0.095 + Math.floor(i / 4) * 0.28, 0.18, 0.22, 0, 0, 0, ['#23262a', '#2f4a6b', '#5b3a22', '#7a2f2a'][(i * 3) % 4]); }) as () => Item;
const cases = item.bind(null, 'luggage', ({ real }) => { real('suitcase', -0.18, 0, 0.24, 0.6, 0, 0, 0.08, '#2f4a6b'); real('suitcase', 0.26, 0, 0.36, 0.42, 0, 0, -0.2, '#7a3f2c'); real('satchel', 0.3, 0.76, 0.14, 0, 0.38, 0, 0.2, '#a3543a'); }) as () => Item;
const weigher = item.bind(null, 'weigher', ({ real }) => { real('weigher', 0, 0, 0.3, 0.48); }) as () => Item;
/** Things that stand free in the middle of a big floor. */
export const isles = {
  twins: (n: number, c: string): Piece => ({ w: n * 0.56, d: 1.12, draw: (t) => { t.put(row(n, c), 0, 0.56).put(row(n, c), 0, 0.56, PI); } }),
  tea: (c: string, top: string): Piece => ({ w: 1.6, d: 1.7, solids: [[-0.42, 0.1, 0.42, 1.6]], draw: (t) => { t.put(roundTable(top)).print('news', 0.08, 0.722, 0.85, 0.28, 0.4, true).put(chair('plastic', c), 0, 0.25).put(chair('plastic', c), 0, 1.45, PI); } }),
  planter: (c: string): Piece => ({ w: 1.5, d: 0.5, draw: (t) => { t.paint((k) => { k.box(1.46, 0.36, 0.4, c, 0, 0.2, 0.25).box(1.4, 0.03, 0.34, '#4a3a2a', 0, 0.38, 0.25); }); for (let i = 0; i < 3; i++) t.put(plant(i + 1), -0.48 + i * 0.48, 0.07, i, 0.12); } }),
  ropes: (c: string): Piece => ({ w: 2, d: 0.34, solids: [[-0.95, 0.08, 0.95, 0.26]], draw: (t) => { t.paint((k) => { for (const x of [-0.92, 0, 0.92]) k.cyl(0.14, 0.16, 0.04, '#8a8f94', x, 0.02, 0.17, 12).cyl(0.022, 0.022, 0.92, '#d9c27a', x, 0.48, 0.17, 8).ball(0.04, '#d9c27a', x, 0.96, 0.17); for (const x of [-0.46, 0.46]) for (let i = 0; i < 6; i++) { const at = (i - 2.5) / 6; k.box(0.16, 0.035, 0.035, c, 0, 0, 0, [0, 0, at * 0.9], [x + at * 0.92, 0.8 - 0.14 * (1 - at * at * 5.4), 0.17]); } }); } }),
  easel: (name: string): Piece => ({ w: 0.8, d: 0.6, draw: (t) => { t.paint((k) => { for (const x of [-0.32, 0.32]) k.box(0.04, 1.3, 0.04, WOODS[2], 0, 0, 0, [-0.16, 0, 0], [x, 0.63, 0.4]).box(0.04, 1.26, 0.04, WOODS[2], 0, 0, 0, [0.2, 0, 0], [x, 0.62, 0.15]); k.box(0.72, 0.8, 0.025, '#f4efdf', 0, 0, 0, [-0.16, 0, 0], [0, 0.86, 0.39]); }).print(name, 0, 0.86, 0.42, 0.62); } }),
  desks: (c: string): Piece => ({ w: 1.5, d: 1.05, draw: (t) => { t.paint((k) => { k.box(1.46, 0.04, 0.34, c, 0, 0.72, 0.2).box(1.46, 0.03, 0.24, c, 0, 0.5, 0.22).box(1.46, 0.04, 0.28, c, 0, 0.42, 0.78); for (const x of [-0.66, 0.66]) k.box(0.05, 0.72, 0.3, c, x, 0.36, 0.2).box(0.05, 0.42, 0.24, c, x, 0.21, 0.78).box(0.05, 0.05, 0.7, c, x, 0.12, 0.5); }).print('book', -0.3, 0.745, 0.2, 0.3, PI, true); } }),
};
/** Small equipment for the edges of a room. */
export const gear = {
  scale: (): Piece => ({ w: 0.5, d: 0.56, tall: 1.6, draw: (t) => { t.put(weigher()); } }),
  basin: (): Piece => ({ w: 0.7, d: 0.5, tall: 1.7, draw: (t) => { t.paint((k) => { k.box(0.66, 0.62, 0.03, '#cfe6e0', 0, 1.18, 0.02).box(0.52, 0.16, 0.4, '#f7f7f4', 0, 0.8, 0.22).box(0.42, 0.02, 0.3, '#c4d6de', 0, 0.88, 0.23).cyl(0.07, 0.09, 0.72, '#f1efe8', 0, 0.36, 0.2, 10).cyl(0.014, 0.014, 0.16, '#c9ccd0', 0, 0.96, 0.08, 6).box(0.02, 0.02, 0.12, '#c9ccd0', 0, 1.03, 0.13).box(0.4, 0.5, 0.015, '#c4d6de', 0, 1.4, 0.04).box(0.1, 0.05, 0.07, '#e8a9b8', 0.2, 0.9, 0.12); }); } }),
  stretcher: (): Piece => ({ w: 2, d: 0.76, draw: (t) => { t.paint((k) => { k.box(1.9, 0.09, 0.6, '#2f7a5a', 0, 0.8, 0.38).box(1.94, 0.04, 0.64, '#c9ccd0', 0, 0.74, 0.38).box(0.36, 0.09, 0.44, '#f4f1ea', -0.7, 0.87, 0.38).box(1.7, 0.03, 0.5, '#c9ccd0', 0, 0.3, 0.38); for (const x of [-0.8, 0.8]) for (const z of [0.14, 0.62]) k.box(0.035, 0.7, 0.035, '#c9ccd0', x, 0.42, z).cyl(0.07, 0.07, 0.035, '#23262a', 0, 0, 0, 10, [PI / 2, 0, 0], [x, 0.07, z]); }); } }),
  sports: (): Piece => ({ w: 1, d: 0.5, draw: (t) => { t.put(sportsBox()); } }),
  shoes: (): Piece => ({ w: 1.3, d: 0.36, draw: (t) => { t.put(shoeRack()); } }),
  luggage: (): Piece => ({ w: 0.95, d: 0.6, draw: (t) => { t.put(cases()); } }),
};
/** A felt board with pinned papers, for a stretch of free wall. */
export const pinned = (names: string[], tone = '#2f5a45'): Piece => { const w = Math.max(0.9, names.length * 0.42 + 0.16); return { w, d: 0.06, solids: [], tall: [1.1, 2.1], draw: (t) => { t.paint((k) => { k.box(w, 0.86, 0.03, tone, 0, 1.6, 0.03).box(w + 0.06, 0.05, 0.05, '#8a6240', 0, 2.05, 0.035).box(w + 0.06, 0.05, 0.05, '#8a6240', 0, 1.15, 0.035); }); names.forEach((n, i) => { const pw = Math.min(0.36, 0.62 / ratio(n)); t.print(n, (i - (names.length - 1) / 2) * 0.42, 1.6 + (i % 2 ? 0.05 : -0.05), 0.052, pw); }); } }; };
/** Flat rug, mat or runner that nobody trips over. */
export const mat = (name: string, w: number, d: number, y = 0.012): Piece => ({ w, d, solids: [], draw: (t) => { t.print(name, 0, y, d / 2, w, 0, true, false, d); } });
/** Two-dimensional shapes such as arches, extruded. */
export const arch = (w: number, h: number, thick: number, depth: number, c: string): THREE.BufferGeometry => {
  const s = new THREE.Shape();
  const [a, b] = [w / 2 + thick, w / 2];
  s.moveTo(-a, 0); s.lineTo(-a, h); s.quadraticCurveTo(-a, h + a, 0, h + a * 1.15); s.quadraticCurveTo(a, h + a, a, h); s.lineTo(a, 0); s.lineTo(b, 0); s.lineTo(b, h); s.quadraticCurveTo(b, h + b * 0.85, 0, h + b * 1.05); s.quadraticCurveTo(-b, h + b * 0.85, -b, h); s.lineTo(-b, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  g.userData = { c };
  return g;
};
