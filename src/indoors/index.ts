import { board } from '../city';
import type { Install, Play } from '../play';
import type { Kind, Plan } from '../rooms';
import type { Place, World } from '../world';
import { addMedicine, clinic, hospital } from './care';
import { addPapers, bank, court, lastRide, library, officeRoom, openBank, openMail, police, post } from './civic';
import { church, mosque, temple } from './faith';
import { college, openSchool, school } from './learn';
import { gear, isles, SEATS, STEELS, wallPieces as W, WOODS } from './furniture';
import { drawPrints } from './prints';
import { cinema, hall } from './shows';
import { room, type Piece, type Space } from './space';
import { home, hotel, openHome, welcome } from './stay';

type Layout = (q: Space, n: number) => void;
const BIDYAPATI = 33858;

type Parts = (() => Piece)[];
/** Extra furniture for the larger rooms of a type: along the walls, and free in the middle. */
const MORE: Record<string, (n: number) => [Parts, Parts]> = {
  bank: (n) => [[() => W.seats(4, SEATS[n % 3]), () => W.plant(n), () => W.sofa(1.7, SEATS[(n + 1) % 3]), () => W.cupboard(STEELS[n % 5]), () => W.filter(), () => W.seats(3, SEATS[n % 3])], [() => isles.ropes(SEATS[n % 3]), () => isles.easel(n % 2 ? 'rates' : 'notice2'), () => isles.tea(SEATS[(n + 1) % 3], '#e8e2d2'), () => isles.planter(WOODS[n % 5])]],
  office: (n) => [[() => W.bench(1.6, WOODS[n % 5], n % 2 > 0), () => W.shelf('files', n, 1.4, 1.9, STEELS[n % 5]), () => W.plant(n), () => W.cupboard(STEELS[(n + 2) % 5]), () => W.seats(3, SEATS[n % 6]), () => W.trunk('#3f5a4a')], [() => isles.twins(3, SEATS[n % 3]), () => isles.easel(n % 2 ? 'notice3' : 'map'), () => isles.planter(WOODS[(n + 1) % 5]), () => isles.tea(SEATS[n % 6], '#e8e2d2')]],
  post: () => [[() => W.bench(1.6), () => W.plant(1), () => W.seats(3, SEATS[0]), () => W.cupboard(STEELS[1])], [() => isles.easel('stamps'), () => isles.tea(SEATS[0], WOODS[1]), () => isles.planter(WOODS[0]), () => isles.twins(3, SEATS[0])]],
  library: () => [[() => W.shelf('books', 2, 1.4, 1.9, WOODS[2]), () => W.plant(2), () => W.shelf('books', 3, 1.4, 1.9, WOODS[2]), () => W.bench(1.6, WOODS[2], true)], [() => isles.tea(WOODS[1], WOODS[3]), () => isles.planter(WOODS[2]), () => isles.easel('news')]],
  police: (n) => [[() => W.bench(1.8, WOODS[2], true), () => W.shelf('files', n, 1.3, 1.9, STEELS[0]), () => W.trunk('#7a2f2a'), () => W.plant(n), () => W.cupboard(STEELS[1])], [() => isles.twins(3, '#5f6a55'), () => isles.easel('notice3'), () => isles.planter('#7a8a5a'), () => isles.tea('#5f6a55', WOODS[1])]],
  hospital: (n) => [[gear.scale, () => W.seats(4, ['#2f7a8a', '#3f7d55', '#8a9299'][n % 3]), gear.stretcher, gear.basin, () => W.seats(4, ['#2f7a8a', '#3f7d55', '#8a9299'][n % 3]), () => W.plant(n), () => W.cupboard('#dfe3e6', true), () => W.bin()], [() => isles.twins(4, ['#2f7a8a', '#3f7d55', '#8a9299'][n % 3]), () => isles.easel(n % 2 ? 'ors' : 'hands'), () => isles.planter('#e8e2d2')]],
  clinic: (n) => [[gear.scale, () => W.seats(3, SEATS[n % 6]), gear.basin, () => W.plant(n), () => W.bench(1.4, WOODS[n % 5], true), () => W.cupboard('#dfe3e6', true)], [() => isles.tea(SEATS[(n + 2) % 6], '#dfeaf0'), () => isles.easel(n % 2 ? 'hands' : 'ors'), () => isles.twins(3, SEATS[n % 6]), () => isles.planter('#8fae9a')]],
  school: (n) => [[gear.sports, () => W.shelf('books', n, 1.2, 1.5, WOODS[n % 5]), gear.shoes, () => W.bench(1.6, WOODS[n % 5]), () => W.trunk('#2f5f8f'), () => W.plant(n)], [() => isles.desks(WOODS[n % 5]), () => isles.desks(WOODS[n % 5]), () => isles.easel(['abc', 'tables', 'elements'][n % 3])]],
  college: (n) => [[() => W.shelf('books', n, 1.4, 1.9, WOODS[2]), () => W.bench(1.8, WOODS[2], true), () => W.plant(n), () => W.shelf('books', n + 1, 1.4, 1.9, WOODS[2])], [() => isles.desks(WOODS[2]), () => isles.easel('elements')]],
  hotel: (n) => [[gear.luggage, () => W.plant(n), () => W.sofa(1.8, SEATS[n % 6]), () => W.plant(n + 2), () => W.filter()], [() => isles.tea(WOODS[n % 5], '#f4efe2'), () => isles.planter(WOODS[(n + 2) % 5])]],
  hall: (n) => [[() => W.bench(1.8, WOODS[n % 5], true), () => W.plant(n), () => W.plant(n + 1), () => W.seats(4, SEATS[n % 3])], []],
};

