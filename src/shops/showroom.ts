import { scrap } from '../city';
import { aside, brisk, pass, sell, settle } from './deal';
import { MODELS, model, vehicleMesh, type Model } from './models';
import { bottles, calendar, cartons, chair, counter, photos, rack, register, tyre, type Shop } from './parts';
import { light } from './plans';
import { BRIGHT, pick, STEEL, Stock } from './stock';
import type { Wheels } from './wheels';

type Plan = (q: Shop) => void;
/** Stands a vehicle on the floor of the showroom. */
function show(q: Shop, m: Model, x: number, y: number, z: number, turn: number, color?: string): void {
  const v = vehicleMesh(m, color);
  v.position.set(x, y, z);
  v.rotation.y = turn;
  q.f.add(v);
}
/** Advertisements with a picture of a view, a band in the dealer's colour and a line of small print. */
function hoarding(q: Shop, g: Stock, x: number, y: number, W: number, H: number, tone: string, i: number): void {
  g.box(W, H, 0.02, tone, x, y, 0.012).box(W * 0.95, H * 0.76, 0.006, '#f4f4f0', x, y + H * 0.07, 0.024);
  g.model(`view${(i * 3 + q.f.plan.seed) % 8}`, x, y + H * 0.07, 0.028, 0, '', [(W * 0.92) / 0.6, (H * 0.72) / 0.37, 0.5]);
}
/** The desk where papers are signed; gives where the salesman and the buyer sit. */
function desk(q: Shop, x: number, z: number): { man: [number, number]; seat: [number, number] } {
  const { s, f } = q;
  counter(q, s.at(x, z), 1.25, 0.62, 0.74, 'wood', '#3a4a5a');
  s.model('computer', -0.34, 0.74, 0.02, Math.PI - 0.15, '', 0.9).model('pens', 0.52, 0.74, -0.12, 0.4, '', 0.8).model('calendar0', 0.52, 0.95, 0.2, 0.2, '', 0.42, -0.2);
  register(s, 0.18, 0.75, 0.02);
  s.at(0, 0);
  chair(s, x, z + 0.72, 0, '#23262a');
  chair(s, x, z - 0.66, Math.PI, '#5a2a20');
  f.solid(x - 0.63, z - 0.31, x + 0.63, z + 0.31);
  return { man: [x, z - 0.66], seat: [x, z + 0.72] };
}

