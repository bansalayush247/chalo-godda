import type * as THREE from 'three';
import type { VehicleKind } from '../models';
import { STEEL, Stock } from './stock';

const HALF = Math.PI / 2;
const wheel = (s: Stock, x: number, z: number, r: number, w: number, hub = '#9a9da0'): void => { s.rod(r, w, '#1b1b1c', x, r, z, 14, 1, 0, HALF).rod(r * 0.58, w + 0.02, hub, x, r, z, 10, 1, 0, HALF); };

/** Two-wheelers on the measures of the game's motorcycle: the rider's hips are at 0.86, z 0.12; forward is -z. */
export function drawBike(s: Stock, style: string, c: string): void {
  const dark = '#17171a';
  const steer = (y: number, z: number, W: number): void => { s.box(W, 0.035, 0.035, dark, 0, y, z).box(0.1, 0.045, 0.045, '#2c2c2e', -W / 2, y, z).box(0.1, 0.045, 0.045, '#2c2c2e', W / 2, y, z); for (const e of [-1, 1]) s.rod(0.006, 0.16, dark, e * W * 0.36, y + 0.09, z, 4, 1, 0, e * -0.3).rod(0.055, 0.014, '#5f6a70', e * (W * 0.36 + 0.05), y + 0.19, z, 10, 1, HALF); };
  if (style === 'scooter' || style === 'escooter') {
    const [r, sharp] = [0.21, style === 'escooter'];
    wheel(s, 0, -0.62, r, 0.09);
    wheel(s, 0, 0.56, r, 0.1);
    s.box(0.3, 0.07, 0.5, dark, 0, 0.32, -0.12).box(0.34, 0.6, 0.07, c, 0, 0.6, -0.42, 0, 0.24).box(0.3, 0.34, 0.68, c, 0, 0.56, 0.42).box(sharp ? 0.3 : 0.32, 0.2, 0.5, c, 0, 0.66, 0.5, 0, sharp ? 0.16 : 0).box(0.27, 0.09, 0.72, dark, 0, 0.8, 0.33);
    s.box(0.26, 0.2, 0.16, c, 0, 0.98, -0.5, 0, 0.2).box(0.18, sharp ? 0.05 : 0.11, 0.03, '#fff3c4', 0, 0.98, -0.6, 0, 0.2).box(0.12, 0.08, 0.04, '#c22222', 0, 0.68, 0.79).box(0.22, 0.05, 0.34, c, 0, 0.45, -0.62).box(0.06, 0.4, 0.06, '#8d9296', 0, 0.42, -0.6, 0, 0.2);
    if (!sharp) s.rod(0.045, 0.4, '#6d7073', 0.17, 0.26, 0.56, 8, 1, HALF);
    steer(1.08, -0.46, 0.62);
    return;
  }
  const [cruise, sport] = [style === 'cruiser', style === 'sport'];
  const r = cruise ? 0.31 : 0.3;
  wheel(s, 0, cruise ? -0.76 : -0.68, r, sport ? 0.11 : 0.09, cruise ? STEEL : '#9a9da0');
  wheel(s, 0, 0.64, r, sport ? 0.14 : 0.1, cruise ? STEEL : '#9a9da0');
  s.box(0.2, 0.28, 0.4, '#6d7073', 0, 0.46, -0.04).box(0.23, 0.05, 0.3, '#8d9296', 0, 0.5, -0.04).box(0.23, 0.05, 0.3, '#8d9296', 0, 0.42, -0.04).box(0.05, 0.05, 1, '#2c2c2e', 0, 0.62, 0.12, 0, -0.1);
  if (cruise) { s.ball(0.17, c, 0, 0.82, -0.2, 0.8, 0.9, 1.7).box(0.26, 0.1, 0.42, '#4a2c1c', 0, 0.8, 0.24).box(0.24, 0.09, 0.3, '#4a2c1c', 0, 0.9, 0.62).box(0.13, 0.04, 0.5, c, 0, 0.66, 0.68, 0, -0.2).box(0.12, 0.04, 0.46, c, 0, 0.66, -0.76, 0, 0.1).rod(0.09, 0.1, STEEL, 0, 0.92, -0.72, 12, 1, HALF).rod(0.078, 0.105, '#fff3c4', 0, 0.92, -0.722, 12, 1, HALF).box(0.6, 0.03, 0.03, STEEL, 0, 0.45, -0.38).box(0.03, 0.34, 0.03, STEEL, -0.29, 0.58, -0.36).box(0.03, 0.34, 0.03, STEEL, 0.29, 0.58, -0.36); steer(1.12, -0.42, 0.78); }
  else if (sport) { s.box(0.26, 0.24, 0.46, c, 0, 0.84, -0.18, 0, 0.16).box(0.3, 0.34, 0.36, c, 0, 0.66, -0.44, 0, 0.3).box(0.22, 0.22, 0.2, c, 0, 0.98, -0.62, 0, 0.5).box(0.18, 0.16, 0.015, '#20262c', 0, 1.12, -0.58, 0, 0.7).box(0.2, 0.05, 0.03, '#fff3c4', 0, 0.94, -0.74).box(0.22, 0.08, 0.36, dark, 0, 0.84, 0.22).box(0.18, 0.1, 0.42, c, 0, 0.94, 0.56, 0, -0.3).box(0.16, 0.05, 0.3, dark, 0, 1.0, 0.54, 0, -0.3); steer(1.0, -0.46, 0.6); }
  else { s.box(0.22, 0.2, 0.48, c, 0, 0.84, -0.18).box(0.18, 0.08, 0.34, c, 0, 0.96, -0.18).box(0.24, 0.1, 0.74, dark, 0, 0.84, 0.36).box(0.2, 0.18, 0.42, c, 0, 0.72, 0.42).box(0.2, 0.2, 0.1, c, 0, 0.95, -0.62).box(0.14, 0.12, 0.03, '#fff3c4', 0, 0.95, -0.68).box(0.11, 0.035, 0.42, dark, 0, 0.64, -0.68).box(0.24, 0.025, 0.24, STEEL, 0, 0.88, 0.82); steer(1.06, -0.5, 0.68); }
  for (const e of [-1, 1]) s.rod(0.02, 0.62, STEEL, e * 0.075, 0.64, cruise ? -0.66 : -0.6, 6, 1, cruise ? 0.3 : 0.2);
  s.rod(0.045, 0.62, '#8d9296', 0.16, 0.33, 0.46, 8, 1, HALF + (sport ? -0.25 : 0)).box(0.11, 0.07, 0.04, '#c22222', 0, sport ? 0.98 : 0.8, 0.8).box(0.14, 0.09, 0.015, '#f0f0ec', 0, 0.64, 0.86);
}

