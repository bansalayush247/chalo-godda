import type { Look, Pose } from '../models';
import { num, obj, type Play } from '../play';
import { bench, chair, lamp, mat, monitor, papers, pinned, shelf, STEELS, table, wallPieces as W, WOODS } from './furniture';
import { clap, helper, office, pen, player, READ, service, waiting } from './common';
import { FACTS } from './prints';
import { sheet } from './sheet';
import { PI, walls, type Actor, type Frame, type Item, type Piece, type Side, type Space } from './space';

type Line = [string, string];
/** Question, right answer, two wrong ones. Only facts from the list the town gave us. */
export const QUIZ: [Line, Line, Line, Line][] = [
  [['When was Godda district formed?', 'गोड्डा जिला कब बना?'], ['17 May 1983', '17 मई 1983'], ['15 November 2000', '15 नवंबर 2000'], ['26 January 1950', '26 जनवरी 1950']],
  [['Out of which old district was Godda formed?', 'गोड्डा किस पुराने जिले से बना?'], ['Santhal Pargana', 'संथाल परगना'], ['Ranchi', 'रांची'], ['Hazaribagh', 'हज़ारीबाग']],
  [['When did our railway station open?', 'हमारा रेलवे स्टेशन कब खुला?'], ['8 April 2021', '8 अप्रैल 2021'], ['6 July 2022', '6 जुलाई 2022'], ['17 May 1983', '17 मई 1983']],
  [['What is the code of our station?', 'हमारे स्टेशन का कोड क्या है?'], ['GODA', 'GODA'], ['GDD', 'GDD'], ['GOD', 'GOD']],
  [['When was the first Kargil Chowk tower built?', 'कारगिल चौक का पहला टावर कब बना?'], ['1999', '1999'], ['1954', '1954'], ['2021', '2021']],
  [['When did the new Collectorate open?', 'नया समाहरणालय कब खुला?'], ['6 July 2022', '6 जुलाई 2022'], ['8 April 2021', '8 अप्रैल 2021'], ['15 November 2000', '15 नवंबर 2000']],
  [['When was Godda College established?', 'गोड्डा कॉलेज कब स्थापित हुआ?'], ['1954', '1954'], ['1983', '1983'], ['1999', '1999']],
  [['What is the capital of Jharkhand?', 'झारखंड की राजधानी क्या है?'], ['Ranchi', 'रांची'], ['Dumka', 'दुमका'], ['Patna', 'पटना']],
  [['How far is Hansdiha by rail?', 'रेल से हंसडीहा कितनी दूर है?'], ['32 km', '32 किमी'], ['73 km', '73 किमी'], ['10 km', '10 किमी']],
  [['How far is Dumka by rail?', 'रेल से दुमका कितनी दूर है?'], ['73 km', '73 किमी'], ['32 km', '32 किमी'], ['150 km', '150 किमी']],
  [['When was the state of Jharkhand formed?', 'झारखंड राज्य कब बना?'], ['15 November 2000', '15 नवंबर 2000'], ['17 May 1983', '17 मई 1983'], ['8 April 2021', '8 अप्रैल 2021']],
];
let record: { day: number; stars: number };
export function openSchool(play: Play): void {
  record = play.state('school', (raw) => { const o = obj(raw); return { day: Math.round(num(o.day, -1, -1, 1e6)), stars: Math.round(num(o.stars, 0, 0, 1e6)) }; });
  play.goods.set('quiz-star', { en: 'Quiz star badge', hi: 'प्रश्नोत्तरी का सितारा', kind: 'keepsake', color: '#e0b23c' });
}
interface Seat { spot: [number, number]; at: [number, number]; turn: number; h: number; pose?: Pose }
/** Three questions from the teacher; the class claps for right answers. */
async function quiz(q: Space, seat: Seat, teacher: Actor, kids: Actor[]): Promise<void> {
  const { play } = q;
  const deck = [...QUIZ].sort(() => Math.random() - 0.5).slice(0, 3);
  await q.scene([teacher, ...kids], async (s) => {
    await q.walk(s, 'me', ...seat.spot);
    await q.sit(s, ...seat.at, seat.turn, seat.h, seat.pose);
    play.tone([1568, 2093], 0.5, 0.03, 'sine');
    teacher.h.act('talk', 1.4);
    play.say('Today we have a guest. Three questions!', 'आज एक मेहमान आए हैं। तीन सवाल!');
    await s.wait(1.2);
    let right = 0;
    for (const [ask, yes, no, never] of deck) {
      const all = [yes, no, never].sort(() => Math.random() - 0.5);
      teacher.h.act('point', 2);
      const i = await play.menu(ask[0], ask[1], all.map(([en, hi]) => ({ en, hi })));
      if (i < 0) { play.say('Come again when you like.', 'फिर आइएगा।'); break; }
      player(q).act('wave', 0.8);
      await s.wait(0.5);
      if (all[i] === yes) { right++; clap(q, kids); play.say(`Correct: ${yes[0]}`, `शाबाश! ${yes[1]}`); await s.wait(1.6); }
      else { teacher.h.act('write', 1.2); play.say(`The answer is ${yes[0]}`, `सही उत्तर: ${yes[1]}`); await s.wait(1.4); }
    }
    if (right && record.day !== play.day) {
      record.day = play.day;
      record.stars++;
      teacher.h.act('give', 1.2);
      play.earn(10 * right);
      if (!play.bag.some((b) => b.id === 'quiz-star')) play.give('quiz-star');
      play.tone([660, 880, 1100], 0.5, 0.04);
      play.say(`${right} of 3 right. Prize: ₹${10 * right}`, `3 में ${right} सही। इनाम ₹${10 * right}`);
      await s.wait(1.2);
    }
    await q.rise(s, seat.spot);
  });
}
const CHILD = (i: number): Partial<Look> => ({ woman: i % 2 === 1, scale: 0.72 + (i % 3) * 0.03, wear: i % 2 ? 'salwar' : 'shirt', top: '#dfe9f2', low: '#2f3f5f', over: 'sweater', accent: '#7a2f3a', head: i % 3 === 1 ? 'monkey' : 'bare', neck: 'none', face: 'clean', hair: '#17120f' });
const TEACHER = (n: number): Partial<Look> => n % 2 ? { woman: true, wear: 'saree', over: 'shawl', head: 'bare' } : { woman: false, wear: 'shirt', over: 'vest', face: 'glasses', head: 'bare' };

