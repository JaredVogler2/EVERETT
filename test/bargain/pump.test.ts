import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../../src/core/bargain/check.ts';
import { BILL, HABITS, HOUSES, agreeTo, forecast, habitual, mind, pump, rain, reckon, step, tapOf, think, view, weeks } from '../../src/core/bargain/pump.ts';
import type { Act, Habit, Left, Pump, Rain, Rules, Seen, Side, View } from '../../src/core/bargain/pump.ts';
import { chance, pick, roll } from '../../src/core/dice.ts';
import { bestByTrying } from './reference.ts';

const NONE: Rules = { gauge: false, tin: 0 }, DIAL: Rules = { gauge: true, tin: 0 }, TIN: Rules = { gauge: false, tin: 6000 }, BOTH: Rules = { gauge: true, tin: 6000 };
const [EMELINE, WALT] = HOUSES;

test('a missed week is as bad as the weather makes it', () => {
  const table = [0, 1, 2].map(left => [0, 1, 2, 3].map(fell => tapOf(left as Left, fell as Rain)[0]).join(''));
  assert.deepEqual(table, ['cccb', 'ccbd', 'cbdd']);        // done, missed once, missed twice; dry, showers, wet, storm
  const found = [0, 0, 0, 0], sky = [0, 0]; for (let s = 1; s <= 40; s++) for (let w = 0; w < 500; w++) { found[rain(s, w)]++; sky[forecast(s, w) ? 1 : 0]++; }
  assert.ok(Math.abs(sky[1] / 20000 - .4) < .012); assert.ok(Math.abs(found[3] / 20000 - (.6 * .01 + .4 * .15)) < .006);
});

test('every cent of it is somebody’s, and nobody’s habits move the weather', () => {
  for (let s = 1; s <= 40; s++) {
    const rules = pick([NONE, DIAL, TIN, BOTH], s, 'rules'); let p = pump(s, rules, (s % 2) as Side), q = p; const paid = [0, 0]; let tin = 0;
    for (let w = 0; w < 400; w++) {
      if (chance(1, 60, s, 'new rules', w)) { const r = pick([NONE, DIAL, TIN, BOTH], s, 'rules', w); p = agreeTo(p, r); q = agreeTo(q, r); }
      p = step(p, chance(1, 2, s, 'does', w) ? 'keep' : 'skip'); q = step(q, 'keep'); const x = p.weeks.at(-1)!, y = q.weeks.at(-1)!;
      assert.deepEqual([x.fell, x.unsettled, x.who], [y.fell, y.unsettled, y.who]);
      for (const h of HOUSES) paid[h.side] += (x.who === h.side && x.act === 'keep' ? h.work : 0) + (x.tap === 'brown' ? h.brown : x.tap === 'dry' ? h.dry + BILL / 2 : 0) + (x.who === h.side ? x.fined : -x.fined); tin += x.fined;
      assert.deepEqual([...p.spent], paid);
    }
    assert.equal(p.turns[0] + p.turns[1], 400); assert.ok(rules.tin === 0 || tin >= 0); assert.ok(p.weeks.length <= 520);
  }
});

test('a year at a time or a week at a time', () => {
  for (const [a, b] of [['self', 'self'], [HABITS.grudge, HABITS.fair], [HABITS.counts, HABITS.bargain]] as const) for (let s = 1; s <= 6; s++) {
    const minds = [mind(a, 0), mind(b, 1)] as const, once = weeks(pump(s, NONE), 200, minds); let p = pump(s, NONE); for (let n = 0; n < 200; n += 8) p = weeks(p, 8, minds); assert.deepEqual(p, once);
    assert.deepEqual(weeks(structuredClone(pump(s, NONE)), 200, minds), once);
  }
});

test('nobody acts on what the tap did not say', () => {
  let quiet = 0, told = 0;
  for (let s = 1; s <= 60; s++) for (const rules of [NONE, TIN]) {
    // Two worlds. In one of them the other one does it, and in the other they only say so.
    const me = (s % 2) as Side; let a = pump(s, rules, me), b = a;
    for (let w = 0; w < 60; w++) {
      const va = view(a, me), vb = view(b, me), same = JSON.stringify(va) === JSON.stringify(vb);
      if (!same) { const x = va.weeks.at(-1)!, y = vb.weeks.at(-1)!; assert.notDeepEqual([x.tap, x.fined], [y.tap, y.fined]); told++; break; }
      quiet++; assert.ok(va.weeks.every(k => (k.act === null) === (k.who !== me) && k.left === null));
      if (va.mine) { const t = think(HOUSES[me], va); assert.deepEqual(think(HOUSES[me], vb), t); for (const h of Object.values(HABITS)) assert.equal(habitual(h, va), habitual(h, vb)); a = step(a, t.act); b = step(b, t.act); }
      else { a = step(a, 'keep'); b = step(b, chance(1, 3, s, 'lapse', w) ? 'skip' : 'keep'); }
    }
  }
  assert.ok(quiet > 900 && told > 60, `${quiet} weeks alike, ${told} times it came out`);
  // A dial put up today has nothing to say about last month.
  let p = weeks(pump(9, NONE), 20, [mind('self', 0), mind('self', 1)]); p = step(agreeTo(p, DIAL), 'skip'); const v = view(p, p.turn); assert.ok(v.weeks.slice(0, 20).every(w => w.left === null)); assert.notEqual(v.weeks[20].left, null);
});

