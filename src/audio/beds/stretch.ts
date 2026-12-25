// A bed has no beginning and no end. It is a description of what a place
// sounds like at any moment, and a stretch is eight seconds of it, worked out.
// Two stretches that overlap agree about the part they share, to the sample,
// so there is no loop to notice and no seam to hide.
import { at, clamp, Dice, drift, filter, smooth, sweep, tape, TAU, type Shape, type Sig } from '../dsp.ts';
import type { Room } from '../types.ts';

export interface Wanted { /** 0..1 */ busy: number; room: Room; seed: number }
/** Filters are given this long to forget that they started. */
const RUNUP = 0.4;
const mix = (a: number, b: number, c: number): number => { let s = Math.imul(a ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ Math.imul(c | 0, 0xc2b2ae3d); s ^= s >>> 16; s = Math.imul(s, 0x7feb352d); s ^= s >>> 15; s = Math.imul(s, 0x846ca68b); return s ^ (s >>> 16); };

type Put = readonly [x: Sig, t: number, gain: number, pan: number];
/** Things that were begun in one piece of a stretch and go on into the next, so that nobody has to make them twice. */
export class Shelf {
  private readonly kept = new Map<string, { until: number; puts: Put[] }>();
  get(key: string): readonly Put[] | undefined { return this.kept.get(key)?.puts; }
  keep(key: string, until: number, puts: Put[]): void { this.kept.set(key, { until, puts }); }
  /** Nobody is going to ask about anything before `t` again. */
  clear(t: number): void { for (const [k, v] of this.kept) if (v.until < t) this.kept.delete(k); }
}

export class Stretch {
  readonly l: Sig; readonly r: Sig; readonly n: number; readonly from: number;
  readonly t0: number; readonly t1: number; readonly secs: number; readonly rate: number; readonly want: Wanted;
  private readonly shelf: Shelf | null; private log: Put[] | null = null;
  constructor(t0: number, secs: number, rate: number, want: Wanted, shelf: Shelf | null = null) {
    this.rate = rate; this.want = want; this.shelf = shelf; this.from = Math.round(t0 * rate); this.n = Math.round(secs * rate); this.t0 = this.from / rate; this.t1 = (this.from + this.n) / rate; this.secs = this.n / rate;
    this.l = new Float32Array(this.n); this.r = new Float32Array(this.n);
  }
  seed(k: number): number { return mix(this.want.seed, k, 77); }
  /** Noise that was always there, filtered. `f` may move with the clock. */
  air(k: number, steps: readonly (readonly [Shape, number, number?] | { sweep: 'low' | 'band' | 'high'; f: (t: number) => number; q?: number })[]): Sig {
    const pre = Math.round(RUNUP * this.rate), start = this.from - pre, x = tape(this.seed(k), start, this.n + pre), t = start / this.rate;
    for (const s of steps) { if ('sweep' in s) sweep(x, s.sweep, u => s.f(t + u), s.q ?? 0.7, this.rate); else filter(x, s[0], s[1], s[2] ?? 0.707, 0, this.rate); }
    return x.subarray(pre);
  }
  /** Lay a signal the length of the stretch across the field, following a level that moves with the clock. */
  lay(x: Sig, level: number | ((t: number) => number), pan: number | ((t: number) => number) = 0): void {
    const step = 64, f = typeof level === 'function' ? level : null, p = typeof pan === 'function' ? pan : null; let g = f ? f(this.t0) : level as number, a = 0, b = 0;
    const side = (v: number) => { const q = (clamp(v, -1, 1) + 1) * Math.PI / 4; a = Math.cos(q); b = Math.sin(q); }; side(p ? p(this.t0) : pan as number); let dg = 0;
    for (let i = 0; i < this.n; i++) { if (i % step === 0) { const t = this.t0 + (i + step) / this.rate; if (f) dg = (f(t) - g) / step; if (p) side(p(t)); } g += dg; const v = x[i] * g; this.l[i] += v * a; this.r[i] += v * b; }
  }
  /** Two unrelated tapes of the same noise, one for each ear. */
  wide(k: number, steps: Parameters<Stretch['air']>[1], level: number | ((t: number) => number), spread = 1): void { this.lay(this.air(k, steps), level, -spread); this.lay(this.air(k + 5000, steps), level, spread); }
  /** Air let go at a moment, for a while: a long noise with a shape, of which only what falls in this stretch is worked out. `u` runs 0..1 over its life. */
  gust(k: number, t: number, secs: number, o: { f: (u: number) => number; q: number; level: (u: number) => number; grain?: number }, gain: number, pan = 0): void {
    this.log = null; const born = Math.round(t * this.rate), i0 = Math.max(born, this.from - Math.round(RUNUP * this.rate)), i1 = Math.min(born + at(secs, this.rate), this.from + this.n); if (i1 <= Math.max(i0, this.from)) return;
    const u = (i: number): number => (i - born) / (secs * this.rate), x = sweep(tape(this.seed(k), i0, i1 - i0), 'band', v => o.f(Math.min(1, u(i0) + v / secs)), o.q, this.rate), q = (clamp(pan, -1, 1) + 1) * Math.PI / 4, a = Math.cos(q) * gain, b = Math.sin(q) * gain, STEP = 48, GRAIN = 114, d0 = Math.floor(i0 / GRAIN), fuss = o.grain ? tape(this.seed(k + 1), d0, Math.ceil((i1 - i0) / GRAIN) + 2) : null;
    let g = o.level(u(i0)), dg = 0, h = 1; for (let i = i0; i < i1; i++) { if ((i - i0) % STEP === 0) dg = (o.level(Math.min(1, u(i + STEP))) - g) / STEP; g += dg; if (fuss) h += (1 - o.grain! * (0.5 + 0.5 * fuss[Math.floor(i / GRAIN) - d0]) - h) * 0.02; const j = i - this.from; if (j >= 0) { const v = x[i - i0] * g * h; this.l[j] += v * a; this.r[j] += v * b; } }
  }
  /** Something with a length is worked out once, and put down again from memory. `until` is when the last of it is over. Gusts already do only their share, and are not remembered. */
  once(key: string, until: number, make: () => void): void {
    const kept = this.shelf?.get(key); if (kept) { for (const p of kept) this.put(...p); return; }
    if (!this.shelf || until < this.t1 - 0.05) { make(); return; }
    const mine: Put[] = this.log = []; make(); if (this.log === mine) this.shelf.keep(key, until, mine); this.log = null;
  }
  /** Put something down at a moment on the clock. */
  put(x: Sig, t: number, gain: number, pan = 0): void {
    this.log?.push([x.slice(), t, gain, pan]); const i0 = Math.round(t * this.rate) - this.from, q = (clamp(pan, -1, 1) + 1) * Math.PI / 4, a = Math.cos(q) * gain, b = Math.sin(q) * gain, s = Math.max(0, -i0), e = Math.min(x.length, this.n - i0);
    for (let i = s; i < e; i++) { this.l[i0 + i] += x[i] * a; this.r[i0 + i] += x[i] * b; }
  }
  /** Things that happen now and then: `rate` a second on average, dealt out by cells of the clock so that everybody agrees when. `tail` is how long one can go on for. */
  now(k: number, rate: number, tail: number, make: (t: number, d: Dice, fuss: number) => void, cell = 1): void {
    const a = Math.floor((this.t0 - tail) / cell), b = Math.floor(this.t1 / cell);
    for (let c = a; c <= b; c++) { const d = new Dice(mix(this.want.seed, k, c)); let t = 0; for (;;) { t += d.wait(rate); if (t >= cell) break; const own = new Dice(d.int(2 ** 31)), fuss = d.get(), when = c * cell + t; if (when < this.t1 && when + tail > this.t0) this.once(`${k}:${c}:${t}`, when + tail, () => make(when, own, fuss)); } }
  }
  /** Things that come round: one in every `period`, more or less, wandering by up to `loose` of it. */
  round(k: number, period: number, loose: number, tail: number, make: (t: number, d: Dice, n: number) => void): void {
    const a = Math.floor((this.t0 - tail) / period) - 1, b = Math.floor(this.t1 / period) + 1;
    for (let c = a; c <= b; c++) { const d = new Dice(mix(this.want.seed, k, c)), t = (c + 0.5 + loose * (d.get() - 0.5)) * period; if (t < this.t1 && t + tail > this.t0) this.once(`${k}:${c}`, t + tail, () => make(t, new Dice(d.int(2 ** 31)), c)); }
  }
  /** Slow weather, 0..1, the same for everybody who asks. */
  slow(k: number, t: number, period: number): number { return 0.5 + 0.5 * drift(this.seed(k), t, period); }
  sig(seconds: number): Sig { return new Float32Array(Math.max(1, at(seconds, this.rate))); }
}
/** A signal read round and round from a table by a phase that is known at every moment. `phase(t)` in turns. */
export function wheel(s: Stretch, table: Float32Array, phase: (t: number) => number): Sig {
  const x = new Float32Array(s.n), N = table.length - 1, step = 32; let p = phase(s.t0), dp = 0;
  for (let i = 0; i < s.n; i++) { if (i % step === 0) { p = phase(s.t0 + i / s.rate); dp = (phase(s.t0 + (i + step) / s.rate) - p) / step; } const q = (p - Math.floor(p)) * N, k = q | 0; x[i] = table[k] + (table[k + 1] - table[k]) * (q - k); p += dp; }
  return x;
}
/** Turns made by time t at `f` a second, when the governor hunts a little. Exact, so that it can be asked for in any order. */
export const governed = (f: number, seed: number, hunt = 0.01) => (t: number): number => f * (t + hunt * (5.1 / TAU * Math.sin(TAU * t / 5.1 + seed) + 0.6 * 11.7 / TAU * Math.sin(TAU * t / 11.7 + seed * 1.7) + 0.35 * 2.3 / TAU * Math.sin(TAU * t / 2.3 + seed * 0.6)));
/** Comes up and goes away. */
export const hump = (u: number, up = 0.3): number => u <= 0 || u >= 1 ? 0 : u < up ? smooth(u / up) : smooth((1 - u) / (1 - up));
