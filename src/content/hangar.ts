// Friday, October 17, eighteen years on. One way it could go. Wren's first
// shift at the board: three jobs, one machine, one man who has to look at
// everything, and a folding chair on the far side of the river with her name on it.
import { at, clockText } from '../core/clock.ts';
import { ARI, evening, HOLLIS, INES, JO, KIT, PIM, WREN } from '../core/evening.ts';
import { KNOCK, spoken, strikes } from '../core/rhythm.ts';
import type { Act, Scene, Script } from '../core/scene.ts';
import { checks, fits, inherit, lay, orderFrom, RING, shift, SHIFT, unaided, type Inheritance, type Job, type JobTimes, type ShiftFacts } from '../core/shift.ts';
import { hand, type World } from '../core/world.ts';
import { noted } from './afternoons/noon.ts';
import { inclined, used } from './habits.ts';
import { chalked, minutesOf, numbers, say, who } from './tell.ts';

const ETTA = who('etta'), CASS = who('cass'), ODIE = who('odie'), TAM = who('tam'), MABEL = who('mabel');
export const SHIFT_DAY = at(18, 289), THREE_PM = SHIFT_DAY + 15 * 60;
const hm = (m: number) => clockText(THREE_PM + m).replace(/ [ap]m$/, '');
const CALLED: Record<Job, string> = { freight: 'The island plane', show: 'The yellow one', workshop: 'Etta' }, SHORT: Record<Job, string> = { freight: 'Island plane', show: 'Yellow one', workshop: 'Etta' };
const long = (n: number) => n === 60 ? 'an hour' : n === 70 ? 'an hour and ten' : say(n);
/** Where every strip on the board would sit, as start, end, look, finish for each job in turn. */
const pegs = (jobs: readonly JobTimes[]): number[] => RING.flatMap(id => { const j = jobs.find(x => x.id === id)!; return [j.start, j.end, j.check, j.finish]; });
const forecast = (jobs: readonly JobTimes[]) => jobs.map(j => `${SHORT[j.id]} ${hm(j.finish)}`).join(' · ');

/** What the old evening left behind for this one. */
export const handedFrom = (w: World): Inheritance => {
  const c = w.story.choices; return inherit(w.story.evening ?? evening({ pilot: c.pilot ?? 'sail', runner: c.runner ?? 'keep', driver: c.driver ?? 'leave' }, numbers(w)));
};

/** That shift as it was planned in this history, all the way through. */
export const planned = (w: World): ShiftFacts => { const f = w.story.flags; return shift(handedFrom(w), { first: f['w18.first'] as Job, bench: f['w18.bench'] as Job, until: f['w18.until'] as 'home' | 'stay', look: f['w18.look'] === 'quick' ? 'quick' : 'close' }); };

