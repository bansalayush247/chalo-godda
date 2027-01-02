import * as THREE from 'three';
import { rng, type Building, type Place, type Road, type World } from './world';
import { CLIP, Kit, paint } from './models';
import { Trees } from './street/trees';
import { loadPoles } from './street/lines';
import { loadPeople } from './street/people';
import { loadIndoors } from './indoor';
import { loadProps } from './street/props';
import { loadSites } from './street/sites';
import { loadStock } from './trains/parts';
import { loadMasonry } from './street/masonry';
import { loadVehicles } from './street/vehicles';
import { surfaces, waterMaterial, type Surfaces } from './street/surfaces';
import { buildStreetDetails } from './street/roads';
import { buildStorefront, isModernStore } from './shops/storefront';

export const FONT = '"Kohinoor Devanagari","Nirmala UI","Noto Sans Devanagari",sans-serif';
const PLASTER = ['#e8d9b8', '#e9c9b4', '#cfe0cf', '#bfd6df', '#efe3c2', '#e6b9a6', '#d8d2c4', '#f0e9dc', '#c9b6a2', '#dfba62', '#cf7e5c', '#9fc4d4', '#b2cfa8', '#dfb3ad', '#d8c2d6'];

export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d') as CanvasRenderingContext2D];
}

export function texture(c: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Raw triangles with colour and texture coordinates, merged into one mesh. */
export class Buffer {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; i: number[] = [];
  /** Metres above the foot and below the top of a wall, where they matter. */
  rise: number[] = [];
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, c: THREE.Color): number {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c.r, c.g, c.b);
    return this.p.length / 3 - 1;
  }
  mesh(m: THREE.Material, shadow = true): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.rise.length) g.setAttribute('rise', new THREE.Float32BufferAttribute(this.rise, 2));
    g.setIndex(this.i);
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    return mesh;
  }
}

/** Every street that is drawn, by place, so that feet and wheels rest on the surface one sees. */
export class Paving {
  private sheets: { p: ArrayLike<number>; i: ArrayLike<number> }[] = [];
  private cells = new Map<number, number[]>();
  private key(x: number, z: number): number {
    return (Math.floor(x / 8) + 4096) * 8192 + Math.floor(z / 8) + 4096;
  }
  add(m: THREE.Mesh): THREE.Mesh {
    const [p, i] = [m.geometry.attributes.position.array, (m.geometry.index as THREE.BufferAttribute).array];
    this.sheets.push({ p, i });
    for (let t = 0; t < i.length; t += 3) {
      const [a, b, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3];
      const [x1, z1] = [Math.max(p[a], p[b], p[c]), Math.max(p[a + 2], p[b + 2], p[c + 2])];
      for (let x = Math.floor(Math.min(p[a], p[b], p[c]) / 8) * 8; x <= x1; x += 8)
        for (let z = Math.floor(Math.min(p[a + 2], p[b + 2], p[c + 2]) / 8) * 8; z <= z1; z += 8) {
          const k = this.key(x, z);
          const l = this.cells.get(k);
          if (l) l.push(this.sheets.length - 1, t);
          else this.cells.set(k, [this.sheets.length - 1, t]);
        }
    }
    return m;
  }
  /** The height seen underfoot: a street drawn just above y, or y itself. */
  top(x: number, z: number, y: number): number {
    const l = this.cells.get(this.key(x, z));
    let best = y;
    for (let n = 0; l && n < l.length; n += 2) {
      const { p, i } = this.sheets[l[n]];
      const [a, b, c] = [i[l[n + 1]] * 3, i[l[n + 1] + 1] * 3, i[l[n + 1] + 2] * 3];
      const d = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]);
      if (!d) continue;
      const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / d;
      const v = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / d;
      if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
      const h = u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1];
      if (h > best && h < y + 0.9) best = h;
    }
    return best;
  }
}

const chunk = (map: Map<string, Buffer>, x: number, z: number, size: number): Buffer => {
  const k = `${Math.floor(x / size)},${Math.floor(z / size)}`;
  let b = map.get(k);
  if (!b) map.set(k, (b = new Buffer()));
  return b;
};

async function terrain(w: World, scene: THREE.Scene, mat: THREE.Material): Promise<void> {
  const { x0, z0, step, nx, nz } = w.raw.grid;
  const img = new Image();
  img.src = './world/ground.png';
  await img.decode();
  const [, g] = canvas(nx, nz);
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, nx, nz).data;
  const col = new THREE.Color();
  for (let cj = 0; cj < nz - 1; cj += 48)
    for (let ci = 0; ci < nx - 1; ci += 48) {
      const b = new Buffer();
      const [mi, mj] = [Math.min(48, nx - 1 - ci), Math.min(48, nz - 1 - cj)];
      for (let j = 0; j <= mj; j++)
        for (let i = 0; i <= mi; i++) {
          const k = (cj + j) * nx + ci + i;
          const [x, z] = [x0 + (ci + i) * step, z0 + (cj + j) * step];
          const sx = w.height[k] - w.height[Math.min(k + 1, w.height.length - 1)];
          const sz = w.height[k] - w.height[Math.min(k + nx, w.height.length - 1)];
          const l = Math.hypot(sx, step, sz);
          const [red, green, blue] = [px[k * 4] * 1.32 + 26, px[k * 4 + 1] * 1.28 + 20, px[k * 4 + 2] * 1.1 + 12];
          const soft = (v: number): number => Math.min(1, (v * 0.72 + ((red + green + blue) / 3) * 0.28) / 255);
          col.setRGB(soft(red), soft(green), soft(blue), THREE.SRGBColorSpace);
          b.vert(x, w.height[k], z, sx / l, step / l, sz / l, x / 7, z / 7, col);
        }
      for (let j = 0; j < mj; j++)
        for (let i = 0; i < mi; i++) {
          const a = j * (mi + 1) + i;
          b.i.push(a, a + mi + 1, a + 1, a + 1, a + mi + 1, a + mi + 2);
        }
      scene.add(b.mesh(mat, false));
    }
  scene.add(beyond(w, px, mat));
}

/** Land past the edge of the mapped square, rising smoothly to the eastern Rajmahal foothills on the horizon. */
function beyond(w: World, px: Uint8ClampedArray, mat: THREE.Material): THREE.Mesh {
  const { x0, z0, step, nx, nz } = w.raw.grid;
  const [X, Z] = [x0 + (nx - 1) * step, z0 + (nz - 1) * step];
  const out = new Buffer();
  const far = [0, 60, 180, 400, 800, 1500, 2800];
  const r = rng(77);
  const tint = (k: number, c: THREE.Color): THREE.Color => c.setRGB(Math.min(1, (px[k] * 1.32 + 26) / 255), Math.min(1, (px[k + 1] * 1.28 + 20) / 255), Math.min(1, (px[k + 2] * 1.1 + 12) / 255), THREE.SRGBColorSpace);
  const [mean, col] = [new THREE.Color(0, 0, 0), new THREE.Color()];
  for (let i = 0; i < nx; i++) mean.add(tint(i * 4, col)).add(tint(((nz - 1) * nx + i) * 4, col));
  mean.multiplyScalar(0.5 / nx);
  const hillAt = (ax: number, az: number, d: number, y: number): number => {
    if (d <= 200) return y;
    const t = Math.min(1, (d - 200) / 2200);
    const east = Math.max(0, Math.min(1, (ax - 900) / 4800)) * 0.75 + Math.max(0, Math.min(1, (ax + az - 2400) / 5600)) * 0.55;
    const ridge = Math.max(0, 0.55 + 0.45 * Math.sin(az * 0.0016 + ax * 0.0009) + 0.25 * Math.sin(az * 0.0041 - ax * 0.0023));
    const roll = (Math.sin(ax * 0.0022) * Math.cos(az * 0.0019) + 0.5) * 9;
    return y + t * t * (east * 125 * ridge + roll);
  };
  const cut = [x0, ...Array.from({ length: Math.ceil((X - x0) / 40) }, (_, i) => Math.min(X, x0 + (i + 1) * 40))];
  const cutZ = [z0, ...Array.from({ length: Math.ceil((Z - z0) / 40) }, (_, i) => Math.min(Z, z0 + (i + 1) * 40))];
  const strip = (line: [number, number][], ox: number, oz: number): void => {
    line.forEach(([x, z], i) => {
      const [ci, cj] = [Math.round((x - x0) / step), Math.round((z - z0) / step)];
      const k = (cj * nx + ci) * 4;
      const [corner, y] = [i === 0 ? -1 : i === line.length - 1 ? 1 : 0, w.ground(x, z)];
      far.forEach((d, n) => {
        const fade = Math.min(1, d / 500);
        const shade = 0.92 + r() * 0.16;
        tint(k, col).lerp(mean, fade).multiplyScalar(shade);
        const [ax, az] = [x + ox * d + (ox ? 0 : corner * d), z + oz * d + (oz ? 0 : corner * d)];
        out.vert(ax, hillAt(ax, az, d, y), az, 0, 1, 0, ax / 7, az / 7, col);
        if (i && n) { const v = out.p.length / 3 - 1; const [a, b, c, e] = [v - far.length - 1, v - far.length, v - 1, v]; out.i.push(...(oz < 0 || ox > 0 ? [a, c, b, b, c, e] : [a, b, c, b, e, c])); }
      });
    });
  };
  strip(cut.map((x) => [x, Z]), 0, 1);
  strip(cut.map((x) => [x, z0]), 0, -1);
  strip(cutZ.map((z) => [x0, z]), -1, 0);
  strip(cutZ.map((z) => [X, z]), 1, 0);
  const m = out.mesh(mat, false);
  m.geometry.computeVertexNormals();
  return m;
}

