// Friday, October 14. The same quarter of an hour from a wheelhouse, a pier, a
// bus and a bed. The scripts stage what each person can see and hear. What
// happens is worked out in core/evening.ts and never decided here.
import { evening, went, KIT, NELL, WREN, INES, JO, RUTH, TOLLY, DELL, ARI, SIX, SIX_PM, THREE, EVENING, type EveningChoices, type Pilot, type Runner, type Driver } from '../core/evening.ts';
import type { Act, Part, Scene, Script } from '../core/scene.ts';
import { hand } from '../core/world.ts';
import { KNOCK, spoken, strikes } from '../core/rhythm.ts';
import { knows, learn, numbers, owe, told, who } from './tell.ts';

const EMMETT = who('emmett'), MAGS = who('mags'), OSRIC = who('osric'), LOTTIE = who('lottie'), PRIYA = who('priya'), BRAM = who('bram'), TEO = who('teo'), IMOGEN = who('imogen'), CASS = who('cass'), ODIE = who('odie'), TAM = who('tam'), PIM = who('pim');
const at = (m: number) => SIX_PM + m;
const chosen = (s: Scene): EveningChoices => { const c = s.world.story.choices; return { pilot: c.pilot ?? 'sail', runner: c.runner ?? 'keep', driver: c.driver ?? 'leave', ...(c.seat ? { seat: c.seat } : {}) }; };
const flag = (s: Scene, k: string, v: number | string | boolean = true) => { s.world.story.flags[k] = v; };

/** Where six people are when they have all run for the same door. */
export const CLUMP = ['bus.outside', 'kerb.c1', 'kerb.c3', 'kerb.c2', 'kerb.c5', 'kerb.c4'] as const;
/** Six people and a deckhand, sitting the way they always sit. */
export function aboard(s: Scene) {
  s.put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' });
  if (s.you !== DELL) s.put(DELL, 'ferry.dell', { stance: 'sit', gaze: 'landing.clock' });
  s.put(EMMETT, 'ferry.seat0', { stance: 'sit', gaze: `p:${DELL}`, mood: [70, 40] });
  s.put(MAGS, 'ferry.seat1', { stance: 'sit', act: 'hide', at: 'pie' });
  s.put(OSRIC, 'ferry.seat4', { stance: 'sit' });
  s.put(LOTTIE, 'ferry.seat3', { stance: 'sit', mood: [-20, 0] });
  s.put(PRIYA, 'ferry.seat6', { stance: 'sit', act: 'write' });
  s.thing('pie', `p:${MAGS}`).thing('tuba', `p:${OSRIC}`); if (s.you !== DELL) s.thing('timetable', 'ferry.timetable');
}
/** Nearly in. Everybody who has a bus to catch is at the gangway. */
export const gather = (s: Scene) => [DELL, OSRIC, LOTTIE, PRIYA, EMMETT, MAGS].forEach((p, i) => s.put(p, 'ferry.gate' + i, { stance: 'stand', gaze: 'landing.step' }));

// ---------------------------------------------------------------- Nell
export const nell: Script = function* (s) {
  const n = numbers(s.world), story = s.world.story, sails = at(n.ferryReady), clear = at(n.runnersAt) - 1;
  s.moor('ferry', 'west').moor('launch', 'west').moor('bus', 'road').ride('freight', at(4), clear, 'north');
  s.cut('ferry', NELL, 'ferry.nell', { t: at(7), look: 'ferry.first', stance: 'helm', weather: 'haze', title: 'EVERETT', on: 'ferry' });
  s.see('The wheelhouse of the Soonest, tied up on the yard side. You’re looking back down the deck toward the pier. On your left, the red handle of the bell cord. A man has both hands on the rail. Behind you, a quarter mile of brown water. The town lamps are coming on across the Cut.');
  aboard(s); s.thing('sock', 'ferry.socks');
  s.put(KIT, 'crossing.kit', { act: 'breathless' }).put(JO, 'crossing.jo', { act: 'breathless' });
  s.hear('drumRim', 'Tap. Tap-tap. Tap.', { at: 'ferry.dellRail', beats: [0, 42, 63, 104], gain: .5 });
  s.does(DELL, 'drum', { at: 'ferry.dellRail', loop: true });
  s.say(TOLLY, 'Three minutes, Nell.', { via: 'far' });

  const seen = new Set<string>();
  for (let spare = sails - at(7); spare > 0; spare--) {
    const acts: Act[] = [
      { id: 'quay', say: 'Lean out and look down the pier', on: 'ferry.port', how: 'lean', cost: 1 },
      { id: 'dell', say: 'Ask him what he’s tapping for', brief: 'Why tap?', on: `p:${DELL}`, how: 'talk', cost: 1 },
      { id: 'radio', say: 'Answer the radio', on: 'ferry.radio', how: 'take', cost: 1 },
      { id: 'chart', say: 'Look over the chart', on: 'ferry.chart', how: 'look', cost: 1 },
      { id: 'sock', say: 'Pick up the sock', brief: 'Pick up sock', on: 'ferry.socks', how: 'take', cost: 1 },
    ].filter(a => !seen.has(a.id)) as Act[];
    acts.push({ id: 'cord', say: `Take the cord and wait for 6:${n.ferryReady}`, brief: `Wait for 6:${n.ferryReady}`, on: 'ferry.cord', how: 'hold', cost: spare });
    const { a } = yield* s.ask('look', acts, { self: 'quay' });
    if (a === 'cord') break;
    seen.add(a);
    if (a === 'quay') quay(s, clear);
    else if (a === 'dell') tapping(s);
    else if (a === 'radio') yield* radio(s);
    else if (a === 'chart') chart(s);
    else sock(s);
  }

  // Ten past.
  s.until(sails).hear('tick', 'The minute hand drops.', { at: 'ferry.clock', force: 1 });
  s.does(DELL, 'idle').looks(DELL, `p:${NELL}`).looks(TOLLY, `p:${NELL}`);
  s.say(TOLLY, knows(s, 'runners') ? 'That’s ten past. There’s two behind the train.' : 'That’s ten past. I think there’s somebody behind the train.', { via: 'far' });
  learn(s, 'someone');
  const { a, p } = yield* s.ask('bell', [
    { id: 'sail', say: 'Ring off', on: 'ferry.cord', how: 'pull', weigh: true, play: 'bell', aside: knows(s, 'six') ? 'Nine minutes over. Six for the 6:20.' : 'It’s on the board as ten past.' },
    { id: 'wait', say: 'Hold the boat', on: 'ferry.door', how: 'signal', weigh: true, aside: knows(s, 'runners') ? 'Three minutes of train and one of legs.' : 'For however long a train is.' },
  ], { self: () => knows(s, 'runners') && !knows(s, 'busCannotWait') ? 'wait' : 'sail', knew: ['the clock', 'someone behind the train', ...(['runners', 'six', 'busCannotWait', 'tally'].filter(k => knows(s, k)))], touches: ['ferry', 'bus', 'home'] });
  story.choices.pilot = a as Pilot;

  if (a === 'sail') {
    story.bell = strikes(p);
    s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', bellText(story.bell), { at: 'ferry.bell', beats: story.bell, gain: 1 });
    s.does(TOLLY, 'haul', { at: 'ferry.line' }).say(TOLLY, 'Casting off.', { via: 'far' });
    s.ride('ferry', sails, sails + n.ferryMinutes + n.weather, 'west').hear('splash', undefined, { at: 'ferry.mooring', gain: .7 });
    s.see('The line slaps the water. The gap opens. A foot. A yard. Then too far to step.');
    if (knows(s, 'runners')) s.say(NELL, 'Don’t look back, Tolly.').say(TOLLY, 'I wasn’t.', { via: 'far' }).say(NELL, 'You were.');
    else s.looks(TOLLY, 'crossing.kit').say(TOLLY, 'Nell, there was some—', { via: 'far' }).hear('horn', undefined, { gain: .3 });
  } else {
    s.me({ act: 'signal' }).say(NELL, 'Give it a minute.').say(TOLLY, 'How many minutes?', { via: 'far' }).say(NELL, 'Four.');
    s.say(DELL, 'The bus goes at 6:20.', { to: NELL, via: 'low' }).say(NELL, 'I know when the bus goes.', { to: DELL });
    const spent = new Set<string>(), leaves = sails + n.wait;
    while (s.t < clear && spent.size < 2) {
      const half = spent.size ? clear - s.t : Math.max(1, Math.ceil((clear - s.t) / 2));
      const acts: Act[] = ([
        { id: 'shore', say: 'Look at the shallows by the slip', on: 'ferry.shore', how: 'look', cost: half },
        { id: 'late', say: 'Tell Ruth you’re running late', on: 'ferry.radio', how: 'take', cost: half },
        { id: 'deck', say: 'Go down and say it to their faces', on: `p:${LOTTIE}`, how: 'talk', cost: half },
      ] as Act[]).filter(x => !spent.has(x.id));
      const r = yield* s.ask('wait', acts, { self: 'shore' }); spent.add(r.a);
      if (r.a === 'shore') {
        flag(s, 'evening.shore');
        s.me({ look: 'ferry.shore' }).see('Below the slipway there’s a strip of flat water, orange at this hour. A heron stands in it, minding its own business.');
        s.think('He was five. He kept one hand on my collar the whole way, and told everyone he’d swum it alone.');
      } else if (r.a === 'late') {
        learn(s, 'ferryLate', RUTH);
        fourBehind(s, n);
      } else {
        flag(s, 'evening.deck');
        s.me({ mark: 'ferry.steps', look: `p:${LOTTIE}` }); toTheirFaces(s);
        learn(s, 'six'); learn(s, 'anders');
        s.me({ mark: 'ferry.nell', look: 'ferry.port' });
      }
    }
    s.until(clear).see('The last car goes through. Behind it there’s a road, and a gate, and two people already running.');
    s.go(KIT, 'pier.kit', { gait: 'run', meanwhile: true }).go(JO, 'pier.jo', { gait: 'run', meanwhile: true });
    s.until(leaves);
    const r = yield* s.ask('ring', [{ id: 'ring', say: 'Ring for them', on: 'ferry.cord', how: 'pull', play: 'bell' }], { self: 'ring' });
    story.bell = strikes(r.p);
    s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', bellText(story.bell), { at: 'ferry.bell', beats: story.bell, gain: 1 });
  }
  story.next = 'kit';
};
export const bellText = (b: readonly number[]) => `The bell. ${spoken(b)}.`;

