import * as THREE from 'three';
import { buildCity, scrap, type City } from './city';
import { features } from './features';
import { Menu } from './menu';
import { Human, makeVehicle, SPECS, type Look, type VehicleKind } from './models';
import { list, num, obj, type Carrier, type Choice, type Feature, type Install, type Play, type Stage, type Stop, type Thing, type Use } from './play';
import { daylight, Rooms, type Room } from './rooms';
import { rng, World, type Place, type Raw, type Road } from './world';

const $ = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
const SAVE = 'godda.save.v1';
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const turn = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

interface Track { road: Road; dir: 1 | -1; s: number; off: number; pace: number }
interface Vehicle { kind: VehicleKind; mesh: THREE.Object3D; x: number; z: number; h: number; v: number; ai: Track | null; driver: Human | null; en?: string; hi?: string }
interface Walker { human: Human; x: number; z: number; track: Track; dodge: number }
type Job = { stage: 'pickup' | 'ride'; from: Place; to: Place | null; human: Human; fare: number; left: number; busy: boolean };

interface Saved { money: number; found: number[]; trips: number; x: number; z: number; h: number; hour: number; day: number; energy: number; bag: { id: string; n: number }[]; worn: string[]; quiet: boolean; voice: boolean; more: Record<string, unknown> }
function readSave({ bounds: { minX, maxX, minZ, maxZ }, places }: Raw): Saved {
  const fresh: Saved = { money: 50, found: [], trips: 0, x: 4, z: 6, h: 0, hour: 8, day: 0, energy: 100, bag: [], worn: [], quiet: false, voice: false, more: {} };
  try {
    const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null') as Partial<Saved> | null;
    if (!s) return fresh;
    return { money: Math.round(num(s.money, 50, 0, 1e7)), trips: Math.round(num(s.trips, 0, 0, 1e6)), x: num(s.x, 4, minX + 60, maxX - 60), z: num(s.z, 6, minZ + 60, maxZ - 60), h: num(s.h, 0, -7, 7), hour: num(s.hour, 8, 0, 23.99), day: Math.round(num(s.day, 0, 0, 1e6)), energy: num(s.energy, 100, 0, 100),
      bag: list(s.bag, 1000).map(obj).filter((q) => typeof q.id === 'string').map((q) => ({ id: q.id as string, n: Math.round(num(q.n, 1, 1, 999)) })), worn: list(s.worn, 12).filter((q): q is string => typeof q === 'string'), quiet: s.quiet === true, voice: s.voice === true, more: { ...obj(s.more) }, found: places.map((p) => p.id).filter((id) => list(s.found, 2000).includes(id)) };
  } catch {
    return fresh;
  }
}

/** What the player wears before buying anything. */
const PLAIN: Partial<Look> = { woman: false, wear: 'shirt', over: 'sweater', head: 'bare', neck: 'muffler', face: 'moustache', hair: '#17120f', top: '#2f5f8f', low: '#6b5d49', accent: '#2f4a6b', scale: 1 };

