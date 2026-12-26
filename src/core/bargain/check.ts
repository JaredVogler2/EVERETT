// Whether two habits at the pump are an equilibrium. The word is only used here,
// and only for this: with the odds in pump.ts, weeks drawn alike and apart, each
// of them minding only their own costs, and one chance in two hundred each week
// that one of them moves away, neither could do better by more than a cent by
// doing anything else at all, starting from a clean strainer.
//
// "Anything else at all" can be checked. Once the other one's habit is fixed, all
// that matters to you is how long the strainer has been left, whose week it is,
// the forecast and the other one's mood, so the best you could do is a rule over
// those, and that can be worked out. It is given everything, including what a
// person could not see, so if even that is no better then nothing is.
//
// Sums are kept as whole thousandths of a cent, once rounded down and once
// rounded up. The truth is between the two.
import { HOUSES, ODDS, UNSETTLED, harm, leaves, looksBad, tapOf } from './pump.ts';
import type { Act, Habit, Left, Rain, Rules, Side } from './pump.ts';

/** Per 1000, that they are both still there next week. */
export const STILL_HERE = 995;
const CENT = 1000, SKY = [1000 - UNSETTLED, UNSETTLED];
interface Where { left: Left; turn: Side; unsettled: 0 | 1; moods: readonly [number, number] }
interface Leg { odds: number; to: readonly [number, number]; costs: readonly [number, number] }
interface Place { at: Where; /** what the habit does here */ usual: Act; keep: Leg[]; skip: Leg[] }

/** Everywhere the two of them could ever find themselves, whatever either does. */
function places(rules: Rules, habits: readonly [Habit, Habit]): { list: Place[]; starts: number[] } {
  const list: Place[] = [], index = new Map<number, number>(), key = (w: Where): number => w.left + 3 * (w.turn + 2 * (w.unsettled + 2 * (w.moods[0] + 8 * w.moods[1])));
  const find = (at: Where): number => {
    const k = key(at); let i = index.get(k); if (i !== undefined) return i;
    i = list.length; index.set(k, i); const place: Place = { at, usual: habits[at.turn].does(at.moods[at.turn], !!at.unsettled, rules.gauge ? at.left : null), keep: [], skip: [] }; list.push(place);
    const { turn, unsettled, moods } = at, other = 1 - turn as Side;
    for (const act of ['keep', 'skip'] as const) for (let r = 0; r < 4; r++) {
      const left = leaves(at.left, act), fell = r as Rain, tap = tapOf(left, fell), bad = looksBad(rules, left, tap), next: [number, number] = [moods[0], moods[1]], costs: [number, number] = [harm(HOUSES[0], tap), harm(HOUSES[1], tap)];
      const looked = { bad, sure: rules.gauge || tapOf(0, fell) !== tap, unsettled: !!unsettled, dry: tap === 'dry' };
      next[turn] = habits[turn].after?.(moods[turn], act, looked) ?? moods[turn]; next[other] = habits[other].then(moods[other], looked);
      if (act === 'keep') costs[turn] += HOUSES[turn].work; if (bad) { costs[turn] += rules.tin; costs[other] -= rules.tin; }
      const to = [0, 1].map(u => find({ left: tap === 'dry' ? 0 : left, turn: other, unsettled: u as 0 | 1, moods: next })) as [number, number];
      place[act].push({ odds: ODDS[unsettled][r], to, costs });
    }
    return i;
  };
  const starts: number[] = []; for (const turn of [0, 1] as const) for (const unsettled of [0, 1] as const) starts.push(find({ left: 0, turn, unsettled, moods: [0, 0] }));
  return { list, starts };
}
type Round = (x: number) => number;
/** This week's cost and everything after it, for one of them. */
const ahead = (legs: Leg[], who: Side, worth: Float64Array, round: Round): number => {
  let now = 0, later = 0; for (const g of legs) { now += g.odds * g.costs[who]; later += g.odds * (SKY[0] * worth[g.to[0]] + SKY[1] * worth[g.to[1]]); }
  return now + round(round(later / 1e6) * STILL_HERE / 1000);       // cents times odds per 1000 is already thousandths of a cent
};
/** What it comes to for `who` if `free` does whatever is best for them and everybody else goes by habit. */
function worth(list: Place[], who: Side, free: Side | null, round: Round): Float64Array {
  // The worst week there could be, for ever. Everything below stays a whole number that a double can hold.
  const worst = Math.max(...list.flatMap(p => [...p.keep, ...p.skip].map(g => Math.abs(g.costs[who])))), top = worst * CENT * 1000 / (1000 - STILL_HERE), v = new Float64Array(list.length).fill(round === Math.floor ? -top : top);
  if (top * 1e6 > Number.MAX_SAFE_INTEGER) throw new Error('Too much money in the tin to add up exactly.');
  for (let n = 0; n < 40000; n++) {
    let moved = false;
    for (let i = 0; i < list.length; i++) { const p = list[i], x = p.at.turn === free ? Math.min(ahead(p.keep, who, v, round), ahead(p.skip, who, v, round)) : ahead(p[p.usual], who, v, round); if (x !== v[i]) { v[i] = x; moved = true; } }
    if (!moved) return v;
  }
  throw new Error('It never settled.');
}

