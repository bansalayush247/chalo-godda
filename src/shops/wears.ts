import { sell } from './deal';
import { bench, calendar, counter, folds, hangCloth, hangShirt, looking, mannequin, photos, rack, register, shoeBoxes, stool, strings, switches, table, wallClock, type Fill, type Shop } from './parts';
import { keeperLook, lane, light, split, wall } from './plans';
import { BRIGHT, CLOTHS, pick, STEEL, WOOD, type Stock } from './stock';

type Plan = (q: Shop) => void;
const HALF = Math.PI / 2;

/** Cloth shop one: a white mattress over most of the floor; the keeper sits among the stacks. */
const sareeGaddi: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#ecdcc0', '#f0d0c0', '#d0dfe0']), dado: '', floor: 'red', ceiling: '#f4efe2' });
  const z0 = -Math.max(1.22, Math.min(1.75, d * 0.38));
  const depth = d + z0;
  s.at(0, 0).box(w - 0.02, 0.2, depth, '#7a5233', 0, 0.1, (z0 - d) / 2).box(w - 0.06, 0.07, depth - 0.04, '#f3f0e6', 0, 0.235, (z0 - d) / 2);
  for (let i = 1; i < Math.floor(w / 0.8); i++) s.box(0.01, 0.004, depth - 0.1, '#d5d0c0', -w / 2 + i * 0.8, 0.272, (z0 - d) / 2);
  f.solid(-w / 2, -d, w / 2, z0);
  const sd = d > 3 ? 0.36 : 0.22;
  rack(q, q.back(), w - 0.06, 0.32, Math.min(h - 0.25, 2.55), sd, 5, pick(r, ['#d8cdb4', '#a07c50']), folds, 0.36, '#c9b48a');
  for (const e of [-1, 1] as const) if (depth > 1.5) rack(q, q.side(e, z0 - (depth - sd) / 2 - 0.05), depth - sd - 0.1, 0.9, Math.min(h - 0.4, 2.3), 0.26, 3, '#d8cdb4', folds, 0.36);
  s.at(0, 0);
  for (const e of [-1, 1]) if (w > 3) for (let k = 0; k < 6; k++) s.fit(k % 2 ? 'sari' : 'fold', e * (w / 2 - 0.5), 0.272 + k * 0.05, z0 - 0.5, 0.4, 0.052, 0.36, (r() - 0.5) * 0.16, pick(r, CLOTHS));
  s.fit('roll', m * (w / 2 - 0.35), 0.27, -d + sd + 0.3, 0.6, 0.22, 0.22, HALF + 0.4, '#f0ece0');
  strings(q, s, -w / 2 + 0.2, w / 2 - 0.2, h - 0.12, z0 - 0.1, 0.55, (x, y, i) => { if (Math.abs(x) > 0.7) hangCloth(q, s, z0 - 0.1, 0.7 + (i % 2) * 0.15, 0.4)(x, y); });
  s.at(0, 0).afar(() => s.box(0.42, 0.26, 0.3, '#6d4a30', -m * (w / 2 - 0.4) * 0.8, 0.4, z0 - 0.75)).fit('stool-wood', -m * (w / 2 - 0.4) * 0.8, 0.27, z0 - 0.75, 0.5, 0.26, 0.36);
  register(s, -m * (w / 2 - 0.4) * 0.8, 0.53, z0 - 0.75);
  f.fan(0, z0 - 0.3, 0.6, '#d8d2c0');
  light(q, z0 - 0.4, 11);
  const kz = Math.max(z0 - 1.05, -d + sd + 0.35);
  const keeper = q.person(0, kz, Math.PI, { woman: false, wear: 'kurta', over: 'vest', head: 'bare', face: 'glasses' }, 0.27);
  if (w > 4 && depth > 1.8) f.person({ x: m * 1.2, z: z0 + 0.4, turn: 0.2 * m, act: 'point', look: { woman: true, wear: 'saree' } });
  sell(q, { keeper, home: [0, kz, Math.PI], rest: 'floor', buyer: [0, z0 + 0.42], goods: ['saree1', 'saree2', 'saree3', 'cotton', 'gamcha', 'shawl', 'blanket', 'bedsheet'], way: 'unroll', hello: ['Come, sit. What shall I show you?', 'आइए बैठिए, क्या दिखाऊँ?'], label: ['Look at cloth', 'कपड़ा देखिए'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 0.9), -d + sd + 0.28], desk: [0, 0.29, Math.min(z0 - 0.75, kz + 0.45)] });
};
/** Cloth shop two: bolts standing on a long cutting table, bolts lying in the racks. */
const clothBolts: Plan = (q) => {
  if (q.d < 3) return sareeGaddi(q);
  const { f, w, d, h, r, s } = q;
  f.look({ wall: pick(r, ['#d6e2d0', '#e6d8c4']), dado: pick(r, ['#5f7f8a', '#8a5a6a']), floor: 'mosaic' });
  const b = split(q, 0.48);
  counter(q, s.at(0, b.z), w - 0.7, b.D + 0.12, 0.86, 'wood', '#8f6a42');
  f.solid(-w / 2, b.front - b.D, w / 2, b.front);
  s.at(0, b.z);
  const n = Math.floor((w - 1.8) / 0.3);
  for (let i = 0; i < n; i++) { const x = (i / Math.max(1, n - 1) - 0.5) * (w - 1.2); if (Math.abs(x) > 0.55) { const c = pick(r, CLOTHS); s.afar(() => s.rod(0.065, 0.62, c, x, 1.17, -0.08, 8)).model('roll', x + 0.07, 1.17, -0.08, 0, c, [0.68, 0.32, 0.32], 0, HALF); } }
  s.box(0.9, 0.012, 0.44, pick(r, CLOTHS), 0, 0.87, 0.03).box(1, 0.015, 0.03, STEEL, 0, 0.885, 0.22);
  rack(q, q.back(), w - 0.06, 0.3, Math.min(h - 0.3, 2.4), b.sd, 4, '#8f6a42', (t, x, y, z, cw, ch, rr) => { for (let k = 0; k < 4; k++) { const c = pick(rr, CLOTHS); const [px, py] = [x + ((k % 2) - 0.5) * cw * 0.5, y + ch * Math.floor(k / 2) * 0.4]; t.afar(() => t.rod(ch * 0.2, 0.3, c, px, py + ch * 0.2, z, 8, 1, HALF)).fit('roll', px, py, z, 0.32, Math.min(cw * 0.5, ch * 0.42), Math.min(cw * 0.5, ch * 0.42), HALF, c); } }, 0.27);
  for (const e of [-1, 1] as const) { const L = -b.front - 0.7; if (L > 0.8) rack(q, q.side(e, b.front / 2 - 0.35), L, 1, Math.min(h - 0.4, 2.3), 0.24, 3, '#8f6a42', folds, 0.36); }
  light(q, b.front, 10);
  const keeper = q.person(0.1, b.kz, Math.PI, keeperLook(r));
  sell(q, { keeper, home: [0.1, b.kz, Math.PI], buyer: [0, b.bz], goods: ['cotton', 'saree1', 'saree2', 'lungi', 'dhoti', 'gamcha', 'bedsheet', 'shawl2'], way: 'unroll', hello: ['Which colour do you like?', 'कौन-सा रंग दिखाएँ?'], label: ['Look at cloth', 'कपड़ा देखिए'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 0.9), -d + b.sd + 0.28], desk: [0, 0.89, b.z + 0.1] });
};

