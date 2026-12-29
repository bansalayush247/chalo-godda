import * as THREE from 'three';
import { gleam as shine, type Act, type Human, type Look, type Pose } from '../../models';
import type { Shop } from '../parts';
import { puffs, screen } from '../plans';
import { bounds } from '../../street/props';
import { Stock, STEEL, WOOD, type R } from '../stock';
import type { Art, Cards } from './dress-sheet';
import type { Spot } from './dress-space';

export const HALF = Math.PI / 2;
export const INK = '#23262a';

/** A thing for a shop: its size along the wall, upwards and into the room, and how it is drawn from its spot. */
export interface Prop {
  w: number;
  h: number;
  d: number;
  /** Triangles it takes at most, the body of a person included. */
  t: number;
  /** Heights its lower edge may have on a wall. */
  lo?: number;
  hi?: number;
  /** Kinds or groups of shops that have it, and those that never have it. */
  only?: string;
  not?: string;
  /** How common it is; 1 unless given. */
  n?: number;
  /** A room takes only one thing of the same kin, for example one clock. */
  kin?: string;
  draw: (o: Hand) => void;
}

/** Draws at one spot of the room: x runs along the wall behind it, y up from its foot, z into the room. */
export class Hand {
  readonly s: Stock;
  readonly r: R;
  at: Spot = { x: 0, y: 0, z: 0, turn: 0 };
  /** Everything here that shines by itself. */
  readonly lit = new Stock();
  /** Meshes this room may still have. */
  private left: number;
  constructor(readonly q: Shop, readonly type: string, readonly cards: Cards) {
    this.s = q.s;
    this.r = q.r;
    this.left = 8;
    const people = new Set<THREE.Object3D>(q.f.people.map((h) => h.object));
    for (const c of q.f.group.children) if (!people.has(c)) c.traverse((o) => { if (o instanceof THREE.Mesh) this.left--; });
  }
  /** Takes n meshes for something that moves; false when the room has enough of them. */
  spare(n = 1): boolean {
    if (this.left < n) return false;
    this.left -= n;
    return true;
  }
  /** Hands everything over to the room. */
  done(): void {
    const flat = this.cards.mesh();
    if (flat) this.q.f.add(flat);
    if (this.lit.size) this.q.f.add(this.lit.mesh(shine));
  }
  go(at: Spot): this {
    this.at = at;
    this.home();
    this.cards.at(at.x, at.z, at.turn, at.y);
    return this;
  }
  /** Brings the pen back to the spot. */
  home(): Stock {
    const { x, y, z, turn } = this.at;
    this.lit.at(x, z, turn, y);
    return this.s.at(x, z, turn, y);
  }
  /** Moves the pen for something that is drawn around its own middle. */
  sub(x: number, y: number, z: number, turn = 0): Stock {
    const [a, b] = this.point(x, z);
    return this.s.at(a, b, this.at.turn + turn, this.at.y + y);
  }
  /** Room position of a point of the spot. */
  point(x: number, z: number): [number, number] {
    const [s, c] = [Math.sin(this.at.turn), Math.cos(this.at.turn)];
    return [this.at.x + x * c + z * s, this.at.z - x * s + z * c];
  }
  /** A box that shines by itself. */
  glow(w: number, h: number, d: number, color: string, x: number, y: number, z: number, rz = 0): this {
    this.lit.box(w, h, d, color, x, y, z, 0, 0, rz);
    return this;
  }
  /** A small flame. */
  flame(x: number, y: number, z: number, size = 1): this {
    this.lit.rod(0.016 * size, 0.07 * size, '#ffb040', x, y + 0.035 * size, z, 6, 0);
    return this;
  }
  /** Warm light around a fire, unless the room has lamps enough. */
  warm(x: number, y: number, z: number, power: number): this {
    const { f } = this.q;
    const [a, b] = this.point(x, z);
    if (f.lamps.length && f.lamps.length < 3) f.lamp(a, this.at.y + y, b, power);
    return this;
  }
  /** Adds something with a life of its own. */
  put<T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T {
    const [a, b] = this.point(x, z);
    m.position.set(a, this.at.y + y, b);
    m.rotation.y = this.at.turn;
    return this.q.f.add(m);
  }
  /** Somebody at the spot; turn 0 looks into the room. */
  person(x: number, z: number, look: Partial<Look>, o: { turn?: number; pose?: Pose; seatY?: number; act?: Act; y?: number } = {}): Human {
    const [a, b] = this.point(x, z);
    return this.q.f.person({ ...o, x: a, z: b, turn: this.at.turn + Math.PI + (o.turn ?? 0), look });
  }
}

