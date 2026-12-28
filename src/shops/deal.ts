import * as THREE from 'three';
import { scrap } from '../city';
import type { Human } from '../models';
import type { Play, Stage } from '../play';
import { CUTS, good, thing, type Good } from './goods';
import type { Shop } from './parts';
import { STEEL, Stock } from './stock';

export type Way = 'fetch' | 'weigh' | 'pour' | 'lift' | 'unroll' | 'tryon' | 'unbox' | 'tray' | 'sew' | 'cut' | 'grind' | 'flash' | 'serve' | 'mix' | 'fit';
type P2 = [number, number];
type P3 = [number, number, number];
export interface Deal {
  keeper: Human;
  /** Where the keeper waits: x, z and turn. */
  home: P3;
  /** Pose while waiting; floor for those who sit on the mattress. */
  rest?: 'stand' | 'sit' | 'floor';
  restY?: number;
  buyer: P2;
  goods: string[];
  way: Way;
  hello: [string, string];
  label: [string, string];
  /** Where a good is kept or made. */
  from: (i: number) => P2;
  /** The spot things are put down on, with its height. */
  desk: P3;
  /** A seat for the player: x, z, height and the point to look at. */
  seat?: [number, number, number, number, number];
  r?: number;
}
interface Scene { s: Stage; q: Shop; d: Deal; g: Good; i: number; k: Human; me: Human; price: number }

