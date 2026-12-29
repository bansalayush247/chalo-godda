import * as THREE from 'three';
import { canvas, FONT, texture } from '../../city';
import { CLIP, paint, type Act, type Human, type Look } from '../../models';
import type { Shop, Side } from '../parts';
import { Stock } from '../stock';

export type Plan = (q: Shop) => void;
export const HALF = Math.PI / 2;
export const BRASS = '#c9973e';
export const DARK = '#23262a';
export const other = (e: Side): Side => (e > 0 ? -1 : 1);
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

interface Cut { p: Float32Array; n: Float32Array; i: Uint16Array }
/** A unit box of which only some sides are left: 0 right, 1 left, 2 top, 3 underside, 4 front, 5 back. */
function cut(sides: number[]): Cut {
  const { position, normal } = new THREE.BoxGeometry(1, 1, 1).attributes;
  const take = (a: ArrayLike<number>): Float32Array => new Float32Array(sides.flatMap((k) => Array.from({ length: 12 }, (_, i) => a[k * 12 + i])));
  return { p: take(position.array), n: take(normal.array), i: new Uint16Array(sides.flatMap((_, k) => [0, 2, 1, 2, 3, 1].map((v) => v + k * 4))) };
}
const [FRONT, SHELL, DISCS] = [cut([4]), cut([0, 1, 2, 4]), new Map<number, Cut>()];
/** Like the pen's box, but only its front: for paper and labels lying on something. 2 triangles in place of 12. */
export const face = (s: Stock, w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0): Stock => s['put'](FRONT, w, h, d, color, x, y, z, ry, rx, rz, 1);
/** Like the pen's box without back and underside: for small goods standing on a shelf. 8 triangles in place of 12. */
export const shell = (s: Stock, w: number, h: number, d: number, color: string, x: number, y: number, z: number): Stock => s['put'](SHELL, w, h, d, color, x, y, z, 0, 0, 0, 1);
/** The front of a rod that lies towards the pen's front; tall makes it an oval. */
export function disc(s: Stock, r: number, h: number, color: string, x: number, y: number, z: number, seg: number, tall = 1): Stock {
  let q = DISCS.get(seg);
  if (!q) {
    const ring = Array.from({ length: seg }, (_, k) => (k / seg) * Math.PI * 2);
    q = { p: new Float32Array(ring.flatMap((a) => [Math.sin(a), -Math.cos(a), 0.5])), n: new Float32Array(ring.flatMap(() => [0, 0, 1])), i: new Uint16Array(ring.slice(2).flatMap((_, k) => [0, k + 1, k + 2])) };
    DISCS.set(seg, q);
  }
  return s['put'](q, r, r * tall, h, color, x, y, z, 0, 0, 0, 1);
}

