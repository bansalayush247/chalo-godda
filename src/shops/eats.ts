import { sell } from './deal';
import { board } from './more/foodKit';
import { basket, bench, bottles, calendar, chair, counter, digital, jars, packs, photos, pots, rack, register, sack, scales, stool, strings, strip, sweetsTray, switches, table, tins, wallClock, type Fill, type Shop } from './parts';
import { flame, keeperLook, lane, light, plate, split, steam, wall } from './plans';
import { BRIGHT, pick, STEEL, WOOD, type R, type Stock } from './stock';

type Plan = (q: Shop) => void;
const GRAIN = ['#e8dcc0', '#d8a03a', '#7a4a2a', '#c9b48a', '#e6c25a', '#a8452e', '#f3efe2', '#4a5a30'];
const KIRANA = ['rice', 'atta', 'dal', 'oil', 'sugar', 'tea', 'biscuit', 'soap', 'match'];
const HELLO: [string, string] = ['What will you take?', 'आइए, क्या दें आपको?'];

/** Cold drinks in a glass box on the end of a counter. */
function drinks(s: Stock, x: number, y: number, z: number, r: R, turn = 0): void {
  s.model('glassbox', x, y, z, turn, '', 0.92);
  for (let i = 0; i < 8; i++) { const [a, b] = [((i % 4) - 1.5) * 0.115, i < 4 ? 0.07 : -0.06]; s.model(`soda${Math.floor(r() * 3)}`, x + a * Math.cos(turn) + b * Math.sin(turn), y + 0.02, z - a * Math.sin(turn) + b * Math.cos(turn), i); }
}
/** Full sacks behind the keeper, where the wall leaves room for them. */
function bagged(s: Stock, w: number, z: number, keeper: number, r: R): void {
  if (keeper - z < 0.45) return;
  for (const e of [-1, 1]) for (let i = 0; i < Math.floor((w / 2 - 0.55) / 0.5); i++) if (r() > 0.25) s.model(`woven${Math.floor(r() * 3)}`, e * (w / 2 - 0.3 - i * 0.49), 0, z, (r() - 0.5) * 0.2);
}
/** Grocer one: long counter with jars, sacks in front of it, strips of packets overhead. */
const kiranaCounter: Plan = (q) => {
  const { f, w, d, h, r, s } = q;
  f.look({ wall: pick(r, ['#e6d3a0', '#cfe0d2', '#e9c9b8', '#c8dbe6']), dado: pick(r, ['#7fa39a', '#a8584a', '#5f8fa8', '']), floor: 'cement' });
  const b = split(q, 0.46);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 0.92, pick(r, ['wood', 'plank']), pick(r, WOOD));
  wall(q, b);
  rack(q, q.back(), w - 0.08, 0.5, Math.min(h - 0.35, 2.35), b.sd, 5, '#8a6a48', packs, 0.26, '#5d4a36');
  rack(q, q.back(), w - 0.08, 0.02, 0.5, b.sd, 1, '#8a6a48', tins, 0.34);
  s.at(0, b.z);
  const n = Math.floor((w - 1.3) / 0.24);
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.2 + (i / Math.max(1, n)) * (w - 1.1) + (i / n > 0.45 ? 0.75 : 0); if (x < w / 2 - 0.1) jars(s, x, 0.92, -0.06, 0.24, 0.42, r, i); }
  scales(s, 0.05, 0.92, -0.02);
  if (w > 3) { s.model('calculator', 0.42, 0.92, 0.1, Math.PI + 0.2); drinks(s, -q.m * (w / 2 - 0.36), 0.92, 0, r); }
  s.at(0, 0);
  bagged(s, w, -d + b.sd + 0.16, b.kz, r);
  for (const e of [-1, 1]) s.model('polybag', e * 0.62, Math.min(h - 0.2, 2.45), b.front + 0.02, e, '', 1.1);
  for (const e of [-1, 1]) for (let i = 0; i < Math.floor((w / 2 - 0.62) / 0.5); i++) { const x = e * (0.95 + i * 0.5); if (Math.abs(x) + 0.25 < w / 2) { sack(s, x, b.front + 0.26, 0.23, 0.42 + r() * 0.12, pick(r, GRAIN)); f.solid(x - 0.23, b.front, x + 0.23, b.front + 0.48); } }
  strings(q, s, -w / 2 + 0.1, w / 2 - 0.1, Math.min(h - 0.2, 2.45), b.front + 0.02, 0.2, (x, y, i) => { if (Math.abs(x) > 0.5) strip(q, s, b.front + 0.02, 0.4 + (i % 3) * 0.13)(x, y); });
  if (d > 3) { rack(q, q.side(q.m, (b.front - 0.25) / 2 - 0.5), Math.min(1.4, -b.front - 0.5), 0.9, 2.1, 0.2, 3, '#8a6a48', bottles, 0.24); calendar(q.side(q.m === 1 ? -1 : 1, b.front * 0.55), 0, 1.7, 0.02, r); }
  switches(q.side(q.m === 1 ? -1 : 1, b.front - 0.4), 0, 1.6, 0.02);
  light(q, b.front - 0.2);
  const keeper = q.person(0, b.kz, Math.PI, keeperLook(r));
  if (d > 3.6 && w > 3.4) { const x = -q.m * (w / 2 - 0.55); f.person({ x, z: b.front + 0.95, turn: q.m * 0.3, act: 'talk' }); }
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: KIRANA, way: 'weigh', hello: HELLO, label: ['Buy groceries', 'राशन लीजिए'], from: (i) => [((i % 5) / 4 - 0.5) * (w - 0.9), -d + b.sd + 0.28], desk: [0.05, 0.92, b.z] });
};
/** Grocer two: glass case along one wall, sacks and oil tins down the other. */
const kiranaLane: Plan = (q) => {
  const v = lane(q);
  if (!v) return kiranaCounter(q);
  const { f, w, d, h, r, s } = q;
  f.look({ wall: pick(r, ['#bfd6df', '#e6b9a6', '#efe3c2']), dado: pick(r, ['#3f6f8f', '#8a4a3a']), floor: 'tiles' });
  counter(q, q.side(v.e, v.mid).at(v.x, v.mid, v.e < 0 ? Math.PI / 2 : -Math.PI / 2), v.L, v.D, 0.95, 'glass', '#2d6aa8');
  f.solid(v.x - v.D / 2, v.z1, v.x + v.D / 2, v.z0);
  rack(q, q.side(v.e, v.mid), v.L, 0.1, Math.min(h - 0.4, 2.3), 0.28, 6, '#d8d2c0', packs, 0.27);
  rack(q, q.back(-v.e * 0.5), w - 1.4, 0.95, Math.min(h - 0.4, 2.3), 0.3, 4, '#d8d2c0', bottles, 0.28);
  s.at(0, 0);
  const far = -v.e * (w / 2 - 0.3);
  for (let i = 0; i < Math.floor((d - 1.7) / 0.52); i++) { const z = -1.6 - i * 0.52; if (i % 4 === 3) s.afar(() => s.box(0.36, 0.5, 0.36, '#c9a24a', far, 0.25, z)).fit('jerrycan', far, 0, z, 0.38, 0.5, 0.36, i, '#e2c46a'); else sack(s, far, z, 0.24, 0.46 + r() * 0.1, GRAIN[(i + f.plan.seed) % GRAIN.length]); }
  f.solid(-w / 2, -d, w / 2, -d + 0.32);
  f.solid(far - 0.27, -d, far + 0.27, -1.4);
  rack(q, q.side(-v.e as 1 | -1, v.mid), v.L, 1.15, 2.2, 0.24, 3, '#d8d2c0', jars, 0.27);
  s.at(0, 0);
  digital(q, v.x, 0.96, v.mid + 0.5);
  if (v.L > 2) drinks(s, v.x, 0.96, v.z1 + 0.34, r, (-v.e * Math.PI) / 2);
  if (w > 4.4 && d > 4) { const x = -v.e * (w / 2 - 1.15); s.afar(() => s.box(1.05, 0.84, 0.6, '#e2e6e6', x, 0.43, -d + 0.66)).model('freezer', x, 0, -d + 0.68, 0, '#2d6aa8'); f.solid(x - 0.56, -d, x + 0.56, -d + 1); }
  f.fan(0, -d * 0.55);
  light(q);
  const keeper = q.person(v.kx, v.mid, v.e * Math.PI / 2, keeperLook(r));
  sell(q, { keeper, home: [v.kx, v.mid, (v.e * Math.PI) / 2], buyer: [v.bx, v.mid], goods: ['sugar', 'atta', 'dal', 'oil', 'gur', 'sattu', 'namkeen', 'soap', 'agar'], way: 'fetch', hello: HELLO, label: ['Buy groceries', 'राशन लीजिए'], from: (i) => [v.kx, v.z0 - 0.2 - (i / 9) * (v.L - 0.4)], desk: [v.x, 0.96, v.mid] });
};
/** Grocer three: the old kind, where the owner sits on a wooden platform among his sacks. */
const kiranaGaddi: Plan = (q) => {
  const { f, w, d, h, r, s } = q;
  f.look({ wall: pick(r, ['#c39a6f', '#d8c7a0', '#b9c4a0']), dado: '', floor: 'red', ceiling: '#8a6a48' });
  const z0 = -Math.max(1.22, Math.min(1.55, d * 0.5));
  const top = 0.42;
  s.at(0, 0).box(w - 0.04, top - 0.05, -z0 < d ? d + z0 : 0.5, '#6d5138', 0, (top - 0.05) / 2, (z0 - d) / 2).box(w - 0.02, 0.05, d + z0, '#a07c50', 0, top - 0.025, (z0 - d) / 2).box(1, 0.05, Math.min(0.9, d + z0 - 0.4), '#e9e2d2', 0, top + 0.02, z0 - Math.min(0.75, (d + z0) / 2));
  f.solid(-w / 2, -d, w / 2, z0);
  for (const e of [-1, 1]) for (let i = 0; i < Math.floor((w / 2 - 0.65) / 0.44); i++) for (let k = 0; k < Math.floor((d + z0) / 0.46); k++) sack(s, e * (0.85 + i * 0.44), z0 - 0.26 - k * 0.46, 0.21, top + 0.2 + k * 0.13, GRAIN[(i * 3 + k + (e > 0 ? 4 : 0)) % GRAIN.length]);
  rack(q, q.back(), w - 0.06, 1.25, Math.min(h - 0.35, 2.35), 0.26, 3, '#5d3f28', tins, 0.3);
  s.at(0, 0).afar(() => s.box(0.5, 0.26, 0.3, '#5d3f28', 0, top + 0.15, z0 - 0.32)).fit('crate-wood', 0, top + 0.02, z0 - 0.32, 0.54, 0.26, 0.32);
  register(s, 0.08, top + 0.28, z0 - 0.32);
  strings(q, s, -w / 2 + 0.1, w / 2 - 0.1, Math.min(2.4, h - 0.2), z0 + 0.05, 0.24, (x, y, i) => { if (Math.abs(x) > 0.45) (i % 3 ? strip(q, s, z0 + 0.05, 0.4)(x, y) : s.model('coil', x, y, z0 + 0.05, i, '#c9a766', 0.9)); });
  scales(s, -q.m * 0.45, top, z0 - 0.3);
  light(q, z0 - 0.3, 8);
  const kz = Math.max(z0 - 0.78, -d + 0.42);
  const keeper = q.person(0, kz, Math.PI, { woman: false, wear: 'dhoti', over: 'shawl', head: 'bare', face: 'glasses' }, top + 0.03);
  sell(q, { keeper, home: [0, kz, Math.PI], rest: 'floor', buyer: [0, z0 + 0.42], goods: ['rice', 'dal', 'gur', 'sattu', 'chana', 'oil', 'tea', 'match', 'agar'], way: 'weigh', hello: ['Tell me, what do you need?', 'कहिए, क्या तौल दें?'], label: ['Buy groceries', 'राशन लीजिए'], from: (i) => [(i % 2 ? 1 : -1) * Math.min(0.6, w / 2 - 0.35), Math.max(-d + 0.45, z0 - 0.7)], desk: [-q.m * 0.45, top, z0 - 0.3] });
};

