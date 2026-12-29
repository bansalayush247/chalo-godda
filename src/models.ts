import * as THREE from 'three';
import { CLIP, Kit, paint, type V3 } from './kit';
import { HEAD_I, HEAD_V, meshFrom, TORSO_I, TORSO_V } from './sculpt';
import { rng } from './world';

export { CLIP, gleam, glow, Kit, paint, solid, type V3 } from './kit';

const skin = new THREE.MeshLambertMaterial({ vertexColors: true });
const crowd = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: CLIP });

const SKIN = ['#8d5a3b', '#a06a45', '#74482f', '#b07a52', '#96623f'];
const CLOTH = ['#b5402f', '#2f5f8f', '#e0b23c', '#3f7d55', '#d9d4c7', '#7a3f6d', '#d97a34', '#3a3f4a', '#c9577a', '#5f8f8f', '#6d4a34', '#8fa0b5'];
const WOOL = ['#7a2f3a', '#2f4a6b', '#4a5a3a', '#8a6a3f', '#5a5a60', '#a8542f', '#3f3a4f'];
const TMP_COLOR = new THREE.Color();

function tint(hex: string, mul: number, ar = 0, ag = 0, ab = 0): string {
  TMP_COLOR.set(hex);
  const c = (v: number): number => Math.min(1, Math.max(0, v));
  return `#${new THREE.Color(c(TMP_COLOR.r * mul + ar), c(TMP_COLOR.g * mul + ag), c(TMP_COLOR.b * mul + ab)).getHexString()}`;
}

export interface Look {
  woman: boolean; skin: string; hair: string; top: string; low: string; accent: string; scale: number;
  wear: 'shirt' | 'kurta' | 'lungi' | 'dhoti' | 'saree' | 'salwar' | 'coat' | 'uniform';
  over: 'none' | 'vest' | 'sweater' | 'shawl' | 'jacket' | 'apron';
  head: 'bare' | 'cap' | 'monkey' | 'gamcha' | 'pallu' | 'police' | 'skullcap' | 'helmet';
  neck: 'none' | 'muffler' | 'gamcha' | 'mala' | 'stethoscope' | 'tie';
  face: 'clean' | 'moustache' | 'beard' | 'glasses';
}

/** Someone you might pass on a street in Godda on a cold December day. */
export function someone(seed: number, fixed: Partial<Look> = {}): Look {
  const r = rng(seed * 7919 + 13);
  const one = <T,>(a: T[]): T => a[Math.floor(r() * a.length)];
  const woman = fixed.woman ?? r() < 0.42;
  const old = r() < 0.18;
  const wear = woman ? one<Look['wear']>(['saree', 'saree', 'salwar', 'salwar']) : one<Look['wear']>(['shirt', 'shirt', 'shirt', 'kurta', 'lungi', 'dhoti']);
  return {
    woman, wear, skin: one(SKIN), hair: old ? '#bdb8ae' : one(['#17120f', '#1f1713', '#2a1d16']), top: one(CLOTH), scale: (woman ? 0.94 : 1) * (0.95 + r() * 0.1),
    low: wear === 'dhoti' ? '#ece7da' : wear === 'shirt' ? one(['#2b2f3a', '#4a4238', '#5b6470', '#31405a', '#6b5d49']) : one(CLOTH), accent: one(WOOL),
    over: one<Look['over']>(woman ? ['none', 'shawl', 'shawl', 'sweater'] : ['none', 'vest', 'sweater', 'jacket', 'shawl']),
    head: woman ? one<Look['head']>(['bare', 'pallu', 'bare']) : one<Look['head']>(['bare', 'bare', 'cap', 'monkey', 'gamcha']),
    neck: one<Look['neck']>(woman ? ['none'] : ['none', 'muffler', 'gamcha', 'none']), face: woman ? 'clean' : one<Look['face']>(['clean', 'moustache', 'moustache', 'beard', 'glasses']), ...fixed,
  };
}

const REST: [number, number, number, number][] = [[-1, 0, 0.86, 0], [0, 0, 0.16, 0], [1, 0, 0.46, 0], [1, -0.2, 0.37, 0], [3, 0, -0.27, 0], [1, 0.2, 0.37, 0], [5, 0, -0.27, 0], [0, -0.09, 0, 0], [7, 0, -0.42, 0], [0, 0.09, 0, 0], [9, 0, -0.42, 0]];

/** Shapes a geometry in-place, allows vertex-color tinting, and updates normals. */
function sculpt(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number, c: THREE.BufferAttribute, i: number, p: THREE.BufferAttribute) => void): void {
  const p = g.attributes.position as THREE.BufferAttribute;
  const c = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) fn(p.getX(i), p.getY(i), p.getZ(i), c, i, p);
  g.computeVertexNormals();
}

/** Lightweight smooth curved strand (keeps triangle count low for faces, hair, and draped fabric). */
function strand(k: Kit, pts: V3[], r: number, color: string, seg = 4, steps = Math.max(3, pts.length + 1)): void {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  k.add(new THREE.TubeGeometry(curve, steps, r, seg, false), color);
}

/** Cloth from the waist down follows both legs, folds at the knees, and shows soft vertical pleats and hem bands. */
function skirt(k: Kit, top: number, bottom: number, r0: number, r1: number, color: string, pleats = 8, bands: [number, number, string][] = []): void {
  const g = new THREE.CylinderGeometry(r0, r1, top - bottom, 14, 6, true);
  g.scale(1, 1, 0.84);
  const bc = bands.map(([y0, y1, hex]) => [y0, y1, new THREE.Color(hex)] as const);
  k.add(g, color, 0, (top + bottom) / 2, 0).last((q) => {
    sculpt(q, (x, y, z, c, i, p) => {
      const a = Math.atan2(z, x);
      const t = Math.max(0, (top - y) / Math.max(0.01, top - bottom));
      const wave = pleats ? Math.sin(a * pleats + t * 0.4) * (0.004 + 0.006 * t) : 0;
      const len = Math.hypot(x, z) || 1;
      p.setXYZ(i, x + (x / len) * wave, y, z + (z / len) * wave);
      for (const [y0, y1, col] of bc) if (y >= y0 && y <= y1) c.setXYZ(i, col.r, col.g, col.b);
      const shade = pleats ? 0.92 + 0.08 * Math.sin(a * pleats + t * 0.4) - 0.05 * t : 1 - 0.05 * t;
      c.setXYZ(i, Math.min(1, c.getX(i) * shade), Math.min(1, c.getY(i) * shade), Math.min(1, c.getZ(i) * shade));
    });
    k.tie(q, (x, y) => {
      if (y > 0.87) return [0, 0, 0, 0, 1, 0, 0, 0];
      const [R, T] = [Math.min(1, Math.max(0, 0.5 + x / 0.2)), Math.min(1, Math.max(0, (0.5 - y) / 0.12))];
      return [7, 8, 9, 10, (1 - R) * (1 - T), (1 - R) * T, R * (1 - T), R * T];
    });
  });
}

