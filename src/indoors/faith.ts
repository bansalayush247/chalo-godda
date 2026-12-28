import * as THREE from 'three';
import { glow, Kit, type Look } from '../models';
import { arch, diya, garland, mat, matka, table, wallPieces as W, WOODS } from './furniture';
import { helper, person, player, waiting } from './common';
import { PI, type Actor, type Frame, type Piece, type Space } from './space';

const PRIEST: Partial<Look> = { woman: false, wear: 'dhoti', over: 'shawl', accent: '#e8a03a', top: '#f2ead9', low: '#f4ecd6', head: 'bare', neck: 'mala', face: 'clean' };
const SHOES = (c: string): Kit => { const k = new Kit(); for (const x of [-0.06, 0.06]) k.box(0.085, 0.05, 0.24, c, x, 0.03, 0).box(0.07, 0.03, 0.1, '#17120f', x, 0.055, 0.05); return k; };
const RACK: Piece = { w: 1.1, d: 0.42, draw: (t) => { t.paint((k) => { for (const y of [0.06, 0.32, 0.58]) k.box(1.04, 0.03, 0.34, '#8a6240', 0, y, 0.2); for (const x of [-0.51, 0.51]) k.box(0.04, 0.64, 0.36, '#6d4a34', x, 0.32, 0.2); for (let i = 0; i < 9; i++) for (const e of [-0.045, 0.045]) k.box(0.07, 0.05, 0.22, ['#7a3b2c', '#23262a', '#2f5f8f', '#c98a2a', '#8f4f5a'][i % 5], -0.38 + (i % 4) * 0.25 + e, 0.1 + Math.floor(i / 4) * 0.26, 0.2); }); } };
/** A brass bell on a chain from the ceiling. */
const bell = (q: Space, x: number, z: number, s = 1): void => { q.f.kit.cyl(0.006, 0.006, Math.max(0.1, q.h - 2.12), '#8a6a2a', x, (q.h + 2.12) / 2, z, 4).lathe([[0.1 * s, 0], [0.085 * s, 0.03 * s], [0.06 * s, 0.13 * s], [0.02 * s, 0.17 * s], [0, 0.18 * s]], '#c9962a', x, 2.12 - 0.17 * s, z, 12).ball(0.022 * s, '#8a6a2a', x, 2.1 - 0.17 * s, z); };
const flame = (q: Space, x: number, y: number, z: number): THREE.Mesh => { const m = q.f.add(new Kit().ball(0.022, '#ffc45a', 0, 0.03, 0, [1, 2, 1], 6).mesh(glow)); m.position.set(x, y, z); return m; };

