import * as THREE from 'three';
import { scrap } from '../city';
import { Kit, type Look } from '../models';
import { num, obj, type Choice, type Play, type Stage } from '../play';
import { bed, chair, lamp, mat, plant, shelf, sofa, STEELS, table, wallPieces as W, WOODS } from './furniture';
import { count, CUP, helper, KEY, NOTES, pen, person, player, rs, service, SLIP, waiting, type Served } from './common';
import { FRIENDS, mail } from './civic';
import { dim, sheet } from './sheet';
import { PI, walls, type Frame, type Piece, type Space } from './space';

const HOST: Partial<Look> = { head: 'bare', over: 'vest', neck: 'tie', wear: 'shirt' };
/** Time passes while the room gets dark: until a given hour of the next morning, or for some hours. */
export async function sleep(q: Space, s: Stage, o: { bed: [number, number] | null; turn?: number; h?: number; until?: number; hours?: number; gain: number }): Promise<void> {
  const { play } = q;
  const hours = o.hours ?? ((o.until ?? 6.5) - play.hour + 24) % 24;
  if (o.bed) await q.sit(s, ...o.bed, o.turn ?? 0, o.h ?? 0.58, 'lie');
  await s.wait(0.5);
  play.tone([392, 330], 1.6, 0.02, 'sine');
  let gone = 0;
  await s.tween(o.hours ? 2.6 : 4.2, (t) => { const want = hours * t; play.skip(want - gone); gone = want; dim(play, Math.sin(Math.min(1, t * 1.6) * PI * 0.5) * 0.88); });
  play.feed(o.gain);
  await s.tween(0.7, (t) => dim(play, 0.88 * (1 - t)));
  dim(play, 0);
}
interface Bed { t: Frame; at: [number, number]; turn: number; h: number }
/** A guest bed with a small table; the player's head lies at the wall. */
const bedSet = (n: number, kind: 'wood' | 'charpai' | 'ward' = 'wood', w = 1.1): Piece => ({ w: w + 0.6, d: 2.15, spot: [w / 2 + 0.05, 1.6], solids: [[-w / 2 - 0.3, 0, w / 2 - 0.3, 2.12], [w / 2 - 0.26, 0, w / 2 + 0.24, 0.46]], draw: (t) => { t.put(bed(kind, ['sheet1', 'sheet2', 'sheet3', 'sheet4'][n % 4], w), -0.3, 0).put(table(0.44, 0.4, WOODS[2], 0.5), w / 2, 0.02).put(lamp(), w / 2, 0.2, 0, 0.52); } });
const bedAt = (t: Frame, w = 1.1): Bed => ({ t, at: t.at(-0.3, 1.02), turn: t.turn + PI, h: 0.6 + (w > 2 ? 0 : 0) });

