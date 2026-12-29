import { Color, SRGBColorSpace } from 'three';
import { STUFF, stuffOf } from '../kit';
import type { Human, Look } from '../models';
import type { Room } from '../rooms';
import { measures } from '../street/props';
import { rng } from '../world';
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

/** Draws one cell of a rack: x, y is the middle of its floor, z its depth. Neighbours of one kind get the same random numbers. */
export type Fill = (s: Stock, x: number, y: number, z: number, w: number, h: number, r: R, i: number) => void;
const one = (r: R, name: string, n: number): string => name + Math.floor(r() * n);
/** Sets equal things side by side and behind each other, as many as the width holds, none higher than allowed. */
function line(s: Stock, name: string, x: number, y: number, z: number, w: number, high: number, tint = '', deep = 1, most = 9): number {
  const [mw, mh, md] = measures(name);
  const n = Math.min(most, Math.max(1, Math.round(w / mw)));
  const k = Math.min((w / n / mw) * 0.96, high / mh);
  for (let b = 0; b < deep; b++) for (let i = 0; i < n; i++) s.model(name, x + ((i + 0.5) / n - 0.5) * w, y, z + 0.05 - b * md * k * 1.06, Math.sin((x + i) * 37 + y * 11 + b) * 0.07, tint, k);
  return mh * k;
}
export const packs: Fill = (s, x, y, z, w, h, r) => {
  const [q, c] = [h * (0.45 + r() * 0.4), pick(r, BRIGHT)];
  s.afar(() => s.box(w * 0.86, q, 0.16, c, x, y + q / 2, z).box(w * 0.6, q * 0.3, 0.165, pick(r, BRIGHT), x, y + q * 0.55, z));
  const kind = r();
  if (kind < 0.4) { const name = one(r, 'carton', 8); const up = line(s, name, x, y, z, w, Math.min(0.2, h * 0.85), '', 2); if (up * 2 < h * 0.94) line(s, name, x, y + up, z - 0.02, w, up); }
  else if (kind < 0.8) line(s, one(r, 'pouch', 8), x, y, z, w, Math.min(0.25, h * 0.85), '', 2);
  else if (kind < 0.9) line(s, 'shampoo', x, y, z, w, Math.min(0.19, h * 0.8), pick(r, BRIGHT), 2);
  else line(s, one(r, 'tin', 4), x, y, z, w, Math.min(0.15, h * 0.8), '', 2);
};
const LIDS = ['#b3261e', '#b3261e', '#d9a92f', '#23508a', '#b3261e', '#2f7a43'] as const;
export const jars: Fill = (s, x, y, z, w, h, r, i) => {
  const q = h * 0.62;
  s.afar(() => s.rod(w * 0.36, q, pick(r, ['#c98a3a', '#e8e0c8', '#a8452e', '#e2b84a', '#5a3a22', '#7a8f3a']), x, y + q / 2, z, 8).rod(w * 0.31, 0.05, pick(r, ['#b3261e', '#23262a', '#d9a92f']), x, y + q + 0.025, z, 8));
  if (h > 0.4) s.fit(`bigjar${(i + Math.floor(r() * 3)) % 3}`, x, y, z, 0, 0.29, 0, i, pick(r, LIDS));
  else line(s, one(r, 'jar', 6), x, y, z, w, Math.min(0.24, h * 0.85), pick(r, LIDS), 1, 2);
};
export const tins: Fill = (s, x, y, z, w, h, r) => {
  const [q, c] = [h * 0.55, pick(r, BRIGHT)];
  s.afar(() => s.rod(w * 0.38, q, c, x, y + q / 2, z, 8).rod(w * 0.385, q * 0.35, '#f4ecd6', x, y + q / 2, z, 8));
  const name = r() < 0.75 ? one(r, 'tin', 4) : 'oil-litre';
  const up = line(s, name, x, y, z, w, Math.min(name === 'oil-litre' ? 0.24 : 0.15, h * 0.9), c, 2);
  if (up * 2 < h * 0.95) line(s, name, x, y + up, z, w, up);
};
export const bottles: Fill = (s, x, y, z, w, h, r) => {
  s.afar(() => { for (const e of [-0.22, 0.22]) { const [q, c] = [h * (0.5 + r() * 0.15), pick(r, ['#7a3a1e', '#3f7a45', '#d99a1e', '#c8d8dc', '#a8283a'])]; s.rod(w * 0.18, q, c, x + e * w, y + q / 2, z, 6).rod(w * 0.08, h * 0.12, '#f0ece2', x + e * w, y + q + h * 0.06, z, 6); } });
  line(s, pick(r, ['bottle0', 'bottle1', 'bottle2', 'shampoo', 'soda0', 'soda1', 'soda2', 'cleaner0', 'cleaner1', 'cleaner2', 'bottle0']), x, y, z, w, Math.min(0.29, h * 0.92), pick(r, ['#b3261e', '#f0ece2', '#2d6aa8', '#2f7a43']), 2);
};
export const folds: Fill = (s, x, y, z, w, h, r, i) => {
  for (let k = 0; k < i % 7; k++) r();
  const n = Math.max(2, Math.floor((h - 0.06) / 0.07));
  s.afar(() => { for (let k = 0; k < n; k++) s.box(w * 0.92, 0.058, 0.3, pick(r, CLOTHS), x, y + 0.03 + k * 0.066, z + (r() - 0.5) * 0.02); });
  const [name, tall] = r() < 0.5 ? ['sari', 0.044] : ['fold', 0.052];
  const m = Math.min(6, Math.floor((h * (0.6 + r() * 0.3)) / tall));
  for (let k = 0; k < m; k++) s.fit(name, x, y + k * tall, z + (r() - 0.5) * 0.02, w * 0.93, tall, 0.28, (r() - 0.5) * 0.06, pick(r, CLOTHS));
};
export const shoeBoxes: Fill = (s, x, y, z, w, h, r) => {
  const n = Math.max(1, Math.floor(h / 0.13));
  s.afar(() => { for (let k = 0; k < n; k++) s.box(w * 0.94, 0.112, 0.3, pick(r, ['#e8e2d2', '#c8362c', '#d8cdb0', '#2d4a78', '#e8e2d2']), x, y + 0.06 + k * 0.118, z).box(w * 0.3, 0.06, 0.305, '#f4f1ea', x - w * 0.2, y + 0.06 + k * 0.118, z); });
  for (let k = 0; k < n; k++) s.fit(one(r, 'shoebox', 2), x, y + k * 0.116, z, w * 0.95, 0.112, 0.3, (r() - 0.5) * 0.05);
};
export const books: Fill = (s, x, y, z, w, h, r, i) => {
  s.afar(() => { for (let k = 0; k < 6; k++) { const q = h * (0.6 + r() * 0.28); s.box(w * 0.14, q, 0.2, pick(r, BRIGHT), x + (k - 2.5) * w * 0.158, y + q / 2, z); } });
  s.fit(`books${(i * 3 + Math.floor(r() * 4)) % 4}`, x, y, z + 0.02, w * 0.98, Math.min(0.26, h * 0.88), 0.16);
};
const VESSELS = ['patilas', 'handi', 'glasses', 'katoris', 'bowls', 'dabba', 'cooker', 'lota', 'thalis', 'handi-brass', 'kadhai', 'lota-brass', 'patilas', 'jug'] as const;
export const pots: Fill = (s, x, y, z, w, h, r, i) => {
  const [c, R] = [pick(r, ['#c3c8cb', '#d2d6d8', '#c9973e', '#b8bec2']), w * 0.4];
  s.afar(() => { if (i % 3) for (let k = 0; k < 3; k++) s.rod(R * (1 - k * 0.12), h * 0.18, c, x, y + h * (0.1 + k * 0.19), z, 10, 1.12); else s.ball(R * 0.95, c, x, y + R * 0.75, z, 0.8).rod(R * 0.5, h * 0.12, c, x, y + R * 1.55, z, 10, 1.3); });
  const name = pick(r, VESSELS);
  line(s, name, x, y, z - 0.03, w, h * 0.9, '', 1, 3);
};
export const cartons: Fill = (s, x, y, z, w, h, r) => {
  const q = h * (0.55 + r() * 0.3);
  s.afar(() => s.box(w * 0.9, q, 0.3, pick(r, ['#c9a06a', '#b98f5a', '#e8e2d2', '#d9b27a']), x, y + q / 2, z).box(w * 0.5, q * 0.4, 0.305, pick(r, BRIGHT), x, y + q / 2, z));
  s.fit(one(r, 'box', 4), x, y, z, w * 0.92, q, 0.3, (r() - 0.5) * 0.06);
};
export const drugs: Fill = (s, x, y, z, w, h, r, i) => {
  s.afar(() => { for (let k = 0; k < 3; k++) { const q = h * (0.4 + r() * 0.42); s.box(w * 0.27, q, 0.14, pick(r, ['#f4f1ea', '#eef3f4', '#f4f1ea', '#d9e8e2']), x + (k - 1) * w * 0.3, y + q / 2, z).box(w * 0.27, q * 0.24, 0.144, pick(r, ['#2d6aa8', '#c8362c', '#3f8a52', '#d9652a', '#8c3f86']), x + (k - 1) * w * 0.3, y + q * 0.62, z); } });
  if (r() < 0.24) line(s, one(r, 'syrup', 2), x, y, z, w, Math.min(0.14, h * 0.85), '', 2);
  else s.fit(`pills${(i * 5 + Math.floor(r() * 6)) % 6}`, x, y, z + 0.02, w * 0.97, Math.min(0.2, h * 0.86), 0.15);
};
export const cans: Fill = (s, x, y, z, w, h, r) => {
  const [q, c] = [h * 0.62, pick(r, BRIGHT)];
  s.afar(() => s.rod(w * 0.4, q, c, x, y + q / 2, z, 10).rod(w * 0.41, 0.02, STEEL, x, y + q, z, 10).box(w * 0.5, q * 0.4, w * 0.78, '#f4ecd6', x, y + q / 2, z));
  line(s, 'paintcan', x, y, z - 0.02, w, h * 0.8, c);
};
export const sweetsTray: Fill = (s, x, y, z, w, h, r, i) => {
  const c = ['#e8821e', '#f3ead2', '#e2b84a', '#c98a3a', '#dfa0a8', '#9fb05a', '#e6e2d6'][i % 7];
  s.afar(() => { s.box(w * 0.92, 0.025, 0.36, STEEL, x, y + 0.015, z); for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) s.box(w * 0.24, 0.05 + (i % 3) * 0.018, 0.07, c, x + (a - 1) * w * 0.28, y + 0.055, z + (b - 1.5) * 0.085, r() * 0.2); });
  s.fit(`tray-${['laddu', 'barfi', 'peda', 'pista', 'gulab', 'khoya', 'kaju', 'jalebi', 'pink', 'rasgulla'][i % 10]}`, x, y + 0.004, z - 0.01, w * 0.95, 0, 0.36);
};
export const toys: Fill = (s, x, y, z, w, h, r, i) => {
  const c = pick(r, BRIGHT);
  s.afar(() => { if (i % 3 === 0) s.ball(w * 0.3, c, x, y + w * 0.3, z).ball(w * 0.19, c, x, y + w * 0.7, z); else if (i % 3 === 1) s.box(w * 0.7, h * 0.3, 0.16, c, x, y + h * 0.22, z).box(w * 0.4, h * 0.2, 0.14, pick(r, BRIGHT), x, y + h * 0.46, z); else s.rod(w * 0.3, h * 0.5, c, x, y + h * 0.25, z, 8, 0.6).ball(w * 0.16, '#f0d04a', x, y + h * 0.6, z); });
  const name = ['bear', 'parcel3', 'toycar', 'duck', 'bear', 'football', 'toycar'][(i * 3 + Math.floor(r() * 7)) % 7];
  line(s, name, x, y, z - 0.04, w * 0.96, h * 0.88, c, 1, name === 'parcel3' ? 3 : 2);
};
export const gear: Fill = (s, x, y, z, w, h, r, i) => {
  s.afar(() => { if (i % 2) s.box(w * 0.8, h * 0.45, 0.2, pick(r, ['#23262a', '#e8e2d2', '#a8283a']), x, y + h * 0.23, z).rod(h * 0.15, 0.21, '#5f666a', x - w * 0.15, y + h * 0.23, z, 8, 1, HALF); else s.rod(w * 0.3, h * 0.5, pick(r, BRIGHT), x, y + h * 0.25, z, 10, 0.7).rod(w * 0.1, h * 0.15, '#23262a', x, y + h * 0.57, z, 6); });
  line(s, ['radio', 'parcel2', 'kettle-electric', 'fan-table', 'parcel1', 'cassette', 'tv-small', 'thermos'][(i * 3 + Math.floor(r() * 8)) % 8], x, y, z - 0.02, w * 0.96, h * 0.9, pick(r, BRIGHT), 1, 3);
};
/** What a phone shop keeps: boxes of phones, earphones and bulbs, small radios. */
export const gadgets: Fill = (s, x, y, z, w, h, r, i) => {
  s.afar(() => s.box(w * 0.86, h * 0.55, 0.16, pick(r, ['#f2f2f2', '#23262a', '#2d6fd0', '#d9302a']), x, y + h * 0.28, z));
  line(s, ['parcel0', 'parcel1', 'parcel0', 'radio', 'parcel1', 'parcel2', 'parcel0', 'cassette'][(i * 3 + Math.floor(r() * 8)) % 8], x, y, z - 0.02, w * 0.94, h * 0.82, pick(r, BRIGHT), 2, 3);
};

