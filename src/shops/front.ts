import { chair, hangCloth, hangShirt, mannequin, packs, rack, sack, stool, strings, strip, tyre, type Shop } from './parts';
import { BRIGHT, CLOTHS, pick, STEEL, type Stock } from './stock';

type Awning = 'tin' | 'stripes' | 'tarp' | 'slab' | 'thatch' | 'none';
/** The roof over a shop door, in the ways seen on small-town streets. */
function awning(q: Shop, kind: Awning, color: string): void {
  const { s } = q;
  const { doorW, doorH } = q.f.plan;
  const W = Math.min(q.w + 0.2, doorW + 0.7);
  const y = doorH + 0.3;
  q.out();
  if (kind === 'none') return;
  if (kind === 'slab') { s.box(W, 0.1, 0.8, '#b9b0a0', 0, y - 0.02, 0.42).box(W, 0.06, 0.03, color, 0, y - 0.02, 0.83); return; }
  const [deep, tilt] = kind === 'tarp' ? [1.35, 0.2] : [1.15, 0.3];
  if (kind === 'stripes') { const n = Math.round(W / 0.28); for (let i = 0; i < n; i++) { const [x, c] = [((i + 0.5) / n - 0.5) * W, i % 2 ? '#f0e8d4' : color]; s.box(W / n, 0.02, deep, c, x, y - 0.16, deep / 2, 0, tilt).box(W / n, 0.16, 0.012, c, x, y - 0.4, deep * 0.98); } }
  else if (kind === 'tin') { s.box(W, 0.025, deep, color, 0, y - 0.16, deep / 2, 0, tilt); const n = Math.round(W / 0.2); for (let i = 0; i <= n; i++) s.box(0.03, 0.03, deep, '#8d9296', (i / n - 0.5) * W, y - 0.145, deep / 2, 0, tilt); }
  else if (kind === 'thatch') { s.box(W, 0.12, deep, '#a5854e', 0, y - 0.14, deep / 2, 0, tilt); for (let i = 0; i < Math.round(W / 0.16); i++) s.box(0.05, 0.18, 0.03, i % 2 ? '#8f7040' : '#b59860', (i + 0.5) * 0.16 - W / 2, y - 0.38, deep * 0.97, 0, 0, (q.r() - 0.5) * 0.4); }
  else s.box(W + 0.3, 0.015, deep, color, 0, y - 0.13, deep / 2, 0, tilt).box(W + 0.3, 0.1, 0.02, color, 0, y - 0.3, deep * 0.98);
  for (const e of [-1, 1]) { if (kind === 'tarp' || kind === 'thatch') { const g = ground(q, (e * W) / 2, deep); s.at(0, 0.24).box(0.045, y - 0.27 - g, 0.045, '#8f6a42', (e * W) / 2, (y - 0.27 + g) / 2, deep * 0.95); } else s.box(0.025, 0.025, deep * 1.05, '#5f666a', (e * (W - 0.1)) / 2, y - 0.42, deep * 0.45, 0, -0.32); }
}
/** Height of the street at a point in front of the shop, seen from the shop floor. */
function ground(q: Shop, x: number, z: number): number {
  const [wx, wz] = q.f.world(x, z + 0.24);
  return q.f.play.world.ground(wx, wz) - q.f.plan.y + 0.02;
}
/** True when a thing may stand on the street here: off the road, clear of walls, not in anybody's way. */
export function clear(q: Shop, x: number, z = 0.6, half = 0.3): boolean {
  const { world } = q.f.play;
  return [-half, half].every((o) => {
    const [wx, wz] = q.f.world(x + o, z + 0.24);
    const n = world.nearest(wx, wz, 9);
    return (!n || n.dist > n.road.w / 2 + 0.15) && !world.buildingAt(wx, wz);
  });
}
/** Puts something at one or both sides of the door, leaving the middle free. */
function stand(q: Shop, half: number, draw: (s: Stock, x: number, y: number, z: number, e: number) => void, z = 0.45, sides: number[] = [-1, 1]): void {
  const { plan } = q.f;
  const [gx, gz] = q.f.world(0, 1.1);
  const steps = plan.y - q.f.play.world.ground(gx, gz) > 0.16 ? plan.doorW / 2 + 0.3 : 0;
  for (const e of sides) {
    const x = e * Math.max(steps + half, Math.min(q.w / 2 + 0.1 - half, Math.max(1.05 + half, plan.doorW / 2 + half * 0.2)));
    if (Math.abs(x) - half < 0.72 || Math.abs(x) + half > q.w / 2 + 0.55 || !clear(q, x, z, half)) continue;
    draw(q.s.at(0, 0.24), x, ground(q, x, z), z, e);
    q.f.solid(x - half, z + 0.24 - half, x + half, z + 0.24 + half);
  }
}
const over = (q: Shop, step: number, z: number, draw: (s: Stock) => (x: number, y: number, i: number) => void, keep = 0): void => {
  const { doorW, doorH } = q.f.plan;
  const s = q.out();
  const d = draw(s);
  strings(q, s, -doorW / 2 + 0.05, doorW / 2 - 0.05, doorH + 0.02, z, step, (x, y, i) => { if (Math.abs(x) >= keep) d(x, y, i); });
};
const banner = (q: Shop, colors: string[]): void => { const { s } = q; const { doorW, doorH } = q.f.plan; q.out(); const W = doorW + 0.3; s.box(W, 0.26, 0.02, colors[0], 0, doorH + 0.22, 0.44); for (let i = 0; i < 3; i++) s.box(W * 0.2, 0.17, 0.024, colors[1 + (i % (colors.length - 1))], (i - 1) * W * 0.3, doorH + 0.22, 0.44); };

