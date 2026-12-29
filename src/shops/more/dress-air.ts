import { BRIGHT, CLOTHS, pick, STEEL, WOOD, type Stock } from '../stock';
import { hangCloth, hangShirt, tyre } from '../parts';
import { HALF, hoop, INK, leaves, marigolds, MARIGOLD, swag, type Hand, type Prop } from './dress-hand';

const [CANE, GOLD] = ['#c9a262', '#c9973e'];
const wire = (s: Stock, x: number, y: number, z: number, L: number, c = INK): Stock => s.box(0.008, L, 0.008, c, x, y + L / 2, z);

/** Things under the ceiling: y counts down from it and h is how far they hang. Those with lo stand on the wall instead. */
export const AIR: Record<string, Prop> = {
  shades: { w: 1.5, h: 0.72, d: 0.5, t: 980, not: 'mill tyre cycle', n: 1.3, draw: (o) => {
    const { s, r } = o; const [cloth, c] = [r() < 0.5, pick(r, ['#d9b27a', '#c8502c', '#e8e2d2', '#3f7d6a'])];
    for (let i = 0; i < 3; i++) { const [x, y] = [(i - 1) * 0.5, [-0.62, -0.5, -0.56][i]]; wire(s, x, y + 0.2, 0, -y - 0.2); s.rod(0.19, 0.2, c, x, y + 0.1, 0, 12, cloth ? 0.55 : 0.2).rod(0.195, 0.016, cloth ? GOLD : '#7a5a2c', x, y + 0.008, 0, 12); if (!cloth) hoop(s, x, y + 0.09, 0, 0.115, '#7a5a2c', 10, 0.012, true); o.lit.ball(0.045, '#ffe9b8', x, y + 0.02, 0); }
    o.warm(0, -0.75, 0, 4);
  } },
  stars: { w: 1.5, h: 0.8, d: 0.24, t: 660, not: 'rough', n: 1.3, draw: (o) => {
    const { s, r } = o; const from = Math.floor(r() * 10);
    for (let i = 0; i < 3; i++) {
      const [x, y, k, c] = [(i - 1) * 0.58, [-0.36, -0.47, -0.3][i], i === 1 ? 0.2 : 0.15, BRIGHT[(from + i * 3) % 10]];
      wire(s, x, y + k, 0, -y - k, '#e8e2d2');
      for (let a = 0; a < 5; a++) { const t = a * 1.2566; s.rod(k * 0.42, k * 0.8, c, x + Math.sin(t) * k * 0.68, y + Math.cos(t) * k * 0.68, 0, 4, 0, 0, -t); }
      o.lit.ball(k * 0.42, '#fff0b8', x, y, 0, 1, 1, 0.8);
      for (let e = -1; e <= 1; e++) s.box(0.008, 0.14, 0.008, c, x + e * 0.02, y - k - 0.04, 0, 0, 0, e * 0.12);
    }
  } },
  swags: { w: 2.2, h: 0.46, d: 1.6, t: 1300, n: 1.3, not: 'cycle tyre furniture', kin: 'garland', draw: ({ s }) => {
    for (const [x0, z0, x1, z1] of [[-1.05, -0.75, 1.05, 0.75], [-1.05, 0.75, 1.05, -0.75]]) swag(0, -0.03, 1, -0.03, 0.26, 34, (t, y, i) => s.box(0.055, 0.055, 0.055, MARIGOLD[i % 3], x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, i * 0.7));
    for (const [x, z] of [[-1.05, -0.75], [1.05, 0.75], [-1.05, 0.75], [1.05, -0.75]]) for (let k = 0; k < 5; k++) s.box(0.05, 0.05, 0.05, MARIGOLD[k % 3], x, -0.06 - k * 0.056, z, k);
    s.ball(0.09, '#e8651f', 0, -0.32, 0).ball(0.06, '#f4c430', 0, -0.4, 0);
  } },
  bulbs: { w: 2.2, h: 0.3, d: 1.2, t: 1060, n: 1.3, draw: (o) => {
    const at: [number, number][] = [[-1.05, -0.55], [-0.35, 0.55], [0.35, -0.55], [1.05, 0.55]];
    for (let k = 0; k < 3; k++) {
      const [[x0, z0], [x1, z1]] = [at[k], at[k + 1]]; const a = Math.atan2(z0 - z1, x1 - x0);
      swag(0, -0.02, 1, -0.02, 0.17, 9, (t, y, i) => { const [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]; o.s.box(0.146, 0.007, 0.007, INK, x, y, z, a, 0, (t - 0.5) * -0.62); if (i < 9) o.lit.rod(0.02, 0.05, ['#ff5a4a', '#ffd84a', '#5ae08a', '#5ab0ff', '#ff8ae0'][(i + k * 2) % 5], x, y - 0.035, z, 6, 0.5); });
    }
  } },
  flags: { w: 2.5, h: 0.34, d: 1.4, t: 940, n: 1.2, not: 'medicine', kin: 'flags', draw: ({ s, r }) => {
    const from = Math.floor(r() * 10);
    for (let k = 0; k < 3; k++) { const z = (k - 1) * 0.6; swag(-1.15, -0.02, 1.15, -0.02, 0.12, 12, (x, y, i) => { s.box(0.194, 0.005, 0.005, '#e8e2d2', x, y, z, 0, 0, ((i - 6) / 6) * 0.2); if (i < 12) s.rod(0.085, 0.14, BRIGHT[(from + i + k * 3) % 10], x + 0.096, y - 0.07, z, 3, 0, Math.PI, 0); }); }
  } },
  balloons: { w: 0.8, h: 0.66, d: 0.68, t: 820, only: 'gift bakery clothes photo mart shoes diner', n: 1.3, draw: ({ s, r }) => {
    for (let i = 0; i < 7; i++) { const [a, k, y] = [i * 2.4, i ? 0.24 : 0, -0.22 - (i % 3) * 0.13]; const [x, z, c] = [Math.cos(a) * k, Math.sin(a) * k * 0.85, BRIGHT[(i * 3 + Math.floor(r() * 2)) % 10]]; s.ball(0.115, c, x, y, z, 1.15).rod(0.004, 0.025, c, x, y + 0.14, z, 5, 5).box(0.005, 0.02 - y, 0.005, '#e8e2d2', x, y / 2, z); }
  } },
  bunches: { w: 0.96, h: 0.86, d: 0.36, t: 1620, only: 'grain chai dhaba', n: 1.8, draw: ({ s }) => {
    s.rod(0.016, 0.92, CANE, 0, -0.12, 0, 7, 1, 0, HALF); for (const e of [-1, 1]) wire(s, e * 0.4, -0.12, 0, 0.12);
    wire(s, -0.28, -0.4, 0, 0.28, '#6b4f2a').rod(0.03, 0.44, '#6a7a35', -0.28, -0.46, 0, 7, 0.8);
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 0.5; s.box(0.028, 0.15, 0.03, (i + k) % 4 ? '#e8c22a' : '#c9b83a', -0.28 + Math.cos(a) * 0.07, -0.34 - k * 0.1, Math.sin(a) * 0.07, -a, 0, 0.35); }
    for (let n = 0; n < 11; n++) s.ball(0.036, n % 2 ? '#a83a5a' : '#c9667a', 0.05 + Math.cos(n * 2) * 0.03, -0.2 - n * 0.045, Math.sin(n * 2) * 0.03, 0.9);
    for (let n = 0; n < 12; n++) s.rod(0.027, 0.045, '#f0ece2', 0.32 + Math.cos(n * 2.2) * 0.028, -0.2 - n * 0.04, Math.sin(n * 2.2) * 0.028, 6, 0.3);
  } },
  washing: { w: 1.86, h: 0.68, d: 0.12, t: 280, only: 'chai dhaba barber tailor cycle tyre mill clothes hardware', draw: ({ s, r }) => {
    s.box(1.8, 0.012, 0.012, '#e8e2d2', 0, -0.14, 0); for (const e of [-1, 1]) wire(s, e * 0.88, -0.14, 0, 0.14);
    for (let i = 0; i < 4; i++) {
      const [x, c] = [(i - 1.5) * 0.44, pick(r, CLOTHS)];
      if (i % 2) s.box(0.3, 0.4 + r() * 0.12, 0.02, c, x, -0.37, 0).box(0.302, 0.03, 0.024, '#f0ece2', x, -0.5, 0); else s.box(0.26, 0.4, 0.05, c, x, -0.36, 0).box(0.1, 0.22, 0.045, c, x - 0.16, -0.29, 0, 0, 0, -0.5).box(0.1, 0.22, 0.045, c, x + 0.16, -0.29, 0, 0, 0, 0.5);
      for (const e of [-1, 1]) s.box(0.014, 0.05, 0.02, '#e2a72e', x + e * 0.1, -0.14, 0.014);
    }
  } },
  paper: { w: 1.36, h: 0.8, d: 0.44, t: 1840, not: 'rough mill medicine', n: 1.2, draw: (o) => {
    const { s, r } = o; const from = Math.floor(r() * 10);
    for (let i = 0; i < 3; i++) {
      const [x, y, k, c] = [(i - 1) * 0.5, [-0.4, -0.52, -0.34][i], [0.15, 0.19, 0.14][i], BRIGHT[(from + i * 3) % 10]];
      wire(s, x, y + k * 0.9, 0, -y - k * 0.9);
      s.ball(k, c, x, y, 0, 0.9).rod(k * 0.42, 0.02, GOLD, x, y + k * 0.86, 0, 8).rod(k * 0.42, 0.02, GOLD, x, y - k * 0.86, 0, 8);
      for (const t of [-0.5, 0, 0.5]) hoop(s, x, y + t * k, 0, k * (t ? 0.88 : 1.01), '#f4ecd6', 10, 0.007, true);
      o.lit.rod(k * 0.36, 0.006, '#ffe9b0', x, y - k * 0.86 - 0.012, 0, 8);
      for (let e = -1; e <= 1; e++) s.box(0.008, 0.1, 0.008, GOLD, x + e * 0.02, y - k * 0.9 - 0.05, 0);
    }
  } },
  chimes: { w: 0.32, h: 0.72, d: 0.32, t: 440, only: 'fine cloth books bakery barber', n: 1, draw: ({ s, r }) => {
    wire(s, 0, -0.2, 0, 0.2).rod(0.13, 0.02, WOOD[1], 0, -0.21, 0, 12);
    for (let i = 0; i < 7; i++) { const [a, L] = [i * 0.898, 0.18 + (i % 4) * 0.05]; const [x, z] = [Math.cos(a) * 0.1, Math.sin(a) * 0.1]; s.box(0.004, 0.1, 0.004, INK, x, -0.26, z).rod(0.011, L, i % 2 ? STEEL : GOLD, x, -0.31 - L / 2, z, 6); }
    s.box(0.004, 0.4, 0.004, INK, 0, -0.42, 0).ball(0.025, WOOD[0], 0, -0.44, 0).box(0.07, 0.09, 0.006, pick(r, BRIGHT), 0, -0.65, 0, 0.4);
  } },
  slings: { w: 1, h: 0.86, d: 0.34, t: 800, only: 'food grain utensils tailor', draw: ({ s, r }) => {
    for (let i = 0; i < 3; i++) {
      const [x, y, c] = [(i - 1) * 0.33, [-0.72, -0.58, -0.66][i], pick(r, ['#b5643c', '#a85632', '#5d3f35'])];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.box(0.012, -y - 0.05, 0.012, '#d9c490', x + a * 0.045, y / 2 + 0.03, b * 0.045, 0, b * -0.07, a * 0.07);
      s.ball(0.125, c, x, y, 0, 0.9).rod(0.06, 0.05, c, x, y + 0.12, 0, 10, 1.25).rod(0.122, 0.012, '#f1e8d4', x, y + 0.02, 0, 12);
      for (let k = 0; k < 3; k++) s.box(0.012, 0.1, 0.012, '#d9c490', x + (k - 1) * 0.02, y - 0.08, 0);
    }
  } },
  fan: { w: 1.4, h: 0.56, d: 1.4, t: 120, not: 'fuel', kin: 'ceiling fan', draw: (o) => o.q.f.fan(o.at.x, o.at.z, 0.7 + o.r() * 1.5, pick(o.r, ['#7a5a3a', '#e8e2d2', '#2d4a78', '#5f666a', '#7a2f3a'])) },
  birds: { w: 1, h: 0.7, d: 0.9, t: 480, only: 'books gift photo clothes barber mobile medicine jewel bakery', n: 1.2, draw: ({ s, r }) => {
    wire(s, 0, -0.14, 0, 0.14).box(0.8, 0.01, 0.01, CANE, 0, -0.14, 0, 0.5).box(0.8, 0.01, 0.01, CANE, 0, -0.15, 0, 2.07);
    for (let i = 0; i < 7; i++) {
      const [a, k, y, c] = [i * 0.898 + 0.5, i % 2 ? 0.38 : 0.22, -0.3 - (i % 3) * 0.13, BRIGHT[(i * 3 + Math.floor(r() * 3)) % 10]];
      const [x, z] = [Math.cos(a) * k, Math.sin(a) * k];
      s.box(0.004, -0.15 - y, 0.004, '#e8e2d2', x, (y - 0.15) / 2, z).box(0.13, 0.006, 0.055, c, x, y + 0.024, z, a, 0.55).box(0.13, 0.006, 0.055, c, x, y + 0.024, z, a, -0.55).box(0.05, 0.05, 0.02, '#f4f1ea', x, y, z, a, 0, 0.785).box(0.03, 0.09, 0.012, c, x + Math.cos(a) * 0.05, y + 0.03, z - Math.sin(a) * 0.05, a, 0, -0.6);
    }
  } },
  brollies: { w: 1.7, h: 0.64, d: 0.7, t: 500, only: 'gift clothes saree photo shoes bakery mart barber books', n: 1.3, draw: ({ s, r }) => {
    const from = Math.floor(r() * 10);
    for (let i = 0; i < 3; i++) {
      const [x, y, c, e] = [(i - 1) * 0.54, [-0.22, -0.12, -0.26][i], BRIGHT[(from + i * 3) % 10], BRIGHT[(from + i * 3 + 1) % 10]];
      wire(s, x, y, 0, -y);
      s.rod(0.29, 0.14, c, x, y - 0.07, 0, 8, 0.08).rod(0.294, 0.02, e, x, y - 0.14, 0, 8).rod(0.007, 0.3, WOOD[2], x, y - 0.22, 0, 5).box(0.045, 0.012, 0.012, WOOD[2], x + 0.018, y - 0.29, 0);
      for (let k = 0; k < 4; k++) s.box(0.55, 0.006, 0.02, e, x, y - 0.135, 0, k * 0.785);
    }
  } },
  flyers: { w: 1.6, h: 0.44, d: 0.7, t: 400, only: 'gift books kirana barber mobile photo cycle', kin: 'sport', draw: ({ s, r }) => {
    for (let i = 0; i < 4; i++) {
      const [x, z, c, b] = [(i - 1.5) * 0.4, (i % 2 ? 1 : -1) * 0.14, pick(r, BRIGHT), pick(r, BRIGHT)]; const y = -0.12 - (i % 3) * 0.05;
      wire(s, x, y, z, -y, '#e8e2d2').box(0.28, 0.006, 0.28, c, x, y, z, 0.785, 0.12).box(0.14, 0.008, 0.14, b, x, y, z, 0.785, 0.12).box(0.4, 0.008, 0.008, CANE, x, y + 0.006, z).box(0.008, 0.008, 0.4, CANE, x, y + 0.006, z, 0, 0.12);
      for (let k = 0; k < 3; k++) s.box(0.04, 0.05, 0.005, k % 2 ? c : b, x, y - 0.06 - k * 0.055, z + 0.18, 0, 0, 0.785);
    }
  } },
  tyres: { w: 1.44, h: 0.78, d: 0.62, t: 980, only: 'cycle tyre bikeshow fuel hardware', n: 2.4, draw: (o) => {
    const { s } = o; s.rod(0.02, 1.4, STEEL, 0, -0.16, 0, 7, 1, 0, HALF); for (const e of [-1, 1]) wire(s, e * 0.62, -0.16, 0, 0.16);
    for (let i = 0; i < 4; i++) { const [x, R] = [(i - 1.5) * 0.3, i % 2 ? 0.3 : 0.26]; if (i === 1) { hoop(o.sub(x, -0.13 - R, 0, HALF * 0.85), 0, 0, 0, R, '#1d1d1f', 18, 0.034); hoop(s, 0, 0, 0, R * 0.92, '#c9c4b6', 18, 0.016); o.home(); } else tyre(s, x, -0.15 - R, 0, R, false, HALF * 0.85); }
  } },
  pipes: { w: 2.3, h: 0.36, d: 0.46, t: 320, only: 'hardware tyre cycle mill fuel utensils electronics', draw: ({ s, r }) => {
    const [cs, from] = [['#c9ced1', '#e8ecee', '#3f7fae', '#8a5a3a', '#d9752a'], Math.floor(r() * 5)];
    for (let i = 0; i < 7; i++) s.rod(0.04, 2.2 - (i % 3) * 0.14, cs[(from + i * 2) % 5], (i % 2) * 0.05 - 0.025, i < 4 ? -0.3 : -0.226, i < 4 ? (i - 1.5) * 0.09 : (i - 5) * 0.09, 8, 1, 0, HALF);
    for (const x of [-0.7, 0.7]) { s.box(0.02, 0.012, 0.44, '#5f666a', x, -0.346, 0); for (const e of [-1, 1]) wire(s, x, -0.346, e * 0.21, 0.346, '#5f666a'); }
  } },
  hoist: { w: 1.7, h: 0.74, d: 0.3, t: 660, only: 'tyre cycle bikeshow fuel hardware mill furniture', draw: ({ s, r }) => {
    const [c, x] = [pick(r, ['#e2a72e', '#c8362c', '#2d6aa8']), (r() - 0.5) * 0.7];
    s.box(1.66, 0.02, 0.12, '#6d3a2a', 0, -0.012, 0).box(1.66, 0.08, 0.03, '#6d3a2a', 0, -0.06, 0).box(1.66, 0.02, 0.12, '#6d3a2a', 0, -0.108, 0);
    for (const e of [-1, 1]) { s.box(0.2, 0.18, 0.016, c, x, -0.17, e * 0.075); for (const k of [-1, 1]) s.rod(0.028, 0.03, STEEL, x + k * 0.06, -0.07, e * 0.055, 8, 1, HALF); }
    s.rod(0.11, 0.1, c, x, -0.32, 0, 14, 1, HALF).rod(0.07, 0.106, '#3a3f44', x, -0.32, 0, 12, 1, HALF).box(0.05, 0.1, 0.05, '#3a3f44', x, -0.2, 0);
    for (let i = 0; i < 7; i++) s.box(i % 2 ? 0.008 : 0.026, 0.044, i % 2 ? 0.026 : 0.008, '#8d9296', x - 0.03, -0.42 - i * 0.03, 0);
    for (const e of [0, 1]) for (let i = 0; i < 8; i++) s.box(i % 2 ? 0.006 : 0.018, 0.034, i % 2 ? 0.018 : 0.006, '#c9973e', x + 0.075 + e * 0.05, -0.36 - i * 0.036, 0.04);
    s.box(0.05, 0.05, 0.03, c, x - 0.03, -0.62, 0).box(0.02, 0.05, 0.02, '#3a3f44', x - 0.03, -0.655, 0).box(0.05, 0.02, 0.02, '#3a3f44', x - 0.012, -0.69, 0, 0, 0, 0.3).box(0.02, 0.05, 0.02, '#3a3f44', x + 0.016, -0.672, 0, 0, 0, -0.2);
  } },
  rack: { w: 1.3, h: 0.68, d: 0.54, t: 820, only: 'utensils dhaba diner bakery sweets hardware', n: 1.4, draw: ({ s, r }) => {
    for (const z of [-0.2, 0.2]) s.rod(0.014, 1.26, STEEL, 0, -0.22, z, 6, 1, 0, HALF);
    for (const x of [-0.6, 0.6]) { s.rod(0.014, 0.42, STEEL, x, -0.22, 0, 6, 1, HALF); for (const z of [-0.2, 0.2]) wire(s, x, -0.22, z, 0.22); }
    const from = Math.floor(r() * 4);
    for (let i = 0; i < 8; i++) {
      const [x, z] = [(i - 3.5) * 0.15, i % 2 ? 0.19 : -0.19];
      s.box(0.008, 0.06, 0.008, INK, x, -0.25, z);
      if ((i + from) % 4 < 2) s.rod(0.012, 0.18, INK, x, -0.36, z, 5).rod(0.1, 0.03, (i + from) % 4 ? '#2f3234' : GOLD, x, -0.54, z, 14, 1.15, HALF);
      else s.rod(0.007, 0.3, STEEL, x, -0.42, z, 5).rod(0.04, 0.05, '#d2d6d8', x, -0.58, z + 0.02, 10, 1.3);
    }
  } },
  frames: { w: 1.86, h: 0.62, d: 0.2, t: 720, only: 'cycle bikeshow', n: 2, draw: ({ s, r }) => {
    s.rod(0.02, 1.8, STEEL, 0, -0.1, 0, 7, 1, 0, HALF);
    for (const e of [-1, 1]) wire(s, e * 0.8, -0.1, 0, 0.1);
    const from = Math.floor(r() * 10);
    for (let i = 0; i < 3; i++) {
      const [x, c] = [(i - 1) * 0.6, BRIGHT[(from + i * 3) % 10]];
      s.box(0.008, 0.12, 0.008, INK, x + 0.05, -0.17, 0);
      for (const [ax, ay, bx, by] of [[-0.24, -0.54, 0, -0.56], [-0.24, -0.54, -0.07, -0.26], [0, -0.56, -0.08, -0.2], [-0.07, -0.25, 0.2, -0.23], [0, -0.56, 0.21, -0.29], [0.19, -0.18, 0.27, -0.58]]) s.rod(0.014, Math.hypot(bx - ax, by - ay), c, x + (ax + bx) / 2, (ay + by) / 2, 0, 6, 1, 0, Math.atan2(ax - bx, by - ay));
      s.rod(0.045, 0.012, STEEL, x, -0.56, 0.02, 10, 1, HALF).box(0.1, 0.02, 0.05, '#3a2a24', x - 0.085, -0.19, 0);
    }
  } },
  hampers: { w: 1.5, h: 0.7, d: 0.44, t: 620, only: 'utensils hardware grain furniture gift', kin: 'craft', n: 1.3, draw: ({ s, r }) => {
    s.rod(0.016, 1.46, CANE, 0, -0.12, 0, 7, 1, 0, HALF); for (const e of [-1, 1]) wire(s, e * 0.66, -0.12, 0, 0.12);
    for (let i = 0; i < 4; i++) { const [x, R, c] = [(i - 1.5) * 0.36, 0.13 + (i % 2) * 0.03, pick(r, [CANE, '#b98a4a', '#c8362c', '#2d6aa8', '#e8c65a'])]; wire(s, x, -0.36, 0, 0.24, '#6b4f2a'); s.rod(R * 0.75, 0.2, c, x, -0.5, 0, 12, 1.33).rod(R * 0.98, 0.02, '#7a5a2c', x, -0.4, 0, 12); for (const e of [-1, 1]) s.box(0.012, 0.16, 0.012, '#7a5a2c', x + e * R * 0.5, -0.33, 0, 0, 0, e * 0.7); }
  } },
  rail: { w: 1.78, h: 0.82, d: 0.3, t: 260, only: 'tailor clothes saree gift', kin: 'cloth', n: 1.4, draw: ({ s, q, r, type }) => {
    s.rod(0.014, 1.6, STEEL, 0, -0.12, 0, 7, 1, 0, HALF); for (const e of [-1, 1]) wire(s, e * 0.74, -0.12, 0, 0.12);
    const shirts = type !== 'saree' && r() < 0.5; const [n, one] = shirts ? [3, hangShirt(q, s, 0)] : [5, hangCloth(q, s, 0, 0.62, 0.26)];
    for (let i = 0; i < n; i++) one((i - (n - 1) / 2) * (1.5 / n), -0.13);
  } },
  chandelier: { w: 0.8, h: 0.72, d: 0.8, t: 1480, only: 'jewel saree photo diner show gift', n: 1.2, draw: (o) => {
    const { s } = o; wire(s, 0, -0.2, 0, 0.2, GOLD).rod(0.05, 0.06, GOLD, 0, -0.03, 0, 10);
    for (const [R, y, n] of [[0.32, -0.32, 12], [0.19, -0.46, 8]]) {
      hoop(s, 0, y, 0, R, GOLD, n * 2, 0.014, true);
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; const [x, z] = [Math.cos(a) * R, Math.sin(a) * R]; s.rod(0.012, 0.07, '#d8eaf0', x, y - 0.05, z, 5, 0.1, Math.PI); if (i % 2) o.lit.rod(0.012, 0.06, '#fff0c8', x, y + 0.04, z, 6, 0.5); else s.box(0.006, 0.006, R, GOLD, x / 2, y + 0.004, z / 2, HALF - a); }
    }
    s.rod(0.02, 0.4, GOLD, 0, -0.34, 0, 8).ball(0.05, '#d8eaf0', 0, -0.6, 0, 1.3); o.warm(0, -0.75, 0, 5);
  } },
  ladder: { w: 2.2, h: 0.3, d: 0.5, t: 320, only: 'hardware furniture mill electronics tyre cycle', n: 0.9, draw: ({ s }) => { for (const z of [-0.18, 0.18]) s.rod(0.022, 2.2, CANE, 0, -0.18, z, 7, 1, 0, HALF); for (let i = 0; i < 8; i++) s.rod(0.014, 0.4, '#a8824a', (i - 3.5) * 0.28, -0.18, 0, 6, 1, HALF); for (const x of [-0.7, 0.7]) for (const z of [-0.18, 0.18]) wire(s, x, -0.18, z, 0.18, '#6b4f2a'); } },
  ferns: { w: 1.3, h: 0.72, d: 0.5, t: 900, not: 'rough mill', n: 1.1, kin: 'plant', draw: ({ s, r }) => {
    for (const e of [-1, 1]) {
      const [x, y] = [e * 0.4, e > 0 ? -0.36 : -0.46];
      for (let i = 0; i < 3; i++) s.box(0.006, -y, 0.006, INK, x + Math.cos(i * 2.094) * 0.05, y / 2, Math.sin(i * 2.094) * 0.05, -i * 2.094, 0, 0.16);
      s.rod(0.09, 0.13, pick(r, ['#b5643c', '#e8e2d2', '#5d3f28']), x, y - 0.03, 0, 11, 1.35);
      leaves(s, x, 0, y - 0.08, y + 0.14, 0.2, 22, r, ['#3f7a3a', '#6fae4a', '#4f8a45'], 0.085);
      for (let i = 0; i < 7; i++) s.box(0.045, 0.2, 0.006, i % 2 ? '#5a9a48' : '#3f7a3a', x + Math.cos(i * 0.9) * 0.16, y - 0.12, Math.sin(i * 0.9) * 0.16, -i * 0.9 + HALF, 0.35);
    }
  } },
  loft: { w: 1.72, h: 0.6, d: 0.5, t: 540, lo: 2.05, hi: 2.9, not: 'jewel show', n: 1.6, kin: 'loft', draw: ({ s, r }) => {
    s.box(1.7, 0.035, 0.48, WOOD[1], 0, 0.05, 0.245); for (const e of [-1, 0, 1]) s.box(0.04, 0.05, 0.46, WOOD[2], e * 0.7, 0.026, 0.24);
    let x = -0.82;
    for (;;) {
      const k = Math.floor(r() * 4); const W = [0.52, 0.44, 0.36, 0.4][k]; const m = x + W / 2; if (x + W > 0.86) break;
      if (k === 0) {
        const c = pick(r, ['#2f5f7a', '#3f6b4a', '#7a2f3a', '#8a5a3a']);
        s.box(W - 0.02, 0.3, 0.4, c, m, 0.22, 0.24).box(W, 0.02, 0.41, STEEL, m, 0.29, 0.24).box(0.05, 0.07, 0.02, GOLD, m, 0.26, 0.45).box(W - 0.02, 0.05, 0.37, pick(r, CLOTHS), m, 0.4, 0.24);
      } else if (k === 1) s.box(W - 0.03, 0.34, 0.36, '#c9a06a', m, 0.24, 0.24, 0.04).box(0.05, 0.345, 0.365, '#e6d6b0', m, 0.24, 0.24, 0.04).box(W * 0.6, 0.16, 0.3, '#b98f5a', m, 0.49, 0.24, -0.06); else if (k === 2) for (let n = 0; n < 5; n++) s.box(W - 0.04, 0.07, 0.34, pick(r, CLOTHS), m, 0.105 + n * 0.074, 0.24, (n % 2) * 0.05); else s.rod(0.16, 0.24, '#b5643c', m, 0.19, 0.24, 10, 1.1).rod(0.13, 0.2, '#a85632', m, 0.41, 0.24, 10, 1.1).rod(0.1, 0.02, INK, m, 0.515, 0.24, 9);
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
  if (left < (kind > 0.34 && kind < 0.62 ? doorW * 240 + 40 : 260)) return;
  if (kind < 0.34) {
    const x = (r() - 0.5) * (doorW - 0.9);
    s.box(0.005, 0.1, 0.005, INK, x, -0.05, 0).ball(0.032, '#e8d02a', x, -0.13, 0, 1.15);
    for (let i = 0; i < 6; i++) s.rod(0.011, 0.09, i % 3 ? '#4f8a35' : '#c8202c', x + (i % 2 ? 0.032 : -0.032), -0.2 - i * 0.024, (i % 3) * 0.012 - 0.012, 5, 0.3, 0, i % 2 ? 0.95 : -0.95);
    s.box(0.004, 0.2, 0.004, INK, x, -0.26, 0).box(0.03, 0.03, 0.03, '#1d1a18', x, -0.37, 0, 0.5, 0.4);
  } else if (kind < 0.62) {
    const n = Math.max(4, Math.round(doorW / 0.17));
    marigolds(s, -doorW / 2 + 0.06, -0.03, doorW / 2 - 0.06, -0.03, 0.04, 0, 0.075);
    for (let i = 0; i < n; i++) s.box(0.055, 0.17, 0.008, i % 2 ? '#4f8a35' : '#3a7030', ((i + 0.5) / n - 0.5) * (doorW - 0.1), -0.15, 0.01, 0, 0, (r() - 0.5) * 0.24);
  } else if (kind < 0.8) {
    const W = doorW - 0.24;
    s.rod(0.075, W, CANE, 0, -0.1, -0.1, 10, 1, 0, HALF).box(W, 0.16, 0.012, '#b98a4a', 0, -0.22, -0.03);
    for (let i = 0; i < 4; i++) s.box(W, 0.01, 0.018, '#7a5a2c', 0, -0.16 - i * 0.04, -0.03);
    for (const e of [-1, 1]) s.box(0.025, 0.2, 0.17, '#a8283a', e * W * 0.32, -0.1, -0.1).box(0.008, 0.5, 0.008, '#e8e2d2', e * (W / 2 - 0.06), -0.3, -0.02);
  }
}
