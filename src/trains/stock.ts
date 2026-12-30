import type * as THREE from 'three';
import { Kit } from '../models';
import { Yardwork, type Livery } from './parts';
import type { Stock } from './timetable';
import { Words, type Word } from './words';

/** One kind of vehicle. Local -z points north, y = 0 is the top of the rails. len is measured over the couplings. */
export interface Car {
  len: number;
  /** Distance of each bogie from the middle. */
  pivot: number;
  /** Doors as middle z and width, the same on both sides. */
  doors: [number, number][];
  /** Close by, from the other end of the platform, and as a mere shape on the horizon. */
  readonly body: THREE.BufferGeometry;
  readonly mid: THREE.BufferGeometry;
  far: THREE.BufferGeometry;
  readonly words: THREE.BufferGeometry | null;
  seats: boolean;
  wire: boolean;
  /** Lamps at the end that leads: places right, up and back from the front. */
  lamps: { white: [number, number, number, number][]; red: [number, number, number, number][] };
}
export interface Place { car: Car; flip: boolean }
type Kind = 'lhb' | 'icf' | 'emu';

export const FLOOR = 1.22;
const WALL: Record<Kind, number> = { lhb: 1.62, icf: 1.62, emu: 1.68 };
const WIDE: Record<string, number> = { 'lhb-bay': 1.42, 'lhb-shut': 1.42, 'lhb-ac': 2.05, 'lhb-louvre': 2.5, 'lhb-door': 1.6, 'icf-bay': 0.94, 'icf-shut': 0.94, 'icf-wide': 1.22, 'icf-luggage': 2, 'icf-door': 1.4, 'emu-bay': 1.12, 'emu-wide': 1.66, 'emu-grille': 1.5, 'emu-door': 1.9 };
const OPEN: Record<Kind, number> = { lhb: 0.95, icf: 0.82, emu: 1.25 };
const EAST = -Math.PI / 2;

/** The plain shape for a vehicle hundreds of metres away. */
function hull(kind: Kind, L: number, [base, band, line]: Livery, roof: string): THREE.BufferGeometry {
  const k = new Kit();
  const [w, eave, crown] = kind === 'emu' ? [1.68, 3.36, 3.9] : kind === 'icf' ? [1.62, 3.14, 3.97] : [1.62, 3.24, 4.02];
  k.prism([[w, 1.1], [w, eave], [-w, eave], [-w, 1.1]], L, base, 0, 0, 0).prism([[w, eave], [w * 0.86, (eave + crown) / 2 + 0.12], [w * 0.3, crown], [-w * 0.3, crown], [-w * 0.86, (eave + crown) / 2 + 0.12], [-w, eave]], L, roof, 0, 0, 0).box(2.4, 0.7, L * 0.8, '#26262a', 0, 0.62, 0);
  if (kind === 'emu') k.box(w * 2 + 0.03, eave - 2.09, L - 0.02, line, 0, (eave + 2.09) / 2, 0).box(w * 2 + 0.04, 0.14, L, band, 0, 2.02, 0);
  else k.box(w * 2 + 0.03, 0.96, L - 0.02, band, 0, 2.4, 0);
  return k.box(w * 2 + 0.05, 0.66, L * 0.8, '#39444a', 0, kind === 'emu' ? 2.62 : 2.4, 0).geometry();
}

interface Plan {
  kind: Kind; len: number; pivot: number; livery: Livery; roof: string; doors: number[];
  /** The part that fills the wall at z, counted from the north. */
  bay: (i: number, z: number) => string;
  seats?: boolean; cab?: 'demu-cab' | 'memu-cab'; wire?: boolean; under: string;
  more?: (y: Yardwork, L: number) => void;
  words?: Word[];
}
const NONE = { white: [], red: [] };

