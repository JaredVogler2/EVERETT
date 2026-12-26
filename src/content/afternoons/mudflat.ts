// A yellow airplane on a sandbar, six planks, a winch, and a tide. Wren has
// been sent to bring it home. Etta Lisk, who is twelve, has got the rope.
import { FLAT, haul, reaches, risen } from '../../core/afternoons/tide.ts';
import { at, clockText } from '../../core/clock.ts';
import { KIT, WREN } from '../../core/evening.ts';
import type { Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { minutesOf, who } from '../tell.ts';
import { noon, note } from './noon.ts';

const ETTA = who('etta'), HARLAN = who('harlan'), CASS = who('cass');
export const MUDFLAT = at(13, 190);

export const mudflat: Script = noon('mudflat', function* (s) {
  const T = (m: number) => MUDFLAT + m, hm = (m: number) => clockText(T(m)).replace(/ [ap]m$/, ''), water = reaches(FLAT.wheels), tide = (m: number) => Math.max(0, Math.min(1, risen(m) / FLAT.engine));
  const lie = (gone: number, more: Record<string, number> = {}) => s.set('aground', { here: 1, gone, water: Math.round(tide(s.t - MUDFLAT) * 100), ...more });
  s.set('spit', { height: 1 }).set('aground', { here: 1, gone: 0, water: 0, planks: 0 }).cut('spit', WREN, 'mud.winch', { t: T(FLAT.start - 4), look: 'mud.nose', title: 'A Saturday in July', sub: 'Low water was at five past nine. It’s twenty to ten.', weather: 'fair' }).thing('winchArm', 'mud.axle');
  s.put(KIT, 'mud.kit', { gaze: 'mud.nose', act: 'hips' }).put(ETTA, 'mud.etta', { gaze: `p:${WREN}`, act: 'hold' }).put(CASS, 'mud.cass', { gaze: `p:${WREN}` }).put(HARLAN, 'mud.harlan', { gaze: 'mud.planks', act: 'fold' });
  s.see('The sandbar, with the water off it. There’s a yellow airplane on it, on two floats, and one of the floats has a hole in it. It’s sunk to the struts beside a sign that says SOFT.');
  s.say(CASS, 'I saw the sign. I thought, *good*.', { to: WREN, via: 'far' }).say(KIT, 'I’d just like everybody to know my back’s fine.', { to: WREN }).say(WREN, 'You’re doing the tide, Dad.', { to: KIT }).say(KIT, 'I can do the tide and lift something.').say(WREN, 'You’re doing the *tide*.').rest(.6).say(KIT, `It’s around her floats at ${hm(water)}.`);
  s.think('It’s the first thing they’ve ever sent me to bring home. It’s a Saturday. There wasn’t anybody else.');
  s.say(ETTA, 'What do I do?', { to: WREN }).say(WREN, 'You’ve got the rope. The winch does the pulling. You take up what’s left.', { to: ETTA }).say(ETTA, 'What if I let go?').rest(.6).say(WREN, 'I don’t know yet.').me({ look: 'mud.nose' });
  const { a } = yield* s.ask('planks', [
    { id: 'p0', say: 'Start pulling', on: 'mud.line', how: 'look', weigh: true, aside: `It’s ${minutesOf(water - FLAT.start)} till the water’s here.` },
    { id: 'p2', say: 'Lay two planks and pull', on: 'mud.planks', how: 'carry', weigh: true, aside: 'Harlan can bring the others along behind.' },
    { id: 'p6', say: 'Lay all six first', on: 'mud.planks', how: 'carry', weigh: true, aside: `That’s ${minutesOf(6 * FLAT.lay)}, and she won’t have moved an inch.` },
  ], { self: 'p2', knew: [`tide ${hm(water)}`], touches: ['yellow', 'etta', 'kit'] });
  const first = Number(a.slice(1)), h = haul(first); note(s, 'mudflat.planks', first); let done = h.done, rope = '', back = false;
  if (first) s.put(HARLAN, 'mud.lay', { act: 'carry', gaze: 'mud.nose' }).hear('doorWood', undefined, { at: 'mud.nose', gain: .4 }).until(T(FLAT.start + first * FLAT.lay)).set('aground', { here: 1, gone: 0, water: 0, planks: first }).see(first > 2 ? 'Harlan and Cass lay them down in front of her, one after another. It looks like the start of a road.' : 'Harlan drops two of them in front of her, and goes back for the others.');
  yield* s.ask('winch', [{ id: 'crank', say: 'Turn the winch', on: 'mud.crank', how: 'crank', play: 'crank', with: { turns: 2 } }], { self: 'crank' });
  s.me({ act: 'crank', at: 'mud.crank' }).hear('winding', undefined, { at: 'mud.crank' });
  if (h.bogged) {
    const got = Math.max(1, Math.floor((h.at - FLAT.start - first * FLAT.lay) / FLAT.pull));
    s.until(T(h.at)); lie(got, { planks: first, bogged: 1 }); s.see(first ? 'She comes up onto the last plank, and off the end of it, and down.' : 'She comes a yard, with a noise like a boot. Then she goes down.').hear('coupling', undefined, { at: 'mud.crank', gain: .7 }).say(KIT, 'The pawl’s gone!', { to: WREN }).say(ETTA, 'It’s *pulling* me.', { to: WREN }).see('The winch is running backward. The only thing on the other end of two tons of airplane is Etta Lisk.');
    const { a: r } = yield* s.ask('rope', [
      { id: 'turn', say: 'Throw a turn around the post', on: 'mud.post', how: 'wind', weigh: true, aside: 'It’s two steps. She’d have to hold it for two steps.' },
      { id: 'let', say: '“Let go!”', on: `p:${ETTA}`, how: 'talk', weigh: true, aside: 'She’s twelve.' },
    ], { self: 'turn', knew: ['Etta has the rope'], touches: ['etta', 'yellow', 'kit'] });
    if (r === 'turn') {
      rope = 'post'; s.me({ mark: 'mud.by', look: `p:${ETTA}`, act: 'wind', at: 'mud.post' }); lie(got, { planks: first, bogged: 1, post: 1 }); s.hear('rope', 'It creaks, and it stops.', { at: 'mud.post' }).rest(1).say(WREN, 'Now hold it like it’s nothing.', { to: ETTA }).rest(.8).say(ETTA, 'It’s *stopped*.', { to: WREN }).say(WREN, 'Then it isn’t you that’s holding it.').rest(1).say(ETTA, 'What is it?').say(WREN, 'It’s the post.');
      s.say(KIT, `Water’s around her floats at ${hm(water)}.`, { to: WREN }).say(WREN, 'You *said*, Dad.', { to: KIT });
    } else {
      rope = 'let'; back = true; done += FLAT.dig; s.say(WREN, 'Let go! Let *go*!', { to: ETTA }).hear('rope', 'It goes past her like something alive.', { at: 'mud.etta', gain: 1 }).rest(.8); lie(0, { planks: first, sign: 0, bogged: 1, rope: 0, post: 0 });
      s.see('She lets go. The plane rolls all the way back, and takes the sign with it.').say(ETTA, 'I could have held it.', { to: WREN }).say(WREN, 'No, you couldn’t.', { to: ETTA }).say(ETTA, 'You didn’t *ask*.');
      s.put(KIT, 'mud.under', { act: 'lift', gaze: 'mud.nose' }).rest(.6).see('Your dad’s in the mud with his shoulder under the wing.').say(WREN, 'DAD.', { to: KIT }).say(KIT, 'It’s fine! It’s—', { to: WREN, via: 'far' }).rest(1).say(KIT, 'No. There it goes.', { via: 'far' });
    }
    s.fade('black', 1.2).cut('spit', WREN, 'mud.winch', { t: T(done), look: 'mud.nose', weather: 'fair' }).thing('winchArm', 'mud.axle').put(ETTA, 'mud.etta', { gaze: 'mud.nose', act: 'hold' }).put(HARLAN, 'mud.harlan', { act: 'breathless' }).put(CASS, 'mud.cass', { gaze: 'mud.nose' }).put(KIT, back ? 'mud.lie' : 'mud.kit', back ? { stance: 'lie' } : { gaze: 'mud.nose', act: 'watch' }); lie(FLAT.bays, { sign: back ? 0 : 1, bogged: 0, rope: 1 });
    s.see(`${cap(minutesOf(FLAT.dig + (back ? FLAT.dig : 0)))} of digging. By the end of it you’re all wet to the knee, and she’s floating on one side and not on the other. Then she’s on the hard sand.`).does(HARLAN, 'hips', { loop: true });
    s.say(KIT, `${hm(done)}.`, { to: WREN, ...(back ? { how: 'flat on his back' } : {}) });
    if (back) s.say(WREN, 'Can you get up?', { to: KIT }).say(KIT, 'I’m doing the tide.', { to: WREN }).rest(1).say(CASS, 'What do I owe you for the sign?', { to: WREN });
    else s.say(CASS, 'What do I owe you?', { to: WREN }).say(WREN, 'Stop reading signs.', { to: CASS });
  } else {
    s.fade('black', 1).cut('spit', WREN, 'mud.winch', { t: T(done), look: 'mud.nose', weather: 'fair' }).thing('winchArm', 'mud.axle').put(ETTA, 'mud.etta', { gaze: `p:${WREN}`, act: 'hold' }).put(HARLAN, 'mud.harlan', { act: 'fold' }).put(CASS, 'mud.cass', { gaze: 'mud.nose' }).put(KIT, 'mud.kit', { gaze: 'mud.nose', act: 'watch' }); lie(FLAT.bays);
    s.see('You turn it, and she comes. Harlan takes them up from behind and puts them down in front. Nobody runs. Nobody says anything but numbers.').say(KIT, `${hm(done)}.`, { to: WREN }).rest(1).say(ETTA, 'Is that *it*?', { to: WREN }).say(WREN, 'That’s it.', { to: ETTA }).say(ETTA, 'Nothing happened.').rest(.8).say(KIT, 'That’s what it looks like.', { to: ETTA });
    const { a: r } = yield* s.ask('spare', [
      { id: 'show', say: 'Show Etta the turn around the post', on: 'mud.post', how: 'wind', aside: `There’s ${minutesOf(Math.max(1, water - done))} before the water’s here.` },
      { id: 'sit', say: 'Sit down and watch it come in', on: 'mud.sit', how: 'sit' },
    ], { self: 'show' });
    if (r === 'show') { rope = 'post'; s.me({ mark: 'mud.by', look: `p:${ETTA}`, act: 'wind', at: 'mud.post' }).hear('rope', undefined, { at: 'mud.post', gain: .5 }).say(WREN, 'Pull as hard as you like.', { to: KIT }).go(KIT, 'mud.pull', { gait: 'walk' }).does(KIT, 'pull').rest(1).say(ETTA, 'It isn’t *going* anywhere.', { to: WREN }).say(WREN, 'That’s him pulling. That’s you, holding it with two fingers.', { to: ETTA }).say(KIT, 'I’m not really pulling.', { to: ETTA }).say(ETTA, 'Yes he is.', { to: WREN }); }
    else { rope = 'idle'; s.me({ mark: 'mud.sit', look: 'mud.sign', stance: 'sit' }).rest(1).say(KIT, 'Your mother’s going to ask me what I lifted.', { to: WREN }).say(WREN, 'What did you lift?', { to: KIT }).rest(.8).say(KIT, '*Nothing*. I’ve had a lovely morning.'); }
    s.until(T(Math.max(done + 6, water + 2))); lie(FLAT.bays); s.see('The water comes in over the place where she was, very flat, and not in any hurry. It goes around the sign.');
  }
  s.rest(1.2).say(ETTA, 'Can I do the next one?', { to: WREN }).say(WREN, 'There isn’t going to be a next one.', { to: ETTA }).rest(.8).say(CASS, 'There *might*.', { to: ETTA }).rest(1.6);
  note(s, 'mudflat.rope', rope); note(s, 'mudflat.done', done); if (back) note(s, 'mudflat.back');
});
