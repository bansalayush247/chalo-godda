import { Kit, type Look, type V3 } from '../models';
import { num, obj, type Choice, type Play } from '../play';
import { bench, chair, lamp, mat, monitor, papers, pinned, row, shelf, sofa, STEELS, table, wallPieces as W, WOODS } from './furniture';
import { BOOK, BUSY, count, CUP, helper, NOTES, office, officeAt, pen, person, player, READ, rs, service, SLIP, stampIt, WAIT, waiting, type Seat, type Served } from './common';
import { FACTS } from './prints';
import { sheet } from './sheet';
import { PI, walls, type Actor, type Piece, type Space } from './space';

const KHAKI: Partial<Look> = { woman: false, wear: 'uniform', over: 'none', top: '#b09a6a', low: '#a08a5c', head: 'police', neck: 'none', face: 'moustache' };
const GUARD: Partial<Look> = { ...KHAKI, top: '#3f5a7a', low: '#2b2f3a', head: 'cap', accent: '#1f2a3a' };
const NEAT: Partial<Look> = { over: 'sweater', head: 'bare', neck: 'none' };

interface Account { bal: number; day: number }
let account: Account;
export function openBank(play: Play): void {
  account = play.state('bank', (raw) => { const o = obj(raw); return { bal: Math.round(num(o.bal, 0, 0, 1e8) * 1e4) / 1e4, day: Math.round(num(o.day, play.day, 0, play.day)) }; });
}
/** Three percent a year, added for every day that has passed. */
function interest(play: Play): void {
  const days = Math.min(3650, play.day - account.day);
  if (days > 0) account.bal = Math.min(1e8, account.bal * (1 + 0.03 / 365) ** days);
  account.day = play.day;
}
async function teller(q: Space, spot: [number, number], look: [number, number], who: Actor | null): Promise<void> {
  const { play } = q;
  interest(play);
  const [cash, bal] = [play.money, Math.floor(account.bal + 1e-6)];
  const pick: [string, string, number][] = [['Deposit', 'जमा', 100], ['Deposit', 'जमा', 500], ['Deposit everything', 'सब जमा', cash], ['Withdraw', 'निकासी', 100], ['Withdraw', 'निकासी', 500], ['Withdraw everything', 'सब निकालिए', bal]];
  const items: Choice[] = pick.map(([en, hi, n], i) => ({ en, hi, price: n, off: n < 1 || (i < 3 ? cash : bal) < n }));
  items.push({ en: 'Print the passbook', hi: 'पासबुक छपवाइए' });
  const i = await play.menu(`Savings account: ${rs(account.bal)}`, `बचत खाता: ${rs(account.bal)}`, items);
  if (i < 0) return;
  const n = i < 6 ? pick[i][2] : 0;
  const me = player(q);
  await q.scene([who], async (s) => {
    await q.walk(s, 'me', ...spot);
    await s.face('me', ...look);
    const book = q.prop(BOOK());
    if (i < 6) await pen(q, s, me, 1.4);
    if (i < 3) {
      if (!play.pay(n)) return;
      account.bal += n;
      const notes = q.prop(NOTES());
      if (who) { await q.pass(s, me, who.h, notes); await count(q, s, who.h, 1.4); who.h.hold(null); } else { me.hold(notes); me.act('give', 1); await count(q, s, me, 0.9); me.hold(null); }
    } else if (i < 6) {
      if (account.bal < n) return;
      account.bal -= n;
      const notes = q.prop(NOTES());
      if (who) { who.h.hold(notes); await count(q, s, who.h, 1.5); await q.pass(s, who.h, me, notes); } else { me.act('point', 0.9); play.tone([880], 0.12, 0.04); await s.wait(0.9); play.noise(900, 0.6, 0.06); await s.wait(0.5); me.hold(notes); await count(q, s, me, 0.7); }
      play.earn(n);
      await s.wait(0.3);
      me.hold(null);
    }
    if (who) { who.h.hold(book, 'left'); await stampIt(q, s, who.h, 2); who.h.hold(null, 'left'); await q.pass(s, who.h, me, book); } else { play.tone([660, 990], 0.2, 0.04); me.hold(book); await s.wait(0.5); }
    play.say(`Passbook: ${rs(account.bal)}`, `पासबुक में ${rs(account.bal)} ${i < 3 ? 'जमा हो गए' : i < 6 ? 'बचे हैं' : 'हैं'}`);
    await s.wait(0.3);
  });
}
const atTeller = (q: Space, got: Served | null): void => {
  if (!got) return;
  const who = got.staff[Math.floor((got.staff.length - 1) / 2)];
  q.use(got.t.spot, 'Bank counter', 'बैंक काउंटर', () => teller(q, got.t.spot, [who.x, who.z], who));
};
const slips = (c: string): Piece => ({ w: 0.9, d: 0.5, draw: (t) => { t.paint((k) => { k.box(0.86, 0.04, 0.44, c, 0, 0, 0, [0.12, 0, 0], [0, 1.05, 0.24]).box(0.06, 1.02, 0.3, c, -0.36, 0.5, 0.22).box(0.06, 1.02, 0.3, c, 0.36, 0.5, 0.22).box(0.8, 0.03, 0.3, c, 0, 0.3, 0.22); }).print('form', -0.2, 1.09, 0.26, 0.2, 0, true).print('form', 0.12, 1.09, 0.26, 0.2, 0, true); } });
const queue = (q: Space, x: number, z0: number, z1: number, c: string): void => { for (const s of [-0.62, 0.62]) q.try({ w: 0.12, d: Math.abs(z1 - z0), draw: (t) => { t.paint((k) => { const L = Math.abs(z1 - z0); for (const z of [0.06, L / 2, L - 0.06]) k.cyl(0.02, 0.02, 0.95, '#c9ccd0', 0, 0.48, z, 8).cyl(0.09, 0.11, 0.04, '#c9ccd0', 0, 0.02, z, 10); k.box(0.03, 0.03, L - 0.1, c, 0, 0.9, L / 2); }); } }, x + s, Math.min(z0, z1)); };
const atm = (c: string): Piece => ({ w: 0.86, d: 0.7, tall: 1.9, spot: [0, 1.15], draw: (t) => { t.paint((k) => { k.box(0.8, 1.55, 0.6, c, 0, 0.78, 0.32).box(0.8, 0.3, 0.5, '#e6e3da', 0, 1.7, 0.27).box(0.6, 0.05, 0.2, '#c9ccd0', 0, 0.98, 0.68, [0, 0, 0]).box(0.36, 0.03, 0.03, '#17181a', 0, 0.84, 0.63).box(0.2, 0.02, 0.03, '#17181a', 0.16, 1.16, 0.625); for (let i = 0; i < 12; i++) k.box(0.05, 0.015, 0.035, '#3a3d42', -0.08 + (i % 4) * 0.065, 1.012, 0.62 + Math.floor(i / 4) * 0.05); }).print('pc2', 0, 1.36, 0.626, 0.46, 0, false, true); } });
const safe = (): Piece => ({ w: 1.3, d: 0.5, tall: 2, draw: (t) => { t.paint((k) => { k.box(1.26, 1.96, 0.4, '#5a666b', 0, 0.98, 0.2).box(1, 1.7, 0.08, '#74838a', 0, 0.95, 0.43).ring(0.16, 0.022, '#d9a92f', 0, 1.05, 0.5).cyl(0.035, 0.035, 0.08, '#d9a92f', 0, 0, 0, 10, [PI / 2, 0, 0], [0, 1.05, 0.5]); for (let i = 0; i < 3; i++) k.box(0.3, 0.025, 0.025, '#d9a92f', 0, 0, 0, [0, 0, i * 1.05], [0, 1.05, 0.5]); for (const y of [0.4, 1.5]) k.box(0.1, 0.18, 0.1, '#3f4a4f', -0.52, y, 0.45); }); } });
const guard = (q: Space, x = 1.65): Actor | null => person(q, Math.min(q.w / 2 - 0.35, x), -0.5, 0.6, GUARD, [[null, 8]]);

