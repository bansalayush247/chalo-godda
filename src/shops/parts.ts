import type { Human, Look } from '../models';
import type { Room } from '../rooms';
import { BRIGHT, CLOTHS, pick, STEEL, Stock, WOOD, type R } from './stock';

export type Side = 1 | -1;
const HALF = Math.PI / 2;

/** One shop while it is being furnished: a pen for small parts and the measures of the room. */
export class Shop {
  readonly s = new Stock();
  readonly r: R;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  /** Left or right, by seed, so equal layouts are mirrored. */
  readonly m: Side;
  constructor(readonly f: Room) {
    this.r = f.r;
    ({ w: this.w, d: this.d, h: this.h } = f.plan);
    this.m = (f.plan.seed >> 3) & 1 ? 1 : -1;
  }
  /** Pen at the back wall: x along it, z out into the room. */
  back(x = 0): Stock {
    return this.s.at(x, -this.d);
  }
  /** Pen at a side wall: z out into the room, x along the wall. */
  side(e: Side, z: number): Stock {
    return this.s.at((e * this.w) / 2, z, e < 0 ? HALF : -HALF);
  }
  /** Pen on the outside of the front wall: z out to the street. */
  out(x = 0): Stock {
    return this.s.at(x, 0.24);
  }
  person(x: number, z: number, turn: number, look: Partial<Look> = {}, y = 0): Human {
    return this.f.person({ x, z, turn, look, y });
  }
}