/** Lays out one vehicle: doors where they belong, bays between them, roof, ends, bogies and gear. */
function build(o: Plan): Car {
  const { kind } = o;
  const L = o.len - 0.8;
  const W = WALL[kind];
  const y = new Yardwork(o.livery);
  const roof: Livery = [o.roof, o.roof, o.roof];
  const door = `${kind}-door`;
  const from = -L / 2 + (o.cab ? 1.9 : 0);
  const both = (name: string, z: number, wide = 1): void => { for (const s of [-1, 1]) y.put(name, s * W, 0, z, s * EAST, [wide, 1, 1]); };
  let at = from;
  for (const z of [...o.doors, Infinity]) {
    const to = z === Infinity ? L / 2 : z - WIDE[door] / 2;
    const row: string[] = [];
    let used = 0;
    for (let i = 0; ; i++) { const name = o.bay(row.length, at + used + 0.7); if (used + WIDE[name] > to - at + 0.02 || i > 60) break; row.push(name); used += WIDE[name]; }
    const rest = (to - at - used) / 2;
    if (rest > 0.03) { both(`${kind}-panel`, at + rest / 2, rest / 0.5); both(`${kind}-panel`, to - rest / 2, rest / 0.5); }
    let q = at + Math.max(0, rest);
    for (const name of row) { both(name, q + WIDE[name] / 2); q += WIDE[name]; }
    if (z !== Infinity) both(door, z);
    at = z + WIDE[door] / 2;
  }
  const n = Math.round((L / 2 - from) / 2);
  const long = (L / 2 - from) / n;
  for (let i = 0; i < n; i++) y.put(`${kind}-roof`, 0, 0, from + (i + 0.5) * long, 0, [1, 1, long / 2], roof);
  y.put(`${kind}-end`, 0, 0, L / 2, Math.PI);
  if (o.cab) y.put(o.cab, 0, 0, -L / 2);
  else y.put(`${kind}-end`, 0, 0, -L / 2);
  y.put('belly', 0, 0, 0, 0, [1, 1, L - 0.3]).put(o.under, 0, 0, 0);
  for (const s of [-1, 1]) y.put(kind === 'lhb' ? 'bogie-fiat' : 'bogie-icf', 0, 0, s * o.pivot, s > 0 ? Math.PI : 0);
  o.more?.(y, L);
  const lamps = o.cab ? { white: [[-1.12, 1.62, 0.02, 0.12], [1.12, 1.62, 0.02, 0.12], [-0.11, 3.72, o.cab === 'demu-cab' ? 0.53 : 0.17, 0.08], [0.11, 3.72, o.cab === 'demu-cab' ? 0.53 : 0.17, 0.08]], red: [[-1.44, 1.62, 0.02, 0.06], [1.44, 1.62, 0.02, 0.06]] } as Car['lamps'] : NONE;
  return finish(y, { len: o.len, pivot: o.pivot, doors: o.doors.map((z) => [z, OPEN[kind]]), far: hull(kind, L, o.livery, o.roof), seats: o.seats ?? false, wire: o.wire ?? false, lamps }, o.words ?? [], W);
}
/** Joins the parts only when a vehicle comes close enough to show them. */
function finish(y: Yardwork, car: Omit<Car, 'body' | 'mid' | 'words'>, words: Word[], W: number): Car {
  let [near, mid, text]: (THREE.BufferGeometry | null)[] = [null, null, null];
  return {
    ...car,
    get body() { return (near ??= y.join('')); },
    get mid() { return (mid ??= y.join('-far')); },
    get words() { return words.length ? (text ??= new Words(words, W).geometry()) : null; },
  };
}

