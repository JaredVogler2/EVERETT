// Everything we ask the browser for, counted out and counted back in.
import type { Made } from './foundry.ts';

/** Finished sound, in the form a browser plays. No context is needed for this, so it can be done before there is one. */
export function pressing(m: Made): AudioBuffer {
  const b = new AudioBuffer({ length: m.l.length, numberOfChannels: m.r ? 2 : 1, sampleRate: m.rate });
  b.copyToChannel(m.l as Float32Array<ArrayBuffer>, 0); if (m.r) b.copyToChannel(m.r as Float32Array<ArrayBuffer>, 1); return b;
}
/** The most of a sound anybody waits for when it is coming toward them backward, in seconds. */
const LONG = 1.5;
/** From its end to its beginning: it comes up out of nothing and stops where it was struck. What nobody would have heard at the end of it is left out. */
export function turned(x: Float32Array, rate: number): Float32Array {
  let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let n = x.length; while (n > 1 && Math.abs(x[n - 1]) <= top * 0.004) n--; n = Math.min(n, Math.round(rate * LONG));
  const y = new Float32Array(n), rise = Math.min(n, Math.round(rate * 0.24)); for (let i = 0; i < n; i++) y[i] = x[n - 1 - i] * (i < rise ? (i / rise) ** 2 : 1); return y;
}
const kept = new WeakMap<AudioBuffer, AudioBuffer>();
export function backward(b: AudioBuffer): AudioBuffer {
  const have = kept.get(b); if (have) return have; const sides = Array.from({ length: b.numberOfChannels }, (_, c) => turned(b.getChannelData(c), b.sampleRate)), length = Math.max(1, ...sides.map(s => s.length)), made = new AudioBuffer({ length, numberOfChannels: sides.length, sampleRate: b.sampleRate });
  // Both sides stop together, on the blow.
  sides.forEach((s, c) => made.copyToChannel(s as Float32Array<ArrayBuffer>, c, length - s.length)); kept.set(b, made); return made;
}
export const weight = (b: AudioBuffer): number => b.length * b.numberOfChannels * 4;

export class Bank {
  readonly ctx: BaseAudioContext; nodes = 0; most = 0;
  constructor(ctx: BaseAudioContext) { this.ctx = ctx; }
  private out<T extends AudioNode>(n: T): T { if (++this.nodes > this.most) this.most = this.nodes; return n; }
  gain(v = 1): GainNode { const n = this.out(this.ctx.createGain()); n.gain.value = v; return n; }
  filter(type: 'lowpass' | 'highpass', f: number): BiquadFilterNode { const n = this.out(this.ctx.createBiquadFilter()); n.type = type; n.Q.value = -3.0103; n.frequency.value = Math.min(f, this.ctx.sampleRate * 0.49); return n; }
  pan(v: number): StereoPannerNode { const n = this.out(this.ctx.createStereoPanner()); n.pan.value = v; return n; }
  delay(s: number): DelayNode { const n = this.out(this.ctx.createDelay(Math.max(0.1, s + 0.05))); n.delayTime.value = s; return n; }
  source(b: AudioBuffer, rate = 1): AudioBufferSourceNode { const n = this.out(this.ctx.createBufferSource()); n.buffer = b; n.playbackRate.value = rate; return n; }
  convolver(b: AudioBuffer): ConvolverNode { const n = this.out(this.ctx.createConvolver()); n.normalize = false; n.buffer = b; return n; }
  squeeze(): DynamicsCompressorNode { return this.out(this.ctx.createDynamicsCompressor()); }
  bend(curve: Float32Array): WaveShaperNode { const n = this.out(this.ctx.createWaveShaper()); n.curve = curve as Float32Array<ArrayBuffer>; return n; }
  back(...list: (AudioNode | null | undefined)[]): void { for (const n of list) if (n) { n.disconnect(); this.nodes--; if ('buffer' in n && 'stop' in n) (n as AudioBufferSourceNode).onended = null; } }
  /** The same moment, on a sample. Between samples a browser has to guess, and it guesses dull. */
  snap(t: number): number { return Math.round(t * this.ctx.sampleRate) / this.ctx.sampleRate; }
}

