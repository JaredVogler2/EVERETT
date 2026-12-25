import test from 'node:test';
import assert from 'node:assert/strict';
import {butterfly,timeline} from '../study/butterfly.mjs';

const options=[['sail','wait'],['keep','give'],['leave','hold'],['freight','show','workshop'],['kitCargo','kitShow','coach'],['home','stay']];
const histories=options.reduce((xs,group)=>xs.flatMap(seq=>group.map(x=>[...seq,x])),[[]]).map(timeline);
const keys=['freight','show','apprentice','child'];
const base=['wait','give','leave','workshop','coach','stay'];

test('an earlier bedtime changes a delivery eighteen years later',()=>{
  const found=butterfly(base,['story','freight','apprentice']);
  assert.equal(found.distance,1);
  assert.deepEqual(found.wins[0].edits,[1]);
  assert.equal(found.original.shift.freightAt,125);
  assert.equal(found.wins[0].other.shift.freightAt,120);
  assert.ok(found.wins[0].losses.includes('robotics'));
  assert.equal(butterfly(base,['story'],{lockPast:true}).distance,null);
});

test('all four goals are infeasible, a protected goal is binding, zero is allowed',()=>{
  assert.equal(butterfly(base,keys).distance,null);
  assert.equal(butterfly(base,['apprentice']).distance,0);
  assert.equal(butterfly(base,['story','robotics']).wins.length,0);
  assert.equal(butterfly(base,['story','child']).distance,2);
  assert.throws(()=>butterfly(base,['inventedGoal']));
});

test('independent enumeration checks minima, ties, changed decisions, locks and untouched originals',()=>{
  let ties=0;
  for(const [i,history] of histories.entries()) {
    const before=JSON.stringify(history);
    const goals=keys.filter((g,j)=>i%16 & (1<<j));
    for (const lockPast of [false,true]) {
      const exact=butterfly(history.actions,goals,{lockPast});
      const feasible=histories.filter(h=>(!lockPast||h.actions.slice(0,3).join()===history.actions.slice(0,3).join()) &&
        goals.every(k=>h.facts[k]));
      const counts=feasible.map(h=>h.actions.filter((a,j)=>a!==history.actions[j]).length);
      const best=counts.length?Math.min(...counts):null;
      assert.equal(exact.checked,lockPast?18:144);
      assert.equal(exact.distance,best);
      assert.equal(exact.wins.length,counts.filter(n=>n===best).length);
      if(exact.wins.length>1)ties++;
      for(const {other,edits} of exact.wins){
        assert.deepEqual(other,timeline(other.actions));
        assert.deepEqual(other.actions,history.actions.map((a,j)=>edits.includes(j)?other.actions[j]:a));
        for(const j of edits){
          const reverted=other.actions.slice();
          reverted[j]=history.actions[j];
          assert.ok(!goals.every(k=>timeline(reverted).facts[k]));
        }
      }
    }
    assert.equal(JSON.stringify(history),before);
  }
  assert.ok(ties>0);
});