function ribbon(w: World, b: Buffer, pts: number[], half: number, lift: number, c: THREE.Color, off = 0, y?: (i: number) => number): void {
  const line: [number, number, number][] = [];
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const l = Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]);
    const n = Math.max(1, Math.ceil(l / 2.5));
    for (let k = 0; k < n; k++) line.push([pts[i] + ((pts[i + 2] - pts[i]) * k) / n, pts[i + 1] + ((pts[i + 3] - pts[i + 1]) * k) / n, i / 2 + k / n]);
  }
  line.push([pts[pts.length - 2], pts[pts.length - 1], pts.length / 2 - 1]);
  let along = 0;
  line.forEach(([x, z, at], i) => {
    const [a, d] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1;
    const [nx, nz] = [-(d[1] - a[1]) / l, (d[0] - a[0]) / l];
    if (i) along += Math.hypot(x - line[i - 1][0], z - line[i - 1][1]);
    const side = [off - half, off + half].map((o) => [x + nx * o, z + nz * o]);
    const h = y ? y(at) : Math.max(...[-1, -0.5, 0, 0.5, 1].map((o) => w.road(x + nx * (off + half * o), z + nz * (off + half * o)))) + lift;
    const v = side.map(([sx, sz], s) => b.vert(sx, h, sz, 0, 1, 0, s, along / 9, c));
    if (i) b.i.push(v[0] - 2, v[0] - 1, v[0], v[1], v[0], v[0] - 1);
  });
}

/** One main road leaving a junction, its line starting there. */
interface Arm { pts: number[]; half: number }
const back = (p: number[]): number[] => { const q: number[] = []; for (let i = p.length - 2; i >= 0; i -= 2) q.push(p[i], p[i + 1]); return q; };

