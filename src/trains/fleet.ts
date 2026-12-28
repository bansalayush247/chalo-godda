import * as THREE from 'three';
import { canvas, texture } from '../city';
import { glow, Kit, paint } from '../models';
import type { Play } from '../play';
import type { Mover } from '../world';
import type { Train } from './dispatch';
import type { P3, Way } from './line';
import { other, rake, type Car } from './stock';

export interface Unit { car: Car; flip: boolean; body: THREE.Mesh; lit: THREE.Mesh; mover: Mover; /** Middle of the vehicle, measured back from the north end. */ off: number; x: number; y: number; z: number; h: number; tilt: number; hidden: boolean }

const bright = new Kit().ball(0.13, '#fffbe8', -1.08, 1.7, 0).ball(0.13, '#fffbe8', 1.08, 1.7, 0).ball(0.2, '#ffffff', 0, 3.58, 0.45).geometry();
const red = new Kit().ball(0.11, '#ff2a1c', -1.08, 1.7, 0).ball(0.11, '#ff2a1c', 1.08, 1.7, 0).box(0.34, 0.34, 0.04, '#c4201a', 0.55, 1.45, 0).geometry();
/** What the headlight throws on the ballast at night. */
const beam = (() => {
  const [c, g] = canvas(64, 256);
  const fade = g.createLinearGradient(0, 256, 0, 0);
  fade.addColorStop(0, 'rgba(255,240,205,.55)');
  fade.addColorStop(1, 'rgba(255,240,205,0)');
  g.fillStyle = fade;
  g.beginPath();
  g.moveTo(24, 256); g.lineTo(40, 256); g.lineTo(64, 0); g.lineTo(0, 0);
  g.fill();
  return { shape: new THREE.PlaneGeometry(9, 60).rotateX(-Math.PI / 2).translate(0, 0.1, -31), stuff: new THREE.MeshBasicMaterial({ map: texture(c, false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }) };
})();
const [a, b]: [P3, P3] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
const heading = (p: P3, q: P3): number => Math.atan2(q.x - p.x, -(q.z - p.z));

/** The meshes of one rake. Every vehicle rides on its own two bogies along the way. */
export class Rake {
  readonly units: Unit[] = [];
  /** Metres from the player to the closest vehicle. */
  near = 1e9;
  private front = new THREE.Mesh(bright, glow);
  private back = new THREE.Mesh(red, glow);
  private beam = new THREE.Mesh(beam.shape, beam.stuff);
  constructor(private play: Play, readonly train: Train, readonly way: Way) {
    let run = 0;
    for (const { car, flip } of rake(train.visit.stock)) {
      const body = new THREE.Mesh(car.body, paint);
      const lit = new THREE.Mesh(car.lit ?? car.far, glow);
      body.castShadow = body.receiveShadow = true;
      body.add(lit);
      play.scene.add(body);
      this.units.push({ car, flip, body, lit, mover: { x: 0, y: 0, z: 0, h: 0, L: car.len / 2, W: 1.62 }, off: run + car.len / 2, x: 0, y: 0, z: 0, h: 0, tilt: 0, hidden: false });
      run += car.len;
    }
    this.front.frustumCulled = this.back.frustumCulled = false;
    this.front.add(this.beam);
    play.scene.add(this.front, this.back);
  }
  /** The locomotive at the leading end takes the current. */
  turnRound(): void {
    for (const u of [this.units[0], this.units[this.units.length - 1]]) { u.car = other(u.car); u.body.geometry = u.car.body; }
  }
  update(): void {
    const { play, train, way } = this;
    const { me, light, world } = play;
    this.near = 1e9;
    for (const u of this.units) {
      const s = train.s - u.off;
      way.at(s - u.car.pivot, a);
      way.at(s + u.car.pivot, b);
      [u.x, u.y, u.z, u.h] = [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, heading(a, b)];
      u.tilt = Math.atan2(b.y - a.y, u.car.pivot * 2);
      u.body.position.set(u.x, u.y, u.z);
      u.body.rotation.set(u.flip ? -u.tilt : u.tilt, u.flip ? Math.PI - u.h : -u.h, 0, 'YXZ');
      const d = Math.hypot(u.x - me.x, u.z - me.z);
      this.near = Math.min(this.near, d);
      u.body.visible = d < 2300 && !u.hidden;
      const shape = d < 420 ? u.car.body : u.car.far;
      if (u.body.geometry !== shape) u.body.geometry = shape;
      u.lit.visible = light < 0.5 && u.car.lit !== null && d < 900;
      Object.assign(u.mover, { x: u.x, y: u.y, z: u.z, h: u.h });
      if (d < 420) world.movers.add(u.mover);
      else world.movers.delete(u.mover);
    }
    const [n, m] = [this.units[0], this.units[this.units.length - 1]];
    const north = train.phase === 'coming';
    this.lamp(this.front, north ? n : m, north ? 1 : -1);
    this.lamp(this.back, north ? m : n, north ? -1 : 1);
    this.front.visible = this.near < 2300 && (train.phase !== 'at' || light < 0.6);
    this.back.visible = this.near < 900;
    this.beam.visible = light < 0.4 && train.phase !== 'at';
  }
  private lamp(o: THREE.Object3D, u: Unit, way: 1 | -1): void {
    const d = (u.car.len / 2 - 0.42) * way;
    o.position.set(u.x + Math.sin(u.h) * d, u.y + Math.sin(u.tilt) * d, u.z - Math.cos(u.h) * d);
    o.rotation.y = way > 0 ? -u.h : Math.PI - u.h;
  }
  /** A point in the coordinates of a vehicle: right, up and towards the north. */
  point(u: Unit, right: number, up: number, ahead: number): P3 {
    return { x: u.x + Math.cos(u.h) * right + Math.sin(u.h) * ahead, y: u.y + up + Math.sin(u.tilt) * ahead, z: u.z + Math.sin(u.h) * right - Math.cos(u.h) * ahead };
  }
  /** Doors of all coaches with the side that faces x, z. */
  doors(): { unit: Unit; ahead: number; wide: number }[] {
    return this.units.flatMap((unit) => unit.car.doors.map(([z, wide]) => ({ unit, ahead: unit.flip ? z : -z, wide })));
  }
  free(): void {
    for (const u of this.units) { u.body.removeFromParent(); this.play.world.movers.delete(u.mover); }
    this.front.removeFromParent();
    this.back.removeFromParent();
  }
}
