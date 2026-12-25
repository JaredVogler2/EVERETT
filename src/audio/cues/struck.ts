// Things that are hit. The first few are family; see kin.ts.
import { add, at, contact, fall, high, hiss, low, ring, rough, sig, type Dice, type Mode } from '../dsp.ts';
import { bronze, fork, panel, rail, TOWN, tabletop } from '../kin.ts';
import { deadKey, drum, key, rim } from '../players.ts';
import { crackle, creak, rush, spark } from '../ways.ts';
import type { Maker } from './maker.ts';

/** Old bronze on a wheelhouse roof. */
export const bell: Maker = d => {
  const x = sig(7.4), set = bronze(TOWN, d);
  ring(x, 24, set, contact(d.range(0.3, 0.38)), 0.5);
  // The clapper rests against the lip for an instant and chatters.
  ring(x, 24 + at(d.range(0.009, 0.014)), set.filter(m => m.f > 1000), contact(0.2), 0.05);
  // The yoke, and under it the roof somebody is standing below.
  return ring(x, 24, [{ f: 84, a: 0.5, d: 0.16 }, { f: 137, a: 0.6, d: 0.13 }, { f: 231, a: 0.35, d: 0.1 }, { f: 390, a: 0.18, d: 0.07 }], contact(2.6), 0.15);
};
/** The freight crossing has a smaller bell with a worse temper. It sits on the ferry bell's fifth. */
export const crossingBell: Maker = d => {
  const x = sig(2.6); ring(x, 20, bronze(TOWN * 1.503, d, { size: 0.36, bright: 1.3 }), contact(0.24), 0.5);
  ring(x, 20, [{ f: 690, a: 0.4, d: 0.03 }, { f: 1510, a: 0.4, d: 0.02 }, { f: 3300, a: 0.3, d: 0.012 }], contact(0.4), 0.2);
  return ring(x, at(0.085), [{ f: 910, a: 0.3, d: 0.02 }, { f: 2350, a: 0.3, d: 0.012 }], contact(0.3), 0.05);   // the solenoid letting go
};
/** Two brass cups and a hammer that cannot make up its mind. The cups are a minor third apart. */
export const phone: Maker = d => {
  const x = sig(2.7), a = sig(2), b = sig(2), tap = contact(0.26); let t = 0, side = 0;
  while (t < 1.86) { const to = side ? a : b, i = at(t), k = (0.75 + 0.35 * d.get()) * Math.min(1, 0.55 + t * 6); for (let j = 0; j < tap.length && i + j < to.length; j++) to[i + j] += tap[j] * k; side ^= 1; t += 0.0243 * (1 + 0.05 * d.bell()); }
  const cup = (f: number): Mode[] => [[1, 0.8, 0.75], [1.007, 0.35, 0.7], [2.66, 0.5, 0.42], [2.69, 0.3, 0.4], [4.85, 0.3, 0.2], [7.4, 0.17, 0.1], [9.9, 0.1, 0.06]].map(([r, g, s]) => ({ f: f * r, a: g, d: s }));
  ring(x, 20, cup(TOWN * 1.994), a, 0.3); ring(x, 20, cup(TOWN * 1.994 * 1.2026), b, 0.3);
  for (const s of [a, b]) ring(x, 20, [{ f: 330, a: 0.7, d: 0.035 }, { f: 560, a: 0.5, d: 0.03 }, { f: 905, a: 0.4, d: 0.02 }], s, 0.16);
  return x;
};

