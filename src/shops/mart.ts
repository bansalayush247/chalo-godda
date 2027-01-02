import { sell } from './deal';
import { EATS } from './eats';
import { bottles, cartons, cooler, counter, jars, packs, rack, register, tins, type Fill, type Shop } from './parts';
import { light } from './plans';
import { pick } from './stock';

const HALF = Math.PI / 2;
/** A small supermarket: double shelves in rows, cold cases along one wall, the till beside the door. */
export const superstore = (q: Shop): void => {
  const { f, w, d, h, r, s, m } = q;
  if (w < 3.9 || d < 4.4) return EATS.kirana[1](q);
  f.look({ wall: '#f4f2ea', dado: '', floor: 'tiles', ceiling: '#ffffff' });
  const tone = pick(r, ['#2f7a4a', '#c8502c', '#23508f']);
  const top = Math.min(h - 0.55, 2.2);
  q.back().box(w - 0.1, 0.34, 0.05, tone, 0, h - 0.28, 0.04);
  rack(q, q.back(), w - 0.9, 0.12, top, 0.4, 4, '#e6e6e0', packs, 0.27, '#cfd4d0');
  f.solid(-w / 2, -d, w / 2, -d + 0.42);
  const tx = m * (w / 2 - 1.3);
  counter(q, s.at(tx, -1.35, m > 0 ? -HALF : HALF), 1.3, 0.5, 0.92, 'steel', tone);
  register(s.at(0, 0), tx, 0.92, -1.62, m * HALF);
  s.model('computer', tx, 0.92, -0.98, m * HALF, '', 0.8);
  f.solid(tx - 0.27, -2, tx + 0.27, -0.7);
  const deep = d - 2.75;
  rack(q, q.side(m, -2.3 - deep / 2), deep, 0.12, top, 0.34, 4, '#e6e6e0', bottles, 0.27, '#cfd4d0');
  f.solid(m * (w / 2) - (m > 0 ? 0.36 : 0), -d, m * (w / 2) + (m > 0 ? 0 : 0.36), -2.3);
  const cold = Math.min(d - 1.6, 4.2);
  const g = q.side(-m as 1 | -1, -0.9 - cold / 2);
  g.box(cold, 0.24, 0.5, tone, 0, 1.95, 0.27);
  const cases = Math.max(1, Math.round(cold / 0.72));
  for (let i = 0; i < cases; i++) {
    const x = ((i + 0.5) / cases - 0.5) * cold;
    if (cases > 3 && i === cases - 1) g.afar(() => g.box(0.7, 0.86, 0.6, '#f4f6f6', x, 0.43, 0.32)).fit('freezer', x, 0, 0.32, (cold / cases) * 0.96, 0.87, 0.6, 0, '#f4f6f6');
    else cooler(g, x, 0.31, (cold / cases) * 0.98, ['#c8362c', '#e8ecee', '#23508f'][(i + f.plan.seed) % 3], i, i % 3 === 2 ? ['pouch3', 'jar1', 'pouch6', 'bottle1'] : undefined);
  }
  f.solid(-m * (w / 2) - (m > 0 ? 0 : 0.64), -0.9 - cold, -m * (w / 2) + (m > 0 ? 0.64 : 0), -0.9);
  const [z0, z1] = [-2.75, -d + 1.55];
  const L = z0 - z1;
  const span = w - 1 - 0.36 - 0.64;
  const n = L > 1 ? Math.max(1, Math.floor((span - 0.5) / 1.65)) : 0;
  const fills: Fill[] = [packs, tins, jars, cartons, packs, bottles];
  for (let i = 0; i < n; i++) {
    const x = -m * (w / 2 - 0.64) + m * (((i + 0.5) / n) * (span + 0.9) + 0.05);
    const cell = 0.3 + n * 0.02;
    rack(q, s.at(x, (z0 + z1) / 2, HALF), L, 0.12, 1.45, 0.28, 3, '#e6e6e0', fills[(i * 2) % fills.length], cell, '', true);
    rack(q, s.at(x, (z0 + z1) / 2, -HALF), L, 0.12, 1.45, 0.28, 3, '#e6e6e0', fills[(i * 2 + 1) % fills.length], cell, '', true);
    s.at(x, z0 + 0.02).box(0.62, 1.5, 0.03, tone, 0, 0.86, 0).box(0.44, 0.34, 0.035, '#f7f4e8', 0, 1.3, 0.002);
    f.solid(x - 0.3, z1, x + 0.3, z0);
  }
  s.at(-m * 1.1, -0.75);
  s.afar(() => s.box(0.44, 0.5, 0.32, '#c8362c', 0, 0.25, 0));
  for (let k = 0; k < 5; k++) s.fit('crate', 0, k * 0.075, 0, 0.46, 0.26, 0.32, (k % 2) * 0.04, '#c8362c');
  f.solid(-m * 1.1 - 0.22, -0.92, -m * 1.1 + 0.22, -0.6);
  s.at(0, 0);
  light(q, -d * 0.3, 12);
  for (let i = 0; i < Math.ceil(d / 3); i++) f.tube(0, h - 0.14, -(i + 0.5) * (d / Math.ceil(d / 3)), 0, 9);
  const kx = m * (w / 2 - 0.62);
  const keeper = q.person(kx, -1.35, (m * Math.PI) / 2, { woman: true, wear: 'salwar', over: 'vest', head: 'bare', accent: tone });
  if (n > 1) f.person({ x: 0, z: z0 + 0.55, turn: 0.4 * m, act: 'point', look: { over: 'sweater' } });
  sell(q, { keeper, home: [kx, -1.35, (m * Math.PI) / 2], buyer: [tx - m * 0.62, -1.3], goods: ['rice', 'atta', 'oil', 'sugar', 'dal', 'biscuit', 'namkeen', 'soap', 'chyawan'], way: 'fetch', hello: ['Have you found everything?', 'सब सामान मिल गया?'], label: ['Pay at the till', 'सामान लीजिए'], from: (i) => [m * (w / 2 - 0.66), -2.55 - (i % 4) * 0.35], desk: [tx, 0.94, -1.6] });
};
