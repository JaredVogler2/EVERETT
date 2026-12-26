// Whose face it is. The words that describe somebody (who.ts) are turned into
// the features a real skull has, and into how much sinew, softness and which
// grandparents. None of it changes with the years: only their age does. That is
// why somebody met at eight can be known again at forty-two.
import { KIN, castId, type Look } from '../../core/cast.ts';
import { clamp, mix, ramp } from './rig.ts';
import type { Shape } from './mold.ts';
import type { Cut } from './face.ts';
import { cutOf, softOf, type Who } from './who.ts';

type Three = readonly [african: number, asian: number, caucasian: number];
/** Where a face comes from, for the thirty-eight. */
const FROM: Record<number, Three> = {
  1: [.15, .10, .75], 2: [.30, .10, .60], 3: [0, .10, .90], 4: [.10, .15, .75], 5: [.20, .25, .55], 6: [.10, .15, .75], 7: [.10, .15, .75], 8: [1, 0, 0], 9: [.85, 0, .15], 10: [0, .05, .95], 11: [0, 0, 1], 12: [.75, .05, .20], 13: [.35, .20, .45], 14: [.05, .20, .75], 15: [0, 0, 1], 16: [0, 0, 1], 17: [.95, 0, .05], 18: [.15, .20, .65], 19: [0, 0, 1], 20: [.05, .15, .80],
  21: [.55, .10, .35], 22: [0, 0, 1], 23: [.90, 0, .10], 24: [1, 0, 0], 25: [.15, .35, .50], 26: [0, .05, .95], 27: [0, .10, .90], 28: [1, 0, 0], 29: [.80, .05, .15], 30: [.20, .25, .55], 31: [.40, .15, .45], 32: [.20, .25, .55], 33: [0, 0, 1], 34: [0, .05, .95], 35: [0, .95, .05], 36: [.05, .10, .85], 37: [.15, .15, .70], 38: [1, 0, 0],
};
/** What the words do not say. Added after looking at each of them. */
const TOUCH: Record<number, Record<string, number>> = {};

type Mix = Record<string, number>;
/** What every child has, whoever they take after: a short soft nose, not much of a chin yet, thin lips in a small mouth, a round brow with no ridge on it, and a neck like a stalk. */
const CHILD: Mix = { 'nose-scale-vert': -.18, 'nose-scale-depth': -.15, 'nose-base': .12, 'chin-prominent': -.12, 'chin-bones': -.25, 'chin-width': -.25, 'mouth-scale-horiz': -.15, 'mouth-upperlip-volume': -.38, 'mouth-lowerlip-volume': -.32, 'eyebrows-out': -.35, 'eyebrows-trans': -.22, 'neck-scale-horiz': -.38, 'neck-scale-depth': -.32, 'eye-scale': .25 };
/** Ears and the set of the eyes are there from the start. The rest of a face comes with the years. */
const EARLY = /^(ear|eye-|asym)/;
const add = (o: Mix, k: string, x: number) => { o[k] = (o[k] ?? 0) + x; };
/** A word to the bones it is about. x runs -1..1. */
const WORD: Record<string, (o: Mix, x: number) => void> = {
  nose: (o, x) => { add(o, 'nose-scale-horiz', x * .35); add(o, 'nose-scale-vert', x * .25); add(o, 'nose-scale-depth', x * .5); add(o, 'nose-volume', x * .45); },
  long: (o, x) => { add(o, 'nose-scale-vert', x * .55); add(o, 'nose-point', x * -.3); add(o, 'nose-scale-depth', x * .25); },
  hump: (o, x) => { if (x > 0) { add(o, 'nose-hump', x * .85); add(o, 'nose-curve', x * .25); } else add(o, 'nose-curve', x * .8); },
  tip: (o, x) => { add(o, 'nose-point', x * .65); add(o, 'nose-base', x * .3); add(o, 'nose-nostrils-angle', x * .25); },
  wings: (o, x) => { add(o, 'nose-nostrils-width', x * .6); add(o, 'nose-flaring', x * .3); add(o, 'nose-width3', x * .45); add(o, 'nose-width2', x * .3); },
  jaw: (o, x) => { add(o, 'chin-bones', x * .6); add(o, 'chin-width', x * .3); if (x > 0) add(o, 'head-square', x * .5); else add(o, 'head-triangular', x * .45); },
  chin: (o, x) => { add(o, 'chin-prominent', x * .6); add(o, 'chin-height', x * .4); add(o, 'chin-prognathism', x * .2); },
  face: (o, x) => { add(o, 'head-scale-vert', x * .35); add(o, 'head-scale-horiz', x * -.3); if (x > 0) add(o, 'head-rectangular', x * .3); else add(o, 'head-round', -x * .5); },
  cheek: (o, x) => { add(o, 'cheek-volume', x * .8); add(o, 'head-fat', x * (x > 0 ? .45 : .3)); if (x > .3) add(o, 'head-round', (x - .3) * .5); },
  bone: (o, x) => { add(o, 'cheek-bones', x * .8); add(o, 'cheek-inner', x * -.35); },
  ridge: (o, x) => { add(o, 'eyebrows-out', x * .75); add(o, 'forehead-nubian', x * -.2); },
  skull: (o, x) => { add(o, 'head-back-scale-depth', x * .5); add(o, 'head-scale-horiz', x * .2); },
  brow: (o, x) => { add(o, 'eyebrows-out', x * .15); },
  arch: (o, x) => { add(o, 'eyebrows-trans', x * .4); },
  tilt: (o, x) => { add(o, 'eyebrows-angle', x * -.5); },
  eyes: (o, x) => { add(o, 'eye-scale', x * .6); add(o, 'eye-height2', x * .3); },
  gap: (o, x) => { add(o, 'eye-trans', x * .7); },
  slant: (o, x) => { add(o, 'eye-corner2', x * .7); add(o, 'eye-corner1', x * -.2); },
  lid: (o, x) => { add(o, 'eye-eyefold', x * -.7); add(o, 'eye-height2', x * -.35); },
  bags: (o, x) => { add(o, 'eye-bag', x * .8); },
  mouth: (o, x) => { add(o, 'mouth-scale-horiz', x * .7); },
  lips: (o, x) => { add(o, 'mouth-upperlip-volume', x * .55); add(o, 'mouth-lowerlip-volume', x * .55); add(o, 'mouth-upperlip-height', x * .35); add(o, 'mouth-lowerlip-height', x * .35); },
  smile: (o, x) => { add(o, 'mouth-angles', x * .5); },
  ears: (o, x) => { add(o, 'ear-scale', x * .7); },
  jug: (o, x) => { add(o, 'ear-wing', x * .8); },
  lines: (o, x) => { add(o, 'head-age', x * .35); },
  rose: () => {},
};
/** A person's own set of features, before any age. */
function carve(id: number, cut: Cut, odd: Who['odd']): Mix {
  const o: Mix = {}; for (const [w, x] of Object.entries(cut)) if (x) WORD[w]?.(o, x);
  add(o, 'asym-jaw-1', odd[0] * .5); add(o, 'asym-eye-3', odd[1] * .4); add(o, 'asym-mouth-1', odd[2] * .5); add(o, 'asym-brown-1', odd[3] * .5); add(o, 'asym-nose-1', (odd[0] - odd[2]) * .3);
  const t = TOUCH[id]; if (t) for (const [k, x] of Object.entries(t)) add(o, k, x); return o;
}
const PARENTS = new Map<number, number[]>(); for (const k of KIN) if (k.kind === 'parent') { const c = castId(k.b); PARENTS.set(c, [...PARENTS.get(c) ?? [], castId(k.a)]); }
const NONE: Who['odd'] = [0, 0, 0, 0];

