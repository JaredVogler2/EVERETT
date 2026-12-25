// Nell, a form from the county, and thirty-nine pencil marks. The form wants
// forty.
import { COUNTY, sofar } from '../../core/afternoons/count.ts';
import { at } from '../../core/clock.ts';
import { DELL, evening, NELL, TOLLY } from '../../core/evening.ts';
import { KNOCK, strikes } from '../../core/rhythm.ts';
import type { Act, Script } from '../../core/scene.ts';
import type { World } from '../../core/world.ts';
import { cap } from '../folk.ts';
import { numbers, say, who } from '../tell.ts';
import { noon, note } from './noon.ts';

const EMMETT = who('emmett'), LOTTIE = who('lottie'), MAGS = who('mags'), OSRIC = who('osric'), PRIYA = who('priya');
export const COUNT = at(0, 325);
/** What the pencil and the log come to by tonight, in this history. */
export function tonight(w: World) { const c = w.story.choices, e = w.story.evening ?? evening({ pilot: c.pilot ?? 'sail', runner: c.runner ?? 'keep', driver: c.driver ?? 'leave' }, numbers(w)); return sofar({ late: e.late, left: e.late ? 1 : 2 }); }

export const count: Script = noon('count', function* (s) {
  const w = s.world, bell = w.story.bell.length ? w.story.bell : [...KNOCK], tally = tonight(w), T = (h: number, m: number) => COUNT + h * 60 + m, up = (n: number) => cap(say(n));
  s.moor('ferry', 'west').moor('launch', 'west').moor('bus', 'road');
  s.cut('ferry', NELL, 'ferry.nell', { t: T(17, 51), look: `p:${PRIYA}`, stance: 'helm', title: 'A Tuesday in November', sub: 'Nine minutes to six', weather: 'haze', on: 'ferry' });
  s.put(PRIYA, 'ferry.radioSide2', { act: 'write', gaze: `p:${NELL}` }).put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' }).put(MAGS, 'ferry.seat1', { stance: 'sit' }).put(OSRIC, 'ferry.seat4', { stance: 'sit' }).put(EMMETT, 'ferry.seat3', { stance: 'sit' }).put(LOTTIE, 'ferry.seat6', { stance: 'sit' }).thing('clipboard', `p:${PRIYA}`);
  s.see('The wheelhouse, tied up at the yard, with the lamps lit. Priya Voss works for the county. She’s gone home on this boat every night for two years, and tonight she’s brought a clipboard.');
  s.say(PRIYA, 'It only wants a signature. It’s the seven-forty.', { to: NELL }).say(NELL, 'What’s the matter with it?', { to: PRIYA }).say(PRIYA, 'There were six people on it last night.').say(NELL, 'They were very *nice* people.').say(PRIYA, `It has to be ${say(COUNTY.floor)}. They’d stop it at New Year. Fridays would be all right.`);
  s.think('When I ring off, and there’s somebody still on that pier, I think, well. There’s the seven-forty.');
  s.say(PRIYA, `They do keep one if the boat before it’s been leaving people behind. ${up(COUNTY.refused)}, since June. There’s a box for it.`, { to: NELL }).say(NELL, 'What’s in the box?').say(PRIYA, 'Nobody’s ever put anything in the box. You’d have to have *counted*.').looks(NELL, 'ferry.chart').rest(1);
  const one = yield* s.ask('papers', [
    { id: 'sign', say: 'Sign for who you carried', on: `p:${PRIYA}`, how: 'write', weigh: true, aside: 'Six, seven, seven, eight, fourteen. It’s all true.' },
    { id: 'pencil', say: 'Show her the edge of the chart', on: 'ferry.chart', how: 'give', weigh: true, aside: `${up(tally.left)}. They all got a good look at me going.` },
  ], { self: 'sign', knew: ['six last night', `${tally.left} in pencil`], touches: ['ferry', 'county'] });
  const shown = one.a === 'pencil'; note(s, 'count.shown', shown);
  if (shown) {
    s.me({ act: 'give', at: 'ferry.chart' });
    s.does(PRIYA, 'read', { at: 'ferry.chart' }).see('Down the margin, in pencil, in fives. She goes down them with the end of her pen, and her lips move.').say(PRIYA, 'Is this *everybody*?', { to: NELL }).say(NELL, 'It’s everybody I saw when I looked around.').rest(1.2).say(PRIYA, `${up(tally.left)}.`).say(NELL, 'There you are, then.').say(PRIYA, 'It has to be forty.').say(NELL, 'It’s *pencil*, Priya. What’s one?').rest(.8).say(PRIYA, 'It’s a person. Isn’t it?');
  } else {
    s.me({ act: 'write', at: `p:${PRIYA}` }).hear('pencil').say(PRIYA, 'I’m sorry. Thank you.', { to: NELL }).rest(.8).looks(PRIYA, 'ferry.chart').say(PRIYA, 'What are those?').say(NELL, 'What are what?').say(PRIYA, 'Down the side.').rest(1).say(NELL, 'Crabs.');
  }
  s.until(T(18, 9)).say(TOLLY, 'THAT’S EVERYBODY, NELL.', { via: 'far' }).put(DELL, 'pier.run2', { act: 'carry', gaze: 'ferry' }).thing('box', `p:${DELL}`).me({ stance: 'lean', look: `p:${DELL}`, at: 'ferry.port' });
  s.see(`A long way down the pier there’s one person, with a big box. He was running. Then he saw how far it was, and he’s stopped.${shown ? ' Priya’s looking at him too. Neither of you says the number.' : ''}`);
  const two = yield* s.ask('ten', [
    { id: 'ring', say: 'Ring off', on: 'ferry.cord', how: 'pull', play: 'bell', weigh: true, aside: shown ? 'He’s forty.' : 'There’s a seven-forty. Till New Year.' },
    { id: 'hold', say: 'Hold her', on: `p:${DELL}`, how: 'signal', weigh: true, aside: shown ? 'With him on it, it’s thirty-nine.' : 'It’d be four minutes, and she’s got a clipboard.' },
  ], { self: 'ring', knew: ['Dell on the pier'], touches: ['ferry', 'dell'] });
  const held = two.a === 'hold'; note(s, 'count.held', held); const STOP = 'You let go, and I think, that’s that, and I stop. And then you *sit* there. Four minutes. I could have been on it.';
  if (held) {
    s.me({ mark: 'ferry.nell', stance: 'helm', act: 'signal', look: `p:${DELL}` }).say(NELL, 'Leave the gate, Tolly.').until(T(18, 12)).say(NELL, 'Look at him. He’s *strolling*.', { to: PRIYA }).go(DELL, 'ferry.first', { gait: 'walk' }).until(T(18, 14)).hear('gangway', undefined, { at: 'ferry.steps' }).put(DELL, 'ferry.backSide2', { gaze: `p:${NELL}` });
    s.say(DELL, 'Were you waiting for *me*?', { to: NELL }).say(NELL, 'No, I like it here.').say(DELL, 'I’d have run.').say(NELL, 'You *were* running. You stopped.').say(DELL, STOP).say(NELL, 'So don’t stop.').rest(.8).say(DELL, 'Half the time you go.');
    s.ride('ferry', T(18, 14), T(18, 23), 'west').hear('bell', undefined, { at: 'ferry.bell', beats: bell, gain: .8 });
  } else {
    const b = strikes(two.p, bell); s.me({ mark: 'ferry.nell', stance: 'helm', act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: b, gain: 1 }).ride('ferry', T(18, 10), T(18, 19), 'west').until(T(18, 11)).put(DELL, 'pier.run2', { stance: 'crouch', act: 'watch', gaze: 'ferry' }).thing('box', 'pier.run1').see('Dell puts the box down on the boards. After a minute he sits on it.');
    if (shown) s.say(NELL, 'Don’t look at me like that.', { to: PRIYA }).say(PRIYA, 'I’m not looking at you.', { to: NELL });
  }
  let kept = false, clock = false, forged = false;
  if (shown) {
    if (held) s.say(DELL, 'What’s thirty-nine?', { to: PRIYA }).say(PRIYA, 'How many people she’s left behind.', { to: DELL }).rest(.8).say(DELL, 'Was I going to be *forty*?').rest(1).say(DELL, 'I could get off.').say(NELL, 'We’re in the middle of the *river*, Dell.');
    const { a } = yield* s.ask('box', [
      held ? { id: 'same', say: 'Let it say thirty-nine', on: `p:${PRIYA}`, how: 'keep', weigh: true, aside: 'It’s what it is.' } : { id: 'forty', say: 'Let her write forty', on: `p:${PRIYA}`, how: 'signal', weigh: true, aside: 'He’s sitting on a box.' },
      ...(held ? [{ id: 'one', say: 'Put one more on the end', on: 'ferry.chart', how: 'write', weigh: true, aside: 'It was nearly him.' } as Act] : []),
      { id: 'log', say: 'Give her the log as well', on: 'ferry.shelf', how: 'give', weigh: true, aside: 'It’s when I really went. Every night. Nobody’s ever asked to see it.' },
    ], { self: held ? 'same' : 'forty', knew: ['the log'], touches: ['county', 'ferry'] });
    if (a === 'log') {
      const lates = tally.late + (held ? 1 : 0), left = tally.left + (held ? 0 : 1), got = tally.got + (held ? 1 : 0); kept = true; clock = true;
      s.thing('ledger', 'ferry.chart').me({ act: 'give', at: 'ferry.chart' }).does(PRIYA, 'read', { at: 'ferry.chart' }).say(PRIYA, `You’re *late*. You’ve been late ${say(lates)} times.`, { to: NELL }).say(NELL, 'There was somebody coming.').rest(1).see('She puts the book flat on the chart, next to the pencil, and runs a finger down each of them at once.');
      s.say(PRIYA, tally.both ? 'It’s never the same night. Except once.' : 'It’s never the same night.', { to: NELL }).say(NELL, tally.both ? 'There was one seat.' : 'What isn’t?').say(PRIYA, `The nights you’re late, nobody’s left. So who were they? The ones you were late for?`).say(NELL, 'Whoever it was.').rest(.8).say(PRIYA, `It’s ${say(got)}. And ${say(left)}. That’s ${say(got + left)} people who needed there to be another boat.`);
      s.say(NELL, 'Then *keep* the other boat.').say(PRIYA, 'I can. They’ll see this column as well, though.').say(NELL, 'What do they do about that one?').say(PRIYA, 'They send you a clock.');
    } else if (a === 'forty') { kept = true; s.does(PRIYA, 'write').hear('pencil').say(PRIYA, 'Forty.', { to: NELL }).rest(1.4).say(PRIYA, 'I’ll put it through. You’ll get a letter. There’s generally a plaque.'); }
    else if (a === 'one') { forged = true; s.me({ act: 'write', at: 'ferry.chart' }).hear('pencil', undefined, { at: 'ferry.chart' }).say(PRIYA, 'Who’s that one?', { to: NELL }).say(NELL, 'That’s Dell.').say(DELL, 'Hello.').say(PRIYA, 'Dell’s *here*.').say(DELL, 'I was nearly left.').rest(1.4).see('Priya looks at the pencil marks for a long time. She doesn’t write any of them down.').say(PRIYA, 'Now I don’t know which of the others are people.', { to: NELL }); }
    else s.say(PRIYA, 'I could come back tomorrow.', { to: NELL }).say(NELL, 'And I’d leave somebody tomorrow, would I?').rest(1).say(PRIYA, 'No. I don’t suppose you would, now.');
  }
  note(s, 'count.nights', kept ? 5 : 1); note(s, 'count.clock', clock); if (forged) note(s, 'count.forged');
  const NEW = at(1, 1), N = (h: number, m: number) => NEW + h * 60 + m, sub = 'Twenty to eight at night';
  s.fade('black', 2);
  if (!kept) {
    s.moor('ferry', 'east').moor('launch', 'west').cut('landing', NELL, 'landing.gangway', { t: N(19, 40), look: 'pier.post', title: 'The first Monday in January', sub, weather: 'fair' }).thing('lantern', 'pier.post', 'lit').put(PRIYA, 'landing.root', { act: 'fold', gaze: 'pier.post' });
    s.see('The landing, with nobody on it. There isn’t a seven-forty. On the end of the yard pier, on the other side, somebody’s got a lamp.').say(PRIYA, 'It’s Dell. He was inventorying something.', { to: NELL }).say(NELL, 'When’s the launch?').say(PRIYA, 'Half past ten.').rest(1).say(PRIYA, 'I’m not here, by the way. I’ve left my clipboard on the bus.');
    const { a } = yield* s.ask('after', [
      { id: 'over', say: 'Go and get him', on: 'ferry.mast', how: 'walk', weigh: true, aside: 'She isn’t insured after seven. Not on a Monday.' },
      { id: 'home', say: 'Go home', on: 'landing.step', how: 'leave', weigh: true, aside: 'If I go once I’ll have to go every time.' },
    ], { self: 'home', touches: ['dell', 'ferry'] });
    note(s, 'count.went', a === 'over');
    if (a === 'home') { s.cut('front', NELL, 'nell.in', { t: N(20, 5), look: 'pier.post', stance: 'stand', weather: 'fair' }).see('You can see the lamp from the sink. You do the dishes. You do some of them again.').until(N(22, 30)).hear('bell', 'The launch, at half past ten.', { at: 'pier.end', beats: [0, 60], gain: .25 }).thing('lantern', null).rest(1.6); return; }
    s.cut('ferry', NELL, 'ferry.nell', { t: N(19, 54), look: 'pier.rail', stance: 'helm', weather: 'fair', on: 'ferry' }).moor('ferry', 'west').put(DELL, 'pier.gang', { gaze: `p:${NELL}`, act: 'carry' }).thing('box', `p:${DELL}`).thing('lantern', 'pier.post', 'lit');
    s.say(DELL, 'I THOUGHT THERE WASN’T ONE.', { via: 'far' }).say(NELL, 'THERE ISN’T.').rest(1.4).see('He gets on. He sits right at the front, with his box, and looks straight ahead, like somebody in a taxi.').rest(1.2); return;
  }
  s.moor('ferry', 'west').cut('ferry', NELL, 'ferry.nell', { t: N(19, 38), look: clock ? 'ferry.clock' : 'ferry.port', stance: 'helm', title: 'The first Monday in January', sub, weather: 'fair', on: 'ferry' }).put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' }).put(MAGS, 'ferry.seat1', { stance: 'sit' }).put(OSRIC, 'ferry.seat4', { stance: 'sit' });
  if (!clock) {
    s.put(DELL, 'ferry.backSide2', { gaze: `p:${NELL}` }).thing('box', 'ferry.shelf').see('There’s a brass plaque on the back wall now. THIS SAILING RETAINED. Tolly’s hung his hat on it.');
    s.say(DELL, 'I always get this one.', { to: NELL }).say(NELL, 'I know you do.').say(DELL, 'I used to run for the other one. In about September I stopped.').say(NELL, 'Why?').say(DELL, 'You’d let go, and I’d think, that’s that, and I’d stop. And then you’d *sit* there. Four minutes. And the one night I ran for it, you’d gone.').rest(1.2).say(NELL, 'I’m trying to be *nice*.').say(DELL, 'I know. It’s awful.');
    const { p } = yield* s.ask('after', [{ id: 'ring', say: 'Ring off', on: 'ferry.cord', how: 'pull', play: 'bell' }], { self: 'ring' }); s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: strikes(p, bell), gain: 1 }).ride('ferry', N(19, 40), N(19, 49), 'west').rest(1.6); return;
  }
  s.put(DELL, 'pier.run2', { act: 'carry', gaze: 'ferry' }).thing('box', `p:${DELL}`).hear('tick', undefined, { at: 'ferry.clock', gain: .5 }).see('There’s a new clock on the wheelhouse wall, with a slot in it. BELLS TO THE MINUTE. BY ORDER. Every time you ring, it prints a piece of paper.');
  s.say(NELL, 'Dell’s running.', { to: TOLLY }).say(TOLLY, 'HE KNOWS WHEN YOU’RE GOING.', { via: 'far' }).go(DELL, 'pier.run1', { gait: 'run' }).until(N(19, 40)).hear('tick', 'The clock clears its throat.', { at: 'ferry.clock' });
  const { a } = yield* s.ask('after', [
    { id: 'ring', say: 'Ring off', on: 'ferry.cord', how: 'pull', play: 'bell', weigh: true, aside: 'To the minute. He’s about twenty yards short.' },
    { id: 'wait', say: 'Let it print', on: 'ferry.clock', how: 'wait', weigh: true, aside: 'It’ll say so. It’ll say so in ink.' },
  ], { self: 'wait', touches: ['dell', 'ferry'] });
  note(s, 'count.went', a === 'wait');
  if (a === 'ring') { s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: bell, gain: 1 }).ride('ferry', N(19, 40), N(19, 49), 'west').thing('strip', 'ferry.clock').hear('pencil', 'DEPARTED 7:40. It’s very pleased with itself.', { at: 'ferry.clock' }).rest(1).think('There’s still room for one more, down the side of the chart.').rest(1.4); return; }
  s.until(N(19, 41)).thing('strip', 'ferry.clock').hear('pencil', 'NOT DEPARTED 7:40. REASON. And then a dotted line.', { at: 'ferry.clock' }).put(DELL, 'ferry.beside', { act: 'breathless', gaze: `p:${NELL}` }).say(DELL, 'Is that thing *talking* to you?', { to: NELL });
  yield* s.ask('reason', [{ id: 'write', say: 'Give it a reason', on: 'ferry.clock', how: 'write' }], { self: 'write' });
  s.me({ act: 'write', at: 'ferry.clock' }).hear('pencil', undefined, { at: 'ferry.clock' }).see('You write DELL.').say(DELL, 'You can’t put *me*.').say(NELL, 'They asked.').rest(1).hear('bell', undefined, { at: 'ferry.bell', beats: bell, gain: 1 }).ride('ferry', N(19, 41), N(19, 50), 'west').until(N(19, 44)).say(NELL, 'Priya says they’ve had a meeting. They want to know what an Osric is.', { to: DELL }).rest(1.4);
});
