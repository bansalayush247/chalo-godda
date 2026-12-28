import * as THREE from 'three';
import { Kit } from '../models';
import type { Play } from '../play';
import { Frame, House, words, type P2 } from './frame';

const [OCHRE, BASE, CAP] = ['#d9b36a', '#9a4a34', '#efe2c0'];

/** One run of prison wall between two points, with buttresses, coping and wire on top. */
function run(f: Frame, a: P2, b: P2, h: number, high: boolean): void {
  const k = f.kit;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(L / 7));
  const ry = Math.atan2(a[1] - b[1], b[0] - a[0]);
  const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const [thick, body, foot, cap] = high ? [0.5, OCHRE, BASE, CAP] : [0.3, '#cfc6b4', '#8f8878', '#a89f8e'];
  for (let i = 0; i < n; i++) {
    const [x, z] = at((i + 0.5) / n);
    const y = Math.max(f.low(...at(i / n)), f.low(...at((i + 1) / n)), f.low(x, z));
    const part = (w: number, ph: number, d: number, c: string, up: number, along = 0): unknown => k.box(w, ph, d, c, along, 0, 0, [0, ry, 0], [x, y + up, z]);
    const l = L / n;
    part(l + 0.02, h + 1.6, thick, i % 3 === 1 && !high ? '#c4b9a4' : body, h / 2 - 0.8);
    part(l + 0.02, 1.1 + 1.6, thick + 0.08, foot, -0.25);
    part(l + 0.02, 0.16, thick + 0.22, cap, h + 0.08);
    part(0.6, h + 1.4, thick + 0.36, body, h / 2 - 0.75, -l / 2);
    if (high) { part(l, 0.14, thick + 0.06, BASE, h - 0.9); part(0.5, 0.9, thick + 0.02, '#c39a55', h - 1.7, l * 0.22); }
    for (const e of [-l / 2, 0]) { k.box(0.05, 0.75, 0.05, '#4d4a46', e, 0, 0, [0, ry, 0], [x, y + h + 0.5, z]); if (high) for (const s of [-1, 1]) k.box(0.04, 0.5, 0.04, '#4d4a46', 0, 0.2, 0, [s * 0.8, 0, 0]).last((g) => g.rotateY(ry).translate(x + Math.cos(ry) * e, y + h + 0.84, z - Math.sin(ry) * e)); }
    const wires: P2[] = high ? [[0.34, 0], [0.56, 0], [0.8, 0], [1.02, 0.15], [1.02, -0.15], [1.16, 0.3], [1.16, -0.3]] : [[0.32, 0], [0.54, 0], [0.78, 0]];
    for (const [up, off] of wires) k.box(l, 0.018, 0.018, '#55524e', 0, 0, off, [0, ry, 0], [x, y + h + up, z]);
    if (high) for (let q = 0; q < Math.round(l / 0.9); q++) k.add(new THREE.TorusGeometry(0.3, 0.012, 3, 9), '#6b6863', 0, 0, 0, [0, ry + 1.2 + (q % 2) * 0.5, 0], [x + Math.cos(ry) * (q * 0.9 - l / 2 + 0.45), y + h + 0.95, z - Math.sin(ry) * (q * 0.9 - l / 2 + 0.45)]);
  }
  f.fence([a, b], thick / 2 + 0.1);
}

/** A sentry on a tower, small and far up, so a few plain shapes are enough. */
const sentry = (): Kit => {
  const c = '#9a7f4f';
  const k = new Kit().cyl(0.2, 0.17, 0.62, c, 0, 1.15, 0, 9).ball(0.12, '#8d5a3b', 0, 1.6, 0).cyl(0.12, 0.13, 0.08, '#5a3f2a', 0, 1.71, 0, 10).box(0.2, 0.015, 0.1, '#1c1a18', 0, 1.67, -0.12).box(0.34, 0.05, 0.36, '#2b1d14', 0, 0.86, 0);
  for (const s of [-1, 1]) k.cyl(0.08, 0.07, 0.86, '#7a6540', s * 0.1, 0.43, 0, 7).cyl(0.055, 0.05, 0.56, c, s * 0.24, 1.12, -0.06, 7);
  return k.box(0.05, 1.1, 0.05, '#4a3020', 0, 0, 0, [0.3, 0, 0.1], [0.24, 1.1, -0.2]);
};

