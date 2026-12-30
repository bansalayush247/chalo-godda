import * as THREE from 'three';
import { Buffer, scrap } from './city';
import { Air, outdoors, type Floor } from './indoor';
import { CLIP, gleam, Human, Kit, solid, type Act, type Look, type Pose } from './models';
import type { Play, Use } from './play';
import type { Thing } from './shops/stock';
import { mirrors } from './street/glass';
import { paint, clear, setOf, single } from './street/props';
import { crossing, inRing, rng, type Building, type Place, type Wall } from './world';

export type { Floor };

/**
 * Where a room is. Room coordinates: you enter at x = door, z = 0 and look along -z, with +x on your right.
 * The room spans x from -w/2 to w/2, z from 0 back to -d, y from 0 (floor) to h.
 */
export interface Plan {
  b: Building; place: Place | null; type: string; seed: number;
  w: number; d: number; h: number;
  door: number; doorW: number; doorH: number;
  /** World position of the room origin and its turn about y. */
  x: number; y: number; z: number; ry: number;
}
/** A hand-placed room for a landmark: x, z is the middle of the front wall, face the heading it looks towards. */
export interface Site { x: number; z: number; face: number; w: number; d: number; h?: number; y?: number; doorW?: number; doorH?: number }
export type Fitter = (f: Room) => void;
export interface Kind {
  /** Neighbours of one type get different ones, so give several that really differ. */
  make: Fitter[];
  /** Opening hours; the end may pass 24. Always open when left out. */
  hours?: [number, number];
  /** wide is an open shop front with a rolled-up shutter. */
  door?: 'wide' | 'single' | 'double';
  /** Largest useful size in metres. */
  w?: number; d?: number;
  /** Real places whose own name asks for one of the fitters. */
  names?: [RegExp, number][];
  /** One of very many: only the nearest few are furnished, so that they never crowd out the shops. */
  quiet?: boolean;
}
export interface PersonSpec { x: number; z: number; /** 0 faces the back wall, Math.PI faces the door. */ turn?: number; look?: Partial<Look>; seed?: number; pose?: Pose; seatY?: number; act?: Act; y?: number }

/** The sky as seen through room windows; follows the time of day. */
export const daylight = new THREE.MeshBasicMaterial({ color: '#ffffff', clippingPlanes: CLIP });
const ink = new THREE.MeshBasicMaterial({ color: '#1b1b1d', clippingPlanes: CLIP });

/** The largest rectangle that fits behind a building's front edge without cutting into a neighbour. */
function fit(b: Building, maxW: number, maxD: number, near: Building[]): { x: number; z: number; face: number; w: number; d: number } | null {
  const [p, n] = [b.pts, b.pts.length];
  const [i, j] = [b.front * 2, (b.front * 2 + 2) % n];
  const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
  if (L < 1.8) return null;
  const [ux, uz] = [(p[j] - p[i]) / L, (p[j + 1] - p[i + 1]) / L];
  const [ix, iz] = [uz, -ux];
  const N = Math.max(3, Math.floor(L / 0.3));
  const deep = Array.from({ length: N }, (_, k) => {
    const [ox, oz] = [p[i] + ux * ((k + 0.5) / N) * L + ix * 0.02, p[i + 1] + uz * ((k + 0.5) / N) * L + iz * 0.02];
    if (near.some((o) => inRing(ox, oz, o.pts))) return 0;
    return Math.min(maxD + 0.4, crossing(p, ox, oz, ix, iz), ...near.map((o) => crossing(o.pts, ox, oz, ix, iz)));
  });
  let [best, from, to, depth] = [0, 0, 0, 0];
  for (let a = 0; a < N; a++) {
    let m = 99;
    for (let c = a; c < N; c++) {
      m = Math.min(m, deep[c]);
      const W = ((c - a + 1) / N) * L;
      if (W > maxW + 0.4) break;
      const score = W * m * (a <= N / 2 && c >= N / 2 - 1 ? 1.25 : 1) - Math.abs((a + c) / 2 - N / 2) * 0.05;
      if (score > best) [best, from, to, depth] = [score, (a / N) * L, ((c + 1) / N) * L, m];
    }
  }
  const [w, d, mid] = [to - from - 0.36, depth - 0.42, (from + to) / 2];
  if (w < 2.2 || d < 2.2) return null;
  return { x: p[i] + ux * mid + ix * 0.2, z: p[i + 1] + uz * mid + iz * 0.2, face: Math.atan2(-ix, iz), w, d };
}

