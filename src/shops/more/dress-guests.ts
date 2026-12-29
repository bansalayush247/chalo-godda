import type * as THREE from 'three';
import type { Look } from '../../models';
import { BRIGHT, CLOTHS, pick, STEEL, Stock, WOOD } from '../stock';
import { basket, chair, stool } from '../parts';
import { HALF, hoop, INK, leaves, type Hand, type Prop } from './dress-hand';
import type { Spot } from './dress-space';

const [CANE, GREY, SEAT] = ['#c9a262', '#c9c4ba', ['#c8362c', '#2d6aa8', '#e8e2d2', '#3f7a5a']];
/** A small body that moves by itself around its spot, or stands still where the room has no mesh left. */
function alive(o: Hand, x: number, y: number, z: number, body: (b: Stock) => unknown, move: (m: THREE.Mesh, t: number, at: Spot) => void): void {
  if (!o.spare()) { body(o.sub(x, y, z)); o.home(); return; }
  const b = new Stock();
  body(b);
  const [m, { at }] = [o.put(b.mesh(), x, y, z), o];
  let t = o.r() * 9;
  o.q.f.tick((dt) => move(m, (t += dt), at));
}
/** A bunch of paper, wool or glass in somebody's hand. */
const held = (draw: (b: Stock) => Stock): THREE.Mesh => draw(new Stock()).mesh();
/** A low round stool of cane. */
const moda = (s: Stock, z: number, c: string): Stock => { hoop(s, 0, 0.21, z, 0.13, '#7a5a2c', 10, 0.016, true); return s.rod(0.18, 0.21, CANE, 0, 0.105, z, 12, 0.7).rod(0.126, 0.2, CANE, 0, 0.31, z, 12, 1.42).rod(0.185, 0.04, c, 0, 0.42, z, 12); };

