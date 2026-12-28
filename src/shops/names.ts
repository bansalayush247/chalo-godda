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

/** Invented, ordinary shop names: Hindi and English. None belongs to a real business we know of. */
export const NAMES: Record<string, [string, string][]> = {
  kirana: [['माँ किराना स्टोर', 'Maa Kirana Store'], ['अपना राशन भंडार', 'Apna Ration Bhandar'], ['न्यू जनरल स्टोर', 'New General Store'], ['रोज़ाना किराना', 'Rozana Kirana'], ['संतोष किराना दुकान', 'Santosh Kirana'], ['सस्ता बाज़ार', 'Sasta Bazaar'], ['गाँव की दुकान', 'Village Shop'], ['शुभ लाभ स्टोर', 'Shubh Labh Store'], ['दाल चावल घर', 'Dal Chawal Ghar'], ['पंकज किराना', 'Pankaj Kirana']],
  chai: [['चाय अड्डा', 'Chai Adda'], ['अदरक वाली चाय', 'Ginger Tea'], ['कुल्हड़ चाय', 'Kulhad Chai'], ['दोस्ती टी स्टॉल', 'Dosti Tea Stall'], ['सुबह शाम चाय', 'Morning Evening Tea'], ['चुस्की', 'Chuski Tea']],
  sweets: [['मीठा घर', 'Meetha Ghar'], ['न्यू मिष्ठान भंडार', 'New Sweets'], ['गरम जलेबी', 'Hot Jalebi'], ['रसमाधुरी स्वीट्स', 'Rasmadhuri Sweets'], ['आनंद मिष्ठान', 'Anand Sweets']],
  dhaba: [['लिट्टी चोखा', 'Litti Chokha'], ['अन्नपूर्णा भोजनालय', 'Annapurna Meals'], ['घर जैसा खाना', 'Home Style Food'], ['राही ढाबा', 'Rahi Dhaba'], ['पेट पूजा', 'Pet Pooja'], ['माटी का स्वाद', 'Taste of the Soil']],
  clothes: [['न्यू फैशन कॉर्नर', 'New Fashion Corner'], ['स्टाइल रेडीमेड', 'Style Readymade'], ['जींस पॉइंट', 'Jeans Point'], ['किड्स वियर', 'Kids Wear'], ['स्मार्ट कलेक्शन', 'Smart Collection']],
  saree: [['रंगोली साड़ी सेंटर', 'Rangoli Saree Centre'], ['शगुन वस्त्रालय', 'Shagun Vastralaya'], ['तसर सिल्क हाउस', 'Tussar Silk House'], ['दुल्हन साड़ी', 'Dulhan Saree'], ['कपड़ा महल', 'Kapda Mahal']],
  tailor: [['परफेक्ट टेलर्स', 'Perfect Tailors'], ['लेडीज़ टेलर', 'Ladies Tailor'], ['सुई धागा', 'Sui Dhaaga'], ['स्टार टेलर्स', 'Star Tailors'], ['नाप जोख टेलर', 'Naap Jokh Tailor']],
  shoes: [['शू हाउस', 'Shoe House'], ['क़दम फुटवेयर', 'Kadam Footwear'], ['चप्पल जूता घर', 'Chappal Joota Ghar'], ['वॉक इन शूज़', 'Walk In Shoes']],
  mobile: [['मोबाइल दुनिया', 'Mobile Duniya'], ['हेलो मोबाइल', 'Hello Mobile'], ['मोबाइल रिपेयरिंग', 'Mobile Repairing'], ['सिम और रिचार्ज', 'SIM and Recharge'], ['नेटवर्क मोबाइल', 'Network Mobile'], ['स्मार्ट ज़ोन', 'Smart Zone']],
  medicine: [['जीवन मेडिकल हॉल', 'Jeevan Medical Hall'], ['दवा घर', 'Dawa Ghar'], ['आरोग्य मेडिकल', 'Arogya Medical'], ['जन औषधि स्टोर', 'Medicine Store'], ['सेहत फार्मेसी', 'Sehat Pharmacy']],
  jewel: [['स्वर्ण आभूषण', 'Swarna Abhushan'], ['पायल ज्वेलर्स', 'Payal Jewellers'], ['कंगन घर', 'Kangan Ghar'], ['चाँदनी ज्वेलर्स', 'Chandni Jewellers']],
  hardware: [['पेंट और हार्डवेयर', 'Paint and Hardware'], ['निर्माण हार्डवेयर', 'Nirman Hardware'], ['रंग महल पेंट्स', 'Rang Mahal Paints'], ['सीमेंट छड़ दुकान', 'Cement and Rods'], ['औज़ार घर', 'Tool House']],
  books: [['ज्ञान पुस्तक भंडार', 'Gyan Book Store'], ['विद्यार्थी स्टेशनरी', 'Student Stationery'], ['कॉपी किताब', 'Copy Kitab'], ['अक्षर बुक डिपो', 'Akshar Book Depot']],
  cycle: [['साइकिल रिपेयर', 'Cycle Repair'], ['चक्का साइकिल स्टोर', 'Chakka Cycle Store'], ['हवा पंचर साइकिल', 'Cycle Works'], ['पैडल साइकिल', 'Pedal Cycles']],
  electronics: [['बिजली घर', 'Bijli Ghar'], ['रोशनी इलेक्ट्रिक', 'Roshni Electric'], ['टीवी फ्रिज सेंटर', 'TV Fridge Centre'], ['पंखा बल्ब घर', 'Fans and Bulbs']],
  barber: [['न्यू हेयर कटिंग', 'New Hair Cutting'], ['जेंट्स पार्लर', 'Gents Parlour'], ['कैंची कंघी सैलून', 'Kainchi Kanghi Salon'], ['हैंडसम हेयर ड्रेसर', 'Handsome Hair Dresser'], ['स्टार सैलून', 'Star Salon']],
  utensils: [['बर्तन भंडार', 'Bartan Bhandar'], ['स्टील पैलेस', 'Steel Palace'], ['पीतल कांसा घर', 'Brass and Bronze'], ['रसोई घर बर्तन', 'Rasoi Utensils']],
  furniture: [['सागवान फर्नीचर', 'Sagwan Furniture'], ['घर सजावट फर्नीचर', 'Ghar Sajawat'], ['लकड़ी कला', 'Lakdi Kala'], ['पलंग अलमारी घर', 'Beds and Cupboards']],
  photo: [['फ्लैश फोटो स्टूडियो', 'Flash Photo Studio'], ['यादें स्टूडियो', 'Yaadein Studio'], ['डिजिटल फोटो', 'Digital Photo'], ['क्लिक पॉइंट', 'Click Point']],
  bakery: [['ताज़ा बेकरी', 'Taaza Bakery'], ['केक कॉर्नर', 'Cake Corner'], ['बिस्कुट घर', 'Biscuit Ghar'], ['गोल्डन बेकरी', 'Golden Bakery']],
  mill: [['आटा चक्की', 'Flour Mill'], ['शुद्ध आटा मसाला', 'Pure Flour and Spice'], ['तेल मिल और चक्की', 'Oil and Flour Mill'], ['सत्तू बेसन चक्की', 'Sattu Besan Mill']],
  tyre: [['टायर पंचर', 'Tyre Puncture'], ['हवा पानी', 'Air and Water'], ['ऑटो पार्ट्स', 'Auto Parts'], ['मिस्त्री गैराज', 'Mistri Garage'], ['बैटरी टायर हाउस', 'Battery Tyre House']],
  gift: [['गिफ्ट कॉर्नर', 'Gift Corner'], ['खिलौना घर', 'Khilona Ghar'], ['श्रृंगार बिंदी चूड़ी', 'Bangles and Bindi'], ['उपहार', 'Uphaar']],
};
