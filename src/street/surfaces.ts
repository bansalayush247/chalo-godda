import * as THREE from 'three';
import { CLIP, grain as shared } from '../kit';
import type { World } from '../world';

type Shader = THREE.WebGLProgramParametersWithUniforms;
/** The sky the shiny things mirror; filled in by the sky. */
export const mirrored = { value: null as THREE.Texture | null };
export const waterTime = { value: 0 };
const shiny = new Set<THREE.MeshStandardMaterial>();
export function reflect(sky: THREE.Texture): void {
  mirrored.value = sky;
  for (const m of shiny) { if (!m.envMap) m.needsUpdate = true; m.envMap = sky; }
}
export function shines<M extends THREE.MeshStandardMaterial>(m: M, power: number): M {
  m.envMapIntensity = power;
  m.envMap = mirrored.value;
  shiny.add(m);
  return m;
}

export async function picture(name: string, color = false, repeat = true): Promise<THREE.Texture> {
  const t = await new THREE.TextureLoader().loadAsync(`./street/${name}`);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const swap = (code: string, at: string, by: string): string => {
  if (!code.includes(at)) throw new Error(`shader has no ${at}`);
  return code.replace(at, by);
};
/** Hands the place of every point in the world to the pixels. */
function placed(s: Shader, more = '', fill = ''): void {
  s.vertexShader = swap(`varying vec3 vSpot;\n${more}\n${s.vertexShader}`, '#include <project_vertex>', `#include <project_vertex>\n  vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;\n${fill}`);
}
const COMMON = `
varying vec3 vSpot;
uniform sampler2D grainMap;
float cloud(vec2 p) { return texture2D(grainMap, p).b; }
`;

function walls(map: THREE.Texture, slopes: THREE.Texture, facts: THREE.Texture): THREE.MeshStandardMaterial {
  const m = shines(new THREE.MeshStandardMaterial({ vertexColors: true, map, normalMap: slopes, roughness: 1, emissive: '#ffffff', emissiveIntensity: 0, clippingPlanes: CLIP }), 0.5);
  m.normalScale.set(1.3, 1.3);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { factsMap: { value: facts }, grainMap: shared });
    placed(s, 'attribute vec2 rise;\nvarying vec2 vRise;\nvarying vec3 vFace;', '  vRise = rise;\n  vFace = normal;');
    let f = `${COMMON}uniform sampler2D factsMap;\nvarying vec2 vRise;\nvarying vec3 vFace;\n${s.fragmentShader}`;
    f = swap(f, '#include <color_fragment>', `
  vec3 facts = texture2D(factsMap, vMapUv).rgb;
  bool roof = vFace.y > 0.28;
  bool under = vFace.y < -0.35;
  vec2 along = (roof || under) ? vSpot.xz : vec2(dot(vSpot.xz, vec2(-vFace.z, vFace.x)), vSpot.y);
  vec3 near = texture2D(grainMap, along * 0.47).rgb;
  float wide = cloud(along * 0.021 + 0.37);
  float bare = smoothstep(0.35, 0.65, facts.r);
  if (under) {
    diffuseColor.rgb = vColor * vec3(0.55, 0.53, 0.5) * (0.65 + near.g * 0.6);
    facts = vec3(0.0, 0.06, 0.0);
  } else if (roof && vFace.y <= 0.96) {
    vec2 across = normalize(vec2(-vFace.z, vFace.x) + 1e-5);
    float span = dot(vSpot.xz, across);
    bool metal = vColor.b >= vColor.r * 0.85 || vColor.g > vColor.r * 0.95;
    if (metal) {
      float rib = 0.84 + 0.22 * sin(span * 36.0);
      diffuseColor.rgb = vColor * rib * (0.72 + near.r * 0.5) * (0.78 + 0.4 * wide);
      facts = vec3(0.0, 0.34, 0.0);
    } else {
      float course = 0.80 + 0.28 * sin(vSpot.y * 28.0) * (0.82 + 0.26 * cos(span * 30.0));
      diffuseColor.rgb = vColor * vec3(0.92, 0.78, 0.66) * course * (0.68 + near.g * 0.58) * (0.74 + 0.48 * wide);
      facts = vec3(0.0, 0.08, 0.0);
    }
  } else if (roof) {
    diffuseColor.rgb = vColor * vec3(0.62, 0.6, 0.56) * (0.5 + near.g * 0.8) * (0.55 + 0.75 * wide);
    facts = vec3(0.0, 0.05, 0.0);
  } else {
    vec3 tint = vColor * mix(vec3(1.0), vec3(0.93, 0.9, 0.84), wide);
    diffuseColor.rgb *= mix(vec3(1.0), tint * (0.55 + near.r * 0.9), bare);
    // Rain draws dark lines down from the roof, and the street throws mud up.
    float line = texture2D(grainMap, vec2(along.x * 0.31, along.y * 0.02)).g;
    float wet = smoothstep(2.6, 0.0, vRise.y) * smoothstep(0.46, 0.72, line + 0.12 * wide);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.4, 0.36), wet * 0.75);
    float mud = smoothstep(0.95, 0.0, vRise.x + (near.g - 0.5) * 1.1) * 0.62;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.2, 0.135) * (0.6 + near.r * 0.8), mud);
    diffuseColor.rgb *= 0.62 + 0.38 * smoothstep(-0.1, 1.1, vRise.x);
  }`);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(1.0 - facts.g * 0.92, 0.08, 1.0);');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  if (roof || under) normal = normalize(vNormal);');
    f = swap(f, '#include <emissivemap_fragment>', 'totalEmissiveRadiance *= facts.b * vec3(1.0, 0.74, 0.42) * (0.25 + texture2D(map, vMapUv).rgb * 1.7);');
    s.fragmentShader = f;
  };
  return m;
}

