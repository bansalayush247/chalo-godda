import * as THREE from 'three';
import { CLIP } from '../kit';
import type { Look } from '../models';
import { rng } from '../world';
import { models } from './models';
import { picture, shines } from './surfaces';

/** What a piece is dyed in, in the order of SLOTS in tools/blender/people.py. */
const SLOTS = ['own', 'skin', 'hair', 'top', 'low', 'accent'] as const;
type Dyes = Record<(typeof SLOTS)[number], string>;
const PRINTS = { plain: 0, check: 1, stripe: 2, dots: 3, paisley: 4, knit: 5, gamcha: 6, parting: 7 };
type Print = keyof typeof PRINTS;
/** A piece of clothing or body, its woven or printed pattern, the second colour of that pattern, a dye of its own, how far it is pushed out to lie over other clothes, and the end that is tucked under them. */
interface Part { name: string; print?: Print; second?: string; rim?: boolean; out?: number; dye?: string; tuck?: 'neck' | 'waist' | 'thigh' | 'arm' | 'shoulder' | 'ankle' }

/** Metres from which the plainer figures are drawn. */
export const FAR = [0, 9, 26];
let pieces = new Map<string, THREE.BufferGeometry>();
let patch: [THREE.PlaneGeometry, THREE.MeshBasicMaterial] | null = null;
const made: Partial<Record<'open' | 'room', THREE.MeshStandardMaterial>> = {};