export interface Verdict {
  /** Cents a week each can expect, valued from the start. */
  weekly: [number, number];
  /** The most either could gain by doing anything else, and the least, as cents over the whole time. The truth is between. */
  most: [number, number]; least: [number, number];
  /** Neither can gain more than a cent. */
  equilibrium: boolean;
  /** Nor from anywhere else they might find themselves, so nobody is making a threat they would think better of. */
  credible: boolean;
  /** How many places that is. */
  places: number;
  /** What each would do if they were only out for themselves: the forecast, how long it has been left, the other one's mood, and what then. */
  best: [string[], string[]];
}
export function check(a: Habit, b: Habit, rules: Rules): Verdict {
  const { list, starts } = places(rules, [a, b]), weekly: [number, number] = [0, 0], most: [number, number] = [0, 0], least: [number, number] = [0, 0], best: [string[], string[]] = [[], []]; let credible = true;
  for (const who of [0, 1] as const) {
    const hi = worth(list, who, null, Math.ceil), lo = worth(list, who, null, Math.floor), bestLo = worth(list, who, who, Math.floor), bestHi = worth(list, who, who, Math.ceil);
    weekly[who] = Math.round(starts.reduce((n, s) => n + hi[s] + lo[s], 0) / (2 * starts.length) * (1000 - STILL_HERE) / 1000 / CENT);
    most[who] = Math.max(...starts.map(s => hi[s] - bestLo[s])) / CENT; least[who] = Math.max(0, ...starts.map(s => lo[s] - bestHi[s])) / CENT;
    const rows = new Map<string, Act>();
    for (const p of list) if (p.at.turn === who) {
      const other: Act = p.usual === 'keep' ? 'skip' : 'keep'; if (ahead(p[p.usual], who, hi, Math.ceil) - ahead(p[other], who, lo, Math.floor) > CENT) credible = false;
      rows.set(`${p.at.unsettled ? 'unsettled' : 'settled'}, left ${p.at.left}${(who ? a : b).moods > 1 ? p.at.moods[1 - who] ? ', cross' : ', easy' : ''}`, ahead(p.keep, who, bestHi, Math.ceil) < ahead(p.skip, who, bestLo, Math.floor) ? 'keep' : 'skip');
    }
    best[who] = [...rows].filter(([, act]) => act === 'keep').map(([k]) => k).sort();
  }
  const equilibrium = most[0] <= 1 && most[1] <= 1; return { weekly, most, least, equilibrium, credible: equilibrium && credible, places: list.length, best };
}
