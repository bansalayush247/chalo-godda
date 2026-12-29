import * as THREE from 'three';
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

const MIST = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false, clippingPlanes: CLIP });
const puff = new THREE.SphereGeometry(0.09, 7, 5);
/** Slow steam over a pot; one mesh for the whole room. */
export function steam(q: Shop, spots: [number, number, number][]): void {
  const m = new THREE.InstancedMesh(puff.clone(), MIST, spots.length * 4);
  const [at, scale] = [new THREE.Matrix4(), new THREE.Vector3()];
  let t = q.r() * 5;
  const draw = (dt: number): void => {
    t += dt * 0.45;
    for (let i = 0; i < m.count; i++) {
      const p = (t + i * 0.27) % 1;
      const [x, y, z] = spots[i % spots.length];
      at.makeTranslation(x + Math.sin(i * 2.1 + t * 2) * 0.05, y + p * 0.6, z + Math.cos(i * 1.7) * 0.05).scale(scale.setScalar(0.4 + p * 1.1));
      m.setMatrixAt(i, at);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  draw(0);
  m.frustumCulled = false;
  q.f.add(m);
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
/** Four little scenes in turn: a train, cricket, a song, the weather. */
function film(g: CanvasRenderingContext2D, t: number): void {
  const [scene, p] = [Math.floor(t / 6) % 4, (t % 6) / 6];
  const box = (c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dot = (c: string, x: number, y: number, r: number): void => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (scene === 0) {
    box('#f0b070', 0, 0, 256, 90);
    dot('#fff0c0', 190, 46, 18);
    for (let i = 0; i < 6; i++) { g.fillStyle = '#6f7f8a'; g.beginPath(); g.moveTo(i * 60 - 40 - p * 30, 92); g.lineTo(i * 60 - p * 30, 50 + (i % 3) * 10); g.lineTo(i * 60 + 44 - p * 30, 92); g.fill(); }
    box('#5a7a3a', 0, 90, 256, 54);
    for (let i = 0; i < 5; i++) { box(i ? '#2d5a9a' : '#c8362c', 260 - p * 420 + i * 62, 78, 58, 24); for (let k = 0; k < 4; k++) box('#f4ecd0', 266 - p * 420 + i * 62 + k * 13, 83, 8, 8); }
  } else if (scene === 1) {
    box('#3f8f45', 0, 0, 256, 144);
    box('#d8c08a', 108, 20, 40, 124);
    const y = 124 - Math.abs(Math.sin(p * 9)) * 70;
    dot('#f4f4f4', 128 + p * 60, y, 5);
    box('#2d4a9a', 116, 92, 12, 28);
    dot('#8a5a3a', 122, 86, 7);
    box('#c9a050', 130, 90 + Math.sin(p * 18) * 6, 5, 26);
    box('#23262a', 0, 128, 256, 16);
    box('#f0d04a', 8, 132, 60 + p * 60, 8);
  } else if (scene === 2) {
    box(['#8c2f6b', '#2f4a8c', '#a8502f'][Math.floor(p * 6) % 3], 0, 0, 256, 144);
    for (let i = 0; i < 5; i++) { const [x, a] = [36 + i * 46, Math.sin(p * 24 + i) * 10]; box(['#f0d04a', '#e8e2d2', '#4ac0a8'][i % 3], x - 9 + a, 62, 18, 46); dot('#a06a45', x + a, 52, 9); box('#a06a45', x + a - 20, 58 - Math.abs(a), 12, 5); box('#a06a45', x + a + 9, 58 - Math.abs(a), 12, 5); }
    box('#1a1420', 0, 118, 256, 26);
  } else {
    box('#1f4f8a', 0, 0, 256, 144);
    g.fillStyle = '#6fa85a';
    g.beginPath();
    ([[70, 30], [120, 18], [180, 40], [190, 90], [130, 120], [80, 98]] as const).forEach(([x, y]) => g.lineTo(x, y));
    g.fill();
    dot('#ffd040', 120 + Math.sin(p * 6) * 6, 60, 13);
    for (let i = 0; i < 3; i++) dot('#eef3f6', 150 + i * 12 + p * 14, 78 - (i % 2) * 6, 10);
    box('#c8362c', 0, 122, 256, 22);
    box('#ffffff', 10 + ((p * 200) % 120), 130, 90, 6);
  }
}
export const plate = (s: Stock, x: number, y: number, z: number, food = '#d8a03a'): void => { s.rod(0.13, 0.014, '#d3d8da', x, y + 0.008, z, 12, 1.1).ball(0.04, '#f3efe2', x - 0.04, y + 0.025, z, 0.6).ball(0.03, food, x + 0.05, y + 0.025, z + 0.02, 0.6); };
