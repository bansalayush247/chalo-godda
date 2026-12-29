import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { CLIP, glow, Human, Kit, paint, type Act, type Look, type Pose, type V3 } from '../models';
import type { Play } from '../play';
import type { Building } from '../world';

export type P2 = [number, number];
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

const night = { value: 0 };
export const lit = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: CLIP });
lit.onBeforeCompile = (s) => {
  s.uniforms.uNight = night;
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vec3(1.0, 0.84, 0.62) * uNight;');
};
const boards = new Set<THREE.MeshLambertMaterial>();
/** Follows the evening: walls and signs begin to glow as daylight goes. */
export function dusk(light: number): void {
  night.value = Math.max(0, 0.4 - light) * 0.44;
  boards.forEach((m) => { m.emissiveIntensity = Math.max(0, 0.4 - light) * 1.25; });
}

export interface Soul { x: number; z: number; turn?: number; seed: number; look?: Partial<Look>; pose?: Pose; seatY?: number; act?: Act; way?: P2[]; pace?: number; hold?: () => THREE.Object3D }

/** A spot in the world with its own coordinates: x to the right, z towards the viewer, y up from its floor. */
export class Frame {
  readonly group = new THREE.Group();
  readonly kit = new Kit();
  readonly bulbs = [new Kit(), new Kit()];
  readonly souls: Soul[] = [];
  readonly bare: [number, number, number, number][] = [];
  readonly ticks: ((dt: number) => void)[] = [];
  readonly people: { human: Human; soul: Soul; leg: number }[] = [];
  private strings: THREE.Object3D[] = [];
  private count = 0;
  material: THREE.Material = lit;