export const wren18: Script = function* (s) {
  // This shift is a glimpse. It can also be visited from years later.
  const back = s.t;
  const story = s.world.story, from = handedFrom(s.world), fit = fits(from), fair = SHIFT.fair, bell = story.bell.length ? story.bell : [...KNOCK];
  s.cut('works', WREN, 'floor.coats', { t: THREE_PM - 9, look: 'floor.coat', title: 'Eighteen years on', sub: 'One way it could go', weather: 'fair' }).thing('coat', 'floor.coat');
  s.set('hangarInside', { year: 18, bays: 2, four: 'shut', ...chalked(s.world, 18) }).set('floor.clock', { fast: 4 });
  s.put(HOLLIS, 'floor.machine', { act: 'read', at: 'floor.rack', gaze: null }).put(JO, 'bay2.work0', { act: 'wrench', at: 'bay2.craft' }).put(ETTA, 'floor.prep1', { act: 'fold', gaze: `p:${WREN}` });
  if (from.hands) s.put(ARI, 'bay2.work1', { act: 'hammer', at: 'bay2.craft' });
  s.see('A long cold shed with its doors open to the river. Two airplanes with their skins off. Between them stands a machine taller than you are, with three cradles on it like a fairground wheel. At the back there’s a bay with a padlock on it, and beside the padlock a nail with nothing on it.');
  s.say(HOLLIS, 'Hallow? You’re on the board. Take the coat nobody’s using.', { to: WREN });
  yield* s.ask('coat', [{ id: 'coat', say: 'Put the coat on', on: 'floor.coat', how: 'take', cost: 1 }], { self: 'coat' });
  s.thing('coat', 'me', 'worn').hear('soft').see('It’s a brown shop coat gone soft at the elbows. The pocket says GUS.');
  s.go(ETTA, 'floor.byBoard', { gaze: `p:${WREN}`, meanwhile: true }).me({ mark: 'floor.board', look: 'floor.clock' });
  // From the machine, Hollis crosses the aisle Wren just used. Let her
  // clear it before he comes over to explain the orders.
  s.go(HOLLIS, 'floor.orders', { gaze: `p:${WREN}`, meanwhile: true });
  s.say(ETTA, 'That clock’s four minutes fast. Nobody knows why.', { to: WREN }).say(HOLLIS, 'Somebody knows why.');
  s.say(HOLLIS, 'Three for the jig. It only turns the one way, so all you get to say is who goes first.', { to: WREN });
  s.say(HOLLIS, 'Island plane leaves at five. The man wants the yellow one at quarter past.').say(ETTA, 'And me.').say(HOLLIS, 'And her.');
  s.say(WREN, 'What’s the matter with her?').say(HOLLIS, 'Nothing a bellcrank won’t fix. They tell me you’re good with one.').say(WREN, 'I’m good with a bird.').say(HOLLIS, 'Same thing with the feathers off.').me({ look: 'floor.pegs' });

  const looks: Act[] = [
    { id: 'rings', say: 'Ask about the pencil rings', on: 'floor.rack', how: 'look', cost: 3 },
    { id: 'job', say: 'Ask Jo what isn’t on the board', on: `p:${JO}`, how: 'walk', walk: true, cost: 3 },
    { id: 'hold', say: 'See what’s in the island plane', on: 'bay2.craft', how: 'walk', walk: true, cost: 3 },
    { id: 'phone', say: 'Look at your phone', on: 'me.pocket', how: 'take', cost: 3 },
    ...inclined(s, 'listen', { id: 'feet', say: 'Listen for somebody running', on: 'floor.door', how: 'listen', cost: 3 }),
    ...inclined(s, 'ask', { id: 'who', say: 'Ask who else is waiting', on: `p:${HOLLIS}`, how: 'talk', cost: 3 }),
    ...inclined(s, 'quiet', { id: 'quiet', say: 'Stand by Hollis and don’t say anything', on: `p:${HOLLIS}`, how: 'wait', cost: 3 }),
    ...inclined(s, 'tally', { id: 'count', say: 'Count who gets left', on: 'floor.board', how: 'count', cost: 3 }),
  ];
  const seen = new Set<string>();
  while (seen.size < 2) {
    const { a } = yield* s.ask('before', [...looks.filter(x => !seen.has(x.id)), { id: 'start', say: 'Get to the board', on: 'floor.pegs', how: 'walk' }], { self: 'rings' });
    if (a === 'start') break;
    seen.add(a); beforeThree(s, a, from);
    // The fuselage hides the pegboard from the cargo door. Finish the
    // round trip within the same three minutes, before the next question.
    if (seen.size === 1 && (a === 'hold' || a === 'job')) {
      s.me({ mark: 'floor.board', look: 'floor.rack' });
    }
  }
  s.until(THREE_PM).hear('whistle', 'The three o’clock whistle.', { at: 'floor.clock', gain: .6 }).me({ mark: 'floor.board', look: 'floor.pegs' });

  // The board. Hollis makes up his own mind how hard to look, and has been asked before.
  const look = s.mind('hollis', HOLLIS, [{ id: 'close', say: 'Look as long as it takes' }, { id: 'quick', say: 'Sign a bit sooner' }], () => 'close', { knew: ['five o’clock', 'quarter past five', 'the ring in pencil'], touches: ['floor'] }) as 'close' | 'quick', check = checks(look);
  s.thing('board', 'floor.pegs', JSON.stringify(RING.flatMap(id => [-1, fit[id], -1, check[id]])), `Three strips of wood on three lines of pegs, each cut to the length of a job. ${CALLED.freight} is ${long(fit.freight)} on the jig, and then Hollis has to look at it for ${minutesOf(check.freight)}. ${CALLED.show} is ${long(fit.show)}, and ${long(check.show)}. Etta is ${long(fit.workshop)}, and ${long(check.workshop)}.`);
  if (from.hands) s.say(ARI, 'It’s an hour because there’s two of us. You’re welcome.', { to: WREN, via: 'far' }); else s.say(JO, 'It’s a two-person job, this one.', { to: WREN, via: 'far' }).say(WREN, 'Who’s the other person?', { to: JO }).say(JO, 'There isn’t one.', { via: 'far' });
  if (from.tool) { s.put(CASS, 'floor.door', { gaze: `p:${WREN}` }).go(CASS, 'bay1.work0', { gait: 'carry', meanwhile: true }).say(CASS, 'Thirty miles with this case on my knees. Where’s my yellow airplane?', { via: 'far' }); s.thing('case', `p:${CASS}`); }
  else s.say(HOLLIS, 'The reamer for the yellow one’s older than you are. It doesn’t like to be hurried.');
  s.say(WREN, 'Can you look at two at once?', { to: HOLLIS }).say(HOLLIS, 'No.').say(WREN, 'Can you look faster?').say(HOLLIS, 'I could look worse.');
  if (look === 'quick') s.rest(1.6).looks(HOLLIS, 'bay2.craft').say(HOLLIS, 'All right. I’ll look worse.');

  const laid = (first: Job, bench?: Job) => { const f = { ...fit }; if (bench) f[bench] = Math.max(0, f[bench] - SHIFT.help); return lay(orderFrom(first), f, check); };
  const knew = ['the board', 'five o’clock', 'quarter past five', 'six o’clock', ...[...seen].map(x => 'w18.' + x)];
  const first = (yield* s.ask('first', RING.map((id): Act => { const j = laid(id); return { id, say: id === 'workshop' ? 'Etta first' : CALLED[id] + ' first', on: `peg.${id}`, how: 'peg', weigh: true, aside: forecast(j), with: { pegs: pegs(j) } }; }), { self: () => unaided(from, { look }).first, knew, touches: ['floor'] })).a as Job;
  s.thing('board', 'floor.pegs', JSON.stringify(pegs(laid(first)))).hear('peg', undefined, { at: 'floor.pegs' });
  s.say(HOLLIS, `${CALLED[first]}${first === 'workshop' ? ' first' : ''}. All right.`).say(HOLLIS, 'You’ve hands of your own till the first one comes off. What do you want to do with them?', { to: WREN });
  const HELP: Record<Job, [string, string]> = { freight: ['Lay out the island plane’s bolts', 'prep.bolts'], show: ['Ream the yellow one’s pins', 'floor.bench2'], workshop: ['Sit down with Etta', `p:${ETTA}`] };
  const bench = (yield* s.ask('bench', RING.map((id): Act => { const j = laid(first, id); return { id, say: HELP[id][0], on: HELP[id][1], how: 'signal', weigh: true, aside: forecast(j), with: { pegs: pegs(j) } }; }), { self: () => unaided(from, { first, look }).bench, knew, touches: ['floor', 'teach'] })).a as Job;
  const jobs = laid(first, bench); s.thing('board', 'floor.pegs', JSON.stringify(pegs(jobs))).hear('peg', undefined, { at: 'floor.pegs' });
  if (bench === 'workshop') s.say(HOLLIS, 'That won’t get anything out the door.', { to: WREN }).say(WREN, 'No.').see('He finds an eraser in his pocket, looks at it, and puts it down on the bench by Etta where they can both see it.').thing('eraser', 'prep.rubber');
  else s.say(HOLLIS, 'I’ll do Etta’s with her. She’ll get the watching of it.').see('Etta puts her glasses down off the top of her other glasses.').me({ mark: bench === 'freight' ? 'floor.prep' : 'floor.bench2', look: 'floor.machineWork' });

  // The afternoon, in the order it happens.
  const plan = { first, bench, look } as const, f = shift(from, { ...plan, until: 'stay' }), leave = f.leaveBy, lesson = jobs.find(j => j.id === 'workshop')!;
  type Turn = { t: number; go: () => Generator<never, void, never> | void; k: string };
  const turns: Turn[] = jobs.map(j => ({ t: j.finish, k: j.id, go: () => done(s, j.id, j.finish, bench === 'workshop', taught || bench === 'workshop' ? 'floor.pegs' : 'floor.machineWork') }));
  if (f.freightAt > SHIFT.freightDue) turns.push({ t: SHIFT.freightDue, k: 'five', go: () => { s.see('Five o’clock. Two men from the island plane walk over to the jig, look at it, and walk back.').say(JO, 'They’ll fly it in the morning.', { to: WREN, via: 'far' }); if (seen.has('hold')) s.think('That cake won’t.'); } });
  if (f.showAt > SHIFT.showDue) turns.push({ t: SHIFT.showDue, k: 'quarter', go: () => { s.see('Quarter past. The man who came for the yellow one says he understands. He says it twice.'); } });
  turns.sort((a, b) => a.t - b.t || a.k.localeCompare(b.k));
  let taught = false; const teach = function* () { taught = true; s.until(THREE_PM + lesson.start); yield* theBird(s, from, bench === 'workshop'); };
  const run = function* (until: number) {
    while (turns.length && turns[0].t <= until) { if (!taught && lesson.start <= turns[0].t && lesson.start <= until) yield* teach(); const x = turns.shift()!; if (x.k === 'workshop') s.go(HOLLIS, 'prep.far', { gait: 'walk', gaze: `p:${ETTA}`, meanwhile: true }); if (taught) s.me({ look: x.k === 'workshop' ? `p:${ETTA}` : x.k in CALLED ? 'floor.machineWork' : 'floor.clock' }); s.until(THREE_PM + x.t); x.go(); }
    if (!taught && lesson.start <= until) yield* teach();
  };
  yield* run(leave);

  // The last boat that gets there.
  s.until(THREE_PM + leave).hear('soft').say(TAM, 'WHERE ARE YOU. HE’S DOING HIS INTERVIEW VOICE.', { via: 'page' });
  if (from.van) s.say(HOLLIS, 'The six have their boat at the pier. They’ll hold it for you till twenty-five to.', { to: WREN }).say(WREN, 'It’s twenty-five to.').say(HOLLIS, 'Then I’d run.');
  else s.say(HOLLIS, 'There’s the Soonest at twenty past. After that it’s ten past six.', { to: WREN }).say(WREN, 'It’s twenty past.').say(HOLLIS, 'So it is.');
  const left = turns.filter(x => x.k in CALLED).map(x => x.k as Job), last = jobs[2].finish;
  const until = (yield* s.ask('until', [
    { id: 'home', say: 'Hang the coat up and run', on: 'floor.coat', how: 'leave', weigh: true, aside: (!left.length ? 'There’s nothing left on the board.' : `${left.map(x => CALLED[x]).join(' and ').replace('and The', 'and the')} ${left.length > 1 ? 'wait' : 'waits'} until tomorrow.`) + (seen.has('count') ? ' There’s eight other people on this floor.' : '') },
    { id: 'stay', say: left.length ? 'Stay till they’re done' : 'Stay and sweep up', on: 'floor.board', how: 'peg', weigh: true, aside: left.length ? `Last one’s off at ${hm(last)}. The birds are at six.` : 'The birds are at six.' },
  ], { self: () => unaided(from, plan).until, knew: [...knew, 'the last boat'], touches: ['fair', 'floor'] })).a as 'home' | 'stay';
  const facts = shift(from, { ...plan, until }); void facts.jobs;
  Object.assign(story.flags, { 'w18.first': first, 'w18.bench': bench, 'w18.until': until, ...(look === 'quick' ? { 'w18.look': look } : {}), 'w18.freight': facts.freightOnTime, 'w18.show': facts.showOnTime, 'w18.trained': facts.trained, 'w18.fair': facts.atFair, 'w18.freightReady': facts.freightReleased, 'w18.showReady': facts.showReleased, 'w18.workshop': facts.workshopDone });

  if (until === 'home') {
    s.thing('coat', 'floor.coat');
    if (left.includes('workshop')) s.me({ mark: 'floor.byEtta', look: `p:${ETTA}`, gait: 'run' }).say(WREN, 'Tomorrow. First thing. I swear.', { to: ETTA }).say(ETTA, 'It’s fine.').see('She says it to the bellcrank.');
    else if (left.length) s.say(WREN, 'Will it keep?', { to: HOLLIS }).say(HOLLIS, 'Everything keeps. That’s what’s wrong with it.');
    else s.say(HOLLIS, 'Go on. I’ll do the lights.');
    yield* theFair(s, bell, fair);
  } else {
    yield* run(SHIFT.close); yield* theCrate(s, seen.has('job'));
  }
  story.flags['w18.done'] = true;
  s.world.t = Math.max(back, s.t);
  s.fade('under', 3); story.next = 'under';
};

