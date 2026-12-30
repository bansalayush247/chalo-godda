import * as THREE from 'three';
import { CLIP, grain } from '../kit';
import { picture, shines } from './surfaces';

const NAMES = ['ballast', 'paving', 'concrete', 'blocks', 'turf', 'asphalt'] as const;
type Name = (typeof NAMES)[number];
type Pair = [THREE.Texture, THREE.Texture];
const photos = {} as Record<Name, Pair>;
/** Reads the photographs of stone and concrete for the railway. */
export async function loadMasonry(): Promise<void> {
  await Promise.all(NAMES.map(async (n) => { photos[n] = await Promise.all([picture(`${n}.jpg`, true), picture(`${n}-slopes.jpg`)]); }));
}

const swap = (code: string, at: string, by: string): string => {
  if (!code.includes(at)) throw new Error(`shader has no ${at}`);
  return code.replace(at, by);
};
const HEAD = 'varying vec3 vSpot;\nvarying vec3 vFace;\nuniform sampler2D grainMap;\nuniform sampler2D slopeMap;\n';
/** A material that lays a photograph on by place, so that joined pieces show no seams. body sets the colour, bend the slopes. */
function laid(name: Name, body: string, bend: string, o: THREE.MeshStandardMaterialParameters, power = 0.4, extra = ''): THREE.MeshStandardMaterial {
  const [map, slopes] = photos[name];
  const m = shines(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 1, side: THREE.DoubleSide, ...o }), power);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grainMap: grain, slopeMap: { value: slopes } });
    s.vertexShader = swap(`varying vec3 vSpot;\nvarying vec3 vFace;\n${s.vertexShader}`, '#include <project_vertex>', '#include <project_vertex>\n  vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vFace = mat3(modelMatrix) * normal;');
    let f = `${HEAD}${extra}${s.fragmentShader}`;
    f = swap(f, '#include <map_fragment>', '');
    f = swap(f, '#include <color_fragment>', body);
    f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = rough;');
    s.fragmentShader = swap(f, '#include <normal_fragment_maps>', bend);
  };
  m.customProgramCacheKey = () => `${name}${body.length}${bend.length}`;
  return m;
}

/** Turns the slopes of a wall or floor into a facing in view space. */
const BEND = 'normal = normalize(normal + mat3(viewMatrix) * (side * tilt.x + lift * tilt.y));';
const WALL = (metres: number, mean: string): string => `
  vec3 f = normalize(vFace);
  bool flatly = abs(f.y) > 0.6;
  vec3 side = flatly ? vec3(1.0, 0.0, 0.0) : normalize(vec3(f.z, 0.0, -f.x));
  vec3 lift = flatly ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0);
  vec2 p = vec2(dot(vSpot, side), dot(vSpot, lift));
  vec3 photo = texture2D(map, p / ${metres.toFixed(2)}).rgb;
  float wide = texture2D(grainMap, p * 0.031 + 0.3).b;
  float fine = texture2D(grainMap, p * 0.42).r;
  diffuseColor.rgb = vColor * photo / ${mean} * (0.74 + 0.5 * wide) * (0.8 + 0.4 * fine);
  float run = texture2D(grainMap, vec2(p.x * 0.33, p.y * 0.025)).g;
  if (!flatly) diffuseColor.rgb *= 1.0 - 0.26 * smoothstep(0.5, 0.8, run + 0.16 * wide);
  vec2 tilt = (texture2D(slopeMap, p / ${metres.toFixed(2)}).rg - 0.5) * 1.5;
  float rough = 0.93;`;

