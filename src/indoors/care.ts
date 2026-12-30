import type { Look } from '../models';
import type { Play } from '../play';
import { shot } from '../shops/goods';
import { bed, chair, pinned, row, sofa, stand, STEELS, table, wallPieces as W, WOODS } from './furniture';
import { count, helper, NOTES, office, PACK, pen, person, player, READ, service, SLIP, WAIT, waiting, type Seat, type Served } from './common';
import { PI, walls, type Actor, type Frame, type Piece, type Side, type Space } from './space';

const DOC: Partial<Look> = { wear: 'coat', over: 'none', neck: 'stethoscope', head: 'bare' };
const NURSE: Partial<Look> = { woman: true, wear: 'salwar', top: '#f2f1ec', low: '#f2f1ec', accent: '#7fb5c9', over: 'none', head: 'bare' };
const SHEETS = ['sheet1', 'sheet2', 'sheet3', 'sheet4'];

export function addMedicine(play: Play): void {
  play.goods.set('ors', { en: 'ORS packet', hi: 'ORS का पैकेट', kind: 'food', energy: 14, color: '#e8622f' });
  play.goods.set('glucose', { en: 'Glucose powder', hi: 'ग्लूकोज़ पाउडर', kind: 'food', energy: 22, color: '#3f7d55' });
  play.goods.set('lozenges', { en: 'Ginger lozenges', hi: 'अदरक की गोली', kind: 'food', energy: 4, color: '#c98a2a' });
  play.goods.set('prescription', { en: 'Doctor\'s prescription', hi: 'डॉक्टर की पर्ची', kind: 'paper', color: '#f6f2e4' });
  play.goods.set('blood-report', { en: 'Blood test report: normal', hi: 'खून जाँच रिपोर्ट: सामान्य', kind: 'paper', color: '#dfe9f2' });
}

const drip = (x = 0, z = 0): ((t: Frame) => void) => (t) => { t.paint((k) => { k.cyl(0.012, 0.012, 1.8, '#c9ccd0', x, 0.9, z, 6).cyl(0.14, 0.16, 0.03, '#8a9299', x, 0.03, z, 8).box(0.24, 0.015, 0.015, '#c9ccd0', x, 1.8, z).box(0.09, 0.17, 0.03, '#e6f0f2', x - 0.1, 1.68, z).cyl(0.004, 0.004, 0.7, '#dfe9f2', x - 0.1, 1.25, z, 4); }); };
const wardBed = (n: number, o: { cot?: boolean; lift?: boolean; patient?: boolean } = {}): Piece => ({ w: 1.5, d: 2.1, solids: [[-0.5, 0, 0.75, 2.1]], draw: (t) => {
  if (o.cot) { t.paint((k) => { k.box(0.8, 0.1, 1.3, '#f4f1ea', 0, 0.55, 0.72); for (const x of [-0.42, 0.42]) { k.box(0.04, 0.05, 1.35, '#e0b23c', x, 0.98, 0.72); for (let i = 0; i < 8; i++) k.box(0.02, 0.5, 0.02, '#efe3c4', x, 0.74, 0.12 + i * 0.17); } for (const z of [0.05, 1.4]) k.box(0.88, 0.62, 0.04, ['#7fb5c9', '#e0a0a8', '#a9c98a'][n % 3], 0, 0.74, z); for (const x of [-0.4, 0.4]) for (const z of [0.08, 1.36]) k.box(0.04, 0.5, 0.04, '#c9a96a', x, 0.25, z); }).print(SHEETS[n % 4], 0, 0.606, 0.8, 0.72, 0, true, false, 1.05); }
  else t.put(bed('ward', SHEETS[n % 4]));
  t.paint((k) => { k.box(0.36, 0.7, 0.36, STEELS[n % 5], 0.55, 0.35, 0.22).cyl(0.03, 0.025, 0.09, '#c9ccd0', 0.5, 0.75, 0.2, 8).ball(0.04, '#d97a34', 0.62, 0.74, 0.26); });
  if (n % 2 === 0 && !o.cot) drip(-0.62, 0.3)(t);
  if (o.lift) t.paint((k) => { for (const x of [-0.44, 0.44]) k.box(0.03, 1.4, 0.03, '#c9ccd0', x, 1.4, 1.95).box(0.03, 0.03, 1.3, '#c9ccd0', x, 2.08, 1.3); k.box(0.9, 0.03, 0.03, '#c9ccd0', 0, 2.08, 1.95).box(0.9, 0.03, 0.03, '#c9ccd0', 0, 2.08, 0.7).cyl(0.004, 0.004, 0.9, '#efe9da', 0, 1.6, 1.4, 4).box(0.2, 0.16, 0.4, '#f4f1ea', 0, 1.1, 1.4); });
  if (o.patient && !o.cot) { const [x, z] = t.at(0, 0.42); const a = t.q.who({ x, z, turn: t.turn + PI, pose: 'lie', seat: 0.63, look: { woman: n % 2 === 1, over: 'none', head: 'bare', neck: 'none' }, acts: [['sleep', 9]] }); [a.h.object.position.x, a.h.object.position.z] = [a.x, a.z] = t.at(0, 1.05); t.paint((k) => { k.box(0.86, 0.1, 1.1, ['#b5402f', '#3f5f8f', '#6d7a45'][n % 3], 0, 0.78, 1.35); }); }
} });
const partition = (w: number, c: 'curtain1' | 'curtain2' | 'curtain3'): Piece => ({ w, d: 0.12, draw: (t) => { t.paint((k) => { for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) k.box(0.04, 1.8, 0.04, '#c9ccd0', x, 0.9, 0.06).box(0.05, 0.04, 0.36, '#8a9299', x, 0.03, 0.06); k.box(w, 0.04, 0.04, '#c9ccd0', 0, 1.8, 0.06); }).print(c, 0, 1.02, 0.06, w - 0.1, 0, false, false, 1.5); } });
const scale = (): Piece => ({ w: 0.46, d: 0.5, draw: (t) => { t.paint((k) => { k.box(0.36, 0.08, 0.42, '#5a5e63', 0, 0.05, 0.25).box(0.05, 1.1, 0.05, '#c9ccd0', 0, 0.6, 0.06).cyl(0.13, 0.13, 0.05, '#f4f1ea', 0, 0, 0, 14, [PI / 2, 0, 0], [0, 1.2, 0.07]).box(0.012, 0.1, 0.01, '#b3261e', 0, 1.22, 0.1); }); } });
const wheelchair = (): Piece => ({ w: 0.7, d: 0.9, draw: (t) => { t.paint((k) => { k.box(0.46, 0.04, 0.42, '#23262a', 0, 0.48, 0.42).box(0.46, 0.46, 0.04, '#23262a', 0, 0.74, 0.2).box(0.3, 0.03, 0.2, '#5a5e63', 0, 0.14, 0.84); for (const x of [-0.28, 0.28]) k.ring(0.29, 0.02, '#17181a', x, 0.31, 0.32, [0, PI / 2, 0]).box(0.03, 0.03, 0.5, '#c9ccd0', x, 0.7, 0.4).cyl(0.07, 0.07, 0.03, '#17181a', 0, 0, 0, 8, [0, 0, PI / 2], [x * 0.85, 0.07, 0.72]); }); } });
const couch = (c: string): Piece => ({ w: 1.95, d: 0.72, draw: (t) => { t.paint((k) => { k.box(1.86, 0.1, 0.62, c, 0, 0.72, 0.34).box(0.4, 0.08, 0.5, '#f4f1ea', -0.68, 0.81, 0.34).box(1.8, 0.05, 0.56, '#c9ccd0', 0, 0.64, 0.34); for (const x of [-0.85, 0.85]) for (const z of [0.08, 0.6]) k.box(0.04, 0.62, 0.04, '#c9ccd0', x, 0.31, z); k.box(0.5, 0.2, 0.3, '#8a9299', 0.5, 0.1, 0.58); }); } });
const trolley = (): Piece => ({ w: 0.8, d: 0.5, draw: (t) => { t.paint((k) => { for (const y of [0.3, 0.82]) k.box(0.7, 0.03, 0.42, '#c9ccd0', 0, y, 0.25); for (const x of [-0.33, 0.33]) for (const z of [0.07, 0.43]) k.box(0.025, 0.84, 0.025, '#8a9299', x, 0.44, z); for (let i = 0; i < 6; i++) k.cyl(0.025, 0.03, 0.12, ['#e8622f', '#ffffff', '#3f7d55'][i % 3], -0.26 + i * 0.1, 0.9, 0.2, 7); k.box(0.2, 0.05, 0.14, '#dfe9f2', 0.18, 0.86, 0.36).box(0.4, 0.1, 0.3, '#ffffff', 0, 0.37, 0.25); }); } });
const oxygen = (): Piece => ({ w: 0.7, d: 0.4, draw: (t) => { t.paint((k) => { for (const x of [-0.17, 0.17]) k.cyl(0.11, 0.11, 1.15, '#17324f', x, 0.6, 0.2, 12).cyl(0.05, 0.1, 0.12, '#f4f1ea', x, 1.24, 0.2, 10).cyl(0.03, 0.03, 0.1, '#d9a92f', x, 1.34, 0.2, 8); }); } });
const ecg = (): Piece => ({ w: 0.6, d: 0.5, draw: (t) => { t.paint((k) => { k.box(0.5, 0.05, 0.4, '#8a9299', 0, 0.9, 0.25).box(0.06, 0.9, 0.06, '#8a9299', 0, 0.45, 0.25).box(0.46, 0.05, 0.42, '#5a5e63', 0, 0.05, 0.25).box(0.42, 0.34, 0.26, '#e6e3da', 0, 1.1, 0.22); }).print('pc3', 0, 1.12, 0.352, 0.36, 0, false, true); } });

