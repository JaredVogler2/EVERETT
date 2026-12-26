// Sound as numbers. Nothing in here knows about a browser: a signal is a
// Float32Array and a rate is a number, so the same code runs in a worker, on
// the page and in a Node test. Everything Bellwether can make a noise with is
// built from struck resonators, rubbed noise and a few delay lines.

export const RATE = 48000;
export const TAU = Math.PI * 2;
export type Sig = Float32Array;
/** One or two channels of finished sound. */
export interface Clip { l: Sig; r?: Sig; rate: number }

export const db = (d: number): number => Math.pow(10, d / 20);
export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
export const sig = (seconds: number, rate = RATE): Sig => new Float32Array(Math.max(1, Math.round(seconds * rate)));

/** Dice for grain and scatter. Quick, and always seeded from somewhere stable. */
export class Dice {
  private s: number;
  constructor(seed: number) { this.s = seed | 0; }
  /** 0..1 */
  get(): number { let t = (this.s = (this.s + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  /** -1..1 */
  bi(): number { return this.get() * 2 - 1; }
  range(a: number, b: number): number { return a + (b - a) * this.get(); }
  /** Even in pitch or in level: the middle of 100..400 is 200. */
  geo(a: number, b: number): number { return a * Math.pow(b / a, this.get()); }
  int(n: number): number { return Math.floor(this.get() * n); }
  pick<T>(list: readonly T[]): T { return list[this.int(list.length)]; }
  chance(p: number): boolean { return this.get() < p; }
  /** Roughly normal, unit spread, never wild. */
  bell(): number { return (this.get() + this.get() + this.get() + this.get() - 2) * 1.73; }
  /** Seconds until the next thing in a steady drizzle of `rate` things a second. */
  wait(rate: number): number { return -Math.log(1 - this.get()) / rate; }
}

/** Add white noise to a signal. */
export function hiss(x: Sig, seed: number, gain = 1, from = 0, to = x.length): Sig {
  let s = seed | 0; const k = gain / 2147483648;
  for (let i = from; i < to; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; x[i] += s * k; }
  return x;
}
export const noise = (seconds: number, seed: number, rate = RATE): Sig => hiss(sig(seconds, rate), seed);

const BLOCK = 2048;
/** A tape of noise with no beginning. The same stretch of tape always holds the same noise. */
export function tape(seed: number, start: number, n: number, gain = 1): Sig {
  const x = new Float32Array(n), k = gain / 2147483648; let i = 0;
  while (i < n) {
    const at = start + i, b = Math.floor(at / BLOCK), skip = at - b * BLOCK, m = Math.min(BLOCK - skip, n - i);
    let s = Math.imul(b ^ 0x5bd1e995, 0x27d4eb2f) ^ Math.imul(seed | 0, 0x9e3779b1); s ^= s >>> 15; s = Math.imul(s, 0x85ebca6b); s ^= s >>> 13;
    for (let j = 0; j < skip; j++) s = (Math.imul(s, 1664525) + 1013904223) | 0;
    for (let j = 0; j < m; j++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; x[i + j] = s * k; }
    i += m;
  }
  return x;
}

// ---- filters -------------------------------------------------------------

export type Shape = 'low' | 'high' | 'band' | 'peak' | 'under' | 'over' | 'notch';
/** Second-order sections after the usual cookbook. Works in place. `under` and `over` are shelves. */
export function filter(x: Sig, shape: Shape, f: number, q = 0.707, gain = 0, rate = RATE): Sig {
  const w = TAU * clamp(f, 1, rate * 0.49) / rate, c = Math.cos(w), al = Math.sin(w) / (2 * q), A = Math.pow(10, gain / 40), rt = 2 * Math.sqrt(A) * al;
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (shape === 'low') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (shape === 'high') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (shape === 'band') { b0 = al; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (shape === 'notch') { b0 = b2 = 1; b1 = -2 * c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (shape === 'peak') { b0 = 1 + al * A; b1 = a1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  else if (shape === 'under') { b0 = A * (A + 1 - (A - 1) * c + rt); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - rt); a0 = A + 1 + (A - 1) * c + rt; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - rt; }
  else { b0 = A * (A + 1 + (A - 1) * c + rt); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - rt); a0 = A + 1 - (A - 1) * c + rt; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - rt; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; }
  return x;
}
export const low = (x: Sig, f: number, rate = RATE, q = 0.707): Sig => filter(x, 'low', f, q, 0, rate);
export const high = (x: Sig, f: number, rate = RATE, q = 0.707): Sig => filter(x, 'high', f, q, 0, rate);
export const band = (x: Sig, f: number, q: number, rate = RATE): Sig => filter(x, 'band', f, q, 0, rate);
/** One pole. Gentle, cheap, good for slopes. */
export function soften(x: Sig, f: number, rate = RATE): Sig { const k = 1 - Math.exp(-TAU * f / rate); let y = 0; for (let i = 0; i < x.length; i++) { y += k * (x[i] - y); x[i] = y; } return x; }
/** Pink-ish tilt: three poles that together fall 3 dB an octave. */
export function pink(x: Sig): Sig { let a = 0, b = 0, c = 0; for (let i = 0; i < x.length; i++) { const w = x[i]; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; x[i] = (a + b + c + w * 0.1848) * 0.3; } return x; }

/** A state-variable filter whose corner moves. `f(t)` is asked every 32 samples. */
export function sweep(x: Sig, shape: 'low' | 'band' | 'high', f: (t: number) => number, q = 0.707, rate = RATE): Sig {
  let a = 0, b = 0, g = 0, h = 0; const k = 1 / q;
  for (let i = 0; i < x.length; i++) {
    if ((i & 31) === 0) { g = Math.tan(Math.PI * clamp(f(i / rate), 8, rate * 0.45) / rate); h = 1 / (1 + g * (g + k)); }
    const v = x[i], hp = (v - (g + k) * a - b) * h, bp = g * hp + a, lp = g * bp + b;
    a = g * hp + bp; b = g * bp + lp; x[i] = shape === 'low' ? lp : shape === 'band' ? bp * k : hp;
  }
  return x;
}

// ---- things that ring ----------------------------------------------------

/** One way a body can move: frequency, how much of it, and seconds to fall 60 dB. */
export interface Mode { f: number; a: number; d: number }
/** Strike or rub a set of modes with `hit`. Each is a damped resonator, so the attack belongs to the blow and not to an envelope.
 *  Nobody listens from the place they hit, so every other mode arrives upside down. (Close pairs are one mode and stay together.) */
export function ring(out: Sig, at: number, modes: readonly Mode[], hit: Sig, gain = 1, rate = RATE): Sig {
  const n = out.length, h = hit.length; let up = 1, last = 0;
  for (const m of modes) {
    if (Math.abs(m.f - last) > 0.02 * m.f) up = -up; last = m.f;
    if (m.f >= rate * 0.46 || m.a === 0 || m.f <= 0) continue;
    const w = TAU * m.f / rate, r = Math.pow(10, -3 / (m.d * rate)), b1 = 2 * r * Math.cos(w), b2 = -r * r, g = up * gain * m.a * Math.sin(w);
    const stop = Math.min(n, at + h + Math.ceil(m.d * 1.3 * rate)); let y1 = 0, y2 = 0, i = at;
    for (let j = 0; j < h && i < stop; j++, i++) { const y = b1 * y1 + b2 * y2 + g * hit[j]; y2 = y1; y1 = y; if (i >= 0) out[i] += y; }
    for (; i < stop; i++) { const y = b1 * y1 + b2 * y2; y2 = y1; y1 = y; if (i >= 0) out[i] += y; }
  }
  return out;
}
/** Two hard things meeting for `ms` milliseconds. Shorter is harder and brighter. Unit area. */
export function contact(ms: number, rate = RATE, power = 1.5): Sig {
  const n = Math.max(2, Math.round(ms * rate / 1000)), x = new Float32Array(n); let s = 0;
  for (let i = 0; i < n; i++) { x[i] = Math.pow(Math.sin(Math.PI * (i + 0.5) / n), power); s += x[i]; }
  for (let i = 0; i < n; i++) x[i] /= s;
  return x;
}
/** A blow with a rough edge to it: the same push, broken up by grit. */
export function rough(ms: number, seed: number, grit: number, rate = RATE): Sig { const x = contact(ms, rate, 1), d = new Dice(seed); for (let i = 0; i < x.length; i++) x[i] *= 1 + grit * d.bi(); return x; }
/** No casting is quite round, so each of its notes is two. Slightly apart, they breathe. */
export const twin = (m: Mode, split: number, lean = 0.45): Mode[] => [{ f: m.f - split / 2, a: m.a * (1 - lean), d: m.d }, { f: m.f + split / 2, a: m.a * lean, d: m.d * 0.93 }];

// ---- shaping -------------------------------------------------------------

export function add(out: Sig, x: Sig, at = 0, gain = 1): Sig { const i0 = Math.max(0, at), i1 = Math.min(out.length, at + x.length); for (let i = i0; i < i1; i++) out[i] += x[i - at] * gain; return out; }
export function scale(x: Sig, k: number): Sig { for (let i = 0; i < x.length; i++) x[i] *= k; return x; }
export const at = (seconds: number, rate = RATE): number => Math.round(seconds * rate);
/** Multiply by a line of [seconds, level] points. Curved segments fall the way air pressure does. */
export function shape(x: Sig, points: readonly (readonly [number, number])[], rate = RATE, curve: 'line' | 'round' | 'fall' = 'round'): Sig {
  let k = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / rate; while (k < points.length - 1 && t >= points[k + 1][0]) k++;
    const [t0, a] = points[k], next = points[k + 1]; let v = a;
    if (t < t0) v = a; else if (next) { const u = (t - t0) / (next[0] - t0); v = curve === 'line' ? lerp(a, next[1], u) : curve === 'round' ? lerp(a, next[1], smooth(u)) : a > 1e-4 && next[1] > 1e-4 ? a * Math.pow(next[1] / a, u) : lerp(a, next[1], next[1] > a ? Math.sqrt(u) : u * u * (3 - 2 * u)); }
    x[i] *= v;
  }
  return x;
}
/** Fall away 60 dB in d seconds, after an onset of `rise` seconds. */
export function fall(x: Sig, d: number, rise = 0.0006, rate = RATE, from = 0): Sig {
  const k = Math.pow(10, -3 / (d * rate)), r = Math.max(1, rise * rate); let g = 1;
  for (let i = 0; i < x.length; i++) { if (i < from) { x[i] = 0; continue; } const j = i - from; x[i] *= g * (j < r ? j / r : 1); g *= k; }
  return x;
}
/** Start at nothing, end at nothing, carry no weight at 0 Hz. */
export function tidy(x: Sig, rate = RATE, end = 0.03, bottom = 22): Sig {
  const R = 1 - TAU * bottom / rate; let px = 0, py = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i]; py = v - px + R * py; px = v; x[i] = py; }
  const n = Math.min(x.length, at(end, rate)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= smooth(i / n);
  const m = Math.min(x.length, 12); for (let i = 0; i < m; i++) x[i] *= i / m;
  return x;
}
export const peak = (x: Sig): number => { let p = 0; for (let i = 0; i < x.length; i++) { const v = x[i] < 0 ? -x[i] : x[i]; if (v > p) p = v; } return p; };
export const rms = (x: Sig, from = 0, to = x.length): number => { let s = 0; for (let i = from; i < to; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, to - from)); };
/** Bring to a level by its own loudness, so that parts can be balanced by ear-sized numbers. */
export const unit = (x: Sig, to = 1): Sig => { const p = peak(x); return p > 0 ? scale(x, to / p) : x; };
/** Read a signal at another speed. Four-point curve through the samples. */
export function read(x: Sig, p: number): number {
  const i = Math.floor(p), u = p - i, a = x[i - 1] ?? 0, b = x[i] ?? 0, c = x[i + 1] ?? 0, d = x[i + 2] ?? 0;
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
}
/** Round off anything that insists. */
export function press(x: Sig, drive: number): Sig { const k = 1 / Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive) * k; return x; }

