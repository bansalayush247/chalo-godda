import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { CLIP, Kit, type Look } from '../models';
import { arch, bench, chair, garland, mat, pinned, sofa, STEELS, table, wallPieces as W, WOODS } from './furniture';
import { clap, helper, person, player, service, SLIP, WAIT, waiting } from './common';
import { PI, walls, type Actor, type Frame, type Piece, type Space } from './space';

const LENGTH = 26;
/** One picture of the short film: dawn over the fields and a train going by. */
function film(g: CanvasRenderingContext2D, t: number): void {
  const [w, h] = [320, 180];
  if (t < 2.5 || t > LENGTH - 2.5) {
    g.fillStyle = '#17110c';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a24a';
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#f3dfae';
    g.textAlign = 'center';
    g.font = `700 34px ${FONT}`;
    g.fillText(t < 3 ? 'रेल आई' : 'समाप्त', w / 2, 86);
    g.font = `400 15px ${FONT}`;
    g.fillText(t < 3 ? 'The train comes' : 'The end', w / 2, 118);
    return;
  }
  const day = Math.min(1, (t - 2.5) / 9);
  const sky = g.createLinearGradient(0, 0, 0, 110);
  sky.addColorStop(0, `rgb(${60 + day * 60},${90 + day * 90},${140 + day * 80})`);
  sky.addColorStop(1, `rgb(${240 + day * 6},${150 + day * 70},${100 + day * 110})`);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, 112);
  g.fillStyle = '#ffe9a8';
  g.beginPath(); g.arc(230, 104 - day * 58, 15, 0, 7); g.fill();
  for (const [c, y, a, v] of [['#8a93a8', 92, 24, 2], ['#5f7a78', 101, 13, 5]] as [string, number, number, number][]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 116); for (let x = 0; x <= w; x += 8) g.lineTo(x, y - Math.abs(Math.sin((x + t * v) / 46 + a)) * a); g.lineTo(w, 116); g.fill(); }
  g.fillStyle = '#6fa23f';
  g.fillRect(0, 110, w, 70);
  for (let i = 0; i < 26; i++) { const x = ((i * 53 - t * 26) % 360 + 360) % 360 - 20; g.fillStyle = i % 3 ? '#8fbd4a' : '#e8c93a'; g.fillRect(x, 138 + (i % 5) * 9, 26, 3); }
  g.fillStyle = '#6b5a45';
  g.fillRect(0, 126, w, 5);
  const x = -330 + (t - 5) * 46;
  g.fillStyle = '#23262a';
  for (let i = 0; i < 6; i++) { const cx = x + i * 62; if (i === 5) { g.fillStyle = '#c2352e'; g.fillRect(cx, 100, 58, 24); g.fillStyle = '#f2c230'; g.fillRect(cx, 112, 58, 4); g.fillStyle = '#17181a'; g.fillRect(cx + 40, 103, 12, 7); } else { g.fillStyle = '#2f5f9f'; g.fillRect(cx, 102, 58, 22); g.fillStyle = '#e9e2c8'; for (let k = 0; k < 6; k++) g.fillRect(cx + 5 + k * 9, 107, 6, 6); } g.fillStyle = '#17181a'; for (const e of [10, 22, 38, 50]) { g.beginPath(); g.arc(cx + e, 126, 3.4, 0, 7); g.fill(); } }
  g.strokeStyle = '#33302c';
  g.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) { const [bx, by] = [((t * 22 + i * 37) % 380) - 30, 34 + i * 7 + Math.sin(t * 2 + i) * 4]; const f = Math.sin(t * 9 + i) * 4; g.beginPath(); g.moveTo(bx - 6, by - f); g.lineTo(bx, by); g.lineTo(bx + 6, by - f); g.stroke(); }
  const px = ((60 - t * 26) % 520 + 520) % 520 - 60;
  g.fillStyle = '#4a3a2a'; g.fillRect(px, 96, 6, 66); g.fillStyle = '#3f6b35'; for (const [a, b, r] of [[3, 86, 24], [-14, 98, 16], [20, 98, 17]]) { g.beginPath(); g.arc(px + a, b, r, 0, 7); g.fill(); }
}

