import type * as THREE from 'three';
import { Kit } from '../models';
import type { Stock } from './timetable';

/** One kind of vehicle. Local -z points north, y = 0 is the top of the rails. len is measured over the couplings. */
export interface Car { len: number; /** Distance of each bogie from the middle. */ pivot: number; /** Doors as middle z and width, the same on both sides. */ doors: [number, number][]; body: THREE.BufferGeometry; lit: THREE.BufferGeometry | null; far: THREE.BufferGeometry; seats: boolean; wire: boolean }
export interface Place { car: Car; flip: boolean }

export const FLOOR = 1.22;
const GLASS = '#1c262c';
const IRON = '#2b2c2e';

type Half = [number, number][];
const LHB: Half = [[1.58, 1.02], [1.62, 1.4], [1.62, 3.3]];
const LHB_TOP: Half = [[1.62, 3.3], [1.5, 3.62], [1.12, 3.88], [0.5, 4.02]];
const ICF: Half = [[1.56, 1.04], [1.62, 1.12], [1.62, 3.14]];
const ICF_TOP: Half = [[1.62, 3.14], [1.54, 3.42], [1.3, 3.66], [0.8, 3.88], [0.3, 3.96]];
const EMU: Half = [[1.62, 1.0], [1.68, 1.3], [1.68, 3.36]];
const EMU_TOP: Half = [[1.68, 3.36], [1.5, 3.66], [1.0, 3.84], [0.4, 3.9]];
const whole = (h: Half): Half => [...h, ...[...h].reverse().map(([x, y]): [number, number] => [-x, y])];

function bogie(k: Kit, z: number, kind: 'icf' | 'lhb' | 'loco' | 'emu'): void {
  const axles = kind === 'loco' ? [-1.85, 0, 1.85] : kind === 'lhb' ? [-1.28, 1.28] : [-1.45, 1.45];
  const r = kind === 'loco' ? 0.546 : 0.457;
  const long = axles.length === 3 ? 5 : kind === 'lhb' ? 3.5 : 3.9;
  for (const a of axles) {
    k.cyl(0.08, 0.08, 1.9, '#4a4640', 0, 0, 0, 8, [0, 0, Math.PI / 2], [0, r, z + a]);
    for (const s of [-1, 1]) {
      k.cyl(r, r, 0.13, '#5b5752', 0, 0, 0, 16, [0, 0, Math.PI / 2], [s * 0.84, r, z + a]).cyl(r * 0.62, r * 0.62, 0.15, '#383531', 0, 0, 0, 12, [0, 0, Math.PI / 2], [s * 0.84, r, z + a]);
      k.box(0.26, 0.3, 0.34, '#3b3936', s * 1.06, r, z + a).cyl(0.09, 0.09, 0.3, kind === 'icf' ? '#8a3a2a' : '#6b6f72', s * 1.08, r + 0.3, z + a - 0.26, 8).cyl(0.09, 0.09, 0.3, kind === 'icf' ? '#8a3a2a' : '#6b6f72', s * 1.08, r + 0.3, z + a + 0.26, 8);
      if (kind === 'lhb') k.cyl(0.3, 0.3, 0.06, '#8d9296', 0, 0, 0, 14, [0, 0, Math.PI / 2], [s * 0.42, r, z + a]);
    }
  }
  for (const s of [-1, 1]) k.box(0.14, kind === 'lhb' ? 0.2 : 0.26, long, IRON, s * 1.06, r + 0.36, z).cyl(0.16, 0.16, 0.36, '#55585b', s * 1.02, r + 0.62, z, 10);
  k.box(2, 0.2, 0.5, IRON, 0, r + 0.42, z);
}