/** A line without its first and last metres; empty when nothing is left. */
function cut(p: number[], from: number, to: number): number[] {
  if (!from && !to) return p;
  const run = [0];
  for (let i = 2; i < p.length; i += 2) run.push(run[run.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  const end = run[run.length - 1] - to;
  if (end - from < 0.6) return [];
  const at = (s: number): number[] => {
    let k = 1;
    while (k < run.length - 1 && run[k] < s) k++;
    const t = (s - run[k - 1]) / (run[k] - run[k - 1] || 1);
    return [p[k * 2 - 2] + (p[k * 2] - p[k * 2 - 2]) * t, p[k * 2 - 1] + (p[k * 2 + 1] - p[k * 2 - 1]) * t];
  };
  return [...at(from), ...p.filter((_, i) => run[i >> 1] > from + 0.5 && run[i >> 1] < end - 0.5), ...at(end)];
}
const heading = (a: Arm, far: number): number => { const q = cut(a.pts, far, 0); const [x, z] = q.length ? q : a.pts.slice(-2); return Math.atan2(z - a.pts[1], x - a.pts[0]); };

/** How far from its node a junction reaches: to the last corner where the edges of two roads cross. */
function reach(arms: Arm[]): number {
  let far = 4.5;
  for (const a of arms) for (const b of arms) {
    const between = heading(a, 8) - heading(b, 8);
    if (a !== b && Math.cos(between) > -0.9) far = Math.max(far, (b.half + a.half * Math.cos(between)) / Math.max(0.3, Math.abs(Math.sin(between))) + 0.8);
  }
  return Math.min(15, far);
}

/** The open middle of a junction: plain asphalt in the shape of all its roads together, so that no road's edge or line runs across another. */
function junction(w: World, b: Buffer, { x, z }: { x: number; z: number }, arms: Arm[], far: number): void {
  const ways = arms.map((a) => ({ a: heading(a, far), half: a.half }));
  const turns = Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2 - Math.PI);
  for (const q of ways) for (const o of [-1, 1]) for (const e of [0, 0.01]) { const t = q.a + o * (Math.atan2(q.half, far) + e); turns.push(Math.atan2(Math.sin(t), Math.cos(t))); }
  turns.sort((p, q) => p - q);
  const wide = Math.max(...arms.map((a) => a.half)) * 0.9;
  const size = turns.map((t) => Math.max(wide, ...ways.map((q) => { const [c, s] = [Math.cos(t - q.a), Math.abs(Math.sin(t - q.a))]; return c > 0 ? Math.min(far / c, q.half / Math.max(1e-6, s)) : 0; })));
  const put = (px: number, pz: number): number => b.vert(px, Math.max(...[[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].map(([i, j]) => w.road(px + i, pz + j))) + 0.16, pz, 0, 1, 0, px / 9, pz / 9, new THREE.Color(0.5, 0, 1));
  const mid = put(x, z);
  const [N, rings] = [turns.length, Math.ceil(far / 2.4)];
  for (let k = 1; k <= rings; k++) turns.forEach((t, i) => {
    const r = (size[i] * k) / rings;
    const [v, u] = [put(x + Math.cos(t) * r, z + Math.sin(t) * r), mid + 1 + (k - 1) * N + ((i + 1) % N)];
    if (k === 1) b.i.push(mid, u, v);
    else b.i.push(v - N, u, v, v - N, u - N, u);
  });
}

function streets(w: World, scene: THREE.Scene, rails: THREE.Group, { road, lane }: Surfaces): Paving {
  const paving = new Paving();
  const [A, B] = [new Map<string, Buffer>(), new Map<string, Buffer>()];
  const white = new THREE.Color(1, 1, 1);
  /** What the street shader wants to know: width, bare earth, no rim. */
  const facts = (wide: number, bare = 0, open = 0): THREE.Color => new THREE.Color(wide / 20, bare, open);
  const width = new Map<number, number>();
  const meets = new Map<number, Arm[]>();
  const isMain = (r: Road): boolean => ['trunk', 'secondary', 'tertiary'].includes(r.cls);
  for (const r of w.raw.roads)
    for (const [n, pts] of [[r.a, r.pts], [r.b, back(r.pts)]] as [number, number[]][])
      if (isMain(r)) meets.set(n, [...(meets.get(n) ?? []), { pts, half: r.w / 2 }]);
      else width.set(n, Math.max(width.get(n) ?? 0, r.w / 2));
  const open = new Map([...meets].filter(([, arms]) => arms.length > 2).map(([n, arms]) => [n, reach(arms)]));
  const C = new Map<string, Buffer>();
  open.forEach((far, n) => junction(w, chunk(C, w.raw.nodes[n].x, w.raw.nodes[n].z, 500), w.raw.nodes[n], meets.get(n) as Arm[], far));
  C.forEach((b) => scene.add(paving.add(b.mesh(road, false))));
  for (const r of w.raw.roads) {
    const main = isMain(r);
    const pts = main ? cut(r.pts, Math.max(0, (open.get(r.a) ?? 0) - 0.5), Math.max(0, (open.get(r.b) ?? 0) - 0.5)) : r.pts;
    if (pts.length) ribbon(w, chunk(main ? A : B, r.pts[0], r.pts[1], 500), pts, r.w / 2, main ? 0.13 : 0.1, facts(r.w, ['track', 'path'].includes(r.cls) ? 1 : 0));
  }
  width.forEach((rad, n) => {
    const { x, z } = w.raw.nodes[n];
    const b = chunk(B, x, z, 500);
    const spot = facts(rad * 2);
    const mid = b.vert(x, w.ground(x, z) + 0.1, z, 0, 1, 0, 0.5, 0.5, spot);
    for (let i = 0; i <= 10; i++) {
      const [c, s] = [Math.cos((i / 10) * Math.PI * 2), Math.sin((i / 10) * Math.PI * 2)];
      b.vert(x + c * rad, w.ground(x + c * rad, z + s * rad) + 0.1, z + s * rad, 0, 1, 0, 0.5 + c * 0.4, 0.5 + s * 0.4, spot);
      if (i) b.i.push(mid, mid + i + 1, mid + i);
    }
  });
  A.forEach((b) => scene.add(paving.add(b.mesh(road, false))));
  B.forEach((b) => scene.add(paving.add(b.mesh(lane, false))));
  const rail = new Map<string, Buffer>();
  const [stone, steel] = [new THREE.Color('#8b8378'), new THREE.Color('#4d3b30')];
  for (const r of w.raw.rails) {
    const b = chunk(rail, r.pts[0], r.pts[1], 500);
    const lift = (up: number) => (i: number): number => { const k = Math.min(Math.floor(i), r.ys.length - 2); return r.ys[k] + (r.ys[k + 1] - r.ys[k]) * (i - k) + up; };
    ribbon(w, b, r.pts, 1.9, 0, stone, 0, lift(0.12));
    ribbon(w, b, r.pts, 0.04, 0, steel, -0.84, lift(0.3));
    ribbon(w, b, r.pts, 0.04, 0, steel, 0.84, lift(0.3));
  }
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  rail.forEach((b) => rails.add(b.mesh(plain, false)));
  scene.add(rails);
  const pond = waterMaterial();
  const wet = new Buffer();
  for (const q of w.raw.water) {
    const ring: THREE.Vector2[] = [];
    for (let i = 0; i < q.sheet.length; i += 2) ring.push(new THREE.Vector2(q.sheet[i], q.sheet[i + 1]));
    const at = ring.map((v) => wet.vert(v.x, q.y, v.y, 0, 1, 0, 0, 0, white));
    for (const f of THREE.ShapeUtils.triangulateShape(ring, [])) wet.i.push(at[f[0]], at[f[2]], at[f[1]]);
  }
  for (const r of w.raw.rivers) ribbon(w, wet, r.pts, r.w / 2 + 3, 0, white, 0, (i) => r.ys[Math.min(r.ys.length - 1, Math.round(i))]);
  scene.add(wet.mesh(pond, false));
  return paving;
}

/** An opening in the front wall: from a to b metres along it, up to height top. */
export interface Hole { a: number; b: number; top: number }
const TINT = PLASTER.map((c) => new THREE.Color(c));
const [MUD, TILE, TIN, BRICK, SLAB] = ['#c39a6f', '#a65a3c', '#98a0a3', '#f2ddd0', '#c3bcb0'].map((c) => new THREE.Color(c));
const HUT_ROOF = ['#a8583b', '#b86646', '#944a32', '#bf955b'].map((c) => new THREE.Color(c));
const SHED_ROOF = ['#889398', '#3b6992', '#5b7684', '#6b7b72'].map((c) => new THREE.Color(c));
const AWNING_TONE = ['#2f689c', '#a94836', '#337a57', '#c27a34', '#4e5f70'].map((c) => new THREE.Color(c));
const PLINTH = new THREE.Color('#aca59b');
const IRON = new THREE.Color('#353a40');
const COPING = new THREE.Color('#8e8579');
const SHUTTER_BOX = new THREE.Color('#5c666e');
const STEP_STONE = new THREE.Color('#979088');
const CHHAJJA = new THREE.Color('#c8c1b6');

type P3 = [number, number, number];

/** Adds one sloped roof triangle with upward CCW winding and normal y in [0.32, 0.94] so khaprail/tin shaders apply. */
function roofTri(out: Buffer, a: P3, b: P3, c: P3, col: THREE.Color): void {
  let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
  let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let [p1, p2] = [b, c];
  if (ny < 0) { [p1, p2] = [c, b]; [nx, ny, nz] = [-nx, -ny, -nz]; }
  const m = Math.hypot(nx, ny, nz) || 1;
  [nx, ny, nz] = [nx / m, ny / m, nz / m];
  if (ny > 0.94) {
    const h = Math.hypot(nx, nz);
    const s = Math.sqrt(1 - 0.94 * 0.94) / (h || 1);
    [nx, ny, nz] = h > 1e-4 ? [nx * s, 0.94, nz * s] : [0.34, 0.94, 0];
  }
  if (ny < 0.32) ny = 0.32;
  const idx = out.vert(a[0], a[1], a[2], nx, ny, nz, 0.05, 0.06, col);
  out.vert(p1[0], p1[1], p1[2], nx, ny, nz, 0.06, 0.06, col);
  out.vert(p2[0], p2[1], p2[2], nx, ny, nz, 0.05, 0.07, col);
  out.rise.push(9, 9, 9, 9, 9, 9);
  out.i.push(idx, idx + 1, idx + 2);
}

/** Expands each footprint corner outward along the average edge normal for overhanging eaves. */
function eaves(p: number[], ov: number): [number, number][] {
  const n = p.length / 2;
  const res: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const [a, b, c] = [((k - 1 + n) % n) * 2, k * 2, ((k + 1) % n) * 2];
    const l1 = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) || 1;
    const l2 = Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1]) || 1;
    const [nx, nz] = [-(p[b + 1] - p[a + 1]) / l1 - (p[c + 1] - p[b + 1]) / l2, (p[b] - p[a]) / l1 + (p[c] - p[b]) / l2];
    const m = Math.hypot(nx, nz) || 1;
    const s = ov / Math.max(0.55, m * 0.5);
    res.push([p[b] + (nx / m) * Math.min(ov * 1.45, s * 0.5), p[b + 1] + (nz / m) * Math.min(ov * 1.45, s * 0.5)]);
  }
  return res;
}

