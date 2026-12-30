import * as THREE from 'three';
import { Buffer } from './city';
import { Kit } from './models';
import type { Feature, Play } from './play';
import { cables, Lines, type Part } from './street/lines';
import { crossing, rng, type Building, type Road } from './world';

interface Pole { x: number; y: number; z: number; ry: number; reach: number }
interface Cell { poles: Pole[]; pools: Buffer; wires: Lines }

const SIZE = 500;
const MAIN = ['trunk', 'secondary', 'tertiary'];
const SMALL = ['residential', 'unclassified', 'living_street'];

const SHAFTS: Part[] = ['pcc', 'pcc', 'pcc', 'square', 'square', 'rail', 'tube'];
/** The arms, and how far beside the pole each carries its wires. */
const ARMS: [Part, number][] = [['arm-angle', -0.1], ['arm-vee', -0.075], ['arm-timber', -0.11]];

/** A point beside a pole; the road lies towards -z and the wires run along x. */
const beside = (p: Pole, x: number, y: number, z: number): [number, number, number] => [p.x + Math.cos(p.ry) * x + Math.sin(p.ry) * z, p.y + y, p.z - Math.sin(p.ry) * x + Math.cos(p.ry) * z];

/** Where a cable meets the wall of a house: the nearest point of its outline. */
function wall(b: Building, x: number, z: number): [number, number, number] {
  let best: [number, number, number] = [0, 0, Infinity];
  for (let i = 0; i < b.pts.length; i += 2) {
    const [ax, az, bx, bz] = [b.pts[i], b.pts[i + 1], b.pts[(i + 2) % b.pts.length], b.pts[(i + 3) % b.pts.length]];
    const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
    const t = Math.min(0.92, Math.max(0.08, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l));
    const [px, pz] = [ax + (bx - ax) * t, az + (bz - az) * t];
    const d = Math.hypot(px - x, pz - z);
    if (d < best[2]) best = [px, pz, d];
  }
  return best;
}

function along(r: Road, s: number): { x: number; z: number; dx: number; dz: number } | null {
  for (let i = 0; i + 3 < r.pts.length; i += 2) {
    const [dx, dz] = [r.pts[i + 2] - r.pts[i], r.pts[i + 3] - r.pts[i + 1]];
    const l = Math.hypot(dx, dz) || 1e-6;
    if (s <= l) return s < 0 ? null : { x: r.pts[i] + (dx / l) * s, z: r.pts[i + 1] + (dz / l) * s, dx: dx / l, dz: dz / l };
    s -= l;
  }
  return null;
}

