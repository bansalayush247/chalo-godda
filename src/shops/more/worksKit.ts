import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, FONT, texture } from '../../city';
import { CLIP, glow } from '../../models';
import type { Shop, Side } from '../parts';
import { STEEL, Stock } from '../stock';

export type Plan = (q: Shop) => void;
export type V3 = [number, number, number];
export const HALF = Math.PI / 2;
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const RINGS = new Map<string, { p: ArrayLike<number>; n: ArrayLike<number>; u: ArrayLike<number>; i: ArrayLike<number> }>();
/** A round pipe in the pen's x-y plane, or flat on the floor: inner tubes, rims, coils of hose. */
export function hoop(s: Stock, R: number, r: number, color: string, x: number, y: number, z: number, o: { flat?: boolean; ry?: number; n?: number; seg?: number } = {}): void {
  const thick = Math.max(0.02, Math.round((r / R) * 50) / 50);
  const [seg, n] = [thick > 0.09 ? 9 : 5, R < 0.12 ? 16 : 28];
  const key = `${thick}/${n}`;
  let q = RINGS.get(key);
  if (!q) {
    const { attributes: a, index } = new THREE.TorusGeometry(1, thick, seg, n);
    RINGS.set(key, (q = { p: a.position.array, n: a.normal.array, u: a.uv.array, i: (index as THREE.BufferAttribute).array }));
  }
  s['put'](q, R, R, R, color, x, y, z, o.ry ?? 0, o.flat ? HALF : 0, 0, 1);
}
/** A wheel with rim, spokes and hub, standing in the pen's x-y plane. */
export function wheel(s: Stock, R: number, x: number, y: number, z: number, o: { r?: number; ry?: number; tyre?: string; rim?: string; spokes?: number } = {}): void {
  const { r = 0.02, ry = 0, tyre = '#1d1d1f', rim = '#c9ced1', spokes = 4 } = o;
  s.afar(() => {
    hoop(s, R - r, r, tyre, x, y, z, { ry });
    for (let i = 0; i < spokes; i++) s.box((R - r) * 1.9, 0.007, 0.007, rim, x, y, z, ry, 0, (i * Math.PI) / spokes + 0.2);
  });
  if (r > 0.03) s.model('tyre-car', x, y - R, z, ry, '', R / 0.3);
  else s.model('wheel-cycle', x, y, z, ry, '', R / 0.33);
}
/** A straight pipe between two points. */
export function link(s: Stock, a: V3, b: V3, r: number, color: string, seg = 5): void {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(dx, dy, dz) || 0.001;
  s.rod(r, L, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, seg, 1, Math.acos(dy / L), 0, Math.atan2(dx, dz));
}
/** A rope or hose that sags between two points. */
export function sag(s: Stock, a: V3, b: V3, drop: number, r: number, color: string, n = 6): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * drop, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) link(s, at(i / n), at((i + 1) / n), r, color);
}
/** Marks a floor rectangle as taken, whichever corner comes first. */
export const block = (q: Shop, x0: number, z0: number, x1: number, z1: number): void => q.f.solid(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1));
export const blockAt = (q: Shop, x: number, z: number, w: number, d: number): void => q.f.solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
/** Flat spots on the floor that overlap to one puddle: x, z, radius. */
export const puddle = (s: Stock, color: string, spots: V3[]): void => spots.forEach(([x, z, R], i) => { s.rod(R, 0.004, color, x, 0.004 + i * 0.0015, z, 14); });
/** A part that turns by itself; draw it around the origin. */
export function spin(q: Shop, part: Stock, [x, y, z]: V3, axis: 'x' | 'y' | 'z', speed: number): THREE.Mesh {
  const m = q.f.add(part.mesh());
  m.position.set(x, y, z);
  q.f.tick((dt) => { m.rotation[axis] += dt * speed; });
  return m;
}
/** Adds parts that shine by themselves. */
export const shine = (q: Shop, g: Stock): THREE.Mesh => q.f.add(g.mesh(glow));
/** A bulb under a tin shade, for shops without a tube light. */
export function bulb(q: Shop, x: number, z: number, power = 9, shade = '#3f6a5a', drop = 0.5): void {
  const y = q.h - drop;
  q.s.at(0, 0).rod(0.006, drop, '#23262a', x, q.h - drop / 2, z, 4).rod(0.17, 0.11, shade, x, y + 0.06, z, 12, 0.25);
  q.f.glow.ball(0.05, '#fff0b8', x, y - 0.015, z);
  q.f.lamp(x, y - 0.12, z, power);
}

