import * as THREE from 'three';
import { FONT } from '../city';
import { CLIP, type Look } from '../models';
import type { Shop, Side } from './parts';
import { Stock, type R } from './stock';

/** How a room is divided: shelf at the back, keeper, counter, customers. */
export interface Bar { front: number; z: number; D: number; kz: number; bz: number; sd: number }
/** Splits the depth of a room, even a very shallow one. at is how far back the counter may stand, as a share of the depth. */
export function split(q: Shop, at = 0.5): Bar {
  const { d } = q;
  const [sd, D, keep] = d > 3.3 ? [0.36, 0.5, 0.8] : d > 2.7 ? [0.26, 0.42, 0.7] : [0.16, 0.34, 0.6];
  const front = -Math.max(1.22, Math.min(Math.max(1.75, d * at), d - sd - keep - D));
  return { front, z: front - D / 2, D, kz: -Math.min(d - sd - 0.3, D - front + keep * 0.55), bz: front + 0.46, sd };
}
/** A counter along one side wall, for rooms wide and deep enough; null otherwise. */
export function lane(q: Shop, e: Side = q.m): { e: Side; x: number; edge: number; kx: number; bx: number; z0: number; z1: number; mid: number; L: number; D: number } | null {
  if (q.w < 3.1 || q.d < 3.1) return null;
  const D = 0.44;
  const edge = q.w / 2 - 0.3 - 0.68 - D;
  const [z0, z1] = [-1.45, -Math.min(q.d - 0.75, 4.6)];
  return { e, x: e * (edge + D / 2), edge: e * edge, kx: e * (q.w / 2 - 0.62), bx: e * (edge - 0.46), z0, z1, mid: (z0 + z1) / 2, L: z0 - z1, D };
}
/** Marks a counter across the room as solid. */
export const wall = (q: Shop, b: Bar): void => q.f.solid(-q.w / 2, b.front - b.D, q.w / 2, b.front);

let soft: THREE.PointsMaterial | null = null;
/** Soft white puffs that always face the eye; each has its own size and strength. */
export function puffs(n: number, size: number): { m: THREE.Points; set: (i: number, x: number, y: number, z: number, k: number, a: number) => void } {
  if (!soft) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const fade = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
    soft = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, vertexColors: true, size: 1, clippingPlanes: CLIP });
    soft.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('uniform float size;', 'uniform float size;\nattribute float grow;').replace('gl_PointSize = size;', 'gl_PointSize = size * grow;'); };
  }
  const g = new THREE.BufferGeometry();
  const [at, tone, grow] = [new THREE.BufferAttribute(new Float32Array(n * 3), 3), new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4), new THREE.BufferAttribute(new Float32Array(n), 1)];
  g.setAttribute('position', at).setAttribute('color', tone).setAttribute('grow', grow);
  const m = new THREE.Points(g, soft);
  m.frustumCulled = false;
  m.renderOrder = 2;
  return { m, set: (i, x, y, z, k, a) => {
    at.setXYZ(i, x, y, z).needsUpdate = true;
    tone.setW(i, a).needsUpdate = true;
    grow.setX(i, k * size).needsUpdate = true;
  } };
}
/** Slow steam over a pot; one mesh for the whole room. */
export function steam(q: Shop, spots: [number, number, number][]): void {
  const n = spots.length * 6;
  const cloud = puffs(n, 0.34);
  let t = q.r() * 5;
  const draw = (dt: number): void => {
    t += dt * 0.4;
    for (let i = 0; i < n; i++) {
      const p = (t + i * 0.17) % 1;
      const [x, y, z] = spots[i % spots.length];
      cloud.set(i, x + Math.sin(i * 2.1 + t * 2) * 0.05, y + p * 0.62, z + Math.cos(i * 1.7) * 0.05, 0.45 + p, 0.2 * Math.sin(p * Math.PI));
    }
  };
  draw(0);
  q.f.add(cloud.m);
  q.f.tick(draw);
}
/** A flame on the glow layer. */
export function flame(q: Shop, x: number, y: number, z: number, size = 1): void {
  q.f.glow.cyl(0, 0.035 * size, 0.09 * size, '#ff9a3a', x, y, z, 6).cyl(0, 0.02 * size, 0.06 * size, '#4aa8ff', x + 0.03 * size, y - 0.01, z, 5);
}
/** Marks wide rooms get more light, small ones one tube. */
export function light(q: Shop, z = -q.d * 0.5, power = 9): void {
  const { f, w, d, h } = q;
  f.tube(0, h - 0.18, z, 0, power);
  if (w > 5 || d > 4.6) f.tube(q.m * Math.min(w * 0.3, w / 2 - 0.66), h - 0.3, -d + 0.12, 0, power * 0.7);
}
export const KEEPERS: Partial<Look>[] = [
  { woman: false, wear: 'shirt', over: 'sweater', head: 'bare' }, { woman: false, wear: 'kurta', over: 'vest', head: 'bare', face: 'glasses' }, { woman: false, wear: 'shirt', over: 'jacket', head: 'cap' }, { woman: true, wear: 'saree', over: 'shawl', head: 'bare' },
  { woman: false, wear: 'kurta', over: 'shawl', head: 'monkey' }, { woman: false, wear: 'shirt', over: 'vest', neck: 'muffler', face: 'moustache' }, { woman: true, wear: 'salwar', over: 'sweater', head: 'bare' },
];
export const keeperLook = (r: R): Partial<Look> => KEEPERS[Math.floor(r() * KEEPERS.length)];