/** Token, a short wait, the stethoscope, then medicine and a slip. */
async function visit(q: Space, desk0: Served | null, wait: { t: Frame; free: [number, number] } | null, doc: Seat, fee: number, gain: number): Promise<void> {
  const { play } = q;
  const i = await play.menu('What do you need?', 'क्या दिक्कत है?', [{ en: 'See the doctor', hi: 'डॉक्टर को दिखाइए', price: fee }, { en: 'Only a health leaflet', hi: 'सिर्फ सलाह', price: 0 }]);
  if (i < 0) return;
  if (i === 1) { play.say('Boil drinking water, wash hands with soap, keep warm in the morning.', 'पानी उबालकर पिएँ, साबुन से हाथ धोएँ, सुबह ठंड से बचें।'); return; }
  if (play.money < fee) { play.pay(fee); return; }
  const me = player(q);
  const doctor = doc.who as Actor;
  await q.scene([doctor, desk0?.staff[0]], async (s) => {
    if (!play.pay(fee)) return;
    if (desk0) {
      const clerk = desk0.staff[0];
      await q.walk(s, 'me', ...desk0.t.spot);
      await s.face('me', clerk.x, clerk.z);
      await pen(q, s, clerk.h, 1.2);
      await q.pass(s, clerk.h, me, q.prop(SLIP('#dfe9f2')));
    }
    if (wait) {
      await q.walk(s, 'me', ...wait.t.spot);
      await q.sit(s, ...wait.free, wait.t.turn + PI);
      await s.wait(1.2);
      play.tone([784, 988], 0.5, 0.05);
      play.say('Your number is called', 'आपका नंबर आ गया');
      await s.wait(0.5);
      await q.rise(s, wait.t.spot);
    }
    me.hold(null);
    await q.walk(s, 'me', ...doc.t.spot);
    if (doc.guest) await q.sit(s, ...doc.guest, doc.t.turn, 0.45); else await s.face('me', doctor.x, doctor.z);
    doctor.h.act('talk', 1.2);
    await s.wait(1.1);
    doctor.h.pose('stand');
    doctor.h.act('give', 1.9);
    play.tone([58], 0.12, 0.14, 'sine'); await s.wait(0.45); play.tone([52], 0.12, 0.12, 'sine'); await s.wait(0.5); play.tone([58], 0.12, 0.14, 'sine'); await s.wait(0.45); play.tone([52], 0.12, 0.12, 'sine');
    await s.wait(0.4);
    doctor.h.pose('sit', 0.48);
    await pen(q, s, doctor.h, 1.4);
    await q.pass(s, doctor.h, me, q.prop(PACK('#ffffff', '#2f7a5a')));
    me.act('eat', 1.2);
    await s.wait(1.1);
    play.feed(gain);
    play.give('prescription');
    play.say('Rest today and drink plenty of warm water.', 'आज आराम कीजिए और गरम पानी पीते रहिए।');
    if (doc.guest) await q.rise(s, doc.t.spot);
  });
}
const doctorAt = (q: Space, n: number, c: string, sides: readonly Side[], prefer: 'mid' | 'ends' | 'any' = 'ends'): Seat | null => office(q, { w: 1.5, c, seat: 'office', seatC: '#33363a', guest: 'stool', n, look: { ...DOC, woman: n % 2 === 1, face: n % 2 ? 'clean' : 'glasses' }, sign: 'doctor', acts: READ, tops: (t) => { t.paint((k) => { k.box(0.1, 0.24, 0.08, '#c9ccd0', 0.52, 0.9, 1.15).ball(0.05, '#23262a', 0.52, 1.05, 1.15); }); } }, sides, prefer);

