import * as THREE from 'three';
import { canvas, scrap, texture } from '../city';
import { glow, Human, SPECS, type Look } from '../models';
import type { Play, Stage, Use, Vehicle } from '../play';
import { Scene } from '../street/props';
import { rng } from '../world';
import { aside, brisk, pass, settle } from './deal';
import { good, offer, thing, type Good } from './goods';
import { BRIGHT, pick, Stock, type R } from './stock';

type Kind = 'mat' | 'cart' | 'fruit' | 'tea' | 'paan' | 'golgappa' | 'litti' | 'balloon' | 'peanut';
export interface Stall { kind: Kind; x: number; z: number; h: number; seed: number; at: string }
interface Live { stall: Stall; group: THREE.Group; goods: THREE.Object3D[]; seller: Human; others: Human[]; bulb: THREE.Object3D; use: Use; undo: () => void; open: boolean }

const VEG = ['aloo', 'pyaz', 'tamatar', 'gobhi', 'palak', 'baingan', 'matar', 'mooli'];
const FRUIT = ['kela', 'seb', 'santra', 'amrud', 'papita'];
/** Half size of the ground each stall takes. */
const SIZE: Record<Kind, number> = { mat: 1.35, cart: 1.15, fruit: 1.15, tea: 1.3, paan: 0.95, golgappa: 1, litti: 1.2, balloon: 0.45, peanut: 0.6 };
const SELLS: Record<Kind, { goods: string[]; hello: [string, string]; label: [string, string]; bargain?: boolean }> = {
  mat: { goods: VEG, hello: ['Fresh from the field this morning!', 'सुबह खेत से आई है, ताज़ी है!'], label: ['Buy vegetables', 'सब्ज़ी लीजिए'], bargain: true },
  cart: { goods: VEG, hello: ['Take a look, no need to buy!', 'देख तो लीजिए, देखने का पैसा नहीं!'], label: ['Buy vegetables', 'सब्ज़ी लीजिए'], bargain: true },
  fruit: { goods: FRUIT, hello: ['Sweet as sugar!', 'एकदम मीठा है, चख के देखिए!'], label: ['Buy fruit', 'फल लीजिए'], bargain: true },
  tea: { goods: ['chai', 'adrak', 'biscuit', 'samosa'], hello: ['One hot tea?', 'एक गरम चाय?'], label: ['Tea', 'चाय पीजिए'] },
  paan: { goods: ['paan', 'toffee', 'match', 'namkeen', 'paper'], hello: ['Sweet or plain?', 'मीठा लगाएँ?'], label: ['Paan and small things', 'पान-टॉफ़ी लीजिए'] },
  golgappa: { goods: ['golgappa', 'chaat', 'samosa'], hello: ['Very spicy or mild?', 'तीखा कि मीठा?'], label: ['Golgappa', 'गोलगप्पा खाइए'] },
  litti: { goods: ['litti', 'dhuska', 'pakora', 'chai'], hello: ['Straight from the coals!', 'सीधे अंगीठी से!'], label: ['Litti and chokha', 'लिट्टी-चोखा खाइए'] },
  balloon: { goods: ['balloon', 'toycar', 'doll'], hello: ['Which colour, brother?', 'कौन-सा रंग वाला भैया?'], label: ['Balloons and toys', 'गुब्बारा लीजिए'], bargain: true },
  peanut: { goods: ['peanut', 'chana'], hello: ['Warm peanuts for a cold day!', 'ठंड में गरम मूंगफली!'], label: ['Roasted peanuts', 'मूंगफली लीजिए'] },
};
const HOURS: Record<Kind, [number, number]> = { mat: [6, 19], cart: [6, 19], fruit: [7, 20], tea: [6, 21], paan: [7, 22], golgappa: [11, 20], litti: [8, 21], balloon: [9, 18], peanut: [10, 21] };

/** Free ground: nothing solid, off every road, and clear of doors. */
export function free(play: Play, x: number, z: number, r: number): boolean {
  const { world } = play;
  if (world.push(x, z, r).hit) return false;
  const n = world.nearest(x, z, 24);
  if (n && n.dist < n.road.w / 2 + r * 0.82 + 0.1) return false;
  if (Math.hypot(x - play.me.x, z - play.me.z) < r + 3 || play.vehicles.some((v) => !v.ai && Math.hypot(v.x - x, v.z - z) < SPECS[v.kind].L + r + 0.8)) return false;
  return !world.raw.places.some((p) => Math.hypot(p.dx - x, p.dz - z) < r + 0.9);
}

