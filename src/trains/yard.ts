import * as THREE from 'three';
import { board, canvas, texture } from '../city';
import { box, pierced, wrap, type P2 } from '../civic/parts';
import { CLIP, glow, Kit, type V3 } from '../models';
import type { Play, Stop } from '../play';
import { ground, plaster } from '../street/masonry';
import { Fields, Scene } from '../street/props';
import type { Dispatcher, Train } from './dispatch';
import type { P3, Tracks } from './line';

const at: P3 = { x: 0, y: 0, z: 0 };
const [RED, AMBER, GREEN] = [0, 1, 2];
const COLORS = ['#ff2b1c', '#ffb020', '#35e06a'];

/** Plastered walls round a rectangle from y0 to y1, with modelled windows and doors: [name, metres along the wall, height]. */
function walls(k: Kit, things: Fields, [x0, z0, x1, z1]: [number, number, number, number], y0: number, y1: number, color: string, fit: (L: number, side: number) => [string, number, number][]): void {
  const sizes: Record<string, [number, number]> = { 'window-barred': [1.5, 1.4], 'window-wide': [2.6, 1.3] };
  const ring: P2[] = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
  wrap(k, new Kit(), ring, (q, _, L, i) => {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % 4];
    const ry = Math.atan2(az - bz, bx - ax);
    const holes: P2[][] = [];
    for (const [name, u, y] of fit(L, i)) {
      const size = sizes[name];
      const out = size ? 0 : 0.12;
      if (size) holes.push(box([u - size[0] / 2, y, u + size[0] / 2, y + size[1]]));
      things.put(name, ax + u * Math.cos(ry) + out * Math.sin(ry), y, az - u * Math.sin(ry) + out * Math.cos(ry), ry + Math.PI, size ? '#e9e6da' : '#4d6a58');
    }
    pierced(q, [[0, y0], [L, y0], [L, y1], [0, y1]], holes, color);
  });
}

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
      const stop = new Scene().put('buffer-stop', 0, 0, 0, Math.PI).build(40);
      const heap = new Kit().lathe([[3.1, -1.1], [2.3, -0.55], [1.5, -0.08], [0.7, 0.2], [0, 0.27]], '#b5b2a6', 0, 0, -3, 26).mesh(ground('turf'));
      const all = new THREE.Group().add(stop, heap);
      all.position.set(x, y, z);
      all.rotation.y = turn;
      scene.add(all);
      city.streamed.push({ x, z, far: 500, o: all });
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
    const post = new Scene().put('signal', 0, 0, 0, Math.PI).build(60);
    post.position.set(x, y, zz);
    post.rotation.y = turn;
    const order = [GREEN, AMBER, RED];
    const lamps = order.map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 10).scale(1, 1, 0.35), new THREE.MeshBasicMaterial({ color: COLORS[c], toneMapped: false })); m.position.set(0, 5.62 - i * 0.42, 0.125); m.visible = false; post.add(m); return m; });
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
    const k = new Kit();
    const [things, plain] = [new Fields(60, 44), new Kit()];
    const [wall, band, brick, roof] = ['#c6d3b4', '#ead9a6', '#b0604a', '#a9a398'];
    walls(k, things, [-L / 2, -D / 2, L / 2, D / 2], -0.6, 3.4, wall, (l, i) => {
      if (i % 2) return l > 3 ? [['window-barred', l / 2, 1]] : [];
      const n = Math.max(2, Math.floor((l - 1) / 2.6));
      return Array.from({ length: n }, (_, q): [string, number, number] => { const u = (l * (q + 0.5)) / n; return q === Math.floor(n / 2) ? ['steel-door', u, 0.05] : ['window-barred', u, 1]; });
    });
    k.box(L + 0.1, 0.9, D + 0.1, brick, 0, -0.05, 0).box(L + 0.9, 0.16, D + 0.9, roof, 0, 3.46, 0).box(L + 0.94, 0.24, D + 0.94, band, 0, 3.36, 0);
    const [u0, u1] = [-L * 0.45, L * 0.05];
    walls(k, things, [u0, -D / 2 + 0.3, u1, D / 2 - 0.3], 3.5, 6.5, wall, (l) => { const n = Math.floor(l / 2.75); return Array.from({ length: n }, (_, q): [string, number, number] => ['window-wide', (l * (q + 0.5)) / n, 4.75]); });
    k.box(u1 - u0 + 1.3, 0.18, D + 0.8, roof, (u0 + u1) / 2, 6.6, 0).box(u1 - u0 + 1.34, 0.3, D + 0.84, band, (u0 + u1) / 2, 6.5, 0);
    for (let i = 0; i < 18; i++) k.box(0.34, 0.19 * (i + 1) + 0.5, 1.1, '#b5aea0', L / 2 - 1 - i * 0.32, 0.095 * (i + 1) - 0.25, D / 2 + 0.7);
    for (let i = 0; i < 5; i++) things.put('handrail', L / 2 - 1.5 - i * 1.15, 0.5 + i * 0.68, D / 2 + 1.2, Math.PI / 2, '', [1, 1, 1.35], 0.535);
    things.put('airunit', u0 + 1.2, 3.75, D / 2 - 0.3, Math.PI);
    things.put('pipe', -L / 2 + 0.5, 0.2, -D / 2, 0, '#d9d6cb');
    plain.cyl(0.05, 0.05, 6, '#8e9396', L / 2 - 1.2, 6.2, 0, 10).box(1.4, 0.05, 0.05, '#8e9396', L / 2 - 1.2, 8.6, 0).box(0.9, 0.04, 0.04, '#8e9396', L / 2 - 1.2, 8.9, 0);
    const sign = board('सिग्नल केबिन', 'SIGNAL CABIN', 3, 3.6, 0.8);
    sign.position.set(-L * 0.2, 4.12, -D / 2 + 0.24);
    const both = new THREE.Group().add(k.mesh(plaster()), plain.mesh(), sign, ...things.groups());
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
    const things = new Fields(60, 40);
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
      const long = o.half * 2 + 1;
      const boom = new Scene().put('arm', 0, 0, 0.32, Math.PI, '', [long / 7, 1, 1]).build(60);
      boom.position.set(x, y + 1.12, z);
      boom.rotation.order = 'YXZ';
      const [tx, tz] = pt(e * 6.4, e * (o.half + 0.5));
      boom.rotation.y = -Math.atan2(tz - z, tx - x);
      things.put('barrier', x - o.x, y - o.y, z - o.z, boom.rotation.y);
      scene.add(boom);
      city.streamed.push({ x, z, far: 700, o: boom });
      this.booms.push(boom);
      const [sx, sz] = pt(e * 7.4, e * (o.half + 0.9));
      const sy = world.ground(sx, sz);
      const face = turn + (e > 0 ? Math.PI : 0);
      things.put('warner', sx - o.x, sy - o.y, sz - o.z, face + Math.PI);
      const stop = board('रुकिए, देखिए', 'STOP, LOOK', 1, 1.5, 0.55);
      stop.position.set(sx + 0.1 * Math.sin(face), sy + 2.98, sz + 0.1 * Math.cos(face));
      stop.rotation.y = face;
      scene.add(stop);
      city.streamed.push({ x: sx, z: sz, far: 250, o: stop });
      const [px, pz] = pt(e * 6.9, -e * 1.6);
      const gate: Stop = { x: px, z: pz, r: 1, on: false };
      stops.add(gate);
      this.stops.push(gate);
    }
    const [hx, hz] = pt(11, o.half + 5.5);
    const hy = world.ground(hx, hz);
    const [hut, parts] = [new Kit(), new Fields(60, 40)];
    walls(hut, parts, [-1.8, -1.6, 1.8, 1.6], -0.6, 2.8, '#c6d3b4', (l, i) => (i === 3 ? [['steel-door', l / 2 + 0.4, 0.05]] : [['window-barred', l / 2, 0.95]]));
    hut.box(3.7, 0.9, 3.3, '#b0604a', 0, -0.05, 0).box(4.5, 0.14, 4.1, '#a9a398', 0, 2.88, 0).box(4.54, 0.22, 4.14, '#ead9a6', 0, 2.78, 0);
    parts.put('bench-stone', -2.6, 0, -1.2, -Math.PI / 2).put('bins', 2.4, 0, 1.2, Math.PI / 2);
    const house = new THREE.Group().add(hut.mesh(plaster()), ...parts.groups());
    house.position.set(hx, hy, hz);
    house.rotation.y = turn;
    scene.add(house);
    city.streamed.push({ x: hx, z: hz, far: 900, o: house });
    world.block([[-1.8, -1.6, 1.8, -1.6], [1.8, -1.6, 1.8, 1.6], [1.8, 1.6, -1.8, 1.6], [-1.8, 1.6, -1.8, -1.6]].map(([a, b, c2, d]) => { const f = (p: number, q: number): [number, number] => [hx + p * Math.cos(turn) + q * Math.sin(turn), hz - p * Math.sin(turn) + q * Math.cos(turn)]; const [p0, p1] = [f(a, b), f(c2, d)]; return { x0: p0[0], z0: p0[1], x1: p1[0], z1: p1[1], r: 0.1 }; }));
    const mesh = new THREE.Group().add(k.mesh(plaster()), ...things.groups().map((g) => { g.position.add(new THREE.Vector3(o.x, o.y, o.z)); return g; }));
    const red = new Kit();
    for (const e of [-1, 1]) { const [sx, sz] = pt(e * 7.4, e * (o.half + 0.9)); const sy = world.ground(sx, sz) + 2.5; const face = turn + (e > 0 ? Math.PI : 0); for (const q of [-0.2, 0.2]) red.ball(0.085, '#ff2b1c', sx + q * Math.cos(face) + 0.08 * Math.sin(face), sy, sz - q * Math.sin(face) + 0.08 * Math.cos(face), undefined, 12); }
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