/** Knuckles on planks. Never all of them at once. */
export const knock: Maker = d => {
  const x = sig(0.5), wall = panel(d), ms = d.range(0.95, 1.4);
  ring(x, 20, wall, contact(ms), 0.62); ring(x, 20 + at(d.range(0.0018, 0.0036)), wall, contact(ms * 0.8), 0.34);
  ring(x, 20, [{ f: 3900, a: 0.08, d: 0.006 }, { f: 5200, a: 0.05, d: 0.004 }], contact(0.35), 0.5);
  const skin = low(high(hiss(sig(0.012), d.int(1e9), 0.05), 1200), 5200); return add(x, fall(skin, 0.012), 18);
};
/** A paper bird with a wire bill. The spring inside is still moving when it stops. */
export const peck: Maker = d => {
  const x = sig(0.55); ring(x, 20, tabletop(d), contact(d.range(0.26, 0.34)), 0.55);
  ring(x, 20, [{ f: 4150, a: 0.2, d: 0.014 }, { f: 6900, a: 0.14, d: 0.008 }, { f: 9800, a: 0.07, d: 0.005 }], contact(0.12), 0.8);
  for (const f of [1880, 2530, 3710, 5050]) spark(x, at(0.002), f * (1 + 0.01 * d.bi()), 0.0075 * d.range(0.6, 1.3), d.range(0.14, 0.32));
  crackle(x, d, 0.001, 0.05, u => 700 * (1 - u), { lo: 1600, hi: 6500, d: 0.005, a: 0.09 });
  crackle(x, d, 0.05, 0.16, u => 160 * (1 - u), { lo: 1400, hi: 5200, d: 0.005, a: 0.035 }); return x;
};
export const wrenchRail: Maker = d => {
  const x = sig(2.1), set = rail(d); ring(x, 20, set, contact(d.range(0.13, 0.17)), 0.5);
  const hop = d.range(0.021, 0.034); ring(x, 20 + at(hop), set.filter(m => m.f > 500), contact(0.12), d.range(0.05, 0.1));        // a wrench always bounces
  ring(x, 20, [{ f: 176, a: 0.6, d: 0.07 }, { f: 262, a: 0.4, d: 0.06 }], contact(1.4), 0.1);                                    // the fist round it
  return ring(x, 20 + at(0.004), [{ f: 402, a: 0.4, d: 0.05 }, { f: 655, a: 0.3, d: 0.04 }], rough(9, d.int(1e9), 1), 0.12);      // loose bolts at the foot of the post
};
/** Rapped on a block, then left to itself. */
export const tuningFork: Maker = d => {
  const x = sig(6); ring(x, 20, fork(d), contact(d.range(0.24, 0.3)), 0.32);
  ring(x, 20, [{ f: 299, a: 0.4, d: 0.05 }, { f: 587, a: 0.6, d: 0.04 }, { f: 1171, a: 0.4, d: 0.025 }, { f: 1750, a: 0.25, d: 0.016 }], contact(0.7), 0.24); return x;
};
export const drumCue: Maker = d => drum(d, 0.8, d.range(0.36, 0.56));
export const drumRim: Maker = d => rim(d, 0.8);

/** The lower string of the pair. `pianoAbove` is the other one, kept apart so that it can be pulled in or out of tune while it plays. */
export const pianoNote: Maker = d => key(62, 0.72, { string: 0, seconds: 5.6, seed: d.int(1e6) });
export const pianoAbove: Maker = d => key(62, 0.72, { string: 1, seconds: 5.6, seed: d.int(1e6) });
/** Somebody's whole left forearm of a chord, rolled upwards. The top two notes are a falling third held at once. */
const ROLL = [46, 53, 58, 62, 65, 74] as const;
const rolled = (string: 0 | 1): Maker => d => { const x = sig(5.4), pace = d.range(0.042, 0.055); ROLL.forEach((m, i) => add(x, key(m, 0.5 + 0.04 * i, { string, seconds: 5, seed: 3 }), at(0.001 + i * pace * (1 + 0.07 * i)), i === 5 ? 0.9 : 0.62)); return x; };
export const pianoRoll = rolled(0), pianoRollAbove = rolled(1);
/** Sixty felts come down together and the strings under them give up. */
export const pianoDamp: Maker = d => {
  const x = sig(1.3), press = rough(16, d.int(1e9), 1.2); const strings: Mode[] = [];
  for (let m = 33; m < 74; m += 1 + d.int(3)) strings.push({ f: 440 * Math.pow(2, (m - 69 + 0.06 * d.bi()) / 12), a: 0.1 * d.range(0.3, 1), d: d.range(0.16, 0.55) });
  ring(x, at(0.03), strings, press, 0.6); add(x, deadKey(40, 0.9), at(0.028), 1.1); add(x, deadKey(47, 0.6), at(0.05), 0.6);
  creak(x, d, 0, 0.05, () => 160, [{ f: 640, a: 0.6, d: 0.02 }, { f: 1240, a: 0.4, d: 0.015 }], { a: 0.09 }); rush(x, d, 0.02, 0.24, { a: 0.022, f: () => 900, q: 0.6, level: u => Math.pow(1 - u, 3) }); return x;
};

