import { Addresses, type Address } from './address';
import type { Atlas } from './atlas';
import { fare } from './cab';
import type { Play } from './play';
import type { Place } from './world';

const $ = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
const FONT = '"Kohinoor Devanagari","Nirmala UI","Noto Sans Devanagari",sans-serif';
const PINS: Record<string, string> = {
  shop: '#3d84f7', food: '#ef7d22', hotel: '#d8518f', bank: '#4f6bd8', office: '#6b7480', court: '#6b7480', post: '#c9372c', police: '#30508f', clinic: '#e0484d', hospital: '#e0484d',
  school: '#8a6a3f', college: '#8a6a3f', library: '#8a6a3f', temple: '#e2731c', mosque: '#1f9d5b', church: '#7a62c4', park: '#3e9b4a', station: '#30508f', fuel: '#30508f', landmark: '#1d8f8a', chowk: '#1d8f8a',
};
/** What the map asks of the game. */
export interface Guide { route: () => number[]; aim: () => { x: number; z: number } | null; guide: (to: { x: number; z: number } | null) => void; go: (at: Address) => void; closed: () => void }

/** The map: the small one on the phone, and the large one with search and addresses. */
export class TownMap {
  readonly addresses: Addresses;
  open = false;
  private zoom = 1.3;
  private at = { x: 0, z: 0 };
  private held: { x: number; y: number; far: number } | null = null;
  private spot: Address | null = null;
  private found: { en: string; hi: string; x: number; z: number }[] = [];
  private pick = 0;
  private canvas = $('map') as HTMLCanvasElement;
  private input = $('find') as HTMLInputElement;
  private labels: Place[];
  constructor(private play: Play, private atlas: Atlas, private to: Guide) {
    this.addresses = new Addresses(play.world);
    this.labels = [...play.world.raw.places].sort((a, b) => b.rank - a.rank);
    const { canvas, input } = this;
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.closer(Math.exp(-e.deltaY * 0.0024), e.clientX, e.clientY); }, { passive: false });
    canvas.addEventListener('pointerdown', (e) => { this.held = { x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('held'); input.blur(); });
    canvas.addEventListener('pointermove', (e) => {
      const { held } = this;
      if (!held) return;
      const [dx, dy] = [e.clientX - held.x, e.clientY - held.y];
      Object.assign(held, { x: e.clientX, y: e.clientY, far: held.far + Math.hypot(dx, dy) });
      if (held.far > 4) this.move(this.at.x - dx / this.zoom, this.at.z - dy / this.zoom);
    });
    canvas.addEventListener('pointerup', (e) => {
      if (this.held && this.held.far <= 4) this.show(...this.ground(e.clientX, e.clientY));
      this.held = null;
      canvas.classList.remove('held');
    });
    input.addEventListener('input', () => this.search());
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); this.pick = (this.pick + (e.code === 'ArrowDown' ? 1 : this.found.length - 1)) % Math.max(1, this.found.length); this.list(); }
      if (e.code === 'Enter') this.choose(this.pick);
      if (e.code === 'Escape') { if (input.value) { input.value = ''; this.search(); } else input.blur(); }
    });
    $('zoom-in').addEventListener('click', () => this.closer(1.6));
    $('zoom-out').addEventListener('click', () => this.closer(1 / 1.6));
    $('here').addEventListener('click', () => this.move(play.me.x, play.me.z));
    $('close-map').addEventListener('click', () => this.toggle());
    $('atlas').addEventListener('click', (e) => e.stopPropagation());
  }

  toggle(): void {
    this.open = !this.open;
    $('atlas').hidden = !this.open;
    $('hud').hidden = this.open;
    this.input.value = '';
    this.search();
    this.hide();
    if (!this.open) { this.input.blur(); return this.to.closed(); }
    document.exitPointerLock?.();
    this.move(this.play.me.x, this.play.me.z);
  }

  private hide(): void {
    this.spot = null;
    $('spot').hidden = true;
  }
  private move(x: number, z: number): void {
    const e = this.play.world.raw.bounds;
    this.at = { x: Math.min(e.maxX, Math.max(e.minX, x)), z: Math.min(e.maxZ, Math.max(e.minZ, z)) };
  }
  private ground(px: number, py: number): [number, number] {
    return [this.at.x + (px - innerWidth / 2) / this.zoom, this.at.z + (py - innerHeight / 2) / this.zoom];
  }
  private closer(by: number, px = innerWidth / 2, py = innerHeight / 2): void {
    const [x, z] = this.ground(px, py);
    this.zoom = Math.min(7, Math.max(0.09, this.zoom * by));
    this.move(x - (px - innerWidth / 2) / this.zoom, z - (py - innerHeight / 2) / this.zoom);
  }

  private search(): void {
    this.found = this.addresses.find(this.input.value, this.play.me.x, this.play.me.z);
    this.pick = 0;
    this.list();
  }
  private list(): void {
    $('found').replaceChildren(...this.found.map((f, i) => {
      const [row, small] = [document.createElement('li'), document.createElement('small')];
      row.textContent = f.hi;
      row.className = i === this.pick ? 'on' : '';
      small.textContent = f.en;
      row.append(small);
      row.addEventListener('click', () => this.choose(i));
      return row;
    }));
  }
  private choose(i: number): void {
    const f = this.found[i];
    if (!f) return;
    this.zoom = Math.max(this.zoom, 3);
    this.move(f.x, f.z);
    this.show(f.x, f.z);
    this.input.value = '';
    this.input.blur();
    this.search();
  }

  /** The card of one address: what stands there, its code, and the ways to get there. */
  show(x: number, z: number): void {
    const a = this.addresses.of(x, z);
    this.spot = a;
    const { me } = this.play;
    const door = this.door(a);
    const far = Math.hypot(door.x - me.x, door.z - me.z);
    const make = (tag: string, text: string, name = ''): HTMLElement => { const e = document.createElement(tag); e.textContent = text; e.className = name; return e; };
    const title = make('h2', a.hi);
    title.append(make('small', a.en));
    const facts = document.createElement('dl');
    const fact = (name: string, text: string, sort = ''): void => { if (text) facts.append(make('dt', name), make('dd', text, sort)); };
    fact('पता', [a.near, a.area].filter(Boolean).join(', '));
    fact('डिजिपिन', a.pin, 'pin');
    fact('मंज़िलें', a.floors ? String(a.floors) : '');
    const inside = a.building && this.play.rooms.plan(a.building);
    const clock = (h: number): string => `${h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'} ${h % 12 || 12}`;
    const hours = a.building && this.play.rooms.hours(a.building);
    if (inside && a.building) fact('अंदर जाइए', !hours ? 'कभी भी' : this.play.rooms.isOpen(a.building) ? `अभी खुला है, ${clock(hours[1] % 24)} बजे तक` : `बंद है, ${clock(hours[0])} बजे खुलेगा`, this.play.rooms.isOpen(a.building) ? 'open' : 'shut');
    fact('दूरी', far < 1000 ? `${Math.round(far / 5) * 5} m` : `${(far / 1000).toFixed(1)} km`);
    const row = document.createElement('div');
    const act = (text: string, run: () => void): void => { const b = make('button', text) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', run); row.append(b); };
    if (far > 60) act(`टोटो से जाइए · ₹${fare(far * 1.25)}`, () => { this.toggle(); this.to.go({ ...a, ...door }); });
    act('रास्ता दिखाइए', () => { this.to.guide(door); this.toggle(); });
    if (this.to.aim()) act('रास्ता हटाइए', () => { this.to.guide(null); this.hide(); });
    $('spot').replaceChildren(title, facts, row);
    $('spot').hidden = false;
  }
  private door(a: Address): { x: number; z: number } {
    const room = a.building && this.play.rooms.plan(a.building);
    if (room) return { x: room.x + Math.sin(room.ry) * 1.9, z: room.z + Math.cos(room.ry) * 1.9 };
    if (a.place) return { x: a.place.dx, z: a.place.dz };
    const n = a.building && this.play.world.nearest(a.x, a.z, 80);
    return n ? { x: n.x, z: n.z } : { x: a.x, z: a.z };
  }

  draw(): void {
    if (this.open) this.paint(this.canvas, innerWidth, innerHeight, this.at.x, this.at.z, this.zoom, 0, true);
    else this.paint($('mini') as HTMLCanvasElement, 212, 204, this.play.me.x, this.play.me.z, 0.72, this.play.cam.yaw, false);
  }

  private paint(c: HTMLCanvasElement, W: number, H: number, x: number, z: number, scale: number, yaw: number, large: boolean): void {
    const ratio = Math.min(2, devicePixelRatio) * (large || innerWidth < 1700 ? 1 : 1.3);
    const [w, h] = [Math.round(W * ratio), Math.round(H * ratio)];
    if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const { me, world, vehicles } = this.play;
    const s = scale * ratio;
    const [mx, my] = [w / 2, large ? h / 2 : h * 0.58];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#7d7a68';
    g.fillRect(0, 0, w, h);
    const [sin, cos] = [Math.sin(-yaw) * s, Math.cos(-yaw) * s];
    g.setTransform(cos, sin, -sin, cos, mx - (cos * x - sin * z), my - (sin * x + cos * z));
    const reach = Math.hypot(W, H) / 2 / scale;
    this.atlas.lay(g, x, z, reach, large ? scale : Math.min(scale, 1));
    const path = (p: number[]): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
    g.lineJoin = g.lineCap = 'round';
    for (const r of world.raw.roads) {
      if (r.w < (scale < 0.25 ? 6 : 4) || !r.main) continue;
      const m = Math.floor(r.pts.length / 4) * 2;
      if (Math.hypot(r.pts[m] - x, r.pts[m + 1] - z) > reach + r.len / 2) continue;
      g.strokeStyle = r.w >= 7 ? 'rgba(255,214,110,.5)' : 'rgba(255,255,255,.3)';
      g.lineWidth = Math.max(r.w * 0.55, 1.6 / scale);
      path(r.pts);
      g.stroke();
    }
    const [route, aim] = [this.to.route(), this.to.aim()];
    if (route.length) for (const [color, wide] of [['#ffffff', 8], ['#3d84f7', 5]] as [string, number][]) { g.strokeStyle = color; g.lineWidth = wide / scale; path(route); g.stroke(); }
    if (large && this.spot?.building) { path(this.spot.building.pts); g.closePath(); g.lineWidth = 2.5 / scale; g.strokeStyle = '#ffffff'; g.fillStyle = 'rgba(61,132,247,.45)'; g.fill(); g.stroke(); }
    const at = (px: number, pz: number): [number, number] => [mx + cos * (px - x) - sin * (pz - z), my + sin * (px - x) + cos * (pz - z)];
    const dot = (px: number, py: number, r: number, color: string): void => { g.beginPath(); g.arc(px, py, r * ratio, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 1.5 * ratio; g.strokeStyle = '#ffffff'; g.stroke(); };
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const v of vehicles) if (!v.ai && !v.driver) dot(...at(v.x, v.z), 3.4, '#1f9d5b');
    if (large) this.names(g, w, h, ratio, at);
    for (const p of [aim, large && !this.spot?.building ? this.spot : null]) {
      if (!p) continue;
      const [px, py] = at(p.x, p.z);
      const k = ratio * (large ? 1 : 0.75);
      g.beginPath();
      g.arc(px, py - 22 * k, 10 * k, Math.PI * 0.86, Math.PI * 0.14);
      g.lineTo(px, py);
      g.closePath();
      g.fillStyle = '#e0383e';
      g.fill();
      g.lineWidth = 1.5 * k;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.beginPath(); g.arc(px, py - 22 * k, 3.6 * k, 0, 7); g.fillStyle = '#ffffff'; g.fill();
    }
    const [px, py] = at(me.x, me.z);
    g.translate(px, py);
    g.rotate(me.h - yaw);
    const k = ratio * (large ? 1.15 : 0.95);
    const beam = g.createRadialGradient(0, 0, 0, 0, 0, 34 * k);
    beam.addColorStop(0, 'rgba(61,132,247,.75)');
    beam.addColorStop(1, 'rgba(61,132,247,0)');
    g.fillStyle = beam;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 34 * k, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, 0, 7.5 * k, 0, 7); g.fillStyle = '#3d84f7'; g.fill();
    g.lineWidth = 2.6 * k;
    g.strokeStyle = '#ffffff';
    g.stroke();
  }

  private names(g: CanvasRenderingContext2D, w: number, h: number, ratio: number, at: (x: number, z: number) => [number, number]): void {
    const used: [number, number, number, number][] = [];
    const free = (x0: number, y0: number, x1: number, y1: number): boolean => !used.some(([a, b, c, d]) => x0 < c && x1 > a && y0 < d && y1 > b) && Boolean(used.push([x0, y0, x1, y1]));
    const text = (t: string, x: number, y: number, size: number, weight = 600): void => { g.font = `${weight} ${size * ratio}px ${FONT}`; g.lineWidth = 3.2 * ratio; g.strokeStyle = 'rgba(14,18,20,.82)'; g.fillStyle = '#ffffff'; g.strokeText(t, x, y); g.fillText(t, x, y); };
    g.textBaseline = 'middle';
    for (const p of this.labels) {
      const [px, py] = at(p.x, p.z);
      if (p.rank < (this.zoom > 1.9 ? 0 : this.zoom > 0.75 ? 1 : 2) || px < 0 || py < 0 || px > w || py > h) continue;
      const name = p.nameHi || p.name;
      const area = p.cat === 'locality';
      const size = area ? 14.5 : 13;
      g.font = `600 ${size * ratio}px ${FONT}`;
      const wide = g.measureText(name).width;
      const both = this.zoom > 2.6 && p.nameHi && !area;
      if (area) {
        if (!free(px - wide / 2, py - 10 * ratio, px + wide / 2, py + 10 * ratio)) continue;
        g.textAlign = 'center';
        text(name, px, py, size, 500);
        continue;
      }
      if (!free(px - 8 * ratio, py - 10 * ratio, px + 16 * ratio + wide, py + (both ? 24 : 10) * ratio)) continue;
      g.beginPath(); g.arc(px, py, 6 * ratio, 0, 7); g.fillStyle = PINS[p.cat] ?? '#6b7480'; g.fill(); g.lineWidth = 1.7 * ratio; g.strokeStyle = '#ffffff'; g.stroke();
      g.textAlign = 'left';
      text(name, px + 11 * ratio, py + ratio, size);
      if (both) text(p.name, px + 11 * ratio, py + 17 * ratio, 11.5, 500);
    }
    g.textAlign = 'center';
    for (const r of this.play.world.raw.roads) {
      const name = r.name || (r.w > 6 ? r.ref.split(';')[0] : '');
      if (!name || r.len * this.zoom < 60) continue;
      const m = Math.floor(r.pts.length / 4) * 2;
      const [px, py] = at(r.pts[m], r.pts[m + 1]);
      if (px < 0 || py < 0 || px > w || py > h) continue;
      g.font = `600 ${11 * ratio}px system-ui, sans-serif`;
      const half = g.measureText(name).width / 2 + 5 * ratio;
      if (!free(px - half - 60 * ratio, py - 30 * ratio, px + half + 60 * ratio, py + 30 * ratio)) continue;
      g.beginPath(); g.roundRect(px - half, py - 9 * ratio, half * 2, 18 * ratio, 4 * ratio); g.fillStyle = r.name ? 'rgba(14,18,20,.72)' : '#1c6b3f'; g.fill();
      g.fillStyle = '#ffffff';
      g.fillText(name, px, py + 0.5 * ratio);
    }
  }
}