/** Two weeks gone by: their own, done, in showers. Then the other one's, done, in a storm. */
const stormy = (me: Side, rules: Rules, unsettled: boolean): View => {
  const other = 1 - me as Side, w = (week: number, who: Side, fell: Rain, act: Act | null): Seen => ({ week, who, unsettled: fell > 1, fell, tap: tapOf(0, fell), act, left: rules.gauge ? 0 : null, fined: 0 });
  return { me, week: 2, mine: true, unsettled, rules, weeks: [w(0, me, 1, 'keep'), w(1, other, 3, null)] };
};
const monday = (me: Side, rules: Rules, unsettled: boolean): View => ({ me, week: 0, mine: true, unsettled, rules, weeks: [] });

test('one storm, one brown tap, and two people sure of opposite things', () => {
  const open = [reckon(EMELINE, monday(0, NONE, false)).other, reckon(WALT, monday(1, NONE, false)).other], after = [reckon(EMELINE, stormy(0, NONE, false)), reckon(WALT, stormy(1, NONE, false))];
  // She remembers it stormed, and that it would have run dry if he had not been out there. He turns on the tap.
  assert.ok(after[0].other > open[0] + 100 && after[0].sore === 0); assert.ok(after[1].other < open[1] - 200 && after[1].sore === 1000);
  // A dial on the wall settles it.
  const dial = reckon(WALT, stormy(1, DIAL, false)); assert.ok(dial.other > open[1] && dial.sore === 0);
});

test('what is worth risking depends on who can see and what it would cost', () => {
  // Emeline, a settled week. Without a dial nobody would know. With one Walt would.
  assert.equal(think(EMELINE, monday(0, NONE, false)).act, 'skip'); assert.equal(think(EMELINE, monday(0, DIAL, false)).act, 'keep');
  // Walt, a settled week, after that storm. Sixty dollars in the tin is worth getting the brush out for.
  assert.equal(think(WALT, stormy(1, NONE, false)).act, 'skip'); assert.equal(think(WALT, stormy(1, TIN, false)).act, 'keep');
  assert.equal(think(WALT, monday(1, NONE, true)).act, 'keep');
  const t = think(WALT, stormy(1, TIN, false)); for (const c of t.considered) assert.equal(Object.values(c.parts).reduce((a, b) => a + b, 0), c.cents); assert.ok(t.considered[0].cents <= t.considered[1].cents);
  // Ten years of it. The dial shows her which weeks he leaves, so she does more of it herself, and it costs her more to know.
  const years = (rules: Rules): number[] => { const n = [0, 0, 0, 0]; for (let s = 1; s <= 12; s++) { const p = weeks(pump(s, rules, (s % 2) as Side), 520, [mind('self', 0), mind('self', 1)]); n[0] += p.spent[0] / 12 / 520; n[1] += p.spent[1] / 12 / 520; n[2] += p.kept[0] / 12 / 260; n[3] += p.dry / 12 / 10; } return n; };
  const blind = years(NONE), dial = years(DIAL), both = years(BOTH); assert.ok(dial[2] > .95 && blind[2] < .9); assert.ok(dial[0] > blind[0] + 200 && dial[1] < blind[1]); assert.ok(dial[3] < blind[3]);
  // Everything done, everything seen, everything enforced: and it is the dearest of the lot.
  assert.ok(both[0] + both[1] > dial[0] + dial[1] + 500 && dial[0] + dial[1] > blind[0] + blind[1]);
});

test('a storm can start a feud that a dial would have stopped', () => {
  let feud = 0, peace = 0, dry = 0;
  for (let s = 1; s <= 20; s++) { const minds = [mind(HABITS.grudge, 0), mind(HABITS.grudge, 1)] as const, a = weeks(pump(s, NONE), 520, minds), b = weeks(pump(s, DIAL), 520, minds); if (a.kept[0] + a.kept[1] < 260) feud++; if (b.kept[0] + b.kept[1] === 520) peace++; dry += a.dry - b.dry; const first = a.weeks.findIndex(w => w.tap !== 'clear'); assert.equal(a.weeks[first].act, 'keep', 'they fell out over a week that was done'); }
  assert.equal(feud, 20); assert.equal(peace, 20); assert.ok(dry > 1500);
});