function addHead(k: Kit, o: Look): void {
  const neckW = o.woman ? 0.9 : 1;
  const jawW = o.woman ? 0.93 : 1;
  k.on(2);
  k.lathe([[0.072 * neckW, -0.04], [0.056 * neckW, 0.01], [0.045 * neckW, 0.06], [0.048 * neckW, 0.12]], o.skin, 0, 1.44, 0.004, 10)
    .last((g) => { g.scale(1, 1, 0.92); g.computeVertexNormals(); });
  // Blender-sculpted anatomical head: tapered chin, jawline, cheekbones, brow ridge, and eye sockets.
  k.add(meshFrom(HEAD_V, HEAD_I, 1.605), o.skin).last((g) => sculpt(g, (x, y, z, c, i, p) => {
    const ly = y - 1.605;
    p.setX(i, x * jawW);
    const cheek = z < -0.045 && ly > -0.045 && ly < 0.005 && Math.abs(x) > 0.024 ? 1 : 0;
    const socket = z < -0.05 && ly > 0.004 && ly < 0.038 && Math.abs(x) > 0.016 && Math.abs(x) < 0.056 ? 0.985 : 1;
    const under = ly < -0.065 ? 0.89 : 1;
    const m = socket * under;
    c.setXYZ(i, Math.min(1, c.getX(i) * m + cheek * 0.045), Math.min(1, c.getY(i) * m + cheek * 0.012), Math.min(1, c.getZ(i) * m));
  }));
  for (const s of [-1, 1]) {
    k.ball(1, o.skin, s * 0.088, 1.596, 0.008, [0.013, 0.027, 0.018], 6);
    k.ball(1, tint(o.skin, 0.78), s * 0.089, 1.596, 0.005, [0.008, 0.017, 0.01], 5);
  }
  // Tapered nose bridge + warm nasal tip + subtle nostrils.
  k.cyl(0.007, 0.014, 0.042, o.skin, 0, 1.6, -0.098, 6, [-0.32, 0, 0])
    .ball(0.014, tint(o.skin, 1.02, 0.03, 0.006, 0), 0, 1.581, -0.111, [1.05, 0.86, 1], 6);
  for (const s of [-1, 1]) k.ball(0.0065, tint(o.skin, 0.86), s * 0.01, 1.577, -0.104, [1, 0.85, 1], 4);
  // Natural sculpted upper & lower lips.
  const lip = tint(o.skin, 0.72, 0.09, -0.01, -0.01);
  strand(k, [[-0.021, 1.547, -0.091], [-0.008, 1.551, -0.097], [0, 1.549, -0.098], [0.008, 1.551, -0.097], [0.021, 1.547, -0.091]], 0.0038, lip, 3, 4);
  strand(k, [[-0.018, 1.544, -0.09], [0, 1.541, -0.097], [0.018, 1.544, -0.09]], 0.0044, tint(lip, 1.08), 3, 3);
  // Almond eyes with crisp proportional iris, bright sclera, fine lash line, and arched brows.
  const brow = tint(o.hair, 0.82);
  for (const s of [-1, 1]) {
    const ex = s * 0.034;
    k.ball(0.0155, '#f8f4eb', ex, 1.619, -0.087, [1.14, 0.68, 0.58], 6)
      .ball(0.0072, '#3a2416', ex, 1.619, -0.0948, [1, 1, 0.55], 6)
      .ball(0.0038, '#0f0b09', ex, 1.619, -0.0974, [1, 1, 0.5], 5)
      .box(0.0032, 0.0032, 0.0018, '#fffaf0', ex - 0.0024, 1.6218, -0.0988);
    strand(k, [[ex - s * 0.016, 1.62, -0.089], [ex, 1.626, -0.0945], [ex + s * 0.016, 1.62, -0.087]], 0.0016, '#281b14', 3, 2);
    strand(k, [[ex - s * 0.014, 1.644, -0.093], [ex + s * 0.002, 1.65, -0.091], [ex + s * 0.019, 1.644, -0.084]], 0.0028, brow, 3, 2);
  }
  if (o.face === 'moustache' || o.face === 'beard') {
    strand(k, [[-0.034, 1.551, -0.089], [-0.015, 1.561, -0.101], [0, 1.562, -0.103], [0.015, 1.561, -0.101], [0.034, 1.551, -0.089]], 0.006, o.hair, 4, 4);
  }
  if (o.face === 'beard') {
    k.lathe([[0.005, -0.078], [0.048, -0.068], [0.076, -0.035], [0.089, 0.008]], o.hair, 0, 1.565, -0.004, 12)
      .last((g) => sculpt(g, (x, y, z, c, i, p) => {
        if (z < -0.04 && y > 1.535 && y < 1.566 && Math.abs(x) < 0.028) p.setZ(i, z + 0.016);
        else p.setXYZ(i, x * jawW * 1.02, y, z * (z < 0 ? 1.06 : 0.96));
        const s = 0.92 + 0.08 * Math.sin(x * 70 + y * 40);
        c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s);
      }));
    for (const s of [-1, 1]) k.box(0.014, 0.055, 0.022, o.hair, s * 0.082, 1.605, -0.012);
  }
  if (o.face === 'glasses') {
    for (const s of [-1, 1]) k.ring(0.022, 0.0024, '#242124', s * 0.035, 1.62, -0.107).box(0.003, 0.004, 0.095, '#242124', s * 0.085, 1.624, -0.058);
    k.box(0.026, 0.003, 0.004, '#242124', 0, 1.623, -0.108);
  }
  // Hairstyles & headwear.
  const hairSh = tint(o.hair, 0.86);
  if (o.head === 'bare' || o.head === 'pallu' || o.head === 'skullcap' || o.head === 'police' || o.head === 'cap') {
    k.lathe([[0.088, -0.02], [0.096, 0.015], [0.095, 0.055], [0.072, 0.09], [0.005, 0.106]], o.hair, 0, 1.642, 0.014, 12)
      .last((g) => sculpt(g, (x, y, z, c, i, p) => {
        p.setXYZ(i, x * jawW * 1.02, y, z * 1.06);
        if (y < 1.648 && z < -0.02) p.setY(i, y + 0.025 * Math.max(0, (-z - 0.02) / 0.07));
        const s = 0.92 + 0.08 * Math.cos(Math.atan2(z, x) * 9);
        c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s);
      }));
    if (!o.woman && o.head === 'bare') {
      k.ball(1, o.hair, -0.012, 1.716, -0.022, [0.078, 0.036, 0.078], 8);
      for (const s of [-1, 1]) k.box(0.012, 0.044, 0.022, hairSh, s * 0.084, 1.624, -0.01);
    }
  }
  if (o.woman) {
    k.ball(0.006, '#b3202a', 0, 1.646, -0.099, [1, 1, 0.5], 5);
    for (const s of [-1, 1]) strand(k, [[0, 1.696, -0.055], [s * 0.058, 1.668, -0.058], [s * 0.084, 1.618, 0.018], [s * 0.035, 1.59, 0.095]], 0.024, o.hair, 4, 4);
    if (o.head === 'pallu') {
      k.lathe([[0.128, -0.14], [0.116, -0.02], [0.112, 0.07], [0.078, 0.125], [0.005, 0.142]], o.low, 0, 1.625, 0.024, 12)
        .last((g) => { g.scale(0.98, 1, 1.08); g.computeVertexNormals(); });
      strand(k, [[-0.1, 1.57, -0.04], [-0.07, 1.7, -0.08], [0, 1.735, -0.08], [0.07, 1.7, -0.08], [0.1, 1.57, -0.04]], 0.014, o.accent, 4, 5);
    } else if (o.wear === 'saree') {
      k.ball(0.05, o.hair, 0, 1.595, 0.118, [1.05, 0.95, 0.85], 8)
        .cyl(0.049, 0.049, 0.014, '#f4efe2', 0, 1.595, 0.121, 10, [1.4, 0, 0])
        .cyl(0.05, 0.05, 0.006, '#e89c24', 0, 1.595, 0.124, 10, [1.4, 0, 0]);
    } else {
      for (let i = 0; i < 5; i++) k.ball(0.025 - i * 0.0025, i % 2 ? o.hair : hairSh, (i % 2 ? 0.006 : -0.006), 1.58 - i * 0.048, 0.112 + i * 0.004, [1.1, 1.15, 0.85], 6);
      k.cyl(0.016, 0.016, 0.014, o.accent, 0, 1.36, 0.132, 8);
    }
  }
  if (o.head === 'cap') {
    k.lathe([[0.098, 0], [0.101, 0.036], [0.086, 0.072], [0.046, 0.096], [0.004, 0.102]], o.accent, 0, 1.655, 0.01, 12)
      .last((g) => { g.scale(1.02, 1, 1.1); g.computeVertexNormals(); })
      .ball(0.01, tint(o.accent, 1.25), 0, 1.758, 0.01, undefined, 5)
      .prism([[-0.078, 0], [-0.056, -0.088], [0, -0.105], [0.056, -0.088], [0.078, 0]], 0.01, tint(o.accent, 0.85), 0, 0, 0, [1.45, 0, 0], [0, 1.662, -0.068]);
  }
  if (o.head === 'skullcap') {
    k.lathe([[0.095, 0], [0.093, 0.032], [0.076, 0.058], [0.004, 0.068]], '#f2eee4', 0, 1.682, 0.012, 12)
      .cyl(0.095, 0.095, 0.01, '#ded7c5', 0, 1.688, 0.012, 12);
  }
  if (o.head === 'police') {
    k.cyl(0.125, 0.098, 0.058, '#8a7350', 0, 1.732, 0.008, 12).cyl(0.1, 0.1, 0.018, '#2a241d', 0, 1.703, 0.008, 12)
      .prism([[-0.075, 0], [-0.052, -0.074], [0, -0.086], [0.052, -0.074], [0.075, 0]], 0.009, '#191817', 0, 0, 0, [1.42, 0, 0], [0, 1.692, -0.072])
      .ball(0.013, '#d9a92f', 0, 1.734, -0.102, [0.9, 1.2, 0.5], 5);
  }
  if (o.head === 'helmet') {
    k.lathe([[0.128, -0.06], [0.136, 0.01], [0.132, 0.07], [0.096, 0.125], [0.006, 0.145]], o.accent, 0, 1.618, 0.01, 12)
      .last((g) => { g.scale(1, 1, 1.08); g.computeVertexNormals(); })
      .box(0.18, 0.08, 0.02, '#1f252b', 0, 1.622, -0.132)
      .box(0.032, 0.012, 0.17, tint(o.accent, 1.25), 0, 1.745, 0.01);
  }
  if (o.head === 'monkey') {
    k.lathe([[0.106, -0.02], [0.11, 0.04], [0.094, 0.095], [0.006, 0.12]], o.accent, 0, 1.635, 0.022, 12)
      .cyl(0.085, 0.105, 0.12, o.accent, 0, 1.475, 0.008, 10)
      .cyl(0.085, 0.085, 0.022, tint(o.accent, 0.85), 0, 1.612, -0.045, 10, [1.35, 0, 0])
      .ball(0.024, tint(o.accent, 1.18), 0, 1.765, 0.02, undefined, 6);
  }
  if (o.head === 'gamcha') {
    k.lathe([[0.108, -0.01], [0.114, 0.032], [0.098, 0.072], [0.055, 0.094]], '#c84a34', 0, 1.65, 0.012, 12)
      .cyl(0.114, 0.114, 0.028, '#e8dcc4', 0, 1.665, 0.01, 12, [0.12, 0, 0])
      .cyl(0.108, 0.108, 0.022, '#b53927', 0, 1.682, 0.012, 12, [-0.14, 0, 0]);
  }
}