export function hospital(q: Space, n: number): void {
  const name = q.f.plan.place?.name ?? '';
  if (/child|rainbow/i.test(name)) return ward(q, n, 'cots');
  if (/ortho/i.test(name)) return ward(q, n, 'bones');
  if (/-er\b|emergency/i.test(name)) return emergency(q, n);
  if (/sadar/i.test(name)) return hall(q, n);
  [hall, (p: Space, m: number) => ward(p, m, 'beds'), emergency][n % 3](q, n);
}
function hall(q: Space, n: number): void {
  walls(q, n % 2 ? 1 : 0, n % 2 ? 'mosaic' : 'tiles');
  const reg = service(q, { w: Math.min(4, q.w - 0.3), c: ['#3f7a8a', '#8a5a4a'][n % 2], top: '#e8e2d2', style: 'glass', staff: 2, look: NURSE, signs: ['register', 'opd', 'medicine'], sides: q.w > 5 ? ['left', 'back'] : ['back', 'left'], load: 'files', seed: n });
  const doc = doctorAt(q, n, WOODS[1], ['back', 'right', 'left'], 'mid');
  if (q.area > 60) { q.place(partition(1.6, 'curtain3'), ['back', 'right']); doctorAt(q, n + 1, WOODS[3], ['right', 'back']); }
  let wait: { t: Frame; free: [number, number] } | null = null;
  if (q.d > 7 && q.w > 6) {
    const rows = q.rows({ w: 2.24, d: 0.66, spot: [0.84, 0.95], solids: [[-1.12, 0, 1.12, 0.52]], draw: (t) => { t.put(row(4, ['#3f7a8a', '#c98a2a'][n % 2])); for (let i = 0; i < 2; i++) if (q.cast.length < 7 && q.r() < 0.6) t.who({ x: -0.8 + i * 0.56, z: 0.28, turn: PI, pose: 'sit', seat: 0.45, acts: WAIT }); } }, [-q.w / 2 + 2.2, -q.d + 3.4, q.w / 2 - 0.8, -1.8], 0.8, 0.9, PI, 6);
    if (rows[0]) wait = { t: rows[0], free: rows[0].at(0.84, 0.28) };
  }
  wait ??= waiting(q, 2, { kind: 'seats', c: '#3f7a8a' });
  if (doc?.who) q.use(reg ? reg.t.spot : doc.t.spot, 'See a doctor', 'डॉक्टर को दिखाइए', () => visit(q, reg, wait, doc, 10, 70));
  q.fill([wheelchair, scale, () => W.cupboard(STEELS[1]), trolley, W.filter, () => W.bench(1.9, WOODS[0], true), W.bin, () => couch('#3f5f6b'), () => W.shelf('medicine', n, 1.3, 1.9, '#d8dcd8')], q.area > 90 ? 8 : 5);
  helper(q, { ...NURSE }, 'carry');
  q.lights(12, 2);
  q.window('right'); q.window('left');
  q.place(pinned(['notice4', 'boil', 'notice1', 'ors']), ['left', 'right', 'back']);
  q.dress(['hands', 'silence', 'lungs', 'opd', 'cal1', 'nosmoke', 'clean'], 7);
}
function ward(q: Space, n: number, kind: 'beds' | 'cots' | 'bones'): void {
  walls(q, kind === 'cots' ? 4 : kind === 'bones' ? 2 : 1, kind === 'cots' ? 'mosaic' : kind === 'bones' ? 'marble' : 'cement');
  if (kind === 'cots') q.f.look({ wall: '#f7e6c2', dado: '#7fb5c9' });
  const doc = doctorAt(q, n, '#d8d2c4', q.d > 7 ? ['right', 'left', 'back'] : ['back', 'right'], 'ends');
  const reg = q.area > 34 ? service(q, { w: 2.4, c: kind === 'cots' ? '#e0a0a8' : '#5f8f7a', top: '#f4f1ea', style: 'panel', staff: 1, look: NURSE, signs: ['ward', 'register'], sides: ['back', 'left'], prefer: 'mid', load: 'medicine', seed: n }) : null;
  const most = Math.min(8, Math.floor(q.area / 9));
  let beds = 0;
  for (const side of ['left', 'right', 'left', 'right', 'left', 'right', 'back', 'back', 'left', 'right'] as Side[]) {
    if (beds >= most) break;
    if (q.place(wardBed(beds, { cot: kind === 'cots' && beds % 3 !== 2, lift: kind === 'bones' && beds % 2 === 0, patient: beds < 3 || (beds === 5 && q.area > 90) }), [side], 'ends')) beds++;
  }
  if (doc?.who) q.use(doc.t.spot, 'See a doctor', 'डॉक्टर को दिखाइए', () => visit(q, reg, null, doc, kind === 'beds' ? 150 : 200, 70));
  if (kind === 'cots') q.place({ w: 1.7, d: 1.2, draw: (t) => { t.print('dari1', 0, 0.012, 0.6, 1.7, 0, true, false, 1.2).paint((k) => { for (let i = 0; i < 9; i++) k.box(0.13, 0.13, 0.13, ['#c2352e', '#2f5f8f', '#e0b23c', '#3f7d55'][i % 4], -0.5 + (i % 5) * 0.2, 0.07 + Math.floor(i / 5) * 0.13, 0.3, [0, 0, 0]); k.ball(0.14, '#c2352e', 0.55, 0.14, 0.7).ring(0.1, 0.035, '#e0b23c', 0.2, 0.05, 0.85, [PI / 2, 0, 0]); }); } }, ['left', 'right', 'back']);
  if (kind === 'bones') q.place({ w: 1.5, d: 0.12, solids: [], tall: [1.1, 2], draw: (t) => { t.paint((k) => { k.box(1.4, 0.7, 0.08, '#e6e3da', 0, 1.6, 0.05); }).paint((k) => { for (const x of [-0.34, 0.34]) k.box(0.6, 0.58, 0.01, '#dff0ff', x, 1.6, 0.095); }, true).paint((k) => { for (const x of [-0.34, 0.34]) { k.box(0.05, 0.42, 0.012, '#4a5a66', x - 0.06, 1.6, 0.105).box(0.05, 0.42, 0.012, '#4a5a66', x + 0.07, 1.6, 0.105).ball(0.05, '#4a5a66', x, 1.6, 0.1, [1.6, 1, 0.3]); } }); } }, ['left', 'right', 'back']);
  q.fill([trolley, oxygen, wheelchair, W.bin, scale, () => W.cupboard(STEELS[2]), W.filter, () => W.bench(1.4)], q.area > 80 ? 6 : 3);
  helper(q, { ...NURSE }, 'carry');
  if (q.area > 90) q.rows({ w: 1.5, d: 0.5, draw: (t) => { t.put(table(1.4, 0.46, '#c9ccd0')).paint((k) => { for (let i = 0; i < 5; i++) k.cyl(0.04, 0.035, 0.12, ['#e8622f', '#ffffff', '#3f7d55'][i % 3], -0.5 + i * 0.22, 0.82, 0.22, 8); }); } }, [-0.8, -q.d * 0.66, 0.8, -q.d * 0.4], 0.5, 2, 0, 2);
  q.window('left'); q.window('right'); q.window('back');
  q.lights(11, 2);
  q.dress(kind === 'cots' ? ['abc', 'hindi', 'hands', 'paint2', 'cal2', 'boil'] : ['silence', 'ward', 'lungs', 'hands', 'cal3', 'nosmoke'], 6);
}
function emergency(q: Space, n: number): void {
  walls(q, 6, 'tiles', '#e6eef0');
  q.f.look({ dado: '#a3413a', trim: '#7a2a24' });
  const reg = service(q, { w: Math.min(2.8, q.w - 0.4), c: '#e6e3da', top: '#a3262c', style: 'panel', staff: 2, look: NURSE, signs: ['emergency', 'register'], sides: ['right', 'back', 'left'], prefer: 'ends', pc: true, load: 'medicine', seed: n });
  const doc = doctorAt(q, n, '#e6e0d0', ['back', 'left'], 'any');
  const bay = (i: number): Piece => ({ w: 2.3, d: 2.2, solids: [[-0.5, 0, 0.5, 2.1], [0.62, 0, 1.12, 0.5]], draw: (t) => { t.put(bed('ward', SHEETS[(i + 2) % 4])).paint((k) => { k.box(2.24, 0.03, 0.03, '#c9ccd0', 0, 2.15, 2.1).box(0.03, 0.03, 2.1, '#c9ccd0', -1.1, 2.15, 1.05); }).print('curtain3', -1.1, 1.3, 0.75, 1.3, PI / 2, false, false, 1.65); drip(-0.7, 0.3)(t); t.paint((k) => { k.box(0.42, 0.34, 0.26, '#e6e3da', 0.86, 1.1, 0.22).box(0.06, 0.95, 0.06, '#8a9299', 0.86, 0.48, 0.22).box(0.4, 0.05, 0.4, '#5a5e63', 0.86, 0.04, 0.25); }).print('pc3', 0.86, 1.12, 0.355, 0.36, 0, false, true); if (i < 2) { const a = t.who({ x: 0, z: 1.05, turn: PI, pose: 'lie', seat: 0.63, look: { over: 'none', neck: 'none', head: 'bare' }, acts: [['sleep', 9]] }); void a; t.paint((k) => { k.box(0.88, 0.1, 1.05, '#b3362a', 0, 0.78, 1.38); }); } } });
  for (let i = 0; i < Math.min(5, Math.floor(q.area / 15)); i++) q.place(bay(i), i % 2 ? ['left', 'back', 'right'] : ['back', 'left', 'right'], 'any');
  if (doc?.who) q.use(reg ? reg.t.spot : doc.t.spot, 'See a doctor', 'डॉक्टर को दिखाइए', () => visit(q, reg, null, doc, 100, 70));
  waiting(q, 1, { kind: 'seats', c: '#a3413a' });
  q.fill([oxygen, trolley, ecg, wheelchair, oxygen, trolley, () => W.shelf('medicine', n, 1.4, 1.9, '#d8dcd8'), scale, W.bin, () => couch('#a3413a')], q.area > 80 ? 8 : 5);
  helper(q, { ...DOC, woman: true }, null);
  q.lights(14, 0, 'panel');
  q.hang('emergency', 1.3, 2.3, ['back', 'left', 'right']);
  q.dress(['hands', 'lungs', 'nosmoke', 'notice4', 'queue', 'ors'], 6);
}

