// A pair of ears made of arithmetic, for a workshop where nobody can listen.
// Used by the bench, the tests and tools/listen.mjs, and by the game only to
// bring each sound to its proper loudness.
import { clamp, high, RATE, TAU, type Sig } from './dsp.ts';

/** In-place complex transform. Length must be a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1, step = TAU / len, wr = Math.cos(step), wi = -Math.sin(step);
    // Twiddles for one stage, then every butterfly in it.
    const cr = new Float64Array(half), ci = new Float64Array(half); let a = 1, b = 0;
    for (let k = 0; k < half; k++) { if ((k & 63) === 0) { a = Math.cos(step * k); b = -Math.sin(step * k); } cr[k] = a; ci[k] = b; const t = a * wr - b * wi; b = a * wi + b * wr; a = t; }
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) {
      const p = i + k, q = p + half, xr = re[q] * cr[k] - im[q] * ci[k], xi = re[q] * ci[k] + im[q] * cr[k];
      re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
    }
  }
}
export const pow2 = (n: number): number => { let p = 1; while (p < n) p <<= 1; return p; };
/** Level at each frequency, in dB, where 0 is a full-scale sine. Bin k is k * rate / size Hz. */
export function spectrum(x: ArrayLike<number>, from = 0, n = x.length - from, size = pow2(n) * 2): Float64Array {
  const re = new Float64Array(size), im = new Float64Array(size); let s = 0;
  for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(TAU * i / n); s += w; re[i] = (x[from + i] ?? 0) * w; }
  fft(re, im); const out = new Float64Array(size / 2), k = 2 / s;
  for (let i = 0; i < out.length; i++) out[i] = 20 * Math.log10(Math.hypot(re[i], im[i]) * k + 1e-9);
  return out;
}

// ---- loudness, after ITU-R BS.1770 ----------------------------------------

/** What is left after the head and the ear have had their say. */
export function weigh(x: Sig, rate = RATE): Float32Array {
  let K = Math.tan(Math.PI * 1681.974450955533 / rate), Q = 0.7071752369554196; const V = Math.pow(10, 3.999843853973347 / 20), B = Math.pow(V, 0.4996667741545416);
  let a0 = 1 + K / Q + K * K; const p0 = (V + B * K / Q + K * K) / a0, p1 = 2 * (K * K - V) / a0, p2 = (V - B * K / Q + K * K) / a0, p3 = 2 * (K * K - 1) / a0, p4 = (1 - K / Q + K * K) / a0;
  K = Math.tan(Math.PI * 38.13547087602444 / rate); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K; const r3 = 2 * (K * K - 1) / a0, r4 = (1 - K / Q + K * K) / a0;
  const out = new Float32Array(x.length); let z1 = 0, z2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = x[i], a = p0 * v + z1; z1 = p1 * v - p3 * a + z2; z2 = p2 * v - p4 * a;
    const b = a + y1; y1 = -2 * a - r3 * b + y2; y2 = a - r4 * b; out[i] = b;
  }
  return out;
}
const lufs = (power: number): number => power > 0 ? -0.691 + 10 * Math.log10(power) : -120;
/** Loudness of every window, in LUFS. */
export function loudness(chans: readonly Sig[], rate = RATE, window = 0.4, hop = 0.1): number[] {
  const n = chans[0].length, w = Math.round(window * rate), h = Math.round(hop * rate), sum = new Float64Array(n + 1);
  for (const c of chans) { const k = weigh(c, rate); for (let i = 0; i < n; i++) sum[i + 1] += k[i] * k[i]; }
  for (let i = 0; i < n; i++) sum[i + 1] += sum[i];
  const out: number[] = []; for (let i = 0; i === 0 || i + h <= n; i += h) out.push(lufs((sum[Math.min(n, i + w)] - sum[i]) / w));
  return out;
}
/** The loudest 400 ms. What people mean by how loud a sound was. */
export const loudest = (chans: readonly Sig[], rate = RATE): number => Math.max(...loudness(chans, rate, 0.4, 0.05));
/** The loudest eighth of a second, which is about as long as an ear needs to make up its mind. Fair to a knock as well as to a bell. */
export const heard = (chans: readonly Sig[], rate = RATE): number => Math.max(...loudness(chans, rate, 0.125, 0.0125));
/** Programme loudness with the usual gates, so that silence between phrases does not count as quiet music. */
export function programme(chans: readonly Sig[], rate = RATE): number {
  const all = loudness(chans, rate).filter(v => v > -70), mean = (l: number[]) => l.length ? 10 * Math.log10(l.reduce((s, v) => s + Math.pow(10, v / 10), 0) / l.length) : -120;
  const gate = mean(all) - 10; return mean(all.filter(v => v > gate));
}