function addTorso(k: Kit, o: Look): void {
  const full = o.over === 'sweater' || o.over === 'jacket';
  const chest = full ? o.accent : o.top;
  const baseColor = o.over === 'vest' ? o.accent : chest;
  const wide = o.over === 'jacket' ? 1.12 : full || o.over === 'vest' ? 1.05 : 1;
  const wScale = (o.woman ? 0.91 : 1) * wide;
  const dScale = (o.woman ? 0.65 : 0.68) * wide;
  const zScale = wide * (o.woman ? 0.94 : 1);
  k.on(1);
  // Blender-sculpted anatomical torso: waist taper, ribcage, sternum contour, and shoulder slope.
  k.add(meshFrom(TORSO_V, TORSO_I, 1.185), baseColor).last((g) => {
    sculpt(g, (x, y, z, c, i, p) => {
      const nz = z * zScale + (o.woman && y > 1.19 && y < 1.33 && z < -0.02 ? -0.02 * Math.sin(((y - 1.19) / 0.14) * Math.PI) : 0);
      p.setXYZ(i, x * wScale, y, nz);
      if (o.over === 'jacket') {
        const rib = 0.94 + 0.06 * Math.sin((y - 0.96) * 62);
        c.setXYZ(i, c.getX(i) * rib, c.getY(i) * rib, c.getZ(i) * rib);
      }
    });
  });

  if (['shirt', 'uniform', 'coat'].includes(o.wear)) {
    const colC = o.wear === 'coat' ? '#f2f1ec' : o.top;
    const zFront = -0.114 * wide * (o.woman ? 0.96 : 1);
    k.box(0.016, 0.34, 0.012, tint(colC, 0.88), 0, 1.2, zFront);
    for (let i = 0; i < 4; i++) k.ball(0.005, '#efe9db', 0, 1.07 + i * 0.085, zFront - 0.006, [1, 1, 0.6], 4);
    k.box(0.048, 0.052, 0.01, tint(colC, 0.9), -0.072 * wScale, 1.26, zFront + 0.002);
    for (const s of [-1, 1]) k.box(0.056, 0.026, 0.048, colC, 0, 0, 0, [0.42, s * 0.38, -s * 0.25], [s * 0.032, 1.415, -0.046]);
  } else if (o.wear === 'kurta') {
    k.cyl(0.072, 0.076, 0.024, tint(o.top, 0.88), 0, 1.425, 0.004, 10)
      .box(0.022, 0.22, 0.012, tint(o.top, 0.84), 0, 1.27, -0.112 * wide);
    for (let i = 0; i < 3; i++) k.ball(0.0045, '#efe9db', 0, 1.2 + i * 0.06, -0.118 * wide, [1, 1, 0.6], 4);
  }
  const belt = (h: number, y: number, color: string, r = 0.151): void => {
    k.cyl(r, r, h, color, 0, y, 0, 12).last((g) => { g.scale(wScale, 1, dScale * 1.04); g.computeVertexNormals(); });
  };
  if (o.wear === 'uniform') {
    belt(0.038, 0.982, '#2b1d14');
    k.box(0.048, 0.03, 0.012, '#c9a24a', 0, 0.982, -0.151 * dScale * 1.05)
      .box(0.052, 0.052, 0.01, o.top, -0.08 * wScale, 1.27, -0.114 * wide);
  } else if (o.wear === 'shirt' && !full && o.over !== 'shawl') {
    belt(0.032, 0.975, '#2c1f16');
    k.box(0.036, 0.026, 0.01, '#bfa054', 0, 0.975, -0.151 * dScale * 1.05);
  }

  // Outerwear layers.
  if (o.over === 'vest') {
    k.box(0.026, 0.36, 0.014, tint(o.accent, 0.82), 0, 1.18, -0.116 * wide)
      .cyl(0.072, 0.076, 0.024, tint(o.accent, 0.86), 0, 1.425, 0.004, 10);
    for (let i = 0; i < 4; i++) k.ball(0.005, '#2b241d', 0, 1.04 + i * 0.085, -0.123 * wide, [1, 1, 0.6], 4);
    for (const s of [-1, 1]) k.box(0.056, 0.05, 0.01, tint(o.accent, 0.86), s * 0.08 * wScale, 1.06, -0.106 * wide);
  } else if (o.over === 'sweater') {
    belt(0.044, 0.98, tint(o.accent, 0.84), 0.15);
    for (const s of [-1, 1]) k.box(0.048, 0.026, 0.046, o.top, 0, 0, 0, [0.42, s * 0.38, -s * 0.25], [s * 0.03, 1.42, -0.046]);
  } else if (o.over === 'jacket') {
    k.cyl(0.082, 0.088, 0.036, tint(o.accent, 0.88), 0, 1.435, 0.004, 10)
      .box(0.016, 0.41, 0.012, '#3a3b40', 0, 1.18, -0.122 * wide);
    belt(0.042, 0.98, tint(o.accent, 0.82), 0.151);
  } else if (o.over === 'shawl') {
    const border = tint(o.accent, 1.26, 0.06, 0.04, 0.02);
    k.lathe([[0.008, -0.015], [0.156, 0.004], [0.168, 0.14], [0.168, 0.28], [0.142, 0.4], [0.076, 0.465]], o.accent, 0, 0.955, 0, 12)
      .last((g) => sculpt(g, (x, y, z, c, i, p) => {
        p.setXYZ(i, x * 0.99, y, z * 0.68);
        if (y < 0.995) { TMP_COLOR.set(border); c.setXYZ(i, TMP_COLOR.r, TMP_COLOR.g, TMP_COLOR.b); }
      }));
    strand(k, [[0.092, 1.405, 0.018], [0.072, 1.36, -0.102], [0.042, 1.18, -0.132], [0.032, 0.985, -0.134]], 0.028, border, 4, 4);
  } else if (o.over === 'apron') {
    k.box(0.25, 0.48, 0.016, '#efe9db', 0, 1.12, -0.114);
    belt(0.024, 1.02, '#c8bfa9', 0.154);
    k.box(0.09, 0.08, 0.01, '#dfd7c5', 0.05, 1.08, -0.124);
  }

  // Neckwear.
  if (o.neck === 'muffler') {
    k.cyl(0.082, 0.088, 0.045, o.accent, 0, 1.445, 0, 10);
    strand(k, [[0.045, 1.43, -0.055], [0.06, 1.32, -0.118], [0.055, 1.14, -0.126]], 0.026, tint(o.accent, 0.92), 4, 4);
  } else if (o.neck === 'gamcha') {
    k.cyl(0.088, 0.092, 0.036, '#d9553a', 0, 1.435, 0.005, 10);
    strand(k, [[-0.065, 1.42, -0.05], [-0.088, 1.3, -0.116], [-0.085, 1.1, -0.122]], 0.024, '#d9553a', 4, 4);
    strand(k, [[0.065, 1.42, -0.05], [0.088, 1.3, -0.116], [0.085, 1.1, -0.122]], 0.024, '#e8dcc4', 4, 4);
  } else if (o.neck === 'mala') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      k.ball(0.014, i % 2 ? '#eb941c' : '#f5c02e', Math.sin(a) * 0.075, 1.375 - Math.max(0, -Math.cos(a)) * 0.055, Math.cos(a) * -0.095 - 0.015, undefined, 5);
    }
  } else if (o.neck === 'stethoscope') {
    strand(k, [[-0.065, 1.43, -0.02], [-0.068, 1.34, -0.11], [0, 1.27, -0.12], [0.068, 1.34, -0.11], [0.065, 1.43, -0.02]], 0.006, '#26282c', 4, 5);
    strand(k, [[0.01, 1.27, -0.122], [0.045, 1.21, -0.124]], 0.005, '#26282c', 4, 2);
    k.cyl(0.019, 0.019, 0.012, '#cfd3d8', 0.048, 1.195, -0.126, 8, [1.57, 0, 0]);
  } else if (o.neck === 'tie') {
    k.box(0.026, 0.026, 0.018, tint(o.accent, 0.9), 0, 1.41, -0.085)
      .box(0.034, 0.22, 0.01, o.accent, 0, 1.28, -0.118 * wide);
  }

  // Anatomical pelvis bridging waist seamlessly into thighs with zero hourglass hip notch.
  const inSkirt = ['saree', 'lungi', 'dhoti', 'kurta', 'salwar', 'coat'].includes(o.wear);
  const hipW = (inSkirt ? 0.84 : (o.woman ? 1.06 : 1.05)) * (o.wear === 'shirt' && (o.over === 'sweater' || o.over === 'jacket') ? 1.03 : 1);
  k.on(0).lathe([[0.004, -0.09], [0.132, -0.05], [0.156, 0.0], [0.154, 0.048], [0.146, 0.078]], o.low, 0, 0.902, 0, 10)
    .last((g) => { g.scale(hipW, 1, 0.71); g.computeVertexNormals(); });
  if (o.wear === 'saree') {
    skirt(k, 0.99, 0.05, 0.165, 0.205, o.low, 10, [[0.04, 0.16, o.accent], [0.16, 0.2, '#e2b548']]);
    if (o.over !== 'shawl') {
      k.on(1);
      strand(k, [[0.11, 0.97, -0.11], [0.02, 1.19, -0.128], [-0.1, 1.405, -0.06], [-0.105, 1.41, 0.05], [-0.1, 1.15, 0.122], [-0.1, 0.72, 0.124]], 0.05, o.low, 4, 7);
      strand(k, [[0.132, 0.97, -0.105], [0.045, 1.19, -0.126], [-0.075, 1.405, -0.06], [-0.08, 1.41, 0.05], [-0.075, 1.15, 0.124], [-0.075, 0.7, 0.126]], 0.017, o.accent, 4, 7);
    }
  } else if (o.wear === 'lungi' || o.wear === 'dhoti') {
    const bands: [number, number, string][] = o.wear === 'lungi' ? [[0.24, 0.34, '#e8e0cc'], [0.48, 0.56, '#e8e0cc'], [0.7, 0.78, '#e8e0cc']] : [[0.29, 0.38, o.accent]];
    skirt(k, 0.99, o.wear === 'lungi' ? 0.14 : 0.3, 0.167, 0.188, o.low, 8, bands);
  }
  if (['kurta', 'salwar', 'coat'].includes(o.wear)) {
    const kColor = o.wear === 'coat' ? '#f2f1ec' : o.top;
    skirt(k, 1.02, o.wear === 'coat' ? 0.45 : 0.5, 0.164, 0.196, kColor, 6, o.wear === 'salwar' ? [[0.49, 0.56, o.accent]] : []);
    if (o.wear === 'salwar') {
      k.on(1);
      strand(k, [[-0.11, 1.41, -0.03], [-0.09, 1.24, -0.12], [0, 1.17, -0.132], [0.09, 1.24, -0.12], [0.11, 1.41, -0.03]], 0.03, o.accent, 4, 5);
      strand(k, [[-0.11, 1.41, 0.02], [-0.11, 1.22, 0.11], [-0.11, 1.04, 0.12]], 0.026, o.accent, 4, 3);
      strand(k, [[0.11, 1.41, 0.02], [0.11, 1.22, 0.11], [0.11, 1.04, 0.12]], 0.026, o.accent, 4, 3);
    }
  }
}

