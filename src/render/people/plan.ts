// The hand every grip is worked out on: where its joints lie when it is held
// flat and open, in millimetres on a hand 190 long. a runs to the fingertips,
// c towards the thumb, n out of the back. The real hands are laid on this plan
// when the data is built, and once more when somebody is shaped, so what a
// grip says about a fingertip is true of the skin.
import { clamp } from './rig.ts';

const RAD = Math.PI / 180;
export interface FingerPlan { a: number; c: number; n: number; l: [number, number, number]; r: [number, number, number]; spread: number }
export const FINGERS: readonly FingerPlan[] = [
  { a: 10, c: 21, n: -4, l: [49, 32, 26], r: [12.6, 11.4, 10.2], spread: 0 }, // thumb: laid along THUMB instead
  { a: 91, c: 26, n: 1, l: [45, 26, 21.5], r: [10.4, 9.5, 8.3], spread: 3.5 },
  { a: 92, c: 5, n: 3, l: [50, 30, 22.5], r: [10.5, 9.7, 8.4], spread: 0.5 },
  { a: 87, c: -15, n: 1.5, l: [46, 28, 22], r: [9.8, 9.1, 7.9], spread: -3 },
  { a: 77, c: -33, n: -2.5, l: [36, 20, 19.5], r: [8.7, 7.9, 7.0], spread: -8.5 },
];
/** Thumb joints: root, knuckle, middle, tip; and which way its nail looks. */
export const THUMB = { p: [[10, 21, -4], [51, 47, -11.5], [79, 63, -15], [103, 74, -16.5]], up: [-0.44, 0.52, 0.73] } as const;

export interface HandShape { /** wrist to fingertip */ L: number; wide: number; fat: number; joint: number; long: number; kid: number; old: number }
export const handShape = (L: number, age: number, fem: number, build: number, round: number): HandShape => { const kid = clamp((12 - age) / 8, 0, 1), old = clamp((age - 48) / 34, 0, 1); return { L, wide: 1 + 0.10 * (build - 0.45) - 0.045 * fem * (1 - kid) + 0.04 * kid, fat: 1 + 0.13 * (build - 0.45) + 0.10 * round - 0.07 * fem * (1 - kid) + 0.12 * kid - 0.05 * old, joint: 1 - 0.75 * kid + 0.9 * old * (1 - round * 0.5) - 0.2 * fem, long: 1 - 0.08 * kid + 0.02 * fem, kid, old }; };

/** Joint i of digit f (0 the thumb) of somebody's own hand, millimetres. */
export function handJoint(h: HandShape, f: number, i: number): [number, number, number] {
  const k = h.L / 190;
  if (f === 0) { const p = THUMB.p[i]; return [p[0] * k, p[1] * k * h.wide, p[2] * k]; }
  const F = FINGERS[f], d = i === 0 ? 0 : i === 1 ? F.l[0] : i === 2 ? F.l[0] + F.l[1] : F.l[0] + F.l[1] + F.l[2], t = F.spread * RAD; return [(F.a + d * Math.cos(t) * h.long) * k, (F.c + d * Math.sin(t)) * k * h.wide, F.n * k];
}
