import * as THREE from 'three';
import type { Shop } from '../parts';
import { screen } from '../plans';
import type { R } from '../stock';
import { AIR, lintel } from './dress-air';
import { around, ceiling, FINISHES, ground } from './dress-finish';
import { FLOOR } from './dress-floor';
import { GUESTS } from './dress-guests';
import { Hand, type Prop } from './dress-hand';
import { Cards } from './dress-sheet';
import { Space, type Spot } from './dress-space';
import { WALLS } from './dress-walls';

const GROUPS: Record<string, string> = {
  grain: 'kirana mill', food: 'sweets chai dhaba diner bakery', cloth: 'saree clothes tailor shoes', fine: 'jewel photo mobile medicine electronics gift books',
  salon: 'barber', rough: 'hardware cycle tyre furniture utensils fuel', show: 'bikeshow carshow mart',
};
const GROUP = new Map(Object.entries(GROUPS).flatMap(([group, types]) => types.split(' ').map((type) => [type, group] as const)));
interface Kind { only?: string; not?: string; n?: number }
const pools = new Map<string, unknown[]>();
/** The members of a table that suit a type of shop. */
function suits<T extends Kind>(name: string, all: Record<string, T>, type: string): T[] {
  const key = `${name} ${type}`;
  let pool = pools.get(key) as T[] | undefined;
  if (!pool) {
    const named = (list = ''): boolean => list.split(' ').some((word) => word === type || word === GROUP.get(type));
    pool = Object.values(all).filter((p) => (!p.only || named(p.only)) && !named(p.not));
    pools.set(key, pool);
  }
  return pool;
}
/** One of a pool by weight; the ones in out are left aside. */
function draw<T extends Kind>(pool: T[], r: R, out: Set<T>): T | null {
  let sum = 0;
  for (const p of pool) if (!out.has(p)) sum += p.n ?? 1;
  let at = r() * sum;
  for (const p of pool) if (!out.has(p) && (at -= p.n ?? 1) <= 0) return p;
  return null;
}

/** Triangles a dressed room may have, and what the finish of walls and ceiling usually takes. */
const [FULL, FINISH] = [24900, 150];
/** Counts the triangles in the room; asked again, it only looks at the meshes that are new. */
function counter(o: Hand): () => number {
  const { kit, glow, group } = o.q.f;
  let [n, kids] = [0, 0];
  const add = (m: THREE.Object3D): void => { if (m instanceof THREE.Mesh) n += ((m.geometry as THREE.BufferGeometry).index?.count ?? 0) * (m instanceof THREE.InstancedMesh ? m.count : 1); };
  return () => {
    for (; kids < group.children.length; kids++) group.children[kids].traverse(add);
    return n / 3 + kit.triangles + glow.triangles + o.s.triangles + o.lit.triangles + o.cards.size * 2;
  };
}

/** Things that make one shop differ from the next one of its kind. */
export function dress(q: Shop, type: string): void {
  const { r, f, w, d, h } = q;
  const group = GROUP.get(type) ?? '';
  const [space, o] = [new Space(q), new Hand(q, type, new Cards())];
  const kin = new Set(space.hung);
  for (const c of f.group.children) if (c instanceof THREE.Mesh) { if (c.material === screen().mat) kin.add('tv'); else if (c.position.y > h - 0.5) kin.add('ceiling fan'); }
  const weight = counter(o);
  let has = weight();
  /** Puts up to n things of a table where place finds room for them and leaves rest triangles over; the last tries are for small ones. */
  const put = (name: string, all: Record<string, Prop>, n: number, place: (p: Prop) => Spot | null, tries: number, rest = 0): void => {
    const pool = suits(name, all, type);
    const out = new Set<Prop>();
    while (n > 0 && tries > 0) {
      const p = draw(pool, r, out);
      if (!p) return;
      out.add(p);
      if ((p.kin && kin.has(p.kin)) || has + p.t + rest > FULL || (name === 'floor' && tries < 4 && p.w * p.d > 0.22)) continue;
      const at = place(p);
      if (!at) { tries--; continue; }
      p.draw(o.go(at));
      has = weight();
      if (p.kin) kin.add(p.kin);
      n--;
    }
  };
  const stand = (p: Prop): Spot | null => space.floor(p.w, p.d, p.h, r);
  const hang = (p: Prop): Spot | null => space.wall(p.w, p.h, p.d, p.lo ?? 1, Math.min(p.hi ?? 2, h - p.h), r);
  const [size, bare] = [w * d, draw(suits('finish', FINISHES, type), r, new Set())];
  if (has + FINISH < FULL) {
    bare?.draw(o, around(o));
    ceiling(o, group);
    has = weight();
  }
  if (r() < 0.42) put('guest', GUESTS, 1, stand, 4, 1200);
  put('floor', FLOOR, size < 9 ? 1 : 1 + Math.floor(r() * 2), stand, 8);
  put('air', AIR, 1, (p) => (p.lo === undefined ? (p.h > h - 2.05 ? null : space.air(p.w, p.d, p.h, r)) : hang(p)), 6);
  put('wall', WALLS, 2 + Math.floor(r() * 3) + (size > 20 ? 1 : 0), hang, 12);
  ground(o, group, space);
  lintel(o, FULL - weight());
  o.done();
}