/** One opened room. Fitters furnish it through these methods, always in room coordinates. */
export class Room {
  readonly group = new THREE.Group();
  readonly people: Human[] = [];
  /** Painted things that never move. Merged into one mesh when the fitter returns. */
  readonly kit = new Kit();
  /** Things that shine by themselves: tubes, screens, flames. */
  readonly glow = new Kit();
  /** Random numbers that are always the same for this building. */
  readonly r: () => number;
  readonly lamps: THREE.Vector4[] = [];
  /** Floor taken by furniture, as x0, z0, x1, z1. */
  readonly taken: [number, number, number, number][] = [];
  outside: THREE.Object3D[] = [];
  private sky = new Kit();
  private readonly air = Air.take();
  private shaded = false;
  private things: Thing[] = [];
  private close: THREE.InstancedMesh[] = [];
  private glass: ReturnType<typeof mirrors> = [];
  private ticks: ((dt: number) => void)[] = [];
  private jobs: (() => void)[] = [];
  private undo: (() => void)[] = [];
  private style = { wall: '#dcd2ba', dado: '', ceiling: '#ece7da', floor: 'cement' as Floor, tint: '#ffffff', trim: '#5b4632' };
  private leaves: [THREE.Object3D, number][] = [];
  private swing = 0;
  private near = false;

  constructor(readonly play: Play, readonly plan: Plan, kind: Kind, variant: number, also: Fitter[]) {
    const { world, city, scene } = play;
    const { b } = plan;
    this.r = rng(plan.seed ^ 0x51f3);
    this.group.position.set(plan.x, plan.y, plan.z);
    this.group.rotation.y = plan.ry;
    const model = city.custom.get(b.index);
    if (model) this.outside = [model];
    else {
      const [p, i] = [b.pts, b.front * 2];
      const [wx, wz] = this.world(plan.door, 0.2);
      const at = Math.hypot(wx - p[i], wz - p[i + 1]);
      const shell = city.homes.shell(b.index, { a: at - plan.doorW / 2, b: at + plan.doorW / 2, top: plan.y + plan.doorH });
      city.homes.hide(b.index, true);
      scene.add(shell);
      const spire = city.homes.spires.get(b.index);
      this.outside = spire ? [shell, spire] : [shell];
      this.undo.push(() => { scrap(shell); city.homes.hide(b.index, false); });
    }
    scene.add(this.group);
    this.air.enter(plan.x, plan.y, plan.z, plan.ry, plan.door, plan.doorW, plan.doorH);
    const { w, d } = plan;
    this.undo.push(world.raise({ pts: this.ring(-w / 2 - 0.2, -d - 0.2, w / 2 + 0.2, 0.25), y: () => plan.y }), world.block(this.walls()));
    b.hollow = true;
    this.undo.push(() => { b.hollow = false; });
    this.doorway(kind.door ?? 'single');
    kind.make[variant](this);
    also.forEach((f) => f(this));
    this.line();
    if (!this.lamps.length) this.lamp(0, plan.h - 0.35, -d / 2);
    for (const [k, m] of [[this.kit, solid], [this.glow, gleam], [this.sky, daylight]] as [Kit, THREE.Material][]) if (k.size) this.add(k.mesh(m));
  }