export function bank(q: Space, n: number): void {
  const name = q.f.plan.place?.name ?? '';
  if (/atm/i.test(name)) return cashpoint(q, n);
  if (/finance|cholamandalam|loan/i.test(name)) return finance(q, n);
  [hallBank, deskBank, oldBank][n % 3](q, n);
}
function hallBank(q: Space, n: number): void {
  walls(q, 2 + n * 2, 'tiles');
  const got = service(q, { w: Math.min(q.w - 0.1, 6), c: '#2f5f7a', top: '#d8d2c4', style: 'glass', staff: 3, look: NEAT, signs: ['deposit', 'withdraw', 'passbook', 'loans'], sides: q.w > 3.4 ? ['back', 'right'] : ['back'], pc: true, load: 'files', seed: n });
  atTeller(q, got);
  if (got && q.d > 5.5 && q.w > 5) queue(q, got.t.spot[0], got.t.spot[1] - 0.2, got.t.spot[1] + 1.5, '#b3261e');
  if (got && q.area > 30) person(q, got.t.spot[0] + 1.6, got.t.spot[1], 0);
  waiting(q, 2, { kind: 'seats', c: '#4a6f9a' });
  q.place(slips('#a67c4e'), ['left', 'right', 'front']);
  if (q.area > 45) office(q, { c: WOODS[2], pc: true, sign: 'manager', look: { ...NEAT, woman: true }, n: 3 }, ['left', 'right'], 'ends');
  guard(q);
  q.place(pinned(['rates', 'notice1', 'notice3']), ['left', 'right']);
  q.fill([() => W.plant(n), W.filter, W.bin, () => W.cupboard(STEELS[3]), () => W.seats(3, '#4a6f9a')], 4);
  q.lights(12, 2, 'panel');
  q.hang('token24', 0.7, 2.35, ['back', 'left']);
  q.dress(['queue', 'rail', 'cal2', 'nosmoke', 'map'], 4);
}
function deskBank(q: Space, n: number): void {
  walls(q, 6 + n, 'marble');
  const got = service(q, { w: 2.6, c: '#8a4a2f', top: '#efe6d2', style: 'panel', staff: 2, look: { ...NEAT, wear: 'shirt' }, signs: ['cash', 'passbook'], sides: q.d > 5 ? ['right', 'left', 'back'] : ['back', 'left'], pc: true, load: 'cloth', prefer: 'any', seed: n });
  atTeller(q, got);
  for (let i = 0; i < (q.area > 50 ? 3 : 1); i++) office(q, { w: 1.35, c: '#c9b48a', seat: 'office', seatC: '#2f4a6b', guest: 'steel', pc: true, n: n + i, look: i > 1 ? null : { ...NEAT, neck: 'tie' }, sign: ['enquiry', 'loans', 'manager'][i], tops: (t) => { t.paint((k) => { k.box(1.3, 0.42, 0.02, '#9fb8c4', 0, 1, 1.56); }); } }, ['back', 'left', 'right'], 'any');
  q.place({ ...mat('rug', 1.9, 1.3) }, ['front'], 'mid');
  waiting(q, 1, { kind: 'seats', c: '#b0543a' });
  if (q.area > 30) q.place(atm('#2f6b52'), ['left', 'right', 'front']);
  q.fill([() => W.plant(1), () => W.plant(2), () => W.sofa(1.6, '#3f5f6b'), W.bin, W.filter, () => W.plant(3)], 4);
  helper(q, { woman: true, wear: 'saree', head: 'pallu' });
  q.lights(11, 0, 'panel');
  if (q.w > 4) q.window('back');
  q.dress(['rates', 'paint2', 'cal1', 'award', 'queue'], 5);
}
function oldBank(q: Space, n: number): void {
  walls(q, 8 + n, 'mosaic');
  q.window('right'); q.window('left');
  const got = service(q, { w: Math.min(4.2, q.w - 0.3), c: WOODS[2], top: WOODS[3], style: 'grille', staff: 2, look: { woman: false, over: 'vest', face: 'glasses' }, signs: ['cash', 'deposit', 'withdraw'], sides: ['back'], prefer: 'ends', load: 'bundles', seed: n });
  atTeller(q, got);
  q.place(safe(), ['back', 'left', 'right'], 'ends');
  const ledger = (i: number): void => { office(q, { w: 1.6, c: WOODS[0], seat: 'wood', seatC: WOODS[0], guest: i ? null : 'wood', n: 1 + i * 2, look: { woman: i === 1, over: 'shawl' }, acts: READ, sign: i ? 'accounts' : 'manager' }, ['left', 'right'], 'any'); };
  ledger(0);
  if (q.area > 40) ledger(1);
  waiting(q, 2, { w: 2 });
  q.place(slips(WOODS[0]), ['left', 'right', 'front']);
  q.fill([() => W.cupboard(STEELS[1]), () => W.shelf('files', n, 1.3, 1.9, WOODS[0]), W.matka, () => W.bench(1.8, WOODS[0], true), () => W.cupboard(STEELS[4])], 4);
  guard(q, -1.65);
  q.lights(10, 1);
  q.dress(['cal3', 'rates', 'notice2', 'hands', 'silence', 'map'], 6);
}
function cashpoint(q: Space, n: number): void {
  walls(q, 11 + n, 'tiles', '#dfe6ea');
  const use = (c: string): void => { const t = q.place(atm(c), n % 2 ? ['back', 'left'] : ['right', 'back'], 'mid'); if (t) q.use(t.spot, 'Cash machine', 'एटीएम', () => teller(q, t.spot, t.at(0, 0), null)); };
  use('#7a2f3a');
  if (q.area > 12) use('#2f4f7a');
  if (q.area > 34) use('#2f6b52');
  const got = q.area > 24 ? service(q, { w: 2.2, c: '#5a6f7a', top: '#e6e3da', style: 'glass', staff: 1, look: NEAT, signs: ['passbook', 'enquiry'], sides: ['left', 'back', 'right'], pc: true, seed: n }) : null;
  atTeller(q, got);
  q.place({ w: 0.6, d: 0.62, draw: (t) => { t.put(chair('plastic', '#2f5f8f'), 0, 0.3); t.who({ x: 0, z: 0.32, turn: PI, pose: 'sit', seat: 0.44, look: GUARD, acts: [[null, 6], ['drink', 2]] }); } }, ['left', 'right'], 'ends');
  q.fill([W.bin, W.cooler, () => W.plant(2), () => W.seats(3, '#8a9299')], 3);
  q.place(pinned(['notice1', 'notice3']), ['left', 'right', 'back']);
  q.lights(13, 0, 'panel');
  q.dress(['nosmoke', 'queue', 'rates', 'cal1'], 4);
}
function finance(q: Space, n: number): void {
  walls(q, n % 2 ? 5 : 7, n % 2 ? 'carpet' : 'tiles', n % 2 ? '#6f8fb0' : '#ffffff');
  const got = service(q, { w: 2.4, c: '#efe9da', top: '#2f4a6b', style: 'panel', staff: 2, look: { ...NEAT, neck: 'tie' }, signs: ['bill', 'loans'], sides: ['back', 'right'], prefer: 'ends', pc: true, load: 'files', seed: n });
  atTeller(q, got);
  for (let i = 0; i < Math.min(4, Math.floor(q.area / 16)); i++) office(q, { w: 1.3, c: '#d8d2c4', seat: 'office', seatC: '#7a2f3a', guest: 'steel', pc: true, n: i, look: i > 1 ? null : { ...NEAT, woman: i === 1 }, tops: (t) => { t.paint((k) => { k.box(0.04, 1.3, 1.5, '#5f7f9a', -0.66, 0.65, 0.8); }); } }, n % 2 ? ['left', 'right'] : ['right', 'left', 'back']);
  waiting(q, 2, { kind: 'seats', c: '#c98a2a' });
  q.fill([() => W.plant(n), W.cooler, W.filter, () => W.cupboard(STEELS[2])], 3);
  q.lights(11, 1, 'panel');
  q.dress(['loans', 'award', 'rates', 'cal2', 'paint3', 'queue'], 6);
}