/** Thirty millimetres of stamped brass. Its lowest note is three octaves over the bell's. */
const TOKEN = TOWN * 7.98, disc = (d: Dice, damp: number): Mode[] => [[1, 1, 0.42], [1.0045, 0.5, 0.38], [1.73, 0.7, 0.26], [2.33, 0.5, 0.17], [0.52, 0.16, 0.06]].map(([r, a, t]) => ({ f: TOKEN * r * (1 + 0.002 * d.bi()), a: a * d.range(0.6, 1.2), d: t * damp }));
export const token: Maker = d => {
  const x = sig(1.15), wood = tabletop(d); let t = 0.0005, k = 1, gap = d.range(0.105, 0.135);
  for (let i = 0; i < 9; i++) { const j = at(t); ring(x, j, disc(d, 0.5 - 0.035 * i), contact(0.1), 0.42 * k); ring(x, j, wood, contact(0.7), 0.4 * k); t += gap; gap *= d.range(0.56, 0.68); k *= d.range(0.55, 0.72); if (gap < 0.011) break; }
  // The last of it is a coin running round its own rim.
  for (let i = 0; i < 26; i++) { spark(x, at(t + i * (0.0085 - i * 0.00018)), TOKEN * d.pick([1, 1.73, 2.33]), 0.018 * (1 - i / 26) * d.range(0.5, 1), 0.022); } return x;
};
export const tokenPass: Maker = d => {
  const x = sig(0.62); rush(x, d, 0, 0.2, { a: 0.05, f: u => 1500 + 900 * u, q: 0.7, level: u => Math.sin(Math.PI * u), grain: 0.6 });
  ring(x, at(0.085), disc(d, 0.13), contact(0.32), 0.12); ring(x, at(0.12), disc(d, 0.09), contact(0.4), 0.05); ring(x, at(0.125), [{ f: 140, a: 0.7, d: 0.05 }, { f: 260, a: 0.4, d: 0.035 }], contact(7), 0.35);
  rush(x, d, 0.13, 0.34, { a: 0.028, f: u => 1100 - 300 * u, q: 0.6, level: u => Math.sin(Math.PI * Math.sqrt(u)), grain: 0.7 }); return x;
};
/** A drawer of spoons when a boat comes in: a shiver, a stop, a smaller shiver. Teaspoons mind least and go on longest. */
export const spoons: Maker = (d, o) => {
  const small = o.gentle, x = sig(small ? 1.7 : 2.3), n = small ? 4 : 8, box: Mode[] = [{ f: 168, a: 0.5, d: 0.07 }, { f: 287, a: 0.5, d: 0.06 }, { f: 455, a: 0.3, d: 0.045 }, { f: 760, a: 0.2, d: 0.03 }], shake = d.range(10.5, 12.5), all = sig(2.3);
  const swell = (t: number) => t < 0.78 ? Math.pow(Math.sin(Math.PI * t / 0.78), 1.4) : t < 1.02 ? 0 : small ? 0.5 * Math.pow(Math.max(0, 1 - (t - 1.02) / 0.6), 1.5) : 0.6 * Math.pow(Math.sin(Math.PI * Math.min(1, (t - 1.02) / 1.0)), 1.3);
  for (let s = 0; s < n; s++) {
    const f = small ? d.geo(2500, 3900) : d.geo(1250, 3100), push = sig(2.3), touch = d.range(0.09, 0.26), modes: Mode[] = [[1, 0.7, 1], [2.71, 0.6, 0.6], [4.6, 0.45, 0.4], [6.6, 0.25, 0.25]].map(([r, a, k]) => ({ f: f * r * (1 + 0.02 * d.bi()), a: a * d.range(0.5, 1), d: touch * k })); let t = d.get() / shake;
    while (t < 2.1) { const e = swell(t); if (e > 0.05 && d.chance(0.35 + 0.55 * e)) { const i = at(t + 0.006 * d.bell()), h = contact(d.range(0.12, 0.26)), a = e * Math.pow(d.get(), 1.6); if (i > 0) for (let j = 0; j < h.length && i + j < push.length; j++) { push[i + j] += h[j] * a; all[i + j] += h[j] * a * 0.3; } } t += 0.5 / shake * (1 + 0.16 * d.bell()); }
    ring(x, 10, modes, push, 0.2);
  }
  return ring(x, 10, box, all, 0.35);
};
/** Crockery set down by someone thinking about something else. */
export const plates: Maker = d => {
  const x = sig(0.85), stack = Array.from({ length: 4 }, () => { const f = d.geo(1050, 1700), t = d.range(0.05, 0.13); return [[1, 0.8, 1], [1.52, 0.5, 0.8], [2.31, 0.6, 0.65], [3.42, 0.5, 0.45], [4.9, 0.3, 0.3], [6.6, 0.18, 0.2]].map(([r, a, k]) => ({ f: f * r * (1 + 0.03 * d.bi()), a: a * d.range(0.5, 1.1), d: t * k })); });
  let t = 0.0006, k = 1; for (let i = 0; i < 8; i++) { const h = contact(d.range(0.13, 0.24)); ring(x, at(t), d.pick(stack), h, 0.4 * k); ring(x, at(t), d.pick(stack), h, 0.26 * k); if (i === 0) ring(x, at(t), [{ f: 128, a: 0.7, d: 0.07 }, { f: 243, a: 0.5, d: 0.05 }], contact(3), 0.4); t += d.range(0.018, 0.085); k *= d.range(0.5, 0.86); }
  rush(x, d, 0.05, 0.22, { a: 0.02, f: () => 3400, q: 1.6, level: u => 1 - u, grain: 0.8 }); return x;
};

