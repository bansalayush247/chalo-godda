import { Human, Kit } from '../models';
import { rng } from '../world';
import { box, doorframe, drape, Frame, glaze, leafs, letters, parked, pierced, plain, pools, slab, wrap, type Gap, type P2, type Town } from './parts';

const [ACP, LINE, GLASS, DEEP, PINK, RED] = ['#83848f', '#4d4d55', ['#4888c0', '#4280b8', '#5694c8'], ['#1f63a0', '#1a5790'], '#efdcd9', '#d9344a'];

/** A van with a high roof, seen from its own middle, front towards -z. */
function ambulance(lit: Kit): Kit {
  const k = new Kit().box(1.86, 1.5, 3.3, '#f4f4f1', 0, 1.35, 0.75).box(1.8, 0.95, 1.5, '#f4f4f1', 0, 0.93, -1.6).prism([[-0.75, 0], [0.75, 0], [0.75, 0.78], [0.1, 0.78]], 1.76, '#2a3a42', 0, 0, 0, [0, Math.PI / 2, 0], [0, 1.38, -1.28]).box(1.62, 0.1, 3, '#dcdcd7', 0, 2.14, 0.8);
  k.box(1.88, 0.2, 3.32, '#cf2436', 0, 1.18, 0.75).box(1.82, 0.16, 1.52, '#cf2436', 0, 1.1, -1.6).box(1.7, 0.22, 0.12, '#33363a', 0, 0.5, -2.38).box(1.86, 0.22, 0.12, '#33363a', 0, 0.5, 2.42).box(1.89, 0.42, 1.5, '#2a3a42', 0, 1.7, 0.5);
  for (const s of [-1, 1]) k.box(0.3, 0.16, 0.05, '#fff2c8', s * 0.66, 0.86, -2.36).box(0.16, 0.34, 0.05, '#c22', s * 0.82, 1.1, 2.42).wheel(0.34, 0.22, s * 0.8, -1.55).wheel(0.34, 0.22, s * 0.8, 1.45).box(0.16, 0.22, 0.05, '#33363a', s * 1, 1.45, -1.5);
  k.box(1.2, 0.09, 0.28, '#2a2c30', 0, 2.22, -0.5);
  for (const s of [-1, 1]) lit.box(0.42, 0.15, 0.24, s < 0 ? '#3b7bff' : '#ff3b3b', s * 0.38, 2.32, -0.5);
  return k;
}