  constructor(readonly play: Play, readonly x: number, readonly y: number, readonly z: number, readonly ry: number) {
    this.group.position.set(x, y, z);
    this.group.rotation.y = ry;
  }
  world(x: number, z: number): P2 {
    const [s, c] = [Math.sin(this.ry), Math.cos(this.ry)];
    return [this.x + x * c + z * s, this.z - x * s + z * c];
  }
  local(wx: number, wz: number): P2 {
    const [s, c, x, z] = [Math.sin(this.ry), Math.cos(this.ry), wx - this.x, wz - this.z];
    return [x * c - z * s, x * s + z * c];
  }
  /** Height of the ground at a spot, measured from this floor. */
  low(x: number, z: number): number {
    return this.play.world.ground(...this.world(x, z)) - this.y;
  }
  /** An invisible line nobody passes; top limits it to things of that height. */
  fence(line: P2[], r = 0.08, top?: number): this {
    const p = line.map(([x, z]) => this.world(x, z));
    this.play.world.block(p.slice(1).map((q, i) => ({ x0: p[i][0], z0: p[i][1], x1: q[0], z1: q[1], r, ...(top === undefined ? {} : { y0: this.y - 3, y1: this.y + top }) })));
    return this;
  }
  /** A solid block seen from above. */
  solid(x0: number, z0: number, x1: number, z1: number, top?: number): this {
    const r = Math.min(0.1, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2);
    const [a, b, c, d] = [Math.min(x0, x1) + r, Math.min(z0, z1) + r, Math.max(x0, x1) - r, Math.max(z0, z1) - r];
    return this.fence([[a, b], [c, b], [c, d], [a, d], [a, b]], r, top);
  }
  post(x: number, z: number, r: number, top?: number): this {
    return this.fence([[x, z], [x + 0.001, z]], r, top);
  }
  /** A floor to stand on, flat or sloping, in this frame's coordinates. */
  deck(line: P2[], y: number | ((x: number, z: number) => number), solid?: boolean): this {
    this.play.world.raise({ solid, pts: line.flatMap(([x, z]) => this.world(x, z)), y: typeof y === 'number' ? () => this.y + y : (wx, wz) => this.y + y(...this.local(wx, wz)) });
    return this;
  }
  /** Steps going down towards the viewer from height top at z0 to the ground. Gives the depth used. */
  stairs(x0: number, x1: number, z0: number, color: string, edge = color, top = 0, tread = 0.32): number {
    const mid = (x0 + x1) / 2;
    let n = Math.max(1, Math.round((top - this.low(mid, z0 + 1)) / 0.165));
    const rise = top - Math.min(this.low(x0, z0 + n * tread), this.low(x1, z0 + n * tread));
    n = Math.max(1, Math.round(rise / 0.165));
    for (let i = 0; i < n; i++) {
      const y = top - (rise * (i + 1)) / (n + 1);
      this.kit.box(x1 - x0, rise + 0.5, tread, i % 2 ? color : edge, mid, y - (rise + 0.5) / 2, z0 + (i + 0.5) * tread);
    }
    const deep = n * tread;
    return this.deck([[x0, z0 - 0.02], [x1, z0 - 0.02], [x1, z0 + deep], [x0, z0 + deep]], (_, z) => top - rise * Math.min(1, Math.max(0, (z - z0 + tread * 0.5) / (deep + tread * 0.5)))) && deep;
  }
  /** Coloured bulbs along a line, hanging down by sag between its points. */
  string(pts: V3[], colors: string[], gap = 0.42, sag = 0, size = 0.065): this {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / gap));
      for (let k = 0; k < m; k++) {
        const t = k / m;
        const c = this.count++;
        this.bulbs[c % 2].add(new THREE.OctahedronGeometry(size), colors[c % colors.length], a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t);
      }
    }
    return this;
  }
  /** A glowing part that is only seen after dark. */
  lamp(x: number, y: number, z: number, r = 0.09, color = '#ffe9b8'): this {
    this.bulbs[0].ball(r, color, x, y, z, undefined, 6);
    return this;
  }
  /** A painted board or lettering on a flat panel. clear leaves everything unpainted see-through. */
  sign(w: number, h: number, x: number, y: number, z: number, draw: Draw, ry = 0, px = 512, clear = false): THREE.Mesh {
    const [c, g] = canvas(px, Math.max(16, Math.round((px * h) / w)));
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    draw(g, c.width, c.height);
    const map = texture(c, false);
    const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0, clippingPlanes: CLIP, transparent: clear, depthWrite: !clear, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.userData.own = true;
    boards.add(m);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.y = ry;
    this.group.add(o);
    return o;
  }
  /** Merges everything made so far into one mesh. */
  build(): THREE.Group {
    if (this.kit.size) this.group.add(this.kit.mesh(this.material));
    this.strings = this.bulbs.filter((k) => k.size).map((k) => k.mesh(glow));
    this.strings.forEach((s) => { s.visible = false; this.group.add(s); });
    this.group.userData.people = () => this.people.length;
    return this.group;
  }
  /** Shows it without a building of its own. */
  place(name: string, far = 700): void {
    this.build();
    this.group.name = name;
    this.play.scene.add(this.group);
    this.play.city.roofs.add(this.group);
    this.play.city.streamed.push({ x: this.x, z: this.z, far, o: this.group });
  }
  /** Lights on or off, and a slow chase when there are two strings. */
  shine(on: boolean, time: number): void {
    const beat = Math.floor(time / 0.7) % 4;
    this.strings.forEach((s, i) => { s.visible = on && !(this.strings.length > 1 && i > 0 && beat === 3); });
  }
  /** Brings the people of this place when the player is near and frees them after. */
  live(near: boolean, dt: number): void {
    const { play } = this;
    if (!near) {
      if (this.people.length) this.people.splice(0).forEach(({ human }) => { human.object.traverse((o) => { if (o instanceof THREE.Mesh && o.material === paint) o.geometry.dispose(); }); human.free(); });
      return;
    }
    if (!this.people.length)
      for (const soul of this.souls) {
        const human = new Human(soul.seed, soul.look);
        const [x, z] = this.world(...(soul.way?.[0] ?? [soul.x, soul.z]));
        human.object.position.set(x, play.world.level(x, z, this.y + 0.5), z);
        human.object.rotation.y = this.ry + (soul.turn ?? 0);
        if (soul.pose) human.pose(soul.pose, soul.seatY);
        if (soul.act) human.act(soul.act, Infinity);
        if (soul.hold) human.hold(soul.hold());
        play.scene.add(human.object);
        this.people.push({ human, soul, leg: 1 });
      }
    for (const p of this.people) {
      const { human, soul } = p;
      const o = human.object;
      if (soul.way && !play.busy) {
        const [tx, tz] = this.world(...soul.way[p.leg]);
        const [dx, dz] = [tx - o.position.x, tz - o.position.z];
        const d = Math.hypot(dx, dz);
        const me = Math.hypot(play.me.x - o.position.x, play.me.z - o.position.z);
        const v = me < 1 ? 0 : soul.pace ?? 0.8;
        if (d < 0.2) p.leg = (p.leg + 1) % soul.way.length;
        else if (v) {
          o.position.x += (dx / d) * v * dt;
          o.position.z += (dz / d) * v * dt;
          const want = Math.atan2(-dx, -dz);
          o.rotation.y += Math.atan2(Math.sin(want - o.rotation.y), Math.cos(want - o.rotation.y)) * Math.min(1, dt * 5);
          o.position.y = play.world.level(o.position.x, o.position.z, o.position.y + 0.3);
        }
        human.update(dt, d < 0.2 ? 0 : v);
      } else human.update(dt);
    }
  }
}

