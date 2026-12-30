import * as THREE from 'three';
import { scrap } from './city';
import { uncutaway } from './kit';

const PX = 144;

/** Photographs single things for the lists on the phone, with the game's own renderer. */
export class Studio {
  private shot = new THREE.WebGLRenderTarget(PX * 2, PX * 2, { samples: 4, type: THREE.HalfFloatType });
  private scene = new THREE.Scene();
  private eye = new THREE.PerspectiveCamera(24, 1, 0.01, 60);
  private done = new Map<string, string>();
  constructor(private gl: THREE.WebGLRenderer) {
    const [key, rim] = [new THREE.DirectionalLight('#fff3e2', 3.4), new THREE.DirectionalLight('#dce8ff', 1.3)];
    key.position.set(-1.4, 2.6, -2.2);
    rim.position.set(2, 1.2, 1.6);
    this.scene.add(new THREE.HemisphereLight('#f4f7fb', '#a59c90', 1.9), key, rim);
  }

  /** The picture of a thing as an address for an img, taken once and kept under its name. */
  of(name: string, make: () => THREE.Object3D): string {
    let url = this.done.get(name);
    if (url === undefined) this.done.set(name, (url = this.take(make())));
    return url;
  }

  private take(o: THREE.Object3D): string {
    const { gl, scene, eye, shot } = this;
    scene.add(o);
    o.updateMatrixWorld(true);
    const ball = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere());
    const far = (ball.radius * 0.94) / Math.sin((eye.fov * Math.PI) / 360);
    eye.position.copy(ball.center).add(new THREE.Vector3(-0.44, 0.42, -0.86).normalize().multiplyScalar(far));
    eye.near = far / 20;
    eye.far = far * 3;
    eye.updateProjectionMatrix();
    eye.lookAt(ball.center);
    const [was, back] = [gl.getRenderTarget(), gl.getClearAlpha()];
    const shade = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(shot);
    gl.setClearAlpha(0);
    gl.clear();
    uncutaway(() => gl.render(scene, eye));
    const raw = new Uint16Array(PX * PX * 16);
    gl.readRenderTargetPixels(shot, 0, 0, PX * 2, PX * 2, raw);
    gl.setRenderTarget(was);
    gl.setClearAlpha(back);
    gl.shadowMap.autoUpdate = shade;
    o.removeFromParent();
    scrap(o);
    return develop(raw, PX * 2);
  }
}

const TONE = new Uint8ClampedArray(4096).map((_, i) => { const v = (i / 4095) * 4; const t = (v * (v * 0.9 + 0.32)) / (v * (v * 0.84 + 0.62) + 0.13); return 255 * Math.pow(Math.min(1, t), 1 / 2.2); });
/** Turns light as measured into a picture, with clear air around the thing. */
export function develop(raw: Uint16Array, n: number): string {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  const img = g.createImageData(n, n);
  const half = THREE.DataUtils.fromHalfFloat;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [a, b] = [((n - 1 - y) * n + x) * 4, (y * n + x) * 4];
      const clear = Math.min(1, half(raw[a + 3]));
      for (let k = 0; k < 3; k++) img.data[b + k] = TONE[Math.min(4095, Math.round((half(raw[a + k]) / Math.max(0.05, clear)) * 1023.75))];
      img.data[b + 3] = clear * 255;
    }
  g.putImageData(img, 0, 0);
  return c.toDataURL('image/webp', 0.86);
}
