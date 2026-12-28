import assert from 'node:assert/strict';
import test from 'node:test';
import { audit } from '../../tools/replay-audit.mjs';

function fixtures() {
  const entries = kind => Array.from({length:100}, (_,i) => ({
    seed:i+1, years:30, source:'abcdef012345', broken:[], kind, ms:600, cpu:300, mb:45,
    digest:(i+1).toString(16).padStart(16,'0'),
  }));
  return {
    towns:entries('town').map(row => ({...row, class:'open', story:'kept open', counts:{rides:9},
      yearly:Array.from({length:30}, (_,i) => ({year:i+1,living:2100}))})),
    lives:entries('life').map(row => ({...row, life:{scenes:2,route:['nell','kit'],wait:120,answers:8}})),
  };
}

test('the order of the workers and machine times do not change a comparison', () => {
  const {towns,lives} = fixtures();
  const before = audit(towns,lives);
  towns.reverse();
  lives.unshift(lives.pop());
  for (const r of towns) { r.source='123456abcdef'; r.ms+=10; r.cpu+=40; r.mb-=3; }
  for (const r of lives) r.life.wait *= 2;
  const after = audit(towns,lives,before);
  assert.notEqual(after.townSource,before.townSource);
  assert.deepEqual(after.seeds,before.seeds);
  assert.equal(lives[0].life.wait,240);
});

test('the same last day cannot hide an altered middle year or different route', () => {
  const {towns,lives} = fixtures();
  const before = audit(towns,lives);
  towns[36].yearly[12].living--;
  assert.throws(() => audit(towns,lives,before),/town changed in seed 37/);
  towns[36].yearly[12].living++;
  lives[75].life.route[1]='ruth';
  assert.throws(() => audit(towns,lives,before),/life changed in seed 76/);
});

test('a missing, failed, mixed or repeated result cannot complete a batch', () => {
  const {towns,lives} = fixtures();
  assert.throws(() => audit(towns.slice(1),lives),/Incomplete town/);
  assert.throws(() => audit(towns,[...lives,lives[9]]),/Repeated life 10/);
  assert.throws(() => audit(towns,[{...lives[0],error:'cut short'}]),/life 1 failed/);
  assert.throws(() => audit(towns,[{...lives[0],broken:['missing cause']}]),/life 1 broke a law/);
  const other = {...towns[1],source:'123456abcdef'};
  assert.throws(() => audit([towns[0],other],lives),/Mixed sources/);
  towns[1].yearly.splice(13,1);
  assert.throws(() => audit(towns,lives),/town 2 missing census/);
});
