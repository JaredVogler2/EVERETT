// The Low Water Band, one instrument at a time. An upright piano nobody can
// afford to have looked at, a clarinet, a plucked bass, brushes, and a drum
// that used to be the nose of an aeroplane.
import { add, at, clamp, contact, Dice, high, hiss, lerp, low, RATE, ring, sig, smooth, sweep, TAU, tidy, twin, type Mode, type Sig } from './dsp.ts';
import { bent, hz, overtone, slipped, spinner, stiffness } from './kin.ts';

// ---- piano -----------------------------------------------------------------

/** The case, the keybed and the board behind the strings. The same thump under every note. */
const CASE: readonly Mode[] = [{ f: 74, a: 0.5, d: 0.17 }, { f: 118, a: 0.8, d: 0.15 }, { f: 187, a: 0.7, d: 0.12 }, { f: 274, a: 0.45, d: 0.1 }, { f: 418, a: 0.32, d: 0.075 }, { f: 655, a: 0.2, d: 0.05 }, { f: 1130, a: 0.1, d: 0.03 }];
/** Where the soundboard is keen and where it is not. */
const board = (f: number): number => (f * f / (f * f + 6400)) * (1 + 0.26 * Math.sin(f / 61) * Math.exp(-f / 1700) + 0.18 * Math.sin(f / 23 + 1));
/** Whoever last regulated this piano got the tuning wrong and the touch right: every key answers as loudly as its neighbours. */
const touch = new Map<number, number>();
function even(midi: number): number { let g = touch.get(midi); if (g === undefined) { let e = 0; const f0 = hz(midi), B = stiffness(midi); for (let n = 1; n < 24; n++) { const f = overtone(f0, n, B); if (f > 6000) break; const a = partial(n, f, midi, 0.6, 0.121); e += a * a * (f > 1500 ? 1.8 : f < 90 ? 0.6 : 1); } g = 0.42 * Math.pow(2, -Math.max(0, midi - 58) / 58) / Math.sqrt(e); touch.set(midi, g); } return g; }
/** How much of the nth partial a hammer finds. Harder felt finds more of the high ones. */
const partial = (n: number, f: number, midi: number, hit: number, place: number): number => { const felt = (430 + 1050 * Math.pow(hit, 1.5)) * Math.pow(2, (midi - 60) / 27); return (Math.abs(Math.sin(n * Math.PI * place)) + 0.05) * Math.pow(n, -0.42) / Math.pow(1 + (f / felt) * (f / felt), 0.98) * board(f); };

/** Felt arriving: a breath of noise that is over before you have noticed it. */
function felt(d: Dice, secs: number, gain: number, from: number, to: number): Sig { const h = low(high(hiss(sig(secs), d.int(1e9), gain), from), to); for (let i = 0; i < h.length; i++) { const u = i / h.length; h[i] *= Math.min(1, u * 12) * (1 - u) * (1 - u); } return h; }

