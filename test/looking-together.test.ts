import assert from 'node:assert/strict';
import { test } from 'node:test';
import { life } from '../src/content/life.ts';
import { clockText, dateText, DAY } from '../src/core/clock.ts';
import { Scene } from '../src/core/scene.ts';
import { Town } from '../src/core/town/index.ts';
import { newWorld } from '../src/core/world.ts';
import { must, small } from './town/kit.ts';

/** Live through breakfast to the first question. Hide only the appointment
 * from the storyteller on a second pass, leaving the actual diary intact. */
function morning(town: Town, me: number, hide = false, returning = false) {
  const copy = town.clone(), plate = copy.plate.bind(copy);
  if (hide) copy.plate = p => { const today = plate(p); if (today) delete today.lookingTogether; return today; };
  const w = newWorld(town.seed, () => copy);
  w.t = town.now; w.story.arg.life = me;
  if (returning) w.story.lives.push({ who: me, from: w.t - DAY, scenes: ['life'], deeds: [] });
  const scene = new Scene('life', w), day = life(scene);
  let r = day.next(); while (!r.done && r.value.k === 'work') r = day.next();
  assert.ok(!r.done && r.value.k === 'ask');
  const thoughts = scene.beats.flatMap(b => b.b === 'think' && b.text.includes('two keys') ? [b.text] : []);
  return { thoughts, question: r.value, digest: w.digest() };
}

test('both can remember their appointment without changing the first decision or the town', () => {
  const town = small(7, 2), date = town.queue(Infinity).find(e => e.what === 'couple' && !e.stale && e.arg < 0 && e.t > town.now + 14 * DAY);
  assert.ok(date);
  const p = date.who, q = -date.arg;
  for (const [me, other] of [[p, q], [q, p]]) {
    const seen = morning(town, me), hidden = morning(town, me, true);
    assert.deepEqual(seen.thoughts, [`${dateText(date.t)}, ${clockText(date.t)}. ${town.person(other)!.first} and I said we’d look for a place. I’d like two keys to the same door.`]);
    assert.deepEqual({ ...seen, thoughts: [] }, hidden);
    assert.deepEqual(morning(Town.unpack(town.pack()), me), seen);
  }
  must(town, { k: 'leave', who: q });
  assert.deepEqual(morning(town, p).thoughts, []);
});

test('a returning resident thinks of next Saturday at breakfast, once', () => {
  const town = small(7, 2), date = town.queue(Infinity).find(e => e.what === 'couple' && !e.stale && e.arg < 0 && e.t > town.now + 14 * DAY);
  assert.ok(date);
  const reminder = () => morning(town, date.who, false, true).thoughts;
  town.advance(date.t - 9 * DAY);
  assert.deepEqual(reminder(), []);
  town.advance(date.t - 8 * DAY);
  assert.equal(reminder().length, 1);
  assert.deepEqual({ ...morning(town, date.who, false, true), thoughts: [] }, morning(town, date.who, true, true));
  town.advance(date.t - 7 * DAY);
  assert.deepEqual(reminder(), []);
});
