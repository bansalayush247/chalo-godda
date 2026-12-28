import * as THREE from 'three';
import { board } from '../city';
import { glow, Human, Kit, type Look } from '../models';
import type { Play, Use, Vehicle } from '../play';
import type { Dispatcher, Line, Train } from './dispatch';
import type { Rake } from './fleet';
import type { P3 } from './line';
import type { Platforms } from './station';
import { clock } from './timetable';

const spot: P3 = { x: 0, y: 0, z: 0 };
interface Keeper { h: Human; x: number; z: number }
const keepers: Keeper[] = [];

/** One stall on a platform with its keeper: tea from a wooden counter, or dosa from a steel cart. */
function stall(play: Play, kind: 'tea' | 'dosa', x: number, y: number, z: number, h: number): void {
  const { scene, city, world } = play;
  const g = new THREE.Group();
  const k = new Kit();
  const shine = new Kit();
  if (kind === 'tea') {
    k.box(2.3, 0.92, 0.75, '#7a5232', 0, 0.46, 0).box(2.4, 0.05, 0.85, '#a8763f', 0, 0.94, 0).box(2.3, 0.3, 0.02, '#2f6d8a', 0, 0.6, -0.385);
    for (const [a, c] of [[-1.1, -0.35], [1.1, -0.35], [-1.1, 1.2], [1.1, 1.2]]) k.box(0.07, 2.4, 0.07, '#5b4027', a, 1.2, c);
    k.box(2.7, 0.05, 2.1, '#3f6f8f', 0, 2.42, 0.38, [0.09, 0, 0]).box(2.3, 1.3, 0.05, '#6b4a2e', 0, 1.5, 1.2);
    for (let i = 0; i < 5; i++) k.cyl(0.1, 0.1, 0.26, ['#d9b25a', '#b9713a', '#e6d9b0', '#8a4b2a', '#d08a4a'][i], -0.95 + i * 0.24, 1.1, -0.18, 10).cyl(0.105, 0.105, 0.04, '#c9281f', -0.95 + i * 0.24, 1.25, -0.18, 10);
    for (let i = 0; i < 3; i++) k.box(1.9, 0.03, 0.22, '#8a6a48', 0, 1.15 + i * 0.38, 1.08);
    for (let i = 0; i < 14; i++) k.box(0.17, 0.2, 0.1, ['#d9a441', '#b3402a', '#4a7a4a', '#d6d0c0'][i % 4], -0.82 + (i % 7) * 0.27, 1.27 + Math.floor(i / 7) * 0.38, 1.08);
    k.cyl(0.2, 0.22, 0.14, '#4b4f52', 0.62, 1.03, 0, 12).cyl(0.17, 0.2, 0.2, '#b9bdc0', 0.62, 1.2, 0, 14).cyl(0.02, 0.03, 0.2, '#b9bdc0', 0, 0, 0, 6, [0, 0, 0.9], [0.44, 1.26, 0]).ring(0.12, 0.012, '#8a8f92', 0.62, 1.32, 0);
    for (let i = 0; i < 8; i++) k.cyl(0.035, 0.026, 0.07, '#b5673b', 0.12 + (i % 4) * 0.08, 1 + Math.floor(i / 4) * 0.05, -0.1, 8);
    shine.cyl(0.12, 0.12, 0.03, '#4aa8ff', 0.62, 1.105, 0, 10).ball(0.06, '#fff0c4', 0, 2.2, 0.2);
  } else {
    k.box(1.9, 0.75, 0.9, '#b9bec2', 0, 0.62, 0).box(1.92, 0.25, 0.92, '#c9462f', 0, 0.62, 0).box(2, 0.04, 1, '#d5d9dc', 0, 1.01, 0);
    for (const a of [-0.75, 0.75]) k.add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16).rotateX(Math.PI / 2), '#262626', a, 0.28, -0.5).box(0.05, 0.05, 1, '#4b4f52', a, 0.28, 0);
    k.cyl(0.38, 0.38, 0.05, '#2b2b2c', -0.4, 1.06, 0, 20).cyl(0.29, 0.29, 0.012, '#e0a552', -0.4, 1.095, 0, 18).cyl(0.16, 0.13, 0.26, '#c3c7ca', 0.35, 1.16, 0.15, 12).cyl(0.13, 0.11, 0.2, '#c3c7ca', 0.68, 1.13, 0.18, 12).cyl(0.12, 0.1, 0.03, '#d0702a', 0.35, 1.28, 0.15, 10).cyl(0.1, 0.09, 0.03, '#eef0e6', 0.68, 1.22, 0.18, 10);
    for (let i = 0; i < 5; i++) k.cyl(0.13, 0.13, 0.012, '#d8dcdf', 0.55, 1.045 + i * 0.014, -0.25, 14);
    k.cyl(0.025, 0.025, 2.2, '#8a8f92', 0, 1.9, 0.42, 8).add(new THREE.ConeGeometry(1.45, 0.5, 8), '#e0a32e', 0, 2.95, 0.42).add(new THREE.CylinderGeometry(1.47, 1.47, 0.1, 8, 1, true), '#b3402a', 0, 2.68, 0.42);
    shine.cyl(0.3, 0.3, 0.02, '#ff8a3a', -0.4, 1.0, 0, 12).ball(0.05, '#fff0c4', 0, 2.5, 0.3);
  }
  const sign = kind === 'tea' ? board('चाय', 'TEA  ₹10', 2, 1.7, 0.42) : board('डोसा प्लाज़ा', 'DOSA PLAZA', 4, 1.5, 0.4);
  sign.position.set(0, kind === 'tea' ? 2.2 : 0.62, kind === 'tea' ? -0.72 : -0.475);
  g.add(k.mesh(), shine.mesh(glow), sign);
  g.position.set(x, y, z);
  g.rotation.y = -h;
  scene.add(g);
  city.streamed.push({ x, z, far: 260, o: g });
  const at = (a: number, b: number): [number, number] => [x + Math.cos(h) * a - Math.sin(h) * b, z + Math.sin(h) * a + Math.cos(h) * b];
  const [p, q] = [at(-0.8, 0), at(0.8, 0)];
  world.block([{ x0: p[0], z0: p[1], x1: q[0], z1: q[1], r: 0.42, y0: y - 0.2, y1: y + 2 }]);
  const look: Partial<Look> = kind === 'tea' ? { woman: false, wear: 'shirt', top: '#d8c79a', low: '#4a4238', over: 'none', head: 'bare', neck: 'gamcha', face: 'moustache', hair: '#6d6760' } : { woman: true, wear: 'saree', top: '#2f7d6a', low: '#2f7d6a', over: 'none', head: 'bare', neck: 'none' };
  const man = new Human(kind === 'tea' ? 881 : 892, look);
  const [mx, mz] = at(0.1, 0.78);
  man.object.position.set(mx, y, mz);
  man.object.rotation.y = -h;
  scene.add(man.object);
  man.act('stir', Infinity);
  keepers.push({ h: man, x: mx, z: mz });
  const [ux, uz] = at(0.1, -1);
  const [price, en, hi] = kind === 'tea' ? [10, 'Tea in a clay cup', 'कुल्हड़ वाली चाय'] : [50, 'Masala dosa', 'मसाला डोसा'];
  play.uses.add({
    x: ux, z: uz, y, r: 1.3, en: `${en}, ₹${price}`, hi: `${hi}, ₹${price}`,
    run: () => play.act(async (s) => {
      await s.go('me', ux, uz, 1.5);
      await s.face('me', mx, mz);
      if (!play.pay(price)) return;
      play.me.human.act('give', 1);
      man.act('reach', 0.9);
      await s.wait(0.9);
      const food = (kind === 'tea' ? new Kit().cyl(0.045, 0.032, 0.09, '#b5673b', 0, 0, 0, 10).cyl(0.04, 0.04, 0.005, '#a8703c', 0, 0.043, 0, 10) : new Kit().cyl(0.14, 0.14, 0.012, '#d8dcdf', 0, 0, 0, 14).cyl(0.035, 0.035, 0.3, '#d99a45', 0, 0, 0, 8, [0, 0, Math.PI / 2], [0, 0.04, 0])).mesh();
      man.act('stir', 1.5);
      play.noise(kind === 'tea' ? 1400 : 3200, 1.3, 0.03);
      await s.wait(1.5);
      man.hold(food);
      man.act('give', 0.8);
      await s.wait(0.6);
      play.me.human.hold(food);
      for (let i = 0; i < 2; i++) { play.me.human.act(kind === 'tea' ? 'drink' : 'eat', 0.9); await s.wait(1); }
      play.me.human.hold(null);
      food.geometry.dispose();
      play.feed(kind === 'tea' ? 8 : 34);
      man.act('stir', Infinity);
      play.say(kind === 'tea' ? 'Hot, sweet and gingery.' : 'Crisp outside, soft potato inside.', kind === 'tea' ? 'गरम, मीठी, अदरक वाली।' : 'बाहर करारा, अंदर नरम आलू।');
    }),
  });
}