// ---- What gets said in that wheelhouse, whoever is listening to it.
export const hole = (s: Scene) => s.say(NELL, 'You’ll wear a hole in that.', { to: DELL });
export function countingIn(s: Scene) {
  s.say(DELL, 'I’m not tapping. I’m counting us in.', { to: NELL }).say(NELL, 'To what?');
  s.say(DELL, 'The 6:20. We’re all for the 6:20. I play at seven, out past the station, and if I’m late they’ve got a man with a machine.');
  s.say(EMMETT, 'I’m only going for the ride. But I’d hate to be the odd one out.');
}
export function ruthRings(s: Scene) {
  s.say(RUTH, 'Bus for the Soonest. Are you on time, Nell?', { via: 'radio' }).say(NELL, 'I’m sitting here looking on time.');
  s.say(RUTH, 'Good. I’ve got three for the 6:31 train, and I lost two people that train on Tuesday.', { via: 'radio' });
}
export function ruthHears(s: Scene, a: string) {
  if (a === 'ari') s.say(NELL, 'There’s a boy coming for yours. Tall. You’ll know him, he’ll be late.').say(RUTH, 'Is this his first night?', { via: 'radio' }).say(NELL, 'You didn’t hear it from me.');
  else s.say(NELL, 'See you at nineteen minutes past.').say(RUTH, 'I’ll believe it when you hit the dock.', { via: 'radio' });
}
export function oneSock(s: Scene) {
  s.say(NELL, 'That boy could be late to a fire in his own pants.').say(TOLLY, 'What boy?', { via: 'far' });
  s.say(NELL, 'Mine. First night at the parcels shed. He made me swear I’d let him get there by himself. I put his good socks out.');
  s.say(TOLLY, 'Is that one of them?', { via: 'far' }).rest(1.2).say(NELL, 'It’s one of them.');
}
export const fourBehind = (s: Scene, n: typeof EVENING) => { s.hear('radioIn', undefined, { at: 'ferry.radio' }).say(NELL, `Soonest for the bus. I’m four behind. Call it 6:${n.ferryReady + n.wait + n.ferryMinutes + n.weather}.`).say(RUTH, 'Nell. I’ve got people.', { via: 'radio' }).say(NELL, 'So have I.').hear('radioOut', undefined, { at: 'ferry.radio' }); };
export function toTheirFaces(s: Scene) {
  s.say(NELL, 'There’s two people stuck behind that train. We’ll go at fourteen minutes past.');
  s.say(MAGS, 'Well. The pie isn’t getting any hotter.').say(LOTTIE, 'If I miss that bus, Anders stays on till I get there. Anders has been on since five this morning.');
  s.say(EMMETT, 'You’d want it held if it was you, though.').say(LOTTIE, 'I know. That’s what’s annoying.');
}
export const kitGoes = (s: Scene) => s.say(JO, 'Go on. I’ll tell them you stayed.', { to: KIT }).say(KIT, 'That’s four times.', { to: JO }).say(JO, 'I’m not counting.', { to: KIT }).say(KIT, 'You’re an electrician. You count everything.', { to: JO });
export const joGoes = (s: Scene) => s.say(JO, 'Kit.', { to: KIT }).say(KIT, 'Go on. It’s my name on the board anyway.', { to: JO }).say(JO, 'Check the lamp at eight. And ten. And sign your own name this time. It’ll confuse them.', { to: KIT });

