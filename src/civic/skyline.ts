import { Kit, type V3 } from '../models';
import { Frame, letters, plain, Rods, type P2, type Town } from './parts';

const at = (a: number, r: number): P2 => [Math.sin(a) * r, Math.cos(a) * r];

/** Red warning lamps, on after dark. */
function beacon(t: Town, f: Frame, spots: V3[]): void {
  const k = new Kit();
  for (const [x, y, z] of spots) k.ball(0.42, '#ff2a1c', x, y, z, undefined, 8);
  f.group.add(t.dark(k));
}

function railing(k: Kit, r: number, y: number, n: number, color: string): void {
  const rods = new Rods(4);
  for (let i = 0; i < n; i++) {
    const [[ax, az], [bx, bz]] = [at((i / n) * 6.2832, r), at(((i + 1) / n) * 6.2832, r)];
    rods.add([ax, y, az], [ax, y + 1, az], 0.025).add([ax, y + 1, az], [bx, y + 1, bz], 0.025).add([ax, y + 0.55, az], [bx, y + 0.55, bz], 0.02);
  }
  rods.into(k, color);
}

/** Pani Tanki beside the chowk: a small flat-bottomed tank with a gallery on eight columns. */
function paniTanki(t: Town): void {
  const { world, city } = t.play;
  const base = world.buildings.find((b) => Math.hypot(b.cx + 95.4, b.cz + 9.1) < 2.5 && b.kind === 'house');
  const f = new Frame(world, -94.5, world.ground(-94.5, -10.5), -10.5, 0.42);
  f.group.name = 'civic:panitanki';
  const k = new Kit();
  const [body, band, rib] = ['#dcd6c2', '#5f86a6', '#b8b19c'];
  const legs = Array.from({ length: 8 }, (_, i) => at((i / 8) * 6.2832 + 0.39, 4.3));
  for (const [x, z] of legs) k.cyl(0.24, 0.3, 13.6, body, x, 6.2, z, 10).box(0.95, 0.5, 0.95, '#a39c8e', x, 0.05, z);
  for (const y of [3.7, 7.2, 10.6]) legs.forEach(([x, z], i) => { const [u, v] = legs[(i + 1) % 8]; k.box(Math.hypot(u - x, v - z), 0.36, 0.26, rib, 0, 0, 0, [0, Math.atan2(z - v, u - x), 0], [(x + u) / 2, y, (z + v) / 2]); });
  k.cyl(6.5, 6.5, 0.32, rib, 0, 13.1, 0, 28).cyl(5.7, 5.7, 5.2, body, 0, 15.8, 0, 28).cyl(5.75, 5.75, 0.7, band, 0, 17.3, 0, 28).cyl(5.75, 5.75, 0.16, '#9b9a86', 0, 14.2, 0, 28).cyl(0.7, 6.1, 1.5, '#b4ab96', 0, 19.1, 0, 28).cyl(0.5, 0.6, 0.6, body, 0, 20.1, 0, 12);
  for (let i = 0; i < 11; i++) { const [x, z] = at(i * 0.571 + 0.2, 5.72); k.box(0.34 + (i % 3) * 0.22, 1.7 + (i % 4) * 0.6, 0.04, i % 2 ? '#8f8f78' : '#a7a590', 0, 0, 0, [0, i * 0.571 + 0.2, 0], [x, 14.6 + (i % 3) * 0.3, z]); }
  railing(k, 6.4, 13.25, 22, '#5f6b70');
  const stair = new Rods(4);
  for (const s of [-0.28, 0.28]) stair.add([s, 0, 4.95], [s, 14.2, 4.95], 0.035);
  for (let y = 0.4; y < 14.2; y += 0.38) stair.add([-0.28, y, 4.95], [0.28, y, 4.95], 0.02);
  for (let y = 2.4; y < 13; y += 1.1) for (const s of [-1, 1]) stair.add([s * 0.3, y, 4.95], [s * 0.36, y, 5.55], 0.02).add([s * 0.36, y, 5.55], [0, y, 5.75], 0.02);
  stair.into(k, '#4f5a60');
  k.box(3.2, 2.7, 3, '#c9d3c4', 0, 1.2, -0.4).box(3.7, 0.16, 3.5, '#a39c8e', 0, 2.62, -0.4).box(0.95, 1.95, 0.08, '#2f5f86', 0.5, 0.95, 1.12).box(0.7, 0.7, 0.07, '#3a4348', -0.85, 1.5, 1.12).cyl(0.17, 0.17, 13.2, '#3f6f8f', -2.1, 6.4, 0.6, 10).cyl(0.13, 0.13, 13.2, '#7d868a', 2.1, 6.4, 0.6, 10).tube([[-2.1, 0.5, 0.6], [-2.1, 0.35, 2.4], [-2.6, 0.35, 5.6]], 0.17, '#3f6f8f', 8);
  const name = letters(4.6, 1.05, [{ text: 'पानी टंकी', y: 0.55, size: 0.8, color: '#2f5f86' }], { px: 384, thick: 0.03 });
  name.position.set(0, 15.7, 5.86);
  f.group.add(plain(k), name);
  f.posts(legs, 0.36);
  f.solid([[-1.6, 1, 1.6, 1, 0.12], [-1.6, -1.8, 1.6, -1.8, 0.12], [-1.6, -1.8, -1.6, 1, 0.12], [1.6, -1.8, 1.6, 1, 0.12]]);
  if (base) { world.remove(base); city.replace(base.index, f.group, 1700); } else t.show(f.group, f.x, f.z, 1700);
  t.clear((x, z) => Math.hypot(x + 94.5, z + 10.5) < 7.5, f.x, f.z, 20);
}

