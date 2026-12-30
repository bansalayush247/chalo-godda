import type { Install, Play } from '../play';
import { Dispatcher, HOUR, type Event, type Train } from './dispatch';
import { Rake } from './fleet';
import { bookingHall } from './hall';
import { Life } from './life';
import { survey, type P3 } from './line';
import { Crowd } from './people';
import { Ride } from './ride';
import { Screens } from './screens';
import { Sound } from './sound';
import { buildStation, type Platforms } from './station';
import { car, KINDS, size } from './stock';
import { boxBridges, hangWires, layTracks } from './track';
import { pools, Yard } from './yard';

/** z of the middle of a standing rake; the three stopping points on the map lie here. */
const STOP_Z = -48;

export const trains: Install = (play) => {
  const { world, me } = play;
  const tracks = survey(world);
  const p: P3 = { x: 0, y: 0, z: 0 };
  const across = (way: number, z: number): number => { let [best, bd] = [0, 1e9]; for (let s = 2400; s < tracks.ways[way].len; s++) { const d = Math.abs(tracks.ways[way].at(s, p).z - z); if (d < bd) [best, bd] = [s, d]; } return best; };
  const mid = [0, 1, 2].map((w) => across(w, STOP_Z));
  const rakes = new Map<Train, Rake>();
  const heard: [Event, Train][] = [];
  const d = new Dispatcher(tracks.ways, mid, [440, 440, 640].map((z, w) => across(w, z)), across(1, 900), size, (e, t) => { if (t && e !== 'gone') heard.push([e, t]); });
  const now = (): number => play.day * 24 + play.hour;
  const swarms = layTracks(play, tracks);
  boxBridges(play, tracks.ways[1]);
  const screens = new Screens();
  const station = buildStation(play, tracks, screens.indicator.face, screens.time.face);
  swarms.push(...hangWires(play, tracks, [0, 2].map((w) => ({ way: tracks.ways[w], from: across(w, w ? 700 : 490), to: across(w, -400) }))));
  begin(play, station);
  let last = now();
  d.settle(last);
  if (Math.hypot(me.x + 2200, me.z) < 900) d.greet(last);
  let rush = 1;
  const sync = (): void => {
    for (const t of d.trains) if (!rakes.has(t)) rakes.set(t, new Rake(play, t, tracks.ways[t.face]));
    rakes.forEach((r, t) => { if (!d.trains.includes(t)) { r.free(); rakes.delete(t); } else r.update(); });
  };
  const fade = curtain(play);
  const yard = new Yard(play, tracks, across);
  const gate = tracks.ways[1].near(yard.spot.x, yard.spot.z).s;
  const sound = new Sound(play, [gate - 380, gate + 380, across(1, 780)]);
  const crowd = new Crowd(play, d, rakes, station);
  const life = new Life(play, station, rakes, (t, r) => sound.horn(t, r, 1.8));
  const night = pools(play, station.lamps, station.top);
  /** Doors, whistles, people and the loudspeaker follow what the dispatcher does. */
  const follow = ([e, t]: [Event, Train]): void => {
    const r = rakes.get(t);
    if (!r) return;
    const { in: into, out, id } = t.visit;
    const dial = (no: string): string => [...no].join(' ');
    if (e === 'come') {
      if (into) sound.tell(`come${id}`, `गाड़ी संख्या ${dial(into.no)}, ${into.from[0]} से गोड्डा, प्लेटफार्म संख्या ${t.face + 1} पर आ रही है।`, `Train ${into.no} ${into.en} from ${into.from[1]} is arriving on platform ${t.face + 1}.`);
      else if (out) sound.tell(`come${id}`, `गाड़ी संख्या ${dial(out.no)}, गोड्डा से ${out.to[0]}, प्लेटफार्म संख्या ${t.face + 1} पर लगाई जा रही है।`, `Train ${out.no} ${out.en} to ${out.to[1]} is being placed on platform ${t.face + 1}.`);
    } else if (e === 'stop') {
      if (r.near < 300) play.noise(5200, 0.9, 0.05);
      crowd.arrive(t);
      if (!into || !out) return;
      sound.tell(`stop${id}`, `गाड़ी संख्या ${dial(out.no)}, गोड्डा से ${out.to[0]}, प्लेटफार्म संख्या ${t.face + 1} पर खड़ी है।`, `Train ${out.no} ${out.en} to ${out.to[1]} is standing on platform ${t.face + 1}.`);
    } else if (e === 'close') {
      r.turnRound();
      sound.horn(t, r, 1.5);
      crowd.depart(t);
    }
  };
  const ride = new Ride(play, d, rakes, station, () => { last = now(); sync(); }, fade);
  play.rooms.add('station', { make: [bookingHall(play, ride, d, screens)], door: 'double', w: 12, d: 14 });
  const step = (dt: number): void => {
    const t = now();
    const jump = Math.abs(t - last) > dt / HOUR + 0.05;
    if (jump && ride.train?.phase === 'at') d.settle(t, ride.train);
    if (jump && !ride.train) { if (Math.hypot(me.x + 2220, me.z) < 700 && !me.room && !play.busy) fade.blink(); d.settle(t); heard.length = 0; }
    last = t;
    d.carry = ride.train;
    d.update(dt, t, me.x, me.z);
  };
  let glance = 0;
  const boards = (dt: number): void => {
    if ((glance -= dt) > 0 || Math.hypot(me.x + 2210, me.z) > 420) return;
    glance = 1;
    const { into, out } = d.board(last);
    screens.update(last, into, out);
  };
  Object.assign(window, { goddaTrains: { d, tracks, rakes, across, station, screens, ride, yard, crowd, sound, KINDS, car, set rush(v: number) { rush = v; } } });
  return {
    update: (dt) => {
      for (let i = 0; i < rush; i++) step(dt);
      sync();
      for (const s of swarms) s.update(me.x, me.z);
      heard.splice(0).forEach(follow);
      ride.update(dt);
      const dist = Math.hypot(me.x + 2205, Math.max(0, Math.abs(me.z - 20) - 160));
      yard.update(dt, d);
      crowd.update(dt);
      sound.update(dt, rakes, ride.train);
      sound.speaker(dt, dist, () => d.board(last), last);
      life.guard(dt, d);
      life.panel(dt, ride.train?.phase === 'leaving' ? 1e9 : dist, () => d.board(last));
      life.eye();
      life.shine(dt, dist);
      night.visible = play.light < 0.45 && dist < 700;
      station.shine.visible = play.light < 0.5 && dist < 1000;
      boards(dt);
    },
  };
};

