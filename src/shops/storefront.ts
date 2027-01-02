import * as THREE from 'three';
import { canvas, FONT, texture } from '../city';
import { CLIP } from '../models';
import type { Building, Place } from '../world';

export interface BrandStyle {
  match: RegExp;
  bg: string;
  accent: string;
  fg: string;
  sub: string;
  trim: string;
  badge?: string;
  modern: boolean;
}

const BRANDS: BrandStyle[] = [
  { match: /\bv-?mart\b/i, bg: '#c81e28', accent: '#ffffff', fg: '#ffffff', sub: '#ffe8ea', trim: '#a6141d', badge: 'V', modern: true },
  { match: /\btrends\b/i, bg: '#1b1f24', accent: '#00a3a1', fg: '#ffffff', sub: '#8ee6e4', trim: '#2c333b', badge: 'T', modern: true },
  { match: /smart superstore/i, bg: '#176d3b', accent: '#f28c18', fg: '#ffffff', sub: '#fde68a', trim: '#12542d', badge: 'S', modern: true },
  { match: /family ?mart/i, bg: '#183b7a', accent: '#e85d22', fg: '#ffffff', sub: '#fed7aa', trim: '#122c5c', badge: '1', modern: true },
  { match: /\bbata\b/i, bg: '#d51920', accent: '#ffffff', fg: '#ffffff', sub: '#ffffff', trim: '#b31218', modern: true },
  { match: /domino/i, bg: '#006491', accent: '#e31837', fg: '#ffffff', sub: '#e0f2fe', trim: '#004c6e', badge: 'D', modern: true },
  { match: /raymond/i, bg: '#1a1c20', accent: '#b81d24', fg: '#ffffff', sub: '#e5d4b3', trim: '#2e3138', badge: 'R', modern: true },
  { match: /manyavar/i, bg: '#6b1a2a', accent: '#d4a243', fg: '#fff6df', sub: '#f3d285', trim: '#4f121e', modern: true },
  { match: /arvind|blackberrys|van heusen|jockey/i, bg: '#1e242c', accent: '#c9a24d', fg: '#ffffff', sub: '#d1d5db', trim: '#2d3540', modern: true },
  { match: /hero|tekriwal motors/i, bg: '#1c1e22', accent: '#d32027', fg: '#ffffff', sub: '#fca5a5', trim: '#2f333a', badge: 'H', modern: true },
  { match: /honda/i, bg: '#c8102e', accent: '#f4f4f2', fg: '#ffffff', sub: '#ffe4e6', trim: '#960a21', badge: 'H', modern: true },
  { match: /yamaha/i, bg: '#0c3c94', accent: '#ffffff', fg: '#ffffff', sub: '#bfdbfe', trim: '#092c6e', badge: 'Y', modern: true },
  { match: /bajaj|sah motors|tvs|tata motors|mahindra|royal ?enfield/i, bg: '#0f357a', accent: '#d93829', fg: '#ffffff', sub: '#dbeafe', trim: '#1d273b', modern: true },
  { match: /state bank|\bsbi\b/i, bg: '#1b59a8', accent: '#00a9e0', fg: '#ffffff', sub: '#e0f2fe', trim: '#14437e', badge: 'SBI', modern: true },
  { match: /punjab national|\bpnb\b/i, bg: '#7c1931', accent: '#eab308', fg: '#ffffff', sub: '#fef08a', trim: '#591122', badge: 'PNB', modern: true },
  { match: /axis bank/i, bg: '#861f41', accent: '#ffffff', fg: '#ffffff', sub: '#fce7f3', trim: '#63152f', badge: 'A', modern: true },
  { match: /icici/i, bg: '#b03a24', accent: '#7c1d18', fg: '#ffffff', sub: '#ffedd5', trim: '#8a2b19', modern: true },
  { match: /hdfc/i, bg: '#004c8f', accent: '#e31837', fg: '#ffffff', sub: '#e0f2fe', trim: '#003768', modern: true },
  { match: /bank of india/i, bg: '#1c5ea8', accent: '#e87722', fg: '#ffffff', sub: '#ffedd5', trim: '#154780', badge: 'BOI', modern: true },
  { match: /bank of baroda/i, bg: '#f26522', accent: '#ffffff', fg: '#ffffff', sub: '#fff7ed', trim: '#c74d14', badge: 'BOB', modern: true },
  { match: /bank|allianz|finance|muthoot/i, bg: '#183f73', accent: '#d9a441', fg: '#ffffff', sub: '#fef3c7', trim: '#122f57', modern: true },
  { match: /sony|samsung|dell|epson|mobile|computer/i, bg: '#121821', accent: '#0070c9', fg: '#ffffff', sub: '#bae6fd', trim: '#252f3d', modern: true },
  { match: /jawed habib/i, bg: '#18191b', accent: '#d4a243', fg: '#fff6df', sub: '#e5c171', trim: '#2b2d30', modern: true },
  { match: /dosa plaza|moti mahal|waffle|dawat|laziz/i, bg: '#4f1d1d', accent: '#e59a24', fg: '#fff8eb', sub: '#fde68a', trim: '#3b1515', modern: true },
  { match: /mela store|gunjan|sleepwell|furniture/i, bg: '#7c1f24', accent: '#e2b24a', fg: '#fff7e0', sub: '#fde68a', trim: '#5c171b', modern: false },
  { match: /hospital|nursing|dental|clinic|apollo|diagnostic|medical/i, bg: '#f8fafc', accent: '#0f766e', fg: '#0f172a', sub: '#dc2626', trim: '#0f766e', badge: '+', modern: true },
];