function ends(k: Kit, L: number, buffers: boolean, sides: number[]): void {
  for (const s of sides) {
    k.box(1.16, 2.16, 0.34, '#242426', 0, 2.2, s * (L / 2 + 0.17)).box(1.3, 0.1, 0.2, '#3a3a3c', 0, 3.32, s * (L / 2 + 0.1)).box(0.3, 0.3, 0.5, '#3b3936', 0, 0.98, s * (L / 2 + 0.2));
    if (buffers) for (const x of [-0.98, 0.98]) k.cyl(0.1, 0.1, 0.34, '#4a4640', 0, 0, 0, 8, [Math.PI / 2, 0, 0], [x, 1.08, s * (L / 2 + 0.12)]).cyl(0.23, 0.23, 0.05, '#6b6660', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [x, 1.08, s * (L / 2 + 0.3)]);
    for (const x of [-1.2, 1.2]) k.box(0.04, 2, 0.04, '#b9b6ac', x, 2.3, s * (L / 2 + 0.05));
  }
}

function gear(k: Kit, L: number, kind: 'icf' | 'lhb' | 'emu'): void {
  k.box(2.7, 0.22, L - 0.2, IRON, 0, 0.98, 0);
  const boxes: [number, number, number, number][] = kind === 'lhb' ? [[-1, -2.6, 0.7, 2.2], [1, -2, 0.7, 1.6], [-1, 1.4, 0.6, 1.8], [1, 2, 0.7, 2.4]] : kind === 'icf' ? [[-1, -1.8, 0.55, 1.4], [1, 1.2, 0.55, 2]] : [[-1, -2.8, 0.75, 3], [1, -0.4, 0.75, 3.4], [-1, 2.4, 0.7, 2]];
  for (const [s, z, h, d] of boxes) k.box(0.7, h, d, '#3a3b3d', s * 1.02, 0.86 - h / 2, z).box(0.02, h * 0.7, d * 0.4, '#54575a', s * 1.38, 0.86 - h / 2, z);
  for (const z of [-3.6, 3.8]) k.cyl(0.2, 0.2, 1.3, '#4a4d50', 0, 0, 0, 10, [Math.PI / 2, 0, 0], [0.5, 0.62, z]);
}

interface Skin { len: number; pivot: number; shape: 'lhb' | 'icf' | 'emu'; base: string; roof: string; bands: [number, number, string][]; doors: [number, number][]; win: { w: number; h: number; y: number; pitch: number; kind: 'bars' | 'ac' | 'open' }; leaf: string; seats?: boolean; blank?: [number, number][]; more?: (k: Kit, lit: Kit, L: number) => void; cab?: boolean; wire?: boolean }

