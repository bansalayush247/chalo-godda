import * as THREE from 'three';
import { canvas, texture } from '../city';
import { Kit } from '../models';
import { plaster, sandstone, washed } from '../street/masonry';
import { Fields } from '../street/props';
import { rng } from '../world';
import { box, drape, Frame, letters, pierced, plain, pools, recolor, Rods, sheet, slab, spline, wrap, type Gap, type P2, type Town } from './parts';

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

/** The light that falls on the gate after dark: warm from below, and saffron, white and green from the edge of the roof. */
function wash(base: number): THREE.MeshBasicMaterial {
  const [w, h, W, H] = [WR - WL, 11, 512, 180];
  const [c, g] = canvas(W, H);
  const image = g.createImageData(W, H);
  const colors = [[238, 142, 40], [240, 196, 214], [14, 214, 48]];
  for (let i = 0; i < W; i++) {
    const at = (i + 0.5) / W;
    const [b, green] = [Math.min(1, Math.max(0, (at - 0.33) / 0.07)), at > 0.69];
    const top = colors[2].map((v, n) => (green ? v : colors[0][n] * (1 - b) + colors[1][n] * b));
    for (let j = 0; j < H; j++) {
      const low = h * (1 - (j + 0.5) / H) - 0.7;
      const below = Math.max(0, wave(WL + at * w) - 1.75 - low);
      const near = green ? Math.min(1, Math.max(0, (2.1 - below) / 0.25)) : Math.exp(-below / (at < 0.36 ? 2.6 : 2));
      const up = 0.62 + 0.38 * Math.exp(-Math.max(0, low) / 3.5);
      const warm = [222, 104, 28].map((v) => v * up);
      top.forEach((v, n) => { image.data[(j * W + i) * 4 + n] = Math.min(255, v * near * (1 - below * 0.05) + warm[n] * (1 - near)); });
      image.data[(j * W + i) * 4 + 3] = 255;
    }
  }
  g.putImageData(image, 0, 0);
  const map = texture(c, false);
  map.repeat.set(1 / w, 1 / h);
  map.offset.set(-WL / w, (0.7 - base) / h);
  return washed(map);
}