function beforeThree(s: Scene, a: string, from: Inheritance) {
  if (a === 'rings') {
    s.me({ mark: 'floor.time', look: 'floor.rack' }).see('Every job has a sheet of paper that goes around with it. On some of the sheets one line has a pencil ring drawn around it.');
    s.say(WREN, 'What’s the ring?', { to: HOLLIS }).say(HOLLIS, 'Means I’m the only one here who can do that one.').say(WREN, 'What happens when you’re on vacation?').say(HOLLIS, 'I’ve never cared for vacations.');
    s.say(ETTA, 'When he’s taught you, he rubs it out. He’s rubbed out four.').say(HOLLIS, 'Three.').say(ETTA, 'Three and me.');
    // Somebody came in one night when she was ten, and nobody has ever seen it go home.
    const card = noted(s.world, 'cabinet.card'); if (card) s.me({ look: 'floor.clockcard' }).see(`Next to that there’s the rack with the time cards. One of them ${card === 'PELICAN' ? 'says PELICAN' : 'hasn’t got a name on it'}. It clocked in at ${clockText(Number(noted(s.world, 'cabinet.punched')))} one morning fourteen years ago, and it hasn’t clocked out.`);
  } else if (a === 'job') {
    s.me({ mark: 'bay2.byJo', look: `p:${JO}` }).say(WREN, 'Show me the job you do every day that nobody put on there.', { to: JO }).looks(JO, `p:${WREN}`).rest(1);
    s.go(JO, 'floor.door', { gait: 'walk', meanwhile: true }).me({ mark: 'floor.goods', look: `p:${JO}` }).go(JO, 'floor.door', { gait: 'walk' }).does(JO, 'sweep', { loop: true, text: 'Jo thinks about it. Then she gets a broom and does the groove the big doors run in, all forty feet.' });
    s.say(JO, 'Otherwise it goes home in everybody’s shoes.', { to: WREN }).say(WREN, 'Should I put it on the board?').say(JO, 'Put it on the board and somebody’ll time it.');
    s.go(JO, 'bay2.work0', { gait: 'walk', meanwhile: true }).does(JO, 'wrench', { at: 'bay2.craft', loop: true });
  } else if (a === 'feet') {
    used(s, 'listen', from.tool, 3);
    if (from.tool) s.hear('stepRun', 'A long way off, down on the pier, somebody’s running with something heavy. They keep stopping to change hands.', { at: 'floor.door', beats: [0, 32, 64, 96, 210, 242, 274, 306], gain: .22 }).say(WREN, 'There’s somebody coming.', { to: HOLLIS }).say(HOLLIS, 'There’s always somebody coming.');
    else s.hear('drill', 'A drill. A radio. No feet.', { at: 'bay2.craft', gain: .5 }).say(HOLLIS, 'Have you lost something?', { to: WREN }).say(WREN, 'I thought I heard somebody running.').say(HOLLIS, 'Not in here. There’s a sign.');
  } else if (a === 'who') {
    used(s, 'ask', true, 3); s.say(WREN, 'Who else is waiting?', { to: HOLLIS }).say(HOLLIS, 'For the island plane? Forty houses.').say(WREN, 'And the yellow one?').say(HOLLIS, 'One man. He’s enjoying it.').say(WREN, 'And Etta?').rest(1).say(HOLLIS, 'Since January.').looks(ETTA, `p:${WREN}`).say(ETTA, 'February.');
  } else if (a === 'quiet') {
    s.me({ mark: 'floor.time', look: `p:${HOLLIS}` }); used(s, 'quiet', true, 3); s.rest(1.6).say(HOLLIS, 'What?', { to: WREN }).rest(2.2).say(HOLLIS, 'I’ve put in to stop at Christmas.').rest(1.8).say(HOLLIS, 'I put in every Christmas. Then I look at who’d do it.');
  } else if (a === 'count') {
    s.me({ look: 'floor.pegs' }); used(s, 'tally', true, 3); s.say(JO, 'What are you doing with your fingers?', { to: WREN }).say(WREN, 'Nothing.').think('Nine of us, and one boat that gets there in time. Jo’s looked at that clock twice.');
  } else if (a === 'hold') {
    s.me({ mark: 'bay2.work2', look: 'bay2.craft' }).see('Mail sacks. A box of insulin, packed in ice. Eleven library books. A wedding cake in two halves, each with its own seat belt.');
  } else {
    s.me({ act: 'take', at: 'me.pocket' }).thing('phone', 'me', 'chair').see('Odie’s sent a picture. The landing square, a table of wooden birds, a row of folding chairs. One of the chairs has a paper plate taped to the back. The plate says WREN.');
    s.say(ODIE, 'Dad won’t let anyone sit in it. Tam’s been standing up since two.', { via: 'page' }).think('Six o’clock. I turn the crank. I’ve always turned the crank.').thing('phone', null);
  }
}