/** The jail as mapped: outer wall, high inner wall, four towers and the gatehouse. Nobody gets in. */
export function jail(play: Play): Frame[] {
  const { marks } = play.world.raw;
  const lines = marks.filter((m) => m.kind === 'jailwall').map((m) => m.pts);
  const [cx, cz] = [-95, 515];
  const f = new Frame(play, cx, play.world.ground(cx, cz), cz, 0);
  const pts = (p: number[]): P2[] => Array.from({ length: p.length / 2 }, (_, i) => f.local(p[i * 2], p[i * 2 + 1]));
  const long = [...lines].sort((a, b) => b.length - a.length);
  const inner = lines.find((p) => Math.hypot(p[0] + 46.4, p[1] - 524.8) < 2) ?? long[0];
  for (const p of lines) { const q = pts(p); for (let i = 0; i + 1 < q.length; i++) run(f, q[i], q[i + 1], p === inner || p.length <= 4 ? 5.2 : 2.6, p === inner || p.length <= 4); }

  const towers = marks.filter((m) => m.kind === 'watchtower');
  towers.forEach((t, i) => {
    const q = pts(t.pts).slice(0, -1);
    const [x, z] = [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length];
    const r = Math.max(1.5, ...q.map((p) => Math.hypot(p[0] - x, p[1] - z)));
    const y = f.low(x, z);
    const k = f.kit;
    const [seg, h] = [[8, 6, 12, 10][i % 4], [8.2, 7.6, 8.8, 7.9][i % 4]];
    k.cyl(r * 0.82, r, h + 1.5, OCHRE, x, y + h / 2 - 0.75, z, seg).cyl(r * 1.04, r * 1.1, 2.4, BASE, x, y + 0.1, z, seg).cyl(r * 0.95, r * 0.95, 0.16, CAP, x, y + h * 0.55, z, seg).cyl(r * 1.35, r * 0.85, 0.55, OCHRE, x, y + h + 0.1, z, seg).cyl(r * 1.42, r * 1.42, 0.14, CAP, x, y + h + 0.42, z, seg);
    for (let e = 0; e < seg; e++) { const a = ((e + 0.5) / seg) * Math.PI * 2; const w = 2 * r * 1.28 * Math.sin(Math.PI / seg); k.box(w, 0.85, 0.08, BASE, 0, y + h + 0.9, r * 1.28 * Math.cos(Math.PI / seg), [0, a, 0], [x, 0, z]); const c = (e / seg) * Math.PI * 2; k.box(0.09, 2.3, 0.09, '#3f4a44', x + Math.sin(c) * r * 1.26, y + h + 1.6, z + Math.cos(c) * r * 1.26); }
    k.cyl(0.12, r * 1.75, 0.95, '#8a3f2c', x, y + h + 3.2, z, seg).cyl(r * 1.76, r * 1.76, 0.07, '#5b2a1e', x, y + h + 2.74, z, seg).stamp(sentry(), x + Math.sin(i * 1.7) * 0.4, y + h + 0.45, z + Math.cos(i * 1.7) * 0.4, i * 1.4 + 0.5, 1);
    const a = i * 1.57 + 0.6;
    k.add(new THREE.CylinderGeometry(0.24, 0.16, 0.32, 12), '#3a3f45', 0, 0, 0, [Math.PI / 2 + 0.3, a, 0], [x + Math.sin(a) * r * 1.4, y + h + 1.5, z + Math.cos(a) * r * 1.4]);
    f.lamp(x + Math.sin(a) * r * 1.5, y + h + 1.45, z + Math.cos(a) * r * 1.5, 0.2, '#ffffff').lamp(x, y + h + 2.5, z, 0.12);
    for (let e = 0; e < Math.floor(h / 0.4); e++) k.box(0.4, 0.035, 0.035, '#5b5f63', 0, y + 0.6 + e * 0.4, r * 1.06, [0, a + 2.4, 0], [x, 0, z]);
    f.fence(Array.from({ length: seg + 1 }, (_, e): P2 => [x + Math.sin((e / seg) * Math.PI * 2) * r, z + Math.cos((e / seg) * Math.PI * 2) * r]), 0.12);
  });
  f.bare.push([-75, -65, 60, 62]);
  f.place('jail', 900);
  return [f, gatehouse(play)];
}