interface Bit { t: number; from: number; to: number; /** a straight line gets there by */ until?: number; /** otherwise it goes most of the way in this long */ tau?: number }
/** A hand on a knob. It remembers what it has promised to do, so that a change of mind starts from where the knob is and not from where it was. */
export class Fader {
  private bits: Bit[]; private readonly param: AudioParam;
  constructor(param: AudioParam, v: number) { this.param = param; param.value = v; this.bits = [{ t: -1, from: v, to: v, until: -1 }]; }
  private static on(b: Bit, t: number): number { if (b.tau !== undefined) return b.to + (b.from - b.to) * Math.exp(-Math.max(0, t - b.t) / b.tau); return t >= b.until! ? b.to : b.from + (b.to - b.from) * Math.max(0, t - b.t) / (b.until! - b.t); }
  private last(t: number): number { let k = 0; for (let i = 1; i < this.bits.length; i++) if (this.bits[i].t <= t) k = i; return k; }
  at(t: number): number { return Fader.on(this.bits[this.last(t)], t); }
  /** Where it is going, when all is done. */
  get aim(): number { return this.bits[this.bits.length - 1].to; }
  /** Forget everything promised after `t`. */
  clear(t: number): this { this.bits = this.bits.slice(0, this.last(t) + 1); return this; }
  line(to: number, t: number, until: number): this { const from = this.at(t); this.clear(t); this.bits.push({ t, from, to, until: Math.max(t, until) }); return this; }
  slide(to: number, t: number, tau: number): this { const from = this.at(t); this.clear(t); this.bits.push({ t, from, to, tau: Math.max(0.001, tau) }); return this; }
  /** Tell the browser, from now on. */
  tell(now: number): void {
    const p = this.param, k = this.last(now); this.bits = this.bits.slice(k); p.cancelScheduledValues(now); p.setValueAtTime(this.at(now), now);
    this.bits.forEach((b, i) => {
      const t = Math.max(b.t, now), next = this.bits[i + 1]?.t ?? Infinity; if (i) p.setValueAtTime(b.from, t);
      if (b.tau !== undefined) p.setTargetAtTime(b.to, t, b.tau); else if (b.until! > t) { const e = Math.min(b.until!, next); p.linearRampToValueAtTime(Fader.on(b, e), e); } else if (i) p.setValueAtTime(b.to, t);
    });
  }
}

/** Where a reel of tape has got to. It can be sped up and slowed down, and it always knows. */
export class Reel {
  private t: number; private c: number; private r0: number; private r1: number; private dur = 0;
  constructor(t: number, c: number, rate = 1) { this.t = t; this.c = c; this.r0 = this.r1 = rate; }
  rate(t: number): number { const u = t - this.t; return u >= this.dur ? this.r1 : u <= 0 ? this.r0 : this.r0 + (this.r1 - this.r0) * u / this.dur; }
  pos(t: number): number { const u = t - this.t; if (u <= 0) return this.c + u * this.r0; const v = Math.min(u, this.dur); return this.c + this.r0 * v + (this.dur ? (this.r1 - this.r0) * v * v / (2 * this.dur) : 0) + this.r1 * (u - v); }
  when(c: number): number { const d = c - this.c, over = (this.r0 + this.r1) / 2 * this.dur; if (d <= 0) return this.t + d / this.r0; if (d >= over) return this.t + this.dur + (d - over) / this.r1; const a = (this.r1 - this.r0) / this.dur; return this.t + (Math.abs(a) < 1e-9 ? d / this.r0 : (Math.sqrt(this.r0 * this.r0 + 2 * a * d) - this.r0) / a); }
  bend(t: number, to: number, secs: number): void { const c = this.pos(t), r = this.rate(t); this.t = t; this.c = c; this.r0 = r; this.r1 = to; this.dur = Math.max(0.02, secs); }
  /** Have a machine that is reading the tape follow along. */
  drive(p: AudioParam, now: number): void { p.cancelScheduledValues(now); p.setValueAtTime(this.rate(now), now); if (this.t + this.dur > now) p.linearRampToValueAtTime(this.r1, this.t + this.dur); }
  copy(): Reel { const r = new Reel(this.t, this.c); r.r0 = this.r0; r.r1 = this.r1; r.dur = this.dur; return r; }
}
