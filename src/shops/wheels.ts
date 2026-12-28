import * as THREE from 'three';
import { board, scrap } from '../city';
import { Human, SPECS, type VehicleKind } from '../models';
import { list, num, obj, type Play, type Vehicle } from '../play';
import type { Place, World } from '../world';
import { aside, brisk, settle } from './deal';
import { model, vehicleMesh, type Model } from './models';
import { STEEL, Stock } from './stock';

interface Own { m: string; x: number; z: number; h: number; fuel: number; due: number }
interface Garage { own: Own[]; fuel: Record<string, number>; paid: number }
/** Metres on a full tank, and what a full tank costs. */
const TANK: Record<VehicleKind, [range: number, price: number]> = { toto: [26000, 60], auto: [30000, 260], bike: [40000, 400], car: [52000, 900], bus: [60000, 2500], truck: [60000, 2500] };
const LOW = 12;
/** Speed left when the tank is empty. */
const CRAWL = 3;

/** The player's own vehicles, their instalments, and fuel for everything the player drives. */
export class Wheels {
  readonly data: Garage;
  private live = new Map<Own, Vehicle>();
  private warned = false;
  constructor(readonly play: Play) {
    const { minX, maxX, minZ, maxZ } = play.world.raw.bounds;
    this.data = play.state('shops.wheels', (raw) => {
      const o = obj(raw);
      const f = obj(o.fuel);
      return {
        own: list(o.own, 24).map(obj).filter((v) => typeof v.m === 'string' && model(v.m)).map((v) => ({ m: v.m as string, x: num(v.x, 0, minX + 50, maxX - 50), z: num(v.z, 0, minZ + 50, maxZ - 50), h: num(v.h, 0, -1e4, 1e4), fuel: num(v.fuel, 100, 0, 100), due: Math.round(num(v.due, 0, 0, 1e7)) })),
        fuel: Object.fromEntries(Object.keys(TANK).map((k) => [k, num(f[k], 90, 0, 100)])),
        paid: Math.round(num(o.paid, play.day, 0, 1e6)),
      };
    });
    for (const o of this.data.own) this.stand(o);
  }
  private stand(o: Own): Vehicle {
    const m = model(o.m) as Model;
    const free = this.gap(o.x, o.z, o.h, m.kind);
    [o.x, o.z] = free;
    const v = this.play.addVehicle(m.kind, o.x, o.z, o.h, vehicleMesh(m));
    this.live.set(o, v);
    return v;
  }
  /** Moves a parking place along the street until nothing stands in it, if possible with a clear way ahead. */
  private gap(x: number, z: number, h: number, kind: VehicleKind): [number, number] {
    const others = this.vehicles();
    const free = (px: number, pz: number): boolean => !this.play.world.push(px, pz, SPECS[kind].W + 0.15).hit && !others.some((v) => Math.hypot(v.x - px, v.z - pz) < (SPECS[v.kind].L + SPECS[kind].L) * 0.75);
    for (const ahead of [[0, 1.5, 3, 4.5, 6, 7.5, 9], [0]]) for (let n = 0; n < 25; n++) {
      const t = Math.ceil(n / 2) * 1.6 * (n % 2 ? 1 : -1);
      if (ahead.every((a) => free(x + Math.sin(h) * (t + a), z - Math.cos(h) * (t + a)))) return [x + Math.sin(h) * t, z - Math.cos(h) * t];
    }
    return [x, z];
  }
  private vehicles(): Vehicle[] {
    return this.play.vehicles.filter((v) => !v.ai);
  }
  /** Puts a newly bought vehicle on the street near a point and remembers it. */
  deliver(m: Model, x: number, z: number, due: number): Vehicle {
    const n = this.play.world.nearest(x, z, 60, (r) => r.w >= 3) ?? this.play.world.nearest(x, z, 200);
    const h = n ? Math.atan2(n.dx, -n.dz) : 0;
    const side = n && (x - n.x) * -n.dz + (z - n.z) * n.dx > 0 ? 1 : -1;
    const off = n ? Math.max(0.6, n.road.w / 2 - SPECS[m.kind].W - 0.3) * side : 0;
    const o: Own = { m: m.id, x: n ? n.x - n.dz * off : x, z: n ? n.z + n.dx * off : z, h, fuel: 100, due };
    this.data.own.push(o);
    return this.stand(o);
  }
  private of(v: Vehicle): Own | null {
    for (const [o, q] of this.live) if (q === v) return o;
    return null;
  }
  level(v: Vehicle): number {
    return this.of(v)?.fuel ?? this.data.fuel[v.kind] ?? 100;
  }
  private set(v: Vehicle, n: number): void {
    const o = this.of(v);
    const to = Math.min(100, Math.max(0, n));
    if (o) o.fuel = to;
    else this.data.fuel[v.kind] = to;
  }
  electric(v: Vehicle): boolean {
    return v.kind === 'toto' || model(this.of(v)?.m ?? '')?.style === 'escooter';
  }
  update(dt: number): void {
    const v = this.play.me.ride;
    if (!v) return;
    const left = this.level(v);
    this.set(v, left - (Math.abs(v.v) * dt * 100) / TANK[v.kind][0]);
    const tractor = this.of(v)?.m === 'tractor';
    const top = left <= 0 ? CRAWL : tractor ? 9 : Infinity;
    v.v = Math.min(top, Math.max(-top, v.v));
    if (tractor) this.play.me.human.object.position.set(0, 1.05, 0.42);
  }
  slow(): void {
    const { play } = this;
    for (const [o, v] of this.live) [o.x, o.z, o.h] = [v.x, v.z, v.h];
    if (play.day > this.data.paid) this.instalments();
    const v = play.me.ride;
    const box = play.panel('shops');
    if (!v) { box.hidden = true; this.warned = false; return; }
    const left = this.level(v);
    if (!box.firstChild) {
      box.style.cssText = 'position:absolute;right:24px;top:112px;text-align:right;font-size:15px;font-weight:600';
      const bar = document.createElement('div');
      bar.className = 'power';
      bar.append(document.createElement('i'));
      (bar.firstChild as HTMLElement).style.cssText = 'display:block;height:100%';
      box.append(document.createElement('span'), bar);
    }
    box.hidden = false;
    (box.firstChild as HTMLElement).textContent = `${this.electric(v) ? 'बैटरी' : 'पेट्रोल'} ${Math.round(left)}%`;
    Object.assign((box.querySelector('i') as HTMLElement).style, { width: `${left}%`, background: left < LOW ? '#e0533a' : '#6fb3e0' });
    if (left < LOW && !this.warned) {
      this.warned = true;
      play.say(this.electric(v) ? 'The battery is low. Charge it at a petrol station.' : 'Fuel is low. Find a petrol station on the map.', this.electric(v) ? 'बैटरी कम है, पेट्रोल पंप पर चार्ज कराइए' : 'पेट्रोल कम है, पंप पर भरवाइए');
    }
  }
  /** One instalment a day for each vehicle bought on credit; an empty purse only waits. */
  private instalments(): void {
    const { play, data } = this;
    data.paid = play.day;
    let sum = 0;
    for (const o of data.own) {
      const part = Math.min(o.due, model(o.m)?.daily ?? 0);
      if (!part || play.money < sum + part) continue;
      o.due -= part;
      sum += part;
    }
    if (sum && play.pay(sum)) play.say(`Today's instalment: ₹${sum}. ₹${data.own.reduce((n, o) => n + o.due, 0)} left`, `आज की किस्त ₹${sum} कट गई`);
  }
  fill(v: Vehicle, rupees: number): number {
    return Math.min(100, this.level(v) + (rupees / TANK[v.kind][1]) * 100);
  }
  toFull(v: Vehicle): number {
    return Math.max(5, Math.ceil(((100 - this.level(v)) / 100) * TANK[v.kind][1]));
  }
  /** Lets the tank rise during the refuelling scene. */
  raise(v: Vehicle, n: number): void {
    this.set(v, n);
  }
}