/** Notes and coins for a sum, as one small thing for the hand. */
export function cash(n: number): THREE.Mesh {
  const s = new Stock();
  const c = n >= 500 ? '#8c9a86' : n >= 200 ? '#e0a030' : n >= 100 ? '#a79ac4' : n >= 50 ? '#6fb3c4' : n >= 20 ? '#c2c468' : '#a8764e';
  for (let i = 0; i < Math.min(8, 1 + Math.floor(n / 500)); i++) s.box(0.15, 0.004 + (n > 5000 ? 0.012 : 0), 0.07, c, 0, i * 0.007 * (n > 5000 ? 2.2 : 1), 0, i * 0.12);
  return s.mesh();
}
/** A shorter stage: the same scene at a livelier pace. */
export const brisk = (s: Stage, pace = 0.68): Stage => ({ wait: (t) => s.wait(t * pace), tween: (t, fn) => s.tween(t * pace, fn), go: (who, x, z, v = 1.9) => s.go(who, x, z, v * 1.4), face: s.face });
/** Swings the view to one side, so that the player's back does not hide the scene. yaw is where the player looks. */
export function aside(play: Play, s: Stage, yaw: number, side: number): void {
  const { cam } = play;
  const [y0, p0] = [cam.yaw, cam.pitch];
  const turn = Math.atan2(Math.sin(yaw + side * 0.62 - y0), Math.cos(yaw + side * 0.62 - y0));
  void s.tween(0.8, (t) => { const k = t * t * (3 - 2 * t); cam.yaw = y0 + turn * k; cam.pitch = p0 + (0.3 - p0) * k; });
}
/** One figure hands a thing to another. */
export async function pass(s: Stage, from: Human, to: Human, o: THREE.Object3D, keep = 0.6): Promise<void> {
  from.hold(o);
  from.act('give', 1);
  await s.wait(0.35);
  to.act('give', 0.8);
  await s.wait(0.4);
  from.hold(null);
  to.hold(o);
  await s.wait(keep);
}
/** The player pays: notes over, counted, change back. */
export async function settle(s: Stage, q: { play: Shop['f']['play'] }, k: Human, price: number): Promise<void> {
  const me = q.play.me.human;
  const bill = cash(price);
  await pass(s, me, k, bill, 0.1);
  q.play.pay(price);
  q.play.tone([1040, 1390], 0.16, 0.02, 'triangle');
  k.act('count', 0.9);
  await s.wait(0.8);
  k.hold(null);
  scrap(bill);
  if (price % 100 && price < 5000) {
    const coins = cash(10);
    await pass(s, k, me, coins, 0.2);
    me.hold(null);
    scrap(coins);
  }
}
const put = (q: Shop, o: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D => { o.position.set(x, y, z); return q.f.add(o); };
const up = (c: Scene): void => { c.k.act(null); c.k.pose('stand'); };
const home = async (c: Scene): Promise<void> => {
  const [x, z] = c.d.home;
  await c.s.go(c.k, x, z, 2);
};
const rest = (c: Scene): void => {
  c.k.object.rotation.y = c.d.home[2];
  if (c.d.rest && c.d.rest !== 'stand') c.k.pose(c.d.rest, c.d.restY ?? 0.45);
};
const facing = (c: Scene): Promise<void> => c.s.face(c.k, c.d.buyer[0], c.d.buyer[1]);

/** What the keeper does before the thing is ready, by kind of shop. Gives the finished thing. */
const WAYS: Record<Way, (c: Scene) => Promise<THREE.Object3D>> = {
  async fetch(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    await c.s.face(c.k, x, z - 1);
    c.k.act('reach', 0.8);
    await c.s.wait(0.7);
    const o = thing(c.g);
    c.k.hold(o);
    await home(c);
    await facing(c);
    return o;
  },
  async weigh(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    c.k.act('stir', 0.9);
    c.q.f.play.noise(2600, 0.5, 0.03);
    await c.s.wait(0.8);
    const o = thing(c.g);
    c.k.hold(o);
    await home(c);
    await facing(c);
    c.k.hold(null);
    const [dx, dy, dz] = c.d.desk;
    const pan = put(c.q, new Stock().box(0.02, 0.4, 0.02, '#3a3a3c', 0, 0.2, 0).rod(0.11, 0.02, '#c9973e', -0.2, 0.06, 0, 10, 1.2).rod(0.11, 0.02, '#c9973e', 0.2, 0.06, 0, 10, 1.2).box(0.44, 0.016, 0.016, '#c9973e', 0, 0.39, 0).box(0.09, 0.07, 0.07, '#5f666a', 0.2, 0.1, 0).mesh(), dx, dy, dz);
    o.scale.setScalar(0.72);
    put(c.q, o, dx - 0.2, dy + 0.07, dz);
    c.k.act('count', 1.3);
    await c.s.tween(1.2, (t) => { const a = Math.sin(t * 9) * 0.14 * (1 - t); pan.rotation.z = a; o.position.y = dy + 0.07 - a * 0.2; });
    scrap(pan);
    o.removeFromParent();
    o.scale.setScalar(1);
    return o;
  },
  async pour(c) {
    up(c);
    await facing(c);
    const [x, y, z] = c.d.desk;
    const cup = put(c.q, thing(c.g), x, y, z);
    const pot = put(c.q, new Stock().rod(0.09, 0.11, '#aab0b4', 0, 0, 0, 12, 1.15).rod(0.012, 0.24, '#23262a', 0.2, 0.03, 0, 6, 1, 0, Math.PI / 2).mesh(), x + 0.14, y + 0.12, z - 0.06);
    const jet = put(c.q, new Stock().rod(0.007, 1, '#a8683a', 0, 0.5, 0, 5).mesh(), x, y + 0.06, z);
    jet.visible = false;
    c.k.act('reach', 2);
    await c.s.tween(0.4, (t) => { pot.position.y = y + 0.12 + t * 0.3; pot.rotation.z = t * 0.9; });
    jet.visible = true;
    c.q.f.play.noise(1500, 1, 0.03);
    await c.s.tween(1.3, (t) => { const up2 = 0.42 + Math.sin(t * Math.PI) * 0.5; pot.position.y = y + up2; jet.scale.y = up2 - 0.04; });
    scrap(jet);
    scrap(pot);
    cup.removeFromParent();
    return cup;
  },
  async lift(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    const o = thing(c.g);
    const spoon = new THREE.Group().add(new Stock().rod(0.075, 0.012, STEEL, 0, 0, 0, 10).box(0.014, 0.4, 0.014, STEEL, 0, 0.2, 0.05, 0, -0.3).ball(0.03, c.g.color, 0.02, 0.03, 0.01).ball(0.03, c.g.color, -0.03, 0.03, 0).mesh());
    c.k.hold(spoon);
    c.k.act('stir', 1.4);
    c.q.f.play.noise(3400, 1, 0.05);
    await c.s.wait(1.2);
    c.k.hold(null);
    scrap(spoon);
    c.k.hold(o);
    c.k.act('carry', 1);
    await home(c);
    await facing(c);
    return o;
  },
  async unroll(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    c.k.act('reach', 0.7);
    await c.s.wait(0.6);
    const o = thing(c.g);
    c.k.hold(o);
    await home(c);
    rest(c);
    await facing(c);
    c.k.hold(null);
    const [dx, dy, dz] = c.d.desk;
    const s = new Stock().box(0.86, 0.012, 1, c.g.color, 0, 0, 0.5);
    for (let i = 0; i < 7; i++) s.box(0.7, 0.014, 0.018, '#e8c65a', 0, 0.001, 0.1 + i * 0.12);
    s.box(0.05, 0.015, 1, '#e8c65a', -0.4, 0.001, 0.5).box(0.05, 0.015, 1, '#e8c65a', 0.4, 0.001, 0.5);
    const sheet = put(c.q, s.mesh(), dx, dy, dz - 0.2);
    c.k.act('stir', 2.4);
    c.q.f.play.noise(900, 0.5, 0.05);
    await c.s.tween(0.9, (t) => { sheet.scale.z = 0.08 + t * 1.05; });
    c.me.act('point', 0.9);
    await c.s.wait(0.8);
    c.q.f.play.noise(700, 0.4, 0.04);
    await c.s.tween(0.7, (t) => { sheet.scale.set(1 - t * 0.6, 1 + t * 4, 1.13 - t * 0.9); });
    scrap(sheet);
    return o;
  },
  async tryon(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    c.k.act('reach', 0.7);
    await c.s.wait(0.6);
    const box = new Stock().box(0.24, 0.11, 0.34, '#e8e2d2', 0, 0.05, 0).box(0.25, 0.03, 0.35, c.g.color, 0, 0.115, 0).mesh();
    c.k.hold(box);
    const seat = c.d.seat;
    if (seat) await sit(c, seat);
    const [bx, bz] = c.d.buyer;
    await c.s.go(c.k, seat ? seat[0] + (seat[3] - seat[0]) * 0.55 : bx, seat ? seat[1] + (seat[4] - seat[1]) * 0.55 : bz - 0.6, 2);
    if (seat) await c.s.face(c.k, seat[0], seat[1]);
    c.k.pose('squat');
    c.k.hold(null);
    scrap(box);
    const o = thing(c.g);
    put(c.q, o, (c.k.object.position.x + (seat?.[0] ?? bx)) / 2, 0.01, (c.k.object.position.z + (seat?.[1] ?? bz)) / 2);
    c.k.act('stir', 1.2);
    await c.s.wait(1.1);
    o.removeFromParent();
    c.k.pose('stand');
    c.me.pose('stand');
    await c.s.go('me', bx, bz, 1.4);
    await home(c);
    await facing(c);
    return o;
  },
  async unbox(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    c.k.act('reach', 0.7);
    await c.s.wait(0.6);
    await home(c);
    await facing(c);
    const [dx, dy, dz] = c.d.desk;
    const base = put(c.q, new Stock().box(0.13, 0.05, 0.2, '#f4f1ea', 0, 0.025, 0).box(0.1, 0.01, 0.17, c.g.color, 0, 0.055, 0).mesh(), dx, dy, dz);
    const lid = put(c.q, new Stock().box(0.135, 0.05, 0.205, '#e8e2d2', 0, 0.03, 0).box(0.07, 0.004, 0.12, '#2d6aa8', 0, 0.057, 0).mesh(), dx, dy + 0.02, dz);
    c.k.act('count', 2);
    await c.s.tween(0.6, (t) => { lid.position.set(dx + t * 0.24, dy + 0.02 + Math.sin(t * Math.PI) * 0.16, dz); });
    const o = thing(c.g);
    put(c.q, o, dx, dy + 0.05, dz);
    await c.s.tween(0.8, (t) => { o.position.y = dy + 0.05 + t * 0.16; o.rotation.y = t * 3.1; });
    c.q.f.play.tone([880, 1180], 0.3, 0.03, 'sine');
    await c.s.wait(0.4);
    scrap(lid);
    scrap(base);
    o.removeFromParent();
    o.rotation.y = 0;
    return o;
  },
  async tray(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 1.8);
    c.k.act('stir', 0.8);
    c.q.f.play.tone([310, 240], 0.12, 0.03, 'triangle');
    await c.s.wait(0.7);
    const tray = new Stock().box(0.42, 0.03, 0.3, '#5a1a30', 0, 0.015, 0).box(0.44, 0.02, 0.32, '#c9973e', 0, 0.006, 0);
    for (let i = 0; i < 12; i++) tray.ball(0.016, i % 3 ? '#f0c040' : '#dfe3e6', (i % 4) * 0.09 - 0.135, 0.04, Math.floor(i / 4) * 0.085 - 0.085);
    const t0 = tray.mesh();
    c.k.hold(t0);
    c.k.act('carry', 2);
    await home(c);
    rest(c);
    await facing(c);
    c.k.hold(null);
    const [dx, dy, dz] = c.d.desk;
    put(c.q, t0, dx, dy, dz);
    const o = put(c.q, thing(c.g), dx, dy + 0.03, dz);
    c.k.act('point', 0.8);
    await c.s.tween(1, (t) => { o.position.y = dy + 0.03 + Math.sin(t * Math.PI) * 0.22; o.rotation.y = t * 6.28; });
    c.me.act('talk', 0.8);
    await c.s.wait(0.6);
    scrap(t0);
    o.removeFromParent();
    return o;
  },
  async sew(c) {
    up(c);
    const [bx, bz] = c.d.buyer;
    const [hx, hz] = c.d.home;
    const side = Math.sign(bx - hx) || 1;
    await c.s.go(c.k, hx + side * 0.05, hz, 2);
    await facing(c);
    const tape = put(c.q, new Stock().box(0.02, 1, 0.006, '#f0d04a', 0, 0.5, 0).mesh(), bx, 0.45, bz - 0.24);
    c.k.act('give', 1.3);
    c.me.act('wave', 0.01);
    await c.s.tween(1, (t) => { tape.scale.y = 0.05 + t * 0.95; });
    scrap(tape);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    rest({ ...c, d: { ...c.d, home: [x, z, c.d.home[2]] } });
    c.k.act('stir', 2.2);
    const o = thing(c.g);
    const [dx, dy, dz] = c.d.desk;
    put(c.q, o, dx, dy, dz);
    for (let i = 0; i < 5; i++) { c.q.f.play.noise(420 + i * 30, 0.32, 0.06); const from = o.position.z; await c.s.tween(0.36, (t) => { o.position.z = from + t * 0.03; o.position.y = dy + Math.abs(Math.sin(t * 16)) * 0.006; }); }
    o.removeFromParent();
    up(c);
    await home(c);
    await facing(c);
    return o;
  },
  async cut(c) {
    up(c);
    const seat = c.d.seat;
    if (seat) await sit(c, seat);
    const [sx, sz] = seat ?? [...c.d.buyer, 0, 0, 0];
    const cape = put(c.q, new Stock().rod(0.34, 0.5, '#e9edf0', 0, 0.86, 0, 12, 0.35).rod(0.13, 0.03, '#2d6aa8', 0, 1.1, 0, 12).mesh(), sx, (seat?.[2] ?? 0.5) - 0.42, sz);
    const [fx, fz] = seat ? [seat[3] - seat[0], seat[4] - seat[1]] : [0, -1];
    const L = Math.hypot(fx, fz) || 1;
    await c.s.go(c.k, sx - (fx / L) * 0.55, sz - (fz / L) * 0.55, 2);
    await c.s.face(c.k, sx, sz);
    const tool = new Stock().box(0.012, 0.15, 0.01, STEEL, -0.012, 0.03, -0.04, 0, 0.9, 0.12).box(0.012, 0.15, 0.01, STEEL, 0.012, 0.03, -0.04, 0, 0.9, -0.12).mesh();
    c.k.hold(tool);
    c.k.act('count', 3.6);
    const bits = put(c.q, new Stock().box(0.02, 0.01, 0.015, c.me.look.hair, 0.12, 0, 0.1).box(0.015, 0.01, 0.02, c.me.look.hair, -0.14, 0.1, 0.05).box(0.02, 0.01, 0.01, c.me.look.hair, 0.05, 0.2, 0.14).mesh(), sx, 1.2, sz);
    for (let n = 0; n < 6; n++) { c.q.f.play.noise(5200, 0.07, 0.07); await c.s.tween(0.34, (t) => { bits.position.y = 1.25 - t * 1.2; bits.rotation.y = n + t * 2; }); }
    if (c.g.look) c.me.dress(c.g.look);
    c.q.f.play.noise(1800, 0.5, 0.03);
    c.k.hold(null);
    scrap(tool);
    scrap(bits);
    await c.s.wait(0.5);
    scrap(cape);
    c.me.pose('stand');
    await c.s.go('me', c.d.buyer[0], c.d.buyer[1], 1.6);
    await home(c);
    await facing(c);
    return new THREE.Group();
  },
  async grind(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    const [dx, dy, dz] = c.d.desk;
    await c.s.go(c.k, x, z, 2);
    await c.s.face(c.k, dx, dz);
    const grain = new Stock().rod(0.14, 0.2, '#c9b48a', 0, 0.1, 0, 10).rod(0.12, 0.03, '#d9a85a', 0, 0.2, 0, 10).mesh();
    c.k.hold(grain);
    c.k.act('reach', 1);
    await c.s.wait(0.8);
    c.k.hold(null);
    scrap(grain);
    const jet = put(c.q, new Stock().rod(0.03, 1, '#f0e2c4', 0, 0.5, 0, 6, 0.7).mesh(), dx, dy, dz);
    const heap = put(c.q, new Stock().rod(0.16, 0.16, '#f0e2c4', 0, 0.08, 0, 10, 0.15).mesh(), dx, dy, dz);
    for (let n = 0; n < 4; n++) { c.q.f.play.noise(190 + n * 12, 0.7, 0.16); await c.s.tween(0.5, (t) => { jet.scale.set(1 + Math.sin(t * 40) * 0.2, 0.42, 1); heap.scale.setScalar(0.3 + (n + t) * 0.18); }); }
    scrap(jet);
    c.k.act('stir', 0.9);
    await c.s.wait(0.7);
    scrap(heap);
    const o = thing(c.g);
    c.k.hold(o);
    await home(c);
    await facing(c);
    return o;
  },
  async flash(c) {
    up(c);
    const seat = c.d.seat;
    if (seat) await sit(c, seat);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    await c.s.face(c.k, seat?.[0] ?? 0, seat?.[1] ?? 0);
    c.k.act('pray', 2);
    const [dx, dy, dz] = c.d.desk;
    const lamp = put(c.q, new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), FLASH), dx, dy, dz);
    lamp.visible = false;
    for (let n = 0; n < 2; n++) {
      await c.s.wait(0.6);
      c.q.f.play.tone([1700, 2100], 0.06, 0.05);
      lamp.visible = true;
      await c.s.wait(0.13);
      lamp.visible = false;
    }
    scrap(lamp);
    c.me.pose('stand');
    await c.s.go('me', c.d.buyer[0], c.d.buyer[1], 1.6);
    await home(c);
    await facing(c);
    c.q.f.play.noise(1200, 0.7, 0.04);
    c.k.act('count', 0.9);
    await c.s.wait(0.8);
    return thing(c.g);
  },
  async serve(c) {
    const seat = c.d.seat;
    if (seat) await sit(c, seat);
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2.2);
    c.k.act('stir', 0.9);
    c.q.f.play.noise(3000, 0.6, 0.04);
    await c.s.wait(0.8);
    const o = thing(c.g);
    c.k.hold(o);
    await home(c);
    await facing(c);
    return o;
  },
  async mix(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    c.k.act('reach', 0.6);
    await c.s.wait(0.5);
    const o = thing(c.g);
    c.k.hold(o);
    await home(c);
    await facing(c);
    c.k.hold(null);
    const [dx, dy, dz] = c.d.desk;
    put(c.q, o, dx, dy, dz);
    c.k.act('hammer', 1.1);
    for (let n = 0; n < 3; n++) { c.q.f.play.tone([260 + n * 30], 0.08, 0.05, 'triangle'); await c.s.tween(0.34, (t) => { o.rotation.z = Math.sin(t * 6.28) * 0.12; o.position.y = dy + Math.sin(t * Math.PI) * 0.05; }); }
    o.removeFromParent();
    o.rotation.z = 0;
    return o;
  },
  async fit(c) {
    up(c);
    const [x, z] = c.d.from(c.i);
    await c.s.go(c.k, x, z, 2);
    await c.s.face(c.k, c.d.desk[0], c.d.desk[2]);
    c.k.pose('squat');
    c.k.act('hammer', 1.6);
    for (let n = 0; n < 4; n++) { c.q.f.play.tone([540 - n * 40], 0.07, 0.05, 'triangle'); await c.s.wait(0.36); }
    c.q.f.play.noise(2400, 0.8, 0.07);
    c.k.act('stir', 0.9);
    await c.s.wait(0.8);
    c.k.pose('stand');
    const o = thing(c.g);
    c.k.hold(o);
    await home(c);
    await facing(c);
    return o;
  },
};
const FLASH = new THREE.MeshBasicMaterial({ color: '#ffffff' });

