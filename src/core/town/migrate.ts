// A saved stop must still add up under its own rules. Apply this change once,
// only as the clock moves forward. The routines already lived stay in the book.
import { FERRY_CHANGE, FERRY_OFF, LAUNCH_CHANGE, LAUNCH_OFF } from '../cast.ts';
import { AT, FIRM, hm, SKILL, WAKE, WEEKDAYS_ONLY } from './codes.ts';
import { BOOKS, WEEKEND } from './firms.ts';
import { lookTogether } from './life.ts';
import { replan, tonight } from './plan.ts';
import type { State } from './state.ts';
import { BOATS, wayOver } from './travel.ts';
import { openUp } from './work.ts';

/** Rules 6 and earlier had a single weekday pilot, one launchman, and
 * weekend drivers who worked both shifts. The incumbents keep their jobs. */
export function changeWatches(s: State): void {
  const J = s.posts, P = s.people, households = new Set<number>();
  let deck = 0, drivers = 0, paidOff = s.boatWhy;
  for (let j = 1; j <= J.n; j++) {
    if (J.firm[j] === FIRM.crossing && J.shut[j] && J.why[j]) paidOff = J.why[j];
    if (J.spot[j] === AT.bus && J.days[j] === WEEKEND && J.start[j] === hm(6, 30) && J.end[j] === hm(20, 30)) {
      if (drivers++ % 2) J.start[j] = hm(13, 15); else J.end[j] = hm(13, 30);
    } else if (J.firm[j] === FIRM.crossing && J.days[j] === WEEKDAYS_ONLY) {
      if (J.spot[j] === AT.launch && J.start[j] === hm(10) && J.end[j] === hm(23, 30)) {
        J.start[j] = LAUNCH_CHANGE; J.end[j] = LAUNCH_OFF;
      } else if (J.start[j] === hm(6, 15) && J.end[j] === FERRY_OFF) {
        if (J.spot[j] === AT.wheelhouse || J.spot[j] === AT.ferry && !deck++) J.start[j] = FERRY_CHANGE;
        else if (J.spot[j] === AT.ferry) J.end[j] = FERRY_CHANGE;
        else continue;
      } else continue;
    } else continue;
    if (J.who[j] && P.post[J.who[j]] === j) households.add(P.house[J.who[j]]);
  }
  for (const h of households) replan(s, h);

  // Missing shifts go through the normal hiring process. If the crossing
  // closed, these places only reopen when the boats actually come back.
  for (const [firm, role, spot, start, end, days, dollars, skill, must] of BOOKS) {
    if (spot !== 'launch' && spot !== 'wheelhouse' && spot !== 'ferry' && !(spot === 'bus' && days === WEEKEND)) continue;
    let found = false;
    for (let j = 1; j <= J.n; j++) if (J.spot[j] === AT[spot] && J.days[j] === days && J.start[j] === start && J.end[j] === end) { found = true; break; }
    if (found) continue;
    const j = J.add(), f = FIRM[firm];
    J.firm[j] = f; J.name[j] = s.words.id(role); J.spot[j] = AT[spot]; J.start[j] = start; J.end[j] = end; J.days[j] = days;
    J.wage[j] = dollars * 100; J.skill[j] = skill ? SKILL[skill] + 1 : 0; J.role[j] = must ? 1 : 0; s.aimed[f]++;
    if (f === FIRM.crossing && wayOver(s.mask) !== BOATS) { J.shut[j] = 1; J.why[j] = paidOff; }
    else openUp(s, j, 0, 1);
  }

  // Either birthday could have added another outing. Keep the earliest,
  // without cancelling any unrelated promises or orders for either partner.
  const D = s.diary, dates = new Map<number, number>();
  D.each(i => {
    if (D.what[i] !== WAKE.couple || D.arg[i] >= 0) return;
    const p = D.who[i], q = -D.arg[i];
    if (P.partner[p] !== q || D.rev[i] !== P.rHeart[p]) return;
    const key = Math.min(p, q), previous = dates.get(key);
    if (previous && D.time(previous) <= D.time(i)) D.rev[i] = -1;
    else { if (previous) D.rev[previous] = -1; dates.set(key, i); }
  });
  for (let p = 1; p <= P.n; p++) {
    const q = P.partner[p];
    if (q > p && s.here(p) && s.here(q) && P.house[p] !== P.house[q] && !dates.has(p)) lookTogether(s, p, q, 70);
  }
  s.relief = tonight(s.now);
}
