import * as THREE from 'three';
import { glow, Human, Kit, paint } from '../models';
import type { Play } from '../play';
import { rng } from '../world';
import { Scene } from '../street/props';
import type { Unit } from './fleet';
import { glow as dim, inner, lit as lamps, Yardwork } from './parts';
import { FLOOR } from './stock';

const BAY = 1.76;
const BAYS = 10;
const HALF = 1.5;
const TALL = 2.36;
/** Middle of bay i along the coach; bay 0 is the most northern one. */
const bay = (i: number): number => (i - (BAYS - 1) / 2) * BAY;
interface Inside { body: THREE.BufferGeometry; bags: THREE.Group; lit: THREE.BufferGeometry; rest: THREE.BufferGeometry }
let shell: Inside | null = null;

/** The inside of an unreserved coach: facing benches, barred windows one can look out of, racks full of luggage. */
function model(): Inside {
  const [work, k, lit] = [new Yardwork(['#ffffff', '#ffffff', '#ffffff']), new Kit(), new Kit()];
  const [soft, hard, tin] = [new Scene(), new Scene(), new Scene()];
  const r = rng(73491);
  const L = BAYS * BAY;
  const y = FLOOR;
  for (const s of [-1, 1])
    for (let i = 0; i < BAYS; i++) {
      const z = bay(i);
      work.put('in-bay', 0, 0, z, (s * Math.PI) / 2);
      let from = z - BAY / 2 + 0.08;
      while (from < z + BAY / 2 - 0.5 && r() < 0.86) {
        const [kind, tint] = [r(), ['#ffffff', '#c9b48a', '#a8b8c8', '#d8a08a'][Math.floor(r() * 4)]];
        const [name, long, into] = kind < 0.24 ? ['duffel', 0.6, soft] as const : kind < 0.42 ? ['rucksack', 0.46, soft] as const : kind < 0.62 ? ['bundle', 0.74, soft] as const : kind < 0.8 ? ['bedroll', 0.66, soft] as const : kind < 0.92 ? ['suitcase', 0.62, hard] as const : ['trunk', 0.78, tin] as const;
        if (from + long > z + BAY / 2) break;
        const flat = name === 'rucksack' || name === 'suitcase';
        into.put(name, s * (flat ? 1.42 : 1.19), y + 1.8 + (flat ? 0.12 : 0), from + long / 2, (s * Math.PI) / 2 + (r() - 0.5) * 0.12, tint, name === 'trunk' ? 0.8 : 0.94, flat ? -Math.PI / 2 : 0);
        from += long + 0.05;
      }
    }
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 3.4;
    work.put('in-fan', 0, y + TALL - 0.06, z, i * 0.7);
    lit.cyl(0.018, 0.018, 0.9, '#fdfcf2', 0, 0, 0, 8, [Math.PI / 2, 0, 0], [0.34, y + TALL - 0.03, z + 1.6]);
    k.box(0.1, 0.03, 0.98, '#d9d5c8', 0.34, y + TALL, z + 1.6);
  }
  for (const e of [-1, 1]) {
    const z = (e * L) / 2 + e * 0.02;
    work.put('in-end', 0, 0, z, e > 0 ? 0 : Math.PI);
    k.box(0.5, 0.34, 0.012, '#f2ead0', 0.95, y + 1.5, z - e * 0.03).box(0.4, 0.05, 0.014, '#b3261e', 0.95, y + 1.6, z - e * 0.031);
    for (const q of [1.52, 1.47, 1.42]) k.box(0.36, 0.014, 0.014, '#2b2724', 0.95, y + q, z - e * 0.031);
    tin.put('extinguisher', -0.95, y + 0.62, z - e * 0.13, e > 0 ? 0 : Math.PI);
  }
  /** The red chain that stops the train. */
  k.box(0.02, 0.16, 0.3, '#b3261e', HALF - 0.05, y + 1.72, bay(3)).cyl(0.012, 0.012, 0.34, '#c9281f', 0, 0, 0, 8, [Math.PI / 2, 0, 0], [HALF - 0.1, y + 1.7, bay(3)]);
  const bags = new THREE.Group();
  for (const q of [soft, hard, tin]) if (q.size) bags.add(q.build(60));
  return { body: work.join(''), bags, lit: lit.geometry(), rest: k.geometry() };
}

export interface Chair { x: number; z: number; /** 0 looks north, Math.PI south. */ turn: number }

/** The coach the player rides in, with other passengers. It takes the place of the vehicle's outside. */
export class Cabin {
  readonly group = new THREE.Group();
  readonly people: Human[] = [];
  readonly chair: Chair;
  readonly inspector: Human;
  /** side: 1 sits at the eastern window. ahead: 1 when the train runs north. */
  constructor(private play: Play, readonly unit: Unit, side: 1 | -1, ahead: 1 | -1, seed: number) {
    shell ??= model();
    const [body, extra] = [new THREE.Mesh(shell.body, inner()), new THREE.Mesh(shell.rest, paint)];
    body.castShadow = body.receiveShadow = extra.receiveShadow = true;
    this.group.add(body, extra, shell.bags, new THREE.Mesh(shell.lit, glow));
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
      h.pose('sit', 0.46);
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
    dim.value = lamps.value * 0.16;
    if (this.play.light < 0.62) [-2.4, 2.2].forEach((d, i) => {
      const l = this.play.rooms.lights[i];
      group.updateMatrixWorld();
      group.localToWorld(l.position.set(0, FLOOR + 1.95, this.chair.z + d));
      l.intensity = (0.62 - this.play.light) * 14;
    });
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
