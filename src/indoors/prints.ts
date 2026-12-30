import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { CLIP } from '../models';
import { rng, type World } from '../world';

type G = CanvasRenderingContext2D;
type Draw = (g: G, w: number, h: number, r: () => number) => void;
const S = 2048;
const spots = new Map<string, [number, number, number, number]>();
/** Printed paper, signs and cloth of every room share one picture, so a room needs a single mesh for all of them. */
export const inkPaint = new THREE.MeshLambertMaterial({ vertexColors: true, clippingPlanes: CLIP, side: THREE.DoubleSide, transparent: true, alphaTest: 0.02 });
/** The same picture for screens and lit glass. */
export const litPaint = new THREE.MeshBasicMaterial({ vertexColors: true, clippingPlanes: CLIP, side: THREE.DoubleSide });

export const FACTS: [string, string][] = [
  ['गोड्डा जिला 17 मई 1983 को संथाल परगना से अलग होकर बना।', 'Godda district was formed on 17 May 1983 out of Santhal Pargana.'],
  ['गोड्डा रेलवे स्टेशन 8 अप्रैल 2021 को खुला। स्टेशन कोड GODA है।', 'The railway station opened on 8 April 2021. Its code is GODA.'],
  ['कारगिल चौक का पहला टावर 1999 में बना, आज का 2025 में।', 'The first Kargil Chowk tower was built in 1999, today\'s in 2025.'],
  ['नया समाहरणालय 6 जुलाई 2022 को खुला।', 'The new Collectorate opened on 6 July 2022.'],
  ['गोड्डा कॉलेज की स्थापना 1954 में हुई।', 'Godda College was established in 1954.'],
  ['रेल से हंसडीहा 32 किमी और दुमका 73 किमी दूर है।', 'By rail Hansdiha is 32 km away and Dumka 73 km.'],
  ['झारखंड राज्य 15 नवंबर 2000 को बना। राजधानी रांची है।', 'Jharkhand was formed on 15 November 2000. Its capital is Ranchi.'],
];