/** One key. `string` picks a single string of the pair, so that a duet of buffers can be pulled apart in cents while they play; left out, both sound with the piano `detune` cents out of true. */
export function key(midi: number, hit = 0.6, o: { seconds?: number; detune?: number; string?: 0 | 1; seed?: number } = {}): Sig {
  const f0 = hz(midi), B = stiffness(midi), sus = clamp(9.2 * Math.pow(2, -(midi - 40) / 21), 0.5, 11), secs = Math.min(o.seconds ?? 6, sus * 1.35 + 0.4), x = sig(secs), d = new Dice((o.seed ?? 0) * 7919 + midi * 131 + 5);
  const force = even(midi) * Math.pow(hit / 0.6, 1.25), place = 0.121 + 0.006 * d.bi(), top = Math.min(9500, 2600 + 9000 * hit), slip = o.string === undefined ? slipped(midi, o.detune ?? 0) : { key: 0, apart: 0 };
  const push = contact(clamp(0.5 * Math.pow(2, -(midi - 60) / 30) * (1.3 - 0.5 * hit), 0.22, 1.1));
  for (let s = 0; s < 2; s++) {
    if (o.string !== undefined && o.string !== s) continue;
    const pull = bent(slip.key + (s ? slip.apart - 0.35 : 0)), modes: Mode[] = [];
    for (let n = 1; n < 48; n++) {
      const f = overtone(f0, n, B) * pull; if (f > top) break;
      const a = force * partial(n, f, midi, hit, place) * (s ? 0.62 : 0.8) * (1 + 0.1 * d.bi());
      const fall = sus / (1 + 0.13 * (n - 1) + Math.pow(f / 3300, 1.5));
      // Up and down against the board the string spends itself quickly; side to side it goes on.
      modes.push({ f, a: a * 0.74, d: fall * 0.42 });
      if (n < 15) modes.push({ f: f * bent(0.55 * d.bi()), a: a * 0.26 * Math.pow(0.93, n), d: fall * 1.25 });
    }
    ring(x, 20, modes, push);
  }
  if (!o.string) { const thump = contact(5.5); ring(x, 10, CASE, thump, 0.085 * (0.35 + 0.65 * hit)); add(x, felt(d, 0.014, 0.022 * hit, 900, 3200), 14); }
  return tidy(x, RATE, Math.min(0.25, secs * 0.2));
}
/** A key whose string has gone. Wood, felt, and the place where a note would be. */
export function deadKey(midi: number, hit = 0.6): Sig {
  const x = sig(0.5), d = new Dice(midi * 31 + 9); ring(x, 10, CASE, contact(6), 0.2 * (0.4 + 0.6 * hit)); ring(x, at(0.004), [{ f: 940, a: 0.05, d: 0.03 }, { f: 1610, a: 0.03, d: 0.02 }, { f: 330, a: 0.07, d: 0.05 }], contact(1.6)); add(x, felt(d, 0.034, 0.013, 500, 2400), at(0.002)); return tidy(x);
}

// ---- reed ------------------------------------------------------------------

export interface Breath { t: number; midi: number; secs: number; /** 0..1 */ level: number; /** joined to the note before without the tongue */ slur?: boolean; /** cents the note starts below itself */ scoop?: number }
/** A column of air, a reed and somebody's breath, played through a whole phrase at a time so that the notes belong to each other. */
export function reed(line: readonly Breath[], seconds: number, seed: number, o: { vibrato?: number; air?: number } = {}): Sig {
  const x = sig(seconds), n = x.length, d = new Dice(seed), MASK = 4095, bore = new Float64Array(MASK + 1), airy = o.air ?? 1;
  // Breath and fingering first, on a slow clock.
  const STEP = 16, m = Math.ceil(n / STEP) + 2, puff = new Float64Array(m), tube = new Float64Array(m), loud = new Float64Array(m), notes = [...line].sort((a, b) => a.t - b.t);
  if (!notes.length) return x;
  const tied = notes.map((v, i) => !!v.slur && i > 0 && v.t - notes[i - 1].t - notes[i - 1].secs < 0.12);
  let k = 0, p = 0, len = RATE / hz(notes[0].midi) / 2, g = 0; const turns = d.get() * TAU, rate = d.range(4.7, 5.3);
  for (let i = 0; i < m; i++) {
    const t = i * STEP / RATE; while (k < notes.length - 1 && t >= notes[k + 1].t - 0.003) k++;
    const v = notes[k], u = t - v.t, low = Math.pow(220 / hz(v.midi), 0.8), on = u >= -0.003 && (u < v.secs || (tied[k + 1] ?? false));
    // A long note swells and settles. A short one just speaks. Let go of the reed and it jumps.
    const long = clamp((v.secs - 0.35) / 1.2, 0, 1), arc = 1 + 0.12 * long * Math.sin(Math.PI * clamp(u / v.secs, 0, 1)) - 0.08 * long * smooth(u / v.secs), tongue = tied[k] ? 0 : 0.42 * Math.min(1.5, low) * Math.exp(-Math.max(0, u) / 0.03);
    const want = on ? (0.5 + 0.2 * v.level) * arc * (1 + tongue) : 0; p += (want - p) * (want > p ? (tied[k] ? 0.03 : clamp(lerp(0.06, 0.15, v.level) * low, 0.03, 0.4)) : on ? 0.02 : 0.0085); puff[i] = p;
    g += ((0.16 + 0.84 * Math.pow(v.level, 1.3)) * (0.86 + 0.2 * long * Math.sin(Math.PI * clamp(u / v.secs, 0, 1))) - g) * (tied[k] ? 0.006 : 0.02); loud[i] = g;
    const wob = (o.vibrato ?? 1) * 7 * smooth((u - 0.32) / 0.6) * long * Math.sin(turns + TAU * rate * (1 + 0.04 * Math.sin(t * 1.7)) * t) + 2.2 * Math.sin(t * 2.3 + seed) + 1.4 * Math.sin(t * 5.9), dip = (v.scoop ?? (tied[k] ? 0 : 14)) * Math.exp(-Math.max(0, u) / 0.045);
    const target = RATE / (hz(v.midi) * bent(wob - dip + 0.0045 * hz(v.midi))) / 2; len += (target - len) * (u < 0.05 ? 0.055 : 0.2); tube[i] = len;
  }
  let w = 0, last = 0, wet = 0, s = d.int(1 << 30) | 0; const breath = low(high(hiss(sig(seconds), d.int(1 << 30), 0.011 * airy), 1400), 5200);
  for (let i = 0; i < n; i++) {
    const c = i / STEP, j = c | 0, u = c - j; let b = puff[j] + (puff[j + 1] - puff[j]) * u; const D = tube[j] + (tube[j + 1] - tube[j]) * u - 0.44;
    s = (Math.imul(s, 1664525) + 1013904223) | 0; wet += 0.34 * (s / 2147483648 - wet); b += b * wet * 0.115 * airy;
    const r = w - D, ri = Math.floor(r), f = r - ri, y = bore[ri & MASK] * (1 - f) + bore[(ri + 1) & MASK] * f, back = -0.475 * (y + last); last = y;
    const dp = back - b, v = b + dp * clamp(0.7 - 0.3 * dp, -1, 1); bore[w & MASK] = v; w++; x[i] = v;
  }
  // Out of the bell and the holes, and quieter when the player means it to be.
  high(x, 130); high(x, 210, RATE, 0.6); low(x, 5200); low(x, 7000);
  for (let i = 0; i < n; i++) { const j = (i / STEP) | 0; x[i] = (x[i] * 0.9 + breath[i] * Math.min(1, puff[j] * 1.6)) * loud[j]; }
  return tidy(x);
}