const GROUND = `${COMMON}
uniform sampler2D dirtMap;
uniform sampler2D dirtSlopes;
/** Two sizes of the same photograph, turned against each other, so that no pattern shows. */
vec3 earth(vec2 p) {
  vec3 a = texture2D(dirtMap, p * 0.43).rgb;
  vec3 b = texture2D(dirtMap, vec2(p.y, -p.x) * 0.117 + 0.3).rgb;
  return mix(a, b, 0.42);
}
`;
/** Turns slopes read from a flat picture into a facing in view space. */
const SLOPE = 'normal = normalize(normal + mat3(viewMatrix) * vec3(slope.x, 0.0, -slope.y));';

function coverTexture(w: World): { map: THREE.DataTexture; org: THREE.Vector4 } {
  const { x0, z0, step, nx, nz } = w.raw.grid;
  const data = new Uint8Array(nx * nz * 4);
  for (let i = 0; i < w.cover.length; i++) {
    const v = w.cover[i];
    data[i * 4] = v === 40 ? 255 : 0;
    data[i * 4 + 1] = v === 10 || v === 30 || v === 90 ? 255 : v === 20 ? 180 : 0;
    data[i * 4 + 2] = v === 50 ? 255 : 0;
    data[i * 4 + 3] = 255;
  }
  const map = new THREE.DataTexture(data, nx, nz, THREE.RGBAFormat);
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.needsUpdate = true;
  return { map, org: new THREE.Vector4(x0 - step * 0.5, z0 - step * 0.5, nx * step, nz * step) };
}

