import * as THREE from 'three';
import { canvas, texture } from '../city';
import { CLIP, Kit } from '../models';
import type { Play } from '../play';
import { rng } from '../world';
import { box, doorframe, drape, Frame, glaze, leafs, letters, parked, pierced, plain, pools, recolor, sheet, slab, wrap, type Gap, type P2, type Town } from './parts';

const INDEX = 49423;
const FACE = 1.995;
/** Middle of the drum in world metres; its door wall is a flat chord 12 m in front of it. */
const DRUM: P2 = [-759.4, 5320.2];
const N: P2 = [Math.sin(FACE), -Math.cos(FACE)];
const [BLUE, WHITE, GOLD, ROOF] = ['#409ad2', '#f2f2ee', '#a9772f', '#67626a'];
const FLOOR = 3.5;

/** Gives the drum its real round front in the footprint and puts the lobby door under the porch. */
export function lobby(play: Play): void {
  const { buildings } = play.world;
  const b = buildings[INDEX];
  if (!b || b.pts.length !== 30) return;
  const at = (x: number, z: number): number[] => [DRUM[0] + N[0] * (z + 11.8) + N[1] * x, DRUM[1] + N[1] * (z + 11.8) - N[0] * x];
  b.pts.splice(20, 6, ...at(-7.63, -1.28), ...at(-5, 0.2), ...at(5, 0.2), ...at(6.15, -0.35));
  play.rooms.site.set(INDEX, { x: DRUM[0] + N[0] * 11.8, z: DRUM[1] + N[1] * 11.8, face: FACE, w: 9.6, d: 10, h: 3.3, doorW: 2.4, doorH: 2.5 });
}

/** Blue frame with white recessed panels and gold-framed windows, as on every wing. */
function bays(k: Kit, lit: Kit, L: number, y0: number, floors: number, top: number, r: () => number): void {
  const n = Math.max(1, Math.round(L / 4));
  const w = L / n;
  const gaps: Gap[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < floors; j++) gaps.push([i * w + 0.52, y0 + j * FLOOR + (j ? 0.42 : 0), (i + 1) * w - 0.52, y0 + (j + 1) * FLOOR - 0.42]);
  pierced(k, [[0, y0 - 1.8], [L, y0 - 1.8], [L, top], [0, top]], gaps.map(box), BLUE, 0, 0.42);
  for (const [a, b, c, d] of gaps) {
    const sill = d - 1.32;
    k.add(new THREE.PlaneGeometry(c - a, sill - b), WHITE, (a + c) / 2, (b + sill) / 2, -0.34).box(c - a, 0.1, 0.24, '#dfe0dc', (a + c) / 2, sill, -0.24);
    glaze(k, lit, [a, sill + 0.05, c, d], r, { cols: 3, glass: ['#3a4038', '#4b4a3a', '#2c3230'], frame: GOLD, z: -0.34, bar: 0.09, flat: true, lit: 0.4 });
  }
  k.box(L, 0.2, 0.5, WHITE, L / 2, top + 0.06, -0.2);
}

