// Boats, doors, brakes and machines. Large things that do not hurry.
import { at, clamp, contact, high, low, press as squash, ring, rough, sig, smooth, TAU, type Dice, type Mode, type Sig } from '../dsp.ts';
import { hz, KIN, panel } from '../kin.ts';
import { bubble, crackle, creak, line, rush, spark, spin, turn } from '../ways.ts';
import type { Maker } from './maker.ts';

type Row = readonly [number, number, number];
const some = (d: Dice, rows: readonly Row[], loose = 0.02): Mode[] => rows.map(([f, a, t]) => ({ f: f * (1 + loose * d.bi()), a: a * d.range(0.7, 1.25), d: t * d.range(0.88, 1.12) }));
const PLATE: readonly Row[] = [[52, 0.6, 0.3], [81, 0.8, 0.34], [118, 0.8, 0.36], [173, 0.7, 0.4], [251, 0.65, 0.42], [299, 0.5, 0.45], [418, 0.55, 0.42], [587, 0.5, 0.4], [815, 0.42, 0.33], [1171, 0.34, 0.26], [1690, 0.24, 0.18], [2600, 0.14, 0.1]];
const SHEET: readonly Row[] = [[61, 0.5, 0.5], [97, 0.7, 0.7], [148, 0.8, 0.85], [205, 0.8, 0.95], [287, 0.8, 1.05], [371, 0.75, 1.05], [468, 0.7, 1], [587, 0.65, 0.95], [742, 0.55, 0.8], [905, 0.5, 0.7], [1171, 0.4, 0.55], [1480, 0.34, 0.42], [1960, 0.24, 0.3], [2700, 0.15, 0.2]];
const clack = (x: Sig, d: Dice, t: number, f: number, k: number): void => { ring(x, at(t), some(d, [[f, 0.7, 0.035], [f * 1.7, 0.55, 0.026], [f * 2.9, 0.4, 0.016], [f * 4.4, 0.2, 0.01]], 0.04), contact(0.22), k); };

/** Two trumpets on one pipe. When the air goes, the upper one gives out first, so every blast ends by falling a third. */
export const horn: Maker = d => {
  const x = sig(3.3), blow = (f: number, from: number, s: number, k: number, seed: number) => {
    const w = turn(Array.from({ length: 30 }, (_, i) => { const n = i + 1, g = n * f; return Math.pow(n, -0.3) * (0.3 + 1.1 / (1 + Math.pow((g - 560) / 380, 2))) / (1 + Math.pow(g / 2300, 2.4)); }), seed), p = d.get() * 6;
    spin(x, w, from, s, t => f * (1 - 0.075 * Math.exp(-t / 0.05) + 0.0016 * Math.sin(t * 33 + p) + 0.0009 * Math.sin(t * 83) - 0.02 * smooth((t - s + 0.16) / 0.16)), t => k * smooth(t * 17) * (1 + 0.3 * Math.exp(-t / 0.12) - 0.4 * Math.exp(-t / 0.07) * Math.cos(t * TAU * 27)) * (1 + 0.04 * Math.sin(t * 11 + p)) * smooth((s - t) * 7));
  };
  blow(hz(50), 0.004, d.range(2.3, 2.45), 0.12, 5); blow(hz(53), 0.03, d.range(1.85, 1.98), 0.1, 6); squash(x, 1.25);
  rush(x, d, 0, 2.45, { a: 0.03, f: () => 2300, q: 0.4, level: u => smooth(u * 30) * smooth((1 - u) * 8), grain: 0.35 }); rush(x, d, 2.3, 0.8, { a: 0.045, f: u => 2600 - 1700 * u, q: 0.5, level: u => Math.pow(1 - u, 2) * smooth(u * 9) }); return x;
};
/** The works whistle. Steam once, compressed air now, three pipes: the fork's A, the bell's D and the bell's own idea of an F. */
export const whistle: Maker = d => {
  const x = sig(3.1), s = d.range(2.25, 2.5); for (const [f, k, lag] of [[KIN[3] / 2, 0.75, 0], [KIN[1], 1, 0.02], [KIN[2], 0.8, 0.045]] as const) { const p = d.get() * 6, w = turn([1, 0.1, 0.26, 0.05, 0.1, 0.02, 0.04], 3 + d.int(50));
    spin(x, w, lag, s - lag, t => f * (0.86 + 0.14 * smooth(t / 0.3) + 0.003 * Math.sin(t * 27 + p) + 0.002 * Math.sin(t * 61 + p * 2) - 0.2 * Math.pow(smooth((t - s + 0.42) / 0.42), 2)), t => 0.14 * k * smooth(t * 8) * (0.86 + 0.1 * Math.sin(t * 19 + p) + 0.07 * Math.sin(t * 43 + p)) * smooth((s - lag - t) * 3.4)); rush(x, d, lag, s, { a: 0.1 * k, f: u => f * 2 * (0.86 + 0.14 * smooth(u * 8)), q: 3, level: u => smooth(u * 14) * smooth((1 - u) * 5), grain: 0.5 }); }
  rush(x, d, 0, s + 0.4, { a: 0.05, f: u => 3300 - 900 * u, q: 0.45, level: u => smooth(u * 20) * smooth((1 - u) * 5), grain: 0.4 }); return x;
};