const made = new Map<string, THREE.MeshStandardMaterial>();
const once = (key: string, make: () => THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => { let m = made.get(key); if (!m) made.set(key, (m = make())); return m; };

/** Plaster and concrete that take the colour of their points. */
export const plaster = (): THREE.MeshStandardMaterial => once('plaster', () => laid('concrete', WALL(2.2, 'vec3(0.32)'), BEND, { clippingPlanes: CLIP }));
/** Thin sawn slabs in courses, no two of quite the same colour. seam is dark along the joints. */
const SLABS = `
float luck(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 slabs(vec2 p, out float seam) {
  vec2 size = vec2(0.9, 0.45);
  float row = floor(p.y / size.y);
  vec2 q = vec2(p.x / size.x + 0.5 * mod(row, 2.0), p.y / size.y);
  vec2 cell = floor(q);
  vec2 rim = min(fract(q), 1.0 - fract(q)) * size;
  float d = min(rim.x, rim.y);
  float blur = fwidth(p.x) + fwidth(p.y);
  seam = (1.0 - smoothstep(0.002, 0.005 + blur, d)) * min(1.0, 0.006 / blur + 0.12);
  float a = luck(cell);
  float b = luck(cell + 31.0);
  vec3 c = mix(vec3(0.5, 0.215, 0.115), vec3(0.62, 0.32, 0.18), b) * (0.8 + 0.4 * a);
  return a > 0.9 ? mix(c, vec3(0.6, 0.43, 0.26), 0.5) : c;
}
`;
/** The sandstone cladding of the gate. */
export const sandstone = (): THREE.MeshStandardMaterial => once('sandstone', () => laid('concrete', `
  vec3 f = normalize(vFace);
  bool flatly = abs(f.y) > 0.6;
  vec3 side = flatly ? vec3(1.0, 0.0, 0.0) : normalize(vec3(f.z, 0.0, -f.x));
  vec3 lift = flatly ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0);
  vec2 p = vec2(dot(vSpot, side), dot(vSpot, lift));
  float seam;
  vec3 stone = slabs(p, seam);
  float photo = texture2D(map, p / 1.7).g / 0.32;
  float wide = texture2D(grainMap, p * 0.029).b;
  float fine = texture2D(grainMap, p * vec2(0.35, 0.8)).g;
  diffuseColor.rgb = vColor * stone * (0.55 + 0.45 * photo) * (0.8 + 0.4 * fine) * (0.86 + 0.28 * wide);
  float run = texture2D(grainMap, vec2(p.x * 0.27, p.y * 0.02)).g;
  if (!flatly) diffuseColor.rgb *= 1.0 - 0.25 * smoothstep(0.52, 0.8, run);
  diffuseColor.rgb *= 1.0 - 0.6 * seam;
  vec2 tilt = (texture2D(slopeMap, p / 1.7).rg - 0.5) * 0.7;
  float rough = 0.78;`, BEND, { clippingPlanes: CLIP }, 0.4, SLABS));

type Floor = 'blocks' | 'turf' | 'tar';
const FLOORS: Record<Floor, [Name, string]> = {
  blocks: ['blocks', `
  vec3 photo = texture2D(map, vSpot.xz / 1.92).rgb;
  float wide = texture2D(grainMap, vSpot.xz * 0.033).b;
  float spots = texture2D(grainMap, vSpot.xz * 0.09 + 0.4).g;
  diffuseColor.rgb = vColor * photo * (0.72 + 0.5 * wide);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.25, 0.16) * (0.5 + photo.r), 0.6 * smoothstep(0.48, 0.72, spots * 0.6 + wide * 0.4));
  vec2 tilt = (texture2D(slopeMap, vSpot.xz * vec2(1.0, -1.0) / 1.92).rg - 0.5) * 1.5;
  float rough = 0.9;`],
  turf: ['turf', `
  vec3 photo = mix(texture2D(map, vSpot.xz / 2.5).rgb, texture2D(map, vec2(vSpot.z, -vSpot.x) / 3.7 + 0.3).rgb, 0.4);
  float wide = texture2D(grainMap, vSpot.xz * 0.041).b;
  float fine = texture2D(grainMap, vSpot.xz * 0.31).g;
  float green = smoothstep(0.42, 0.68, wide * 0.65 + fine * 0.35);
  diffuseColor.rgb = vColor * photo * mix(vec3(1.35, 1.12, 0.9), vec3(0.82, 0.98, 0.5), green) * (0.75 + 0.4 * fine);
  vec2 tilt = (texture2D(slopeMap, vSpot.xz * vec2(0.4, -0.4)).rg - 0.5) * 2.0;
  float rough = 1.0;`],
  tar: ['asphalt', `
  vec3 photo = mix(texture2D(map, vSpot.xz * 0.31).rgb, texture2D(map, vec2(vSpot.z, -vSpot.x) * 0.23 + 0.4).rgb, 0.4);
  float wide = texture2D(grainMap, vSpot.xz * 0.029).b;
  float spots = texture2D(grainMap, vSpot.xz * 0.07).g;
  diffuseColor.rgb = vColor * photo * (0.7 + 0.5 * wide);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.29, 0.2) * (0.5 + photo.r), 0.55 * smoothstep(0.45, 0.75, spots * 0.5 + wide * 0.5));
  vec2 tilt = (texture2D(slopeMap, vSpot.xz * vec2(0.31, -0.31)).rg - 0.5) * 1.1;
  float rough = 0.92;`],
};
/** Ground that lies on the land: zigzag blocks, thin grass on earth, or tar. */
export const ground = (kind: Floor): THREE.MeshStandardMaterial => once(kind, () => laid(FLOORS[kind][0], FLOORS[kind][1], 'normal = normalize(normal + mat3(viewMatrix) * vec3(tilt.x, 0.0, -tilt.y));', { clippingPlanes: CLIP, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));

/** Broken stone. uv.x is the distance from the middle of the track in metres. */
export const ballast = (): THREE.MeshStandardMaterial => once('ballast', () => laid('ballast', `
  vec3 photo = mix(texture2D(map, vSpot.xz * 0.37).rgb, texture2D(map, vec2(vSpot.z, -vSpot.x) * 0.31 + 0.4).rgb, 0.4);
  float wide = texture2D(grainMap, vSpot.xz * 0.043).b;
  float across = abs(vMapUv.x);
  diffuseColor.rgb = photo * vec3(1.02, 0.95, 0.87) * (0.78 + 0.5 * wide);
  // Brown dust falls from the brakes beside the rails, oil and dirt between them, and earth creeps in from the sides.
  float rust = smoothstep(0.75, 0.1, abs(across - 0.84)) * (0.35 + 0.5 * wide);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.82, 0.62, 0.47), rust);
  diffuseColor.rgb *= 1.0 - 0.3 * smoothstep(0.6, 0.1, across);
  float earth = smoothstep(2.2, 2.95, across + (wide - 0.5) * 0.9);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.25, 0.16) * (0.6 + photo.r), earth * 0.8);
  vec2 tilt = (texture2D(slopeMap, vSpot.xz * vec2(0.37, -0.37)).rg - 0.5) * 2.6 * (1.0 - 0.6 * earth);
  float rough = 0.96;`, 'normal = normalize(normal + mat3(viewMatrix) * vec3(tilt.x, 0.0, -tilt.y));', {}));

/** The top of a platform. uv.x is the distance from the edge in metres, uv.y the length along it. */
export const platform = (): THREE.MeshStandardMaterial => once('platform', () => laid('paving', `
  vec2 p = vMapUv;
  float d = p.x;
  vec2 slabs = vec2(d - 1.3, p.y) / 3.6;
  vec3 photo = texture2D(map, slabs).rgb;
  float wide = texture2D(grainMap, vSpot.xz * 0.027).b;
  float fine = texture2D(grainMap, vSpot.xz * 0.37).r;
  float spots = texture2D(grainMap, vSpot.xz * 0.11 + 0.5).g;
  diffuseColor.rgb = photo * vec3(0.93, 0.89, 0.81);
  vec2 tilt = (texture2D(slopeMap, slabs * vec2(1.0, 1.0)).rg - 0.5) * 0.8;
  float rough = 0.72 - 0.2 * wide;
  float near = 1.0 - smoothstep(0.004, 0.02, fwidth(d));
  // Red slabs mark the walkway in rows across the platform.
  vec2 cell = floor(vec2((d - 1.3) / 0.6, p.y / 0.6));
  if (d > 1.3 && mod(cell.y, 12.0) < 1.0) diffuseColor.rgb *= vec3(1.12, 0.6, 0.5);
  if (d < 0.6) {
    // Coping stones, painted white and yellow by turns, worn off by feet.
    vec2 stone = vec2(d / 0.6, p.y / 0.9);
    float joint = smoothstep(0.012, 0.004, min(fract(stone.y), 1.0 - fract(stone.y)) * 0.9);
    vec3 coat = mod(floor(p.y / 3.6), 2.0) < 1.0 ? vec3(0.72, 0.5, 0.06) : vec3(0.68, 0.66, 0.6);
    float worn = smoothstep(0.34, 0.66, fine * 0.65 + wide * 0.35 + 0.16 * smoothstep(0.5, 0.0, d));
    diffuseColor.rgb = mix(vec3(0.34, 0.325, 0.3) * (0.6 + 0.8 * fine), coat * (0.75 + 0.4 * fine), 0.25 + 0.7 * worn);
    diffuseColor.rgb *= 1.0 - 0.6 * joint;
    tilt = vec2(0.0);
  } else if (d > 0.9 && d < 1.2) {
    // Yellow tiles with round studs, to be felt with a stick.
    vec2 tile = vec2((d - 0.9) / 0.3, p.y / 0.3);
    vec2 stud = fract(tile * 6.0) - 0.5;
    float r = length(stud);
    float edge = min(min(fract(tile.x), 1.0 - fract(tile.x)), min(fract(tile.y), 1.0 - fract(tile.y)));
    diffuseColor.rgb = vec3(0.56, 0.37, 0.045) * (0.62 + 0.62 * fine) * (0.8 + 0.3 * wide);
    diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.03, 0.012, edge);
    float bump = smoothstep(0.38, 0.3, r) * smoothstep(0.12, 0.26, r) * near;
    tilt = stud * vec2(1.0, -1.0) * bump * 3.2;
    diffuseColor.rgb *= 1.0 + 0.22 * smoothstep(0.34, 0.26, r) * near - 0.12 * near;
    rough = 0.6;
  }
  diffuseColor.rgb *= 0.72 + 0.42 * wide;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.26, 0.2, 0.14), 0.32 * smoothstep(0.5, 0.75, spots));`, 'normal = normalize(normal + mat3(viewMatrix) * vec3(tilt.x, 0.0, -tilt.y));', {}, 0.6));

/** Rails: rust on the sides, and a bright strip where the wheels run. */
export const rust = (): THREE.MeshStandardMaterial => once('rust', () => laid('concrete', `
  float fine = texture2D(grainMap, vec2(vSpot.x + vSpot.y * 3.0, vSpot.z) * 0.9).g;
  diffuseColor.rgb = vec3(0.125, 0.086, 0.062) * (0.55 + 0.9 * fine);
  vec2 tilt = vec2(0.0);
  float rough = 0.88;`, '', {}));
export const polished = (): THREE.MeshStandardMaterial => once('polished', () => shines(new THREE.MeshStandardMaterial({ color: '#b9bcbf', metalness: 0.95, roughness: 0.28, side: THREE.DoubleSide }), 1));

/** The gate after dark: light falls on the same stones. wash is a picture of the light. */
export function washed(wash: THREE.Texture): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map: wash, toneMapped: false, clippingPlanes: CLIP, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = swap(`varying vec3 vSpot;\nvarying vec3 vFace;\n${s.vertexShader}`, '#include <project_vertex>', '#include <project_vertex>\n  vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vFace = mat3(modelMatrix) * normal;');
    s.fragmentShader = swap(`varying vec3 vSpot;\nvarying vec3 vFace;\n${SLABS}${s.fragmentShader}`, '#include <map_fragment>', `#include <map_fragment>
  vec3 f = normalize(vFace);
  vec3 side = abs(f.y) > 0.6 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(f.z, 0.0, -f.x));
  float seam;
  float light = dot(slabs(vec2(dot(vSpot, side), vSpot.y), seam), vec3(0.45, 0.4, 0.15));
  diffuseColor.rgb *= mix(0.75, clamp(light / 0.33, 0.6, 1.3), 0.55) * (1.0 - 0.4 * seam);`);
  };
  return m;
}