/** One thing comes off the jig, and Hollis has looked at it. That's what there is to see: him, signing. */
function done(s: Scene, id: Job, finish: number, coached: boolean, back: string) {
  s.me({ look: `p:${id === 'workshop' ? ETTA : HOLLIS}` });
  const signs = (at: string) => { if (at === 'floor.rack') s.go(HOLLIS, 'floor.atRack', { gait: 'walk', gaze: 'floor.rack' }); return s.does(HOLLIS, 'write', { at }).rest(2).does(HOLLIS, 'nod'); };
  if (id === 'freight') {
    if (finish <= SHIFT.freightDue) signs('floor.rack').see(finish === SHIFT.freightDue ? 'Five o’clock exactly. Hollis is still writing his name when the propeller starts to turn.' : 'Hollis takes his glasses off, folds them, and signs his name once. The island plane rolls out into the light.').set('craft.island', { out: true }).me({ mark: 'floor.timeside', look: `p:${HOLLIS}` }).looks(HOLLIS, 'me').say(HOLLIS, 'That’s her.', { to: WREN });
    else signs('floor.rack').see('The island plane’s done. There’s nobody left to give it to until morning.').set('craft.island', { done: true });
  } else if (id === 'show') {
    if (finish <= SHIFT.showDue) signs('floor.rack').see('The yellow one’s signed off. The man who came for it walks all the way around, touching things, and forgets that any of you are there.').set('craft.yellow', { out: true });
    else signs('floor.rack').see('The yellow one’s done. It looks very good in there on its own.').set('craft.yellow', { done: true });
  } else if (coached) {
    s.does(ETTA, 'write', { at: 'prep.etta' }).rest(2).does(ETTA, 'nod').see('Hollis turns the paper around to face Etta and gives her the pencil. She signs for it. Then he finds the ring he drew and rubs it out, and blows away the crumbs.').thing('workOrder', 'prep.etta', 'signed').say(HOLLIS, 'Four.');
    s.feels(ETTA, 60, 90);
  } else signs('prep.etta').see('Etta gets it on the third go, with Hollis’s hand over hers. He signs for it. He doesn’t touch the ring.').thing('workOrder', 'prep.etta', 'his');
  s.me({ look: back }).go(HOLLIS, 'floor.orders', { gait: 'walk', gaze: 'floor.rack', meanwhile: true });
}

