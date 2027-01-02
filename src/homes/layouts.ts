import { PI, type Frame, type Piece } from '../indoors/space';
import { pick } from '../shops/stock';
import { host } from './host';
import * as T from './things';
import type { Home } from './things';

export type Layout = (h: Home) => void;
type Make = (h: Home) => Piece;
/** Puts pieces along the walls, biggest first, as far as they fit. */
const along = (h: Home, ...all: Make[]): (Frame | null)[] => all.map((m) => h.q.place(m(h), pick(h.r, [['back', 'left', 'right'], ['left', 'back', 'right'], ['right', 'back', 'left']] as const), 'ends'));
/** The same for smaller things, in a different order in every home. */
function also(h: Home, n: number, ...all: Make[]): void {
  const mixed = all.map((m) => [h.r(), m] as const).sort((a, b) => a[0] - b[0]);
  let left = n;
  for (const [, m] of mixed) if (left > 0 && h.q.place(m(h), ['left', 'right', 'back'], 'any')) left--;
}
const middle = (h: Home, m: Make, z = 0.56): boolean => { const p = m(h); const { q } = h; return [0, -0.5, 0.5, -0.9, 0.9].some((x) => Boolean(q.try(p, x, -q.d * z - p.d / 2))); };
function fillTiny(h: Home): void {
  for (const m of [T.plant, T.power, T.air, (o: Home) => T.corner(o, 0), (o: Home) => T.corner(o, 1)]) if (h.q.count < 3) h.q.place(m(h), ['left', 'right', 'back'], 'any');
}
function round(h: Home, power = 8): void {
  fillTiny(h);
  T.doorstep(h);
  T.switches(h);
  h.q.lights(power, h.q.h > 2.7 ? 1 : 0, h.r() < 0.6 ? 'tube' : 'bulb');
}
const HER = { woman: true, head: 'bare' } as const;
const HIM = { woman: false, head: 'bare' } as const;

