import { isDeepStrictEqual } from 'node:util';
import { DAY, START, YEAR } from '../src/core/clock.ts';
import type { Town } from '../src/core/town/index.ts';

/** Whether last year is still what it was, once everybody asked has a different life. */
export function sampleResidents(source: Town, n: number, yesterday: number, sameWeekday = false) {
  // The experiment goes forward 200 days and changes jobs. Other reports in
  // the same invocation must still describe the date and town requested.
  const t = source.clone(), live = t.living();
  if (!Number.isSafeInteger(n) || n < 1 || n > live.length) throw Error(`--sample wants 1 to ${live.length} distinct residents`);
  const list = Array.from({ length: n }, (_, k) => live[Math.floor((k + .5) * live.length / n)]);
  const days = [yesterday, yesterday - YEAR + (sameWeekday ? DAY : 0)].filter(d => d >= START), at = [430, 725, 1095, 1290];
  const ask = () => days.map(d => list.map(p => at.map(m => t.whereabouts(p, d + m))));
  const whole = () => list.map(p => t.day(p, yesterday));
  const was = structuredClone(ask()), full = structuredClone(whole());
  let moved = 0;
  for (const p of list) {
    const v = t.person(p)!;
    if (v.age < 16) continue;
    if (v.job) t.tell({ k: 'quit', who: p });
    if (t.tell({ k: 'hire', who: p, firm: 'grocer', role: 'shop assistant', spot: 'grocer', start: 600, end: 1080, wage: 160_000 }).ok) moved++;
  }
  t.advance(t.now + 200 * DAY);
  // Compare the actual records, including companions, people waiting and
  // the end of each stretch. Several of these do not fit on a printed line.
  const now = ask(), plans = whole(), changed = list.filter((_, k) =>
    !isDeepStrictEqual(full[k], plans[k]) || was.some((row, i) => !isDeepStrictEqual(row[k], now[i][k])));
  return { list, days, at, was, full, moved, changed };
}