const SWEETS = ['jalebi', 'peda', 'rasgulla', 'laddu', 'tilkut', 'barfi', 'dahi', 'samosa', 'chai'];
/** A big iron pan on a brick stove with a fire under it. */
function stove(q: Shop, x: number, z: number, food: string, H = 0.55): void {
  q.s.afar(() => {
    const { s } = q;
    s.box(0.7, H, 0.66, '#a8543a', x, H / 2, z).box(0.72, 0.05, 0.68, '#c9b9a0', x, H, z).box(0.26, 0.24, 0.02, '#1d1410', x, 0.2, z + 0.335).rod(0.3, 0.14, '#2c2c2e', x, H + 0.08, z, 14, 1.25).rod(0.34, 0.02, '#a86a1e', x, H + 0.13, z, 14);
    for (let i = 0; i < 6; i++) s.ball(0.045, food, x + Math.cos(i * 1.05) * 0.2, H + 0.145, z + Math.sin(i * 1.05) * 0.2, 0.5);
    });
  const { s } = q;
  flame(q, x, 0.2, z + 0.36, 1.3);
  s.fit('counter-brick', x, 0, z, 0.74, H + 0.02, 0.68).model('kadhai', x, H + 0.02, z, 0.4, '', 1.72).rod(0.27, 0.012, '#8f5a18', x, H + 0.125, z, 18);
  for (let i = 0; i < 11; i++) s.model(i % 4 === 3 ? 'litti' : 'puri', x + Math.cos(i * 2.4) * 0.07 * Math.sqrt(i), H + (i % 4 === 3 ? 0.15 : 0.12), z + Math.sin(i * 2.4) * 0.07 * Math.sqrt(i), i, food, 1.15);
}
/** Sweet shop one: lit glass case across the room, pan and stove beside it, tables for eating. */
const sweetsCase: Plan = (q) => {
  const { f, w, d, h, r, s } = q;
  f.look({ wall: pick(r, ['#f0dcc0', '#f2c9b0', '#d8e6c8']), dado: pick(r, ['#c8583a', '#d99a3a', '#3f8a6a']), floor: 'tiles' });
  const b = split(q, 0.5);
  const side = q.m;
  const cook = w > 3.4 ? 0.85 : 0;
  counter(q, s.at((-side * cook) / 2, b.z), w - 0.04 - cook, b.D, 1.05, 'glass', pick(r, ['#8a2f26', '#d9d4c7', '#23457f']), sweetsTray);
  f.glow.box(w - 0.3 - cook, 0.02, 0.03, '#fff3d0', (-side * cook) / 2, 1.0, b.front - 0.06);
  if (cook) { s.at(0, 0); stove(q, side * (w / 2 - 0.42), b.z, '#e8821e'); steam(q, [[side * (w / 2 - 0.42), 0.75, b.z]]); }
  wall(q, b);
  rack(q, q.back(), w - 0.08, 1.0, Math.min(h - 0.4, 2.2), b.sd, 3, STEEL, (t, x, y, z, cw, ch, rr, i) => { if (i % 2) for (let k = 0; k < 8; k++) t.model('sweetbox', x + (k % 2 ? 0.075 : -0.075) * 1, y + Math.floor(k / 2) * 0.062, z, Math.PI / 2 + Math.sin(k * 9 + i) * 0.05); else jars(t, x, y, z, cw, ch, rr, i); }, 0.32);
  s.at(0, 0);
  if (d > 3.5) for (const e of [-1, 1]) if (w > 2.9) { table(s, e * (w / 2 - 0.42), -1.0, 0.6, 0.5, '#d8d2c0', 0.72); f.solid(e * (w / 2 - 0.42) - 0.3, -1.25, e * (w / 2 - 0.42) + 0.3, -0.75); if (e === side) { plate(s, e * (w / 2 - 0.42), 0.74, -1.0, '#e8821e'); } }
  digital(q, -side * 0.35, 1.06, b.z);
  s.at(0, 0);
  light(q, b.front);
  wallClock(q, q.back(), 0, h - 0.4, 0.04, '#c9973e');
  const keeper = q.person(0, b.kz, Math.PI, { woman: false, over: 'apron', head: 'bare', top: '#e8e2d2' });
  if (cook && d > 3.2) f.person({ x: side * (w / 2 - 0.45), z: b.kz - 0.1, turn: Math.PI, act: 'stir', look: { woman: false, over: 'vest', head: 'gamcha' } });
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: SWEETS, way: 'lift', hello: ['Fresh and hot. What will you have?', 'गरमा-गरम है! क्या दें?'], label: ['Buy sweets', 'मिठाई लीजिए'], from: (i) => (i === 0 && cook ? [side * Math.max(0.3, w / 2 - 1), b.kz] : [((i % 4) / 3 - 0.5) * (w - 1.2 - cook) - (side * cook) / 2, b.kz]), desk: [-side * 0.35, 1.06, b.z] });
};
/** Sweet shop two: the pan sits at the street door, trays are stacked on steps behind it. */
const sweetsStreet: Plan = (q) => {
  if (q.w < 3 || q.d < 3.3) return sweetsCase(q);
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#efe3c2', '#cfe0cf']), dado: '#a8402c', floor: 'mosaic' });
  const x0 = m * (w / 2 - 0.55);
  stove(q, x0, -1.75, '#e8a02a', 0.5);
  steam(q, [[x0, 0.72, -1.75]]);
  f.solid(x0 - 0.4, -2.15, x0 + 0.4, -1.4);
  const z = -d + 0.75;
  for (let k = 0; k < 4; k++) { s.at(0, z - k * 0.2).box(w - 0.1, 0.06, 0.26, '#d8d2c0', 0, 0.78 + k * 0.24, 0); const n = Math.floor((w - 0.2) / 0.34); for (let i = 0; i < n; i++) sweetsTray(s, ((i + 0.5) / n - 0.5) * (w - 0.2), 0.81 + k * 0.24, 0, 0.33, 0.2, r, i + k * 2); }
  s.at(0, 0).box(w - 0.1, 0.76, 0.3, '#a8402c', 0, 0.38, z);
  f.solid(-w / 2, -d, w / 2, z + 0.16);
  const tz = -d + 1.9;
  if (d > 4.3) { table(s, -m * (w / 2 - 0.5), tz - 0.3, 0.7, 1, '#9fc4c0'); stool(s, -m * (w / 2 - 1.05), tz - 0.3, 0.45); f.solid(-m * (w / 2 - 0.5) - 0.35, tz - 0.8, -m * (w / 2 - 0.5) + 0.35, tz + 0.2); }
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, h - 0.25, -d + 0.5, 0.3, (x, y, i) => { s.afar(() => s.box(0.2, 0.25, 0.1, BRIGHT[i % 6], x, y - 0.2, -d + 0.5)).model('polybag', x, y, -d + 0.5, i); });
  light(q);
  const home: [number, number, number] = [m * (w / 2 - 1.25), -2.15, m * 0.6 + Math.PI];
  const keeper = f.person({ x: home[0], z: home[1], turn: home[2], act: 'stir', look: { woman: false, over: 'apron', head: 'gamcha' } });
  sell(q, { keeper, home, buyer: [-m * 0.35, -1.5], goods: SWEETS, way: 'lift', hello: ['Just out of the pan. How much?', 'अभी-अभी छनी है! कितना दें?'], label: ['Buy sweets', 'मिठाई लीजिए'], from: (i) => (i === 0 ? [x0 - m * 0.72, -1.85] : [((i % 4) / 3 - 0.5) * (w - 1), z + 0.45]), desk: [x0 - m * 0.2, 0.62, -1.75], seat: d > 4.3 ? [-m * (w / 2 - 1.05), tz - 0.3, 0.45, -m * (w / 2 - 0.5), tz - 0.3] : undefined });
};

