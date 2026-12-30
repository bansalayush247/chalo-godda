import * as THREE from 'three';
import { grain } from '../kit';
import { models } from '../street/models';
import { picture, shines } from '../street/surfaces';

/** The three paints of a vehicle: base, window band and line or upper wall. */
export type Livery = [string, string, string];
export type Detail = '' | '-far';
interface Put { name: string; m: THREE.Matrix4; tints: Livery }

let shapes = new Map<string, THREE.BufferGeometry>();
const coats: THREE.MeshStandardMaterial[] = [];
/** How brightly the lamps inside the coaches burn, from 0 to 1. */
export const lit = { value: 0 };
export const glow = { value: 0 };
let within: THREE.MeshStandardMaterial;

/** Paint that carries the dust of the line: thrown up from below, washed down from the roof, soot on top. */
function weathered(map: THREE.Texture, facts: THREE.Texture, slopes: THREE.Texture, seed: number, lamps = lit): THREE.MeshStandardMaterial {
  const m = shines(new THREE.MeshStandardMaterial({ map, aoMap: facts, roughnessMap: facts, metalnessMap: facts, normalMap: slopes, metalness: 1, roughness: 1, vertexColors: true, side: THREE.DoubleSide }), 0.8);
  m.customProgramCacheKey = () => 'rolling stock';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grainMap: grain, seed: { value: seed }, lamps });
    s.vertexShader = `varying vec3 vBody;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBody = position;');
    s.fragmentShader = `varying vec3 vBody;\nuniform sampler2D grainMap;\nuniform float seed;\nuniform float lamps;\n${s.fragmentShader}`
      .replace('#include <color_fragment>', `
  float within = step(0.6, vColor.a);
  diffuseColor.rgb *= vColor.rgb * vColor.rgb * (0.4 + 0.6 * texture2D(aoMap, vMapUv).r);
  vec2 wall = vec2(vBody.z + vBody.x * 0.37 + seed, vBody.y);
  float patchy = texture2D(grainMap, wall * vec2(0.09, 0.21)).b;
  float fine = texture2D(grainMap, wall * vec2(0.6, 0.9)).g;
  float run = texture2D(grainMap, vec2(wall.x * 0.7, wall.y * 0.045)).g;
  float dust = smoothstep(2.3, 0.7, vBody.y + (patchy - 0.5) * 1.6) * (0.3 + 0.5 * fine);
  dust += smoothstep(0.52, 0.78, run) * smoothstep(3.5, 2.2, vBody.y) * 0.22;
  float top = smoothstep(3.3, 3.75, vBody.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.135, 0.085) * (0.55 + fine), clamp(dust, 0.0, 0.62) * (1.0 - within));
  diffuseColor.rgb *= mix(1.0, 0.5 + 0.62 * patchy + 0.25 * fine, top * (1.0 - within));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += within * lamps * diffuseColor.rgb * vec3(1.0, 0.86, 0.62) * mix(1.5, 9.0, step(vColor.a, 0.9));');
  };
  return m;
}

export async function loadStock(): Promise<void> {
  const [set, map, facts, slopes] = await Promise.all([models('trains'), picture('trains.jpg', true, false), picture('trains-facts.jpg', false, false), picture('trains-slopes.jpg', false, false)]);
  shapes = set;
  for (let i = 0; i < 4; i++) coats.push(weathered(map, facts, slopes, i * 17.3));
  within = weathered(map, facts, slopes, 5, glow);
}
/** One of four coats of dirt, so that coaches of one kind do not look the same. */
export const coatOf = (i: number): THREE.MeshStandardMaterial => coats[i % coats.length];
/** The look of the coach the player sits in, where real lamps do most of the lighting. */
export const inner = (): THREE.MeshStandardMaterial => within;

const LAMP: Record<number, number> = { 255: 255, 191: 191 };
const paints = new Map<string, [number, number, number]>();
/** Paints are kept as square roots, because a byte is too coarse for dark ones. */
function mixed(color: string): [number, number, number] {
  let c = paints.get(color);
  if (!c) {
    const q = new THREE.Color(color);
    paints.set(color, (c = [q.r, q.g, q.b].map((v) => Math.round(Math.sqrt(Math.min(1, v)) * 255)) as [number, number, number]));
  }
  return c;
}

/** Puts parts together into one vehicle, piece by piece. */
export class Yardwork {
  private list: Put[] = [];
  constructor(private tints: Livery) {}
  put(name: string, x: number, y: number, z: number, ry = 0, size: [number, number, number] = [1, 1, 1], tints = this.tints): this {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(...size));
    this.list.push({ name, m, tints });
    return this;
  }
  join(end: Detail): THREE.BufferGeometry {
    const all = this.list.map((q) => {
      const g = shapes.get(q.name + end);
      if (!g) throw new Error(`no part called ${q.name}`);
      const of = (k: string): ArrayLike<number> => (g.attributes[k] as THREE.BufferAttribute).array;
      return { ...q, p: of('position'), n: of('normal'), uv: of('uv'), c: of('color'), ix: (g.index as THREE.BufferAttribute).array };
    });
    const count = all.reduce((n, q) => n + q.p.length / 3, 0);
    const [p, n, uv, c, ix] = [new Float32Array(count * 3), new Int8Array(count * 4), new Float32Array(count * 2), new Uint8Array(count * 4), new Uint32Array(all.reduce((k, q) => k + q.ix.length, 0))];
    const way = new THREE.Matrix3();
    let [o, e] = [0, 0];
    for (const q of all) {
      const [a, b] = [q.m.elements, way.getNormalMatrix(q.m).elements];
      const coat = q.tints.map(mixed);
      const own = q.p.length / 3;
      for (let i = 0; i < own; i++) {
        const [x, y, z, k] = [q.p[i * 3], q.p[i * 3 + 1], q.p[i * 3 + 2], o + i];
        p[k * 3] = a[0] * x + a[4] * y + a[8] * z + a[12];
        p[k * 3 + 1] = a[1] * x + a[5] * y + a[9] * z + a[13];
        p[k * 3 + 2] = a[2] * x + a[6] * y + a[10] * z + a[14];
        const [u, v, w] = [q.n[i * 4], q.n[i * 4 + 1], q.n[i * 4 + 2]];
        const [r, s, t] = [b[0] * u + b[3] * v + b[6] * w, b[1] * u + b[4] * v + b[7] * w, b[2] * u + b[5] * v + b[8] * w];
        const l = 127 / (Math.hypot(r, s, t) || 1);
        n[k * 4] = r * l; n[k * 4 + 1] = s * l; n[k * 4 + 2] = t * l;
        const kind = q.c[i * 4];
        const tint = kind > 180 ? coat[0] : kind > 90 ? coat[1] : kind > 40 ? coat[2] : null;
        c[k * 4] = tint ? tint[0] : 255; c[k * 4 + 1] = tint ? tint[1] : 255; c[k * 4 + 2] = tint ? tint[2] : 255;
        c[k * 4 + 3] = LAMP[q.c[i * 4 + 1]] ?? 0;
      }
      uv.set(q.uv, o * 2);
      for (let i = 0; i < q.ix.length; i++) ix[e++] = q.ix[i] + o;
      o += own;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('normal', new THREE.BufferAttribute(n, 4, true)).setAttribute('uv', new THREE.BufferAttribute(uv, 2)).setAttribute('color', new THREE.BufferAttribute(c, 4, true)).setIndex(new THREE.BufferAttribute(ix, 1));
    g.computeBoundingSphere();
    return g;
  }
}
