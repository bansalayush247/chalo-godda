import * as THREE from 'three';
import { faceOf, gleam, middles, solid as inner, span, STUFF, stuffOf, type Span, type Stuff } from '../kit';
import { paint } from '../models';
import { measures } from '../street/props';

/** A unit shape; without u its sides are flat like those of a box. */
interface Solid { p: ArrayLike<number>; n: ArrayLike<number>; u?: ArrayLike<number>; i: ArrayLike<number> }
const solid = (g: THREE.BufferGeometry): Solid => ({ p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv.array, i: (g.index as THREE.BufferAttribute).array });
const BOX: Solid = { ...solid(new THREE.BoxGeometry(1, 1, 1)), u: undefined };
const BALL = solid(new THREE.SphereGeometry(1, 8, 6));
const RODS = new Map<number, Solid>();
const rodOf = (seg: number): Solid => {
  let s = RODS.get(seg);
  if (!s) RODS.set(seg, (s = solid(new THREE.CylinderGeometry(1, 1, 1, seg))));
  return s;
};
const TINTS = new Map<string, [number, number, number]>();
const tint = (c: string): [number, number, number] => {
  let t = TINTS.get(c);
  if (!t) { const q = new THREE.Color(c); TINTS.set(c, (t = [q.r, q.g, q.b])); }
  return t;
};
/** A modelled thing in a room, drawn when the player is near. */
export interface Thing { name: string; x: number; y: number; z: number; ry: number; rx: number; rz: number; size: [number, number, number]; tint: string }
const grow = (a: Float32Array<ArrayBuffer>, n: number): Float32Array<ArrayBuffer> => { const b = new Float32Array(Math.max(n, a.length * 2)); b.set(a); return b; };

/** Writes many small boxes, rods and balls straight into one mesh; far quicker than merging geometries. */
export class Stock {
  private p = new Float32Array(9000);
  private n = new Float32Array(9000);
  private c = new Float32Array(9000);
  private f = new Float32Array(12000);
  private kinds: number[] = [];
  private made = -1;
  private ix: number[] = [];
  private away: number[] = [];
  private far = false;
  private things: Thing[] = [];
  private first: number[] = [];
  private sets: number[] = [];
  private set = 0;
  private v = 0;
  private pen = { x: 0, y: 0, z: 0, s: 0, c: 1, turn: 0 };

