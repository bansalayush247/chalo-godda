import { aside, sell } from '../deal';
import { bench, calendar, counter, rack, register, stool, type Fill, type Shop } from '../parts';
import { pick, STEEL, Stock, WOOD } from '../stock';
import { clamp, DARK, disc, face, flank, HALF, ladder, other, part, pendant, shell, sitter, solidAt, work, type Plan } from './goodsKit';

const HIDES = ['#8a4a24', '#5a2f1a', '#b8763a', '#2a1d18', '#6e3a20', '#a05a2c'] as const;
const LEATHER = ['#1d1b1a', '#7a4a28', '#5a3320', '#a8662e', '#3a2a24'] as const;
const SPORT = ['#e9e6de', '#2d6aa8', '#b8322a', '#23262a', '#3f8a7a', '#d9652a'] as const;
/** A pair of shoes, toes towards the pen's front: 0 leather, 1 sports, 2 sandals, 3 boots. */
function pair(s: Stock, x: number, y: number, z: number, kind: number, c: string): void {
  for (const e of [-0.052, 0.052]) {
    const X = x + e;
    if (kind === 2) { shell(shell(s, 0.078, 0.022, 0.23, '#3a2a20', X, y + 0.011, z), 0.082, 0.04, 0.05, c, X, y + 0.04, z + 0.05); continue; }
    shell(shell(s, 0.075, 0.055, 0.23, c, X, y + 0.037, z), 0.07, kind === 3 ? 0.16 : 0.055, 0.11, c, X, y + (kind === 3 ? 0.13 : 0.085), z - 0.055);
    if (kind === 1) shell(s, 0.081, 0.022, 0.24, '#f4f2ec', X, y + 0.011, z);
  }
}
/** Two slippers hung by their straps, toes up. */
function slippers(s: Stock, x: number, y: number, z: number, c: string, strap: string): void {
  s.box(0.012, 0.13, 0.008, '#c9b083', x, y - 0.06, z);
  for (const e of [-1, 1]) {
    const X = x + e * 0.054;
    s.rod(0.045, 0.02, c, X, y - 0.13, z, 7, 1, HALF).box(0.068, 0.18, 0.019, c, X + e * 0.01, y - 0.22, z, 0, 0, e * 0.11).rod(0.038, 0.02, c, X + e * 0.02, y - 0.31, z, 6, 1, HALF);
    for (const g of [-1, 1]) face(s, 0.014, 0.1, 0.034, strap, X + g * 0.021 + e * 0.004, y - 0.175, z, 0, 0, g * 0.42 + e * 0.11);
  }
}
/** Wooden feet on which shoes are built. */
const lasts: Fill = (s, x, y, z, w, h, r) => { const c = pick(r, ['#c9975a', '#b98548', '#d8ab6e', '#a8753c']); for (const e of [-0.21, 0.21]) shell(shell(s, w * 0.3, h * 0.26, 0.2, c, x + e * w, y + h * 0.13, z + 0.01), w * 0.26, h * 0.52, 0.08, c, x + e * w, y + h * 0.27, z - 0.05); };
/** Shoe boxes up on the loft. */
const boxed: Fill = (s, x, y, z, w, h, r) => { for (let k = 0; k < Math.max(1, Math.floor(h / 0.13)); k++) face(s.box(w * 0.94, 0.112, 0.3, pick(r, ['#e8e2d2', '#c8362c', '#d8cdb0', '#2d4a78', '#e8e2d2']), x, y + 0.06 + k * 0.118, z), w * 0.3, 0.06, 0.305, '#f4f1ea', x - w * 0.2, y + 0.06 + k * 0.118, z); };
/** Sheets of leather over a rail and paper soles pinned below, on the wall under the pen. */
function sheets(q: Shop, s: Stock, L: number, y: number): void {
  const { r } = q;
  const n = Math.max(2, Math.floor(L / 0.24));
  s.rod(0.018, L, WOOD[0], 0, y, 0.12, 6, 1, 0, HALF).box(0.03, 0.05, 0.13, WOOD[0], -L / 2 + 0.04, y, 0.06).box(0.03, 0.05, 0.13, WOOD[0], L / 2 - 0.04, y, 0.06);
  for (let i = 0; i < n; i++) { const [x, H, c] = [((i + 0.5) / n - 0.5) * (L - 0.1), 0.5 + r() * 0.3, pick(r, HIDES)]; s.box((L / n) * 1.12, H, 0.016, c, x, y - H / 2 + 0.01, 0.142 + (i % 2) * 0.014, 0, 0, (r() - 0.5) * 0.05).box((L / n) * 0.9, 0.03, 0.05, c, x, y + 0.012, 0.12); face(s, 0.012, H * 0.9, 0.02, DARK, x + (L / n) * 0.2, y - H / 2, 0.142 + (i % 2) * 0.014); }
  for (let i = 0; i < Math.floor(L / 0.2); i++) { const [x, c] = [(i + 0.5 - Math.floor(L / 0.2) / 2) * 0.2, i % 2 ? '#e8dcc0' : '#c9a06a']; disc(s, 0.045, 0.01, c, x, y + 0.36, 0.012, 10); disc(s, 0.036, 0.01, c, x + 0.006, y + 0.22, 0.012, 10); face(s, 0.06, 0.14, 0.009, c, x + 0.002, y + 0.29, 0.012); }
}