async function sit(c: Scene, [x, z, h, lx, lz]: [number, number, number, number, number]): Promise<void> {
  const L = Math.hypot(lx - x, lz - z) || 1;
  await c.s.go('me', x + ((lx - x) / L) * 0.32, z + ((lz - z) / L) * 0.32, 2);
  await c.s.go('me', x, z, 2);
  await c.s.face('me', lx, lz);
  c.me.pose('sit', h);
}

/** The player eats what stands in front of them, then gives the plate back. */
async function eat(c: Scene, o: THREE.Object3D): Promise<void> {
  const [seat, drink] = [c.d.seat, c.g.shape === 'cup' || c.g.shape === 'glass'];
  if (seat && !drink) {
    c.k.hold(null);
    const [x, z] = [seat[0] + (seat[3] - seat[0]) * 0.55, seat[1] + (seat[4] - seat[1]) * 0.55];
    put(c.q, o, x, c.d.way === 'serve' ? 0.77 : 0.5, z);
  } else c.me.hold(o);
  c.me.act(drink ? 'drink' : 'eat', 3);
  await c.s.wait(2.6);
  c.me.hold(null);
  scrap(o);
  c.q.f.play.feed(c.g.energy ?? 0);
}

/** Offers the goods, and plays the whole sale when the player picks something. */
export function sell(q: Shop, d: Deal): void {
  const { f } = q;
  const { play } = f;
  const me = play.me.human;
  if (d.rest && d.rest !== 'stand') d.keeper.pose(d.rest, d.restY ?? 0.45);
  f.use({
    x: d.buyer[0], z: d.buyer[1], r: d.r ?? 1.5, en: d.label[0], hi: d.label[1], run: async () => {
      const k = d.keeper;
      k.act('talk', 1.4);
      play.speak(d.hello[1]);
      const list = d.goods.map(good);
      const i = await play.menu(d.hello[0], d.hello[1], list.map(({ en, hi, price }) => ({ en, hi, price })));
      if (i < 0) return;
      const g = list[i];
      const price = g.price;
      if (play.money < price) return void play.pay(price);
      const food = Boolean(g.energy) && (d.way === 'serve' || (await play.menu('Eat here or take it with you?', 'यहीं खाइएगा या बाँध दें?', [{ en: 'Here', hi: 'यहीं' }, { en: 'Pack it', hi: 'बाँध दीजिए' }])) === 0);
      await play.act(async (real) => {
        const s = brisk(real);
        const c: Scene = { s, q, d, g, i, k, me, price };
        aside(play, real, Math.atan2(d.home[0] - d.buyer[0], d.buyer[1] - d.home[1]) - f.plan.ry, d.buyer[0] > 0.1 ? 1 : d.buyer[0] < -0.1 ? -1 : q.m);
        await s.go('me', d.buyer[0], d.buyer[1], 2);
        await s.face('me', k.object.position.x, k.object.position.z);
        const o = await WAYS[d.way](c);
        if (d.way !== 'cut') k.hold(o);
        await settle(s, f, k, price);
        if (d.way === 'cut') {
          for (const [id, , , , , , look] of CUTS) if (Object.keys(look)[0] === Object.keys(g.look ?? {})[0] && `s.${id}` !== g.id) play.take(`s.${id}`, play.bag.find((b) => b.id === `s.${id}`)?.n ?? 1);
          if (!play.bag.some((b) => b.id === g.id)) play.give(g.id);
          if (!play.worn.includes(g.id)) play.wear(g.id);
        } else if (food) {
          if (d.seat && d.way !== 'serve') await sit(c, d.seat);
          await eat(c, o);
        } else {
          await pass(s, k, me, o, 0.7);
          me.hold(null);
          scrap(o);
          play.give(g.id);
        }
        if (d.seat && (food || d.way === 'serve')) { me.pose('stand'); await s.go('me', d.buyer[0], d.buyer[1], 1.8); }
        k.act(null);
        await home(c);
        rest(c);
      });
      me.pose('stand');
      if (g.kind === 'cloth' && d.way !== 'cut' && !play.worn.includes(g.id)) {
        const on = await play.menu(`Put on: ${g.en}?`, `${g.hi} अभी पहनिएगा?`, [{ en: 'Yes, now', hi: 'हाँ, अभी' }, { en: 'Later', hi: 'बाद में' }]);
        if (on === 0) { await play.act(async (s) => { me.act('carry', 0.8); await s.wait(0.6); play.wear(g.id); me.act('stir', 0.7); await s.wait(0.7); }); }
      } else if (d.way !== 'cut') play.say(food ? `${g.en}: energy ${Math.round(play.energy)}` : `${g.en} is in your bag (B)`, food ? `${g.hi}: मज़ा आ गया!` : `${g.hi} थैले में है (B)`);
    },
  });
}