/** Builds one vehicle: walls between real door recesses, windows, roof, frame and bogies. */
function build(o: Skin): Car {
  const [k, lit, far] = [new Kit(), new Kit(), new Kit()];
  const L = o.len - 0.8;
  const [side, top] = o.shape === 'lhb' ? [LHB, LHB_TOP] : o.shape === 'icf' ? [ICF, ICF_TOP] : [EMU, EMU_TOP];
  const [W, eave, foot] = [side[2][0], side[2][1], side[0][1]];
  const doors = [...o.doors].sort((a, b) => a[0] - b[0]);
  const walls: [number, number][] = [];
  let from = -L / 2 + (o.cab ? 1.7 : 0);
  for (const [z, w] of doors) { walls.push([from, z - w / 2]); from = z + w / 2; }
  walls.push([from, L / 2]);
  k.prism(whole(top), L - (o.cab ? 0.5 : 0), o.roof, 0, 0, o.cab ? 0.25 : 0);
  far.prism(whole(side), L, o.base, 0, 0, 0).prism(whole(top), L, o.roof, 0, 0, 0).box(2.4, 0.8, L * 0.8, '#26262a', 0, 0.6, 0);
  for (const [y, h, c] of o.bands) far.box(W * 2 + 0.04, h, L - 0.02, c, 0, y, 0);
  const [ww, wh, wy] = [o.win.w, o.win.h, o.win.y];
  far.box(W * 2 + 0.06, wh * 0.9, L * 0.8, '#39444a', 0, wy, 0);
  for (const [a, b] of walls) {
    const [d, m] = [b - a, (a + b) / 2];
    if (d < 0.05) continue;
    k.prism(whole(side), d, o.base, 0, 0, m);
    for (const s of [-1, 1]) {
      for (const [y, h, c] of o.bands) k.box(0.02, h, d - 0.01, c, s * W, y, m);
      k.box(0.05, 0.05, d, '#8d8a82', s * (W + 0.005), eave - 0.02, m);
      const n = Math.floor((d - 0.5) / o.win.pitch);
      for (let i = 0; i < n; i++) {
        const z = m + (i - (n - 1) / 2) * o.win.pitch;
        if (o.blank?.some(([p, q]) => z > p && z < q)) continue;
        k.box(0.05, wh + 0.12, ww + 0.12, o.win.kind === 'ac' ? '#30363a' : '#b9b9b2', s * W, wy, z).box(0.07, wh, ww, GLASS, s * W, wy, z);
        lit.box(0.082, wh - 0.04, ww - 0.04, o.win.kind === 'ac' ? '#ffe9c0' : i % 5 === 3 ? '#d9b27a' : '#ffdda0', s * W, wy, z);
        if (o.win.kind === 'bars') for (let q = 0; q < 4; q++) k.box(0.1, 0.022, ww, '#9a9c98', s * W, wy - wh / 2 + ((q + 0.8) * wh) / 4.6, z);
        if (o.win.kind === 'open') { k.box(0.1, 0.03, ww, '#9a9c98', s * W, wy + wh * 0.12, z); for (let q = 0; q < 3; q++) k.box(0.1, 0.02, ww, '#9a9c98', s * W, wy - wh / 2 + (q + 0.7) * wh * 0.17, z); }
        if (o.win.kind === 'ac') k.box(0.09, 0.03, ww, '#50565a', s * W, wy + wh * 0.22, z);
      }
    }
  }
  for (const [z, w] of doors) {
    k.box(1.3, eave - foot, w + 0.02, '#cfc7ae', 0, (eave + foot) / 2, z).box(W * 2 - 0.04, 0.16, w + 0.02, '#4a4a48', 0, FLOOR - 0.08, z).box(W * 2 - 0.02, 0.3, w + 0.02, o.base, 0, eave - 0.15, z);
    lit.box(1.33, 1.5, w * 0.7, '#e8cf9a', 0, 2.25, z);
    for (const s of [-1, 1]) {
      k.box(0.05, 1.86, w * 0.92, o.leaf, 0, 0, 0, [0, s * 1.35, 0], [s * 1.12, FLOOR + 0.95, z + w * 0.42]);
      for (const q of [-1, 1]) k.cyl(0.018, 0.018, 1.2, '#d6c25a', s * (W + 0.05), 2.1, z + q * (w / 2 + 0.07), 6);
      for (const [y, x] of [[0.86, 0.02], [0.52, 0.06]]) k.box(0.24, 0.04, w * 0.8, '#5a5752', s * (W - 0.08 + x), y, z);
    }
  }
  gear(k, L, o.shape);
  const style = o.shape === 'emu' ? 'emu' : o.shape;
  bogie(k, -o.pivot, style);
  bogie(k, o.pivot, style);
  ends(k, L, o.shape === 'icf', o.cab ? [1] : [-1, 1]);
  o.more?.(k, lit, L);
  return { len: o.len, pivot: o.pivot, doors, body: k.geometry(), lit: lit.size ? lit.geometry() : null, far: far.geometry(), seats: o.seats ?? false, wire: o.wire ?? false };
}

