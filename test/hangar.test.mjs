import test from 'node:test';
import assert from 'node:assert/strict';
import {create, choose, fork} from '../study/crossing.mjs';
import {plan} from '../study/hangar.mjs';

const trip = (...actions) => actions.reduce(choose, create());
const sample = trip('wait', 'keep', 'hold');
const shift = ['freight', 'kitCargo', 'home'];

test('fixture work overlaps checks, but an unfinished workshop rolls over', () => {
  const s = plan(sample, shift);
  assert.deepEqual(s.jobs, [
    {id:'freight', start:0, end:40, check:40, finish:65},
    {id:'show', start:40, end:100, check:100, finish:120},
    {id:'workshop', start:100, end:145, check:145, finish:160},
  ]);
  assert.equal(s.homeBy, 155);
  assert.ok(s.freightOnTime && s.showOnTime && s.atFlight);
  assert.equal(s.workshopDone, false);
  const close = plan(sample, ['freight','kitCargo','stay']);
  assert.deepEqual(close.jobs, s.jobs);
  assert.ok(close.workshopDone && !close.atFlight);
  assert.equal(close.trained, false);
});

test('one changed childhood decision can turn a missed cutoff into an exact handoff', () => {
  const history = trip('wait','keep','leave');
  const moves = ['workshop','coach','stay'];
  const withKit = plan(history, moves);
  const withJo = plan(fork(history, 1, 'give'), moves);
  assert.equal(withKit.freightAt, 120);
  assert.equal(withJo.freightAt, 125);
  assert.ok(withKit.freightOnTime && !withJo.freightOnTime);
  assert.ok(withKit.trained && withJo.trained);
  assert.equal(withKit.homeBy, 140);
  assert.equal(plan(fork(history, 0, 'sail'), moves).homeBy, 155);
});

test('a tool partnership changes the airshow handoff without removing required checks', () => {
  const moves = ['freight','coach','home'];
  const withTool = plan(fork(sample, 2, 'leave'), moves);
  const withAri = plan(sample, moves);
  assert.ok(withTool.tool && !withTool.ari);
  assert.ok(withAri.ari && !withAri.tool);
  assert.equal(withTool.showAt, 135);
  assert.equal(withAri.showAt, 140);
  assert.ok(withTool.showOnTime && !withAri.showOnTime);
  assert.ok(withTool.showReleased && withAri.showReleased);
});

test('replay every crossing and shift, counting only consequences', t => {
  const goals = ['freightOnTime','showOnTime','trained','atFlight',
    'freightReleased','showReleased','workshopDone'];
  const outcomes = new Set(), primary = new Set();
  const successes = goals.map(() => 0);
  let cases = 0;
  for (const pilot of ['sail','wait']) for (const hand of ['keep','give']) for (const driver of ['leave','hold']) {
    const past = trip(pilot, hand, driver);
    assert.deepEqual(plan(past).options, ['freight','show','workshop']);
    for (const first of plan(past).options) {
      const draft = plan(past,[first]);
      assert.deepEqual(draft.options, ['kitCargo','kitShow','coach']);
      assert.equal(draft.freightAt, null);
      for (const prep of draft.options) {
        const forecast = plan(past,[first,prep]);
        assert.deepEqual(forecast.options, ['home','stay']);
        assert.ok(goals.every(k => forecast[k] === null));
        for (const exit of forecast.options) {
          const choices = [first,prep,exit];
          const row = plan(past, choices);
          assert.deepEqual(row, plan(JSON.parse(JSON.stringify(past)), choices));
          assert.deepEqual(row.options, []);
          assert.deepEqual(row.jobs, forecast.jobs);
          assert.equal(row.jobs[0].id, first);
          assert.equal(new Set(row.jobs.map(job => job.id)).size, 3);
          let fixture = 0, specialist = 0;
          for (const job of row.jobs) {
            assert.ok(job.start >= fixture && job.end > job.start);
            assert.ok(job.check >= job.end && job.check >= specialist);
            assert.equal(job.finish - job.check, {freight:25, show:20, workshop:15}[job.id]);
            const signed = job.id === 'workshop' ? row.workshopDone : row[job.id+'Released'];
            assert.equal(signed, job.finish <= (exit === 'home' ? row.homeBy : 240));
            fixture = job.end;
            specialist = job.finish;
          }
          const vector = goals.map(key => row[key]);
          assert.ok(vector.every(value => typeof value === 'boolean'));
          assert.ok(!vector.slice(0,4).every(Boolean));
          outcomes.add(vector.join());
          primary.add(vector.slice(0,4).join());
          vector.forEach((yes, i) => { if (yes) successes[i]++; });
          cases++;
        }
      }
    }
  }
  assert.equal(cases, 144);
  assert.equal(primary.size, 15);
  assert.equal(outcomes.size, 17);
  assert.deepEqual(successes, [64,88,40,72,119,120,120]);
  t.diagnostic(`${cases} runs, ${primary.size} primary goal combinations, ${outcomes.size} including release and workshop status`);
});

test('reject incomplete crossings, out-of-order decisions and corrupted histories', () => {
  assert.throws(() => plan(create()), RangeError);
  for (const bad of [null, 'show', ['coach'], ['freight','home'], new Array(2), [...shift,'stay']]) {
    assert.throws(() => plan(sample,bad));
  }
  const altered = plan(sample,shift);
  altered.durations.show = 0;
  altered.jobs[1].finish = -1;
  altered.moves.reverse();
  assert.equal(plan(sample,shift).showAt, 120);
});