/** What an office does for the public. Fees are typical small sums. */
interface Job { en: string; hi: string; price: number; id: string; paper: [string, string] }
const JOBS: Record<string, Job[]> = {
  certificate: [{ en: 'Residence certificate', hi: 'निवास प्रमाण पत्र', price: 30, id: 'receipt-residence', paper: ['Receipt: residence certificate', 'रसीद: निवास प्रमाण पत्र'] }, { en: 'Income certificate', hi: 'आय प्रमाण पत्र', price: 30, id: 'receipt-income', paper: ['Receipt: income certificate', 'रसीद: आय प्रमाण पत्र'] }, { en: 'Land record copy', hi: 'खतियान की नकल', price: 40, id: 'receipt-land', paper: ['Receipt: land record copy', 'रसीद: खतियान की नकल'] }],
  town: [{ en: 'Birth certificate copy', hi: 'जन्म प्रमाण पत्र की नकल', price: 20, id: 'receipt-birth', paper: ['Receipt: birth certificate', 'रसीद: जन्म प्रमाण पत्र'] }, { en: 'New water connection', hi: 'नया पानी कनेक्शन', price: 60, id: 'receipt-water', paper: ['Receipt: water connection', 'रसीद: पानी कनेक्शन'] }, { en: 'Report a broken street light', hi: 'खराब बत्ती की शिकायत', price: 0, id: 'receipt-light', paper: ['Receipt: street light complaint', 'रसीद: बत्ती की शिकायत'] }],
  phone: [{ en: 'Pay a telephone bill', hi: 'टेलीफोन बिल', price: 120, id: 'receipt-phone', paper: ['Telephone bill, paid', 'टेलीफोन बिल, जमा'] }, { en: 'Ask for a broadband line', hi: 'ब्रॉडबैंड का आवेदन', price: 50, id: 'receipt-broadband', paper: ['Receipt: broadband application', 'रसीद: ब्रॉडबैंड आवेदन'] }],
  parcel: [{ en: 'Send a small parcel', hi: 'छोटा पार्सल भेजिए', price: 70, id: 'receipt-parcel', paper: ['Parcel receipt', 'पार्सल की रसीद'] }, { en: 'Send documents', hi: 'कागज़ात भेजिए', price: 45, id: 'receipt-documents', paper: ['Document receipt', 'कागज़ात की रसीद'] }],
  cover: [{ en: 'Ask about a savings plan', hi: 'बचत योजना की जानकारी', price: 0, id: 'leaflet-savings', paper: ['Savings plan leaflet', 'बचत योजना का पर्चा'] }, { en: 'Accident cover for a year', hi: 'एक साल का दुर्घटना बीमा', price: 20, id: 'receipt-cover', paper: ['Accident cover slip', 'दुर्घटना बीमा की पर्ची'] }],
  farm: [{ en: 'Soil test card', hi: 'मिट्टी जाँच कार्ड', price: 10, id: 'card-soil', paper: ['Soil test card', 'मिट्टी जाँच कार्ड'] }, { en: 'Leaflet on winter vegetables', hi: 'जाड़े की सब्ज़ी का पर्चा', price: 0, id: 'leaflet-vegetables', paper: ['Winter vegetable leaflet', 'जाड़े की सब्ज़ी का पर्चा'] }],
  rail: [{ en: 'Waiting-list enquiry slip', hi: 'आरक्षण पूछताछ पर्ची', price: 0, id: 'slip-rail', paper: ['Reservation enquiry slip', 'आरक्षण पूछताछ पर्ची'] }],
  sale: [{ en: 'Price list', hi: 'मूल्य सूची', price: 0, id: 'leaflet-prices', paper: ['Price list', 'मूल्य सूची'] }, { en: 'Book a service visit', hi: 'सर्विस बुक कीजिए', price: 50, id: 'receipt-service', paper: ['Service booking', 'सर्विस की पर्ची'] }],
};
export function addPapers(play: Play): void {
  for (const j of Object.values(JOBS).flat()) play.goods.set(j.id, { en: j.paper[0], hi: j.paper[1], kind: 'paper', color: '#f4efdf' });
}
/** The form is written, stamped by the clerk, and the receipt goes into the bag. */
async function apply(q: Space, jobs: Job[], spot: [number, number], who: Actor): Promise<void> {
  const { play } = q;
  const i = await play.menu('What do you need?', 'क्या काम है?', jobs);
  if (i < 0) return;
  const job = jobs[i];
  if (play.money < job.price) { play.pay(job.price); return; }
  const me = player(q);
  await q.scene([who], async (s) => {
    await q.walk(s, 'me', ...spot);
    await s.face('me', who.x, who.z);
    const form = q.prop(SLIP());
    me.hold(form, 'left');
    await pen(q, s, me, 1.7);
    me.hold(null, 'left');
    await q.pass(s, me, who.h, form);
    if (job.price && !play.pay(job.price)) return;
    await pen(q, s, who.h, 1);
    await stampIt(q, s, who.h, 2);
    who.h.hold(null);
    await q.pass(s, who.h, me, q.prop(SLIP('#dfe9d6')));
    play.give(job.id);
    play.say(`${job.paper[0]}, stamped and in your bag`, `${job.paper[1]} मिल गई`);
    await s.wait(0.4);
  });
}
const atDesk = (q: Space, jobs: Job[], t: { spot: [number, number] } | null | undefined, who: Actor | null | undefined): boolean => {
  if (!t || !who) return false;
  q.use(t.spot, 'File an application', 'आवेदन कीजिए', () => apply(q, jobs, t.spot, who));
  return true;
};
const pillar = (q: Space, x: number, z: number, c: string, r = 0.2): void => { q.try({ w: r * 2 + 0.1, d: r * 2 + 0.1, draw: (t) => { t.paint((k) => { const y = r + 0.05; k.cyl(r, r, q.h, c, 0, q.h / 2, y, 14).box(r * 2.4, 0.16, r * 2.4, '#d8d2c4', 0, 0.08, y).box(r * 2.4, 0.12, r * 2.4, '#d8d2c4', 0, q.h - 0.06, y); }); } }, x, z - r); };
const planter = (n: number): Piece => ({ w: 1.5, d: 0.42, draw: (t) => { t.paint((k) => { k.box(1.46, 0.4, 0.36, '#a8a095', 0, 0.2, 0.2).box(1.36, 0.04, 0.28, '#4a3a2a', 0, 0.4, 0.2); for (let i = 0; i < 12; i++) k.box(0.05, 0.4 + (i % 3) * 0.14, 0.012, i % 2 ? '#4a7a3a' : '#6d9a4a', -0.62 + i * 0.112, 0.56, 0.2, [0, 0, 0]); }); void n; } });