/** Grandparents by the look of the skin alone, for people nobody has written down. */
function stock(look: Look, rnd: (n: number) => number): Three {
  const r = (look.skin >> 16 & 255) / 255, g = (look.skin >> 8 & 255) / 255, b = (look.skin & 255) / 255, l = r * .3 + g * .59 + b * .11, dark = clamp((.62 - l) / .26, 0, 1), a = rnd(310), c = rnd(311), mid = 1 - Math.abs(dark * 2 - 1);
  const af = clamp(dark * dark * 1.05 + (a - .5) * .5 * mid, 0, 1), as = (c < .16 ? .9 : c < .5 ? .3 * c : .05) * (1 - af) * (dark < .75 ? 1 : .3); return [af, as, Math.max(.02, 1 - af - as)];
}

/** The whole of somebody at an age. */
export function shapeOf(look: Look, age: number, who: Who): Shape {
  const kid = clamp((12 - age) / 6, 0, 1), young = 1 - ramp(6, 17, age), from = FROM[who.id] ?? stock(look, who.rnd), own = carve(who.id, who.face, who.odd), kin = who.id ? PARENTS.get(who.id) : undefined, f: Mix = {};
  for (const [n, x] of Object.entries(own)) f[n] = x * (kin ? .72 : 1);
  if (kin) for (const p of kin) for (const [n, x] of Object.entries(carve(p, cutOf(p), NONE))) add(f, n, x * .42 / kin.length * (kin.length > 1 ? 1.25 : 1));
  for (const n of Object.keys(f)) f[n] *= mix(1, EARLY.test(n) ? .72 : .34, young); if (young) for (const [n, x] of Object.entries(CHILD)) add(f, n, x * young); for (const n of Object.keys(f)) f[n] = clamp(f[n], -1, 1);
  // The mesh was drawn with a hero's shoulders. Most people have narrower ones.
  add(f, 'measure-shoulder-dist', -mix(.70, .25, who.fem) * mix(.5, 1, 1 - kid)); f['measure-shoulder-dist'] = clamp(f['measure-shoulder-dist'], -1, 1);
  const b = look.build, soft = who.round, grown = 1 - kid, muscle = .5 + ((b - .45) * (1 - soft) * 1.15 + (1 - who.fem) * .06) * grown, weight = .5 + ((b - .45) * (.35 + .9 * soft) + (soft - .35) * .25) * mix(.7, 1, grown) - .06 * clamp((age - 74) / 12, 0, 1);
  return { male: 1 - who.fem, years: age, muscle: clamp(muscle, .12, .95), weight: clamp(weight, .12, .96), african: from[0], asian: from[1], caucasian: from[2], features: f };
}
export const parentsOf = (id: number): readonly number[] => PARENTS.get(id) ?? []; void softOf;
export const fromOf = (look: Look, who: Who): Three => FROM[who.id] ?? stock(look, who.rnd);
