import * as THREE from 'three';
import { models } from './models';
import { coat } from './props';

export type Part = 'pcc' | 'square' | 'tube' | 'rail' | 'arm-angle' | 'arm-vee' | 'arm-timber' | 'lamp' | 'coil' | 'coil-big' | 'box' | 'stay' | 'transformer';
interface Placed { part: Part; x: number; y: number; z: number; ry: number }
type V3 = [number, number, number];

/** Small parts are not worth drawing from afar. */
const SMALL: Part[] = ['coil', 'coil-big', 'box', 'stay'];
const [NEAR, FAR, TINY] = [34, 1050, 190];

let shapes = new Map<string, THREE.BufferGeometry>();
let look: THREE.MeshStandardMaterial;
export async function loadPoles(): Promise<void> {
  [shapes, look] = await Promise.all([models('poles'), coat('poles')]);
  look.vertexColors = false;
  for (const g of shapes.values()) g.deleteAttribute('color');
}

/** All parts of all poles in one batch; each shows its fine or its plain shape. */
class Grid {
  private batch: THREE.BatchedMesh | null = null;
  private ids = new Map<string, number>();
  private shown: number[] = [];
  constructor(private set: Placed[]) {}
  place(): THREE.BatchedMesh {
    const all = [...shapes];
    const batch = new THREE.BatchedMesh(this.set.length, all.reduce((n, [, g]) => n + g.attributes.position.count, 0), all.reduce((n, [, g]) => n + (g.index?.count ?? 0), 0), look);
    for (const [name, g] of all) this.ids.set(name, batch.addGeometry(g));
    const m = new THREE.Matrix4();
    for (const p of this.set) batch.setMatrixAt(batch.addInstance(this.ids.get(`${p.part}-far`) ?? 0), m.makeRotationY(p.ry).setPosition(p.x, p.y, p.z));
    this.shown = this.set.map(() => 1);
    batch.sortObjects = false;
    batch.castShadow = batch.receiveShadow = true;
    batch.name = 'poles';
    this.batch = batch;
    return batch;
  }
  /** Chooses the shapes for someone who stands at x, z. */
  look(x: number, z: number): void {
    const { batch } = this;
    if (!batch) return;
    this.set.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.z - z);
      const want = d < NEAR ? 2 : d < (SMALL.includes(p.part) ? TINY : FAR) ? 1 : 0;
      if (want === this.shown[i]) return;
      this.shown[i] = want;
      batch.setVisibleAt(i, want > 0);
      if (want) batch.setGeometryIdAt(i, this.ids.get(want === 2 ? p.part : `${p.part}-far`) ?? 0);
    });
  }
}
export function cables(): { grid: Grid; set: Placed[] } {
  const set: Placed[] = [];
  return { grid: new Grid(set), set };
}

const pixel = { value: 1 / 900 };
/** A cable is a strip that always turns to the eye and never gets thinner than a hair on the screen. */
const cable = new THREE.MeshBasicMaterial({ color: '#1d1c1b', side: THREE.DoubleSide });
cable.onBeforeCompile = (s) => {
  s.uniforms.pixel = pixel;
  s.vertexShader = `attribute vec4 way;\nuniform float pixel;\nvarying float vEdge;\n${s.vertexShader}`.replace('#include <project_vertex>', `
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  vec3 across = normalize(cross((modelViewMatrix * vec4(way.xyz, 0.0)).xyz, isOrthographic ? vec3(0.0, 0.0, -1.0) : mvPosition.xyz));
  mvPosition.xyz += across * sign(way.w) * max(abs(way.w), (isOrthographic ? 0.0 : -mvPosition.z) * pixel / projectionMatrix[1][1]);
  vEdge = sign(way.w);
  gl_Position = projectionMatrix * mvPosition;`);
  s.fragmentShader = `varying float vEdge;\n${s.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= 1.0 + 2.2 * smoothstep(0.75, 0.0, abs(vEdge - 0.25));');
};

/** Hanging cables of one part of the town. */
export class Lines {
  private p: number[] = [];
  private way: number[] = [];
  private ix: number[] = [];
  add(a: V3, b: V3, sag: number, r: number): void {
    const steps = sag ? 10 : 1;
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i <= steps; i++) {
      const [q, u, v] = [at(i / steps), at(i / steps - 0.02), at(i / steps + 0.02)];
      const n = this.p.length / 3;
      for (const s of [r, -r]) { this.p.push(...q); this.way.push(v[0] - u[0], v[1] - u[1], v[2] - u[2], s); }
      if (i < steps) this.ix.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
  }
  mesh(): THREE.Mesh {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)).setAttribute('way', new THREE.Float32BufferAttribute(this.way, 4)).setIndex(this.ix);
    const m = new THREE.Mesh(g, cable);
    const size = new THREE.Vector2();
    m.onBeforeRender = (r) => { pixel.value = 1.1 / r.getDrawingBufferSize(size).y; };
    return m;
  }
}
