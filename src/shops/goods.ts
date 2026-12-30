import * as THREE from 'three';
import type { Look } from '../models';
import type { Choice, Play, Thing } from '../play';
import { handful, lookOf } from './looks';
import { Stock } from './stock';

type Draw = (s: Stock, c: string) => void;
/** Small models of things people carry, drawn from the bottom up around the origin. */
const SHAPES = {
  pack: (s, c) => { s.box(0.15, 0.21, 0.07, c, 0, 0.1, 0).box(0.11, 0.07, 0.075, '#f4ecd6', 0, 0.12, 0).box(0.15, 0.02, 0.03, c, 0, 0.215, 0); },
  bottle: (s, c) => { s.rod(0.042, 0.2, c, 0, 0.1, 0, 8).rod(0.018, 0.06, '#d8c04a', 0, 0.23, 0, 6).rod(0.044, 0.07, '#f4ecd6', 0, 0.1, 0, 8); },
  sack: (s, c) => { s.box(0.26, 0.34, 0.16, c, 0, 0.17, 0).box(0.1, 0.06, 0.08, c, 0, 0.37, 0).box(0.16, 0.12, 0.165, '#b8402f', 0, 0.18, 0); },
  packet: (s, c) => { s.box(0.13, 0.15, 0.09, c, 0, 0.075, 0).rod(0.004, 0.1, '#8a6a3a', 0, 0.155, 0, 4, 1, 0, Math.PI / 2); },
  box: (s, c) => { s.box(0.2, 0.09, 0.14, c, 0, 0.045, 0).box(0.21, 0.025, 0.15, '#f1e6c8', 0, 0.09, 0); },
  sweet: (s, c) => { s.box(0.2, 0.06, 0.2, '#d9452f', 0, 0.03, 0); for (let i = 0; i < 9; i++) s.ball(0.03, c, (i % 3) * 0.058 - 0.058, 0.07, Math.floor(i / 3) * 0.058 - 0.058); },
  leaf: (s, c) => { s.rod(0.09, 0.03, '#6f7a3c', 0, 0.015, 0, 8, 1.25); for (let i = 0; i < 4; i++) s.ball(0.04, c, (i % 2) * 0.07 - 0.035, 0.05, Math.floor(i / 2) * 0.07 - 0.035, 0.8); },
  glass: (s, c) => { s.rod(0.03, 0.09, '#dfe9ea', 0, 0.045, 0, 8, 1.2).rod(0.031, 0.06, c, 0, 0.04, 0, 8, 1.15); },
  cup: (s, c) => { s.rod(0.032, 0.07, '#b5643c', 0, 0.035, 0, 8, 1.4).rod(0.038, 0.008, c, 0, 0.068, 0, 8); },
  plate: (s, c) => { s.rod(0.15, 0.015, '#d3d8da', 0, 0.01, 0, 14, 1.1).ball(0.05, '#f3efe2', -0.05, 0.03, 0, 0.6).ball(0.035, c, 0.06, 0.03, 0.03, 0.6).ball(0.035, '#4f7a35', 0.05, 0.03, -0.06, 0.6).rod(0.06, 0.012, '#d9b27a', -0.03, 0.03, 0.09, 10); },
  cone: (s, c) => { s.rod(0.05, 0.16, '#e6dcc0', 0, 0.08, 0, 8, 1, Math.PI).ball(0.045, c, 0, 0.16, 0, 0.6); },
  cloth: (s, c) => { s.box(0.28, 0.035, 0.34, c, 0, 0.018, 0).box(0.27, 0.035, 0.33, c, 0, 0.055, 0.004).box(0.06, 0.004, 0.335, '#e8c65a', 0.09, 0.075, 0); },
  shirt: (s, c) => { s.box(0.26, 0.04, 0.34, c, 0, 0.02, 0).box(0.12, 0.02, 0.06, c, 0, 0.05, -0.13).box(0.012, 0.004, 0.2, '#f4ecd6', 0, 0.042, 0.02); },
  shoes: (s, c) => { for (const x of [-0.055, 0.055]) s.box(0.085, 0.05, 0.25, c, x, 0.035, 0).box(0.08, 0.06, 0.12, c, x, 0.08, 0.05).box(0.09, 0.018, 0.26, '#efe9dc', x, 0.009, 0); },
  phone: (s, c) => { s.box(0.08, 0.16, 0.012, c, 0, 0.08, 0).box(0.07, 0.145, 0.004, '#9fd0ea', 0, 0.08, -0.008); },
  chain: (s, c) => { s.box(0.16, 0.03, 0.12, '#7a1f33', 0, 0.015, 0); for (let i = 0; i < 9; i++) s.ball(0.009, c, Math.cos((i / 9) * 6.28) * 0.05, 0.036, Math.sin((i / 9) * 6.28) * 0.038); },
  tool: (s, c) => { s.box(0.03, 0.26, 0.03, '#8a5a32', 0, 0.13, 0).box(0.13, 0.045, 0.04, c, 0, 0.27, 0); },
  can: (s, c) => { s.rod(0.085, 0.18, c, 0, 0.09, 0, 12).rod(0.088, 0.012, '#c9ced1', 0, 0.185, 0, 12).box(0.12, 0.08, 0.172, '#f4ecd6', 0, 0.09, 0); },
  book: (s, c) => { s.box(0.17, 0.035, 0.23, c, 0, 0.018, 0).box(0.16, 0.026, 0.225, '#f6f0df', 0.008, 0.018, 0).box(0.17, 0.006, 0.23, c, 0, 0.038, 0); },
  pot: (s, c) => { s.rod(0.1, 0.13, c, 0, 0.065, 0, 12, 1.1).rod(0.12, 0.012, c, 0, 0.135, 0, 12); },
  lamp: (s, c) => { s.rod(0.075, 0.02, c, 0, 0.01, 0, 12).rod(0.018, 0.16, c, 0, 0.1, 0, 8).rod(0.05, 0.03, c, 0, 0.19, 0, 10, 1.5).ball(0.014, '#ffcf5a', 0.05, 0.22, 0, 1.8); },
  clock: (s, c) => { s.rod(0.14, 0.03, c, 0, 0.15, 0, 18, 1, Math.PI / 2).rod(0.12, 0.032, '#f8f5ea', 0, 0.15, 0, 18, 1, Math.PI / 2).box(0.01, 0.08, 0.034, '#222222', 0, 0.185, -0.002).box(0.06, 0.01, 0.034, '#222222', 0.025, 0.15, -0.002); },
  frame: (s, c) => { s.box(0.26, 0.32, 0.02, c, 0, 0.16, 0).box(0.2, 0.26, 0.022, '#bcd6e2', 0, 0.16, 0).box(0.05, 0.07, 0.024, '#1f5b43', 0, 0.075, 0).box(0.045, 0.06, 0.024, '#f3efe6', 0, 0.14, 0).box(0.04, 0.07, 0.024, '#cf5a34', 0, 0.205, 0); },
  toy: (s, c) => { s.box(0.1, 0.06, 0.2, c, 0, 0.06, 0).box(0.08, 0.05, 0.1, '#f0d04a', 0, 0.11, 0.01); for (const x of [-0.05, 0.05]) for (const z of [-0.06, 0.06]) s.rod(0.028, 0.02, '#1d1d1f', x, 0.028, z, 8, 1, 0, Math.PI / 2); },
  loaf: (s, c) => { s.box(0.12, 0.1, 0.24, c, 0, 0.05, 0).box(0.1, 0.05, 0.23, '#a8642f', 0, 0.105, 0); },
  bag: (s, c) => { s.box(0.24, 0.22, 0.09, c, 0, 0.11, 0).box(0.02, 0.12, 0.02, c, -0.07, 0.27, 0).box(0.02, 0.12, 0.02, c, 0.07, 0.27, 0).box(0.16, 0.02, 0.02, c, 0, 0.33, 0); },
  fruit: (s, c) => { s.box(0.2, 0.12, 0.13, '#e9e4d2', 0, 0.06, 0); for (let i = 0; i < 5; i++) s.ball(0.042, c, (i % 3) * 0.06 - 0.06, 0.13, i > 2 ? 0.03 : -0.02); },
  greens: (s, c) => { s.rod(0.03, 0.1, '#d9d4b0', 0, 0.05, 0, 6); for (let i = 0; i < 6; i++) s.box(0.05, 0.16, 0.02, c, Math.cos(i) * 0.04, 0.16, Math.sin(i) * 0.04, i, 0.3); },
  key: (s, c) => { s.rod(0.03, 0.012, c, 0, 0.09, 0, 10, 1, Math.PI / 2).box(0.012, 0.09, 0.012, '#c9ced1', 0, 0.03, 0).box(0.03, 0.05, 0.02, '#c8362c', 0.02, 0.13, 0); },
  bulb: (s, c) => { s.ball(0.05, c, 0, 0.12, 0).rod(0.026, 0.05, '#b9bcc0', 0, 0.06, 0, 8); },
  radio: (s, c) => { s.box(0.22, 0.13, 0.07, c, 0, 0.065, 0).rod(0.045, 0.075, '#1d1d1f', -0.05, 0.065, 0, 10, 1, Math.PI / 2).box(0.08, 0.03, 0.075, '#f0d04a', 0.055, 0.09, 0).rod(0.003, 0.18, '#c9ced1', 0.09, 0.2, 0, 4, 1, 0, -0.4); },
  mouse: (s, c) => { s.ball(0.05, c, 0, 0.022, 0, 0.45, 0.62).box(0.008, 0.012, 0.02, '#c9ced1', 0, 0.045, -0.025); for (let i = 0; i < 5; i++) s.box(0.006, 0.006, 0.03, '#23262a', Math.sin(i) * 0.012, 0.012, -0.06 - i * 0.027, Math.cos(i) * 0.4); },
  keys: (s, c) => { s.box(0.36, 0.02, 0.13, c, 0, 0.01, 0); for (let i = 0; i < 3; i++) s.box(0.32, 0.006, 0.024, '#7d8791', 0, 0.022, -0.036 + i * 0.036); },
  laptop: (s, c) => { s.box(0.32, 0.016, 0.22, c, 0, 0.008, 0).box(0.28, 0.004, 0.1, '#23262a', 0, 0.017, -0.03).box(0.32, 0.21, 0.01, c, 0, 0.11, 0.13, 0, 0.24).box(0.29, 0.18, 0.013, '#5fa8e0', 0, 0.112, 0.13, 0, 0.24); },
  balloon: (s, c) => { s.ball(0.13, c, 0, 0.62, 0, 1.2).rod(0.003, 0.5, '#e8e2d2', 0, 0.25, 0, 4); },
} satisfies Record<string, Draw>;
export type Shape = keyof typeof SHAPES;

