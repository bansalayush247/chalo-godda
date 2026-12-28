import * as THREE from 'three';
import { board, canvas, texture } from '../city';
import { CLIP, glow, Kit, type V3 } from '../models';
import type { Play, Stop } from '../play';
import type { Dispatcher, Train } from './dispatch';
import type { P3, Tracks } from './line';

const at: P3 = { x: 0, y: 0, z: 0 };
const [RED, AMBER, GREEN] = [0, 1, 2];
const COLORS = ['#ff2b1c', '#ffb020', '#35e06a'];

interface Signal { lamps: THREE.Mesh[]; show: (d: Dispatcher) => number }

/** Signals, buffer stops, the signal cabin and the gated crossing. */
export class Yard {
  /** 0 open, 1 closed. */
  gate = 0;
  private booms: THREE.Object3D[] = [];
  private flash: THREE.Mesh | null = null;
  private stops: Stop[] = [];
  private unblock: (() => void) | null = null;
  private signals: Signal[] = [];
  private cross = { s: 0, x: 0, y: 0, z: 0, ux: 1, uz: 0, half: 3 };
  private tick = 0;
  /** Where the road crosses the line. */
  get spot(): { x: number; z: number } { return this.cross; }

  constructor(private play: Play, private tracks: Tracks, private along: (way: number, z: number) => number) {
    this.buffers();
    this.lights();
    this.cabin();
    this.crossing();
  }

  private buffers(): void {
    const { world, scene, city } = this.play;
    for (const m of world.raw.marks.filter((q) => q.kind === 'buffer_stop')) {
      const [x, z] = m.pts;
      let [turn, y, gap] = [0, world.ground(x, z) + 0.3, 6];
      for (const w of this.tracks.drawn) for (const end of [0, w.len]) {
        w.at(end, at);
        const d = Math.hypot(at.x - x, at.z - z);
        if (d < gap) [gap, turn, y] = [d, -w.dir(end ? w.len - 3 : 1) + (end ? 0 : Math.PI), at.y];
      }
      const k = new Kit();
      const put = (w: number, h: number, d: number, c: string, a: number, b: number, e: number, tilt = 0): void => { k.box(w, h, d, c, 0, 0, 0, [tilt, turn, 0], [x + a * Math.cos(turn) + e * Math.sin(turn), y + b, z - a * Math.sin(turn) + e * Math.cos(turn)]); };
      for (const s of [-0.84, 0.84]) { put(0.14, 1.5, 0.14, '#5b4a3f', s, 0.55, 0.4); put(0.12, 1.9, 0.12, '#5b4a3f', s, 0.45, 1.1, 0.75); }
      for (let i = 0; i < 6; i++) put(0.46, 0.42, 0.22, i % 2 ? '#f2efe6' : '#c22a20', -1.15 + i * 0.46, 1.08, 0.3);
      put(0.4, 0.3, 0.1, '#c22a20', 0, 1.5, 0.3);
      k.add(new THREE.ConeGeometry(2.4, 1.3, 9), '#8d7a5c', 0, 0, 0, undefined, [x - Math.sin(turn) * 2.6, y - 0.1, z - Math.cos(turn) * 2.6]);
      const mesh = k.mesh();
      scene.add(mesh);
      city.streamed.push({ x, z, far: 400, o: mesh });
      world.block([{ x0: x - Math.cos(turn), z0: z + Math.sin(turn), x1: x + Math.cos(turn), z1: z - Math.sin(turn), r: 0.5 }]);
    }
  }

