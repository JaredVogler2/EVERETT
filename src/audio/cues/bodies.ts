// People and birds. Kept short and kept human: more breath than voice, and
// nobody performs.
import { add, at, clamp, contact, lerp, ring, rough, scale, sig, smooth, sweep, type Dice, type Mode, type Sig } from '../dsp.ts';
import { crackle, creak, line, rush, spark, spin, turn, utter, type Mouth } from '../ways.ts';
import type { Ground, Maker } from './maker.ts';

type Row = readonly [number, number, number];
interface Floor { body: readonly Row[]; heel: readonly Row[]; ms: number; grit: number; lo: number; hi: number; scuff: number }
/** What answers when a boot comes down. The pier is boards over water, the hall is boards over a crawl space, and the catwalk sings. */
const FLOORS: Record<Ground, Floor> = {
  plank: { body: [[71, 0.36, 0.13], [108, 0.72, 0.145], [164, 0.9, 0.125], [236, 0.85, 0.105], [352, 0.66, 0.085], [520, 0.5, 0.06], [790, 0.36, 0.042], [1180, 0.24, 0.028]], heel: [[1350, 0.5, 0.012], [2250, 0.35, 0.008]], ms: 3.4, grit: 240, lo: 1300, hi: 5200, scuff: 0.6 },
  board: { body: [[94, 0.45, 0.1], [149, 0.8, 0.1], [228, 0.85, 0.085], [338, 0.72, 0.068], [507, 0.55, 0.052], [765, 0.4, 0.037], [1150, 0.28, 0.026]], heel: [[1420, 0.6, 0.012], [2380, 0.42, 0.008], [3700, 0.2, 0.005]], ms: 2.8, grit: 70, lo: 1800, hi: 6200, scuff: 0.45 },
  stone: { body: [[98, 0.7, 0.036], [185, 0.52, 0.028], [340, 0.36, 0.02]], heel: [[1150, 0.55, 0.012], [1900, 0.5, 0.009], [3100, 0.36, 0.006]], ms: 1.9, grit: 900, lo: 1700, hi: 8800, scuff: 1 },
  concrete: { body: [[84, 0.95, 0.042], [150, 0.65, 0.032], [290, 0.38, 0.022]], heel: [[980, 0.5, 0.014], [1700, 0.5, 0.01], [2700, 0.3, 0.007]], ms: 2.6, grit: 260, lo: 1500, hi: 6400, scuff: 0.7 },
  grate: { body: [[132, 0.55, 0.12], [212, 0.6, 0.2], [299, 0.7, 0.26], [444, 0.6, 0.27], [587, 0.6, 0.3], [836, 0.5, 0.25], [1171, 0.45, 0.21], [1660, 0.36, 0.16], [2396, 0.26, 0.11], [3500, 0.16, 0.07]], heel: [[2900, 0.4, 0.02], [4700, 0.3, 0.014]], ms: 0.9, grit: 60, lo: 2200, hi: 7000, scuff: 0.35 },
  deck: { body: [[58, 0.4, 0.15], [92, 0.7, 0.16], [141, 0.85, 0.145], [212, 0.8, 0.125], [299, 0.66, 0.115], [470, 0.48, 0.08], [760, 0.34, 0.05], [1190, 0.22, 0.032]], heel: [[1240, 0.5, 0.013], [2100, 0.35, 0.009]], ms: 3.1, grit: 110, lo: 1400, hi: 5600, scuff: 0.5 },
  dirt: { body: [[78, 1, 0.05], [133, 0.6, 0.04]], heel: [[620, 0.3, 0.012]], ms: 6, grit: 1300, lo: 700, hi: 3800, scuff: 1.1 },
  rug: { body: [[82, 1, 0.065], [128, 0.62, 0.05], [210, 0.24, 0.035]], heel: [[540, 0.2, 0.012]], ms: 8.5, grit: 0, lo: 900, hi: 2400, scuff: 0.5 },
  silt: { body: [[47, 1, 0.13], [76, 0.55, 0.11]], heel: [], ms: 15, grit: 0, lo: 400, hi: 900, scuff: 0.9 },
};
const loose = (d: Dice, rows: readonly Row[], by = 0.03): Mode[] => { const all = 1 + by * d.bi(); return rows.map(([f, a, t]) => ({ f: f * all * (1 + 0.012 * d.bi()), a: a * d.range(0.62, 1.3), d: t * d.range(0.85, 1.15) })); };
/** Heel, then the roll of the foot, then the boot letting go. Running, it is nearly one blow. */
export function foot(d: Dice, g: Ground, run: boolean): Sig {
  const F = FLOORS[g], x = sig(run ? 0.55 : 0.68), body = loose(d, F.body), hard = run ? 1.3 : 1, roll = run ? d.range(0.03, 0.05) : d.range(0.082, 0.118), off = run ? d.range(0.12, 0.16) : d.range(0.27, 0.35);
  ring(x, 10, body, rough(F.ms / hard, d.int(1e9), 0.35), 0.5 * hard); ring(x, 10, loose(d, F.heel), contact(0.45 / hard), 0.62 * d.range(0.7, 1.2) * hard); ring(x, 10, body.slice(3), contact(0.9 / hard), 0.42 * hard);
  ring(x, at(roll), body, rough(F.ms * 1.7, d.int(1e9), 0.5), 0.5 * (run ? 0.85 : 0.44) * d.range(0.8, 1.15));
  if (F.grit) { crackle(x, d, 0.0005, 0.045, u => F.grit * (1 - u), { lo: F.lo, hi: F.hi, d: 0.004, a: 0.09 * hard, tail: 2.6 }); crackle(x, d, roll * 0.5, roll + 0.05, u => F.grit * Math.sin(Math.PI * u), { lo: F.lo, hi: F.hi, d: 0.004, a: 0.075 * hard, tail: 2.6 }); }
  rush(x, d, off, run ? 0.09 : 0.14, { a: 0.018 * F.scuff * hard, f: u => lerp(F.lo, F.hi, 0.35) * (1 + 0.5 * u), q: 0.6, level: u => Math.sin(Math.PI * Math.sqrt(u)), grain: 0.8 });
  if (g === 'plank') { ring(x, 10 + at(d.range(0.012, 0.021)), body.slice(2), contact(1.1), 0.13 * d.get()); if (d.chance(0.2)) creak(x, d, 0.03, 0.09, u => 120 - 40 * u, loose(d, [[410, 0.5, 0.02], [820, 0.4, 0.014]]), { a: 0.07 }); }
  if (g === 'board' && d.chance(0.22)) creak(x, d, 0.05, 0.16, line([[0, 80], [0.5, 150], [1, 96]]), loose(d, [[520, 0.5, 0.022], [930, 0.4, 0.016], [1700, 0.25, 0.01]]), { a: 0.09, jitter: 0.08 });
  if (g === 'grate') { let t = d.range(0.012, 0.02), k = 0.22; for (let i = 0; i < 4; i++) { ring(x, at(t), body.slice(3), contact(0.3), k * d.get()); t += d.range(0.014, 0.034); k *= 0.7; } }
  if (g === 'rug') rush(x, d, 0, roll + 0.1, { a: 0.016, f: () => 1100, q: 0.5, level: u => Math.sin(Math.PI * u), grain: 0.5 });
  if (g === 'silt') rush(x, d, 0.01, 0.6, { a: 0.05, f: u => 420 - 240 * u, q: 0.5, level: u => Math.sin(Math.PI * Math.pow(u, 0.4)) });
  if (run) { rush(x, d, 0.01, 0.2, { a: 0.02, f: () => 2100, q: 0.6, level: u => Math.pow(Math.sin(Math.PI * u), 2), grain: 0.7 }); if (d.chance(0.5)) for (let i = 0; i < 3; i++) spark(x, at(0.02 + 0.09 * d.get()), d.geo(3200, 6400), 0.008 * d.get(), 0.05); }   // sleeves, and keys in a pocket
  return x;
}
/** One footfall, or as many people as are asked for, arriving and going by. */
const feet = (run: boolean): Maker => (d, o) => {
  if (o.crowd <= 1) return foot(d, o.ground, run);
  const n = Math.min(24, o.crowd), secs = run ? 2.9 : 4, x = sig(secs + 0.7), own = Array.from({ length: 10 }, () => foot(d, o.ground, run));
  for (let p = 0; p < n; p++) { const pace = (run ? 0.335 : 0.52) * d.range(0.9, 1.14), from = d.get() * secs * 0.42, much = d.range(0.45, 1) / Math.sqrt(n), leg = d.range(0.9, 1); let t = from, i = 0; while (t < from + secs * 0.56) { const u = (t - from) / (secs * 0.56); add(x, d.pick(own), at(t), much * Math.pow(Math.sin(Math.PI * clamp(0.12 + 0.86 * u, 0, 1)), 0.8) * (i++ & 1 ? leg : 1)); t += pace * (1 + 0.035 * d.bell()); } }
  return x;
};
export const step = feet(false), stepRun = feet(true);

