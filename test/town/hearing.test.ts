// Treat a record addressed to somebody, seeing, and being told differently.
// Exercise the public API as well as the conflicting-evidence rule itself.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY, START } from '../../src/core/clock.ts';
import { Town } from '../../src/core/town/index.ts';
import type { State } from '../../src/core/town/state.ts';
import { hold, news, rumour } from '../../src/core/town/talk.ts';
import { Looker } from '../../src/core/town/day.ts';
import { id, must, small, town } from './kit.ts';

const GUS = id('gus'), JO = id('jo'), KIT = id('kit'), NELL = id('nell');
const state = (town: Town) => (town as unknown as { s: State }).s;
const heard = (t: Town, by: number, fact: number) => t.beliefs(by).find(b => b.fact === fact);
const report = (t: Town) => {
  const made = must(t, { k: 'fact', subject: GUS, what: 'means to sell', value: 1, seenBy: [JO, KIT] });
  return t.beliefs(JO).find(b => b.root === made.event)!.fact;
};

test('a household address is not a list of eyewitnesses', () => {
  const t = small(7), s = state(t);
  const p = t.living().find(p => s.members(s.people.house[p]).some(q => q !== p && s.age(q) >= 8))!;
  assert.ok(p);
  const event = must(t, { k: 'fact', subject: p, what: 'asked', value: 1, seenBy: [] }).event;
  const f = news(s, event, p, 'changed hours', 6, [p]);
  assert.deepEqual(t.living().filter(q => heard(t,q,f)), [p]);
  assert.equal(heard(t,p,f)?.via,'notice');
});

test('a weaker contradiction does not corroborate and a stronger one can correct', () => {
  const t = small(7), s = state(t), f = report(t);
  assert.ok(hold(s,NELL,f,0,32,JO,1));
  const first = heard(t,NELL,f);
  assert.ok(!hold(s,NELL,f,1,28,KIT,2));
  assert.deepEqual(heard(t,NELL,f),first);
  assert.ok(hold(s,NELL,f,1,65,KIT,2));
  const corrected = heard(t,NELL,f)!;
  assert.deepEqual([corrected.value, corrected.sure, corrected.from], [1,65,KIT]);
  assert.ok(!hold(s,NELL,f,0,70,KIT,2));
  assert.deepEqual(heard(t,NELL,f), corrected);
  const direct = heard(t,JO,f);
  t.advance(t.now + 15);
  assert.ok(!hold(s,JO,f,0,100,KIT,4));
  assert.deepEqual(heard(t,JO,f),direct);
});

test('a spare called to the launch cannot use a home telephone left on the morning timetable', () => {
  const t = small(7), s = state(t), monday = START + 3 * DAY;
  t.advance(monday + 510);
  const spare = t.living().find(p => {
    const job = t.person(p)?.job;
    return job?.spot === 'wheelhouse' && job.start === 470;
  })!;
  assert.ok(spare);
  const notice = (what: string) => {
    const made = must(t, { k: 'fact', subject: GUS, what, value: 1, seenBy: [spare] });
    return t.beliefs(spare).find(b => b.root === made.event)!.fact;
  };
  // Both news items use the diary's ordinary final hop. The first
  // conversation sees a morning when Bram is still on the roll.
  rumour(s, spare, notice('asked') * 8 + 4);
  must(t, { k: 'absent', who: id('bram'), at: 'station', until: monday + DAY });
  const f = notice('changed hours');
  t.advance(monday + 841);
  assert.deepEqual(t.present('launch', t.now).filter(p => p.doing === 'working').map(p => p.pid), [spare]);

  const reloaded = Town.unpack(structuredClone(t.pack()));
  assert.equal(t.digest(), reloaded.digest());
  for (const world of [t, reloaded]) {
    rumour(state(world), spare, f * 8 + 4);
    const calls = world.living().filter(q => heard(world, q, f)?.via === 'phone');
    assert.deepEqual(calls, [], 'the pilot is on watch');
  }
  assert.equal(t.digest(), reloaded.digest());
});

test('late calls and conversations have awake participants and real rooms', () => {
  const t = town(7), start = t.now, f = report(t), other = t.clone();
  // The other timeline gets checked at inconvenient future times and restored.
  t.advance(start + 40 * DAY);
  other.whereabouts(JO,start+DAY);
  other.advance(start+3*DAY);
  const reloaded = Town.unpack(structuredClone(other.pack()));
  reloaded.advance(t.now);
  assert.equal(t.digest(),reloaded.digest());
  let count = 0;
  for (const p of t.living()) {
    const b = heard(t,p,f); if (!b?.from) continue;
    assert.ok(b.t >= start + 240);
    const a = t.whereabouts(p,b.t), from = t.whereabouts(b.from,b.t);
    assert.ok(b.via === 'room' || b.via === 'phone');
    for (const x of [a,from]) assert.ok(!['sleeping','away','gone','commuting'].includes(x.doing), JSON.stringify([b,x]));
    if (b.via === 'room') assert.equal(a.spot,from.spot);
    else for (const x of [a,from]) assert.ok(['home','caring','visiting'].includes(x.doing));
    assert.deepEqual(heard(reloaded,p,f),b);
    count++;
  }
  assert.ok(count > 0);
});

test('two kitchens in one district stay distinct, including after a query', () => {
  const t = town(7), s = state(t), look = new Looker(s);
  t.advance(t.now + 20 * 60);
  look.at(t.now);
  const homes = new Map<string, number>();
  let pairs = 0;
  for (const p of t.living()) {
    const w = t.whereabouts(p,t.now); if (w.doing !== 'home') continue;
    const q = homes.get(w.spot);
    if (q && s.people.house[p] !== s.people.house[q]) {
      assert.notEqual(look.conversation(p,t.now), look.conversation(q,t.now));
      pairs++;
    }
    homes.set(w.spot,p);
  }
  assert.ok(pairs);
});

test('a made-up meeting place cannot pass a story or change a relationship', () => {
  const t = small(7), fact = report(t), before = t.digest();
  for (const spot of ['__proto__', 'constructor', 'pier by the bait shop'] as const) {
    // @ts-expect-error malformed command at the import boundary
    assert.equal(t.tell({ k: 'tell', from: JO, to: NELL, fact, spot }).ok, false);
    assert.equal(t.digest(), before);
  }
});