/** Draws one cell of a rack: x, y is the middle of its floor, z its depth. */
export type Fill = (s: Stock, x: number, y: number, z: number, w: number, h: number, r: R, i: number) => void;
export const packs: Fill = (s, x, y, z, w, h, r) => { const [q, c] = [h * (0.45 + r() * 0.4), pick(r, BRIGHT)]; s.box(w * 0.86, q, 0.16, c, x, y + q / 2, z).box(w * 0.6, q * 0.3, 0.165, pick(r, BRIGHT), x, y + q * 0.55, z); };
export const jars: Fill = (s, x, y, z, w, h, r) => { const q = h * 0.62; s.rod(w * 0.36, q, pick(r, ['#c98a3a', '#e8e0c8', '#a8452e', '#e2b84a', '#5a3a22', '#7a8f3a']), x, y + q / 2, z, 8).rod(w * 0.31, 0.05, pick(r, ['#b3261e', '#23262a', '#d9a92f']), x, y + q + 0.025, z, 8); };
export const tins: Fill = (s, x, y, z, w, h, r) => { const [q, c] = [h * 0.55, pick(r, BRIGHT)]; s.rod(w * 0.38, q, c, x, y + q / 2, z, 8).rod(w * 0.385, q * 0.35, '#f4ecd6', x, y + q / 2, z, 8); };
export const bottles: Fill = (s, x, y, z, w, h, r) => { for (const e of [-0.22, 0.22]) { const [q, c] = [h * (0.5 + r() * 0.15), pick(r, ['#7a3a1e', '#3f7a45', '#d99a1e', '#c8d8dc', '#a8283a'])]; s.rod(w * 0.18, q, c, x + e * w, y + q / 2, z, 6).rod(w * 0.08, h * 0.12, '#f0ece2', x + e * w, y + q + h * 0.06, z, 6); } };
export const folds: Fill = (s, x, y, z, w, h, r) => { const n = Math.max(2, Math.floor((h - 0.06) / 0.07)); for (let k = 0; k < n; k++) s.box(w * 0.92, 0.058, 0.3, pick(r, CLOTHS), x, y + 0.03 + k * 0.066, z + (r() - 0.5) * 0.02); };
export const shoeBoxes: Fill = (s, x, y, z, w, h, r) => { const n = Math.max(1, Math.floor(h / 0.13)); for (let k = 0; k < n; k++) s.box(w * 0.94, 0.112, 0.3, pick(r, ['#e8e2d2', '#c8362c', '#d8cdb0', '#2d4a78', '#e8e2d2']), x, y + 0.06 + k * 0.118, z).box(w * 0.3, 0.06, 0.305, '#f4f1ea', x - w * 0.2, y + 0.06 + k * 0.118, z); };
export const books: Fill = (s, x, y, z, w, h, r) => { for (let k = 0; k < 6; k++) { const q = h * (0.6 + r() * 0.28); s.box(w * 0.14, q, 0.2, pick(r, BRIGHT), x + (k - 2.5) * w * 0.158, y + q / 2, z); } };
export const pots: Fill = (s, x, y, z, w, h, r, i) => { const c = pick(r, ['#c3c8cb', '#d2d6d8', '#c9973e', '#b8bec2']); const R = w * 0.4; if (i % 3) for (let k = 0; k < 3; k++) s.rod(R * (1 - k * 0.12), h * 0.18, c, x, y + h * (0.1 + k * 0.19), z, 10, 1.12); else s.ball(R * 0.95, c, x, y + R * 0.75, z, 0.8).rod(R * 0.5, h * 0.12, c, x, y + R * 1.55, z, 10, 1.3); };
export const cartons: Fill = (s, x, y, z, w, h, r) => { const q = h * (0.55 + r() * 0.3); s.box(w * 0.9, q, 0.3, pick(r, ['#c9a06a', '#b98f5a', '#e8e2d2', '#d9b27a']), x, y + q / 2, z).box(w * 0.5, q * 0.4, 0.305, pick(r, BRIGHT), x, y + q / 2, z); };
export const drugs: Fill = (s, x, y, z, w, h, r) => { for (let k = 0; k < 3; k++) { const q = h * (0.4 + r() * 0.42); s.box(w * 0.27, q, 0.14, pick(r, ['#f4f1ea', '#eef3f4', '#f4f1ea', '#d9e8e2']), x + (k - 1) * w * 0.3, y + q / 2, z).box(w * 0.27, q * 0.24, 0.144, pick(r, ['#2d6aa8', '#c8362c', '#3f8a52', '#d9652a', '#8c3f86']), x + (k - 1) * w * 0.3, y + q * 0.62, z); } };
export const cans: Fill = (s, x, y, z, w, h, r) => { const q = h * 0.62; s.rod(w * 0.4, q, pick(r, BRIGHT), x, y + q / 2, z, 10).rod(w * 0.41, 0.02, STEEL, x, y + q, z, 10).box(w * 0.5, q * 0.4, w * 0.78, '#f4ecd6', x, y + q / 2, z); };
export const sweetsTray: Fill = (s, x, y, z, w, h, r, i) => { const c = ['#e8821e', '#f3ead2', '#e2b84a', '#c98a3a', '#dfa0a8', '#9fb05a', '#e6e2d6'][i % 7]; s.box(w * 0.92, 0.025, 0.36, STEEL, x, y + 0.015, z); for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) s.box(w * 0.24, 0.05 + (i % 3) * 0.018, 0.07, c, x + (a - 1) * w * 0.28, y + 0.055, z + (b - 1.5) * 0.085, r() * 0.2); };
export const toys: Fill = (s, x, y, z, w, h, r, i) => { const c = pick(r, BRIGHT); if (i % 3 === 0) s.ball(w * 0.3, c, x, y + w * 0.3, z).ball(w * 0.19, c, x, y + w * 0.7, z); else if (i % 3 === 1) s.box(w * 0.7, h * 0.3, 0.16, c, x, y + h * 0.22, z).box(w * 0.4, h * 0.2, 0.14, pick(r, BRIGHT), x, y + h * 0.46, z); else s.rod(w * 0.3, h * 0.5, c, x, y + h * 0.25, z, 8, 0.6).ball(w * 0.16, '#f0d04a', x, y + h * 0.6, z); };
export const gear: Fill = (s, x, y, z, w, h, r, i) => { if (i % 2) s.box(w * 0.8, h * 0.45, 0.2, pick(r, ['#23262a', '#e8e2d2', '#a8283a']), x, y + h * 0.23, z).rod(h * 0.15, 0.21, '#5f666a', x - w * 0.15, y + h * 0.23, z, 8, 1, HALF); else s.rod(w * 0.3, h * 0.5, pick(r, BRIGHT), x, y + h * 0.25, z, 10, 0.7).rod(w * 0.1, h * 0.15, '#23262a', x, y + h * 0.57, z, 6); };

