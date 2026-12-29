import * as THREE from 'three';
import { CLIP, gleam as shine, type Act, type Human, type Look, type Pose } from '../../models';
import type { Shop } from '../parts';
import { screen } from '../plans';
import { Stock, WOOD, type R } from '../stock';
import type { Art, Cards } from './dress-sheet';
import type { Spot } from './dress-space';

export const HALF = Math.PI / 2;
export const INK = '#23262a';
export const MARIGOLD = ['#f0a020', '#e8651f', '#f4c430'] as const;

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

const HAZE = new THREE.MeshBasicMaterial({ color: '#f4f4f8', transparent: true, opacity: 0.2, depthWrite: false, clippingPlanes: CLIP });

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
    q.f.group.traverse((o) => { if (o instanceof THREE.Mesh) this.left--; });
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

/** Four legs around x, z. */
export function legs(s: Stock, x: number, z: number, W: number, D: number, H: number, c = '#5f666a', t = 0.035): Stock {
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(t, H, t, c, x + (a * (W - t)) / 2, H / 2, z + (b * (D - t)) / 2);
  return s;
}
/** A ring of short bars, upright and seen from the front, or lying flat. */
export function hoop(s: Stock, x: number, y: number, z: number, R0: number, c: string, n = 14, t = 0.012, flat = false): Stock {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [u, v, L] = [Math.cos(a) * R0, Math.sin(a) * R0, (6.6 * R0) / n];
    if (flat) s.box(L, t, t, c, x + u, y, z - v, a + HALF);
    else s.box(L, t, t, c, x + u, y + v, z, 0, 0, a + HALF);
  }
  return s;
}
/** Flowers or bulbs along a hanging string; one draws the bead number i. */
export function swag(x0: number, y0: number, x1: number, y1: number, sag: number, n: number, one: (x: number, y: number, i: number) => void): void {
  for (let i = 0; i <= n; i++) { const t = i / n; one(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), i); }
}
/** A marigold string between two points. */
export function marigolds(s: Stock, x0: number, y0: number, x1: number, y1: number, sag: number, z: number, step = 0.055): Stock {
  const n = Math.max(3, Math.round((Math.hypot(x1 - x0, y1 - y0) + sag * 1.6) / step));
  swag(x0, y0, x1, y1, sag, n, (x, y, i) => s.box(0.05, 0.05, 0.045, MARIGOLD[i % 3], x, y, z, 0, 0, i * 0.8));
  return s;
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
    o.glow(W, W * 0.56, 0.004, '#8fc4dc', x, y, z).glow(W, W * 0.2, 0.005, '#5f8f45', x, y - W * 0.18, z).glow(W * 0.3, W * 0.16, 0.006, '#c8362c', x - W * 0.1, y - W * 0.09, z);
    return;
  }
  const v = screen();
  o.put(new THREE.Mesh(new THREE.PlaneGeometry(W, W * 0.56).rotateY(o.at.turn), v.mat), x, y, z).rotation.y = 0;
  o.q.f.tick(v.run);
}
const puff = new THREE.SphereGeometry(0.02, 5, 4);
/** Thin smoke that rises and fades out. */
export function smoke(o: Hand, x: number, y: number, z: number, high = 0.6, wide = 1): void {
  if (!o.spare()) return;
  const m = o.put(new THREE.InstancedMesh(puff.clone(), HAZE, 9), x, y, z);
  const at = new THREE.Matrix4();
  let t = o.r() * 9;
  const run = (dt: number): void => {
    t += dt * 0.16;
    for (let i = 0; i < 9; i++) {
      const p = (t + i / 9) % 1;
      const k = (0.35 + p * 1.5) * wide * (p > 0.8 ? (1 - p) * 5 : 1);
      at.makeScale(k, k * 2.2, k).setPosition(Math.sin(p * 7 + t * 3) * 0.05 * p * wide, p * high, Math.cos(p * 5) * 0.02 * wide);
      m.setMatrixAt(i, at);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  run(0);
  m.frustumCulled = false;
  o.q.f.tick(run);
}
/** Leaves around a stem, from y0 to y1. */
export function leaves(s: Stock, x: number, z: number, y0: number, y1: number, R0: number, n: number, r: R, greens: readonly string[] = ['#3f7a3a', '#5a9a48', '#2f6a35'], size = 0.09): Stock {
  for (let i = 0; i < n; i++) {
    const [a, k] = [i * 2.4, (i + 0.5) / n];
    const q = R0 * (0.35 + 0.65 * Math.sin(k * 2.6 + 0.4)) * (0.6 + r() * 0.4);
    s.box(size, 0.012, size * 0.62, greens[i % greens.length], x + Math.cos(a) * q, y0 + (y1 - y0) * k, z + Math.sin(a) * q, -a, 0, 0.5 - r() * 0.9);
  }
  return s;
}