/** The maker: a cobbler on his mat under a low lamp, wooden lasts behind him, leather over a rail, slippers strung across the room. */
const maker: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#d9bd8c', '#cdb294', '#d2c09a']), dado: pick(r, ['#7a4a32', '#6a5a3a']), floor: 'cement', ceiling: '#d9ccb0' });
  const [o, sd] = [other(m), d > 3 ? 0.28 : 0.2];
  const wx = m * clamp(w / 2 - 0.8, 0.25, 0.72);
  const wz = -clamp(d * 0.52, 1.72, 2.75);
  const kz = Math.max(wz - 0.3, -d + 0.42);
  const wall = q.back();
  rack(q, wall, w - 0.08, 1.12, clamp(h - 0.55, 1.95, 2.3), sd, 3, '#6d4a30', lasts, 0.32, '#8f6a42');
  if (d > 3) {
    for (let i = 0; i < Math.floor((w - 0.3) / 0.52); i++) { const x = (i + 0.5 - Math.floor((w - 0.3) / 0.52) / 2) * 0.52; if (i % 3 === 1) { wall.box(0.44, 0.34, 0.4, '#7a5a38', x, 0.17, 0.24); for (let k = 0; k < 5; k++) wall.rod(0.045, 0.75, pick(r, HIDES), x + (k - 2) * 0.075, 0.56 + (k % 2) * 0.05, 0.2 + (k % 2) * 0.09, 6, 1, 0.06, (k - 2) * 0.05); } else { wall.box(0.46, 0.44, 0.36, i % 2 ? '#3f5a4a' : '#6a3a2c', x, 0.22, 0.22).box(0.47, 0.05, 0.37, STEEL, x, 0.42, 0.22).box(0.07, 0.07, 0.02, '#c9a24a', x, 0.34, 0.41); for (let k = 0; k < 3; k++) wall.box(0.36, 0.03, 0.28, pick(r, HIDES), x, 0.465 + k * 0.032, 0.22, (r() - 0.5) * 0.3); } }
    f.solid(-w / 2, -d, w / 2, -d + 0.44);
  }
  s.at(wx, wz).box(1.5, 0.012, 1.15, '#a08a5c', 0, 0.008, 0).box(1.5, 0.014, 0.05, '#7a3a2a', 0, 0.009, 0.5).box(1.5, 0.014, 0.05, '#7a3a2a', 0, 0.009, -0.5).box(0.5, 0.06, 0.44, '#8f6a42', 0, 0.03, kz - wz);
  s.box(0.66, 0.05, 0.34, '#a07c50', 0, 0.3, 0.3).box(0.06, 0.28, 0.3, WOOD[0], -0.27, 0.14, 0.3).box(0.06, 0.28, 0.3, WOOD[0], 0.27, 0.14, 0.3);
  s.rod(0.05, 0.03, '#3a3f42', 0, 0.34, 0.3, 10).rod(0.018, 0.16, '#3a3f42', 0, 0.42, 0.3, 6).box(0.07, 0.025, 0.2, '#4f5659', 0, 0.505, 0.3).box(0.078, 0.05, 0.23, '#6e3a20', 0, 0.54, 0.3).box(0.084, 0.018, 0.245, '#c9975a', 0, 0.572, 0.3).box(0.07, 0.05, 0.1, '#6e3a20', 0, 0.51, 0.24);
  for (let i = 0; i < 9; i++) s.box(0.12 + r() * 0.14, 0.008, 0.1 + r() * 0.12, pick(r, HIDES), (i % 2 ? 1 : -1) * (0.42 + r() * 0.26), 0.02 + i * 0.002, (i / 8 - 0.45) * 0.9, r() * 3);
  s.rod(0.011, 0.22, '#8f6a42', m * 0.24, 0.345, 0.26, 6, 1, HALF, 0, 0.5).box(0.09, 0.03, 0.03, '#4b4f52', m * 0.18, 0.345, 0.36, 0.5).rod(0.012, 0.07, '#a8402c', -m * 0.2, 0.34, 0.24, 6, 1, HALF, 0, -0.6).rod(0.004, 0.09, STEEL, -m * 0.165, 0.34, 0.3, 5, 1, HALF, 0, -0.6);
  s.rod(0.05, 0.08, '#d9a92f', -m * 0.44, 0.05, 0.36, 10).rod(0.045, 0.02, '#23262a', -m * 0.44, 0.095, 0.36, 10).rod(0.035, 0.07, '#e8e2d2', m * 0.46, 0.045, 0.32, 8).rod(0.045, 0.012, '#8f6a42', m * 0.46, 0.085, 0.32, 8);
  f.solid(wx - 0.5, kz - 0.25, wx + 0.5, wz + 0.48);
  const ropes = d > 2.9 ? 2 : 1;
  for (let k = 0; k < ropes; k++) {
    const [z, y, half] = [-0.74 - k * Math.min(1.25, d * 0.27), Math.min(h - 0.14, 2.9), w / 2 - 0.04];
    const n = Math.floor((w - 0.2) / 0.32);
    const drop = (x: number): number => y - 0.16 * (1 - (x / half) ** 2);
    for (let i = 0; i < 6; i++) { const [a, b] = [-half + (i * half) / 3, -half + ((i + 1) * half) / 3]; const L = Math.hypot(b - a, drop(b) - drop(a)); s.at(0, 0).box(L, 0.014, 0.014, '#c9b083', (a + b) / 2, (drop(a) + drop(b)) / 2, z, 0, 0, Math.atan2(drop(b) - drop(a), b - a)); }
    for (let i = 0; i < n; i++) if (r() > 0.08) { const x = ((i + 0.5) / n - 0.5) * (w - 0.2); slippers(s, x, drop(x), z, pick(r, k % 2 ? ['#2d6aa8', '#3f8a52', '#d14f7c', '#23262a'] : ['#7a4a28', '#a8662e', '#5a3320', '#b8763a']), pick(r, k % 2 ? ['#e8e2d2', '#f0d04a', '#c8362c'] : ['#3a2418', '#c9a24a', '#8a2f26'])); }
  }
  const show = flank(q, 0.62, Math.max(wz - 0.2, -d + 0.7));
  if (show.L > 0.6) {
    const [p, L] = [q.side(o, show.mid), show.L];
    for (let k = 0; k < 3; k++) {
      p.box(L, 0.03, 0.22, '#a07c50', 0, 0.2 + k * 0.24, 0.5 - k * 0.19, 0, 0.12).box(L, 0.2, 0.02, WOOD[2], 0, 0.1 + k * 0.24, 0.52 - k * 0.19);
      const n = Math.floor(L / 0.25);
      for (let i = 0; i < n; i++) if (r() > 0.08) pair(p, ((i + 0.5) / n - 0.5) * L, 0.215 + k * 0.24, 0.5 - k * 0.19, [0, 2, 2, 3, 0][Math.floor(r() * 5)], pick(r, LEATHER));
    }
    solidAt(q, o, 0.6, show.z0, show.z0 - L);
  }
  const rail = Math.min(-wz - 0.5, 1.9);
  if (rail > 0.6) sheets(q, q.side(o, -0.62 - rail / 2), rail, 1.92);
  const seat = flank(q, 0.4, Math.max(wz + 0.62, -d + 0.8));
  if (seat.L > 0.55) {
    const L = Math.min(seat.L, 1.4);
    bench(s.at(0, 0), m * (w / 2 - 0.2), seat.z0 - L / 2, L, HALF, '#8f6a42');
    solidAt(q, m, 0.36, seat.z0, seat.z0 - L);
    sitter(q, m, seat.z0 - L * 0.42, { woman: false, wear: 'shirt', over: 'jacket', head: 'gamcha', face: 'moustache' }, 'talk');
    calendar(q.side(m, seat.z0 - L * 0.5), 0, 1.72, 0.012, r);
  }
  if (w > 3.6 && d > 4) {
    const [x, z] = [m * (w / 2 - 0.42), Math.max(wz - 1, -d + 0.92)];
    s.at(x, z).box(0.5, 0.04, 0.8, '#7a5233', 0, 0.72, 0).box(0.05, 0.7, 0.05, DARK, -0.2, 0.35, -0.33).box(0.05, 0.7, 0.05, DARK, 0.2, 0.35, -0.33).box(0.05, 0.7, 0.05, DARK, -0.2, 0.35, 0.33).box(0.05, 0.7, 0.05, DARK, 0.2, 0.35, 0.33);
    s.box(0.12, 0.24, 0.1, '#1d2a24', 0, 0.86, 0.2).box(0.1, 0.09, 0.46, '#1d2a24', 0, 1.0, 0.02).box(0.09, 0.2, 0.08, '#1d2a24', 0, 0.92, -0.2).rod(0.008, 0.1, STEEL, 0, 0.79, -0.2, 5).box(0.18, 0.02, 0.26, HIDES[2], 0, 0.75, -0.16, 0.3).box(0.11, 0.02, 0.2, '#c9a24a', 0, 1.05, 0.02);
    const wheel = new Stock().rod(0.13, 0.025, '#3f4a44', 0, 0, 0, 14, 1, HALF).rod(0.09, 0.03, '#8d9296', 0, 0, 0, 12, 1, HALF).box(0.24, 0.02, 0.034, '#3f4a44', 0, 0, 0).box(0.02, 0.24, 0.034, '#3f4a44', 0, 0, 0).rod(0.012, 0.07, '#a8402c', 0.1, 0, 0.05, 6, 1, HALF);
    const turning = part(q, wheel, x, 1.0, z + 0.29);
    let time = 0;
    f.tick((dt) => { time += dt; turning.rotation.z -= dt * Math.max(0, Math.sin(time * 0.9)) * 9; });
    s.at(0, 0);
    stool(s, x - m * 0.52, z - 0.05, 0.45);
    f.solid(x - 0.26, z - 0.42, x + 0.26, z + 0.42);
    f.person({ x: x - m * 0.52, z: z - 0.05, turn: -m * HALF, pose: 'sit', seatY: 0.45, act: 'stir', look: { woman: false, wear: 'shirt', over: 'sweater', head: 'bare', neck: 'muffler', face: 'clean', scale: 0.94 } });
  }
  s.at(0, 0);
  pendant(q, wx, d > 3 ? 1.82 : 2.05, wz + 0.1, '#3f6a4a', 9);
  f.lamp(-wx, h - 0.5, -0.9, 6);
  if (d > 4) f.lamp(-m * w * 0.2, h - 0.6, -d + 0.9, 6);
  const keeper = q.person(wx, kz, Math.PI, { woman: false, wear: 'kurta', over: 'vest', head: 'bare', face: 'beard', neck: 'muffler' }, 0.02);
  work(q, keeper, 'hammer');
  const { play } = f;
  const px = w / 2 - Math.abs(wx) > 1.36 ? wx + m * 0.62 : o * Math.min(o * wx + 0.66, w / 2 - 0.92);
  f.use({ x: px, z: wz + 0.72, r: 0.75, en: 'Have your shoes polished, ₹15', hi: 'जूते पॉलिश करवाइए, ₹15', run: async () => {
    if (!play.pay(15)) return;
    await play.act(async (stage) => {
      const x = wx + (px - wx) * 0.4;
      aside(play, stage, Math.atan2(wx - x, wz + 0.82 - kz) - f.plan.ry, m);
      await stage.go('me', x, wz + 0.82, 2);
      await stage.face('me', wx, kz);
      const brush = new Stock().box(0.05, 0.04, 0.16, '#8f6a42', 0, 0, 0).box(0.045, 0.03, 0.15, DARK, 0, -0.03, 0).mesh();
      keeper.hold(brush);
      keeper.act('stir', 2.6);
      for (let i = 0; i < 6; i++) { play.noise(2400 + (i % 2) * 700, 0.24, 0.05); await stage.wait(0.34); }
      play.me.human.act('talk', 0.8);
      play.tone([1320, 1760], 0.2, 0.03, 'sine');
      keeper.hold(null);
      brush.geometry.dispose();
    });
    play.say('Your shoes shine like new.', 'जूते शीशे जैसे चमक रहे हैं।');
  } });
  sell(q, { keeper, home: [wx, kz, Math.PI], rest: 'floor', buyer: [wx - m * 0.12, wz + 0.88], goods: ['shoe4', 'shoe5', 'shoe1', 'shoe6'], way: 'fit', hello: ['Made here, by hand. Show me your foot.', 'यहीं हाथ से बनाता हूँ। पैर दिखाइए।'], label: ['Shoes made by hand', 'हाथ के बने जूते'], from: () => [wx, kz], desk: [wx, 0.33, wz + 0.3] });
};

