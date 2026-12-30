import { Space, walls } from '../indoors/space';
import { solid } from '../models';
import type { Install } from '../play';
import type { Fitter } from '../rooms';
import { Stock } from '../shops/stock';
import { openHomes } from './host';
import { HOUSES, HUTS, type Layout } from './layouts';
import type { Home } from './things';

const fitter = (layout: Layout): Fitter => (f) => {
  const q = new Space(f);
  const h: Home = { q, s: new Stock(), r: f.r, stoves: [], seats: [] };
  walls(q, f.plan.seed >> 5, 'cement');
  layout(h);
  f.add(h.s.mesh(solid));
  q.finish();
};
/** One home in so many opens its door to visitors. */
const SHARE = 4;

/** Ordinary homes one can walk into. Nobody's real home is shown: which doors open and what is behind them is invented. */
export const homes: Install = (play) => {
  openHomes(play);
  const { rooms } = play;
  rooms.add('house', { make: HOUSES.map(fitter), hours: [6, 22], door: 'single', w: 5.2, d: 5.6, quiet: true });
  rooms.add('hut', { make: HUTS.map(fitter), hours: [6, 21], door: 'single', w: 4.2, d: 4.2, quiet: true });
  rooms.rule((b) => (b.place >= 0 || (b.seed >>> 7) % SHARE ? null : b.kind === 'house' || b.kind === 'apartment' ? 'house' : b.kind === 'hut' ? 'hut' : null));
};