/** Draws one building; the same seed always gives the same walls, with or without the opening. */
function raise(b: Building, out: Buffer, hole?: Hole, place?: Place): void {
  const r = rng(b.seed);
  const shop = ['shop', 'market', 'bank', 'hotel', 'fuel'].includes(b.kind);
  const wall = b.kind === 'hut' ? MUD : b.kind === 'shed' ? TIN : b.kind === 'school' ? TINT[4] : b.kind === 'temple' ? TINT[7] : TINT[Math.floor(r() * TINT.length)];
  const bare = r() < 0.4;
  const p = b.pts;
  const top = b.y + b.h;
  const near = Math.hypot(b.cx, b.cz) < 1200;
  const nearDetail = Math.hypot(b.cx, b.cz) < 820;
  const modern = Boolean(place && isModernStore(place));
  const shopCol = Math.floor(r() * 16) / 16;
  const shopRow = 4 + Math.floor(r() * 3);
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
    if (L < 0.05) continue;
    const [nx, nz] = [-(p[j + 1] - p[i + 1]) / L, (p[j] - p[i]) / L];
    const [ux, uz] = [(p[j] - p[i]) / L, (p[j + 1] - p[i + 1]) / L];
    const front = i / 2 === b.front;
    const addBox = (d0: number, d1: number, off0: number, off1: number, yA0: number, yA1: number, yB0: number, yB1: number, col: THREE.Color, ny: number): void => {
      if (d1 - d0 < 0.04) return;
      const pt = (d: number, off: number, y: number): P3 => [p[i] + ux * d + nx * off, y, p[i + 1] + uz * d + nz * off];
      const topSide = off1 > off0 ? 1 : -1;
      const a = out.vert(...pt(d0, off1, yB1), nx * 0.3, ny, nz * 0.3, 1.2 / 16, 0.06, col);
      out.vert(...pt(d1, off1, yB1), nx * 0.3, ny, nz * 0.3, 1.2 / 16, 0.06, col);
      out.vert(...pt(d1, off0, yA1), nx * 0.3, ny, nz * 0.3, 1.2 / 16, 0.06, col);
      out.vert(...pt(d0, off0, yA1), nx * 0.3, ny, nz * 0.3, 1.2 / 16, 0.06, col);
      out.rise.push(yB1 - b.y, top - yB1, yB1 - b.y, top - yB1, yA1 - b.y, top - yA1, yA1 - b.y, top - yA1);
      if (topSide > 0) out.i.push(a, a + 1, a + 2, a, a + 2, a + 3); else out.i.push(a, a + 2, a + 1, a, a + 3, a + 2);
      const f = out.vert(...pt(d0, off1, yB0), nx * topSide, 0, nz * topSide, 1.2 / 16, 0.06, col);
      out.vert(...pt(d1, off1, yB0), nx * topSide, 0, nz * topSide, 1.2 / 16, 0.06, col);
      out.vert(...pt(d1, off1, yB1), nx * topSide, 0, nz * topSide, 1.2 / 16, 0.06, col);
      out.vert(...pt(d0, off1, yB1), nx * topSide, 0, nz * topSide, 1.2 / 16, 0.06, col);
      out.rise.push(yB0 - b.y, top - yB0, yB0 - b.y, top - yB0, yB1 - b.y, top - yB1, yB1 - b.y, top - yB1);
      out.i.push(f, f + 1, f + 2, f, f + 2, f + 3);
      for (const [edgeD, dir] of [[d0, -1], [d1, 1]] as const) {
        const s0 = out.vert(...pt(edgeD, off0, yA0), dir * ux, 0, dir * uz, 1.2 / 16, 0.06, col);
        out.vert(...pt(edgeD, off1, yB0), dir * ux, 0, dir * uz, 1.2 / 16, 0.06, col);
        out.vert(...pt(edgeD, off1, yB1), dir * ux, 0, dir * uz, 1.2 / 16, 0.06, col);
        out.vert(...pt(edgeD, off0, yA1), dir * ux, 0, dir * uz, 1.2 / 16, 0.06, col);
        out.rise.push(yA0 - b.y, top - yA0, yB0 - b.y, top - yB0, yB1 - b.y, top - yB1, yA1 - b.y, top - yA1);
        if (dir < 0) out.i.push(s0, s0 + 1, s0 + 2, s0, s0 + 2, s0 + 3); else out.i.push(s0, s0 + 2, s0 + 1, s0, s0 + 3, s0 + 2);
      }
      if (yA0 < yB0 || yB0 > b.y + 0.5) {
        const u = out.vert(...pt(d0, off0, yA0), 0, -1, 0, 1.2 / 16, 0.06, IRON);
        out.vert(...pt(d1, off0, yA0), 0, -1, 0, 1.2 / 16, 0.06, IRON);
        out.vert(...pt(d1, off1, yB0), 0, -1, 0, 1.2 / 16, 0.06, IRON);
        out.vert(...pt(d0, off1, yB0), 0, -1, 0, 1.2 / 16, 0.06, IRON);
        out.rise.push(yA0 - b.y, top - yA0, yA0 - b.y, top - yA0, yB0 - b.y, top - yB0, yB0 - b.y, top - yB0);
        out.i.push(u, u + 1, u + 2, u, u + 2, u + 3);
      }
    };
    const bayCols = Math.max(1, Math.min(4, Math.round(L / 3.1)));
    for (let s = 0; s < b.levels; s++) {
      const plain = b.kind === 'shed' || L < 1.6 || (!front && r() < 0.45);
      const useShopTex = s === 0 && shop && !place && (front || (r() < 0.16 && L >= 3.0));
      const row = plain ? 7 : useShopTex ? shopRow : Math.floor(r() * 4);
      const storeyBare = bare || (s === b.levels - 1 && b.levels >= 2 && r() < 0.35);
      const u0 = plain ? (storeyBare && b.kind !== 'hut' && b.kind !== 'shed' ? 9.2 : 1.2) / 16 : Math.floor(r() * 16) / 16;
      const [y0, y1] = [s ? b.y + s * 3.1 : b.y - 0.8, s === b.levels - 1 ? top : b.y + (s + 1) * 3.1];
      const quad = (from: number, to: number, lo: number, hi: number, rw: number, ua: number, ub: number, c: THREE.Color): void => {
        out.rise.push(lo - b.y, top - lo, lo - b.y, top - lo, hi - b.y, top - hi, hi - b.y, top - hi);
        const [v0, v1] = [1 - (rw + 0.99) / 8, 1 - (rw + 0.01) / 8];
        const at = (d: number): [number, number] => [p[i] + ((p[j] - p[i]) * d) / L, p[i + 1] + ((p[j + 1] - p[i + 1]) * d) / L];
        const [[ax, az], [bx, bz]] = [at(from), at(to)];
        const a = out.vert(ax, lo, az, nx, 0, nz, ua, v0, c);
        out.vert(bx, lo, bz, nx, 0, nz, ub, v0, c);
        out.vert(bx, hi, bz, nx, 0, nz, ub, v1, c);
        out.vert(ax, hi, az, nx, 0, nz, ua, v1, c);
        out.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
      };
      if (hole && front && s === 0) {
        const wallC = storeyBare && b.kind !== 'hut' && b.kind !== 'shed' ? BRICK : wall;
        const wallU = storeyBare && b.kind !== 'hut' && b.kind !== 'shed' ? 9.2 / 16 : 1.2 / 16;
        for (const [from, to, lo, hi] of [[0, hole.a, y0, y1], [hole.b, L, y0, y1], [hole.a, hole.b, hole.top, y1]]) {
          if (to - from > 0.02 && hi > lo) quad(from, to, lo, hi, 7, wallU, wallU + Math.min(6, (to - from) / 3) / 16, wallC);
        }
        // Inward masonry thickness jambs, soffit reveal, rolled-up steel shutter hood, and stone threshold step.
        const jamb = (d: number, dir: 1 | -1): void => {
          const a = out.vert(p[i] + ux * d - nx * 0.2, b.y - 0.1, p[i + 1] + uz * d - nz * 0.2, dir * ux, 0, dir * uz, wallU, 0.06, wallC);
          out.vert(p[i] + ux * d, b.y - 0.1, p[i + 1] + uz * d, dir * ux, 0, dir * uz, wallU, 0.06, wallC);
          out.vert(p[i] + ux * d, hole.top, p[i + 1] + uz * d, dir * ux, 0, dir * uz, wallU, 0.06, wallC);
          out.vert(p[i] + ux * d - nx * 0.2, hole.top, p[i + 1] + uz * d - nz * 0.2, dir * ux, 0, dir * uz, wallU, 0.06, wallC);
          out.rise.push(-0.1, top - b.y, -0.1, top - b.y, hole.top - b.y, top - hole.top, hole.top - b.y, top - hole.top);
          if (dir < 0) out.i.push(a, a + 1, a + 2, a, a + 2, a + 3); else out.i.push(a, a + 2, a + 1, a, a + 3, a + 2);
        };
        jamb(hole.a, 1);
        jamb(hole.b, -1);
        const sof = out.vert(p[i] + ux * hole.a - nx * 0.2, hole.top, p[i + 1] + uz * hole.a - nz * 0.2, 0, -1, 0, wallU, 0.06, wallC);
        out.vert(p[i] + ux * hole.b - nx * 0.2, hole.top, p[i + 1] + uz * hole.b - nz * 0.2, 0, -1, 0, wallU, 0.06, wallC);
        out.vert(p[i] + ux * hole.b, hole.top, p[i + 1] + uz * hole.b, 0, -1, 0, wallU, 0.06, wallC);
        out.vert(p[i] + ux * hole.a, hole.top, p[i + 1] + uz * hole.a, 0, -1, 0, wallU, 0.06, wallC);
        out.rise.push(hole.top - b.y, top - hole.top, hole.top - b.y, top - hole.top, hole.top - b.y, top - hole.top, hole.top - b.y, top - hole.top);
        out.i.push(sof, sof + 1, sof + 2, sof, sof + 2, sof + 3);
        if (shop && !modern && b.h >= hole.top + 0.26) {
          addBox(hole.a, hole.b, 0, 0.22, hole.top, hole.top, hole.top, hole.top + 0.24, SHUTTER_BOX, 1);
        }
        addBox(Math.max(0, hole.a - 0.14), Math.min(L, hole.b + 0.14), 0, 0.36, b.y - 0.12, b.y - 0.12, b.y - 0.12, b.y + 0.05, STEP_STONE, 1);
        continue;
      }
      if (useShopTex && front && !hole && L >= 2.8) {
        for (let k = 0; k < bayCols; k++) {
          const [ba, bb] = [(k * L) / bayCols, ((k + 1) * L) / bayCols];
          quad(ba, bb, y0, y1, row, shopCol, shopCol + 1 / 16, wall);
        }
      } else {
        const useShopPlain = s === 0 && shop && place && !hole;
        const rUse = useShopPlain ? 7 : row;
        const uUse = useShopPlain ? (bare ? 9.2 : 1.2) / 16 : u0;
        const cUse = (plain || useShopPlain) && uUse > 0.5 ? BRICK : wall;
        quad(0, L, y0, y1, rUse, uUse, uUse + (plain || useShopPlain ? Math.min(6, L / 3) : Math.max(1, Math.round(L / 3))) / 16, cUse);
      }
      // Concrete RCC chhajjas (window rain shades) over upper residential/office windows near town streets.
      if (nearDetail && front && row < 4 && b.kind !== 'hut' && b.kind !== 'shed' && L >= 2.8 && (!hole || s > 0)) {
        const winY = (s ? b.y + s * 3.1 : b.y) + 2.24;
        if (winY + 0.12 < y1) {
          for (let k = 0; k < bayCols; k++) {
            const wc = ((k + 0.5) * L) / bayCols;
            addBox(Math.max(0.18, wc - 0.72), Math.min(L - 0.18, wc + 0.72), 0, 0.34, winY, winY, winY - 0.05, winY + 0.05, CHHAJJA, 1);
          }
        }
      }
    }
    // Ground-floor urban plinth, commercial structural pilasters, and shop lintel hood / awning.
    if (near && front && L >= 2.2 && b.kind !== 'hut' && b.kind !== 'shed') {
      if (hole) {
        if (hole.a > 0.15) addBox(0, hole.a, 0, 0.08, b.y - 0.14, b.y - 0.14, b.y - 0.14, b.y + 0.24, PLINTH, 1);
        if (L - hole.b > 0.15) addBox(hole.b, L, 0, 0.08, b.y - 0.14, b.y - 0.14, b.y - 0.14, b.y + 0.24, PLINTH, 1);
      } else if (!shop) {
        addBox(0, L, 0, 0.08, b.y - 0.14, b.y - 0.14, b.y - 0.14, b.y + 0.24, PLINTH, 1);
      }
    }
    if (shop && front && near && L >= 2.3 && L <= 24) {
      if (!hole && !place) {
        for (let k = 0; k <= bayCols; k++) {
          const px = (k * L) / bayCols;
          addBox(Math.max(0, px - 0.11), Math.min(L, px + 0.11), 0, 0.14, b.y - 0.1, b.y - 0.1, b.y - 0.1, Math.min(top, b.y + 2.66), CHHAJJA, 1);
        }
      }
      if (!hole) {
        const [d0, d1] = [Math.max(0.18, L * 0.08), Math.min(L - 0.18, L * 0.92)];
        if (b.h >= 2.75 && !modern) {
          const awnCol = AWNING_TONE[b.seed % AWNING_TONE.length];
          if (!place) {
            for (let k = 0; k < bayCols; k++) {
              const [a0, a1] = [(k * L) / bayCols + 0.13, ((k + 1) * L) / bayCols - 0.13];
              if (a1 - a0 > 0.6) addBox(a0, a1, 0, 0.88, b.y + 2.38, b.y + 2.38, b.y + 2.10, b.y + 2.16, awnCol, 0.93);
            }
          } else {
            addBox(d0, d1, 0, 0.88, b.y + 2.38, b.y + 2.38, b.y + 2.10, b.y + 2.16, awnCol, 0.93);
          }
        } else if (b.h >= 2.75 && modern) {
          addBox(d0, d1, 0, 0.28, b.y + 2.66, b.y + 2.66, b.y + 2.66, b.y + 2.76, CHHAJJA, 1);
        }
        addBox(d0, d1, 0, 0.52, b.y + 0.18, b.y + 0.18, b.y - 0.18, b.y + 0.18, PLINTH, 0.99);
      }
    }
  }
  const ring: THREE.Vector2[] = [];
  for (let i = 0; i < p.length; i += 2) ring.push(new THREE.Vector2(p[i], p[i + 1]));
  if (b.kind === 'hut') {
    const ov = eaves(p, 0.28);
    let span = 0;
    for (const v of ov) span = Math.max(span, Math.hypot(v[0] - b.cx, v[1] - b.cz));
    const ridgeY = top + Math.min(2.1, Math.max(0.8, span * 0.32));
    const apex: P3 = [b.cx, ridgeY, b.cz];
    const col = HUT_ROOF[b.seed % HUT_ROOF.length];
    for (let k = 0; k < ov.length; k++) {
      const n = (k + 1) % ov.length;
      roofTri(out, [ov[k][0], top - 0.08, ov[k][1]], [ov[n][0], top - 0.08, ov[n][1]], apex, col);
    }
  } else if (b.kind === 'shed') {
    const f = (b.front % (p.length / 2)) * 2;
    const fj = (f + 2) % p.length;
    const fL = Math.hypot(p[fj] - p[f], p[fj + 1] - p[f + 1]) || 1;
    const [bx, bz] = [(p[fj + 1] - p[f + 1]) / fL, -(p[fj] - p[f]) / fL];
    let [dMin, dMax] = [Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 2) {
      const d = (p[i] - b.cx) * bx + (p[i + 1] - b.cz) * bz;
      if (d < dMin) dMin = d;
      if (d > dMax) dMax = d;
    }
    const rise = Math.min(0.95, Math.max(0.42, (dMax - dMin) * 0.14));
    const roofY = (x: number, z: number): number => top + ((x - b.cx) * bx + (z - b.cz) * bz - dMin) / Math.max(1, dMax - dMin) * rise;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      const [h0, h1] = [roofY(p[i], p[i + 1]), roofY(p[j], p[j + 1])];
      if (Math.max(h0, h1) <= top + 0.02) continue;
      const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]) || 1;
      const [nx, nz] = [-(p[j + 1] - p[i + 1]) / L, (p[j] - p[i]) / L];
      const a = out.vert(p[i], top, p[i + 1], nx, 0, nz, 1.2 / 16, 0.06, TIN);
      out.vert(p[j], top, p[j + 1], nx, 0, nz, 1.2 / 16, 0.06, TIN);
      out.vert(p[j], h1, p[j + 1], nx, 0, nz, 1.2 / 16, 0.06, TIN);
      out.vert(p[i], h0, p[i + 1], nx, 0, nz, 1.2 / 16, 0.06, TIN);
      out.rise.push(b.h, 0.2, b.h, 0.2, b.h + h1 - top, 0, b.h + h0 - top, 0);
      out.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
    const ov = eaves(p, 0.24);
    const col = SHED_ROOF[b.seed % SHED_ROOF.length];
    for (const [f0, g0, h0] of THREE.ShapeUtils.triangulateShape(ring, [])) {
      roofTri(out, [ov[f0][0], roofY(ov[f0][0], ov[f0][1]), ov[f0][1]], [ov[g0][0], roofY(ov[g0][0], ov[g0][1]), ov[g0][1]], [ov[h0][0], roofY(ov[h0][0], ov[h0][1]), ov[h0][1]], col);
    }
  } else {
    const at = ring.map((v) => { out.rise.push(9, 9); return out.vert(v.x, top, v.y, 0, 1, 0, 0.05, 0.06, SLAB); });
    for (const [f, g, h] of THREE.ShapeUtils.triangulateShape(ring, [])) {
      const up = (ring[g].y - ring[f].y) * (ring[h].x - ring[f].x) - (ring[g].x - ring[f].x) * (ring[h].y - ring[f].y) > 0;
      out.i.push(at[f], at[up ? g : h], at[up ? h : g]);
    }
  }
  if (!['hut', 'shed', 'temple'].includes(b.kind) && Math.hypot(b.cx, b.cz) < TRIMMED) trim(b, out, hole, Boolean(place));
}