/** Stalls, the small rail panel, and care for a player who stands on the track. */
export class Life {
  private box: HTMLElement;
  private text = '';
  private wait = 0;
  private told = 0;
  private warned: Train | null = null;
  private own = -1;
  private wish = 3.6;
  private dusk = 0;
  private lit: P3[] = [];
  private climb: Use;
  /** Where the player on the track could climb up: the edge and the way onto the platform. */
  private edge: { x: number; into: 1 | -1 } | null = null;
  constructor(private play: Play, private st: Platforms, private rakes: Map<Train, Rake>, private horn: (t: Train, r: Rake) => void) {
    const { x, y, z, h } = st.stall;
    stall(play, 'tea', x, y, z, h);
    /** The map names a Dosa Plaza here, at the back of platform 1. */
    const [a, b] = st.edges(0, -5);
    stall(play, 'dosa', a + (b - a) * 0.8, st.top(-5), -5, -Math.PI / 2);
    this.climb = { x: 0, z: 0, r: 1.4, en: 'Climb onto the platform', hi: 'प्लेटफार्म पर चढ़िए', when: () => this.edge !== null, run: () => this.up() };
    play.uses.add(this.climb);
    this.box = play.panel('rail');
    Object.assign(this.box.style, { position: 'absolute', top: '150px', right: '24px', maxWidth: '290px', fontSize: '13px', lineHeight: '1.45', textAlign: 'right', color: '#fff6dc', textShadow: '0 1px 3px #000', pointerEvents: 'none', display: 'none', whiteSpace: 'pre-line' });
  }
  /** Keeps the camera out of the coaches: it comes closer while a train is in its way. */
  eye(): void {
    const { play } = this;
    const { me } = play;
    const { cam } = play;
    if (cam.dist !== this.own) this.wish = cam.dist;
    let d = this.wish;
    if (!me.carrier && !me.room && !play.busy) for (const r of this.rakes.values()) {
      if (r.near > 26) continue;
      const [fx, fz, up] = [Math.sin(cam.yaw) * Math.cos(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch)];
      for (const u of r.units) {
        if (Math.hypot(u.x - me.x, u.z - me.z) > 26) continue;
        for (let t = 0.5; t < d; t += 0.3) {
          const [dx, dz, y] = [me.x - fx * t - u.x, me.z - fz * t - u.z, me.y + 1.55 + up * t];
          if (Math.abs(dx * Math.cos(u.h) + dz * Math.sin(u.h)) < 1.95 && Math.abs(dx * Math.sin(u.h) - dz * Math.cos(u.h)) < u.car.len / 2 + 0.3 && y < u.y + 4.4) d = Math.max(0.5, t - 0.35);
        }
      }
    }
    if (d < this.wish) cam.dist = this.own = d;
    else if (this.own >= 0) { cam.dist = this.wish; this.own = -1; }
  }
  /** After dark the two closest platform lamps really light people; rooms lend the lamps they do not need outdoors. */
  shine(dt: number, dist: number): void {
    const { play, st } = this;
    const { me, light } = play;
    if (light > 0.45 || dist > 200 || me.room) return;
    if ((this.dusk -= dt) < 0) {
      this.dusk = 0.3;
      const gap = (l: P3): number => (l.x - me.x) ** 2 + (l.z - me.z) ** 2;
      this.lit = [...st.lamps].sort((a, b) => gap(a) - gap(b)).slice(0, 2);
    }
    this.lit.forEach((l, i) => { const p = play.rooms.lights[3 - i]; p.position.set(l.x, l.y - 0.3, l.z); p.intensity = (0.45 - light) * 42; });
  }
  /** A platform is too high to step on from the track, so nobody is stuck down there. */
  private reach(): void {
    const { st, play } = this;
    const { me } = play;
    this.edge = null;
    if (me.carrier || me.room || me.ride || me.x < -2300 || me.x > -2150) return;
    const { z } = me;
    for (const [plat, side] of [[0, 0], [1, 1], [1, 0]] as [0 | 1, 0 | 1][]) {
      const [z0, z1] = st.range[plat];
      if (z < z0 + 12 || z > z1 - 12 || st.top(z) - me.y < 0.55 || st.top(z) - me.y > 2) continue;
      const x = st.edges(plat, z)[side];
      const into = side ? -1 : 1;
      const gap = (x - me.x) * into;
      if (gap > -0.7 && gap < 1.5) { this.edge = { x, into }; Object.assign(this.climb, { x: me.x, z, y: me.y }); }
    }
  }
  private async up(): Promise<void> {
    const { play, st, edge } = this;
    if (!edge) return;
    const { me } = play;
    await play.act(async (s) => {
      const [x, y, top, z] = [me.x, me.y, st.top(me.z), me.z];
      await s.face('me', edge.x + edge.into, z);
      me.human.act('reach', 1.1);
      await s.tween(0.7, (t) => { Object.assign(me, { x: x + (edge.x - edge.into * 0.36 - x) * t, y: y + (top - y) * t * t, z }); });
      await s.tween(0.45, (t) => { Object.assign(me, { x: edge.x + edge.into * (-0.36 + 1.4 * t), y: top, z }); });
    });
  }
  /** Next train to and from Godda, shown close to the station. */
  panel(dt: number, dist: number, read: () => { into: Line[]; out: Line[] }): void {
    if ((this.wait -= dt) > 0) return;
    this.wait = 1;
    const on = dist < 200;
    this.box.style.display = on ? 'block' : 'none';
    if (!on) return;
    const { into, out } = read();
    const row = (l: Line | undefined, hi: string, en: string): string => (l ? `${hi} ${en} ${clock(l.due)}, PF ${l.face + 1}${l.late ? `, ${l.late} min late` : l.state === 'at' ? ', standing' : ''}\n${l.service.no} ${l.service.en}` : `${hi} ${en}: कल tomorrow`);
    const text = `${row(into[0], 'आगमन', 'To Godda')}\n${row(out[0], 'प्रस्थान', 'From Godda')}`;
    if (text !== this.text) this.box.textContent = this.text = text;
  }
  /** Warns whoever stands in front of a moving train; the player leaps aside before it is there. */
  guard(dt: number, d: Dispatcher): void {
    const { play, st } = this;
    const { me } = play;
    this.told -= dt;
    this.reach();
    for (const k of keepers) if (Math.hypot(k.x - me.x, k.z - me.z) < 45) k.h.update(dt);
    for (const [t, r] of this.rakes) {
      if (t.phase === 'at' || r.near > 420) continue;
      const north = t.phase === 'coming';
      const nose = north ? t.s : t.s - t.len;
      const way = d.ways[t.face];
      const check = (x: number, z: number, y: number, reach: number): { ahead: number; d: number; s: number } | null => {
        way.at(nose, spot);
        if (Math.hypot(x - spot.x, z - spot.z) > reach + 6) return null;
        const q = way.near(x, z);
        way.at(q.s, spot);
        const ahead = north ? q.s - nose : nose - q.s;
        const h = way.dir(q.s);
        return q.d < 2.1 && y < spot.y + 0.7 && y > spot.y - 2.2 && ahead > -3 && ahead < reach ? { ahead, d: (x - spot.x) * Math.cos(h) + (z - spot.z) * Math.sin(h), s: q.s } : null;
      };
      /** Where to stand clear: on the platform beside the track, else the nearer side. */
      const clear = (s: number, side: number): [number, number, number] => {
        way.at(s, spot);
        const h = way.dir(s);
        const plat = st.side[t.face];
        const [z0, z1] = st.range[plat.plat];
        const on = spot.z > z0 && spot.z < z1;
        const e = on ? plat.east : side >= 0 ? 1 : -1;
        const [x, z] = [spot.x + Math.cos(h) * e * 2.9, spot.z + Math.sin(h) * e * 2.9];
        return [x, z, on ? st.top(z) : play.world.level(x, z, spot.y + 0.4)];
      };
      const swift = Math.max(t.v, 3);
      if (!me.carrier && !me.room) {
        const hit = check(me.x, me.z, me.y, swift * 9);
        if (hit && this.told < 0) { this.told = 4; this.horn(t, r); play.say('A train is coming! Get off the track.', 'गाड़ी आ रही है! पटरी से हटिए।'); play.speak('पटरी से हटिए'); }
        if (hit && hit.ahead < swift * 0.9 + 4 && this.warned !== t && !play.busy) {
          this.warned = t;
          const [x, z, y] = clear(hit.s, hit.d);
          const from = { x: me.x, y: me.y, z: me.z };
          const ride = me.ride;
          void play.act(async (s) => {
            await s.tween(0.35, (q) => { Object.assign(me, { x: from.x + (x - from.x) * q, z: from.z + (z - from.z) * q, y: from.y + (y - from.y) * Math.min(1, q * 1.6) }); if (ride) Object.assign(ride, { x: me.x, z: me.z, v: 0 }); });
            play.say('You leapt clear just in time. Please use the footbridge.', 'ऐन वक़्त पर पटरी से कूदकर बच गए। पुल से आइए-जाइए।');
            await s.wait(0.4);
          }).then(() => { this.warned = null; });
        }
      }
      for (const v of play.vehicles) { const hit = v.ai ? null : check(v.x, v.z, play.world.ground(v.x, v.z) + 0.2, swift * 1.5 + 5); if (hit) { const [x, z] = clear(hit.s, hit.d); Object.assign(v, { x, z, v: 0 }); } }
    }
  }
}
