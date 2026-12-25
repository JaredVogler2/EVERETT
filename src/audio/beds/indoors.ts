// Rooms with nobody talking in them, and one with everybody.
import { contact, Dice, lerp, low, ring, sig, smooth, type Mode, type Sig } from '../dsp.ts';
import { creak, rush, turn, utter, type Mouth } from '../ways.ts';
import { governed, hump, wheel, type Stretch } from './stretch.ts';

type Row = readonly [number, number, number];
const few = (d: Dice, list: readonly Row[], loose = 0.02): Mode[] => list.map(([f, a, t]) => ({ f: f * (1 + loose * d.bi()), a: a * d.range(0.65, 1.3), d: t * d.range(0.85, 1.15) }));
const BOARDS: readonly Row[] = [[163, 0.7, 0.07], [247, 0.8, 0.065], [391, 0.6, 0.055], [587, 0.5, 0.045], [905, 0.35, 0.03], [1540, 0.2, 0.018]];

/** The hall with the lamps on. Air, boards, and a river on the other side of one plank. */
export function hallRoom(s: Stretch): void {
  s.wide(900, [['low', 190], ['high', 34], ['low', 330]], t => 0.09 * (0.8 + 0.4 * s.slow(901, t, 7.3)), 0.85); s.wide(902, [['band', 620, 0.4], ['low', 1900]], t => 0.0052 * (0.8 + 0.4 * s.slow(903, t, 11)), 1);
  s.lay(s.air(904, [['band', 380, 0.5], ['low', 520]]), t => 0.016 * (0.3 + 1.2 * Math.pow(s.slow(905, t, 4.1), 2)), -0.7);
  // Old boards changing their minds.
  s.round(906, 9.7, 0.92, 1, (t, d) => { const x = s.sig(0.9); if (d.chance(0.55)) for (let i = 0, u = 0.001; i < 1 + d.int(3); i++, u += d.range(0.05, 0.28)) ring(x, Math.round(u * s.rate), few(d, BOARDS, 0.12), contact(d.range(0.5, 1.4)), 0.055 * d.range(0.2, 1)); else creak(x, d, 0, d.range(0.18, 0.6), u => 46 + 60 * u, few(d, BOARDS, 0.1), { a: 0.03, jitter: 0.2 }); s.put(x, t, d.range(0.4, 1), d.range(-1, 1)); });
  // A moth and a lampshade.
  s.round(907, 23, 0.9, 2.6, (t, d) => { const x = s.sig(2.5); let u = 0.01; while (u < 2) { ring(x, Math.round(u * s.rate), few(d, [[1180, 0.5, 0.02], [2560, 0.6, 0.014], [4300, 0.4, 0.008]], 0.05), contact(0.35), 0.013 * d.get()); u += d.chance(0.7) ? d.range(0.024, 0.06) : d.range(0.2, 0.6); } s.put(x, t, 0.8, 0.5); });
}