function quay(s: Scene, clear: number) {
  s.me({ stance: 'lean', look: 'crossing.kit', at: 'ferry.port', act: 'lean' });
  s.see('The pier runs back sixty yards to the crossing. A freight is going through, boxcars and flats, all one rust. Between two cars there’s a pair of boots. Then nothing. Then two people bent over with their hands on their knees.');
  s.hear('stepRun', undefined, { at: 'crossing.kit', beats: [0, 36, 71, 107, 142, 178, 213], gain: .25 });
  s.think(`${['One', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][Math.max(1, clear - s.t)] ?? 'A few'} more minutes of train. Then they’ve still got the pier to run.`);
  s.me({ mark: 'ferry.nell', stance: 'helm' });
  learn(s, 'runners');
}
function tapping(s: Scene) {
  s.me({ look: `p:${DELL}` }).looks(DELL, `p:${NELL}`);
  hole(s);
  // He breaks off to answer her. He will pick the beat up again when
  // his eyes go back to the clock across the Cut.
  s.does(DELL, 'idle');
  countingIn(s);
  s.looks(DELL, 'landing.clock').does(DELL, 'drum', { at: 'ferry.dellRail', loop: true });
  learn(s, 'six');
}
/** What it costs her to have said so, once anybody hears about it. */
export function rangAhead(s: Scene) { learn(s, 'ari', RUTH); flag(s, 'evening.toldAri'); owe(s.world, { k: 'fact', subject: ARI, what: 'nellRangAhead', value: 1, seenBy: [NELL, RUTH] }); }
function* radio(s: Scene) {
  s.me({ look: 'ferry.radio', act: 'take', at: 'ferry.radio' }).hear('radioIn', undefined, { at: 'ferry.radio' });
  ruthRings(s);
  learn(s, 'busCannotWait');
  // Only Nell hears this. From Dell's seat there's just a thumb hesitating
  // over the switch, unless Nell herself lets something slip.
  s.think(knows(s, 'sock') ? 'Ari’s probably still looking for that sock.'
    : 'Ari made me swear. “First night at the parcels shed, Ma. Let me get there myself.”');
  const { a } = yield* s.ask('radio', [
    { id: 'ari', say: 'Tell her Ari’s coming for the 6:20', on: 'ferry.radio', how: 'talk', aside: 'You promised him you wouldn’t.' },
    { id: 'off', say: 'Say nothing about Ari', on: 'ferry.radio', how: 'put' },
  ], { self: 'off' });
  ruthHears(s, a); if (a === 'ari') rangAhead(s);
  s.hear('radioOut', undefined, { at: 'ferry.radio' });
}
function chart(s: Scene) {
  s.me({ look: 'ferry.chart', act: 'look', at: 'ferry.chart' });
  s.see('The chart of the Cut. The islands come and go, so the children aboard get to name them. CHEESE. MY DAD’S BACK. A long thin one says PLEASE LET ME DRIVE.');
  s.see('Down the margin in pencil there’s a different list. Little upright strokes, in fives.');
  s.think('That’s everyone I’ve seen still on the dock when I looked around. Thirty-one since June.');
  learn(s, 'tally');
}
function sock(s: Scene) {
  s.me({ look: 'ferry.socks', act: 'take', at: 'ferry.socks' }).thing('sock', 'me', 'held');
  s.see('One good gray sock, darned at the heel.');
  oneSock(s);
  s.thing('sock', 'ferry.socks');
  learn(s, 'sock'); flag(s, 'evening.sock');
}