/** A white electric locomotive with a red band and two cabs on six axles, in the manner of the WAP-7. */
function loco(up: boolean): Car {
  const white: Livery = ['#ffffff', '#ffffff', '#ffffff'];
  const y = new Yardwork(white);
  y.put('loco-cab', 0, 0, -9.8).put('loco-cab', 0, 0, 9.8, Math.PI);
  for (let i = 0; i < 9; i++) y.put('loco-bay', 0, 0, (i - 4) * (12.9 / 9), 0, [1, 1, 12.9 / 9 / 1.4]);
  y.put('loco-deck', 0, 0, 0).put('loco-tank', 0, 0, 0).put('belly', 0, 0, 0, 0, [0.92, 1, 19]);
  y.put(up ? 'arm-up' : 'arm-down', 0, 3.74, -5.5).put('arm-down', 0, 3.74, 5.5, Math.PI);
  for (const s of [-1, 1]) y.put('bogie-loco', 0, 0, s * 5.7, s > 0 ? Math.PI : 0);
  const nose: [number, number][] = [[-9.64, 1.02], [-9.8, 1.5], [-9.77, 2.4], [-9.5, 3.28], [-9.0, 3.7], [9.0, 3.7], [9.5, 3.28], [9.77, 2.4], [9.8, 1.5], [9.64, 1.02]];
  const far = new Kit().prism(nose, 3.06, '#d9d6cc', 0, 0, 0, [0, Math.PI / 2, 0]).box(3.1, 0.28, 19.5, '#a3281f', 0, 2.06, 0).box(2.4, 0.9, 15, '#26262a', 0, 0.55, 0).box(1.9, 0.34, 8, '#7d8082', 0, 3.88, 0).geometry();
  const words: Word[] = [-1, 1].flatMap((s): Word[] => [{ text: 'wap', side: 'both', y: 1.62, z: s * 7.9, h: 0.17 }, { text: 'wap', side: s < 0 ? 'north' : 'south', y: 1.5, z: 9.81, x: -0.62, h: 0.15 }, { text: 'wapHi', side: s < 0 ? 'north' : 'south', y: 1.5, z: 9.81, x: 0.62, h: 0.15 }, { text: 'flag', side: s < 0 ? 'north' : 'south', y: 2.08, z: 9.815, x: -0.58, h: 0.24 }]).concat([{ text: 'ir', side: 'both', y: 1.62, z: 0, h: 0.2 }]);
  return finish(y, { len: 20.6, pivot: 5.7, doors: [], far, seats: false, wire: up, lamps: { white: [[-0.115, 2.08, -0.06, 0.09], [0.115, 2.08, -0.06, 0.09], [-1.06, 2.17, -0.04, 0.05], [1.06, 2.17, -0.04, 0.05]], red: [[-1.06, 1.99, -0.04, 0.06], [1.06, 1.99, -0.04, 0.06]] } }, words, 1.532);
}

const coolers = (roof: string) => (y: Yardwork, L: number): void => { for (const e of [-1, 1]) y.put('roof-cooler', 0, 0, e * (L / 2 - 2.6), 0, [1, 1, 1], [roof, roof, roof]); };
const vents = (roof: string, high: number) => (y: Yardwork, L: number): void => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) y.put('roof-vent', s * 0.72, high, (i - 3) * (L / 7.6), i, [1, 1, 1], [roof, roof, roof]); };
/** Painted strips along the whole wall. */
const strips = (y: Yardwork, L: number, W: number, list: [number, number, string][]): void => { for (const [at, h, c] of list) for (const s of [-1, 1]) y.put('strip', s * (W + 0.001), at, 0, s * EAST, [L - 0.06, h, 1], [c, c, c]); };
/** Some windows are shut, never the same ones in a row. */
const mixture = (kind: 'lhb' | 'icf', every: number) => (i: number): string => `${kind}-${(i * 7 + every) % 5 === 1 || (i * 3 + every) % 7 === 2 ? 'shut' : 'bay'}`;

const RED = '#8f1d20';
const BLUE = '#1f3f86';
const DEMU: Livery = ['#23418c', '#e8b81f', '#efe3bd'];
const MEMU: Livery = ['#7d1f4f', '#e07a2a', '#e4e4df'];
const class3 = (text: string, z: number, y = 3.03): Word[] => [{ text, side: 'both', y, z, h: 0.17 }, { text: 'er', side: 'both', y, z: -z * 0.45, h: 0.17 }];
const flags = (z: number): Word[] => [{ text: 'flag', side: 'both', y: 1.68, z, h: 0.17 }];
/** The slanted yellow lines that mark an unreserved coach. */
const free = (z: number): Word[] => [-1, 1].map((s) => ({ text: 'slants', side: 'both', y: 2.42, z: s * z, h: 0.86 }));