const FALLBACKS: Record<string, Omit<BrandStyle, 'match'>> = {
  shop: { bg: '#9e2a24', accent: '#f3d06b', fg: '#fff8e6', sub: '#fde68a', trim: '#6e1d19', modern: false },
  food: { bg: '#b4411e', accent: '#f5b731', fg: '#fff7e0', sub: '#fef08a', trim: '#7c2b12', modern: false },
  hotel: { bg: '#262320', accent: '#d9a441', fg: '#fff6df', sub: '#fde68a', trim: '#3a342f', modern: true },
  school: { bg: '#f5edd6', accent: '#1d4b82', fg: '#1d4b82', sub: '#8c241d', trim: '#1d4b82', modern: false },
  college: { bg: '#f5edd6', accent: '#1d4b82', fg: '#1d4b82', sub: '#8c241d', trim: '#1d4b82', modern: false },
  office: { bg: '#f4f0e4', accent: '#1f4f86', fg: '#1f4f86', sub: '#8c241d', trim: '#1f4f86', modern: false },
};

const sharedGeom = new Map<string, THREE.BufferGeometry>();
const sharedMat = new Map<string, THREE.MeshLambertMaterial>();

function boxGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const k = `${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)}`;
  let g = sharedGeom.get(k);
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d);
    g.userData.shared = true;
    sharedGeom.set(k, g);
  }
  return g;
}

function flatMat(color: string, glow = false): THREE.MeshLambertMaterial {
  const k = `${color}${glow ? '*' : ''}`;
  let m = sharedMat.get(k);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, clippingPlanes: CLIP, ...(glow ? { emissive: color, emissiveIntensity: 0.25 } : {}) });
    sharedMat.set(k, m);
  }
  return m;
}

export function brandStyle(p: Place): Omit<BrandStyle, 'match'> {
  const found = BRANDS.find((b) => b.match.test(p.name));
  if (found) return found;
  return FALLBACKS[p.cat] ?? { bg: '#1e3f6e', accent: '#f0c33a', fg: '#ffffff', sub: '#fde68a', trim: '#173156', modern: false };
}

export function isModernStore(p: Place): boolean {
  return brandStyle(p).modern;
}

