import { BRIGHT, CLOTHS, pick, STEEL, WOOD, type Stock } from '../stock';
import { garland, hangCloth, hangShirt, laid, tyre } from '../parts';
import { big, HALF, INK, type Hand, type Prop } from './dress-hand';

const [CANE, JUTE, THREAD] = ['#c9a262', '#8a6a3c', '#e8e2d2'];
/** A cord of length L that goes up from y. */
const cord = (s: Stock, x: number, y: number, z: number, L: number, c = INK, t = 0.003): Stock => s.rod(t, L, c, x, y + L / 2, z, 5);
/** A pole under the ceiling on two cords. */
const pole = (s: Stock, L: number, y: number, c: string, t = 0.014, z = 0): Stock => {
  for (const e of [-1, 1]) cord(s, e * (L / 2 - 0.08), y, z, -y);
  return s.rod(t, L, c, 0, y, z, 10, 1, 0, HALF);
};

/** Things under the ceiling: y counts down from it and h is how far they hang. Those with lo stand on the wall instead. */
export const AIR: Record<string, Prop> = {
  shades: { w: 1.5, h: 0.72, d: 0.5, t: 200, not: 'mill tyre cycle', n: 1.3, draw: (o) => {
    const { s, r } = o; const [name, c] = [r() < 0.5 ? 'shade-cane' : 'shade-cloth', pick(r, ['#d9b27a', '#c8502c', '#e8e2d2', '#3f7d6a'])];
    for (let i = 0; i < 3; i++) { const [x, k] = [(i - 1) * 0.5, [1.15, 0.92, 1.03][i]]; s.model(name, x, 0, 0, i, name === 'shade-cane' ? '' : c, [1, k, 1]); o.lit.ball(0.034, '#ffe9b8', x, -0.45 * k, 0); }
    o.warm(0, -0.75, 0, 4);
  } },
  lamps: { w: 1.3, h: 0.62, d: 0.3, t: 160, only: 'fine show bakery barber diner mobile shoes', n: 1.2, draw: (o) => {
    const c = pick(o.r, ['#23262a', '#c8362c', '#e8e2d2', '#3f7a6a', '#c9973e']);
    for (let i = 0; i < 3; i++) { const [x, y] = [(i - 1) * 0.46, [-0.6, -0.52, -0.56][i]]; cord(o.s, x, y + 0.49, 0, -y - 0.49).model('lamp-modern', x, y - 0.02, 0, 0, c); o.lit.ball(0.026, '#ffe9b8', x, y + 0.09, 0); }
    o.warm(0, -0.75, 0, 4);
  } },
  stars: { w: 1.5, h: 0.72, d: 0.24, t: 60, not: 'rough', n: 1.3, draw: ({ s, r }) => {
    const from = Math.floor(r() * 10);
    for (let i = 0; i < 3; i++) { const [x, y, k] = [(i - 1) * 0.56, [-0.14, -0.08, -0.2][i], i === 1 ? 1.15 : 0.9]; cord(s, x, y, 0, -y, THREAD).model('star', x, y, 0, (i - 1) * 0.35, BRIGHT[(from + i * 3) % 10], k); }
  } },
  swags: { w: 2.2, h: 0.46, d: 1.6, t: 60, n: 1.3, not: 'cycle tyre furniture', kin: 'garland', draw: (o) => {
    for (const e of [-1, 1]) garland(o.sub(0, 0, 0, e * 0.62), -1.26, 1.26, -0.02, 0, 0.2);
    o.home().model('garland', 0, -0.02, 0, 0, '', [1.3, 0.4, 1.3]);
  } },
  bulbs: { w: 2.2, h: 0.3, d: 1.2, t: 1500, n: 1.3, draw: (o) => {
    const at: [number, number][] = [[-1.05, -0.55], [-0.35, 0.55], [0.35, -0.55], [1.05, 0.55]];
    for (let k = 0; k < 3; k++) {
      const [[x0, z0], [x1, z1]] = [at[k], at[k + 1]]; const a = Math.atan2(z0 - z1, x1 - x0);
      for (let i = 0; i < 10; i++) {
        const t = i / 9; const [x, y, z] = [x0 + (x1 - x0) * t, -0.02 - 0.68 * t * (1 - t), z0 + (z1 - z0) * t];
        if (i < 9) { const u = t + 0.0556; o.s.rod(0.003, 0.148, INK, x0 + (x1 - x0) * u, -0.02 - 0.68 * u * (1 - u), z0 + (z1 - z0) * u, 4, 1, 0, HALF - 0.68 * (1 - 2 * u) * 0.75, a); }
        o.s.rod(0.009, 0.022, INK, x, y - 0.012, z, 6); o.lit.ball(0.015, ['#ff5a4a', '#ffd84a', '#5ae08a', '#5ab0ff', '#ff8ae0'][(i + k * 2) % 5], x, y - 0.035, z, 1.35);
      }
    }
  } },
  flags: { w: 2.5, h: 0.34, d: 1.4, t: 900, n: 1.1, not: 'medicine show', kin: 'flags', draw: ({ s, r }) => {
    const from = Math.floor(r() * 10);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) {
      const [t, z] = [(i + 0.5) / 12, (k - 1) * 0.6]; const [x, y] = [(t - 0.5) * 2.3, -0.02 - 0.48 * t * (1 - t)];
      s.rod(0.002, 0.194, THREAD, x, y, z, 4, 1, 0, HALF - 0.2 * (1 - 2 * t)).box(0.12, 0.17, 0.0015, BRIGHT[(from + i + k * 3) % 10], x, y - 0.085, z, (r() - 0.5) * 0.3, (r() - 0.5) * 0.4);
    }
  } },
  balloons: { w: 0.8, h: 0.62, d: 0.68, t: 60, only: 'gift bakery clothes photo mart shoes diner', n: 1.3, draw: ({ s, r }) => {
    for (let i = 0; i < 9; i++) { const [a, k] = [i * 2.4, i ? 0.27 : 0]; s.model('balloon', Math.cos(a) * k, -0.17 - (i % 3) * 0.13, Math.sin(a) * k * 0.85, i, BRIGHT[(i * 3 + Math.floor(r() * 2)) % 10], 0.92); }
  } },
  bunches: { w: 1.1, h: 0.8, d: 0.36, t: 120, only: 'grain chai dhaba', n: 1.8, draw: ({ s, r }) => {
    pole(s, 1.06, -0.12, CANE);
    for (const [x, L] of [[-0.3, 0.1], [0.16, 0.16]]) cord(s, x, -0.12 - L, 0, L, JUTE, 0.006).model('bananas', x, -0.12 - L - 0.32, 0, r(), '', 0.92, 0, HALF);
    for (let n = 0; n < 12; n++) s.model('onion', 0.42 + Math.cos(n * 2) * 0.03, -0.25 - n * 0.042, Math.sin(n * 2) * 0.03, n, '', 1, n % 3);
    cord(s, 0.42, -0.7, 0, 0.58, JUTE, 0.004);
  } },
  washing: { w: 1.86, h: 0.86, d: 0.24, t: 260, only: 'chai dhaba barber tailor cycle tyre mill clothes hardware', draw: ({ s, q }) => {
    pole(s, 1.8, -0.12, THREAD, 0.004);
    const [cloth, shirt] = [hangCloth(q, s, 0, 0.56, 0.32), hangShirt(q, s, 0)];
    for (let i = 0; i < 4; i++) (i % 2 ? cloth : shirt)((i - 1.5) * 0.45, -0.12);
  } },
  paper: { w: 1.36, h: 0.8, d: 0.44, t: 60, not: 'rough mill medicine', n: 1.2, draw: (o) => {
    const { s, r } = o; const from = Math.floor(r() * 10);
    for (let i = 0; i < 3; i++) { const [x, y, k] = [(i - 1) * 0.48, [-0.2, -0.3, -0.12][i], [1, 1.15, 0.95][i]]; cord(s, x, y, 0, -y).model('lantern', x, y, 0, i, BRIGHT[(from + i * 3) % 10], k); }
  } },
  slings: { w: 1, h: 0.86, d: 0.34, t: 240, only: 'food grain utensils tailor', draw: ({ s, r }) => {
    for (let i = 0; i < 3; i++) {
      const [x, y] = [(i - 1) * 0.33, [-0.82, -0.68, -0.76][i]];
      for (let k = 0; k < 4; k++) { const a = k * HALF + 0.785; const L = -y - 0.13; s.rod(0.005, L, JUTE, x + Math.cos(a) * 0.055, y + 0.13 + L / 2, Math.sin(a) * 0.055, 5, 1, -Math.sin(a) * 0.17, Math.cos(a) * 0.17); }
      s.model('matka', x, y, 0, i * 2, '', 0.58 + r() * 0.06);
    }
  } },
  fan: { w: 1.4, h: 0.56, d: 1.4, t: 120, not: 'fuel', kin: 'ceiling fan', draw: (o) => o.q.f.fan(o.at.x, o.at.z, 0.7 + o.r() * 1.5, pick(o.r, ['#7a5a3a', '#e8e2d2', '#2d4a78', '#5f666a', '#7a2f3a'])) },
  brollies: { w: 1.7, h: 0.64, d: 0.7, t: 40, only: 'gift clothes saree photo shoes bakery mart barber books', n: 1.3, draw: ({ s, r }) => {
    const from = Math.floor(r() * 10);
    for (let i = 0; i < 3; i++) { const [x, y] = [(i - 1) * 0.54, [-0.12, -0.03, -0.15][i]]; cord(s, x, y, 0, -y).model('brolly-open', x, y, 0, i * 1.3, BRIGHT[(from + i * 3) % 10], 0.6); }
  } },
  flyers: { w: 1.6, h: 0.6, d: 0.7, t: 40, only: 'gift books kirana barber mobile photo cycle', kin: 'sport', draw: ({ s, r }) => {
    for (let i = 0; i < 4; i++) { const [x, y, z] = [(i - 1.5) * 0.4, -0.16 - (i % 3) * 0.05, (i % 2 ? 1 : -1) * 0.14]; cord(s, x, y, z, -y, THREAD, 0.0015).model('kite', x, y, z, (r() - 0.5) * 0.7, pick(r, BRIGHT), 0.72, -0.85); }
  } },
  tyres: { w: 1.44, h: 0.78, d: 0.62, t: 500, only: 'cycle tyre bikeshow fuel hardware', n: 2.2, draw: ({ s }) => {
    pole(s, 1.4, -0.14, STEEL, 0.018);
    for (let i = 0; i < 5; i++) tyre(s, (i - 2) * 0.24, -0.13 - (i % 2 ? 0.3 : 0.27), 0, i % 2 ? 0.3 : 0.27, false, HALF * 0.88);
  } },
  wheels: { w: 1.5, h: 0.8, d: 0.68, t: 60, only: 'cycle', n: 1.6, draw: ({ s }) => {
    pole(s, 1.4, -0.11, STEEL, 0.016);
    for (let i = 0; i < 6; i++) s.model('wheel-cycle', (i - 2.5) * 0.21, -0.41, 0, HALF * 0.86);
  } },
  pipes: { w: 2.3, h: 0.36, d: 0.46, t: 420, only: 'hardware tyre cycle mill fuel electronics', draw: ({ s, r }) => {
    const [cs, from] = [['#c9ced1', '#e8ecee', '#3f7fae', '#8a5a3a', '#d9752a'], Math.floor(r() * 5)];
    for (let i = 0; i < 7; i++) { const [x, y, z, L, c] = [(i % 2) * 0.05 - 0.025, i < 4 ? -0.3 : -0.226, i < 4 ? (i - 1.5) * 0.09 : (i - 5) * 0.09, 2.2 - (i % 3) * 0.14, cs[(from + i * 2) % 5]]; s.rod(0.042, L, c, x, y, z, 14, 1, 0, HALF).rod(0.035, L + 0.004, INK, x, y, z, 12, 1, 0, HALF); }
    for (const x of [-0.7, 0.7]) { s.box(0.02, 0.008, 0.44, '#5f666a', x, -0.346, 0); for (const e of [-1, 1]) cord(s, x, -0.346, e * 0.21, 0.346, '#5f666a', 0.005); }
  } },
  rack: { w: 1.3, h: 0.72, d: 0.54, t: 420, only: 'utensils dhaba diner bakery sweets hardware', n: 1.4, draw: ({ s, r }) => {
    for (const z of [-0.2, 0.2]) pole(s, 1.26, -0.2, STEEL, 0.01, z);
    for (const x of [-0.6, 0.6]) s.rod(0.01, 0.42, STEEL, x, -0.2, 0, 8, 1, HALF);
    const from = Math.floor(r() * 4);
    for (let i = 0; i < 8; i++) {
      const [x, z] = [(i - 3.5) * 0.15, i % 2 ? 0.2 : -0.2];
      s.rod(0.003, 0.06, STEEL, x, -0.23, z, 5);
      if ((i + from) % 3) s.model('pan-brass', x, -0.47, z, HALF, '', 1, HALF); else s.model('kadhai', x, -0.42, z, 0, '', 0.8, HALF);
    }
  } },
  hampers: { w: 1.6, h: 0.62, d: 0.46, t: 200, only: 'utensils hardware grain furniture gift', kin: 'craft', n: 1.3, draw: ({ s, r }) => {
    pole(s, 1.5, -0.1, CANE);
    for (let i = 0; i < 4; i++) { const [x, c] = [(i - 1.5) * 0.39, pick(r, [CANE, '#b98a4a', '#c8362c', '#2d6aa8', '#3f8a52'])]; for (const e of [-1, 1]) s.rod(0.003, 0.26, JUTE, x + e * 0.08, -0.22, 0, 4, 1, 0, e * 0.72); s.model('hamper', x, -0.58, 0, 0, c, 0.9); }
  } },
  rail: { w: 1.78, h: 0.86, d: 0.3, t: 260, only: 'tailor clothes saree gift', kin: 'cloth', n: 1.4, draw: ({ s, q, r, type }) => {
    pole(s, 1.6, -0.12, STEEL);
    const shirts = type !== 'saree' && r() < 0.5; const [n, one] = shirts ? [4, hangShirt(q, s, 0)] : [6, hangCloth(q, s, 0, 0.7, 0.26)];
    for (let i = 0; i < n; i++) one((i - (n - 1) / 2) * (1.5 / n), -0.13);
  } },
  chandelier: { w: 0.7, h: 0.74, d: 0.7, t: 120, only: 'jewel saree photo diner show gift', n: 1.6, kin: 'chandelier', draw: (o) => {
    if (o.r() < 0.5) o.s.model('chandelier', 0, -0.72, 0); else o.s.model('chandelier-plain', 0, -0.6, 0);
    o.warm(0, -0.75, 0, 5);
  } },
  ladder: { w: 2.4, h: 0.3, d: 0.5, t: 320, only: 'hardware furniture mill electronics tyre cycle', n: 0.9, draw: ({ s }) => { for (const z of [-0.18, 0.18]) s.rod(0.022, 2.4, CANE, 0, -0.18, z, 10, 0.86, 0, HALF); for (let i = 0; i < 8; i++) s.rod(0.014, 0.4, '#a8824a', (i - 3.5) * 0.28, -0.18, 0, 8, 1, HALF); for (const x of [-0.7, 0.7]) for (const z of [-0.18, 0.18]) cord(s, x, -0.18, z, 0.18, JUTE, 0.006); } },
  ferns: { w: 1.3, h: 0.8, d: 0.5, t: 120, not: 'rough mill', n: 1.1, kin: 'plant', draw: ({ s }) => {
    for (const e of [-1, 1]) {
      const [x, y] = [e * 0.4, e > 0 ? -0.68 : -0.78];
      for (let i = 0; i < 3; i++) { const a = i * 2.094; const L = -y - 0.16; s.rod(0.003, L, JUTE, x + Math.cos(a) * 0.06, y + 0.16 + L / 2, Math.sin(a) * 0.06, 4, 1, -Math.sin(a) * 0.2, Math.cos(a) * 0.2); }
      s.model('plant-bushy', x, y, 0, e * 2, '', 0.7);
    }
  } },
  loft: { w: 1.72, h: 0.6, d: 0.5, t: 160, lo: 2.05, hi: 2.9, not: 'jewel show', n: 1.6, kin: 'loft', draw: ({ s, r }) => {
    s.box(1.7, 0.03, 0.48, WOOD[1], 0, 0.05, 0.245); for (const e of [-1, 0, 1]) s.box(0.035, 0.035, 0.46, '#5f666a', e * 0.7, 0.018, 0.24);
    let x = -0.83;
    for (let last = -1; ;) {
      let k = Math.floor(r() * 5); if (k === last) k = (k + 1) % 5; last = k;
      const W = [0.62, 0.42, 0.36, 0.34, 0.52][k]; const m = x + W / 2; if (x + W > 0.86) break;
      if (k === 0) { big(s, 'trunk', '#5a6a70', m, 0.066, 0.25, 0, pick(r, ['#2f5f7a', '#3f6b4a', '#7a2f3a', '#8a5a3a']), 0.66); for (let n = 0; n < 2; n++) s.fit('fold', m, 0.34 + n * 0.055, 0.25, 0.46, 0.055, 0.32, 0.05 * n, pick(r, CLOTHS)); }
      else if (k === 1) { const n = Math.floor(r() * 4); big(s, `box${n}`, '#b98f5a', m, 0.066, 0.25, 0.04); s.fit(`box${(n + 1) % 4}`, m, 0.346, 0.24, 0.32, 0.17, 0.26, -0.08); }
      else if (k === 2) for (let n = 0; n < 6; n++) s.fit('fold', m, 0.066 + n * 0.062, 0.24, 0.33, 0.062, 0.34, (n % 2) * 0.05, pick(r, CLOTHS));
      else if (k === 3) s.model('steelpot', m, 0.066, 0.24, 1).model('handi', m, 0.4, 0.24, 2, '', 0.9);
      else laid(s, 'suitcase', m, 0.066, 0.28, 0, pick(r, ['#7a2f3a', '#2b3560', '#6d4a30']), 0.78);
      x += W;
    }
  } },
};
/** What hangs in the top of the door, seen from the street: lemon with chillies, leaves, or a rolled blind; left is how many triangles it may take. */
export function lintel(o: Hand, left: number): void {
  const { s, r, q } = o;
  const { doorW, doorH } = q.f.plan;
  o.go({ x: 0, y: doorH, z: -0.1, turn: 0 });
  const kind = r();
  if (left < 260) return;
  if (kind < 0.34) {
    const x = (r() - 0.5) * (doorW - 0.9);
    cord(s, x, -0.34, 0, 0.34, INK, 0.0015).model('guava', x, -0.12, 0, 0, '', 0.75).model('coal', x, -0.36, 0);
    for (let i = 0; i < 7; i++) s.model('chilli', x + (i % 2 ? 0.03 : -0.03), -0.18 - i * 0.02, (i % 3) * 0.012 - 0.012, i % 2 ? 0.4 : 2.7, '', 0.9, 0, i % 2 ? 0.5 : -0.5);
  } else if (kind < 0.62) {
    garland(s, -doorW / 2 + 0.06, doorW / 2 - 0.06, -0.03, 0, 0.1);
    for (const e of [-1, 1]) s.model('garland', e * (doorW / 2 - 0.07), -0.03, 0, 0, '', [0.9, 0.42, 0.9]);
  } else if (kind < 0.8) {
    const W = doorW - 0.24;
    s.rod(0.075, W, CANE, 0, -0.1, -0.1, 14, 1, 0, HALF);
    for (let i = 0; i < 12; i++) s.rod(0.006, W, i % 4 ? '#b98a4a' : '#8a6a34', 0, -0.16 - i * 0.0125, -0.03, 5, 1, 0, HALF);
    for (const e of [-1, 1]) s.box(0.025, 0.2, 0.17, '#a8283a', e * W * 0.32, -0.1, -0.1).rod(0.004, 0.5, THREAD, e * (W / 2 - 0.06), -0.3, -0.02, 5);
  }
}