const WEAR = ['shirt1', 'shirt2', 'kurta', 'sweater', 'jacket', 'vest', 'muffler', 'cap', 'monkey'];
function rail(q: Shop, s: Stock, x: number, z: number, L: number, turn: number): void {
  const [sn, c] = [Math.sin(turn), Math.cos(turn)];
  s.rod(0.016, L, STEEL, x, 1.42, z, 6, 1, 0, HALF, turn);
  for (const e of [-1, 1]) s.box(0.03, 1.42, 0.03, STEEL, x + (e * L * c) / 2, 0.71, z - (e * L * sn) / 2).box(0.4, 0.03, 0.03, STEEL, x + (e * L * c) / 2, 0.03, z - (e * L * sn) / 2, turn + HALF);
  const n = Math.floor(L / 0.1);
  const kinds = ['shirt-hung', 'kurta-hung', 'shirt-hung', 'sweater-hung', 'frock-hung'];
  const first = Math.floor(q.r() * 5);
  for (let i = 0; i < n; i++) { const o = (i + 0.5) * (L / n) - L / 2; const col = pick(q.r, CLOTHS); s.afar(() => s.box(0.05, 0.66, 0.38, col, x + o * c, 1.05, z - o * sn, turn)).model(kinds[(first + Math.floor(i / 5)) % 5], x + o * c, 1.44, z - o * sn, turn + HALF + (q.r() - 0.5) * 0.2, col, [0.72, 0.86, 0.7]); }
}
/** Ready-made clothes one: rails down the sides, folded shirts behind the till, a trial cubicle. */
const clothesRails: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#f0ece4', '#dfe6ea', '#e8d8d0']), dado: '', floor: pick(r, ['marble', 'tiles', 'wood']), ceiling: '#ffffff' });
  const b = split(q, 0.56);
  const L = Math.min(1.7, w * 0.5);
  const x0 = -m * (w / 2 - L / 2 - 0.02);
  counter(q, s.at(x0, b.z), L, b.D, 0.98, 'wood', '#5d3f28');
  wall(q, b);
  const spare = w - L - 1.1;
  if (spare > 0.5) counter(q, s.at(x0 + m * (L / 2 + spare / 2), b.z), spare, b.D * 0.9, 0.78, 'glass', '#5d3f28', folds);
  if (w - L > 0.9) { const cw = Math.min(1, w - L - 0.1); s.at(m * (w / 2 - cw / 2 - 0.05), b.z).box(cw, 2, 0.04, pick(r, ['#8c3f52', '#2f5f6a', '#8a6a3a']), 0, 1.05, 0).box(cw + 0.06, 0.05, 0.05, STEEL, 0, 2.07, 0); for (let i = 0; i < 6; i++) s.box(0.03, 2, 0.07, '#e8dcc0', (i / 5 - 0.5) * cw * 0.9, 1.05, 0.01); }
  rack(q, q.back(), w - 0.06, 0.4, Math.min(h - 0.35, 2.35), b.sd, 5, '#e8e2d2', folds, 0.33, '#cfc4ae');
  s.at(0, 0);
  const deep = -b.front - 0.75;
  if (deep > 0.7) for (const e of [-1, 1]) if (w > 2.7) { rail(q, s.at(0, 0), e * (w / 2 - 0.26), -0.6 - deep / 2, deep, HALF); f.solid(e * (w / 2 - 0.26) - 0.22, b.front, e * (w / 2 - 0.26) + 0.22, -0.5); for (let i = 0; i < Math.floor(deep / 0.5); i++) hangShirt(q, q.side(e as 1 | -1, -0.85 - i * 0.5), 0.1)(0, Math.min(h - 0.25, 2.55)); }
  if (w > 4.6) { mannequin(s.at(0, 0), -m * 0.95, b.front + 0.35, Math.PI + 0.3, pick(r, CLOTHS), '#2b2f3a'); f.solid(-m * 0.95 - 0.18, b.front, -m * 0.95 + 0.18, b.front + 0.55); }
  s.at(0, 0);
  light(q, b.front + 0.3, 11);
  const keeper = q.person(x0 * 0.6, b.kz, Math.PI, { woman: r() < 0.4, over: 'jacket', head: 'bare' });
  sell(q, { keeper, home: [x0 * 0.6, b.kz, Math.PI], buyer: [x0 * 0.3, b.bz], goods: WEAR, way: 'fetch', hello: ['What size do you need?', 'कौन-सा साइज़ दें?'], label: ['Buy clothes', 'कपड़े लीजिए'], from: (i) => [((i % 5) / 4 - 0.5) * (w - 0.8), Math.min(b.kz, -d + b.sd + 0.3)], desk: [x0 * 0.6, 1, b.z] });
};
/** Ready-made clothes two: a long side counter, square bins of folded clothes, shirts all over the walls. */
const clothesBins: Plan = (q) => {
  const v = lane(q);
  if (!v) return clothesRails(q);
  const { f, w, d, h, r, s } = q;
  f.look({ wall: pick(r, ['#f3d9b0', '#c8dfe6', '#dcd0e6']), dado: '', floor: 'tiles', ceiling: '#fbfaf6' });
  counter(q, s.at(v.x, v.mid, v.e < 0 ? HALF : -HALF), v.L, v.D, 0.95, 'glass', '#23457f', folds);
  f.solid(v.x - v.D / 2, v.z1, v.x + v.D / 2, v.z0);
  rack(q, q.side(v.e, v.mid), v.L, 0.2, Math.min(h - 0.4, 2.4), 0.3, 5, '#f4f1ea', folds, 0.34);
  const o = (-v.e) as 1 | -1;
  for (let k = 0; k < 3; k++) for (let i = 0; i < Math.floor((d - 1) / 0.56); i++) hangShirt(q, q.side(o, -0.8 - i * 0.56), 0.06 + k * 0.02)(0, Math.min(h - 0.15, 2.75) - k * 0.72);
  for (let i = 0; i < Math.floor((w - 0.8) / 0.56); i++) hangShirt(q, q.back(), 0.08)((i + 0.5) * 0.56 - (w - 0.8) / 2, Math.min(h - 0.2, 2.6));
  s.at(0, 0);
  const free = v.bx - v.e * 0.75;
  if (Math.abs(free - o * (w / 2)) > 0.7) for (let i = 0; i < Math.max(1, Math.floor((d - 2.4) / 1)); i++) { const [x, z] = [o * (w / 2 - 0.36), -1.9 - i]; s.box(0.66, 0.62, 0.8, '#d9b27a', x, 0.31, z).box(0.6, 0.02, 0.74, '#7a5233', x, 0.62, z); for (let k = 0; k < 12; k++) s.model('shirt-folded', x + ((k % 2) - 0.5) * 0.3, 0.63 + Math.floor(k / 4) * 0.055, z - 0.2 + (Math.floor(k / 2) % 2) * 0.38, (r() - 0.5) * 0.3, pick(r, CLOTHS)); f.solid(x - 0.33, z - 0.4, x + 0.33, z + 0.4); }
  light(q, -d * 0.5, 11);
  const keeper = q.person(v.kx, v.mid, (v.e * Math.PI) / 2, keeperLook(r));
  sell(q, { keeper, home: [v.kx, v.mid, (v.e * Math.PI) / 2], buyer: [v.bx, v.mid], goods: ['shirt1', 'shirt2', 'kurta2', 'jacket', 'sweater', 'shawl', 'lungi', 'muffler', 'helmet'], way: 'fetch', hello: ['New stock has come. Have a look!', 'नया माल आया है, देखिए!'], label: ['Buy clothes', 'कपड़े लीजिए'], from: (i) => [v.kx, v.z0 - 0.2 - (i / 9) * (v.L - 0.4)], desk: [v.x, 0.97, v.mid] });
};