/** The board, the teacher beside it and a small desk. */
function front(q: Space, n: number, slate: string, teacher: Partial<Look>, white = false): { who: Actor | null; z: number } {
  const w = Math.min(3.4, q.w - 0.5);
  let who: Actor | null = null;
  const p: Piece = { w, d: 1.25, tall: 2.5, solids: [[-w / 2, 0, w / 2, 0.12], [w / 2 - 0.95, 0.35, w / 2, 0.95]], draw: (t) => {
    const h = Math.min(1.35, w * 0.42);
    t.paint((k) => { k.box(w, h + 0.1, 0.04, white ? '#c9ccd0' : '#7a5233', 0, 1.62, 0.03).box(w * 0.8, 0.04, 0.1, white ? '#c9ccd0' : '#7a5233', 0, 1.62 - h / 2 - 0.07, 0.08).box(0.12, 0.05, 0.06, '#d8d2c4', w * 0.2, 1.62 - h / 2 - 0.03, 0.1); });
    t.print(slate, 0, 1.62, 0.056, w - 0.1, 0, false, false, h);
    t.put(table(0.9, 0.55, WOODS[n % 5]), w / 2 - 0.48, 0.37).put(papers(n), w / 2 - 0.42, 0.3, 0, -0.02);
    who = t.who({ x: -Math.min(w * 0.5 + 0.12, Math.max(w * 0.2, q.w / 2 - 0.5)), z: 0.62, turn: PI, look: teacher, acts: [['talk', 4], ['point', 1.6], ['write', 2.4], [null, 1.5]] });
  } };
  q.place(p, ['back'], 'mid');
  return { who, z: -q.d + 1.3 };
}
/** Rows of desks looking at the board; the first free one at the back is for the player. */
function classRows(q: Space, make: (i: number) => Piece, z0: number, gapX: number, gapZ: number, max: number): Frame[] {
  return q.rows(make(0), [-q.w / 2 + 0.15, z0, q.w / 2 - 0.15, -1.45], gapX, gapZ, PI, max);
}
export function school(q: Space, n: number): void {
  const name = `${q.f.plan.place?.name ?? ''} ${q.f.plan.place?.nameHi ?? ''}`;
  const is = (r: RegExp): boolean => r.test(name);
  if (is(/kidzee|pathshala|preschool|tender|bal vikas/i)) return little(q, n);
  if (is(/computer|tech|paramount/i)) return computers(q, n);
  if (is(/biology|physics|nursing|science/i)) return lab(q, n);
  if (is(/classes|coaching|academy|study|स्टडी|career|vision|institute/i)) return coaching(q, n);
  [benches, staffRoom, floorClass, benches, lab][n % 5](q, n);
}
function sitUse(q: Space, desks: Frame[], who: Actor | null, seatZ: number, seatX: number, h: number, kids: Actor[]): void {
  const last = desks[desks.length - 1];
  if (!who) return;
  const seat: Seat = last ? { spot: last.spot, at: last.at(seatX, seatZ), turn: last.turn + PI, h } : { spot: q.spot(0, -q.d / 2), at: [0, 0], turn: 0, h: 0.45 };
  if (!last) seat.at = seat.spot;
  q.use(seat.spot, 'Sit at the back: 3 questions', 'पीछे बैठिए: 3 सवाल', () => quiz(q, seat, who, kids), undefined, 1.6);
}
/** Long wooden benches with children, slates and satchels. */
function benches(q: Space, n: number): void {
  walls(q, [3, 1, 0, 8, 9][n % 5], (['cement', 'red', 'mosaic'] as const)[n % 3]);
  q.window('left'); q.window('right'); if (q.d > 6) q.window('left');
  const { who, z } = front(q, n, `slate${1 + (n % 5)}`, TEACHER(n));
  const kids: Actor[] = [];
  const len = q.w > 5.2 ? 1.9 : 1.5;
  let made = 0;
  const wood = WOODS[n % 5];
  const set: Piece = { w: len, d: 0.86, spot: [len / 2 - 0.2, -0.3], solids: [[-len / 2, 0.02, len / 2, 0.8]], draw: (t) => {
    t.put(bench(len, wood), 0, -0.02).paint((k) => { k.box(len, 0.04, 0.34, wood, 0, 0.7, 0.66, [0, 0, 0]).box(len, 0.03, 0.3, wood, 0, 0.5, 0.68); for (const x of [-len / 2 + 0.1, len / 2 - 0.1]) k.box(0.05, 0.7, 0.3, wood, x, 0.35, 0.66); }).print(made % 2 ? 'book' : 'ledger', -0.35, 0.724, 0.66, 0.26, 0, true);
    for (let i = 0; i < 2; i++) if (kids.length < 6 && made < 5) kids.push(t.who({ x: -len / 2 + 0.36 + i * 0.6, z: 0.24, turn: PI, pose: 'sit', seat: 0.4, look: CHILD(kids.length + n), acts: [['write', 4], [null, 3], ['talk', 1]] }));
    if (made % 2) t.paint((k) => { k.box(0.3, 0.3, 0.14, ['#c2352e', '#2f5f8f', '#3f7d55'][made % 3], len / 2 - 0.3, 0.6, 0.22); });
    made++;
  } };
  const desks = classRows(q, () => set, z + 0.75, q.w > 7 ? 1.1 : 0.8, 0.62, 8);
  sitUse(q, desks, who, 0.22, len / 2 - 0.35, 0.45, kids);
  q.fill([() => W.cupboard(STEELS[n % 5]), W.matka, W.bin, () => W.shelf('books', n, 1.1, 1.6, wood), () => W.trunk('#3f5a4a')], 3, ['left', 'right', 'front']);
  q.lights(10, 2);
  q.dress([['hindi', 'tables', 'map', 'abc', 'cal1'], ['map', 'elements', 'rail', 'clean', 'cal2'], ['abc', 'lungs', 'paint2', 'hindi', 'boil']][n % 3].concat(['class5', 'award']), 7);
}
/** Children on striped rugs on the floor, slates on low desks. */
function floorClass(q: Space, n: number): void {
  walls(q, 11 + n * 3, n % 2 ? 'red' : 'cement');
  q.window('left'); q.window('right'); q.window('back', -q.w / 2);
  const { who, z } = front(q, n, `slate${1 + ((n + 1) % 5)}`, TEACHER(n + 1));
  const kids: Actor[] = [];
  let made = 0;
  const run: Piece = { w: Math.min(3, q.w - 1), d: 1.15, spot: [Math.min(3, q.w - 1) / 2 - 0.4, 0.1], solids: [], draw: (t) => {
    const w = Math.min(3, q.w - 1);
    t.print(['dari1', 'dari2', 'dari3'][made % 3], 0, 0.012, 0.42, w, 0, true, false, 0.75);
    for (let i = 0; i < 3; i++) { const x = -w / 2 + 0.4 + i * 0.75; if (x > w / 2 - 0.7) break; t.paint((k) => { k.box(0.5, 0.03, 0.26, WOODS[(n + 1) % 5], x, 0.27, 0.92); for (const e of [-0.2, 0.2]) k.box(0.03, 0.26, 0.22, WOODS[(n + 1) % 5], x + e, 0.13, 0.92); }).print('book', x, 0.288, 0.92, 0.24, 0, true); if (kids.length < 6) kids.push(t.who({ x, z: 0.38, turn: PI, pose: 'floor', look: CHILD(kids.length), acts: [['write', 5], [null, 2.5], ['talk', 1.2]] })); }
    made++;
  } };
  const rows = classRows(q, () => run, z + 0.5, 0.6, 0.35, 6);
  const last = rows[rows.length - 1];
  if (who && last) { const w = Math.min(3, q.w - 1); const seat: Seat = { spot: last.spot, at: last.at(w / 2 - 0.35, 0.4), turn: last.turn + PI, h: 0, pose: 'floor' }; q.use(seat.spot, 'Sit at the back: 3 questions', 'पीछे बैठिए: 3 सवाल', () => quiz(q, seat, who, kids), undefined, 1.6); }
  else sitUse(q, [], who, 0, 0, 0.45, kids);
  q.fill([W.matka, () => W.cupboard(STEELS[1]), () => W.trunk('#7a3b2c'), W.bin, () => W.shelf('books', n, 1.2, 1.5, WOODS[3]), () => W.sacks(1)], 4, ['left', 'right', 'back']);
  q.lights(9, 1, 'bulb');
  q.dress(['hindi', 'tables', 'boil', 'hands', 'cal3', 'map', 'paint1'], 7);
}
/** Long tables of computers, a server cupboard and a teacher walking about. */
function computers(q: Space, n: number): void {
  walls(q, 2 + n, n % 2 ? 'tiles' : 'carpet', n % 2 ? '#ffffff' : '#8fa9c4');
  const { who } = front(q, n, 'slate2', TEACHER(n), true);
  const kids: Actor[] = [];
  let made = 0;
  const c = ['#c9b48a', '#e6e0d0', '#7a5233'][n % 3];
  const station: Piece = { w: 1.05, d: 1.35, spot: [0.32, 1.2], solids: [[-0.52, 0, 0.52, 0.6], [-0.22, 0.72, 0.22, 1.1]], tall: undefined, draw: (t) => {
    t.put(table(1.02, 0.56, c)).put(monitor(made + n), -0.08, 0.02).put(chair(n % 2 ? 'plastic' : 'office', n % 2 ? '#2f5f8f' : '#33363a'), 0, 0.92, PI).paint((k) => { k.box(0.17, 0.4, 0.4, '#23262a', 0.4, 0.21, 0.28); });
    if (kids.length < 5 && made % 2 === 0) kids.push(t.who({ x: 0, z: 0.88, turn: 0, pose: 'sit', seat: 0.45, look: { ...CHILD(made), scale: 0.88 }, acts: [['count', 5], [null, 2], ['point', 1]] }));
    made++;
  } };
  const most = Math.min(10, Math.floor(q.area / 6));
  const stations: Frame[] = [];
  for (let i = 0; i < most; i++) { const t = q.place(station, i % 2 ? ['right', 'left'] : ['left', 'right'], 'ends'); if (t) stations.push(t); }
  if (q.w > 6 && q.d > 6) stations.push(...q.rows({ ...station, solids: [[-0.52, 0, 0.52, 1.1]] }, [-1.7, -q.d + 2, 1.7, -2], 0.05, 0.75, 0, 6));
  const free = stations.filter((_, i) => i % 2 === 1);
  if (who && stations.length) sitUse(q, free.length ? free : stations, who, 0.9, 0, 0.45, kids);
  q.fill([() => W.cupboard(STEELS[2]), W.cooler, () => W.plant(n), W.bin, () => W.shelf('books', n, 1.1, 1.7, c)], 3);
  helper(q, TEACHER(n + 1), 'point');
  q.lights(11, 1, 'panel');
  q.dress(['computer', 'notice4', 'award', 'cal1', 'map', 'nosmoke'], 6);
}
/** Teachers' room: big table, trophies, registers and a time table. */
function staffRoom(q: Space, n: number): void {
  walls(q, n % 2 ? 5 : 7, n % 2 ? 'mosaic' : 'red');
  q.window('right'); q.window('left');
  const kids: Actor[] = [];
  q.place(W.shelf('trophies', n, Math.min(2.4, q.w - 0.4), 2, WOODS[2]), ['back', 'left'], 'mid');
  let who: Actor | null = null;
  const len = Math.min(3, q.w - 2.2);
  const big: Piece = { w: len, d: 2.3, spot: [len / 2 - 0.3, 2.2], solids: [[-len / 2, 0.25, len / 2, 2]], draw: (t) => {
    t.put(table(Number(len.toFixed(1)), 0.95, WOODS[0]), 0, 0.66);
    const m = Math.max(1, Math.floor(len / 0.85));
    for (let i = 0; i < m; i++) { const x = -len / 2 + (len * (i + 0.5)) / m; t.put(chair('wood', WOODS[2]), x, 0.42).put(chair('wood', WOODS[2]), x, 1.84, PI).put(papers(i), x, 0.7, 0, -0.02); if (i < 2) { const a = t.who({ x, z: 0.45, turn: PI, pose: 'sit', seat: 0.46, look: TEACHER(i + n), acts: i ? READ : [['talk', 4], ['write', 3], [null, 2]] }); if (i) kids.push(a); else who = a; } }
    t.put(lamp(), 0, 1.1, 0, 0.77).paint((k) => { k.ball(0.13, '#5f93b5', len / 2 - 0.3, 0.98, 1.1, undefined, 12).cyl(0.02, 0.09, 0.08, WOODS[2], len / 2 - 0.3, 0.8, 1.1, 8).ring(0.15, 0.008, '#d9a92f', len / 2 - 0.3, 0.98, 1.1, [0, 0.4, 0]); });
  } };
  const t = len > 1.2 ? q.try(big, 0, -q.d * 0.5 - 1.15) ?? q.place(big, ['left', 'right', 'back']) : null;
  const head = office(q, { w: 1.4, c: WOODS[2], seat: 'office', seatC: '#7a2f3a', guest: 'wood', n, look: TEACHER(n + 1), sign: 'staff', acts: READ }, ['left', 'right', 'back']);
  const teach = (who ?? head?.who) as Actor | null;
  if (teach && t) sitUse(q, [t], teach, 1.84, len / 2 - (len / Math.max(1, Math.floor(len / 0.85))) / 2, 0.46, kids);
  else if (teach && head) q.use(head.t.spot, 'Answer 3 questions', '3 सवालों के जवाब', () => quiz(q, { spot: head.t.spot, at: head.guest ?? head.t.spot, turn: head.t.turn, h: 0.45 }, teach, kids));
  q.fill([() => W.cupboard(STEELS[1]), () => W.shelf('trophies', n + 1, 1.4, 1.9, WOODS[0]), () => W.shelf('files', n, 1.3, 1.9, WOODS[0]), () => W.cupboard(WOODS[1], true), W.filter, () => W.plant(n), () => W.cupboard(STEELS[4]), () => W.bench(1.6, WOODS[0], true)], 6);
  q.lights(10, 2);
  q.place(pinned(['notice4', 'notice1', 'notice3', 'award']), ['left', 'right']);
  q.dress(['award', 'award', 'map', 'rail', 'cal2', 'staff', 'paint1'], 7);
}
/** Laboratory benches with stools, flasks and a sink. */
function lab(q: Space, n: number): void {
  walls(q, 1 + n, 'tiles', '#e9ece9');
  const { who, z } = front(q, n, 'slate3', { ...TEACHER(n), wear: n % 2 ? 'salwar' : 'coat', over: 'none' });
  const kids: Actor[] = [];
  let made = 0;
  const bench0: Piece = { w: Math.min(2.6, q.w - 1.7), d: 1.5, spot: [0.3, -0.25], solids: [[-Math.min(2.6, q.w - 1.7) / 2, 0.45, Math.min(2.6, q.w - 1.7) / 2, 1.2]], draw: (t) => {
    const w = Math.min(2.6, q.w - 1.7);
    t.paint((k) => {
      k.box(w, 0.82, 0.6, WOODS[(n + 3) % 5], 0, 0.43, 0.83).box(w + 0.06, 0.05, 0.72, '#2a2d30', 0, 0.87, 0.83).box(0.36, 0.02, 0.3, '#e6e3da', w / 2 - 0.3, 0.9, 0.83).tube([[w / 2 - 0.3, 0.89, 0.62], [w / 2 - 0.3, 1.2, 0.62], [w / 2 - 0.3, 1.22, 0.76], [w / 2 - 0.3, 1.14, 0.8]], 0.015, '#c9ccd0');
      for (let i = 0; i < 3; i++) { const x = -w / 2 + 0.35 + i * (w / 4); k.lathe([[0.075, 0], [0.08, 0.02], [0.025, 0.13], [0.025, 0.2]], ['#4fa0c9', '#e0783a', '#5fb56a'][(i + made) % 3], x, 0.9, 0.8, 10).cyl(0.022, 0.03, 0.09, '#c9a24a', x + 0.2, 0.94, 0.86, 8); }
      k.box(0.34, 0.04, 0.09, WOODS[0], 0.05, 1.02, 0.95); for (let i = 0; i < 5; i++) k.cyl(0.011, 0.011, 0.16, ['#b3261e', '#2f5f8f', '#e0b23c', '#3f7d55', '#8a4f8a'][i], -0.08 + i * 0.065, 1.01, 0.95, 6);
    });
    for (const x of [-w / 4, w / 4]) t.put(chair('stool', WOODS[1]), x, 0.2);
    for (let i = 0; i < 2; i++) if (kids.length < 5 && made < 3) kids.push(t.who({ x: i ? w / 4 : -w / 4, z: 0.24, turn: PI, look: { ...CHILD(kids.length), scale: 0.9 }, acts: [['stir', 4], ['write', 3], [null, 1.5]] }));
    made++;
  } };
  const desks = classRows(q, () => bench0, z + 0.3, 0.8, 0.45, 4);
  sitUse(q, desks, who, 0.2, 0.3, 0.47, kids);
  q.fill([() => W.shelf('bottles', n, 1.5, 2, WOODS[0]), () => W.cupboard('#d8dcd8', true), () => W.shelf('bottles', n + 1, 1.3, 1.8, WOODS[0]), W.bin, () => W.cupboard(STEELS[0])], 4);
  q.window('left'); q.window('right');
  q.lights(11, 1);
  q.dress(['elements', 'science', 'lungs', 'nosmoke', 'cal1', 'tables'], 6);
}
/** Little ones: low round tables, blocks, a slide and bright walls. */
function little(q: Space, n: number): void {
  walls(q, 4, 'carpet', '#f2c98a');
  q.f.look({ wall: ['#ffe3a3', '#d3eef0', '#f9d5d0'][n % 3], dado: ['#e8814a', '#5fa8b5', '#8fb04a'][n % 3], trim: '#c2352e' });
  const { who, z } = front(q, n, 'slate5', { woman: true, wear: 'salwar', over: 'shawl', head: 'bare' });
  const kids: Actor[] = [];
  let made = 0;
  const C = ['#c2352e', '#2f8fc9', '#e0b23c', '#3f9d55'];
  const round: Piece = { w: 1.7, d: 1.7, spot: [0.4, -0.2], solids: [[-0.45, 0.4, 0.45, 1.3]], draw: (t) => {
    t.paint((k) => { k.cyl(0.52, 0.52, 0.05, C[made % 4], 0, 0.46, 0.85, 16).cyl(0.05, 0.2, 0.44, '#f4f1ea', 0, 0.22, 0.85, 10); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; k.cyl(0.15, 0.15, 0.04, C[(i + made) % 4], Math.cos(a) * 0.72, 0.27, 0.85 + Math.sin(a) * 0.72, 10).cyl(0.03, 0.1, 0.26, '#f4f1ea', Math.cos(a) * 0.72, 0.13, 0.85 + Math.sin(a) * 0.72, 8); } for (let i = 0; i < 6; i++) k.box(0.07, 0.07, 0.07, C[i % 4], -0.2 + (i % 3) * 0.1, 0.52 + Math.floor(i / 3) * 0.07, 0.95); });
    for (let i = 0; i < 2; i++) if (kids.length < 6) { const a = i * 1.57 + 0.78; kids.push(t.who({ x: Math.cos(a) * 0.72, z: 0.85 + Math.sin(a) * 0.72, turn: PI / 2 + PI - a - PI / 2 + (i ? 0 : 0), pose: 'sit', seat: 0.28, look: { ...CHILD(kids.length), scale: 0.6, accent: C[kids.length % 4] }, acts: [['count', 3], ['wave', 1], [null, 2]] })); }
    made++;
  } };
  const rounds = classRows(q, () => round, z + 0.2, 0.5, 0.4, 4);
  sitUse(q, rounds, who, 0.12, 0, 0.3, kids);
  q.place({ w: 1, d: 2, draw: (t) => { t.paint((k) => { k.box(0.5, 0.05, 1.5, '#e0b23c', 0, 0, 0, [0.62, 0, 0], [0, 0.55, 1.2]).box(0.05, 0.12, 1.5, '#c2352e', -0.27, 0.05, 0, [0.62, 0, 0], [0, 0.55, 1.2]).box(0.05, 0.12, 1.5, '#c2352e', 0.27, 0.05, 0, [0.62, 0, 0], [0, 0.55, 1.2]).box(0.56, 0.05, 0.4, '#2f8fc9', 0, 1, 0.35); for (const x of [-0.26, 0.26]) k.box(0.05, 1.4, 0.05, '#2f8fc9', x, 0.7, 0.2); for (let i = 0; i < 4; i++) k.box(0.5, 0.04, 0.04, '#c2352e', 0, 0.2 + i * 0.22, 0.15); }); } }, ['left', 'right', 'back']);
  q.place({ ...mat('dari3', 2, 1.3) }, ['left', 'right']);
  q.fill([() => W.shelf('cloth', n, 1.4, 1, C[n % 4]), () => W.plant(n), W.filter, () => W.shelf('parcels', n, 1.2, 1.1, C[(n + 1) % 4]), W.bin], 4);
  q.window('left'); q.window('right');
  q.lights(11, 0, 'panel');
  q.dress(['abc', 'hindi', 'paint2', 'tables', 'paint3', 'hands', 'cal2', 'paint1'], 8);
}
/** Coaching centre: chairs with writing arms, white board, results on the wall and a fee desk. */
function coaching(q: Space, n: number): void {
  walls(q, n % 2 ? 10 : 6, n % 2 ? 'cement' : 'mosaic');
  const { who, z } = front(q, n, ['slate1', 'slate2', 'slate3'][n % 3], { woman: false, over: 'jacket', head: 'bare', face: 'glasses' }, true);
  const kids: Actor[] = [];
  let made = 0;
  const c = ['#2f5f8f', '#b3362a', '#3f7d55', '#e8e2d2'][n % 4];
  const seat: Piece = { w: 0.62, d: 0.7, spot: [0.05, -0.25], solids: [[-0.26, 0.06, 0.26, 0.56]], draw: (t) => {
    t.put(chair(n % 2 ? 'plastic' : 'steel', c), 0, 0.3).paint((k) => { k.box(0.26, 0.025, 0.4, WOODS[1], 0.24, 0.7, 0.46); });
    if (kids.length < 6 && made % 2 === 0) kids.push(t.who({ x: 0, z: 0.32, turn: PI, pose: 'sit', seat: 0.45, look: { over: 'jacket', scale: 0.93, face: 'clean' }, acts: [['write', 5], [null, 2.5]] }));
    made++;
  } };
  const seats = classRows(q, () => seat, z + 0.7, 0.18, 0.55, q.area > 60 ? 24 : 14);
  sitUse(q, seats, who, 0.3, 0, 0.45, kids);
  if (q.area > 40) service(q, { w: 1.5, c: '#5b3a22', top: '#e8e2d2', style: 'panel', staff: 0, signs: ['register'], sides: ['front', 'left', 'right'], prefer: 'ends', pc: true });
  q.fill([() => W.shelf('books', n, 1.2, 1.9, WOODS[1]), W.cooler, W.bin, () => W.cupboard(STEELS[2]), () => W.plant(n)], 3, ['left', 'right', 'back'] as Side[]);
  q.lights(12, 2);
  q.place(pinned(['award', 'notice4', 'award', 'notice5']), ['left', 'right']);
  q.dress(['elements', 'map', 'award', 'rail', 'cal1', 'tables'], 6);
}

