import * as THREE from 'three';
import { Kit, type V3 } from '../models';
import type { P2 } from './frame';

/** Walls through copies of one outline: profile gives [scale, height] from bottom to top. */
export function loft(section: P2[], profile: P2[], smooth = true): THREE.BufferGeometry {
  const n = section.length;
  const p: number[] = [];
  const ix: number[] = [];
  for (const [s, y] of profile) for (const [x, z] of section) p.push(x * s, y, z * s);
  for (let k = 0; k + 1 < profile.length; k++) for (let i = 0; i < n; i++) { const [a, b] = [k * n + i, k * n + ((i + 1) % n)]; ix.push(a, b, b + n, a, b + n, a + n); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  if (!smooth) g = g.toNonIndexed();
  g.computeVertexNormals();
  return g;
}
/** A round outline with n bulging ribs, like a melon. */
export const melon = (n: number, deep = 0.09, per = 4): P2[] => Array.from({ length: n * per }, (_, i): P2 => { const a = (i / (n * per)) * Math.PI * 2; const r = 1 - deep + deep * Math.abs(Math.sin((a * n) / 2)); return [Math.sin(a) * r, Math.cos(a) * r]; });
/** The stepped square plan of a north Indian temple tower. */
export const ratha = (): P2[] => {
  const q: P2[] = [[-0.3, 1], [0.3, 1], [0.3, 0.9], [0.62, 0.9], [0.62, 0.78], [0.78, 0.78], [0.78, 0.62], [0.9, 0.62], [0.9, 0.3], [1, 0.3]];
  return [0, 1, 2, 3].flatMap((k) => q.slice(1).map(([x, z]): P2 => { const [s, c] = [Math.sin((k * Math.PI) / 2), Math.cos((k * Math.PI) / 2)]; return [x * c + z * s, -x * s + z * c]; }));
};

/** Outline of a wall W by H with an arched way through it: half width a, straight up to s. cusps cuts the arch into petals. */
export function arch(W: number, H: number, a: number, s: number, rise = a, cusps = 0): P2[] {
  const pts: P2[] = [[-W / 2, 0], [-W / 2, H], [W / 2, H], [W / 2, 0], [a, 0]];
  const n = cusps ? cusps * 4 : 14;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI;
    const q = cusps ? 0.86 + 0.14 * Math.abs(Math.sin(t * cusps)) : 1;
    pts.push([Math.cos(t) * a * (i && i < n ? q : 1), s + Math.sin(t) * rise * q]);
  }
  pts.push([-a, 0]);
  return pts;
}
/** Outline of a wall with a pointed arch in it: half width a, straight up to s, tip at s + rise. */
export function pointed(W: number, H: number, a: number, s: number, rise: number): P2[] {
  const side: P2[] = Array.from({ length: 9 }, (_, i): P2 => { const t = i / 8; return [a * Math.cos((t * Math.PI) / 2) ** 0.8, s + rise * (0.82 * Math.sin((t * Math.PI) / 2) + 0.18 * t * t)]; });
  return [[-W / 2, 0], [-W / 2, H], [W / 2, H], [W / 2, 0], [a, 0], ...side, ...side.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y]), [-a, 0]];
}
/** Only the curved strip of an arch, t thick. */
export function hoop(a: number, s: number, t: number, rise = a, n = 16): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i <= n; i++) { const q = (i / n) * Math.PI; pts.push([Math.cos(q) * (a + t), s + Math.sin(q) * (rise + t)]); }
  for (let i = n; i >= 0; i--) { const q = (i / n) * Math.PI; pts.push([Math.cos(q) * a, s + Math.sin(q) * rise]); }
  return pts;
}

