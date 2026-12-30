import type { Building, Place, World } from './world';

/** Kargil Chowk, where the game's metres are counted from. */
const [LAT0, LON0, KX, KZ] = [24.82938, 87.21476, 101088.9, 110770.7];
/** The letters of DIGIPIN, India Post's open address grid (Apache-2.0, see README). */
const GRID = ['FC98', 'J327', 'K456', 'LMPT'];
const [SOUTH, WEST, SPAN] = [2.5, 63.5, 36];

export const latLon = (x: number, z: number): [number, number] => [LAT0 - z / KZ, LON0 + x / KX];

/** The ten letters that India Post gives to the square of about four metres around a point. */
export function digipin(x: number, z: number): string {
  const [lat, lon] = latLon(x, z);
  let [row, col, code] = [1 - (lat - SOUTH) / SPAN, (lon - WEST) / SPAN, ''];
  for (let i = 0; i < 10; i++) {
    [row, col] = [row * 4, col * 4];
    const [r, c] = [Math.min(3, Math.floor(row)), Math.min(3, Math.floor(col))];
    code += GRID[r][c] + (i === 2 || i === 5 ? '-' : '');
    [row, col] = [row - r, col - c];
  }
  return code;
}

/** The middle of a DIGIPIN square in game metres, or null if the text is not a whole code. */
export function fromDigipin(text: string): { x: number; z: number } | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  if (!/^[2-9CFJKLMPT]{10}$/.test(code)) return null;
  let [row, col, size] = [0, 0, 1];
  for (const letter of code) {
    const r = GRID.findIndex((line) => line.includes(letter));
    size /= 4;
    [row, col] = [row + r * size, col + GRID[r].indexOf(letter) * size];
  }
  const [lat, lon] = [SOUTH + (1 - row - size / 2) * SPAN, WEST + (col + size / 2) * SPAN];
  return { x: (lon - LON0) * KX, z: (LAT0 - lat) * KZ };
}

const KINDS: Record<string, [string, string]> = {
  house: ['House', 'मकान'], hut: ['Small house', 'छोटा मकान'], shop: ['Shop', 'दुकान'], shed: ['Shed', 'शेड'], apartment: ['Apartment house', 'अपार्टमेंट'], market: ['Market building', 'बाज़ार'],
  school: ['School', 'स्कूल'], temple: ['Temple', 'मंदिर'], mosque: ['Mosque', 'मस्जिद'], hospital: ['Hospital', 'अस्पताल'], office: ['Office', 'कार्यालय'],
};
export interface Address { en: string; hi: string; near: string; area: string; pin: string; floors: number; x: number; z: number; place: Place | null; building: Building | null }

/** What the game knows about a spot: the real place there, or the real places around it. Real house numbers are not published anywhere. */
export class Addresses {
  private places: Place[];
  private areas: Place[];
  constructor(private world: World) {
    this.places = world.raw.places.filter((p) => p.cat !== 'locality');
    this.areas = world.raw.places.filter((p) => p.cat === 'locality');
  }

  of(x: number, z: number, board?: [string, string]): Address {
    const building = this.world.buildingAt(x, z);
    const gap = (p: Place): number => Math.hypot(p.x - x, p.z - z);
    const place = this.places.find((p) => building && p.building === building.index) ?? this.places.filter((p) => p.building < 0 && gap(p) < 14).sort((a, b) => gap(a) - gap(b))[0] ?? null;
    const road = this.world.nearest(x, z, 60, (r) => Boolean(r.name || r.ref))?.road;
    const by = this.places.filter((p) => p !== place && p.rank > 0).reduce<Place | null>((a, b) => (!a || gap(b) < gap(a) ? b : a), null);
    const area = this.areas.reduce<Place | null>((a, b) => (!a || gap(b) < gap(a) ? b : a), null);
    const street = road ? road.name || road.ref.replace(';', ' / ') : '';
    const [en, hi] = place ? [place.name, place.nameHi || place.name] : board ?? (building ? KINDS[building.kind] ?? ['Building', 'भवन'] : ['Open ground', 'खुली जगह']);
    return {
      en, hi, x, z, place, building, pin: digipin(x, z), floors: building?.levels ?? 0,
      near: [street, by && gap(by) < 600 ? `near ${by.name}` : ''].filter(Boolean).join(', '),
      area: `${area && gap(area) < 700 ? `${area.name}, ` : ''}Godda, Jharkhand 814133`,
    };
  }

  /** Finds real places, streets and DIGIPIN codes by what was typed, in either script. */
  find(text: string, x: number, z: number): { en: string; hi: string; x: number; z: number }[] {
    const pin = fromDigipin(text);
    const e = this.world.raw.bounds;
    if (pin) return pin.x > e.minX && pin.x < e.maxX && pin.z > e.minZ && pin.z < e.maxZ ? [{ en: digipin(pin.x, pin.z), hi: 'डिजिपिन', ...pin }] : [];
    const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const words = plain(text).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const hit = (...names: string[]): number => { const all = plain(names.join(' ')); return words.every((w) => all.includes(w)) ? (all.startsWith(words[0]) ? 2 : 1) : 0; };
    const streets = new Map<string, { en: string; hi: string; x: number; z: number; rank: number }>();
    for (const r of this.world.raw.roads) {
      const name = r.name || r.ref.replace(';', ' / ');
      if (!name || !hit(name)) continue;
      const m = Math.floor(r.pts.length / 4) * 2;
      const had = streets.get(name);
      if (!had || Math.hypot(r.pts[m] - x, r.pts[m + 1] - z) < Math.hypot(had.x - x, had.z - z)) streets.set(name, { en: name, hi: 'सड़क', x: r.pts[m], z: r.pts[m + 1], rank: 1 });
    }
    const found = this.world.raw.places.flatMap((p) => { const q = hit(p.name, p.nameHi); return q ? [{ en: p.name, hi: p.nameHi || p.name, x: p.building >= 0 ? this.world.buildings[p.building].cx : p.x, z: p.building >= 0 ? this.world.buildings[p.building].cz : p.z, rank: q * 10 + p.rank }] : []; });
    return [...found, ...streets.values()].sort((a, b) => b.rank - a.rank || Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 7).map(({ en, hi, x: px, z: pz }) => ({ en, hi, x: px, z: pz }));
  }
}
