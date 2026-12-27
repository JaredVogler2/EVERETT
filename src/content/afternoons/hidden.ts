// Ari's game, in the back of the repair shop, with a cake warming on top of the
// monitor. Ruth is given a bus and some dots, and the handle off a door. It's
// one evening, over and over, and nobody has told her which.
import { doors, dots, LONGEST, type Door, type Dots } from '../../core/afternoons/hidden.ts';
import { at } from '../../core/clock.ts';
import { ARI, evening, KIT, RUTH, type Pilot, type Runner } from '../../core/evening.ts';
import type { Act, Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { minutesOf, numbers, who } from '../tell.ts';
import { noon, note } from './noon.ts';

const BIX = who('bix');
export const HIDDEN = at(1, 40, 21 * 60 + 30);
/** Everything there is on the glass. The names are a sum: one for the three, two for the pier, four for the one on his own. */
interface Glass { late: number; three: 'bus' | 'stuck' | 'gone'; one: number | 'on' | 'corner'; six: number | 'on' | 'stop'; bus: 'open' | 'shut' | 'way' | 'there'; names?: number; left?: number; stuck?: string; coin?: '' | 'kit' | 'jo' }
export const glass = (g: Glass): string => [g.late, g.three, g.one, g.six, g.names ?? 0, g.left ?? 0, g.stuck ?? '', g.bus, g.coin ?? ''].join(',');
const part = (n: number): number | 'on' => n >= 1 ? 'on' : Math.round(n * 100) / 100, stood = (d: Door): Glass => ({ late: d.minute, three: 'bus', one: part(d.one), six: part(d.six), bus: 'open' });
/** And the same thing for somebody who's listening. */
const heard = (d: Door, was: Door | undefined): string => `6:2${d.minute}. ${d.minute ? '' : 'The doors are open. '}${d.one >= 1 ? was && was.one >= 1 ? '' : 'The dot off the road gets on.' : d.one >= .6 ? 'The one on the road’s nearly at the corner.' : 'There’s one coming down the road.'}${d.six >= 1 && was && was.six < 1 ? ' The ones off the boat get on.' : ''}${d.minute === LONGEST ? ' It only goes up to five.' : ''}`.trim();

export const hidden: Script = noon('hidden', function* (s) {
  const w = s.world, n = numbers(w), boat: Pilot = w.story.choices.pilot ?? 'sail', coin: Runner = w.story.choices.runner ?? 'keep', did = w.story.choices.driver ?? 'leave', really = did === 'hold' ? n.busHold : 0, view = doors(boat, coin, n);
  const screen = (g: Glass) => s.thing('dots', 'repair.dots', glass(g)), over = (d: Dots): Glass => ({ late: d.late, three: d.three ? 'gone' : 'stuck', one: d.one ? 'on' : 'corner', six: d.six ? 'on' : 'stop', bus: 'there' });
  /** The doors shut, and off it goes, a square at a time. */
  const goes = (from: Glass, to: Glass) => { const one = from.one === 'on' ? 'on' as const : 'corner' as const, six = from.six === 'on' ? 'on' as const : 'stop' as const; screen({ ...from, bus: 'shut' }).rest(.5); screen({ ...from, one, six, bus: 'way', names: to.names, stuck: to.stuck, coin: to.coin }).rest(.8); return screen(to).rest(1); };
  s.cut('front', RUTH, 'repair.near', { t: HIDDEN, look: 'repair.glass', stance: 'sit', title: 'A Friday in February', sub: 'Half past nine at night', weather: 'haze' });
  s.put(ARI, 'repair.bench', { stance: 'sit', gaze: `p:${RUTH}` }).put(KIT, 'repair.behindAri', { gaze: 'repair.dots', act: 'fold' }).put(BIX, 'repair.bix', { act: 'eat', gaze: `p:${ARI}` }).thing('dots', 'repair.dots', glass(stood(view[0]))).thing('cake', 'repair.warm').thing('lamp1', 'repair.lantern', 'lit').thing('doorPlank', 'repair.plank').thing('doorLever', 'repair.lever').thing('flaps', 'repair.edge', 6);
  s.see('The back of the repair shop. On the screen there’s a river, and a line going across it, and some dots. Next to the keyboard, screwed to a plank, there’s a handle. There’s a cake on top of the monitor, keeping warm.');
  s.say(RUTH, 'That’s off a *bus*.', { to: ARI }).say(ARI, 'You said they were throwing it out.', { to: RUTH }).say(ARI, 'It’s one evening. You’ve got the bus. For as long as you’ve got hold of that, the doors are open.').say(RUTH, 'I’ve had the bus all *day*.').say(ARI, 'This one doesn’t smell.').say(KIT, 'What are the dots?', { to: ARI }).say(ARI, 'People. I haven’t done people yet.');
  s.say(ARI, 'Three of them are on already. They’ve got a train to get. There’s a boat, with some on. And there’s another one, there, coming down the road.', { to: RUTH }).say(RUTH, 'Who’s that one?').say(ARI, 'It’s a dot.');
  let d: Dots = dots(boat, coin, 0, n), was: Dots | null = null, turns = 0, k = 0;
  while (turns < 2) {
    s.me({ look: 'repair.glass' }); const { a, p } = yield* s.ask('hold', [
      { id: 'doors', say: turns ? 'Hold the doors again' : 'Hold the doors', on: 'repair.lever', how: 'hold', play: 'doors', with: { most: LONGEST, glass: view.map(v => glass(stood(v))), said: view.map((v, i) => heard(v, view[i - 1])) }, ...(turns ? {} : { aside: 'There’s one coming down the road.' }) },
      { id: 'go', say: 'Go when it says', on: 'repair.type', how: 'put', ...(turns ? {} : { aside: 'Three dots have a train.' }) },
      ...(turns ? [{ id: 'names', say: '“Who are they?”', on: `p:${ARI}`, how: 'talk' } as Act] : []),
    ], { self: turns ? 'names' : did === 'hold' ? 'doors' : 'go', knew: ['three with a train', 'one on the road'] });
    if (a === 'names') break;
    const held = Math.round(Number((p as { held?: number } | undefined)?.held ?? n.busHold)); k = a === 'go' ? 0 : Math.min(LONGEST, Math.max(0, held || 0)); was = turns ? d : null; d = dots(boat, coin, k, n); turns++;
    if (a === 'go') s.me({ act: 'put', at: 'repair.type' }).hear('latch', undefined, { at: 'repair.type', gain: .3 }); goes(stood(view[k]), over(d));
    if (was && !!was.three === !!d.three) { if (d.three) s.see('Three dots go up the line, and go out. There’s one standing where the bus was.').say(RUTH, 'It’s missed it *again*.', { to: ARI }).say(ARI, 'It’s running as fast as it can.', { to: RUTH }); else s.see('Three dots get off at the end of the line, and stand there.').say(RUTH, 'They’ve missed it *again*.', { to: ARI }).say(ARI, 'They’ll miss it every time. It’s the same train.', { to: RUTH }); }
    else if (d.three) s.see('Three dots go off up the line. At the end of it they go out.').say(ARI, 'Out’s good. Out’s on the train.', { to: RUTH }).say(RUTH, d.six ? 'And that one?' : 'And *those*?').rest(.6).see(d.six ? 'One dot’s come around the corner of the square. It’s stopped where the bus was.' : 'Six dots have come up off the boat, and one from around the corner. They’ve all stopped where the bus was.');
    else s.see(`${d.six && boat === 'wait' ? 'It’s got all the dots off the boat, and the one off the road.' : d.six ? 'It’s got the dot off the road.' : 'It’s got the dot off the road. The ones off the boat are standing where it was.'} It goes up to the end of the line, and three dots get off, and they don’t go out.`).say(RUTH, 'What are they doing?', { to: ARI }).say(ARI, 'Waiting for the next one.').say(RUTH, 'When’s the next one?').rest(.8).say(ARI, 'I didn’t put one in.');
    s.say(KIT, d.late ? `It says you’re ${minutesOf(d.late)} late.` : 'It says you’re on time.', { to: RUTH }); if (turns === 2) s.say(RUTH, 'Who *are* they?', { to: ARI });
  }
  // Whose they are. He's had it ready since October.
  s.say(ARI, 'You can have names. I did them ages ago.', { to: RUTH }).me({ look: 'repair.edge' }).rest(1).see('There are six bits of masking tape stuck along the edge of the desk, with the writing turned under. You’ve had your sleeve on them all night.');
  const then = over(d), stuck = `${then.three}-${then.one}`, HERE = { three: 'repair.atTrain', two: 'repair.onPier', one: d.one ? 'repair.offRoad' : 'repair.atCorner' }; let up = 0, bits = 6;
  const stick = (which: 'three' | 'two' | 'one', names: string[]) => { bits -= names.length; s.thing('flaps', bits ? 'repair.edge' : null, bits); for (const t of names) s.thing('nameTape', 'me', t).hear('page', undefined, { gain: .3 }).rest(names.length > 1 ? .9 : 1.7); up += { three: 1, two: 2, one: 4 }[which]; s.me({ look: 'repair.glass', act: 'put', at: HERE[which] }).thing('nameTape', null); return screen({ ...then, names: up, stuck }).rest(.5); };
  while (up < 4) {
    s.me({ look: 'repair.glass' }); const { a } = yield* s.ask('name', [
      ...(up & 1 ? [] : [{ id: 'three', say: d.three ? 'The three that got the train' : 'The three that didn’t get it', on: HERE.three, how: 'put' } as Act]),
      ...(up & 2 ? [] : [{ id: 'two', say: 'The two on the pier', on: HERE.two, how: 'put' } as Act]),
      { id: 'one', say: d.one ? 'The one you waited for' : 'The one on the corner', on: HERE.one, how: 'put' },
    ], { self: 'one' });
    if (a === 'three') { stick('three', ['TEO', 'IMOGEN', 'CASS']); s.say(RUTH, 'They’re on my bus every *Friday*.', { to: ARI }).say(ARI, 'I know. I looked it up.', { to: RUTH }); }
    else if (a === 'two') { stick('two', ['KIT', 'JO']); s.say(KIT, 'That’s *me*. On the pier. That’s Jo.', { to: ARI }).say(ARI, 'You’d got one token.', { to: KIT }); }
    else {
      stick('one', ['ARI']); s.go(ARI, 'repair.behindRuth', { gait: 'stroll' }).go(ARI, 'repair.other', { gait: 'stroll', text: 'He’s come around to look at it.' }).feels(ARI, 0, -35).say(ARI, 'That’s me.', { to: RUTH }).rest(1.6);
      if (up < 7) { s.me({ look: 'repair.glass' }).see(up === 4 ? 'He leans over and does the rest of them himself. TEO, IMOGEN, CASS. KIT, JO.' : up === 5 ? 'He leans over and does the other two himself. KIT, JO.' : 'He leans over and does the other three himself. TEO, IMOGEN, CASS.').does(ARI, 'put', { at: 'repair.glass' }).thing('flaps', null); screen({ ...then, names: 7, stuck }).rest(.8); if (up !== 6) s.say(KIT, 'That’s *me*. On the pier.', { to: ARI }); up = 7; }
    }
  }
  s.thing('flaps', null).say(RUTH, 'This is October.', { to: ARI }).say(ARI, 'I put in what I could find out.', { to: RUTH }).rest(.8);
  s.think('I’ve done that evening every night since. I do it in the bath. I’ve never once got it to come out with nobody standing there.');
  note(s, 'hidden.first', d.one ? 'him' : 'them'); const same = k === really;
  s.say(RUTH, same ? 'That’s what I did. I just did it again.' : 'That isn’t what I did.', { to: ARI }).say(ARI, same ? 'I know. I was there.' : 'No. I know. I was there.', { to: RUTH }).rest(1.2);
  // The seats exchanged. He gets the bus, and does the other thing.
  s.say(KIT, 'Shove over. I’ll do the bus.', { to: RUTH }).me({ look: `p:${KIT}` }).go(KIT, 'repair.byRuth', { gait: 'stroll' }).say(RUTH, 'Then I’m you.', { to: KIT }); screen({ ...stood(view[0]), names: 7, stuck });
  s.me({ look: 'repair.glass' }); const { a: tok } = yield* s.ask('coin', [
    { id: 'keep', say: 'Put him on the boat', on: HERE.two, how: 'put', aside: 'There’s one token, and two dots, and one of them’s him.' },
    { id: 'give', say: 'Put Jo on it', on: 'repair.type', how: 'put', aside: 'He’s watching me do it.' },
  ], { self: coin === 'give' ? 'keep' : 'give', knew: ['one token'] });
  const his = did === 'hold' ? 'leave' : 'hold', e = evening({ pilot: boat, runner: tok as Runner, driver: his }, n), wait = his === 'hold' ? n.busHold : 0, mine = doors(boat, tok as Runner, n), went = tok === 'keep' ? 'kit' as const : 'jo' as const, on = { names: 7, stuck, coin: went };
  const out: Glass = { late: wait, three: e.three === 3 ? 'gone' : 'stuck', one: e.ari ? 'on' : 'corner', six: e.six ? 'on' : 'stop', bus: 'there', ...on }; s.me({ act: 'put', at: HERE.two }).hear('latch', undefined, { at: 'repair.type', gain: .3 }); screen({ ...stood(mine[0]), ...on }).rest(.8);
  s.see(tok === 'keep' ? 'KIT goes over the river and up a flight of stairs. JO goes back along the pier.' : 'JO goes over the river. KIT goes back along the pier, and into the office, and stays there.');
  if (w.story.choices.seat === 'give') {
    // The six dots are sewn into Ari's game. Kit was on the boat.
    s.feels(KIT, -20, -40).say(KIT, 'Wait. Where’s Dell?', { to: ARI }).say(ARI, 'On the boat. One of the six.', { to: KIT })
      .say(KIT, 'He got *off*. That’s how Jo and I both got on.').rest(.8).say(ARI, 'I haven’t got a way to get one off.');
  } else if (tok === 'keep') {
    s.feels(KIT, -20, -40).say(KIT, 'She’s gone back to the office.', { to: RUTH }).say(RUTH, 'That’s what you *did*?').rest(.8).say(KIT, coin === 'keep' ? 'That’s what I did.' : 'No. I gave it to her. I’ve wondered, though.');
  } else {
    s.say(RUTH, 'What do you do in there all night?', { to: KIT }).rest(.8).feels(KIT, coin === 'give' ? 30 : -20, coin === 'give' ? 40 : -40).say(KIT, coin === 'give' ? 'I’m not telling you.' : 'I don’t know. I got on.');
  }
  s.me({ look: 'repair.glass' }).does(KIT, 'pull', { at: 'repair.lever', loop: true });
  if (his === 'hold') {
    s.thing('doorLever', 'repair.lever', 'open').hear('airbrake', undefined, { at: 'repair.lever', gain: .3 }).say(KIT, 'Well, there’s a boy *running*. You’d wait. Anybody’d wait.', { to: RUTH }).me({ look: 'repair.glass' }).rest(.5); for (let m = 1; m <= wait; m++) { screen({ ...stood(mine[m]), ...on }).hear('tick', undefined, { at: 'repair.dots', gain: .4 }).rest(1.1); }
    s.thing('doorLever', 'repair.lever').hear('doorBus', undefined, { at: 'repair.lever', gain: .7 }); goes({ ...stood(mine[wait]), ...on }, out);
    s.see('ARI gets on. The bus goes up to the end of the line. TEO and IMOGEN and CASS get off, and stand there. The tape’s still where you stuck it. The dots aren’t.').rest(1).feels(KIT, -30, -50).say(KIT, 'How long do they stand there?', { to: ARI }).say(ARI, 'I didn’t put an end in, either.').rest(1.4).say(KIT, 'You do this every *night*.', { to: RUTH });
  } else {
    s.say(KIT, 'It’s twenty past. It *says* twenty past.', { to: RUTH }).say(RUTH, 'It does.').me({ look: 'repair.glass' }).rest(.8).hear('doorBus', undefined, { at: 'repair.lever', gain: .7 }); goes({ ...stood(mine[0]), ...on }, out);
    s.see('ARI comes around the corner of the square, and stops, and turns around once. The tape’s still where you stuck it. The dots aren’t.').rest(1).feels(KIT, -30, -50).say(KIT, 'Sorry.', { to: ARI }).say(ARI, 'It’s all right. I get a lift from my mother.').rest(1).say(KIT, 'You do this every *night*.', { to: RUTH });
  }
  const alone = (out.three === 'stuck' ? 3 : 0) + (out.six === 'on' ? 0 : 6) + (out.one === 'on' ? 0 : 1);
  s.go(KIT, 'repair.behindAri', { gait: 'stroll' }).does(KIT, 'fold').me({ look: 'repair.glass' }); const { a: last } = yield* s.ask('number', [
    { id: 'left', say: `“It says ${out.late ? minutesOf(out.late) : 'nobody’s late'}.”`, on: 'repair.late', how: 'count', weigh: true, aside: alone === 1 ? 'There’s one dot still standing there.' : `There are ${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][alone]} dots still standing there.` },
    { id: 'cake', say: 'Cut the cake', on: 'repair.warm', how: 'take', weigh: true, aside: 'He’s gone quiet. I’d let him.' },
  ], { self: 'cake', knew: ['the number'], touches: ['ari'] });
  if (last === 'left') {
    note(s, 'hidden.left'); s.feels(ARI, -30, -45); const them = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][alone];
    if (out.late) s.say(RUTH, `It says ${minutesOf(out.late)}.`, { to: ARI }).say(ARI, `It *was* ${minutesOf(out.late)}.`, { to: RUTH }).say(RUTH, `That’s ${them} people, Ari. Where does it say that?`);
    else if (alone > 1) s.say(RUTH, 'It says nobody’s late.', { to: ARI }).say(ARI, 'Nobody is.', { to: RUTH }).say(RUTH, `There are ${them} of them standing *there*.`).say(ARI, 'They’re not late. They’re—');
    else s.say(RUTH, 'It says nobody’s late.', { to: ARI }).say(ARI, 'Nobody is.', { to: RUTH }).say(RUTH, 'There’s one standing *there*.').say(ARI, 'He’s not late. He’s—');
    s.rest(1.6).me({ look: 'repair.glass' }).see('He pulls the keyboard over. He types for a bit.').does(ARI, 'type', { at: 'repair.type' }).hear('typing', undefined, { at: 'repair.dots', gain: .6 }).rest(1.2); screen({ ...out, left: alone }).see(`Next to LATE there’s another word now. It says LEFT ${alone}.`).say(BIX, 'Is that a bug?', { to: ARI, via: 'far' }).feels(ARI, 20, 10).say(ARI, 'No.', { to: BIX });
  }
  s.feels(ARI, 30, 30).thing('cake', 'me', 'cut').see('You cut it into four. Nobody says anything until it’s gone.').music('home', 2).rest(3.4);
});