/** Looking, choosing, signing, paying, the key, and the vehicle outside: how a vehicle is bought. */
function deal(q: Shop, wheels: Wheels, spots: { m: Model; x: number; z: number }[], at: { man: [number, number]; seat: [number, number] }): void {
  const { f } = q;
  const { play } = f;
  const me = play.me.human;
  const man = f.person({ x: at.man[0], z: at.man[1], turn: Math.PI, pose: 'sit', seatY: 0.45, act: 'write', look: { woman: q.r() < 0.35, wear: 'shirt', top: '#e8ecf0', low: '#2b2f3a', over: 'none', neck: 'tie', head: 'bare', accent: '#a8283a' } });
  const goods = [...new Map(spots.map((o) => [o.m.id, o])).values()];
  f.use({
    x: at.seat[0], z: at.seat[1] + 0.45, r: 1.9, en: 'Buy a vehicle', hi: 'गाड़ी देखिए', run: async () => {
      man.act('talk', 1.4);
      play.speak('आइए बैठिए! कौन-सी गाड़ी दिखाऊँ?');
      const i = await play.menu('Please sit. Which one do you like?', 'आइए बैठिए! कौन-सी गाड़ी पसंद है?', goods.map(({ m }) => ({ en: m.en, hi: m.hi, price: m.price, pic: [`v.${m.id}`, () => vehicleMesh(m)] })));
      if (i < 0) return;
      const { m, x, z } = goods[i];
      const how = await play.menu(`${m.en}: how will you pay?`, `${m.hi}: पैसा कैसे देंगे?`, [{ en: `First instalment now, then ₹${m.daily} a day`, hi: `किस्त पर: अभी पहली, फिर ₹${m.daily} रोज़`, price: m.down }, { en: 'All at once', hi: 'पूरा एक साथ', price: m.price }]);
      if (how < 0) return;
      const sum = how ? m.price : m.down;
      if (play.money < sum) return void play.pay(sum);
      await play.act(async (real) => {
        const s = brisk(real, 0.8);
        aside(play, real, -f.plan.ry, at.seat[0] > 0 ? 1 : -1);
        man.act(null);
        man.pose('stand');
        const [sx, sz] = at.seat;
        const side = Math.sign(x - sx) || 1;
        const [gx, gz] = [x - side * (m.kind === 'bike' ? 0.8 : 1.35), Math.min(-0.7, Math.max(z, sz + 0.5))];
        await s.go(man, at.man[0] + side * 0.95, at.man[1], 2.4);
        await s.go(man, at.man[0] + side * 0.95, sz + 0.35, 2.4);
        await s.go(man, gx, gz, 2.4);
        await s.face('me', x, z);
        await s.face(man, x, z);
        man.act('point', 1);
        me.act('talk', 0.8);
        await s.wait(0.9);
        await s.go(man, at.man[0] + side * 0.95, sz + 0.35, 2.6);
        await s.go(man, at.man[0] + side * 0.95, at.man[1], 2.6);
        await s.go(man, at.man[0], at.man[1], 2.4);
        man.object.rotation.y = Math.PI;
        man.pose('sit', 0.45);
        await s.go('me', sx, sz + 0.1, 2);
        await s.go('me', sx, sz, 2);
        await s.face('me', sx, sz - 1);
        me.pose('sit', 0.45);
        const paper = new Stock().box(0.24, 0.006, 0.32, '#f8f5ea', 0, 0, 0).box(0.18, 0.007, 0.02, '#23457f', 0, 0.001, -0.1).box(0.18, 0.007, 0.01, '#8d9296', 0, 0.001, -0.05).box(0.18, 0.007, 0.01, '#8d9296', 0, 0.001, -0.01).box(0.06, 0.008, 0.04, '#c8362c', 0.06, 0.001, 0.11).mesh();
        paper.position.set(sx + 0.05, 0.765, sz - 0.6);
        f.add(paper);
        me.act('write', 1.7);
        man.act('point', 0.7);
        await s.wait(1.6);
        await settle(s, { play }, man, sum);
        const key = new Stock().rod(0.03, 0.012, m.color, 0, 0.09, 0, 10, 1, Math.PI / 2).box(0.012, 0.09, 0.012, '#c9ced1', 0, 0.03, 0).box(0.03, 0.05, 0.02, '#c8362c', 0.02, 0.13, 0).mesh();
        play.tone([1500, 1900], 0.12, 0.03, 'triangle');
        await pass(s, man, me, key, 0.7);
        me.hold(null);
        scrap(key);
        scrap(paper);
        me.pose('stand');
        await s.go('me', sx, sz + 0.4, 1.6);
        man.act('wave', 1.2);
        const [ox, oz] = f.world(f.plan.door, 4);
        wheels.deliver(m, ox, oz, how ? 0 : m.price - m.down);
      });
      man.act('write', Infinity);
      play.say(`Congratulations! Your ${m.en.toLowerCase()} stands outside on the street.`, `बधाई हो! आपकी ${m.hi} बाहर खड़ी है।`);
    },
  });
}