/** People and animals who are here for no reason but their own. */
export const GUESTS: Record<string, Prop> = {
  elder: { w: 0.74, h: 1.52, d: 0.84, t: 3740, n: 2, not: 'show', draw: (o) => {
    chair(o.s, 0, 0.34, Math.PI, pick(o.r, SEAT));
    o.person(0, 0.34, { woman: false, wear: 'dhoti', over: 'shawl', head: pick(o.r, ['monkey', 'gamcha', 'bare']), hair: GREY, face: 'glasses', neck: 'none' }, { pose: 'sit', act: 'carry' });
    o.s.box(0.52, 0.36, 0.006, '#dcd4be', 0, 0.96, 0.775).box(0.006, 0.36, 0.012, '#a89f8a', 0, 0.96, 0.777);
    for (const e of [-1, 1]) o.cards.put('sheet', e * 0.128, 0.96, 0.784, 0.245, 0.34);
  } },
  pupil: { w: 0.96, h: 0.98, d: 1, t: 4260, n: 1.6, not: 'show tyre', draw: (o) => {
    const { s, r, cards } = o; s.box(0.88, 0.014, 0.94, pick(r, CLOTHS), 0, 0.009, 0.5); s.box(0.48, 0.025, 0.32, WOOD[1], 0, 0.262, 0.72);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.035, 0.25, 0.035, WOOD[0], a * 0.21, 0.135, 0.72 + b * 0.13);
    s.box(0.26, 0.012, 0.18, '#fbfaf4', 0, 0.281, 0.68).box(0.004, 0.014, 0.18, '#2d6aa8', 0, 0.282, 0.68).rod(0.03, 0.07, '#c8362c', 0.18, 0.31, 0.76, 7);
    cards.put('letters', -0.35, 0.16, 0.86, 0.2, 0.26);
    s.box(0.22, 0.28, 0.012, WOOD[2], -0.35, 0.16, 0.852).box(0.26, 0.3, 0.12, pick(r, ['#2d6aa8', '#c8362c', '#3f8a52']), 0.33, 0.17, 0.24, 0.3).box(0.2, 0.12, 0.06, INK, 0.36, 0.12, 0.33, 0.3);
    o.person(0, 0.32, { woman: r() < 0.5, scale: 0.66, wear: 'shirt', over: 'sweater', head: 'bare', face: 'clean', neck: 'none', hair: '#17120f' }, { pose: 'floor', act: 'write' });
  } },
  granny: { w: 0.74, h: 1.48, d: 0.96, t: 5860, n: 1.5, not: 'show tyre photo', draw: (o) => {
    const { s, r } = o; moda(s, 0.32, pick(r, CLOTHS));
    o.person(0, 0.32, { woman: true, wear: 'saree', over: 'shawl', head: 'pallu', hair: GREY }, { pose: 'sit', seatY: 0.45, act: 'stir' });
    s.rod(0.2, 0.03, CANE, 0, 0.65, 0.68, 14, 1.1).rod(0.18, 0.02, '#7fae3a', 0, 0.665, 0.68, 12);
    for (let i = 0; i < 14; i++) s.box(0.03, 0.022, 0.026, i % 3 ? '#6f9a2e' : '#a8c85a', Math.cos(i * 2.4) * (0.05 + i * 0.008), 0.68, 0.68 + Math.sin(i * 2.4) * (0.05 + i * 0.008), i);
    s.at(...o.point(0.26, 0.8), o.at.turn); basket(s, 0, 0, 0.12, '#8fb84a', r, 6); o.home();
  } },
  sweeper: { w: 1.4, h: 1.78, d: 1.12, t: 5180, n: 0.9, draw: (o) => {
    const { s, r } = o;
    o.person(-0.4, 0.74, { over: pick(r, ['sweater', 'vest', 'shawl']), neck: 'gamcha' }, { act: 'sweep', turn: HALF }).hold(held((b) => b.rod(0.018, 0.5, '#5a7a4a', 0, -0.12, 0, 6).rod(0.1, 0.52, '#b8a468', 0, -0.62, -0.04, 8, 0.22, 0.1)));
    for (let i = 0; i < 9; i++) s.box(0.05, 0.012, 0.03, ['#c9b48a', '#8f8878', '#e8e2d2'][i % 3], 0.42 + Math.cos(i * 2.4) * 0.09, 0.008, 0.72 + Math.sin(i * 2.4) * 0.07, i);
    s.box(0.24, 0.02, 0.2, '#c8362c', 0.52, 0.02, 0.2, 0, 0.14).box(0.24, 0.06, 0.014, '#c8362c', 0.52, 0.05, 0.11);
  } },
  friend: { w: 0.78, h: 1.54, d: 0.96, t: 4660, n: 1.6, not: 'show', draw: (o) => {
    const { s, r } = o; stool(s, 0, 0.32, 0.46, pick(r, [WOOD[1], '#c8362c', '#2d6aa8']));
    o.person(0, 0.32, { woman: false, over: pick(r, ['sweater', 'jacket', 'vest']), head: pick(r, ['bare', 'cap', 'monkey']), neck: 'muffler' }, { pose: 'sit', seatY: 0.46, act: 'drink', turn: (r() - 0.5) * 0.5 }).hold(held((b) => b.rod(0.026, 0.075, '#b5702e', 0, 0, -0.03, 8, 1.25).rod(0.034, 0.012, '#e8dcc8', 0, 0.036, -0.03, 8)));
  } },
  scroller: { w: 0.76, h: 1.5, d: 0.98, t: 4680, n: 1.2, not: 'mill', draw: (o) => {
    const { s, r } = o; chair(s, 0, 0.34, Math.PI, pick(r, SEAT));
    o.person(0, 0.34, { woman: r() < 0.4, over: pick(r, ['jacket', 'sweater']), head: 'bare', neck: 'none' }, { pose: 'sit', act: 'count', turn: (r() - 0.5) * 0.4 }).hold(held((b) => b.box(0.076, 0.15, 0.01, '#17181a', 0, 0.05, -0.04, 0, -0.7).box(0.064, 0.13, 0.012, '#8fd0f0', 0, 0.05, -0.0395, 0, -0.7)));
  } },
  sleeper: { w: 1.92, h: 0.84, d: 0.84, t: 4600, n: 1.5, only: 'chai dhaba mill tyre cycle kirana furniture hardware', draw: (o) => {
    const { s, r, cards } = o; const c = pick(r, CLOTHS);
    for (const x of [-0.9, 0.9]) for (const z of [0.06, 0.76]) s.rod(0.03, 0.46, WOOD[1], x, 0.23, z, 7, 1.2);
    for (const z of [0.06, 0.76]) s.rod(0.025, 1.8, WOOD[0], 0, 0.4, z, 7, 1, 0, HALF);
    for (const x of [-0.9, 0.9]) s.rod(0.025, 0.7, WOOD[0], x, 0.4, 0.41, 7, 1, HALF); s.box(1.74, 0.02, 0.66, '#c9b48a', 0, 0.4, 0.41);
    cards.put('weave', 0, 0.412, 0.41, 1.74, 0.66, { face: 'floor' }); s.box(0.34, 0.09, 0.44, '#e8e2d2', 0.68, 0.46, 0.41, 0.06);
    o.person(0.02, 0.41, { woman: false, over: 'shawl', head: 'gamcha', neck: 'none' }, { pose: 'lie', seatY: 0.42, act: 'sleep', turn: -HALF });
    s.box(1.22, 0.2, 0.56, c, -0.24, 0.55, 0.41).box(1.1, 0.06, 0.42, c, -0.26, 0.67, 0.41).box(0.09, 0.21, 0.565, '#f0e4c8', 0.35, 0.55, 0.41).box(0.24, 0.1, 0.4, c, -0.72, 0.68, 0.41);
    for (let i = 0; i < 4; i++) s.box(0.04, 0.204, 0.564, '#f0d890', -0.7 + i * 0.26, 0.551, 0.41);
  } },
  knitter: { w: 0.74, h: 1.46, d: 0.9, t: 4920, n: 1.3, not: 'tyre cycle show fuel', draw: (o) => {
    const { s, r } = o; const c = pick(r, ['#c8362c', '#d98f2b', '#8c3f86', '#3f8a52']); chair(s, 0, 0.34, Math.PI, pick(r, SEAT));
    o.person(0, 0.34, { woman: true, wear: pick(r, ['salwar', 'saree']), over: 'sweater', head: 'bare' }, { pose: 'sit', act: 'count' });
    s.box(0.2, 0.26, 0.03, c, 0, 0.8, 0.77, 0, 0.35);
    for (let i = 0; i < 3; i++) s.box(0.204, 0.02, 0.034, '#f0e4c8', 0, 0.73 + i * 0.06, 0.745 + i * 0.022, 0, 0.35);
    for (const e of [-1, 1]) s.rod(0.004, 0.26, STEEL, e * 0.05, 0.96, 0.8, 4, 1, 0, e * 0.8);
    s.ball(0.07, c, 0.26, 0.07, 0.82).ball(0.05, '#f0e4c8', 0.3, 0.05, 0.68).box(0.004, 0.72, 0.004, c, 0.18, 0.42, 0.8, 0, 0, 0.24);
  } },
  balloon: { w: 0.56, h: 1.74, d: 0.68, t: 4600, n: 1.1, only: 'food cloth gift books photo barber medicine kirana mart show jewel', draw: (o) => {
    const c = pick(o.r, BRIGHT);
    o.person(0, 0.3, { woman: o.r() < 0.5, scale: 0.64, wear: 'shirt', over: 'sweater', head: pick(o.r, ['cap', 'bare', 'monkey']), face: 'clean', neck: 'none', hair: '#17120f' }, { act: 'ring', turn: (o.r() - 0.5) * 0.6 }).hold(held((b) => b.box(0.006, 0.4, 0.006, '#e8e2d2', 0, 0.2, -0.03).ball(0.17, c, 0, 0.57, -0.03, 1.15).rod(0.03, 0.03, c, 0, 0.38, -0.03, 5, 0.3)));
  } },
  duster: { w: 0.6, h: 2.46, d: 0.8, t: 4780, n: 0.9, only: 'cloth fine books kirana medicine mart utensils barber', draw: (o) => {
    const { s, r } = o;
    const [woman, cloth] = [r() < 0.5, r() < 0.5 ? pick(r, CLOTHS) : ''];
    if (r() < 0.5) stool(s, 0, 0.5, 0.42, WOOD[1]);
    else { s.box(0.46, 0.42, 0.4, '#b98f5a', 0, 0.21, 0.5); for (let i = 0; i < 4; i++) s.box(0.464, 0.014, 0.404, WOOD[2], 0, 0.09 + i * 0.08, 0.5); }
    const look: Partial<Look> = woman ? { woman, wear: pick(r, ['salwar', 'saree']), over: 'none', head: 'bare' } : { woman, over: pick(r, ['none', 'vest', 'sweater']), neck: 'gamcha' };
    const hand = held((b) => {
      if (cloth) return b.box(0.13, 0.1, 0.03, cloth, 0, 0.05, 0, 0, 0, 0.3).box(0.09, 0.13, 0.02, cloth, 0.03, -0.03, 0.01, 0, 0, -0.2);
      b.rod(0.01, 0.26, WOOD[0], 0, 0.06, 0, 5);
      for (let i = 0; i < 9; i++) b.box(0.05, 0.16, 0.012, BRIGHT[i % 10], Math.cos(i * 0.7) * 0.04, 0.24, Math.sin(i * 0.7) * 0.04, -i * 0.7, 0, 0.3);
      return b;
    });
    o.person(0, 0.52, { ...look, scale: 0.92 }, { act: 'reach', y: 0.42, turn: Math.PI }).hold(hand);
  } },
  dog: { w: 0.96, h: 0.34, d: 0.6, t: 1080, n: 2.2, not: 'jewel medicine saree', draw: (o) => {
    const c = pick(o.r, ['#b98a5a', '#e0cfa8', '#5a4636', '#d8d2c4', '#a8703a']); const dark = pick(o.r, ['#5a4636', '#3a2f28', '#f0ece2']);
    o.s.box(0.86, 0.016, 0.52, '#b89a66', 0, 0.01, 0.3, 0.04);
    alive(o, 0, 0.018, 0.3, (b) => {
      b.ball(0.15, c, 0, 0.12, 0, 0.82, 1.65, 1.05).ball(0.12, c, -0.17, 0.11, 0.02, 0.95, 1, 1.15).ball(0.105, c, 0.18, 0.1, 0.03).ball(0.075, c, 0.33, 0.07, 0.09, 0.85).box(0.1, 0.05, 0.06, c, 0.36, 0.05, 0.15, -0.9).ball(0.014, '#17120f', 0.39, 0.06, 0.185)
        .box(0.05, 0.02, 0.07, dark, 0.27, 0.12, 0.06, 0.4, 0, 0.6).box(0.05, 0.02, 0.07, dark, 0.38, 0.115, 0.045, -0.3, 0, -0.6).box(0.26, 0.045, 0.045, c, 0.23, 0.025, 0.19, 0.15).box(0.22, 0.045, 0.045, c, -0.1, 0.025, 0.2, -0.2).ball(0.09, dark, 0.02, 0.18, -0.02, 0.6, 1.5, 1.1);
      for (let i = 0; i < 6; i++) b.ball(0.026 - i * 0.002, c, -0.35 + i * 0.045, 0.03, 0.08 + Math.sin(i * 0.6) * 0.1);
    }, (m, t) => m.scale.set(1, 1 + Math.sin(t * 1.9) * 0.028, 1 + Math.sin(t * 1.9) * 0.012));
  } },
  cat: { w: 0.52, h: 0.62, d: 0.44, t: 720, n: 2, not: 'dhaba', draw: (o) => {
    const { s, r } = o;
    const [c, e, line] = pick(r, [['#d98a3a', '#f0dcc0', '#a85f22'], ['#2a2624', '#f4f1ea', '#2a2624'], ['#a8a29a', '#e8e2d2', '#5f5a54'], ['#e8dcc4', '#f4f1ea', '#a8703a']] as const);
    s.box(0.48, 0.36, 0.4, '#c9a06a', 0, 0.18, 0.22).box(0.485, 0.05, 0.12, '#e6d6b0', 0, 0.24, 0.22).box(0.42, 0.05, 0.36, pick(r, CLOTHS), 0, 0.38, 0.22);
    alive(o, 0, 0.405, 0.22, (b) => {
      b.ball(0.11, c, 0, 0.075, 0, 0.72, 1.35, 1.1).ball(0.06, c, 0.11, 0.075, 0.09, 0.95, 1.1).rod(0.02, 0.04, c, 0.08, 0.14, 0.08, 4, 0).rod(0.02, 0.04, c, 0.14, 0.135, 0.075, 4, 0).ball(0.022, e, 0.125, 0.06, 0.145).box(0.012, 0.012, 0.01, '#d98a8a', 0.127, 0.068, 0.168);
      for (let i = 0; i < 4; i++) b.box(0.02, 0.014, 0.17, line, -0.09 + i * 0.045, 0.145 - Math.abs(i - 1.5) * 0.009, 0).ball(0.024, i % 2 ? c : e, -0.1 + i * 0.05, 0.026, 0.125 - Math.abs(i - 1.5) * 0.012);
    }, (m, t) => m.scale.set(1, 1 + Math.sin(t * 1.5) * 0.035, 1));
  } },
  sitting: { w: 0.4, h: 0.5, d: 0.42, t: 580, n: 1.4, not: 'jewel', draw: (o) => {
    const [c, e] = pick(o.r, [['#d98a3a', '#f0dcc0'], ['#2a2624', '#f4f1ea'], ['#8f8a84', '#e8e2d2']] as const);
    o.s.rod(0.15, 0.012, pick(o.r, CLOTHS), 0, 0.008, 0.22, 14);
    alive(o, 0, 0.014, 0.2, (b) => b.ball(0.09, c, 0, 0.1, 0, 1.15, 0.95, 1.1).ball(0.07, c, 0, 0.21, 0.03, 1.2, 0.85, 0.8).ball(0.058, c, 0, 0.32, 0.06).rod(0.02, 0.045, c, -0.032, 0.38, 0.055, 4, 0).rod(0.02, 0.045, c, 0.032, 0.38, 0.055, 4, 0).ball(0.026, e, 0, 0.3, 0.103).ball(0.045, e, 0, 0.21, 0.075)
      .box(0.012, 0.014, 0.006, '#c8d84a', -0.024, 0.335, 0.112).box(0.012, 0.014, 0.006, '#c8d84a', 0.024, 0.335, 0.112).box(0.034, 0.18, 0.034, c, -0.035, 0.09, 0.09).box(0.034, 0.18, 0.034, c, 0.035, 0.09, 0.09).box(0.03, 0.03, 0.2, c, 0.1, 0.025, -0.02, 0.7), (m, t, at) => { m.rotation.z = Math.sin(t * 0.7) * 0.03; m.rotation.y = at.turn + Math.sin(t * 0.5) * 0.35; });
  } },
  kittens: { w: 0.46, h: 0.34, d: 0.46, t: 980, n: 1.2, not: 'dhaba show', draw: (o) => {
    const { s, r } = o;
    s.rod(0.15, 0.13, CANE, 0, 0.065, 0.22, 12, 1.22).rod(0.17, 0.02, pick(r, CLOTHS), 0, 0.135, 0.22, 12);
    hoop(s, 0, 0.13, 0.22, 0.185, '#7a5a2c', 12, 0.022, true);
    const coats = pick(r, [['#d98a3a', '#f4f1ea', '#a8a29a'], ['#2a2624', '#d98a3a', '#e8dcc4'], ['#a8a29a', '#2a2624', '#f4f1ea']] as const);
    alive(o, 0, 0.14, 0.22, (b) => coats.forEach((c, i) => {
      const [x, z] = [(i - 1) * 0.1, i % 2 ? 0.04 : -0.04];
      b.ball(0.055, c, x, 0.035, z - 0.02, 0.8, 1, 1.1).ball(0.042, c, x, 0.092, z + 0.02).box(0.008, 0.01, 0.006, '#c8d84a', x - 0.016, 0.1, z + 0.06).box(0.008, 0.01, 0.006, '#c8d84a', x + 0.016, 0.1, z + 0.06).box(0.01, 0.007, 0.006, '#d98a8a', x, 0.088, z + 0.062);
      for (const e of [-1, 1]) b.rod(0.014, 0.03, c, x + e * 0.024, 0.138, z + 0.015, 4, 0);
    }), (m, t, at) => { m.rotation.y = at.turn + Math.sin(t * 0.6) * 0.14; m.rotation.z = Math.sin(t * 1.1) * 0.03; });
  } },
  puppy: { w: 0.42, h: 0.42, d: 0.46, t: 500, n: 1.4, not: 'jewel', draw: (o) => {
    const [c, e, dark] = pick(o.r, [['#c98a4a', '#f4e6d0', '#7a4a28'], ['#f0e6d2', '#f0e6d2', '#5a4636'], ['#3a2f28', '#c98a4a', '#2a201a']] as const);
    o.s.rod(0.17, 0.014, pick(o.r, CLOTHS), 0, 0.008, 0.22, 14);
    alive(o, 0, 0.014, 0.21, (b) => {
      b.ball(0.088, c, 0, 0.09, -0.03, 1.05, 0.98, 1.05).ball(0.068, e, 0, 0.17, 0.02, 1.25, 0.85, 0.8).ball(0.066, c, 0, 0.29, 0.05, 0.95).box(0.05, 0.04, 0.06, e, 0, 0.272, 0.115).box(0.02, 0.016, 0.01, INK, 0, 0.29, 0.147).box(0.012, 0.03, 0.006, '#d98a8a', 0, 0.245, 0.144).rod(0.05, 0.014, '#c8202c', 0, 0.228, 0.035, 10);
      for (const k of [-1, 1]) b.box(0.022, 0.08, 0.045, dark, k * 0.064, 0.285, 0.045, 0, 0, k * 0.25).box(0.012, 0.014, 0.006, INK, k * 0.024, 0.305, 0.11).box(0.034, 0.16, 0.034, c, k * 0.042, 0.08, 0.075).box(0.042, 0.022, 0.05, e, k * 0.042, 0.012, 0.09);
      b.box(0.02, 0.02, 0.11, dark, 0.05, 0.05, -0.13, -0.4, 0.5);
    }, (m, t, at) => { m.rotation.y = at.turn + Math.sin(t * 0.6) * 0.3 + Math.sin(t * 13) * 0.05 * Math.max(0, Math.sin(t * 0.9)); });
  } },
  rabbit: { w: 0.48, h: 0.42, d: 0.48, t: 620, n: 1, not: 'dhaba rough show', draw: (o) => {
    const c = pick(o.r, ['#f4f1ea', '#a88a6a', '#8f8a84']);
    for (let i = 0; i < 12; i++) o.s.box(0.16, 0.007, 0.012, i % 2 ? '#d9c06a' : '#c9ab4a', Math.cos(i * 2.4) * 0.12, 0.006 + (i % 3) * 0.004, 0.24 + Math.sin(i * 2.4) * 0.13, i * 1.1);
    for (const [x, z] of [[0.13, 0.36], [0.17, 0.31]]) o.s.rod(0.016, 0.1, '#f08a1e', x, 0.022, z, 6, 0.2, HALF, 0, 0.7).box(0.03, 0.01, 0.04, '#4f8a35', x - 0.04, 0.026, z - 0.045, 0.7);
    alive(o, -0.04, 0.01, 0.22, (b) => {
      b.ball(0.1, c, 0, 0.095, -0.03, 0.9, 0.95, 1.3).ball(0.058, c, 0, 0.18, 0.085, 1, 0.95, 1.1).ball(0.03, '#f8f6f0', 0, 0.1, -0.165).box(0.014, 0.01, 0.008, '#d98a8a', 0, 0.18, 0.148);
      for (const e of [-1, 1]) b.box(0.026, 0.13, 0.014, c, e * 0.024, 0.285, 0.07, 0, -0.18, e * -0.12).box(0.013, 0.1, 0.004, '#e0a8a0', e * 0.024, 0.285, 0.079, 0, -0.18, e * -0.12).box(0.008, 0.013, 0.01, INK, e * 0.048, 0.195, 0.115).box(0.034, 0.03, 0.06, c, e * 0.035, 0.02, 0.09).box(0.04, 0.034, 0.1, c, e * 0.07, 0.02, -0.02);
    }, (m, t, at) => { m.position.y = at.y + 0.01 + Math.max(0, Math.sin(t * 1.1) - 0.9) * 0.35 * Math.abs(Math.sin(t * 9)); m.rotation.y = at.turn + Math.sin(t * 0.45) * 0.4; });
  } },
  hens: { w: 0.9, h: 0.44, d: 0.78, t: 1240, n: 1.5, only: 'kirana mill chai dhaba cycle tyre hardware furniture', draw: (o) => {
    const c = pick(o.r, ['#a8542f', '#f4f1ea', '#3a2f2a', '#c98a4a']);
    for (let i = 0; i < 14; i++) o.s.box(0.014, 0.01, 0.01, '#e2b84a', Math.cos(i * 2.4) * 0.24, 0.007, 0.44 + Math.sin(i * 2.4) * 0.2, i);
    alive(o, -0.12, 0, 0.36, (b) => b.ball(0.1, c, 0, 0.19, 0, 0.95, 1.35, 0.9).box(0.05, 0.13, 0.05, c, 0.13, 0.27, 0, 0, 0, -0.35).ball(0.036, c, 0.16, 0.34, 0).box(0.05, 0.035, 0.012, '#c8202c', 0.16, 0.385, 0).box(0.035, 0.014, 0.018, '#e2a72e', 0.205, 0.335, 0).box(0.016, 0.03, 0.012, '#c8202c', 0.185, 0.305, 0)
      .box(0.03, 0.15, 0.1, c, -0.15, 0.27, 0, 0, 0, 0.6).box(0.016, 0.12, 0.016, '#d9a040', 0.02, 0.06, 0.035).box(0.016, 0.12, 0.016, '#d9a040', 0.02, 0.06, -0.035).ball(0.06, '#8a4a2a', -0.02, 0.21, 0.07, 0.8, 1.2, 0.4), (m, t, at) => { m.rotation.y = at.turn + Math.sin(t * 0.4) * 0.9; m.rotation.z = -Math.max(0, Math.sin(t * 1.3)) * (0.42 + Math.sin(t * 9) * 0.12); });
    alive(o, 0.08, 0, 0.46, (b) => {
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; const [x, z] = [Math.cos(a) * 0.24, Math.sin(a) * 0.2]; b.ball(0.032, i % 3 ? '#f0d04a' : '#c98a4a', x, 0.05, z).ball(0.022, i % 3 ? '#f0d04a' : '#c98a4a', x + 0.022, 0.088, z).box(0.014, 0.006, 0.008, '#d9752a', x + 0.046, 0.086, z); }
    }, (m, t, at) => { m.rotation.y = at.turn + Math.sin(t * 0.33) * 0.6; m.position.y = at.y + Math.abs(Math.sin(t * 7)) * 0.008; });
  } },
  kid: { w: 1, h: 0.7, d: 0.42, t: 680, n: 1.3, only: 'kirana mill chai tyre cycle hardware furniture', draw: (o) => {
    const { s, r } = o; const [c, e] = pick(r, [['#2a2320', '#f0ece2'], ['#a8683a', '#f0e0c8'], ['#f0ece2', '#8a5a3a']] as const);
    for (let i = 0; i < 8; i++) leaves(s, 0.36, 0.26, 0.03, 0.24, 0.1, 2, r, ['#4f8a35', '#6fae4a'], 0.1);
    s.rod(0.02, 0.3, WOOD[1], -0.44, 0.15, 0.1, 6).box(0.32, 0.012, 0.012, '#d9c490', -0.3, 0.27, 0.16, -0.4, 0, 0.3);
    alive(o, -0.06, 0, 0.27, (b) => {
      b.ball(0.11, c, 0, 0.36, 0, 0.95, 1.7, 0.85).ball(0.07, e, -0.05, 0.41, 0.03, 0.7, 1.4, 1).box(0.07, 0.2, 0.07, c, 0.19, 0.47, 0, 0, 0, -0.5).ball(0.052, c, 0.25, 0.57, 0, 0.95, 1.1, 0.85).box(0.09, 0.05, 0.05, e, 0.31, 0.545, 0, 0, 0, -0.25).box(0.08, 0.02, 0.035, c, 0.22, 0.6, 0.06, 0.9).box(0.08, 0.02, 0.035, c, 0.22, 0.6, -0.06, -0.9).box(0.03, 0.06, 0.03, c, -0.19, 0.44, 0, 0, 0, 0.5);
      for (const x of [-0.12, 0.12]) for (const z of [-0.05, 0.05]) b.box(0.034, 0.28, 0.034, x > 0 ? c : e, x, 0.15, z);
      for (const z of [-0.022, 0.022]) b.rod(0.009, 0.045, '#5a4a3a', 0.235, 0.63, z, 5, 0.4).box(0.008, 0.01, 0.006, '#17120f', 0.29, 0.58, z * 2);
    }, (m, t, at) => { m.rotation.z = -Math.max(0, Math.sin(t * 0.8)) * 0.1; m.rotation.y = at.turn + Math.sin(t * 0.6) * 0.08; });
  } },
};
