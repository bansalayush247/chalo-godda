import * as THREE from 'three';
import { Human, Kit, type Look } from '../models';
import type { Play } from '../play';
import { rng } from '../world';
import type { Dispatcher, Train } from './dispatch';
import type { Rake, Unit } from './fleet';
import type { Platforms } from './station';
import { FLOOR } from './stock';

type Spot = [number, number];
interface Person { h: Human; y: number; way: Spot[]; pace: number; seat: number; plat: 0 | 1; role: 'wait' | 'leave' | 'board' | 'porter' | 'guard'; train: Train | null; left: number; /** Still in the coach door. */ door: boolean }
const MOST = 24;
const NEAR = 150;
const GUARD: Partial<Look> = { woman: false, wear: 'uniform', top: '#f1efe8', low: '#f1efe8', over: 'none', head: 'police', neck: 'none', face: 'moustache' };
const PORTER: Partial<Look> = { woman: false, wear: 'shirt', top: '#b3202a', low: '#4a4238', over: 'none', head: 'gamcha', neck: 'gamcha' };

/** Passengers, porters and guards on the platforms while the player is close. */
export class Crowd {
  readonly folk: Person[] = [];
  private taken = new Set<number>();
  private r = rng(20260408);
  private next = 60;
  private pause = 0;
  private view = new THREE.Frustum();
  private m = new THREE.Matrix4();
  private bags: THREE.BufferGeometry[];

  constructor(private play: Play, private d: Dispatcher, private rakes: Map<Train, Rake>, private st: Platforms) {
    this.bags = [
      new Kit().box(0.42, 0.34, 0.2, '#7a3a2a', 0, -0.24, 0).box(0.18, 0.05, 0.03, '#26262a', 0, -0.04, 0).geometry(),
      new Kit().ball(1, '#c9b48a', 0, -0.26, 0, [0.2, 0.25, 0.17]).cyl(0.03, 0.06, 0.1, '#c9b48a', 0, 0, 0, 6).geometry(),
      new Kit().box(0.36, 0.4, 0.16, '#2f4a6b', 0, -0.28, 0).box(0.2, 0.04, 0.03, '#1b1b1c', 0, -0.05, 0).geometry(),
      new Kit().box(0.3, 0.32, 0.14, '#d9553a', 0, -0.26, 0).box(0.24, 0.02, 0.02, '#e8dcc4', 0, -0.07, 0.05).geometry(),
    ];
  }
  private add(x: number, y: number, z: number, look: Partial<Look>, role: Person['role'], plat: 0 | 1): Person {
    const h = new Human(this.next++, look);
    h.object.position.set(x, y, z);
    this.play.scene.add(h.object);
    if (role !== 'guard' && role !== 'porter' && this.r() < 0.6) h.hold(this.bag(), this.r() < 0.5 ? 'left' : 'right');
    const p: Person = { h, y, way: [], pace: 1 + this.r() * 0.5, seat: -1, plat, role, train: null, left: 0, door: false };
    this.folk.push(p);
    return p;
  }
  private bag(): THREE.Mesh {
    const g = this.bags[Math.floor(this.r() * this.bags.length)];
    const m = new THREE.Mesh(g, bagPaint);
    m.castShadow = true;
    return m;
  }
  private drop(p: Person): void {
    if (p.seat >= 0) this.taken.delete(p.seat);
    p.h.free();
    this.folk.splice(this.folk.indexOf(p), 1);
  }
  private gap(p: Person): number {
    return Math.hypot(p.h.object.position.x - this.play.me.x, p.h.object.position.z - this.play.me.z);
  }
  private hidden(p: Person): boolean {
    const { x, y, z } = p.h.object.position;
    return this.gap(p) > 110 || !this.view.intersectsSphere(new THREE.Sphere(new THREE.Vector3(x, y + 0.9, z), 1.2));
  }

  /** One more person waiting, on a bench or on their feet, never in plain sight close to the player. */
  private wait(): void {
    const { me } = this.play;
    const { st, r } = this;
    const mine: 0 | 1 = me.x < st.edges(1, me.z)[1] + 1.9 ? 1 : 0;
    const plat: 0 | 1 = r() < 0.78 ? mine : mine ? 0 : 1;
    const seats = st.seats.map((s, i) => ({ s, i })).filter(({ s, i }) => !this.taken.has(i) && Math.hypot(s.x - me.x, s.z - me.z) < 90 && (s.x > st.edges(0, s.z)[0] ? 0 : 1) === plat);
    const z = Math.max(st.range[plat][0] + 25, Math.min(st.range[plat][1] - 25, me.z + (r() - 0.5) * 110));
    const [x0, x1] = st.edges(plat, z);
    if (seats.length && r() < 0.55) {
      const { s, i } = seats[Math.floor(r() * seats.length)];
      const p = this.add(s.x, s.y, s.z, {}, 'wait', plat);
      p.h.object.rotation.y = -s.h;
      p.h.pose('sit', 0.45);
      if (r() < 0.4) p.h.act('talk', Infinity);
      p.seat = i;
      this.taken.add(i);
      return;
    }
    const x = x0 + 2 + r() * Math.max(0.5, x1 - x0 - 4);
    if (Math.hypot(x - me.x, z - me.z) < 6 || this.play.world.push(x, z, 0.4, st.top(z)).hit) return;
    const p = this.add(x, st.top(z), z, {}, 'wait', plat);
    p.h.object.rotation.y = r() * 6;
    if (r() < 0.3) p.h.act('talk', Infinity);
  }

