import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Town } from '../../src/core/town/index.ts';
import { must, small } from './kit.ts';

function report(t: Town, subject = 3, value = 3, what = 'Boarding passes', because = '', at = t.now) {
  const observation = must(t, { k: 'fact', subject, what, value, seenBy: [1], because: because ? [because] : [] });
  t.advance(at);
  const retelling = must(t, { k: 'tell', from: 1, to: 2, fact: observation.id });
  return [observation.event, retelling.event];
}

test('the same speaker can tell the same listener two different things', () => {
  for (const change of ['value', 'subject', 'words', 'minute']) {
    const a = small(7), b = a.clone();
    const key = 'nell/count', at = a.now + 2;
    must(a, { k: 'chose', who: 1, key, option: 'first' });
    must(b, { k: 'chose', who: 1, key, option: 'again' });
    if (change === 'minute') b.advance(b.now + 1);
    const here = report(a, 3, 3, 'Boarding passes', key, at), there = report(b, change === 'subject' ? 4 : 3, change === 'value' ? 7 : 3,
      change === 'words' ? 'Trips' : 'Boarding passes', key, at);
    const before = [a.digest(), b.digest()];
    for (const [left, right] of [[a, b], [Town.unpack(a.pack()), Town.unpack(b.pack())]]) {
      const diff = left.apart(right), reverse = right.apart(left);
      for (const e of here) assert.ok(diff.only(0, e) && reverse.only(1, e), change);
      for (const e of there) assert.ok(diff.only(1, e) && reverse.only(0, e), change);
      assert.equal(diff.of(here[1])?.steps[1]?.event.id, here[0], change);
      assert.equal(diff.of(there[1], 'there')?.steps[1]?.event.id, there[0], change);
    }
    assert.deepEqual([a.digest(), b.digest()], before);
  }
});

test('the observation outlives the number assigned to it in either journal', () => {
  const a = small(7), b = a.clone();
  const extra = must(a, { k: 'fact', subject: 3, what: 'Size of crew', value: 4, seenBy: [1] });
  const here = report(a), there = report(b);
  const diff = a.apart(b);
  assert.ok(diff.only(0, extra.event));
  for (const e of here) assert.equal(diff.only(0, e), false);
  for (const e of there) assert.equal(diff.only(1, e), false);
  assert.deepEqual(diff.one, [2 * extra.event]);
});

test('the same note about someone else and plans for a different minute are distinct', () => {
  const a = small(7), b = a.clone();
  for (const [i, t] of [a, b].entries()) {
    must(t, { k: 'remember', who: 1, with: 3 + i, tone: 1, note: 'The red pen' });
    must(t, { k: 'goes', who: 1, on: t.now + 100 + i, note: 'On duty' });
  }
  const diff = a.apart(b);
  assert.equal(diff.same, 0);
  assert.equal(diff.one.length, 4);
});

test('a decision has a single key and may have several words in the answer', () => {
  const a = small(7), before = a.digest();
  assert.equal(a.tell({ k: 'chose', who: 1, key: 'jo/board the', option: 'ship' }).ok, false);
  assert.equal(a.digest(), before);
  const { event } = must(a, { k: 'chose', who: 1, key: 'jo/board', option: 'the ship' });
  assert.equal(a.event(event)?.note, 'jo/board the ship');
});
