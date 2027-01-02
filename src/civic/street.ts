import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { Kit, paint } from '../models';
import { site } from '../street/sites';
import { Frame, letters, pierced, plain, pools, Rods, type P2, type Town } from './parts';

const NAVY = '#262c4d';
/** Half the width of the railing round the tower. */
const RAIL = 1.92;
const TURN = -0.26;

/** The Kargil Chowk tower as rebuilt in 2025: dark red terracotta with rosettes, an open arch on every side and a soldier's rifle and helmet within. */
export function chowkTower(t: Town): void {
  const { play } = t;
  const { city, world } = play;
  const { x, y, z } = city.tower;
  const root = new THREE.Group();
  root.name = 'civic:tower';
  root.position.set(x, y, z);
  root.rotation.y = TURN;
  const lit = new Kit();
  const COLORS = ['#ffd27a', '#ff8a5a', '#9fe08a', '#8ac6ff'];
  for (let i = 0; i < 4; i++) {
    const [s, c] = [Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2)];
    const at = (px: number, pz: number): [number, number] => [px * c + pz * s, pz * c - px * s];
    for (let k = 0; k <= 34; k++) {
      const [up, turn] = [Math.min(10, k, 34 - k), Math.max(0, Math.min(14, k - 10)) / 14];
      const [bx, bz] = at(Math.cos(turn * Math.PI) * 1.08, 1.5 - (up === 10 ? 0.06 : up * 0.006));
      lit.box(0.035, 0.05, 0.035, COLORS[k % 4], bx, up < 10 ? 0.8 + up * 0.24 : 3.2 + Math.sin(turn * Math.PI) * 1.08, bz);
    }
    for (const e of [-0.95, 0.95]) { const [bx, bz] = at(e, 1.56); lit.box(0.24, 0.14, 0.03, '#fff3d6', 0, 0, 0, [0, (i * Math.PI) / 2, 0], [bx, 5.66, bz]); }
  }
  root.add(site('chowk-tower'), t.dark(lit), chowkIsland(world, x, y, z));
  play.scene.add(root);
  city.roofs.add(root);
  const [s, c] = [Math.sin(TURN), Math.cos(TURN)];
  const corner = ([a, b]: P2): P2 => [x + (a * c + b * s) * RAIL, z + (b * c - a * s) * RAIL];
  const ends = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P2[]).map(corner);
  world.block(ends.map(([x0, z0], i) => { const [x1, z1] = ends[(i + 1) % 4]; return { x0, z0, x1, z1, r: 0.1 }; }));
  world.block([{ x0: x, z0: z, x1: x, z1: z, r: 1.6 }]);
  play.scene.add(pools(world, t, [[x + 2.9, z + 2.9, 6.5, '#ffd9a0'], [x - 3.1, z - 2.7, 6.5, '#ffcf9a']]));
}

/** Adds an interlocking-brick apron, yellow-black kerbs, corner marigold planters and Godda Police barricades around Kargil Chowk. */
function chowkIsland(world: Town['play']['world'], cx: number, cy: number, cz: number): THREE.Group {
  const g = new THREE.Group();
  const base = new Kit().cyl(2.85, 2.98, 0.12, '#afa79b', 0, 0.06, 0, 8).cyl(2.45, 2.52, 0.13, '#978e82', 0, 0.065, 0, 8);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const [sn, cs] = [Math.sin(a), Math.cos(a)];
    for (let k = -2; k <= 2; k++) {
      const col = (k + 2) % 2 === 0 ? '#e5b21a' : '#24282e';
      base.box(0.68, 0.15, 0.16, col, 0, 0, 0, [0, a, 0], [k * 0.72 * cs + 2.04 * sn, 0.12, 2.04 * cs - k * 0.72 * sn]);
    }
  }
  for (const [px, pz] of [[-1.62, -1.62], [1.62, -1.62], [1.62, 1.62], [-1.62, 1.62]]) {
    base.cyl(0.24, 0.17, 0.34, '#9a5438', px, 0.27, pz, 8).cyl(0.22, 0.22, 0.06, '#433528', px, 0.43, pz, 8)
      .cyl(0.32, 0.18, 0.26, '#3f6d37', px, 0.58, pz, 7).box(0.12, 0.1, 0.12, '#f59e0b', px + 0.08, 0.7, pz - 0.05)
      .box(0.1, 0.1, 0.1, '#f97316', px - 0.09, 0.68, pz + 0.07);
  }
  const [bc, ctx] = canvas(256, 84);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 84);
  ctx.fillStyle = '#18181b';
  for (let i = -1; i < 9; i++) ctx.fillRect(i * 32, 0, 14, 12);
  ctx.fillRect(8, 16, 240, 60);
  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'center';
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText('गोड्डा यातायात', 128, 45);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('GODDA POLICE', 128, 67);
  const boardTex = texture(bc, false);
  const plateMat = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 });
  for (const [bx, bz, ry] of [[2.22, -1.65, -0.78], [-2.22, 1.65, 2.36]] as [number, number, number][]) {
    const [sn, cs] = [Math.sin(TURN), Math.cos(TURN)];
    const drop = Math.max(0.06, world.ground(cx + bx * cs + bz * sn, cz + bz * cs - bx * sn) - cy);
    const b = new Kit();
    b.box(0.06, 0.95, 0.06, '#eab308', -0.62, drop + 0.52, 0).box(0.06, 0.95, 0.06, '#eab308', 0.62, drop + 0.52, 0)
      .box(0.08, 0.06, 0.58, '#24282e', -0.62, drop + 0.05, 0).box(0.08, 0.06, 0.58, '#24282e', 0.62, drop + 0.05, 0)
      .box(1.26, 0.07, 0.05, '#24282e', 0, drop + 0.25, 0).box(1.3, 0.44, 0.04, '#eab308', 0, drop + 0.72, 0);
    const bar = new THREE.Group();
    bar.position.set(bx, 0, bz);
    bar.rotation.y = ry;
    const frame = new THREE.Mesh(b.geometry(), paint);
    frame.castShadow = true;
    frame.receiveShadow = true;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.38), plateMat);
    front.position.set(0, drop + 0.72, 0.025);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.38), plateMat);
    back.position.set(0, drop + 0.72, -0.025);
    back.rotation.y = Math.PI;
    bar.add(frame, front, back);
    g.add(bar);
  }
  const apron = new THREE.Mesh(base.geometry(), paint);
  apron.receiveShadow = true;
  apron.castShadow = true;
  g.add(apron);
  return g;
}