/** A treadle sewing machine on its table. */
function machine(s: Stock, x: number, z: number, turn = 0): void {
  s.afar(() => {
    const [sn, c] = [Math.sin(turn), Math.cos(turn)];
    const at = (a: number, b: number): [number, number] => [x + a * c + b * sn, z - a * sn + b * c];
    const put = (W: number, H: number, D: number, col: string, a: number, y: number, b: number): void => { const [px, pz] = at(a, b); s.box(W, H, D, col, px, y, pz, turn); };
    put(0.95, 0.04, 0.45, '#8f6a42', 0, 0.74, 0);
    for (const a of [-0.38, 0.38]) put(0.05, 0.72, 0.36, '#2c2c2e', a, 0.36, 0);
    put(0.4, 0.03, 0.26, '#2c2c2e', 0, 0.12, 0.02);
    put(0.38, 0.05, 0.13, '#17181a', 0.02, 0.785, 0);
    put(0.07, 0.22, 0.1, '#17181a', 0.17, 0.9, 0);
    put(0.34, 0.075, 0.09, '#17181a', 0.02, 1.0, 0);
    put(0.05, 0.2, 0.06, '#c9a24a', -0.13, 0.9, 0);
    const [px, pz] = at(0.24, 0);
    s.rod(0.075, 0.03, '#c9a24a', px, 0.98, pz, 10, 1, 0, HALF, turn);
  });
  s.model('sewing', x, 0, z, turn);
}
/** Tailor one: machines in a row by the light of the door, cutting table and finished work behind. */
const tailorRow: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#c8d8b8', '#e8c8a8', '#b8c8dc']), dado: pick(r, ['#5a6f5a', '#8a5a4a', '#4a5f7a']), floor: 'cement' });
  const z = -Math.max(1.5, Math.min(d - 1.05, d * 0.55));
  const mx = m * Math.min(w / 2 - 0.55, 0.9);
  machine(s.at(0, 0), mx, z, 0);
  stool(s, mx, z - 0.5, 0.45, '#7a5233');
  if (w > 3.8) { machine(s, -m * (w / 2 - 0.55), z - 0.1, 0); stool(s, -m * (w / 2 - 0.55), z - 0.6, 0.45, '#c8362c'); }
  f.solid(-w / 2, z - 0.25, w / 2, z + 0.24);
  const back = d + z - 0.8;
  if (back > 0.55) { table(s, 0, -d + 0.42, Math.min(w - 0.5, 2.6), 0.7, '#a07c50', 0.86); s.box(0.7, 0.012, 0.5, pick(r, CLOTHS), -0.4, 0.89, -d + 0.42, 0.1).box(0.5, 0.012, 0.03, '#f0d04a', 0.4, 0.89, -d + 0.36, 0.2).box(0.03, 0.01, 0.22, STEEL, 0.5, 0.9, -d + 0.52, 0.5); for (let k = 0; k < 5; k++) s.fit('fold', 0.95, 0.88 + k * 0.05, -d + 0.4, 0.34, 0.052, 0.3, k * 0.05, pick(r, CLOTHS)); s.model('iron', 0.62, 0.88, -d + 0.4, 0.6); }
  strings(q, s, -w / 2 + 0.12, w / 2 - 0.12, Math.min(h - 0.15, 2.5), -d + 0.2, 0.5, (x, y, i) => (i % 3 === 2 ? hangCloth(q, s, -d + 0.2, 1, 0.36)(x, y) : hangShirt(q, s, -d + 0.2)(x, y)));
  for (let i = 0; i < 14; i++) s.rod(0.022, 0.07, BRIGHT[i % 10], -m * w * 0.25 + (i % 7) * 0.06, 1.45 + Math.floor(i / 7) * 0.12, -d + 0.06, 6);
  const L = -z - 0.55;
  if (L > 0.8) {
    rack(q, q.side(m, -0.45 - L / 2), L, 1.15, Math.min(h - 0.35, 2.3), 0.24, 3, '#a07c50', folds, 0.34);
    const g = q.side(-m as 1 | -1, -0.45 - L / 2);
    photos(g, 'poster', 0, 1.75, 0.012, Math.max(1, Math.floor(L / 0.5)), 1, 2);
    if (w > 3.4 && L > 1) { bench(s.at(0, 0), -m * (w / 2 - 0.24), -0.45 - L / 2, Math.min(L, 1.2), HALF, '#7a5233'); f.solid(-m * (w / 2 - 0.24) - 0.2, -0.45 - L / 2 - Math.min(L, 1.2) / 2, -m * (w / 2 - 0.24) + 0.2, -0.45 - L / 2 + Math.min(L, 1.2) / 2); }
  }
  s.at(0, 0);
  if (w > 3 && back > 0.55) for (let k = 0; k < 10; k++) s.fit(k % 3 ? 'fold' : 'sari', m * (w / 2 - 0.35), k * 0.06, -d + 0.35, 0.4, 0.062, 0.36, (r() - 0.5) * 0.4, pick(r, CLOTHS));
  calendar(q.side(-m as 1 | -1, z - 0.4), 0, 1.7, 0.02, r);
  switches(q.side(m, z - 0.35), 0, 1.55, 0.02);
  light(q, z, 9);
  const keeper = q.person(mx, z - 0.5, Math.PI, { woman: r() < 0.25, wear: 'kurta', over: 'vest', face: 'glasses', head: 'bare' });
  const hx = mx - m * 0.75;
  sell(q, { keeper, home: [mx, z - 0.5, Math.PI], rest: 'sit', restY: 0.45, buyer: [Math.max(-w / 2 + 0.5, Math.min(w / 2 - 0.5, hx)), z + 0.72], goods: ['pant', 'suit', 'kurta', 'vest', 'shirt2', 'rag'], way: 'sew', hello: ['Shall I take your measurements?', 'नाप ले लें?'], label: ['Get something stitched', 'सिलवाइए'], from: () => [mx, z - 0.5], desk: [mx - 0.1, 0.77, z + 0.02] });
};
/** Tailor two: one big cutting table across, the machine to the side, a wall of stitched blouses. */
const tailorTable: Plan = (q) => {
  if (q.w < 3 || q.d < 3) return tailorRow(q);
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#f0c8c0', '#d8c8e0', '#f0e0b0']), dado: '#7a4a5a', floor: 'mosaic' });
  const b = split(q, 0.5);
  const tw = w - 1.15;
  counter(q, s.at(-m * 0.55, b.z), tw, 0.62, 0.88, 'plank', '#8f6a42');
  f.solid(-w / 2, b.front - b.D, w / 2, b.front);
  s.at(-m * 0.55, b.z).box(0.95, 0.012, 0.5, pick(r, CLOTHS), 0, 0.895, 0, 0.05).box(0.6, 0.014, 0.035, '#e8c65a', -0.1, 0.9, 0.12, 0.1).box(0.03, 0.014, 0.24, STEEL, 0.35, 0.905, 0.05, 0.6);
  s.at(0, 0);
  const mx = m * (w / 2 - 0.55);
  machine(s, mx, b.z - 0.05, 0);
  stool(s, mx, b.z - 0.55, 0.45, '#2d6aa8');
  for (let k = 0; k < 2; k++) for (let i = 0; i < Math.floor((w - 0.3) / 0.46); i++) { const x = (i + 0.5) * 0.46 - (w - 0.3) / 2; const c = pick(r, CLOTHS); s.afar(() => q.back().box(0.32, 0.34, 0.05, c, x, Math.min(h - 0.4, 2.35) - k * 0.55, 0.07)).model(['shirt-hung', 'kurta-hung', 'frock-hung'][(i + k) % 3], x, Math.min(h - 0.15, 2.6) - k * 0.62, 0.07, 0, c, (i + k) % 3 === 1 ? [0.66, 0.55, 0.7] : [0.7, 0.68, 0.7]); }
  s.at(0, 0);
  if (-b.front > 1.9) { mannequin(s, -m * (w / 2 - 0.35), -1.2, Math.PI + 0.5, pick(r, CLOTHS), pick(r, CLOTHS), true); f.solid(-m * (w / 2 - 0.35) - 0.2, -1.4, -m * (w / 2 - 0.35) + 0.2, -1); }
  if (d > 3.8) looking(q.side(m, -1.3), 0, 1.15, 0.02, 0.62, 1.5);
  light(q, b.front, 9);
  f.fan(0, b.front - 0.4, 0.7);
  const keeper = q.person(-m * 0.55, b.kz, Math.PI, { woman: true, wear: 'salwar', over: 'sweater', head: 'bare' });
  f.person({ x: mx, z: b.z - 0.55, turn: Math.PI, pose: 'sit', seatY: 0.45, act: 'stir', look: { woman: false, wear: 'shirt', over: 'sweater' } });
  sell(q, { keeper, home: [-m * 0.55, b.kz, Math.PI], buyer: [-m * 0.4, b.bz], goods: ['kurta2', 'pant', 'suit', 'saree1', 'cotton', 'shawl'], way: 'sew', hello: ['What shall we stitch?', 'क्या सिलवाना है?'], label: ['Get something stitched', 'सिलवाइए'], from: () => [-m * 0.55 + m * 0.4, b.kz], desk: [-m * 0.3, 0.9, b.z] });
};

