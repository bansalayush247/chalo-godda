import * as THREE from 'three';

interface Level { shape: THREE.BufferGeometry; stuff: THREE.Material; /** Drawn up to this many metres away. */ reach: number }
const STEP = 5;

/** Many copies of one thing along the line: only those close to the player are drawn, the closest ones in full detail. */
export class Swarm {
  private meshes: THREE.InstancedMesh[];
  private last = [1e9, 1e9];
  private at: Float32Array;
  constructor(scene: THREE.Object3D, private spots: THREE.Matrix4[], private levels: Level[], shadow = true) {
    this.at = Float32Array.from(spots.flatMap((m) => [m.elements[12], m.elements[14]]));
    this.meshes = levels.map(({ shape, stuff, reach }) => {
      const m = new THREE.InstancedMesh(shape, stuff, Math.min(spots.length, this.most(reach + STEP)));
      m.castShadow = shadow;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
      return m;
    });
  }
  /** The most copies that can ever lie within a distance of one of them. */
  private most(reach: number): number {
    const cells = new Map<string, number>();
    for (let i = 0; i < this.at.length; i += 2) { const k = `${Math.floor(this.at[i] / reach)},${Math.floor(this.at[i + 1] / reach)}`; cells.set(k, (cells.get(k) ?? 0) + 1); }
    let best = 0;
    for (const k of cells.keys()) { const [a, b] = k.split(',').map(Number); let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += cells.get(`${a + i},${b + j}`) ?? 0; best = Math.max(best, n); }
    return best;
  }
  update(x: number, z: number): void {
    if (Math.hypot(x - this.last[0], z - this.last[1]) < STEP) return;
    this.last = [x, z];
    this.meshes.forEach((m) => { m.count = 0; });
    const far = this.levels[this.levels.length - 1].reach;
    for (let i = 0; i < this.spots.length; i++) {
      const d = Math.hypot(this.at[i * 2] - x, this.at[i * 2 + 1] - z);
      if (d > far) continue;
      const k = this.levels.findIndex((l) => d < l.reach);
      const m = this.meshes[k];
      if (m.count < m.instanceMatrix.count) m.setMatrixAt(m.count++, this.spots[i]);
    }
    for (const m of this.meshes) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
}
