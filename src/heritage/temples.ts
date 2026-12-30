import * as THREE from 'three';
import { Kit, type V3 } from '../models';
import type { Play } from '../play';
import { pave } from './college';
import { along, Frame, House, words, type P2 } from './frame';
import { arch, bell, hoop, kalash, kiosk, loft, melon, pane, pennant, tower, trident } from './shapes';

const [WHITE, RED, SOFT] = ['#f4f0e8', '#b3202c', '#d9d2c4'];

/** A bell the player can ring with E: it swings and sounds. */
export function ringer(f: Frame, x: number, y: number, z: number, r: number, reach: P2): void {
  const { play } = f;
  const b = new THREE.Group().add(bell(r).cyl(0.012, 0.012, 0.5, '#6d6a62', 0, 0.22, 0, 5).mesh());
  b.position.set(x, y, z);
  f.group.add(b);
  let swing = 0;
  let t = 0;
  f.ticks.push((dt) => { if (swing < 0.004) return; t += dt; swing *= 1 - Math.min(1, dt * 0.9); b.rotation.x = Math.sin(t * 5.5) * swing; });
  const [wx, wz] = f.world(...reach);
  play.uses.add({
    x: wx, z: wz, r: 1.1, en: 'Ring the bell', hi: 'घंटी बजाइए', run: () => play.act(async (s) => {
      await s.go('me', wx, wz);
      await s.face('me', ...f.world(x, z));
      play.me.human.act('ring', 1.7);
      for (let i = 0; i < 2; i++) {
        await s.wait(0.55);
        swing = 0.5;
        play.tone([740, 1110, 1865], 1.7, 0.045, 'sine');
      }
      await s.wait(0.5);
      play.me.human.act('pray', 1.4);
      await s.wait(1.3);
    }),
  });
}

/** A basket heaped with marigolds. */
export const flowers = (r: number, seed = 1): Kit => {
  const k = new Kit().lathe([[r * 0.7, 0], [r, 0.16], [r * 1.05, 0.2]], '#a9793f', 0, 0, 0, 12);
  for (let i = 0; i < 16; i++) { const a = i * 2.4 + seed; const q = r * 0.85 * Math.sqrt(i / 16); k.ball(0.075, ['#f0a020', '#e2761b', '#f4c430', '#c2263a'][(i + seed) % 4], Math.sin(a) * q, 0.22 + (1 - q / r) * 0.1, Math.cos(a) * q, undefined, 5); }
  return k;
};

