import * as THREE from 'three';

/** Three planes that cut away whatever stands between the camera and an opened room. */
export const CLIP = [0, 1, 2].map(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e6));
/** Draws with nothing cut away, whatever room the player is in. */
export function uncutaway(draw: () => void): void {
  const cut = CLIP.map((p) => p.constant);
  for (const p of CLIP) p.constant = 1e6;
  draw();
  CLIP.forEach((p, i) => { p.constant = cut[i]; });
}
/** Photographed stains, shared by everything outdoors: plaster in red, concrete in green, soft clouds in blue. */
export const grain = { value: null as THREE.Texture | null };
/** Gives plain painted things the small stains and scratches of use, laid on along their own shape. */
const used = <M extends THREE.Material>(m: M): M => {
  m.onBeforeCompile = (s) => {
    s.uniforms.grainMap = grain;
    s.vertexShader = `varying vec3 vOwn;\nvarying vec3 vSide;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOwn = position;\n  vSide = abs(normal);');
    s.fragmentShader = `varying vec3 vOwn;\nvarying vec3 vSide;\nuniform sampler2D grainMap;\n${s.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
  vec2 spot = vSide.y > 0.6 ? vOwn.xz : vSide.x > vSide.z ? vOwn.zy : vOwn.xy;
  vec3 worn = texture2D(grainMap, spot * 0.71).rgb;
  diffuseColor.rgb *= 0.58 + worn.r * 0.42 + worn.g * 0.42;`);
  };
  return m;
};
export const paint = used(new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: CLIP }));
/** Makes the cut hide a thing as a whole, by the middle given in mid, and never slice it open. */
const uncut = <M extends THREE.Material>(m: M): M => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec4 mid;\n${s.vertexShader}`.replace('#include <clipping_planes_vertex>', '#if NUM_CLIPPING_PLANES > 0\n  vClipPosition = -(modelViewMatrix * vec4(mid.xyz, 1.0)).xyz;\n#endif');
  };
  return m;
};
/** Paint and glow for the furniture of a room. */
export const solid = uncut(new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: CLIP }));
export const gleam = uncut(new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: CLIP }));
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: CLIP });
export type V3 = [number, number, number];

/** What a thing is made of, in the order of the pictures in stuff.jpg. */
export const STUFF = { paint: 0, wood: 1, steel: 2, cloth: 3, card: 4, stone: 5, brass: 6 } as const;
export type Stuff = keyof typeof STUFF;
const known = new Map<string, number>();
/** Guesses from its colour what a thing is made of: browns are wood, plain greys steel, deep yellows brass. */
export function stuffOf(color: string): number {
  let k = known.get(color);
  if (k !== undefined) return k;
  const q = { h: 0, s: 0, l: 0 };
  new THREE.Color(color).getHSL(q, THREE.SRGBColorSpace);
  k = q.s < 0.12 && q.l > 0.42 && q.l < 0.84 ? STUFF.steel : q.h > 0.045 && q.h < 0.115 && q.s > 0.18 && q.s < 0.62 && q.l > 0.17 && q.l < 0.66 ? STUFF.wood : q.h > 0.095 && q.h < 0.135 && q.s > 0.45 && q.s < 0.72 && q.l > 0.42 && q.l < 0.68 ? STUFF.brass : STUFF.paint;
  if (known.size > 4000) known.clear();
  known.set(color, k);
  return k;
}
/** Where a point lies on the face of a box, in metres from its middle along the longer side first, and half the measures of that face. */
export function faceOf(nx: number, ny: number, x: number, y: number, z: number, w: number, h: number, d: number, out: Float32Array, o: number): void {
  const [a, b, p, q] = Math.abs(nx) > 0.5 ? [z, y, d, h] : Math.abs(ny) > 0.5 ? [x, z, w, d] : [x, y, w, h];
  const turn = q > p;
  out[o] = turn ? b : a;
  out[o + 1] = turn ? a : b;
  out[o + 2] = (turn ? q : p) / 2;
  out[o + 3] = (turn ? p : q) / 2;
}

