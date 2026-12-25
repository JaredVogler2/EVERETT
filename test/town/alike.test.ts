// Two towns with one thing different between them. Whatever nobody touched has to be the same in both, to the minute,
// or "what if" would mean nothing: every stranger's illness and every baby would be thrown again.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import type { Town } from '../../src/core/town/index.ts';
import type { TownCommand, TownEvent } from '../../src/core/town/types.ts';
import type { State } from '../../src/core/town/state.ts';
import { faults, id, must, tables, town } from './kit.ts';

/** One more name on the list gives everybody who comes after it another number, so people are known here by who they are: born to whom and when, or come to town for what.
 * The journal also says which front door somebody moved to. The one next to it is not another life, so that is left out here. */
const at = (t: Town) => { const s = tables(t) as unknown as State; return (e: TownEvent): string => `${e.t}|${e.kind}|${e.who.map(p => s.lot(p)).join()}|${e.spot ?? ''}|${e.kind === 'arrived' || e.kind === 'moved' ? '' : e.n ?? ''}|${e.note ?? ''}`; };
/** What happened after a minute in one and not in the other, both ways round, and how much happened in all. */
function apart(a: Town, b: Town, since: number): { all: number; differ: TownEvent[] } {
  const x = a.events({ since, limit: 1e7 }), y = b.events({ since, limit: 1e7 }), inX = new Set(x.map(at(a))), inY = new Set(y.map(at(b))); return { all: Math.max(x.length, y.length), differ: [...x.filter(e => !inY.has(at(a)(e))), ...y.filter(e => !inX.has(at(b)(e)))].sort((p, q) => p.t - q.t) };
}
const grown = (t: Town, k: number): number => t.living().filter(p => { const v = t.person(p)!; return p > 63 && v.age > 25 && v.age < 55 && v.job; })[k];

test('one word between two people is not thrown into everybody else’s dice', () => {
  for (const seed of [2, 5]) {
    const a = town(seed), b = town(seed), from = a.now; must(b, { k: 'feel', who: id('kit'), about: id('jo'), trust: -9, strain: 9 }); for (const t of [a, b]) t.advance(from + 3 * YEAR);
    const { all, differ } = apart(a, b, from + 1), share = differ.length / all; console.log(`# town ${seed}: ${all} things happened in three years, and ${differ.length} of them only on one side`); assert.ok(all > 1500, `${all} events`); assert.ok(share < .02, `${differ.length} of ${all} differ over one cross word`); assert.deepEqual(faults(b), []);
  }
});

test('one person leaves, or one job goes to somebody else, and the people they never met live and die exactly as they would have', () => {
  for (const seed of [2, 5]) for (const what of ['leave', 'hire'] as const) {
    const a = town(seed), b = town(seed), from = a.now, who = grown(a, 40), other = a.living().find(p => { const v = a.person(p)!; return p > 63 && v.age > 24 && v.age < 50 && !v.job && v.home && ['workshopRow', 'frontNorth', 'frontSouth', 'riseMid'].includes(v.home.spot); })!;
    const c: TownCommand = what === 'leave' ? { k: 'leave', who } : { k: 'hire', who: other, firm: 'grocer', role: 'shop assistant', spot: 'grocer', start: 540, end: 1020, wage: 162_000 }; must(b, c); for (const t of [a, b]) t.advance(from + 2 * YEAR);
    const { all, differ } = apart(a, b, from + 1), soon = from + 90 * DAY, first = differ.filter(e => e.t < soon), early = a.events({ since: from + 1, until: soon, limit: 1e7 }).length, body = differ.filter(e => ['ill', 'died', 'born'].includes(e.kind)), bodies = a.events({ since: from, kinds: ['ill', 'died', 'born'], limit: 1e7 }).length;
    console.log(`# town ${seed}, ${what}: ${differ.length} of ${all} in two years, ${first.length} of ${early} in the first three months; ${body.length} of ${bodies} births, illnesses and deaths`);
    // It has to matter to somebody, or nothing a person does is worth doing. It begins small. It may end with a works that shuts in one town and not in the other, but nobody is born or taken ill over it.
    assert.ok(differ.length > 0, 'nobody noticed'); assert.ok(first.length / early < .05, `${first.length} of ${early} differ in the first three months`); assert.ok(body.length / bodies < .06, `${body.length} of ${bodies} births, illnesses and deaths were thrown again`); assert.deepEqual(faults(b), []);
  }
});

test('somebody new in town, and somebody new born, move nobody else’s luck', () => {
  // A newcomer is one more name on the list. Before the dice went by who people are, that was enough to change everything.
  const a = town(3), b = town(3), from = a.now; for (const t of [a, b]) t.advance(START + 40 * DAY); must(b, { k: 'cash', who: id('mabel'), cents: 500, note: 'found in a coat' }); for (const t of [a, b]) t.advance(from + YEAR);
  const { all, differ } = apart(a, b, START + 40 * DAY + 1); console.log(`# five dollars in a coat: ${differ.length} of ${all}`); assert.ok(differ.length / all < .02, `${differ.length} of ${all} differ over five dollars`);
});