function cloth(map: THREE.Texture, folds: THREE.Texture, clip: THREE.Plane[] | null): THREE.MeshStandardMaterial {
  const m = shines(new THREE.MeshStandardMaterial({ map, normalMap: folds, roughness: 1, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true, clippingPlanes: clip }), 0.3);
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec3 weave;\nattribute vec4 dye;\nattribute vec4 second;\nvarying vec3 vWeave;\nvarying vec4 vDye;\nvarying vec4 vSecond;\n${s.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWeave = weave;\n  vDye = dye;\n  vSecond = second;');
    s.fragmentShader = `varying vec3 vWeave;\nvarying vec4 vDye;\nvarying vec4 vSecond;
float kindOf() { return floor(vDye.a * 255.0 + 0.5); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/** Light and dark hairs that run along the second direction of the weave. */
float hairs(vec2 p, float soft) { return mix(0.5, noise(p * vec2(1400.0, 45.0)) * 0.6 + noise(p * vec2(420.0, 18.0) + 7.0) * 0.4, smoothstep(0.004, 0.0006, soft)); }
float band(float x, float wide, float soft) { return smoothstep(wide + soft, wide - soft, abs(fract(x) - 0.5)); }
/** How much of the second colour shows: checks, stripes, sprigs and leaves, all measured in metres of cloth. */
float printed(float id, vec2 p, float soft) {
  if (id < 0.5) return 0.0;
  if (id < 1.5) return max(band(p.x * 16.0, 0.09, soft * 16.0), band(p.y * 16.0, 0.09, soft * 16.0)) * 0.55 + band(p.x * 16.0 + 0.3, 0.2, soft * 16.0) * 0.2 + band(p.y * 16.0 + 0.3, 0.2, soft * 16.0) * 0.2;
  if (id < 2.5) return band(p.x * 95.0, 0.12, soft * 95.0) * 0.5;
  if (id < 3.5) {
    vec2 q = p * 13.0; q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 c = fract(q) - 0.5; float a = atan(c.y, c.x);
    return smoothstep(soft * 13.0 + 0.02, -soft * 13.0, length(c) - 0.13 - 0.07 * cos(a * 5.0));
  }
  if (id < 4.5) {
    vec2 q = p * 7.0; q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 c = fract(q) - 0.5; c.x += 0.35 * c.y * abs(c.y) * 4.0 * (mod(floor(q.x), 2.0) - 0.5);
    float d = length(c * vec2(1.5, 0.95)) - 0.27 + c.y * 0.24;
    float edge = soft * 7.0 + 0.012;
    return max(smoothstep(edge, 0.0, abs(d) - 0.018), max(smoothstep(edge, 0.0, d + 0.12), 0.8 * smoothstep(edge, 0.0, abs(fract(q.y * 3.0) - 0.5) + abs(fract(q.x * 3.0) - 0.5) - 0.13) * step(0.03, d)));
  }
  if (id < 5.5 || id > 6.5) return 0.0;
  return clamp(band(p.x * 24.0, 0.24, soft * 24.0) * 0.55 + band(p.y * 24.0, 0.24, soft * 24.0) * 0.55, 0.0, 1.0);
}
${s.fragmentShader}`
      .replace('#include <map_fragment>', `vec4 seen = texture2D(map, vMapUv);
  vec3 folds = texture2D(normalMap, vNormalMapUv).rgb;
  float kind = kindOf();
  float soft = max(max(fwidth(vWeave.x), fwidth(vWeave.y)), 0.0005);
  float id = floor(vSecond.a * 255.0 + 0.5);
  float near = smoothstep(0.004, 0.0008, soft);
  float mark = printed(id, vWeave.xy, soft);
  // The woven border: a broad band with two thin lines beside it.
  float rim = vWeave.z;
  float edge = (1.0 - rim) * 0.36;
  float brim = id > 6.5 || rim <= 0.0 || kind > 1.5 ? 0.0 : max(smoothstep(0.045 + soft, 0.045 - soft, edge), max(smoothstep(0.004 + soft, 0.004 - soft, abs(edge - 0.058)), smoothstep(0.002 + soft, 0.002 - soft, abs(edge - 0.072))));
  vec3 dyed = mix(pow(vDye.rgb, vec3(2.2)), pow(vSecond.rgb, vec3(2.2)), clamp(max(mark, brim), 0.0, 1.0));
  if (kind > 0.5 && kind < 1.5) {
    float thread = sin(vWeave.x * 5200.0) * sin(vWeave.y * 5200.0);
    dyed *= 1.0 + 0.09 * thread * smoothstep(0.0009, 0.0002, soft);
    if (id > 4.5 && id < 5.5) dyed *= mix(0.93, 0.72 + 0.42 * abs(sin(vWeave.x * 420.0 + 0.35 * sin(vWeave.y * 700.0))), near);
  }
  diffuseColor.rgb *= seen.rgb * ${(1 / 0.55).toFixed(4)} * dyed * mix(0.55, 1.0, folds.b);
  diffuseColor.a = seen.a;
  if (kind > 1.5 && kind < 2.5) {
    float strand = hairs(vWeave.xy, soft);
    diffuseColor.rgb = (diffuseColor.rgb + 0.004) * mix(0.35, 1.75, strand);
    diffuseColor.a *= smoothstep(strand * 0.8, strand * 0.8 + 0.2, rim);
    if (id > 6.5) diffuseColor.a *= smoothstep(0.0008, 0.0022, vWeave.y);
  }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kind < 0.5 ? 0.56 : kind < 1.5 ? 0.94 : kind < 2.5 ? 0.62 : 0.3;')
      .replace('#include <normal_fragment_maps>', 'vec2 lean = (folds.rg * 2.0 - 1.0) * normalScale;\n  normal = normalize(tbn * vec3(lean, sqrt(max(0.05, 1.0 - dot(lean, lean)))));');
  };
  return m;
}

export async function loadPeople(): Promise<void> {
  const [shapes, map, folds] = await Promise.all([models('people'), picture('people.webp', true, false), picture('people-folds.jpg', false, false)]);
  pieces = shapes;
  made.open = cloth(map, folds, CLIP);
  made.room = cloth(map, folds, null);
}
/** The soft dark patch where somebody stands; the shadow of the sun alone is too coarse near the feet. */
export function footing(): THREE.Mesh {
  if (!patch) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    if (!g) throw new Error('no canvas');
    const soft = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    soft.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    soft.addColorStop(0.45, 'rgba(0, 0, 0, 0.3)');
    soft.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = soft;
    g.fillRect(0, 0, 64, 64);
    const flat = new THREE.PlaneGeometry(0.95, 0.75).rotateX(-Math.PI / 2);
    patch = [flat, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })];
  }
  const m = new THREE.Mesh(...patch);
  m.position.y = 0.012;
  return m;
}
export function coat(indoors: boolean): THREE.MeshStandardMaterial {
  const m = made[indoors ? 'room' : 'open'];
  if (!m) throw new Error('the people are not loaded yet');
  return m;
}

/** Chooses the pieces somebody is made of. What another piece hides is left out, so that nothing pokes through. */
function wardrobe(o: Look, seed: number): { parts: Part[]; dyes: Dyes } {
  const r = rng(seed * 31 + 7);
  const one = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  const w = o.woman ? 'f' : 'm';
  const old = new THREE.Color(o.hair).getHSL({ h: 0, s: 0, l: 0 }).l > 0.35;
  const face = old ? `${w}5` : `${w}${1 + (seed % (o.woman ? 4 : 5))}`.replace('m5', 'm6');
  const parts: Part[] = [{ name: face }];
  const dyes: Dyes = { own: '#ffffff', skin: muted(o.skin, 0.74), hair: o.hair, top: muted(o.top, 0.66), low: muted(o.low, 0.66), accent: muted(o.accent, 0.72) };
  const add = (name: string, print: Print = 'plain', second = dyes.accent, rim = false, out = 0): void => { parts.push({ name: `${w}.${name}`, print, second, rim, out }); };
  const legs = (): void => { add('shins'); add('feet'); add('sandals'); };
  const shod = (): void => { if (!o.woman && r() < 0.8) add(one(['shoes', 'boots', 'trainers', 'shoes'])); else { add('feet'); add('sandals'); } };
  const covered = o.over === 'shawl';
  const thick = o.over === 'sweater' || o.over === 'jacket' || o.over === 'vest';
  const layer = (): void => {
    if (o.over === 'jacket' && o.neck === 'tie' && !o.woman) { add('blazer'); return; }
    if (o.over === 'jacket') { add('jacket'); add('front'); return; }
    if (o.over === 'sweater') { add('sweater'); return; }
    if (o.over === 'vest') { add('vest', 'plain', undefined, false, 0.004); add('sleeves'); return; }
    add('sleeves');
    add('shawl', one<Print>(['plain', 'plain', 'paisley', 'check']), pale(dyes.accent, r()), true);
  };
  const dress = covered || thick;
  add('hands');
  if (o.wear === 'coat') {
    [dyes.top, dyes.accent, dyes.low] = [one(['#d9dee2', '#c4d0da', '#e2dccd']), '#eceae4', one(['#2e3238', '#3d3a36', '#4b5058'])];
    add('jacket');
    add('front');
    add('tails', 'plain', undefined, false, 0.012);
    parts[parts.length - 1].dye = '#eceae4';
    if (o.woman) { add('cuffs'); add('feet'); add('sandals'); } else { add('ends'); shod(); }
  } else if (o.wear === 'saree') {
    const print = one<Print>(['plain', 'dots', 'paisley', 'dots', 'stripe']);
    add('saree', print, dyes.accent, true);
    if (dress) layer();
    else { add('fore'); add('arms'); add('belly'); add('blouse'); }
    if (!covered) add('pallu', print, dyes.accent, true, 0.008);
    add('feet');
    add('sandals');
    dyes.top = dyes.accent;
  } else if (o.wear === 'salwar' || (o.woman && o.wear === 'kurta')) {
    const print = one<Print>(['dots', 'paisley', 'plain', 'dots', 'stripe']);
    const light = pale(dyes.low, 0.6);
    if (dress) { add('tails', print, light, true); layer(); } else add('kameez', print, light, true);
    add('cuffs');
    if (!covered && o.wear === 'salwar') add('dupatta', one<Print>(['plain', 'dots', 'plain']), light, true, thick ? 0.022 : 0.012);
    add('feet');
    add('sandals');
  } else if (o.wear === 'kurta') {
    if (r() < 0.7) dyes.low = '#e6e0d2';
    if (dress) { add('tails'); layer(); } else add('kurta');
    add('cuffs');
    add('feet');
    add('sandals');
  } else if (o.wear === 'lungi' || o.wear === 'dhoti') {
    if (dress) layer(); else { add('shirt'); add('sleeves'); }
    add(o.wear, o.wear === 'lungi' ? one<Print>(['check', 'check', 'stripe']) : 'plain', o.wear === 'lungi' ? pale(dyes.low, r()) : dyes.accent, o.wear === 'dhoti');
    legs();
  } else {
    if (!o.woman || o.wear === 'shirt') dyes.low = trousers(dyes.low, r());
    const formal = o.wear === 'uniform' || o.neck === 'tie';
    const print = o.wear === 'uniform' ? 'plain' : one<Print>(['plain', 'check', 'plain', 'stripe']);
    if (dress) { layer(); add(o.woman ? 'jeans' : formal ? 'slacks' : one(['jeans', 'slacks'])); }
    else if (o.woman) { add('shirt'); add('sleeves'); add('jeans'); }
    else if (formal || r() < 0.6) { add('work', print, pale(dyes.top, r())); add('workjeans'); }
    else { add('shirt'); add('sleeves'); add(one(['jeans', 'slacks'])); }
    if (formal && !o.woman) add('shoes'); else shod();
  }
  if (o.over === 'apron') add('apron');
  if (o.neck === 'muffler') add('muffler', 'knit', undefined, false, o.over === 'jacket' ? 0.036 : thick || covered ? 0.02 : 0);
  else if (o.neck === 'gamcha') add('gamcha', 'gamcha', one(['#9c3a2a', '#9c3a2a', '#4a6a4a', '#3d5578']), true, thick || covered ? 0.016 : 0);
  else if (o.neck === 'mala') add('mala');
  else if (o.neck === 'stethoscope' && !o.woman) add('stethoscope', 'plain', undefined, false, 0.03);
  else if (o.neck === 'tie' && !o.woman && o.over !== 'jacket') add('tie');
  if (!o.woman && ['shirt', 'coat', 'uniform'].includes(o.wear) && !covered) add('watch');
  if (o.woman) { add('banglesL'); add('banglesR'); add('jewels'); }
  if (o.face === 'moustache') parts.push({ name: `${face}.moustache` });
  if (o.face === 'beard') parts.push({ name: `${face}.beard` });
  if (o.face === 'glasses') add('glasses');
  parts.push({ name: `${face}.lashes` });
  const hat = o.head;
  parts.push({ name: `${face}.scalp`, print: o.woman ? 'parting' : 'plain' });
  if (o.woman) {
    if (hat === 'pallu') { add('veil', parts.find((p) => p.name === 'f.saree')?.print ?? 'plain', dyes.accent, true); }
    else if (hat === 'cap' || hat === 'monkey') add('cap', 'knit');
    else add(o.wear === 'saree' || old ? 'bun' : o.scale < 0.9 ? one(['braid', 'plait']) : one(['plait', 'braid', 'plait', 'bun']));
  } else if (hat === 'bare' || hat === 'pallu') add(one(['short01', 'short02', 'short04', 'side', 'side']));
  else {
    if (hat !== 'monkey') add('fringe');
    if (hat === 'gamcha') add('turban', one<Print>(['gamcha', 'gamcha', 'plain']), one(['#a8402e', '#4f6f4c', '#8a3b30']), true); else add(hat, hat === 'cap' || hat === 'monkey' ? 'knit' : 'plain');
  }
  const has = (...names: string[]): boolean => parts.some((p) => names.includes(p.name.slice(2)));
  if (has('sweater', 'vest', 'kurta', 'kameez', 'shawl')) parts[0].tuck = 'neck';
  if (has('sweater', 'vest', 'shawl', 'jacket', 'shirt', 'blazer')) for (const p of parts) if (['jeans', 'slacks', 'tails', 'lungi', 'dhoti', 'saree'].includes(p.name.slice(2))) p.tuck = 'waist';
  for (const p of parts) if (p.name.endsWith('.cuffs')) p.tuck = 'thigh'; else if (p.name.endsWith('.sleeves') && has('vest', 'shawl')) p.tuck = covered ? 'shoulder' : 'arm'; else if (/shoes|boots|trainers/.test(p.name)) p.tuck = 'ankle';
  return { parts, dyes };
}

/** Cloth and skin outdoors are never as bright as fresh paint. */
function muted(hex: string, keep: number): string {
  const c = new THREE.Color(hex);
  const { h, s, l } = c.getHSL({ h: 0, s: 0, l: 0 });
  return `#${c.setHSL(h, s * keep, l).getHexString()}`;
}
const TROUSERS = ['#3a3d44', '#4a4238', '#2f3a4c', '#5b5a55', '#6b5d49', '#27292e', '#46505c'];
/** Trousers keep a quiet colour and lose a loud one. */
function trousers(hex: string, luck: number): string {
  const { s, l } = new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 });
  return s > 0.24 && l > 0.2 ? TROUSERS[Math.floor(luck * TROUSERS.length)] : hex;
}