function reception(q: Space, n: number, o: { w?: number; c: string; top: string; sides?: ('back' | 'left' | 'right')[] }): Served | null {
  const got = service(q, { w: Math.min(o.w ?? 2.8, q.w - 0.3), c: o.c, top: o.top, style: 'panel', staff: 1, look: { ...HOST, woman: n % 2 === 1 }, signs: ['reception'], sides: o.sides ?? ['back', 'left', 'right'], prefer: 'any', pc: true, seed: n, tops: (t, w, z) => { t.paint((k) => { k.lathe([[0.05, 0], [0.07, 0.03], [0.02, 0.06]], '#d9a92f', -w / 2 + 0.3, 1.05, z + 0.5, 10).cyl(0.05, 0.04, 0.16, '#cfe0ea', w / 2 - 0.25, 1.13, z + 0.3, 8); for (let i = 0; i < 6; i++) k.ball(0.04, ['#c2352e', '#f2c230', '#ffffff'][i % 3], w / 2 - 0.25 + Math.cos(i * 1.05) * 0.05, 1.27 + (i % 2) * 0.05, z + 0.3 + Math.sin(i * 1.05) * 0.05, undefined, 5); }).print('keys', -w * 0.18, 1.72, 0.03, Math.min(1.3, w * 0.55)).paint((k) => { k.box(Math.min(1.3, w * 0.55) + 0.08, Math.min(1.3, w * 0.55) * 0.66 + 0.08, 0.02, '#3a2416', -w * 0.18, 1.72, 0.012); }); } });
  return got;
}
/** The register is signed, the key handed over, and the night passes. */
async function book(q: Space, got: Served, beds: [string, string, number][], to: { spot: [number, number]; bed: Bed | null }): Promise<void> {
  const { play } = q;
  const items: Choice[] = beds.map(([en, hi, price]) => ({ en, hi, price }));
  const i = await play.menu('A room until the morning?', 'सुबह तक के लिए कमरा?', items);
  if (i < 0) return;
  if (play.money < beds[i][2]) { play.pay(beds[i][2]); return; }
  const who = got.staff[0];
  const me = player(q);
  await q.scene([who], async (s) => {
    await q.walk(s, 'me', ...got.t.spot);
    await s.face('me', who.x, who.z);
    play.tone([2093], 0.6, 0.03, 'sine');
    await pen(q, s, me, 1.6);
    if (!play.pay(beds[i][2])) return;
    await q.pass(s, me, who.h, q.prop(NOTES()));
    await count(q, s, who.h, 0.7);
    const [kx, kz] = got.t.at(-got.w * 0.18, got.lane - 0.05);
    await s.go(who.h, kx, kz);
    await s.face(who.h, ...got.t.at(-got.w * 0.18, -1));
    who.h.act('reach', 0.9);
    await s.wait(0.8);
    const key = q.prop(KEY());
    who.h.hold(key);
    await s.go(who.h, who.x, who.z);
    await s.face(who.h, ...got.t.spot);
    await q.pass(s, who.h, me, key);
    play.say('Good night. Tea is at seven.', 'शुभ रात्रि। चाय सात बजे मिलेगी।');
    await q.walk(s, 'me', ...to.spot, 1.9);
    me.hold(null);
    play.noise(400, 0.25, 0.12);
    await sleep(q, s, { bed: to.bed?.at ?? null, turn: to.bed?.turn, h: to.bed?.h, gain: 100 });
    if (to.bed) await q.rise(s, to.spot);
    play.say('Good morning! You slept well.', 'सुप्रभात! अच्छी नींद आई।');
  });
}
const DOOR = (n: number, c: string): Piece => ({ w: 1.15, d: 0.14, solids: [], tall: 2.3, spot: [0, 0.55], draw: (t) => { t.paint((k) => { k.box(1.08, 2.16, 0.06, '#efe6d2', 0, 1.08, 0.03).box(0.9, 2.04, 0.08, c, 0, 1.02, 0.05).box(0.62, 0.7, 0.03, WOODS[1], 0, 1.5, 0.095).box(0.62, 0.7, 0.03, WOODS[1], 0, 0.6, 0.095).ball(0.035, '#d9a92f', 0.36, 1.02, 0.12).box(0.24, 0.12, 0.02, '#d9a92f', 0, 1.94, 0.1); }); void n; } });
const stairs = (): Piece => ({ w: 1.3, d: 2.7, spot: [0, 3.15], solids: [[-0.65, 0, 0.65, 2.65]], draw: (t) => { t.paint((k) => { for (let i = 0; i < 10; i++) k.box(1.2, 0.17 * (i + 1), 0.27, i % 2 ? '#e0dacb' : '#cfc6b2', 0, (0.17 * (i + 1)) / 2, 2.52 - i * 0.26).box(0.7, 0.012, 0.27, '#8f2f3a', 0, 0.17 * (i + 1) + 0.006, 2.52 - i * 0.26); for (const x of [-0.6, 0.6]) { for (let i = 0; i < 10; i += 2) k.cyl(0.018, 0.018, 0.85, '#c9a24a', x, 0.17 * (i + 1) + 0.42, 2.52 - i * 0.26, 6); k.box(0.06, 0.06, 2.9, '#5b3a22', 0, 0, 0, [0.575, 0, 0], [x, 1.8, 1.32]); } }); } });
const lounge = (c: string, rug: string, n: number): Piece => ({ w: 2.7, d: 2.4, solids: [[-0.95, 0, 0.95, 0.8], [-0.5, 1.2, 0.5, 1.7]], draw: (t) => { t.print(rug, 0, 0.013, 1.4, 2.5, 0, true).put(sofa(1.9, c)).put(table(0.95, 0.5, WOODS[2], 0.42), 0, 1.2).print('news', 0.2, 0.447, 1.45, 0.22, 0.4, true).put(plant(n), -0.24, 1.28, 0, 0.44, 0.5); if (t.q.cast.length < 4) t.who({ x: 0.4, z: 0.42, turn: PI, pose: 'sit', seat: 0.5, look: { over: 'jacket' }, acts: [[null, 5], ['drink', 2], ['talk', 2]] }); } });

