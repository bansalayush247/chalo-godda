import { FACTS } from '../indoors/prints';
import { PI, type Actor } from '../indoors/space';
import type { Look } from '../models';
import { num, obj, type Play, type Stage } from '../play';
import { GOODS, thing } from '../shops/goods';
import type { Home } from './things';

interface Visits { day: number; cups: number }
const ENOUGH = 6;
/** Nobody sends a guest there first. */
const DULL = new Set(['shop', 'clinic', 'bank', 'fuel', 'office', 'locality', 'food', 'hotel']);
let visits: Visits;
export function openHomes(play: Play): void {
  visits = play.state('visits', (raw) => { const o = obj(raw); return { day: Math.round(num(o.day, 0, 0, 1e6)), cups: Math.round(num(o.cups, 0, 0, 99)) }; });
}
const WAYS: [string, string][] = [['north', 'उत्तर'], ['north-east', 'उत्तर-पूर्व'], ['east', 'पूर्व'], ['south-east', 'दक्षिण-पूर्व'], ['south', 'दक्षिण'], ['south-west', 'दक्षिण-पश्चिम'], ['west', 'पश्चिम'], ['north-west', 'उत्तर-पश्चिम']];

/** Tells of the nearest real place the player has not seen yet and draws the way there. */
function point(h: Home): void {
  const { play } = h.q;
  const { me } = play;
  const far = (p: { dx: number; dz: number }): number => Math.hypot(p.dx - me.x, p.dz - me.z);
  const next = play.world.raw.places.filter((p) => p.rank > 0 && !play.found.includes(p.id)).sort((a, b) => Number(DULL.has(a.cat)) - Number(DULL.has(b.cat)) || far(a) - far(b))[0];
  if (!next) { play.say('You have seen every place we know!', 'आपने तो यहाँ की हर जगह देख ली है!'); return; }
  const way = WAYS[Math.round((Math.atan2(next.dx - me.x, me.z - next.dz) / (PI * 2)) * 8 + 8) % 8];
  const gap = far(next);
  const [en, hi] = gap < 950 ? [`${Math.round(gap / 10) * 10} m`, `${Math.round(gap / 10) * 10} मीटर`] : [`${(gap / 1000).toFixed(1)} km`, `${(gap / 1000).toFixed(1)} किलोमीटर`];
  play.guide({ x: next.dx, z: next.dz });
  play.say(`${next.name} is ${en} to the ${way[0]}. The way is on your map.`, `${next.nameHi || next.name} यहाँ से ${hi} ${way[1]} में है। रास्ता नक्शे पर है।`);
}

/** Tea from the hearth to the guest's hand; the guest sits down for it when there is a seat. */
async function tea(h: Home, host: Actor, s: Stage, glass: boolean): Promise<void> {
  const { q } = h;
  const { play } = q;
  const me = play.me.human;
  const seat = h.seats[0];
  const stove = h.stoves[0];
  const from: [number, number] = q.f.local(play.me.x, play.me.z);
  if (seat) { await q.walk(s, 'me', ...seat.spot); await q.sit(s, seat.x, seat.z, seat.turn, seat.y); }
  if (stove) {
    const at = q.spot(...stove);
    await q.walk(s, host.h, ...at);
    host.h.act('stir', 1.6);
    play.noise(1500, 1.4, 0.03);
    await s.wait(1.5);
  }
  const cup = thing((glass ? GOODS.get('s.adrak') : GOODS.get('s.chai')) as NonNullable<ReturnType<typeof GOODS.get>>);
  h.q.f.onClose(() => cup.removeFromParent());
  host.h.hold(cup);
  host.h.act('carry', 6);
  const [x, z] = seat ? seat.spot : from;
  const [hx, hz] = [host.h.object.position.x, host.h.object.position.z];
  const gap = Math.hypot(x - hx, z - hz) || 1;
  await q.walk(s, host.h, ...(seat ? ([x, z] as [number, number]) : q.spot(x + ((hx - x) / gap) * 0.8, z + ((hz - z) / gap) * 0.8)));
  await s.face(host.h, ...(seat ? ([seat.x, seat.z] as const) : from));
  await q.pass(s, host.h, me, cup);
  if (seat) { const [bx, bz] = q.spot(x + (x - seat.x) * 0.5, z + (z - seat.z) * 0.5); await s.go(host.h, bx, bz, 1.2); await s.face(host.h, seat.x, seat.z); }
  host.h.act('talk', 3.4);
  for (let i = 0; i < 2; i++) { me.act('drink', 1.3); await s.wait(1.6); }
  play.feed(9);
  me.hold(null);
  cup.removeFromParent();
  if (seat) await q.rise(s, seat.spot);
}

/** Somebody of the house who greets the visitor and can be talked to. */
export function host(h: Home, look: Partial<Look>, glass = true): Actor {
  const { q } = h;
  const { play, w, d } = q;
  const side = h.r() < 0.5 ? 1 : -1;
  const [x, z] = q.spot(side * Math.min(1.1, w / 2 - 0.5), -Math.min(2.3, d * 0.62));
  const a = q.who({ x, z, turn: Math.atan2(x, -0.4 - z) + PI, look, acts: [[null, 5], ['talk', 1.6], [null, 4]] });
  let met = false;
  let gone = 99;
  q.f.tick((dt) => {
    if (play.me.room !== q.f) { gone += dt; if (gone > 40) met = false; return; }
    gone = 0;
    if (met || play.busy) return;
    met = true;
    a.left = 2.6;
    a.h.act('pray', 2.4);
    if (h.r() < 0.5) play.say('Namaste! Please come in.', 'नमस्ते! आइए, अंदर आइए।');
    else play.say('Namaste! Do sit down.', 'नमस्ते! आइए, बैठिए।');
  });
  let told = Math.floor(h.r() * FACTS.length);
  const spot = q.spot(x * 0.6, Math.min(-0.9, z + 0.8));
  q.use(spot, 'Talk', 'बात कीजिए', async () => {
    const got = await play.menu('At home', 'घर पर', [
      { en: 'Drink tea with them', hi: 'चाय पीजिए', pic: [glass ? 's.adrak' : 's.chai', () => thing(GOODS.get(glass ? 's.adrak' : 's.chai') as NonNullable<ReturnType<typeof GOODS.get>>)] },
      { en: 'What is worth seeing near here?', hi: 'पास में देखने लायक क्या है?' },
      { en: 'Tell me something about Godda', hi: 'गोड्डा के बारे में कुछ बताइए' },
    ]);
    if (got === 0) {
      if (visits.day !== play.day) Object.assign(visits, { day: play.day, cups: 0 });
      if (visits.cups >= ENOUGH) { play.say('That was a lot of tea for one day!', 'आज के लिए बहुत चाय हो गई!'); return; }
      await q.scene([a], async (s) => { await s.face('me', x, z); await tea(h, a, s, glass); visits.cups++; });
      play.say('Come again!', 'फिर आइएगा!');
    } else if (got === 1) {
      await q.scene([a], async (s) => { const [mx, mz] = q.f.local(play.me.x, play.me.z); await s.face(a.h, mx, mz); point(h); a.h.act('point', 1.6); await s.wait(1.6); });
    } else if (got === 2) {
      const [hi, en] = FACTS[told++ % FACTS.length];
      play.say(en, hi);
      await q.scene([a], async (s) => { const [mx, mz] = q.f.local(play.me.x, play.me.z); await s.face(a.h, mx, mz); a.h.act('talk', 2.2); await s.wait(2.2); });
    }
  }, undefined, 1.7);
  return a;
}
