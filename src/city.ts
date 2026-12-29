import * as THREE from 'three';
import { rng, type Building, type Place, type Road, type World } from './world';
import { CLIP, Kit, paint } from './models';

export const FONT = '"Kohinoor Devanagari","Nirmala UI","Noto Sans Devanagari",sans-serif';
const PLASTER = ['#e8d9b8', '#e9c9b4', '#cfe0cf', '#bfd6df', '#efe3c2', '#e6b9a6', '#d8d2c4', '#f0e9dc', '#c9b6a2', '#e4c77f', '#b9cdb0', '#d9a78c'];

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

/** 16 bays by 8 storeys: rows 0-3 homes, 4-6 shop fronts, 7 plain wall and brick. */
function facades(): [THREE.Texture, THREE.Texture] {
  const S = 128;
  const [c, g] = canvas(S * 16, S * 8);
  const [e, l] = canvas(S * 16, S * 8);
  l.fillStyle = '#000';
  l.fillRect(0, 0, e.width, e.height);
  const r = rng(814133);
  const one = <T,>(a: T[]): T => a[Math.floor(r() * a.length)];
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 16; col++) {
      const [x, y] = [col * S, row * S];
      g.fillStyle = '#f4f1ea';
      g.fillRect(x, y, S, S);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(60,50,40,${r() * 0.07})`;
        g.fillRect(x + r() * S, y + r() * S * 0.5, 2 + r() * 12, 10 + r() * 60);
      }
      const frame = one(['#5b4632', '#2f5d50', '#3e5f80', '#7a3b2c', '#e9e5da']);
      const win = (wx: number, wy: number, w: number, h: number): void => {
        g.fillStyle = frame;
        g.fillRect(x + wx - 5, y + wy - 5, w + 10, h + 10);
        g.fillStyle = one(['#26323a', '#1d2529', '#3b4a52']);
        g.fillRect(x + wx, y + wy, w, h);
        g.strokeStyle = 'rgba(225,220,205,.75)';
        g.lineWidth = 2;
        for (let k = 1; k < 6; k++) {
          g.beginPath();
          if (col % 3) { g.moveTo(x + wx + (w * k) / 6, y + wy); g.lineTo(x + wx + (w * k) / 6, y + wy + h); }
          else { g.moveTo(x + wx, y + wy + (h * k) / 6); g.lineTo(x + wx + w, y + wy + (h * k) / 6); }
          g.stroke();
        }
        g.fillStyle = 'rgba(90,80,70,.9)';
        g.fillRect(x + wx - 12, y + wy - 14, w + 24, 7);
        if (r() < 0.45) { l.fillStyle = one(['#ffcf87', '#ffe0ad', '#cfe3ff']); l.fillRect(x + wx, y + wy, w, h); }
      };
      if (row < 4) {
        const kind = r();
        if (kind < 0.36) win(38, 38, 52, 52);
        else if (kind < 0.52) win(20, 36, 88, 50);
        else if (kind < 0.64) { win(16, 40, 32, 46); win(80, 40, 32, 46); }
        else if (kind < 0.78) { g.fillStyle = frame; g.fillRect(x + 40, y + 32, 48, 96); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 46, y + 40, 16, 80); g.fillRect(x + 66, y + 40, 16, 80); }
        else if (kind < 0.88) { win(42, 30, 44, 62); g.strokeStyle = '#6d6a62'; g.lineWidth = 3; for (let k = 0; k <= 10; k++) { g.beginPath(); g.moveTo(x + 8 + k * 11, y + 84); g.lineTo(x + 8 + k * 11, y + 124); g.stroke(); } g.fillStyle = '#8d877a'; g.fillRect(x + 4, y + 80, 120, 6); }
      } else if (row < 7) {
        const shut = one(['#3d6e8f', '#5d7a55', '#8a4a35', '#6b7075', '#b08a3c', '#457a78']);
        g.fillStyle = '#4a4036';
        g.fillRect(x + 8, y + 30, 112, 98);
        if (r() < 0.55) { g.fillStyle = shut; g.fillRect(x + 12, y + 34, 104, 90); g.fillStyle = 'rgba(0,0,0,.22)'; for (let k = 0; k < 15; k++) g.fillRect(x + 12, y + 36 + k * 6, 104, 2); }
        else { g.fillStyle = '#1c1712'; g.fillRect(x + 12, y + 34, 104, 90); for (let k = 0; k < 40; k++) { g.fillStyle = one(['#c9542f', '#e0b03a', '#4a8a5c', '#d8d2c0', '#3d6e9f', '#b23a5a']); g.fillRect(x + 14 + (k % 10) * 10, y + 42 + Math.floor(k / 10) * 20, 8, 12); } l.fillStyle = '#ffdf9e'; l.fillRect(x + 12, y + 34, 104, 90); }
        g.fillStyle = one(['#c43d2f', '#1f5fa8', '#e2a52c', '#2d7f4e', '#f0ead8']);
        g.fillRect(x + 4, y + 4, 120, 24);
      } else if (col > 8) {
        g.fillStyle = '#b4674a';
        g.fillRect(x, y, S, S);
        g.strokeStyle = 'rgba(225,205,185,.6)';
        g.lineWidth = 2;
        for (let k = 0; k < 13; k++) { g.beginPath(); g.moveTo(x, y + k * 10); g.lineTo(x + S, y + k * 10); g.stroke(); for (let q = 0; q < 7; q++) { g.beginPath(); g.moveTo(x + q * 20 + (k % 2) * 10, y + k * 10); g.lineTo(x + q * 20 + (k % 2) * 10, y + k * 10 + 10); g.stroke(); } }
      }
      if (row < 7) { g.fillStyle = 'rgba(40,34,28,.2)'; g.fillRect(x, y + S - 5, S, 5); }
    }
  return [texture(c), texture(e)];
}

function grain(base: string, dots: string[], n: number, extra?: (g: CanvasRenderingContext2D) => void): THREE.Texture {
  const [c, g] = canvas(256, 256);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const r = rng(n);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.globalAlpha = 0.1 + r() * 0.3; g.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 4); }
  g.globalAlpha = 1;
  extra?.(g);
  return texture(c);
}

/** Raw triangles with colour and texture coordinates, merged into one mesh. */
export class Buffer {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; i: number[] = [];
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

async function terrain(w: World, scene: THREE.Scene): Promise<void> {
  const { x0, z0, step, nx, nz } = w.raw.grid;
  const img = new Image();
  img.src = './world/ground.png';
  await img.decode();
  const [, g] = canvas(nx, nz);
  g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, nx, nz).data;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain('#ffffff', ['#cbbfa6', '#b3aa8c', '#ffffff', '#d8c8a8'], 5200) });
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

/** Land past the edge of the mapped square, so the horizon does not end in a cliff. It carries on at the border's own height. */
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
        out.vert(ax, d > 400 ? y * 0.5 + 44 : y, az, 0, 1, 0, ax / 7, az / 7, col);
        if (i && n) { const v = out.p.length / 3 - 1; const [a, b, c, e] = [v - far.length - 1, v - far.length, v - 1, v]; out.i.push(...(oz < 0 || ox > 0 ? [a, c, b, b, c, e] : [a, b, c, b, e, c])); }
      });
    });
  };
  strip(cut.map((x) => [x, Z]), 0, 1);
  strip(cut.map((x) => [x, z0]), 0, -1);
  strip(cutZ.map((z) => [x0, z]), -1, 0);
  strip(cutZ.map((z) => [X, z]), 1, 0);
  return out.mesh(mat, false);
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
  const put = (px: number, pz: number): number => b.vert(px, Math.max(...[[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].map(([i, j]) => w.road(px + i, pz + j))) + 0.16, pz, 0, 1, 0, px / 9, pz / 9, new THREE.Color(1, 1, 1));
  const mid = put(x, z);
  const [N, rings] = [turns.length, Math.ceil(far / 2.4)];
  for (let k = 1; k <= rings; k++) turns.forEach((t, i) => {
    const r = (size[i] * k) / rings;
    const [v, u] = [put(x + Math.cos(t) * r, z + Math.sin(t) * r), mid + 1 + (k - 1) * N + ((i + 1) % N)];
    if (k === 1) b.i.push(mid, u, v);
    else b.i.push(v - N, u, v, v - N, u - N, u);
  });
}

function streets(w: World, scene: THREE.Scene, rails: THREE.Group): Paving {
  const paving = new Paving();
  const dash = (g: CanvasRenderingContext2D): void => { g.fillStyle = 'rgba(238,230,205,.85)'; g.fillRect(125, 0, 6, 120); g.fillStyle = 'rgba(176,150,112,.55)'; g.fillRect(0, 0, 14, 256); g.fillRect(242, 0, 14, 256); };
  const big = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: grain('#6d6a66', ['#4a4845', '#8d8982', '#5b5956'], 5000, dash) });
  const lane = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: grain('#b3a892', ['#8d8370', '#cfc5b0', '#9c8f78'], 5000, (g) => { g.fillStyle = 'rgba(70,60,48,.5)'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 0, 8, 256); g.fillRect(248, 0, 8, 256); }) });
  const [A, B] = [new Map<string, Buffer>(), new Map<string, Buffer>()];
  const white = new THREE.Color(1, 1, 1);
  const dirt = new THREE.Color('#d9b98d');
  const width = new Map<number, number>();
  const meets = new Map<number, Arm[]>();
  const isMain = (r: Road): boolean => ['trunk', 'secondary', 'tertiary'].includes(r.cls);
  for (const r of w.raw.roads)
    for (const [n, pts] of [[r.a, r.pts], [r.b, back(r.pts)]] as [number, number[]][])
      if (isMain(r)) meets.set(n, [...(meets.get(n) ?? []), { pts, half: r.w / 2 }]);
      else width.set(n, Math.max(width.get(n) ?? 0, r.w / 2));
  const open = new Map([...meets].filter(([, arms]) => arms.length > 2).map(([n, arms]) => [n, reach(arms)]));
  const [bare, C] = [new THREE.MeshLambertMaterial({ vertexColors: true, map: grain('#6d6a66', ['#4a4845', '#8d8982', '#5b5956'], 5000) }), new Map<string, Buffer>()];
  open.forEach((far, n) => junction(w, chunk(C, w.raw.nodes[n].x, w.raw.nodes[n].z, 500), w.raw.nodes[n], meets.get(n) as Arm[], far));
  C.forEach((b) => scene.add(paving.add(b.mesh(bare, false))));
  for (const r of w.raw.roads) {
    const main = isMain(r);
    const pts = main ? cut(r.pts, Math.max(0, (open.get(r.a) ?? 0) - 0.5), Math.max(0, (open.get(r.b) ?? 0) - 0.5)) : r.pts;
    if (pts.length) ribbon(w, chunk(main ? A : B, r.pts[0], r.pts[1], 500), pts, r.w / 2, main ? 0.13 : 0.1, ['track', 'path'].includes(r.cls) ? dirt : white);
  }
  width.forEach((rad, n) => {
    const { x, z } = w.raw.nodes[n];
    const b = chunk(B, x, z, 500);
    const mid = b.vert(x, w.ground(x, z) + 0.1, z, 0, 1, 0, 0.5, 0.5, white);
    for (let i = 0; i <= 10; i++) {
      const [c, s] = [Math.cos((i / 10) * Math.PI * 2), Math.sin((i / 10) * Math.PI * 2)];
      b.vert(x + c * rad, w.ground(x + c * rad, z + s * rad) + 0.1, z + s * rad, 0, 1, 0, 0.5 + c * 0.4, 0.5 + s * 0.4, white);
      if (i) b.i.push(mid, mid + i + 1, mid + i);
    }
  });
  A.forEach((b) => scene.add(paving.add(b.mesh(big, false))));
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
  const pond = new THREE.MeshPhongMaterial({ color: '#4f6a5c', specular: '#c9d6d2', shininess: 90, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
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

/** Draws one building; the same seed always gives the same walls, with or without the opening. */
function raise(b: Building, out: Buffer, hole?: Hole): void {
  const r = rng(b.seed);
  const shop = ['shop', 'market', 'bank', 'hotel', 'fuel'].includes(b.kind);
  const wall = b.kind === 'hut' ? MUD : b.kind === 'shed' ? TIN : b.kind === 'school' ? TINT[4] : b.kind === 'temple' ? TINT[7] : TINT[Math.floor(r() * TINT.length)];
  const bare = r() < 0.4;
  const p = b.pts;
  const top = b.y + b.h;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length;
    const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
    if (L < 0.05) continue;
    const [nx, nz] = [-(p[j + 1] - p[i + 1]) / L, (p[j] - p[i]) / L];
    const front = i / 2 === b.front;
    for (let s = 0; s < b.levels; s++) {
      const plain = b.kind === 'shed' || L < 1.6 || (!front && r() < 0.45);
      const row = plain ? 7 : s === 0 && shop && (front || r() < 0.2) ? 4 + Math.floor(r() * 3) : Math.floor(r() * 4);
      const u0 = plain ? (bare && b.kind !== 'hut' && b.kind !== 'shed' ? 9.2 : 1.2) / 16 : Math.floor(r() * 16) / 16;
      const [y0, y1] = [s ? b.y + s * 3.1 : b.y - 0.8, s === b.levels - 1 ? top : b.y + (s + 1) * 3.1];
      const quad = (from: number, to: number, lo: number, hi: number, rw: number, ua: number, ub: number, c: THREE.Color): void => {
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
        for (const [from, to, lo, hi] of [[0, hole.a, y0, y1], [hole.b, L, y0, y1], [hole.a, hole.b, hole.top, y1]]) if (to - from > 0.02 && hi > lo) quad(from, to, lo, hi, 7, 1.2 / 16, (1.2 + Math.min(6, (to - from) / 3)) / 16, wall);
        continue;
      }
      quad(0, L, y0, y1, row, u0, u0 + (plain ? Math.min(6, L / 3) : Math.max(1, Math.round(L / 3))) / 16, plain && u0 > 0.5 ? BRICK : wall);
    }
  }
  const ring: THREE.Vector2[] = [];
  for (let i = 0; i < p.length; i += 2) ring.push(new THREE.Vector2(p[i], p[i + 1]));
  const roof = b.kind === 'hut' ? TILE : b.kind === 'shed' ? TIN : SLAB;
  const at = ring.map((v) => out.vert(v.x, top, v.y, 0, 1, 0, 0.05, 0.06, roof));
  for (const [f, g, h] of THREE.ShapeUtils.triangulateShape(ring, [])) {
    const up = (ring[g].y - ring[f].y) * (ring[h].x - ring[f].x) - (ring[g].x - ring[f].x) * (ring[h].y - ring[f].y) > 0;
    out.i.push(at[f], at[up ? g : h], at[up ? h : g]);
  }
}

/** All generic buildings, merged by district but able to give up one building at a time. */
export class Homes {
  readonly spires = new Map<number, THREE.Object3D>();
  private first: Int32Array;
  private count: Int32Array;
  private mesh: THREE.Mesh[] = [];
  private kept = new Map<number, number[]>();
  constructor(private w: World, scene: THREE.Scene, readonly walls: THREE.MeshLambertMaterial) {
    const parts = new Map<string, Buffer>();
    this.first = new Int32Array(w.buildings.length);
    this.count = new Int32Array(w.buildings.length);
    const owner = w.buildings.map((b) => {
      const out = chunk(parts, b.cx, b.cz, 250);
      this.first[b.index] = out.i.length;
      raise(b, out);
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
    raise(this.w.buildings[index], out, hole);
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

function trees(w: World, scene: THREE.Scene, out: Streamed[]): void {
  const leafy = (greens: string[], tall: boolean): THREE.BufferGeometry => {
    const k = new Kit().cyl(0.035, 0.06, 0.5, '#6d5138', 0, 0.25, 0, 5);
    (tall ? [[0, 0.62, 0, 0.17], [0.03, 0.82, 0.02, 0.14], [-0.04, 0.45, 0, 0.13]] : [[0, 0.68, 0, 0.3], [0.2, 0.55, 0.08, 0.22], [-0.18, 0.58, -0.1, 0.23], [0.02, 0.52, 0.2, 0.2]]).forEach(([x, y, z, r], i) => k.ball(r, greens[i % greens.length], x, y, z));
    return k.geometry();
  };
  const palm = new Kit().cyl(0.02, 0.032, 0.86, '#7b6247', 0, 0.43, 0, 5);
  for (let i = 0; i < 11; i++) palm.box(0.035, 0.012, 0.32, i % 2 ? '#5f7a3a' : '#75893f', 0, 0, -0.16, [i % 3 ? -0.35 : 0.3, (i / 11) * Math.PI * 2, 0], [0, 0.87, 0]);
  const shapes = [leafy(['#4d6b35', '#5d7a3c', '#43602f'], false), leafy(['#6a7f45', '#597040'], true), palm.geometry()];
  const cells = new Map<string, number[]>();
  for (let i = 0; i < w.trees.length; i += 4) {
    const k = `${Math.floor(w.trees[i] / 250)},${Math.floor(w.trees[i + 1] / 250)},${[0, 0, 0, 2, 2, 1, 1, 1][w.trees[i + 3]]}`;
    const list = cells.get(k);
    if (list) list.push(i);
    else cells.set(k, [i]);
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  cells.forEach((ids, k) => {
    const [cx, cz, s] = k.split(',').map(Number);
    const mesh = new THREE.InstancedMesh(shapes[s], paint, ids.length);
    ids.forEach((i, n) => {
      const h = w.trees[i + 2];
      m.compose(new THREE.Vector3(w.trees[i], w.ground(w.trees[i], w.trees[i + 1]) - 0.1, w.trees[i + 1]), q.setFromAxisAngle(up, w.trees[i] * 1.7), new THREE.Vector3(h, h, h));
      mesh.setMatrixAt(n, m);
    });
    mesh.castShadow = true;
    mesh.visible = false;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    out.push({ x: (cx + 0.5) * 250, z: (cz + 0.5) * 250, far: 950, o: mesh });
  });
}

function tanks(w: World, scene: THREE.Scene, out: Streamed[]): void {
  const shapes = [new Kit().cyl(0.55, 0.6, 1.1, '#23262a', 0, 1, 0, 12).cyl(0.25, 0.5, 0.2, '#23262a', 0, 1.65, 0, 12).box(1.3, 0.4, 1.3, '#a9a197', 0, 0.2, 0).geometry(), new Kit().box(2.2, 2.3, 2.6, '#d8cdb9', 0, 1.15, 0).box(2.6, 0.12, 3, '#a9a197', 0, 2.36, 0).box(0.8, 1.8, 0.05, '#4c6b62', 0, 0.9, -1.32).geometry()];
  const cells = new Map<string, number[]>();
  w.buildings.forEach((b, i) => {
    if (b.kind === 'hut' || b.kind === 'shed' || b.seed % 5 > 2 || w.buildingAt(b.cx, b.cz) !== b) return;
    const k = `${Math.floor(b.cx / 250)},${Math.floor(b.cz / 250)},${b.levels > 1 && b.seed % 2 ? 1 : 0}`;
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
    out.push({ x: (cx + 0.5) * 250, z: (cz + 0.5) * 250, far: 620, o: mesh });
  });
}

/** The tricolour tower at Kargil Chowk, modelled from photographs of the real one. */
function tower(): THREE.Mesh {
  const k = new Kit();
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    k.cyl(0.24, 0.24, 1, '#1f5b43', x, 0.5, z, 10).cyl(0.24, 0.24, 1, '#f3efe6', x, 1.5, z, 10).cyl(0.24, 0.24, 0.9, '#d9622f', x, 2.45, z, 10);
    k.box(0.5, 2.6, 0.5, '#1f5b43', x, 4.3, z).box(0.42, 0.9, 0.42, '#f3efe6', x * 0.92, 6.35, z * 0.92).box(0.36, 1.7, 0.36, '#cf5a34', x * 0.86, 9.1, z * 0.86);
  }
  k.cyl(1.9, 1.9, 0.3, '#2b2f4a', 0, 3, 0, 24).cyl(2.15, 2.15, 0.3, '#1f5b43', 0, 5.75, 0, 24).box(2.5, 0.5, 2.5, '#1f5b43', 0, 5.4, 0);
  k.box(2.3, 1.2, 2.3, '#f3efe6', 0, 7.3, 0).cyl(2.15, 2.15, 0.25, '#f3efe6', 0, 8.1, 0, 24).cyl(1.55, 1.55, 0.6, '#cf5a34', 0, 10.1, 0, 24).cyl(1.75, 1.75, 0.2, '#cf5a34', 0, 10.45, 0, 24);
  for (const [x, z, ry] of [[0, -1.17, 0], [0, 1.17, 0], [1.17, 0, 1.57], [-1.17, 0, 1.57]]) k.box(0.5, 0.45, 0.06, '#3a3f45', 0, 0, 0, [0, ry, 0], [x, 7.35, z]);
  return k.mesh();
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

/** Keeps signboards only for the named buildings near the player. */
class Signs {
  private live = new Map<number, THREE.Mesh>();
  /** Places whose model carries its own name. */
  readonly skip = new Set<number>();
  private root = new THREE.Group();
  constructor(private w: World, scene: THREE.Scene) {
    scene.add(this.root);
  }
  update(x: number, z: number): void {
    const near = this.w.raw.places.filter((p) => p.building >= 0 && !this.skip.has(p.id) && Math.hypot(p.dx - x, p.dz - z) < 150).slice(0, 48);
    const keep = new Set(near.map((p) => p.id));
    this.live.forEach((m, id) => {
      if (keep.has(id)) return;
      const f = (m.material as THREE.MeshLambertMaterial[])[5];
      f.map?.dispose();
      f.dispose();
      m.geometry.dispose();
      this.root.remove(m);
      this.live.delete(id);
    });
    for (const p of near) if (!this.live.has(p.id)) this.live.set(p.id, this.put(p));
  }
  private put(p: Place): THREE.Mesh {
    const b = this.w.buildings[p.building];
    const m = board(p.nameHi, p.name, b.seed);
    m.position.set(p.dx - Math.sin(p.face) * 1.5, b.y + Math.min(3.3, b.h - 0.4), p.dz + Math.cos(p.face) * 1.5);
    m.rotation.y = -p.face;
    this.root.add(m);
    return m;
  }
}

/** Frees everything a model owns. Shared materials stay. */
export function scrap(o: THREE.Object3D): void {
  o.removeFromParent();
  o.traverse((n) => {
    if (!(n instanceof THREE.Mesh)) return;
    n.geometry.dispose();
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
  homes: Homes; walls: THREE.MeshLambertMaterial; signs: Signs; streamed: Streamed[]; paving: Paving;
  roofs: Roofs;
  /** Plain ballast and rails, for the railway to replace. */
  rails: THREE.Group;
  tower: THREE.Object3D;
  /** Hand-made models standing in for a generic building, by building index. */
  custom: Map<number, THREE.Object3D>;
  /** Swaps a generic building for a model in world coordinates, drawn within `far` metres. */
  replace(index: number, model: THREE.Object3D, far?: number): void;
}

export async function buildCity(w: World, scene: THREE.Scene, step: (f: number) => Promise<void>): Promise<City> {
  const streamed: Streamed[] = [];
  bridges(w, scene);
  await terrain(w, scene);
  await step(0.3);
  const rails = new THREE.Group();
  const paving = streets(w, scene, rails);
  await step(0.45);
  const [map, glow] = facades();
  const walls = new THREE.MeshLambertMaterial({ vertexColors: true, map, emissiveMap: glow, emissive: '#ffffff', emissiveIntensity: 0, clippingPlanes: CLIP });
  const homes = new Homes(w, scene, walls);
  await step(0.8);
  trees(w, scene, streamed);
  tanks(w, scene, streamed);
  let spot = [9, 9];
  search: for (let r = 6; r < 26; r += 1.5)
    for (let a = 0; a < 6.28; a += 0.3) {
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      const n = w.nearest(x, z);
      if ((!n || n.dist > n.road.w / 2 + 1.9) && !w.push(x, z, 2.2).hit) { spot = [x, z]; break search; }
    }
  const t = tower();
  t.position.set(spot[0], w.ground(spot[0], spot[1]), spot[1]);
  scene.add(t);
  w.block([{ x0: spot[0], z0: spot[1], x1: spot[0], z1: spot[1], r: 1.8 }]);
  await step(1);
  const custom = new Map<number, THREE.Object3D>();
  const models = new THREE.Group();
  const roofs = new Roofs(w);
  scene.add(models);
  const city: City = {
    homes, walls, signs: new Signs(w, scene), streamed, paving, roofs, rails, tower: t, custom,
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