// ---------------------------------------------------------------- Kit
export const kit: Script = function* (s) {
  const n = numbers(s.world), story = s.world.story, held = story.choices.pilot === 'wait', ferryLeaves = at(n.ferryReady) + (held ? n.wait : 0), clear = at(n.runnersAt) - 1, there = at(n.runnersAt);
  hand(s.world, 'token', KIT, 'It was the last one in the Friday tin.', 'the brass token');
  hand(s.world, 'heron', KIT, 'He made it at the kitchen table.', 'the heron');
  s.moor('launch', 'west').ride('freight', at(4), clear, 'north');
  if (held) s.moor('ferry', 'west'); else s.ride('ferry', ferryLeaves, ferryLeaves + n.ferryMinutes + n.weather, 'west');

  if (!held) {
    // The bell again, from the wrong side of a train.
    s.cut('yardPier', KIT, 'crossing.kit', { t: at(n.ferryReady), look: 'crossing.glance', stance: 'stand' });
    s.put(JO, 'crossing.jo', { act: 'breathless' }).put(BRAM, 'launch.helm', { stance: 'sit' });
    s.thing('token', 'me', 'pocket').thing('heron', 'me', 'pocket');
    s.hear('bell', `The ferry bell, thin, through the gaps in a train. ${spoken(story.bell)}.`, { at: 'ferry.bell', beats: story.bell, gain: .3 });
    s.see('A freight goes by a yard from your face. In the gaps there’s the pier, and the sun on the water, and a boat that isn’t tied to anything.');
    s.say(JO, 'Tell me that was a different bell.').say(KIT, 'That was a different bell.').say(JO, 'You’re a terrible liar.').me({ look: 'crossing.glance' });
    yield* breaths(s, 2);
    s.until(clear).hear('coupling', undefined, { at: 'crossing.train' }).see('The last car goes through and takes the noise with it. There’s the pier. There’s no ferry on the end of it.');
  } else {
    s.cut('yardPier', KIT, 'crossing.kit', { t: clear, look: 'pier.head', stance: 'stand' });
    s.put(JO, 'crossing.jo', { act: 'breathless' }).put(TOLLY, 'ferry.tolly', {}).put(DELL, 'ferry.dell', { stance: 'sit', act: 'drum', at: 'ferry.dellRail' }).put(NELL, 'ferry.nell', { stance: 'helm', gaze: 'crossing.kit' }).put(BRAM, 'launch.helm', { stance: 'sit' });
    for (const [p, m] of [[EMMETT, 'ferry.seat0'], [MAGS, 'ferry.seat1'], [LOTTIE, 'ferry.seat3'], [OSRIC, 'ferry.seat4'], [PRIYA, 'ferry.seat6']] as const) s.put(p, m, { stance: 'sit' });
    s.thing('token', 'me', 'pocket').thing('heron', 'me', 'pocket').thing('tuba', `p:${OSRIC}`).thing('pie', `p:${MAGS}`);
    s.hear('coupling', undefined, { at: 'crossing.train' }).see('The last car goes through. At the far end of the pier there’s a lamp, and a boat still under it.');
    s.say(JO, 'She’s still there. Kit, she’s still there.');
  }
  yield* s.ask('run', [{ id: 'run', say: held ? 'Run' : 'Go down to the water anyway', on: held ? 'pier.kit' : 'pier.launchKit', how: 'walk', cost: 1, walk: true }], { self: 'run' });
  // With no ferry to catch they can walk the pier briskly together.
  // The token only comes out when Jo is close enough to take it.
  s.until(there).me({ gait: held ? 'run' : undefined, mark: held ? 'pier.kit' : 'pier.launchKit', look: held ? `p:${TOLLY}` : `p:${BRAM}` })
    .go(JO, held ? 'pier.jo' : 'pier.launchJo', { gait: held ? 'run' : 'hurry', meanwhile: 'together' });

  if (held) {
    s.go(TOLLY, 'pier.tolly', { gaze: `p:${KIT}`, meanwhile: 'together' });
    s.hear('bell', `The bell, right over your head. ${spoken(story.bell)}.`, { at: 'ferry.bell', beats: story.bell, gain: 1.1 });
    s.does(TOLLY, 'palm', { loop: true }).say(TOLLY, 'I’ve got six and a tuba. That leaves one seat.', { to: KIT });
    s.thing('token', 'me', 'palm').me({ look: `p:${TOLLY}` }).see('Tolly holds his hand out for the fare. You open yours. One brass token, and the shape of it printed in your palm.');
  } else {
    s.see('The Soonest is a stern lamp and a wake. Tied up on the other side is the yard launch, low in the water with crates.');
    s.does(BRAM, 'palm', { loop: true }).say(BRAM, 'One. I’ve one seat and one life jacket, and before you ask, there’s only the one river.', { to: KIT });
    s.say(KIT, 'When do we get in?').say(BRAM, `${lateBy(at(n.launchReady + n.launchMinutes + n.weather))}. If she’s in a mood.`);
    s.thing('token', 'me', 'palm').see('You open your hand. One brass token, and the shape of it printed in your palm.');
  }
  learn(s, 'one');
  const looked = new Set<string>();
  for (;;) {
    const free = looked.size < 2 ? kitLooks(s, true).filter(x => !looked.has(x.id) && !story.flags['kit.' + x.id]) : [];
    const to = held ? TOLLY : BRAM, late = !held;
    const { a } = yield* s.ask('token', [...free,
      { id: 'keep', say: `Give ${held ? 'Tolly' : 'Bram'} the token`, on: `p:${to}`, how: 'give', weigh: true, aside: late ? 'Her light goes out at 6:25.' : 'You said you’d be there before lights out.' },
      { id: 'give', say: 'Put it in Jo’s hand', on: `p:${JO}`, how: 'give', weigh: true, aside: knows(s, 'pim') ? 'Pim practiced on the mop.' : 'She hasn’t asked.' },
    ], { self: () => held ? 'keep' : 'give', knew: ['one token', 'one seat', ...(held ? ['the ferry waited'] : ['the ferry has gone']), ...(['pim', 'watch'].filter(k => knows(s, k)))], touches: ['home', 'club', 'watch'] });
    if (a !== 'keep' && a !== 'give') {
      looked.add(a);
      if (a === 'heron') s.thing('token', 'me', 'pocket');
      breath(s, a);
      if (a === 'heron') s.thing('token', 'me', 'palm');
      continue;
    }
    story.choices.runner = a as Runner;
    break;
  }
  const now = evening(chosen(s), n), keep = story.choices.runner === 'keep', boat = now.ride === 'ferry' ? 'ferry' : 'launch', goer = keep ? KIT : JO, stayer = keep ? JO : KIT, iron = held ? 'pier.rail' : 'launchBollard';
  hand(s.world, 'token', keep ? (held ? TOLLY : BRAM) : JO, keep ? 'Kit paid his way.' : 'Kit put it in her hand.');
  if (!keep) hand(s.world, 'token', held ? TOLLY : BRAM, 'Jo paid her way.');
  if (keep) {
    if (held) payFare(s, boat, 'kit');
    kitGoes(s);
    if (!held) payFare(s, boat, 'kit');
    s.me({ mark: held ? 'ferry.next' : 'launch.seat1', stance: 'sit' }).looks(JO, `p:${KIT}`);
    if (!held) s.say(BRAM, 'Sit in the middle. She doesn’t like surprises.');
    s.go(JO, held ? 'pier.byRail' : 'pier.byBollard').does(JO, 'knock', { at: iron }).hear('wrenchRail', `On the pier Jo raps the ${held ? 'rail' : 'bollard'} with a wrench. ${spoken(story.bell)}.`, { at: iron, beats: story.bell, gain: .6 });
  } else {
    giveToJo(s);
    if (held) joGoes(s);
    else s.say(JO, 'They’ll have started without me.').say(KIT, 'Then you’ll be there for the end.').say(JO, 'Lamp at eight. And ten.').say(KIT, 'I know when the lamp is. It’s my turn.');
    // Her route cuts across the path to the bollard. A hurried caption
    // must not let Kit start that walk while Jo is in front of him.
    payFare(s, boat, 'jo');
    s.go(JO, held ? 'ferry.next' : 'launch.seat1', { stance: 'sit', meanwhile: 'together' }).looks(JO, `p:${KIT}`);
    learn(s, 'watch');
    s.me({ mark: held ? 'pier.byRail' : 'pier.byBollard', look: iron, act: 'knock', at: iron }).hear('wrenchRail', `You rap the ${held ? 'rail' : 'bollard'} for her to go. ${spoken(story.bell)}.`, { at: iron, beats: story.bell, gain: .8 }).me({ look: `p:${JO}` });
  }
  if (held) s.ride('ferry', ferryLeaves, now.ferryIn, 'west');
  flag(s, 'evening.stayed', stayer); flag(s, 'evening.crossed', goer); flag(s, 'evening.boat', boat);
  story.next = 'ruth';
};
/** She opens her hand before the coin moves, also when seen from above. */
export function giveToJo(s: Scene) {
  const to = `p:${JO}`;
  s.does(JO, 'palm', { s: 3 }).thing('token', to, 'palm')
    .hear('tokenPass', undefined, { at: to }).does(JO, 'accept');
}
/** Tolly collects at the head of the pier, then walks back aboard
 * ahead of the passenger. Dell sees the same handover from above.
 * Bram stays at the helm. Both passengers go to him before sitting. */
