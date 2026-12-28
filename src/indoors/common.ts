import type * as THREE from 'three';
import { Kit, type Act, type Human, type Look } from '../models';
import type { Play, Stage } from '../play';
import { bench, chair, computer, counter, desk, papers, row, shelf, type Chair, type Load } from './furniture';
import { PI, type Actor, type Frame, type Piece, type Side, type Space } from './space';

export type Acts = [Act | null, number][];
export const BUSY: Acts = [['write', 5], [null, 1.5], ['count', 3], [null, 2], ['talk', 2]];
export const WAIT: Acts = [[null, 5], ['talk', 2.4], [null, 4]];
export const READ: Acts = [['write', 4], [null, 3]];

export const NOTES = (): Kit => new Kit().box(0.15, 0.025, 0.075, '#7fae88', 0, 0, 0).box(0.03, 0.027, 0.077, '#efe9da', 0, 0, 0);
export const SLIP = (c = '#f6f2e4'): Kit => new Kit().box(0.15, 0.004, 0.21, c, 0, 0, 0).box(0.1, 0.005, 0.01, '#3a3f6a', 0, 0.001, -0.05).box(0.1, 0.005, 0.01, '#3a3f6a', 0, 0.001, 0);
export const BOOK = (c = '#2f5f8f'): Kit => new Kit().box(0.14, 0.02, 0.2, c, 0, 0, 0).box(0.07, 0.022, 0.05, '#efe9da', 0, 0.001, -0.03);
export const CUP = (c = '#b5653f'): Kit => new Kit().cyl(0.035, 0.026, 0.07, c, 0, 0.03, 0, 10).cyl(0.03, 0.03, 0.004, '#8a5a34', 0, 0.063, 0, 10);
export const PACK = (c = '#ffffff', tag = '#b3261e'): Kit => new Kit().box(0.16, 0.2, 0.09, c, 0, 0.06, 0).box(0.162, 0.05, 0.092, tag, 0, 0.08, 0);
export const KEY = (): Kit => new Kit().ring(0.02, 0.004, '#c9ccd0', 0, 0.05, 0).box(0.008, 0.07, 0.004, '#c9ccd0', 0, 0, 0).box(0.05, 0.09, 0.012, '#7a3b2c', 0.02, -0.06, 0);
export const COIN = (): Kit => new Kit().cyl(0.03, 0.03, 0.006, '#d9a92f', 0, 0, 0, 12);

/** What someone must own and pay for; rupees as text. */
export const rs = (n: number): string => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const player = (q: Space): Human => q.play.me.human;

export async function stampIt(q: Space, s: Stage, h: Human, times = 2): Promise<void> {
  h.act('hammer', times * 0.42);
  for (let i = 0; i < times; i++) { await s.wait(0.4); q.play.noise(210, 0.09, 0.3); }
}
export async function count(q: Space, s: Stage, h: Human, secs = 1.3): Promise<void> {
  h.act('count', secs);
  for (let t = 0; t < secs; t += 0.16) { q.play.noise(4200, 0.035, 0.045); await s.wait(0.16); }
}
export async function pen(q: Space, s: Stage, h: Human, secs = 1.4): Promise<void> {
  h.act('write', secs);
  for (let t = 0; t < secs; t += 0.35) { q.play.noise(3000, 0.12, 0.02); await s.wait(0.35); }
}
export function clap(q: Space, people: Actor[]): void {
  for (let i = 0; i < 16; i++) setTimeout(() => q.play.noise(1500 + Math.random() * 1400, 0.05, 0.1), i * 95 + Math.random() * 60);
  people.forEach((a) => a.h.act('count', 1.9));
}

