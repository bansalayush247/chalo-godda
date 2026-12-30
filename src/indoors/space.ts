import * as THREE from 'three';
import { scrap } from '../city';
import { glow, Kit, solid, type Act, type Human, type Look, type Pose, type V3 } from '../models';
import type { Play, Stage, Use } from '../play';
import type { Fitter, Floor, Room } from '../rooms';
import type { Thing } from '../shops/stock';
import { measures } from '../street/props';
import { cut, inkPaint, litPaint, ratio } from './prints';

export type Side = 'back' | 'left' | 'right' | 'front';
/** A floor rectangle: x0, z0, x1, z1. */
export type Box = [number, number, number, number];
export const PI = Math.PI;
const TURN: Record<Side, number> = { back: 0, left: PI / 2, right: -PI / 2, front: PI };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** A ready-made thing that is copied into rooms: painted parts, prints, screens and lights. */
export interface Item {
  k: Kit; ink: Kit; lit: Kit; glow: Kit;
  /** Simple shapes seen from afar; near by, the modelled things take their place. */
  far: Kit; near: Thing[];
  /** Stands a modelled thing in the item, stretched to a width, height and depth in metres; a 0 keeps the proportions. */
  real: (name: string, x: number, y: number, z: number, w?: number, h?: number, d?: number, ry?: number, tint?: string) => void;
}
const made = new Map<string, Item>();
export function item(key: string, make: (i: Item) => void): Item {
  let it = made.get(key);
  if (!it) {
    const near: Thing[] = [];
    it = { k: new Kit(), ink: new Kit(), lit: new Kit(), glow: new Kit(), far: new Kit(), near, real: (name, x, y, z, w = 0, h = 0, d = 0, ry = 0, tint = '') => {
      const m = measures(name);
      const [a, b, c] = [w / m[0], h / m[1], d / m[2]];
      const k = a || b || c || 1;
      near.push({ name, x, y, z, ry, rx: 0, rz: 0, size: [a || k, b || k, c || k], tint });
    } };
    make(it);
    made.set(key, it);
  }
  return it;
}
/** A set of furniture with its floor area. Its back edge is z = 0 and its front looks along +z. */
export interface Piece {
  w: number; d: number;
  /** The part of the wall it hides: its height, or from and to. */
  tall?: number | [number, number];
  /** Parts nobody can walk through; the whole area when left out. */
  solids?: Box[];
  /** Where the player stands to use it. It always stays reachable. */
  spot?: [number, number];
  /** One of many seats in a block with aisles: its way is not checked, which saves much time. */
  loose?: boolean;
  draw: (t: Frame) => void;
}
export interface Actor { readonly h: Human; ready: boolean; x: number; z: number; turn: number; pose: Pose; seat: number; acts: [Act | null, number][]; at: number; left: number; off: boolean; walk: [number, number][] | null }
export interface Who { x: number; z: number; turn?: number; look?: Partial<Look>; pose?: Pose; seat?: number; acts?: [Act | null, number][]; y?: number; seed?: number }

const OTHER: Record<Side, Side> = { left: 'right', right: 'left', back: 'back', front: 'front' };
const C = 0.16;
const from = new Int32Array(12000);
const line = new Int32Array(12000);

/** Furnishes one room: keeps the way in clear, never overlaps two things and never closes off a place the player needs. */
export class Space {
  readonly w: number;
  readonly d: number;
  readonly h: number;
  readonly r: () => number;
  readonly play: Play;
  readonly ink = new Kit();
  readonly lit = new Kit();
  readonly far = new Kit();
  readonly near: Thing[] = [];
  readonly cast: Actor[] = [];
  readonly shine = glow;
  /** Real pieces of furniture placed so far. */
  count = 0;
  private nx: number;
  private nz: number;
  private grid: Uint8Array;
  private taken: Box[] = [];
  private needs: number[] = [];
  private hung: [Side, number, number, number, number][] = [];
  private props = new Set<THREE.Mesh>();
  private zone: number;
  /** Half of the rooms swap left and right, so equal layouts still differ. */
  private mirror: boolean;