export function payFare(s: Scene, boat: 'ferry' | 'launch', passenger: 'kit' | 'jo') {
  const ferry = boat === 'ferry', seller = ferry ? TOLLY : BRAM, to = `p:${seller}`;
  if (passenger === 'jo') {
    s.go(JO, ferry ? 'pier.pay' : 'launch.pay', { gaze: to, meanwhile: 'together', watch: true });
  } else if (s.stage.you.pid === KIT) {
    s.me({ mark: ferry ? 'pier.kitPay' : 'launch.pay', look: to });
  } else {
    s.go(KIT, 'pier.kitPay', { gaze: to, meanwhile: 'together' });
  }
  s.thing('token', to, 'palm').hear('token', undefined, { at: to })
    .does(seller, 'accept').thing('token', to, 'pocket');
  if (ferry) {
    s.go(TOLLY, 'ferry.gate0', { gaze: `p:${passenger === 'jo' ? JO : KIT}`, meanwhile: 'together' });
  }
}
/** "Half past, and a bit" */
const lateBy = (t: number): string => { const m = t - SIX_PM; return m === 30 ? 'Half past' : m > 30 ? `Half past and ${['', 'a', 'two', 'three', 'four', 'five'][m - 30] ?? m - 30} ${m === 31 ? 'minute' : 'minutes'}`.replace('a minute', 'a bit') : `6:${m}`; };

const kitLooks = (s: Scene, onPier = false): Act[] => [
  { id: 'heron', say: 'See if the bird survived', on: 'me.pocket', how: 'take' },
  { id: 'jo', say: 'Ask Jo what she’s running for', on: `p:${JO}`, how: 'talk' },
  { id: 'board', say: 'Ask whose name is on the board', on: onPier ? `p:${JO}` : 'crossing.gate', how: 'talk' },
];
function* breaths(s: Scene, count: number) {
  for (let i = 0; i < count; i++) {
    const acts = kitLooks(s).filter(a => !s.world.story.flags['kit.' + a.id]);
    const { a } = yield* s.ask('breath', [...acts, { id: 'wait', say: 'Just breathe', on: 'crossing.train', how: 'wait' }], { self: 'wait' });
    if (a === 'wait') break;
    breath(s, a);
  }
}
function breath(s: Scene, a: string) {
  flag(s, 'kit.' + a);
  if (a === 'heron') {
    s.me({ act: 'wind', at: 'me.pocket' }).thing('heron', 'me', 'wound').hear('winding').hear('peck', 'Peck, peck. The bill hangs in the air. Peck.', { beats: [...KNOCK], gain: .6 });
    s.see('A wind-up heron, printed in bright red plastic, no longer than your hand. The bill taps twice, hangs, and comes down hard enough to scare itself.');
    s.say(JO, 'What is that?').say(KIT, 'Well, he was going to be a flamingo. Then we had a little trouble with the knees.');
    s.say(KIT, 'Wren says the last one’s a knock. She says somebody has to answer it.');
    s.thing('heron', 'me', 'pocket'); learn(s, 'heron');
  } else if (a === 'jo') {
    s.say(KIT, 'What’s tonight?', { to: JO }).say(JO, 'They’re showing the robot. It finds the piano and plays one note. It’s wearing a paper collar.');
    s.say(JO, 'Pim’s doing the talking. She’s been practicing on the mop.').say(KIT, 'How’d the mop take it?').say(JO, 'It had good questions.');
    s.say(JO, 'I told her I’d stand where she can see me.');
    learn(s, 'pim');
  } else {
    s.say(KIT, 'Whose name’s on the board tonight?', { to: JO }).say(JO, 'For the resin? Yours. Somebody sits up with the lamp till six.');
    s.say(KIT, 'I did Tuesday.').say(JO, 'You signed for Tuesday.');
    learn(s, 'watch');
  }
}

