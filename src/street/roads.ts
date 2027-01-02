import * as THREE from 'three';
import { Buffer, canvas, FONT, Paving, texture, type Streamed } from '../city';
import { CLIP, paint } from '../kit';
import { rng, type Road, type World } from '../world';

const SIZE = 500;

function cellOf<T>(map: Map<string, T>, x: number, z: number, make: () => T): T {
  const k = `${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`;
  let v = map.get(k);
  if (!v) map.set(k, (v = make()));
  return v;
}

/** Adds an axis-aligned oriented box into a Buffer with exact world position and yaw/pitch. */
function box(b: Buffer, w: number, h: number, d: number, cx: number, cy: number, cz: number, ux: number, uz: number, c: THREE.Color, tilt = 0): void {
  const [rx, rz] = [uz, -ux];
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const pt = (lx: number, ly: number, lz: number): [number, number, number] => {
    const ty = ly * ct - lz * st;
    const tz = ly * st + lz * ct;
    return [cx + rx * lx + ux * tz, cy + ty, cz + rz * lx + uz * tz];
  };
  const nrm = (lx: number, ly: number, lz: number): [number, number, number] => {
    const ty = ly * ct - lz * st;
    const tz = ly * st + lz * ct;
    return [rx * lx + ux * tz, ty, rz * lx + uz * tz];
  };
  const quad = (n: [number, number, number], pts: [number, number, number][]): void => {
    const a = b.vert(...pts[0], ...n, 0, 0, c);
    for (let i = 1; i < 4; i++) b.vert(...pts[i], ...n, i & 1, i >> 1, c);
    b.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
  };
  const [hw, hh, hd] = [w / 2, h / 2, d / 2];
  quad(nrm(0, 1, 0), [pt(-hw, hh, -hd), pt(-hw, hh, hd), pt(hw, hh, hd), pt(hw, hh, -hd)]);
  quad(nrm(0, 0, 1), [pt(-hw, -hh, hd), pt(hw, -hh, hd), pt(hw, hh, hd), pt(-hw, hh, hd)]);
  quad(nrm(0, 0, -1), [pt(hw, -hh, -hd), pt(-hw, -hh, -hd), pt(-hw, hh, -hd), pt(hw, hh, -hd)]);
  quad(nrm(1, 0, 0), [pt(hw, -hh, hd), pt(hw, -hh, -hd), pt(hw, hh, -hd), pt(hw, hh, hd)]);
  quad(nrm(-1, 0, 0), [pt(-hw, -hh, -hd), pt(-hw, -hh, hd), pt(-hw, hh, hd), pt(-hw, hh, -hd)]);
}

const HOARDINGS: [string, string, string, string, string][] = [
  ['स्वच्छ गोड्डा · सुंदर गोड्डा', 'नगर परिषद, गोड्डा', '#166343', '#ffffff', '#ffd65a'],
  ['सड़क सुरक्षा · जीवन रक्षा', 'हेलमेट और सीटबेल्ट अनिवार्य', '#b82522', '#fff4d4', '#f4c430'],
  ['यातायात नियमों का पालन करें', 'गोड्डा यातायात पुलिस', '#18437d', '#ffffff', '#f4c430'],
  ['हर घर नल का जल', 'जल संरक्षण अभियान · गोड्डा', '#0f766e', '#ffffff', '#f2c230'],
  ['एक पेड़ माँ के नाम', 'हरा-भरा गोड्डा · वन विभाग', '#226b42', '#fdf6dc', '#f2c230'],
  ['बेटी बचाओ · बेटी पढ़ाओ', 'जिला प्रशासन, गोड्डा', '#8a1f52', '#ffe9a8', '#ffffff'],
  ['डिजिटल गोड्डा · पिन जानें', 'डिजिपिन से सही पता पाएँ', '#1e2736', '#f4c430', '#ffffff'],
  ['प्लास्टिक मुक्त गोड्डा', 'कपड़े का थैला अपनाएँ', '#f2c230', '#1c1d20', '#b82522'],
  ['स्वस्थ गोड्डा · सशक्त गोड्डा', 'सदर अस्पताल एवं स्वास्थ्य सेवाएँ', '#ffffff', '#11447a', '#c92a2a'],
  ['धीमी गति से चलें', 'बाज़ार क्षेत्र · पैदल यात्री पहले', '#cf5c1c', '#fff6dc', '#241a10'],
  ['रक्तदान · महादान', 'स्वैच्छिक रक्तदान शिविर, गोड्डा', '#7d2a1f', '#fff3d6', '#f0c040'],
  ['शिक्षा का उजाला', 'स्कूल चलें हम · गोड्डा', '#213a70', '#ffffff', '#ff9f2e'],
  ['सौर ऊर्जा अपनाएँ', 'हरित ऊर्जा पहल · झारखंड', '#2a6f2e', '#f8f2d8', '#e8a838'],
  ['कचरा कूड़ेदान में डालें', 'स्वच्छ भारत मिशन, गोड्डा', '#1b5f8c', '#ffffff', '#f4c430'],
  ['सावधान · आगे मोड़ है', 'पथ निर्माण विभाग, झारखंड', '#f6edd0', '#1c3f7a', '#b82522'],
  ['ई-रिक्शा सही स्थान पर रोकें', 'सड़क सुगम रखें · गोड्डा', '#5c331c', '#fdf2d6', '#e8a838'],
];