/** An open rack against the wall under the pen, middle at x = 0. */
export function rack(q: Shop, s: Stock, W: number, y0: number, y1: number, D: number, rows: number, color: string, fill: Fill, cell = 0.3, back = ''): void {
  if (W < 0.3) return;
  const n = Math.max(1, Math.round(W / cell));
  const [cw, ch] = [W / n, (y1 - y0) / rows];
  if (back) s.box(W, y1 - y0, 0.02, back, 0, (y0 + y1) / 2, 0.012);
  for (let k = 0; k <= rows; k++) s.box(W, 0.025, D, color, 0, y0 + k * ch, D / 2);
  for (const e of W > 3 ? [-1, 0, 1] : [-1, 1]) s.box(0.035, y1 - y0, D, color, (e * (W - 0.03)) / 2, (y0 + y1) / 2, D / 2);
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) if (q.r() > 0.05) fill(s, (i + 0.5) * cw - W / 2, y0 + k * ch + 0.013, D * 0.52, cw, ch, q.r, i + k * 3);
}

export type Top = 'wood' | 'plank' | 'glass' | 'steel' | 'tile' | 'stone';
/** A counter with its middle under the pen; customers stand on the +z side. */
export function counter(q: Shop, s: Stock, W: number, D: number, H: number, kind: Top, color: string, inside: Fill = packs): void {
  if (kind === 'glass') {
    s.box(W, H * 0.4, D, color, 0, H * 0.2, 0).box(W, 0.03, D, '#cfe3e6', 0, H, 0).box(W, 0.02, D * 0.9, '#e9eef0', 0, H * 0.7, 0).box(W, H * 0.58, 0.02, color, 0, H * 0.7, -D / 2 + 0.02);
    const n = Math.max(2, Math.round(W / 1));
    for (let i = 0; i <= n; i++) s.box(0.025, H * 0.6, 0.025, STEEL, (i / n - 0.5) * (W - 0.03), H * 0.7, D / 2 - 0.02);
    const c = Math.max(2, Math.round(W / 0.26));
    for (const y of [H * 0.41, H * 0.71]) for (let i = 0; i < c; i++) inside(s, ((i + 0.5) / c - 0.5) * (W - 0.08), y, 0.02, (W / c) * 0.95, H * 0.27, q.r, i);
    return;
  }
  const top = { wood: '#caa671', plank: '#8f6a42', steel: STEEL, tile: '#e9e6dc', stone: '#3f4a45' }[kind];
  s.box(W, H - 0.05, D - 0.08, color, 0, (H - 0.05) / 2, 0).box(W + 0.02, 0.05, D + 0.04, top, 0, H - 0.025, 0);
  const n = Math.max(1, Math.round(W / 0.55));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * W;
    if (kind === 'wood') s.box((W / n) * 0.76, H * 0.62, 0.02, i % 2 ? '#8f6238' : '#9a6f42', x, H * 0.46, D / 2 - 0.03);
    else if (kind === 'tile') s.box((W / n) * 0.94, H * 0.8, 0.012, i % 2 ? '#f3f1ea' : '#cfe0e6', x, H * 0.45, D / 2 - 0.034);
    else if (kind === 'plank') s.box((W / n) * 0.92, H * 0.9, 0.02, i % 3 ? color : '#a07c50', x, H * 0.46, D / 2 - 0.03);
  }
}

