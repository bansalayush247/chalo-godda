import { sell } from '../deal';
import { stool } from '../parts';
import { steam } from '../plans';
import { pick, STEEL, Stock } from '../stock';
import { block, board, BRASS, HALF, MEN, perch, tubes, type Plan } from './foodKit';

const TURN = Math.PI * 2;
const COPPER = '#b8643c';

/** A pressure cooker with its lid, long handles and the weight on top. */
function cooker(s: Stock, x: number, y: number, z: number, R: number, c: string, turn: number): void {
  const [H, u, v] = [R * 1.15, Math.cos(turn), -Math.sin(turn)];
  s.rod(R, H, c, x, y + H / 2, z, 10).rod(R * 1.05, R * 0.3, c === '#c3c8cb' ? '#a3a9ad' : '#c3c8cb', x, y + H + R * 0.13, z, 10, 0.55).rod(R * 0.13, R * 0.22, '#23262a', x, y + H + R * 0.38, z, 5);
  s.box(R * 1.2, R * 0.22, R * 0.28, '#23262a', x + u * R * 1.5, y + H * 0.95, z + v * R * 1.5, turn).box(R * 0.4, R * 0.2, R * 0.34, '#23262a', x - u * R * 1.12, y + H * 0.95, z - v * R * 1.12, turn);
}
/** A gas stove with two burners; tilt leans it towards the customer. */
function stove(s: Stock, x: number, y: number, z: number, tilt: number, c: string): void {
  const [S, C] = [Math.sin(tilt), Math.cos(tilt)];
  const at = (up: number, out: number): [number, number] => [y + up * C - out * S, z + up * S + out * C];
  const put = (W: number, H: number, D: number, k: string, u: number, up: number, out: number): unknown => s.box(W, H, D, k, x + u, ...at(up, out), 0, tilt);
  put(0.62, 0.05, 0.36, c, 0, 0.045, 0);
  put(0.58, 0.01, 0.26, '#2b2d30', 0, 0.075, -0.03);
  for (const e of [-0.16, 0.16]) {
    s.rod(0.062, 0.022, BRASS, x + e, ...at(0.088, -0.03), 9, 0.8, tilt).rod(0.024, 0.03, '#f4f1ea', x + e, ...at(0.045, 0.19), 7, 1, HALF + tilt);
    put(0.24, 0.014, 0.016, '#9aa1a5', e, 0.108, -0.03);
    put(0.016, 0.014, 0.24, '#9aa1a5', e, 0.108, -0.03);
  }
}
/** A rubber ring for a cooker lid, on its peg. */
function gasket(s: Stock, x: number, y: number, z: number, R: number): void {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TURN; s.box(((TURN * R) / 9) * 1.1, 0.018, 0.018, '#2a2a2c', x + Math.cos(a) * R, y + Math.sin(a) * R, z, 0, 0, a + HALF); }
  s.box(0.016, 0.016, 0.06, '#c9a06a', x, y + R - 0.018, z);
}
/** Tools on the board, each a few bars. */
function toolBoard(s: Stock, L: number, y: number): void {
  s.box(L, 0.62, 0.016, '#d0a868', 0, y, 0.012).box(L + 0.03, 0.03, 0.03, '#8a5a32', 0, y + 0.31, 0.016).box(L + 0.03, 0.03, 0.03, '#8a5a32', 0, y - 0.31, 0.016);
  const n = Math.floor(L / 0.13);
  for (let i = 0; i < n; i++) {
    const [x, k] = [((i + 0.5) / n - 0.5) * (L - 0.06), i % 4];
    if (k === 0) s.box(0.028, 0.3, 0.012, '#8d9296', x, y, 0.032).box(0.075, 0.06, 0.014, '#8d9296', x, y + 0.17, 0.032).box(0.03, 0.035, 0.016, '#d0a868', x, y + 0.19, 0.032);
    else if (k === 1) s.box(0.035, 0.15, 0.03, ['#c8362c', '#2d6aa8', '#e0a72e'][i % 3], x, y + 0.09, 0.036).box(0.012, 0.18, 0.012, '#8d9296', x, y - 0.07, 0.034);
    else if (k === 2) s.box(0.03, 0.3, 0.025, '#8a5a32', x, y - 0.04, 0.036).box(0.11, 0.05, 0.04, '#4b4f52', x, y + 0.13, 0.04);
    else for (const e of [-1, 1]) s.box(0.022, 0.2, 0.016, '#c8362c', x + e * 0.022, y - 0.08, 0.034, 0, 0, e * 0.14).box(0.02, 0.09, 0.016, '#8d9296', x - e * 0.012, y + 0.07, 0.034, 0, 0, e * 0.14);
  }
}