/** Shoe shop: slanted display steps along one wall, boxes to the ceiling, a low stool to try on. */
const shoes: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#e8e4da', '#f0d8b8', '#cfdcd6']), dado: '', floor: pick(r, ['tiles', 'carpet', 'marble']), ceiling: '#fbfaf6' });
  const sd = d > 3 ? 0.36 : 0.22;
  rack(q, q.back(), w - 0.06, 0.1, Math.min(h - 0.2, 2.6), sd, 6, '#d8d2c0', shoeBoxes, 0.3);
  f.solid(-w / 2, -d, w / 2, -d + sd);
  const L = d - sd - 0.75;
  const show = (e: 1 | -1, base: number): void => {
    const t = q.side(e, -0.65 - L / 2);
    for (let k = 0; k < 5; k++) { t.box(L, 0.02, 0.24, '#cfe3e6', 0, base + k * 0.3, 0.16, 0, 0.32); const n = Math.floor(L / 0.25); for (let i = 0; i < n; i++) t.model(['pair-formal', 'pair-sport', 'pair-sandal', 'pair-heel', 'pair-sport', 'pair-formal'][(k * 2 + Math.floor((i / n) * 3)) % 6], ((i + 0.5) / n - 0.5) * L, base + 0.012 + k * 0.3, 0.165, 0, pick(r, ['#1d1b1a', '#7a4a28', '#b8322a', '#e9e6de', '#2d6aa8', '#3f4a3a']), 0.95, 0.32); t.afar(() => { for (let i = 0; i < n; i++) { const [x, c] = [((i + 0.5) / n - 0.5) * L, pick(r, ['#1d1b1a', '#7a4a28', '#b8322a', '#e9e6de', '#2d6aa8', '#3f4a3a', '#d8a452'])]; t.box(0.075, 0.045, 0.2, c, x - 0.045, base + 0.035 + k * 0.3, 0.17, 0, 0.32).box(0.075, 0.045, 0.2, c, x + 0.045, base + 0.035 + k * 0.3, 0.17, 0, 0.32).box(0.07, 0.05, 0.08, c, x - 0.045, base + 0.075 + k * 0.3, 0.1, 0, 0.32).box(0.07, 0.05, 0.08, c, x + 0.045, base + 0.075 + k * 0.3, 0.1, 0, 0.32); } }); }
    t.box(L, 1.7, 0.03, '#b9a98a', 0, base + 0.6, 0.02);
  };
  show(m, 0.6);
  if (w > 3.5) show(-m as 1 | -1, 0.9);
  const cz = -d + sd + 0.95;
  const cw = Math.min(0.9, w * 0.3);
  if (d > 3) { counter(q, s.at(-m * (w / 2 - cw / 2 - 0.3), cz), cw, 0.4, 0.95, 'wood', '#5d3f28'); f.solid(-m * (w / 2 - cw / 2 - 0.3) - cw / 2, cz - 0.2, -m * (w / 2 - cw / 2 - 0.3) + cw / 2, cz + 0.2); }
  s.at(0, 0);
  const seat: [number, number] = [-m * Math.min(0.35, w * 0.12), -Math.min(1.45, d * 0.48)];
  s.box(0.75, 0.1, 0.4, '#a8283a', seat[0], 0.38, seat[1]).fit('stool-wood', seat[0], 0, seat[1], 0.72, 0.34, 0.38);
  if (d > 3.2) looking(q.side(-m as 1 | -1, -0.9), 0, 0.32, 0.08, 0.42, 0.58, 0, -0.2);
  f.solid(seat[0] - 0.36, seat[1] - 0.18, seat[0] + 0.36, seat[1] + 0.18);
  light(q, -d * 0.5, 11);
  const kz = -d + sd + 0.42;
  const keeper = q.person(m * 0.25, kz, Math.PI, { woman: false, over: 'sweater', head: 'bare' });
  sell(q, { keeper, home: [m * 0.25, kz, Math.PI], buyer: [m * Math.min(0.62, w * 0.24), seat[1] + 0.1], goods: ['shoe1', 'shoe2', 'shoe3', 'shoe4', 'shoe5', 'shoe6'], way: 'tryon', hello: ['Which number do you wear?', 'कितने नंबर का जूता?'], label: ['Try shoes on', 'जूते देखिए'], from: (i) => [((i % 4) / 3 - 0.5) * (w - 1), kz], desk: [seat[0], 0.02, seat[1] - 0.5], seat: [seat[0], seat[1], 0.42, seat[0], seat[1] - 1] });
};

