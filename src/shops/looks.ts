import * as THREE from 'three';
import { measures, Scene, setOf } from '../street/props';
import { shines } from '../street/surfaces';

/** One modelled part: name, x, y, z, turn, colour (C stands for the colour of the good), size. */
type Part = [name: string, x?: number, y?: number, z?: number, ry?: number, tint?: string, size?: number];
const C = 'C';
/** So many of one thing in a small heap. */
const heap = (name: string, n: number, gap: number, tint = ''): Part[] => Array.from({ length: n }, (_, i) => {
  const low = i < 4 ? 0 : 1;
  const [a, r] = [i * 2.4 + low, low ? gap * 0.35 : gap * (0.35 + (i % 2) * 0.45)];
  return [name, Math.cos(a) * r, low * gap * 0.72, Math.sin(a) * r, i * 1.7, tint];
});
const plated = (name: string, n: number, gap: number): Part[] => [['donas', 0, 0, 0, 0, '', 0.85], ...heap(name, n, gap).map(([a, x = 0, y = 0, z = 0, t]): Part => [a, x, y + 0.06, z, t])];
const sweets = (tray: string): Part[] => [[tray, 0, 0, 0, 0, '', 0.5]];
const books = (tint = C): Part[] => [['ledger', 0, 0, 0, 0, tint]];

