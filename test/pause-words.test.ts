// The words round the edge of the game, tried on real labels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { at, DAY, START, YEAR } from '../src/core/clock.ts';
import { ago, dayText, nameOf, number, partingLine, placeLine, titled, told, trailLines, whenText, whereText, yearsOn } from '../src/play/pause/say.ts';
import type { About } from '../src/play/pause/facts.ts';

const NELL = { first: 'Nell', pron: 'she' as const }, KIT = { first: 'Kit', pron: 'he' as const };

test('a comparison counts anniversaries from the first evening, through year forty', () => {
  assert.equal(yearsOn(START + 18 * 60), 'that evening');
  assert.equal(yearsOn(START + DAY), 'the first year');
  assert.equal(yearsOn(START + YEAR - 1), 'the first year');
  assert.equal(yearsOn(START + YEAR), 'one year on');
  assert.equal(yearsOn(START + 29 * YEAR), 'twenty-nine years on');
  assert.equal(yearsOn(START + 30 * YEAR), 'thirty years on');
  assert.equal(yearsOn(START + 40 * YEAR), 'forty years on');
  assert.equal(yearsOn(START + 63 * YEAR), 'sixty-three years on');
});

test('a label becomes something somebody did', () => {
  for (const [say, did] of [
    ['Hold the boat', 'You held the boat.'], ['Take your hand off the cord', 'You took your hand off the cord.'], ['Go home', 'You went home.'], ['Just breathe', 'You just breathed.'], ['Go in and do my half', 'You went in and did your half.'], ['Blow it out and take it back', 'You blew it out and took it back.'],
    ['Hang the coat up and run', 'You hung the coat up and ran.'], ['Say nothing', 'You said nothing.'], ['Tell him you’ll let the house', 'You told him you’d let the house.'], ['See what’s in your pocket', 'You looked to see what was in your pocket.'], ['Stop: letting go', 'You picked “Stop: letting go.”'], ['Stop: count who gets left', 'You stopped counting who gets left.'],
    ['“It has to be six.”', 'You said, “It has to be six.”'], ['“Have you eaten?”', 'You said, “Have you eaten?”'], ['A BRIDGE', 'You wrote “A BRIDGE.”'], ['Omar’s got hold of something', 'You turned to Omar.'], ['Luz wants the one about the works', 'You told Luz the one about the works.'], ['Etta first', 'You put Etta first.'], ['Be asleep', 'You were asleep.'], ['One more', 'You picked “One more.”'],
  ] as const) assert.equal(told(say, 'you'), did);
  assert.equal(told('A key in a cold lock', 'you', 'under.gus'), 'You followed a key in a cold lock.');
});
test('and so it does for somebody else, who has hands of their own', () => {
  assert.equal(told('Take your hand off the cord', NELL), 'Nell took her hand off the cord.'); assert.equal(titled('Hold the boat', NELL), 'Nell held the boat'); assert.equal(titled('A BRIDGE', NELL), 'Nell wrote “A BRIDGE”'); assert.equal(told('Be asleep', { first: 'Wren', pron: 'she' }), 'Wren was asleep.');
  assert.equal(told('Tell him I made it', KIT), 'Kit told him he made it.'); assert.equal(told('Hold it yourself', KIT), 'Kit held it himself.'); assert.equal(told('Stay where you are', KIT), 'Kit stayed where he was.'); assert.equal(told('Tell him you’ll let the house', { first: 'Gus', pron: 'she' }), 'Gus told him she’d let the house.');
  // What cannot be turned round is said the way it was offered.
  assert.equal(told('Find somebody you know', KIT), 'Kit picked “Find somebody you know.”'); assert.equal(told('Don’t say anything', KIT), 'Kit didn’t say anything.');
});
test('where and when are said the way people say them', () => {
  const t = START + 18 * 60 + 12; assert.equal(whenText(t), 'Friday, October 14, 6:12 pm'); assert.equal(dayText(t + 11 * YEAR + 3 * DAY), 'Friday, October 17, eleven years on'); assert.match(dayText(t + YEAR + DAY), /, a year on$/); assert.equal(whenText(at(0, 0)), 'Saturday, January 1, 12:00 am');
  assert.equal(placeLine({ who: 'Nell', where: whereText('ferry', 'ferry.nell'), when: whenText(t), did: '' }), 'Nell, on the ferry. Friday, October 14, 6:12 pm.'); assert.equal(placeLine({ who: '', where: whereText('under'), when: whenText(t), did: '' }), 'Under the river, between one person and the next. Friday, October 14, 6:12 pm.');
  assert.equal(whereText('bus', 'bus.driver'), 'at the wheel of the bus'); assert.equal(whereText('bus', 'bus.seat3'), 'on the bus'); assert.equal(whereText('works', 'office.gus'), 'in the office at the works'); assert.equal(whereText('nowhere'), ''); assert.deepEqual([0, 7, 34, 60, 100].map(number), ['no', 'seven', 'thirty-four', 'sixty', '100']);
});
test('when it was kept', () => {
  const now = new Date(2026, 11, 25, 16, 12).getTime(), min = 6e4; assert.deepEqual([0, 30e3, min, 9 * min, 42 * min, 75 * min, 200 * min, 24 * 60 * min, 3 * 24 * 60 * min, 400 * 24 * 60 * min].map(d => ago(now - d, now)), ['just now', 'just now', 'a minute ago', 'nine minutes ago', '42 minutes ago', 'an hour ago', 'at 12:52 pm', 'yesterday at 4:12 pm', 'on December 22', 'on November 20, 2025']); assert.equal(ago(now + 5000, now), 'just now');
});
test('a history is called after what was done differently in it', () => {
  const t = START + 18 * 60 + 10, a: About = { id: 'b', first: 'Nell', pron: 'she', t, change: { ...NELL, t, did: 'Hold the boat', other: 'Take your hand off the cord' } }, from = { id: 'a', at: 4 };
  assert.equal(nameOf({ name: '' }), 'The first one'); assert.equal(nameOf({ name: 'Mine', from }, a), 'Mine'); assert.equal(nameOf({ name: '', from }, a), 'Nell held the boat'); assert.equal(partingLine(a, 'The first one'), 'In the first one, Nell took her hand off the cord.'); assert.equal(partingLine(a, 'Mine'), 'In “Mine,” Nell took her hand off the cord.');
  const same = { ...a, change: undefined, grew: { first: 'Nell', t } }; assert.equal(nameOf({ name: '', from }, same), 'Nell again, 6:10 pm'); assert.equal(partingLine(same, 'The first one'), 'The same as before, so far.'); assert.equal(partingLine({ ...same, waiting: true }, 'The first one'), ''); assert.equal(partingLine({ ...same, small: true }, 'The first one'), 'Only small things are different so far.');
  assert.equal(nameOf({ name: '', from: { id: 'a', at: 0 } }, same), 'The first evening again'); assert.equal(nameOf({ name: '', from }), 'Another one'); assert.equal(partingLine({ ...a, change: { ...a.change!, other: undefined } }, 'The first one'), 'In the first one, it never came up.');
});
test('a thing is its trail of hands', () => {
  const k = { id: 'hands', name: 'The hands book', now: START + 14 * YEAR, trail: [{ t: START, who: 'Gus', how: 'She made it on the office copier.' }, { t: START + 11 * YEAR, who: 'Dell', how: 'It was on the porch for him.' }] };
  assert.deepEqual(trailLines(k).map(l => l.who), ['Gus, for eleven years.', 'Then Dell.']); assert.deepEqual(trailLines({ ...k, trail: k.trail.slice(0, 1) }).map(l => l.who), ['Gus, for fourteen years now.']); assert.deepEqual(trailLines({ ...k, now: START + 9 * 60, trail: k.trail.slice(0, 1) }).map(l => l.who), ['Gus.']);
  assert.deepEqual(trailLines({ ...k, now: START, trail: [{ t: START, who: 'Kit', how: 'It lives in his pocket.' }, { t: START + 9, who: 'Jo', how: 'Kit put it in her hand.' }] }), [{ who: 'Kit.', how: '' }, { who: 'Then Jo.', how: 'Kit put it in her hand.' }]);
});
