import test from 'node:test';
import assert from 'node:assert/strict';
import {create, choose, fork, read} from '../study/crossing.mjs';

const play = (...actions) => actions.reduce(choose, create());
const choices = [['sail', 'wait'], ['keep', 'give'], ['leave', 'hold']];

// Independent timetable oracle. Column order: Nell, Ruth, ferry, bus, station,
// transfers, train riders, Ari, passengers aboard, token passage, landing.
const rows = [
  ['sail', 'leave', 19, 20, 30, 6, 3, false,  9, 'launch', 32],
  ['sail', 'hold',  19, 23, 33, 6, 0, true,  10, 'launch', 32],
  ['wait', 'leave', 23, 20, 30, 0, 3, false,  3, 'ferry',  23],
  ['wait', 'hold',  23, 23, 33, 6, 0, true,  10, 'ferry',  23],
];

for (const [pilot, driver, ferry, bus, station, riders, train, ari, count, ride, at] of rows) {
  for (const worker of choices[1]) {
    const actions = [pilot, worker, driver];
    test(actions.join(' / '), () => {
      const original = play(...actions);
      const result = read(original);
      assert.deepEqual(result.actions, actions);
      assert.equal(result.step, 3);
      assert.deepEqual(result.options, []);
      assert.deepEqual(
        [result.ferryAt, result.busAt, result.stationAt, result.transfers,
          result.trainMade, result.ariAboard, result.busCount, result.ride, result.rideAt],
        [ferry, bus, station, riders, train, ari, count, ride, at],
      );
      assert.equal(result.tokenTo, worker === 'keep' ? 'Kit' : 'Jo');
      assert.equal(result.kitHomeTonight, worker === 'keep');
      assert.equal(result.joHomeTonight, worker === 'give');
      assert.equal(result.kitOnTime, worker === 'keep' && pilot === 'wait');
      assert.equal(result.joOnTime, worker === 'give' && pilot === 'wait');

      // The entire journal is reproducible. Every cause precedes its effect.
      assert.deepEqual(read(JSON.parse(JSON.stringify(original))), result);
      const seen = new Set();
      let time = 0;
      for (const event of result.events) {
        assert.ok(!seen.has(event.id));
        assert.ok(event.at >= time);
        for (const cause of event.causes) assert.ok(seen.has(cause), cause);
        seen.add(event.id);
        time = event.at;
      }
      for (const length of [0, 1, 2]) {
        const prefix = read(play(...actions.slice(0, length)));
        assert.deepEqual(prefix.options, choices[length]);
        assert.deepEqual(result.events.slice(0, prefix.events.length), prefix.events);
        assert.equal(prefix.trainMade, null);
        assert.equal(prefix.transfers, null);
        if (length < 2) assert.equal(prefix.tokenTo, null);
      }

      // Every one-choice intervention must match a clean replay, and be reversible.
      for (const [index, options] of choices.entries()) {
        const alternate = options.find(action => action !== actions[index]);
        const changed = fork(original, index, alternate);
        const counterfactual = actions.slice();
        counterfactual[index] = alternate;
        assert.deepEqual(read(changed), read(play(...counterfactual)));
        assert.deepEqual(fork(changed, index, actions[index]), original);
        assert.deepEqual(read(original), result);
      }
    });
  }
}

test('boarding on the cutoff minute counts for both crossings', () => {
  const state = read(play('wait', 'give', 'hold'));
  const at = id => state.events.find(event => event.id === id).at;
  assert.equal(at('quay'), state.ferryLeavesAt);
  assert.equal(at('fare'), state.ferryLeavesAt);
  assert.equal(state.ride, 'ferry');
  assert.equal(at('ferry'), state.busAt);
  assert.equal(state.transfers, 6);
  assert.equal(state.busCount, 10);
  assert.ok(at('ruth') < at('ferry'));
  assert.ok(at('ruth') < at('ari'));
});

test('changes to returned objects or imported saves cannot corrupt a prior life', () => {
  const branch = play('sail', 'keep');
  const state = read(branch);
  assert.throws(() => branch.actions.push('leave'), TypeError);
  assert.throws(() => state.options.reverse(), TypeError);
  assert.throws(() => state.events[0].at++, TypeError);
  assert.throws(() => state.events[1].causes.push('ari'), TypeError);
  const imported = JSON.parse(JSON.stringify(branch));
  const next = choose(imported, 'leave');
  imported.actions[0] = 'wait';
  assert.equal(read(next).late, false);
  assert.deepEqual(read(branch), state);
});

test('reject incompatible saves, wrong moves, invalid forks and extra decisions', () => {
  const game = play('sail', 'give', 'hold');
  for (const branch of [null, {}, {version: 2, actions: []}, {version: 1, actions: 'sail'},
    {version: 1, actions: new Array(1)}, {version: 1, actions: ['wait', 'hold']},
    {version: 1, actions: [...game.actions, 'hold']}]) {
    assert.throws(() => read(branch));
  }
  assert.throws(() => choose(create(), 'keep'), RangeError);
  assert.throws(() => choose(game, 'hold'), RangeError);
  assert.throws(() => fork(game, 0, 'sail'), RangeError);
  assert.throws(() => fork(game, 0, 'give'), RangeError);
  for (const index of [-1, 0.5, 3, '0', NaN]) assert.throws(() => fork(game, index, 'wait'), RangeError);
});
