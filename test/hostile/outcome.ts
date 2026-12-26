// When two towns have ended the same way.
//
// Two are in the same class when somebody who had been away for thirty years
// would be told the same story on the landing: what became of the works and who
// has it now, how many boats still run, and whether there are more people or
// fewer. Dates, names and prices are left out, and so is everything that
// happened to one household.
//
//   the works   who it belongs to, or shut, and how many times it shut: never, once, more than once
//   the boats   seven or six sailings (as it was), five or four, three or fewer, or some other way over
//   the people  more than 5% fewer, about as many, more than 5% more
//
// The long story is the same thing with everything that happened to the works in
// order: every sale, closing and opening, by whom, with repeats side by side
// taken once.
import type { Town } from '../../src/core/town/index.ts';

export interface Outcome { class: string; story: string }
const WORKS: [RegExp, string][] = [[/Linus has the works/, 'Linus'], [/hands own the works now/, 'the hands'], [/Astley has bought/, 'Astley'], [/head office has|bought by|under new people/, 'new people'], [/open again, and the hands/, 'opened by the hands'], [/Astley has opened/, 'opened by Astley'], [/shut for its debts|cannot meet the wages/, 'broke'], [/everyone paid/, 'shut, all paid'], [/building for rent/, 'shut, for rent'], [/head office has shut/, 'shut by head office'], [/open again/, 'opened']];
export function outcome(t: Town, residents: number): Outcome {
  const l = t.events({ kinds: ['works', 'closed', 'opened'] }), c = t.census(), story: string[] = []; let shut = 0;
  for (const e of l) { if (e.kind === 'closed') shut++; const note = e.note ?? '', w = (e.kind === 'closed' ? WORKS.slice(6, 10) : e.kind === 'opened' ? [WORKS[4], WORKS[5], WORKS[3], WORKS[10]] : WORKS.slice(0, 4)).find(([r]) => r.test(note))?.[1]; if (w && story[story.length - 1] !== w) story.push(w); }
  const owner = c.worksOpen ? t.works.policy.owner : 'shut', times = shut > 1 ? 'more than once' : shut ? 'once' : 'never', boats = c.crossing !== 'boats' ? c.crossing : c.sailings > 5 ? '6-7' : c.sailings > 3 ? '4-5' : '0-3', change = c.living / residents, people = change < 0.95 ? 'fewer' : change > 1.05 ? 'more' : 'as many';
  const kind = `${owner}, shut ${times}, ${boats} sailings, ${people} people`; return { class: kind, story: `${kind}: ${story.join(' > ') || 'nothing happened to it'}` };
}
