import { BRIGHT, CLOTHS, pick, STEEL, Stock, WOOD, type R } from '../stock';
import { film, framed, HALF, hands, hoop, INK, leaves, marigolds, MARIGOLD, smoke, swag, type Hand, type Prop } from './dress-hand';
import type { Art } from './dress-sheet';

const [CANE, GOLD, WHITE] = ['#c9a262', '#c9973e', '#f4f1ea'];
const FRAMES = [WOOD[0], WOOD[2], GOLD, INK, '#e8e2d2', '#7a1f33'];
const VIEWS: Art[] = ['dawn', 'snow', 'sea', 'falls', 'hut', 'river', 'train'];
const SHEETS: Art[] = ['vase', 'fruit', 'cricket', 'bloom', 'kites', 'letters', 'sums', 'dawn', 'snow', 'sea', 'falls', 'train'];
const BOARDS: Record<string, Art> = { chai: 'menu', dhaba: 'menu', diner: 'menu', sweets: 'sweet', bakery: 'sweet', kirana: 'rates', mill: 'rates', mart: 'rates', barber: 'cuts', cycle: 'parts', tyre: 'parts', tailor: 'sewn' };
const SIGNS: Record<string, Art[]> = { kirana: ['udhar', 'price', 'coins'], mill: ['udhar', 'coins', 'smoke'], barber: ['smile', 'smoke', 'udhar'], chai: ['smoke', 'spit', 'udhar', 'coins'], dhaba: ['smoke', 'spit', 'price'], fuel: ['smoke', 'coins'], jewel: ['price', 'hello', 'smoke'], medicine: ['smoke', 'coins', 'spit'] };

/** Shelf board on two brackets; things stand on it at the height it returns. */
const shelf = (s: Stock, W: number, y: number, D: number, c: string = WOOD[1]): number => { s.box(W, 0.024, D, c, 0, y, D / 2 + 0.004); for (const e of [-1, 1]) s.box(0.02, 0.1, D * 0.8, c, e * W * 0.36, y - 0.06, D * 0.42); return y + 0.012; };
type Hung = (s: Stock, x: number, y: number, r: R) => void;
/** Coats, bags and other things that hang from a nail at x, y. */
const HUNG: Record<string, Hung> = {
  umbrella: (s, x, y, r) => { s.box(0.06, 0.014, 0.016, WOOD[0], x + 0.02, y + 0.015, 0.06).rod(0.009, 0.14, WOOD[0], x - 0.006, y - 0.05, 0.06, 5).rod(0.014, 0.56, pick(r, ['#1d1d1f', '#2b3560', '#a8283a', '#3f7a5a', '#8c3f86']), x, y - 0.38, 0.06, 7, 2.7).rod(0.028, 0.02, INK, x, y - 0.34, 0.06, 7).rod(0.005, 0.07, STEEL, x, y - 0.69, 0.06, 5); },
  gamcha: (s, x, y, r) => { const c = pick(r, ['#c8362c', '#d98f2b', '#3f8a52', '#2d6aa8']); s.box(0.15, 0.56, 0.028, c, x - 0.015, y - 0.28, 0.045).box(0.12, 0.42, 0.026, '#efe6d2', x + 0.04, y - 0.22, 0.07); for (let i = 0; i < 5; i++) s.box(0.122, 0.018, 0.03, c, x + 0.04, y - 0.06 - i * 0.085, 0.07).box(0.152, 0.014, 0.03, '#efe6d2', x - 0.015, y - 0.12 - i * 0.1, 0.045); },
  bag: (s, x, y, r) => { const c = pick(r, CLOTHS); for (const e of [-1, 1]) s.box(0.026, 0.34, 0.012, c, x + e * 0.055, y - 0.17, 0.05, 0, 0, e * 0.33); s.box(0.27, 0.28, 0.07, c, x, y - 0.46, 0.055).box(0.275, 0.03, 0.074, '#f0d890', x, y - 0.4, 0.055).box(0.275, 0.03, 0.074, '#f0d890', x, y - 0.53, 0.055).box(0.08, 0.08, 0.074, '#f0d890', x, y - 0.465, 0.055, 0, 0, 0.785); },
  sweater: (s, x, y, r) => { const [c, e] = [pick(r, ['#7a2f3a', '#2f4a6b', '#4a5a3a', '#a8542f', '#5a4a6b']), pick(r, ['#f0d890', '#e8e2d2', '#e2a72e'])]; s.box(0.3, 0.44, 0.08, c, x, y - 0.27, 0.06).box(0.14, 0.04, 0.084, e, x, y - 0.05, 0.06); for (const k of [-1, 1]) s.box(0.09, 0.46, 0.06, c, x + k * 0.175, y - 0.31, 0.055, 0, 0, k * 0.11).box(0.094, 0.04, 0.064, e, x + k * 0.2, y - 0.52, 0.055, 0, 0, k * 0.11); s.box(0.305, 0.05, 0.084, e, x, y - 0.47, 0.06); for (let i = 0; i < 5; i++) s.box(0.042, 0.042, 0.085, e, x + (i - 2) * 0.058, y - 0.23, 0.06, 0, 0, 0.785); },
  torch: (s, x, y) => { s.box(0.008, 0.1, 0.008, INK, x, y - 0.05, 0.05).rod(0.024, 0.2, '#c3c8cb', x, y - 0.2, 0.055, 8).rod(0.026, 0.07, '#8d9296', x, y - 0.33, 0.055, 8, 0.7).rod(0.036, 0.02, '#f4e8b0', x, y - 0.372, 0.055, 8).box(0.014, 0.04, 0.02, '#c8202c', x, y - 0.2, 0.082); },
  helmet: (s, x, y, r) => { const c = pick(r, BRIGHT); s.ball(0.13, c, x, y - 0.12, 0.13, 0.95).box(0.2, 0.075, 0.03, '#20262c', x, y - 0.11, 0.245).box(0.03, 0.02, 0.24, WHITE, x, y - 0.005, 0.13).box(0.012, 0.12, 0.012, INK, x + 0.08, y - 0.27, 0.13, 0, 0, 0.3); },
  tiffin: (s, x, y) => { for (const e of [-1, 1]) s.box(0.008, 0.36, 0.02, '#8d9296', x + e * 0.076, y - 0.2, 0.09); s.box(0.16, 0.014, 0.024, '#8d9296', x, y - 0.03, 0.09); for (let k = 0; k < 3; k++) s.rod(0.07, 0.085, STEEL, x, y - 0.33 + k * 0.092, 0.09, 12).rod(0.073, 0.01, '#8d9296', x, y - 0.285 + k * 0.092, 0.09, 12); },
  cap: (s, x, y, r) => { const c = pick(r, CLOTHS); s.ball(0.1, c, x, y - 0.06, 0.107, 0.8).rod(0.104, 0.05, pick(r, CLOTHS), x, y - 0.1, 0.107, 10).ball(0.025, WHITE, x, y + 0.035, 0.107); s.box(0.07, 0.42, 0.025, c, x - 0.03, y - 0.33, 0.045).box(0.07, 0.36, 0.025, c, x + 0.05, y - 0.3, 0.06); for (let i = 0; i < 3; i++) s.box(0.072, 0.03, 0.028, WHITE, x - 0.03, y - 0.42 - i * 0.05, 0.045); },
};
/** A hanger with a long coat that keeps the rain off. */
const raincoat = (s: Stock, r: R): void => { const c = pick(r, ['#e2b72e', '#2d5a8a', '#3f7a5a', '#c8502c']); s.box(0.02, 0.05, 0.02, INK, 0, 1.1, 0.03).ball(0.12, c, 0, 0.98, 0.075, 1, 0.95, 0.5).box(0.36, 0.5, 0.09, c, 0, 0.66, 0.06).box(0.44, 0.4, 0.1, c, 0, 0.23, 0.062).box(0.012, 0.8, 0.104, INK, 0, 0.45, 0.062); for (const e of [-1, 1]) s.box(0.12, 0.6, 0.08, c, e * 0.235, 0.6, 0.055, 0, 0, e * 0.12).box(0.12, 0.1, 0.108, '#e8e2d2', e * 0.13, 0.3, 0.062); for (let i = 0; i < 4; i++) s.box(0.024, 0.024, 0.11, WHITE, 0.035, 0.3 + i * 0.15, 0.062); };
const cup = (s: Stock, x: number, y: number, z: number, k: number): void => { s.rod(0.05 * k, 0.03, WOOD[2], x, y + 0.015, z, 8).rod(0.012 * k, 0.1 * k, GOLD, x, y + 0.03 + 0.05 * k, z, 6).rod(0.03 * k, 0.12 * k, '#e2b84a', x, y + 0.03 + 0.15 * k, z, 10, 2); for (const e of [-1, 1]) s.box(0.012, 0.07 * k, 0.012, GOLD, x + e * 0.07 * k, y + 0.03 + 0.16 * k, z, 0, 0, e * -0.3); };