interface Shape { p: Float32Array; n: Float32Array; uv: Float32Array; ix: ArrayLike<number> }
/** Points and normals belong to one part alone; uv, index and a plain colour may be shared. */
interface Part extends Shape { c: ArrayLike<number>; bone: number; ids?: Uint16Array; pull?: Float32Array; set?: number; kind?: number; face?: Float32Array }

const floats = (a: ArrayLike<number>): Float32Array => (a instanceof Float32Array ? a : Float32Array.from(a));

function shapeOf(g: THREE.BufferGeometry): Shape {
  const count = g.attributes.position.count;
  if (!g.attributes.normal) g.computeVertexNormals();
  const { position, normal, uv } = g.attributes;
  const n = floats(normal.array);
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return { p: floats(position.array), n, uv: uv ? floats(uv.array) : new Float32Array(count * 2), ix: g.index ? g.index.array : Uint32Array.from({ length: count }, (_, i) => i) };
}

/** Remembers unit shapes, so a box or a ball is worked out only once. */
function unit(make: (key: number) => THREE.BufferGeometry): (key: number) => Shape {
  const known = new Map<number, Shape>();
  return (key) => {
    let s = known.get(key);
    if (!s) {
      if (known.size > 99) known.clear();
      known.set(key, (s = shapeOf(make(key))));
    }
    return s;
  };
}

const BOX = shapeOf(new THREE.BoxGeometry(1, 1, 1));
const BALL = unit((seg) => new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.75))));
const RING = unit((arc) => new THREE.TorusGeometry(1, 0.5, 6, 16, arc));
const ROD = unit((key) => {
  const [seg, top, bottom] = [key >> 2, key & 2 ? 1 : 0, key & 1];
  const g = new THREE.CylinderGeometry(top, bottom, 1, seg);
  const n = g.attributes.normal;
  for (let i = 0; i < (seg + 1) * 2; i++) { const l = Math.hypot(n.getX(i), n.getZ(i)) || 1; n.setXYZ(i, n.getX(i) / l, 0, n.getZ(i) / l); }
  return g;
});

const COLORS = new Map<string, V3>();
function rgb(color: string): V3 {
  let c = COLORS.get(color);
  if (!c) {
    const q = new THREE.Color(color);
    if (COLORS.size > 4000) COLORS.clear();
    COLORS.set(color, (c = [q.r, q.g, q.b]));
  }
  return c;
}

const TURN = new THREE.Matrix4();
const ANGLES = new THREE.Euler();
/** Moves points, turns them about the origin in YXZ order, then moves them again. */
function place(p: Float32Array, n: Float32Array, x: number, y: number, z: number, rot?: V3, at?: V3): void {
  const [ax, ay, az] = at ?? [0, 0, 0];
  if (!rot) {
    const [dx, dy, dz] = [x + ax, y + ay, z + az];
    for (let i = 0; i < p.length; i += 3) { p[i] += dx; p[i + 1] += dy; p[i + 2] += dz; }
    return;
  }
  const e = TURN.makeRotationFromEuler(ANGLES.set(rot[0], rot[1], rot[2], 'YXZ')).elements;
  const [a, b, c, d, f, g, h, k, l] = [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]];
  for (let i = 0; i < p.length; i += 3) {
    const u = p[i] + x;
    const v = p[i + 1] + y;
    const w = p[i + 2] + z;
    p[i] = a * u + b * v + c * w + ax;
    p[i + 1] = d * u + f * v + g * w + ay;
    p[i + 2] = h * u + k * v + l * w + az;
    const q = n[i];
    const r = n[i + 1];
    const s = n[i + 2];
    n[i] = a * q + b * r + c * s;
    n[i + 1] = d * q + f * r + g * s;
    n[i + 2] = h * q + k * r + l * s;
  }
}

export type Span = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, points: number) => void;
/** Gives the box around some of the points, from one place in the list to another. */
export function span(p: Float32Array, from: number, to: number, each: Span): void {
  let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = from; i < to; i += 3) {
    x0 = Math.min(x0, p[i]);
    x1 = Math.max(x1, p[i]);
    y0 = Math.min(y0, p[i + 1]);
    y1 = Math.max(y1, p[i + 1]);
    z0 = Math.min(z0, p[i + 2]);
    z1 = Math.max(z1, p[i + 2]);
  }
  if (x1 >= x0) each(x0, y0, z0, x1, y1, z1, (to - from) / 3);
}

