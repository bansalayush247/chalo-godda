import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { CLIP, Kit, type Look } from '../models';
import type { Play } from '../play';
import type { Fitter } from '../rooms';
import type { Dispatcher } from './dispatch';
import { measures } from '../street/props';
import { GOALS, paper, type Ride } from './ride';
import type { Screens } from './screens';
import { arrivals, clock, departures, type Service } from './timetable';

const DAYS = ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'];
const cut = (m: THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ ...m, clippingPlanes: CLIP });
let sheet: THREE.Material | null = null;
let strip: THREE.Material | null = null;
let notice: THREE.Material | null = null;

/** The painted timetable: every real train of the station. */
function timetable(): THREE.Material {
  if (sheet) return sheet;
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#f7f2df';
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#7a1c1c';
  g.fillRect(0, 0, 512, 40);
  g.fillStyle = '#fff6da';
  g.textAlign = 'center';
  g.font = `700 25px ${FONT}`;
  g.fillText('समय सारणी, गोड्डा (GODA)  TIME TABLE', 256, 29, 490);
  const half = (x: number, hi: string, rows: Service[], into: boolean): void => {
    g.textAlign = 'left';
    g.fillStyle = into ? '#1f5a35' : '#1f3f7a';
    g.fillRect(x, 44, 252, 24);
    g.fillStyle = '#ffffff';
    g.font = `700 16px ${FONT}`;
    g.fillText(hi, x + 8, 62);
    rows.forEach((s, i) => {
      const y = 72 + i * 29;
      g.fillStyle = i % 2 ? '#efe7cb' : '#f7f2df';
      g.fillRect(x, y, 252, 29);
      g.fillStyle = '#2a211a';
      g.font = `700 14px ${FONT}`;
      g.fillText(s.no, x + 5, y + 14);
      g.fillText(into ? s.from[0] : s.to[0], x + 50, y + 14, 108);
      g.font = `600 10px ${FONT}`;
      g.fillStyle = '#6b5a45';
      g.fillText(s.days.length === 7 ? 'रोज़ / daily' : s.days.length === 6 ? 'रविवार छोड़ / not Sun' : s.days.map((d) => DAYS[d]).join(' '), x + 50, y + 25, 108);
      g.fillStyle = '#a3281c';
      g.font = `700 17px ${FONT}`;
      g.fillText(clock(s.t), x + 164, y + 20);
      g.fillStyle = '#2a211a';
      g.fillText(`PF${s.pf}`, x + 214, y + 20);
    });
  };
  half(3, 'आगमन  ARRIVALS', arrivals, true);
  half(258, 'प्रस्थान  DEPARTURES', departures, false);
  return (sheet = cut({ map: texture(c, false) }));
}
const WINDOWS: [string, string, string][] = [['आरक्षण', 'RESERVATION', '#7a1c1c'], ['अनारक्षित टिकट', 'UNRESERVED 1', '#17488c'], ['अनारक्षित टिकट', 'UNRESERVED 2', '#17488c'], ['पूछताछ', 'ENQUIRY', '#1f6b3f']];
function heads(): THREE.Material {
  if (strip) return strip;
  const [c, g] = canvas(512, 256);
  WINDOWS.forEach(([hi, en, color], i) => {
    const [x, y] = [(i % 2) * 256, Math.floor(i / 2) * 128];
    g.fillStyle = color;
    g.fillRect(x, y, 256, 128);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = `700 46px ${FONT}`;
    g.fillText(hi, x + 128, y + 62, 240);
    g.font = `700 26px ${FONT}`;
    g.fillText(en, x + 128, y + 104, 240);
  });
  return (strip = cut({ map: texture(c, false), emissive: '#ffffff', emissiveMap: texture(c, false), emissiveIntensity: 0.25 }));
}
function rules(): THREE.Material {
  if (notice) return notice;
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#fdf6d8';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#b3261e';
  g.fillRect(0, 0, 256, 52);
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  g.font = `700 27px ${FONT}`;
  g.fillText('सावधान  CAUTION', 128, 36, 240);
  g.fillStyle = '#2a211a';
  ['पटरी पार न करें,', 'पैदल पुल से जाएँ।', 'Use the footbridge.', 'बिना टिकट यात्रा', 'दंडनीय है। ₹250'].forEach((t, i) => { g.font = `700 ${i === 2 ? 20 : 25}px ${FONT}`; g.fillText(t, 128, 88 + i * 37, 240); });
  return (notice = cut({ map: texture(c, false) }));
}