/** Folding arm that takes the current from the wire, up or down. */
function pantograph(k: Kit, z: number, base: number, up: boolean): void {
  const [knee, head] = up ? [base + 0.62, 5.46] : [base + 0.2, base + 0.34];
  k.box(1.5, 0.06, 0.06, '#8f3a2c', 0, base + 0.05, z - 0.5).box(1.5, 0.06, 0.06, '#8f3a2c', 0, base + 0.05, z + 0.5);
  for (const [x, q] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) k.cyl(0.05, 0.07, 0.2, '#7a3a2a', x, base - 0.04, z + q, 8);
  k.tube([[0, base + 0.08, z + 0.45], [0, knee, z - 0.95]], 0.045, '#a33b2c').tube([[-0.05, knee, z - 0.95], [-0.42, head - 0.06, z + 0.2]], 0.022, '#a33b2c').tube([[0.05, knee, z - 0.95], [0.42, head - 0.06, z + 0.2]], 0.022, '#a33b2c');
  for (const q of [-0.16, 0.16]) k.box(1.3, 0.05, 0.07, '#3a3634', 0, head, z + 0.2 + q).box(0.3, 0.04, 0.05, '#3a3634', 0, 0, 0, [0, 0, 0.6], [-0.76, head - 0.08, z + 0.2 + q]).box(0.3, 0.04, 0.05, '#3a3634', 0, 0, 0, [0, 0, -0.6], [0.76, head - 0.08, z + 0.2 + q]);
}

/** A white and red electric locomotive with two cabs on six axles, in the manner of the WAP-7. */
function loco(up: boolean): Car {
  const [k, lit, far] = [new Kit(), new Kit(), new Kit()];
  const nose: [number, number][] = [[-9.62, 1.02], [-9.78, 1.5], [-9.7, 2.28], [-9.1, 3.5], [-8.75, 3.74], [8.75, 3.74], [9.1, 3.5], [9.7, 2.28], [9.78, 1.5], [9.62, 1.02]];
  const across: [number, number, number] = [0, Math.PI / 2, 0];
  k.prism(nose, 3.06, '#efeee9', 0, 0, 0, across);
  far.prism(nose, 3.06, '#e9e8e3', 0, 0, 0, across).box(3.1, 0.5, 19, '#b3202a', 0, 2.05, 0).box(2.4, 0.9, 15, '#26262a', 0, 0.55, 0).box(2, 0.4, 12, '#8f9294', 0, 3.9, 0);
  for (const s of [-1, 1]) {
    k.box(0.03, 0.62, 18.9, '#b3202a', s * 1.53, 1.92, 0).box(0.035, 0.07, 19, '#b3202a', s * 1.53, 1.3, 0).box(0.035, 0.06, 17.6, '#b3202a', s * 1.53, 3.52, 0);
    for (let i = 0; i < 9; i++) { const z = -5.4 + i * 1.35; k.box(0.05, 0.66, 1.06, '#8d9093', s * 1.53, 2.86, z); for (let q = 0; q < 5; q++) k.box(0.07, 0.035, 1, '#4b4e51', s * 1.53, 2.62 + q * 0.12, z); }
    for (const e of [-1, 1]) {
      k.box(0.05, 0.7, 0.8, GLASS, s * 1.53, 2.86, e * 8.35).box(0.05, 1.9, 0.72, '#dcdad2', s * 1.53, 2.12, e * 7.25).box(0.06, 0.5, 0.42, GLASS, s * 1.53, 2.72, e * 7.25);
      for (const q of [-1, 1]) k.cyl(0.02, 0.02, 1.5, '#d6c25a', s * 1.58, 1.9, e * 7.25 + q * 0.46, 6);
      for (let q = 0; q < 3; q++) k.box(0.2, 0.04, 0.5, '#5a5752', s * 1.5, 0.4 + q * 0.3, e * 7.25);
      lit.box(0.07, 0.62, 0.72, '#ffe2a8', s * 1.53, 2.86, e * 8.35);
    }
  }
  for (const e of [-1, 1]) {
    const tilt: [number, number, number] = [e * -0.458, 0, 0];
    for (const x of [-0.72, 0.72]) {
      k.box(1.2, 0.86, 0.05, '#20292e', 0, 0, 0, tilt, [x, 2.95, e * 9.4]).box(0.5, 0.03, 0.03, '#111', 0, 0, 0, [e * -0.458, 0, 0.5], [x * 0.8, 2.72, e * 9.54]);
      k.cyl(0.13, 0.13, 0.1, '#d9d5c5', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [x * 1.45, 1.72, e * 9.78]).cyl(0.1, 0.1, 0.34, '#4a4640', 0, 0, 0, 8, [Math.PI / 2, 0, 0], [x * 1.36, 1.08, e * 9.9]).cyl(0.23, 0.23, 0.05, '#6b6660', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [x * 1.36, 1.08, e * 10.1]);
      k.cyl(0.05, 0.1, 0.3, '#c9a94a', 0, 0, 0, 8, [Math.PI / 2, 0, 0], [x * 0.7, 3.82, e * 8.8]);
    }
    k.box(3.08, 0.6, 0.05, '#b3202a', 0, 1.94, e * 9.77).box(0.62, 0.34, 0.24, '#d9d5c5', 0, 3.62, e * 9.06).box(2.9, 0.5, 0.12, '#d8b32c', 0, 0, 0, [e * 0.35, 0, 0], [0, 0.62, e * 9.75]).box(0.3, 0.3, 0.5, '#3b3936', 0, 1.02, e * 9.85);
    for (let i = 0; i < 6; i++) k.box(0.22, 0.52, 0.02, '#1c1c1e', 0, 0, 0, [e * 0.35, 0, 0.5], [-1.2 + i * 0.48, 0.62, e * 9.83]);
  }
  k.box(2.5, 0.24, 18.6, IRON, 0, 0.98, 0).box(2.6, 0.7, 3.6, '#3a3b3d', 0, 0.62, 0).box(2.72, 0.4, 2.6, '#6a6d70', 0, 0.62, 0);
  k.box(1.9, 0.34, 4.4, '#8f9294', 0, 3.9, -2.4).box(1.9, 0.34, 4.4, '#8f9294', 0, 3.9, 2.9).box(1.2, 0.3, 1.5, '#d9d7d0', 0, 3.88, 7.4).box(1.2, 0.3, 1.5, '#d9d7d0', 0, 3.88, -7.4);
  for (let i = 0; i < 6; i++) k.cyl(0.36, 0.36, 0.05, '#4b4e51', 0, 4.09, -4.1 + i * 0.7 + (i > 2 ? 3.1 : 0), 12);
  pantograph(k, -5.7, 3.86, up);
  pantograph(k, 5.9, 3.86, false);
  for (let i = 0; i < 5; i++) k.cyl(0.05, 0.05, 0.24, '#7a3a2a', 0.98, 3.86, -4.6 + i * 2.3, 8);
  k.tube([[0.98, 4.0, -5.4], [0.98, 4.0, 0], [0.98, 4.0, 5.4]], 0.02, '#a0662c');
  bogie(k, -5.7, 'loco');
  bogie(k, 5.7, 'loco');
  return { len: 20.6, pivot: 5.7, doors: [], body: k.geometry(), lit: lit.geometry(), far: far.geometry(), seats: false, wire: up };
}