type Box = [number, number, number, number, number, number];
/** The middle of every part or, when parts of one set make a narrow thing such as a shelf, the middle of that thing. */
export function middles(boxes: Box[], sets: ArrayLike<number>): V3[] {
  const whole = new Map<number, Box>();
  boxes.forEach((b, i) => {
    const q = whole.get(sets[i]);
    if (!q) { if (sets[i]) whole.set(sets[i], [...b]); return; }
    for (let a = 0; a < 3; a++) { q[a] = Math.min(q[a], b[a]); q[a + 3] = Math.max(q[a + 3], b[a + 3]); }
  });
  return boxes.map((b, i) => {
    const q = whole.get(sets[i]);
    const o = q && Math.min(q[3] - q[0], q[5] - q[2]) < 1.3 ? q : b;
    return [(o[0] + o[3]) / 2, (o[1] + o[4]) / 2, (o[2] + o[5]) / 2];
  });
}

/** Collects coloured primitives and merges them into one mesh. */
export class Kit {
  private parts: Part[] = [];
  private bone = -1;
  private sets = 0;
  get size(): number {
    return this.parts.length;
  }
  get triangles(): number {
    return this.parts.reduce((n, q) => n + q.ix.length / 3, 0);
  }
  /** The box around every part. */
  spans(each: Span): void {
    for (const q of this.parts) span(q.p, 0, q.p.length, each);
  }
  private put(s: Shape, p: Float32Array, n: Float32Array, color: string, x: number, y: number, z: number, rot?: V3, at?: V3): this {
    place(p, n, x, y, z, rot, at);
    this.parts.push({ p, n, uv: s.uv, ix: s.ix, c: rgb(color), bone: this.bone, kind: stuffOf(color) });
    return this;
  }
  /** Adds any geometry and keeps it. rot turns it about its own origin (YXZ order), at then moves it. */
  add(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, rot?: V3, at?: V3): this {
    const s = shapeOf(g);
    return this.put(s, s.p, s.n, color, x, y, z, rot, at);
  }
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, rot?: V3, at?: V3): this {
    const p = new Float32Array(BOX.p.length);
    for (let i = 0; i < p.length; i += 3) { p[i] = BOX.p[i] * w; p[i + 1] = BOX.p[i + 1] * h; p[i + 2] = BOX.p[i + 2] * d; }
    const face = new Float32Array((p.length / 3) * 4);
    for (let i = 0; i < p.length; i += 3) faceOf(BOX.n[i], BOX.n[i + 1], p[i], p[i + 1], p[i + 2], w, h, d, face, (i / 3) * 4);
    this.put(BOX, p, BOX.n.slice(), color, x, y, z, rot, at);
    this.parts[this.parts.length - 1].face = face;
    return this;
  }
  cyl(top: number, bottom: number, h: number, color: string, x: number, y: number, z: number, seg = 10, rot?: V3, at?: V3): this {
    const s = ROD((Math.floor(seg) << 2) | (top > 0 ? 2 : 0) | (bottom > 0 ? 1 : 0));
    const [p, n] = [new Float32Array(s.p.length), s.n.slice()];
    const lean = h ? (bottom - top) / h : 0;
    const flat = 1 / Math.hypot(1, lean);
    for (let i = 0; i < p.length; i += 3) {
      const r = s.p[i + 1] > 0 ? top : bottom;
      p[i] = s.p[i] * r;
      p[i + 1] = s.p[i + 1] * h;
      p[i + 2] = s.p[i + 2] * r;
      if (n[i + 1] === 0) { n[i] *= flat; n[i + 1] = lean * flat; n[i + 2] *= flat; }
    }
    return this.put(s, p, n, color, x, y, z, rot, at);
  }
  ball(r: number, color: string, x: number, y: number, z: number, scale?: V3, seg = 8): this {
    const s = BALL(seg);
    const [p, n] = [new Float32Array(s.p.length), s.n.slice()];
    const [a, b, c] = scale ? scale.map((v) => v || 1e-6) : [1, 1, 1];
    for (let i = 0; i < p.length; i += 3) {
      p[i] = s.p[i] * r * a;
      p[i + 1] = s.p[i + 1] * r * b;
      p[i + 2] = s.p[i + 2] * r * c;
      if (!scale) continue;
      const l = 1 / Math.hypot(n[i] / a, n[i + 1] / b, n[i + 2] / c);
      n[i] *= l / a;
      n[i + 1] *= l / b;
      n[i + 2] *= l / c;
    }
    return this.put(s, p, n, color, x, y, z);
  }
  /** Spins a profile of [radius, height] points: domes, pots, bells, pillars. */
  lathe(profile: [number, number][], color: string, x: number, y: number, z: number, seg = 14): this {
    return this.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), color, x, y, z);
  }
  /** Extrudes an outline of [x, y] points by depth, centred on z. */
  prism(points: [number, number][], depth: number, color: string, x: number, y: number, z: number, rot?: V3, at?: V3): this {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), { depth, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -depth / 2);
    return this.add(g, color, x, y, z, rot, at);
  }
  /** A pipe or wire through points. */
  tube(points: V3[], r: number, color: string, seg = 5): this {
    return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), Math.max(2, points.length * 3), r, seg), color);
  }
  ring(R: number, r: number, color: string, x: number, y: number, z: number, rot?: V3, arc = Math.PI * 2): this {
    const s = RING(arc);
    const [p, n] = [new Float32Array(s.p.length), s.n.slice()];
    for (let i = 0; i < p.length; i++) p[i] = (s.p[i] - n[i] * 0.5) * R + n[i] * r;
    return this.put(s, p, n, color, 0, 0, 0, rot, [x, y, z]);
  }
  wheel(r: number, w: number, x: number, z: number): this {
    this.cyl(r, r, w, '#1b1b1c', 0, 0, 0, 14, [0, 0, Math.PI / 2], [x, r, z]);
    return this.cyl(r * 0.55, r * 0.55, w + 0.02, '#9a9da0', 0, 0, 0, 10, [0, 0, Math.PI / 2], [x, r, z]);
  }
  /** Changes the part added last, before anything else is added. */
  last(fn: (g: THREE.BufferGeometry) => void): this {
    const q = this.parts[this.parts.length - 1];
    const count = q.p.length / 3;
    const g = new THREE.BufferGeometry();
    const set = (name: string, a: Float32Array | Uint16Array, size: number): unknown => g.setAttribute(name, new THREE.BufferAttribute(a, size));
    set('position', q.p, 3);
    set('normal', q.n, 3);
    set('uv', q.uv.slice(), 2);
    set('color', Float32Array.from({ length: count * 3 }, (_, i) => q.c[q.c.length === 3 ? i % 3 : i]), 3);
    g.setIndex(Array.from(q.ix));
    fn(g);
    const { color, skinIndex, skinWeight } = g.attributes;
    this.parts[this.parts.length - 1] = { ...shapeOf(g), c: floats(color.array), bone: q.bone, set: q.set, kind: q.kind, ids: (skinIndex?.array as Uint16Array | undefined) ?? q.ids, pull: (skinWeight?.array as Float32Array | undefined) ?? q.pull };
    return this;
  }
  /** Copies everything from another kit to a new spot. */
  stamp(from: Kit, x: number, y: number, z: number, ry = 0, s = 1): this {
    const [sin, cos] = [Math.sin(ry), Math.cos(ry)];
    const set = ++this.sets;
    for (const o of from.parts) {
      const [p, n] = [new Float32Array(o.p.length), new Float32Array(o.n.length)];
      for (let i = 0; i < p.length; i += 3) {
        const a = o.p[i] * s;
        const b = o.p[i + 2] * s;
        p[i] = a * cos + b * sin + x;
        p[i + 1] = o.p[i + 1] * s + y;
        p[i + 2] = b * cos - a * sin + z;
        n[i] = o.n[i] * cos + o.n[i + 2] * sin;
        n[i + 1] = o.n[i + 1];
        n[i + 2] = o.n[i + 2] * cos - o.n[i] * sin;
      }
      this.parts.push({ ...o, p, n, set });
    }
    return this;
  }
  /** Ties the next parts to one bone of a person. */
  on(bone: number): this {
    this.bone = bone;
    return this;
  }
  /** Ties each point to up to four bones, given as four numbers and four shares. */
  tie(g: THREE.BufferGeometry, at: (x: number, y: number) => number[]): void {
    const p = g.attributes.position;
    const [ids, w] = [new Uint16Array(p.count * 4), new Float32Array(p.count * 4)];
    for (let i = 0; i < p.count; i++) {
      const v = at(p.getX(i), p.getY(i));
      ids.set(v.slice(0, 4), i * 4);
      w.set(v.slice(4), i * 4);
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(ids, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
  }
  /** With mids, every point also knows the middle of the thing it belongs to. */
  geometry(mids = false): THREE.BufferGeometry {
    let [count, corners, tied] = [0, 0, false];
    for (const q of this.parts) { count += q.p.length / 3; corners += q.ix.length; tied ||= q.bone >= 0 || !!q.ids; }
    const [p, n, c, uv] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 2)];
    const ix = count > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
    const [ids, pull] = [new Uint16Array(tied ? count * 4 : 0), new Float32Array(tied ? count * 4 : 0)];
    let [v, t] = [0, 0];
    for (const q of this.parts) {
      const len = q.p.length / 3;
      p.set(q.p, v * 3);
      n.set(q.n, v * 3);
      uv.set(q.uv, v * 2);
      if (q.c.length > 3) c.set(q.c, v * 3);
      else for (let i = v * 3; i < (v + len) * 3; i += 3) { c[i] = q.c[0]; c[i + 1] = q.c[1]; c[i + 2] = q.c[2]; }
      for (let i = 0; i < q.ix.length; i++) ix[t + i] = q.ix[i] + v;
      if (q.ids && q.pull) { ids.set(q.ids, v * 4); pull.set(q.pull, v * 4); }
      else if (tied) for (let i = v * 4; i < (v + len) * 4; i += 4) { ids[i] = Math.max(0, q.bone); pull[i] = 1; }
      v += len;
      t += q.ix.length;
    }
    const g = new THREE.BufferGeometry();
    const set = (name: string, a: Float32Array | Uint16Array, size: number): unknown => g.setAttribute(name, new THREE.BufferAttribute(a, size));
    set('position', p, 3);
    set('normal', n, 3);
    set('color', c, 3);
    set('uv', uv, 2);
    if (tied) { set('skinIndex', ids, 4); set('skinWeight', pull, 4); }
    if (mids) {
      const boxes: Box[] = [];
      this.spans((x0, y0, z0, x1, y1, z1) => boxes.push([x0, y0, z0, x1, y1, z1]));
      const [mid, face, at] = [new Float32Array(count * 4), new Float32Array(count * 4), middles(boxes, this.parts.map((q) => q.set ?? 0))];
      let i = 0;
      this.parts.forEach((q, k) => {
        if (q.face) face.set(q.face, i * 4);
        for (let j = 0; j < q.p.length; j += 3, i++) {
          mid.set(at[k], i * 4);
          mid[i * 4 + 3] = q.kind ?? 0;
          if (!q.face) faceOf(q.n[j], q.n[j + 1], q.p[j], q.p[j + 1], q.p[j + 2], 99, 99, 99, face, i * 4);
        }
      });
      set('mid', mid, 4);
      set('face', face, 4);
      g.userData.boxes = boxes;
    }
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    return g;
  }
  /** A mesh that the cut hides as a whole, by its own origin. */
  whole(): THREE.Mesh {
    const m = this.mesh(solid);
    const mid = m.geometry.attributes.mid.array as Float32Array;
    for (let i = 0; i < mid.length; i++) if (i % 4 < 3) mid[i] = 0;
    return m;
  }
  mesh(material: THREE.Material = paint): THREE.Mesh {
    const m = new THREE.Mesh(this.geometry(material === solid || material === gleam), material);
    m.castShadow = m.receiveShadow = material !== glow && material !== gleam;
    return m;
  }
}
