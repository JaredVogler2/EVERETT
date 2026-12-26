// The list of everything that can happen once. How it is made is elsewhere;
// here is how loud it is next to the others, how far it carries, and how many
// ways it has of happening, so that a page is always quieter than a bell.
import { word } from '../core/dice.ts';
import { clamp, db, Dice, peak, RATE, scale, tidy, type Clip, type Sig } from './dsp.ts';
import { heard } from './measure.ts';
import * as body from './cues/bodies.ts';
import * as hand from './cues/handled.ts';
import type { Asked, Ground, Maker } from './cues/maker.ts';
import * as hit from './cues/struck.ts';
import * as yard from './cues/yard.ts';
import type { Cue } from './types.ts';

export interface Recipe {
  make: Maker;
  /** Loudest eighth of a second at arm's length, struck in the ordinary way. LUFS. */
  loud: number;
  /** Metres you can step back before it starts to fall away. */
  reach: number;
  /** Different performances kept ready. */
  takes: number;
  /** What is left of the top when it is barely touched, Hz. */
  soft: number;
  /** Cents of wander from one to the next. */
  loose: number;
  /** dB the beds and the band step back, because somebody needs to hear this. */
  hush?: number;
  /** Most of these at once before the oldest is let go. */
  most?: number;
  /** Changes with what is underfoot. */
  ground?: boolean;
  /** Has a barely-touched version of its own. */
  gentle?: boolean;
  /** People doing it when nobody says how many. */
  crowd?: number;
  /** The other string. */
  pair?: Maker;
  /** There is only one of it. Struck again, it forgets what it was saying. */
  one?: boolean;
  /** Seconds the hush lasts after the last blow. */
  hold?: number;
}
const r = (make: Maker, loud: number, reach: number, takes: number, soft: number, loose: number, more: Partial<Recipe> = {}): Recipe => ({ make, loud, reach, takes, soft, loose, ...more });

export const CUES: Record<Cue, Recipe> = {
  // The family
  bell: r(hit.bell, -18.6, 34, 3, 1500, 3, { hush: 5, most: 5 }),
  pianoNote: r(hit.pianoNote, -20, 5, 2, 620, 0, { hush: 3, most: 6, pair: hit.pianoAbove, one: true, hold: 2.5 }),
  wrenchRail: r(hit.wrenchRail, -20, 9, 4, 1300, 4, { hush: 4, most: 6 }),
  knock: r(hit.knock, -26, 4, 5, 620, 22, { hush: 6 }),
  peck: r(hit.peck, -28, 2.2, 5, 1500, 18, { hush: 6 }),
  drum: r(hit.drumCue, -22.5, 6, 5, 520, 8, { hush: 3 }),
  drumRim: r(hit.drumRim, -24, 5, 4, 1500, 8, { hush: 3 }),
  tuningFork: r(hit.tuningFork, -28, 2.2, 2, 1100, 0, { hush: 5, most: 2, one: true, hold: 3 }),
  // Struck, and not related
  crossingBell: r(hit.crossingBell, -20, 14, 3, 1500, 4, { hush: 3, most: 4 }),
  phone: r(hit.phone, -20, 5, 2, 1800, 3, { hush: 5, most: 2 }),
  pianoRoll: r(hit.pianoRoll, -20.5, 6, 1, 620, 0, { hush: 3, most: 2, pair: hit.pianoRollAbove }),
  pianoDamp: r(hit.pianoDamp, -31, 3, 2, 500, 10),
  token: r(hit.token, -27, 2.2, 3, 2600, 8, { hush: 4 }),
  tokenPass: r(hit.tokenPass, -35, 1.6, 3, 1600, 14, { hush: 4 }),
  spoons: r(hit.spoons, -27, 2.6, 3, 2400, 16, { hush: 5, gentle: true, most: 2 }),
  plates: r(hit.plates, -26, 3, 4, 2000, 30),
  hammer: r(hit.hammer, -24, 9, 4, 1300, 14, { most: 5 }),
  coupling: r(hit.coupling, -20, 20, 2, 700, 14, { hush: 2, most: 2 }),
  // In the hand
  paper: r(hand.paper, -35, 1.6, 3, 1800, 40),
  page: r(hand.page, -33.5, 1.6, 4, 1500, 50),
  pencil: r(hand.pencil, -37, 1.4, 3, 1700, 50),
  latch: r(hand.latch, -29, 2.4, 3, 1300, 20),
  peg: r(hand.peg, -28.5, 2, 4, 900, 24),
  crank: r(hand.crank, -29, 2, 3, 1500, 20),
  winding: r(hand.winding, -31, 1.8, 3, 1900, 14),
  flap: r(hand.flap, -31, 2, 3, 1300, 40),
  match: r(hand.match, -29, 1.8, 3, 2100, 40),
  lantern: r(hand.lantern, -32, 2, 3, 1600, 14),
  kettle: r(hand.kettle, -29, 2.6, 2, 1500, 20, { most: 1 }),
  switch: r(hand.switchCue, -32, 1.8, 4, 1500, 20),
  tick: r(hand.tick, -36, 1.4, 4, 1300, 6, { gentle: true }),
  soft: r(hand.soft, -34, 2, 2, 420, 0),
  typing: r(hand.typing, -31, 2, 3, 1500, 16, { most: 2 }),
  chair: r(hand.chair, -25, 3, 4, 900, 26),
  rope: r(hand.rope, -27, 3, 3, 1000, 40),
  bellRope: r(hand.bellRope, -28, 2, 3, 1200, 26),
  clap: r(hand.clap, -24, 7, 2, 900, 24, { crowd: 26, most: 8 }),
  // Bodies
  step: r(body.step, -30, 2.2, 6, 520, 60, { ground: true, most: 8 }),
  stepRun: r(body.stepRun, -26, 3.4, 6, 700, 60, { ground: true, most: 8, hush: 3 }),
  breath: r(body.breath, -34, 1.6, 4, 1500, 30, { hush: 3, most: 2 }),
  laugh: r(body.laugh, -32, 2.2, 5, 1100, 40, { most: 3 }),
  sigh: r(body.sigh, -35, 1.8, 4, 1200, 40, { most: 2 }),
  cough: r(body.cough, -28, 3, 4, 900, 60, { most: 2 }),
  gull: r(body.gull, -25, 16, 4, 1600, 90, { most: 3 }),
  heronCall: r(body.heronCall, -24, 12, 3, 1200, 40, { most: 2 }),
  // Large things
  horn: r(yard.horn, -17, 40, 1, 700, 0, { hush: 6, most: 1, hold: 2.4 }),
  whistle: r(yard.whistle, -17.5, 40, 1, 1100, 0, { hush: 4, most: 1, hold: 2.6 }),
  doorWood: r(yard.doorWood, -24.5, 3.4, 3, 700, 26),
  doorIron: r(yard.doorIron, -20.5, 12, 2, 700, 18, { most: 2 }),
  doorBus: r(yard.doorBus, -24, 5, 2, 1000, 14, { most: 2 }),
  airbrake: r(yard.airbrake, -22, 9, 2, 1300, 20, { most: 2 }),
  gangway: r(yard.gangway, -22.5, 7, 3, 800, 22, { most: 2 }),
  splash: r(yard.splash, -22, 5, 3, 1000, 60, { most: 3 }),
  radioIn: r(yard.radioIn, -27, 2.6, 3, 1500, 10, { hush: 6, most: 2 }),
  radioOut: r(yard.radioOut, -29, 2.6, 3, 1500, 10, { most: 2 }),
  copier: r(yard.copier, -27, 3, 2, 1200, 8, { most: 1 }),
  drill: r(yard.drill, -22, 9, 3, 1500, 34, { most: 2 }),
  press: r(yard.pressCue, -23.5, 9, 2, 500, 16, { most: 2 }),
  saw: r(yard.saw, -24, 6, 3, 1500, 40, { most: 2 }),
  undertow: r(yard.undertow, -20.5, 1e6, 1, 900, 0, { hush: 12, most: 1, hold: 4.5 }),
};

