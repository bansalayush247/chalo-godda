import * as THREE from 'three';
import { Kit, type V3 } from '../models';
import type { Play } from '../play';
import { FONT } from '../city';
import { Frame, House, words, type P2 } from './frame';
import { bell, kalash, loft, melon, pennant, pointed, trident } from './shapes';
import { flowers, ringer } from './temples';

const SQUARE: P2[] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
const lancet = (a: number, s: number, rise: number): P2[] => pointed(1, 1, a, s, rise).slice(4);
const rim = (a: number, s: number, rise: number, t: number): P2[] => [...lancet(a, s, rise), ...lancet(a + t, s, rise + t * 1.2).reverse()];
const cross = (h: number, color: string): Kit => new Kit().box(h * 0.13, h, h * 0.13, color, 0, h / 2, 0).box(h * 0.62, h * 0.13, h * 0.13, color, 0, h * 0.68, 0);
const disc = (k: Kit, r: number, color: string, x: number, y: number, z: number, thick = 0.04): Kit => k.add(new THREE.CylinderGeometry(r, r, thick, 20), color, 0, 0, 0, [Math.PI / 2, 0, 0], [x, y, z]);

/** A narrow church window with coloured panes, its sill at the origin. */
function glass(w: number, h: number, tones: string[]): Kit {
  const [a, s, r] = [w / 2, h * 0.62, h * 0.38];
  const k = new Kit().prism(lancet(a, s, r), 0.02, '#2f4f78', 0, 0, 0.02).prism(rim(a, s, r, 0.12), 0.14, '#fbf7ec', 0, 0, 0.07).box(w + 0.44, 0.1, 0.24, '#fbf7ec', 0, -0.05, 0.1);
  for (let i = 0; i < 4; i++) k.box(w * 0.42, w * 0.42, 0.02, tones[i % tones.length], 0, 0, 0, [0, 0, Math.PI / 4], [0, h * (0.14 + i * 0.2), 0.05]);
  return k;
}