export interface Good extends Thing { id: string; price: number; shape: Shape; color: string }
export const GOODS = new Map<string, Good>();
type Row = [id: string, hi: string, en: string, price: number, shape: Shape, color: string, energy?: number];
const enter = (kind: Thing['kind'], rows: Row[]): void => { for (const [id, hi, en, price, shape, color, energy] of rows) GOODS.set(`s.${id}`, { id: `s.${id}`, hi, en, price, shape, color, kind, ...(energy ? { energy } : {}) }); };

enter('food', [
  ['rice', 'चावल 5 किलो', 'Rice, 5 kg', 260, 'sack', '#e6dcc0'], ['atta', 'आटा 5 किलो', 'Flour, 5 kg', 215, 'sack', '#d9b98a'], ['dal', 'अरहर दाल 1 किलो', 'Pigeon peas, 1 kg', 148, 'packet', '#d8a03a'], ['oil', 'सरसों तेल 1 लीटर', 'Mustard oil, 1 litre', 182, 'bottle', '#d99a1e'],
  ['sugar', 'चीनी 1 किलो', 'Sugar, 1 kg', 46, 'packet', '#f3f0e6'], ['tea', 'चाय पत्ती 250 ग्राम', 'Tea leaves, 250 g', 78, 'pack', '#7a2f22'], ['biscuit', 'बिस्कुट', 'Biscuits', 10, 'pack', '#e2a72e', 8], ['sattu', 'सत्तू 500 ग्राम', 'Sattu flour, 500 g', 70, 'packet', '#c9a766', 22], ['namkeen', 'नमकीन', 'Salty mix', 20, 'pack', '#c8362c', 9], ['gur', 'गुड़ 1 किलो', 'Jaggery, 1 kg', 60, 'packet', '#8a5426', 20],
  ['jalebi', 'जलेबी 250 ग्राम', 'Jalebi, 250 g', 40, 'leaf', '#e8821e', 22], ['peda', 'पेड़ा 250 ग्राम', 'Peda, 250 g', 100, 'sweet', '#e2c08a', 22], ['rasgulla', 'रसगुल्ला, 4', 'Rasgulla, 4 pieces', 48, 'leaf', '#f6f1e4', 20], ['laddu', 'बूंदी लड्डू 250 ग्राम', 'Boondi laddu, 250 g', 60, 'sweet', '#e8a02a', 22], ['tilkut', 'तिलकुट 250 ग्राम', 'Tilkut (sesame), 250 g', 90, 'sweet', '#dfcfa8', 24], ['barfi', 'काजू बर्फी 250 ग्राम', 'Cashew barfi, 250 g', 240, 'box', '#e6e2d6', 24], ['dahi', 'दही, एक कुल्हड़', 'Curd in a clay cup', 25, 'cup', '#f7f4ea', 14],
  ['chai', 'चाय, कुल्हड़ में', 'Tea in a clay cup', 10, 'cup', '#a8683a', 9], ['adrak', 'अदरक वाली स्पेशल चाय', 'Special ginger tea', 15, 'glass', '#9a5a2e', 12], ['samosa', 'समोसा, 2', 'Samosa, 2 pieces', 16, 'leaf', '#c98a3a', 18], ['pakora', 'प्याज़ पकौड़ी', 'Onion fritters', 20, 'leaf', '#b56f28', 16], ['bread', 'ब्रेड पकौड़ा', 'Bread fritter', 15, 'leaf', '#d09a4a', 15], ['litti', 'लिट्टी चोखा', 'Litti with chokha', 40, 'plate', '#8a4a2c', 38], ['thali', 'सादा थाली', 'Plain thali', 70, 'plate', '#d8a03a', 55], ['machh', 'मछली भात', 'Fish and rice', 110, 'plate', '#b8502f', 60], ['egg', 'अंडा करी, रोटी', 'Egg curry with roti', 80, 'plate', '#c8702c', 50], ['dhuska', 'धुस्का, घुगनी', 'Dhuska with chickpeas', 35, 'plate', '#c9a03a', 32],
  ['dosa', 'मसाला डोसा', 'Masala dosa', 90, 'plate', '#d9a050', 45], ['chow', 'चाउमीन', 'Noodles', 60, 'plate', '#c98a3a', 34], ['pizza', 'पिज़्ज़ा', 'Pizza', 149, 'plate', '#d9552f', 45], ['waffle', 'वॉफ़ल', 'Waffle', 110, 'box', '#c98a4a', 26], ['paneer', 'पनीर मसाला, नान', 'Paneer masala with naan', 180, 'plate', '#d9752f', 58], ['coffee', 'कॉफ़ी', 'Coffee', 30, 'cup', '#7a4a2a', 12],
  ['loaf', 'ब्रेड', 'Loaf of bread', 45, 'loaf', '#c98f4a', 22], ['patty', 'वेज पैटीज़', 'Vegetable patty', 20, 'leaf', '#d8a452', 16], ['cake', 'केक, आधा किलो', 'Cake, half a kilo', 280, 'box', '#e8b0b8', 40], ['pastry', 'पेस्ट्री', 'Pastry', 40, 'box', '#8a5a3a', 16], ['cookie', 'नानखटाई', 'Nankhatai cookies', 60, 'sweet', '#dcb06a', 18], ['toast', 'टोस्ट पैकेट', 'Rusk toast', 40, 'pack', '#c98a3a', 14],
  ['besan', 'बेसन 1 किलो', 'Gram flour, 1 kg', 105, 'packet', '#e0b850'], ['chokar', 'दलिया 1 किलो', 'Cracked wheat, 1 kg', 55, 'packet', '#c9a06a'], ['makka', 'मकई का आटा 1 किलो', 'Maize flour, 1 kg', 48, 'packet', '#e6c25a'], ['milk', 'दूध 1 लीटर', 'Milk, 1 litre', 56, 'bottle', '#f7f4ec', 20], ['paneerb', 'पनीर 200 ग्राम', 'Paneer, 200 g', 80, 'packet', '#f5f0e2', 18],
  ['aloo', 'आलू 1 किलो', 'Potatoes, 1 kg', 24, 'fruit', '#b08a56'], ['pyaz', 'प्याज़ 1 किलो', 'Onions, 1 kg', 36, 'fruit', '#a8485a'], ['tamatar', 'टमाटर 1 किलो', 'Tomatoes, 1 kg', 30, 'fruit', '#cf3a26', 6], ['gobhi', 'फूलगोभी', 'Cauliflower', 20, 'fruit', '#f0ead2'], ['palak', 'पालक साग', 'Spinach', 15, 'greens', '#3f7a34'], ['baingan', 'बैंगन 1 किलो', 'Aubergines, 1 kg', 32, 'fruit', '#4a2350'], ['matar', 'हरी मटर 1 किलो', 'Green peas, 1 kg', 50, 'fruit', '#5f9a3a', 8], ['mooli', 'मूली', 'White radish', 10, 'greens', '#5a8a3a', 4],
  ['kela', 'केला, एक दर्जन', 'Bananas, a dozen', 50, 'fruit', '#e6c22e', 24], ['seb', 'सेब 1 किलो', 'Apples, 1 kg', 160, 'fruit', '#c0302a', 24], ['santra', 'संतरा 1 किलो', 'Oranges, 1 kg', 70, 'fruit', '#e8851e', 22], ['amrud', 'अमरूद 1 किलो', 'Guavas, 1 kg', 45, 'fruit', '#a8c060', 20], ['papita', 'पपीता', 'Papaya', 40, 'fruit', '#e09a3a', 20],
  ['golgappa', 'गोलगप्पा, 6', 'Golgappa, 6 pieces', 20, 'leaf', '#d8a452', 12], ['chaat', 'चाट', 'Chaat', 40, 'leaf', '#c8702c', 18], ['peanut', 'भुनी मूंगफली', 'Roasted peanuts', 20, 'cone', '#b98a56', 14], ['chana', 'भुना चना', 'Roasted chickpeas', 15, 'cone', '#c9a03a', 12], ['paan', 'मीठा पान', 'Sweet paan', 15, 'leaf', '#3f8a3c', 4], ['toffee', 'टॉफ़ी, 5', 'Toffees, 5', 5, 'pack', '#d14f7c', 3],
]);
enter('gadget', [
  ['soap', 'नहाने का साबुन', 'Bath soap', 38, 'box', '#e06a8a'], ['match', 'माचिस', 'Matches', 2, 'box', '#c8362c'], ['agar', 'अगरबत्ती', 'Incense sticks', 20, 'pack', '#8c3f86'],
  ['phone1', 'कीपैड फ़ोन', 'Keypad phone', 1450, 'phone', '#23262a'], ['phone2', 'स्मार्टफ़ोन 5G', '5G smartphone', 11999, 'phone', '#2d4a78'], ['charger', 'चार्जर', 'Charger', 249, 'box', '#f4f1ea'], ['ear', 'ईयरफ़ोन', 'Earphones', 199, 'pack', '#1f8f95'], ['cover', 'मोबाइल कवर', 'Phone cover', 99, 'phone', '#d14f7c'], ['glass', 'टेम्पर्ड ग्लास', 'Screen guard', 80, 'box', '#c9e2ea'], ['power', 'पावर बैंक', 'Power bank', 899, 'box', '#3a3f4a'],
  ['tablet', 'सिरदर्द की गोली', 'Headache tablets', 18, 'box', '#f4f1ea'], ['syrup', 'खाँसी का सिरप', 'Cough syrup', 95, 'bottle', '#8a3a2c'], ['balm', 'बाम', 'Pain balm', 48, 'box', '#3f8a52'], ['ors', 'ओआरएस घोल', 'Rehydration salts', 22, 'pack', '#d9652a'], ['bandage', 'पट्टी और रूई', 'Bandage and cotton', 35, 'pack', '#f4f1ea'], ['mask', 'मास्क, 5', 'Face masks, 5', 25, 'pack', '#9fd0ea'], ['chyawan', 'च्यवनप्राश', 'Chyawanprash tonic', 199, 'can', '#7a3a22'],
  ['hammer', 'हथौड़ी', 'Hammer', 180, 'tool', '#4b4f52'], ['paint', 'पेंट 1 लीटर', 'Paint, 1 litre', 340, 'can', '#2d6aa8'], ['paint2', 'गेरुआ पेंट 1 लीटर', 'Red oxide paint, 1 litre', 210, 'can', '#a8402c'], ['nails', 'कील 500 ग्राम', 'Nails, 500 g', 60, 'packet', '#8d9296'], ['lock', 'ताला', 'Padlock', 160, 'box', '#c9a24a'], ['tap', 'नल', 'Water tap', 220, 'tool', '#c3c8cb'], ['rope', 'रस्सी 10 मीटर', 'Rope, 10 m', 75, 'pot', '#c9a766'], ['khurpi', 'खुरपी', 'Hand hoe', 90, 'tool', '#5f666a'],
  ['pen', 'कलम, 5', 'Pens, 5', 50, 'box', '#2d6aa8'], ['copy', 'कॉपी 200 पेज', 'Exercise book, 200 pages', 60, 'book', '#d9652a'], ['colour', 'रंग पेंसिल', 'Colour pencils', 85, 'box', '#f0d04a'], ['bagb', 'स्कूल बैग', 'School bag', 480, 'bag', '#2d4a78'], ['umbrella', 'छाता', 'Umbrella', 260, 'tool', '#1d1d1f'],
  ['bell', 'साइकिल घंटी', 'Bicycle bell', 70, 'bulb', '#c3c8cb'], ['pump', 'हवा पंप', 'Air pump', 320, 'tool', '#c8362c'], ['patch', 'पंचर किट', 'Puncture kit', 65, 'box', '#3f8a52'], ['cyclelock', 'साइकिल ताला', 'Bicycle lock', 140, 'box', '#23262a'], ['saddle', 'नई सीट', 'New saddle', 350, 'loaf', '#3a2a24'], ['tube', 'नया ट्यूब', 'New inner tube', 190, 'pot', '#23262a'],
  ['bulb', 'एलईडी बल्ब', 'LED bulb', 80, 'bulb', '#fdfbf0'], ['radio', 'रेडियो', 'Radio', 750, 'radio', '#a8283a'], ['iron', 'इस्त्री', 'Clothes iron', 640, 'tool', '#2d6aa8'], ['torch', 'टॉर्च', 'Torch', 190, 'tool', '#f0d04a'], ['heater', 'रूम हीटर', 'Room heater', 1150, 'radio', '#d9652a'], ['tv', 'एलईडी टीवी 32 इंच', 'LED television, 32 inch', 9990, 'frame', '#23262a'],
  ['mouse', 'माउस', 'Mouse', 299, 'mouse', '#2d6aa8'], ['keys', 'कीबोर्ड', 'Keyboard', 549, 'keys', '#23262a'], ['pendrive', 'पेन ड्राइव 64 जीबी', 'Pen drive, 64 GB', 430, 'pack', '#c8362c'], ['ink', 'प्रिंटर की स्याही', 'Printer ink', 380, 'bottle', '#17a0c8'], ['router', 'वाई-फ़ाई राउटर', 'Wi-Fi router', 1250, 'box', '#23262a'], ['laptop', 'लैपटॉप 14 इंच', 'Laptop, 14 inch', 34990, 'laptop', '#9aa3ac'],
  ['steel', 'स्टील थाली सेट', 'Steel plates, set', 420, 'pot', '#c3c8cb'], ['cooker', 'प्रेशर कुकर', 'Pressure cooker', 1350, 'pot', '#aab0b4'], ['bucket', 'बाल्टी', 'Bucket', 180, 'pot', '#2d6aa8'], ['flask', 'थर्मस', 'Thermos flask', 550, 'can', '#c8362c'], ['kadhai', 'लोहे की कड़ाही', 'Iron pan', 390, 'pot', '#3a3a3c'],
  ['tyre', 'बाइक टायर', 'Motorcycle tyre', 1650, 'pot', '#1d1d1f'], ['engine', 'इंजन ऑयल', 'Engine oil', 420, 'bottle', '#c8362c'], ['battery', 'बैटरी', 'Battery', 1250, 'loaf', '#3f4a52'], ['rag', 'सीट कवर', 'Seat cover', 240, 'cloth', '#23262a'], ['pillow', 'तकिया, 2', 'Pillows, 2', 300, 'cloth', '#f4f1ea'], ['mattress', 'गद्दा', 'Mattress', 2400, 'cloth', '#5f8f8f'],
]);
enter('keepsake', [
  ['diya', 'पीतल का दीया', 'Brass lamp', 280, 'lamp', '#d4a02c'], ['clock', 'दीवार घड़ी', 'Wall clock', 350, 'clock', '#8a2f26'], ['clock2', 'नीली दीवार घड़ी', 'Blue wall clock', 420, 'clock', '#23457f'], ['toycar', 'खिलौना गाड़ी', 'Toy truck', 120, 'toy', '#c8362c'], ['doll', 'लकड़ी का खिलौना', 'Wooden toy', 90, 'toy', '#3f8a52'],
  ['tower', 'कारगिल चौक की तस्वीर', 'Framed picture of the chowk tower', 250, 'frame', '#8a5a32'], ['selfie', 'आपकी फ़ोटो, फ़्रेम में', 'Your own photo in a frame', 150, 'frame', '#23262a'], ['vase', 'पीतल का लोटा', 'Brass lota', 460, 'pot', '#d4a02c'], ['balloon', 'गुब्बारा', 'Balloon', 10, 'balloon', '#d14f7c'], ['stool', 'लकड़ी का स्टूल', 'Wooden stool', 450, 'box', '#8f6a42'], ['mirror', 'आईना', 'Mirror', 220, 'frame', '#c9a24a'], ['shelf', 'दीवार रैक', 'Wall rack', 650, 'box', '#a07c50'], ['calendar', 'कैलेंडर 2027', 'Calendar 2027', 40, 'book', '#c8362c'],
  ['ring', 'चाँदी की अँगूठी', 'Silver ring', 900, 'chain', '#dfe3e6'], ['payal', 'चाँदी की पायल', 'Silver anklets', 2800, 'chain', '#d5dade'], ['jhumka', 'झुमका', 'Earrings', 350, 'chain', '#e3b23a'], ['nose', 'सोने की नथ', 'Gold nose pin', 4200, 'chain', '#f0c040'], ['chain', 'सोने की चेन', 'Gold chain', 68000, 'chain', '#f0c040'], ['bangle', 'चूड़ियाँ, 12', 'Bangles, 12', 60, 'chain', '#c22f3a'],
]);
enter('paper', [['novel', 'कहानी की किताब', 'Story book', 150, 'book', '#8c3f86'], ['guide', 'सामान्य ज्ञान', 'General knowledge book', 190, 'book', '#1f6b3f'], ['map', 'झारखंड का नक्शा', 'Map of Jharkhand', 80, 'book', '#2d6aa8'], ['paper', 'अख़बार', 'Newspaper', 6, 'book', '#e8e4d8'], ['photo', 'पासपोर्ट फ़ोटो, 8', 'Passport photos, 8', 60, 'book', '#d8e6ee'], ['poster', 'छपा हुआ बैनर', 'Printed banner', 350, 'cloth', '#f0d04a']]);