/** Loudest sample a cue may have when it is played in the ordinary way. Struck as hard as it goes it lands just under -3 dBFS. */
export const CEILING = -7.25;
/** The change in level that goes with how hard it is struck. 0 dB in the ordinary way. */
export const blow = (force: number): number => db(4.05 - 16 * Math.pow(1 - clamp(force, 0, 1), 1.5));
/** And in brightness. Slow, soft contact cannot move the high notes. */
export const edge = (soft: number, force: number): number => soft * Math.pow(22000 / soft, Math.pow(clamp(force, 0, 1), 0.7));

export interface Take { cue: Cue; take: number; ground: Ground; gentle: boolean; crowd: number; second: boolean }
/** What to call one performance, so that it is only ever worked out once. */
export const nameOf = (t: Take): string => `${t.cue}/${t.take}${CUES[t.cue].ground ? '/' + t.ground : ''}${t.gentle ? '/gentle' : ''}${t.crowd > 1 ? '/' + t.crowd : ''}${t.second ? '/b' : ''}`;
export function perform(t: Take): Clip {
  const c = CUES[t.cue], seed = word(`${t.cue}/${t.take}${c.ground ? '/' + t.ground : ''}`), asked: Asked = { ground: t.ground, gentle: t.gentle, crowd: t.crowd };
  const x = tidy(c.make(new Dice(seed), asked)); let k = db(c.loud - heard([x]) - uneven(t.take)); const p = peak(x) * k, top = db(CEILING); if (p > top) k *= top / p;
  // The second string is balanced against the first and not against the world.
  if (t.second && c.pair) return { l: over(scale(tidy(c.pair(new Dice(seed), asked)), k)), rate: RATE };
  return { l: over(scale(x, k)), rate: RATE };
}
/** When it is 72 dB down it is over, whatever the drawing says. */
function over(x: Sig): Sig { const p = peak(x) * db(-72), last = 960; let n = x.length; while (n > last && Math.abs(x[n - 1]) < p) n--; if (n + last >= x.length) return x; const y = x.slice(0, n + last); for (let i = 0; i < last; i++) y[y.length - 1 - i] *= i / last; return y; }
/** Nobody hits a thing twice as hard as they did the first time, or exactly as hard. dB under the best of them. */
export const uneven = (take: number): number => 1.5 * (take * 0.618034 % 1);
/** Applause is a crowd unless it is keeping time. */
export const usual = (cue: Cue): number => CUES[cue].crowd ?? 1;
