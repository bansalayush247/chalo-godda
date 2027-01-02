import { solid } from '../models';
import type { Install } from '../play';
import type { Fitter, Kind } from '../rooms';
import { installBag } from './bag';
import { EATS } from './eats';
import { FRONTS } from './front';
import { stockUp } from './goods';
import { Market } from './market';
import { superstore } from './mart';
import { computers } from './more/computers';
import { dress } from './more/dress';
import { food } from './more/food';
import { goods } from './more/goods';
import { works } from './more/works';
import { namedType, streetMix } from './names';
import { Shop } from './parts';
import { showrooms } from './showroom';
import { Boards } from './signs';
import { WARES } from './wares';
import { WEARS } from './wears';
import { Pumps, Wheels } from './wheels';

type Plan = (q: Shop) => void;
const fitter = (type: string, plan: Plan): Fitter => (f) => {
  const q = new Shop(f);
  plan(q);
  FRONTS[type]?.(q);
  dress(q, type);
  f.add(q.s.mesh(solid));
};
/** Opening hours and the largest useful size of each kind of shop. */
const SPACE: Record<string, [from: number, to: number, w: number, d: number]> = {
  kirana: [7, 21, 5.6, 5], sweets: [6, 22, 6, 5.6], chai: [6, 22, 5, 5], dhaba: [6, 22, 7, 7], diner: [8, 23, 9, 9], bakery: [8, 21, 5.4, 5],
  saree: [10, 20, 6.5, 6], clothes: [10, 20, 6.5, 6], tailor: [9, 20, 4.8, 4.8], shoes: [10, 20, 5, 5.4], jewel: [10, 20, 4.6, 4.4], barber: [8, 20, 5, 5.2], photo: [9, 20, 5, 5],
  mobile: [9, 21, 5.2, 4.6], medicine: [8, 23, 5.4, 4.8], hardware: [8, 20, 5.6, 5.4], books: [8, 20, 5, 4.6], cycle: [8, 20, 5, 5], electronics: [10, 20, 6, 5.4], utensils: [9, 20, 5, 4.8], furniture: [9, 20, 6.5, 6], mill: [7, 20, 5, 5], tyre: [7, 21, 5, 5], gift: [9, 21, 5, 4.6],
  mart: [8, 22, 7.6, 7.6], bikeshow: [10, 19, 11, 10], carshow: [10, 19, 12, 12], fuel: [0, 24, 6, 5],
};
/** Layouts that a real shop's own name asks for. */
const NAMED: Record<string, [RegExp, number][]> = {
  diner: [[/dosa/i, 3], [/moti mahal|khas/i, 1], [/grill/i, 0]],
  bakery: [[/pizza/i, 1], [/waffle/i, 2]],
  gift: [[/flower|balloon/i, 2], [/gift/i, 0]],
  mobile: [[/sony|show ?room/i, 3], [/service/i, 1], [/communication/i, 2]],
  tyre: [[/tyre|service centre|auto center/i, 2], [/./, 0]],
  furniture: [[/tekriwal furniture/i, 0], [/sleepwell/i, 2]],
  medicine: [[/patanjali/i, 2], [/./, 0]],
  shoes: [[/bata/i, 2]],
  photo: [[/print|flex|photo state/i, 2], [/video/i, 1]],
  electronics: [[/computer|dell|epson|cyber|csc/i, 3], [/batter|electrical/i, 1]],
  hardware: [[/paint|\bacc\b|nuvoco|building/i, 1], [/./, 0]],
  sweets: [[/hotel/i, 0]],
};

export const shops: Install = (play) => {
  stockUp(play);
  const wheels = new Wheels(play);
  const plans: Record<string, Plan[]> = { ...EATS, ...WEARS, ...WARES, ...showrooms(wheels), mart: [superstore] };
  for (const more of [food, goods, works, { electronics: [computers] }]) for (const [type, list] of Object.entries(more)) plans[type] = [...plans[type], ...list];
  for (const [type, [from, to, w, d]] of Object.entries(SPACE)) play.rooms.add(type, { make: plans[type].map((p) => fitter(type, p)), door: 'wide', w, d, names: NAMED[type], ...(type === 'fuel' ? {} : { hours: [from, to] }) } satisfies Kind);
  const mix = streetMix(play.world);
  play.rooms.rule((b, place) => (place ? namedType(place) : mix.get(b.index) ?? null));
  const boards = new Boards(play, mix);
  const market = new Market(play);
  const pumps = new Pumps(play, wheels);
  const bag = installBag(play);
  const feature = {
    stalls: market.stalls,
    pumps: pumps.posts,
    update: (dt: number) => { wheels.update(dt); market.update(dt); pumps.update(dt); },
    slow: () => { boards.update(); market.slow(); pumps.slow(); wheels.slow(); bag.slow(); },
  };
  return feature;
};
