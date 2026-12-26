// Seven states a person can be in, told by the brows, the lids, the mouth and
// the whole of the body, so that they can be read from three meters away before
// anybody speaks. A mood arrives as two or four numbers, or by name; it leaves
// here as amounts, which ease in and out and may be mixed.
import { clamp } from './rig.ts';
import type { Feel } from './types.ts';

export const FEELS: readonly Feel[] = ['tired', 'worried', 'glad', 'angry', 'grieving', 'embarrassed', 'amused'];
export interface Mood { ease: number; joy: number; tired: number; wary: number; feel: Feel | null; much: number }

/** Movements of the face: name (both sides, where there are two), how far, and how much more of it on one side. */
type Part = readonly [string, number, number?];
export const FACE: readonly (readonly Part[])[] = [
  /* tired */ [['eyeBlink', .30], ['browInnerUp', .30], ['browOuterUp', .18], ['mouthFrown', .30], ['jawOpen', .10], ['mouthShrugLower', .08], ['eyeSquint', .10]],
  /* worried */ [['browInnerUp', 1.45], ['browDown', .30], ['eyeWide', .30], ['mouthPress', .30], ['mouthStretch', .42], ['mouthFrown', .34], ['mouthRollLower', .20]],
  /* glad */ [['mouthSmile', .86, .06], ['cheekSquint', .70], ['eyeSquint', .24], ['browOuterUp', .34], ['browInnerUp', .14], ['mouthUpperUp', .26], ['jawOpen', .09]],
  /* angry */ [['browDown', 1.4], ['noseSneer', .50], ['eyeSquint', .46], ['eyeWide', .34], ['mouthPress', .80], ['mouthFrown', .42], ['jawForward', .40], ['mouthShrugLower', .30]],
  /* grieving */ [['browInnerUp', 1.4], ['browDown', .30], ['eyeBlink', .34], ['eyeSquint', .50], ['mouthFrown', .95], ['mouthShrugLower', .60], ['mouthStretch', .26], ['cheekSquint', .22]],
  /* embarrassed */ [['mouthSmile', .42, .50], ['mouthPress', .62], ['mouthDimple', .40, .40], ['browInnerUp', .9], ['browOuterUp', .30], ['eyeSquint', .20], ['mouthRollLower', .36], ['eyeBlink', .12]],
  /* amused */ [['mouthSmile', .56, .36], ['cheekSquint', .52], ['eyeSquint', .46], ['browOuterUp', .60, .85], ['browDown', .22, -.9], ['mouthDimple', .50, .34], ['mouthPress', .30]],
];
/** The body: back rounded, leaning forward, head bowed, tilted, turned away, shoulders up, shoulders forward, hip out to one side. Radians, but for the last. */
export const BEARING: readonly (readonly number[])[] = [
  /* tired */ [.24, -.05, .22, .05, 0, -.13, .14, .35], /* worried */ [.09, .05, .03, .07, .05, .16, .16, 0], /* glad */ [-.10, -.02, -.07, .07, 0, .02, -.14, .25], /* angry */ [.02, .11, .11, 0, 0, .10, -.05, -.4],
  /* grieving */ [.30, -.06, .34, .07, .05, .04, .27, -.2], /* embarrassed */ [.11, -.03, .18, .17, .20, .14, .16, .2], /* amused */ [-.07, -.05, -.05, .13, 0, .03, -.07, .6],
];
/** The rest of it, each as a share of the usual: seconds a turn takes, speed of the head, breaths a minute, how deep, blinks, shifting about, looking away, how far down they look (radians), swing of the arms, length of a blink. */
const PACE: readonly (readonly number[])[] = [
  /* tired */ [1.4, .66, .82, 1.9, 1.5, 1.2, .7, .17, .70, 1.7], /* worried */ [.85, 1.25, 1.4, 1.5, 1.7, 2.0, 1.6, .03, .85, .9], /* glad */ [.9, 1.15, 1.05, 1.2, 1, 1.3, .5, 0, 1.25, 1], /* angry */ [.62, 1.6, 1.3, 2.8, .45, .5, .10, 0, 1.25, .8],
  /* grieving */ [1.6, .5, .78, 2.4, 1.2, .5, 2.2, .36, .45, 1.5], /* embarrassed */ [1.1, 1, 1.15, 1.1, 1.8, 1.9, 3.0, .27, .75, 1], /* amused */ [1, 1.1, 1.1, 1.4, 1, 1.2, .6, 0, 1.1, 1],
];
export const TURNING = 0, HEAD = 1, BREATH = 2, DEEP = 3, BLINKS = 4, SHIFTS = 5, AWAY = 6, DOWN = 7, SWING = 8, SLOW = 9;
/** Where hands go that nobody has asked for anything: at the sides, clasped in front, behind, in both pockets, in one, holding the other elbow, thumb in the belt, fists, arms round oneself. */
export const HANDS: readonly (readonly number[])[] = [
  /* tired */ [1.6, .3, 0, 1.6, .5, .3, 0, 0, 0], /* worried */ [0, 2.4, 0, 0, 0, 1.6, 0, 0, .6], /* glad */ [1.6, .3, .8, 0, .6, 0, .8, 0, 0], /* angry */ [.2, 0, 0, 0, 0, 0, .3, 3, 0], /* grieving */ [.3, .8, 0, 0, 0, .7, 0, 0, 2.4], /* embarrassed */ [0, 1.3, .8, 0, .9, 1.3, 0, 0, 0], /* amused */ [.4, 0, .2, 1, 1, 0, 1.2, 0, 0],
];
/** The small things those hands do instead of nothing. */
export const FIDGETS: readonly (readonly string[])[] = [['i.sigh', 'i.neck', 'i.nose', 'i.roll'], ['i.nails', 'i.look', 'i.cuff', 'i.neck', 'i.hair'], ['i.heel', 'i.hair', 'i.stretch', 'i.look'], ['i.look', 'i.sigh'], ['i.sigh', 'i.nose'], ['i.neck', 'i.ear', 'i.hair', 'i.cuff'], ['i.chin', 'i.heel', 'i.look']];

