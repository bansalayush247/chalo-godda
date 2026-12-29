import * as THREE from 'three';
import { FONT } from '../city';
import { Kit } from '../models';
import { Frame, letters, pierced, plain, pools, Rods, type P2, type Town } from './parts';

const [GREEN, WHITE, SAFFRON, NAVY] = ['#1d7a50', '#f1efe9', '#dd5a36', '#262c4d'];

function arch(half: number, y0: number, y1: number): P2[] {
  const pts: P2[] = [[half, y0]];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; pts.push([Math.cos(a) * half, y1 - half + Math.sin(a) * half]); }
  pts.push([-half, y0]);
  return pts;
}

/** The Kargil Chowk tower. The plain one stays hidden in the scene, because City.replace finds the scene through it. */
export function chowkTower(t: Town): void {
  const { play } = t;
  const { city } = play;
  const at = city.tower.position.clone();
  city.tower.visible = false;
  if (city.tower instanceof THREE.Mesh) (city.tower.geometry as THREE.BufferGeometry).dispose();
  const root = new THREE.Group();
  root.name = 'civic:tower';
  root.position.copy(at);
  root.rotation.y = -0.26;
  const [k, lit] = [new Kit(), new Kit()];
  k.box(3, 0.5, 3, '#a59c8d', 0, -0.12, 0).cyl(1.95, 2.05, 0.3, '#8f877a', 0, -0.05, 0, 20);
  const corners: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [x, z] of corners) {
    for (const [c, y] of [[GREEN, 0.68], [WHITE, 1.83], [SAFFRON, 2.95]] as [string, number][]) k.cyl(0.22, 0.22, c === SAFFRON ? 1.1 : 1.15, c, x * 0.95, y, z * 0.95, 14);
    k.cyl(0.22, 0.22, 2.5, GREEN, x * 0.95, 5.05, z * 0.95, 14).cyl(0.2, 0.2, 2.1, WHITE, x * 0.88, 7.85, z * 0.88, 14).cyl(0.17, 0.19, 1.4, SAFFRON, x * 0.76, 10.02, z * 0.76, 12);
  }
  k.box(2.75, 0.42, 2.75, NAVY, 0, 3.64, 0).box(2.85, 0.07, 2.85, '#3a4166', 0, 3.87, 0).box(2.2, 0.1, 2.2, '#4a4f66', 0, 3.4, 0);
  k.cyl(1.78, 1.74, 0.5, GREEN, 0, 6.52, 0, 36).cyl(1.8, 1.8, 0.05, '#2c8f61', 0, 6.79, 0, 36).cyl(1.8, 1.76, 0.42, WHITE, 0, 9.12, 0, 36).cyl(1.82, 1.82, 0.05, '#ffffff', 0, 9.35, 0, 36);
  k.cyl(1.36, 1.24, 0.6, SAFFRON, 0, 11, 0, 32).cyl(1.4, 1.4, 0.1, '#e4694a', 0, 11.33, 0, 32).cyl(1.24, 1.24, 0.02, '#b8452a', 0, 11.39, 0, 32);
  const dial = letters(0.94, 0.94, [], {
    back: '#fbfaf3', glow: true, px: 256, draw: (g, W) => {
      const m = W / 2;
      g.strokeStyle = '#20242c';
      g.lineWidth = 9;
      g.beginPath();
      g.arc(m, m, m * 0.9, 0, 7);
      g.stroke();
      g.fillStyle = '#20242c';
      for (let i = 0; i < 60; i++) { g.save(); g.translate(m, m); g.rotate((i / 60) * Math.PI * 2); g.fillRect(i % 5 ? -1 : -2.5, -m * 0.84, i % 5 ? 2 : 5, i % 5 ? 6 : 13); g.restore(); }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `700 ${W * 0.13}px ${FONT}`;
      ['१२', '१', '२', '३', '४', '५', '६', '७', '८', '९', '१०', '११'].forEach((s, i) => g.fillText(s, m + Math.sin((i / 12) * Math.PI * 2) * m * 0.66, m - Math.cos((i / 12) * Math.PI * 2) * m * 0.66 + 3));
    },
  });
  const hand = (w: number, l: number): THREE.BufferGeometry => new Kit().box(w, l, 0.015, '#15181f', 0, l / 2 - 0.05, 0).geometry();
  const [short, long] = [hand(0.05, 0.27), hand(0.032, 0.39)];
  const dark = new THREE.MeshBasicMaterial({ color: '#15181f' });
  const hands: { hour: THREE.Mesh; minute: THREE.Mesh }[] = [];
  for (let i = 0; i < 4; i++) {
    const ry = (i * Math.PI) / 2;
    const side = new Kit();
    pierced(side, [[-0.95, 3.9], [0.95, 3.9], [0.95, 6.3], [-0.95, 6.3]], [arch(0.62, 3.95, 5.95)], GREEN, 1.08, 0.2);
    pierced(side, [[-0.72, 5.7], [-0.62, 5.7], ...arch(0.62, 5.7, 5.95).slice(1, -1).reverse(), [0.62, 5.7], [0.72, 5.7], ...arch(0.72, 5.7, 6.05).slice(1, -1)], [], '#2a9463', 1.13, 0.08);
    pierced(side, [[-0.88, 6.8], [0.88, 6.8], [0.88, 8.92], [-0.88, 8.92]], [arch(0.5, 6.84, 7.36), [[-0.47, 7.73], [0.47, 7.73], [0.47, 8.67], [-0.47, 8.67]]], WHITE, 1, 0.16);
    side.box(1.1, 0.08, 0.1, '#ffffff', 0, 8.72, 1.02).box(1.1, 0.08, 0.1, '#ffffff', 0, 7.68, 1.02).box(0.08, 1, 0.1, '#ffffff', -0.51, 8.2, 1.02).box(0.08, 1, 0.1, '#ffffff', 0.51, 8.2, 1.02);
    pierced(side, [[-0.76, 9.36], [0.76, 9.36], [0.76, 10.75], [-0.76, 10.75]], [arch(0.55, 9.4, 10.6)], SAFFRON, 0.88, 0.15);
    k.stamp(side, 0, 0, 0, ry);
    const face = new THREE.Group();
    face.rotation.y = ry;
    const plate = i ? new THREE.Mesh(dial.geometry, dial.material) : dial;
    plate.position.set(0, 8.2, 0.94);
    const [hour, minute] = [new THREE.Mesh(short, dark), new THREE.Mesh(long, dark)];
    [hour.name, minute.name] = ['civic:hour', 'civic:minute'];
    hour.position.set(0, 8.2, 0.955);
    minute.position.set(0, 8.2, 0.968);
    face.add(plate, hour, minute);
    const name = letters(2.6, 0.36, [{ text: 'कारगिल चौक', y: 0.56, size: 0.66, x: 0.25 }, { text: 'KARGIL CHOWK', y: 0.56, size: 0.4, x: 0.72 }], { back: NAVY, px: 768 });
    name.position.set(0, 3.64, 1.385);
    face.add(name);
    root.add(face);
    hands.push({ hour, minute });
    const [sx, sz] = [Math.sin(ry), Math.cos(ry)];
    lit.box(0.34, 0.05, 0.05, '#fff1cf', 0, 0, 0, [0, ry, 0], [sx * 1.6, 6.2, sz * 1.6]);
  }
  k.tube([[0.9, 8.4, 0.95], [1.25, 8.35, 1.2], [1.5, 8.2, 1.3]], 0.02, '#4a4d50', 4).box(0.12, 0.1, 0.22, '#d8dadb', 1.5, 8.15, 1.34).tube([[-0.95, 7.7, 0.9], [-1.3, 7.72, 1.05]], 0.02, '#4a4d50', 4).cyl(0.1, 0.05, 0.14, '#d8dadb', -1.34, 7.7, 1.08, 10);
  root.add(plain(k), t.dark(lit));
  play.scene.add(root);
  city.roofs.add(root);
  city.tower = root;
  const lamps = pools(play.world, t, [[at.x + 2.6, at.z + 2.6, 6.5, '#ffd9a0'], [at.x - 2.8, at.z - 2.4, 6.5, '#d9ffe3']]);
  play.scene.add(lamps);
  let shown = -1;
  t.moving.push({
    x: at.x, z: at.z, far: 150, run: () => {
      const now = Math.floor(play.hour * 240);
      if (now === shown) return;
      shown = now;
      for (const { hour, minute } of hands) { hour.rotation.z = (-play.hour / 12) * Math.PI * 2; minute.rotation.z = -(play.hour % 1) * Math.PI * 2; }
    },
  });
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
