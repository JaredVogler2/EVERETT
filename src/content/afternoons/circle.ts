// Wren has typed in every sheet on the rack. Move one job now, and everything
// after it moves. It says the whole day fits, and nobody can remember a day
// that did. There's one line in it that takes no time at all.
import { ALONE, AROUND, late, lay, moved, RINGED, SHEETS, without, type Placed, type Plan } from '../../core/afternoons/week.ts';
import { at, clockText } from '../../core/clock.ts';
import { HOLLIS, JO, WREN } from '../../core/evening.ts';
import type { Row, Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { chalked, minutesOf, say, who } from '../tell.ts';
import { noon, note, noted } from './noon.ts';

const ETTA = who('etta'), CASS = who('cass'), TAM = who('tam');
export const CIRCLE = at(18, 292), /** The first Monday he's ever missed. */ MISSED = at(19, 67);
const EIGHT = CIRCLE + 8 * 60, WHAT: Record<string, string> = { hinges: 'Hinges. Jo.', pins: 'Pins. Hollis, Etta.', tail: 'Tail. Jo.', cables: 'Cables. Etta.', wing: 'Wing. Cass.', lookTail: 'Hollis looks at the tail.', mail: 'The mail goes.', lookWing: 'Hollis looks at the wing.', yellow: 'The yellow one goes.' };
const when = (m: number): number => EIGHT + m;
/** In the order it happens. What starts together goes on one line, except the pins, which are what's wrong with it. */
const rows = (p: readonly Placed[], was?: readonly Placed[]): Row[] => {
  const out: Row[] = [], all = p.map((t, i): Row => ({ k: was && was[i].start !== t.start ? 'changed' : 'ask', t: when(t.due ? t.end : t.start), text: t.id === RINGED && !t.also ? 'Pins. Hollis.' : WHAT[t.id] })).sort((a, b) => a.t! - b.t!);
  for (const r of all) { const l = out.at(-1); if (l && l.t === r.t && l.k === r.k && !(l.text + r.text).includes('Pins')) l.text += ' ' + r.text; else out.push(r); }
  return out;
};

export const circle: Script = noon('circle', function* (s) {
  const w = s.world, typed = lay('typed'), slow = noted(w, 'overnight.slow') === true, asks = noted(w, 'exclusive.rule') === 'wait' && noted(w, 'exclusive.signed') === false, rope = noted(w, 'mudflat.rope');
  s.set('hangarInside', { year: 18, bays: 2, four: 'shut', ...chalked(s.world, 18) }).set('floor.clock', { fast: 4 }).cut('works', WREN, 'floor.orders', { t: EIGHT - 10, look: 'floor.sheets', title: 'A Monday in October', sub: 'Eighteen years on. Ten to eight.', weather: 'haze' }).put(HOLLIS, 'floor.timeside', { gaze: 'floor.sheets', act: 'read' }).thing('dots', 'floor.sheets', 'week,box');
  s.see('You’ve been here since Saturday, typing in every sheet on the rack. Now if you move one job, everything that comes after it moves as well.').note(rows(typed)).say(HOLLIS, 'It fits.', { to: WREN }).say(WREN, 'It *all* fits.', { to: HOLLIS }).say(HOLLIS, 'It’s never all fit. What did you leave out?').say(WREN, 'Nothing. It’s every sheet there is.');
  if (slow) s.say(HOLLIS, 'It says it’s twenty past four in the morning.', { to: WREN }).say(WREN, 'It’s Ari’s old one. It’s always been three and a half hours slow.');
  s.think('I used to watch Ari’s dots go around when I was seven, and think, what if you could just pick one up.');
  const { a } = yield* s.ask('pin', [
    { id: 'pin', say: 'Pin it up, and let them start', on: 'floor.board', how: 'put', aside: 'It’s ten to eight. They’re putting their coats on.' },
    { id: 'read', say: 'Read it through once more', on: 'floor.sheets', how: 'read', aside: 'There’s something funny about noon.' },
  ], { self: 'pin' });
  const zero = typed.find(t => t.id === RINGED)!, noonish = when(zero.start), stood = a === 'pin';
  if (stood) {
    s.note([]).hear('whistle', undefined, { at: 'floor.clock', gain: .5 }).fade('black', 1).cut('works', WREN, 'circle.me', { t: noonish, look: 'circle.jig', weather: 'fair' }).put(HOLLIS, 'circle.hollis', { act: 'fold', gaze: `p:${WREN}` }).put(ETTA, 'circle.etta', { act: 'hold', gaze: `p:${WREN}` }).put(JO, 'circle.jo', { act: 'hips', gaze: `p:${WREN}` }).put(CASS, 'circle.cass', { gaze: 'circle.jig' }).thing('sheet', `p:${HOLLIS}`).thing('notebook', `p:${ETTA}`);
    s.see('Noon. There are four people standing around one jig, and nobody’s doing anything.').say(JO, 'It says I’m on.', { to: WREN }).say(HOLLIS, 'It says I’ve *finished*.', { to: WREN }).say(CASS, 'It says I’m on the wing. There isn’t a wing. It hasn’t got its pins in.', { to: WREN }).say(ETTA, 'It’s got me helping. It’s got me helping for *zero minutes*.', { to: WREN });
  } else s.see(`Pins. Hollis, Etta. Noon till noon.`).say(WREN, 'What takes no time at all?', { to: HOLLIS }).put(ETTA, 'floor.timer', { gaze: `p:${WREN}`, act: 'hold' }).say(ETTA, 'Lunch.', { to: WREN }).note([]).fade('black', 1).cut('works', WREN, 'circle.me', { t: EIGHT + 5, look: 'circle.jig', weather: 'haze' }).put(HOLLIS, 'circle.hollis', { gaze: 'circle.jig' }).put(ETTA, 'circle.etta', { act: 'hold', gaze: `p:${WREN}` }).put(JO, 'circle.jo', { act: 'hips', gaze: `p:${WREN}` }).put(CASS, 'circle.cass', { gaze: `p:${WREN}` }).thing('sheet', `p:${HOLLIS}`).thing('notebook', `p:${ETTA}`);
  s.see('Hollis holds up the paper one. There’s a pencil ring next to the pins, all by itself.').say(WREN, 'It’s a zero.', { to: HOLLIS }).say(HOLLIS, 'It’s a *ring*.', { to: WREN }).rest(.8).say(HOLLIS, 'That’s me.').rest(1).say(WREN, 'There wasn’t a key for it.');
  s.say(WREN, 'How long do they take?', { to: HOLLIS }).say(HOLLIS, ALONE === 30 ? 'Half an hour. By myself.' : `${cap(minutesOf(ALONE))}. By myself.`, { to: WREN }).say(WREN, 'And with Etta?').say(HOLLIS, 'An hour and a half. She asks things.').say(ETTA, 'I’ve got a list.', { to: WREN });
  // Three ways to put it right. Every one of them is on somebody.
  const { a: p } = yield* s.ask('plan', [
    { id: 'alone', say: 'Give Hollis his half hour', on: `p:${HOLLIS}`, how: 'signal', weigh: true, aside: 'It all still fits.' },
    { id: 'teach', say: 'Give Etta the hour and a half', on: `p:${ETTA}`, how: 'give', weigh: true, aside: `The mail’s for five. It’d go at ${clockText(when(lay('teach').find(t => t.id === 'mail')!.end))}.` },
    { id: 'both', say: 'Put Etta on it, with Cass on the tail', on: `p:${CASS}`, how: 'signal', weigh: true, aside: 'Then the mail’s all right. The yellow one isn’t.' },
  ], { self: 'teach', knew: ['the ring', 'the mail’s for five'], touches: ['etta', 'hollis', 'mail', 'yellow'] });
  const plan = p as Plan, now = lay(plan), miss = late(now), gone = moved(typed, now); note(s, 'circle.plan', plan); note(s, 'circle.stood', stood); note(s, 'circle.late', miss.join(' ') || 'nobody');
  s.me({ act: 'write', at: 'me' }).hear('typing', undefined, { gain: .5 }).note(rows(now, typed)).see(`You move one line. ${cap(say(gone.length))} others go with it, down the page, one after another, like people making room on a bench.`).rest(1.4).note([]);
  if (plan === 'alone') {
    s.put(HOLLIS, 'circle.at', { act: 'wrench', at: 'circle.jig', gaze: 'circle.jig' }).say(ETTA, 'Can I see?', { to: HOLLIS }).say(HOLLIS, 'Not today. It’s only half an hour.', { to: ETTA }).until(Math.max(s.t, when(now.find(t => t.id === RINGED)!.end))).rest(1).see('He does it with his back to everybody. It’s beautiful, what you can see of it.');
    s.put(HOLLIS, 'circle.hollis', { act: 'write', gaze: `p:${WREN}` }).hear('pencil', undefined, { at: `p:${HOLLIS}` }).say(WREN, 'What’s that?', { to: HOLLIS }).say(HOLLIS, 'That’s Thursday’s.', { to: WREN }).see('He’s drawing another ring.');
  } else {
    s.thing('notebook', null).put(ETTA, 'circle.at', { act: 'wrench', at: 'circle.jig', gaze: 'circle.jig' }).say(ETTA, 'Why does it go in from this side?', { to: HOLLIS }).say(HOLLIS, 'It always has.', { to: ETTA }).rest(.6).say(HOLLIS, 'I don’t know.').say(ETTA, 'I’ll put that on the list.');
    if (plan === 'teach') { s.thing('pocketPhone', 'me').say(WREN, 'It’ll be half past, tonight. For the mail.', { to: TAM }).say(TAM, 'It’s the gas bill, Wren. They’ll live.', { via: 'phone', to: WREN }).rest(.8).say(TAM, 'There’s one with a cake in it. I’ll call that one.', { via: 'phone', to: WREN }).thing('pocketPhone', null); }
    else if (asks) s.see('It does one more thing, which nobody typed today. It goes down the list, and asks who can wait.').say(CASS, 'He says he can. He says can he wait *in* it.', { to: WREN });
    else s.say(WREN, 'Somebody’s got to tell the man with the yellow one.', { to: CASS }).say(CASS, 'I told him. He’s gone to get a chair.', { to: WREN });
    s.until(Math.max(s.t, when(now.find(t => t.id === RINGED)!.end))).hear('hammer', 'Tap. Tap. And then it’s in.', { at: 'circle.jig', gain: .5 });
    if (rope === 'post') s.say(ETTA, 'It isn’t me that’s holding it.', { to: HOLLIS }).say(HOLLIS, 'What is it?', { to: ETTA }).say(ETTA, 'It’s the pin.').looks(ETTA, `p:${WREN}`).rest(1.4);
    else if (rope === 'let') s.say(ETTA, 'You asked, this time.', { to: WREN }).rest(1.4);
    else s.say(ETTA, 'Is that it?', { to: HOLLIS }).say(HOLLIS, 'That’s it. That’s thirty years.', { to: ETTA }).rest(1);
    s.see('Hollis finds the ring he drew, and rubs it out, and there’s a hole in the paper where he’s pressed so hard.');
  }
  const { a: k } = yield* s.ask('key', [
    { id: 'key', say: 'Give the ring a key', on: 'me', how: 'write', aside: 'So it knows. And then it’d have to do something about it.' },
    { id: 'rack', say: 'Count how many more there are', on: 'floor.rack', how: 'count', aside: 'It’s a big rack.' },
  ], { self: 'rack' });
  if (k === 'key') s.me({ act: 'write', at: 'me' }).hear('typing', undefined, { gain: .4 }).say(HOLLIS, 'What does it do when it gets to one?', { to: WREN }).rest(.8).say(WREN, 'It stops.', { to: HOLLIS }).say(HOLLIS, 'Then what?').say(WREN, 'Then somebody has to go and stand next to you.');
  else s.see(`There are ${say(plan === 'alone' ? 11 : 10)}. One of them’s Jo’s.`).say(WREN, 'What’s yours for?', { to: JO }).say(JO, 'The piano.', { to: WREN }).rest(1.4);
  note(s, 'circle.key', k === 'key');

  // A Monday that isn't on anybody's sheet. What it costs depends on who else can do the pins, and on what the thing on the bench does when it gets to a ring.
  const out = without(plan), stop = SHEETS.findIndex(t => out.waits.includes(t.id)), line = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][stop], early = k === 'key';
  s.rest(1.2).fade('black', 1.6).cut('works', WREN, early ? 'floor.orders' : 'circle.me', { t: MISSED + (early ? 8 * 60 - 10 : zero.start + 8 * 60), look: early ? 'floor.sheets' : 'circle.jig', title: 'A Monday in March', sub: early ? 'Ten to eight.' : 'Noon.', weather: 'rain' }).thing('sheet', null).thing('dots', 'floor.sheets', 'week,box');
  s.put(JO, early ? 'floor.timeside' : 'circle.jo', { act: early ? 'drink' : 'hips', gaze: `p:${WREN}` }).put(CASS, 'circle.cass', { act: 'fold', gaze: early ? `p:${WREN}` : 'circle.jig' }).put(ETTA, early ? 'floor.timer' : 'circle.at', { ...(early ? { act: 'fold' } : {}), gaze: early ? `p:${WREN}` : 'circle.jig' }).thing('notebook', early ? `p:${ETTA}` : null);
  if (early) {
    s.say(JO, 'Hollis has the flu. He called up to tell me he doesn’t.', { to: WREN }).see(`It’s stopped. It’s stopped on the ${line} line, with ${say(out.waits.length - 1)} behind it.`);
    if (plan === 'alone') s.say(WREN, 'Who’s ever watched him do the pins?', { to: ETTA }).say(ETTA, 'I’ve watched his back.', { to: WREN }).thing('pocketPhone', 'me').rest(.8).say(HOLLIS, 'It goes in from the side I always put it in from.', { via: 'phone', to: WREN }).say(ETTA, 'Which side’s *that*?', { to: WREN }).rest(1).say(HOLLIS, 'Put her on.', { via: 'phone', to: WREN }).thing('pocketPhone', `p:${ETTA}`).see('Etta takes the phone, and gets out her list. He’s in bed. He isn’t going anywhere.');
    else s.say(WREN, 'It’s gone straight past the pins.', { to: ETTA }).say(ETTA, 'I’ve got the pins.', { to: WREN }).say(WREN, `${WHAT[SHEETS[stop].id]}`, { to: JO }).say(JO, 'Nobody else has ever looked at a tail.', { to: WREN }).rest(1).say(ETTA, 'I’ll put that on the list.', { to: JO });
  } else if (plan === 'alone') s.see('Three people are standing around one jig, and nobody’s doing anything.').say(JO, 'It says he’s doing it.', { to: WREN }).say(WREN, 'He’s in *bed*. He’s got the flu.', { to: JO }).say(JO, `It says he’ll be done in ${ALONE === 30 ? 'half an hour' : minutesOf(ALONE)}.`, { to: WREN }).rest(1).say(CASS, 'Has anybody ever watched him?', { to: ETTA }).say(ETTA, 'I’ve watched his back.', { to: CASS }).rest(1).does(ETTA, 'take', { at: 'circle.jig' }).see('Etta picks up a pin, and looks at one end of it, and then the other.');
  else s.see('The pins are in. The sheet says Hollis did them.').say(WREN, 'He’s in bed. He’s got the flu.', { to: JO }).say(JO, 'He’s quicker with the flu.', { to: WREN }).say(ETTA, `${cap(minutesOf(AROUND))}. It goes in from the *other* side.`, { to: WREN }).rest(.8).say(WREN, 'Why did he always do it from this one?', { to: ETTA }).say(ETTA, 'There used to be a lathe.', { to: WREN });
  s.thing('pocketPhone', null).rest(1.6);
});