function addLimbs(k: Kit, o: Look): void {
  const full = o.over === 'sweater' || o.over === 'jacket';
  const wide = o.over === 'jacket' ? 1.12 : full || o.over === 'vest' ? 1.05 : 1;
  const slim = o.woman ? 0.88 : 1;
  const long = full || o.wear === 'coat' || o.wear === 'kurta';
  const sleeve = full ? o.accent : o.wear === 'coat' ? '#f2f1ec' : o.top;
  const bare = o.wear === 'saree' || o.wear === 'lungi' || o.wear === 'dhoti';
  const armW = wide * slim;
  const thighScale = bare ? 0.78 * slim : slim;

  for (const [x, arm, leg] of [[-0.2, 3, 7], [0.2, 5, 9]]) {
    const sx = Math.sign(x);
    // Upper arm + tapered forearm + sculpted palm, thumb, and fingers.
    k.on(arm)
      .lathe([[0.004, -0.015], [0.038 * armW, 0], [0.046 * armW, 0.14], [0.054 * armW, 0.24], [0.045 * armW, 0.285], [0.004, 0.3]], sleeve, x, 1.12, 0, 8);
    k.on(arm + 1)
      .lathe([[0.004, -0.01], [0.026 * (long ? armW : slim), 0], [0.036 * (long ? armW : slim), 0.16], [0.039 * armW, 0.255], [0.004, 0.27]], long ? sleeve : o.skin, x, 0.868, 0, 8)
      .ball(1, o.skin, x, 0.848, -0.005, [0.02, 0.034, 0.026], 6)
      .ball(1, o.skin, x, 0.812, -0.012, [0.017, 0.026, 0.018], 6)
      .cyl(0.007, 0.009, 0.032, o.skin, x - sx * 0.013, 0.845, -0.022, 5, [0.35, 0, sx * 0.25]);
    if (long && o.over === 'sweater') k.cyl(0.031 * armW, 0.031 * armW, 0.024, tint(o.accent, 0.82), x, 0.88, 0, 8);
    if (o.woman) {
      for (let i = 0; i < 3; i++) k.cyl(0.031, 0.031, 0.007, i % 2 ? '#c22f3a' : '#d9a92f', x, 0.892 + i * 0.01, 0, 8);
    } else if (arm === 3 && ['shirt', 'coat', 'kurta'].includes(o.wear)) {
      k.cyl(0.03, 0.03, 0.01, '#2b241d', x, 0.895, 0, 8).cyl(0.011, 0.011, 0.006, '#e8e0cf', x - 0.025, 0.895, -0.004, 6, [0, 0, 1.57]);
    }

    // Thigh + sculpted calf + chappal or contoured shoe.
    const lx = sx * 0.09;
    const legC = bare ? o.skin : o.low;
    k.on(leg)
      .lathe([[0.004, -0.015], [0.056 * thighScale, 0], [0.068 * thighScale, 0.22], [0.074 * thighScale, 0.435], [0.004, 0.48]], legC, lx, 0.44, 0, 8);
    k.on(leg + 1)
      .lathe([[0.004, -0.01], [0.036 * slim, 0], [0.054 * slim, 0.19], [0.062 * slim, 0.32], [0.056 * slim, 0.41], [0.004, 0.425]], legC, lx, 0.04, 0, 8);
    if (bare) {
      k.ball(1, o.skin, lx, 0.042, -0.042, [0.04, 0.034, 0.105], 6)
        .box(0.084, 0.015, 0.22, '#5d3e28', lx, 0.008, -0.042);
      strand(k, [[lx - 0.035, 0.018, -0.04], [lx, 0.066, -0.095], [lx + 0.035, 0.018, -0.04]], 0.0055, '#3d281a', 3, 3);
    } else {
      k.ball(1, '#261e18', lx, 0.044, -0.042, [0.043, 0.038, 0.108], 6)
        .box(0.085, 0.018, 0.225, '#3b2b1e', lx, 0.01, -0.042)
        .box(0.074, 0.01, 0.068, '#1b1511', lx, 0.005, 0.034);
    }
  }
}