// ---- colour, decay, pitch --------------------------------------------------

export const peakDb = (x: Sig): number => { let p = 0; for (let i = 0; i < x.length; i++) p = Math.max(p, Math.abs(x[i])); return 20 * Math.log10(p + 1e-9); };
export const rmsDb = (x: Sig): number => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i] * x[i]; return 10 * Math.log10(s / x.length + 1e-18); };
export const offset = (x: Sig): number => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; return s / x.length; };
const FRAME = 2048;
/** Average power spectrum over the whole of a sound. */
export function average(x: Sig, size = FRAME, hop = size / 2): Float64Array {
  const out = new Float64Array(size / 2), re = new Float64Array(size), im = new Float64Array(size); let frames = 0;
  for (let at = 0; at === 0 || at + size <= x.length; at += hop) {
    im.fill(0); for (let i = 0; i < size; i++) re[i] = (x[at + i] ?? 0) * (0.5 - 0.5 * Math.cos(TAU * i / size));
    fft(re, im); for (let i = 0; i < out.length; i++) out[i] += re[i] * re[i] + im[i] * im[i]; frames++;
  }
  for (let i = 0; i < out.length; i++) out[i] /= frames;
  return out;
}
export function centroid(x: Sig, rate = RATE): number { const p = average(x); let a = 0, b = 0; for (let i = 1; i < p.length; i++) { a += p[i] * i; b += p[i]; } return b > 0 ? a / b * rate / FRAME : 0; }
/** 0 is a pure tone, 1 is white noise. Geometric over arithmetic mean, 100 Hz to 10 kHz. */
export function flatness(x: Sig, rate = RATE): number { const p = average(x), a = Math.max(1, Math.round(100 * FRAME / rate)), b = Math.min(p.length, Math.round(10000 * FRAME / rate)); let g = 0, m = 0; for (let i = a; i < b; i++) { g += Math.log(p[i] + 1e-20); m += p[i]; } const n = b - a; return Math.exp(g / n) / (m / n + 1e-20); }
/** Seconds to fall 60 dB, from the slope of what is still to come between -5 and -30 dB. */
export function decay(x: Sig, rate = RATE): number {
  let p = 0, at = 0; for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > p) { p = Math.abs(x[i]); at = i; }
  const e = new Float64Array(x.length + 1); for (let i = x.length - 1; i >= at; i--) e[i] = e[i + 1] + x[i] * x[i];
  const top = e[at]; if (!(top > 0)) return 0; let a = at, b = at; const la = top * Math.pow(10, -0.5), lb = top * Math.pow(10, -3);
  while (a < x.length && e[a] > la) a++; b = a; while (b < x.length && e[b] > lb) b++;
  return (b - a) / rate * 60 / 25;
}
export interface Partial { f: number; db: number }
/** The strongest steady components, loudest first, within `floor` dB of the top one. */
export function partials(x: Sig, o: { from?: number; seconds?: number; floor?: number; max?: number; lo?: number; hi?: number } = {}, rate = RATE): Partial[] {
  const n = Math.min(x.length, Math.round((o.seconds ?? 0.6) * rate)), from = Math.round((o.from ?? 0.02) * rate), size = pow2(n) * 4, s = spectrum(x, from, n, size), hz = rate / size;
  const lo = Math.max(2, Math.floor((o.lo ?? 60) / hz)), hi = Math.min(s.length - 2, Math.ceil((o.hi ?? 9000) / hz)), reach = Math.max(2, Math.round(2.2 * rate / n / hz)); let top = -200; for (let i = lo; i < hi; i++) top = Math.max(top, s[i]);
  const out: Partial[] = [];
  for (let i = lo; i < hi; i++) {
    const v = s[i]; if (v < top - (o.floor ?? 40) || v < s[i - 1] || v < s[i + 1]) continue;
    let best = true; for (let j = Math.max(1, i - reach); j <= Math.min(s.length - 1, i + reach); j++) if (s[j] > v) { best = false; break; }
    if (!best) continue;
    const a = s[i - 1], c = s[i + 1], u = 0.5 * (a - c) / (a - 2 * v + c || 1); out.push({ f: (i + u) * hz, db: v - top });
  }
  return out.sort((p, q) => q.db - p.db).slice(0, o.max ?? 14);
}
export const cents = (a: number, b: number): number => 1200 * Math.log2(a / b);
/** How much of a sound's ringing energy sits on frequencies another sound also has, 0..1. */
export function shared(a: readonly Partial[], b: readonly Partial[], within = 35): { part: number; on: number[] } {
  let all = 0, both = 0; const on: number[] = [];
  for (const p of a) { const e = Math.pow(10, p.db / 10); all += e; if (b.some(q => Math.abs(cents(p.f, q.f)) <= within)) { both += e; on.push(Math.round(p.f)); } }
  return { part: all ? both / all : 0, on: on.sort((x, y) => x - y) };
}
/** Fundamental by autocorrelation, in Hz. Good for one voice at a time. */
export function pitch(x: Sig, from: number, seconds: number, lo = 60, hi = 1600, rate = RATE): number {
  const a = Math.round(from * rate), n = Math.min(Math.round(seconds * rate), x.length - a), size = pow2(n * 2), re = new Float64Array(size), im = new Float64Array(size);
  for (let i = 0; i < n; i++) re[i] = x[a + i]; fft(re, im); for (let i = 0; i < size; i++) { re[i] = re[i] * re[i] + im[i] * im[i]; im[i] = 0; } fft(re, im);
  const l0 = Math.floor(rate / hi), l1 = Math.min(n - 1, Math.ceil(rate / lo)), v = (i: number) => re[i] / (n - i); let best = l0; for (let i = l0; i <= l1; i++) if (v(i) > v(best)) best = i;
  for (let d = Math.floor(best / l0); d >= 2; d--) { const c = Math.round(best / d); if (c < l0) continue; let m = c; for (let i = c - 2; i <= c + 2; i++) if (v(i) > v(m)) m = i; if (v(m) > 0.92 * v(best)) { best = m; break; } }
  const p = v(best - 1), q = v(best), r = v(best + 1); return rate / (best + 0.5 * (p - r) / (p - 2 * q + r || 1));
}

