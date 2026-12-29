import * as THREE from 'three';
import { Kit } from '../models';
import type { Plan } from '../rooms';
import { rng, type World } from '../world';
import { box, doorframe, drape, Frame, glaze, leafs, letters, parked, pierced, plain, pools, Rods, shade, slab, wrap, type Gap, type P2, type Town } from './parts';

/** Axes in the middle of a mapped roof outline, +z out of the given edge. */
function under(world: World, pts: number[], front: number): { f: Frame; w: number; d: number } {
  const p = [0, 1, 2, 3].map((i): P2 => [pts[i * 2], pts[i * 2 + 1]]);
  const [mx, mz] = [0, 1].map((n) => p.reduce((s, q) => s + q[n], 0) / 4);
  const [a, b] = [p[front], p[(front + 1) % 4]];
  const [nx, nz] = [(a[0] + b[0]) / 2 - mx, (a[1] + b[1]) / 2 - mz];
  return { f: new Frame(world, mx, Math.max(...p.map((q) => world.ground(...q))), mz, Math.atan2(nx, nz)), w: Math.hypot(b[0] - a[0], b[1] - a[1]), d: Math.hypot(nx, nz) * 2 };
}

function pumpSign(t: Town, w: number, h: number, back: string, color: string): THREE.Mesh {
  return t.bright(letters(w, h, [{ text: 'पेट्रोल पंप', x: 0.03, align: 'left', y: 0.55, size: 0.78, color }, { text: 'PETROL PUMP', x: 0.97, align: 'right', y: 0.54, size: 0.56, color }], { back }), 0.7);
}

/** How far out the two front columns of the flat roof stand, clear of the lane. */
function columns(world: World, f: Frame, w: number, d: number): number {
  const clear = (x: number, z: number): boolean => { const n = world.nearest(...f.out(x, z), 8); return !n || n.dist > n.road.w / 2 + 0.8; };
  return [d / 2 - 1.4, d / 2 - 0.7, d / 2 - 2.2].find((z) => clear(-w / 2 + 2, z) && clear(w / 2 - 2, z)) ?? d / 2 - 0.7;
}

/** Where the pumps stand under the two mapped roofs, and the heading along the row: between the columns of one, in the middle of the other. */
export function pumpRows(world: World): { x: number; z: number; h: number }[] {
  return world.raw.marks.filter((m) => m.kind === 'fuelroof').slice(0, 2).map(({ pts }, i) => {
    const { f, w, d } = under(world, pts, i + 1);
    const [x, z] = f.out(0, i ? 0 : columns(world, f, w, d));
    return { x, z, h: i ? Math.PI - f.ry : -Math.PI / 2 - f.ry };
  });
}

