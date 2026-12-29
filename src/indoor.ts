import * as THREE from 'three';
import { CLIP, grain } from './kit';
import { lookOf, type SetName } from './street/props';
import { picture } from './street/surfaces';

export const FLOORS = ['cement', 'tiles', 'mosaic', 'marble', 'red', 'mud', 'wood', 'carpet'] as const;
export type Floor = (typeof FLOORS)[number];
type Lining = Floor | 'plaster';

type Shader = THREE.WebGLProgramParametersWithUniforms;
type Box = readonly number[];
/** How bright it is outdoors, 0 to 1; follows the time of day. */
export const outdoors = { value: 1 };
const nothing = new THREE.Data3DTexture(new Uint8Array(2), 1, 1, 1);
Object.assign(nothing, { format: THREE.RGFormat, unpackAlignment: 1, needsUpdate: true });

const pictures = new Map<string, [THREE.Texture, THREE.Texture]>();
const stuff = { map: { value: null as THREE.Texture | null }, facts: { value: null as THREE.Texture | null } };
let mirror: THREE.Texture | null = null;

/** Cuts a strip of squares, one below the other, into the layers of one texture. */
async function layers(name: string): Promise<THREE.DataArrayTexture> {
  const { image } = (await picture(name)) as { image: HTMLImageElement };
  const [n, count] = [image.width, image.height / image.width];
  const c = document.createElement('canvas');
  [c.width, c.height] = [n, image.height];
  const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  g.drawImage(image, 0, 0);
  const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, n, image.height).data.buffer), n, n, count);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return t;
}

/** Reads the floors, the plaster and the materials of the furniture. */
export async function loadIndoors(): Promise<void> {
  [stuff.map.value, stuff.facts.value] = await Promise.all([layers('stuff.jpg'), layers('stuff-facts.jpg'), ...[...FLOORS, 'plaster'].map(async (k) => { pictures.set(k, await Promise.all([picture(`floor-${k}.jpg`, true), picture(`floor-${k}-facts.jpg`)])); })]) as THREE.Texture[];
}

/** What steel, tiles and glass mirror indoors: a dim room with a bright door and two tubes. */
export function furnishMirror(renderer: THREE.WebGLRenderer): void {
  const maker = new THREE.PMREMGenerator(renderer);
  const scene = new THREE.Scene();
  const part = (w: number, h: number, d: number, light: number, x: number, y: number, z: number, side: THREE.Side = THREE.FrontSide): void => {
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), new THREE.MeshBasicMaterial({ color: new THREE.Color(light, light * 0.95, light * 0.87), side })));
  };
  part(6, 3.2, 8, 0.2, 0, 0, 0, THREE.BackSide);
  part(5.9, 0.1, 7.9, 0.1, 0, -1.5, 0);
  part(3.2, 2.3, 0.1, 2.6, 0, -0.3, 3.9);
  for (const x of [-2.9, 2.9]) for (let i = 0; i < 4; i++) part(0.15, 0.7, 1.2, 0.06 + (i % 2) * 0.22, x, -0.8 + (i % 3) * 0.7, i * 1.7 - 2.6);
  part(1.3, 0.06, 0.08, 9, 0.4, 1.35, -1.2);
  part(0.08, 0.06, 1.3, 9, -2.6, 0.9, 1);
  mirror = maker.fromScene(scene, 0.015, 0.1, 20).texture;
  scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
}

const swap = (code: string, at: string, by: string): string => {
  if (!code.includes(at)) throw new Error(`shader has no ${at}`);
  return code.replace(at, by);
};
/** Gives a facing to slopes that are read along a flat picture. */
const LEAN = `
vec3 lean(vec3 n, vec2 at, vec2 slope) {
  vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition);
  vec2 u = dFdx(at), v = dFdy(at);
  vec3 p = cross(b, n), q = cross(n, a);
  vec3 t = p * u.x + q * v.x, s = p * u.y + q * v.y;
  float most = max(dot(t, t), dot(s, s));
  return most == 0.0 ? n : normalize(n + (t * slope.x + s * slope.y) * inversesqrt(most));
}
`;

/** The air of one room: how much light reaches each spot in it, and the materials that know about it. */
export class Air {
  private way = { value: new THREE.Matrix4() };
  private low = { value: new THREE.Vector3() };
  private size = { value: new THREE.Vector3(1, 1, 1) };
  private shade = { value: nothing as THREE.Data3DTexture };
  /** Middle of the door, half its width, its height. */
  private door = { value: new THREE.Vector4() };
  private made = new Map<string, THREE.MeshStandardMaterial>();