/** The gatehouse on the open east side: a steel gate two storeys high with a small wicket door in it. */
function gatehouse(play: Play): Frame {
  const b = play.world.buildings[13366];
  play.rooms.force.set(b.index, 'closed');
  const f = new House(play, b);
  const k = f.kit;
  const m = (f.left + f.right) / 2;
  f.walls(5.6, OCHRE).roof(5.6, 0.18, '#c4b594').band(-1.6, 2.4, 0.07, BASE).band(5.5, 0.2, 0.24, CAP).band(5.7, 0.5, 0.03, OCHRE).band(6.2, 0.1, 0.1, BASE).band(3.1, 0.12, 0.1, CAP, (_, fr) => fr);
  const slit = new Kit().box(0.55, 0.9, 0.03, '#26282a', 0, 0, 0.01).box(0.75, 0.1, 0.12, CAP, 0, 0.52, 0.05).box(0.75, 0.1, 0.12, CAP, 0, -0.52, 0.05);
  for (let i = 0; i < 4; i++) slit.box(0.03, 0.9, 0.04, '#55524e', -0.2 + i * 0.133, 0, 0.04);
  f.sides().forEach((s) => { if (!s.front && s.L > 6) f.row(s.i, Math.floor(s.L / 3.4), 4.2, slit, 1.6); });
  const g = f.low(m, 0.6);
  for (const s of [-1, 1]) {
    k.box(2.3, 9.2, 1.7, OCHRE, m + s * 3.5, 7.4 / 2 - 0.7 + 0.2, 0.7).box(2.42, 1.5, 1.82, BASE, m + s * 3.5, g + 0.4, 0.7).box(2.6, 0.2, 2, CAP, m + s * 3.5, 7.8, 0.7).box(2.42, 0.16, 1.82, BASE, m + s * 3.5, 5.6, 0.7);
    for (const e of [-0.85, 0, 0.85]) k.box(0.5, 0.55, 0.4, OCHRE, m + s * 3.5 + e, 8.15, 1.35);
    k.stamp(slit, m + s * 3.5, 4.4, 1.55).stamp(slit, m + s * 3.5, 6.6, 1.55);
    f.solid(m + s * 3.5 - 1.15, 0, m + s * 3.5 + 1.15, 1.55);
  }
  k.box(4.8, 1.9, 1, OCHRE, m, 6.0, 0.6).box(5, 0.18, 1.2, CAP, m, 7, 0.6).box(4.9, 0.14, 1.14, BASE, m, 5.02, 0.6);
  const [steel, dark] = ['#2f5a78', '#1f3f56'];
  k.box(4.6, 5, 0.14, steel, m, g + 2.5, 0.42);
  for (const x of [-2.25, -1.15, 0, 1.15, 2.25]) k.box(0.14, 5, 0.08, dark, m + x, g + 2.5, 0.52);
  for (const y of [0.12, 1.25, 2.5, 3.75, 4.9]) k.box(4.6, 0.14, 0.08, dark, m, g + y, 0.52);
  for (let i = 0; i < 16; i++) for (const y of [0.68, 3.1, 4.3]) k.ball(0.045, '#9fb0ba', m - 2.0 + i * 0.27, g + y, 0.5, [1, 1, 0.6], 5);
  k.box(0.92, 1.75, 0.09, '#3f7396', m + 0.575, g + 1.02, 0.53).box(1.06, 0.07, 0.1, '#c9d2d6', m + 0.575, g + 1.93, 0.55).box(0.26, 0.2, 0.06, '#1b1d1f', m + 0.575, g + 1.52, 0.58).box(0.05, 0.22, 0.09, '#c9d2d6', m + 0.24, g + 0.98, 0.6);
  for (const s of [-1, 1]) k.box(0.06, 1.75, 0.1, '#c9d2d6', m + 0.575 + s * 0.5, g + 1.02, 0.55);
  f.fence([[m - 2.4, 0.5], [m + 2.4, 0.5]], 0.15);
  f.sign(4.6, 1.15, m, 6.02, 1.12, words('#1d3f86', '#ffffff', 'मंडल कारा, गोड्डा', 'DISTRICT JAIL, GODDA', '#f2c230'));
  const [bx, bz] = [m + 6.3, 2.2];
  const l = f.low(bx, bz);
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) k.box(0.1, 2.3, 0.1, '#e9e4d6', bx + x, l + 1.1, bz + z);
  k.box(1.1, 1, 0.08, '#1d3f86', bx, l + 0.5, bz - 0.55).box(0.08, 1, 1.1, '#c22f27', bx + 0.55, l + 0.5, bz).box(1.5, 0.1, 1.5, '#8a3f2c', bx, l + 2.3, bz);
  f.solid(bx - 0.6, bz - 0.6, bx + 0.6, bz + 0.6);
  for (const s of [-1, 1]) { const y = f.low(m + s * 2.6, 4.6); k.cyl(0.06, 0.06, 1.05, '#c22f27', m + s * 2.6, y + 0.5, 4.6, 8).cyl(0.2, 0.24, 0.12, '#5b5f63', m + s * 2.6, y + 0.05, 4.6, 10); f.post(m + s * 2.6, 4.6, 0.12); for (let i = 0; i < 6; i++) k.box(0.42, 0.07, 0.07, i % 2 ? '#f4f0e6' : '#c22f27', m + s * 2.6 - s * (0.2 + i * 0.42) * 0.5, y + 0.95 + (i * 0.02), 4.6, [0, 0, 0]); }
  f.souls.push({ x: m - 1.5, z: 1.9, turn: Math.PI, seed: 31, look: { woman: false, wear: 'uniform', top: '#a88d5c', low: '#8f7547', over: 'none', head: 'police', neck: 'none', face: 'moustache' }, hold: () => new Kit().cyl(0.02, 0.025, 1.1, '#6b4a2c', 0, 0.1, 0, 7).mesh() });
  f.souls.push({ x: m, z: 6, seed: 32, way: [[m - 6, 3.4], [m + 9, 3.2]], pace: 0.9, look: { woman: false, wear: 'uniform', top: '#a88d5c', low: '#8f7547', over: 'jacket', accent: '#5a5030', head: 'police', neck: 'none', face: 'moustache' } });
  f.lamp(m - 2.2, 4.9, 1.3, 0.13).lamp(m + 2.2, 4.9, 1.3, 0.13).lamp(bx, l + 2.1, bz, 0.07);
  const [p, q] = [f.local(-46.4, 524.8), f.local(-43.5, 545.9)];
  for (const [x, z] of [p, q]) f.post(x, z, 0.5);
  f.yard = 8;
  f.finish(900, false);
  return f;
}
