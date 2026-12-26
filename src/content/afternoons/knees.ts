// Kit, and a bird that has stopped waiting. He has mended it, and that is what
// is wrong with it.
import { CAM, his, pecks } from '../../core/afternoons/cam.ts';
import { at } from '../../core/clock.ts';
import { KIT, WREN } from '../../core/evening.ts';
import { KNOCK, spoken, strikes } from '../../core/rhythm.ts';
import type { Act, Script } from '../../core/scene.ts';
import { who } from '../tell.ts';
import { noon, note } from './noon.ts';

const ODIE = who('odie'), TAM = who('tam'), INES = who('ines');
export const KNEES = at(1, 16, 21 * 60 + 40);
/** What she says without opening her eyes. */
const HEARD = ['That’s still the other one.', 'That’s somebody *doing* him.', 'He sounds like him on the phone.', '', 'He’s thinking about it too much.', 'Is he all right?'];
const SOUNDS = ['', 'Peck, peck. A breath. Peck.', 'Peck, peck. A bit of a wait. Peck.', 'Peck, peck. The bill hangs in the air. Peck.', 'Peck, peck. A wait, and then some more of it. Peck.', 'Peck, peck. The bill goes up, and stays up.'];
/** What a bird is called when he isn't him, and why. */
const NAMED = [['Linus', 'He’s got to be somewhere.'], ['Gordon', 'He just looks like one.'], ['Steve', 'He’s *nearly* nice.'], ['', ''], ['Hollis', 'He has to look at it first.']];
export const named = (strokes: number): string => NAMED[strokes]?.[0] || 'Linus';