/** A house door. Latch, hinge, and the frame taking the weight. */
export const doorWood: Maker = d => {
  const x = sig(1.5), t = d.range(0.56, 0.66); clack(x, d, 0.002, 1171, 0.12); ring(x, at(0.004), panel(d), contact(1.6), 0.08);
  creak(x, d, 0.07, t - 0.12, line([[0, 42], [0.4, 128], [0.8, 92], [1, 60]]), some(d, [[540, 0.6, 0.028], [905, 0.6, 0.024], [1580, 0.4, 0.016], [2700, 0.2, 0.01]]), { a: 0.09, jitter: 0.07 }); rush(x, d, 0.1, t - 0.1, { a: 0.016, f: () => 500, q: 0.4, level: u => u * u });
  const shut = panel(d, { size: 1.55, hard: 0.7 }); ring(x, at(t), shut, contact(1.9), 0.72); ring(x, at(t), some(d, [[58, 1, 0.17], [91, 0.8, 0.14]]), contact(6), 0.26); ring(x, at(t + d.range(0.012, 0.02)), shut, contact(2), 0.16); clack(x, d, t + 0.006, 1420, 0.22); clack(x, d, t + 0.034, 880, 0.08); return x;
};
/** The big doors: four wheels, forty feet of corrugated sheet, and the stop at the end. */
export const doorIron: Maker = d => {
  const x = sig(4), s = d.range(1.55, 1.75), sheet = some(d, SHEET), go = (u: number) => smooth(u * 4) * (0.7 + 0.3 * Math.sin(u * 9)) * (0.6 + 0.4 * u);
  creak(x, d, 0, s, line([[0, 9], [0.25, 21], [0.8, 29], [1, 24]]), sheet, { a: 0.2, jitter: 0.3, ms: 2.4, swell: go }); creak(x, d, 0, s, () => 63, some(d, [[74, 0.9, 0.05], [121, 0.8, 0.05], [203, 0.6, 0.04]]), { a: 0.34, jitter: 0.5, ms: 5, swell: go });
  rush(x, d, 0, s, { a: 0.05, f: u => 240 + 160 * u, q: 0.5, level: go, grain: 0.8 }); creak(x, d, s * 0.35, s * 0.4, line([[0, 230], [0.5, 310], [1, 262]]), some(d, [[1710, 0.5, 0.05], [2590, 0.3, 0.04]]), { a: 0.02, jitter: 0.03 });
  ring(x, at(s), sheet, rough(2.6, d.int(1e9), 0.6), 0.55); ring(x, at(s), some(d, PLATE), contact(3.4), 0.42); ring(x, at(s + d.range(0.1, 0.14)), sheet, contact(3), 0.18); ring(x, at(s + 0.29), sheet, contact(4), 0.06); return x;
};
/** Folding doors on air. */
export const doorBus: Maker = d => {
  const x = sig(1.7); clack(x, d, 0.001, 1500, 0.1); rush(x, d, 0.004, 0.5, { a: 0.16, f: u => 4200 - 1500 * u, q: 0.6, level: u => smooth(u * 22) * Math.pow(1 - u, 1.4), grain: 0.35 });
  let t = 0.12; for (let i = 0; i < 6; i++) { clack(x, d, t, d.range(700, 1500), 0.05 * d.range(0.5, 1.2)); ring(x, at(t), some(d, [[190, 0.6, 0.05], [330, 0.5, 0.04]]), contact(2), 0.08); t += d.range(0.05, 0.1); } rush(x, d, 0.1, 0.56, { a: 0.03, f: () => 380, q: 0.5, level: u => Math.sin(Math.PI * u), grain: 0.7 });
  for (const [at_, k] of [[0.7, 1], [0.7 + d.range(0.03, 0.055), 0.7]] as const) { ring(x, at(at_), some(d, [[66, 1, 0.09], [104, 0.8, 0.08], [171, 0.5, 0.06], [290, 0.3, 0.05]]), contact(8), 0.6 * k); ring(x, at(at_), some(d, [[870, 0.4, 0.05], [1460, 0.4, 0.045], [2380, 0.3, 0.03], [3900, 0.2, 0.02]]), contact(0.8), 0.1 * k); }
  rush(x, d, 0.74, 0.6, { a: 0.075, f: u => 3400 - 1400 * u, q: 0.6, level: u => smooth(u * 12) * Math.pow(1 - u, 2.6), grain: 0.4 }); return x;
};
/** Eleven tons sitting down. */
export const airbrake: Maker = d => {
  const x = sig(2.1); clack(x, d, 0.001, 620, 0.12); ring(x, at(0.002), some(d, [[72, 0.8, 0.06], [140, 0.6, 0.05]]), contact(4), 0.2);
  rush(x, d, 0.003, 1.25, { a: 0.42, f: line([[0, 5200], [0.2, 3600], [1, 1700]]), q: 0.55, level: u => smooth(u * 60) * (Math.pow(1 - u, 2.2) * 0.8 + 0.2 * smooth((0.24 - u) * 9)), grain: 0.25 }); rush(x, d, 0.003, 0.9, { a: 0.12, f: u => 1150 - 500 * u, q: 1.6, level: u => smooth(u * 40) * Math.pow(1 - u, 3), grain: 0.5 });
  clack(x, d, 1.3, 900, 0.05); rush(x, d, 1.31, 0.45, { a: 0.1, f: u => 3900 - 1800 * u, q: 0.7, level: u => smooth(u * 30) * Math.pow(1 - u, 3), grain: 0.3 }); return x;
};
/** Chain, hinge, and a ramp meeting a boat that is not standing still. */
export const gangway: Maker = d => {
  const x = sig(2.2); let t = 0.004; while (t < 0.66) { clack(x, d, t, d.geo(1250, 3100), 0.13 * d.range(0.3, 1.1)); t += d.range(0.022, 0.07); }
  creak(x, d, 0.05, 0.6, line([[0, 60], [0.6, 150], [1, 85]]), some(d, [[620, 0.6, 0.04], [1080, 0.5, 0.034], [1930, 0.35, 0.022]]), { a: 0.09, jitter: 0.06 }); const boards = some(d, [[47, 0.7, 0.2], [72, 1, 0.24], [108, 0.95, 0.24], [164, 0.85, 0.2], [236, 0.6, 0.16], [352, 0.45, 0.12], [520, 0.3, 0.09], [790, 0.2, 0.06]]);
  const down = 0.72; for (const [w, k, ms] of [[0, 1, 3.4], [d.range(0.12, 0.16), 0.42, 4], [d.range(0.25, 0.3), 0.16, 5]] as const) { ring(x, at(down + w), boards, rough(ms, d.int(1e9), 0.5), 0.6 * k); ring(x, at(down + w), some(d, PLATE), contact(1), 0.13 * k); } crackle(x, d, down, 0.25, u => 500 * (1 - u), { lo: 1200, hi: 5000, d: 0.006, a: 0.08 });
  for (let i = 0; i < 5; i++) clack(x, d, down + 0.05 + 0.4 * d.get(), d.geo(1300, 2900), 0.05 * d.get()); return x;
};
/** Something goes in, the hole closes over it, and the drops come down after. */
export const splash: Maker = d => {
  const x = sig(2.1); ring(x, at(0.002), some(d, [[84, 0.9, 0.05], [150, 0.8, 0.04], [260, 0.5, 0.03]]), rough(5, d.int(1e9), 1), 0.3); rush(x, d, 0.001, 0.42, { a: 0.3, f: u => 3200 * Math.pow(1 - u, 1.4) + 500, q: 0.45, level: u => smooth(u * 40) * Math.pow(1 - u, 2.8), grain: 0.5 });
  bubble(x, at(d.range(0.07, 0.1)), d.range(170, 230), 0.4, 0.16, 0.7); bubble(x, at(d.range(0.13, 0.19)), d.range(290, 420), 0.24, 0.1, 0.55); rush(x, d, 0.1, 0.75, { a: 0.09, f: u => 1700 - 900 * u, q: 0.5, level: u => smooth(u * 9) * Math.pow(1 - u, 2.4), grain: 0.8 });
  let t = 0.14; while (t < 1.75) { const k = Math.pow(1 - t / 1.85, 1.7) * Math.pow(d.get(), 1.7); bubble(x, at(t), d.geo(650, 4200), 0.16 * k, d.range(0.012, 0.045), 0.25); t += d.wait(46 * (1 - t / 2.1) + 4); } return x;
};

