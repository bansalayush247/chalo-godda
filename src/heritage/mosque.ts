import * as THREE from 'three';
import { Kit, paint, type V3 } from '../models';
import type { Play } from '../play';
import { Frame, House, words } from './frame';
import { loft, melon, pointed } from './shapes';

const crescent = (r: number, color: string): Kit => new Kit().cyl(0.03, 0.05, 0.9, color, 0, 0.45, 0, 6).ball(0.1, color, 0, 0.3, 0).ball(0.07, color, 0, 0.55, 0).ring(r, r * 0.16, color, 0, 0.9 + r, 0, [0, 0, -Math.PI * 0.3], Math.PI * 1.6);

/** Birds that peck about and fly up in a circle when the player comes close. */
function pigeons(f: Frame, spots: V3[], fear = 5): void {
  const bird = new Kit().ball(0.11, '#7d8794', 0, 0.12, 0, [0.75, 0.75, 1.35], 7).ball(0.055, '#4f6a6a', 0, 0.23, -0.12, undefined, 6).box(0.02, 0.018, 0.05, '#3a3432', 0, 0.225, -0.18).box(0.09, 0.02, 0.16, '#59626e', 0, 0.13, 0.17).box(0.05, 0.035, 0.18, '#99a3ae', 0.075, 0.15, 0.02).box(0.05, 0.035, 0.18, '#99a3ae', -0.075, 0.15, 0.02).box(0.012, 0.07, 0.012, '#b5493a', 0.03, 0.03, 0).box(0.012, 0.07, 0.012, '#b5493a', -0.03, 0.03, 0).geometry();
  const flock = new THREE.InstancedMesh(bird, paint, spots.length);
  flock.frustumCulled = false;
  f.group.add(flock);
  const o = new THREE.Object3D();
  let [t, up, rest] = [0, 0, 0];
  const step = (dt: number): void => {
    t += dt;
    const [mx, mz] = f.local(f.play.me.x, f.play.me.z);
    if (up <= 0 && rest <= 0 && f.play.me.y < f.y + 2 && spots.some(([x, y, z]) => y < 1 && Math.hypot(x - mx, z - mz) < fear)) { up = 7; f.play.noise(900, 0.5, 0.05); }
    up = Math.max(0, up - dt);
    if (up <= 0) rest = Math.max(0, rest - dt);
    if (up > 0) rest = 6;
    const lift = Math.sin((Math.min(7, 7 - up) / 7) * Math.PI) * (up > 0 ? 1 : 0);
    spots.forEach(([x, y, z], i) => {
      const a = t * 1.3 + i * 0.7;
      const low = y < 1;
      const go = low ? lift : 0;
      o.position.set(x + Math.sin(a) * (1.5 + (i % 4)) * go, y + go * (5 + (i % 3) * 1.4), z + Math.cos(a) * (1.5 + (i % 5) * 0.8) * go);
      o.rotation.set(go > 0.05 ? 0 : Math.max(0, Math.sin(t * 2.4 + i * 2.1)) * (i % 3 ? -0.55 : 0), go > 0.05 ? a + Math.PI / 2 : i * 1.9 + Math.sin(t * 0.3 + i) * 0.5, 0);
      o.scale.set(go > 0.05 ? 1.5 + Math.sin(t * 26 + i) * 0.9 : 1, 1, 1);
      o.updateMatrix();
      flock.setMatrixAt(i, o.matrix);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
  step(0);
  f.ticks.push(step);
}

/** Jama Masjid: a white and green town mosque with two slim minarets. Its real look is not known to us. */
export function jama(play: Play): Frame[] {
  const f = new House(play, play.world.buildings[12911], 0.05);
  const k = f.kit;
  const [W, G, P, T] = ['#f4f5ef', '#1c7a4b', '#cfe8d6', '#2f9a66'];
  const [H, mid] = [7.3, (f.left + f.right) / 2];
  f.walls(H, W).roof(H, 0.2, '#d6d8cf').band(-1.6, 1.62, 0.05, G).band(0.02, 0.95, 0.03, T, undefined, true).band(3.55, 0.12, 0.3, W, (_, fr) => fr).band(3.68, 0.07, 0.33, G, (_, fr) => fr).band(H - 0.12, 0.14, 0.4, W).band(H + 0.02, 0.08, 0.44, G).band(H + 0.1, 0.42, 0.02, W);
  const tooth = new Kit().prism([[-0.2, 0], [-0.2, 0.28], [0, 0.52], [0.2, 0.28], [0.2, 0]], 0.1, W, 0, 0, -0.07).prism([[-0.09, 0.06], [-0.09, 0.24], [0, 0.36], [0.09, 0.24], [0.09, 0.06]], 0.12, T, 0, 0, -0.07);
  f.sides().forEach((s, i) => { if (s.L > 2) f.row(i, Math.round(s.L / 0.56), H + 0.5, tooth, 0.3); });
  const light = (h: number): Kit => { const q = new Kit().prism(pointed(1.5, h + 0.5, 0.5, h * 0.55, 0.6), 0.1, W, 0, -0.1, 0.05).box(1, h * 0.95, 0.02, '#1f4a3a', 0, h * 0.5, 0.012); for (let i = 0; i < 4; i++) q.box(0.03, h, 0.03, P, -0.36 + i * 0.24, h * 0.48, 0.03); for (let i = 0; i < 5; i++) q.box(1, 0.03, 0.03, P, 0, 0.2 + i * h * 0.19, 0.035); return q.box(1.7, 0.1, 0.2, G, 0, -0.12, 0.08); };
  for (const i of f.sides().filter((s) => !s.front && s.L > 6).map((s) => s.i)) { f.row(i, 3, 1.1, light(1.7), 2); f.row(i, 3, 4.5, light(1.6), 2); }

  const z = 0.62;
  k.prism(pointed(4.5, 8.7, 1.5, 2.9, 2.0), 0.7, W, 0, 0, 0.42).prism([...pointed(3.5, 0, 1.5, 2.9, 2.0).slice(4), ...pointed(3.5, 0, 1.72, 2.9, 2.28).slice(4).reverse()], 0.1, G, 0, 0, z + 0.18).box(4.9, 0.2, 1, W, 0, 8.75, 0.42).box(5, 0.09, 1.1, G, 0, 8.9, 0.42);
  for (const s of [-1, 1]) { k.box(0.32, 7.6, 0.06, P, s * 1.98, 3.9, z + 0.16).box(0.14, 7.1, 0.08, T, s * 1.98, 3.9, z + 0.17); for (let i = 0; i < 6; i++) k.box(0.2, 0.2, 0.09, W, 0, 0, 0, [0, 0, Math.PI / 4], [s * 1.98, 1.2 + i * 1.12, z + 0.18]); f.solid(s * 1.52, 0.2, s * 2.25, 0.78); }
  k.box(3.2, 1.5, 0.05, P, 0, 5.75, z + 0.17).box(3.3, 0.07, 0.07, G, 0, 6.52, z + 0.17).box(3.3, 0.07, 0.07, G, 0, 4.98 + 0.02, z + 0.17);
  for (let i = -2; i <= 2; i++) k.prism([[-0.24, 0], [-0.24, 0.75], [0, 1.1], [0.24, 0.75], [0.24, 0]], 0.05, i % 2 ? T : W, i * 0.6, 5.2, z + 0.2);
  for (let i = -3; i <= 3; i++) k.stamp(tooth, i * 0.66, 8.94, 0.55);
  for (const [x, w] of [[-3.85, 2.6], [3.75, 2.6], [6.6, 2.5]]) {
    k.prism(pointed(w, 3.6, w * 0.34, 1.75, 0.95), 0.3, W, x, 0, 0.36).box(w * 0.68, 2.6, 0.04, '#2a5b48', x, 1.3, 0.24).prism([...pointed(w, 0, w * 0.34, 1.75, 0.95).slice(4), ...pointed(w, 0, w * 0.34 + 0.1, 1.75, 1.08).slice(4).reverse()], 0.05, G, x, 0, 0.53);
    for (let i = 0; i < 5; i++) k.box(0.03, 2.4, 0.03, P, x - w * 0.27 + i * w * 0.135, 1.2, 0.28);
    k.box(w, 0.16, 0.7, W, x, 3.66, 0.5).box(w, 0.07, 0.74, G, x, 3.78, 0.5);
    k.stamp(light(1.7), x, 4.55, 0.2);
    f.solid(x - w / 2, 0.2, x + w / 2, 0.5);
  }

  const dz = -5.6;
  k.box(6.6, 0.7, 6.6, W, mid, H + 0.45, dz).cyl(2.75, 2.85, 1.35, W, mid, H + 1.4, dz, 24).cyl(2.95, 2.95, 0.14, G, mid, H + 2.1, dz, 24);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.prism([[-0.28, 0], [-0.28, 0.5], [0, 0.86], [0.28, 0.5], [0.28, 0]], 0.05, i % 2 ? T : '#1f4a3a', 0, H + 0.9, 2.82, [0, a, 0], [mid, 0, dz]); }
  k.add(loft(melon(20, 0.035, 3), [[2.62, 0], [2.86, 0.55], [2.95, 1.15], [2.82, 1.8], [2.45, 2.5], [1.85, 3.1], [1.1, 3.6], [0.45, 3.95], [0.12, 4.35], [0.05, 4.6]]), W, mid, H + 2.17, dz).cyl(0.75, 1.05, 0.22, G, mid, H + 5.72, dz, 14).stamp(crescent(0.3, '#d9b04a'), mid, H + 6.4, dz);
  for (const x of [f.left + 0.52, f.right - 0.52]) {
    const mz = -0.42;
    k.cyl(0.62, 0.68, 7.6, W, x, 3.5, mz, 8).cyl(0.7, 0.7, 0.14, G, x, 3.75, mz, 8).cyl(1.02, 0.6, 0.45, W, x, 7.75, mz, 8).cyl(1.05, 1.05, 0.1, G, x, 8.02, mz, 8);
    const rail = (y: number, r: number): void => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; k.box(r * 0.78, 0.5, 0.05, P, 0, y + 0.3, r * 0.92, [0, a, 0], [x, 0, mz]); } k.cyl(r, r, 0.06, G, x, y + 0.58, mz, 8); };
    rail(8.04, 1.02);
    k.cyl(0.42, 0.52, 3.7, W, x, 9.9, mz, 8).cyl(0.5, 0.5, 0.1, G, x, 9.9, mz, 8).cyl(0.8, 0.42, 0.36, W, x, 11.8, mz, 8).cyl(0.83, 0.83, 0.08, G, x, 12.0, mz, 8);
    rail(12.0, 0.8);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(0.11, 1.5, 0.11, W, x + Math.sin(a) * 0.42, 12.8, mz + Math.cos(a) * 0.42); }
    k.cyl(0.62, 0.62, 0.12, W, x, 13.6, mz, 10).add(loft(melon(10, 0.05), [[0.5, 0], [0.6, 0.2], [0.56, 0.5], [0.36, 0.85], [0.12, 1.12], [0.04, 1.35]]), T, x, 13.66, mz).stamp(crescent(0.17, '#d9b04a'), x, 14.8, mz, 0, 0.8);
    for (const e of [0.7, -0.9]) k.add(new THREE.CylinderGeometry(0.26, 0.07, 0.5, 10), '#9aa3a8', 0, 0, 0, [Math.PI / 2, e, 0], [x + Math.sin(e) * 0.55, 12.55, mz + Math.cos(e) * 0.55]);
    f.post(x, mz + 0.4, 0.55);
    f.string([[x + 0.72, 1, mz + 0.72], [x + 0.62, 7.4, mz + 0.62]], ['#7dffb0', '#ffffff'], 0.45);
    f.string(Array.from({ length: 9 }, (_, i): V3 => [x + Math.sin((i / 8) * Math.PI * 2) * 1.06, 8.68, mz + Math.cos((i / 8) * Math.PI * 2) * 1.06]), ['#7dffb0'], 0.26).string(Array.from({ length: 9 }, (_, i): V3 => [x + Math.sin((i / 8) * Math.PI * 2) * 0.85, 12.64, mz + Math.cos((i / 8) * Math.PI * 2) * 0.85]), ['#ffffff'], 0.26);
  }
  k.box(3.0, 0.06, 0.7, '#dfe3da', 0, 0.0, 0.5);
  f.deck([[-1.55, 0.1], [1.55, 0.1], [1.55, 0.86], [-1.55, 0.86]], 0);
  f.door(G, '#1f5a40', (w, h) => { const d = new Kit().box(w - 0.02, h - 0.03, 0.05, '#1f6a48', w / 2, h / 2, 0); for (const y of [0.55, 1.15, 1.75]) d.prism([[-w * 0.34, -0.2], [-w * 0.34, 0.08], [0, 0.24], [w * 0.34, 0.08], [w * 0.34, -0.2]], 0.07, '#3f9a70', w / 2, y, 0.01); return d.ring(0.06, 0.014, '#d9b04a', w - 0.12, h * 0.5, 0.05); });
  k.box(2.9, 1.0, 0.04, '#2a5b48', 0, 3.1, 0.24);
  for (let i = -6; i <= 6; i++) k.box(0.03, 1.9, 0.03, P, i * 0.21, 3.2, 0.28);
  f.sign(3.05, 0.62, 0, 7.45, z + 0.19, words(G, '#fdfbe8', 'जामा मस्जिद, गोड्डा', 'JAMA MASJID, GODDA', '#d9b04a'));

  const [ax, bx, az, bz] = [f.left - 3.1, f.left - 0.25, -7.2, -1.6];
  const gy = f.low((ax + bx) / 2, (az + bz) / 2);
  k.box(bx - ax, 0.6, bz - az, '#cfd4cc', (ax + bx) / 2, gy - 0.2, (az + bz) / 2).box(0.55, 0.85, bz - az - 0.4, '#e9eee6', bx - 0.34, gy + 0.5, (az + bz) / 2).box(0.6, 0.09, bz - az - 0.3, T, bx - 0.34, gy + 0.95, (az + bz) / 2).box(0.5, 0.16, bz - az - 0.4, '#8fa39a', bx - 0.95, gy + 0.12, (az + bz) / 2);
  for (let i = 0; i < 7; i++) { const tz = az + 0.6 + i * 0.73; k.box(0.18, 0.04, 0.04, '#b9bec2', bx - 0.7, gy + 0.74, tz).box(0.04, 0.09, 0.04, '#b9bec2', bx - 0.78, gy + 0.7, tz).box(0.03, 0.05, 0.11, '#c23a2a', bx - 0.7, gy + 0.79, tz).cyl(0.17, 0.2, 0.3, '#dfe6dc', bx - 1.6, gy + 0.24, tz, 10); }
  for (const pz of [az + 0.15, bz - 0.15]) { k.cyl(0.05, 0.05, 2.7, G, ax + 0.2, gy + 1.35, pz, 7); f.post(ax + 0.2, pz, 0.08); }
  k.box(bx - ax + 0.7, 0.05, bz - az + 0.5, '#8fa8a0', 0, 0, 0, [0, 0, 0.1], [(ax + bx) / 2 - 0.1, gy + 2.82, (az + bz) / 2]);
  f.solid(bx - 0.65, az + 0.2, bx - 0.05, bz - 0.2).deck([[ax, az], [bx, az], [bx, bz], [ax, bz]], gy + 0.1);
  f.lamp((ax + bx) / 2, gy + 2.6, (az + bz) / 2, 0.09, '#f4fff8');
  f.souls.push({ x: bx - 1.6, z: az + 2.06, turn: -Math.PI / 2, seed: 41, pose: 'sit', seatY: 0.42, act: 'stir', look: { woman: false, wear: 'kurta', top: '#f1efe6', low: '#e6e2d6', over: 'vest', head: 'skullcap', neck: 'none', face: 'beard' } }, { x: 2.9, z: 0.95, turn: Math.PI * 0.9, seed: 42, look: { woman: false, wear: 'kurta', top: '#dfe8ee', low: '#dfe8ee', over: 'shawl', head: 'skullcap', neck: 'none', face: 'beard' } });
  pigeons(f, [...Array.from({ length: 7 }, (_, i): V3 => [-3.2 + i * 1.55, H + 0.55, 0.42]), ...Array.from({ length: 5 }, (_, i): V3 => [mid - 2.6 + i * 1.2, H + 2.18, dz + 2.7]), ...Array.from({ length: 8 }, (_, i): V3 => { const [x, q] = [ax - 0.6 - (i % 3) * 0.9, -3 + (i % 4) * 1.1]; return [x, f.low(x, q) + 0.01, q]; })]);
  f.string([[f.left, H + 0.12, 0.72], [-2.4, H + 0.12, 0.72]], ['#7dffb0', '#fff6d0'], 0.3).string([[2.4, H + 0.12, 0.72], [f.right, H + 0.12, 0.72]], ['#7dffb0', '#fff6d0'], 0.3).string([[-2.3, 0.4, 0.9], [-2.3, 8.7, 0.9], [2.3, 8.7, 0.9], [2.3, 0.4, 0.9]], ['#ffffff', '#7dffb0'], 0.34);
  f.lamp(0, 3.9, 0.85, 0.12, '#ffffff');
  f.finish(1300);
  return [f];
}