/** The big concrete bowl on braced columns near the fair ground, after a news photograph. */
function bowl(t: Town): void {
  const { world } = t.play;
  const f = new Frame(world, 41, world.ground(41, 296), 296, 0.2);
  f.group.name = 'civic:bowl';
  const k = new Kit();
  const [body, beam] = ['#cfcabb', '#8a4a40'];
  const legs = Array.from({ length: 12 }, (_, i) => at((i / 12) * 6.2832, 7.4));
  const H = 21.6;
  for (const [x, z] of legs) k.cyl(0.36, 0.42, H + 1.2, '#dcd8cb', x, H / 2 - 0.6, z, 10).box(1.3, 0.5, 1.3, '#a39c8e', x, f.ground(x, z) + 0.1, z);
  for (const y of [5.4, 10.8, 16.2]) legs.forEach(([x, z], i) => { const [u, v] = legs[(i + 1) % 12]; k.box(Math.hypot(u - x, v - z), 0.55, 0.42, beam, 0, 0, 0, [0, Math.atan2(z - v, u - x), 0], [(x + u) / 2, y, (z + v) / 2]); });
  k.cyl(8, 7.9, 0.7, beam, 0, H, 0, 36);
  k.lathe([[7.9, 0.2], [9.4, 1.3], [11.6, 3.6], [12.5, 4.5], [12.5, 4.9], [12, 5], [11.75, 5.1], [11.95, 11.2], [12.15, 11.3], [12.15, 11.75]], body, 0, H, 0, 40);
  k.lathe([[12.15, 0], [9, 0.75], [5, 1.3], [0.05, 1.5]], '#b7b1a0', 0, H + 11.7, 0, 40).cyl(0.9, 0.9, 0.7, body, 0, H + 13.3, 0, 14);
  for (let i = 0; i < 26; i++) { const a = i * 0.2417; const [x, z] = at(a, 11.9 + (i % 2) * 0.02); k.box(0.3 + (i % 4) * 0.35, 1.8 + ((i * 7) % 5) * 0.75, 0.05, ['#a9a48f', '#97957f', '#bdb7a4'][i % 3], 0, 0, 0, [0, a, 0], [x, H + 9.9 - ((i * 7) % 5) * 0.37, z]); }
  k.cyl(11.98, 11.96, 0.16, '#a39d8a', 0, H + 8.1, 0, 40).cyl(1.5, 1.6, H, '#d5d0c1', 0, H / 2 - 0.4, 0, 14);
  for (let i = 0; i < 74; i++) { const a = i * 0.33; const [x, z] = at(a, 2.35); k.box(1.5, 0.08, 0.62, '#b9b3a3', 0, 0, 0, [0, a + Math.PI / 2, 0], [x, 0.3 + i * 0.29, z]); }
  const pipe = at(0.26, 5.6);
  k.cyl(0.32, 0.32, H + 0.6, '#4a7391', pipe[0], H / 2 - 0.2, pipe[1], 12);
  railing(k, 12.05, H + 11.75, 32, '#6b7276');
  f.group.add(plain(k));
  f.posts(legs, 0.46);
  f.posts([[0, 0]], 3.1);
  beacon(t, f, [[0, H + 14.2, 0]]);
  t.show(f.group, f.x, f.z, 2200);
  t.clear((x, z) => Math.hypot(x - 41, z - 296) < 13, f.x, f.z, 30);
}