/** Flat steel roof: the back stands on the office, the front on two clad columns beside the lane. */
function flatCanopy(t: Town): void {
  const { world } = t.play;
  const mark = world.raw.marks.filter((m) => m.kind === 'fuelroof')[0];
  if (!mark) return;
  const { f, w, d } = under(world, mark.pts, 1);
  f.group.name = 'civic:canopy1';
  const [k, lit] = [new Kit(), new Kit()];
  const row = columns(world, f, w, d);
  k.box(w, 0.3, d, '#d5d8d8', 0, 5.75, 0).box(w - 0.3, 0.04, d - 0.3, '#eef0ee', 0, 5.32, 0);
  for (let x = -w / 2 + 0.8; x < w / 2; x += 0.8) k.box(0.03, 0.03, d - 0.3, '#c6cac9', x, 5.29, 0);
  for (const [len, z, x, ry] of [[w, d / 2, 0, 0], [w, -d / 2, 0, 0], [d, 0, w / 2, Math.PI / 2], [d, 0, -w / 2, Math.PI / 2]]) k.stamp(new Kit().box(len + 0.12, 0.95, 0.12, '#f4f4f0', 0, 0, 0).box(len + 0.15, 0.17, 0.15, '#e07a26', 0, -0.33, 0).box(len + 0.15, 0.07, 0.15, '#3a6ea5', 0, -0.16, 0), x, 5.7, z, ry);
  for (const s of [-1, 1]) {
    const [x, g] = [s * (w / 2 - 2), f.ground(s * (w / 2 - 2), row)];
    k.box(0.42, 5.4 - g, 0.42, '#f1f1ed', x, (5.4 + g) / 2, row).box(0.8, 0.6, 0.8, '#a59d90', x, g + 0.1, row).box(0.46, 0.5, 0.46, '#e07a26', x, 4.6, row);
    for (let i = 0; i < 4; i++) k.box(0.48, 0.24, 0.48, i % 2 ? '#1c1c1d' : '#f0c33a', x, g + 0.52 + i * 0.24, row);
    k.box(0.22, 2.4, 0.22, '#c9cdcc', x, 4.3, -d / 2 + 1.6);
  }
  f.posts([[-w / 2 + 2, row], [w / 2 - 2, row]], 0.42);
  for (const x of [-w / 3, 0, w / 3]) for (const z of [1.5, d / 2 - 2.2]) { k.box(0.7, 0.06, 0.7, '#fbfbf7', x, 5.28, z); lit.box(0.6, 0.02, 0.6, '#fff8e4', x, 5.24, z); }
  const sign = pumpSign(t, 6.4, 0.5, '#f4f4f0', '#1f3f73');
  sign.position.set(0, 5.88, d / 2 + 0.09);
  f.group.add(plain(k), t.dark(lit), sign);
  t.show(f.group, f.x, f.z, 900);
  t.show(pools(world, t, [[...f.out(-3, 3), 6.5, '#fff2d0'], [...f.out(3, 3), 6.5, '#fff2d0']]), f.x, f.z, 500);
  t.clear((x, z) => { const [lx, lz] = f.into(x, z); return Math.abs(lx) < w / 2 + 1.5 && Math.abs(lz) < d / 2 + 1.5; }, f.x, f.z, 20);
}

/** Older concrete roof with two raised wings on Y-shaped pillars, away from the lane. */
function wingCanopy(t: Town): void {
  const { world, city } = t.play;
  const mark = world.raw.marks.filter((m) => m.kind === 'fuelroof')[1];
  if (!mark) return;
  const { f, w, d } = under(world, mark.pts, 2);
  f.group.name = 'civic:canopy2';
  const [k, lit] = [new Kit(), new Kit()];
  const [low, high] = [4.9, 6.1];
  k.prism([[-d / 2, high], [0, low], [d / 2, high], [d / 2, high + 0.22], [0, low + 0.42], [-d / 2, high + 0.22]], w, '#e9e4d3', 0, 0, 0, [0, Math.PI / 2, 0]);
  const tilt = Math.atan2(high - low, d / 2);
  for (const s of [-1, 1]) {
    k.box(w + 0.14, 0.62, 0.16, '#f3efe0', 0, high + 0.12, s * d / 2).box(w + 0.18, 0.16, 0.2, '#2f8a57', 0, high - 0.12, s * d / 2).box(w + 0.18, 0.1, 0.2, '#e3b23a', 0, high + 0.4, s * d / 2);
    for (const e of [-1, 1]) k.box(0.18, 0.34, d / 2 / Math.cos(tilt), '#2f8a57', 0, 0, 0, [-s * tilt, 0, 0], [(e * w) / 2, (low + high) / 2 + 0.16, (s * d) / 4]);
    const x = s * (w / 2 - 2.4);
    const g = f.ground(x, 0);
    k.box(0.62, low - g, 0.5, '#e9e4d3', x, (low + g) / 2, 0).box(1.2, 0.5, 3.4, '#b9b2a4', x, g + 0.05, 0).box(0.66, 0.9, 0.54, '#2f8a57', x, g + 0.75, 0);
    for (const q of [-1, 1]) k.prism([[0, low - 1.5], [q * 4.6, low + 0.62], [q * 4.6, low + 0.8], [0, low + 0.2]], 0.36, '#dcd6c3', 0, 0, 0, [0, -Math.PI / 2, 0], [x, 0, 0]);
    for (const [a, z] of [[-w / 4, 3.2], [w / 4, 3.2], [0, 6.6]]) { const y = low + (Math.abs(z) / (d / 2)) * (high - low) - 0.05; k.box(1.3, 0.05, 0.16, '#fafaf5', a, y, s * z); lit.box(1.24, 0.03, 0.1, '#eef4ff', a, y - 0.04, s * z); }
  }
  f.posts([[-w / 2 + 2.4, 0], [w / 2 - 2.4, 0]], 0.5);
  const sign = pumpSign(t, 5.6, 0.46, '#f3efe0', '#1f5c3b');
  sign.position.set(0, high + 0.13, d / 2 + 0.1);
  f.group.add(plain(k), t.dark(lit), sign);
  const b = world.buildings[12575];
  if (b && Math.hypot(b.cx - f.x, b.cz - f.z) < 6) { world.remove(b); city.replace(b.index, f.group, 900); } else t.show(f.group, f.x, f.z, 900);
  t.show(pools(world, t, [[...f.out(0, 4), 7, '#dfe9ff'], [...f.out(0, -4), 7, '#dfe9ff']]), f.x, f.z, 500);
  t.clear((x, z) => { const [lx, lz] = f.into(x, z); return Math.abs(lx) < w / 2 + 1.5 && Math.abs(lz) < d / 2 + 1.5; }, f.x, f.z, 20);
}

