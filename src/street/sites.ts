import * as THREE from 'three';
import { models } from './models';
import { coat } from './props';

let shapes = new Map<string, THREE.BufferGeometry>();
let look: THREE.MeshStandardMaterial;
export async function loadSites(): Promise<void> {
  [shapes, look] = await Promise.all([models('sites'), coat('sites')]);
  look.vertexColors = false;
}

/** A landmark made in Blender, finer close by. */
export function site(name: string, near = 45): THREE.LOD {
  const lod = new THREE.LOD();
  [name, `${name}-far`].forEach((key, i) => {
    const g = shapes.get(key);
    if (!g) throw new Error(`no landmark called ${key}`);
    const m = new THREE.Mesh(g, look);
    m.castShadow = m.receiveShadow = true;
    lod.addLevel(m, i * near, 0.08);
  });
  return lod;
}