const ribs = (color: string) => (k: Kit, _: Kit, L: number): void => { for (let i = 0; i < 9; i++) k.box(2.3, 0.05, 0.09, color, 0, 3.93, (i - 4) * (L / 9.6)); };
const vents = (k: Kit, _: Kit, L: number): void => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.box(0.34, 0.16, 0.42, '#7b7f82', s * 0.72, 3.94, (i - 3) * (L / 7.6)).box(0.4, 0.04, 0.5, '#8d9194', s * 0.72, 4.03, (i - 3) * (L / 7.6)); };
/** The slanted yellow lines that mark an unreserved coach. */
const free = (k: Kit, L: number, W: number, inset: number, gap: number): void => { for (const s of [-1, 1]) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) k.box(0.05, 0.8, 0.07, '#efe04a', 0, 0, 0, [e * 0.22, 0, 0], [s * W, 2.4, e * (L / 2 - inset - i * gap)]); };
const cooler = (k: Kit, _: Kit, L: number): void => { for (const e of [-1, 1]) { k.box(2.1, 0.26, 2.7, '#a3a7a9', 0, 4.02, e * (L / 2 - 2.6)); for (let i = 0; i < 3; i++) k.cyl(0.32, 0.32, 0.05, '#53585c', 0, 4.17, e * (L / 2 - 1.8 - i * 0.8), 12); } };

