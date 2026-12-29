import * as THREE from 'three';
import { Buffer } from './city';
import { Kit, paint } from './models';
import type { Feature, Play } from './play';
import { crossing, type Road } from './world';

interface Pole { x: number; y: number; z: number; ry: number }
interface Cell { poles: Pole[]; pools: Buffer; wires: number[] }

const SIZE = 500;
const MAIN = ['trunk', 'secondary', 'tertiary'];
const SMALL = ['residential', 'unclassified', 'living_street'];

/** The pole and, apart from it, the lamp head. The road lies towards -z and the wires run along x. */
function model(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const pole = new Kit().cyl(0.085, 0.15, 8.2, '#a7a297', 0, 4.1, 0, 7).box(0.09, 0.09, 1.5, '#75624a', 0, 7.7, 0).cyl(0.028, 0.028, 1.6, '#8c9296', 0, 0, 0, 5, [Math.PI / 2 + 0.2, 0, 0], [0, 6.85, -0.78]);
  for (const z of [-0.65, 0, 0.65]) pole.cyl(0.035, 0.05, 0.14, '#8a4b36', 0, 7.81, z, 6);
  return [pole.mesh().geometry, new Kit().box(0.2, 0.07, 0.52, '#ffffff', 0, 6.98, -1.72).mesh().geometry];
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
  for (const r of roads) {
    const main = MAIN.includes(r.cls);
    if (r.bridge || (!main && !SMALL.includes(r.cls))) continue;
    const [gap, side] = [main ? 34 : 46, r.id % 2 ? 1 : -1];
    let last: Pole | null = null;
    for (let s = gap / 2; s < r.len; s += gap) {
      for (const slip of [0, 4, -4, 8, -8]) {
        const q = along(r, s + slip);
        if (!q || Math.hypot(q.x, q.z) > (main ? 2900 : 800)) continue;
        const off = (r.w / 2 + 1.1) * side;
        const [x, z] = [q.x - q.dz * off, q.z + q.dx * off];
        if (!free(x, z, r)) continue;
        const [tx, tz] = [q.dz * side, -q.dx * side];
        const pole: Pole = { x, y: world.ground(x, z), z, ry: -Math.atan2(tx, -tz) };
        const k = `${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`;
        const cell = cells.get(k) ?? { poles: [], pools: new Buffer(), wires: [] };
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
        if (last && Math.hypot(last.x - x, last.z - z) < 62)
          for (const w of [-0.65, 0, 0.65]) {
            const end = (p: Pole): [number, number, number] => [p.x + Math.sin(p.ry) * w, p.y + 7.88, p.z + Math.cos(p.ry) * w];
            const [a, e] = [end(last), end(pole)];
            const at = (t: number): number[] => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - 2.4 * t * (1 - t), a[2] + (e[2] - a[2]) * t];
            for (let i = 0; i < 5; i++) cell.wires.push(...at(i / 5), ...at((i + 1) / 5));
          }
        last = pole;
        world.block([{ x0: x, z0: z, x1: x, z1: z, r: 0.13 }]);
        break;
      }
    }
  }
  const [shape, head] = model();
  const lamps = new THREE.MeshBasicMaterial();
  const pools = new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  const wire = new THREE.LineBasicMaterial({ color: '#2b2a28' });
  const lights: THREE.Mesh[] = [];
  cells.forEach((cell, k) => {
    const o = new THREE.Group();
    const [body, tips] = [new THREE.InstancedMesh(shape, paint, cell.poles.length), new THREE.InstancedMesh(head, lamps, cell.poles.length)];
    cell.poles.forEach((p, i) => { const m = new THREE.Matrix4().makeRotationY(p.ry).setPosition(p.x, p.y, p.z); body.setMatrixAt(i, m); tips.setMatrixAt(i, m); });
    body.castShadow = true;
    const light = cell.pools.mesh(pools, false);
    light.renderOrder = 2;
    lights.push(light);
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(cell.wires, 3)), wire);
    o.add(body, tips, light, lines);
    scene.add(o);
    const [i, j] = k.split(',').map(Number);
    city.streamed.push({ x: (i + 0.5) * SIZE, z: (j + 0.5) * SIZE, far: 1100, o });
  });
  const [off, on] = [new THREE.Color('#9da3a6'), new THREE.Color('#fff1d6')];
  return {
    slow: () => {
      const night = Math.min(1, Math.max(0, (0.5 - play.light) / 0.35));
      lamps.color.lerpColors(off, on, night);
      pools.opacity = night;
      for (const l of lights) l.visible = night > 0;
    },
  };
}
