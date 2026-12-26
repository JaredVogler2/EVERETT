// What a place does to a sound once it has been made: a few first answers off
// the nearest walls, and then everything the walls say to each other.
import { add, at, clamp, contact, db, Dice, high, hiss, low, ring, scale, sig, smooth, type Clip, type Sig } from './dsp.ts';
import { SPEED, type Slap, type Space } from './place.ts';

interface Shape {
  /** Seconds to fall 60 dB at 125, 500, 2000 and 6000 Hz. */
  rt: readonly [number, number, number, number];
  /** How loud each of those bands is to begin with, dB. */
  tilt: readonly [number, number, number, number];
  /** Metres: width, length, height, and what comes back from each bounce. */
  box?: readonly [number, number, number]; keeps?: number; bounceTop?: number;
  /** Seconds before the walls are all talking at once. */
  thick: number;
  /** Loudness of the whole answer against the sound itself, dB, when somebody is standing at an ordinary distance. */
  wet: number;
}
export const SPACES: Record<Space, Shape> = {
  hall: { rt: [1.35, 1.2, 0.95, 0.55], tilt: [-1, 0, -2, -8], box: [23, 15, 6.2], keeps: 0.72, bounceTop: 4200, thick: 0.028, wet: -13 },
  cabin: { rt: [0.42, 0.36, 0.3, 0.2], tilt: [0, 0, -2, -7], box: [5.5, 7, 2.6], keeps: 0.6, bounceTop: 5200, thick: 0.007, wet: -14 },
  iron: { rt: [2.2, 2.9, 2.1, 0.95], tilt: [-6, 0, -1, -7], box: [40, 42, 11], keeps: 0.84, bounceTop: 5200, thick: 0.06, wet: -12 },
  cloth: { rt: [0.2, 0.16, 0.12, 0.08], tilt: [0, -2, -6, -14], box: [2.4, 9, 2.1], keeps: 0.36, bounceTop: 1900, thick: 0.004, wet: -19 },
  open: { rt: [0.9, 1, 0.8, 0.4], tilt: [-4, 0, -4, -13], thick: 0.09, wet: -29 },
  water: { rt: [4.2, 3.4, 1, 0.4], tilt: [0, -7, -26, -50], thick: 0.05, wet: -10 },
};
/** Where one band gives way to the next, Hz. */
const SPLIT = [230, 1050, 3600] as const;

