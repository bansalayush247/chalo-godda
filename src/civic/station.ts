import * as THREE from 'three';
import { canvas, texture } from '../city';
import { CLIP, Kit } from '../models';
import { rng } from '../world';
import { box, doorframe, drape, Frame, glaze, leafs, letters, pierced, plain, pools, recolor, Rods, sheet, slab, spline, wrap, type Gap, type P2, type Town } from './parts';

/** Top edge of the canopy above the ground, read off the photograph. */
const wave = spline([[-19.5, 10.6], [-13, 11.7], [-7, 12.05], [-1, 11.6], [5, 10.6], [11, 9.95], [16, 10.2], [20.5, 11]]);
const [WL, WR, WZ] = [-13.6, 17.7, 15.5];
const COLS = [-17.3, -7, 5.8, 17.8];

function arch(cx: number, half: number, top: number, y0: number): P2[] {
  const pts: P2[] = [[cx - half, y0]];
  for (let i = 0; i <= 18; i++) { const a = Math.PI - (i / 18) * Math.PI; pts.push([cx + Math.cos(a) * half, y0 + 1.6 + Math.sin(a) * (top - 1.6)]); }
  pts.push([cx + half, y0]);
  return pts.reverse();
}

/** Sandstone slabs by day, and the same slabs washed in saffron, white and green for after dark. */
function stone(base: number): [THREE.MeshLambertMaterial, THREE.MeshBasicMaterial] {
  const [w, h] = [WR - WL, 11];
  const [W, H] = [2048, 720];
  const [c, g] = canvas(W, H);
  const [e, l] = canvas(W / 2, H / 2);
  const r = rng(25480);
  const [cols, rows] = [40, 16];
  for (let j = 0; j < rows; j++)
    for (let i = -1; i < cols; i++) {
      const [x, y, tw, th] = [((i + (j % 2) * 0.5) * W) / cols, (j * H) / rows, W / cols, H / rows];
      const [hue, light] = [20 + r() * 8, 66 + r() * 12];
      g.fillStyle = `hsl(${hue} ${42 + r() * 14}% ${light}%)`;
      g.fillRect(x, y, tw - 2, th - 2);
      const at = (x + tw / 2) / W;
      const below = wave(WL + at * w) - 1.75 - (h * (1 - (y + th / 2) / H) - 0.7);
      const [wash, under, reach] = at < 0.36 ? [[226, 136, 38], [208, 88, 26], 1.05 - below * 0.09] : at < 0.42 ? [[232, 166, 108], [208, 88, 26], 1.1 - below * 0.2] : at < 0.69 ? [[230, 214, 228], [198, 100, 40], 1.2 - below * 0.36] : [[9, 206, 42], [214, 122, 20], 2.6 - below];
      const [mix, tone] = [Math.min(1, Math.max(0, reach)), (0.4 + (light / 72) * 0.6) * (0.9 + r() * 0.14)];
      l.fillStyle = `rgb(${[0, 1, 2].map((n) => Math.min(255, (wash[n] * mix + under[n] * (1 - mix)) * tone)).join(' ')})`;
      l.fillRect(x / 2, y / 2, tw / 2 - 1, th / 2 - 1);
    }
  const [day, night] = [texture(c, false), texture(e, false)];
  for (const q of [day, night]) { q.repeat.set(1 / w, 1 / h); q.offset.set(-WL / w, (0.7 - base) / h); }
  return [new THREE.MeshLambertMaterial({ map: day, clippingPlanes: CLIP }), new THREE.MeshBasicMaterial({ map: night, toneMapped: false, clippingPlanes: CLIP, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })];
}

