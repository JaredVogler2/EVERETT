// What people have heard, who they had it from, and what they said they would do.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, START } from '../../src/core/clock.ts';
import type { Town } from '../../src/core/town/index.ts';
import { id, must, never, small, town } from './kit.ts';

const [KIT, JO, GUS, NELL, TOLLY, MABEL] = (['kit', 'jo', 'gus', 'nell', 'tolly', 'mabel'] as const).map(k => id(k));
const about = (t: Town, who: number, fact: number) => t.beliefs(who).find(b => b.fact === fact), sale = (t: Town) => t.beliefs(JO).find(b => t.fact(b.fact)!.what === 'means to sell')!;

test('the same story twice from the same eyes is one story, whoever brings it', () => {
  const t = town(7); must(t, { k: 'fact', subject: GUS, what: 'means to sell', value: 1, seenBy: [JO] }); const f = sale(t); assert.equal(f.sure, 100); assert.equal(f.from, 0); const root = t.fact(f.fact)!; assert.equal(root.subject, GUS); assert.equal(root.root, f.root); assert.deepEqual(t.living().filter(p => about(t, p, f.fact)), [JO], 'only Jo saw it');
  must(t, { k: 'tell', from: JO, to: KIT, fact: f.fact }); const first = about(t, KIT, f.fact)!; assert.equal(first.from, JO); assert.equal(first.root, f.root); assert.ok(first.sure < 100 && first.sure > 30, `${first.sure}`);
  // Again from Jo, then from Nell, who had it from Jo: it is still only what Jo saw.
  const again = must(t, { k: 'tell', from: JO, to: KIT, fact: f.fact }).event; assert.match(t.event(again)!.note ?? '', /heard it before/); assert.deepEqual(about(t, KIT, f.fact), first); must(t, { k: 'tell', from: JO, to: NELL, fact: f.fact }); must(t, { k: 'tell', from: NELL, to: KIT, fact: f.fact }); assert.deepEqual(about(t, KIT, f.fact), first); const far = (() => { must(t, { k: 'tell', from: NELL, to: TOLLY, fact: f.fact }); return about(t, TOLLY, f.fact)!; })(); assert.ok(far.sure < about(t, NELL, f.fact)!.sure, 'less sure each time it is passed on'); assert.equal(far.from, NELL); assert.equal(far.root, f.root);
  // Somebody else who was there is another matter.
  const u = town(7); must(u, { k: 'fact', subject: GUS, what: 'means to sell', value: 1, seenBy: [JO, MABEL] }); const g = sale(u).fact; must(u, { k: 'tell', from: JO, to: KIT, fact: g }); const one = about(u, KIT, g)!.sure; must(u, { k: 'tell', from: MABEL, to: KIT, fact: g }); assert.ok(about(u, KIT, g)!.sure > one, 'two people saw it');
  never(t, { k: 'tell', from: GUS, to: KIT, fact: f.fact }, /does not know/); never(t, { k: 'tell', from: JO, to: KIT, fact: 99_999 }, /There is no such thing to tell/); never(t, { k: 'fact', subject: 99_999, what: 'x', value: 1, seenBy: [JO] }, /Nobody here goes by that number/); never(t, { k: 'tell', from: JO, to: JO, fact: f.fact }, /They know already/);
});

test('word gets round by itself: along ties, later, less sure, never to the one it is about first, and at most a dozen things each', () => {
  const t = town(7); must(t, { k: 'fact', subject: GUS, what: 'means to sell', value: 1, seenBy: [JO, KIT] }); const f = sale(t).fact, knew = (): number[] => t.living().filter(p => about(t, p, f)); assert.ok(knew().length < 10); let last = knew().length; const when: number[] = [];
  for (let k = 0; k < 8; k++) { t.advance(t.now + 5 * DAY); when.push(knew().length); assert.ok(when[k] >= last - 1); last = when[k]; } const all = knew(); assert.ok(all.length > 8, `${all.length} have heard, day by day ${when}`); assert.ok(all.length < 700); assert.ok(when[0] < when.at(-1)!, 'not all at once');
  const sure = new Map<number, number[]>(); for (const p of all) { const b = about(t, p, f)!; if (!b.from) continue; const from = about(t, b.from, f); if (from) { assert.ok(b.t >= from.t, `${p} heard it before ${b.from} knew`); (sure.get(from.from ? 2 : 1) ?? sure.set(from.from ? 2 : 1, []).get(from.from ? 2 : 1)!).push(b.sure); } assert.ok(t.person(p)!.ties.some(x => x.to === b.from) || t.person(b.from)!.ties.some(x => x.to === p) || t.person(p)!.household.includes(b.from), `${p} had it from ${b.from}, whom they do not know`); }
  const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / l.length; assert.ok(sure.get(2)?.length); assert.ok(mean(sure.get(1)!) > mean(sure.get(2)!), 'further away, less sure'); const old = town(7, 3); let full = 0; for (const p of old.living()) { const l = old.beliefs(p); assert.ok(l.length <= 12); assert.equal(new Set(l.map(b => b.root)).size, l.length, 'one story, once'); if (l.length > 3) full++; } assert.ok(full > 50);
});

