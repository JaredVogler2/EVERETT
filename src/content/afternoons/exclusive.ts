// The works wants to buy Ari's program, all of it, for ever. It has had a copy
// on trial since January, and nobody has been late. There haven't been any
// dinners either, and somebody ought to be able to work out why.
import { DINNERS, season, WEEKS, type Bargain, type Season } from '../../core/afternoons/season.ts';
import { at } from '../../core/clock.ts';
import { ARI, LINUS, PIM } from '../../core/evening.ts';
import type { Act, Scene, Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { many, say, who } from '../tell.ts';
import { noon, note, noted } from './noon.ts';

const EMMETT = who('emmett'), BIX = who('bix'), ODIE = who('odie'), WREN = who('wren');
export const EXCLUSIVE = at(2, 71, 16 * 60 + 20);
/** The screen: three districts, and how many weeks each went without. */
export const board = (r: Season, left: boolean): string => ['season', r.missed.landing, r.missed.rise, r.missed.marsh, left ? 1 : 0].join(',');
const weeks = (n: number) => n === 1 ? 'one week' : `${say(n)} weeks`;
const RULE: Record<Bargain, string> = { favors: 'You help whoever’s helped you', longest: 'Whoever’s waited longest gets it', hat: 'Put them in a hat', wait: 'Ask who can wait' };

export const exclusive: Script = noon('exclusive', function* (s) {
  const w = s.world, knows = noted(w, 'hidden.left') === true, run = (b: Bargain) => season(b, w.seed), was = run('favors'); let signed = false, saw = false;
  s.cut('front', ARI, 'repair.behind', { t: EXCLUSIVE, look: `p:${LINUS}`, title: 'A Tuesday in March', sub: 'Twenty past four', weather: 'rain' }).put(LINUS, 'repair.counter', { gaze: `p:${ARI}`, act: 'read' }).put(BIX, 'repair.stool', { stance: 'sit', act: 'wrench', gaze: 'repair.iron' }).thing('offer', `p:${LINUS}`).thing('dots', 'repair.dots', board(was, knows));
  s.say(LINUS, 'We’ve had it on trial since January. It’s been marvelous. Not one bus late, on our side or in town.', { to: ARI }).say(ARI, 'What happens when one breaks down?', { to: LINUS }).does(LINUS, 'idle').say(LINUS, 'It asks around. And somebody always lends us one, because we lent them ours.').say(ARI, 'That’s how I made it. You help whoever’s helped you.').say(LINUS, 'It’s like having neighbors.');
  s.does(LINUS, 'read').say(LINUS, 'That’s a year’s rent. For all of it. It says *exclusive*, there.').say(ARI, 'What does it mean?').does(LINUS, 'idle').say(LINUS, 'It means it comes out of the hall. The children would have to have something else.').rest(1).say(LINUS, 'We haven’t had any dinners, though. I don’t suppose it does dinners.');
  s.think('A year. I could stop doing nights. I could live somewhere with a window.');
  const { a: first } = yield* s.ask('offer', [
    { id: 'sign', say: 'Sign it', on: `p:${LINUS}`, how: 'write', weigh: true, aside: 'Before he reads it again.' },
    { id: 'dinners', say: '“What’s happened to the dinners?”', on: `p:${LINUS}`, how: 'talk', aside: 'It doesn’t do dinners.' },
    { id: 'look', say: 'Go and look at the screen', on: 'repair.dots', how: 'walk', walk: true, aside: knows ? 'It says LATE. It says something else as well, now.' : 'LATE 0. It’s been LATE 0 for ten weeks.' },
  ], { self: 'dinners', knew: ['a year’s rent', 'the children have a copy'], touches: ['ari', 'club', 'marsh'] });
  if (first === 'sign') { signed = true; s.thing('offer', 'me').me({ act: 'write', at: 'me' }).hear('pencil').thing('offer', 'me', 'signed').rest(.5).thing('offer', `p:${LINUS}`, 'signed').say(LINUS, 'That’s that, then.', { to: ARI }).say(ARI, 'Is that all it is?').say(LINUS, 'I always think there should be a noise.'); }
  else if (first === 'dinners') { saw = true; s.say(ARI, 'What’s happened to the dinners?', { to: LINUS }).say(LINUS, 'There aren’t any. Mags can’t seem to get in.', { to: ARI }).rest(.8).say(ARI, 'Where does Mags live?').say(LINUS, 'Marsh Row.').rest(1.2).see(`On the screen there are three lots of dots. Two of them are going around. The one in the bottom corner says MARSH ROW, 11, and it isn’t doing anything.`); }
  else { saw = true; s.me({ mark: 'repair.look', look: 'repair.dots' }).see(knows ? `It says LATE 0. Under that, where Ruth made you put it, it says LEFT 11. That’s been there ${weeks(was.missed.marsh)} out of ${say(WEEKS)}.` : `It says LATE 0. There are three lots of dots. Two of them are going around. The one in the bottom corner says MARSH ROW, 11, and it isn’t doing anything.`).rest(1).say(ARI, 'They’re not late. There just isn’t one.', { to: BIX }).say(BIX, 'Who’d lend them one? They’ve only got the one bus. They’ve never been able to lend *anybody* anything.', { to: ARI }); }
  if (saw) s.say(LINUS, 'I’ll leave you the pen.', { to: ARI, ...(first === 'look' ? { via: 'far' as const } : {}) });

  // Out in the rain, where the program stops being a program.
  s.fade('black', 1.4).cut('shelter', ARI, 'shelter.stand', { t: EXCLUSIVE + 50, look: `p:${EMMETT}`, weather: 'rain' }).put(EMMETT, 'shelter.sit0', { stance: 'sit', act: 'read', gaze: `p:${ARI}` }).thing('timetable', `p:${EMMETT}`).thing('offer', null);
  s.say(ARI, 'What are you reading?', { to: EMMETT }).say(EMMETT, 'The timetable.', { to: ARI }).say(ARI, 'Any good?').does(EMMETT, 'idle').say(EMMETT, 'It’s a bit far-fetched.').rest(1).say(ARI, 'Which one are you waiting for?').say(EMMETT, 'Marsh Row. I came in for a haircut.').say(ARI, 'When?').rest(.8).say(EMMETT, 'It *was* a very good haircut.');
  s.rest(1).say(EMMETT, 'I’ve been staying with the barber. There’s eleven of us out there, and Mags walks it. It’s four miles. She’s fifty-seven.', { to: ARI });
  yield* s.ask('sit', [{ id: 'tell', say: '“I think that’s me.”', on: `p:${EMMETT}`, how: 'talk' }, { id: 'wait', say: 'Wait with him for a bit', on: 'shelter.sit1', how: 'sit' }], { self: 'wait' });
  s.say(EMMETT, 'You’re a nice boy. Is it a good job, the one with the computers?', { to: ARI }).rest(1.6);

  // Back in the hall, with the only people who have ever changed it.
  s.fade('black', 1.4).set('hall', { use: 'club' }).cut('hall', ARI, 'hall.screen', { t: EXCLUSIVE + 95, look: 'hall.tabletop', stance: 'kneel', weather: 'rain' }).put(PIM, 'hall.pimEnd', { stance: 'sit', gaze: `p:${ARI}` }).put(ODIE, 'hall.odieEnd', { stance: 'sit', act: 'watch', gaze: 'hall.tabletop' }).put(WREN, 'hall.wrenEdge', { stance: 'sit', gaze: `p:${ARI}` }).thing('cardTable', 'hall.tablefoot').thing('dots', 'hall.tabletop', board(was, true) + ',box').thing('offer', null);
  s.say(ARI, signed ? 'It’s not ours any more. I’ve sold it.' : 'It’s stuck. Two of them keep helping each other.', { to: ODIE });
  if (signed) s.say(ODIE, 'All of it?', { to: ARI }).say(ARI, 'All of it. You’ve got to stop.').rest(1).say(WREN, 'Did it want to go?', { to: ARI }).rest(1.4);
  s.say(PIM, 'It’s only got one rule. You could give it a different one.', { to: ARI });
  let rule: Bargain = 'favors', r = was; const tried = new Set<Bargain>(['favors']);
  while (tried.size < 5) {
    const acts: Act[] = (['longest', 'hat', 'wait'] as const).filter(b => !tried.has(b)).map(b => ({ id: b, say: b === 'wait' ? 'Let Pim try hers' : RULE[b], on: b === 'wait' ? `p:${PIM}` : 'hall.type', how: b === 'wait' ? 'listen' as const : 'write' as const, aside: { longest: 'It’s fair. Everybody’ll hate it.', hat: 'It’s how we do the raffle.', wait: 'She’s had her hand up for some time.' }[b] }));
    s.me({ look: 'hall.tabletop' }); const { a } = yield* s.ask('rule', [...acts, { id: 'keep', say: rule === 'favors' ? 'Leave it how it was' : 'Keep that one', on: 'hall.type', how: 'leave', weigh: true, aside: rule === 'favors' ? 'It’s what they’re paying for.' : `“${RULE[rule]}.”` }], { self: tried.size > 1 ? 'keep' : 'wait', knew: ['Marsh Row'], touches: ['marsh', 'works', 'club'] });
    if (a === 'keep') break;
    rule = a as Bargain; tried.add(rule); r = run(rule); s.thing('dots', 'hall.tabletop', board(r, true) + ',box').hear('typing', undefined, { at: 'hall.tabletop', gain: .5 });
    if (rule === 'wait') s.say(PIM, 'When one breaks down, you go around and ask who can wait. Some of them can. They just never *say*.', { to: ARI }).say(ODIE, 'How would it know?', { to: PIM }).say(PIM, 'You’d *ask*.', { to: ODIE }).rest(1);
    tally(s, r);
    if (tried.size === 4) break;
  }
  note(s, 'exclusive.rule', rule); note(s, 'exclusive.missed', r.missed.marsh); const better = rule !== 'favors';
  if (!signed) {
    s.thing('offer', 'me'); const { a } = yield* s.ask('pen', [
      { id: 'sign', say: 'Sign it anyway', on: 'me', how: 'write', weigh: true, aside: 'A year. With a window.' },
      { id: 'give', say: better ? 'Give them the new one, for nothing' : 'Send it back', on: 'me', how: 'write', weigh: true, aside: better ? 'It only wants one more word on it.' : 'Then I’ve still got nights.' },
    ], { self: 'give', knew: ['Marsh Row', ...(better ? ['another rule'] : [])], touches: ['ari', 'works', 'club', 'marsh'] });
    signed = a === 'sign'; s.me({ act: 'write', at: 'me' }).thing('offer', 'me', signed ? 'signed' : better ? 'not' : undefined).hear('pencil');
    if (signed) s.rest(1).say(ODIE, 'What does it say?', { to: ARI }).say(ARI, 'It says you’ve got to give it back.').rest(1.2).say(WREN, 'Did it want to go?', { to: ARI }).rest(1.4);
    else if (better) s.see('You write NOT in front of EXCLUSIVE, and you underline it.').say(ODIE, 'What did we win?', { to: ARI }).say(ARI, 'Nothing.').say(ODIE, 'Oh, *good*.');
  }
  note(s, 'exclusive.signed', signed);

  // September. Linus comes back with what it did.
  const now = signed ? was : r, hungry = now.hungry;
  s.fade('black', 2).cut('front', ARI, 'repair.behind', { t: at(2, 253, 16 * 60 + 5), look: `p:${LINUS}`, title: 'A Tuesday in September', sub: `${cap(say(WEEKS))} weeks of it`, weather: 'fair' }).put(LINUS, 'repair.counter', { gaze: `p:${ARI}` }).thing('dots', 'repair.dots', board(now, !signed || knows)).thing('offer', null).put(BIX, 'repair.stool', { stance: 'sit', act: 'wrench' });
  if (signed) {
    s.say(LINUS, 'Never late. Not once. They’re giving it a plaque.', { to: ARI }).say(ARI, 'And the dinners?', { to: LINUS }).say(LINUS, `${cap(many(hungry))} we didn’t have. It’s the oddest thing. Everybody gets there on time, and there’s nothing to eat.`).rest(1).put(PIM, 'repair.door', { gaze: `p:${ARI}` }).put(ODIE, 'repair.odie', { gaze: `p:${ARI}` });
    s.say(ODIE, 'We made it again. From the beginning.', { to: ARI }).say(ARI, 'You can’t. It’s exclusive.', { to: ODIE }).say(PIM, 'It isn’t the same one. It’s much worse. It’s got a horse in it.', { to: ARI }).rest(1).say(PIM, 'And it asks who can wait.');
  } else if (better) {
    if (rule === 'wait') s.say(LINUS, 'It calls us up. It called on Tuesday, and asked if we could wait.', { to: ARI }).say(ARI, 'Could you?', { to: LINUS }).say(LINUS, 'Well, yes. Nobody had ever asked.');
    else s.say(LINUS, `Well, we were late. ${cap(weeks(Math.max(now.missed.landing, now.missed.rise, 1)))}, we didn’t have a bus at all.`, { to: ARI }).say(ARI, 'Sorry.', { to: LINUS });
    s.say(LINUS, now.hungry ? `And we only went without dinner for ${weeks(now.hungry / DINNERS)}. It’s very hard to know who to complain to.` : 'And there’s been dinner every day. I’ve put on nine pounds. It’s very hard to know who to complain to.', { to: ARI }).rest(1).say(LINUS, 'Emmett Sayle’s got home. He says you should have this.').thing('timetable', `p:${LINUS}`).see('It’s the timetable. He’s written in it, all the way through, in pencil, like a book he was enjoying.');
  } else s.say(LINUS, 'They’ve bought another one. From a man in the city. It’s in color.', { to: ARI }).say(ARI, 'Does it do the same thing?', { to: LINUS }).say(LINUS, 'Exactly the same thing. We’re never late.').rest(1).say(LINUS, 'I bring a sandwich.');
  s.rest(2);
});
/** What a season of it did, read out by whoever is nearest the screen. */
function tally(s: Scene, r: Season) {
  const n = (k: number) => k ? say(k) : 'none', { landing, rise, marsh } = r.missed;
  s.see(`${cap(say(WEEKS))} weeks go by in about ten seconds.`).does(ODIE, 'point', { at: 'hall.tabletop' }).say(ODIE, `Weeks without a bus. The Landing, ${n(landing)}. The Rise, ${n(rise)}. Marsh Row, ${n(marsh)}.`, { to: ARI });
}