/** The green direction sign over NH-333A for drivers coming into town. */
export function gantry(t: Town): void {
  const { world } = t.play;
  const n = world.nearest(-369, -161, 60, (r) => r.cls === 'trunk');
  if (!n) return;
  const s = n.dx * -n.x + n.dz * -n.z > 0 ? 1 : -1;
  const f = new Frame(world, n.x, world.road(n.x, n.z) + 0.13, n.z, Math.atan2(-n.dx * s, -n.dz * s));
  f.group.name = 'civic:gantry';
  const half = n.road.w / 2 + 1.5;
  const [w, h, y0] = [half * 2 - 0.9, 1.62, 5.7];
  const [k, r, thin] = [new Kit(), new Rods(6), new Rods(4)];
  const STEEL = '#b9bfc2';
  for (const x of [-half, half]) {
    const g = f.ground(x, 0);
    k.cyl(0.16, 0.2, y0 + h + 0.5 - g, STEEL, x, (y0 + h + 0.5 + g) / 2, -0.35, 14).box(0.9, 0.5, 0.9, '#a59d90', x, g + 0.1, -0.35).cyl(0.18, 0.18, 0.06, '#8b9194', x, y0 + h + 0.52, -0.35, 14);
    for (let i = 0; i < 4; i++) k.cyl(0.205, 0.205, 0.32, i % 2 ? '#f0c33a' : '#1c1c1d', x, g + 0.55 + i * 0.32, -0.35, 14);
  }
  for (const y of [y0 - 0.02, y0 + h + 0.02]) for (const z of [-0.12, -0.6]) r.add([-half, y, z], [half, y, z], 0.055);
  const bays = 10;
  for (let i = 0; i < bays; i++) {
    const [a, b] = [-half + (2 * half * i) / bays, -half + (2 * half * (i + 1)) / bays];
    for (const z of [-0.12, -0.6]) thin.add([a, i % 2 ? y0 : y0 + h, z], [b, i % 2 ? y0 + h : y0, z], 0.03);
    for (const y of [y0, y0 + h]) thin.add([a, y, i % 2 ? -0.12 : -0.6], [b, y, i % 2 ? -0.6 : -0.12], 0.025);
  }
  r.into(k, STEEL);
  thin.into(k, '#a3aaae');
  k.box(w, h, 0.05, '#8f979b', 0, y0 + h / 2, -0.03);
  const towns: [string, string, number, -1 | 1][] = [['लालमटिया', 'Lalmatia', 37, -1], ['पीरपैंती', 'Pirpainti', 62, -1], ['देवघर', 'Deoghar', 80, 1], ['दुमका', 'Dumka', 70, 1], ['हंसडीहा', 'Hansdiha', 32, 1]];
  const sign = letters(w, h, [], {
    back: '#12745a', px: 2048, draw: (g, W, H) => {
      const cell = W / towns.length;
      g.fillStyle = g.strokeStyle = '#ffffff';
      g.lineWidth = H * 0.035;
      g.strokeRect(H * 0.02, H * 0.02, W - H * 0.04, H - H * 0.04);
      g.textBaseline = 'middle';
      towns.forEach(([hi, en, km, way], i) => {
        const x = i * cell;
        if (i) g.fillRect(x - H * 0.018, 0, H * 0.036, H);
        g.textAlign = 'left';
        g.font = `600 ${H * 0.31}px ${FONT}`;
        g.fillText(hi, x + cell * 0.06, H * 0.32, cell * 0.6);
        g.font = `700 ${H * 0.29}px "Helvetica Neue",Arial,sans-serif`;
        g.fillText(en, x + cell * 0.06, H * 0.74, cell * 0.62);
        g.textAlign = 'right';
        g.fillText(String(km), x + cell * 0.94, H * 0.74);
        const [cx, cy, u] = [x + cell * 0.83, H * 0.3, H * 0.13];
        g.beginPath();
        for (const [px, py] of [[1.35, 0], [0.25, -1.05], [-0.05, -0.75], [0.42, -0.24], [-1.3, -0.24], [-1.3, 0.24], [0.42, 0.24], [-0.05, 0.75], [0.25, 1.05]]) g.lineTo(cx + px * u * way, cy + py * u);
        g.closePath();
        g.fill();
      });
    },
  });
  t.bright(sign);
  sign.position.set(0, y0 + h / 2, 0.01);
  f.group.add(plain(k), sign);
  f.posts([[-half, -0.35], [half, -0.35]], 0.42);
  t.show(f.group, n.x, n.z, 900);
  t.clear((x, z) => { const [lx, lz] = f.into(x, z); return Math.abs(lx) < half + 3.5 && lz > -4 && lz < 34; }, n.x, n.z, 40);
}