/** Church of Krist Raja High School: long slate roof, buttresses and a bell tower. Its real look is not known to us. */
export function church(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[28581], 0.3);
  const k = f.kit;
  const [C, B, S, W] = ['#ecdfc2', '#a24a38', '#5d6c7a', '#fbf7ec'];
  const back = Math.min(...f.ring.map((p) => p[1]));
  const [mid, cz, half, H, rise, L, over] = [(f.left + f.right) / 2, (back + 0.2) / 2, (0.2 - back) / 2, 4.5, 4.9, f.right - f.left, 0.7];
  const drop = (rise * over) / half;
  const turn: V3 = [0, Math.PI / 2, 0];
  f.walls(H, C).band(-1.6, 2.15, 0.07, B, undefined, true).band(0.55, 0.1, 0.13, W, undefined, true).band(H - 0.3, 0.14, 0.12, W);
  k.prism([[-half - over, -drop], [0, rise], [half + over, -drop], [half + over, -drop - 0.16], [0, rise - 0.24], [-half - over, -drop - 0.16]], L + 1.1, S, 0, 0, 0, turn, [mid, H + 0.2, cz]).prism([[-half, 0], [0, rise - 0.05], [half, 0]], L - 0.06, C, 0, 0, 0, turn, [mid, H, cz]);
  const pitch = Math.atan2(rise, half);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const q = (i + 0.5) / 9; k.box(L + 1.1, 0.05, 0.2, i % 2 ? '#4c5a67' : '#718190', 0, 0, 0, [s * pitch, 0, 0], [mid, H + 0.21 + rise - (rise + drop) * q, cz + s * (half + over) * q]); }
  k.box(L + 1.2, 0.16, 0.36, '#4c5a67', mid, H + rise + 0.24, cz);
  for (const s of [-1, 1]) k.stamp(cross(1.2, W), mid + s * (L / 2 + 0.4), H + rise + 0.25, cz, Math.PI / 2);

  const stay = new Kit().prism([[0, -1.5], [0.95, -1.5], [0.95, 1.5], [0.55, 2], [0.55, 3], [0, 3.9]], 0.55, C, 0, 0, 0, [0, -Math.PI / 2, 0]).box(0.64, 0.08, 0.68, B, 0, 0, 0, [0.896, 0, 0], [0, 1.79, 0.77]).box(0.64, 0.08, 1.08, B, 0, 0, 0, [1.022, 0, 0], [0, 3.5, 0.3]);
  const tones = ['#d8a53a', '#b8483c', '#5f9a6a', '#d8a53a'];
  for (const s of [-1, 1]) {
    for (const x of [3.4, 6.9, 10.4, 13.9]) { k.stamp(stay, s * x, 0, 0.2); f.solid(s * x - 0.3, 0.2, s * x + 0.3, 1.15); }
    for (const x of [5.15, 8.65, 12.15]) { k.stamp(glass(0.85, 2.7, tones), s * x, 1.1, 0.2); f.bulbs[0].prism(lancet(0.42, 1.67, 1.03), 0.01, '#c9863c', s * x, 1.1, 0.24); }
  }
  f.sides().filter((s) => !s.front).forEach((s) => {
    if (s.L > 20) { f.row(s.i, 9, 0, stay, 0.4).row(s.i, 8, 1.1, glass(0.85, 2.7, tones), 2.15); return; }
    f.row(s.i, 2, 0, stay, 0.35).row(s.i, 2, 1.1, glass(0.8, 2.5, tones), 2.6).on(s.i, 0, 1.6, 0, glass(1.9, 4.6, tones));
  });

  k.box(4.3, 1.6, 2.6, '#b7a78f', 0, -0.8, 1.5).box(4.3, 0.2, 2.6, W, 0, H + 0.2, 1.5).prism(pointed(4.3, H + 0.3, 1.15, 1.8, 1.45), 0.4, C, 0, 0, 2.5).prism(rim(1.15, 1.8, 1.45, 0.2), 0.14, W, 0, 0, 2.72);
  f.solid(-2.15, 2.3, -1.15, 2.7).solid(1.15, 2.3, 2.15, 2.7).deck([[-2.15, 0.1], [2.15, 0.1], [2.15, 2.7], [-2.15, 2.7]], 0);
  for (const s of [-1, 1]) { k.prism(pointed(2.4, H + 0.3, 0.6, 1.8, 1), 0.34, C, 0, 0, 0, turn, [s * 1.98, 0, 1.4]).box(0.2, 0.9, 1.24, C, s * 1.98, 0.45, 1.4).box(0.28, 0.08, 1.24, W, s * 1.98, 0.93, 1.4); f.fence([[s * 1.98, 0.2], [s * 1.98, 2.4]], 0.14); }
  const t = 0.55;
  k.box(4.3, 2.6, 4.3, C, 0, 6.1, t).box(4.7, 0.2, 4.7, W, 0, 4.8, t).box(4.7, 0.2, 4.7, W, 0, 7.45, t).box(4.75, 0.24, 4.75, W, 0, 10.05, t);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    for (let i = 0; i < 13; i++) if (i !== 6) k.box(i % 2 ? 0.62 : 0.44, 0.2, i % 2 ? 0.44 : 0.62, B, x * 1.95, 5.05 + i * 0.4, t + z * 1.95);
    k.box(0.5, 2.5, 0.5, C, x * 1.88, 8.7, t + z * 1.88).box(0.42, 0.7, 0.42, C, x * 2.1, 10.5, t + z * 2.1).cyl(0.01, 0.32, 0.8, S, x * 2.1, 11.24, t + z * 2.1, 8);
  }
  for (let i = 0; i < 4; i++) k.prism(pointed(4, 2.5, 0.95, 1, 1), 0.3, C, 0, 7.5, 1.85, [0, (i * Math.PI) / 2, 0], [0, 0, t]).prism(rim(0.95, 1, 1, 0.13), 0.1, W, 0, 7.5, 2.02, [0, (i * Math.PI) / 2, 0], [0, 0, t]);
  k.box(3.6, 0.16, 0.16, '#5b3a26', 0, 9.6, t).stamp(bell(0.5), 0, 9.55, t);
  k.add(loft(SQUARE, [[2.42, 0], [1.95, 0.5], [1.2, 2.2], [0.04, 5.2]], false), S, 0, 10.15, t).stamp(cross(1.5, '#f3df9a'), 0, 15.2, t);
  disc(k, 0.82, '#2f4f78', 0, 6.1, 2.7);
  k.ring(0.84, 0.1, W, 0, 6.1, 2.73).ring(0.2, 0.04, W, 0, 6.1, 2.74);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; disc(k, 0.16, tones[i % 4], Math.sin(a) * 0.5, 6.1 + Math.cos(a) * 0.5, 2.72); k.ring(0.17, 0.025, W, Math.sin(a) * 0.5, 6.1 + Math.cos(a) * 0.5, 2.74); disc(f.bulbs[0], 0.15, ['#ffd27a', '#ff8a6a', '#8fe0a0', '#ffd27a'][i % 4], Math.sin(a) * 0.5, 6.1 + Math.cos(a) * 0.5, 2.745); }

  const star: P2[] = Array.from({ length: 10 }, (_, i): P2 => { const [a, r] = [(i / 10) * Math.PI * 2, i % 2 ? 0.17 : 0.4]; return [Math.sin(a) * r, Math.cos(a) * r]; });
  k.prism(star, 0.16, '#e0402f', 0, 2.75, 2.15).cyl(0.008, 0.008, 1.3, '#3a3430', 0, 3.8, 2.15, 4);
  f.bulbs[1].prism(star.map(([x, y]): P2 => [x * 0.94, y * 0.94]), 0.18, '#ffd257', 0, 2.75, 2.15);
  f.string([[-L / 2, H - 0.36, 1.0], [-2.3, H - 0.36, 1.0]], ['#ffe6a8', '#ffffff'], 0.4, 0.05).string([[2.3, H - 0.36, 1.0], [L / 2, H - 0.36, 1.0]], ['#ffe6a8', '#ffffff'], 0.4, 0.05);
  for (const x of [-1, 1]) f.string([[x * 2.4, 10.3, t + 2.4], [x * 0.1, 15.2, t + 0.1]], ['#ffe6a8', '#ffffff'], 0.36);
  f.stairs(-1.6, 1.6, 2.7, '#cbbfa6', '#b7a78f', 0, 0.32);
  f.door('#5e3420', '#74422a', (w, h) => { const d = new Kit().box(w - 0.02, h - 0.03, 0.05, '#74422a', w / 2, h / 2, 0); for (let i = 1; i < 5; i++) d.box(0.02, h - 0.1, 0.06, '#532c1a', (w * i) / 5, h / 2, 0); for (const y of [0.4, 1.1, 1.8]) d.box(w * 0.82, 0.07, 0.075, '#2b2a2c', w * 0.45, y, 0).ball(0.05, '#2b2a2c', w * 0.86, y, 0.03, [1, 1, 0.5], 6); return d.ring(0.06, 0.014, '#c9a24a', w - 0.1, h * 0.47, 0.06); });
  f.sign(3.1, 0.62, 0, 4.12, 2.72, words(B, '#fff6dc', 'क्रिस्त राजा गिरजाघर', 'Krist Raja High School Church', '#f0dcae'));
  for (const s of [-1, 1]) { const y = f.low(s * 3.4, 2.4); k.cyl(0.09, 0.12, 0.9, '#6b4a33', s * 3.4, y + 0.45, 2.4, 7); for (let i = 0; i < 5; i++) k.cyl(0.12 - i * 0.02, 0.52 - i * 0.08, 1.15, i % 2 ? '#2f6a3a' : '#28603a', s * 3.4, y + 1.2 + i * 0.75, 2.4, 9); f.post(s * 3.4, 2.4, 0.2); }
  f.souls.push({ x: 1.45, z: 1.75, turn: 0.15, seed: 131, pose: 'kneel', act: 'pray', look: { woman: true, wear: 'salwar', top: '#e9e4d8', low: '#8a9ab0', over: 'shawl', accent: '#6f86a8', head: 'bare', neck: 'none', face: 'glasses' } });
  f.lamp(0, 4.0, 1.5, 0.12, '#fff0c8').lamp(-1.6, 3.9, 2.85, 0.08).lamp(1.6, 3.9, 2.85, 0.08);
  f.yard = 5;
  f.finish(1300);
  return [f];
}

