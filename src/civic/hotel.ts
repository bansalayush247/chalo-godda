import { Kit } from '../models';
import type { Play } from '../play';
import { rng } from '../world';
import { box, doorframe, drape, Frame, glaze, leafs, letters, parked, pierced, plain, pools, slab, wrap, type Gap, type P2, type Town } from './parts';

const [INDEX, FRONT] = [12358, 0];
const [SLAT, DARK, FIN, COPPER, SEAM, GLASS] = ['#74827c', '#39433f', '#f4f1e8', '#bb8c77', '#76584b', ['#6f8790', '#7b929b', '#637b85']];
/** Wall top, louvre top and the height of the slotted cornice that stands free above the wall. */
const [TOP, HIGH, CROWN] = [14.3, 15.2, 15];
/** Shares of the front: louvres, then the glass bay, then copper. */
const [BAY, METAL] = [0.45, 0.67];

/** Makes the building a hotel and puts its lobby behind the glass bay, where the photograph has the entrance. */
export function reception({ world, rooms }: Play): void {
  const { pts } = world.buildings[INDEX];
  const [ax, az, bx, bz] = [0, 1, 2, 3].map((n) => pts[(FRONT * 2 + n) % pts.length]);
  const L = Math.hypot(bx - ax, bz - az);
  const [ux, uz, at] = [(bx - ax) / L, (bz - az) / L, (L * (BAY + METAL)) / 2];
  rooms.force.set(INDEX, 'hotel');
  rooms.site.set(INDEX, { x: ax + ux * at + uz * 0.2, z: az + uz * at - ux * 0.2, face: Math.atan2(-uz, -ux), w: 9.6, d: 9.4, h: 3.2 });
}

/** The street front from its photograph: louvres with three fins, a glass bay, copper panels and the slotted frame around them. */
function face(k: Kit, lit: Kit, L: number, at: number, dw: number, dh: number, r: () => number): void {
  const [g0, g1] = [L * BAY, L * METAL];
  const shop: Gap[] = [[at + dw / 2 + 0.45, 0.25, at + dw / 2 + 2.25, 2.85], [at + dw / 2 + 2.6, 0.25, L - 0.45, 2.85]];
  pierced(k, [[g0, -1.5], [L, -1.5], [L, 3.4], [g0, 3.4]], [...shop, [at - dw / 2, 0, at + dw / 2, dh] as Gap].map(box), '#4f4a46', 0, 0.2);
  shop.forEach((h) => glaze(k, lit, h, r, { cols: 2, glass: ['#33454d', '#3d525b'], frame: '#b9bcbc', z: -0.1, lit: 1, light: '#ffdca0' }));
  k.box(0.34, 4.9, 0.4, FIN, g0 + 0.17, 0.95, 0.62).box(0.34, 4.9, 0.4, FIN, L - 0.17, 0.95, 0.62);

  k.box(g0, HIGH + 1.5, 0.3, DARK, g0 / 2, (HIGH - 1.5) / 2, -0.12);
  for (let y = -1.2; y < HIGH - 0.2; y += 0.42) k.box(g0, 0.35, 0.12, SLAT, 0, 0, 0, [0.16, 0, 0], [g0 / 2, y + 0.2, 0.09]);
  for (const s of [0.1, 0.225, 0.35]) for (let y = -1.4; y < HIGH - 0.1; y += 1.66) k.box(0.33, Math.min(1.63, HIGH + 0.12 - y), 0.42, FIN, g0 * s, y + 0.82, 0.24);
  k.box(g0 + 0.1, 0.16, 0.6, DARK, g0 / 2, HIGH + 0.06, 0.02).box(0.16, HIGH - 3.4, 0.7, DARK, g0 - 0.02, (HIGH + 3.4) / 2, 0.16);

  const [cols, rows, y0, y1] = [3, 7, 4.5, 13.7];
  const [pw, ph] = [(g1 - g0) / cols, (y1 - y0) / rows];
  glaze(k, lit, [g0, y0, g1, y1], r, { cols, rows, glass: GLASS, frame: '#1d2427', z: 0.02, bar: 0.05, flat: true, lit: 0 });
  for (const [i, j] of [[0, 1], [1, 3], [2, 3], [0, 5], [1, 6], [2, 0]]) lit.box(pw - 0.07, ph - 0.07, 0.01, '#f2d9a4', g0 + (i + 0.5) * pw, y0 + (j + 0.5) * ph, 0.035);
  k.box(g1 - g0, TOP - y1, 0.2, DARK, (g0 + g1) / 2, (TOP + y1) / 2, -0.08).box(0.14, TOP - 3.4, 0.34, '#23292b', g1, (TOP + 3.4) / 2, 0.02);

  const c = g1 + 0.07;
  const windows: Gap[] = [[c + 0.5, 11, c + 1.42, 13.2], [c + 2.1, 11, c + 3.02, 13.2], [c + 0.5, 7.9, c + 1.42, 10.1], [c + 2.1, 7.9, c + 3.02, 10.1], [c + 0.5, 4.75, L - 0.5, 6.95]];
  pierced(k, [[c, 3.4], [L, 3.4], [L, TOP], [c, TOP]], windows.map(box), COPPER, 0.12, 0.35);
  windows.forEach((w, i) => glaze(k, lit, w, r, { cols: i === 4 ? 4 : 1, rows: 2, glass: ['#6f8790', '#7f969e'], frame: '#20282b', z: -0.08, bar: 0.05, flat: true, lit: 0.8 }));
  for (let y = 4.4; y < TOP; y += 1.18) { let x = c; for (const [a, b] of [...windows.filter((w) => y > w[1] && y < w[3]).map((w): P2 => [w[0], w[2]]).sort((p, q) => p[0] - q[0]), [L, L] as P2]) { if (a - x > 0.05) k.box(a - x, 0.025, 0.02, SEAM, (a + x) / 2, y, 0.125); x = Math.max(x, b); } }
  for (const x of [c + 0.25, c + 1.75, c + 3.3]) k.box(0.025, TOP - 7.15, 0.02, SEAM, x, (TOP + 7.15) / 2, 0.125);

  const [w, n] = [L - g0, 8];
  pierced(k, [[0, 0], [w, 0], [w, 1.75], [0, 1.75]], Array.from({ length: n }, (_, i) => box([0.35 + (i * (w - 0.55)) / n, 0.3, 0.35 + ((i + 0.55) * (w - 0.55)) / n, 1.4])), COPPER, 0, 0.34);
  k.last((g) => { g.rotateX(Math.PI / 2); g.translate(g0, CROWN + 0.17, 0); });
  pierced(k, [[0, 3.4], [1.75, 3.4], [1.75, CROWN + 0.17], [0, CROWN + 0.17]], Array.from({ length: 12 }, (_, i) => box([0.6, 4.7 + i * 0.84, 1.2, 5.14 + i * 0.84])), COPPER, 0, 0.3);
  k.last((g) => { g.rotateY(-Math.PI / 2); g.translate(L, 0, 0); });
  for (const x of [g0 + 0.5, (g0 + L) / 2, L - 0.7]) k.cyl(0.08, 0.08, CROWN - TOP, '#e9e4da', x, (CROWN + TOP) / 2, -0.1, 10);

  const m = (g0 - 0.2 + L) / 2;
  k.box(L - g0 + 0.24, 1.12, 0.95, '#f3f2ec', m, 3.97, 0.47).box(L - g0 + 0.28, 0.06, 1, '#d5d3ca', m, 3.39, 0.48);
  for (let x = g0 + 1; x < L; x += 1.2) k.box(0.02, 1.08, 0.02, '#c5c3ba', x, 3.97, 0.95);
}