/** How each kind of shop spills onto the street. */
export const FRONTS: Record<string, (q: Shop) => void> = {
  kirana(q) {
    const { r } = q;
    awning(q, pick(r, ['tin', 'tarp', 'stripes', 'slab'] as const), pick(r, ['#8d9aa0', '#2d6aa8', '#c8362c', '#3f8a52']));
    over(q, 0.2, 0.36, (s) => strip(q, s, 0.36, 0.5), Math.min(0.75, q.f.plan.doorW / 2 - 0.35));
    stand(q, 0.28, (s, x, y, z, e) => { if (e > 0) { s.at(0, 0.24, 0, y); sack(s, x, z, 0.25, 0.5, '#d8a03a'); } else s.box(0.5, 0.34, 0.34, '#c8362c', x, y + 0.17, z).box(0.5, 0.34, 0.34, '#2d6aa8', x, y + 0.52, z).box(0.46, 0.1, 0.35, '#f4ecd6', x, y + 0.52, z); });
  },
  sweets(q) {
    awning(q, 'stripes', pick(q.r, ['#d9652a', '#c8362c', '#e2a72e']));
    banner(q, ['#f3e2b0', '#d9452f', '#e8821e', '#3f8a52']);
    stand(q, 0.3, (s, x, y, z) => { chair(s.at(0, 0.24, 0, y), x, z, Math.PI, '#e8e2d2'); }, 0.5, [q.m]);
  },
  chai(q) {
    awning(q, pick(q.r, ['thatch', 'tarp', 'tin'] as const), pick(q.r, ['#2f5f9a', '#d9752a', '#7f8a8e']));
    stand(q, 0.34, (s, x, y, z, e) => { if (e === q.m) { s.box(0.32, 0.42, 0.66, '#7a5233', x, y + 0.21, z); s.at(0, 0.24, 0, y); s.rod(0.034, 0.08, '#b5643c', x, 0.46, z, 7, 1.3); } else { s.at(0, 0.24, 0, y); s.rod(0.2, 0.5, '#8d9296', x, 0.25, z, 10).rod(0.12, 0.05, '#23262a', x, 0.52, z, 8); } });
  },
  dhaba(q) {
    awning(q, pick(q.r, ['tarp', 'tin', 'thatch'] as const), pick(q.r, ['#d9652a', '#5f8f6a', '#2d6aa8']));
    stand(q, 0.36, (s, x, y, z, e) => { if (e === q.m) { s.box(0.66, 0.6, 0.55, '#a8543a', x, y + 0.3, z).rod(0.26, 0.2, '#6a5a4a', x, y + 0.7, z, 12, 0.8).rod(0.18, 0.02, '#1d1410', x, y + 0.81, z, 10); q.f.glow.cyl(0.15, 0.15, 0.01, '#e8501e', x, y + 0.825, z + 0.24, 10); } else { stool(s.at(0, 0.24, 0, y), x, z, 0.42, '#c8362c'); } });
  },
  diner(q) {
    awning(q, 'slab', '#8a2f26');
    banner(q, ['#23262a', '#f0d04a', '#c8362c']);
    stand(q, 0.26, (s, x, y, z) => { s.box(0.4, 0.3, 0.4, '#8a4a32', x, y + 0.15, z).ball(0.26, '#4f7a3a', x, y + 0.55, z, 1.3); });
  },
  bakery(q) {
    awning(q, 'stripes', '#d1708a');
    stand(q, 0.3, (s, x, y, z) => { s.box(0.55, 1.1, 0.5, '#e8e2d2', x, y + 0.55, z).box(0.5, 0.5, 0.52, '#9fc4d0', x, y + 0.75, z).box(0.55, 0.05, 0.5, '#c8362c', x, y + 1.12, z); }, 0.45, [q.m]);
  },
  saree(q) {
    awning(q, 'slab', pick(q.r, CLOTHS));
    over(q, 0.4, 0.34, (s) => hangCloth(q, s, 0.34, 0.95, 0.34), Math.min(0.9, q.f.plan.doorW / 2 - 0.3));
    stand(q, 0.26, (s, x, y, z) => mannequin(s.at(0, 0.24, 0, y), x, z, Math.PI, pick(q.r, CLOTHS), pick(q.r, CLOTHS), true));
  },
  clothes(q) {
    awning(q, pick(q.r, ['slab', 'stripes', 'none'] as const), pick(q.r, ['#2b3560', '#1f8f95', '#c8362c']));
    over(q, 0.52, 0.36, (s) => hangShirt(q, s, 0.36), Math.min(0.85, q.f.plan.doorW / 2 - 0.35));
    stand(q, 0.26, (s, x, y, z, e) => mannequin(s.at(0, 0.24, 0, y), x, z, e * 0.4, pick(q.r, CLOTHS), pick(q.r, ['#2b2f3a', '#4a4238', '#31405a'])));
  },
  tailor(q) {
    awning(q, pick(q.r, ['tin', 'tarp', 'slab'] as const), pick(q.r, ['#7f8a8e', '#8c3f86']));
    over(q, 0.5, 0.34, (s) => (q.r() < 0.5 ? hangShirt(q, s, 0.34) : hangCloth(q, s, 0.34, 0.7, 0.3)), Math.min(0.9, q.f.plan.doorW / 2 - 0.3));
  },
  shoes(q) {
    awning(q, 'stripes', pick(q.r, ['#2d6aa8', '#23262a']));
    stand(q, 0.36, (s, x, y, z) => { for (let k = 0; k < 4; k++) { s.box(0.7, 0.02, 0.2, STEEL, x, y + 0.25 + k * 0.27, z + 0.12 - k * 0.09, 0, 0.35); for (let i = 0; i < 4; i++) s.box(0.07, 0.05, 0.19, pick(q.r, ['#1d1b1a', '#7a4a28', '#b8322a', '#e9e6de', '#2d6aa8']), x - 0.25 + i * 0.165, y + 0.29 + k * 0.27, z + 0.12 - k * 0.09, 0, 0.35); } });
    over(q, 0.24, 0.34, (s) => (x, y) => { s.box(0.07, 0.2, 0.05, pick(q.r, BRIGHT), x - 0.05, y - 0.16, 0.34, 0, 0, 0.1).box(0.07, 0.2, 0.05, pick(q.r, BRIGHT), x + 0.05, y - 0.16, 0.34, 0, 0, -0.1); }, 0.8);
  },
  mobile(q) {
    banner(q, pick(q.r, [['#1f3f9a', '#ffffff', '#f0d04a'], ['#d9652a', '#ffffff', '#23262a'], ['#1f8f95', '#f0d04a', '#ffffff']]));
    const { s } = q;
    const { doorW, doorH } = q.f.plan;
    q.out();
    for (const e of [-1, 1]) if (q.w / 2 - doorW / 2 > 0.3) s.box(0.5, 1.5, 0.03, pick(q.r, BRIGHT), e * (doorW / 2 + 0.36), doorH * 0.55, 0.04).box(0.3, 0.62, 0.035, '#23262a', e * (doorW / 2 + 0.36), doorH * 0.6, 0.045).box(0.26, 0.54, 0.04, '#9fd0ea', e * (doorW / 2 + 0.36), doorH * 0.6, 0.045);
    stand(q, 0.24, (t, x, y, z) => { t.box(0.46, 1.15, 0.03, '#f4f1ea', x, y + 0.6, z, 0, -0.14).box(0.3, 0.55, 0.035, pick(q.r, BRIGHT), x, y + 0.7, z + 0.01, 0, -0.14).box(0.4, 0.05, 0.4, '#5f666a', x, y + 0.03, z); }, 0.5, [q.m]);
  },
  medicine(q) {
    awning(q, 'slab', '#2f7a4a');
    const { s } = q;
    const { doorW, doorH } = q.f.plan;
    q.out();
    const x = q.m * Math.min(doorW / 2 + 0.22, q.w / 2);
    s.box(0.5, 0.5, 0.1, '#f8f8f4', x, doorH + 0.05, 0.62).box(0.36, 0.11, 0.12, '#c8202c', x, doorH + 0.05, 0.62).box(0.11, 0.36, 0.12, '#c8202c', x, doorH + 0.05, 0.62);
    stand(q, 0.42, (t, a, y, z) => { t.box(0.8, 0.04, 0.3, '#9fc4c0', a, y + 0.43, z); for (const e of [-0.32, 0.32]) t.box(0.05, 0.42, 0.26, STEEL, a + e, y + 0.21, z); }, 0.4, [q.m]);
  },
  jewel(q) {
    const { s } = q;
    const { doorW, doorH } = q.f.plan;
    q.out();
    s.box(doorW + 0.6, 0.12, 0.5, '#c9973e', 0, doorH + 0.28, 0.28).box(doorW + 0.5, 0.05, 0.52, '#7a1f33', 0, doorH + 0.21, 0.28);
    for (const e of [-1, 1]) s.box(0.2, doorH, 0.14, '#7a1f33', e * (doorW / 2 + 0.17), doorH / 2, 0.08).box(0.06, doorH * 0.9, 0.16, '#c9973e', e * (doorW / 2 + 0.17), doorH / 2, 0.08);
    for (let i = 0; i < 9; i++) s.ball(0.045, i % 2 ? '#f0a020' : '#e8651f', (i / 8 - 0.5) * doorW, doorH - 0.06 - Math.sin((i / 8) * Math.PI) * 0.16, 0.32);
  },
  hardware(q) {
    awning(q, 'tin', '#8d9296');
    over(q, 0.34, 0.36, (s) => (x, y, i) => { if (i % 3 === 0) s.rod(0.13, 0.05, ['#d9a92f', '#2d6aa8', '#3f8a52'][i % 9 % 3], x, y - 0.24, 0.36, 12, 1, Math.PI / 2).rod(0.07, 0.055, '#a8543a', x, y - 0.24, 0.36, 8, 1, Math.PI / 2); else s.rod(0.1, 0.2, pick(q.r, BRIGHT), x, y - 0.26, 0.36, 8, 1.2); }, 0.8);
    stand(q, 0.32, (s, x, y, z, e) => { if (e === q.m) for (let i = 0; i < 6; i++) s.rod(0.035, 1.7 + (i % 3) * 0.1, i % 2 ? '#e8e2d2' : '#6d7073', x - 0.2 + i * 0.08, y + 0.86, z - 0.12 + (i % 2) * 0.06, 7, 1, -0.12); else for (let k = 0; k < 3; k++) s.box(0.55, 0.15, 0.4, k % 2 ? '#a9a197' : '#9a9285', x, y + 0.08 + k * 0.16, z, k * 0.06); });
  },
  books(q) {
    awning(q, pick(q.r, ['stripes', 'tarp'] as const), pick(q.r, ['#2f6b3f', '#8c3f86']));
    over(q, 0.3, 0.34, (s) => (x, y, i) => { s.box(0.24, 0.3, 0.02, BRIGHT[i % 9], x, y - 0.2, 0.34).box(0.18, 0.1, 0.024, '#f4ecd6', x, y - 0.15, 0.34); }, 0.8);
    stand(q, 0.36, (s, x, y, z) => { s.box(0.7, 0.6, 0.5, '#8f6a42', x, y + 0.3, z); for (let i = 0; i < 8; i++) s.box(0.14, 0.03 + (i % 3) * 0.02, 0.2, BRIGHT[i % 10], x - 0.25 + (i % 4) * 0.166, y + 0.63, z - 0.12 + Math.floor(i / 4) * 0.24); });
  },
  cycle(q) {
    awning(q, 'tarp', pick(q.r, ['#d9652a', '#2d6aa8']));
    over(q, 0.5, 0.34, (s) => (x, y) => { s.rod(0.26, 0.03, '#1d1d1f', x, y - 0.32, 0.34, 14, 1, Math.PI / 2).rod(0.235, 0.034, '#c9c4b6', x, y - 0.32, 0.34, 14, 1, Math.PI / 2).rod(0.03, 0.05, STEEL, x, y - 0.32, 0.34, 6, 1, Math.PI / 2); }, 0.9);
    stand(q, 0.34, (s, x, y, z) => { s.rod(0.26, 0.2, '#5f8fa8', x, y + 0.1, z, 12, 1.1).rod(0.27, 0.01, '#4f6a5c', x, y + 0.2, z, 12); }, 0.45, [q.m]);
  },
  electronics(q) {
    banner(q, ['#23262a', '#e2a72e', '#c8362c']);
    stand(q, 0.34, (s, x, y, z) => { s.box(0.62, 1.3, 0.55, pick(q.r, ['#d8dde0', '#a8283a', '#8d9296']), x, y + 0.66, z).box(0.6, 0.02, 0.56, '#5f666a', x, y + 0.92, z).box(0.03, 0.3, 0.05, STEEL, x + 0.24, y + 0.75, z + 0.29).box(0.03, 0.2, 0.05, STEEL, x + 0.24, y + 1.08, z + 0.29); });
  },
  barber(q) {
    awning(q, 'stripes', '#2d4a9a');
    const { s } = q;
    const { doorW, doorH } = q.f.plan;
    q.out();
    const x = q.m * Math.min(doorW / 2 + 0.2, q.w / 2 + 0.05);
    for (let k = 0; k < 7; k++) s.rod(0.075, 0.1, ['#f4f1ea', '#c8202c', '#f4f1ea', '#2d4a9a'][k % 4], x, doorH * 0.5 + k * 0.1, 0.16, 10);
    s.ball(0.09, STEEL, x, doorH * 0.5 + 0.74, 0.16).ball(0.09, STEEL, x, doorH * 0.5 - 0.08, 0.16);
  },
  utensils(q) {
    awning(q, 'slab', '#c9973e');
    over(q, 0.27, 0.36, (s) => (x, y, i) => { if (i % 3) s.rod(0.13, 0.05, i % 2 ? STEEL : '#c9973e', x, y - 0.2, 0.36, 12, 1, Math.PI / 2); else s.rod(0.11, 0.17, pick(q.r, BRIGHT), x, y - 0.22, 0.36, 10, 1.2); }, 0.7);
    stand(q, 0.3, (s, x, y, z, e) => { for (let k = 0; k < 4; k++) s.rod(0.26 - k * 0.035, 0.2, e > 0 ? pick(q.r, BRIGHT) : STEEL, x, y + 0.1 + k * 0.2, z, 12, 1.1); });
  },
  furniture(q) {
    awning(q, 'tarp', '#5f8f6a');
    stand(q, 0.34, (s, x, y, z, e) => { if (e === q.m) for (let k = 0; k < 4; k++) chair(s.at(0, 0.24, 0, y + k * 0.09), x, z, Math.PI, '#c8362c'); else s.box(0.62, 1.6, 0.42, '#7a5233', x, y + 0.82, z).box(0.27, 1.45, 0.02, '#9a6f42', x - 0.15, y + 0.82, z + 0.215).box(0.27, 1.45, 0.02, '#9a6f42', x + 0.15, y + 0.82, z + 0.215); });
  },
  photo(q) {
    banner(q, ['#8c2f6b', '#f0d04a', '#ffffff']);
    const { s } = q;
    const { doorW, doorH } = q.f.plan;
    q.out();
    for (const e of [-1, 1]) if (q.w / 2 - doorW / 2 > 0.25) for (let i = 0; i < 6; i++) s.box(0.2, 0.26, 0.02, '#f8f5ea', e * (doorW / 2 + 0.24 + (i % 2) * 0.24), doorH * 0.4 + Math.floor(i / 2) * 0.32, 0.05).box(0.16, 0.2, 0.024, ['#9fc4d8', '#c88a6a', '#a8c48a', '#e8b86a'][(i + 1) % 4], e * (doorW / 2 + 0.24 + (i % 2) * 0.24), doorH * 0.4 + Math.floor(i / 2) * 0.32, 0.05).ball(0.04, '#8d5a3b', e * (doorW / 2 + 0.24 + (i % 2) * 0.24), doorH * 0.4 + 0.01 + Math.floor(i / 2) * 0.32, 0.055, 1.2, 1, 0.3);
    stand(q, 0.26, (t, x, y, z) => { t.box(0.5, 1.3, 0.03, '#23262a', x, y + 0.7, z, 0, -0.1).box(0.42, 0.9, 0.035, '#e8b86a', x, y + 0.82, z + 0.004, 0, -0.1).ball(0.1, '#a06a45', x, y + 0.98, z + 0.01, 1.2, 1, 0.3).box(0.24, 0.3, 0.05, '#a8283a', x, y + 0.72, z + 0.02, 0, -0.1); }, 0.5, [q.m]);
  },
  mill(q) {
    awning(q, 'tin', '#a08a6a');
    stand(q, 0.34, (s, x, y, z, e) => { s.at(0, 0.24, 0, y); if (e === q.m) { sack(s, x, z, 0.27, 0.62, '#d8a85a'); } else s.box(0.62, 0.3, 0.42, '#d8cba8', x, 0.15, z, 0.1).box(0.6, 0.28, 0.4, '#cbbd98', x, 0.44, z, -0.12).box(0.56, 0.26, 0.4, '#d8cba8', x, 0.71, z, 0.06); });
  },
  tyre(q) {
    const { s } = q;
    awning(q, pick(q.r, ['none', 'tarp'] as const), '#2f5f9a');
    stand(q, 0.34, (t, x, y, z, e) => { if (e === q.m) for (let k = 0; k < 6; k++) tyre(t, x, y + 0.07 + k * 0.125, z, 0.31, true); else for (let k = 0; k < 3; k++) tyre(t, x - 0.1 + k * 0.14, y + 0.3, z, 0.3, false, Math.PI / 2 + 0.1); });
    q.out();
    if (q.w - q.f.plan.doorW > 0.7) tyre(s, -q.m * (q.f.plan.doorW / 2 + 0.28), q.f.plan.doorH - 0.2, 0.1, 0.27, false);
  },
  gift(q) {
    awning(q, 'stripes', '#8c3f86');
    over(q, 0.26, 0.36, (s) => (x, y, i) => { if (i % 2) s.ball(0.11, BRIGHT[i % 10], x, y - 0.22, 0.36, 1.15); else s.box(0.17, 0.24, 0.12, BRIGHT[(i * 3) % 10], x, y - 0.24, 0.36); }, 0.75);
    stand(q, 0.3, (s, x, y, z) => { s.at(x, 0.24 + z, 0, y); rack(q, s, 0.55, 0.1, 1.2, 0.34, 3, STEEL, packs, 0.2); });
  },
  mart(q) {
    banner(q, ['#2f7a4a', '#f4f1ea', '#e8c23a']);
    stand(q, 0.36, (s, x, y, z) => { for (let k = 0; k < 4; k++) s.box(0.5, 0.18, 0.4, k % 2 ? '#c9a06a' : '#d9b27a', x, y + 0.1 + k * 0.19, z, k * 0.1); }, 0.4, [q.m]);
  },
  bikeshow(q) {
    banner(q, ['#23262a', '#c8362c', '#f4f1ea']);
  },
  carshow(q) {
    banner(q, ['#2b3560', '#f4f1ea', '#c9973e']);
  },
  fuel(q) {
    banner(q, ['#f4f1ea', '#d9652a', '#23457f']);
    stand(q, 0.3, (s, x, y, z) => { for (let i = 0; i < 2; i++) s.rod(0.13, 0.26, '#c8362c', x + (i - 0.5) * 0.28, y + 0.13, z, 10, 1.1); s.box(0.5, 0.05, 0.1, '#8d9296', x, y + 0.6, z - 0.2); }, 0.4, [q.m]);
  },
};