/** Gives a flat-roofed house what stands out from its walls: a low wall round the roof, balconies and sunshades. */
function trim(b: Building, out: Buffer, hole?: Hole, hasSign = false): void {
  const r = rng(b.seed ^ 0x3d1);
  const c = SLAB.clone().lerp(TINT[Math.floor(rng(b.seed)() * TINT.length)], r() * 0.8);
  const [p, top, tall, deep, crown] = [b.pts, b.y + b.h, 0.45 + r() * 0.5, 0.26 + r() * 0.3, r() < 0.6];
  const nearBalcony = Math.hypot(b.cx, b.cz) < 850;
  type P = [number, number, number];
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
    if (L < 0.05) continue;
    const [ux, uz] = [(p[j] - p[i]) / L, (p[j + 1] - p[i + 1]) / L];
    const at = (d: number, off: number, y: number): P => [p[i] + ux * d - uz * off, y, p[i + 1] + uz * d + ux * off];
    const quad = (n: P, corners: P[], col = c): void => {
      const [a] = corners.map(([x, y, z]) => { out.rise.push(y - b.y, y > top ? top + tall - y : 3); return out.vert(x, y, z, ...n, 1.2 / 16 + ((x + z) % 1) / 90, 0.06, col); });
      out.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
    };
    const [face, behind, hi]: [P, P, number] = [[-uz, 0, ux], [uz, 0, -ux], top + tall];
    quad(face, [at(0, 0, top), at(L, 0, top), at(L, 0, hi), at(0, 0, hi)]);
    quad(behind, [at(L, -0.13, top), at(0, -0.13, top), at(0, -0.13, hi), at(L, -0.13, hi)]);
    quad([0, 1, 0], [at(0, 0, hi), at(L, 0, hi), at(L, -0.13, hi), at(0, -0.13, hi)]);
    const front = i / 2 === b.front;
    if (front && nearBalcony && L >= 2.2) {
      quad(face, [at(0, 0.06, hi - 0.04), at(L, 0.06, hi - 0.04), at(L, 0.06, hi + 0.04), at(0, 0.06, hi + 0.04)], COPING);
      quad([0, 1, 0], [at(0, 0.06, hi + 0.04), at(L, 0.06, hi + 0.04), at(L, -0.14, hi + 0.04), at(0, -0.14, hi + 0.04)], COPING);
    }
    if (L < 1.6 || (!front && b.levels < 2 && r() < 0.5)) continue;
    for (let s = 1; s <= b.levels; s++) {
      if (s === b.levels && !crown) continue;
      const y = s === b.levels ? top : b.y + s * 3.1;
      const hasBalcony = !hole && nearBalcony && front && s < b.levels && !(hasSign && s === 1) && L >= 3.2 && b.seed % 3 !== 0;
      const [d0, d1, outD] = hasBalcony ? [0.25, L - 0.25, 0.85] : [0, L, hasSign && front && s === 1 ? 0.12 : deep];
      const [lo, up] = [y - 0.06, y + 0.05];
      quad(face, [at(d0, outD, lo), at(d1, outD, lo), at(d1, outD, up), at(d0, outD, up)]);
      quad([0, 1, 0], [at(d0, outD, up), at(d1, outD, up), at(d1, 0, up), at(d0, 0, up)]);
      quad([0, -1, 0], [at(d0, 0, lo), at(d1, 0, lo), at(d1, outD, lo), at(d0, outD, lo)]);
      quad([-ux, 0, -uz], [at(d0, 0, lo), at(d0, outD, lo), at(d0, outD, up), at(d0, 0, up)]);
      quad([ux, 0, uz], [at(d1, outD, lo), at(d1, 0, lo), at(d1, 0, up), at(d1, outD, up)]);
      if (hasBalcony) {
        if ((b.seed >> 2) % 2 === 0) {
          for (const px of [d0 + 0.07, (d0 + d1) / 2, d1 - 0.07]) {
            quad(face, [at(px - 0.07, outD, up), at(px + 0.07, outD, up), at(px + 0.07, outD, up + 0.86), at(px - 0.07, outD, up + 0.86)], c);
          }
          for (const ry of [up + 0.42, up + 0.84]) {
            quad(face, [at(d0, outD, ry - 0.03), at(d1, outD, ry - 0.03), at(d1, outD, ry + 0.03), at(d0, outD, ry + 0.03)], IRON);
            quad(behind, [at(d1, outD - 0.04, ry - 0.03), at(d0, outD - 0.04, ry - 0.03), at(d0, outD - 0.04, ry + 0.03), at(d1, outD - 0.04, ry + 0.03)], IRON);
            quad([-ux, 0, -uz], [at(d0, 0, ry - 0.03), at(d0, outD, ry - 0.03), at(d0, outD, ry + 0.03), at(d0, 0, ry + 0.03)], IRON);
            quad([ux, 0, uz], [at(d1, outD, ry - 0.03), at(d1, 0, ry - 0.03), at(d1, 0, ry + 0.03), at(d1, outD, ry + 0.03)], IRON);
          }
        } else {
          const railCol = s % 2 ? c : IRON;
          quad(face, [at(d0, outD, up), at(d1, outD, up), at(d1, outD, up + 0.86), at(d0, outD, up + 0.86)], railCol);
          quad(behind, [at(d1, outD - 0.06, up), at(d0, outD - 0.06, up), at(d0, outD - 0.06, up + 0.86), at(d1, outD - 0.06, up + 0.86)], railCol);
          quad([-ux, 0, -uz], [at(d0, 0, up), at(d0, outD, up), at(d0, outD, up + 0.86), at(d0, 0, up + 0.86)], railCol);
          quad([ux, 0, uz], [at(d1, outD, up), at(d1, 0, up), at(d1, 0, up + 0.86), at(d1, outD, up + 0.86)], railCol);
        }
      }
    }
  }
}
const TRIMMED = 1500;