/** Gayatri Mandir: a low pink hall under a stepped pyramid, with an open thatched fire pavilion. Its real look is not known to us. */
export function gayatri(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[9478], 0.3);
  const k = f.kit;
  const [P, D, W, Y] = ['#efb9a8', '#96463f', '#fdf6ea', '#f4bd24'];
  const back = Math.min(...f.ring.map((p) => p[1]));
  const [mid, w] = [(f.left + f.right) / 2, f.right - f.left];
  f.walls(3.5, P).roof(3.5, 0.18, '#d9cbb8').band(-1.6, 1.6, 0.05, D).band(0, 0.1, 0.09, W, undefined, true).band(3.3, 0.16, 0.2, W).band(3.55, 0.4, 0.03, P).band(3.95, 0.1, 0.1, D);
  const cz = back + w / 2;
  for (let i = 0; i < 9; i++) { const s = w * (1.02 - i * 0.1); k.box(s, 0.32, s, i % 2 ? W : P, mid, 4.1 + i * 0.36, cz).box(s + 0.14, 0.07, s + 0.14, D, mid, 4.27 + i * 0.36, cz); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.ball(0.24, '#f7e3dc', mid + Math.sin(a) * 0.3, 7.4, cz + Math.cos(a) * 0.3, [0.7, 1.2, 0.7], 6); }
  k.stamp(kalash('#d9a92f', 0.8), mid, 7.45, cz).stamp(pennant(3.1, 0.04, 0.6, Y), mid + 0.4, 6.4, cz - 0.3);

  const hump: P2[] = Array.from({ length: 15 }, (_, i): P2 => [Math.cos((i / 14) * Math.PI) * 1.35, Math.sin((i / 14) * Math.PI) * 1.35]);
  k.prism(hump, 0.16, W, mid, 4, 0.1).prism([...hump, ...hump.map(([x, y]): P2 => [x * 1.09, y * 1.09]).reverse()], 0.26, D, mid, 4, 0.1);
  disc(k, 0.36, '#e39a1c', mid, 4.62, 0.2);
  disc(k, 0.27, '#f9d24a', mid, 4.62, 0.21);
  for (let i = 0; i < 16; i++) k.prism([[-0.055, 0.4], [0, i % 2 ? 0.56 : 0.66], [0.055, 0.4]], 0.04, '#e39a1c', 0, 0, 0, [0, 0, (i / 16) * Math.PI * 2], [mid, 4.62, 0.2]);

  k.box(w, 1.6, 1.4, '#c98f7e', mid, -0.8, 0.85).box(w + 0.3, 0.16, 1.75, W, mid, 3.02, 0.9).box(w + 0.36, 0.08, 1.81, D, mid, 3.14, 0.9);
  for (const x of [f.left + 0.25, f.right - 0.25]) { k.cyl(0.13, 0.16, 2.95, W, x, 1.47, 1.38, 12).cyl(0.22, 0.22, 0.14, D, x, 0.07, 1.38, 12).cyl(0.23, 0.15, 0.22, Y, x, 2.83, 1.38, 12); for (let i = 0; i < 5; i++) k.ring(0.155, 0.018, Y, x, 0.5 + i * 0.5, 1.38, [Math.PI / 2 - 0.35, 0, 0]); f.post(x, 1.38, 0.18); }
  f.deck([[f.left, 0.1], [f.right, 0.1], [f.right, 1.55], [f.left, 1.55]], 0).stairs(-0.95, 0.95, 1.55, '#e2c4b2', '#c98f7e', 0, 0.27);
  f.door(D, '#d98a2b', (q, h) => { const s = new Kit().box(q - 0.02, h - 0.03, 0.05, '#e0a23a', q / 2, h / 2, 0); for (let i = 0; i < 6; i++) s.box(q * 0.86, 0.04, 0.07, D, q / 2, 0.2 + i * h * 0.16, 0); for (const y of [0.55, 1.45]) disc(s, q * 0.24, D, q / 2, y, 0.03); return s.ring(0.05, 0.012, '#fdf6ea', q - 0.1, h * 0.5, 0.05); });
  f.sign(2.9, 0.5, mid, 3.45, 1.62, words(Y, '#8c1f1a', 'गायत्री मंदिर', 'Gayatri Mandir', '#8c1f1a'));
  f.sign(6.6, 1.45, f.left - 0.1, 1.95, -5, (g, a, b) => {
    g.fillStyle = '#fbe08a';
    g.fillRect(0, 0, a, b);
    g.strokeStyle = '#8c1f1a';
    g.lineWidth = b * 0.03;
    g.strokeRect(b * 0.06, b * 0.06, a - b * 0.12, b - b * 0.12);
    g.fillStyle = '#8c1f1a';
    g.font = `700 ${b * 0.25}px ${FONT}`;
    ['ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं', 'भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्'].forEach((t, i) => g.fillText(t, a / 2, b * (0.33 + i * 0.36), a * 0.92));
  }, -Math.PI / 2, 1024);
  ringer(f, -0.55, 2.9, 0.95, 0.13, [-0.3, 1.05]);

  const [hx, hz] = [-7.1, -4];
  const g = f.low(hx, hz) + 0.3;
  k.box(4.8, 0.9, 4.8, '#b98d74', hx, g - 0.45, hz).box(4.9, 0.07, 4.9, W, hx, g - 0.02, hz).box(1.7, 0.16, 1.7, '#a8492c', hx, g + 0.08, hz).box(1.34, 0.16, 1.34, W, hx, g + 0.22, hz).box(0.98, 0.16, 0.98, '#a8492c', hx, g + 0.36, hz).box(0.7, 0.02, 0.7, '#2a1c16', hx, g + 0.45, hz);
  for (let i = 0; i < 5; i++) k.cyl(0.03, 0.035, 0.6, '#5b3d28', 0, 0, 0, 5, [Math.PI / 2, i * 1.25, 0.25], [hx, g + 0.5 + i * 0.03, hz]);
  f.lamp(hx, g + 0.6, hz, 0.16, '#ff8a2a').lamp(hx + 0.12, g + 0.74, hz + 0.05, 0.09, '#ffd257');
  for (const [x, z] of SQUARE) { k.box(0.17, 2.5, 0.17, Y, hx + x * 2.05, g + 1.25, hz + z * 2.05).stamp(pennant(1.4, 0.1, Math.atan2(x, z), x * z > 0 ? Y : '#ee7a1d'), hx + x * 2.2, g + 2.4, hz + z * 2.2); f.post(hx + x * 2.05, hz + z * 2.05, 0.14); }
  k.add(loft(SQUARE, [[2.75, 0], [2.7, 0.14], [1.35, 1.1], [1.3, 1.0]], false), '#c4984c', hx, g + 2.4, hz).add(loft(SQUARE, [[1.62, 0], [1.58, 0.12], [0.05, 1.2]], false), '#b78a40', hx, g + 3.75, hz);
  for (const [x, z] of SQUARE) k.box(0.09, 0.5, 0.09, '#8a6a3a', hx + x * 1.1, g + 3.62, hz + z * 1.1);
  for (const [x, z] of [[0, 1.35], [1.35, 0], [-1.35, 0]]) k.box(0.6, 0.04, 0.6, '#e8c65c', hx + x, g + 0.03, hz + z);
  f.deck(SQUARE.map(([x, z]): P2 => [hx + x * 2.4, hz + z * 2.4]), g).solid(hx - 0.85, hz - 0.85, hx + 0.85, hz + 0.85);
  f.souls.push({ x: hx, z: hz + 1.4, turn: 0, seed: 141, pose: 'floor', act: 'stir', look: { woman: false, wear: 'dhoti', low: '#f0c03a', top: '#f3d06a', over: 'shawl', accent: '#f0b020', head: 'bare', neck: 'mala' } });
  f.string([[f.left - 0.16, 3.42, 0.4], [f.left - 0.16, 3.42, back]], ['#ffd257', '#ff9a5a'], 0.4).string([[f.left, 3.24, 1.84], [f.right, 3.24, 1.84]], ['#ffd257', '#ff9a5a'], 0.28).lamp(0, 2.85, 1, 0.09);
  f.bare.push([-10, -7, -4, -1]);
  f.yard = 2.6;
  f.finish(800);
  return [f];
}

