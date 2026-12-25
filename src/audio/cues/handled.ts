// Small things in people's hands. Most of the town's day is made of these.
import { add, at, contact, hiss, ring, rough, sig, smooth, type Dice, type Mode, type Sig } from '../dsp.ts';
import { panel, TOWN, tabletop } from '../kin.ts';
import { crackle, creak, line, rush, spark, spin, turn } from '../ways.ts';
import type { Maker } from './maker.ts';

const modes = (d: Dice, list: readonly (readonly [number, number, number])[], loose = 0.015): Mode[] => list.map(([f, a, t]) => ({ f: f * (1 + loose * d.bi()), a: a * d.range(0.75, 1.25), d: t * d.range(0.9, 1.1) }));
const BENCH: readonly (readonly [number, number, number])[] = [[118, 0.6, 0.07], [196, 0.6, 0.06], [322, 0.45, 0.05], [540, 0.3, 0.035], [905, 0.2, 0.024], [1620, 0.14, 0.015]];
/** A small steel or brass part closing on another. */
const click = (x: Sig, d: Dice, t: number, k: number, f: number, ring_ = 1): void => { ring(x, at(t), modes(d, [[f, 0.7, 0.03 * ring_], [f * 1.63, 0.6, 0.024 * ring_], [f * 2.41, 0.45, 0.017 * ring_], [f * 3.7, 0.3, 0.01 * ring_]], 0.03), contact(d.range(0.12, 0.2)), k); };
const thud = (x: Sig, d: Dice, t: number, k: number, ms = 4, size = 1): void => { ring(x, at(t), modes(d, BENCH.map(([f, a, s]) => [f / size, a, s * Math.sqrt(size)] as const)), contact(ms), k); };