const pale = (color: string): boolean => Number.parseInt(color.slice(1, 3), 16) > 200;
/** An open rack against the wall under the pen, middle at x = 0. Neighbouring cells hold the same goods, and spare cartons stand on top. */
export function rack(q: Shop, s: Stock, W: number, y0: number, y1: number, D: number, rows: number, color: string, fill: Fill, cell = 0.3, back = '', bare = false): void {
  if (W < 0.3) return;
  const n = Math.max(1, Math.round(W / cell));
  const [cw, ch] = [W / n, (y1 - y0) / rows];
  if (back) s.box(W, y1 - y0, 0.02, back, 0, (y0 + y1) / 2, 0.012);
  for (let k = 0; k <= rows; k++) s.box(W, 0.025, D, color, 0, y0 + k * ch, D / 2);
  const parts = pale(color) && rows > 2 ? Math.max(1, Math.round(n / 2)) : W > 3 ? 2 : 1;
  for (let k = 0; k <= parts; k++) s.box(k % parts ? 0.018 : 0.035, y1 - y0, D - (k % parts ? 0.01 : 0), color, (k / parts - 0.5) * (W - 0.03), (y0 + y1) / 2, D / 2);
  const seed = Math.floor(q.r() * 1e6);
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) if (q.r() > 0.04) fill(s, (i + 0.5) * cw - W / 2, y0 + k * ch + 0.013, D * 0.52, cw, ch, rng(seed + (i >> 1) * 7919 + k * 104729), i + k * 3);
  const room = q.h - y1 - 0.12;
  if (!bare && room > 0.2 && D >= 0.2 && W > 0.9 && fill !== sweetsTray) for (let x = -W / 2 + 0.24; x < W / 2 - 0.2; x += 0.46) {
    if (q.r() > 0.55) continue;
    const [name, high, turn] = [fill === gear || fill === toys ? one(q.r, 'box', 4) : 'box0', Math.min(room, 0.2 + q.r() * 0.12), (q.r() - 0.5) * 0.2];
    s.afar(() => s.box(0.4, high, D, '#b98f5c', x, y1 + 0.013 + high / 2, D / 2, turn)).fit(name, x, y1 + 0.013, D / 2, 0.4, high, D * 0.95, turn);
  }
}