/** Wave-shaped space truss on slim columns over the free-standing arch wall. */
function canopy(t: Town, f: Frame): void {
  const base = f.ground(0, WZ);
  const [nx, nz, z0, z1, x0, x1, deep] = [18, 8, 2.2, 21.2, -19.5, 20.5, 1.05];
  const X = (i: number): number => x0 + ((x1 - x0) * i) / nx;
  const Z = (j: number): number => z0 + ((z1 - z0) * j) / nz;
  const top = (i: number): number => base + wave(X(i));
  const [k, lit] = [new Kit(), new Kit()];
  const [chords, webs] = [new Rods(), new Rods(3)];
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      if (i < nx) chords.add([X(i), top(i), Z(j)], [X(i + 1), top(i + 1), Z(j)], 0.055);
      if (j < nz) chords.add([X(i), top(i), Z(j)], [X(i), top(i), Z(j + 1)], 0.05);
      if (i === nx || j === nz) continue;
      const low: [number, number, number] = [X(i + 0.5), top(i + 0.5) - deep, Z(j + 0.5)];
      if (i + 1 < nx) chords.add(low, [X(i + 1.5), top(i + 1.5) - deep, Z(j + 0.5)], 0.055);
      if (j + 1 < nz) chords.add(low, [X(i + 0.5), top(i + 0.5) - deep, Z(j + 1.5)], 0.05);
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) webs.add(low, [X(i + a), top(i + a), Z(j + b)], 0.035);
    }
  chords.into(k, '#eceae4');
  webs.into(k, '#dedcd6');
  const skin = (lift: number) => (u: number, v: number): [number, number, number] => { const x = x0 + (x1 - x0) * u; return [x, base + wave(x) + lift, z0 + (z1 - z0) * v]; };
  k.add(sheet(40, 1, skin(0.16)), '#c4c9cb').add(sheet(40, 1, skin(0.07), true), '#dcdad3');
  const [saffron, white, green] = [new THREE.Color('#f08a24'), new THREE.Color('#c9b3cf'), new THREE.Color('#0cc428')];
  lit.add(sheet(40, 14, skin(0.05), true), '#ffffff').last((g) => recolor(g, (x, _, z) => {
    const q = (x - x0) / (x1 - x0);
    const c = q < 0.45 ? saffron.clone().lerp(white, Math.max(0, (q - 0.1) / 0.35)) : white.clone().lerp(green, Math.min(1, Math.max(0, (q - 0.55) / 0.25)));
    return c.multiplyScalar(0.34 + 0.5 * Math.exp(-(((z - WZ) / 5) ** 2)));
  }));
  for (const x of COLS)
    for (const z of [18, 5.2]) {
      const g = f.ground(x, z);
      const head = base + wave(x) - deep;
      k.cyl(0.14, 0.17, head - 1.9 - g, '#f3f1ec', x, (head - 1.9 + g) / 2, z, 12).box(1.5, 0.95, 1.5, '#c9a182', x, g + 0.4, z).box(1.62, 0.1, 1.62, '#d9c0a8', x, g + 0.9, z).cyl(0.24, 0.24, 0.12, '#f3f1ec', x, head - 1.95, z, 12);
      const arms = new Rods(6);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) arms.add([x, head - 1.95, z], [x + a * 1.15, base + wave(x + a * 1.15) - deep, z + b * 1.2], 0.075);
      arms.into(k, '#f3f1ec');
    }
  f.solid(COLS.flatMap((x) => [18, 5.2].map((z): [number, number, number, number, number] => [x - 0.3, z, x + 0.3, z, 0.6])));
  for (let i = 1; i < nx; i += 3) for (const j of [1.5, 4.5, 6.5]) { k.cyl(0.13, 0.16, 0.1, '#e6e6e2', X(i + 0.5), top(i + 0.5) - deep - 0.08, Z(j), 10); lit.cyl(0.13, 0.13, 0.03, '#fff6dc', X(i + 0.5), top(i + 0.5) - deep - 0.14, Z(j), 10); }

  const rim: P2[] = [[WL, base - 0.7], [WR, base - 0.7]];
  for (let i = 0; i <= 26; i++) { const x = WR + ((WL - WR) * i) / 26; rim.push([x, base + wave(x) - 1.75]); }
  const wall = new Kit();
  pierced(wall, rim, [arch(0, 4.3, 8.05, base - 0.3), arch(-9, 3.2, 6.9, base - 0.3)], '#ffffff', WZ, 0.9);
  const [day, night] = stone(base);
  const face = new THREE.Mesh(wall.geometry(), day);
  face.castShadow = face.receiveShadow = true;
  const washed = new THREE.Mesh(face.geometry, night);
  washed.visible = false;
  t.night.push(washed);
  f.solid([[WL + 0.4, WZ - 0.45, -12.6, WZ - 0.45, 0.45], [-5.4, WZ - 0.45, -4.7, WZ - 0.45, 0.45], [4.7, WZ - 0.45, WR - 0.4, WZ - 0.45, 0.45]]);
  const [hi, en] = [letters(3.7, 1.75, [{ text: 'गोड्डा', y: 0.56, size: 0.74 }], { glow: true, thick: 0.16 }), letters(4.7, 1.25, [{ text: 'GODDA', y: 0.55, size: 0.96, font: '"Arial Rounded MT Bold","Helvetica Neue",Arial,sans-serif', weight: 800 }], { glow: true, thick: 0.16 })];
  hi.position.set(-10.9, base + 7.65, WZ + 0.2);
  en.position.set(-4.7, base + 7.85, WZ + 0.2);
  f.group.add(face, washed, hi, en, plain(k), t.dark(lit));
}