/** Reads what a place is from its name, in English or Hindi, when its category does not say it. */
export function sortOf(place: Place): string | null {
  const name = `${place.name} ${place.nameHi}`;
  const is = (r: RegExp): boolean => r.test(name);
  if (['shop', 'food', 'fuel', 'station', 'locality', 'chowk', 'park'].includes(place.cat)) return null;
  if (place.cat === 'church' || is(/church|गिरजा/i)) return 'church';
  if (is(/school|(?<!महा|विश्व)विद्यालय/i)) return 'school';
  if (place.cat === 'other' && !is(/cent(re|er)|office|institute/i) && [place.name, place.nameHi].some((t) => /(nagar|tola|chowk|mor|bus stop|नगर|टोला|चौक|मोड़|बस स्टॉप)(, godda)?$/i.test(t))) return null;
  if (is(/cinema|सिनेमा/i)) return 'cinema';
  if (is(/indoor stadium|bidyapati|vidyapati|विद्यापति|marriage hall|agrasen bhawan|dance|puja samiti|पूजा समिति|yuva samiti|martial arts|dhyan-yog/i)) return 'hall';
  if (place.cat === 'office' && is(/post office|डाकघर/i)) return 'post';
  if (['other', 'landmark'].includes(place.cat)) {
    if (is(/hospital|अस्पताल/i)) return 'hospital';
    if (is(/sub ?cent(re|er)|clinic|dental|diagnostic|patholab|medical|homeo|health care|cure|चिकित्सा|मेडिकल/i)) return 'clinic';
    if (is(/academy|classes|coaching|study|स्टडी|computer centre|gurukul/i)) return 'school';
    return 'office';
  }
  return place.cat;
}

/** The nearest plain house to Kargil Chowk with a room of 5 by 5 m whose door opens to a street. */
function chooseHome(play: Play): number {
  const { rooms, world } = play;
  const near = world.around(0, 0, 150).filter((b) => b.place < 0 && ['house', 'apartment'].includes(b.kind) && !rooms.force.has(b.index)).sort((p, q) => Math.hypot(p.cx, p.cz) - Math.hypot(q.cx, q.cz));
  for (const b of near) {
    rooms.force.set(b.index, 'home');
    const plan = rooms.plan(b);
    if (plan && plan.w >= 5 && plan.d >= 5 && Math.hypot(plan.x, plan.z) < 150) {
      const [ox, oz] = [Math.sin(plan.ry), Math.cos(plan.ry)];
      const [x, z] = [plan.x + ox * 1.3, plan.z + oz * 1.3];
      const road = world.nearest(x, z);
      let at = { x, y: plan.y, z };
      const step = road ? Math.max(1, road.dist / 0.15) : 0;
      if (road && road.dist < 14) for (let i = 0; i < step; i++) at = world.walk(at.x, at.y, at.z, (road.x - x) / step, (road.z - z) / step, 0.32);
      if (road && Math.hypot(at.x - road.x, at.z - road.z) < 0.6) return b.index;
    }
    rooms.force.delete(b.index);
  }
  return -1;
}

/** Buildings whose street side is too shallow, or walled up by a neighbour, get their door on another side. */
function turnDoors(play: Play): void {
  const { rooms, world } = play;
  for (const p of world.raw.places) {
    const b = p.building >= 0 && sortOf(p) && !rooms.site.has(p.building) ? world.buildings[p.building] : null;
    if (!b || play.city.custom.has(b.index)) continue;
    /** How good the door would be on one side: the floor area, or less than nothing. */
    const worth = (front: number): number => {
      b.front = front;
      const plan = rooms.replan(b);
      if (!plan) return -2;
      b.hollow = true;
      let shut = false;
      for (let z = 0.3; z < 1.6; z += 0.3) { const [x, y] = [plan.x + Math.sin(plan.ry) * z, plan.z + Math.cos(plan.ry) * z]; const s = world.push(x, y, 0.32, plan.y); shut ||= Math.hypot(s.x - x, s.z - y) > 0.04; }
      b.hollow = false;
      return shut ? -1 : plan.w * plan.d;
    };
    const was = b.front;
    const now = worth(was);
    if (now > 0) continue;
    let [best, top] = [was, now];
    for (let k = 0; k < b.pts.length / 2; k++) { const v = k === was ? -3 : worth(k); if (v > top) [best, top] = [k, v]; }
    worth(best);
  }
}

