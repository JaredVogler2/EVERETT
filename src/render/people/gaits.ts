// How a person goes. Seven gaits, and then what a particular body does to
// them: short legs, wellingtons, eighty years, a good mood, a stubborn one.
import type { Body } from './measure.ts';
import type { Manner } from './stride.ts';
import type { Gait } from './types.ts';
import { clamp, mix } from './rig.ts';

const RAD = Math.PI / 180;
/** What the rest of the body does while the feet do that. Metres and radians. */
export interface Style { sway: number; lean: number; hip: number; roll: number; twist: number; arm: number; elbow: number; bounce: number; stoop: number; run: number; cross: number }
interface Row { v: number; duty: number; strike: number; push: number; clear: number; kick: number; peel: number; sway: number; lean: number; hip: number; roll: number; twist: number; arm: number; elbow: number; acc: number; dec: number; prep: number; step: number; wide: number; stoop: number }
const ROWS: Record<Gait, Row> = {
  stroll: { v: 1.02, duty: .645, strike: 15, push: 44, clear: .018, kick: 50, peel: .52, sway: .026, lean: .5, hip: 4, roll: 3.6, twist: 5, arm: 15, elbow: 13, acc: 1.1, dec: 1.2, prep: .04, step: 1, wide: .092, stoop: 0 },
  walk: { v: 1.36, duty: .62, strike: 19, push: 51, clear: .020, kick: 57, peel: .5, sway: .022, lean: 2, hip: 6, roll: 4, twist: 7.5, arm: 21, elbow: 17, acc: 1.7, dec: 1.8, prep: .06, step: 1, wide: .085, stoop: 0 },
  hurry: { v: 1.95, duty: .58, strike: 23, push: 57, clear: .022, kick: 65, peel: .46, sway: .015, lean: 7.5, hip: 9, roll: 3.4, twist: 11, arm: 31, elbow: 42, acc: 2.7, dec: 2.5, prep: .16, step: 1.02, wide: .07, stoop: 2 },
  run: { v: 3.5, duty: .35, strike: 3, push: 58, clear: .12, kick: 96, peel: .36, sway: .008, lean: 10, hip: 10, roll: 3, twist: 15, arm: 33, elbow: 84, acc: 3.7, dec: 3.3, prep: .19, step: 1, wide: .045, stoop: 0 },
  carry: { v: 1.08, duty: .655, strike: 11, push: 40, clear: .018, kick: 45, peel: .54, sway: .024, lean: -3.5, hip: 3, roll: 3, twist: 2.5, arm: 5, elbow: 22, acc: 1.2, dec: 1.4, prep: .05, step: .9, wide: .115, stoop: 0 },
  shuffle: { v: .66, duty: .7, strike: 3, push: 17, clear: .006, kick: 20, peel: .62, sway: .019, lean: 3, hip: 2.5, roll: 2, twist: 2.5, arm: 7, elbow: 26, acc: .8, dec: 1, prep: .1, step: .74, wide: .125, stoop: 9 },
  limp: { v: .9, duty: .64, strike: 11, push: 36, clear: .016, kick: 42, peel: .53, sway: .026, lean: 3, hip: 4, roll: 3, twist: 4, arm: 13, elbow: 22, acc: 1, dec: 1.2, prep: .1, step: .84, wide: .1, stoop: 3 },
};
/** -1..1 each, from 0..9. */
export interface Temper { patience: number; pride: number; warmth: number; caution: number; curiosity: number }
export const temperOf = (t: readonly number[]): Temper => { const f = (x: number) => clamp((x - 4.5) / 4.5, -1, 1); return { patience: f(t[0]), pride: f(t[1]), warmth: f(t[2]), caution: f(t[3]), curiosity: f(t[4]) }; };
export interface Self { body: Body; age: number; kid: number; old: number; fem: number; leg: number; u: number; temper: Temper; feet: string; luck: (n: number) => number; lefty: boolean; girth: number; /** 1 in a skirt, less in a long coat: knees keep together. */ skirt: number }