  /** Colours of the shell: dado is the darker band many Indian rooms have up to waist height. */
  look(o: Partial<{ wall: string; dado: string; ceiling: string; floor: Floor; tint: string; trim: string }>): void {
    Object.assign(this.style, o);
  }
  world(x: number, z: number): [number, number] {
    const [s, c] = [Math.sin(this.plan.ry), Math.cos(this.plan.ry)];
    return [this.plan.x + x * c + z * s, this.plan.z - x * s + z * c];
  }
  local(wx: number, wz: number): [number, number] {
    const [s, c, x, z] = [Math.sin(this.plan.ry), Math.cos(this.plan.ry), wx - this.plan.x, wz - this.plan.z];
    return [x * c - z * s, x * s + z * c];
  }
  inside(wx: number, wz: number, margin = 0): boolean {
    const [x, z] = this.local(wx, wz);
    return Math.abs(x) <= this.plan.w / 2 + margin && z <= margin && z >= -this.plan.d - margin;
  }
  /** Furniture nobody can walk through, as a floor rectangle. */
  solid(x0: number, z0: number, x1: number, z1: number): void {
    this.taken.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
    const r = 0.05;
    const [a, b, c, d] = [this.world(x0 + r, z0 + r), this.world(x1 - r, z0 + r), this.world(x1 - r, z1 - r), this.world(x0 + r, z1 - r)];
    this.undo.push(this.play.world.block([[a, b], [b, c], [c, d], [d, a]].map(([p, q]) => ({ x0: p[0], z0: p[1], x1: q[0], z1: q[1], r, y0: this.plan.y, y1: this.plan.y + 2 }))));
  }
  person(o: PersonSpec): Human {
    const h = new Human(o.seed ?? (this.plan.seed % 90000) + this.people.length * 37, o.look, true);
    h.object.position.set(o.x, o.y ?? 0, o.z);
    h.object.rotation.y = o.turn ?? 0;
    if (o.pose) h.pose(o.pose, o.seatY);
    if (o.act) h.act(o.act, Infinity);
    this.group.add(h.object);
    this.people.push(h);
    return h;
  }
  /** Something to do with E at a spot in this room. */
  use(o: Omit<Use, 'r'> & { r?: number }): Use {
    const [x, z] = this.world(o.x, o.z);
    const u: Use = { ...o, x, z, y: this.plan.y, r: o.r ?? 1.5 };
    this.play.uses.add(u);
    this.undo.push(() => this.play.uses.delete(u));
    return u;
  }
  /** A light source; power 9 fits a small shop. */
  lamp(x: number, y: number, z: number, power = 9): void {
    const [wx, wz] = this.world(x, z);
    this.lamps.push(new THREE.Vector4(wx, this.plan.y + y, wz, power));
  }
  /** Adds an object with its own material or movement. It is freed with the room. */
  add<T extends THREE.Object3D>(o: T): T {
    this.group.add(o);
    o.traverse((n) => { if (n instanceof THREE.Mesh && n.material === solid) n.material = this.air.goods(); });
    return o;
  }
  /** Draws the modelled things in place of their simple shapes while the player is near. */
  private detail(on: boolean): void {
    for (const m of this.close.splice(0)) { m.removeFromParent(); m.dispose(); }
    for (const m of this.glass.splice(0)) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); }
    const lots = new Map<THREE.Object3D, Map<string, Thing[]>>();
    const put = (home: THREE.Object3D, t: Thing): void => { const lot = lots.get(home) ?? new Map<string, Thing[]>(); lots.set(home, lot); lot.get(t.name)?.push(t) ?? lot.set(t.name, [t]); };
    for (const t of this.things) put(this.group, t);
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !(o.geometry.userData.things as Thing[] | undefined)?.length) return;
      const { things, plain } = o.geometry.userData as { things: Thing[]; plain: number };
      o.geometry.setDrawRange(0, on ? plain : Infinity);
      const home = o.parent === this.group && !o.position.lengthSq() && !o.rotation.y ? this.group : o;
      for (const t of things) put(home, t);
    });
    if (!on) return;
    const [q, turn] = [new THREE.Object3D(), new THREE.Euler(0, 0, 0, 'YXZ')];
    lots.forEach((lot, home) => lot.forEach((all, name) => {
      for (const end of ['', '-glass']) {
        const g = single(name + end);
        if (!g) continue;
        const m = new THREE.InstancedMesh(g, end ? clear : this.air.models(setOf(name)), all.length);
        all.forEach((t, i) => {
          q.position.set(t.x, t.y, t.z);
          q.quaternion.setFromEuler(turn.set(t.rx, t.ry, t.rz));
          q.scale.set(...t.size);
          q.updateMatrix();
          m.setMatrixAt(i, q.matrix);
          if (!end) m.setColorAt(i, paint(name, t.tint));
        });
        g.boundingSphere ?? g.computeBoundingSphere();
        m.castShadow = !end && (g.boundingSphere as THREE.Sphere).radius > 0.17;
        m.receiveShadow = !end;
        m.renderOrder = end ? 1 : 0;
        home.add(m);
        this.close.push(m);
        if (name === 'mirror' && !end && home === this.group) this.glass = mirrors(this.group, () => this.play.me.human.object, all.map((_, i) => { const at = new THREE.Matrix4(); m.getMatrixAt(i, at); return at; }));
      }
    }));
  }
  /** Shades the corners, the shelves and the floor under the furniture. */
  private dim(): void {
    this.shaded = true;
    const { w, d, h, door, doorW, doorH } = this.plan;
    const boxes: number[][] = [];
    for (const o of this.group.children) if (o instanceof THREE.Mesh && o.geometry.userData.boxes && !o.position.lengthSq()) boxes.push(...(o.geometry.userData.boxes as number[][]));
    this.air.fill(w, d, h, door, doorW, doorH, boxes);
  }
  /** Runs every frame while the player is close. */
  tick(fn: (dt: number) => void): void {
    this.ticks.push(fn);
  }
  /** Runs later, one job a frame, once the player is near: for people and other costly things nobody sees at once. */
  soon(fn: () => void): void {
    this.jobs.push(fn);
  }
  /** Runs when the room closes. */
  onClose(fn: () => void): void {
    this.undo.push(fn);
  }
  /** A modelled thing that is only drawn when the player is near; its front looks to +z. */
  model(name: string, x: number, y: number, z: number, ry = 0, tint = '', size: [number, number, number] = [1, 1, 1], rx = 0): void {
    this.things.push({ name, x, y, z, ry: ry + Math.PI, rx: -rx, rz: 0, size, tint });
  }
  /** A tube light on a wall or ceiling, along x unless turned. */
  tube(x: number, y: number, z: number, turn = 0, power = 9): void {
    this.model('tubelight', x, y + 0.045, z, turn, '', [1, 1, 1], Math.abs(z + this.plan.d) < 0.3 || Math.abs(z) < 0.3 ? 0 : Math.PI / 2);
    this.glow.cyl(0.018, 0.018, 1.16, '#fbfdff', 0, 0, 0, 6, [0, turn, Math.PI / 2], [x, y, z]);
    this.lamp(x, y - 0.1, z, power);
  }
  /** A ceiling fan; slow in winter. */
  fan(x: number, z: number, speed = 1.6, color = '#7a5a3a'): void {
    const k = new Kit().cyl(0.012, 0.012, 0.35, '#c9c5ba', 0, 0.2, 0, 6).cyl(0.1, 0.13, 0.12, color, 0, 0, 0, 12);
    for (let i = 0; i < 3; i++) k.box(0.13, 0.012, 0.58, color, 0, 0, -0.4, [0.12, (i * Math.PI * 2) / 3, 0]);
    const m = this.add(k.whole());
    Object.assign(m.geometry.userData, { things: [{ name: 'fan-ceiling', x: 0, y: -0.06, z: 0, ry: 0, rx: 0, rz: 0, size: [1, 1, 1], tint: '' }], plain: 0 });
    m.position.set(x, this.plan.h - 0.42, z);
    if (speed) this.tick((dt) => { m.rotation.y += dt * speed; });
  }
  /** Two hands on the face of a clock; they show the time of the game. */
  hands(x: number, y: number, z: number, turn: number, size: number): void {
    const both = [[0.55, 0.016], [0.86, 0.01]].map(([k, t]) => {
      const m = this.add(new THREE.Mesh(new THREE.BoxGeometry(t, size * k, 0.004).translate(0, size * k * 0.42, 0), ink));
      m.position.set(x, y, z);
      m.rotation.y = turn;
      return m;
    });
    const set = (): void => both.forEach((m, i) => { m.rotation.z = -(i ? this.play.hour % 1 : this.play.hour / 12) * Math.PI * 2; });
    set();
    this.tick(set);
  }
  /** A window showing the sky, with frame and bars. at runs along the wall: z for left and right, x for back. */
  window(side: 'left' | 'right' | 'back' | 'front', at: number, y = 1.55, w = 1.1, h = 1.1, bars = 5, color = '#6d5138'): void {
    const { w: W, d } = this.plan;
    const [x, z, turn] = side === 'left' ? [-W / 2, at, Math.PI / 2] : side === 'right' ? [W / 2, at, -Math.PI / 2] : side === 'back' ? [at, -d, 0] : [at, 0, Math.PI];
    const put = (k: Kit, bw: number, bh: number, bd: number, c: string, bx: number, by: number, bz: number): unknown => k.box(bw, bh, bd, c, bx, by, bz, [0, turn, 0], [x, y, z]);
    put(this.sky, w, h, 0.01, '#ffffff', 0, 0, 0.012);
    for (const s of [-1, 1]) { put(this.kit, 0.08, h + 0.16, 0.1, color, s * (w / 2 + 0.04), 0, 0.05); put(this.kit, w + 0.16, 0.08, 0.1, color, 0, s * (h / 2 + 0.04), 0.05); }
    for (let i = 1; i <= bars; i++) put(this.kit, 0.018, h, 0.018, '#4b4a48', -w / 2 + (w * i) / (bars + 1), 0, 0.045);
    put(this.kit, 0.05, h, 0.04, color, 0, 0, 0.04);
  }

  private ring(x0: number, z0: number, x1: number, z1: number): number[] {
    return [this.world(x0, z0), this.world(x1, z0), this.world(x1, z1), this.world(x0, z1)].flat();
  }
  /** Room walls and the building's own outline, both open at the door. */
  private walls(): Wall[] {
    const { w, d, door, doorW, b } = this.plan;
    const [l, r] = [door - doorW / 2 - 0.06, door + doorW / 2 + 0.06];
    const lines: [number, number, number, number][] = [[-w / 2, 0, -w / 2, -d], [w / 2, 0, w / 2, -d], [-w / 2, -d, w / 2, -d], [-w / 2, 0, l, 0], [r, 0, w / 2, 0]];
    for (let i = 0; i < b.pts.length; i += 2) {
      const [[ax, az], [bx, bz]] = [this.local(b.pts[i], b.pts[i + 1]), this.local(b.pts[(i + 2) % b.pts.length], b.pts[(i + 3) % b.pts.length])];
      const at = (x: number): number => (x - ax) / (bx - ax);
      const cuts = Math.abs(bx - ax) < 0.05 ? [] : [at(l), at(r)].sort((p, q) => p - q);
      const inWay = (t: number): boolean => { const z = az + (bz - az) * t; return z > -0.4 && z < 9; };
      if (cuts.length && cuts[1] > 0 && cuts[0] < 1 && inWay(Math.min(1, Math.max(0, (cuts[0] + cuts[1]) / 2)))) {
        if (cuts[0] > 0) lines.push([ax, az, ax + (bx - ax) * cuts[0], az + (bz - az) * cuts[0]]);
        if (cuts[1] < 1) lines.push([ax + (bx - ax) * cuts[1], az + (bz - az) * cuts[1], bx, bz]);
      } else lines.push([ax, az, bx, bz]);
    }
    return lines.map(([ax, az, bx, bz]) => { const [p, q] = [this.world(ax, az), this.world(bx, bz)]; return { x0: p[0], z0: p[1], x1: q[0], z1: q[1], r: 0.06 }; });
  }
  private doorway(type: 'wide' | 'single' | 'double'): void {
    const { door, doorW, doorH, y } = this.plan;
    const { world, city } = this.play;
    const [gx, gz] = this.world(door, 1.1);
    const rise = y - world.ground(gx, gz);
    if (rise > 0.16 && !city.custom.has(this.plan.b.index)) {
      const n = Math.ceil(rise / 0.17);
      for (let i = 0; i < n; i++) this.kit.box(doorW + 0.5, 0.8, 0.3, '#a39b8c', door, (-rise * (i + 0.5)) / n - 0.4, 0.35 + i * 0.3);
      this.undo.push(world.raise({ pts: this.ring(door - doorW / 2 - 0.25, 0.2, door + doorW / 2 + 0.25, 0.2 + n * 0.3), y: (x, z) => y - (rise * Math.min(1, Math.max(0, this.local(x, z)[1] - 0.2) / (n * 0.3))) }));
    }
    if (city.custom.has(this.plan.b.index)) return;
    const trim = type === 'wide' ? '#8d9296' : this.style.trim;
    for (const s of [-1, 1]) this.kit.box(0.1, doorH, 0.3, trim, door + s * (doorW / 2 + 0.02), doorH / 2, 0.1);
    this.kit.box(doorW + 0.14, 0.1, 0.3, trim, door, doorH + 0.03, 0.1).box(doorW, 0.03, 0.34, '#6b655b', door, 0, 0.12);
    if (type === 'wide') {
      this.kit.box(doorW + 0.24, 0.32, 0.3, '#7d8488', door, doorH + 0.2, 0.36).box(doorW, 0.1, 0.05, '#5f666a', door, doorH - 0.02, 0.24);
      return;
    }
    for (const s of type === 'double' ? [-1, 1] : [-1]) {
      const wide = type === 'double' ? doorW / 2 : doorW;
      const k = new Kit().box(wide - 0.03, doorH - 0.05, 0.045, trim, (-s * wide) / 2, doorH / 2, 0);
      for (const [py, ph] of [[doorH * 0.27, doorH * 0.36], [doorH * 0.72, doorH * 0.36]]) k.box(wide * 0.62, ph, 0.06, '#8a6a48', (-s * wide) / 2, py, 0);
      k.ball(0.03, '#c9a24a', -s * (wide - 0.12), doorH * 0.48, -0.05).ball(0.03, '#c9a24a', -s * (wide - 0.12), doorH * 0.48, 0.05);
      const leaf = this.add(k.whole());
      leaf.position.set(door + (s * doorW) / 2, 0, 0.02);
      this.leaves.push([leaf, s]);
    }
  }
  private line(): void {
    const { w, d, h, door, doorW, doorH } = this.plan;
    const s = this.style;
    const [out, base] = [new Buffer(), new Buffer()];
    const quad = (o: Buffer, p: [number, number, number][], n: [number, number, number], c: string, u: (q: [number, number, number]) => [number, number]): void => {
      const col = new THREE.Color(c);
      const a = p.map((q) => o.vert(...q, ...n, ...u(q), col));
      o.i.push(a[0], a[1], a[2], a[0], a[2], a[3]);
    };
    const wall = (ax: number, az: number, bx: number, bz: number, y0: number, y1: number, n: [number, number, number]): void => {
      const mid = s.dado ? Math.min(y1, Math.max(y0, 1.2)) : y0;
      for (const [lo, hi, c] of [[y0, mid, s.dado], [mid, y1, s.wall]] as [number, number, string][]) if (hi - lo > 0.01) quad(out, [[ax, lo, az], [bx, lo, bz], [bx, hi, bz], [ax, hi, az]], n, c, ([x, y, z]) => [(x + z) / 2.6, y / 2.6]);
    };
    const [L, R] = [-w / 2, w / 2];
    wall(L, 0, L, -d, 0, h, [1, 0, 0]);
    wall(R, -d, R, 0, 0, h, [-1, 0, 0]);
    wall(L, -d, R, -d, 0, h, [0, 0, 1]);
    wall(R, 0, door + doorW / 2, 0, 0, h, [0, 0, -1]);
    wall(door - doorW / 2, 0, L, 0, 0, h, [0, 0, -1]);
    wall(door + doorW / 2, 0, door - doorW / 2, 0, doorH, h, [0, 0, -1]);
    quad(out, [[L, h, 0], [L, h, -d], [R, h, -d], [R, h, 0]], [0, -1, 0], s.ceiling, ([x, , z]) => [x / 2.6, z / 2.6]);
    quad(base, [[L, 0, 0.2], [R, 0, 0.2], [R, 0, -d], [L, 0, -d]], [0, 1, 0], s.tint, ([x, , z]) => [x / 2, z / 2]);
    this.group.add(out.mesh(this.air.lining('plaster')), base.mesh(this.air.lining(s.floor), false));
  }
  /** Frees the room and puts the building back as it was. */
  free(): void {
    for (const m of [...this.close, ...this.glass]) m.dispose();
    this.undo.forEach((u) => u());
    this.people.forEach((h) => h.free());
    scrap(this.group);
    Air.give(this.air);
  }
  update(dt: number, gap: number): void {
    const want = gap < 3.2 || this.play.me.room === this ? 1 : 0;
    if (Math.abs(want - this.swing) > 0.001) {
      this.swing += (want - this.swing) * Math.min(1, dt * 5);
      for (const [leaf, s] of this.leaves) leaf.rotation.y = -s * this.swing * 1.75;
    }
    if (gap < 14 ? !this.near : gap > 17 && this.near) this.detail((this.near = !this.near));
    if (gap > 24) return;
    if (!this.shaded) this.dim();
    this.jobs.shift()?.();
    for (const h of this.people) h.update(dt);
    for (const t of this.ticks) t(dt);
  }
}