// ---------------------------------------------------------------- Ruth
export const ruth: Script = function* (s) {
  const n = numbers(s.world), story = s.world.story, before = evening(chosen(s), n), late = before.late, ferryIn = before.ferryIn, signal = at(18), ready = at(n.busReady);
  s.moor('bus', 'road').ride('ferry', before.ferryLeft, ferryIn, 'west');
  if (before.ride === 'launch') s.ride('launch', at(n.launchReady), before.crossedAt, 'west'); else s.moor('launch', 'west');
  s.cut('bus', RUTH, 'bus.driver', { t: signal, look: 'bus.ahead', stance: 'drive', on: 'bus' });
  s.put(TEO, 'bus.seat2', { stance: 'sit', act: 'eat', at: 'sandwich' }).put(IMOGEN, 'bus.seat0', { stance: 'sit' }).put(CASS, 'bus.seat5', { stance: 'sit' });
  s.thing('sandwich', `p:${TEO}`, 'halves').thing('case', `p:${CASS}`).thing('strip', 'bus.strip', 'three');
  s.put(ARI, 'rise.window', { act: 'hop' }); aboard(s); if (ferryIn <= ready) gather(s); s.put(NELL, 'ferry.nell', { stance: 'helm' });
  // Whoever Kit let go is out there too, on one boat or the other.
  const goer = went(before, JO) ? JO : went(before, KIT) ? KIT : 0, sailed = before.ride === 'ferry'; if (goer) s.put(goer, sailed ? 'ferry.next' : 'launch.seat1', { stance: 'sit' }); if (!sailed) s.put(BRAM, 'launch.helm', { stance: 'sit' });
  s.see('The driver’s seat of the station bus, facing the landing. Three people in the mirror. A paper strip under the wiper with three holes punched in it.');
  s.hear('radioIn', undefined, { at: 'bus.radio' }).say(0, 'Station for the bus. I’m setting the marsh gate. What time do I give them?', { via: 'radio', as: 'Station' });
  s.think('Say it now and I’m held to it. The gate shuts behind the 6:31.');

  const looked = new Set<string>();
  for (;;) {
    const looks: Act[] = looked.size < 2 ? ([
      { id: 'mirror', say: 'Look in the mirror', on: 'bus.mirror', how: 'look' },
      { id: 'water', say: 'Look for the ferry', on: 'bus.ahead', how: 'look' },
      { id: 'wing', say: 'Check the wing mirror', on: 'bus.wing', how: 'look' },
      { id: 'strip', say: 'Count the punches', on: 'bus.strip', how: 'look' },
    ] as Act[]).filter(x => !looked.has(x.id)) : [];
    const lateKnown = knows(s, 'ferryLate') || (knows(s, 'water') && late);
    const { a } = yield* s.ask('gate', [...looks,
      { id: 'leave', say: `Say 6:${n.busReady}`, on: 'bus.radio', how: 'talk', weigh: true, aside: knows(s, 'three') ? 'Ten minutes to the station. They make it by one.' : 'It’s what’s painted on the shelter.' },
      { id: 'hold', say: `Say 6:${n.busReady + n.busHold}`, on: 'bus.radio', how: 'signal', weigh: true, aside: knows(s, 'ari') || knows(s, 'hopping') ? 'He’s coming on one leg, but he’s coming.' : lateKnown ? `Nell’ll be in at 6:${ferryIn - SIX_PM}.` : 'Three minutes. For whoever that turns out to be.' },
    ], { self: () => knows(s, 'ferryLate') || knows(s, 'ari') ? 'hold' : 'leave', knew: ['three aboard for the 6:31', ...(['ferryLate', 'ari', 'hopping', 'water', 'three'].filter(k => knows(s, k)))], touches: ['bus', 'train', 'ari'] });
    if (a === 'leave' || a === 'hold') { story.choices.driver = a as Driver; break; }
    looked.add(a); glance(s, a, late, ferryIn, n);
  }
  const hold = story.choices.driver === 'hold', now = evening(chosen(s), n), { record, ...facts } = now;
  void record; story.evening = facts;
  s.me({ act: 'talk', at: 'bus.radio' }).say(RUTH, `6:${now.busLeft - SIX_PM}.`, { via: 'radio' });
  s.say(0, hold ? `6:${now.busLeft - SIX_PM}? Ruth, that’s your three off the train.` : 'Got you. Gate’s yours.', { via: 'radio', as: 'Station' });
  if (hold) s.say(RUTH, 'I know what it is.');
  s.hear('radioOut', undefined, { at: 'bus.radio' });

  // They are off the boat before the ramp has stopped moving. Then one at a time, because it is a narrow door.
  const on = { at: 0 };
  const ashore = () => {
    s.thing('timetable', `p:${DELL}`, 'teeth');
    s.me({ look: 'landing.step' }).hear('gangway', undefined, { at: 'landing.step' }); SIX.forEach((p, i) => s.go(p, CLUMP[i], { gait: p === MAGS ? 'hurry' : 'run', stance: 'stand', meanwhile: true }));
    if (goer && sailed) s.go(goer, goer === JO ? 'hall.steps' : 'stair.foot', { gait: goer === JO ? 'hurry' : 'walk', meanwhile: true });
    s.hear('stepRun', 'Feet on the ramp. A lot of them.', { at: 'landing.step', beats: [0, 11, 23, 31, 42, 55, 62, 74, 88, 95, 108, 121, 129, 143, 158, 171, 190, 212], gain: .8 });
  };
  const six = () => {
    s.see(`Six of them come up the ramp in a clump, with a tuba in the middle. A young man in front has a timetable in his teeth.${!sailed ? '' : goer === JO ? ' A woman with a tool bag goes the other way, toward the hall, nearly running.' : goer === KIT ? ' A man in coveralls goes the other way, toward the bait shop.' : ''}`);
    const seat = Object.fromEntries(SIX.map(p => [p, `bus.seat${[1, 3, 4, 6, 7, 8, 9][on.at++] ?? 9}`])); for (const p of [DELL, OSRIC, LOTTIE, PRIYA]) s.go(p, seat[p], { stance: 'sit', meanwhile: true }).rest(.5);
    s.thing('timetable', `p:${DELL}`, 'pocket');
    s.go(EMMETT, 'bus.step', { gait: 'run' }).say(EMMETT, 'Thank you. Thank you. Thank you.', { to: RUTH }).say(RUTH, 'It’s a bus, Emmett.').go(EMMETT, seat[EMMETT], { stance: 'sit', meanwhile: true }).rest(.5).go(MAGS, seat[MAGS], { stance: 'sit', meanwhile: true });
  };
  if (ferryIn <= ready) { s.until(ferryIn); if (ferryIn <= now.busLeft && now.six) { ashore(); yield* s.ask('door', [{ id: 'open', say: 'Open the doors', on: 'bus.doorLever', how: 'pull' }], { self: 'open' }); s.hear('doorBus', undefined, { at: 'bus.door' }); six(); } }
  s.until(ready);
  if (ferryIn > ready) gather(s);
  if (hold) {
    s.see('6:20 comes and goes. Nobody says anything. In the mirror Teo Lisk is looking at you.');
    const { a } = yield* s.ask('why', [
      { id: 'say', say: 'Tell them somebody’s coming', on: 'bus.mirror', how: 'talk' },
      { id: 'quiet', say: 'Keep your eyes front', on: 'bus.wheel', how: 'wait' },
    ], { self: 'quiet' });
    flag(s, 'evening.ruthWhy', a);
    if (a === 'say') s.say(RUTH, 'Three minutes. There’s somebody coming.').say(TEO, 'There’s always somebody coming.').does(TEO, 'fold').see('He wraps the other half of the sandwich back up, corner by corner.');
    else s.does(TEO, 'fold').see('He wraps the other half of the sandwich back up, corner by corner. He doesn’t ask.');
    owe(s.world, { k: 'feel', who: TEO, about: RUTH, strain: a === 'say' ? 10 : 22, trust: a === 'say' ? -4 : -12, because: ['ruth/gate'] });
    if (now.ari) {
      // Out at his own front door, over the road, and along the side of the bus. You hear him before you see him.
      s.out(ARI).until(at(n.ariAt) - 1).put(ARI, 'rise.step', {}).until(at(n.ariAt)).go(ARI, 'bus.step', { gait: 'run', meanwhile: true });
      s.hear('stepRun', 'Boot, sock, boot, sock, across the square.', { at: `p:${ARI}`, beats: [0, 40, 74, 114, 148], gain: .8 });
      s.say(ARI, 'Is this the— am I—').say(RUTH, 'Get on, Ari.');
      s.say(ARI, 'Did my mother call you?').rest(.8);
      s.say(RUTH, told(s.world, RUTH, 'ari') ? 'Does your mother look like a woman who calls people?' : knows(s, 'hopping') ? 'No. You left your curtains open.' : 'No. Should she have?');
      if (told(s.world, RUTH, 'ari')) s.looks(ARI, 'ferry').see('He looks past you, at the water, for a second longer than the question needed.');
      s.go(ARI, `bus.seat${now.six && ferryIn <= ready ? 9 : 1}`, { stance: 'sit' }); on.at = Math.max(on.at, 1);
      if (told(s.world, RUTH, 'ari')) learn(s, 'rangAhead', ARI);
    }
    if (ferryIn > ready && now.six) { s.until(ferryIn); ashore(); yield* s.ask('door', [{ id: 'open', say: 'Open the doors', on: 'bus.doorLever', how: 'pull' }], { self: 'open' }); s.hear('doorBus', undefined, { at: 'bus.door' }); six(); }
    s.until(now.busLeft);
  }
  if (!hold && late) s.go(DELL, 'ferry.rail2', { stance: 'stand', meanwhile: true });
  s.me({ look: 'bus.ahead' });
  yield* s.ask('go', [{ id: 'go', say: 'Let the brake off', on: 'bus.brake', how: 'pull' }], { self: 'go' });
  s.ride('bus', now.busLeft, now.stationAt, 'road').me({ look: 'bus.ahead' }).hear('doorBus', undefined, { at: 'bus.door' }).hear('airbrake', 'The brakes let go with a long breath.', { at: 'bus.brake' });
  if (!hold && late) s.does(DELL, 'wave', { loop: true }).see('Out on the water the Soonest is all lit up and coming. Somebody at the rail is waving something flat and white.');
  story.next = 'wren';
};
function glance(s: Scene, a: string, late: boolean, ferryIn: number, n: typeof EVENING) {
  if (a === 'mirror') {
    s.me({ look: 'bus.mirror' }).see('Teo Lisk has a sandwich open on his knees. He’s eaten one half. He’s wrapping the other as if it were breakable.');
    s.say(RUTH, 'Who’s the other half for, Teo?').say(TEO, 'My brother. He’s on the 6:31.').say(RUTH, 'He getting off?').say(TEO, 'No. It stops four minutes.');
    learn(s, 'three'); learn(s, 'teo');
  } else if (a === 'water') {
    s.me({ look: 'landing.water' });
    if (late) s.see('The Soonest’s lamp. It’s the wrong side of the middle. She’s never the wrong side of the middle by now.').think(`She won’t touch before 6:${ferryIn - SIX_PM}.`);
    else s.see('The Soonest, nearly in, with her lamp up and a crowd at the rail.');
    learn(s, 'water');
  } else if (a === 'wing') {
    s.put(ARI, 'rise.window', { act: 'hop' }).me({ look: 'bus.wing' }).see('Behind you, at the foot of the Rise, there’s one window lit. Somebody tall goes past it on one leg. Then back the other way.');
    if (knows(s, 'ari')) s.think('That’ll be him, then.'); else s.think('That’s Nell’s house. What is that boy looking for?');
    learn(s, 'hopping');
  } else {
    s.me({ look: 'bus.strip' }).see('One punch, one punch, one punch. Teo Lisk. Imogen Vale, who’s done her lipstick twice in the window. Cass from the stores, with a case on their knees and a tie on.');
    s.think(`Ten minutes to the station. 6:${n.busReady} makes it by one.`); learn(s, 'three');
  }
}