const CHAI = ['chai', 'adrak', 'samosa', 'pakora', 'bread', 'biscuit', 'toast'];
/** Clay cups in towers, the kettle and glasses of a tea stall. */
function teaKit(q: Shop, x: number, y: number, z: number): void {
  q.s.afar(() => {
    const { s } = q;
    s.rod(0.17, 0.16, '#5f666a', x - 0.3, y + 0.08, z, 10).rod(0.13, 0.14, '#aab0b4', x - 0.3, y + 0.23, z, 12, 1.1).rod(0.012, 0.26, '#23262a', x - 0.09, y + 0.26, z, 6, 1, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) s.rod(0.034, 0.06, '#b5643c', x + 0.1 + i * 0.085, y + 0.035 + k * 0.05, z - 0.08, 7, 1.35);
    for (let i = 0; i < 4; i++) s.rod(0.03, 0.09, i % 2 ? '#a8683a' : '#dfe9ea', x + 0.12 + i * 0.09, y + 0.05, z + 0.1, 7, 1.2);
  });
  const { s } = q;
  flame(q, x - 0.3, y + 0.15, z + 0.12, 0.8);
  s.model('stove', x - 0.3, y, z).model('kettle', x - 0.3, y + 0.155, z, 0.5).model('kulhad-tower', x + 0.12, y, z - 0.1).model('saucepan', x + 0.5, y, z - 0.04, 0.6, '', 0.7);
  for (let i = 0; i < 6; i++) s.model(i % 3 ? 'tumbler' : 'kulhad', x + 0.08 + (i % 3) * 0.085, y, z + 0.08 + Math.floor(i / 3) * 0.085, i);
}
/** Tea shop one: brick stove counter at the door, benches along the walls. */
const chaiBench: Plan = (q) => {
  const { f, w, d, r, s, m } = q;
  f.look({ wall: pick(r, ['#8fb0a0', '#c39a6f', '#b9c9d8', '#d9b48a']), dado: pick(r, ['', '#4f6f5a', '#7a4a3a']), floor: pick(r, ['cement', 'mud']), ceiling: '#a08a6a' });
  const shallow = d < 3.1;
  const [cx, cz] = [m * (w / 2 - Math.min(0.75, w * 0.24)), -Math.min(1.7, d * 0.52)];
  const L = Math.min(1.4, w * 0.45);
  s.at(0, 0).afar(() => s.box(L, 0.8, 0.55, '#a8543a', cx, 0.4, cz).box(L + 0.04, 0.05, 0.6, '#c9b9a0', cx, 0.82, cz)).fit('counter-brick', cx, 0, cz, L + 0.04, 0.845, 0.6);
  f.solid(cx - L / 2, cz - 0.3, cx + L / 2, cz + 0.3);
  teaKit(q, cx, 0.845, cz);
  steam(q, [[cx - 0.3, 1.18, cz]]);
  const gx = -m * (w / 2 - 0.22);
  bench(s, gx, -d / 2 - 0.35, Math.min(d - 1.5, 2.6), Math.PI / 2, '#8f6a42');
  f.solid(gx - 0.18, -d / 2 - 0.35 - Math.min(d - 1.5, 2.6) / 2, gx + 0.18, -d / 2 - 0.35 + Math.min(d - 1.5, 2.6) / 2);
  if (d > 3.7) { bench(s, m * 0.3, -d + 0.3, w - 1.4, 0, '#7a5233'); f.solid(m * 0.3 - (w - 1.4) / 2, -d, m * 0.3 + (w - 1.4) / 2, -d + 0.48); table(s, -m * 0.1, -d + 0.95, Math.min(1.3, w * 0.35), 0.45, '#5f8f8f', 0.62); f.solid(-m * 0.1 - 0.5, -d + 0.75, -m * 0.1 + 0.5, -d + 1.15); s.model('kulhad', 0, 0.64, -d + 0.95).model('tumbler', -m * 0.25, 0.64, -d + 0.88).model('jar-rusk', -m * 0.45, 0.64, -d + 0.95); }
  rack(q, q.side(m, cz - 0.55), Math.min(1.3, d - 1.2), 1.35, 2.05, 0.2, 2, WOOD[1], jars, 0.24);
  calendar(q.back(-m * w * 0.2), 0, 1.75, 0.02, r);
  board(q, 'chai', [['कुल्हड़ चाय', 'Clay-cup tea ₹10'], ['अदरक चाय', 'Ginger tea ₹15'], ['समोसा', 'Samosa ₹10'], ['पकौड़ा', 'Pakora ₹20']], '#23302a', '#f3efe0', 1, m * w * 0.15, 1.8, -d + 0.02);
  s.at(0, 0);
  basket(s, cx + m * 0.05, cz + 0.16, 0.18, '#c98a3a', r, 8, 0.845);
  light(q, -d * 0.45, 7);
  const kz = Math.max(cz - 0.62, -d + 0.35);
  const keeper = f.person({ x: cx, z: kz, turn: Math.PI, act: 'stir', look: { woman: r() < 0.3, over: 'sweater', head: pick(r, ['monkey', 'bare', 'cap']), neck: 'muffler' } });
  if (!shallow) f.person({ x: gx, z: -d / 2 - 0.75, turn: m * -Math.PI / 2, pose: 'sit', seatY: 0.45, act: 'drink' });
  if (d > 3.7) f.person({ x: m * 0.55, z: -d + 0.3, turn: Math.PI, pose: 'sit', seatY: 0.45, act: 'talk' });
  sell(q, { keeper, home: [cx, kz, Math.PI], buyer: [cx - m * Math.min(0.3, w * 0.1), cz + 0.72], goods: CHAI, way: 'pour', hello: ['Tea? Sit down, brother.', 'चाय? बैठिए भैया!'], label: ['Tea and snacks', 'चाय-नाश्ता'], from: () => [cx, kz], desk: [cx - 0.05, 0.85, cz + 0.12], seat: [gx, -d / 2 + (shallow ? -0.35 : 0.1), 0.45, gx + m, -d / 2 + (shallow ? -0.35 : 0.1)] });
};
/** Tea shop two: a steel counter across, stools at high ledges, snack case. */
const chaiCounter: Plan = (q) => {
  const { f, w, d, r, s, m } = q;
  f.look({ wall: pick(r, ['#e8d06a', '#f0dcc8', '#a8c8d8']), dado: pick(r, ['#c8362c', '#2f6b52']), floor: 'tiles' });
  const b = split(q, 0.62);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 0.95, 'steel', '#c8362c');
  wall(q, b);
  s.at(0, 0);
  teaKit(q, -m * w * 0.14, 0.95, b.z);
  steam(q, [[-m * w * 0.14 - 0.3, 1.28, b.z]]);
  const cw = Math.min(0.9, w * 0.3);
  s.at(m * (w * 0.3), b.z).afar(() => s.box(cw, 0.42, 0.34, '#c98a3a', 0, 1.17, 0)).fit('glassbox', 0, 0.95, 0, cw, 0.45, 0.36);
  for (const e of [-1, 1]) s.fit(e > 0 ? 'bread-patties' : 'bread-buns', e * cw * 0.23, 0.975, 0, cw * 0.4, 0, 0).fit(e > 0 ? 'bread-biscuits' : 'bread-patties', e * cw * 0.23, 1.17, 0, cw * 0.4, 0, 0);
  rack(q, q.back(), w - 0.1, 1.1, 2.2, b.sd, 3, '#f4f1ea', (t, x, y, z, cw, ch, rr, i) => (i % 3 ? packs(t, x, y, z, cw, ch, rr, i) : jars(t, x, y, z, cw, ch, rr, i)), 0.27);
  s.at(0, 0);
  if (d > 3.2) for (const e of [-1, 1]) { const x = e * (w / 2 - 0.17); s.box(0.32, 0.04, -b.front - 0.7, '#caa671', x, 1, b.front / 2 - 0.2); for (let i = 0; i < Math.floor((-b.front - 0.7) / 0.6); i++) stool(s, x - e * 0.32, -0.75 - i * 0.6, 0.62, '#c8362c'); f.solid(x - e * 0.16 - 0.16, b.front + 0.1, x + 0.16, -0.5); }
  light(q, b.front + 0.3);
  const keeper = f.person({ x: -m * w * 0.14, z: b.kz, turn: Math.PI, act: 'stir', look: { woman: false, over: 'apron', head: 'cap' } });
  if (d > 3.2 && w > 3) f.person({ x: m * (w / 2 - 0.5), z: -0.85, turn: -m * Math.PI / 2, pose: 'sit', seatY: 0.62, act: 'drink' });
  sell(q, { keeper, home: [-m * w * 0.14, b.kz, Math.PI], buyer: [-m * w * 0.1, b.bz], goods: ['chai', 'adrak', 'coffee', 'samosa', 'patty', 'biscuit', 'namkeen'], way: 'pour', hello: ['One tea?', 'एक चाय बनाएँ?'], label: ['Tea and snacks', 'चाय-नाश्ता'], from: () => [0, b.kz], desk: [-m * w * 0.14 + 0.02, 0.96, b.z + 0.1] });
};