const write = (g: G, t: string, x: number, y: number, size: number, color: string, wide = 999, weight = 700): void => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillText(t, x, y, wide);
};
const sign = (hi: string, en: string, bg: string, fg: string): Draw => (g, w, h) => {
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = fg;
  g.lineWidth = 2;
  g.strokeRect(4, 4, w - 8, h - 8);
  write(g, hi, w / 2, h * 0.38, h * 0.42, fg, w - 20);
  write(g, en, w / 2, h * 0.77, h * 0.23, fg, w - 20);
};
const SIGNS: Record<string, [string, string, number]> = {
  deposit: ['जमा', 'Deposit', 0], withdraw: ['निकासी', 'Withdrawal', 0], cash: ['कैश काउंटर', 'Cash', 1], passbook: ['पासबुक', 'Passbook', 2], manager: ['शाखा प्रबंधक', 'Branch manager', 3], enquiry: ['पूछताछ', 'Enquiry', 0], register: ['पंजीकरण', 'Registration', 2],
  opd: ['बाह्य रोगी विभाग', 'Out-patients', 2], emergency: ['आपातकालीन', 'Emergency', 1], ward: ['वार्ड', 'Ward', 2], doctor: ['डॉक्टर', 'Doctor', 3], medicine: ['दवा काउंटर', 'Medicines', 2], lab: ['जाँच घर', 'Laboratory', 0], dental: ['दंत चिकित्सा', 'Dental care', 2], eye: ['नेत्र जाँच', 'Eye check', 0],
  silence: ['कृपया शांत रहें', 'Silence please', 4], queue: ['कृपया लाइन में रहें', 'Please queue', 1], nosmoke: ['धूम्रपान निषेध', 'No smoking', 1], shoes: ['जूते-चप्पल यहाँ उतारें', 'Leave shoes here', 5], donation: ['दान पात्र', 'Donations', 1], prasad: ['प्रसाद', 'Prasad', 6], wash: ['वुज़ू की जगह', 'Washing place', 2],
  reception: ['स्वागत कक्ष', 'Reception', 3], apply: ['आवेदन काउंटर', 'Applications', 0], records: ['अभिलेखागार', 'Records', 3], accounts: ['लेखा शाखा', 'Accounts', 5], revenue: ['राजस्व शाखा', 'Revenue', 5], estab: ['स्थापना शाखा', 'Establishment', 5], court: ['न्यायालय कक्ष', 'Courtroom', 3], witness: ['गवाह', 'Witness', 3],
  duty: ['ड्यूटी अधिकारी', 'Duty officer', 0], lost: ['खोया-पाया', 'Lost and found', 5], stamps: ['डाक टिकट', 'Stamps', 1], parcel: ['पार्सल', 'Parcels', 1], letters: ['पत्र पेटी', 'Letter box', 1], newspapers: ['समाचार पत्र', 'Newspapers', 3], books: ['पुस्तकें', 'Books', 4], ticket: ['टिकट', 'Tickets', 6], home: ['मेरा घर', 'My home', 6],
  water: ['पीने का पानी', 'Drinking water', 0], class5: ['कक्षा 5', 'Class 5', 4], class8: ['कक्षा 8', 'Class 8', 4], computer: ['कंप्यूटर कक्ष', 'Computer room', 0], staff: ['शिक्षक कक्ष', 'Staff room', 3], science: ['विज्ञान प्रयोगशाला', 'Science lab', 4], library: ['पुस्तकालय', 'Library', 3], lecture: ['व्याख्यान कक्ष', 'Lecture hall', 3],
  tax: ['कर सलाह', 'Tax help', 0], loans: ['ऋण', 'Loans', 4], insurance: ['बीमा', 'Insurance', 0], service: ['सेवा केंद्र', 'Service centre', 6], rooms: ['कमरे', 'Rooms', 3], reserve: ['रेल आरक्षण', 'Rail reservations', 0], commissioner: ['उपायुक्त', 'Deputy Commissioner', 3], lift: ['सीढ़ी', 'Stairs', 5], tel: ['टेलीफोन बिल', 'Telephone bills', 0],
  sale: ['बिक्री काउंटर', 'Sales', 6], studio: ['फोटो स्टूडियो', 'Photo studio', 1], stage: ['मंच', 'Stage', 3], clean: ['स्वच्छता रखें', 'Keep it clean', 4], bill: ['भुगतान', 'Payments', 1], seat: ['कृपया बैठिए', 'Please sit', 4],
};
const TONES: [string, string][] = [['#17488c', '#ffffff'], ['#b3261e', '#fff4d6'], ['#0f6f66', '#ffffff'], ['#3a2a1c', '#f3d38a'], ['#1f6b3f', '#fdf6dc'], ['#f4ecd6', '#7a1f18'], ['#f2c230', '#2a1a10']];