export type Top = 'wood' | 'plank' | 'glass' | 'steel' | 'tile' | 'stone';
/** A glass-doored cooler, full of cold bottles or of the chemist's syrups. */
export function cooler(s: Stock, x: number, z: number, w = 0.6, tint = '#c8362c', from = 0, of: readonly string[] = ['soda0', 'soda1', 'soda2', 'bottle0']): void {
  s.afar(() => s.box(w, 1.72, 0.55, tint, x, 0.87, z).box(w - 0.1, 1.1, 0.02, '#9fc4d0', x, 0.9, z + 0.28)).fit('fridge', x, 0, z, w, 1.75, 0.6, 0, tint);
  for (let k = 0; k < 4; k++) {
    const name = of[(k + from) % of.length];
    const [mw, mh] = measures(name);
    const size = Math.min(1, 0.27 / mh);
    const n = Math.floor((w - 0.09) / (mw * size * 1.08));
    for (let i = 0; i < n * 2; i++) s.model(name, x + (((i % n) + 0.5) / n - 0.5) * (w - 0.09), 0.305 + k * 0.3, z + (i < n ? 0.14 : 0.02), 0, '', size);
  }
}
/** A counter with its middle under the pen; customers stand on the +z side. */
export function counter(q: Shop, s: Stock, W: number, D: number, H: number, kind: Top, color: string, inside: Fill = packs): void {
  if (kind === 'glass') {
    s.box(W, H * 0.4, D, color, 0, H * 0.2, 0).box(W, 0.012, D * 0.9, '#e9eef0', 0, H * 0.7, 0).box(W, H * 0.58, 0.02, color, 0, H * 0.7, -D / 2 + 0.02);
    s.afar(() => s.box(W, 0.03, D, '#cfe3e6', 0, H, 0));
    s.model('pane', 0, H - 0.006, 0, 0, '', [W, 0.008, D]).model('pane', 0, H * 0.4, D / 2 - 0.008, 0, '', [W - 0.03, H * 0.59, 0.005]);
    for (const [y, z] of [[H - 0.008, D / 2 - 0.012], [H * 0.41, D / 2 - 0.012], [H - 0.008, -D / 2 + 0.012]]) s.box(W, 0.022, 0.024, STEEL, 0, y, z);
    for (const e of [-1, 1]) s.box(0.022, 0.022, D, STEEL, e * (W / 2 - 0.011), H - 0.008, 0);
    const n = Math.max(2, Math.round(W / 1));
    for (let i = 0; i <= n; i++) s.box(0.022, H * 0.6, 0.022, STEEL, (i / n - 0.5) * (W - 0.03), H * 0.7, D / 2 - 0.013);
    const [c, seed] = [Math.max(2, Math.round(W / 0.26)), Math.floor(q.r() * 1e6)];
    for (const [k, y] of [H * 0.41, H * 0.71].entries()) for (let i = 0; i < c; i++) inside(s, ((i + 0.5) / c - 0.5) * (W - 0.08), y, 0.02, (W / c) * 0.95, H * 0.27, rng(seed + (i >> 1) * 7919 + k * 104729), i);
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
  s.afar(() => {
    s.box(0.42, 0.04, 0.42, color, x, 0.43, z, turn);
    for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const [a, b] = at(lx, lz); s.box(0.04, 0.43, 0.04, color, a, 0.215, b, turn); }
    const [a, b] = at(0, 0.2);
    s.box(0.42, 0.42, 0.035, color, a, 0.68, b, turn, 0.12);
  });
  const wooden = stuffOf(color) === STUFF.wood;
  s.model(wooden ? 'chair-wood' : 'chair-plastic', x, 0, z, turn + Math.PI, color, wooden ? 0.95 : 0.9);
}
export function stool(s: Stock, x: number, z: number, h = 0.45, color = '#8f6a42'): void {
  s.afar(() => { s.box(0.32, 0.04, 0.32, color, x, h - 0.02, z); for (const a of [-0.13, 0.13]) for (const b of [-0.13, 0.13]) s.box(0.035, h - 0.04, 0.035, color, x + a, (h - 0.04) / 2, z + b); });
  s.fit('stool', x, 0, z, 0.33, h, 0.33, x * 9, color);
}
export function bench(s: Stock, x: number, z: number, L: number, turn = 0, color = '#8f6a42'): void {
  const [sn, c] = [Math.sin(turn), Math.cos(turn)];
  s.afar(() => { s.box(L, 0.045, 0.3, color, x, 0.43, z, turn); for (const e of [-1, 1]) s.box(0.06, 0.41, 0.26, WOOD[2], x + (e * (L / 2 - 0.15)) * c, 0.205, z - (e * (L / 2 - 0.15)) * sn, turn); });
  const n = Math.max(1, Math.round(L / 1.4));
  for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * L; s.fit('bench', x + o * c, 0, z - o * sn, (L / n) * 0.99, 0.45, 0.33, turn); }
}
export function table(s: Stock, x: number, z: number, W: number, D: number, color: string, H = 0.74): void {
  s.afar(() => {
    s.box(W, 0.035, D, color, x, H, z).box(W - 0.1, 0.05, D - 0.1, '#5f666a', x, H - 0.045, z);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.rod(0.02, H, '#8d9296', x + a * (W / 2 - 0.06), H / 2, z + b * (D / 2 - 0.06), 8);
  });
  s.fit('table-plate', x, 0, z, W, H + 0.02, D, 0, color);
}
/** An open sack with its mouth rolled back, showing what is inside. */
export function sack(s: Stock, x: number, z: number, R: number, H: number, inside: string, cloth = '#c9b48a'): void {
  s.afar(() => s.rod(R, H, cloth, x, H / 2, z, 10, 0.92).rod(R * 1.08, 0.06, '#e0d0a8', x, H, z, 10).rod(R * 0.92, 0.05, inside, x, H + 0.02, z, 10, 0.6));
  s.fit('sack-open', x, 0, z, R * 2.25, H + 0.03, R * 2.25, x * 7 + z).fit('grain', x, H * 0.83, z, R * 1.66, 0.09, R * 1.66, x * 5, inside);
}
/** Vegetables or fruit that have about this colour. */
function heapOf(color: string): string {
  const { h, s, l } = new Color(color).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
  return s < 0.2 ? 'heap-potato' : h > 0.8 && h < 0.96 ? 'heap-onion' : h < 0.035 || h > 0.95 ? (l < 0.42 ? 'heap-apple' : 'heap-tomato') : h < 0.095 && s > 0.55 ? 'heap-orange' : h < 0.17 ? 'heap-potato' : 'heap-guava';
}
export function basket(s: Stock, x: number, z: number, R: number, goods: string, r: R, n = 7, y = 0): void {
  s.afar(() => { s.rod(R * 0.75, 0.16, '#a5814e', x, y + 0.08, z, 10, 1.35); for (let i = 0; i < n; i++) { const [a, q] = [(i / n) * 6.28 * 2.4, i < n * 0.65 ? R * 0.62 : R * 0.25]; s.ball(R * 0.3, goods, x + Math.cos(a) * q, y + (i < n * 0.65 ? 0.19 : 0.28), z + Math.sin(a) * q); } });
  s.fit('basket', x, y, z, R * 2.1, 0, 0, r() * 6).fit(heapOf(goods), x, y + R * 0.13, z, R * 1.62, 0, 0, r() * 6);
}
/** Balance scales on a stand. */
export function scales(s: Stock, x: number, y: number, z: number): void {
  s.afar(() => { s.box(0.2, 0.03, 0.12, '#3a3a3c', x, y + 0.015, z).rod(0.012, 0.36, STEEL, x, y + 0.2, z, 6).box(0.46, 0.018, 0.018, '#c9973e', x, y + 0.38, z); for (const e of [-1, 1]) s.rod(0.004, 0.2, '#8d9296', x + e * 0.21, y + 0.27, z, 4).rod(0.085, 0.02, '#c9973e', x + e * 0.21, y + 0.16, z, 10, 1.2); });
  s.model('scales-blue', x, y, z, 0, '', 0.8);
}
/** An electronic scale with a lit figure. */
export function digital(q: Shop, x: number, y: number, z: number): void {
  q.s.afar(() => q.s.box(0.3, 0.09, 0.3, '#d8d4c8', x, y + 0.045, z).box(0.28, 0.015, 0.26, STEEL, x, y + 0.1, z)).model('digital', x, y - 0.01, z).box(0.03, 0.2, 0.03, '#d8d4c8', x, y + 0.14, z - 0.16).box(0.16, 0.09, 0.04, '#23262a', x, y + 0.28, z - 0.16);
  q.f.glow.box(0.12, 0.05, 0.01, '#ff5a3a', x, y + 0.28, z - 0.135);
}
export function calendar(s: Stock, x: number, y: number, z: number, r: R): void {
  s.afar(() => { s.box(0.32, 0.42, 0.01, '#f4f1ea', x, y, z).box(0.3, 0.2, 0.014, pick(r, BRIGHT), x, y + 0.1, z).box(0.24, 0.13, 0.016, pick(r, ['#9fc4d8', '#f0d9a0', '#a8c48a']), x, y + 0.1, z); });
  s.model(one(r, 'calendar', 4), x, y + 0.24, z - 0.006);
}
export function wallClock(q: Shop, s: Stock, x: number, y: number, z: number, color: string): void {
  s.afar(() => { s.rod(0.15, 0.035, color, x, y, z, 16, 1, HALF).rod(0.125, 0.04, '#f8f5ea', x, y, z, 16, 1, HALF); }).model(stuffOf(color) === STUFF.brass ? 'clock1' : 'clock0', x, y, z - 0.012, 0, color);
  const at = s.where(x, y, z + 0.022);
  q.f.hands(at.x, at.y, at.z, at.turn, 0.1);
}
/** Switches, a meter and its wires. */
export function switches(s: Stock, x: number, y: number, z: number): void {
  s.afar(() => s.box(0.3, 0.22, 0.04, '#efeadd', x, y, z).box(0.018, 1, 0.015, '#d8d2c0', x + 0.05, y + 0.6, z)).model('switchboard', x, y, z - 0.018, 0, '#b3261e');
}
export function register(s: Stock, x: number, y: number, z: number, turn = 0.2): void {
  s.afar(() => s.box(0.24, 0.03, 0.34, '#a8283a', x, y + 0.015, z, turn).box(0.225, 0.012, 0.32, '#f6f0df', x, y + 0.034, z, turn)).model('ledger', x, y, z, turn + Math.PI, '', 0.85).model('calculator', x + 0.3, y, z + 0.03, turn + 3.4);
}
/** Things on strings along a line from x0 to x1 at height y. */
export function strings(q: Shop, s: Stock, x0: number, x1: number, y: number, z: number, step: number, draw: (x: number, y: number, i: number) => void): void {
  s.box(x1 - x0, 0.02, 0.02, '#5f666a', (x0 + x1) / 2, y, z);
  const n = Math.max(1, Math.floor((x1 - x0) / step));
  for (let i = 0; i < n; i++) draw(x0 + ((i + 0.5) / n) * (x1 - x0), y - 0.02, i);
}
/** Strips of small packets, as they hang like a curtain in every kirana: next to each other always the same kind. */
export const strip = (q: Shop, s: Stock, z: number, len = 0.55) => (x: number, y: number): void => {
  const [c, e] = [pick(q.r, BRIGHT), pick(q.r, BRIGHT)];
  const n = Math.round(len / 0.13);
  s.afar(() => { for (let k = 0; k < n; k++) s.box(0.12, 0.115, 0.025, k % 2 ? c : e, x, y - 0.07 - k * 0.125, z, (q.r() - 0.5) * 0.5); });
  const [name, k] = [one(q.r, 'strip', 10), Math.min(1, 0.45 + len * 0.75)];
  for (const o of [-0.052, 0.052]) s.model(name, x + o * k, y, z + (q.r() - 0.5) * 0.05, (q.r() - 0.5) * 0.5, '', k * (0.94 + q.r() * 0.1));
};
export const hangCloth = (q: Shop, s: Stock, z: number, L = 0.8, W = 0.34) => (x: number, y: number): void => {
  const c = pick(q.r, CLOTHS);
  s.afar(() => s.box(W, L, 0.03, c, x, y - L / 2, z).box(W * 1.02, 0.05, 0.034, pick(q.r, ['#e8c65a', '#f0ece2', '#d9b04a']), x, y - L + 0.05, z)).model('sari-hung', x, y + 0.02, z, (q.r() - 0.5) * 0.16, c, [W / 0.37, L / 1.02, 1]);
};
export const hangShirt = (q: Shop, s: Stock, z: number) => (x: number, y: number): void => {
  const c = pick(q.r, CLOTHS);
  s.afar(() => s.box(0.4, 0.55, 0.08, c, x, y - 0.38, z).box(0.13, 0.32, 0.075, c, x - 0.25, y - 0.27, z, 0, 0, -0.35).box(0.13, 0.32, 0.075, c, x + 0.25, y - 0.27, z, 0, 0, 0.35).box(0.012, 0.48, 0.09, '#f0ece2', x, y - 0.38, z).rod(0.006, 0.12, STEEL, x, y - 0.05, z, 4));
  s.model(pick(q.r, ['shirt-hung', 'shirt-hung', 'kurta-hung', 'sweater-hung', 'frock-hung']), x, y, z, (q.r() - 0.5) * 0.5, c, 0.88);
};
export function mannequin(s: Stock, x: number, z: number, turn: number, top: string, low: string, long = false): void {
  s.afar(() => {
    s.rod(0.16, 0.03, '#5f666a', x, 0.015, z, 12).rod(0.02, 0.75, STEEL, x, 0.4, z, 6);
    if (long) s.rod(0.2, 0.75, low, x, 0.45, z, 10, 0.72); else for (const e of [-0.07, 0.07]) s.box(0.12, 0.66, 0.13, low, x + e * Math.cos(turn), 0.5, z - e * Math.sin(turn), turn);
    s.box(0.36, 0.52, 0.2, top, x, 1.08, z, turn).ball(0.1, '#e8d2b8', x, 1.5, z, 1.25).rod(0.05, 0.1, '#e8d2b8', x, 1.37, z, 8);
  });
  s.model(long ? (top === low ? 'dummy-sari' : 'dummy-kurta') : 'dummy-shirt', x, 0, z, turn, top);
}
/** A motorcycle tyre lying or standing. */
export function tyre(s: Stock, x: number, y: number, z: number, R: number, flat: boolean, ry = 0): void {
  s.afar(() => s.rod(R, 0.12, '#1d1d1f', x, y, z, 14, 1, flat ? 0 : HALF, 0, ry).rod(R * 0.62, 0.125, '#6a6a6a', x, y, z, 12, 1, flat ? 0 : HALF, 0, ry).rod(R * 0.5, 0.13, '#2c2c2e', x, y, z, 12, 1, flat ? 0 : HALF, 0, ry));
  const k = R / 0.305;
  if (flat) s.model('tyre-bike', x - Math.sin(ry) * R, y, z - Math.cos(ry) * R, ry, '', k, HALF);
  else s.model('tyre-bike', x, y - R, z, ry, '', k);
}
/** Equal things one on another, every one turned a little; gap is the height that each adds. */
export function tower(s: Stock, name: string, x: number, y: number, z: number, n: number, gap: number, tint: (i: number) => string = () => '', size: number | [number, number, number] = 1): void {
  for (let i = 0; i < n; i++) s.model(name, x, y + i * gap, z, i * 1.7 + x, tint(i), size);
}
/** Photographs in frames, side by side in rows, about the middle x, y. */
export function photos(s: Stock, kind: 'view' | 'portrait' | 'poster', x: number, y: number, z: number, cols: number, rows: number, from = 0): void {
  const [dx, dy] = kind === 'view' ? [0.68, 0.48] : kind === 'portrait' ? [0.36, 0.44] : [0.46, 0.56];
  for (let k = 0; k < cols * rows; k++) s.model(`${kind}${(from + k * 3) % 8}`, x + ((k % cols) - (cols - 1) / 2) * dx, y - (Math.floor(k / cols) - (rows - 1) / 2) * dy, z);
}
/** A mirror without a frame of its own size. */
export const looking = (s: Stock, x: number, y: number, z: number, W: number, H: number, ry = 0, rx = 0): void => { s.afar(() => s.box(W, H, 0.02, '#d3e4ec', x, y, z, ry, rx)).model('mirror', x, y, z, ry, '', [W / 0.67, H / 0.96, 1], rx); };
/** Garlands of marigolds in bows along a line. */
export function garland(s: Stock, x0: number, x1: number, y: number, z: number, dip = 0.16): void {
  const n = Math.max(1, Math.round((x1 - x0) / 0.8));
  const L = (x1 - x0) / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const at = (t: number): [number, number] => [x0 + (i + t) * L, y - Math.sin(Math.PI * t) * dip];
    const [[ax, ay], [bx, by]] = [at(k / 4), at((k + 1) / 4)];
    const long = Math.hypot(bx - ax, by - ay);
    s.model('garland', ax, ay, z, 0, '', [0.9, (long / 1.07) * 1.05, 0.9], 0, Math.atan2(bx - ax, ay - by));
  }
}
/** A thing laid down on its back, its top pointing along turn; y is where it rests. */
export function laid(s: Stock, name: string, x: number, y: number, z: number, turn = 0, tint = '', size: number | [number, number, number] = 1): void {
  const [, h, d] = measures(name);
  const [, b, c] = typeof size === 'number' ? [size, size, size] : size;
  s.model(name, x - (Math.sin(turn) * h * b) / 2, y + (d * c) / 2, z - (Math.cos(turn) * h * b) / 2, turn, tint, size, HALF);
}
const TOOLS = ['wrench', 'hammer', 'pliers', 'screwdriver', 'pipe-wrench', 'hammer-claw', 'wrench', 'pliers', 'saw', 'screwdriver', 'drill', 'pipe-wrench'] as const;
/** Real tools on a wall, in rows about the middle x, y. */
export function tools(s: Stock, x: number, y: number, z: number, L: number, rows = 1): void {
  for (let k = 0; k < rows; k++) {
    let at = -L / 2;
    for (let i = k * 5; ; i++) {
      const name = TOOLS[i % TOOLS.length];
      const [w, h] = measures(name);
      if (at + w > L / 2 + 0.01) break;
      s.model(name, x + at + w / 2, y + (rows / 2 - k - 0.5) * 0.44 + 0.17 - h, z + 0.015);
      at += w + 0.05;
    }
  }
}