/** One blade was bent in 1998 with a broom handle. */
export function kitchenFan(s: Stretch): void {
  const rev = governed(3.42, 3.3, 0.014), blades = wheel(s, turn([0.1, 0.12, 0.1, 0.16, 1, 0.14, 0.1, 0.08, 0.05, 0.3], 21), rev);
  for (const [k, pan, f] of [[910, -0.5, 340], [911, 0.5, 410]] as const) { const x = s.air(k, [['band', f, 0.55], ['low', 1500]]); for (let i = 0; i < x.length; i++) x[i] *= 0.62 + 0.42 * blades[i]; s.lay(x, 0.075, pan); }
  s.wide(912, [['band', 1900, 0.5]], 0.0065, 0.9); s.lay(wheel(s, turn([0.15, 1, 0.1, 0.34, 0.05, 0.14, 0.02, 0.07], 8), governed(60, 0, 0.0001)), t => 0.0105 * (0.9 + 0.2 * s.slow(913, t, 6)), 0);
  // Once a turn it touches the guard, except when it does not.
  const f = 3.42, tail = 0.12; let n = Math.floor(rev(s.t0 - tail)); for (const end = rev(s.t1); n <= end; n++) { let t = n / f; for (let i = 0; i < 4; i++) t += (n - rev(t)) / f; const d = new Dice(s.seed(914) ^ Math.imul(n, 7919)), mood = s.slow(915, t, 5.9); if (mood < 0.26 && d.chance(0.75)) continue; const x = s.sig(tail), k = (0.35 + 0.9 * mood) * d.range(0.6, 1.15), bend = 1 + 0.012 * d.bi();
    ring(x, 0, [[1130, 0.6, 0.035], [1870, 0.7, 0.03], [3080, 0.5, 0.02], [4620, 0.3, 0.012], [420, 0.5, 0.02]].map(([g, a, q]) => ({ f: g * bend, a: a * d.range(0.7, 1.2), d: q })), contact(d.range(0.28, 0.55)), 0.105 * k); if (d.chance(0.3)) ring(x, Math.round(0.013 * s.rate), [{ f: 1870 * bend, a: 0.5, d: 0.02 }], contact(0.3), 0.04 * k); s.put(x, t + 0.0022 * d.bell(), 1, 0.14); }
  s.round(916, 14.3, 0.8, 1.2, (t, d) => { const x = s.sig(1.1); for (let i = 0; i < 3; i++) creak(x, d, i / f, 0.09, u => 540 + 160 * u, few(d, [[1090, 0.6, 0.02], [2180, 0.4, 0.014]]), { a: 0.03, jitter: 0.03, ms: 0.3 }); s.put(x, t, d.range(0.3, 0.9), -0.2); });
}

/** Two old tubes on one desk, a tenth of a cycle apart, more or less, so that every ten seconds, more or less, the hum seems to answer itself. */
export function monitors(s: Stretch): void {
  const buzz = [0.12, 1, 0.05, 0.42, 0.04, 0.3, 0.02, 0.17, 0.02, 0.12, 0.01, 0.1, 0.01, 0.06, 0.01, 0.05], wall = (t: number): number => 60 * t + 0.4 * s.slow(927, t, 29);
  s.lay(wheel(s, turn(buzz, 41), wall), 0.03, -0.42); s.lay(wheel(s, turn(buzz.map((a, i) => a * (i > 6 ? 0.5 : 0.95)), 42), t => wall(t) + 0.1 * t + 1.1 * s.slow(926, t, 37)), 0.027, 0.42);
  s.wide(920, [['band', 900, 0.5], ['low', 2600]], t => 0.0062 * (0.94 + 0.12 * s.slow(921, t, 3)), 0.7); s.lay(s.air(922, [['band', 2450, 5]]), t => 0.0035 * (0.4 + 0.9 * s.slow(923, t, 0.19)), 0.35);
  // Glass and plastic getting used to being warm. Once in a while a picture pulls itself together.
  s.round(924, 13, 0.9, 0.5, (t, d) => { const x = s.sig(0.4); ring(x, 0, few(d, [[620, 0.5, 0.03], [1480, 0.6, 0.02], [2700, 0.4, 0.012]], 0.08), contact(0.4), 0.05 * d.range(0.3, 1)); s.put(x, t, 0.7, d.pick([-0.45, 0.45])); });
  s.round(925, 47, 0.8, 1.2, (t, d) => { const x = s.sig(1.1), w = turn([0.1, 1, 0.2, 0.6, 0.1, 0.3], 7); let p = 0; for (let i = 0; i < x.length; i++) { const u = i / x.length; p += 60 / s.rate; const q = (p % 1) * 2048, j = q | 0; x[i] = (w[j] + (w[j + 1] - w[j]) * (q - j)) * 0.075 * smooth(u * 24) * Math.pow(1 - u, 3); } ring(x, 0, few(d, [[210, 0.8, 0.05], [560, 0.5, 0.03]]), contact(1.5), 0.08); s.put(x, t, 0.6, -0.42); });
}

// ---- people ----------------------------------------------------------------------