/** The things that hang on the walls; the heights are those of their lower edge. */
export const WALLS: Record<string, Prop> = {
  family: { w: 0.58, h: 0.68, d: 0.09, t: 420, lo: 1.4, hi: 2.4, n: 1.7, kin: 'photo', draw: (o) => { framed(o, pick(o.r, ['family', 'couple', 'elder', 'school'] as const), 0, 0.33, 0.4, 0.46, pick(o.r, FRAMES)); marigolds(o.s, -0.22, 0.62, 0.22, 0.62, 0.17, 0.062); for (const e of [-1, 1]) marigolds(o.s, e * 0.25, 0.63, e * 0.25, 0.18, 0, 0.05); } },
  view: { w: 0.84, h: 0.64, d: 0.05, t: 20, lo: 1.3, hi: 2.5, n: 1.7, kin: 'view', draw: (o) => framed(o, pick(o.r, VIEWS), 0, 0.32, 0.74, 0.54, pick(o.r, FRAMES)) },
  steps: { w: 1.02, h: 0.8, d: 0.05, t: 60, lo: 1.2, hi: 2.2, n: 1.3, kin: 'view', draw: (o) => { const from = Math.floor(o.r() * 12); const e = o.r() < 0.5 ? 1 : -1; for (let i = 0; i < 3; i++) framed(o, SHEETS[(from + i * 5) % 12], (i - 1) * 0.34, 0.4 + (i - 1) * 0.22 * e, 0.26, 0.26, FRAMES[(from + i) % 6]); } },
  mirror: { w: 0.52, h: 0.86, d: 0.15, t: 320, lo: 1.05, hi: 1.4, kin: 'mirror', draw: ({ s, r }) => {
    const c = pick(r, FRAMES);
    if (r() < 0.5) s.box(0.46, 0.62, 0.03, c, 0, 0.53, 0.017).box(0.39, 0.55, 0.034, '#c4dae2', 0, 0.53, 0.018).box(0.045, 0.4, 0.036, '#e2eff4', -0.06, 0.56, 0.018, 0, 0, -0.45); else s.rod(0.25, 0.03, c, 0, 0.57, 0.018, 20, 1, HALF).rod(0.215, 0.034, '#c4dae2', 0, 0.57, 0.018, 20, 1, HALF).box(0.045, 0.3, 0.038, '#e2eff4', -0.04, 0.59, 0.018, 0, 0, -0.45);
    const y = shelf(s, 0.46, 0.13, 0.12);
    s.rod(0.03, 0.08, '#2d6aa8', -0.14, y + 0.04, 0.07, 8, 1.15).box(0.008, 0.13, 0.02, '#d14f7c', -0.15, y + 0.1, 0.07, 0, 0, 0.15).box(0.12, 0.014, 0.03, INK, 0.05, y + 0.008, 0.08, 0.2).rod(0.022, 0.09, '#f0d04a', 0.17, y + 0.045, 0.06, 7);
  } },
  clock: { w: 0.42, h: 0.42, d: 0.08, t: 360, lo: 1.7, hi: 2.7, n: 2, kin: 'clock', draw: (o) => {
    const { s, r } = o; const c = pick(r, ['#c8362c', '#2d6aa8', INK, WOOD[0], GOLD, '#3f8a52']);
    if (r() < 0.4) s.box(0.36, 0.36, 0.05, c, 0, 0.21, 0.027).box(0.31, 0.31, 0.054, '#f8f5ea', 0, 0.21, 0.028); else s.rod(0.19, 0.05, c, 0, 0.21, 0.027, r() < 0.5 ? 8 : 20, 1, HALF).rod(0.16, 0.054, '#f8f5ea', 0, 0.21, 0.028, 20, 1, HALF);
    for (let i = 0; i < 12; i++) s.box(0.01, i % 3 ? 0.02 : 0.034, 0.003, i % 3 ? '#5f666a' : '#a8202c', Math.sin(i * 0.5236) * 0.135, 0.21 + Math.cos(i * 0.5236) * 0.135, 0.057, 0, 0, -i * 0.5236);
    hands(o, 0, 0.21, 0.063, 0.13);
  } },
  pendulum: { w: 0.36, h: 0.94, d: 0.16, t: 360, lo: 1.2, hi: 1.75, n: 1.3, kin: 'clock', draw: (o) => {
    const { s, r, q } = o;
    const c = pick(r, [WOOD[2], '#6d3a24', WOOD[0]]);
    s.box(0.32, 0.8, 0.1, c, 0, 0.44, 0.055).box(0.36, 0.05, 0.13, c, 0, 0.85, 0.067).box(0.24, 0.05, 0.1, c, 0, 0.9, 0.055).box(0.36, 0.04, 0.13, c, 0, 0.04, 0.067).box(0.22, 0.34, 0.104, '#d9c08a', 0, 0.26, 0.056).rod(0.135, 0.108, GOLD, 0, 0.64, 0.056, 18, 1, HALF).rod(0.12, 0.112, '#f8f5ea', 0, 0.64, 0.056, 18, 1, HALF);
    for (let i = 0; i < 12; i += 3) s.box(0.01, 0.026, 0.003, INK, Math.sin(i * 0.5236) * 0.1, 0.64 + Math.cos(i * 0.5236) * 0.1, 0.114, 0, 0, -i * 0.5236);
    hands(o, 0, 0.64, 0.118, 0.1);
    const bob = (b: Stock, y: number): Stock => b.box(0.01, 0.3, 0.006, GOLD, 0, y - 0.15, 0).rod(0.045, 0.014, '#e2b84a', 0, y - 0.3, 0, 12, 1, HALF);
    if (!o.spare()) { s.at(...o.point(0, 0.122), o.at.turn, o.at.y); bob(s, 0.46); o.home(); return; }
    const m = o.put(bob(new Stock(), 0).mesh(), 0, 0.46, 0.122);
    let t = 0;
    q.f.tick((dt) => { t += dt * 3.4; m.rotation.z = Math.sin(t) * 0.2; });
  } },
  sun: { w: 0.64, h: 0.64, d: 0.07, t: 440, lo: 1.6, hi: 2.5, kin: 'clock', not: 'rough', draw: (o) => {
    const { s } = o;
    for (let i = 0; i < 20; i++) { const [a, L] = [(i / 20) * 6.283, i % 2 ? 0.13 : 0.2]; s.box(i % 2 ? 0.02 : 0.03, L, 0.014, i % 2 ? '#e2b84a' : GOLD, Math.sin(a) * (0.11 + L / 2), 0.32 + Math.cos(a) * (0.11 + L / 2), 0.02, 0, 0, -a); }
    s.rod(0.14, 0.04, GOLD, 0, 0.32, 0.024, 18, 1, HALF).rod(0.115, 0.044, '#fbf3dc', 0, 0.32, 0.025, 18, 1, HALF); hands(o, 0, 0.32, 0.052, 0.1);
  } },
  wheel: { w: 0.56, h: 0.56, d: 0.12, t: 560, lo: 1.6, hi: 2.5, n: 1.8, kin: 'clock', only: 'cycle tyre fuel bikeshow hardware', draw: (o) => {
    const { s } = o;
    s.rod(0.27, 0.1, '#1d1d1f', 0, 0.28, 0.053, 20, 1, HALF).rod(0.2, 0.104, '#c3c8cb', 0, 0.28, 0.054, 18, 1, HALF).rod(0.18, 0.108, '#f8f5ea', 0, 0.28, 0.055, 18, 1, HALF);
    for (let i = 0; i < 12; i++) s.box(0.014, 0.034, 0.003, '#d9652a', Math.sin(i * 0.5236) * 0.15, 0.28 + Math.cos(i * 0.5236) * 0.15, 0.111, 0, 0, -i * 0.5236).box(0.05, 0.05, 0.02, '#2c2c2e', Math.sin(i * 0.5236) * 0.24, 0.28 + Math.cos(i * 0.5236) * 0.24, 0.1, 0, 0, -i * 0.5236);
    hands(o, 0, 0.28, 0.116, 0.14);
  } },
  month: { w: 0.4, h: 0.62, d: 0.03, t: 40, lo: 1.3, hi: 1.75, n: 1.2, kin: 'month', draw: (o) => { o.s.box(0.36, 0.022, 0.014, '#a8283a', 0, 0.575, 0.011).box(0.02, 0.03, 0.02, INK, 0, 0.6, 0.011).box(0.36, 0.018, 0.012, '#a8283a', 0, 0.022, 0.01); o.cards.put(pick(o.r, ['cal1', 'cal2', 'cal3'] as const), 0, 0.295, 0.011, 0.36, 0.54); } },
  diaries: { w: 0.7, h: 0.8, d: 0.17, t: 1140, lo: 1, hi: 1.5, only: 'books medicine mobile photo tailor electronics jewel show bakery cloth gift', draw: ({ s, r }) => {
    for (const e of [-1, 1]) s.box(0.02, 0.78, 0.13, WOOD[1], e * 0.33, 0.4, 0.07);
    for (let k = 0; k < 3; k++) {
      s.box(0.66, 0.02, 0.13, WOOD[1], 0, 0.04 + k * 0.25, 0.07).box(0.66, 0.05, 0.012, WOOD[2], 0, 0.075 + k * 0.25, 0.13);
      let x = -0.3;
      while (x < 0.24) { const [t, H, c] = [0.03 + r() * 0.03, 0.17 + r() * 0.05, pick(r, ['#8c1d18', '#23262a', '#2b3560', '#5d3f28', '#1f6b3f', '#e8e2d2'])]; s.box(t - 0.004, H, 0.1, c, x + t / 2, 0.052 + k * 0.25 + H / 2, 0.066, 0, -0.06).box(t - 0.002, 0.02, 0.102, '#e2b84a', x + t / 2, 0.05 + k * 0.25 + H * 0.75, 0.066, 0, -0.06); x += t; }
    }
  } },
  keys: { w: 0.62, h: 0.46, d: 0.05, t: 1040, lo: 1.35, hi: 1.7, draw: ({ s, r }) => {
    s.box(0.6, 0.42, 0.02, pick(r, [WOOD[1], '#2b3560', '#7a1f33']), 0, 0.23, 0.012).box(0.6, 0.05, 0.024, '#f0e4c8', 0, 0.41, 0.012);
    for (let i = 0; i < 12; i++) {
      const [x, y] = [((i % 6) - 2.5) * 0.094, i < 6 ? 0.36 : 0.2]; const c = i % 3 ? STEEL : GOLD; s.box(0.01, 0.01, 0.026, INK, x, y, 0.03);
      if (r() < 0.82) s.rod(0.017, 0.006, c, x, y - 0.022, 0.034, 8, 1, HALF).box(0.008, 0.055, 0.006, c, x, y - 0.06, 0.034).box(0.018, 0.01, 0.006, c, x + 0.007, y - 0.08, 0.034).box(0.026, 0.034, 0.008, pick(r, BRIGHT), x - 0.014, y - 0.055, 0.03, 0, 0, 0.2);
    }
  } },
  bills: { w: 0.6, h: 0.37, d: 0.13, t: 400, lo: 1.25, hi: 1.7, not: 'show', draw: ({ s, r }) => {
    s.box(0.56, 0.06, 0.024, WOOD[2], 0, 0.32, 0.014);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.19; s.rod(0.004, 0.1, INK, x, 0.3, 0.066, 4, 1, HALF);
      for (let k = 0; k < 6; k++) s.box(0.13, 0.17 + (k % 3) * 0.05, 0.004, ['#f6e9b8', '#fbfaf4', '#f3c8cc', '#cfe3f0'][Math.floor(r() * 4)], x + (r() - 0.5) * 0.024, 0.19 - (k % 3) * 0.02, 0.035 + k * 0.012, 0, 0, (r() - 0.5) * 0.26);
      s.box(0.08, 0.006, 0.005, INK, x, 0.18, 0.099).box(0.06, 0.006, 0.005, INK, x, 0.15, 0.099).box(0.008, 0.024, 0.02, INK, x, 0.3, 0.115);
    }
  } },
  slips: { w: 0.96, h: 0.74, d: 0.03, t: 20, lo: 1.15, hi: 1.6, n: 1.1, kin: 'board', draw: (o) => { o.s.box(0.94, 0.71, 0.014, WOOD[2], 0, 0.37, 0.009); o.cards.put('slips', 0, 0.37, 0.018, 0.92, 0.69); } },
  chalk: { w: 0.9, h: 0.92, d: 0.07, t: 80, lo: 1.05, hi: 1.6, n: 2.2, kin: 'board', only: Object.keys(BOARDS).join(' '), draw: (o) => {
    const { s, r } = o;
    s.box(0.88, 0.88, 0.018, WOOD[2], 0, 0.47, 0.011).box(0.7, 0.02, 0.05, WOOD[1], 0, 0.022, 0.036).box(0.1, 0.035, 0.04, '#a8283a', -0.2, 0.05, 0.036).box(0.05, 0.012, 0.012, WHITE, 0.08, 0.038, 0.04, 0.3).box(0.04, 0.012, 0.012, '#f3b0a0', 0.17, 0.038, 0.036, -0.2);
    o.cards.put(BOARDS[o.type], 0, 0.47, 0.022, 0.86, 0.86, { roll: (r() - 0.5) * 0.02 });
  } },
  pegs: { w: 1.24, h: 0.88, d: 0.27, t: 1140, lo: 0.95, hi: 1.25, n: 2, kin: 'coat', draw: ({ s, r }) => {
    s.box(1.04, 0.08, 0.022, pick(r, WOOD), 0, 0.78, 0.013);
    const all = Object.values(HUNG); const from = Math.floor(r() * 8);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.25; s.rod(0.01, 0.1, WOOD[2], x, 0.785, 0.066, 6, 1, HALF).rod(0.018, 0.014, WOOD[2], x, 0.785, 0.118, 8, 1, HALF); all[(from + i * 3) % 8](s, x, 0.77, r); }
  } },
  raincoat: { w: 0.66, h: 1.14, d: 0.13, t: 240, lo: 0.85, hi: 1.15, n: 0.8, kin: 'coat', draw: ({ s, r }) => raincoat(s, r) },
  sweater: { w: 0.62, h: 0.62, d: 0.12, t: 180, lo: 1.25, hi: 1.6, n: 0.8, kin: 'coat', draw: ({ s, r }) => { s.rod(0.008, 0.1, INK, 0, 0.6, 0.052, 5, 1, HALF); HUNG.sweater(s, 0, 0.6, r); } },
  brolly: { w: 0.2, h: 0.8, d: 0.12, t: 140, lo: 1.1, hi: 1.5, n: 0.7, kin: 'coat', draw: ({ s, r }) => { s.rod(0.008, 0.08, INK, 0.02, 0.76, 0.042, 5, 1, HALF); HUNG.umbrella(s, 0, 0.75, r); } },
  extinguisher: { w: 0.3, h: 0.86, d: 0.2, t: 280, lo: 0.75, hi: 1.15, n: 1.1, kin: 'red', draw: ({ s }) => {
    s.rod(0.08, 0.4, '#c8202c', 0, 0.23, 0.1, 12).rod(0.08, 0.05, '#c8202c', 0, 0.455, 0.1, 12, 0.45).rod(0.03, 0.05, INK, 0, 0.5, 0.1, 8).box(0.13, 0.016, 0.03, INK, 0.03, 0.535, 0.1, 0, 0, 0.2).box(0.12, 0.014, 0.03, INK, 0.03, 0.51, 0.1).box(0.016, 0.3, 0.016, INK, -0.095, 0.36, 0.11, 0, 0, -0.06)
      .rod(0.014, 0.09, INK, -0.105, 0.18, 0.11, 6, 1.3).box(0.1, 0.13, 0.006, WHITE, 0.01, 0.26, 0.18).box(0.08, 0.02, 0.008, '#c8202c', 0.01, 0.29, 0.18).box(0.18, 0.02, 0.03, '#5f666a', 0, 0.38, 0.014);
    s.box(0.22, 0.22, 0.01, '#c8202c', 0, 0.73, 0.008).box(0.05, 0.1, 0.014, WHITE, 0, 0.71, 0.008).box(0.03, 0.03, 0.014, WHITE, 0, 0.785, 0.008);
  } },
  aid: { w: 0.46, h: 0.4, d: 0.16, t: 80, lo: 1.3, hi: 1.65, not: 'medicine', draw: ({ s }) => { s.box(0.42, 0.34, 0.13, '#f4f6f4', 0, 0.2, 0.069).box(0.008, 0.34, 0.134, '#b8bcb8', 0.14, 0.2, 0.069).box(0.2, 0.066, 0.006, '#1f8a4a', -0.04, 0.22, 0.137).box(0.066, 0.2, 0.006, '#1f8a4a', -0.04, 0.22, 0.137).box(0.02, 0.05, 0.014, STEEL, 0.17, 0.2, 0.14).box(0.1, 0.018, 0.02, INK, 0, 0.385, 0.069); } },
  trophies: { w: 0.9, h: 0.5, d: 0.22, t: 680, lo: 1.35, hi: 2.4, draw: ({ s, r }) => { const y = shelf(s, 0.86, 0.13, 0.18); for (const [x, k] of [[-0.3, 0.9], [-0.08, 1.35], [0.14, 1.05], [0.33, 0.75]]) cup(s, x, y, 0.1, k); for (let i = 0; i < 3; i++) s.box(0.02, 0.09, 0.004, pick(r, BRIGHT), -0.2 + i * 0.2, 0.07, 0.19).rod(0.022, 0.006, GOLD, -0.2 + i * 0.2, 0.024, 0.19, 8, 1, HALF); } },
  radio: { w: 0.56, h: 0.5, d: 0.24, t: 280, lo: 1.2, hi: 2.2, n: 1.2, not: 'electronics', draw: (o) => {
    const { s, r } = o; const y = shelf(s, 0.52, 0.12, 0.2);
    s.box(0.42, 0.22, 0.13, pick(r, ['#7a4a2a', '#a8283a', '#2f4a5a', '#d9c9a0']), 0, y + 0.11, 0.1).box(0.2, 0.16, 0.006, '#cdb68a', -0.09, y + 0.115, 0.168);
    for (let i = 0; i < 6; i++) s.box(0.2, 0.004, 0.009, WOOD[2], -0.09, y + 0.05 + i * 0.026, 0.168);
    s.box(0.15, 0.05, 0.006, INK, 0.115, y + 0.165, 0.168).rod(0.024, 0.02, '#e8dcc0', 0.08, y + 0.07, 0.174, 10, 1, HALF).rod(0.024, 0.02, '#e8dcc0', 0.15, y + 0.07, 0.174, 10, 1, HALF).rod(0.003, 0.17, STEEL, 0.215, y + 0.27, 0.1, 4, 1, 0, -0.3);
    o.glow(0.13, 0.03, 0.003, '#ffd98a', 0.115, y + 0.165, 0.173).glow(0.004, 0.03, 0.003, '#e8362c', 0.09, y + 0.165, 0.175);
  } },
  screen: { w: 0.86, h: 0.62, d: 0.2, t: 80, lo: 1.55, hi: 2.4, n: 1.3, kin: 'tv', not: 'electronics', draw: (o) => {
    o.s.box(0.8, 0.48, 0.05, INK, 0, 0.36, 0.075).box(0.16, 0.16, 0.05, '#5f666a', 0, 0.36, 0.026).box(0.24, 0.05, 0.14, '#3a3f44', 0.1, 0.07, 0.08).box(0.34, 0.012, 0.17, '#8d9296', 0.1, 0.038, 0.087).box(0.012, 0.1, 0.012, INK, -0.05, 0.09, 0.02);
    o.glow(0.01, 0.01, 0.004, '#5af08a', 0.02, 0.07, 0.152); film(o, 0, 0.365, 0.102, 0.76);
  } },
  thermos: { w: 0.72, h: 0.52, d: 0.22, t: 440, lo: 1.1, hi: 2.1, not: 'cycle tyre fuel', draw: ({ s, r }) => {
    const y = shelf(s, 0.68, 0.12, 0.19); const c = pick(r, BRIGHT);
    s.rod(0.055, 0.27, c, -0.22, y + 0.135, 0.1, 12).rod(0.058, 0.02, STEEL, -0.22, y + 0.04, 0.1, 12).rod(0.05, 0.07, STEEL, -0.22, y + 0.305, 0.1, 12, 0.8).box(0.016, 0.14, 0.03, INK, -0.155, y + 0.16, 0.1);
    for (let i = 0; i < 4; i++) s.rod(0.03, 0.06, WHITE, -0.06 + (i % 2) * 0.09, y + 0.03 + Math.floor(i / 2) * 0.05, 0.1, 9, 1.25).box(0.012, 0.03, 0.02, WHITE, -0.018 + (i % 2) * 0.09, y + 0.035 + Math.floor(i / 2) * 0.05, 0.1);
    s.box(0.14, 0.16, 0.12, pick(r, BRIGHT), 0.22, y + 0.08, 0.1).box(0.144, 0.05, 0.124, '#f0d890', 0.22, y + 0.08, 0.1).box(0.146, 0.018, 0.126, STEEL, 0.22, y + 0.165, 0.1);
  } },
  posters: { w: 1.02, h: 0.68, d: 0.025, t: 100, lo: 1.15, hi: 2.2, n: 1.6, kin: 'poster', draw: (o) => {
    const from = Math.floor(o.r() * 12);
    for (let i = 0; i < 3; i++) { const [x, y, t] = [(i - 1) * 0.335, 0.34 + (o.r() - 0.5) * 0.1, (o.r() - 0.5) * 0.1]; o.cards.put(SHEETS[(from + i * 5) % 12], x, y, 0.009 + i * 0.003, 0.31, 0.44, { roll: t }); for (const e of [-1, 1]) o.s.box(0.06, 0.026, 0.004, '#e6d9a8', x + e * 0.14, y + 0.215, 0.018, 0, 0, e * 0.7); }
  } },
  sign: { w: 0.72, h: 0.42, d: 0.03, t: 40, lo: 1.5, hi: 2.7, n: 1.5, kin: 'sign', draw: (o) => { o.s.box(0.68, 0.35, 0.012, INK, 0, 0.2, 0.008).box(0.012, 0.06, 0.012, INK, 0, 0.39, 0.01); o.cards.put(pick(o.r, SIGNS[o.type] ?? (['price', 'smile', 'smoke', 'hello', 'coins', 'spit'] as const)), 0, 0.2, 0.017, 0.66, 0.33); } },
  awards: { w: 1.06, h: 0.42, d: 0.05, t: 60, lo: 1.5, hi: 2.6, only: 'fine show barber tailor sweets bakery saree', kin: 'award', draw: (o) => { const c = pick(o.r, FRAMES); for (let i = 0; i < 3; i++) framed(o, 'award', (i - 1) * 0.35, 0.21, 0.25, 0.31, c); } },
  breeze: { w: 0.5, h: 0.6, d: 0.36, t: 620, lo: 1.65, hi: 2.4, not: 'jewel', kin: 'fan', draw: ({ s, r }) => {
    const c = pick(r, ['#2d6aa8', '#e8e2d2', INK, '#3f8a52']);
    s.box(0.12, 0.2, 0.05, c, 0, 0.12, 0.028).box(0.04, 0.26, 0.04, c, 0, 0.24, 0.07, 0, 0.3).rod(0.05, 0.12, c, 0, 0.34, 0.17, 10, 1, HALF).rod(0.04, 0.02, c, 0, 0.34, 0.33, 10, 1, HALF);
    for (const z of [0.23, 0.32]) hoop(s, 0, 0.34, z, 0.22, STEEL, 16, 0.008);
    for (let i = 0; i < 6; i++) s.box(0.43, 0.005, 0.005, STEEL, 0, 0.34, 0.32, 0, 0, (i * Math.PI) / 6);
    for (let i = 0; i < 3; i++) s.box(0.1, 0.17, 0.008, '#c9d8e0', Math.sin(i * 2.094) * 0.1, 0.34 + Math.cos(i * 2.094) * 0.1, 0.27, 0, 0.18, -i * 2.094);
  } },
  meter: { w: 0.62, h: 0.94, d: 0.13, t: 240, lo: 1.25, hi: 1.7, n: 1.2, kin: 'meter', draw: (o) => {
    const { s } = o;
    s.box(0.56, 0.46, 0.022, WOOD[0], 0, 0.25, 0.013).box(0.2, 0.28, 0.08, '#d8d4c8', -0.14, 0.27, 0.06).box(0.13, 0.08, 0.006, INK, -0.14, 0.32, 0.102).box(0.1, 0.02, 0.006, '#8d9296', -0.14, 0.22, 0.102).box(0.13, 0.17, 0.06, INK, 0.07, 0.33, 0.05).box(0.03, 0.08, 0.05, '#c8202c', 0.07, 0.34, 0.095, 0, 0.4);
    for (let i = 0; i < 3; i++) s.box(0.045, 0.08, 0.04, WHITE, 0.18 + (i - 1) * 0.055, 0.16, 0.04).box(0.02, 0.03, 0.02, INK, 0.18 + (i - 1) * 0.055, 0.16, 0.062);
    s.box(0.012, 0.46, 0.012, INK, -0.14, 0.7, 0.012).box(0.012, 0.46, 0.012, '#c8202c', 0.07, 0.7, 0.012).box(0.21, 0.012, 0.012, INK, -0.035, 0.5, 0.014).box(0.012, 0.2, 0.012, INK, 0.235, 0.32, 0.012);
    o.glow(0.012, 0.012, 0.004, '#ff4a3a', -0.09, 0.4, 0.103).glow(0.09, 0.03, 0.003, '#b8e8a0', -0.145, 0.322, 0.106);
  } },
  incense: { w: 0.56, h: 0.72, d: 0.26, t: 940, lo: 1.35, hi: 1.75, n: 1.6, kin: 'lamp', draw: (o) => {
    const { s, cards } = o; const y = shelf(s, 0.5, 0.12, 0.23, '#a8283a');
    s.box(0.44, 0.44, 0.014, '#8c1d18', 0, y + 0.24, 0.011).box(0.46, 0.03, 0.02, '#e2b84a', 0, y + 0.46, 0.013).box(0.46, 0.02, 0.02, '#e2b84a', 0, y + 0.02, 0.013);
    cards.put('star', 0, y + 0.25, 0.02, 0.34, 0.34); marigolds(s, -0.22, y + 0.47, 0.22, y + 0.47, 0.1, 0.05);
    for (const e of [-1, 1]) marigolds(s, e * 0.235, y + 0.46, e * 0.235, y + 0.12, 0, 0.045);
    s.rod(0.03, 0.02, GOLD, -0.1, y + 0.01, 0.15, 8).rod(0.036, 0.03, GOLD, -0.1, y + 0.035, 0.15, 10, 1.4).rod(0.03, 0.05, GOLD, 0.11, y + 0.025, 0.15, 8, 0.7);
    for (const e of [-1, 0, 1]) { s.box(0.004, 0.16, 0.004, '#5d3f28', 0.11 + e * 0.012, y + 0.12, 0.15, 0, 0, -e * 0.12); o.glow(0.007, 0.012, 0.007, '#ff5a2a', 0.11 + e * 0.022, y + 0.2, 0.15); }
    o.flame(-0.1, y + 0.045, 0.15, 0.9); for (let i = 0; i < 3; i++) s.box(0.04, 0.03, 0.04, MARIGOLD[i], -0.02 + i * 0.03, y + 0.016, 0.19, i);
    smoke(o, 0.11, y + 0.21, 0.15, 0.42, 0.7);
  } },
  garland: { w: 1.52, h: 0.48, d: 0.08, t: 880, lo: 1.95, hi: 2.9, n: 1.2, kin: 'garland', draw: ({ s, r }) => {
    const leafy = r() < 0.5;
    for (const e of [-1, 1]) { marigolds(s, e * 0.72, 0.4, 0, 0.4, 0.16, 0.035); marigolds(s, e * 0.72, 0.4, e * 0.72, 0.06, 0, 0.035); }
    marigolds(s, 0, 0.4, 0, 0.1, 0, 0.045);
    if (leafy) for (let i = 0; i < 11; i++) s.box(0.045, 0.15, 0.008, i % 2 ? '#3f7a3a' : '#5a9a48', (i - 5) * 0.13, 0.33 - Math.abs(Math.sin(i * 0.57)) * 0.1, 0.018, 0, 0, (r() - 0.5) * 0.3); else for (let i = 0; i < 5; i++) s.box(0.09, 0.09, 0.02, BRIGHT[(i * 3) % 10], (i - 2) * 0.34, 0.4, 0.055, 0, 0, 0.785).box(0.05, 0.05, 0.024, '#f0d04a', (i - 2) * 0.34, 0.4, 0.056);
  } },
  bats: { w: 0.58, h: 0.78, d: 0.12, t: 780, lo: 1.1, hi: 1.6, only: 'gift books clothes shoes barber mobile photo fuel chai cycle mart tailor', kin: 'sport', draw: ({ s, r }) => {
    const cricket = r() < 0.5;
    for (const e of [-1, 1]) {
      const at = (k: number): [number, number] => [Math.sin(e * 0.55) * k, 0.42 + Math.cos(0.55) * k];
      if (cricket) {
        const [[a, b], [c, d]] = [at(-0.16), at(0.28)];
        s.box(0.11, 0.5, 0.03, '#e6cc96', a, b, 0.024 + (e > 0 ? 0.034 : 0), 0, 0, -e * 0.55).box(0.06, 0.1, 0.032, '#c8362c', a, b, 0.025 + (e > 0 ? 0.034 : 0), 0, 0, -e * 0.55).rod(0.016, 0.28, '#2d4a78', c * 0.92, d - 0.03, 0.024 + (e > 0 ? 0.034 : 0), 7, 1, 0, -e * 0.55);
      } else {
        const [[a, b], [c, d]] = [at(0.25), at(-0.17)]; hoop(s, a, b, 0.024 + (e > 0 ? 0.02 : 0), 0.12, e > 0 ? '#c8362c' : '#2d6aa8', 14, 0.014);
        for (let i = -2; i <= 2; i++) s.box(0.004, 0.21, 0.003, WHITE, a + i * 0.036, b, 0.024 + (e > 0 ? 0.02 : 0)).box(0.21, 0.004, 0.003, WHITE, a, b + i * 0.036, 0.024 + (e > 0 ? 0.02 : 0));
        s.rod(0.008, 0.6, INK, c, d, 0.024 + (e > 0 ? 0.02 : 0), 6, 1, 0, -e * 0.55);
      }
    }
    if (cricket) s.ball(0.04, '#c8202c', 0, 0.12, 0.05).box(0.082, 0.008, 0.02, WHITE, 0, 0.12, 0.08); else s.rod(0.012, 0.06, WHITE, 0, 0.14, 0.04, 8, 3).ball(0.014, '#c8362c', 0, 0.105, 0.04);
  } },
  dholak: { w: 0.62, h: 0.74, d: 0.32, t: 660, lo: 1.1, hi: 1.5, n: 0.8, not: 'show medicine rough', kin: 'music', draw: ({ s, r }) => {
    const c = pick(r, ['#a8502c', '#c8362c', '#8f5a32', '#d98f2b']);
    for (const e of [-1, 1]) s.rod(0.135, 0.24, c, e * 0.12, 0.17, 0.15, 14, 0.82, 0, -e * HALF).rod(0.115, 0.016, '#f0e6d0', e * 0.246, 0.17, 0.15, 14, 1, 0, HALF).rod(0.05, 0.02, INK, e * 0.248, 0.17, 0.15, 10, 1, 0, HALF);
    for (let i = 0; i < 9; i++) { const a = i * 0.698; for (const e of [-1, 1]) s.box(0.25, 0.007, 0.007, WHITE, e * 0.12, 0.17 + Math.sin(a) * 0.131, 0.15 + Math.cos(a) * 0.131, 0, 0, 0); }
    s.rod(0.14, 0.03, '#f0d04a', 0, 0.17, 0.15, 14, 1, 0, HALF);
    for (const e of [-1, 1]) s.box(0.03, 0.46, 0.012, '#c8362c', e * 0.12, 0.5, 0.06, 0, 0, e * 0.5);
    s.rod(0.01, 0.07, INK, 0, 0.71, 0.036, 6, 1, HALF);
  } },
  creeper: { w: 1.1, h: 0.9, d: 0.16, t: 560, lo: 1.1, hi: 1.75, n: 1.4, kin: 'plant', draw: ({ s, r }) => {
    const e = r() < 0.5 ? 1 : -1;
    s.rod(0.04, 0.16, pick(r, ['#5f8f6a', '#7a4a2a', '#a8c8d0']), e * -0.4, 0.1, 0.07, 9).rod(0.02, 0.05, '#c8d8dc', e * -0.4, 0.2, 0.07, 8).box(0.1, 0.012, 0.09, INK, e * -0.4, 0.014, 0.05).box(0.006, 0.12, 0.006, INK, e * -0.4, 0.17, 0.02);
    swag(e * -0.4, 0.22, e * 0.48, 0.74, -0.1, 14, (x, y, i) => { s.box(0.075, 0.012, 0.012, '#4a7a35', x, y, 0.02, 0, 0, e * 0.55); s.box(0.085, 0.085, 0.008, i % 3 ? '#5a9a48' : '#8cc05a', x, y + (i % 2 ? 0.05 : -0.05), 0.03 + (i % 3) * 0.014, 0.2, 0.3, 0.785); });
    for (let i = 0; i < 5; i++) s.box(0.07, 0.07, 0.008, i % 2 ? '#5a9a48' : '#7fb84a', e * (0.46 + Math.sin(i) * 0.03), 0.66 - i * 0.09, 0.035, 0.2, 0.2, 0.785);
    s.box(0.01, 0.4, 0.01, '#4a7a35', e * 0.46, 0.5, 0.02);
  } },
  handfans: { w: 1, h: 0.56, d: 0.05, t: 120, lo: 1.3, hi: 2.4, only: 'food grain cloth rough books gift', kin: 'craft', draw: (o) => {
    const { s, r, cards } = o;
    for (let i = 0; i < 3; i++) { const [x, c, t] = [(i - 1) * 0.33, pick(r, ['#c8362c', '#2d6aa8', '#3f8a52', '#d14f7c']), (r() - 0.5) * 0.3]; s.rod(0.012, 0.42, CANE, x + 0.125, 0.22, 0.016, 6, 1, 0, t * 0.3).box(0.25, 0.26, 0.012, c, x - 0.01, 0.4, 0.02, 0, 0, t * 0.3); cards.put(i % 2 ? 'patch' : 'weave', x - 0.01, 0.4, 0.029, 0.2, 0.21, { roll: t * 0.3, part: [0.5, 0.5] }); }
  } },
  trays: { w: 1.04, h: 0.5, d: 0.1, t: 120, lo: 1.35, hi: 2.4, only: 'food grain utensils tailor rough', kin: 'craft', draw: ({ s, cards, r }) => {
    for (const e of [-1, 1]) {
      const t = (r() - 0.5) * 0.2;
      s.box(0.42, 0.38, 0.014, '#8a6a34', e * 0.26, 0.25, 0.012, 0, 0, t).box(0.44, 0.03, 0.06, '#a8283a', e * 0.26 - Math.sin(t) * 0.19, 0.25 + Math.cos(t) * 0.19, 0.035, 0, 0, t);
      for (const k of [-1, 1]) s.box(0.025, 0.38, 0.05, '#a8824a', e * 0.26 + k * 0.205 * Math.cos(t), 0.25 + k * 0.205 * Math.sin(t), 0.03, 0, 0, t);
      cards.put('weave', e * 0.26, 0.25, 0.021, 0.38, 0.35, { roll: t }); if (e > 0) cards.put('round', e * 0.26, 0.25, 0.024, 0.26, 0.26);
    }
  } },
  kites: { w: 1.08, h: 0.86, d: 0.1, t: 260, lo: 1.3, hi: 2.3, only: 'gift books kirana mart barber tailor clothes photo mobile cycle', kin: 'sport', draw: ({ s, r }) => {
    for (const e of [-1, 1]) {
      const [c, b, y] = [pick(r, BRIGHT), pick(r, BRIGHT), 0.5 + e * 0.08];
      s.box(0.34, 0.34, 0.006, c, e * 0.26, y, 0.012, 0, 0, 0.785).box(0.17, 0.17, 0.008, b, e * 0.26, y + 0.12, 0.013, 0, 0, 0.785).box(0.008, 0.48, 0.008, CANE, e * 0.26, y, 0.02).box(0.42, 0.008, 0.008, CANE, e * 0.26, y + 0.03, 0.02);
      for (let i = 0; i < 3; i++) s.box(0.05, 0.05, 0.006, i % 2 ? c : b, e * 0.26 + Math.sin(i * 1.6) * 0.02, y - 0.28 - i * 0.05, 0.012, 0, 0, 0.785);
    }
    s.rod(0.045, 0.12, pick(r, BRIGHT), 0, 0.1, 0.045, 10, 1, 0, HALF).rod(0.01, 0.28, CANE, 0, 0.1, 0.045, 6, 1, 0, HALF);
  } },
  curtain: { w: 1.02, h: 2.12, d: 0.12, t: 1580, lo: 0, hi: 0, n: 2, kin: 'door', draw: ({ s, r }) => {
    s.box(0.88, 2.02, 0.014, '#2a2420', 0, 1.01, 0.009).box(0.98, 0.07, 0.06, WOOD[2], 0, 2.06, 0.032);
    for (const e of [-1, 1]) s.box(0.06, 2.03, 0.06, WOOD[2], e * 0.46, 1.015, 0.032);
    s.rod(0.012, 0.94, GOLD, 0, 1.94, 0.085, 7, 1, 0, HALF);
    if (r() < 0.3) { const [a, b] = [pick(r, BRIGHT), pick(r, BRIGHT)]; for (let i = 0; i < 17; i++) for (let k = 0; k < 7; k++) s.box(0.018, 0.2, 0.018, (i + k) % 3 ? a : b, (i - 8) * 0.05, 1.82 - k * 0.235, 0.085 + (i % 2) * 0.01, 0.4); return; }
    const [c, edge, open] = [pick(r, CLOTHS), pick(r, ['#e8c65a', '#f0ece2', '#23262a']), r() < 0.5];
    for (let i = 0; i < 9; i++) { const [x, t] = [open ? (i < 5 ? -0.4 + i * 0.062 : 0.4 - (i - 5) * 0.075) : (i - 4) * 0.098, i % 2 ? 0.078 : 0.094]; s.box(open ? 0.07 : 0.1, 1.78, 0.022, c, x, 1.03, t).box(open ? 0.071 : 0.101, 0.06, 0.024, edge, x, 0.2, t).box(open ? 0.071 : 0.101, 0.03, 0.024, edge, x, 0.3, t); }
    if (!open) for (let i = 0; i < 24; i++) s.box(0.05, 0.05, 0.004, edge, ((i % 4) - 1.5) * 0.2 + (Math.floor(i / 4) % 2) * 0.09 - 0.045, 0.5 + Math.floor(i / 4) * 0.24, 0.107, 0, 0, 0.785);
  } },
  window: { w: 1.1, h: 1.12, d: 0.13, t: 300, lo: 1.05, hi: 1.35, n: 0.9, kin: 'window', draw: (o) => {
    const { s, r, q, at } = o;
    if (!o.spare()) { s.box(0.92, 0.92, 0.012, '#9fc4d8', 0, 0.56, 0.009); for (const e of [-1, 1]) s.box(0.08, 1.08, 0.07, WOOD[2], e * 0.5, 0.56, 0.037).box(1.08, 0.08, 0.07, WOOD[2], 0, 0.56 + e * 0.5, 0.037).box(0.018, 0.92, 0.02, INK, e * 0.16, 0.56, 0.03); }
    else q.f.window(at.turn > 0 ? 'left' : at.turn < 0 ? 'right' : 'back', at.turn ? at.z : at.x, at.y + 0.56, 0.92, 0.92, 4, pick(r, ['#6d5138', '#3f6b5a', '#2d5a8a', '#8a8478']));
    const c = pick(r, CLOTHS);
    s.rod(0.008, 0.98, STEEL, 0, 0.6, 0.112, 5, 1, 0, HALF);
    for (let i = 0; i < 10; i++) s.box(0.1, 0.44, 0.012, i % 2 ? c : '#f0ece2', (i - 4.5) * 0.095, 0.37, 0.108 + (i % 2) * 0.01);
  } },
  ledgers: { w: 0.76, h: 0.48, d: 0.24, t: 340, lo: 1.15, hi: 2.2, only: 'grain jewel cloth hardware utensils furniture medicine cycle tyre', draw: ({ s, r }) => {
    const y = shelf(s, 0.72, 0.12, 0.2);
    for (let i = 0; i < 6; i++) { const H = 0.24 + r() * 0.05; s.box(0.05, H, 0.15, i % 3 === 2 ? '#8c1d18' : '#b8262c', -0.3 + i * 0.056, y + H / 2, 0.1, 0, 0, i === 5 ? 0.2 : 0).box(0.052, 0.05, 0.152, '#f0d890', -0.3 + i * 0.056, y + H * 0.7, 0.1, 0, 0, i === 5 ? 0.2 : 0); }
    for (let k = 0; k < 4; k++) s.box(0.24, 0.036, 0.16, k % 2 ? '#8c1d18' : '#b8262c', 0.2, y + 0.02 + k * 0.04, 0.1, (r() - 0.5) * 0.14).box(0.244, 0.008, 0.02, WHITE, 0.2, y + 0.02 + k * 0.04, 0.1);
    s.rod(0.026, 0.07, '#2d6aa8', 0.2, y + 0.2, 0.1, 8).box(0.008, 0.12, 0.008, INK, 0.205, y + 0.27, 0.1, 0, 0, 0.2);
  } },
  hampers: { w: 1.02, h: 0.56, d: 0.2, t: 1300, lo: 1.35, hi: 2.4, only: 'food grain rough utensils', kin: 'craft', draw: ({ s, r }) => {
    for (const [x, y, R] of [[-0.31, 0.3, 0.19], [0.06, 0.26, 0.15], [0.36, 0.32, 0.13]]) { const c = pick(r, [CANE, '#b98a4a', '#a8743a']); s.rod(R * 0.68, 0.14, c, x, y, 0.08, 14, 1.42, HALF).rod(R * 0.9, 0.012, '#5d4020', x, y, 0.147, 14, 1, HALF); hoop(s, x, y, 0.152, R * 0.97, '#7a5a2c', 14, 0.018); hoop(s, x, y, 0.155, R * 0.55, '#8a6a34', 10, 0.008); s.box(0.012, 0.06, 0.012, INK, x, y + R + 0.03, 0.03); }
  } },
  charging: { w: 0.6, h: 0.72, d: 0.1, t: 280, lo: 1.05, hi: 1.45, not: 'jewel grain', only: 'food barber mobile electronics rough photo gift books tailor kirana', draw: (o) => {
    const { s, r } = o; s.box(0.5, 0.12, 0.05, WHITE, 0, 0.62, 0.028);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.13; s.box(0.05, 0.06, 0.055, i % 2 ? INK : '#d8d4c8', x, 0.61, 0.05).box(0.006, 0.26, 0.006, i % 2 ? INK : WHITE, x + 0.02, 0.46, 0.055, 0, 0, 0.1).box(0.075, 0.15, 0.016, pick(r, ['#17181a', '#2b3560', '#a8283a', '#e8e2d2']), x, 0.27, 0.05, 0, -0.12); o.glow(0.062, 0.12, 0.003, ['#7fc8f0', '#3a4a5a', '#8ae0a0', '#f0c878'][Math.floor(r() * 4)], x, 0.273, 0.062); }
    s.box(0.56, 0.1, 0.06, pick(r, CLOTHS), 0, 0.17, 0.045).box(0.56, 0.02, 0.064, '#f0d890', 0, 0.215, 0.045).box(0.56, 0.3, 0.012, '#d8cdb0', 0, 0.26, 0.012);
    o.glow(0.012, 0.012, 0.004, '#ff4a3a', 0.23, 0.65, 0.056);
  } },
  towels: { w: 0.92, h: 0.72, d: 0.12, t: 220, lo: 1, hi: 1.45, only: 'food barber tailor medicine utensils', n: 1.2, draw: ({ s, r }) => {
    s.rod(0.012, 0.88, STEEL, 0, 0.66, 0.07, 7, 1, 0, HALF); for (const e of [-1, 1]) s.box(0.03, 0.05, 0.07, '#8d9296', e * 0.41, 0.66, 0.036);
    for (let i = 0; i < 3; i++) { const [x, c, L] = [(i - 1) * 0.27, pick(r, BRIGHT), 0.44 + r() * 0.16]; s.box(0.22, L, 0.034, WHITE, x, 0.67 - L / 2, 0.07); for (const k of [0.08, 0.13, 0.2]) s.box(0.222, k < 0.18 ? 0.018 : 0.04, 0.037, c, x, 0.67 - L + k, 0.07); }
  } },
  guitar: { w: 0.42, h: 1.06, d: 0.13, t: 380, lo: 1, hi: 1.45, n: 0.9, only: 'photo gift barber mobile electronics books clothes bakery diner', kin: 'music', draw: ({ s, r }) => {
    const c = pick(r, ['#c98a3a', '#8c2a1f', '#23262a', '#e0b060']);
    s.rod(0.17, 0.08, c, 0, 0.19, 0.055, 16, 1, HALF).rod(0.13, 0.08, c, 0, 0.4, 0.055, 14, 1, HALF).box(0.2, 0.16, 0.08, c, 0, 0.3, 0.055).rod(0.05, 0.084, '#17120f', 0, 0.36, 0.055, 12, 1, HALF).box(0.12, 0.025, 0.09, '#17120f', 0, 0.15, 0.055).box(0.045, 0.48, 0.03, '#3a2618', 0, 0.68, 0.09).box(0.07, 0.13, 0.03, '#3a2618', 0, 0.965, 0.085);
    for (let i = 0; i < 6; i++) s.box(0.003, 0.78, 0.003, '#e8e2d2', (i - 2.5) * 0.0065, 0.54, 0.108).box(0.02, 0.012, 0.02, STEEL, i % 2 ? 0.044 : -0.044, 0.93 + Math.floor(i / 2) * 0.035, 0.085);
  } },
  ropes: { w: 0.98, h: 0.62, d: 0.14, t: 1500, lo: 1.2, hi: 2.2, only: 'rough grain show', draw: ({ s, r }) => {
    const cs = [CANE, '#2d6aa8', '#e8e2d2', '#c8362c', '#3f8a52', INK]; const from = Math.floor(r() * 6);
    for (let i = 0; i < 3; i++) { const [x, c] = [(i - 1) * 0.32, cs[(from + i) % 6]]; for (let k = 0; k < 3; k++) hoop(s, x, 0.36 - k * 0.008, 0.03 + k * 0.026, 0.13 - (k % 2) * 0.012, c, 12, 0.022); s.box(0.02, 0.13, 0.09, c, x, 0.47, 0.06).rod(0.01, 0.13, INK, x, 0.5, 0.068, 6, 1, HALF).box(0.02, 0.22, 0.02, c, x + 0.05, 0.15, 0.05, 0, 0, 0.15); }
  } },
  sound: { w: 0.36, h: 0.58, d: 0.28, t: 200, lo: 1.8, hi: 2.7, n: 0.8, kin: 'sound', draw: (o) => {
    o.s.box(0.32, 0.5, 0.2, '#26292c', 0, 0.29, 0.15, 0, 0.12).box(0.1, 0.1, 0.06, '#5f666a', 0, 0.29, 0.032).rod(0.11, 0.02, '#55595e', 0, 0.2, 0.243, 14, 1, HALF + 0.12).rod(0.075, 0.024, '#17181a', 0, 0.2, 0.246, 12, 1, HALF + 0.12).rod(0.05, 0.02, '#8d9296', 0, 0.42, 0.269, 10, 1, HALF + 0.12);
    o.glow(0.012, 0.012, 0.006, '#5ab0ff', 0.12, 0.32, 0.258);
  } },
  niche: { w: 0.52, h: 0.7, d: 0.13, t: 660, lo: 1.15, hi: 1.55, only: 'food grain rough cloth utensils', kin: 'lamp', draw: (o) => {
    const { s } = o;
    s.box(0.42, 0.42, 0.012, '#e8dcc4', 0, 0.26, 0.008).rod(0.21, 0.012, '#e8dcc4', 0, 0.46, 0.008, 16, 1, HALF).box(0.32, 0.38, 0.014, '#4a2f22', 0, 0.26, 0.009).rod(0.16, 0.014, '#4a2f22', 0, 0.45, 0.009, 16, 1, HALF).box(0.44, 0.03, 0.07, '#b5643c', 0, 0.045, 0.037);
    for (let i = 0; i < 13; i++) { const a = (i / 12) * Math.PI; s.box(0.022, 0.022, 0.006, i % 2 ? '#c8362c' : '#3f7d55', Math.cos(a) * 0.185, 0.46 + Math.sin(a) * 0.185, 0.017, 0, 0, a); }
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) s.box(0.022, 0.022, 0.006, k % 2 ? '#c8362c' : '#3f7d55', e * 0.185, 0.1 + k * 0.08, 0.017, 0, 0, 0.785);
    s.box(0.2, 0.02, 0.12, '#b5643c', 0, 0.05, 0.061).rod(0.045, 0.03, '#a85632', 0, 0.075, 0.067, 9, 1.35);
    o.lit.rod(0.11, 0.002, '#7a4420', 0, 0.2, 0.018, 14, 1, HALF).rod(0.065, 0.002, '#b8682e', 0, 0.17, 0.02, 12, 1, HALF);
    o.flame(0, 0.09, 0.067, 1.2);
  } },
  lantern: { w: 0.3, h: 0.66, d: 0.32, t: 340, lo: 1.45, hi: 2.2, n: 1.1, kin: 'lamp', not: 'show medicine mobile', draw: (o) => {
    const { s } = o; s.box(0.02, 0.02, 0.24, INK, 0, 0.62, 0.125).box(0.05, 0.12, 0.014, INK, 0, 0.6, 0.01);
    const c = pick(o.r, ['#c8362c', '#2d6aa8', '#3f7a45', GOLD]);
    s.rod(0.085, 0.06, c, 0, 0.09, 0.2, 12, 0.9).rod(0.035, 0.03, c, 0, 0.135, 0.2, 8).rod(0.05, 0.06, c, 0, 0.33, 0.2, 10, 0.5).rod(0.03, 0.03, c, 0, 0.375, 0.2, 8).rod(0.05, 0.02, '#8d9296', 0, 0.3, 0.2, 10);
    for (const e of [-1, 1]) s.box(0.01, 0.26, 0.014, c, e * 0.085, 0.22, 0.2).box(0.008, 0.24, 0.008, INK, e * 0.045, 0.48, 0.2, 0, 0, e * 0.36);
    o.lit.rod(0.042, 0.13, '#ffe2a0', 0, 0.22, 0.2, 10, 0.8); o.glow(0.014, 0.05, 0.014, '#ff9a3a', 0, 0.21, 0.244); o.warm(0, 0.2, 0.35, 2.5);
  } },
  hello: { w: 1.44, h: 0.4, d: 0.05, t: 240, lo: 1.9, hi: 2.9, n: 1.1, kin: 'sign', draw: ({ s, r, cards }) => {
    s.box(0.74, 0.37, 0.012, GOLD, 0, 0.2, 0.008); cards.put('hello', 0, 0.2, 0.017, 0.7, 0.34);
    for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; s.box(0.05, 0.17, 0.008, BRIGHT[(i * 3 + Math.floor(r() * 2)) % 10], e * 0.54 + Math.cos(a) * 0.09, 0.14 + Math.sin(a) * 0.09, 0.012 + i * 0.001, 0, 0, a - HALF); }
  } },
  helmets: { w: 0.96, h: 0.44, d: 0.28, t: 460, lo: 1.4, hi: 2.3, only: 'rough bikeshow barber fuel dhaba chai mobile', kin: 'coat', draw: ({ s, r }) => { s.box(0.9, 0.07, 0.022, WOOD[1], 0, 0.38, 0.013); for (let i = 0; i < 3; i++) { s.rod(0.01, 0.1, INK, (i - 1) * 0.31, 0.38, 0.06, 6, 1, HALF); HUNG.helmet(s, (i - 1) * 0.31, 0.35, r); } } },
  cage: { w: 0.42, h: 0.86, d: 0.42, t: 1300, lo: 1.35, hi: 1.75, n: 1.3, not: 'medicine show', kin: 'bird', draw: (o) => {
    const { s, r, q, at } = o;
    s.box(0.024, 0.024, 0.24, INK, 0, 0.83, 0.124).box(0.05, 0.14, 0.014, INK, 0, 0.79, 0.01).box(0.006, 0.12, 0.006, INK, 0, 0.77, 0.22).rod(0.17, 0.03, WOOD[1], 0, 0.05, 0.22, 14);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; s.box(0.005, 0.42, 0.005, STEEL, Math.cos(a) * 0.165, 0.27, 0.22 + Math.sin(a) * 0.165); s.box(0.19, 0.005, 0.005, STEEL, Math.cos(a) * 0.085, 0.57, 0.22 + Math.sin(a) * 0.085, -a, 0, -0.95); }
    for (const y of [0.2, 0.36, 0.48]) hoop(s, 0, y, 0.22, 0.165, STEEL, 14, 0.007, true);
    s.rod(0.008, 0.3, CANE, 0, 0.2, 0.22, 5, 1, 0, HALF).rod(0.03, 0.04, '#e8e2d2', 0.09, 0.085, 0.24, 7);
    const c = pick(r, ['#4fa83a', '#4fa83a', '#e8d04a', '#5ab0d8']);
    const bird = (b: Stock): Stock => b.ball(0.044, c, 0, 0.05, 0, 1.5, 1, 1).ball(0.034, c, 0, 0.125, 0.008).rod(0.012, 0.03, '#d8302a', 0, 0.122, 0.046, 5, 0, HALF).box(0.026, 0.15, 0.012, c, 0, -0.05, -0.035, 0, 0.35).box(0.012, 0.09, 0.05, '#3a8a2e', 0.042, 0.045, -0.004, 0, 0.2).box(0.012, 0.09, 0.05, '#3a8a2e', -0.042, 0.045, -0.004, 0, 0.2).box(0.072, 0.01, 0.06, '#d14f7c', 0, 0.097, 0.004).box(0.008, 0.01, 0.01, INK, 0.026, 0.135, 0.026).box(0.008, 0.01, 0.01, INK, -0.026, 0.135, 0.026);
    if (!o.spare()) { s.at(...o.point(0, 0.22), at.turn, at.y + 0.21); bird(s); o.home(); return; }
    const m = o.put(bird(new Stock()).mesh(), 0, 0.21, 0.22);
    let [t, want] = [r() * 9, 0];
    q.f.tick((dt) => { const before = Math.floor(t / 1.7); t += dt; if (Math.floor(t / 1.7) !== before) want = Math.sin(before * 2.7) * 1.1; m.rotation.y += (at.turn + want - m.rotation.y) * Math.min(1, dt * 7); m.rotation.z = Math.max(0, Math.sin(t * 2.3) - 0.8) * Math.sin(t * 20) * 0.9; });
  } },
  plates: { w: 0.92, h: 0.7, d: 0.2, t: 1200, lo: 1.1, hi: 1.6, only: 'food utensils', n: 1.5, draw: ({ s, r }) => {
    for (const e of [-1, 1]) s.box(0.02, 0.66, 0.15, '#8d9296', e * 0.44, 0.35, 0.08);
    for (const [y, n] of [[0.06, 0], [0.36, 1]]) {
      s.box(0.88, 0.012, 0.15, '#8d9296', 0, y, 0.08).box(0.88, 0.014, 0.012, '#8d9296', 0, y + 0.09, 0.15);
      for (let i = 0; i < 7; i++) if (n) s.rod(0.034, 0.1, i % 2 ? STEEL : '#d2d6d8', (i - 3) * 0.12, y + 0.06, 0.08, 9, 1.15); else s.rod(0.115, 0.012, i % 3 ? '#d2d6d8' : '#c9973e', (i - 3) * 0.12, y + 0.13, 0.08, 14, 1, HALF, 0, 0.9).rod(0.08, 0.016, '#aeb4b8', (i - 3) * 0.12, y + 0.13, 0.08, 12, 1, HALF, 0, 0.9);
    }
    for (let i = 0; i < 4; i++) s.box(0.01, 0.1, 0.01, INK, (i - 1.5) * 0.2, 0.63, 0.1).box(0.03, 0.12, 0.01, pick(r, ['#c3c8cb', GOLD, WOOD[1]]), (i - 1.5) * 0.2, 0.56, 0.105);
  } },
  pickles: { w: 0.94, h: 0.46, d: 0.2, t: 740, lo: 1.1, hi: 2.2, only: 'food grain', n: 1.2, draw: ({ s, r }) => {
    const y = shelf(s, 0.9, 0.12, 0.17);
    for (let i = 0; i < 6; i++) { const [x, c, H] = [(i - 2.5) * 0.146, ['#a8502c', '#d98f2b', '#7a8f3a', '#8c2a1f', '#c9973e', '#5a3a22'][(i + Math.floor(r() * 3)) % 6], 0.15 + (i % 3) * 0.03]; s.rod(0.058, H, c, x, y + H / 2, 0.09, 10).rod(0.06, 0.03, '#e8e0c8', x, y + H + 0.012, 0.09, 10).rod(0.066, 0.03, i % 2 ? '#c8362c' : '#f0ece2', x, y + H + 0.036, 0.09, 8, 0.6); }
  } },
  snaps: { w: 1.4, h: 0.42, d: 0.03, t: 260, lo: 1.45, hi: 2.6, only: 'photo gift books mobile cloth barber bakery sweets', kin: 'poster', n: 1.1, draw: (o) => {
    const from = Math.floor(o.r() * 12);
    swag(-0.63, 0.38, 0.63, 0.38, 0.09, 12, (x, y, i) => { o.s.box(0.107, 0.006, 0.006, WHITE, x, y, 0.012, 0, 0, ((i - 6) / 6) * 0.28); if (i % 2 === 0 || i === 12) return; o.s.box(0.016, 0.04, 0.012, WOOD[3], x, y - 0.01, 0.014); o.cards.put(SHEETS[(from + i) % 12], x, y - 0.13, 0.012, 0.19, 0.21, { roll: (o.r() - 0.5) * 0.14 }); });
  } },
  pockets: { w: 0.5, h: 0.74, d: 0.13, t: 220, lo: 1, hi: 1.4, only: 'barber medicine tailor photo chai books jewel show bakery diner', draw: ({ s, r, cards }) => {
    const c = pick(r, CLOTHS); s.box(0.44, 0.7, 0.012, c, 0, 0.36, 0.009).rod(0.012, 0.48, WOOD[2], 0, 0.71, 0.014, 6, 1, 0, HALF);
    for (const y of [0.14, 0.46]) { s.box(0.44, 0.17, 0.05, c, 0, y, 0.035).box(0.445, 0.024, 0.054, '#f0d890', 0, y + 0.08, 0.035); cards.put('sheet', -0.08, y + 0.14, 0.03, 0.2, 0.2, { roll: 0.06 }); s.rod(0.02, 0.26, '#dcd4be', 0.1, y + 0.1, 0.035, 7, 1, 0, -0.12).rod(0.02, 0.24, '#cfc6ae', 0.15, y + 0.09, 0.035, 7, 1, 0, -0.2); }
  } },
  quilt: { w: 1.02, h: 1.1, d: 0.06, t: 200, lo: 0.95, hi: 1.55, only: 'cloth gift furniture books tailor', kin: 'craft', n: 1.1, draw: ({ s, cards, r }) => {
    s.rod(0.014, 1.02, WOOD[2], 0, 1.05, 0.03, 7, 1, 0, HALF).box(0.92, 0.98, 0.014, pick(r, CLOTHS), 0, 0.55, 0.012);
    cards.put(r() < 0.6 ? 'patch' : 'rug', 0, 0.56, 0.021, 0.84, 0.88);
    for (let i = 0; i < 12; i++) s.box(0.02, 0.055, 0.01, '#f0ece2', (i - 5.5) * 0.077, 0.035, 0.012);
  } },
  tools: { w: 1.02, h: 0.74, d: 0.06, t: 500, lo: 1.1, hi: 1.6, only: 'rough electronics mobile bikeshow', n: 1.6, draw: ({ s, r }) => {
    s.box(1, 0.7, 0.018, pick(r, ['#c9a672', '#4a6a7a', '#e8e2d2']), 0, 0.37, 0.011);
    const [x0, c] = [-0.33, pick(r, ['#c8362c', '#e2a72e', '#2d6aa8'])];
    s.box(0.26, 0.07, 0.008, STEEL, x0 + 0.03, 0.6, 0.028, 0, 0, 0.1).box(0.08, 0.1, 0.02, c, x0 - 0.14, 0.58, 0.03, 0, 0, 0.1).box(0.022, 0.24, 0.022, WOOD[1], x0 - 0.02, 0.33, 0.03, 0, 0, 0.12).box(0.12, 0.05, 0.04, '#5f666a', x0 - 0.035, 0.46, 0.034, 0, 0, 0.12);
    for (let i = 0; i < 5; i++) s.box(0.022 + i * 0.003, 0.16 + i * 0.03, 0.01, STEEL, 0.02 + i * 0.06, 0.52, 0.026).rod(0.02 + i * 0.002, 0.012, STEEL, 0.02 + i * 0.06, 0.61 + i * 0.015, 0.026, 7, 1, HALF);
    for (let i = 0; i < 4; i++) s.rod(0.012, 0.09, BRIGHT[i], 0.02 + i * 0.07, 0.29, 0.03, 6).rod(0.004, 0.12, STEEL, 0.02 + i * 0.07, 0.185, 0.03, 4);
    for (const e of [-1, 1]) s.box(0.018, 0.17, 0.018, c, 0.4 + e * 0.022, 0.25, 0.03, 0, 0, e * 0.14).box(0.018, 0.08, 0.018, STEEL, 0.4 - e * 0.012, 0.37, 0.03, 0, 0, -e * 0.2);
  } },
  bells: { w: 0.34, h: 0.8, d: 0.12, t: 840, lo: 1.3, hi: 1.8, only: 'fine cloth food utensils', kin: 'craft', draw: ({ s, r }) => {
    s.rod(0.012, 0.3, WOOD[0], 0, 0.76, 0.06, 6, 1, 0, HALF).box(0.014, 0.014, 0.06, INK, 0, 0.77, 0.032);
    for (let i = 0; i < 3; i++) { const [x, n] = [(i - 1) * 0.11, 4 + (i % 2)]; s.box(0.006, 0.66, 0.006, '#a8283a', x, 0.42, 0.06); for (let k = 0; k < n; k++) { const y = 0.66 - k * 0.14; s.rod(0.032, 0.05, k % 2 ? GOLD : '#e2b84a', x, y, 0.06, 8, 0.4).box(0.024, 0.024, 0.024, pick(r, BRIGHT), x, y + 0.045, 0.06, 0.785).box(0.013, 0.02, 0.013, INK, x, y - 0.03, 0.06); } }
  } },
  tiffins: { w: 0.78, h: 0.5, d: 0.22, t: 860, lo: 1.15, hi: 2.2, only: 'utensils food tailor rough barber', draw: ({ s }) => {
    const y = shelf(s, 0.74, 0.12, 0.19);
    for (let i = 0; i < 3; i++) {
      const [x, n] = [(i - 1) * 0.24, 2 + (i % 2)];
      for (let k = 0; k < n; k++) s.rod(0.075, 0.08, i === 2 ? '#e2a72e' : STEEL, x, y + 0.042 + k * 0.086, 0.1, 12).rod(0.078, 0.01, '#8d9296', x, y + 0.082 + k * 0.086, 0.1, 12);
      for (const e of [-1, 1]) s.box(0.008, n * 0.086 + 0.05, 0.02, '#8d9296', x + e * 0.082, y + n * 0.043 + 0.03, 0.1);
      s.box(0.172, 0.014, 0.024, '#8d9296', x, y + n * 0.086 + 0.055, 0.1);
    }
  } },
  sling: { w: 0.4, h: 1.1, d: 0.36, t: 640, lo: 1.1, hi: 1.5, n: 1.2, kin: 'plant', not: 'rough', draw: ({ s, r }) => {
    s.box(0.02, 0.02, 0.24, INK, 0, 1.07, 0.125).box(0.05, 0.1, 0.014, INK, 0, 1.04, 0.01);
    for (let i = 0; i < 4; i++) { const a = i * HALF + 0.785; s.box(0.01, 0.62, 0.01, '#e0d0a8', Math.cos(a) * 0.055, 0.77, 0.19 + Math.sin(a) * 0.055, -a, 0, 0.18); }
    s.rod(0.08, 0.15, pick(r, ['#b5643c', '#2d6aa8', '#e8e2d2', '#c8362c']), 0, 0.42, 0.19, 12, 1.4).box(0.03, 0.16, 0.03, '#e0d0a8', 0, 0.27, 0.19);
    leaves(s, 0, 0.19, 0.44, 0.66, 0.13, 16, r, ['#3f7a3a', '#6fae4a', '#2f6a35'], 0.075);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; for (let k = 0; k < 4; k++) s.box(0.05, 0.05, 0.008, k % 2 ? '#5a9a48' : '#7fb84a', Math.cos(a) * 0.13, 0.42 - k * (0.05 + (i % 3) * 0.012), 0.19 + Math.sin(a) * 0.13, -a + HALF, 0.2, 0.785); }
  } },
  discs: { w: 1.02, h: 0.4, d: 0.04, t: 240, lo: 1.5, hi: 2.6, not: 'rough', only: 'food fine cloth utensils barber', kin: 'craft', draw: ({ s, cards, r }) => {
    const c = pick(r, ['#f4f1ea', '#23385a', '#7a2430', '#e2b84a']);
    for (let i = 0; i < 3; i++) { const R = i === 1 ? 0.18 : 0.14; s.rod(R, 0.02, c, (i - 1) * 0.34, 0.2, 0.013, 18, 1, HALF); cards.put(i % 2 ? 'round' : 'star', (i - 1) * 0.34, 0.2, 0.026, R * 1.9, R * 1.9); }
  } },
  weights: { w: 0.62, h: 0.42, d: 0.2, t: 320, lo: 1.05, hi: 1.55, only: 'grain hardware utensils', draw: ({ s }) => {
    const y = shelf(s, 0.58, 0.12, 0.17);
    for (let i = 0; i < 5; i++) { const R = 0.062 - i * 0.008; s.rod(R, R * 1.1, '#3a3a3c', -0.22 + i * 0.105, y + R * 0.55, 0.09, 6, 0.86).rod(R * 0.3, R * 0.5, '#5f666a', -0.22 + i * 0.105, y + R * 1.3, 0.09, 6); }
    s.box(0.2, 0.02, 0.1, GOLD, 0.02, y + 0.16, 0.07).box(0.02, 0.16, 0.02, GOLD, 0.02, y + 0.08, 0.05);
  } },
  sconce: { w: 0.32, h: 0.5, d: 0.28, t: 280, lo: 1.6, hi: 2.4, n: 1.1, only: 'fine cloth food salon show', kin: 'lamp', draw: (o) => {
    const { s, r } = o; const c = pick(r, ['#d9b27a', '#c8502c', '#e8e2d2', '#8c3f86']);
    s.box(0.08, 0.2, 0.02, GOLD, 0, 0.16, 0.012).box(0.02, 0.02, 0.15, GOLD, 0, 0.14, 0.085).box(0.02, 0.1, 0.02, GOLD, 0, 0.19, 0.155).rod(0.13, 0.2, c, 0, 0.34, 0.155, 14, 0.62).rod(0.133, 0.014, GOLD, 0, 0.245, 0.155, 14).rod(0.084, 0.014, GOLD, 0, 0.44, 0.155, 14);
    o.lit.rod(0.12, 0.006, '#ffe6b0', 0, 0.243, 0.155, 12); o.warm(0, 0.3, 0.4, 3);
  } },
  pulses: { w: 0.98, h: 0.6, d: 0.16, t: 1000, lo: 1.15, hi: 1.7, only: 'grain chai dhaba', kin: 'craft', draw: ({ s, r }) => {
    s.rod(0.014, 0.94, CANE, 0, 0.55, 0.08, 7, 1, 0, HALF); for (const e of [-1, 1]) s.box(0.02, 0.02, 0.09, INK, e * 0.42, 0.55, 0.045);
    for (let i = 0; i < 5; i++) {
      const [x, k] = [(i - 2) * 0.18, i % 3];
      if (k === 0) for (let n = 0; n < 7; n++) s.rod(0.036, 0.05, n % 2 ? '#a83a5a' : '#c9667a', x + (n % 2 ? 0.026 : -0.026), 0.48 - n * 0.052, 0.08, 7, 0.45); else if (k === 1) for (let n = 0; n < 9; n++) s.rod(0.012, 0.09, n % 2 ? '#c8202c' : '#8c1d18', x + ((n % 3) - 1) * 0.024, 0.47 - Math.floor(n / 3) * 0.08, 0.08 + (n % 2) * 0.02, 5, 0, Math.PI, 0.25 * ((n % 3) - 1)); else for (let n = 0; n < 6; n++) s.rod(0.03, 0.045, '#f0ece2', x + (n % 2 ? 0.024 : -0.024), 0.48 - n * 0.055, 0.08, 6, 0.4);
    }
    if (r() < 0.6) s.box(0.02, 0.02, 0.02, INK, 0, 0.58, 0.08);
  } },
  toran: { w: 1.5, h: 0.46, d: 0.05, t: 180, lo: 1.9, hi: 2.9, only: 'cloth gift books jewel photo sweets bakery grain utensils medicine mobile', n: 1.2, kin: 'garland', draw: ({ s, r, cards }) => {
    const [c, e, id] = [pick(r, CLOTHS), pick(r, BRIGHT), pick(r, ['mango', 'gems', 'vine', 'steps'] as const)];
    s.rod(0.012, 1.48, CANE, 0, 0.44, 0.03, 6, 1, 0, HALF).box(1.42, 0.17, 0.01, '#2a1c16', 0, 0.345, 0.02);
    cards.fill(id, -0.7, 0.265, 0.027, 1.4, 0.16, 0.7, { color: c });
    for (let i = 0; i < 7; i++) {
      const [x, color] = [(i - 3) * 0.2, i % 2 ? c : e];
      cards.put('plain', x, 0.215, 0.022, 0.18, 0.13, { color }).put('plain', x, 0.15, 0.0222, 0.127, 0.127, { color, roll: 0.785 }).put(i % 2 ? 'star' : 'round', x, 0.18, 0.025, 0.12, 0.12);
      s.box(0.014, 0.05, 0.014, GOLD, x, 0.035, 0.022);
    }
  } },
  papers: { w: 1.66, h: 0.34, d: 0.03, t: 220, lo: 1.8, hi: 2.9, n: 1.2, kin: 'flags', draw: ({ s, r, cards }) => {
    const from = Math.floor(r() * 10);
    swag(-0.75, 0.32, 0.75, 0.32, 0.08, 12, (x, y, i) => {
      s.box(0.128, 0.006, 0.006, WHITE, x, y, 0.012, 0, 0, ((i - 6) / 6) * 0.2);
      if (i % 12) cards.put('plain', x, y - 0.1, 0.01, 0.112, 0.19, { color: BRIGHT[(from + i * 3) % 10], roll: (r() - 0.5) * 0.12 }).put(i % 2 ? 'star' : 'round', x, y - 0.1, 0.0125, 0.1, 0.1);
    });
  } },
  hats: { w: 1.1, h: 0.42, d: 0.15, t: 480, lo: 1.45, hi: 2.6, only: 'grain rough chai dhaba utensils tailor clothes gift barber', kin: 'craft', draw: ({ s, r }) => {
    for (let i = 0; i < 3; i++) {
      const [x, y, c] = [(i - 1) * 0.35, 0.19 + (i % 2) * 0.04, pick(r, ['#e0c078', CANE, '#e8d29a'])];
      s.rod(0.17, 0.012, c, x, y, 0.014, 14, 1, HALF).rod(0.098, 0.03, pick(r, BRIGHT), x, y, 0.036, 12, 0.95, HALF).rod(0.092, 0.08, c, x, y, 0.09, 12, 0.7, HALF);
    }
  } },
  puppets: { w: 0.74, h: 0.8, d: 0.23, t: 580, lo: 1.35, hi: 2.3, only: 'gift cloth books photo jewel barber bakery sweets mobile', n: 1.1, kin: 'toy', draw: ({ s, r }) => {
    s.rod(0.012, 0.7, WOOD[2], 0, 0.77, 0.115, 6, 1, 0, HALF);
    for (const e of [-1, 1]) {
      const [x, c, t] = [e * 0.18, pick(r, CLOTHS), pick(r, BRIGHT)];
      s.box(0.012, 0.012, 0.11, INK, e * 0.3, 0.77, 0.055);
      for (const k of [-1, 0, 1]) s.box(0.004, 0.26 + (k ? 0.1 : 0), 0.004, WHITE, x + k * 0.07, k ? 0.6 : 0.65, 0.115, 0, 0, k * -0.12);
      s.rod(0.11, 0.26, c, x, 0.15, 0.115, 9, 0.35).rod(0.112, 0.03, GOLD, x, 0.035, 0.115, 9, 0.95).box(0.09, 0.12, 0.06, t, x, 0.32, 0.115).rod(0.036, 0.08, '#b9784a', x, 0.42, 0.115, 8, 0.9);
      for (const k of [-1, 1]) s.box(0.026, 0.14, 0.026, t, x + k * 0.066, 0.36, 0.125, 0, 0, k * -0.5).box(0.01, 0.012, 0.006, INK, x + k * 0.014, 0.43, 0.151);
      if (e > 0) s.box(0.1, 0.22, 0.02, c, x, 0.38, 0.075).rod(0.04, 0.02, GOLD, x, 0.465, 0.115, 8, 0.8);
      else s.rod(0.05, 0.045, c, x, 0.48, 0.115, 9, 0.6).box(0.012, 0.05, 0.012, GOLD, x, 0.52, 0.135).box(0.044, 0.008, 0.008, INK, x, 0.408, 0.151);
    }
  } },
  lorry: { w: 0.72, h: 0.44, d: 0.24, t: 460, lo: 1.35, hi: 2.45, only: 'gift hardware tyre cycle barber fuel mobile electronics photo chai dhaba kirana', kin: 'toy', draw: ({ s, r }) => {
    const y = shelf(s, 0.68, 0.12, 0.21);
    const [c, e, sky] = [pick(r, BRIGHT), pick(r, CLOTHS), '#a8d0e0'];
    s.box(0.5, 0.02, 0.12, INK, 0, y + 0.05, 0.11).box(0.13, 0.15, 0.13, c, 0.18, y + 0.135, 0.11).box(0.01, 0.055, 0.1, sky, 0.243, y + 0.165, 0.11).box(0.06, 0.05, 0.134, sky, 0.2, y + 0.165, 0.11).box(0.14, 0.035, 0.12, '#f0d04a', 0.175, y + 0.228, 0.11).box(0.02, 0.02, 0.09, WHITE, 0.25, y + 0.085, 0.11);
    s.box(0.32, 0.12, 0.13, e, -0.07, y + 0.12, 0.11).box(0.29, 0.04, 0.1, '#d9b04a', -0.07, y + 0.18, 0.11);
    for (let i = 0; i < 4; i++) s.box(0.045, 0.045, 0.134, i % 2 ? '#f0d04a' : WHITE, -0.19 + i * 0.08, y + 0.12, 0.11, 0, 0, 0.785);
    for (const x of [-0.16, 0.17]) for (const z of [0.05, 0.17]) s.rod(0.036, 0.026, INK, x, y + 0.036, z, 10, 1, HALF).rod(0.018, 0.03, '#f0d04a', x, y + 0.036, z, 6, 1, HALF);
  } },
  lotas: { w: 0.86, h: 0.34, d: 0.22, t: 540, lo: 1.35, hi: 2.45, only: 'food utensils jewel saree tailor grain gift', kin: 'pots', draw: ({ s, r }) => {
    const [y, from] = [shelf(s, 0.82, 0.12, 0.19), Math.floor(r() * 4)];
    for (let i = 0; i < 4; i++) {
      const [x, k, c] = [(i - 1.5) * 0.2, [1, 1.35, 0.85, 1.15][(i + from) % 4], (i + from) % 2 ? GOLD : '#b8703a'];
      s.rod(0.045 * k, 0.05 * k, c, x, y + 0.025 * k, 0.1, 10, 1.6).rod(0.072 * k, 0.05 * k, c, x, y + 0.075 * k, 0.1, 10, 0.55).rod(0.04 * k, 0.03 * k, c, x, y + 0.115 * k, 0.1, 10, 1.35);
    }
  } },
  nests: { w: 0.7, h: 0.66, d: 0.24, t: 600, lo: 1.35, hi: 2.3, only: 'chai dhaba grain gift books barber photo', n: 0.9, kin: 'bird', draw: ({ s }) => {
    s.rod(0.016, 0.68, WOOD[2], 0, 0.61, 0.12, 6, 0.6, 0, HALF).box(0.014, 0.014, 0.12, INK, -0.2, 0.61, 0.06).box(0.014, 0.014, 0.12, INK, 0.2, 0.61, 0.06);
    for (const [x, y, e] of [[-0.22, 0.36, 1], [0.02, 0.24, -1], [0.22, 0.4, -1]]) {
      s.box(0.01, 0.61 - y, 0.01, '#8a6f38', x, (0.61 + y) / 2, 0.12).rod(0.045, 0.08, '#b4964e', x, y - 0.06, 0.12, 8, 1.8).rod(0.081, 0.1, '#c2a65e', x, y + 0.03, 0.12, 8, 0.25).rod(0.034, 0.17, '#a88a48', x + e * 0.045, y - 0.13, 0.12, 7, 1.2).rod(0.027, 0.004, '#2a1c10', x + e * 0.045, y - 0.216, 0.12, 6);
      for (let i = 0; i < 3; i++) s.box(0.006, 0.09, 0.006, '#d9c07a', x + (i - 1) * 0.05, y - 0.11, 0.16, 0, 0, (i - 1) * 0.4);
    }
    s.box(0.03, 0.035, 0.05, '#f0c82a', 0.02, 0.33, 0.18, 0, -0.5).box(0.024, 0.024, 0.024, '#3a2f22', 0.02, 0.36, 0.2).box(0.008, 0.008, 0.02, INK, 0.02, 0.358, 0.218);
  } },
};
