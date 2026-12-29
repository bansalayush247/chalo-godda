import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, FONT, texture } from '../city';
import { CLIP, glow, Kit, makeVehicle, paint, SPECS, type V3, type VehicleKind } from '../models';
import type { Play } from '../play';
import type { Plan } from '../rooms';
import { inRing, rng, type Building, type World } from '../world';

export type P2 = [number, number];
/** left, bottom, right, top of an opening in a wall */
export type Gap = [number, number, number, number];

/** Everything here that follows the clock, the open rooms or the player's distance. */
export class Town {
  readonly night: THREE.Object3D[] = [];
  readonly shine: { m: THREE.MeshLambertMaterial; on: number }[] = [];
  readonly moving: { x: number; z: number; far: number; run: (dt: number) => void }[] = [];
  private leaves: { i: number; leaf: THREE.Object3D }[] = [];
  constructor(readonly play: Play) {}
  /** Shows a group only within `far` metres of a point. */
  show(o: THREE.Object3D, x: number, z: number, far = 1400): void {
    const holder = new THREE.Group().add(o);
    this.play.scene.add(holder);
    this.play.city.roofs.add(holder);
    this.play.city.streamed.push({ x, z, far, o: holder });
  }
  /** Puts a model in place of a generic building, also when its room is already open. */
  swap(b: Building, model: THREE.Object3D, far = 1400, height = b.h): void {
    const { rooms, city, me } = this.play;
    const room = rooms.live.get(b.index);
    if (room && me.room !== room) { room.free(); rooms.live.delete(b.index); }
    city.replace(b.index, model, far);
    b.h = height;
    if (b.place >= 0) city.signs.skip.add(this.play.world.raw.places[b.place].id);
    this.clear((x, z) => inRing(x, z, b.pts), b.cx, b.cz, 60);
  }
  door(i: number, leaf: THREE.Object3D): void {
    this.leaves.push({ i, leaf });
  }
  /** Takes trees and generic roof tanks away where a landmark really stands. */
  clear(covers: (x: number, z: number) => boolean, cx: number, cz: number, r: number): void {
    const m = new THREE.Matrix4();
    for (const s of this.play.city.streamed) {
      if (!(s.o instanceof THREE.InstancedMesh) || Math.abs(s.x - cx) > r + 130 || Math.abs(s.z - cz) > r + 130) continue;
      let cut = false;
      for (let i = 0; i < s.o.count; i++) {
        s.o.getMatrixAt(i, m);
        if (!covers(m.elements[12], m.elements[14])) continue;
        s.o.setMatrixAt(i, m.multiplyScalar(0));
        cut = true;
      }
      if (cut) s.o.instanceMatrix.needsUpdate = true;
    }
  }
  slow(): void {
    const dark = this.play.light < 0.4;
    for (const o of this.night) o.visible = dark;
    for (const s of this.shine) s.m.emissiveIntensity = dark ? s.on : 0;
    for (const { i, leaf } of this.leaves) leaf.visible = !this.play.rooms.live.has(i);
  }
  update(dt: number): void {
    const { me } = this.play;
    for (const q of this.moving) if (Math.hypot(q.x - me.x, q.z - me.z) < q.far) q.run(dt);
  }
  /** Lets a painted sign be read after dark. */
  bright(sign: THREE.Mesh, on = 0.42): THREE.Mesh {
    const m = sign.material as THREE.MeshLambertMaterial;
    m.emissiveMap = m.map;
    m.emissive.set('#ffffff');
    m.emissiveIntensity = 0;
    this.shine.push({ m, on });
    return sign;
  }
  /** A mesh that shines, and is there only after dark. */
  dark(k: Kit): THREE.Mesh {
    const m = k.mesh(glow);
    this.night.push(m);
    m.visible = false;
    return m;
  }
}

