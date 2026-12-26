// What came of the evening. The three decisions go to the town as orders with a day on them, and what happens then is
// the town's own doing: a room that is empty or not, a job that is held or lost, a family that comes and one that does not.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BELL, came, downTo, GATE, TOKEN } from '../src/content/came.ts';
import { castId } from '../src/core/cast.ts';
import { DAY, START, YEAR, yearOf } from '../src/core/clock.ts';
import { EIGHT, evening, EVENING, SIX_PM, type EveningChoices } from '../src/core/evening.ts';
import type { Town } from '../src/core/town/index.ts';
import type { TownCommand, TownEvent } from '../src/core/town/types.ts';
import { rig, wander } from './wander.ts';

const who = (k: string): number => castId(k as never), FIRST = 64;
/** The story's own town after that evening, and so many years. */
const after = (seed: number, c: EveningChoices, years: number): Town => { const t = rig().town(seed) as Town; for (const g of came(c, evening(c), EVENING)) { t.advance(g.t); for (const o of g.tell) { const r = t.tell(o); assert.ok(r.ok, r.ok ? '' : `${o.k}: ${r.why}`); } } t.advance(START + years * YEAR); return t; };
const lots = (t: Town, e: TownEvent): string => `${e.t}|${e.kind}|${e.who.map(p => t.lot!(p)).join()}|${e.kind === 'moved' || e.kind === 'arrived' ? '' : e.note ?? ''}`;

test('eight evenings: orders in the order it happened, each with the decision it was down to, and not one of them an outcome', () => {
  // What a town can be told about an evening. Nobody is hired, sent home, married, housed or killed by it.
  const may = new Set<TownCommand['k']>(['chose', 'held', 'shows', 'late', 'cold', 'evidence', 'remember', 'comes', 'wont', 'born', 'asks']), seen = new Set<string>();
  for (const c of EIGHT) {
    const e = evening(c), l = came(c, e, EVENING); assert.equal(l[0].tell[0].k, 'chose'); assert.ok(l.every((g, i) => g.t >= SIX_PM && g.t < SIX_PM + 3 * 60 && (!i || g.t >= l[i - 1].t)), 'by the clock');
    const all = l.flatMap(g => g.tell); assert.deepEqual(all.filter(o => o.k === 'chose').map(o => o.k === 'chose' && [o.key, o.option, o.who]), [[BELL, c.pilot, who('nell')], [TOKEN, c.runner, who('kit')], [GATE, c.driver, who('ruth')]]);
    for (const o of all) { seen.add(o.k); assert.ok(may.has(o.k), o.k); if (o.k !== 'chose') { assert.ok(o.because?.length && o.because.every(k => [BELL, TOKEN, GATE].includes(k)), `${o.k} for no reason`); assert.equal(new Set(o.because).size, o.because.length); } }
    // Three people for the 6:31, or none. Everybody the train makes a difference to is told of by that.
    const comes = all.filter(o => o.k === 'comes').map(o => o.k === 'comes' ? o.who ?? 0 : 0); assert.deepEqual(comes, e.three > 0 ? [who('ivo'), 0] : [who('etta')]); assert.equal(all.some(o => o.k === 'born'), e.three > 0); assert.equal(all.some(o => o.k === 'cold'), !e.six); assert.equal(all.some(o => o.k === 'late' && o.who === who('ari')), !e.ari);
    // “Down to” means it would have gone the other way without it.
    const because = downTo(c, EVENING, x => x.three > 0), other = (k: string): EveningChoices => k === BELL ? { ...c, pilot: c.pilot === 'wait' ? 'sail' : 'wait' } : k === TOKEN ? { ...c, runner: c.runner === 'keep' ? 'give' : 'keep' } : { ...c, driver: c.driver === 'hold' ? 'leave' : 'hold' }; for (const k of [BELL, TOKEN, GATE]) assert.equal(evening(other(k)).three > 0 !== e.three > 0, because.length < 3 && because.includes(k), `${k} on ${c.pilot} ${c.runner} ${c.driver}`);
  }
  assert.deepEqual([...seen].sort(), [...may].sort(), 'all of it is used');
});