/** A funnel-shaped tank on a single hollow shaft. */
function funnel(t: Town): void {
  const { world } = t.play;
  const f = new Frame(world, -765, world.ground(-765, 143), 143, 2.4);
  f.group.name = 'civic:funnel';
  const k = new Kit();
  const [body, blue] = ['#eceeea', '#3c86b0'];
  k.lathe([[4.5, -1.5], [4.4, 0.4], [3.9, 1.4], [3.7, 17], [4.1, 18.5], [6.2, 20.6], [10.2, 23.2], [13, 25], [13.3, 25.4], [13.3, 28.6], [13.6, 28.8], [13.6, 29.3]], body, 0, 0, 0, 44);
  k.lathe([[13.6, 0], [10, 1.3], [5, 2.4], [0.05, 2.8]], '#cfd6d8', 0, 29.2, 0, 44).cyl(1, 1.1, 0.9, body, 0, 32.2, 0, 14).cyl(13.37, 13.37, 0.9, blue, 0, 27.6, 0, 44).cyl(3.86, 3.88, 0.7, blue, 0, 14.6, 0, 30).cyl(3.9, 3.92, 0.7, blue, 0, 6.4, 0, 30);
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832; const rib = new Rods(4); const p = ([r, y]: P2): V3 => { const [x, z] = at(a, r); return [x, y, z]; }; rib.add(p([4.15, 18.4]), p([6.3, 20.5]), 0.16).add(p([6.3, 20.5]), p([10.3, 23.1]), 0.16).add(p([10.3, 23.1]), p([13.1, 24.95]), 0.16); rib.into(k, '#d3d8d6'); }
  for (let i = 0; i < 9; i++) { const a = i * 0.9; const [x, z] = at(a, 3.76); k.box(0.55, 1, 0.12, '#33434c', 0, 0, 0, [0, a, 0], [x, 3.2 + i * 1.55, z]); }
  k.box(1.5, 2.3, 0.2, '#2f5f86', 0, 1.15, 4.28).box(2.2, 0.14, 1.1, '#c3c0b5', 0, 2.55, 4.7).box(2.4, 0.4, 1.3, '#a39c8e', 0, -0.05, 4.9);
  const [px, pz] = at(2.4, 4.7);
  k.cyl(0.3, 0.3, 21, '#4a7391', px, 9.8, pz, 12).tube([[px, 0.6, pz], [px * 1.4, 0.4, pz * 1.4], [px * 2, 0.4, pz * 2]], 0.3, '#4a7391', 8);
  railing(k, 13.45, 29.3, 34, '#7f8a8f');
  const name = letters(8.2, 1.5, [{ text: 'शुद्ध पेयजल', y: 0.54, size: 0.8, color: '#2a6c96' }], { px: 512, thick: 0.03 });
  name.position.set(0, 26.25, 13.6);
  f.group.add(plain(k), name);
  f.posts([[0, 0]], 4.45);
  f.posts([[px, pz]], 0.35);
  beacon(t, f, [[0, 33, 0]]);
  t.show(f.group, f.x, f.z, 2200);
  t.clear((x, z) => Math.hypot(x + 765, z - 143) < 9, f.x, f.z, 30);
}

/** An open steel lattice that narrows upwards, painted in bands. */
function lattice(k: Kit, H: number, r0: number, r1: number, sides: number, bays: number, colors: string[], band: number, leg = 0.07): void {
  const rods = colors.map(() => new Rods(4));
  let y = 0;
  const radius = (h: number): number => r0 + (r1 - r0) * Math.min(1, h / (H * 0.86));
  const sizes = Array.from({ length: bays }, (_, i) => 1.7 - (i / bays) * 0.9);
  const sum = sizes.reduce((a, b) => a + b, 0);
  for (const s of sizes) {
    const top = y + (s / sum) * H;
    const rod = rods[Math.floor(((y + top) / 2 / H) * band) % colors.length];
    for (let i = 0; i < sides; i++) {
      const [a, b] = [(i / sides) * 6.2832, ((i + 1) / sides) * 6.2832];
      const [[ax, az], [bx, bz], [cx, cz], [dx, dz]] = [at(a, radius(y)), at(b, radius(y)), at(a, radius(top)), at(b, radius(top))];
      rod.add([ax, y, az], [cx, top, cz], leg).add([ax, y, az], [dx, top, dz], leg * 0.55).add([bx, y, bz], [cx, top, cz], leg * 0.55).add([cx, top, cz], [dx, top, dz], leg * 0.55);
    }
    y = top;
  }
  rods.forEach((q, i) => q.into(k, colors[i]));
}