  constructor(readonly f: Room) {
    ({ w: this.w, d: this.d, h: this.h } = f.plan);
    this.play = f.play;
    this.r = f.r;
    this.mirror = (f.plan.seed >> 3) % 2 === 1;
    this.nx = Math.max(1, Math.floor(this.w / C));
    this.nz = Math.max(1, Math.floor(this.d / C));
    this.grid = new Uint8Array(this.nx * this.nz);
    this.zone = this.d < 2.9 ? 1.2 : 1.42;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const [x, z] = this.mid(j * this.nx + i); if (Math.abs(x) > this.w / 2 - 0.41 || z > -0.41 || z < -this.d + 0.41) this.grid[j * this.nx + i] = 100; }
    f.tick((dt) => this.live(dt));
    f.onClose(() => this.props.forEach((p) => scrap(p)));
  }
  one<T>(a: readonly T[]): T {
    return a[Math.floor(this.r() * a.length)];
  }
  get area(): number { return this.w * this.d; }

  private mid(k: number): [number, number] {
    return [-this.w / 2 + ((k % this.nx) + 0.5) * (this.w / this.nx), -((Math.floor(k / this.nx) + 0.5) * this.d) / this.nz];
  }
  private cell(x: number, z: number): number {
    const i = Math.min(this.nx - 1, Math.max(0, Math.floor(((x + this.w / 2) / this.w) * this.nx)));
    return Math.min(this.nz - 1, Math.max(0, Math.floor((-z / this.d) * this.nz))) * this.nx + i;
  }
  /** Marks every spot that can be reached from a cell; gives the number found. */
  private flood(start: number): number {
    const { grid, nx } = this;
    const n = grid.length;
    from.fill(-1, 0, n);
    if (grid[start]) return 0;
    let [head, tail] = [0, 1];
    line[0] = start;
    from[start] = start;
    while (head < tail) {
      const k = line[head++];
      const i = k % nx;
      for (const m of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (m >= 0 && m < n && from[m] < 0 && !grid[m]) { from[m] = k; line[tail++] = m; }
    }
    return tail;
  }
  private get door(): number { return this.cell(0, -0.95); }
  private mark(b: Box, by: number): void {
    const pad = 0.37;
    for (let j = 0; j < this.nz; j++) {
      const z = -((j + 0.5) * this.d) / this.nz;
      if (z < b[1] - pad || z > b[3] + pad) continue;
      for (let i = 0; i < this.nx; i++) { const x = -this.w / 2 + ((i + 0.5) * this.w) / this.nx; if (x > b[0] - pad && x < b[2] + pad) this.grid[j * this.nx + i] += by; }
    }
  }
  /** The reachable cell closest to a point, or -1 when none is near. Needs a flood first. */
  private close(x: number, z: number, max: number): number {
    let [best, bd] = [-1, max];
    for (let k = 0; k < this.grid.length; k++) { if (from[k] < 0) continue; const [a, b] = this.mid(k); const d = Math.hypot(a - x, b - z); if (d < bd) [best, bd] = [k, d]; }
    return best;
  }
  private clash(b: Box): boolean {
    if (b[0] < -this.w / 2 - 0.02 || b[2] > this.w / 2 + 0.02 || b[1] < -this.d - 0.02 || b[3] > 0.02) return true;
    if (b[0] < Math.min(1.4, this.w / 2) && b[2] > -Math.min(1.4, this.w / 2) && b[3] > -this.zone + 0.02) return true;
    return this.taken.some((t) => b[0] < t[2] - 0.015 && b[2] > t[0] + 0.015 && b[1] < t[3] - 0.015 && b[3] > t[1] + 0.015);
  }
  /** Puts a piece at an exact spot, or gives null when it does not fit there. */
  try(p: Piece, x: number, z: number, turn = 0): Frame | null {
    const t = new Frame(this, x, z, turn);
    const area = t.box([-p.w / 2, 0, p.w / 2, p.d]);
    const thin = p.d < 0.1;
    if (!thin && this.clash(area)) return null;
    const solids = (p.solids ?? [[-p.w / 2, 0, p.w / 2, p.d]]).map((b) => t.box(b as Box));
    solids.forEach((b) => this.mark(b, 1));
    if (p.loose) { if (p.spot) t.spot = t.at(...p.spot); } else if (solids.length || p.spot) {
      const found = this.flood(this.door);
      const spot = p.spot && t.at(...p.spot);
      const at = spot ? this.close(spot[0], spot[1], 0.42) : 0;
      if (!found || at < 0 || this.needs.some((k) => from[k] < 0)) { solids.forEach((b) => this.mark(b, -1)); return null; }
      if (spot) { this.needs.push(at); t.spot = this.mid(at); }
    }
    if (!thin) this.taken.push(area);
    solids.forEach((b) => this.f.solid(...b));
    this.count++;
    p.draw(t);
    return t;
  }
  /** Puts a piece against a wall, at the first place where it fits. */
  place(p: Piece, sides: readonly Side[] = ['back', 'left', 'right'], prefer: 'mid' | 'ends' | 'any' | 'door' = 'any'): Frame | null {
    for (const s of sides) {
      const side = this.mirror ? OTHER[s] : s;
      const flat = side === 'back' || side === 'front';
      const [a, b] = flat ? [-this.w / 2 + p.w / 2, this.w / 2 - p.w / 2] : [-this.d + p.w / 2, -p.w / 2 - (this.d > 4.4 ? 0.5 : 0)];
      if (b < a - 0.02) continue;
      const tries: number[] = [];
      for (let q = a; q <= b + 0.001; q += Math.max(0.1, Math.min(0.24, (b - a) / 6 || 1))) tries.push(q);
      tries.push(b);
      const goal = prefer === 'mid' ? (a + b) / 2 : prefer === 'door' ? (flat ? b : b - 0.65) : prefer === 'ends' ? (flat && this.r() < 0.5 ? b : a) : a + this.r() * (b - a);
      tries.sort((m, n) => Math.abs(m - goal) - Math.abs(n - goal));
      for (const q of tries) {
        const [x, z] = side === 'back' ? [q, -this.d] : side === 'front' ? [q, 0] : side === 'left' ? [-this.w / 2, q] : [this.w / 2, q];
        const [lo, hi] = Array.isArray(p.tall) ? p.tall : [0, p.tall ?? 0];
        if (hi && this.covered(side, q - p.w / 2, q + p.w / 2, lo, hi)) continue;
        const t = this.try(p, x, z, TURN[side]);
        if (!t) continue;
        if (hi) this.hung.push([side, q - p.w / 2, q + p.w / 2, lo, hi]);
        t.side = side;
        return t;
      }
    }
    return null;
  }
  /** Rows of the same piece over an area, front to back; stops at max. */
  rows(p: Piece, area: Box, gapX: number, gapZ: number, turn = 0, max = 99): Frame[] {
    const out: Frame[] = [];
    const flat = Math.abs(Math.sin(turn)) < 0.5;
    const [pw, pd] = flat ? [p.w, p.d] : [p.d, p.w];
    const [cols, lanes] = [Math.floor((area[2] - area[0] + gapX) / (pw + gapX)), Math.floor((area[3] - area[1] + gapZ) / (pd + gapZ))];
    const x0 = (area[0] + area[2]) / 2 - ((cols - 1) * (pw + gapX)) / 2;
    for (let j = 0; j < lanes; j++) for (let i = 0; i < cols && out.length < max; i++) {
      const [cx, cz] = [x0 + i * (pw + gapX), area[1] + pd / 2 + j * (pd + gapZ)];
      const t = this.try(p, cx - (Math.sin(turn) * p.d) / 2, cz - (Math.cos(turn) * p.d) / 2, turn);
      if (t) out.push(t);
    }
    return out;
  }
  /** Tries a list of pieces along the walls until n of them stand. */
  fill(list: (() => Piece)[], n: number, sides?: readonly Side[]): number {
    let placed = 0;
    for (let i = 0; i < list.length && placed < n; i++) if (this.place(list[i](), sides ?? this.one([['left', 'right', 'back'], ['right', 'left', 'back'], ['back', 'right', 'left']] as const), 'any')) placed++;
    return placed;
  }
  /** Dresses what is still a big empty floor: the side walls from the door inwards, then islands in the middle. */
  furnish(edge: (() => Piece)[], isle: (() => Piece)[], share = 0.36): void {
    const goal = Math.max(12, this.area * share);
    const full = (): boolean => (this.flood(this.door) * this.area) / this.grid.length < goal;
    for (let i = 0; i < edge.length && !full(); i++) this.place(edge[i](), i % 2 ? ['left', 'right'] : ['right', 'left'], 'door');
    if (!isle.length) return;
    let n = Math.floor(this.r() * isle.length);
    const last = n + isle.length * (this.area > 110 ? 2 : 1);
    const flip = this.r() < 0.5 ? 1 : -1;
    for (let z = -2.1; z > -this.d + 2.2; z -= 2.1) for (const x of this.w > 7.4 ? [-this.w * 0.26, this.w * 0.26] : [0]) {
      if (n >= last || full()) return;
      const p = isle[n % isle.length]();
      if ([0, 0.5, -0.5].some((e) => this.try(p, x * flip + e, z - p.d, 0))) n++;
    }
  }
  /** A reachable standing spot near a point, kept free from now on. */
  spot(x: number, z: number): [number, number] {
    this.flood(this.door);
    const k = this.close(x, z, 99);
    if (k < 0) return [0, -0.95];
    this.needs.push(k);
    return this.mid(k);
  }
  /** Keeps a floor area free of furniture. */
  keep(...b: Box): void {
    this.taken.push(b);
  }
  /** Waypoints around the furniture. Straight there when no way is known. */
  path(x0: number, z0: number, x1: number, z1: number): [number, number][] {
    this.fillAll();
    const start = this.close(x0, z0, 1.2);
    if (start < 0 || !this.flood(start)) return [[x1, z1]];
    const end = this.close(x1, z1, 1.2);
    if (end < 0) return [[x1, z1]];
    const way: [number, number][] = [];
    for (let k = end; k !== start; k = from[k]) way.unshift(this.mid(k));
    const out: [number, number][] = [];
    let [at, i]: [[number, number], number] = [this.mid(start), 0];
    while (i < way.length) {
      let far = i;
      for (let k = way.length - 1; k > i; k--) if (this.sees(at, way[k])) { far = k; break; }
      out.push((at = way[far]));
      i = far + 1;
    }
    if (out.length) out.pop();
    return [...out, [x1, z1]];
  }
  private fillAll(): void {
    for (let k = 0; k < this.grid.length; k++) from[k] = this.grid[k] ? -1 : k;
  }
  private sees(a: [number, number], b: [number, number]): boolean {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08);
    for (let i = 0; i <= n; i++) if (this.grid[this.cell(a[0] + ((b[0] - a[0]) * i) / (n || 1), a[1] + ((b[1] - a[1]) * i) / (n || 1))]) return false;
    return true;
  }

  private covered(side: Side, a: number, b: number, y0: number, y1: number): boolean {
    return this.hung.some(([s, p, q, lo, hi]) => s === side && a < q - 0.01 && b > p + 0.01 && y0 < hi && y1 > lo);
  }
  wall(side: Side, at: number, off = 0): [number, number] {
    return side === 'back' ? [at, -this.d + off] : side === 'front' ? [at, -off] : side === 'left' ? [-this.w / 2 + off, at] : [this.w / 2 - off, at];
  }
  /** Finds free wall for something w by h with its middle at height y. */
  free(w: number, h: number, y: number, sides: readonly Side[] = ['back', 'left', 'right'], goal?: number): { side: Side; at: number } | null {
    for (const side of sides) {
      const flat = side === 'back' || side === 'front';
      const [a, b] = flat ? [-this.w / 2 + w / 2 + 0.08, this.w / 2 - w / 2 - 0.08] : [-this.d + w / 2 + 0.08, -w / 2 - 0.12];
      if (b < a) continue;
      const g = goal ?? a + this.r() * (b - a);
      const tries: number[] = [];
      for (let q = a; q <= b; q += 0.2) tries.push(q);
      tries.sort((m, n) => Math.abs(m - g) - Math.abs(n - g));
      const at = tries.find((q) => !(side === 'front' && Math.abs(q) < this.f.plan.doorW / 2 + w / 2 + 0.15) && !this.covered(side, q - w / 2 - 0.05, q + w / 2 + 0.05, y - h / 2, y + h / 2));
      if (at === undefined) continue;
      this.hung.push([side, at - w / 2, at + w / 2, y - h / 2, y + h / 2]);
      return { side, at };
    }
    return null;
  }
  /** Hangs a print where there is free wall. frame gives it a coloured border. */
  hang(name: string, w: number, y: number, sides?: readonly Side[], frame = '', goal?: number): boolean {
    const h = w * ratio(name);
    const top = Math.min(y, this.h - h / 2 - 0.08);
    const at = this.free(w, h, top, sides, goal);
    if (!at) return false;
    this.stick(name, at.side, at.at, top, w, frame);
    if (name === 'clock') { const [x, z] = this.wall(at.side, at.at, 0.028); this.f.hands(x, top, z, TURN[at.side], w * 0.36); }
    return true;
  }
  /** Puts a print on a wall without asking for space. */
  stick(name: string, side: Side, at: number, y: number, w: number, frame = '', off = 0.02): void {
    const [x, z] = this.wall(side, at, off + (frame ? 0.02 : 0));
    this.ink.add(cut(name, w), '#ffffff', 0, 0, 0, [0, TURN[side], 0], [x, y, z]);
    if (frame) { const h = w * ratio(name); const [bx, bz] = this.wall(side, at, 0.018); this.f.kit.box(w + 0.07, h + 0.07, 0.03, frame, 0, 0, 0, [0, TURN[side], 0], [bx, y, bz]); }
  }
  /** A print lying flat in the room, w by d, with its middle at x, z. */
  rug(name: string, x: number, z: number, w: number, d: number, turn = 0): void {
    this.ink.add(cut(name, w, d), '#ffffff', 0, 0, 0, [-PI / 2, turn, 0], [x, 0.011, z]);
  }
  /** A print that shines by itself, such as stained glass. */
  pane(name: string, x: number, y: number, z: number, w: number, turn: number, h?: number): void {
    this.lit.add(cut(name, w, h), '#ffffff', 0, 0, 0, [0, turn, 0], [x, y, z]);
  }
  window(side: Side, goal?: number, w = 1.1, h = 1.1, y = 1.6): boolean {
    const room = Math.min(h, this.h - 1.25);
    const at = this.free(w + 0.25, room + 0.25, y, [side], goal);
    if (at) this.f.window(at.side, at.at, y, w, room, 5, this.one(['#6d5138', '#2f5d50', '#3e5f80', '#e9e5da']));
    return Boolean(at);
  }
  /** Small things every such room has on its walls: switchboard, stains, clock, calendar and a few prints. */
  dress(prints: string[], n = 5): void {
    const { kit } = this.f;
    const plug = this.free(0.34, 0.3, 1.45, ['right', 'left', 'back'], -0.9);
    if (plug) {
      const [x, z] = this.wall(plug.side, plug.at, 0.03);
      const turn = TURN[plug.side];
      kit.box(0.3, 0.24, 0.05, '#efe9da', 0, 0, 0, [0, turn, 0], [x, 1.45, z]);
      for (let i = 0; i < 4; i++) kit.box(0.035, 0.06, 0.03, '#2a2522', -0.1 + i * 0.065, 0.02, 0.03, [0, turn, 0], [x, 1.45, z]);
      kit.box(0.03, Math.max(0.1, this.h - 1.6), 0.02, '#d8d2c4', 0, 0, 0, [0, turn, 0], [x, 1.57 + (this.h - 1.6) / 2, z]);
    }
    for (let i = 0; i < 3; i++) { const side = this.one<Side>(['left', 'right', 'back']); const span = side === 'back' ? this.w : this.d; if (span > 2.4) this.stick(this.one(['stain', 'stain', 'peel']), side, side === 'back' ? (this.r() - 0.5) * (span - 1.8) : -0.9 - this.r() * (span - 1.8), this.r() < 0.5 ? 0.6 : this.h - 0.5, 1 + this.r() * 0.7, '', 0.006 + i * 0.002); }
    this.hang('clock', 0.34, 2.25, ['back', 'right', 'left']);
    for (const p of prints.slice(0, n)) this.hang(p, p.startsWith('cal') ? 0.42 : p.startsWith('paint') || p === 'award' ? 0.6 : p === 'map' ? 0.95 : ratio(p) < 0.5 ? 0.72 : 0.52, p.startsWith('notice') ? 1.55 : 1.72, undefined, p.startsWith('paint') || p === 'award' || p === 'map' ? '#5b4632' : '');
  }
  /** Tube lights and fans spread over the ceiling. */
  lights(power = 9, fans = 1, kind: 'tube' | 'bulb' | 'panel' = 'tube'): void {
    const { f, w, d, h } = this;
    const n = this.area > 90 ? 4 : this.area > 42 ? 3 : this.area > 18 ? 2 : 1;
    const spots: [number, number][] = n === 4 ? [[-w / 4, -d * 0.27], [w / 4, -d * 0.27], [-w / 4, -d * 0.74], [w / 4, -d * 0.74]] : n === 3 ? [[0, -d * 0.2], [-w / 4, -d * 0.68], [w / 4, -d * 0.68]] : n === 2 ? (d > w ? [[0, -d * 0.25], [0, -d * 0.74]] : [[-w / 4, -d / 2], [w / 4, -d / 2]]) : [[0, -d / 2]];
    for (const [x, z] of spots) {
      if (kind === 'tube') f.tube(x, h - 0.1, z, this.d > this.w ? PI / 2 : 0, power);
      else if (kind === 'panel') { f.kit.box(0.64, 0.03, 0.64, '#cfcabd', x, h - 0.02, z); f.glow.box(0.56, 0.02, 0.56, '#fdfaf0', x, h - 0.04, z); f.lamp(x, h - 0.3, z, power); }
      else { f.kit.cyl(0.006, 0.006, 0.5, '#2a2522', x, h - 0.25, z, 4).cyl(0.03, 0.05, 0.08, '#2a2522', x, h - 0.52, z, 8); f.glow.ball(0.055, '#ffe6a8', x, h - 0.59, z); f.lamp(x, h - 0.65, z, power); }
    }
    for (let i = 0; i < fans; i++) f.fan(fans > 1 ? (i - 0.5) * (w / 2.2) : w > 5 ? w * 0.22 : 0, -d * 0.48, this.one([0, 0, 1.2]), this.one(['#7a5a3a', '#e6e0d0', '#4a5a66']));
  }

  /** Adds a person who keeps busy and looks up when the player comes near. The body is built when it is first needed. */
  who(o: Who): Actor {
    const { f } = this;
    const seed = o.seed ?? (f.plan.seed % 90000) + this.cast.length * 37;
    let body: Human | null = null;
    const a: Actor = {
      get h() { a.ready = true; return (body ??= f.person({ x: o.x, z: o.z, turn: o.turn, look: o.look, pose: o.pose, seatY: o.seat, y: o.y, seed })); },
      ready: false, x: o.x, z: o.z, turn: o.turn ?? 0, pose: o.pose ?? 'stand', seat: o.seat ?? 0.45, acts: o.acts ?? [[null, 3], ['talk', 1.6]], at: Math.floor(this.r() * 3), left: this.r() * 2, off: false, walk: null,
    };
    this.cast.push(a);
    return a;
  }
  /** Sends someone round the room for ever, stopping now and then. */
  stroll(a: Actor, act: Act | null): void {
    const go = (): void => {
      this.flood(this.door);
      let n = 0;
      for (let k = 0; k < this.grid.length; k++) if (from[k] >= 0) line[n++] = k;
      if (!n) return;
      const [x, z] = this.mid(line[Math.floor(Math.random() * n)]);
      a.walk = this.path(a.h.object.position.x, a.h.object.position.z, x, z);
    };
    a.acts = [];
    this.f.tick((dt) => {
      if (a.off) return;
      const o = a.h.object;
      if ((a.left -= dt) > 0) { a.h.pace = 0; return; }
      if (!a.walk?.length) { if (a.walk) { a.walk = null; a.left = 1.5 + Math.random() * 4; a.h.act(act, a.left); } else go(); return; }
      const [x, z] = a.walk[0];
      const [dx, dz] = [x - o.position.x, z - o.position.z];
      const gap = Math.hypot(dx, dz);
      const { me } = this.play;
      if (me.room === this.f) { const [mx, mz] = this.f.local(me.x, me.z); const near = Math.hypot(mx - o.position.x, mz - o.position.z); if (near < 0.8 && (mx - o.position.x) * dx + (mz - o.position.z) * dz > 0) { a.h.pace = 0; return; } }
      if (gap < 0.06) { a.walk.shift(); return; }
      const s = Math.min(gap, dt * 0.75);
      o.position.x += (dx / gap) * s;
      o.position.z += (dz / gap) * s;
      o.rotation.y += wrap(-Math.atan2(dx, -dz) - o.rotation.y) * Math.min(1, dt * 7);
      a.h.pace = 0.75;
      if (act === 'sweep') a.h.act('sweep', 0.3);
    });
  }
  private live(dt: number): void {
    const { me } = this.play;
    const here = me.room === this.f;
    const [mx, mz] = here ? this.f.local(me.x, me.z) : [99, 99];
    const next = this.cast.find((a) => !a.ready);
    if (next) next.h.glance = 0;
    for (const a of this.cast) {
      if (!a.ready) continue;
      const o = a.h.object;
      if (!a.off && a.acts.length && (a.left -= dt) < 0) {
        const [act, secs] = a.acts[a.at++ % a.acts.length];
        a.left = secs * (0.7 + Math.random() * 0.6);
        a.h.act(act, Infinity);
      }
      const [dx, dz] = [mx - o.position.x, mz - o.position.z];
      const rel = Math.hypot(dx, dz) < 3.4 ? wrap(Math.atan2(dx, -dz) + o.rotation.y) : 9;
      const want = Math.abs(rel) < 1.8 ? Math.max(-1, Math.min(1, rel)) : 0;
      a.h.glance += (want - a.h.glance) * Math.min(1, dt * 4);
    }
  }

  use(at: [number, number], en: string, hi: string, run: () => void | Promise<void>, when?: () => boolean, r = 1.3): Use {
    return this.f.use({ x: at[0], z: at[1], r, en, hi, run, when });
  }
  /** A thing to hold or lay down during a scene. It is freed when the scene ends. */
  prop(k: Kit, m?: THREE.Material): THREE.Mesh {
    const p = k.mesh(m);
    this.props.add(p);
    return p;
  }
  /** A broom that stays in the sweeper's hand and is freed with the room. */
  broom(): THREE.Mesh {
    const m = new Kit().cyl(0.012, 0.012, 0.5, '#a67c4e', 0, -0.2, 0, 5).cyl(0.02, 0.09, 0.42, '#c9a96a', 0, -0.62, 0, 8).mesh();
    this.f.onClose(() => scrap(m));
    return m;
  }
  /** Runs a scene with some of the people; afterwards everyone is back where they belong. */
  async scene(cast: (Actor | null | undefined)[], run: (s: Stage) => Promise<void>): Promise<void> {
    const { play } = this;
    if (play.busy) return;
    const who = cast.filter((a): a is Actor => Boolean(a));
    who.forEach((a) => { a.off = true; a.h.act(null); });
    try { await play.act(run); } finally {
      play.me.human.pose('stand');
      play.me.human.hold(null);
      play.me.human.hold(null, 'left');
      this.props.forEach((p) => scrap(p));
      this.props.clear();
      for (const a of who) {
        a.off = false;
        a.h.hold(null);
        a.h.hold(null, 'left');
        a.h.pace = 0;
        a.h.act(null);
        if (!a.walk) { a.h.object.position.x = a.x; a.h.object.position.z = a.z; a.h.object.rotation.y = a.turn; }
        a.h.pose(a.pose, a.seat);
      }
    }
  }
  /** Walks round the furniture to a point. */
  async walk(s: Stage, who: Human | 'me', x: number, z: number, speed = 1.7): Promise<void> {
    const [sx, sz] = who === 'me' ? this.f.local(this.play.me.x, this.play.me.z) : [who.object.position.x, who.object.position.z];
    for (const [px, pz] of this.path(sx, sz, x, z)) await s.go(who, px, pz, speed);
  }
  /** Seats the player somewhere: turn 0 faces the back wall. */
  async sit(s: Stage, x: number, z: number, turn: number, height = 0.45, pose: Pose = 'sit'): Promise<void> {
    const { me } = this.play;
    const [x0, z0] = [me.x, me.z];
    const [wx, wz] = this.f.world(x, z);
    const [h0, h1] = [me.h, -(this.f.plan.ry + turn)];
    me.human.pose(pose, height);
    await s.tween(0.55, (t) => { me.x = x0 + (wx - x0) * t; me.z = z0 + (wz - z0) * t; me.h = h0 + wrap(h1 - h0) * t; });
  }
  /** Gets up again at a standing spot. */
  async rise(s: Stage, to: [number, number]): Promise<void> {
    const { me } = this.play;
    const [x0, z0] = [me.x, me.z];
    const [wx, wz] = this.f.world(...to);
    me.human.pose('stand');
    await s.tween(0.5, (t) => { me.x = x0 + (wx - x0) * t; me.z = z0 + (wz - z0) * t; });
    me.y = this.f.plan.y;
  }
  /** Hands a thing from one person to another. */
  async pass(s: Stage, a: Human, b: Human, thing: THREE.Object3D): Promise<void> {
    a.hold(thing);
    a.act('give', 1.1);
    b.act('give', 1.1);
    await s.wait(0.55);
    a.hold(null);
    b.hold(thing);
    await s.wait(0.45);
  }
  finish(): void {
    if (this.near.length) { const mesh = this.far.mesh(solid); Object.assign(mesh.geometry.userData, { things: this.near, plain: 0 }); this.f.add(mesh); }
    for (const [k, m] of [[this.ink, inkPaint], [this.lit, litPaint]] as [Kit, THREE.Material][]) if (k.size) { const mesh = k.mesh(m); mesh.castShadow = false; this.f.add(mesh); }
  }
}