/** A flat cab end with two big panes for multiple units. */
function cab(k: Kit, lit: Kit, L: number, lower: string, upper: string, stripe: string, slope: number): void {
  const z = -L / 2 + 1.7;
  const f = (y: number): number => -L / 2 + Math.max(0, y - 2.1) * slope;
  const shape: [number, number][] = [[-z, 1], [-f(1), 1], [-f(2.1), 2.1], [-f(3.3), 3.3], [-f(3.72) + 0.12, 3.72], [-z, 3.72]];
  k.prism(shape, 3.3, upper, 0, 0, 0, [0, Math.PI / 2, 0]);
  const tilt: [number, number, number] = [Math.atan(slope), 0, 0];
  k.box(3.34, 0.86, 1.7, lower, 0, 1.5, z - 0.86).box(3.36, 0.16, 1.74, stripe, 0, 2.02, z - 0.87);
  for (const x of [-0.78, 0.78]) {
    k.box(1.36, 0.86, 0.06, GLASS, 0, 0, 0, tilt, [x, 2.78, f(2.78) - 0.01]).box(0.6, 0.03, 0.03, '#111', 0, 0, 0, [Math.atan(slope), 0, 0.7], [x, 2.55, f(2.55) - 0.05]);
    k.cyl(0.16, 0.16, 0.08, '#d9d5c5', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [x * 1.5, 1.62, -L / 2 - 0.03]).cyl(0.05, 0.1, 0.3, '#c9a94a', 0, 0, 0, 8, [Math.PI / 2, 0, 0], [x * 0.6, 3.84, -L / 2 + 0.9]);
    k.box(0.05, 0.62, 0.7, GLASS, x > 0 ? 1.66 : -1.66, 2.76, z - 0.66);
    lit.box(0.07, 0.5, 0.6, '#ffe2a8', x > 0 ? 1.66 : -1.66, 2.76, z - 0.66);
  }
  k.box(0.5, 0.2, 0.16, '#d9d5c5', 0, 3.5, f(3.5) - 0.04).box(2.6, 0.5, 0.1, '#d8b32c', 0, 0, 0, [0.3, 0, 0], [0, 0.6, -L / 2 - 0.02]).box(0.3, 0.3, 0.6, '#3b3936', 0, 0.98, -L / 2 - 0.2);
  k.box(1.5, 0.22, 0.05, '#17191a', 0, 3.36, f(3.36) - 0.05);
  lit.box(1.3, 0.14, 0.06, '#ff9a2e', 0, 3.36, f(3.36) - 0.06);
}