export function officeRoom(q: Space, n: number): void {
  const name = `${q.f.plan.place?.name ?? ''} ${q.f.plan.place?.nameHi ?? ''}`;
  const is = (r: RegExp): boolean => r.test(name);
  if (is(/collectorate|समाहरणालय/i)) return is(/new|^\s*समा/i) ? lobby(q) : filesOffice(q, 1, JOBS.certificate);
  if (is(/circuit house|परिसदन/i)) return lounge(q);
  if (is(/bsnl|exchange|olt point/i)) return exchange(q, JOBS.phone);
  if (is(/courier|cargo|delhivery/i)) return parcels(q, n);
  if (is(/parishad|परिषद|block|panchayat|district|vikas|town/i)) return (n % 2 ? filesOffice : modern)(q, n, is(/parishad|परिषद|town/i) ? JOBS.town : JOBS.certificate);
  if (is(/krishi|farm/i)) return field(q, n, JOBS.farm);
  if (is(/railway reservation/i)) return modern(q, n, JOBS.rail);
  if (is(/insurance|life|finance|financial|securities|angel|finserv|loan|gst|motilal|credit/i)) return agency(q, n, JOBS.cover);
  if (is(/pragya|service cent|common service|computer|cyber|photo state|info tech|digital|canvas/i)) return screens(q, n, JOBS.certificate);
  if (is(/tyre|tractor|automobile|auto|castrol|paint|epson|sleepwell|jewell|hardware|electric|engineer|fabrication|store|balloon|flower|mobile|wear|aluminium|gas|samsung|market|superstore|acc\b|entetprises|enterprises/i)) return showroom(q, n, name);
  [field, filesOffice, modern, agency][n % 4](q, n, JOBS.certificate);
}
/** Old government hall: rows of desks behind paper. */
function filesOffice(q: Space, n: number, jobs: Job[]): void {
  walls(q, 8 + n, n % 2 ? 'red' : 'cement');
  q.window('left'); q.window('right'); if (q.w > 6) q.window('back');
  const first = office(q, { w: 1.6, c: WOODS[0], seat: 'wood', seatC: WOODS[0], guest: 'wood', n, look: { woman: false, over: 'vest', face: 'glasses' }, sign: 'apply', acts: BUSY }, ['back', 'left', 'right'], 'mid');
  let used = atDesk(q, jobs, first?.t, first?.who);
  const more = Math.min(4, Math.floor(q.area / 17));
  for (let i = 0; i < more; i++) { const s = office(q, { w: 1.45, c: WOODS[(i + 1) % 5], seat: 'wood', seatC: WOODS[2], guest: null, n: i * 2 + 1, look: i > 2 ? null : { woman: i % 2 === 1, over: i % 2 ? 'shawl' : 'sweater' }, sign: ['estab', 'accounts', 'revenue', 'records'][i], acts: i % 2 ? READ : BUSY }, i % 2 ? ['right', 'left', 'back'] : ['left', 'right', 'back'], 'any'); if (!used) used = atDesk(q, jobs, s?.t, s?.who); }
  waiting(q, 2, { w: 1.9, sides: ['left', 'right'] });
  q.fill([() => W.shelf('bundles', n, 1.5, 2, WOODS[0]), () => W.cupboard(STEELS[1]), () => W.shelf('bundles', n + 1, 1.3, 2, WOODS[2]), () => W.cupboard(STEELS[4]), W.matka, () => W.shelf('files', n, 1.2, 1.7, STEELS[2]), () => W.trunk('#3f5a4a')], 6, ['back', 'left', 'right']);
  helper(q, { woman: false, wear: 'dhoti', over: 'shawl' }, 'carry');
  q.lights(10, 2);
  q.place(pinned(['notice3', 'notice2', 'notice4', 'notice1']), ['left', 'right', 'back']);
  q.dress(['map', 'cal3', 'nosmoke', 'notice5', 'clean', 'water'], 6);
}
/** Newer service hall with a long counter, seats in rows and a token display. */
function modern(q: Space, n: number, jobs: Job[]): void {
  walls(q, n % 2 ? 6 : 2, 'tiles');
  const rail = jobs === JOBS.rail;
  const got = service(q, { w: Math.min(5.4, q.w - 0.2), c: '#d8d2c4', top: rail ? '#17488c' : '#3f6b5f', style: rail ? 'glass' : 'panel', staff: 3, look: NEAT, signs: rail ? ['reserve', 'enquiry', 'bill'] : ['apply', 'enquiry', 'bill', 'records'], sides: q.d > q.w * 1.7 ? ['right', 'back'] : ['back', 'right'], pc: true, load: 'files', seed: n });
  const who = got?.staff[0];
  atDesk(q, jobs, got?.t, who);
  if (q.d > 6.5 && q.w > 5) q.rows({ w: 1.72, d: 0.62, draw: (t) => { t.put(row(3, '#3f7a8a'), 0, 0.04); if (q.cast.length < 7 && q.r() < 0.5) t.who({ x: (q.r() - 0.5) * 1.1, z: 0.3, turn: PI, pose: 'sit', seat: 0.45, acts: WAIT }); } }, [-q.w / 2 + 0.9, -q.d * 0.62, q.w / 2 - 0.9, -1.7], 0.9, 0.75, PI, 6);
  else waiting(q, 2, { kind: 'seats', c: '#3f7a8a' });
  q.place(pinned(rail ? ['rail', 'notice4', 'notice1'] : ['notice1', 'notice4', 'notice5']), ['left', 'right']);
  if (q.w > 5) q.place({ w: 0.6, d: 0.6, draw: (t) => { t.paint((k) => { k.box(0.4, 1.1, 0.3, '#c9ccd0', 0, 0.55, 0.3); }).print('token07', 0, 0.9, 0.46, 0.3); } }, ['front', 'left'], 'ends');
  q.fill([() => W.plant(n), () => W.plant(n + 1), W.cooler, W.filter, W.bin, () => W.cupboard(STEELS[2])], 5);
  q.lights(11, 0, 'panel');
  q.hang('token63', 0.8, 2.4, ['back', 'left', 'right']);
  q.dress(['queue', 'map', 'cal1', 'clean', 'silence'], 5);
}
/** A lobby with columns, a round enquiry desk and stairs. */
function lobby(q: Space): void {
  walls(q, 10, 'marble');
  q.f.look({ wall: '#efe6d2', dado: '#b98a6a', trim: '#5b3a22' });
  const { w, d, h } = q;
  const desk0: Piece = { w: 3.2, d: 2, solids: [[-1.55, 0.1, 1.55, 1.9]], spot: [0, 2.4], draw: (t) => {
    t.paint((k) => { for (let i = 0; i <= 8; i++) { const a = (i / 8) * PI; k.box(0.66, 1.04, 0.12, i % 2 ? '#8a5a3a' : '#a06a45', 0, 0, 0, [0, PI / 2 - a, 0], [Math.cos(a) * 1.42, 0.52, 0.3 + Math.sin(a) * 1.4]).box(0.7, 0.05, 0.42, '#efe6d2', 0, 0, 0, [0, PI / 2 - a, 0], [Math.cos(a) * 1.36, 1.06, 0.3 + Math.sin(a) * 1.34]); } });
    t.print('enquiry', 0, 0.72, 1.775, 0.8);
    t.put(monitor(1), -0.6, 1, PI, 0.3);
    who = t.who({ x: 0.2, z: 0.75, turn: PI, look: { ...NEAT, woman: true, wear: 'saree' }, acts: BUSY });
  } };
  let who: Actor | null = null;
  const t = q.try(desk0, 0, -d * 0.62 - 0.4) ?? q.place(desk0, ['back'], 'mid');
  atDesk(q, JOBS.certificate, t, who);
  if (w > 7) for (const x of [-w / 2 + 1.7, w / 2 - 1.7]) for (const z of [-d * 0.3, -d * 0.72]) pillar(q, x, z, '#e6d8bc', 0.24);
  q.place({ w: 2.6, d: 1.9, tall: h, draw: (s) => { s.paint((k) => { for (let i = 0; i < 9; i++) k.box(1.9, 0.17 * (i + 1), 0.21, i % 2 ? '#e0dacb' : '#d3ccba', -0.2, (0.17 * (i + 1)) / 2, 1.8 - i * 0.21); for (let i = 0; i < 6; i++) k.cyl(0.015, 0.015, 0.9, '#c9ccd0', 0.8, 0.6 + i * 0.27, 1.75 - i * 0.33, 6); k.box(0.05, 0.05, 2.3, '#c9ccd0', 0, 0, 0, [0.72, 0, 0], [0.8, 1.75, 0.95]); }).print('lift', 0.95, 2.1, 0.02, 0.6); } }, ['back'], 'ends');
  q.place({ w: 1.7, d: 0.08, solids: [], tall: [0.9, 2.5], draw: (s) => { s.paint((k) => { k.box(1.6, 1.5, 0.05, '#3a2a1c', 0, 1.7, 0.035); }); ['commissioner', 'revenue', 'estab', 'accounts', 'records', 'apply'].forEach((x, i) => s.print(x, i % 2 ? 0.38 : -0.38, 2.2 - Math.floor(i / 2) * 0.42, 0.065, 0.7)); } }, ['left', 'right', 'back']);
  waiting(q, 2, { w: 2.2 });
  waiting(q, 1, { kind: 'seats', c: '#7a4a2c' });
  person(q, w / 2 - 1, -2.2, PI * 0.6, GUARD, [[null, 7]]);
  person(q, -w / 4, -d * 0.4, 0.4, {}, WAIT);
  helper(q, { woman: false, over: 'sweater' }, 'carry');
  q.fill([() => planter(1), () => W.plant(2), () => planter(2), W.filter, () => W.plant(4), () => W.sofa(1.9, '#5b3a22'), () => W.plant(1), () => W.bench(2, WOODS[2], true)], 7);
  q.place(mat('rug', 2.6, 1.77), ['front'], 'mid');
  q.lights(14, 2, 'panel');
  q.dress(['map', 'paint1', 'paint2', 'award', 'clean', 'rail'], 6);
}
/** Guest lounge: sofas, carpet and a visitor book. */
function lounge(q: Space): void {
  walls(q, 4, 'carpet', '#c9b8a8');
  q.window('left', undefined, 1.4, 1.4); q.window('right', undefined, 1.4, 1.4); q.window('back', undefined, 1.4, 1.4);
  const got = service(q, { w: 2, c: WOODS[2], top: WOODS[3], style: 'panel', staff: 1, look: { woman: false, wear: 'uniform', top: '#efe9da', low: '#efe9da', over: 'none', head: 'bare' }, signs: ['reception'], sides: ['right', 'left', 'back'], prefer: 'ends' });
  const who = got?.staff[0];
  if (got && who) q.use(got.t.spot, 'Sign the visitor book', 'आगंतुक पुस्तिका', () => q.scene([who], async (s) => {
    await q.walk(s, 'me', ...got.t.spot);
    await s.face('me', who.x, who.z);
    await pen(q, s, player(q), 1.8);
    who.h.act('pray', 1);
    await s.wait(0.8);
    const cup = q.prop(CUP('#f4f1ea'));
    await q.pass(s, who.h, player(q), cup);
    player(q).act('drink', 1.9);
    await s.wait(1.8);
    q.play.feed(6);
    q.play.say('Welcome to the Circuit House. Have some tea.', 'परिसदन में स्वागत है। चाय लीजिए।');
  }));
  const suite = (c: string, rug: string): Piece => ({ w: 3, d: 2.5, solids: [[-1.05, 0, 1.05, 0.8], [-0.55, 1.2, 0.55, 1.7]], draw: (t) => { t.put(sofa(2.1, c)).print(rug, 0, 0.014, 1.5, 2.8, 0, true).put(table(1.05, 0.5, WOODS[2], 0.42), 0, 1.2).print('news', 0.2, 0.447, 1.45, 0.24, 0.4, true).put(lamp(), -0.35, 1.42, 0, 0.44); if (q.cast.length < 4) t.who({ x: 0.5, z: 0.42, turn: PI, pose: 'sit', seat: 0.5, look: { over: 'shawl' }, acts: [['write', 0.1], [null, 6], ['drink', 2.2]] }); } });
  for (let i = 0; i < 3; i++) q.place(suite(['#7a2f3a', '#3f5f4a', '#8a6a3a'][i], ['rug', 'dari1', 'rug'][i]), ['back', 'left', 'right'], 'any');
  q.fill([() => W.plant(1), () => W.plant(3), () => W.cupboard(WOODS[2], true), () => W.sofa(1.5, '#7a2f3a'), () => W.plant(2)], 4);
  q.lights(10, 2, 'bulb');
  q.dress(['paint1', 'paint2', 'paint3', 'cal2', 'map'], 5);
}
/** Racks of switching equipment with blinking lamps and a bill counter. */
function exchange(q: Space, jobs: Job[]): void {
  walls(q, 7, 'cement');
  const got = service(q, { w: Math.min(3, q.w - 0.3), c: '#5b6470', top: '#d8d2c4', style: 'glass', staff: 2, look: NEAT, signs: ['tel', 'enquiry'], sides: q.w > 4.5 ? ['right', 'back'] : ['back', 'right'], pc: true });
  atDesk(q, jobs, got?.t, got?.staff[0]);
  const lampsOn: [number, number, number][] = [];
  const rack = (n: number): Piece => ({ w: 0.72, d: 0.6, tall: 2.1, draw: (t) => { t.paint((k) => { k.box(0.68, 2.05, 0.5, n % 2 ? '#3f4a55' : '#56606a', 0, 1.03, 0.27); for (let y = 0; y < 8; y++) { k.box(0.6, 0.17, 0.03, '#23282e', 0, 0.3 + y * 0.22, 0.53); for (let i = 0; i < 6; i++) k.box(0.05, 0.05, 0.03, '#8a9299', -0.24 + i * 0.09, 0.27 + y * 0.22, 0.55); } k.tube([[-0.2, 2.05, 0.3], [-0.1, 2.3, 0.25], [0.2, q.h - 0.05, 0.1]], 0.02, '#c98a2a').tube([[0.2, 2.05, 0.3], [0.24, 2.3, 0.2], [0.3, q.h - 0.05, 0.08]], 0.016, '#2f5f8f'); }); for (let y = 0; y < 8; y++) { const [x, z] = t.at(0.24, 0.57); lampsOn.push([x, 0.34 + y * 0.22, z]); } } });
  for (let i = 0; i < Math.min(9, Math.floor(q.area / 5)); i++) q.place(rack(i), i % 2 ? ['left', 'back'] : ['back', 'left', 'right'], 'ends');
  const [on, off] = [new Kit(), new Kit()];
  lampsOn.forEach(([x, y, z], i) => (i % 3 ? on : off).ball(0.014, i % 5 ? '#58e08a' : '#ffb03a', x, y, z, undefined, 4));
  if (on.size && off.size) { const [a, b] = [q.f.add(on.mesh(q.shine)), q.f.add(off.mesh(q.shine))]; let t = 0; q.f.tick((dt) => { t += dt; a.visible = t % 1.3 < 1; b.visible = t % 0.7 < 0.35; }); }
  if (q.area > 40) office(q, { c: STEELS[2], steel: true, pc: true, look: { woman: false, face: 'glasses' }, guest: null, n: 1 }, ['left', 'right', 'back']);
  person(q, 0, -q.d * 0.6, 1, { woman: false, over: 'jacket', head: 'helmet', accent: '#e0b23c' }, [['reach', 3], [null, 2], ['write', 3]]);
  waiting(q, 1, { w: 1.6 });
  q.fill([W.cooler, () => W.cupboard(STEELS[2]), W.bin], 3);
  q.lights(11, 0);
  q.dress(['nosmoke', 'map', 'notice3', 'cal1'], 4);
}
function parcels(q: Space, n: number): void {
  walls(q, 3, 'cement');
  const got = service(q, { w: Math.min(3.4, q.w - 0.3), c: '#a8342a', top: '#e8e2d2', staff: 2, look: { woman: false, over: 'jacket', accent: '#a8342a', head: 'cap' }, signs: ['parcel', 'enquiry'], sides: ['back', 'right'], load: 'parcels', pc: true, seed: n, tops: (t, w, z) => { t.paint((k) => { k.box(0.36, 0.08, 0.3, '#c9ccd0', w / 2 - 0.35, 1.09, z + 0.3).box(0.32, 0.02, 0.28, '#8a9299', w / 2 - 0.35, 1.14, z + 0.3); }); } });
  atDesk(q, JOBS.parcel, got?.t, got?.staff[0]);
  const heap = (m: number): Piece => ({ w: 1.5, d: 0.95, draw: (t) => { t.paint((k) => { for (let i = 0; i < 9; i++) { const s = 0.32 + ((i * 7 + m) % 5) * 0.05; const [rot, at]: [V3, V3] = [[0, (i % 4) * 0.12 - 0.15, 0], [-0.5 + (i % 3) * 0.48, 0.17 + Math.floor(i / 3) * 0.34, 0.4]]; k.box(s, 0.34, s, ['#c19a63', '#b58a52', '#d9c39a'][(i + m) % 3], 0, 0, 0, rot, at).box(0.05, 0.345, s + 0.01, '#efe6cf', 0, 0, 0, rot, at); } }); } });
  for (let i = 0; i < Math.min(4, Math.floor(q.area / 14)); i++) q.place(heap(i), ['left', 'right', 'back']);
  q.fill([() => W.shelf('parcels', 1, 1.6, 2, STEELS[2]), () => W.sacks(1), () => W.shelf('parcels', 2, 1.4, 2, STEELS[1]), () => W.sacks(2), W.bin], 5);
  helper(q, { woman: false, over: 'vest', accent: '#a8342a' }, 'carry');
  q.lights(11, 1);
  q.dress(['map', 'cal2', 'nosmoke', 'notice5'], 4);
}
function agency(q: Space, n: number, jobs: Job[]): void {
  walls(q, n % 2 ? 9 : 0, n % 2 ? 'wood' : 'carpet', n % 2 ? '#ffffff' : '#7f9fbf');
  const seats: (Seat | null)[] = [];
  const m = Math.max(1, Math.min(4, Math.floor(q.area / 15)));
  for (let i = 0; i < m; i++) seats.push(office(q, { w: 1.4, c: n % 2 ? '#5b3a22' : '#e6e0d0', seat: 'office', seatC: ['#7a2f3a', '#2f4a6b', '#3f5f4a'][i % 3], guest: 'office', pc: true, n: i + n, look: i > 2 ? null : { ...NEAT, neck: i ? 'none' : 'tie', woman: i === 1 }, sign: ['insurance', 'tax', 'enquiry', 'bill'][i] }, [['back', 'left', 'right'], ['right', 'left', 'back'], ['left', 'back', 'right'], ['back', 'right', 'left']][i % 4] as ['back', 'left', 'right'], 'any'));
  const s = seats.find((v) => v?.who);
  atDesk(q, jobs, s?.t, s?.who);
  q.place({ w: 0.7, d: 0.4, draw: (t) => { t.paint((k) => { for (let i = 0; i < 4; i++) k.box(0.6, 0.03, 0.16, '#c9ccd0', 0, 0, 0, [-0.4, 0, 0], [0, 0.5 + i * 0.3, 0.1 + (3 - i) * 0.05]); k.box(0.03, 1.6, 0.03, '#8a9299', -0.3, 0.8, 0.1).box(0.03, 1.6, 0.03, '#8a9299', 0.3, 0.8, 0.1); }); for (let i = 0; i < 4; i++) for (const x of [-0.18, 0.12]) t.print(['form', 'rates', 'notice5', 'notice4'][i], x, 0.62 + i * 0.3, 0.13 + (3 - i) * 0.05, 0.16); } }, ['left', 'right', 'back']);
  waiting(q, 2, { kind: 'seats', c: ['#2f5f8f', '#c98a2a'][n % 2] });
  q.fill([() => W.plant(n), () => W.cupboard(STEELS[3]), W.filter, () => W.sofa(1.5, '#2f4a6b'), () => W.plant(n + 2), () => W.shelf('files', n, 1.2, 1.8, '#e6e0d0')], 4);
  q.lights(10, 1, 'panel');
  q.dress(['award', 'insurance', 'cal1', 'paint3', 'award', 'map'], 6);
}
/** Citizens' service desk with computers, printer and photo corner. */
function screens(q: Space, n: number, jobs: Job[]): void {
  walls(q, 1 + n, 'mosaic');
  const got = service(q, { w: Math.min(2.8, q.w - 0.3), c: ['#2f5f8f', '#8a4a2f', '#3f7d55'][n % 3], top: '#e8e2d2', staff: 2, look: NEAT, signs: ['service', 'bill'], sides: ['back', 'left', 'right'], pc: true, load: 'files', seed: n, tops: (t, w, z) => { t.paint((k) => { k.box(0.44, 0.24, 0.36, '#e6e3da', w / 2 - 0.36, 1.17, z + 0.3).box(0.34, 0.02, 0.12, '#ffffff', w / 2 - 0.36, 1.14, z + 0.5); }); } });
  atDesk(q, jobs, got?.t, got?.staff[0]);
  const booth = (i: number): Piece => ({ w: 0.95, d: 1.12, solids: [[-0.47, 0, 0.47, 0.6], [-0.2, 0.72, 0.2, 1.1]], draw: (t) => { t.put(table(0.9, 0.55, WOODS[(n + i) % 5])).put(monitor(i + n), 0, 0.02).put(chair('plastic', ['#b3362a', '#2f5f8f'][n % 2]), 0, 0.9, PI).paint((k) => { k.box(0.03, 1.3, 0.6, '#c9b48a', 0.47, 0.65, 0.3); }); if (i % 2 && q.cast.length < 6) t.who({ x: 0, z: 0.86, turn: 0, pose: 'sit', seat: 0.45, look: { woman: false, head: 'bare' }, acts: [['count', 5], [null, 2]] }); } });
  for (let i = 0; i < Math.min(5, Math.floor(q.area / 9)); i++) q.place(booth(i), ['left', 'right', 'back'], 'any');
  waiting(q, 1, { w: 1.5 });
  q.fill([() => W.cupboard(STEELS[0]), W.bin, () => W.plant(n), W.cooler], 3);
  q.lights(10, 1);
  q.dress(['studio', 'notice5', 'cal2', 'form', 'map', 'award'], 6);
}
function field(q: Space, n: number, jobs: Job[]): void {
  walls(q, 3 + n * 3, n % 2 ? 'cement' : 'mosaic');
  q.window('back'); q.window('left');
  const a = office(q, { w: 1.5, c: WOODS[n % 5], seat: 'plastic', seatC: '#e8e2d2', guest: 'plastic', n, look: { woman: false, over: 'shawl' }, sign: 'enquiry' }, ['back', 'right', 'left'], 'mid');
  atDesk(q, jobs, a?.t, a?.who);
  if (q.area > 24) office(q, { w: 1.3, c: WOODS[(n + 2) % 5], seat: 'wood', seatC: WOODS[1], guest: null, n: n + 1, look: { woman: true }, acts: READ }, ['left', 'right']);
  if (jobs === JOBS.farm) for (let i = 0; i < 2; i++) q.place({ w: 1.5, d: 0.6, draw: (t) => { t.put(table(1.44, 0.55, WOODS[1])); t.paint((k) => { for (let j = 0; j < 6; j++) k.cyl(0.07, 0.05, 0.12, '#b5653f', -0.58 + j * 0.23, 0.82, 0.28, 8).ball(0.08, ['#4a7a3a', '#6d9a4a', '#8fb04a'][j % 3], -0.58 + j * 0.23, 0.93, 0.28, [1, 1.3, 1], 6); }); } }, ['left', 'right', 'back']);
  waiting(q, 2, { w: 1.8 });
  q.fill([() => W.cupboard(STEELS[n % 5]), () => W.shelf('files', n, 1.2, 1.8, WOODS[(n + 1) % 5]), W.matka, () => W.trunk('#7a3b2c'), () => W.sacks(n), W.bin], 5);
  q.lights(10, 1, n % 2 ? 'tube' : 'bulb');
  q.place(pinned(['notice1', 'boil', 'notice4']), ['left', 'right', 'back']);
  q.dress(['map', 'cal3', 'hands', 'paint1', 'clean'], 5);
}
/** Sales room of a dealer: samples of the goods, brochures and a desk to book at. */
function showroom(q: Space, n: number, name: string): void {
  walls(q, 4 + n, (['tiles', 'marble', 'cement'] as const)[n % 3]);
  const got = service(q, { w: Math.min(2.6, q.w - 0.3), c: ['#7a2f3a', '#2f4a6b', '#3f5f4a', '#a8542f'][n % 4], top: '#efe6d2', style: 'panel', staff: 1, look: { over: 'jacket' }, signs: ['sale', 'bill'], sides: ['back', 'right', 'left'], prefer: 'any', pc: true, seed: n, load: /jewell|mobile|samsung|wear/i.test(name) ? 'cloth' : 'parcels' });
  atDesk(q, JOBS.sale, got?.t, got?.staff[0]);
  const tyres = /tyre|castrol|auto|tractor|engineer/i.test(name);
  const show = (i: number): Piece => /sleepwell/i.test(name) ? { w: 1.5, d: 2, draw: (t) => { t.paint((k) => { k.box(1.4, 0.3, 1.9, '#5b3a22', 0, 0.16, 1).box(1.4, 0.24, 1.9, '#f4f1ea', 0, 0.44, 1).box(0.5, 0.12, 0.34, '#dfe9f2', -0.34, 0.62, 0.3).box(0.5, 0.12, 0.34, '#dfe9f2', 0.34, 0.62, 0.3); }).print(['sheet1', 'sheet2', 'sheet3', 'sheet4'][i % 4], 0, 0.565, 1.2, 1.38, 0, true); } }
    : /paint/i.test(name) ? { w: 1.4, d: 0.7, draw: (t) => { t.paint((k) => { for (let j = 0; j < 10; j++) k.cyl(0.13, 0.13, 0.26, ['#c2352e', '#2f5f8f', '#e0b23c', '#3f7d55', '#e8e2d2'][(j + i) % 5], -0.52 + (j % 5) * 0.26, 0.13 + Math.floor(j / 5) * 0.27, 0.34, 12); }); } }
      : /gas/i.test(name) ? { w: 1.5, d: 0.8, draw: (t) => { t.paint((k) => { for (let j = 0; j < 8; j++) k.cyl(0.15, 0.16, 0.5, '#b3261e', -0.52 + (j % 4) * 0.35, 0.28, 0.2 + Math.floor(j / 4) * 0.36, 12).ball(0.15, '#b3261e', -0.52 + (j % 4) * 0.35, 0.52, 0.2 + Math.floor(j / 4) * 0.36, [1, 0.5, 1]).ring(0.08, 0.012, '#8a1f18', -0.52 + (j % 4) * 0.35, 0.64, 0.2 + Math.floor(j / 4) * 0.36, [PI / 2, 0, 0]); }); } }
        : tyres ? { w: 1.5, d: 0.75, draw: (t) => { t.paint((k) => { for (let j = 0; j < 4; j++) k.ring(0.29, 0.09, '#1b1b1c', -0.52 + j * 0.35, 0.38, 0.36, [0, PI / 2 - 0.25, 0]).cyl(0.17, 0.17, 0.05, '#c9ccd0', 0, 0, 0, 12, [0, PI / 2 - 0.25, PI / 2], [-0.52 + j * 0.35, 0.38, 0.36]); k.box(1.4, 0.06, 0.3, '#5a5e63', 0, 0.03, 0.36); }); } }
          : { w: 1.3, d: 0.6, draw: (t) => { t.paint((k) => { k.box(1.24, 0.8, 0.52, WOODS[(n + i) % 5], 0, 0.4, 0.28).box(1.24, 0.03, 0.52, '#dfeaf0', 0, 0.98, 0.28).box(1.24, 0.14, 0.02, '#dfeaf0', 0, 0.9, 0.53); for (let j = 0; j < 8; j++) k.box(0.1, 0.07, 0.16, ['#d9a92f', '#c2352e', '#2f5f8f', '#23262a'][(j + n) % 4], -0.52 + j * 0.15, 0.85, 0.28); }); } };
  for (let i = 0; i < Math.min(5, Math.floor(q.area / 11)); i++) q.place(show(i), ['left', 'right', 'back'], 'any');
  waiting(q, 1, { kind: 'seats', c: '#8a9299' });
  q.fill([() => W.shelf(tyres ? 'bottles' : 'parcels', n, 1.5, 2, STEELS[2]), () => W.plant(n), () => W.shelf('parcels', n + 2, 1.3, 2, WOODS[1]), W.bin, () => W.cupboard(STEELS[2])], 4);
  if (q.area > 30) person(q, -1, -q.d * 0.55, 0.5);
  q.lights(12, 1, n % 2 ? 'panel' : 'tube');
  q.dress(['cal1', 'notice5', 'award', 'paint3', 'sale'], 5);
}

