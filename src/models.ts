import * as THREE from 'three';
import type { V3 } from './kit';
import { coat, FAR, figure, footing } from './street/people';
import { vehicle } from './street/vehicles';
import { rng } from './world';

export { CLIP, gleam, glow, Kit, paint, solid, type V3 } from './kit';

const SKIN = ['#8d5a3b', '#a06a45', '#74482f', '#b07a52', '#96623f'];
const CLOTH = ['#b5402f', '#2f5f8f', '#e0b23c', '#3f7d55', '#d9d4c7', '#7a3f6d', '#d97a34', '#3a3f4a', '#c9577a', '#5f8f8f', '#6d4a34', '#8fa0b5'];
const WOOL = ['#7a2f3a', '#2f4a6b', '#4a5a3a', '#8a6a3f', '#5a5a60', '#a8542f', '#3f3a4f'];
export interface Look {
  woman: boolean; skin: string; hair: string; top: string; low: string; accent: string; scale: number;
  wear: 'shirt' | 'kurta' | 'lungi' | 'dhoti' | 'saree' | 'salwar' | 'coat' | 'uniform';
  over: 'none' | 'vest' | 'sweater' | 'shawl' | 'jacket' | 'apron';
  head: 'bare' | 'cap' | 'monkey' | 'gamcha' | 'pallu' | 'police' | 'skullcap' | 'helmet';
  neck: 'none' | 'muffler' | 'gamcha' | 'mala' | 'stethoscope' | 'tie';
  face: 'clean' | 'moustache' | 'beard' | 'glasses';
}

/** Someone you might pass on a street in Godda on a cold December day. */
export function someone(seed: number, fixed: Partial<Look> = {}): Look {
  const r = rng(seed * 7919 + 13);
  const one = <T,>(a: T[]): T => a[Math.floor(r() * a.length)];
  const woman = fixed.woman ?? r() < 0.42;
  const old = r() < 0.18;
  const usual = woman ? one<Look['wear']>(['saree', 'saree', 'salwar', 'salwar']) : one<Look['wear']>(['shirt', 'shirt', 'shirt', 'kurta', 'lungi', 'dhoti']);
  const wear = fixed.wear ?? usual;
  return {
    woman, wear, skin: one(SKIN), hair: old ? '#bdb8ae' : one(['#17120f', '#1f1713', '#2a1d16']), top: one(CLOTH), scale: (woman ? 0.94 : 1) * (0.95 + r() * 0.1),
    low: wear === 'dhoti' ? '#ece7da' : wear === 'shirt' ? one(['#2b2f3a', '#4a4238', '#5b6470', '#31405a', '#6b5d49']) : one(CLOTH), accent: one(WOOL),
    over: one<Look['over']>(woman ? ['none', 'shawl', 'shawl', 'sweater'] : ['none', 'vest', 'sweater', 'jacket', 'shawl']),
    head: woman ? one<Look['head']>(['bare', 'pallu', 'bare']) : one<Look['head']>(['bare', 'bare', 'cap', 'monkey', 'gamcha']),
    neck: one<Look['neck']>(woman ? ['none'] : ['none', 'muffler', 'gamcha', 'none']), face: woman ? 'clean' : one<Look['face']>(['clean', 'moustache', 'moustache', 'beard', 'glasses']), ...fixed,
  };
}

/** Bones: parent, then where it turns. The figures of tools/blender/bodies.py are made to fit. */
const REST: [number, number, number, number][] = [[-1, 0, 0.86, 0], [0, 0, 0.16, 0], [1, 0, 0.505, 0], [1, -0.175, 0.31, 0], [3, 0, -0.24, 0], [1, 0.175, 0.31, 0], [5, 0, -0.24, 0], [0, -0.1, 0, 0], [7, 0, -0.4, 0], [0, 0.1, 0, 0], [9, 0, -0.4, 0]];