/** Two-wheeler showroom: machines at an angle on low stands, posters, helmets, a delivery corner. */
const bikes = (wheels: Wheels): Plan => (q) => {
  const { f, w, d, h, r, s, m } = q;
  const tone = pick(r, ['#c8202c', '#1f3f8a', '#d9652a', '#23262a', '#1f7a5a']);
  f.look({ wall: '#f2f2ee', dado: '', floor: pick(r, ['marble', 'tiles']), ceiling: '#ffffff' });
  const t = q.back();
  t.box(w - 0.1, 0.4, 0.04, tone, 0, h - 0.35, 0.03).box(w - 0.1, 0.06, 0.05, STEEL, 0, h - 0.58, 0.03);
  const stock = MODELS.filter((o) => o.kind === 'bike');
  const first = Math.floor(r() * stock.length);
  const spots: { m: Model; x: number; z: number }[] = [];
  const dz = -d + (d > 3.6 ? 1.15 : 0.85);
  const dx = -m * (w / 2 - 0.72);
  const place = (x: number, z: number, turn: number, n: number): void => {
    const o = stock[(first + n) % stock.length];
    s.at(x, z, turn).box(1, 0.1, 2.05, n % 2 ? '#dfe3e6' : '#c9ced1', 0, 0.05, 0).box(1.02, 0.04, 2.07, tone, 0, 0.02, 0);
    show(q, o, x, 0.1, z, turn, r() < 0.5 ? o.color : pick(r, ['#c8202c', '#1f3f8a', '#23262a', '#d8dcde', '#2f7a5a']));
    const [a, b] = Math.abs(Math.sin(turn)) > 0.75 ? [1.02, 0.45] : [0.72, 0.95];
    f.solid(x - a, z - b, x + a, z + b);
    spots.push({ m: o, x, z });
  };
  let n = 0;
  const wallN = Math.floor((d - 1.1) / 1.35);
  if (w > 3.4 && w < 5) for (let i = 0; i < Math.floor((d - 1.5) / 1.75); i++) place(m * (w / 2 - 0.68), -1.55 - i * 1.95, m * -0.2, n++);
  else if (w > 3.4) for (let i = 0; i < wallN; i++) place(m * (w / 2 - 1.17), -0.85 - (i + 0.35) * 1.35, m * -1.15, n++);
  if (w > 6.4) for (let i = 0; i < Math.floor((d - 3.4) / 1.35); i++) place(-m * (w / 2 - 1.17), -0.85 - (i + 0.35) * 1.35, m * 1.15, n++);
  if (w > 8.4 && d > 6) place(0, -d * 0.42, 0.4, n++);
  if (!spots.length) { show(q, stock[first], m * (w / 2 - 0.5), 0, -d + 1.2, 0); f.solid(m * (w / 2 - 0.5) - 0.35, -d + 0.2, m * (w / 2 - 0.5) + 0.35, -d + 2.1); spots.push({ m: stock[first], x: m * (w / 2 - 0.5), z: -d + 1.2 }); }
  for (const o of stock) if (!spots.some((p) => p.m === o)) spots.push({ m: o, x: spots[0].x, z: spots[0].z });
  s.at(0, 0);
  for (const e of [-1, 1] as const) for (let i = 0; i < Math.floor(d / 2.2); i++) { const g = q.side(e, -1.3 - i * 2.2); hoarding(q, g, 0, 1.95, 1.3, 0.85, i % 2 ? tone : '#23262a', i + (e > 0 ? 3 : 0)); }
  if (w > 4) { const g = q.back(m * w * 0.12); for (let k = 0; k < 2; k++) { g.box(1.5, 0.02, 0.28, STEEL, 0, 1.15 + k * 0.42, 0.15); for (let i = 0; i < 4; i++) { const [c, x, y] = [pick(r, BRIGHT), (i - 1.5) * 0.37, 1.16 + k * 0.42]; g.afar(() => g.ball(0.13, c, x, y + 0.13, 0.17)).model('helmet', x, y, 0.17, (i - 1.5) * 0.14, c, 1.05); } } }
  if (d > 6 && w > 5) { rack(q, q.back(-m * 0.2), 1.6, 0.05, 1, 0.32, 2, STEEL, (g, x, y, z, cw, ch, rr, i) => (i % 2 ? bottles(g, x, y, z, cw, ch, rr, i) : cartons(g, x, y, z, cw, ch, rr, i)), 0.3); f.solid(-m * 0.2 - 0.8, -d, -m * 0.2 + 0.8, -d + 0.34); }
  s.at(0, 0);
  const at = desk(q, dx, dz);
  for (let i = 0; i < Math.ceil(d / 3); i++) for (const e of w > 5 ? [-1, 1] : [0]) f.tube(e * w * 0.25, h - 0.14, -(i + 0.5) * (d / Math.ceil(d / 3)), 0, 10);
  deal(q, wheels, spots, at);
};