function body(o: Look): THREE.BufferGeometry {
  const k = new Kit();
  addHead(k, o);
  addTorso(k, o);
  addLimbs(k, o);
  const g = k.geometry();
  const c = g.attributes.color as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < c.count; i++) {
    const shade = 0.87 + 0.13 * Math.max(-1, Math.min(1, n.getY(i)));
    c.setXYZ(i, Math.min(1, c.getX(i) * shade), Math.min(1, c.getY(i) * shade), Math.min(1, c.getZ(i) * shade));
  }
  return g;
}

export type Act = 'wave' | 'give' | 'reach' | 'carry' | 'eat' | 'drink' | 'pray' | 'write' | 'count' | 'point' | 'talk' | 'sweep' | 'ring' | 'stir' | 'hammer' | 'sleep';
type Arms = [number, number, number, number, number, number, number, number];
/** Left arm x, z, elbow; right arm x, z, elbow; head nod; back lean. */
const ACTS: Record<Act, (t: number) => Arms> = {
  wave: (t) => [0.05, -0.05, 0.15, 2.7, 0.2 + Math.sin(t * 11) * 0.25, 0.25, 0, 0],
  give: () => [0.05, -0.05, 0.2, 1.15, -0.12, 0.35, -0.12, -0.08],
  reach: (t) => [0.2, 0, 0.3, 2.35 + Math.sin(t * 5) * 0.1, 0, 0.25, 0.2, 0.05],
  carry: () => [0.5, 0.12, 1.05, 0.5, -0.12, 1.05, -0.08, 0.02],
  eat: (t) => [0.45, 0.2, 1.1, 0.85, -0.3, 1.5 + Math.max(0, Math.sin(t * 4.2)) * 0.75, -0.1, -0.05],
  drink: (t) => [0.05, 0, 0.2, 0.95, -0.28, 1.75 + Math.max(0, Math.sin(t * 2.6)) * 0.35, Math.max(0, Math.sin(t * 2.6)) * 0.28, 0.03],
  pray: () => [0.8, 0.42, 1.6, 0.8, -0.42, 1.6, -0.28, -0.08],
  write: (t) => [0.62, 0.3, 1.05, 0.72 + Math.sin(t * 13) * 0.03, -0.25 + Math.sin(t * 7) * 0.06, 1.02, -0.42, -0.14],
  count: (t) => [0.62, 0.28, 1.4, 0.68, -0.25, 1.35 + Math.sin(t * 14) * 0.16, -0.38, -0.04],
  point: () => [0.05, 0, 0.15, 1.5, 0, 0.06, 0, 0],
  talk: (t) => [0.2, 0, 0.6 + Math.sin(t * 3.1) * 0.25, 0.45 + Math.sin(t * 4.3) * 0.2, 0, 1.1 + Math.sin(t * 5.2) * 0.3, Math.sin(t * 2.3) * 0.06, 0],
  sweep: (t) => [0.75, 0.3 + Math.sin(t * 3.6) * 0.35, 0.35, 0.75, -0.3 + Math.sin(t * 3.6) * 0.35, 0.35, -0.3, -0.45],
  ring: (t) => [0.05, 0, 0.2, 2.45 + Math.sin(t * 9) * 0.2, -0.1, 0.35, 0.25, 0],
  stir: (t) => [0.3, 0.2, 0.7, 0.75 + Math.sin(t * 4) * 0.14, -0.2 + Math.cos(t * 4) * 0.16, 0.8, -0.3, -0.12],
  hammer: (t) => [0.6, 0.25, 0.9, 0.7 + Math.abs(Math.sin(t * 5)) * 0.9, -0.1, 1.05, -0.3, -0.15],
  sleep: () => [0.05, -0.1, 0.1, 0.05, 0.1, 0.1, 0, 0],
};
export type Pose = 'stand' | 'sit' | 'floor' | 'squat' | 'kneel' | 'lie';

