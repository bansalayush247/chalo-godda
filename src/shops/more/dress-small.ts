import { BRIGHT, CLOTHS, pick } from '../stock';
import { basket, laid, stool } from '../parts';
import type { Prop } from './dress-hand';

/** Low things that still find a place where shelves hang over the floor. */
export const SMALL: Record<string, Prop> = {
  bucket: { w: 0.42, h: 0.42, d: 0.42, t: 20, n: 0.5, not: 'jewel show', draw: ({ s, r }) => {
    s.model('bucket-new', -0.02, 0, 0.19, r() * 3, pick(r, ['#2d6aa8', '#c8362c', '#3f8a52', '#d14f7c'])).model(pick(r, ['cleaner0', 'cleaner1', 'cleaner2']), 0.17, 0, 0.32, r());
  } },
  bins: { w: 0.86, h: 0.46, d: 0.36, t: 20, n: 0.6, only: 'rough mill', draw: ({ s }) => { s.model('dustbin', 0.01, 0, 0.17); } },
  satchel: { w: 0.5, h: 0.5, d: 0.34, t: 20, n: 0.6, not: 'show', draw: ({ s, r }) => { s.model('satchel', -0.04, 0.45, 0.17, (r() - 0.5) * 0.4, pick(r, BRIGHT), 1, -0.06).model('thermos', 0.17, 0, 0.17, r(), pick(r, BRIGHT), 0.8); } },
  chappals: { w: 0.62, h: 0.12, d: 0.38, t: 20, n: 0.7, not: 'show', draw: ({ s, r }) => {
    s.box(0.58, 0.008, 0.35, pick(r, ['#8a6a34', '#6d4a2c', '#3f6b5a', '#7a2f3a']), 0, 0.005, 0.19);
    s.model('slippers', -0.15, 0.009, 0.19, (r() - 0.5) * 0.4, pick(r, ['#2d6aa8', '#c8362c', '#3f8a52'])).model(r() < 0.5 ? 'pair-sandal' : 'pair-formal', 0.14, 0.009, 0.18, (r() - 0.5) * 0.4, pick(r, ['#1d1b1a', '#5a3018']));
  } },
  kettle: { w: 0.46, h: 0.56, d: 0.4, t: 90, n: 0.6, not: 'show', draw: ({ s, r }) => {
    stool(s, 0, 0.19, 0.28); s.model('kettle-electric', -0.04, 0.28, 0.17, 0.6, pick(r, ['#c8362c', '#c3c8cb', '#2d6aa8', '#e8e2d2']), 0.9);
    for (const [x, z] of [[0.1, 0.27], [0.12, 0.17]]) s.model('kulhad', x, 0.28, z, x * 9, '', 0.8);
  } },
  tulsi: { w: 0.44, h: 0.86, d: 0.44, t: 20, n: 0.8, not: 'show medicine mobile', kin: 'plant', draw: ({ s, r }) => { s.model('plant-tall', 0, 0, 0.22, r() * 6, '', 0.78); } },
  parcels: { w: 0.5, h: 0.5, d: 0.4, t: 30, n: 0.6, not: 'food salon', draw: ({ s, r }) => {
    const from = Math.floor(r() * 4);
    s.fit(`box${from}`, -0.01, 0, 0.2, 0.42, 0.2, 0.3, 0.05).fit(`box${(from + 1) % 4}`, 0.02, 0.2, 0.19, 0.32, 0.15, 0.24, -0.14).fit(`parcel${from}`, -0.02, 0.35, 0.18, 0.13, 0, 0, 0.3);
  } },
  elephant: { w: 0.52, h: 0.72, d: 0.38, t: 90, n: 0.7, only: 'gift clothes photo saree jewel furniture', draw: ({ s, r }) => { stool(s, 0, 0.19, 0.3); s.model(r() < 0.6 ? 'elephant' : 'horse', 0, 0.3, 0.19, 0.35, '', 1.15); } },
  typewriter: { w: 0.52, h: 0.72, d: 0.42, t: 40, n: 0.6, only: 'books photo tailor medicine jewel hardware electronics furniture gift', draw: ({ s, r }) => { s.fit('crate-wood', 0, 0, 0.21, 0.5, 0.34, 0.4).model('typewriter', -0.01, 0.34, 0.21, 0.1, pick(r, ['#2f4a45', '#7a2f33', '#3a3f44', '#5f7f8a'])); } },
  polish: { w: 0.5, h: 0.4, d: 0.34, t: 40, n: 0.6, only: 'shoes barber chai', draw: ({ s }) => { s.fit('crate-wood', -0.05, 0, 0.15, 0.34, 0.18, 0.22).model('tin1', -0.13, 0.18, 0.15, 1, '', 0.6).model('tin2', -0.04, 0.18, 0.18, 2, '', 0.6).model('pair-formal', 0.14, 0, 0.18, 0.2, '#3a2418', 0.9); } },
  blankets: { w: 0.52, h: 0.5, d: 0.44, t: 20, n: 0.6, only: 'cloth furniture chai dhaba barber kirana mill gift', draw: ({ s, r }) => { for (let k = 0; k < 5; k++) s.fit('fold', 0, k * 0.09, 0.21, 0.46, 0.09, 0.38, (r() - 0.5) * 0.08, pick(r, CLOTHS)); } },
  balls: { w: 0.58, h: 0.28, d: 0.42, t: 20, n: 0.7, only: 'gift shoes mart clothes books bakery barber mobile photo', draw: ({ s, r }) => { s.model('football', -0.15, 0, 0.16, r() * 6).model('beachball', 0.13, 0, 0.15, 1, pick(r, BRIGHT), 1.15, 0.3).model('beachball', 0, 0, 0.32, 2, pick(r, BRIGHT), 0.5, 0.9); } },
  brass: { w: 0.44, h: 0.56, d: 0.44, t: 20, n: 0.6, only: 'utensils jewel saree furniture gift sweets dhaba', draw: ({ s, r }) => { s.fit('handi-brass', 0, 0, 0.21, 0.4, 0, 0, r() * 3).model('lota-brass', 0, 0.255, 0.21, 0, '', 1.35); } },
  tablefan: { w: 0.4, h: 0.5, d: 0.32, t: 20, n: 0.6, kin: 'fan', draw: ({ s, r }) => { s.model('fan-table', 0, 0, 0.15, (r() - 0.5) * 0.5, pick(r, ['#2d6aa8', '#e8e2d2', '#3f8a52', '#a8283a', '#d98f2b'])); } },
  dumbbells: { w: 0.42, h: 0.16, d: 0.4, t: 20, n: 0.5, only: 'barber mobile gift shoes clothes cycle', draw: ({ s, r }) => { s.model('dumbbells', 0, 0, 0.19, r(), pick(r, ['#23262a', '#c8362c', '#2d6aa8'])); } },
  harmonium: { w: 0.7, h: 0.3, d: 0.44, t: 20, n: 0.7, kin: 'music', only: 'chai dhaba sweets photo books electronics furniture barber saree gift tailor', draw: ({ s }) => { s.model('harmonium', 0, 0, 0.17); } },
  coconuts: { w: 0.62, h: 0.2, d: 0.44, t: 20, n: 0.6, only: 'kirana sweets dhaba mill fuel', draw: ({ s }) => { for (const [x, z, a] of [[-0.12, 0.12, 0.3], [0.2, 0.16, 2.4], [0, 0.32, 4]]) s.model('coconut', x, 0, z, a); } },
  reels: { w: 0.48, h: 0.3, d: 0.4, t: 20, n: 0.7, only: 'electronics hardware mobile fuel', draw: ({ s, r }) => { for (let k = 0; k < 4; k++) laid(s, 'coil', (k % 2) * 0.02, k * 0.056, 0.32, (k - 1.5) * 0.12, pick(r, ['#c8362c', '#e2a72e', '#2d6aa8', '#3f8a52']), 1.15); } },
  paint: { w: 0.54, h: 0.4, d: 0.36, t: 20, n: 0.6, only: 'hardware furniture cycle tyre mill', draw: ({ s, r }) => { s.model('paintcan', -0.13, 0, 0.17, 1, pick(r, BRIGHT), 1.15).model('paintcan', 0.13, 0, 0.19, 2, pick(r, BRIGHT)).model('paintcan', -0.12, 0.22, 0.17, 4, pick(r, BRIGHT), 0.85); } },
  oils: { w: 0.56, h: 0.32, d: 0.36, t: 20, n: 0.8, only: 'fuel tyre cycle bikeshow', draw: ({ s, r }) => { for (let i = 0; i < 5; i++) s.model(i % 2 ? 'oil-litre' : 'gallon', (i - 2) * 0.115, 0, 0.12 + (i % 2) * 0.12, (r() - 0.5) * 0.4, pick(r, ['#c8362c', '#e2a72e', '#2d6aa8', '#3f8a52', '#23262a'])); } },
  fruit: { w: 0.44, h: 0.36, d: 0.42, t: 300, n: 0.7, only: 'food grain medicine barber tailor', draw: ({ s, r }) => { basket(s, 0, 0.2, 0.19, pick(r, ['#c8302a', '#7fae3a', '#f0a020']), r, 7); } },
  suitcases: { w: 0.68, h: 0.56, d: 0.44, t: 20, n: 0.6, only: 'cloth gift furniture photo', draw: ({ s, r }) => { s.model('suitcase', 0, 0, 0.13, 0.05, pick(r, ['#7a2f3a', '#2b3560', '#6d4a30'])).model('suitcase', -0.04, 0, 0.32, -0.08, pick(r, ['#c8362c', '#2d6aa8', '#3a3f44']), 0.78); } },
  watering: { w: 0.4, h: 0.38, d: 0.8, t: 20, n: 0.4, not: 'show jewel medicine mobile', draw: ({ s }) => { s.model('watering', 0, 0, 0.4); } },
};