/** Car showroom: one to three cars on a bright floor, or a tractor and a truck at a commercial dealer. */
const cars = (wheels: Wheels): Plan => (q) => {
  const { f, w, d, h, r, s, m } = q;
  const farm = /tractor|sonalika/i.test(f.plan.place?.name ?? '');
  const heavy = farm || /commercial|trucks/i.test(f.plan.place?.name ?? '');
  const used = /first choice|second/i.test(f.plan.place?.name ?? '');
  const tone = heavy ? '#d9a92f' : used ? '#3f7a5a' : pick(r, ['#1f3f8a', '#23262a', '#8a1f2a']);
  f.look(used ? { wall: '#d8dcc8', dado: '#5f7a5a', floor: 'cement' } : { wall: '#f4f4f0', dado: '', floor: heavy ? 'cement' : 'marble', ceiling: '#ffffff' });
  q.back().box(w - 0.1, 0.5, 0.04, tone, 0, h - 0.4, 0.03);
  const list = farm ? ['tractor', 'tractor', 'pickup'] : heavy ? ['pickup', 'used'] : used ? ['used', 'hatch', 'pickup'] : ['hatch', 'suv', 'sedan', 'pickup'];
  const spots: { m: Model; x: number; z: number }[] = [];
  const put = (x: number, z: number, id: string, turn: number, color?: string): void => {
    const o = model(id) as Model;
    show(q, o, x, 0, z, turn, color);
    f.solid(x - 0.92, z - 2, x + 0.92, z + 2);
    spots.push({ m: o, x, z });
  };
  const deep = d - 1.5;
  if (w > 3.7 && d > 4.6) put(m * (w / 2 - 1.12), -0.75 - 2.0, list[0], 0);
  if (w > 7.2 && d > 7.4) put(-m * (w / 2 - 1.12), -0.75 - 2.0, list[1], Math.PI, farm ? '#2f5f9a' : undefined);
  if (deep > 8.4 && w > 5) put(m * (w / 2 - 1.12), -0.75 - 6.3, list[2] ?? list[0], 0);
  if (w > 9 && d > 9.5) put(-m * w * 0.06, -d * 0.56, list[3] ?? list[2] ?? list[0], m * 0.55, farm ? '#2f7a4a' : used ? '#8a1f2a' : '#d8dcde');
  if (heavy && !farm && w > 5 && d > 7.5) { show(q, model('tractor') as Model, m * (w / 2 - 1.25), 0, -d + 1.75, Math.PI); f.solid(m * (w / 2 - 1.25) - 0.95, -d, m * (w / 2 - 1.25) + 0.95, -d + 3.2); }
  s.at(0, 0);
  if (!spots.length) for (let i = 0; i < 3; i++) { const o = model(list[i % list.length]) as Model; const g = m * (w / 2 - 0.3); s.box(0.5, 0.75, 0.5, '#e8e2d2', g, 0.38, -1.7 - i * 0.62 < -d + 0.3 ? -d + 0.3 : -1.7 - i * 0.62); s.at(g, Math.max(-d + 0.3, -1.7 - i * 0.62), Math.PI / 2, 0.76).box(0.17, 0.05, 0.4, o.color, 0, 0.05, 0).box(0.14, 0.05, 0.22, '#23262a', 0, 0.1, 0.02); s.at(0, 0); spots.push({ m: o, x: g, z: Math.max(-d + 0.3, -1.7 - i * 0.62) }); }
  if (w <= 3.7 || d <= 4.6) f.solid(m * (w / 2) - (m > 0 ? 0.55 : 0), -d, m * (w / 2) + (m > 0 ? 0 : 0.55), -1.4);
  for (const id of list) if (!spots.some((o) => o.m.id === id)) spots.push({ m: model(id) as Model, x: spots[0].x, z: spots[0].z });
  for (const e of [-1, 1] as const) for (let i = 0; i < Math.floor(d / 2.6); i++) hoarding(q, q.side(e, -1.5 - i * 2.6), 0, 2, 1.9, 0.95, i % 2 ? tone : '#dfe6ea', i + (e > 0 ? 4 : 0));
  if (heavy || used) for (let k = 0; k < 4; k++) tyre(s.at(0, 0), 0.2 * m, 0.08 + k * 0.15, -d + 0.5, 0.4, true);
  if (heavy || used) f.solid(0.2 * m - 0.4, -d, 0.2 * m + 0.4, -d + 0.9);
  s.at(0, 0);
  if (d > 6 && w > 4.4) { const x = -m * (w / 2 - 0.42); s.afar(() => s.box(0.75, 0.5, 1.7, '#3a4a5a', x, 0.25, -1.9)).fit('sofa', x, 0, -1.9, 1.7, 0.82, 0.76, m * Math.PI / 2); f.solid(x - 0.4, -2.8, x + 0.4, -1); s.afar(() => s.rod(0.2, 0.4, '#b8a88a', x, 0.2, -3.2, 10, 1.2)).fit('plant', x, 0, -3.2, 0, 0.95, 0); }
  const at = desk(q, -m * (w / 2 - 0.75), -d + (d > 3.6 ? 1.2 : 0.85));
  calendar(q.back(-m * (w / 2 - 1.6)), 0, 1.7, 0.02, r);
  for (let i = 0; i < Math.ceil(d / 3); i++) for (const e of w > 5 ? [-1, 1] : [0]) f.tube(e * w * 0.25, h - 0.14, -(i + 0.5) * (d / Math.ceil(d / 3)), 0, 10);
  deal(q, wheels, spots, at);
};