/** Electric poles with street lamps. No map records them, so the spacing is only typical. Installed last, to keep clear of doors, stalls and gates. */
export function poles(play: Play): Feature {
  const { world, scene, city } = play;
  const { rails, crossings, roads } = world.raw;
  const free = (x: number, z: number, own: Road): boolean => {
    const y = world.ground(x, z);
    if (world.push(x, z, 0.4, y).hit || play.claims.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.4) || world.level(x, z, 1e9) - y > 0.2 || world.depth(x, z, y) > 0) return false;
    if (world.nearest(x, z, 14, (r) => r !== own && r.cls !== 'steps' && Math.hypot(r.pts[0] - x, r.pts[1] - z) < r.len + 14 && within(r, x, z))) return false;
    if (crossings.some((c) => Math.hypot(c.x - x, c.z - z) < 48) || rails.some((r) => r.pts.some((v, i) => i % 2 === 0 && Math.abs(v - x) < 12 && Math.abs(r.pts[i + 1] - z) < 12))) return false;
    for (const u of play.uses) if (Math.hypot(u.x - x, u.z - z) < 2) return false;
    return !world.around(x, z, 6).some((b) => { const [i, j] = [b.front * 2, (b.front * 2 + 2) % b.pts.length]; return Math.hypot((b.pts[i] + b.pts[j]) / 2 - x, (b.pts[i + 1] + b.pts[j + 1]) / 2 - z) < 2.6; });
  };
  const within = (r: Road, x: number, z: number): boolean => { const n = world.nearest(x, z, r.w / 2 + 0.7, (q) => q === r); return n !== null; };
  const cells = new Map<string, Cell>();
  const warm = new THREE.Color('#ffd9a0');
  const { grid, set } = cables();
  /** Lines to the houses around a pole, a little too many of them, as in any old street. */
  const serve = (p: Pole, lines: Lines, r: () => number): void => {
    const homes = world.around(p.x, p.z, 13).filter((b) => !b.gone && !b.hollow && !city.custom.has(b.index)).map((b) => ({ b, w: wall(b, p.x, p.z) })).filter(({ w }) => w[2] > 0.6 && w[2] < 13).sort((a, b) => a.w[2] - b.w[2]);
    for (const { b, w: [x, z, far] } of homes.slice(0, 3)) {
      const high = Math.min(b.h - 0.35, 4.6 + r() * 1.6);
      if (high < (far > 5 ? 4.6 : 2.9) || [0.25, 0.5, 0.75].some((t) => world.buildingAt(p.x + (x - p.x) * t, p.z + (z - p.z) * t))) continue;
      const from = beside(p, 0.17, 6.3 + Math.floor(r() * 3) * 0.3, 0);
      const end: [number, number, number] = [x, b.y + high, z];
      for (let i = 0; i < 1 + Math.floor(r() * 2.4); i++) lines.add(from, [end[0], end[1] - i * 0.07, end[2]], 0.25 + r() * 0.5 + far * 0.02, 0.007);
      lines.add(end, [x, end[1] - 0.9, z], 0, 0.008);
    }
  };
  for (const r of roads) {
    const main = MAIN.includes(r.cls);
    if (r.bridge || r.w > 16 || (!main && !SMALL.includes(r.cls))) continue;
    const [gap, side] = [main ? 34 : 46, r.id % 2 ? 1 : -1];
    const r1 = rng(r.id * 31 + 7);
    const [shaft, own] = [SHAFTS[Math.floor(r1() * SHAFTS.length)], ARMS[Math.floor(r1() * ARMS.length)]];
    let count = 0;
    let last: Pole | null = null;
    /** Holds the end of a line against the pull of its wires, where there is room for the anchor. */
    const guy = (p: Pole, way: number): void => {
      const [x, , z] = beside(p, way * 2.6, 0, 0);
      if (!free(x, z, r) || Math.abs(world.ground(x, z) - p.y) > 0.25) return;
      set.push({ part: 'stay', x: p.x, y: p.y, z: p.z, ry: p.ry + (way > 0 ? Math.PI : 0) });
      world.block([{ x0: x, z0: z, x1: x, z1: z, r: 0.12 }]);
    };
    for (let s = gap / 2; s < r.len; s += gap) {
      for (const slip of [0, 4, -4, 8, -8]) {
        const q = along(r, s + slip);
        if (!q || Math.hypot(q.x, q.z) > (main ? 2900 : 800)) continue;
        const off = (r.w / 2 + 1.1) * side;
        const [x, z] = [q.x - q.dz * off, q.z + q.dx * off];
        if (!free(x, z, r)) continue;
        const [tx, tz] = [q.dz * side, -q.dx * side];
        const pole: Pole = { x, y: world.ground(x, z), z, ry: -Math.atan2(tx, -tz), reach: 0 };
        const odd = r1() < 0.14;
        const [body, [arm, reach]] = [odd ? SHAFTS[Math.floor(r1() * SHAFTS.length)] : shaft, r1() < 0.12 ? ARMS[Math.floor(r1() * ARMS.length)] : own];
        pole.reach = reach;
        const add = (part: Part, at = pole): void => { set.push({ part, x: at.x, y: at.y, z: at.z, ry: at.ry }); };
        add(body);
        add(arm);
        add('lamp');
        const k = `${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`;
        const cell = cells.get(k) ?? { poles: [], pools: new Buffer(), wires: new Lines() };
        cells.set(k, cell);
        cell.poles.push(pole);
        const b = cell.pools;
        const lit = (px: number, pz: number, power: number): number => b.vert(px, world.road(px, pz) + 0.28, pz, 0, 1, 0, 0, 0, warm.clone().multiplyScalar(power));
        const [cx, cz] = [x + tx * 1.8, z + tz * 1.8];
        const mid = lit(cx, cz, 0.5);
        const near = world.around(cx, cz, 9);
        for (let i = 0; i < 24; i++) {
          const [c, n] = [Math.cos((i / 24) * Math.PI * 2), Math.sin((i / 24) * Math.PI * 2)];
          const stop = Math.min(...near.map((h) => crossing(h.pts, cx, cz, c, n)));
          for (const far of [Math.min(3.6, stop), Math.min(9, stop)]) lit(cx + c * far, cz + n * far, far < 3.6 ? 0.5 - far * 0.0722 : (9 - far) * 0.0444);
        }
        for (let i = 0; i < 24; i++) { const [p, o] = [mid + 1 + i * 2, mid + 1 + ((i + 1) % 24) * 2]; b.i.push(mid, o, p, p, o, o + 1, p, o + 1, p + 1); }
        const next = beside(pole, -2.4, 0, 0);
        if (main && count % 7 === 3 && free(next[0], next[2], r) && Math.abs(world.ground(next[0], next[2]) - pole.y) < 0.2) {
          add('transformer');
          add(body, { ...pole, x: next[0], z: next[2] });
          world.block([{ x0: next[0], z0: next[2], x1: next[0], z1: next[2], r: 0.13 }]);
        } else if (count % 5 === 1) add('box');
        else if (r1() < 0.45) add(r1() < 0.35 ? 'coil-big' : 'coil');
        if (last && Math.hypot(last.x - x, last.z - z) < 62) {
          for (const w of [-0.65, 0, 0.65]) cell.wires.add(beside(last, last.reach, 7.88, w), beside(pole, reach, 7.88, w), 0.6, 0.0075);
          for (const h of main ? [6.3, 6.6, 6.9] : [6.6]) cell.wires.add(beside(last, 0.17, h, 0), beside(pole, 0.17, h, 0), 0.75 + r1() * 0.35, h === 6.6 ? 0.016 : 0.008);
        } else {
          if (last) guy(last, side);
          guy(pole, -side);
        }
        serve(pole, cell.wires, r1);
        count++;
        last = pole;
        world.block([{ x0: x, z0: z, x1: x, z1: z, r: 0.13 }]);
        break;
      }
    }
    if (last) guy(last, side);
  }
  const head = new Kit().box(0.17, 0.02, 0.42, '#ffffff', 0, 6.982, -1.74).mesh().geometry;
  scene.add(grid.place());
  const lamps = new THREE.MeshBasicMaterial();
  const pools = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  const lights: THREE.Mesh[] = [];
  cells.forEach((cell, k) => {
    const o = new THREE.Group();
    const tips = new THREE.InstancedMesh(head, lamps, cell.poles.length);
    cell.poles.forEach((p, i) => { const m = new THREE.Matrix4().makeRotationY(p.ry).setPosition(p.x, p.y, p.z); tips.setMatrixAt(i, m); });
    const light = cell.pools.mesh(pools, false);
    light.renderOrder = 2;
    lights.push(light);
    o.add(tips, light, cell.wires.mesh());
    scene.add(o);
    const [i, j] = k.split(',').map(Number);
    city.streamed.push({ x: (i + 0.5) * SIZE, z: (j + 0.5) * SIZE, far: 1100, o });
  });
  const [off, on] = [new THREE.Color('#9da3a6'), new THREE.Color('#fff1d6')];
  return {
    slow: () => {
      grid.look(play.me.x, play.me.z);
      const night = Math.min(1, Math.max(0, (0.5 - play.light) / 0.35));
      lamps.color.lerpColors(off, on, night);
      pools.opacity = night;
      for (const l of lights) l.visible = night > 0;
    },
  };
}