/** How each good looks close by, put together from the modelled things of the town. */
const LOOKS: Record<string, Part[]> = {
  rice: [['sack-full', 0, 0, 0, 0, '', 0.42]], atta: [['woven1', 0, 0, 0, 0, '', 0.62]], dal: [['pouch6']], oil: [['bottle0']], sugar: [['pouch2']], tea: [['carton0']], biscuit: [['packet4']], sattu: [['sack-full', 0, 0, 0, 0, '', 0.26]], namkeen: [['packet1']], gur: [['polybag']],
  jalebi: sweets('tray-jalebi'), peda: sweets('tray-peda'), rasgulla: sweets('tray-rasgulla'), laddu: sweets('tray-laddu'), tilkut: sweets('tray-khoya'), barfi: sweets('tray-kaju'), dahi: [['claypot', 0, 0, 0, 0, '', 0.4]],
  chai: [['kulhad']], adrak: [['tumbler']], coffee: [['teaset', 0, 0, 0, 0, '', 0.8]], samosa: plated('litti', 2, 0.05), pakora: plated('potato1', 5, 0.045), bread: [['bread-patties', 0, 0, 0, 0, '', 0.45]], litti: plated('litti', 4, 0.05),
  thali: [['thali']], machh: [['thali']], egg: [['thali']], dhuska: plated('puri', 4, 0.05), dosa: [['tawa', 0, 0, 0, 0, '', 0.7]], chow: [['chokha', 0, 0, 0, 0, '', 0.9]], pizza: [['pizza']], waffle: [['bread-biscuits', 0, 0, 0, 0, '', 0.45]], paneer: [['steelpot', 0, 0, 0, 0, '', 0.5]],
  loaf: [['bread-loaf']], patty: [['bread-patties', 0, 0, 0, 0, '', 0.45]], cake: [['cake0']], pastry: [['pastry1']], cookie: [['bread-biscuits', 0, 0, 0, 0, '', 0.45]], toast: [['jar-rusk']], besan: [['pouch5']], chokar: [['pouch7']], makka: [['sack-full', 0, 0, 0, 0, '', 0.3]], milk: [['bottle2']], paneerb: sweets('tray-khoya'),
  aloo: [...heap('potato0', 4, 0.075), ...heap('potato2', 5, 0.07).slice(4)], pyaz: heap('onion', 5, 0.08), tamatar: heap('tomato', 6, 0.075), gobhi: [['cauliflower']], palak: [['greens']], baingan: [['aubergine', -0.05], ['aubergine', 0.05, 0, 0.02, 1.2]], matar: Array.from({ length: 7 }, (_, i): Part => ['pod', (i % 3) * 0.03 - 0.03, Math.floor(i / 3) * 0.015, i * 0.008, i * 0.7]), mooli: [['radish']],
  kela: [['bananas']], seb: heap('apple', 6, 0.085), santra: heap('orange', 6, 0.085), amrud: heap('guava', 5, 0.085), papita: [['papaya']], golgappa: plated('puri', 6, 0.05), chaat: [['donas'], ...heap('potato1', 3, 0.04).map(([a, x = 0, , z = 0]): Part => [a, x, 0.08, z])], peanut: [['cones', 0, 0, 0, 0, '', 0.6]], chana: [['cones', 0, 0, 0, 0, '', 0.6]], paan: [['paan']], toffee: [['packet2']],
  soap: [['carton2']], match: [['carton4', 0, 0, 0, 0, '', 0.4]], agar: [['carton3']], phone1: [['phone2']], phone2: [['phone1']], charger: [['parcel0']], ear: [['parcel1']], cover: [['phone0']], glass: [['parcel0', 0, 0, 0, 0, '', 0.8]], power: [['parcel0']], tablet: [['pills0', 0, 0, 0, 0, '', 0.5]], syrup: [['syrup0']], balm: [['syrup1', 0, 0, 0, 0, '', 0.6]], ors: [['pills4', 0, 0, 0, 0, '', 0.5]], bandage: [['firstaid']], mask: [['pills3', 0, 0, 0, 0, '', 0.5]], chyawan: [['tin1']],
  hammer: [['hammer-claw']], paint: [['paintcan']], paint2: [['paintcan']], nails: [['polybag']], lock: [['padlock']], tap: [['tap']], rope: [['coil', 0, 0, 0, 0, C]], khurpi: [['screwdriver', 0, 0, 0, 0, C]], pen: [['pens']], copy: books(), colour: [['pens']], bagb: [['satchel', 0, 0, 0, 0, C]], umbrella: [['brolly-shut', 0, 0, 0, 0, C]], pump: [['footpump']], patch: [['toolbox', 0, 0, 0, 0, '', 0.6]], cyclelock: [['padlock']], saddle: [['saddle']], tube: [['tyre-bike', 0, 0, 0, 0, '', 0.9]],
  bulb: [['bulb']], radio: [['radio']], iron: [['iron']], heater: [['heater', 0, 0, 0, 0, C]], tv: [['tv-flat']], keys: [['computer']], pendrive: [['parcel0', 0, 0, 0, 0, '', 0.6]], ink: [['printer', 0, 0, 0, 0, C]], router: [['router', 0, 0, 0, 0, C]], laptop: [['laptop']],
  steel: [['thalis']], cooker: [['cooker']], bucket: [['bucket-new', 0, 0, 0, 0, C]], flask: [['thermos']], kadhai: [['kadhai']], tyre: [['tyre-new']], engine: [['oil-litre', 0, 0, 0, 0, C]], battery: [['battery', 0, 0, 0, 0, C]], rag: [['fold', 0, 0, 0, 0, C]], pillow: [['cushions', 0, 0, 0, 0, C]], mattress: [['roll', 0, 0, 0, 0, C]],
  diya: [['diya-lamp']], clock: [['clock0', 0, 0, 0, 0, C]], clock2: [['clock0', 0, 0, 0, 0, C]], toycar: [['toycar', 0, 0, 0, 0, C]], doll: [['rings']], vase: [['lota-brass']], balloon: [['balloon', 0, 0, 0, 0, C]], stool: [['stool-wood']], mirror: [['mirror']], shelf: [['crate-wood', 0, 0, 0, 0, '', 0.5]], calendar: [['calendar1']],
  ring: [['tray-rings']], payal: [['bangles']], jhumka: [['necklace', 0, 0, 0, 0, '#5a2030']], nose: [['tray-rings']], chain: [['bust']], bangle: [['bangles']], novel: [['bookpile0']], guide: [['bookpile1']], map: books(), paper: [['papers']], photo: [['poster1', 0, 0, 0, 0, '', 0.4]], selfie: [['portrait4', 0, 0, 0, 0, '', 0.6]], poster: [['roll', 0, 0, 0, 0, C, 0.5]],
  shirt1: [['shirt-hung', 0, 0, 0, 0, C]], shirt2: [['shirt-hung', 0, 0, 0, 0, C]], kurta: [['kurta-hung', 0, 0, 0, 0, C]], kurta2: [['kurta-hung', 0, 0, 0, 0, C]], sweater: [['sweater-hung', 0, 0, 0, 0, C]], jacket: [['sweater-hung', 0, 0, 0, 0, C]], vest: [['shirt-folded', 0, 0, 0, 0, C]], suit: [['shirt-hung', 0, 0, 0, 0, C]], cap: [['fold', 0, 0, 0, 0, C, 0.7]], helmet: [['helmet', 0, 0, 0, 0, C]],
  shoe1: [['pair-formal', 0, 0, 0, 0, C]], shoe2: [['pair-sport', 0, 0, 0, 0, C]], shoe3: [['pair-sport', 0, 0, 0, 0, C]], shoe4: [['pair-sandal', 0, 0, 0, 0, C]], shoe5: [['slippers', 0, 0, 0, 0, C]], shoe6: [['pair-formal', 0, 0, 0, 0, C]], saree1: [['sari', 0, 0, 0, 0, C]], saree2: [['sari', 0, 0, 0, 0, C]], saree3: [['sari', 0, 0, 0, 0, C]],
};
/** Things that other parts of the game put into the bag. */
Object.assign(LOOKS, {
  'grey-shawl': [['fold', 0, 0, 0, 0, C]], 'monkey-cap': [['fold', 0, 0, 0, 0, C, 0.7]], 'white-kurta': [['kurta-hung', 0, 0, 0, 0, C]], glucose: [['tin2']], lozenges: [['pills1', 0, 0, 0, 0, '', 0.5]], 'quiz-star': [['star']],
} satisfies Record<string, Part[]>);
/** What is left over looks like others of its shape. */
const PLAIN: Record<string, Part[]> = {
  paper: [['papers']], food: [['packet5']], keepsake: [['giftbox', 0, 0, 0, 0, C, 0.5]], gadget: [['parcel0']], cloth: [['fold', 0, 0, 0, 0, C]], shirt: [['shirt-folded', 0, 0, 0, 0, C]], book: books(), box: [['giftbox', 0, 0, 0, 0, C, 0.5]] };