  /** face: which way the lamps look, 1 south (for arriving trains) or -1 north. side: metres to the right of north. */
  private signal(way: number, z: number, side: number, look: 1 | -1, show: Signal['show']): void {
    const { scene, city, world } = this.play;
    const w = this.tracks.ways[way];
    const s = this.along(way, z);
    w.at(s, at);
    const h = w.dir(s);
    const [x, y, zz] = [at.x + Math.cos(h) * side, at.y, at.z + Math.sin(h) * side];
    const turn = -h + (look > 0 ? 0 : Math.PI);
    const k = new Kit().cyl(0.09, 0.12, 5.2, '#c9cdd0', 0, 2.3, 0, 10).box(0.6, 0.6, 0.6, '#b9b3a6', 0, -0.3, 0).box(0.5, 1.35, 0.16, '#141516', 0, 5.2, 0).box(0.34, 0.3, 0.05, '#f2efe6', 0, 3.6, 0.12).box(0.24, 0.05, 0.02, '#1b1b1c', 0, 3.6, 0.155);
    for (let i = 0; i < 3; i++) k.cyl(0.13, 0.13, 0.2, '#141516', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [0, 5.62 - i * 0.42, 0.14]).cyl(0.09, 0.09, 0.02, '#3a3d3f', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [0, 5.62 - i * 0.42, 0.22]);
    for (let i = 0; i < 9; i++) k.box(0.36, 0.025, 0.025, '#8e9396', 0, 0.5 + i * 0.42, -0.16);
    for (const e of [-0.17, 0.17]) k.box(0.025, 4.1, 0.025, '#8e9396', e, 2.2, -0.16);
    const post = k.mesh();
    post.position.set(x, y, zz);
    post.rotation.y = turn;
    const order = [GREEN, AMBER, RED];
    const lamps = order.map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshBasicMaterial({ color: COLORS[c] })); m.position.set(0, 5.62 - i * 0.42, 0.2); m.visible = false; post.add(m); return m; });
    scene.add(post);
    city.streamed.push({ x, z: zz, far: 900, o: post });
    world.block([{ x0: x, z0: zz, x1: x, z1: zz, r: 0.2 }]);
    this.signals.push({ lamps: [lamps[2], lamps[1], lamps[0]], show });
  }
  private lights(): void {
    const [home, distant] = [this.along(1, 985), this.along(1, 1990)];
    const came = (d: Dispatcher, s: number): Train | undefined => d.trains.find((t) => t.phase === 'coming' && t.s < s);
    this.signal(1, 985, -2.6, 1, (d) => (came(d, home) ? AMBER : RED));
    this.signal(1, 1990, -2.6, 1, (d) => (came(d, distant) ? GREEN : AMBER));
    for (const [way, z, side] of [[0, 326, 2.5], [1, 378, 2.35], [2, 378, 2.4]] as [number, number, number][]) {
      const s = this.along(way, z);
      this.signal(way, z, side, -1, (d) => (d.trains.some((t) => t.face === way && t.phase === 'leaving' && t.since > 1.5 && t.s - t.len > s) ? GREEN : RED));
    }
  }

  private cabin(): void {
    const { world, scene, city } = this.play;
    const mark = world.raw.marks.find((m) => m.kind === 'signalbox');
    if (!mark) return;
    const q = mark.pts;
    const [x, z] = [(q[0] + q[4]) / 2, (q[1] + q[5]) / 2];
    const old = world.buildingAt(x, z);
    const [L, D] = [Math.hypot(q[2] - q[0], q[3] - q[1]), Math.hypot(q[4] - q[2], q[5] - q[3])];
    const turn = -Math.atan2(q[3] - q[1], q[2] - q[0]);
    const y = Math.max(world.ground(q[0], q[1]), world.ground(q[4], q[5])) - 0.1;
    const k = new Kit().box(L, 3.4, D, '#e2c9a0', 0, 1.7, 0).box(L + 0.1, 0.7, D + 0.1, '#8a4a38', 0, 0.35, 0).box(L + 0.8, 0.18, D + 0.8, '#b9b3a6', 0, 3.45, 0);
    k.box(L * 0.5, 3, D - 0.6, '#ead9b8', -L * 0.2, 5, 0).box(L * 0.5 + 1.2, 0.2, D + 0.7, '#b9b3a6', -L * 0.2, 6.6, 0).box(L * 0.5 + 0.06, 1.3, D - 0.54, '#22303a', -L * 0.2, 5.5, 0);
    for (let i = 0; i <= 8; i++) k.box(0.12, 1.34, D - 0.48, '#e9e3d2', -L * 0.45 + (L * 0.5 * i) / 8, 5.5, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.box(1.1, 1.2, 0.06, i === 3 ? '#5b4632' : '#2a363d', -L / 2 + 2 + (i * (L - 4)) / 6, 1.95, s * (D / 2 + 0.02)).box(1.3, 0.08, 0.3, '#b9b3a6', -L / 2 + 2 + (i * (L - 4)) / 6, 2.65, s * (D / 2 + 0.1));
    for (let i = 0; i < 18; i++) k.box(0.32, 0.06, 1.1, '#a49d90', L / 2 - 1 - i * 0.32, 0.2 + i * 0.19, D / 2 + 0.7);
    k.box(6.8, 0.06, 0.06, '#c9b23a', 0, 0, 0, [0, 0, -0.535], [L / 2 - 3.8, 2.8, D / 2 + 1.25]).cyl(0.05, 0.05, 6, '#8e9396', L / 2 - 1.2, 6.2, 0, 8).box(1.4, 0.05, 0.05, '#8e9396', L / 2 - 1.2, 8.6, 0);
    const mesh = k.mesh();
    const sign = board('सिग्नल केबिन', 'SIGNAL CABIN', 3, 3.6, 0.8);
    sign.position.set(-L * 0.2, 4.15, -D / 2 - 0.12);
    const both = new THREE.Group().add(mesh, sign);
    both.position.set(x, y, z);
    both.rotation.y = turn;
    if (old) { this.play.rooms.force.set(old.index, '-'); city.replace(old.index, both, 1100); return; }
    scene.add(both);
    city.streamed.push({ x, z, far: 1100, o: both });
    world.block([0, 1, 2, 3].map((i) => ({ x0: q[i * 2], z0: q[i * 2 + 1], x1: q[((i + 1) % 4) * 2], z1: q[((i + 1) % 4) * 2 + 1], r: 0.2 })));
  }

  private crossing(): void {
    const { world, scene, city, stops } = this.play;
    const c = world.raw.crossings.find((q) => q.kind === 'level');
    if (!c) return;
    const way = this.tracks.ways[1];
    const s = way.near(c.x, c.z).s;
    way.at(s, at);
    const road = world.raw.roads[c.road].pts;
    const l = Math.hypot(road[2] - road[0], road[3] - road[1]);
    const [ux, uz] = [(road[2] - road[0]) / l, (road[3] - road[1]) / l];
    const o = { s, x: at.x, y: at.y, z: at.z, ux, uz, half: c.w / 2 + 0.7 };
    this.cross = o;
    /** a metres along the road, b metres to the left of someone walking that way. */
    const pt = (a: number, b: number): [number, number] => [o.x + ux * a + uz * b, o.z + uz * a - ux * b];
    const turn = -Math.atan2(ux, -uz);
    const k = new Kit();
    const put = (w: number, h: number, d: number, color: string, a: number, b: number, up: number, tilt: V3 = [0, 0, 0]): void => { const [x, z] = pt(a, b); k.box(w, h, d, color, 0, 0, 0, [tilt[0], turn + tilt[1], tilt[2]], [x, up, z]); };
    const low = (a: number): number => world.ground(...pt(a, 0)) + 0.13;
    put(o.half * 2, 0.24, 1.5, '#8d877b', 0, 0, o.y - 0.13);
    for (const e of [-1, 1]) {
      put(o.half * 2, 0.24, 1.7, '#8d877b', e * 1.74, 0, o.y - 0.13);
      const [a, b] = [o.y - 0.02, low(e * 6)];
      put(o.half * 2, 0.2, Math.hypot(3.6, a - b), '#6d6a66', e * 4.3, 0, (a + b) / 2 - 0.1, [e * Math.atan2(a - b, 3.6), 0, 0]);
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) put(0.2, 0.9, 0.2, i % 2 ? '#f2efe6' : '#1b1b1c', e * (3 + i * 1.1), q * (o.half + 0.35), o.y + 0.1);
    }
    const height = (d: number): number => { const e = Math.abs(d) - 2.6; const a = o.y - 0.02; return e < 0 ? a : a + (low(Math.sign(d) * 6) - a) * Math.min(1, e / 3.5); };
    world.raise({ pts: [...pt(-6.1, -o.half), ...pt(-6.1, o.half), ...pt(6.1, o.half), ...pt(6.1, -o.half)], road: true, y: (x, z) => height((x - o.x) * ux + (z - o.z) * uz) - 0.1 });
    for (const e of [-1, 1]) {
      const [x, z] = pt(e * 6.4, -e * (o.half + 0.5));
      const y = world.ground(x, z);
      k.box(0.42, 1.25, 0.42, '#e8c22c', 0, y + 0.6, 0, undefined, [x, 0, z]);
      const long = o.half * 2 + 1;
      const arm = new Kit();
      for (let i = 0; i < 7; i++) arm.box((long / 7), 0.11, 0.09, i % 2 ? '#f2efe6' : '#c9281f', (i + 0.5) * (long / 7), 0, 0);
      arm.box(0.9, 0.4, 0.3, '#4b4f52', -0.6, 0, 0).cyl(0.12, 0.12, 0.05, '#c9281f', 0, 0, 0, 12, [Math.PI / 2, 0, 0], [long * 0.5, 0.2, 0]);
      for (let i = 1; i < 7; i++) arm.box(0.02, 0.5, 0.02, '#8e9396', (i * long) / 7, -0.28, 0);
      const boom = new THREE.Group().add(arm.mesh());
      boom.position.set(x, y + 1.12, z);
      boom.rotation.order = 'YXZ';
      const [tx, tz] = pt(e * 6.4, e * (o.half + 0.5));
      boom.rotation.y = -Math.atan2(tz - z, tx - x);
      scene.add(boom);
      city.streamed.push({ x, z, far: 700, o: boom });
      this.booms.push(boom);
      const [sx, sz] = pt(e * 7.4, e * (o.half + 0.9));
      const sy = world.ground(sx, sz);
      k.cyl(0.06, 0.07, 3.1, '#f2efe6', sx, sy + 1.5, sz, 8).box(0.76, 0.3, 0.1, '#1b1b1c', 0, 0, 0, [0, turn, 0], [sx, sy + 2.5, sz]);
      const stop = board('रुकिए, देखिए', 'STOP, LOOK', 1, 1.5, 0.55);
      stop.position.set(sx, sy + 3, sz);
      stop.rotation.y = turn + (e > 0 ? Math.PI : 0);
      scene.add(stop);
      city.streamed.push({ x: sx, z: sz, far: 250, o: stop });
      const [px, pz] = pt(e * 6.9, -e * 1.6);
      const gate: Stop = { x: px, z: pz, r: 1, on: false };
      stops.add(gate);
      this.stops.push(gate);
    }
    const [hx, hz] = pt(11, o.half + 5.5);
    const hy = world.ground(hx, hz);
    const turned = (w: number, h: number, d: number, color: string, a: number, up: number, b: number): void => { k.box(w, h, d, color, a, up, b, [0, turn, 0], [hx, hy, hz]); };
    turned(3.6, 2.9, 3.2, '#ead9a8', 0, 1.35, 0);
    turned(3.7, 0.7, 3.3, '#8a4a38', 0, 0.3, 0);
    turned(4.4, 0.16, 4, '#b9b3a6', 0, 2.86, 0);
    turned(0.06, 2, 0.95, '#3f5d4a', -1.82, 1.05, 0.5);
    turned(0.06, 0.9, 0.9, '#22303a', -1.82, 1.6, -0.9);
    turned(1, 0.9, 0.06, '#22303a', 0, 1.6, 1.62);
    turned(1.4, 0.08, 0.5, '#8a6a48', -2.4, 0.42, -1.4);
    world.block([[-1.8, -1.6, 1.8, -1.6], [1.8, -1.6, 1.8, 1.6], [1.8, 1.6, -1.8, 1.6], [-1.8, 1.6, -1.8, -1.6]].map(([a, b, c2, d]) => { const f = (p: number, q: number): [number, number] => [hx + p * Math.cos(turn) + q * Math.sin(turn), hz - p * Math.sin(turn) + q * Math.cos(turn)]; const [p0, p1] = [f(a, b), f(c2, d)]; return { x0: p0[0], z0: p0[1], x1: p1[0], z1: p1[1], r: 0.1 }; }));
    const mesh = k.mesh();
    const red = new Kit();
    for (const e of [-1, 1]) { const [sx, sz] = pt(e * 7.4, e * (o.half + 0.9)); const sy = world.ground(sx, sz) + 2.5; for (const q of [-0.2, 0.2]) for (const f of [-1, 1]) red.ball(0.09, '#ff2b1c', 0, 0, 0).last((g) => g.translate(sx + q * Math.cos(turn) + f * 0.06 * Math.sin(turn), sy, sz - q * Math.sin(turn) + f * 0.06 * Math.cos(turn))); }
    this.flash = red.mesh(glow);
    this.flash.visible = false;
    scene.add(mesh, this.flash);
    city.streamed.push({ x: o.x, z: o.z, far: 900, o: mesh });
  }
  /** Is a train so close to the gate that the road must be shut? */
  private due(d: Dispatcher): boolean {
    const { s } = this.cross;
    return d.trains.some((t) => {
      if (t.phase === 'at' || !d.seen(t)) return false;
      const [head, tail] = t.phase === 'coming' ? [s - t.s, s - t.s + t.len] : [t.s - t.len - s, t.s - s];
      return tail > -14 && head < Math.max(260, t.v * 14);
    });
  }
  update(dt: number, d: Dispatcher): void {
    const { me, world, time } = this.play;
    const close = this.due(d);
    this.gate = Math.min(1, Math.max(0, this.gate + (close ? dt : -dt) / 4));
    this.stops.forEach((s) => { s.on = close || this.gate > 0.5; });
    const { x, z, ux, uz, half } = this.cross;
    const shut = this.gate > 0.55;
    if (shut && !this.unblock) this.unblock = world.block([-1, 1].map((e) => ({ x0: x + ux * e * 6.4 + uz * half, z0: z + uz * e * 6.4 - ux * half, x1: x + ux * e * 6.4 - uz * half, z1: z + uz * e * 6.4 + ux * half, r: 0.12 })));
    if (!shut && this.unblock) { this.unblock(); this.unblock = null; }
    if (Math.abs(me.x - x) + Math.abs(me.z - z) < 900) {
      for (const b of this.booms) b.rotation.z = (1 - this.gate) * 1.4;
      if (this.flash) this.flash.visible = (close || this.gate > 0.1) && time % 1 < 0.55;
      if (close && this.gate < 1 && Math.hypot(me.x - x, me.z - z) < 70 && Math.floor(time * 3) !== this.tick) { this.tick = Math.floor(time * 3); this.play.tone([this.tick % 2 ? 820 : 640], 0.16, 0.03); }
    }
    for (const s of this.signals) { const c = s.show(d); s.lamps.forEach((l, i) => { l.visible = i === c; }); }
  }
}

/** Soft pools of light that lamps throw on the ground at night. */
export function pools(play: Play, lamps: P3[], top: (z: number) => number): THREE.Mesh {
  const [c, g] = canvas(128, 128);
  const fade = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  fade.addColorStop(0, 'rgba(255,226,170,.42)');
  fade.addColorStop(0.5, 'rgba(255,214,150,.2)');
  fade.addColorStop(1, 'rgba(255,205,140,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 128, 128);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texture(c, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: CLIP, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), lamps.length);
  const m = new THREE.Matrix4();
  lamps.forEach((l, i) => { const wide = l.y - top(l.z) > 4 ? 21 : 13; mesh.setMatrixAt(i, m.makeScale(wide, 1, wide).setPosition(l.x, top(l.z) + 0.05, l.z)); });
  mesh.computeBoundingSphere();
  mesh.visible = false;
  play.scene.add(mesh);
  return mesh;
}