function dish(k: Kit, r: number, a: number, dist: number, y: number): void {
  const d = new Kit().cyl(r, r, 0.5, '#e4e5e2', 0, 0, 0, 20, [Math.PI / 2, 0, 0]).cyl(r * 0.97, r * 0.97, 0.03, '#c3c9cc', 0, 0, 0, 20, [Math.PI / 2, 0, 0], [0, 0, 0.27]).box(0.12, 0.12, 0.8, '#7d868a', 0, 0, -0.5);
  const [x, z] = at(a, dist);
  k.stamp(d, x, y, z, a);
}

function panels(k: Kit, n: number, r: number, y: number, h: number): void {
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; const [x, z] = at(a, r); k.box(0.32, h, 0.16, '#eceeec', 0, 0, 0, [0.05, a, 0], [x, y, z]).box(0.07, h + 0.3, 0.07, '#8f979b', ...((): V3 => { const [u, v] = at(a, r - 0.18); return [u, y, v]; })()); }
}

/** The tower behind the telephone exchange, with the two dishes seen in the rain photograph of the chowk. */
function exchange(t: Town): void {
  const { world } = t.play;
  const f = new Frame(world, -216.31, world.ground(-216.31, -51.84), -51.84, 0.4);
  f.group.name = 'civic:exchange';
  const k = new Kit();
  lattice(k, 62, 4.4, 0.95, 4, 19, ['#c8402f', '#ecebe6'], 7, 0.085);
  for (const a of [0, 1, 2, 3].map((i) => at((i / 4) * 6.2832, 4.4))) k.box(1.1, 1, 1.1, '#a39c8e', a[0], 0.1, a[1]);
  dish(k, 1.5, 1.35, 2.2, 47.5);
  dish(k, 1.3, 1.2, 2.5, 41.5);
  dish(k, 0.8, -1.9, 1.9, 51);
  k.cyl(1.7, 1.7, 0.12, '#8f979b', 0, 53.5, 0, 14).cyl(0.05, 0.08, 7, '#d8dad9', 0, 65, 0, 8);
  panels(k, 6, 1.75, 55.2, 2);
  const ladder = new Rods(4);
  for (const s of [-0.2, 0.2]) ladder.add([s, 0, 0.6], [s, 60, 0.1], 0.03);
  ladder.into(k, '#9aa1a4');
  k.box(3.4, 2.5, 2.4, '#dfe1dc', 7.4, 1.1, 0).box(3.7, 0.14, 2.7, '#8f979b', 7.4, 2.4, 0).box(0.8, 1.9, 0.06, '#5d7480', 7, 0.95, 1.22);
  f.group.add(plain(k));
  f.posts([0, 1, 2, 3].map((i) => at((i / 4) * 6.2832, 4.4)), 0.6);
  f.solid([[5.9, 0, 8.9, 0, 1.2]]);
  beacon(t, f, [[0, 68.7, 0], [0, 40, 2.4]]);
  t.show(f.group, f.x, f.z, 2300);
  t.clear((x, z) => { const [lx, lz] = f.into(x, z); return Math.abs(lz) < 5 && lx > -5 && lx < 10; }, f.x, f.z, 20);
}

/** A plain steel pole with sector antennas. */
function monopole(t: Town): void {
  const { world } = t.play;
  const f = new Frame(world, -635.77, world.ground(-635.77, -154.3), -154.3, 0.7);
  f.group.name = 'civic:monopole';
  const k = new Kit().cyl(0.32, 0.62, 30, '#d3d6d5', 0, 15, 0, 16).cyl(1, 1.1, 0.6, '#a39c8e', 0, 0.15, 0, 16).cyl(0.7, 0.7, 0.1, '#8f979b', 0, 10, 0, 16).cyl(0.6, 0.6, 0.1, '#8f979b', 0, 20, 0, 16).cyl(1.5, 1.5, 0.1, '#8f979b', 0, 27, 0, 12).cyl(0.04, 0.06, 3, '#c9cccb', 0, 31.4, 0, 6);
  railing(k, 1.45, 27, 9, '#8f979b');
  panels(k, 3, 1.35, 29, 2.3);
  panels(k, 3, 0.75, 24.2, 1.8);
  dish(k, 0.45, 2, 0.8, 22);
  k.box(1.3, 1.7, 0.8, '#e2e4e1', 2.3, 0.85, 0).box(1, 1.5, 0.05, '#c3c9c8', 2.3, 0.85, 0.42);
  f.group.add(plain(k));
  f.posts([[0, 0]], 1.05);
  f.solid([[1.8, 0, 2.8, 0, 0.42]]);
  beacon(t, f, [[0, 33, 0]]);
  t.show(f.group, f.x, f.z, 1700);
}