export type Act = 'wave' | 'give' | 'reach' | 'carry' | 'eat' | 'drink' | 'pray' | 'write' | 'count' | 'point' | 'talk' | 'sweep' | 'ring' | 'stir' | 'hammer' | 'sleep';
type Arms = [number, number, number, number, number, number, number, number];
/** Left arm x, z, elbow; right arm x, z, elbow; head nod; back lean. */
const ACTS: Record<Act, (t: number) => Arms> = {
  wave: (t) => [0.05, -0.05, 0.15, 2.7, 0.2 + Math.sin(t * 11) * 0.25, 0.25, 0, 0],
  give: () => [0.05, -0.05, 0.2, 1.15, -0.12, 0.35, -0.12, -0.08],
  reach: (t) => [0.2, 0, 0.3, 2.35 + Math.sin(t * 5) * 0.1, 0, 0.25, 0.2, 0.05],
  carry: () => [0.5, 0.12, 1.05, 0.5, -0.12, 1.05, -0.08, 0.02],
  eat: (t) => [0.45, 0.2, 1.1, 0.85, -0.3, 1.5 + Math.max(0, Math.sin(t * 4.2)) * 0.75, -0.1, -0.05],
  drink: (t) => [0.05, 0, 0.2, 0.95, -0.28, 1.75 + Math.max(0, Math.sin(t * 2.6)) * 0.35, Math.max(0, Math.sin(t * 2.6)) * 0.28, 0.03],
  pray: () => [0.75, 0.46, 1.25, 0.75, -0.46, 1.25, -0.28, -0.08],
  write: (t) => [0.62, 0.3, 1.05, 0.72 + Math.sin(t * 13) * 0.03, -0.25 + Math.sin(t * 7) * 0.06, 1.02, -0.42, -0.14],
  count: (t) => [0.62, 0.28, 1.4, 0.68, -0.25, 1.35 + Math.sin(t * 14) * 0.16, -0.38, -0.04],
  point: () => [0.05, 0, 0.15, 1.5, 0, 0.06, 0, 0],
  talk: (t) => [0.2, 0, 0.6 + Math.sin(t * 3.1) * 0.25, 0.45 + Math.sin(t * 4.3) * 0.2, 0, 1.1 + Math.sin(t * 5.2) * 0.3, Math.sin(t * 2.3) * 0.06, 0],
  sweep: (t) => [0.75, 0.3 + Math.sin(t * 3.6) * 0.35, 0.35, 0.75, -0.3 + Math.sin(t * 3.6) * 0.35, 0.35, -0.3, -0.45],
  ring: (t) => [0.05, 0, 0.2, 2.45 + Math.sin(t * 9) * 0.2, -0.1, 0.35, 0.25, 0],
  stir: (t) => [0.3, 0.2, 0.7, 0.75 + Math.sin(t * 4) * 0.14, -0.2 + Math.cos(t * 4) * 0.16, 0.8, -0.3, -0.12],
  hammer: (t) => [0.6, 0.25, 0.9, 0.7 + Math.abs(Math.sin(t * 5)) * 0.9, -0.1, 1.05, -0.3, -0.15],
  sleep: () => [0.05, -0.1, 0.1, 0.05, 0.1, 0.1, 0, 0],
};
export type Pose = 'stand' | 'sit' | 'floor' | 'squat' | 'kneel' | 'lie';

export class Human {
  readonly object = new THREE.Group();
  readonly look: Look;
  /** Walking speed used by update when none is given. */
  pace = 0;
  private bones = REST.map(([, x, y, z]) => { const b = new THREE.Bone(); b.position.set(x, y, z); return b; });
  private figure = new THREE.LOD();
  private skeleton: THREE.Skeleton;
  private footing = footing();
  private now: Arms = [0.05, -0.05, 0.15, 0.05, 0.05, 0.15, 0, 0];
  private phase = Math.random() * 6;
  private doing: { kind: Act; left: number } | null = null;
  private held: THREE.Object3D[] = [];
  private driving = false;
  private at: Pose = 'stand';
  private seatY = 0.45;
  /** Turns the head, in radians to the right. */
  glance = 0;