/** Maa Vaishnavi Durga Mandir, Bhatdiha-Sarkanda, after photographs of the real one. */
export function vaishnavi(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[11905], 0.85);
  const k = f.kit;
  const g = f.low(0, 3);
  f.walls(5.2, WHITE).roof(5.2, 0.18, '#cbc3b4').band(-1.7, 1.45, 0.06, RED).band(4.95, 0.26, 0.2, RED).band(5.21, 0.5, 0.05, WHITE).band(5.71, 0.12, 0.1, RED);
  for (const i of [0, 2]) f.row(i, 5, 2.3, pane({ w: 0.9, h: 1.3, frame: RED, arch: true, bars: '#d8d2c4' }), 2);

  k.prism(arch(6.4, 5.5, 1.95, 2.15, 2.05), 0.3, WHITE, 0, 0, 1.72).prism(hoop(1.95, 2.15, 0.17, 2.05), 0.12, RED, 0, 0, 1.9).box(6.4, 1.6, 1.68, SOFT, 0, -0.82, 1.04).box(6.4, 0.16, 1.7, WHITE, 0, 4.7, 1.0);
  for (const s of [-1, 1]) k.box(0.17, 2.15, 0.12, RED, s * 2.035, 1.075, 1.9).box(1.05, 0.5, 0.06, RED, s * 2.65, 0.25, 1.89).box(0.2, 5, 1.5, WHITE, s * 3.1, 2.5, 1.0).box(0.98, 4.3, 0.05, '#6b1f22', s * 1.45, 2.15, 0.25);
  k.box(1.94, 2, 0.05, '#6b1f22', 0, 3.3, 0.25);
  for (let x = -1.9; x <= 1.9; x += 0.19) { const lo = Math.abs(x) < 1.02 ? 2.36 : 0; k.box(0.03, 4.15 - lo, 0.03, '#c0573f', x, lo + (4.15 - lo) / 2, 0.36); }
  for (const y of [0.5, 1.3, 2.5, 3.3]) for (const s of y < 2.3 ? [-1, 1] : [0]) k.box(s ? 0.95 : 3.8, 0.04, 0.05, '#c0573f', s * 1.45, y, 0.37);
  f.door('#8f2a26', '#7a2a24', (w, h) => { const d = new Kit().box(w - 0.02, 0.06, 0.05, '#c0573f', w / 2, 0.06, 0).box(w - 0.02, 0.06, 0.05, '#c0573f', w / 2, h - 0.08, 0); for (let x = 0.05; x < w; x += 0.12) d.box(0.025, h - 0.1, 0.03, '#c0573f', x, h / 2, 0); for (let y = 0.3; y < h - 0.2; y += 0.24) for (const s of [-1, 1]) d.box(w * 1.02, 0.018, 0.02, '#a8452f', 0, 0, 0, [0, 0, s * 0.27], [w / 2, y, 0.02]); return d; });
  f.fence([[-3.1, 0.2], [-3.1, 1.85], [-1.98, 1.85]]).fence([[-1.98, 1.85], [-1.98, 1.6]]).fence([[1.98, 1.6], [1.98, 1.85], [3.1, 1.85]]);
  f.deck([[-3.2, 0.1], [3.2, 0.1], [3.2, 1.88], [-3.2, 1.88]], 0);
  const deep = f.stairs(-2.7, 1.9, 1.88, '#b98f7c', '#a9705f');
  for (const x of [-2.75, 1.95]) {
    for (let i = 0; i <= 4; i++) { const t = i / 4; k.cyl(0.025, 0.025, 1, '#c9ccd0', x, 0.45 + g * t, 1.9 + deep * t, 6); }
    k.tube([[x, 0.95, 1.9], [x, 0.95 + g * 0.5, 1.9 + deep * 0.5], [x, 0.95 + g, 1.9 + deep]], 0.03, '#d6d9dc').tube([[x, 0.55, 1.9], [x, 0.55 + g * 0.5, 1.9 + deep * 0.5], [x, 0.55 + g, 1.9 + deep]], 0.02, '#d6d9dc');
    f.fence([[x, 1.9], [x, 1.9 + deep]], 0.05);
  }
  f.sign(3.6, 0.62, 0, 4.86, 1.9, (c, w, h) => { c.fillStyle = '#f7f3ea'; c.fillRect(0, 0, w, h); along(c, 'माँ वैष्णवी दुर्गा मंदिर', h * 0.62, '#b3202c', () => h * 0.56, w, w * 0.92); });

  k.add(new THREE.CylinderGeometry(3.5, 3.4, 0.34, 28).scale(1, 1, 0.42), RED, -0.2, 5.6, 1.5).add(new THREE.CylinderGeometry(3.62, 3.55, 0.09, 28).scale(1, 1, 0.42), WHITE, -0.2, 5.81, 1.5);
  k.prism(arch(3.5, 2.5, 1.25, 0.65, 1.25), 0.25, WHITE, -0.2, 5.8, 0.9).prism(hoop(1.25, 0.65, 0.1, 1.25), 0.06, RED, -0.2, 5.8, 1.05).box(3.4, 2.3, 0.06, '#2a3f7a', -0.2, 6.95, 0.5).box(3.5, 2.5, 2.6, WHITE, -0.2, 7.05, -0.85).box(3.8, 0.14, 3.4, RED, -0.2, 8.36, -0.7);
  for (let i = -4; i <= 4; i++) k.box(0.05, 1.1 - Math.abs(i) * 0.05, 0.04, '#e8b13a', 0, 0.75, 0, [0, 0, -i * 0.17], [-0.2, 6.35, 0.62]);
  const small = kiosk(1.55, 2.05, { wall: WHITE, trim: RED, dome: '#e9e6df', tip: RED, back: '#4a78b8' });
  for (const x of [-2.75, 2.35]) k.box(1.8, 0.4, 1.8, WHITE, x, 5.9, 0.6).stamp(small, x, 6.1, 0.6);

  for (const [x, z, h, tip] of [[-2.5, -2.9, 8.9, RED], [-0.1, -4.2, 9.7, '#26222a'], [2.3, -2.9, 9.1, RED]] as [number, number, number, string][]) {
    k.box(1.75, h - 5.2, 1.75, WHITE, x, (h + 5.2) / 2, z).box(1.95, 0.13, 1.95, RED, x, h - 1.2, z).box(1.95, 0.13, 1.95, RED, x, h, z).stamp(kiosk(1.7, 1.75, { wall: WHITE, trim: RED, dome: '#efece5', tip, back: tip === RED ? '#4a78b8' : '#8a2f3a' }, 16), x, h, z);
    for (const s of [-1, 1]) k.lathe([[0.1, 0], [0.13, 0.12], [0.05, 0.22], [0.09, 0.34], [0.001, 0.8]], RED, x + s * 0.86, h + 0.05, z + 0.86, 6);
  }

  k.box(2.7, 0.24, 0.9, RED, -4.5, 3.9, 0.55).box(2.7, 1.6, 0.5, SOFT, -4.5, -0.82, 0.45).prism(arch(2.6, 3.85, 0.85, 1.5, 0.9, 5), 0.2, WHITE, -4.48, 0, 0.62).box(2.3, 3.2, 0.05, '#e59aa8', -4.48, 1.6, 0.26);
  for (const s of [-1, 1]) k.box(0.36, 1.5, 0.26, '#d8697c', -4.48 + s * 1.08, 0.75, 0.64).box(0.44, 0.12, 0.32, RED, -4.48 + s * 1.08, 1.52, 0.64);
  k.stamp(kiosk(1.85, 2, { wall: WHITE, trim: RED, dome: '#e4e1d9', tip: RED, back: '#c9503f' }), -4.55, 5.3, -0.9);
  f.solid(-5.8, 0.2, -3.2, 0.78);

  const [bx, bz, R] = [4.35, 0.5, 2.5];
  const drum = (r0: number, r1: number, h: number, y: number, c: string, open = true): unknown => k.add(open ? new THREE.CylinderGeometry(r1, r0, h, 30, 1, true, -1.72, 3.44) : new THREE.CylinderGeometry(r1, r0, h, 30), c, bx, y + h / 2, bz);
  drum(R, R, 4.2 - g, g - 0.2, WHITE);
  drum(R + 0.05, R + 0.05, 1.1, g - 0.2, RED);
  drum(R + 0.14, R + 0.14, 0.24, 3.95, RED);
  drum(R + 0.35, 1.5, 1.05, 4.18, '#ded8cb', false);
  drum(R + 0.35, R + 0.35, 0.12, 4.08, WHITE, false);
  drum(1.52, 1.45, 1.05, 5.15, WHITE, false);
  for (let i = 0; i < 20; i++) k.box(0.1, 0.95, 0.04, RED, 0, 0, 1.52, [0, (i / 20) * Math.PI * 2, 0], [bx, 5.68, bz]);
  drum(1.66, 1.66, 0.14, 6.18, RED, false);
  k.add(loft(melon(12, 0.1), [[1.42, 0], [1.2, 1], [0.92, 2.1], [0.62, 3.2], [0.36, 4.1], [0.3, 4.3]]), '#f0ece3', bx, 6.32, bz).cyl(0.42, 0.34, 0.16, RED, bx, 10.68, bz, 14).stamp(kalash(RED, 0.75, 4), bx, 10.74, bz).stamp(trident(1.3, '#26222a'), bx, 11.4, bz, 0.4);
  k.add(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12), '#1c1a1a', 0, 0, 0, [Math.PI / 2, 0.35, 0], [bx + Math.sin(0.35) * R, 2.6, bz + Math.cos(0.35) * R]);
  f.fence(Array.from({ length: 13 }, (_, i): P2 => { const a = -1.75 + (i / 12) * 3.5; return [bx + Math.sin(a) * R, bz + Math.cos(a) * R]; }), 0.06);

  const [hx, hz] = [5.1, 6.4];
  const o = '#e8641f';
  k.box(1.7, 1.3, 1.5, WHITE, hx, g + 0.65, hz).box(1.8, 0.14, 1.6, RED, hx, g + 1.3, hz).box(1.76, 0.3, 1.56, RED, hx, g + 0.15, hz);
  const s = new Kit();
  for (const e of [-1, 1]) s.cyl(0.17, 0.13, 0.72, o, e * 0.21, 0.38, 0, 10).ball(0.15, o, e * 0.21, 0.06, 0.08, [1, 0.6, 1.5]).ball(0.2, o, e * 0.5, 2, 0).ball(0.1, '#e8b13a', e * 0.5, 2.1, 0);
  s.cyl(0.4, 0.3, 0.6, '#c22a26', 0, 0.98, 0, 12).box(0.22, 0.62, 0.06, '#e8b13a', 0, 0.86, 0.3).cyl(0.37, 0.32, 0.72, o, 0, 1.62, 0, 12).cyl(0.13, 0.15, 0.2, o, 0, 2.15, 0).ball(0.24, o, 0, 2.38, 0, [1, 1.12, 1], 12).cyl(0.04, 0.27, 0.42, '#e8b13a', 0, 2.74, 0, 12).ball(0.07, RED, 0, 2.98, 0);
  s.cyl(0.11, 0.09, 0.66, o, 0, 0, 0, 8, [0, 0, 0.35], [-0.62, 1.72, 0.05]).cyl(0.09, 0.08, 0.6, o, 0, 0, 0, 8, [-1.35, 0, 0.2], [-0.72, 1.48, 0.3]).cyl(0.11, 0.09, 0.6, o, 0, 0, 0, 8, [0, 0, -0.5], [0.66, 1.78, 0]).cyl(0.09, 0.08, 0.6, o, 0, 0, 0, 8, [0, 0, 2.7], [0.74, 1.86, 0.1]);
  s.cyl(0.035, 0.035, 1.2, '#d9a92f', 0.6, 2.5, 0.12, 8).ball(0.3, '#e8b13a', 0.6, 3.2, 0.12, [1, 1.05, 1], 12).cyl(0.02, 0.1, 0.2, '#e8b13a', 0.6, 3.58, 0.12, 8).ring(0.34, 0.035, '#f0a020', 0, 1.86, 0.14, [1.25, 0, 0]).tube([[0, 1.1, -0.3], [-0.5, 1.2, -0.7], [-0.75, 1.9, -0.6], [-0.5, 2.6, -0.45], [-0.75, 2.9, -0.4]], 0.05, o, 6);
  k.stamp(s, hx, g + 1.37, hz, 0, 0.95);
  f.solid(hx - 0.9, hz - 0.8, hx + 0.9, hz + 0.8);
  for (const [x, w] of [[3.95, 1.5], [5.55, 1.5]]) { k.box(w, 1.5, 0.05, '#a8452f', x, g + 0.95, 8.3).box(w, 0.07, 0.09, '#7a2f22', x, g + 1.72, 8.3).box(w, 0.34, 0.07, '#5b221a', x, g + 0.32, 8.3); for (let i = 0; i < 7; i++) k.box(0.02, 0.34, 0.08, '#c98a72', x - w / 2 + 0.1 + i * 0.21, g + 0.32, 8.3); }
  for (const x of [3.1, 6.55]) k.box(0.36, 2.2, 0.36, '#d5cdbd', x, g + 1.1, 8.3).box(0.46, 0.12, 0.46, '#b9b0a0', x, g + 2.22, 8.3);
  f.fence([[2.95, 8.3], [6.9, 8.3]], 0.15).fence([[3, 8.3], [3, 7.2]], 0.1);
  [[7.6, 0.06, 0.4], [6.8, 0.1, 2.1], [8.3, 0.04, 3.4], [7.2, 0.09, 4.6], [6.4, 0.12, 5.6], [7.9, 0.07, 1.2], [6, 0.05, 2.9]].forEach(([h, lean, turn], i) => k.stamp(pennant(h, lean, turn, i % 3 ? '#d9301f' : '#ee5a24'), 3.35 + (i % 4) * 0.22, g, 4.6 + Math.floor(i / 4) * 0.35 + (i % 2) * 0.2));
  f.post(3.7, 4.8, 0.42);

  for (const [x, z, n] of [[-4.1, 4.6, 1], [-4.75, 4.45, 2], [-4.45, 5.1, 3]]) k.stamp(flowers(0.3, n), x, f.low(x, z), z);
  k.box(1.9, 0.04, 1.5, '#7a8a4a', -4.5, f.low(-4.5, 4.8) + 0.03, 4.8);
  f.post(-4.45, 4.75, 0.5, -0.4);
  f.souls.push({ x: -4.5, z: 4.05, turn: Math.PI, seed: 71, pose: 'floor', act: 'count', look: { woman: true, wear: 'saree', over: 'shawl', head: 'pallu', low: '#7a3f6d' } });
  f.souls.push({ x: -1.5, z: 6.2, seed: 72, act: 'sweep', way: [[-2.6, 5.4], [1.6, 5.6], [1.2, 7.4], [-2.8, 7.2]], pace: 0.25, look: { woman: false, wear: 'dhoti', over: 'shawl', accent: '#d97a34', head: 'bare', neck: 'mala' }, hold: () => new Kit().cyl(0.02, 0.03, 0.5, '#c9a86a', 0, -0.2, 0, 6).cyl(0.03, 0.11, 0.6, '#b98f4a', 0, -0.68, 0, 7).mesh() });
  ringer(f, 0, 3.3, 1.1, 0.17, [0, 1.35]);

  const c = ['#ffd27a', '#ffb347', '#fff0c0'];
  f.string(hoop(2.1, 2.15, 0, 2.2, 18).slice(0, 19).map(([x, y]): V3 => [x, y, 2]), ['#ff4a3a', '#ffd27a'], 0.2, 0, 0.09).string(hoop(1.86, 2.15, 0, 1.96, 18).slice(0, 19).map(([x, y]): V3 => [x, y, 2]), ['#fff6dc'], 0.2, 0, 0.06);
  for (const x of [-3.05, 2.75]) for (const [r, tones] of [[0.52, ['#59c8ff', '#ffffff']], [0.36, ['#ff4a3a']], [0.18, ['#ffd257']]] as [number, string[]][]) f.string(Array.from({ length: 13 }, (_, i): V3 => [x + Math.sin((i / 12) * Math.PI * 2) * r, 1.75 + Math.cos((i / 12) * Math.PI * 2) * r, 1.98]), tones, 0.15, 0, 0.055);
  f.string([-3.4, -2.2, -1, 0.2, 1.4, 2.6].map((x): V3 => [x, 5.45, 1.55 + 1.45 * Math.sqrt(Math.max(0, 1 - ((x + 0.2) / 3.5) ** 2))]), ['#ffb347', '#ffd27a'], 0.16, 0.32, 0.085);
  for (let i = 0; i < 15; i++) { const x = -3.3 + i * 0.44; const top = Math.abs(x) < 2.2 ? 2.15 + 2.2 * Math.sqrt(1 - (x / 2.25) ** 2) + 0.35 : 2.5 + (i % 3) * 0.45; if (Math.abs(x) > 1.5) f.string([[x, 5.15, 1.98], [x, top, 1.98]], c, 0.24, 0, 0.075); }
  for (const [x, y, z] of [[-2.75, 6.1, 0.6], [2.35, 6.1, 0.6]]) for (const e of [-1, 1]) f.string([[x + e * 0.82, y, z + 0.84], [x + e * 0.82, y + 2.1, z + 0.84], [x + e * 0.35, y + 3.1, z + 0.45], [x, y + 3.5, z]], ['#3ce07a', '#ffffff'], 0.17, 0, 0.09);
  for (const [x, z, h, a] of [[-2.5, -2.9, 8.9, '#3ce07a'], [-0.1, -4.2, 9.7, '#ff4a3a'], [2.3, -2.9, 9.1, '#3ce07a']] as [number, number, number, string][]) for (const e of [-1, 1]) f.string([[x + e * 0.95, h - 1.2, z + 0.98], [x + e * 0.95, h + 1.85, z + 0.98], [x + e * 0.45, h + 2.9, z + 0.5], [x, h + 3.7, z]], [a, '#fff0c0'], 0.18, 0, 0.09);
  for (let i = 0; i < 9; i++) { const a = -1.5 + (i / 8) * 3; f.string([[bx + Math.sin(a) * 2.6, 4, bz + Math.cos(a) * 2.6], [bx + Math.sin(a) * 2.56, 1.6 + (i % 2) * 0.7, bz + Math.cos(a) * 2.56]], c, 0.24, 0, 0.08); }
  for (const y of [4.02, 4.3]) f.string(Array.from({ length: 15 }, (_, i): V3 => { const a = -1.75 + (i / 14) * 3.5; return [bx + Math.sin(a) * 2.98, y, bz + Math.cos(a) * 2.98]; }), ['#ff9a2e', '#ffc04a'], 0.17, 0, 0.09);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; f.string([[bx + Math.sin(a) * 1.42, 6.4, bz + Math.cos(a) * 1.42], [bx + Math.sin(a) * 0.4, 10.6, bz + Math.cos(a) * 0.4]], ['#3ce07a', '#b8ffd0'], 0.2, 0, 0.1); }
  f.bulbs[0].box(3.3, 2.2, 0.02, '#3566d8', -0.2, 6.95, 0.54);
  f.yard = 19;
  f.lamp(-3.0, 4.4, 2.05, 0.13, '#ffffff').lamp(2.0, 5, 3.2, 0.13, '#fff3d0');
  f.finish(1200);
  return [f, gate(play)];
}