/** What a bellcrank does. */
function* theBird(s: Scene, from: Inheritance, mine: boolean) {
  s.me({ mark: 'floor.prep', look: `p:${ETTA}` }).put(ETTA, 'floor.prep1', { gaze: 'prep.top', act: 'read', at: 'prep.top' }).thing('workOrder', 'prep.etta', 'three');
  s.say(ETTA, 'So it pulls here, and that goes up. And if I had a bigger arm it’d go up more, and slower. No. Less.', { to: WREN });
  const { a } = yield* s.ask('lesson', [
    { id: 'bird', say: 'Show her on the bird', on: 'me.pocket', how: 'wind' },
    { id: 'wait', say: 'Let her find out', on: `p:${ETTA}`, how: 'wait' },
  ], { self: from.lesson === 'jo' ? 'wait' : 'bird' });
  s.world.story.flags['w18.taught'] = a;
  if (a === 'bird') {
    s.thing('heron', 'prep.top', 'old').me({ act: 'wind', at: 'prep.top', look: 'prep.top' }).hear('winding').hear('peck', 'Peck, peck. The bill hangs in the air. Peck.', { at: 'prep.top', beats: [...KNOCK], gain: .7 });
    s.see('You take him out of your pocket and stand him on the bench. He used to be red. He’s still red where nobody’s held him.');
    s.say(ETTA, 'It pulls sideways and he pecks down.', { to: WREN }).say(WREN, 'That’s all it’s for. It turns a pull around a corner.', { to: ETTA });
  } else s.rest(1.6).say(ETTA, 'Are you going to tell me?', { to: WREN }).say(WREN, 'No.').rest(1.4).does(ETTA, 'wrench', { at: 'prep.top' }).say(ETTA, 'Oh. It turns it around a corner.');
  s.say(ETTA, 'Who showed you?', { to: WREN });
  if (from.lesson === 'kit') s.say(WREN, `My dad. I was six. I was supposed to be asleep.${noted(s.world, 'knees.showed') ? ' He let me hold the file.' : ''}`);
  else if (from.lesson === 'jo') s.say(WREN, 'Jo did. She showed me by not showing me.').say(JO, 'It works.', { via: 'far' });
  else if (from.lesson === 'book') s.say(WREN, 'I’ve got a drawing. He did it on a boat in the dark. There’s a thumbprint on every page.');
  else s.say(WREN, 'Nobody. There’s a book. It’s all pictures of his hands, and it never says what they’re doing.');
  if (mine) s.say(ETTA, from.tool ? 'My uncle handed my dad half a sandwich through a train window here once. Dad said right, that’s the town, then.' : 'My uncle missed a train here once, because the bus waited for somebody. My dad was on the train. He still brings up the sandwich.', { to: WREN });
  s.thing('heron', 'me', 'pocket').me({ mark: 'floor.board', look: 'floor.pegs' });
}

