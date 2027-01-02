import type { Frame, Piece, Side, Space } from '../indoors/space';
import { chair, stool, table } from '../shops/parts';
import { big, HALF, shelf } from '../shops/more/dress-hand';
import { BRIGHT, CLOTHS, pick, STEEL, Stock, WOOD, type R } from '../shops/stock';
import { measures } from '../street/props';

/** A place to sit for a visitor: x, z, the way they look and the height. */
export interface Seat { x: number; z: number; turn: number; y: number; spot: [number, number] }
/** A home while it is being furnished. */
export interface Home {
  q: Space; s: Stock; r: R;
  /** Kitchen hearths, where tea is made. */
  stoves: [number, number][];
  seats: Seat[];
}
type Draw = (s: Stock, t: Frame) => void;
type Extra = Pick<Piece, 'tall' | 'solids' | 'spot'>;
const TURN: Record<Side, number> = { back: 0, left: HALF, right: -HALF, front: Math.PI };
const PAINTS = ['#4f7a86', '#6a7a5a', '#8a5a4a', '#7d8488', '#9a8a5a', '#5a6a8a'] as const;

const piece = (h: Home, w: number, d: number, draw: Draw, o: Extra = {}): Piece => ({ w, d, ...o, draw: (t) => { h.s.at(t.x, t.z, t.turn); draw(h.s, t); } });
const sitHere = (h: Home, t: Frame, x: number, z: number, y: number): void => { const [a, b] = t.at(x, z); h.seats.push({ x: a, z: b, turn: t.turn + Math.PI, y, spot: t.spot }); };
/** Things of different width side by side on a board. */
function line(s: Stock, r: R, names: readonly string[], W: number, y: number, z: number, k = 1): void {
  const wide = names.map((n) => measures(n)[0] * k);
  const gap = Math.max(0.01, (W - wide.reduce((a, b) => a + b, 0)) / names.length);
  let x = -W / 2 + gap / 2;
  names.forEach((n, i) => { if (x + wide[i] < W / 2 + 0.03) s.model(n, x + wide[i] / 2, y, z, (r() - 0.5) * 0.2, '', k); x += wide[i] + gap; });
}
const some = (r: R, n: number, all: readonly string[]): string[] => Array.from({ length: n }, () => pick(r, all));