/** Wave-shaped space truss on slim columns over the free-standing arch wall. */
function canopy(t: Town, f: Frame, things: Fields): void {
  const base = f.ground(0, WZ);
  const [nx, nz, z0, z1, x0, x1, deep] = [18, 8, 2.2, 21.2, -19.5, 20.5, 1.05];
  const X = (i: number): number => x0 + ((x1 - x0) * i) / nx;
  const Z = (j: number): number => z0 + ((z1 - z0) * j) / nz;
  const top = (i: number): number => base + wave(X(i));
  const [k, lit] = [new Kit(), new Kit()];
  const [chords, webs] = [new Rods(7), new Rods(5)];
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      if (i < nx) chords.add([X(i), top(i), Z(j)], [X(i + 1), top(i + 1), Z(j)], 0.055);
      if (j < nz) chords.add([X(i), top(i), Z(j)], [X(i), top(i), Z(j + 1)], 0.05);
      k.ball(0.085, '#e4e2dc', X(i), top(i), Z(j), undefined, 6);
      if (i === nx || j === nz) continue;
      const low: [number, number, number] = [X(i + 0.5), top(i + 0.5) - deep, Z(j + 0.5)];
      k.ball(0.085, '#e4e2dc', ...low, undefined, 6);
      if (i + 1 < nx) chords.add(low, [X(i + 1.5), top(i + 1.5) - deep, Z(j + 0.5)], 0.055);
      if (j + 1 < nz) chords.add(low, [X(i + 0.5), top(i + 0.5) - deep, Z(j + 1.5)], 0.05);
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) webs.add(low, [X(i + a), top(i + a), Z(j + b)], 0.035);
    }
  chords.into(k, '#e6e4de');
  webs.into(k, '#d8d6d0');
  /** Purlins carry the ribbed sheets. */
  const purlins = new Rods(4);
  for (let j = 0; j <= nz * 2; j++) for (let i = 0; i < nx; i++) purlins.add([X(i), top(i) + 0.09, Z(j / 2)], [X(i + 1), top(i + 1) + 0.09, Z(j / 2)], 0.03);
  purlins.into(k, '#c9c8c2');
  const skin = (lift: number, rib = 0) => (u: number, v: number): [number, number, number] => { const x = x0 + (x1 - x0) * u; return [x, base + wave(x) + lift + (Math.round(u * 160) % 2 ? rib : 0), z0 + (z1 - z0) * v]; };
  k.add(sheet(160, 1, skin(0.16, 0.035)), '#b9c0c3').add(sheet(160, 1, skin(0.13, 0.035), true), '#e2ebf4');
  for (const z of [z0, z1]) for (let i = 0; i < 40; i++) { const [a, b] = [x0 + ((x1 - x0) * i) / 40, x0 + ((x1 - x0) * (i + 1)) / 40]; k.box(Math.hypot(b - a, wave(b) - wave(a)) + 0.01, 0.2, 0.03, '#dedcd6', 0, 0, 0, [0, 0, Math.atan2(wave(b) - wave(a), b - a)], [(a + b) / 2, base + (wave(a) + wave(b)) / 2 + 0.12, z]); }
  const [saffron, white, green] = [new THREE.Color('#f08a24'), new THREE.Color('#c9b3cf'), new THREE.Color('#0cc428')];
  lit.add(sheet(40, 14, skin(0.05), true), '#ffffff').last((g) => recolor(g, (x, _, z) => {
    const q = (x - x0) / (x1 - x0);
    const c = q < 0.45 ? saffron.clone().lerp(white, Math.max(0, (q - 0.1) / 0.35)) : white.clone().lerp(green, Math.min(1, Math.max(0, (q - 0.55) / 0.25)));
    return c.multiplyScalar(0.34 + 0.5 * Math.exp(-(((z - WZ) / 5) ** 2)));
  }));
  for (const x of COLS)
    for (const z of [18, 5.2]) {
      const foot = f.ground(x, z) + 0.68;
      const head = base + wave(x) - deep;
      things.put('pedestal', x, foot - 0.675, z);
      k.cyl(0.14, 0.15, head - 1.9 - foot, '#efece4', x, (head - 1.9 + foot) / 2, z, 20).cyl(0.23, 0.23, 0.05, '#e2dfd7', x, head - 1.95, z, 20).cyl(0.17, 0.17, 0.06, '#dcd9d0', x, (head + foot) / 2, z, 20);
      const arms = new Rods(9);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        arms.add([x, head - 1.95, z], [x + a * 1.15, base + wave(x + a * 1.15) - deep, z + b * 1.2], 0.075);
        k.prism([[0, 0], [0.32, 0.42], [0, 0.3]], 0.016, '#e2dfd7', 0, 0, 0, [0, -Math.atan2(b * 1.2, a * 1.15), 0], [x, head - 1.95, z]);
      }
      arms.into(k, '#efece4');
    }
  f.solid(COLS.flatMap((x) => [18, 5.2].map((z): [number, number, number, number, number] => [x - 0.3, z, x + 0.3, z, 0.6])));
  for (let i = 1; i < nx; i += 3) for (const j of [1.5, 4.5, 6.5]) { const [x, y, z] = [X(i + 0.5), top(i + 0.5) - deep - 0.36, Z(j)]; things.put('canopy-lamp', x, y, z); lit.cyl(0.15, 0.15, 0.01, '#fff6dc', x, y - 0.008, z, 16); }

  const rim: P2[] = [[WL, base - 0.7], [WR, base - 0.7]];
  for (let i = 0; i <= 40; i++) { const x = WR + ((WL - WR) * i) / 40; rim.push([x, base + wave(x) - 1.75]); }
  const wall = new Kit();
  pierced(wall, rim, [arch(0, 4.3, 8.05, base - 0.3), arch(-9, 3.2, 6.9, base - 0.3)], '#ffffff', WZ, 0.9);
  const face = new THREE.Mesh(wall.geometry(), sandstone());
  face.castShadow = face.receiveShadow = true;
  const glare = new THREE.Mesh(face.geometry, wash(base));
  glare.visible = false;
  t.night.push(glare);
  f.solid([[WL + 0.4, WZ - 0.45, -12.6, WZ - 0.45, 0.45], [-5.4, WZ - 0.45, -4.7, WZ - 0.45, 0.45], [4.7, WZ - 0.45, WR - 0.4, WZ - 0.45, 0.45]]);
  const [hi, en] = [letters(3.7, 1.75, [{ text: 'गोड्डा', y: 0.56, size: 0.74 }], { glow: true, thick: 0.16 }), letters(4.7, 1.25, [{ text: 'GODDA', y: 0.55, size: 0.96, font: '"Arial Rounded MT Bold","Helvetica Neue",Arial,sans-serif', weight: 800 }], { glow: true, thick: 0.16 })];
  hi.position.set(-10.9, base + 7.65, WZ + 0.2);
  en.position.set(-4.7, base + 7.85, WZ + 0.2);
  f.group.add(face, glare, hi, en, plain(k), t.dark(lit));
}