/** Outlines, as radius and height, of the few things made on the lathe here; a true third value takes the colour of the good. */
const TURNED: Record<string, [r: number, y: number, painted?: boolean][]> = {
  bell: [[0.012, 0], [0.016, 0.012], [0.03, 0.014], [0.031, 0.02], [0.03, 0.03], [0.024, 0.041], [0.012, 0.048], [0, 0.05]],
  torch: [[0, 0], [0.017, 0], [0.018, 0.004, true], [0.018, 0.12, true], [0.02, 0.125], [0.03, 0.15], [0.031, 0.172], [0.027, 0.172], [0.01, 0.155], [0, 0.155]],
  mouse: [[0, 0], [0.029, 0], [0.031, 0.006, true], [0.029, 0.016, true], [0.02, 0.026, true], [0, 0.031, true]],
};
function turned(line: [r: number, y: number, painted?: boolean][], color: string): THREE.Object3D {
  const [steel, paint] = [shines(new THREE.MeshStandardMaterial({ color: '#c9cdd0', metalness: 1, roughness: 0.22, side: THREE.DoubleSide }), 1.2), new THREE.MeshStandardMaterial({ color, roughness: 0.4 })];
  const g = new THREE.Group();
  line.slice(1).forEach(([r, y, painted], i) => g.add(new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(line[i][0], line[i][1]), new THREE.Vector2(r, y)], 40), painted ? paint : steel)));
  return new THREE.Group().add(g);
}

let photo: THREE.Material | null = null;
/** The chowk with its tower, photographed in this very town, behind glass in a wooden frame. */
function framed(): THREE.Object3D {
  if (!photo) {
    const map = new THREE.TextureLoader().load('./street/chowk.jpg');
    map.colorSpace = THREE.SRGBColorSpace;
    photo = new THREE.MeshStandardMaterial({ map, roughness: 0.35 });
  }
  const wood = new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: 0.5 });
  const g = new THREE.Group();
  for (const [w, h, x, y] of [[0.24, 0.02, 0, 0.01], [0.24, 0.02, 0, 0.29], [0.02, 0.26, -0.11, 0.15], [0.02, 0.26, 0.11, 0.15]]) g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02).translate(x, y, 0), wood));
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.26).rotateY(Math.PI).translate(0, 0.15, -0.004), photo), new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.27, 0.006).translate(0, 0.15, 0.002), wood));
  return new THREE.Group().add(g);
}

/** Builds a good from modelled things, or gives null for the few that have none. */
export function lookOf(id: string, shape: string, color: string): THREE.Object3D | null {
  if (id === 'mouse') { const m = turned(TURNED.mouse, color); m.children[0].scale.z = 1.6; return m; }
  if (id in TURNED) return turned(TURNED[id], color);
  if (id === 'tower' || id === 'town-photo') return framed();
  const parts = LOOKS[id] ?? PLAIN[shape];
  if (!parts) return null;
  const sets = new Map<string, Scene>();
  for (const [name, x = 0, y = 0, z = 0, ry = 0, tint = '', size = 1] of parts) {
    const of = setOf(name);
    let s = sets.get(of);
    if (!s) sets.set(of, (s = new Scene()));
    s.put(name, x, y, z, ry, tint === C ? color : tint, size);
  }
  const group = new THREE.Group();
  for (const s of sets.values()) group.add(s.build(12));
  return group;
}

/** How much a look must shrink so that one hand can carry it. */
export function handful(id: string): number {
  const parts = LOOKS[id];
  if (!parts) return 1;
  const most = Math.max(...parts.map(([name, , , , , , size = 1]) => Math.max(...measures(name)) * size));
  return most > 0.42 ? 0.42 / most : 1;
}