interface Site { t: Town; f: Frame; yard: Frame; k: Kit; s: Kit; lit: Kit; plan: Plan; x0: number; L: number; at: number; r: () => number }
type Edge = (o: Site, q: Kit, l: Kit, L: number, front: boolean) => void;

/** Sets up one public office: its walls edge by edge, then the parts of its front. */
function office(t: Town, index: number, top: number, roof: string, edge: Edge, finish: (o: Site) => void): void {
  const { world, rooms } = t.play;
  const b = world.buildings[index];
  const plan = rooms.plan(b);
  if (!plan) return;
  const [f, yard] = [Frame.of(world, plan), Frame.of(world, plan)];
  const ring = f.ring(b);
  const [p, q] = [ring[b.front], ring[(b.front + 1) % ring.length]];
  const o: Site = { t, f, yard, k: new Kit(), s: new Kit(), lit: new Kit(), plan, x0: p[0], L: q[0] - p[0], at: plan.door - p[0], r: rng(b.seed) };
  wrap(o.k, o.lit, ring, (kit, l, L, i) => edge(o, kit, l, L, i === b.front));
  slab(o.k, ring, top - 0.7, 0.16, roof);
  finish(o);
  f.group.add(plain(o.k), t.dark(o.lit));
  yard.group.add(plain(o.s));
  t.swap(b, f.group, 900, top);
  t.show(yard.group, b.cx, b.cz, 400);
  t.clear((x, z) => { const [lx, lz] = yard.into(x, z); return lx > p[0] - 1 && lx < q[0] + 1 && lz > -1 && lz < 6; }, b.cx, b.cz, 40);
}

const spread = (L: number, step: number): number[] => { const n = Math.max(1, Math.round(L / step)); return Array.from({ length: n }, (_, i) => ((i + 0.5) * L) / n); };
const door = (o: Site, front: boolean): Gap[] => (front ? [[o.at - o.plan.doorW / 2, 0, o.at + o.plan.doorW / 2, o.plan.doorH]] : []);
/** The stretches of a front wall left and right of the door. */
const beside = (o: Site, L: number, front: boolean): P2[] => (front ? [[0, o.at - o.plan.doorW / 2 - 0.14], [o.at + o.plan.doorW / 2 + 0.14, L]] : [[0, L]]);

