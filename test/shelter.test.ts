import assert from 'node:assert/strict';
import test from 'node:test';
import { myQuirk, quirk } from '../src/content/folk.ts';
import { askAtShelter } from '../src/content/shelter.ts';
import type { PersonView } from '../src/core/town/types.ts';
import { whoElse } from '../src/content/life.ts';
import { Scene } from '../src/core/scene.ts';
import { newWorld, packWorld, unpackWorld } from '../src/core/world.ts';
import { Town } from '../src/core/town/index.ts';
import { small } from './town/kit.ts';

// Exercise the actual "who" choice with a fresh home on each visit.
// Names alone don't make two answers different.
function meeting(seed: number) {
  const t = small(seed), w = newWorld(seed, () => t);
  const me = t.living().find(p => p >= 64 && t.person(p)!.age >= 18)!;
  const s = new Scene('life', w).cut('home', me, 'home.door'), before = s.t;
  const done = whoElse(s, me).next();
  assert.ok(done.done && done.value && done.value !== me);
  const who = done.value, visitor = t.person(me)!.first, resident = t.person(who)!.first;
  const lines = s.beats.filter(b => b.b === 'say');
  assert.equal(w.t - before, 50);
  // Strip even the way the name is offered, including a separate beat.
  const answer = lines.filter(b => b.who === who)
    .map(b => b.text.replace('I’m ' + resident + '. ', ''))
    .filter(l => !l.includes(resident)).join(' ');
  return { w, who, me, visitor, resident, s, lines, answer };
}

test('a row of people on the bench does not give one answer with a different name', () => {
  const replies = new Set<string>();
  for (let i = 1; i <= 24; i++) replies.add(meeting(i).answer);
  assert.ok(replies.size >= 12, replies.size + ' replies to 24 visits');
});

test('what the listener remembers being asked is what the visitor actually asked', () => {
  for (const seed of [3, 4, 9, 12]) {
    const { w, me, who, visitor, resident, lines, s } = meeting(seed);
    assert.equal(lines[0].who, me);
    assert.ok(lines[0].text.includes(visitor));
    assert.match(lines[0].text, /what.*waiting/i);
    assert.ok(lines.some(b => b.who === who && b.text.includes(resident)));
    for (const line of lines) assert.equal(line.to, line.who === me ? who : me);
    assert.ok(!s.beats.some(b => b.b === 'think' && b.text.includes('seen the coat')));
    const memo = w.town.person(who)!.memories.find(m => m.with === me)!;
    assert.ok(memo && memo.tone === 40);
    const restored = unpackWorld(packWorld(w), () => small(seed), p => Town.unpack(p));
    assert.deepEqual(restored.town.person(who)!.memories.find(m => m.with === me), memo);
    assert.equal(restored.digest(), w.digest());
  }
});

type Temper = PersonView['temper'];
type Want = PersonView['want']['kind'];
const errands: Exclude<Want, 'rest'>[] = ['work', 'better', 'train', 'move', 'mend', 'care', 'company', 'leave'];
function shelter(temper: Temper, kind: Want, hide = false) {
  const town = small(7), s = new Scene('life', newWorld(7, () => town));
  const resident = town.person(148)!, visitor = town.person(64)!;
  const other: PersonView = {
    ...resident, temper, want: { kind, about: hide ? 155 : 0 },
    ...(hide ? { cash: -182045, short: 45123, health: 28, job: null, home: null, household: [182] } : {}),
  };
  askAtShelter(s, visitor, other);
  return { beats: s.beats, stage: s.stage };
}

test('a resident who declines the question keeps even the pause and the eyes private', () => {
  const guarded: Temper = [1, 9, 2, 9, 8];
  const first = shelter(guarded, 'rest');
  assert.deepEqual(first.beats.filter(b => b.b === 'say').map(b => b.text).slice(1),
    ['I’m Dorothea. Can we leave it there?', 'Sure.']);
  assert.equal(first.stage.cast[148].gaze, null);
  for (const want of ['rest', ...errands] as const) assert.deepEqual(shelter(guarded, want, true), first);
});

test('an intention changes the answer, its private subject and household do not', () => {
  const styles: Temper[] = [[1, 2, 1, 0, 1], [7, 1, 8, 2, 7], [8, 5, 3, 4, 2]];
  const answers = new Set<string>();
  for (const kind of errands) for (const temper of styles) {
    const reply = shelter(temper, kind);
    assert.deepEqual(shelter(temper, kind, true), reply);
    assert.equal(reply.stage.cast[148].gaze, 'p:64');
    const lines = reply.beats.filter(b => b.b === 'say').slice(1).map(b => b.text);
    const answer = lines.find(l => !l.includes('Dorothea')) ?? lines[0].replace('I’m Dorothea. ', '');
    assert.ok(answer && !/since March|on nights|a prescription|my mother|an offer in|a letter/i.test(answer));
    assert.ok(!answers.has(answer), answer);
    answers.add(answer);
  }
});

test('the same unfinished horse turns up outside, on the bench and inside a life', () => {
  const { w, who, answer } = meeting(7);
  assert.equal(who, 148);
  assert.match(quirk(w, who), /same horse/);
  assert.match(answer, /horse.*knees/);
  assert.match(myQuirk(w, who), /horse.*legs/);
});
