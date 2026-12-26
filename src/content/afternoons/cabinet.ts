// Jo and Kit, one cabinet, sixteen stairs. Each of them has something to say
// about a bench, and each of them is waiting for the other one to say it.
import { carry, CHARGE, STAIR } from '../../core/afternoons/carry.ts';
import { at, clockText } from '../../core/clock.ts';
import { JO, KIT, LINUS, PIM } from '../../core/evening.ts';
import type { Act, Script } from '../../core/scene.ts';
import type { World } from '../../core/world.ts';
import { chalked, say, who } from '../tell.ts';
import { noon, note, noted } from './noon.ts';

const ODIE = who('odie');
export const CABINET = at(4, 162);
/** Is there a Bay Four to carry it to? */
export const roomy = (w: World): boolean => ['crew', 'house', 'night'].includes(String(w.story.flags['g.bay']));

export const cabinet: Script = noon('cabinet', function* (s) {
  const w = s.world, T = (h: number, m: number) => CABINET + h * 60 + m, bay = roomy(w), where = bay ? 'Bay Four' : 'the corner by the lockers', token = noted(w, 'door.token') === true;
  s.set('hangarInside', { year: 4, bays: bay ? 4 : 3, four: bay ? 'busy' : 'shut', lamps: 'low', ...chalked(w, 4) }).set('floor.clock', { fast: w.story.flags['g.clock'] ? 4 : 0 });
  s.cut('works', JO, 'stairs.me', { t: T(21, 5), look: 'stairs.s0', title: 'A Thursday in June', sub: 'Five past nine at night', weather: 'fair' }).put(KIT, 'stairs.by', { gaze: `p:${JO}`, act: 'hips' }).thing('cabinet', 'stairs.c0').thing('lantern', 'stairs.lamp', 'lit');
  s.see('The top of the office stairs. The cabinet’s blue, it’s about as high as your hip, and all four drawers are full of motors. There are sixteen steps. The rest of the yard’s gone home.');
  s.say(JO, 'It’s only so they can stay out overnight. Every time we go home, everything has to go back in a bag.', { to: KIT }).say(KIT, 'No, it’s good. Where’s it going?', { to: JO }).say(JO, bay ? 'Well. Bay Four.' : 'Well. By the lockers.').say(KIT, bay ? 'There’s room under the window.' : 'There’s room at the end, there.').rest(1).say(JO, 'There’s *nearly* room.');
  s.think(bay ? 'What there is under the window is his bench. He’s had it eleven years, and I need it for nine children. I’ve been trying to say so since Tuesday.' : 'What there is by the lockers is his bench. They moved it there when they shut the bay. I need it for nine children. I’ve been trying to say so since Tuesday.');
  const { a: draw } = yield* s.ask('drawers', [
    { id: 'in', say: 'Leave the drawers in', on: 'stairs.drawer', how: 'leave', aside: 'It’s one trip.' },
    { id: 'out', say: 'Take the drawers out', on: 'stairs.drawer', how: 'pull', cost: 4, aside: 'It’s five trips, and four of them are easy.' },
  ], { self: 'in' });
  const full = draw === 'in'; if (!full) s.me({ act: 'pull', at: 'stairs.drawer' }).hear('doorIron', undefined, { at: 'stairs.c0', gain: .3 }).say(KIT, 'What’s in this one?', { to: JO }).say(JO, 'Left hands.').rest(.8).say(KIT, 'I’ll carry that one, then.');
  s.me({ look: `p:${KIT}` });
  const { a: low } = yield* s.ask('below', [
    { id: 'kit', say: 'Let him go below', on: `p:${KIT}`, how: 'signal', weigh: true, aside: 'He picks up four hundred pounds on Saturdays. He’ll mention it.' },
    { id: 'jo', say: 'Go below yourself', on: 'stairs.b10', how: 'carry', weigh: true, aside: 'Whoever’s below has most of it.' },
  ], { self: 'kit', knew: [full ? 'full' : 'empty'], touches: ['cabinet', 'kit'] });
  const mine = low === 'jo', c = carry({ below: mine ? 'jo' : 'kit', full }), me = mine ? 'b' : 'a', his = mine ? 'a' : 'b'; let done = T(21, 5) + (full ? 0 : 4), said: 'me' | 'him' | '' = '';
  note(s, 'cabinet.below', low); note(s, 'cabinet.drawers', draw); note(s, 'cabinet.rests', c.rests.length);
  s.say(KIT, 'On three.', { to: JO }).say(JO, 'On three, or after three?', { to: KIT }).say(KIT, 'After. No. *On*.');
  // Nobody gets past a cabinet on a stair. It goes dark, there are feet, and then there’s less of it left to go.
  const down = (k: number, t: number, beats: number[]) => s.fade('black', .5).put(KIT, `stairs.${his}${k}`, { act: 'carry', ...(mine ? { at: `stairs.s${k}` } : {}), gaze: `p:${JO}` }).thing('cabinet', `stairs.h${k}`).hear('step', undefined, { at: `stairs.c${k}`, beats }).cut('works', JO, `stairs.${me}${k}`, { t, look: mine ? `stairs.s${k}` : `p:${KIT}`, keep: true }).fade('clear', .6).me({ act: 'carry', at: `stairs.s${k}` });
  if (!c.rests.length) down(10, done + 4, [0, 85, 170, 255, 340, 425]).say(KIT, 'Step. Step. Step.', { to: JO }).say(JO, 'You’re good at this.').say(KIT, 'It’s got nothing *in* it.').rest(.6).see('And then you’re at the bottom. It took four minutes. Neither of you is even out of breath.');
  for (const [i, k] of c.rests.entries()) {
    done += 5; down(k, done, [0, 95, 195, 300, 410]); const left = STAIR.steps - k;
    s.say(mine ? JO : KIT, 'Down. Down, down, down.', { to: mine ? KIT : JO }).thing('cabinet', `stairs.c${k}`).hear('coupling', undefined, { at: `stairs.c${k}`, gain: .4 }).put(KIT, `stairs.${his}${k}`, { act: mine ? 'hips' : 'breathless', gaze: `p:${JO}` }).rest(1).see(`${i ? 'You put it down again' : 'You put it down'}. ${left === 2 ? 'Two steps' : `${say(left).charAt(0).toUpperCase()}${say(left).slice(1)} steps`} to go. Nobody can go anywhere till the other one’s got their breath back.`);
    if (i) { said = 'him'; s.rest(1.4).does(KIT, 'hips', { loop: true }).say(KIT, 'It’s my bench, isn’t it?', { to: JO }).rest(1).say(KIT, 'I’ve had it cleared since Tuesday. I thought I’d save you asking.').say(JO, 'I’ve been trying to *ask* since Tuesday.').say(KIT, 'I know. It was horrible.'); break; }
    const { a } = yield* s.ask('rest', [
      { id: 'say', say: '“It’s about your bench.”', on: `p:${KIT}`, how: 'talk', weigh: true, aside: 'It’s that or the last few steps.' },
      { id: 'wait', say: 'Wait for him to say something', on: `p:${KIT}`, how: 'wait', aside: 'He’s looking at the ceiling as if there’s something wrong with it.' },
    ], { self: 'wait', knew: ['the bench'], touches: ['kit', 'bench'] });
    if (a === 'say') { said = 'me'; s.say(JO, 'It’s about your bench.', { to: KIT }).does(KIT, 'hips', { loop: true }).rest(1.4).say(KIT, 'It’s cleared. It’s been cleared since Tuesday. I thought I’d save you asking.', { to: JO }).say(JO, 'I hadn’t asked.').say(KIT, 'No. It was taking you ages.'); break; }
    s.rest(2.2).does(KIT, 'hips', { loop: true }).say(KIT, 'They ought to do something about that ceiling.', { to: JO }).rest(1);
  }
  let stays = false;
  if (said) {
    const { a } = yield* s.ask('bench', [
      { id: 'stay', say: '“I don’t want it cleared.”', on: `p:${KIT}`, how: 'talk', weigh: true, aside: 'Then there’s nine children and a mechanic, on eight feet of bench.' },
      { id: 'thanks', say: '“Thank you.”', on: `p:${KIT}`, how: 'talk', weigh: true, aside: 'There’s nine of them. He’s got other benches.' },
    ], { self: 'stay', touches: ['kit', 'bench'] });
    stays = a === 'stay';
    if (stays) s.say(JO, 'I don’t want it *cleared*. I want you on the end of it.', { to: KIT }).rest(1).say(KIT, 'With nine children.').say(JO, 'They’d leave you alone.').rest(.8).say(KIT, 'No they wouldn’t.').see('He looks quite a lot better.');
    else s.say(JO, 'Thank you.', { to: KIT }).say(KIT, 'It’s only a bench.').rest(1.4).say(KIT, 'Ready?');
  }
  done = CABINET + 21 * 60 + 5 + c.minutes + 20; note(s, 'cabinet.bench', stays ? 'stays' : 'gone'); note(s, 'cabinet.said', said || 'nobody');
  const bench = bay ? 'bay4.under' : 'floor.end', cab = bay ? 'bay4.cab' : 'floor.cab', bot = bay ? 'bay4.bot' : 'floor.bot';
  s.fade('black', 1.4).cut('works', JO, bay ? 'bay4.near' : 'floor.near', { t: done, look: bench, weather: 'fair' }).thing('lantern', null).put(KIT, bay ? 'bay4.kit' : 'floor.kit', { gaze: bench, act: 'fold' }).thing('cabinet', cab).thing('robot', bot, token ? 'tape' : 'collar').thing('case', stays ? bench : null);
  if (!said) s.see(`The bench is bare. He’s swept it. There’s a clean square where the vise was.`).rest(1.2).say(JO, 'Where’s all your things?', { to: KIT }).say(KIT, 'Oh, I’ve moved them. I thought it’d save you asking.', { to: JO }).rest(1.4).say(JO, 'I was going to ask if you’d *stay*.').say(KIT, 'Were you?').rest(1).say(KIT, 'Well. It’s done now.');
  else if (stays) s.see('It goes in at one end of the bench. His toolbox goes back on the other. There’s a piece of tape down the middle, and he’s standing on the wrong side of it already.');
  else s.see('The bench is bare. He’s swept it. The cabinet fits underneath as if somebody had measured.');
  s.say(KIT, 'Is that thing all right on its own?', { to: JO }).say(JO, `It’s only got one idea. When it’s full, it goes and finds something to press.`, { to: KIT });
  yield* s.ask('plug', [{ id: 'plug', say: 'Plug it in, and go home', on: bot, how: 'put' }], { self: 'plug' });
  s.me({ mark: bay ? 'bay4.atBot' : 'floor.atBot', look: bot, act: 'put', at: bot }).hear('switch', undefined, { at: bot });
  const rang = done + 2 + CHARGE; note(s, 'cabinet.punched', rang - CABINET);
  // What it found. There isn't a piano over there. There's something else, on a wall, with a button.
  s.fade('black', 2).cut('works', JO, 'floor.orders', { t: CABINET + 1440 + 7 * 60 + 25, look: 'floor.clockcard', title: 'Friday', sub: 'Before the whistle', weather: 'fair' }).put(LINUS, 'floor.timeside', { gaze: `p:${JO}`, act: 'read' }).thing('robot', 'floor.time', token ? 'tape' : 'collar').thing('cabinet', cab).set('hangarInside', { lamps: 'day' });
  s.say(LINUS, 'Somebody came in last night.', { to: JO }).say(JO, 'Who?', { to: LINUS }).say(LINUS, 'They haven’t put a name.').thing('timecard', `p:${LINUS}`).see(`He’s holding a time card. It’s got no name on it. It says ${clockText(rang)}. Under the time clock there’s a small cart with ${token ? 'a bus token taped to it' : 'a paper collar on'} and its arm still up.`);
  s.does(LINUS, 'idle').say(LINUS, 'Ferris heard it from the gate. He said good morning to it.', { to: JO }).rest(.8).say(LINUS, `They haven’t clocked *out*, is the difficulty. That’s ${say(Math.floor((CABINET + 1440 + 7 * 60 + 25 - rang) / 60))} hours.`);
  const { a: card } = yield* s.ask('card', [
    { id: 'name', say: 'Write a name on it', on: `p:${LINUS}`, how: 'write' }, { id: 'pay', say: '“What do we owe it?”', on: `p:${LINUS}`, how: 'talk' },
  ], { self: 'name' });
  note(s, 'cabinet.card', card === 'name' ? 'PELICAN' : 'nobody'); if (card === 'name') s.thing('timecard', 'me').me({ act: 'write', at: 'me' }).hear('pencil').rest(.5).thing('timecard', `p:${LINUS}`).say(LINUS, '“Pelican.”', { how: 'reading it' }).rest(1).say(LINUS, 'Is that the first name or the last?', { to: JO }); else s.say(JO, 'What do we owe it?', { to: LINUS }).rest(1).say(LINUS, 'It’s under eighteen, I take it.').say(JO, 'It’s *two*.').say(LINUS, 'Then I haven’t seen this.').see('He puts the card back in the rack, in the right place, alphabetically, under nothing.');
  s.put(KIT, 'floor.prep', { gaze: `p:${JO}` }).put(ODIE, 'floor.prep1', { act: 'hammer', at: 'prep.top' }).put(PIM, 'floor.aisle', { act: 'write' });
  if (stays) s.rest(1).say(KIT, 'There’s a hand in my drawer.', { to: JO, via: 'far' }).say(JO, 'Left or right?').say(KIT, 'It’s *labeled*. It says KIT.');
  else s.rest(1).say(PIM, 'It stops by the bench every time, on the way.', { to: JO }).say(JO, 'What does?').say(PIM, 'The cart. There’s no tape there. It just stops.').rest(1).looks(KIT, 'floor.aisle').rest(1.4);
});