/** A slim three-sided lattice squeezed between the shops. */
function slim(t: Town): void {
  const { world } = t.play;
  const f = new Frame(world, -1982.25, world.ground(-1982.25, -669.18), -669.18, 0.3);
  f.group.name = 'civic:slim';
  const k = new Kit();
  lattice(k, 38, 1.25, 0.55, 3, 20, ['#a9b0b3'], 1, 0.05);
  k.cyl(1.5, 1.6, 0.5, '#a39c8e', 0, 0, 0, 14).cyl(0.04, 0.05, 4, '#c9cccb', 0, 40, 0, 6);
  panels(k, 3, 1.05, 35.5, 2);
  panels(k, 3, 0.95, 31.5, 2);
  dish(k, 0.6, 0.6, 1.1, 27);
  dish(k, 0.4, 3.9, 1, 29);
  k.box(0.7, 1.4, 0.5, '#d9dcda', 0, 1.3, 1.5);
  f.group.add(plain(k));
  f.posts([[0, 0]], 1.45);
  beacon(t, f, [[0, 42.2, 0]]);
  t.show(f.group, f.x, f.z, 1700);
}

/** The tall guyed mast south of the town, red and white, with wires to anchors on free ground. */
function guyed(t: Town): void {
  const { world } = t.play;
  const [X, Z, H] = [-150.55, 1095.56, 84];
  const f = new Frame(world, X, world.ground(X, Z), Z, 0);
  f.group.name = 'civic:guyed';
  const levels = [22, 42, 62, 80];
  const free = (a: number, R: number): boolean => {
    const [x, z] = at(a, R);
    const n = world.nearest(X + x, Z + z, 14);
    if ((n && n.dist < n.road.w / 2 + 1.6) || world.push(X + x, Z + z, 1.2).hit) return false;
    for (let q = 0.5; q < 1; q += 0.03) { const b = world.buildingAt(X + x * q, Z + z * q); if (b && b.y + b.h - f.y > levels[0] * (1 - q)) return false; }
    return true;
  };
  let [turn, best]: [number, number[]] = [0, [34, 34, 34]];
  search: for (let i = 0; i < 40; i++) {
    const found = [0, 1, 2].map((j) => [36, 40, 32, 44, 28, 48].find((R) => free(i * 0.0524 + (j * Math.PI * 2) / 3, R)) ?? 0);
    if (found.every(Boolean)) { [turn, best] = [i * 0.0524, found]; break search; }
  }
  const k = new Kit();
  lattice(k, H, 0.72, 0.72, 3, 52, ['#cf3b2b', '#f1f0eb'], 9, 0.055);
  k.cyl(0.9, 1.2, 0.9, '#a39c8e', 0, 0.1, 0, 12).cyl(0.05, 0.08, 8, '#cf3b2b', 0, H + 4, 0, 8);
  const wires = new Rods(3);
  best.forEach((R, j) => {
    const a = turn + (j * Math.PI * 2) / 3;
    const [x, z] = at(a, R);
    const g = f.ground(x, z);
    levels.forEach((y) => { const [u, v] = at(a, 0.7); wires.add([u, y, v], [x, g + 0.7, z], 0.022); });
    k.box(1.2, 1.1, 1.8, '#a39c8e', 0, 0, 0, [0, a, 0], [x, g + 0.35, z]).box(0.12, 0.5, 0.9, '#5f6a6e', 0, 0, 0, [0.5, a, 0], [x, g + 1, z]);
    f.posts([[x, z]], 0.8);
  });
  wires.into(k, '#6b7276');
  k.box(2.6, 2.4, 2.2, '#dcd8c8', 3.4, 1.1, -2).box(2.9, 0.14, 2.5, '#a39c8e', 3.4, 2.35, -2);
  f.group.add(plain(k));
  f.posts([[0, 0]], 1.05);
  f.solid([[2.6, -2, 4.2, -2, 1.05]]);
  beacon(t, f, [[0, H + 8.2, 0], [0, 42, 0.9]]);
  t.show(f.group, X, Z, 2300);
}

export const skyline = [paniTanki, bowl, funnel, exchange, monopole, slim, guyed];