/** A screen with moving pictures drawn by code, shared by every television in town. */
let show: { map: THREE.CanvasTexture; mat: THREE.MeshBasicMaterial; g: CanvasRenderingContext2D; t: number } | null = null;
export function screen(): { mat: THREE.MeshBasicMaterial; run: (dt: number) => void } {
  if (!show) {
    const c = document.createElement('canvas');
    [c.width, c.height] = [256, 144];
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    show = { map, mat: new THREE.MeshBasicMaterial({ map, clippingPlanes: CLIP }), g: c.getContext('2d') as CanvasRenderingContext2D, t: 0 };
  }
  const v = show;
  return { mat: v.mat, run: (dt) => {
    const before = Math.floor(v.t * 12);
    v.t += dt;
    if (Math.floor(v.t * 12) === before) return;
    film(v.g, v.t);
    v.map.needsUpdate = true;
  } };
}
const reel = new Image();
/** Views of the country in turn, and between them somebody reading the news. */
function film(g: CanvasRenderingContext2D, t: number): void {
  if (!reel.src) reel.src = './street/screens.jpg';
  if (!reel.complete || !reel.naturalWidth) return;
  const [part, p] = [Math.floor(t / 7) % 6, (t % 7) / 7];
  const view = (i: number, x: number, y: number, w: number, h: number): void => {
    const [W, H] = [280 - p * 30, (280 - p * 30) * (h / w)];
    g.drawImage(reel, (i % 4) * 320 + p * 20 + 4, Math.floor(i / 4) * 200 + (190 - H) * 0.6, W, H, x, y, w, h);
  };
  if (part % 3 !== 1) { view([2, 0, 7, 3, 0, 4][part], 0, 0, 256, 144); return; }
  const who = part === 1 ? 1 : 3;
  view(part === 1 ? 5 : 6, 0, 0, 256, 144);
  g.fillStyle = 'rgba(12,30,70,0.72)';
  g.fillRect(0, 0, 256, 144);
  view(part === 1 ? 7 : 2, 134, 18, 108, 68);
  g.drawImage(reel, who * 192 + 6, 408, 180, 214, 14, 6 + Math.sin(t * 2.6), 104, 124);
  g.fillStyle = '#b3201a';
  g.fillRect(0, 118, 256, 26);
  g.fillStyle = '#ffffff';
  g.font = `700 15px ${FONT}`;
  g.fillText('समाचार  •  NEWS  •  समाचार  •  NEWS  •  समाचार  •  NEWS', 10 - ((t * 26) % 142), 136);
}
export const plate = (s: Stock, x: number, y: number, z: number, food = '#d8a03a'): void => { s.model('thali', x, y, z, x * 5 + z).afar(() => s.rod(0.13, 0.014, '#d3d8da', x, y + 0.008, z, 12, 1.1).ball(0.04, '#f3efe2', x - 0.04, y + 0.025, z, 0.6).ball(0.03, food, x + 0.05, y + 0.025, z + 0.02, 0.6)); };