/** The part of a side wall that furniture may take without standing in the door: from z0 back to end. Nearer than 0.55 m the camera would cut it open. */
export function flank(q: Shop, deep: number, end: number): { z0: number; mid: number; L: number } {
  const z0 = q.w / 2 - deep > 1.12 ? -0.58 : -1.26;
  return { z0, mid: (z0 + end) / 2, L: z0 - end };
}
/** Marks furniture along a side wall as solid. */
export const solidAt = (q: Shop, e: Side, deep: number, z0: number, z1: number): void => q.f.solid((e * q.w) / 2, z0, e * (q.w / 2 - deep), z1);
/** A part that moves: its own mesh, placed in the room. */
export function part(q: Shop, s: Stock, x: number, y: number, z: number, material: THREE.Material = paint): THREE.Mesh {
  const m = q.f.add(s.mesh(material));
  m.position.set(x, y, z);
  return m;
}
/** Someone on a bench at a side wall, looking into the room. */
export const sitter = (q: Shop, e: Side, z: number, look: Partial<Look>, act?: Act): Human => q.f.person({ x: e * (q.w / 2 - 0.24), z, turn: e * HALF, pose: 'sit', seatY: 0.45, look, act });
/** An enamel shade with a warm bulb on a cord. */
export function pendant(q: Shop, x: number, y: number, z: number, color: string, power = 7): void {
  q.s.at(0, 0).rod(0.006, q.h - y, DARK, x, (q.h + y) / 2, z, 4).rod(0.18, 0.11, color, x, y + 0.02, z, 12, 0.2);
  q.f.glow.ball(0.05, '#ffe9b0', x, y - 0.05, z);
  q.f.lamp(x, y - 0.14, z, power);
}
/** Keeps someone busy at their work, also after a sale. */
export function work(q: Shop, k: Human, act: Act): void {
  let was = false;
  k.act(act, Infinity);
  q.f.tick(() => { const { busy } = q.f.play; if (was && !busy) k.act(act, Infinity); was = busy; });
}
/** A pile of taped cartons under the pen, its back against the wall. */
export function crates(q: Shop, s: Stock, x: number, n: number, size = 0.4, D = 0.36): void {
  for (let k = 0, y = 0; k < n; k++) {
    const [H, W, j] = [0.26 + q.r() * 0.1, size * (0.86 + q.r() * 0.12), (q.r() - 0.5) * 0.12];
    s.box(W, H, D * 0.92, ['#c39a63', '#b98d56', '#d0aa74'][Math.floor(q.r() * 3)], x, y + H / 2, D / 2, j);
    face(s, W * 0.16, H, D * 0.93, '#dcc79c', x, y + H / 2, D / 2, j);
    face(s, W * 0.34, H * 0.34, D * 0.935, '#f1ece0', x - W * 0.26 * Math.cos(j), y + H * 0.55, D / 2 + W * 0.26 * Math.sin(j), j);
    y += H;
    if (k === n - 1) s.box(W * 0.16, 0.004, D * 0.92, '#dcc79c', x, y, D / 2, j);
  }
}
/** A ladder leaning on the wall under the pen; gives how far out it stands at a height. */
export function ladder(s: Stock, x: number, H: number, out: number, gap = 0.1, color = '#a07c50'): (h: number) => number {
  const [L, a] = [Math.hypot(out, H), Math.atan2(out, H)];
  for (const e of [-0.2, 0.2]) s.box(0.045, L, 0.05, color, x + e, H / 2, gap + out / 2, 0, -a);
  const n = Math.floor(H / 0.3);
  for (let i = 1; i <= n; i++) { const y = (i / (n + 0.5)) * H; s.box(0.4, 0.035, 0.045, '#8f6a42', x, y, gap + out * (1 - y / H), 0, -a); }
  return (h) => gap + out * (1 - h / H);
}

const made = new Map<string, THREE.MeshLambertMaterial>();
/** A board with writing, painted once and shared by every room that hangs it. Rows are Hindi on the left, English or a price on the right. */
export function board(q: Shop, key: string, [bg, ink, mark]: [string, string, string], title: [string, string], rows: [string, string][], W: number, at: [number, number, number], turn = 0): number {
  const tall = 92 + rows.length * 46;
  let mat = made.get(key);
  if (!mat) {
    const [c, g] = canvas(512, tall);
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, tall);
    g.strokeStyle = mark;
    g.lineWidth = 6;
    g.strokeRect(5, 5, 502, tall - 10);
    g.textBaseline = 'middle';
    const line = (t: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign, wide: number): void => { g.font = `700 ${size}px ${FONT}`; g.textAlign = align; g.fillStyle = color; g.fillText(t, x, y, wide); };
    line(title[0], 256, 38, 42, ink, 'center', 470);
    line(title[1], 256, 74, 23, mark, 'center', 470);
    rows.forEach(([a, b], i) => { line(a, 24, 116 + i * 46, 30, ink, 'left', 270); line(b, 488, 116 + i * 46, 25, mark, 'right', 210); });
    const map = texture(c, false);
    mat = new THREE.MeshLambertMaterial({ map, clippingPlanes: CLIP, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.14 });
    made.set(key, mat);
  }
  const H = (W * tall) / 512;
  q.f.add(new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateY(turn), mat)).position.set(...at);
  return H;
}