/** The way from the street to the temple, between the real houses. */
const LANE: P2[] = [[-141, 2819], [-129, 2831], [-126, 2831], [-119, 2835], [-112.5, 2837.5], [-109.5, 2840.5], [-109.5, 2846.5], [-98, 2858], [-98, 2879.5], [-104, 2893.5], [-108.5, 2898.6], [-110.4, 2902.9]];

/** The black arch over the lane mouth with its lettering in gold and white. */
function gate(play: Play): Frame {
  const { world } = play;
  const n = world.nearest(LANE[0][0], LANE[0][1]);
  const [ux, uz] = [(LANE[1][0] - LANE[0][0]) / Math.hypot(LANE[1][0] - LANE[0][0], LANE[1][1] - LANE[0][1]), (LANE[1][1] - LANE[0][1]) / Math.hypot(LANE[1][0] - LANE[0][0], LANE[1][1] - LANE[0][1])];
  const back = (n ? n.road.w / 2 : 2.6) + 2.6;
  const [x, z] = [(n?.x ?? LANE[0][0]) + ux * back, (n?.z ?? LANE[0][1]) + uz * back];
  const f = new Frame(play, x, world.ground(x, z), z, Math.atan2(-ux, -uz));
  const k = f.kit;
  const curve = (px: number): number => 7.05 - 0.072 * px * px;
  const top: P2[] = Array.from({ length: 11 }, (_, i): P2 => [i * 0.3, curve(i * 0.3)]);
  const low: P2[] = Array.from({ length: 10 }, (_, i): P2 => [2.7 - i * 0.3, curve(2.7 - i * 0.3) - 1.02]);
  const half: P2[] = [...top, [3.7, 6.4], [3.7, 5.98], [4.6, 5.98], [4.6, 5.55], [5.5, 5.55], [5.68, 5.45], [5.75, 5.3], [5.68, 5.14], [5.5, 5.05], [3.05, 5.05], [3.05, 5.42], ...low];
  k.prism([...half, ...half.slice(1, -1).reverse().map(([a, b]): P2 => [-a, b])], 0.55, '#23242a', 0, 0, 0);
  for (const s of [-1, 1]) k.box(1.5, 0.06, 0.62, '#3a3c44', s * 5, 5.58, 0).box(0.9, 0.06, 0.62, '#3a3c44', s * 4.15, 6.01, 0);
  for (const s of [-1, 1]) {
    const low = f.low(s * 4.1, 0);
    k.box(2.05, 0.7 - low, 1.25, WHITE, s * 4.1, (0.7 + low) / 2, 0).box(2.12, 0.2, 1.32, RED, s * 4.1, 0.55, 0).box(2.12, 0.28, 1.32, RED, s * 4.1, low + 0.16, 0);
    k.box(1.8, 0.75, 1.0, WHITE, s * 4.1, 1.07, 0).box(1.9, 0.12, 1.1, RED, s * 4.1, 1.5, 0).box(1.35, 0.36, 1.06, '#e3b341', s * 4.1, 1.08, 0);
    for (const e of [-0.2, 0.2]) for (const d of [-1, 1]) k.add(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10), '#2a211b', 0, 0, 0, [Math.PI / 2, 0, 0], [s * 4.1 + e, 1.08, d * 0.54]);
    for (const e of [-0.46, 0.46]) {
      k.box(0.78, 0.22, 0.78, WHITE, s * 4.1 + e, 1.67, 0).box(0.66, 0.1, 0.66, RED, s * 4.1 + e, 1.83, 0);
      k.lathe([[0.3, 0], [0.22, 0.12], [0.19, 0.2], [0.19, 0.32]], RED, s * 4.1 + e, 1.88, 0, 16).lathe([[0.2, 0], [0.31, 0.16], [0.33, 0.42], [0.3, 0.9], [0.23, 1.7], [0.2, 2.35]], WHITE, s * 4.1 + e, 2.18, 0, 16).lathe([[0.24, 0], [0.24, 0.1]], RED, s * 4.1 + e, 2.2, 0, 16);
      k.box(0.5, 0.12, 0.5, '#e3b341', s * 4.1 + e, 4.6, 0).box(0.58, 0.12, 0.58, WHITE, s * 4.1 + e, 4.72, 0).box(0.68, 0.3, 0.6, '#d9d2c4', s * 4.1 + e, 4.92, 0);
    }
    f.solid(s * 4.1 - 1.03, -0.64, s * 4.1 + 1.03, 0.64);
    f.lamp(s * 4.1, 5.0, 0.42, 0.1).lamp(s * 4.1, 5.0, -0.42, 0.1);
  }
  const text = (g: CanvasRenderingContext2D, w: number): void => {
    const m = w / 6.4;
    const at = (drop: number) => (px: number): number => (7.2 - drop - curve(px / m - 3.2)) * m;
    g.strokeStyle = '#f2ead2';
    g.lineWidth = 4;
    g.beginPath();
    for (let px = m * 0.45; px <= w - m * 0.45; px += 8) g.lineTo(px, at(-0.64)(px));
    g.stroke();
    along(g, 'श्री श्री १०८ माँ वैष्णवी दुर्गा पूजा सेवा समिति', m * 0.45, '#f0c652', at(-0.36), w, w * 0.88);
    along(g, 'राजराजेश्वर नगर, भतडीहा, सरकण्डा, गोड्डा आपका हार्दिक अभिनन्दन करती है', m * 0.25, '#f6efd9', at(-0.82), w, w * 0.86);
  };
  f.sign(6.4, 1.75, 0, 7.2 - 0.875, 0.29, text, 0, 1024, true);
  f.sign(6.4, 1.75, 0, 7.2 - 0.875, -0.29, text, Math.PI, 1024, true);
  f.string(Array.from({ length: 13 }, (_, i): V3 => { const q = -3 + i * 0.5; return [q, curve(q) + 0.06, 0.24]; }), ['#ffd27a', '#ff5a3a', '#7affa0'], 0.24);
  f.bare.push([-7, -3, 7, 9]);
  f.place('temple gate');
  pave(play, LANE, 3.2, ['#b0a286', '#a99b80', '#b7aa90']);
  return f;
}