function hoardingSheet(): THREE.MeshLambertMaterial {
  const [cols, rows, W, H] = [4, 4, 256, 128];
  const [c, g] = canvas(cols * W, rows * H);
  g.textBaseline = 'middle';
  HOARDINGS.forEach(([title, sub, bg, fg, accent], idx) => {
    const [ox, oy] = [(idx % cols) * W, Math.floor(idx / cols) * H];
    g.save();
    g.beginPath();
    g.rect(ox, oy, W, H);
    g.clip();
    g.fillStyle = bg;
    g.fillRect(ox, oy, W, H);
    g.fillStyle = accent;
    g.fillRect(ox, oy, W, 8);
    g.fillRect(ox, oy + H - 8, W, 8);
    g.strokeStyle = fg;
    g.lineWidth = 2;
    g.strokeRect(ox + 6, oy + 12, W - 12, H - 24);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.font = `700 28px ${FONT}`;
    g.fillText(title, ox + W / 2, oy + 46, W - 26);
    g.fillStyle = accent === bg ? fg : accent;
    g.font = `600 17px ${FONT}`;
    g.fillText(sub, ox + W / 2, oy + 88, W - 26);
    g.restore();
  });
  const map = texture(c, false);
  return new THREE.MeshLambertMaterial({ map, clippingPlanes: CLIP, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.04 });
}

interface StreetBuffers { solid: Buffer; pave: Buffer; foliage: Buffer; signs: Buffer }

/** Adds a tapered multi-layer foliage bush (no blocky cubes) to foliage Buffer. */
function shrub(b: Buffer, cx: number, y: number, cz: number, r: number, h: number, ux: number, uz: number, leaf: THREE.Color, bloom?: THREE.Color): void {
  const [rx, rz] = [uz, -ux];
  const pts = (rad: number, cy: number, rot = 0.3): [number, number, number][] =>
    Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + rot;
      const lx = Math.cos(a) * rad * (i % 2 ? 0.85 : 1.05);
      const lz = Math.sin(a) * rad * (i % 2 ? 1.05 : 0.85);
      return [cx + rx * lx + ux * lz, cy, cz + rz * lx + uz * lz];
    });
  const frustum = (r0: number, y0: number, r1: number, y1: number, col: THREE.Color, ox = 0, oz = 0, rot = 0.3): void => {
    const lo = pts(r0, y0, rot).map(([x, py, z]): [number, number, number] => [x + ox, py, z + oz]);
    const hi = pts(r1, y1, rot + 0.25).map(([x, py, z]): [number, number, number] => [x + ox, py, z + oz]);
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      const nx = (hi[j][0] + hi[i][0]) * 0.5 - (cx + ox);
      const nz = (hi[j][2] + hi[i][2]) * 0.5 - (cz + oz);
      const m = Math.hypot(nx, 0.45, nz) || 1;
      const a = b.vert(...lo[i], nx / m, 0.45 / m, nz / m, 0, 0, col);
      b.vert(...lo[j], nx / m, 0.45 / m, nz / m, 1, 0, col);
      b.vert(...hi[j], nx / m, 0.45 / m, nz / m, 1, 1, col);
      b.vert(...hi[i], nx / m, 0.45 / m, nz / m, 0, 1, col);
      b.i.push(a, a + 2, a + 1, a, a + 3, a + 2);
    }
    if (r1 > 0.02) {
      const tip = b.vert(cx + ox, y1 + r1 * 0.22, cz + oz, 0, 1, 0, 0.5, 0.5, col);
      for (let i = 0; i < 7; i++) {
        const j = (i + 1) % 7;
        const p = b.vert(...hi[i], 0, 1, 0, 0, 0, col);
        b.vert(...hi[j], 0, 1, 0, 1, 0, col);
        b.i.push(tip, p + 1, p);
      }
    }
  };
  frustum(r * 0.72, y, r * 1.05, y + h * 0.5, leaf, 0, 0, 0.2);
  frustum(r * 0.88, y + h * 0.32, r * 0.32, y + h * 0.92, leaf, rx * r * 0.28, rz * r * 0.28, 0.9);
  frustum(r * 0.65, y + h * 0.2, r * 0.24, y + h * 0.78, leaf, -rx * r * 0.32 - ux * r * 0.15, -rz * r * 0.32 - uz * r * 0.15, 1.7);
  if (bloom) frustum(r * 0.28, y + h * 0.74, r * 0.12, y + h * 0.98, bloom, rx * r * 0.18, rz * r * 0.18, 0.5);
}