class Game implements Play {
  private renderer = new THREE.WebGLRenderer({ canvas: $('view') as HTMLCanvasElement, antialias: true, powerPreference: 'high-performance' });
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.2, 3200);
  private sun = new THREE.DirectionalLight('#fff', 3);
  private sky = new THREE.HemisphereLight('#cfe0ee', '#a08a6a', 1.6);
  private dome = this.makeDome();
  private lamp = new THREE.SpotLight('#ffe9bd', 0, 60, 0.55, 0.6, 1.2);
  private keys = new Set<string>();
  private r = rng(Date.now() & 0xffff);
  readonly save: Saved;
  readonly me = { x: 0, y: 0, z: 0, h: 0, v: 0, lift: 0, human: new Human(3, PLAIN, true), ride: null as Vehicle | null, room: null as Room | null, carrier: null as Carrier | null };
  readonly rooms: Rooms;
  readonly uses = new Set<Use>();
  readonly goods = new Map<string, Thing>();
  readonly stops = new Set<Stop>();
  readonly claims: { x: number; z: number; r: number }[] = [];
  time = 0;
  light = 1;
  /** A fixed camera, for the title and for screenshots: eye x, y, z and the point it looks at. */
  view: [number, number, number, number, number, number] | null = null;
  private list = new Menu();
  private acting = false;
  private hurry = false;
  private steps = new Set<(dt: number) => void>();
  private features: Feature[] = [];
  private keyed = new Map<string, () => void>();
  private kept = 0;
  readonly cam = { yaw: 0, pitch: 0.22, dist: 5.5, idle: 9, over: 0, reach: 5.5 };
  readonly vehicles: Vehicle[] = [];
  private walkers: Walker[] = [];
  private near: Road[] = [];
  job: Job | null = null;
  route: number[] = [];
  private aim: { x: number; z: number } | null = null;
  private map = document.createElement('canvas');
  private big = false;
  private zoom = 0.35;
  private slow = 0;
  private gap = 2;
  private sound: { ctx: AudioContext; osc: OscillatorNode; gain: GainNode; out: GainNode } | null = null;
  playing = false;
  frames = 0;

  constructor(private w: World, readonly city: City) {
    this.save = readSave(w.raw);
    this.rooms = new Rooms(this);
    this.renderer.localClippingEnabled = true;
    this.renderer.debug.checkShaderErrors = navigator.webdriver;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 420 });
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target, this.sky, this.lamp, this.lamp.target, this.dome, this.me.human.object, ...this.rooms.lights);
    this.scene.fog = new THREE.Fog('#d8d3c6', 60, 2200);
    this.wake();
    const { y } = this.centre;
    this.view = [1, y + 5, -28, 15, y + 5.6, 0];
    this.paintMap();
    this.bind();
    this.resize();
    this.refresh();
    for (let i = 0; i < 26; i++) this.addTraffic((['toto', 'toto', 'bike', 'bike', 'toto', 'car', 'auto', 'bike', 'truck', 'car', 'bus', 'toto', 'bike'] as VehicleKind[])[i % 13]);
    for (let i = 0; i < 46; i++) this.addWalker(i);
  }

  /** Puts the player down at the saved spot, looking the saved way, or another way if a wall there squeezes the camera. */
  private wake(): void {
    const { w, save } = this;
    const y = w.level(save.x, save.z, w.ground(save.x, save.z) + 1);
    const { x, z } = w.push(save.x, save.z, 0.6, y);
    const space = (h: number): number => { for (let t = 0.6; t < 5.5; t += 0.35) if (w.buildingAt(x - Math.sin(h) * t, z + Math.cos(h) * t)) return t; return 5.5; };
    const ways = [0, 1, -1, 2, -2, 3, -3, 4].map((i) => save.h + (i * Math.PI) / 4);
    const h = ways.find((a) => space(a) > 4.5) ?? ways.reduce((a, b) => (space(b) > space(a) ? b : a));
    Object.assign(this.me, { x, z, h, y: w.level(x, z, y) });
    this.cam.yaw = h;
  }

  private makeDome(): THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> {
    const c = document.createElement('canvas');
    [c.width, c.height] = [4, 256];
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const fade = g.createLinearGradient(0, 0, 0, 256);
    ([[0, '#6f97c4'], [0.3, '#a9c4da'], [0.46, '#f4f3ee'], [0.5, '#ffffff'], [1, '#ffffff']] as [number, string][]).forEach(([at, color]) => fade.addColorStop(at, color));
    g.fillStyle = fade;
    g.fillRect(0, 0, 4, 256);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 24), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.frustumCulled = false;
    dome.renderOrder = -1;
    return dome;
  }

  static attach(scene: THREE.Scene, g: Game): void {
    while (scene.children.length) g.scene.add(scene.children[0]);
  }

  install(all: Install[]): void {
    for (const f of all) { const made = f(this); if (made) this.features.push(made); }
    this.wake();
    this.park();
    this.save.bag = this.save.bag.filter((q) => this.goods.has(q.id));
    this.save.worn = this.save.worn.filter((id) => this.save.bag.some((q) => q.id === id));
    this.dress();
  }
  get world(): World { return this.w; }
  get hour(): number { return this.save.hour; }
  get day(): number { return this.save.day; }
  skip(hours: number): void {
    this.save.hour += hours;
    for (; this.save.hour >= 24; this.save.hour -= 24) this.save.day++;
  }
  get money(): number { return this.save.money; }
  get energy(): number { return this.save.energy; }
  get bag(): { id: string; n: number }[] { return this.save.bag; }
  get worn(): string[] { return this.save.worn; }
  feed(points: number): void {
    this.save.energy = clamp(this.save.energy + points, 0, 100);
  }
  give(id: string, n = 1): void {
    const had = this.save.bag.find((q) => q.id === id);
    if (had) had.n = Math.min(999, had.n + n);
    else if (this.goods.has(id)) this.save.bag.push({ id, n });
  }
  take(id: string, n = 1): boolean {
    const i = this.save.bag.findIndex((q) => q.id === id && q.n >= n);
    if (i < 0) return false;
    if ((this.save.bag[i].n -= n) < 1) {
      this.save.bag.splice(i, 1);
      if (this.save.worn.includes(id)) this.wear(id);
    }
    return true;
  }
  wear(id: string): void {
    const look = this.goods.get(id)?.look;
    if (!look) return;
    const on = this.save.worn.includes(id);
    this.save.worn = this.save.worn.filter((w) => w !== id && !Object.keys(this.goods.get(w)?.look ?? {}).some((k) => k in look));
    if (!on) this.save.worn.push(id);
    this.dress();
  }
  private dress(): void {
    this.me.human.dress(Object.assign({ ...PLAIN }, ...this.save.worn.map((id) => this.goods.get(id)?.look)) as Partial<Look>);
  }
  get busy(): boolean { return this.acting || this.list.open; }
  get audio(): { ctx: AudioContext; out: GainNode } | null { return this.sound; }

  /** Puts vehicles at the roadside, moved along the road to where no stall, door or other vehicle is. */
  private park(): void {
    const put = (kind: VehicleKind, x: number, z: number): void => {
      const n = this.w.nearest(x, z, 80, (r) => r.w > 3.5);
      if (!n) return;
      const { L, W } = SPECS[kind];
      const off = n.road.w / 2 - 0.4;
      const doors = this.w.raw.places.filter((p) => p.building >= 0 && Math.hypot(p.dx - n.x, p.dz - n.z) < 60);
      for (const s of [0, 5, -5, 10, -10, 16, -16, 24, -24]) {
        const [px, pz] = [n.x + n.dz * off + n.dx * s, n.z - n.dx * off + n.dz * s];
        const y = this.w.ground(px, pz);
        if (this.vehicles.some((v) => Math.hypot(v.x - px, v.z - pz) < 7) || doors.some((p) => Math.abs((px - p.dx) * n.dx + (pz - p.dz) * n.dz) < L + 1.4 && Math.hypot(px - p.dx, pz - p.dz) < 14) || (this.w.nearest(px, pz, 12)?.dist ?? 9) > n.road.w / 2 || [-L, 0, L].some((e) => this.w.push(px + n.dx * e, pz + n.dz * e, W + 0.25, y).hit || this.claims.some((c) => Math.hypot(c.x - px - n.dx * e, c.z - pz - n.dz * e) < c.r + W + 0.3))) continue;
        this.addVehicle(kind, px, pz, Math.atan2(n.dx, -n.dz));
        return;
      }
    };
    put('toto', this.me.x + 5, this.me.z);
    put('bike', this.me.x - 6, this.me.z + 4);
    put('car', this.me.x + 14, this.me.z + 12);
    this.w.raw.places.filter((p) => p.rank >= 2).forEach((p, i) => put((['toto', 'bike', 'car'] as VehicleKind[])[i % 3], p.dx, p.dz));
  }

  private trigger(code: string): void {
    this.keyed.get(code)?.();
    if (code === 'KeyE' || code === 'KeyF') this.useKey();
    if (code === 'KeyM') this.toggleMap();
    if (code === 'KeyH') this.horn();
    if (code === 'KeyV') this.mute();
    if (code === 'KeyT') this.skip(1);
    if (code === 'KeyC') this.cam.dist = this.cam.dist > 9 ? 3.6 : this.cam.dist + 2.6;
    if (code === 'KeyX' && this.job) this.endJob('Ride cancelled', 'सवारी छोड़ी');
  }

  private bind(): void {
    addEventListener('resize', () => this.resize());
    addEventListener('keydown', (e) => {
      if (!this.playing) return;
      if (this.list.open) { this.list.key(e.code); e.preventDefault(); return; }
      if (e.code === 'Escape' && this.big) { this.toggleMap(); e.preventDefault(); return; }
      if (e.repeat) return;
      if (this.acting) { this.hurry = true; return; }
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
      this.trigger(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('visibilitychange', () => {
      if (document.hidden) globalThis.speechSynthesis?.cancel();
      void (document.hidden ? this.sound?.ctx.suspend() : this.sound?.ctx.resume());
    });
    const view = $('view');
    addEventListener('click', () => this.list.click());
    addEventListener('wheel', (e) => { if (this.list.open) this.list.key(e.deltaY > 0 ? 'ArrowDown' : 'ArrowUp'); }, { passive: true });
    view.addEventListener('click', () => { if (this.playing && !this.big) void view.requestPointerLock?.()?.catch?.(() => undefined); });
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== view && !(e.buttons & 1 && e.target === view)) return;
      this.cam.yaw += e.movementX * 0.0026;
      this.cam.pitch = clamp(this.cam.pitch + e.movementY * 0.002, -0.12, 1.1);
      this.cam.idle = 0;
    });
    const map = $('map') as HTMLCanvasElement;
    map.addEventListener('wheel', (e) => { this.zoom = clamp(this.zoom * (e.deltaY > 0 ? 0.87 : 1.15), 0.09, 2.5); });
    map.addEventListener('click', (e) => {
      this.guide({ x: this.me.x + (e.clientX - innerWidth / 2) / this.zoom, z: this.me.z + (e.clientY - innerHeight / 2) / this.zoom });
    });
    document.querySelectorAll('#quick button[data-key]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.playing || this.list.open || this.acting) return;
      const code = (b as HTMLElement).dataset.key;
      if (code) this.trigger(code);
    }));
    $('clear-route').addEventListener('click', (e) => { e.stopPropagation(); this.guide(null); });
    $('close-map').addEventListener('click', (e) => { e.stopPropagation(); if (this.big) this.toggleMap(); });
    addEventListener('pagehide', () => this.store());
  }

  private resize(): void {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  start(): void {
    [this.playing, this.view, this.slow] = [true, null, 0];
    $('title').hidden = true;
    $('hud').hidden = false;
    const ctx = new AudioContext();
    const [osc, gain, low] = [ctx.createOscillator(), ctx.createGain(), ctx.createBiquadFilter()];
    osc.type = 'sawtooth';
    low.frequency.value = 420;
    gain.gain.value = 0;
    const out = ctx.createGain();
    out.gain.value = this.save.quiet ? 0 : 1;
    out.connect(ctx.destination);
    osc.connect(low).connect(gain).connect(out);
    osc.start();
    this.sound = { ctx, osc, gain, out };
    const { x, z } = this.me;
    const [toto] = this.vehicles.filter((v) => v.kind === 'toto' && !v.ai).map((v) => Math.round(Math.hypot(v.x - x, v.z - z))).sort((a, b) => a - b);
    const [en, hi] = Math.hypot(x, z) < 60 ? ['Welcome to Kargil Chowk.', 'कारगिल चौक में स्वागत है।'] : ['Welcome back to Godda.', 'गोड्डा में फिर स्वागत है।'];
    if (toto === undefined) this.say(en, hi);
    else if (toto < 15) this.say(`${en} The toto beside you is yours: press E.`, `${hi} बगल वाला टोटो आपका है: E दबाइए।`);
    else this.say(`${en} Your toto waits ${toto} m away.`, `${hi} आपका टोटो ${toto} मीटर दूर खड़ा है।`);
  }

  tone(freqs: number[], secs: number, vol = 0.07, type: OscillatorType = 'square'): void {
    if (!this.sound) return;
    const { ctx, out } = this.sound;
    for (const f of freqs) {
      const [o, g] = [ctx.createOscillator(), ctx.createGain()];
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + secs);
      o.connect(g).connect(out);
      o.start();
      o.stop(ctx.currentTime + secs);
    }
  }

  noise(freq: number, secs: number, vol = 0.1): void {
    if (!this.sound) return;
    const { ctx, out } = this.sound;
    const data = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * secs), ctx.sampleRate);
    data.getChannelData(0).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); });
    const [src, band, g] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain()];
    src.buffer = data;
    band.type = 'bandpass';
    band.frequency.value = freq;
    g.gain.value = vol;
    src.connect(band).connect(g).connect(out);
    src.start();
  }

  /** Goes round: sounds only, sounds with a speaking voice, silence. The choice is saved. */
  private mute(): void {
    const { save } = this;
    [save.quiet, save.voice] = save.quiet ? [false, false] : [save.voice, !save.voice];
    if (this.sound) this.sound.out.gain.value = save.quiet ? 0 : 1;
    if (!save.voice) globalThis.speechSynthesis?.cancel();
    this.say(...(save.quiet ? ['Sound off', 'आवाज़ बंद'] : save.voice ? ['Sounds and a speaking voice', 'आवाज़ और बोली चालू'] : ['Sounds without the speaking voice', 'आवाज़ चालू, बोली बंद']) as [string, string]);
  }

  speak(text: string, lang: 'hi-IN' | 'en-IN' = 'hi-IN'): void {
    if (!this.save.voice) return;
    const voice = globalThis.speechSynthesis?.getVoices().find((v) => v.localService && v.lang.replace('_', '-').startsWith(lang));
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(text.slice(0, 300));
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  menu(en: string, hi: string, items: Choice[]): Promise<number> {
    this.keys.clear();
    return this.list.ask(en, hi, items);
  }

  /** Runs a function every frame until it gives true. */
  private until(fn: (dt: number) => boolean): Promise<void> {
    return new Promise((done) => {
      const step = (dt: number): void => { if (fn(dt)) { this.steps.delete(step); done(); } };
      this.steps.add(step);
    });
  }

  private readonly stage: Stage = {
    wait: (secs) => { let left = secs; return this.until((dt) => (left -= dt) <= 0); },
    tween: (secs, fn) => { let t = 0; return this.until((dt) => { t = Math.min(1, t + dt / Math.max(0.01, secs)); fn(t); return t >= 1; }); },
    face: (who, x, z) => {
      let left = 0.3;
      const [tx, tz] = this.frame(who, x, z);
      return this.until((dt) => { this.steer(who, tx, tz, 0, dt); return (left -= dt) <= 0; });
    },
    go: (who, x, z, speed = 1.5) => {
      let left = 14;
      const [tx, tz] = this.frame(who, x, z);
      return this.until((dt) => {
        const gap = this.steer(who, tx, tz, speed, dt);
        if (gap > 0.05 && (left -= dt) > 0) return false;
        if (who === 'me') this.me.v = 0;
        else who.pace = 0;
        return true;
      });
    },
  };

  /** The player's points are room coordinates inside a room; fixed at the start, since the walk may lead outside. */
  private frame(who: Human | 'me', x: number, z: number): [number, number] {
    return who === 'me' && this.me.room ? this.me.room.world(x, z) : [x, z];
  }

  /** Turns someone towards a point and moves them along; gives the distance left. */
  private steer(who: Human | 'me', x: number, z: number, speed: number, dt: number): number {
    const { me } = this;
    const o = who === 'me' ? null : who.object;
    const [dx, dz] = [x - (o ? o.position.x : me.x), z - (o ? o.position.z : me.z)];
    const d = Math.hypot(dx, dz);
    const h = Math.atan2(dx, -dz);
    const s = Math.min(d, speed * dt);
    if (d > 0.03) {
      if (o) o.rotation.y += turn(o.rotation.y, -h) * Math.min(1, dt * 12);
      else me.h += turn(me.h, h) * Math.min(1, dt * 12);
    }
    if (speed && d > 1e-4) {
      if (o) {
        o.position.x += (dx / d) * s;
        o.position.z += (dz / d) * s;
        if (o.parent === this.scene) o.position.y = this.w.level(o.position.x, o.position.z, o.position.y + 0.3);
        (who as Human).pace = speed;
      } else {
        [me.x, me.z, me.v] = [me.x + (dx / d) * s, me.z + (dz / d) * s, speed];
        me.y = this.w.level(me.x, me.z, me.y + 0.3);
      }
    }
    return d - s;
  }

  async act(run: (stage: Stage) => Promise<void>): Promise<void> {
    if (this.acting) return;
    [this.acting, this.hurry, this.me.v] = [true, false, 0];
    this.keys.clear();
    try { await run(this.stage); } catch (e) { console.error(e); }
    [this.acting, this.hurry, this.me.v] = [false, false, 0];
    this.me.human.act(null);
  }

  pay(rupees: number): boolean {
    if (this.save.money < rupees) { this.say(`That costs ₹${rupees}. You have ₹${this.save.money}`, `पैसे कम हैं: ₹${rupees} चाहिए`); return false; }
    this.save.money -= rupees;
    return true;
  }
  earn(rupees: number): void {
    this.save.money += Math.max(0, Math.round(rupees));
  }
  state<T extends object>(name: string, read: (raw: unknown) => T): T {
    const v = read(this.save.more[name]);
    this.save.more[name] = v;
    return v;
  }
  panel(id: string): HTMLElement {
    const had = document.getElementById(id);
    if (had) return had;
    const box = document.createElement('div');
    box.id = id;
    $('hud').append(box);
    return box;
  }
  key(code: string, run: () => void): void {
    this.keyed.set(code, run);
  }
  addVehicle(kind: VehicleKind, x: number, z: number, h: number, mesh: THREE.Object3D = makeVehicle(kind, this.vehicles.length * 31)): Vehicle {
    this.scene.add(mesh);
    const v: Vehicle = { kind, mesh, x, z, h, v: 0, ai: null, driver: null };
    this.vehicles.push(v);
    return v;
  }
  removeVehicle(v: { mesh: THREE.Object3D }): void {
    const i = this.vehicles.findIndex((q) => q.mesh === v.mesh);
    if (i < 0 || this.me.ride?.mesh === v.mesh) return;
    scrap(this.vehicles.splice(i, 1)[0].mesh);
  }

  private pick(): Use | null {
    const { me } = this;
    let [best, bd]: [Use | null, number] = [null, 1e9];
    for (const u of this.uses) {
      const d = Math.hypot(u.x - me.x, u.z - me.z);
      if (d > u.r || d >= bd || (me.ride && !u.riding) || (u.y !== undefined && Math.abs(u.y - me.y) > 1.5) || (u.when && !u.when())) continue;
      [best, bd] = [u, d];
    }
    return best;
  }
  private parked(): Vehicle | undefined {
    const { me } = this;
    if (me.room) return undefined;
    const gap = (q: Vehicle): number => Math.hypot(q.x - me.x, q.z - me.z);
    return this.vehicles.filter((q) => !q.ai && gap(q) < 3 + SPECS[q.kind].L).sort((a, b) => gap(a) - gap(b))[0];
  }
  private useKey(): void {
    const { me } = this;
    if (me.carrier) return me.carrier.leave();
    const u = this.pick();
    if (u) return void u.run();
    if (me.ride || this.parked()) return this.swap();
    const room = me.room;
    if (!room) return;
    const { door } = room.plan;
    void this.act(async (s) => {
      if (room.local(me.x, me.z)[1] < -1) await s.go('me', door, -0.8, 2.6);
      await s.go('me', door, 1.7, 2.6);
    });
  }

  private horn(): void {
    const kind = this.me.ride?.kind;
    if (!kind) return;
    this.tone(kind === 'bike' ? [620] : kind === 'car' ? [410, 520] : [480, 610], 0.45);
    this.walkers.forEach((p) => { if (Math.hypot(p.x - this.me.x, p.z - this.me.z) < 12) p.dodge = 1.6; });
  }

  say(en: string, hi: string): void {
    const box = document.createElement('p');
    const small = document.createElement('small');
    box.textContent = hi;
    small.textContent = en;
    box.append(small);
    $('toasts').append(box);
    while ($('toasts').children.length > 3) $('toasts').firstElementChild?.remove();
    setTimeout(() => box.remove(), 5200);
  }

  private pose(road: Road, s: number, dir: 1 | -1, off: number): [number, number, number] {
    const p = road.pts;
    let d = dir > 0 ? s : road.len - s;
    let i = 0;
    let l = Math.hypot(p[2] - p[0], p[3] - p[1]);
    while (d > l && i + 5 < p.length) { d -= l; i += 2; l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); }
    const [dx, dz] = [((p[i + 2] - p[i]) / (l || 1)) * dir, ((p[i + 3] - p[i + 1]) / (l || 1)) * dir];
    const t = clamp(d / (l || 1), 0, 1);
    return [p[i] + (p[i + 2] - p[i]) * t + dz * off, p[i + 1] + (p[i + 3] - p[i + 1]) * t - dx * off, Math.atan2(dx, -dz)];
  }

  private refresh(): void {
    this.near = this.w.raw.roads.filter((r) => r.main && r.len > 14 && !['steps', 'path'].includes(r.cls) && Math.hypot(r.pts[0] - this.me.x, r.pts[1] - this.me.z) < 380);
  }

  private track(walk: boolean, wide: boolean): Track | null {
    const list = wide ? this.near.filter((r) => r.w >= 5) : this.near;
    for (let tries = 0; tries < 8 && list.length; tries++) {
      const road = list[Math.floor(this.r() * list.length)];
      const dir = this.r() < 0.5 ? 1 : -1;
      const s = this.r() * road.len;
      const [x, z] = this.pose(road, s, dir, 0);
      if (Math.hypot(x - this.me.x, z - this.me.z) > (this.frames < 5 ? 14 : 70)) return { road, dir, s, off: walk ? (road.w / 2 + 0.5) * (this.r() < 0.5 ? 1 : -1) : road.w * 0.24, pace: walk ? 0.9 + this.r() * 0.7 : 0.75 + this.r() * 0.4 };
    }
    return null;
  }

  private addTraffic(kind: VehicleKind): void {
    const ai = this.track(false, kind === 'bus' || kind === 'truck');
    if (!ai) return;
    const seed = this.vehicles.length * 17 + 3;
    const mesh = new THREE.Group().add(makeVehicle(kind, seed));
    const driver = new Human(seed);
    driver.seat(true);
    this.board(driver, mesh, SPECS[kind].seat);
    if (kind === 'toto' || (kind === 'bike' && seed % 2)) {
      const extra = new Human(seed + 1);
      extra.seat(true);
      extra.update(0, 0);
      this.board(extra, mesh, SPECS[kind].back);
    }
    this.scene.add(mesh);
    this.vehicles.push({ kind, mesh, x: 0, z: 0, h: 0, v: 3, ai, driver });
  }

  private addWalker(i: number): void {
    const track = this.track(true, false);
    if (!track) return;
    const human = new Human(i + 40);
    this.scene.add(human.object);
    this.walkers.push({ human, x: 0, z: 0, track, dodge: 0 });
  }

  private board(h: Human, to: THREE.Object3D, seat: [number, number, number]): void {
    h.object.position.set(seat[0], seat[1] - 0.86, seat[2]);
    h.object.rotation.set(0, 0, 0);
    to.add(h.object);
  }

  private advance(t: Track, d: number, walk: boolean, wide: boolean): boolean {
    t.s += d;
    if (t.s < t.road.len) return true;
    const node = t.dir > 0 ? t.road.b : t.road.a;
    const next = this.w.raw.nodes[node].roads.map((id) => this.w.raw.roads[id]).filter((r) => r.main && !['steps', 'path'].includes(r.cls) && (!wide || r.w >= 5));
    const pick = next.filter((r) => r !== t.road);
    const road = pick.length ? pick[Math.floor(this.r() * pick.length)] : t.road;
    if (!next.length) return false;
    t.s -= t.road.len;
    t.dir = road.a === node && !(road === t.road && t.dir < 0 && road.a !== road.b) ? 1 : -1;
    t.off = walk ? (road.w / 2 + 0.5) * Math.sign(t.off) : road.w * 0.24;
    t.road = road;
    return true;
  }

  swap(): void {
    const me = this.me;
    if (me.ride) {
      const v = me.ride;
      if (Math.abs(v.v) > 3) return this.say('Slow down first', 'पहले धीरे कीजिए');
      if (this.job?.stage === 'ride') return this.say('Your passenger is still seated', 'सवारी अभी बैठी है');
      const at = this.w.push(v.x + Math.cos(v.h) * (SPECS[v.kind].W + 0.7), v.z + Math.sin(v.h) * (SPECS[v.kind].W + 0.7), 0.35);
      Object.assign(me, { x: at.x, z: at.z, y: this.w.road(at.x, at.z), ride: null, v: 0 });
      v.v = 0;
      me.human.seat(false);
      this.scene.add(me.human.object);
      this.lamp.intensity = 0;
      if (this.job) this.endJob('Ride cancelled', 'सवारी छोड़ी');
      return;
    }
    const v = this.parked();
    if (!v) return;
    me.ride = v;
    me.human.seat(true);
    this.board(me.human, v.mesh, SPECS[v.kind].seat);
    this.gap = 3;
    this.say('W A S D drive, H horn', `${v.hi ?? SPECS[v.kind].hi} चालू। W A S D से चलाइए, H हॉर्न`);
  }

  guide(to: { x: number; z: number } | null): void {
    this.aim = to;
    this.route = to ? this.w.route(this.me.x, this.me.z, to.x, to.z).pts : [];
  }

  /** Rides only use places whose door can be reached from a connected street. */
  rideable(p: Place): boolean {
    return p.cat !== 'locality' && Boolean(this.w.nearest(p.dx, p.dz, 9, (r) => r.main && r.w >= 4));
  }

  private newJob(): void {
    const { x, z } = this.me;
    const d = (p: Place): number => Math.hypot(p.dx - x, p.dz - z);
    const from = this.w.raw.places.filter((p) => d(p) > 35 && d(p) < 420 && this.rideable(p));
    if (!from.length) return;
    const p = from[Math.floor(this.r() * from.length)];
    const human = new Human(Math.floor(this.r() * 900) + 100);
    human.object.position.set(p.dx, this.feet(p.dx, p.dz), p.dz);
    this.scene.add(human.object);
    this.job = { stage: 'pickup', from: p, to: null, human, fare: 0, left: 0, busy: false };
    this.guide({ x: p.dx, z: p.dz });
    this.say(`Passenger waiting at ${p.name}`, `सवारी इंतज़ार कर रही है: ${p.nameHi || p.name}`);
  }

  private async runJob(dt: number): Promise<void> {
    const [job, v] = [this.job, this.me.ride];
    if (!job || !v || job.busy) return;
    const goal = job.to ?? job.from;
    const h = job.human;
    if (job.stage === 'pickup') {
      h.object.rotation.y = -Math.atan2(v.x - h.object.position.x, h.object.position.z - v.z);
      if (Math.hypot(v.x - goal.dx, v.z - goal.dz) < 26) h.gesture(0.5);
      h.update(dt, 0);
    } else {
      job.left -= dt;
      h.update(dt, 0);
    }
    if (Math.hypot(v.x - goal.dx, v.z - goal.dz) > 11 || Math.abs(v.v) > 0.9) return;
    job.busy = true;
    v.v = 0;
    const side = new THREE.Vector3(v.x - Math.cos(v.h) * 1.3, 0, v.z - Math.sin(v.h) * 1.3);
    if (job.stage === 'pickup') {
      await this.walk(h, side);
      if (this.job !== job) return;
      h.seat(true);
      h.update(0, 0);
      this.board(h, v.mesh, SPECS[v.kind].back);
      const far = this.w.raw.places.filter((p) => p.rank >= 1 && p !== job.from && this.rideable(p) && Math.hypot(p.dx - v.x, p.dz - v.z) > 450 && Math.hypot(p.dx - v.x, p.dz - v.z) < 2600);
      job.to = far[Math.floor(this.r() * far.length)] ?? this.w.raw.places[0];
      job.stage = 'ride';
      this.guide({ x: job.to.dx, z: job.to.dz });
      const len = this.w.route(v.x, v.z, job.to.dx, job.to.dz).len;
      job.fare = 10 + Math.round((len / 1000) * 2.4) * 5;
      job.left = len / 4.6 + 35;
      this.say(`Take me to ${job.to.name}, please. ₹${job.fare}`, `भैया, ${job.to.nameHi || job.to.name} चलिए। ₹${job.fare}`);
    } else {
      this.scene.add(h.object);
      h.seat(false);
      h.object.position.copy(side).setY(this.seen(side.x, side.z));
      h.gesture(1.6);
      for (let i = 0; i < 48; i++) { h.update(1 / 30, 0); await new Promise((ok) => setTimeout(ok, 33)); }
      const tip = job.left > 0 ? Math.max(5, Math.round(job.fare * 0.25)) : 0;
      this.save.money += job.fare + tip;
      this.save.trips++;
      this.tone([660, 880], 0.5, 0.05);
      this.endJob(`Paid ₹${job.fare}${tip ? ` and a ₹${tip} tip for a quick ride` : ''}`, `धन्यवाद भैया! ₹${job.fare + tip} मिले`, goal);
      return;
    }
    job.busy = false;
  }

  private async walk(h: Human, to: THREE.Vector3): Promise<void> {
    const o = h.object;
    for (let i = 0; i < 240; i++) {
      const [dx, dz] = [to.x - o.position.x, to.z - o.position.z];
      const d = Math.hypot(dx, dz);
      if (d < 0.15) return;
      const s = Math.min(d, 0.085);
      o.position.set(o.position.x + (dx / d) * s, 0, o.position.z + (dz / d) * s);
      o.position.y = this.feet(o.position.x, o.position.z);
      o.rotation.y = -Math.atan2(dx, -dz);
      h.update(1 / 60, 2.4);
      await new Promise((ok) => requestAnimationFrame(ok));
    }
  }

  private endJob(en: string, hi: string, at?: Place): void {
    const h = this.job?.human;
    this.job = null;
    this.guide(null);
    this.gap = 6;
    this.say(en, hi);
    this.store();
    if (h && at) void this.walk(h, new THREE.Vector3(at.dx, 0, at.dz)).then(() => this.scene.remove(h.object));
    else h?.object.removeFromParent();
  }

  /** Whoever leaves the game inside a building starts again at its door, and in a train at the place where they got on. */
  store(): void {
    const { me: { x, z, room, carrier }, save } = this;
    if (room) [save.x, save.z, save.h] = [...room.world(room.plan.door, 1.1), -room.plan.ry];
    else if (!carrier) Object.assign(save, { x, z, h: turn(0, this.cam.yaw) });
    this.kept = this.time;
    try { localStorage.setItem(SAVE, JSON.stringify(this.save)); } catch { this.say('Progress could not be saved', 'खेल सेव नहीं हुआ'); }
  }

  private drive(v: Vehicle, dt: number, mx: number, my: number): void {
    const s = SPECS[v.kind];
    const brake = this.keys.has('Space');
    const push = my > 0 ? s.acc * (1 - Math.max(0, v.v) / s.max) : my < 0 ? (v.v > 0.3 ? -9 : -s.acc * 0.6 * (1 + v.v / 4)) : 0;
    v.v += push * dt * Math.abs(my);
    v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), ((my ? 0.15 : 1.1) + (brake ? 11 : 0)) * dt);
    const angle = (mx * 0.62) / (1 + Math.abs(v.v) * 0.11);
    v.h += (v.v / (s.L * 1.5)) * Math.tan(angle) * dt;
    let [x, z] = [v.x + Math.sin(v.h) * v.v * dt, v.z - Math.cos(v.h) * v.v * dt];
    for (const k of [1, -1, 0]) {
      const [ox, oz] = [Math.sin(v.h) * (s.L - s.W) * k, -Math.cos(v.h) * (s.L - s.W) * k];
      const p = this.w.push(x + ox, z + oz, s.W);
      if (!p.hit) continue;
      [x, z] = [p.x - ox, p.z - oz];
      if (Math.abs(v.v) > 4) this.tone([90, 70], 0.25, 0.12);
      v.v *= 1 - Math.min(0.9, 6 * dt + Math.abs(v.v) * 0.03);
    }
    for (const o of this.vehicles) {
      const gap = s.L * 0.7 + SPECS[o.kind].L * 0.7;
      const d = Math.hypot(o.x - x, o.z - z);
      if (o === v || d > gap || d < 0.01) continue;
      [x, z] = [o.x + ((x - o.x) / d) * gap, o.z + ((z - o.z) / d) * gap];
      v.v *= 0.6;
    }
    const deep = this.w.depth(x, z, this.w.road(x, z));
    if (this.w.buildingAt(x, z) || (deep > 0.4 && deep > this.w.depth(v.x, v.z, this.w.road(v.x, v.z)))) [x, z, v.v] = [v.x, v.z, 0];
    const e = this.w.raw.bounds;
    [v.x, v.z] = [clamp(x, e.minX + 50, e.maxX - 50), clamp(z, e.minZ + 50, e.maxZ - 50)];
  }

  /** Height of the ground or street as it is drawn. */
  private seen(x: number, z: number): number {
    const y = this.w.road(x, z);
    return Math.abs(x - this.me.x) + Math.abs(z - this.me.z) > 140 ? y + 0.12 : this.city.paving.top(x, z, y);
  }

  /** Where someone stands: the street as it is drawn, or a floor or step up to about a metre above it. */
  private feet(x: number, z: number): number {
    return Math.max(this.seen(x, z), this.w.level(x, z, this.w.ground(x, z) + 0.6));
  }

  private settle(o: THREE.Object3D, x: number, z: number, h: number, L: number): void {
    const [fx, fz] = [Math.sin(h) * L, -Math.cos(h) * L];
    const [a, b] = [this.seen(x + fx, z + fz), this.seen(x - fx, z - fz)];
    o.position.set(x, (a + b) / 2 + 0.01, z);
    o.rotation.set(Math.atan2(a - b, L * 2), -h, 0, 'YXZ');
  }

  update(dt: number): void {
    const { me, cam, w } = this;
    this.frames++;
    if (this.playing) this.time += dt;
    for (const step of [...this.steps]) step(this.hurry ? dt * 6 : dt);
    const held = (...k: string[]): number => (this.playing && !this.big && !this.busy && k.some((c) => this.keys.has(c)) ? 1 : 0);
    const [mx, my] = [held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'), held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')];
    cam.idle += dt;
    if (me.carrier) {
      Object.assign(me, me.carrier.pose(), { v: 0 });
      me.human.object.position.set(me.x, me.y, me.z);
      me.human.object.rotation.set(0, -me.h, 0);
      me.human.update(dt, 0);
    } else if (me.ride) {
      this.drive(me.ride, dt, mx, my);
      Object.assign(me, { x: me.ride.x, z: me.ride.z, h: me.ride.h, v: me.ride.v, y: w.road(me.ride.x, me.ride.z) });
      if (cam.idle > 1.2) cam.yaw += turn(cam.yaw, me.h) * (1 - Math.exp(-3 * dt));
      me.human.update(dt, 0);
      if (['toto', 'auto'].includes(me.ride.kind)) {
        if (this.job) void this.runJob(dt);
        else if ((this.gap -= dt) < 0) { this.gap = 8; this.newJob(); }
      }
    } else {
      if (!this.acting) {
        const go = mx || my ? (held('ShiftLeft', 'ShiftRight') && this.save.energy > 15 ? 5.6 : 2.3) : 0;
        me.v += (go - me.v) * (1 - Math.exp(-10 * dt));
        if (go) me.h += turn(me.h, cam.yaw + Math.atan2(mx, my)) * (1 - Math.exp(-11 * dt));
        const p = w.walk(me.x, me.y, me.z, Math.sin(me.h) * me.v * dt, -Math.cos(me.h) * me.v * dt, 0.34);
        const e = w.raw.bounds;
        [me.x, me.z] = [clamp(p.x, e.minX + 50, e.maxX - 50), clamp(p.z, e.minZ + 50, e.maxZ - 50)];
        me.y += clamp(p.y - me.y, -8 * dt, 4.5 * dt);
      }
      const up = me.room ? 0 : this.city.paving.top(me.x, me.z, me.y) - me.y;
      me.lift += (up - me.lift) * (1 - Math.exp(-14 * dt));
      me.human.object.position.set(me.x, me.y + me.lift + 0.015, me.z);
      me.human.object.rotation.set(0, -me.h, 0);
      me.human.update(dt, me.v);
    }
    for (const v of this.vehicles) {
      if (v.ai) {
        const wide = v.kind === 'bus' || v.kind === 'truck';
        const [fx, fz] = [Math.sin(v.h), -Math.cos(v.h)];
        let want = Math.min(SPECS[v.kind].max * 0.6, v.ai.road.w > 6 ? 9 : 5) * v.ai.pace;
        const blocks = (x: number, z: number, room: number): void => {
          const [dx, dz] = [x - v.x, z - v.z];
          const f = dx * fx + dz * fz;
          if (f > 0 && f < room + v.v && Math.abs(dx * fz - dz * fx) < 1.5) want = Math.min(want, Math.max(0, f - room) * 0.9);
        };
        if (!me.room && !me.carrier) blocks(me.x, me.z, SPECS[v.kind].L + 2.6);
        for (const s of this.stops) if (s.on) blocks(s.x, s.z, SPECS[v.kind].L + s.r);
        for (const o of this.vehicles) if (o !== v) blocks(o.x, o.z, SPECS[v.kind].L + SPECS[o.kind].L + 0.9);
        v.v += clamp(want - v.v, -9 * dt, 2.2 * dt);
        if (Math.hypot(v.x - me.x, v.z - me.z) > 430 || !this.advance(v.ai, v.v * dt, false, wide)) v.ai = this.track(false, wide) ?? v.ai;
        const [x, z, h] = this.pose(v.ai.road, v.ai.s, v.ai.dir, v.ai.off);
        const jump = Math.hypot(x - v.x, z - v.z) > 12;
        [v.x, v.z] = jump ? [x, z] : [v.x + (x - v.x) * Math.min(1, 7 * dt), v.z + (z - v.z) * Math.min(1, 7 * dt)];
        v.h = jump ? h : v.h + turn(v.h, h) * Math.min(1, 6 * dt);
        v.driver?.update(dt, 0);
      }
      this.settle(v.mesh, v.x, v.z, v.h, SPECS[v.kind].L * 0.7);
    }
    for (const p of this.walkers) {
      const held = [...this.stops].some((s) => s.on && Math.hypot(p.x - s.x, p.z - s.z) < s.r + 1);
      if (Math.hypot(p.x - me.x, p.z - me.z) > 400 || !this.advance(p.track, held ? 0 : p.track.pace * dt, true, false)) p.track = this.track(true, false) ?? p.track;
      const [x, z, h] = this.pose(p.track.road, p.track.s, p.track.dir, p.track.off + Math.sign(p.track.off) * Math.min(1, p.dodge) * 1.3);
      const free = w.push(x, z, 0.3);
      const jump = Math.hypot(free.x - p.x, free.z - p.z) > 9;
      [p.x, p.z] = jump ? [free.x, free.z] : [p.x + (free.x - p.x) * Math.min(1, 5 * dt), p.z + (free.z - p.z) * Math.min(1, 5 * dt)];
      p.dodge = Math.max(0, p.dodge - dt);
      if (me.ride && Math.abs(me.v) > 2.5 && Math.hypot(p.x - me.x, p.z - me.z) < 2.6 && !p.dodge) {
        p.dodge = 2.5;
        p.human.gesture(1.2);
        this.say('Hey, watch the road, brother!', 'अरे भैया, देख के चलाइए!');
      }
      p.human.object.position.set(p.x, this.seen(p.x, p.z) + 0.015, p.z);
      p.human.object.rotation.y = -h;
      p.human.update(dt, held ? 0 : p.track.pace);
    }
    this.rooms.update(this.hurry ? dt * 3 : dt);
    for (const f of this.features) f.update?.(dt);
    this.look(dt);
    this.rooms.clip(this.camera.position);
    this.shine(dt);
    if ((this.slow -= dt) < 0) { this.slow = 0.4; this.second(); }
    this.hud();
    if (this.sound) {
      const s = me.ride ? SPECS[me.ride.kind] : null;
      this.sound.osc.frequency.setTargetAtTime(s ? (s.tone || 130) + Math.abs(me.v) * 5 : 40, this.sound.ctx.currentTime, 0.08);
      this.sound.gain.gain.setTargetAtTime(s && this.playing ? (s.tone ? 0.05 : 0.012) + Math.abs(me.v) * 0.0012 : 0, this.sound.ctx.currentTime, 0.1);
    }
    this.renderer.render(this.scene, this.camera);
  }

  /** How much steeper the camera must look to see over the vehicles standing behind the player. */
  private over(y: number, pitch: number, want: number): number {
    const { me, cam } = this;
    let steep = pitch;
    for (const v of this.vehicles) {
      if (v === me.ride || Math.hypot(v.x - me.x, v.z - me.z) > want + 5) continue;
      const { L, W } = SPECS[v.kind];
      const top = me.y + (v.kind === 'bus' || v.kind === 'truck' ? 3.3 : 2) + 0.2 - y;
      for (let t = 0.6; t < want; t += 0.3) {
        const flat = t * Math.cos(pitch);
        const [dx, dz] = [me.x - Math.sin(cam.yaw) * flat - v.x, me.z + Math.cos(cam.yaw) * flat - v.z];
        if (Math.abs(dx * Math.cos(v.h) + dz * Math.sin(v.h)) > W + 0.35 || Math.abs(dx * Math.sin(v.h) - dz * Math.cos(v.h)) > L + 0.35) continue;
        steep = Math.max(steep, Math.atan2(top, flat));
        break;
      }
    }
    return Math.min(1.05, steep) - pitch;
  }

  /** How far behind the player the camera can go before a wall or the roof of a porch comes between them. */
  private clear(y: number, fx: number, fz: number, up: number, want: number): number {
    const { me, w, city } = this;
    const shut = (t: number): boolean => {
      const [x, z, h] = [me.x - fx * t, me.z - fz * t, y + up * t];
      const b = w.buildingAt(x, z);
      return (b !== null && h < b.y + b.h + 0.3) || Math.abs(h - city.roofs.over(x, z)) < 0.35;
    };
    for (let t = 0.6; t < want; t += 0.35) {
      if (!shut(t)) continue;
      let free = t - 0.35;
      for (let part = 0.175; part > 0.02; part /= 2) if (!shut(free + part)) free += part;
      return Math.max(0.5, free - 0.3);
    }
    return want;
  }

  private look(dt: number): void {
    const { me, cam, w } = this;
    const { room, carrier } = me;
    const y = me.y + (carrier?.seated ? 1.12 : me.ride ? 1.9 : 1.55);
    const want = carrier ? carrier.dist ?? 3 : room ? Math.min(cam.dist, 4.4) : cam.dist + (me.ride ? SPECS[me.ride.kind].L * 1.4 : 0);
    const base = room ? Math.max(cam.pitch, 0.16) : cam.pitch;
    cam.over += (Math.max(0, room || carrier ? 0 : this.over(y, base, want)) - cam.over) * (1 - Math.exp(-8 * dt));
    const pitch = base + cam.over;
    const [fx, fz, up] = [Math.sin(cam.yaw) * Math.cos(pitch), -Math.cos(cam.yaw) * Math.cos(pitch), Math.sin(pitch)];
    const free = room || carrier ? want : this.clear(y, fx, fz, up, want);
    cam.reach = carrier || (free < want && free < cam.reach) ? free : cam.reach + (free - cam.reach) * (1 - Math.exp(-5 * dt));
    const d = cam.reach;
    const [x, z] = [me.x - fx * d, me.z - fz * d];
    const lift = me.ride ? Math.max(0, 4.2 - d) * 0.8 : Math.max(0, 1.6 - d) * 0.5;
    const roof = this.city.roofs.over(x, z);
    this.camera.position.set(x, Math.min(Math.max(y + up * d, w.ground(x, z) + 0.45) + lift, roof > y ? roof - 0.3 : Infinity), z);
    this.camera.lookAt(me.x + fx * 4, y - up * 4 + 0.2 - lift * 0.4, me.z + fz * 4);
    if (this.view) { this.camera.position.set(this.view[0], this.view[1], this.view[2]); this.camera.lookAt(this.view[3], this.view[4], this.view[5]); }
    this.dome.position.copy(this.camera.position);
  }

  /** What the world is drawn around: the player, or the chowk behind the title. */
  private get centre(): { x: number; y: number; z: number } {
    return this.playing ? this.me : { x: 0, y: this.w.ground(0, 0), z: 0 };
  }

  private shine(dt: number): void {
    if (this.playing) this.skip(dt / 150);
    if (this.playing) this.save.energy = Math.max(0, this.save.energy - dt / 27);
    const hour = this.save.hour;
    const a = ((hour - 6.35) / 10.75) * Math.PI;
    const high = Math.sin(a) * 0.72;
    const day = clamp(high * 4 + 0.35, 0, 1);
    const gold = clamp(1 - high * 2.6, 0, 1) * day;
    this.light = day;
    const { x, y, z } = this.centre;
    this.sun.position.set(x + Math.cos(a) * 180, y + Math.max(0.12, high) * 200, z + 95);
    this.sun.target.position.set(x, y, z);
    this.sun.color.setRGB(1, 0.93 - gold * 0.25, 0.82 - gold * 0.42);
    if (day < 0.12) this.sun.color.set('#9db4e0');
    this.sun.intensity = 0.55 + day * 2.5;
    this.sky.intensity = 0.8 + day * 1.1;
    const haze = new THREE.Color().setRGB(0.045 + day * 0.72 + gold * 0.1, 0.055 + day * 0.73, 0.1 + day * 0.68 - gold * 0.14, THREE.SRGBColorSpace);
    this.scene.background = haze;
    this.dome.material.color.copy(haze);
    daylight.color.copy(haze).multiplyScalar(1.12);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(haze);
    fog.near = hour > 5 && hour < 9 ? 25 : 90;
    fog.far = hour > 5 && hour < 9 ? 700 + (hour - 5) * 330 : 2300;
    this.city.walls.emissiveIntensity = (1 - day) * 1.1;
    if (this.me.ride) {
      this.lamp.intensity = (1 - day) * 90;
      this.lamp.position.set(x + Math.sin(this.me.h), y + 1.1, z - Math.cos(this.me.h));
      this.lamp.target.position.set(x + Math.sin(this.me.h) * 14, y, z - Math.cos(this.me.h) * 14);
    }
  }

  private second(): void {
    const { x, z } = this.centre;
    this.refresh();
    this.city.signs.update(x, z);
    for (const f of this.features) f.slow?.();
    if (this.playing && this.time - this.kept > 20) this.store();
    for (const s of this.city.streamed) s.o.visible = Math.hypot(s.x - x, s.z - z) < s.far;
    if (this.aim) {
      if (Math.hypot(this.aim.x - x, this.aim.z - z) < 14 && !this.job) this.guide(null);
      else this.route = this.w.route(x, z, this.aim.x, this.aim.z).pts;
    }
    if (!this.playing) return;
    for (const p of this.w.raw.places)
      if (Math.hypot(p.dx - x, p.dz - z) < 24 && !this.save.found.includes(p.id)) {
        this.save.found.push(p.id);
        if (p.rank > 0) this.say(`Found ${p.name} (${this.save.found.length} of ${this.w.raw.places.length})`, p.nameHi || p.name);
      }
  }

  private hud(): void {
    const { me, save } = this;
    const h = Math.floor(save.hour);
    $('money').textContent = `₹${save.money.toLocaleString('en-IN')}`;
    const bar = $('energy');
    bar.style.width = `${save.energy}%`;
    bar.style.background = save.energy < 18 ? '#c83724' : save.energy < 40 ? '#e39a1e' : '#3d8f44';
    $('clock').textContent = `${h % 12 || 12}:${String(Math.floor((save.hour - h) * 60)).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
    $('places').textContent = `${save.found.length}/${this.w.raw.places.length} places`;
    $('speed').textContent = me.ride ? `${Math.round(Math.abs(me.v) * 3.6)} km/h` : '';
    const u = this.busy ? null : me.carrier ?? this.pick();
    const v = me.ride || u ? null : this.parked();
    const hint = this.busy ? '' : u ? `E: ${u.hi} (${u.en})` : v ? `E: ${v.hi ?? SPECS[v.kind].hi} में बैठिए (${v.en ?? SPECS[v.kind].name})` : me.room ? 'E: बाहर जाइए (go outside)' : '';
    $('hint').textContent = hint.slice(3);
    const j = this.job;
    $('task').textContent = !j ? '' : j.stage === 'pickup' ? `सवारी: ${j.from.nameHi || j.from.name}` : `${j.to?.nameHi || j.to?.name}  ₹${j.fare}  ${j.left > 0 ? `${Math.ceil(j.left)}s` : ''}`;
    $('clear-route').hidden = !this.aim;
    if (this.frames % 20 === 1) {
      const p = this.w.raw.places.reduce((b, q) => (Math.hypot(q.x - me.x, q.z - me.z) - q.rank * 25 < Math.hypot(b.x - me.x, b.z - me.z) - b.rank * 25 ? q : b));
      const road = this.w.nearest(me.x, me.z, 12)?.road;
      const inn = me.room?.plan.place;
      $('where').textContent = inn ? inn.nameHi || inn.name : `${p.nameHi || p.name}${road?.name || road?.ref ? ` · ${(road.name || road.ref).replace(';', ' / ')}` : ''}`;
    }
    if (this.frames % 3 === 0) this.drawMap($('mini') as HTMLCanvasElement, 210, 210, 0.55, this.cam.yaw);
    if (this.big && this.frames % 3 === 0) this.drawMap($('map') as HTMLCanvasElement, innerWidth, innerHeight, this.zoom, 0);
  }

  private toggleMap(): void {
    this.big = !this.big;
    $('map').hidden = $('maphint').hidden = !this.big;
    if (this.big) document.exitPointerLock?.();
  }

  private paintMap(): void {
    const K = 0.4;
    const { minX, maxX, minZ, maxZ } = this.w.raw.bounds;
    [this.map.width, this.map.height] = [(maxX - minX) * K, (maxZ - minZ) * K];
    const g = this.map.getContext('2d') as CanvasRenderingContext2D;
    g.fillStyle = '#e2d8bc';
    g.fillRect(0, 0, this.map.width, this.map.height);
    g.setTransform(K, 0, 0, K, -minX * K, -minZ * K);
    const line = (p: number[]): void => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
    const { raw } = this.w;
    g.lineCap = g.lineJoin = 'round';
    g.fillStyle = g.strokeStyle = '#73a2b2';
    for (const r of raw.rivers) { g.lineWidth = r.w + 4; line(r.pts); g.stroke(); }
    for (const q of raw.water) { line(q.pts); g.fill(); }
    for (const [pad, main, other] of [[3, '#8f6e33', '#bfb292'], [0, '#f4c85b', '#fcf8ec']] as [number, string, string][])
      for (const r of raw.roads) { const big = r.w >= 7; g.strokeStyle = big ? main : other; g.lineWidth = r.w * (big ? 1.5 : 1.15) + pad; line(r.pts); g.stroke(); }
    g.fillStyle = '#b58c6c';
    for (const b of this.w.buildings) { line(b.pts); g.fill(); }
    g.strokeStyle = '#4a4038';
    g.lineWidth = 3;
    for (const r of raw.rails) { line(r.pts); g.stroke(); }
  }

  private drawMap(c: HTMLCanvasElement, W: number, H: number, scale: number, yaw: number): void {
    const ratio = Math.min(2, devicePixelRatio);
    if (c.width !== Math.round(W * ratio)) [c.width, c.height] = [Math.round(W * ratio), Math.round(H * ratio)];
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const s = scale * ratio;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#d4cab0';
    g.fillRect(0, 0, c.width, c.height);
    const [sin, cos] = [Math.sin(-yaw) * s, Math.cos(-yaw) * s];
    g.setTransform(cos, sin, -sin, cos, c.width / 2 - (cos * this.me.x - sin * this.me.z), c.height / 2 - (sin * this.me.x + cos * this.me.z));
    const e = this.w.raw.bounds;
    g.drawImage(this.map, e.minX, e.minZ, e.maxX - e.minX, e.maxZ - e.minZ);
    if (this.route.length) {
      g.strokeStyle = '#1f6fd6';
      g.lineWidth = 5 / scale;
      g.lineJoin = 'round';
      g.beginPath();
      for (let i = 0; i < this.route.length; i += 2) g.lineTo(this.route[i], this.route[i + 1]);
      g.stroke();
    }
    const at = (x: number, z: number): [number, number] => [c.width / 2 + cos * (x - this.me.x) - sin * (z - this.me.z), c.height / 2 + sin * (x - this.me.x) + cos * (z - this.me.z)];
    const dot = (x: number, z: number, r: number, color: string): void => { const [px, py] = at(x, z); g.fillStyle = color; g.beginPath(); g.arc(px, py, r * ratio, 0, 7); g.fill(); };
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const v of this.vehicles) if (!v.ai) dot(v.x, v.z, 3.2, '#2d7f4e');
    if (yaw === 0 && c.id === 'map') {
      const used: [number, number, number][] = [];
      g.textAlign = 'center';
      g.font = `600 ${13 * ratio}px "Kohinoor Devanagari","Nirmala UI",sans-serif`;
      for (const p of [...this.w.raw.places].sort((a, b) => b.rank - a.rank)) {
        const [px, py] = at(p.x, p.z);
        if (p.rank < (scale > 0.8 ? 0 : 1) || px < 0 || py < 0 || px > c.width || py > c.height ) continue;
        const half = g.measureText(p.nameHi || p.name).width / 2 + 5 * ratio;
        if (used.some(([a, b, o]) => Math.abs(a - px) < half + o && Math.abs(b - py) < 21 * ratio)) continue;
        used.push([px, py, half]);
        dot(p.x, p.z, 3, '#b3361f');
        g.lineWidth = 4 * ratio;
        g.strokeStyle = 'rgba(255,250,235,.9)';
        g.strokeText(p.nameHi || p.name, px, py - 7 * ratio);
        g.fillStyle = '#2a211a';
        g.fillText(p.nameHi || p.name, px, py - 7 * ratio);
      }
    }
    if (this.aim) {
      const [ax, ay] = at(this.aim.x, this.aim.z);
      g.fillStyle = 'rgba(214, 51, 31, 0.24)';
      g.beginPath(); g.arc(ax, ay, 13 * ratio, 0, 7); g.fill();
      g.fillStyle = '#d6331f';
      g.strokeStyle = '#fbf3df';
      g.lineWidth = 2 * ratio;
      g.beginPath(); g.arc(ax, ay, 6.5 * ratio, 0, 7); g.fill(); g.stroke();
    }
    if (c.id === 'mini') {
      const [nx, ny] = [c.width / 2 + Math.sin(-yaw) * (c.width * 0.41), c.height / 2 - Math.cos(-yaw) * (c.height * 0.41)];
      g.fillStyle = 'rgba(28, 22, 17, 0.82)';
      g.beginPath(); g.arc(nx, ny, 9.5 * ratio, 0, 7); g.fill();
      g.fillStyle = '#ffd873';
      g.font = `700 ${10 * ratio}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('N', nx, ny + 0.5 * ratio);
    }
    g.translate(c.width / 2, c.height / 2);
    g.rotate(this.me.h - yaw);
    g.fillStyle = '#12304f';
    g.strokeStyle = '#fbf3df';
    g.lineWidth = 2 * ratio;
    g.beginPath();
    [[0, -9.5], [6.5, 7], [0, 3], [-6.5, 7]].forEach(([a, b]) => g.lineTo(a * ratio, b * ratio));
    g.closePath();
    g.stroke();
    g.fill();
    g.restore();
  }
}

async function boot(): Promise<void> {
  const bar = $('bar');
  const paintBar = async (f: number): Promise<void> => {
    bar.style.width = `${Math.round(f * 100)}%`;
    await new Promise((ok) => setTimeout(ok, 0));
  };
  const world = await World.load((f) => void paintBar(f * 0.3));
  const holder = new THREE.Scene();
  const city = await buildCity(world, holder, (f) => paintBar(0.3 + f * 0.7));
  const game = new Game(world, city);
  Game.attach(holder, game);
  game.install(features);
  $('count').textContent = `${world.buildings.length.toLocaleString('en-IN')} real buildings, ${world.raw.places.length} real places`;
  const play = $('play') as HTMLButtonElement;
  play.disabled = false;
  play.textContent = 'खेलें / Play';
  play.addEventListener('click', () => game.start());
  let last = performance.now();
  const loop = (now: number): void => {
    game.update(Math.min(0.066, Math.max(0.001, (now - last) / 1000)));
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  Object.assign(window, { godda: { game, world } });
}

boot().catch((e: unknown) => {
  $('count').textContent = `The city could not load: ${e instanceof Error ? e.message : 'unknown error'}`;
});
