import * as THREE from 'three';
import { bounds } from '../../street/props';
import type { Shop } from '../parts';
import type { R } from '../stock';

/** Cells are 20 cm wide; the first ones behind the door are cut away while the player is inside. */
const [C, AHEAD] = [0.2, 3];
const HALF = Math.PI / 2;
/** A place in the room: +z of its own turn points away from the wall behind it. */
export interface Spot { x: number; y: number; z: number; turn: number }
/** 0 is the left wall, 1 the right one, 2 the back. */
type Wall = 0 | 1 | 2;
const TURN = [HALF, -HALF, 0] as const;
/** Models of which a room needs only one, by the kin they belong to. */
const KIN: [RegExp, string][] = [[/^clock/, 'clock'], [/^calendar/, 'month'], [/^tv-/, 'tv'], [/^aircon/, 'ac'], [/^extinguisher/, 'red'], [/^(mirror|almirah-mirror)/, 'mirror'], [/^poster/, 'poster'], [/^view/, 'view'], [/^garland/, 'garland'], [/^switchboard/, 'meter'], [/^plant/, 'plant'], [/^freezer/, 'freezer'], [/^cooler/, 'cooler']];

/** What stands and hangs in a room, and which floor must stay free. */
export class Space {
  /** The kins this room has already. */
  readonly hung = new Set<string>();
  readonly nx: number;
  readonly nz: number;
  readonly ny: number;
  /** Lowest and highest thing over each cell of the floor. */
  private readonly low: Float32Array;
  private readonly high: Float32Array;
  private readonly keep: Uint8Array;
  /** Floor within reach of somebody who walks in. */
  private readonly near: Uint8Array;
  /** Distance from each wall to the first thing in front of it. */
  private readonly gap: [Float32Array, Float32Array, Float32Array];