interface Shrine { t: Frame; lamps: [number, number][] }
/** The inner room: a lit recess behind half-drawn curtains, with flowers, lamps and a water pot. */
function shrine(q: Space, n: number): Shrine | null {
  const w = Math.min(3.4, Math.max(1.9, q.w - 1.2));
  const lamps: [number, number][] = [];
  const [stone, step, cloth] = ([['#f1e6d0', '#d9c9a8', 'curtain1'], ['#e8a85a', '#8f3f2e', 'curtain2'], ['#7a5233', '#5b3a22', 'curtain1'], ['#cfd6d8', '#8a9299', 'curtain2'], ['#d98a8a', '#f1e6d0', 'curtain1']] as [string, string, string][])[n % 5];
  const p: Piece = { w, d: 1.75, tall: q.h, solids: [[-w / 2, 0, w / 2, 1.5]], spot: [0, 2.15], draw: (t) => {
    const iw = Math.min(1.5, w - 0.7);
    const top = Math.min(1.35, q.h - 1.25);
    t.paint((k) => {
      k.box(w, 0.16, 1.5, step, 0, 0.08, 0.75).box(w - 0.4, 0.16, 1.2, stone, 0, 0.24, 0.62);
      if (n % 5 === 1 || n % 5 === 3) { for (const s of [-1, 1]) k.cyl(0.13, 0.15, 1.9, stone, s * (w / 2 - 0.24), 1.27, 1.05, 12).cyl(0.19, 0.13, 0.14, step, s * (w / 2 - 0.24), 2.24, 1.05, 12).cyl(0.16, 0.2, 0.12, step, s * (w / 2 - 0.24), 0.38, 1.05, 12); k.box(w, 0.26, 0.5, stone, 0, 2.42, 1); for (let i = 0; i < 5; i++) k.box((w - 0.2) * (1 - i * 0.17), 0.1, 0.4, i % 2 ? step : stone, 0, Math.min(q.h - 0.08, 2.58 + i * 0.1), 0.9); }
      else if (n % 5 === 2) { for (const s of [-1, 1]) k.box(0.16, 2, 0.2, stone, s * (w / 2 - 0.12), 1.2, 1).box(0.1, 1.7, 0.1, step, s * (w / 2 - 0.34), 1.1, 1); k.box(w, 0.2, 0.26, stone, 0, 2.25, 1).box(w + 0.1, 0.08, 0.34, step, 0, 2.38, 1); for (let i = 0; i < 9; i++) k.prism([[-0.09, 0], [0.09, 0], [0, 0.16]], 0.1, step, -w / 2 + (w * (i + 0.5)) / 9, 2.42, 1); }
      else { for (const s of [-1, 1]) k.box((w - iw) / 2, Math.min(2.5, q.h), 0.3, stone, s * (w / 2 - (w - iw) / 4), Math.min(2.5, q.h) / 2, 0.95); k.add(arch(iw, top, 0.14, 0.4, step), step, 0, 0.32, 0.82).box(w, Math.max(0.1, Math.min(2.5, q.h) - 0.32 - top - iw * 0.62), 0.28, stone, 0, (Math.min(2.5, q.h) + 0.32 + top + iw * 0.62) / 2, 0.94); }
      k.box(iw + 0.3, 2.1, 0.04, '#8c3a22', 0, 1.3, 0.05).box(iw - 0.1, 0.34, 0.5, '#d9a92f', 0, 0.5, 0.36).box(iw - 0.02, 0.05, 0.56, '#b3261e', 0, 0.69, 0.36);
      k.lathe([[0.05, 0], [0.13, 0.06], [0.14, 0.15], [0.07, 0.22], [0.09, 0.26]], '#d9a92f', 0, 0.72, 0.36, 14).ball(0.075, '#8a5a34', 0, 1.02, 0.36); for (let i = 0; i < 6; i++) k.box(0.05, 0.012, 0.2, '#4a7a3a', 0, 0, -0.08, [0.5, i * 1.05, 0], [0, 0.98, 0.36]);
      for (let i = 0; i < 26; i++) k.ball(0.04, ['#f2b52a', '#e88a1f', '#c2352e', '#fff3d6'][i % 4], (((i * 37) % 100) / 100 - 0.5) * (iw - 0.2), 0.74 + ((i * 13) % 10) * 0.006, 0.2 + ((i * 53) % 100) * 0.0034, undefined, 5);
    });
    t.paint((k) => { k.box(iw + 0.1, 1.6, 0.02, '#ffb85c', 0, 1.42, 0.085); }, true);
    t.paint((k) => { k.box(iw + 0.06, 0.5, 0.02, '#7a2418', 0, 0.75, 0.1); });
    t.print('mandala', 0, 1.62, 0.1, Math.min(0.95, iw - 0.2));
    for (const s of [-1, 1]) t.print(cloth, s * (iw / 2 - 0.17), 1.32, 0.62, 0.42, 0, false, false, 1.75);
    t.paint((k) => { k.box(iw, 0.03, 0.03, '#c9962a', 0, 2.2, 0.62); });
    t.put(garland(Number(iw.toFixed(1)), 0.2), 0, 1.24, 0, 2.18);
    for (const x of [-iw * 0.42, -iw * 0.2, iw * 0.2, iw * 0.42]) { t.put(diya(), x, 1.28, 0, 0.32); lamps.push(t.at(x, 1.28)); }
    const [lx, lz] = t.at(0, 0.75);
    q.f.lamp(lx, 1.7, lz, 7);
  } };
  const t = q.place(p, ['back'], 'mid') ?? q.place({ ...p, w: 1.9 }, ['left', 'right'], 'mid');
  return t && { t, lamps };
}
const lampTree = (): Piece => ({ w: 0.6, d: 0.6, draw: (t) => { t.paint((k) => { k.cyl(0.16, 0.2, 0.06, '#c9962a', 0, 0.03, 0.3, 12).cyl(0.02, 0.03, 1.25, '#c9962a', 0, 0.65, 0.3, 8); for (const [y, r] of [[0.5, 0.2], [0.85, 0.15], [1.15, 0.1]]) k.cyl(r, r * 0.8, 0.03, '#d9a92f', 0, y, 0.3, 14); k.ball(0.04, '#d9a92f', 0, 1.32, 0.3); }).paint((k) => { for (const [y, r] of [[0.53, 0.17], [0.88, 0.12], [1.18, 0.08]]) for (let i = 0; i < 6; i++) k.ball(0.014, '#ffc45a', Math.cos(i * 1.05) * r, y + 0.02, 0.3 + Math.sin(i * 1.05) * r, [1, 2, 1], 5); }, true); } });
const donation = (): Piece => ({ w: 0.6, d: 0.46, draw: (t) => { t.paint((k) => { k.box(0.5, 0.7, 0.36, '#b3261e', 0, 0.45, 0.22).box(0.54, 0.05, 0.4, '#d9a92f', 0, 0.82, 0.22).box(0.16, 0.012, 0.03, '#17120f', 0, 0.85, 0.22).box(0.07, 0.09, 0.03, '#c9ccd0', 0, 0.62, 0.41); }).print('donation', 0, 0.42, 0.405, 0.42); } });
const music = (q: Space): Piece => ({ w: 2, d: 1.3, solids: [], draw: (t) => {
  t.print('dari1', 0, 0.012, 0.62, 1.95, 0, true, false, 1.2).paint((k) => { k.box(0.5, 0.2, 0.26, '#7a3b2c', -0.45, 0.12, 0.95).box(0.46, 0.02, 0.1, '#f4f1ea', -0.45, 0.23, 1.02).box(0.48, 0.16, 0.03, '#5b3a22', -0.45, 0.3, 0.85, [0, 0, 0]).cyl(0.11, 0.09, 0.42, '#a8542f', 0, 0, 0, 12, [0, 0, PI / 2], [0.5, 0.13, 0.95]).cyl(0.115, 0.115, 0.02, '#efe3c4', 0, 0, 0, 12, [0, 0, PI / 2], [0.72, 0.13, 0.95]).cyl(0.095, 0.095, 0.02, '#efe3c4', 0, 0, 0, 12, [0, 0, PI / 2], [0.28, 0.13, 0.95]); });
  t.who({ x: -0.45, z: 0.5, turn: PI, pose: 'floor', look: { woman: false, wear: 'kurta', over: 'shawl' }, acts: [['count', 6], ['talk', 3]] });
  if (q.cast.length < 5) t.who({ x: 0.5, z: 0.5, turn: PI, pose: 'floor', look: { woman: false, wear: 'dhoti', over: 'vest' }, acts: [['count', 5], [null, 2]] });
} });
const tulsi = (): Piece => ({ w: 0.9, d: 0.9, draw: (t) => { t.paint((k) => { k.box(0.8, 0.18, 0.8, '#d9c9a8', 0, 0.09, 0.45).box(0.56, 0.62, 0.56, '#b5503a', 0, 0.48, 0.45).box(0.66, 0.1, 0.66, '#f1e6d0', 0, 0.84, 0.45).box(0.46, 0.02, 0.46, '#4a3a2a', 0, 0.9, 0.45); for (let i = 0; i < 16; i++) k.ball(0.07, i % 2 ? '#4a7a3a' : '#5f8f45', Math.cos(i * 2.4) * 0.16, 1.02 + (i % 5) * 0.09, 0.45 + Math.sin(i * 2.4) * 0.16, undefined, 5); }).put(diya(), 0, 0.82, 0, 0.18); } });
const pillars = (q: Space, n: number, c: string, base: string): void => { if (q.w < 6 || q.d < 6) return; for (const x of [-q.w / 2 + 1.55, q.w / 2 - 1.55]) for (const z of q.d > 8 ? [-q.d * 0.3, -q.d * 0.6] : [-q.d * 0.42]) q.try({ w: 0.5, d: 0.5, draw: (t) => { t.paint((k) => { if (n % 2) k.cyl(0.16, 0.18, q.h, c, 0, q.h / 2, 0.25, 12); else k.box(0.3, q.h, 0.3, c, 0, q.h / 2, 0.25); k.box(0.46, 0.3, 0.46, base, 0, 0.15, 0.25).box(0.46, 0.2, 0.46, base, 0, q.h - 0.1, 0.25).cyl(0.23, 0.23, 0.06, base, 0, 1.2, 0.25, 12); }); } }, x, z - 0.25); };