export function hotel(q: Space, n: number): void {
  const name = `${q.f.plan.place?.name ?? ''} ${q.f.plan.place?.nameHi ?? ''}`;
  if (/hostel|rest house|guest|गेस्ट/i.test(name)) return guestHouse(q, n);
  [lobby, corridor, diner, guestHouse][n % 4](q, n);
}
const ROOMS: [string, string, number][] = [['Single room', 'एक पलंग का कमरा', 600], ['Double room', 'दो पलंग का कमरा', 900]];
function lobby(q: Space, n: number): void {
  walls(q, [4, 0, 7][n % 3], 'marble');
  const got = reception(q, n, { c: [WOODS[2], '#7a2f3a', '#2f4a3f'][n % 3], top: '#e8dcc4', sides: q.d > 7 ? ['left', 'back', 'right'] : ['back', 'left', 'right'] });
  const up = q.place(stairs(), ['back', 'right', 'left'], 'ends');
  const door = up ? null : q.place(DOOR(1, WOODS[2]), ['back', 'right', 'left']);
  if (got) q.use(got.t.spot, 'Take a room', 'कमरा लीजिए', () => book(q, got, ROOMS, { spot: (up ?? door ?? got.t).spot, bed: null }));
  for (let i = 0; i < Math.min(3, Math.floor(q.area / 24)); i++) q.place(lounge(['#7a2f3a', '#8a6a3a', '#2f4a6b'][(i + n) % 3], ['rug', 'dari1', 'dari2'][(i + n) % 3], i), i % 2 ? ['left', 'right', 'back'] : ['right', 'left', 'back'], 'any');
  if (q.w > 6.5 && q.d > 6.5) for (const x of [-q.w / 4 - 0.3, q.w / 4 + 0.3]) q.try({ w: 0.5, d: 0.5, draw: (t) => { t.paint((k) => { k.cyl(0.18, 0.18, q.h, '#e8d6b0', 0, q.h / 2, 0.25, 16).box(0.46, 0.2, 0.46, '#5b3a22', 0, 0.1, 0.25).box(0.46, 0.16, 0.46, '#c9a24a', 0, q.h - 0.08, 0.25); }); } }, x, -q.d * 0.45);
  q.place({ ...mat('rug', 2, 1.4) }, ['front'], 'mid');
  q.fill([() => W.plant(1), () => ({ w: 1.1, d: 0.5, draw: (t: Frame) => { t.paint((k) => { k.box(1.04, 0.62, 0.42, WOODS[2], 0, 0.31, 0.23).box(1, 0.5, 0.38, '#3f8fa8', 0, 0.9, 0.23).box(1.04, 0.05, 0.42, '#23262a', 0, 1.17, 0.23); for (let i = 0; i < 6; i++) k.ball(0.04, i % 2 ? '#e8622f' : '#f2c230', -0.36 + i * 0.14, 0.84 + (i % 3) * 0.1, 0.425, [1.5, 0.8, 0.3], 6); }); } }), () => W.plant(3), () => W.plant(2), () => W.sofa(1.8, '#8a6a3a'), () => W.cupboard(WOODS[2], true)], 5);
  helper(q, { woman: false, wear: 'uniform', top: '#7a2f3a', low: '#23262a', over: 'none', head: 'cap', accent: '#7a2f3a' }, 'carry');
  if (q.w > 4) q.window('right'); q.window('left');
  q.lights(11, 1, 'bulb');
  q.hang('tv', 0.95, 2.1);
  q.dress(['paint1', 'paint2', 'cal2', 'paint3', 'rooms', 'rail'], 6);
}
/** Numbered doors along a runner; the last room stands open with its bed. */
function corridor(q: Space, n: number): void {
  walls(q, [5, 1, 9][n % 3], 'mosaic');
  const c = [WOODS[2], '#3f5f7a', '#7a3b2c'][n % 3];
  const got = reception(q, n, { w: 2, c, top: '#e8dcc4', sides: ['right', 'left', 'back'] });
  const own = q.place(bedSet(n, 'wood', 1.2), ['back'], 'ends');
  if (own) { const side = own.x < 0 ? 1 : -1; q.try({ w: 0.1, d: 1.9, draw: (t) => { t.paint((k) => { k.box(0.08, q.h, 1.86, '#efe3c6', 0, q.h / 2, 0.95).box(0.1, 1.1, 1.86, c, 0, 0.55, 0.95); }); } }, own.x + side * 1.05, -q.d); }
  if (own) own.print('curtain1', 0.86, 1.2, 2.18, 0.5, 0, false, false, 1.9);
  for (let i = 0; i < Math.min(7, Math.floor((q.d + q.w) / 2.2)); i++) q.place(DOOR(i, c), i % 2 ? ['left', 'right', 'back'] : ['right', 'left', 'back'], 'any');
  q.rug('dari1', 0, -q.d * 0.5, 1.4, Math.min(q.d - 1.8, 7));
  if (got) q.use(got.t.spot, 'Take a room', 'कमरा लीजिए', () => book(q, got, ROOMS, { spot: own ? own.spot : got.t.spot, bed: own ? bedAt(own, 1.2) : null }));
  waiting(q, 1, { kind: 'seats', c: '#7a2f3a' });
  q.fill([() => W.plant(1), () => W.trunk('#7a2f2a'), () => W.sofa(1.5, '#3f5f7a'), W.filter, () => W.plant(2), () => W.cupboard(WOODS[1])], 4);
  helper(q, { woman: true, wear: 'saree', head: 'pallu' });
  q.lights(10, 0, 'bulb');
  q.dress(['rooms', 'paint1', 'cal1', 'nosmoke', 'paint3', 'silence'], 6);
}
/** Reception beside the dining room. */
function diner(q: Space, n: number): void {
  walls(q, [3, 8, 0][n % 3], 'tiles');
  const got = reception(q, n, { w: 2.2, c: ['#3f7d55', '#a8542f', '#2f4a6b'][n % 3], top: WOODS[3], sides: ['right', 'back', 'left'] });
  const up = q.place(DOOR(0, WOODS[0]), ['back', 'left'], 'ends');
  if (got) q.use(got.t.spot, 'Take a room', 'कमरा लीजिए', () => book(q, got, ROOMS, { spot: (up ?? got.t).spot, bed: null }));
  let made = 0;
  q.rows({ w: 1.6, d: 2, solids: [[-0.7, 0.2, 0.7, 1.8]], draw: (t) => {
    const cloth = ['#b3362a', '#f4f1ea', '#3f7d55'][(n + made) % 3];
    t.put(table(1.2, 0.8, WOODS[1]), 0, 0.6).paint((k) => { k.box(1.24, 0.02, 0.84, cloth, 0, 0.77, 1).box(1.24, 0.2, 0.01, cloth, 0, 0.68, 1.42).box(1.24, 0.2, 0.01, cloth, 0, 0.68, 0.58).cyl(0.03, 0.035, 0.12, '#c9ccd0', 0, 0.84, 1, 8).cyl(0.02, 0.02, 0.1, '#c2352e', 0.12, 0.83, 1.02, 6); for (const x of [-0.32, 0.32]) for (const z of [0.78, 1.22]) k.cyl(0.13, 0.1, 0.02, '#d8dbde', x, 0.79, z, 12).cyl(0.03, 0.03, 0.09, '#c9ccd0', x + 0.2, 0.83, z, 8); });
    for (const x of [-0.32, 0.32]) t.put(chair(n % 2 ? 'wood' : 'steel', n % 2 ? WOODS[0] : '#8a5a3a'), x, 0.36).put(chair(n % 2 ? 'wood' : 'steel', n % 2 ? WOODS[0] : '#8a5a3a'), x, 1.64, PI);
    if (made++ < 2) { t.who({ x: -0.32, z: 0.38, turn: PI, pose: 'sit', seat: 0.46, look: { over: 'jacket' }, acts: [['eat', 6], [null, 2], ['talk', 2]] }); }
  } }, [-q.w / 2 + 0.3, -q.d + 0.6, q.w / 2 - 1.9, -1.6], 0.55, 0.35, 0, 6);
  helper(q, { woman: false, wear: 'uniform', top: '#f4f1ea', low: '#23262a', over: 'apron', head: 'cap', accent: '#a3262c' }, 'carry');
  waiting(q, 1, { w: 1.6 });
  q.fill([W.filter, () => W.shelf('pots', n, 1.4, 1.8, WOODS[2]), () => W.plant(2), W.cooler, () => W.plant(4), () => W.sofa(1.6, '#7a4a2c')], 5);
  q.window('left'); q.window('left'); q.window('back');
  q.lights(11, 2, 'tube');
  q.hang('tv', 0.95, 2.15);
  q.dress(['paint3', 'cal3', 'rooms', 'clean', 'paint2', 'notice5'], 6);
}
/** Plain guest house: a desk by the door and beds in the room itself. */
function guestHouse(q: Space, n: number): void {
  walls(q, [9, 2, 3, 11][n % 4], n % 2 ? 'cement' : 'red');
  const got = reception(q, n, { w: 1.6, c: WOODS[n % 5], top: WOODS[(n + 2) % 5], sides: ['left', 'right', 'back'] });
  const beds: Frame[] = [];
  for (let i = 0; i < Math.min(6, Math.floor(q.area / 11) + 1); i++) { const t = q.place(bedSet(i + n, n % 2 ? 'charpai' : 'wood', 0.95), i % 3 === 2 ? ['left', 'right', 'back'] : ['back', 'right', 'left'], 'ends'); if (t) beds.push(t); }
  const own = beds[0];
  if (beds[1]) { const [x, z] = beds[1].at(-0.3, 1.02); q.who({ x, z, turn: beds[1].turn + PI, pose: 'lie', seat: 0.6, look: { woman: false, over: 'none' }, acts: [['sleep', 9]] }); beds[1].paint((k) => { k.box(0.9, 0.1, 1.2, '#7a2f3a', -0.3, 0.74, 1.35); }); }
  if (got) q.use(got.t.spot, 'Take a bed', 'बिस्तर लीजिए', () => book(q, got, [['Bed for the night', 'रात भर का बिस्तर', 250]], { spot: own ? own.spot : got.t.spot, bed: own ? bedAt(own) : null }));
  person(q, 0.8, -q.d * 0.5, 0.6, { woman: false, over: 'shawl' }, [['drink', 3], [null, 4]]);
  q.fill([() => W.trunk('#2f5f8f'), W.matka, () => W.trunk('#7a3b2c'), () => W.cupboard(STEELS[1]), () => W.bench(1.6), () => W.plant(1), W.bin], 5);
  q.window('left'); q.window('right');
  q.lights(9, 1, 'bulb');
  q.dress(['cal2', 'rooms', 'paint1', 'notice5', 'clean', 'rail'], 6);
}

