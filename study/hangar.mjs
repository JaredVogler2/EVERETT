// Bellwether Air Works, eighteen years after the crossing. Fictional shift
// model. Every timestamp is an integer number of minutes past 3 pm.
import {read} from './crossing.mjs';

const hangarChoices = [
  ['freight', 'show', 'workshop'],
  ['kitCargo', 'kitShow', 'coach'],
  ['home', 'stay'],
];
const checks = {freight: 25, show: 20, workshop: 15};
const lesson = {kit: 45, jo: 50, book: 55, own: 60};

export function plan(crossingBranch, moves = []) {
  const past = read(crossingBranch);
  if (past.step !== 3) throw new RangeError('Finish the crossing before starting the shift');
  if (!Array.isArray(moves) || moves.length > hangarChoices.length) {
    throw new TypeError('Invalid shift record');
  }
  const actions = [...moves];
  for (const [i, action] of actions.entries()) {
    if (!hangarChoices[i].includes(action)) throw new RangeError(`Invalid shift choice at step ${i}`);
  }
  const [first, bench, departure] = actions;
  const step = actions.length;

  // These are story-specific connections. Ari took the apprenticeship, a
  // traveler secured the tooling partnership and the commuters began a van
  // pool. Wren's bird pattern came from a lesson, a stage club, a diagram in
  // the book on her pillow, or her own work. The hands still do the work.
  const ari = past.ariAboard;
  const tool = past.trainMade > 0;
  const van = past.transfers === 6;
  const pattern = past.kitOnTime ? 'kit' : past.joOnTime ? 'jo' : past.kitHomeTonight ? 'book' : 'own';
  const homeBy = 180 - (van ? 25 : 40);
  const durations = {freight: ari ? 60 : 70, show: tool ? 45 : 60, workshop: lesson[pattern]};
  const ring = hangarChoices[0];
  const index = ring.indexOf(first);
  const order = first ? [...ring.slice(index), ...ring.slice(0, index)] : [];
  const jobs = [];
  const state = {
    step, moves: actions, options: [...(hangarChoices[step] ?? [])], ari, tool, van, pattern,
    homeBy, durations, order, jobs,
    freightAt: null, showAt: null, workshopAt: null,
    freightReleased: null, showReleased: null, freightOnTime: null, showOnTime: null,
    workshopDone: null, trained: null, atFlight: null,
  };
  if (!bench) return state;

  // The prep bench shortens one fit. It can never shorten a check. The next
  // fitting can begin while the specialist signs off the previous job.
  const assisted = ring[hangarChoices[1].indexOf(bench)];
  durations[assisted] -= 20;
  let fixtureFree = 0, specialistFree = 0;
  for (const id of order) {
    const start = fixtureFree;
    const end = start + durations[id];
    const check = Math.max(end, specialistFree);
    const finish = check + checks[id];
    jobs.push({id, start, end, check, finish});
    state[id + 'At'] = finish;
    fixtureFree = end;
    specialistFree = finish;
  }
  if (!departure) return state;

  // *At stays a forecast of the uninterrupted schedule. A missed sign-off
  // defers the item to tomorrow. A release and a timely delivery differ.
  const cutoff = departure === 'home' ? homeBy : 240;
  state.freightReleased = state.freightAt <= cutoff;
  state.showReleased = state.showAt <= cutoff;
  state.freightOnTime = state.freightReleased && state.freightAt <= 120;
  state.showOnTime = state.showReleased && state.showAt <= 135;
  state.workshopDone = state.workshopAt <= cutoff;
  state.trained = bench === 'coach' && state.workshopDone;
  state.atFlight = cutoff <= homeBy;
  return state;
}