type Garment = [id: string, hi: string, en: string, price: number, shape: Shape, color: string, look: Partial<Look>];
const wardrobe: Garment[] = [
  ['shirt1', 'चेक शर्ट', 'Checked shirt', 450, 'shirt', '#b5402f', { top: '#b5402f', wear: 'shirt', low: '#2b2f3a' }], ['shirt2', 'सफ़ेद शर्ट, काली पैंट', 'White shirt, black trousers', 890, 'shirt', '#f0ece2', { top: '#f0ece2', wear: 'shirt', low: '#23262a' }], ['kurta', 'कुर्ता पायजामा', 'Kurta and pyjama', 780, 'cloth', '#e8d6a8', { top: '#e8d6a8', wear: 'kurta', low: '#f0ece2' }], ['kurta2', 'नीला रेशमी कुर्ता', 'Blue silk kurta', 1450, 'cloth', '#23457f', { top: '#23457f', wear: 'kurta', low: '#e8e2d2' }],
  ['sweater', 'ऊनी स्वेटर', 'Woollen sweater', 650, 'shirt', '#7a2f3a', { over: 'sweater', accent: '#7a2f3a' }], ['jacket', 'जैकेट', 'Jacket', 1350, 'shirt', '#3a4a3a', { over: 'jacket', accent: '#3a4a3a' }], ['vest', 'नेहरू बंडी', 'Waistcoat', 720, 'shirt', '#8a6a3f', { over: 'vest', accent: '#8a6a3f' }], ['shawl', 'गरम शॉल', 'Warm shawl', 550, 'cloth', '#6b4a5a', { over: 'shawl', accent: '#6b4a5a' }], ['shawl2', 'काली ऊनी शॉल', 'Black wool shawl', 980, 'cloth', '#2a2a30', { over: 'shawl', accent: '#2a2a30' }],
  ['gamcha', 'गमछा', 'Gamcha', 120, 'cloth', '#d9553a', { neck: 'gamcha' }], ['muffler', 'मफ़लर', 'Muffler', 180, 'cloth', '#2f4a6b', { neck: 'muffler' }], ['monkey', 'मंकी कैप', 'Monkey cap', 150, 'cloth', '#4a5a3a', { head: 'monkey' }], ['cap', 'ऊनी टोपी', 'Woollen cap', 90, 'cloth', '#5a5a60', { head: 'cap' }], ['helmet', 'हेलमेट', 'Helmet', 899, 'pot', '#a32b25', { head: 'helmet' }], ['lungi', 'लुंगी', 'Lungi', 280, 'cloth', '#2f5f8f', { wear: 'lungi', low: '#2f5f8f' }], ['dhoti', 'धोती', 'Dhoti', 420, 'cloth', '#ece7da', { wear: 'dhoti', low: '#ece7da' }],
  ['suit', 'सिला हुआ सूट', 'Stitched suit', 2600, 'shirt', '#2b2f3a', { wear: 'shirt', top: '#f0ece2', low: '#2b2f3a', over: 'jacket', accent: '#2b2f3a', neck: 'tie' }], ['pant', 'सिली हुई पैंट', 'Stitched trousers', 650, 'cloth', '#4a4238', { low: '#4a4238' }],
  ['shoe1', 'काले जूते', 'Black shoes', 950, 'shoes', '#1d1b1a', {}], ['shoe2', 'सफ़ेद स्पोर्ट्स जूते', 'White sports shoes', 1199, 'shoes', '#e9e6de', {}], ['shoe3', 'लाल स्पोर्ट्स जूते', 'Red sports shoes', 1299, 'shoes', '#b8322a', {}], ['shoe4', 'चमड़े की चप्पल', 'Leather sandals', 380, 'shoes', '#7a4a28', {}], ['shoe5', 'हवाई चप्पल', 'Rubber slippers', 130, 'shoes', '#2d6aa8', {}], ['shoe6', 'गरम जूते', 'Winter boots', 1650, 'shoes', '#5a3a22', {}],
];
for (const [id, hi, en, price, shape, color, look] of wardrobe) GOODS.set(`s.${id}`, { id: `s.${id}`, hi, en, price, shape, color, kind: 'cloth', look });
/** Cloth sold by the piece: a gift, not something the player puts on. */
enter('keepsake', [['saree1', 'सूती साड़ी', 'Cotton saree', 650, 'cloth', '#a8283a'], ['saree2', 'तसर सिल्क साड़ी', 'Tussar silk saree', 3200, 'cloth', '#c9973e'], ['saree3', 'हरी बनारसी साड़ी', 'Green Banarasi saree', 2450, 'cloth', '#2f6b45'], ['cotton', 'सूट का कपड़ा', 'Suit cloth, 2.5 m', 540, 'cloth', '#2b3560'], ['bedsheet', 'चादर', 'Bed sheet', 390, 'cloth', '#3f8f88'], ['blanket', 'कंबल', 'Blanket', 850, 'cloth', '#7a2f3a']]);