/** Which way each of them lies, by ease and joy. The weary have an axis of their own. */
const WAY: readonly (readonly [number, number] | null)[] = [null, [-.96, -.05], [.42, .91], [-.80, -.60], [-.12, -.99], [-.72, .69], [.93, .36]];

export class Heart {
  /** How much of each there is just now. */ readonly w = new Float64Array(7); /** the strongest of them */ most = 0; private to = new Float64Array(7);
  /** What the mood comes to. More than one may be true. */
  aim(m: Mood): void {
    const to = this.to; to.fill(0); if (m.feel) { const i = FEELS.indexOf(m.feel); if (i >= 0) { to[i] = clamp(m.much, 0, 1); return; } }
    const e = m.ease - 0.75 * Math.max(0, m.wary), j = m.joy, r = Math.min(1, Math.sqrt(e * e + j * j)); if (r > 0.05) { let s = 0; for (let i = 0; i < 7; i++) { const a = WAY[i]; if (!a) continue; const d = Math.max(0, (e * a[0] + j * a[1]) / Math.max(r, Math.sqrt(e * e + j * j))) ** 9; to[i] = d; s += d; } if (s > 0) for (let i = 0; i < 7; i++) to[i] *= r * Math.min(1, r * 1.5) / s; }
    to[0] = clamp(m.tired, 0, 1); for (let i = 1; i < 7; i++) to[i] *= 1 - 0.35 * to[0];
  }
  tick(dt: number, snap = false): void { const k = snap ? 1 : 1 - Math.exp(-dt * 1.9); this.most = 0; for (let i = 0; i < 7; i++) { this.w[i] += (this.to[i] - this.w[i]) * k; if (this.w[i] > this.most) this.most = this.w[i]; } }
  copy(o: Heart): void { this.w.set(o.w); this.to.set(o.to); this.most = o.most; }
  /** One of the paces, as things are. */
  pace(which: number): number { let x = which === DOWN ? 0 : 1; for (let i = 0; i < 7; i++) x += this.w[i] * (PACE[i][which] - (which === DOWN ? 0 : 1)); return Math.max(0, x); }
  bearing(which: number): number { let x = 0; for (let i = 0; i < 7; i++) x += this.w[i] * BEARING[i][which]; return x; }
  /** One of them, by chance and by how strong it is; -1 for none. u is 0..1. */
  pick(u: number): number { let s = 0; for (const x of this.w) s += x; if (s < 0.3) return -1; let a = u * Math.max(s, 1); for (let i = 0; i < 7; i++) { a -= this.w[i]; if (a <= 0) return i; } return -1; }
}