/** A round spire of upright ribs that draws in towards the top, with coloured bands around it. */
function ribbed(W: number, H: number, body: string, stripe: string, gold: string, bands = 7): Kit {
  const k = new Kit();
  const s = (t: number): number => W * (1 - 0.74 * Math.pow(t, 1.7));
  const around = melon(16, 0.13, 5);
  k.add(loft(around, Array.from({ length: 15 }, (_, i): P2 => [s(i / 14), (H * i) / 14])), body);
  for (let i = 1; i <= bands; i++) { const y = i / (bands + 0.6); k.add(loft(around, [[s(y) * 0.99, H * y - 0.13], [s(y) * 1.035, H * y - 0.09], [s(y) * 1.035, H * y + 0.09], [s(y) * 0.985, H * y + 0.13]]), i % 2 ? stripe : '#b3202e'); }
  const top = s(1);
  k.cyl(top * 0.72, top * 0.95, 0.3, body, 0, H + 0.12, 0, 20).add(loft(melon(20, 0.12), ([[0.7, 0], [1.1, 0.14], [1.16, 0.28], [1.1, 0.42], [0.62, 0.54], [0.05, 0.58]] as P2[]).map(([q, y]): P2 => [q * top * 1.15, y * top * 1.3])), stripe, 0, H + 0.24, 0);
  return k.stamp(kalash(gold, top * 1.1), 0, H + 0.24 + top * 0.74, 0);
}