/** Counts the places of each type in the order of the list, so that neighbours get different layouts. */
function numbers(world: World): Map<number, number> {
  const [order, next] = [new Map<number, number>(), new Map<string, number>()];
  for (const p of world.raw.places) {
    const type = p.building >= 0 ? sortOf(p) : null;
    if (!type) continue;
    const n = next.get(type) ?? 0;
    order.set(p.building, n);
    next.set(type, n + 1);
  }
  return order;
}

export const indoors: Install = (play) => {
  const { rooms, world } = play;
  drawPrints(world);
  openBank(play);
  openMail(play);
  openSchool(play);
  addPapers(play);
  addMedicine(play);
  openHome(play);
  const order = numbers(world);
  const add = (type: string, layout: Layout, kind: Omit<Kind, 'make'>): void => rooms.add(type, { ...kind, make: [room((q) => { const n = order.get(q.f.plan.b.index) ?? q.f.plan.seed % 12; layout(q, n); if (MORE[type]) q.furnish(...MORE[type](n)); })] });
  add('bank', bank, { hours: [10, 16], door: 'double', w: 9, d: 8 });
  add('office', officeRoom, { hours: [10, 17], door: 'double', w: 10, d: 10 });
  add('court', court, { hours: [10, 16], door: 'double', w: 12, d: 14 });
  add('post', post, { hours: [9, 17], door: 'single', w: 8, d: 9 });
  add('library', library, { hours: [10, 18], door: 'single', w: 8, d: 9 });
  add('police', police, { door: 'single', w: 8, d: 9 });
  add('hospital', hospital, { door: 'double', w: 12, d: 14 });
  add('clinic', clinic, { hours: [9, 21], door: 'single', w: 8, d: 9 });
  add('school', school, { hours: [8, 15], door: 'double', w: 9, d: 9 });
  add('college', college, { hours: [8, 15], door: 'double', w: 12, d: 14 });
  add('temple', temple, { hours: [5, 21], door: 'double', w: 10, d: 10 });
  add('mosque', mosque, { hours: [5, 21], door: 'double', w: 12, d: 14 });
  add('church', church, { hours: [5, 21], door: 'double', w: 10, d: 10 });
  add('hotel', hotel, { door: 'double', w: 10, d: 10 });
  add('home', home, { door: 'single', w: 7, d: 8 });
  add('cinema', cinema, { hours: [11, 23], door: 'double', w: 12, d: 14 });
  add('hall', hall, { door: 'double', w: 12, d: 14 });
  if (!rooms.force.has(BIDYAPATI)) rooms.force.set(BIDYAPATI, 'hall');
  const mine = chooseHome(play);
  rooms.rule((_b, place) => place && sortOf(place));
  turnDoors(play);
  const plan = mine >= 0 ? rooms.plan(world.buildings[mine]) : null;
  if (plan) {
    const sign = board('मेरा घर', 'My home', 4, 1.7, 0.46);
    sign.position.set(plan.x + Math.sin(plan.ry) * 0.34, plan.y + plan.doorH + 0.42, plan.z + Math.cos(plan.ry) * 0.34);
    sign.rotation.y = plan.ry + Math.PI;
    play.scene.add(sign);
    let on = false;
    play.key('KeyN', () => {
      on = !on || Math.hypot(play.me.x - plan.x, play.me.z - plan.z) > 400;
      play.guide(on ? { x: plan.x + Math.sin(plan.ry) * 1.6, z: plan.z + Math.cos(plan.ry) * 1.6 } : null);
      play.say(on ? 'The way home is on the map' : 'Way home hidden', on ? 'घर का रास्ता नक्शे पर है' : 'रास्ता हटा दिया');
    });
  }
  let told = false;
  return {
    update: () => {
      if (play.me.ride) lastRide.v = play.me.ride;
      if (told || play.time < 4 || play.busy) return;
      told = true;
      if (plan && welcome(play)) play.say('Your home is near Kargil Chowk. Press N to see the way.', 'आपका घर कारगिल चौक के पास है। रास्ता देखने के लिए N दबाइए।');
    },
  };
};