const paper = (g: G, w: number, h: number, color = '#f4efdf'): void => { g.fillStyle = color; g.fillRect(0, 0, w, h); };
const lines = (g: G, x: number, y: number, w: number, n: number, gap: number, r: () => number, color = 'rgba(40,36,60,.55)'): void => { g.fillStyle = color; for (let i = 0; i < n; i++) g.fillRect(x, y + i * gap, w * (0.55 + r() * 0.45), 2); };
const hills = (sky: string, sun: string, far: string, near: string, field: string): Draw => (g, w, h, r) => {
  paper(g, w, h, sky);
  g.fillStyle = sun;
  g.beginPath(); g.arc(w * (0.25 + r() * 0.5), h * 0.36, h * 0.12, 0, 7); g.fill();
  for (const [c, y, a] of [[far, 0.52, 0.16], [near, 0.62, 0.1], [field, 0.74, 0.03]] as [string, number, number][]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (y - Math.abs(Math.sin(x / (w * 0.17) + a * 40)) * a)); g.lineTo(w, h); g.fill(); }
  g.fillStyle = 'rgba(40,70,40,.8)';
  for (let i = 0; i < 6; i++) { const x = r() * w; g.fillRect(x, h * 0.7, 3, h * 0.12); g.beginPath(); g.arc(x + 1, h * 0.69, h * 0.05, 0, 7); g.fill(); }
};
/** A real December 2026 page: the month began on a Tuesday. */
const calendar = (pic: Draw, tone: string): Draw => (g, w, h, r) => {
  paper(g, w, h, '#fbf7ea');
  g.save(); g.beginPath(); g.rect(6, 6, w - 12, h * 0.46); g.clip(); pic(g, w, h * 0.5, r); g.restore();
  write(g, 'दिसंबर 2026', w / 2, h * 0.53, h * 0.07, tone);
  for (let day = 1; day <= 31; day++) { const at = day + 1; write(g, String(day), (w * ((at % 7) + 0.6)) / 7.2, h * (0.63 + Math.floor(at / 7) * 0.075), h * 0.05, at % 7 ? '#2a2522' : '#b3261e'); }
};
const chart = (title: string, cells: string[], cols: number, ground: string, inks: string[]): Draw => (g, w, h) => {
  paper(g, w, h, ground);
  write(g, title, w / 2, h * 0.07, h * 0.075, '#3a1d16', w - 12);
  const rows = Math.ceil(cells.length / cols);
  cells.forEach((c, i) => {
    const [x, y, cw, ch] = [6 + ((i % cols) * (w - 12)) / cols, h * 0.13 + (Math.floor(i / cols) * h * 0.85) / rows, (w - 12) / cols, (h * 0.85) / rows];
    g.fillStyle = i % 2 ? '#ffffffa0' : '#ffffff50';
    g.fillRect(x + 1, y + 1, cw - 2, ch - 2);
    write(g, c, x + cw / 2, y + ch / 2, Math.min(ch * 0.62, cw * 0.62), inks[i % inks.length], cw - 3);
  });
};
const steps = (title: string, text: string[], tone: string): Draw => (g, w, h) => {
  paper(g, w, h, '#fbf8ee');
  g.fillStyle = tone;
  g.fillRect(0, 0, w, h * 0.16);
  write(g, title, w / 2, h * 0.085, h * 0.085, '#fff', w - 14);
  text.forEach((t, i) => { g.fillStyle = tone; g.beginPath(); g.arc(18, h * (0.26 + (i * 0.7) / text.length), 9, 0, 7); g.fill(); write(g, String(i + 1), 18, h * (0.26 + (i * 0.7) / text.length) + 1, 12, '#fff'); g.textAlign = 'left'; write(g, t, 34, h * (0.26 + (i * 0.7) / text.length), h * 0.055, '#2a2522', w - 42, 600); g.textAlign = 'center'; });
};
const notice = (head: string, tone = '#2a2522'): Draw => (g, w, h, r) => { paper(g, w, h, ['#f7f3e6', '#f1ead2', '#eef1ec'][Math.floor(r() * 3)]); write(g, head, w / 2, h * 0.12, h * 0.1, tone, w - 10); lines(g, 10, h * 0.24, w - 20, 9, h * 0.066, r); g.strokeStyle = '#7a3f8f'; g.lineWidth = 2; g.beginPath(); g.arc(w * 0.75, h * 0.88, h * 0.06, 0, 7); g.stroke(); };
const weave = (base: string, bands: string[], n: number): Draw => (g, w, h, r) => {
  paper(g, w, h, base);
  for (let i = 0; i < n; i++) { g.fillStyle = bands[i % bands.length]; g.fillRect(0, (h * i) / n + 2, w, (h / n) * 0.42); }
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.09)'; g.fillRect(r() * w, r() * h, 6, 1.5); }
};
const flowers = (base: string, petal: string, heart: string): Draw => (g, w, h) => {
  paper(g, w, h, base);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const [cx, cy] = [((x + (y % 2 ? 0.75 : 0.25)) * w) / 5, ((y + 0.5) * h) / 5]; g.fillStyle = petal; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + Math.cos(k * 1.05) * w * 0.035, cy + Math.sin(k * 1.05) * w * 0.035, w * 0.024, 0, 7); g.fill(); } g.fillStyle = heart; g.beginPath(); g.arc(cx, cy, w * 0.02, 0, 7); g.fill(); }
};
const slate = (rows: string[], color = '#22382f'): Draw => (g, w, h, r) => {
  paper(g, w, h, color);
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 30 + r() * 80, 8 + r() * 20); }
  rows.forEach((t, i) => write(g, t, w / 2, (h * (i + 0.7)) / (rows.length + 0.3), h * (rows.length > 3 ? 0.13 : 0.17), i ? '#eef2ea' : '#f6e08a', w - 24, 500));
};
const screen = (tone: string, kind: number): Draw => (g, w, h, r) => {
  paper(g, w, h, tone);
  g.fillStyle = '#ffffffd0';
  if (kind === 0) { g.fillRect(8, 8, w - 16, 12); for (let i = 0; i < 24; i++) g.fillRect(10 + (i % 4) * (w / 4.2), 30 + Math.floor(i / 4) * 13, w / 5, 7); }
  if (kind === 1) { g.fillRect(8, 8, w * 0.55, h - 16); g.fillStyle = '#2a4a7a'; for (let i = 0; i < 8; i++) g.fillRect(14, 16 + i * 11, w * (0.2 + r() * 0.28), 4); g.fillStyle = '#ffd873'; g.fillRect(w * 0.64, 14, w * 0.28, h * 0.4); }
  if (kind === 2) { g.strokeStyle = '#7dffb0'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < w; x += 4) g.lineTo(x, h * 0.5 - (x % 48 < 8 ? 30 * Math.sin((x % 48) / 1.4) : 0)); g.stroke(); }
};
const token = (n: string): Draw => (g, w, h) => { paper(g, w, h, '#1a0b0a'); write(g, 'टोकन', w * 0.2, h * 0.5, h * 0.3, '#ffb27a'); write(g, n, w * 0.66, h * 0.54, h * 0.8, '#ff4a34'); };