export function chair(s: Stock, x: number, z: number, turn: number, color: string): void {
  const [sn, c] = [Math.sin(turn), Math.cos(turn)];
  const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * sn, z - lx * sn + lz * c];
  s.box(0.42, 0.04, 0.42, color, x, 0.43, z, turn);
  for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const [a, b] = at(lx, lz); s.box(0.04, 0.43, 0.04, color, a, 0.215, b, turn); }
  const [a, b] = at(0, 0.2);
  s.box(0.42, 0.42, 0.035, color, a, 0.68, b, turn, 0.12);
}
export function stool(s: Stock, x: number, z: number, h = 0.45, color = '#8f6a42'): void {
  s.box(0.32, 0.04, 0.32, color, x, h - 0.02, z);
  for (const a of [-0.13, 0.13]) for (const b of [-0.13, 0.13]) s.box(0.035, h - 0.04, 0.035, color, x + a, (h - 0.04) / 2, z + b);
}
export function bench(s: Stock, x: number, z: number, L: number, turn = 0, color = '#8f6a42'): void {
  const [sn, c] = [Math.sin(turn), Math.cos(turn)];
  s.box(L, 0.045, 0.3, color, x, 0.43, z, turn);
  for (const e of [-1, 1]) s.box(0.06, 0.41, 0.26, WOOD[2], x + (e * (L / 2 - 0.15)) * c, 0.205, z - (e * (L / 2 - 0.15)) * sn, turn);
}
export function table(s: Stock, x: number, z: number, W: number, D: number, color: string, H = 0.74): void {
  s.box(W, 0.045, D, color, x, H, z);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.045, H, 0.045, '#5f666a', x + a * (W / 2 - 0.06), H / 2, z + b * (D / 2 - 0.06));
}
/** An open sack with its mouth rolled back, showing what is inside. */
export function sack(s: Stock, x: number, z: number, R: number, H: number, inside: string, cloth = '#c9b48a'): void {
  s.rod(R, H, cloth, x, H / 2, z, 10, 0.92).rod(R * 1.08, 0.06, '#e0d0a8', x, H, z, 10).rod(R * 0.92, 0.05, inside, x, H + 0.02, z, 10, 0.6);
}
export function basket(s: Stock, x: number, z: number, R: number, goods: string, r: R, n = 7, y = 0): void {
  s.rod(R * 0.75, 0.16, '#a5814e', x, y + 0.08, z, 10, 1.35);
  for (let i = 0; i < n; i++) { const [a, q] = [(i / n) * 6.28 * 2.4, i < n * 0.65 ? R * 0.62 : R * 0.25]; s.ball(R * 0.3, goods, x + Math.cos(a) * q, y + (i < n * 0.65 ? 0.19 : 0.28), z + Math.sin(a) * q); }
}
/** Balance scales on a stand. */
export function scales(s: Stock, x: number, y: number, z: number): void {
  s.box(0.2, 0.03, 0.12, '#3a3a3c', x, y + 0.015, z).rod(0.012, 0.36, STEEL, x, y + 0.2, z, 6).box(0.46, 0.018, 0.018, '#c9973e', x, y + 0.38, z);
  for (const e of [-1, 1]) s.rod(0.004, 0.2, '#8d9296', x + e * 0.21, y + 0.27, z, 4).rod(0.085, 0.02, '#c9973e', x + e * 0.21, y + 0.16, z, 10, 1.2);
}
/** An electronic scale with a lit figure. */
export function digital(q: Shop, x: number, y: number, z: number): void {
  q.s.box(0.3, 0.09, 0.3, '#d8d4c8', x, y + 0.045, z).box(0.28, 0.015, 0.26, STEEL, x, y + 0.1, z).box(0.16, 0.2, 0.04, '#23262a', x, y + 0.24, z - 0.16);
  q.f.glow.box(0.12, 0.05, 0.01, '#ff5a3a', x, y + 0.28, z - 0.135);
}
export function calendar(s: Stock, x: number, y: number, z: number, r: R): void {
  s.box(0.32, 0.42, 0.01, '#f4f1ea', x, y, z).box(0.3, 0.2, 0.014, pick(r, BRIGHT), x, y + 0.1, z).box(0.24, 0.13, 0.016, pick(r, ['#9fc4d8', '#f0d9a0', '#a8c48a']), x, y + 0.1, z).box(0.26, 0.012, 0.014, '#23262a', x, y - 0.04, z);
  for (let i = 0; i < 4; i++) s.box(0.26, 0.018, 0.013, i % 2 ? '#c8362c' : '#8d9296', x, y - 0.075 - i * 0.032, z);
}
export function wallClock(q: Shop, s: Stock, x: number, y: number, z: number, color: string): void {
  s.rod(0.15, 0.035, color, x, y, z, 16, 1, HALF).rod(0.125, 0.04, '#f8f5ea', x, y, z, 16, 1, HALF);
  for (let i = 0; i < 12; i++) s.box(0.008, i % 3 ? 0.014 : 0.026, 0.003, '#5f666a', x + Math.sin(i * 0.5236) * 0.104, y + Math.cos(i * 0.5236) * 0.104, z + 0.021, 0, 0, -i * 0.5236);
  const at = s.where(x, y, z + 0.025);
  q.f.hands(at.x, at.y, at.z, at.turn, 0.1);
}
/** Switches, a meter and its wires. */
export function switches(s: Stock, x: number, y: number, z: number): void {
  s.box(0.3, 0.22, 0.04, '#efeadd', x, y, z);
  for (let i = 0; i < 3; i++) s.box(0.05, 0.07, 0.02, '#c9c4b6', x - 0.09 + i * 0.09, y + 0.03, z + 0.025);
  s.box(0.018, 1, 0.015, '#d8d2c0', x + 0.05, y + 0.6, z);
}
export function register(s: Stock, x: number, y: number, z: number, turn = 0.2): void {
  s.box(0.24, 0.03, 0.34, '#a8283a', x, y + 0.015, z, turn).box(0.225, 0.012, 0.32, '#f6f0df', x, y + 0.034, z, turn).box(0.012, 0.012, 0.16, '#23457f', x + 0.06, y + 0.045, z, turn + 0.6);
}
/** Things on strings along a line from x0 to x1 at height y. */
export function strings(q: Shop, s: Stock, x0: number, x1: number, y: number, z: number, step: number, draw: (x: number, y: number, i: number) => void): void {
  s.box(x1 - x0, 0.02, 0.02, '#5f666a', (x0 + x1) / 2, y, z);
  const n = Math.max(1, Math.floor((x1 - x0) / step));
  for (let i = 0; i < n; i++) draw(x0 + ((i + 0.5) / n) * (x1 - x0), y - 0.02, i);
}
/** Strips of small packets, as they hang in every kirana. */
export const strip = (q: Shop, s: Stock, z: number, len = 0.55) => (x: number, y: number): void => { const [c, e] = [pick(q.r, BRIGHT), pick(q.r, BRIGHT)]; const n = Math.round(len / 0.13); for (let k = 0; k < n; k++) s.box(0.12, 0.115, 0.025, k % 2 ? c : e, x, y - 0.07 - k * 0.125, z, (q.r() - 0.5) * 0.5); };
export const hangCloth = (q: Shop, s: Stock, z: number, L = 0.8, W = 0.34) => (x: number, y: number): void => { const c = pick(q.r, CLOTHS); s.box(W, L, 0.03, c, x, y - L / 2, z).box(W * 1.02, 0.05, 0.034, pick(q.r, ['#e8c65a', '#f0ece2', '#d9b04a']), x, y - L + 0.05, z); };
export const hangShirt = (q: Shop, s: Stock, z: number) => (x: number, y: number): void => { const c = pick(q.r, CLOTHS); s.box(0.4, 0.55, 0.08, c, x, y - 0.38, z).box(0.13, 0.32, 0.075, c, x - 0.25, y - 0.27, z, 0, 0, -0.35).box(0.13, 0.32, 0.075, c, x + 0.25, y - 0.27, z, 0, 0, 0.35).box(0.012, 0.48, 0.09, '#f0ece2', x, y - 0.38, z).rod(0.006, 0.12, STEEL, x, y - 0.05, z, 4); };
export function mannequin(s: Stock, x: number, z: number, turn: number, top: string, low: string, long = false): void {
  s.rod(0.16, 0.03, '#5f666a', x, 0.015, z, 12).rod(0.02, 0.75, STEEL, x, 0.4, z, 6);
  if (long) s.rod(0.2, 0.75, low, x, 0.45, z, 10, 0.72); else for (const e of [-0.07, 0.07]) s.box(0.12, 0.66, 0.13, low, x + e * Math.cos(turn), 0.5, z - e * Math.sin(turn), turn);
  s.box(0.36, 0.52, 0.2, top, x, 1.08, z, turn).ball(0.1, '#e8d2b8', x, 1.5, z, 1.25).rod(0.05, 0.1, '#e8d2b8', x, 1.37, z, 8);
}
/** A motorcycle tyre lying or standing. */
export function tyre(s: Stock, x: number, y: number, z: number, R: number, flat: boolean, ry = 0): void {
  s.rod(R, 0.12, '#1d1d1f', x, y, z, 14, 1, flat ? 0 : HALF, 0, ry).rod(R * 0.62, 0.125, '#6a6a6a', x, y, z, 12, 1, flat ? 0 : HALF, 0, ry).rod(R * 0.5, 0.13, '#2c2c2e', x, y, z, 12, 1, flat ? 0 : HALF, 0, ry);
}