/** Stacked pots and a point, the finial of a dome or tower. */
export function kalash(color: string, s = 1, around = 0): Kit {
  const k = new Kit().lathe([[0.3, 0], [0.34, 0.06], [0.2, 0.12], [0.26, 0.26], [0.3, 0.36], [0.16, 0.5], [0.09, 0.56], [0.17, 0.68], [0.08, 0.8], [0.04, 0.95], [0.001, 1.35]], color, 0, 0, 0, 10);
  for (let i = 0; i < around; i++) { const a = (i / around) * Math.PI * 2 + 0.4; k.lathe([[0.09, 0], [0.11, 0.1], [0.05, 0.2], [0.08, 0.32], [0.001, 0.75]], color, Math.sin(a) * 0.36, 0.1, Math.cos(a) * 0.36, 6); }
  const out = new Kit();
  return out.stamp(k, 0, 0, 0, 0, s);
}
/** A small pillared pavilion with petalled arches and a ribbed dome. */
export function kiosk(w: number, h: number, c: { wall: string; trim: string; dome: string; tip: string; back?: string }, ribs = 14, cusps = 5): Kit {
  const k = new Kit();
  for (let i = 0; i < 4; i++) {
    const turn: V3 = [0, (i * Math.PI) / 2, 0];
    k.prism(arch(w, h, w * 0.29, h * 0.46, w * 0.36, cusps), 0.12, c.wall, 0, 0, w / 2 - 0.06, turn);
    k.box(w * 0.12, h * 0.06, 0.18, c.trim, w * 0.44, h * 0.44, w / 2 - 0.06, turn).box(w * 0.12, h * 0.06, 0.18, c.trim, -w * 0.44, h * 0.44, w / 2 - 0.06, turn);
    if (c.back) k.box(w * 0.7, h * 0.8, 0.04, c.back, 0, h * 0.42, w * 0.2, turn);
  }
  k.box(w * 1.24, 0.09, w * 1.24, c.wall, 0, h + 0.05, 0).box(w * 1.26, 0.06, w * 1.26, c.trim, 0, h + 0.12, 0).cyl(w * 0.55, w * 0.56, 0.16, c.wall, 0, h + 0.22, 0, 20);
  const r = w * 0.56;
  k.add(loft(melon(ribs), ([[0.94, 0], [1.02, 0.22], [1.03, 0.42], [0.96, 0.66], [0.8, 0.9], [0.55, 1.1], [0.32, 1.22], [0.24, 1.27]] as P2[]).map(([s, y]): P2 => [s * r, y * r])), c.dome, 0, h + 0.28, 0);
  return k.cyl(r * 0.3, r * 0.34, r * 0.14, c.tip, 0, h + 0.28 + r * 1.3, 0, 12).stamp(kalash(c.tip, r * 0.62, 5), 0, h + 0.28 + r * 1.36, 0);
}
/** A curving north Indian temple tower on a stepped plan, W half its width and H high. */
export function tower(W: number, H: number, body: string, stripe: string, gold: string, belts = 9): Kit {
  const k = new Kit();
  const shape = ratha();
  const s = (t: number): number => 1 - 0.66 * Math.pow(t, 1.9);
  for (let i = 0; i < belts; i++) {
    const [a, b] = [i / belts, (i + 1) / belts];
    k.add(loft(shape, [[W * s(a), H * a], [W * s(b) * 1.005, H * b]], false), body);
    k.add(loft(shape, [[W * s(b) * 0.98, H * b - 0.16], [W * s(b) * 1.05, H * b - 0.12], [W * s(b) * 1.05, H * b - 0.02], [W * s(b) * 0.96, H * b + 0.03]], false), i % 2 ? stripe : body);
  }
  const top = W * s(1);
  k.cyl(top * 0.7, top * 0.86, 0.34, body, 0, H + 0.15, 0, 16);
  k.add(loft(melon(18, 0.12), ([[0.7, 0], [1, 0.12], [1.06, 0.26], [1, 0.4], [0.62, 0.52], [0.05, 0.56]] as P2[]).map(([q, y]): P2 => [q * top * 1.12, y * top * 1.5])), stripe, 0, H + 0.3, 0);
  return k.stamp(kalash(gold, top * 1.15), 0, H + 0.3 + top * 0.84, 0);
}