async function checkup(q: Space, doc: Seat, fee: number): Promise<void> {
  await visit(q, null, null, doc, fee, 45);
}
export function clinic(q: Space, n: number): void {
  const name = `${q.f.plan.place?.name ?? ''} ${q.f.plan.place?.nameHi ?? ''}`;
  const is = (r: RegExp): boolean => r.test(name);
  if (is(/dental|dent/i)) return dentist(q, n);
  if (is(/medical|pharmac|surgical|मेडिकल/i) && !is(/cent(re|er)/i)) return pharmacy(q, n);
  if (is(/diagnost|patho|blood/i)) return laboratory(q, n);
  if (is(/eye/i)) return eyes(q, n);
  if (is(/homo?eo/i)) return drops(q, n);
  if (is(/hair|skin/i)) return skin(q, n);
  if (is(/sub ?cent|health cent|nature cure/i)) return village(q, n);
  [cabin, twoRooms, village, drops][n % 4](q, n);
}
function cabin(q: Space, n: number): void {
  walls(q, n, n % 2 ? 'tiles' : 'mosaic');
  const doc = doctorAt(q, n, WOODS[n % 5], ['back', 'right', 'left'], 'mid');
  q.place(couch(['#3f5f6b', '#7a2f3a', '#3f7d55'][n % 3]), ['right', 'left', 'back'], 'ends');
  q.place(partition(1.5, 'curtain3'), ['right', 'left', 'back'], 'ends');
  waiting(q, 2, { w: 1.9, sides: ['left', 'right'] });
  if (doc?.who) q.use(doc.t.spot, 'Get a check-up', 'जाँच कराइए', () => checkup(q, doc, 100));
  q.fill([() => W.shelf('medicine', n, 1.2, 1.9, '#d8dcd8'), scale, () => W.bench(1.6), () => W.cupboard(STEELS[n % 5], true), W.filter, W.bin, () => W.plant(n)], 5);
  q.window('left'); q.window('right');
  q.lights(10, 1);
  q.dress(['lungs', 'hands', 'cal1', 'award', 'ors', 'doctor'], 6);
}
/** A waiting room in front, the consulting table behind a low wall. */
function twoRooms(q: Space, n: number): void {
  walls(q, 5 + n, 'marble');
  const doc = doctorAt(q, n + 1, '#e6e0d0', ['back'], q.w > 5 ? 'ends' : 'mid');
  const half = q.w / 2 - 0.75;
  if (q.d > 6 && half > 0.8) for (const s of [-1, 1]) q.try({ w: half, d: 0.12, draw: (t) => { t.paint((k) => { k.box(half, 1.05, 0.1, '#c9b48a', 0, 0.53, 0.06).box(half, 0.05, 0.16, '#5b3a22', 0, 1.08, 0.06).box(half, 0.8, 0.02, '#c9dde2', 0, 1.5, 0.06).box(0.06, 2, 0.12, '#5b3a22', -s * (half / 2 - 0.03), 1, 0.06); }); } }, s * (q.w / 2 - half / 2), -q.d * 0.5);
  const reg = service(q, { w: 1.5, c: '#5b3a22', top: '#e8e2d2', style: 'panel', staff: 1, look: NURSE, signs: ['register'], sides: ['left', 'right'], prefer: 'ends', seed: n });
  const wait = waiting(q, 2, { kind: 'seats', c: '#c9577a', sides: ['right', 'left'] });
  if (doc?.who) q.use(reg ? reg.t.spot : doc.t.spot, 'Get a check-up', 'जाँच कराइए', () => visit(q, reg, wait, doc, 150, 50));
  q.place(couch('#7a2f3a'), ['right', 'left', 'back'], 'ends');
  q.fill([() => W.shelf('medicine', n, 1.4, 1.9, WOODS[3]), () => W.plant(n), scale, W.cooler, W.bin, () => W.sofa(1.5, '#8a6a3a'), () => W.plant(n + 1)], 5);
  q.lights(11, 1, 'panel');
  q.window('back');
  q.dress(['paint2', 'hands', 'silence', 'cal2', 'lungs', 'award'], 6);
}
/** A plain health post: scales for babies, vaccine box, posters and a cot. */
function village(q: Space, n: number): void {
  walls(q, 3 + n * 5, n % 2 ? 'cement' : 'red');
  const doc = office(q, { w: 1.3, c: WOODS[3], seat: 'plastic', seatC: '#2f5f8f', guest: 'plastic', n, look: { ...NURSE, neck: 'stethoscope' }, sign: 'doctor', acts: READ }, ['back', 'left', 'right'], 'mid');
  if (doc?.who) q.use(doc.t.spot, 'Get a check-up', 'जाँच कराइए', () => checkup(q, doc, 20));
  q.place({ w: 1.4, d: 2.1, solids: [[-0.5, 0, 0.5, 2.05]], draw: (t) => { t.put(bed('charpai', SHEETS[n % 4])); } }, ['left', 'right', 'back'], 'ends');
  q.place({ w: 1.2, d: 0.9, solids: [[-0.35, 0.2, 0.35, 0.7]], draw: (t) => { t.paint((k) => { const { h } = q; k.cyl(0.01, 0.01, h - 1.5, '#5a5e63', 0, h - (h - 1.5) / 2, 0.45, 4).cyl(0.13, 0.13, 0.05, '#f4f1ea', 0, 0, 0, 14, [PI / 2, 0, 0], [0, 1.45, 0.45]).cyl(0.006, 0.006, 0.48, '#8a6a3a', 0, 0, 0, 4, [0, 0, -0.52], [-0.12, 1.2, 0.45]).cyl(0.006, 0.006, 0.48, '#8a6a3a', 0, 0, 0, 4, [0, 0, 0.52], [0.12, 1.2, 0.45]); k.box(0.5, 0.3, 0.36, '#c9577a', 0, 0.82, 0.45).box(0.54, 0.03, 0.4, '#e0b23c', 0, 0.98, 0.45); }); } }, ['left', 'right', 'back']);
  q.place({ w: 0.8, d: 0.5, draw: (t) => { t.put(table(0.76, 0.46, WOODS[1])).paint((k) => { k.box(0.4, 0.3, 0.3, '#2f6f9f', 0, 0.92, 0.24).box(0.42, 0.07, 0.32, '#f4f1ea', 0, 1.1, 0.24).box(0.16, 0.1, 0.01, '#f4f1ea', 0, 0.92, 0.395); }); } }, ['right', 'left', 'back']);
  waiting(q, 2, { w: 1.7 });
  person(q, 0.9, -q.d * 0.55, 0.4, { woman: true, wear: 'saree', over: 'shawl' }, [['carry', 7], [null, 2]]);
  q.fill([W.matka, () => W.cupboard(STEELS[1]), scale, () => W.trunk('#3f5a4a'), () => W.bench(1.6, WOODS[3], true), () => W.shelf('medicine', n, 1.1, 1.6, WOODS[1])], 5);
  q.window('left'); q.window('right');
  q.lights(9, 1, 'bulb');
  q.place(pinned(['ors', 'boil', 'hands']), ['back', 'left', 'right']);
  q.dress(['cal3', 'hindi', 'boil', 'hands', 'clean', 'notice4'], 6);
}
function dentist(q: Space, n: number): void {
  walls(q, 6 + n, 'tiles', '#e6f2f0');
  q.f.look({ dado: '#3f8a85', wall: '#eef2ea' });
  let lay: [number, number, number] = [0, 0, 0];
  let doc: Actor | null = null;
  const unit = q.place({ w: 2.2, d: 2.4, solids: [[-0.4, 0.3, 0.4, 2.2], [0.55, 0.2, 1.1, 0.9]], spot: [-0.9, 1.7], draw: (t) => {
    t.paint((k) => { k.box(0.56, 0.12, 1.1, '#4fa09a', 0, 0.56, 1.5).box(0.54, 0.12, 0.85, '#4fa09a', 0, 0, 0, [0.62, 0, 0], [0, 0.82, 0.68]).box(0.3, 0.1, 0.24, '#3f8a85', 0, 1.12, 0.34).cyl(0.16, 0.26, 0.46, '#e6e3da', 0, 0.25, 1.4, 12).box(0.07, 0.06, 0.5, '#e6e3da', -0.33, 0.72, 1.1).box(0.07, 0.06, 0.5, '#e6e3da', 0.33, 0.72, 1.1); k.cyl(0.03, 0.03, 1.8, '#e6e3da', 0.82, 0.95, 0.5, 8).box(0.9, 0.04, 0.04, '#e6e3da', 0.4, 1.86, 0.6).box(0.3, 0.1, 0.2, '#e6e3da', 0, 1.8, 0.75).box(0.44, 0.04, 0.3, '#c9ccd0', 0.82, 0.96, 0.7).box(0.4, 0.9, 0.4, '#f4f1ea', 0.82, 0.45, 0.46); for (let i = 0; i < 4; i++) k.cyl(0.008, 0.008, 0.16, '#8a9299', 0.7 + i * 0.07, 1.05, 0.72, 5); }).paint((k) => { k.box(0.24, 0.02, 0.15, '#fffbe6', 0, 1.74, 0.75); }, true);
    const [x, z] = t.at(0, 1.35); lay = [x, z, t.turn + PI];
    doc = t.who({ x: -0.75, z: 0.75, turn: PI * 1.6, look: { ...DOC, woman: n % 2 === 0, neck: 'none' }, acts: [['write', 3], [null, 3]] });
  } }, ['back', 'left', 'right'], 'mid');
  service(q, { w: 1.6, c: '#3f8a85', top: '#f4f1ea', style: 'panel', staff: 1, look: NURSE, signs: ['dental'], sides: ['right', 'left', 'back'], prefer: 'ends', pc: true, seed: n });
  if (unit) q.use(unit.spot, 'Have your teeth checked', 'दाँत दिखाइए', async () => {
    const { play } = q;
    if (!play.pay(150)) return;
    await q.scene([doc], async (s) => {
      await q.walk(s, 'me', ...unit.spot);
      await q.sit(s, lay[0], lay[1], lay[2], 0.62);
      const d = doc as Actor;
      d.h.act('give', 3.4);
      play.say('Open wide', 'मुँह खोलिए');
      for (let i = 0; i < 5; i++) { play.tone([2100 + (i % 2) * 260], 0.4, 0.012, 'sawtooth'); await s.wait(0.5); }
      play.noise(1400, 0.5, 0.05);
      d.h.act('talk', 1.3);
      play.say('No holes. Brush twice a day, at night too.', 'कोई कीड़ा नहीं। दिन में दो बार ब्रश कीजिए, रात को भी।');
      await s.wait(1.4);
      play.feed(15);
      await q.rise(s, unit.spot);
    });
  });
  waiting(q, 2, { kind: 'seats', c: '#3f8a85' });
  q.fill([() => stand(() => sofa(1.6, '#d8c9a8'), 1.64, 0.78), () => W.plant(1), () => W.shelf('medicine', n, 1.2, 1.9, '#f4f1ea'), trolley, () => W.plant(3), W.bin, () => W.cupboard('#d8dcd8', true)], 5);
  q.lights(12, 0, 'panel');
  q.window('right');
  q.dress(['tooth', 'tooth', 'paint2', 'hands', 'cal1', 'award'], 6);
}
export const DRUGS: [string, number][] = [['ors', 22], ['glucose', 45], ['lozenges', 10]];
function pharmacy(q: Space, n: number): void {
  walls(q, n % 2 ? 2 : 10, 'tiles');
  const got = service(q, { w: Math.min(q.w - 0.2, 5.2), c: ['#e6e3da', '#c9b48a', '#cfe0ea'][n % 3], top: ['#2f7a5a', '#a3262c', '#2f5f8f'][n % 3], style: 'panel', staff: 2, look: { woman: false, over: 'sweater' }, signs: ['medicine', 'bill'], sides: ['back'], load: 'medicine', seed: n, tops: (t, w, z) => { t.paint((k) => { for (let i = 0; i < 5; i++) k.cyl(0.06, 0.06, 0.16, ['#e8622f', '#f2c230', '#3f7d55'][i % 3], w / 2 - 0.3 - i * 0.15, 1.13, z + 0.42, 9).cyl(0.062, 0.062, 0.03, '#f4f1ea', w / 2 - 0.3 - i * 0.15, 1.22, z + 0.42, 9); }); } });
  const who = got?.staff[0];
  if (got && who) q.use(got.t.spot, 'Buy medicine', 'दवा लीजिए', async () => {
    const { play } = q;
    const i = await play.menu('What do you need?', 'क्या चाहिए?', DRUGS.map(([id, price]) => ({ en: play.goods.get(id)?.en ?? id, hi: play.goods.get(id)?.hi ?? id, price, ...shot({ id, thing: play.goods.get(id) }) })));
    if (i < 0 || !play.pay(DRUGS[i][1])) return;
    const id = DRUGS[i][0];
    await q.scene([who], async (s) => {
      await q.walk(s, 'me', ...got.t.spot);
      await s.face('me', who.x, who.z);
      const [bx, bz] = got.t.at(0.3, got.lane - 0.02);
      await s.go(who.h, bx, bz);
      await s.face(who.h, ...got.t.at(0.3, -1));
      who.h.act('reach', 1.1);
      await s.wait(1);
      const box = q.prop(PACK(play.goods.get(id)?.color ?? '#fff', '#ffffff'));
      who.h.hold(box);
      await s.go(who.h, who.x, who.z);
      await s.face(who.h, ...got.t.spot);
      await q.pass(s, who.h, player(q), box);
      player(q).hold(null);
      await q.pass(s, player(q), who.h, q.prop(NOTES()));
      await count(q, s, who.h, 0.7);
      play.give(id);
      play.say(`${play.goods.get(id)?.en} is in your bag`, `${play.goods.get(id)?.hi} ले लिया`);
    });
  });
  if (q.d > 5 && q.w > 5) q.place({ w: 1.7, d: 0.5, draw: (t) => { t.paint((k) => { k.box(1.64, 0.9, 0.46, '#d8dcd8', 0, 0.45, 0.25).box(1.64, 0.4, 0.02, '#dfeaf0', 0, 1.1, 0.47).box(1.64, 0.02, 0.46, '#dfeaf0', 0, 1.3, 0.25); for (let i = 0; i < 9; i++) k.box(0.13, 0.17, 0.12, ['#e8622f', '#ffffff', '#3f7d55', '#2f5f8f'][i % 4], -0.7 + i * 0.175, 1, 0.25); }); } }, ['left', 'right'], 'any');
  if (q.area > 40) { const doc = doctorAt(q, n, WOODS[3], ['left', 'right']); if (doc?.who) q.use(doc.t.spot, 'Get a check-up', 'जाँच कराइए', () => checkup(q, doc, 100)); }
  waiting(q, 1, { w: 1.5 });
  if (q.area > 25) person(q, -1.2, -q.d * 0.45, 0.2);
  q.fill([() => W.shelf('medicine', n + 1, 1.6, 2, '#d8dcd8'), () => W.shelf('parcels', n, 1.4, 1.9, STEELS[2]), W.cooler, () => W.shelf('medicine', n + 2, 1.4, 2, '#d8dcd8'), W.bin, () => W.plant(n)], 5);
  q.lights(13, 1);
  q.dress(['ors', 'cal2', 'medicine', 'boil', 'hands', 'paint3'], 6);
}
function laboratory(q: Space, n: number): void {
  walls(q, 9, 'tiles', '#eef2f4');
  const got = service(q, { w: Math.min(2.6, q.w - 0.4), c: '#7a4f8a', top: '#f4f1ea', style: 'glass', staff: 1, look: { ...NURSE, wear: 'coat' }, signs: ['lab', 'register'], sides: ['back', 'left'], prefer: 'ends', pc: true, load: 'files', seed: n });
  const bench0 = (i: number): Piece => ({ w: 2.2, d: 1.35, solids: [[-1.1, 0, 1.1, 0.62]], draw: (t) => { t.paint((k) => { k.box(2.16, 0.86, 0.58, '#f4f1ea', 0, 0.43, 0.3).box(2.2, 0.05, 0.62, '#3a3d42', 0, 0.88, 0.31); for (let j = 0; j < 4; j++) k.box(0.48, 0.6, 0.02, '#cfe0ea', -0.8 + j * 0.54, 0.42, 0.6); for (const x of i % 2 ? [-0.6] : [-0.6, 0.55]) k.box(0.18, 0.04, 0.24, '#23262a', x, 0.93, 0.32).box(0.05, 0.3, 0.05, '#e6e3da', x, 1.08, 0.24).cyl(0.03, 0.03, 0.2, '#23262a', x, 1.2, 0.34, 8, [0, 0, 0]).box(0.12, 0.02, 0.12, '#23262a', x, 1.03, 0.36); k.cyl(0.18, 0.2, 0.24, '#cfe0ea', 0.95, 1.02, 0.3, 12); for (let j = 0; j < 7; j++) k.cyl(0.012, 0.012, 0.12, ['#b3261e', '#b3261e', '#e0b23c'][j % 3], -0.15 + j * 0.05, 0.98, 0.42, 6); k.box(0.42, 0.05, 0.08, '#f4f1ea', 0, 0.94, 0.42); }); if (i < 2) t.who({ x: -0.55, z: 0.95, turn: 0, look: { ...DOC, neck: 'none', woman: i === 0 }, acts: [['write', 5], [null, 2], ['reach', 1.2]] }); } });
  for (let i = 0; i < Math.min(3, Math.floor(q.area / 14) + 1); i++) q.place(bench0(i), ['right', 'left', 'back'], 'any');
  const seat = q.place({ w: 1.3, d: 1.1, solids: [[-0.6, 0, 0.6, 0.6]], spot: [0.05, 0.98], draw: (t) => { t.put(chair('steel', '#7a4f8a'), -0.1, 0.3).paint((k) => { k.box(0.24, 0.05, 0.5, '#7a4f8a', 0.32, 0.74, 0.34).box(0.05, 0.72, 0.05, '#8a9299', 0.32, 0.36, 0.34).box(0.3, 0.04, 0.3, '#c9ccd0', 0.32, 0.79, 0.3); }); } }, ['left', 'right', 'back']);
  const tech = got?.staff[0] ?? null;
  if (seat && got && tech) q.use(got.t.spot, 'Take a blood test', 'खून की जाँच', async () => {
    const { play } = q;
    if (!play.pay(120)) return;
    await q.scene([], async (s) => {
      await q.walk(s, 'me', ...seat.spot);
      await q.sit(s, ...seat.at(-0.1, 0.3), seat.turn + PI);
      const helper0 = q.cast.find((a) => a.h.look.wear === 'coat' && a !== tech);
      player(q).act('give', 2.6);
      play.say('Only a small prick', 'बस हल्का सा चुभेगा');
      await s.wait(1.5);
      play.tone([1200], 0.08, 0.03);
      helper0?.h.act('write', 2);
      await s.wait(1.2);
      await q.rise(s, seat.spot);
      await q.walk(s, 'me', ...got.t.spot);
      await s.face('me', tech.x, tech.z);
      play.noise(900, 0.8, 0.05);
      await s.wait(0.8);
      await q.pass(s, tech.h, player(q), q.prop(SLIP('#dfe9f2')));
      play.give('blood-report');
      play.say('Everything is normal', 'सब सामान्य है');
    });
  });
  waiting(q, 2, { kind: 'seats', c: '#8a6a9a' });
  q.fill([() => W.cupboard('#d8dcd8', true), W.cooler, () => W.plant(n), W.bin, () => W.shelf('bottles', n, 1.3, 1.8, '#d8dcd8'), W.filter], 4);
  q.lights(13, 0, 'panel');
  q.dress(['lungs', 'rates', 'cal1', 'hands', 'nosmoke', 'award'], 5);
}
function eyes(q: Space, n: number): void {
  walls(q, 2, 'mosaic');
  const doc = doctorAt(q, n, '#5b3a22', ['right', 'left', 'back'], 'mid');
  q.stick('eyes', 'back', Math.min(q.w / 2 - 0.5, 0.6), 1.7, 0.62, '#3a2a1c');
  q.free(0.8, 1.3, 1.7, ['back'], 0.6);
  const seat = q.place({ w: 1.6, d: 1.3, solids: [[-0.75, 0, 0.75, 0.7]], spot: [0, 1.1], draw: (t) => { t.put(chair('office', '#23262a'), -0.4, 0.4).paint((k) => { k.box(0.5, 0.05, 0.4, '#e6e3da', 0.4, 0.78, 0.36).cyl(0.04, 0.04, 0.76, '#8a9299', 0.4, 0.4, 0.36, 8).box(0.1, 0.34, 0.1, '#23262a', 0.32, 1, 0.36).box(0.24, 0.12, 0.14, '#23262a', 0.36, 1.2, 0.36).cyl(0.04, 0.04, 0.16, '#c9ccd0', 0, 0, 0, 8, [0, 0, PI / 2], [0.2, 1.2, 0.36]); }); } }, ['left', 'back', 'right']);
  q.place({ w: 1.6, d: 0.3, tall: 2, draw: (t) => { t.paint((k) => { k.box(1.56, 1.9, 0.05, '#efe9da', 0, 1, 0.03); for (let y = 0; y < 5; y++) { k.box(1.5, 0.02, 0.16, '#dfeaf0', 0, 0.42 + y * 0.32, 0.12); for (let x = 0; x < 6; x++) for (const e of [-0.035, 0.035]) k.ring(0.027, 0.004, ['#23262a', '#7a4a2c', '#b3261e', '#2f5f8f'][(x + y) % 4], -0.62 + x * 0.25 + e, 0.48 + y * 0.32, 0.17); } }); } }, ['left', 'right', 'back']);
  if (doc?.who) q.use(seat ? seat.spot : doc.t.spot, 'Test your eyes', 'आँखों की जाँच', async () => {
    const { play } = q;
    if (!play.pay(100)) return;
    const d = doc.who as Actor;
    await q.scene([d], async (s) => {
      if (seat) { await q.walk(s, 'me', ...seat.spot); await q.sit(s, ...seat.at(-0.4, 0.42), seat.turn + PI); }
      d.h.act('point', 2);
      const i = await play.menu('Read the biggest letter on the chart', 'चार्ट का सबसे बड़ा अक्षर पढ़िए', [{ en: 'cha', hi: 'च' }, { en: 'a', hi: 'अ' }, { en: 'ma', hi: 'म' }]);
      play.tone([i === 1 ? 880 : 440], 0.3, 0.05);
      d.h.act('talk', 1.5);
      play.say(i === 1 ? 'Very good. Your eyes are fine.' : 'It is the letter a. Eat carrots and rest your eyes.', i === 1 ? 'बहुत अच्छे। आँखें ठीक हैं।' : 'वह अ है। गाजर खाइए और आँखों को आराम दीजिए।');
      await s.wait(1.5);
      play.feed(15);
      if (seat) await q.rise(s, seat.spot);
    });
  });
  waiting(q, 2, { w: 1.7 });
  q.fill([() => W.cupboard(WOODS[1], true), () => W.plant(n), W.matka, () => W.sofa(1.5, '#3f5f6b'), () => W.shelf('medicine', n, 1.2, 1.8, WOODS[3]), W.bin], 5);
  q.window('left'); q.window('right');
  q.lights(10, 1);
  q.dress(['eye', 'cal2', 'hands', 'paint2', 'award'], 5);
}
/** Dark wooden shelves of little brown bottles. */
function drops(q: Space, n: number): void {
  walls(q, 4 + n, 'red');
  const doc = office(q, { w: 1.7, c: WOODS[2], seat: 'wood', seatC: WOODS[2], guest: 'wood', n: 2, look: { woman: false, wear: 'kurta', over: 'vest', face: 'glasses' }, sign: 'doctor', acts: [['count', 3], ['write', 4], [null, 2]], tops: (t) => { t.paint((k) => { for (let i = 0; i < 9; i++) k.cyl(0.02, 0.02, 0.07, '#7a4a1f', -0.7 + i * 0.05, 0.82, 1.4, 6).cyl(0.012, 0.012, 0.03, '#f2efe6', -0.7 + i * 0.05, 0.87, 1.4, 6); }); } }, ['back', 'right', 'left'], 'mid');
  if (doc?.who) q.use(doc.t.spot, 'Get a check-up', 'जाँच कराइए', () => checkup(q, doc, 60));
  q.fill([() => W.shelf('bottles', n, 1.5, 2.1, WOODS[2]), () => W.shelf('bottles', n + 1, 1.5, 2.1, WOODS[2]), () => W.shelf('books', n, 1.2, 1.9, WOODS[2]), () => W.shelf('bottles', n + 2, 1.2, 2, WOODS[0]), () => W.bench(1.7, WOODS[2], true), W.matka, () => W.cupboard(WOODS[0], true)], 6);
  waiting(q, 2, { w: 1.6 });
  q.place({ w: 1.7, d: 1.2, solids: [], draw: (t) => { t.print('dari2', 0, 0.012, 0.6, 1.7, 0, true, false, 1.05); } }, ['left', 'right'], 'any');
  q.window('left'); q.window('right');
  q.lights(9, 1, 'bulb');
  q.dress(['cal3', 'award', 'award', 'silence', 'boil', 'paint1'], 6);
}
function skin(q: Space, n: number): void {
  walls(q, 5, 'marble');
  const doc = doctorAt(q, n, '#f4f1ea', ['back', 'left'], 'ends');
  if (doc?.who) q.use(doc.t.spot, 'Ask about dry winter skin', 'रूखी त्वचा दिखाइए', () => checkup(q, doc, 150));
  const mirror = (i: number): Piece => ({ w: 1.15, d: 1.4, tall: 2.1, solids: [[-0.55, 0, 0.55, 1.3]], draw: (t) => { t.paint((k) => { k.box(1, 0.05, 0.36, '#f4f1ea', 0, 0.8, 0.2).box(0.92, 1.1, 0.03, '#c9a24a', 0, 1.5, 0.03).box(0.84, 1.02, 0.02, '#c4d6de', 0, 1.5, 0.05); for (let j = 0; j < 5; j++) k.cyl(0.03, 0.035, 0.13, ['#c9577a', '#ffffff', '#7fb5c9'][j % 3], -0.35 + j * 0.13, 0.89, 0.16, 7); k.box(0.52, 0.12, 0.5, '#7a2f4a', 0, 0.55, 0.95).box(0.52, 0.6, 0.1, '#7a2f4a', 0, 0.9, 1.22).cyl(0.05, 0.2, 0.45, '#c9ccd0', 0, 0.25, 0.95, 12); }).paint((k) => { for (const x of [-0.5, 0.5]) k.box(0.04, 0.9, 0.03, '#fff6dc', x, 1.5, 0.06); }, true); if (i === 0) { t.who({ x: 0, z: 1, turn: 0, pose: 'sit', seat: 0.6, look: { woman: true, head: 'bare' }, acts: [[null, 8]] }); t.who({ x: 0.75, z: 1.1, turn: PI / 2, look: { ...NURSE }, acts: [['count', 4], [null, 2]] }); } } });
  for (let i = 0; i < Math.min(3, Math.floor(q.area / 14)); i++) q.place(mirror(i), ['right', 'left', 'back'], 'any');
  q.place(stand(() => sofa(1.8, '#c9577a'), 1.84, 0.78), ['left', 'right']);
  q.place(couch('#c9b48a'), ['left', 'right', 'back']);
  q.fill([() => W.plant(1), () => W.shelf('medicine', n, 1.3, 1.9, '#f4f1ea'), () => W.plant(2), () => W.seats(3, '#c9577a'), W.cooler, W.bin], 4);
  q.lights(11, 0, 'panel');
  q.window('back');
  q.dress(['paint2', 'award', 'cal1', 'award', 'hands'], 5);
}