/** Vowels as the ear remembers them through a wall: three resonances and no words. */
const VOWELS: readonly (readonly [number, number, number])[] = [[310, 2120, 2850], [440, 1880, 2520], [600, 1720, 2430], [730, 1180, 2480], [570, 900, 2420], [360, 860, 2260], [500, 1420, 2400], [640, 1220, 2420]];
const CLOSED: readonly (readonly [number, number, number])[] = [[260, 1100, 2300], [280, 1700, 2500], [240, 900, 2200]];
/** Somebody saying something, and getting to the end of it. Nobody could tell you what. */
function phrase(d: Dice, size: number, pitch: number, lively: number): Sig {
  const syl = 4 + d.int(9), pace = d.range(0.15, 0.21), secs = syl * pace + 0.25, x = sig(secs + 0.1), at: number[] = [], stress: number[] = [], way: (readonly [number, number, number])[] = [], shut: (readonly [number, number, number])[] = []; let t = 0.03;
  for (let i = 0; i < syl; i++) { at.push(t); stress.push(d.chance(0.38) ? 1 : d.range(0.45, 0.72)); way.push(d.pick(VOWELS)); shut.push(d.pick(CLOSED)); t += pace * d.range(0.7, 1.35) * (i === syl - 1 ? 1.4 : 1); }
  at.push(Math.min(t, secs)); const where = (v: number): [number, number] => { let k = 0; while (k < syl - 1 && v >= at[k + 1]) k++; return [k, Math.min(1, Math.max(0, (v - at[k]) / (at[k + 1] - at[k])))]; };
  const open = (u: number): number => Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.03)), 0.6), ask = d.chance(0.25) ? 1 : -1;
  const m: Mouth[] = [0, 1, 2].map(j => ({ f: (u: number) => { const [k, v] = where(u * secs), o = open(v); return size * lerp(shut[k][j], way[k][j], o); }, w: [95, 130, 210][j] * size, a: [1, 0.5, 0.26][j] }));
  utter(x, d, 0, secs, { breath: u => { const [k, v] = where(u * secs); return (0.05 + 0.16 * Math.pow(1 - open(v), 2)) * stress[k] * smooth(u * 12) * smooth((1 - u) * 6); }, voiced: u => { const [k, v] = where(u * secs); return 0.5 * stress[k] * Math.pow(open(v), 1.3) * smooth(u * 14) * smooth((1 - u) * 5); }, folds: u => { const [k, v] = where(u * secs); return pitch * (1.13 - 0.2 * u + ask * 0.13 * Math.pow(u, 5)) * (1 + lively * 0.16 * (stress[k] - 0.6) * Math.sin(Math.PI * v)); }, mouth: m, a: 0.5 }); return x;
}
/** Thirty people who are waiting for something and do not mind. */
export function crowd(s: Stretch): void {
  for (let i = 0; i < 9; i++) {
    const own = new Dice(s.seed(940 + i)), small = own.chance(0.5), size = small ? own.range(1.08, 1.2) : own.range(0.93, 1.02), pitch = small ? own.range(176, 232) : own.range(96, 138), pan = -0.95 + 1.9 * (i + own.get() * 0.6) / 9, far = Math.pow(own.get(), 0.7), period = own.range(3.1, 5.2), lively = own.range(0.6, 1.5);
    // People talk in turns, and a conversation is a pair of people not talking at the same time.
    s.round(950 + i, period, 0.55, 3.2, (t, d) => { const talk = s.slow(960 + (i >> 1), t, 13), mine = i & 1 ? talk : 1 - talk; if (d.get() > 0.28 + 1.1 * mine) return; const x = phrase(d, size, pitch * d.range(0.94, 1.08), lively); low(x, lerp(3600, 1100, far)); low(x, lerp(5200, 1900, far)); s.put(x, t, lerp(0.55, 0.2, far) * d.range(0.6, 1), pan); });
  }
  s.wide(970, [['band', 430, 0.7], ['low', 1300]], t => 0.036 * (0.6 + 0.6 * s.slow(971, t, 2.3)) * (0.75 + 0.5 * s.slow(972, t, 0.27)), 1);
  s.round(973, 6.4, 0.9, 0.6, (t, d) => { const x = s.sig(0.5), f = d.geo(1700, 3300); for (let i = 0, u = 0.001; i < 1 + d.int(2); i++, u += d.range(0.05, 0.14)) ring(x, Math.round(u * s.rate), [{ f, a: 0.6, d: 0.16 }, { f: f * 1.62, a: 0.5, d: 0.1 }, { f: f * 2.47, a: 0.35, d: 0.06 }, { f: 240, a: 0.4, d: 0.03 }], contact(0.3), 0.045 * d.range(0.3, 1)); s.put(low(x, 4200), t, 0.7, d.range(-1, 1)); });
  s.round(974, 4.7, 0.9, 0.7, (t, d) => { const x = s.sig(0.6); if (d.chance(0.5)) ring(x, 0, few(d, BOARDS, 0.08), contact(d.range(2, 4)), 0.16 * d.get()); else rush(x, d, 0, 0.45, { a: 0.02, f: () => 1500, q: 0.5, level: u => hump(u), grain: 0.8 }); s.put(low(x, 2400), t, 0.8, d.range(-1, 1)); });
}