/** Lawn, paver path and lamps in front of the arch. */
function garden(t: Town, f: Frame): void {
  const { world } = t.play;
  const quad = (x0: number, z0: number, x1: number, z1: number): P2[] => [f.out(x0, z0), f.out(x1, z0), f.out(x1, z1), f.out(x0, z1)];
  const [k, lit] = [new Kit(), new Kit()];
  const pool: [number, number, number, string][] = [];
  const g = new THREE.Group();
  g.add(drape(world, quad(-25, 0.3, 27, 22), 0.035, 'pavers', 2.6, '#e6ded0'), drape(world, quad(-25, 22, 27, 27), 0.045, 'asphalt', 5));
  g.add(drape(world, quad(-25, 27.2, -2.1, 64), 0.05, 'grass', 6, '#d9c39c'), drape(world, quad(2.1, 27.2, 27, 64), 0.05, 'grass', 6, '#d9c39c'));
  g.add(drape(world, quad(-2, 16, 2, 66), 0.07, 'pavers', 2));
  const round = Array.from({ length: 20 }, (_, i): P2 => f.out(Math.cos((i / 20) * 6.2832) * 4.2, 33 + Math.sin((i / 20) * 6.2832) * 4.2));
  g.add(drape(world, round, 0.085, 'pavers', 2, '#f0d8b8'));
  const kerb = (x0: number, z0: number, x1: number, z1: number): void => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    for (let q = 0.5; q < L; q++) { const [x, z] = [x0 + ((x1 - x0) * q) / L, z0 + ((z1 - z0) * q) / L]; k.box(0.14, 0.3, 0.98, Math.floor(q) % 2 ? '#e9e5db' : '#cfc8b8', 0, 0, 0, [0, Math.atan2(x1 - x0, z1 - z0), 0], [x, f.ground(x, z) + 0.12, z]); }
  };
  for (const s of [-1, 1]) { const e = s < 0 ? -25 : 27; kerb(s * 2.1, 37.6, s * 2.1, 64); kerb(e, 27.2, e, 64); kerb(e, 64, s * 2.1, 64); kerb(e, 27.2, s * 3.4, 27.2); }
  const lamp = (x: number, z: number, h: number): void => {
    const y = f.ground(x, z);
    k.cyl(0.05, 0.07, h, '#2d3b35', x, y + h / 2, z, 8).cyl(0.16, 0.16, 0.08, '#2d3b35', x, y + 0.04, z, 8).lathe([[0.07, 0], [0.2, 0.3], [0.2, 0.33]], '#f6f1e2', x, y + h, z, 10).cyl(0.03, 0.23, 0.1, '#2d3b35', x, y + h + 0.38, z, 10);
    lit.lathe([[0.075, 0], [0.205, 0.3], [0.205, 0.33]], '#ffe9b4', x, y + h, z, 10);
    pool.push([...f.out(x, z), h * 1.6 + 2.2, '#ffc266']);
  };
  for (let z = 29; z < 64; z += 5.6) for (const s of [-1, 1]) lamp(s * (z < 38 ? 4.7 : 2.7), z, z > 40 && z < 50 ? 1.5 : 1.05);
  for (const x of [-17, -9, 9, 17]) lamp(x, 28.4, 0.9);
  const post = (x: number, z: number): void => {
    const y = f.ground(x, z);
    k.cyl(0.05, 0.09, 4.1, '#26302c', x, y + 2.05, z, 8).cyl(0.16, 0.2, 0.4, '#26302c', x, y + 0.2, z, 8);
    for (const s of [-1, 1]) { k.ring(0.32, 0.03, '#26302c', x + s * 0.32, y + 3.85, z, [0, 0, 0], Math.PI).lathe([[0.05, 0], [0.17, 0.26], [0.03, 0.42]], '#f4eed9', x + s * 0.64, y + 3.4, z, 8); lit.lathe([[0.055, 0], [0.175, 0.26], [0.035, 0.42]], '#ffedbe', x + s * 0.64, y + 3.4, z, 8); }
    pool.push([...f.out(x, z), 7, '#ffb95e']);
  };
  const posts: P2[] = [[-6.8, 20.5], [8.4, 20.5], [20.6, 20.5], [-21, 20.5], [-24, 45], [26, 45]];
  posts.forEach(([x, z]) => post(x, z));
  const y = f.ground(0, 33);
  k.cyl(1.1, 1.25, 0.5, '#b9a68c', 0, y + 0.25, 33, 16).cyl(0.95, 1.05, 0.14, '#d8cbb4', 0, y + 0.57, 33, 16).cyl(0.16, 0.22, 0.5, '#51585c', 0, y + 0.88, 33, 10).ring(0.62, 0.09, '#51585c', 0, y + 1.75, 33, [0, 0, -0.5], Math.PI * 1.45).ball(0.2, '#51585c', 0, y + 1.75, 33);
  const [mx, mz] = [-11.5, 31];
  k.cyl(0.13, 0.27, 17, '#4a4f50', mx, f.ground(mx, mz) + 8.5, mz, 12).box(0.8, 0.5, 0.8, '#8f8a80', mx, f.ground(mx, mz) + 0.2, mz);
  const [bx, bz] = [-8, 21];
  const by = f.ground(bx, bz);
  k.box(1.7, 2.1, 0.12, '#1d3f63', bx, by + 1.75, bz).box(0.08, 0.8, 0.08, '#8a8f92', bx - 0.7, by + 0.35, bz).box(0.08, 0.8, 0.08, '#8a8f92', bx + 0.7, by + 0.35, bz);
  const plate = letters(1.6, 2, [{ text: 'गोड्डा स्टेशन', y: 0.12, size: 0.1 }, { text: 'Godda station', y: 0.22, size: 0.075 }, { text: 'मुख्य हॉल  ↑', y: 0.42, size: 0.085 }, { text: 'प्लेटफ़ॉर्म  ↑', y: 0.55, size: 0.085 }, { text: 'पार्किंग  →', y: 0.68, size: 0.085 }, { text: 'Hall, platform, parking', y: 0.85, size: 0.06 }], { back: '#1d3f63', px: 320 });
  plate.position.set(bx, by + 1.75, bz + 0.07);
  const r = rng(77);
  for (let i = 0; i < 46; i++) { const s = r() < 0.5 ? -1 : 1; const [x, z] = [s * (3.4 + r() * 20), i % 3 ? 28.2 + r() * 1.2 : 30 + r() * 33]; k.ball(0.22 + r() * 0.24, ['#5d7440', '#6f8148', '#4d6638'][i % 3], x, f.ground(x, z) + 0.2, z, [1, 0.85, 1], 7); }
  f.posts([...posts, [mx, mz], [bx, bz]], 0.22);
  f.posts([[0, 33]], 1.15);
  f.group.add(plain(k), t.dark(lit), plate);
  g.add(pools(world, t, pool));
  t.show(g, ...f.out(0, 34), 900);
}

