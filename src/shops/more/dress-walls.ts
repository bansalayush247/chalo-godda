import { BRIGHT, CLOTHS, pick, STEEL, WOOD, type Stock, type R } from '../stock';
import { calendar, garland, hangCloth, looking, photos, switches, tools } from '../parts';
import { film, framed, HALF, hands, INK, shelf, smoke, type Hand, type Prop } from './dress-hand';
import type { Art } from './dress-sheet';

const [GOLD, WHITE] = ['#c9973e', '#f4f1ea'];
const FRAMES = [WOOD[0], WOOD[2], GOLD, INK, '#e8e2d2', '#7a1f33'];
const BOARDS: Record<string, Art> = { chai: 'menu', dhaba: 'menu', diner: 'menu', sweets: 'sweet', bakery: 'sweet', kirana: 'rates', mill: 'rates', mart: 'rates', barber: 'cuts', cycle: 'parts', tyre: 'parts', tailor: 'sewn' };
const SIGNS: Record<string, Art[]> = { kirana: ['udhar', 'price', 'coins'], mill: ['udhar', 'coins', 'smoke'], barber: ['smile', 'smoke', 'udhar'], chai: ['smoke', 'spit', 'udhar', 'coins'], dhaba: ['smoke', 'spit', 'price'], fuel: ['smoke', 'coins'], jewel: ['price', 'hello', 'smoke'], medicine: ['smoke', 'coins', 'spit'] };

/** A nail in the wall that carries what hangs at x, y. */
const nail = (s: Stock, x: number, y: number): Stock => s.rod(0.004, 0.07, STEEL, x, y, 0.035, 5, 1, HALF);
/** Coats, bags and other things that hang from a peg at x, y. */
const HUNG: ((s: Stock, x: number, y: number, r: R) => void)[] = [
  (s, x, y, r) => s.model('brolly-shut', x, y, 0.07, 0, pick(r, ['#1d1d1f', '#2b3560', '#a8283a', '#3f7a5a', '#8c3f86']), 0.85),
  (s, x, y, r) => s.model('sari-hung', x, y, 0.07, 0, pick(r, ['#c8362c', '#d98f2b', '#3f8a52', '#2d6aa8']), [0.42, 0.55, 0.9]),
  (s, x, y, r) => s.model('satchel', x, y, 0.15, 0, pick(r, CLOTHS), 0.9),
  (s, x, y, r) => s.model('sweater-hung', x, y, 0.08, 0.2, pick(r, ['#7a2f3a', '#2f4a6b', '#4a5a3a', '#a8542f', '#5a4a6b']), 0.8),
  (s, x, y, r) => s.model('hat', x, y - 0.1, 0.06, 0, pick(r, ['#e0c078', '#6d5138', '#3f6b4a']), 0.95, 1.25),
  (s, x, y, r) => s.model('helmet', x, y - 0.3, 0.18, 0, pick(r, BRIGHT)),
  (s, x, y) => s.model('polybag', x, y + 0.02, 0.1, 0.3, '', 0.95),
  (s, x, y, r) => s.model('shirt-hung', x, y, 0.08, -0.15, pick(r, CLOTHS), 0.72),
];
/** Things of the same kind side by side on a shelf, each turned a little. */
const row = (s: Stock, names: string[], W: number, y: number, z: number, r: R, tints: readonly string[] = [], k = 1): void => names.forEach((name, i) => s.model(name, ((i + 0.5) / names.length - 0.5) * W, y, z, (r() - 0.5) * 0.4, tints.length ? pick(r, tints) : '', k));
/** A clock of the shop kind that shows the time of the game. */
const clock = (o: Hand, name: 'clock0' | 'clock1', x: number, y: number, k: number, c: string): void => { o.s.model(name, x, y, 0.042, 0, c, [k, k, 1]); hands(o, x, y, 0.05, 0.1 * k); };