// ---------------------------------------------------------------- Wren, six
export const wren: Script = function* (s) {
  const n = numbers(s.world), story = s.world.story, now = evening(chosen(s), n), lights = at(n.due), kitIn = went(now, KIT), joIn = went(now, JO), byFerry = now.ride === 'ferry', door = now.crossedAt + 1;
  s.ride('bus', now.busLeft, now.stationAt, 'road').ride('ferry', now.ferryLeft, now.ferryIn, 'west');
  if (now.ride === 'launch') s.ride('launch', at(n.launchReady), now.crossedAt, 'west');
  s.cut('wrenRoom', WREN, 'wren.bed', { t: now.busLeft, look: 'wren.lamp', stance: 'lie' });
  s.put(INES, 'wren.bedside', { stance: 'sit', act: 'read', at: 'wren.page' }).put(ODIE, 'wren.odie', { stance: 'lie' }).put(TAM, 'wren.tam', { stance: 'lie', act: 'sleep' });
  s.thing('lamp', 'wren.lamp', 'on').thing('book', `p:${INES}`, 'shut');
  s.hear('airbrake', 'Outside, a long breath of air. The bus.', { at: 'bus', gain: .45 });
  s.see('A slope of ceiling with a stain like a rabbit. A lamp. Your mother on the edge of the bed with the book shut on her finger.');
  s.say(INES, 'Eyes.', { to: WREN }).say(WREN, 'They are shut.').say(INES, 'The other one.');

  // What you can hear from here is everybody you have already been.
  if (now.busLeft < at(n.ariAt) && !now.ari) {
    s.until(at(n.ariAt)).hear('stepRun', 'Somebody runs across the square. Boot, sock, boot, sock. Then he stops.', { at: 'square.c2', beats: [0, 40, 74, 114, 148], gain: .6 });
    s.say(ARI, 'Oh, you *absolute*—', { via: 'far' }).say(WREN, 'What’s an absolute?').say(INES, 'It’s a kind of bus.');
  }
  if (now.ferryIn >= now.busLeft && now.six < 6) {
    s.until(now.ferryIn).hear('spoons', 'In the kitchen drawer the spoons shiver, stop, and shiver again.', { at: 'wren.drawer' });
    s.say(WREN, 'That’s the Soonest.').say(INES, 'It’s late.');
    s.hear('step', 'A lot of feet come up the ramp fast, and then slow.', { at: 'landing.step', beats: [0, 10, 21, 29, 41, 50, 63, 74, 90, 107, 128, 150, 178, 207, 241, 280], gain: .5 }).rest(1);
    s.say(EMMETT, 'Well. Who’s for a walk?', { via: 'far' });
  } else if (now.ferryIn === now.busLeft) s.hear('spoons', 'In the kitchen drawer the last of the spoons are still going.', { at: 'wren.drawer', gain: .6 }).say(WREN, 'The Soonest was late.').say(INES, 'She waited for somebody.');

  const ask = (say: string, still: string, on: string): Act[] => [
    { id: 'knock', say, on: 'wren.wall', how: 'knock', play: 'knock' },
    { id: 'still', say: still, on, how: 'wait' },
  ];
  const trashcan = () => s.until(lights).hear('chair', undefined, { at: 'hall', gain: .4 }).say(PIM, 'Ladies and gentlemen. This is a trash can.', { via: 'far' }).hear('clap', 'Down in the street, a lot of people clap for longer than you’d expect.', { at: 'hall', gain: .5 });
  const dark = () => { s.until(lights).say(INES, 'That’s lights, honey.').say(WREN, 'He said.').say(INES, 'I know he did.'); s.thing('lamp', 'wren.lamp', 'off').hear('switch', undefined, { at: 'wren.lamp' }).go(INES, 'wren.table1', { gait: 'walk', stance: 'sit' }); };

  if (kitIn && byFerry) {
    s.until(door).put(KIT, 'wren.outside', { act: 'breathless' }).me({ look: 'wren.door' }).hear('step', 'Boots on the outside stair.', { at: 'wren.outside', beats: [0, 38, 76, 114] });
    s.hear('knock', `On the door. ${spoken(story.bell)}.`, { at: 'wren.door', beats: story.bell }).say(INES, 'Now who could that be.');
    const { a, p } = yield* s.ask('knock', ask('Knock back', 'Hide under the covers', 'wren.page'), { self: 'knock' }); answer(s, a, p);
    s.go(INES, 'wren.table1', { stance: 'sit', meanwhile: true }).go(KIT, 'wren.bedside', { stance: 'sit', gaze: `p:${WREN}` });
    if (a === 'still') s.say(KIT, 'Nobody home. I’ll have to read to this pillow.').say(WREN, 'It’s me.').say(KIT, 'It talks.');
    else s.say(KIT, 'I heard a knock.').say(WREN, 'That was me.').say(KIT, 'It was very professional.');
    hand(s.world, 'heron', WREN, 'He put it on the page to hold their place.');
    s.thing('heron', 'wren.page', 'wound').hear('peck', 'Peck, peck. The bill hangs. Peck.', { at: 'wren.page', beats: [...KNOCK] });
    s.say(WREN, 'Make him do it again.').say(INES, 'That was page two.');
    if (joIn) s.until(lights).hear('pianoNote', 'From the hall, one note on the piano. A little flat.', { at: 'hall.piano', gain: .7 }).rest(.8).hear('clap', undefined, { at: 'hall', gain: .5 }); else trashcan();
    s.say(ODIE, 'What’s going on out there?').say(KIT, joIn ? 'That’s Jo’s robot. It’s *meant* to be a bit flat.' : 'Culture.');
    if (joIn) yield* seven(s);
  } else {
    if (joIn && byFerry) {
      s.until(door).hear('stepRun', 'Boots go by under the window, running. They don’t stop here.', { at: 'hall.door', beats: [0, 35, 69, 104, 138, 173, 208, 242], gain: .6 }).say(WREN, 'That’s not him.');
      s.until(lights).hear('pianoNote', 'From the hall, one note on the piano. A little flat.', { at: 'hall.piano', gain: .7 }).rest(.8).hear('clap', undefined, { at: 'hall', gain: .5 });
      s.say(WREN, 'Was that the robot?').say(INES, 'That was the robot.');
    } else trashcan();
    dark();
    if (kitIn) {
      s.until(now.crossedAt).hear('spoons', 'Much later. Only the teaspoons.', { at: 'wren.drawer', gain: .35 }).think('That’s Bram. Bram’s boat only wakes the little ones.');
      s.until(door).put(KIT, 'wren.outside', {}).hear('step', 'Somebody on the stair with his boots in his hand.', { at: 'wren.outside', beats: [0, 90, 190], gain: .3 });
      s.go(KIT, 'wren.bedside', { stance: 'sit', gaze: `p:${WREN}` }).me({ look: `p:${KIT}` }).thing('sketchbook', 'wren.pillow').see('The bed dips. Something thin goes under the edge of your pillow. Paper, folded small. He sits there and doesn’t say anything.');
      const { a, p } = yield* s.ask('knock', ask('Tap on the wall', 'Keep your eyes shut', `p:${KIT}`), { self: 'still' }); answer(s, a, p);
      hand(s.world, 'heron', WREN, 'He stood it on the shelf in the dark.'); hand(s.world, 'sketchbook', WREN, 'He drew it on the launch, on the back of a work order.', 'HOW HE GOES');
      if (a === 'knock') s.rest(1).hear('knock', `On the bed frame, very quietly, he does it back.`, { at: 'wren.bed', beats: strikes(p), gain: .35 }).say(KIT, 'You’re asleep.', { via: 'low' }).say(WREN, 'I know.', { via: 'low' });
      else s.say(KIT, 'He was going to be a flamingo.', { via: 'low' }).see('He says it to the dark, very quietly, all of it, up to the knees.');
    } else {
      s.me({ look: 'wren.view' }).see('Across the water there are still some lights on at the yard. One of them goes out. It comes on. Out. On.');
      s.thing('yardLamp', 'office.window', 'blink').hear('switch', `Far off, a light. ${spoken(story.bell)}.`, { at: 'office.window', beats: story.bell, gain: 0 });
      const { a, p } = yield* s.ask('knock', [
        { id: 'knock', say: 'Do it back with the lamp', on: 'wren.lamp', how: 'light', play: 'knock' },
        { id: 'still', say: 'Watch it', on: 'wren.view', how: 'look' },
      ], { self: 'knock' }); answer(s, a, p);
      if (a === 'knock') { s.thing('lamp', 'wren.lamp', 'blink').hear('switch', undefined, { at: 'wren.lamp', beats: strikes(p), gain: .5 }).rest(2).see('Nothing. Then the window across the water goes mad.'); s.thing('yardLamp', 'office.window', 'mad'); }
      else s.rest(2).see('It does it again. Then again, slower. Then it stays on.').thing('yardLamp', 'office.window', 'on');
      s.say(INES, 'What are you doing up?', { via: 'low' }).say(WREN, 'Nothing.');
      if (joIn && !byFerry) s.until(now.crossedAt).hear('spoons', 'Later, only the teaspoons.', { at: 'wren.drawer', gain: .3 }).hear('step', 'A woman’s boots go past to the hall and stop. Somebody in there is already stacking chairs.', { at: 'hall.door', beats: [0, 52, 103, 156, 208, 262], gain: .4 });
    }
  }
  s.world.story.arg.evening = 1;
  s.fade('under', 3);
  story.next = 'under';
};
/** Somebody else is at work by then. There's four hundred yards of flat water, and no wind. */
function* seven(s: Scene): Part {
  const played = s.world.story.arg.seven as number[] | undefined; if (!played?.length) return;
  s.until(at(40)).say(INES, 'That’s lights, both of you.').thing('lamp', 'wren.lamp', 'off').hear('switch', undefined, { at: 'wren.lamp' });
  s.until(at(60)).me({ look: 'wren.outside' }).hear('drumRim', `A long way off, somebody’s playing something on a rail. ${spoken(played)}.`, { at: 'pier.rail', beats: [...played], gain: .5, force: .6 }).rest(1.2).say(WREN, 'Who’s *that*?', { via: 'low' }).say(KIT, 'That’s Dell. He’s on at seven.', { via: 'low' });
  const { a, p } = yield* s.ask('seven', [
    { id: 'knock', say: 'Do it back with the lamp', on: 'wren.lamp', how: 'light', play: 'knock' },
    { id: 'still', say: 'Listen to it', on: 'wren.outside', how: 'listen' },
  ], { self: 'still' });
  if (a === 'knock') { flag(s, 'evening.lamp'); s.thing('lamp', 'wren.lamp', 'blink').hear('switch', undefined, { at: 'wren.lamp', beats: strikes(p), gain: .5 }).rest(2.2).see('It stops.').rest(1.8).hear('drumRim', 'Then one more, on its own.', { at: 'pier.rail', beats: [0], gain: .5, force: .6 }); }
  else s.rest(2.4).see('It’s got a hole in the middle, where he waits. You keep thinking he’s stopped.');
}
function answer(s: Scene, a: string, p: unknown) {
  const story = s.world.story;
  story.answer = a === 'knock' ? strikes(p, story.bell.length ? story.bell : KNOCK) : [];
  flag(s, 'evening.answered', a === 'knock'); learn(s, 'knock');
}
export { THREE };
