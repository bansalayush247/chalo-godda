import type { World, Building, Place } from '../world';
import { rng } from '../world';

/** Which kind of shop a real, named place is. The first rule that fits its name wins. */
const RULES: [RegExp, string][] = [
  [/jawed habib/i, 'barber'], [/jewell/i, 'jewel'], [/bata shoe/i, 'shoes'], [/janta cycle/i, 'cycle'], [/furniture|sleepwell/i, 'furniture'], [/videography|printing|flex|photo ?stat|photo state/i, 'photo'], [/gift|flower|balloon/i, 'gift'], [/patanjali|medical store/i, 'medicine'], [/hardware/i, 'hardware'],
  [/superstore|super ?market/i, 'mart'], [/maruti|motors cars showroom|first choice|second hand|commercial vehicle|trucks and buses|tractor|sonalika/i, 'carshow'], [/\bmobile|communication|samsung/i, 'mobile'], [/epson|computer|cyber|csc/i, 'electronics'],
  [/tyre|castrol|motor parts|auto (parts|center|market|store)|livguard|service/i, 'tyre'], [/hero|tvs|bajaj|honda|yamaha|royal ?enfield|scooty|automobiles|motors/i, 'bikeshow'],
  [/dell|electric|electron|batter/i, 'electronics'], [/textile|vastralaya|kanhaiya cloth|sundaram|suit house/i, 'saree'], [/raymond/i, 'tailor'],
  [/arvind|trends|v-mart|familymart|manyavar|jockey|blackberrys|van heusen|monte carlo|challenger|monalisa|men ?'?s wear/i, 'clothes'], [/asian paints|\bply|cement|\bacc\b|building|engineering|nuvoco|alumini?um|fabrication/i, 'hardware'],
  [/mela store|gunjan/i, 'utensils'], [/sweets|dairy/i, 'sweets'], [/general store|traders|enterprise|entetprise|godda store|krishna store/i, 'kirana'], [/pizza|waffle|domino/i, 'bakery'], [/fast food|urban stall/i, 'dhaba'],
];
/** Offices that carry the name of a brand or a shop. */
const NOT_SHOPS = /insur|financ|finserv|fincorp|computer cent(re|er)|common service|credit|capital|loan|bank|courier|logistic|gas agency|indane|complex|office|panchayat|school|college|institute|academy|classes|hospital|clinic|temple|mandir|masjid|hotel/i;
/** The kind of a named place. Places the map calls "other" or "office" count only when a rule knows the name. */
export function namedType(p: Place): string | null {
  if (p.cat === 'fuel') return 'fuel';
  const sure = p.cat === 'shop' || p.cat === 'food';
  if (!sure && ((p.cat !== 'other' && p.cat !== 'office') || NOT_SHOPS.test(p.name))) return null;
  return RULES.find(([re]) => re.test(p.name))?.[1] ?? (!sure ? null : p.cat === 'food' ? 'diner' : 'kirana');
}

/** How common each kind is among the unnamed shops, and the smallest room it needs. */
const MIX: [type: string, weight: number, area: number][] = [
  ['kirana', 13, 0], ['chai', 8, 0], ['clothes', 6, 9], ['saree', 5, 10], ['mobile', 8, 0], ['sweets', 5, 8], ['dhaba', 6, 12], ['tailor', 6, 0], ['shoes', 4, 6], ['medicine', 5, 0], ['jewel', 3, 6], ['hardware', 5, 0], ['books', 4, 0], ['cycle', 4, 6],
  ['electronics', 4, 8], ['barber', 6, 5], ['utensils', 3, 6], ['furniture', 3, 14], ['photo', 3, 7], ['bakery', 3, 6], ['mill', 3, 8], ['tyre', 4, 6], ['gift', 3, 0],
];
const area = (b: Building): number => { const p = b.pts; let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a) / 2; };