interface Post { x: number; z: number; h: number; name: string }
/** True when the whole pump row, with room for a vehicle beside it, is off the road and outside every building. */
function fits(world: World, x: number, z: number, h: number): boolean {
  return [-2, -0.7, 0.7, 2].every((a) => {
    const [px, pz] = [x + Math.sin(h) * a, z - Math.cos(h) * a];
    const n = world.nearest(px, pz, 20);
    return !world.buildingAt(px, pz) && !world.push(px, pz, 1).hit && (!n || n.dist > n.road.w / 2 + 0.8);
  });
}
/** Where pumps can stand at a real fuel station: under its mapped roof, or on free ground between office and road. */
function posts(play: Play, p: Place): Post | null {
  const { world } = play;
  const b = world.buildings[p.building];
  for (const m of world.raw.marks) {
    if (m.kind !== 'fuelroof') continue;
    const n = m.pts.length / 2 - 1;
    let [x, z] = [0, 0];
    for (let i = 0; i < n; i++) [x, z] = [x + m.pts[i * 2] / n, z + m.pts[i * 2 + 1] / n];
    if (Math.hypot(x - p.x, z - p.z) > 60) continue;
    const h = Math.atan2(m.pts[2] - m.pts[0], -(m.pts[3] - m.pts[1]));
    const near: Post[] = [];
    for (let i = -9; i <= 9; i++) for (let k = -9; k <= 9; k++) if (fits(world, x + i, z + k, h)) near.push({ x: x + i, z: z + k, h, name: p.name });
    if (near.length) return near.sort((u, v) => Math.hypot(u.x - x, u.z - z) - Math.hypot(v.x - x, v.z - z))[0];
  }
  const near = world.nearest(p.dx, p.dz, 80, (r) => r.main && r.w >= 4) ?? world.nearest(p.dx, p.dz, 80);
  if (!near) return null;
  const h = Math.atan2(near.dx, -near.dz);
  let best: Post | null = null;
  let score = 1e9;
  for (let a = -30; a <= 30; a += 1.5) for (let o = -18; o <= 18; o += 1) {
    const [x, z] = [near.x + near.dx * a - near.dz * o, near.z + near.dz * a + near.dx * o];
    const edge = Math.abs(o) - near.road.w / 2;
    if (edge < 1.9 || edge > 12) continue;
    const v = Math.abs(edge - 3.6) * 1.2 + Math.hypot(x - (b?.cx ?? p.x), z - (b?.cz ?? p.z)) * 0.5 + Math.abs(a) * 0.1;
    if (v < score && fits(world, x, z, h)) [best, score] = [{ x, z, h, name: p.name }, v];
  }
  return best;
}