export const knees: Script = noon('knees', function* (s) {
  s.cut('wrenRoom', KIT, 'wren.table1', { t: KNEES, look: 'wren.bench', stance: 'sit', title: 'A Tuesday in January', sub: 'Twenty to ten at night', weather: 'rain' });
  s.put(WREN, 'wren.bed', { stance: 'lie', act: 'sleep' }).put(ODIE, 'wren.odie', { stance: 'lie', act: 'sleep' }).put(TAM, 'wren.tam', { stance: 'lie', act: 'sleep' });
  s.thing('heron', 'wren.bench').thing('note', 'wren.note');
  s.see('The kitchen table, after bedtime. There’s a wooden heron on it, and a note in purple crayon. HE’S STOPPED WAITING.');
  yield* s.ask('first', [{ id: 'wind', say: 'Wind him up', on: 'wren.bench', how: 'wind' }], { self: 'wind' });
  s.me({ act: 'wind', at: 'wren.bench' }).hear('winding', undefined, { at: 'wren.bench' }).hear('peck', 'Peck, peck, peck. Like somebody with a bus to catch.', { at: 'wren.bench', beats: pecks(0), gain: .7 }).rest(.8);
  s.say(WREN, HEARD[0], { how: 'eyes shut' }).say(KIT, 'Go to sleep.', { to: WREN }).say(WREN, 'I *am* asleep.');
  s.thing('heronCam', 'wren.cam').think('The old cam cracked, so I cut him a new one on Sunday, off the same drawing. Three steps, all the same. I never drew him a wait.').see('Next to him there’s the old one, in two halves. Just before the last step there’s a flat place, worn as shiny as a spoon, and after the flat place there’s a piece missing.');
  s.say(ODIE, 'Tam ate it.', { to: KIT, how: 'whispering, from the top bunk' }).say(KIT, 'She did not.', { to: ODIE }).say(ODIE, 'I asked her. She said it was a cracker.').rest(.6).say(KIT, 'I think it was the table. I think the three of you jumped off something and the printer missed.', { to: ODIE }).say(ODIE, 'So he was *broken*, and now he’s fixed.').say(KIT, 'That’s right.').say(ODIE, 'Well, he was better broken.');
  s.say(KIT, 'If I find one like that at work I have to put a hammer through it. So nobody can fit it by accident.', { to: ODIE }).say(ODIE, 'Are you going to put a hammer through him?').say(KIT, 'I’m going to try and make the same mistake.');

  let n = 0, cams = 1, showed = false, tries = 0;
  for (;;) {
    const spoiled = n > CAM.most, stroke = (k: number, say: string): Act => ({ id: 's' + k, say, on: 'wren.cam', how: 'turn' });
    const acts: Act[] = spoiled ? [{ id: 'again', say: 'Print another', on: 'wren.printer', how: 'crank', cost: 40, aside: 'Forty minutes, and it rocks the table.' }] : [
      stroke(1, n ? 'One more stroke' : 'One stroke of the file'), stroke(2, n ? 'Two more' : 'Two strokes'), ...(n ? [] : [stroke(3, 'Three')]),
      ...(!showed && tries ? [{ id: 'up', say: 'Ask somebody who’d know', on: `p:${WREN}`, how: 'talk', weigh: true, aside: 'It’s ten at night, and she’s got school.' } as Act] : []),
      { id: 'done', say: 'Put him back together', on: 'wren.bench', how: 'put', weigh: true, aside: n ? 'You can take more off. You can’t put any back.' : 'He’s exactly like the drawing.' },
    ];
    const { a } = yield* s.ask('file', acts.map(x => cams > 1 && x.id[0] === 's' && n + Number(x.id[1]) > CAM.most ? { ...x, off: 'That was the last of the gray.' } : x), { self: () => spoiled ? 'again' : his(n) ? 'done' : n ? 's1' : 's2', knew: [`${n} off`], touches: ['heron', 'wren'] });
    if (a === 'done') break;
    if (a === 'up') {
      showed = true; note(s, 'knees.showed'); s.say(KIT, 'Wren. How long does he wait?', { to: WREN }).rest(1).say(WREN, 'You’re doing it by *looking*.').put(WREN, 'wren.table2', { stance: 'sit', gaze: 'wren.bench' });
      s.see('She comes and sits at the end of the table in her nightgown. She shuts her eyes again, and holds out her hand for the file.').say(WREN, his(n) ? 'Don’t touch him. That’s *him*.' : n > 3 ? 'It’s too late for this one.' : 'You have to nearly not do it.'); continue;
    }
    if (a === 'again') { cams++; n = 0; tries++; s.hear('copier', 'The printer rocks the table. The table rocks the spoons.', { at: 'wren.printer', gain: .4 }).pass(40).say(TAM, 'Boat.', { how: 'fast asleep' }).rest(1).see('Forty minutes later there’s a new one, off the same drawing, with three steps in it all the same.'); continue; }
    const k = Number(a[1]); n += k; tries++; const beats = pecks(n);
    for (let i = 0; i < k; i++) s.hear('saw', undefined, { at: 'wren.cam', gain: .2, force: .2 }); s.me({ act: 'turn', at: 'wren.cam' });
    if (showed) s.does(WREN, 'sand', { at: 'wren.cam' }).see('She does it with her tongue out.'); else if (tries === 1) s.see('A pinch of gray dust. You blow it off the table before you remember whose cornflakes go there.');
    s.me({ act: 'wind', at: 'wren.bench', look: 'wren.bench' }).hear('winding', undefined, { at: 'wren.bench', gain: .6 }).hear('peck', SOUNDS[Math.min(5, n)], { at: 'wren.bench', beats, gain: .7 });
    if (his(n)) {
      if (showed) s.rest(1.6).say(WREN, 'Hello.', { how: 'to the bird' });
      else s.rest(1.8).does(WREN, 'knock', { at: 'wren.pillow' }).hear('knock', `An arm comes out of the blankets and knocks on the wall. ${spoken(KNOCK)}. The arm goes back in.`, { at: 'wren.pillow', beats: [...KNOCK], gain: .5 }).rest(1).say(ODIE, 'She’s asleep, Dad.', { to: KIT, how: 'whispering' }).rest(.8).say(ODIE, 'She really is.');
    } else if (n > CAM.most) s.rest(1.6).say(WREN, HEARD[5]).say(KIT, 'He’s fine. He’s having a think.');
    else if (showed) s.say(WREN, n > 3 ? 'That’s too many. Now he’s just being rude.' : n === 2 ? 'One more. A thin one.' : 'He isn’t even *trying* yet.');
    else { s.rest(.8).say(WREN, HEARD[n]); if (tries === 2) s.say(ODIE, 'You could just ask her.', { to: KIT, how: 'whispering' }); }
  }
  const him = his(n); note(s, 'knees.strokes', n); note(s, 'knees.bird', him ? 'him' : named(n)); s.thing('heronCam', null).thing('note', null);
  if (him) {
    const { p } = yield* s.ask('answer', [{ id: 'knock', say: 'Answer him', on: 'wren.bench', how: 'knock', play: 'knock', with: { lead: [...KNOCK] } }], { self: 'knock' });
    s.me({ act: 'knock', at: 'wren.bench' }).hear('knock', undefined, { at: 'wren.bench', beats: strikes(p, KNOCK), gain: .5 }).rest(1);
  } else s.me({ act: 'put', at: 'wren.bench' }).say(ODIE, 'She’ll know.', { to: KIT }).say(KIT, 'He’s a very good bird.', { to: ODIE }).say(ODIE, 'She’ll *know*, though.');

  s.fade('black', 2).cut('wrenRoom', KIT, 'wren.stove', { t: KNEES + 9 * 60 + 35, look: 'wren.bench', title: 'Wednesday', sub: 'Quarter past seven in the morning', weather: 'fair' });
  s.put(INES, 'wren.sinkTurned', { gaze: `p:${KIT}` }).put(WREN, 'wren.table0', { stance: 'sit', act: 'eat', gaze: 'wren.bench' }).put(ODIE, 'wren.table2', { stance: 'sit', act: 'eat' }).put(TAM, 'wren.table1', { stance: 'sit', act: 'eat' }).thing('heron', 'wren.bench').thing('mug', 'me');
  s.hear('peck', undefined, { at: 'wren.bench', beats: pecks(n), gain: .6 });
  if (him) {
    s.say(WREN, 'You can’t. It’s *mine*.', { how: 'to the bird, about a cornflake' }).looks(ODIE, `p:${KIT}`).see('Odie looks at the bird, and at Wren, and at you. His mouth’s open.');
    const { a } = yield* s.ask('morning', [{ id: 'say', say: '“He’s better, then.”', on: `p:${WREN}`, how: 'talk' }, { id: 'hush', say: 'Shake your head at Odie', on: `p:${ODIE}`, how: 'signal' }], { self: 'hush' });
    if (a === 'say') s.say(KIT, 'He’s better, then.', { to: WREN }).say(WREN, 'Better than *what*?'); else s.does(ODIE, 'nod').see('Odie shuts it again. You can see what it costs him.');
    if (showed) s.say(INES, 'Why’s she got gray fingernails?', { to: KIT }).say(KIT, 'School.', { to: INES }).say(INES, 'It’s *quarter past seven*.').looks(WREN, `p:${KIT}`).rest(1);
    else s.rest(1).say(INES, 'What are you smiling at?', { to: KIT }).say(KIT, 'It’s good coffee.', { to: INES }).say(INES, 'It’s *yesterday’s*.');
    return;
  }
  s.looks(WREN, `p:${KIT}`).say(WREN, 'What’s this one called?', { to: KIT }).see('On the window sill behind her there’s a saucer with three cornflakes in it.');
  const { a } = yield* s.ask('morning', [{ id: 'him', say: '“That’s him.”', on: `p:${WREN}`, how: 'talk' }, { id: 'who', say: '“What does he look like?”', on: 'wren.bench', how: 'talk' }], { self: 'him' });
  if (a === 'him') s.say(KIT, 'That’s him.', { to: WREN }).say(WREN, 'No, *this* one.');
  else s.say(KIT, 'What does he look like?', { to: WREN });
  s.rest(1).say(WREN, `${named(n)}.`).say(KIT, `Why’s he ${named(n)}?`).say(WREN, NAMED[n][1]).rest(1).say(KIT, 'Who’s the saucer for?').say(WREN, 'For when he gets back.');
  // It turns up. It always turns up. It's only that by then you've got two.
  s.fade('black', 2).cut('wrenRoom', KIT, 'wren.table1', { t: at(1, 76, 9 * 60 + 20), look: 'wren.bench', stance: 'sit', title: 'A Saturday in March', sub: 'Spring cleaning', weather: 'fair' });
  s.put(TAM, 'wren.table2', { stance: 'sit', gaze: 'wren.cam' }).put(WREN, 'wren.table0', { stance: 'sit', gaze: 'wren.bench' }).thing('heron', 'wren.bench').thing('heronOld', 'wren.note');
  s.see('The missing bit was in the toe of Tam’s rain boot. It’s glued back where it goes.').say(TAM, 'It *wasn’t* a cracker.', { to: KIT }).hear('peck', `${named(n)} goes first.`, { at: 'wren.note', beats: pecks(n), gain: .5 }).rest(1).hear('peck', 'Then him.', { at: 'wren.bench', beats: [...KNOCK], gain: .7 }).rest(1).say(WREN, 'There you are.', { how: 'to the bird' });
  s.rest(1.4);
});