const evening = (q: Space): boolean => q.play.hour >= 18 && q.play.hour < 19;
/** Shoes off, bell, folded hands, prasad; at dusk the lamps go round too. */
async function worship(q: Space, s0: Shrine, rack: Frame, bellAt: [number, number], priest: Actor, others: Actor[]): Promise<void> {
  const { play } = q;
  const me = player(q);
  const aarti = evening(q);
  await q.scene([priest, ...others], async (s) => {
    await q.walk(s, 'me', ...rack.spot);
    await s.face('me', rack.x, rack.z);
    me.pose('squat');
    await s.wait(0.9);
    const pair = q.prop(SHOES('#5b3a22'));
    const [rx, rz] = rack.at(0.25, 0.62);
    pair.position.set(rx, 0, rz);
    q.f.group.add(pair);
    me.pose('stand');
    await s.wait(0.2);
    await q.walk(s, 'me', ...bellAt);
    me.act('ring', 1.1);
    for (let i = 0; i < 2; i++) { play.tone([1046, 1568, 2637], 1.4, 0.035, 'sine'); await s.wait(0.5); }
    await q.walk(s, 'me', ...s0.t.spot);
    await s.face('me', s0.t.x, s0.t.z);
    me.act('pray', aarti ? 6 : 2.4);
    if (aarti) {
      const tray = q.prop(new Kit().cyl(0.13, 0.11, 0.02, '#c9962a', 0, 0.02, 0, 14).cyl(0.02, 0.02, 0.05, '#c9962a', 0, 0.05, 0, 6));
      const fire = q.prop(new Kit().ball(0.02, '#ffc45a', -0.05, 0.08, 0, [1, 2, 1], 6).ball(0.02, '#ffc45a', 0.05, 0.08, 0, [1, 2, 1], 6).ball(0.024, '#ffd98a', 0, 0.1, 0, [1, 2, 1], 6), glow);
      q.f.group.add(tray, fire);
      priest.h.object.rotation.y = s0.t.turn;
      others.forEach((o) => o.h.act('pray', 6));
      let tick = 0;
      play.say('The evening aarti begins', 'संध्या आरती शुरू हुई');
      await s.tween(5.5, (t) => {
        const a = t * PI * 6;
        const o = priest.h.object.position;
        const [dx, dz] = [-Math.sin(priest.h.object.rotation.y), -Math.cos(priest.h.object.rotation.y)];
        for (const m of [tray, fire]) m.position.set(o.x + dx * 0.42 + Math.cos(a) * 0.2 * Math.cos(priest.h.object.rotation.y), 1.28 + Math.sin(a) * 0.2, o.z + dz * 0.42 - Math.cos(a) * 0.2 * Math.sin(priest.h.object.rotation.y));
        priest.h.act('give', 0.2);
        if (Math.floor(t * 22) > tick) { tick++; play.tone(tick % 2 ? [1318, 2093] : [1046, 1760], 0.5, 0.025, 'sine'); }
      });
      tray.visible = fire.visible = false;
    } else await s.wait(2.2);
    const gap = Math.hypot(priest.x - s0.t.spot[0], priest.z - s0.t.spot[1]);
    if (gap > 1.3) { const t = 1 - 0.95 / gap; await s.go(priest.h, priest.x + (s0.t.spot[0] - priest.x) * t, priest.z + (s0.t.spot[1] - priest.z) * t, 1.2); }
    await s.face(priest.h, ...s0.t.spot);
    await s.face('me', priest.h.object.position.x, priest.h.object.position.z);
    await q.pass(s, priest.h, me, q.prop(new Kit().cyl(0.06, 0.05, 0.02, '#6d9a4a', 0, 0, 0, 8).ball(0.028, '#f2c98a', 0, 0.03, 0).ball(0.024, '#e8a03a', 0.03, 0.025, 0.01)));
    me.act('eat', 1.3);
    await s.wait(1.2);
    play.feed(aarti ? 18 : 12);
    play.say('Prasad: a sweet and a bit of coconut', 'प्रसाद मिला');
    me.hold(null);
    await q.walk(s, 'me', ...rack.spot);
    me.pose('squat');
    await s.wait(0.7);
    pair.visible = false;
    me.pose('stand');
  });
}
export function temple(q: Space, n: number): void {
  const looks: [string, string, 'marble' | 'red' | 'mosaic' | 'tiles', string][] = [['#fbf1dc', '#d98a3a', 'marble', '#8f3f2e'], ['#f7c98a', '#b3452a', 'red', '#6d2a1c'], ['#e2eef2', '#5b8fae', 'mosaic', '#33506b'], ['#f6dcd6', '#c2556a', 'tiles', '#7a2f3a'], ['#eef0dc', '#7f9a5a', 'marble', '#4f5a2a'], ['#fff6e0', '', 'red', '#8a5a2a']];
  const [wall, dado, floor, trim] = looks[n % looks.length];
  q.f.look({ wall, dado, floor, trim, ceiling: '#f6efdf' });
  const rack = q.place({ ...RACK, spot: [0, 0.82] }, ['front', 'left', 'right'], 'ends') as Frame | null;
  const s0 = shrine(q, n);
  if (!s0) return;
  const [bx, bz] = q.spot(s0.t.spot[0], s0.t.spot[1] + (q.d > 5 ? 1.1 : 0.3));
  if (n % 3 === 1) for (let i = 0; i < 5; i++) bell(q, (i - 2) * 0.34 + bx, bz - 0.3, 0.7 + (i % 2) * 0.3); else bell(q, bx, bz - 0.32, n % 3 ? 1.7 : 1.3);
  const side = s0.t.at(q.w > 4 ? 1.15 : 0.62, 1.95);
  const priest = q.who({ x: side[0], z: side[1], turn: s0.t.turn + 0.7, look: { ...PRIEST, accent: ['#e8a03a', '#f4ecd6', '#c2352e'][n % 3] }, acts: [['pray', 4], ['give', 1.6], [null, 3], ['talk', 2]] });
  const folk: Actor[] = [];
  pillars(q, n, ['#f1e6d0', '#e8a85a', '#cfe0ea', '#f4d9d0'][n % 4], ['#8f3f2e', '#6d2a1c', '#5b8fae', '#c2556a'][n % 4]);
  const extra: (() => Piece)[] = [lampTree, donation, () => music(q), tulsi, () => mat('dari2', 2, 1.2), () => W.plant(n), lampTree, () => W.bench(1.6), () => ({ w: 1.5, d: 0.62, draw: (t: Frame) => { t.put(table(1.44, 0.56, WOODS[3])).paint((k) => { for (let i = 0; i < 6; i++) k.cyl(0.13, 0.1, 0.05, '#c9ccd0', -0.55 + (i % 3) * 0.5, 0.8, 0.16 + Math.floor(i / 3) * 0.28, 10).ball(0.09, ['#f2b52a', '#c2352e', '#fff3d6'][i % 3], -0.55 + (i % 3) * 0.5, 0.84, 0.16 + Math.floor(i / 3) * 0.28, [1, 0.5, 1], 6); }).print('prasad', 0, 0.6, 0.57, 0.6); } }), () => ({ w: 0.5, d: 0.44, draw: (t: Frame) => { t.put(matka()); } })];
  const pick = [[0, 1, 2, 5, 9, 8], [3, 1, 8, 6, 4, 5], [2, 0, 1, 9, 5, 7], [8, 3, 0, 1, 5, 4]][n % 4];
  q.fill(pick.map((i) => extra[i]), q.area > 40 ? 6 : 3, ['left', 'right', 'back']);
  if (q.area > 34) q.rows({ w: 1.1, d: 0.75, solids: [], draw: (t) => { t.print('chatai', 0, 0.011, 0.38, 1.05, 0, true, false, 0.7); if (folk.length < 2 && q.r() < 0.6) folk.push(t.who({ x: 0, z: 0.4, turn: PI, pose: 'floor', look: { woman: folk.length === 0, head: folk.length ? 'cap' : 'pallu', over: 'shawl' }, acts: [['pray', 6], [null, 3]] })); } }, [-q.w * 0.3, -q.d + 2.7, q.w * 0.3, -1.6], 0.35, 0.3, PI, 9);
  const standing = person(q, s0.t.spot[0] - 0.95, s0.t.spot[1] + 0.3, 0, { woman: true, wear: 'saree', head: 'pallu', over: 'shawl' }, [['pray', 7], [null, 2]]);
  if (standing) folk.push(standing);
  if (rack) q.use([bx, bz], 'Pray', 'पूजा कीजिए', () => worship(q, s0, rack, [bx, bz], priest, folk), undefined, 1.8);
  if (rack) q.stick('shoes', rack.side, rack.side === 'front' ? rack.x : rack.z, 1.25, 0.8);
  q.f.kit.stamp(garland(Number(Math.min(q.w - 0.4, 6).toFixed(1)), 0.22).k, 0, q.h - 0.25, -q.d + 0.12);
  if (n % 2 && q.area > 30) q.rug('mandala', 0, -q.d * 0.45, 1.8, 1.8);
  if (evening(q)) for (const [x, z] of s0.lamps) flame(q, x, 0.36, z);
  if (q.area > 50) helper(q, { woman: false, wear: 'dhoti' });
  q.lights(9, 1, n % 2 ? 'bulb' : 'tube');
  q.window('left'); q.window('right');
  q.dress(['cal3', 'silence', 'clean', 'paint1', 'notice1'], n % 2 ? 3 : 5);
}

