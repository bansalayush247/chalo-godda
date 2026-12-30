import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';

/** Lettering on a wall: middle at y and z, h high. On an end wall z is the distance from the middle of the vehicle. */
export interface Word { text: string; side: 'both' | 'north' | 'south'; y: number; z: number; x?: number; h: number }

const [WIDE, ROW, HIGH] = [1024, 64, 1024];
const DARK = '#1c1f26';
const LINES: Record<string, [string, string, number?]> = {
  free: ['अनारक्षित  UNRESERVED', '#efe04a'],
  sleeper: ['शयनयान श्रेणी  SLEEPER CLASS', '#f1eee2'],
  ac: ['वातानुकूलित 3 टियर  AC 3 TIER', '#f1eee2'],
  power: ['जनरेटर यान  GENERATOR CAR', '#f1eee2'],
  luggage: ['सामान  LUGGAGE', '#f1eee2'],
  er: ['पू रे  ER', '#f1eee2'],
  demu: ['डेमू  DEMU   पू रे  ER', '#23418c'],
  memu: ['मेमू  MEMU   पू रे  ER', '#7d1f4f'],
  humsafar: ['हमसफ़र  HUMSAFAR', '#f1eee2'],
  wap: ['WAP-7', DARK],
  wapHi: ['डब्ल्यू ए पी 7', DARK],
  ir: ['भारतीय रेल  INDIAN RAILWAYS', DARK],
};
const NAMES = Object.keys(LINES);
const spans = new Map<string, number>();

/** All words of all vehicles on one sheet, with flaked paint. */
let look: THREE.MeshStandardMaterial | null = null;
export function ink(): THREE.MeshStandardMaterial {
  if (look) return look;
  const [c, g] = canvas(WIDE, HIGH);
  g.textBaseline = 'middle';
  NAMES.forEach((name, i) => {
    const [text, color] = LINES[name];
    g.font = `700 44px ${FONT}`;
    g.fillStyle = color;
    g.fillText(text, 4, i * ROW + ROW / 2, WIDE - 8);
    spans.set(name, Math.min(WIDE, g.measureText(text).width + 8));
  });
  const y = NAMES.length * ROW;
  for (const [i, color] of ['#f08a24', '#f4f2ea', '#2f8a3c'].entries()) { g.fillStyle = color; g.fillRect(0, y + i * 21, 96, 21); }
  g.strokeStyle = '#23327a';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(48, y + 31.5, 8, 0, 7);
  g.stroke();
  g.fillStyle = '#e3d13a';
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(130 + i * 40, y + 128); g.lineTo(150 + i * 40, y + 128); g.lineTo(178 + i * 40, y); g.lineTo(158 + i * 40, y); g.fill(); }
  g.globalCompositeOperation = 'destination-out';
  let seed = 7;
  const r = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.fillRect(r() * WIDE, r() * HIGH, 1 + r() * 3, 1 + r() * 2); }
  return (look = new THREE.MeshStandardMaterial({ map: texture(c, false), roughness: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
/** Left, top, width and height on the sheet, in pixels. */
function spot(name: string): [number, number, number, number] {
  ink();
  const y = NAMES.length * ROW;
  if (name === 'flag') return [0, y, 96, 63];
  if (name === 'slants') return [128, y, 132, 128];
  return [0, NAMES.indexOf(name) * ROW, spans.get(name) ?? 0, ROW];
}

/** The lettering of one vehicle as one piece. */
export class Words {
  constructor(private list: Word[], private W: number) {}
  geometry(): THREE.BufferGeometry {
    const [pos, nor, uv, idx]: number[][] = [[], [], [], []];
    const quad = (w: Word, face: number): void => {
      const [u, v, a, b] = spot(w.text);
      const wide = (w.h * a) / b;
      const [nx, nz] = [Math.round(Math.sin(face)), Math.round(Math.cos(face))];
      const at = pos.length / 3;
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const along = (e * wide) / 2;
        if (nx) pos.push(nx * (this.W + 0.004), w.y + (f * w.h) / 2, w.z - nx * along);
        else pos.push(nz * (w.x ?? 0) + nz * along, w.y + (f * w.h) / 2, nz * w.z);
        nor.push(nx, 0, nz);
        uv.push((u + (e > 0 ? a : 0)) / WIDE, 1 - (v + (f > 0 ? 0 : b)) / HIGH);
      }
      idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    };
    for (const w of this.list) for (const face of w.side === 'both' ? [Math.PI / 2, -Math.PI / 2] : [w.side === 'north' ? Math.PI : 0]) quad(w, face);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)).setIndex(idx);
    return g;
  }
}