/** All generic buildings, merged by district but able to give up one building at a time. */
export class Homes {
  readonly spires = new Map<number, THREE.Object3D>();
  private first: Int32Array;
  private count: Int32Array;
  private mesh: THREE.Mesh[] = [];
  private kept = new Map<number, number[]>();
  constructor(private w: World, scene: THREE.Scene, readonly walls: THREE.MeshStandardMaterial) {
    const parts = new Map<string, Buffer>();
    this.first = new Int32Array(w.buildings.length);
    this.count = new Int32Array(w.buildings.length);
    const owner = w.buildings.map((b) => {
      const out = chunk(parts, b.cx, b.cz, 250);
      this.first[b.index] = out.i.length;
      raise(b, out, undefined, b.place >= 0 ? w.raw.places[b.place] : undefined);
      this.count[b.index] = out.i.length - this.first[b.index];
      if (b.kind === 'temple') {
        const s = shikhara(b.cx, b.y + b.h, b.cz);
        this.spires.set(b.index, s);
        scene.add(s);
      }
      return out;
    });
    const made = new Map<Buffer, THREE.Mesh>();
    parts.forEach((b) => { const m = b.mesh(walls); made.set(b, m); scene.add(m); });
    this.mesh = owner.map((o) => made.get(o) as THREE.Mesh);
  }
  /** Takes one building out of its district mesh, or puts it back. */
  hide(index: number, on: boolean): void {
    if (this.kept.has(index) === on) return;
    const [a, n, ix] = [this.first[index], this.count[index], this.mesh[index].geometry.index as THREE.BufferAttribute];
    if (on) this.kept.set(index, Array.from(ix.array.slice(a, a + n)));
    ix.array.set(on ? new Array<number>(n).fill(0) : (this.kept.get(index) as number[]), a);
    if (!on) this.kept.delete(index);
    ix.addUpdateRange(a, n);
    ix.needsUpdate = true;
  }
  /** A copy of one building on its own, with a way in. */
  shell(index: number, hole?: Hole): THREE.Mesh {
    const out = new Buffer();
    const b = this.w.buildings[index];
    raise(b, out, hole, b.place >= 0 ? this.w.raw.places[b.place] : undefined);
    return out.mesh(this.walls);
  }
}