  constructor(private seed: number, look: Partial<Look> = {}, indoors = false) {
    this.look = someone(seed, look);
    REST.forEach(([p], i) => { if (p >= 0) this.bones[p].add(this.bones[i]); });
    this.figure.add(this.bones[0]);
    this.bones[0].updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(this.bones);
    const [further, far] = figure(this.look, seed, [1, 2]);
    [further, further, far].forEach((g, i) => {
      const m = new THREE.SkinnedMesh(g, coat(indoors));
      m.bind(this.skeleton, new THREE.Matrix4());
      m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.5);
      m.castShadow = m.receiveShadow = true;
      this.figure.addLevel(m, FAR[i], 0.08);
    });
    this.layers[0].onBeforeRender = () => this.refine();
    this.figure.scale.setScalar(this.look.scale);
    this.object.add(this.figure, this.footing);
    this.update(0, 0);
  }
  /** How high the hips are above the feet. */
  get hips(): number {
    return this.bones[0].position.y;
  }
  private get layers(): THREE.SkinnedMesh[] {
    return this.figure.levels.map((l) => l.object as THREE.SkinnedMesh);
  }
  /** Changes clothes on the spot. */
  dress(look: Partial<Look>): void {
    Object.assign(this.look, look);
    const now = figure(this.look, this.seed, [0, 1, 2]);
    this.layers.forEach((m, i) => { m.geometry.dispose(); m.geometry = now[i]; });
  }
  /** Makes the finest shape. Most people are never seen from near, so it waits until this one is. */
  refine(): void {
    const [near, further] = this.layers;
    if (near.geometry === further.geometry) [near.geometry] = figure(this.look, this.seed, [0]);
  }
  /** Plays a gesture for a while; Infinity keeps it going until act(null). */
  act(kind: Act | null, secs = 1.2): void {
    this.doing = kind && { kind, left: secs };
  }
  gesture(secs = 1.4): void {
    this.act('wave', secs);
  }
  /** Sits in a vehicle, with the hips kept at 0.86 above the object. */
  seat(on: boolean): void {
    this.driving = on;
  }
  /** height is the top of the chair, bed or ledge. */
  pose(p: Pose, height = 0.45): void {
    [this.at, this.seatY] = [p, height];
  }
  /** Puts a thing in one hand, or takes it away with null. It stays upright. */
  hold(o: THREE.Object3D | null, hand: 'left' | 'right' = 'right'): void {
    const [bone, other] = hand === 'left' ? [this.bones[4], this.bones[6]] : [this.bones[6], this.bones[4]];
    for (const h of this.held) if (h.parent === bone) h.removeFromParent();
    this.held = this.held.filter((h) => h.parent === other && h !== o);
    if (!o) return;
    o.position.set(0, -0.29, -0.03);
    bone.add(o);
    this.held.push(o);
  }
  update(dt: number, speed = this.pace): void {
    this.phase += dt * (speed > 0.05 ? 3.2 + speed * 1.35 : 1.4);
    if (this.doing && (this.doing.left -= dt) < 0) this.doing = null;
    const go = !this.driving && this.at === 'stand' && speed > 0.05 ? Math.min(0.95, 0.2 + speed * 0.13) : 0;
    const [s, c] = [Math.sin(this.phase) * go, Math.cos(this.phase) * go];
    const swing = this.look.over === 'shawl' ? 0.2 : 0.75;
    const rest: Arms = this.driving ? [0.8, 0.1, 0.55, 0.8, -0.1, 0.55, 0, 0] : this.at === 'sit' ? [0.35, 0.12, 0.95, 0.35, -0.12, 0.95, 0, 0] : this.at === 'floor' || this.at === 'squat' ? [0.6, 0.05, 0.7, 0.6, -0.05, 0.7, 0, this.at === 'squat' ? -0.35 : 0] : [-s * swing, -0.07, 0.16 + go * 0.4 * swing, s * swing, 0.07, 0.16 + go * 0.4 * swing, 0, -go * 0.08];
    const want = this.doing ? ACTS[this.doing.kind](this.phase * 0.7) : rest;
    const k = dt ? 1 - Math.exp(-(this.doing ? 13 : 11) * dt) : 1;
    this.now = this.now.map((v, i) => v + (want[i] - v) * k) as Arms;
    const [hips, chest, head, aL, fL, aR, fR, lL, sL, lR, sR] = this.bones;
    const n = this.now;
    aL.rotation.set(n[0], 0, n[1]);
    fL.rotation.x = n[2];
    aR.rotation.set(n[3], 0, n[4]);
    fR.rotation.x = n[5];
    head.rotation.set(n[6] + (go || this.doing || this.driving || this.at !== 'stand' ? 0 : Math.sin(this.phase * 0.7) * 0.015), -this.glance, 0);
    chest.rotation.x = n[7] + (go ? 0 : Math.sin(this.phase) * 0.01);
    chest.rotation.y = !this.doing && go ? -s * 0.08 : 0;
    const sit = this.driving || this.at === 'sit';
    const [thigh, shin, out] = sit ? [1.36, -1.36, 0.06] : this.at === 'floor' ? [1.42, -2.25, 0.72] : this.at === 'squat' ? [2.05, -2.35, 0.22] : this.at === 'kneel' ? [0.12, -1.7, 0.03] : [0, 0, 0];
    lL.rotation.set(thigh + s, 0, -out);
    lR.rotation.set(thigh - s, 0, out);
    sL.rotation.x = shin - Math.max(0, c) * 1.25;
    sR.rotation.x = shin - Math.max(0, -c) * 1.25;
    this.footing.visible = !this.driving && (this.at === 'stand' || this.at === 'floor' || this.at === 'squat');
    hips.rotation.x = this.at === 'lie' ? Math.PI / 2 : 0;
    hips.position.y = this.driving ? 0.86 : this.at === 'sit' ? this.seatY + 0.07 : this.at === 'floor' ? 0.12 : this.at === 'squat' ? 0.3 : this.at === 'kneel' ? 0.5 : this.at === 'lie' ? this.seatY + 0.13 : 0.86 - Math.abs(s) * 0.05;
    for (const h of this.held) { const left = h.parent === fL; h.rotation.x = -(chest.rotation.x + (left ? n[0] + n[2] : n[3] + n[5])); }
  }
  free(): void {
    this.object.removeFromParent();
    for (const m of this.layers) m.geometry.dispose();
    this.skeleton.dispose();
  }
}

