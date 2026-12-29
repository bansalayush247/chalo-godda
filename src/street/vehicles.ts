import * as THREE from 'three';
import { CLIP } from '../kit';
import { rng } from '../world';
import { models } from './models';
import { picture, shines } from './surfaces';

type Traffic = 'toto' | 'auto' | 'bike' | 'car' | 'jeep' | 'bus' | 'truck';
const SALE = ['scooter', 'escooter', 'sport', 'cruiser', 'sedan', 'pickup', 'tractor'] as const;
type Make = Traffic | (typeof SALE)[number];
interface Look { near: THREE.BufferGeometry; far: THREE.BufferGeometry; glass: THREE.BufferGeometry; paint: THREE.MeshStandardMaterial }

/** 0 by day, 1 at night: how bright lamps burn. */
export const lamps = { value: 0 };
const COLORS: Record<Traffic, string[]> = {
  toto: ['#1a56a8', '#1a56a8', '#b3241e', '#1f7a4c', '#c9791c', '#2a7f93'],
  auto: ['#1c6b40', '#1c6b40', '#25633a', '#1f3f6f'],
  bike: ['#141416', '#7d1a18', '#1b3566', '#2c2f33', '#141416', '#7a1f3f'],
  car: ['#d9d9d6', '#d9d9d6', '#9a9ea1', '#7d1f1d', '#223f66', '#3c4043', '#a8946a'],
  jeep: ['#dedcd6', '#dedcd6', '#8f9396', '#5a4a34', '#2b2f33'],
  bus: ['#1f5fa0', '#a8391f', '#1f7a4f', '#7a2f6b'],
  truck: ['#8f3a22', '#2c6a4c', '#8a6a34', '#1f5480'],
};
const looks = new Map<Make, Look>();
const glass = shines(new THREE.MeshStandardMaterial({ color: '#0f1716', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.7, side: THREE.DoubleSide, clippingPlanes: CLIP, depthWrite: false }), 2.2);

/** The baked picture, with the chosen colour on the painted parts and lamps that burn at night. */
function coat(map: THREE.Texture, facts: THREE.Texture): THREE.MeshStandardMaterial {
  const m = shines(new THREE.MeshStandardMaterial({ map, aoMap: facts, roughnessMap: facts, metalnessMap: facts, metalness: 1, roughness: 1, side: THREE.DoubleSide, clippingPlanes: CLIP }), 1.1);
  m.onBeforeCompile = (s) => {
    s.uniforms.burn = lamps;
    s.vertexShader = `attribute vec4 part;\nvarying vec3 vPart;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vPart = part.rgb;');
    s.fragmentShader = `varying vec3 vPart;\nuniform float burn;\n${s.fragmentShader}`
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vec3(1.0), vColor * 1.12, step(0.5, vPart.r)) * (0.35 + 0.65 * texture2D(aoMap, vMapUv).r) * (gl_FrontFacing || vPart.r < 0.5 ? 1.0 : 0.08);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = burn * (step(0.5, vPart.g) * vec3(3.2, 2.7, 1.9) + step(0.5, vPart.b) * vec3(1.1, 0.03, 0.02));');
  };
  return m;
}

export async function loadVehicles(): Promise<void> {
  const [traffic, sale] = await Promise.all([models('vehicles'), models('sale')]);
  const shapes = new Map([...traffic, ...sale]);
  const shape = (name: string): THREE.BufferGeometry => {
    const g = shapes.get(name);
    if (!g) throw new Error(`no model called ${name}`);
    if (g.attributes.color) { g.setAttribute('part', g.attributes.color); g.deleteAttribute('color'); }
    g.userData.shared = true;
    return g;
  };
  await Promise.all([...(Object.keys(COLORS) as Traffic[]), ...SALE].map(async (k) => {
    const [map, facts] = await Promise.all([picture(`${k}.jpg`, true, false), picture(`${k}-facts.jpg`, false, false)]);
    looks.set(k, { near: shape(k), far: shape(`${k}-far`), glass: shape(`${k}-glass`), paint: coat(map, facts) });
  }));
}

/** One vehicle. All of a make share shape and picture; only the paint is its own. Two cars in five are jeeps. */
export function vehicle(kind: Exclude<Traffic, 'jeep'>, seed: number): THREE.Group {
  const r = rng(seed + 5);
  const make: Traffic = kind === 'car' && r() < 0.4 ? 'jeep' : kind;
  return painted(make, COLORS[make][Math.floor(r() * COLORS[make].length)]);
}
/** One make in a chosen colour. */
export function painted(make: Make, paint: string): THREE.Group {
  const look = looks.get(make);
  if (!look) throw new Error('the vehicles are not loaded yet');
  const color = new THREE.Color(paint);
  const one = (g: THREE.BufferGeometry): THREE.InstancedMesh => {
    const m = new THREE.InstancedMesh(g, look.paint, 1);
    m.setMatrixAt(0, new THREE.Matrix4());
    m.setColorAt(0, color);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const body = new THREE.LOD().addLevel(one(look.near), 0).addLevel(one(look.far), 42);
  const pane = new THREE.Mesh(look.glass, glass);
  pane.renderOrder = 1;
  return new THREE.Group().add(body, pane);
}