/** Ratneshwar Nath Mandir, Shivpur: two tall white ribbed spires with pink and red bands, a smaller orange one and pale violet halls, after press photographs of 2025. */
export function ratneshwar(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[33975], 0.3);
  const k = f.kit;
  const [W, S, G, V, O] = ['#f6f3ee', '#d4476a', '#d9a92f', '#d3cbe4', '#ec8a3c'];
  f.walls(3.7, V).roof(3.7, 0.2, '#d9d0be').band(-1.6, 1.55, 0.22, '#b3aa9a').band(-0.08, 0.1, 0.3, S).band(3.35, 0.14, 0.42, S).band(3.5, 0.1, 0.3, W).band(3.7, 0.55, 0.04, W).band(4.25, 0.1, 0.1, S);
  const pil = new Kit().box(0.36, 3.2, 0.14, '#f1e6cf', 0, 1.6, 0.06).box(0.46, 0.2, 0.2, S, 0, 0.12, 0.08).box(0.46, 0.18, 0.2, S, 0, 3.05, 0.08);
  const jali = pane({ w: 1, h: 1.2, frame: S, arch: true, bars: '#f1e6cf', dark: '#6b3a22' });
  for (let i = 0; i < 6; i++) jali.box(1, 0.02, 0.02, '#f1e6cf', 0, -0.5 + i * 0.2, 0.05);
  for (const i of [1, 3]) { f.row(i, 9, 0, pil, 0.5); f.row(i, 8, 1.7, jali, 1.65); }
  f.row(2, 4, 0, pil, 0.6);

  k.box(7, 0.8, 7, W, -1, 4.05, -5.6).box(7.3, 0.16, 7.3, S, -1, 4.5, -5.6).stamp(ribbed(3, 8.2, W, S, G), -1, 4.55, -5.6);
  k.box(2.7, 0.6, 2.7, O, 3.6, 3.95, -3.2).stamp(ribbed(1.15, 3.6, O, '#e06a8e', G, 5), 3.6, 4.25, -3.2);

  k.box(8.6, 0.9, 8.6, W, 0, 4.1, -14.9).box(8.9, 0.16, 8.9, S, 0, 4.6, -14.9).stamp(ribbed(3.75, 10.4, W, S, G), 0, 4.65, -14.9);
  k.cyl(0.03, 0.04, 3.2, '#b08a52', 0.9, 16.9, -14.9, 6).prism([[0, 0], [0, 1.1], [1.9, 0.55]], 0.02, '#ef7d1a', 0.94, 17.2, -14.9);
  for (const [x, z] of [[-4.7, -0.3], [4.7, -0.3]]) k.stamp(kiosk(1, 0.95, { wall: W, trim: S, dome: S, tip: G }, 10, 3), x, 4.3, z);

  k.box(10.2, 1.6, 1.25, '#b3aa9a', 0, -0.8, 0.82).box(10.5, 0.16, 2, S, 0, 3.12, 1).box(10.2, 0.3, 1.7, W, 0, 3.34, 0.95);
  const column = new Kit().box(0.52, 0.34, 0.52, S, 0, 0.17, 0).lathe([[0.24, 0], [0.2, 0.1], [0.19, 0.6], [0.25, 0.72], [0.19, 0.84], [0.17, 1.7], [0.24, 1.86], [0.17, 1.98], [0.28, 2.3]], W, 0, 0.34, 0, 14).box(0.62, 0.2, 0.62, S, 0, 2.74, 0).box(0.44, 0.24, 0.44, W, 0, 2.94, 0);
  for (const x of [-4.75, -1.75, 1.75, 4.75]) { k.stamp(column, x, 0, 1.05); f.post(x, 1.05, 0.26); }
  k.prism(arch(3.1, 1.15, 1.3, -0.1, 0.95, 5), 0.16, S, 0, 1.9, 1.05);
  for (const x of [-3.25, 3.25]) k.prism(arch(2.6, 0.95, 1.05, -0.1, 0.8, 3), 0.14, W, x, 2.1, 1.05).box(2.4, 0.5, 0.1, W, x, 0.25, 1.3).box(2.5, 0.08, 0.2, S, x, 0.54, 1.3);
  f.deck([[-5.1, 0.1], [5.1, 0.1], [5.1, 1.44], [-5.1, 1.44]], 0).fence([[-4.75, 1.3], [-1.75, 1.3]]).fence([[1.75, 1.3], [4.75, 1.3]]).fence([[-5.1, 0.2], [-5.1, 1.3]]).fence([[5.1, 0.2], [5.1, 1.3]]);
  f.stairs(-1.45, 1.45, 1.44, '#d8d0c0', '#c4baa7', 0, 0.27);
  f.door('#a8641f', '#7a4a22', (w, h) => { const d = new Kit().box(w - 0.02, h - 0.03, 0.05, '#8a5426', w / 2, h / 2, 0); for (let y = 0.25; y < h; y += 0.38) for (let x = 0.2; x < w; x += 0.26) d.ball(0.035, G, x, y, 0.03, [1, 1, 0.6], 5); return d.ring(0.07, 0.014, G, w - 0.13, h * 0.5, 0.05); });
  f.sign(4.2, 0.62, 0, 3.36, 1.82, words('#fff7e2', '#b3401c', 'रत्नेश्वर नाथ मंदिर, शिवपुर', 'Ratneshwar Nath Mandir, Shivpur', '#e58a2e'));

  const n = new Kit().box(1.5, 0.35, 0.85, '#e9e1d0', 0, 0.17, 0).ball(1, '#efe9dc', 0, 0.66, 0, [0.6, 0.31, 0.33], 12).ball(0.2, '#efe9dc', 0.3, 0.98, 0, [1, 0.9, 0.9]).cyl(0.13, 0.2, 0.4, '#efe9dc', 0, 0, 0, 9, [0, 0, -0.75], [0.62, 0.98, 0]).ball(0.17, '#efe9dc', 0.86, 1.16, 0, [1.25, 0.9, 0.85], 10);
  for (const s of [-1, 1]) n.cyl(0.01, 0.035, 0.24, '#5b4a3a', 0, 0, 0, 6, [s * 0.35, 0, 0], [0.8, 1.38, s * 0.12]).box(0.05, 0.05, 0.17, '#efe9dc', 0.72, 1.22, s * 0.2).cyl(0.07, 0.07, 0.6, '#efe9dc', 0, 0, 0, 7, [0, 0, 1.5], [0.4, 0.44, s * 0.27]);
  n.ring(0.24, 0.03, G, 0.55, 0.92, 0, [0, 1.57, 0]).box(0.7, 0.03, 0.7, '#c2263a', -0.05, 0.97, 0);
  k.stamp(n, -3.3, 0, 0.78, 0, 0.8);
  f.solid(-3.95, 0.45, -2.6, 1.12);
  k.box(0.7, 0.5, 0.7, W, 6.2, f.low(6.2, 0.6) + 0.25, 0.6).stamp(trident(3.4), 6.2, f.low(6.2, 0.6) + 0.5, 0.6);
  f.post(6.2, 0.6, 0.38);
  const bl = f.low(6.6, -2.4);
  for (const z of [-3.4, -1.4]) { k.box(0.2, 2.5, 0.2, S, 6.6, bl + 1.25, z).box(0.42, 0.2, 0.42, W, 6.6, bl + 0.1, z); f.post(6.6, z, 0.14); }
  k.box(0.22, 0.2, 2.6, S, 6.6, bl + 2.5, -2.4).stamp(kalash(G, 0.4), 6.6, bl + 2.6, -2.4);
  ringer(f, 6.6, bl + 2.4, -2.4, 0.26, [7.3, -2.4]);
  ringer(f, 0, 2.55, 0.75, 0.13, [0, 1.1]);
  f.souls.push({ x: 2.6, z: 0.8, turn: Math.PI, seed: 81, pose: 'floor', act: 'pray', look: { woman: false, wear: 'dhoti', over: 'shawl', accent: '#e58a2e', head: 'bare', neck: 'mala', face: 'beard' } });

  const warm = ['#ffb45a', '#ffe0a0'];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; f.string([0, 0.25, 0.5, 0.75, 1].map((t): V3 => { const q = 3.85 * (1 - 0.66 * Math.pow(t, 1.9)); return [Math.sin(a) * q, 4.8 + t * 9.6, -14.9 + Math.cos(a) * q]; }), warm, 0.4, 0, 0.06); }
  f.string([[-5.4, 3.5, 2.02], [5.4, 3.5, 2.02]], warm, 0.3).string([[-5.4, 4.35, 0.3], [-5.4, 4.35, -19.6]], warm, 0.5).string([[5.4, 4.35, 0.3], [5.4, 4.35, -19.6]], warm, 0.5);
  f.lamp(-1.75, 2.45, 1.4, 0.09).lamp(1.75, 2.45, 1.4, 0.09);
  f.finish(1400);
  return [f];
}