function earth(dirt: THREE.Texture, slopes: THREE.Texture, w: World): THREE.MeshStandardMaterial {
  const cov = coverTexture(w);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grainMap: shared, dirtMap: { value: dirt }, dirtSlopes: { value: slopes }, coverMap: { value: cov.map }, gridOrg: { value: cov.org } });
    placed(s);
    let f = `${GROUND}uniform sampler2D coverMap;\nuniform vec4 gridOrg;\n${s.fragmentShader}`;
    f = swap(f, '#include <color_fragment>', `
  vec2 p = vSpot.xz;
  float wide = cloud(p * 0.013);
  float fine = cloud(p * 0.21 + 0.4);
  vec3 soil = earth(p);
  float light = dot(soil, vec3(0.333));
  vec3 seen = mix(vec3(dot(vColor, vec3(0.333))), vColor, 0.68);
  vec3 townSoil = seen * mix(vec3(light), soil, 0.62) * 1.88 * (0.8 + 0.4 * wide);

  // Agricultural paddy and mustard parcels with earthen bunds (medh) from ESA cropland cover.
  vec2 warp = vec2(cloud(p * 0.0042), cloud(p * 0.0042 + 0.41)) * 12.0;
  vec2 fp = (p + warp) / 42.0;
  vec2 cell = floor(fp);
  vec2 fr = fract(fp);
  float h1 = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  float h2 = fract(sin(dot(cell + 17.3, vec2(269.5, 183.3))) * 43758.5453);
  float rim = min(min(fr.x, 1.0 - fr.x), min(fr.y, 1.0 - fr.y)) * 42.0;
  float bund = 1.0 - smoothstep(0.30, 0.95, rim);
  vec3 cropCol = h1 < 0.44 ? mix(vec3(0.18, 0.30, 0.10), vec3(0.26, 0.38, 0.12), h2)
    : h1 < 0.74 ? mix(vec3(0.24, 0.34, 0.12), vec3(0.35, 0.38, 0.14), h2)
    : h1 < 0.88 ? mix(vec3(0.42, 0.38, 0.14), vec3(0.48, 0.42, 0.15), h2)
    : mix(vec3(0.27, 0.23, 0.15), vec3(0.33, 0.28, 0.18), h2);
  float furrow = 0.96 + 0.065 * sin((h1 > 0.5 ? p.x : p.y) * 4.5 + fine * 3.5) * wide;
  float satGuide = clamp(dot(seen, vec3(0.38, 0.42, 0.2)) * 2.15, 0.58, 1.24);
  vec3 field = cropCol * satGuide * furrow * (0.74 + 0.64 * light) * (0.86 + 0.28 * wide);
  vec3 bundCol = vec3(0.34, 0.30, 0.18) * (0.7 + 0.7 * light);
  field = mix(field, bundCol, bund * 0.78);

  // Grasslands and tree groves.
  vec3 meadow = mix(vec3(0.17, 0.28, 0.10), vec3(0.31, 0.37, 0.15), wide) * satGuide * (0.68 + 0.82 * light);
  float weed = smoothstep(0.58, 0.76, cloud(p * 0.05 + 0.2) * 0.6 + texture2D(grainMap, p * 0.33).g * 0.42);
  townSoil = mix(townSoil, vec3(0.17, 0.18, 0.08) * (0.55 + light * 2.8), weed * 0.18);

  vec2 covUv = clamp((p - gridOrg.xy) / gridOrg.zw, vec2(0.0), vec2(1.0));
  vec3 cov = texture2D(coverMap, covUv).rgb;
  float sumCov = cov.r + cov.g + cov.b;
  vec3 wCov = sumCov > 0.02 ? cov / sumCov : vec3(0.0, 0.0, 1.0);
  diffuseColor.rgb = field * wCov.r + meadow * wCov.g + townSoil * wCov.b;

  // Distant Rajmahal / Santhal Pargana hills on the horizon get forested olive-green scrub.
  float hill = smoothstep(128.0, 175.0, vSpot.y);
  vec3 forest = mix(vec3(0.16, 0.25, 0.11), vec3(0.28, 0.33, 0.15), wide) * (0.75 + 0.55 * light);
  diffuseColor.rgb = mix(diffuseColor.rgb, forest, hill * 0.85);`);
    f = swap(f, '#include <normal_fragment_maps>', `vec2 slope = (texture2D(dirtSlopes, vSpot.xz * vec2(0.43, -0.43)).rg - 0.5) * 1.5;\n  ${SLOPE}`);
    s.fragmentShader = f;
  };
  return m;
}

