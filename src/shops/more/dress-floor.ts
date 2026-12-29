import { BRIGHT, CLOTHS, pick, STEEL, WOOD } from '../stock';
import { sack, stool, table, tower } from '../parts';
import { big, film, HALF, smoke, type Prop } from './dress-hand';
import { SMALL } from './dress-small';

const CANE = '#c9a262';
/** The things that stand on the floor along the walls. */
export const FLOOR: Record<string, Prop> = {
  ...SMALL,
  filter: { w: 0.42, h: 1.08, d: 0.42, t: 90, n: 1.2, kin: 'water', draw: ({ s }) => { stool(s, 0, 0.21, 0.42); s.model('purifier', 0, 0.42, 0.23).model('tumbler', 0.13, 0.42, 0.32); } },
  inverter: { w: 0.62, h: 0.66, d: 0.36, t: 20, n: 1.2, draw: ({ s, r }) => { big(s, 'inverter', '#2c2e32', 0, 0, 0.18, 0, pick(r, ['#c8362c', '#2d6aa8', '#3f8a52'])); } },
  fan: { w: 0.48, h: 0.96, d: 0.42, t: 90, n: 1.1, kin: 'fan', draw: ({ s, r }) => { stool(s, 0, 0.2, 0.44); s.model('fan-table', 0, 0.44, 0.19, (r() - 0.5) * 0.5, pick(r, ['#2d6aa8', '#e8e2d2', '#3f8a52', '#a8283a'])); } },
  crates: { w: 0.56, h: 1.1, d: 0.38, t: 60, only: 'food grain fuel mobile gift cycle photo', draw: ({ s, r }) => {
    for (let k = 0; k < 3; k++) big(s, 'crate', '#b8503a', (k % 2) * 0.012, k * 0.29, 0.19, (k - 1) * 0.03);
    for (let i = 0; i < 10; i++) if (r() > 0.15) s.model(`soda${Math.floor(r() * 3)}`, ((i % 5) - 2) * 0.092, 0.64, 0.12 + Math.floor(i / 5) * 0.13, i);
  } },
  cartons: { w: 0.6, h: 1.1, d: 0.48, t: 40, n: 1.3, not: 'jewel food', draw: ({ s, r }) => {
    const from = Math.floor(r() * 4);
    s.afar(() => s.box(0.54, 0.4, 0.4, '#c9a06a', 0, 0.2, 0.24).box(0.44, 0.64, 0.34, '#b98f5a', 0, 0.72, 0.23));
    s.fit(`box${from}`, 0, 0, 0.24, 0.55, 0.4, 0.42).fit(`box${(from + 1) % 4}`, 0.01, 0.4, 0.23, 0.48, 0.35, 0.38, 0.06).fit(`box${(from + 2) % 4}`, -0.01, 0.75, 0.23, 0.4, 0.28, 0.33, -0.1);
  } },
  bundles: { w: 1, h: 0.9, d: 0.5, t: 60, only: 'cloth furniture', draw: ({ s, r }) => { big(s, 'roll', '#a88a5a', 0, 0, 0.25, 0, pick(r, CLOTHS)); s.model('roll', 0.02, 0.42, 0.25, 0.05, pick(r, CLOTHS), 0.9); } },
  woven: { w: 1, h: 0.74, d: 0.4, t: 60, only: 'grain chai dhaba sweets', n: 1.6, draw: ({ s, r }) => { for (const e of [-1, 1]) big(s, `woven${Math.floor(r() * 3)}`, '#d8d0b8', e * 0.24, 0, 0.18, e * 0.1); } },
  sewing: { w: 1.04, h: 1.1, d: 0.5, t: 20, only: 'tailor clothes saree gift', draw: ({ s }) => { big(s, 'sewing', '#6d4a30', 0, 0, 0.24); } },
  matka: { w: 0.44, h: 0.92, d: 0.44, t: 90, only: 'food grain rough cloth barber books', n: 1.2, kin: 'water', draw: ({ s }) => { stool(s, 0, 0.22, 0.4); s.model('matka', 0, 0.4, 0.22, 1).model('tumbler', 0.02, 0.785, 0.22); } },
  cooler: { w: 0.64, h: 1.06, d: 0.56, t: 20, n: 0.9, kin: 'cooler', draw: ({ s, r }) => { const c = pick(r, ['#8fa8b4', '#b8bcb0', '#7f94a8', '#e8e2d2']); big(s, 'cooler', c, 0, 0, 0.29, 0, c); } },
  plant: { w: 0.56, h: 1.14, d: 0.52, t: 20, n: 1.8, kin: 'plant', draw: ({ s, r }) => { const tall = r() < 0.5; s.model(tall ? 'plant-tall' : 'plant-bushy', 0, 0, 0.26, r() * 6, '', tall ? 1.05 : 1); } },
  trunks: { w: 0.92, h: 0.92, d: 0.52, t: 60, only: 'food grain cloth rough', draw: ({ s, r }) => {
    big(s, 'trunk', '#4a6a7a', 0, 0, 0.27, 0, pick(r, ['#2f5f7a', '#3f6b4a', '#7a2f3a'])); s.model('trunk', 0.02, 0.41, 0.25, 0.04, pick(r, ['#8a5a3a', '#4a5a78', '#2f6b52']), 0.8);
    for (let k = 0; k < 3; k++) s.fit('fold', 0.02, 0.735 + k * 0.055, 0.25, 0.5, 0.055, 0.32, k * 0.04, pick(r, CLOTHS));
  } },
  heater: { w: 0.56, h: 0.32, d: 0.3, t: 20, not: 'fuel dhaba bakery', n: 0.8, kin: 'heat', draw: (o) => {
    o.s.model('heater', 0, 0, 0.12, 0, pick(o.r, ['#a8283a', '#c3c8cb', '#2d6aa8']));
    for (const y of [0.13, 0.205]) o.lit.rod(0.009, 0.36, '#ff7a35', 0, y, 0.155, 8, 1, 0, HALF);
    o.warm(0, 0.35, 0.4, 3);
  } },
  brazier: { w: 0.5, h: 0.5, d: 0.5, t: 60, only: 'food grain rough barber tailor', n: 1.3, kin: 'heat', draw: (o) => {
    const { s, r } = o; s.model('chulha', 0, 0, 0.25);
    for (let i = 0; i < 12; i++) { const [a, k] = [i * 2.4, 0.09 * Math.sqrt((i + 0.5) / 12)]; s.model('coal', Math.cos(a) * k, 0.25, 0.25 + Math.sin(a) * k, r() * 6, '', 0.8, r()); }
    for (let i = 0; i < 5; i++) o.lit.ball(0.014, i % 2 ? '#e8501e' : '#ff8a3a', Math.cos(i * 1.3) * 0.05, 0.255, 0.25 + Math.sin(i * 1.3) * 0.05);
    smoke(o, 0, 0.32, 0.25, 0.9, 1.6); o.warm(0, 0.5, 0.35, 3.5);
  } },
  genset: { w: 0.8, h: 0.58, d: 0.54, t: 20, not: 'jewel food cloth', n: 0.7, draw: ({ s }) => { big(s, 'genset', '#b8902c', 0, 0, 0.27); } },
  gas: { w: 0.64, h: 0.6, d: 0.42, t: 20, only: 'food', n: 1.6, draw: ({ s }) => { big(s, 'cylinder', '#b82a26', 0, 0, 0.2); } },
  drum: { w: 0.6, h: 0.9, d: 0.6, t: 20, not: 'jewel photo gift books saree show', draw: ({ s, r }) => { const c = pick(r, ['#2d6aa8', '#2d6aa8', '#1f7a6a', '#3a3f44']); big(s, 'drum', c, 0, 0, 0.29, r() * 6, c, 1.2).model('jug', 0.02, 0.755, 0.29, 1, pick(r, BRIGHT), 0.55); } },
  freezer: { w: 1.14, h: 0.9, d: 0.66, t: 20, only: 'food grain fuel gift medicine', n: 0.9, kin: 'freezer', draw: ({ s, r }) => { big(s, 'freezer', '#d8dcdc', 0, 0, 0.33, 0, pick(r, ['#2d6aa8', '#c8362c', '#1f8f95'])); } },
  chairs: { w: 0.64, h: 1.3, d: 0.62, t: 40, only: 'food fuel barber tailor medicine mobile gift furniture mart', draw: ({ s, r }) => {
    const one = pick(r, ['#c8362c', '#2d6aa8', '#3f8a52', '#e8e2d2', '#7a3a22']);
    s.afar(() => s.box(0.46, 1.1, 0.46, one, 0, 0.62, 0.32));
    for (let k = 0; k < 6; k++) s.model('chair-plastic', 0, k * 0.085, 0.3 + k * 0.004, 0, one, 0.95);
  } },
  weigh: { w: 0.6, h: 1.18, d: 0.66, t: 20, only: 'grain hardware mart sweets', n: 0.9, draw: ({ s }) => { big(s, 'weigher', '#5f7f9a', 0, 0, 0.3); } },
  carrom: { w: 0.8, h: 0.72, d: 0.8, t: 90, only: 'food barber cycle tyre photo mobile fuel gift', n: 0.9, draw: ({ s }) => { table(s, 0, 0.4, 0.6, 0.6, '#7a5233', 0.6); s.model('carrom', 0, 0.62, 0.4); } },
  chess: { w: 0.6, h: 0.72, d: 0.6, t: 90, only: 'fine barber chai', n: 0.7, draw: ({ s }) => { table(s, 0, 0.3, 0.54, 0.54, '#5d3f28', 0.55); s.model('chess', 0, 0.57, 0.3); } },
  rocker: { w: 0.92, h: 0.82, d: 0.34, t: 20, only: 'clothes gift mart photo shoes furniture', draw: ({ s, r }) => { s.model('rocker', 0, 0, 0.17, 0, pick(r, ['#c8362c', '#e8e2d2', '#2d6aa8', '#8f5a32'])); } },
  sacks: { w: 0.96, h: 0.64, d: 0.46, t: 400, only: 'kirana mill mart dhaba chai diner', draw: ({ s }) => { for (const [x, c] of [[-0.23, '#f0e8d0'], [0.23, '#d8a040']] as const) sack(s, x, 0.23, 0.2, 0.48, c); } },
  telly: { w: 0.98, h: 1.2, d: 0.42, t: 60, not: 'electronics rough', n: 1.3, kin: 'tv', draw: (o) => {
    big(o.s, 'drawers', '#6d4a30', 0, 0, 0.2, 0, '', [1.3, 1, 1.1]); o.s.model('tv-flat', 0, 0.55, 0.2, 0, '', 0.94);
    film(o, 0, 0.88, 0.235, 0.86);
  } },
  papers: { w: 0.46, h: 0.5, d: 0.4, t: 20, only: 'books barber medicine kirana chai photo tailor', draw: ({ s, r }) => { for (let k = 0; k < 6; k++) s.model('papers', 0, k * 0.07, 0.19, (r() - 0.5) * 0.14, '', 1.2); } },
  volumes: { w: 0.8, h: 0.62, d: 0.32, t: 20, only: 'books medicine photo', n: 1.2, draw: ({ s, r }) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) s.model(`bookpile${Math.floor(r() * 4)}`, (i - 1) * 0.24, k * 0.125, 0.16, (r() - 0.5) * 0.3); } },
  ironing: { w: 1.12, h: 1.04, d: 0.46, t: 60, only: 'tailor clothes saree', n: 1.6, draw: ({ s, r }) => {
    s.afar(() => s.box(1, 0.04, 0.38, '#c8b89a', 0, 0.87, 0.23)).model('ironing', 0, 0, 0.23, 0, pick(r, ['#e8d8b0', '#2d6aa8', '#c4577f'])).model('iron', 0.24, 0.89, 0.22, 0.6, '#2d4a78');
    for (let k = 0; k < 4; k++) s.fit('shirt-folded', -0.24, 0.89 + k * 0.045, 0.22, 0.24, 0.05, 0.3, (r() - 0.5) * 0.1, pick(r, CLOTHS));
  } },
  bags: { w: 0.72, h: 0.7, d: 0.5, t: 40, only: 'hardware', n: 2, draw: ({ s }) => { s.afar(() => s.box(0.64, 0.66, 0.42, '#b8b0a0', 0, 0.33, 0.25)); for (let k = 0; k < 4; k++) s.model('cement', (k % 2) * 0.03, k * 0.165, 0.25, (k % 2) * 0.06); } },
  bicycle: { w: 1.84, h: 1.04, d: 0.6, t: 20, not: 'jewel cycle show', n: 1.4, draw: ({ s, r }) => { s.model('bicycle', 0, 0, 0.3, r() < 0.5 ? HALF : -HALF, pick(r, ['#23262a', '#2d6aa8', '#a8283a', '#3f7a5a'])); } },
  scooties: { w: 0.62, h: 0.8, d: 1.04, t: 20, only: 'cycle gift', n: 0.9, draw: ({ s, r }) => { s.model('cycle-kid', 0, 0, 0.53, 0.1, pick(r, BRIGHT)); } },
  ladder: { w: 0.86, h: 2.3, d: 0.6, t: 60, only: 'rough electronics mart books grain', n: 0.8, draw: ({ s }) => { s.model('ladder-steel', 0, 0, 0.5, 0, '', 0.87, -0.17); } },
  steps: { w: 1.24, h: 1.74, d: 0.66, t: 20, only: 'hardware furniture utensils mart', n: 0.7, draw: ({ s }) => { s.model('ladder-wood', 0, 0, 0.33); } },
  brooms: { w: 0.7, h: 1.36, d: 0.44, t: 20, n: 1.2, draw: ({ s, r }) => { s.model('broom', -0.12, 0, 0.3, 0, '', 0.98, -0.1).model('bucket-new', 0.17, 0, 0.2, 1, pick(r, BRIGHT)); } },
  umbrellas: { w: 0.36, h: 0.98, d: 0.36, t: 30, not: 'rough', draw: ({ s, r }) => {
    s.model('claypot-plant', 0, 0, 0.18, 0, '', [0.85, 1.3, 0.85]);
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; s.model('brolly-shut', Math.cos(a) * 0.08, 0.92, 0.18 + Math.sin(a) * 0.08, a, pick(r, ['#1d1d1f', '#a8283a', '#2b3560', '#3f7a5a', '#8c3f86']), 0.98, -Math.sin(a) * 0.06, Math.cos(a) * -0.06); }
  } },
  safe: { w: 0.66, h: 1.12, d: 0.66, t: 20, only: 'jewel saree mobile medicine kirana show electronics furniture', draw: ({ s }) => { big(s, 'safe', '#4f5f56', 0, 0, 0.36); tower(s, 'ledger', 0.03, 1, 0.33, 3, 0.03); } },
  almirah: { w: 0.98, h: 2.2, d: 0.58, t: 40, only: 'cloth furniture photo books mart tailor jewel', n: 1.2, draw: ({ s, r }) => {
    const c = pick(r, ['#5f7a6a', '#8a6a5a', '#5a6f8a', '#a89a7a']); big(s, r() < 0.4 ? 'almirah-mirror' : 'almirah', c, 0, 0, 0.3, 0, c);
    s.fit(`box${Math.floor(r() * 4)}`, -0.2, 1.9, 0.27, 0.42, 0.26, 0.34, 0.05).fit(`box${Math.floor(r() * 4)}`, 0.24, 1.9, 0.27, 0.34, 0.2, 0.3, -0.08);
  } },
  cupboard: { w: 1.1, h: 2, d: 0.62, t: 20, only: 'furniture saree tailor books photo jewel', n: 0.9, draw: ({ s }) => { big(s, 'cupboard', '#6d4a30', 0, 0, 0.33); } },
  fridge: { w: 0.64, h: 2, d: 0.68, t: 20, only: 'food medicine kirana mart gift fuel', n: 1.1, draw: ({ s, r }) => { const c = pick(r, ['#a8283a', '#e8e6de', '#5f7f9a', '#8fa8a0']); big(s, 'fridge-home', c, 0, 0, 0.34, 0, c).model(`vase${Math.floor(r() * 3)}`, 0.1, 1.54, 0.3, r() * 6, pick(r, BRIGHT), 0.85); } },
  stove: { w: 0.72, h: 0.98, d: 0.48, t: 120, only: 'grain rough cloth photo electronics barber', draw: (o) => {
    const { s, r } = o; table(s, 0, 0.24, 0.68, 0.44, pick(r, WOOD), 0.6);
    s.model('stove', -0.08, 0.62, 0.22, 0.2).model('kettle', -0.08, 0.78, 0.22, 0.5, '', 0.72);
    for (const [x, z] of [[0.22, 0.34], [0.27, 0.25], [0.2, 0.18]]) s.model('tumbler', x, 0.62, z);
    smoke(o, -0.08, 0.98, 0.22, 0.5, 1.3);
  } },
  tools: { w: 0.66, h: 0.62, d: 0.46, t: 20, only: 'rough electronics mobile fuel', n: 1.4, draw: ({ s, r }) => { s.model('toolbox', -0.12, 0, 0.2, HALF, pick(r, ['#c8362c', '#2d6aa8', '#e2a72e']), 1.1).model('footpump', 0.22, 0, 0.18, 0.4, pick(r, BRIGHT)); } },
  pumpkins: { w: 0.86, h: 0.46, d: 0.52, t: 20, only: 'grain dhaba diner', n: 1.4, draw: ({ s, r }) => {
    s.fit('jute-square', 0, -0.05, 0.26, 0.8, 0.08, 0.5);
    for (const [x, z, k, y] of [[-0.24, 0.18, 1, 0], [0.08, 0.17, 0.9, 0], [0.31, 0.3, 0.75, 0], [-0.04, 0.38, 0.8, 0], [-0.07, 0.26, 0.7, 0.14]]) s.model('pumpkin', x, y + 0.01, z, r() * 6, pick(r, ['#d9822a', '#c8702a', '#8a9a3a', '#e09a3a']), k);
  } },
  poles: { w: 0.42, h: 2.32, d: 0.36, t: 400, only: 'hardware furniture tyre mill cycle kirana', n: 0.9, draw: ({ s }) => {
    for (let i = 0; i < 8; i++) { const [x, z] = [(i - 3.5) * 0.045, 0.1 + (i % 3) * 0.05]; const [L, a, b] = [2.26 - (i % 3) * 0.08, -0.05, (i - 3.5) * 0.008]; s.rod(0.021, L, i % 2 ? CANE : '#a8a85a', x, L / 2, z + 0.03, 10, 0.85, a, b); for (let k = 1; k < 6; k++) s.rod(0.0225, 0.012, '#8a7a44', x - Math.sin(b) * (k * 0.38 - L / 2), k * 0.38, z + 0.03 + Math.sin(a) * (k * 0.38 - L / 2), 10); }
  } },
  charpai: { w: 1, h: 1.96, d: 0.56, t: 20, only: 'chai dhaba mill tyre cycle kirana furniture', n: 1.3, draw: ({ s }) => { s.afar(() => s.box(0.9, 1.8, 0.06, '#c9b48a', 0, 0.96, 0.42)).model('charpai', 0, 0.96, 0.04, 0, '', 1, HALF); } },
  speakers: { w: 0.84, h: 1.3, d: 0.42, t: 60, only: 'photo electronics mobile gift show', n: 1.2, draw: ({ s }) => {
    big(s, 'speaker', '#1f2124', -0.21, 0, 0.21, 0, '', 1.12); s.model('speaker', -0.21, 0.63, 0.21, 0, '', 1.12); big(s, 'speaker', '#1f2124', 0.21, 0, 0.21, 0, '', 1.12); s.model('radio', 0.21, 0.63, 0.22, -0.1, '', 0.85);
  } },
  water: { w: 0.62, h: 1.34, d: 0.46, t: 20, not: 'jewel grain rough', only: 'food medicine mobile show photo books fuel clothes electronics', n: 1.2, kin: 'water', draw: ({ s }) => { big(s, 'dispenser', '#e2e6e6', 0, 0, 0.26); } },
  copier: { w: 0.94, h: 1.3, d: 0.8, t: 20, only: 'books photo mobile electronics', n: 1.8, draw: ({ s }) => { big(s, 'copier', '#c8ccc8', 0.13, 0, 0.43); } },
  teddy: { w: 0.64, h: 1.12, d: 0.62, t: 40, only: 'gift clothes mart photo shoes bakery', n: 1.4, draw: ({ s, r }) => { s.model('chair-plastic', 0, 0, 0.3, 0, pick(r, ['#c8362c', '#2d6aa8', '#e8e2d2']), 0.95).model('bear', 0, 0.38, 0.33, 0, pick(r, ['#b5762f', '#e8d8c0', '#d98aa0', '#8a5a3a']), 2.3); } },
  sports: { w: 0.56, h: 0.92, d: 0.44, t: 40, only: 'gift books clothes mart shoes barber photo', n: 1.2, kin: 'sport', draw: ({ s, r }) => {
    s.model('hamper', -0.06, 0, 0.2, 0, pick(r, ['#c8362c', '#2d6aa8', '#c9a262'])).model('football', 0.2, 0, 0.32, 1, '', 0.9);
    for (let i = 0; i < 3; i++) s.model('bat', -0.12 + i * 0.07, 0.03, 0.17 + (i % 2) * 0.06, i * 0.5, '', 1, -0.08, (i - 1) * 0.1);
  } },
  tabla: { w: 0.74, h: 0.34, d: 0.44, t: 20, only: 'gift saree chai photo books electronics furniture barber', n: 0.7, kin: 'music', draw: ({ s, r }) => { s.fit('jute-square', 0, -0.055, 0.22, 0.72, 0.08, 0.42, 0, pick(r, CLOTHS)).model('tabla', 0, 0.01, 0.2); } },
  charkha: { w: 1.04, h: 1, d: 0.9, t: 20, only: 'tailor saree gift books furniture', n: 0.8, draw: ({ s }) => { s.model('charkha', 0, 0, 0.45, HALF); } },
  grandfather: { w: 0.58, h: 1.94, d: 0.4, t: 30, only: 'jewel saree furniture photo gift diner', n: 1, kin: 'clock', draw: ({ s }) => { big(s, 'clock-tall', '#5d3f28', 0, 0, -0.1); } },
  gramophone: { w: 0.66, h: 1.24, d: 0.5, t: 60, only: 'photo electronics gift furniture jewel saree barber', n: 0.8, draw: ({ s }) => { stool(s, 0, 0.25, 0.44); s.model('gramophone', -0.01, 0.44, 0.28); } },
  trolley: { w: 0.52, h: 1.18, d: 0.6, t: 20, only: 'hardware mill mart kirana tyre fuel furniture', n: 1, draw: ({ s, r }) => { s.model('handtruck', 0, 0, 0.3).fit(`box${Math.floor(r() * 4)}`, 0, 0.05, 0.36, 0.38, 0.28, 0.26); } },
  crutches: { w: 0.6, h: 1.24, d: 0.4, t: 20, only: 'medicine', n: 1.2, draw: ({ s }) => { s.model('crutches', -0.12, 0, 0.16, 0, '', 1, -0.06).model('crutches', 0.14, 0, 0.18, 0.2, '', 0.94, -0.08); } },
  wheelchair: { w: 0.74, h: 0.96, d: 0.96, t: 20, only: 'medicine', n: 1.2, draw: ({ s }) => { s.model('wheelchair', 0, 0, 0.48, 0.1); } },
  lounge: { w: 0.88, h: 1, d: 1, t: 20, only: 'fine show saree clothes barber', n: 0.9, draw: ({ s }) => { big(s, 'chair-lounge', '#8a6a4a', 0, 0, 0.5); } },
  cushions: { w: 0.88, h: 0.44, d: 0.44, t: 20, only: 'furniture saree gift clothes', n: 0.8, draw: ({ s, r }) => { s.model('cushions', 0, 0, 0.2, 0, pick(r, CLOTHS)); } },
  worklamp: { w: 0.34, h: 0.8, d: 0.34, t: 30, only: 'rough', n: 0.8, draw: ({ s }) => { s.model('lamp-work', 0, 0, 0.17, 0.3); } },
  baskets: { w: 0.96, h: 0.6, d: 0.44, t: 20, only: 'grain utensils gift dhaba sweets furniture', n: 1.1, kin: 'craft', draw: ({ s, r }) => { s.model('wicker-deep', -0.24, 0, 0.2, 0.2, '', 1.15).model('hamper', 0.23, 0, 0.21, 0, pick(r, [CANE, '#c8362c', '#3f8a52'])).model('hamper', 0.23, 0.17, 0.21, 0.1, pick(r, BRIGHT), 0.94); } },
  rack: { w: 0.92, h: 1.18, d: 0.38, t: 260, only: 'shoes saree clothes tailor barber medicine books', n: 1.1, draw: ({ s, r }) => {
    for (const x of [-0.42, 0.42]) for (const z of [0.03, 0.33]) s.rod(0.009, 1.1, STEEL, x, 0.55, z, 6);
    for (let k = 0; k < 4; k++) { const y = 0.12 + k * 0.29; s.box(0.86, 0.012, 0.31, STEEL, 0, y, 0.18); for (let i = 0; i < 4; i++) if (r() > 0.12) s.model(pick(r, ['pair-formal', 'pair-sport', 'pair-sandal', 'slippers', 'pair-heel']), (i - 1.5) * 0.21, y + 0.007, 0.18, (r() - 0.5) * 0.2, pick(r, ['#1d1b1a', '#7a4a28', '#b8322a', '#2d6aa8', '#e8e2d2'])); }
  } },
};