/** Cars on the measures of the game's car: driver at x 0.36, z 0; forward is -z. */
export function drawCar(s: Stock, style: string, c: string): void {
  const dark = '#1f282d';
  if (style === 'truck' || style === 'tractor') return big(s, style, c);
  const tall = style === 'suv' ? 0.76 : style === 'pickup' ? 0.66 : 0.58;
  const base = style === 'suv' ? 0.36 : 0.3;
  const top = base + tall;
  s.box(1.64, tall * 0.62, 3.84, c, 0, base + tall * 0.32, 0).box(1.56, tall * 0.42, style === 'sedan' ? 3.7 : 3.6, c, 0, base + tall * 0.78, 0.05).box(1.68, 0.12, 3.3, '#2c2c2e', 0, base + 0.03, 0);
  if (style === 'pickup') {
    s.box(1.5, 0.78, 1.25, c, 0, top + 0.36, -0.55).box(1.42, 0.46, 1.27, dark, 0, top + 0.42, -0.55).box(1.36, 0.44, 0.04, dark, 0, top + 0.42, -1.2, 0, -0.1).box(1.7, 0.08, 2.0, '#6d7073', 0, top + 0.02, 1.05);
    for (const e of [-1, 1]) s.box(0.06, 0.42, 2.0, c, e * 0.82, top + 0.24, 1.05);
    s.box(1.7, 0.42, 0.06, c, 0, top + 0.24, 2.03).box(1.6, 0.7, 0.06, '#8d9296', 0, top + 0.4, 0.12);
  } else {
    const [L, z, H] = style === 'suv' ? [2.6, 0.42, 0.62] : style === 'sedan' ? [1.9, 0.2, 0.5] : [2.25, 0.42, 0.54];
    s.box(1.44, H, L, dark, 0, top + H / 2, z).box(1.4, 0.07, L - 0.25, c, 0, top + H + 0.02, z + 0.04).box(1.4, H * 1.05, 0.05, dark, 0, top + H * 0.42, z - L / 2 - 0.12, 0, 0.5).box(1.4, H * 1.05, 0.05, style === 'sedan' ? dark : c, 0, top + H * 0.42, z + L / 2 + 0.06, 0, -0.35);
    for (const e of [-1, 1]) { s.box(0.03, H, 0.09, c, e * 0.725, top + H / 2, z - L * 0.08).box(0.03, H, 0.09, c, e * 0.725, top + H / 2, z + L * 0.42).box(0.02, 0.03, 0.18, STEEL, e * 0.83, top - 0.1, -0.25).box(0.02, 0.03, 0.18, STEEL, e * 0.83, top - 0.1, 0.75); if (style === 'suv') s.box(0.04, 0.05, L - 0.5, '#8d9296', e * 0.62, top + H + 0.1, z); }
  }
  s.box(1.2, tall * 0.3, 0.04, '#23262a', 0, base + tall * 0.52, -1.93).box(0.5, 0.03, 0.05, STEEL, 0, base + tall * 0.52, -1.935).box(1.7, 0.16, 0.16, '#2c2c2e', 0, base + 0.08, -1.9).box(1.7, 0.16, 0.16, '#2c2c2e', 0, base + 0.08, 1.9).box(0.4, 0.11, 0.02, '#f4f4ee', 0, base + 0.12, 1.99);
  for (const e of [-1, 1]) { s.box(0.34, 0.15, 0.05, '#fff3c4', e * 0.6, base + tall * 0.66, -1.92).box(0.22, 0.2, 0.05, '#c22222', e * 0.68, base + tall * 0.7, 1.93).box(0.14, 0.1, 0.07, c, e * 0.92, top + 0.08, -0.85); for (const z of [-1.2, 1.2]) wheel(s, e * 0.76, z, style === 'suv' ? 0.36 : 0.31, 0.2, STEEL); }
}
function big(s: Stock, style: string, c: string): void {
  if (style === 'tractor') {
    s.box(0.5, 0.42, 1.5, c, 0, 0.98, -0.75).box(0.52, 0.3, 0.05, '#23262a', 0, 0.98, -1.52).box(0.42, 0.4, 1.3, '#3a3c3e', 0, 0.66, -0.4).rod(0.035, 0.7, '#23262a', 0.16, 1.5, -1.0, 8).box(0.6, 0.12, 0.9, '#2c2c2e', 0, 0.62, 0.35).box(0.42, 0.07, 0.4, '#23262a', 0, 1.02, 0.42).box(0.42, 0.36, 0.06, '#23262a', 0, 1.22, 0.63).rod(0.17, 0.02, '#23262a', 0, 1.3, -0.12, 14, 1, 0.6);
    for (const e of [-1, 1]) { s.rod(0.66, 0.34, '#1b1b1c', e * 0.66, 0.66, 0.45, 18, 1, 0, HALF).rod(0.4, 0.36, '#e2b32e', e * 0.66, 0.66, 0.45, 14, 1, 0, HALF).rod(0.34, 0.2, '#1b1b1c', e * 0.52, 0.34, -1.25, 14, 1, 0, HALF).rod(0.19, 0.22, '#e2b32e', e * 0.52, 0.34, -1.25, 10, 1, 0, HALF).box(0.3, 0.05, 0.95, c, e * 0.62, 1.36, 0.45).ball(0.07, '#fff3c4', e * 0.2, 1.05, -1.54); for (let i = 0; i < 9; i++) s.box(0.35, 0.07, 0.07, '#111112', e * 0.66, 0.66 + Math.cos(i * 0.7) * 0.66, 0.45 + Math.sin(i * 0.7) * 0.66, 0, -i * 0.7); }
    return;
  }
  s.box(2, 1.55, 1.5, c, 0, 1.6, -1.75).box(1.86, 0.62, 0.05, '#26323a', 0, 1.9, -2.51).box(2.02, 0.5, 0.8, '#26323a', 0, 1.9, -1.8).box(2.05, 1.1, 3.4, '#d9d4c7', 0, 1.75, 0.85).box(1.8, 0.22, 5, '#2a2a2c', 0, 0.8, -0.1).box(1.9, 0.2, 0.1, '#23262a', 0, 0.75, -2.52);
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) s.box(0.05, 1.1, 0.08, c, e * 1.03, 1.75, -0.7 + i * 0.62);
  for (const e of [-1, 1]) { wheel(s, e * 0.86, -1.7, 0.42, 0.26); wheel(s, e * 0.86, 1.5, 0.42, 0.3); s.box(0.3, 0.16, 0.05, '#fff3c4', e * 0.7, 1.05, -2.52); }
}