/** Real road bridges: a slab between the banks with parapets and piers, which wheels and feet can use. */
function bridges(w: World, scene: THREE.Scene): void {
  const k = new Kit();
  const spans = w.raw.roads.filter((r) => r.bridge && !w.raw.crossings.some((c) => c.road === r.id)).map((r) => {
    let run = 0;
    const [ya, yb] = [w.ground(r.pts[0], r.pts[1]), w.ground(r.pts[r.pts.length - 2], r.pts[r.pts.length - 1])];
    const ys: number[] = [];
    for (let i = 0; i < r.pts.length; i += 2) {
      if (i) run += Math.hypot(r.pts[i] - r.pts[i - 2], r.pts[i + 1] - r.pts[i - 1]);
      ys.push(Math.max(w.ground(r.pts[i], r.pts[i + 1]), ya + (yb - ya) * Math.min(1, run / r.len)));
    }
    return { w: r.w, pts: r.pts, ys };
  });
  for (const s of [...spans, ...w.raw.decks])
    for (let i = 0; i + 3 < s.pts.length; i += 2) {
      const [ax, az, bx, bz] = s.pts.slice(i, i + 4);
      const L = Math.hypot(bx - ax, bz - az) || 1;
      const [ux, uz, ya, yb, half] = [(bx - ax) / L, (bz - az) / L, s.ys[i / 2], s.ys[i / 2 + 1], s.w / 2 + 0.5];
      w.raise({ pts: [ax - uz * half, az + ux * half, bx - uz * half, bz + ux * half, bx + uz * half, bz - ux * half, ax + uz * half, az - ux * half], road: true, y: (x, z) => ya + (yb - ya) * Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / L)) });
      w.block([-1, 1].map((e) => ({ x0: ax - uz * half * e, z0: az + ux * half * e, x1: bx - uz * half * e, z1: bz + ux * half * e, r: 0.15 })));
      const [turn, tilt] = [-Math.atan2(ux, -uz), Math.atan2(yb - ya, L)];
      const at: [number, number, number] = [(ax + bx) / 2, (ya + yb) / 2, (az + bz) / 2];
      k.box(s.w + 1.2, 0.6, L + 0.4, '#9b958a', 0, -0.32, 0, [tilt, turn, 0], at);
      for (const e of [-1, 1]) {
        k.box(0.22, 0.16, L, '#cfc9bb', half * e, 0.92, 0, [tilt, turn, 0], at).box(0.16, 0.12, L, '#bdb6a6', half * e, 0.5, 0, [tilt, turn, 0], at);
        for (let q = -L / 2 + 0.6; q < L / 2; q += 2.4) k.box(0.24, 1, 0.24, '#d8d2c4', half * e, 0.45, q, [tilt, turn, 0], at);
      }
      for (let q = 10; q < L - 4; q += 20) {
        const [px, pz, py] = [ax + ux * q, az + uz * q, ya + ((yb - ya) * q) / L - 0.6];
        const deep = py - w.ground(px, pz) + 1;
        if (deep > 1.6) k.box(s.w * 0.8, deep, 1.1, '#a8a195', 0, 0, 0, [0, turn, 0], [px, py - deep / 2, pz]).box(s.w + 0.6, 0.6, 1.6, '#938c80', 0, 0, 0, [0, turn, 0], [px, py - 0.2, pz]);
      }
    }
  if (k.size) scene.add(k.mesh());
}

function shikhara(x: number, y: number, z: number): THREE.Mesh {
  const k = new Kit();
  for (let i = 0; i < 6; i++) k.cyl(1.7 - i * 0.26, 1.9 - i * 0.26, 0.9, i % 2 ? '#e9e2d3' : '#dd8a3c', 0, 0.45 + i * 0.9, 0, 8);
  k.ball(0.45, '#d9a92f', 0, 5.9, 0).box(0.05, 2, 0.05, '#6b4a2c', 0, 7, 0).box(0.02, 0.5, 0.9, '#e8651f', 0, 7.6, 0.45);
  const m = k.mesh();
  m.position.set(x, y, z);
  return m;
}

export interface Streamed { x: number; z: number; far: number; o: THREE.Object3D }

function tanks(w: World, scene: THREE.Scene, out: Streamed[]): void {
  const dish = (k: Kit, x: number, z: number): Kit => k.cyl(0.03, 0.035, 0.75, '#727980', x, 0.37, z, 6).cyl(0.32, 0.06, 0.14, '#e6eaee', x, 0.78, z, 10).box(0.04, 0.25, 0.04, '#50565c', x + 0.12, 0.88, z);
  const darkTank = new Kit().cyl(0.55, 0.6, 1.1, '#23262a', 0, 1, 0, 12).cyl(0.25, 0.5, 0.2, '#23262a', 0, 1.65, 0, 12).box(1.3, 0.4, 1.3, '#a9a197', 0, 0.2, 0);
  const blueTank = new Kit().cyl(0.58, 0.62, 1.15, '#1f64b0', 0, 0.98, 0, 12).cyl(0.26, 0.54, 0.18, '#1b5699', 0, 1.63, 0, 12).box(1.35, 0.38, 1.35, '#a89f95', 0, 0.19, 0);
  const cols = new Kit();
  for (const [cx, cz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
    cols.box(0.26, 1.35, 0.26, '#b7b0a5', cx, 0.67, cz).box(0.03, 0.42, 0.03, '#724d3b', cx - 0.06, 1.55, cz - 0.06).box(0.03, 0.42, 0.03, '#724d3b', cx + 0.06, 1.55, cz + 0.06);
  }
  const shapes = [
    dish(darkTank, 1.35, -0.7).geometry(),
    new Kit().box(2.2, 2.3, 2.6, '#d8cdb9', 0, 1.15, 0).box(2.6, 0.12, 3, '#a9a197', 0, 2.36, 0).box(0.8, 1.8, 0.05, '#4c6b62', 0, 0.9, -1.32).geometry(),
    dish(blueTank, -1.25, 0.85).geometry(),
    cols.geometry(),
  ];
  const cells = new Map<string, number[]>();
  w.buildings.forEach((b, i) => {
    if (b.kind === 'hut' || b.kind === 'shed' || b.kind === 'temple' || b.seed % 4 === 3 || w.buildingAt(b.cx, b.cz) !== b) return;
    const v = b.levels > 1 && b.seed % 3 === 1 ? 1 : b.seed % 5 === 0 ? 3 : b.seed % 2 ? 2 : 0;
    const k = `${Math.floor(b.cx / 250)},${Math.floor(b.cz / 250)},${v}`;
    const list = cells.get(k);
    if (list) list.push(i);
    else cells.set(k, [i]);
  });
  const m = new THREE.Matrix4();
  cells.forEach((ids, k) => {
    const [cx, cz, s] = k.split(',').map(Number);
    const mesh = new THREE.InstancedMesh(shapes[s], paint, ids.length);
    ids.forEach((i, n) => { const b = w.buildings[i]; mesh.setMatrixAt(n, m.makeRotationY(b.seed % 6).setPosition(b.cx, b.y + b.h, b.cz)); });
    mesh.castShadow = true;
    mesh.visible = false;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    out.push({ x: (cx + 0.5) * 250, z: (cz + 0.5) * 250, far: 650, o: mesh });
  });
}

export function board(hi: string, en: string, seed: number, w = 4.4, h = 1.15): THREE.Mesh {
  const [c, g] = canvas(512, Math.round((512 * h) / w));
  const [bg, fg] = [['#f4e7c4', '#8c1d18'], ['#c22f27', '#fff4d6'], ['#17488c', '#ffffff'], ['#f2c230', '#1a1a1a'], ['#1f6b3f', '#fdf6dc'], ['#ffffff', '#12407a'], ['#2a2320', '#f3b63f']][seed % 7];
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg;
  g.lineWidth = 6;
  g.strokeRect(6, 6, c.width - 12, c.height - 12);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const text = (t: string, y: number, size: number): void => { g.font = `700 ${size}px ${FONT}`; g.fillText(t, 256, y, 480); };
  if (hi && hi !== en) { text(hi, c.height * 0.36, c.height * 0.42); text(en, c.height * 0.77, c.height * 0.24); }
  else text(hi || en, c.height * 0.52, c.height * 0.4);
  const face = new THREE.MeshLambertMaterial({ map: texture(c, false), clippingPlanes: CLIP });
  face.userData.own = true;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), [paintDark, paintDark, paintDark, paintDark, paintDark, face]);
  m.castShadow = true;
  return m;
}
const paintDark = new THREE.MeshLambertMaterial({ color: '#3a332b', clippingPlanes: CLIP });