/** The bench shop: white pigeonholes, a long padded bench down the middle, and a loft of boxes with a boy on the ladder. */
const benchShop: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const tone = pick(r, [['#3f6f72', '#d9982c'], ['#6a4660', '#d9b04a'], ['#8a4a34', '#2f6a7a'], ['#44607f', '#c8542c']] as const);
  f.look({ wall: tone[0], dado: '', floor: 'wood', ceiling: '#f6f4ee' });
  const o = other(m);
  const loft = clamp(d * 0.24, 0.56, 1.1);
  const deck = clamp(h - 0.98, 1.82, 2.35);
  const edge = -d + loft;
  s.at(0, edge).box(w - 0.02, 0.06, loft, '#b98d5a', 0, deck, -loft / 2).box(w - 0.02, 0.16, 0.05, '#8f6238', 0, deck - 0.03, 0);
  for (const e of [-1, 1]) s.box(0.08, deck, 0.08, '#8f6238', e * (w / 2 - 0.06), deck / 2, -0.02);
  const n = Math.floor((w - 0.1) / 0.35);
  for (let i = 0; i < n; i++) if (r() > 0.04) boxed(s, ((i + 0.5) / n - 0.5) * (w - 0.1), deck + 0.03, -0.2, (w - 0.1) / n, (h - deck - 0.1) * (0.55 + r() * 0.45), r, i);
  const middle = w >= 3.2 && d - loft - 2.3 >= 1.05;
  const hole: Fill = (a, x, y, z, _w, _h, rr) => { const kind = pick(rr, [0, 1, 0, 2, 3]); pair(a, x, y, z + 0.02, kind, pick(rr, kind === 1 ? SPORT : LEATHER)); };
  for (const e of [-1, 1] as const) {
    if (e === o && !middle) continue;
    const wall = flank(q, 0.3, edge + 0.02);
    if (wall.L < 0.5) continue;
    const p = q.side(e, wall.mid);
    p.box(wall.L, 0.6, 0.27, '#efece4', 0, 0.3, 0.14).box(wall.L, 0.04, 0.3, tone[1], 0, 0.61, 0.15);
    rack(q, p, wall.L, 0.64, 1.98, 0.28, 4, tone[1], hole, 0.37, '#f7f5f0');
    f.glow.box(0.02, 0.018, wall.L - 0.1, '#fff6df', e * (w / 2 - 0.27), 1.955, wall.mid);
    for (let i = 0; i < Math.max(1, Math.floor(wall.L / 1.1)); i++) p.box(0.52, 0.5, 0.03, '#5d3f28', (i + 0.5 - Math.max(1, Math.floor(wall.L / 1.1)) / 2) * 1.1, 0.28, 0.33, 0, -0.16).box(0.46, 0.44, 0.032, '#cfe2ea', (i + 0.5 - Math.max(1, Math.floor(wall.L / 1.1)) / 2) * 1.1, 0.28, 0.334, 0, -0.16);
    solidAt(q, e, 0.36, wall.z0, wall.z0 - wall.L);
  }
  const lx = middle ? o * 0.62 : m * Math.min(w * 0.24, w / 2 - 0.5);
  const on = ladder(s.at(lx, edge), 0, deck + 0.22, 0.42, 0.05, '#8d9296');
  f.solid(lx - 0.24, edge, lx + 0.24, edge + 0.46);
  const boy = f.person({ x: lx, z: edge + on(0.82) + 0.17, y: 0.82, turn: 0, act: 'reach', look: { woman: false, wear: 'shirt', top: '#e9e6de', over: 'none', head: 'bare', face: 'clean', scale: 0.92 } });
  boy.hold(new Stock().box(0.18, 0.1, 0.3, '#c8362c', 0, 0.04, 0).box(0.185, 0.03, 0.305, '#f4f1ea', 0, 0.085, 0).mesh(), 'left');
  const t = q.back();
  t.box(0.74, 1.62, 0.04, '#5d3f28', 0, 0.94, 0.03).box(0.64, 1.5, 0.045, '#cfe2ea', 0, 0.94, 0.032).box(0.08, 1.3, 0.047, '#e6f1f5', -0.16, 0.94, 0.033, 0, 0, -0.08);
  for (let i = 0; i < 7; i++) t.box(0.09, deck - 0.12, 0.04, i % 2 ? tone[1] : '#f0e6cf', m * (w / 2 - 0.14 - i * 0.085), (deck - 0.12) / 2, 0.05 + (i % 2) * 0.02);
  f.solid(-w / 2, -d, w / 2, -d + 0.14);
  const cash = w > 3 && loft > 0.8;
  const cw = Math.min(1.1, w * 0.28);
  if (cash) { counter(q, s.at(o * (w / 2 - cw / 2 - 0.12), edge + 0.02), cw, 0.4, 0.92, 'wood', '#5d3f28'); register(s, 0, 0.93, 0); f.solid(o * (w / 2), -d, o * (w / 2 - cw - 0.14), edge + 0.22); f.person({ x: o * (w / 2 - cw / 2 - 0.12), z: edge - 0.42, turn: Math.PI, act: 'count', look: { woman: false, wear: 'kurta', over: 'vest', head: 'bare', neck: 'none', face: 'moustache', hair: '#c9c4ba' } }); }
  s.at(0, 0);
  f.glow.box(w - 0.3, 0.016, 0.03, '#fff6df', 0, deck - 0.12, edge - 0.04);
  let sale: { seat: [number, number, number, number, number]; buyer: [number, number]; home: [number, number, number] };
  if (middle) {
    const L = d - loft - 2.3;
    const z = -1.4 - L / 2;
    s.at(0, z).box(0.84, 0.3, L, WOOD[2], 0, 0.17, 0).box(0.9, 0.12, L + 0.04, tone[1], 0, 0.36, 0).box(0.12, 0.42, L, WOOD[0], 0, 0.62, 0).box(0.2, 0.09, L + 0.02, tone[1], 0, 0.85, 0);
    for (let i = 0; i <= Math.floor(L / 0.5); i++) for (const e of [-1, 1]) s.box(0.33, 0.126, 0.012, '#8a5a20', e * 0.26, 0.36, (i / Math.floor(L / 0.5) - 0.5) * L);
    for (const e of [-1, 1]) s.box(0.3, 0.06, 0.24, tone[1], e * 0.78, 0.24, e * L * 0.2, 0, 0, e * 0.35).box(0.24, 0.2, 0.2, WOOD[2], e * 0.8, 0.1, e * L * 0.2);
    s.at(0, 0);
    f.solid(-0.44, z - L / 2, 0.44, z + L / 2);
    const sz = z + L * 0.22;
    f.person({ x: o * 0.26, z: z - L * 0.12, turn: -o * HALF, pose: 'sit', seatY: 0.43, act: 'stir', look: { woman: true, wear: 'salwar', over: 'shawl' } });
    sale = { seat: [m * 0.26, sz, 0.43, m * 1.26, sz], buyer: [m * 0.85, -1.1], home: [m * Math.min(0.95, w / 2 - 0.62), edge + 0.55, Math.PI] };
  } else {
    const along = flank(q, 0.46, Math.min(edge + 0.1, -1.5));
    const L = clamp(along.L, 0.5, 1.7);
    const z = along.z0 - L / 2;
    const p = q.side(o, z);
    p.box(L, 0.3, 0.38, WOOD[2], 0, 0.17, 0.21).box(L + 0.02, 0.12, 0.44, tone[1], 0, 0.36, 0.23).box(L, 0.34, 0.1, tone[1], 0, 0.62, 0.06).box(0.62, 0.92, 0.03, '#5d3f28', 0, 1.42, 0.02).box(0.54, 0.84, 0.034, '#cfe2ea', 0, 1.42, 0.021);
    solidAt(q, o, 0.42, z + L / 2, z - L / 2);
    const X = o * (w / 2 - 0.24);
    if (L > 1.25) sitter(q, o, z - L * 0.26, { woman: true, wear: 'salwar', over: 'shawl' }, 'stir');
    const sz = L > 1.25 ? z + L * 0.22 : z;
    sale = { seat: [X, sz, 0.43, X - o, sz], buyer: [X - o * 0.72, Math.min(-0.7, sz + 0.2)], home: [o * Math.min(0.35, w * 0.1), edge + 0.24, Math.PI] };
  }
  s.at(0, 0);
  for (let i = 0; i < 5; i++) for (const e of [-0.055, 0.055]) s.box(0.07 + i * 0.006, 0.004, 0.17 + i * 0.018, '#f0e6cf', (middle ? m * 0.92 : -o * 0.25) + e, 0.004, -0.62 - i * 0.3);
  f.tube(0, h - 0.1, -d * 0.3, 0, 11);
  if (d > 3.4) f.tube(0, h - 0.1, edge + 0.5, 0, 8);
  f.lamp(0, deck - 0.25, edge - loft * 0.3, 4);
  const keeper = q.person(...sale.home, { woman: false, wear: 'shirt', over: 'vest', head: 'bare', neck: 'tie', accent: tone[1], face: 'clean' });
  sell(q, { keeper, ...sale, goods: ['shoe2', 'shoe3', 'shoe1', 'shoe6', 'shoe4', 'shoe5'], way: 'tryon', hello: ['Please sit. I will bring three sizes.', 'बैठिए, तीन नाप ले आता हूँ।'], label: ['Sit and try shoes', 'बैठकर जूते पहन देखिए'], from: () => [sale.home[0], sale.home[1] - 0.12], desk: [sale.seat[0], 0.02, sale.seat[1] - 0.4] });
};

export const SHOES: Plan[] = [maker, benchShop];