const ART: [string, number, number, Draw][] = [
  ...Object.entries(SIGNS).map(([k, [hi, en, t]]): [string, number, number, Draw] => [k, 224, 78, sign(hi, en, ...TONES[t])]),
  ['cal1', 128, 184, calendar(hills('#bcd9ea', '#fff3b8', '#7f9fb5', '#5f8f6a', '#a9b85a'), '#17488c')], ['cal2', 128, 184, calendar(flowers('#f6d8c4', '#c2352e', '#f2c230'), '#8c1d18')], ['cal3', 128, 184, calendar(hills('#f7c98a', '#ff9a4a', '#a86f7a', '#6d4a5a', '#4a5a3a'), '#1f6b3f')],
  ['paint1', 200, 136, hills('#f9d7a0', '#ff8a3a', '#b98a9a', '#7a5f7a', '#5a6f3a')], ['paint2', 200, 136, hills('#a9d3ea', '#ffffff', '#6f93b5', '#3f7a5a', '#8fb04a')], ['paint3', 200, 136, hills('#dfe6ea', '#f6e6a8', '#93a9ad', '#6f8a7a', '#c9b45a')],
  ['clock', 128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.46, 0, 7); g.fill(); g.strokeStyle = '#3a2a1c'; g.lineWidth = 7; g.stroke(); for (let i = 1; i <= 12; i++) write(g, String(i), w / 2 + Math.sin(i * 0.5236) * w * 0.34, w / 2 - Math.cos(i * 0.5236) * w * 0.34, 15, '#2a2522'); }],
  ['hindi', 184, 240, chart('वर्णमाला', [...'अआइईउऊएऐओऔकखगघचछजझटठडढणतथदधनपफबभमयरलवशषसह'], 6, '#ffe9b0', ['#b3261e', '#17488c', '#1f6b3f', '#7a3f8f'])],
  ['abc', 184, 240, chart('A B C', [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], 5, '#cfe8f5', ['#b3261e', '#17488c', '#d97a34', '#1f6b3f'])],
  ['tables', 184, 240, chart('पहाड़ा', Array.from({ length: 40 }, (_, i) => String(((i % 4) + 2) * (Math.floor(i / 4) + 1))), 4, '#e3f0cf', ['#2a2522', '#17488c'])],
  ['elements', 256, 170, chart('तत्व / Elements', 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn'.split(' '), 6, '#f7e3ea', ['#b3261e', '#17488c', '#1f6b3f', '#7a3f8f', '#d97a34'])],
  ['eyes', 128, 240, (g, w, h) => { paper(g, w, h, '#ffffff'); ['अ', 'च म', 'ट र प', 'न ग य ल', 'क स द व ह'].forEach((t, i) => write(g, t, w / 2, h * (0.17 + [0, 0.27, 0.46, 0.61, 0.73][i]), [66, 42, 29, 20, 14][i], '#111')); }],
  ['tooth', 160, 200, (g, w, h) => { steps('दाँतों की देखभाल', [], '#0f6f66')(g, w, h, Math.random); g.fillStyle = '#ffffff'; g.strokeStyle = '#0f6f66'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.28, h * 0.42); g.bezierCurveTo(w * 0.3, h * 0.25, w * 0.48, h * 0.35, w * 0.5, h * 0.37); g.bezierCurveTo(w * 0.52, h * 0.35, w * 0.7, h * 0.25, w * 0.72, h * 0.42); g.bezierCurveTo(w * 0.74, h * 0.6, w * 0.66, h * 0.86, w * 0.6, h * 0.86); g.bezierCurveTo(w * 0.56, h * 0.86, w * 0.56, h * 0.64, w * 0.5, h * 0.64); g.bezierCurveTo(w * 0.44, h * 0.64, w * 0.44, h * 0.86, w * 0.4, h * 0.86); g.bezierCurveTo(w * 0.34, h * 0.86, w * 0.26, h * 0.6, w * 0.28, h * 0.42); g.fill(); g.stroke(); }],
  ['hands', 160, 200, steps('हाथ धोएँ', ['साबुन लगाएँ', '20 सेकंड रगड़ें', 'साफ पानी से धोएँ', 'सुखाएँ'], '#17488c')], ['boil', 160, 200, steps('साफ पानी', ['पानी उबालें', 'ढककर रखें', 'साफ गिलास लें'], '#1f6b3f')], ['ors', 160, 200, steps('ORS घोल', ['1 लीटर साफ पानी', '1 पैकेट ORS', 'घोलकर पिएँ', '24 घंटे में खत्म करें'], '#b3261e')],
  ['lungs', 160, 200, (g, w, h) => { paper(g, w, h, '#f6e6d6'); write(g, 'श्वसन तंत्र', w / 2, h * 0.08, 18, '#7a1f18'); g.strokeStyle = '#8c5a4a'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h * 0.16); g.lineTo(w / 2, h * 0.42); g.lineTo(w * 0.36, h * 0.52); g.moveTo(w / 2, h * 0.42); g.lineTo(w * 0.64, h * 0.52); g.stroke(); g.fillStyle = '#d98a8a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * w * 0.21, h * 0.6, w * 0.15, h * 0.25, s * -0.15, 0, 7); g.fill(); } }],
  ['rates', 200, 160, (g, w, h) => { paper(g, w, h, '#17324f'); write(g, 'ब्याज दर / Interest', w / 2, 22, 19, '#ffd873'); [['बचत खाता', '3% सालाना'], ['रोज़ जुड़ता है', 'daily'], ['न्यूनतम', '₹0']].forEach(([a, b], i) => { write(g, a, w * 0.3, 60 + i * 34, 17, '#fff', w * 0.5); write(g, b, w * 0.76, 60 + i * 34, 17, '#9fe0c0', w * 0.44); }); }],
  ['rail', 200, 160, (g, w, h) => { paper(g, w, h, '#f2c230'); write(g, 'रेल दूरी / By rail', w / 2, 22, 20, '#1a1a1a'); [['गोड्डा GODA', '0 km'], ['हंसडीहा', '32 km'], ['दुमका', '73 km']].forEach(([a, b], i) => { write(g, a, w * 0.34, 62 + i * 34, 19, '#1a1a1a', w * 0.56); write(g, b, w * 0.8, 62 + i * 34, 19, '#7a1f18'); }); }],
  ['news', 200, 272, (g, w, h, r) => { paper(g, w, h, '#efe9da'); write(g, 'गोड्डा समाचार', w / 2, 22, 27, '#17120f'); g.fillStyle = '#17120f'; g.fillRect(8, 38, w - 16, 2); write(g, 'जिला बना: 17 मई 1983', w / 2, 56, 17, '#17120f', w - 16); g.save(); g.translate(10, 72); g.beginPath(); g.rect(0, 0, w - 20, 70); g.clip(); hills('#c9c5ba', '#eee', '#9a968a', '#7a766a', '#5a564a')(g, w - 20, 80, r); g.restore(); for (const x of [10, w / 2 + 4]) lines(g, x, 154, w / 2 - 16, 13, 8.5, r); }],
  ['form', 128, 176, (g, w, h, r) => { paper(g, w, h, '#fbf8ee'); write(g, 'आवेदन पत्र', w / 2, 16, 17, '#17488c'); for (let i = 0; i < 9; i++) { g.strokeStyle = '#8a93a5'; g.strokeRect(10, 32 + i * 14, w - 20, 11); } lines(g, 14, 38, w * 0.5, 5, 14, r, '#17488c'); }],
  ['book', 128, 88, (g, w, h, r) => { paper(g, w, h, '#f6f1de'); g.fillStyle = '#b9b09a'; g.fillRect(w / 2 - 1, 0, 2, h); for (const x of [6, w / 2 + 6]) lines(g, x, 9, w / 2 - 14, 11, 7, r); }],
  ['ledger', 128, 88, (g, w, h, r) => { paper(g, w, h, '#efe8c8'); g.fillStyle = '#c2352e'; for (const x of [18, w / 2, w - 26]) g.fillRect(x, 0, 1.5, h); lines(g, 24, 8, w / 2 - 32, 12, 6.4, r, '#1f3f8f'); lines(g, w / 2 + 6, 8, w / 2 - 36, 8, 6.4, r, '#1f3f8f'); }],
  ['notice1', 112, 150, notice('सूचना', '#b3261e')], ['notice2', 112, 150, notice('आवश्यक सूचना')], ['notice3', 112, 150, notice('कार्यालय आदेश', '#17488c')], ['notice4', 112, 150, notice('समय सारणी', '#1f6b3f')], ['notice5', 112, 150, notice('शुल्क सूची')],
  ['award', 168, 124, (g, w, h) => { paper(g, w, h, '#fbf3d8'); g.strokeStyle = '#b58a2a'; g.lineWidth = 6; g.strokeRect(7, 7, w - 14, h - 14); write(g, 'प्रमाण पत्र', w / 2, 34, 22, '#7a1f18'); g.fillStyle = '#8a7f6a'; for (let i = 0; i < 3; i++) g.fillRect(w * 0.2, 54 + i * 11, w * 0.6, 2); g.fillStyle = '#c2352e'; g.beginPath(); g.arc(w * 0.78, h * 0.76, 11, 0, 7); g.fill(); }],
  ['slate1', 340, 150, slate(['आज का पाठ', '12 × 8 = 96', '144 ÷ 12 = 12'])], ['slate2', 340, 150, slate(['हमारा जिला: गोड्डा', 'स्थापना: 17 मई 1983', 'राज्य: झारखंड', 'राजधानी: रांची'])], ['slate3', 340, 150, slate(['प्रकाश संश्लेषण', '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂'], '#1d2b33')], ['slate4', 340, 150, slate(['Good morning, children', 'This is a train.', 'It goes to Dumka.'])], ['slate5', 340, 150, slate(['कला: आज चित्र बनाएँ', '△  ○  □'], '#1f3a2c')],
  ['pc1', 160, 104, screen('#1f4f8f', 0)], ['pc2', 160, 104, screen('#2a6b5a', 1)], ['pc3', 160, 104, screen('#07140f', 2)], ['pc4', 160, 104, screen('#5a2f6b', 1)],
  ['tv', 208, 120, (g, w, h, r) => { hills('#7fb5e0', '#fff3b8', '#5f8fb5', '#3f7a4a', '#a9c45a')(g, w, h, r); g.fillStyle = '#b3261e'; g.fillRect(0, h - 26, w, 26); write(g, 'मौसम: सुबह घना कोहरा', w / 2, h - 12, 15, '#fff'); }],
  ['token07', 176, 70, token('07')], ['token24', 176, 70, token('24')], ['token63', 176, 70, token('63')], ['score', 200, 96, (g, w, h) => { paper(g, w, h, '#101418'); write(g, 'लाल / Red', w * 0.27, 18, 15, '#ff9a8a'); write(g, 'नीला / Blue', w * 0.73, 18, 15, '#9ac4ff'); write(g, '19', w * 0.27, h * 0.64, 52, '#ff5a44'); write(g, '19', w * 0.73, h * 0.64, 52, '#5aa0ff'); write(g, ':', w / 2, h * 0.6, 40, '#ffffff'); }],
  ['keys', 208, 136, (g, w, h) => { paper(g, w, h, '#5b3a22'); for (let i = 0; i < 18; i++) { const [x, y] = [20 + (i % 6) * 34, 24 + Math.floor(i / 6) * 42]; g.fillStyle = '#f3d38a'; g.fillRect(x - 12, y - 14, 24, 13); write(g, String(101 + (i % 6) + Math.floor(i / 6) * 100), x, y - 7, 10, '#2a1a10'); if (i % 4 !== 1) { g.strokeStyle = '#d8d2c0'; g.lineWidth = 2; g.beginPath(); g.arc(x, y + 5, 4, 0, 7); g.moveTo(x, y + 9); g.lineTo(x, y + 20); g.stroke(); } } }],
  ['dari1', 200, 120, weave('#8f2f3a', ['#e0b23c', '#2f4a6b', '#e8dcc4'], 11)], ['dari2', 200, 120, weave('#2f5f6f', ['#e8dcc4', '#c9542f'], 9)], ['dari3', 200, 120, weave('#4a6a3a', ['#e0b23c', '#7a2f3a', '#efe6cf'], 13)], ['chatai', 160, 96, weave('#c9a96a', ['#b98f4e', '#d9bd84'], 24)],
  ['sheet1', 128, 128, flowers('#dfe9f2', '#5b7fb0', '#f2c230')], ['sheet2', 128, 128, flowers('#f6dfe0', '#c2556a', '#7a1f3a')], ['sheet3', 128, 128, weave('#dfe6d2', ['#6f8f5a', '#c9a24a'], 8)], ['sheet4', 128, 128, flowers('#efe3c4', '#a8542f', '#3f7d55')],
  ['rug', 200, 136, (g, w, h) => { paper(g, w, h, '#6d1f2a'); for (const [i, c] of [[6, '#d9a92f'], [14, '#1f3f5a'], [24, '#e8d6b0'], [34, '#6d1f2a']] as [number, string][]) { g.strokeStyle = c; g.lineWidth = 6; g.strokeRect(i, i, w - i * 2, h - i * 2); } g.fillStyle = '#d9a92f'; for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(w / 2 + Math.cos(k * 0.785) * 20, h / 2 + Math.sin(k * 0.785) * 14, 10, 5, k * 0.785, 0, 7); g.fill(); } }],
  ['prayer', 96, 160, (g, w, h) => { paper(g, w, h, '#1f5b43'); g.strokeStyle = '#e0c06a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#e9dcb0'; g.beginPath(); g.moveTo(20, h - 18); g.lineTo(20, 58); g.quadraticCurveTo(w / 2, 4, w - 20, 58); g.lineTo(w - 20, h - 18); g.fill(); g.fillStyle = '#2f7a5a'; g.beginPath(); g.moveTo(28, h - 24); g.lineTo(28, 62); g.quadraticCurveTo(w / 2, 20, w - 28, 62); g.lineTo(w - 28, h - 24); g.fill(); }],
  ['times', 240, 150, (g, w, h) => { paper(g, w, h, '#123c30'); write(g, 'नमाज़ के वक़्त', w / 2, 24, 22, '#ffe9a8'); ['फ़ज्र', 'ज़ुहर', 'अस्र', 'मग़रिब', 'इशा'].forEach((t, i) => { const x = 26 + i * 47; g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(x, 80, 20, 0, 7); g.fill(); g.strokeStyle = '#123c30'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 80); g.lineTo(x + Math.cos(i * 1.9) * 9, 80 + Math.sin(i * 1.9) * 9); g.moveTo(x, 80); g.lineTo(x, 65); g.stroke(); write(g, t, x, 122, 16, '#fff', 44); }); }],
  ['mandala', 160, 160, (g, w) => { g.clearRect(0, 0, w, w); for (let ring = 5; ring > 0; ring--) for (let k = 0; k < ring * 6; k++) { const a = (k / (ring * 6)) * 6.283; g.fillStyle = ['#e0b23c', '#c2352e', '#ffffff', '#d97a34', '#3f7d55'][ring - 1]; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * ring * 14, w / 2 + Math.sin(a) * ring * 14, 8, 4.5, a, 0, 7); g.fill(); } }],
  ['jali', 128, 128, (g, w) => { paper(g, w, w, '#e9dfc8'); g.fillStyle = '#4a3a2a'; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(13 + x * 25.6 + Math.cos(k * 1.57) * 6, 13 + y * 25.6 + Math.sin(k * 1.57) * 6, 5, 3, k * 1.57, 0, 7); g.fill(); } }],
  ['glass1', 96, 192, (g, w, h, r) => { paper(g, w, h, '#2a2320'); for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#e0483a', '#f2c230', '#3f8fd0', '#4aa86a', '#f6ecd0', '#8a5ad0'][Math.floor(r() * 6)]; g.beginPath(); g.moveTo(x * 24 + 12, y * 21 + 3); g.lineTo(x * 24 + 22, y * 21 + 12); g.lineTo(x * 24 + 12, y * 21 + 21); g.lineTo(x * 24 + 2, y * 21 + 12); g.fill(); } }],
  ['curtain1', 96, 160, (g, w, h) => { for (let x = 0; x < w; x += 12) { g.fillStyle = x % 24 ? '#a3262c' : '#c2352e'; g.fillRect(x, 0, 12, h); } g.fillStyle = '#e0b23c'; g.fillRect(0, h - 14, w, 8); g.fillRect(0, 6, w, 5); }],
  ['curtain2', 96, 160, (g, w, h) => { for (let x = 0; x < w; x += 12) { g.fillStyle = x % 24 ? '#d98a1f' : '#eba83a'; g.fillRect(x, 0, 12, h); } g.fillStyle = '#b3261e'; g.fillRect(0, h - 16, w, 10); }],
  ['curtain3', 96, 160, (g, w, h, r) => { flowers('#d5e2dc', '#5f8f7a', '#c9542f')(g, w, h, r); g.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 7, h); }],
  ['stain', 160, 120, (g, w, h, r) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(96,78,50,${0.02 + r() * 0.05})`; g.beginPath(); g.ellipse(w * (0.25 + r() * 0.5), h * (0.25 + r() * 0.45), 8 + r() * 30, 6 + r() * 22, 0, 0, 7); g.fill(); } }],
  ['peel', 160, 120, (g, w, h, r) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${150 + r() * 40},${140 + r() * 30},120,.55)`; g.beginPath(); const [x, y] = [w * (0.2 + r() * 0.6), h * (0.2 + r() * 0.6)]; for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k * 0.7) * (6 + r() * 16), y + Math.sin(k * 0.7) * (5 + r() * 11)); g.fill(); } }],
];