/** Pumps, a small cabin and an attendant at each of the seven real stations. */
export class Pumps {
  readonly posts: Post[];
  private live = new Map<Post, { group: THREE.Group; man: Human; free: () => void }>();
  constructor(private play: Play, private wheels: Wheels) {
    this.posts = play.world.raw.places.filter((p) => p.cat === 'fuel').map((p) => posts(play, p)).filter((p): p is Post => p !== null);
    for (const p of this.posts) play.uses.add({
      x: p.x, z: p.z, r: 7.5, riding: true, en: 'Fill up', hi: 'तेल भरवाइए', when: () => Boolean(play.me.ride) && !play.busy, run: () => this.serve(p),
    });
  }
  slow(): void {
    const { me } = this.play;
    for (const p of this.posts) {
      const d = Math.hypot(p.x - me.x, p.z - me.z);
      const had = this.live.get(p);
      if (!had && d < 190) { this.live.set(p, this.build(p)); return; }
      if (had && d > 240) { had.free(); this.live.delete(p); }
    }
  }
  update(dt: number): void {
    const { me } = this.play;
    this.live.forEach((l, p) => { if (Math.hypot(p.x - me.x, p.z - me.z) < 70) l.man.update(dt); });
  }
  /** Turns a point beside the pump row into world coordinates; along runs with the row. */
  private spot(p: Post, along: number, side: number): [number, number] {
    return [p.x + Math.sin(p.h) * along + Math.cos(p.h) * side, p.z - Math.cos(p.h) * along + Math.sin(p.h) * side];
  }
  private build(p: Post): { group: THREE.Group; man: Human; free: () => void } {
    const { play } = this;
    const { world, scene } = play;
    const y = world.ground(p.x, p.z);
    const s = new Stock();
    s.box(0.95, 0.5, 3.6, '#c9c4b6', 0, -0.08, 0).box(0.99, 0.08, 3.64, '#e2b32e', 0, 0.13, 0);
    for (const z of [-0.95, 0.95]) {
      s.box(0.5, 1.45, 0.62, '#f4f1ea', 0, 0.9, z).box(0.52, 0.42, 0.64, '#c8362c', 0, 0.4, z).box(0.52, 0.34, 0.5, '#17181a', 0, 1.36, z).box(0.54, 0.09, 0.42, '#9fe0a8', 0, 1.42, z).box(0.54, 0.07, 0.42, '#f0d04a', 0, 1.29, z).box(0.56, 0.1, 0.68, '#c8362c', 0, 1.66, z);
      for (const e of [-1, 1]) { s.box(0.06, 0.24, 0.09, '#23262a', e * 0.28, 0.98, z + 0.2); for (let i = 0; i < 8; i++) { const a = (i / 7) * Math.PI; s.ball(0.032, '#17181a', e * 0.31, 0.95 - Math.sin(a) * 0.42, z + 0.2 - (i / 7) * 0.4, 1.6); } }
    }
    for (let i = 0; i < 3; i++) s.rod(0.11, 0.24, '#c8202c', -0.24 + i * 0.24, 0.29, -1.62, 10, 1.1);
    s.rod(0.05, 3.2, '#8d9296', 0, 1.6, 1.68, 8).box(0.04, 1.1, 1.0, '#f4f1ea', 0, 2.9, 1.68);
    for (let i = 0; i < 3; i++) s.box(0.05, 0.2, 0.82, ['#2f7a4a', '#23457f', '#c8362c'][i], 0, 3.22 - i * 0.31, 1.68);
    const group = new THREE.Group().add(s.mesh());
    group.position.set(p.x, y, p.z);
    group.rotation.y = -p.h;
    const sign = board('पेट्रोल पंप', 'Petrol Pump', 5, 1.9, 0.6);
    sign.position.set(0.08, 1.98, 0);
    sign.rotation.y = -Math.PI / 2;
    const again = board('पेट्रोल पंप', 'Petrol Pump', 5, 1.9, 0.6);
    again.position.set(-0.08, 1.98, 0);
    again.rotation.y = Math.PI / 2;
    group.add(sign, again);
    scene.add(group);
    const [a, b] = [this.spot(p, -1.6, 0), this.spot(p, 1.6, 0)];
    const undo = world.block([{ x0: a[0], z0: a[1], x1: b[0], z1: b[1], r: 0.5 }]);
    const man = new Human(p.name.length * 31, { woman: false, wear: 'uniform', top: '#d9652a', low: '#2b3560', over: 'none', head: 'cap', accent: '#c8362c', neck: 'none' });
    const [mx, mz] = this.spot(p, 0, 0.95);
    man.object.position.set(mx, world.ground(mx, mz), mz);
    man.object.rotation.y = -(p.h + Math.PI / 2);
    scene.add(man.object);
    return { group, man, free: () => { undo(); man.free(); scrap(group); } };
  }
  private async serve(p: Post): Promise<void> {
    const { play, wheels } = this;
    const v = play.me.ride as Vehicle;
    if (Math.abs(v.v) > 3) return play.say('Slow down first', 'पहले धीरे कीजिए');
    if (wheels.level(v) > 97) return play.say('The tank is already full', 'टंकी पहले से फुल है');
    const l = this.live.get(p) ?? this.build(p);
    this.live.set(p, l);
    const power = wheels.electric(v);
    const full = wheels.toFull(v);
    l.man.act('talk', 1.5);
    const sums = [...[20, 50, 100, 200].filter((n) => n < full), full];
    const i = await play.menu(power ? 'How much charge?' : 'Sir, how much?', power ? 'कितने का चार्ज करें?' : 'कितने का डालें भैया? मीटर देख लीजिए', sums.map((n, k) => ({ en: k === sums.length - 1 ? (power ? 'Full charge' : 'Full tank') : power ? 'Charge' : 'Petrol', hi: k === sums.length - 1 ? (power ? 'फुल चार्ज' : 'टंकी फुल') : power ? 'बैटरी चार्ज' : 'पेट्रोल', price: n })));
    if (i < 0) return;
    const sum = sums[i];
    if (play.money < sum) return void play.pay(sum);
    v.v = 0;
    await play.act(async (real) => {
      const s = brisk(real, 0.85);
      const { world, scene } = play;
      const side = Math.sign((p.x - v.x) * Math.cos(v.h) + (p.z - v.z) * Math.sin(v.h)) || 1;
      const at = (f: number, o: number): [number, number] => [v.x + Math.sin(v.h) * f + Math.cos(v.h) * o * side, v.z - Math.cos(v.h) * f + Math.sin(v.h) * o * side];
      const [back, W] = [v.kind === 'bike' ? 0.15 : -SPECS[v.kind].L * 0.6, SPECS[v.kind].W];
      const [tx, tz] = at(back, W * 0.9);
      const [sx, sz] = at(back - 0.1, W + 0.62);
      const home = l.man.object.position.clone();
      aside(play, real, v.h, -side);
      await s.go(l.man, sx, sz, 2.6);
      await s.face(l.man, tx, tz);
      const nozzle = new Stock().box(0.05, 0.05, 0.22, '#23262a', 0, 0.06, -0.06, 0, -0.3).rod(0.014, 0.2, STEEL, 0, 0.1, -0.2, 6, 1, 1.2).mesh();
      l.man.hold(nozzle);
      l.man.act('give', 4);
      const ends = [this.spot(p, 0.95, 0.3), this.spot(p, 0.95, -0.3)].sort((a, b) => Math.hypot(a[0] - sx, a[1] - sz) - Math.hypot(b[0] - sx, b[1] - sz))[0];
      const from = new THREE.Vector3(ends[0], world.ground(...ends) + 1, ends[1]);
      const to = new THREE.Vector3(tx, world.ground(tx, tz) + 1, tz);
      const mid = from.clone().lerp(to, 0.5).setY(world.ground(sx, sz) + 0.22);
      const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, from.clone().lerp(mid, 0.6).setY(mid.y + 0.25), mid, to]), 18, 0.022, 6), HOSE);
      scene.add(hose);
      const [was, goal] = [wheels.level(v), wheels.fill(v, sum)];
      play.tone([540], 0.1, 0.05);
      play.noise(power ? 240 : 620, 2.6, 0.06);
      await s.tween(2.8, (t) => {
        wheels.raise(v, was + (goal - was) * t);
        const text = play.panel('shops').firstChild;
        if (text) text.textContent = `${power ? 'चार्ज' : 'पेट्रोल'} ₹${Math.round(sum * t)}`;
      });
      play.tone([880], 0.2, 0.05);
      scene.remove(hose);
      hose.geometry.dispose();
      l.man.hold(null);
      scrap(nozzle);
      const [wx, wz] = at(v.kind === 'bike' ? 0.2 : 0, W + 0.55);
      await s.go(l.man, wx, wz, 2.4);
      await s.face(l.man, v.x, v.z);
      await settle(s, { play }, l.man, sum);
      l.man.act('wave', 0.9);
      await s.wait(0.6);
      await s.go(l.man, home.x, home.z, 2.6);
      l.man.object.rotation.y = -(p.h + Math.PI / 2);
    });
    play.say(power ? `Charged to ${Math.round(wheels.level(v))}%` : `Tank at ${Math.round(wheels.level(v))}%`, power ? 'चार्ज हो गया, चलिए!' : 'हो गया भैया, शुभ यात्रा!');
  }
}
const HOSE = new THREE.MeshLambertMaterial({ color: '#17181a' });
