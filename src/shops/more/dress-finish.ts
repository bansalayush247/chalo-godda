import type { Floor } from '../../rooms';
import { BRIGHT, pick, WOOD } from '../stock';
import { HALF, INK, type Hand } from './dress-hand';
import type { Art, Cards } from './dress-sheet';
import type { Space } from './dress-space';

/** Pens at the foot of the left, right and back wall; one gets the length of its wall. */
type Walls = (one: (cards: Cards, L: number) => void) => void;
/** A way to finish the walls. only, not and n work as they do for things. */
export interface Finish { only?: string; not?: string; n?: number; draw: (o: Hand, walls: Walls) => void }
/** Patterns, what covers them, and strips lie this far off the plaster: clear of it, but under everything that hangs. */
const [FLAT, OVER, EDGE] = [0.0035, 0.0055, 0.0072];
const PAPER = ['#f2d8c8', '#d4e2d0', '#cfdcea', '#efe0b8', '#e2cfe0', '#f4efe2'];
const STRONG = ['#a8323a', '#1f5f7a', '#3f6b3a', '#7a2f6b', '#c8702a', '#2b3560'];
const GLAZE = ['#ffffff', '#cfe6f0', '#d6ecd6', '#f6e2bc', '#f4d2d2', '#c8dcd8'];

const strip = (cards: Cards, x: number, y: number, W: number, H: number, c: string): Cards => cards.put('plain', x, y, EDGE, W, H, { color: c });
const rail = (cards: Cards, L: number, y: number, H: number, c: string): Cards => strip(cards, 0, y, L, H, c);
const band = (cards: Cards, L: number, id: Art, y: number, H: number, c: string): Cards => cards.fill(id, -L / 2, y, FLAT, L, H, H * 4, { color: c });
/** Bare brick where the plaster has come off, one patch in each half of a wall. */
const holes = (o: Hand, cards: Cards, L: number): void => { for (const half of [-1, 1]) { const w = Math.min(0.7 + o.r() * 0.8, L / 2 - 0.1); const h = w * (0.65 + o.r() * 0.35); cards.put(pick(o.r, ['broken', 'broken2']), (half * L) / 4 + (o.r() - 0.5) * (L / 2 - w), Math.min(o.q.h - h / 2, Math.max(h / 2, 0.4 + o.r() * 1.9)), OVER, w, h); } };