export function court(q: Space): void {
  walls(q, 4, 'wood');
  q.f.look({ wall: '#efe3c6', dado: '#6d4a34', trim: '#4a2f1c' });
  const { w, d } = q;
  let judge: Actor | null = null;
  const high: Piece = { w: Math.min(4.6, w - 1.6), d: 1.5, tall: 2.6, draw: (t) => {
    const W0 = Math.min(4.4, w - 1.8);
    t.paint((k) => { k.box(W0, 0.36, 1.45, '#5b3a22', 0, 0.18, 0.73).box(W0 - 0.3, 1.0, 0.12, '#7a5233', 0, 0.86, 1.32).box(W0 - 0.2, 0.06, 0.56, '#4a2f1c', 0, 1.38, 1.16); for (let i = 0; i < 6; i++) k.box((W0 - 0.5) / 6 - 0.08, 0.7, 0.02, '#8a6240', -W0 / 2 + 0.25 + ((W0 - 0.5) * (i + 0.5)) / 6, 0.84, 1.39); k.box(1.1, 1.5, 0.08, '#4a2f1c', 0, 1.6, 0.06).box(0.9, 1.1, 0.06, '#7a1f2a', 0, 1.5, 0.12).box(0.6, 0.1, 0.55, '#7a1f2a', 0, 0.82, 0.42).box(0.22, 0.1, 0.12, '#3a2a1c', 0.7, 1.46, 1.1); });
    t.print('court', 0, 0.86, 1.41, 0.8).print('book', 0.1, 1.415, 1.12, 0.36, PI, true).put(lamp(), -0.9, 1.1, 0, 1.41);
    judge = t.who({ x: 0, z: 0.5, turn: PI, y: 0.36, pose: 'sit', seat: 0.5, look: { woman: false, wear: 'coat', top: '#ffffff', low: '#17181a', over: 'jacket', accent: '#17181a', face: 'glasses', head: 'bare', neck: 'none' }, acts: [['write', 4], ['talk', 3], [null, 3]] });
    t.who({ x: W0 / 2 - 0.5, z: 0.6, turn: PI, y: 0.36, look: { woman: false, wear: 'uniform', top: '#efe9da', low: '#efe9da', over: 'none', head: 'gamcha' }, acts: [[null, 9]] });
  } };
  q.place(high, ['back'], 'mid');
  const box: Piece = { w: 1, d: 1, draw: (t) => { t.paint((k) => { k.box(0.94, 0.16, 0.94, '#5b3a22', 0, 0.08, 0.5); for (const [x, z, a] of [[0, 0.95, 0], [-0.45, 0.5, 1], [0.45, 0.5, 1]] as [number, number, number][]) { k.box(a ? 0.05 : 0.94, 0.06, a ? 0.94 : 0.05, '#7a5233', x, 1.1, z); for (let i = 0; i < 6; i++) k.box(0.035, 0.94, 0.035, '#7a5233', a ? x : -0.4 + i * 0.16, 0.62, a ? 0.1 + i * 0.16 : z); } }).print('witness', 0, 0.8, 0.985, 0.5); t.who({ x: 0, z: 0.45, turn: PI, y: 0.16, look: { over: 'shawl' }, acts: [['talk', 4], ['pray', 2], [null, 3]] }); } };
  q.place(box, d > 6 ? ['left', 'right'] : ['back', 'left', 'right'], 'ends');
  const LAW: Partial<Look> = { wear: 'coat', over: 'jacket', accent: '#17181a', top: '#ffffff', low: '#23262a', head: 'bare', neck: 'none' };
  for (const [i, x] of [-w * 0.2, w * 0.2].entries()) q.try({ w: 1.7, d: 1.5, solids: [[-0.8, 0.55, 0.8, 1.2]], draw: (t) => { t.put(table(1.6, 0.6, WOODS[2]), 0, 0.57).put(papers(i), 0, 0.55); t.who({ x: 0, z: 1.38, turn: 0, look: { ...LAW, woman: i === 1 }, acts: i ? [['write', 3], [null, 4]] : [['talk', 4], ['point', 1.4], [null, 3]] }); } }, x, -d + (d > 6 ? 3.6 : 1.7) - 0.0);
  const rows = q.rows({ w: 2, d: 0.75, solids: [[-1, 0.1, 1, 0.5]], spot: [0.7, 0.62], draw: (t) => { t.put(bench(1.96, WOODS[0], true), 0, 0.05); if (q.cast.length < 8) for (let i = 0; i < 2; i++) if (q.r() < 0.7) t.who({ x: -0.6 + i * 0.6, z: 0.32, turn: PI, pose: 'sit', seat: 0.45, acts: WAIT }); } }, [-w / 2 + 0.4, -d * 0.62, w / 2 - 0.4, -1.5], 1, 0.35, PI, 8);
  const seat = rows[0] ?? waiting(q, 1)?.t;
  if (seat) q.use(seat.spot, 'Sit and listen', 'बैठकर सुनिए', () => q.scene([judge], async (s) => {
    const [x, z] = seat.at(0.7, 0.3);
    await q.walk(s, 'me', ...seat.spot);
    await q.sit(s, x, z, seat.turn + PI, 0.45);
    for (const [en, hi] of [['The court is in session. Please keep silence.', 'अदालत की कार्यवाही शुरू होती है। कृपया शांत रहें।'], ['The papers of the land case are complete.', 'ज़मीन के मामले के कागज़ पूरे हैं।'], ['Next date: after two weeks.', 'अगली तारीख दो हफ़्ते बाद।']]) { judge?.h.act('talk', 1.6); q.play.say(en, hi); await s.wait(1.6); }
    judge?.h.act('hammer', 0.8);
    q.play.noise(260, 0.12, 0.35); await s.wait(0.4); q.play.noise(260, 0.12, 0.35); await s.wait(0.4);
    await q.rise(s, seat.spot);
  }));
  q.fill([() => W.cupboard(WOODS[2], true), () => W.shelf('books', 1, 1.6, 2, WOODS[2]), () => W.cupboard(WOODS[0], true), () => W.bench(1.8, WOODS[2], true), W.filter], 5);
  q.window('left'); q.window('right');
  q.lights(13, 2);
  q.dress(['silence', 'cal1', 'notice3'], 4);
}