/** Sofa, television and pictures: the room for visitors. */
const parlour: Layout = (h) => {
  const { q } = h;
  q.f.look({ floor: pick(h.r, ['tiles', 'marble', 'mosaic']) });
  T.curtained(h, 'back');
  q.place(T.sofa(h), ['left'], 'mid');
  q.place(T.tv(h), ['right'], 'mid');
  along(h, T.kitchenette);
  T.dari(h, 0, -q.d * 0.55, Math.min(2.2, q.w * 0.42), 1.5);
  middle(h, T.low);
  also(h, 4, T.chairs, T.fridge, T.plant, T.power, T.air, T.study);
  T.clock(h); T.photos(h, 3); T.view(h); T.calendar(h);
  round(h);
  host(h, { ...HER, wear: 'saree', head: h.r() < 0.4 ? 'pallu' : 'bare' });
};
/** Bed, steel wardrobe and a sewing machine at work. */
const bedroom: Layout = (h) => {
  const { q } = h;
  q.f.look({ floor: pick(h.r, ['cement', 'red', 'mosaic']) });
  q.place(T.bed(h, false), ['back'], 'ends');
  along(h, (o) => T.almirah(o, false));
  const work = q.place(T.sewing(h), ['left', 'right'], 'mid');
  work?.who({ x: 0, z: 0.8, turn: 0, pose: 'sit', seat: 0.44, look: { ...HER, wear: 'salwar' }, acts: [['write', 4], [null, 2], ['stir', 2]] });
  along(h, T.kitchenette, T.chairs);
  also(h, 3, (o) => T.almirah(o, true), T.air, T.trunks, T.water, T.plant);
  T.curtained(h, 'left'); T.curtained(h, 'right');
  T.looking(h); T.calendar(h); T.photos(h, 2); T.washing(h); T.clock(h);
  round(h);
  host(h, { ...HER, wear: 'saree' });
};
/** Kitchen with a table, somebody cooking and the family eating. */
const kitchen: Layout = (h) => {
  const { q } = h;
  q.f.look({ floor: pick(h.r, ['tiles', 'mosaic', 'red']) });
  const k = q.place(T.kitchen(h), ['back', 'left'], 'mid');
  k?.who({ x: 0.1, z: 1.14, turn: 0, look: { ...HER, wear: 'saree', over: 'none' }, acts: [['stir', 5], [null, 1.5], ['reach', 1.4]] });
  along(h, T.fridge);
  const m = q.place(T.meal(h), ['right', 'left', 'back'], 'mid');
  m?.who({ x: -0.8, z: 0.42, turn: PI / 2, pose: 'sit', seat: 0.42, look: HIM, acts: [['eat', 3.4], [null, 2.4], ['talk', 1.6]] });
  also(h, 4, T.water, T.cupboard, T.washer, T.drum, T.chairs, T.plant);
  T.curtained(h, 'right');
  T.calendar(h); T.clock(h); T.poster(h); T.photos(h, 1); T.bags(h);
  round(h);
  host(h, { ...HIM, wear: 'kurta', over: h.r() < 0.5 ? 'vest' : 'shawl' });
};
/** An old house: string bed, trunks and a lantern on the wall. */
const old: Layout = (h) => {
  const { q } = h;
  q.f.look({ floor: pick(h.r, ['red', 'cement']) });
  const c = q.place(T.charpai(h), ['left', 'right'], 'mid');
  along(h, T.trunks, T.kitchenette);
  c?.who({ x: 0.5, z: 0.62, turn: PI, pose: 'sit', seat: 0.46, look: { ...HIM, wear: 'dhoti', over: 'shawl', hair: '#d8d4cc', face: 'moustache' }, acts: [[null, 4], ['talk', 2], ['drink', 1.6], [null, 5]] });
  also(h, 5, T.water, T.sacks, T.cupboard, T.lounge, T.cycle, T.drum, T.baskets);
  T.curtained(h, 'back', 0.8);
  T.photos(h, 4); T.lantern(h); T.calendar(h); T.fans(h); T.clock(h);
  round(h, 7);
  host(h, { ...HER, wear: 'saree', head: 'pallu', hair: '#b9b4ab' }, false);
};
/** Books, a cot and an examination timetable. */
const student: Layout = (h) => {
  const { q } = h;
  q.f.look({ floor: pick(h.r, ['cement', 'tiles']) });
  const t = q.place(T.study(h), ['back', 'left'], 'mid');
  t?.who({ x: 0, z: 0.92, turn: 0, pose: 'sit', seat: 0.45, look: { woman: h.r() < 0.5, over: 'sweater', face: 'glasses' }, acts: [['write', 5], [null, 2.4], ['write', 3]] });
  along(h, T.cot, T.kitchenette);
  also(h, 4, T.cycle, T.study, T.chairs, T.trunks, T.water, T.power, (o) => T.almirah(o));
  T.curtained(h, 'right', 0.9); T.curtained(h, 'left', 0.9);
  T.poster(h); T.poster(h); T.view(h); T.bags(h); T.calendar(h); T.clock(h); T.poster(h);
  round(h);
  host(h, { ...HIM, wear: 'shirt', over: 'jacket' });
};
/** Lamp and pictures of the gods, with grandmother beside them. */
const prayer: Layout = (h) => {
  const { q } = h;
  q.f.look({ floor: pick(h.r, ['marble', 'red', 'mosaic']) });
  const p = q.place(T.shrine(h), ['back'], 'mid');
  if (p) { const [x, z] = p.at(0, 1.05); T.dari(h, x, z, 1, 0.8); p.who({ x: 0, z: 1.1, turn: 0, pose: 'floor', look: { ...HER, wear: 'saree', head: 'pallu', hair: '#cfcac2' }, acts: [['pray', 6], [null, 2], ['count', 3]] }); q.keep(...p.box([-0.5, 0.5, 0.5, 1.6])); }
  along(h, (o) => T.bed(o), T.kitchenette);
  also(h, 4, T.lounge, T.cupboard, T.music, T.trunks, T.plant, T.water, T.tv);
  T.curtained(h, 'left', 0.9);
  T.photos(h, 3); T.calendar(h); T.view(h); T.clock(h);
  round(h);
  host(h, { ...HIM, wear: 'kurta', over: 'shawl' });
};
/** Bare brick and wet cement: the next room is being built. */
const building: Layout = (h) => {
  const { q } = h;
  q.f.look({ wall: '#a9a59b', dado: '', floor: 'cement', trim: '#6d5138', ceiling: '#b4b0a6' });
  q.place(T.works(h), ['back', 'right'], 'ends');
  const l = q.place(T.ladder(h), ['left', 'right'], 'mid');
  l?.who({ x: 0.9, z: 0.5, turn: 0, look: { ...HIM, wear: 'lungi', neck: 'gamcha' }, acts: [['reach', 2.4], ['stir', 3], [null, 2]] });
  along(h, T.cot, T.kitchenette);
  also(h, 4, T.tools, T.trunks, T.chairs, T.water, T.drum, T.cycle);
  T.curtained(h, 'back', 0.8);
  T.calendar(h); T.washing(h); T.lantern(h); T.photos(h, 1);
  round(h, 7);
  host(h, { ...HIM, wear: 'shirt', neck: 'muffler' }, false);
};
/** Toys everywhere and a carrom game on the floor. */
const children: Layout = (h) => {
  const { q } = h;
  q.f.look({ floor: pick(h.r, ['mosaic', 'tiles', 'cement']) });
  middle(h, T.carrom, 0.6);
  along(h, (o) => T.bed(o), T.toys, T.kitchenette);
  also(h, 4, T.study, T.cupboard, T.tv, T.washer, T.chairs, T.music, T.plant);
  T.curtained(h, 'back', 0.9); T.curtained(h, 'right', 0.8);
  T.poster(h); T.bags(h); T.poster(h); T.photos(h, 2); T.clock(h); T.view(h);
  round(h);
  host(h, { ...HER, wear: 'salwar', over: 'shawl' });
};
export const HOUSES: Layout[] = [parlour, bedroom, kitchen, old, student, prayer, building, children];

