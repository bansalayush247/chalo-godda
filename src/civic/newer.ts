import { Kit } from '../models';
import { rng } from '../world';
import { box, drape, Frame, glaze, letters, pierced, plain, pools, slab, wrap, type Gap, type P2, type Town } from './parts';

const [WHITE, GREY, GLASS, RED] = ['#f1f1ee', '#4b4e54', ['#4f7f9f', '#5a8aa8', '#46738f'], '#c4242f'];

/**
 * The mother and child hospital on the campus of the old Collectorate, finished but not open yet in December 2026.
 * Its look follows newspaper photographs. Where on the campus it stands is not published, so the spot is a guess.
 */
export function newHospital(t: Town): void {
  const { world } = t.play;
  const [cx, cz, turn] = [-262, 408, Math.PI - 0.3];
  const [W, D, TOP] = [34, 14, 11.4];
  const corner = (x: number, z: number): P2 => [cx + x * Math.cos(turn) + z * Math.sin(turn), cz - x * Math.sin(turn) + z * Math.cos(turn)];
  if ([[-18, -8], [18, -8], [18, 12], [-18, 12], [0, 0]].some(([x, z]) => world.buildingAt(...corner(x, z)))) return;
  const floor = Math.max(...[[-17, -7], [17, -7], [17, 7], [-17, 7]].map(([x, z]) => world.ground(...corner(x, z)))) + 0.75;
  const [ox, oz] = corner(0, D / 2);
  const f = new Frame(world, ox, floor, oz, turn);
  const [k, lit, r] = [new Kit(), new Kit(), rng(4711)];
  const ring: P2[] = [[-W / 2, 0], [W / 2, 0], [W / 2, -D], [-W / 2, -D]];
  wrap(k, lit, ring, (q, l, L, i) => {
    const front = i === 0;
    const n = Math.round(L / 3.4);
    const step = L / n;
    const gaps: Gap[] = [];
    for (let a = 0; a < n; a++) for (let j = 0; j < 3; j++) { const x = step * (a + 0.5); if (front && j === 0 && Math.abs(x - L / 2) < 4.4) continue; gaps.push([x - 0.95, 1 + j * 3.65, x + 0.95, 2.75 + j * 3.65]); }
    const doors: Gap[] = front ? [[L / 2 - 3.2, 0, L / 2 - 0.5, 2.7], [L / 2 + 0.5, 0, L / 2 + 3.2, 2.7]] : [];
    pierced(q, [[0, -2], [L, -2], [L, TOP], [0, TOP]], [...gaps, ...doors].map(box), WHITE, 0, 0.25);
    for (const g of gaps) { glaze(q, l, g, r, { cols: 3, glass: GLASS, frame: '#e6e8e8', z: -0.16, lit: 0.1 }); q.box(2.2, 0.08, 0.36, '#dcdcd8', (g[0] + g[2]) / 2, g[3] + 0.08, 0.14); }
    for (let a = 0; a <= n; a++) if (!(front && Math.abs(step * a - L / 2) < 3.6)) q.box(0.62, TOP + 1.2, 0.12, GREY, Math.min(L - 0.31, Math.max(0.31, step * a)), TOP / 2 - 0.2, 0.05);
    for (const y of [3.35, 7]) q.box(L, 0.2, 0.08, '#dcdcd8', L / 2, y, 0.03);
    q.box(L + 0.24, 0.42, 0.34, WHITE, L / 2, TOP + 0.05, 0.02).box(L + 0.26, 0.08, 0.38, GREY, L / 2, TOP + 0.3, 0.02).box(L, 1.2, 0.05, '#8d8f90', L / 2, -0.7, 0.03);
    for (const [a, , c, h] of doors) for (let x = a + 0.06; x < c; x += 0.11) q.box(0.022, h, 0.022, '#1c1d1f', x, h / 2, -0.06).box(0.012, 0.16, 0.012, '#1c1d1f', x + 0.05, h * 0.33, -0.05, [0, 0, 0.7]).box(0.012, 0.16, 0.012, '#1c1d1f', x + 0.05, h * 0.66, -0.05, [0, 0, 0.7]);
    for (const [a, , c, h] of doors) q.box(c - a, 0.06, 0.05, '#1c1d1f', (a + c) / 2, h - 0.03, -0.05).box(c - a, h, 0.02, '#23282b', (a + c) / 2, h / 2, -0.24);
  });
  slab(k, ring, TOP - 0.5, 0.15, '#a3a099');
  k.box(4.4, 2.5, 4.2, WHITE, 9, TOP + 0.9, -8).box(4.7, 0.16, 4.5, GREY, 9, TOP + 2.2, -8);
  for (const x of [-9, -7.4]) k.cyl(0.62, 0.66, 1.3, '#1e2023', x, TOP + 0.4, -9, 14).cyl(0.28, 0.55, 0.22, '#1e2023', x, TOP + 1.15, -9, 14);

  const nose = Array.from({ length: 15 }, (_, i): P2 => { const a = (i / 14) * Math.PI; return [Math.cos(a) * 5.4, 2.2 + Math.sin(a) * 3.6]; });
  slab(k, [[-5.4, 0.05], [5.4, 0.05], ...nose], 3.5, 0.55, WHITE);
  slab(k, [[-5.5, 0.05], [5.5, 0.05], ...nose.map(([x, z]): P2 => [x * 1.018, z + 0.06])], 3.55, 0.1, GREY);
  const foot = f.ground(0, 4.3);
  k.cyl(0.42, 0.42, 3.1 - foot, WHITE, 0, (3.1 + foot) / 2, 4.3, 22).cyl(0.5, 0.52, 0.3, GREY, 0, foot + 0.15, 4.3, 22);
  f.posts([[0, 4.3]], 0.44);
  const sign = t.bright(letters(6.6, 0.95, [{ text: '+ EMERGENCY +', y: 0.54, size: 0.74, color: RED }], { px: 768, thick: 0.05 }));
  sign.position.set(0, 4.42, 5.2);
  k.box(6.6, 0.06, 0.08, GREY, 0, 3.94, 5.15);
  for (const x of [-3, 0, 3]) k.box(0.05, 0.5, 0.05, GREY, x, 4.1, 5.13);
  const bottom = f.steps(k, -3.4, 3.4, 0.05, '#b9b4aa');
  const g = f.ground(9, 1.2);
  for (let i = 0; i < 12; i++) k.box(0.96, 0.7, 1.5, '#a9a59c', 4 + i * 0.95, ((11.5 - i) / 12) * -g + g - 0.33, 0.95);
  f.deck(3.5, 0.15, 15, 1.7, (x) => g * Math.min(1, Math.max(0, (x - 3.6) / 11.4)));
  for (const z of [0.22, 1.72]) { k.tube([[3.6, 0.95, z], [15, g + 0.95, z]], 0.028, '#c9ccd0').tube([[3.6, 0.5, z], [15, g + 0.5, z]], 0.02, '#c9ccd0'); for (let i = 0; i <= 8; i++) { const x = 3.6 + i * 1.42; const y = g * (i / 8); k.cyl(0.024, 0.024, 0.95, '#c9ccd0', x, y + 0.47, z, 8); } }
  f.solid([[3.6, 1.72, 15, 1.72, 0.05]]);
  const bed = f.ground(-9.5, 2.4);
  for (const [w, d, x, z] of [[9, 0.14, -9.5, 1.2], [9, 0.14, -9.5, 3.7], [0.14, 2.5, -14, 2.45], [0.14, 2.5, -5, 2.45]]) k.box(w, 0.34, d, '#2f6fb0', x, bed + 0.1, z);
  k.box(8.8, 0.12, 2.36, '#5d4a33', -9.5, bed + 0.06, 2.45);
  for (let i = 0; i < 26; i++) { const [x, z] = [-13.6 + r() * 8.2, 1.5 + r() * 1.9]; const h = 0.25 + r() * 0.4; k.ball(1, ['#4c7a3a', '#5f8f45', '#3f6a33'][i % 3], x, bed + 0.12 + h * 0.6, z, [0.2 + r() * 0.16, h, 0.2 + r() * 0.16], 7); if (i % 3 === 0) k.ball(0.05, ['#e0b23c', '#d9527a', '#f2f0e8'][(i % 9) / 3], x, bed + 0.2 + h * 1.6, z, undefined, 6); }
  lit.cyl(0.18, 0.18, 0.03, '#f4f8ff', -2.4, 3.46, 2.4, 12).cyl(0.18, 0.18, 0.03, '#f4f8ff', 2.4, 3.46, 2.4, 12);
  const [a, b, c, d] = ring.map(([x, z]) => f.out(x, z));
  world.block([[a, b], [b, c], [c, d], [d, a]].map(([p, q]) => ({ x0: p[0], z0: p[1], x1: q[0], z1: q[1], r: 0.15 })));
  f.group.add(plain(k), t.dark(lit), sign);
  t.show(f.group, cx, cz, 1300);
  const yard = (x0: number, z0: number, x1: number, z1: number): P2[] => [f.out(x0, z0), f.out(x1, z0), f.out(x1, z1), f.out(x0, z1)];
  t.show(drape(world, yard(-17.5, 0.1, 17.5, bottom + 7), 0.03, 'concrete', 4, '#c9c4b8'), cx, cz, 500);
  t.show(pools(world, t, [[...f.out(0, 4), 7, '#e6eeff']]), cx, cz, 400);
  t.clear((x, z) => { const [lx, lz] = f.into(x, z); return Math.abs(lx) < 18.5 && lz > -D - 1 && lz < bottom + 7; }, cx, cz, 40);
}