function* theFair(s: Scene, bell: readonly number[], fair: number) {
  const story = s.world.story;
  s.cut('fair', WREN, 'fair.crank', { t: THREE_PM + fair - 2, look: 'fair.stand', weather: 'fair' }).set('fair', { stage: 'during' });
  s.put(TAM, 'fair.chair', { stance: 'sit', gaze: `p:${WREN}` }).put(KIT, 'fair.byBoard', { gaze: `p:${WREN}`, mood: [40, 80] }).put(INES, 'fair.crowd1', { gaze: `p:${WREN}` }).put(ODIE, 'fair.crowd2', { gaze: 'fair.stand' }).put(PIM, 'fair.judge0', { gaze: 'fair.stand' }).put(MABEL, 'fair.judge1', { stance: 'sit', gaze: 'fair.stand' });
  s.hear('laugh', undefined, { at: 'fair.crowd4', gain: .5 }).see('The square, strung with lamps. A table of birds made out of wood and tin and one of them out of a shoe. A folding chair with a paper plate on the back, and your sister getting out of it very fast.');
  s.go(TAM, 'fair.crowd3', { gait: 'hurry', gaze: `p:${WREN}` }).say(TAM, 'I was keeping it warm.', { to: WREN }).say(KIT, 'You’ve got grease on your ear.', { to: WREN }).say(WREN, 'Is it straight?', { to: KIT }).say(KIT, 'It’s a heron. They’re not meant to be straight.');
  s.until(THREE_PM + fair).say(PIM, 'Ladies and gentlemen. This is a bird.');
  yield* s.ask('crank', [{ id: 'crank', say: 'Turn the crank', on: 'fair.stand', how: 'crank', play: 'crank' }], { self: 'crank' });
  s.hear('crank', undefined, { at: 'fair.stand' }).me({ look: 'fair.board' }).thing('contestBird', 'fair.stand', 'peck').hear('peck', `The big bill comes down on the board. ${spoken(bell)}.`, { at: 'fair.stand', beats: [...bell], gain: 1.2 });
  s.say(KIT, 'I cut the cam by ear. That’s how the boat went.', { to: WREN }).say(WREN, 'Boats don’t go like that.').say(KIT, 'One did.');
  s.rest(1).say(PIM, 'Fourth.', { to: WREN }).say(ODIE, 'Out of how many?').say(PIM, 'Don’t ask me that, Odie.');
  // There were two of them for years. The other one always went early.
  const spare = String(noted(s.world, 'knees.bird') ?? 'him'); if (spare !== 'him') s.say(TAM, `We put ${spare} in as well.`, { to: WREN }).say(PIM, 'Third.', { to: WREN }).say(WREN, 'He goes *early*.', { to: PIM }).say(PIM, 'There isn’t a rule.');
  s.hear('flap', 'Then somebody’s kid lets theirs go before they’re told to, and that’s it. All of them go at once. They whir and clack and walk off the end of the table.', { at: 'fair.table' }).does(KIT, 'laugh').does(TAM, 'laugh');
  s.me({ mark: 'fair.chair', stance: 'sit', look: 'fair.table' }).hear('peck', 'In your pocket something goes off by itself. Two taps. A pause. One more.', { at: 'me.pocket', beats: [...KNOCK], gain: .8 });
  hand(s.world, 'heron', WREN, 'She had it in her pocket at the fair.'); story.flags['w18.crank'] = true;
}