interface Mail { sent: number; hour: number; to: number; got: boolean }
export let mail: Mail;
export const FRIENDS: [string, string, string, string][] = [
  ['A friend in Ranchi', 'रांची के मित्र', 'Your card has reached Ranchi! It is cold here too. When will you visit?', 'आपका कार्ड रांची पहुँच गया! यहाँ भी ठंड है। कब आइएगा?'],
  ['Sister in Dumka', 'दुमका में दीदी', 'I read your card out to everyone. Next time come by train, it is only 73 km.', 'सबको आपका कार्ड पढ़कर सुनाया। अगली बार रेल से आइए, सिर्फ 73 किमी है।'],
  ['Uncle in Hansdiha', 'हंसडीहा के चाचा', 'The picture of Godda hangs on our wall now. Come and eat with us.', 'गोड्डा की तस्वीर अब हमारी दीवार पर है। खाने पर आइए।'],
];
export function openMail(play: Play): void {
  mail = play.state('mail', (raw) => { const o = obj(raw); return { sent: Math.round(num(o.sent, -1, -1, 1e6)), hour: num(o.hour, 0, 0, 24), to: Math.round(num(o.to, 0, 0, FRIENDS.length - 1)), got: o.got === true }; });
}
export function post(q: Space, n: number): void {
  walls(q, n % 2 ? 0 : 5, n % 2 ? 'cement' : 'red');
  const { play } = q;
  const got = service(q, { w: Math.min(4.4, q.w - 0.2), c: '#a8342a', top: '#e8dcc4', style: 'grille', staff: 2, look: { woman: false, wear: 'uniform', top: '#b09a6a', low: '#a08a5c', over: 'vest', head: 'bare', accent: '#7a2f3a' }, signs: ['stamps', 'parcel', 'deposit'], sides: ['back', 'right'], load: 'parcels', seed: n, tops: (t, w, z) => { t.paint((k) => { k.box(0.34, 0.06, 0.3, '#c9ccd0', -w / 2 + 0.4, 1.08, z + 0.3).cyl(0.13, 0.13, 0.03, '#8a9299', -w / 2 + 0.4, 1.22, z + 0.3, 12).box(0.05, 0.12, 0.05, '#8a9299', -w / 2 + 0.4, 1.15, z + 0.3); }); } });
  let slot: [number, number] = [0, 0];
  const box = q.place({ w: 0.7, d: 0.7, spot: [0, 1.15], draw: (t) => { t.paint((k) => { k.cyl(0.26, 0.26, 1.2, '#b3261e', 0, 0.72, 0.35, 16).cyl(0.3, 0.3, 0.12, '#17120f', 0, 0.06, 0.35, 16).ball(0.28, '#b3261e', 0, 1.32, 0.35, [1, 0.42, 1], 14).cyl(0.29, 0.29, 0.05, '#8c1d18', 0, 1.3, 0.35, 16).box(0.26, 0.035, 0.06, '#17120f', 0, 1.14, 0.6); }).print('letters', 0, 0.86, 0.625, 0.34); slot = t.at(0, 0.6); } }, ['left', 'right', 'front', 'back'], 'any');
  const who = got?.staff[0];
  if (got && who && box) q.use(got.t.spot, 'Buy and send a postcard', 'पोस्टकार्ड भेजिए', async () => {
    if (mail.sent >= 0 && !mail.got) { play.say('Your last card is still on its way. The reply comes to your home.', 'पिछला कार्ड रास्ते में है। जवाब आपके घर आएगा।'); return; }
    const i = await play.menu('A picture postcard of Godda, for whom?', 'गोड्डा का पोस्टकार्ड किसको?', FRIENDS.map(([en, hi]) => ({ en, hi, price: 10 })));
    if (i < 0 || !play.pay(10)) return;
    const me = player(q);
    await q.scene([who], async (s) => {
      const card = q.prop(SLIP('#f6e3b8'));
      await q.walk(s, 'me', ...got.t.spot);
      await s.face('me', who.x, who.z);
      await q.pass(s, who.h, me, card);
      me.hold(card, 'left');
      await pen(q, s, me, 2);
      await stampIt(q, s, who.h, 2);
      await q.walk(s, 'me', ...box.spot);
      await s.face('me', ...slot);
      me.act('give', 0.9);
      await s.wait(0.6);
      me.hold(null, 'left');
      play.noise(500, 0.15, 0.12);
      Object.assign(mail, { sent: play.day, hour: play.hour, to: i, got: false });
      play.say('Posted. A reply should reach your home tomorrow.', 'कार्ड डाक में गया। कल तक घर पर जवाब आएगा।');
      await s.wait(0.5);
    });
  });
  if (q.area > 28) q.place({ w: 1.7, d: 1.5, solids: [[-0.85, 0, 0.85, 1.2]], draw: (t) => { t.put(shelf(1.64, 1.95, WOODS[3], 'cloth', 1)).put(table(1.5, 0.6, WOODS[0]), 0, 0.98).paint((k) => { for (let i = 0; i < 14; i++) k.box(0.16, 0.012, 0.11, ['#f6f2e4', '#e8dcc4', '#dfe9f2'][i % 3], -0.6 + (i % 7) * 0.2, 0.77 + Math.floor(i / 7) * 0.013, 1.2 + (i % 2) * 0.1, [0, 0, 0]); }); t.who({ x: 0.1, z: 0.72, turn: PI, look: { woman: false, over: 'sweater' }, acts: [['count', 5], [null, 1.5], ['reach', 1.4]] }); } }, ['left', 'right', 'back']);
  waiting(q, 2, { w: 1.8 });
  q.fill([() => W.sacks(1), () => W.shelf('parcels', 2, 1.4, 1.9, WOODS[0]), () => W.sacks(2), W.matka, () => W.cupboard(STEELS[4]), () => W.bench(1.6)], 5);
  q.window('left');
  q.lights(10, 1);
  q.place(pinned(['notice1', 'notice5', 'rates']), ['left', 'right', 'back']);
  q.dress(['map', 'cal2', 'rail', 'queue'], 4);
}