// ---- bass ------------------------------------------------------------------

/** Gut, a finger, and a box you could hide in. */
export function pluck(midi: number, hit = 0.6, o: { seconds?: number; seed?: number } = {}): Sig {
  const f0 = hz(midi), sus = clamp(2.7 * Math.pow(2, -(midi - 28) / 19), 0.7, 3.2), secs = Math.min(o.seconds ?? 3, sus * 1.2 + 0.2), x = sig(secs), d = new Dice((o.seed ?? 0) * 4099 + midi * 17 + 3), place = 0.21 + 0.03 * d.bi(), modes: Mode[] = [];
  for (let n = 1; n < 30; n++) { const f = n * f0 * Math.sqrt(1 + 0.00009 * n * n); if (f > 3400) break; modes.push({ f, a: (Math.abs(Math.sin(n * Math.PI * place)) + 0.03) * Math.pow(n, -0.55) / Math.pow(1 + Math.pow(f / (330 + 520 * hit), 2), 0.9) * (1 + 0.5 * Math.exp(-Math.pow((f - 105) / 48, 2)) + 0.3 * Math.exp(-Math.pow((f - 210) / 60, 2))) * (f * f / (f * f + 1700)), d: sus / (1 + 0.3 * (n - 1) + f / 1500) }); }
  ring(x, 16, modes, contact(3.8 - 1.2 * hit, RATE, 1.2), Math.pow(hit / 0.6, 1.1));
  ring(x, 12, [{ f: 62, a: 0.34, d: 0.16 }, { f: 98, a: 0.4, d: 0.13 }, { f: 163, a: 0.26, d: 0.1 }, { f: 228, a: 0.18, d: 0.08 }, { f: 610, a: 0.05, d: 0.03 }, { f: 1450, a: 0.035 * hit, d: 0.018 }], contact(5), 0.36 * hit / 0.6);
  return tidy(x, RATE, Math.min(0.2, secs * 0.25), 18);
}