// ---- breath and voice -------------------------------------------------------

/** Somebody's build, from the seed: how long the throat, how low the voice. */
const person = (d: Dice): { size: number; low: number } => { const small = d.chance(0.5); return { size: small ? d.range(1.05, 1.18) : d.range(0.92, 1.03), low: small ? d.range(182, 226) : d.range(104, 142) }; };
const mouth = (size: number, list: readonly (readonly [readonly [number, number], number, number])[]): Mouth[] => list.map(([[a, b], w, g]) => ({ f: u => lerp(a, b, u) * size, w: w * size, a: g }));

/** Two breaths after running: the second already easier. */
export const breath: Maker = d => {
  const x = sig(2.05), { size } = person(d); let t = 0.005;
  for (let i = 0; i < 2; i++) { const k = i ? 0.68 : 1, a = d.range(0.25, 0.31) * (1 + 0.1 * i), b = d.range(0.36, 0.44) * (1 + 0.15 * i);
    utter(x, d, t, a, { breath: line([[0, 0], [0.3, 0.55], [0.82, 1], [1, 0]]), mouth: mouth(size, [[[820, 1180], 480, 0.5], [[1750, 2150], 560, 0.5], [[3050, 3300], 900, 0.34], [[4700, 4900], 1500, 0.16]]), a: 0.4 * k }); t += a + 0.035;
    utter(x, d, t, b, { breath: line([[0, 0], [0.12, 1], [0.4, 0.62], [1, 0]]), mouth: mouth(size, [[[760, 560], 360, 0.85], [[1420, 1200], 420, 0.55], [[2600, 2450], 700, 0.3], [[3900, 3700], 1300, 0.13]]), a: 0.46 * k }); t += b + 0.06; }
  return x;
};
/** Air let go of. It means whatever was said before it. */
export const sigh: Maker = d => {
  const x = sig(2.0), { size, low } = person(d), a = d.range(0.36, 0.44), b = d.range(1.0, 1.25);
  utter(x, d, 0.005, a, { breath: line([[0, 0], [0.5, 0.6], [0.88, 0.8], [1, 0]]), mouth: mouth(size, [[[560, 760], 420, 0.45], [[1550, 1750], 520, 0.4], [[2900, 2900], 900, 0.2]]), a: 0.2 });
  utter(x, d, a + 0.06, b, { breath: line([[0, 0], [0.07, 0.9], [0.2, 1], [0.55, 0.42], [1, 0]]), voiced: line([[0, 0], [0.05, 0.1], [0.16, 0.13], [0.34, 0.03], [0.44, 0], [1, 0]]), folds: u => low * (1.12 - 0.34 * u), mouth: mouth(size, [[[640, 430], 260, 1], [[1320, 1080], 340, 0.5], [[2520, 2350], 560, 0.24], [[3600, 3400], 1100, 0.09]]), a: 0.4 }); return x;
};
/** The kind that comes down the nose first. Three or four of them, each smaller. */
export const laugh: Maker = d => {
  const x = sig(1.35), { size, low } = person(d), n = 3 + d.int(2), start = d.range(1.16, 1.3); let t = 0.005;
  for (let i = 0; i < n; i++) { const k = Math.pow(0.76, i), s = d.range(0.1, 0.13), f = low * start * Math.pow(0.945, i);
    utter(x, d, t, s, { breath: line([[0, 0], [0.2, 0.85], [0.6, 0.5], [1, 0]]), voiced: line([[0, 0], [0.2, 0.05], [0.45, 0.24], [0.8, 0.1], [1, 0]]), folds: u => f * (1.04 - 0.1 * u), mouth: mouth(size, [[[430 + 40 * i, 520], 150, 1], [[1280, 1200], 230, 0.36], [[2420, 2380], 380, 0.14], [[3500, 3500], 1000, 0.07]]), a: 0.44 * k }); t += s + d.range(0.062, 0.088); }
  utter(x, d, t, 0.34, { breath: line([[0, 0], [0.2, 0.6], [1, 0]]), mouth: mouth(size, [[[420, 380], 300, 0.6], [[1500, 1400], 700, 0.35], [[2700, 2600], 900, 0.18]]), a: 0.2 }); return x;
};
/** Into a sleeve. */
export const cough: Maker = d => {
  const x = sig(1.1), { size, low } = person(d); let t = 0.004; const n = d.chance(0.6) ? 2 : 1;
  for (let i = 0; i < n; i++) { const k = i ? 0.62 : 1, s = d.range(0.2, 0.26); utter(x, d, t, s, { breath: line([[0, 0], [0.035, 1], [0.14, 0.72], [0.55, 0.4], [1, 0]]), voiced: line([[0, 0], [0.05, 0.12], [0.3, 0.05], [0.62, 0.2], [1, 0]]), folds: u => low * (1.2 - 0.35 * u), mouth: mouth(size, [[[720, 560], 300, 1], [[1380, 1250], 420, 0.6], [[2500, 2300], 700, 0.26]]), a: 0.6 * k }); ring(x, at(t), loose(d, [[128, 0.8, 0.035], [210, 0.6, 0.03]]), rough(6, d.int(1e9), 1), 0.13 * k); t += s + d.range(0.1, 0.16); }
  return sweep(x, 'low', () => 2700, 0.6);
};