/** Ball-peen on a riveted skin, with a bucking bar behind it. */
export const hammer: Maker = d => {
  const x = sig(1.1), skin: Mode[] = [[212, 0.5, 0.16], [299, 0.6, 0.2], [447, 0.5, 0.2], [587, 0.7, 0.26], [811, 0.5, 0.22], [1171, 0.7, 0.24], [1580, 0.5, 0.17], [2396, 0.6, 0.15], [3340, 0.45, 0.11], [4710, 0.35, 0.08], [6420, 0.25, 0.05], [8800, 0.14, 0.035]].map(([f, a, t]) => ({ f: f * (1 + 0.012 * d.bi()), a: a * d.range(0.7, 1.25), d: t }));
  ring(x, 20, skin, contact(0.19), 0.5); ring(x, 20, [{ f: 78, a: 0.9, d: 0.11 }, { f: 134, a: 0.7, d: 0.09 }], contact(2.4), 0.5);
  const hop = d.range(0.082, 0.108); ring(x, at(hop), skin, contact(0.23), 0.13); ring(x, at(hop * 1.62), skin, contact(0.26), 0.045); return x;
};
/** Forty tons of car finds the next one. Then the slack runs out of the whole train, one joint at a time, away from you. */
export const coupling: Maker = d => {
  const x = sig(4.2), iron = (k: number): Mode[] => [[57, 1, 0.3], [88, 0.9, 0.34], [131, 0.8, 0.42], [212, 0.7, 0.6], [299, 0.6, 0.75], [431, 0.55, 0.8], [587, 0.6, 0.85], [836, 0.5, 0.7], [1171, 0.5, 0.6], [1650, 0.4, 0.42], [2396, 0.32, 0.28], [3420, 0.22, 0.16], [5100, 0.12, 0.09]].map(([f, a, t]) => ({ f: f * (1 + 0.02 * d.bi()), a: a * d.range(0.6, 1.3) * Math.pow(k, Math.log2(f / 57) * 0.45), d: t }));
  ring(x, at(0.002), iron(1), rough(1.5, d.int(1e9), 0.8), 0.5); ring(x, at(0.034), iron(0.95), rough(0.9, d.int(1e9), 0.8), 0.3); ring(x, at(0.12), iron(0.9), contact(0.8), 0.14);
  let t = 0.36, gap = 0.27, k = 0.3; for (let i = 0; i < 12 && t < 3.4; i++) { ring(x, at(t), iron(0.9 - i * 0.035), rough(1.6, d.int(1e9), 0.8), k); t += gap * d.range(0.85, 1.15); gap = Math.max(0.12, gap * 0.92); k *= 0.76; }
  rush(x, d, 0, 3.6, { a: 0.03, f: u => 420 - 160 * u, q: 0.5, level: u => Math.pow(1 - u, 2) }); return x;
};