const THALI = ['litti', 'thali', 'machh', 'egg', 'dhuska', 'chai'];
/** Eating house: kitchen at the back or the side, steel tables, food is brought to the seat. */
const dhaba = (style: 'coal' | 'hall' | 'family'): Plan => (q) => {
  const { f, w, d, h, r, s, m } = q;
  const fine = style === 'family';
  f.look(fine ? { wall: pick(r, ['#e8d2b0', '#d8c8dc', '#c8dcd0']), dado: '#8a4a32', floor: 'marble', ceiling: '#f4f1ea' } : style === 'hall' ? { wall: pick(r, ['#9fc0b0', '#e6c98a', '#d8a890']), dado: '#a8402c', floor: 'cement' } : { wall: '#b98f6a', dado: '', floor: 'mud', ceiling: '#7a5a3a' });
  const kz = -d + 0.62;
  const kw = Math.min(w - 0.9, 2.6);
  const kx = m * (w / 2 - kw / 2 - 0.05);
  counter(q, s.at(kx, -d + 1.15), kw, 0.42, 0.92, fine ? 'stone' : style === 'hall' ? 'tile' : 'plank', '#8a5a3a');
  f.solid(kx - kw / 2, -d, kx + kw / 2, -d + 1.37);
  s.at(0, 0);
  if (style === 'coal') { const L = Math.min(1.04, kw * 0.6); s.afar(() => s.box(kw * 0.5, 0.12, 0.34, '#2c2c2e', kx - 0.1, 0.98, -d + 1.15)).fit('sigri', kx - 0.1, 0.92, -d + 1.15, L, 0.13, 0.4); for (let i = 0; i < 18; i++) s.model('litti', kx - 0.1 + ((i % 6) / 5 - 0.5) * L * 0.78, 1.085, -d + 1.05 + Math.floor(i / 6) * 0.1, i); f.glow.box(L * 0.84, 0.01, 0.3, '#c8401a', kx - 0.1, 1.02, -d + 1.15); s.model('wicker', kx + kw / 2 - 0.3, 0.92, -d + 1.15, 0, '', 0.6); }
  else for (let i = 0; i < 4; i++) s.afar(() => s.rod(0.14, 0.2, STEEL, kx - kw / 2 + 0.25 + i * 0.36, 1.03, -d + 1.15, 12)).model(i % 2 ? 'handi' : 'patilas', kx - kw / 2 + 0.25 + i * 0.36, 0.92, -d + 1.15, i, '', i % 2 ? 1.25 : 1.1).rod(i % 2 ? 0.1 : 0, 0.012, ['#d8a03a', '#f3efe2', '#4f7a35', '#b8502f'][i], kx - kw / 2 + 0.25 + i * 0.36, 1.13, -d + 1.15, 12);
  steam(q, [[kx, 1.15, -d + 1.15]]);
  rack(q, q.back(kx), kw, 1.35, 2.15, 0.26, 2, STEEL, (t, x, y, z, cw, ch, rr, i) => { t.afar(() => t.rod(cw * 0.4, 0.14, '#d3d8da', x, y + 0.07, z, 10, 1.1)); if (i % 3 === 2) pots(t, x, y, z, cw, ch, rr, i); else t.model(i % 3 ? 'glasses' : 'thalis', x - cw * 0.06, y, z, i, '', 0.95).model('katoris', x + cw * 0.36, y, z + 0.05, i); }, 0.34);
  const rows = Math.max(1, Math.floor((d - 2.5) / 1.45));
  const [tw, seats] = [Math.min(1.25, w / 2 - 0.75), [] as [number, number][]];
  const cols = tw > 0.55 ? [-1, 1] : [-m];
  for (let k = 0; k < rows; k++) for (const e of cols) {
    const W = tw > 0.55 ? tw : Math.min(1, w - 1.3);
    const [x, z] = [e * (w / 2 - W / 2 - 0.06), -1.05 - k * 1.45];
    if (z - 0.75 < -d + 1.4 && Math.sign(x) === m) continue;
    if (z - 0.6 < -d + 0.2) continue;
    s.at(0, 0);
    if (fine) { s.afar(() => s.box(W, 0.05, 0.62, '#7a4a32', x, 0.74, z).box(0.1, 0.72, 0.1, '#3a2a20', x, 0.36, z).box(W, 0.45, 0.42, '#a8283a', x, 0.225, z - 0.6).box(W, 0.55, 0.1, '#a8283a', x, 0.72, z - 0.82).box(W, 0.45, 0.42, '#a8283a', x, 0.225, z + 0.6)); s.fit('table-wood', x, 0, z, W, 0.76, 0.62).fit('booth', x, 0, z - 0.62, W, 1.05, 0.52, 0, '#8f2734').fit('booth', x, 0, z + 0.62, W, 1.05, 0.52, Math.PI, '#8f2734'); }
    else { table(s, x, z, W, 0.6, style === 'hall' ? pick(r, ['#9fc4c0', '#d9d4c7']) : '#8f6a42'); if (style === 'hall') for (const o of [-0.52, 0.52]) for (const c of W > 0.95 ? [-0.27, 0.27] : [0]) chair(s, x + c, z + o, o < 0 ? Math.PI : 0, pick(r, ['#a8283a', '#2d6aa8', '#e8e2d2'])); else for (const o of [-0.5, 0.5]) bench(s, x, z + o, W, 0, '#7a5233'); }
    f.solid(x - W / 2, z - 0.78, x + W / 2, z + 0.78);
    s.model('jug', x + W * 0.3, 0.757, z, k, '', 0.85).model('tumbler', x + W * 0.16, 0.757, z + 0.12).model('tumbler', x - W * 0.3, 0.757, z + 0.16);
    if (r() < 0.6) plate(s, x - W * 0.18, 0.765, z - 0.12, pick(r, ['#d8a03a', '#b8502f', '#4f7a35']));
    seats.push([x, z]);
  }
  if (!seats.length) { const x = -m * (w / 2 - 0.34); table(s, x, -1.5, 0.5, 0.6, '#d9d4c7'); f.solid(x - 0.25, -1.8, x + 0.25, -1.2); stool(s, x, -1.02, 0.45); seats.push([x, -1.5]); }
  if (d > 4) for (const e of [-1, 1] as const) { calendar(q.side(e, -d * 0.55), 0, 1.7, 0.02, r); photos(s, 'view', e * 1.1, 1.75, 0.012, d > 5 ? 2 : 1, 1, Math.floor(r() * 8)); }
  s.at(0, 0);
  f.fan(0, -d / 2, 0.8, '#d8d2c0');
  light(q);
  if (w > 5 && d > 5) f.tube(-m * w * 0.25, h - 0.18, -d * 0.25);
  const cook: [number, number, number] = [kx, kz, Math.PI];
  f.person({ x: cook[0], z: cook[1], turn: Math.PI, act: 'stir', look: { woman: false, over: 'apron', head: 'gamcha' } });
  const [sx, sz] = seats[0];
  const open = kx - m * (kw / 2 + 0.45);
  const keeper = q.person(open, -d + 0.8, Math.PI, { woman: false, over: 'vest', head: 'bare', neck: 'gamcha' });
  if (seats.length > 1) f.person({ x: seats[1][0], z: seats[1][1] + (fine ? 0.56 : 0.52), turn: 0, pose: 'sit', seatY: 0.45, act: 'eat' });
  const inner = Math.abs(sx) - (tw > 0.55 ? tw : 0.5) / 2 - 0.3;
  sell(q, { keeper, home: [Math.sign(sx) * Math.max(0, inner) * 0.6, sz - 0.05, (Math.sign(sx) * -Math.PI) / 2], buyer: [Math.sign(sx) * Math.max(0, inner - 0.15), sz + 0.75], goods: fine ? ['paneer', 'dosa', 'thali', 'chow', 'machh', 'egg', 'coffee'] : THALI, way: 'serve', hello: ['Sit, sit. What will you eat?', 'बैठिए, क्या खाइएगा?'], label: ['Eat here', 'खाना खाइए'], from: () => [open, -d + 1], desk: [sx, 0.77, sz], seat: [sx, sz + (fine ? 0.56 : 0.5), 0.45, sx, sz], r: 1.7 });
};