  get size(): number {
    return this.v;
  }
  get triangles(): number {
    return (this.ix.length + this.away.length) / 3;
  }
  get modelled(): readonly Thing[] {
    return this.things;
  }
  /** The box around every part. */
  spans(each: Span): void {
    this.first.forEach((v, i) => span(this.p, v * 3, (this.first[i + 1] ?? this.v) * 3, each));
  }
  /** Moves the pen: later parts are placed and turned from here. */
  at(x: number, z: number, turn = 0, y = 0): this {
    this.pen = { x, y, z, s: Math.sin(turn), c: Math.cos(turn), turn };
    this.set++;
    return this;
  }
  /** Room position of a point in front of the pen. */
  where(x: number, y: number, z: number): { x: number; y: number; z: number; turn: number } {
    const { pen } = this;
    return { x: pen.x + x * pen.c + z * pen.s, y: pen.y + y, z: pen.z - x * pen.s + z * pen.c, turn: pen.turn };
  }
  /** Puts down a modelled thing whose front looks at the +z side of the pen. */
  model(name: string, x: number, y: number, z: number, ry = 0, tint = '', size: number | [number, number, number] = 1, rx = 0, rz = 0): this {
    const at = this.where(x, y, z);
    this.things.push({ name, x: at.x, y: at.y, z: at.z, ry: ry + at.turn + Math.PI, rx: -rx, rz: -rz, size: typeof size === 'number' ? [size, size, size] : size, tint });
    return this;
  }
  /** The same, stretched to a width, height and depth in metres; a 0 keeps the proportions. */
  fit(name: string, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, tint = ''): this {
    const m = measures(name);
    const [a, b, c] = [w / m[0], h / m[1], d / m[2]];
    const k = a || b || c;
    return this.model(name, x, y, z, ry, tint, [a || k, b || k, c || k]);
  }
  /** Simple shapes that stand in for modelled things when seen from the street. */
  afar(draw: () => void): this {
    const was = this.far;
    this.far = true;
    draw();
    this.far = was;
    return this;
  }
  /** What the next parts are made of; without a name their colour tells. */
  of(stuff?: Stuff): this {
    this.made = stuff ? STUFF[stuff] : -1;
    return this;
  }
  private put(q: Solid, w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry: number, rx: number, rz: number, top: number): this {
    const N = q.p.length / 3;
    if ((this.v + N) * 3 > this.p.length) { const need = (this.v + N) * 3; [this.p, this.n, this.c, this.f] = [grow(this.p, need), grow(this.n, need), grow(this.c, need), grow(this.f, (need / 3) * 4)]; }
    const { pen } = this;
    const [r, g, b] = tint(color);
    const [sy, cy, sx, cx, sz, cz] = [Math.sin(ry + pen.turn), Math.cos(ry + pen.turn), Math.sin(rx), Math.cos(rx), Math.sin(rz), Math.cos(rz)];
    const [a0, a1, a2, b0, b1, b2, c0, c1, c2] = [cy * cz + sy * sx * sz, sy * sx * cz - cy * sz, sy * cx, cx * sz, cx * cz, -sx, cy * sx * sz - sy * cz, sy * sz + cy * sx * cz, cy * cx];
    const [ox, oy, oz] = [pen.x + x * pen.c + z * pen.s, pen.y + y, pen.z - x * pen.s + z * pen.c];
    let o = this.v * 3;
    for (let i = 0; i < q.p.length; i += 3, o += 3) {
      const t = top !== 1 && q.p[i + 1] > 0 ? top : 1;
      const [px, py, pz, nx, ny, nz] = [q.p[i] * w * t, q.p[i + 1] * h, q.p[i + 2] * d * t, q.n[i], q.n[i + 1], q.n[i + 2]];
      this.p[o] = ox + a0 * px + a1 * py + a2 * pz;
      this.p[o + 1] = oy + b0 * px + b1 * py + b2 * pz;
      this.p[o + 2] = oz + c0 * px + c1 * py + c2 * pz;
      this.n[o] = a0 * nx + a1 * ny + a2 * nz;
      this.n[o + 1] = b0 * nx + b1 * ny + b2 * nz;
      this.n[o + 2] = c0 * nx + c1 * ny + c2 * nz;
      const at = (o / 3) * 4;
      if (!q.u) faceOf(nx, ny, px, py, pz, w, h, d, this.f, at);
      else if (Math.abs(ny) > 0.99) this.f.set([px, pz, 9, 9], at);
      else this.f.set([py, q.u[(i / 3) * 2] * 6.28 * w, q === BALL ? 9 : h / 2, 9], at);
      this.c[o] = r;
      this.c[o + 1] = g;
      this.c[o + 2] = b;
    }
    const ix = this.far ? this.away : this.ix;
    for (let i = 0; i < q.i.length; i++) ix.push(this.v + q.i[i]);
    this.first.push(this.v);
    this.sets.push(this.set);
    this.kinds.push(this.made < 0 ? stuffOf(color) : this.made);
    this.v += N;
    return this;
  }
  /** A box turned about its own middle. */
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): this {
    return this.put(BOX, w, h, d, color, x, y, z, ry, rx, rz, 1);
  }
  /** An upright rod; top scales its upper end, so 0 makes a cone. */
  rod(r: number, h: number, color: string, x: number, y: number, z: number, seg = 8, top = 1, rx = 0, rz = 0, ry = 0): this {
    return this.put(rodOf(seg), r, h, r, color, x, y, z, ry, rx, rz, top);
  }
  ball(r: number, color: string, x: number, y: number, z: number, sy = 1, sx = 1, sz = 1): this {
    return this.put(BALL, r * sx, r * sy, r * sz, color, x, y, z, 0, 0, 0, 1);
  }
  mesh(material: THREE.Material = paint): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, this.v * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, this.v * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, this.v * 3), 3));
    g.setIndex([...this.ix, ...this.away]);
    Object.assign(g.userData, { things: this.things, plain: this.ix.length });
    if (material === inner || material === gleam) {
      const boxes: [number, number, number, number, number, number][] = [];
      this.spans((x0, y0, z0, x1, y1, z1) => boxes.push([x0, y0, z0, x1, y1, z1]));
      const mid = new Float32Array(this.v * 4);
      middles(boxes, this.sets).forEach((at, k) => { for (let i = this.first[k]; i < (this.first[k + 1] ?? this.v); i++) { mid.set(at, i * 4); mid[i * 4 + 3] = this.kinds[k]; } });
      g.setAttribute('mid', new THREE.BufferAttribute(mid, 4)).setAttribute('face', new THREE.BufferAttribute(this.f.slice(0, this.v * 4), 4));
      g.userData.boxes = boxes;
    }
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = material === paint || material === inner;
    return m;
  }
}

export type R = () => number;
export const pick = <T,>(r: R, a: readonly T[]): T => a[Math.floor(r() * a.length)];
export const BRIGHT = ['#c8362c', '#e2a72e', '#2d6aa8', '#3f8a52', '#d9652a', '#8c3f86', '#e8e2d2', '#1f8f95', '#d14f7c', '#f0d04a'] as const;
export const CLOTHS = ['#a8283a', '#d98f2b', '#1f5f7a', '#4a7a3c', '#6f2f6b', '#c4577f', '#e6d6b0', '#2b3560', '#b8502f', '#3f8f88', '#d4b04a', '#7a4a30'] as const;
export const WOOD = ['#7a5233', '#8f6a42', '#5d3f28', '#a07c50'] as const;
export const STEEL = '#c3c8cb';
