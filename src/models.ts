import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './world';

/** Three planes that cut away whatever stands between the camera and an opened room. */
export const CLIP = [0, 1, 2].map(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6));
export const paint = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: CLIP });
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: CLIP });
const skin = new THREE.MeshLambertMaterial({ vertexColors: true });
const crowd = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: CLIP });
export type V3 = [number, number, number];

/** Collects coloured primitives and merges them into one mesh. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];
  private bone = -1;
  get size(): number {
    return this.parts.length;
  }
  /** Adds any geometry. rot turns it about its own origin (YXZ order), at then moves it. */
  add(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, rot?: V3, at?: V3): this {
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.index) g.setIndex([...Array(n).keys()]);
    if (this.bone >= 0) this.tie(g, () => [this.bone, 0, 0, 0, 1, 0, 0, 0]);
    g.translate(x, y, z);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot, 'YXZ')));
    if (at) g.translate(...at);
    this.parts.push(g);
    return this;
  }
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, rot?: V3, at?: V3): this {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rot, at);
  }
  cyl(top: number, bottom: number, h: number, color: string, x: number, y: number, z: number, seg = 10, rot?: V3, at?: V3): this {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, seg), color, x, y, z, rot, at);
  }
  ball(r: number, color: string, x: number, y: number, z: number, scale?: V3, seg = 8): this {
    const g = new THREE.SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.75)));
    if (scale) g.scale(...scale);
    return this.add(g, color, x, y, z);
  }
  /** Spins a profile of [radius, height] points: domes, pots, bells, pillars. */
  lathe(profile: [number, number][], color: string, x: number, y: number, z: number, seg = 14): this {
    return this.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), color, x, y, z);
  }
  /** Extrudes an outline of [x, y] points by depth, centred on z. */
  prism(points: [number, number][], depth: number, color: string, x: number, y: number, z: number, rot?: V3, at?: V3): this {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), { depth, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -depth / 2);
    return this.add(g, color, x, y, z, rot, at);
  }
  /** A pipe or wire through points. */
  tube(points: V3[], r: number, color: string, seg = 5): this {
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), Math.max(2, points.length * 3), r, seg), color);
  }
  ring(R: number, r: number, color: string, x: number, y: number, z: number, rot?: V3, arc = Math.PI * 2): this {
    return this.add(new THREE.TorusGeometry(R, r, 6, 16, arc), color, 0, 0, 0, rot, [x, y, z]);
  }
  wheel(r: number, w: number, x: number, z: number): this {
    this.add(new THREE.CylinderGeometry(r, r, w, 14), '#1b1b1c', 0, 0, 0, [0, 0, Math.PI / 2], [x, r, z]);
    return this.add(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 10), '#9a9da0', 0, 0, 0, [0, 0, Math.PI / 2], [x, r, z]);
  }
  /** Changes the part added last, before anything else is added. */
  last(fn: (g: THREE.BufferGeometry) => void): this {
    fn(this.parts[this.parts.length - 1]);
    return this;
  }
  /** Copies everything from another kit to a new spot. */
  stamp(from: Kit, x: number, y: number, z: number, ry = 0, s = 1): this {
    const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);
    for (const p of from.parts) this.parts.push(p.clone().applyMatrix4(m));
    return this;
  }
  /** Ties the next parts to one bone of a person. */
  on(bone: number): this {
    this.bone = bone;
    return this;
  }
  tie(g: THREE.BufferGeometry, at: (x: number, y: number) => number[]): void {
    const p = g.attributes.position;
    const [ids, w] = [new Uint16Array(p.count * 4), new Float32Array(p.count * 4)];
    for (let i = 0; i < p.count; i++) {
      const v = at(p.getX(i), p.getY(i));
      ids.set(v.slice(0, 4), i * 4);
      w.set(v.slice(4), i * 4);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(ids, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
  }
  geometry(): THREE.BufferGeometry {
    return mergeGeometries(this.parts);
  }
  mesh(material: THREE.Material = paint): THREE.Mesh {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = material !== glow;
    return m;
  }
}

const SKIN = ['#8d5a3b', '#a06a45', '#74482f', '#b07a52', '#96623f'];
const CLOTH = ['#b5402f', '#2f5f8f', '#e0b23c', '#3f7d55', '#d9d4c7', '#7a3f6d', '#d97a34', '#3a3f4a', '#c9577a', '#5f8f8f', '#6d4a34', '#8fa0b5'];
const WOOL = ['#7a2f3a', '#2f4a6b', '#4a5a3a', '#8a6a3f', '#5a5a60', '#a8542f', '#3f3a4f'];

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

const REST: [number, number, number, number][] = [[-1, 0, 0.86, 0], [0, 0, 0.16, 0], [1, 0, 0.46, 0], [1, -0.19, 0.37, 0], [3, 0, -0.27, 0], [1, 0.19, 0.37, 0], [5, 0, -0.27, 0], [0, -0.09, 0, 0], [7, 0, -0.42, 0], [0, 0.09, 0, 0], [9, 0, -0.42, 0]];

/** Cloth from the waist down follows both legs and folds at the knees. */
function skirt(k: Kit, top: number, bottom: number, r0: number, r1: number, color: string): void {
  const g = new THREE.CylinderGeometry(r0, r1, top - bottom, 14, 7, true);
  g.scale(1, 1, 0.78);
  k.add(g, color, 0, (top + bottom) / 2, 0).last((q) => k.tie(q, (x, y) => {
    if (y > 0.87) return [0, 0, 0, 0, 1, 0, 0, 0];
    const [R, T] = [Math.min(1, Math.max(0, 0.5 + x / 0.2)), Math.min(1, Math.max(0, (0.5 - y) / 0.12))];
    return [7, 8, 9, 10, (1 - R) * (1 - T), (1 - R) * T, R * (1 - T), R * T];
  }));
}

function body(o: Look): THREE.BufferGeometry {
  const k = new Kit();
  const full = o.over === 'sweater' || o.over === 'jacket';
  const chest = full ? o.accent : o.top;
  const trousers = ['shirt', 'kurta', 'salwar', 'coat', 'uniform'].includes(o.wear);
  k.on(2).cyl(0.048, 0.056, 0.12, o.skin, 0, 1.475, 0).ball(1, o.skin, 0, 1.6, 0, [0.09, 0.12, 0.103], 12).ball(0.022, o.skin, -0.092, 1.595, 0.008).ball(0.022, o.skin, 0.092, 1.595, 0.008);
  k.box(0.024, 0.042, 0.03, o.skin, 0, 1.592, -0.108, [0, 0, 0]).box(0.046, 0.009, 0.01, '#7a3b33', 0, 1.545, -0.093);
  for (const x of [-0.036, 0.036]) k.ball(0.0175, '#f1ece2', x, 1.62, -0.088).ball(0.0105, '#191210', x, 1.62, -0.1015).box(0.042, 0.008, 0.012, o.hair, x, 1.65, -0.096);
  if (o.face === 'moustache' || o.face === 'beard') k.box(0.058, 0.014, 0.014, o.hair, 0, 1.561, -0.1);
  if (o.face === 'beard') k.ball(1, o.hair, 0, 1.53, -0.038, [0.078, 0.06, 0.066]);
  if (o.face === 'glasses') for (const x of [-0.037, 0.037]) k.ring(0.024, 0.003, '#1b1b1d', x, 1.62, -0.11).box(0.002, 0.004, 0.1, '#1b1b1d', x * 2.5, 1.624, -0.06);
  if (o.head === 'bare' || o.head === 'pallu' || o.head === 'skullcap' || o.head === 'police' || o.head === 'cap') k.ball(1, o.hair, 0, 1.648, 0.018, [0.099, 0.1, 0.112], 12);
  if (o.head === 'cap') k.ball(1, o.accent, 0, 1.668, 0.012, [0.108, 0.094, 0.118], 12).ring(0.104, 0.017, o.accent, 0, 1.672, 0.008, [1.45, 0, 0]);
  if (o.head === 'skullcap') k.cyl(0.092, 0.099, 0.06, '#f0ece2', 0, 1.715, 0.014, 14);
  if (o.head === 'police') k.cyl(0.13, 0.1, 0.06, '#8a7350', 0, 1.735, 0.01, 16).box(0.15, 0.008, 0.07, '#1c1a18', 0, 1.7, -0.11, [0, 0, 0]);
  if (o.head === 'helmet') k.ball(1, o.accent, 0, 1.63, 0.012, [0.135, 0.145, 0.15], 14).box(0.2, 0.09, 0.02, '#20262c', 0, 1.625, -0.135);
  if (o.head === 'monkey') k.ball(1, o.accent, 0, 1.632, 0.03, [0.112, 0.135, 0.118], 12).cyl(0.085, 0.11, 0.12, o.accent, 0, 1.475, 0.008, 12).ball(0.022, o.accent, 0, 1.775, 0.02);
  if (o.head === 'gamcha') k.ball(1, '#c84a34', 0, 1.655, 0.014, [0.112, 0.1, 0.122], 12).ring(0.106, 0.022, '#e8dcc4', 0, 1.672, 0.01, [1.45, 0, 0]);
  if (o.woman) {
    k.ball(0.007, '#b3202a', 0, 1.662, -0.103);
    if (o.head === 'pallu') k.ball(1, o.low, 0, 1.645, 0.03, [0.112, 0.118, 0.12], 12).cyl(0.1, 0.15, 0.22, o.low, 0, 1.46, 0.035, 12);
    else k.ball(0.048, o.hair, 0, 1.6, 0.125).cyl(0.022, 0.012, 0.36, o.hair, 0, 1.4, 0.125, 6);
  }
  const wide = o.over === 'jacket' ? 1.12 : full || o.over === 'vest' ? 1.05 : 1;
  k.on(1).cyl(0.162, 0.142, 0.42, o.over === 'vest' ? o.accent : chest, 0, 1.17, 0, 14).last((g) => g.scale(wide, 1, 0.68 * wide)).ball(1, chest, 0, 1.375, 0, [0.188 * wide, 0.082, 0.112 * wide], 12);
  if (o.wear === 'uniform') k.box(0.3, 0.035, 0.225, '#2b1d14', 0, 0.985, 0).box(0.05, 0.03, 0.01, '#c9a24a', 0, 0.985, -0.115).box(0.05, 0.05, 0.01, o.top, -0.08, 1.28, -0.113);
  if (['shirt', 'uniform', 'coat'].includes(o.wear)) k.box(0.012, 0.34, 0.012, '#efe9db', 0, 1.2, -0.112 * wide).box(0.1, 0.03, 0.05, o.top, 0, 0, 0, [0.4, 0, 0], [0, 1.44, -0.055]);
  if (o.over === 'shawl') k.lathe([[0.27, 0], [0.262, 0.14], [0.235, 0.32], [0.17, 0.46], [0.075, 0.53]], o.accent, 0, 0.93, 0, 14).last((g) => g.scale(1, 1, 0.76)).box(0.16, 0.42, 0.02, o.accent, 0, 0, 0, [0, 0, 0.12], [0.07, 1.12, -0.2]);
  if (o.over === 'apron') k.box(0.27, 0.5, 0.02, '#e9e2d2', 0, 1.1, -0.115).box(0.3, 0.02, 0.24, '#b9b09c', 0, 1.02, 0);
  if (o.neck === 'muffler') k.ring(0.075, 0.032, o.accent, 0, 1.455, 0, [1.57, 0, 0]).box(0.07, 0.3, 0.02, o.accent, 0.06, 1.28, -0.125);
  if (o.neck === 'gamcha') k.ring(0.085, 0.024, '#d9553a', 0, 1.44, 0.005, [1.57, 0, 0]).box(0.07, 0.36, 0.016, '#d9553a', -0.09, 1.24, -0.12).box(0.07, 0.36, 0.016, '#e8dcc4', 0.09, 1.24, -0.12);
  if (o.neck === 'mala') k.ring(0.1, 0.009, '#d98a1f', 0, 1.36, -0.05, [0.5, 0, 0]);
  if (o.neck === 'stethoscope') k.ring(0.085, 0.008, '#26282c', 0, 1.43, 0, [1.57, 0, 0]).box(0.01, 0.22, 0.01, '#26282c', 0.06, 1.3, -0.12).cyl(0.02, 0.02, 0.012, '#c9ccd0', 0.06, 1.18, -0.125, 10);
  if (o.neck === 'tie') k.box(0.036, 0.24, 0.012, o.accent, 0, 1.29, -0.122);
  k.on(0).ball(1, trousers ? o.low : o.wear === 'saree' ? o.low : o.low, 0, 0.9, 0, [0.15, 0.11, 0.112], 12);
  if (o.wear === 'saree') {
    skirt(k, 0.99, 0.05, 0.166, 0.2, o.low);
    skirt(k, 0.13, 0.045, 0.2, 0.206, o.accent);
    if (o.over !== 'shawl') k.on(1).box(0.15, 0.56, 0.022, o.low, 0, 0, 0, [0, 0, 0.52], [0.02, 1.2, -0.118]).ball(1, o.low, -0.12, 1.405, 0, [0.09, 0.04, 0.12]);
    k.on(1).box(0.17, 0.8, 0.02, o.low, -0.1, 1.02, 0.122).box(0.17, 0.05, 0.024, o.accent, -0.1, 0.64, 0.122);
  } else if (o.wear === 'lungi' || o.wear === 'dhoti') {
    skirt(k, 0.99, o.wear === 'lungi' ? 0.14 : 0.3, 0.167, 0.186, o.low);
    if (o.wear === 'lungi') for (const y of [0.3, 0.5, 0.7]) skirt(k, y + 0.02, y, 0.19 - y * 0.02, 0.1905 - y * 0.02, '#e8e0cc');
  }
  if (['kurta', 'salwar', 'coat'].includes(o.wear)) skirt(k, 1.02, o.wear === 'coat' ? 0.45 : 0.5, 0.166, 0.196, o.wear === 'coat' ? '#f2f1ec' : o.top);
  if (o.wear === 'salwar') k.on(1).ring(0.13, 0.022, o.accent, 0, 1.39, -0.045, [0.75, 0, 0]).box(0.09, 0.5, 0.016, o.accent, -0.1, 1.18, 0.12).box(0.09, 0.5, 0.016, o.accent, 0.1, 1.18, 0.12);
  const long = full || o.wear === 'coat' || o.wear === 'kurta';
  const sleeve = full ? o.accent : o.wear === 'coat' ? '#f2f1ec' : o.top;
  for (const [x, arm, leg] of [[-0.19, 3, 7], [0.19, 5, 9]]) {
    k.on(arm).ball(0.056 * wide, sleeve, x, 1.375, 0).cyl(0.05 * wide, 0.043 * wide, 0.27, sleeve, x, 1.25, 0);
    k.on(arm + 1).ball(0.041 * wide, long ? sleeve : o.skin, x, 1.12, 0).cyl(0.039 * (long ? wide : 1), 0.03 * (long ? wide * 1.08 : 1), 0.24, long ? sleeve : o.skin, x, 0.995, 0).ball(1, o.skin, x, 0.838, -0.004, [0.027, 0.05, 0.02]).box(0.014, 0.04, 0.016, o.skin, x - Math.sign(x) * 0.024, 0.856, -0.012);
    if (o.woman) for (let i = 0; i < 3; i++) k.ring(0.034, 0.005, i === 1 ? '#c22f3a' : '#d9a92f', x, 0.9 + i * 0.013, 0, [1.57, 0, 0]);
    const lx = Math.sign(x) * 0.09;
    const bare = o.wear === 'saree' || o.wear === 'lungi' || o.wear === 'dhoti';
    k.on(leg).cyl(0.078, 0.063, 0.43, bare ? o.skin : o.low, lx, 0.65, 0);
    k.on(leg + 1).ball(0.062, bare ? o.skin : o.low, lx, 0.44, 0).cyl(bare ? 0.05 : 0.061, bare ? 0.035 : 0.055, 0.36, bare ? o.skin : o.low, lx, 0.25, 0);
    k.ball(1, bare ? o.skin : '#2a211b', lx, 0.045, -0.045, [0.043, 0.042, 0.11]).box(0.085, 0.02, 0.23, '#3a2a1e', lx, 0.011, -0.045);
  }
  return k.geometry();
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
    const rest: Arms = this.driving ? [0.8, 0.1, 0.55, 0.8, -0.1, 0.55, 0, 0] : this.at === 'sit' ? [0.35, 0.12, 0.95, 0.35, -0.12, 0.95, 0, 0] : this.at === 'floor' || this.at === 'squat' ? [0.6, 0.05, 0.7, 0.6, -0.05, 0.7, 0, this.at === 'squat' ? -0.35 : 0] : [-s * 0.75, -0.06, 0.16 + go * 0.4, s * 0.75, 0.06, 0.16 + go * 0.4, 0, -go * 0.08];
    const want = this.doing ? ACTS[this.doing.kind](this.phase * 0.7) : rest;
    const k = dt ? 1 - Math.exp(-(this.doing ? 13 : 11) * dt) : 1;
    this.now = this.now.map((v, i) => v + (want[i] - v) * k) as Arms;
    const [hips, chest, head, aL, fL, aR, fR, lL, sL, lR, sR] = this.bones;
    const n = this.now;
    aL.rotation.set(n[0], 0, n[1]);
    fL.rotation.x = n[2];
    aR.rotation.set(n[3], 0, n[4]);
    fR.rotation.x = n[5];
    head.rotation.set(n[6], -this.glance, 0);
    chest.rotation.x = n[7] + (go ? 0 : Math.sin(this.phase) * 0.008);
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