export function mosque(q: Space, n: number): void {
  q.f.look({ wall: n % 2 ? '#e3efe6' : '#f4f1e6', dado: n % 2 ? '#2f7a5a' : '#8fb0a0', floor: n % 2 ? 'marble' : 'mosaic', trim: '#2f5f4a', ceiling: '#f6f4ec' });
  const { w, d, h } = q;
  const taps = q.place({ w: 1.7, d: 0.6, spot: [0, 1.0], solids: [[-0.85, 0, 0.85, 0.5]], draw: (t) => { t.paint((k) => { k.box(1.66, 0.9, 0.08, '#cfe6e0', 0, 0.6, 0.05).box(1.66, 0.12, 0.5, '#b9c9c4', 0, 0.06, 0.3).box(1.66, 0.05, 0.05, '#8aa39c', 0, 0.16, 0.54); for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.4; k.cyl(0.018, 0.018, 0.14, '#c9ccd0', 0, 0, 0, 6, [PI / 2, 0, 0], [x, 0.78, 0.14]).box(0.07, 0.02, 0.02, '#c9ccd0', x, 0.82, 0.16).cyl(0.012, 0.012, 0.05, '#c9ccd0', x, 0.75, 0.2, 6).cyl(0.13, 0.13, 0.06, '#d9d3c4', x, 0.3, 0.3, 10); } }).print('wash', 0, 1.35, 0.03, 0.8); } }, ['front', 'left', 'right'], 'ends');
  const rack = q.place({ ...RACK, spot: [0, 0.82] }, ['front', 'right', 'left'], 'ends');
  q.place({ w: 1.7, d: 0.5, tall: 2.6, draw: (t) => { t.paint((k) => { const hi = Math.min(1.35, h - 1.4); k.add(arch(0.95, hi, 0.2, 0.34, '#2f7a5a'), '#2f7a5a', 0, 0, 0.06).add(arch(0.75, hi, 0.1, 0.38, '#e0c06a'), '#e0c06a', 0, 0, 0.04).box(0.8, hi + 0.4, 0.03, '#f6f2e2', 0, (hi + 0.4) / 2, 0.05); }).print('jali', 0, 1.25, 0.075, 0.55); } }, ['back'], 'mid');
  q.place({ w: 0.9, d: 1.1, draw: (t) => { t.paint((k) => { for (let i = 0; i < 3; i++) k.box(0.8, 0.24 * (3 - i), 0.34, i % 2 ? '#8a6240' : '#7a5233', 0, 0.12 * (3 - i), 0.2 + i * 0.33); k.box(0.8, 0.7, 0.05, '#7a5233', 0, 1.05, 0.05); }); } }, ['back'], 'ends');
  if (w > 6 && d > 6) for (const x of [-w / 4, w / 4]) q.try({ w: 0.5, d: 0.5, draw: (t) => { t.paint((k) => { k.cyl(0.17, 0.19, h, '#f4f1e6', 0, h / 2, 0.25, 14).cyl(0.24, 0.24, 0.24, '#8fb0a0', 0, 0.12, 0.25, 14).cyl(0.26, 0.18, 0.2, '#8fb0a0', 0, h - 0.1, 0.25, 14); }); } }, x, -d * 0.55);
  let elder: Actor | null = null;
  const mats = q.rows({ w: 0.72, d: 1.2, solids: [], spot: [0, 0.35], draw: (t) => { t.print('prayer', 0, 0.012, 0.6, 0.68, PI, true, false, 1.15); } }, [-w / 2 + 0.4, -d + 0.95, w / 2 - 0.4, -1.55], 0.1, 0.18, PI, 64);
  const back = mats[mats.length - 1 - Math.floor(mats.length > 6 ? 2 : 0)];
  if (mats.length > 2) { const m = mats[0]; const [x, z] = m.at(0, 0.4); elder = q.who({ x, z, turn: 0.4, pose: 'floor', look: { woman: false, wear: 'kurta', top: '#f4f1e6', low: '#f4f1e6', over: 'shawl', accent: '#5a5a60', head: 'skullcap', face: 'beard', hair: '#d8d4ca' }, acts: [[null, 6], ['talk', 1.5], ['pray', 4]] }); }
  for (const i of [3, 8]) if (mats[i] && q.area > 60) { const [x, z] = mats[i].at(0, 0.4); q.who({ x, z, turn: 0, pose: i === 3 ? 'kneel' : 'floor', look: { woman: false, wear: 'kurta', head: 'skullcap', over: 'sweater' }, acts: [['pray', 8], [null, 4]] }); }
  const { play } = q;
  if (taps) q.use(taps.spot, 'Wash at the taps', 'हाथ-पैर धोइए', () => q.scene([], async (s) => {
    await q.walk(s, 'me', ...taps.spot);
    await s.face('me', taps.x, taps.z);
    player(q).pose('squat');
    player(q).act('count', 2.4);
    const water = q.prop(new Kit().cyl(0.01, 0.014, 0.42, '#cfe6f0', 0, 0, 0, 6));
    const [x, z] = taps.at(-0.2, 0.22);
    water.position.set(x, 0.52, z);
    q.f.group.add(water);
    for (let i = 0; i < 5; i++) { play.noise(2200 + (i % 2) * 500, 0.5, 0.05); await s.wait(0.5); }
    play.feed(4);
  }));
  if (back) q.use(back.spot, 'Sit quietly for a while', 'थोड़ी देर शांति से बैठिए', () => q.scene([elder], async (s) => {
    if (rack) { await q.walk(s, 'me', ...rack.spot); player(q).pose('squat'); await s.wait(0.7); player(q).pose('stand'); }
    await q.walk(s, 'me', ...back.spot);
    await q.sit(s, ...back.at(0, 0.5), back.turn + PI, 0, 'floor');
    await s.wait(3.2);
    play.feed(8);
    if (elder) {
      const e = elder;
      e.h.pose('stand');
      const [x, z] = back.at(0.1, -0.35);
      await s.go(e.h, x + 0.5, z - 0.9, 1.3);
      await s.face(e.h, ...back.at(0, 0.5));
      const dates = q.prop(new Kit().cyl(0.09, 0.07, 0.03, '#c9ccd0', 0, 0, 0, 10).ball(0.025, '#5b2f1c', -0.03, 0.03, 0, [1, 0.8, 1.5]).ball(0.025, '#6d3a22', 0.03, 0.03, 0.02, [1, 0.8, 1.5]).ball(0.025, '#5b2f1c', 0, 0.03, -0.04, [1, 0.8, 1.5]));
      await q.pass(s, e.h, player(q), dates);
      player(q).act('eat', 1.3);
      play.say('Have some dates, son.', 'लीजिए, खजूर खाइए।');
      await s.wait(1.2);
      play.feed(10);
    }
    await q.rise(s, back.spot);
  }));
  q.free(1.1, 0.7, 1.95, ['back'], w / 2 - 1);
  q.stick('times', 'back', Math.max(1.6, w / 2 - 0.95), 1.95, 1.1, '#c9a24a');
  q.fill([() => W.shelf('books', 2, 1.1, 1.3, '#5b3a22'), W.filter, () => W.shelf('books', 3, 1, 1.2, '#5b3a22'), () => W.plant(2)], 4, ['left', 'right']);
  for (let i = 0; i < (d > 8 ? 3 : 1); i++) { q.window('left', undefined, 0.9, 1.4); q.window('right', undefined, 0.9, 1.4); }
  q.lights(12, 2, n % 2 ? 'tube' : 'bulb');
  q.dress(['silence', 'cal2', 'shoes', 'clean'], 4);
}

