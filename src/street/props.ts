import * as THREE from 'three';
import { CLIP } from '../kit';
import { models } from './models';
import { picture, shines } from './surfaces';

interface Shape { p: ArrayLike<number>; n: ArrayLike<number>; uv: ArrayLike<number> | null; c: ArrayLike<number> | null; ix: ArrayLike<number> }
interface Pile { at: number; parts: [string, ...number[]][] }
type Scale = number | [number, number, number];

/** The worn look shared by all things of one set: paint chosen by the game, and the light that reaches into a pile. */
export async function coat(name: string): Promise<THREE.MeshStandardMaterial> {
  const [map, facts, slopes] = await Promise.all([picture(`${name}.jpg`, true, false), picture(`${name}-facts.jpg`, false, false), picture(`${name}-slopes.jpg`, false, false)]);
  const m = shines(new THREE.MeshStandardMaterial({ map, aoMap: facts, roughnessMap: facts, metalnessMap: facts, normalMap: slopes, metalness: 1, roughness: 1, vertexColors: true, side: THREE.DoubleSide, clippingPlanes: CLIP }), 0.9);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= 0.45 + 0.55 * texture2D(aoMap, vMapUv).r;');
  };
  return m;
}

const clear = shines(new THREE.MeshStandardMaterial({ color: '#dfe9ea', roughness: 0.05, transparent: true, opacity: 0.2, side: THREE.DoubleSide, clippingPlanes: CLIP, depthWrite: false }), 2.4);
const shapes = new Map<string, Shape>();
let look: THREE.MeshStandardMaterial;

/** Reads the things from which the stalls are set up. */
export async function loadProps(): Promise<void> {
  const file = async (name: string): Promise<Response> => {
    const r = await fetch(`./street/${name}`);
    if (!r.ok) throw new Error(`${name} is missing`);
    return r;
  };
  const [set, list, light, m] = await Promise.all([models('stalls'), file('stalls-piles.json').then((r) => r.json() as Promise<Record<string, Pile>>), file('stalls-piles.bin').then((r) => r.arrayBuffer()), coat('stalls')]);
  look = m;
  for (const [name, g] of set) {
    const get = (k: string): ArrayLike<number> | null => (g.attributes[k] as THREE.BufferAttribute | undefined)?.array ?? null;
    shapes.set(name, { p: get('position') ?? [], n: get('normal') ?? [], uv: get('uv'), c: get('color'), ix: (g.index as THREE.BufferAttribute).array });
  }
  for (const [name, pile] of Object.entries(list)) shapes.set(name, heap(pile, name.endsWith('-far'), new Uint8Array(light)));
}

const shape = (name: string): Shape => {
  const s = shapes.get(name);
  if (!s) throw new Error(`nothing is called ${name}`);
  return s;
};

function heap({ at, parts }: Pile, far: boolean, light: Uint8Array): Shape {
  const used = parts.map(([name]) => shape(far ? `${name}-far` : name));
  const count = used.reduce((n, s) => n + s.p.length / 3, 0);
  const [p, n, uv, c, ix] = [new Float32Array(count * 3), new Float32Array(count * 4), new Float32Array(count * 2), new Uint8Array(count * 4), new Uint32Array(used.reduce((q, s) => q + s.ix.length, 0))];
  const m = new THREE.Matrix4();
  const [way, v] = [new THREE.Matrix3(), new THREE.Vector3()];
  let [o, e] = [0, 0];
  used.forEach((s, k) => {
    const [, ...f] = parts[k];
    m.set(f[0], f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[9], f[10], f[11], 0, 0, 0, 1);
    way.getNormalMatrix(m);
    for (let i = 0; i < s.p.length / 3; i++) {
      v.set(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]).applyMatrix4(m).toArray(p, (o + i) * 3);
      v.set(s.n[i * 4], s.n[i * 4 + 1], s.n[i * 4 + 2]).applyMatrix3(way).normalize().multiplyScalar(127).toArray(n, (o + i) * 4);
      c[(o + i) * 4 + 3] = light[at + o + i];
    }
    if (s.uv) uv.set(s.uv, o * 2);
    for (let i = 0; i < s.ix.length; i++) ix[e++] = s.ix[i] + o;
    o += s.p.length / 3;
  });
  return { p, n, uv, c, ix };
}

interface Put { name: string; m: THREE.Matrix4; tint: THREE.Color }
const PLAIN = new THREE.Color('#ffffff');

/** Puts things together into one mesh for close by and one for afar. */
export class Scene {
  private list: Put[] = [];
  get size(): number {
    return this.list.length;
  }
  /** Adds a thing by name. tint colours the parts of it that are painted. */
  put(name: string, x = 0, y = 0, z = 0, ry = 0, tint = '', size: Scale = 1, rx = 0, rz = 0): this {
    const [a, b, c] = typeof size === 'number' ? [size, size, size] : size;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(a, b, c));
    this.list.push({ name, m, tint: tint ? new THREE.Color(tint) : PLAIN });
    return this;
  }
  private join(end: '' | '-far' | '-glass'): THREE.BufferGeometry | null {
    const all = this.list.filter((q) => shapes.has(q.name + end)).map((q) => ({ ...q, s: shape(q.name + end) }));
    const count = all.reduce((n, q) => n + q.s.p.length / 3, 0);
    if (!count) return null;
    const [p, n, uv, c, ix] = [new Float32Array(count * 3), new Int8Array(count * 4), new Float32Array(count * 2), new Float32Array(count * 3), new Uint32Array(all.reduce((k, q) => k + q.s.ix.length, 0))];
    const [way, v] = [new THREE.Matrix3(), new THREE.Vector3()];
    let [o, e] = [0, 0];
    for (const { s, m, tint } of all) {
      way.getNormalMatrix(m);
      for (let i = 0; i < s.p.length / 3; i++) {
        v.set(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]).applyMatrix4(m).toArray(p, (o + i) * 3);
        v.set(s.n[i * 4], s.n[i * 4 + 1], s.n[i * 4 + 2]).applyMatrix3(way).normalize().multiplyScalar(127).round().toArray(n, (o + i) * 4);
        if (!s.c) continue;
        const [k, t] = [s.c[i * 4 + 3] / 255, s.c[i * 4] > 127 ? tint : PLAIN];
        c.set([t.r * k, t.g * k, t.b * k], (o + i) * 3);
      }
      if (s.uv) uv.set(s.uv, o * 2);
      for (let i = 0; i < s.ix.length; i++) ix[e++] = s.ix[i] + o;
      o += s.p.length / 3;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('normal', new THREE.BufferAttribute(n, 4, true)).setIndex(new THREE.BufferAttribute(ix, 1));
    if (end !== '-glass') g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)).setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  }
  build(far = 24): THREE.Group {
    const group = new THREE.Group();
    const lod = new THREE.LOD();
    (['', '-far'] as const).forEach((end, i) => {
      const g = this.join(end);
      if (!g) return;
      const m = new THREE.Mesh(g, look);
      m.castShadow = m.receiveShadow = true;
      lod.addLevel(m, i * far, 0.08);
    });
    group.add(lod);
    const g = this.join('-glass');
    if (g) { const m = new THREE.Mesh(g, clear); m.renderOrder = 1; group.add(m); }
    return group;
  }
}
