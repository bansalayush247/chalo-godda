export interface Building { index: number; kind: string; h: number; levels: number; front: number; seed: number; y: number; place: number; pts: number[]; cx: number; cz: number; hollow: boolean; /** A landmark model stands here instead. */ gone?: boolean }
export interface Road { id: number; cls: string; w: number; name: string; ref: string; a: number; b: number; len: number; main: boolean; bridge: boolean; pts: number[] }
export interface Place { id: number; name: string; nameHi: string; cat: string; x: number; z: number; dx: number; dz: number; face: number; building: number; rank: number }
export interface Near { road: Road; seg: number; dist: number; x: number; z: number; dx: number; dz: number }
export interface Rail { id: number; bridge: boolean; pts: number[]; ys: number[] }
export interface Crossing { kind: 'under' | 'over' | 'level'; x: number; z: number; y: number; w: number; dir: number; road: number }
/** A thin wall. With y0/y1 it only stops people and wheels between those heights. */
export interface Wall { x0: number; z0: number; x1: number; z1: number; r: number; y0?: number; y1?: number }
/** A raised surface to walk on. Solid ones stop vehicles; road ones carry them. */
export interface Deck { pts: number[]; y: (x: number, z: number) => number; solid?: boolean; road?: boolean }
/** A long moving box such as a train coach: L and W are half sizes, h its heading. */
export interface Mover { x: number; y: number; z: number; h: number; L: number; W: number }
export interface Spot { x: number; z: number; hit: boolean }
export interface Raw {
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  grid: { x0: number; z0: number; step: number; nx: number; nz: number };
  heightBase: number; heightScale: number;
  roads: Road[]; nodes: { x: number; z: number; roads: number[] }[]; places: Place[];
  /** sheet is the outline a little under the bank, for drawing. */
  water: { y: number; pts: number[]; sheet: number[] }[]; rivers: { w: number; pts: number[]; ys: number[] }[]; rails: Rail[];
  crossings: Crossing[]; decks: { w: number; pts: number[]; ys: number[] }[]; marks: { kind: string; pts: number[] }[]; areas: { kind: string; name: string; pts: number[] }[];
}

const CELL = 32;
const key = (x: number, z: number): number => (Math.floor(x / CELL) + 1024) * 4096 + Math.floor(z / CELL) + 1024;

export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function inRing(x: number, z: number, p: number[]): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside;
  return inside;
}

/** Distance along a ray to the first line of an outline it crosses, or Infinity. */
export function crossing(p: number[], ox: number, oz: number, dx: number, dz: number): number {
  let far = Infinity;
  for (let a = 0; a < p.length; a += 2) {
    const c = (a + 2) % p.length;
    const [ex, ez] = [p[c] - p[a], p[c + 1] - p[a + 1]];
    const D = dx * ez - dz * ex;
    if (Math.abs(D) < 1e-9) continue;
    const t = ((p[a] - ox) * ez - (p[a + 1] - oz) * ex) / D;
    const u = ((p[a] - ox) * dz - (p[a + 1] - oz) * dx) / D;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) far = Math.min(far, t);
  }
  return far;
}

function shove(at: Spot, p: number[], cx: number, cz: number, r: number): void {
  let [bd, px, pz] = [1e9, 0, 0];
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const [ex, ez] = [p[j] - p[i], p[j + 1] - p[i + 1]];
    const t = Math.max(0, Math.min(1, ((at.x - p[i]) * ex + (at.z - p[i + 1]) * ez) / (ex * ex + ez * ez || 1)));
    const d = Math.hypot(at.x - p[i] - ex * t, at.z - p[i + 1] - ez * t);
    if (d < bd) [bd, px, pz] = [d, p[i] + ex * t, p[i + 1] + ez * t];
  }
  const inside = inRing(at.x, at.z, p);
  if (!inside && bd >= r) return;
  at.hit = true;
  if (bd < 1e-4) {
    const l = Math.hypot(at.x - cx, at.z - cz) || 1;
    [at.x, at.z] = [at.x + ((at.x - cx) / l) * r, at.z + ((at.z - cz) / l) * r];
    return;
  }
  const s = (inside ? -r : r) / bd;
  [at.x, at.z] = [px + (at.x - px) * s, pz + (at.z - pz) * s];
}