/** Builds 3D Godda Bypass medians/guardrails, urban roadside concrete drains/slabs, and bazaar hoardings. */
export function buildStreetDetails(w: World, scene: THREE.Scene, paving: Paving, streamed: Streamed[]): void {
  const cells = new Map<string, StreetBuffers>();
  const get = (x: number, z: number): StreetBuffers => cellOf(cells, x, z, () => ({ solid: new Buffer(), pave: new Buffer(), foliage: new Buffer(), signs: new Buffer() }));

  const [CURB_W, CURB_B, SOIL, DRAIN_C, DRAIN_D, SLAB_C, APRON_C, STEEL, SHRUB_A, SHRUB_B, BLOOM, STONE_Y, STONE_W, POST_C] = [
    '#e4dfd3', '#232528', '#685640', '#a39d90', '#2d2b28', '#beb7a8', '#988b79', '#9ba3a8', '#335822', '#496e2c', '#b9446c', '#e3b329', '#eae6da', '#4e5459',
  ].map((s) => new THREE.Color(s));
  const white = new THREE.Color(1, 1, 1);

  const nearCross = (x: number, z: number, dist = 28): boolean => w.raw.crossings.some((c) => Math.hypot(c.x - x, c.z - z) < dist);
  const nearJunction = (s: number, len: number, pad = 12): boolean => s < pad || s > len - pad;

  // 1. Godda Bypass 3D median kerbs, shrub planters, embankment crash barriers, and milestones.
  for (const r of w.raw.roads) {
    if (r.w <= 16 || r.bridge) continue;
    const p = r.pts;
    let total = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [ax, az, bx, bz] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.5) continue;
      const [ux, uz] = [(bx - ax) / L, (bz - az) / L];
      const [rx, rz] = [uz, -ux];
      const step = 1.6;
      const n = Math.max(1, Math.round(L / step));
      const dl = L / n;
      let [soilStart, soilEnd] = [-1, -1];
      const flushSoil = (): void => {
        if (soilStart < 0) return;
        const [d0, d1] = [soilStart * dl, (soilEnd + 1) * dl];
        const mid = (d0 + d1) * 0.5;
        const [mx, mz] = [ax + ux * mid, az + uz * mid];
        const [y0, y1] = [w.road(ax + ux * d0, az + uz * d0), w.road(ax + ux * d1, az + uz * d1)];
        const segTilt = Math.atan2(y1 - y0, Math.max(0.5, d1 - d0));
        box(get(mx, mz).solid, 2.6, 0.16, d1 - d0, mx, Math.max((y0 + y1) * 0.5, w.road(mx, mz)) + 0.09, mz, ux, uz, SOIL, segTilt);
        soilStart = -1;
      };
      for (let k = 0; k < n; k++) {
        const s = total + (k + 0.5) * dl;
        const [cx, cz] = [ax + ux * (k + 0.5) * dl, az + uz * (k + 0.5) * dl];
        const sideRoad = w.nearest(cx, cz, 9, (q) => q !== r && q.cls !== 'path' && q.cls !== 'steps');
        if (nearCross(cx, cz, 32) || nearJunction(s, r.len, 14) || (sideRoad && sideRoad.dist < 8)) {
          flushSoil();
          continue;
        }
        if (soilStart < 0) soilStart = k;
        soilEnd = k;
        if (soilEnd - soilStart >= 2) flushSoil();
        const ym = w.road(cx, cz);
        const tilt = Math.atan2(w.road(cx + ux * 0.5, cz + uz * 0.5) - w.road(cx - ux * 0.5, cz - uz * 0.5), 1);
        const buf = get(cx, cz);
        const col = Math.floor(s / 1.6) % 2 ? CURB_W : CURB_B;
        box(buf.solid, 0.2, 0.2, dl, cx + rx * 1.4, ym + 0.1, cz + rz * 1.4, ux, uz, col, tilt);
        box(buf.solid, 0.2, 0.2, dl, cx - rx * 1.4, ym + 0.1, cz - rz * 1.4, ux, uz, col, tilt);
        if (Math.floor(s / 1.6) % 6 === 3) {
          const j = Math.floor(s);
          const sc = j % 2 ? SHRUB_A : SHRUB_B;
          const off = (j % 3 - 1) * 0.22;
          shrub(buf.foliage, cx + rx * off, ym + 0.12, cz + rz * off, 0.34 + (j % 3) * 0.04, 0.48 + (j % 2) * 0.12, ux, uz, sc, j % 4 === 0 ? BLOOM : undefined);
        }
        // Embankment guardrails where road sits above surrounding fields.
        for (const e of [-1, 1]) {
          const gx = cx + rx * e * (r.w / 2 + 0.45);
          const gz = cz + rz * e * (r.w / 2 + 0.45);
          if (ym - w.ground(gx + rx * e * 3, gz + rz * e * 3) > 0.35 && !w.buildingAt(gx, gz)) {
            box(buf.solid, 0.08, 0.22, dl + 0.04, gx, ym + 0.55, gz, ux, uz, STEEL, tilt);
            if (k % 2 === 0) box(buf.solid, 0.1, 0.68, 0.1, gx, ym + 0.32, gz, ux, uz, STEEL);
          }
        }
        // Highway kilometre / hectometre stone every ~360 m.
        if (Math.floor(s / 1.6) % 225 === 40) {
          const mx = cx + rx * (r.w / 2 + 1.25);
          const mz = cz + rz * (r.w / 2 + 1.25);
          if (!w.buildingAt(mx, mz)) {
            const my = w.ground(mx, mz);
            box(buf.solid, 0.24, 0.52, 0.44, mx, my + 0.26, mz, ux, uz, STONE_W);
            box(buf.solid, 0.25, 0.22, 0.45, mx, my + 0.62, mz, ux, uz, STONE_Y);
          }
        }
      }
      flushSoil();
      total += L;
    }
  }

  // 2. Urban main-street concrete drains, precast slab bridges, paved shoulders, and bazaar hoardings.
  const hoardSeed = rng(9042);
  let lastHoard = [0, 0];
  for (const r of w.raw.roads) {
    if (r.bridge || r.w > 16 || !['trunk', 'secondary', 'tertiary'].includes(r.cls)) continue;
    const p = r.pts;
    if (Math.hypot(p[0], p[1]) > 1700 && Math.hypot(p[p.length - 2], p[p.length - 1]) > 1700) continue;
    let total = 0;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [ax, az, bx, bz] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1) continue;
      const [ux, uz] = [(bx - ax) / L, (bz - az) / L];
      const [rx, rz] = [uz, -ux];
      const step = 3.2;
      const n = Math.max(1, Math.round(L / step));
      const dl = L / n;
      for (let k = 0; k < n; k++) {
        const s = total + (k + 0.5) * dl;
        const [cx, cz] = [ax + ux * (k + 0.5) * dl, az + uz * (k + 0.5) * dl];
        if (Math.hypot(cx, cz) > 1650 || nearCross(cx, cz, 26) || nearJunction(s, r.len, 4.5)) continue;
        const buf = get(cx, cz);
        const tilt = Math.atan2(w.road(cx + ux * 0.5, cz + uz * 0.5) - w.road(cx - ux * 0.5, cz - uz * 0.5), 1);

        for (const e of [-1, 1]) {
          const dOff = r.w / 2 + 0.46;
          const [sx, sz] = [cx + rx * e * dOff, cz + rz * e * dOff];
          const [ox, oz] = [cx + rx * e * (r.w / 2 + 1.62), cz + rz * e * (r.w / 2 + 1.62)];
          if (w.buildingAt(sx, sz) || w.buildingAt(ox, oz) || w.buildingAt(ox + rx * e * 0.85, oz + rz * e * 0.85)) continue;
          const yg = w.ground(sx, sz);
          if (w.depth(sx, sz, yg) > 0.05 || w.level(sx, sz, yg + 1) > yg + 0.15) continue;
          // Leave mouths of intersecting side lanes open.
          const side = w.nearest(ox, oz, r.w / 2 + 2.4, (q) => q !== r && q.cls !== 'steps');
          if (side && side.dist < side.road.w / 2 + 0.9) continue;

          const yr = w.road(cx, cz);
          if (Math.abs(yr - yg) > 0.6) continue;
          const topY = Math.max(yr, yg);
          // Concrete kerb lip + recessed dark open drain channel between kerb and outer shoulder.
          box(buf.solid, 0.18, 0.22, dl - 0.01, cx + rx * e * (r.w / 2 + 0.14), topY, cz + rz * e * (r.w / 2 + 0.14), ux, uz, DRAIN_C, tilt);
          box(buf.pave, 0.48, 0.12, dl - 0.01, sx, topY - 0.025, sz, ux, uz, DRAIN_D, tilt);

          const hasBldg = w.around(ox, oz, 10).some((b) => !b.gone);
          if (hasBldg) {
            // Paved shoulder apron & periodic precast concrete drain slabs in front of shops/homes.
            box(buf.pave, 1.85, 0.22, dl - 0.01, ox, topY - 0.02, oz, ux, uz, APRON_C, tilt);
            if ((k + (e > 0 ? 0 : 1)) % 2 === 0) {
              box(buf.pave, 0.6, 0.1, dl * 0.72, sx, topY + 0.065, sz, ux, uz, SLAB_C, tilt);
            }
          }

          // Elevated flex hoarding boards along main bazaar streets (2.8 m clear overhead).
          if (hasBldg && Math.hypot(cx - lastHoard[0], cz - lastHoard[1]) > 38 && hoardSeed() < 0.36) {
            const [hx, hz] = [cx + rx * e * (r.w / 2 + 1.95), cz + rz * e * (r.w / 2 + 1.95)];
            const hy = w.ground(hx, hz);
            const clear = !w.push(hx, hz, 0.5, hy).hit
              && Math.hypot(hx, hz) > 22
              && !w.raw.places.some((pl) => Math.hypot(pl.dx - hx, pl.dz - hz) < 9);
            if (clear) {
              lastHoard = [hx, hz];
              const idx = Math.floor(hoardSeed() * 16);
              const [u0, v0] = [(idx % 4) * 0.25, 1 - (Math.floor(idx / 4) + 1) * 0.25];
              const [hw, hh] = [1.45, 0.72];
              const [y0, y1] = [hy + 2.75, hy + 4.2];
              // Two steel posts supporting the elevated board.
              box(buf.solid, 0.08, 3.8, 0.08, hx - ux * (hw - 0.2), hy + 1.9, hz - uz * (hw - 0.2), ux, uz, POST_C);
              box(buf.solid, 0.08, 3.8, 0.08, hx + ux * (hw - 0.2), hy + 1.9, hz + uz * (hw - 0.2), ux, uz, POST_C);
              box(buf.solid, 0.08, hh * 2 + 0.06, hw * 2 + 0.06, hx, (y0 + y1) / 2, hz, ux, uz, POST_C);
              // Double-sided textured hoarding faces looking into and along the street.
              for (const sgn of [-1, 1]) {
                const fOff = sgn * 0.05;
                const [fnx, fnz] = [rx * sgn, rz * sgn];
                const [fx, fz] = [hx + rx * fOff, hz + rz * fOff];
                const [x0, z0, x1, z1] = [fx - ux * hw, fz - uz * hw, fx + ux * hw, fz + uz * hw];
                const a = buf.signs.vert(x0, y0, z0, fnx, 0, fnz, u0 + 0.004, v0 + 0.004, white);
                buf.signs.vert(x1, y0, z1, fnx, 0, fnz, u0 + 0.246, v0 + 0.004, white);
                buf.signs.vert(x1, y1, z1, fnx, 0, fnz, u0 + 0.246, v0 + 0.246, white);
                buf.signs.vert(x0, y1, z0, fnx, 0, fnz, u0 + 0.004, v0 + 0.246, white);
                if (sgn > 0) buf.signs.i.push(a, a + 2, a + 1, a, a + 3, a + 2);
                else buf.signs.i.push(a, a + 1, a + 2, a, a + 2, a + 3);
              }
            }
          }
        }
      }
      total += L;
    }
  }

  const hoardMat = hoardingSheet();
  cells.forEach((b, k) => {
    const [ci, cj] = k.split(',').map(Number);
    const g = new THREE.Group();
    if (b.solid.i.length) g.add(b.solid.mesh(paint, true));
    if (b.pave.i.length) g.add(paving.add(b.pave.mesh(paint, false)));
    if (b.foliage.i.length) g.add(b.foliage.mesh(paint, true));
    if (b.signs.i.length) g.add(b.signs.mesh(hoardMat, true));
    g.visible = false;
    scene.add(g);
    streamed.push({ x: (ci + 0.5) * SIZE, z: (cj + 0.5) * SIZE, far: 950, o: g });
  });
}