/** The things that hang on the walls; the heights are those of their lower edge. */
export const WALLS: Record<string, Prop> = {
  family: { w: 0.5, h: 0.62, d: 0.09, t: 60, lo: 1.4, hi: 2.4, n: 1.7, kin: 'photo', draw: ({ s, r }) => {
    s.model(`portrait${Math.floor(r() * 8)}`, 0, 0.3, 0.02, 0, '', 1.2); garland(s, -0.2, 0.2, 0.55, 0.045, 0.1);
    for (const e of [-1, 1]) s.model('garland', e * 0.2, 0.55, 0.045, 0, '', [0.7, 0.44, 0.7]);
  } },
  view: { w: 0.8, h: 0.52, d: 0.05, t: 20, lo: 1.3, hi: 2.5, n: 1.5, kin: 'view', draw: ({ s, r }) => { s.model(`view${Math.floor(r() * 8)}`, 0, 0.26, 0.022, 0, '', 1.25); } },
  steps: { w: 1.14, h: 0.8, d: 0.05, t: 20, lo: 1.2, hi: 2.2, n: 1.2, kin: 'view', draw: ({ s, r }) => { const [from, e] = [Math.floor(r() * 8), r() < 0.5 ? 1 : -1]; for (let i = 0; i < 3; i++) s.model(`portrait${(from + i * 3) % 8}`, (i - 1) * 0.37, 0.4 + (i - 1) * 0.2 * e, 0.02); } },
  mirror: { w: 0.56, h: 0.96, d: 0.15, t: 60, lo: 1, hi: 1.4, kin: 'mirror', draw: ({ s, r }) => {
    looking(s, 0, 0.56, 0.032, 0.46, 0.72);
    const y = shelf(s, 0.46, 0.13, 0.12);
    s.model('shampoo', -0.15, y, 0.07, 0.3, pick(r, BRIGHT), 0.8).model('spraycan', 0.13, y, 0.07, 0.4, pick(r, BRIGHT), 0.75);
  } },
  clock: { w: 0.42, h: 0.42, d: 0.08, t: 60, lo: 1.7, hi: 2.7, n: 2, kin: 'clock', draw: (o) => clock(o, o.r() < 0.25 ? 'clock1' : 'clock0', 0, 0.21, 1.1 + o.r() * 0.2, pick(o.r, ['#c8362c', '#2d6aa8', INK, WOOD[0], '#3f8a52'])) },
  mantel: { w: 0.8, h: 0.5, d: 0.28, t: 60, lo: 1.3, hi: 1.9, n: 1.1, kin: 'clock', only: 'fine saree tailor barber furniture sweets diner', draw: ({ s, r }) => { const y = shelf(s, 0.78, 0.13, 0.25); s.model('clock-mantel', -0.09, y, -0.79, 0, '', 0.85).model(`vase${Math.floor(r() * 3)}`, 0.29, y, 0.12, r() * 6, pick(r, BRIGHT), 0.55); } },
  month: { w: 0.36, h: 0.54, d: 0.05, t: 60, lo: 1.3, hi: 1.75, n: 1.3, kin: 'month', draw: ({ s, r }) => calendar(s, 0, 0.26, 0.036, r) },
  diaries: { w: 0.86, h: 0.6, d: 0.2, t: 120, lo: 1.1, hi: 1.8, only: 'books medicine mobile photo tailor electronics jewel show bakery cloth gift', draw: ({ s, r }) => {
    for (const k of [0, 1]) { const y = shelf(s, 0.84, 0.13 + k * 0.32, 0.18); for (let i = 0; i < 3; i++) s.model(`books${Math.floor(r() * 4)}`, (i - 1) * 0.275, y, 0.1); }
  } },
  locks: { w: 0.66, h: 0.44, d: 0.05, t: 80, lo: 1.3, hi: 1.8, only: 'hardware mill cycle furniture', draw: ({ s, r }) => {
    s.box(0.62, 0.42, 0.014, pick(r, [WOOD[1], '#2b3560']), 0, 0.22, 0.008);
    for (let i = 0; i < 15; i++) s.model('padlock', ((i % 5) - 2) * 0.115, 0.29 - Math.floor(i / 5) * 0.125, 0.026, (r() - 0.5) * 0.3);
  } },
  bills: { w: 0.6, h: 0.37, d: 0.09, t: 400, lo: 1.25, hi: 1.7, not: 'show', draw: ({ s, r }) => {
    s.box(0.56, 0.05, 0.018, WOOD[2], 0, 0.32, 0.01);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.19; s.rod(0.003, 0.08, STEEL, x, 0.3, 0.05, 6, 1, HALF);
      for (let k = 0; k < 9; k++) s.box(0.12, 0.17 + (k % 3) * 0.04, 0.001, ['#f6e9b8', '#fbfaf4', '#f3c8cc', '#cfe3f0'][Math.floor(r() * 4)], x + (r() - 0.5) * 0.02, 0.2 - (k % 3) * 0.02, 0.024 + k * 0.006, (r() - 0.5) * 0.08, -0.03 * k * r(), (r() - 0.5) * 0.24);
    }
  } },
  slips: { w: 0.96, h: 0.74, d: 0.03, t: 20, lo: 1.15, hi: 1.6, n: 0.9, kin: 'board', draw: (o) => { o.s.box(0.94, 0.71, 0.014, WOOD[2], 0, 0.37, 0.009); o.cards.put('slips', 0, 0.37, 0.018, 0.92, 0.69); } },
  chalk: { w: 0.9, h: 0.92, d: 0.07, t: 80, lo: 1.05, hi: 1.6, n: 2, kin: 'board', only: Object.keys(BOARDS).join(' '), draw: (o) => {
    const { s, r } = o;
    s.box(0.88, 0.88, 0.018, WOOD[2], 0, 0.47, 0.011).box(0.7, 0.014, 0.05, WOOD[1], 0, 0.022, 0.036).rod(0.005, 0.07, WHITE, 0.08, 0.034, 0.04, 6, 1, 0, HALF, 0.3).rod(0.005, 0.05, '#f3b0a0', 0.17, 0.034, 0.036, 6, 1, 0, HALF, -0.2);
    o.cards.put(BOARDS[o.type], 0, 0.47, 0.022, 0.86, 0.86, { roll: (r() - 0.5) * 0.02 });
  } },
  pegs: { w: 1.24, h: 0.88, d: 0.32, t: 160, lo: 0.95, hi: 1.25, n: 2, kin: 'coat', draw: ({ s, r }) => {
    s.box(1.1, 0.07, 0.018, pick(r, WOOD), 0, 0.82, 0.01);
    const from = Math.floor(r() * 8);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.28; s.rod(0.007, 0.08, WOOD[2], x, 0.82, 0.05, 8, 1, HALF).rod(0.013, 0.01, WOOD[2], x, 0.82, 0.092, 10, 1, HALF); HUNG[(from + i * 3) % 8](s, x, 0.81, r); }
  } },
  coat: { w: 0.72, h: 1.02, d: 0.18, t: 30, lo: 0.85, hi: 1.3, n: 1, kin: 'coat', draw: ({ s, r }) => { nail(s, 0, 1); s.model(r() < 0.5 ? 'kurta-hung' : 'sweater-hung', 0, 1, 0.085, 0.05, pick(r, CLOTHS), 0.92); } },
  brolly: { w: 0.2, h: 0.86, d: 0.12, t: 30, lo: 1, hi: 1.5, n: 0.7, kin: 'coat', draw: ({ s, r }) => { nail(s, 0, 0.84); HUNG[0](s, 0, 0.84, r); } },
  extinguisher: { w: 0.3, h: 0.86, d: 0.2, t: 80, lo: 0.75, hi: 1.15, n: 1.2, kin: 'red', draw: ({ s }) => {
    s.model('extinguisher', 0.02, 0.05, 0.085).box(0.2, 0.02, 0.012, STEEL, 0, 0.4, 0.008);
    s.box(0.2, 0.2, 0.006, '#c8202c', 0, 0.74, 0.005).box(0.05, 0.1, 0.008, WHITE, 0, 0.725, 0.005).box(0.03, 0.03, 0.008, WHITE, 0, 0.8, 0.005);
  } },
  aid: { w: 0.46, h: 0.34, d: 0.1, t: 20, lo: 1.3, hi: 1.65, not: 'medicine', draw: ({ s }) => { s.model('firstaid', 0, 0.17, 0.004, Math.PI, '', 0.52, -HALF); } },
  trophies: { w: 0.9, h: 0.5, d: 0.22, t: 60, lo: 1.35, hi: 2.4, draw: ({ s, r }) => { const y = shelf(s, 0.86, 0.13, 0.19); for (const [x, k] of [[-0.3, 0.85], [-0.02, 1.2], [0.28, 0.95]]) s.model('trophy', x, y, 0.1, (r() - 0.5) * 0.3, '', k); } },
  radio: { w: 0.56, h: 0.48, d: 0.24, t: 60, lo: 1.2, hi: 2.2, n: 1.2, not: 'electronics', draw: ({ s, r }) => { const y = shelf(s, 0.52, 0.13, 0.2); s.model(r() < 0.7 ? 'radio' : 'cassette', 0, y, 0.1, 0.08, '', 0.95); } },
  screen: { w: 1, h: 0.72, d: 0.2, t: 40, lo: 1.55, hi: 2.4, n: 1.3, kin: 'tv', not: 'electronics', draw: (o) => {
    o.s.box(0.2, 0.2, 0.05, '#5f666a', 0, 0.38, 0.026).model('tv-flat', 0, 0.04, 0.11, 0, '', 0.94);
    film(o, 0, 0.37, 0.145, 0.86);
  } },
  thermos: { w: 0.72, h: 0.52, d: 0.22, t: 60, lo: 1.1, hi: 2.1, not: 'cycle tyre fuel', draw: ({ s, r }) => { const y = shelf(s, 0.68, 0.13, 0.2); s.model('thermos', -0.25, y, 0.1, 0.4, pick(r, BRIGHT)).model('glasses', -0.07, y, 0.1, 1).model('kettle-electric', 0.17, y, 0.11, 0.3, pick(r, BRIGHT), 0.85); } },
  posters: { w: 1.02, h: 0.62, d: 0.025, t: 20, lo: 1.15, hi: 2.2, n: 1.4, kin: 'poster', draw: ({ s, r }) => { const from = Math.floor(r() * 8); for (let i = 0; i < 2; i++) s.model(`poster${(from + i * 3) % 8}`, (i - 0.5) * 0.5, 0.31, 0.012, 0, '', 1.15, 0, (r() - 0.5) * 0.04); } },
  sign: { w: 0.72, h: 0.42, d: 0.03, t: 40, lo: 1.5, hi: 2.7, n: 1.4, kin: 'sign', draw: (o) => { o.s.box(0.68, 0.35, 0.008, INK, 0, 0.2, 0.006); o.cards.put(pick(o.r, SIGNS[o.type] ?? (['price', 'smile', 'smoke', 'hello', 'coins', 'spit'] as const)), 0, 0.2, 0.012, 0.66, 0.33); } },
  awards: { w: 1.06, h: 0.42, d: 0.05, t: 60, lo: 1.5, hi: 2.6, only: 'fine show barber tailor sweets bakery saree', kin: 'award', draw: (o) => { const c = pick(o.r, FRAMES); for (let i = 0; i < 3; i++) framed(o, 'award', (i - 1) * 0.35, 0.21, 0.25, 0.31, c); } },
  aircon: { w: 0.94, h: 0.5, d: 0.24, t: 20, lo: 2, hi: 2.8, only: 'show jewel mobile medicine electronics photo saree clothes bakery diner barber', n: 1.8, kin: 'ac', draw: ({ s }) => { s.model('aircon', 0, 0.35, 0.002); } },
  meter: { w: 0.4, h: 1.16, d: 0.1, t: 60, lo: 1.25, hi: 1.7, n: 1.3, kin: 'meter', draw: ({ s }) => switches(s, 0, 0.13, 0.02) },
  shrine: { w: 0.62, h: 0.62, d: 0.28, t: 160, lo: 1.35, hi: 1.75, n: 1.7, kin: 'lamp', draw: (o) => {
    const { s } = o; const y = shelf(s, 0.56, 0.13, 0.25, '#a8283a');
    s.box(0.5, 0.42, 0.012, '#8c1d18', 0, y + 0.21, 0.008).model('lota-brass', -0.02, y, 0.1, 0, '', 1.7).model('lota-brass', -0.19, y, 0.12, 1, '', 0.75).model('coconut', 0.21, y, 0.13, 1.6, '', 0.55);
    garland(s, -0.24, 0.24, y + 0.42, 0.03, 0.1); for (const e of [-1, 1]) s.model('garland', e * 0.24, y + 0.42, 0.03, 0, '', [0.7, 0.34, 0.7]);
    for (const e of [-1, 0, 1]) { s.rod(0.0012, 0.17, '#5d3f28', 0.1 + e * 0.012, y + 0.085, 0.19, 4, 1, 0, -e * 0.12); o.lit.ball(0.003, '#ff5a2a', 0.1 + e * 0.022, y + 0.17, 0.19); }
    s.model('kulhad', -0.07, y, 0.19, 0, '', [0.55, 0.3, 0.55]); o.flame(-0.07, y + 0.022, 0.19, 0.55);
    smoke(o, 0.1, y + 0.18, 0.19, 0.42, 0.7);
  } },
  garland: { w: 1.52, h: 0.48, d: 0.08, t: 20, lo: 1.95, hi: 2.9, n: 1.2, kin: 'garland', draw: ({ s }) => { garland(s, -0.72, 0.72, 0.44, 0.04, 0.16); for (const x of [-0.72, 0, 0.72]) s.model('garland', x, 0.44, 0.042, 0, '', [0.9, 0.38, 0.9]); } },
  bats: { w: 0.66, h: 0.86, d: 0.12, t: 20, lo: 1.1, hi: 1.6, only: 'gift books clothes shoes barber mobile photo fuel chai cycle mart tailor', kin: 'sport', draw: ({ s }) => { for (const e of [-1, 1]) s.model('bat', e * 0.2, 0.06, 0.03 + (e > 0 ? 0.05 : 0), 0, '', 1, 0, e * 0.5); } },
  dholak: { w: 0.62, h: 0.52, d: 0.3, t: 20, lo: 1.1, hi: 1.7, n: 0.8, not: 'show medicine rough', kin: 'music', draw: ({ s, r }) => { nail(s, 0, 0.5); s.model('dholak', 0, 0.5, 0.14, 0, pick(r, ['#a8502c', '#c8362c', '#8f5a32', '#d98f2b'])); } },
  handfans: { w: 1.06, h: 0.5, d: 0.05, t: 20, lo: 1.3, hi: 2.4, only: 'food grain cloth rough books gift', kin: 'craft', draw: ({ s, r }) => { for (let i = 0; i < 3; i++) s.model('handfan', (i - 1) * 0.35, 0.47, 0.026, 0, pick(r, ['#c8362c', '#2d6aa8', '#3f8a52', '#d14f7c']), 1, 0, (r() - 0.5) * 0.3); } },
  trays: { w: 1.24, h: 0.62, d: 0.16, t: 40, lo: 1.35, hi: 2.4, only: 'food grain utensils tailor rough', kin: 'craft', draw: ({ s }) => { for (const e of [-1, 1]) { nail(s, e * 0.31, 0.58); s.model('basket', e * 0.31, 0.31, 0.012, 0, '', 1 - (e > 0 ? 0.14 : 0), HALF); } } },
  kites: { w: 1.12, h: 0.86, d: 0.08, t: 20, lo: 1.3, hi: 2.3, only: 'gift books kirana mart barber tailor clothes photo mobile cycle', kin: 'sport', draw: ({ s, r }) => { for (const e of [-1, 1]) s.model('kite', e * 0.28, 0.58 + e * 0.03, 0.055, 0, pick(r, BRIGHT), 0.95, 0, e * 0.12); } },
  curtain: { w: 1.24, h: 2.12, d: 0.14, t: 60, lo: 0, hi: 0, n: 2, kin: 'door', draw: ({ s, r }) => {
    const c = pick(r, CLOTHS);
    s.box(1.1, 2.04, 0.008, '#1d1814', 0, 1.02, 0.006).box(1.22, 0.07, 0.05, WOOD[2], 0, 2.08, 0.027).afar(() => s.box(1.08, 1.96, 0.03, c, 0, 1.04, 0.07));
    for (const e of [-1, 1]) s.box(0.06, 2.05, 0.05, WOOD[2], e * 0.58, 1.025, 0.027);
    s.model('curtain', 0, 2.04, 0.12, 0, c, [0.98, 0.98, 1]);
  } },
  window: { w: 1.1, h: 1.12, d: 0.13, t: 300, lo: 1.05, hi: 1.35, n: 0.9, kin: 'window', draw: (o) => {
    const { s, r, q, at } = o;
    if (!o.spare()) { s.box(0.92, 0.92, 0.012, '#9fc4d8', 0, 0.56, 0.009); for (const e of [-1, 1]) s.box(0.08, 1.08, 0.07, WOOD[2], e * 0.5, 0.56, 0.037).box(1.08, 0.08, 0.07, WOOD[2], 0, 0.56 + e * 0.5, 0.037).box(0.018, 0.92, 0.02, INK, e * 0.16, 0.56, 0.03); }
    else q.f.window(at.turn > 0 ? 'left' : at.turn < 0 ? 'right' : 'back', at.turn ? at.z : at.x, at.y + 0.56, 0.92, 0.92, 4, pick(r, ['#6d5138', '#3f6b5a', '#2d5a8a', '#8a8478']));
    s.model('curtain', 0, 0.62, 0.115, 0, pick(r, CLOTHS), [0.88, 0.27, 0.6]);
  } },
  ledgers: { w: 0.86, h: 0.5, d: 0.34, t: 60, lo: 1.15, hi: 2.2, only: 'grain jewel cloth hardware utensils furniture medicine cycle tyre', draw: ({ s, r }) => { const y = shelf(s, 0.84, 0.13, 0.31); s.model('binder', -0.24, y, 0.16, 0, pick(r, ['#8c1d18', '#2b3560'])); for (let k = 0; k < 6; k++) s.model('ledger', 0.17, y + k * 0.03, 0.17, (r() - 0.5) * 0.14, '', 0.86); } },
  charging: { w: 0.6, h: 0.5, d: 0.12, t: 160, lo: 1.05, hi: 1.55, not: 'jewel grain', only: 'food barber mobile electronics rough photo gift books tailor kirana', draw: ({ s, r }) => {
    const y = shelf(s, 0.54, 0.12, 0.1); s.box(0.42, 0.07, 0.03, WHITE, 0, 0.44, 0.017);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.12; s.box(0.03, 0.04, 0.025, i % 2 ? INK : WHITE, x, 0.44, 0.044).rod(0.002, 0.16, i % 2 ? INK : WHITE, x + 0.006, 0.35, 0.05, 5, 1, 0, 0.08).model(`phone${i}`, x, y, 0.06, (r() - 0.5) * 0.3, '', 1, -0.16); }
  } },
  towels: { w: 0.92, h: 0.72, d: 0.12, t: 160, lo: 1, hi: 1.45, only: 'food barber tailor medicine utensils', n: 1.1, draw: ({ s, q }) => {
    s.rod(0.009, 0.88, STEEL, 0, 0.66, 0.07, 10, 1, 0, HALF); for (const e of [-1, 1]) s.rod(0.008, 0.07, STEEL, e * 0.41, 0.66, 0.035, 8, 1, HALF).rod(0.02, 0.008, STEEL, e * 0.41, 0.66, 0.006, 10, 1, HALF);
    const one = hangCloth(q, s, 0.07, 0.52, 0.24);
    for (let i = 0; i < 3; i++) one((i - 1) * 0.28, 0.655);
  } },
  guitar: { w: 0.42, h: 0.98, d: 0.13, t: 20, lo: 1, hi: 1.55, n: 0.9, only: 'photo gift barber mobile electronics books clothes bakery diner', kin: 'music', draw: ({ s }) => { nail(s, 0, 0.9); s.model('guitar', 0, 0.02, 0.055, 0, '', 1.08); } },
  coils: { w: 0.98, h: 0.42, d: 0.14, t: 20, lo: 1.2, hi: 2.2, only: 'rough electronics mobile', draw: ({ s, r }) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.32; nail(s, x, 0.38); s.model('coil', x, 0.4, 0.055, 0, pick(r, ['#c8362c', '#e2a72e', '#2d6aa8', '#3f8a52', INK]), 1.15); } } },
  hose: { w: 0.42, h: 0.46, d: 0.22, t: 20, lo: 1, hi: 1.8, only: 'rough bikeshow', n: 0.9, draw: ({ s }) => { nail(s, 0, 0.38); s.model('hose', 0, 0.01, 0.1); } },
  sound: { w: 0.36, h: 0.56, d: 0.32, t: 20, lo: 1.8, hi: 2.7, n: 0.8, kin: 'sound', draw: ({ s }) => { s.box(0.1, 0.12, 0.05, '#5f666a', 0, 0.28, 0.026).model('speaker', 0, 0.03, 0.17, 0, '', 0.88, 0.12); } },
  lantern: { w: 0.3, h: 0.5, d: 0.26, t: 60, lo: 1.45, hi: 2.2, n: 1.1, kin: 'lamp', not: 'show medicine mobile', draw: (o) => { o.s.rod(0.006, 0.18, STEEL, 0, 0.42, 0.09, 6, 1, HALF).model('lantern-old', 0, 0.045, 0.15, 0.3, '', 1.12); o.lit.ball(0.018, '#ffc070', 0, 0.2, 0.15, 1.6); o.warm(0, 0.2, 0.35, 2.5); } },
  diya: { w: 0.3, h: 0.5, d: 0.28, t: 60, lo: 1.7, hi: 2.4, n: 1, kin: 'lamp', only: 'food grain cloth jewel gift utensils', draw: (o) => { o.s.rod(0.006, 0.2, GOLD, 0, 0.45, 0.1, 6, 1, HALF).model('diya-lamp', 0, 0.045, 0.18, 0.4); o.flame(0, 0.1, 0.18, 0.4); o.warm(0, 0.2, 0.35, 2.5); } },
  helmets: { w: 0.96, h: 0.36, d: 0.36, t: 60, lo: 1.4, hi: 2.3, only: 'rough bikeshow barber fuel dhaba chai mobile', kin: 'coat', draw: ({ s, r }) => { s.box(0.9, 0.06, 0.018, WOOD[1], 0, 0.3, 0.01); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.31; s.rod(0.007, 0.16, STEEL, x, 0.3, 0.09, 6, 1, HALF).model('helmet', x, 0.05, 0.19, (r() - 0.5) * 0.4, pick(r, BRIGHT)); } } },
  cage: { w: 0.4, h: 0.66, d: 0.42, t: 40, lo: 1.35, hi: 1.95, n: 1.3, not: 'medicine show', kin: 'bird', draw: ({ s, r }) => { s.rod(0.008, 0.24, INK, 0, 0.62, 0.12, 6, 1, HALF).box(0.04, 0.12, 0.01, INK, 0, 0.6, 0.007).rod(0.003, 0.04, INK, 0, 0.6, 0.21, 5).model('cage', 0, 0.6, 0.21, (r() - 0.5) * 1.6); } },
  plates: { w: 0.96, h: 0.86, d: 0.24, t: 120, lo: 1.1, hi: 1.5, only: 'food utensils', n: 1.5, draw: ({ s, r }) => { const a = shelf(s, 0.94, 0.13, 0.22); row(s, ['bowls', 'thalis', 'katoris', 'glasses', 'bowls'], 0.92, a, 0.12, r, [], 0.9); const b = shelf(s, 0.94, 0.5, 0.22); row(s, ['glasses', 'dabba', 'lota', 'dabba', 'jug'], 0.92, b, 0.12, r, BRIGHT, 0.95); } },
  pickles: { w: 0.96, h: 0.5, d: 0.2, t: 60, lo: 1.1, hi: 2.2, only: 'food grain', n: 1.4, draw: ({ s, r }) => { const y = shelf(s, 0.94, 0.13, 0.18); row(s, Array.from({ length: 6 }, () => (r() < 0.7 ? `jar${Math.floor(r() * 6)}` : `bigjar${Math.floor(r() * 3)}`)), 0.92, y, 0.095, r, ['#c8362c', '#f0ece2', '#2d6aa8']); } },
  tools: { w: 1.02, h: 0.94, d: 0.06, t: 30, lo: 1, hi: 1.5, only: 'rough electronics mobile bikeshow', n: 1.6, draw: ({ s, r }) => { s.box(1, 0.92, 0.012, pick(r, ['#c9a672', '#4a6a7a', '#e8e2d2']), 0, 0.47, 0.007); tools(s, 0, 0.47, 0.014, 0.92, 2); } },
  tiffins: { w: 0.78, h: 0.5, d: 0.24, t: 60, lo: 1.15, hi: 2.2, only: 'utensils food tailor rough barber', draw: ({ s, r }) => { const y = shelf(s, 0.74, 0.13, 0.21); row(s, ['dabba', 'dabba', 'steelpot'], 0.72, y, 0.11, r, [], 0.92); } },
  sling: { w: 0.44, h: 1, d: 0.42, t: 60, lo: 1.1, hi: 1.7, n: 1.2, kin: 'plant', not: 'rough', draw: ({ s, r }) => {
    s.rod(0.007, 0.24, INK, 0, 0.97, 0.12, 6, 1, HALF).box(0.04, 0.1, 0.01, INK, 0, 0.94, 0.007);
    for (let i = 0; i < 4; i++) { const a = i * HALF + 0.785; s.rod(0.003, 0.72, '#d9c490', Math.cos(a) * 0.05, 0.6, 0.21 + Math.sin(a) * 0.05, 4, 1, -Math.sin(a) * 0.14, Math.cos(a) * 0.14); }
    s.model('plant-bushy', 0, 0.12, 0.21, r() * 6, '', 0.68);
  } },
  weights: { w: 0.7, h: 0.5, d: 0.22, t: 60, lo: 1.05, hi: 1.55, only: 'grain hardware utensils', draw: ({ s }) => { const y = shelf(s, 0.66, 0.13, 0.19); s.model('weights', -0.16, y, 0.1, 0, '', 1.1).model('jug', 0.18, y, 0.1, 1, '', 0.85); } },
  hats: { w: 1.1, h: 0.42, d: 0.17, t: 20, lo: 1.45, hi: 2.6, only: 'grain rough chai dhaba utensils tailor clothes gift barber', kin: 'craft', draw: ({ s, r }) => { for (let i = 0; i < 3; i++) s.model('hat', (i - 1) * 0.36, 0.2 + (i % 2) * 0.03, 0.01, 0, pick(r, ['#e0c078', '#c9a262', '#7a5a3a', '#3f6b4a', '#e8e2d2']), 1, 1.45); } },
  toys: { w: 0.78, h: 0.5, d: 0.24, t: 60, lo: 1.3, hi: 2.3, only: 'gift tyre cycle barber fuel mobile electronics photo clothes', kin: 'toy', draw: ({ s, r }) => { const y = shelf(s, 0.74, 0.13, 0.22); row(s, ['toycar', 'bear', 'toycar', 'duck'], 0.72, y, 0.11, r, BRIGHT); } },
  lotas: { w: 0.86, h: 0.42, d: 0.26, t: 60, lo: 1.35, hi: 2.45, only: 'food utensils jewel saree tailor grain gift', kin: 'pots', draw: ({ s, r }) => { const y = shelf(s, 0.82, 0.13, 0.23); row(s, ['lota-brass', 'handi-brass', 'lota', 'handi'], 0.8, y, 0.12, r); } },
  phone: { w: 0.44, h: 0.62, d: 0.25, t: 20, lo: 1, hi: 1.45, only: 'chai dhaba diner photo books mobile gift barber fuel', n: 0.7, kin: 'phone', draw: ({ s }) => { s.model('phone-wall', 0, 0.01, 0.122); } },
  darts: { w: 0.48, h: 0.48, d: 0.05, t: 20, lo: 1.45, hi: 1.75, only: 'gift books mobile photo barber diner', n: 0.7, kin: 'sport', draw: ({ s }) => { s.model('dartboard', 0, 0.015, 0.024); } },
  camera: { w: 0.24, h: 0.24, d: 0.32, t: 20, lo: 2.1, hi: 2.9, only: 'show jewel mobile medicine electronics mart fuel saree clothes', n: 1.2, kin: 'cctv', draw: ({ s, r }) => { s.model('cctv', 0, 0.04, 0.14, (r() - 0.5) * 0.4); } },
  wifi: { w: 0.62, h: 0.42, d: 0.2, t: 40, lo: 1.5, hi: 2.4, only: 'mobile electronics books photo gift medicine fuel show', n: 0.9, draw: ({ s }) => { const y = shelf(s, 0.58, 0.13, 0.18); s.model('router', -0.14, y, 0.09).model('alarm', 0.16, y, 0.09, 0.2, '', 1.2); } },
  strips: { w: 1, h: 0.86, d: 0.14, t: 60, lo: 1.2, hi: 1.8, only: 'kirana chai mart mill fuel', n: 1.8, draw: ({ s, r }) => { s.rod(0.006, 0.98, STEEL, 0, 0.83, 0.07, 6, 1, 0, HALF); for (let i = 0; i < 8; i++) s.model(`strip${Math.floor(r() * 10)}`, (i - 3.5) * 0.12, 0.83, 0.07, (r() - 0.5) * 0.3, '', 0.8); } },
  globe: { w: 0.5, h: 0.5, d: 0.26, t: 40, lo: 1.2, hi: 2, only: 'books gift photo mobile medicine', n: 0.8, draw: ({ s, r }) => { const y = shelf(s, 0.46, 0.13, 0.23); s.model('globe', -0.08, y, 0.12).model(`bookpile${Math.floor(r() * 4)}`, 0.14, y, 0.12, 0.2, '', 0.62); } },
  gallery: { w: 1.5, h: 0.5, d: 0.04, t: 20, lo: 1.45, hi: 2.3, only: 'photo gift furniture barber', kin: 'view', n: 1, draw: ({ s, r }) => photos(s, 'portrait', 0, 0.25, 0.02, 4, 1, Math.floor(r() * 8)) },
};