function* theCrate(s: Scene, swept: boolean) {
  s.until(THREE_PM + SHIFT.fair + 5).out(CASS).out(ARI).thing('phone', 'me', 'empty').hear('soft').see('Odie’s sent another picture. Same square, same lamps. Everyone’s on their feet, looking at something off to the left. In front of them there’s an empty folding chair.').thing('phone', null);
  s.me({ mark: 'floor.board', look: `p:${JO}` }).put(JO, 'floor.orders', { gaze: `p:${WREN}` }).say(JO, 'You did fine.', { to: WREN }).say(WREN, 'Did I?').say(JO, 'I’m going home, aren’t I?').out(ETTA).go(JO, 'floor.door', { gait: 'walk', meanwhile: true });
  s.until(THREE_PM + SHIFT.close).out(JO).put(HOLLIS, 'floor.bench3', { act: 'fold' }).set('hangarInside', { lamps: 'low' }).hear('switch', undefined, { at: 'floor.clock' });
  s.me({ mark: 'floor.board', look: 'floor.pegs' }).see(swept ? 'Half the lamps are off. You’ve done the groove in the doors, all forty feet. There’s nothing left on the board but pegs.' : 'Half the lamps are off. There’s nothing left on the board but pegs.');
  if (s.world.story.flags['w18.look'] === 'quick') s.say(HOLLIS, 'I never looked at the tail pins. I said I had.', { to: WREN }).rest(1.4).say(HOLLIS, 'I’ll come in early.');
  s.me({ mark: 'floor.crate', look: 'floor.goods' }).thing('crate', 'floor.goods', 'shut', 'By the door there’s a packing crate that wasn’t there before. W. HALLOW, it says. DO NOT SHAKE.');
  s.hear('peck', 'From inside it. Two taps. A pause. One more.', { at: 'floor.goods', beats: [...KNOCK], gain: .7 });
  const { a, p } = yield* s.ask('crate', [
    { id: 'knock', say: 'Knock back', on: 'floor.goods', how: 'knock', play: 'knock' },
    { id: 'still', say: 'Leave it', on: `p:${HOLLIS}`, how: 'wait' },
  ], { self: 'knock' });
  s.world.story.flags['w18.knock'] = a === 'knock';
  if (a === 'knock') s.hear('knock', undefined, { at: 'floor.goods', beats: strikes(p) }).say(HOLLIS, 'You know that’s a clock spring in there.', { to: WREN }).say(WREN, 'I know what’s in there.').rest(1).hear('peck', 'Peck, peck. A long wait. Peck.', { at: 'floor.goods', beats: [...KNOCK], gain: .6 });
  else s.hear('peck', 'It does it again, a little slower.', { at: 'floor.goods', beats: KNOCK.map(b => Math.round(b * 1.3)), gain: .5 });
  s.say(HOLLIS, 'They’re only good for ten minutes, those springs.', { to: WREN }).rest(1.4);
  s.me({ look: 'floor.door' }).looks(HOLLIS, 'floor.door').see('The big doors are still open a foot. There’s nobody there. Out on the water there’s one lamp, already halfway over.');
  hand(s.world, 'heron', WREN, 'She had it in her pocket on her first shift.');
}
