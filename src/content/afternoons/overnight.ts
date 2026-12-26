// Ari has two machines going, in the back of the shop. In one of them a bus
// waited, once, for three minutes. In the other one it didn't. Then every light
// on Front Street goes out, and there is one battery.
import { inside, lasts, NIGHT, until, type Load } from '../../core/afternoons/power.ts';
import { at, clockText } from '../../core/clock.ts';
import { ARI, RUTH } from '../../core/evening.ts';
import type { Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { minutesOf, who } from '../tell.ts';
import { noon, note, noted } from './noon.ts';

const BIX = who('bix');
export const OVERNIGHT = at(2, 347);
/** A screen with a clock on it, and whether anybody's looking. */
export const tube = (which: 'waited' | 'left', minute: number, state: 'on' | 'dark' | 'off'): string => ['night', which, minute, state].join(',');

export const overnight: Script = noon('overnight', function* (s) {
  const w = s.world, T = (m: number) => OVERNIGHT + m, ate = noted(w, 'thousand.cake') === 'eaten', load: Load = { waited: 'on', left: 'on', screens: 2, lamp: false };
  const show = (m: number, dead = false) => { const st = (k: 'waited' | 'left', lit: boolean) => tube(k, NIGHT.from + inside(load[k], m - NIGHT.from), dead || load[k] === 'off' ? 'off' : lit ? 'on' : 'dark'); s.thing('dots', 'repair.dots', st('waited', load.screens > 0)).thing('dots2', 'repair.dots2', st('left', load.screens > 1)); };
  // The battery, what came with it, and something to write on.
  const kit = () => s.thing('battery', 'repair.plug').thing('dynamo', 'repair.crank').thing('dynamoArm', 'repair.axle').thing('notebook', 'repair.pad');
  s.cut('front', ARI, 'repair.bench', { t: T(NIGHT.from), look: 'repair.dots2', stance: 'sit', title: 'A Friday in December', sub: 'Half past eleven at night, and all the lights just went out', weather: 'storm' }).put(BIX, 'repair.stool', { stance: 'sit', gaze: `p:${ARI}` }); kit(); show(NIGHT.from);
  s.see('The back of the repair shop. There’s weather on the roof. All of Front Street’s gone dark, except for two screens, and a lamp that Bix runs off a motorcycle.').say(BIX, 'What’s *that* running on?', { to: ARI }).say(ARI, 'The spare battery off the Otherwise.', { to: BIX }).say(BIX, 'Does Bram know?').say(ARI, 'He knows it’s somewhere.');
  s.say(ARI, 'They’ve been going since October. The October before last. I started them off exactly the same, with one minute different.', { to: BIX }).say(BIX, 'Which minute?').say(ARI, 'That one, the bus waited. That one, it went.').rest(.8).say(BIX, 'And what’s different now?').say(ARI, 'Where it went, he’s got a job on the boats. Where it waited, he’s bought a chair.');
  s.think('I only wanted to see how long it’d be before you couldn’t tell. I didn’t mean to get fond of them.');
  s.say(BIX, `That battery won’t do both till morning. Not lit up like that. That’s till ${clockText(T(until({ ...load })))}.`, { to: ARI });
  const { a: see } = yield* s.ask('screens', [
    { id: 'dark', say: 'Turn both the screens off', on: 'repair.type', how: 'turn', aside: 'They don’t need us to look.' },
    { id: 'one', say: 'Leave one lit', on: 'repair.type', how: 'look', aside: 'The one where she waited. He’s doing quite well.' },
    { id: 'lit', say: 'Leave them both lit', on: 'repair.type2', how: 'leave', aside: 'It’s the only light on the street.' },
  ], { self: 'dark', knew: ['seven hours till it’s light'] });
  load.screens = see === 'dark' ? 0 : see === 'one' ? 1 : 2; show(NIGHT.from + 4);
  if (see !== 'lit') s.hear('switch', undefined, { at: 'repair.dots' }).rest(.8).see(see === 'dark' ? 'Now there’s nothing to look at. But there’s a hum. There’s two, not quite together.' : 'One of them goes dark. It’s still humming.');
  s.until(T(NIGHT.from + 9)).hear('doorWood', undefined, { at: 'repair.door' }).put(RUTH, 'repair.kit', { act: 'breathless', gaze: `p:${ARI}` }).thing('lantern', `p:${RUTH}`, 'lit').say(RUTH, 'Your mother’s lost a shutter. She wants to know if you’re alive.', { to: ARI }).say(ARI, 'Tell her yes.', { to: RUTH }).does(RUTH, 'hips', { loop: true }).say(RUTH, 'I’m not going back out in *that*.').rest(.6);
  if (ate) s.thing('cakeBox', `p:${RUTH}`).say(RUTH, 'I brought the box. It was by the door. There’s nothing in it. There’s a fork.', { to: BIX }); else s.thing('cake', `p:${RUTH}`).say(RUTH, 'The freezer’s off. This has done two of these already, and I’m not asking it to do three.', { to: BIX }).say(BIX, 'Isn’t that Kit’s?', { to: RUTH }).say(RUTH, 'It’s *melting*, Bix.');
  s.say(RUTH, 'Which one am I in?', { to: ARI }).say(ARI, 'Both.', { to: RUTH }).say(RUTH, 'What am I doing?').rest(.6).say(ARI, 'It’s twenty to twelve. You’re asleep, I should think. In both.');
  const lastTill = (l: Load) => lasts(l) ? 'It’d see the morning.' : `Till ${clockText(T(until(l)))}.`;
  const { a: keep } = yield* s.ask('plug', [
    { id: 'both', say: 'Leave them both going', on: 'repair.plug', how: 'leave', weigh: true, aside: lastTill(load) },
    { id: 'slow', say: 'Slow them both down', on: 'repair.plug', how: 'turn', weigh: true, aside: `Half speed. ${lastTill({ ...load, waited: 'slow', left: 'slow' })}` },
    { id: 'waited', say: 'Switch off the one where she went', on: 'repair.type2', how: 'turn', weigh: true, aside: lastTill({ ...load, left: 'off', screens: Math.min(1, load.screens) }) },
    { id: 'left', say: 'Switch off the one where she waited', on: 'repair.type', how: 'turn', weigh: true, aside: lastTill({ ...load, waited: 'off', screens: Math.min(1, load.screens) }) },
  ], { self: 'slow', knew: ['one battery', 'the bus waited', 'the bus went'], touches: ['ari', 'ruth'] });
  if (keep === 'slow') { load.waited = load.left = 'slow'; s.me({ act: 'turn', at: 'repair.plug' }).see('The two hums go down together, like somebody sitting.').say(BIX, 'Won’t they notice?', { to: ARI }).rest(1).say(ARI, 'Have you ever noticed?', { to: BIX }); }
  else if (keep !== 'both') {
    const gone = keep === 'waited' ? 'repair.dots2' : 'repair.dots'; load.screens = Math.min(1, load.screens);
    if (keep === 'waited') { s.say(RUTH, 'That’s the one where I drove off.', { to: ARI }).say(ARI, 'Yes.', { to: RUTH }).say(RUTH, 'Then I’ll do it.').does(RUTH, 'turn', { at: gone }); load.left = 'off'; } else { s.say(RUTH, 'Not the other one? That’s the one where you missed it.', { to: ARI }).say(ARI, 'I know. He’s had the harder time. I’d like him to have the night.', { to: RUTH }).me({ act: 'turn', at: gone }); load.waited = 'off'; }
    s.hear('switch', undefined, { at: gone }).rest(1.4);
  }
  show(NIGHT.from + 12); s.rest(1).say(ARI, 'Think there’s somebody on the other one wondering where we went?').rest(3.2);
  let end = until(load), wrote = false, held = lasts(load); const both = keep === 'both' || keep === 'slow';
  if (!held) {
    s.fade('black', 1.6).cut('front', ARI, 'repair.bench', { t: T(end - 3), look: 'repair.plug', stance: 'sit', weather: 'storm' }).put(BIX, 'repair.stool', { stance: 'sit', act: 'sleep' }).put(RUTH, 'repair.kit', { act: 'fold', gaze: 'repair.plug' }).thing('lantern', 'repair.warm', 'lit'); kit(); show(end - 3);
    s.see(`${cap(clockText(T(end - 3)))}. Bix has gone to sleep sitting up. The hum’s started to sag.`).say(RUTH, 'How long?', { to: ARI }).say(ARI, `${cap(minutesOf(3))}.`, { to: RUTH });
    const { a } = yield* s.ask('last', [
      { id: 'crank', say: 'Wind the emergency crank', on: 'repair.crank', how: 'crank', play: 'crank', with: { turns: 3 }, aside: 'It came with the battery. It’s for the radio.' },
      { id: 'write', say: 'Write down where they’ve got to', on: 'repair.pad', how: 'write', aside: 'Every dot. It’s only about forty dots.' },
      { id: 'sit', say: 'Just sit with them', on: 'repair.type', how: 'listen' },
    ], { self: 'write' });
    if (a === 'crank') s.me({ act: 'crank', at: 'repair.crank' }).hear('winding', undefined, { at: 'repair.crank' }).rest(1).say(RUTH, 'How much was that?', { to: ARI }).rest(.8).say(ARI, 'About four seconds.', { to: RUTH }).say(RUTH, 'Shove over. I’ll do four.');
    else if (a === 'write') { wrote = true; s.me({ act: 'write', at: 'repair.pad' }).hear('pencil', undefined, { gain: .5 }).say(ARI, `${cap(clockText(T(inside(keep === 'slow' ? 'slow' : 'on', end - NIGHT.from) + NIGHT.from)))}. Asleep. Asleep. Asleep. On the stairs.`).say(RUTH, 'Who’s on the stairs?', { to: ARI }).say(ARI, 'I am.', { to: RUTH }); }
    s.until(T(end)); show(end, true); load.waited = load.left = 'off'; s.rest(1).see('And then there isn’t a hum. It takes a minute to work out what’s missing.').rest(2.4);
  }
  s.fade('black', 2).cut('front', ARI, 'repair.bench', { t: T(NIGHT.dawn), look: 'repair.dots', stance: 'sit', title: '', sub: 'Half past six in the morning', weather: 'haze' }).put(BIX, 'repair.stool', { stance: 'sit', act: 'sleep' }).put(RUTH, 'repair.kit', { gaze: 'repair.dots' }).thing('lantern', 'repair.warm', 'off'); kit(); show(NIGHT.dawn, !held);
  s.hear('switch', 'Every light in the shop comes on at once, and a radio.', { at: 'repair.counter' });
  let slow = false, back = false;
  if (held && both) {
    load.screens = 2; show(NIGHT.dawn); const there = clockText(T(NIGHT.from + inside('slow', NIGHT.dawn - NIGHT.from))); s.see(`They’re both still going. It’s ${there} there.`).say(RUTH, 'They’ve lost half the night.', { to: ARI });
    const { a } = yield* s.ask('dawn', [
      { id: 'catch', say: 'Run them fast till they catch up', on: 'repair.plug', how: 'turn', aside: 'They’ll get one very short night.' },
      { id: 'let', say: 'Let them be late', on: 'repair.type', how: 'leave', aside: 'They don’t know what time it is. Who’s going to tell them?' },
    ], { self: 'let', touches: ['ari'] });
    slow = a === 'let'; if (slow) s.say(RUTH, 'I’d like to be three hours late for something, and nobody ever mention it.', { to: ARI }).rest(2);
    else { load.waited = load.left = 'on'; s.me({ act: 'turn', at: 'repair.plug' }).thing('dots', 'repair.dots', tube('waited', NIGHT.dawn, 'on')).thing('dots2', 'repair.dots2', tube('left', NIGHT.dawn, 'on')).see('The dots go around like something going down a sink. Then they slow up, and it’s half past six, and they’re all getting out of bed.').say(RUTH, 'They’ll be wondering why they’re tired.', { to: ARI }).rest(2); }
  } else if (held) {
    load.screens = 1; show(NIGHT.dawn); s.see('One of them’s still going. You’ve got a copy of the other, as it was at twenty to twelve.');
    const { a } = yield* s.ask('dawn', [
      { id: 'type', say: 'Type the other one back in', on: keep === 'waited' ? 'repair.dots2' : 'repair.dots', how: 'write', aside: 'It’ll take till nine.' },
      { id: 'leave', say: 'Leave it off', on: 'repair.pad', how: 'leave', aside: 'It’s only the one night. It’s only ever the one night.' },
    ], { self: 'type', touches: ['ari', 'ruth'] });
    back = a === 'type'; if (back) s.me({ act: 'write', at: keep === 'waited' ? 'repair.dots2' : 'repair.dots' }).hear('typing', undefined, { gain: .4 }).say(RUTH, 'Is that the same one?', { to: ARI }).rest(1).say(ARI, 'It’ll think it is.', { to: RUTH }).rest(2);
    else s.say(RUTH, 'So that’s it? That’s the one we’re keeping?', { to: ARI }).rest(1).say(ARI, 'That’s the one that’s on.', { to: RUTH }).say(RUTH, keep === 'waited' ? 'Well. I’m glad I waited.' : 'And I *left* you there.', { to: ARI }).rest(1).say(ARI, keep === 'waited' ? 'He’s very fond of that chair.' : 'He’s going to be unbearable about the boats.', { to: RUTH }).rest(1.6);
  }
  else if (wrote) s.see('It takes you till nine to type them all back in, one at a time.').say(RUTH, 'Are those the same ones?', { to: ARI }).rest(1).say(ARI, 'They’ll think they are.', { to: RUTH }).say(RUTH, 'Don’t leave me on the stairs.').say(ARI, 'That’s *me*.').rest(1.4);
  else s.say(BIX, 'Did they make it?', { to: ARI }).say(ARI, 'No. I’ll have to start them again.', { to: BIX }).say(RUTH, 'From when?', { to: ARI }).say(ARI, 'From October.', { to: RUTH }).rest(1).say(RUTH, 'Oh, for heaven’s sake. Have I got to do that *again*?').rest(1.4);
  note(s, 'overnight.kept', held ? both ? 'both' : back ? 'copy' : keep : wrote ? 'copied' : 'none'); note(s, 'overnight.until', held ? NIGHT.dawn : end); note(s, 'overnight.slow', slow);
});