/** Slow, smooth wandering between -1 and 1 that is the same whenever you ask about the same moment. */
export function drift(seed: number, t: number, period: number): number {
  const p = t / period, i = Math.floor(p), u = p - i;
  const h = (k: number) => { let s = Math.imul(k ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(seed | 0, 0x85ebca77); s ^= s >>> 16; s = Math.imul(s, 0xc2b2ae35); s ^= s >>> 15; return (s >>> 0) / 2147483648 - 1; };
  return lerp(h(i), h(i + 1), smooth(u));
}

// ---- room ----------------------------------------------------------------

/** Eight damped delay lines folded into each other. Used for the band's own room, so that the music does not borrow the scene's. */
export function hall(l: Sig, r: Sig, o: { seconds: number; dull: number; wet: number; size?: number; pre?: number }, rate = RATE): void {
  const size = o.size ?? 1, N = 8, len = [1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797].map(v => Math.round(v * size * rate / 48000));
  const lines = len.map(n => new Float32Array(n)), pos = new Int32Array(N), damp = new Float64Array(N), g = len.map(n => Math.pow(10, -3 * n / rate / o.seconds)), k = 1 - Math.exp(-TAU * o.dull / rate);
  const pre = new Float32Array(Math.max(1, at(o.pre ?? 0.012, rate))); let pp = 0; const v = new Float64Array(N);
  for (let i = 0; i < l.length; i++) {
    const inp = pre[pp]; pre[pp] = (l[i] + r[i]) * 0.5; if (++pp === pre.length) pp = 0;
    const side = (l[i] - r[i]) * 0.25; let sum = 0;
    for (let j = 0; j < N; j++) { const y = lines[j][pos[j]]; damp[j] += k * (y - damp[j]); v[j] = damp[j] * g[j]; sum += v[j]; }
    sum *= 2 / N; let a = 0, b = 0;
    for (let j = 0; j < N; j++) { lines[j][pos[j]] = inp + (j & 1 ? side : -side) + v[j] - sum; if (++pos[j] === len[j]) pos[j] = 0; if (j & 1) a += v[j] * (j & 2 ? 1 : -1); else b += v[j] * (j & 2 ? -1 : 1); }
    l[i] += a * o.wet; r[i] += b * o.wet;
  }
}