const FOAM = new THREE.MeshBasicMaterial({ color: '#e6f4f4', transparent: true, opacity: 0.75, clippingPlanes: CLIP });
/** Air bubbles that rise and burst on water. */
export function bubbles(q: Shop, x: number, y: number, z: number, R = 0.1): void {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 6, 4), FOAM, 12);
  const [at, size] = [new THREE.Matrix4(), new THREE.Vector3()];
  let t = q.r() * 3;
  const draw = (dt: number): void => {
    t += dt * 0.9;
    for (let i = 0; i < m.count; i++) {
      const p = (t + i * 0.37) % 1;
      const far = R * (0.2 + (i % 4) * 0.28);
      at.makeTranslation(x + Math.cos(i * 2.4) * far, y + p * 0.02, z + Math.sin(i * 2.4) * far).scale(size.setScalar(0.25 + p * 1.1));
      m.setMatrixAt(i, at);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  draw(0);
  m.frustumCulled = false;
  q.f.add(m);
  q.f.tick(draw);
}

export interface Board { w: number; h: number; x: number; y: number; z: number; turn?: number; bg: string; fg: string; edge?: string; px?: number; rows: [text: string, x: number, y: number, size: number, color?: string][] }
/** Boards with words; all of one room share a single small picture. Row places and sizes are shares of the board. */
export function boards(q: Shop, all: Board[], lit = false): void {
  const tall = all.map((b) => Math.round(((b.px ?? 512) * b.h) / b.w));
  const H = Math.max(8, tall.reduce((a, b) => a + b, 0));
  const [c, g] = canvas(512, H);
  const parts: THREE.BufferGeometry[] = [];
  let y0 = 0;
  [g.textAlign, g.textBaseline] = ['center', 'middle'];
  all.forEach((b, i) => {
    const [W, h] = [b.px ?? 512, tall[i]];
    g.fillStyle = b.bg;
    g.fillRect(0, y0, W, h);
    if (b.edge) { [g.strokeStyle, g.lineWidth] = [b.edge, 5]; g.strokeRect(5, y0 + 5, W - 10, h - 10); }
    for (const [text, x, y, size, color] of b.rows) { g.fillStyle = color ?? b.fg; g.font = `700 ${Math.round(size * h)}px ${FONT}`; g.fillText(text, x * W, y0 + y * h, W - 26); }
    const p = new THREE.PlaneGeometry(b.w, b.h);
    const uv = p.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * W) / 512, 1 - (y0 + (1 - uv.getY(k)) * h) / H);
    parts.push(p.rotateY(b.turn ?? 0).translate(b.x, b.y, b.z));
    y0 += h;
  });
  const look = { map: texture(c, false), clippingPlanes: CLIP };
  const m = lit ? new THREE.MeshBasicMaterial(look) : new THREE.MeshLambertMaterial(look);
  m.userData.own = true;
  q.f.add(new THREE.Mesh(mergeGeometries(parts), m));
}

/** A cycle in the pen's x-y plane, front wheel towards +x. a turns it in that plane, so HALF hangs it by the front wheel. */
export function cycleAt(s: Stock, x: number, y: number, z: number, color: string, o: { k?: number; a?: number; flip?: Side } = {}): void {
  const { k = 1, a = 0, flip = 1 } = o;
  s.afar(() => {
    const [sn, cs] = [Math.sin(a), Math.cos(a)];
    const P = (u: number, v: number): [number, number] => [x + flip * (u * cs - v * sn) * k, y + (u * sn + v * cs) * k];
    const bar = (u: number, v: number, u1: number, v1: number, c = color): void => {
      const [[ax, ay], [bx, by]] = [P(u, v), P(u1, v1)];
      s.rod(0.018 * k, Math.hypot(bx - ax, by - ay), c, (ax + bx) / 2, (ay + by) / 2, z, 5, 1, 0, Math.atan2(ax - bx, by - ay));
    };
    const part = (u: number, v: number, w: number, h: number, d: number, c: string): void => { const [px, py] = P(u, v); s.box(w * k, h * k, d * k, c, px, py, z, 0, 0, a * flip); };
    for (const u of [-0.52, 0.52]) hoop(s, 0.31 * k, 0.02, '#1d1d1f', ...P(u, 0.33), z);
    bar(-0.52, 0.33, -0.2, 0.8); bar(-0.52, 0.33, -0.06, 0.3); bar(-0.06, 0.3, -0.22, 0.92); bar(-0.06, 0.3, 0.36, 0.78); bar(-0.18, 0.78, 0.36, 0.82); bar(0.52, 0.33, 0.33, 1, STEEL);
    part(-0.23, 0.95, 0.27, 0.07, 0.13, '#2a211c'); part(0.31, 1.02, 0.05, 0.035, 0.5, '#23262a'); part(-0.6, 0.73, 0.32, 0.025, 0.14, STEEL); part(0.42, 0.85, 0.06, 0.06, 0.06, '#f4e6a8');
    s.rod(0.09 * k, 0.02, '#5f666a', ...P(-0.06, 0.3), z + 0.03, 9, 1, HALF);
  });
  s.model('bicycle', x, y, z, flip * HALF, color, k * 0.98, -a);
}