/** Zila Parishad: two storeys in cream and maroon with arched hoods, a gable and a pillared porch. */
function zila(t: Town): void {
  const [CREAM, MAROON, TOP] = ['#efdcb4', '#8a3a34', 7.1];
  office(t, 10764, TOP, '#a39a8c', (o, q, l, L, front) => {
    const xs = spread(L, 2.9);
    const low = xs.filter((x) => !front || Math.abs(x - o.at) > 2.2).map((x): Gap => [x - 0.7, 0.95, x + 0.7, 2.4]);
    const high = xs.map((x): Gap => [x - 0.7, 4.3, x + 0.7, 5.6]);
    pierced(q, [[0, -1.6], [L, -1.6], [L, TOP], [0, TOP]], [...low, ...high, ...door(o, front)].map(box), CREAM);
    for (const g of [...low, ...high]) glaze(q, l, g, o.r, { glass: ['#3f4f52', '#4c5c5e'], frame: '#6d4a35', bars: 5, lit: 0.45 });
    for (const [a, , c, d] of high) q.add(new THREE.CircleGeometry(0.72, 14, 0, Math.PI), '#fbf1d8', (a + c) / 2, d + 0.12, 0.015).ring(0.78, 0.07, MAROON, (a + c) / 2, d + 0.12, 0.02, undefined, Math.PI).box(1.7, 0.09, 0.16, MAROON, (a + c) / 2, 4.22, 0.06);
    for (const [a, , c, d] of low) q.box(c - a + 0.5, 0.1, 0.5, MAROON, (a + c) / 2, d + 0.2, 0.22);
    for (const [a, c] of beside(o, L, front)) q.box(c - a, 1.9, 0.08, MAROON, (a + c) / 2, -0.65, 0.03);
    for (let i = 0; i <= xs.length; i++) { const x = Math.min(L - 0.17, Math.max(0.17, (i * L) / xs.length)); if (!front || Math.abs(x - o.at) > 1.7) q.box(0.34, TOP - 0.4, 0.14, '#fbf1d8', x, (TOP + 0.2) / 2, 0.05); }
    q.box(L, 0.3, 0.16, MAROON, L / 2, 3.42, 0.06).box(L + 0.2, 0.22, 0.5, MAROON, L / 2, TOP, 0.1);
    if (!front) { q.box(L, 0.7, 0.18, CREAM, L / 2, TOP + 0.4, -0.12); return; }
    for (let x = 0.25; x < L; x += 0.5) q.cyl(0.05, 0.1, 0.62, '#fbf1d8', x, TOP + 0.4, -0.05, 6);
    q.box(L, 0.13, 0.26, MAROON, L / 2, TOP + 0.76, -0.05);
  }, ({ f, yard, k, s, lit, plan, x0, L }) => {
    const c = plan.door;
    const m = x0 + L / 2;
    k.prism([[-4.9, 0], [4.9, 0], [4.9, 1.35], [2.9, 1.35], [0, 2.6], [-2.9, 1.35], [-4.9, 1.35]], 0.36, CREAM, m, TOP + 0.1, 0.12);
    for (const e of [-1, 1]) k.box(3.2, 0.14, 0.5, MAROON, 0, 0, 0, [0, 0, -e * 0.406], [m + e * 1.45, TOP + 2.12, 0.12]).box(2.1, 0.14, 0.5, MAROON, m + e * 3.95, TOP + 1.5, 0.12).ball(0.2, '#fbf1d8', m + e * 4.8, TOP + 1.7, 0.12);
    k.cyl(0.42, 0.42, 0.06, MAROON, 0, 0, 0, 18, [Math.PI / 2, 0, 0], [m, TOP + 1.85, 0.32]).cyl(0.32, 0.32, 0.07, '#fbf1d8', 0, 0, 0, 18, [Math.PI / 2, 0, 0], [m, TOP + 1.85, 0.32]);
    const name = t.bright(letters(8.8, 1.1, [{ text: 'जिला परिषद भवन, गोड्डा', y: 0.33, size: 0.5, color: '#fff6df' }, { text: 'ZILA PARISHAD BHAWAN, GODDA', y: 0.77, size: 0.27, color: '#fff6df' }], { back: MAROON, px: 1024 }));
    name.position.set(m, TOP + 0.76, 0.33);
    f.group.add(name);
    doorframe(k, plan, '#fbf1d8');
    leafs(t, f, plan, { color: '#6b3f2a' });

    s.box(6.6, 1.3, 4, '#b8a994', c, -0.66, 2.2).box(6.6, 0.3, 4.2, CREAM, c, 3.28, 2.25).box(6.76, 0.14, 4.36, MAROON, c, 3.44, 2.25);
    yard.deck(c - 3.3, 0.1, c + 3.3, 4.2, () => 0);
    yard.steps(s, c - 2.2, c + 2.2, 4.2, '#cbbca4');
    const feet = [-2.9, -2.1, 2.1, 2.9].map((x): P2 => [c + x, 3.8]);
    for (const [x, z] of feet) s.lathe([[0.27, 0], [0.27, 0.35], [0.2, 0.42], [0.18, 2.7], [0.28, 2.95], [0.28, 3.14]], '#fbf1d8', x, 0, z, 14).box(0.6, 0.12, 0.6, MAROON, x, 0.05, z);
    yard.posts(feet, 0.28);
    for (let x = -3.1; x < 3.2; x += 0.44) s.cyl(0.05, 0.09, 0.55, '#fbf1d8', c + x, 3.78, 4.2, 6);
    for (const e of [-1, 1]) { for (let z = 0.6; z < 4.1; z += 0.5) s.cyl(0.05, 0.09, 0.55, '#fbf1d8', c + e * 3.1, 3.78, z, 6); s.box(0.22, 0.1, 4, MAROON, c + e * 3.1, 4.1, 2.2); }
    s.box(6.4, 0.1, 0.22, MAROON, c, 4.1, 4.2);
    lit.box(1.2, 0.04, 0.1, '#f2f6ff', c, 3.1, 2.2);
    t.show(pools(t.play.world, t, [[...yard.out(c, 3), 6, '#e8efff']]), f.x, f.z, 400);
    t.show(parked(t.play.world, [0, 1, 2, 3].map((i): ['bike', number, number, number, number] => ['bike', 700 + i, ...yard.out(x0 + 1.6 + i * 0.95, 2.4), Math.PI - plan.ry])), f.x, f.z, 250);
  });
}