function signMaterial(p: Place, style: Omit<BrandStyle, 'match'>, w: number, h: number): THREE.MeshLambertMaterial {
  const pxW = 640;
  const pxH = Math.max(128, Math.round((pxW * h) / w));
  const [c, g] = canvas(pxW, pxH);
  g.fillStyle = style.bg;
  g.fillRect(0, 0, pxW, pxH);

  // Subtle ACP horizontal panel seams for commercial fascia realism.
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.fillRect(0, Math.round(pxH * 0.5), pxW, 2);
  g.fillStyle = style.accent;
  g.fillRect(0, 0, pxW, Math.max(8, Math.round(pxH * 0.08)));
  g.fillRect(0, pxH - Math.max(8, Math.round(pxH * 0.08)), pxW, Math.max(8, Math.round(pxH * 0.08)));

  let left = 24;
  if (style.badge) {
    const bw = style.badge.length > 1 ? 82 : 64;
    const bh = Math.round(pxH * 0.58);
    const by = Math.round((pxH - bh) / 2);
    g.fillStyle = style.accent;
    g.fillRect(20, by, bw, bh);
    g.fillStyle = style.accent === '#ffffff' ? style.bg : '#ffffff';
    if (style.badge === '+') g.fillStyle = '#dc2626';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${Math.round(bh * (style.badge.length > 1 ? 0.44 : 0.68))}px ${FONT}`;
    g.fillText(style.badge, 20 + bw / 2, pxH / 2 + 1, bw - 8);
    left = 34 + bw;
  }

  const cx = style.badge ? left + (pxW - left - 18) / 2 : pxW / 2;
  const maxW = pxW - left - (style.badge ? 24 : 36);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const showHi = Boolean(p.nameHi && p.nameHi !== p.name && (style.modern ? pxH >= 150 : true));
  if (showHi && p.name !== p.nameHi) {
    g.fillStyle = style.modern ? style.sub : style.fg;
    g.font = `700 ${Math.round(pxH * (style.modern ? 0.25 : 0.4))}px ${FONT}`;
    g.fillText(style.modern ? p.nameHi : p.nameHi, cx, pxH * (style.modern ? 0.75 : 0.36), maxW);
    g.fillStyle = style.modern ? style.fg : style.sub;
    g.font = `800 ${Math.round(pxH * (style.modern ? 0.38 : 0.26))}px ${FONT}`;
    g.fillText(p.name, cx, pxH * (style.modern ? 0.37 : 0.76), maxW);
  } else {
    g.fillStyle = style.fg;
    g.font = `800 ${Math.round(pxH * 0.4)}px ${FONT}`;
    g.fillText(p.name || p.nameHi, cx, pxH * 0.51, maxW);
  }

  const map = texture(c, false);
  const m = new THREE.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.08, clippingPlanes: CLIP });
  m.userData.own = true;
  return m;
}

/** Builds an authentic fascia board, backing frame, architectural pilasters, and showcase glazing aligned to the building's front wall. */
export function buildStorefront(p: Place, b: Building, glassLight: { value: THREE.MeshLambertMaterial[] }): THREE.Group {
  const style = brandStyle(p);
  const g = new THREE.Group();
  const pts = b.pts;
  const fi = (b.front % (pts.length / 2)) * 2;
  const fj = (fi + 2) % pts.length;
  const [ax, az, bx, bz] = [pts[fi], pts[fi + 1], pts[fj], pts[fj + 1]];
  const L = Math.hypot(bx - ax, bz - az) || 4;
  const [ox, oz] = [p.dx - Math.sin(p.face) * 1.6, p.dz + Math.cos(p.face) * 1.6];
  const [tx, tz] = [Math.cos(p.face), Math.sin(p.face)];
  const aProj = (ax - ox) * tx + (az - oz) * tz;
  const bProj = (bx - ox) * tx + (bz - oz) * tz;
  const [minX, maxX] = [Math.min(aProj, bProj), Math.max(aProj, bProj)];
  const span = Math.max(2.6, maxX - minX);
  const maxBoard = style.modern ? 6.8 : 4.6;
  const boardW = Math.min(maxBoard, Math.max(2.4, span - 0.24));
  const boardH = Math.min(1.05, Math.max(0.68, boardW * 0.23));
  const wallMid = (minX + maxX) / 2;
  const cx = span <= maxBoard ? wallMid : Math.max(minX + boardW / 2 + 0.1, Math.min(maxX - boardW / 2 - 0.1, 0));

  const yBot = b.levels >= 2 ? 2.48 : Math.min(2.62, Math.max(2.38, b.h - boardH - 0.04));
  const yMid = yBot + boardH / 2;
  const frontOff = b.levels >= 2 ? -0.26 : -0.14;

  g.position.set(ox, b.y, oz);
  g.rotation.y = -p.face;

  const caseMat = flatMat(style.trim);
  const capMat = flatMat('#23262b');
  const fascia = new THREE.Mesh(boxGeo(boardW, boardH, 0.16), [caseMat, caseMat, capMat, caseMat, caseMat, signMaterial(p, style, boardW, boardH)]);
  fascia.position.set(cx, yMid, frontOff);
  fascia.castShadow = true;
  g.add(fascia);

  // Protective top sheet-metal flashing hood above the signboard.
  const hood = new THREE.Mesh(boxGeo(boardW + 0.14, 0.07, 0.26), capMat);
  hood.position.set(cx, yMid + boardH / 2 + 0.035, frontOff - 0.02);
  g.add(hood);

  // Architectural ACP / masonry framing pilasters and showroom showcase bays strictly outside doorway clearance.
  const isTrade = ['shop', 'food', 'bank', 'hotel', 'clinic', 'hospital'].includes(p.cat);
  if (isTrade && span >= 3.8 && b.h >= 2.75) {
    const pillarH = Math.min(yBot - 0.02, 2.72);
    const pillarMat = flatMat(style.modern ? style.bg : '#dfd7c8');
    const trimMat = flatMat(style.accent);
    const hasWings = style.modern && pts.length === 8 && L >= 6.8;
    const leftEdge = hasWings ? -2.12 : Math.min(-1.55, cx - boardW / 2 + 0.12);
    const rightEdge = hasWings ? 2.12 : Math.max(1.55, cx + boardW / 2 - 0.12);
    for (const px of [leftEdge, rightEdge]) {
      if (px - 0.14 < minX + 0.04 || px + 0.14 > maxX - 0.04 || Math.abs(px) < 1.3) continue;
      const pilaster = new THREE.Mesh(boxGeo(0.24, pillarH, 0.14), pillarMat);
      pilaster.position.set(px, pillarH / 2, -0.07);
      pilaster.castShadow = true;
      g.add(pilaster);
      if (style.modern) {
        const band = new THREE.Mesh(boxGeo(0.26, 0.28, 0.15), trimMat);
        band.position.set(px, pillarH - 0.16, -0.072);
        g.add(band);
      }
    }

    // Rectangular commercial flagship buildings with wide flanking wings get framed showcase glass panels right beside the entrance.
    if (hasWings) {
      const glassMat = flatMat('#294557', true);
      if (!glassLight.value.includes(glassMat)) glassLight.value.push(glassMat);
      for (const [w0, w1] of [[Math.max(minX + 0.35, -5.2), -2.28], [2.28, Math.min(maxX - 0.35, 5.2)]]) {
        const gw = w1 - w0;
        if (gw < 1.1) continue;
        const gx = (w0 + w1) / 2;
        const dado = new THREE.Mesh(boxGeo(gw + 0.08, 0.56, 0.1), caseMat);
        dado.position.set(gx, 0.28, -0.05);
        const frame = new THREE.Mesh(boxGeo(gw + 0.06, 2.02, 0.07), capMat);
        frame.position.set(gx, 1.56, -0.04);
        const pane = new THREE.Mesh(boxGeo(gw - 0.12, 1.84, 0.03), glassMat);
        pane.position.set(gx, 1.56, -0.065);
        g.add(dado, frame, pane);
        if (gw >= 2.0) {
          const mullion = new THREE.Mesh(boxGeo(0.06, 1.9, 0.05), capMat);
          mullion.position.set(gx, 1.56, -0.06);
          g.add(mullion);
        }
      }
    }
  }

  return g;
}

export { sharedMat };