/** Eidgah: a long white prayer wall on open ground, turned so that people before it look towards Mecca. Its real look is not known to us. */
export function eidgah(play: Play): Frame[] {
  const [x0, z0] = [-372.8, 808.2];
  const f = new Frame(play, x0, play.world.ground(x0, z0), z0, 1.473);
  const k = f.kit;
  const [W, G, T] = ['#f7f7f1', '#1f6e49', '#a5d3bb'];
  k.box(26, 3.2, 0.4, W, 0, 0.8, 0).box(14, 0.75, 0.46, W, 0, 2.75, 0).box(26.1, 0.55, 0.5, T, 0, -0.1, 0).box(26.1, 0.08, 0.52, G, 0, 0.2, 0);
  for (const s of [-1, 1]) k.box(6.1, 0.1, 0.54, G, s * 10, 2.42, 0).box(4, 0.1, 0.58, G, s * 5, 3.15, 0);
  const tooth = new Kit().prism([[-0.2, 0], [-0.2, 0.24], [0, 0.46], [0.2, 0.24], [0.2, 0]], 0.16, W, 0, 0, 0);
  for (let n = 0; n < 11; n++) for (const s of [-1, 1]) { if (n < 6) k.stamp(tooth, s * (3.55 + n * 0.64), 3.2, 0); else k.stamp(tooth, s * (7.5 + (n - 6) * 1.2), 2.47, 0); }
  for (const x of [4.35, 6.05, 7.9, 9.7, 11.5]) for (const s of [-1, 1]) { const h = x < 7 ? 1.35 : 1; k.prism(lancet(0.52, h, 0.6), 0.05, T, s * x, 0.36, 0.21).prism(rim(0.52, h, 0.6, 0.09), 0.1, G, s * x, 0.36, 0.23); }
  k.prism(pointed(6.2, 4.7, 1.05, 1.75, 1.25), 0.9, W, 0, 0, 0.12).box(2.3, 3.2, 0.1, T, 0, 1.55, -0.16).prism(rim(1.05, 1.75, 1.25, 0.16), 0.12, G, 0, 0, 0.6).prism(lancet(0.6, 1.3, 0.8), 0.04, W, 0, 0.12, -0.1).box(6.4, 0.12, 1.02, G, 0, 4.72, 0.12);
  for (const s of [-1, 1]) for (let n = 0; n < 4; n++) k.box(0.34, 0.34, 0.05, n % 2 ? T : G, 0, 0, 0, [0, 0, Math.PI / 4], [s * 2.1, 0.9 + n * 0.86, 0.58]);
  for (let n = -4; n <= 4; n++) k.stamp(tooth, n * 0.66, 4.78, 0.12);
  const spike = (h: number, r: number): Kit => new Kit().cyl(r * 0.9, r, h, W, 0, h / 2 - 0.4, 0, 8).cyl(r * 1.25, r * 1.25, 0.1, G, 0, h * 0.55, 0, 8).cyl(r * 1.5, r * 0.9, 0.24, W, 0, h - 0.32, 0, 8).cyl(r * 1.55, r * 1.55, 0.07, G, 0, h - 0.17, 0, 8).add(loft(melon(10, 0.05), [[r, 0], [r * 1.22, 0.22], [r * 1.12, 0.5], [r * 0.6, 0.85], [0.05, 1.15]]), T, 0, h - 0.14, 0).cyl(0.01, 0.03, 0.5, '#d9b04a', 0, h + 1.2, 0, 6).ball(0.07, '#d9b04a', 0, h + 1.06, 0);
  for (const s of [-1, 1]) { k.stamp(spike(5.6, 0.34), s * 3.25, 0, 0.12).stamp(spike(3.3, 0.3), s * 13, 0, 0); f.post(s * 13, 0, 0.32); }
  for (let n = 0; n < 3; n++) k.box(0.9, 0.3 * (n + 1), 0.36, n % 2 ? T : W, 1.75, 0.15 * (n + 1), 1.52 - n * 0.36);
  k.box(0.1, 1.5, 1.1, W, 2.24, 0.75, 1.1).box(0.1, 1.5, 1.1, W, 1.26, 0.45, 1.1);
  f.solid(-13, -0.22, 13, 0.22).solid(-3.5, -0.35, 3.5, 0.6).solid(1.2, 0.6, 2.3, 1.72);
  const lie = (z: number, wide: number, color: string, w = 25): void => { const [a, b] = [f.low(-w / 2, z), f.low(w / 2, z)]; k.box(w, 0.05, wide, color, 0, 0, 0, [0, 0, Math.atan2(b - a, w)], [0, (a + b) / 2 + 0.03, z]); };
  lie(1.5, 2.2, '#cfc3ad');
  for (let n = 0; n < 8; n++) lie(2.7 + n * 1.25, 0.09, '#f1eee2');
  f.sign(2.5, 0.6, 0, 3.95, 0.59, words(G, '#fdfbe8', 'ईदगाह', 'EIDGAH', '#d9b04a'));
  k.cyl(0.17, 0.13, 0.32, '#dfe3e6', 9.1, f.low(9.1, 0.9) + 0.18, 0.9, 10).cyl(0.15, 0.15, 0.02, '#ffffff', 9.1, f.low(9.1, 0.9) + 0.33, 0.9, 10);
  f.souls.push({ x: 9.7, z: 0.75, turn: 0, seed: 151, act: 'reach', look: { woman: false, wear: 'lungi', over: 'sweater', accent: '#6b7f8f', head: 'skullcap', neck: 'gamcha' }, hold: () => new Kit().cyl(0.015, 0.015, 0.22, '#a77b46', 0, -0.1, 0, 5).box(0.05, 0.12, 0.14, '#f7f7f1', 0, -0.26, 0).mesh() });
  f.string([[-3.1, 4.7, 0.68], [3.1, 4.7, 0.68]], ['#8dffc0', '#ffffff'], 0.3).lamp(-4.6, 3.3, 0.5, 0.11, '#ffffff').lamp(4.6, 3.3, 0.5, 0.11, '#ffffff').lamp(0, 2.7, 0.3, 0.09);
  f.bare.push([-14.5, -2, 14.5, 14]);
  play.city.signs.skip.add(445);
  f.place('eidgah', 800);
  return [f];
}

