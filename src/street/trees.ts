import * as THREE from 'three';
import type { Streamed } from '../city';
import type { World } from '../world';
import { models } from './models';
import { picture } from './surfaces';

const NEAR = 62;
const SORTS = ['mango', 'neem', 'gulmohar', 'bargad', 'palm', 'palm2', 'sheesham', 'nilgiri'];
/** Which kinds stand for the eight sorts of tree the map tells apart: three broad, two palms, three slender. */
const KIND = [0, 1, 2, 4, 5, 6, 7, 6];
const MOST = 150;
/** How much of its square a far picture fills, and how much smaller a palm is, as in tools/blender/trees.py. */
const [FILL, PALM] = [0.92, 0.83];
const PLANTS = ['grass', 'straw', 'weed'];

/** Leaves let the light through and have no dark side. */
function leafy(map: THREE.Texture): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <alphatest_fragment>', `
  // Small far leaves would thin out, so they are cut more gently.
  vec2 size = vec2(textureSize(map, 0));
  vec2 dx = dFdx(vMapUv * size), dy = dFdy(vMapUv * size);
  float level = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy))));
  if (diffuseColor.a * (1.0 + level * 0.3) < 0.42) discard;
  diffuseColor.a = 1.0;`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directDiffuse += reflectedLight.indirectDiffuse * vec3(0.3, 0.34, 0.08);');
  };
  return m;
}

/** The reach of the leaves in sixteen layers, leaving out the outermost twigs. */
function widths(g: THREE.BufferGeometry): number[] {
  const [p, layers] = [g.attributes.position, Array.from({ length: 16 }, () => [] as number[])];
  for (let i = 0; i < p.count; i++) layers[Math.min(15, Math.max(0, Math.floor(p.getY(i) * 16)))].push(Math.hypot(p.getX(i), p.getZ(i)));
  return layers.map((l) => (l.length < 6 ? 0 : l.sort((a, b) => a - b)[Math.floor(l.length * 0.92)]));
}

/** Trees and wild plants: real shapes around the player, flat pictures of the same trees farther off. */
export class Trees {
  private near: { wood: THREE.InstancedMesh; leaf: THREE.InstancedMesh }[] = [];
  private low: THREE.InstancedMesh[] = [];
  private flat: THREE.Object3D[] = [];
  private cells = new Map<string, number[]>();
  private spot = { value: new THREE.Vector2(1e6, 1e6) };
  /** How far the leaves of each kind reach at every sixteenth of its height, for a tree one metre tall. */
  private spread: number[][] = [];
  /** Places with a growth of their own: 0 for paved ground, 1 for a thin lawn. */
  readonly beds: { covers: (x: number, z: number) => boolean; grow: number }[] = [];
  private beside: { x: number; y: number; z: number; h: number; kind: number }[] = [];
  private constructor(private w: World, private scene: THREE.Scene, shapes: Map<string, THREE.BufferGeometry>, leaves: THREE.Texture, bark: THREE.Texture, slopes: THREE.Texture, far: THREE.Texture, out: Streamed[]) {
    const [leaf, wood] = [leafy(leaves), new THREE.MeshStandardMaterial({ map: bark, normalMap: slopes, vertexColors: true, roughness: 1 })];
    const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leaves, alphaTest: 0.4, side: THREE.DoubleSide });
    const shape = (name: string): THREE.BufferGeometry => { const g = shapes.get(name); if (!g) throw new Error(`no model called ${name}`); return g; };
    const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number): THREE.InstancedMesh => {
      const o = new THREE.InstancedMesh(g, m, n);
      o.count = 0;
      o.frustumCulled = false;
      o.castShadow = o.receiveShadow = true;
      scene.add(o);
      return o;
    };
    for (const s of SORTS) {
      const pair = { wood: many(shape(`${s}-wood`), wood, MOST), leaf: many(shape(`${s}-leaf`), leaf, MOST) };
      pair.leaf.customDepthMaterial = shade;
      this.spread.push(widths(pair.leaf.geometry));
      this.near.push(pair);
    }
    for (const p of PLANTS) { const o = many(shape(p), leaf, 900); o.castShadow = false; this.low.push(o); }
    this.sow(out, far);
  }
  static async grow(w: World, scene: THREE.Scene, out: Streamed[]): Promise<Trees> {
    const [shapes, leaves, bark, slopes, far] = await Promise.all([models('plants'), picture('leaves.webp', true, false), picture('bark.jpg', true), picture('bark-slopes.jpg'), picture('far-trees.webp', true, false)]);
    return new Trees(w, scene, shapes, leaves, bark, slopes, far, out);
  }

  /** The flat pictures: one mesh for every quarter of a kilometre, turned to the eye by the graphics card. */
  private sow(out: Streamed[], map: THREE.Texture): void {
    const { w } = this;
    const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.35 });
    m.onBeforeCompile = (s) => {
      s.uniforms.spot = this.spot;
      s.vertexShader = `attribute vec4 at;\nattribute float sort;\nuniform vec2 spot;\n${s.vertexShader}`
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n  float cell = mod(sort, 8.0);\n  float flip = sort > 7.5 ? 1.0 - uv.x : uv.x;\n  vMapUv = vec2((mod(cell, 4.0) + 0.5 + (flip - 0.5) * ${FILL}) * 0.25, (cell > 3.5 ? 0.0 : 0.5) + (0.5 + (uv.y - 0.5) * ${FILL}) * 0.5);`)
        .replace('#include <beginnormal_vertex>', 'vec2 to = normalize(cameraPosition.xz - at.xz);\n  vec3 objectNormal = normalize(vec3(to.x * 0.5 + to.y * position.x * 1.3, 0.75, to.y * 0.5 - to.x * position.x * 1.3));')
        .replace('#include <begin_vertex>', `float shown = distance(at.xz, spot) < ${NEAR.toFixed(1)} ? 0.0 : at.w;\n  vec3 transformed = at.xyz + vec3(to.y * position.x, position.y, -to.x * position.x) * shown * (cell > 3.5 && cell < 5.5 ? ${(1 / PALM).toFixed(4)} : 1.0);`);
    };
    const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    for (let i = 0; i < w.trees.length; i += 4) {
      const k = `${Math.floor(w.trees[i] / 250)},${Math.floor(w.trees[i + 1] / 250)}`;
      const l = this.cells.get(k);
      if (l) l.push(i);
      else this.cells.set(k, [i]);
    }
    this.cells.forEach((ids, k) => {
      const [cx, cz] = k.split(',').map(Number);
      const g = new THREE.InstancedBufferGeometry();
      g.index = quad.index;
      for (const name of ['position', 'normal', 'uv']) g.setAttribute(name, quad.attributes[name]);
      const [at, sort] = [new Float32Array(ids.length * 4), new Float32Array(ids.length)];
      let [low, high] = [Infinity, -Infinity];
      ids.forEach((i, n) => {
        const [x, z, h] = [w.trees[i], w.trees[i + 1], w.trees[i + 2]];
        const y = w.ground(x, z) - 0.1;
        [low, high] = [Math.min(low, y), Math.max(high, y + h)];
        at.set([x, y, z, h], n * 4);
        sort[n] = KIND[w.trees[i + 3]] + (Math.floor(x * 7) & 1) * 8;
      });
      g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4));
      g.setAttribute('sort', new THREE.InstancedBufferAttribute(sort, 1));
      g.instanceCount = ids.length;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3((cx + 0.5) * 250, (low + high) / 2, (cz + 0.5) * 250), 185 + (high - low) / 2);
      const o = new THREE.Mesh(g, m);
      o.visible = false;
      o.userData.flat = true;
      this.flat.push(o);
      this.scene.add(o);
      out.push({ x: (cx + 0.5) * 250, z: (cz + 0.5) * 250, far: 1500, o });
    });
  }

  /** Everything drawn as a tree or plant right now. */
  drawn(): THREE.Object3D[] {
    return [...this.near.flatMap((o) => [o.wood, o.leaf]), ...this.low, ...this.flat];
  }
  /** One tree of every kind, one metre tall. */
  kinds(): THREE.Object3D[] {
    return this.near.map((o) => new THREE.Group().add(new THREE.Mesh(o.wood.geometry, o.wood.material), new THREE.Mesh(o.leaf.geometry, o.leaf.material)));
  }
  kind(sort: number): number {
    return KIND[sort];
  }

  /** The trees whose leaves or trunk fill a point close to the player. */
  at(x: number, y: number, z: number): number[] {
    return this.beside.flatMap((t, i) => {
      const [d, up] = [Math.hypot(t.x - x, t.z - z), (y - t.y) / t.h];
      return up < 1.02 && d < Math.max(0.12 + t.h * 0.02, (this.spread[t.kind][Math.min(15, Math.max(0, Math.floor(up * 16)))]) * t.h + 0.25) ? [i] : [];
    });
  }

  /** Puts the real shapes around a point, when it has moved far enough. */
  update(x: number, z: number): void {
    if (Math.hypot(x - this.spot.value.x, z - this.spot.value.y) < 7) return;
    this.spot.value.set(x, z);
    const { w } = this;
    const [m, q, up, p, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3()];
    const count = this.near.map(() => 0);
    this.beside = [];
    for (let i = Math.floor((x - NEAR) / 250); i <= Math.floor((x + NEAR) / 250); i++)
      for (let j = Math.floor((z - NEAR) / 250); j <= Math.floor((z + NEAR) / 250); j++)
        for (const t of this.cells.get(`${i},${j}`) ?? []) {
          const [tx, tz, h] = [w.trees[t], w.trees[t + 1], w.trees[t + 2]];
          if (Math.hypot(tx - x, tz - z) >= NEAR) continue;
          const kind = KIND[w.trees[t + 3]];
          const n = count[kind];
          if (Math.hypot(tx - x, tz - z) < 34) this.beside.push({ x: tx, y: w.ground(tx, tz) - 0.1, z: tz, h, kind });
          if (n >= MOST) continue;
          count[kind]++;
          m.compose(p.set(tx, w.ground(tx, tz) - 0.1, tz), q.setFromAxisAngle(up, tx * 1.7), size.setScalar(h));
          this.near[kind].wood.setMatrixAt(n, m);
          this.near[kind].leaf.setMatrixAt(n, m);
        }
    this.near.forEach((o, k) => { for (const a of [o.wood, o.leaf]) { a.count = count[k]; a.visible = count[k] > 0; a.instanceMatrix.needsUpdate = true; } });
    this.weeds(x, z);
  }

  /** Tufts where nobody walks: along walls and off the road. The same spot always grows the same plant. */
  private weeds(x: number, z: number): void {
    const { w } = this;
    const [m, q, up, p, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3()];
    const count = this.low.map(() => 0);
    const luck = (a: number, b: number): number => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
    const R = 30;
    const STEP = 1.25;
    for (let i = Math.floor((x - R) / STEP); i <= (x + R) / STEP; i++)
      for (let j = Math.floor((z - R) / STEP); j <= (z + R) / STEP; j++) {
        const a = luck(i, j);
        const [px, pz] = [(i + luck(i + 9, j)) * STEP, (j + luck(i, j + 9)) * STEP];
        if (Math.hypot(px - x, pz - z) > R) continue;
        const bed = this.beds.find((o) => o.covers(px, pz));
        const g = w.ground(px, pz);
        if (w.depth(px, pz, g) > -0.1 || w.level(px, pz, g + 1) > g + 0.04) continue;
        const n = w.nearest(px, pz, 12);
        if ((n && n.dist < n.road.w / 2 + 1.25) || w.buildingAt(px, pz)) continue;
        const cov = w.landCover(px, pz);
        const nearWall = w.around(px, pz, 2.4).length > 0;
        const patch = Math.sin(px * 0.11 + Math.sin(pz * 0.07) * 2) * Math.sin(pz * 0.13 + 1.3);
        const chance = bed ? bed.grow * (0.5 + patch * 0.35)
          : cov === 50 ? (nearWall && !w.raw.places.some((pl) => Math.hypot(pl.dx - px, pl.dz - pz) < 3.6) ? 0.12 : 0.015)
          : 0.12 + Math.max(0, patch) * 0.55;
        if (a > chance) continue;
        const kind = a * 97 % 1 < 0.42 ? 1 : a * 97 % 1 < 0.85 ? 0 : 2;
        if (count[kind] >= 900) continue;
        const s = (0.22 + luck(i + 3, j + 5) * 0.34) * (bed ? 0.6 : 1);
        m.compose(p.set(px, g - 0.01, pz), q.setFromAxisAngle(up, a * 60), size.set(s * 1.25, s, s * 1.25));
        this.low[kind].setMatrixAt(count[kind]++, m);
      }
    this.low.forEach((o, k) => { o.count = count[k]; o.instanceMatrix.needsUpdate = true; });
  }
}
