// Bellwether Cut, evening schedule. All times are minutes after 6 pm.
// A person arriving on the advertised minute can board. Alighting and
// transferring happen on opposite sides of the same pier.
const quay = { ready: 10, workersAt: 14, crossing: 9, seats: 7, through: 6 };
const launch = { ready: 16, crossing: 16, seats: 1 };
const town = { lightsOut: 25, rehearsal: 25 };
const bus = { signal: 18, ready: 20, extra: 3, aboard: 3, seats: 10, trip: 10 };
const ariAt = 22;
const trainAt = 31;
const moves = [['sail', 'wait'], ['keep', 'give'], ['leave', 'hold']];

function freeze(value) {
  if (value && typeof value === 'object') {
    for (const part of Object.values(value)) freeze(part);
    Object.freeze(value);
  }
  return value;
}

// A portable save is just a rules version and an ordered record of choices.
// Rebuild every derived fact from scratch, including on JSON import.
function checked(branch) {
  if (branch?.version !== 1 || !Array.isArray(branch.actions) || branch.actions.length > moves.length) {
    throw new TypeError('Invalid crossing record');
  }
  const actions = [...branch.actions];
  for (const [index, action] of actions.entries()) {
    if (!moves[index].includes(action)) throw new RangeError(`Invalid choice at step ${index}`);
  }
  return actions;
}

export function create() {
  return freeze({version: 1, actions: []});
}

export function choose(branch, action) {
  const actions = checked(branch);
  if (!moves[actions.length]?.includes(action)) throw new RangeError('Choice unavailable');
  return freeze({version: 1, actions: [...actions, action]});
}

// The other two decisions remain policies, even when their consequences change.
export function fork(branch, index, action) {
  const actions = checked(branch);
  if (!Number.isInteger(index) || index < 0 || index >= actions.length) {
    throw new RangeError('No committed choice at that step');
  }
  if (actions[index] === action) throw new RangeError('A fork must change one decision');
  actions[index] = action;
  return actions.reduce(choose, create());
}

export function read(branch) {
  const actions = checked(branch);
  const [pilot, worker, driver] = actions;
  const step = actions.length;
  const events = [];
  const log = (id, at, causes, data = {}) => events.push({id, at, causes, ...data});
  const state = {
    step, actions, options: [...(moves[step] ?? [])], events,
    ferryLeavesAt: null, ferryAt: null, late: null, tokenTo: null, ride: null, rideAt: null,
    kitHomeTonight: null, joHomeTonight: null, kitOnTime: null, joOnTime: null,
    busAt: null, stationAt: null, busCount: null, transfers: null, trainMade: null, ariAboard: null,
  };

  // State includes scheduled consequences. The journal only records events up
  // to the next decision, so later choices never rewrite its existing prefix.
  if (!pilot) return freeze(state);
  const ferryLeavesAt = pilot === 'wait' ? quay.workersAt : quay.ready;
  const ferryAt = ferryLeavesAt + quay.crossing;
  Object.assign(state, {ferryLeavesAt, ferryAt, late: ferryLeavesAt > quay.ready});
  log('nell', quay.ready, [], {action: pilot});
  if (ferryLeavesAt < quay.workersAt) log('castOff', ferryLeavesAt, ['nell']);
  log('quay', quay.workersAt, []);
  if (!worker) return freeze(state);

  const tokenTo = worker === 'keep' ? 'Kit' : 'Jo';
  const boardsFerry = quay.workersAt <= ferryLeavesAt && quay.through < quay.seats;
  if (!boardsFerry && (quay.workersAt > launch.ready || launch.seats < 1)) {
    throw new Error('Schedule lacks the promised backup seat');
  }
  const ride = boardsFerry ? 'ferry' : 'launch';
  const rideAt = boardsFerry ? ferryAt : launch.ready + launch.crossing;
  Object.assign(state, {
    tokenTo, ride, rideAt,
    kitHomeTonight: tokenTo === 'Kit', joHomeTonight: tokenTo === 'Jo',
    kitOnTime: tokenTo === 'Kit' && rideAt <= town.lightsOut,
    joOnTime: tokenTo === 'Jo' && rideAt <= town.rehearsal,
  });
  log('kit', quay.workersAt, ['quay'], {action: worker, tokenTo});
  log('fare', boardsFerry ? ferryLeavesAt : launch.ready, ['kit', 'nell'], {ride});
  if (ferryLeavesAt >= quay.workersAt) log('castOff', ferryLeavesAt, ['nell']);
  if (!driver) return freeze(state);

  // Ruth commits before the ferry reaches her. The six commuters need the
  // station district. Only the three already aboard need the train itself.
  const busAt = bus.ready + (driver === 'hold' ? bus.extra : 0);
  const stationAt = busAt + bus.trip;
  const room = bus.seats - bus.aboard;
  const transfers = ferryAt <= busAt ? Math.min(room, quay.through) : 0;
  const ariAboard = ariAt <= busAt && room > transfers;
  const busCount = bus.aboard + transfers + Number(ariAboard);
  const trainMade = stationAt <= trainAt ? bus.aboard : 0;
  Object.assign(state, {busAt, stationAt, busCount, transfers, trainMade, ariAboard});

  log('ruth', bus.signal, [], {action: driver});
  log('ferry', ferryAt, ['castOff'], {riders: quay.through + Number(boardsFerry)});
  log('ari', ariAt, []);
  log('crossed', rideAt, boardsFerry ? ['fare', 'ferry'] : ['fare'], {tokenTo});
  log('bus', busAt, ['ruth', ...(transfers ? ['ferry'] : []), ...(ariAboard ? ['ari'] : [])], {busCount});
  log('transfer', Math.max(busAt, ferryAt), ['bus', 'ferry'], {transfers});
  log('ariSeat', Math.max(busAt, ariAt), ['bus', 'ari'], {ariAboard});
  log('promises', Math.max(rideAt, town.lightsOut, town.rehearsal), ['crossed'],
    {kitOnTime: state.kitOnTime, joOnTime: state.joOnTime});
  log('station', stationAt, ['bus']);
  log('train', Math.max(stationAt, trainAt), ['station'], {trainMade});
  // Stable sort preserves boarding before departure within a shared minute.
  events.sort((a, b) => a.at - b.at);
  return freeze(state);
}
