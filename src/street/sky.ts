import * as THREE from 'three';
import { grain } from '../kit';
import { furnishMirror } from '../indoor';
import { reflect } from './surfaces';

/** A hazy winter sky over the plain: thin clouds, a pale rim and a sun that glows through the dust. */
export class Sky {
  readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private box = new THREE.Scene();
  private maker: THREE.PMREMGenerator;
  private shot: THREE.WebGLRenderTarget | null = null;
  private last = -1;
  constructor(renderer: THREE.WebGLRenderer) {
    this.maker = new THREE.PMREMGenerator(renderer);
    furnishMirror(renderer);
    const uniforms = { rim: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, day: { value: 1 }, gold: { value: 0 }, time: { value: 0 }, grainMap: grain, ground: { value: 0 } };
    const material = new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 way;\nvoid main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 way;
        uniform vec3 rim; uniform vec3 sun; uniform float day; uniform float gold; uniform float time; uniform float ground; uniform sampler2D grainMap;
        void main() {
          vec3 d = normalize(way);
          float up = max(d.y, 0.0);
          vec3 high = mix(vec3(0.004, 0.007, 0.018), vec3(0.115, 0.235, 0.47), day);
          vec3 c = mix(rim, high, 1.0 - exp(-up * 3.4));
          float near = max(dot(d, sun), 0.0);
          vec3 warm = mix(vec3(1.0, 0.93, 0.8), vec3(1.0, 0.5, 0.2), gold);
          c += warm * day * (pow(near, 6.0) * (0.1 + 0.32 * gold) + pow(near, 90.0) * 0.5 + smoothstep(0.99955, 0.99985, near) * 6.0);
          vec2 p = d.xz / (up + 0.13);
          float veil = texture2D(grainMap, p * 0.045 + time * 0.0004).b * 0.62 + texture2D(grainMap, p * vec2(0.17, 0.11) - time * 0.0007).b * 0.38;
          float cloud = smoothstep(0.47, 0.72, veil) * smoothstep(0.03, 0.3, up);
          c = mix(c, mix(rim * 1.25, warm, 0.25 + 0.4 * pow(near, 3.0)) * (0.05 + day), cloud * 0.62 * (0.15 + 0.85 * day));
          float star = step(0.9975, fract(sin(dot(floor(d.xz / (up + 0.4) * 260.0), vec2(12.99, 78.23))) * 43758.5));
          c += star * smoothstep(0.3, 0.0, day) * (1.0 - cloud) * smoothstep(0.1, 0.5, up) * 0.35;
          if (ground > 0.5 && d.y < 0.0) c = mix(rim * 0.8, vec3(0.2, 0.17, 0.13) * (0.03 + day), smoothstep(0.0, -0.12, d.y));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 24), material);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -1;
    const copy = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), material.clone());
    Object.assign(copy.material.uniforms, uniforms, { ground: { value: 1 } });
    this.box.add(copy);
  }
  update(rim: THREE.Color, sun: THREE.Vector3, day: number, gold: number, time: number, hour: number): void {
    const u = this.dome.material.uniforms;
    u.rim.value.copy(rim);
    u.sun.value.copy(sun).normalize();
    [u.day.value, u.gold.value, u.time.value] = [day, gold, time];
    if (Math.abs(hour - this.last) < 0.12) return;
    this.last = hour;
    const old = this.shot;
    this.shot = this.maker.fromScene(this.box, 0.02, 0.1, 100);
    reflect(this.shot.texture);
    old?.dispose();
  }
}
