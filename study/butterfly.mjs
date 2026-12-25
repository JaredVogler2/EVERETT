// Exhaustive counterfactuals for this two-date study. Inputs are six choices.
// A distance is the number of changed decisions, each with equal cost.
import {create,choose,read} from './crossing.mjs';
import {plan} from './hangar.mjs';

export function timeline(actions) {
  if (!Array.isArray(actions) || actions.length !== 6) throw new RangeError('Complete all six decisions');
  const trip = actions.slice(0,3).reduce(choose,create());
  const crossing = read(trip);
  const shift = plan(trip,actions.slice(3));
  const facts = {
    freight:shift.freightOnTime, show:shift.showOnTime, apprentice:shift.trained, child:shift.atFlight,
    story:crossing.kitOnTime, robotics:crossing.joOnTime, ari:crossing.ariAboard,
    train:crossing.trainMade===3, bus:crossing.transfers===6,
    freightReady:shift.freightReleased, showReady:shift.showReleased, workshop:shift.workshopDone,
    kitHome:crossing.kitHomeTonight, joHome:crossing.joHomeTonight
  };
  return {actions:actions.slice(),crossing,shift,facts};
}

function* paths(branch=create(),moves=[]) {
  const before=read(branch);
  if(before.step<3) {
    for (const a of before.options) yield* paths(choose(branch,a));
  } else if (moves.length<3) {
    for (const a of plan(branch,moves).options) yield* paths(branch,[...moves,a]);
  } else yield timeline([...before.actions,...moves]);
}

export function butterfly(actions,goals,{lockPast=false}={}) {
  const original = timeline(actions);
  if (!Array.isArray(goals)||goals.some(g=>!Object.hasOwn(original.facts,g))) throw new RangeError('Unknown goal');
  let distance=Infinity, checked=0;
  const wins=[];
  const keys=Object.keys(original.facts);
  for (const other of paths()) {
    const edits=actions.flatMap((a,i)=>a===other.actions[i]?[]:[i]);
    if(lockPast && edits.some(i=>i<3))continue;
    checked++;
    if(edits.length>distance || !goals.every(g=>other.facts[g])) continue;
    const losses=keys.filter(k=>original.facts[k]&&!other.facts[k]);
    const gains=keys.filter(k=>!original.facts[k]&&other.facts[k]);
    if(edits.length<distance){distance=edits.length;wins.length=0;}
    wins.push({other,edits,losses,gains});
  }
  // Equal distances prefer fewer lost facts, then the stable enumeration order.
  wins.sort((a,b)=>a.losses.length-b.losses.length);
  return {original,checked,distance:wins.length?distance:null,wins};
}