  /** Way from a platform to the street: over the footbridge from the island, then down the steps. */
  private out(plat: 0 | 1, x: number, z: number): Spot[] {
    const { st } = this;
    const [x0] = st.edges(plat, z);
    const way: Spot[] = [[plat ? x : x0 + 2.4, z]];
    if (plat) {
      const [i0, i1] = st.edges(1, -74);
      const [p0, p1] = st.edges(0, -74);
      const [a, b] = [(i0 + i1) / 2, p0 + (p1 - p0) * 0.62];
      way.push([a + (x > a ? 2.4 : -2.4), -74], [a, -76.5], [a, -91.6], [b, -91.6], [b, -76.5], [b + 1, -73]);
    }
    const e = !plat && z > -30 ? st.exits[0] : st.exits[1];
    const [c0, c1] = st.edges(0, e.z);
    way.push([Math.min(c1 - 1.5, c0 + 3.4), e.z], [e.x, e.z], [e.x + 6, e.z - 3], ...(e.z < 0 ? [[-2191, -92], [-2184, -96]] : [[-2192, 24], [-2172, 18]]) as Spot[]);
    return way;
  }
  /** The door of a standing train closest to a point, as seen from the platform. */
  private door(t: Train, x: number, z: number): { unit: Unit; at: Spot; to: Spot; y: number } | null {
    const rake = this.rakes.get(t);
    if (!rake) return null;
    const { east } = this.st.side[t.face];
    let [best, bd]: [{ unit: Unit; at: Spot; to: Spot; y: number } | null, number] = [null, 1e9];
    for (const q of rake.doors()) {
      if (!q.unit.car.seats) continue;
      const p = rake.point(q.unit, east * 2.3, 0, q.ahead);
      const gap = Math.hypot(p.x - x, p.z - z);
      if (gap >= bd) continue;
      const i = rake.point(q.unit, east * 1, FLOOR, q.ahead);
      [best, bd] = [{ unit: q.unit, at: [p.x, p.z], to: [i.x, i.z], y: i.y }, gap];
    }
    return best;
  }

  /** A passenger train has stopped: some of the people inside get off. */
  arrive(t: Train): void {
    const { me } = this.play;
    if (!t.visit.in || Math.hypot(me.x + 2220, Math.max(0, Math.abs(me.z) - 170)) > NEAR) return;
    for (const p of this.folk) if (p.role === 'wait' && this.folk.length > 14 && this.hidden(p)) this.drop(p);
    const { plat } = this.st.side[t.face];
    for (let i = 0; i < 9 && this.folk.length < MOST; i++) {
      const door = this.door(t, me.x, me.z + (this.r() - 0.5) * 90);
      if (!door) return;
      const p = this.add(door.to[0], door.y, door.to[1], {}, 'leave', plat);
      p.left = -0.8 - i * 0.7;
      p.door = true;
      p.h.object.visible = false;
      p.way = [door.at, ...this.out(plat, door.at[0], door.at[1])];
    }
  }
  /** The doors are about to close: those who wait nearby get on, and the guard shows the green flag. */
  depart(t: Train): void {
    if (t.visit.out) {
      const { plat } = this.st.side[t.face];
      for (const p of this.folk.filter((q) => q.role === 'wait' && q.plat === plat).slice(0, 8)) this.climb(p, t);
    }
    const g = this.folk.find((p) => p.role === 'guard' && p.train === t);
    if (!g) return;
    const flag = new Kit().cyl(0.012, 0.012, 0.6, '#d9d3c4', 0, 0.2, 0, 6).box(0.02, 0.34, 0.46, '#1f9a4a', 0, 0.34, -0.24).mesh();
    g.h.hold(flag);
    g.h.act('wave', 6);
    g.left = -5.4;
    const door = this.door(t, g.h.object.position.x, g.h.object.position.z);
    if (door) g.way = [door.at, door.to];
    this.play.tone([2100, 2500], 0.5, 0.02);
  }
  private climb(p: Person, t: Train): void {
    const o = p.h.object.position;
    const door = this.door(t, o.x, o.z);
    if (!door || Math.hypot(door.at[0] - o.x, door.at[1] - o.z) > 45) return;
    if (p.seat >= 0) this.taken.delete(p.seat);
    p.seat = -1;
    p.h.pose('stand');
    p.h.act(null);
    const [x0, x1] = this.st.edges(p.plat, door.at[1]);
    const lane = Math.abs(door.at[0] - x0) < Math.abs(door.at[0] - x1) ? x0 + 2.4 : x1 - 2.4;
    Object.assign(p, { role: 'board', train: t, pace: 1.7, way: [[lane, o.z], [lane, door.at[1]], door.at, door.to] });
  }