/** Picks free spots around a real place, nearest first, facing the street or the lane between the rows. */
function lay(play: Play, at: string, cx: number, cz: number, reach: number, kinds: Kind[], out: Stall[]): void {
  const spots: [number, number, number][] = [];
  for (let a = -reach; a <= reach; a += 1) for (let b = -reach; b <= reach; b += 1) { const d = Math.hypot(a, b); if (d <= reach) spots.push([cx + a, cz + b, d]); }
  spots.sort((p, q) => p[2] - q[2]);
  const { world } = play;
  const rows = at === 'mandi' || at === 'hatia';
  const face = (x: number, z: number): number | null => {
    if (rows) return Math.floor((z - cz + 400) / 4.4) % 2 ? 0 : Math.PI;
    const n = world.nearest(x, z, 60);
    return n && n.dist < n.road.w / 2 + 14 ? Math.atan2(n.x - x, -(n.z - z)) : null;
  };
  kinds.forEach((kind, i) => {
    const r = SIZE[kind];
    const hit = spots.find(([x, z]) => {
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < SIZE[o.kind] + r + 0.75) || !free(play, x, z, r)) return false;
      const h = face(x, z);
      if (h === null) return false;
      const [bx, bz] = [x + Math.sin(h) * (r + 0.35), z - Math.cos(h) * (r + 0.35)];
      return !world.push(bx, bz, 0.34).hit && !out.some((o) => Math.hypot(o.x - bx, o.z - bz) < SIZE[o.kind] + 0.3);
    });
    if (!hit) return;
    out.push({ kind, x: hit[0], z: hit[1], h: face(hit[0], hit[1]) ?? 0, seed: Math.abs(Math.round(cx * 7 + cz * 13)) + i * 101 + 7, at });
  });
}

const PAINTS = ['#2f6b8a', '#3f7f5a', '#a8432f', '#c98f2c', '#5f8fa8', '#8a3d5a'];
const SHEETS = ['#2f6fb5', '#2f6fb5', '#d9782a', '#3a8060', '#c9b27a', '#4f7fa8'];
const CLOTH = ['#b8402f', '#c98a24', '#2f6f8a', '#4f7f4a', '#7f3f6f', '#b8a078'];
const PLASTIC = ['#b8352c', '#2a5fa0', '#d9a92f', '#2f7f5a', '#c7cbd0'];
const HEAPS: [string, number][] = [['heap-potato', 0], ['heap-onion', 0], ['heap-tomato', 0], ['row-cauliflower', 1], ['bank-spinach', 1], ['row-aubergine', 1], ['heap-pea', 0], ['bank-radish', 1], ['heap-chilli', 0], ['pile-gourd', 1], ['pile-carrot', 1], ['heap-ginger', 0]];
const mixed = <T,>(r: R, a: readonly T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** A heap of vegetables or fruit, lying loose, on jute or in a basket. */
function heap(s: Scene, r: R, [name, flat]: [string, number], x: number, y: number, z: number, on: 'jute' | 'basket' | 'none', size = 1): void {
  const turn = (r() - 0.5) * 0.5;
  if (on === 'basket' && !flat) s.put(r() < 0.6 ? 'basket' : 'basket-wide', x, y, z, r() * 6, '', size).put(name, x, y + 0.05 * size, z, r() * 6, '', size * 0.9);
  else {
    if (on !== 'none') s.put('jute-square', x, y, z, turn, '', size * 0.95);
    s.put(name, x, y + (on === 'none' ? 0 : 0.012), z, flat ? turn * 0.6 : r() * 6, '', size * 0.96);
  }
}
/** A cart: its bed, its wheels, and now and then bricks that keep it from rolling. */
function cart(b: Scene, r: R, wide = 1, bed = r() < 0.6 ? 'deck-plank' : 'deck-tin'): void {
  b.put(bed, 0, 0, 0, 0, pick(r, PAINTS), [wide, 1, 1]);
  const wheels = r() < 0.7 ? 'axle-spoke' : 'axle-solid';
  for (const x of [-1, 1]) b.put(wheels, x * 0.56 * wide, 0, 0, (r() - 0.5) * 0.04, pick(r, PLASTIC));
  if (r() < 0.6) b.put('brick', -0.56 * wide - (wheels === 'axle-spoke' ? 0.36 : 0.27), 0, 0.5, 1.4).put('brick', 0.56 * wide + (wheels === 'axle-spoke' ? 0.36 : 0.27), 0, -0.52, 1.7);
}
function roof(b: Scene, r: R, w = 1, d = 1): void {
  const kind = pick(r, ['tarp', 'tarp', 'lean', 'ridge']);
  b.put(`roof-${kind}`, 0, 0, 0, 0, pick(r, kind === 'ridge' ? CLOTH : SHEETS), [w * (r() < 0.5 ? -1 : 1), 1, d]);
}
/** Beam scales under a tripod of sticks. */
function tripod(s: Scene, x: number, z: number): void {
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; s.put('pole', x + Math.sin(a) * 0.3, 0, z + Math.cos(a) * 0.3, a, '', [0.6, 0.35, 0.6], -0.37); }
  s.put('balance', x, 0.12, z, 0.3).put('weights', x + 0.2, 0.02, z - 0.16, 1);
}
/** Puts a thin line from one point to another. */
function line(s: Scene, a: [number, number, number], b: [number, number, number], r = 0.05): void {
  const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  s.put('pole', ...a, Math.atan2(x, z), '', [r, Math.hypot(x, y, z) / 2.3, r], Math.atan2(Math.hypot(x, z), y));
}

