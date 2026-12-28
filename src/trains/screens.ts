import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { CLIP } from '../models';
import type { Line } from './dispatch';
import { clock } from './timetable';

const screen = (w: number, h: number): { g: CanvasRenderingContext2D; map: THREE.CanvasTexture; face: THREE.MeshBasicMaterial } => {
  const [c, g] = canvas(w, h);
  const map = texture(c, false);
  return { g, map, face: new THREE.MeshBasicMaterial({ map, clippingPlanes: CLIP }) };
};
export const pfName = (face: number): string => String(face + 1);
const status = (l: Line, hi: boolean): string => (l.state === 'off' ? (hi ? 'रद्द' : 'CANCELLED') : l.late ? (hi ? `${l.late} मि. देर` : `${l.late} min late`) : hi ? 'समय पर' : 'on time');

/** Boards that show what the dispatcher really does. One texture each, shared by all copies in the station. */
export class Screens {
  readonly indicator = screen(512, 128);
  readonly time = screen(128, 64);
  readonly hall = screen(512, 512);
  private last = '';
  private hands = '';
  private flip = 0;

  update(now: number, into: Line[], out: Line[]): void {
    const t = clock(now);
    if (t !== this.hands) {
      this.hands = t;
      const { g, map } = this.time;
      g.fillStyle = '#120707';
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = '#ff3b26';
      g.font = '700 46px "Menlo","Consolas",monospace';
      g.textAlign = 'center';
      g.fillText(t, 64, 49, 120);
      map.needsUpdate = true;
    }
    this.flip++;
    const pick = [into[0], out[0], into[1], out[1]].filter(Boolean);
    const l = pick[Math.floor(this.flip / 4) % Math.max(1, pick.length)];
    const text = `${t.slice(0, 4)}|${into.concat(out).map((q) => `${q.service.no}${q.late}${q.face}${q.state}`).join()}|${l?.service.no}`;
    if (text === this.last) return;
    this.last = text;
    if (l) this.sign(l, into.includes(l));
    this.wall(into, out, t);
  }
  private sign(l: Line, into: boolean): void {
    const { g, map } = this.indicator;
    g.fillStyle = '#0c0a08';
    g.fillRect(0, 0, 512, 128);
    const put = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', max = 380): void => { g.textAlign = align; g.fillStyle = color; g.font = `700 ${size}px ${FONT}`; g.fillText(s, x, y, max); };
    put(l.service.no, 14, 46, 38, '#ffb02e');
    put(into ? l.service.from[0] : l.service.to[0], 146, 46, 38, '#ffb02e', 'left', 230);
    put(clock(l.due), 498, 46, 38, '#ffb02e', 'right');
    put(`${into ? 'आगमन ARR' : 'प्रस्थान DEP'}  ${into ? l.service.from[1] : l.service.to[1]}`, 14, 82, 24, '#59e07a', 'left', 320);
    put(`PF ${pfName(l.face)}`, 498, 84, 30, '#59e07a', 'right');
    put(status(l, true), 14, 116, 26, l.late ? '#ff5a3c' : '#59e07a');
    put(status(l, false), 498, 116, 22, l.late ? '#ff5a3c' : '#59e07a', 'right');
    map.needsUpdate = true;
  }
  private wall(into: Line[], out: Line[], t: string): void {
    const { g, map } = this.hall;
    g.fillStyle = '#0a0d12';
    g.fillRect(0, 0, 512, 512);
    const put = (s: string, x: number, y: number, size: number, color: string, max: number, align: CanvasTextAlign = 'left'): void => { g.textAlign = align; g.fillStyle = color; g.font = `700 ${size}px ${FONT}`; g.fillText(s, x, y, max); };
    const half = (rows: Line[], y0: number, hi: string, en: string, arr: boolean): void => {
      g.fillStyle = arr ? '#164a2b' : '#5a2410';
      g.fillRect(0, y0, 512, 30);
      put(hi, 10, y0 + 23, 22, '#ffffff', 200);
      put(en, 130, y0 + 22, 17, '#ffffff', 160);
      put('समय', 318, y0 + 21, 16, '#e9e2c8', 60);
      put('PF', 388, y0 + 21, 16, '#e9e2c8', 40);
      put('देर / late', 502, y0 + 21, 15, '#e9e2c8', 80, 'right');
      rows.slice(0, 5).forEach((l, i) => {
        const y = y0 + 30 + i * 43;
        g.fillStyle = i % 2 ? '#0f141b' : '#141b24';
        g.fillRect(0, y, 512, 43);
        put(l.service.no, 10, y + 28, 23, '#ffc64d', 80);
        put(arr ? l.service.from[0] : l.service.to[0], 96, y + 21, 21, '#ffffff', 210);
        put(l.service.en.replace('-', ' to '), 96, y + 38, 13, '#9fb0c0', 212);
        put(clock(l.due), 318, y + 29, 22, '#ffffff', 62);
        put(pfName(l.face), 396, y + 29, 23, '#59e07a', 24);
        put(l.state === 'off' ? 'रद्द' : l.late ? `${l.late} मि.` : 'समय पर', 502, y + 29, 19, l.late ? '#ff6a4a' : '#59e07a', 78, 'right');
      });
    };
    half(into, 6, 'आगमन', 'ARRIVALS', true);
    half(out, 256, 'प्रस्थान', 'DEPARTURES', false);
    put(`गोड्डा  ${t}`, 256, 503, 15, '#7f8d9c', 300, 'center');
    map.needsUpdate = true;
  }
}
