// Ways of making a noise. Rubbing, bubbling, crumpling, breathing, turning.
// Each adds itself to a signal that is already there.
import { at, clamp, contact, Dice, hiss, lerp, RATE, ring, sig, smooth, sweep, TAU, type Mode, type Sig } from './dsp.ts';

/** One damped ripple. The crumb that crackle, grit and rain are made of. */
export function spark(out: Sig, i0: number, f: number, a: number, d: number, phase = 0, rate = RATE): void {
  if (f >= rate * 0.47) return;
  const w = TAU * f / rate, r = Math.pow(10, -3 / (d * rate)), b1 = 2 * r * Math.cos(w), b2 = -r * r, n = Math.min(out.length, i0 + Math.ceil(d * rate * 1.1));
  let y1 = a * Math.sin(phase - w) / r, y2 = a * Math.sin(phase - 2 * w) / (r * r), i = i0; for (; i < 0; i++) { const y = b1 * y1 + b2 * y2; y2 = y1; y1 = y; }
  for (; i < n; i++) { const y = b1 * y1 + b2 * y2; y2 = y1; y1 = y; out[i] += y; }
}
/** Many small sparks with a few loud ones among them, the way paper and gravel keep their accounts. `density(t)` is sparks a second. */
export function crackle(out: Sig, d: Dice, from: number, secs: number, density: (u: number) => number, o: { lo: number; hi: number; d: number; a: number; tail?: number }, rate = RATE): void {
  const top = 2600; let t = 0;
  while ((t += d.wait(top)) < secs) { if (d.get() * top > density(t / secs)) continue; const f = d.geo(o.lo, o.hi); spark(out, at(from + t, rate), f, o.a * Math.pow(d.get(), o.tail ?? 3.2) * (d.chance(0.5) ? 1 : -1), o.d * Math.sqrt(2600 / f) * d.range(0.6, 1.5), 0, rate); }
}
/** A bubble closing under the surface. It rings at a pitch set by its size and rises as it goes. */
export function bubble(out: Sig, i0: number, f: number, a: number, d: number, rise = 0.12, rate = RATE): void {
  const n = Math.min(out.length, i0 + Math.ceil(d * rate * 1.15)), k = Math.pow(10, -3 / (d * rate)); let p = 0, g = a, w = TAU * f / rate; const up = 1 + rise / (d * rate);
  for (let i = i0; i < n; i++) { p += w; w *= up; g *= k; if (i >= 0) out[i] += g * Math.sin(p) * Math.min(1, (i - i0) / 24); }
}
/** Two surfaces that catch and let go. `pace(u)` is how many times a second. */
export function creak(out: Sig, d: Dice, from: number, secs: number, pace: (u: number) => number, modes: readonly Mode[], o: { a: number; jitter?: number; swell?: (u: number) => number; ms?: number }, rate = RATE): void {
  const push = sig(secs, rate), tap = contact(o.ms ?? 0.5, rate), jitter = o.jitter ?? 0.12; let t = 0;
  while (t < secs) { const u = t / secs, a = (o.swell?.(u) ?? Math.sin(Math.PI * u)) * (0.55 + 0.9 * d.get() * d.get()); const i = at(t, rate); for (let j = 0; j < tap.length && i + j < push.length; j++) push[i + j] += tap[j] * a; t += (1 + jitter * d.bell()) / Math.max(4, pace(u)); }
  ring(out, at(from, rate), modes, push, o.a, rate);
}
/** Air pushed through a gap whose size keeps changing. */
export function rush(out: Sig, d: Dice, from: number, secs: number, o: { a: number; f: (u: number) => number; q?: number; level: (u: number) => number; shape?: 'low' | 'band' | 'high'; grain?: number }, rate = RATE): void {
  const x = hiss(sig(secs, rate), d.int(1 << 30)); sweep(x, o.shape ?? 'band', t => o.f(t / secs), o.q ?? 0.9, rate);
  let g = 0, target = 1, v = o.level(0), dv = 0; const i0 = at(from, rate), step = Math.max(1, Math.round(rate / 420)), HOLD = 16;
  for (let i = 0; i < x.length && i0 + i < out.length; i++) { if (i % HOLD === 0) dv = (o.level(Math.min(1, (i + HOLD) / x.length)) - v) / HOLD; v += dv; if (o.grain && i % step === 0) target = 1 - o.grain * d.get(); g += (target - g) * 0.02; if (i0 + i >= 0) out[i0 + i] += x[i] * o.a * v * (o.grain ? g : 1); }
}