test('a promise is open until the minute it is due, and then it is broken, and somebody minds', () => {
  const t = town(7), due = t.now + 3 * DAY + 617, trust = (u: Town): number => u.person(JO)!.ties.find(x => x.to === KIT)!.trust, r = must(t, { k: 'promise', from: KIT, to: JO, what: 'to bring the ladder back', due }); assert.equal(t.event(r.event)!.kind, 'promised'); const p = t.promise(r.id)!; assert.deepEqual([p.from, p.to, p.what, p.due, p.state], [KIT, JO, 'to bring the ladder back', due, 'open']); assert.ok(t.plate(KIT)!.promises.some(x => x.id === r.id) && t.plate(JO)!.promises.some(x => x.id === r.id), 'on both their minds');
  const u = t.clone(), before = trust(t); t.advance(due - 1); assert.equal(t.promise(r.id)!.state, 'open'); assert.equal(t.events({ kinds: ['broken'], since: due - DAY }).filter(e => e.n === r.id).length, 0); const calm = trust(t); t.advance(due); assert.equal(t.promise(r.id)!.state, 'broken'); const e = t.events({ kinds: ['broken'], who: KIT })[0]; assert.equal(e.t, due); assert.ok(e.why.includes(r.event)); assert.ok(trust(t) < calm, 'Jo minds'); assert.ok(t.person(JO)!.memories.some(m => m.with === KIT && m.tone < 0)); assert.ok(!t.plate(KIT)!.promises.some(x => x.id === r.id));
  // Kept in time, and nothing happens on the day.
  u.advance(due - DAY); const mid = trust(u); must(u, { k: 'settle', promise: r.id, kept: true }); assert.equal(u.promise(r.id)!.state, 'kept'); assert.ok(trust(u) > mid); u.advance(due + DAY); assert.equal(u.promise(r.id)!.state, 'kept'); assert.equal(u.events({ kinds: ['broken'], who: KIT, since: due }).length, 0); assert.ok(before >= 0);
  never(u, { k: 'settle', promise: r.id, kept: false }, /That one was kept/); never(t, { k: 'settle', promise: r.id, kept: true }, /It is too late for that/); never(u, { k: 'settle', promise: 99_999, kept: true }, /No such promise was made/); never(u, { k: 'promise', from: KIT, to: KIT, what: 'x', due: u.now + DAY }, /promise that to themselves/); never(u, { k: 'promise', from: KIT, to: JO, what: 'x', due: u.now }, /already past/);
});

test('looking changes nothing: a town nobody asked about and one asked about everything are the same town', () => {
  const a = small(5), b = small(5); for (let k = 1; k <= 6; k++) {
    const to = START + k * 47 * DAY + 333; a.advance(to); while (!b.advance(to, 37)); const l = b.living(); for (const p of l.slice(0, 60)) { b.person(p); b.plate(p); b.beliefs(p); b.whereabouts(p, b.now - k * DAY); b.day(p, b.now - 3 * DAY); } b.present('landing', b.now); b.events({ kinds: ['hired'], limit: 9 }); b.sailings(); b.census(); b.runs(b.now - DAY); b.journeys(b.now - DAY); b.homes({ vacant: true }); b.queue(50); b.applications({}); assert.equal(b.digest(), a.digest(), `after ${k} looks`);
  }
});
