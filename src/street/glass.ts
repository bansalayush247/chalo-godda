import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { CLIP } from '../kit';

/** Beyond this many metres a mirror keeps the last picture it had. */
const REACH = 9;
/** The glass inside the frame of the mirror model, and how far it lies in front of the wall. */
const [GW, GH, GZ] = [0.6, 0.9, -0.0165];

const SHADER = {
  name: 'looking-glass',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: `uniform mat4 textureMatrix;
varying vec4 vAt;
varying vec2 vEdge;
#include <common>
#include <clipping_planes_pars_vertex>
void main() {
  vAt = textureMatrix * vec4(position, 1.0);
  vEdge = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`,
  fragmentShader: `uniform vec3 color;
uniform sampler2D tDiffuse;
varying vec4 vAt;
varying vec2 vEdge;
#include <common>
#include <clipping_planes_pars_fragment>
void main() {
  #include <clipping_planes_fragment>
  vec2 e = min(vEdge, 1.0 - vEdge);
  float rim = smoothstep(0.0, 0.05, min(e.x, e.y));
  gl_FragColor = vec4(texture2DProj(tDiffuse, vAt).rgb * color * mix(0.72, 1.0, rim) + 0.008, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};

/** Mirrors that show the room and the player. Those in one plane share a picture; places are matrices of the mirror model in the room. */
export function mirrors(room: THREE.Object3D, player: () => THREE.Object3D, places: THREE.Matrix4[]): Reflector[] {
  const front = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, GZ);
  const planes: { q: THREE.Quaternion; at: THREE.Vector3; back: THREE.Matrix4; cards: THREE.BufferGeometry[] }[] = [];
  for (const place of places) {
    const [at, q, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
    const m = place.clone().multiply(front);
    m.decompose(at, q, size);
    const out = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    let p = planes.find((o) => Math.abs(o.q.dot(q)) > 0.9999 && Math.abs(out.dot(at.clone().sub(o.at))) < 0.004);
    if (!p) planes.push((p = { q, at, back: new THREE.Matrix4().compose(at, q, new THREE.Vector3(1, 1, 1)).invert(), cards: [] }));
    p.cards.push(new THREE.PlaneGeometry(GW, GH).applyMatrix4(m).applyMatrix4(p.back));
  }
  return planes.map((p) => {
    const g = new THREE.BufferGeometry();
    const join = (name: string, n: number): THREE.BufferAttribute => new THREE.BufferAttribute(Float32Array.from(p.cards.flatMap((c) => Array.from(c.attributes[name].array))), n);
    g.setAttribute('position', join('position', 3)).setAttribute('normal', join('normal', 3)).setAttribute('uv', join('uv', 2));
    g.setIndex(p.cards.flatMap((c, i) => Array.from((c.index as THREE.BufferAttribute).array, (v) => v + i * 4)));
    p.cards.forEach((c) => c.dispose());
    const glass = new Reflector(g, { textureWidth: 896, textureHeight: 504, multisample: 2, shader: SHADER, color: '#e9f1ee' });
    Object.assign(glass.material, { clipping: true, clippingPlanes: CLIP });
    glass.position.copy(p.at);
    glass.quaternion.copy(p.q);
    const look = glass.onBeforeRender.bind(glass);
    const [eye, here] = [new THREE.Vector3(), new THREE.Vector3()];
    let seen = false;
    glass.onBeforeRender = (renderer, scene, camera, ...rest) => {
      if (seen && eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(here.setFromMatrixPosition(glass.matrixWorld)) > REACH) return;
      seen = true;
      const me = player();
      const away = scene.children.filter((o) => o.visible && o !== room && o !== me && !(o instanceof THREE.Light));
      const cut = CLIP.map((c) => c.constant);
      away.forEach((o) => { o.visible = false; });
      CLIP.forEach((c) => { c.constant = 1e6; });
      look(renderer, scene, camera, ...rest);
      CLIP.forEach((c, i) => { c.constant = cut[i]; });
      away.forEach((o) => { o.visible = true; });
    };
    room.add(glass);
    return glass;
  });
}