// ---- brushes and the spinner -------------------------------------------------

const SNARE: readonly Mode[] = [{ f: 186, a: 0.8, d: 0.11 }, { f: 297, a: 0.42, d: 0.085 }, { f: 331, a: 0.34, d: 0.08 }, { f: 447, a: 0.2, d: 0.06 }, { f: 612, a: 0.12, d: 0.045 }];
/** Wire on calfskin: a lot of small arrivals that are never quite together. */
export function tap(d: Dice, hit = 0.5): Sig {
  const x = sig(0.32), wires = 14 + d.int(8), pat = sig(0.03), one = contact(0.35); for (let i = 0; i < wires; i++) { const j = at(0.001 + 0.011 * d.get() * d.get() * (1.3 - hit)); for (let q = 0; q < one.length; q++) pat[j + q] += one[q] * d.range(0.3, 1) / wires; }
  ring(x, 8, SNARE.map(m => ({ ...m, f: m.f * (1 + 0.01 * d.bi()), a: m.a * d.range(0.8, 1.2) })), pat, 0.5 * hit);
  const buzz = hiss(sig(0.3), d.int(1 << 30)), len = 0.055 + 0.05 * hit, k = Math.pow(10, -3 / (len * 2 * RATE)); let g = 1; for (let i = 0; i < buzz.length; i++) { buzz[i] *= g * Math.min(1, i / 130); g *= k; }
  high(buzz, 1500); low(buzz, 7600); add(x, buzz, 14, 0.44 * hit); return tidy(x);
}
/** A slow circle on the skin, `secs` long, loudest where the hand turns over. */
export function stir(d: Dice, secs: number, level = 0.5): Sig {
  const x = hiss(sig(secs), d.int(1 << 30)), c = d.range(2300, 2900); sweep(x, 'band', t => c * (1 + 0.42 * Math.sin(Math.PI * t / secs)), 0.62);
  let g = 0; const step = 90; let to = 1; for (let i = 0; i < x.length; i++) { const u = i / x.length; if (i % step === 0) to = 0.62 + 0.55 * d.get(); g += (to - g) * 0.03; x[i] *= g * level * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.3) * 0.3; }
  return low(high(x, 700), 8200);
}
/** The spinner drum. `edge` 0 is the middle of the skin, 1 is right by the metal. */
export function drum(d: Dice, hit = 0.6, edge = 0.45, o: { soft?: boolean; tone?: number } = {}): Sig {
  const x = sig(1.35), ms = o.soft ? 3.4 : 1.7 - 0.9 * hit; ring(x, 16, spinner(d, { edge, tone: o.tone }), contact(ms), 0.7 * (0.3 + 0.7 * hit));
  const slap = low(high(hiss(sig(0.02), d.int(1 << 30)), 700), o.soft ? 1500 : 4200); for (let i = 0; i < slap.length; i++) slap[i] *= Math.exp(-i / 150) * Math.min(1, i / 10); add(x, slap, 14, (o.soft ? 0.05 : 0.16) * hit * (0.5 + edge)); return tidy(x);
}
/** The bare rim. */
export function rim(d: Dice, hit = 0.6): Sig {
  const x = sig(0.95), m: Mode[] = []; for (const [r, a, t] of [[1, 0.1, 0.5], [1.503, 0.14, 0.42], [1.994, 0.34, 0.4], [2.985, 0.42, 0.3], [4.08, 0.4, 0.23], [5.3, 0.3, 0.17], [6.61, 0.22, 0.12], [7.98, 0.16, 0.09], [9.41, 0.12, 0.07]] as const) m.push(...twin({ f: r * hz(74), a: a * d.range(0.75, 1.25), d: t }, 2 + r));
  ring(x, 16, m, contact(0.26 - 0.1 * hit), 0.6 * (0.3 + 0.7 * hit)); ring(x, 14, [{ f: 640, a: 0.3, d: 0.03 }, { f: 1330, a: 0.4, d: 0.022 }, { f: 2210, a: 0.3, d: 0.015 }, { f: 147, a: 0.25, d: 0.12 }], contact(0.5), 0.5); return tidy(x);
}