/** Velvet trays of rings, chains and bangles. */
export const glitter: Fill = (s, x, y, z, w, _h, _r, i) => {
  s.afar(() => s.box(w * 0.9, 0.02, 0.3, i % 2 ? '#5a1a30' : '#23305a', x, y + 0.02, z, 0, 0.15));
  if (i % 3 === 0) s.fit('necklace', x, y, z + 0.02, Math.min(0.18, w * 0.7), 0, 0); else if (i % 3 === 1) for (const o of [0.09, -0.1]) s.fit('tray-rings', x, y, z + o, w * 0.94, 0, 0); else s.fit('bangles', x, y, z + 0.06, w * 0.92, 0, 0).fit('tray-rings', x, y, z - 0.1, w * 0.94, 0, 0);
};
/** Jeweller: velvet trays on a low white seat, a lit case, mirrors and an old iron safe. */
const jewelSeat: Plan = (q) => {
  const { f, w, d, h, s, m } = q;
  f.look({ wall: '#efe0c4', dado: '#7a1f33', floor: 'carpet', ceiling: '#fffaf0' });
  const b = split(q, 0.48);
    counter(q, s.at(0, b.z), w - 0.04, b.D, 0.98, 'glass', '#6a1a2c', glitter);
  wall(q, b);
  f.glow.box(w - 0.3, 0.015, 0.02, '#fff0c8', 0, 0.955, b.front - 0.05);
  const t = q.back();
  t.box(w - 0.1, 0.5, 0.05, '#7a1f33', 0, Math.min(h - 0.3, 2.45), 0.03);
  for (let i = 0; i < Math.floor((w - 1.5) / 0.44); i++) { const x = (i + 0.5) * 0.44 - (w - 1.5) / 2 + m * 0.45; t.box(0.36, 0.7, 0.04, '#3a1020', x, 1.5, 0.03).box(0.36, 0.02, 0.16, '#5a1a30', x, 1.36, 0.1).model('bust', x, 1.37, 0.12, 0, '', 1.05); }
  t.afar(() => t.box(0.62, 1.25, 0.55, '#3f4a42', -m * (w / 2 - 0.4), 0.63, 0.3)).fit('safe', -m * (w / 2 - 0.4), 0, 0.34, 0.66, 1.2, 0.6, 0, '#3f4a42');
  s.at(m * (w * 0.28), b.z).box(0.16, 0.03, 0.12, '#c9a24a', 0, 1.0, -0.07);
  looking(s, 0, 1.2, -0.05, 0.27, 0.38, 0.3, -0.15);
  s.at(-m * 0.5, b.z).model('digital', 0, 0.98, 0, 0, '', 0.62);
  s.at(0, 0);
  if (d > 3) for (const x of w > 3.2 ? [-0.75, 0.75] : [m * 0.7]) { s.model('stool-metal', x, 0, b.front + 0.4, x, '#a8283a', [1.15, 0.92, 1.15]); f.solid(x - 0.16, b.front + 0.24, x + 0.16, b.front + 0.56); }
  light(q, b.front, 12);
  f.lamp(0, 1.4, b.front + 0.1, 4);
  const keeper = q.person(0, b.kz, Math.PI, { woman: false, wear: 'kurta', over: 'vest', accent: '#6a1a2c', head: 'bare', face: 'glasses' });
  sell(q, { keeper, home: [0, b.kz, Math.PI], buyer: [0, b.bz], goods: ['ring', 'payal', 'jhumka', 'nose', 'chain', 'bangle'], way: 'tray', hello: ['Silver or gold?', 'चाँदी में दिखाएँ या सोने में?'], label: ['See the jewellery', 'गहने देखिए'], from: () => [-m * (w / 2 - 0.75), Math.min(b.kz, -d + 0.95)], desk: [0, 0.99, b.z + 0.03] });
};
/** Goldsmith: a small workshop with a bench, a burner and a low desk. */
const jewelBench: Plan = (q) => {
  const { f, w, d, h, s, m } = q;
  f.look({ wall: '#cfd8c0', dado: '#3f5f5a', floor: 'red' });
  const z0 = -Math.max(1.22, Math.min(1.5, d * 0.48));
  s.at(0, 0).box(w - 0.03, 0.28, d + z0, '#8f6a42', 0, 0.14, (z0 - d) / 2).box(w - 0.08, 0.06, d + z0 - 0.05, '#e9e2d2', 0, 0.3, (z0 - d) / 2);
  f.solid(-w / 2, -d, w / 2, z0);
  const bx = -m * Math.min(0.7, w / 2 - 0.5);
  s.afar(() => s.box(0.7, 0.3, 0.42, '#5d3f28', bx, 0.48, z0 - 0.35)).fit('table-wood', bx, 0.33, z0 - 0.35, 0.74, 0.32, 0.42).model('lamp-oil', bx - 0.22, 0.65, z0 - 0.38, 0, '', 0.8).model('balance', bx + 0.1, 0.65, z0 - 0.42, 0, '', 0.5).model('pliers', bx + 0.06, 0.665, z0 - 0.24, 0.3, '', 0.8, HALF).model('hammer-claw', bx + 0.26, 0.665, z0 - 0.3, 0.2, '', 0.6, HALF);
  for (let i = 0; i < 6; i++) s.model('tray-rings', m * 0.45 + ((i % 3) - 1) * 0.26, 0.33, z0 - 0.2 - Math.floor(i / 3) * 0.2, 0, '', 1.05);
  const t = q.back();
  t.fit('safe', m * (w / 2 - 0.38), 0.33, 0.32, 0.62, 0.95, 0.56, 0, '#4a4f3a');
  t.box(w * 0.45, 0.6, 0.03, '#23305a', -m * w * 0.18, 1.65, 0.02);
  t.box(w * 0.45, 0.02, 0.16, '#5d3f28', -m * w * 0.18, 1.5, 0.1);
  for (let i = 0; i < Math.floor((w * 0.42) / 0.28); i++) t.model(i % 2 ? 'necklace' : 'bust', -m * w * 0.18 + (i + 0.5) * 0.28 - (Math.floor((w * 0.42) / 0.28) * 0.28) / 2, 1.51, 0.11, 0, '', i % 2 ? 1.2 : 0.95);
  wallClock(q, t, m * w * 0.1, h - 0.45, 0.03, '#8a5a32');
  s.at(0, 0);
  light(q, z0, 9);
  const kz = Math.max(z0 - 0.85, -d + 0.45);
  const keeper = q.person(bx * 0.4, kz, Math.PI, { woman: false, wear: 'dhoti', over: 'sweater', face: 'glasses', head: 'cap' }, 0.33);
  sell(q, { keeper, home: [bx * 0.4, kz, Math.PI], rest: 'floor', buyer: [0, z0 + 0.42], goods: ['ring', 'payal', 'nose', 'bangle', 'jhumka'], way: 'tray', hello: ['I make them myself.', 'अपने हाथ का काम है, देखिए।'], label: ['See the jewellery', 'गहने देखिए'], from: () => [m * Math.min(0.5, w / 2 - 0.4), Math.max(-d + 0.7, kz - 0.2)], desk: [m * 0.2, 0.36, z0 - 0.35] });
};

