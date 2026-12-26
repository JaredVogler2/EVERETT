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
export interface Lift { said: number; /** What was really on the bar. */ was: number; up: boolean }
const lift = (said: number, can: number, honest = false): Lift => { const was = said - (honest ? 0 : MEET.short); return { said, was, up: was <= can }; };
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