export interface Service { w: number; c: string; top: string; style?: 'plain' | 'glass' | 'grille' | 'panel'; staff?: number; look?: Partial<Look>; signs?: string[]; sides?: readonly Side[]; load?: Load; prefer?: 'mid' | 'ends' | 'any'; acts?: Acts; pc?: boolean; tops?: (t: Frame, w: number, z: number) => void; seed?: number; sit?: boolean }
export interface Served { t: Frame; staff: Actor[]; w: number; /** Middle of the staff lane and of the counter top, in the piece's own coordinates. */ lane: number; top: number }
/** A counter with a staff lane, shelves behind it and people serving; it shrinks until it fits. */
export function service(q: Space, o: Service): Served | null {
  const back = o.load ? 0.4 : 0.06;
  const [lane, top, d] = [back + 0.42, back + 0.86, back + 1.46];
  for (const w of [o.w, o.w * 0.78, o.w * 0.6, 1.25].filter((v, i) => v >= 1.2 && (i === 0 || v < o.w))) {
    const staff: Actor[] = [];
    const p: Piece = {
      w, d, tall: o.load ? 2 : undefined, spot: [0, d + 0.5],
      draw: (t) => {
        const cw = w - 0.06;
        t.put(counter(Number(cw.toFixed(1)), o.c, o.top, o.style ?? 'plain'), 0, top);
        t.paint((k) => { for (const s of [-1, 1]) k.box(0.05, 0.98, 0.86, o.c, s * (w / 2 - 0.05), 0.49, back + 0.43); });
        if (o.load) { const n = Math.max(1, Math.round(w / 1.5)); for (let i = 0; i < n; i++) t.put(shelf(Number((w / n - 0.04).toFixed(1)), 1.95, o.top, o.load, (o.seed ?? 0) + i), -w / 2 + (w * (i + 0.5)) / n, 0.02); }
        const n = Math.min(o.staff ?? 1, Math.max(1, Math.floor(w / 1.25)));
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + (w * (i + 0.5)) / n;
          staff.push(t.who({ x, z: lane, turn: PI, look: { head: 'bare', ...o.look, woman: o.look?.woman ?? (i % 2 === 1) }, acts: o.acts ?? BUSY, pose: o.sit ? 'sit' : 'stand', seat: 0.62 }));
          if (o.sit) t.put(chair('stool', '#7a4a2c'), x, lane, 0, 0.16);
          if (o.pc) t.put(computer(i), x + 0.36, top + 0.08, PI * 0, 0.27);
          t.put(papers(i + (o.seed ?? 0)), x - 0.24, top, PI * 0, 0.265);
        }
        const names = (o.signs ?? []).slice(0, Math.max(1, Math.floor(w / 0.95)));
        const y = o.style === 'glass' || o.style === 'grille' ? 2.14 : 0.78;
        names.forEach((s, i) => t.print(s, -w / 2 + (w * (i + 0.5)) / names.length, y, y > 1 ? top + 0.46 : top + 0.645, Math.min(0.72, w / names.length - 0.1)));
        if (y > 1 && names.length) t.paint((k) => { k.box(w - 0.06, 0.32, 0.03, o.top, 0, 2.14, top + 0.43); });
        o.tops?.(t, w, top);
      },
    };
    const t = q.place(p, o.sides ?? ['back', 'left', 'right'], o.prefer ?? 'mid');
    if (t) return { t, staff, w, lane, top };
  }
  return null;
}