/** Nagar Parishad: one low storey in pink behind a long white verandah, with the two waste bins at the steps. */
function nagar(t: Town): void {
  const [PINK, ROSE, WHITE, GREEN, TOP, D] = ['#f0c4b6', '#b8655a', '#f7f3ea', '#2f7359', 4.1, 1.95];
  office(t, 12963, TOP, '#a8a094', (o, q, l, L, front) => {
    const xs = spread(L, front ? 3.1 : 2.8).filter((x) => !front || Math.abs(x - o.at) > 1.9);
    const doors = front ? xs.filter((_, i) => i % 3 === 1) : [];
    const gaps = xs.filter((x) => !doors.includes(x)).map((x): Gap => [x - 0.6, 0.95, x + 0.6, 2.3]);
    pierced(q, [[0, -1.6], [L, -1.6], [L, TOP], [0, TOP]], [...gaps, ...door(o, front)].map(box), PINK);
    for (const g of gaps) {
      glaze(q, l, g, o.r, { glass: ['#40534e', '#4e625a'], frame: WHITE, bars: 4, lit: 0.6 });
      for (const e of [-1, 1]) q.box(0.6, 1.36, 0.05, GREEN, (g[0] + g[2]) / 2 + e * 0.93, 1.62, 0.04).box(0.44, 1.14, 0.06, shade(GREEN, 1.3), (g[0] + g[2]) / 2 + e * 0.93, 1.62, 0.045);
    }
    for (const x of doors) for (const e of [-1, 1]) q.box(0.52, 2.1, 0.07, GREEN, x + e * 0.27, 1.05, 0.03).box(0.36, 0.8, 0.09, shade(GREEN, 1.3), x + e * 0.27, 1.55, 0.035).box(0.36, 0.7, 0.09, shade(GREEN, 1.3), x + e * 0.27, 0.55, 0.035);
    for (const [a, c] of beside(o, L, front)) q.box(c - a, 2.4, 0.03, ROSE, (a + c) / 2, -0.4, 0.01).box(c - a, 0.06, 0.06, WHITE, (a + c) / 2, 0.8, 0.02);
    q.box(L + 0.1, 0.16, 0.36, WHITE, L / 2, TOP, 0.05);
    if (!front) q.box(L, 0.12, 0.5, WHITE, L / 2, 2.6, 0.2);
  }, ({ f, yard, k, s, lit, plan, x0, L }) => {
    const c = plan.door;
    const [m, z] = [x0 + L / 2, 0.2 + D - 0.24];
    doorframe(k, plan, WHITE);
    leafs(t, f, plan, { color: GREEN });
    s.box(L, 1.4, D, '#b7a898', m, -0.71, 0.2 + D / 2).box(L + 0.5, 0.17, D + 0.5, WHITE, m, 3.12, 0.2 + D / 2 + 0.2).box(L + 0.56, 0.3, 0.1, ROSE, m, 3.1, 0.2 + D + 0.45).box(L, 0.3, 0.26, WHITE, m, 2.9, z);
    yard.deck(x0, 0.1, x0 + L, 0.2 + D, () => 0);
    yard.steps(s, c - 1.75, c + 1.75, 0.2 + D, '#c9bba6');
    const at = [c - 2.05, c + 2.05];
    for (let x = c - 5; x > x0 + 0.1; x -= 2.95) at.push(x);
    for (let x = c + 5; x < x0 + L - 0.1; x += 2.95) at.push(x);
    at.push(x0 + 0.2, x0 + L - 0.2);
    at.sort((a, b) => a - b);
    const posts = at.filter((x, i) => !i || x - at[i - 1] > 0.9);
    for (const x of posts) s.box(0.34, 2.8, 0.34, WHITE, x, 1.4, z).box(0.42, 0.5, 0.42, ROSE, x, 0.25, z).box(0.46, 0.12, 0.46, ROSE, x, 2.7, z);
    yard.posts(posts.map((x): P2 => [x, z]), 0.24);
    const rail = new Rods(4);
    posts.slice(1).forEach((x, i) => {
      const a = posts[i];
      if (a < c && x > c) return;
      for (const y of [0.14, 0.82]) rail.add([a, y, z], [x, y, z], 0.025);
      for (let q = a + 0.3; q < x - 0.2; q += 0.16) rail.add([q, 0.14, z], [q, 0.82, z], 0.012);
      yard.solid([[a, z, x, z, 0.08, 1]]);
    });
    rail.into(s, GREEN);
    s.box(9.4, 1.36, 0.16, WHITE, c, 3.86, 0.2 + D + 0.3);
    for (const e of [-1, 1]) s.box(0.3, 1.7, 0.3, ROSE, c + e * 4.75, 3.95, 0.2 + D + 0.3);
    const name = t.bright(letters(9, 1.12, [{ text: 'नगर परिषद, गोड्डा', y: 0.35, size: 0.56, color: '#ffffff' }, { text: 'NAGAR PARISHAD, GODDA', y: 0.79, size: 0.26, color: '#ffe9a8' }], { back: '#1c5b47', px: 1024 }));
    name.position.set(c, 3.87, 0.2 + D + 0.4);
    yard.group.add(name);
    s.box(1.9, 0.06, 0.4, '#7a5a3c', x0 + 4.4, 0.45, 0.6).box(0.08, 0.44, 0.36, '#5a4330', x0 + 3.6, 0.22, 0.6).box(0.08, 0.44, 0.36, '#5a4330', x0 + 5.2, 0.22, 0.6).box(1.5, 0.95, 0.06, '#5a4330', x0 + L - 4, 1.7, 0.25).box(1.36, 0.8, 0.07, '#2f5f4c', x0 + L - 4, 1.7, 0.26);
    for (let i = 0; i < 5; i++) s.box(0.22, 0.3, 0.02, ['#f6f2e4', '#efe6c8', '#fbfaf4'][i % 3], x0 + L - 4.5 + i * 0.25, 1.62 + (i % 2) * 0.16, 0.31);
    const bins: [number, string, string][] = [[2.7, '#2c7a45', 'गीला कचरा'], [3.6, '#2a5f9e', 'सूखा कचरा']];
    for (const [x, color, text] of bins) {
      const [bx, bz] = [c + x, 0.2 + D + 0.75];
      const g = yard.ground(bx, bz);
      s.add(new THREE.CylinderGeometry(0.42, 0.32, 0.9, 4).rotateY(Math.PI / 4), color, bx, g + 0.55, bz).box(0.66, 0.08, 0.68, shade(color, 0.8), bx, g + 1.03, bz).cyl(0.09, 0.09, 0.62, '#1b1b1c', 0, 0, 0, 10, [0, 0, Math.PI / 2], [bx, g + 0.09, bz - 0.26]);
      const tag = letters(0.42, 0.2, [{ text, y: 0.55, size: 0.62 }], { back: color, px: 128 });
      tag.position.set(bx, g + 0.68, bz + 0.3);
      yard.group.add(tag);
    }
    yard.posts(bins.map(([x]): P2 => [c + x, 0.2 + D + 0.75]), 0.36);
    for (const x of [c - 7, c, c + 7]) lit.box(1.2, 0.04, 0.08, '#f2f6ff', x, 2.94, 0.2 + D / 2);
    t.show(pools(t.play.world, t, [-7, 0, 7].map((x): [number, number, number, string] => [...yard.out(c + x, 2.6), 4.5, '#e6eeff'])), f.x, f.z, 400);
  });
}