export const FINISHES: Record<string, Finish> = {
  tile: { only: 'food salon medicine grain', draw: (o, walls) => { const [c, e, H] = [pick(o.r, GLAZE), pick(o.r, STRONG), pick(o.r, [1.05, 1.25, 1.55])]; walls((cards, L) => { cards.fill('tile', -L / 2, 0, FLAT, L, H, 1, { color: c }); rail(cards, L, H + 0.02, 0.05, e); }); } },
  check: { only: 'food salon medicine mobile rough mart', not: 'mill', draw: (o, walls) => { const [c, H] = [pick(o.r, ['#ffffff', '#f0c0b0', '#b8d8ec', '#f4dc98', '#b8dcc0']), pick(o.r, [0.9, 1.2, 1.5])]; walls((cards, L) => { cards.fill('check', -L / 2, 0, FLAT, L, H, 1.2, { color: c }); rail(cards, L, H + 0.02, 0.04, INK); }); } },
  scales: { only: 'food salon fine cloth', draw: (o, walls) => { const [c, H] = [pick(o.r, ['#a8dcd4', '#f0b8b0', '#a8cce8', '#f0d890', '#c8e0a8']), pick(o.r, [1.05, 1.3, 1.7])]; walls((cards, L) => { cards.fill('scales', -L / 2, 0, FLAT, L, H, 1.3, { color: c }); rail(cards, L, H + 0.02, 0.05, '#f4f1ea'); }); } },
  damask: { only: 'fine cloth bakery', n: 1.6, draw: (o, walls) => { const [c, e] = [pick(o.r, PAPER), pick(o.r, [WOOD[2], '#c9973e', '#7a1f33'])]; walls((cards, L) => { cards.fill('damask', -L / 2, 0, FLAT, L, o.q.h, 1.15, { color: c }); rail(cards, L, 0.06, 0.12, e); rail(cards, L, o.q.h - 0.05, 0.1, e); }); } },
  stripes: { only: 'fine cloth salon bakery diner', n: 1.4, draw: (o, walls) => { const [c, e, H] = [pick(o.r, PAPER), pick(o.r, STRONG), o.r() < 0.5 ? 1.1 : 0]; walls((cards, L) => { cards.fill('stripes', -L / 2, H, FLAT, L, o.q.h - H, 0.9, { color: c }); if (H) { cards.fill('plain', -L / 2, 0, FLAT, L, H, L, { color: e }); rail(cards, L, H, 0.06, '#f4f1ea'); } rail(cards, L, 0.05, 0.1, WOOD[2]); }); } },
  planks: { not: 'salon medicine fuel', n: 1.2, draw: (o, walls) => { const [c, H] = [pick(o.r, ['#ffffff', '#c89a70', '#a8c0b0', '#d8b0a0']), pick(o.r, [1, 1.25, 1.9])]; walls((cards, L) => { cards.fill('planks', -L / 2, 0, FLAT, L, H, 1.05, { color: c }); rail(cards, L, H + 0.03, 0.07, WOOD[2]); rail(cards, L, 0.05, 0.1, WOOD[2]); }); } },
  boards: { only: 'food gift books shoes clothes cycle grain furniture photo', n: 1.2, draw: (o, walls) => { const c = pick(o.r, ['#a4d0c8', '#f0d49a', '#dca894', '#b0c4e4', '#c4dca4', '#f0f0e8']); walls((cards, L) => cards.fill('boards', -L / 2, 0, FLAT, L, o.q.h, 1.35, { color: c })); } },
  news: { only: 'chai dhaba tyre cycle grain tailor salon books', n: 1.2, draw: (o, walls) => walls((cards, L) => { for (let x = -L / 2; x < L / 2 - 0.01; x += 0.5) { const [W, H] = [Math.min(0.5, L / 2 - x), 1.75 + o.r() * 0.4]; cards.fill('news', x, 0, FLAT + (o.r() < 0.5 ? 0 : 0.0006), W, H, 1, { color: o.r() < 0.4 ? '#efe2c4' : '#ffffff' }); } }) },
  brick: { only: 'rough grain chai dhaba diner bakery', n: 1.4, draw: (o, walls) => { const c = pick(o.r, ['#ffffff', '#ffffff', '#ffe8d8', '#d8c0b0']); walls((cards, L) => cards.fill('brick', -L / 2, 0, FLAT, L, o.q.h, 1, { color: c })); } },
  stone: { only: 'rough dhaba chai show jewel mill diner', draw: (o, walls) => { const H = pick(o.r, [0.95, 1.2, 1.6]); walls((cards, L) => { cards.fill('stone', -L / 2, 0, FLAT, L, H, 1.4); rail(cards, L, H + 0.03, 0.07, '#8f877c'); }); } },
  tin: { only: 'rough chai dhaba mill', n: 1.3, draw: (o, walls) => { const c = pick(o.r, ['#ffffff', '#a8c8d8', '#c8dcb8', '#e8b8a0']); walls((cards, L) => { cards.fill('tin', -L / 2, 0, FLAT, L, o.q.h, 1.1, { color: c }); rail(cards, L, 1.3, 0.08, WOOD[0]); }); } },
  weave: { only: 'grain chai dhaba tailor utensils hardware furniture gift books', n: 1.4, draw: (o, walls) => {
    const c = pick(o.r, ['#ffffff', '#f0dcb0', '#d0a878']);
    walls((cards, L) => { cards.fill('weave', -L / 2, 0, FLAT, L, o.q.h, 0.85, { color: c }); rail(cards, L, 1.25, 0.05, '#8a6a34'); const n = Math.max(1, Math.round(L / 0.95)); for (let i = 0; i <= n; i++) strip(cards, (i / n - 0.5) * (L - 0.06), o.q.h / 2, 0.045, o.q.h, '#8a6a34'); });
  } },
  mural: { only: 'chai dhaba grain gift cloth utensils books furniture jewel', n: 1.8, draw: (o, walls) => { const [id, base] = pick(o.r, [['cattle', '#96543a'], ['birds', '#8a6a48']] as const); walls((cards, L) => { cards.fill('plain', -L / 2, 0, FLAT, L, 0.62, L, { color: base }); cards.fill(id, -L / 2, 0.62, FLAT, L, 1.25, 1.25); cards.fill('plain', -L / 2, 1.87, FLAT, L, 0.1, L, { color: '#20160f' }); }); } },
  alpana: { not: 'show electronics mobile medicine', n: 1.3, draw: (o, walls) => { const c = pick(o.r, STRONG); walls((cards, L) => { const n = Math.max(1, Math.round(L / 1.15)); for (let i = 0; i < n; i++) cards.put('alpana', ((i + 0.5) / n - 0.5) * L, 0.56, FLAT, L / n, 1.1, { color: c }); rail(cards, L, 0.03, 0.06, c); }); } },
  shabby: { only: 'rough grain chai dhaba salon books tailor', n: 1.5, draw: (o, walls) => { const c = pick(o.r, ['#ffffff', '#d8dcc8', '#e8d0b8']); walls((cards, L) => { holes(o, cards, L); cards.fill('damp', -L / 2, 0, FLAT, L, 1.3, 1.3, { color: c }); }); } },
  border: { not: 'rough', n: 1.7, draw: (o, walls) => { const [id, c, e] = [pick(o.r, ['vine', 'gems', 'mango', 'steps'] as const), pick(o.r, STRONG), pick(o.r, BRIGHT)]; const y = pick(o.r, [1.05, 1.35, 1.6]); walls((cards, L) => { band(cards, L, id, y, 0.26, c); rail(cards, L, y - 0.03, 0.03, e); rail(cards, L, y + 0.29, 0.03, e); band(cards, L, id, o.q.h - 0.26, 0.2, c); rail(cards, L, 0.06, 0.12, c); }); } },
  stencil: { not: 'rough show', n: 1.3, draw: (o, walls) => {
    const [id, k] = [pick(o.r, ['star', 'round', 'alpana'] as const), 0.3 + o.r() * 0.12]; const c = id === 'alpana' ? pick(o.r, STRONG) : '#ffffff';
    walls((cards, L) => { const n = Math.max(2, Math.round(L / 0.72)); for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const x = ((i + (j % 2 ? 0.9 : 0.4)) / (n + 0.3) - 0.5) * L; const y = 0.45 + j * 0.66; if (y + k / 2 < o.q.h) cards.put(id, x, y, FLAT, k, k, { color: c }); } });
  } },
  panels: { only: 'fine show clothes shoes fuel', n: 1.7, draw: (o, walls) => {
    const [c, e] = pick(o.r, [['#c89a6a', '#f0ece2'], ['#e8ecee', '#3f4a5a'], ['#5f4636', '#c9973e'], ['#c8d4d8', '#c3c8cb'], ['#e8d8b8', '#7a5233']] as const);
    walls((cards, L) => { cards.fill('plain', -L / 2, 0, FLAT, L, o.q.h, L, { color: c }); cards.fill('plain', -L / 2, 0, OVER - 0.001, L, 0.85, L, { color: e }); const n = Math.max(2, Math.round(L / 0.85)); for (let i = 1; i < n; i++) strip(cards, (i / n - 0.5) * L, o.q.h / 2, 0.016, o.q.h, '#aeb4b8'); for (const y of [0.85, 1.75]) rail(cards, L, y, 0.016, '#aeb4b8'); });
  } },
  none: { n: 0.7, draw: () => undefined },
};