export type Way = 'road' | 'lane';
/** Streets. The colour of a point carries facts: red the width over 20, green 1 on bare earth, blue 1 where there is no rim. */
function street(kind: Way, dirt: THREE.Texture, slopes: THREE.Texture, asphalt: THREE.Texture, cracks: THREE.Texture): THREE.MeshStandardMaterial {
  const m = shines(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, map: asphalt }), 0.35);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grainMap: shared, dirtMap: { value: dirt }, dirtSlopes: { value: slopes }, tarSlopes: { value: cracks } });
    placed(s);
    let f = `${GROUND}uniform sampler2D tarSlopes;\nfloat dusty;\n${s.fragmentShader}`;
    f = swap(f, '#include <map_fragment>', '');
    f = swap(f, '#include <color_fragment>', `
  vec2 p = vSpot.xz;
  float wide = cloud(p * 0.017);
  float fine = cloud(p * 0.21 + 0.4);
  vec3 dirt = earth(p) * vec3(0.92, 0.86, 0.78) * (0.78 + 0.4 * wide);
  float width = vColor.r * 20.0;
  float across = (vMapUv.x - 0.5) * width;
  float rim = vColor.b > 0.5 ? 9.0 : width * 0.5 - abs(across);
  float edge = rim + (fine - 0.62) * 1.5 + (cloud(p * 0.9) - 0.5) * 0.5;
  ${kind === 'road' ? `
  vec3 tar = mix(texture2D(map, p * 0.29).rgb, texture2D(map, p.yx * 0.083 + 0.4).rgb, 0.4);
  tar *= vec3(0.70, 0.68, 0.66) * (0.78 + 0.44 * cloud(p * 0.031 + 0.6));
  // Squares cut open and filled again.
  vec2 cell = floor(p * 0.14);
  float luck = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5);
  vec2 inside = abs(fract(p * 0.14) - 0.5) + (fine - 0.5) * 0.12;
  float patched = step(0.86, luck) * smoothstep(0.02, 0.0, max(inside.x - 0.3, inside.y - 0.2 - luck * 0.1));
  bool four = width > 16.0;
  tar = four ? mix(tar, vec3(dot(tar, vec3(0.33))), 0.5) * 0.92 : mix(tar, tar * 0.62, patched);
  // Tyres polish two bands in each direction and leave oil between them.
  float lane = abs(abs(across) - width * 0.25);
  float strip = 9.0;
  if (vColor.b < 0.5 && four) {
    // Two lanes each way, a yellow line inside, a white one outside, and earth between kerbs in the middle.
    float side = abs(across);
    float worn = 0.55 + 0.45 * smoothstep(0.3, 0.6, fine);
    float far = clamp(fwidth(across), 0.0, 0.6);
    float dash = smoothstep(0.08 + far, 0.05, abs(side - 5.75)) * step(fract(vMapUv.y * 1.0), 0.34);
    float rimLine = smoothstep(0.09 + far, 0.06, abs(side - 9.4));
    tar = mix(tar, vec3(0.66, 0.65, 0.6), max(dash, rimLine) * worn * 0.85);
    tar = mix(tar, vec3(0.6, 0.44, 0.1), smoothstep(0.09 + far, 0.06, abs(side - 2.15)) * worn * 0.8);
    strip = side - 1.5;
    vec3 block = fract(vMapUv.y * 4.5) < 0.5 ? vec3(0.62, 0.6, 0.55) : vec3(0.05);
    tar = mix(tar, block * (0.7 + 0.5 * fine), step(strip, 0.0));
  } else if (vColor.b < 0.5) {
    tar *= 1.0 - 0.13 * smoothstep(0.55, 0.0, lane) * wide * 1.6 + 0.08 * smoothstep(0.5, 0.0, abs(lane - 0.75));
    float line = smoothstep(0.075, 0.055, abs(across)) * step(fract(vMapUv.y * 1.5), 0.42);
    float worn = smoothstep(0.38, 0.62, texture2D(grainMap, p * 0.8).g * 0.55 + fine * 0.5);
    tar = mix(tar, vec3(0.62, 0.6, 0.54), line * worn * 0.8);
  }
  dusty = smoothstep(0.75, 0.05, edge);
  dusty = max(dusty, smoothstep(0.55, 0.82, fine * 0.55 + wide * 0.55) * (four ? 0.14 : 0.34));
  dusty = max(dusty, step(strip, -0.28));
  vec3 ground = mix(tar, dirt, dusty);` : `
  float slab = texture2D(grainMap, p * 0.23).g;
  vec3 lime = vec3(0.4, 0.375, 0.335) * (0.55 + slab * 0.95) * (0.75 + 0.5 * wide);
  float joint = min(abs(fract(vMapUv.y * 2.25) - 0.5) * 4.0, 9.0);
  lime *= 0.55 + 0.45 * smoothstep(0.0, 0.05, joint);
  dusty = max(vColor.g, max(smoothstep(0.7, 0.0, edge), smoothstep(0.42, 0.72, fine * 0.6 + wide * 0.5)));
  float rut = vColor.g * smoothstep(0.35, 0.0, abs(abs(across) - 0.75));
  vec3 ground = mix(lime, dirt * (1.0 - 0.22 * rut), dusty);`}
  if (edge < 0.0) discard;
  diffuseColor.rgb = ground;`);
    f = swap(f, '#include <roughnessmap_fragment>', `float roughnessFactor = mix(${kind === 'road' ? '0.72' : '0.85'}, 1.0, dusty);`);
    f = swap(f, '#include <normal_fragment_maps>', `
  vec2 q = vSpot.xz * vec2(1.0, -1.0);
  vec2 slope = mix((texture2D(tarSlopes, q * 0.29).rg - 0.5) * 1.3, (texture2D(dirtSlopes, q * 0.43).rg - 0.5) * 1.5, dusty);
  ${SLOPE}`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => kind;
  return m;
}