export interface Pane { w: number; h: number; frame: string; shut?: string; bars?: string; hood?: string; arch?: boolean; dark?: string }
/** A window on a wall whose surface is z = 0: bars, shutters folded back or closed, a small hood above. */
export function pane(o: Pane): Kit {
  const k = new Kit();
  const { w, h, frame } = o;
  if (o.arch) k.prism(hoop(w / 2, h / 2, 0.1, w / 2, 10), 0.12, frame, 0, 0, 0.05).prism([[-w / 2, h / 2], ...hoop(w / 2, h / 2, 0, w / 2, 10).slice(0, 11), [w / 2, h / 2]], 0.02, o.dark ?? '#27323a', 0, 0, 0.012);
  k.box(w, h, 0.02, o.dark ?? '#27323a', 0, 0, 0.012);
  for (const s of [-1, 1]) k.box(0.09, h + 0.18, 0.12, frame, s * (w / 2 + 0.045), 0, 0.05);
  k.box(w + 0.18, 0.09, 0.14, frame, 0, -h / 2 - 0.045, 0.06);
  if (!o.arch) k.box(w + 0.18, 0.09, 0.12, frame, 0, h / 2 + 0.045, 0.05);
  if (o.bars) for (let i = 1; i < Math.round(w / 0.14); i++) k.box(0.02, h, 0.02, o.bars, -w / 2 + (w * i) / Math.round(w / 0.14), 0, 0.05);
  if (o.shut) for (const s of [-1, 1]) { k.box(w * 0.48, h, 0.04, o.shut, s * (w * 0.76), 0, 0.09); for (let i = 0; i < 5; i++) k.box(w * 0.4, 0.03, 0.02, frame, s * (w * 0.76), -h * 0.4 + (i * h) / 5, 0.115); }
  if (o.hood) k.box(w + 0.5, 0.07, 0.5, o.hood, 0, h / 2 + (o.arch ? w / 2 + 0.2 : 0.2), 0.25);
  return k;
}
/** The tricolour on a pole, base at the origin. */
export function flagpole(h: number): Kit {
  const k = new Kit().box(1.1, 0.3, 1.1, '#e8e2d2', 0, 0.15, 0).box(0.75, 0.3, 0.75, '#d8cfbb', 0, 0.45, 0).cyl(0.03, 0.05, h, '#e9ebec', 0, h / 2 + 0.5, 0, 8).ball(0.07, '#c9a24a', 0, h + 0.55, 0);
  for (const [i, c] of ['#138808', '#ffffff', '#ff9933'].entries()) for (let q = 0; q < 6; q++) k.box(0.26, 0.31, 0.015, c, 0.16 + q * 0.25, h - 0.42 + i * 0.31, Math.sin(q * 1.1) * 0.07, [0, 0, 0]);
  k.ring(0.11, 0.014, '#000080', 0.78, h - 0.11, 0.05).ring(0.11, 0.014, '#000080', 0.78, h - 0.11, -0.03);
  for (let i = 0; i < 6; i++) for (const z of [0.05, -0.03]) k.box(0.2, 0.008, 0.01, '#000080', 0, 0, 0, [0, 0, (i * Math.PI) / 6], [0.78, h - 0.11, z]);
  return k;
}
/** A bell hanging from its top. */
export const bell = (r: number, color = '#b8892f'): Kit => new Kit().lathe([[r, 0], [r * 1.02, r * 0.12], [r * 0.78, r * 0.5], [r * 0.66, r * 1.1], [r * 0.4, r * 1.45], [0.001, r * 1.55]], color, 0, -r * 1.7, 0, 12).ball(r * 0.22, '#6b4a1c', 0, -r * 1.72, 0).ring(r * 0.2, r * 0.06, color, 0, -r * 0.08, 0);
/** A trident with a drum tied to it, h high. */
export function trident(h: number, color = '#c9a24a'): Kit {
  const k = new Kit().cyl(0.035, 0.045, h * 0.8, color, 0, h * 0.4, 0, 8).ring(0.26, 0.032, color, 0, h * 0.82, 0, [0, 0, Math.PI], Math.PI);
  for (const x of [-0.26, 0, 0.26]) k.cyl(0.001, 0.05, x ? 0.42 : 0.7, color, x, h * 0.82 + (x ? 0.2 : 0.2), 0, 6);
  return k.cyl(0.1, 0.03, 0.12, '#8f2f22', 0, h * 0.62, 0.07, 10).cyl(0.03, 0.1, 0.12, '#8f2f22', 0, h * 0.62 - 0.12, 0.07, 10);
}
/** A long pennant on a bamboo pole that leans a little towards turn. */
export function pennant(h: number, lean: number, turn: number, color = '#d9301f'): Kit {
  const L = 1.5 + (h % 1) * 0.6;
  return new Kit().cyl(0.025, 0.045, h, '#b08a52', 0, h / 2, 0, 6, [lean, turn, 0]).prism([[0, 0], [0, 0.78], [L * 0.5, 0.5], [L, 0.1], [L * 0.45, 0.14]], 0.015, color, 0.02, h - 0.85, 0, [lean, turn, 0]);
}
/** A strip of paving that follows the ground, w wide through points of the world. */
export function path(ground: (x: number, z: number) => number, pts: P2[], w: number, lift: number): THREE.BufferGeometry {
  const line: P2[] = [];
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)); for (let k = 0; k < n; k++) line.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  line.push(pts[pts.length - 1]);
  const p: number[] = [];
  const ix: number[] = [];
  line.forEach(([x, z], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    for (let s = 0; s < 4; s++) { const o = (s / 3 - 0.5) * w; const [px, pz] = [x + nx * o, z + nz * o]; p.push(px, ground(px, pz) + lift, pz); }
    if (i) for (let s = 0; s < 3; s++) { const q = i * 4 + s; ix.push(q - 4, q - 3, q, q - 3, q + 1, q); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  if (n.getY(0) < 0) { g.setIndex(ix.flatMap((_, i) => (i % 3 ? [] : [ix[i], ix[i + 2], ix[i + 1]]))); g.computeVertexNormals(); }
  return g;
}
