import * as THREE from 'three';
import { scrap } from '../city';
import type { Play, Thing } from '../play';
import { CUTS, GOODS, thing } from './goods';
import { Stock } from './stock';

const HAIR = new Set(CUTS.map(([id]) => `s.${id}`));
/** A model for any good in the game: ours, or a plain parcel in its colour for the others. */
const shown = (id: string, t: Thing): THREE.Mesh => { const g = GOODS.get(id); return g ? thing(g) : new Stock().box(0.16, 0.12, 0.12, t.color ?? '#c9a06a', 0, 0.06, 0).mesh(); };

/** The bag on key B: eat, wear, look at or give away what the player owns. */
export function installBag(play: Play): { slow: () => void } {
  const me = play.me.human;
  const open = async (): Promise<void> => {
    if (play.busy) return;
    const items = play.bag.filter((b) => !HAIR.has(b.id) && play.goods.has(b.id));
    if (!items.length) return play.say('Your bag is empty. The shops are open!', 'थैला ख़ाली है। बाज़ार खुला है!');
    const i = await play.menu('Your bag', 'आपका थैला', items.map(({ id, n }) => { const t = play.goods.get(id) as Thing; const on = play.worn.includes(id); return { en: `${t.en}${n > 1 ? ` × ${n}` : ''}${on ? ' (wearing)' : ''}`, hi: `${t.hi}${n > 1 ? ` × ${n}` : ''}${on ? ' (पहना है)' : ''}` }; }));
    if (i < 0) return;
    const { id } = items[i];
    const t = play.goods.get(id) as Thing;
    const does: { en: string; hi: string; run: () => Promise<void> | void }[] = [];
    if (t.energy) does.push({ en: 'Eat', hi: 'खाइए', run: () => eat(id, t) });
    if (t.look) does.push(play.worn.includes(id) ? { en: 'Take off', hi: 'उतारिए', run: () => change(id) } : { en: 'Put on', hi: 'पहनिए', run: () => change(id) });
    does.push({ en: 'Look at it', hi: 'देखिए', run: () => look(id, t) }, { en: 'Give one away', hi: 'किसी को दे दीजिए', run: () => part(id, t) });
    const k = await play.menu(t.en, t.hi, does);
    if (k >= 0) await does[k].run();
  };
  const still = (): boolean => {
    if (!play.me.ride || Math.abs(play.me.ride.v) < 1) return true;
    play.say('Stop first', 'पहले गाड़ी रोकिए');
    return false;
  };
  const eat = async (id: string, t: Thing): Promise<void> => {
    if (!still() || !play.take(id)) return;
    const o = shown(id, t);
    const drink = ['cup', 'glass', 'bottle'].includes(GOODS.get(id)?.shape ?? '');
    await play.act(async (s) => {
      me.hold(o);
      me.act(drink ? 'drink' : 'eat', 2.6);
      for (let n = 0; n < 3; n++) { play.noise(drink ? 700 : 1900, 0.12, 0.03); await s.tween(0.8, (q) => { o.scale.setScalar(1 - (n + q) * 0.22); }); }
      me.hold(null);
    });
    scrap(o);
    play.feed(t.energy ?? 0);
    play.say(`${t.en}: energy ${Math.round(play.energy)}`, `${t.hi}: ताकत आ गई!`);
  };
  const change = async (id: string): Promise<void> => {
    if (!still()) return;
    await play.act(async (s) => {
      me.act('carry', 0.7);
      play.noise(1200, 0.4, 0.04);
      await s.wait(0.6);
      play.wear(id);
      feet();
      me.act('count', 0.8);
      await s.wait(0.8);
    });
  };
  const look = async (id: string, t: Thing): Promise<void> => {
    if (!still()) return;
    const o = shown(id, t);
    await play.act(async (s) => {
      me.hold(o);
      me.act('give', 2.6);
      await s.tween(2.4, (q) => { o.rotation.y = q * 6.28; });
      me.hold(null);
    });
    scrap(o);
  };
  const part = async (id: string, t: Thing): Promise<void> => {
    if (!still() || !play.take(id)) return;
    const o = shown(id, t);
    await play.act(async (s) => {
      me.hold(o);
      me.act('give', 1.4);
      await s.wait(1.1);
      me.hold(null);
      scrap(o);
      me.act('pray', 0.9);
      await s.wait(0.8);
    });
    feet();
    play.say(`You gave away: ${t.en}`, `${t.hi} दे दिया`);
  };
  play.key('KeyB', () => void open());

  /** Shoes are not part of a person's look, so they are tied to the shin bones. */
  let shoes: { id: string; parts: THREE.Mesh[] } | null = null;
  const feet = (): void => {
    const id = play.worn.find((w) => GOODS.get(w)?.shape === 'shoes');
    if (id === shoes?.id) return;
    shoes?.parts.forEach((p) => scrap(p));
    shoes = null;
    if (!id) return;
    const c = (GOODS.get(id) as Thing).color ?? '#1d1b1a';
    let bones: THREE.Bone[] = [];
    me.object.traverse((o) => { if (o instanceof THREE.SkinnedMesh) bones = o.skeleton.bones; });
    const parts = [8, 10].map((n) => {
      const p = new Stock().ball(1, c, 0, -0.388, -0.05, 0.052, 0.054, 0.126).box(0.1, 0.024, 0.245, '#efe9dc', 0, -0.427, -0.045).box(0.05, 0.012, 0.06, '#f4f1ea', 0, -0.338, -0.06).mesh();
      bones[n]?.add(p);
      return p;
    });
    shoes = { id, parts };
  };
  return { slow: feet };
}