const mix = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** One wing: sections of falling height from the drum outwards, with a white stair tower between the first two. */
function wing(k: Kit, lit: Kit, f: Frame, near: [P2, P2], far: [P2, P2], left: boolean, plan: [number, number, number][], r: () => number): void {
  for (const [t0, t1, floors] of plan) {
    const slot = floors < 0;
    const n = Math.abs(floors);
    const [a, b, c, d] = [mix(near[0], far[0], t0), mix(near[0], far[0], t1), mix(near[1], far[1], t1), mix(near[1], far[1], t0)];
    const inset = (p: P2, q: P2, by: number): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return mix(p, q, by / l); };
    const ring: P2[] = slot ? [inset(a, d, 1.3), inset(b, c, 1.3), inset(c, b, 0.6), inset(d, a, 0.6)] : [a, b, c, d];
    if (left) ring.reverse();
    const front = left ? 2 : 0;
    const y0 = Math.max(f.ground(...a), f.ground(...b)) + 0.15;
    const top = y0 + n * FLOOR + (slot ? 1 : 0.55) - (t0 > 0.4 && n > 3 ? 0.5 : 0);
    const last = t1 > 0.99;
    wrap(k, lit, ring, (q, l, L, i) => {
      if (slot) {
        const mid = L / 2;
        const holes: Gap[] = i === front ? [[mid - 1, y0, mid + 1, y0 + 2.5], ...[1, 2, 3].map((j): Gap => [mid - 0.55, y0 + j * FLOOR + 1, mid + 0.55, y0 + j * FLOOR + 2.3])] : [];
        pierced(q, [[0, y0 - 1.8], [L, y0 - 1.8], [L, top], [0, top]], holes.map(box), WHITE, 0, 0.2);
        holes.forEach((h, j) => glaze(q, l, h, r, { cols: 2, glass: '#23282a', frame: j ? GOLD : '#7a7d80', z: -0.15, lit: 0.8 }));
        if (i === front) q.box(L, 0.16, 1.9, WHITE, mid, y0 + 3, 0.7).box(L, 0.3, 0.1, BLUE, mid, y0 + 3, 1.65);
        return;
      }
      if (i % 2 === front % 2 || (last && i === 1)) bays(q, l, L, y0, n, top, r);
      else q.box(L, top - y0 + 1.8, 0.2, BLUE, L / 2, (top + y0 - 1.8) / 2, -0.1).box(L, 0.2, 0.5, WHITE, L / 2, top + 0.06, -0.2);
    });
    slab(k, ring, top - 0.5, 0.12, ROOF);
    if (!slot) continue;
    const m = mix(mix(a, b, 0.5), mix(d, c, 0.5), 0.36);
    const ry = Math.atan2(a[1] - b[1], b[0] - a[0]);
    const cab = new Kit().box(4.6, 3.1, 4.4, WHITE, 0, 1.55, 0).box(5.2, 0.5, 5, BLUE, 0, 3.2, 0).box(5.24, 0.12, 5.04, WHITE, 0, 3.5, 0).box(0.9, 1.9, 0.06, '#6a6f72', 0.9, 0.95, 2.22);
    for (const [x, z] of [[-0.8, -0.6], [0.8, -0.5], [0, 0.8]]) cab.cyl(0.55, 0.6, 1.1, '#1e2023', x, 4.1, z, 12).cyl(0.25, 0.5, 0.22, '#1e2023', x, 4.75, z, 12);
    k.stamp(cab, m[0], top - 0.45, m[1], ry);
  }
}