/** A cake on its board, or a tray of pastries. */
export const cakes: Fill = (s, x, y, z, w, h, r, i) => {
  s.afar(() => s.rod(w * 0.36, h * 0.4, ['#f0c8d0', '#8a5a3a', '#f6f1e4', '#e8a0a8', '#f0d04a'][i % 5], x, y + h * 0.2, z, 12));
  if (i % 3 < 2) s.fit(`cake${(i + Math.floor(r() * 4)) % 4}`, x, y, z, Math.min(0.27, w * 0.94), 0, 0, i);
  else for (let k = 0; k < 9; k++) s.model(`pastry${(i + Math.floor(k / 3)) % 4}`, x + ((k % 3) - 1) * w * 0.3, y, z + (Math.floor(k / 3) - 1) * 0.115, 0, '', 1.1);
};

/** Bakery: tilted bread shelves, a cake case with coloured cakes, an oven glowing at the back. */
const bakery: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#f3dfd0', '#dcebe0', '#f0e2b0']), dado: pick(r, ['#8a5a3a', '#c46a7a']), floor: 'tiles', ceiling: '#fbf7ee' });
  const b = split(q, 0.5);
  counter(q, s.at(0, b.z), w - 0.04, b.D, 1.1, 'glass', '#7a4a32', cakes);
  wall(q, b);
  const L = w - 1.05;
  for (let k = 0; k < 3; k++) { s.at(-m * 0.5, -d).box(L, 0.03, 0.36, '#a07c50', 0, 1.05 + k * 0.42, 0.2, 0, 0.3); s.afar(() => { for (let i = 0; i < Math.floor(L / 0.2); i++) s.box(0.12, 0.1, 0.26, pick(r, ['#c98f4a', '#b5762f', '#d9a860']), ((i + 0.5) / Math.floor(L / 0.2) - 0.5) * L, 1.12 + k * 0.42, 0.2, 0, 0.3); }); const [name, step] = ([['bread-buns', 0.27], ['bread-loaf', 0.155], ['bread-patties', 0.26]] as const)[k]; for (let i = 0; i < Math.floor(L / step); i++) s.model(name, ((i + 0.5) / Math.floor(L / step) - 0.5) * L, 1.07 + k * 0.42, 0.2, 0, '', 1, 0.3); }
  s.at(m * (w / 2 - 0.5), -d).afar(() => s.box(0.86, 1.5, 0.6, '#8d9296', 0, 0.75, 0.32)).fit('desk', 0, 0, 0.32, 0.9, 0.72, 0.56).fit('oven', 0, 0.72, 0.32, 0.8, 0.42, 0.52).fit('oven', 0, 1.15, 0.32, 0.8, 0.42, 0.52).fit('sack-full', -0.2, 0, 0.36, 0.36, 0.5, 0.36);
  s.at(0, 0);
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, h - 0.3, b.front, 0.28, (x, y, i) => { s.box(0.18, 0.2, 0.01, ['#f0c8d0', '#f0d04a', '#a8d0c8'][i % 3], x, y - 0.1, b.front, 0, 0, Math.PI / 4); });
  if (d > 3.4) { const x = -m * (w / 2 - 0.3); rack(q, q.side(-m as 1 | -1, b.front / 2 - 0.35), Math.min(1.3, -b.front - 0.5), 0.2, 1.7, 0.3, 4, '#caa671', packs, 0.24); f.solid(x - 0.3, b.front + 0.05, x + 0.3, -0.45); }
  light(q, b.front);
  const keeper = q.person(-m * 0.3, b.kz, Math.PI, { woman: r() < 0.5, over: 'apron' });
  sell(q, { keeper, home: [-m * 0.3, b.kz, Math.PI], buyer: [-m * 0.2, b.bz], goods: ['loaf', 'patty', 'cake', 'pastry', 'cookie', 'toast', 'waffle', 'pizza'], way: 'fetch', hello: ['Fresh from the oven!', 'ताज़ा-ताज़ा है! क्या दें?'], label: ['Buy bread and cakes', 'बेकरी से लीजिए'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 1), Math.min(b.kz, -d + b.sd + 0.32)], desk: [0, 1.12, b.z] });
};

export const EATS = { kirana: [kiranaCounter, kiranaLane, kiranaGaddi], sweets: [sweetsCase, sweetsStreet], chai: [chaiBench, chaiCounter], dhaba: [dhaba('coal'), dhaba('hall')], diner: [dhaba('family')], bakery: [bakery] };