test('when neither of them could do better by doing anything else', () => {
  const pair = (h: Habit, rules: Rules) => check(h, h, rules), sum = (v: ReturnType<typeof pair>): number => v.weekly[0] + v.weekly[1];
  // With nothing between them: each does it only when it is that or no water. With a tin: whenever it matters. With both: every week, whether it needs it or not.
  const counts = pair(HABITS.counts, NONE), weather = pair(HABITS.weather, TIN), steady = pair(HABITS.steady, BOTH);
  assert.ok(counts.equilibrium && weather.equilibrium && steady.equilibrium && weather.credible && steady.credible); assert.ok(sum(weather) < sum(counts) - 200 && sum(steady) > sum(counts) + 800);
  for (const [h, rules] of [[HABITS.weather, NONE], [HABITS.steady, NONE], [HABITS.steady, DIAL], [HABITS.steady, TIN], [HABITS.weather, BOTH]] as const) { const v = pair(h, rules); assert.ok(!v.equilibrium && Math.max(...v.least) > 100, h.name); }
  // A dial and a threat will do it. But somebody with seedlings would not carry the threat out.
  const threat = pair(HABITS.bargain, DIAL); assert.ok(threat.equilibrium && !threat.credible); assert.equal(sum(threat), sum(weather));
  // Too little in the tin and it is not worth the walk. Too much and they are out there cleaning a clean strainer.
  assert.deepEqual([4000, 6000, 10000].map(tin => pair(HABITS.weather, { gauge: false, tin }).equilibrium), [false, true, false]);
});

test('the check agrees with trying every rule there is', () => {
  // Worked out separately, by brute force, over every rule somebody could follow against somebody who only goes by the forecast.
  for (const [rules, holds] of [[NONE, false], [TIN, true], [BOTH, false]] as const) {
    const v = check(HABITS.weather, HABITS.weather, rules);
    for (const who of holds ? [0, 1] as const : [rules.gauge ? 0 : 1] as const) { const r = bestByTrying(who, rules.gauge, rules.tin); assert.equal(r.tried, 64); assert.ok(r.gain >= v.least[who] - 1 && r.gain <= v.most[who] + 1, `${r.gain} in ${v.least[who]}..${v.most[who]}`); if (holds) assert.ok(r.gain < 1); }
    assert.equal(v.equilibrium, holds);
  }
  // And the costs are the ones that turn up.
  for (const [h, rules] of [[HABITS.weather, TIN], [HABITS.steady, NONE], [HABITS.idle, NONE], [HABITS.counts, DIAL]] as const) {
    const v = check(h, h, rules), n = 100; const got = [0, 0]; for (let s = 1; s <= n; s++) { const p = weeks(pump(s, rules, (s % 2) as Side), 260, [mind(h, 0), mind(h, 1)]); got[0] += p.spent[0] / n / 260; got[1] += p.spent[1] / n / 260; }
    for (const i of [0, 1]) assert.ok(Math.abs(got[i] - v.weekly[i]) < 60 + v.weekly[i] / 25, `${h.name}: ${got[i]} against ${v.weekly[i]}`);
  }
});

test('any temper at all gives an answer, and the same one twice', () => {
  const acts = { keep: 0, skip: 0 };
  for (let k = 0; k < 1500; k++) {
    const side = (k % 2) as Side, h = { ...HOUSES[side], temper: [0, 1, 2, 3, 4].map(i => roll(10, 5, 'temper', k, i)) as unknown as typeof EMELINE.temper }; let p: Pump = pump(k, pick([NONE, DIAL, TIN, BOTH], 5, 'rules', k), side); for (let w = roll(12, 5, 'weeks', k) * 2; w > 0; w--) p = step(p, chance(2, 3, 5, 'act', k, w) ? 'keep' : 'skip');
    const v = view(p, side), t = think(h, v); assert.ok(v.mine); acts[t.act]++; assert.deepEqual(think(h, structuredClone(v)), t); assert.equal(t.reckoning.left[0] + t.reckoning.left[1] + t.reckoning.left[2], 1000);
    assert.ok(t.reckoning.other >= 0 && t.reckoning.other <= 1000 && t.reckoning.left.every(x => x >= 0) && t.considered.every(c => Object.values(c.parts).every(Number.isInteger)));
  }
  assert.ok(acts.keep > 200 && acts.skip > 200, JSON.stringify(acts));
});