export const sofa = (h: Home): Piece => { const c = pick(h.r, ['#7a3b34', '#3f5f7a', '#6a6a4a', '#8a6a4a', '#54466a', '#3f6b5f']); return piece(h, 1.66, 0.74, (s, t) => { big(s, 'sofa', c, 0, 0, 0.35, 0, c); sitHere(h, t, 0.36, 0.42, 0.42); }, { spot: [0, 1.16] }); };
export const chairs = (h: Home): Piece => { const c = pick(h.r, ['#a8283a', '#2d6aa8', '#8a5a34', '#3f7a52', '#d8d2c4']); return piece(h, 1.42, 0.7, (s, t) => { for (const e of [-1, 1]) big(s, 'chair-plastic', c, e * 0.36, 0, 0.36, e * -0.12, c); sitHere(h, t, 0.36, 0.42, 0.42); }, { spot: [0, 1.12] }); };
export const lounge = (h: Home): Piece => piece(h, 0.92, 1.02, (s, t) => { big(s, 'chair-lounge', '#7a5233', 0, 0, 0.5); sitHere(h, t, 0, 0.5, 0.4); }, { spot: [0, 1.44] });
export const charpai = (h: Home): Piece => piece(h, 1.94, 0.98, (s, t) => {
  big(s, 'charpai', '#a98a5a', 0, 0, 0.5, HALF);
  s.fit('fold', 0.62, 0.46, 0.5, 0.42, 0.1, 0.5, 0.1, pick(h.r, CLOTHS)).fit('fold', 0.62, 0.56, 0.5, 0.4, 0.09, 0.46, -0.1, pick(h.r, CLOTHS));
  sitHere(h, t, -0.2, 0.6, 0.46);
}, { spot: [-0.2, 1.4] });
/** A wide bed with a made-up mattress and two pillows; along the wall or with its head to it. */
export function bed(h: Home, along = true): Piece {
  const { r } = h;
  const [sheet, quilt] = [pick(r, ['#d8cfb8', '#c9d4da', '#e0c9c4', '#cbd6c0']), pick(r, CLOTHS)];
  const draw: Draw = (s) => {
    const p = s.where(0, 0, 0);
    if (along) s.at(s.where(-1.04, 0, 0.83).x, s.where(-1.04, 0, 0.83).z, p.turn + HALF);
    big(s, 'bed', '#7a5233', 0, 0, 1.04).fit('mattress', 0, 0.4, 1.02, 1.46, 0.14, 1.9, 0, sheet).fit('mattress', 0, 0.455, 1.42, 1.5, 0.12, 1.02, 0, quilt);
    for (const e of [-1, 1]) s.fit('mattress', e * 0.34, 0.53, 0.32, 0.56, 0.12, 0.34, e * 0.06, sheet);
  };
  return along ? piece(h, 2.12, 1.66, draw, { tall: 1.1 }) : piece(h, 1.66, 2.1, draw, { tall: 1.1 });
}
export const cot = (h: Home): Piece => piece(h, 1.94, 0.84, (s) => { big(s, 'cot', '#8a7a5a', 0, 0, 0.42, HALF); s.fit('fold', -0.66, 0.37, 0.42, 0.4, 0.12, 0.5, 0, pick(h.r, CLOTHS)); });
export const mattress = (h: Home): Piece => piece(h, 1.96, 0.96, (s) => { const c = pick(h.r, CLOTHS); big(s, 'mattress', c, 0, 0, 0.48, HALF, c); s.model('cushions', 0.62, 0.12, 0.42, 0.2, '', 0.7); });
export const almirah = (h: Home, glass = h.r() < 0.4): Piece => { const c = pick(h.r, PAINTS); return piece(h, 1, 0.58, (s) => { big(s, glass ? 'almirah-mirror' : 'almirah', c, 0, 0, 0.29, 0, c); if (h.q.h > 2.5) s.model('suitcase', 0.06, 1.9, 0.26, 0.1, pick(h.r, CLOTHS), 0.95); }, { tall: 2.35 }); };
export const cupboard = (h: Home): Piece => piece(h, 1.12, 0.64, (s) => { big(s, 'cupboard', '#7a5233', 0, 0, 0.32); }, { tall: 2 });
export const tv = (h: Home): Piece => piece(h, 1.04, 0.56, (s) => {
  big(s, 'cabinet-old', '#6d4a30', 0, 0, 0.27);
  const old = h.r() < 0.35;
  big(s, old ? 'tv-old' : 'tv-flat', '#1b1c1f', old ? -0.1 : 0, 0.95, 0.26);
  if (old) s.model(pick(h.r, ['vase0', 'vase1', 'plant']), 0.34, 0.95, 0.24, 0, '', 0.8);
}, { tall: 1.7, spot: [0, 1.1] });
/** A brick or stone worktop with a gas ring, its cylinder and shelves of vessels. */
export const kitchen = (h: Home): Piece => piece(h, 2.3, 0.78, (s, t) => {
  const { r } = h;
  big(s, 'counter-brick', '#a8998a', 0.3, 0, 0.38);
  s.box(1.64, 0.03, 0.74, pick(r, ['#3a3d42', '#5a4f48', '#6b7a70']), 0.3, 0.862, 0.38);
  big(s, 'stove-gas', STEEL, 0.1, 0.878, 0.4);
  s.model('patilas', -0.06, 1.01, 0.4, 0, '', 0.9).model(pick(r, ['kadhai', 'cooker', 'handi']), 0.27, 1.01, 0.4, 0.4, '', 0.72);
  s.model('jug', 0.64, 0.878, 0.28, 0.4, pick(r, BRIGHT)).model('glasses', 0.86, 0.878, 0.3).model('basket', 0.84, 0.878, 0.56, 0.3, '', 0.55).model(pick(r, ['potato0', 'onion', 'tomato']), 0.8, 0.915, 0.54, 1).model(pick(r, ['aubergine', 'onion', 'tomato']), 0.89, 0.915, 0.58, 2);
  big(s, 'cylinder', '#b3261e', -0.84, 0, 0.36, HALF);
  for (const [y, set] of [[1.42, ['dabba', 'jar0', 'jar3', 'dabba', 'jar1', 'jar4', 'dabba', 'jar2']], [1.78, ['thalis', 'bowls', 'katoris', 'glasses', 'handi', 'patilas']]] as const) line(s, r, set.slice(Math.floor(r() * 2)), 1.7, shelf(s, 1.76, y, 0.24), 0.13, 0.9);
  h.stoves.push(t.at(0.1, 1.12));
}, { tall: 2.15, spot: [0.1, 1.16] });
/** Clay hearth on the floor, the way it is in a hut. */
export const hearth = (h: Home): Piece => piece(h, 1.6, 0.86, (s, t) => {
  const { r } = h;
  s.box(1.5, 0.05, 0.78, '#8f7355', 0, 0.02, 0.42);
  big(s, 'chulha', '#a4714a', -0.12, 0.045, 0.4).model('handi', -0.12, 0.31, 0.4, 0, '#3a3330', 1.15);
  for (let i = 0; i < 6; i++) s.rod(0.016 + r() * 0.012, 0.44 + r() * 0.1, pick(r, WOOD), 0.44 + (i % 3) * 0.06, 0.075 + Math.floor(i / 3) * 0.04, 0.36, 7, 0.9, HALF, 0, (r() - 0.5) * 0.3);
  for (let i = 0; i < 3; i++) s.rod(0.014, 0.4, WOOD[2], -0.16 + i * 0.045, 0.1, 0.66, 7, 0.8, HALF, 0, (i - 1) * 0.16);
  s.model('patilas', -0.6, 0.045, 0.3).model('lota', -0.42, 0.045, 0.66).model('thalis', -0.64, 0.045, 0.62, 0.3, '', 0.8);
  const [fx, fz] = t.at(-0.12, 0.5);
  h.q.f.glow.ball(0.05, '#ff8a3a', fx, 0.12, fz, [1.3, 0.5, 1]);
  h.stoves.push(t.at(-0.12, 1.2));
}, { spot: [-0.12, 1.24] });
export const water = (h: Home): Piece => piece(h, 0.92, 0.48, (s) => { stool(s, -0.22, 0.24, 0.42); s.model('matka', -0.22, 0.42, 0.24).model('tumbler', -0.2, 0.805, 0.24).model('bucket', 0.24, 0, 0.26, 0, pick(h.r, BRIGHT)); }, { tall: 0.9 });
/** Compact floor piece for tight corners when larger furniture cannot fit. */
export const corner = (h: Home, k: number): Piece => piece(h, 0.36, 0.36, (s) => {
  if (k % 2 === 0) { stool(s, 0, 0.18, 0.42); s.model('matka', 0, 0.42, 0.18); }
  else s.model('bucket', 0, 0, 0.18, h.r() * 6, pick(h.r, BRIGHT));
}, { tall: 0.85 });
export const fridge = (h: Home): Piece => piece(h, 0.68, 0.7, (s) => { const c = pick(h.r, ['#a3262c', '#8f9aa2', '#33506b', '#e8e6df']); big(s, 'fridge-home', c, 0, 0, 0.35, 0, c); s.model(pick(h.r, ['vase1', 'basket', 'plant', 'vase2']), 0, 1.6, 0.34, 0, '', 0.55); }, { tall: 1.9 });
export const washer = (h: Home): Piece => piece(h, 0.68, 0.64, (s) => { big(s, h.r() < 0.5 ? 'washer-top' : 'washer-front', '#dfe3e6', 0, 0, 0.32); }, { tall: 1 });
export const air = (h: Home): Piece => piece(h, 0.68, 0.6, (s) => { const c = pick(h.r, ['#8fa8b4', '#b8bcb0', '#e8e2d2']); big(s, 'cooler', c, 0, 0, 0.3, 0, c); }, { tall: 1.05 });
export const power = (h: Home): Piece => piece(h, 0.62, 0.36, (s) => { big(s, 'inverter', '#2c2e32', 0, 0, 0.18); });
/** Table with chairs at both ends and plates on it. */
export const meal = (h: Home): Piece => { const c = pick(h.r, ['#7a5233', '#a8283a', '#2d6aa8', '#d8d2c4']); return piece(h, 2.16, 0.82, (s, t) => {
  table(s, 0, 0.42, 1.08, 0.7, WOOD[0]);
  for (const e of [-1, 1]) chair(s, e * 0.82, 0.42, e * HALF, c);
  for (const e of [-1, 1]) s.model('thalis', e * 0.32, 0.765, 0.42, e, '', 0.72);
  s.model('jug', 0, 0.765, 0.28, 0.3, pick(h.r, BRIGHT)).model('glasses', 0.04, 0.765, 0.54, 0, '', 0.8);
  const [x, z] = t.at(0.84, 0.42);
  h.seats.push({ x, z, turn: t.turn + HALF, y: 0.42, spot: t.spot });
}, { spot: [0.3, 1.24] }); };
export const study = (h: Home): Piece => piece(h, 1.3, 1.24, (s) => {
  const { r } = h;
  table(s, 0, 0.36, 1.2, 0.62, WOOD[1]);
  s.model(`bookpile${Math.floor(r() * 4)}`, -0.44, 0.765, 0.28, 0.2).model(`books${Math.floor(r() * 4)}`, -0.16, 0.765, 0.17).model('lamp-modern', 0.48, 0.69, 0.2, -0.4, pick(r, BRIGHT)).model(r() < 0.6 ? 'laptop' : 'globe', 0.18, 0.765, 0.34, 0.1);
  s.box(0.2, 0.004, 0.27, '#f6f2e6', -0.2, 0.768, 0.48, 0.12);
  chair(s, 0, 0.94, 0, '#7a5233');
  line(s, r, some(r, 5, ['books0', 'books1', 'books2', 'books3', 'trophy', 'clock-mantel']), 1.1, shelf(s, 1.16, 1.5, 0.2), 0.11, 0.85);
}, { tall: 1.8 });
export const sewing = (h: Home): Piece => piece(h, 1.06, 1.02, (s) => { big(s, 'sewing', '#6d4a30', 0, 0, 0.25); stool(s, 0, 0.8, 0.44); s.fit('fold', 0.36, 0.8, 0.3, 0.26, 0.08, 0.24, 0.2, pick(h.r, CLOTHS)); }, { tall: 1.1 });
/** The corner where a lamp is lit for the gods. */
export const shrine = (h: Home): Piece => piece(h, 1, 0.5, (s, t) => {
  const { r } = h;
  s.of('cloth').box(0.94, 0.4, 0.44, pick(r, ['#a3262c', '#c8641e', '#8c2f4a']), 0, 0.2, 0.24).box(0.96, 0.02, 0.46, '#e0b23c', 0, 0.41, 0.24).of();
  for (const [x, k] of [[-0.27, 1.05], [0.05, 1.5], [0.33, 1]]) s.model(`portrait${Math.floor(r() * 8)}`, x, 0.42 + 0.17 * k, 0.1, 0, '', k, 0.08);
  s.model('garland', 0.05, 0.98, 0.14, 0, '', [1, 0.3, 1]).model('brasspot', -0.32, 0.42, 0.32, 0, '', 0.7).model('diya-lamp', 0.28, 0.42, 0.34, 0, '', 0.75).model('candles', 0, 0.42, 0.36, 0, '', 0.5);
  const [x, z] = t.at(0.28, 0.4);
  h.q.f.glow.ball(0.012, '#ffc060', x, 0.74, z, [1, 1.8, 1]);
}, { tall: 1.1 });
export const kitchenette = (h: Home): Piece => piece(h, 1.2, 0.62, (s, t) => { table(s, 0, 0.3, 1.1, 0.54, '#7d8488'); big(s, 'stove', STEEL, -0.2, 0.765, 0.3); s.model('saucepan', -0.2, 0.925, 0.3).model('dabba', 0.24, 0.765, 0.24).model('glasses', 0.4, 0.765, 0.4, 0, '', 0.8); line(s, h.r, ['jar0', 'dabba', 'jar2', 'katoris', 'jar4'], 1, shelf(s, 1.06, 1.42, 0.2), 0.11, 0.85); h.stoves.push(t.at(-0.1, 1)); }, { tall: 1.7, spot: [-0.1, 1.04] });
export const trunks = (h: Home): Piece => piece(h, 0.98, 0.56, (s) => { const { r } = h; big(s, 'trunk', '#4a6a7a', 0, 0, 0.27, 0, pick(r, PAINTS)); s.model('trunk', 0.02, 0.41, 0.26, 0.05, pick(r, ['#8a5a3a', '#4a5a78', '#2f6b52', '#7a2f3a']), 0.84); for (let k = 0; k < 3; k++) s.fit('fold', 0.02, 0.76 + k * 0.06, 0.25, 0.54, 0.06, 0.34, k * 0.05, pick(r, CLOTHS)); }, { tall: 1 });
export const sacks = (h: Home): Piece => piece(h, 1.2, 0.6, (s) => { for (const e of [-1, 1]) big(s, 'sack-full', '#b8a47a', e * 0.3, 0, 0.3, e); s.model('sack-full', 0.02, 0.5, 0.27, 2, '', 0.86); }, { tall: 1.1 });
export const drum = (h: Home): Piece => piece(h, 1.02, 0.5, (s) => { big(s, 'drum', pick(h.r, ['#2d6aa8', '#7d8488']), -0.25, 0, 0.25); s.model('basket', -0.25, 0.63, 0.25, 0.3, '', 0.8).model('jerrycan', 0.24, 0, 0.24, 0.2, pick(h.r, BRIGHT)); }, { tall: 0.9 });
export const cycle = (h: Home): Piece => piece(h, 1.86, 0.62, (s) => { big(s, 'bicycle', '#23262a', 0, 0, 0.3, HALF, pick(h.r, ['#1f3f6f', '#7a1f1f', '#1f4a34', '#23262a']), 0.98); }, { tall: 1.05 });
export const toys = (h: Home): Piece => piece(h, 1.6, 0.9, (s) => { const { r } = h; const a = r() < 0.5; big(s, a ? 'rocker' : 'tricycle', a ? '#a8683a' : '#c8362c', -0.32, 0, 0.46, a ? 0.2 : 0.5, a ? '' : pick(r, BRIGHT)); s.model('bear', 0.36, 0, 0.24, -0.3).model('football', 0.56, 0, 0.6, 1).model('toycar', 0.16, 0, 0.66, 0.7, pick(r, BRIGHT)); });
export const music = (h: Home): Piece => piece(h, 1.6, 0.9, (s) => { const { r } = h; s.of('cloth').box(1.56, 0.014, 0.86, pick(r, CLOTHS), 0, 0.007, 0.45).of(); big(s, 'harmonium', '#7a4a2c', -0.36, 0.014, 0.4, 0.15); s.model('tabla', 0.4, 0.014, 0.44, -0.2); });
export const craft = (h: Home): Piece => piece(h, 1.12, 1.1, (s) => { big(s, 'charkha', '#8f6a42', 0, 0, 0.56); }, { tall: 1 });
export const baskets = (h: Home): Piece => piece(h, 1.3, 0.66, (s) => { for (let k = 0; k < 5; k++) s.model('basket', -0.32, 0.02 + k * 0.05, 0.32, k, '', 1); s.model('wicker', 0.34, 0, 0.32, 0.2, '', 0.92).model('wicker', 0.34, 0.12, 0.32, 0.1, '', 0.86).model('broom', 0.6, 0, 0.12, 0.3, '', 0.7); }, { tall: 0.9 });
export const plant = (h: Home): Piece => piece(h, 0.54, 0.52, (s) => { const n = pick(h.r, ['plant-tall', 'plant-bushy']); big(s, n, '#4f7a4a', 0, 0, 0.26, h.r() * 6); }, { tall: 1.05 });
/** Bricks, sand and a ladder in a house that grows room by room. */
export const works = (h: Home): Piece => piece(h, 1.7, 0.84, (s) => {
  const [L, H, D] = measures('brick');
  const cols = Math.floor(0.8 / (L * 1.03));
  s.afar(() => s.box(0.8, H * 7, 0.5, '#a3502f', -0.42, H * 3.5, 0.3));
  for (let j = 0; j < 7; j++) for (let i = 0; i < cols; i++) for (let n = 0; n < Math.floor(0.5 / (D * 1.03)); n++) if (j < 5 || h.r() < 0.7) s.model('brick', -0.42 + (i - (cols - 1) / 2) * L * 1.03, j * H, 0.1 + D / 2 + n * D * 1.03, (h.r() - 0.5) * 0.06);
  big(s, 'sack-full', '#a8a49a', 0.36, 0, 0.3, 0.3, '#a8a49a', [1.1, 0.6, 0.9]).fit('grain', 0.6, 0, 0.5, 0.7, 0.2, 0.6, 1, '#c2ad84');
}, { tall: 0.8 });
export const ladder = (h: Home): Piece => piece(h, 1.3, 0.7, (s) => { big(s, 'ladder-wood', '#a07c50', 0, 0, 0.35); }, { tall: 1.75 });
export const tools = (h: Home): Piece => piece(h, 1.2, 0.5, (s) => { const { r } = h; for (const [x, l, c] of [[-0.4, 1.5, WOOD[1]], [-0.2, 1.35, WOOD[3]], [0.02, 1.62, WOOD[0]]] as const) { s.rod(0.018, l, c, x, l / 2, 0.16, 8, 0.9, -0.12); s.of('steel').box(0.2, 0.05, 0.14, '#4a4d50', x, 0.06, 0.3, 0, 0.35).of(); } s.model('basket', 0.36, 0.02, 0.26, 0.2, '', 0.8).model('jerrycan', 0.42, 0.03, 0.26, 1, pick(r, BRIGHT), 0.8); }, { tall: 1.6 });
/** A low table for the middle of the room. */
export const low = (h: Home): Piece => piece(h, 0.96, 0.52, (s) => { s.fit('table-wood', 0, 0, 0.26, 0.94, 0.42, 0.5); s.afar(() => s.box(0.94, 0.04, 0.5, WOOD[0], 0, 0.4, 0.26)); s.model('teaset', -0.12, 0.42, 0.26, 0.1, '', 0.56).model('papers', 0.3, 0.42, 0.26, 0.4, '', 0.7); });
/** A carrom board on the floor with two players. */
export const carrom = (h: Home): Piece => piece(h, 0.9, 2.1, (s, t) => { big(s, 'carrom', '#c9a06a', 0, 0.1, 1.05); s.box(0.5, 0.1, 0.5, WOOD[2], 0, 0.05, 1.05); t.who({ x: 0, z: 0.38, turn: Math.PI, pose: 'floor', look: { scale: 0.72, woman: h.r() < 0.5, face: 'clean' }, acts: [['reach', 1.4], [null, 2.4], ['talk', 2]] }); t.who({ x: 0, z: 1.72, turn: 0, pose: 'floor', look: { scale: 0.66, woman: h.r() < 0.5, face: 'clean' }, acts: [[null, 2.4], ['reach', 1.4], [null, 1.6]] }); });