/** Barber: chairs before a long mirror. Two arrangements, one along the wall and one at the back. */
const barber = (long: boolean): Plan => (q) => {
  const { f, w, d, r, s, m } = q;
  f.look({ wall: pick(r, ['#bfe0e0', '#f0c8b0', '#dfe8b8', '#e8e4f0']), dado: pick(r, ['#2d6a8a', '#b8504a', '#3f7a5a']), floor: pick(r, ['tiles', 'mosaic']) });
  const side = long && w > 2.9 && d > 3.2;
  const n = side ? Math.min(3, Math.floor((d - 1.3) / 1.15)) : Math.max(1, Math.min(3, Math.floor(w / 1.35)));
  const t = side ? q.side(m, -1.35 - (n * 1.15) / 2) : q.back();
  const L = side ? n * 1.15 : w - 0.2;
  for (let i = 0; i < n; i++) looking(t, ((i + 0.5) / n - 0.5) * L, 1.6, 0.018, Math.min(0.95, L / n - 0.1), 1.04);
  t.box(L, 0.05, 0.34, '#f4f1ea', 0, 0.94, 0.17).box(L, 0.22, 0.3, pick(r, WOOD), 0, 0.8, 0.15);
  for (let i = 0; i < Math.floor(L / 0.17); i++) t.fit(['shampoo', 'spraycan', 'bottle1', 'tin2', 'cleaner1', 'lubricant', 'tumbler'][(i * 3) % 7], ((i + 0.5) / Math.floor(L / 0.17) - 0.5) * (L - 0.1), 0.965, 0.1, 0, 0.13 + (i % 3) * 0.035, 0, i, pick(r, ['#c8362c', '#3f8a52', '#f0d04a', '#2d6aa8', '#e8e2d2']));
  f.glow.box(side ? 0.03 : L - 0.4, 0.05, side ? L - 0.4 : 0.03, '#fdfdf6', side ? m * (w / 2 - 0.06) : 0, 2.2, side ? -1.35 - (n * 1.15) / 2 : -d + 0.06);
  const spots: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = side ? [m * (w / 2 - 0.92), -1.35 - (i + 0.5) * 1.15] : [((i + 0.5) / n - 0.5) * (w - 0.3), -d + 0.95];
    const turn = side ? -m * HALF : 0;
    spots.push([x, z]);
    s.at(x, z, turn).afar(() => s.box(0.5, 0.5, 0.5, '#7a1f28', 0, 0.28, 0).box(0.46, 0.55, 0.09, '#7a1f28', 0, 0.8, 0.26, 0, 0.14)).model('chair-barber', 0, 0, 0.04, Math.PI, '', 0.95);
    f.solid(x - 0.27, z - 0.27, x + 0.27, z + 0.27);
  }
  s.at(0, 0);
  const o = side ? -m : m;
  if (side ? w > 3 : d > 3.4) { const [x, z, len] = side ? [o * (w / 2 - 0.2), -1.4 - Math.min(1.8, d - 2) / 2, Math.min(1.8, d - 2)] : [o * (w / 2 - 0.2), -1.15, 1]; s.afar(() => s.box(0.36, 0.46, len, '#2d6aa8', x, 0.23, z).box(0.05, 0.4, len, '#2d6aa8', x + o * 0.16, 0.7, z)).fit('booth', x, 0, z, len, 0.95, 0.42, -o * HALF, '#2d6aa8'); f.solid(x - 0.18, z - len / 2, x + 0.2, z + len / 2); if (r() < 0.75) f.person({ x: x - o * 0.02, z: z + 0.1, turn: (o * Math.PI) / 2, pose: 'sit', seatY: 0.46, act: r() < 0.5 ? 'talk' : 'count' }); }
  const wallAt = q.side(o as 1 | -1, -d * 0.55);
  photos(wallAt, 'poster', 0, 1.75, 0.012, 3, 1, 3);
  const towels = side ? q.back(-m * 0.4) : q.side(-m as 1 | -1, -d * 0.5);
  strings(q, towels, -0.6, 0.6, 1.9, 0.12, 0.3, (x, y, i) => { towels.afar(() => towels.box(0.24, 0.5, 0.03, '#9fd0d8', x, y - 0.25, 0.12)).model('sari-hung', x, y + 0.02, 0.12, 0, i % 2 ? '#f4f1ea' : '#7fb8c4', [0.7, 0.52, 0.9]); });
  s.at(0, 0);
  f.fan(0, -d * 0.5, 0.5);
  light(q, -d * 0.5, 9);
  const [sx, sz] = spots[0];
  const back: [number, number, number] = side ? [sx - m * 0.62, sz, -m * HALF] : [sx, sz + 0.62, 0];
  const keeper = q.person(back[0], back[1], back[2], { woman: false, wear: 'shirt', over: 'apron', head: 'bare', face: 'moustache' });
  if (spots.length > 1) f.person({ x: spots[1][0], z: spots[1][1], turn: side ? -m * HALF : 0, pose: 'sit', seatY: 0.53 });
  sell(q, { keeper, home: back, buyer: side ? [sx - m * 1.05, sz + 0.5] : [Math.max(-w / 2 + 0.4, Math.min(w / 2 - 0.4, sx + (sx > 0 ? -0.75 : 0.75))), Math.min(sz + 0.75, -0.5)], goods: ['cut5', 'cut1', 'cut2', 'cut3', 'cut4', 'cut6'], way: 'cut', hello: ['Sit down. How shall I cut it?', 'बैठिए, कैसे काटें?'], label: ['Haircut and shave', 'बाल-दाढ़ी बनवाइए'], from: () => [back[0], back[1]], desk: [sx, 1, sz], seat: side ? [sx, sz, 0.53, sx + m, sz] : [sx, sz, 0.53, sx, sz - 1], r: 1.6 });
};