/** Gives about six in ten unnamed shops a type, so that no two alike stand close together. */
export function streetMix(world: World): Map<number, string> {
  const out = new Map<number, string>();
  const cells = new Map<string, [number, number, string][]>();
  const cell = (x: number, z: number): string => `${Math.floor(x / 24)},${Math.floor(z / 24)}`;
  const note = (b: Building, t: string): void => { const k = cell(b.cx, b.cz); const l = cells.get(k); if (l) l.push([b.cx, b.cz, t]); else cells.set(k, [[b.cx, b.cz, t]]); };
  for (const b of world.buildings) if (b.place >= 0) { const t = namedType(world.raw.places[b.place]); if (t) note(b, t); }
  const total = MIX.reduce((n, [, w]) => n + w, 0);
  for (const b of world.buildings) {
    if (b.kind !== 'shop' || b.place >= 0) continue;
    const r = rng(b.seed ^ 0x2f6b);
    if (r() > 0.62) continue;
    const [size, near] = [area(b), new Set<string>()];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [x, z, t] of cells.get(cell(b.cx + i * 24, b.cz + j * 24)) ?? []) if (Math.hypot(x - b.cx, z - b.cz) < 22) near.add(t);
    let type = 'kirana';
    for (let n = 0; n < 9; n++) {
      let k = r() * total;
      const m = MIX.find(([, w]) => (k -= w) < 0) ?? MIX[0];
      type = m[0];
      if (!near.has(type) && size >= m[2] * 1.7) break;
    }
    out.set(b.index, type);
    note(b, type);
  }
  return out;
}

/** What a shop sells, in Hindi and English, for shops whose own name nobody has recorded. */
export const NAMES: Record<string, [string, string][]> = {
  kirana: [['किराना', 'Grocery'], ['किराना दुकान', 'Grocery Shop'], ['जेनरल स्टोर', 'General Store'], ['राशन किराना', 'Ration and Grocery'], ['आटा चावल दाल', 'Flour, Rice, Dal']],
  chai: [['चाय', 'Tea'], ['चाय नाश्ता', 'Tea and Snacks'], ['चाय बिस्कुट', 'Tea and Biscuits']],
  sweets: [['मिठाई', 'Sweets'], ['मिष्ठान्न', 'Sweet Shop'], ['मिठाई और नमकीन', 'Sweets and Savouries']],
  dhaba: [['भोजनालय', 'Meals'], ['ढाबा', 'Dhaba'], ['नाश्ता और भोजन', 'Snacks and Meals']],
  clothes: [['रेडीमेड कपड़े', 'Readymade Clothes'], ['कपड़ा दुकान', 'Clothes Shop'], ['जींस शर्ट', 'Jeans and Shirts']],
  saree: [['साड़ी', 'Sarees'], ['वस्त्रालय', 'Cloth House'], ['साड़ी और सूट', 'Sarees and Suits']],
  tailor: [['टेलर', 'Tailor'], ['लेडीज़ टेलर', 'Ladies Tailor'], ['सिलाई', 'Stitching']],
  shoes: [['जूता चप्पल', 'Footwear'], ['फुटवेयर', 'Shoes and Sandals']],
  mobile: [['मोबाइल', 'Mobile'], ['मोबाइल रिपेयरिंग', 'Mobile Repairing'], ['सिम और रिचार्ज', 'SIM and Recharge']],
  medicine: [['दवा', 'Medicines'], ['मेडिकल', 'Medical'], ['दवा दुकान', 'Chemist']],
  jewel: [['आभूषण', 'Jewellery'], ['सोना चाँदी', 'Gold and Silver']],
  hardware: [['हार्डवेयर', 'Hardware'], ['पेंट और हार्डवेयर', 'Paint and Hardware'], ['सीमेंट छड़', 'Cement and Rods']],
  books: [['किताब कॉपी', 'Books and Copies'], ['स्टेशनरी', 'Stationery']],
  cycle: [['साइकिल', 'Cycles'], ['साइकिल रिपेयर', 'Cycle Repair']],
  electronics: [['इलेक्ट्रॉनिक्स', 'Electronics'], ['बिजली का सामान', 'Electrical Goods'], ['पंखा बल्ब', 'Fans and Bulbs']],
  barber: [['सैलून', 'Salon'], ['हेयर कटिंग', 'Hair Cutting'], ['नाई', 'Barber']],
  utensils: [['बर्तन', 'Utensils'], ['स्टील पीतल बर्तन', 'Steel and Brass']],
  furniture: [['फर्नीचर', 'Furniture'], ['पलंग अलमारी', 'Beds and Cupboards']],
  photo: [['फोटो स्टूडियो', 'Photo Studio'], ['फोटो स्टेट', 'Photocopy']],
  bakery: [['बेकरी', 'Bakery'], ['केक बिस्कुट', 'Cakes and Biscuits']],
  mill: [['आटा चक्की', 'Flour Mill'], ['तेल मिल और चक्की', 'Oil and Flour Mill']],
  tyre: [['टायर पंचर', 'Tyre Puncture'], ['ऑटो पार्ट्स', 'Auto Parts'], ['गैराज', 'Garage']],
  gift: [['गिफ्ट और खिलौने', 'Gifts and Toys'], ['चूड़ी बिंदी श्रृंगार', 'Bangles and Bindi']],
};