const cars = new Map<string, Car>();
const make: Record<string, () => Car> = {
  loco: () => loco(true),
  dead: () => loco(false),
  lhbGen: () => build({ len: 23.6, pivot: 7.45, shape: 'lhb', base: '#a32026', roof: '#8d9092', bands: [[2.42, 0.98, '#8e9194']], doors: [[-10, 0.95], [10, 0.95]], win: { w: 1.02, h: 0.78, y: 2.42, pitch: 1.62, kind: 'bars' }, leaf: '#a32026', seats: true, more: (k, l, L) => { ribs('#7b7e80')(k, l, L); free(k, L, 1.63, 2.12, 0.21); } }),
  lhbSleep: () => build({ len: 23.6, pivot: 7.45, shape: 'lhb', base: '#a32026', roof: '#94979a', bands: [[2.42, 0.98, '#a5a8aa']], doors: [[-10, 0.95], [10, 0.95]], win: { w: 0.86, h: 0.72, y: 2.4, pitch: 1.36, kind: 'bars' }, leaf: '#8e9194', seats: true, more: ribs('#7b7e80') }),
  lhbAc: () => build({ len: 23.6, pivot: 7.45, shape: 'lhb', base: '#a32026', roof: '#a0a3a5', bands: [[2.42, 0.98, '#c4c6c7'], [1.92, 0.05, '#e4e0d4']], doors: [[-10, 0.95], [10, 0.95]], win: { w: 1.42, h: 0.8, y: 2.45, pitch: 2.05, kind: 'ac' }, leaf: '#7a171c', more: cooler }),
  lhbPower: () => build({ len: 21.2, pivot: 7, shape: 'lhb', base: '#a32026', roof: '#7f8284', bands: [[2.42, 0.5, '#8e9194']], doors: [[8.4, 0.95]], win: { w: 0.8, h: 0.6, y: 2.45, pitch: 1.6, kind: 'bars' }, leaf: '#7a171c', blank: [[-10, 5]], more: (k) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { k.box(0.05, 1.5, 1.7, '#6f7274', s * 1.62, 2.3, -8.2 + i * 2.5); for (let q = 0; q < 7; q++) k.box(0.08, 0.05, 1.6, '#45484a', s * 1.62, 1.7 + q * 0.2, -8.2 + i * 2.5); } for (const z of [-6, -2]) k.cyl(0.16, 0.16, 0.5, '#3a3b3d', 0.5, 4.1, z, 10).box(1.4, 0.2, 2, '#6f7274', -0.3, 4.05, z); } }),
  icfGen: () => build({ len: 22.3, pivot: 7.39, shape: 'icf', base: '#1f3f86', roof: '#8a8f93', bands: [[2.36, 0.94, '#7ea6d8']], doors: [[-9.7, 0.82], [9.7, 0.82]], win: { w: 0.62, h: 0.66, y: 2.4, pitch: 0.94, kind: 'open' }, leaf: '#7ea6d8', seats: true, more: (k, l, L) => { vents(k, l, L); free(k, L, 1.63, 1.6, 0.15); } }),
  icfSleep: () => build({ len: 22.3, pivot: 7.39, shape: 'icf', base: '#1f3f86', roof: '#7f8488', bands: [[2.36, 0.94, '#8fb4e0'], [1.84, 0.05, '#e9e4d2']], doors: [[-9.7, 0.82], [9.7, 0.82]], win: { w: 0.7, h: 0.66, y: 2.4, pitch: 1.22, kind: 'open' }, leaf: '#1f3f86', seats: true, more: vents }),
  icfGuard: () => build({ len: 22.3, pivot: 7.39, shape: 'icf', base: '#1f3f86', roof: '#8a8f93', bands: [[2.36, 0.94, '#7ea6d8']], doors: [[-9.7, 0.82], [-0.6, 0.82], [9.7, 0.82]], win: { w: 0.62, h: 0.66, y: 2.4, pitch: 0.94, kind: 'open' }, leaf: '#7ea6d8', seats: true, blank: [[2.5, 9]], more: (k, l, L) => { vents(k, l, L); for (const s of [-1, 1]) for (const z of [3.8, 6.6]) k.box(0.05, 1.9, 1.7, '#6f95c8', s * 1.62, 2.15, z).box(0.07, 1.9, 0.04, '#17306a', s * 1.62, 2.15, z).box(0.07, 0.06, 0.5, '#c9ccd0', s * 1.63, 2.1, z + 0.3); } }),
  demuCab: () => build({ len: 21.4, pivot: 7.2, shape: 'emu', base: '#efe3bd', roof: '#7e8386', bands: [[1.5, 0.86, '#23418c'], [2.02, 0.14, '#e8b81f']], doors: [[-0.6, 1.15], [6.6, 1.15]], win: { w: 0.78, h: 0.7, y: 2.62, pitch: 1.12, kind: 'open' }, leaf: '#23418c', seats: true, cab: true, blank: [[-9, -1.4]], more: (k, l, L) => { cab(k, l, L, '#23418c', '#efe3bd', '#e8b81f', 0.34); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { k.box(0.05, 1, 1.4, '#a59c82', s * 1.68, 2.66, -7 + i * 1.62); for (let q = 0; q < 6; q++) k.box(0.08, 0.05, 1.32, '#6a6450', s * 1.68, 2.26 + q * 0.16, -7 + i * 1.62); } for (const z of [-7, -4.6]) k.cyl(0.13, 0.13, 0.4, '#26262a', 0.8, 3.95, z, 10).box(1.7, 0.18, 1.6, '#5f6467', -0.2, 3.95, z); } }),
  demuMid: () => build({ len: 21.2, pivot: 7.2, shape: 'emu', base: '#efe3bd', roof: '#868b8e', bands: [[1.5, 0.86, '#23418c'], [2.02, 0.14, '#e8b81f']], doors: [[-5.6, 1.15], [5.6, 1.15]], win: { w: 0.78, h: 0.7, y: 2.62, pitch: 1.12, kind: 'open' }, leaf: '#23418c', seats: true, more: vents }),
  memuCab: () => build({ len: 21.4, pivot: 7.3, shape: 'emu', base: '#e6e6e2', roof: '#9a9ea0', bands: [[1.36, 0.6, '#7d1f4f'], [1.74, 0.1, '#e07a2a'], [3.2, 0.2, '#7d1f4f']], doors: [[-3, 1.35], [3.6, 1.35]], win: { w: 1.2, h: 0.82, y: 2.52, pitch: 1.66, kind: 'open' }, leaf: '#e07a2a', seats: true, cab: true, wire: true, blank: [[-9, -4]], more: (k, l, L) => { cab(k, l, L, '#7d1f4f', '#e6e6e2', '#e07a2a', 0.12); pantograph(k, -4.4, 3.98, true); for (const s of [-1, 1]) k.box(0.05, 0.9, 2.2, '#b5b7b8', s * 1.68, 2.52, -6.6); for (const z of [0, 4]) k.box(1.8, 0.3, 2.4, '#84888b', 0, 3.98, z); } }),
  memuMid: () => build({ len: 21.2, pivot: 7.3, shape: 'emu', base: '#e6e6e2', roof: '#a3a7a9', bands: [[1.36, 0.6, '#7d1f4f'], [1.74, 0.1, '#e07a2a'], [3.2, 0.2, '#7d1f4f']], doors: [[-6.8, 1.35], [0, 1.35], [6.8, 1.35]], win: { w: 1.2, h: 0.82, y: 2.52, pitch: 1.66, kind: 'open' }, leaf: '#e07a2a', seats: true, more: vents }),
  humsafar: () => build({ len: 23.6, pivot: 7.45, shape: 'lhb', base: '#1d3f7a', roof: '#a0a3a5', bands: [[2.44, 0.98, '#2c5ea6'], [1.86, 0.1, '#e8772a'], [1.72, 0.1, '#f1efe6'], [1.58, 0.1, '#3a9a52'], [3.08, 0.05, '#e8772a']], doors: [[-10, 0.95], [10, 0.95]], win: { w: 1.42, h: 0.8, y: 2.45, pitch: 2.05, kind: 'ac' }, leaf: '#16305e', more: (k, l, L) => { cooler(k, l, L); for (const s of [-1, 1]) for (const e of [-1, 1]) for (const [i, c] of ['#e8772a', '#f1efe6', '#3a9a52'].entries()) k.box(0.05, 1.9, 0.16, c, 0, 0, 0, [e * 0.7, 0, 0], [s * 1.62, 2.1, e * (L / 2 - 3.2 + i * 0.3)]); } }),
  humPower: () => build({ len: 21.2, pivot: 7, shape: 'lhb', base: '#1d3f7a', roof: '#7f8284', bands: [[1.86, 0.1, '#e8772a'], [1.72, 0.1, '#f1efe6'], [1.58, 0.1, '#3a9a52']], doors: [[8.4, 0.95]], win: { w: 0.8, h: 0.6, y: 2.45, pitch: 1.6, kind: 'bars' }, leaf: '#16305e', blank: [[-10, 5]], more: (k) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { k.box(0.05, 1, 2, '#54719f', s * 1.62, 2.6, -7.8 + i * 3); for (let q = 0; q < 5; q++) k.box(0.08, 0.05, 1.9, '#2a3f68', s * 1.62, 2.2 + q * 0.2, -7.8 + i * 3); } k.cyl(0.16, 0.16, 0.5, '#3a3b3d', 0.5, 4.1, -4, 10); } }),
};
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