/** Local axes at a place: +z out of the front towards the street, +x to the right as seen from there. */
export class Frame {
  readonly group = new THREE.Group();
  private s: number;
  private c: number;
  constructor(readonly world: World, readonly x: number, readonly y: number, readonly z: number, readonly ry: number) {
    [this.s, this.c] = [Math.sin(ry), Math.cos(ry)];
    this.group.position.set(x, y, z);
    this.group.rotation.y = ry;
  }
  static of(world: World, p: Plan): Frame {
    return new Frame(world, p.x, p.y, p.z, p.ry);
  }
  out(x: number, z: number): P2 {
    return [this.x + x * this.c + z * this.s, this.z - x * this.s + z * this.c];
  }
  into(wx: number, wz: number): P2 {
    const [x, z] = [wx - this.x, wz - this.z];
    return [x * this.c - z * this.s, x * this.s + z * this.c];
  }
  ring(b: Building): P2[] {
    return Array.from({ length: b.pts.length / 2 }, (_, i) => this.into(b.pts[i * 2], b.pts[i * 2 + 1]));
  }
  /** Height of the real ground in this frame. */
  ground(x: number, z: number): number {
    return this.world.ground(...this.out(x, z)) - this.y;
  }
  /** Solid lines: ends, half thickness and the height above the frame where they stop. */
  solid(lines: [number, number, number, number, number, number?][]): void {
    this.world.block(lines.map(([ax, az, bx, bz, r, top]) => { const [a, b] = [this.out(ax, az), this.out(bx, bz)]; return { x0: a[0], z0: a[1], x1: b[0], z1: b[1], r, ...(top === undefined ? {} : { y0: this.y - 3, y1: this.y + top }) }; }));
  }
  posts(at: P2[], r: number): void {
    this.solid(at.map(([x, z]) => [x, z, x, z, r]));
  }
  /** A walkable surface over a rectangle, with its height in this frame. */
  deck(x0: number, z0: number, x1: number, z1: number, y: (x: number, z: number) => number, solid?: boolean): void {
    this.world.raise({ pts: [this.out(x0, z0), this.out(x1, z0), this.out(x1, z1), this.out(x0, z1)].flat(), solid, y: (wx, wz) => this.y + y(...this.into(wx, wz)) });
  }
  /** Steps from the ground up to the floor at z0, going down towards +z. */
  steps(k: Kit, x0: number, x1: number, z0: number, color: string, top = 0): number {
    const mid = (x0 + x1) / 2;
    const n = Math.max(1, Math.ceil((top - Math.min(this.ground(mid, z0 + 1), this.ground(x0, z0 + 1), this.ground(x1, z0 + 1)) - 0.03) / 0.165));
    for (let i = 0; i < n; i++) k.box(x1 - x0, 0.165 + 0.6, 0.32, i % 2 ? color : shade(color, 0.93), mid, top - i * 0.165 - 0.3825, z0 + 0.16 + i * 0.32);
    this.deck(x0, z0 - 0.3, x1, z0 + n * 0.32, (_, z) => top - Math.max(0, Math.min(n, (z - z0) / 0.32)) * 0.165);
    return z0 + n * 0.32;
  }
}

export function shade(c: string, f: number): string {
  return `#${new THREE.Color(c).convertLinearToSRGB().multiplyScalar(f).convertSRGBToLinear().getHexString()}`;
}

/** Copies a wall drawn in its own axes (x along the edge from left to right, z towards the viewer) to every edge of an outline. */
export function wrap(k: Kit, lit: Kit, ring: P2[], draw: (k: Kit, lit: Kit, L: number, i: number) => void): void {
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.05) return;
    const [p, q] = [new Kit(), new Kit()];
    draw(p, q, L, i);
    const ry = Math.atan2(az - bz, bx - ax);
    if (p.size) k.stamp(p, ax, 0, az, ry);
    if (q.size) lit.stamp(q, ax, 0, az, ry);
  });
}

/** A flat slab over an outline, from y up to y + t. */
export function slab(k: Kit, ring: P2[], y: number, t: number, color: string): void {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: t, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  k.add(g, color, 0, y, 0);
}

/** A wall of any outline with openings cut out; its face is at z and it goes back by depth. */
export function pierced(k: Kit, ring: P2[], holes: P2[][], color: string, z = 0, depth = 0.25): void {
  const s = new THREE.Shape(ring.map((p) => new THREE.Vector2(...p)));
  s.holes = holes.map((h) => new THREE.Path(h.map((p) => new THREE.Vector2(...p))));
  k.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), color, 0, 0, z - depth);
}
export const box = ([a, b, c, d]: Gap): P2[] => [[a, b], [c, b], [c, d], [a, d]];