/** The two-storey station building behind the arch. */
export function station(t: Town): void {
  const { world, rooms } = t.play;
  const b = world.buildings[25480];
  const plan = rooms.plan(b);
  if (!plan) return;
  const [f, yard] = [Frame.of(world, plan), Frame.of(world, plan)];
  const ring = f.ring(b);
  const [k, lit] = [new Kit(), new Kit()];
  const top = b.y + 7.3 - f.y;
  const r = rng(b.seed);
  const [wall, red, trim] = ['#ece2cb', '#b06a4c', '#8a4a38'];
  wrap(k, lit, ring, (q, l, L, i) => {
    const front = i === b.front;
    const at = plan.door - ring[i][0];
    const gaps: Gap[] = [];
    const doors: Gap[] = [];
    if (front) {
      doors.push([at - plan.doorW / 2, 0, at + plan.doorW / 2, plan.doorH]);
      for (const s of [-1, 1]) for (const u of [2.2, 4.75]) if (at + s * u > 1.2 && at + s * u < L - 1.2) gaps.push([at + s * u - 1.05, 0.35, at + s * u + 1.05, 2.6]);
      for (const s of [-1, 1]) for (const u of [1.65, 4.75]) gaps.push([at + s * u - 1.3, 5.1, at + s * u + 1.3, 6.4]);
    } else for (let n = Math.floor(L / 3.2), j = 0; j < n; j++) { const x = (L * (j + 0.5)) / n; gaps.push([x - 0.75, 1, x + 0.75, 2.4], [x - 0.75, 4.3, x + 0.75, 5.7]); }
    pierced(q, [[0, -1.6], [L, -1.6], [L, top], [0, top]], [...doors, ...gaps].map(box), wall);
    for (const g of gaps) glaze(q, l, g, r, { cols: 2, glass: ['#31505c', '#3d5f6c'], frame: '#efece3', bars: front ? 0 : 5, lit: front ? 1 : 0.45 });
    const cut = front ? [[0, at - plan.doorW / 2 - 0.16], [at + plan.doorW / 2 + 0.16, L]] : [[0, L]];
    for (const [a, c] of cut) q.box(c - a, 1.95, 0.08, red, (a + c) / 2, -0.62, 0.04).box(c - a, 0.06, 0.12, '#e3cdb0', (a + c) / 2, 0.37, 0.04);
    q.box(L + 0.1, 0.28, 0.42, trim, L / 2, 3.2, 0.16).box(L + 0.2, 0.3, 0.36, trim, L / 2, top - 0.12, 0.06);
    if (L > 6 && !front) for (let x = 0; x <= L + 0.01; x += L / Math.floor(L / 3.2)) q.box(0.34, top - 0.3, 0.14, '#e2d3b4', Math.min(L - 0.17, Math.max(0.17, x)), top / 2 - 0.3, 0.05);
  });
  slab(k, ring, top - 0.75, 0.2, '#a39c90');
  doorframe(k, plan, '#d8d4c9');
  k.box(9.4, 0.22, 3.2, '#e6ded0', 0, 3.0, 1.7).box(9.5, 0.34, 0.14, trim, 0, 3.02, 3.3);
  const sign = letters(8.6, 1.25, [{ text: 'गोड्डा रेलवे स्टेशन', y: 0.34, size: 0.44, color: '#17233c' }, { text: 'GODDA RAILWAY STATION', y: 0.77, size: 0.25, color: '#17233c' }], { back: '#f3c733', edge: '#17233c', px: 1024 });
  sign.position.set(0, 4.15, 0.3);
  f.group.add(plain(k), t.dark(lit), sign);
  leafs(t, f, plan, { glass: '#4d7079', frame: '#d9dcdc' });
  t.swap(b, f.group, 1500, 7.3);

  const s = new Kit();
  for (const x of [-4.2, 4.2]) s.cyl(0.13, 0.13, 3.6, '#efe9dc', x, 1.15, 3, 12);
  yard.posts([[-4.2, 3], [4.2, 3]], 0.16);
  yard.steps(s, -2.4, 2.4, 0.2, '#c4b8a4');
  yard.group.add(plain(s));
  canopy(t, yard);
  garden(t, yard);
  t.show(yard.group, b.cx, b.cz, 2200);
  t.clear((x, z) => { const [lx, lz] = yard.into(x, z); return lx > -26 && lx < 28 && lz > -2 && lz < 66; }, ...yard.out(0, 32), 60);
}