/** Draws what stays all night and what is packed away in the evening. */
const DRAW: Record<Kind, (base: Scene, ware: Scene, r: R, shine: Stock) => void> = {
  mat(b, s, r) {
    if (r() < 0.72) roof(b, r, 1.02, 1);
    const jute = r() < 0.5;
    s.put(jute ? 'sheet-jute' : 'sheet-poly', 0, 0.004, -0.22, r() < 0.5 ? 0 : Math.PI, pick(r, SHEETS));
    const goods = mixed(r, HEAPS);
    const plan = Math.floor(r() * 3);
    if (plan === 0) for (let i = 0; i < 6; i++) heap(s, r, goods[i], ((i % 3) - 1) * 0.68, 0.02, -0.6 + Math.floor(i / 3) * 0.56, i % 4 === 1 ? 'basket' : jute ? 'none' : 'jute', 1);
    else if (plan === 1) {
      for (let i = 0; i < 4; i++) heap(s, r, goods[i], -0.86 + i * 0.57, 0.02, -0.62 + Math.abs(i - 1.5) * 0.08, i % 2 ? 'basket' : 'none', 0.95);
      for (const [x, k] of [[-0.88, 'heap-potato'], [0.86, 'heap-onion']] as [number, string][]) s.put('sack-open', x, 0, 0.06, r() * 6).put(k, x, 0.36, 0.06, r() * 6, '', 0.86);
      heap(s, r, goods[4], -0.3, 0.02, -0.08, 'jute', 0.8);
    } else {
      for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6; heap(s, r, goods[i], Math.sin(a) * 0.95, 0.02, 0.3 - Math.cos(a) * 0.92, i % 2 ? 'jute' : 'basket', 0.98); }
      s.put('crate', -0.95, 0, 0.52, 0.2, '', 0.8).put('greens', -0.95, 0.24, 0.52, 0.8);
    }
    if (r() < 0.6) tripod(s, 0.62, 0.42); else s.put('digital', 0.55, 0.02, 0.28, 0.1, '#cfd2d4');
    s.put('sack-full', -0.62, 0, 0.86, r() * 6).put('cashbox', -0.36, 0.02, 0.42, 0.2, pick(r, PLASTIC), 0.8);
    if (r() < 0.5) s.put('sack-full', -1.05, 0, 0.82, r() * 6, '', [1, 0.85, 1]);
  },
  cart(b, s, r) {
    cart(b, r);
    const cover = Math.floor(r() * 3);
    if (cover === 0) b.put(r() < 0.5 ? 'canopy-cloth' : 'canopy-tin', 0, 0.83, 0, 0, pick(r, CLOTH));
    if (cover === 1) b.put('umbrella', 0.25, 0, 0.62, r(), pick(r, CLOTH));
    const goods = mixed(r, HEAPS);
    const three = r() < 0.6;
    for (let i = 0; i < 6; i++) heap(s, r, goods[i], three ? ((i % 3) - 1) * 0.56 : [-0.6, -0.12, 0.3, 0.64, -0.38, 0.12][i], 0.835, three ? (i < 3 ? -0.2 : 0.22) : i < 4 ? -0.2 : 0.22, i % 3 === 1 ? 'basket' : 'none', i % 3 === 1 ? 0.84 : 0.98);
    if (cover === 0) s.put('balance', 0.46, 1.62, 0.36, 0.2);
    else s.put('digital', 0.66, 0.835, 0.3, 0.1, '#cfd2d4', 0.9);
    s.put('jute-square', -0.2, 0.36, 0.05, 0.4, '', [1.2, 1, 1]).put(r() < 0.5 ? 'sack-full' : 'crate', -0.15, 0, 0.2, r(), '', 0.72).put('weights', 0.6, 0.835, 0.02, 0.4);
    if (r() < 0.45) b.put('skirt-plain', 0, 0.42, -0.5, 0, pick(r, PAINTS));
    if (r() < 0.5) s.put('wicker', 0.95, 0, 0.55, r() * 6, '', 0.9);
  },
  fruit(b, s, r) {
    cart(b, r);
    b.put('skirt-fruit', 0, 0.42, -0.5, 0, pick(r, PAINTS)).put(r() < 0.6 ? 'canopy-cloth' : 'canopy-tin', 0, 0.83, 0, 0, pick(r, CLOTH));
    const goods = mixed(r, ['heap-apple', 'heap-orange', 'heap-guava', 'heap-pomegranate']);
    for (let i = 0; i < 4; i++) s.put('basket', -0.63 + i * 0.42, 0.83, -0.24, i, '', [0.72, 0.8, 0.72]).put(goods[i], -0.63 + i * 0.42, 0.875, -0.24, r() * 6, '', 0.95);
    for (const x of [-0.5, 0.08]) s.put('tub', x, 0.83, 0.2, Math.PI / 2 * (r() < 0.5 ? 0 : 0), pick(r, PLASTIC), [1, 0.62, 0.8]);
    s.put('pile-papaya', -0.5, 0.9, 0.2, 0, '', 0.9).put(goods[(1 + Math.floor(r() * 3)) % 4], 0.08, 0.93, 0.2, 1, '', 1).put('bank-banana', 0.58, 0.83, 0.2, 0.2, '', 0.62);
    const hang = 3 + Math.floor(r() * 3);
    for (let i = 0; i < hang; i++) { const x = -0.62 + (i * 1.24) / (hang - 1); line(s, [x, 1.96, -0.4], [x, 2.09, -0.43]); s.put('bananas', x, 1.77, -0.4, 0.5 + r() * 2, '', 0.95, 0.2, 0.2); }
    s.put('papers', 0.72, 0.83, -0.06, 0.4, '', 0.7);
    if (r() < 0.6) s.put('balance', 0.3, 1.62, 0.36, 0.3); else s.put('digital', 0.4, 0.835, 0.36, 0, '#cfd2d4', 0.8);
  },
  tea(b, s, r, g) {
    roof(b, r, 0.96, 0.95);
    const brick = r() < 0.45;
    b.put(brick ? 'counter-brick' : 'counter-wood', 0, 0, 0.09, 0, pick(r, PAINTS)).put('bench', -0.65, 0.0, -0.85, 0);
    b.put('skirt-tea', 0, brick ? 0.36 : 0.3, brick ? -0.335 : -0.29, 0, pick(r, ['#8c1d18', '#1f6b3f', '#234a86']), [0.86, 1, 1]);
    if (r() < 0.6) b.put('stool', 0.85, 0, -0.88, r() * 6, pick(r, PLASTIC)); else b.put('bench', 1.02, 0, -0.62, 1.4, '', [0.75, 0.95, 1]);
    const y = 0.848;
    if (r() < 0.6) { s.put('stove', 0.42, y, 0.06, 0).put(r() < 0.5 ? 'kettle' : 'saucepan', 0.42, y + 0.158, 0.06, 0.4); s.put('cylinder', 0.95, 0, 0.36, 2.4); g.rod(0.05, 0.022, '#4aa8ff', 0.42, y + 0.148, 0.06, 10); }
    else { s.put('chulha', 0.42, y, 0.08, 0).put('kettle', 0.42, y + 0.27, 0.08, 0.5); g.rod(0.12, 0.05, '#ff7a2a', 0.42, y + 0.18, 0.08, 10); }
    s.put('kulhads', -0.42, y, -0.1, 0.05, '', 0.88);
    for (let i = 0; i < 3; i++) s.put(i % 2 ? 'jar-toffee' : 'jar-rusk', -0.6 + i * 0.19, y, 0.2, i, pick(r, PLASTIC), 0.95);
    for (let i = 0; i < 6; i++) s.put('tumbler', 0.02 + (i % 3) * 0.075, y, 0.12 + Math.floor(i / 3) * 0.08, i);
    s.put('drum', -0.98, 0, 0.42, 1, pick(r, ['#2d5fa0', '#2d5fa0', '#3a7f8a'])).put('bucket', 0.66, 0, 0.56, 1, pick(r, PLASTIC));
    if (r() < 0.6) for (let i = 0; i < 4; i++) s.put(`sachets${i}`, -0.95 + i * 0.16, 2.0, -0.72, 0.1);
    else s.put('kulhad-tower', 0.66, y, -0.12).put('kulhad-tower', 0.66, y, -0.03, 2, '', [1, 0.7, 1]);
  },
  paan(b, s, r, g) {
    b.put(r() < 0.55 ? 'gumti-wood' : 'gumti-tin', 0, 0, 0, 0, pick(r, ['#2f7a4a', '#1f6f8a', '#a8362c', '#c9a02c', '#3f5f9a']));
    for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) s.put(`packet${Math.floor((r() * 8 + i) % 8)}`, -0.5 + i * 0.165, 1.129 + k * 0.32, 0.33, (r() - 0.5) * 0.3, '', [0.95, 0.95 + r() * 0.2, 1]);
    const strips = 6 + Math.floor(r() * 3);
    for (let i = 0; i < strips; i++) s.put(`sachets${(i + Math.floor(r() * 2)) % 4}`, -0.57 + (i * 1.14) / (strips - 1), 1.84, -0.46, (r() - 0.5) * 0.4, '', [1, 0.55 + (i === 0 || i === strips - 1 ? 0.35 : r() * 0.12), 1]);
    s.put('paan', 0.12, 0.742, -0.3, Math.PI).put('jar-toffee', 0.52, 0.742, -0.3, 1, pick(r, PLASTIC), 0.9).put('jar-rusk', 0.53, 0.742, -0.08, 2, pick(r, PLASTIC), 0.9).put('brasspot', -0.5, 0.742, -0.02, 1, '', 0.7).put('papers', -0.5, 0.742, 0.24, 0.2, '', 0.8);
    if (r() < 0.5) s.put('matka', 0.88, 0, -0.1, 1); else s.put('crate', 0.86, 0, 0.05, 0.1, '', 0.95).put('bucket', 0.86, 0.29, 0.05, 1, pick(r, PLASTIC), 0.8);
    g.ball(0.035, '#fff3c0', 0, 1.86, -0.1);
  },
  golgappa(b, s, r, g) {
    cart(b, r, 0.88);
    b.put('skirt-chaat', 0, 0.42, -0.5, 0, pick(r, ['#b3201a', '#c98f1c', '#8a2f5a']), [0.98, 1, 1]);
    const side = r() < 0.5 ? 1 : -1;
    s.put('showcase', -0.37 * side, 0.835, -0.03).put('heap-puri', -0.37 * side, 0.855, -0.03, r() * 6).put('heap-puri', -0.37 * side, 1.27, -0.03, r() * 6, '', [0.95, 0.8, 0.95]);
    s.put('matka', 0.24 * side, 0.835, 0.1, 1, '', 0.85).put('steelpot', 0.56 * side, 0.835, -0.16, 1, '', 0.95).put('donas', 0.2 * side, 0.835, -0.26).put('donas', 0.36 * side, 0.835, -0.33, 1, '', 0.9);
    s.put('basket', 0.58 * side, 0.835, 0.22, 0, '', 0.6).put('heap-potato', 0.58 * side, 0.86, 0.22, 0, '', 0.55);
    if (r() < 0.6) b.put('umbrella', 0.1, 0, 0.55, r(), pick(r, CLOTH)); else b.put('canopy-cloth', 0, 0.83, 0, 0, pick(r, CLOTH), [0.86, 1.03, 1]);
    s.put('bucket', 0.3, 0, 0.32, 1, pick(r, PLASTIC)).put('jerrycan', -0.2, 0, 0.3, 0.4);
    g.rod(0.012, 0.3, '#f4f8ff', -0.37 * side, 1.535, -0.03, 6, 1, 0, Math.PI / 2);
  },
  litti(b, s, r, g) {
    roof(b, r, 0.93, 0.92);
    cart(b, r, 0.92, 'deck-tin');
    b.put('skirt-litti', 0, 0.42, -0.49, 0, pick(r, ['#8c5a1c', '#a8362c', '#2f5f4a'])).put('stool', 0.95, 0, -0.85, 0, pick(r, PLASTIC));
    s.put('sigri', -0.32, 0.83, 0).put('coals', -0.32, 0.832, 0).put('litti-grid', -0.32, 0.832, 0, r() < 0.5 ? 0 : Math.PI);
    g.box(0.8, 0.008, 0.45, '#d9480f', -0.32, 0.862, 0);
    s.put('chokha', 0.32, 0.835, -0.22, 0, '', 0.85).put('plates', 0.62, 0.835, 0.26).put('basket', 0.36, 0.835, 0.14, 0, '', 0.62).put('heap-litti', 0.36, 0.875, 0.14, r() * 6, '', 1).put('donas', 0.64, 0.835, -0.08).put('heap-onion', 0.63, 0.835, -0.3, 0, '', 0.34);
    s.put('sack-full', -0.15, 0, 0.15, r(), '', 0.85).put('drum', -0.95, 0, 0.6, 0, '#2d5fa0', 0.85);
    if (r() < 0.5) s.put('sack-open', 0.95, 0, 0.55, 0).put('coals', 0.95, 0.36, 0.55, 0, '', [0.42, 1.4, 0.72]);
  },
  balloon(_b, s, r) {
    const hub: [number, number, number] = [0.3, 1.72, 0.2];
    line(s, [0.3, 0, 0.2], [0.3, 2.3, 0.2], 1);
    const n = 15 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const [a, q] = [i * 2.4 + r() * 0.3, 0.12 + (i % 4) * 0.13];
      const at: [number, number, number] = [hub[0] + Math.cos(a) * q, 2.16 + (i % 5) * 0.17 + r() * 0.05, hub[2] + Math.sin(a) * q];
      const size = 0.85 + r() * 0.35;
      s.put('balloon', ...at, a, BRIGHT[Math.floor(r() * 10)], [size, size * (r() < 0.2 ? 1.25 : 1), size], Math.sin(a) * q * 0.5, -Math.cos(a) * q * 0.5);
      line(s, hub, [at[0], at[1] - 0.15 * size, at[2]], 0.04);
    }
    for (let i = 0; i < 6; i++) s.put('pinwheel', 0.3 + Math.sin(i * 1.05) * 0.17, 1.62 + (i % 3) * 0.13, 0.2 - Math.cos(i * 1.05) * 0.17, -i * 1.05, BRIGHT[(i * 3) % 10], 1.05, -0.35);
  },
  peanut(b, s, r, g) {
    const low = r() < 0.5;
    if (low) b.put('crate', 0, 0, 0, 0.1, '', [1.05, 1.62, 1.05]); else { cartless(b); }
    s.put('basket-wide', 0, 0.5, 0, 0, '', [1, 1, 0.95]).put('heap-peanut', 0, 0.535, 0, r() * 6, '', [1.15, 0.8, 1.1]).put('claypot', 0.03, 0.66, 0.02, 0, '', 0.85);
    g.rod(0.045, 0.02, '#ff7a2a', 0.03, 0.83, 0.02, 8);
    s.put('cones', -0.46, 0, -0.08, 0, '', 1.5).put('sack-open', 0.56, 0, 0.12, 1, '', 0.85).put('heap-peanut', 0.56, 0.31, 0.12, 2, '', [0.74, 0.7, 0.74]).put('papers', -0.45, 0, 0.26, 0.4);
    if (r() < 0.5) s.put('digital', 0.45, 0, -0.34, 0.2, '#cfd2d4', 0.8); else s.put('balance', -0.3, 0.02, 0.5, 0.4, '', 0.5);
  },
};
/** A folding stand of bamboo. */
function cartless(b: Scene): void {
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(b, [x * 0.3, 0, z * 0.24], [-x * 0.24, 0.5, z * 0.24], 0.7);
  for (const z of [-0.24, 0.24]) line(b, [-0.3, 0.49, z], [0.3, 0.49, z], 0.7);
}
const SELLER: Record<Kind, Partial<Look>> = { mat: { over: 'shawl' }, cart: { over: 'sweater' }, fruit: { over: 'vest', head: 'gamcha' }, tea: { over: 'sweater', head: 'monkey' }, paan: { woman: false, over: 'shawl', head: 'cap' }, golgappa: { woman: false, over: 'apron', head: 'cap' }, litti: { over: 'vest', neck: 'gamcha' }, balloon: { woman: false, over: 'jacket', head: 'monkey' }, peanut: { over: 'shawl' } };