export class Human {
  readonly object = new THREE.Group();
  readonly look: Look;
  /** Walking speed used by update when none is given. */
  pace = 0;
  private bones = REST.map(([, x, y, z]) => { const b = new THREE.Bone(); b.position.set(x, y, z); return b; });
  private figure: THREE.SkinnedMesh;
  private now: Arms = [0.05, -0.05, 0.15, 0.05, 0.05, 0.15, 0, 0];
  private phase = Math.random() * 6;
  private doing: { kind: Act; left: number } | null = null;
  private held: THREE.Object3D[] = [];
  private driving = false;
  private at: Pose = 'stand';
  private seatY = 0.45;
  /** Turns the head, in radians to the right. */
  glance = 0;

  constructor(seed: number, look: Partial<Look> = {}, indoors = false) {
    this.look = someone(seed, look);
    REST.forEach(([p], i) => { if (p >= 0) this.bones[p].add(this.bones[i]); });
    this.figure = new THREE.SkinnedMesh(body(this.look), indoors ? skin : crowd);
    this.figure.add(this.bones[0]);
    this.bones[0].updateMatrixWorld(true);
    this.figure.bind(new THREE.Skeleton(this.bones), new THREE.Matrix4());
    this.figure.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.5);
    this.figure.castShadow = this.figure.receiveShadow = true;
    this.figure.scale.setScalar(this.look.scale);
    this.object.add(this.figure);
    this.update(0, 0);
  }
  /** Changes clothes on the spot. */
  dress(look: Partial<Look>): void {
    Object.assign(this.look, look);
    this.figure.geometry.dispose();
    this.figure.geometry = body(this.look);
  }
  /** Plays a gesture for a while; Infinity keeps it going until act(null). */
  act(kind: Act | null, secs = 1.2): void {
    this.doing = kind && { kind, left: secs };
  }
  gesture(secs = 1.4): void {
    this.act('wave', secs);
  }
  /** Sits in a vehicle, with the hips kept at 0.86 above the object. */
  seat(on: boolean): void {
    this.driving = on;
  }
  /** height is the top of the chair, bed or ledge. */
  pose(p: Pose, height = 0.45): void {
    [this.at, this.seatY] = [p, height];
  }
  /** Puts a thing in one hand, or takes it away with null. It stays upright. */
  hold(o: THREE.Object3D | null, hand: 'left' | 'right' = 'right'): void {
    const [bone, other] = hand === 'left' ? [this.bones[4], this.bones[6]] : [this.bones[6], this.bones[4]];
    for (const h of this.held) if (h.parent === bone) h.removeFromParent();
    this.held = this.held.filter((h) => h.parent === other && h !== o);
    if (!o) return;
    o.position.set(0, -0.29, -0.03);
    bone.add(o);
    this.held.push(o);
  }
  update(dt: number, speed = this.pace): void {
    this.phase += dt * (speed > 0.05 ? 3.2 + speed * 1.35 : 1.4);
    if (this.doing && (this.doing.left -= dt) < 0) this.doing = null;
    const go = !this.driving && this.at === 'stand' && speed > 0.05 ? Math.min(0.95, 0.2 + speed * 0.13) : 0;
    const [s, c] = [Math.sin(this.phase) * go, Math.cos(this.phase) * go];
    const rest: Arms = this.driving ? [0.8, 0.1, 0.55, 0.8, -0.1, 0.55, 0, 0] : this.at === 'sit' ? [0.35, 0.12, 0.95, 0.35, -0.12, 0.95, 0, 0] : this.at === 'floor' || this.at === 'squat' ? [0.6, 0.05, 0.7, 0.6, -0.05, 0.7, 0, this.at === 'squat' ? -0.35 : 0] : [-s * 0.75, -0.12, 0.16 + go * 0.4, s * 0.75, 0.12, 0.16 + go * 0.4, 0, -go * 0.08];
    const want = this.doing ? ACTS[this.doing.kind](this.phase * 0.7) : rest;
    const k = dt ? 1 - Math.exp(-(this.doing ? 13 : 11) * dt) : 1;
    this.now = this.now.map((v, i) => v + (want[i] - v) * k) as Arms;
    const [hips, chest, head, aL, fL, aR, fR, lL, sL, lR, sR] = this.bones;
    const n = this.now;
    aL.rotation.set(n[0], 0, n[1]);
    fL.rotation.x = n[2];
    aR.rotation.set(n[3], 0, n[4]);
    fR.rotation.x = n[5];
    head.rotation.set(n[6] + (go || this.doing || this.driving || this.at !== 'stand' ? 0 : Math.sin(this.phase * 0.7) * 0.015), -this.glance, 0);
    chest.rotation.x = n[7] + (go ? 0 : Math.sin(this.phase) * 0.01);
    chest.rotation.y = !this.doing && go ? -s * 0.08 : 0;
    const sit = this.driving || this.at === 'sit';
    const [thigh, shin, out] = sit ? [1.36, -1.36, 0.06] : this.at === 'floor' ? [1.42, -2.25, 0.72] : this.at === 'squat' ? [2.05, -2.35, 0.22] : this.at === 'kneel' ? [0.12, -1.7, 0.03] : [0, 0, 0];
    lL.rotation.set(thigh + s, 0, -out);
    lR.rotation.set(thigh - s, 0, out);
    sL.rotation.x = shin - Math.max(0, c) * 1.25;
    sR.rotation.x = shin - Math.max(0, -c) * 1.25;
    hips.rotation.x = this.at === 'lie' ? Math.PI / 2 : 0;
    hips.position.y = this.driving ? 0.86 : this.at === 'sit' ? this.seatY + 0.07 : this.at === 'floor' ? 0.12 : this.at === 'squat' ? 0.3 : this.at === 'kneel' ? 0.5 : this.at === 'lie' ? this.seatY + 0.13 : 0.86 - Math.abs(s) * 0.05;
    for (const h of this.held) { const left = h.parent === fL; h.rotation.x = -(chest.rotation.x + (left ? n[0] + n[2] : n[3] + n[5])); }
  }
  free(): void {
    this.object.removeFromParent();
    this.figure.geometry.dispose();
    this.figure.skeleton.dispose();
  }
}