/** Opens the rooms around the player and closes the ones left behind. */
export class Rooms {
  readonly live = new Map<number, Room>();
  /** Buildings given a type by hand. */
  readonly force = new Map<number, string>();
  readonly site = new Map<number, Site>();
  readonly lights = [0, 1, 2, 3].map(() => new THREE.PointLight('#ffe2b8', 0, 13, 1.5));
  private kinds = new Map<string, Kind>();
  private extra = new Map<string, Fitter[]>();
  private rules: ((b: Building, place: Place | null) => string | null)[] = [];
  private types = new Map<number, string | null>();
  private plans = new Map<number, Plan | null>();
  private variants = new Map<number, number>();
  private queue: number[] = [];
  private wait = 0;

  constructor(private play: Play) {}

  /** Teaches the game a type of room. */
  add(type: string, kind: Kind): void {
    this.kinds.set(type, kind);
    this.forget();
  }
  private forget(): void {
    this.types.clear();
    this.plans.clear();
    this.variants.clear();
  }
  /** Adds something to every room of a type, after its own fitter. */
  extend(type: string, f: Fitter): void {
    this.extra.set(type, [...(this.extra.get(type) ?? []), f]);
  }
  /** Decides what a building is. The first rule that gives a type wins; without one, a named place uses its category. */
  rule(f: (b: Building, place: Place | null) => string | null): void {
    this.rules.push(f);
    this.forget();
  }
  typeOf(b: Building): string | null {
    let t = this.types.get(b.index);
    if (t !== undefined) return t;
    const place = b.place >= 0 ? this.play.world.raw.places[b.place] : null;
    t = this.force.get(b.index) ?? null;
    for (const f of this.rules) t ??= f(b, place);
    t ??= place?.cat ?? null;
    if (t && !this.kinds.has(t)) t = null;
    this.types.set(b.index, t);
    return t;
  }
  /** Which fitter furnishes a building: named places first, each taking the one its neighbours of the same type use least. */
  variant(b: Building): number {
    if (!this.variants.size) {
      const by = new Map<string, Building[]>();
      for (const o of this.play.world.buildings) { const t = this.typeOf(o); if (t) (by.get(t) ?? by.set(t, []).get(t) as Building[]).push(o); }
      by.forEach((all, t) => {
        const { make, names, quiet } = this.kinds.get(t) as Kind;
        const n = make.length;
        const total = Array.from({ length: n }, () => 0);
        const done = new Map<string, [Building, number][]>();
        const cell = (o: Building, i = 0, j = 0): string => (quiet ? `${Math.floor(o.cx / 90) + i},${Math.floor(o.cz / 90) + j}` : '');
        const by9 = quiet ? [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j] as const)) : ([[0, 0]] as const);
        for (const o of all.sort((p, q) => Number(q.place >= 0) - Number(p.place >= 0) || p.index - q.index)) {
          const cost = total.map((c, v) => c * (quiet ? 0.002 : 0.02) + ((v + o.seed) % n) * 0.001);
          for (const [i, j] of by9) for (const [p, v] of done.get(cell(o, i, j)) ?? []) cost[v] += 40 / (40 + Math.hypot(p.cx - o.cx, p.cz - o.cz)) ** 1.5;
          const v = names?.find(([like]) => o.place >= 0 && like.test(this.play.world.raw.places[o.place].name))?.[1] ?? cost.indexOf(Math.min(...cost));
          total[v]++;
          const home = cell(o);
          done.get(home)?.push([o, v]) ?? done.set(home, [[o, v]]);
          this.variants.set(o.index, v);
        }
      });
    }
    return this.variants.get(b.index) ?? 0;
  }
  /** Where the room of a building would be, or null when it has none. Landmark models use this for their door. */
  plan(b: Building): Plan | null {
    if (b.gone) return null;
    const had = this.plans.get(b.index);
    if (had !== undefined) return had;
    const type = this.typeOf(b);
    const kind = type ? this.kinds.get(type) : undefined;
    const { world } = this.play;
    let plan: Plan | null = null;
    if (type && kind) {
      const site = this.site.get(b.index);
      const box = site ?? fit(b, kind.w ?? 12, kind.d ?? 14, world.around(b.cx, b.cz, Math.max(...b.pts.map((v, i) => Math.abs(v - (i % 2 ? b.cz : b.cx))))).filter((o) => o !== b));
      if (box) {
        const ry = Math.PI - box.face;
        const [s, c] = [Math.sin(ry), Math.cos(ry)];
        let y = -1e9;
        for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const [lx, lz] = [(i / 6 - 0.5) * box.w, (-j / 6) * box.d]; y = Math.max(y, world.ground(box.x + lx * c + lz * s, box.z - lx * s + lz * c)); }
        const h = site?.h ?? Math.min(b.levels > 1 ? 2.95 : 3.6, Math.max(2.5, (site ? b.h : b.y + b.h - y) - 0.3));
        const doorW = site?.doorW ?? Math.min(box.w - 0.4, kind.door === 'wide' ? 3.8 : kind.door === 'double' ? 1.8 : 1.15);
        plan = { b, place: b.place >= 0 ? world.raw.places[b.place] : null, type, seed: b.seed, w: box.w, d: box.d, h, door: 0, doorW, doorH: site?.doorH ?? Math.min(h - 0.15, kind.door === 'wide' ? 2.5 : 2.2), x: box.x, z: box.z, y: site?.y ?? y + 0.1, ry };
      }
    }
    this.plans.set(b.index, plan);
    return plan;
  }
  /** Works out a building's room again after its front side has changed. */
  replan(b: Building): Plan | null {
    this.plans.delete(b.index);
    return this.plan(b);
  }
  isOpen(b: Building): boolean {
    const hours = this.kinds.get(this.typeOf(b) ?? '')?.hours;
    const h = this.play.hour;
    return !hours || (h >= hours[0] && h < hours[1]) || h + 24 < hours[1];
  }
  /** The hours a building's room is open; null when anybody can come at any time. */
  hours(b: Building): readonly [number, number] | null {
    return this.kinds.get(this.typeOf(b) ?? '')?.hours ?? null;
  }
  private scan(): void {
    const { me, world, light } = this.play;
    let calm = 0;
    const near = world.around(me.x, me.z, 50).map((b) => ({ b, d: this.gap(b) })).filter(({ b, d }) => d < 46 && this.plan(b) && this.isOpen(b)).sort((p, q) => p.d - q.d).filter(({ b }) => !this.kinds.get(this.typeOf(b) ?? '')?.quiet || calm++ < 5);
    const keep = new Set(near.slice(0, 18).map(({ b }) => b.index));
    if (!this.play.busy) this.live.forEach((room, i) => {
      if (room === me.room || (keep.has(i) && this.gap(room.plan.b) < 60)) return;
      room.free();
      this.live.delete(i);
    });
    this.queue = near.slice(0, 14).map(({ b }) => b.index).filter((i) => !this.live.has(i));
    const lamps = [...this.live.values()].flatMap((room) => room.lamps.map((v) => ({ v, room, d: Math.hypot(v.x - me.x, v.z - me.z) + (room === me.room ? 0 : 200) }))).sort((p, q) => p.d - q.d);
    this.lights.forEach((l, i) => {
      const on = lamps[i];
      if (!on) { l.intensity = 0; return; }
      l.position.set(on.v.x, on.v.y, on.v.z);
      l.intensity = on.v.w * (on.room === me.room ? 0.55 + (1 - light) * 0.75 : (1 - light) * 1.1);
    });
  }
  private gap(b: Building): number {
    const { me } = this.play;
    const p = this.plan(b);
    return p ? Math.hypot(p.x - me.x, p.z - me.z) : Math.hypot(b.cx - me.x, b.cz - me.z);
  }
  /** Builds one room right now, for tests and for scenes that need it. */
  open(b: Building): Room | null {
    const had = this.live.get(b.index);
    if (had) return had;
    const plan = this.plan(b);
    const kind = plan && this.kinds.get(plan.type);
    if (!plan || !kind) return null;
    const room = new Room(this.play, plan, kind, this.variant(b), this.extra.get(plan.type) ?? []);
    this.live.set(b.index, room);
    return room;
  }
  update(dt: number): void {
    const { me } = this.play;
    outdoors.value = this.play.light;
    if ((this.wait -= dt) < 0) { this.wait = 0.35; this.scan(); }
    const next = this.queue.shift();
    if (next !== undefined) this.open(this.play.world.buildings[next]);
    let now: Room | null = null;
    if (!me.ride && !me.carrier) this.live.forEach((room) => { if (Math.abs(me.y - room.plan.y) < 1.2 && room.inside(me.x, me.z, room === me.room ? 0.3 : -0.25)) now ??= room; });
    if (now !== me.room) {
      me.room?.outside.forEach((o) => { o.visible = true; });
      (now as Room | null)?.outside.forEach((o) => { o.visible = false; });
      me.room = now;
      this.wait = 0;
    }
    this.live.forEach((room) => room.update(dt, this.gap(room.plan.b)));
  }
  /** Cuts away everything between the camera and the room the player is in, other rooms included. */
  clip(eye: THREE.Vector3): void {
    this.planes(eye);
    const mid = new THREE.Vector3();
    this.live.forEach((o) => {
      const [x, z] = o.world(0, -o.plan.d / 2);
      mid.set(x, o.plan.y + 1, z);
      o.group.visible = o === this.play.me.room || CLIP.every((p) => p.distanceToPoint(mid) >= 0);
    });
  }
  private planes(eye: THREE.Vector3): void {
    const { me } = this.play;
    const room = me.room;
    for (const p of CLIP) p.constant = 1e6;
    if (!room) return;
    const { w, d, h, y, ry } = room.plan;
    const [[ex, ez], [px, pz]] = [room.local(eye.x, eye.z), room.local(me.x, me.z)];
    const cut = (i: number, nx: number, nz: number, edge: number, own: number): void => {
      const [s, c] = [Math.sin(ry), Math.cos(ry)];
      const [wx, wz] = [nx * c + nz * s, -nx * s + nz * c];
      const [ox, oz] = room.world(nx ? -nx * (edge - Math.min(0.55, Math.max(-0.12, own - 0.45))) : 0, nz ? -nz * (edge - Math.min(0.55, Math.max(-0.12, own - 0.45))) : 0);
      CLIP[i].normal.set(wx, 0, wz);
      CLIP[i].constant = -(wx * ox + wz * oz);
    };
    if (ex > w / 2) cut(0, -1, 0, w / 2, w / 2 - px);
    else if (ex < -w / 2) cut(0, 1, 0, w / 2, w / 2 + px);
    if (ez > 0) cut(1, 0, -1, 0, -pz);
    else if (ez < -d) cut(1, 0, 1, d, d + pz);
    CLIP[2].normal.set(0, -1, 0);
    CLIP[2].constant = y + h + 0.06;
  }
}
