import type * as THREE from 'three';
import type { Look } from '../../models';
import { BRIGHT, CLOTHS, pick, STEEL, Stock, WOOD } from '../stock';
import { basket, chair, stool } from '../parts';
import { big, HALF, type Prop } from './dress-hand';

const [GREY, SEAT] = ['#c9c4ba', ['#c8362c', '#2d6aa8', '#e8e2d2', '#3f7a5a']];
/** A bunch of paper, wool or glass in somebody's hand. */
const held = (draw: (b: Stock) => Stock): THREE.Mesh => draw(new Stock()).mesh();
/** People who are here for no reason but their own. */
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
    s.box(0.22, 0.28, 0.012, WOOD[2], -0.35, 0.16, 0.852).model('satchel', 0.33, 0.42, 0.24, 0.3, pick(r, ['#2d6aa8', '#c8362c', '#3f8a52']), 0.9);
    o.person(0, 0.32, { woman: r() < 0.5, scale: 0.66, wear: 'shirt', over: 'sweater', head: 'bare', face: 'clean', neck: 'none', hair: '#17120f' }, { pose: 'floor', act: 'write' });
  } },
  granny: { w: 0.74, h: 1.48, d: 0.96, t: 5860, n: 1.5, not: 'show tyre photo', draw: (o) => {
    const { s, r } = o; stool(s, 0, 0.32, 0.45, WOOD[1]);
    o.person(0, 0.32, { woman: true, wear: 'saree', over: 'shawl', head: 'pallu', hair: GREY }, { pose: 'sit', seatY: 0.45, act: 'stir' });
    s.model('basket', 0, 0.63, 0.68, 0, '', 0.7);
    for (let i = 0; i < 22; i++) s.model('pod', Math.cos(i * 2.4) * (0.02 + i * 0.006), 0.655 + (i % 3) * 0.008, 0.68 + Math.sin(i * 2.4) * (0.02 + i * 0.006), i * 1.3);
    s.at(...o.point(0.26, 0.8), o.at.turn); basket(s, 0, 0, 0.12, '#8fb84a', r, 6); o.home();
  } },
  sweeper: { w: 1.4, h: 1.78, d: 1.12, t: 5180, n: 0.9, draw: (o) => {
    const { s, r } = o;
    o.person(-0.4, 0.74, { over: pick(r, ['sweater', 'vest', 'shawl']), neck: 'gamcha' }, { act: 'sweep', turn: HALF }).hold(held((b) => b.rod(0.012, 0.3, '#5a7a4a', 0, 0, 0, 6).model('broom', 0, -0.9, 0, 0, '', 0.75)));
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
    const { s, r } = o; const c = pick(r, CLOTHS);
    s.afar(() => s.box(1.84, 0.05, 0.84, '#c9b48a', 0, 0.42, 0.41)).model('charpai', 0, 0, 0.42, HALF, '', [0.88, 0.92, 1]).model('cushions', 0.72, 0.36, 0.41, HALF, '#e8e2d2', [0.5, 0.35, 0.6]);
    o.person(0.02, 0.41, { woman: false, over: 'shawl', head: 'gamcha', neck: 'none' }, { pose: 'lie', seatY: 0.42, act: 'sleep', turn: -HALF });
    s.model('mattress', -0.26, 0.45, 0.41, HALF, c, [0.72, 1.9, 0.66]);
  } },
  knitter: { w: 0.74, h: 1.46, d: 0.9, t: 4920, n: 1.3, not: 'tyre cycle show fuel', draw: (o) => {
    const { s, r } = o; const c = pick(r, ['#c8362c', '#d98f2b', '#8c3f86', '#3f8a52']); chair(s, 0, 0.34, Math.PI, pick(r, SEAT));
    o.person(0, 0.34, { woman: true, wear: pick(r, ['salwar', 'saree']), over: 'sweater', head: 'bare' }, { pose: 'sit', act: 'count' });
    s.box(0.2, 0.26, 0.03, c, 0, 0.8, 0.77, 0, 0.35);
    for (let i = 0; i < 3; i++) s.box(0.204, 0.02, 0.034, '#f0e4c8', 0, 0.73 + i * 0.06, 0.745 + i * 0.022, 0, 0.35);
    for (const e of [-1, 1]) s.rod(0.004, 0.26, STEEL, e * 0.05, 0.96, 0.8, 4, 1, 0, e * 0.8);
    s.model('hamper', 0.27, 0, 0.72, 0, c, 0.62);
  } },
  balloon: { w: 0.56, h: 1.74, d: 0.68, t: 4600, n: 1.1, only: 'food cloth gift books photo barber medicine kirana mart show jewel', draw: (o) => {
    const c = pick(o.r, BRIGHT);
    o.person(0, 0.3, { woman: o.r() < 0.5, scale: 0.64, wear: 'shirt', over: 'sweater', head: pick(o.r, ['cap', 'bare', 'monkey']), face: 'clean', neck: 'none', hair: '#17120f' }, { act: 'ring', turn: (o.r() - 0.5) * 0.6 }).hold(held((b) => b.box(0.006, 0.4, 0.006, '#e8e2d2', 0, 0.2, -0.03).model('balloon', 0, 0.57, -0.03, 0, c, 1.25)));
  } },
  duster: { w: 0.6, h: 2.46, d: 0.8, t: 4780, n: 0.9, only: 'cloth fine books kirana medicine mart utensils barber', draw: (o) => {
    const { s, r } = o;
    const [woman, cloth] = [r() < 0.5, r() < 0.5 ? pick(r, CLOTHS) : ''];
    if (r() < 0.5) stool(s, 0, 0.5, 0.42, WOOD[1]);
    else big(s, 'crate-wood', '#8f6a42', 0, 0, 0.5, 0, '', [0.62, 1.17, 1.05]);
    const look: Partial<Look> = woman ? { woman, wear: pick(r, ['salwar', 'saree']), over: 'none', head: 'bare' } : { woman, over: pick(r, ['none', 'vest', 'sweater']), neck: 'gamcha' };
    const hand = held((b) => {
      if (cloth) return b.box(0.13, 0.1, 0.03, cloth, 0, 0.05, 0, 0, 0, 0.3).box(0.09, 0.13, 0.02, cloth, 0.03, -0.03, 0.01, 0, 0, -0.2);
      b.rod(0.01, 0.26, WOOD[0], 0, 0.06, 0, 5);
      for (let i = 0; i < 9; i++) b.box(0.05, 0.16, 0.012, BRIGHT[i % 10], Math.cos(i * 0.7) * 0.04, 0.24, Math.sin(i * 0.7) * 0.04, -i * 0.7, 0, 0.3);
      return b;
    });
    o.person(0, 0.52, { ...look, scale: 0.92 }, { act: 'reach', y: 0.42, turn: Math.PI }).hold(hand);
  } },
};