function front(k: Kit, lit: Kit, L: number, top: number, at: number, dw: number, dh: number, r: () => number): void {
  const A: Gap = [1.9, 1.9, 7.8, 11.2];
  const strip: Gap = [12.1, 1.9, 13.2, 11.2];
  const B: Gap = [23, 1.9, 31.8, 11.2];
  const holes: Gap[] = [[8.9, 8.6, 11.4, 10], [8.7, 5.1, 11.4, 7.3], [8.7, 1.2, 11.4, 3.3], [14.1, 8.5, 18, 10], [18.6, 8.5, 22.5, 10], [14.1, 5.4, 17.6, 7.1], [18.8, 5.6, 21, 7]];
  const small: Gap[] = [[at - 3.3, 1.1, at - 2.5, 2.6], [at + 2.5, 1.1, at + 3.3, 2.6]];
  pierced(k, [[0, -1.7], [L, -1.7], [L, top], [0, top]], [A, strip, B, ...holes, ...small, [at - dw / 2, 0, at + dw / 2, dh] as Gap].map(box), ACP, 0, 0.3);
  glaze(k, lit, [A[0], 4.2, A[2], A[3]], r, { cols: 4, rows: 6, glass: GLASS, frame: '#27506a', z: -0.06, bar: 0.05, flat: true, lit: 0 });
  glaze(k, lit, [A[0], A[1], A[2], 4.2], r, { cols: 12, rows: 1, glass: DEEP, frame: '#154a7c', z: -0.06, bar: 0.04, flat: true, lit: 1, light: '#b9dcf0' });
  glaze(k, lit, strip, r, { cols: 1, rows: 7, glass: ['#2d74b8', '#3f97c0'], frame: '#27506a', z: -0.06, flat: true, lit: 1, light: '#9fd0ea' });
  glaze(k, lit, B, r, { cols: 5, rows: 7, glass: GLASS, frame: '#1f4a68', z: -0.06, bar: 0.06, flat: true, lit: 0 });
  for (const [x0, y0, x1, y1] of [[2.2, 5, 4.9, 6.4], [5.1, 8.7, 7.5, 9.9], [23.4, 3.3, 26.3, 4.4], [28.6, 6, 31.4, 7.2]]) lit.box(x1 - x0, y1 - y0, 0.01, '#a7d6e8', (x0 + x1) / 2, (y0 + y1) / 2, -0.04);
  for (const y of [5.6, 9.6]) for (let i = 0; i < 6; i++) k.box(1.7, 0.09, 0.08, '#e8eceb', 4.85, y + i * 0.13, -0.01);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) k.box(0.3, 0.3, 0.02, '#bfe0e6', 3.75 + i * 0.55, 6.5 + j * 0.36, -0.04);
  for (const h of holes) glaze(k, lit, h, r, { cols: 2, glass: ['#2b3237', '#363f45'], frame: '#c9cac8', z: -0.27, bars: 7, lit: 0.8 });
  for (const h of small) glaze(k, lit, h, r, { cols: 1, glass: '#2b3a44', frame: '#e8e4e0', z: -0.12, lit: 1 });
  const cut = (y: number): [number, number][] => [A, strip, B, ...holes].filter(([, b, , d]) => y > b && y < d).map(([a, , c]): [number, number] => [a, c]).sort((p, q) => p[0] - q[0]);
  for (let y = 1.4; y < top; y += 1.4) { let x = 0; for (const [a, c] of [...cut(y), [L, L] as [number, number]]) { if (a - x > 0.05) k.box(a - x, 0.035, 0.02, LINE, (a + x) / 2, y, 0.008); x = Math.max(x, c); } }
  for (let x = 1.47; x < L; x += 1.47) { let y = -1; const v = [A, strip, B, ...holes].filter(([a, , c]) => x > a && x < c).map(([, b, , d]): [number, number] => [b, d]).sort((p, q) => p[0] - q[0]); for (const [b, d] of [...v, [top, top] as [number, number]]) { if (b - y > 0.05) k.box(0.035, b - y, 0.02, LINE, x, (b + y) / 2, 0.008); y = Math.max(y, d); } }
  k.box(11.8, 1.3, 0.06, '#1f7f58', 16.6, top - 0.68, 0.03);
  for (let i = 1; i < 6; i++) k.box(0.04, 1.3, 0.08, '#14583d', 10.7 + (11.8 * i) / 6, top - 0.68, 0.03);
  k.box(L + 0.1, 0.14, 0.4, '#5e5e66', L / 2, top + 0.05, -0.12);
  for (const [a, c] of [[at - 4.3, at - 3.32], [at - 2.48, at - dw / 2 - 0.15], [at + dw / 2 + 0.15, at + 2.48], [at + 3.32, at + 4.3]]) k.box(c - a, 6, 0.08, PINK, (a + c) / 2, 1.3, 0.04);
  k.box(8.6, 4.3 - dh - 0.15, 0.08, PINK, at, (4.3 + dh + 0.15) / 2, 0.04);
  for (const s of [-1, 1]) k.box(0.86, 2.7, 0.08, PINK, at + s * 2.9, -0.25, 0.041).box(0.86, 1.72, 0.08, PINK, at + s * 2.9, 3.46, 0.041);
}

