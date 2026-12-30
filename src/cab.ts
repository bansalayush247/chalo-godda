import type { Address } from './address';
import { Human, SPECS } from './models';
import type { Play, Stage } from './play';

/** What a shared toto asks for a way of so many metres. */
export const fare = (metres: number): number => 10 + Math.round((metres / 1000) * 2.4) * 5;

/** A way as a line that can be asked for the point and heading after so many metres. */
class Way {
  readonly len: number;
  constructor(private p: number[]) {
    let len = 0;
    for (let i = 2; i < p.length; i += 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    this.len = len;
  }
  at(s: number): { x: number; z: number; h: number } {
    const { p } = this;
    let left = Math.max(0, s);
    for (let i = 2; i < p.length; i += 2) {
      const [dx, dz] = [p[i] - p[i - 2], p[i + 1] - p[i - 1]];
      const d = Math.hypot(dx, dz);
      if (d > 1e-3 && (left <= d || i === p.length - 2)) return { x: p[i - 2] + (dx * Math.min(left, d)) / d, z: p[i - 1] + (dz * Math.min(left, d)) / d, h: Math.atan2(dx, -dz) };
      left -= d;
    }
    return { x: p[0], z: p[1], h: 0 };
  }
}

/** A toto comes, takes the player along the real streets and is paid at the end. The middle of a long ride is left out. */
export async function cab(play: Play, to: Address): Promise<void> {
  const { me, world } = play;
  if (play.busy) return;
  if (me.room) return play.say('Go out to the street first', 'पहले बाहर सड़क पर आइए');
  if (me.ride) return play.say('Park your vehicle first', 'पहले अपनी गाड़ी खड़ी कीजिए');
  if (me.carrier) return play.say('Get off the train first', 'पहले गाड़ी से उतरिए');
  const { pts, len } = world.route(me.x, me.z, to.x, to.z);
  const way = new Way(pts.slice(2, -2));
  if (pts.length < 8 || way.len < 40) return play.say('That is only a few steps from here', 'यह तो पास ही है');
  const price = fare(len);
  if (!play.pay(price)) return;
  const HIDE = 26;
  const [first, last] = [Math.min(HIDE, way.len / 3), Math.max(way.len - HIDE, (way.len * 2) / 3)];
  const lane = (s: number, side = 1.4): { x: number; z: number; h: number } => { const q = way.at(s); return { x: q.x - Math.cos(q.h) * side, z: q.z - Math.sin(q.h) * side, h: q.h }; };
  const start = lane(0);
  const toto = play.addVehicle('toto', start.x - Math.sin(start.h) * 18, start.z + Math.cos(start.h) * 18, start.h);
  const driver = new Human(play.vehicles.length * 17 + 41);
  driver.seat(true);
  driver.object.position.set(SPECS.toto.seat[0], SPECS.toto.seat[1] - 0.86, SPECS.toto.seat[2]);
  toto.mesh.add(driver.object);
  toto.driver = driver;
  const dark = play.panel('cab-fade');
  dark.style.cssText = 'position:fixed;inset:0;background:#0b0d0f;opacity:0;pointer-events:none';
  const ride = async (s: Stage, from: number, until: number, secs: number, ease: (t: number) => number): Promise<void> => {
    let h = way.at(from).h;
    await s.tween(secs, (t) => {
      const q = lane(from + (until - from) * ease(t));
      h += Math.atan2(Math.sin(q.h - h), Math.cos(q.h - h)) * 0.16;
      Object.assign(toto, { x: q.x, z: q.z, h });
      play.cam.yaw += Math.atan2(Math.sin(h - play.cam.yaw), Math.cos(h - play.cam.yaw)) * 0.06;
    });
  };
  await play.act(async (s) => {
    await s.face('me', toto.x, toto.z);
    me.human.act('wave', 1.6);
    const [x0, z0] = [toto.x, toto.z];
    await s.tween(2, (t) => { const q = 1 - (1 - t) ** 2; Object.assign(toto, { x: x0 + (start.x - x0) * q, z: z0 + (start.z - z0) * q }); });
    play.speak(`बैठिए, ${to.hi} चलते हैं`);
    play.say(`${to.en}: ₹${price}`, `बैठिए! ${to.hi} चलते हैं`);
    const step = world.push(start.x + Math.cos(start.h) * 1.3, start.z + Math.sin(start.h) * 1.3, 0.35);
    await s.go('me', step.x, step.z, 2.6);
    me.human.seat(true);
    const [bx, by, bz] = SPECS.toto.back;
    me.carrier = {
      en: 'In the toto', hi: 'टोटो में', seated: true, dist: 5.5, leave: () => undefined,
      pose: () => ({ x: toto.x + bx * Math.cos(toto.h) - bz * Math.sin(toto.h), y: toto.mesh.position.y + by - 0.86, z: toto.z + bx * Math.sin(toto.h) + bz * Math.cos(toto.h), h: toto.h }),
    };
    await s.wait(0.4);
    await ride(s, 0, first, 4, (t) => t * t);
    if (last - first > 5) {
      await s.tween(0.4, (t) => { dark.style.opacity = String(t); });
      play.skip(len / 15000);
      Object.assign(toto, lane(last));
      play.cam.yaw = toto.h;
      await s.wait(1);
      await s.tween(0.5, (t) => { dark.style.opacity = String(1 - t); });
    }
    await ride(s, last, way.len, 4.4, (t) => 1 - (1 - t) ** 2);
    me.carrier = null;
    me.human.seat(false);
    const off = world.push(toto.x - Math.cos(toto.h) * 1.4, toto.z - Math.sin(toto.h) * 1.4, 0.4);
    Object.assign(me, { x: off.x, z: off.z, y: world.level(off.x, off.z, world.ground(off.x, off.z) + 0.6), v: 0 });
    await s.face('me', toto.x, toto.z);
    me.human.act('give', 1.2);
    play.tone([1040, 1390], 0.16, 0.02, 'triangle');
    await s.wait(1.2);
    const [x1, z1] = [toto.x, toto.z];
    await s.tween(1.6, (t) => { Object.assign(toto, { x: x1 + Math.sin(toto.h) * 9 * t * t, z: z1 - Math.cos(toto.h) * 9 * t * t }); });
  });
  me.carrier = null;
  me.human.seat(false);
  dark.remove();
  play.removeVehicle(toto);
  play.say(`Here we are: ${to.en}`, `आ गए: ${to.hi}`);
}
