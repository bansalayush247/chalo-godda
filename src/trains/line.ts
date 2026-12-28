import type { World } from '../world';

export interface P3 { x: number; y: number; z: number }
type V = [number, number, number];
interface Edge { a: number; b: number; pts: V[]; id: number }

/** Rail tops lie this far above the surveyed heights. */
export const TOP = 0.3;
/** The track goes on this far beyond the south edge of the map. */
export const BEYOND = 2400;
const STEP = 2;

/** A way along the tracks, sampled every two metres. s grows from the far south to the north. */
export class Way {
  readonly len: number;
  private p: Float32Array;
  constructor(pts: V[]) {
    const out: number[] = [];
    let left = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      for (; left <= L; left += STEP) { const t = left / (L || 1); out.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); }
      left -= L;
    }
    this.p = Float32Array.from(out);
    this.len = (out.length / 3 - 1) * STEP;
  }
  at(s: number, out: P3): P3 {
    const f = Math.min(Math.max(s / STEP, 0), this.p.length / 3 - 1.001);
    const i = Math.floor(f);
    const [t, k, p] = [f - i, i * 3, this.p];
    out.x = p[k] + (p[k + 3] - p[k]) * t;
    out.y = p[k + 1] + (p[k + 4] - p[k + 1]) * t;
    out.z = p[k + 2] + (p[k + 5] - p[k + 2]) * t;
    return out;
  }
  /** Compass heading of the track in the direction of growing s. */
  dir(s: number): number {
    const i = Math.min(Math.max(Math.floor(s / STEP), 0), this.p.length / 3 - 2) * 3;
    return Math.atan2(this.p[i + 3] - this.p[i], -(this.p[i + 5] - this.p[i + 2]));
  }
  /** Distance along the way of the point closest to x, z. */
  near(x: number, z: number): { s: number; d: number } {
    let [best, bd] = [0, 1e18];
    for (let i = 0; i < this.p.length; i += 3) {
      const d = (this.p[i] - x) ** 2 + (this.p[i + 2] - z) ** 2;
      if (d < bd) [best, bd] = [i / 3, d];
    }
    const [a, b] = [this.at((best - 1) * STEP, { x: 0, y: 0, z: 0 }), this.at((best + 1) * STEP, { x: 0, y: 0, z: 0 })];
    const [ex, ez] = [b.x - a.x, b.z - a.z];
    const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / (ex * ex + ez * ez || 1)));
    return { s: Math.max(0, best - 1) * STEP + t * Math.hypot(ex, ez), d: Math.hypot(x - a.x - ex * t, z - a.z - ez * t) };
  }
}

/** Rounds the corners of a surveyed line, so trains swing through them; joints between pieces only get a short curve. */
function soften(p: V[], joint: Set<V>): V[] {
  const out: V[] = [p[0]];
  for (let i = 1; i + 1 < p.length; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const [l, m] = [Math.hypot(a[0] - b[0], a[2] - b[2]), Math.hypot(c[0] - b[0], c[2] - b[2])];
    const t = Math.min(l / 2, m / 2, joint.has(b) ? 14 : 90);
    if (t < 0.5) { out.push(b); continue; }
    const [f, g] = [a.map((v, k) => b[k] + ((v - b[k]) * t) / l) as V, c.map((v, k) => b[k] + ((v - b[k]) * t) / m) as V];
    const n = Math.max(2, Math.ceil(t / 4));
    for (let k = 0; k <= n; k++) { const q = k / n; out.push([0, 1, 2].map((e) => f[e] * (1 - q) ** 2 + b[e] * 2 * q * (1 - q) + g[e] * q * q) as V); }
  }
  out.push(p[p.length - 1]);
  return out;
}

export interface Tracks {
  /** From the far south to the north end through platforms 1, 2 and 3. */
  ways: Way[];
  /** Every piece of track once, for drawing. The first one is the main line. */
  drawn: Way[];
  /** Points where one track leaves another. */
  points: { x: number; y: number; z: number }[];
}

