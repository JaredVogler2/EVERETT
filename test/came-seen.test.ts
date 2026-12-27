// Ten places that one answer of the first evening left otherwise. Each of them is lived through here both ways, so the
// list that pictures are drawn from cannot go stale without somebody hearing of it. tools/twice.ts finds others.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alone, came, flip, madeSo, TWICE } from '../src/content/came.ts';
import { parting } from '../src/core/apart.ts';
import { DAY, START, YEAR } from '../src/core/clock.ts';
import { evening, EVENING, INES, JO, KIT, type EveningChoices } from '../src/core/evening.ts';
import type { Town } from '../src/core/town/index.ts';
import type { PlaceView } from '../src/core/town/types.ts';
import { rig } from './wander.ts';

/** What anybody walking past would see: how it is used, the sign, and what has been put up, with the name on it if it has one. */
const seen = (p: PlaceView): string => [p.use, p.sign?.text ?? '-', ...p.added.filter(a => a.what === 'ramp' || a.what === 'swings' || a.what === 'bench' && a.name).map(a => a.name ?? a.what)].join(', ');
const SEEN: readonly (readonly [string, string])[] = [
  ['used, NORTHWATER AIR', 'boarded, BELLWETHER AIR WORKS COOPERATIVE'],
  ['empty, -', 'used, -'],
  ['empty, -', 'used, -'],
  ['used, NOBODY OVER TWELVE. THIS MEANS YOU, swings', 'never, -'],
  ['used, UNION KITCHEN', 'empty, UNION KITCHEN'],
  ['used, -, Yetunde Heyward, Manuela Arceneaux, Konrad Oyelaran', 'used, -, Yetunde Heyward, Manuela Arceneaux'],
  ['offered, TRUONG HATS', 'offered, UEDA HATS'],
  ['empty, -, ramp', 'empty, -'],
  ['empty, -', 'used, -'],
  ['empty, -', 'used, -'],
];
const finish = <T>(g: Generator<unknown, T, void>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
// Keep just the pair being compared. Each history starts at the first evening.
const live = (seed: number, c: EveningChoices, year: number): Town => finish(alone(rig().town(seed), c, START + year * YEAR)) as Town;

test('ten places, one answer apart: not the same to look at, and written down all the way back to that answer', () => {
  assert.equal(TWICE.length, 10); assert.equal(new Set(TWICE.map(x => x.key)).size, 3, 'each of the three answers has some');
  assert.equal(new Set(TWICE.map(x => x.place)).size, 10, 'ten different addresses');
  for (const [i, x] of TWICE.entries()) {
    const at = START + x.year * YEAR, say = `${i + 1}, town ${x.seed}, ${x.place}`, a = live(x.seed, x.c, x.year), b = live(x.seed, flip(x.c, x.key, x.other), x.year), pa = a.place(x.place, at)!, pb = b.place(x.place, at)!, two = parting(a, b);
    assert.deepEqual([seen(pa), seen(pb)], SEEN[i], say); assert.deepEqual(a.place(x.place, START), b.place(x.place, START), `${say}: on the evening itself it is one place`);
    if (x.place === 'home:2') assert.ok(pb.who.includes(KIT) && pb.who.includes(INES), 'Kit and Ines above the bait shop');
    if (x.place === 'home:3') assert.ok(pb.who.includes(JO), 'Jo on Front Street');
    for (const [t, side, p, option] of [[a, 'here', pa, flip(x.c, x.key, x.other)], [b, 'there', pb, x.c]] as const) {
      const past = t.reel(x.place, { from: START, to: at, step: YEAR }); assert.equal(past.length, x.year + 1); assert.equal(past[0].place.use, p.use); assert.equal(past.at(-1)!.t, START);
      if (x.told !== 'both' && x.told !== side) continue; const e = madeSo(p, x), way = t.because(e, { to: x.key }); assert.ok(e, say); assert.equal(way.ends, 'decision', say); assert.equal(way.spine.at(-1)!.kind, 'chose'); assert.notEqual(way.spine.at(-1)!.note, `${x.key} ${option[x.key === 'nell/bell' ? 'pilot' : x.key === 'kit/token' ? 'runner' : 'driver']}`);
      way.spine.forEach((q, j) => { assert.ok(two.only(q.id, side), `${say}: ${q.kind} ${q.note ?? ''} is in both`); if (j) assert.ok(way.spine[j - 1].why.includes(q.id), 'each because of the next'); }); assert.ok(way.spine.some(q => q.who.some(w => w > 63)), `${say}: by way of nobody but the cast`);
    }
  }
});

test('a town nobody decides anything in is the same however it is cut up, and can be left half way', () => {
  const x = TWICE[6], until = START + 2 * YEAR, plain = rig().town(x.seed); for (const g of came(x.c, evening(x.c), EVENING)) { plain.advance(g.t); for (const o of g.tell) plain.tell(o); } plain.advance(until); let last = -1, n = 0;
  for (const steps of [500, 40_000]) { const g = alone(rig().town(x.seed), x.c, until, steps); for (;;) { const r = g.next(); if (r.done) { assert.equal((r.value as Town).digest(), (plain as Town).digest()); break; } if (steps === 500) { assert.ok(r.value.done >= last && r.value.done <= r.value.of); last = r.value.done; n++; } } } assert.ok(n > 5, `${n} times to stop`);
  const g = alone(rig().town(x.seed), x.c, until, 500); g.next(); const half = g.next(); assert.ok(!half.done && half.value.done < half.value.of && half.value.of === Math.ceil((until - START) / DAY)); g.return(undefined as never); assert.equal(g.next().done, true);
});