export function library(q: Space): void {
  walls(q, 8, 'mosaic');
  const { play, w, d } = q;
  office(q, { w: 1.6, c: WOODS[2], seat: 'wood', seatC: WOODS[2], guest: null, n: 1, look: { woman: true, wear: 'saree', over: 'shawl', face: 'glasses' }, sign: 'library', acts: READ }, ['right', 'left', 'front'], 'ends');
  const stack = (n: number): Piece => W.shelf('books', n, 1.5, 2.1, WOODS[n % 2 ? 2 : 0]);
  q.fill(Array.from({ length: 7 }, (_, i) => () => stack(i)), 6, ['back', 'left', 'right']);
  let seat: { t: { spot: [number, number]; at: (x: number, z: number) => [number, number]; turn: number } } | null = null;
  const big = Math.min(3.2, w - 3.2);
  const desk1 = (len: number): Piece => ({ w: len, d: 2, solids: [[-len / 2, 0.55, len / 2, 1.45]], spot: [len / 2 - 0.45, 1.95], draw: (t) => {
    t.put(table(len, 0.9, WOODS[2]), 0, 0.55).put(lamp(), 0, 1, 0, 0.77);
    for (let i = 0; i < Math.floor(len / 0.8); i++) { const x = -len / 2 + 0.45 + i * 0.8; t.put(chair('wood', WOODS[0]), x, 0.32).put(chair('wood', WOODS[0]), x, 1.68, PI).print(i % 2 ? 'news' : 'book', x, 0.765, 0.8, i % 2 ? 0.28 : 0.3, PI, true); if (i < 2) t.who({ x, z: 0.34, turn: PI, pose: 'sit', seat: 0.46, look: { over: i ? 'shawl' : 'sweater', face: i ? 'clean' : 'glasses' }, acts: [['write', 0.1], [null, 7]] }); }
    t.print('news', len / 2 - 0.45, 0.768, 1.24, 0.3, 0, true);
  } });
  const t = (big > 1.4 && q.try(desk1(Number(big.toFixed(1))), 0, -d / 2 - 1.2)) || q.place(desk1(1.7), ['left', 'right', 'back']);
  if (t) seat = { t };
  if (seat) {
    const { t: at } = seat;
    const len = big > 1.4 ? Number(big.toFixed(1)) : 1.7;
    q.use(at.spot, 'Read the newspaper', 'अख़बार पढ़िए', () => q.scene([], async (s) => {
      await q.walk(s, 'me', ...at.spot);
      await q.sit(s, ...at.at(len / 2 - 0.45, 1.66), at.turn, 0.46);
      const page = q.prop(new Kit().box(0.42, 0.3, 0.004, '#efe9da', 0, 0.16, -0.06).box(0.3, 0.02, 0.005, '#17120f', 0, 0.27, -0.057));
      player(q).hold(page);
      player(q).act('carry', 30);
      play.noise(2600, 0.3, 0.05);
      const close = sheet(play, 'गोड्डा समाचार / Godda News', FACTS, 'news');
      await s.wait(9);
      close();
      await q.rise(s, at.spot);
    }));
  }
  q.place({ w: 1.1, d: 0.5, draw: (r) => { r.paint((k) => { for (let i = 0; i < 4; i++) k.box(1, 0.03, 0.03, '#8a6240', 0, 0.5 + i * 0.32, 0.12 + (3 - i) * 0.07); k.box(0.04, 1.6, 0.04, '#6d4a34', -0.5, 0.8, 0.2).box(0.04, 1.6, 0.04, '#6d4a34', 0.5, 0.8, 0.2); }); for (let i = 0; i < 6; i++) r.print('news', -0.3 + (i % 3) * 0.3, 0.72 + Math.floor(i / 3) * 0.5, 0.32 - Math.floor(i / 3) * 0.08, 0.26); } }, ['left', 'right', 'front']);
  q.fill([W.matka, () => W.plant(2), W.bin], 2);
  q.window('left'); q.window('right');
  person(q, -w / 2 + 1.2, -d + 1.3, 0.2, { over: 'jacket' }, [['reach', 2.4], ['write', 0.1], [null, 4]]);
  q.lights(10, 1, 'bulb');
  q.dress(['silence', 'books', 'map', 'cal1', 'news', 'rail'], 6);
}