/** Vikas Bhawan: a narrow yellow block with green egg-crate sunshades, tall fins and a board on the roof. */
function vikas(t: Town): void {
  const [YELLOW, GREEN, PALE, TOP] = ['#f2d27a', '#2f7d5a', '#fbf0c9', 7.2];
  office(t, 10776, TOP, '#9f9a8b', (o, q, l, L, front) => {
    const tall: Gap[] = front ? [[o.at - 1.55, 3.55, o.at + 1.55, 6.35]] : [];
    const gaps = front ? [] : spread(L, 2.7).flatMap((x): Gap[] => [[x - 0.75, 0.95, x + 0.75, 2.3], [x - 0.75, 4.25, x + 0.75, 5.6]]);
    pierced(q, [[0, -1.6], [L, -1.6], [L, TOP], [0, TOP]], [...gaps, ...tall, ...door(o, front)].map(box), YELLOW);
    for (const g of tall) { glaze(q, l, g, o.r, { cols: 4, rows: 3, glass: ['#4d6a66', '#5b7a74'], frame: '#dfe3df', lit: 1 }); for (let i = 0; i <= 5; i++) q.box(0.12, 3.5, 0.62, GREEN, g[0] + (i * 3.1) / 5, 4.95, 0.28); q.box(3.5, 0.12, 0.7, GREEN, o.at, 6.72, 0.3); }
    for (const g of gaps) {
      glaze(q, l, g, o.r, { glass: ['#4d5f5a', '#5a6d66'], frame: '#dfe3df', bars: 4, lit: 0.5 });
      const [m, y] = [(g[0] + g[2]) / 2, (g[1] + g[3]) / 2];
      for (const e of [-1, 1]) q.box(0.1, 1.6, 0.46, GREEN, m + e * 0.86, y, 0.2).box(1.82, 0.1, 0.46, GREEN, m, y + e * 0.76, 0.2);
      q.box(0.06, 1.5, 0.4, PALE, m, y, 0.2);
    }
    for (const [a, c] of beside(o, L, front)) q.box(c - a, 1.95, 0.05, GREEN, (a + c) / 2, -0.65, 0.02);
    q.box(L, 0.26, 0.1, PALE, L / 2, 3.15, 0.03).box(L + 0.1, 0.5, 0.22, GREEN, L / 2, TOP + 0.1, 0);
    if (!front) q.cyl(0.055, 0.055, TOP + 0.6, '#8b8f8a', L - 0.4, TOP / 2 - 0.3, 0.08, 8);
  }, ({ f, yard, k, s, lit, plan, x0, L }) => {
    const c = plan.door;
    const m = x0 + L / 2;
    doorframe(k, plan, PALE);
    leafs(t, f, plan, { glass: '#4a625c', frame: '#dfe3df' });
    const name = t.bright(letters(5.1, 1.25, [{ text: 'विकास भवन, गोड्डा', y: 0.36, size: 0.5, color: '#ffffff' }, { text: 'VIKAS BHAWAN, GODDA', y: 0.78, size: 0.25, color: '#fdeeb4' }], { back: '#1f4f86', edge: '#ffffff', px: 768 }));
    name.position.set(m, TOP + 1.25, 0.12);
    f.group.add(name);
    k.box(5.2, 1.34, 0.08, '#5d6a72', m, TOP + 1.25, 0.06);
    for (const e of [-1, 0, 1]) k.box(0.08, 1.9, 0.08, '#4d575c', m + e * 2.3, TOP + 0.95, 0).box(0.06, 1.9, 0.06, '#4d575c', 0, 0, 0, [0.6, 0, 0], [m + e * 2.3, TOP + 0.95, -0.55]);
    k.cyl(0.6, 0.64, 1.3, '#1e2023', m, TOP + 0.2, -7, 14).cyl(0.3, 0.55, 0.25, '#1e2023', m, TOP + 0.97, -7, 14).box(2.6, 2.3, 2.6, YELLOW, m - 0.6, TOP + 0.4, -4).box(3, 0.14, 3, GREEN, m - 0.6, TOP + 1.6, -4);

    const nose = Array.from({ length: 13 }, (_, i): P2 => { const a = (i / 12) * Math.PI; return [c + Math.cos(a) * 2.2, 1.3 + Math.sin(a) * 1.4]; });
    slab(s, [[c - 2.2, 0.2], [c + 2.2, 0.2], ...nose], 2.72, 0.24, GREEN);
    slab(s, [[c - 2.1, 0.2], [c + 2.1, 0.2], ...nose.map(([x, z]): P2 => [c + (x - c) * 0.955, z - 0.05])], 2.68, 0.05, PALE);
    const feet: P2[] = [[c - 1.6, 1.9], [c + 1.6, 1.9]];
    for (const [x, z] of feet) { const g = yard.ground(x, z); s.cyl(0.13, 0.13, 2.7 - g, PALE, x, (2.7 + g) / 2, z, 14).cyl(0.17, 0.19, 0.4, GREEN, x, g + 0.2, z, 14); }
    yard.posts(feet, 0.2);
    yard.steps(s, c - 1.35, c + 1.35, 0.2, '#c2b9a2');
    lit.cyl(0.16, 0.16, 0.03, '#fff3d6', c, 2.66, 1.2, 12);
    t.show(drape(t.play.world, [yard.out(c - 2.4, 0.2), yard.out(c + 2.4, 0.2), yard.out(c + 2.4, 5.4), yard.out(c - 2.4, 5.4)], 0.04, 'concrete', 3, '#efe9da'), f.x, f.z, 300);
    t.show(pools(t.play.world, t, [[...yard.out(c, 2), 5, '#ffe9b8']]), f.x, f.z, 400);
  });
}

export const extras = [flatCanopy, wingCanopy, zila, nagar, vikas];