export function church(q: Space): void {
  q.f.look({ wall: '#f4efe2', dado: '#a9825a', floor: 'red', trim: '#4a2f1c', ceiling: '#e9dcc0' });
  const { w, d, h, play } = q;
  let father: Actor | null = null;
  const aw = Math.min(5, w - 0.8);
  const altar = q.place({ w: aw, d: 1.9, tall: h, solids: [[-aw / 2, 0, aw / 2, 1.8]], spot: [0, 2.3], draw: (t) => {
    t.paint((k) => {
      k.box(aw, 0.16, 1.8, '#8a6240', 0, 0.08, 0.9).box(aw - 0.8, 0.16, 1.4, '#a9825a', 0, 0.24, 0.7).box(1.9, 0.86, 0.62, '#efe6d2', 0, 0.75, 0.85).box(2.05, 0.06, 0.74, '#ffffff', 0, 1.2, 0.85).box(0.5, 0.7, 0.02, '#7a2f3a', 0, 0.84, 1.18);
      const top = Math.min(2.5, h - 0.3);
      k.box(0.12, 1.3, 0.08, '#5b3a22', 0, top - 0.45, 0.08).box(0.74, 0.12, 0.08, '#5b3a22', 0, top - 0.2, 0.08);
      for (const x of [-0.75, 0.75]) k.cyl(0.03, 0.05, 0.26, '#d9a92f', x, 1.36, 0.85, 8).cyl(0.022, 0.022, 0.2, '#fbf8ee', x, 1.58, 0.85, 8);
      for (let i = 0; i < 12; i++) k.ball(0.055, ['#ffffff', '#f2d0d6', '#f2c230'][i % 3], -0.3 + (i % 4) * 0.2, 1.3 + Math.floor(i / 4) * 0.07, 0.8, undefined, 6);
      k.box(0.5, 1.05, 0.36, '#7a5233', -aw / 2 + 0.7, 0.8, 1.35).box(0.58, 0.05, 0.46, '#5b3a22', 0, 0, 0, [0.3, 0, 0], [-aw / 2 + 0.7, 1.36, 1.35]);
    }).paint((k) => { for (const x of [-0.75, 0.75]) k.ball(0.016, '#ffc45a', x, 1.72, 0.85, [1, 2, 1], 5); }, true).print('book', -aw / 2 + 0.7, 1.41, 1.35, 0.34, 0, true);
    father = t.who({ x: -aw / 2 + 0.7, z: 0.9, turn: PI, y: 0.3, look: { woman: false, wear: 'kurta', top: '#f4f1ea', low: '#f4f1ea', over: 'none', head: 'bare', neck: 'none', face: 'glasses' }, acts: [['write', 4], ['talk', 3], [null, 3]] });
  } }, ['back'], 'mid');
  const lit: THREE.Mesh[] = [];
  const stand0 = q.place({ w: 1, d: 0.6, spot: [0, 1.05], draw: (t) => { t.paint((k) => { for (let r = 0; r < 3; r++) k.box(0.9, 0.04, 0.14, '#5a5e63', 0, 0.7 + r * 0.14, 0.42 - r * 0.15).box(0.03, 0.7 + r * 0.14, 0.03, '#5a5e63', -0.42, (0.7 + r * 0.14) / 2, 0.42 - r * 0.15).box(0.03, 0.7 + r * 0.14, 0.03, '#5a5e63', 0.42, (0.7 + r * 0.14) / 2, 0.42 - r * 0.15); for (let i = 0; i < 15; i++) if (i !== 2) k.cyl(0.017, 0.017, 0.11, '#fbf3dc', -0.36 + (i % 5) * 0.18, 0.775 + Math.floor(i / 5) * 0.14, 0.42 - Math.floor(i / 5) * 0.15, 6); }).paint((k) => { for (let i = 3; i < 15; i += 2) k.ball(0.011, '#ffc45a', -0.36 + (i % 5) * 0.18, 0.85 + Math.floor(i / 5) * 0.14, 0.42 - Math.floor(i / 5) * 0.15, [1, 2, 1], 5); }, true); const [x, z] = t.at(0, 0.42); const m = flame(q, x, 0.84, z); m.visible = false; lit.push(m); } }, ['right', 'left'], 'any');
  const pew = (len: number): Piece => ({ w: len, d: 0.9, spot: [0, -0.2], solids: [[-len / 2, 0.02, len / 2, 0.55]], draw: (t) => { t.paint((k) => { k.box(len, 0.05, 0.38, WOODS[1], 0, 0.45, 0.28).box(len, 0.48, 0.04, WOODS[1], 0, 0.72, 0.06).box(len, 0.06, 0.09, WOODS[2], 0, 0.98, 0.05); for (const x of [-len / 2 + 0.03, len / 2 - 0.03]) k.box(0.06, 0.96, 0.46, WOODS[2], x, 0.48, 0.25); }); if (q.cast.length < 5 && q.r() < 0.35) t.who({ x: (q.r() - 0.5) * (len - 0.8), z: 0.3, turn: PI, pose: 'sit', seat: 0.46, look: { over: 'shawl' }, acts: [['pray', 6], [null, 4]] }); } });
  const len = Math.min(3, w / 2 - 1.05);
  const pews = len > 0.9 ? [...q.rows(pew(len), [-w / 2 + 0.35, -d + 2.6, -w / 2 + 0.35 + len, -1.3], 0, 0.6, PI, 6), ...q.rows(pew(len), [w / 2 - 0.35 - len, -d + 2.6, w / 2 - 0.35, -1.3], 0, 0.6, PI, 6)] : [];
  if (stand0) q.use(stand0.spot, 'Light a candle', 'मोमबत्ती जलाइए', () => q.scene([father], async (s) => {
    await q.walk(s, 'me', ...stand0.spot);
    await s.face('me', stand0.x, stand0.z);
    player(q).hold(q.prop(new Kit().cyl(0.005, 0.005, 0.16, '#c9a96a', 0, 0.05, 0, 4).ball(0.012, '#ffc45a', 0, 0.14, 0, [1, 2, 1], 5)));
    player(q).act('give', 1.3);
    play.noise(3200, 0.25, 0.05);
    await s.wait(1);
    lit[0].visible = true;
    player(q).hold(null);
    player(q).act('pray', 2);
    for (const f of [392, 494, 587]) { play.tone([f, f / 2], 1.4, 0.03, 'sine'); await s.wait(0.55); }
    play.feed(5);
    play.say('A small light for everyone you miss', 'जिनकी याद आती है, उनके नाम एक दीया');
    await s.wait(0.6);
  }));
  const back = pews[pews.length - 1];
  if (back) q.use(back.spot, 'Sit for a while', 'थोड़ी देर बैठिए', () => q.scene([father], async (s) => { await q.walk(s, 'me', ...back.spot); await q.sit(s, ...back.at(0, 0.3), back.turn + PI, 0.46); (father as Actor | null)?.h.act('talk', 2.5); for (const f of [523, 440, 392, 330]) { play.tone([f, f * 1.5], 1.2, 0.025, 'sine'); await s.wait(0.7); } play.feed(6); await q.rise(s, back.spot); }));
  void altar;
  for (let i = 0; i < 3; i++) for (const side of ['left', 'right'] as const) { const at = q.free(0.75, 1.5, 1.75, [side], -d * (0.25 + i * 0.25)); if (!at) continue; const [x, z] = q.wall(at.side, at.at, 0.03); const turn = side === 'left' ? PI / 2 : -PI / 2; q.f.kit.box(0.78, 1.5, 0.04, '#4a2f1c', 0, 0, 0, [0, turn, 0], [q.wall(at.side, at.at, 0.015)[0], 1.75, z]); q.pane('glass1', x + (side === 'left' ? 0.012 : -0.012), 1.75, z, 0.66, turn, 1.38); }
  q.fill([() => W.bench(1.6, WOODS[2], true), () => W.plant(2), () => W.shelf('books', 1, 1.1, 1.4, WOODS[2]), () => ({ w: 1.1, d: 0.6, draw: (t: Frame) => { t.paint((k) => { k.box(1.04, 0.8, 0.5, '#5b3a22', 0, 0.4, 0.28).box(0.96, 0.03, 0.18, '#f4f1ea', 0, 0.8, 0.42).box(1.04, 0.3, 0.06, '#5b3a22', 0, 0.94, 0.06); }); } }), () => W.plant(4)], 5, ['left', 'right', 'front']);
  waiting(q, 0, { w: 1.4 });
  q.lights(11, 2, 'bulb');
  q.dress(['silence', 'cal1', 'notice1'], 3);
}
