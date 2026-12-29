import * as THREE from 'three';

type Entry = Partial<Record<'position' | 'normal' | 'uv' | 'color' | 'index' | 'cloth' | 'facts' | 'bone' | 'pull', [number, number]>>;
/** Reads a file of models made by tools/blender/pack.py. */
export async function models(name: string): Promise<Map<string, THREE.BufferGeometry>> {
  const read = async (file: string): Promise<Response> => {
    const r = await fetch(`./street/${file}`);
    if (!r.ok) throw new Error(`${file} is missing`);
    return r;
  };
  const [list, data] = await Promise.all([read(`${name}.json`).then((r) => r.json() as Promise<Record<string, Entry>>), read(`${name}.bin`).then((r) => r.arrayBuffer())]);
  return new Map(Object.entries(list).map(([key, e]) => {
    const g = new THREE.BufferGeometry();
    const part = <T>(k: keyof Entry, make: (at: number, n: number) => T): T | null => { const q = e[k]; return q ? make(q[0], q[1]) : null; };
    const put = (k: string, a: THREE.BufferAttribute | null): void => { if (a) g.setAttribute(k, a); };
    put('position', part('position', (at, n) => new THREE.BufferAttribute(new Float32Array(data, at, n), 3)));
    put('normal', part('normal', (at, n) => new THREE.BufferAttribute(new Int8Array(data, at, n), 4, true)));
    put('uv', part('uv', (at, n) => new THREE.BufferAttribute(new Float32Array(data, at, n), 2)));
    put('color', part('color', (at, n) => new THREE.BufferAttribute(new Uint8Array(data, at, n), 4, true)));
    put('cloth', part('cloth', (at, n) => new THREE.BufferAttribute(new Float32Array(data, at, n), 2)));
    for (const k of ['facts', 'bone', 'pull'] as const) put(k, part(k, (at, n) => new THREE.BufferAttribute(new Uint8Array(data, at, n), 4, k === 'pull')));
    g.setIndex(part('index', (at, n) => new THREE.BufferAttribute(new Uint32Array(data, at, n), 1)));
    return [key, g];
  }));
}