const COMMON: Partial<Record<Gait, number>> = {};
/** The pace somebody falls into when nobody gives them a number. */
export function paceOf(g: Gait, me: Self, tired: number): number {
  const t = me.temper, own = 1 + .05 * (me.luck(41) - .5) * 2 - .045 * t.patience + .02 * t.pride - .09 * me.old * (g === 'run' ? 1.6 : 1) - .1 * tired;
  return (COMMON[g] ?? ROWS[g].v) * own * Math.sqrt(me.leg / .9) * (g === 'run' && me.kid > 0 ? 1.12 : 1);
}
export function mannerOf(g: Gait, v: number, me: Self, tired: number, heavy: boolean): { m: Manner; s: Style } {
  const r = ROWS[g], { body: b, kid, old, temper: t, leg, luck } = me, toddler = clamp((6 - me.age) / 3, 0, 1), big = me.feet === 'wellies' ? 1 : me.feet === 'boots' ? .5 : 0, soft = me.feet === 'barefoot' || me.feet === 'socks' ? 1 : 0, own = (n: number, k: number) => 1 + k * (luck(n) - .5) * 2, k = leg / .9, running = g === 'run' ? 1 : 0;
  const fr = v / Math.sqrt(9.81 * leg), usual = Math.max(.12, r.v / Math.sqrt(9.81 * .9)), hot = clamp(fr / usual, .45, 1.5), step = 1.30 * leg * fr ** .6 * r.step * own(42, .05) * (1 - .1 * old - .05 * toddler + .02 * t.pride);
  const m: Manner = {
    gait: g, v, duty: clamp(r.duty + .025 * old + .02 * toddler - .012 * (hot - 1), .33, .74), over: 0, step: Math.max(.12 * k, step), slow: 1.55 / Math.sqrt(k) * own(43, .05),
    wide: (r.wide + .03 * Math.max(0, b.r - .45) + .02 * b.b * (1 - me.fem) + .05 * toddler + .025 * old) * (b.h / 1700) + (big ? .012 : 0), toes: (7 + 5 * (luck(44) - .4) + 3 * b.r + 4 * old - 3 * kid) * RAD,
    strike: Math.max(0, r.strike * (1 - .3 * old - .35 * toddler) - 2 * big - 7 * soft * (1 - running)) * RAD * Math.min(1.1, hot ** .5), push: r.push * (1 - .22 * old - .2 * toddler) * own(45, .07) * RAD, clear: r.clear * k + .006 * big + .01 * toddler, kick: r.kick * (1 - .15 * old) * own(46, .07) * RAD, peel: clamp(r.peel + .05 * old, .3, .75),
    acc: r.acc * Math.sqrt(k) * (1 - .3 * old), dec: r.dec * Math.sqrt(k) * (1 - .2 * old), prep: r.prep, limp: g === 'limp' ? 1 : 0, bad: luck(47) < .5 ? 0 : 1,
  };
  m.over = m.duty * (running ? .94 : .89);
  const loose = 1 + .18 * t.warmth - .15 * t.caution, s: Style = {
    sway: (r.sway + .012 * toddler + .006 * b.r) * (b.h / 1700) * own(48, .15), lean: (r.lean + (heavy ? -2.5 : 0) + 2.5 * old - 1.2 * t.pride) * RAD, hip: r.hip * (1 + .25 * me.fem) * own(49, .15) * RAD * Math.min(1.2, hot), roll: r.roll * (1 + .35 * me.fem - .2 * old) * own(50, .15) * RAD,
    twist: r.twist * loose * own(51, .15) * RAD, arm: r.arm * loose * (1 - .3 * old) * own(52, .16) * RAD * Math.min(1.15, hot), elbow: (r.elbow + 8 * old + 22 * toddler * (1 - running)) * RAD * own(53, .15), bounce: running ? .042 * k * own(54, .15) : 0, stoop: (r.stoop + 6 * old + 6 * tired) * RAD, run: running, cross: (.18 + .2 * luck(55)) * (1 - toddler),
  };
  return { m, s: tidy(s) };
}
const tidy = (s: Style): Style => { s.lean = clamp(s.lean, -.12, .3); s.stoop = clamp(s.stoop, 0, .4); return s; };
export { mix };