  /** Room of a plan: where it is, its measures and its door. */
  enter(x: number, y: number, z: number, ry: number, door: number, doorW: number, doorH: number): void {
    this.way.value.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1)).invert();
    this.door.value.set(door, doorW / 2, doorH, 0);
    this.leave();
  }
  leave(): void {
    if (this.shade.value !== nothing) this.shade.value.dispose();
    this.shade.value = nothing;
  }
  /** Lets a material feel the shade of the furniture and the daylight that comes in at the door. */
  private breathe(m: THREE.MeshStandardMaterial, key: string, more?: (s: Shader) => void): THREE.MeshStandardMaterial {
    m.envMap = mirror;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { roomWay: this.way, roomLow: this.low, roomSize: this.size, roomShade: this.shade, roomDoor: this.door, outdoors });
      s.vertexShader = swap(`uniform mat4 roomWay;\nvarying vec3 vRoom;\n${s.vertexShader}`, '#include <project_vertex>', `#include <project_vertex>
  vec4 inRoom = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  inRoom = instanceMatrix * inRoom;
  #endif
  vRoom = (roomWay * (modelMatrix * inRoom)).xyz;`);
      s.fragmentShader = swap(`uniform mat4 roomWay;\nuniform vec3 roomLow;\nuniform vec3 roomSize;\nuniform sampler3D roomShade;\nuniform vec4 roomDoor;\nuniform float outdoors;\nvarying vec3 vRoom;\n${s.fragmentShader}`, '#include <lights_fragment_end>', `#include <lights_fragment_end>
  vec3 facing = mat3(roomWay) * inverseTransformDirection(normal, viewMatrix);
  float tight = texture(roomShade, (vRoom + facing * 0.11 - roomLow) / roomSize).r;
  float wide = texture(roomShade, (vRoom + facing * 0.42 - roomLow) / roomSize).g;
  float clearly = (1.0 - 0.72 * tight) * (1.0 - 0.8 * wide);
  float inside = smoothstep(0.35, -0.1, vRoom.z);
  // The door is a bright window of the sky; the floor in front of it throws light up again.
  vec3 to = vec3(clamp(vRoom.x, roomDoor.x - roomDoor.y * 0.7, roomDoor.x + roomDoor.y * 0.7), roomDoor.z * 0.55, 0.12) - vRoom;
  float far = dot(to, to);
  float seen = roomDoor.y * 2.0 * roomDoor.z * max(to.z, 0.0) / (sqrt(far) * (3.14 * far + roomDoor.y * 2.0 * roomDoor.z));
  float lit = seen * (max(dot(facing, to) / sqrt(far), 0.0) + 0.16 + 0.12 * max(-facing.y, 0.0));
  reflectedLight.directDiffuse *= mix(1.0, clearly, 0.7);
  reflectedLight.directSpecular *= mix(1.0, clearly, 0.7);
  reflectedLight.indirectDiffuse *= clearly * mix(1.0, 0.8, inside);
  reflectedLight.indirectDiffuse += material.diffuseColor * vec3(1.0, 0.97, 0.92) * lit * outdoors * inside * mix(1.0, clearly, 0.85) * 1.5;
  reflectedLight.indirectSpecular *= clearly * (0.3 + 0.7 * outdoors);`);
      more?.(s);
    };
    m.customProgramCacheKey = () => key;
    this.made.set(key, m);
    return m;
  }

  /** Floor or plaster, with the wear of the photograph it came from. */
  lining(kind: Lining): THREE.MeshStandardMaterial {
    const had = this.made.get(kind);
    if (had) return had;
    const [map, facts] = pictures.get(kind) ?? [null, null];
    const wall = kind === 'plaster';
    return this.breathe(new THREE.MeshStandardMaterial({ map, normalMap: facts, vertexColors: true, roughness: 1, shadowSide: wall ? THREE.DoubleSide : null }), kind, (s) => {
      s.uniforms.grainMap = grain;
      let f = `uniform sampler2D grainMap;\n${s.fragmentShader}`;
      f = swap(f, '#include <color_fragment>', `#include <color_fragment>
  ${wall ? `
  vec2 along = vec2(vRoom.x + vRoom.z, vRoom.y);
  vec3 spots = texture2D(grainMap, along * 0.31).rgb;
  float hands = smoothstep(0.62, 0.0, abs(vRoom.y - 1.0)) * smoothstep(0.45, 0.75, spots.b);
  float foot = smoothstep(0.42, 0.0, vRoom.y + (spots.g - 0.5) * 0.5);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.69, 0.6), hands * 0.3);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.53, 0.44), foot * 0.6);
  diffuseColor.rgb *= 0.95 + spots.r * 0.1;` : `
  float walked = texture2D(grainMap, vRoom.xz * 0.13 + 0.2).b;
  diffuseColor.rgb *= 0.89 + walked * 0.22;`}`);
      f = swap(f, '#include <roughnessmap_fragment>', 'vec3 facts = texture2D(normalMap, vNormalMapUv).rgb;\n  float roughnessFactor = clamp(facts.b, 0.08, 1.0);');
      f = swap(f, '#include <normal_fragment_maps>', 'normal = normalize(tbn * vec3((facts.xy * 2.0 - 1.0) * normalScale, 1.0));');
      s.fragmentShader = f;
    });
  }

  /** The furniture and simple goods: enamel, wood, steel, cloth, card, stone and brass, with rounded, worn edges. */
  goods(): THREE.MeshStandardMaterial {
    const had = this.made.get('goods');
    if (had) return had;
    return this.breathe(new THREE.MeshStandardMaterial({ vertexColors: true, clippingPlanes: CLIP, roughness: 1, metalness: 1 }), 'goods', (s) => {
      Object.assign(s.uniforms, { stuffMap: stuff.map, stuffFacts: stuff.facts });
      s.vertexShader = swap(swap(`attribute vec4 mid;\nattribute vec4 face;\nvarying vec4 vFace;\nvarying vec3 vStuff;\n${s.vertexShader}`, '#include <begin_vertex>', `#include <begin_vertex>
  vFace = face;
  vStuff = vec3(fract(mid.xy * 3.7 + mid.zx * 1.9 + face.zw * 5.3), mid.w);`), '#include <clipping_planes_vertex>', '#if NUM_CLIPPING_PLANES > 0\n  vClipPosition = -(modelViewMatrix * vec4(mid.xyz, 1.0)).xyz;\n#endif');
      let f = `precision highp sampler2DArray;\nuniform sampler2DArray stuffMap;\nuniform sampler2DArray stuffFacts;\nvarying vec4 vFace;\nvarying vec3 vStuff;\n${s.fragmentShader}`;
      f = swap(f, '#include <normal_pars_fragment>', `#include <normal_pars_fragment>\n${LEAN}`);
      f = swap(f, '#include <color_fragment>', `#include <color_fragment>
  float kind = floor(vStuff.z + 0.5);
  bool metal = kind == 2.0 || kind == 6.0;
  vec3 spot = vec3(vFace.xy * (kind == 1.0 ? 1.15 : kind == 3.0 ? 2.6 : 1.3) + vStuff.xy, kind);
  vec3 skin = texture(stuffMap, spot).rgb * 2.0;
  vec3 facts = texture(stuffFacts, spot).rgb;
  diffuseColor.rgb *= mix(vec3(1.0), skin, kind == 1.0 ? 1.5 : 1.2);
  vec2 gap = vFace.zw - abs(vFace.xy);
  vec2 bend = min(vec2(kind == 3.0 ? 0.016 : 0.007), vFace.zw * 0.4);
  vec2 fine = clamp(bend / max(fwidth(vFace.xy), 1e-5), 0.0, 1.0);
  vec2 round2 = (1.0 - smoothstep(vec2(0.0), bend, gap)) * fine;
  float rub = max(round2.x, round2.y) * smoothstep(0.35, 0.65, facts.b + skin.r * 0.12);
  if (!metal) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + 0.03, rub * (kind == 1.0 || kind == 0.0 ? 0.55 : 0.2));`);
      f = swap(f, '#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(facts.b, 0.12, 1.0);');
      f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor = metal ? 0.82 : 0.0;');
      f = swap(f, '#include <normal_fragment_maps>', 'normal = lean(normal, vFace.xy, round2 * sign(vFace.xy) * 0.85 + (facts.rg * 2.0 - 1.0) * vec2(1.0, -1.0) * (kind == 3.0 ? 0.9 : 0.6));');
      s.fragmentShader = f;
    });
  }

  /** Modelled things of one set; many of a kind are drawn at once, each in its own colour. */
  models(set: SetName): THREE.MeshStandardMaterial {
    const had = this.made.get(`models ${set}`);
    if (had) return had;
    const { map, aoMap, normalMap } = lookOf(set);
    const m = new THREE.MeshStandardMaterial({ map, aoMap, roughnessMap: aoMap, metalnessMap: aoMap, normalMap, metalness: 1, roughness: 1, vertexColors: true, side: THREE.DoubleSide, clippingPlanes: CLIP });
    this.breathe(m, `models ${set}`, (s) => {
      s.vertexShader = swap(swap(s.vertexShader, '#include <color_vertex>', 'vColor = vec4(mix(vec3(1.0), instanceColor, color.r) * color.a, 1.0);'), '#include <clipping_planes_vertex>', '#if NUM_CLIPPING_PLANES > 0\n  vClipPosition = -(modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;\n#endif');
      s.fragmentShader = swap(s.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= 0.5 + 0.5 * texture2D(aoMap, vMapUv).r;');
    });
    m.customProgramCacheKey = () => 'models';
    return m;
  }

  /** Works out from the boxes of everything in the room how much of the space around each spot is filled. */
  fill(w: number, d: number, h: number, door: number, doorW: number, doorH: number, boxes: Iterable<Box>): void {
    const cell = Math.max(0.15, Math.cbrt(((w + 1) * (d + 1) * (h + 0.6)) / 64000));
    const pad = 3;
    const [nx, ny, nz] = [Math.ceil(w / cell) + pad * 2, Math.ceil(h / cell) + pad * 2, Math.ceil(d / cell) + pad * 2 + 2];
    const [x0, y0, z0] = [-w / 2 - pad * cell, -pad * cell, -d - pad * cell];
    const full = new Float32Array(nx * ny * nz);
    for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++, i++) {
      const [x, y, z] = [x0 + (a + 0.5) * cell, y0 + (j + 0.5) * cell, z0 + (k + 0.5) * cell];
      const out = z > 0 ? y < 0 || (z < 0.25 && (y > doorH || Math.abs(x - door) > doorW / 2)) : Math.abs(x) > w / 2 || y < 0 || y > h || z < -d;
      if (out) full[i] = 1;
    }
    const over = (lo: number, hi: number, from: number, n: number, wide: boolean): [number, Float32Array] => {
      const [a, b] = [(lo - from) / cell, (hi - from) / cell];
      const [first, last] = [Math.max(0, Math.floor(a)), Math.min(n - 1, Math.floor(b))];
      const part = new Float32Array(Math.max(0, last - first + 1));
      for (let i = 0; i < part.length; i++) part[i] = Math.max(Math.min(b, first + i + 1) - Math.max(a, first + i), wide ? 0.45 : 0);
      return [first, part];
    };
    for (const b of boxes) {
      // A thin board stops light as well as a thick one.
      const flat = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].filter((q) => q > cell).length > 1;
      const [[ax, px], [ay, py], [az, pz]] = [over(b[0], b[3], x0, nx, flat), over(b[1], b[4], y0, ny, flat), over(b[2], b[5], z0, nz, flat)];
      for (let k = 0; k < pz.length; k++) for (let j = 0; j < py.length; j++) {
        const [row, share] = [((az + k) * ny + ay + j) * nx + ax, pz[k] * py[j]];
        for (let i = 0; i < px.length; i++) full[row + i] = Math.min(1, full[row + i] + share * px[i]);
      }
    }
    const spread = (src: Float32Array, r: number): Float32Array => {
      let from = src;
      for (const [step, n] of [[1, nx], [nx, ny], [nx * ny, nz]]) {
        const to = new Float32Array(src.length);
        for (let s = 0; s < src.length; s++) {
          if (Math.floor(s / step) % n) continue;
          let sum = from[s] * (r + 1);
          for (let i = 0; i < r; i++) sum += from[s + Math.min(i, n - 1) * step];
          for (let i = 0; i < n; i++) {
            sum += from[s + Math.min(i + r, n - 1) * step] - (i ? from[s + Math.max(i - r - 1, 0) * step] : from[s]);
            to[s + i * step] = sum / (r * 2 + 1);
          }
        }
        from = to;
      }
      return from;
    };
    const near = spread(full, 1);
    const far = spread(near, Math.max(1, Math.round(0.42 / cell)));
    const data = new Uint8Array(full.length * 2);
    for (let i = 0; i < full.length; i++) { data[i * 2] = near[i] * 255; data[i * 2 + 1] = far[i] * 255; }
    const t = new THREE.Data3DTexture(data, nx, ny, nz);
    Object.assign(t, { format: THREE.RGFormat, unpackAlignment: 1, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
    this.leave();
    this.shade.value = t;
    this.low.value.set(x0, y0, z0);
    this.size.value.set(nx * cell, ny * cell, nz * cell);
  }

  private static spare: Air[] = [];
  /** Airs are used again and again, so that their materials are made ready only once. */
  static take(): Air {
    return Air.spare.pop() ?? new Air();
  }
  static give(a: Air): void {
    a.leave();
    Air.spare.push(a);
  }
}