const FLOORS: Record<string, Floor[]> = { grain: ['red', 'cement', 'mosaic'], food: ['mosaic', 'red', 'tiles'], fine: ['marble', 'wood', 'carpet', 'tiles'], cloth: ['wood', 'carpet', 'mosaic', 'marble'], salon: ['mosaic', 'red', 'tiles'], rough: ['red', 'mud', 'cement'], show: ['marble', 'tiles'] };
/** Now and then another floor, and something flat on it behind the door. */
export function ground(o: Hand, group: string, space: Space): void {
  const { q, r, cards } = o;
  if (r() < 0.4) q.f.look({ floor: pick(r, FLOORS[group] ?? ['cement']) });
  o.go({ x: 0, y: 0, z: 0, turn: 0 });
  const k = r();
  const [W, D] = group === 'rough' || k < 0.3 ? [0.92, 0.46] : k < 0.62 ? [1.1, 1.1] : [1.5, 1];
  const z = D < 0.5 ? -0.42 : -0.35 - D / 2;
  if (r() < 0.3 || !space.open(0, z, W, D, 0.15)) return;
  const id: Art = D < 0.5 ? 'mat' : W < 1.2 ? (r() < 0.5 ? 'round' : 'star') : r() < 0.5 ? 'rug' : 'durrie';
  cards.put(id, 0, 0.009, z, W, D, { face: 'floor' });
}

/** What is under the roof slab in about a third of the rooms. */
export function ceiling(o: Hand, group: string): void {
  const { q, r, cards } = o;
  if (r() > 0.3) return;
  const id = pick(r, ({ rough: ['tin', 'weave', 'planks'], grain: ['weave', 'planks', 'tin'], food: ['weave', 'canopy', 'planks', 'boards'], salon: ['canopy', 'boards'], show: ['boards'] } as Record<string, Art[]>)[group] ?? ['canopy', 'planks', 'boards', 'damask']);
  cards.at(0, -q.d, 0, q.h).fill(id, -q.w / 2, 0, -0.005, q.w, q.d, id === 'canopy' ? 1.3 : 1.1, { face: 'ceiling' });
}

/** Goes along the three walls. */
export const around = (o: Hand): Walls => (one) => {
  const { w, d } = o.q;
  for (const [x, z, turn, L] of [[-w / 2, -d / 2, HALF, d], [w / 2, -d / 2, -HALF, d], [0, -d, 0, w]]) one(o.go({ x, y: 0, z, turn }).cards, L);
};