export function college(q: Space, n: number): void {
  [lecture, reading, lab, lecture][n % 4](q, n);
}
/** Tiered rows, a lectern and a projector. */
function lecture(q: Space, n: number): void {
  walls(q, n % 2 ? 5 : 8, n % 2 ? 'mosaic' : 'wood');
  const women = /mahila|महिला/i.test(`${q.f.plan.place?.name} ${q.f.plan.place?.nameHi}`);
  const { who, z } = front(q, n, n % 2 ? 'slate2' : 'slate3', TEACHER(women ? 1 : 0));
  const kids: Actor[] = [];
  let made = 0;
  const len = Math.min(3.4, (q.w - 1.9) / (q.w > 7 ? 2 : 1));
  const tier: Piece = { w: len, d: 0.95, spot: [len / 2 - 0.35, -0.22], solids: [[-len / 2, 0.02, len / 2, 0.92]], draw: (t) => {
    t.put(bench(Number(len.toFixed(1)), WOODS[2], true)).paint((k) => { k.box(len, 0.04, 0.36, WOODS[1], 0, 0.78, 0.72, [0, 0, 0]).box(len, 0.62, 0.03, WOODS[2], 0, 0.44, 0.88).box(0.05, 0.78, 0.34, WOODS[2], -len / 2 + 0.03, 0.39, 0.72).box(0.05, 0.78, 0.34, WOODS[2], len / 2 - 0.03, 0.39, 0.72); }).print('book', -0.4, 0.803, 0.72, 0.28, 0, true).print('form', 0.5, 0.803, 0.72, 0.18, 0, true);
    for (let i = 0; i < 2; i++) if (kids.length < 6) kids.push(t.who({ x: -len / 2 + 0.4 + i * 0.72, z: 0.24, turn: PI, pose: 'sit', seat: 0.45, look: { woman: women || kids.length % 2 === 1, over: kids.length % 2 ? 'shawl' : 'jacket', face: 'clean', scale: 0.96 }, acts: [['write', 4], [null, 3], ['talk', 1.2]] }));
    made++;
  } };
  const tiers = classRows(q, () => tier, z + 0.95, 0.8, 0.55, 10);
  sitUse(q, tiers, who, 0.24, len / 2 - 0.4, 0.45, kids);
  q.place({ w: 0.7, d: 0.6, draw: (t) => { t.paint((k) => { k.box(0.56, 1.05, 0.4, WOODS[2], 0, 0.53, 0.3).box(0.66, 0.05, 0.5, WOODS[1], 0, 0, 0, [0.25, 0, 0], [0, 1.1, 0.3]).cyl(0.006, 0.006, 0.26, '#17181a', 0.15, 1.26, 0.2, 4).ball(0.025, '#17181a', 0.15, 1.4, 0.2); }).print('book', -0.05, 1.135, 0.3, 0.3, PI, true); } }, ['back'], 'ends');
  q.fill([() => W.cupboard(WOODS[1], true), W.filter, () => W.shelf('books', n, 1.4, 2, WOODS[2]), () => W.shelf('trophies', n, 1.3, 1.9, WOODS[2]), W.bin, () => W.plant(n)], 5);
  for (let i = 0; i < (q.d > 9 ? 3 : 1); i++) { q.window('left'); q.window('right'); }
  q.lights(13, 2);
  q.place(pinned(['notice1', 'notice4', 'notice3', 'notice2']), ['left', 'right']);
  q.dress(['lecture', 'map', 'elements', 'silence', 'award', 'rail', 'cal3'], 7);
}
/** College library: stacks across the room and reading tables with facts about the town. */
function reading(q: Space, n: number): void {
  walls(q, 4, 'mosaic');
  q.fill(Array.from({ length: 6 }, (_, i) => () => W.shelf('books', i, 1.5, 2.1, WOODS[i % 2 ? 2 : 0])), 6, ['back', 'left', 'right']);
  if (q.w > 7) q.rows({ w: 1.7, d: 0.8, draw: (t) => { t.put(W0(1), 0, 0.4).put(W0(2), 0, 0.4, PI); } }, [-q.w / 2 + 0.8, -q.d * 0.75, q.w / 2 - 0.8, -q.d * 0.5], 1.1, 1, PI / 2, 4);
  const librarian = office(q, { w: 1.5, c: WOODS[2], seat: 'wood', seatC: WOODS[2], guest: null, n, look: { woman: true, wear: 'saree', over: 'shawl', face: 'glasses' }, sign: 'library', acts: READ }, ['right', 'left', 'back'], 'any');
  let made = 0;
  const reader: Piece = { w: 1.9, d: 1.9, spot: [0.5, 1.85], solids: [[-0.9, 0.5, 0.9, 1.4]], draw: (t) => { t.put(table(1.8, 0.85, WOODS[1]), 0, 0.52).put(lamp('#8a9299'), -0.5, 0.95, 0, 0.77); for (const x of [-0.45, 0.45]) t.put(chair('wood', WOODS[0]), x, 0.32).put(chair('wood', WOODS[0]), x, 1.6, PI).print('book', x, 0.765, 0.75, 0.3, PI, true); if (made++ < 2) t.who({ x: -0.45, z: 0.34, turn: PI, pose: 'sit', seat: 0.46, look: { over: 'jacket' }, acts: [['write', 5], [null, 4]] }); } };
  const t = q.rows(reader, [-q.w / 2 + 0.3, -q.d * 0.46, q.w / 2 - 0.3, -1.5], 0.7, 0.5, 0, 4)[0] ?? q.place(reader, ['left', 'right', 'back']);
  if (t) q.use(t.spot, 'Read about Godda', 'गोड्डा के बारे में पढ़िए', () => q.scene([librarian?.who], async (s) => {
    await q.walk(s, 'me', ...t.spot);
    await q.sit(s, ...t.at(0.45, 1.58), t.turn, 0.46);
    q.play.noise(2600, 0.3, 0.05);
    const close = sheet(q.play, 'हमारा गोड्डा / Our Godda', FACTS, 'news');
    await pen(q, s, player(q), 9);
    close();
    await q.rise(s, t.spot);
  }));
  waiting(q, 0, { w: 1.6 });
  q.window('left'); q.window('right');
  q.lights(10, 2, 'bulb');
  q.dress(['silence', 'books', 'map', 'cal1', 'award', 'rail'], 6);
}
const W0 = (n: number): Item => shelf(1.7, 2, WOODS[2], 'books', n);