/** Hangs something where there is wall left; the pen stands at its middle. */
export function hang(h: Home, w: number, high: number, y: number, draw: (s: Stock) => void, sides: readonly Side[] = pick(h.r, [['back', 'left', 'right'], ['left', 'right', 'back'], ['right', 'back', 'left']] as const), goal?: number): boolean {
  if (y + high / 2 > h.q.h - 0.05) return false;
  const at = h.q.free(w, high, y, sides, goal);
  if (!at) return false;
  const [x, z] = h.q.wall(at.side, at.at);
  h.s.at(x, z, TURN[at.side], y);
  draw(h.s);
  return true;
}
export const clock = (h: Home): boolean => hang(h, 0.4, 0.4, 2.1, (s) => { const n = Math.floor(h.r() * 2); s.model(`clock${n}`, 0, 0, 0.012); const p = s.where(0, 0, 0.055); h.q.f.hands(p.x, p.y, p.z, p.turn, 0.13); });
export const calendar = (h: Home): boolean => hang(h, 0.4, 0.56, 1.6, (s) => { s.model(`calendar${Math.floor(h.r() * 4)}`, 0, 0.24, 0.016); });
export const photos = (h: Home, n: number): void => { for (let i = 0; i < n; i++) { const k = 1.1 + h.r() * 0.35; const old = h.r() < 0.4; hang(h, 0.36 * k + 0.06, 0.4 * k, 1.75 + h.r() * 0.2, (s) => { s.model(`portrait${Math.floor(h.r() * 8)}`, 0, 0, 0.012, 0, '', k); if (old) s.model('garland', 0, 0.2 * k, 0.03, 0, '', [0.8, 0.34, 0.8]); }); } };
export const view = (h: Home): boolean => hang(h, 0.96, 0.62, 1.75, (s) => { s.model(`view${Math.floor(h.r() * 8)}`, 0, 0, 0.012, 0, '', 1.45); });
export const poster = (h: Home): boolean => hang(h, 0.54, 0.7, 1.65, (s) => { s.model(`poster${Math.floor(h.r() * 8)}`, 0, 0, 0.01, 0, '', 1.25); });
export const looking = (h: Home): boolean => hang(h, 0.5, 0.7, 1.5, (s) => { s.model('mirror', 0, 0, 0.016, 0, '', [0.62, 0.66, 1]); });
export const lantern = (h: Home): boolean => hang(h, 0.24, 0.5, 1.75, (s) => { s.rod(0.006, 0.16, '#3a3a3c', 0, 0.18, 0.08, 6, 1, HALF).model('lantern-old', 0, -0.2, 0.14); });
export const fans = (h: Home): boolean => hang(h, 0.8, 0.5, 1.6, (s) => { for (const e of [-1, 1]) s.model('handfan', e * 0.2, 0.22, 0.02, 0, pick(h.r, BRIGHT), 1, 0, e * 0.2); });
export const switches = (h: Home): boolean => hang(h, 0.3, 0.3, 1.35, (s) => { s.model('switchboard', 0, 0, 0.004); }, ['left', 'right'], -0.7);
/** Clothes on a line along the wall. */
export const washing = (h: Home): boolean => hang(h, 1.7, 1.1, 1.7, (s) => {
  const { r } = h;
  s.rod(0.004, 1.7, '#d8d2c4', 0, 0.5, 0.12, 5, 1, 0, HALF);
  ['shirt-hung', pick(r, ['sari-hung', 'kurta-hung']), pick(r, ['sweater-hung', 'frock-hung', 'shirt-hung'])].forEach((n, i) => { s.model(n, (i - 1) * 0.54, 0.5, 0.12, (r() - 0.5) * 0.2, pick(r, CLOTHS), 0.78); });
});
export const bags = (h: Home): boolean => hang(h, 0.9, 0.6, 1.5, (s) => { s.box(0.86, 0.06, 0.018, WOOD[1], 0, 0.24, 0.01); s.model('satchel', -0.24, 0.22, 0.1, 0, pick(h.r, BRIGHT)).model('brolly-shut', 0.08, 0.2, 0.06, 0, '', 0.8).model('helmet', 0.3, -0.04, 0.17, 0, pick(h.r, BRIGHT), 0.9); });
/** A window with a cloth drawn to both sides. */
export function curtained(h: Home, side: Side, w = 1): boolean {
  const { q, r } = h;
  const [high, y] = [Math.min(1.05, q.h - 1.4), 1.6];
  const at = q.free(w + 0.5, high + 0.3, y, [side], side === 'back' ? 0 : -q.d * 0.45);
  if (!at) return false;
  q.f.window(at.side, at.at, y, w, high, 5, pick(r, ['#6d5138', '#2f5d50', '#3e5f80', '#8a8478']));
  const [x, z] = q.wall(at.side, at.at);
  const c = pick(r, CLOTHS);
  h.s.at(x, z, TURN[at.side], y).rod(0.01, w + 0.44, '#8a7a5a', 0, high / 2 + 0.11, 0.13, 8, 1, 0, HALF);
  for (const e of [-1, 1]) h.s.model('curtain', e * (w / 2 + 0.05), high / 2 + 0.11, 0.13, 0, c, [0.27, (high + 0.24) / 2.02, 0.8]);
  return true;
}
/** Shoes left at the door and a mat to wipe your feet on. */
export function doorstep(h: Home): void {
  const { r, q } = h;
  const e = r() < 0.5 ? 1 : -1;
  const edge = q.f.plan.doorW / 2;
  h.s.at(0, 0).of('cloth').box(Math.min(0.8, edge * 2 - 0.2), 0.012, 0.46, pick(r, ['#6a4a34', '#7a2f2a', '#4a5a4a']), 0, 0.007, -0.42).of();
  if (q.w / 2 - edge < 0.5) return;
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) if (edge + 0.2 + i * 0.27 < q.w / 2 - 0.1) h.s.model(pick(r, ['pair-sandal', 'pair-sandal', 'pair-sport', 'pair-formal', 'slippers']), e * (edge + 0.2 + i * 0.27), 0, -0.16, Math.PI + (r() - 0.5) * 0.4, '', 0.95);
}
/** A woven floor cloth in stripes. */
export function dari(h: Home, x: number, z: number, w: number, d: number): void {
  const [a, b] = [pick(h.r, CLOTHS), pick(h.r, CLOTHS)];
  h.s.at(x, z).of('cloth').box(w, 0.01, d, a, 0, 0.005, 0);
  for (let i = 0; i < 7; i++) h.s.box(w, 0.0105, d * 0.035, i % 2 ? '#e6d6b0' : b, 0, 0.0056, (i - 3) * d * 0.14);
  h.s.of();
}
