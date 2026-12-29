import { sell } from '../deal';
import { chair, rack, type Fill } from '../parts';
import { light } from '../plans';
import { BRIGHT, pick, STEEL, Stock } from '../stock';
import { board, clamp, DARK, flank, HALF, other, part, solidAt, work, type Plan } from './goodsKit';
import { hoop, link, shine, spin } from './worksKit';

const PAGES = ['#2f6fd0', '#eef2f6', '#1f8f95', '#5a3fa0', '#c9652f'] as const;
const INKS = ['#17a0c8', '#d02a80', '#e8c42a', '#1d1d20'] as const;

/** A lit screen on its foot under the pen: a picture with an open window, or a table of figures. */
function monitor(s: Stock, g: Stock, x: number, y: number, z: number, i: number): void {
  s.box(0.5, 0.32, 0.03, '#14161a', x, y + 0.3, z).box(0.05, 0.14, 0.03, '#14161a', x, y + 0.08, z - 0.02).box(0.22, 0.012, 0.15, '#14161a', x, y + 0.008, z);
  g.box(0.47, 0.285, 0.004, PAGES[i % 5], x, y + 0.302, z + 0.015);
  if (i % 5 === 1) for (let k = 0; k < 6; k++) g.box(k ? 0.4 - (k % 3) * 0.07 : 0.42, 0.013, 0.004, k ? '#93a4b4' : '#2f6fd0', x - (k % 3) * 0.035, y + 0.41 - k * 0.038, z + 0.017);
  else {
    g.box(0.24, 0.16, 0.004, '#f6f8fa', x + 0.07, y + 0.32, z + 0.017).box(0.24, 0.024, 0.004, BRIGHT[(i + 2) % 10], x + 0.07, y + 0.388, z + 0.019);
    for (let k = 0; k < 4; k++) g.box(0.026, 0.026, 0.004, BRIGHT[(i + k) % 10], x - 0.2, y + 0.415 - k * 0.052, z + 0.017);
  }
}
function keyboard(s: Stock, x: number, y: number, z: number, c: string, up = false): void {
  if (up) s.box(0.4, 0.14, 0.02, c, x, y, z).box(0.36, 0.09, 0.024, '#6c757f', x, y + 0.008, z);
  else { s.box(0.4, 0.018, 0.14, c, x, y + 0.009, z); for (let k = 0; k < 3; k++) s.box(0.36, 0.006, 0.026, '#6c757f', x, y + 0.02, z - 0.04 + k * 0.038); }
}
function laptop(s: Stock, g: Stock, x: number, y: number, z: number, c: string, i: number): void {
  s.box(0.33, 0.016, 0.22, c, x, y + 0.008, z).box(0.29, 0.005, 0.1, DARK, x, y + 0.017, z - 0.03).box(0.33, 0.21, 0.01, c, x, y + 0.11, z - 0.135, 0, -0.26);
  g.box(0.3, 0.18, 0.014, PAGES[(i + 2) % 5], x, y + 0.112, z - 0.135, 0, -0.26).box(0.14, 0.09, 0.017, '#f4f7fa', x + 0.04, y + 0.115, z - 0.135, 0, -0.26);
}
/** Printers, laptop cartons, bottles of ink and routers, by turns. */
const devices: Fill = (s, x, y, z, w, h, r, i) => {
  if (i % 4 === 0) s.box(w * 0.9, h * 0.42, 0.24, pick(r, ['#2b2e34', '#e9ebee', '#4a525c']), x, y + h * 0.21, z).box(w * 0.66, h * 0.34, 0.01, '#fbfbf8', x, y + h * 0.54, z - 0.08, 0, -0.3).box(w * 0.5, 0.012, 0.08, '#fbfbf8', x, y + h * 0.14, z + 0.13);
  else if (i % 4 === 1) for (let k = 0; k < 2; k++) s.box(w * 0.86, h * 0.36, 0.25, pick(r, ['#c9a06a', '#d9b27a', '#e8e2d2']), x, y + h * (0.18 + k * 0.38), z).box(w * 0.36, h * 0.22, 0.256, pick(r, ['#2d4a78', '#c8362c', '#1f8f95']), x - w * 0.14, y + h * (0.18 + k * 0.38), z);
  else if (i % 4 === 2) INKS.forEach((c, k) => { s.rod(w * 0.09, h * 0.46, c, x + (k - 1.5) * w * 0.22, y + h * 0.23, z + 0.02, 7).rod(w * 0.045, h * 0.12, '#f4f4f2', x + (k - 1.5) * w * 0.22, y + h * 0.52, z + 0.02, 6); });
  else { s.box(w * 0.74, h * 0.13, 0.15, '#17191d', x, y + h * 0.08, z).box(w * 0.05, h * 0.03, 0.156, '#4fe07a', x, y + h * 0.08, z); for (const e of [-1, 1]) s.box(0.013, h * 0.55, 0.013, '#17191d', x + e * w * 0.3, y + h * 0.36, z - 0.05, 0, 0, e * 0.14); }
};
/** Keyboards, headphones, mice and coils of cable on a board at the wall under the pen. */
function pegs(s: Stock, L: number, y: number, tone: string, r: () => number): void {
  s.box(L, 1.05, 0.03, '#f7f8fa', 0, y, 0.02).box(L, 0.05, 0.035, tone, 0, y + 0.52, 0.02);
  const n = Math.max(1, Math.floor(L / 0.46));
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * (L / n);
    keyboard(s, x, y + 0.36, 0.05, i % 2 ? '#e9ebee' : '#23262a', true);
    for (const e of [-0.11, 0.11]) {
      s.box(0.012, 0.012, 0.09, STEEL, x + e, y + 0.17, 0.07);
      if ((i + Number(e > 0)) % 2) hoop(s, 0.065, 0.011, pick(r, BRIGHT), x + e, y + 0.1, 0.07, { n: 9, seg: 0 });
      else s.box(0.14, 0.014, 0.02, '#23262a', x + e, y + 0.16, 0.07).box(0.035, 0.07, 0.05, pick(r, BRIGHT), x + e - 0.07, y + 0.1, 0.07).box(0.035, 0.07, 0.05, DARK, x + e + 0.07, y + 0.1, 0.07);
      s.box(0.055, 0.03, 0.02, '#23262a', x + e, y - 0.1, 0.045).box(0.05, 0.085, 0.026, pick(r, ['#23262a', '#e9ebee', '#2d6aa8']), x + e, y - 0.18, 0.05).box(0.012, 0.02, 0.03, '#c8362c', x + e, y - 0.155, 0.05);
      s.box(0.1, 0.13, 0.03, pick(r, BRIGHT), x + e, y - 0.38, 0.05).box(0.06, 0.06, 0.034, '#f4f1ea', x + e, y - 0.39, 0.05);
    }
  }
}
/** A computer lying open: green board, cooler, memory, a box of power and its wires. Room coordinates. */
function opened(s: Stock, x: number, y: number, z: number): void {
  s.at(x, z).box(0.46, 0.17, 0.42, '#23272e', 0, y + 0.085, 0).box(0.42, 0.01, 0.38, '#2f7a4a', 0, y + 0.176, 0).box(0.1, 0.03, 0.1, STEEL, -0.07, y + 0.196, -0.06).box(0.13, 0.05, 0.13, '#8d9296', 0.13, y + 0.205, 0.1).box(0.17, 0.02, 0.05, '#c9a24a', -0.08, y + 0.19, 0.12);
  for (const k of [0, 1]) s.box(0.014, 0.05, 0.15, k ? '#1d4f9a' : '#1f6b3f', 0.04 + k * 0.03, y + 0.205, -0.06);
  ['#c8362c', '#f0d04a', '#23262a'].forEach((c, k) => link(s, [0.1, y + 0.22, 0.08 + k * 0.02], [-0.1 + k * 0.05, y + 0.19, 0.02 + k * 0.03], 0.006, c));
  s.at(0, 0);
}