/** A frame beside the road, looking at it. */
function beside(play: Play, x: number, z: number): Frame {
  const n = play.world.nearest(x, z, 40);
  return new Frame(play, x, play.world.ground(x, z), z, n ? Math.atan2(n.x - x, n.z - z) : 0);
}
/** Three small shrines of kinds seen at crossings all over the district. */
export const shrines = (play: Play): Frame[] => [flagShrine(play), peepal(play), tiled(play)];

/** Bajrangbali Chowk: a small vermilion cell with a mace on its door and a very tall flag. */
function flagShrine(play: Play): Frame {
  const f = beside(play, -132.8, 2359.4);
  const k = f.kit;
  const [O, W, Y] = ['#de4f1b', '#fdf0dc', '#f2b632'];
  k.box(2.3, 1.1, 2.4, W, 0, -0.1, 0).box(2.36, 0.12, 2.46, O, 0, 0.42, 0).box(1.3, 0.9, 0.4, W, 0, -0.25, 1.35).box(1.5, 1.75, 1.5, O, 0, 1.35, -0.2);
  for (const x of [-0.68, 0.68]) k.box(0.2, 1.75, 0.2, W, x, 1.35, 0.52);
  k.prism(lancet(0.48, 0.85, 0.42), 0.03, '#6d1a10', 0, 0.55, 0.57).prism(rim(0.48, 0.85, 0.42, 0.1), 0.1, Y, 0, 0.55, 0.59);
  for (let n = -3; n <= 3; n++) k.box(0.02, 0.95, 0.02, Y, n * 0.13, 1.03, 0.61);
  k.cyl(0.028, 0.028, 0.72, '#f6d36a', 0, 1.05, 0.66, 7).ball(0.15, '#f6d36a', 0, 1.5, 0.66, [1, 0.95, 0.7], 10).ball(0.05, '#f6d36a', 0, 1.66, 0.66).ball(0.05, '#f6d36a', 0, 0.68, 0.66);
  k.box(1.8, 0.12, 1.8, W, 0, 2.28, -0.2).box(1.66, 0.12, 1.66, Y, 0, 2.38, -0.2);
  k.add(loft(melon(8, 0.02, 1), [[0.86, 0], [0.8, 0.35], [0.56, 0.95], [0.3, 1.5], [0.2, 1.62]], false), O, 0, 2.44, -0.2).cyl(0.34, 0.26, 0.14, W, 0, 4.1, -0.2, 12).stamp(kalash(Y, 0.55), 0, 4.14, -0.2);
  for (let n = 0; n < 3; n++) k.cyl(0.8 - n * 0.2, 0.84 - n * 0.2, 0.07, W, 0, 2.62 + n * 0.46, -0.2, 8);
  k.cyl(0.05, 0.075, 9.6, '#b89255', 1.45, 4.5, -0.9, 7).prism([[0, 0], [0, 1.5], [2.6, 0.55]], 0.02, '#d8261c', 1.5, 7.7, -0.9).prism([[0, 0.12], [0, 0.3], [1.95, 0.58], [2.1, 0.5]], 0.03, Y, 1.5, 7.7, -0.9);
  k.box(0.08, 0.08, 1.0, '#5b3a26', 0, 2.2, 0.95).box(0.34, 0.42, 0.24, '#b5302a', -0.85, 0.7, 0.98).box(0.16, 0.02, 0.03, '#2a1c16', -0.85, 0.92, 0.98);
  k.stamp(flowers(0.17, 2), 0.72, 0.48, 0.95);
  ringer(f, 0, 2.16, 1.36, 0.13, [0, 2.0]);
  f.solid(-1.15, -1.2, 1.15, 1.2).solid(-0.65, 1.1, 0.65, 1.55, 0.3).post(1.45, -0.9, 0.12);
  f.sign(1.9, 0.34, 0, 0.17, 1.56, words('#8c1f1a', '#ffe9a8', 'बजरंगबली चौक', '', '#ffe9a8'));
  f.lamp(0, 0.72, 0.72, 0.05, '#ffb347').lamp(-0.3, 0.62, 0.72, 0.035, '#ffb347').lamp(0.3, 0.62, 0.72, 0.035, '#ffb347').string([[-0.9, 2.34, 0.74], [0.9, 2.34, 0.74]], ['#ff5a2a', '#ffd257'], 0.18, 0, 0.04).string([[1.45, 1, -0.82], [1.45, 9, -0.82]], ['#ff5a2a', '#ffd257'], 0.3, 0, 0.04);
  f.bare.push([-3, -3, 3, 5]);
  f.place('shrine 1', 420);
  return f;
}
/** Nahar Chowk: an old peepal tree with threads round its trunk on a whitewashed platform. */
function peepal(play: Play): Frame {
  const f = beside(play, -167.6, 1319.4);
  const k = f.kit;
  k.cyl(2.05, 2.1, 1.1, '#f1ece0', 0, 0.1, 0, 18).cyl(2.14, 2.14, 0.1, '#a8392f', 0, 0.62, 0, 18).cyl(1.9, 1.9, 0.02, '#a08a68', 0, 0.68, 0, 18);
  k.cyl(0.36, 0.62, 2.6, '#7a6552', 0, 1.9, -0.25, 9);
  for (let n = 0; n < 7; n++) { const a = (n / 7) * Math.PI * 2; k.cyl(0.07, 0.2, 1.3, n % 2 ? '#7a6552' : '#8a745f', 0, 0, 0, 6, [Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42], [Math.sin(a) * 0.5, 1.15, -0.25 + Math.cos(a) * 0.5]); }
  for (const [x, z, h, a, b] of [[1.1, 0.3, 4.4, 0.25, -0.75], [-1.2, 0.1, 4.6, 0.1, 0.75], [0.2, -1.4, 4.7, -0.7, -0.1], [-0.1, 0.9, 4.9, 0.6, 0]]) k.cyl(0.1, 0.24, 3, '#7a6552', 0, 0, 0, 7, [a, 0, b], [x * 0.75, h - 0.6, z * 0.75 - 0.2]);
  [[0, 6.9, -0.2, 1.7], [1.7, 5.9, 0.4, 1.45], [-1.8, 6.1, 0.2, 1.5], [0.5, 5.8, -1.9, 1.4], [-0.3, 5.7, 1.7, 1.35], [1.2, 7.4, -1, 1.2], [-1.2, 7.5, -0.7, 1.25], [2.5, 6.6, -0.9, 0.95], [-2.6, 5.6, -0.8, 1], [0.6, 8.1, 0.2, 1]].forEach(([x, y, z, r], n) => k.ball(r, ['#5d8f3f', '#4c7d36', '#6a9a48'][n % 3], x, y, z, [1, 0.78, 1], 9));
  for (let n = 0; n < 15; n++) k.ring(0.5 - n * 0.006, 0.011, ['#c3262c', '#f7f2e4', '#e8b52c'][n % 3], 0, 1.35 + n * 0.05, -0.25, [Math.PI / 2 + Math.sin(n * 2.3) * 0.07, 0, 0]);
  k.box(0.9, 0.12, 0.7, '#a8392f', 0, 0.74, 1.05).box(0.74, 0.75, 0.55, '#f7f2e4', 0, 1.15, 1).prism([[-0.45, 0], [0, 0.42], [0.45, 0]], 0.62, '#a8392f', 0, 1.52, 1).box(0.4, 0.48, 0.02, '#4a2418', 0, 1.08, 1.285).stamp(trident(1.25), 0.72, 0.68, 1.1);
  k.lathe([[0.02, 0], [0.13, 0.05], [0.2, 0.16], [0.16, 0.3], [0.1, 0.34], [0.13, 0.4]], '#a8492c', -0.95, 2.75, 0.75, 10);
  for (const s of [-1, 1]) k.cyl(0.008, 0.008, 1.5, '#d8c9a0', 0, 0, 0, 4, [0, 0, s * 0.09], [-0.95 + s * 0.06, 3.85, 0.75]);
  for (let n = 0; n < 9; n++) { const a = -1.2 + n * 0.3; k.lathe([[0.03, 0], [0.065, 0.035]], '#a8492c', Math.sin(a) * 1.78, 0.69, Math.cos(a) * 1.78, 7); if (Math.abs(n - 4) > 1) f.lamp(Math.sin(a) * 1.78, 0.75, Math.cos(a) * 1.78, 0.035, '#ffb347'); }
  k.stamp(pennant(2.3, 0.12, 0.5), -1.35, 0.6, -0.9).stamp(pennant(2.7, 0.08, 1.6, '#ee7a1d'), -1.2, 0.6, -1.1);
  f.lamp(0, 1, 1.32, 0.06, '#ffb347').post(0, 0, 2.05);
  f.souls.push({ x: 1.35, z: 1.42, turn: Math.PI + 0.75, seed: 161, pose: 'sit', seatY: 0.66, act: 'count', look: { woman: false, wear: 'dhoti', over: 'shawl', accent: '#8f7a5a', head: 'gamcha', neck: 'mala', face: 'beard' } });
  f.bare.push([-3.4, -3.4, 3.4, 4.5]);
  f.place('shrine 2', 420);
  return f;
}
/** Rautara Chowk: a flat-roofed cell in blue and white tiles with a red cloth, a folding grille and a row of bells. */
function tiled(play: Play): Frame {
  const f = beside(play, -162.6, -1297.4);
  const k = f.kit;
  const [A, W, R, Y] = ['#4d8fc4', '#eef4f7', '#c0202c', '#f0c040'];
  k.box(3, 0.9, 1.9, '#8f979c', 0, -0.05, 0).box(2.6, 2.2, 0.14, W, 0, 1.5, -0.62).box(2.6, 0.7, 1.35, W, 0, 2.7, 0);
  for (const x of [-1.05, 1.05]) k.box(0.5, 2.2, 1.35, W, x, 1.5, 0);
  for (let y = 0; y < 9; y++) for (const x of [-1.17, -0.93, 0.93, 1.17]) if ((y + Math.round(x * 4)) % 2) k.box(0.235, 0.28, 0.02, A, x, 0.56 + y * 0.29, 0.68);
  for (let y = 0; y < 9; y++) for (const s of [-1, 1]) for (let z = 0; z < 4; z++) if ((y + z) % 2) k.box(0.02, 0.28, 0.3, A, s * 1.305, 0.56 + y * 0.29, -0.48 + z * 0.32);
  k.box(1.6, 1.8, 0.05, '#7d1420', 0, 1.3, -0.5).box(1.3, 0.5, 0.5, W, 0, 0.65, -0.25).box(1.36, 0.06, 0.56, Y, 0, 0.92, -0.25);
  k.box(2.9, 0.16, 1.75, A, 0, 3.12, 0.05).box(3, 0.07, 1.85, W, 0, 3.23, 0.05);
  for (let n = 0; n < 9; n++) { const x = -0.72 + n * 0.18; k.box(0.02, 1.85, 0.02, '#2f6a4c', x, 1.32, 0.6); if (n < 8) for (const [y, s] of [[0.75, 1], [1.35, -1], [1.95, 1]]) k.box(0.018, 0.36, 0.016, '#3f8a64', 0, 0, 0, [0, 0, s * 0.55], [x + 0.09, y, 0.6]); }
  for (let n = 0; n < 7; n++) { const x = -1.02 + n * 0.34; k.prism([[-0.18, 0], [0.18, 0], [0.12, -0.34], [0, -0.44], [-0.12, -0.34]], 0.03, n % 2 ? '#d8303a' : R, x, 2.86, 0.72).box(0.3, 0.035, 0.035, Y, x, 2.85, 0.73).ball(0.03, Y, x, 2.4, 0.73, undefined, 5); }
  k.box(2.1, 0.05, 0.05, '#3a3430', 0, 2.32, 1.15);
  for (const s of [-1, 1]) { k.cyl(0.03, 0.03, 2.9, '#3a3430', s * 1.35, 1.45, 1.5, 6).box(0.04, 0.04, 0.9, '#3a3430', s * 1.02, 2.32, 0.75); f.post(s * 1.35, 1.5, 0.06); }
  k.box(3.2, 0.04, 1.5, '#b9c2c6', 0, 0, 0, [0.13, 0, 0], [0, 3.02, 1.25]).box(2.1, 0.44, 0.04, '#3a3430', 0, 3.02, 1.98);
  for (const x of [-0.8, -0.4, 0.4, 0.8]) k.stamp(bell(0.08), x, 2.3, 1.15);
  ringer(f, 0, 2.3, 1.15, 0.11, [0, 1.5]);
  k.stamp(flowers(0.16, 1), -0.35, 0.95, -0.25).stamp(flowers(0.14, 3), 0.35, 0.95, -0.25);
  f.sign(2, 0.38, 0, 3.02, 2.01, words(R, '#ffe9a8', 'जय माता दी', '', '#ffe9a8'));
  f.solid(-1.5, -0.95, 1.5, 0.95);
  f.lamp(0, 2.2, 0.2, 0.08, '#fff0c8').lamp(-0.2, 1, -0.1, 0.035, '#ffb347').lamp(0.2, 1, -0.1, 0.035, '#ffb347').string([[-1.45, 3.12, 0.98], [1.45, 3.12, 0.98]], ['#5ad0ff', '#ff5ab0', '#ffe25a'], 0.15, 0, 0.035).string([[-1.33, 0.5, 0.7], [-1.33, 3, 0.7]], ['#5ad0ff', '#ff5ab0', '#ffe25a'], 0.16, 0, 0.035).string([[1.33, 0.5, 0.7], [1.33, 3, 0.7]], ['#5ad0ff', '#ff5ab0', '#ffe25a'], 0.16, 0, 0.035);
  f.bare.push([-3, -2.5, 3, 5]);
  f.place('shrine 3', 420);
  return f;
}