/** A free seat beside the aisle in one of the middle rows. */
function byAisle(q: Space, seats: Frame[]): Frame | undefined {
  const free = seats.filter((t) => !q.cast.some((a) => Math.hypot(a.x - t.x, a.z - t.z) < 0.8));
  const t = free.sort((a, b) => Math.abs(a.x) + Math.abs(a.z + q.d * 0.45) * 0.4 - Math.abs(b.x) - Math.abs(b.z + q.d * 0.45) * 0.4)[0];
  if (t) t.spot = q.spot(...t.spot);
  return t;
}
export function cinema(q: Space): void {
  q.f.look({ wall: '#7a2f36', dado: '#4a1c22', floor: 'carpet', trim: '#2a1410', ceiling: '#3a2a2c', tint: '#a08a8a' });
  const { w, d, h, play } = q;
  const [c, g] = canvas(320, 180);
  film(g, 0);
  const map = texture(c, false);
  const glass = new THREE.MeshBasicMaterial({ map, clippingPlanes: CLIP });
  glass.userData.own = true;
  const sw = Math.min(w - 1.2, 6.4, (h - 0.9) * 1.78);
  const sheet0 = q.f.add(new THREE.Mesh(new THREE.PlaneGeometry(sw, sw * 0.5625), glass));
  const sy = Math.max(0.75 + sw * 0.28, h - 0.25 - sw * 0.28);
  sheet0.position.set(0, sy, -d + 0.2);
  let at = 0;
  let last = -1;
  q.f.tick((dt) => { at = (at + dt) % LENGTH; if (play.me.room !== q.f && last >= 0) return; const n = Math.floor(at * 12); if (n === last) return; last = n; film(g, at); map.needsUpdate = true; });
  q.place({ w: Math.min(w - 0.1, sw + 1.4), d: 0.9, tall: h, draw: (t) => { t.paint((k) => { k.box(sw + 0.3, 0.36, 0.86, '#3a2416', 0, 0.18, 0.44).box(sw + 0.16, sw * 0.5625 + 0.16, 0.05, '#17120f', 0, sy, 0.12).box(sw + 1.3, 0.34, 0.16, '#c2352e', 0, h - 0.18, 0.4); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl(0.085, 0.1, h - 0.2, i % 2 ? '#a3262c' : '#c2352e', s * (sw / 2 + 0.16 + i * 0.13), h / 2, 0.36, 8); }); } }, ['back'], 'mid');
  const got = service(q, { w: 1.6, c: '#5b3a22', top: '#e0b23c', style: 'grille', staff: 1, look: { woman: false, over: 'vest' }, signs: ['ticket'], sides: d > 5 ? ['left', 'right'] : ['right', 'left'], prefer: 'ends' });
  const fans: Actor[] = [];
  let made = 0;
  const seat: Piece = { w: 0.6, d: 0.78, loose: true, spot: [0, -0.1], solids: [[-0.27, 0.12, 0.27, 0.7]], draw: (t) => { t.paint((k) => { k.box(0.5, 0.12, 0.44, '#a3262c', 0, 0.42, 0.42).box(0.5, 0.62, 0.1, '#a3262c', 0, 0.76, 0.17).box(0.06, 0.5, 0.46, '#2a1a14', -0.28, 0.4, 0.4).box(0.06, 0.5, 0.46, '#2a1a14', 0.28, 0.4, 0.4).box(0.42, 0.36, 0.3, '#2a1a14', 0, 0.18, 0.4).box(0.12, 0.05, 0.005, '#e0b23c', 0, 0.98, 0.115); }); if (made++ % 7 === 2 && fans.length < 5) fans.push(t.who({ x: 0, z: 0.4, turn: PI, pose: 'sit', seat: 0.48, look: { over: 'jacket' }, acts: [[null, 6], ['eat', 3], ['talk', 1.2]] })); } };
  const blocks: [number, number][] = w > 7 ? [[-w / 2 + 0.6, -0.6], [0.6, w / 2 - 0.6]] : [[-w / 2 + 0.1, w / 2 - 1.25]];
  const seats = blocks.flatMap(([a, b]) => q.rows(seat, [a, -d + 2.4, b, -1.5], 0.02, 0.34, PI, 36));
  const mine = byAisle(q, seats);
  if (got && mine) q.use(got.t.spot, 'Buy a ticket and watch', 'टिकट लेकर फ़िल्म देखिए', async () => {
    if (!play.pay(80)) return;
    const who = got.staff[0];
    await q.scene([who], async (s) => {
      await q.walk(s, 'me', ...got.t.spot);
      await s.face('me', who.x, who.z);
      await q.pass(s, who.h, player(q), q.prop(SLIP('#f2c230')));
      await q.walk(s, 'me', ...mine.spot);
      player(q).hold(null);
      await q.sit(s, ...mine.at(0, 0.4), mine.turn + PI, 0.48);
      at = 0;
      for (let i = 0; i < 24; i++) { if (i > 4 && i < 20) play.noise(320 + (i % 2) * 90, 0.18, 0.05); await s.wait(1); }
      at = LENGTH - 2.2;
      clap(q, fans);
      await s.wait(2);
      play.feed(8);
      play.say('What a train!', 'क्या रेल थी!');
      await q.rise(s, mine.spot);
    });
  });
  if (got) q.use(q.spot(0, -1.6), 'The ticket window is on the side', 'टिकट खिड़की बगल में है', () => play.say('Tickets at the side window, ₹80', 'टिकट बगल की खिड़की पर, ₹80'), () => false);
  q.fill([W.bin, () => W.bench(1.4, '#5b3a22', true)], 2, ['left', 'right']);
  q.f.lamp(0, sy, -d + 1.6, 7);
  q.f.lamp(0, h - 0.5, -1.2, 6);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -1.6 - i * ((d - 2.6) / 3); q.f.kit.box(0.08, 0.16, 0.14, '#c9a24a', s * (w / 2 - 0.05), 1.85, z); q.f.glow.box(0.05, 0.1, 0.1, '#ffd9a0', s * (w / 2 - 0.1), 1.98, z); }
  q.hang('nosmoke', 0.7, 2, ['left', 'right']);
  q.hang('silence', 0.7, 2, ['right', 'left']);
}