/** Hotel Tushtaya Residency on the highway south of the town. */
export function hotel(t: Town): void {
  const { world, rooms, city } = t.play;
  const b = world.buildings[INDEX];
  const plan = rooms.plan(b);
  if (!plan) return;
  const [f, yard] = [Frame.of(world, plan), Frame.of(world, plan)];
  const ring = f.ring(b);
  const [k, lit] = [new Kit(), new Kit()];
  const r = rng(b.seed);
  const x0 = ring[FRONT][0];
  const L0 = ring[FRONT + 1][0] - x0;
  const g0 = L0 * BAY;
  wrap(k, lit, ring, (q, l, L, i) => {
    if (i === FRONT) return face(q, l, L, plan.door - x0, plan.doorW, plan.doorH, r);
    const gaps: Gap[] = [];
    if (L > 3) for (let a = 0, n = Math.max(1, Math.round(L / 3.3)); a < n; a++) for (let j = 0; j < 4; j++) { const x = (L * (a + 0.5)) / n; gaps.push([x - 0.65, 1.1 + j * 3.4, x + 0.65, 2.45 + j * 3.4]); }
    pierced(q, [[0, -1.5], [L, -1.5], [L, TOP], [0, TOP]], gaps.map(box), '#e2d5bb', 0, 0.22);
    gaps.forEach((g, j) => {
      glaze(q, l, g, r, { cols: 2, glass: ['#506670', '#5f7680'], frame: '#cfd2d0', z: -0.15, lit: 0.5 });
      q.box(1.6, 0.08, 0.42, '#c9b998', (g[0] + g[2]) / 2, g[3] + 0.12, 0.2);
      if (j % 3 === 1) q.box(0.85, 0.6, 0.35, '#e4e4e0', g[2] + 0.65, g[1] - 0.1, 0.2).cyl(0.2, 0.2, 0.04, '#8f9496', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [g[2] + 0.57, g[1] - 0.1, 0.39]);
    });
    for (const y of [3.35, 6.75, 10.15]) q.box(L, 0.22, 0.1, '#c9b998', L / 2, y, 0.04);
    q.box(L, 0.2, 0.34, '#c9b998', L / 2, TOP, -0.05);
  });
  slab(k, ring, TOP - 0.9, 0.15, '#9b948a');
  for (const [x, c] of [[-4.4, '#1e2023'], [-2.8, '#1e2023']] as [number, string][]) k.cyl(0.65, 0.7, 1.5, c, x, TOP + 0.1, -6, 14).cyl(0.3, 0.6, 0.28, c, x, TOP + 0.98, -6, 14);
  k.box(3.8, 2.6, 3.4, '#e2d5bb', 2.4, TOP + 0.4, -9).box(4.2, 0.14, 3.8, '#c9b998', 2.4, TOP + 1.76, -9);
  doorframe(k, plan, '#c7c9c7');
  const w = L0 - g0 - 0.3;
  const sign = letters(w, 0.98, [], {
    px: 1024, thick: 0.1, glow: true, draw: (g, W, H) => {
      const font = (s: number): string => `800 ${H * s}px "Chalkboard SE","Trebuchet MS",sans-serif`;
      const parts: [string, number, number][] = [['Hotel ', 0.44, 0.62], ['Tushtaya Residency', 0.7, 0.53]];
      const wide = parts.map(([text, size]) => { g.font = font(size); return g.measureText(text).width; });
      const s = Math.min(1, (W * 0.86) / (wide[0] + wide[1]));
      let x = (W - (wide[0] + wide[1]) * s) / 2;
      g.fillStyle = '#1c7a37';
      g.textBaseline = 'middle';
      parts.forEach(([text, size, y], i) => { g.font = font(size * s); g.fillText(text, x, H * y); x += wide[i] * s; });
    },
  });
  const m = x0 + (g0 - 0.2 + L0) / 2;
  sign.position.set(m, 3.98, 1.29);
  const hindi = letters(3, 0.48, [{ text: 'होटल तुष्टाया रेजिडेंसी', y: 0.56, size: 0.6, color: '#1c5f2e' }], { back: '#f6f1e2', edge: '#1c7a37' });
  hindi.position.set(plan.door + 0.45, 2.92, 0.26);
  lit.box(L0 - g0 + 0.18, 1.04, 0.02, '#e6efe2', m, 3.97, 1.16).box(L0 - g0 + 0.1, 0.05, 0.05, '#eafff0', m, 3.35, 1.1);
  f.group.add(plain(k), t.dark(lit), sign, t.bright(hindi));
  leafs(t, f, plan, { glass: '#4a5c63', frame: '#b9bcbc' });
  t.swap(b, f.group, 1500, HIGH);
  world.raw.places.forEach((p) => { if (/tushtaya residency/i.test(p.name)) city.signs.skip.add(p.id); });

  const s = new Kit();
  yard.steps(s, -1.2, 2.4, 0.2, '#b9a894');
  const pots: P2[] = [[-1.75, 1.7], [2.95, 1.7]];
  for (const [x, z] of pots) { const y = yard.ground(x, z); s.lathe([[0.16, 0], [0.24, 0.36], [0.27, 0.4]], '#a9573a', x, y, z, 10); for (let i = 0; i < 9; i++) s.box(0.05, 0.02, 0.55, i % 2 ? '#4f7a3a' : '#628a45', 0, 0, -0.25, [0.9 - (i % 3) * 0.25, i * 0.7, 0], [x, y + 0.42, z]); }
  yard.posts([...pots, [x0 + g0 + 0.17, 0.82], [x0 + L0 - 0.17, 0.82]], 0.26);
  const place: P2[] = [yard.out(x0 - 0.4, 0.2), yard.out(x0 + L0 + 0.4, 0.2), yard.out(x0 + L0 + 0.4, 4.9), yard.out(x0 - 0.4, 4.9)];
  yard.group.add(plain(s));
  t.show(drape(world, place, 0.04, 'pavers', 2, '#d9c6b4'), b.cx, b.cz, 300);
  t.show(parked(world, [0, 1, 2].map((i): ['bike', number, number, number, number] => ['bike', 420 + i * 7, ...yard.out(x0 + 1.1 + i, 1.9), Math.PI - plan.ry])), b.cx, b.cz, 250);
  t.show(pools(world, t, [[...yard.out(0.4, 2.6), 5.5, '#d8ffd9'], [...yard.out(4, 2.6), 5, '#d8ffd9']]), b.cx, b.cz, 500);
  t.show(yard.group, b.cx, b.cz, 500);
  t.clear((x, z) => { const [lx, lz] = yard.into(x, z); return lx > x0 - 1 && lx < x0 + L0 + 1 && lz > -1 && lz < 6; }, b.cx, b.cz, 30);
}