/** Curved storeys, silver dome and the white porch on two columns. */
function drum(k: Kit, lit: Kit, f: Frame, doorW: number, doorH: number, r: () => number): void {
  const Z = -11.8;
  const arc = (R: number, a: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const q = -a + (2 * a * i) / n; return [R * Math.sin(q), Z + R * Math.cos(q)]; });
  const storey = (R: number, a: number, n: number, y0: number, y1: number, kind: (i: number) => 'window' | 'door' | null): void => {
    const pts = arc(R, a, n);
    wrap(k, lit, [...pts, [0, Z]], (q, l, L, i) => {
      if (i >= n) return;
      const what = kind(i);
      const m = L / 2;
      const g: Gap[] = what === 'window' ? [[m - 0.75, y0 + 1, m + 0.75, y0 + 2.45]] : what === 'door' ? [[m - 0.5, y0 + 0.05, m + 0.5, y0 + 2.3]] : [];
      pierced(q, [[0, y0], [L, y0], [L, y1], [0, y1]], g.map(box), WHITE, 0, 0.25);
      if (what === 'window') glaze(q, l, g[0], r, { cols: 3, rows: 2, glass: ['#56523c', '#3e4138'], frame: GOLD, z: -0.12, bar: 0.07, flat: true, lit: 0.7 });
      if (what === 'door') q.add(new THREE.PlaneGeometry(1, 2.25), i % 2 ? '#b98a35' : '#2b2a28', m, y0 + 1.17, -0.12);
    });
  };
  const band = (R: number, a: number, n: number, y0: number, y1: number): void => { wrap(k, lit, [...arc(R, a, n), [0, Z]], (q, _, L, i) => { if (i < n) q.box(L + 0.06, y1 - y0, 0.18, WHITE, L / 2, (y0 + y1) / 2, -0.09); }); };
  storey(15, 0.82, 11, 7, 10.6, (i) => ([0, 10].includes(i) ? null : [4, 6].includes(i) ? 'door' : i === 5 ? null : 'window'));
  band(17.4, 0.72, 14, 10.1, 11.45);
  slab(k, [...arc(17.35, 0.72, 14), [9, -6], [-9, -6]], 10.35, 0.2, '#d6d5cf');
  storey(13.2, 0.86, 10, 10.5, 14.4, (i) => ([1, 8].includes(i) ? 'door' : [3, 4, 5, 6].includes(i) ? 'window' : null));
  band(13.7, 0.86, 16, 14, 15);

  const prow: P2[] = [[-11.3, 0.6], [-3.5, 9], [3.5, 9], [10.1, 2]];
  slab(k, [...prow, [8, -4], [-8, -4]], 6.75, 0.25, '#d6d5cf');
  slab(k, [...prow, [6, -0.2], [-7.4, -1.1]], 3.55, 0.3, '#e9e9e4');
  wrap(k, lit, prow, (q, l, L, i) => {
    if (i > 2) return;
    const g: Gap[] = i === 1 ? [] : [0.22, 0.5, 0.78].map((t): Gap => [L * t - 0.55, 4.75, L * t + 0.55, 6.25]);
    pierced(q, [[0, 3.5], [L, 3.5], [L, 7.95], [0, 7.95]], g.map(box), WHITE, 0, 0.22);
    for (const h of g) glaze(q, l, h, r, { cols: 2, rows: 2, glass: '#46443a', frame: GOLD, z: -0.12, bar: 0.07, flat: true, lit: 0.8 });
    if (i === 1) q.box(L + 0.3, 0.75, 0.5, WHITE, L / 2, 3.62, 0.12);
  });
  const eave = (x0: number, z0: number, x1: number, z1: number, out: number, flip: boolean): void => {
    const [dx, dz] = [x1 - x0, z1 - z0];
    const l = Math.hypot(dx, dz);
    const [nx, nz] = flip ? [-dz / l, dx / l] : [dz / l, -dx / l];
    for (const under of [false, true]) k.add(sheet(10, 6, (u, v) => { const e = v * out * (0.45 + 0.75 * (1 - u) ** 1.6); return [x0 + dx * u + nx * e, 3.42 + 1.5 * (1 - v) ** 2.2 + 0.25 * (1 - u) * v - (under ? 0.07 : 0), z0 + dz * u + nz * e]; }, under === flip), under ? '#dcdcd6' : WHITE);
  };
  eave(3.5, 9.05, 10.1, 2, 3.1, true);
  eave(-3.5, 9.05, -11.3, 0.6, 3.1, false);
  for (const s of [-1, 1]) k.box(0.62, 4.9, 0.62, WHITE, s * 3.15, 1.2, 8.55).box(0.8, 0.5, 0.8, '#dadad4', s * 3.15, f.ground(s * 3.15, 8.5) + 0.2, 8.55);
  f.posts([[3.15, 8.55], [-3.15, 8.55]], 0.38);
  for (const [x, z] of [[-1.6, 3], [1.6, 3], [-1.6, 6.6], [1.6, 6.6]]) { k.cyl(0.2, 0.2, 0.05, '#efefe9', x, 3.52, z, 12); lit.cyl(0.17, 0.17, 0.03, '#fff3d2', x, 3.48, z, 12); }

  const door: P2[] = [[-7.63, -1.28], [-5, 0.2], [5, 0.2], [6.15, -0.35], [10.1, 2], [0, -8], [-11.3, 0.6]];
  wrap(k, lit, door, (q, l, L, i) => {
    if (i === 4 || i === 5) return;
    const m = L / 2;
    const g: Gap[] = i === 1 ? [[m - doorW / 2, 0, m + doorW / 2, doorH], ...[-1, 1].flatMap((s): Gap[] => [[m + s * 2.35 - 0.85, 0.15, m + s * 2.35 + 0.85, 2.9], [m + s * 4 - 0.6, 0.15, m + s * 4 + 0.6, 2.9]])] : i === 3 || i === 6 ? [[m - 0.9, 0.5, m + 0.9, 2.6]] : [];
    pierced(q, [[0, -1.6], [L, -1.6], [L, 7], [0, 7]], g.map(box), WHITE, 0, 0.2);
    g.forEach((h, j) => { if (i !== 1 || j) glaze(q, l, h, r, { cols: 1, rows: 2, glass: ['#2f4247', '#3a5056'], frame: '#e8e9e6', z: -0.12, lit: 1, light: '#ffe9bd' }); });
  });

  const dome = new THREE.LatheGeometry(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 0.5; return new THREE.Vector2(8.2 * Math.cos(a) ** 0.92, 6.9 * Math.sin(a)); }), 36);
  k.add(dome, '#c3ccd4', 0, 15.1, Z - 1.6).last((g) => { const t = [new THREE.Color('#c6cfd7'), new THREE.Color('#aab5bf')]; recolor(g, (x, y, z) => t[Math.round((Math.atan2(x, z - Z + 1.6) / (Math.PI * 2)) * 36) & 1].clone().multiplyScalar(0.92 + ((y - 15) / 7) * 0.2)); });
  k.cyl(8.5, 8.6, 0.9, WHITE, 0, 14.7, Z - 1.6, 36).cyl(0.7, 0.9, 0.3, WHITE, 0, 22, Z - 1.6, 16).cyl(0.4, 0.5, 0.3, '#d9dde0', 0, 22.25, Z - 1.6, 12);
  for (const s of [-1, 1]) {
    const ry = s * 0.5;
    const cab = new Kit().box(6.4, 3, 5.2, WHITE, 0, 1.5, 0).box(7, 0.55, 5.8, BLUE, 0, 3.1, 0).box(6.6, 0.1, 5.4, ROOF, 0, 3.42, 0);
    for (const x of [-3, 0, 3]) cab.box(0.5, 3, 0.1, BLUE, x, 1.5, 2.63);
    k.stamp(cab, s * 13.2 - 1.4, 14.2, -21.5, ry);
  }
}