let atlas: THREE.CanvasTexture | null = null;
/** Draws every print once, including a wall map of the town made from its real streets. */
export function drawPrints(world: World): void {
  if (atlas) return;
  const [c, g] = canvas(S, S);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const map: Draw = (q, w, h) => {
    paper(q, w, h, '#f3ead0');
    const k = 0.052;
    q.save();
    q.beginPath(); q.rect(6, 26, w - 12, h - 32); q.clip();
    q.translate(w / 2, h / 2 + 10);
    q.lineCap = 'round';
    const draw = (p: number[]): void => { q.beginPath(); for (let i = 0; i < p.length; i += 2) q.lineTo(p[i] * k, p[i + 1] * k); };
    q.fillStyle = '#9cc3d0';
    for (const pond of world.raw.water) { draw(pond.pts); q.fill(); }
    for (const road of world.raw.roads) { if (Math.abs(road.pts[0]) > 2700 || Math.abs(road.pts[1]) > 2700) continue; q.strokeStyle = road.w >= 7 ? '#c2352e' : '#8a7a5a'; q.lineWidth = road.w >= 7 ? 1.8 : 0.5; draw(road.pts); q.stroke(); }
    q.strokeStyle = '#17120f'; q.lineWidth = 1.6;
    for (const rail of world.raw.rails) { draw(rail.pts); q.stroke(); }
    q.restore();
    write(q, 'गोड्डा शहर का नक्शा', w / 2, 14, 17, '#7a1f18');
  };
  const all: [string, number, number, Draw][] = [...ART, ['map', 256, 256, map]];
  let [x, y, row] = [3, 3, 0];
  for (const [name, w, h, draw] of all.sort((a, b) => b[2] - a[2])) {
    if (x + w + 6 > S) [x, y, row] = [3, y + row + 6, 0];
    if (y + h > S) { console.warn('prints: no space for', name); break; }
    g.save();
    g.translate(x, y);
    g.beginPath(); g.rect(0, 0, w, h); g.clip();
    draw(g, w, h, rng(name.length * 131 + name.charCodeAt(0) * 7 + name.charCodeAt(name.length - 1)));
    g.restore();
    spots.set(name, [x, y, w, h]);
    x += w + 6;
    row = Math.max(row, h);
  }
  atlas = texture(c, false);
  inkPaint.map = litPaint.map = atlas;
}
/** Height over width of a print. */
export const ratio = (name: string): number => { const s = spots.get(name); return s ? s[3] / s[2] : 1; };
/** A flat piece showing one print, facing +z, w metres wide. */
export function cut(name: string, w: number, h = w * ratio(name)): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h);
  const [x, y, pw, ph] = spots.get(name) ?? [0, 0, 1, 1];
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (pw - 2)) / S, 1 - (y + 1 + (1 - uv.getY(i)) * (ph - 2)) / S);
  return g;
}
export const has = (name: string): boolean => spots.has(name);
