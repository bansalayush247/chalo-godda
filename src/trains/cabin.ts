import * as THREE from 'three';
import { glow, Human, Kit, paint } from '../models';
import type { Play } from '../play';
import { rng } from '../world';
import type { Unit } from './fleet';
import { FLOOR } from './stock';

const BAY = 1.76;
const BAYS = 10;
const HALF = 1.5;
const TALL = 2.36;
/** Middle of bay i along the coach; bay 0 is the most northern one. */
const bay = (i: number): number => (i - (BAYS - 1) / 2) * BAY;
let shell: { body: THREE.BufferGeometry; lit: THREE.BufferGeometry } | null = null;

/** The inside of an unreserved coach: facing benches, barred windows one can look out of, racks full of luggage. */
function model(): { body: THREE.BufferGeometry; lit: THREE.BufferGeometry } {
  const [k, lit] = [new Kit(), new Kit()];
  const r = rng(73491);
  const L = BAYS * BAY;
  const y = FLOOR;
  k.box(HALF * 2 + 0.2, 0.08, L + 0.4, '#5d5f5e', 0, y - 0.04, 0).box(0.62, 0.012, L, '#6f726f', 0, y + 0.005, 0).box(HALF * 2, 0.06, L + 0.4, '#e9e4d2', 0, y + TALL, 0);
  for (const s of [-1, 1]) {
    k.box(0.5, 0.06, L, '#e2dcc6', 0, 0, 0, [0, 0, s * -0.7], [s * (HALF - 0.14), y + TALL - 0.14, 0]);
    for (let i = 0; i < BAYS; i++) {
      const z = bay(i);
      const [w, lo, hi] = [1.06, 0.78, 1.62];
      k.box(0.08, lo, BAY, '#86aeb0', s * HALF, y + lo / 2, z).box(0.08, TALL - hi, BAY, '#efe8d2', s * HALF, y + (TALL + hi) / 2, z);
      for (const e of [-1, 1]) k.box(0.08, hi - lo, (BAY - w) / 2, '#efe8d2', s * HALF, y + (hi + lo) / 2, z + e * (w / 2 + (BAY - w) / 4));
      k.box(0.12, 0.05, w + 0.1, '#8f959a', s * (HALF - 0.01), y + lo, z).box(0.12, 0.05, w + 0.1, '#8f959a', s * (HALF - 0.01), y + hi, z);
      for (const e of [-1, 1]) k.box(0.12, hi - lo, 0.05, '#8f959a', s * (HALF - 0.01), y + (hi + lo) / 2, z + e * (w / 2));
      for (const q of [0.16, 0.32]) k.cyl(0.009, 0.009, w, '#6d7276', 0, 0, 0, 6, [Math.PI / 2, 0, 0], [s * (HALF + 0.02), y + lo + q, z]);
      const shut = r() < 0.3 && Math.abs(i - 5) > 1 ? 0.5 : 0.14;
      k.box(0.03, shut, w, '#9aa7a4', s * (HALF - 0.03), y + hi - shut / 2, z);
      for (const e of [-1, 1]) {
        const at = z + e * 0.62;
        k.box(1.02, 0.1, 0.46, '#2d5f8a', s * 0.95, y + 0.42, at).box(1.02, 0.62, 0.07, '#2d5f8a', s * 0.95, y + 0.82, at + e * 0.235).box(1.04, 0.04, 0.5, '#23435f', s * 0.95, y + 0.36, at);
        k.box(0.05, 1.15, 0.05, '#a7aaa8', s * 0.44, y + 0.57, at + e * 0.24).box(0.06, 0.36, 0.4, '#54595c', s * 0.5, y + 0.18, at);
        k.cyl(0.02, 0.02, 0.2, '#c9b23a', s * 0.44, y + 1.24, at + e * 0.24, 6);
      }
      for (let q = 0; q < 5; q++) k.box(0.03, 0.02, BAY, '#8f959a', s * (0.96 + q * 0.12), y + 1.78, z);
      k.box(0.05, 0.06, BAY, '#6d7276', s * 0.93, y + 1.78, z).box(0.6, 0.04, 0.04, '#6d7276', s * 1.2, y + 1.75, z + BAY / 2 - 0.03);
      let from = z - BAY / 2 + 0.1;
      while (from < z + BAY / 2 - 0.45 && r() < 0.86) {
        const [d, h] = [0.32 + r() * 0.3, 0.2 + r() * 0.2];
        const c = ['#7a3a2a', '#2f4a6b', '#c9b48a', '#4a5a3a', '#8f2f3a', '#6b6b70', '#b07a3a', '#d8d2c0'][Math.floor(r() * 8)];
        if (r() < 0.3) k.ball(1, c, s * 1.18, y + 1.8 + h * 0.8, from + d / 2, [0.2, h * 0.8, d / 2]);
        else k.box(0.42, h, d, c, s * 1.18, y + 1.8 + h / 2, from + d / 2).box(0.44, 0.03, 0.05, '#2b2724', s * 1.18, y + 1.8 + h * 0.6, from + d / 2);
        from += d + 0.08;
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 3.4;
    k.cyl(0.02, 0.02, 0.12, '#54595c', 0, y + TALL - 0.08, z, 6).ring(0.17, 0.012, '#54595c', 0, y + TALL - 0.18, z, [Math.PI / 2, 0, 0]).ring(0.09, 0.008, '#54595c', 0, y + TALL - 0.24, z, [Math.PI / 2, 0, 0]);
    for (let q = 0; q < 3; q++) k.box(0.05, 0.012, 0.14, '#8a9aa0', 0, 0, 0.08, [0.2, (q * Math.PI * 2) / 3, 0], [0, y + TALL - 0.18, z]);
    lit.cyl(0.018, 0.018, 0.9, '#fdfcf2', 0, 0, 0, 6, [Math.PI / 2, 0, 0], [0.34, y + TALL - 0.06, z + 1.6]);
    k.box(0.1, 0.03, 0.98, '#d9d5c8', 0.34, y + TALL - 0.035, z + 1.6);
  }
  for (const e of [-1, 1]) {
    const z = (e * L) / 2 + e * 0.05;
    for (const s of [-1, 1]) k.box(HALF - 0.42, TALL, 0.06, '#e3dcc4', s * (0.42 + (HALF - 0.42) / 2), y + TALL / 2, z).box(0.06, 2, 0.1, '#8f959a', s * 0.42, y + 1, z);
    k.box(0.84, 0.4, 0.06, '#e3dcc4', 0, y + TALL - 0.2, z).box(0.78, 1.95, 0.04, '#7f9a9c', 0.1, y + 0.98, z + e * 0.03).box(0.05, 0.3, 0.05, '#c9ccd0', -0.2, y + 1, z);
    k.box(0.5, 0.34, 0.02, '#f2ead0', 0.95, y + 1.5, z - e * 0.04).box(0.4, 0.05, 0.03, '#b3261e', 0.95, y + 1.6, z - e * 0.04).box(0.4, 0.03, 0.03, '#2b2724', 0.95, y + 1.5, z - e * 0.04).box(0.34, 0.03, 0.03, '#2b2724', 0.95, y + 1.43, z - e * 0.04);
    k.cyl(0.08, 0.08, 0.42, '#b3261e', -0.95, y + 0.9, z - e * 0.12, 10);
  }
  k.box(0.02, 0.16, 0.3, '#b3261e', HALF - 0.05, y + 1.72, bay(3)).cyl(0.012, 0.012, 0.34, '#c9281f', 0, 0, 0, 6, [Math.PI / 2, 0, 0], [HALF - 0.1, y + 1.7, bay(3)]);
  return { body: k.geometry(), lit: lit.geometry() };
}

export interface Chair { x: number; z: number; /** 0 looks north, Math.PI south. */ turn: number }

/** The coach the player rides in, with other passengers. It takes the place of the vehicle's outside. */
export class Cabin {
  readonly group = new THREE.Group();
  readonly people: Human[] = [];
  readonly chair: Chair;
  readonly inspector: Human;
  /** side: 1 sits at the eastern window. ahead: 1 when the train runs north. */
  constructor(play: Play, readonly unit: Unit, side: 1 | -1, ahead: 1 | -1, seed: number) {
    shell ??= model();
    const body = new THREE.Mesh(shell.body, paint);
    body.receiveShadow = true;
    this.group.add(body, new THREE.Mesh(shell.lit, glow));
    this.chair = { x: side * 1.17, z: bay(5) + ahead * 0.6, turn: ahead > 0 ? 0 : Math.PI };
    const r = rng(seed * 31 + 7);
    const spots: Chair[] = [];
    for (let i = 3; i <= 8; i++) for (const s of [-1, 1]) for (const e of [-1, 1]) for (const x of [0.68, 1.17]) spots.push({ x: s * x, z: bay(i) + e * 0.6, turn: e > 0 ? 0 : Math.PI });
    const free = spots.filter((q) => Math.hypot(q.x - this.chair.x, q.z - this.chair.z) > 0.2 && !(Math.sign(q.x) === side && Math.abs(q.z - this.chair.z) < 0.1));
    const facing = free.filter((q) => Math.sign(q.x) === side && Math.abs(q.z - this.chair.z) < 1.4);
    const rest = free.filter((q) => !facing.includes(q)).sort(() => r() - 0.5).slice(0, 9);
    for (const [i, q] of [...facing.slice(0, 2), ...rest].entries()) {
      const h = new Human(seed * 17 + i * 53, {}, true);
      h.object.position.set(q.x, FLOOR, q.z);
      h.object.rotation.y = q.turn;
      h.pose('sit', 0.45);
      if (i % 4 === 1) h.act('talk', Infinity);
      if (i % 5 === 3) h.act('sleep', Infinity);
      h.glance = Math.sign(q.x) * (q.turn ? -1 : 1) * (0.3 + r() * 0.6);
      this.group.add(h.object);
      this.people.push(h);
    }
    this.inspector = new Human(4417, { woman: false, wear: 'uniform', top: '#f2f0ea', low: '#23262d', over: 'jacket', accent: '#1b1d24', neck: 'tie', head: 'bare', face: 'glasses', hair: '#4a453f' }, true);
    this.inspector.object.position.set(0, FLOOR, bay(9));
    this.inspector.object.visible = false;
    this.group.add(this.inspector.object);
    play.scene.add(this.group);
    unit.hidden = true;
    this.update(0);
  }
  update(dt: number): void {
    const { unit: u, group } = this;
    group.position.set(u.x, u.y, u.z);
    group.rotation.set(u.tilt, -u.h, 0, 'YXZ');
    for (const h of this.people) h.update(dt);
    if (this.inspector.object.visible) this.inspector.update(dt);
  }
  free(): void {
    this.unit.hidden = false;
    this.people.forEach((h) => h.free());
    this.inspector.free();
    this.group.removeFromParent();
  }
}