/** Cookers and stoves: the repairman works at a low bench by the door, a demonstration cooker steams on a blue flame. */
export const cookerShop: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const [band, step] = pick(r, [['#2f6f9f', '#c8402e'], ['#c8502f', '#2d5f8f'], ['#3f7f6a', '#c8402e']] as const);
  f.look({ wall: '#eef1f0', dado: band, floor: 'tiles', ceiling: '#ffffff' });
  const own = -m as 1 | -1;
  const [n, wide] = [d > 4 ? 3 : d > 3.2 ? 2 : 1, w >= 3.3];
  const SD = 0.02 + n * 0.32;

  const BW = Math.min(0.95, w * 0.34);
  const z0 = w / 2 - BW - 0.08 > 1.12 ? -0.7 : -1.3;
  const seated = d + z0 > 1.35;
  const [bx, bz, kz] = [own * (w / 2 - BW / 2 - 0.08), z0 - 0.22, seated ? z0 - 1.0 : Math.max(z0 - 0.78, -d + 0.3)];
  s.at(bx, bz).box(BW, 0.06, 0.44, '#a5743c', 0, 0.47, 0).box(BW - 0.1, 0.05, 0.34, '#8a5a32', 0, 0.16, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.06, 0.45, 0.06, '#8a5a32', a * (BW / 2 - 0.05), 0.225, b * 0.17);
  s.rod(0.13, 0.15, '#c3c8cb', 0.02, 0.575, 0.02, 12).rod(0.115, 0.01, '#6a7074', 0.02, 0.653, 0.02, 12).box(0.17, 0.032, 0.04, '#23262a', 0.23, 0.63, 0.02);
  s.rod(0.14, 0.035, '#a3a9ad', -BW * 0.32, 0.6, 0.06, 12, 0.6, 1.1).box(0.09, 0.1, 0.12, '#3f5f7a', BW * 0.4, 0.55, -0.1).box(0.05, 0.05, 0.2, '#3f5f7a', BW * 0.4, 0.62, -0.1).box(0.2, 0.05, 0.13, '#c8402e', -BW * 0.28, 0.525, -0.13).box(0.022, 0.02, 0.2, '#8d9296', -BW * 0.12, 0.51, 0.13, 0.7);
  for (let i = 0; i < 3; i++) s.rod(0.02, 0.025, i % 2 ? BRASS : '#23262a', BW * (0.12 + i * 0.07), 0.513, 0.17, 6);
  block(q, bx, bz, BW, 0.44);
  s.at(0, 0);
  const tz = Math.max(kz + 0.12, -d + 0.56);
  toolBoard(q.side(own, tz), Math.min(1.0, d - 1.35), 1.5);
  if (tz - 1.38 > -d) { const t = q.side(own, tz - 1.0); for (let i = 0; i < 6; i++) gasket(t, ((i % 3) - 1) * 0.25, 1.66 - Math.floor(i / 3) * 0.3, 0.03, 0.105 - (i % 2) * 0.02); }

  const tight = kz < -d + SD + 0.36;
  const SW = tight ? w - BW - 0.16 : w > 3.2 ? w - 0.52 : w - 0.1;
  const sx = m * (w / 2 - SW / 2 - 0.04);
  s.at(sx, -d);
  for (let k = 0; k < n; k++) { const H = (n - k) * 0.36 + 0.08; s.box(SW, H, 0.32, '#fbfbf8', 0, H / 2, 0.18 + k * 0.32).box(SW + 0.01, 0.04, 0.33, step, 0, H - 0.02, 0.18 + k * 0.32); }
  const cols = Math.max(2, Math.floor(SW / 0.5));
  const TIN = ['#c3c8cb', '#3a3d42', '#c3c8cb', '#a8283a', '#c3c8cb', '#2f5f8f'] as const;
  for (let k = 0; k < n; k++) for (let i = 0; i < cols; i++) {
    const [x, y] = [((i + 0.5) / cols - 0.5) * SW - 0.05, (n - k) * 0.36 + 0.08];
    cooker(s, x, y, 0.18 + k * 0.32, 0.105 + ((i + k) % 3) * 0.02, TIN[(i * 2 + k * 3) % 6], -0.5 + (i % 3) * 0.12);
    s.box(0.1, 0.06, 0.006, i % 2 ? '#f0d04a' : '#ffffff', x + 0.05, y - 0.1, 0.35 + k * 0.32);
  }
  if (n < 3) { const shelf = Math.min(SW, h > 2.4 ? 2.2 : 1.6); for (const y of [1.18, 1.62]) { s.box(shelf, 0.03, 0.28, '#fbfbf8', 0, y, 0.15).box(shelf, 0.04, 0.02, step, 0, y, 0.29); for (let i = 0; i < Math.floor(shelf / 0.46); i++) cooker(s, (i + 0.5) * 0.46 - shelf / 2 - 0.04, y + 0.015, 0.15, 0.1 + (i % 2) * 0.015, TIN[(i + (y > 1.4 ? 2 : 1)) % 6], -0.3); } }
  f.solid(sx - SW / 2, -d, sx + SW / 2, -d + SD);

  const dz = w / 2 - 0.78 > 1.12 ? -0.98 : -1.58;
  const demo = d > 2.9 || dz > -1;
  const dx = m * (w / 2 - 0.4);
  if (demo) {
    s.at(dx, dz).box(0.7, 0.04, 0.46, STEEL, 0, 0.78, 0).box(0.66, 0.03, 0.42, '#9aa1a5', 0, 0.28, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(0.035, 0.78, 0.035, '#8d9296', a * 0.32, 0.39, b * 0.2);
    stove(s, 0, 0.8, 0, 0, '#d3d8da');
    cooker(s, -0.16, 0.92, -0.03, 0.115, '#c3c8cb', 0.5 * m);
    s.rod(0.13, 0.05, '#3a3a3c', 0.16, 0.945, -0.03, 10, 1.2).rod(0.125, 0.012, '#e0a72e', 0.16, 0.966, -0.03, 10);
    for (const e of [-0.16, 0.16]) for (let i = 0; i < 9; i++) { const a = (i / 9) * TURN; f.glow.box(0.013, 0.035, 0.013, i % 2 ? '#4aa8ff' : '#8fd0ff', dx + e + Math.cos(a) * 0.07, 0.912, dz - 0.03 + Math.sin(a) * 0.07); }
    s.rod(0.13, 0.42, '#c8281c', 0.1, 0.51, 0, 10).rod(0.13, 0.06, '#c8281c', 0.1, 0.735, 0, 10, 0.5);
    steam(q, [[dx - 0.16, 1.16, dz - 0.03]]);
    block(q, dx, dz, 0.7, 0.48);
  }
  const zb = (demo ? dz : -1.2) - 0.44;
  const RL = d - SD + zb - 0.12;
  if (wide && RL > 0.7) {
    const t = q.side(m, zb - RL / 2);
    const k = Math.floor(RL / 0.68);
    for (const [y, z, c] of [[0.5, 0.33, 0], [1.02, 0.21, 1]] as const) {
      t.box(RL, 0.02, 0.42, '#c9ced1', 0, y, z, 0, 0.62).box(RL, 0.05, 0.03, step, 0, y - 0.12, z + 0.18);
      for (let i = 0; i < k; i++) stove(t, ((i + 0.5) / k - 0.5) * RL, y + 0.012, z + 0.01, 0.62, ['#d3d8da', '#3a3d42', '#a8283a', '#d3d8da'][(i + c) % 4]);
    }
    for (const e of [-1, 1]) t.box(0.04, 1.2, 0.05, '#8d9296', e * (RL / 2 - 0.02), 0.6, 0.06).box(0.04, 0.05, 0.44, '#8d9296', e * (RL / 2 - 0.02), 0.32, 0.24);
    f.solid(m * (w / 2), zb, m * (w / 2 - 0.5), zb - RL);
    if (h > 2.4) for (let i = 0; i < k; i++) t.box(0.5, 0.42, 0.012, i % 2 ? '#f6e3b0' : '#dcecf4', ((i + 0.5) / k - 0.5) * RL, 1.72, 0.01).rod(0.1, 0.012, '#4aa8ff', ((i + 0.5) / k - 0.5) * RL, 1.76, 0.016, 8, 1, HALF).box(0.3, 0.035, 0.014, step, ((i + 0.5) / k - 0.5) * RL, 1.57, 0.012);
  }
  s.at(0, 0);
  if (!tight && w > 3.2) {
    for (let i = 0; i < (d > 3.6 ? 2 : 1); i++) { const [x, z] = [own * (w / 2 - 0.23), -d + 0.24 + i * 0.36]; s.rod(0.15, 0.46, '#c8281c', x, 0.29, z, 12).rod(0.15, 0.08, '#c8281c', x, 0.56, z, 12, 0.5).rod(0.12, 0.05, '#a81f18', x, 0.04, z, 10).rod(0.11, 0.07, '#a81f18', x, 0.635, z, 10).box(0.05, 0.07, 0.05, BRASS, x, 0.7, z); }
    f.solid(own * (w / 2), -d, own * (w / 2 - 0.4), -d + (d > 3.6 ? 0.78 : 0.42));
  }
  const bw = Math.min(SW - 0.1, 1.9, (h - 1.72) * 2);
  if (n === 3) board(q, 'cooker', [['प्रेशर कुकर', 'Pressure cooker ₹1350'], ['गैस चूल्हा', 'Gas stove ₹1890'], ['कुकर मरम्मत', 'Cooker repair ₹60'], ['रबर और सीटी', 'Ring and whistle ₹45']], '#1f4f7a', '#fdf6dc', bw, sx, 1.7 + bw / 4, -d + 0.03);
  tubes(q, -d * 0.42, 9);
  const keeper = q.person(bx, kz, Math.PI, { woman: false, wear: 'shirt', top: '#5f7f9a', low: '#2b2f3a', over: 'none', head: 'bare', neck: 'gamcha', face: 'moustache' });
  keeper.act('hammer', Infinity);
  if (seated) perch(q, keeper, bx, kz - 0.02, -Math.min(0.28, kz + d - (tight ? 0 : SD) - 0.2), (p) => stool(p, 0, 0, 0.36, '#4b6f8f'));
  if (wide && d > 3.6) f.person({ x: m * (w / 2 - 1.12), z: dz - 0.42, turn: -m * 2.2, act: 'talk', look: { woman: true, wear: 'saree', over: 'shawl', head: 'bare' } });
  if (w > 4.2 && d > 4) f.person({ x: own * 0.45, z: -d + SD + 0.36, turn: 0, act: 'give', look: MEN[2] });
  sell(q, { keeper, home: [bx, kz, Math.PI], rest: seated ? 'sit' : 'stand', restY: 0.36, buyer: [bx - own * (BW / 2 + 0.42), Math.min(-0.9, bz)], goods: ['cooker', 'steel', 'kadhai', 'flask', 'bucket'], way: 'fit', hello: ['A new cooker, or a new ring for the old one?', 'नया कुकर दें या पुराने की रबर बदल दें?'], label: ['Cookers and stoves', 'कुकर-चूल्हा लीजिए'], from: () => [bx, Math.max(kz, z0 - 0.8)], desk: [bx, 0.5, bz], r: 1.6 });
};