export type VehicleKind = 'toto' | 'auto' | 'bike' | 'car' | 'bus' | 'truck';
export interface Spec { name: string; hi: string; L: number; W: number; max: number; acc: number; seat: V3; back: V3; tone: number }
export const SPECS: Record<VehicleKind, Spec> = {
  toto: { name: 'Toto', hi: 'टोटो', L: 1.45, W: 0.55, max: 9, acc: 2, seat: [0, 0.82, -0.45], back: [0, 0.84, 0.75], tone: 0 },
  auto: { name: 'Auto', hi: 'ऑटो', L: 1.4, W: 0.65, max: 14, acc: 2.4, seat: [0, 0.8, -0.35], back: [0, 0.82, 0.7], tone: 58 },
  bike: { name: 'Motorcycle', hi: 'मोटरसाइकिल', L: 1, W: 0.36, max: 25, acc: 5.5, seat: [0, 0.86, 0.12], back: [0, 0.9, 0.55], tone: 72 },
  car: { name: 'Car', hi: 'कार', L: 1.95, W: 0.82, max: 30, acc: 4.4, seat: [0.36, 0.62, 0], back: [-0.36, 0.62, 0.8], tone: 48 },
  bus: { name: 'Bus', hi: 'बस', L: 4.6, W: 1.2, max: 19, acc: 1.5, seat: [0.7, 1.5, -3.6], back: [-0.6, 1.5, 0], tone: 34 },
  truck: { name: 'Truck', hi: 'ट्रक', L: 3.9, W: 1.2, max: 18, acc: 1.6, seat: [0.5, 1.6, -2.8], back: [-0.5, 1.6, -2.8], tone: 31 },
};