interface Home { box: number; told: boolean; sign: number }
let own: Home;
export function openHome(play: Play): void {
  own = play.state('home', (raw) => { const o = obj(raw); return { box: Math.round(num(o.box, 0, 0, 1e8)), told: o.told === true, sign: 0 }; });
  play.goods.set('grey-shawl', { en: 'Grey wool shawl', hi: 'ऊनी स्लेटी शॉल', kind: 'cloth', color: '#7a7d84', look: { over: 'shawl', accent: '#7a7d84' } });
  play.goods.set('monkey-cap', { en: 'Red monkey cap', hi: 'लाल मंकी कैप', kind: 'cloth', color: '#a3262c', look: { head: 'monkey', accent: '#a3262c' } });
  play.goods.set('white-kurta', { en: 'White kurta', hi: 'सफ़ेद कुर्ता', kind: 'cloth', color: '#f1ece0', look: { wear: 'kurta', top: '#f1ece0', low: '#e6dfcc' } });
  play.goods.set('town-photo', { en: 'Framed picture of Kargil Chowk', hi: 'कारगिल चौक की तस्वीर', kind: 'keepsake', color: '#d97a34' });
  play.goods.set('letter-ranchi', { en: 'Letter from Ranchi', hi: 'रांची की चिट्ठी', kind: 'paper', color: '#f6e3b8' });
  play.goods.set('letter-dumka', { en: 'Letter from Dumka', hi: 'दुमका की चिट्ठी', kind: 'paper', color: '#dfe9f2' });
  play.goods.set('letter-hansdiha', { en: 'Letter from Hansdiha', hi: 'हंसडीहा की चिट्ठी', kind: 'paper', color: '#f2dfe0' });
}
/** Things of the family wait in the wardrobe the first time. */
export function welcome(play: Play): boolean {
  if (own.told) return false;
  own.told = true;
  for (const id of ['grey-shawl', 'monkey-cap', 'white-kurta', 'town-photo']) if (!play.bag.some((b) => b.id === id)) play.give(id);
  return true;
}
const arrived = (play: Play): boolean => mail.sent >= 0 && !mail.got && (play.day > mail.sent + 1 || (play.day === mail.sent + 1 && play.hour >= Math.min(mail.hour, 9)));