/** A big-bellied water pot with a narrow neck. */
function kalash(s: Stock, x: number, y: number, z: number, R: number, c: string): void {
  s.ball(R, c, x, y + R * 0.84, z, 0.86).rod(R * 0.52, R * 0.4, c, x, y + R * 1.76, z, 10, 0.86).rod(R * 0.7, R * 0.14, c, x, y + R * 2.0, z, 10, 0.8);
}
/** A wide cooking pot with a rolled rim. */
const degchi = (s: Stock, x: number, y: number, z: number, R: number, c: string): void => { s.rod(R * 0.9, R * 0.95, c, x, y + R * 0.475, z, 11, 1.1).rod(R * 1.12, R * 0.12, c, x, y + R * 0.98, z, 11); };
/** A tower of plastic buckets or tubs, one inside the other. */
function tower(s: Stock, x: number, z: number, R: number, n: number, gap: number, first: number, colours: readonly string[]): void {
  const seg = R > 0.2 ? 11 : 8;
  s.rod(R * 0.8, first, colours[0], x, first / 2, z, seg, 1.2);
  for (let i = 0; i < n; i++) s.rod(R * 0.97, gap * 0.72, colours[Math.floor(i / 2) % colours.length], x, first + (i + 0.36) * gap, z, seg, 1.04).rod(R * 1.09, gap * 0.28, colours[Math.floor(i / 2 + 0.5) % colours.length], x, first + (i + 0.86) * gap, z, seg);
  for (const e of [-1, 1]) s.box(0.012, R * 0.9, 0.012, '#8d9296', x + e * R * 0.72, first + n * gap + R * 0.32, z, 0, 0, e * 0.62);
}