export interface Seat { t: Frame; who: Actor | null; /** Guest chair, in room coordinates. */ guest: [number, number] | null }
export interface DeskSpec { w?: number; c: string; steel?: boolean; seat?: Chair; seatC?: string; guest?: Chair | null; n?: number; pc?: boolean; look?: Partial<Look> | null; acts?: Acts; sign?: string; tops?: (t: Frame) => void }
const deskPiece = (o: DeskSpec, done: (s: Omit<Seat, 't'>) => void): Piece => {
  const w = o.w ?? 1.5;
  const guest = o.guest === undefined ? 'plastic' : o.guest;
  const solids: [number, number, number, number][] = [[-w / 2, 0, w / 2, 1.58]];
  if (guest) solids.push([-w / 2 + 0.06, 1.74, -w / 2 + 0.54, 2.2]);
  return {
    w, d: guest ? 2.22 : 1.6, solids, spot: [guest ? 0.42 : 0, guest ? 2.05 : 2.12],
    draw: (t) => {
      t.put(chair(o.seat ?? 'office', o.seatC ?? '#33363a'), 0, 0.42).put(desk(w, o.c, o.steel), 0, 0.92).put(papers(o.n ?? 0), o.pc ? -0.2 : 0, 0.92);
      if (o.pc) t.put(computer(o.n ?? 0), w / 2 - 0.36, 0.94);
      const who = o.look === null ? null : t.who({ x: 0, z: 0.46, turn: PI, pose: 'sit', seat: 0.48, look: { head: 'bare', ...o.look }, acts: o.acts ?? BUSY });
      let at: [number, number] | null = null;
      if (guest) { t.put(chair(guest, o.seatC === '#33363a' || !o.seatC ? '#b3362a' : o.seatC), -w / 2 + 0.3, 1.97, PI); at = t.at(-w / 2 + 0.3, 1.95); }
      if (o.sign) t.paint((k) => { k.box(0.42, 0.15, 0.05, '#3a2a1c', 0, 0.86, 1.52); }).print(o.sign, 0, 0.862, 1.548, 0.4);
      o.tops?.(t);
      done({ who, guest: at });
    },
  };
};
/** A desk with someone working at it and room for the visitor in front. */
export function office(q: Space, o: DeskSpec, sides: readonly Side[] = ['back', 'left', 'right'], prefer: 'mid' | 'ends' | 'any' = 'any'): Seat | null {
  for (const v of [o, { ...o, w: Math.min(o.w ?? 1.5, 1.2), guest: null }]) {
    let got: Omit<Seat, 't'> = { who: null, guest: null };
    const t = q.place(deskPiece(v, (g) => { got = g; }), sides, prefer);
    if (t) return { t, ...got };
  }
  return null;
}
/** The same desk at a given place, for rows of desks. */
export function officeAt(q: Space, o: DeskSpec, x: number, z: number, turn: number): Seat | null {
  let got: Omit<Seat, 't'> = { who: null, guest: null };
  const t = q.try(deskPiece(o, (g) => { got = g; }), x, z, turn);
  return t && { t, ...got };
}

/** People on a bench or on joined seats, waiting their turn. */
export function waiting(q: Space, people: number, o: { kind?: 'bench' | 'seats'; c?: string; w?: number; sides?: readonly Side[] } = {}): { t: Frame; free: [number, number] } | null {
  const n = o.kind === 'seats' ? 3 : 0;
  for (const w of [o.w ?? 1.7, 1.2]) {
    const seats = Math.max(2, Math.round(w / 0.56));
    const p: Piece = {
      w: n ? seats * 0.56 : w, d: 0.5, spot: [w / 2 - 0.3, 0.92],
      draw: (t) => {
        t.put(n ? row(seats, o.c ?? '#8a9299') : bench(w, o.c ?? '#7a5233', q.r() < 0.5));
        for (let i = 0; i < Math.min(people, seats - 1); i++) t.who({ x: -w / 2 + 0.3 + i * 0.56, z: 0.27, turn: PI, pose: 'sit', seat: 0.45, acts: WAIT });
      },
    };
    const t = q.place(p, o.sides ?? ['left', 'right', 'back']);
    if (t) return { t, free: t.at(w / 2 - 0.3, 0.27) };
  }
  return null;
}
/** Someone standing at a free place; nobody when it is taken. */
export function person(q: Space, x: number, z: number, turn: number, look: Partial<Look> = {}, acts: Acts = WAIT): Actor | null {
  let a: Actor | null = null;
  q.try({ w: 0.5, d: 0.5, solids: [], draw: (t) => { a = t.who({ x: 0, z: 0.25, turn: 0, look, acts }); } }, x - Math.sin(turn) * 0.25, z - Math.cos(turn) * 0.25, turn);
  return a;
}
/** Somebody sweeping or carrying things through the free part of the room. */
export function helper(q: Space, look: Partial<Look> = {}, act: Act | null = 'sweep'): Actor {
  const [x, z] = q.spot(q.w / 2, -q.d * 0.6);
  const a = q.who({ x, z, look });
  if (act === 'sweep') a.h.hold(q.broom());
  q.stroll(a, act);
  return a;
}
export type Hold = THREE.Mesh;