/** The booking hall: counters with clerks behind glass, live boards, benches and a weighing machine. */
export function bookingHall(play: Play, ride: Ride, d: Dispatcher, screens: Screens): Fitter {
  heads();
  timetable();
  return (f) => {
    const { w, d: deep, h } = f.plan;
    const { kit: k, glow: lit } = f;
    f.look({ wall: '#efe6cf', dado: '#8d5a4a', floor: 'marble', ceiling: '#f2eee2', trim: '#6d4a34' });
    const back = deep > 6 ? 2.3 : 1.7;
    const zc = -deep + back;
    const n = Math.max(1, Math.min(4, Math.floor((w - 0.4) / 2.2)));
    const shown = n === 4 ? [0, 1, 2, 3] : n === 3 ? [1, 2, 3] : n === 2 ? [1, 3] : [1];
    const bay = (w - 0.1) / n;
    k.box(w, Math.max(0.1, h - 2.05), 0.12, '#e6dcc2', 0, (h + 2.05) / 2, zc);
    f.solid(-w / 2, zc - 0.3, w / 2, zc + 0.34);
    const pane = f.add(new THREE.Mesh(new THREE.PlaneGeometry(w, 0.95), glassy()));
    pane.position.set(0, 1.57, zc + 0.02);
    shown.forEach((kind, i) => {
      const x = -w / 2 + 0.05 + bay * (i + 0.5);
      f.model('counter', x, 0, zc, 0, '', [bay / 2.2, 1, 1]);
      const plate = f.add(new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2, bay - 0.2), 0.44), heads()));
      const [u, v] = [(kind % 2) / 2, kind < 2 ? 0.5 : 0];
      const uv = plate.geometry.attributes.uv;
      for (let q = 0; q < uv.count; q++) uv.setXY(q, u + uv.getX(q) * 0.5, v + uv.getY(q) * 0.5);
      plate.position.set(x, Math.min(h - 0.28, 2.42), zc + 0.075);
      f.model('desk', x, 0, zc - 0.62, 0, '', [0.68, 0.97, 0.66]);
      const [top, side] = [measures('desk')[1] * 0.97, i % 2 ? -1 : 1];
      f.model('computer', x + side * 0.36, top, zc - 0.56, Math.PI - side * 0.3, '', [0.86, 0.86, 0.86]);
      if (kind !== 3) f.model('printer', x - side * 0.42, top, zc - 0.56, Math.PI, '#d6d3ca', [0.8, 0.7, 0.8]);
      else f.model('ledger', x - side * 0.4, top, zc - 0.55, Math.PI + 0.2);
      f.model('pens', x - side * 0.08, top, zc - 0.42, 0.4, '', [0.8, 0.8, 0.8]);
      const seated = f.person({ x, z: zc - 1.02, turn: Math.PI, pose: 'sit', seatY: 0.46, look: [{ woman: false, wear: 'shirt', over: 'sweater', accent: '#4a3f5a', head: 'bare', face: 'glasses' }, { woman: true, wear: 'saree', over: 'sweater', accent: '#7a2f3a', head: 'bare' }, { woman: false, wear: 'shirt', over: 'vest', accent: '#5a5a3a', head: 'bare', neck: 'muffler' }, { woman: false, wear: 'shirt', over: 'jacket', accent: '#2f4a5b', head: 'cap' }][kind] as never, act: kind % 2 ? undefined : 'write' });
      f.model('chair-office', x, 0, zc - 1.06, 0, '#2f4a6b', [0.92, 0.92, 0.92]);
      if (kind === 1 || kind === 2) f.use({ x, z: zc + 1, r: Math.min(1.3, bay * 0.6), en: 'Buy a train ticket', hi: 'टिकट लीजिए', run: () => sell(x, seated) });
      if (kind === 3) f.use({ x, z: zc + 1, r: Math.min(1.3, bay * 0.6), en: 'Ask about the trains', hi: 'गाड़ी की जानकारी पूछिए', run: () => ask(x, seated) });
      if (kind === 0) f.use({ x, z: zc + 1, r: Math.min(1.3, bay * 0.6), en: 'Ask for a reserved seat', hi: 'आरक्षण के बारे में पूछिए', run: () => { seated.act('talk', 2); play.say('Reserved seats for today are full. Unreserved tickets are at the next window.', 'आज की सारी सीटें भर गई हैं। अनारक्षित टिकट बगल की खिड़की पर मिलेगा।'); } });
    });
    for (let x = -w / 2 + 0.6, i = 0; x < w / 2 - 0.5; x += 1.16, i++) f.model(['almirah', 'cupboard', 'almirah'][i % 3], x, 0, -deep + 0.32, 0, ['#7f8d92', '', '#8a7f6a'][i % 3], [1, 0.97 - (i % 2) * 0.05, 1]);
    f.tube(-w / 4, h - 0.12, -deep + 1.1, 0, 5);
    f.tube(w / 4, h - 0.12, -deep + 1.1, 0, 5);

    const free = -zc - 0.4;
    if (free > 4.6 && w > 6) {
      const x = -w / 2 + 0.05 + bay * (shown.indexOf(1) + 0.5);
      for (const s of [-0.55, 0.55]) {
        for (const z of [zc + 1.15, zc + 1.85]) f.model('handrail', x + s, 0, z, 0, '', [1, 1, 0.72]);
        f.solid(x + s - 0.08, zc + 0.8, x + s + 0.08, zc + 2.2);
      }
    }
    const left = -w / 2 + 0.03;
    const wide = Math.min(2.3, free - 1.7, h - 0.9);
    if (wide > 0.8) {
      const live = f.add(new THREE.Mesh(new THREE.PlaneGeometry(wide, wide), screens.hall.face));
      live.position.set(left + 0.07, 0.75 + wide / 2, -1.55 - wide / 2);
      live.rotation.y = Math.PI / 2;
      k.box(0.08, wide + 0.12, wide + 0.12, '#23262a', left + 0.02, 0.75 + wide / 2, -1.55 - wide / 2);
      const z = -1.75 - wide * 1.5;
      if (-z + wide / 2 < free) {
        const table = f.add(new THREE.Mesh(new THREE.PlaneGeometry(wide, wide), timetable()));
        table.position.set(left + 0.06, 0.75 + wide / 2, z);
        table.rotation.y = Math.PI / 2;
        k.box(0.07, wide + 0.1, wide + 0.1, '#6d4a34', left + 0.02, 0.75 + wide / 2, z);
      }
    }
    if (free > 3.4) {
      const m = f.add(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), rules()));
      m.position.set(w / 2 - 0.05, 1.75, -1.9);
      m.rotation.y = -Math.PI / 2;
      k.box(0.05, 0.98, 0.98, '#6d4a34', w / 2 - 0.02, 1.75, -1.9);
    }
    const looks = [{ woman: true, head: 'pallu', over: 'shawl' }, { woman: false, over: 'shawl', head: 'gamcha' }, { woman: false, over: 'jacket', head: 'monkey' }, { woman: true, wear: 'salwar', over: 'sweater' }, { woman: false, wear: 'dhoti', over: 'shawl', face: 'beard' }] as const;
    let who = 0;
    const row = (x: number, z: number, turn: number, seats: number, taken: number[]): void => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const at = (a: number, b: number): [number, number] => [x + a * c + b * s, z - a * s + b * c];
      f.model('bench-steel', x, 0, z, turn + Math.PI, '', [seats / 3, 1, 1]);
      const [[ax, az], [bx, bz]] = [at(-seats * 0.3, -0.26), at(seats * 0.3, 0.3)];
      f.solid(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
      for (const i of taken) {
        const [px, pz] = at((i - (seats - 1) / 2) * 0.6, -0.02);
        const guest = { x: px, z: pz, turn, pose: 'sit', seatY: 0.46, look: looks[who % 5] as Partial<Look>, act: who % 3 === 1 ? 'talk' : undefined } as const;
        f.soon(() => f.person(guest));
        const [gx, gz] = at((i - (seats - 1) / 2) * 0.6 + 0.1, -0.5);
        if (who % 4 !== 3) f.model(['duffel', 'rucksack', 'suitcase', 'bundle', 'bedroll'][(who * 2 + seats) % 5], gx, 0, gz, turn + 0.3 + who);
        who++;
      }
    };
    const right = w / 2 - 0.45;
    const rows = Math.min(3, Math.floor((free - 2.4) / 2.1));
    for (let i = 0; i < rows; i++) row(right, -3.2 - i * 2.1, Math.PI / 2, 3, i === 1 ? [1] : [0, 2]);
    if (w > 8.5 && free > 7) for (let i = 0; i < 2; i++) { row(w / 2 - 3.1, -3.4 - i * 2.4, Math.PI, 3, i ? [0, 1] : [2]); }

    if (w > 5 && free > 3) weigh(w / 2 - 0.62, -1.75 - (free > 3.4 ? 0 : 0));
    f.model('bins', left + 0.32, 0, -free + 0.8, Math.PI / 2);
    if (w > 7) { const x = w / 2 - 0.4; f.model('dispenser', x, 0, -free + 0.6, -Math.PI / 2, '', [1.15, 1.1, 1.15]); f.solid(x - 0.27, -free + 0.34, x + 0.27, -free + 0.86); }
    const cz = -Math.min(free / 2, 4);
    for (const x of w > 7 ? [-w / 4, w / 4] : [0]) { f.fan(x, cz - 0.6, 1.1, '#6d5138'); f.tube(x, h - 0.1, cz + 0.9, 0, 9); }
    if (h > 2.6) { const c = f.add(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), screens.time.face)); c.position.set(0, h - 0.24, zc + 0.24); k.box(0.76, 0.4, 0.1, '#1b1c1e', 0, h - 0.24, zc + 0.18); }

    /** The old kind of weighing machine: stand on it, pay two rupees, get a printed card. */
    function weigh(x: number, z: number): void {
      f.model('weigh-wheel', x + 0.28, 0, z, -Math.PI / 2);
      for (let i = 0; i < 12; i++) lit.ball(0.02, ['#ffdf6b', '#ff7a5a', '#7fe0a0'][i % 3], x + 0.105, 1.78 + Math.sin(i * 0.5236) * 0.392, z + Math.cos(i * 0.5236) * 0.392);
      lit.box(0.006, 0.05, 0.13, '#ff5a3c', x + 0.092, 0.98, z);
      f.solid(x + 0.05, z - 0.36, x + 0.48, z + 0.36);
      f.use({
        x: x - 0.75, z, r: 1, en: 'Weigh yourself for ₹2', hi: 'वज़न तौलिए, ₹2', run: async () => {
          if (!play.pay(2)) return;
          await play.act(async (s) => {
            await s.go('me', x - 0.28, z);
            await s.face('me', x + 0.5, z);
            play.me.human.act('give', 0.8);
            play.tone([900], 0.06, 0.03);
            for (let i = 0; i < 5; i++) { play.tone([420 + i * 90], 0.09, 0.02); await s.wait(0.35); }
            play.noise(2400, 0.4, 0.05);
            const card = paper('#f2ead0');
            play.me.human.act('reach', 0.9);
            await s.wait(0.7);
            play.me.human.hold(card);
            await s.wait(0.9);
            play.me.human.hold(null);
            card.geometry.dispose();
          });
          const kilos = 61 + (play.day % 4) + (play.energy > 60 ? 1 : 0);
          play.say(`Your weight is ${kilos} kg. The card says: honest work bears fruit.`, `आपका वज़न ${kilos} किलो। कार्ड पर लिखा है: मेहनत का फल मीठा होता है।`);
        },
      });
    }

    async function sell(x: number, clerk: ReturnType<typeof f.person>): Promise<void> {
      const i = await play.menu('Where to? Unreserved, any train.', 'कहाँ का टिकट दूँ? अनारक्षित, किसी भी गाड़ी में', GOALS.map((g) => ({ en: `${g.en}, ${g.km} km`, hi: g.hi, price: g.fare })));
      const g = GOALS[i];
      if (!g || (play.money < g.fare && !play.pay(g.fare))) return;
      const { me } = play;
      let paid = false;
      await play.act(async (s) => {
        await s.go('me', x, zc + 0.72);
        await s.face('me', x, zc - 1);
        me.human.act('talk', 1.1);
        play.speak(`${g.hi}, एक टिकट`);
        await s.wait(1);
        clerk.act('write', 1.6);
        for (let q = 0; q < 5; q++) { play.tone([1900 + q * 40], 0.02, 0.012); await s.wait(0.16); }
        if (!play.pay(g.fare)) return;
        paid = true;
        me.human.act('give', 1);
        const cash = paper('#b9c7a0');
        me.human.hold(cash);
        await s.wait(0.7);
        me.human.hold(null);
        clerk.hold(cash);
        clerk.act('count', 0.9);
        await s.wait(0.7);
        clerk.hold(null);
        cash.geometry.dispose();
        play.noise(3200, 0.7, 0.05);
        clerk.act('reach', 0.7);
        await s.wait(0.8);
        const slip = paper();
        clerk.hold(slip);
        clerk.act('give', 1.1);
        await s.wait(0.6);
        clerk.hold(null);
        me.human.hold(slip);
        me.human.act('give', 0.7);
        await s.wait(0.8);
        me.human.hold(null);
        slip.geometry.dispose();
      });
      if (!paid) return;
      ride.issue(i);
      const go = d.board(ride.now).out.find((l) => l.state !== 'off' && /^(73|53|63)/.test(l.service.no)) ?? d.board(ride.now).out[0];
      play.say(`Ticket to ${g.en}, ₹${g.fare}.${go ? ` Next: ${go.service.no}, ${clock(go.due)}${go.late ? `, ${go.late} min late` : ''}, platform ${go.face + 1}.` : ''}`, `${g.hi} का टिकट, ₹${g.fare}।${go ? ` अगली गाड़ी ${go.service.no}, ${clock(go.due)}${go.late ? `, ${go.late} मिनट देर` : ''}, प्लेटफार्म ${go.face + 1}।` : ''}`);
    }
    async function ask(x: number, clerk: ReturnType<typeof f.person>): Promise<void> {
      await play.act(async (s) => {
        await s.go('me', x, zc + 0.72);
        await s.face('me', x, zc - 1);
        play.me.human.act('talk', 1);
        await s.wait(1);
        clerk.act('talk', 2.2);
        const { into, out } = d.board(ride.now);
        const [a, b] = [into[0], out[0]];
        if (a) play.say(`Coming: ${a.service.no} ${a.service.en}, ${clock(a.due)}, ${a.late ? `${a.late} minutes late` : 'on time'}, platform ${a.face + 1}.`, `आने वाली: ${a.service.no} ${a.service.hi}, ${clock(a.due)}, ${a.late ? `${a.late} मिनट देर से` : 'समय पर'}, प्लेटफार्म ${a.face + 1}।`);
        if (b) play.say(`Leaving: ${b.service.no} ${b.service.en}, ${clock(b.due)}, ${b.late ? `${b.late} minutes late` : 'on time'}, platform ${b.face + 1}.`, `जाने वाली: ${b.service.no} ${b.service.hi}, ${clock(b.due)}, ${b.late ? `${b.late} मिनट देर से` : 'समय पर'}, प्लेटफार्म ${b.face + 1}।`);
        await s.wait(1.8);
      });
    }
  };
}
let glass: THREE.Material | null = null;
const glassy = (): THREE.Material => (glass ??= new THREE.MeshLambertMaterial({ color: '#cfe4ea', transparent: true, opacity: 0.16, clippingPlanes: CLIP, side: THREE.DoubleSide, depthWrite: false }));