/** Brass, copper and plastic: bucket towers stand free in the room, ladles hang from a ring, brass is sold on a big hanging balance. */
export const brassYard: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  f.look({ wall: pick(r, ['#d9a860', '#cf9a72', '#d6b56a']), dado: '#7a3a2a', floor: 'mud', ceiling: '#8a6a48' });
  const own = -m as 1 | -1;
  const [n, wide] = [d > 4 ? 3 : d > 3.2 ? 2 : 1, w >= 3.3];
  const SD = 0.02 + n * 0.34;
  const [SW, METAL] = [w - 0.08, [BRASS, '#d8a848', COPPER]];
  s.at(0, -d);
  for (let k = 0; k < n; k++) { const H = (n - k) * 0.34; s.box(SW, H, 0.34, '#8a2430', 0, H / 2, 0.19 + k * 0.34).box(SW, 0.035, 0.35, '#d8a848', 0, H - 0.018, 0.19 + k * 0.34); }
  const big = Math.floor(SW / 0.6);
  for (let i = 0; i < big; i++) kalash(s, ((i + 0.5) / big - 0.5) * SW, n * 0.34, 0.2, 0.19 - (i % 2) * 0.03, METAL[(i * 2) % 3]);
  if (n > 1) { const k = Math.floor(SW / 0.5); for (let i = 0; i < k; i++) degchi(s, ((i + 0.5) / k - 0.5) * SW, (n - 1) * 0.34, 0.53, 0.15 - (i % 3) * 0.02, METAL[(i + 1) % 3]); }
  if (n > 2) {
    const k = Math.floor(SW / 0.42);
    for (let i = 0; i < k; i++) {
      const x = ((i + 0.5) / k - 0.5) * SW;
      if (i % 3 === 0) s.rod(0.08, 0.02, BRASS, x, 0.35, 0.87, 8).rod(0.02, 0.26, BRASS, x, 0.48, 0.87, 6).rod(0.075, 0.035, BRASS, x, 0.62, 0.87, 8, 1.4);
      else if (i % 3 === 1) for (let j = 0; j < 4; j++) s.rod(0.15 - j * 0.012, 0.022, j % 2 ? '#d8a848' : BRASS, x, 0.354 + j * 0.026, 0.87, 11, 1.1);
      else s.rod(0.075, 0.13, COPPER, x, 0.41, 0.87, 8, 1.15).rod(0.095, 0.05, COPPER, x, 0.49, 0.87, 8, 0.6).rod(0.066, 0.03, COPPER, x, 0.53, 0.87, 8, 1.2);
    }
  }
  f.solid(-w / 2, -d, w / 2, -d + SD);
  const t = q.back();
  const discs = Math.floor((w - 0.4) / 0.72);
  const dy = Math.min(h - 0.36, n * 0.34 + 1.0);
  for (let i = 0; i < discs; i++) { const [x, R, c] = [((i + 0.5) / discs - 0.5) * (w - 0.4), 0.25 - (i % 2) * 0.05, METAL[(i * 2 + 1) % 3]]; t.rod(R, 0.03, c, x, dy - (i % 2) * 0.1, 0.03, 12, 1.05, HALF).rod(R * 0.78, 0.01, '#e8c678', x, dy - (i % 2) * 0.1, 0.048, 12, 1, HALF); }

  const [half, R] = wide ? [0.5, 0.21] : [0.34, 0.15];
  const [cx, cz] = [m * (w / 2 - half - R - (wide ? 0.2 : 0.06)), Math.max(-1.72, -d + SD + 1.0) > -1.36 ? -1.42 : Math.max(-1.72, -d + SD + 1.0)];
  const py = 1.66;
  s.at(0, 0).box(0.022, h - py, 0.022, '#3a3a3c', cx, (h + py) / 2, cz).box(0.24, 0.06, 0.1, '#3a3a3c', cx, h - 0.03, cz);
  const beam = new Stock().box(half * 2 + 0.08, 0.045, 0.03, BRASS, 0, 0, 0).box(0.02, 0.2, 0.02, '#c8362c', 0, 0.1, 0).rod(0.045, 0.05, '#3a3a3c', 0, 0, 0, 8, 1, HALF);
  for (const e of [-1, 1]) {
    for (const b of [-1, 1]) beam.box(0.008, 0.92, 0.008, '#5f666a', e * half + b * R * 0.46, -0.45, 0, 0, 0, b * Math.atan(R / 0.92));
    beam.box(0.008, 0.92, 0.008, '#5f666a', e * half, -0.45, -R * 0.46, 0, Math.atan(R / 0.92)).rod(R * 0.9, 0.035, BRASS, e * half, -0.92, 0, 14, 1.12);
  }
  kalash(beam, -half * m, -0.905, 0, R * 0.62, COPPER);
  for (let i = 0; i < 3; i++) beam.rod(R * (0.42 - i * 0.09), 0.06, '#33363a', half * m, -0.875 + i * 0.06, 0, 6);
  const balance = f.add(beam.mesh());
  balance.position.set(cx, py, cz);
  let time = 0;
  f.tick((dt) => { time += dt; balance.rotation.z = Math.sin(time * 1.4) * 0.045; });
  s.box(0.46, 0.3, 0.32, '#6d4a30', cx, 0.15, cz).box(0.48, 0.03, 0.34, '#8a5f3c', cx, 0.31, cz).box(0.08, 0.06, 0.012, BRASS, cx, 0.24, cz + 0.166);
  for (let i = 0; i < 3; i++) s.rod(0.045 - i * 0.01, 0.07 - i * 0.012, '#33363a', cx + (i - 1) * 0.11 + 0.08, 0.36, cz - 0.09, 6);
  block(q, cx, cz, half * 2 + R * 1.6, 0.36);
  const kz = Math.max(cz - 0.72, -d + SD + 0.3);
  const seated = cz - kz > 0.64;

  const PLASTIC = ['#2d6aa8', '#c8362c', '#3f8a52', '#d14f7c', '#e0a72e'] as const;
  const mix = (i: number): string[] => [PLASTIC[i % 5], PLASTIC[(i + 2) % 5], PLASTIC[(i + 3) % 5]];
  const top = (y: number): number => Math.min(y, h - 0.7);
  const front = w / 2 - 0.5 > 1.12;
  const gap = -d + SD + 0.6;
  const towers: [number, number, 'pail' | 'tub'][] = [];
  if (front) towers.push([own * (w / 2 - 0.27), -0.92, 'pail']);
  if (-1.52 > gap) towers.push([own * (w / 2 - (w < 3 ? 0.3 : 0.36)), -1.55, 'tub']);
  if (w > 4.2 && d > 3.8) towers.push([own * 0.72, -2.35, 'pail'], [own * 1.5, -2.62, 'pail']);
  else if (-2.3 > gap && wide) towers.push([own * (w / 2 - 0.3), -2.3, 'pail']);
  towers.forEach(([x, z, kind], i) => {
    if (kind === 'pail') { const k = Math.floor((top([1.5, 1.2, 1.3, 0.92][i]) - 0.28) / 0.115); tower(s, x, z, 0.17, k, 0.115, 0.28, mix(i)); block(q, x, z, 0.38, 0.38); }
    else { const R2 = w < 3 ? 0.25 : 0.3; tower(s, x, z, R2, 5, 0.105, 0.24, mix(i + 1)); for (let k = 0; k < 6; k++) s.rod(0.045, 0.09, PLASTIC[k % 5], x + Math.cos(k * 1.05) * R2 * 0.55, 0.8, z + Math.sin(k * 1.05) * R2 * 0.55, 7, 1.2); block(q, x, z, R2 * 1.9, R2 * 1.9); }
  });

  const [lx, lz, ly] = [own * (wide ? 0.35 : 0.1), -Math.max(1.55, Math.min(d * 0.46, 1.9)), h - 0.34];
  const L = Math.min(0.34, ly - 1.95);
  if (L > 0.16) {
    const K = wide ? 0.42 : 0.3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TURN; s.box(((TURN * K) / 12) * 1.08, 0.025, 0.025, '#3a3a3c', lx + Math.cos(a) * K, ly, lz + Math.sin(a) * K, HALF - a); }
    for (let i = 0; i < 3; i++) { const a = i * 2.09; s.box(0.012, 0.46, 0.012, '#5f666a', lx + Math.cos(a) * K * 0.5, ly + 0.16, lz + Math.sin(a) * K * 0.5, -a, 0, 0.9); }
    for (let i = 0; i < 12; i++) { const [a, c] = [(i / 12) * TURN + 0.13, i % 3 === 2 ? BRASS : STEEL]; const [x, z] = [lx + Math.cos(a) * K, lz + Math.sin(a) * K]; s.box(0.018, L, 0.01, c, x, ly - L / 2 - 0.02, z, HALF - a); if (i % 2) s.rod(0.045, 0.045, c, x, ly - L - 0.03, z, 7, 1.3); else s.rod(0.055, 0.012, c, x, ly - L - 0.05, z, 8, 1, HALF, 0, HALF - a); }
  }
  if (wide && d > 3.6) { const g = q.side(m, Math.min(cz - 0.9, -d + SD + 0.7)); for (let i = 0; i < 3; i++) g.rod(0.17 - i * 0.02, 0.07, i % 2 ? '#3a3a3c' : COPPER, (i - 1) * 0.4, 1.62 - (i % 2) * 0.14, 0.04, 12, 1.25, HALF).box(0.03, 0.2, 0.02, '#23262a', (i - 1) * 0.4, 1.88 - (i % 2) * 0.14, 0.03); }
  if (wide) board(q, 'brass', [['पीतल, प्रति किलो', 'Brass ₹680'], ['ताँबा, प्रति किलो', 'Copper ₹890'], ['पुराना बर्तन बदलें', 'Old for new'], ['प्लास्टिक बाल्टी', 'Bucket ₹180']], '#7a1f2a', '#f6dc94', Math.min(1.5, d - 1.6), own * (w / 2 - 0.03), 1.85, front ? -1.6 : -1.8, -own * HALF);
  for (const [x, z] of wide ? [[own * w * 0.2, -d * 0.36], [m * w * 0.16, -d * 0.66]] : [[0, -d * 0.5]]) { s.at(0, 0).box(0.008, 0.36, 0.008, '#1d1d1f', x, h - 0.18, z).rod(0.024, 0.06, '#23262a', x, h - 0.39, z, 7); f.glow.ball(0.05, '#ffe6a4', x, h - 0.465, z, [1, 1.15, 1], 8); f.lamp(x, h - 0.55, z, 8.5); }
  const home: [number, number, number] = [cx, kz, Math.PI];
  const keeper = q.person(...home, { woman: false, wear: 'dhoti', top: '#efe6d0', low: '#f4efe0', over: 'shawl', accent: '#6b3a2f', head: 'bare', neck: 'none', face: 'beard' });
  keeper.act('count', Infinity);
  if (seated) perch(q, keeper, cx, kz - 0.02, -Math.min(0.28, kz + d - SD - 0.2), (p) => stool(p, 0, 0, 0.34, '#7a5233'));
  if (wide && d > 3.8) f.person({ x: own * (w > 4.2 ? 1.12 : 0.5), z: w > 4.2 ? -1.72 : -2.2, turn: -own * 0.2, act: 'point', look: { woman: true, wear: 'saree', over: 'none', head: 'pallu' } });
  if (w > 4.2 && d > 4) {
    const man = f.person({ x: m * 0.1, z: -d + SD + 0.44, turn: 0, act: 'give', look: MEN[1] });
    man.hold(new Stock().rod(0.09, 0.13, BRASS, 0, 0.02, 0, 10, 1.15).rod(0.112, 0.014, '#d8a848', 0, 0.09, 0, 10).mesh());
  }
  sell(q, { keeper, home, rest: seated ? 'sit' : 'stand', restY: 0.34, buyer: [cx - m * 0.15, cz + 0.68], goods: ['vase', 'diya', 'steel', 'bucket', 'kadhai'], way: 'weigh', hello: ['Brass goes by weight. Shall I weigh it?', 'पीतल तौल के भाव है! तौल दें?'], label: ['Brass by weight', 'पीतल तौल में लीजिए'], from: (i) => [Math.max(-w / 2 + 0.5, Math.min(w / 2 - 0.5, cx - m * (i % 3) * 0.38)), -d + SD + 0.3], desk: [cx, 0.33, cz + 0.06], r: 1.6 });
};
