import * as THREE from 'three';
import { canvas, FONT, texture } from '../../city';
import { CLIP, type Human, type Look } from '../../models';
import type { Shop } from '../parts';
import { STEEL, Stock } from '../stock';

export type Plan = (q: Shop) => void;
export const HALF = Math.PI / 2;
export const BRASS = '#c9973e';
/** The nearest a thing may stand to the street: whatever is closer gets cut open by the camera. */
export const FRONT = -0.62;
/** Marks a piece of furniture as solid, by its middle and size. */
export const block = (q: Shop, x: number, z: number, w: number, d: number): void => q.f.solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2);

const BOARDS = new Map<string, THREE.MeshLambertMaterial>();
/** A painted board, Hindi left and English right; the lettering is drawn once and shared by every room. */
export function board(q: Shop, id: string, lines: [string, string][], bg: string, ink: string, W: number, x: number, y: number, z: number, turn = 0): void {
  let m = BOARDS.get(id);
  if (!m) {
    const [c, g] = canvas(512, 256);
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = 4;
    g.strokeRect(9, 9, 494, 238);
    g.textBaseline = 'middle';
    const step = 220 / lines.length;
    lines.forEach(([hi, en], i) => {
      const at = 18 + (i + 0.5) * step;
      g.textAlign = 'left';
      g.font = `700 ${Math.min(46, step * 0.62)}px ${FONT}`;
      g.fillText(hi, 26, at, 250);
      g.textAlign = 'right';
      g.font = `600 ${Math.min(30, step * 0.48)}px ${FONT}`;
      g.fillText(en, 486, at, 186);
    });
    BOARDS.set(id, (m = new THREE.MeshLambertMaterial({ map: texture(c, false), clippingPlanes: CLIP })));
  }
  const o = q.f.add(new THREE.Mesh(new THREE.PlaneGeometry(W, W / 2).rotateY(turn), m));
  o.position.set(x, y, z);
}

/** A seat that slides aside by far, along z, for as long as its user is on his feet. */
export function perch(q: Shop, who: Human, x: number, z: number, far: number, draw: (s: Stock) => void): void {
  const s = new Stock();
  draw(s);
  const o = q.f.add(s.mesh());
  let k = who === q.f.play.me.human ? 1 : 0;
  const slide = (dt: number): void => {
    k += ((who.hips > 0.7 ? 1 : 0) - k) * Math.min(1, dt * 9);
    o.position.set(x, 0, z + far * k);
  };
  slide(0);
  q.f.tick(slide);
}

/** One tube, and a second at the back of rooms that are big and wide enough for it. */
export function tubes(q: Shop, z = -q.d * 0.45, power = 9): void {
  const { f, w, d, h, m } = q;
  f.tube(0, h - 0.18, z, 0, power);
  if (w > 3.4 && (w > 5 || d > 4.6)) f.tube(m * w * 0.3, h - 0.3, -d + 0.12, 0, power * 0.7);
}
/** A steel plate with rice and one dish. */
export const dish = (s: Stock, x: number, y: number, z: number, food: string): void => { s.afar(() => s.rod(0.14, 0.014, '#d9dee0', x, y + 0.008, z, 10, 1.08).rod(0.052, 0.036, '#f6f2e6', x - 0.045, y + 0.03, z, 6, 0.5).rod(0.036, 0.026, food, x + 0.055, y + 0.026, z + 0.03, 6)).model('thali', x, y, z, x * 5 + z * 3, '', 0.92); };
/** A pile of plates or trays: a drum with a wider plate on top. */
export const pile = (s: Stock, x: number, y: number, z: number, R: number, H: number, c: string = STEEL): void => { s.afar(() => s.rod(R * 0.94, H, '#9aa1a5', x, y + H / 2, z, 10).rod(R, 0.016, c, x, y + H, z, 10, 1.05)).fit('thalis', x, y, z, R * 2, H, R * 2, x * 9); };
/** Plainly dressed men; light to draw, so a room can afford one more of them. */
export const MEN: Partial<Look>[] = [
  { woman: false, wear: 'shirt', over: 'sweater', head: 'bare', neck: 'none', face: 'moustache' }, { woman: false, wear: 'kurta', over: 'vest', head: 'bare', neck: 'none', face: 'clean' }, { woman: false, wear: 'shirt', over: 'jacket', head: 'bare', neck: 'none', face: 'clean' },
  { woman: false, wear: 'dhoti', over: 'shawl', head: 'bare', neck: 'none', face: 'beard' }, { woman: false, wear: 'shirt', over: 'vest', head: 'bare', neck: 'muffler', face: 'moustache' },
];