  constructor(private readonly q: Shop) {
    const { w, d, h, f } = q;
    [this.nx, this.nz, this.ny] = [Math.floor(w / C), Math.floor(d / C), Math.floor(h / C)];
    const [n, side, back] = [this.nx * this.nz, this.nz * this.ny, this.nx * this.ny];
    this.low = new Float32Array(n).fill(9);
    this.high = new Float32Array(n);
    this.keep = new Uint8Array(n);
    this.near = new Uint8Array(n);
    this.gap = [new Float32Array(side).fill(9), new Float32Array(side).fill(9), new Float32Array(back).fill(9)];
    q.s.spans((x0, y0, z0, x1, y1, z1) => { if (z0 < 0) this.mark(x0, y0, z0, x1, y1, z1); });
    this.models();
    for (const kit of [f.kit, f.glow]) kit.spans((x0, y0, z0, x1, y1, z1) => { if (z0 < 0) this.mark(x0, y0, z0, x1, y1, z1); });
    for (const o of f.group.children) if (!f.people.some((p) => p.object === o)) o.traverse((m) => { if (m instanceof THREE.Mesh && !(m instanceof THREE.InstancedMesh)) this.shape(m.geometry as THREE.BufferGeometry, o.position, m === o ? undefined : m.position); });
    for (const [x0, z0, x1, z1] of f.taken) if (z0 < 0) this.mark(x0, 0, z0, x1, 0.4, Math.min(0, z1));
    this.ways();
  }
  /** Marks a finished geometry; one with a place of its own, or inside a group there, may turn and takes the whole circle. */
  private shape(g: THREE.BufferGeometry, at?: THREE.Vector3, off?: THREE.Vector3): void {
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox as THREE.Box3;
    if (b.min.z + (at?.z ?? 0) > 0) return;
    if (!at) { this.mark(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z); return; }
    const R = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) + (off ? Math.hypot(off.x, off.z) : 0);
    const y = at.y + (off?.y ?? 0);
    this.mark(at.x - R, y + b.min.y, at.z - R, at.x + R, y + b.max.y, at.z + R);
  }
  /** Marks the modelled things and notes their kin. */
  private models(): void {
    const [m, v, turn, to, by, size] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
    const box = new THREE.Box3();
    for (const t of this.q.s.modelled) {
      if (t.z > 0) continue;
      for (const [is, kin] of KIN) if (is.test(t.name)) this.hung.add(kin);
      const ends = bounds(t.name);
      m.compose(by.set(t.x, t.y, t.z), to.setFromEuler(turn.set(t.rx, t.ry, t.rz)), size.fromArray(t.size));
      box.makeEmpty();
      for (let i = 0; i < 8; i++) box.expandByPoint(v.set(ends[i & 1][0], ends[(i >> 1) & 1][1], ends[i >> 2][2]).applyMatrix4(m));
      this.mark(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, Math.min(0, box.max.z));
    }
  }
  private mark(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const { nx, nz, ny, low, high, gap } = this;
    const { w, d } = this.q;
    const cell = (v: number, n: number): number => Math.min(n - 1, Math.max(0, Math.floor(v / C)));
    const [i0, k0, j0] = [cell(x0 + w / 2 + 0.01, nx), cell(0.01 - z1, nz), cell(y0 + 0.01, ny)];
    const [i1, k1, j1] = [Math.max(i0, cell(x1 + w / 2 - 0.01, nx)), Math.max(k0, cell(-z0 - 0.01, nz)), Math.max(j0, cell(y1 - 0.01, ny))];
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
      const c = k * nx + i;
      if (y0 < low[c]) low[c] = y0;
      if (y1 > high[c]) high[c] = y1;
    }
    const front = (grid: Float32Array, a0: number, a1: number, far: number): void => {
      if (far > 0.5) return;
      for (let a = a0; a <= a1; a++) for (let j = j0; j <= j1; j++) if (far < grid[a * ny + j]) grid[a * ny + j] = far;
    };
    front(gap[0], k0, k1, x0 + w / 2);
    front(gap[1], k0, k1, w / 2 - x1);
    front(gap[2], i0, i1, z0 + d);
  }
  private X(i: number): number {
    return (i + 0.5) * C - this.q.w / 2;
  }
  /** Sets every cell whose middle lies within R of a rectangle or, with one corner only, of a point. */
  private round(grid: Uint8Array, R: number, x0: number, z0: number, x1 = x0, z1 = z0): void {
    const { nx, nz, q } = this;
    const [i0, i1] = [Math.max(0, Math.floor((x0 + q.w / 2 - R) / C)), Math.min(nx - 1, Math.floor((x1 + q.w / 2 + R) / C))];
    const [k0, k1] = [Math.max(0, Math.floor((-z1 - R) / C)), Math.min(nz - 1, Math.floor((R - z0) / C))];
    for (let k = k0; k <= k1; k++) {
      const z = -(k + 0.5) * C;
      const b = z < z0 ? z0 - z : z > z1 ? z - z1 : 0;
      for (let i = i0; i <= i1; i++) {
        const x = this.X(i);
        const a = x < x0 ? x0 - x : x > x1 ? x - x1 : 0;
        if (a * a + b * b <= R * R) grid[k * nx + i] = 1;
      }
    }
  }
  /** Keeps free: the door, everybody in the room, and the shortest way to all the player can do here. */
  private ways(): void {
    const { nx, nz, keep, near, q } = this;
    const { f, w, d } = q;
    for (let k = 0; k < nz && k * C < 1.2; k++) for (let i = 0; i < nx; i++) if (Math.abs(this.X(i)) < 1.12) keep[k * nx + i] = 1;
    f.people.forEach((p, i) => this.round(keep, i ? 0.6 : 0.85, p.object.position.x, p.object.position.z));
    const shut = new Uint8Array(nx * nz);
    for (const [x0, z0, x1, z1] of f.taken) if (z0 < 0) this.round(shut, 0.3399, x0, z0, x1, z1);
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (Math.abs(this.X(i)) > w / 2 - 0.36 || (k + 0.5) * C > d - 0.36) shut[k * nx + i] = 1;
    const from = new Int32Array(nx * nz).fill(-1);
    const start = Math.min(nz - 1, 2) * nx + Math.floor(nx / 2);
    const seen = [start];
    from[start] = start;
    for (let a = 0; a < seen.length; a++) {
      const [i, k] = [seen[a] % nx, Math.floor(seen[a] / nx)];
      for (const [di, dk] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const [ti, tk] = [i + di, k + dk];
        const t = tk * nx + ti;
        if (ti < 0 || tk < 0 || ti >= nx || tk >= nz || from[t] >= 0 || shut[t]) continue;
        from[t] = seen[a];
        seen.push(t);
      }
    }
    for (const u of f.play.uses) {
      if (Math.abs((u.y ?? f.plan.y) - f.plan.y) > 1 || !f.inside(u.x, u.z, 0.3)) continue;
      const [x, z] = f.local(u.x, u.z);
      this.round(keep, 0.6, x, z);
      let [best, gap] = [start, 999];
      for (const c of seen) { const [a, b] = [this.X(c % nx) - x, -(Math.floor(c / nx) + 0.5) * C - z]; const g = a * a + b * b; if (g < gap) { best = c; gap = g; } }
      for (let c = best; c !== start; c = from[c]) this.round(keep, 0.5, this.X(c % nx), -(Math.floor(c / nx) + 0.5) * C);
    }
    for (const c of seen) this.round(near, 0.42, this.X(c % nx), -(Math.floor(c / nx) + 0.5) * C);
  }
  /** Room position of a stretch of wall, a cells from its start. */
  private spot(side: Wall, a: number, cells: number, y: number): Spot {
    const { w, d } = this.q;
    const mid = (a + cells / 2) * C;
    return side === 2 ? { x: mid - w / 2, y, z: -d, turn: 0 } : { x: side ? w / 2 : -w / 2, y, z: -mid, turn: TURN[side] };
  }
  /** Marks a thing that was put at a wall, W wide, D deep and from y0 to y1. */
  private put(side: Wall, { x, z }: Spot, W: number, D: number, y0: number, y1: number): void {
    if (side === 2) this.mark(x - W / 2, y0, z, x + W / 2, y1, z + D);
    else this.mark(side ? x - D : x, y0, z - W / 2, side ? x : x + D, y1, z + W / 2);
  }
  private bare(side: Wall, a: number, cw: number, j: number, ch: number, deep: number): boolean {
    const grid = this.gap[side];
    for (let i = a; i < a + cw; i++) for (let y = j; y < j + ch; y++) if (grid[i * this.ny + y] < deep) return false;
    return true;
  }
  /** Bare wall for a thing W wide and H high that nothing hides; its lower edge lies between lo and hi. */
  wall(W: number, H: number, D: number, lo: number, hi: number, r: R, back = true): Spot | null {
    const { nx, nz, ny } = this;
    const [cw, ch, turn] = [Math.ceil(W / C - 0.05), Math.ceil(H / C - 0.05), Math.floor(r() * 3)];
    const rows: number[] = [];
    for (let j = Math.ceil(lo / C - 0.05); j * C <= hi + 0.01 && j + ch <= ny; j++) rows.push(j);
    for (let n = 0; n < 3; n++) {
      const side = ((turn + n) % 3) as Wall;
      const first = side === 2 ? 0 : AHEAD;
      const span = (side === 2 ? nx : nz) - cw - first + 1;
      if (span < 1 || (side === 2 && !back)) continue;
      const from = Math.floor(r() * span);
      for (let i = 0; i < span; i++) for (const j of rows) {
        const a = first + ((from + i) % span);
        if (!this.bare(side, a, cw, j, ch, 0.44)) continue;
        const at = this.spot(side, a, cw, j * C + (ch * C - H) / 2);
        this.put(side, at, W, D, at.y, at.y + H);
        return at;
      }
    }
    return null;
  }
  /** Free floor along a wall, seen by the player and out of everybody's way. The thing becomes solid. */
  floor(W: number, D: number, H: number, r: R): Spot | null {
    const { nx, nz, low, keep, near, q } = this;
    const [cw, cd] = [Math.ceil(W / C - 0.05), Math.ceil(D / C - 0.05)];
    const found: [Wall, number][] = [];
    for (const side of [0, 1, 2] as const) for (let a = side === 2 ? 0 : AHEAD; a <= (side === 2 ? nx : nz) - cw; a++) {
      let [ok, seen] = [true, false];
      for (let i = a; ok && i < a + cw; i++) for (let o = 0; ok && o < cd; o++) {
        const c = side === 2 ? (nz - 1 - o) * nx + i : i * nx + (side ? nx - 1 - o : o);
        ok = c >= 0 && low[c] > H + 0.02 && !keep[c];
        seen ||= near[c] === 1;
      }
      if (ok && seen) found.push([side, a]);
    }
    if (!found.length) return null;
    const [side, a] = found[Math.floor(r() * found.length)];
    const at = this.spot(side, a, cw, 0);
    this.put(side, at, W, D, 0, H);
    if (side === 2) q.f.solid(at.x - W / 2, at.z, at.x + W / 2, at.z + D);
    else q.f.solid(at.x, at.z - W / 2, at.x + (side ? -D : D), at.z + W / 2);
    return at;
  }
  /** Free air under the ceiling for a thing that hangs down by drop, as near to the door as it goes. */
  air(W: number, D: number, drop: number, r: R): Spot | null {
    const { nx, nz, high, q } = this;
    const [cw, cd] = [Math.min(nx, Math.ceil(W / C - 0.05)), Math.ceil(D / C - 0.05)];
    const [sx, sz] = [nx - cw + 1, nz - cd - AHEAD + 1];
    if (sx < 1 || sz < 1 || W > q.w) return null;
    const [fx, fz] = [Math.floor(r() * sx), Math.floor(r() * Math.min(5, sz))];
    for (let b = 0; b < sz; b++) for (let i = 0; i < sx; i++) {
      const [i0, k0] = [(fx + i) % sx, AHEAD + ((fz + b) % sz)];
      let ok = true;
      for (let k = k0; ok && k < k0 + cd; k++) for (let c = i0; ok && c < i0 + cw; c++) ok = high[k * nx + c] < q.h - drop - 0.04;
      if (!ok) continue;
      const [x, z] = [Math.max((W - q.w) / 2, Math.min((q.w - W) / 2, (i0 + cw / 2) * C - q.w / 2)), -(k0 + cd / 2) * C];
      this.mark(x - W / 2, q.h - drop, z - D / 2, x + W / 2, q.h, z + D / 2);
      return { x, y: q.h, z, turn: 0 };
    }
    return null;
  }
  /** True when nothing is drawn lower than H over a piece of floor in the middle of the room. */
  open(x: number, z: number, W: number, D: number, H: number): boolean {
    const { nx, nz, low, q } = this;
    if (Math.abs(x) + W / 2 > q.w / 2 || z + D / 2 > 0 || D / 2 - z > q.d) return false;
    for (let k = Math.floor((-z - D / 2) / C); k < Math.min(nz, Math.ceil((D / 2 - z) / C)); k++) for (let i = Math.floor((x - W / 2 + q.w / 2) / C); i < Math.min(nx, Math.ceil((x + W / 2 + q.w / 2) / C)); i++) if (low[k * nx + i] < H) return false;
    return true;
  }
}