// ---- birds ------------------------------------------------------------------

const SYRINX = [0.42, 1, 0.86, 0.6, 0.44, 0.27, 0.19, 0.12, 0.08, 0.05] as const;
/** One "kyow". The bird has two voices and they are arguing. */
export function kyow(x: Sig, d: Dice, t: number, s: number, f: number, k: number): void {
  const w = turn(SYRINX, 1 + d.int(99)), curl = line([[0, 0.66], [0.1, 0.98], [0.24, 1.08], [0.55, 1], [0.85, 0.82], [1, 0.62]]), swell = line([[0, 0], [0.07, 0.8], [0.3, 1], [0.7, 0.8], [1, 0]]), r = d.range(62, 88), depth = d.range(0.2, 0.42), p = d.get() * 6;
  const y = sig(s + 0.01), go = (u: number) => curl(u / s) * (1 + 0.012 * Math.sin(u * 190 + p) + 0.006 * Math.sin(u * 71)); spin(y, w, 0, s, u => f * go(u), u => swell(u / s) * (1 - depth * (0.5 + 0.5 * Math.sin(u * r * 6.283 + p)))); spin(y, w, 0, s, u => f * 1.0066 * 0.5 * go(u), u => 0.17 * swell(u / s) * smooth(u / s * 3));
  rush(y, d, 0, s, { a: 0.5, f: u => f * 3 * curl(u), q: 1.6, level: swell, grain: 0.4 }); sweep(y, 'low', () => 5200, 0.6); add(x, y, at(t), k * 0.3);
}
/** Somebody up there has found something, or lost it. */
export const gull: Maker = d => {
  const x = sig(2.6), f = d.range(900, 1120); let t = 0.005;
  if (d.chance(0.55)) { kyow(x, d, t, d.range(0.34, 0.44), f, 1); t += d.range(0.5, 0.62); kyow(x, d, t, d.range(0.28, 0.38), f * 0.96, 0.8); if (d.chance(0.5)) { t += d.range(0.46, 0.56); kyow(x, d, t, 0.3, f * 0.92, 0.55); } }
  else { kyow(x, d, t, d.range(0.36, 0.46), f * 1.05, 0.9); t += 0.56; const n = 4 + d.int(3); for (let i = 0; i < n; i++) { kyow(x, d, t, 0.13, f * (1.06 - 0.02 * i), 0.8 * Math.pow(0.88, i)); t += 0.185 * d.range(0.94, 1.08); } }
  return x;
};
/** A real one, objecting to being looked at. */
export const heronCall: Maker = d => {
  const x = sig(1.05), n = d.chance(0.4) ? 2 : 1; let t = 0.004;
  for (let i = 0; i < n; i++) { const s = d.range(0.34, 0.46) * (i ? 0.7 : 1), f = d.range(104, 128);
    creak(x, d, t, s, line([[0, f * 0.8], [0.15, f * 1.25], [0.6, f], [1, f * 0.7]]), loose(d, [[560, 0.7, 0.016], [980, 1, 0.017], [1540, 0.8, 0.013], [2350, 0.55, 0.01], [3500, 0.28, 0.007]]), { a: 0.75, jitter: 0.24, ms: 0.35, swell: line([[0, 0], [0.09, 1], [0.5, 0.72], [1, 0]]) });
    rush(x, d, t, s, { a: 0.11, f: u => 1250 - 300 * u, q: 0.8, level: line([[0, 0], [0.1, 1], [0.6, 0.5], [1, 0]]), grain: 0.9 }); t += s + 0.09; }
  return scale(x, 0.8);
};
