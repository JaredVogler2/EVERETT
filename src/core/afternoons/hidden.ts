// Somebody else's evening, with the names taken off. It is the same evening, on
// the same rules, and the only thing that has changed is what you know.
import { evening, SIX_PM, type EveningNumbers, type Pilot, type Runner } from '../evening.ts';
export const LONGEST = 5;
export interface Dots { /** Where each lot of dots had got to when it was all over. */ three: boolean; six: number; one: boolean; /** The minute it left. */ left: number; /** What the screen says about it: only ever this. */ late: number; /** And what it doesn't say. */ stood: number }
/** The bus holds this many minutes past its time, whatever the boat did. */
export function dots(boat: Pilot, coin: Runner, hold: number, n: EveningNumbers): Dots {
  const f = evening({ pilot: boat, runner: coin, driver: hold ? 'hold' : 'leave' }, { ...n, busHold: hold }), three = f.three === 3;
  return { three, six: f.six, one: f.ari, left: f.busLeft - SIX_PM, late: f.busLeft - SIX_PM - n.busReady, stood: (three ? 0 : 3) + (6 - f.six) + (f.ari ? 0 : 1) };
}
/** What there is to see at each minute, for as long as the doors are open: how much of the road he has behind him, and how much of the way up from the boat the six of them have. One is at the step, and on. */
export interface Door { minute: number; one: number; six: number }
export function doors(boat: Pilot, coin: Runner, n: EveningNumbers): Door[] {
  const all = waits(boat, coin, n), way = (on: (d: Dots) => boolean, already: number) => { const first = all.findIndex(on), end = first < 0 ? all.length : first; return (m: number) => first >= 0 && m >= first ? 1 : (m + already) / (end + already); }, one = way(d => d.one, 1), six = way(d => d.six > 0, 2);
  return all.map((_, minute) => ({ minute, one: one(minute), six: six(minute) }));
}
/** Every wait there is, side by side. */
export const waits = (boat: Pilot, coin: Runner, n: EveningNumbers): Dots[] => Array.from({ length: LONGEST + 1 }, (_, k) => dots(boat, coin, k, n));