/** Puts the player's lost vehicle on the street close to the station gate. */
function bring(q: Space, kind: 'toto' | 'bike'): boolean {
  const { play } = q;
  const { world } = play;
  const [dx, dz] = q.f.world(0, 3);
  const all = play.vehicles;
  const mine = all.filter((v) => v.kind === kind && !v.ai).sort((a, b) => Number(b === lastRide.v) - Number(a === lastRide.v))[0];
  const road = world.nearest(dx, dz, 90, (r) => r.main && r.w >= 3);
  if (!road) return false;
  for (let i = 0; i < 40; i++) {
    const run = (Math.floor(i / 2) * 1.6 + 1) * (i % 2 ? 1 : -1);
    const side = road.road.w / 2 - 0.5;
    const [x, z] = [road.x + road.dx * run + road.dz * side, road.z + road.dz * run - road.dx * side];
    if (world.push(x, z, 1.1).hit || all.some((v) => v !== mine && Math.hypot(v.x - x, v.z - z) < 4.5) || !world.nearest(x, z, 8)) continue;
    const h = Math.atan2(road.dx, -road.dz);
    if (mine) Object.assign(mine, { x, z, h, v: 0 }); else play.addVehicle(kind, x, z, h);
    return true;
  }
  return false;
}
export const lastRide: { v: object | null } = { v: null };

export function police(q: Space, n: number): void {
  walls(q, [3, 7, 9, 0][n % 4], (['cement', 'red', 'mosaic', 'tiles'] as const)[n % 4]);
  const { play } = q;
  const duty = n % 2 ? null : office(q, { w: 1.8, c: WOODS[2], seat: 'wood', seatC: WOODS[2], guest: 'plastic', n: 1, look: KHAKI, sign: 'duty', acts: READ, tops: (t) => { t.paint((k) => { k.box(0.34, 0.2, 0.24, '#2a3a2f', 0.6, 0.89, 1.2).cyl(0.006, 0.006, 0.5, '#17120f', 0.72, 1.2, 1.2, 4).box(0.18, 0.05, 0.12, '#17120f', -0.55, 0.82, 1.25); }); } }, ['back', 'right', 'left'], 'mid');
  const bar = duty ? null : service(q, { w: Math.min(3, q.w - 0.4), c: '#4a5a6b', top: WOODS[3], staff: 2, look: KHAKI, signs: ['duty', 'lost'], sides: ['back', 'left'], load: 'files', seed: n });
  const [t, who] = duty ? [duty.t, duty.who] : [bar?.t, bar?.staff[0] ?? null];
  if (t && who) q.use(t.spot, 'Report a lost vehicle', 'गाड़ी खोने की रिपोर्ट', async () => {
    const i = await play.menu('What is missing?', 'क्या खो गया?', [{ en: 'My toto', hi: 'मेरा टोटो' }, { en: 'My motorcycle', hi: 'मेरी मोटरसाइकिल' }]);
    if (i < 0) return;
    const me = player(q);
    await q.scene([who], async (s) => {
      await q.walk(s, 'me', ...t.spot);
      await s.face('me', who.x, who.z);
      me.act('talk', 1.5);
      await s.wait(1.2);
      await pen(q, s, who.h, 2.2);
      await stampIt(q, s, who.h, 1);
      who.h.act('talk', 1.6);
      play.tone([740, 520], 0.3, 0.04);
      await s.wait(1.2);
      const ok = bring(q, i ? 'bike' : 'toto');
      play.say(ok ? 'Entry made. Your vehicle was found; it stands on the street outside.' : 'Entry made. We will look for it.', ok ? 'रिपोर्ट लिख ली। गाड़ी मिल गई, बाहर सड़क पर खड़ी है।' : 'रिपोर्ट लिख ली। हम ढूँढ रहे हैं।');
      await s.wait(0.5);
    });
  });
  if (q.area > 40) officeAt(q, { w: 1.4, c: STEELS[1], steel: true, seat: 'plastic', seatC: '#e8e2d2', guest: null, pc: true, n: 2, look: { ...KHAKI, woman: true, head: 'bare' } }, -q.w / 2, -q.d * 0.55, PI / 2);
  q.place({ w: 1.3, d: 0.4, tall: 1.9, draw: (r) => { r.paint((k) => { k.box(1.2, 0.08, 0.3, WOODS[0], 0, 0.2, 0.2).box(1.2, 0.06, 0.1, WOODS[0], 0, 1.1, 0.1); for (let i = 0; i < 6; i++) k.cyl(0.018, 0.02, 1.5, '#c9a96a', -0.5 + i * 0.16, 0.95, 0.2, 7); for (let i = 0; i < 3; i++) k.ball(0.14, i % 2 ? '#3f4a2f' : '#8a7350', -0.4 + i * 0.4, 1.76, 0.2, [1, 0.8, 1.1], 10); k.box(1.2, 0.04, 0.34, WOODS[0], 0, 1.62, 0.2); }); } }, ['left', 'right', 'back']);
  person(q, Math.min(q.w / 2 - 0.4, 1.7), -0.5, 0.5, KHAKI, [[null, 8]]);
  waiting(q, 2, { w: 1.9 });
  q.fill([() => W.cupboard(STEELS[1]), () => W.shelf('bundles', n, 1.4, 1.9, WOODS[0]), W.matka, () => W.trunk('#2f4a3a'), () => W.cupboard(STEELS[4]), () => W.trunk('#7a2f2a')], 5);
  q.window(n % 2 ? 'left' : 'right');
  q.lights(10, 1);
  q.place(pinned(['notice1', 'notice3', 'notice2', 'notice4']), ['left', 'right', 'back']);
  q.dress(['map', 'cal3', 'lost', 'clean', 'nosmoke'], 5);
}