/** Path, bare lawn, lamps and boundary walls in front of the arch, as on the photograph of April 2026. */
function garden(t: Town, f: Frame, things: Fields): void {
  const { world, city } = t.play;
  const quad = (x0: number, z0: number, x1: number, z1: number): P2[] => [f.out(x0, z0), f.out(x1, z0), f.out(x1, z1), f.out(x0, z1)];
  const [k, lit] = [new Kit(), new Kit()];
  const pool: [number, number, number, string][] = [];
  const g = new THREE.Group();
  g.add(drape(world, quad(-25, 0.3, 27, 21.4), 0.13, 'blocks', 2, '#fff0d2'), drape(world, quad(-25, 21.4, 27, 27.1), 0.14, 'tar', 5));
  g.add(drape(world, quad(-25, 27.1, -2.1, 64), 0.1, 'turf', 6), drape(world, quad(2.1, 27.1, 27, 64), 0.1, 'turf', 6));
  g.add(drape(world, quad(-2, 27.1, 2, 66), 0.14, 'blocks', 2, '#ffe9b8'), drape(world, quad(-7.5, 31, 8.5, 35), 0.15, 'blocks', 2, '#ffe9b8'));
  world.raise({ pts: quad(-25, 0.3, 27, 64).flat(), solid: false, y: (x, z) => world.ground(x, z) + 0.11 });
  /** The ramp to the door, in bands of red and yellow blocks. */
  for (let i = 0; i < 12; i++) g.add(drape(world, quad(-3.2, 2.4 + i, 3.2, 3.4 + i), 0.15, 'blocks', 2, i % 2 ? '#f7c878' : '#cf7c60'));
  const inside = (x0: number, z0: number, x1: number, z1: number) => (x: number, z: number): boolean => { const [a, b] = f.into(x, z); return a > x0 && a < x1 && b > z0 && b < z1; };
  city.trees.beds.push({ covers: inside(-25, 0, 27, 27.3), grow: 0 }, { covers: inside(-2.2, 27, 2.2, 66), grow: 0 }, { covers: inside(-7.7, 30.8, 8.7, 35.2), grow: 0 }, { covers: inside(-25, 27, 27, 64), grow: 1.5 });
  const kerb = (x0: number, z0: number, x1: number, z1: number): void => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(L));
    for (let q = 0; q < n; q++) { const u = (q + 0.5) / n; const [x, z] = [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u]; things.put('kerbstone', x, f.ground(x, z) + 0.09, z, Math.atan2(x1 - x0, z1 - z0) + (q % 2) * Math.PI, '', [1, 1, L / n]); }
  };
  for (const s of [-1, 1]) {
    const [e, far] = s < 0 ? [-25, -7.6] : [27, 8.6];
    kerb(s * 2.1, 35.1, s * 2.1, 64);
    kerb(s * 2.1, 27.2, s * 2.1, 30.9);
    for (const z of [30.9, 35.1]) kerb(s * 2.1, z, far, z);
    kerb(far, 30.9, far, 35.1);
    kerb(e, 27.2, e, 64);
    kerb(e, 64, s * 2.1, 64);
    kerb(e, 27.2, s * 2.1, 27.2);
  }
  const flare = (x: number, z: number, h = 1): void => {
    const y = f.ground(x, z) + 0.11;
    things.put('flare', x, y, z, 0, '#d9d2bd', h);
    lit.lathe([[0.095, 1.575], [0.222, 1.855]].map(([a, b]): [number, number] => [a * h, b * h]), '#ffe2a0', x, y, z, 6);
    pool.push([...f.out(x, z), 5.4, '#ffc266']);
  };
  const globe = (x: number, z: number): void => {
    const y = f.ground(x, z) + 0.11;
    things.put('bollard', x, y, z);
    lit.lathe([[0.02, 0.655], [0.064, 0.667], [0.109, 0.72], [0.125, 0.79], [0.109, 0.862], [0.064, 0.91]], '#fff0c4', x, y, z, 18);
    pool.push([...f.out(x, z), 3.4, '#ffc266']);
  };
  for (const [x, z] of [[-2.6, 30.4], [2.6, 30.4], [-2.6, 35.6], [2.6, 35.6], [-8.1, 33], [9.1, 33]] as P2[]) flare(x, z);
  for (const [x, z] of [[-5.4, 30.3], [5.6, 30.3], [-5.4, 35.8], [5.6, 35.8], [-2.6, 42], [2.6, 48], [-2.6, 54], [2.6, 60], [-20, 28], [-13.5, 28], [12.5, 28], [18.5, 28], [24.5, 28], [25.8, 38], [25.8, 50], [-23.8, 40], [-23.8, 52]] as P2[]) globe(x, z);
  const hooks: [number, number, number][] = [[-5.05, 17.2, 0], [8.4, 17.2, 0], [21.8, 19.4, 0], [25.6, 24.4, 0], [-21.6, 19.4, Math.PI], [-24.2, 45, Math.PI], [26.2, 45, 0]];
  for (const [x, z, turn] of hooks) {
    const y = f.ground(x, z);
    things.put('hook-lamp', x, y, z, turn);
    lit.lathe([[0.02, 4.045], [0.055, 4.055], [0.115, 4.125], [0.156, 4.27], [0.14, 4.376]], '#ffedbe', x - 0.68 * Math.cos(turn), y, z + 0.68 * Math.sin(turn), 16);
    pool.push([...f.out(x, z), 8, '#ffb95e']);
  }
  things.put('planter', 0, f.ground(0, 33) + 0.05, 33);
  f.solid([[-0.5, 33, 0.5, 33, 0.62]]);
  const [mx, mz] = [-11.5, 32.5];
  things.put('high-mast', mx, f.ground(mx, mz), mz);
  things.put('cabinet', -9.2, f.ground(-9.2, 37.2), 37.2, Math.PI, '#e6dfa8');
  const [bx, bz] = [-8, 21];
  const by = f.ground(bx, bz);
  things.put('board-frame', bx, by, bz, Math.PI);
  const plate = letters(1.62, 2.24, [{ text: 'गोड्डा स्टेशन', y: 0.1, size: 0.085 }, { text: 'GODDA STATION', y: 0.18, size: 0.05 }, { text: 'मुख्य हॉल', y: 0.33, size: 0.06, x: 0.32, align: 'left' }, { text: 'Main hall', y: 0.385, size: 0.036, x: 0.32, align: 'left' }, { text: 'प्लेटफ़ॉर्म', y: 0.5, size: 0.06, x: 0.32, align: 'left' }, { text: 'Platforms', y: 0.555, size: 0.036, x: 0.32, align: 'left' }, { text: 'पैदल पुल', y: 0.67, size: 0.06, x: 0.32, align: 'left' }, { text: 'Footbridge', y: 0.725, size: 0.036, x: 0.32, align: 'left' }, { text: 'पार्किंग', y: 0.84, size: 0.06, x: 0.32, align: 'left' }, { text: 'Parking', y: 0.895, size: 0.036, x: 0.32, align: 'left' }], {
    back: '#17375e', px: 512, draw: (q, W, H) => {
      q.strokeStyle = '#c9d4e2';
      q.lineWidth = 3;
      q.beginPath(); q.moveTo(W * 0.08, H * 0.24); q.lineTo(W * 0.92, H * 0.24); q.stroke();
      [0, 0, 0, Math.PI / 2].forEach((turn, i) => {
        const [x, y] = [W * 0.18, H * (0.355 + i * 0.17)];
        q.fillStyle = '#f2f4f6';
        q.fillRect(x - 34, y - 34, 68, 68);
        q.save(); q.translate(x, y); q.rotate(turn);
        q.fillStyle = '#17375e';
        q.beginPath(); q.moveTo(0, -24); q.lineTo(20, 0); q.lineTo(7, 0); q.lineTo(7, 24); q.lineTo(-7, 24); q.lineTo(-7, 0); q.lineTo(-20, 0); q.fill();
        q.restore();
      });
    },
  });
  plate.position.set(bx, by + 1.6, bz + 0.035);
  /** Boundary: pillars with iron panels on the left, the low slotted wall on the right. The lane passes between them. */
  for (const z of [1.6, 4.2, 13.4, 16, 18.6]) things.put('railing', -25.4, f.ground(-25.4, z), z, Math.PI / 2);
  for (const z of [6.8, 21.2]) things.put('pillar', -25.4, f.ground(-25.4, z), z);
  f.solid([[-25.4, 1.4, -25.4, 6.8, 0.2], [-25.4, 13.4, -25.4, 21.2, 0.2]]);
  for (let i = 0; i < 4; i++) { const z = 12.5 + i * 2.4; things.put('slotted', 27.3, f.ground(27.3, z), z, Math.PI / 2); }
  f.solid([[27.3, 11.4, 27.3, 20.8, 0.15]]);
  f.posts([...hooks.map(([x, z]): P2 => [x, z]), [mx, mz], [bx - 0.9, bz], [bx + 0.9, bz], [-9.2, 37.2]], 0.24);
  f.group.add(t.dark(lit), plate);
  if (k.size) f.group.add(plain(k));
  g.add(pools(world, t, pool));
  t.show(g, ...f.out(0, 34), 900);
}