const mud = (h: Home): void => { const c = pick(h.r, [['#c9a67c', '#8a5f42'], ['#d8c4a0', '#a3683f'], ['#b8c4b4', '#7a5a42'], ['#cfb08a', '#5f7a86']]); h.q.f.look({ wall: c[0], dado: c[1], floor: 'mud', ceiling: '#a98a5f', trim: '#6d5138' }); };
const end = (h: Home, her: boolean): void => {
  fillTiny(h);
  T.doorstep(h);
  h.q.lights(6, 0, 'bulb');
  host(h, her ? { ...HER, wear: 'saree', head: 'pallu' } : { ...HIM, wear: 'lungi', over: 'shawl', neck: 'gamcha' }, false);
};
/** Food on a clay hearth. */
const cooking: Layout = (h) => {
  mud(h);
  const f = h.q.place(T.hearth(h), ['back', 'left'], 'mid');
  f?.who({ x: -0.12, z: 1.12, turn: 0, pose: 'squat', look: { ...HER, wear: 'saree' }, acts: [['stir', 5], [null, 2]] });
  along(h, T.charpai);
  also(h, 3, T.water, T.sacks, T.drum, T.baskets);
  T.lantern(h); T.calendar(h); T.fans(h); T.photos(h, 1);
  end(h, false);
};
/** Beds on the floor, everything the family owns in two trunks. */
const sleeping: Layout = (h) => {
  mud(h);
  along(h, T.charpai, T.trunks, T.hearth);
  also(h, 3, T.mattress, T.water, T.cycle, T.drum);
  T.washing(h); T.calendar(h); T.lantern(h); T.photos(h, 2); T.looking(h);
  end(h, true);
};
/** Hoes, seed and sacks of this year's rice. */
const farmer: Layout = (h) => {
  mud(h);
  along(h, T.sacks, T.tools, T.hearth);
  const c = h.q.place(T.charpai(h), ['left', 'right', 'back'], 'any');
  c?.who({ x: 0.5, z: 0.62, turn: PI, pose: 'sit', seat: 0.46, look: { ...HIM, wear: 'dhoti', over: 'shawl', head: 'gamcha' }, acts: [[null, 4], ['talk', 2]] });
  also(h, 2, T.sacks, T.drum, T.cycle, T.baskets);
  T.lantern(h); T.fans(h); T.calendar(h);
  end(h, true);
};
/** Baskets and a spinning wheel: work that is done at home. */
const crafts: Layout = (h) => {
  mud(h);
  const c = h.q.place(T.craft(h), ['back', 'left', 'right'], 'ends');
  c?.who({ x: 0, z: 1.34, turn: 0, pose: 'floor', look: { ...HER, wear: 'saree', head: 'pallu' }, acts: [['stir', 5], [null, 2], ['count', 2]] });
  along(h, T.baskets, T.charpai, T.hearth);
  also(h, 2, T.water, T.trunks, T.mattress);
  T.fans(h); T.lantern(h); T.photos(h, 2); T.calendar(h);
  end(h, false);
};
export const HUTS: Layout[] = [cooking, sleeping, farmer, crafts];