export interface Glass { cols?: number; rows?: number; glass?: string | string[]; frame?: string; z?: number; bars?: number; lit?: number; light?: string; bar?: number; flat?: boolean }
/** Glass with mullions in an opening. Some panes light up at night. */
export function glaze(k: Kit, lit: Kit, [a, b, c, d]: Gap, r: () => number, o: Glass = {}): void {
  const { cols = 2, rows = 1, glass = '#3a5160', frame = '#d9d6cd', z = -0.18, bars = 0, light = '#ffe0a3', bar = 0.05 } = o;
  const [w, h] = [(c - a) / cols, (d - b) / rows];
  const tones = [glass].flat();
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const [x, y] = [a + (i + 0.5) * w, b + (j + 0.5) * h];
      k.add(new THREE.PlaneGeometry(w, h), shade(tones[Math.floor(r() * tones.length)], 0.86 + r() * 0.24), x, y, z);
    }
  if (r() < (o.lit ?? 0.5)) lit.add(new THREE.PlaneGeometry(c - a, d - b), shade(light, 0.55 + r() * 0.45), (a + c) / 2, (b + d) / 2, z + 0.012);
  const strip = (sw: number, sh: number, x: number, y: number): unknown => (o.flat ? k.add(new THREE.PlaneGeometry(sw, sh), frame, x, y, z + 0.035) : k.box(sw, sh, 0.05, frame, x, y, z + 0.03));
  for (let i = 0; i <= cols; i++) strip(bar, d - b, Math.min(c - bar / 2, Math.max(a + bar / 2, a + i * w)), (b + d) / 2);
  for (let j = 0; j <= rows; j++) strip(c - a, bar, (a + c) / 2, Math.min(d - bar / 2, Math.max(b + bar / 2, b + j * h)));
  for (let i = 1; i <= bars; i++) k.box(0.02, d - b, 0.02, '#3c3a38', a + ((c - a) * i) / (bars + 1), (b + d) / 2, z + 0.09);
}

/** Thin straight members between points, as one piece. */
export class Rods {
  private p: number[] = [];
  private n: number[] = [];
  constructor(private sides = 4) {}
  add(a: V3, b: V3, r: number): this {
    const [A, B] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const d = B.clone().sub(A).normalize();
    const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const v = new THREE.Vector3().crossVectors(d, u);
    const at = (i: number): THREE.Vector3 => { const t = ((i + 0.5) / this.sides) * Math.PI * 2; return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)); };
    for (let i = 0; i < this.sides; i++) {
      const [e, f] = [at(i), at(i + 1)];
      for (const [end, q] of [[A, e], [A, f], [B, f], [A, e], [B, f], [B, e]] as [THREE.Vector3, THREE.Vector3][]) {
        this.p.push(end.x + q.x * r, end.y + q.y * r, end.z + q.z * r);
        this.n.push(q.x, q.y, q.z);
      }
    }
    return this;
  }
  into(k: Kit, color: string): void {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    k.add(g, color);
  }
}

/** Gives each corner of a part its own colour. */
export function recolor(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.Color): void {
  const [p, c] = [g.attributes.position, g.attributes.color];
  for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i)); c.setXYZ(i, q.r, q.g, q.b); }
}

/** A curved sheet from a function of 0..1, 0..1. */
export function sheet(nu: number, nv: number, at: (u: number, v: number) => V3, flip = false): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i) + 0.5, 0.5 - p.getY(i)));
  if (flip) { const ix = g.index as THREE.BufferAttribute; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } }
  g.computeVertexNormals();
  return g;
}

export interface Line { text: string; y: number; size: number; color?: string; x?: number; align?: CanvasTextAlign; font?: string; weight?: number }
/** Painted or cut-out lettering, w by h metres. Without a back the letters stand free; with glow they shine at night. */
export function letters(w: number, h: number, lines: Line[], o: { back?: string; glow?: boolean; px?: number; edge?: string; draw?: (g: CanvasRenderingContext2D, W: number, H: number) => void; thick?: number } = {}): THREE.Mesh {
  const W = o.px ?? 512;
  const H = Math.max(16, Math.round((W * h) / w));
  const [c, g] = canvas(W, H);
  if (o.back) { g.fillStyle = o.back; g.fillRect(0, 0, W, H); }
  if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = H * 0.04; g.strokeRect(H * 0.04, H * 0.04, W - H * 0.08, H - H * 0.08); }
  o.draw?.(g, W, H);
  g.textBaseline = 'middle';
  for (const l of lines) {
    g.fillStyle = l.color ?? '#ffffff';
    g.textAlign = l.align ?? 'center';
    g.font = `${l.weight ?? 700} ${Math.round(l.size * H)}px ${l.font ?? FONT}`;
    g.fillText(l.text, (l.x ?? 0.5) * W, l.y * H, W * 0.97);
  }
  const map = texture(c, false);
  const m = o.glow ? new THREE.MeshBasicMaterial({ map, vertexColors: true, clippingPlanes: CLIP }) : new THREE.MeshLambertMaterial({ map, vertexColors: true, clippingPlanes: CLIP });
  if (!o.back) m.alphaTest = 0.4;
  if (o.glow) m.toneMapped = false;
  m.userData.own = true;
  const k = new Kit();
  const layers = o.back ? 1 : 4;
  for (let i = 0; i < layers; i++) k.add(new THREE.PlaneGeometry(w, h), i === layers - 1 ? '#ffffff' : '#8d8d8d', 0, 0, ((i - layers + 1) * (o.thick ?? 0.09)) / Math.max(1, layers - 1));
  const mesh = new THREE.Mesh(k.geometry(), m);
  mesh.receiveShadow = !o.glow;
  return mesh;
}

