import type { P3, Way } from './line';
import { visits, type Service, type Stock, type Visit } from './timetable';

export type Phase = 'coming' | 'at' | 'leaving';
/** A rake on the tracks. s is where its north end is on its way. */
export interface Train { visit: Visit; phase: Phase; face: number; s: number; v: number; len: number; /** Seconds in this phase. */ since: number; /** Seconds it must still stand. */ hold: number; odo: number }
export interface Line { visit: Visit; service: Service; due: number; late: number; face: number; state: 'due' | 'coming' | 'at' | 'off' }
export type Event = 'come' | 'stop' | 'close' | 'gone' | 'off';

/** Real seconds in one hour of the game clock. */
export const HOUR = 150;
/** Beyond this distance haze hides a train, so nobody sees it jump ahead. */
export const SIGHT = 1900;
const [FAST, SLOW, BRAKE, SOFT] = [30, 17, 0.7, 0.35];
/** Seconds between the doors closing and the wheels turning. */
export const CLOSING = 5;
const [LATEST, FACES] = [3.5, [[], [0, 2, 1], [1, 2, 0], [2, 1, 0], [2, 1, 0]]];
const spot: P3 = { x: 0, y: 0, z: 0 };

export class Dispatcher {
  readonly trains: Train[] = [];
  /** Stays that have not begun. */
  plan: Visit[] = [];
  /** The rake that has the single line and the points to itself. */
  line: Train | null = null;
  /** A rake that must not leave now, because the player is in its door. */
  lock: Train | null = null;
  /** The rake the player sits in: it never jumps ahead. */
  carry: Train | null = null;
  readonly off = new Set<string>();
  private known = new Map<string, number>();
  private at = { x: 1e9, z: 1e9 };
  private look = 0;

  /** mid: where the middle of a rake stands at each platform. clear: past this point a rake is out of the way of the others. */
  constructor(readonly ways: Way[], readonly mid: number[], private clear: number[], private zone: number, private size: (s: Stock) => number, private tell: (e: Event, t: Train | null, v: Visit) => void) {}

  goal(t: Train): number { return this.mid[t.face] + t.len / 2; }
  /** Distance still to run. */
  left(t: Train): number { return t.phase === 'coming' ? this.goal(t) - t.s : t.phase === 'leaving' ? t.s - t.len : 0; }

  private cap(t: Train): number {
    const nose = t.phase === 'coming' ? t.s : t.s - t.len;
    const left = this.left(t);
    if (t.phase === 'leaving') return nose > this.zone ? SLOW : FAST;
    const stop = left < 10 ? Math.sqrt(2 * SOFT * Math.max(0, left)) : Math.sqrt(2 * SOFT * 10 + 2 * BRAKE * (left - 10));
    return Math.min(stop, nose > this.zone ? SLOW : Math.min(FAST, Math.sqrt(SLOW * SLOW + 2 * BRAKE * (this.zone - nose))));
  }
  /** Moves one rake; true when it has reached its goal. */
  private step(t: Train, dt: number): boolean {
    t.since += dt;
    if (t.phase === 'leaving' && t.since < CLOSING) return false;
    const [want, run] = [this.cap(t), t.phase === 'leaving' ? t.since - CLOSING : 9];
    t.v = want > t.v ? Math.min(want, t.v + 0.55 * Math.min(1, 0.15 + run / 5) * dt) : Math.max(want, t.v - 1.4 * dt);
    const d = Math.min(t.v * dt, this.left(t));
    t.s += t.phase === 'coming' ? d : -d;
    t.odo += d;
    if (this.left(t) > 0.02) return false;
    if (t.phase === 'coming') t.s = this.goal(t);
    t.v = 0;
    return true;
  }
  seen(t: Train, far = SIGHT): boolean {
    if (t === this.carry) return true;
    const { x, z } = this.at;
    for (const s of [t.s, t.s - t.len / 2, t.s - t.len]) { this.ways[t.face].at(s, spot); if (Math.hypot(spot.x - x, spot.z - z) < far) return true; }
    return false;
  }
  private fresh(v: Visit, face: number): Train {
    const len = this.size(v.stock);
    return { visit: v, phase: 'coming', face, s: len + 4, v: FAST, len, since: 0, hold: 0, odo: 0 };
  }
  /** Seconds a rake needs to its platform from where the player first could see it. */
  private lead(v: Visit, from?: Train): number {
    const t = from ? { ...from } : this.fresh(v, FACES[v.pf][0]);
    let secs = 0;
    for (let i = 0; i < 1500; i++) { const near = this.seen(t); if (this.step(t, 0.5)) break; if (near) secs += 0.5; }
    return secs;
  }
  private free(pf: number): number {
    return FACES[pf].find((f) => !this.trains.some((t) => t.face === f)) ?? -1;
  }

