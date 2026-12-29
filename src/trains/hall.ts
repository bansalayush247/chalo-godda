import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { CLIP, Kit, type Look } from '../models';
import type { Play } from '../play';
import type { Fitter } from '../rooms';
import type { Dispatcher } from './dispatch';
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
    k.box(w, 1.02, 0.16, '#a87350', 0, 0.51, zc).box(w, 0.09, 0.62, '#3f3a38', 0, 1.06, zc + 0.02).box(w, 0.12, 0.17, '#d9cfb6', 0, 0.06, zc + 0.02).box(w, Math.max(0.1, h - 2.05), 0.12, '#e6dcc2', 0, (h + 2.05) / 2, zc);
    f.solid(-w / 2, zc - 0.3, w / 2, zc + 0.34);
    const pane = f.add(new THREE.Mesh(new THREE.PlaneGeometry(w, 0.95), glassy()));
    pane.position.set(0, 1.57, zc + 0.02);
    shown.forEach((kind, i) => {
      const x = -w / 2 + 0.05 + bay * (i + 0.5);
      for (const s of [-1, 1]) k.box(0.09, 0.98, 0.1, '#8f959a', x + (s * bay) / 2, 1.56, zc);
      k.box(bay, 0.05, 0.1, '#8f959a', x, 2.03, zc).box(0.56, 0.05, 0.09, '#8f959a', x, 1.36, zc + 0.03).ring(0.11, 0.014, '#8f959a', x, 1.66, zc + 0.04, [0, 0, 0]).box(0.44, 0.012, 0.3, '#c9ccd0', x, 1.113, zc + 0.12);
      const plate = f.add(new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2, bay - 0.2), 0.44), heads()));
      const [u, v] = [(kind % 2) / 2, kind < 2 ? 0.5 : 0];
      const uv = plate.geometry.attributes.uv;
      for (let q = 0; q < uv.count; q++) uv.setXY(q, u + uv.getX(q) * 0.5, v + uv.getY(q) * 0.5);
      plate.position.set(x, Math.min(h - 0.28, 2.42), zc + 0.075);
      k.box(1.2, 0.05, 0.62, '#8a6a48', x, 0.74, zc - 0.5).box(0.05, 0.72, 0.55, '#7a5a3c', x - 0.55, 0.36, zc - 0.5).box(0.05, 0.72, 0.55, '#7a5a3c', x + 0.55, 0.36, zc - 0.5);
      k.box(0.44, 0.32, 0.04, '#23262a', x + 0.42, 1.0, zc - 0.44, [0, 0, 0]).box(0.06, 0.12, 0.06, '#23262a', x + 0.42, 0.81, zc - 0.44).box(0.36, 0.02, 0.14, '#d9d5c8', x + 0.3, 0.77, zc - 0.68).box(0.24, 0.16, 0.26, '#cfccc2', x - 0.38, 0.85, zc - 0.42).box(0.2, 0.012, 0.12, '#f4efdd', x - 0.38, 0.94, zc - 0.3);
      lit.box(0.4, 0.28, 0.01, i % 2 ? '#7fb6d8' : '#a8d4a0', x + 0.42, 1.0, zc - 0.465);
      const seated = f.person({ x, z: zc - 1.02, turn: Math.PI, pose: 'sit', seatY: 0.46, look: [{ woman: false, wear: 'shirt', over: 'sweater', accent: '#4a3f5a', head: 'bare', face: 'glasses' }, { woman: true, wear: 'saree', over: 'sweater', accent: '#7a2f3a', head: 'bare' }, { woman: false, wear: 'shirt', over: 'vest', accent: '#5a5a3a', head: 'bare', neck: 'muffler' }, { woman: false, wear: 'shirt', over: 'jacket', accent: '#2f4a5b', head: 'cap' }][kind] as never, act: kind % 2 ? undefined : 'write' });
      k.box(0.46, 0.06, 0.44, '#2f4a6b', x, 0.43, zc - 1.04).box(0.46, 0.5, 0.06, '#2f4a6b', x, 0.78, zc - 1.28).cyl(0.03, 0.03, 0.4, '#54595c', x, 0.2, zc - 1.04, 8);
      if (kind === 1 || kind === 2) f.use({ x, z: zc + 1, r: Math.min(1.3, bay * 0.6), en: 'Buy a train ticket', hi: 'टिकट लीजिए', run: () => sell(x, seated) });
      if (kind === 3) f.use({ x, z: zc + 1, r: Math.min(1.3, bay * 0.6), en: 'Ask about the trains', hi: 'गाड़ी की जानकारी पूछिए', run: () => ask(x, seated) });
      if (kind === 0) f.use({ x, z: zc + 1, r: Math.min(1.3, bay * 0.6), en: 'Ask for a reserved seat', hi: 'आरक्षण के बारे में पूछिए', run: () => { seated.act('talk', 2); play.say('Reserved seats for today are full. Unreserved tickets are at the next window.', 'आज की सारी सीटें भर गई हैं। अनारक्षित टिकट बगल की खिड़की पर मिलेगा।'); } });
    });
    for (let x = -w / 2 + 0.5; x < w / 2 - 0.4; x += 1.1) k.box(0.9, 1.9, 0.4, x < 0 ? '#7f8d92' : '#8a7f6a', x, 0.95, -deep + 0.22).box(0.02, 1.7, 0.42, '#4d5659', x, 0.95, -deep + 0.22).box(0.05, 0.14, 0.03, '#c9ccd0', x + 0.1, 1, -deep + 0.44);
    f.tube(-w / 4, h - 0.12, -deep + 1.1, 0, 5);
    f.tube(w / 4, h - 0.12, -deep + 1.1, 0, 5);

    const free = -zc - 0.4;
    if (free > 4.6 && w > 6) {
      const x = -w / 2 + 0.05 + bay * (shown.indexOf(1) + 0.5);
      for (const s of [-0.55, 0.55]) {
        for (const z of [zc + 0.8, zc + 2.2]) k.cyl(0.025, 0.03, 0.95, '#c3c7ca', x + s, 0.48, z, 8);
        k.box(0.05, 0.05, 1.45, '#c3c7ca', x + s, 0.95, zc + 1.5).box(0.04, 0.04, 1.45, '#c3c7ca', x + s, 0.55, zc + 1.5);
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
      const rot: [number, number, number] = [0, turn, 0];
      const part = (bw: number, bh: number, bd: number, color: string, a: number, y: number, b: number): void => { k.box(bw, bh, bd, color, a, 0, b, rot, [x, y, z]); };
      for (let i = 0; i < seats; i++) { const a = (i - (seats - 1) / 2) * 0.6; part(0.55, 0.05, 0.46, '#9aa3a8', a, 0.44, 0); part(0.55, 0.46, 0.04, '#9aa3a8', a, 0.74, 0.25); part(0.4, 0.02, 0.3, '#7f888d', a, 0.47, 0); }
      part(seats * 0.6, 0.06, 0.07, '#4d5357', 0, 0.38, 0.02);
      for (const e of [-1, 1]) { part(0.06, 0.4, 0.42, '#4d5357', e * (seats * 0.3 - 0.25), 0.2, 0); part(0.05, 0.05, 0.4, '#4d5357', e * seats * 0.3, 0.64, 0); }
      const [[ax, az], [bx, bz]] = [at(-seats * 0.3, -0.26), at(seats * 0.3, 0.3)];
      f.solid(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz));
      for (const i of taken) {
        const [px, pz] = at((i - (seats - 1) / 2) * 0.6, -0.02);
        const guest = { x: px, z: pz, turn, pose: 'sit', seatY: 0.46, look: looks[who % 5] as Partial<Look>, act: who % 3 === 1 ? 'talk' : undefined } as const;
        f.soon(() => f.person(guest));
        const [gx, gz] = at((i - (seats - 1) / 2) * 0.6 + 0.1, -0.5);
        if (who % 2 === 0) k.box(0.42, 0.34, 0.26, ['#7a3a2a', '#2f4a6b', '#4a5a3a'][who % 3], 0, 0.17, 0, [0, turn + 0.3, 0], [gx, 0, gz]).box(0.2, 0.03, 0.03, '#26262a', 0, 0.37, 0, [0, turn + 0.3, 0], [gx, 0, gz]);
        who++;
      }
    };
    const right = w / 2 - 0.45;
    const rows = Math.min(3, Math.floor((free - 2.4) / 2.1));
    for (let i = 0; i < rows; i++) row(right, -3.2 - i * 2.1, Math.PI / 2, 3, i === 1 ? [1] : [0, 2]);
    if (w > 8.5 && free > 7) for (let i = 0; i < 2; i++) { row(w / 2 - 3.1, -3.4 - i * 2.4, Math.PI, 4, i ? [0, 1] : [2]); }

    if (w > 5 && free > 3) weigh(w / 2 - 0.62, -1.75 - (free > 3.4 ? 0 : 0));
    k.cyl(0.2, 0.17, 0.62, '#2f7d4a', left + 0.35, 0.31, -free + 0.55, 12).cyl(0.2, 0.17, 0.62, '#2d62a8', left + 0.35, 0.31, -free + 1.05, 12);
    if (w > 7) { const x = w / 2 - 0.4; k.box(0.5, 1.15, 0.45, '#c9d2d6', x, 0.58, -free + 0.6).box(0.52, 0.3, 0.47, '#5e8fae', x, 1.3, -free + 0.6).cyl(0.02, 0.02, 0.1, '#c9a24a', 0, 0, 0, 6, [0, 0, Math.PI / 2], [x - 0.3, 0.95, -free + 0.6]); f.solid(x - 0.27, -free + 0.34, x + 0.27, -free + 0.86); }
    const cz = -Math.min(free / 2, 4);
    for (const x of w > 7 ? [-w / 4, w / 4] : [0]) { f.fan(x, cz - 0.6, 1.1, '#6d5138'); f.tube(x, h - 0.1, cz + 0.9, 0, 9); }
    if (h > 2.6) { const c = f.add(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), screens.time.face)); c.position.set(0, h - 0.24, zc + 0.24); k.box(0.76, 0.4, 0.1, '#1b1c1e', 0, h - 0.24, zc + 0.18); }

    /** The old kind of weighing machine: stand on it, pay two rupees, get a printed card. */
    function weigh(x: number, z: number): void {
      k.box(0.62, 0.14, 0.7, '#4a4d50', x - 0.12, 0.07, z).box(0.55, 0.02, 0.5, '#8d9296', x - 0.2, 0.15, z).box(0.3, 1.75, 0.62, '#c22f27', x + 0.28, 0.9, z).cyl(0.36, 0.36, 0.26, '#f2c81d', 0, 0, 0, 20, [0, 0, Math.PI / 2], [x + 0.26, 1.9, z]).box(0.02, 0.2, 0.34, '#1b1c1e', x + 0.12, 1.25, z);
      for (let i = 0; i < 12; i++) lit.ball(0.024, ['#ffdf6b', '#ff7a5a', '#7fe0a0'][i % 3], x + 0.12, 1.9 + Math.sin(i * 0.5236) * 0.3, z + Math.cos(i * 0.5236) * 0.3);
      lit.box(0.01, 0.12, 0.26, '#ff5a3c', x + 0.105, 1.25, z);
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