const [GREEN, CREAM, BRICK] = ['#c6d3b4', '#ead9a6', '#b0604a'];
/** The two-storey station building behind the arch: pale green walls between brick-red pillars, with cream bands. */
export function station(t: Town): void {
  const { world, rooms } = t.play;
  const b = world.buildings[25480];
  const plan = rooms.plan(b);
  if (!plan) return;
  const [f, yard] = [Frame.of(world, plan), Frame.of(world, plan)];
  const ring = f.ring(b);
  const [k, lit] = [new Kit(), new Kit()];
  const [things, outside] = [new Fields(16, 34), new Fields(16, 40)];
  const top = b.y + 7.3 - f.y;
  const r = rng(b.seed);
  wrap(k, lit, ring, (q, l, L, i) => {
    const front = i === b.front;
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const ry = Math.atan2(az - bz, bx - ax);
    /** Puts a modelled part on this wall: u along it, out from it. */
    const fix = (name: string, u: number, y: number, out = 0, tint = '', size: [number, number, number] = [1, 1, 1]): void => { things.put(name, ax + u * Math.cos(ry) + out * Math.sin(ry), y, az - u * Math.sin(ry) + out * Math.cos(ry), ry + Math.PI, tint, size); };
    const at = plan.door - ax;
    const doors: Gap[] = front ? [[at - plan.doorW / 2, 0, at + plan.doorW / 2, plan.doorH]] : [];
    const gaps: Gap[] = [];
    const window = (u: number, y: number, kind: 'barred' | 'wide' | 'tall'): void => {
      const [w, h] = { barred: [1.5, 1.4], wide: [2.6, 1.3], tall: [2.1, 2.25] }[kind];
      gaps.push([u - w / 2, y, u + w / 2, y + h]);
      fix(`window-${kind}`, u, y, 0, '#e9e6da');
      if (r() < (front ? 1 : 0.45)) l.add(new THREE.PlaneGeometry(w - 0.14, h - 0.14), ['#ffe0a3', '#e6f0ee', '#ffd691'][Math.floor(r() * 3)], u, y + h / 2, -0.085);
      if (kind === 'barred' && r() < 0.3) fix('airunit', u + 0.2, y - 0.86);
    };
    if (front) {
      for (const s of [-1, 1]) for (const u of [2.2, 4.75]) if (at + s * u > 1.2 && at + s * u < L - 1.2) window(at + s * u, 0.35, 'tall');
      for (const s of [-1, 1]) for (const u of [1.65, 4.75]) window(at + s * u, 5.1, 'wide');
    } else for (let n = Math.floor(L / 3.2), j = 0; j < n; j++) for (const y of [1, 4.3]) window((L * (j + 0.5)) / n, y, 'barred');
    pierced(q, [[0, -1.6], [L, -1.6], [L, top], [0, top]], [...doors, ...gaps].map(box), GREEN);
    const cut = front ? [[0, at - plan.doorW / 2 - 0.16], [at + plan.doorW / 2 + 0.16, L]] : [[0, L]];
    for (const [a, c] of cut) q.box(c - a, 1.95, 0.08, BRICK, (a + c) / 2, -0.62, 0.04).box(c - a, 0.06, 0.12, CREAM, (a + c) / 2, 0.37, 0.04);
    q.box(L + 0.1, 0.34, 0.3, CREAM, L / 2, 3.24, 0.12).box(L + 0.12, 0.07, 0.42, '#d8c284', L / 2, 3.44, 0.16);
    q.box(L + 0.1, 0.42, 0.24, CREAM, L / 2, top - 0.6, 0.08).box(L + 0.2, 0.12, 0.5, BRICK, L / 2, top - 0.02, 0.02);
    if (L > 6) {
      const n = Math.floor(L / 3.2);
      for (let j = 0; j <= n; j++) {
        const u = Math.min(L - 0.2, Math.max(0.2, (L * j) / n));
        if (front && Math.abs(u - at) < 6.2 && u > 0.3 && u < L - 0.3) continue;
        q.box(0.4, top + 1, 0.2, BRICK, u, top / 2 - 0.7, 0.07).box(0.5, 0.1, 0.28, CREAM, u, top - 0.86, 0.08);
        if (j % 3 === 1 && !front) for (let y = -0.4; y < top - 1; y += 3) fix('pipe', u + 0.36, y, 0.02, '#d9d6cb');
      }
    }
  });
  slab(k, ring, top - 0.75, 0.2, '#a39c90');
  /** Porch over the door. */
  k.box(9.4, 0.2, 3.2, '#e9e2cf', 0, 3.02, 1.7).box(9.6, 0.42, 0.16, BRICK, 0, 3.06, 3.34).box(9.7, 0.08, 0.26, CREAM, 0, 3.3, 3.34);
  for (const s of [-1, 1]) k.box(0.16, 0.42, 3.3, BRICK, s * 4.72, 3.06, 1.72);
  for (const s of [-1, 1]) k.box(0.12, plan.doorH + 0.12, 0.3, '#d8d4c9', plan.door + s * (plan.doorW / 2 + 0.06), plan.doorH / 2, -0.06);
  k.box(plan.doorW + 0.24, 0.12, 0.3, '#d8d4c9', plan.door, plan.doorH + 0.06, -0.06);
  const roof = new Kit();
  for (const [x, z] of [[-3, -4], [-1.2, -4], [4.5, -5]]) roof.lathe([[0, 0], [0.72, 0], [0.74, 0.1], [0.7, 0.14], [0.74, 0.4], [0.7, 0.44], [0.74, 0.7], [0.7, 0.74], [0.72, 1.05], [0.5, 1.25], [0.22, 1.32], [0.22, 1.42], [0, 1.44]], '#1c1d1f', x, top - 0.5, z, 28);
  const sign = letters(8.6, 1.5, [{ text: 'गोड्डा रेलवे स्टेशन', y: 0.24, size: 0.34, color: '#15130f' }, { text: 'GODDA RAILWAY STATION', y: 0.56, size: 0.22, color: '#15130f' }, { text: 'گوڈا ریلوے اسٹیشن', y: 0.83, size: 0.22, color: '#15130f' }], { back: '#f2c81d', edge: '#15130f', px: 1024 });
  sign.position.set(0, 4.28, 0.34);
  k.box(8.7, 1.6, 0.12, '#8f8a80', 0, 4.28, 0.26);
  const bulk = k.mesh(plaster());
  f.group.add(bulk, plain(roof), t.dark(lit), t.bright(sign), ...things.groups());
  const leaf = new Fields(16, 34);
  for (const s of [-1, 1]) leaf.put('glass-leaf', plan.door + (s * plan.doorW) / 2, 0, -0.06, Math.PI, '', [(-s * plan.doorW) / 2, plan.doorH / 2.2, 1]);
  const door = new THREE.Group().add(...leaf.groups());
  f.group.add(door);
  t.door(b.index, door);
  t.swap(b, f.group, 1500, 7.3);

  const [s, steps] = [new Kit(), new Kit()];
  for (const x of [-4.4, 4.4]) s.cyl(0.19, 0.19, 3.7, BRICK, x, 1.1, 3.1, 24).box(0.52, 0.5, 0.52, '#e9e2cf', x, 0.1 - 0.5, 3.1).box(0.5, 0.12, 0.5, CREAM, x, 2.86, 3.1);
  yard.posts([[-4.4, 3.1], [4.4, 3.1]], 0.2);
  yard.steps(steps, -2.4, 2.4, 0.2, '#b9ab96');
  yard.group.add(s.mesh(plaster()), steps.mesh(plaster()));
  canopy(t, yard, outside);
  garden(t, yard, outside);
  yard.group.add(...outside.groups());
  t.show(yard.group, b.cx, b.cz, 2200);
  t.clear((x, z) => { const [lx, lz] = yard.into(x, z); return lx > -26 && lx < 28 && lz > -2 && lz < 66; }, ...yard.out(0, 32), 60);
}
