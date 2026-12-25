// A second opinion on the pump, written separately. It shares nothing with
// src/core/bargain: its own table of what the tap does, its own prices, and a
// plain sum over the odds week by week instead of a fixed point. It tries every
// rule there is for somebody who can see everything (how long the strainer has
// been left, and the forecast) against a neighbor who only goes by the forecast.

const TAP = ['...b', '..bd', '.bdd'];                                         // weeks left x rain
const SETTLED = [.65, .28, .06, .01], UNSETTLED = [.1, .4, .35, .15];
const WORK = [42, 30], BROWN = [15, 9], DRY = [110 + 70, 30 + 70];           // dollars, Emeline and Walt
type Rule = (left: number, foul: number) => boolean;

/** The most somebody could save, in cents over the whole time, by any rule other than going by the forecast. Whoever starts, and whatever the first forecast. */
export function bestByTrying(who: 0 | 1, dial: boolean, tin: number): { gain: number; tried: number } {
  let gain = 0, tried = 0;
  for (const mineFirst of [true, false]) for (const first of [0, 1]) {
    const usual = cost(who, (_, foul) => foul === 1, dial, tin / 100, mineFirst, first); tried = 0;
    for (let rule = 0; rule < 64; rule++) { tried++; gain = Math.max(gain, (usual - cost(who, (left, foul) => (rule >> (left * 2 + foul) & 1) === 1, dial, tin / 100, mineFirst, first)) * 100); }
  }
  return { gain, tried };
}
/** What it comes to in dollars, starting clean. Weeks count for a two-hundredth less each time. */
function cost(who: 0 | 1, rule: Rule, dial: boolean, tin: number, mineFirst: boolean, first: number): number {
  let odds = [1, 0, 0], sum = 0, still = 1;
  for (let week = 0; week < 3000; week++) {
    const mine = (week % 2 === 0) === mineFirst, next = [0, 0, 0];
    for (let left = 0; left < 3; left++) for (let foul = 0; foul < 2; foul++) {
      const sky = week === 0 ? (foul === first ? 1 : 0) : foul ? .4 : .6; if (!odds[left] || !sky) continue;
      const done = mine ? rule(left, foul) : foul === 1, now = done ? 0 : Math.min(2, left + 1);
      for (let r = 0; r < 4; r++) {
        const p = odds[left] * sky * (foul ? UNSETTLED : SETTLED)[r], tap = TAP[now][r], blamed = dial ? now > 0 : tap !== '.';
        sum += still * p * ((mine && done ? WORK[who] : 0) + (tap === 'b' ? BROWN[who] : tap === 'd' ? DRY[who] : 0) + (blamed ? (mine ? tin : -tin) : 0));
        next[tap === 'd' ? 0 : now] += p;
      }
    }
    odds = next; still *= .995;
  }
  return sum;
}