const cars = new Map<string, Car>();
const make: Record<string, () => Car> = {
  loco: () => loco(true),
  dead: () => loco(false),
  lhbGen: () => build({ kind: 'lhb', len: 23.6, pivot: 7.45, livery: [RED, '#77797b', '#5f1416'], roof: '#8b8e90', doors: [-10, 10], bay: mixture('lhb', 1), seats: true, under: 'under-b', words: [...class3('free', 4), ...flags(8.7), ...free(8.86)] }),
  lhbSleep: () => build({ kind: 'lhb', len: 23.6, pivot: 7.45, livery: [RED, '#9a9c9d', '#5f1416'], roof: '#94979a', doors: [-10, 10], bay: mixture('lhb', 3), seats: true, under: 'under-b', words: [...class3('sleeper', 4), ...flags(8.7)] }),
  lhbAc: () => build({ kind: 'lhb', len: 23.6, pivot: 7.45, livery: [RED, '#b4b6b6', '#d8d2c0'], roof: '#9b9ea0', doors: [-10, 10], bay: () => 'lhb-ac', under: 'under-c', more: coolers('#9b9ea0'), words: [...class3('ac', 4), ...flags(8.9)] }),
  lhbPower: () => build({ kind: 'lhb', len: 21.2, pivot: 7, livery: [RED, '#77797b', '#5f1416'], roof: '#7f8284', doors: [8.4], bay: (_, z) => (z < 5.4 ? 'lhb-louvre' : 'lhb-bay'), under: 'under-c', more: (y) => { for (const z of [-6, -2]) y.put('stack', 0.3, 3.96, z); }, words: class3('power', 3.2, 3.13) }),
  icfGen: () => build({ kind: 'icf', len: 22.3, pivot: 7.39, livery: [BLUE, '#7ea6d8', BLUE], roof: '#8a8f93', doors: [-9.7, 9.7], bay: mixture('icf', 2), seats: true, under: 'under-a', more: vents('#8a8f93', 3.86), words: [...class3('free', 4, 2.98), ...free(8.72)] }),
  icfSleep: () => build({ kind: 'icf', len: 22.3, pivot: 7.39, livery: [BLUE, '#8fb4e0', BLUE], roof: '#7f8488', doors: [-9.7, 9.7], bay: () => 'icf-wide', seats: true, under: 'under-a', more: vents('#7f8488', 3.86), words: class3('sleeper', 4, 2.98) }),
  icfGuard: () => build({ kind: 'icf', len: 22.3, pivot: 7.39, livery: [BLUE, '#7ea6d8', BLUE], roof: '#8a8f93', doors: [-9.7, -0.6, 9.7], bay: (i, z) => (z > 2 && z < 7 ? 'icf-luggage' : mixture('icf', 4)(i)), seats: true, under: 'under-a', more: vents('#8a8f93', 3.86), words: [...class3('free', -4.6, 2.98), { text: 'luggage', side: 'both', y: 2.98, z: 8.1, h: 0.17 }] }),
  demuCab: () => build({ kind: 'emu', len: 21.4, pivot: 7.2, livery: DEMU, roof: '#7e8386', doors: [-0.6, 6.6], bay: (_, z) => (z < -1 ? 'emu-grille' : 'emu-bay'), seats: true, cab: 'demu-cab', under: 'under-c', more: (y) => { for (const z of [-7, -4.6]) y.put('stack', 0.5, 3.84, z); }, words: class3('demu', 3, 3.18) }),
  demuMid: () => build({ kind: 'emu', len: 21.2, pivot: 7.2, livery: DEMU, roof: '#868b8e', doors: [-5.6, 5.6], bay: () => 'emu-bay', seats: true, under: 'under-a', more: vents('#868b8e', 3.8), words: class3('demu', 2.6, 3.18) }),
  memuCab: () => build({ kind: 'emu', len: 21.4, pivot: 7.3, livery: MEMU, roof: '#9a9ea0', doors: [-3, 3.6], bay: (_, z) => (z < -4 ? 'emu-grille' : 'emu-wide'), seats: true, cab: 'memu-cab', wire: true, under: 'under-c', more: (y) => { y.put('arm-up', 0, 3.86, -4.4, 0, [1, 0.93, 1]); for (const z of [0, 4]) y.put('roof-cooler', 0, -0.1, z, 0, [0.86, 1, 0.9], ['#84888b', '#84888b', '#84888b']); }, words: class3('memu', 6.6, 3.18) }),
  memuMid: () => build({ kind: 'emu', len: 21.2, pivot: 7.3, livery: MEMU, roof: '#a3a7a9', doors: [-6.8, 0, 6.8], bay: () => 'emu-wide', seats: true, under: 'under-b', more: vents('#a3a7a9', 3.8), words: class3('memu', 3.4, 3.18) }),
  humsafar: () => build({ kind: 'lhb', len: 23.6, pivot: 7.45, livery: ['#1d3f7a', '#2c5ea6', '#e8772a'], roof: '#a0a3a5', doors: [-10, 10], bay: () => 'lhb-ac', under: 'under-c', more: (y, L) => { coolers('#a0a3a5')(y, L); strips(y, 18.3, 1.62, HUM); }, words: [...class3('ac', 4), { text: 'humsafar', side: 'both', y: 1.29, z: -2, h: 0.24 }] }),
  humPower: () => build({ kind: 'lhb', len: 21.2, pivot: 7, livery: ['#1d3f7a', '#2c5ea6', '#e8772a'], roof: '#7f8284', doors: [8.4], bay: (_, z) => (z < 5.4 ? 'lhb-louvre' : 'lhb-bay'), under: 'under-c', more: (y) => { for (const z of [-6, -2]) y.put('stack', 0.3, 3.96, z); }, words: class3('power', 3.2, 3.13) }),
};
const HUM: [number, number, string][] = [[1.8, 0.09, '#e8772a'], [1.67, 0.09, '#f1efe6'], [1.54, 0.09, '#3a9a52']];
const RAKES: Record<Stock, string[]> = {
  demu: ['demuCab', 'demuMid', 'demuMid', 'demuMid', 'demuMid', 'demuMid', 'demuMid', '-demuCab'],
  memu: ['memuCab', 'memuMid', 'memuMid', 'memuMid', 'memuMid', 'memuMid', 'memuMid', '-memuCab'],
  lhb: ['loco', 'lhbPower', 'lhbGen', 'lhbSleep', 'lhbSleep', 'lhbAc', 'lhbAc', 'lhbSleep', 'lhbGen', '-dead'],
  icf: ['loco', 'icfGuard', 'icfGen', 'icfSleep', 'icfSleep', 'icfGen', 'icfSleep', 'icfGen', '-icfGuard', '-dead'],
  humsafar: ['loco', 'humPower', 'humsafar', 'humsafar', 'humsafar', 'humsafar', 'humsafar', 'humsafar', 'humsafar', '-dead'],
};
export const KINDS = Object.keys(make);
export function car(id: string): Car {
  const had = cars.get(id);
  if (had) return had;
  const c = make[id]();
  cars.set(id, c);
  return c;
}
const LENGTH: Record<string, number> = { loco: 20.6, dead: 20.6, lhbPower: 21.2, humPower: 21.2, icfGen: 22.3, icfSleep: 22.3, icfGuard: 22.3, demuCab: 21.4, memuCab: 21.4, demuMid: 21.2, memuMid: 21.2 };
export const rake = (s: Stock): Place[] => RAKES[s].map((q) => ({ car: car(q.replace('-', '')), flip: q[0] === '-' }));
export const size = (s: Stock): number => RAKES[s].reduce((n, q) => n + (LENGTH[q.replace('-', '')] ?? 23.6), 0);
/** The locomotive that pulls has its arm up; the other one rides along with its arm down. */
export const other = (c: Car): Car => (c === cars.get('loco') ? car('dead') : c === cars.get('dead') ? car('loco') : c);