/** The pink porch with a red edge, over the outline of its own in the map. */
function porch(f: Frame, k: Kit, lit: Kit): void {
  const [x0, x1, z1] = [-4.7, 4.7, 10];
  k.box(x1 - x0, 0.22, z1 - 0.3, '#f3e6e4', 0, 4.35, z1 / 2 + 0.05).box(x1 - x0 + 0.06, 0.5, 0.14, RED, 0, 4.42, z1 - 0.05);
  for (const s of [-1, 1]) { k.box(0.14, 0.5, z1 - 0.3, RED, s * x1, 4.42, z1 / 2 + 0.05).box(0.5, 0.42, z1 - 0.4, '#efdeda', s * 2.45, 4.1, z1 / 2).box(0.62, 0.72, 0.16, RED, s * 2.45, 4.3, z1 + 0.02); }
  for (const z of [2.6, 8]) k.box(x1 * 2 - 0.4, 0.42, 0.45, '#efdeda', 0, 4.1, z);
  const legs: P2[] = [[-2.45, 8], [2.45, 8], [-2.45, 2.6], [2.45, 2.6]];
  for (const [x, z] of legs) k.box(0.58, 6, 0.58, '#f4e5e3', x, 1, z);
  f.solid(legs.map(([x, z]) => [x - 0.12, z, x + 0.12, z, 0.32]));
  for (const [a, b] of [[-4.2, -0.6], [0.4, 4.3]]) for (const z of [8.8, 9.3]) { k.tube([[a, 4.55, z], [b, 4.75, z]], 0.035, '#b5655a'); for (let i = 0; i < 7; i++) k.tube([[a + ((b - a) * i) / 7, 4.55, z], [a + ((b - a) * (i + 0.5)) / 7, 5.05, z], [a + ((b - a) * (i + 1)) / 7, 4.6, z]], 0.02, '#b5655a', 4); }
  for (const [x, z] of [[-1.2, 5.2], [1.2, 5.2], [0, 9.2]]) { k.cyl(0.14, 0.14, 0.05, '#ffffff', x, 4.2, z, 10); lit.cyl(0.13, 0.13, 0.03, '#ffffff', x, 4.16, z, 10); }
  const name = letters(8.6, 0.5, [{ text: 'सदर अस्पताल, गोड्डा', y: 0.54, size: 0.72, x: 0.29 }, { text: 'SADAR HOSPITAL, GODDA', y: 0.54, size: 0.56, x: 0.74 }], { px: 1024, glow: true, thick: 0.03 });
  name.position.set(0, 4.43, z1 + 0.14);
  f.group.add(name);
}

