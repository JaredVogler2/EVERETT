// Ari's game, in the back of the repair shop, with a cake warming on top of the
// monitor. Ruth is given a bus and some dots. It's one evening, over and over,
// and nobody has told her which.
import { dots, type Dots } from '../../core/afternoons/hidden.ts';
import { at } from '../../core/clock.ts';
import { ARI, evening, KIT, RUTH, type Pilot } from '../../core/evening.ts';
import type { Act, Script } from '../../core/scene.ts';
import { minutesOf, numbers, who } from '../tell.ts';
import { noon, note } from './noon.ts';

const BIX = who('bix');
export const HIDDEN = at(1, 40, 21 * 60 + 30);
/** What's on the glass: where each lot of dots has got to, and the only number it gives anybody. */
export const glass = (d: Dots | null, names = false, left = 0): string => [d ? d.late : 0, d ? (d.three ? 'gone' : 'stuck') : 'bus', d ? (d.one ? 'on' : 'corner') : 'road', d ? d.six : -1, names ? 1 : 0, left].join(',');

export const hidden: Script = noon('hidden', function* (s) {
  const w = s.world, n = numbers(w), boat: Pilot = w.story.choices.pilot ?? 'sail', coin = w.story.choices.runner ?? 'keep', did = w.story.choices.driver ?? 'leave', really = did === 'hold' ? n.busHold : 0;
  s.cut('front', RUTH, 'repair.near', { t: HIDDEN, look: 'repair.dots', stance: 'sit', title: 'A Friday in February', sub: 'Half past nine at night', weather: 'haze' });
  s.put(ARI, 'repair.bench', { stance: 'sit', gaze: `p:${RUTH}` }).put(KIT, 'repair.behindAri', { gaze: 'repair.dots', act: 'fold' }).put(BIX, 'repair.bix', { act: 'eat', gaze: `p:${ARI}` }).thing('dots', 'repair.dots', glass(null)).thing('cake', 'repair.warm').thing('lamp1', 'repair.lantern', 'lit');
  s.see('The back of the repair shop. On the screen there’s a river, and a line going across it, and some dots. There’s a cake on top of the monitor, keeping warm.');
  s.say(ARI, 'It’s one evening. You’ve got the bus. You say when it goes.', { to: RUTH }).say(RUTH, 'I’ve had the bus all *day*.', { to: ARI }).say(ARI, 'This one doesn’t smell.').say(KIT, 'What are the dots?', { to: ARI }).say(ARI, 'People. I haven’t done people yet.');
  s.say(ARI, 'Three of them are on your bus. They’ve got a train to get. There’s a boat, with some on. And there’s another one, there, coming down the road.', { to: RUTH }).say(RUTH, 'Who’s that one?').say(ARI, 'It’s a dot.');
  let d: Dots = dots(boat, coin, 0, n), goes = 0, k = 0;
  for (;;) {
    s.me({ look: 'repair.dots' }); const { a } = yield* s.ask('hold', [
      ...([0, 2, 3, 5] as const).map((m): Act => ({ id: 'h' + m, say: m ? `Give it ${minutesOf(m)}` : 'Go when it says', on: 'repair.type', how: m ? 'wait' : 'put', aside: goes ? '' : ['Three dots have a train.', '', 'That one’s nearly at the corner.', 'I’d never. But it’s not a real bus.'][[0, 2, 3, 5].indexOf(m)] })).map(x => { if (!x.aside) delete x.aside; return x; }),
      ...(goes ? [{ id: 'names', say: '“Who are they?”', on: `p:${ARI}`, how: 'talk' } as Act] : []),
    ], { self: goes ? 'names' : did === 'hold' ? 'h3' : 'h0', knew: ['three with a train', 'one on the road'] });
    if (a === 'names') break;
    k = Number(a.slice(1)); d = dots(boat, coin, k, n); goes++;
    s.me({ act: k ? 'wait' : 'put', at: 'repair.dots' }).rest(k ? 1.4 : .5).hear('latch', undefined, { at: 'repair.dots', gain: .3 }).thing('dots', 'repair.dots', glass(d)).rest(1);
    if (d.three) s.see('Three dots go off up the line. At the end of it they go out.').say(ARI, 'Out’s good. Out’s on the train.', { to: RUTH }).say(RUTH, 'And that one?').rest(.6).see('One dot’s come around the corner of the square. It’s stopped where the bus was.');
    else s.see(`${d.six && boat === 'wait' ? 'All the dots off the boat get on, and the one off the road.' : 'The dot off the road gets on.'} The bus goes up to the end of the line, and three dots get off, and they don’t go out.`).say(RUTH, 'What are they doing?', { to: ARI }).say(ARI, 'Waiting for the next one.').say(RUTH, 'When’s the next one?').rest(.8).say(ARI, 'I didn’t put one in.');
    s.say(KIT, d.late ? `It says you’re ${minutesOf(d.late)} late.` : 'It says you’re on time.', { to: RUTH });
    if (goes > 2) { s.say(RUTH, 'Who *are* they?', { to: ARI }); break; }
  }
  if (goes <= 2) s.say(RUTH, 'Who *are* they?', { to: ARI });
  note(s, 'hidden.first', k);
  s.say(ARI, 'You can have names. It’s N.', { to: RUTH }).me({ act: 'put', at: 'repair.dots' }).hear('latch', undefined, { at: 'repair.dots', gain: .3 }).thing('dots', 'repair.dots', glass(d, true)).rest(1.6);
  s.see('The three by the train say TEO, IMOGEN and CASS.').say(KIT, 'That’s *me*. On the pier. That’s Jo.', { to: ARI }).rest(1).say(RUTH, 'This is October.').say(ARI, 'I put in what I could find out.', { to: RUTH }).rest(.8).say(RUTH, 'Who’s the one on the corner?').say(ARI, 'That’s me.');
  s.think('I’ve done that evening every night since. I do it in the bath. I’ve never once got it to come out with nobody standing there.');
  const same = (k >= n.busHold) === (really >= n.busHold);
  s.say(RUTH, same ? 'That’s what I did. I just did it again.' : 'That isn’t what I did.', { to: ARI }).say(ARI, same ? 'I know. I was there.' : 'No. I know. I was there.', { to: RUTH }).rest(1.4);
  // The seats exchanged. He gets the bus, and does the other thing.
  s.say(KIT, 'Shove over. I’ll do the bus.', { to: RUTH }).say(RUTH, 'Then I’m you.', { to: KIT });
  s.me({ look: 'repair.dots' }); const { a: tok } = yield* s.ask('coin', [
    { id: 'keep', say: 'Get on the boat, as Kit', on: 'repair.type', how: 'put', aside: 'There’s one token, and two dots, and one of them’s him.' },
    { id: 'give', say: 'Give it to Jo, as Kit', on: 'repair.type', how: 'put', aside: 'He’s watching me do it.' },
  ], { self: coin === 'give' ? 'keep' : 'give', knew: ['one token'] });
  const his = did === 'hold' ? 'leave' : 'hold', e = evening({ pilot: boat, runner: tok as 'keep' | 'give', driver: his }, n), out: Dots = { three: e.three === 3, six: e.six, one: e.ari, left: e.busLeft, late: his === 'hold' ? n.busHold : 0, stood: 0 };
  s.thing('dots', 'repair.dots', glass(out, true));
  if (tok === 'keep') s.see('The dot called KIT goes over the river and up a flight of stairs. The one called JO goes back along the pier.').say(KIT, 'She’s gone back to the office.', { to: RUTH }).say(RUTH, 'That’s what you *did*?').rest(.8).say(KIT, coin === 'keep' ? 'That’s what I did.' : 'No. I gave it to her. I’ve wondered, though.');
  else s.see('The dot called JO goes over the river. The one called KIT goes back along the pier, and into the office, and stays there.').say(RUTH, 'What do you do in there all night?', { to: KIT }).rest(.8).say(KIT, coin === 'give' ? 'I’m not telling you.' : 'I don’t know. I got on.');
  if (his === 'hold') s.say(KIT, 'Well, there’s a boy *running*. You’d wait. Anybody’d wait.', { to: RUTH }).rest(1).see('He waits. ARI gets on. The bus goes up to the end of the line. TEO and IMOGEN and CASS get off, and stand there.').rest(1.4).say(KIT, 'How long do they stand there?', { to: ARI }).say(ARI, 'I didn’t put an end in, either.').rest(1.4).say(KIT, 'You do this every *night*.', { to: RUTH });
  else s.say(KIT, 'It’s twenty past. It *says* twenty past.', { to: RUTH }).say(RUTH, 'It does.').rest(.8).see('He goes. ARI comes around the corner of the square, and stops, and turns around once.').rest(1.4).say(KIT, 'Sorry.', { to: ARI }).say(ARI, 'It’s all right. I get a lift from my mother.').rest(1).say(KIT, 'You do this every *night*.', { to: RUTH });
  s.me({ look: 'repair.dots' }); const { a: last } = yield* s.ask('number', [
    { id: 'left', say: `“It says ${out.late ? minutesOf(out.late) : 'nobody’s late'}.”`, on: 'repair.type', how: 'count', weigh: true, aside: `There${out.three && !out.one ? '’s one dot' : ' are three dots'} still standing there.` },
    { id: 'cake', say: 'Cut the cake', on: 'repair.warm', how: 'take', weigh: true, aside: 'He’s gone quiet. I’d let him.' },
  ], { self: 'cake', knew: ['the number'], touches: ['ari'] });
  if (last === 'left') {
    const stuck = out.three ? 1 : 3; note(s, 'hidden.left');
    if (out.late) s.say(RUTH, `It says ${minutesOf(out.late)}.`, { to: ARI }).say(ARI, `It *was* ${minutesOf(out.late)}.`, { to: RUTH }).say(RUTH, 'That’s three people, Ari. Where does it say that?');
    else s.say(RUTH, 'It says nobody’s late.', { to: ARI }).say(ARI, 'Nobody is.', { to: RUTH }).say(RUTH, 'There’s one standing *there*.').say(ARI, 'He’s not late. He’s—');
    s.rest(1.6).see('He pulls the keyboard over. He types for a bit.').does(ARI, 'type', { at: 'repair.dots' }).hear('typing', undefined, { at: 'repair.dots', gain: .6 }).rest(1.2).thing('dots', 'repair.dots', glass(out, true, stuck)).see(`Under LATE there’s another word now. It says LEFT ${stuck}.`).say(BIX, 'Is that a bug?', { to: ARI, via: 'far' }).say(ARI, 'No.', { to: BIX });
  }
  s.thing('cake', 'me', 'cut').see('You cut it into four. Nobody says anything until it’s gone.').music('home', 2).rest(3.4);
});