/** The outside of a real building: walls on its true footprint with the true door left open. */
export class House extends Frame {
  readonly ring: P2[];
  readonly w: number;
  readonly d: number;
  readonly doorW: number;
  readonly doorH: number;
  readonly left: number;
  readonly right: number;
  private leaves: [THREE.Object3D, number][] = [];
  private open = 0;
  yard = 7;

  constructor(play: Play, readonly b: Building, rise = 0) {
    const { rooms, world } = play;
    let plan = rooms.plan(b);
    if (plan && rise) {
      rooms.site.set(b.index, { x: plan.x, z: plan.z, face: Math.PI - plan.ry, w: plan.w, d: plan.d, h: plan.h, y: plan.y + rise, doorW: plan.doorW, doorH: plan.doorH });
      rooms.rule(() => null);
      plan = rooms.plan(b);
    }
    const [p, i, j] = [b.pts, b.front * 2, (b.front * 2 + 2) % b.pts.length];
    const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]);
    const [ux, uz] = [(p[j] - p[i]) / L, (p[j + 1] - p[i + 1]) / L];
    const [mx, mz] = [(p[i] + p[j]) / 2 + uz * 0.2, (p[i + 1] + p[j + 1]) / 2 - ux * 0.2];
    super(play, plan?.x ?? mx, plan?.y ?? world.ground(mx, mz) + 0.1 + rise, plan?.z ?? mz, plan?.ry ?? Math.atan2(-uz, ux));
    this.ring = Array.from({ length: p.length / 2 }, (_, k) => this.local(p[k * 2], p[k * 2 + 1]));
    [this.w, this.d, this.doorW, this.doorH] = [plan?.w ?? L - 0.4, plan?.d ?? 5, plan ? plan.doorW : 0, plan ? plan.doorH : 0];
    [this.left, this.right] = [this.ring[b.front][0], this.ring[(b.front + 1) % this.ring.length][0]];
  }
  /** Each side of the footprint: middle, length and the turn that makes z point outwards. */
  sides(): { x: number; z: number; L: number; ry: number; front: boolean; i: number }[] {
    return this.ring.map(([ax, az], i) => {
      const [bx, bz] = this.ring[(i + 1) % this.ring.length];
      return { x: (ax + bx) / 2, z: (az + bz) / 2, L: Math.hypot(bx - ax, bz - az), ry: Math.atan2(az - bz, bx - ax), front: i === this.b.front, i };
    });
  }
  /** A strip along every side, sticking out of the wall. skip leaves some sides bare. */
  band(y: number, h: number, out: number, color: string, skip: (i: number, front: boolean) => boolean = () => false, gap = false): this {
    for (const s of this.sides()) {
      if (skip(s.i, s.front)) continue;
      const t = 0.12 + out;
      const parts: P2[] = gap && s.front ? [[this.left, -this.doorW / 2 - 0.12], [this.doorW / 2 + 0.12, this.right]] : [];
      if (parts.length) for (const [a, b] of parts) this.kit.box(b - a + out, h, t, color, (a + b) / 2 + (a < 0 ? -out : out) / 2, y + h / 2, 0.2 - 0.12 + t / 2);
      else this.kit.box(s.L + out * 2, h, t, color, 0, y + h / 2, out - t / 2, [0, s.ry, 0], [s.x, 0, s.z]);
    }
    return this;
  }
  /** Walls from the ground to height h, open at the door. */
  walls(h: number, color: string, front = color): this {
    const base = -1.6;
    for (const s of this.sides()) {
      if (!s.front || !this.doorW) { this.kit.box(s.L, h - base, 0.16, s.front ? front : color, 0, (h + base) / 2, -0.08, [0, s.ry, 0], [s.x, 0, s.z]); continue; }
      const half = this.doorW / 2;
      for (const [a, b, lo] of [[this.left, -half, base], [half, this.right, base], [-half, half, this.doorH]]) if (b - a > 0.02) this.kit.box(b - a, h - lo, 0.19, front, (a + b) / 2, (h + lo) / 2, 0.105);
      this.kit.box(this.doorW, 1.5, 0.2, '#8f887b', 0, -0.76, 0.1);
    }
    return this;
  }
  /** A flat roof on the footprint. */
  roof(y: number, thick: number, color: string): this {
    this.kit.prism(this.ring.map(([x, z]): P2 => [x, -z]), thick, color, 0, 0, 0, [-Math.PI / 2, 0, 0], [0, y + thick / 2, 0]);
    return this;
  }
  /** Copies a part onto a side: along runs from its middle, to the right as seen from outside. */
  on(i: number, along: number, y: number, out: number, part: Kit): this {
    const s = this.sides()[i];
    const [sn, cs] = [Math.sin(s.ry), Math.cos(s.ry)];
    this.kit.stamp(part, s.x + along * cs + out * sn, y, s.z - along * sn + out * cs, s.ry);
    return this;
  }
  /** Copies a part along a side at even distances. */
  row(i: number, n: number, y: number, part: Kit, margin = 1, out = 0, skip = 0): this {
    const L = this.sides()[i].L - margin * 2;
    for (let k = 0; k < n; k++) {
      const at = n > 1 ? -L / 2 + (L * k) / (n - 1) : 0;
      if (Math.abs(at) >= skip) this.on(i, at, y, out, part);
    }
    return this;
  }
  /** Frame and two leaves that stand open while the room behind them exists. */
  door(frame: string, leaf: string, make?: (w: number, h: number) => Kit): this {
    if (!this.doorW) return this;
    const [w, h] = [this.doorW, this.doorH];
    for (const s of [-1, 1]) this.kit.box(0.12, h + 0.06, 0.3, frame, s * (w / 2 + 0.04), h / 2, 0.12);
    this.kit.box(w + 0.32, 0.14, 0.32, frame, 0, h + 0.05, 0.12).box(w, 0.04, 0.34, '#6b655b', 0, 0, 0.14);
    for (const s of [-1, 1]) {
      const k = make?.(w / 2, h) ?? new Kit().box(w / 2 - 0.02, h - 0.03, 0.05, leaf, w / 4, h / 2, 0).box(w * 0.32, h * 0.34, 0.07, frame, w / 4, h * 0.28, 0).box(w * 0.32, h * 0.34, 0.07, frame, w / 4, h * 0.72, 0).ball(0.035, '#c9a24a', w / 2 - 0.1, h * 0.48, 0.05);
      const m = k.mesh(lit);
      m.scale.x = -s;
      m.position.set((s * w) / 2, 0, 0.1);
      this.group.add(m);
      this.leaves.push([m, s]);
    }
    return this;
  }
  /** Swings the doors open while the room is there. */
  swing(dt: number): void {
    const want = this.play.rooms.live.has(this.b.index) ? 1 : 0;
    if (Math.abs(want - this.open) < 0.002) return;
    this.open += (want - this.open) * Math.min(1, dt * 4);
    for (const [m, s] of this.leaves) m.rotation.y = -s * this.open * 1.7;
  }
  /** Takes the place of the plain building in the town. */
  finish(far = 900, named = true): void {
    this.build();
    const [xs, zs] = [this.ring.map((p) => p[0]), this.ring.map((p) => p[1])];
    this.bare.push([Math.min(...xs) - 1.6, Math.min(...zs) - 1.2, Math.max(...xs) + 1.6, Math.max(...zs) + this.yard]);
    this.play.city.replace(this.b.index, this.group, far);
    const place = this.play.world.raw.places[this.b.place];
    if (place && named) this.play.city.signs.skip.add(place.id);
  }
}