const WAVE = 2048;
/** One turn of something that repeats, from the strength of its harmonics. */
export function turn(amps: readonly number[], seed = 1): Float32Array { const t = new Float32Array(WAVE + 1), d = new Dice(seed); amps.forEach((a, n) => { if (!a) return; const p = d.get() * TAU; for (let i = 0; i <= WAVE; i++) t[i] += a * Math.sin(TAU * (n + 1) * i / WAVE + p); }); return t; }
/** Go round and round at a changing speed. */
export function spin(out: Sig, wave: Float32Array, from: number, secs: number, f: (t: number) => number, level: (t: number) => number, rate = RATE, phase = 0): number {
  const n = at(secs, rate), i0 = at(from, rate); let p = phase, w = 0, g = 0, dw = 0, dg = 0;
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) { const t = i / rate, u = (i + 32) / rate; if (i === 0) { w = f(t) / rate; g = level(t); } dw = (f(u) / rate - w) / 32; dg = (level(u) - g) / 32; }
    w += dw; g += dg; p += w; p -= Math.floor(p); const x = p * WAVE, k = x | 0, j = i0 + i; if (j >= 0 && j < out.length) out[j] += g * (wave[k] + (wave[k + 1] - wave[k]) * (x - k));
  }
  return p;
}

// ---- throats ---------------------------------------------------------------

/** A curve through [where, value] points, 0..1. */
export const line = (pts: readonly (readonly [number, number])[]) => (u: number): number => { let k = 0; while (k < pts.length - 2 && u > pts[k + 1][0]) k++; const [a, p] = pts[k], [b, q] = pts[k + 1]; return lerp(p, q, smooth(clamp((u - a) / (b - a || 1), 0, 1))); };
export interface Mouth { /** centre Hz over the breath, width Hz, strength */ f: (u: number) => number; w: number; a: number }
/** Air and folds through a mouth. `folds` is the pitch of the voice, `voiced` how much of the breath it catches. Never very much, here. */
export function utter(out: Sig, d: Dice, from: number, secs: number, o: { breath: (u: number) => number; voiced?: (u: number) => number; folds?: (u: number) => number; mouth: readonly Mouth[]; a: number }, rate = RATE): void {
  const n = at(secs, rate), src = sig(secs, rate), air = hiss(sig(secs, rate), d.int(1 << 30)), STEP = 48; let phase = 0, open = 0, wob = 0, shim = 1, tilt = 0, prev = 0, b = o.breath(0), v0 = o.voiced?.(0) ?? 0, f = o.folds?.(0) ?? 0, db = 0, dv = 0, df = 0;
  for (let i = 0; i < n; i++) {
    if (i % STEP === 0) { const u = Math.min(1, (i + STEP) / n); db = (o.breath(u) - b) / STEP; dv = ((o.voiced?.(u) ?? 0) - v0) / STEP; df = ((o.folds?.(u) ?? 0) - f) / STEP; }
    b += db; v0 += dv; f += df; let v = 0;
    if (f > 0) { phase += f * (1 + wob) / rate; if (phase >= 1) { phase -= 1; wob = 0.014 * d.bell(); shim = 1 + 0.09 * d.bell(); }
      // Folds open slowly, close quickly, and are shut for a third of the time.
      open = phase < 0.46 ? 0.5 - 0.5 * Math.cos(Math.PI * phase / 0.46) : phase < 0.66 ? Math.cos(Math.PI / 2 * (phase - 0.46) / 0.2) : 0; const g = open * shim; v = (g - prev) * 9; prev = g; }
    tilt += 0.32 * (v - tilt);
    src[i] = air[i] * b * (f > 0 ? 0.55 + 0.45 * open : 1) + tilt * v0 * 6;
  }
  // Each resonance of the mouth is its own path out, taken in turn from either side.
  const i0 = at(from, rate);
  o.mouth.forEach((m, k) => { const x = sweep(Float32Array.from(src), 'band', t => m.f(t / secs), m.f(0.4) / m.w, rate), g = o.a * m.a * (k & 1 ? -1 : 1); for (let i = Math.max(0, -i0); i < n && i0 + i < out.length; i++) out[i0 + i] += x[i] * g; });
}