/** Computer shop: lit screens in a row, laptops on the counter, printers behind it, and somebody repairing an open machine. */
export const computers: Plan = (q) => {
  const { f, w, d, h, r, s, m } = q;
  const tone = pick(r, ['#1f5fae', '#0f7f86', '#5a3fa0']);
  f.look({ wall: '#eef2f6', dado: tone, floor: 'tiles', ceiling: '#fbfcfd', tint: '#dfe6ec' });
  const [g, o] = [new Stock(), other(m)];
  const [sd, T, top] = [0.32, clamp(d - 1.95, 0.36, 0.5), Math.min(h - 0.5, 2.06)];
  const dz = -d + sd + clamp(d - 1.8, 0.56, 0.78) + T / 2;
  const [front, kz] = [dz + T / 2, dz - T / 2 - 0.3];
  const back = q.back();
  back.box(w - 0.04, 0.86, sd - 0.02, tone, 0, 0.43, sd / 2);
  for (let i = 0; i < Math.floor(w / 0.6); i++) back.box(w / Math.floor(w / 0.6) - 0.06, 0.74, 0.012, '#f4f6f8', (i + 0.5 - Math.floor(w / 0.6) / 2) * (w / Math.floor(w / 0.6)), 0.43, sd - 0.005);
  rack(q, back, w - 0.06, 0.9, top, sd, 3, '#f4f6f8', devices, 0.42, '#d5dde5');
  f.solid(-w / 2, -d, w / 2, -d + sd);
  const sign = Math.min(w - 0.5, 1.9);
  board(q, 'computers', ['#12305a', '#ffffff', '#8fd0ff'], ['कंप्यूटर · प्रिंटर · मरम्मत', 'Computers, printers and repairs'], [], sign, [0, top + 0.05 + sign * 0.09, -d + 0.05]);
  s.at(0, dz).box(w - 0.04, 0.88, T - 0.06, '#f4f6f8', 0, 0.44, 0).box(w - 0.02, 0.045, T + 0.03, '#2a2f38', 0, 0.9, 0).box(w - 0.06, 0.16, 0.012, tone, 0, 0.6, T / 2 - 0.026);
  g.at(0, dz).box(w - 0.1, 0.016, 0.01, '#9fd8ff', 0, 0.85, T / 2 - 0.02);
  f.solid(-w / 2, dz - T / 2, w / 2, dz + T / 2);
  const many = Math.max(1, Math.floor((w - 1.1) / 0.62));
  for (let i = 0; i < many; i++) laptop(s, g, m * (w / 2 - 0.3 - i * 0.62), 0.923, 0.05, ['#9aa3ac', '#23262a', '#c9ced4', '#7a2f3a'][(i + (f.plan.seed % 4)) % 4], i);
  const wide = w >= 4.5 && front < -2.5;
  const cx = wide ? 0 : o * Math.min(0.3, w / 2 - 0.9);
  const { mid, L } = flank(q, 0.62, front - 0.08);
  if (L > 1.3) {
    const t = q.side(m, mid);
    g.at((m * w) / 2, mid, -m * HALF);
    const n = Math.floor(L / 0.72);
    const at = (i: number): number => (i + 0.5 - n / 2) * (L / n);
    t.box(L, 0.04, 0.58, '#f4f6f8', 0, 0.74, 0.3).box(L, 0.3, 0.03, tone, 0, 0.56, 0.05);
    for (let i = 0; i <= n; i++) t.box(0.04, 0.72, 0.5, '#c9d1d8', (i / n - 0.5) * (L - 0.04), 0.36, 0.28);
    const printer = n - 1;
    for (let i = 0; i < n; i++) {
      if (n > 1 && i === (m > 0 ? printer : 0)) {
        t.box(0.46, 0.2, 0.36, '#e9ebee', at(i), 0.86, 0.24).box(0.4, 0.02, 0.3, '#3a4048', at(i), 0.965, 0.22).box(0.34, 0.26, 0.008, '#fbfbf8', at(i), 1.08, 0.09, 0, -0.25).box(0.36, 0.05, 0.02, '#23262a', at(i), 0.82, 0.42);
        g.box(0.05, 0.03, 0.01, '#5fe08a', at(i) + 0.15, 0.93, 0.425);
        const sheet = part(q, new Stock().box(0.24, 0.004, 0.3, '#fdfdfb', 0, 0, 0).box(0.16, 0.0045, 0.02, '#5a6470', 0, 0, 0.08).box(0.16, 0.0045, 0.02, '#5a6470', 0, 0, 0.03), 0, 0.83, mid + m * at(i));
        sheet.rotation.y = -m * HALF;
        let time = r() * 5;
        f.tick((dt) => { time = (time + dt) % 5; sheet.position.x = m * (w / 2 - 0.26 - Math.min(1, time / 3.4) * 0.24); });
        continue;
      }
      monitor(t, g, at(i), 0.76, 0.2, i + (f.plan.seed % 5));
      keyboard(t, at(i) - 0.02, 0.76, 0.45, '#23262a');
      t.box(0.05, 0.022, 0.08, '#23262a', at(i) + 0.26, 0.772, 0.45).box(0.18, 0.4, 0.38, '#1a1d22', at(i) + 0.2, 0.22, 0.26).box(0.13, 0.05, 0.01, '#3a4048', at(i) + 0.2, 0.36, 0.45);
      g.box(0.018, 0.018, 0.01, '#4fb0ff', at(i) + 0.2, 0.28, 0.452);
    }
    solidAt(q, m, 0.6, mid + L / 2, mid - L / 2);
    s.at(0, 0);
    if (w > 3.4) for (let i = 0; i < n; i++) {
      const [x, z] = [m * (w / 2 - 0.86), mid + m * at(i)];
      if (n > 1 && i === (m > 0 ? printer : 0)) continue;
      chair(s, x, z, -m * HALF, i % 2 ? '#2d3a4a' : '#3a2f4a');
      if (i === (n < 2 ? 0 : m > 0 ? printer - 1 : 1) && w > 3.8) {
        f.person({ x, z, turn: -m * HALF, pose: 'sit', seatY: 0.45, act: 'write', look: { woman: r() < 0.5, wear: 'shirt', over: 'sweater', head: 'bare' } });
        f.solid(x - 0.2, z - 0.22, x + 0.2, z + 0.22);
      }
    }
  }
  if (wide) {
    const [bx, bz] = [o * (w / 2 - 0.9), clamp((front - 0.58) / 2, -2.2, -1.3)];
    s.at(bx, bz).box(0.54, 0.05, 1.2, '#caa671', 0, 0.8, 0).box(0.46, 0.76, 0.05, '#8f6a42', 0, 0.4, 0.5).box(0.46, 0.76, 0.05, '#8f6a42', 0, 0.4, -0.5).box(0.5, 0.012, 0.6, '#1f7a5a', 0, 0.83, 0.12);
    opened(s, bx, 0.836, bz + 0.14);
    spin(q, new Stock().box(0.08, 0.005, 0.016, '#d5e9f8', 0, 0, 0).box(0.016, 0.005, 0.08, '#d5e9f8', 0, 0, 0), [bx - 0.07, 1.055, bz + 0.08], 'y', 11);
    g.at(bx, bz).rod(0.05, 0.004, '#58b8ff', -0.07, 1.05, -0.06 + 0.14, 10).box(0.06, 0.03, 0.004, '#ffb35a', 0.1, 0.885, -0.34);
    s.at(bx, bz).box(0.09, 0.04, 0.14, '#e0a030', 0.1, 0.85, -0.38).rod(0.012, 0.16, '#c8362c', -0.14, 0.84, -0.3, 5, 1, HALF).rod(0.012, 0.14, '#2d6aa8', -0.08, 0.84, -0.4, 5, 1, HALF).box(0.14, 0.03, 0.1, STEEL, -0.05, 0.845, -0.52);
    f.solid(bx - 0.28, bz - 0.6, bx + 0.28, bz + 0.6);
    work(q, f.person({ x: o * (w / 2 - 0.36), z: bz + 0.12, turn: o * HALF, look: { woman: false, wear: 'shirt', top: '#e9ecef', over: 'none', head: 'bare', face: 'glasses' } }), 'write');
  } else if (w > 2.9) opened(s, o * (w / 2 - 0.3), 0.922, dz);
  const wall = wide ? clamp(-front - 0.5, 1, 2.3) : Math.min(-front - 0.75, 1.7);
  if (wall > 0.5) pegs(q.side(o, wide ? -0.35 - wall / 2 : -0.7 - wall / 2), wall, 1.68, tone, r);
  shine(q, g);
  light(q, front + 0.4, 10);
  s.at(0, 0);
  const keeper = q.person(cx, kz, Math.PI, { woman: r() < 0.4, wear: 'shirt', over: 'vest', head: 'bare', neck: 'none' });
  sell(q, { keeper, home: [cx, kz, Math.PI], buyer: [cx, front + 0.42], goods: ['mouse', 'keys', 'pendrive', 'ink', 'router', 'ear', 'laptop'], way: 'unbox', hello: ['Laptop, printer, or something to repair?', 'लैपटॉप, प्रिंटर या कुछ बनवाना है?'], label: ['Computers and parts', 'कंप्यूटर का सामान'], from: (i) => [clamp(cx + ((i % 3) - 1) * 0.6, -w / 2 + 0.35, w / 2 - 0.35), Math.min(kz, -d + sd + 0.28)], desk: [cx, 0.925, dz] });
};