export class World {
  private homes = new Map<number, Building[]>();
  private streets = new Map<number, [Road, number][]>();
  private walls = new Map<number, Wall[]>();
  private decks = new Map<number, Deck[]>();
  private wet = new Map<number, { pts: number[]; y: (x: number, z: number) => number }[]>();
  readonly movers = new Set<Mover>();

  constructor(readonly raw: Raw, readonly buildings: Building[], readonly height: Float32Array, readonly trees: Float32Array, readonly cover: Uint8Array) {
    for (const b of buildings) {
      let [x0, z0, x1, z1] = [1e9, 1e9, -1e9, -1e9];
      for (let i = 0; i < b.pts.length; i += 2) {
        x0 = Math.min(x0, b.pts[i]); x1 = Math.max(x1, b.pts[i]);
        z0 = Math.min(z0, b.pts[i + 1]); z1 = Math.max(z1, b.pts[i + 1]);
      }
      b.cx = (x0 + x1) / 2;
      b.cz = (z0 + z1) / 2;
      this.spread(this.homes, b, x0 - 2, z0 - 2, x1 + 2, z1 + 2);
    }
    for (const r of raw.roads)
      for (let i = 0; i + 3 < r.pts.length; i += 2)
        this.spread<[Road, number]>(this.streets, [r, i], Math.min(r.pts[i], r.pts[i + 2]), Math.min(r.pts[i + 1], r.pts[i + 3]), Math.max(r.pts[i], r.pts[i + 2]), Math.max(r.pts[i + 1], r.pts[i + 3]));
    for (const q of raw.water) this.pour(q.sheet, () => q.y);
    for (const r of raw.rivers)
      for (let i = 0; i + 3 < r.pts.length; i += 2) {
        const [ax, az, bx, bz] = r.pts.slice(i, i + 4);
        const [L, half, ya, yb] = [Math.hypot(bx - ax, bz - az) || 1, r.w / 2 + 3, r.ys[i / 2], r.ys[i / 2 + 1]];
        const [ux, uz] = [(bx - ax) / L, (bz - az) / L];
        this.pour([ax - uz * half, az + ux * half, bx - uz * half, bz + ux * half, bx + uz * half, bz - ux * half, ax + uz * half, az - ux * half], (x, z) => ya + (yb - ya) * Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / L)));
      }
  }

  private pour(pts: number[], y: (x: number, z: number) => number): void {
    const [xs, zs] = [pts.filter((_, i) => !(i % 2)), pts.filter((_, i) => i % 2)];
    this.spread(this.wet, { pts, y }, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
  }

  /** How deep the water stands over a surface at height y; 0 on dry land. */
  depth(x: number, z: number, y: number): number {
    let top = y;
    for (const q of this.wet.get(key(x, z)) ?? []) if (inRing(x, z, q.pts)) top = Math.max(top, q.y(x, z));
    return top - y;
  }

  private spread<T>(map: Map<number, T[]>, v: T, x0: number, z0: number, x1: number, z1: number): () => void {
    const lists: T[][] = [];
    for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++)
      for (let z = Math.floor(z0 / CELL); z <= Math.floor(z1 / CELL); z++) {
        const k = key(x * CELL, z * CELL);
        const list = map.get(k) ?? [];
        if (!list.length) map.set(k, list);
        list.push(v);
        lists.push(list);
      }
    return () => lists.forEach((l) => { const i = l.indexOf(v); if (i >= 0) l.splice(i, 1); });
  }

  /** Takes a building's footprint out of the world, so nothing bumps into it. */
  remove(b: Building): void {
    b.gone = true;
    this.homes.forEach((l) => { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); });
  }

  /** Adds walls and returns the function that takes them away again. */
  block(walls: Wall[]): () => void {
    const undo = walls.map((w) => this.spread(this.walls, w, Math.min(w.x0, w.x1) - w.r - 2, Math.min(w.z0, w.z1) - w.r - 2, Math.max(w.x0, w.x1) + w.r + 2, Math.max(w.z0, w.z1) + w.r + 2));
    return () => undo.forEach((u) => u());
  }

  /** Adds a raised surface and returns the function that takes it away again. Vehicles stay off one that is a step up and pass under a higher one, unless solid says otherwise. */
  raise(d: Deck): () => void {
    const [xs, zs] = [d.pts.filter((_, i) => !(i % 2)), d.pts.filter((_, i) => i % 2)];
    const mid = (a: number[]): number => a.reduce((p, q) => p + q, 0) / a.length;
    const top = Math.max(...[...xs, mid(xs)].map((x, i) => { const z = [...zs, mid(zs)][i]; return d.y(x, z) - this.ground(x, z); }));
    d.solid ??= !d.road && top > 0.3 && top < 2.2;
    return this.spread(this.decks, d, Math.min(...xs) - 1, Math.min(...zs) - 1, Math.max(...xs) + 1, Math.max(...zs) + 1);
  }

  static async load(progress: (f: number) => void): Promise<World> {
    let done = 0;
    const get = async (file: string): Promise<Response> => {
      const r = await fetch(`./world/${file}`);
      if (!r.ok) throw new Error(`${file} did not load (${r.status})`);
      progress(++done / 5);
      return r;
    };
    const [raw, rows, h, t, c] = await Promise.all([
      get('world.json').then((r) => r.json() as Promise<Raw>),
      get('buildings.json').then((r) => r.json() as Promise<[number, string, number, number, number, number, number, number, number, number[]][]>),
      get('height.bin').then((r) => r.arrayBuffer()),
      get('trees.bin').then((r) => r.arrayBuffer()),
      get('cover.bin').then((r) => r.arrayBuffer()),
    ]);
    const height = Float32Array.from(new Uint16Array(h), (v) => v / raw.heightScale + raw.heightBase);
    const buildings = rows.map(([, kind, hh, levels, front, , seed, y, place, pts], index) => ({ index, kind, h: hh, levels, front, seed, y, place, pts, cx: 0, cz: 0, hollow: false }));
    return new World(raw, buildings, height, new Float32Array(t), new Uint8Array(c));
  }

  /** ESA WorldCover class at (x, z): 10 tree, 30 grass, 40 cropland, 50 built-up, 80 water. */
  landCover(x: number, z: number): number {
    const { x0, z0, step, nx, nz } = this.raw.grid;
    const i = Math.min(nx - 1, Math.max(0, Math.round((x - x0) / step)));
    const j = Math.min(nz - 1, Math.max(0, Math.round((z - z0) / step)));
    return this.cover[j * nx + i];
  }

  /** Matches the triangle split used by the terrain mesh, so nothing floats or sinks. */
  ground(x: number, z: number): number {
    const { x0, z0, step, nx, nz } = this.raw.grid;
    const fx = Math.min(Math.max((x - x0) / step, 0), nx - 1.001);
    const fz = Math.min(Math.max((z - z0) / step, 0), nz - 1.001);
    const i = Math.floor(fx);
    const j = Math.floor(fz);
    const [a, b, k, h] = [fx - i, fz - j, j * nx + i, this.height];
    return a + b < 1
      ? h[k] + a * (h[k + 1] - h[k]) + b * (h[k + nx] - h[k])
      : h[k + nx + 1] + (1 - a) * (h[k + nx] - h[k + nx + 1]) + (1 - b) * (h[k + 1] - h[k + nx + 1]);
  }

  buildingAt(x: number, z: number): Building | null {
    return this.homes.get(key(x, z))?.find((b) => inRing(x, z, b.pts)) ?? null;
  }

  /** Buildings whose footprint may touch a circle around the point. */
  around(x: number, z: number, r: number): Building[] {
    const found = new Set<Building>();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) this.homes.get(key(i * CELL, j * CELL))?.forEach((b) => found.add(b));
    return [...found];
  }

  /** The surface under feet at height `from`: decks higher than a big step are overhead, not underfoot. */
  level(x: number, z: number, from: number): number {
    let y = this.ground(x, z);
    for (const d of this.decks.get(key(x, z)) ?? []) if (inRing(x, z, d.pts)) { const h = d.y(x, z); if (h > y && h <= from + 0.55) y = h; }
    return y;
  }

  /** The surface wheels run on: the ground, or a road bridge above it. */
  road(x: number, z: number): number {
    let y = this.ground(x, z);
    for (const d of this.decks.get(key(x, z)) ?? []) if (d.road && inRing(x, z, d.pts)) y = Math.max(y, d.y(x, z));
    return y;
  }

  /** Pushes a circle out of everything solid. Walkers give their height and may enter opened buildings; without a height it is something on wheels, which rolls over what is lower than 0.3 m. */
  push(x: number, z: number, r: number, y?: number): Spot {
    const at: Spot = { x, z, hit: false };
    const k = key(x, z);
    const [low, tall] = y === undefined ? [this.road(x, z) + 0.2, 1.2] : [y, 1.7];
    for (let pass = 0; pass < 3; pass++) {
      for (const b of this.homes.get(k) ?? []) if (y === undefined || !b.hollow) shove(at, b.pts, b.cx, b.cz, r);
      for (const w of this.walls.get(k) ?? []) {
        if ((y !== undefined || w.y0 !== undefined) && (low > (w.y1 ?? 1e9) - 0.1 || low + tall < (w.y0 ?? -1e9))) continue;
        const [ex, ez] = [w.x1 - w.x0, w.z1 - w.z0];
        const t = Math.max(0, Math.min(1, ((at.x - w.x0) * ex + (at.z - w.z0) * ez) / (ex * ex + ez * ez || 1)));
        const [px, pz] = [w.x0 + ex * t, w.z0 + ez * t];
        const d = Math.hypot(at.x - px, at.z - pz);
        if (d >= w.r + r || d < 1e-6) continue;
        [at.x, at.z, at.hit] = [px + ((at.x - px) / d) * (w.r + r), pz + ((at.z - pz) / d) * (w.r + r), true];
      }
      if (y === undefined) for (const d of this.decks.get(k) ?? []) if (d.solid) shove(at, d.pts, d.pts[0], d.pts[1], r);
      for (const m of this.movers) {
        const [dx, dz, s, c] = [at.x - m.x, at.z - m.z, Math.sin(m.h), Math.cos(m.h)];
        const [f, o] = [dx * s - dz * c, dx * c + dz * s];
        if (Math.abs(f) >= m.L + r || Math.abs(o) >= m.W + r || (y !== undefined && (y > m.y + 3.6 || y < m.y - 3))) continue;
        const out = Math.abs(f) > m.L ? 0 : (o < 0 ? -1 : 1) * (m.W + r) - o;
        const on = Math.abs(f) > m.L ? Math.sign(f) * (m.L + r) - f : 0;
        [at.x, at.z, at.hit] = [at.x + c * out + s * on, at.z + s * out - c * on, true];
      }
    }
    return at;
  }

  /** One step of someone on foot: slides along walls, climbs steps, never passes through either, and wades no deeper than the knees. */
  walk(x: number, y: number, z: number, dx: number, dz: number, r: number): { x: number; y: number; z: number; hit: boolean } {
    const go = (nx: number, nz: number, hit: boolean): { x: number; y: number; z: number; hit: boolean } | null => {
      const p = this.push(nx, nz, r, y);
      const b = this.buildingAt(p.x, p.z);
      if (b && !b.hollow) return null;
      for (const d of this.decks.get(key(p.x, p.z)) ?? []) if (inRing(p.x, p.z, d.pts)) { const h = d.y(p.x, p.z) - y; if (h > 0.55 && h < 1.9) return null; }
      const up = this.level(p.x, p.z, y);
      const deep = this.depth(p.x, p.z, up);
      if (deep > 0.5 && deep > this.depth(x, z, y)) return null;
      return { x: p.x, z: p.z, y: up, hit: hit || p.hit };
    };
    return go(x + dx, z + dz, false) ?? go(x + dx, z, true) ?? go(x, z + dz, true) ?? { x, z, y: this.level(x, z, y), hit: true };
  }

  nearest(x: number, z: number, max = 60, ok?: (r: Road) => boolean): Near | null {
    let best: Near | null = null;
    let bd = max;
    const n = Math.ceil(max / CELL);
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++)
        for (const [road, s] of this.streets.get(key(x + i * CELL, z + j * CELL)) ?? []) {
          if (ok && !ok(road)) continue;
          const p = road.pts;
          const [ex, ez] = [p[s + 2] - p[s], p[s + 3] - p[s + 1]];
          const l = Math.hypot(ex, ez) || 1e-6;
          const t = Math.max(0, Math.min(1, ((x - p[s]) * ex + (z - p[s + 1]) * ez) / (l * l)));
          const d = Math.hypot(x - p[s] - ex * t, z - p[s + 1] - ez * t);
          if (d < bd) {
            bd = d;
            best = { road, seg: s / 2, dist: d, x: p[s] + ex * t, z: p[s + 1] + ez * t, dx: ex / l, dz: ez / l };
          }
        }
    return best;
  }

  /** Shortest way along the real streets as [x,z,...]. */
  route(x0: number, z0: number, x1: number, z1: number): { pts: number[]; len: number } {
    const { nodes, roads } = this.raw;
    const main = (r: Road): boolean => r.main && r.cls !== 'steps';
    const [s, e] = [this.nearest(x0, z0, 1200, main), this.nearest(x1, z1, 1200, main)];
    if (!s || !e) return { pts: [], len: 0 };
    const end = (n: Near): number => (Math.hypot(nodes[n.road.a].x - n.x, nodes[n.road.a].z - n.z) < Math.hypot(nodes[n.road.b].x - n.x, nodes[n.road.b].z - n.z) ? n.road.a : n.road.b);
    const [from, to] = [end(s), end(e)];
    const cost = new Array<number>(nodes.length).fill(Infinity);
    const via = new Map<number, Road>();
    const open = new Set([from]);
    cost[from] = 0;
    while (open.size) {
      let n = -1;
      for (const k of open) if (n < 0 || cost[k] < cost[n]) n = k;
      if (n === to) break;
      open.delete(n);
      for (const id of nodes[n].roads) {
        const r = roads[id];
        const m = r.a === n ? r.b : r.a;
        if (cost[n] + r.len < cost[m]) {
          cost[m] = cost[n] + r.len;
          via.set(m, r);
          open.add(m);
        }
      }
    }
    if (cost[to] === Infinity) return { pts: [], len: 0 };
    const back = [x1, z1, e.x, e.z];
    for (let n = to; n !== from; ) {
      const r = via.get(n) as Road;
      const step = r.pts.length / 2;
      for (let i = 0; i < step; i++) {
        const k = r.b === n ? step - 1 - i : i;
        back.push(r.pts[k * 2], r.pts[k * 2 + 1]);
      }
      n = r.b === n ? r.a : r.b;
    }
    back.push(s.x, s.z);
    const pts: number[] = [];
    for (let i = back.length - 2; i >= 0; i -= 2) pts.push(back[i], back[i + 1]);
    return { pts, len: cost[to] + Math.hypot(nodes[from].x - s.x, nodes[from].z - s.z) + Math.hypot(nodes[to].x - e.x, nodes[to].z - e.z) };
  }
}