/** A large thing that also shows from the street, there as a plain box of colour c. */
export function big(s: Stock, name: string, c: string, x: number, y: number, z: number, ry = 0, tint = '', size: number | [number, number, number] = 1): Stock {
  const [[lo, hi], k] = [bounds(name), typeof size === 'number' ? [size, size, size] : size];
  const [mx, mz, sn, cs] = [((lo[0] + hi[0]) / 2) * k[0], ((lo[2] + hi[2]) / 2) * k[2], Math.sin(ry), Math.cos(ry)];
  return s.afar(() => s.box((hi[0] - lo[0]) * k[0] * 0.94, (hi[1] - lo[1]) * k[1] * 0.96, (hi[2] - lo[2]) * k[2] * 0.94, c, x - mx * cs - mz * sn, y + ((lo[1] + hi[1]) / 2) * k[1], z + mx * sn - mz * cs, ry)).model(name, x, y, z, ry, tint, size);
}
/** Shelf board on two brackets; things stand on it at the height it returns. */
export function shelf(s: Stock, W: number, y: number, D: number, c: string = WOOD[1]): number {
  s.box(W, 0.022, D, c, 0, y, D / 2 + 0.004);
  for (const e of [-1, 1]) s.box(0.016, 0.02, D * 0.9, STEEL, e * W * 0.36, y - 0.02, D * 0.47).box(0.016, 0.12, 0.012, STEEL, e * W * 0.36, y - 0.07, 0.008).box(0.012, D * 0.98, 0.012, STEEL, e * W * 0.36, y - 0.065, D * 0.4, 0, 0.92);
  return y + 0.011;
}
/** A picture from the sheet in a frame that hangs on the wall. */
export function framed(o: Hand, id: Art, x: number, y: number, w: number, h: number, wood: string = WOOD[2], roll = 0): void {
  o.s.box(w + 0.07, h + 0.07, 0.03, wood, x, y, 0.017, 0, 0, roll);
  o.cards.put(id, x, y, 0.034, w, h, { roll });
}
/** Two hands that show the time of the game; they stand still where the room has no mesh left for them. */
export function hands(o: Hand, x: number, y: number, z: number, size: number): void {
  const { f } = o.q;
  if (o.spare(2)) {
    const [X, Z] = o.point(x, z);
    f.hands(X, o.at.y + y, Z, o.at.turn, size);
    return;
  }
  for (const [k, t, a] of [[0.55, 0.016, (f.play.hour / 12) * Math.PI * 2], [0.86, 0.01, (f.play.hour % 1) * Math.PI * 2]]) o.s.box(t, size * k, 0.004, '#1b1b1d', x + Math.sin(a) * size * k * 0.42, y + Math.cos(a) * size * k * 0.42, z, 0, 0, -a);
}
/** A television picture, W metres wide, moving like all the others in town. */
export function film(o: Hand, x: number, y: number, z: number, W: number): void {
  if (!o.spare()) {
    o.s.fit(`view${Math.floor(o.r() * 8)}`, x, y, z - 0.008, W, W * 0.56, 0.012);
    return;
  }
  const v = screen();
  o.put(new THREE.Mesh(new THREE.PlaneGeometry(W, W * 0.56).rotateY(o.at.turn), v.mat), x, y, z).rotation.y = 0;
  o.q.f.tick(v.run);
}
/** Thin smoke that rises and fades out. */
export function smoke(o: Hand, x: number, y: number, z: number, high = 0.6, wide = 1): void {
  if (!o.spare()) return;
  const cloud = puffs(9, 0.16 * wide);
  o.put(cloud.m, x, y, z);
  let t = o.r() * 9;
  o.q.f.tick((dt) => {
    t += dt * 0.16;
    for (let i = 0; i < 9; i++) {
      const p = (t + i / 9) % 1;
      cloud.set(i, Math.sin(p * 7 + t * 3) * 0.05 * p * wide, p * high, Math.cos(p * 5) * 0.02 * wide, 0.35 + p * 1.2, 0.2 * Math.sin(p * Math.PI));
    }
  });
}
