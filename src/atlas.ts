import * as THREE from 'three';
import { uncutaway } from './kit';
import type { City } from './city';
import { lamps } from './street/vehicles';
import type { World } from './world';

const PX = 512;
/** The two sorts of tile, in metres each way: streets and single houses, or whole quarters. */
const SIZES = [100, 400];
const MOST = 96;
const HAZE = new THREE.Color('#b9b6a4');

interface Lights { sun: THREE.DirectionalLight; sky: THREE.HemisphereLight }
/** How to turn measured light into a brightness on the screen, for every half float there is. */
const TONE = new Uint8ClampedArray(65536);
for (let i = 0; i < 65536; i++) {
  const v = Math.min(8, Math.max(0, THREE.DataUtils.fromHalfFloat(i) || 0)) * 0.82;
  TONE[i] = 255 * Math.pow(Math.min(1, (v * (v * 2.51 + 0.03)) / (v * (v * 2.43 + 0.59) + 0.14)), 1 / 2.2);
}

/** The town from straight above, photographed out of the game itself tile by tile. */
export class Atlas {
  private tiles = new Map<string, ImageBitmap | null>();
  private wanted: string[] = [];
  private shot = new THREE.WebGLRenderTarget(PX, PX, { samples: 4, type: THREE.HalfFloatType });
  private eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 500);
  private crowns: HTMLCanvasElement[] = [];
  private busy = false;
  readonly whole = document.createElement('canvas');
  constructor(private gl: THREE.WebGLRenderer, private scene: THREE.Scene, private w: World, private city: City, private light: Lights, private hidden: () => THREE.Object3D[], private shown: () => THREE.Object3D[]) {
    this.eye.up.set(0, 0, -1);
    this.crowns = city.trees.kinds().map((o) => this.crown(o));
    void this.paint();
  }

  /** One frame's work: at most one new tile. */
  update(): void {
    if (this.busy) return;
    const k = this.wanted.pop();
    if (k === undefined) return;
    this.wanted.length = Math.min(this.wanted.length, 60);
    if (!this.tiles.get(k)) void this.take(k);
  }

  /** The best picture there is of a tile; a missing one is put on the list. */
  tile(size: number, i: number, j: number): ImageBitmap | null {
    const k = `${size},${i},${j}`;
    const had = this.tiles.get(k);
    if (had) { this.tiles.delete(k); this.tiles.set(k, had); return had; }
    if (!this.wanted.includes(k)) this.wanted.push(k);
    return null;
  }
  get waiting(): number { return this.wanted.length; }

  /** Draws the ground of a map: centre in metres, scale in screen points per metre. The context already works in metres. */
  lay(g: CanvasRenderingContext2D, x: number, z: number, reach: number, scale: number): void {
    const e = this.w.raw.bounds;
    g.drawImage(this.whole, e.minX, e.minZ, e.maxX - e.minX, e.maxZ - e.minZ);
    if (scale < 0.32) return;
    this.wanted = [];
    for (const size of scale > 1.6 ? [SIZES[1], SIZES[0]] : [SIZES[1]]) {
      const all: [number, number][] = [];
      for (let i = Math.floor((x - reach) / size); i <= Math.floor((x + reach) / size); i++) for (let j = Math.floor((z - reach) / size); j <= Math.floor((z + reach) / size); j++) all.push([i, j]);
      const far = ([i, j]: [number, number]): number => Math.hypot((i + 0.5) * size - x, (j + 0.5) * size - z);
      for (const [i, j] of all.sort((a, b) => far(b) - far(a)).slice(-MOST / 2)) {
        const t = this.tile(size, i, j);
        if (t) g.drawImage(t, i * size - 0.02, j * size - 0.02, size + 0.04, size + 0.04);
      }
    }
  }

  private async take(k: string): Promise<void> {
    this.busy = true;
    const [size, i, j] = k.split(',').map(Number);
    const [cx, cz] = [(i + 0.5) * size, (j + 0.5) * size];
    const { gl, scene, eye, shot, city, light: { sun, sky } } = this;
    const y = this.w.ground(cx, cz);
    const cam = sun.shadow.camera;
    const was = { fog: scene.fog, back: scene.background, at: sun.position.clone(), to: sun.target.position.clone(), color: sun.color.clone(), sun: sun.intensity, sky: sky.intensity, glow: city.walls.emissiveIntensity, lamps: lamps.value, half: cam.right, target: gl.getRenderTarget() };
    const off = [...this.hidden(), ...city.trees.drawn()].filter((o) => o.visible);
    scene.traverse((o) => { if (o instanceof THREE.Mesh && o.visible && (o.material as THREE.Material).blending === THREE.AdditiveBlending) off.push(o); });
    const on = city.streamed.filter((s) => !s.o.visible && !s.o.userData.flat && Math.hypot(s.x - cx, s.z - cz) < size + 180);
    off.forEach((o) => { o.visible = false; });
    on.forEach((s) => { s.o.visible = true; });
    const back = this.shown().filter((o) => !o.visible);
    back.forEach((o) => { o.visible = true; });
    const half = size / 2;
    Object.assign(eye, { left: -half, right: half, top: half, bottom: -half });
    eye.position.set(cx, y + 250, cz);
    eye.lookAt(cx, y, cz);
    eye.updateProjectionMatrix();
    [scene.fog, scene.background] = [null, HAZE];
    sun.position.set(cx - 90, y + 190, cz + 80);
    sun.target.position.set(cx, y, cz);
    sun.color.setRGB(1, 0.95, 0.86);
    [sun.intensity, sky.intensity, city.walls.emissiveIntensity, lamps.value] = [3, 1.7, 0, 0];
    const wide = half * 1.55;
    Object.assign(cam, { left: -wide, right: wide, top: wide, bottom: -wide });
    cam.updateProjectionMatrix();
    gl.setRenderTarget(shot);
    uncutaway(() => gl.render(scene, eye));
    gl.setRenderTarget(was.target);
    back.forEach((o) => { o.visible = false; });
    [scene.fog, scene.background] = [was.fog, was.back];
    sun.position.copy(was.at);
    sun.target.position.copy(was.to);
    sun.color.copy(was.color);
    [sun.intensity, sky.intensity, city.walls.emissiveIntensity, lamps.value] = [was.sun, was.sky, was.glow, was.lamps];
    Object.assign(cam, { left: -was.half, right: was.half, top: was.half, bottom: -was.half });
    cam.updateProjectionMatrix();
    off.forEach((o) => { o.visible = true; });
    on.forEach((s) => { s.o.visible = false; });
    try {
      const raw = new Uint16Array(PX * PX * 4);
      await gl.readRenderTargetPixelsAsync(shot, 0, 0, PX, PX, raw);
      this.tiles.set(k, await this.finish(raw, size, i * size, j * size));
      for (const old of this.tiles.keys()) { if (this.tiles.size <= MOST) break; this.tiles.get(old)?.close(); this.tiles.delete(old); }
    } finally { this.busy = false; }
  }

  /** Develops the picture and sets the trees on it. */
  private finish(raw: Uint16Array, size: number, x0: number, z0: number): Promise<ImageBitmap> {
    const c = document.createElement('canvas');
    c.width = c.height = PX;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const img = g.createImageData(PX, PX);
    for (let y = 0; y < PX; y++)
      for (let a = (PX - 1 - y) * PX * 4, b = y * PX * 4, end = a + PX * 4; a < end; a += 4, b += 4) [img.data[b], img.data[b + 1], img.data[b + 2], img.data[b + 3]] = [TONE[raw[a]], TONE[raw[a + 1]], TONE[raw[a + 2]], 255];
    g.putImageData(img, 0, 0);
    const s = PX / size;
    g.setTransform(s, 0, 0, s, -x0 * s, -z0 * s);
    this.pour(g, 'rgba(74,88,66,.9)', x0, z0, size);
    this.plant(g, x0 - 12, z0 - 12, x0 + size + 12, z0 + size + 12);
    return createImageBitmap(c);
  }

  /** Still water, which would otherwise mirror nothing but the sky. */
  private pour(g: CanvasRenderingContext2D, color: string, x0: number, z0: number, size: number): void {
    g.fillStyle = g.strokeStyle = color;
    const near = (p: number[]): boolean => p.some((v, i) => i % 2 === 0 && v > x0 - 300 && v < x0 + size + 300 && p[i + 1] > z0 - 300 && p[i + 1] < z0 + size + 300);
    const line = (p: number[]): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
    for (const q of this.w.raw.water) if (near(q.pts)) { line(q.pts); g.fill(); }
    for (const r of this.w.raw.rivers) if (near(r.pts)) { g.lineWidth = r.w; line(r.pts); g.stroke(); }
  }

  private plant(g: CanvasRenderingContext2D, x0: number, z0: number, x1: number, z1: number): void {
    const { trees } = this.w;
    const near: number[] = [];
    for (let i = 0; i < trees.length; i += 4) if (trees[i] > x0 && trees[i] < x1 && trees[i + 1] > z0 && trees[i + 1] < z1) near.push(i);
    g.fillStyle = 'rgba(18,22,14,.3)';
    for (const i of near) { const [x, z, h] = [trees[i], trees[i + 1], trees[i + 2]]; g.beginPath(); g.ellipse(x + h * 0.3, z - h * 0.27, h * 0.36, h * 0.27, -0.73, 0, 7); g.fill(); }
    for (const i of near.sort((a, b) => trees[a + 2] - trees[b + 2])) {
      const [x, z, h] = [trees[i], trees[i + 1], trees[i + 2]];
      const pic = this.crowns[this.city.trees.kind(trees[i + 3])];
      const was = g.getTransform();
      g.translate(x, z);
      g.rotate(x * 1.7);
      g.drawImage(pic, -h * 0.7, -h * 0.7, h * 1.4, h * 1.4);
      g.setTransform(was);
    }
  }

  /** The crown of one kind of tree from above; the picture is 1.4 times as wide as the tree is tall. */
  private crown(o: THREE.Object3D): HTMLCanvasElement {
    const n = 128;
    const [scene, eye, shot, sun] = [new THREE.Scene(), new THREE.OrthographicCamera(-0.7, 0.7, 0.7, -0.7, 0.1, 4), new THREE.WebGLRenderTarget(n, n, { samples: 4, type: THREE.HalfFloatType }), new THREE.DirectionalLight('#fff2dc', 2.6)];
    sun.position.set(-1.2, 2.4, 1);
    scene.add(o, sun, new THREE.HemisphereLight('#dfe8f0', '#6d6a4c', 1.5));
    eye.up.set(0, 0, -1);
    eye.position.set(0, 3, 0);
    eye.lookAt(0, 0, 0);
    const [was, alpha] = [this.gl.getRenderTarget(), this.gl.getClearAlpha()];
    this.gl.setRenderTarget(shot);
    this.gl.setClearAlpha(0);
    this.gl.clear();
    this.gl.render(scene, eye);
    const raw = new Uint16Array(n * n * 4);
    this.gl.readRenderTargetPixels(shot, 0, 0, n, n, raw);
    this.gl.setRenderTarget(was);
    this.gl.setClearAlpha(alpha);
    shot.dispose();
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const img = g.createImageData(n, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const [a, b] = [((n - 1 - y) * n + x) * 4, (y * n + x) * 4];
        const clear = Math.min(1, THREE.DataUtils.fromHalfFloat(raw[a + 3]));
        for (let k = 0; k < 3; k++) img.data[b + k] = TONE[THREE.DataUtils.toHalfFloat(THREE.DataUtils.fromHalfFloat(raw[a + k]) / Math.max(0.05, clear))];
        img.data[b + 3] = clear * 255;
      }
    g.putImageData(img, 0, 0);
    return c;
  }

  /** The whole town in one picture, for when a map shows more than the tiles can. */
  private async paint(): Promise<void> {
    const K = 0.4;
    const { raw, buildings, trees } = this.w;
    const { minX, maxX, minZ, maxZ } = raw.bounds;
    const c = this.whole;
    [c.width, c.height] = [(maxX - minX) * K, (maxZ - minZ) * K];
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const img = new Image();
    img.src = './world/ground.png';
    await img.decode();
    g.filter = 'brightness(1.2) saturate(0.62)';
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    g.filter = 'none';
    g.setTransform(K, 0, 0, K, -minX * K, -minZ * K);
    const line = (p: number[]): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
    g.lineCap = g.lineJoin = 'round';
    g.fillStyle = g.strokeStyle = '#5d6a58';
    for (const r of raw.rivers) { g.lineWidth = r.w; line(r.pts); g.stroke(); }
    for (const q of raw.water) { line(q.pts); g.fill(); }
    for (const r of raw.roads) { g.strokeStyle = r.w >= 7 ? '#77746d' : r.w >= 4 ? '#8d877a' : '#a3967d'; g.lineWidth = Math.max(3, r.w); line(r.pts); g.stroke(); }
    g.strokeStyle = '#5d554c';
    g.lineWidth = 4;
    for (const r of raw.rails) { line(r.pts); g.stroke(); }
    g.fillStyle = 'rgba(28,24,20,.4)';
    g.beginPath();
    for (const b of buildings) for (let i = 0; i < b.pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](b.pts[i] + b.h * 0.45, b.pts[i + 1] - b.h * 0.4);
    g.fill();
    const roofs = ['#b5aea2', '#c4bdb0', '#a59d90', '#cfcabf', '#978f83', '#bcaf9a'];
    for (let k = 0; k < roofs.length + 2; k++) {
      g.fillStyle = roofs[k] ?? ['#8e5a43', '#7f97a6'][k - roofs.length];
      g.beginPath();
      for (const b of buildings) {
        const sort = b.kind === 'hut' ? (b.seed % 3 ? roofs.length : 2) : b.kind === 'shed' && b.seed % 2 ? roofs.length + 1 : b.seed % roofs.length;
        if (sort === k) for (let i = 0; i < b.pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](b.pts[i], b.pts[i + 1]);
      }
      g.fill();
    }
    for (let k = 0; k < 3; k++) {
      g.fillStyle = ['#4a5730', '#55633a', '#414e2b'][k];
      g.beginPath();
      for (let i = k * 4; i < trees.length; i += 12) { const r = trees[i + 2] * 0.36; g.moveTo(trees[i] + r, trees[i + 1]); g.arc(trees[i], trees[i + 1], r, 0, 7); }
      g.fill();
    }
  }
}