const POOL = new THREE.CircleGeometry(2.7, 24).rotateX(-Math.PI / 2).translate(0, 0.02, -0.5);
/** Lamplight on the ground, bright in the middle. */
const SPILL = ((): THREE.MeshBasicMaterial => {
  const [c, g] = canvas(64, 64);
  const f = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  f.addColorStop(0, 'rgba(255,205,130,.55)');
  f.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: texture(c, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
})();

/** Stalls at the two real market places and beside the busiest spots in town. */
export class Market {
  readonly stalls: Stall[] = [];
  readonly live = new Map<Stall, Live>();
  /** One real light that moves to the nearest open stall after dark. */
  private lamp = new THREE.PointLight('#ffd49a', 0, 10, 1.5);
  constructor(private play: Play) {
    const s = this.stalls;
    play.scene.add(this.lamp);
    lay(play, 'mandi', -84, 376, 34, ['mat', 'mat', 'cart', 'mat', 'fruit', 'mat', 'mat', 'tea', 'cart', 'mat', 'mat', 'peanut'], s);
    lay(play, 'hatia', 101, -518, 34, ['mat', 'cart', 'mat', 'mat', 'fruit', 'mat', 'golgappa', 'mat', 'cart', 'mat', 'balloon', 'tea'], s);
    lay(play, 'chowk', 0, 0, 60, ['fruit', 'golgappa', 'balloon', 'paan', 'peanut', 'tea'], s);
    lay(play, 'hospital', 59, 618, 60, ['fruit', 'tea', 'paan', 'cart', 'golgappa'], s);
    lay(play, 'bus stand', -5, 317, 45, ['litti', 'tea', 'peanut', 'paan'], s);
    lay(play, 'station', -2150, -34, 60, ['tea', 'litti', 'fruit', 'peanut', 'balloon'], s);
    lay(play, 'asanbani', -211, 729, 55, ['tea', 'fruit', 'paan', 'litti', 'peanut'], s);
    lay(play, 'nahar', -80, -320, 55, ['tea', 'fruit', 'golgappa', 'paan'], s);
    play.claims.push(...s.map((o) => ({ x: o.x, z: o.z, r: SIZE[o.kind] })));
  }
  private isOpen(k: Kind): boolean {
    const [a, b] = HOURS[k];
    return this.play.hour >= a && this.play.hour < b;
  }
  slow(): void {
    const { me } = this.play;
    const gap = (s: Stall): number => Math.hypot(s.x - me.x, s.z - me.z);
    const missing = this.stalls.filter((s) => !this.live.has(s) && gap(s) < 130).sort((a, b) => gap(a) - gap(b));
    for (const s of missing.slice(0, 2)) this.live.set(s, this.build(s));
    for (const s of this.stalls) {
      const d = gap(s);
      const l = this.live.get(s);
      if (l && d > 170 && !this.play.busy) { l.undo(); this.live.delete(s); continue; }
      if (l) this.show(l, this.isOpen(s.kind));
    }
    const dark = this.play.light < 0.5;
    let [next, best]: [Live | null, number] = [null, 45];
    this.live.forEach((l, s) => {
      l.bulb.visible = dark && l.open;
      const d = Math.hypot(s.x - me.x, s.z - me.z);
      if (l.bulb.visible && d < best) [next, best] = [l, d];
    });
    this.shine(next);
  }
  private shine(l: Live | null): void {
    this.lamp.intensity = l ? 12 * (1 - this.play.light) : 0;
    if (!l) return;
    const [x, z] = this.spot(l.stall, 0.15, -0.55);
    this.lamp.position.set(x, l.group.position.y + 2, z);
  }
  private show(l: Live, open: boolean): void {
    if (l.open === open || this.play.busy) return;
    l.open = open;
    for (const o of [...l.goods, l.seller.object, ...l.others.map((h) => h.object)]) o.visible = open;
  }
  update(dt: number): void {
    const { me } = this.play;
    this.live.forEach((l, s) => {
      if (!l.open || Math.hypot(s.x - me.x, s.z - me.z) > 60) return;
      l.seller.update(dt);
      for (const h of l.others) h.update(dt);
    });
  }
  /** A point beside a stall in world coordinates; -z of the stall is where buyers stand. */
  spot(s: Stall, x: number, z: number): [number, number] {
    const [sn, c] = [Math.sin(-s.h), Math.cos(-s.h)];
    return [s.x + x * c + z * sn, s.z - x * sn + z * c];
  }
  private build(s: Stall): Live {
    const { play } = this;
    const { world, scene } = play;
    const r = rng(s.seed);
    const [base, ware, shine] = [new Scene(), new Scene(), new Stock()];
    DRAW[s.kind](base, ware, r, shine);
    const group = new THREE.Group();
    group.position.set(s.x, world.ground(s.x, s.z) + 0.03, s.z);
    group.rotation.y = -s.h;
    const goods: THREE.Object3D[] = [ware.build()];
    if (shine.size) goods.push(shine.mesh(glow));
    group.add(...goods);
    if (base.size) group.add(base.build());
    const bulb = new THREE.Group().add(new Stock().ball(0.05, '#fff2cc', 0.15, 1.92, -0.35).rod(0.006, 0.3, '#6a6458', 0.15, 2.1, -0.35, 4).mesh(glow), new THREE.Mesh(POOL, SPILL));
    bulb.visible = false;
    group.add(bulb);
    scene.add(group);
    const person = (x: number, z: number, turn: number, look: Partial<Look>, seed: number): Human => {
      const h = new Human(seed, look);
      const [wx, wz] = this.spot(s, x, z);
      h.object.position.set(wx, world.ground(wx, wz) + 0.03, wz);
      h.object.rotation.y = turn - s.h;
      scene.add(h.object);
      return h;
    };
    const seat = s.kind === 'mat' || s.kind === 'paan' ? 0 : 0.78;
    const seller = person(s.kind === 'balloon' ? 0 : 0.05, s.kind === 'mat' ? 0.55 : s.kind === 'paan' ? 0.1 : seat, 0, SELLER[s.kind], s.seed % 9000);
    if (s.kind === 'mat') seller.pose('floor');
    if (s.kind === 'paan') { seller.pose('floor'); seller.object.position.y += 0.74; }
    if (s.kind === 'balloon') seller.act('wave', Infinity);
    if (['tea', 'litti', 'golgappa', 'peanut'].includes(s.kind)) seller.act('stir', Infinity);
    const others: Human[] = [];
    if (s.kind === 'tea') { const h = person(-0.65, -0.85, Math.PI, {}, s.seed + 5); h.pose('sit', 0.45); h.act('drink', Infinity); others.push(h); }
    else if (r() < 0.4 && s.kind !== 'balloon') { const h = person(0.75, -SIZE[s.kind] - 0.32, 0.15, {}, s.seed + 9); h.act('talk', Infinity); others.push(h); }
    const w = SIZE[s.kind] * (s.kind === 'balloon' ? 0.4 : 0.72);
    const line = (ax: number, az: number, bx: number, bz: number): { x0: number; z0: number; x1: number; z1: number; r: number } => { const [p, q] = [this.spot(s, ax, az), this.spot(s, bx, bz)]; return { x0: p[0], z0: p[1], x1: q[0], z1: q[1], r: 0.3 }; };
    const wall = world.block([line(-w, 0.1, w, 0.1)]);
    const sells = SELLS[s.kind];
    const [ux, uz] = this.spot(s, s.kind === 'tea' ? 0.35 : 0, -SIZE[s.kind] - 0.1);
    const live: Live = { stall: s, group, goods, seller, others, bulb, open: true, use: { x: ux, z: uz, r: 1.7, en: sells.label[0], hi: sells.label[1], when: () => live.open, run: () => this.sell(live) }, undo: () => { wall(); play.uses.delete(live.use); seller.free(); others.forEach((h) => h.free()); scrap(group); } };
    play.uses.add(live.use);
    return live;
  }
  private async sell(l: Live): Promise<void> {
    const { play } = this;
    const { stall: s, seller } = l;
    const sells = SELLS[s.kind];
    seller.act('talk', 1.4);
    play.speak(sells.hello[1]);
    const list = sells.goods.map(good);
    const i = await play.menu(...sells.hello, offer(list));
    if (i < 0) return this.idle(l);
    const g = list[i];
    let price = g.price;
    if (sells.bargain && price >= 10) {
      const low = Math.max(5, Math.round((price * 0.75) / 5) * 5);
      const k = await play.menu(`${g.en}: ₹${price}`, `${g.hi}: ₹${price}, एक दाम!`, [{ en: 'All right', hi: 'ठीक है, दे दीजिए', price }, { en: 'Give it for a little less', hi: 'कुछ कम कीजिए भैया', price: low }]);
      if (k < 0) return this.idle(l);
      if (k === 1) {
        const yes = Math.random() < 0.55;
        await play.act(async (t) => {
          aside(play, t, s.h + Math.PI, s.seed % 2 ? 1 : -1);
          await t.face('me', ...this.spot(s, 0, 0.5));
          play.me.human.act('talk', 1.1);
          await t.wait(1); 
          seller.act(yes ? 'point' : 'wave', 1.1);
          await t.tween(1, (q) => { seller.glance = yes ? 0 : Math.sin(q * 15) * 0.5; });
          seller.glance = 0;
        });
        if (yes) price = low;
        play.say(yes ? `"For you, ₹${low} then."` : `"No, brother, I paid more myself. ₹${price}."`, yes ? `चलिए, आप ही के लिए ₹${low}` : `नहीं भैया, इतने में घर भी नहीं पड़ता। ₹${price}`);
      }
    }
    if (play.money < price) { play.pay(price); return this.idle(l); }
    const now = Boolean(g.energy) && !VEG.includes(g.id.slice(2)) && (['tea', 'golgappa', 'litti', 'paan'].includes(s.kind) || (await play.menu('Eat here or take it with you?', 'यहीं खाइएगा या बाँध दें?', [{ en: 'Here', hi: 'यहीं' }, { en: 'Pack it', hi: 'बाँध दीजिए' }])) === 0);
    await play.act((t) => { aside(play, t, s.h + Math.PI, s.seed % 2 ? 1 : -1); return this.scene(brisk(t, 0.75), l, g, price, now); });
    play.say(now ? `${g.en}: energy ${Math.round(play.energy)}` : `${g.en} is in your bag (B)`, now ? `${g.hi}: मज़ा आ गया!` : `${g.hi} थैले में है (B)`);
    this.idle(l);
  }
  private idle(l: Live): void {
    const k = l.stall.kind;
    l.seller.act(k === 'balloon' ? 'wave' : ['tea', 'litti', 'golgappa', 'peanut'].includes(k) ? 'stir' : null, Infinity);
  }
  private async scene(t: Stage, l: Live, g: Good, price: number, now: boolean): Promise<void> {
    const { play } = this;
    const me = play.me.human;
    const { stall: s, seller, group } = l;
    await t.go('me', l.use.x, l.use.z, 2);
    await t.face('me', ...this.spot(s, 0, 0.5));
    const o = thing(g);
    const top = s.kind === 'mat' ? 0.05 : s.kind === 'paan' ? 0.8 : s.kind === 'peanut' ? 0.66 : 0.86;
    if (s.kind === 'balloon') {
      seller.act('reach', 1.1);
      play.noise(2200, 0.3, 0.03);
      await t.wait(1.1);
    } else if (g.id === 's.chai' || g.id === 's.adrak') {
      const at = new THREE.Vector3(0.1, top, -0.18);
      const pot = new Scene().put('kettle', 0, -0.06, 0).build();
      const jet = new Stock().rod(0.007, 1, '#a8683a', 0, 0.5, 0, 5).mesh();
      o.position.copy(at);
      jet.position.copy(at).setY(top + 0.06);
      group.add(o, pot, jet);
      seller.act('reach', 2);
      play.noise(1500, 1.2, 0.03);
      await t.tween(1.8, (q) => { const h = 0.2 + Math.sin(q * Math.PI) * 0.62; pot.position.set(at.x + 0.25, top + h + 0.05, at.z); pot.rotation.z = Math.min(0.9, q * 3); jet.scale.y = h; });
      scrap(pot);
      scrap(jet);
      o.removeFromParent();
      o.position.set(0, 0, 0);
    } else if (['mat', 'cart', 'fruit', 'peanut'].includes(s.kind)) {
      const scale = new Scene().put('balance', 0, -0.05, 0).build();
      scale.position.set(0, top + 0.12, 0.12);
      group.add(scale);
      seller.act('stir', 2);
      for (let n = 0; n < 3; n++) { play.noise(900, 0.1, 0.05); const b = new Stock().ball(0.05, g.color, 0, 0, 0).mesh(); group.add(b); await t.tween(0.34, (q) => { b.position.set(0.4 - q * 0.6 + n * 0.03, top + 0.12 + Math.sin(q * Math.PI) * 0.25 + q * 0.14, -0.3 + q * 0.42); }); scale.rotation.z = 0.12 - n * 0.09; b.userData.keep = n; scale.add(b); b.position.set(-0.2 + (n - 1) * 0.05, 0.15, 0); }
      await t.tween(0.6, (q) => { scale.rotation.z = Math.sin(q * 12) * 0.08 * (1 - q); });
      scrap(scale);
    } else if (s.kind === 'golgappa') {
      seller.act('stir', 1.8);
      for (let n = 0; n < 3; n++) { play.noise(3800, 0.07, 0.08); await t.wait(0.5); }
    } else {
      seller.act('count', 1.6);
      play.noise(2400, 0.4, 0.03);
      await t.wait(1.5);
    }
    seller.hold(o);
    await settle(t, { play }, seller, price);
    await pass(t, seller, me, o, 0.4);
    if (now) {
      me.act(o && (g.shape === 'cup' || g.shape === 'glass') ? 'drink' : 'eat', 2.8);
      await t.tween(2.6, (q) => { o.scale.setScalar(1 - q * 0.55); });
      play.feed(g.energy ?? 0);
    } else play.give(g.id);
    me.hold(null);
    scrap(o);
  }
}