type Ground = 'pavers' | 'grass' | 'concrete' | 'asphalt';
const floors = new Map<Ground, THREE.MeshLambertMaterial>();
/** Shared textured materials for paths, lawns and forecourts. */
export function floor(kind: Ground): THREE.MeshLambertMaterial {
  const had = floors.get(kind);
  if (had) return had;
  const [c, g] = canvas(256, 256);
  const r = rng(kind.length * 311);
  g.fillStyle = { pavers: '#c9b894', grass: '#8d9156', concrete: '#e4e0d6', asphalt: '#7d7a75' }[kind];
  g.fillRect(0, 0, 256, 256);
  if (kind === 'pavers') for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = `hsl(${34 + r() * 8} ${22 + r() * 16}% ${56 + r() * 16}%)`; const o = (j % 2) * 8; g.fillRect(i * 16 + o + 1, j * 16 + 1, 14, 14); if (o && i === 15) g.fillRect(1 - 8, j * 16 + 1, 14, 14); }
  else for (let i = 0; i < (kind === 'grass' ? 5200 : 1500); i++) { g.fillStyle = kind === 'grass' ? `hsla(${52 + r() * 48} ${24 + r() * 26}% ${28 + r() * 32}% / .5)` : `rgba(${r() < 0.5 ? '255,255,255' : '70,64,54'},${r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, kind === 'grass' ? 2 + r() * 6 : 1 + r() * 9); }
  if (kind === 'concrete') { g.strokeStyle = 'rgba(90,84,74,.4)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); }
  const m = new THREE.MeshLambertMaterial({ map: texture(c), vertexColors: true, clippingPlanes: CLIP, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  floors.set(kind, m);
  return m;
}

/** Lays an outline (world metres) on the ground, cut along the terrain's own triangles so it neither floats nor sinks. */
export function drape(w: World, ring: P2[], lift: number, kind: Ground, tile: number, tint = '#ffffff'): THREE.Mesh {
  const { x0, z0, step } = w.raw.grid;
  const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  const [pos, uv]: [number[], number[]] = [[], []];
  const cut = (poly: P2[], a: P2, b: P2): P2[] => {
    const side = (p: P2): number => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    return poly.flatMap((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const [s, t] = [side(p), side(q)];
      const keep: P2[] = s >= 0 ? [p] : [];
      if (s >= 0 !== t >= 0) keep.push([p[0] + ((q[0] - p[0]) * s) / (s - t), p[1] + ((q[1] - p[1]) * s) / (s - t)]);
      return keep;
    });
  };
  for (let i = Math.floor((Math.min(...xs) - x0) / step); i <= Math.floor((Math.max(...xs) - x0) / step); i++)
    for (let j = Math.floor((Math.min(...zs) - z0) / step); j <= Math.floor((Math.max(...zs) - z0) / step); j++) {
      const [x, z] = [x0 + i * step, z0 + j * step];
      const c: P2[] = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]];
      for (const t of [[c[0], c[1], c[3]], [c[1], c[2], c[3]]]) {
        const part = cut(cut(cut(ring, t[0], t[1]), t[1], t[2]), t[2], t[0]);
        if (part.length < 3) continue;
        for (const f of THREE.ShapeUtils.triangulateShape(part.map((p) => new THREE.Vector2(...p)), [])) {
          const [p, q, s] = f.map((n) => part[n]);
          const area = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]);
          if (Math.abs(area) < 1e-6) continue;
          for (const v of area > 0 ? [p, s, q] : [p, q, s]) { pos.push(v[0], w.ground(...v) + lift, v[1]); uv.push(v[0] / tile, v[1] / tile); }
        }
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const k = new Kit().add(g, tint);
  const m = k.mesh(floor(kind));
  m.castShadow = false;
  return m;
}

/** A closed double door for an opening of the plan, shown while the room is not open. */
export function leafs(t: Town, f: Frame, p: Plan, o: { color?: string; glass?: string; frame?: string } = {}): void {
  const { color = '#6b4a30', glass, frame = '#d9d6cd' } = o;
  const k = new Kit();
  const w = p.doorW / 2;
  for (const s of [-1, 1]) {
    const x = p.door + (s * w) / 2;
    k.box(w - 0.02, p.doorH, 0.06, glass ? frame : color, x, p.doorH / 2, 0.1);
    if (glass) k.box(w - 0.2, p.doorH - 0.22, 0.08, glass, x, p.doorH / 2, 0.1);
    else for (const [y, h] of [[0.27, 0.38], [0.73, 0.38]]) k.box(w * 0.66, p.doorH * h, 0.09, shade(color, 1.25), x, p.doorH * y, 0.1);
    k.box(0.03, 0.5, 0.07, '#c9ccd0', p.door + s * 0.09, p.doorH * 0.47, 0.17);
  }
  const m = k.mesh();
  f.group.add(m);
  t.door(p.b.index, m);
}

/** The frame around a door opening. */
export function doorframe(k: Kit, p: Plan, color: string, wide = 0.14): void {
  for (const s of [-1, 1]) k.box(wide, p.doorH, 0.32, color, p.door + s * (p.doorW / 2 + wide / 2), p.doorH / 2, 0.12);
  k.box(p.doorW + wide * 2, wide, 0.32, color, p.door, p.doorH + wide / 2, 0.12).box(p.doorW, 0.03, 0.3, '#8d877a', p.door, -0.005, 0.1);
}

export const plain = (k: Kit): THREE.Mesh => k.mesh(paint);

/** A smooth curve through points given from left to right. */
export function spline(p: P2[]): (x: number) => number {
  const slope = p.map((_, i) => { const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]; return (b[1] - a[1]) / (b[0] - a[0]); });
  return (x) => {
    let i = 0;
    while (i < p.length - 2 && x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0];
    const t = Math.min(1, Math.max(0, (x - p[i][0]) / h));
    const [a, b] = [t * t, t * t * t];
    return (2 * b - 3 * a + 1) * p[i][1] + (b - 2 * a + t) * h * slope[i] + (3 * a - 2 * b) * p[i + 1][1] + (b - a) * h * slope[i + 1];
  };
}

let halo: THREE.MeshBasicMaterial | null = null;
/** Pools of lamp light on the ground, seen only after dark: x, z, radius and colour in world metres. */
export function pools(w: World, t: Town, spots: [number, number, number, string][]): THREE.Mesh {
  if (!halo) {
    const [c, g] = canvas(128, 128);
    const fade = g.createRadialGradient(64, 64, 2, 64, 64, 63);
    ([[0, 0.75], [0.25, 0.42], [0.6, 0.13], [1, 0]] as P2[]).forEach(([at, v]) => fade.addColorStop(at, `rgba(255,255,255,${v})`));
    g.fillStyle = '#000';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    halo = new THREE.MeshBasicMaterial({ map: texture(c, false), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: CLIP, fog: false });
  }
  const k = new Kit();
  for (const [x, z, r, color] of spots) k.add(sheet(4, 4, (u, v) => { const [px, pz] = [x + (u - 0.5) * 2 * r, z + (v - 0.5) * 2 * r]; return [px, w.ground(px, pz) + 0.17, pz]; }), color);
  const m = new THREE.Mesh(k.geometry(), halo);
  m.visible = false;
  t.night.push(m);
  return m;
}

/** Vehicles that only stand there, merged into one mesh and solid: kind, seed, x, z, heading in world terms. */
export function parked(w: World, list: [VehicleKind, number, number, number, number][]): THREE.Mesh {
  const parts = list.map(([kind, seed, x, z, h]) => {
    const m = makeVehicle(kind, seed);
    m.position.set(x, w.ground(x, z) + 0.05, z);
    m.rotation.y = -h;
    m.updateMatrix();
    return m.geometry.applyMatrix4(m.matrix);
  });
  w.block(list.map(([kind, , x, z, h]) => { const { L, W } = SPECS[kind]; const [dx, dz, e] = [Math.sin(h), -Math.cos(h), Math.max(0, L - W)]; return { x0: x - dx * e, z0: z - dz * e, x1: x + dx * e, z1: z + dz * e, r: W }; }));
  const m = new THREE.Mesh(mergeGeometries(parts), paint);
  parts.forEach((g) => g.dispose());
  m.castShadow = m.receiveShadow = true;
  return m;
}