/** Photo studio: painted backdrop, umbrella lights, the camera on its legs, frames on the wall. */
const photo: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#c8c0d8', '#d8d2c0', '#b8c8c8']), dado: '#3f3a4a', floor: 'carpet', ceiling: '#e8e4da' });
  const bw = Math.min(2.4, w * 0.56);
  const bx = m * (w / 2 - bw / 2 - 0.08);
  const t = q.back(bx);
  t.afar(() => t.box(bw, 2.1, 0.03, '#9fc4e0', 0, 1.15, 0.05)).fit(q.r() < 0.5 ? 'backdrop0' : 'backdrop1', 0, 0, 0.06, bw, Math.min(h - 0.1, 2.25), 0.06);
  s.at(0, 0);
  const [sx, sz] = [bx, -d + 0.72];
  stool(s, sx, sz, 0.48, '#a8283a');
  const cz = -Math.min(1.5, d * 0.45);
  const cam: [number, number] = [bx - m * 0.05, Math.min(cz, sz + 1.25)];
  s.model('camera-stand', cam[0], 0, cam[1], Math.PI, '', 0.95);
  f.solid(cam[0] - 0.2, cam[1] - 0.2, cam[0] + 0.2, cam[1] + 0.2);
  const ux = bx - m * (bw / 2 + 0.12);
  s.fit(q.r() < 0.5 ? 'umbrella-light' : 'softbox', ux, 0, sz + 0.5, 0, Math.min(h - 0.15, 2.3), 0, Math.PI - m * 0.5);
  f.solid(-w / 2, -d, bx + (m * bw) / 2, -d + 0.45);
  const dx = -m * (w / 2 - Math.min(0.65, w * 0.24));
  const dw = Math.min(1.2, w * 0.44);
  if (d > 2.9) { counter(q, s.at(dx, cz - 0.1), dw, 0.42, 0.92, 'wood', '#5d3f28'); s.fit('computer', -dw * 0.2, 0.92, 0, 0.5, 0, 0).fit('printer', dw * 0.28, 0.92, 0, 0.4, 0, 0); f.solid(dx - dw / 2, cz - 0.31, dx + dw / 2, cz + 0.11); }
  const g = q.side(-m as 1 | -1, -d * 0.55);
  photos(g, 'portrait', 0, 1.72, 0.02, 3, 3, 1);
  s.at(0, 0);
  light(q, -d * 0.35, 8);
  f.lamp(sx, 2, sz + 0.7, 6);
  const home: [number, number, number] = d > 2.9 ? [dx, cz - 0.62, Math.PI] : [cam[0] - m * 0.5, cam[1], Math.PI];
  const keeper = q.person(home[0], home[1], home[2], { woman: false, over: 'jacket', head: 'cap' });
  sell(q, { keeper, home, buyer: [dx * 0.55, Math.min(-0.55, cz + 0.6)], goods: ['photo', 'selfie', 'tower', 'poster', 'calendar'], way: 'flash', hello: ['Smile please! Which photo?', 'मुस्कुराइए! कौन-सी फ़ोटो?'], label: ['Get photographed', 'फ़ोटो खिंचवाइए'], from: () => [cam[0] + m * 0.02, cam[1] + 0.42], desk: [ux, 1.9, sz + 0.5], seat: [sx, sz, 0.48, cam[0], cam[1]], r: 1.6 });
};

export const WEARS = { saree: [sareeGaddi, clothBolts], clothes: [clothesRails, clothesBins], tailor: [tailorRow, tailorTable], shoes: [shoes], jewel: [jewelSeat, jewelBench], barber: [barber(true), barber(false)], photo: [photo] };