const SPORT = (c: string): Partial<Look> => ({ woman: false, wear: 'shirt', over: 'none', top: c, low: '#23262a', head: 'bare', neck: 'none', face: 'clean' });
export function hall(q: Space, n: number): void {
  const name = q.f.plan.place?.name ?? 'Bidyapati Bhawan';
  if (/stadium/i.test(name)) return stadium(q);
  if (/dance|martial|yog/i.test(name)) return studio(q, n, /martial/i.test(name) ? 'fight' : /yog/i.test(name) ? 'yoga' : 'dance');
  if (/marriage|vivah/i.test(name)) return wedding(q);
  stageHall(q, n, /samiti|समिति/i.test(name));
}
function stadium(q: Space): void {
  q.f.look({ wall: '#d9e4e6', dado: '#2f6b8f', floor: 'wood', trim: '#23405a', ceiling: '#c9d0d2' });
  const { w, d, play } = q;
  const [cw, cl] = [Math.min(5.2, w - 2.8), Math.min(8.6, d - 2.6)];
  const mid = -d / 2 - 0.35;
  q.f.kit.box(cw + 0.9, 0.012, cl + 0.7, '#2f7a5a', 0, 0.006, mid);
  for (const [bw, bd, x, z] of [[cw, 0.05, 0, cl / 2], [cw, 0.05, 0, -cl / 2], [0.05, cl, cw / 2, 0], [0.05, cl, -cw / 2, 0], [cw, 0.05, 0, cl * 0.15], [cw, 0.05, 0, -cl * 0.15], [0.05, cl * 0.35, 0, cl * 0.325], [0.05, cl * 0.35, 0, -cl * 0.325], [0.04, cl, cw / 2 - 0.34, 0], [0.04, cl, -cw / 2 + 0.34, 0]]) q.f.kit.box(bw, 0.006, bd, '#f4f1ea', x, 0.016, mid + z);
  q.try({ w: cw + 0.3, d: 0.16, draw: (t) => { t.paint((k) => { for (const s of [-1, 1]) k.cyl(0.03, 0.04, 1.5, '#8a9299', s * (cw / 2 + 0.06), 0.75, 0.08, 8).box(0.3, 0.05, 0.3, '#5a5e63', s * (cw / 2 + 0.06), 0.03, 0.08); k.box(cw + 0.12, 0.06, 0.03, '#ffffff', 0, 1.5, 0.08); for (let i = 0; i < 6; i++) k.box(cw + 0.1, 0.01, 0.01, '#3a3d42', 0, 0.88 + i * 0.11, 0.08); for (let i = 0; i <= 26; i++) k.box(0.008, 0.66, 0.01, '#3a3d42', -cw / 2 + (cw * i) / 26, 1.15, 0.08); }); } }, 0, mid - 0.08);
  q.keep(-cw / 2 - 0.2, mid - cl / 2, cw / 2 + 0.2, mid + cl / 2);
  const racket = (): THREE.Mesh => { const m = new Kit().cyl(0.012, 0.012, 0.36, '#23262a', 0, 0.12, 0, 6).ring(0.12, 0.009, '#c2352e', 0, 0.42, 0).cyl(0.11, 0.11, 0.003, '#e9e6dc', 0, 0, 0, 12, [PI / 2, 0, 0], [0, 0.42, 0]).mesh(); q.f.onClose(() => { m.removeFromParent(); m.geometry.dispose(); }); return m; };
  const near = q.who({ x: 0.4, z: mid + cl * 0.33, turn: 0, look: SPORT('#c2352e'), acts: [] });
  const far = q.who({ x: -0.4, z: mid - cl * 0.33, turn: PI, look: SPORT('#2f5f9f'), acts: [] });
  near.h.hold(racket()); far.h.hold(racket());
  const cock = q.f.add(new Kit().ball(0.03, '#f4f1ea', 0, 0, 0).cyl(0.045, 0.02, 0.07, '#ffffff', 0, 0.05, 0, 8).mesh());
  const go = { t: 0, up: true, x0: 0.4, x1: -0.4, join: false, live: true };
  q.f.tick((dt) => {
    if (!go.live) return;
    go.t += dt / 1.05;
    const [a, b] = go.up ? [mid + cl * 0.33, mid - cl * 0.33] : [mid - cl * 0.33, mid + cl * 0.33];
    const t = Math.min(1, go.t);
    cock.position.set(go.x0 + (go.x1 - go.x0) * t, 1.75 + Math.sin(t * PI) * 1.05, a + (b - a) * t);
    cock.rotation.x = (go.up ? 1 : -1) * (t - 0.5) * 2.4;
    const to = go.up ? far : near;
    if (!(go.join && to === near)) { to.h.object.position.x += (go.x1 - to.h.object.position.x) * Math.min(1, dt * 3); }
    if (go.t > 0.82 && go.t < 0.86 + dt) { if (go.join && to === near) player(q).act('reach', 0.35); else to.h.act('reach', 0.35); }
    if (go.t >= 1) { if (play.me.room === q.f) play.noise(1500, 0.06, 0.16); Object.assign(go, { t: 0, up: !go.up, x0: go.x1, x1: (Math.random() - 0.5) * cw * 0.5 }); if (go.join && go.up === false) go.x1 = 0.2; }
  });
  const spot = q.spot(0.6, mid + cl / 2 + 0.3);
  q.use(spot, 'Play a rally', 'एक रैली खेलिए', () => q.scene([], async (s) => {
    if (play.energy < 12) { play.say('You are too tired. Eat something first.', 'थकान है। पहले कुछ खाइए।'); return; }
    near.off = true;
    await q.walk(s, 'me', ...spot);
    await s.go(near.h, cw / 2 + 0.6, mid + cl * 0.33, 1.6);
    await s.go('me', 0.2, mid + cl * 0.33, 2);
    await s.face('me', 0, mid - cl);
    const mine = q.prop(new Kit().cyl(0.012, 0.012, 0.36, '#23262a', 0, 0.12, 0, 6).ring(0.12, 0.009, '#2f7a5a', 0, 0.42, 0));
    player(q).hold(mine);
    Object.assign(go, { join: true, t: 0, up: true, x0: 0.2, x1: -0.3 });
    await s.wait(9.2);
    go.live = false;
    clap(q, fans);
    const won = Math.random() < 0.55;
    play.say(won ? 'Your point! 21-19' : 'Close one! 19-21', won ? 'आपका अंक! 21-19' : 'बस ज़रा सा! 19-21');
    await s.wait(1.2);
    play.feed(-6);
    player(q).hold(null);
    await s.go('me', ...spot, 2);
    await s.go(near.h, 0.4, mid + cl * 0.33, 1.8);
    Object.assign(go, { join: false, live: true, t: 0, up: true, x0: 0.4 });
    near.off = false;
  }));
  const fans: Actor[] = [];
  for (const side of ['left', 'right'] as const) for (let i = 0; i < 2; i++) { q.place({ w: 1.9, d: 0.5, draw: (r) => { r.put(bench(1.86, '#2f6b8f')); if (fans.length < 3) fans.push(r.who({ x: -0.4 + i * 0.5, z: 0.26, turn: PI, pose: 'sit', seat: 0.45, look: { over: 'jacket' }, acts: [['count', 2], [null, 4], ['talk', 2]] })); } }, [side], 'ends'); }
  q.place({ w: 1.1, d: 0.1, solids: [], tall: [1.2, 2.2], draw: (t) => { t.paint((k) => { k.box(1.06, 0.7, 0.06, '#17181a', 0, 1.75, 0.04); }).print('score', 0, 1.75, 0.08, 1, 0, false, true); } }, ['back'], 'mid');
  q.fill([W.filter, () => W.shelf('trophies', 1, 1.3, 1.8, WOODS[2]), W.bin], 3, ['back', 'left', 'right']);
  q.lights(15, 0);
  q.dress(['award', 'award', 'clean', 'cal1', 'award'], 5);
}
/** Mirrors, mats and music for dancers, fighters or yoga. */
function studio(q: Space, n: number, kind: 'dance' | 'fight' | 'yoga'): void {
  q.f.look({ dance: { wall: '#f6d3dd', dado: '#7a3f8f', floor: 'wood' as const, trim: '#5a2f6b' }, fight: { wall: '#e6e3da', dado: '#a3262c', floor: 'cement' as const, trim: '#23262a' }, yoga: { wall: '#eef0dc', dado: '#7f9a5a', floor: 'wood' as const, trim: '#4f5a2a' } }[kind]);
  const { w, d, play } = q;
  if (kind !== 'yoga') q.place({ w: Math.min(4.4, w - 0.5), d: 0.09, solids: [], tall: [0.3, 2.3], draw: (t) => { const mw = Math.min(4.4, w - 0.5); t.paint((k) => { k.box(mw, 1.9, 0.04, '#8a6240', 0, 1.3, 0.03); for (let i = 0; i < 4; i++) k.box(mw / 4 - 0.05, 1.8, 0.02, i % 2 ? '#c4d6de' : '#cfe0e6', -mw / 2 + (mw * (i + 0.5)) / 4, 1.3, 0.06); k.cyl(0.02, 0.02, mw, '#c9ccd0', 0, 0, 0, 6, [0, 0, PI / 2], [0, 0.95, 0.085]); }); } }, ['back', 'left'], 'mid');
  q.rows({ w: 1.05, d: 1.9, solids: [], spot: [0, 0.9], draw: (t) => { if (kind === 'dance') return; t.paint((k) => { k.box(kind === 'yoga' ? 0.62 : 1.03, 0.03, 1.8, kind === 'yoga' ? ['#7a4f8a', '#2f7a7a', '#c98a2a'][q.cast.length % 3] : (Math.round(t.x + t.z) % 2 ? '#2f5f8f' : '#a3262c'), 0, 0.015, 0.95); }); if (kind === 'yoga' && q.cast.length < 4 && q.r() < 0.6) t.who({ x: 0, z: 0.9, turn: PI, pose: 'floor', look: { over: 'none', head: 'bare' }, acts: [['pray', 7], [null, 3]] }); } }, [-w / 2 + 0.7, -d + 1.1, w / 2 - 0.7, -1.6], kind === 'fight' ? 0 : 0.35, kind === 'fight' ? 0 : 0.2, 0, 24);
  const lead = q.who({ x: 0.9, z: -d + 1.1, turn: PI, look: kind === 'dance' ? { woman: n % 2 === 0, wear: 'salwar', over: 'none' } : { ...SPORT(kind === 'fight' ? '#f4f1ea' : '#e8a03a'), low: kind === 'fight' ? '#f4f1ea' : '#f4ecd6' }, acts: kind === 'dance' ? [['wave', 2], ['reach', 1.5], ['talk', 1.5]] : kind === 'fight' ? [['hammer', 1.5], ['give', 1], ['talk', 2]] : [['pray', 5], ['reach', 3]] });
  const group: Actor[] = [];
  if (kind !== 'yoga') for (const [x, z] of [[-1.4, -d * 0.55], [1.5, -d * 0.6], [-0.2, -d * 0.7]]) { if (Math.abs(x) > w / 2 - 0.5) continue; group.push(q.who({ x, z, turn: 0, look: kind === 'fight' ? { ...SPORT('#f4f1ea'), low: '#f4f1ea', scale: 0.85 } : { woman: true, wear: 'salwar', over: 'none', scale: 0.85 }, acts: kind === 'dance' ? [['wave', 2], ['reach', 1.5], [null, 1]] : [['hammer', 1.5], ['give', 1], [null, 1.5]] })); }
  const spot = q.spot(0.4, -d * 0.45);
  q.use(spot, kind === 'dance' ? 'Learn a step' : kind === 'fight' ? 'Train with the class' : 'Sit and breathe', kind === 'dance' ? 'एक स्टेप सीखिए' : kind === 'fight' ? 'साथ में अभ्यास' : 'बैठकर साँस लीजिए', () => q.scene([lead, ...group], async (s) => {
    await q.walk(s, 'me', ...spot);
    await s.face('me', lead.x, lead.z);
    if (kind === 'yoga') { await q.sit(s, ...spot, 0, 0, 'floor'); player(q).act('pray', 6); for (let i = 0; i < 4; i++) { play.tone([i % 2 ? 220 : 196], 1.6, 0.03, 'sine'); await s.wait(1.4); } play.feed(20); await q.rise(s, spot); play.say('You feel fresh', 'मन शांत हो गया'); return; }
    for (let i = 0; i < 8; i++) { const a = kind === 'dance' ? (['wave', 'reach'] as const)[i % 2] : (['hammer', 'give'] as const)[i % 2]; [lead, ...group].forEach((p) => p.h.act(a, 0.6)); player(q).act(a, 0.6); play.tone(kind === 'dance' ? [[392, 494, 587, 494][i % 4]] : [120], 0.3, 0.05, 'triangle'); play.noise(kind === 'dance' ? 240 : 500, 0.08, 0.12); if (kind === 'dance') { const { me } = play; const h0 = me.h; await s.tween(0.55, (t) => { me.h = h0 + (i % 4 === 3 ? t * PI * 2 : Math.sin(t * PI) * 0.5); }); me.h = h0; } else await s.wait(0.5); }
    play.feed(-4);
    clap(q, group);
    play.say('Well done!', 'बहुत बढ़िया!');
    await s.wait(1);
  }));
  if (kind === 'fight') q.place({ w: 0.7, d: 0.7, draw: (t) => { t.paint((k) => { k.cyl(0.006, 0.006, q.h - 1.75, '#5a5e63', 0, (q.h + 1.75) / 2, 0.35, 4).cyl(0.17, 0.17, 1.05, '#23262a', 0, 1.22, 0.35, 14).cyl(0.172, 0.172, 0.08, '#c2352e', 0, 1.5, 0.35, 14); }); } }, ['left', 'right']);
  q.place({ w: 0.6, d: 0.45, draw: (t) => { t.paint((k) => { k.box(0.5, 0.95, 0.36, '#17181a', 0, 0.48, 0.22).cyl(0.17, 0.17, 0.02, '#4a4d52', 0, 0, 0, 14, [PI / 2, 0, 0], [0, 0.35, 0.41]).cyl(0.1, 0.1, 0.02, '#4a4d52', 0, 0, 0, 12, [PI / 2, 0, 0], [0, 0.72, 0.41]); }); } }, ['left', 'right', 'back'], 'ends');
  waiting(q, 1, { w: 1.8 });
  q.fill([() => W.shelf('trophies', n, 1.3, 1.8, WOODS[1]), W.filter, () => W.plant(n), () => W.bench(1.6, WOODS[1])], 4);
  q.window('left'); q.window('right');
  q.lights(12, 1);
  q.dress(['award', 'award', 'cal2', 'paint1', 'notice4', 'clean'], 6);
}
function wedding(q: Space): void {
  q.f.look({ wall: '#fbe6cf', dado: '#c2556a', floor: 'carpet', trim: '#7a2f3a', ceiling: '#fff6e6' });
  const { w, d, h, play } = q;
  const sw = Math.min(5, w - 1);
  q.place({ w: sw, d: 1.9, tall: h, spot: [0, 2.4], draw: (t) => { t.paint((k) => { k.box(sw, 0.34, 1.86, '#a3262c', 0, 0.17, 0.94).box(sw, 0.05, 0.04, '#e0b23c', 0, 0.33, 1.87).add(arch(1.9, 1.2, 0.16, 0.2, '#f4f1ea'), '#f4f1ea', 0, 0.34, 0.3); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) k.ball(0.055, ['#c2352e', '#ffffff', '#f2b52a', '#e88a1f'][i % 4], s * (1.03 + ((i * 7) % 5) * 0.03), 0.4 + i * 0.045, 0.52, undefined, 5); for (const x of [-0.45, 0.45]) { k.box(0.66, 0.16, 0.6, '#b3261e', x, 0.72, 0.9).box(0.66, 0.9, 0.1, '#d9a92f', x, 1.2, 0.62).box(0.54, 0.76, 0.06, '#b3261e', x, 1.2, 0.69); for (const e of [-0.3, 0.3]) k.box(0.08, 0.3, 0.56, '#d9a92f', x + e, 0.9, 0.9).cyl(0.03, 0.02, 0.32, '#d9a92f', x + e, 0.5, 1.12, 6); } }); for (const s of [-1, 1]) t.print('curtain2', s * (sw / 2 - 0.5), 1.45, 0.12, 0.9, 0, false, false, 2.2); t.put(garland(Number((sw - 0.3).toFixed(1)), 0.3), 0, 0.2, 0, h - 0.3); } }, ['back'], 'mid');
  let made = 0;
  q.rows({ w: 1.5, d: 1.9, solids: [[-0.62, 0.3, 0.62, 1.6]], draw: (t) => { t.paint((k) => { k.cyl(0.55, 0.62, 0.74, '#fbf3ea', 0, 0.37, 0.95, 18).cyl(0.57, 0.57, 0.02, '#e9b6c0', 0, 0.75, 0.95, 18).lathe([[0.03, 0], [0.05, 0.05], [0.02, 0.14], [0.05, 0.18]], '#c9ccd0', 0, 0.76, 0.95, 8); for (let i = 0; i < 7; i++) k.ball(0.04, ['#c2352e', '#f2b52a', '#ffffff'][i % 3], Math.cos(i) * 0.06, 0.98, 0.95 + Math.sin(i) * 0.06, undefined, 5); }); for (const [x, z, r] of [[0, 0.2, 0], [0, 1.7, PI]] as [number, number, number][]) t.put(chair('plastic', '#f4f1ea'), x, z, r); if (made++ < 2) t.who({ x: 0, z: 0.22, turn: PI, pose: 'sit', seat: 0.45, look: { woman: made % 2 === 0, over: 'shawl' }, acts: [['eat', 4], ['talk', 3]] }); } }, [-w / 2 + 1, -d + 2.7, w / 2 - 1, -1.5], 0.6, 0.3, 0, 6);
  const food = q.place({ w: 2.2, d: 0.7, spot: [0, 1.15], draw: (t) => { t.put(table(2.1, 0.62, WOODS[1])).paint((k) => { k.box(2.14, 0.6, 0.02, '#f4f1ea', 0, 0.46, 0.64); for (let i = 0; i < 4; i++) k.box(0.42, 0.14, 0.34, '#c9ccd0', -0.78 + i * 0.52, 0.85, 0.32).box(0.38, 0.02, 0.3, ['#d9902f', '#7a9a3a', '#f4ecd6', '#a8421f'][i], -0.78 + i * 0.52, 0.925, 0.32); }); } }, ['left', 'right'], 'any');
  if (food) q.use(food.spot, 'Taste the wedding food', 'दावत चखिए', () => q.scene([], async (s) => { await q.walk(s, 'me', ...food.spot); await s.face('me', food.x, food.z); player(q).act('give', 0.8); await s.wait(0.7); player(q).hold(q.prop(new Kit().cyl(0.13, 0.1, 0.02, '#d8dbde', 0, 0, 0, 12).ball(0.05, '#d9902f', 0.03, 0.02, 0, [1, 0.5, 1]).ball(0.05, '#f4ecd6', -0.04, 0.02, 0, [1, 0.5, 1])), 'left'); player(q).act('eat', 2.4); await s.wait(2.4); play.feed(30); play.say('Puri, sabzi and kheer', 'पूड़ी, सब्ज़ी और खीर'); }));
  helper(q, { woman: false, over: 'vest', head: 'bare' }, 'carry');
  q.fill([() => ({ w: 1.94, d: 0.8, draw: (t: Frame) => { t.put(sofa(1.9, '#a3262c')); } }), () => W.plant(1), () => W.plant(2), W.filter, () => W.seats(4, '#e0b23c')], 5);
  q.f.kit.stamp(garland(Number(Math.min(d - 0.6, 6).toFixed(1)), 0.3).k, -w / 2 + 0.1, h - 0.2, -d / 2, PI / 2).stamp(garland(Number(Math.min(d - 0.6, 6).toFixed(1)), 0.3).k, w / 2 - 0.1, h - 0.2, -d / 2, PI / 2);
  q.lights(13, 0, 'bulb');
  q.dress(['paint1', 'cal2', 'nosmoke', 'paint2'], 4);
}
/** A stage with curtains, a microphone and rows of chairs. */
function stageHall(q: Space, n: number, plain: boolean): void {
  walls(q, plain ? 11 : [4, 9, 0][n % 3], plain ? 'cement' : 'mosaic');
  const { w, d, h, play } = q;
  const sw = Math.min(6.2, w - 0.8);
  let singer: Actor | null = null;
  const stage = q.place({ w: sw, d: 2.1, tall: h, spot: [0.5, 2.6], draw: (t) => {
    t.paint((k) => { k.box(sw, 0.42, 2.06, WOODS[1], 0, 0.21, 1.04).box(sw + 0.04, 0.05, 2.1, WOODS[2], 0, 0.42, 1.04).box(sw, 0.3, 0.1, '#a3262c', 0, h - 0.2, 1.7); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl(0.08, 0.1, h - 0.5, i % 2 ? '#a3262c' : '#c2352e', s * (sw / 2 - 0.12 - i * 0.14), 0.42 + (h - 0.5) / 2, 1.7, 8); k.cyl(0.012, 0.012, 1.2, '#23262a', 0.5, 1.02, 1.5, 6).cyl(0.12, 0.14, 0.03, '#23262a', 0.5, 0.45, 1.5, 12).ball(0.035, '#5a5e63', 0.5, 1.65, 1.5); for (let i = 0; i < 2; i++) k.box(0.36, 0.7, 0.32, '#17181a', (i ? 1 : -1) * (sw / 2 - 0.9), 0.79, 0.5); });
    t.print('paint1', 0, 1.65, 0.03, Math.min(2.6, sw - 1.6)).print('dari1', -0.7, 0.452, 1.15, 1.7, 0, true, false, 1.1);
    t.paint((k) => { k.box(0.5, 0.2, 0.26, '#7a3b2c', -0.9, 0.56, 1.4).box(0.46, 0.02, 0.1, '#f4f1ea', -0.9, 0.67, 1.46).lathe([[0.1, 0], [0.13, 0.08], [0.1, 0.2]], '#5b3a22', -0.3, 0.45, 1.4, 12).cyl(0.095, 0.095, 0.01, '#efe3c4', -0.3, 0.65, 1.4, 12); });
    singer = t.who({ x: -0.9, z: 0.95, turn: PI, y: 0.45, pose: 'floor', look: { woman: n % 2 === 0, over: 'shawl', head: 'bare' }, acts: [['count', 6], ['talk', 4]] });
    if (!plain) t.who({ x: -0.3, z: 0.95, turn: PI, y: 0.45, pose: 'floor', look: { woman: false, wear: 'kurta', over: 'vest' }, acts: [['count', 5], [null, 2]] });
  } }, ['back'], 'mid');
  const fans: Actor[] = [];
  const c = ['#b3362a', '#2f5f8f', '#3f7d55'][n % 3];
  let made = 0;
  const blocks: [number, number][] = w > 6.5 ? [[-w / 2 + 0.4, -0.6], [0.6, w / 2 - 0.4]] : [[-w / 2 + 0.1, w / 2 - 1.25]];
  const seats = blocks.flatMap(([x0, x1]) => q.rows({ w: 0.62, d: 0.68, loose: true, spot: [0, -0.18], solids: [[-0.25, 0.05, 0.25, 0.55]], draw: (t) => { t.put(plain ? chair('plastic', '#e8e2d2') : chair(n % 2 ? 'wood' : 'plastic', n % 2 ? WOODS[0] : c), 0, 0.3); if (made++ % 5 === 1 && fans.length < 4) fans.push(t.who({ x: 0, z: 0.32, turn: PI, pose: 'sit', seat: 0.45, acts: WAIT })); } }, [x0, -d + 3.1, x1, -1.6], 0.08, 0.62, PI, plain ? 12 : 32));
  if (stage) q.use(stage.spot, 'Speak at the microphone', 'माइक पर बोलिए', () => q.scene([singer], async (s) => {
    await q.walk(s, 'me', ...stage.spot);
    const [x, z] = stage.at(0.5, 1.15);
    const { me } = play;
    const y0 = me.y;
    await s.go('me', x, z, 1.4);
    me.y = y0 + 0.45;
    await s.face('me', x, 0);
    player(q).act('talk', 4);
    play.say('Namaste, Godda! It is good to be here.', 'नमस्ते गोड्डा! यहाँ आकर अच्छा लगा।');
    play.speak('नमस्ते गोड्डा! यहाँ आकर अच्छा लगा।');
    await s.wait(2.6);
    clap(q, fans);
    await s.wait(1.6);
    await s.go('me', ...stage.spot, 1.6);
    me.y = y0;
  }));
  const mine = byAisle(q, seats);
  if (mine) q.use(mine.spot, 'Sit and hear a song', 'बैठकर गीत सुनिए', () => q.scene([singer], async (s) => {
    await q.walk(s, 'me', ...mine.spot);
    await q.sit(s, ...mine.at(0, 0.3), mine.turn + PI, 0.45);
    singer?.h.act('count', 9);
    for (const f of [262, 294, 330, 392, 330, 294, 330, 262, 294, 247, 262, 262]) { play.tone([f, f * 1.5], 0.7, 0.03, 'triangle'); play.noise(180, 0.07, 0.12); await s.wait(0.52); }
    clap(q, fans);
    await s.wait(1.2);
    play.feed(7);
    await q.rise(s, mine.spot);
  }));
  q.place(pinned(['notice1', 'notice4', 'award']), ['left', 'right']);
  q.fill([() => W.plant(1), W.filter, () => W.shelf('trophies', n, 1.3, 1.8, WOODS[2]), () => W.cupboard(STEELS[1]), () => ({ w: 0.62, d: 0.62, draw: (t: Frame) => { for (let i = 0; i < 6; i++) t.put(chair('plastic', c), 0, 0.32, 0, i * 0.09); } }), () => W.trunk('#2f4a6b')], 5);
  q.f.kit.stamp(garland(Number((sw - 0.3).toFixed(1)), 0.25).k, 0, h - 0.36, -d + 1.78);
  if (!plain) q.place(mat('dari2', 1.8, 1.2), ['front'], 'mid');
  person(q, -w / 2 + 0.8, -1.9, 0.6);
  q.window('left'); q.window('right');
  q.lights(12, 2);
  q.dress(['map', 'award', 'paint2', 'silence', 'cal1', 'paint3', 'stage'], 6);
}