/** A lighter or darker sister of a colour, for patterns. */
function pale(hex: string, luck: number): string {
  const c = new THREE.Color(hex);
  const { h, s, l } = c.getHSL({ h: 0, s: 0, l: 0 });
  return `#${c.setHSL((h + (luck - 0.5) * 0.16 + 1) % 1, s * 0.8, l > 0.45 ? l * 0.42 : Math.min(0.86, l * 1.6 + 0.28)).getHexString()}`;
}

const bytes = (hex: string): number[] => [0, 8, 16].map((k) => (new THREE.Color(hex).getHex() >> (16 - k)) & 255);

/** How far the trunk stands out at a height, for stout people: most at the belly. */
const girth = (y: number): number => Math.max(0, Math.min(1, (y - 0.35) / 0.55)) * Math.max(0, Math.min(1, (1.46 - y) / 0.3));

const ramp = (from: number, to: number, v: number): number => Math.max(0, Math.min(1, (v - from) / (to - from)));

/** Joins the pieces into the figures drawn from near (0), further (1) and far away (2). */
export function figure(o: Look, seed: number, levels: readonly number[]): THREE.BufferGeometry[] {
  const { parts, dyes } = wardrobe(o, seed);
  const r = rng(seed * 17 + 3);
  const stout = (r() ** 2 * 0.3 - 0.05) * (o.scale < 0.9 ? 0.3 : 1);
  const child = Math.max(0, 0.92 - o.scale) * 0.9;
  const tone = new Map(SLOTS.map((k) => { return [k, bytes(dyes[k])] as const; }));
  return levels.map((level) => {
    const own = parts.flatMap((p) => { const g = pieces.get(`${p.name}.${level}`); return g ? [{ p, g }] : []; });
    const count = own.reduce((n, { g }) => n + g.attributes.position.count, 0);
    const corners = own.reduce((n, { g }) => n + (g.index?.count ?? 0), 0);
    const [position, normal, uv, weave] = [new Float32Array(count * 3), new Int8Array(count * 4), new Float32Array(count * 2), new Float32Array(count * 3)];
    const [dye, second, bone, pull] = [new Uint8Array(count * 4), new Uint8Array(count * 4), new Uint8Array(count * 4), new Uint8Array(count * 4)];
    const index = new Uint32Array(corners);
    let [at, end] = [0, 0];
    for (const { p, g } of own) {
      const a = g.attributes;
      const n = a.position.count;
      position.set(a.position.array, at * 3);
      normal.set(a.normal.array, at * 4);
      uv.set(a.uv.array, at * 2);
      bone.set(a.bone.array, at * 4);
      pull.set(a.pull.array, at * 4);
      const dyed = p.dye ? bytes(p.dye) : null;
      const tint = bytes(p.second ?? '#ffffff');
      const [facts, flat, id] = [a.facts.array, a.cloth.array, PRINTS[p.print ?? 'plain']];
      // Cloth that is worn gathered would squeeze its pattern to threads.
      const wide = /gamcha|muffler/.test(p.name) ? 0.25 : 1;
      for (let i = 0; i < n; i++) {
        const k = at + i;
        const c = dyed && facts[i * 4] === 3 ? dyed : tone.get(SLOTS[facts[i * 4]]);
        if (c) dye.set(c, k * 4);
        dye[k * 4 + 3] = facts[i * 4 + 1];
        second.set(tint, k * 4);
        second[k * 4 + 3] = id;
        weave[k * 3] = flat[i * 2] * wide;
        weave[k * 3 + 1] = flat[i * 2 + 1];
        weave[k * 3 + 2] = p.rim || facts[i * 4 + 1] === 2 ? facts[i * 4 + 2] / 255 : 0;

        const [x, y, z] = [position[k * 3], position[k * 3 + 1], position[k * 3 + 2]];
        if (p.out) {
          const up = Math.max(0, y - 1.25) * 1.5;
          const far = p.out / Math.max(0.01, Math.hypot(x, up, z));
          position[k * 3] += x * far;
          position[k * 3 + 1] += up * far;
          position[k * 3 + 2] += z * far;
        }
        if (p.tuck === 'thigh') {
          const slim = 1 - 0.4 * ramp(0.46, 0.56, y);
          const leg = Math.sign(x) * 0.1;
          position[k * 3] = leg + (x - leg) * slim;
          position[k * 3 + 2] = z * slim;
        } else if (p.tuck === 'ankle') {
          const slim = 1 - 0.45 * ramp(0.085, 0.12, y);
          const foot = Math.sign(x) * 0.115;
          position[k * 3] = foot + (x - foot) * slim;
          position[k * 3 + 2] = 0.03 + (z - 0.03) * slim;
        } else if (p.tuck === 'arm') {
          const [side, high, deep] = [x - Math.sign(x) * 0.1, y - Math.min(y, 1.33), 0.026 * ramp(0.235, 0.2, Math.abs(x))];
          const near = 1 - Math.min(0.6, deep / Math.max(0.02, Math.hypot(side, high, z)));
          position[k * 3] = x - side * (1 - near);
          position[k * 3 + 1] = y - high * (1 - near);
          position[k * 3 + 2] = z * near;
        } else if (p.tuck) {
          const wide = Math.max(0.02, Math.hypot(x, z));
          const deep = p.tuck === 'neck' ? 0.016 * ramp(1.46, 1.41, y) : p.tuck === 'shoulder' ? 0.03 * ramp(1.15, 1.3, y) : (/jeans|slacks/.test(p.name) ? 0.024 : 0.042) * ramp(0.82, 0.92, y);
          if (p.tuck === 'neck' || p.tuck === 'shoulder') for (let j = 0; j < 3; j++) position[k * 3 + j] -= (a.normal.array[i * 4 + j] / 127) * deep;
          else for (const j of [0, 2]) position[k * 3 + j] *= 1 - Math.min(0.6, deep / wide);
        }
        const out = 1 + stout * girth(y);
        position[k * 3] *= 1 + (out - 1) * 0.6;
        position[k * 3 + 2] *= out + (position[k * 3 + 2] < 0 ? (out - 1) * 0.5 : 0);
        // Children have larger heads for their size.
        if (child && y > 1.44) { const q = 1 + child * Math.min(1, (y - 1.44) / 0.06); position[k * 3] *= q; position[k * 3 + 1] = 1.44 + (y - 1.44) * q; position[k * 3 + 2] *= q; }
      }
      const ix = g.index?.array ?? [];
      for (let i = 0; i < ix.length; i++) index[end + i] = ix[i] + at;
      at += n;
      end += ix.length;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(position, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setAttribute('weave', new THREE.BufferAttribute(weave, 3));
    out.setAttribute('dye', new THREE.BufferAttribute(dye, 4, true));
    out.setAttribute('second', new THREE.BufferAttribute(second, 4, true));
    out.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4));
    out.setAttribute('skinWeight', new THREE.BufferAttribute(pull, 4, true));
    out.setIndex(new THREE.BufferAttribute(index, 1));
    return out;
  });
}