/** A saved game may begin on a platform or in a coach. The game starts at ground level, so step up beside the track. */
function begin({ me }: Play, st: Platforms): void {
  const plat = (z: number): 0 | 1 => (me.x < (st.edges(1, z)[1] + st.edges(0, z)[0]) / 2 ? 1 : 0);
  const [a, b] = st.range[plat(me.z)];
  if (me.z < a - 2 || me.z > b + 2 || me.x < st.edges(1, me.z)[0] - 4 || me.x > st.edges(0, me.z)[1] + 0.3) return;
  const z = Math.min(b - 18, Math.max(a + 18, me.z));
  const [x0, x1] = st.edges(plat(z), z);
  Object.assign(me, { x: Math.min(x1 - 1.4, Math.max(x0 + 1.4, me.x)), z, y: st.top(z) });
}

/** A black cloth over the screen between two places, with a line that says what happened meanwhile. */
function curtain(play: Play): ((on: boolean, en?: string, hi?: string) => void) & { blink: () => void } {
  const box = play.panel('railfade');
  Object.assign(box.style, { position: 'absolute', inset: '0', background: '#0b0806', opacity: '0', transition: 'opacity .3s', display: 'grid', placeContent: 'center', textAlign: 'center', padding: '0 12vw', fontSize: '26px', fontWeight: '600' });
  const show = (on: boolean, en = '', hi = ''): void => {
    if (on) {
      const small = document.createElement('small');
      small.textContent = en;
      Object.assign(small.style, { display: 'block', marginTop: '10px', fontSize: '18px', fontWeight: '400', color: '#d9c9a8' });
      box.replaceChildren(hi, small);
    }
    box.style.transition = 'opacity .3s';
    box.style.opacity = on ? '1' : '0';
  };
  return Object.assign(show, { blink: () => { box.replaceChildren(); Object.assign(box.style, { transition: 'none', opacity: '1' }); setTimeout(() => show(false), 260); } });
}
