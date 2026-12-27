// Jo, a cart that follows the darkest line it can see, and an open door. She
// has promised herself not to help.
import { EYE, first, second, shade, third, type End } from '../../core/afternoons/line.ts';
import { at } from '../../core/clock.ts';
import { JO, NELL, PIM, RUTH, TOLLY, WREN } from '../../core/evening.ts';
import { KNOCK } from '../../core/rhythm.ts';
import type { Scene, Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { say, who } from '../tell.ts';
import { noon, note } from './noon.ts';

const ODIE = who('odie'), FINCH = who('finch'), EMELINE = who('emeline'), up = (n: number) => cap(say(n));
export const DOOR = at(1, 98, 15 * 60 + 30);

export const door: Script = noon('door', function* (s) {
  s.set('hall', { use: 'club' }).moor('ferry', 'east').moor('bus', 'road');
  s.cut('hall', JO, 'hall.aisle', { t: DOOR + 20, look: 'bot.start', title: 'A Sunday in April', sub: 'Ten to four, with the sun coming in', weather: 'fair' });
  s.put(PIM, 'hall.startLine', { act: 'read' }).put(ODIE, 'bot.odie', { stance: 'crouch', act: 'read', at: 'bot.start', gaze: 'bot.start' }).put(WREN, 'hall.c2', { stance: 'sit', gaze: 'bot.start' }).put(FINCH, 'bot.finch', { gaze: `p:${JO}` }).thing('robot', 'bot.start', 'collar').thing('note', `p:${PIM}`);
  s.see('The hall, with the windows open and the big door open. There’s black tape down the floor, from the line to the piano. On the line there’s a cart in a paper collar. Pim Roe’s going to introduce it. She’s got a card.');
  s.say(ODIE, `Tape’s ${say(EYE.tape)}. The shadow off the window’s ${say(shade(20))}. It was ${say(shade(10))} before.`, { to: JO }).think('It can tell dark from not dark, and it goes to whatever’s darkest. That’s all it knows. It’s more than some people.');
  s.say(PIM, 'I’m nearly ready.', { to: JO, via: 'low' }).say(JO, 'Take your time.', { to: PIM });
  const { a: go } = yield* s.ask('start', [
    { id: 'go', say: 'Let it go', on: 'bot.start', how: 'leave', weigh: true, aside: 'She hasn’t said her card.' },
    { id: 'wait', say: 'Give her ten minutes', on: `p:${PIM}`, how: 'wait', weigh: true, aside: 'The sun’s getting around. She’s on the second word.' },
  ], { self: 'wait', knew: [`tape ${EYE.tape}`, `shadow ${shade(20)}`], touches: ['robot', 'pim'] });
  let end: End | 'caught' | '' = '', caught = false;
  if (go === 'go' && first(20).goes === 'left') {
    s.thing('robot', 'bot.piano', 'collar').go(PIM, 'bot.pim', { gait: 'walk', gaze: 'bot.piano', meanwhile: true }).hear('step', undefined, { at: 'bot.piano', gain: .2 }).rest(1.2).hear('pianoNote', 'One note.', { at: 'hall.piano', force: .5 }).me({ mark: 'bot.near', look: 'bot.piano' }).say(FINCH, 'That’s the A.', { to: JO }).does(FINCH, 'clap').rest(1).say(PIM, 'It’s *done* it.', { to: JO }).see('She’s still holding the card.');
    const { a } = yield* s.ask('again', [
      { id: 'again', say: 'Put it back on the line, for Pim', on: 'bot.piano', how: 'carry', cost: 10, weigh: true, aside: 'It’s done it once. Everybody saw.' },
      { id: 'done', say: 'Turn it off while it’s winning', on: 'bot.piano', how: 'turn', weigh: true, aside: 'It’s never once worked twice.' },
    ], { self: 'again', touches: ['robot', 'pim'] });
    if (a === 'done') { end = 'piano'; s.hear('switch', undefined, { at: 'bot.piano' }).say(FINCH, 'What was it going to say? The card?', { to: PIM }).rest(1).say(PIM, 'It was only an introduction.', { to: FINCH });
      const { a: card } = yield* s.ask('card', [
        { id: 'hear', say: '“Could we have it now?”', on: `p:${PIM}`, how: 'talk', aside: 'She’s been at it since Wednesday.' },
        { id: 'fold', say: 'Let her put it away', on: `p:${PIM}`, how: 'wait', aside: 'It’s hers.' },
      ], { self: 'fold', touches: ['pim'] });
      note(s, 'door.card', card);
      if (card === 'hear') s.does(PIM, 'read').say(PIM, '“This is a pelican. It’s going to go wrong. Please could nobody help it.”', { how: 'reading the card' }).rest(1.8).say(ODIE, 'It *didn’t* go wrong.', { to: PIM }).rest(.8).say(PIM, 'I know.', { to: ODIE }).looks(PIM, `p:${JO}`).rest(1.6);
      else s.see('She folds it up until it won’t fold any more, and puts it in the piano.').hear('pianoNote', undefined, { at: 'hall.piano', force: .2 }).say(FINCH, 'That’s the A again.', { to: JO }).rest(1.4);
    }
    else s.go(PIM, 'hall.startLine', { gait: 'walk', gaze: 'bot.start', meanwhile: true }).me({ mark: 'bot.line', look: 'bot.start', act: 'carry', at: 'bot.start' }).thing('robot', 'bot.start', 'collar');
  } else s.pass(10);
  if (!end) {
    s.say(PIM, 'This is—', { to: JO }).rest(.8).thing('robot', 'bot.mid', 'collar').hear('step', undefined, { at: 'bot.mid', gain: .2 }).say(ODIE, `Tape, ${say(EYE.tape)}. Window, ${say(shade(30))}.`, { to: JO }).see('It doesn’t follow the tape. It follows the shadow of the window, which is going the other way.').does(ODIE, 'nod').go(ODIE, 'bot.odie2', { gait: 'run', gaze: 'bot.door', meanwhile: true }).thing('robot', 'bot.door', 'collar').me({ mark: 'bot.jo', look: 'bot.door' }).say(ODIE, 'It’s going out the *door*. Should I turn it around? Should I stop it? Jo?', { to: JO });
    const { a } = yield* s.ask('help', [
      { id: 'let', say: '“Please stop helping.”', on: `p:${ODIE}`, how: 'talk', weigh: true, aside: 'I want to see what it thinks a door is.' },
      { id: 'catch', say: 'Catch it', on: 'bot.door', how: 'take', weigh: true, aside: 'It’s a whole winter, and it’s heading for a river.' },
    ], { self: 'let', touches: ['robot'] });
    if (a === 'catch') {
      caught = true; note(s, 'door.caught'); s.me({ mark: 'bot.catch', look: 'bot.door', act: 'take', at: 'bot.door' }).thing('robot', 'me', 'collar').see('You’ve got it. The wheels are still going around.').me({ mark: 'bot.jo', look: 'bot.door' }).rest(.6).say(ODIE, 'It was going somewhere.', { to: JO }).rest(1.2).say(FINCH, 'You caught it, then.', { to: JO, via: 'far' }).say(JO, 'I know. I *know*. Somebody always did it to me.', { to: FINCH }).rest(.8).me({ look: 'bot.mid' });
      const { a: b } = yield* s.ask('down', [
        { id: 'down', say: 'Put it down, facing the way it was', on: 'me', how: 'put', weigh: true, aside: 'It’s still got its battery.' },
        { id: 'back', say: 'Carry it back to the line', on: 'bot.mid', how: 'carry', weigh: true, aside: 'It can see out of both eyes. That’s all that’s wrong with it.' },
      ], { self: 'down', touches: ['robot', 'pim'] });
      if (b === 'back') { end = 'caught'; s.go(PIM, 'bot.pim', { gait: 'walk', gaze: 'bot.piano', meanwhile: true }).me({ mark: 'bot.near', look: 'bot.piano', act: 'hold', at: 'bot.piano' }).thing('robot', 'bot.piano', 'collar').see('You walk it all the way down the tape, bent double, with your thumb over one of its eyes.').hear('pianoNote', 'One note.', { at: 'hall.piano', force: .5 }).say(FINCH, 'That’s the A.', { to: JO }).does(FINCH, 'clap').rest(1).say(PIM, 'You *did* that.', { to: JO }).say(JO, 'Only the one eye.', { to: PIM }).rest(1.8); }
    }
  }
  if (!end) {
    s.say(JO, caught ? 'No. I want to see what it thinks a door is.' : 'Please stop helping. I want to see what it thinks a door is.', { to: ODIE });
    s.cut('landing', JO, 'path.jo', { t: DOOR + 33, look: 'bot.fork', weather: 'fair' }).thing('robot', 'bot.fork', 'collar').put(ODIE, 'path.odie', { act: 'read', at: 'bot.fork', gaze: 'bot.fork' }).put(PIM, 'path.pim', { gaze: 'bot.fork' }).put(WREN, 'path.wren', { gaze: `p:${JO}` }).put(FINCH, 'hall.steps', { gaze: `p:${JO}` }).put(RUTH, 'bus.outside', { act: 'fold' }).put(TOLLY, 'landing.gangway', { act: 'coil' });
    s.say(ODIE, 'What if it goes in the river?', { to: JO }).say(JO, 'Then it thinks a river’s a door.', { to: ODIE }).say(ODIE, 'That’s a terrible way to find out.').rest(.8).say(JO, 'I was nine years at the yard before I found out if I could lift a wing by myself. Every time I picked something up, there was somebody holding the other end.');
    s.say(ODIE, `It’s stopped. It’s thinking. Gutter, ${say(EYE.gutter)}. Tar, ${say(EYE.tar)}.`, { to: JO }).me({ look: 'bot.fork' });
    const { a: side } = yield* s.ask('path', [
      { id: 'road', say: 'Get between it and the road', on: 'bot.square', how: 'walk', walk: true, aside: 'There’s a bus.' },
      { id: 'wall', say: 'Stay in by the wall, out of its way', on: 'path.can', how: 'walk', walk: true, aside: 'I’m not helping.' },
    ], { self: 'road' });
    const two = second(side === 'wall' ? 'left' : 'right'); note(s, 'door.path', side);
    if (two.goes === 'left') {
      end = 'bin'; s.me({ mark: 'path.canjo', look: 'bot.can' }).put(PIM, 'path.canpim', { gaze: 'path.can' }).put(ODIE, 'path.canodie', { act: 'read', at: 'bot.can', gaze: 'bot.can' }).put(WREN, 'path.canwren', { gaze: `p:${JO}` }).put(EMELINE, 'path.canby', { act: 'fold', gaze: `p:${PIM}` }).thing('robot', 'bot.can', 'collar');
      s.see('It comes along the wall with great dignity, and stops in front of the trash can.').say(ODIE, `Gutter, *${say(two.left)}*. It was ${say(EYE.gutter)} a minute ago.`, { to: JO }).rest(1).see('Everybody looks at Pim. A woman with a shopping bag has stopped as well.');
      s.say(PIM, 'This is a trash can.', { to: EMELINE }).rest(1).say(PIM, 'It isn’t what it was looking for. But it’s been very nice about it.', { to: EMELINE }).does(EMELINE, 'clap').rest(1);
    } else {
      s.me({ mark: 'path.square', look: 'bot.square' }).put(PIM, 'path.sqpim', { gaze: 'bot.square' }).put(ODIE, 'path.sqodie', { act: 'read', at: 'bot.square', gaze: 'bot.square' }).put(WREN, 'path.sqwren', { gaze: `p:${JO}` }).thing('robot', 'bot.square', 'collar');
      s.see('It turns its back on the gutter and comes straight at you.').say(ODIE, `Tar, *${say(two.right)}*. It was ${say(EYE.tar)} a minute ago.`, { to: JO }).say(JO, 'Shoo.', { how: 'to the cart' }).say(ODIE, `Now it’s got the edge of the pier, that’s ${say(EYE.edge)}. And the black box where the bus stops. ${up(EYE.box)}.`).me({ look: 'bot.square' });
      const { a: keep } = yield* s.ask('pier', [
        { id: 'river', say: 'Get between it and the river', on: 'landing.step', how: 'walk', walk: true, aside: 'It can’t swim.' },
        { id: 'bus', say: 'Get between it and the bus', on: 'bus.door', how: 'walk', walk: true, aside: 'Ruth’s only got the one good knee.' },
      ], { self: 'river' });
      const three = third(keep === 'river' ? 'left' : 'right'); end = three.goes === 'left' ? 'ferry' : 'bus'; note(s, 'door.pier', keep);
      if (end === 'ferry') {
        s.me({ mark: 'path.pierjo', look: 'bot.pier' }).put(PIM, 'path.pierpim', { gaze: `p:${TOLLY}` }).put(ODIE, 'path.pierodie', { act: 'read', at: 'bot.pier', gaze: 'bot.pier' }).put(WREN, 'path.pierwren', { gaze: `p:${JO}` }).put(TOLLY, 'path.tolly', { gaze: `p:${PIM}` }).put(NELL, 'ferry.wing', { gaze: 'bot.pier' }).thing('robot', 'bot.pier', 'collar'); for (const [i, q] of [who('dot'), who('hob'), who('thea')].entries()) s.put(q, `path.q${i}`, { act: 'carry', gaze: 'ferry.wing' });
        s.see('It goes down the ramp, and along the edge of the pier, and stops at the end of the gangway, behind three people with bags.').say(ODIE, `Edge, *${say(three.left)}*.`, { to: JO }).say(TOLLY, 'Is that with you?', { to: PIM }).rest(1).say(PIM, 'This is Tolly Beck. He does the ropes. This is a ferry. This is an old piece of rope.', { how: 'to the cart' }).say(TOLLY, 'It isn’t *that* old.');
      } else {
        s.me({ mark: 'path.busjo', look: 'bot.bus' }).put(RUTH, 'path.busruth', { act: 'fold', gaze: 'bot.bus' }).put(PIM, 'path.buspim', { gaze: `p:${RUTH}` }).put(ODIE, 'path.busodie', { act: 'read', at: 'bot.bus', gaze: 'bot.bus' }).put(WREN, 'path.buswren', { gaze: `p:${JO}` }).thing('robot', 'bot.bus', 'collar');
        s.see('It goes over the square in a straight line, and stops at the door of the bus with its nose against the step.').say(ODIE, `Box, *${say(three.right)}*.`, { to: JO }).say(RUTH, 'Is that getting on?', { to: PIM }).rest(1).say(PIM, 'This is the bus. It goes to the station. This is Ruth, and she waits for people, but not always.', { how: 'to the cart' }).say(RUTH, 'Who told you *that*?');
      }
    }
    // Somebody has been watching her, and not the cart.
    s.rest(1).say(WREN, 'It isn’t following the line.', { to: ODIE }).say(ODIE, 'Yes it is. I’ve got the numbers.', { to: WREN }).say(WREN, 'It’s following *Jo*.');
    yield* s.ask('step', [{ id: 'step', say: 'Take one step to the side', on: 'me', how: 'walk', aside: 'I’ve only been standing there.' }], { self: 'step' });
    s.thing('robot', end === 'bin' ? 'bot.can2' : end === 'ferry' ? 'bot.pier2' : 'bot.bus2', 'collar').see('You take one step to the left. So does it. You look down. Your shadow’s lying across the ground in front of it, and there isn’t anything darker on the whole landing.').rest(1.4).say(JO, 'I was *helping*.', { to: ODIE }).say(ODIE, 'All the way from the hall.');
    if (end === 'ferry') { note(s, 'door.token'); s.say(TOLLY, 'Everybody needs one.', { to: PIM }).thing('robot', 'bot.pier2', 'tape').see('He tapes a token to the front of it, where its heart would be.').say(NELL, 'Is it coming, or isn’t it?', { via: 'far' }).hear('bell', undefined, { at: 'ferry.bell', beats: s.world.story.bell.length ? s.world.story.bell : [...KNOCK], gain: .6 }).see('It goes over on that boat. It comes back on the next one with sand in its wheels, facing the other way.'); }
    else if (end === 'bus') { note(s, 'door.token'); s.say(RUTH, 'Has it got a token?', { to: PIM }).say(PIM, 'No.', { to: RUTH }).rest(.8).thing('robot', 'bot.bus2', 'tape').see('Ruth looks up and down the square. She takes one out of her own pocket, and tapes it to the front, where its heart would be.').say(RUTH, 'It’ll have to sit by the window.', { to: PIM }); }
    else s.say(EMELINE, 'What’s this one, dear?', { to: PIM }).say(PIM, 'This is a drainpipe. It goes up to the roof. This is Finch. This is Finch’s bench.', { to: EMELINE }).see('She introduces it to everything between there and the road. There’s quite a crowd by the end.');
    if (end !== 'bin') s.say(PIM, 'And this is Jo.', { how: 'to the cart' }).rest(1.4);
  }
  note(s, 'door.end', end); note(s, 'door.spoke', end !== 'piano' && end !== 'caught');
});
export const doorEnd = (s: Scene): string => String(s.world.story.flags['a.door.end'] ?? '');