/** Two ears' worth of one place. The left and the right are built from different accidents. */
export function impulse(which: Space, rate: number): Clip {
  const s = SPACES[which], secs = Math.max(...s.rt) * 1.05 + 0.1, sides: Sig[] = [];
  for (const side of [0, 1]) {
    const d = new Dice(9001 + side * 77 + which.length * 13), x = sig(secs, rate), late = sig(secs, rate);
    s.rt.forEach((rt, b) => {
      const y = hiss(sig(Math.min(secs, rt * 1.15 + 0.1), rate), d.int(1 << 30)), g = Math.pow(10, -3 / (rt * rate)); let e = db(s.tilt[b]) * [2.4, 1.15, 0.72, 0.6][b];
      for (let n = 0; n < 2; n++) { if (b < 3) low(y, SPLIT[b], rate); if (b > 0) high(y, SPLIT[b - 1], rate); }
      for (let i = 0; i < y.length; i++) { late[i] += y[i] * e; e *= g; }
    });
    const rise = at(s.thick, rate); for (let i = 0; i < late.length; i++) late[i] *= smooth(i / rise);
    if (which === 'iron') {
      // Forty metres of nothing between two flat gables, and corrugated sheet that has notes of its own.
      const flutter = at(80 / SPEED, rate), copy = low(Float32Array.from(late.subarray(0, at(0.05, rate))), 4200, rate); for (let n = 1; n * flutter < late.length; n++) { add(late, low(copy, 5200, rate), n * flutter + side * 60, 1.2 * Math.pow(0.66, n)); }
      const push = sig(0.12, rate); for (let i = 0; i < 40; i++) push[at(0.11 * d.get(), rate)] += d.bi(); ring(late, at(0.02, rate), [212, 299, 418, 587, 742, 905].map(f => ({ f: f * (1 + 0.02 * d.bi()), a: 0.6, d: d.range(1.1, 2.4) })), push, 0.05, rate);
    }
    add(x, late, 0, 0.5 / Math.sqrt(energy(late)));
    if (s.box) { const [w, l, h] = s.box, keeps = s.keeps ?? 0.6, me = [w * 0.44, 1.6, l * 0.4], it = [w * 0.6, 1.3, l * 0.66], ears = side ? 0.09 : -0.09, early = sig(Math.min(secs, 0.3), rate), one = low(Float32Array.from([1, ...new Float32Array(63)]), s.bounceTop ?? 4000, rate);
      for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) for (let k = -2; k <= 2; k++) { const n = Math.abs(i) + Math.abs(j) + Math.abs(k); if (!n || n > 3) continue; const X = i & 1 ? (i + 1) * w - it[0] : i * w + it[0], Y = j & 1 ? (j + 1) * h - it[1] : j * h + it[1], Z = k & 1 ? (k + 1) * l - it[2] : k * l + it[2], path = Math.hypot(X - me[0] - ears, Y - me[1], Z - me[2]), direct = Math.hypot(it[0] - me[0], it[1] - me[1], it[2] - me[2]); add(early, one, at((path - direct) / SPEED, rate), Math.pow(keeps, n) * direct / path * (0.7 + 0.6 * d.get())); }
      add(x, early, 0, 0.42 / Math.sqrt(energy(early) + 1e-9)); }
    else if (which === 'open') { const taps = sig(0.4, rate), one = low(Float32Array.from([1, ...new Float32Array(63)]), 3200, rate); add(taps, one, at(0.0046 + side * 0.0004, rate), 1); for (let i = 0; i < 9; i++) add(taps, one, at(d.range(0.03, 0.34), rate), 0.35 * d.bi()); add(x, taps, 0, 0.6 / Math.sqrt(energy(taps))); }
    if (which === 'water') { low(x, 620, rate); add(x, ring(sig(secs, rate), 0, [{ f: 61, a: 0.5, d: 2.2 }, { f: 97, a: 0.4, d: 1.8 }], contact(20, rate)), 0, 0.1); }
    sides.push(x);
  }
  // The room is as loud as it is, whatever accidents it was built from.
  const k = db(s.wet) / Math.sqrt((energy(sides[0]) + energy(sides[1])) / 2); const fade = at(0.05, rate); for (const x of sides) { scale(x, k); for (let i = 0; i < fade; i++) x[x.length - 1 - i] *= i / fade; }
  return { l: sides[0], r: sides[1], rate };
}
const energy = (x: Sig): number => { let e = 0; for (let i = 0; i < x.length; i++) e += x[i] * x[i]; return e; };
/** The other bank's side of it: a quay, a shed, some iron, all at nearly the same distance. One hard answer and a short argument about it. */
export function answer(s: Pick<Slap, 'gain' | 'pan' | 'top' | 'bottom'>, seed: number, rate: number): Clip {
  const n = Math.min(4096, at(0.085, rate)), d = new Dice(seed), q = (clamp(s.pan, -1, 1) + 1) * Math.PI / 4, one = (side: number): Sig => {
    const x = new Float32Array(n), t0 = at(0.0012, rate); let g = 0.34; const fall = Math.pow(10, -3 / (0.13 * rate)); for (let i = t0; i < n; i++) { x[i] = d.chance(0.05) ? g * d.bi() : 0; g *= fall; } x[t0] += 1; x[t0 + at(d.range(0.004, 0.011), rate)] -= 0.4 * d.range(0.6, 1.2);
    low(x, s.top, rate); low(x, s.top * 1.6, rate); high(x, Math.max(30, s.bottom), rate); for (let i = 0; i < 480; i++) x[n - 1 - i] *= i / 480; return scale(x, s.gain * side);
  };
  return { l: one(Math.cos(q)), r: one(Math.sin(q)), rate };
}