export type VehicleKind = 'toto' | 'auto' | 'bike' | 'car' | 'bus' | 'truck';
export interface Spec { name: string; hi: string; L: number; W: number; max: number; acc: number; seat: V3; back: V3; tone: number }
export const SPECS: Record<VehicleKind, Spec> = {
  toto: { name: 'Toto', hi: 'टोटो', L: 1.45, W: 0.55, max: 9, acc: 2, seat: [0, 0.8, -0.28], back: [0, 0.82, 0.98], tone: 0 },
  auto: { name: 'Auto', hi: 'ऑटो', L: 1.4, W: 0.65, max: 14, acc: 2.4, seat: [0, 0.8, -0.2], back: [0, 0.84, 0.86], tone: 58 },
  bike: { name: 'Motorcycle', hi: 'मोटरसाइकिल', L: 1, W: 0.36, max: 25, acc: 5.5, seat: [0, 0.86, 0.12], back: [0, 0.9, 0.55], tone: 72 },
  car: { name: 'Car', hi: 'कार', L: 1.95, W: 0.82, max: 30, acc: 4.4, seat: [0.36, 0.62, 0], back: [-0.36, 0.62, 0.8], tone: 48 },
  bus: { name: 'Bus', hi: 'बस', L: 4.6, W: 1.2, max: 19, acc: 1.5, seat: [0.7, 1.5, -3.6], back: [-0.6, 1.5, 0], tone: 34 },
  truck: { name: 'Truck', hi: 'ट्रक', L: 3.9, W: 1.2, max: 18, acc: 1.6, seat: [0.5, 1.6, -2.8], back: [-0.5, 1.6, -2.8], tone: 31 },
};

export const makeVehicle = (kind: VehicleKind, seed: number): THREE.Object3D => vehicle(kind, seed);