// ---- time ------------------------------------------------------------------

/** Moments at which something is struck, in seconds. Looks at the bright part of the sound, where blows live and ringing does not. */
export function strikes(x: Sig, o: { above?: number; gap?: number; lift?: number } = {}, rate = RATE): number[] {
  const h = high(Float32Array.from(x), o.above ?? 2500, rate), bin = Math.max(1, Math.round(rate * 0.00025)), n = Math.floor(h.length / bin), e = new Float64Array(n); let top = 0;
  for (let i = 0; i < n; i++) { let m = 0; for (let j = 0; j < bin; j++) m = Math.max(m, Math.abs(h[i * bin + j])); e[i] = m; top = Math.max(top, m); }
  const out: number[] = [], gap = (o.gap ?? 0.04) * rate / bin, lift = o.lift ?? 4; let last = -1e9, slow = 0;
  for (let i = 0; i < n; i++) {
    if (e[i] > top * 0.06 && e[i] > slow * lift && i - last > gap) { let p = i; for (let j = i; j < Math.min(n, i + 16); j++) if (e[j] > e[p]) p = j; let k = i; while (k < p && e[k] < e[p] * 0.25) k++; out.push(k * bin / rate); last = i; }
    slow = Math.max(e[i], slow * 0.985);
  }
  return out;
}
/** Places where the line jumps in a way its neighbours do not. Returns the moments and how far they stand out. */
export function clicks(x: Sig, rate = RATE, over = 14): { t: number; times: number }[] {
  const n = x.length, d = new Float32Array(n); for (let i = 2; i < n - 1; i++) d[i] = Math.abs(x[i + 1] - 3 * x[i] + 3 * x[i - 1] - x[i - 2]);
  const w = Math.round(rate * 0.004), out: { t: number; times: number }[] = []; let sum = 0;
  for (let i = 0; i < Math.min(n, 2 * w); i++) sum += d[i];
  for (let i = w; i < n - w; i++) {
    if (i > w) sum += d[i + w - 1] - d[i - w - 1]; const near = (sum - d[i] - d[i - 1] - d[i + 1]) / (2 * w - 3) + 1e-7;
    if (d[i] > near * over && d[i] > 0.0012) { const last = out[out.length - 1]; if (last && i / rate - last.t < 0.004) last.times = Math.max(last.times, d[i] / near); else out.push({ t: i / rate, times: d[i] / near }); }
  }
  return out;
}
/** How closely any stretch of a sound comes back later. 1 is an exact repeat, noise sits near 0. */
export function repeats(x: Sig, o: { window?: number; probes?: number; skip?: number } = {}, rate = RATE): { most: number; after: number } {
  const w = Math.round((o.window ?? 0.5) * rate), probes = o.probes ?? 8, skip = Math.round((o.skip ?? 0.6) * rate), size = pow2(x.length + w), n = x.length;
  const X = new Float64Array(size), Y = new Float64Array(size); for (let i = 0; i < n; i++) X[i] = x[i]; fft(X, Y);
  const e = new Float64Array(n + 1); for (let i = 0; i < n; i++) e[i + 1] = e[i] + x[i] * x[i];
  let most = 0, after = 0;
  for (let p = 0; p < probes; p++) {
    const a = Math.floor((n - w) * (p + 0.5) / probes), re = new Float64Array(size), im = new Float64Array(size); for (let i = 0; i < w; i++) re[i] = x[a + i];
    const self = e[a + w] - e[a]; if (self <= 0) continue; fft(re, im);
    for (let i = 0; i < size; i++) { const r = X[i] * re[i] + Y[i] * im[i], m = Y[i] * re[i] - X[i] * im[i]; re[i] = r; im[i] = -m; }
    fft(re, im);
    for (let i = 0; i + w <= n; i++) { if (Math.abs(i - a) < skip) continue; const c = re[i] / size / Math.sqrt(self * (e[i + w] - e[i]) + 1e-12); if (c > most) { most = c; after = Math.abs(i - a) / rate; } }
  }
  return { most: clamp(most, 0, 1), after };
}
/** The same question asked of the loudness contour instead of the wave: does it come round again? */
export function rounds(x: Sig, rate = RATE, frame = 0.05): { most: number; after: number } {
  const w = Math.round(frame * rate), n = Math.floor(x.length / w), e = new Float64Array(n); let m = 0;
  for (let i = 0; i < n; i++) { let s = 1e-9; for (let j = 0; j < w; j++) s += x[i * w + j] * x[i * w + j]; e[i] = Math.log(s); m += e[i] / n; }
  let v = 0; for (let i = 0; i < n; i++) { e[i] -= m; v += e[i] * e[i]; } let most = 0, after = 0;
  for (let lag = Math.round(2 / frame); lag < n * 0.6; lag++) { let s = 0; for (let i = 0; i + lag < n; i++) s += e[i] * e[i + lag]; const c = s / v * n / (n - lag); if (c > most) { most = c; after = lag * frame; } }
  return { most, after };
}