export function home(q: Space): void {
  const { play, w, d } = q;
  const me = player(q);
  q.f.look({ wall: '#f3e2b8', dado: '#4f8a83', floor: 'red', trim: '#2f5d50', ceiling: '#f2ead9' });
  const kitchen = q.place({ w: 1.9, d: 0.66, spot: [-0.2, 1.1], tall: 1.9, draw: (t) => {
    t.paint((k) => { k.box(1.86, 0.84, 0.6, '#c9b9a0', 0, 0.42, 0.31).box(1.9, 0.05, 0.64, '#3a3d42', 0, 0.86, 0.32).box(0.62, 0.1, 0.36, '#c9ccd0', -0.35, 0.93, 0.32); for (const x of [-0.5, -0.2]) k.ring(0.075, 0.014, '#23262a', x, 0.99, 0.32, [PI / 2, 0, 0]); k.lathe([[0.09, 0], [0.13, 0.05], [0.13, 0.12], [0.11, 0.14]], '#c9ccd0', -0.5, 1, 0.32, 14).cyl(0.13, 0.13, 0.012, '#c9ccd0', 0.3, 0.9, 0.32, 14).box(0.38, 0.02, 0.24, '#c9a96a', 0.66, 0.9, 0.34).cyl(0.13, 0.14, 0.44, '#b3261e', 0.72, 0.24, 0.72 - 0.32, 12).box(1.8, 0.03, 0.22, WOODS[1], 0, 1.55, 0.12); for (let i = 0; i < 9; i++) k.cyl(0.06, 0.06, 0.15, ['#c9ccd0', '#d9a92f', '#c9ccd0', '#b5653f'][i % 4], -0.78 + i * 0.195, 1.645, 0.13, 10); for (let i = 0; i < 4; i++) k.cyl(0.004, 0.004, 0.18, '#c9ccd0', -0.6 + i * 0.18, 1.4, 0.05, 4).ball(0.035, '#c9ccd0', -0.6 + i * 0.18, 1.3, 0.05, [1, 1, 0.4]); });
  } }, ['right', 'left', 'back'], 'ends');
  const cot = q.place(bedSet(0, 'wood', 1.15), ['back', 'left', 'right'], 'ends');
  const wardrobe = q.place({ w: 1.75, d: 0.95, tall: 2.1, spot: [0.35, 1.35], solids: [[-0.85, 0, 0.1, 0.55]], draw: (t) => {
    t.paint((k) => { k.box(0.94, 1.95, 0.5, '#4f7a86', -0.38, 1, 0.26).box(0.9, 0.08, 0.46, '#23262a', -0.38, 0.05, 0.26).box(0.012, 1.8, 0.01, '#23262a', -0.38, 1.05, 0.515).box(0.3, 1.2, 0.012, '#c4d6de', -0.61, 1.2, 0.516).box(0.03, 0.14, 0.04, '#d8d2c0', -0.33, 1.05, 0.53).box(0.8, 0.22, 0.4, '#8a6240', -0.38, 2.09, 0.25); });
    t.paint((k) => { k.box(0.86, 0.03, 0.03, '#c9ccd0', 0.45, 2.02, 0.92).box(0.03, 0.03, 0.9, '#c9ccd0', 0.87, 2.02, 0.47); }).print('curtain3', 0.78, 1.1, 0.47, 0.8, PI / 2, false, false, 1.8);
  } }, ['right', 'left', 'back'], 'door');
  const wall = q.place({ w: 1.5, d: 0.36, spot: [0, 0.9], tall: [0, 1.85], draw: (t) => { t.put(shelf(1.46, 1.4, WOODS[2], 'books', 2), 0, 0); } }, ['left', 'right', 'back', 'front'], 'any');
  const chest = q.place({ w: 0.9, d: 0.52, spot: [0, 0.98], draw: (t) => { t.put(table(0.84, 0.46, WOODS[1], 0.6)).paint((k) => { k.lathe([[0.05, 0], [0.12, 0.06], [0.12, 0.13], [0.05, 0.2], [0.02, 0.22]], '#b5653f', -0.2, 0.62, 0.24, 14).box(0.05, 0.008, 0.008, '#17120f', -0.2, 0.835, 0.24).box(0.26, 0.16, 0.2, '#2f5f8f', 0.18, 0.7, 0.24).box(0.05, 0.05, 0.012, '#d9a92f', 0.18, 0.7, 0.345); }); } }, ['left', 'right', 'back', 'front'], 'any');
  const dine = q.place({ w: 1.3, d: 1.5, spot: [-0.45, 1.75], solids: [[-0.45, 0.1, 0.45, 1.3]], draw: (t) => { t.put(table(0.84, 0.62, WOODS[3], 0.7), 0, 0.12).put(chair('plastic', '#b3362a'), 0, 1.05, PI).paint((k) => { k.cyl(0.05, 0.04, 0.12, '#c9ccd0', 0.26, 0.78, 0.3, 10).cyl(0.1, 0.08, 0.05, '#d9a92f', -0.22, 0.74, 0.3, 12); for (let i = 0; i < 4; i++) k.ball(0.035, ['#e8a03a', '#c2352e'][i % 2], -0.22 + (i % 2) * 0.06 - 0.03, 0.78, 0.27 + Math.floor(i / 2) * 0.06); }); } }, ['left', 'right', 'back'], 'any');
  q.place(mat('dari3', 1.9, 1.2), ['left', 'right', 'back'], 'any');
  q.stick('home', 'front', Math.min(w / 2 - 0.45, 1.3), 1.75, 0.7, '#5b3a22');
  const letterAt = dine ?? chest;

  if (cot) q.use(cot.spot, 'Bed', 'बिस्तर', async () => {
    const night = play.hour >= 19 || play.hour < 5;
    const i = await play.menu('Rest?', 'आराम करेंगे?', [{ en: 'Sleep until morning', hi: 'सुबह तक सोइए' }, { en: 'A nap of one hour', hi: 'एक घंटे की झपकी' }]);
    if (i < 0) return;
    const b = bedAt(cot, 1.15);
    await q.scene([], async (s) => {
      await q.walk(s, 'me', ...cot.spot);
      await sleep(q, s, { bed: b.at, turn: b.turn, h: b.h, until: 6.5, hours: i ? 1 : undefined, gain: i ? 25 : 100 });
      await q.rise(s, cot.spot);
      play.say(i ? 'A good nap' : 'Good morning', i ? 'अच्छी झपकी ली' : night ? 'सुप्रभात' : 'सुबह हो गई');
    });
  });
  if (wardrobe) q.use(wardrobe.spot, 'Wardrobe', 'कपड़ों की अलमारी', async () => {
    const mine = play.bag.map((b) => ({ id: b.id, thing: play.goods.get(b.id) })).filter((b) => b.thing?.kind === 'cloth').slice(0, 9);
    if (!mine.length) { play.say('The wardrobe is empty. Buy clothes in the bazaar.', 'अलमारी खाली है। बाज़ार से कपड़े लीजिए।'); return; }
    const i = await play.menu('What will you wear?', 'क्या पहनेंगे?', mine.map((b) => ({ en: `${b.thing?.en}${play.worn.includes(b.id) ? ' (take off)' : ''}`, hi: `${b.thing?.hi}${play.worn.includes(b.id) ? ' (उतारिए)' : ''}` })));
    if (i < 0) return;
    await q.scene([], async (s) => {
      await q.walk(s, 'me', ...wardrobe.spot);
      await s.face('me', ...wardrobe.at(-0.38, 0.3));
      me.act('reach', 1);
      play.noise(700, 0.3, 0.08);
      await s.wait(0.9);
      me.hold(q.prop(new Kit().box(0.3, 0.1, 0.24, mine[i].thing?.color ?? '#b5402f', 0, 0, 0)));
      const veil = q.prop(new Kit().box(0.95, 1.9, 0.03, '#5f8f7a', 0, 0.98, 0).box(0.95, 0.06, 0.035, '#c9542f', 0, 0.12, 0));
      const [vx, vz] = wardrobe.at(0.42, 0.95);
      veil.position.set(vx, 0.02, vz);
      veil.rotation.y = wardrobe.turn;
      await q.sit(s, ...wardrobe.at(0.42, 0.5), wardrobe.turn + PI, 0.45, 'stand');
      q.f.group.add(veil);
      play.noise(1900, 0.35, 0.05);
      me.act('count', 1.5);
      await s.wait(1.5);
      me.hold(null);
      play.wear(mine[i].id);
      veil.visible = false;
      play.noise(1900, 0.3, 0.05);
      await q.rise(s, wardrobe.spot);
      me.act('wave', 0.8);
      await s.wait(0.6);
    });
  });
  if (kitchen) {
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.05, 8), q.shine);
    fire.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fire.geometry.attributes.position.count * 3).map((_, i) => [0.2, 0.55, 1][i % 3]), 3));
    const [fx, fz] = kitchen.at(-0.5, 0.32);
    fire.position.set(fx, 0.995, fz);
    fire.visible = false;
    q.f.add(fire);
    q.use(kitchen.spot, 'Stove', 'चूल्हा', async () => {
      const own0 = play.bag.map((b) => ({ id: b.id, thing: play.goods.get(b.id) })).filter((b) => b.thing?.kind === 'food').slice(0, 5);
      const cook: [string, string, number, number][] = [['Tea', 'चाय', 6, 8], ['Khichdi', 'खिचड़ी', 20, 35], ['Roti and vegetables', 'रोटी-सब्ज़ी', 30, 50]];
      const i = await play.menu('What will you cook?', 'क्या पकाएँगे?', [...cook.map(([en, hi, price]) => ({ en, hi, price })), ...own0.map((b) => ({ en: `Eat: ${b.thing?.en}`, hi: `खाइए: ${b.thing?.hi}` }))]);
      if (i < 0 || (i < 3 && !play.pay(cook[i][2]))) return;
      const id = i < 3 ? '' : own0[i - 3].id;
      if (id && !play.take(id)) return;
      await q.scene([], async (s) => {
        await q.walk(s, 'me', ...kitchen.spot);
        await s.face('me', ...kitchen.at(-0.4, 0));
        if (!id) {
          play.noise(3600, 0.4, 0.06);
          fire.visible = true;
          me.hold(q.prop(new Kit().cyl(0.008, 0.008, 0.26, '#c9ccd0', 0, -0.06, 0, 5).ball(0.03, '#c9ccd0', 0, -0.2, 0, [1, 0.5, 1])));
          me.act('stir', 3);
          for (let k = 0; k < 5; k++) { play.noise(1500 + k * 220, 0.55, 0.05); await s.wait(0.55); }
          fire.visible = false;
          me.hold(null);
        }
        const food = q.prop(i === 0 ? CUP() : new Kit().cyl(0.13, 0.1, 0.03, '#c9ccd0', 0, 0, 0, 14).ball(0.08, ['#e8c25a', '#e8c25a', '#d9a05a'][Math.min(2, i)], 0, 0.02, 0, [1, 0.45, 1]));
        me.hold(food, i === 0 ? 'right' : 'left');
        if (dine) { await q.walk(s, 'me', ...dine.spot); await q.sit(s, ...dine.at(0, 1.02), dine.turn, 0.45); }
        me.act(i === 0 ? 'drink' : 'eat', 2.6);
        await s.wait(2.5);
        play.feed(id ? play.goods.get(id)?.energy ?? 10 : cook[i][3]);
        me.hold(null);
        me.hold(null, 'left');
        if (dine) await q.rise(s, dine.spot);
      });
    });
  }
  if (chest) q.use(chest.spot, 'Money box', 'गुल्लक', async () => {
    const [cash, had] = [play.money, own.box];
    const pick: [string, string, number][] = [['Put in', 'डालिए', 50], ['Put in everything', 'सब डालिए', cash], ['Take out', 'निकालिए', 50], ['Take out everything', 'सब निकालिए', had]];
    const i = await play.menu(`Money box: ${rs(had)}`, `गुल्लक: ${rs(had)}`, pick.map(([en, hi, price], k) => ({ en, hi, price, off: price < 1 || (k < 2 ? cash : had) < price })));
    if (i < 0) return;
    const n = pick[i][2];
    await q.scene([], async (s) => {
      await q.walk(s, 'me', ...chest.spot);
      await s.face('me', chest.x, chest.z);
      if (i < 2) { if (!play.pay(n)) return; own.box += n; me.hold(q.prop(NOTES())); me.act('give', 1.2); } else { if (own.box < n) return; own.box -= n; play.earn(n); me.act('reach', 0.6); }
      for (let k = 0; k < 5; k++) { play.tone([2400 + k * 170], 0.12, 0.02, 'triangle'); await s.wait(0.18); }
      if (i >= 2) { me.hold(q.prop(NOTES())); me.act('count', 0.8); await s.wait(0.8); }
      play.say(`In the box: ${rs(own.box)}`, `गुल्लक में ${rs(own.box)}`);
    });
  });
  if (letterAt) {
    const letter = q.f.add(new Kit().box(0.2, 0.006, 0.13, '#fbf3da', 0, 0, 0).box(0.03, 0.007, 0.03, '#b3261e', 0.07, 0.001, -0.04).mesh());
    const [lx, lz] = letterAt.at(dine ? 0.12 : 0.02, dine ? 0.5 : 0.4);
    letter.position.set(lx, dine ? 0.727 : 0.627, lz);
    letter.rotation.y = letterAt.turn + 0.3;
    q.f.tick(() => { letter.visible = arrived(play); });
    q.use(letterAt.spot, 'Read the letter', 'चिट्ठी पढ़िए', () => q.scene([], async (s) => {
      await q.walk(s, 'me', ...letterAt.spot);
      await s.face('me', lx, lz);
      me.act('give', 0.7);
      await s.wait(0.6);
      me.hold(q.prop(SLIP('#fbf3da')));
      me.act('carry', 20);
      const [from, fromHi, en, hi] = FRIENDS[mail.to];
      mail.got = true;
      const close = sheet(play, `${fromHi} / ${from}`, [[hi, en]], 'letter');
      play.speak(hi);
      await s.wait(6.5);
      close();
      play.give(['letter-ranchi', 'letter-dumka', 'letter-hansdiha'][mail.to]);
      play.feed(5);
      me.hold(null);
    }), () => arrived(play), 1.9);
  }
  if (wall) {
    let shown = '';
    let stock: THREE.Mesh | null = null;
    let wait = 0;
    const frames = [0, 1, 2, 3, 4, 5].map((i) => q.free(0.36, 0.3, 1.95 - Math.floor(i / 3) * 0.0, ['back', 'right', 'left'], -d * (0.3 + (i % 3) * 0.2))).filter((v) => v !== null);
    const show = (): void => {
      const things = play.bag.map((b) => ({ id: b.id, t: play.goods.get(b.id) })).filter((b) => b.t && ['keepsake', 'gadget'].includes(b.t.kind)).slice(0, 14);
      const sheets = play.bag.map((b) => play.goods.get(b.id)).filter((t) => t?.kind === 'paper').slice(0, frames.length);
      const key = [...things.map((t) => t.id), '|', ...sheets.map((t) => t?.en)].join();
      if (key === shown) return;
      shown = key;
      if (stock) scrap(stock);
      const k = new Kit();
      things.forEach(({ id, t }, i) => {
        const [x, y] = [-0.6 + (i % 7) * 0.2, 1.42 + Math.floor(i / 7) * 0.0];
        const [px, pz] = wall.at(x, 0.2 - Math.floor(i / 7) * 0.1);
        const kind = id.length % 4;
        const c = t?.color ?? '#d97a34';
        if (/photo|picture|card/.test(id)) k.box(0.2, 0.15, 0.02, WOODS[2], 0, 0.08, 0, [-0.15, wall.turn, 0], [px, y, pz]).box(0.16, 0.11, 0.022, c, 0, 0.08, 0.002, [-0.15, wall.turn, 0], [px, y, pz]);
        else if (kind === 0) k.lathe([[0.05, 0], [0.06, 0.05], [0.03, 0.1], [0.045, 0.14]], c, px, y, pz, 10);
        else if (kind === 1) k.box(0.1, 0.12, 0.08, c, 0, 0.06, 0, [0, wall.turn, 0], [px, y, pz]).ball(0.045, c, px, y + 0.15, pz);
        else if (kind === 2) k.cyl(0.015, 0.05, 0.05, WOODS[2], px, y + 0.025, pz, 8).ball(0.05, c, px, y + 0.1, pz, [1, 1, 0.4], 8);
        else k.box(0.13, 0.09, 0.09, c, 0, 0.045, 0, [0, wall.turn + 0.2, 0], [px, y, pz]).box(0.06, 0.05, 0.05, '#f4efdf', 0, 0.115, 0, [0, wall.turn, 0], [px, y, pz]);
      });
      sheets.forEach((t, i) => { const f = frames[i]; const [x, z] = q.wall(f.side, f.at, 0.03); const turn = f.side === 'back' ? 0 : f.side === 'left' ? PI / 2 : -PI / 2; k.box(0.3, 0.38 * 0.75, 0.025, WOODS[0], 0, 0, 0, [0, turn, 0], [x, 1.95, z]).box(0.25, 0.23, 0.028, t?.color ?? '#f4efdf', 0, 0, 0.001, [0, turn, 0], [x, 1.95, z]); for (let r = 0; r < 4; r++) k.box(0.17, 0.008, 0.03, '#4a4560', 0, 0.06 - r * 0.04, 0.002, [0, turn, 0], [x, 1.95, z]); });
      stock = k.size ? q.f.add(k.mesh()) : null;
    };
    show();
    q.f.tick((dt) => { if ((wait -= dt) < 0) { wait = 1; show(); } });
    q.use(wall.spot, 'Look at your things', 'अपनी चीज़ें देखिए', () => q.scene([], async (s) => {
      await q.walk(s, 'me', ...wall.spot);
      await s.face('me', wall.x, wall.z);
      me.act('point', 1.2);
      const things = play.bag.map((b) => ({ n: b.n, t: play.goods.get(b.id) })).filter((b) => b.t && ['keepsake', 'gadget', 'paper'].includes(b.t.kind));
      const close = things.length ? sheet(play, 'मेरी यादें / My keepsakes', things.slice(0, 10).map(({ n, t }) => [`${t?.hi}${n > 1 ? ` × ${n}` : ''}`, `${t?.en}`]), 'letter') : null;
      if (!close) play.say('Nothing here yet', 'अभी कुछ नहीं है');
      await s.wait(4);
      close?.();
    }));
  }
  q.try({ w: 2.7, d: 1.9, solids: [[-0.4, 0.68, 0.4, 1.18]], draw: (t) => {
    t.print('rug', 0, 0.012, 0.95, 2.6, 0, true, false, 1.8).put(table(0.78, 0.46, WOODS[2], 0.34), 0, 0.71).put(plant(2), 0.18, 0.86, 0.6, 0.35, 0.45).paint((k) => {
      for (const [x, z, c] of [[-0.75, 0.95, '#c2352e'], [0.75, 0.95, '#2f5f8f'], [0, 0.3, '#e0b23c'], [0, 1.6, '#3f7d55']] as [number, number, string][]) k.box(0.42, 0.1, 0.42, c, x, 0.07, z).box(0.3, 0.02, 0.3, '#f4efdf', x, 0.125, z);
      k.cyl(0.035, 0.028, 0.07, '#f4efdf', -0.2, 0.4, 0.95, 8).cyl(0.035, 0.028, 0.07, '#f4efdf', -0.06, 0.4, 1.05, 8);
    });
  } }, 0, -d * 0.5 - 0.95);
  q.fill([() => ({ w: 1.94, d: 0.8, draw: (t: Frame) => { t.put(sofa(1.9, '#8a5a3a')).paint((k) => { for (const x of [-0.55, 0.5]) k.box(0.4, 0.34, 0.12, x < 0 ? '#c98a2a' : '#3f7d55', 0, 0, 0, [-0.25, 0, 0], [x, 0.64, 0.3]); }); } }), W.matka, () => W.trunk('#7a2f2a'), () => W.plant(1), () => W.trunk('#2f5f8f'), () => W.sacks(1), W.bin], 5);
  q.window('left', undefined, 1, 1.05); q.window('right', undefined, 1, 1.05);
  q.lights(9, 1, 'bulb');
  q.hang('tv', 0.8, 1.9);
  q.dress(['cal1', 'paint1', 'map', 'paint2', 'cal3'], 4);
}