/** The office of a fuel station: oil cans, a till, tea and snacks for drivers. */
const station: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: '#f0ece0', dado: pick(r, ['#d9652a', '#1f3f8a', '#2f7a4a']), floor: 'tiles', ceiling: '#fbfaf6' });
  const bz = -Math.max(1.46, Math.min(d - 0.85, d * 0.5));
  counter(q, s.at(-m * 0.3, bz), w - 0.65, 0.46, 0.98, 'steel', '#3a4a5a');
  f.solid(-w / 2, bz - 0.24, w / 2, bz + 0.24);
  s.at(-m * 0.3, bz).model('computer', m * 0.5, 0.98, 0, Math.PI, '', 0.8).model('glassbox', -m * 0.62, 0.98, 0, 0, '', 0.9).model('sweetbox', -m * 0.62, 1.02, 0, 0, '', 0.9);
  rack(q, q.back(), w - 0.1, 0.4, Math.min(h - 0.3, 2.3), Math.min(0.34, d * 0.12), 4, STEEL, bottles, 0.26, '#d8dcd8');
  s.at(0, 0);
  if (d > 3) { chair(s, m * (w / 2 - 0.35), -0.9, -m * 0.8, '#c8362c'); f.solid(m * (w / 2 - 0.35) - 0.25, -1.15, m * (w / 2 - 0.35) + 0.25, -0.65); }
  photos(q.side(-m as 1 | -1, -1.05), 'poster', 0, 1.68, 0.012, 2, 1, f.plan.seed % 8);
  q.side(m, bz + 0.5).model('extinguisher', 0, 0.55, 0.1);
  light(q, bz, 10);
  const kz = Math.max(bz - 0.5, -d + 0.4);
  const keeper = q.person(-m * 0.2, kz, Math.PI, { woman: r() < 0.3, wear: 'shirt', over: 'vest', head: 'bare' });
  sell(q, { keeper, home: [-m * 0.2, kz, Math.PI], buyer: [-m * 0.2, bz + 0.7], goods: ['engine', 'battery', 'torch', 'chai', 'biscuit', 'namkeen', 'map'], way: 'fetch', hello: ['Oil, tea, or a map?', 'मोबिल, चाय या नक्शा?'], label: ['Fuel station shop', 'पंप की दुकान'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 1), Math.min(kz, -d + 0.6)], desk: [-m * 0.3, 0.99, bz] });
};
export const showrooms = (wheels: Wheels): Record<'bikeshow' | 'carshow' | 'fuel', Plan[]> => ({ bikeshow: [bikes(wheels)], carshow: [cars(wheels)], fuel: [station] });