let pondWater: THREE.MeshStandardMaterial | null = null;
/** Reflective, gently rippled pond and river water sharing the live sky environment map. */
export function waterMaterial(): THREE.MeshStandardMaterial {
  if (pondWater) return pondWater;
  const m = shines(new THREE.MeshStandardMaterial({ color: '#132a22', roughness: 0.16, metalness: 0.06, transparent: true, opacity: 0.89, side: THREE.DoubleSide }), 0.45);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grainMap: shared, waterTime });
    placed(s);
    let f = `${COMMON}uniform float waterTime;\n${s.fragmentShader}`;
    f = swap(f, '#include <color_fragment>', `
  float murk = cloud(vSpot.xz * 0.035 + 0.17);
  float sheen = cloud(vSpot.xz * 0.14 - vec2(waterTime * 0.015, -waterTime * 0.011));
  diffuseColor.rgb = mix(vec3(0.04, 0.10, 0.08), vec3(0.08, 0.15, 0.10), murk) * (0.86 + 0.26 * sheen);`);
    f = swap(f, '#include <normal_fragment_maps>', `
  vec2 wp1 = vSpot.xz * 0.24 + vec2(waterTime * 0.038, waterTime * 0.023);
  vec2 wp2 = vSpot.xz * 0.53 - vec2(waterTime * 0.026, waterTime * 0.041);
  vec2 slope = (texture2D(grainMap, wp1).rg + texture2D(grainMap, wp2).gr - 1.0) * 0.28;
  ${SLOPE}`);
    s.fragmentShader = f;
  };
  pondWater = m;
  return m;
}

export interface Surfaces { walls: THREE.MeshStandardMaterial; earth: THREE.MeshStandardMaterial; road: THREE.MeshStandardMaterial; lane: THREE.MeshStandardMaterial }

export async function surfaces(w: World): Promise<Surfaces> {
  const [map, slopes, facts, dirt, dirtSlopes, asphalt, cracks, spots] = await Promise.all([
    picture('walls.jpg', true), picture('walls-slopes.jpg'), picture('walls-facts.jpg'), picture('dirt.jpg', true), picture('dirt-slopes.jpg'), picture('asphalt.jpg', true), picture('asphalt-slopes.jpg'), picture('grain.jpg'),
  ]);
  shared.value = spots;
  return { walls: walls(map, slopes, facts), earth: earth(dirt, dirtSlopes, w), road: street('road', dirt, dirtSlopes, asphalt, cracks), lane: street('lane', dirt, dirtSlopes, asphalt, cracks) };
}