/** The blue round fountain with running water. */
function fountain(t: Town, f: Frame, k: Kit, z: number): void {
  const y = f.ground(0, z);
  k.add(new THREE.CylinderGeometry(2.3, 2.35, 0.7, 30, 1, true), '#2d86b8', 0, y + 0.3, z).add(new THREE.CylinderGeometry(1.95, 1.95, 0.5, 30, 1, true).scale(-1, 1, 1), '#58b4d8', 0, y + 0.42, z).add(new THREE.RingGeometry(1.95, 2.42, 30).rotateX(-Math.PI / 2), '#3b9cca', 0, y + 0.67, z);
  k.cyl(0.32, 0.5, 0.8, '#e9eef0', 0, y + 0.6, z, 14).lathe([[0.1, 0], [0.75, 0.22], [0.8, 0.3]], '#e9eef0', 0, y + 0.95, z, 18);
  const [c, g] = canvas(64, 256);
  const r = rng(91);
  for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(235,248,255,${0.12 + r() * 0.5})`; g.fillRect(r() * 64, r() * 256, 1 + r() * 2.4, 12 + r() * 60); }
  const flow = texture(c);
  const wet = new THREE.MeshBasicMaterial({ map: flow, transparent: true, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: CLIP });
  wet.userData.own = true;
  const jets = new Kit().lathe([[0.03, 0], [0.09, 0.9], [0.16, 1.35], [0.34, 1.5], [0.62, 1.25], [0.86, 0.6], [0.95, 0.05]], '#ffffff', 0, y + 1.25, z, 16).add(new THREE.CylinderGeometry(0.8, 1, 0.75, 18, 1, true), '#ffffff', 0, y + 0.88, z);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832; jets.tube([[Math.sin(a) * 1.85, y + 0.6, z + Math.cos(a) * 1.85], [Math.sin(a) * 1.5, y + 1.35, z + Math.cos(a) * 1.5], [Math.sin(a) * 0.95, y + 1.55, z + Math.cos(a) * 0.95], [Math.sin(a) * 0.55, y + 1.2, z + Math.cos(a) * 0.55]], 0.03, '#ffffff', 4); }
  const water = new THREE.Mesh(jets.geometry(), wet);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1.95, 30).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#3f9cc0', specular: '#ffffff', shininess: 90, clippingPlanes: CLIP }));
  pond.position.set(0, y + 0.5, z);
  f.group.add(water, pond);
  f.posts([[0, z]], 2.35);
  const [x, wz] = f.out(0, z);
  t.moving.push({ x, z: wz, far: 140, run: (dt) => { flow.offset.y = (flow.offset.y + dt * 1.1) % 1; pond.position.y = y + 0.5 + Math.sin(t.play.time * 5) * 0.012; } });
}

/** Forecourt, lens-shaped lawn, solar lamps, compound wall and gate. */
function grounds(t: Town, f: Frame): void {
  const { world } = t.play;
  const g = new THREE.Group();
  const [k, lit] = [new Kit(), new Kit()];
  const o = (p: P2[]): P2[] => p.map(([x, z]) => f.out(x, z));
  g.add(drape(world, o([[-64, 14], [-7, -3], [6, -3], [57, 14], [60, 34], [44, 52], [7, 62], [5, 104.5], [-5, 104.5], [-7, 62], [-50, 52], [-70, 34]]), 0.05, 'concrete', 6, '#fbfaf5'));
  const half = 37;
  const lens = (s: number): P2[] => Array.from({ length: 21 }, (_, i) => { const x = (i / 20) * 2 - 1; return [x * half * s, 30 - 15 * s * (1 - x * x) ** 0.86]; });
  const front = (s: number): P2[] => Array.from({ length: 21 }, (_, i) => { const x = 1 - (i / 20) * 2; return [x * half * s, 30 + 16.5 * s * (1 - x * x) ** 0.86]; });
  const edge = [...lens(1), ...front(1).slice(1, -1)];
  g.add(drape(world, o(edge), 0.09, 'grass', 7, '#dadbbb'));
  const disc = (z: number, R: number): P2[] => Array.from({ length: 28 }, (_, i) => [Math.sin((i / 28) * 6.2832) * R, z + Math.cos((i / 28) * 6.2832) * R]);
  g.add(drape(world, o([[-1.6, 14], [1.6, 14], [1.6, 19], [-1.6, 19]]), 0.12, 'pavers', 2, '#e8b0a4'), drape(world, o(disc(19.6, 3.3)), 0.14, 'concrete', 3), drape(world, o(disc(26.6, 4.6)), 0.13, 'pavers', 2.4, '#e2bfae'));
  const kerb = (p: P2[], closed: boolean): void => p.forEach((a, i) => {
    const b = p[(i + 1) % p.length];
    if (!closed && i === p.length - 1) return;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(L / 0.8));
    for (let j = 0; j < n; j++) { const [x, z] = mix(a, b, (j + 0.5) / n); k.box(0.16, 0.3, L / n, (i + j) % 2 ? '#2a2a2b' : '#f4f3ee', 0, 0, 0, [0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0], [x, f.ground(x, z) + 0.16, z]); }
  });
  kerb(edge, true);
  kerb(disc(26.6, 4.65), true);
  kerb([[-62.5, 27.8], [-14, 3.2]], false);
  kerb([[13, 5], [53.5, 29]], false);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832; k.ball(0.32, i % 2 ? '#5d7a3a' : '#7a3f52', Math.sin(a) * 5.4, f.ground(Math.sin(a) * 5.4, 26.6 + Math.cos(a) * 5.4) + 0.25, 26.6 + Math.cos(a) * 5.4, undefined, 7); }
  fountain(t, f, k, 26.6);

  const lamps: P2[] = [];
  for (const i of [1, 5, 8, 12, 15, 19]) lamps.push(mix([0, 30], lens(1)[i], 0.96));
  for (const i of [3, 6, 9, 11, 14, 17]) lamps.push(mix([0, 30], front(1)[i], 0.96));
  lamps.push([6.6, 74], [-6.6, 74], [6.6, 90], [-6.6, 90]);
  for (const [x, z] of lamps) {
    const y = f.ground(x, z);
    k.cyl(0.045, 0.07, 5, '#dfe2e2', x, y + 2.5, z, 8).box(1.05, 0.05, 0.7, '#28457f', 0, 0, 0, [0.6, 0.3, 0], [x, y + 5.1, z]).box(1.12, 0.03, 0.77, '#c9cdd0', 0, -0.03, 0, [0.6, 0.3, 0], [x, y + 5.1, z]).box(0.5, 0.05, 0.16, '#cfd4d6', x + 0.35, y + 4.4, z);
    lit.box(0.42, 0.03, 0.13, '#f4fbff', x + 0.37, y + 4.36, z);
  }
  f.posts(lamps, 0.12);
  g.add(pools(world, t, lamps.map(([x, z]) => [...f.out(x, z), 7.5, '#a9c4d8'])));

  const wall: P2[] = [f.out(4.9, 98), f.out(50, 98), [-667, 5284], [-695, 5263], [-727, 5257], [-770, 5283], [-836, 5272], [-852, 5290], [-850, 5318], [-796, 5342], [-786, 5396], [-744, 5398], [-706, 5380], f.out(-15, 98), f.out(-4.9, 98)];
  const w = new Kit();
  for (let i = 0; i + 1 < wall.length; i++) {
    const [a, b] = [wall[i], wall[i + 1]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(L / 3.2));
    const ry = Math.atan2(a[1] - b[1], b[0] - a[0]);
    for (let j = 0; j < n; j++) {
      const [x, z] = mix(a, b, (j + 0.5) / n);
      const [px, pz] = mix(a, b, j / n);
      const y = Math.max(world.ground(px, pz), world.ground(...mix(a, b, (j + 1) / n)));
      w.box(L / n, 2.2, 0.12, '#e7eaea', 0, 0, 0, [0, ry, 0], [x, y + 0.6, z]).box(L / n - 0.6, 1.1, 0.16, '#cfdde3', 0, 0, 0, [0, ry, 0], [x, y + 0.85, z]).box(0.3, 2.5, 0.3, '#f4f4f0', 0, 0, 0, [0, ry, 0], [px, y + 0.7, pz]);
    }
    world.block([{ x0: a[0], z0: a[1], x1: b[0], z1: b[1], r: 0.15 }]);
  }
  for (const s of [-1, 1]) {
    const y = f.ground(s * 5.2, 98);
    k.box(1, 4.6, 1, WHITE, s * 5.3, y + 1.7, 98).box(1.2, 0.2, 1.2, BLUE, s * 5.3, y + 4.05, 98).box(0.3, 0.34, 1.02, BLUE, s * 5.3, y + 1.2, 98);
    k.box(0.08, 1.9, 4.3, '#4b6a78', s * 4.75, y + 1.1, 95.6);
    for (let q = 0; q < 12; q++) k.box(0.1, 1.9, 0.05, '#2f4a58', s * 4.75, y + 1.1, 93.6 + q * 0.36);
    f.solid([[s * 5.3, 98, s * 5.3, 98, 0.55], [s * 4.75, 93.5, s * 4.75, 97.6, 0.08]]);
  }
  const gy = Math.max(f.ground(5, 98), f.ground(-5, 98));
  k.box(12.4, 0.35, 0.8, WHITE, 0, gy + 5.65, 98).box(12.4, 1.3, 0.3, WHITE, 0, gy + 4.95, 98).box(12.6, 0.12, 0.95, BLUE, 0, gy + 5.9, 98);
  for (const s of [-1, 1]) k.box(0.7, 1.6, 0.7, WHITE, s * 5.3, gy + 4.6, 98);
  for (const s of [1, -1]) {
    const name = letters(10.4, 1.15, [{ text: 'समाहरणालय, गोड्डा', y: 0.36, size: 0.5, color: '#1c5f86' }, { text: 'NEW COLLECTORATE, GODDA', y: 0.8, size: 0.26, color: '#1c5f86' }], { back: '#f7f7f3', px: 1024 });
    name.position.set(0, gy + 4.95, 98 + s * 0.17);
    if (s < 0) name.rotation.y = Math.PI;
    f.group.add(name);
  }
  const stand = (x: number, z: number, h: number): [number, number, number] => [...f.out(x, z), Math.PI - f.ry + h];
  const fleet: Parameters<typeof parked>[1] = [];
  for (let i = 0; i < 9; i++) fleet.push(['bike', 40 + i * 7, ...stand(-17.5 - i * 1.02, 6.7 + i * 0.52, 0.46)]);
  for (let i = 0; i < 6; i++) fleet.push(['bike', 90 + i * 5, ...stand(16 + i * 1.02, 8.7 + i * 0.6, -0.5)]);
  fleet.push(['car', 12, ...stand(-34, 17.5, 1.1)], ['car', 31, ...stand(22, 15.5, -1.2)]);
  g.add(parked(world, fleet), plain(w));
  f.group.add(plain(k), t.dark(lit));
  t.show(g, ...f.out(0, 20), 1100);
  t.clear((x, z) => { const [lx, lz] = f.into(x, z); return lx > -70 && lx < 62 && lz > -5 && lz < (Math.abs(lx) < 9 ? 106 : 55); }, ...f.out(0, 30), 120);
}

export function collectorate(t: Town): void {
  const { world, rooms } = t.play;
  const b = world.buildings[INDEX];
  const plan = rooms.plan(b);
  if (!plan) return;
  const [f, yard] = [Frame.of(world, plan), Frame.of(world, plan)];
  const [k, lit] = [new Kit(), new Kit()];
  const r = rng(b.seed);
  const steps: [number, number, number][] = [[0, 0.4, 4], [0.4, 0.45, -4], [0.45, 0.66, 4], [0.66, 0.83, 3], [0.83, 1, 2]];
  wing(k, lit, f, [[-11.3, 0.6], [-20.8, -18.2]], [[-57.7, 24], [-67.2, 5.3]], true, steps, r);
  wing(k, lit, f, [[10.1, 2], [19.7, -14.4]], [[48.9, 25.1], [58.7, 8.9]], false, steps, r);
  wing(k, lit, f, [[6.8, -28], [-13, -25.8]], [[-1.4, -92.1], [-21.2, -89.4]], false, [[0, 0.45, 4], [0.45, 0.5, -4], [0.5, 0.8, 4], [0.8, 1, 3]], r);
  const core: P2[] = [[19.7, -14.4], [12.8, -18.5], [12, -22.2], [8.6, -27], [6.8, -28], [-13, -25.8], [-15.9, -20.7], [-20.8, -18.2]];
  wrap(k, lit, core, (q, l, L, i) => {
    if (i === 4 || i === 7) return;
    if (L > 3.5) bays(q, l, L, 0.1, 4, 14.75, r);
    else q.box(L, 16.4, 0.2, WHITE, L / 2, 6.55, -0.1);
  });
  slab(k, [...core, [-11.3, 0.6], ...[-0.8, -0.5, -0.2, 0.1, 0.4, 0.7].map((a): P2 => [13.6 * Math.sin(a), -11.8 + 13.6 * Math.cos(a)]), [10.1, 2]], 14.1, 0.14, ROOF);
  drum(k, lit, f, plan.doorW, plan.doorH, r);
  doorframe(k, plan, '#e4e5e2');
  const name = letters(6.6, 1.7, [{ text: 'समाहरणालय', y: 0.3, size: 0.4, color: '#1f6c98' }, { text: 'गोड्डा · GODDA', y: 0.76, size: 0.25, color: '#1f6c98' }], { px: 768, thick: 0.08 });
  name.position.set(0, 5.85, 9.12);
  f.group.add(plain(k), t.dark(lit), name);
  leafs(t, f, plan, { glass: '#4b686f', frame: '#e4e5e2' });
  t.swap(b, f.group, 2000, 14.7);
  const s = new Kit();
  yard.steps(s, -3.2, 3.2, 0.2, '#dcdbd4');
  yard.group.add(plain(s));
  grounds(t, yard);
  t.show(yard.group, ...yard.out(0, 30), 1100);
}