export function makeVehicle(kind: VehicleKind, seed: number): THREE.Mesh {
  const k = new Kit();
  const r = rng(seed + 5);
  const one = (a: string[]): string => a[Math.floor(r() * a.length)];
  if (kind === 'toto') {
    const c = one(['#2f63ad', '#c2352e', '#2c8a5b', '#d9912a', '#6b3f8f']);
    k.box(1, 0.16, 2.6, c, 0, 0.42, 0.1).box(0.94, 0.5, 0.12, c, 0, 0.72, -1.15).box(1.08, 0.07, 2.5, r() < 0.5 ? '#e9e4d6' : c, 0, 1.78, 0.05).box(0.9, 0.55, 0.03, '#9fb8c4', 0, 1.3, -1.12);
    for (const [x, z] of [[-0.48, -1.1], [0.48, -1.1], [-0.48, 1.2], [0.48, 1.2], [-0.48, 0.1], [0.48, 0.1]]) k.box(0.04, 1.35, 0.04, '#c9ccd0', x, 1.12, z);
    k.box(0.92, 0.3, 0.4, '#3a2a24', 0, 0.62, -0.42).box(0.92, 0.32, 0.42, '#8f2f2a', 0, 0.62, 0.85).box(0.92, 0.45, 0.07, '#8f2f2a', 0, 1, 1.1).box(0.7, 0.05, 0.05, '#222', 0, 1.05, -0.95).ball(0.09, '#fff3c4', 0, 0.95, -1.25);
    k.wheel(0.26, 0.09, 0, -1.1).wheel(0.26, 0.09, -0.46, 0.95).wheel(0.26, 0.09, 0.46, 0.95);
  } else if (kind === 'auto') {
    k.box(1.2, 0.62, 2.3, '#1f7a4a', 0, 0.62, 0.1).box(1.25, 0.1, 2, '#e8c22c', 0, 1.72, 0.2).box(1.2, 0.8, 0.06, '#e8c22c', 0, 1.3, 1.2).box(0.95, 0.6, 0.04, '#9fb8c4', 0, 1.32, -0.9, [0.2, 0, 0]).box(0.5, 0.5, 0.5, '#1f7a4a', 0, 0.62, -1.15);
    for (const x of [-0.58, 0.58]) k.box(0.05, 0.9, 0.05, '#222', x, 1.3, -0.72).box(0.05, 0.9, 0.05, '#222', x, 1.3, 0.35);
    k.box(1, 0.3, 0.45, '#2a2522', 0, 0.98, 0.8).wheel(0.24, 0.1, 0, -1.15).wheel(0.24, 0.1, -0.55, 0.85).wheel(0.24, 0.1, 0.55, 0.85);
  } else if (kind === 'bike') {
    const c = one(['#1d1d20', '#a32b25', '#23457f', '#3c3f42', '#7a2f5d']);
    k.wheel(0.3, 0.09, 0, -0.68).wheel(0.3, 0.1, 0, 0.64).box(0.22, 0.24, 0.5, c, 0, 0.82, -0.18).box(0.24, 0.1, 0.72, '#17171a', 0, 0.84, 0.36).box(0.2, 0.3, 0.42, '#6d7073', 0, 0.46, -0.05).box(0.06, 0.65, 0.07, '#b9bcc0', 0, 0.66, -0.62, [0, 0, 0]);
    k.box(0.68, 0.04, 0.04, '#222', 0, 1.05, -0.5).ball(0.09, '#fff3c4', 0, 0.92, -0.7).box(0.06, 0.06, 0.7, '#b9bcc0', 0.14, 0.32, 0.42).box(0.12, 0.08, 0.05, '#c22', 0, 0.86, 0.76);
  } else if (kind === 'car') {
    const c = one(['#e9e8e4', '#b9bec2', '#9c2b27', '#2b4a78', '#4b4f52', '#8a7a5a']);
    const suv = r() < 0.4;
    const h = suv ? 0.72 : 0.6;
    k.box(1.62, h, 3.8, c, 0, 0.3 + h / 2, 0).box(1.46, suv ? 0.66 : 0.52, suv ? 2.7 : 2, '#1f282d', 0, 0.3 + h + 0.26, suv ? 0.45 : 0.25).box(1.4, 0.07, suv ? 2.6 : 1.7, c, 0, 0.3 + h + (suv ? 0.62 : 0.55), suv ? 0.45 : 0.3);
    k.box(1.66, 0.16, 0.14, '#2c2c2e', 0, 0.42, -1.92).box(1.66, 0.16, 0.14, '#2c2c2e', 0, 0.42, 1.92).box(0.34, 0.14, 0.06, '#fff3c4', -0.58, 0.72, -1.9).box(0.34, 0.14, 0.06, '#fff3c4', 0.58, 0.72, -1.9).box(0.24, 0.2, 0.05, '#c22', -0.64, 0.74, 1.9).box(0.24, 0.2, 0.05, '#c22', 0.64, 0.74, 1.9);
    for (const x of [-0.76, 0.76]) k.wheel(suv ? 0.35 : 0.3, 0.2, x, -1.2).wheel(suv ? 0.35 : 0.3, 0.2, x, 1.2);
  } else if (kind === 'bus') {
    const c = one(['#2f6fb0', '#c94f2e', '#3a8a63']);
    k.box(2.35, 2.2, 9, '#efece2', 0, 1.75, 0).box(2.4, 0.5, 9.02, c, 0, 1.05, 0).box(2.4, 0.75, 8.2, '#26323a', 0, 2.15, 0.2).box(2.1, 0.9, 0.05, '#6f8893', 0, 2.1, -4.52).box(1.8, 0.35, 5, '#8a7a5a', 0, 3.05, 1);
    for (const x of [-1.05, 1.05]) k.wheel(0.48, 0.28, x, -2.9).wheel(0.48, 0.28, x, 2.7);
  } else {
    k.box(2.3, 1.7, 1.7, '#d97b1f', 0, 1.75, -2.85).box(2.1, 0.7, 0.05, '#26323a', 0, 2.05, -3.72).box(2.36, 0.3, 1.75, '#1f5f8f', 0, 2.7, -2.85).box(2.4, 1.5, 5.4, one(['#8f3a2a', '#2f6b52', '#8a6a2f']), 0, 1.9, 0.95).box(2.42, 0.16, 5.42, '#f0c33a', 0, 2.55, 0.95).box(2.1, 0.5, 5, '#3a352f', 0, 2.75, 0.95).box(2, 0.25, 7, '#2a2a2c', 0, 0.85, 0);
    for (const x of [-1, 1]) k.wheel(0.5, 0.3, x, -2.7).wheel(0.5, 0.3, x, 1.6).wheel(0.5, 0.3, x, 2.75);
  }
  return k.mesh();
}