test('somebody who means to come has to find a room, and a town with none is a different story', () => {
  const caught: EveningChoices = { pilot: 'wait', runner: 'give', driver: 'leave' }, missed: EveningChoices = { ...caught, driver: 'hold' }, say: string[] = [];
  for (const seed of [2, 3]) {
    const a = after(seed, caught, 2), b = after(seed, missed, 2), ivo = a.events({ who: who('ivo'), kinds: ['arrived'] })[0], etta = a.events({ who: who('etta'), kinds: ['born'] })[0];
    assert.equal(b.person(who('ivo')), undefined, 'nobody was on that train, and he never came'); assert.equal(b.person(who('etta')), undefined, 'not for another sixteen years'); assert.ok(ivo && a.person(who('ivo'))!.home); assert.equal(yearOf(ivo.t), 1); assert.ok(ivo.who.length > 1, 'and not by himself'); assert.ok(a.person(who('teo'))!.ties.some(x => x.to === who('ivo') && x.warmth > 60));
    for (const e of [ivo, etta]) { const w = a.because(e.id, { to: GATE })!; assert.equal(w.ends, 'decision'); assert.equal(w.spine.at(-1)!.note, 'ruth/gate leave'); w.spine.forEach((x, i) => { if (i) assert.ok(w.spine[i - 1].why.includes(x.id)); }); }
    // The rooms he looked for were rooms the town had. Fill every one of them and he sleeps on somebody's sofa, or writes to say so.
    const full = rig().town(seed) as Town; for (const g of came(caught, evening(caught), EVENING)) { full.advance(g.t); for (const o of g.tell) full.tell(o); } full.advance(ivo.t - DAY); const rows = (full as unknown as { s: { homes: { n: number; house: Uint32Array; rent: Int32Array } } }).s.homes; for (let h = 1; h <= rows.n; h++) if (!rows.house[h]) rows.rent[h] = 9_000_000; full.advance(ivo.t + 300 * DAY); const there = full.events({ who: who('ivo'), kinds: ['arrived'] })[0]; assert.ok(!there || there.t > ivo.t, 'not on the day he meant to');
    say.push(`town ${seed}: ${a.person(who('ivo'))!.home!.name}${there ? `, and with every room taken, ${Math.round((there.t - ivo.t) / DAY)} days later` : ', and with every room taken, not in the first year'}`);
  }
  console.log(`# Ivo Lisk comes: ${say.join('; ')}`);
});

test('one answer apart: ten years on, somebody the story never named has done something else, and the record says why', () => {
  const c: EveningChoices = { pilot: 'wait', runner: 'give', driver: 'leave' };
  for (const [seed, other, key] of [[2, { ...c, driver: 'hold' }, GATE], [7, { ...c, pilot: 'sail' }, BELL], [3, { ...c, runner: 'keep' }, TOKEN]] as const) {
    const a = after(seed, c, 10), b = after(seed, other as EveningChoices, 10), was = new Set(b.events({ limit: 1e7 }).map(e => lots(b, e))), DID = new Set(['moved', 'partnered', 'parted', 'hired', 'quit', 'left', 'arrived', 'applied', 'fellout', 'qualified', 'started']);
    const l = a.led(key, 99_999)!, here = new Set<number>(), first = (rig().town(seed) as Town).census().everLived; let far: TownEvent | undefined, steps = 0;
    for (const r of l.people) { if (r.who < FIRST || r.who > first) continue; for (const e of a.events({ who: r.who, since: START, limit: 1e6 })) { if (!DID.has(e.kind) || was.has(lots(a, e))) continue; const w = a.because(e.id, { to: key })!; if (w.ends !== 'decision') continue; here.add(r.who); if (w.spine.length > steps) { steps = w.spine.length; far = e; } break; } if (here.size > 11) break; }
    assert.ok(here.size > 5, `town ${seed}, ${key}: ${here.size} people`); const w = a.because(far!.id, { to: key })!; w.spine.forEach((x, i) => { if (i) { assert.ok(w.spine[i - 1].why.includes(x.id), 'each because of the next'); assert.ok(x.id < w.spine[i - 1].id && x.t <= w.spine[i - 1].t); } }); assert.equal(w.spine.at(-1)!.kind, 'chose');
    console.log(`# town ${seed}, ${key}: ${[...w.spine].reverse().map(e => `${e.kind}${e.note ? ` “${e.note}”` : ''}`).join(' → ')}`);
  }
});

test('played through, the town has been told by the time Gus puts her key in the lock, and once only', () => {
  const { game } = wander(4, 'nell', (_, scenes) => scenes.at(-1) === 'gus2', { town: 4, most: 2500 }), c = game.world.story.choices, inside = (game.world.town as unknown as { raw: Town }).raw, l = inside.chosen(), of = (k: string) => l.filter(x => x.key === k);
  for (const [k, v] of [[BELL, c.pilot], [TOKEN, c.runner], [GATE, c.driver]] as const) { assert.equal(of(k).length, 1, k); assert.equal(of(k)[0].option, v); assert.ok(of(k)[0].t >= SIX_PM && of(k)[0].t < SIX_PM + 60); assert.ok(inside.led(k, 5)!.events > 0, `${k} led to nothing at all`); }
});