  /** Sets everything as if all trains had run on time until now. keep: the standing rake with the player in it stays. */
  settle(now: number, keep: Train | null = null): void {
    this.trains.length = 0;
    [this.line, this.plan, this.look] = [null, [], 0];
    this.known.clear();
    const all = visits(now - 40, now + 8);
    let waiting: Visit[] = [];
    const times = all.flatMap((v) => [v.inAt, v.outAt]).filter((t) => t <= now).concat(now).sort((a, b) => a - b);
    const came = new Map<Train, number>();
    for (const e of times) {
      for (const t of [...this.trains]) if (t.visit.outAt <= e && (came.get(t) ?? 0) + 0.15 <= e) this.trains.splice(this.trains.indexOf(t), 1);
      waiting.push(...all.filter((v) => v.inAt === e && !waiting.includes(v)));
      waiting = waiting.filter((v) => {
        const face = this.free(v.pf);
        if (face < 0) return e - v.inAt < LATEST;
        const t = this.fresh(v, face);
        Object.assign(t, { phase: 'at', v: 0, since: 60, s: this.goal(t) });
        this.trains.push(t);
        came.set(t, e);
        return false;
      });
    }
    this.plan = [...waiting, ...all.filter((v) => v.inAt > now)];
    for (const v of all) this.known.set(v.id, v.inAt);
    if (!keep) return;
    this.plan = this.plan.filter((v) => v.id !== keep.visit.id);
    const rest = this.trains.filter((t) => t.face !== keep.face && t.visit.id !== keep.visit.id);
    this.trains.splice(0, this.trains.length, keep, ...rest);
  }
  /** With an empty station and no train soon, the last one is still there and running late. */
  greet(now: number): void {
    if (this.trains.length || this.plan.some((v) => v.inAt - now < 0.7)) return;
    const v = visits(now - 14, now).filter((q) => q.outAt < now).sort((a, b) => b.outAt - a.outAt)[0];
    if (!v) return;
    const t = this.fresh(v, this.free(v.pf));
    Object.assign(t, { phase: 'at', v: 0, since: 60, hold: 45, s: this.goal(t) });
    this.trains.push(t);
  }
  /** Puts one rake on the line some way before its platform, for the ride home. */
  bring(v: Visit, before: number): Train | null {
    this.plan = this.plan.filter((q) => q.id !== v.id);
    this.known.set(v.id, v.inAt);
    let face = this.free(v.pf);
    if (face < 0) {
      const t = this.trains.filter((q) => q.phase === 'at').sort((a, b) => a.visit.outAt - b.visit.outAt)[0];
      if (!t) return null;
      face = t.face;
      this.remove(t);
    }
    const t = this.fresh(v, face);
    t.s = this.goal(t) - before;
    t.v = this.cap(t);
    this.trains.push(t);
    this.line = t;
    return t;
  }
  private remove(t: Train): void {
    this.trains.splice(this.trains.indexOf(t), 1);
    if (this.line === t) this.line = null;
    this.tell('gone', t, t.visit);
  }

  update(dt: number, now: number, x: number, z: number): void {
    this.at.x = x;
    this.at.z = z;
    if ((this.look -= dt) < 0) { this.look = 0.5; this.review(now); }
    for (const t of [...this.trains]) {
      if (t.phase === 'at') { t.since += dt; t.hold = Math.max(0, t.hold - dt); continue; }
      let done = false;
      if (this.seen(t)) done = this.step(t, dt);
      else for (let i = 0; i < 1400 && !done && !this.seen(t); i++) done = this.step(t, 0.4);
      if (t.phase === 'coming' && this.line === t && t.s - t.len > this.clear[t.face]) this.line = null;
      if (!done) continue;
      if (t.phase === 'leaving') { this.remove(t); continue; }
      Object.assign(t, { phase: 'at', since: 0 });
      this.tell('stop', t, t.visit);
    }
  }

  /** Twice a second: new entries from the timetable, cancellations, and who may move next. */
  private review(now: number): void {
    for (const v of visits(now - 0.5, now + 8)) if (!this.known.has(v.id)) { this.known.set(v.id, v.inAt); this.plan.push(v); }
    this.known.forEach((t, id) => { if (t < now - 90) { this.known.delete(id); this.off.delete(id); } });
    this.plan = this.plan.filter((v) => {
      if (now - v.inAt < LATEST) return true;
      this.off.add(v.id);
      this.tell('off', null, v);
      return false;
    });
    if (this.line) return;
    let [best, bd]: [Train | Visit | null, number] = [null, 1e9];
    for (const t of this.trains) if (t.phase === 'at' && t !== this.lock && now >= t.visit.outAt && t.since > 24 && !t.hold && t.visit.outAt < bd) [best, bd] = [t, t.visit.outAt];
    for (const v of this.plan) if (v.inAt < bd && now >= v.inAt - 1.2 && this.free(v.pf) >= 0 && now >= v.inAt - this.lead(v) / HOUR) [best, bd] = [v, v.inAt];
    if (!best) return;
    if ('phase' in best) {
      Object.assign(best, { phase: 'leaving', since: 0 });
      this.line = best;
      this.tell('close', best, best.visit);
      return;
    }
    const v = best;
    const t = this.fresh(v, this.free(v.pf));
    this.plan = this.plan.filter((q) => q !== v);
    this.trains.push(t);
    this.line = t;
    this.tell('come', t, v);
  }

  /** What the boards show: trains that still have to come and to go. */
  board(now: number): { into: Line[]; out: Line[] } {
    const [into, out]: [Line[], Line[]] = [[], []];
    const five = (hours: number): number => (hours < 0.03 ? 0 : Math.max(5, Math.round(hours * 12) * 5));
    const add = (v: Visit, face: number, arrives: number, state: Line['state']): void => {
      if (v.in && state !== 'at') into.push({ visit: v, service: v.in, due: v.inAt, late: five(arrives - v.inAt), face, state });
      if (v.out) out.push({ visit: v, service: v.out, due: v.outAt, late: five(Math.max(now, state === 'at' ? 0 : arrives + 0.17) - v.outAt), face, state });
    };
    for (const t of this.trains) if (t.phase !== 'leaving') add(t.visit, t.face, t.phase === 'at' ? now : now + this.lead(t.visit, t) / HOUR, t.phase);
    for (const v of this.plan) { const soon = v.inAt - now < 1.2 ? now + this.lead(v) / HOUR : 0; add(v, FACES[v.pf][0], Math.max(v.inAt, soon), 'due'); }
    const order = (a: Line, b: Line): number => a.due - b.due;
    return { into: into.sort(order), out: out.sort(order) };
  }
}