/** Joins the surveyed pieces into one network and finds the ways into the station. */
export function survey(world: World): Tracks {
  const nodes: V[] = [];
  const node = (x: number, y: number, z: number): number => {
    const i = nodes.findIndex((n) => Math.hypot(n[0] - x, n[2] - z) < 1);
    return i >= 0 ? i : nodes.push([x, y, z]) - 1;
  };
  const raw = world.raw.rails.map((r) => ({ id: r.id, pts: r.ys.map((y, i): V => [r.pts[i * 2], y + TOP, r.pts[i * 2 + 1]]) }));
  const ends = raw.flatMap((r) => [r.pts[0], r.pts[r.pts.length - 1]]);
  const edges: Edge[] = [];
  const points: Tracks['points'] = [];
  for (const r of raw) {
    const cuts = [0, r.pts.length - 1];
    for (const e of ends) r.pts.forEach((p, i) => { if (i && i < r.pts.length - 1 && Math.hypot(p[0] - e[0], p[2] - e[2]) < 1 && !cuts.includes(i)) { cuts.push(i); points.push({ x: p[0], y: p[1], z: p[2] }); } });
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const pts = r.pts.slice(cuts[i], cuts[i + 1] + 1);
      edges.push({ a: node(...pts[0]), b: node(...pts[pts.length - 1]), pts, id: r.id });
    }
  }
  const from = (e: Edge, n: number): V[] => (e.a === n ? e.pts : [...e.pts].reverse());
  const aim = (p: V, q: V): [number, number] => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; return [(q[0] - p[0]) / l, (q[2] - p[2]) / l]; };
  /** Follows the tracks north through the pieces in `via`, never through those in `avoid` and never turning back sharply. */
  const follow = (start: number, via: number[], avoid: number[]): { pts: V[]; joint: Set<V>; used: Set<Edge> } => {
    interface Walk { n: number; pts: V[]; used: Edge[] }
    let live: Walk[] = [{ n: start, pts: [nodes[start]], used: [] }];
    let best: Walk = live[0];
    const score = (w: Walk): number => via.filter((id) => w.used.some((e) => e.id === id)).length * 1e6 - w.pts[w.pts.length - 1][2];
    for (let turn = 0; turn < 80 && live.length; turn++) {
      live = live.flatMap((w) => edges.filter((e) => (e.a === w.n || e.b === w.n) && !w.used.includes(e) && !avoid.includes(e.id)).flatMap((e) => {
        const p = from(e, w.n);
        const last = w.pts.length;
        if (last > 1) { const [u, v] = [aim(w.pts[last - 2], w.pts[last - 1]), aim(p[0], p[1])]; if (u[0] * v[0] + u[1] * v[1] < 0.9) return []; }
        return [{ n: e.a === w.n ? e.b : e.a, pts: [...w.pts, ...p.slice(1)], used: [...w.used, e] }];
      }));
      for (const w of live) if (score(w) > score(best)) best = w;
      live = live.sort((p, q) => score(q) - score(p)).slice(0, 24);
    }
    return { pts: best.pts, joint: new Set(nodes), used: new Set(best.used) };
  };
  const south = nodes.reduce((b, n, i) => (n[2] > nodes[b][2] ? i : b), 0);
  const ahead = (w: V[]): V[] => {
    const [u, v] = aim(w[1], w[0]);
    return [[w[0][0] + u * BEYOND, w[0][1] + 2, w[0][2] + v * BEYOND], ...w];
  };
  const seen = (joint: Set<V>, pts: V[]): Set<V> => new Set(pts.filter((p) => [...joint].some((n) => Math.hypot(n[0] - p[0], n[2] - p[2]) < 1)));
  const found = ([[[16], [13, 15, 19]], [[], [13, 16, 19]], [[13], [10, 11, 12, 16]]] as [number[], number[]][]).map(([via, avoid]) => follow(south, via, avoid));
  const ways = found.map((f) => new Way(soften(ahead(f.pts), seen(f.joint, f.pts))));
  const main = found[1].used;
  const drawn = [ways[1], ...edges.filter((e) => !main.has(e)).map((e) => new Way(soften(e.pts, new Set())))];
  return { ways, drawn, points };
}
