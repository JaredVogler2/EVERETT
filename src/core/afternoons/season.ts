// Three dispatchers, twenty-six weeks. Two of them have a bus to spare, and every
// other week one of the two has to take a bus off the road to be looked at. The
// third has one old bus, and it breaks. Who lends to whom is the bargain, and the
// bargain is all there is to change.
import { chance, roll } from '../dice.ts';
export const DISTRICTS = ['landing', 'rise', 'marsh'] as const;
export type District = typeof DISTRICTS[number];
export type Bargain = /** You help whoever has helped you. */ 'favors' | /** Whoever has waited longest gets it. */ 'longest' | /** Names in a hat. */ 'hat' | /** Ask who can wait. */ 'wait';
export const WEEKS = 26, RIDERS: Record<District, number> = { landing: 22, rise: 18, marsh: 11 };
/** One of the eleven opens the kitchen at the works. */
export const DINNERS = 46;
const DUE = 60, BREAKS = 42, /** A bus can go this many weeks past its day before it stops by itself. */ PATIENCE = 3;
export interface Season {
  /** Weeks each of them left people standing. */
  missed: Record<District, number>; lent: number; /** Weeks a bus stood in a shed being kept for a friend while somebody else was asking. */ kept: number;
  /** Everybody who stood at a stop, and everybody who stood in front of a shut hatch. */ stood: number; hungry: number; /** The longest run of bad weeks anybody had. */ worst: { who: District; weeks: number }; log: { week: number; asked: District[]; got: District[] }[];
}
export function season(bargain: Bargain, seed: number, weeks = WEEKS): Season {
  const zero = () => ({ landing: 0, rise: 0, marsh: 0 }), missed = zero(), since = zero(), run = zero(), due: Record<'landing' | 'rise', number> = { landing: 0, rise: 0 }, log: Season['log'] = [];
  let lent = 0, kept = 0, worst: Season['worst'] = { who: 'landing', weeks: 0 };
  for (let w = 0; w < weeks; w++) {
    // It is one neighbor's week and then the other's.
    const turn = w % 2 ? 'rise' : 'landing'; if (chance(DUE, 100, seed, 'due', w)) due[turn] ||= 1;
    const broke = chance(BREAKS, 100, seed, 'breaks', w), wants: District[] = []; if (due[turn]) wants.push(turn); else { const other = turn === 'rise' ? 'landing' : 'rise'; if (due[other]) wants.push(other); } if (broke) wants.push('marsh');
    // While one of them has a bus in pieces, only the other has one to lend.
    let to: District | undefined; const mine = wants.find(d => d !== 'marsh') as 'landing' | 'rise' | undefined;
    if (wants.length) {
      if (bargain === 'favors') to = mine; else if (wants.length === 1) to = wants[0]; else if (bargain === 'wait') to = due[mine!] < PATIENCE ? 'marsh' : mine; else if (bargain === 'longest') to = [...wants].sort((a, b) => since[b] - since[a])[0]; else to = wants[roll(wants.length, seed, 'hat', w)];
      if (to) lent++; else if (bargain === 'favors') kept++;
    }
    for (const d of DISTRICTS) {
      if (!wants.includes(d)) { if (d !== 'marsh' && due[d]) due[d]++; continue; }
      if (d === to) { since[d] = 0; run[d] = 0; if (d !== 'marsh') due[d] = 0; continue; }
      since[d]++; if (d !== 'marsh' && bargain === 'wait') { due[d]++; continue; }
      if (d !== 'marsh') due[d] = 0; missed[d]++; run[d]++; if (run[d] > worst.weeks) worst = { who: d, weeks: run[d] };
    }
    log.push({ week: w, asked: wants, got: to ? [to] : [] });
  }
  return { missed, lent, kept, stood: DISTRICTS.reduce((n, d) => n + missed[d] * RIDERS[d], 0), hungry: missed.marsh * DINNERS, worst, log };
}