  update(dt: number): void {
    const { me, camera, light } = this.play;
    const close = Math.hypot(me.x + 2222, Math.max(0, Math.abs(me.z - 20) - 240)) < NEAR;
    if ((this.pause -= dt) < 0) {
      this.pause = 0.25;
      this.view.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (!close) { if (this.folk.length) this.drop(this.folk[0]); }
      else {
        const most = light < 0.3 ? 13 : 19;
        if (this.folk.length < most) this.wait();
        if (!this.folk.some((p) => p.role === 'porter')) this.hire();
        for (const [t, r] of this.rakes) if (t.phase === 'at' && t.visit.out && r.near < 130 && this.folk.length < MOST && !this.folk.some((p) => p.role === 'guard' && p.train === t)) this.post(t, r);
        for (const p of [...this.folk]) if ((p.role === 'wait' && this.gap(p) > 160) || (p.role === 'leave' && !p.way.length && this.hidden(p)) || (p.role === 'guard' && p.train && !this.d.trains.includes(p.train))) this.drop(p);
        for (const t of this.d.trains) if (t.phase === 'at' && t.visit.out && t.since > 6 && this.r() < 0.05) { const { plat } = this.st.side[t.face]; const p = this.folk.find((q) => q.role === 'wait' && q.plat === plat); if (p && this.play.day * 24 + this.play.hour > t.visit.outAt - 0.5) this.climb(p, t); }
      }
    }
    for (const p of [...this.folk]) this.move(p, dt);
  }
  private post(t: Train, r: Rake): void {
    const { plat, east } = this.st.side[t.face];
    const u = r.units.filter((q) => q.car.doors.length)[0];
    const at = r.point(u, east * 3, 0, u.car.len / 2 - 5.2);
    const g = this.add(at.x, this.st.top(at.z), at.z, GUARD, 'guard', plat);
    g.train = t;
    g.h.object.rotation.y = -Math.PI / 2 * east;
  }
  private hire(): void {
    const z = this.r() < 0.5 ? 26 : -70;
    const [x0, x1] = this.st.edges(0, z);
    const p = this.add(x0 + (x1 - x0) * 0.72, this.st.top(z), z, PORTER, 'porter', 0);
    p.pace = 1.1;
  }
  private move(p: Person, dt: number): void {
    const o = p.h.object;
    if (p.left < 0) { p.left += dt; if (p.left < 0) { if (this.gap(p) < 70) p.h.update(dt, 0); return; } o.visible = true; }
    const goal = p.way[0];
    if (!goal) {
      if (p.role === 'porter' && this.r() < dt * 0.07) { const z = o.position.z > -20 ? -62 : 28; const [x0, x1] = this.st.edges(0, z); const x = x0 + 2.8; p.way = [[x, o.position.z], [x, z], [x0 + (x1 - x0) * 0.72, z]]; }
      if (this.gap(p) < 70) p.h.update(dt, 0);
      return;
    }
    const [dx, dz] = [goal[0] - o.position.x, goal[1] - o.position.z];
    const d = Math.hypot(dx, dz);
    const s = Math.min(d, p.pace * dt);
    const last = (p.role === 'board' || p.role === 'guard') && p.way.length === 1;
    if (d > 1e-3) {
      o.position.x += (dx / d) * s;
      o.position.z += (dz / d) * s;
      o.rotation.y += Math.atan2(Math.sin(-Math.atan2(dx, -dz) - o.rotation.y), Math.cos(-Math.atan2(dx, -dz) - o.rotation.y)) * Math.min(1, dt * 9);
    }
    const top = this.st.top(o.position.z);
    const want = last ? top + FLOOR - 0.84 : p.door ? top : this.play.world.level(o.position.x, o.position.z, p.y + 0.3);
    p.y += Math.max(-4 * dt, Math.min(3 * dt, want - p.y));
    o.position.y = p.y;
    if (this.gap(p) < 90) p.h.update(dt, p.pace);
    if (d - s > 0.06) return;
    p.way.shift();
    p.door = false;
    if (last) this.drop(p);
  }
  free(): void { while (this.folk.length) this.drop(this.folk[0]); }
}
const bagPaint = new THREE.MeshLambertMaterial({ vertexColors: true });
