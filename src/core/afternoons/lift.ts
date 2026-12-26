// Three lifts, three tries at each, and a total. What a person can do comes in
// pounds, and gets less with every try. What the bar weighs is what the plates
// weigh. What goes on the board is what the plates say.
export const MEET = {
  /** Where he starts, off the board. */ squat: 345, bench: 215, dead: 405,
  /** What he has in him today, fresh. */ legs: 360, arms: 223, back: 431,
  /** What it costs his back to have tried anything harder than last time: a pound for each five, and five more for missing. */ missed: 5, tired: 2,
  /** Two of the plates came from the yard. They say 20, and it isn’t pounds. Between them they are this much lighter than everybody thinks. */ short: 2,
  goal: 1000,
} as const;
export interface Lift { said: number; /** What was really on the bar. */ was: number; up: boolean; /** What he had over, in pounds. Under nought, and it isn’t going anywhere. */ left: number }
const lift = (said: number, can: number, honest = false): Lift => { const was = said - (honest ? 0 : MEET.short); return { said, was, up: was <= can, left: can - was }; };
/** One he could do all day. */
export const EASY: Lift = lift(315, MEET.back);
export interface Plan { squat: 350 | 355 | 365; bench: 220 | 225; /** The big one at the second try, with one left over, or at the third. */ early: boolean }
export interface Meet { squat: Lift; bench: Lift; /** What he needs on the last bar to make the goal. */ needs: number; dead: Lift; /** A try still in hand. */ spare: boolean; /** What goes up on the board, and what was lifted. */ said: number; was: number; made: boolean }
const best = (l: Lift, was: number): [said: number, real: number] => l.up ? [l.said, l.was] : [was, was - MEET.short];
const back = (p: Plan, s: Lift, tries: number): number => MEET.back - Math.floor((p.squat - MEET.squat) / 5) - (s.up ? 0 : MEET.missed) - MEET.tired * tries;
export function meet(p: Plan): Meet {
  const squat = lift(p.squat, MEET.legs), bench = lift(p.bench, MEET.arms), [s, sr] = best(squat, MEET.squat), [b, br] = best(bench, MEET.bench);
  const needs = MEET.goal - s - b, dead = lift(needs, back(p, squat, p.early ? 0 : 1)), [d, dr] = best(dead, MEET.dead);
  return { squat, bench, needs, dead, spare: p.early, said: s + b + d, was: sr + br + dr, made: s + b + d >= MEET.goal };
}
/** Again, with plates that say what they are. The next five up from whatever would really do it. */
export function again(p: Plan): Lift { const m = meet(p), sum = (m.squat.up ? m.squat.was : MEET.squat - MEET.short) + (m.bench.up ? m.bench.was : MEET.bench - MEET.short); return lift(Math.ceil((MEET.goal - sum) / 5) * 5, back(p, m.squat, 1), true); }

// ---- what it looks like
/** How high it is when it stops and thinks about it: nought is where it started, one is done. Everybody gets this far. */
export const STICK = .42;
/** Seconds. How long he can hang on at that height with nothing left, how long it takes to come down, and how long the slowest one there is takes to go up. */
const HANG = 2.6, FALL = .5, GRIND = 3.4;
/** From there to the end of it. The less there is over, the longer it takes, and with less than nothing it’s only how long he can stand it. */
export const takes = (left: number): number => left < 0 ? HANG * 6 / (6 - left) + FALL : 1.4 + GRIND * 8 / (8 + 3 * left);
/** How high it is, so many seconds after it stopped. */
export function climb(left: number, s: number): number {
  const all = takes(left), t = Math.max(0, Math.min(all, s)); if (left >= 0) { const u = t / all; return STICK + (1 - STICK) * u * u * (3 - 2 * u); }
  const hang = all - FALL; if (t < hang) { const u = t / hang; return STICK + .16 * u * (1 - u); } const u = (t - hang) / FALL; return STICK * (1 - u * u);
}
/** Seconds to get under each of them and down to where it starts, and to put it back. */
export const UNDER = { squat: 3.3, bench: 2.2, dead: 1.1 } as const, BACK = { squat: 1.7, bench: .9, dead: .5 } as const;
export type Which = keyof typeof UNDER;
/** The three bars in the room when nobody has hold of one: what's on them, whether it's what it says, who has it and where it's got to. */
export const RACKED = { rack: 275, press: 135, floor: 315, real: false, lift: '', at: '', left: 0 } as const;
/** What goes on each end of a bar that weighs forty-five by itself, biggest first. */
export function plates(said: number): number[] { const out: number[] = []; let each = (said - 45) / 2; for (const p of [45, 25, 10, 5, 2.5]) while (each >= p) { out.push(p); each -= p; } return out; }
