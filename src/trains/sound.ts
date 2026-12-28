import type { Play } from '../play';
import type { Line, Train } from './dispatch';
import type { Rake } from './fleet';
import { clock, type Stock } from './timetable';

const HORN: Record<Stock, number[]> = { lhb: [311, 370, 466], icf: [311, 370, 466], humsafar: [330, 415, 494], demu: [277, 349], memu: [392, 494, 587] };
const JOINT = 13;
interface Voice { src: AudioBufferSourceNode; low: BiquadFilterNode; hum: OscillatorNode; tone: GainNode; gain: GainNode; pan: StereoPannerNode }

/** Wheels, motors and horns of the nearest moving train, and the station loudspeaker. */
export class Sound {
  private voice: Voice | null = null;
  private quiet = 0;
  private noise: AudioBuffer | null = null;
  private joint = new Map<Train, number>();
  private nose = new Map<Train, number>();
  private queue: { hi: string; en: string; say: [string, string] }[] = [];
  private gap = 0;
  private said = new Set<string>();
  private remark = 40;
  /** The last message, as the loudspeaker showed it on screen. */
  last = '';
  constructor(private play: Play, private marks: number[]) {}

  private hiss(ctx: AudioContext): AudioBuffer {
    if (this.noise) return this.noise;
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = last * 0.86 + (Math.random() * 2 - 1) * 0.14; d[i] = last * 3; }
    return (this.noise = b);
  }
  private start(): Voice | null {
    const a = this.play.audio;
    if (!a) return null;
    const { ctx, out } = a;
    const [src, low, hum, tone, gain, pan] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createOscillator(), ctx.createGain(), ctx.createGain(), ctx.createStereoPanner()];
    src.buffer = this.hiss(ctx);
    src.loop = true;
    low.type = 'lowpass';
    hum.type = 'sawtooth';
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 520;
    gain.gain.value = 0;
    src.connect(low).connect(gain);
    hum.connect(soft).connect(tone).connect(gain);
    gain.connect(pan).connect(out);
    src.start();
    hum.start();
    return (this.voice = { src, low, hum, tone, gain, pan });
  }
  private stop(): void {
    if (!this.voice) return;
    this.voice.src.stop();
    this.voice.hum.stop();
    this.voice.pan.disconnect();
    this.voice = null;
  }
  private side(x: number, z: number): number {
    const { camera, me } = this.play;
    const e = camera.matrixWorld.elements;
    const d = Math.hypot(x - me.x, z - me.z);
    return d < 3 ? 0 : Math.max(-0.8, Math.min(0.8, ((x - me.x) * e[0] + (z - me.z) * e[2]) / d));
  }
  horn(t: Train, r: Rake, long = 1.1): void {
    const a = this.play.audio;
    if (!a || r.near > 1100) return;
    const { ctx, out } = a;
    const g = ctx.createGain();
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 1500 - Math.min(1100, r.near);
    const loud = 0.09 / (1 + r.near / 90);
    const at = ctx.currentTime;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + 0.08);
    g.gain.setValueAtTime(loud, at + long);
    g.gain.linearRampToValueAtTime(0, at + long + 0.25);
    low.connect(g).connect(out);
    for (const f of HORN[t.visit.stock]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(low); o.start(at); o.stop(at + long + 0.3); }
  }
  private click(loud: number, wait: number): void {
    const a = this.play.audio;
    if (!a) return;
    const { ctx, out } = a;
    const [src, band, g] = [ctx.createBufferSource(), ctx.createBiquadFilter(), ctx.createGain()];
    src.buffer = this.hiss(ctx);
    band.type = 'bandpass';
    band.frequency.value = 260;
    band.Q.value = 1.4;
    const at = ctx.currentTime + wait;
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.0006, at + 0.09);
    src.connect(band).connect(g).connect(out);
    src.start(at, Math.random());
    src.stop(at + 0.1);
  }

  update(dt: number, rakes: Map<Train, Rake>, aboard: Train | null): void {
    let best: [Train, Rake] | null = null;
    for (const [t, r] of rakes) {
      if (t.phase !== 'at') {
        const nose = t.phase === 'coming' ? t.s : t.s - t.len;
        const was = this.nose.get(t);
        if (was !== undefined && this.marks.some((m) => (was < m) !== (nose < m))) this.horn(t, r);
        this.nose.set(t, nose);
      }
      if (!best || r.near < best[1].near) best = [t, r];
    }
    for (const t of this.nose.keys()) if (!rakes.has(t)) { this.nose.delete(t); this.joint.delete(t); }
    const a = this.play.audio;
    if (!best || !a || best[1].near > 480) { if (this.voice && (this.quiet += dt) > 1.2) this.stop(); if (this.voice) this.voice.gain.gain.setTargetAtTime(0, (a as { ctx: AudioContext }).ctx.currentTime, 0.2); return; }
    this.quiet = 0;
    const [t, r] = best;
    const v = this.voice ?? this.start();
    if (!v) return;
    const now = a.ctx.currentTime;
    const inside = aboard === t;
    const near = inside ? 0.5 : 1 / (1 + Math.max(0, r.near - 2) / 14);
    const pull = t.visit.stock === 'demu' ? 46 + t.v * 1.5 : t.visit.stock === 'memu' ? 90 + t.v * 13 : 98;
    v.low.frequency.setTargetAtTime(inside ? 150 + t.v * 14 : 220 + t.v * 60, now, 0.2);
    v.hum.frequency.setTargetAtTime(pull, now, 0.15);
    v.tone.gain.setTargetAtTime(t.visit.stock === 'demu' ? 0.09 : 0.035 + (t.phase === 'leaving' ? 0.03 : 0), now, 0.3);
    v.gain.gain.setTargetAtTime(near * Math.min(0.5, 0.05 + t.v * 0.028), now, 0.12);
    const u = r.units.reduce((p, q) => (Math.hypot(q.x - this.play.me.x, q.z - this.play.me.z) < Math.hypot(p.x - this.play.me.x, p.z - this.play.me.z) ? q : p));
    v.pan.pan.setTargetAtTime(inside ? 0 : this.side(u.x, u.z), now, 0.1);
    const j = Math.floor(t.odo / JOINT);
    if (t.v > 0.8 && this.joint.get(t) !== j && r.near < 160) for (const [k, off] of [0, 2.9].entries()) this.click((inside ? 0.5 : 0.6) * near * (k ? 0.8 : 1), off / t.v);
    this.joint.set(t, j);
    if (t.phase === 'coming' && t.v > 0.4 && t.v < 3 && r.near < 90 && Math.random() < dt * 5) this.play.noise(2500 + Math.random() * 900, 0.4, 0.02 * near * 3);
  }

  /** Queues a loudspeaker message; it is only heard close to the station. */
  tell(id: string, hi: string, en: string): void {
    if (this.said.has(id) || this.queue.length > 3) return;
    this.said.add(id);
    if (this.said.size > 200) this.said = new Set([...this.said].slice(-60));
    this.queue.push({ hi: `यात्रीगण कृपया ध्यान दें। ${hi}`, en: `Your attention please. ${en}`, say: [en, hi] });
  }
  /** Speaks one message at a time, with the station chime before it. */
  speaker(dt: number, dist: number, board: () => { into: Line[]; out: Line[] }, now: number): void {
    const { play } = this;
    this.gap -= dt;
    if (dist > 260) { this.queue.length = 0; return; }
    if ((this.remark -= dt) < 0) {
      this.remark = 55;
      const { into, out } = board();
      const slow = into.find((l) => l.late >= 20 && l.state === 'due');
      const soon = out.find((l) => l.state === 'at' && l.due - now < 0.4);
      if (slow) this.tell(`late${slow.visit.id}${Math.floor(slow.late / 30)}`, `गाड़ी संख्या ${[...slow.service.no].join(' ')}, ${slow.service.hi}, अपने निर्धारित समय से ${slow.late} मिनट देर से चल रही है। असुविधा के लिए खेद है।`, `Train ${slow.service.no} ${slow.service.en} is running ${slow.late} minutes late.`);
      else if (soon) this.tell(`soon${soon.visit.id}`, `गाड़ी संख्या ${[...soon.service.no].join(' ')}, ${soon.service.hi}, ${clock(soon.due)} बजे प्लेटफार्म संख्या ${soon.face + 1} से जाएगी।`, `Train ${soon.service.no} ${soon.service.en} leaves platform ${soon.face + 1} at ${clock(soon.due)}.`);
    }
    if (this.gap > 0 || !this.queue.length) return;
    this.gap = 13;
    const m = this.queue.shift() as { hi: string; en: string; say: [string, string] };
    [[659, 0], [523, 0.32], [784, 0.64]].forEach(([f, w]) => setTimeout(() => play.tone([f, f * 2], 0.6, 0.035 / (1 + dist / 80), 'sine'), w * 1000));
    this.last = m.say[0];
    play.say(m.say[0], m.say[1].replace(/(\d) (?=\d)/g, '$1'));
    if (dist < 170 && globalThis.speechSynthesis && speechSynthesis.speaking === false) { play.speak(m.hi); play.speak(m.en, 'en-IN'); }
  }
  free(): void { this.stop(); }
}