/** Local coordinates of one piece: z = 0 is its back edge, +z its front. */
export class Frame {
  /** Where the player stands, in room coordinates. */
  spot: [number, number] = [0, -0.95];
  side: Side = 'back';
  constructor(readonly q: Space, readonly x: number, readonly z: number, readonly turn: number) {}
  at(x: number, z: number): [number, number] {
    const [s, c] = [Math.sin(this.turn), Math.cos(this.turn)];
    return [this.x + x * c + z * s, this.z - x * s + z * c];
  }
  box(b: Box): Box {
    const [[ax, az], [bx, bz]] = [this.at(b[0], b[1]), this.at(b[2], b[3])];
    return [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)];
  }
  put(it: Item, x = 0, z = 0, turn = 0, y = 0, s = 1): this {
    const [px, pz] = this.at(x, z);
    const { f, ink, lit, far, near } = this.q;
    for (const [a, b] of [[f.kit, it.k], [ink, it.ink], [lit, it.lit], [f.glow, it.glow], [far, it.far]] as [Kit, Kit][]) if (b.size) a.stamp(b, px, y, pz, this.turn + turn, s);
    const [sn, c] = [Math.sin(this.turn + turn), Math.cos(this.turn + turn)];
    for (const o of it.near) near.push({ ...o, x: px + (o.x * c + o.z * sn) * s, y: y + o.y * s, z: pz + (o.z * c - o.x * sn) * s, ry: o.ry + this.turn + turn + PI, size: [o.size[0] * s, o.size[1] * s, o.size[2] * s] });
    return this;
  }
  /** Paints loose parts in local coordinates. */
  paint(fn: (k: Kit) => void, shine = false): this {
    const k = new Kit();
    fn(k);
    (shine ? this.q.f.glow : this.q.f.kit).stamp(k, this.x, 0, this.z, this.turn);
    return this;
  }
  /** A print standing upright, or lying when flat. */
  print(name: string, x: number, y: number, z: number, w: number, turn = 0, flat = false, lit = false, h?: number): this {
    const [px, pz] = this.at(x, z);
    (lit ? this.q.lit : this.q.ink).add(cut(name, w, h), '#ffffff', 0, 0, 0, [flat ? -PI / 2 : 0, this.turn + turn, 0] as V3, [px, y, pz]);
    return this;
  }
  /** Adds a person; turn 0 looks to the back of the piece, PI to its front. */
  who(o: Who): Actor {
    const [x, z] = this.at(o.x, o.z);
    return this.q.who({ ...o, x, z, turn: (o.turn ?? 0) + this.turn });
  }
}