/** Handling a sheet: small tensions let go, thousands of them. */
export const paper: Maker = d => {
  const x = sig(1.05), hump = line([[0, 0], [0.12, 1], [0.34, 0.35], [0.5, 0.75], [0.62, 0.9], [1, 0]]);
  crackle(x, d, 0, 1, u => 1500 * hump(u) * hump(u), { lo: 1100, hi: 9500, d: 0.0042, a: 0.42, tail: 4.6 });
  crackle(x, d, 0, 0.95, u => 130 * hump(u), { lo: 420, hi: 1700, d: 0.011, a: 0.2, tail: 3 });
  rush(x, d, 0, 1, { a: 0.03, f: u => 2300 + 1300 * Math.sin(5 * u), q: 0.6, level: hump, grain: 0.7 }); return x;
};
/** One leaf of a book, lifted, carried over and let down. */
export const page: Maker = d => {
  const x = sig(0.95), over = d.range(0.42, 0.52);
  rush(x, d, 0, over + 0.06, { a: 0.075, f: line([[0, 1500], [0.45, 3300], [0.8, 2300], [1, 900]]), q: 0.75, level: line([[0, 0], [0.18, 0.35], [0.62, 1], [0.86, 0.7], [1, 0]]), grain: 0.45 });
  crackle(x, d, 0.01, over, u => 260 * (u < 0.25 ? 1 : 0.35), { lo: 1800, hi: 8200, d: 0.0036, a: 0.12, tail: 3.4 });
  ring(x, at(over), modes(d, [[165, 0.7, 0.045], [280, 0.6, 0.04], [470, 0.35, 0.03]]), rough(11, d.int(1e9), 1), 0.3); rush(x, d, over - 0.01, 0.16, { a: 0.05, f: u => 1200 - 700 * u, q: 0.5, level: u => Math.pow(1 - u, 2.4) }); return x;
};
/** A soft lead and a hard table. Five or six short words. */
export const pencil: Maker = d => {
  const x = sig(1.25); let t = 0.01; const n = 5 + d.int(3);
  for (let i = 0; i < n && t < 1.1; i++) {
    const s = d.range(0.06, 0.15), c = d.range(2500, 3900), bow = d.range(0.7, 1.3); thud(x, d, t, 0.045, 1.4, 0.8); spark(x, at(t), 2900 * d.range(0.8, 1.2), 0.02, 0.01);
    rush(x, d, t, s, { a: 0.07 * d.range(0.6, 1.1), f: u => c * (1 + 0.25 * Math.sin(3 * u * bow)), q: 1.1, level: u => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.7), grain: 0.85 });
    rush(x, d, t, s, { a: 0.03, f: () => 720, q: 1.4, level: u => Math.sin(Math.PI * u), grain: 0.8 }); t += s + (d.chance(0.25) ? d.range(0.11, 0.2) : d.range(0.02, 0.07));
  }
  return x;
};
/** Thumb down, tongue out, home. */
export const latch: Maker = d => {
  const x = sig(0.55), t = d.range(0.09, 0.13); click(x, d, 0.001, 0.22, 1750, 1.1); thud(x, d, 0.002, 0.12, 1.8, 0.8); creak(x, d, 0.012, t - 0.02, () => 95, modes(d, [[1300, 0.5, 0.012], [2600, 0.4, 0.008]]), { a: 0.05 });
  click(x, d, t, 0.42, 1171, 1.6); click(x, d, t + 0.011, 0.2, 2050); ring(x, at(t), panel(d), contact(1.6), 0.26); return x;
};
/** A dowel finding its hole in the works board. The hole has a note. */
export const peg: Maker = d => {
  const x = sig(0.32); creak(x, d, 0, 0.05, u => 210 + 160 * u, modes(d, [[880, 0.5, 0.01], [1650, 0.4, 0.008]]), { a: 0.05 });
  ring(x, at(0.05), modes(d, [[299, 0.5, 0.05], [587, 0.9, 0.055], [905, 0.4, 0.035], [1171, 0.5, 0.03], [1750, 0.34, 0.02], [2900, 0.18, 0.012]]), contact(0.75), 0.5); thud(x, d, 0.05, 0.3, 2.6); return x;
};
/** The mechanical bird on its crank: pins, a brass comb of gear teeth, and a box that enjoys it. */
export const crank: Maker = d => {
  const x = sig(1.35), push = sig(1.2), teeth = 21, pace = d.range(0.95, 1.05); let t = 0.004;
  for (let i = 0; i < teeth && t < 1.15; i++) { const a = (0.45 + 0.4 * Math.sin(i / teeth * Math.PI)) * d.range(0.7, 1.2), big = i % 7 === 0, h = contact(big ? 0.3 : 0.2), j = at(t); for (let q = 0; q < h.length; q++) push[j + q] += h[q] * a * (big ? 1.5 : 1); t += 0.049 * pace * (1 + 0.16 * Math.sin(i * 0.9)) * (1 + 0.05 * d.bell()); }
  ring(x, 0, modes(d, [[1460, 0.5, 0.022], [2380, 0.6, 0.02], [3650, 0.45, 0.013], [5400, 0.3, 0.009]]), push, 0.32); ring(x, 0, modes(d, [[240, 0.7, 0.045], [410, 0.6, 0.04], [690, 0.4, 0.03]]), push, 0.4);
  const gear = turn([1, 0.5, 0.33, 0.22, 0.15, 0.1], 3); spin(x, gear, 0, 1.15, u => (96 + 26 * Math.sin(Math.PI * Math.min(1, u / 1.1))) * (1 + 0.02 * Math.sin(u * 41)), u => 0.02 * smooth(u * 9) * smooth((1.15 - u) * 9)); rush(x, d, 0, 1.1, { a: 0.016, f: () => 2100, q: 1, level: u => Math.sin(Math.PI * u), grain: 0.7 }); return x;
};
/** A key in a spring. Three turns of the wrist, each a little stiffer. */
export const winding: Maker = d => {
  const x = sig(1.75); let t = 0.004;
  for (let w = 0; w < 3; w++) { const n = 6 + d.int(2), pace = d.range(0.046, 0.054); for (let i = 0; i < n; i++) { const f = 2050 * (1 + 0.05 * w + 0.012 * i); click(x, d, t, 0.2 * (0.7 + 0.12 * w + 0.05 * i) * d.range(0.8, 1.15), f, 0.7); thud(x, d, t, 0.05, 1.2, 0.5); t += pace * (1 + 0.03 * i) * (1 + 0.06 * d.bell()); }
    creak(x, d, t - 0.12, 0.13, u => 260 + 90 * w + 160 * u, modes(d, [[930 + 120 * w, 0.6, 0.014], [2300, 0.4, 0.01], [3700, 0.25, 0.006]]), { a: 0.05 }); t += d.range(0.15, 0.2); }
  return x;
};
/** Paper wings on a wire. The way down is louder than the way up. */
export const flap: Maker = d => {
  const x = sig(1.05); let t = 0.005; for (let i = 0; i < 9; i++) { const down = i % 2 === 0, s = d.range(0.05, 0.062), k = (down ? 1 : 0.55) * Math.sin(Math.PI * (i + 1.4) / 11);
    rush(x, d, t, s * 1.5, { a: 0.11 * k, f: u => (down ? 1500 : 2300) * (1 - 0.35 * u), q: 0.8, level: u => Math.pow(Math.sin(Math.PI * Math.sqrt(u)), 1.5), grain: 0.4 }); crackle(x, d, t + s * 0.4, 0.03, u => 900 * (1 - u) * k, { lo: 1500, hi: 7500, d: 0.004, a: 0.2, tail: 3 }); ring(x, at(t + s * 0.45), modes(d, [[310, 0.6, 0.02], [520, 0.5, 0.016]]), contact(3), 0.12 * k); spark(x, at(t + s * 0.4), 3200 * d.range(0.95, 1.05), 0.006 * k, 0.03); t += s * 2 * d.range(0.9, 1.1) * 0.97; }
  return x;
};
/** Phosphorus, a doubtful moment, then light. */
export const match: Maker = d => {
  const x = sig(1.7), s = d.range(0.15, 0.2); rush(x, d, 0, s, { a: 0.22, f: u => 2800 + 2600 * u, q: 1, level: line([[0, 0], [0.1, 0.7], [0.8, 1], [1, 0]]), grain: 0.9 }); crackle(x, d, 0.01, s, () => 900, { lo: 1800, hi: 9000, d: 0.003, a: 0.35, tail: 4 }); thud(x, d, 0.004, 0.05, 1.5, 0.6);
  const t = s - 0.01; rush(x, d, t, 1.3, { a: 0.3, f: u => 1900 * Math.pow(1 - u, 1.2) + 420, q: 0.45, level: u => smooth(u * 26) * Math.pow(1 - u, 3.6), grain: 0.3 }); rush(x, d, t + 0.02, 0.4, { a: 0.1, f: u => 5200 - 2600 * u, q: 0.7, level: u => smooth(u * 14) * Math.pow(1 - u, 2.6), grain: 0.6 }); crackle(x, d, t + 0.05, 1.1, u => 60 * (1 - u), { lo: 900, hi: 4800, d: 0.005, a: 0.13, tail: 2.4 }); return x;
};
/** The bail, the glass coming down on its wire, and the flame standing up. */
export const lantern: Maker = d => {
  const x = sig(1.35), glass: readonly (readonly [number, number, number])[] = [[2210, 0.6, 0.13], [3480, 0.6, 0.12], [5320, 0.45, 0.08], [7600, 0.3, 0.05]];
  creak(x, d, 0, 0.17, u => 150 + 80 * u, modes(d, [[1240, 0.5, 0.02], [2620, 0.5, 0.016], [4100, 0.3, 0.01]]), { a: 0.07 }); click(x, d, 0.2, 0.16, 1500, 0.9);
  ring(x, at(0.36), modes(d, glass), contact(0.3), 0.14); ring(x, at(0.36 + d.range(0.035, 0.055)), modes(d, glass), contact(0.35), 0.06); thud(x, d, 0.36, 0.1, 2, 0.7);
  rush(x, d, 0.52, 0.75, { a: 0.13, f: u => 620 - 300 * u, q: 0.5, level: u => smooth(u * 8) * Math.pow(1 - u, 2.3), grain: 0.5 }); return x;
};
/** Nearly there: the bottom of the kettle talking, the lid getting ideas, and the first breath of a whistle that is not finished. */
export const kettle: Maker = d => {
  const x = sig(4), rise = (u: number) => smooth(u * 3) * (0.45 + 0.55 * u) * smooth((1 - u) * 7);
  crackle(x, d, 0, 4, u => 260 * rise(u), { lo: 240, hi: 1300, d: 0.02, a: 0.3, tail: 2.2 }); rush(x, d, 0, 4, { a: 0.075, f: u => 520 + 420 * u, q: 0.55, level: rise, grain: 0.55 }); rush(x, d, 0.6, 3.4, { a: 0.03, f: () => 4300, q: 0.5, level: u => u * smooth((1 - u) * 6), grain: 0.3 });
  let t = 1.1; while (t < 3.7) { click(x, d, t, 0.03 * d.range(0.4, 1.2), 1850, 0.8); thud(x, d, t, 0.02, 1.4, 0.4); t += d.chance(0.35) ? d.range(0.045, 0.07) : d.range(0.1, 0.26); }
  // Two holes, not quite in agreement.
  const w = turn([1, 0.12, 0.05], 2), up = (u: number) => smooth((u - 1.7) / 1.9); for (const [f, k] of [[TOWN * 1.994, 1], [TOWN * 1.994 * 1.2, 0.7]] as const) { const j = d.get() * 6; spin(x, w, 1.6, 2.4, u => f * (0.93 + 0.07 * up(u + 1.6)) * (1 + 0.004 * Math.sin(u * 31 + j) + 0.006 * Math.sin(u * 7.3 + j)), u => 0.026 * k * up(u + 1.6) * smooth((2.4 - u) * 5) * (0.8 + 0.2 * Math.sin(u * 53 + j))); } return x;
};
/** Bakelite. */
export const switchCue: Maker = d => { const x = sig(0.22), t = d.range(0.007, 0.012); click(x, d, 0.0008, 0.16, 2300, 0.6); click(x, d, t, 0.42, 1640, 0.8); ring(x, at(t), modes(d, [[420, 0.6, 0.02], [760, 0.6, 0.018], [1171, 0.4, 0.014]]), contact(0.6), 0.45); return x; };
/** An escapement. Which side it falls on depends on the seed, so even is tick and odd is tock. */
export const tick: Maker = (d, o) => { const x = sig(0.3), k = d.chance(0.5) ? 1 : 0.86, slam = o.gentle ? 0.5 : 1; click(x, d, 0.0008, 0.1, 2700 * k, 0.6); click(x, d, 0.0062, 0.3 * slam, 2100 * k, 0.8); click(x, d, 0.0105, 0.13, 3300 * k, 0.5); ring(x, at(0.0062), modes(d, [[299 * k, 0.6, 0.05], [587 * k, 0.7, 0.045], [1010 * k, 0.4, 0.03]]), contact(0.8), 0.42 * slam); return x; };
/** Something noticed. Felt on the family's lowest wood, and nothing you would call a beep. */
export const soft: Maker = d => { const x = sig(0.75); ring(x, 8, modes(d, [[TOWN / 4, 0.8, 0.3], [TOWN * 0.5098, 0.7, 0.32], [TOWN * 0.75, 0.22, 0.2], [TOWN, 0.3, 0.2], [TOWN * 1.994, 0.07, 0.1]], 0.004), contact(6.5), 0.6); rush(x, d, 0, 0.09, { a: 0.03, f: () => 700, q: 0.5, level: u => Math.pow(1 - u, 2) }); return x; };
/** A burst from an old keyboard with one bad key. */
export const typing: Maker = d => {
  const x = sig(1.7); let t = 0.004; const n = 8 + d.int(4); for (let i = 0; i < n && t < 1.45; i++) { const wide = d.chance(0.14), f = d.range(1500, 2300) * (wide ? 0.6 : 1), k = d.range(0.7, 1.15); click(x, d, t, 0.13 * k, f * 1.5, 0.35); thud(x, d, t + 0.009, 0.24 * k, wide ? 2.4 : 1.6, wide ? 1 : 0.55); ring(x, at(t + 0.009), modes(d, [[640, 0.5, 0.018], [1080, 0.5, 0.014], [f, 0.5, 0.012], [f * 2.2, 0.3, 0.007]]), contact(0.5), 0.34 * k); const up = t + d.range(0.06, 0.1); click(x, d, up, 0.055 * k, f * 1.9, 0.3); if (wide) creak(x, d, t + 0.01, 0.04, () => 420, modes(d, [[2900, 0.4, 0.006]]), { a: 0.03 }); t += d.chance(0.2) ? d.range(0.19, 0.3) : d.range(0.075, 0.15); } return x;
};
/** A folding chair being put where somebody can see. */
export const chair: Maker = d => {
  const x = sig(1.15), leg: readonly (readonly [number, number, number])[] = [[142, 0.6, 0.08], [218, 0.7, 0.075], [331, 0.6, 0.06], [505, 0.5, 0.05], [792, 0.35, 0.036], [1240, 0.25, 0.024], [2100, 0.12, 0.014]], s = d.range(0.26, 0.36), set = modes(d, leg);
  click(x, d, 0.002, 0.08, 1500, 0.9); ring(x, at(0.002), set, contact(1.4), 0.14); creak(x, d, 0.05, s, line([[0, 58], [0.3, 104], [0.7, 88], [1, 46]]), set, { a: 0.42, jitter: 0.22, ms: 1 }); rush(x, d, 0.05, s, { a: 0.022, f: () => 1500, q: 0.7, level: u => Math.sin(Math.PI * u), grain: 0.8 });
  const t = 0.05 + s + 0.05; ring(x, at(t), set, contact(2.2), 0.42); ring(x, at(t + d.range(0.045, 0.075)), modes(d, leg), contact(1.8), 0.3); ring(x, at(t), modes(d, [[88, 0.8, 0.09], [131, 0.6, 0.08]]), contact(4), 0.4); return x;
};
/** Wet hemp taking a load, then a coil dropped on boards. */
export const rope: Maker = d => {
  const x = sig(1.45), s = 0.62, fibre = modes(d, [[330, 0.5, 0.03], [560, 0.6, 0.026], [890, 0.5, 0.02], [1430, 0.4, 0.014], [2300, 0.25, 0.009]]);
  creak(x, d, 0, s, line([[0, 24], [0.5, 62], [0.8, 38], [1, 16]]), fibre, { a: 0.4, jitter: 0.4, swell: line([[0, 0], [0.4, 0.8], [0.75, 1], [1, 0]]) }); rush(x, d, 0, s, { a: 0.05, f: u => 700 + 500 * u, q: 0.7, level: u => Math.sin(Math.PI * u), grain: 0.9 });
  for (let i = 0; i < 4; i++) { const t = s + 0.08 + i * d.range(0.05, 0.085), k = 1 - i * 0.2; ring(x, at(t), modes(d, [[96, 0.8, 0.075], [158, 0.7, 0.07], [247, 0.4, 0.05], [420, 0.25, 0.035]]), rough(9, d.int(1e9), 0.8), 0.34 * k); rush(x, d, t, 0.13, { a: 0.045 * k, f: () => 1100, q: 0.5, level: u => Math.pow(1 - u, 3), grain: 0.6 }); } return x;
};
/** The pull before the bell. Hemp through a brass eye, and the yoke turning over your head. */
export const bellRope: Maker = d => {
  const x = sig(1.05); rush(x, d, 0, 0.62, { a: 0.11, f: line([[0, 900], [0.5, 1900], [1, 1200]]), q: 0.8, level: line([[0, 0], [0.18, 0.7], [0.62, 1], [1, 0]]), grain: 0.85 });
  creak(x, d, 0.06, 0.5, line([[0, 48], [0.5, 120], [1, 74]]), modes(d, [[410, 0.6, 0.03], [760, 0.6, 0.026], [1290, 0.45, 0.018], [2350, 0.25, 0.01]]), { a: 0.26, jitter: 0.2 }); creak(x, d, 0.3, 0.34, line([[0, 66], [1, 118]]), modes(d, [[231, 0.7, 0.05], [390, 0.6, 0.04], [640, 0.4, 0.03]]), { a: 0.3, jitter: 0.1 });
  click(x, d, 0.015, 0.09, 1171, 1.4); ring(x, at(0.6), modes(d, [[84, 0.6, 0.1], [137, 0.6, 0.09], [231, 0.4, 0.07]]), contact(5), 0.2); return x;
};
/** One pair of hands. */
export function hands(d: Dice, k = 1): Sig {
  const x = sig(0.19), cup = d.geo(760, 1500), hit = hiss(sig(0.012), d.int(1e9), 1); for (let i = 0; i < hit.length; i++) hit[i] *= Math.exp(-i / d.range(24, 60)) / 9; const fingers = 1 + d.int(3);
  for (let i = 0; i <= fingers; i++) ring(x, 10 + at(i * d.range(0.0012, 0.0042)), [{ f: cup, a: 0.9, d: 0.017 }, { f: cup * 1.9, a: 0.55, d: 0.012 }, { f: cup * 3.3, a: 0.36, d: 0.008 }, { f: cup * 5.6, a: 0.2, d: 0.005 }], hit, k * (i ? 0.45 : 1)); return x;
}
/** A small hall that has seen something it did not expect to like. It starts with one person and ends with one person. */
export const clap: Maker = (d, o) => {
  if (o.crowd <= 1) return hands(d, 1); const n = Math.min(60, o.crowd), secs = 3.6 + 0.02 * n, x = sig(secs + 0.6), pairs = Array.from({ length: 14 }, () => hands(d, 1));
  for (let p = 0; p < n; p++) { const lead = p === 0, pace = d.range(3.5, 5.4), from = lead ? 0 : 0.18 + 0.75 * d.get() * d.get() + 0.1 * d.get(), till = lead ? secs : secs * (0.45 + 0.5 * Math.sqrt(d.get())), own = d.pick(pairs), k = (lead ? 1.15 : d.range(0.35, 1)) / Math.sqrt(n) * 1.6; let t = from; while (t < till) { const u = (t - from) / (till - from); add(x, own, at(t), k * d.range(0.75, 1.1) * (0.6 + 0.4 * Math.min(1, u * 5)) * (1 - 0.45 * smooth((u - 0.65) / 0.35))); t += (1 + 0.07 * d.bell()) / pace * (1 + 0.5 * smooth((u - 0.75) / 0.25)); } }
  return x;
};