/** A roof whose four slopes and eaves are bowed like bent bamboo, as on old temples of this region. */
function bowed(w: number, d: number, rise: number, bow: number): THREE.BufferGeometry {
  const N = 12;
  const p: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= N; j++) {
      const [u, v] = [(i / N) * 2 - 1, (j / N) * 2 - 1];
      const m = Math.max(Math.abs(u), Math.abs(v));
      const o = m ? Math.min(Math.abs(u), Math.abs(v)) / m : 0;
      p.push((u * w) / 2, rise * (1 - Math.pow(m, 1.5)) + bow * m * (1 - o * o), (v * d) / 2);
      if (i && j) { const q = i * (N + 1) + j; ix.push(q, q - N - 1, q - N - 2, q, q - N - 2, q - 1); }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  if (flat.attributes.normal.getY(0) < 0) { g.setIndex(ix.flatMap((_, i) => (i % 3 ? [] : [ix[i], ix[i + 2], ix[i + 1]]))); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }
  return flat;
}

/** Badi Durga Mandir in the old town: small, turmeric yellow, under bowed roofs. Its real look is not known to us. */
export function badiDurga(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[14663], 0.32);
  const k = f.kit;
  const [Y, M, L] = ['#e3ad45', '#7d2230', '#efe6d2'];
  const [cx, cz, w, d] = [(f.left + f.right) / 2, -3.725, f.right - f.left, 7.85];
  f.walls(3.35, Y).band(-1.6, 1.62, 0.07, M).band(0.02, 0.09, 0.12, L);
  k.add(bowed(w + 0.9, d + 0.8, 1.7, 0.62), L, cx, 3.32, cz).add(bowed(w + 1.02, d + 0.92, 1.5, 0.62), M, cx, 3.2, cz).box(w - 0.1, 0.7, d - 0.2, Y, cx, 3.6, cz);
  k.box(2.5, 1.1, 3, Y, cx, 5, cz).add(bowed(3.3, 3.8, 1.25, 0.42), L, cx, 5.5, cz).add(bowed(3.42, 3.92, 1.05, 0.42), M, cx, 5.4, cz);
  for (const s of [-1, 1]) for (const z of [-0.8, 0, 0.8]) k.box(0.05, 0.5, 0.4, M, cx + s * 1.27, 5, cz + z);
  for (const z of [-1, 0, 1]) k.stamp(kalash('#c9942c', z ? 0.62 : 0.95), cx, z ? 6.62 : 6.7, cz + z * 1.05);
  k.stamp(pennant(3.6, 0.05, 0.3), cx + 0.35, 6, cz);

  k.box(w, 1.7, 1.45, '#9b5a48', cx, -0.85, 0.9);
  const post = new Kit().box(0.5, 0.2, 0.5, M, 0, 0.1, 0).lathe([[0.2, 0], [0.25, 0.1], [0.2, 0.22], [0.23, 0.7], [0.19, 1.15], [0.27, 1.32], [0.2, 1.4]], L, 0, 0.2, 0, 12).box(0.48, 0.18, 0.48, M, 0, 1.68, 0);
  const at = [f.left + 0.28, -1.12, 1.12, f.right - 0.28];
  for (const x of at) { k.stamp(post, x, 0, 1.36); f.post(x, 1.36, 0.24); }
  at.slice(1).forEach((x, i) => { const [a, b] = [at[i], x]; k.prism(arch(b - a, 1.2, (b - a) / 2 - 0.16, 0, 0.82, i === 1 ? 5 : 3), 0.24, i === 1 ? M : Y, (a + b) / 2, 1.76, 1.36); });
  k.add(bowed(w + 0.5, 1.9, 0.5, 0.42), L, cx, 2.92, 0.95).add(bowed(w + 0.6, 2, 0.42, 0.42), M, cx, 2.83, 0.95);
  f.deck([[f.left, 0.1], [f.right, 0.1], [f.right, 1.62], [f.left, 1.62]], 0).fence([[at[0], 1.36], [at[1], 1.36]]).fence([[at[2], 1.36], [at[3], 1.36]]).fence([[f.left, 0.2], [f.left, 1.4]]).fence([[f.right, 0.2], [f.right, 1.4]]);
  for (const [a, b] of [[at[0], at[1]], [at[2], at[3]]]) for (let x = a + 0.3; x < b - 0.2; x += 0.14) k.box(0.025, 1, 0.025, '#3f5a4a', x, 0.5, 1.36);
  f.stairs(-0.95, 0.95, 1.62, '#b98f7c', '#8f5242', 0, 0.28);
  const tile = new Kit().box(0.34, 0.34, 0.05, '#a8492c', 0, 0, 0.02).ring(0.1, 0.03, L, 0, 0, 0.05).ball(0.05, L, 0, 0, 0.05, [1, 1, 0.5], 6);
  for (const y of [2.25, 2.72]) f.row(1, 11, y, tile, 0.6);
  f.row(1, 3, 1.2, pane({ w: 0.6, h: 0.9, frame: M, arch: true, bars: L }), 1.3);
  f.door(M, '#3f5a4a', (q, h) => { const s = new Kit().box(q - 0.02, h - 0.03, 0.04, '#2f5144', q / 2, h / 2, 0); for (let i = 0; i < 4; i++) s.box(q * 0.72, h * 0.17, 0.06, '#4a7563', q / 2, h * (0.14 + i * 0.235), 0.01); return s.ring(0.06, 0.014, '#c9942c', q - 0.12, h * 0.5, 0.05); });
  f.sign(2.5, 0.5, 0, 3.02, 2.02, words(M, '#f6d479', 'बड़ी दुर्गा मंदिर', 'Badi Durga Mandir', '#f6d479'));
  ringer(f, -0.55, 2.35, 1.05, 0.14, [-0.3, 1.15]);
  for (let i = 0; i < 5; i++) k.lathe([[0.05, 0], [0.09, 0.05]], '#a8492c', -0.8 + i * 0.4, 0.02, 1.56, 7);
  k.stamp(flowers(0.24, 4), 1.6, 0, 1.7 - 0.5);
  f.souls.push({ x: 1.75, z: 0.72, turn: Math.PI - 0.3, seed: 91, pose: 'floor', act: 'count', look: { woman: true, wear: 'saree', over: 'shawl', head: 'pallu', low: '#c22f3a' } });
  for (let i = 0; i < 5; i++) f.lamp(-0.8 + i * 0.4, 0.12, 1.56, 0.045, '#ffb347');
  for (let x = f.left; x <= f.right + 0.01; x += 0.5) f.lamp(x, 3.42 + 0.5 * (1 - ((x - cx) / (w / 2)) ** 2) * 0.8, 1.93, 0.04, '#ffb347');
  f.string([[f.left - 0.2, 3.3, 0.7], [f.left - 0.2, 3.3, -7.8], [f.right + 0.2, 3.3, -7.8], [f.right + 0.2, 3.3, 0.7]], ['#ffb347', '#ff7a3a'], 0.6, 0, 0.045);
  f.finish(800);
  return [f];
}