/** A thumb on a switch and the air opening up behind it. */
export const radioIn: Maker = d => { const x = sig(0.7); clack(x, d, 0.001, 1900, 0.2); rush(x, d, 0.008, 0.5, { a: 0.5, f: line([[0, 1900], [0.2, 1350], [1, 1200]]), q: 0.7, level: u => smooth(u * 50) * (0.35 * (1 - u) + 0.65 * Math.exp(-u * 9)), grain: 0.5 }); spark(x, at(0.012), 1171, 0.05, 0.05); high(x, 420); high(x, 380); return low(low(x, 3000), 3300); };
/** And closing. */
export const radioOut: Maker = d => { const x = sig(0.55); clack(x, d, 0.001, 1500, 0.14); rush(x, d, 0.004, 0.19, { a: 0.55, f: () => 1500, q: 0.6, level: u => smooth(u * 14) * (u < 0.86 ? 1 : smooth((1 - u) * 7)), grain: 0.35 }); clack(x, d, 0.192, 2100, 0.17); high(x, 420); high(x, 380); return low(low(x, 3000), 3300); };
/** The office copier, asked to do one page. */
export const copier: Maker = d => {
  const x = sig(4), w = turn([1, 0.6, 0.45, 0.32, 0.18, 0.2, 0.1, 0.08], 4), hum = turn([0.4, 1, 0.3, 0.5, 0.15, 0.2], 7), out = d.range(1.25, 1.4); clack(x, d, 0.001, 1300, 0.12);
  spin(x, hum, 0.05, 3.6, () => 60, t => 0.05 * smooth(t * 6) * smooth((3.6 - t) * 3)); spin(x, w, 0.2, out, t => 176 * smooth(t * 7) * (1 + 0.004 * Math.sin(t * 60)) + 18, t => 0.075 * smooth(t * 12) * smooth((out - t) * 16)); rush(x, d, 0.2, out, { a: 0.04, f: () => 2300, q: 0.8, level: u => smooth(u * 9) * smooth((1 - u) * 14), grain: 0.5 });
  ring(x, at(0.2 + out), some(d, [[96, 0.9, 0.08], [184, 0.8, 0.07], [430, 0.5, 0.04]]), contact(3.4), 0.4); clack(x, d, 0.2 + out, 780, 0.13); const back = 0.28 + out; spin(x, w, back, 0.62, t => 292 * smooth(t * 14) + 20, t => 0.06 * smooth(t * 16) * smooth((0.62 - t) * 14)); ring(x, at(back + 0.63), some(d, [[110, 0.9, 0.07], [210, 0.7, 0.06]]), contact(3.6), 0.3);
  const feed = back + 0.3; creak(x, d, feed, 0.52, () => 58, some(d, [[380, 0.6, 0.02], [910, 0.5, 0.014], [2100, 0.3, 0.008]]), { a: 0.16, jitter: 0.05 }); rush(x, d, feed + 0.1, 0.72, { a: 0.09, f: line([[0, 1800], [0.8, 3600], [1, 1200]]), q: 0.8, level: line([[0, 0], [0.3, 0.6], [0.85, 1], [1, 0]]), grain: 0.5 }); ring(x, at(feed + 0.83), some(d, [[210, 0.6, 0.04], [360, 0.5, 0.03]]), rough(9, d.int(1e9), 1), 0.2); return x;
};
/** Compressed air, a bit, and a sheet of aluminium that lets go suddenly. */
export const drill: Maker = d => {
  const x = sig(2), w = turn([1, 0.5, 0.62, 0.35, 0.4, 0.2, 0.26, 0.12, 0.15, 0.08, 0.1], 8), bite = 0.42, through = d.range(1.12, 1.24), end = 1.5, speed = line([[0, 0.12], [0.14, 0.94], [bite / 1.9, 1], [(bite + 0.05) / 1.9, 0.8], [(through - 0.03) / 1.9, 0.74], [through / 1.9, 1.06], [end / 1.9, 1], [1, 0.1]]), f = d.range(480, 540), load = (t: number) => t > bite && t < through ? 1 : 0;
  spin(x, w, 0, 1.9, t => f * speed(t / 1.9) * (1 + 0.012 * load(t) * Math.sin(t * 290)), t => 0.075 * smooth(t * 9) * (1 + 0.5 * load(t)) * smooth((1.9 - t) * 3.6)); spin(x, turn([1, 0.7, 0.5, 0.4, 0.3, 0.2], 9), 0, 1.9, t => f / 5.03 * speed(t / 1.9), t => 0.045 * smooth(t * 9) * smooth((1.9 - t) * 3.6));
  rush(x, d, 0, 1.6, { a: 0.16, f: u => 3300 + 700 * Math.sin(u * 5), q: 0.5, level: u => smooth(u * 14) * smooth((1 - u) * 9), grain: 0.35 }); creak(x, d, bite, through - bite, () => 86, some(d, [[587, 0.6, 0.05], [1171, 0.6, 0.05], [2396, 0.5, 0.035], [3340, 0.4, 0.025], [5100, 0.25, 0.015]]), { a: 0.26, jitter: 0.35, swell: () => 1 });
  ring(x, at(through), some(d, [[212, 0.8, 0.12], [299, 0.6, 0.14], [811, 0.5, 0.12]]), contact(1.4), 0.2); clack(x, d, 0.001, 1100, 0.1); return x;
};
/** The hydraulic press in the corner. You hear it in your feet. */
export const pressCue: Maker = d => {
  const x = sig(2.9), hum = turn([1, 0.7, 0.34, 0.4, 0.2, 0.12, 0.16], 2), t = d.range(0.98, 1.1); clack(x, d, 0.002, 760, 0.16); spin(x, hum, 0, 1.9, u => 96 + 14 * smooth(u / t) - 22 * smooth((u - t) * 5), u => 0.085 * smooth(u * 7) * (0.7 + 0.5 * smooth(u / t)) * smooth((1.9 - u) * 2.4)); rush(x, d, 0.1, t - 0.1, { a: 0.05, f: u => 900 - 500 * u, q: 0.6, level: u => u, grain: 0.4 });
  ring(x, at(t), some(d, [[37, 1, 0.3], [58, 1, 0.32], [89, 0.85, 0.28], [137, 0.6, 0.24], [212, 0.45, 0.2], [299, 0.3, 0.22], [587, 0.16, 0.2]]), contact(11, undefined, 1), 1); ring(x, at(t + 0.004), some(d, PLATE), rough(1.6, d.int(1e9), 1), 0.15); ring(x, at(t + 0.07), some(d, PLATE), contact(2), 0.07);
  rush(x, d, t + 0.34, 0.95, { a: 0.15, f: u => 3600 - 2200 * u, q: 0.5, level: u => smooth(u * 24) * Math.pow(1 - u, 2.4), grain: 0.3 }); clack(x, d, t + 0.33, 980, 0.12); return x;
};
/** A hacksaw and a length of tube. The tube has an opinion. */
export const saw: Maker = d => {
  const x = sig(2.5); let t = 0.01; for (let i = 0; i < 4; i++) { const go = d.range(0.27, 0.33), k = 0.85 + 0.15 * Math.sin(i * 2), v = line([[0, 0.4], [0.35, 1], [0.8, 0.85], [1, 0.3]]), tube = some(d, [[587, 0.4, 0.05], [1310, 0.6, 0.045], [2240, 0.6, 0.035], [3710, 0.45, 0.022], [5600, 0.25, 0.013]]);
    creak(x, d, t, go, u => 430 * v(u), tube, { a: 0.42 * k, jitter: 0.3, ms: 0.16, swell: u => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.6) }); rush(x, d, t, go, { a: 0.1 * k, f: u => 2600 + 1500 * v(u), q: 0.6, level: u => Math.sin(Math.PI * u), grain: 0.75 }); t += go + 0.03; const back = d.range(0.19, 0.23);
    creak(x, d, t, back, u => 520 * v(u), tube, { a: 0.09 * k, jitter: 0.4, ms: 0.16 }); rush(x, d, t, back, { a: 0.035 * k, f: () => 3100, q: 0.7, level: u => Math.sin(Math.PI * u), grain: 0.8 }); t += back + 0.03; }
  return x;
};
/** Going under. The top of every sound closes, and what is left is the town's own chord a long way down, much slower than it used to be. */
export const undertow: Maker = d => {
  const x = sig(6.4); rush(x, d, 0, 2.6, { a: 0.5, f: u => 5200 * Math.pow(0.028, Math.min(1, u * 1.15)) + 60, q: 0.6, shape: 'low', level: line([[0, 0], [0.09, 0.7], [0.24, 1], [0.6, 0.6], [1, 0]]), grain: 0.4 }); ring(x, at(0.16), some(d, [[36, 1, 0.5], [55, 0.8, 0.45], [83, 0.5, 0.35]]), contact(26, undefined, 1), 0.7);
  let t = 0.2; while (t < 3.6) { const k = Math.pow(1 - t / 3.8, 1.4) * Math.pow(d.get(), 1.4); bubble(x, at(t), d.geo(190, 1250), 0.15 * k, d.range(0.03, 0.11), 0.4); t += d.wait(26 * Math.pow(1 - t / 4, 2) + 2); }
  // The bell again, at half its speed, heard as swells with no blow in them.
  [KIN[0], KIN[1], KIN[2], KIN[3], KIN[4]].forEach((f, i) => { for (const side of [-1, 1]) { const from = 0.5 + 0.34 * i, s = 5.6 - 0.34 * i, w = turn([1, 0.06, 0.03], i + 9), p = d.get(); spin(x, w, from, s, () => f / 2 + side * (0.16 + 0.07 * i), u => 0.052 / (1 + 0.42 * i) * smooth(u / 1.7) * Math.pow(clamp(1 - u / s, 0, 1), 1.6), undefined, p); } });
  return x;
};