export interface Model { id: string; hi: string; en: string; kind: VehicleKind; style: string; color: string; price: number; down: number; daily: number }
const M = (id: string, hi: string, en: string, kind: VehicleKind, style: string, color: string, price: number, down: number, daily: number): Model => ({ id, hi, en, kind, style, color, price, down, daily });
/** Vehicles for sale. The names are plain descriptions, not brands. */
export const MODELS: Model[] = [
  M('moped', 'पुरानी मोटरसाइकिल', 'Second-hand motorcycle', 'bike', 'commuter', '#7a3a2a', 14500, 500, 60), M('commuter', 'सवारी 100 मोटरसाइकिल', '100 cc commuter motorcycle', 'bike', 'commuter', '#1f3f8a', 74900, 999, 150), M('scooter', '110 स्कूटर', '110 cc scooter', 'bike', 'scooter', '#c8d0d4', 86500, 999, 170),
  M('escooter', 'बिजली वाला स्कूटर', 'Electric scooter', 'bike', 'escooter', '#2f9a8a', 109000, 1499, 200), M('sport', 'स्पोर्ट 160 मोटरसाइकिल', '160 cc sport motorcycle', 'bike', 'sport', '#c8202c', 138000, 1999, 250), M('cruiser', 'क्रूज़र 350 मोटरसाइकिल', '350 cc cruiser motorcycle', 'bike', 'cruiser', '#23262a', 212000, 4999, 350),
M('tractor', '45 एचपी ट्रैक्टर', '45 hp tractor', 'car', 'tractor', '#c8362c', 735000, 14999, 800),
  M('used', 'पुरानी छोटी कार', 'Second-hand small car', 'car', 'hatch', '#8a9aa0', 145000, 4999, 300), M('hatch', 'नई छोटी कार', 'New hatchback', 'car', 'hatch', '#c8362c', 565000, 9999, 600), M('sedan', 'सेडान कार', 'Saloon car', 'car', 'sedan', '#e9e8e4', 825000, 14999, 900), M('suv', 'बड़ी एसयूवी', 'Family SUV', 'car', 'suv', '#2b4a78', 980000, 19999, 1100), M('pickup', 'छोटा ट्रक', 'Small pickup truck', 'car', 'pickup', '#f0ece2', 720000, 9999, 700),
];
export const model = (id: string): Model | undefined => MODELS.find((m) => m.id === id);
export function vehicleMesh(m: Model): THREE.Mesh {
  const s = new Stock();
  (m.kind === 'bike' ? drawBike : drawCar)(s, m.style, m.color);
  return s.mesh();
}