/** Cuts from the saloon; the player always wears the last one of each sort. */
export const CUTS: Garment[] = [['cut1', 'क्लीन शेव', 'Clean shave', 40, 'box', '#e8e2d2', { face: 'clean' }], ['cut2', 'मूँछ की सेटिंग', 'Moustache trim', 30, 'box', '#e8e2d2', { face: 'moustache' }], ['cut3', 'दाढ़ी की सेटिंग', 'Beard trim', 50, 'box', '#e8e2d2', { face: 'beard' }], ['cut4', 'मेहंदी रंग', 'Henna colour', 120, 'box', '#7a3218', { hair: '#7a3218' }], ['cut5', 'काला रंग, नई कटिंग', 'New cut, black colour', 90, 'box', '#0f0c0a', { hair: '#0f0c0a' }], ['cut6', 'भूरे हाइलाइट', 'Brown highlights', 250, 'box', '#5a3a22', { hair: '#5a3a22' }]];
for (const [id, hi, en, price, shape, color, look] of CUTS) GOODS.set(`s.${id}`, { id: `s.${id}`, hi, en, price, shape, color, kind: 'cloth', look });

export const good = (id: string): Good => GOODS.get(`s.${id}`) as Good;
/** The good as it lies in a hand; free to be scaled and turned. */
export function thing(g: Good): THREE.Object3D {
  const real = lookOf(g.id.slice(2), g.shape, g.color);
  if (!real) { const s = new Stock(); (SHAPES[g.shape] as Draw)(s, g.color); return s.mesh(); }
  real.scale.setScalar(handful(g.id.slice(2)));
  return new THREE.Group().add(real);
}

/** A model of anything that can be in the bag. */
export function likeness(id: string, t: Thing): THREE.Object3D {
  const g = GOODS.get(id);
  return g ? thing(g) : new THREE.Group().add(lookOf(id, t.kind, t.color ?? '#c9a06a') ?? new THREE.Group());
}
/** The picture of something from the bag, for a line in a list. */
export const shot = ({ id, thing: t }: { id: string; thing?: Thing }): Pick<Choice, 'pic'> => (t ? { pic: [id, () => likeness(id, t)] } : {});
/** The lines of a price list, each with its picture. */
export const offer = (goods: Good[]): Choice[] => goods.map((g) => ({ en: g.en, hi: g.hi, price: g.price, ...(g.id.startsWith('s.cut') ? {} : { pic: [g.id, () => thing(g)] }) }));

export function stockUp(play: Play): void {
  GOODS.forEach((g, id) => play.goods.set(id, { en: g.en, hi: g.hi, kind: g.kind, color: g.color, ...(g.energy ? { energy: g.energy } : {}), ...(g.look ? { look: g.look } : {}) }));
}