/** Keeps real storefronts & signboards only for the named buildings near the player. */
class Signs {
  private live = new Map<number, THREE.Group>();
  /** Places whose model carries its own name. */
  readonly skip = new Set<number>();
  private root = new THREE.Group();
  private glassGlow: { value: THREE.MeshLambertMaterial[] } = { value: [] };
  constructor(private w: World, scene: THREE.Scene, private wallsMat: THREE.MeshStandardMaterial) {
    scene.add(this.root);
  }
  update(x: number, z: number): void {
    const near = this.w.raw.places.filter((p) => p.building >= 0 && !this.skip.has(p.id) && Math.hypot(p.dx - x, p.dz - z) < 150).slice(0, 48);
    const keep = new Set(near.map((p) => p.id));
    this.live.forEach((m, id) => {
      if (keep.has(id)) return;
      scrap(m);
      this.live.delete(id);
    });
    for (const p of near) if (!this.live.has(p.id)) this.live.set(p.id, this.put(p));
    const dusk = Math.min(1, this.wallsMat.emissiveIntensity / 1.1);
    for (const m of this.glassGlow.value) m.emissiveIntensity = 0.06 + dusk * 0.48;
  }
  private put(p: Place): THREE.Group {
    const g = buildStorefront(p, this.w.buildings[p.building], this.glassGlow);
    this.root.add(g);
    return g;
  }
}

/** Frees everything a model owns. Shared materials stay. */
export function scrap(o: THREE.Object3D): void {
  o.removeFromParent();
  o.traverse((n) => {
    if (!(n instanceof THREE.Mesh || n instanceof THREE.Points)) return;
    if (!n.geometry.userData.shared) n.geometry.dispose();
    for (const m of [n.material].flat() as THREE.MeshLambertMaterial[]) if (m.userData.own) { m.map?.dispose(); m.dispose(); }
  });
}

/** How low the porches and canopies of hand-made models hang, per half metre, so that the camera can stay below them. */
class Roofs {
  private low = new Map<number, number>();
  constructor(private w: World) {}
  private key(x: number, z: number): number {
    return (Math.floor(x * 2) + 32768) * 65536 + Math.floor(z * 2) + 32768;
  }
  over(x: number, z: number): number {
    return this.low.get(this.key(x, z)) ?? Infinity;
  }
  /** Takes in every fairly flat face 2.2 to 7 m above the ground that sticks out of a building's outline. */
  add(o: THREE.Object3D): void {
    const { w } = this;
    const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    o.updateWorldMatrix(true, true);
    o.traverse((m) => {
      if (!(m instanceof THREE.Mesh) || m instanceof THREE.InstancedMesh) return;
      const { index, attributes } = m.geometry as THREE.BufferGeometry;
      const p = attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < (index ?? p).count; i += 3) {
        [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, index ? index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld));
        const [ux, uz, vx, vz, uy, vy] = [b.x - a.x, b.z - a.z, c.x - a.x, c.z - a.z, b.y - a.y, c.y - a.y];
        const area = ux * vz - uz * vx;
        if (Math.abs(area) < 0.1 || Math.hypot(uy * vz - vy * uz, vy * ux - uy * vx) > Math.abs(area)) continue;
        for (let x = (Math.floor(Math.min(a.x, b.x, c.x) * 2) + 0.5) / 2; x < Math.max(a.x, b.x, c.x); x += 0.5) for (let z = (Math.floor(Math.min(a.z, b.z, c.z) * 2) + 0.5) / 2; z < Math.max(a.z, b.z, c.z); z += 0.5) {
          const [s, t] = [((x - a.x) * vz - (z - a.z) * vx) / area, ((z - a.z) * ux - (x - a.x) * uz) / area];
          if (s < 0 || t < 0 || s + t > 1) continue;
          const y = a.y + uy * s + vy * t;
          const up = y - w.ground(x, z);
          if (up > 2.2 && up < 7 && y < this.over(x, z) && !w.buildingAt(x, z)) this.low.set(this.key(x, z), y);
        }
      }
    });
  }
}

export interface City {
  trees: Trees;
  homes: Homes; walls: THREE.MeshStandardMaterial; signs: Signs; streamed: Streamed[]; paving: Paving;
  roofs: Roofs;
  /** Plain ballast and rails, for the railway to replace. */
  rails: THREE.Group;
  /** Where the tower at Kargil Chowk stands. */
  tower: { x: number; y: number; z: number };
  /** Hand-made models standing in for a generic building, by building index. */
  custom: Map<number, THREE.Object3D>;
  /** Swaps a generic building for a model in world coordinates, drawn within `far` metres. */
  replace(index: number, model: THREE.Object3D, far?: number): void;
}

export async function buildCity(w: World, scene: THREE.Scene, step: (f: number) => Promise<void>): Promise<City> {
  const streamed: Streamed[] = [];
  bridges(w, scene);
  const [look] = await Promise.all([surfaces(w), loadVehicles(), loadPeople(), loadProps(), loadPoles(), loadIndoors(), loadSites(), loadStock(), loadMasonry()]);
  await terrain(w, scene, look.earth);
  await step(0.3);
  const rails = new THREE.Group();
  const paving = streets(w, scene, rails, look);
  buildStreetDetails(w, scene, paving, streamed);
  await step(0.45);
  const { walls } = look;
  const homes = new Homes(w, scene, walls);
  await step(0.8);
  const trees = await Trees.grow(w, scene, streamed);
  tanks(w, scene, streamed);
  let spot = [9, 9];
  search: for (let r = 6; r < 26; r += 1.5)
    for (let a = 0; a < 6.28; a += 0.3) {
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const n = w.nearest(x, z);
      if ((!n || n.dist > n.road.w / 2 + 2.7) && !w.push(x, z, 2.8).hit) { spot = [x, z]; break search; }
    }
  await step(1);
  const custom = new Map<number, THREE.Object3D>();
  const models = new THREE.Group();
  const roofs = new Roofs(w);
  scene.add(models);
  const city: City = {
    homes, walls, trees, signs: new Signs(w, scene, walls), streamed, paving, roofs, rails, tower: { x: spot[0], y: w.ground(spot[0], spot[1]), z: spot[1] }, custom,
    replace(index, model, far = 1400) {
      const b = w.buildings[index];
      homes.hide(index, true);
      const spire = homes.spires.get(index);
      if (spire) scrap(spire);
      homes.spires.delete(index);
      custom.set(index, model);
      const holder = new THREE.Group().add(model);
      models.add(holder);
      roofs.add(holder);
      streamed.push({ x: b.cx, z: b.cz, far, o: holder });
    },
  };
  return city;
}
