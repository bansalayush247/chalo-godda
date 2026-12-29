import * as THREE from 'three';
import { canvas, FONT, scrap, texture } from '../city';
import { CLIP } from '../models';
import type { Play } from '../play';
import type { Building } from '../world';
import { NAMES } from './names';

const [COLS, ROWS, W, H] = [4, 28, 512, 128];
const KEYS = Object.entries(NAMES).flatMap(([type, rows]) => rows.map((n, i) => ({ key: `${type}${i}`, n }))).slice(0, COLS * ROWS);
const CELL = new Map(KEYS.map((k, i) => [k.key, i]));
const STYLES: [string, string, string][] = [['#f3e3b4', '#8c1d18', '#1f3f7a'], ['#c22f27', '#fff4d6', '#f7d23a'], ['#17488c', '#ffffff', '#f7d23a'], ['#f2c230', '#1a1a1a', '#b3201c'], ['#1f6b3f', '#fdf6dc', '#f2c230'], ['#fbfaf4', '#12407a', '#c22f27'], ['#2a2320', '#f3b63f', '#f4ecd6'], ['#7a1f5a', '#ffe9a8', '#ffffff'], ['#e87722', '#ffffff', '#2a1a10'], ['#0f7f86', '#ffffff', '#f7e27a']];

/** Every trade sign painted once on one sheet: some by brush, some printed. */
function sheet(): THREE.MeshLambertMaterial {
  const [c, g] = canvas(COLS * W, ROWS * H);
  g.textBaseline = 'middle';
  KEYS.forEach(({ n: [hi, en] }, i) => {
    const [x, y] = [(i % COLS) * W, Math.floor(i / COLS) * H];
    const [bg, ink, mark] = STYLES[(i * 7 + Math.floor(i / 3)) % STYLES.length];
    const style = i % 5;
    g.save();
    g.beginPath();
    g.rect(x, y, W, H);
    g.clip();
    g.fillStyle = bg;
    g.fillRect(x, y, W, H);
    const line = (t: string, tx: number, ty: number, size: number, color: string, wide: number, align: CanvasTextAlign = 'center'): void => { g.font = `700 ${size}px ${FONT}`; g.textAlign = align; g.fillStyle = color; g.fillText(t, x + tx, y + ty, wide); };
    if (style === 0) { g.strokeStyle = mark; g.lineWidth = 7; g.strokeRect(x + 8, y + 8, W - 16, H - 16); line(hi, 258, 51, 58, 'rgba(0,0,0,.3)', 450); line(hi, 255, 48, 58, ink, 450); line(en, 256, 100, 25, mark, 420); }
    else if (style === 1) { const f = g.createLinearGradient(x, y, x + W, y + H); f.addColorStop(0, bg); f.addColorStop(1, mark); g.fillStyle = f; g.fillRect(x, y, W, H); g.fillStyle = bg; g.fillRect(x, y + 88, W, 40); line(hi, 256, 44, 62, ink, 480); line(en, 256, 108, 26, ink, 460); }
    else if (style === 2) { g.fillStyle = mark; g.fillRect(x, y, 104, H); g.beginPath(); g.arc(x + 104, y + 64, 40, 0, 7); g.fill(); g.fillStyle = ink; g.font = `700 64px ${FONT}`; g.textAlign = 'center'; g.fillStyle = bg; g.fillText([...hi][0] ?? '', x + 62, y + 66, 90); line(hi, 160, 48, 50, ink, 336, 'left'); line(en, 160, 99, 24, ink, 330, 'left'); }
    else if (style === 3) { g.fillStyle = mark; g.fillRect(x, y, W, 12); g.fillRect(x, y + H - 12, W, 12); line(hi, 256, 62, 66, ink, 490); }
    else { g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(x + 10, y + 10, W - 20, H - 20); g.strokeRect(x + 18, y + 18, W - 36, H - 36); line(hi, 256, 52, 50, mark, 440); line(en.toUpperCase(), 256, 97, 22, ink, 420); }
    for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(60,46,30,${0.02 + ((k * 7) % 5) * 0.012})`; g.fillRect(x + ((k * 97) % W), y, 2 + ((k * 5) % 9), H); }
    g.restore();
  });
  const map = texture(c, false);
  return new THREE.MeshLambertMaterial({ map, clippingPlanes: CLIP, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.05 });
}

/** Signboards over all opened unnamed shops, merged by district and drawn only near the player. */
export class Boards {
  private paint: THREE.MeshLambertMaterial | null = null;
  private areas = new Map<string, Building[]>();
  private live = new Map<string, THREE.Mesh>();
  /** The trade on the board of a building. */
  readonly names = new Map<number, [string, string]>();
  constructor(private play: Play, mix: Map<number, string>) {
    const last = new Map<string, number>();
    mix.forEach((type, index) => {
      const b = play.world.buildings[index];
      const list = NAMES[type];
      if (!list) return;
      const k = `${Math.floor(b.cx / 160)},${Math.floor(b.cz / 160)}`;
      const n = ((last.get(`${k}${type}`) ?? b.seed % list.length) + 1) % list.length;
      last.set(`${k}${type}`, n);
      this.names.set(index, list[n]);
      const had = this.areas.get(k);
      if (had) had.push(b);
      else this.areas.set(k, [b]);
      this.cells.set(index, CELL.get(`${type}${n}`) ?? 0);
    });
  }
  private cells = new Map<number, number>();
  /** Builds the nearest missing district, at most one per call, so the game never stutters. */
  update(): void {
    const { me, light, scene } = this.play;
    let [next, best] = ['', 380];
    this.areas.forEach((_, k) => {
      const [i, j] = k.split(',').map(Number);
      const gap = Math.hypot((i + 0.5) * 160 - me.x, (j + 0.5) * 160 - me.z);
      const had = this.live.get(k);
      if (had && gap > 480) { scrap(had); this.live.delete(k); }
      if (!had && gap < best) [next, best] = [k, gap];
    });
    const list = this.areas.get(next);
    if (list) {
      const m = this.build(list);
      this.live.set(next, m);
      scene.add(m);
    }
    if (this.paint) this.paint.emissiveIntensity = 0.04 + (1 - light) * 0.5;
  }
  private build(list: Building[]): THREE.Mesh {
    this.paint ??= sheet();
    const [p, n, u, ix]: [number[], number[], number[], number[]] = [[], [], [], []];
    for (const b of list) {
      const plan = this.play.rooms.plan(b);
      const cell = this.cells.get(b.index);
      if (!plan || cell === undefined) continue;
      const w = Math.min(plan.w + 0.25, 3.1 + (b.seed % 7) * 0.2);
      const h = Math.min(0.95, w / 4.1, Math.max(0.5, b.y + b.h - plan.y - plan.doorH - 0.42));
      const [y, z, s, c] = [plan.y + plan.doorH + 0.4 + h / 2, 0.42, Math.sin(plan.ry), Math.cos(plan.ry)];
      const [u0, v0] = [(cell % COLS) / COLS, 1 - (Math.floor(cell / COLS) + 1) / ROWS];
      const quad = (q: [number, number, number][], nx: number, ny: number, nz: number, uv: [number, number][]): void => {
        const a = p.length / 3;
        q.forEach(([lx, ly, lz], i) => { p.push(plan.x + lx * c + lz * s, y + ly, plan.z - lx * s + lz * c); n.push(nx * c + nz * s, ny, -nx * s + nz * c); u.push(...uv[i]); });
        ix.push(a, a + 1, a + 2, a, a + 2, a + 3);
      };
      const [a, d] = [w / 2, 0.09];
      const edge: [number, number][] = [0, 1, 2, 3].map(() => [u0 + 0.004, v0 + 0.004]);
      const e = 0.002;
      quad([[-a, -h / 2, z], [a, -h / 2, z], [a, h / 2, z], [-a, h / 2, z]], 0, 0, 1, [[u0 + e, v0 + e / 6], [u0 + 1 / COLS - e, v0 + e / 6], [u0 + 1 / COLS - e, v0 + 1 / ROWS - e / 6], [u0 + e, v0 + 1 / ROWS - e / 6]]);
      quad([[-a, h / 2, z], [a, h / 2, z], [a, h / 2, z - d], [-a, h / 2, z - d]], 0, 1, 0, edge);
      quad([[-a, -h / 2, z - d], [a, -h / 2, z - d], [a, -h / 2, z], [-a, -h / 2, z]], 0, -1, 0, edge);
      quad([[a, -h / 2, z], [a, -h / 2, z - d], [a, h / 2, z - d], [a, h / 2, z]], 1, 0, 0, edge);
      quad([[-a, -h / 2, z - d], [-a, -h / 2, z], [-a, h / 2, z], [-a, h / 2, z - d]], -1, 0, 0, edge);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    return new THREE.Mesh(g, this.paint);
  }
}