/** Lettering in Hindi above English on one colour. */
export function words(bg: string, fg: string, hi: string, en: string, edge = fg): Draw {
  return (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = edge;
    g.lineWidth = Math.max(3, h * 0.03);
    g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1);
    g.fillStyle = fg;
    const line = (t: string, y: number, size: number): void => { g.font = `700 ${size}px ${FONT}`; g.fillText(t, w / 2, y, w - h * 0.3); };
    if (en) { line(hi, h * 0.4, h * 0.44); line(en, h * 0.79, h * 0.2); } else line(hi, h * 0.54, h * 0.5);
  };
}
/** Writes words along an arc, each turned to follow it. Heights are measured from the top. */
export function along(g: CanvasRenderingContext2D, text: string, size: number, color: string, curve: (x: number) => number, w: number, reach: number): void {
  g.fillStyle = color;
  g.font = `700 ${size}px ${FONT}`;
  const parts = text.split(' ');
  const gap = size * 0.3;
  const sizes = parts.map((p) => g.measureText(p).width);
  const total = sizes.reduce((a, b) => a + b, 0) + gap * (parts.length - 1);
  const s = Math.min(1, reach / total);
  let x = w / 2 - (total * s) / 2;
  parts.forEach((p, i) => {
    const mid = x + (sizes[i] * s) / 2;
    g.save();
    g.translate(mid, curve(mid));
    g.rotate(Math.atan2(curve(mid + 4) - curve(mid - 4), 8));
    g.scale(s, s);
    g.fillText(p, 0, 0);
    g.restore();
    x += (sizes[i] + gap) * s;
  });
}