/** It runs, it thinks, it shudders and stops, and then you hear how loud it was. An old compressor working too hard: a semitone under the ferry. */
export function fridge(s: Stretch): void {
  const P = 71, RUN = 43, clock = (t: number): number => ((t + 31) % P + P) % P, on = (t: number): number => { const u = clock(t); return smooth(u / 0.5) * smooth((RUN - u) / 0.28); }, f = governed(60 / Math.pow(2, 1 / 12), 2, 0.0006);
  s.lay(wheel(s, turn([0.32, 1, 0.42, 0.34, 0.1, 0.2, 0.06, 0.12, 0.05, 0.07, 0.04, 0.05], 51), f), t => 0.05 * on(t) * (0.92 + 0.16 * s.slow(981, t, 3.7)), -0.15); s.lay(wheel(s, turn([1, 0.5, 0.2], 52), t => f(t) * 0.4917), t => 0.02 * on(t), 0.2);
  s.wide(982, [['band', 300, 0.6]], t => 0.022 * on(t), 0.8); s.lay(s.air(983, [['band', 1650, 2.2]]), t => 0.006 * on(t) * (0.5 + s.slow(984, t, 1.3)), 0.3); s.wide(985, [['low', 260], ['high', 50]], 0.006, 0.9);
  // A bottle against another bottle, for as long as the motor runs.
  s.now(986, 9, 0.12, (t, d, fuss) => { if (fuss > on(t) * smooth((s.slow(987, t, 6.3) - 0.45) * 3)) return; const x = s.sig(0.1); ring(x, 0, [{ f: 2140, a: 0.6, d: 0.05 }, { f: 3390, a: 0.5, d: 0.035 }, { f: 5150, a: 0.3, d: 0.02 }], contact(0.24), 0.0085 * d.range(0.2, 1)); s.put(x, t, 1, 0.4); });
  const c0 = Math.floor((s.t0 + 31 - 6) / P) - 1, c1 = Math.floor((s.t1 + 31) / P) + 1; for (let c = c0; c <= c1; c++) { const start = c * P - 31, off = start + RUN; if (start > s.t1 || off + 5 < s.t0) continue; const d = new Dice(s.seed(988) ^ Math.imul(c, 7919));
    // Stopping is the loudest thing it does.
    const x = s.sig(1.6); let u = 0.002, k = 1; for (let i = 0; i < 7; i++) { ring(x, Math.round(u * s.rate), few(d, [[41, 1, 0.12], [77, 0.9, 0.11], [133, 0.7, 0.09], [260, 0.4, 0.06], [610, 0.2, 0.03]]), contact(5), 0.3 * k); u += 0.062 * (1 + 0.24 * i); k *= 0.66; } s.put(x, off - 0.14, 0.62, -0.1); const y = s.sig(0.5); ring(y, 0, few(d, [[92, 0.9, 0.08], [188, 0.7, 0.06], [905, 0.3, 0.02]]), contact(3), 0.2); s.put(y, start, 0.5, -0.1);
    const z = s.sig(5); for (let i = 0; i < 5; i++) { const v = Math.round(d.range(0.8, 4.6) * s.rate); ring(z, v, few(d, [[720, 0.5, 0.04], [1500, 0.5, 0.03], [2600, 0.3, 0.018]], 0.1), contact(0.5), 0.022 * d.get()); } s.put(z, off, 0.7, 0.2); }
}
