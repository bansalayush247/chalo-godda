import type * as THREE from 'three';
import type { VehicleKind } from '../models';
import { painted } from '../street/vehicles';

export interface Model { id: string; hi: string; en: string; kind: VehicleKind; style: Parameters<typeof painted>[0]; color: string; price: number; down: number; daily: number }
const M = (id: string, hi: string, en: string, kind: VehicleKind, style: Model['style'], color: string, price: number, down: number, daily: number): Model => ({ id, hi, en, kind, style, color, price, down, daily });
/** Vehicles for sale. The names are plain descriptions, not brands. */
export const MODELS: Model[] = [
  M('moped', 'पुरानी मोटरसाइकिल', 'Second-hand motorcycle', 'bike', 'bike', '#7a3a2a', 14500, 500, 60), M('commuter', 'सवारी 100 मोटरसाइकिल', '100 cc commuter motorcycle', 'bike', 'bike', '#1f3f8a', 74900, 999, 150), M('scooter', '110 स्कूटर', '110 cc scooter', 'bike', 'scooter', '#c8d0d4', 86500, 999, 170),
  M('escooter', 'बिजली वाला स्कूटर', 'Electric scooter', 'bike', 'escooter', '#2f9a8a', 109000, 1499, 200), M('sport', 'स्पोर्ट 160 मोटरसाइकिल', '160 cc sport motorcycle', 'bike', 'sport', '#c8202c', 138000, 1999, 250), M('cruiser', 'क्रूज़र 350 मोटरसाइकिल', '350 cc cruiser motorcycle', 'bike', 'cruiser', '#23262a', 212000, 4999, 350),
M('tractor', '45 एचपी ट्रैक्टर', '45 hp tractor', 'car', 'tractor', '#c8362c', 735000, 14999, 800),
  M('used', 'पुरानी छोटी कार', 'Second-hand small car', 'car', 'car', '#8a9aa0', 145000, 4999, 300), M('hatch', 'नई छोटी कार', 'New hatchback', 'car', 'car', '#c8362c', 565000, 9999, 600), M('sedan', 'सेडान कार', 'Saloon car', 'car', 'sedan', '#e9e8e4', 825000, 14999, 900), M('suv', 'बड़ी एसयूवी', 'Family SUV', 'car', 'jeep', '#2b4a78', 980000, 19999, 1100), M('pickup', 'छोटा ट्रक', 'Small pickup truck', 'car', 'pickup', '#f0ece2', 720000, 9999, 700),
];
export const model = (id: string): Model | undefined => MODELS.find((m) => m.id === id);
export const vehicleMesh = (m: Model, color = m.color): THREE.Group => painted(m.style, color);
