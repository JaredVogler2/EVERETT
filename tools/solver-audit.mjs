// Keep the histories tiny enough to try every answer. Use the production
// search over the two-date study, with a yield at each replay to simulate a
// player taking another action. The real scene suite is test/butterfly.test.ts.
//   node tools/solver-audit.mjs
import assert from 'node:assert/strict';
import { smallest } from '../src/core/butterfly.ts';
import { timeline } from '../study/butterfly.mjs';

const options = [
  ['sail', 'wait'], ['keep', 'give'], ['leave', 'hold'],
  ['freight', 'show', 'workshop'], ['kitCargo', 'kitShow', 'coach'], ['home', 'stay'],
];
const histories = options.reduce((rows, group) => rows.flatMap(r => group.map(x => [...r, x])), [[]]).map(timeline);
const index = new Map(histories.map(h => [h.actions.join(), h]));
const names = Object.keys(histories[0].facts);
const goals = names.map(id => ({ id, settled: () => true, met: w => w.facts[id], touches: [] }));
const queries = [
  ...Array.from({ length: 16 }, (_, bits) => names.slice(0, 4).filter((_, i) => bits & 1 << i)),
  ...names.slice(4).map(k => [k]),
  ...names.flatMap((a, i) => names.slice(Math.max(i + 1, 4)).map(b => [a, b])),
  ['story', 'freight', 'apprentice'], ['show', 'apprentice', 'ari', 'child'],
];
assert.equal(histories.length, 144);
assert.equal(queries.length, 113);

function world(actions) {
  const decisions = actions.map((chosen, i) => ({
    key: String(i), ask: String(i), t: i, who: i, chosen, touches: [],
    options: options[i].map(id => ({ id })),
  }));
  return { decisions, facts: index.get(actions.join()).facts };
}
function study(history, interruptible = false) {
  const base = world(history.actions);
  return {
    here: 'a', log: [...history.actions], lived: () => base,
    list() { return [{ id: 'a', length: this.log.length }]; },
    *imagine(changes, until, { after }) {
      const policy = { ...after?.changes, ...changes };
      const next = world(history.actions.map((x, i) => policy[i] ?? x));
      assert.ok(until(next));
      if (interruptible) yield { k: 'work', say: 'replay' };
      return { world: next, changes: policy };
    },
  };
}
function finish(it) {
  for (let i = 0; i < 1000; i++) {
    const r = it.next();
    if (r.done) return r.value;
  }
  throw Error('The study search did not end.');
}

// Unlike the search, the oracle looks directly at the complete set of
// histories, then counts edits, lost facts and the order of the six choices.
const totals = { queries: 0, checked: 0, already: 0, none: 0, found: 0, ties: 0, needed: 0 };
for (const base of histories) {
  const game = study(base);
  const all = histories.map((h, order) => ({
    h, order, distance: h.actions.filter((a, i) => a !== base.actions[i]).length,
    lost: names.filter(k => base.facts[k] && !h.facts[k]).length,
    same: h.actions.slice(0, 3).every((a, i) => a === base.actions[i]),
  })).sort((a, b) => a.distance - b.distance || a.lost - b.lost || a.order - b.order);
  for (const lock of [false, true]) {
    const candidates = all.filter(x => !lock || x.same);
    for (const want of queries) {
      const v = finish(smallest(game, goals, { want, fixed: d => lock && Number(d.key) < 3 }));
      const feasible = candidates.filter(x => want.every(k => x.h.facts[k]));
      const best = feasible[0]?.distance ?? null;
      const ordered = feasible.filter(x => best && x.distance === best).map(x => x.h.actions.join());
      const found = [v.finding, ...v.ties].filter(Boolean).map(f => f.imagined.world.decisions.map(d => d.chosen).join());
      const label = [base.actions, want, lock].join(' / ');
      assert.equal(v.why, best === null ? 'none' : best ? 'found' : 'already', label);
      assert.equal(v.exact, true, label);
      assert.equal(v.changes, best, label);
      assert.deepEqual(found, ordered, label);
      assert.deepEqual(v.needed, Array(best ?? 0).fill(true), label);
      assert.equal(v.checked, v.layers.reduce((n, k) => n + k, 0), label);
      totals.queries++; totals[v.why]++; totals.checked += v.checked;
      totals.needed += v.needed.length;
      if (found.length > 1) totals.ties++;
    }
  }
}
console.log(totals);

// Intervene at both ends of each search and during a replay. An accepted
// answer must never belong to an earlier state of the player's branch.
let attempts = 0, stale = 0;
for (const base of histories) {
  const want = names.filter(k => !base.facts[k]).slice(0, 2);
  const full = smallest(study(base, true), goals, { want });
  let n = 0;
  while (!full.next().done) assert.ok(++n < 1000);
  for (const stop of new Set([1, 2, Math.ceil(n / 2), n - 1, n])) {
    const g = study(base, true), it = smallest(g, goals, { want });
    for (let j = 0; j < stop; j++) assert.equal(it.next().done, false);
    g.log.push('onward');
    const v = finish(it);
    attempts++;
    if (v.why !== 'stale') continue;
    stale++;
    assert.equal(v.finding, null);
    assert.equal(v.changes, null);
    assert.equal(v.exact, false);
    assert.deepEqual(v.needed, []);
    assert.deepEqual(v.ties, []);
    assert.equal(v.checked, v.layers.reduce((sum, k) => sum + k, 0));
  }
}
console.log({ attempts, stale });
assert.equal(stale, attempts, 'a changed history received an answer from a previous state');