export function hospital(t: Town): void {
  const { play } = t;
  const { world, rooms, city } = play;
  const b = world.buildings[14338];
  const plan = rooms.plan(b);
  if (!plan) return;
  const [f, yard] = [Frame.of(world, plan), Frame.of(world, plan)];
  const p = f.ring(b);
  const [k, lit] = [new Kit(), new Kit()];
  const r = rng(b.seed);
  const top = 12.6;
  wrap(k, lit, [p[3], p[4], p[5], p[6]], (q, l, L, i) => {
    if (i === 1) return front(q, l, L, top, plan.door - p[4][0], plan.doorW, plan.doorH, r);
    const n = Math.floor(L / 3.6);
    const gaps: Gap[] = [];
    for (let a = 0; a < n; a++) for (let j = 0; j < 3; j++) { const x = (L * (a + 0.5)) / n; gaps.push([x - 0.85, 1.1 + j * 4, x + 0.85, 2.7 + j * 4]); }
    pierced(q, [[0, -1.7], [L, -1.7], [L, top], [0, top]], gaps.map(box), i === 3 ? '#e6e3dc' : ACP, 0, 0.25);
    for (const g of gaps) glaze(q, l, g, r, { cols: 2, glass: ['#2f6f9a', '#3a7fa6'], frame: '#dfe0de', z: -0.18, bars: 5, lit: 0.55 });
    if (i !== 3) for (let y = 1.4; y < top; y += 1.4) q.box(L, 0.035, 0.02, LINE, L / 2, y < 2 ? 0.9 : y, 0.006);
    q.box(L + 0.1, 0.14, 0.4, '#5e5e66', L / 2, top + 0.05, -0.12);
  });
  slab(k, [p[3], p[4], p[5], p[6]], top - 0.5, 0.15, '#8f8b84');
  const rear = [...p.slice(7), ...p.slice(0, 3)];
  const low = 8.2;
  wrap(k, lit, rear, (q, l, L, i) => {
    if (i === rear.length - 1) return;
    const n = Math.floor(L / 3.4);
    const gaps: Gap[] = [];
    for (let a = 0; a < n; a++) for (let j = 0; j < 2; j++) { const x = (L * (a + 0.5)) / n; gaps.push([x - 0.8, 1.1 + j * 3.7, x + 0.8, 2.6 + j * 3.7]); }
    pierced(q, [[0, -1.7], [L, -1.7], [L, low], [0, low]], gaps.map(box), '#ebe8df', 0, 0.2);
    for (const g of gaps) { glaze(q, l, g, r, { cols: 2, glass: ['#2f6f9a', '#40596a'], frame: '#8f9496', z: -0.15, bars: 5, lit: 0.6 }); q.box(g[2] - g[0] + 0.5, 0.1, 0.55, '#d4d0c6', (g[0] + g[2]) / 2, g[3] + 0.16, 0.24); }
    q.box(L, 1.8, 0.05, ACP, L / 2, -0.05, 0.02).box(L + 0.1, 0.3, 0.34, ACP, L / 2, low - 0.1, 0.02).box(L, 0.14, 0.08, ACP, L / 2, 3.9, 0.03);
  });
  slab(k, rear, low - 0.45, 0.15, '#9a958c');
  for (const [i, h] of [[0.3, 12.3], [0.7, 12.3]]) { const [x, z] = [p[4][0] + (p[5][0] - p[4][0]) * i, -15]; for (const s of [-0.8, 0.8]) k.cyl(0.6, 0.65, 1.3, s > 0 ? '#1e2023' : '#2a5fa0', x + s, h + 0.75, z, 12); }
  doorframe(k, plan, '#d9cfcb');
  f.group.add(plain(k), t.dark(lit));
  leafs(t, f, plan, { color: '#2f4452', glass: '#24353f', frame: '#5b6a72' });
  t.swap(b, f.group, 1500, top);

  const spare = world.buildings[14167];
  const own = Math.hypot(spare.cx - 39.7, spare.cz - 619.9) < 3;
  const [y, glow] = [new Kit(), new Kit()];
  yard.steps(y, -1.8, 1.8, 0.2, '#c9b7b2');
  porch(yard, y, glow);
  if (own) { city.homes.hide(spare.index, true); world.remove(spare); }
  const quad = (a: number, z0: number, c: number, z1: number): P2[] => [yard.out(a, z0), yard.out(c, z0), yard.out(c, z1), yard.out(a, z1)];
  yard.group.add(plain(y), t.dark(glow));

  const [s, sl] = [new Kit(), new Kit()];
  const gy = (x: number, z: number): number => yard.ground(x, z);
  const bay: P2[] = [[-16, 3.2], [-8.6, 3.2], [-16, 9.2], [-8.6, 9.2]];
  for (const [x, z] of bay) s.cyl(0.06, 0.06, 4, '#8f979b', x, gy(x, z) + 1.6, z, 8);
  s.box(8.4, 0.06, 7.4, '#2f6fa3', 0, 0, 0, [0.06, 0, 0], [-12.3, gy(-12.3, 6) + 3.55, 6.2]);
  for (let i = 0; i < 20; i++) s.box(0.06, 0.05, 7.4, '#245a88', 0, 0.05, 0, [0.06, 0, 0], [-16.3 + i * 0.42, gy(-12.3, 6) + 3.55, 6.2]);
  const [beacon, deck] = [new Kit(), gy(-12.3, 6.2) + 0.06];
  s.stamp(ambulance(beacon), -12.3, deck, 6.2, Math.PI);
  sl.stamp(beacon, -12.3, deck, 6.2, Math.PI);
  yard.solid([[-12.3, 4.7, -12.3, 7.7, 0.98]]);
  yard.posts(bay, 0.1);
  const board = letters(3.8, 0.8, [{ text: 'एम्बुलेंस · 108', y: 0.34, size: 0.46, color: '#ffffff' }, { text: 'AMBULANCE', y: 0.78, size: 0.27, color: '#ffffff' }], { back: '#c4242f' });
  board.position.set(-12.3, gy(-12.3, 9) + 3.3, 9.86);
  const side = letters(2.6, 0.42, [{ text: 'एम्बुलेंस  AMBULANCE', y: 0.55, size: 0.6, color: '#c4242f' }], { back: '#f4f4f1' });
  side.position.set(-12.3 - 0.945, gy(-12.3, 6.2) + 0.92, 5.5);
  side.rotation.y = -Math.PI / 2;

  const shed: P2[] = [[8, 2.6], [15.6, 2.6], [8, 6.6], [15.6, 6.6]];
  for (const [x, z] of shed) s.cyl(0.055, 0.055, 3.6, '#7d8a72', x, gy(x, z) + 1.4, z, 8);
  s.box(8.6, 0.05, 5, '#8c9aa0', 0, 0, 0, [0.09, 0, 0], [11.8, gy(11.8, 4.6) + 3.05, 4.6]);
  for (let i = 0; i < 22; i++) s.box(0.05, 0.04, 5, '#76858b', 0, 0.04, 0, [0.09, 0, 0], [7.6 + i * 0.4, gy(11.8, 4.6) + 3.05, 4.6]);
  s.box(2.2, 2.2, 0.3, '#dfe6d8', 14.2, gy(14.2, 2.8) + 1.1, 2.75).box(1.2, 0.9, 0.34, '#2b3438', 14.2, gy(14.2, 2.8) + 1.45, 2.76).box(1.5, 0.06, 0.5, '#a9a297', 14.2, gy(14.2, 2.8) + 0.98, 3);
  for (const z of [4.1, 5.1]) { s.tube([[9, gy(9, z) + 0.95, z], [13.4, gy(13, z) + 0.95, z]], 0.028, '#c9ccd0'); for (let x = 9; x < 13.6; x += 1.1) s.cyl(0.024, 0.024, 1, '#c9ccd0', x, gy(x, z) + 0.46, z, 6); }
  for (const x of [8.8, 10.9]) { s.box(1.8, 0.05, 0.4, '#8a6240', x + 0.4, gy(x, 3) + 0.46, 3); for (const e of [-0.7, 0.7]) s.box(0.06, 0.46, 0.36, '#5f6a6e', x + 0.4 + e, gy(x, 3) + 0.23, 3); }
  yard.solid([[9, 4.1, 13.4, 4.1, 0.04], [9, 5.1, 13.4, 5.1, 0.04], [13.2, 2.75, 15.2, 2.75, 0.2], [8.4, 3, 12.1, 3, 0.2]]);
  yard.posts(shed, 0.1);
  const opd = letters(4.4, 0.72, [{ text: 'ओ.पी.डी. पंजीकरण', y: 0.36, size: 0.46, color: '#0f4a3a' }, { text: 'OPD REGISTRATION', y: 0.8, size: 0.25, color: '#0f4a3a' }], { back: '#e9f3e2', edge: '#1f7f58' });
  opd.position.set(11.8, gy(11.8, 7) + 3.32, 7.05);
  for (let i = 0; i < 16; i++) { const [x, z] = [-6.9 + (i % 4) * 0.27, 1 + Math.floor(i / 4) * 0.27]; s.cyl(0.1, 0.11, 1.25, i % 5 ? '#3a2b2b' : '#20262b', x, gy(x, z) + 0.62, z, 9).cyl(0.04, 0.09, 0.14, '#6b6f70', x, gy(x, z) + 1.31, z, 8); }
  for (let i = 0; i < 9; i++) s.cyl(0.1, 0.1, 1.25, '#3a2b2b', 0, 0, 0, 8, [0, 0.25 + i * 0.05, Math.PI / 2], [-6.6 + (i % 3) * 0.1, gy(-6, 3) + 0.12 + Math.floor(i / 4) * 0.2, 2.5 + (i % 4) * 0.23]);
  yard.solid([[-7, 1.1, -5.9, 1.9, 0.3]]);
  const py = gy(-5.8, 11);
  s.cyl(0.06, 0.09, 6.4, '#9aa0a2', -5.8, py + 3.2, 11, 8).box(0.7, 0.07, 0.2, '#c9cdce', -5.5, py + 6.4, 11);
  sl.box(0.6, 0.03, 0.17, '#f1f8ff', -5.45, py + 6.35, 11);
  yard.posts([[-5.8, 11]], 0.12);
  for (const x of [-9.5, -7]) { const by = gy(x, 13); for (const e of [-0.95, 0.95]) s.tube([[x + e, by, 12.6], [x + e, by + 1, 13], [x + e, by, 13.4]], 0.03, '#e2b52c'); for (const h of [0.45, 0.95]) s.box(1.9, 0.12, 0.05, h > 0.6 ? '#e2b52c' : '#1d1d1d', x, by + h, 13); }
  yard.solid([[-10.5, 13, -6, 13, 0.12]]);
  const stand = (x: number, z: number, h: number): [number, number, number] => [...yard.out(x, z), Math.PI - yard.ry + h];
  const bikes: Parameters<typeof parked>[1] = [0, 1, 2, 3, 4].map((i) => ['bike', 11 + i * 13, ...stand(6.6 + i * 1.05, 10.6 - i * 0.12, 2.6)]);
  yard.group.add(plain(s), t.dark(sl), board, side, opd, parked(world, bikes));
  const flat = [drape(world, quad(-19, 0.3, 19, 15.4), 0.03, 'concrete', 5, '#b9b0a0'), drape(world, quad(-3.6, 0.3, 3.6, 15.6), 0.06, 'pavers', 2, '#eab4ac')];
  const lamps = pools(world, t, [[...yard.out(-5.4, 11), 8, '#a9c4d8'], [...yard.out(0, 6), 6.5, '#ffe2b8'], [...yard.out(-12.3, 8), 5, '#b9c8ff']]);
  for (const m of [...flat, lamps]) t.show(m, b.cx, b.cz, 700);
  t.show(yard.group, b.cx, b.cz, 900);
  t.clear((x, z) => { const [lx, lz] = yard.into(x, z); return Math.abs(lx) < 19 && lz > -1 && lz < 15.6; }, ...yard.out(0, 8), 40);

  const queue = [0, 1, 2, 3, 4].map((i) => {
    const h = new Human(b.seed + i * 91, {});
    const [x, z] = i < 3 ? [12.7 - i * 0.95, 4.6] : [9.3 + (i - 3) * 2, 3.02];
    const [wx, wz] = yard.out(x, z);
    h.object.position.set(wx, world.ground(wx, wz) + 0.04, wz);
    h.object.rotation.y = yard.ry + (i < 3 ? -Math.PI / 2 : Math.PI);
    if (i > 2) h.pose('sit', 0.49);
    return h;
  });
  const [cx, cz] = yard.out(11.5, 4);
  for (const h of queue) t.show(h.object, cx, cz, 180);
  t.moving.push({
    x: cx, z: cz, far: 190, run: (dt) => {
      const open = play.hour > 8 && play.hour < 17;
      const near = open && Math.hypot(play.me.x - cx, play.me.z - cz) < 60;
      for (const h of queue) { h.object.visible = open; if (near) h.update(dt); }
    },
  });
}