/** Wraps a layout into a fitter for the rooms engine. */
export const room = (layout: (q: Space) => void): Fitter => (f) => { const q = new Space(f); layout(q); q.finish(); };

const WALLS: [string, string, string][] = [
  ['#ecd9c6', '#b98a6a', '#5b4632'], ['#d7e6d6', '#5f8f7a', '#3f5f50'], ['#cfe0ea', '#5b7f9c', '#33506b'], ['#f0e6c8', '#a98f52', '#6d5138'], ['#f3e3a8', '#8a6a3a', '#5b3f22'], ['#e9cfd0', '#8f4f5a', '#5a2f36'],
  ['#e6e3da', '#7a7f84', '#4a4d52'], ['#ded8e6', '#6d6489', '#453f5c'], ['#e8dcc4', '#3f6b5f', '#2f4a40'], ['#dbe3c6', '#7d8a45', '#4f5a2a'], ['#f2ead9', '', '#6d5138'], ['#cadad4', '', '#3f5f5a'],
];
/** Wall colours by number, so rooms of one type can be told to differ. */
export function walls(q: Space, n: number, floor: Floor, tint = '#ffffff'): void {
  const [wall, dado, trim] = WALLS[((n % WALLS.length) + WALLS.length) % WALLS.length];
  q.f.look({ wall, dado, floor, trim, tint });
}
