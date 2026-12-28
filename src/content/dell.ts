// Dell Quarles. Stores, then whatever he makes of it. Drums on anything.
// Three days: the evening somebody lit a lantern for him, a Saturday with a
// letter in it, and one low tide.
import type { Pid } from '../core/cast.ts';
import { at } from '../core/clock.ts';
import { SPOTS } from '../core/places.ts';
import { DELL, GUS, HOLLIS, JO, LINUS, NELL, PIM, TOLLY } from '../core/evening.ts';
import { KNOCK, strikes } from '../core/rhythm.ts';
import type { Act, Part, Scene, Script } from '../core/scene.ts';
import { hand, type World } from '../core/world.ts';
import { island } from './afternoons/lowwater.ts';
import { linger, lived, porch, SUNDAY } from './gus.ts';
import { inclined, used } from './habits.ts';
import { somebody } from './runner.ts';
import { chalked, learn, roots, told, who, workingBays } from './tell.ts';

const LORETTA = who('loretta'), FINCH = who('finch'), JUNE = who('june'), BIX = who('bix'), OSRIC = who('osric'), CASS = who('cass'), THEA = who('thea'), HOB = who('hob'), KIT = who('kit');
export const LETTER = at(9, 159), LOWTIDE = at(15, 202);
const g = (w: World, k: string) => w.story.flags['g.' + k], d = (w: World, k: string) => w.story.flags['d.' + k];
const put = (s: Scene, k: string, v: number | string | boolean = true) => { s.world.story.flags['d.' + k] = v; };
const TAPS = [...KNOCK], left = (w: World) => (w.story.arg.left as number[] | undefined) ?? [0, 60, 120];
/** Did the old crew keep hold of their work? A later buyer can open the bays again. */
export const worksOpen = (w: World) => g(w, 'bay') !== 'sell';
const fourOpen = (w: World) => { const b = g(w, 'bay'); return b === 'crew' || b === 'house' || b === 'night'; };
const keyHolder = (w: World): Pid => who(String(g(w, 'key') ?? 'dell'));
const hasDrum = (w: World) => w.story.keepsakes.spinner?.holder === DELL;
/** He got a rivet gun in his hands early, or he did not. */
export const trade = (w: World) => (g(w, 'hands') === 'dell' || g(w, 'words') === 'yours') && worksOpen(w) ? 'airframe' : 'stores';

// ================================================================ The same Sunday
export const dell1: Script = function* (s) {
  const w = s.world, open = fourOpen(w), light = g(w, 'lantern') === 'dell', fast = g(w, 'clock') === true, taught = told(w, DELL, 'taps');
  const start = light ? SUNDAY + 17 * 60 + 54 : SUNDAY + 1440 + 6 * 60 + 38;
  yield* s.live(Math.max(w.town.now, start)); w.t = start; lived(s, DELL);
  if (light) {
    s.moor('ferry', 'west').set('hangarInside', { year: 4, bays: workingBays(w), four: open ? 'busy' : 'shut', lamps: 'low', ...chalked(w, 4) }).set('floor.clock', { fast: fast ? 4 : 0 });
    s.cut('works', DELL, open ? 'bay4.drummer' : 'stores.hand', { t: start, look: open ? 'bay4.drum' : 'stores.sticks', stance: open ? 'sit' : 'stand', title: 'Sunday', sub: 'The same evening', weather: 'fair' });
    if (open) {
      s.thing('drumkit', 'bay4.drum', hasDrum(w) ? 'spinner' : 'crate').see(`Bay Four, on the one day of the week nobody minds. A stool, a crate, ${hasDrum(w) ? 'and the nose off a propeller on a stand made out of a mop' : 'and a bucket that’s nearly the right note'}.`);
      const { p } = yield* s.ask('round', [{ id: 'round', say: 'Go around it one more time', on: 'bay4.drum', how: 'drum', play: 'drum', with: { kit: hasDrum(w) ? 'spinner' : 'crate' } }], { self: 'round' });
      w.story.arg.song = strikes(p, [0, 34, 52, 104, 138]); s.hear(hasDrum(w) ? 'drum' : 'drumRim', undefined, { at: 'bay4.drum', beats: w.story.arg.song as number[] });
    } else {
      s.thing('box', 'stores.sticks', 'half').see('A cardboard box with a mug in it, and a sweater, and half a set of drumsticks. You’ve been collecting your things since April.');
      yield* s.ask('round', [{ id: 'mug', say: 'Take the mug out again', on: 'stores.sticks', how: 'take' }, { id: 'leave', say: 'Leave the lot till next Sunday', on: 'floor.stores', how: 'leave' }], { self: 'mug' });
      s.say(DELL, 'Next week.');
    }
    s.me({ look: 'floor.clock' });
    if (fast) {
      s.until(SUNDAY + 18 * 60 + 5).see('The clock says nine minutes past. You run.').hear('stepRun', undefined, { beats: [0, 32, 64, 96, 128, 160] });
      s.cut('ferry', DELL, 'ferry.gang', { t: SUNDAY + 18 * 60 + 7, look: `p:${TOLLY}`, on: 'ferry' }).put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' }).put(NELL, 'ferry.nell', { stance: 'helm' });
      s.say(TOLLY, 'You’re early.', { to: DELL }).say(DELL, 'It’s ten past.').say(TOLLY, 'It’s seven past.').say(DELL, 'That *clock*.').say(TOLLY, 'Nobody knows why.'); onePaid(s);
    } else {
      s.until(SUNDAY + 18 * 60 + 8).see('It’s eight minutes past. You run.').hear('stepRun', undefined, { beats: [0, 32, 64, 96, 128, 160] });
      s.cut('ferry', DELL, 'ferry.stern', { t: SUNDAY + 18 * 60 + 10, look: `p:${TOLLY}`, on: 'ferry' }).put(TOLLY, 'ferry.tolly', { act: 'haul', at: 'ferry.line' }).put(NELL, 'ferry.nell', { stance: 'helm' }).hear('splash').see('There’s a yard of water between the boat and the pier when you jump it.').say(TOLLY, 'We’d have *waited*.', { to: DELL }).say(DELL, 'You would not.'); onePaid(s);
    }
    s.ride('ferry', SUNDAY + 18 * 60 + 10, SUNDAY + 18 * 60 + 19, 'west').until(SUNDAY + 18 * 60 + 14).me({ mark: 'ferry.fare', look: `p:${NELL}` });
    s.say(NELL, 'You’ve got a light up.', { to: DELL }).say(DELL, 'I can’t have. Mom’s on nights.').say(NELL, 'Well, somebody’s put you one up.');
    s.me({ look: 'ferry.ahead' }).see('Four lamps on the rail. Under them, four long ones, coming out across the water to the boat. One of them’s coming straight at you.');
    s.cut('landing', DELL, 'rail.7', { t: SUNDAY + 18 * 60 + 21, look: 'lantern.7', weather: 'fair' }).thing('lantern', 'lantern.7', 'lit').see('There’s tape on the handle. DELL.').think('That’s off the board. That’s how she does her Ls.');
    const { a } = yield* s.ask('take', [{ id: 'lit', say: 'Carry it up to her lit', on: 'lantern.7', how: 'carry' }, { id: 'out', say: 'Blow it out and take it back', on: 'lantern.7', how: 'take' }], { self: 'lit' });
    put(s, 'carried', a); s.thing('lantern', 'me', a === 'lit' ? 'lit' : 'out').hear('lantern', undefined, { at: 'lantern.7' }).music('keeper', 1).see('The hall windows are open. Finch is doing the top by himself.');
    s.cut('rise', DELL, 'gus.gate', { t: SUNDAY + 18 * 60 + 44, look: 'gus.chair', weather: 'fair' }).thing('lantern', 'me', a === 'lit' ? 'lit' : 'out');
  } else {
    s.moor('ferry', 'east').cut('rise', DELL, 'gus.gate', { t: start, look: 'gus.chair', title: 'Monday', sub: 'The next morning', weather: 'fog' }).see('You go down past her gate every morning. Every morning you say good morning and she says something about your hat.');
  }
  s.put(GUS, 'gus.chair', { stance: 'sit', act: 'sleep', gaze: null }).thing('chairTape', 'gus.chair', 'on').hear('step', undefined, { beats: [0, 70] });
  if (light) s.say(DELL, 'Evening, boss.', { to: GUS }).rest(1.6).say(DELL, 'You left your light on.').rest(1.8); else s.say(DELL, 'Morning, boss.', { to: GUS }).rest(2.6);
  s.see('She’s in the good chair with her chin down. There’s a bit of tape on the arm. NOT YET.');
  s.me({ mark: 'gus.foot', look: 'gus.chair' });
  const first = yield* s.ask('porch', [{ id: 'knock', say: 'Knock on the rail', on: 'gus.post', how: 'knock', play: 'knock' }, { id: 'say', say: 'Say it a bit louder', on: `p:${GUS}`, how: 'talk' }, ...inclined(s, 'listen', { id: 'feet', say: 'Listen', on: `p:${GUS}`, how: 'listen', cost: 2 })], { self: 'knock' });
  if (first.a === 'knock') s.hear('knock', undefined, { at: 'gus.post', beats: strikes(first.p) }).me({ look: `p:${GUS}` });
  else if (first.a === 'feet') { used(s, 'listen', false, 2); s.rest(1.6).hear(light ? 'pianoRoll' : 'gull', light ? 'Finch, leaving the holes. The river. A cat.' : 'A gull. The river. A cat.', { at: light ? 'hall.piano' : 'gus.view', gain: .25 }).rest(2).think('That’s everything there is.'); }
  else s.say(DELL, 'Boss?');
  if (first.a !== 'feet') {
  s.rest(2.8);
  // “What do you do if nobody answers?” “Knock again. Then you go round and look.”
  const again = yield* s.ask('again', [{ id: 'again', say: 'Knock again', on: 'gus.post', how: 'knock', play: 'knock' }, ...(taught ? [] : [{ id: 'hat', say: 'Take your hat off', on: 'me.hat', how: 'take' } as Act])], { self: 'again' });
  if (again.a === 'again') s.hear('knock', undefined, { at: 'gus.post', beats: strikes(again.p), gain: .7 }).me({ look: `p:${GUS}` }); else s.thing('hat', 'me', 'off');
  s.rest(2.4);
  }
  // Two, and then he leaves the wait for her to finish. It's the one knock in town nobody can answer for somebody else.
  let gap = false;
  while ((yield* s.ask('round2', [{ id: 'look', say: 'Go around and look', on: `p:${GUS}`, how: 'walk' }, ...(gap ? [] : inclined(s, 'answer', { id: 'gap', say: 'Do the first half, and leave her the rest', on: 'gus.post', how: 'answer', cost: 2 }))], { self: 'look' })).a === 'gap') {
    gap = true; used(s, 'answer', false, 2); s.hear('knock', undefined, { at: 'gus.post', beats: TAPS.slice(0, 2), gain: .7 }).rest(3.4); if (g(w, 'round')) s.think('She’d have come around the other side by now.');
  }
  s.me({ mark: 'gus.side', look: `p:${GUS}` }).rest(1).see('Her hand’s on the arm of the chair with the fingers a little apart, the way you’d hold a chord down.').say(DELL, 'Oh, boss.').rest(2);
  learn(s, 'gus'); w.town.tell({ k: 'fact', subject: GUS, what: 'died', value: 1, seenBy: [DELL] });
  if (light) { const r = yield* s.ask('light', [{ id: 'leave', say: 'Leave the lamp lit by her feet', on: 'gus.step', how: 'put' }, { id: 'out', say: 'Blow the lamp out', on: 'me', how: 'light' }], { self: 'leave' }); put(s, 'light', r.a); s.thing('lantern', 'gus.step', r.a === 'leave' ? 'lit' : 'out'); hand(w, 'lantern', 'gusPorch', 'Dell carried it back up the hill.'); }

  // Somebody has to tell Finch.
  s.cut('hall', DELL, 'hall.door', { t: s.t + 12, look: `p:${FINCH}` }).put(FINCH, 'hall.finch', { stance: 'sit', act: light ? 'piano' : 'read', at: 'hall.keys', gaze: null }).me({ mark: 'hall.aisle', look: `p:${FINCH}` });
  if (light) {
    s.see('He’s still playing. He’s got his back to you, and he nods, and leaves a hole, and nods.');
    const { a } = yield* s.ask('finch', [{ id: 'wait', say: 'Let him get to the end', on: 'hall.pew', how: 'wait' }, { id: 'lid', say: 'Go and stand by the piano', on: 'hall.piano', how: 'walk' }], { self: 'wait' });
    if (a === 'wait') s.rest(4); s.me({ mark: 'hall.pianoEnd', look: `p:${FINCH}` }).music(null).looks(FINCH, `p:${DELL}`).say(FINCH, 'Is she cross? I took the middle too fast.', { to: DELL });
  } else s.me({ mark: 'hall.pianoEnd', look: `p:${FINCH}` }).looks(FINCH, `p:${DELL}`).say(FINCH, 'You’ll miss your boat.', { to: DELL });
  s.rest(1.8).say(FINCH, 'Ah.').rest(1.4).see('He looks at the other half of the stool.').say(DELL, 'Do you want me to walk you up?').say(FINCH, 'In a minute.');
  s.hear('pianoNote', 'He puts his left hand down where hers goes, and does her part, on its own. It’s mostly waiting.', { at: 'hall.piano', beats: left(w), gain: .8, force: .3 }).rest(3);

  // Thursday. The key has a name on it.
  const key = keyHolder(w), mine = key === DELL, tin = g(w, 'flour') === 'tin', day = SUNDAY + 4 * 1440;
  yield* s.live(day + 7 * 60 + 20);
  s.moor('ferry', 'west').set('hangarInside', { year: 4, bays: workingBays(w), four: open ? 'busy' : 'shut', lamps: 'day', ...chalked(w, 4) }).cut('yard', DELL, tin ? 'yard.tin' : 'yard.outside', { t: day + 7 * 60 + 24, look: tin ? 'yard.latch' : 'gate', title: 'Thursday', sub: 'After the funeral', weather: 'fair' });
  if (tin) {
    s.thing('tin', 'yard.latch', 'full').see('There’s a cookie tin wired to the yard gate. TAKE ONE IF YOU’RE SHORT. It’s heavy. It’s full of ferry tokens.');
    const { a } = yield* s.ask('tin', [
      { id: 'in', say: 'Put one in', on: 'yard.latch', how: 'put' },
      { id: 'take', say: 'Take one', on: 'yard.latch', how: 'take' },
      { id: 'by', say: 'Go on through', on: 'gate', how: 'walk' },
    ], { self: 'by' });
    put(s, 'tin', a);
    if (a !== 'by') {
      s.me({ act: a === 'in' ? 'put' : 'take', at: 'yard.latch' })
        .thing('tin', 'yard.latch', a).hear('token', undefined, { at: 'yard.latch' });
      if (a === 'take') s.thing('token', 'me', 'palm').rest(.76).thing('token', 'me', 'pocket');
    }
  }
  s.put(THEA, 'yard.thea', { gaze: `p:${DELL}` }).me({ mark: 'yard.inside', look: `p:${THEA}` }).say(THEA, mine ? 'You’re Dell. This has got your name on it.' : `You’re Dell. Do you know where I’d find ${s.name(key)}? This has got ${key === JO ? 'her' : 'his'} name on it.`, { to: DELL });
  const label = s.name(key).toUpperCase();
  s.thing('key', `p:${THEA}`, 'tag:' + label).see(`A brass key with tape around the bow. ${label}.`);
  if (mine) {
    s.rest(1).say(DELL, 'What did she say it was for?').say(THEA, 'She didn’t say. She left everybody a noun.');
    let asked = false;
    while ((yield* s.ask('key', [{ id: 'take', say: 'Take it', on: `p:${THEA}`, how: 'take' }, ...(asked ? [] : inclined(s, 'ask', { id: 'who', say: 'Ask who else got one', on: `p:${THEA}`, how: 'talk', cost: 9 }))], { self: 'take' })).a === 'who') { asked = true; asks(s, true); } s.thing('key', 'me', 'tag:' + label).hear('token', undefined, { gain: .5 }); hand(w, 'key', DELL, 'Thea put it in his hand at the yard gate.');
    s.cut('works', DELL, 'bay4.gate', { t: day + 7 * 60 + 40, look: 'bay4.lock' }); yield* s.ask('lock', [{ id: 'turn', say: 'Breathe on it first', on: 'bay4.lock', how: 'turn' }, { id: 'pocket', say: 'Put it in your pocket', on: 'me.pocket', how: 'keep' }], { self: 'turn' });
    s.hear('latch', undefined, { at: 'bay4.lock' }).set('hangarInside', { four: open ? 'busy' : 'idle' }).me({ mark: 'bay4.work0', look: 'bay4.craft' }).see(open ? 'It’s only Bay Four. There’s a plane in it, and Kit, and a radio. But now it’s you that opens it.' : 'She’s still in there under her sheet. The crop duster. Nearly ready to paint.');
  } else {
    s.rest(1).say(DELL, 'Did she leave one with mine on?').see('Thea looks through her bag for longer than she needs to.').say(THEA, 'I don’t think so. I’m sorry. She wasn’t—she didn’t do a list.').rest(1);
    const ask = inclined(s, 'ask', { id: 'who', say: 'Ask who else she’s had to say that to', on: `p:${THEA}`, how: 'talk', cost: 9 });
    if (ask.length && (yield* s.ask('key', [...ask, { id: 'on', say: 'Go in to work', on: 'gate', how: 'walk' }], { self: 'on' })).a === 'who') asks(s, false);
    hand(w, 'key', key, `Thea gave ${key === JO ? 'her' : 'him'} the key at the yard gate.`); put(s, 'noKey');
  }
  // What became of the bit of scrap.
  if (!hasDrum(w) && w.story.keepsakes.spinner) {
    s.cut('yard', DELL, 'yard.c5', { t: day + 17 * 60 + 20, look: 'scrap.rim' }).put(HOB, 'scrap.hand', { act: 'fold', gaze: `p:${DELL}` }).thing('spinner', 'scrap.rim', 'bath').see('Hob’s come for the Thursday load. On the back of his truck he’s got the nose off a propeller, with rainwater in it, and a sparrow.');
    const { a } = yield* s.ask('spinner', [{ id: 'buy', say: 'Ask what he wants for the birdbath', on: 'scrap.rim', how: 'talk', aside: 'You’ve got a week’s money on you.' }, { id: 'no', say: 'Leave it to the sparrow', on: 'yard.c0', how: 'leave' }], { self: 'buy' });
    if (a === 'buy') { s.say(HOB, 'Forty dollars.').say(DELL, 'You gave *four* for it.').say(HOB, 'It wasn’t a birdbath then.').hear('drum', undefined, { at: 'scrap.rim', beats: [0], gain: .8 }); hand(w, 'spinner', DELL, 'He bought it back off the truck for forty dollars.'); w.town.tell({ k: 'cash', who: DELL, cents: -4000, note: 'a birdbath' }); put(s, 'bought'); }
  }
  s.cut('works', DELL, 'floor.orders', { look: 'floor.note' });
  yield* linger(s, 'Five summers go by', [
    { id: 'marks', say: 'Look at the wall in Bay Four', on: 'bay4.gate', how: 'walk', walk: true, cost: 3 }, { id: 'board', say: 'Read the board', on: 'floor.board', how: 'read', cost: 2, walk: true },
  ], x => {
    if (x === 'marks') { s.cut('works', DELL, 'bay4.work1', { look: 'bay4.marks', keep: true }); s.see('Forty pencil marks, in fives. That’s you, getting them right. Somebody’s written GOOD next to the last one. You can’t tell who. It’s just a pencil.'); }
    else { s.cut('works', DELL, 'floor.board', { look: 'floor.note', keep: true }); s.see(g(w, 'ride') === 'voucher' ? 'IF WE KEEP YOU, WE CARRY YOU. G. MARROW. Nobody’s wiped it. There’s a clean edge all the way around where they’ve wiped everything else.' : chalked(w, 4).over ? `${chalked(w, 4).over} That’s Gus’s writing. It slopes. Nobody’s had the heart to wipe it.` : 'RAFFLE. That’s all it’s said for four years. Nobody can remember what the prize was.'); }
  }, undefined, { say: 'Get to work', on: trade(w) === 'stores' ? 'floor.stores' : 'floor.machine' });
  s.fade('black', 2); w.story.next = 'dell2';
};

/** Every night since. */
const onePaid = (s: Scene) => { if (s.world.story.choices.seat) s.say(TOLLY, 'One paid.').say(DELL, 'It’s been four *years*, Tolly.'); };
/** Nobody else at that gate has asked her a question all morning. It makes him nine minutes late. */
function asks(s: Scene, mine: boolean) {
  used(s, 'ask', true, 9);
  if (mine) s.say(DELL, 'Who else got one?', { to: THEA }).say(THEA, 'There’s a piano tuner’s hammer. A lamp. A cat, which isn’t hers.').rest(.8).say(THEA, 'There’s one on the toaster that says SORRY. I can’t tell if that’s to somebody or if it’s about the toaster.');
  else s.say(DELL, 'How many’s that?', { to: THEA }).say(THEA, 'You’re the ninth.').say(DELL, 'Who else?').say(THEA, 'The cook. Two people called Penn. A man who wouldn’t say what he wanted.').rest(1).say(THEA, 'Mr. Vane asked if there was anything with nothing on it.');
  s.world.town.tell({ k: 'late', who: DELL, minutes: 9, why: 'He stopped to talk to Thea Marrow.' }); s.world.town.tell({ k: 'feel', who: THEA, about: DELL, warmth: 12, trust: 8 });
}

/** The four of them with what they play, waiting for somebody to count. And playing: everybody at once, till they're told. */
const waiting = (s: Scene, [june, bix, cass, osric]: readonly [string, string, string, string], thea = '') => {
  s.put(JUNE, june, { act: 'singRest', gaze: `p:${DELL}` }).put(BIX, bix, { act: 'clarinetRest', gaze: `p:${DELL}` }).put(CASS, cass, { stance: 'sit', act: 'brushesRest', gaze: `p:${DELL}` }).put(OSRIC, osric, { stance: 'sit', act: 'tubaRest', gaze: `p:${DELL}` });
  if (thea) s.put(THEA, thea, { stance: 'sit', gaze: `p:${DELL}` }); return s.thing('clarinet', `p:${BIX}`, 'played').thing('case', `p:${CASS}`, 'played').thing('tuba', `p:${OSRIC}`, 'played');
};
const playing = (s: Scene, thea = false) => { s.does(OSRIC, 'tuba', { loop: true }).does(CASS, 'brushes', { loop: true }).does(BIX, 'clarinet', { loop: true }).does(JUNE, 'sing', { loop: true }); return thea ? s.does(THEA, 'pianoLeft', { loop: true }) : s; };
const resting = (s: Scene) => s.does(OSRIC, 'tubaRest', { loop: true }).does(CASS, 'brushesRest', { loop: true }).does(BIX, 'clarinetRest', { loop: true }).does(JUNE, 'singRest', { loop: true });

// ================================================================ The letter
export const dell2: Script = function* (s) {
  const w = s.world, way = String(g(w, 'bay')), words = String(g(w, 'words') ?? 'find'), key = w.story.keepsakes.key?.holder === DELL, kitName = hasDrum(w) ? 'spinner' : 'crate';
  yield* s.live(LETTER + 11 * 60); lived(s, DELL); porch(s);
  s.moor('ferry', 'west').set('hangarInside', { year: 9, bays: workingBays(w, way === 'sell' ? 0 : 3), four: 'band', lamps: 'day', ...chalked(w, 9) }).set('floor.clock', { fast: g(w, 'clock') ? 4 : 0 });
  s.cut('works', DELL, 'bay4.drummer', { t: LETTER + 12 * 60, look: `p:${JUNE}`, stance: 'sit', title: 'Saturday', sub: 'Five summers on', weather: 'fair' });
  // A half circle, and whoever is at the drum can see everybody's face. That's what it's for.
  const circle = () => waiting(s, ['bay4.mike', 'bay4.reed', 'bay4.case', 'bay4.tuba']).thing('unslung', `p:${OSRIC}`, 'worn').thing('drumkit', 'bay4.drum', kitName); circle();
  s.see('Bay Four, from behind a drum. A sofa somebody floated over. Four people with instruments. Above their heads there’s the catwalk, and the office window, where the bosses used to stand and look down at you.');
  s.say(JUNE, 'Again, but as if you like us.', { to: DELL });
  const call = w.story.arg.song as number[] | undefined, { p } = yield* s.ask('count', [{ id: 'play', say: 'Count them in', on: 'bay4.drum', how: 'drum', play: 'drum', with: { kit: kitName, ...(call ? { call } : {}) } }], { self: 'play' });
  const song = strikes(p, call ?? [0, 34, 52, 104, 138]); w.story.arg.song = song;
  s.hear('drum', undefined, { at: 'bay4.drum', beats: song }).music('band', 5).rest(1.2); playing(s).see('They come in on top of it, one at a time, and it’s a tune.').rest(9).say(BIX, 'What’s the hole for?', { to: DELL }).say(DELL, 'It isn’t a hole. It’s a wait.'); if (w.story.flags['b.wait']) s.say(BIX, 'Where’d you get it?').say(DELL, 'Off a bird.'); s.say(OSRIC, 'I like the wait. I get to breathe.');
  const back = inclined(s, 'answer', { id: 'back', say: 'Knock back', on: 'bay4.drum', how: 'answer', cost: 1 }); let polite = false;
  s.music(null); resting(s).hear('knock', back.length ? 'Somebody knocks on the big door.' : 'Somebody knocks on the big door, and then comes in without waiting, because he’s got a key too.', { at: 'floor.door', beats: [0, 40] });
  if (back.length && (yield* s.ask('door', [...back, { id: 'let', say: 'Let whoever it is come in', on: 'bay4.drum', how: 'wait' }], { self: 'let' })).a === 'back') {
    polite = true; used(s, 'answer', true, 1); put(s, 'middle'); s.hear('drumRim', undefined, { at: 'bay4.drum', beats: [0, 40] }).rest(1.2).put(LINUS, 'floor.door', { gaze: `p:${DELL}` }).say(LINUS, 'May I come in?', { via: 'far' }).say(DELL, 'You own it.').say(LINUS, 'I know I do. May I come in?', { via: 'far' });
    s.put(LINUS, 'bay4.corner', { gaze: `p:${DELL}` }).go(LINUS, 'bay4.caller', { gait: 'stroll', gaze: `p:${DELL}`, meanwhile: true }).say(BIX, 'I had it. I just had the middle bit.', { to: DELL }).say(DELL, 'What was it?').rest(.8).say(BIX, 'It’s gone.').go(LINUS, 'bay4.caller', { gait: 'stroll', gaze: `p:${DELL}` }); w.town.tell({ k: 'feel', who: LINUS, about: DELL, trust: 14, warmth: 10 }); w.town.tell({ k: 'feel', who: DELL, about: LINUS, strain: -8 });
  } else s.rest(1.6).hear('step', undefined, { at: 'floor.goods', beats: [0, 62, 128, 190, 255] }).put(LINUS, 'bay4.corner', { gaze: `p:${DELL}` }).go(LINUS, 'bay4.caller', { gait: 'stroll', gaze: `p:${DELL}` });
  s.say(LINUS, polite ? 'I’m sorry to do this on a Saturday.' : 'Don’t get up.', { to: DELL }).thing('letter', `p:${LINUS}`).see('Linus Vane’s seventy-five. He’s got a letter and he’s holding it by the edges.');
  s.say(LINUS, way === 'crew' ? 'It’s the island planes. All three of them, stripped to the ribs. Two years’ work for twelve people. They need Four back.' : way === 'sell' ? 'Corvin’s put windows in the rest of it. He’s done waiting for this end.' : way === 'shut' ? 'Corvin Astley wants to put a window in it. He’s offered a year’s rent on the other three.' : 'There’s a man who’ll take it for boats. He’d pay for the roof.');
  s.say(DELL, 'When?').say(LINUS, 'The end of the month.').rest(1);
  s.say(DELL, words === 'yours' ? 'She said it was mine. She stood by the scrap and said it. *It’s yours to learn in.*' : words === 'find' ? 'She said it’d be mine. When it opened. She stood by the scrap and said it.' : 'She said it’d be mine. One day. Everybody knows she did.');
  s.say(LINUS, 'I was at the window. What she said was, *when it opens*. I’d swear to it.').say(DELL, 'You’d swear to a tin.').rest(.8).see('He looks as though he’s going to say something about that, and then he folds the letter in half.');
  s.say(LINUS, 'I’ll come down at six. You can tell me then. I’d like it to be you that says.').go(LINUS, 'bay4.corner', { gait: 'stroll' }).out(LINUS);
  s.say(JUNE, 'What tin?').say(DELL, 'Ferry tokens. There used to be one each. Then there was a note on it, in his writing. One a job. I walked home around by the rail bridge, the winter I was twenty-two. Fourteen miles.');

  // An afternoon, and three things you could find out with it.
  const did = new Set<string>();
  const room = () => { s.cut('works', DELL, 'bay4.drummer', { look: `p:${JUNE}`, stance: 'sit' }); circle(); };
  while (did.size < 3 && s.t < LETTER + 17 * 60 + 30) {
    if (did.size) room();
    const { a } = yield* s.ask('round', ([
      { id: 'band', say: 'Play it till it’s right', on: 'bay4.drum', how: 'drum', cost: 110, aside: 'June’s got an idea about where.' },
      { id: 'mom', say: 'Go home for lunch', on: 'floor.door', how: 'walk', walk: true, cost: 110, aside: 'Your mother’s made the fish.' },
      { id: 'chest', say: 'Go through the tea chests in the office', on: 'office.stairs', how: 'walk', walk: true, cost: 110, aside: 'Nine years of paper. It’s hot up there.' },
      { id: 'hollis', say: 'Ask Hollis what she said', on: 'floor.rack', how: 'walk', walk: true, cost: 110, aside: 'He’ll have it to the nearest word.' },
      ...inclined(s, 'ask', { id: 'who', say: 'Ask Linus who else is waiting for it', on: 'office.stairs', how: 'walk', walk: true, cost: 110 }),
      { id: 'six', say: 'Wait for six', on: 'bay4.sofa', how: 'sit' },
    ] as Act[]).filter(x => !did.has(x.id)), { self: () => did.has('band') ? 'six' : 'band' });
    if (a === 'six') break; did.add(a);
    if (a === 'band') {
      const r = yield* s.ask('again', [{ id: 'play', say: 'Play', on: 'bay4.drum', how: 'drum', play: 'drum', with: { kit: kitName, call: song } }], { self: 'play' }); w.story.arg.song = strikes(r.p, song); s.hear('drum', undefined, { at: 'bay4.drum', beats: w.story.arg.song as number[] }).music('band', 5).rest(1.2); playing(s).rest(8).music(null); resting(s);
      s.say(JUNE, 'You know the spit? In the middle?').say(DELL, 'PLEASE LET ME DRIVE.').say(JUNE, 'There’s a tide in July when it’s dry for two hours. I want to play on it.');
      // Some people hear a quiet as room to go on. June has spent ten years hearing it as Bix's mother.
      const wait = inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: `p:${JUNE}`, how: 'wait', cost: 2 });
      if (wait.length && (yield* s.ask('idea', [...wait, { id: 'who', say: 'Ask her who to', on: `p:${JUNE}`, how: 'talk' }], { self: 'who' })).a === 'wait') { used(s, 'quiet', false, 2); put(s, 'hush'); s.rest(2.8).say(JUNE, 'All right. It was only an idea.', { to: DELL }).say(DELL, 'I didn’t say anything.').say(JUNE, 'No.'); w.town.tell({ k: 'feel', who: JUNE, about: DELL, strain: 12, warmth: -6 }); continue; }
      s.say(CASS, 'Who to?').say(JUNE, 'Everybody. Both sides.').say(BIX, 'Plugged into what?'); put(s, 'idea');
    } else if (a === 'mom') {
      s.cut('rise', DELL, 'dell.table', { look: `p:${LORETTA}`, stance: 'sit' }).put(LORETTA, 'dell.stove', { act: 'stir', gaze: `p:${DELL}` }).see('Your mother’s kitchen. She’s got a plate over your plate.');
      s.say(DELL, 'Linus wants Four back.', { to: LORETTA }).say(LORETTA, 'Linus Vane paid for the boat.').say(DELL, 'What boat?').say(LORETTA, 'All of them. The year they couldn’t. He came to the clinic for his heart, and he told me so I’d stop him getting up. He said, I’ve got to buy the tokens.').rest(1.4).see('You’ve got a forkful of fish halfway.').say(LORETTA, 'He said don’t tell your boy. So that’s eleven years I’ve not told you.'); learn(s, 'tokens');
    } else if (a === 'chest') {
      s.cut('works', DELL, 'office.top', { look: 'office.chest' }).thing('ledger', 'office.chest', 'open').me({ mark: 'office.atChest', look: 'office.chest' }).see('Eleven tea chests. In the ninth, a green ledger. Wages, rivets, rent. And every Friday, very small and very neat: L.V., TOKENS. Then a sum. Then no receipt.').rest(1);
      s.think('One a job. That’s what he could afford.'); learn(s, 'tokens');
      if (g(w, 'hands') === 'dell') s.see('Folded into the back of it there’s an old work order. Three signatures, and a pencil ring. Next to the ring, very small: D.Q.');
      s.thing('ledger', 'me');
    } else if (a === 'who') {
      // Whoever they are this time, they're real, and they've been waiting.
      const flats = way === 'sell', list: Pid[] = []; for (let i = 0; i < 3; i++) { const x = somebody(w, 'four.' + i, flats ? v => v.age >= 25 && v.household.length >= 4 && v.home!.rooms <= 3 : v => !v.job && v.age >= 19 && v.age <= 58, list); if (x) list.push(x); }
      s.cut('works', DELL, 'office.top', { look: `p:${LINUS}` }).put(LINUS, 'office.linus', { stance: 'sit', act: 'write', at: 'office.envelopes', gaze: `p:${DELL}` }).thing('names', 'office.paper').me({ mark: 'office.desk0', look: `p:${LINUS}` }); used(s, 'ask', list.length > 0, 110); s.say(DELL, 'Who else is waiting for it?', { to: LINUS }).rest(1).say(LINUS, 'Nobody’s asked me that.').me({ look: 'office.paper' });
      s.say(LINUS, flats ? 'It’s who’d get a flat. Corvin made it. He’s put them in order of buckets.' : 'It’s who’d get a start. If Four paid its way.').think(list.length ? `Twelve names. ${list.map(x => { const v = w.town.person(x)!; return `${v.first} ${v.last}`; }).join('. ')}. I know that last one. I didn’t know that.` : 'Twelve names.'); w.story.arg.four = list;
    } else {
      s.put(HOLLIS, 'floor.byRack', { act: 'read', at: 'floor.rack', gaze: null }).me({ mark: 'floor.orders', look: `p:${HOLLIS}` }).say(DELL, 'You were there. What did she say to me?', { to: HOLLIS }).say(HOLLIS, 'I was at the machine.');
      s.say(HOLLIS, words === 'no' ? 'You came in after and kicked the trash can. That’s not what a man does who’s been told yes.' : words === 'yours' ? 'You came in after and drummed on my order rack. I had to ask you to stop. I’d say she told you yes.' : 'You came in after and asked me how long a year was.').rest(.8);
      s.say(HOLLIS, 'He couldn’t have heard the end of it. That window sticks. You have to put your shoulder to it.'); learn(s, 'window');
    }
  }

  // Six. He has to stop on every third step.
  const known = told(w, DELL, 'tokens'), window = told(w, DELL, 'window');
  s.cut('works', DELL, 'bay4.drummer', { t: LETTER + 18 * 60, look: 'bay4.gate', stance: 'sit' }).thing('drumkit', 'bay4.drum', kitName).hear('step', 'Feet on the office stairs. One step at a time, and a rest on every third.', { at: 'stairs.foot', beats: [0, 95, 190, 400, 495, 590] }).put(LINUS, 'bay4.corner', { gaze: `p:${DELL}` }).go(LINUS, 'bay4.facing', { gait: 'stroll', gaze: `p:${DELL}` }).see('Linus comes around the end of the wall with his hand flat on it.');
  s.say(LINUS, 'Well?', { to: DELL });
  let about = '', sat = false, counted = false;
  for (;;) { const r = yield* s.ask('linus', [
    ...(known || sat ? [{ id: 'thank', say: 'Ask him about the tokens', on: `p:${LINUS}`, how: 'talk', weigh: true, aside: 'Fourteen miles, and he’d been paying for everybody else.' } as Act] : []),
    ...(window ? [{ id: 'heard', say: 'Tell him about the window', on: `p:${LINUS}`, how: 'talk', weigh: true, aside: 'He heard half of it. That’s not the same as lying.' } as Act] : []),
    { id: 'tin', say: 'Tell him about the rail bridge', on: `p:${LINUS}`, how: 'talk', weigh: true, aside: 'Fourteen miles. In March.' },
    { id: 'nothing', say: 'Leave it', on: 'bay4.drum', how: 'wait', weigh: true, aside: 'It’s a long time ago.' },
    ...(sat ? [] : inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: `p:${LINUS}`, how: 'wait', cost: 16 })),
  ], { self: () => known ? 'thank' : 'tin', knew: [...did].map(x => 'd2.' + x), touches: ['trust', 'linus'] });
    about = r.a; if (about !== 'wait') break; sat = true; used(s, 'quiet', true, 16); s.rest(3).go(LINUS, 'bay4.tuba', { gait: 'stroll', stance: 'sit', gaze: `p:${DELL}` }).rest(1.6);
    if (known) s.say(LINUS, did.has('mom') ? 'You’ve been talking to Loretta.' : 'You’ve been in the tea chests.', { to: DELL }).say(DELL, 'I have.').say(LINUS, 'I wondered why nobody was shouting.');
    else { s.say(LINUS, 'I bought them, you know. The tokens.', { to: DELL }).rest(2).say(LINUS, 'I’d run out by the June. So I wrote the note.').rest(1.4).say(LINUS, 'I’ve told your mother. I found that wasn’t the same.'); learn(s, 'tokens'); }
    s.hear('bell', 'That was the ten past.', { at: 'pier.end', beats: w.story.bell.length ? w.story.bell : TAPS, gain: .3 }).say(LINUS, 'That was my boat.').say(DELL, 'It was mine.');
  }
  put(s, 'linus', about);
  if (about === 'thank') { s.say(DELL, 'You bought the tokens.').rest(1.6).say(LINUS, sat && !known ? 'I’ve just said so.' : 'Loretta said she wouldn’t.').say(DELL, 'I’ve been telling people for eleven years that you were a—').say(LINUS, 'I know. It got back.').say(DELL, 'Why didn’t you *say*?').rest(1).say(LINUS, 'It would have sounded as if I wanted something.'); w.town.tell({ k: 'feel', who: DELL, about: LINUS, trust: 40, warmth: 30, strain: -40 }); w.town.tell({ k: 'feel', who: LINUS, about: DELL, trust: 20, warmth: 30 }); }
  else if (about === 'heard') { s.say(DELL, 'You shut the window. She hadn’t finished.').rest(1.2).say(LINUS, 'It was cold.').say(LINUS, 'What was the rest of it?').say(DELL, words === 'yours' ? 'That it was mine to learn in.' : words === 'find' ? 'Come and find me.' : 'She said not to wait on it.').rest(1).say(LINUS, words === 'no' ? 'Then we’ve both been wrong for nine years. That’s nearly the same as agreeing.' : 'I’ve told it the other way to a good many people.'); w.town.tell({ k: 'feel', who: DELL, about: LINUS, trust: 20, strain: -20 }); w.town.tell({ k: 'feel', who: LINUS, about: DELL, trust: 16, warmth: 10 }); }
  else if (about === 'tin') { s.say(DELL, 'I walked home around the rail bridge. Fourteen miles. Because of your tin.').rest(1.8).say(LINUS, known ? 'I’m sorry about that. I’d run out by March.' : 'I’m sorry about that.').see(known ? 'He doesn’t say what he’d run out of. He watches to see if you know.' : 'That’s all he says. He says it as if there’s more of it and he’s decided not to.'); w.town.tell({ k: 'feel', who: DELL, about: LINUS, strain: 12 }); w.town.tell({ k: 'feel', who: LINUS, about: DELL, warmth: -4, strain: 10 }); }
  else s.rest(1.4).say(LINUS, 'It’s very tidy in here, for a band.');
  const forgiven = about === 'thank' || about === 'heard'; put(s, 'forgiven', forgiven);

  s.say(LINUS, way === 'sell' ? 'I can ask him. I can’t tell him.' : 'So. Four.');
  const four = (w.story.arg.four as Pid[] | undefined) ?? []; let deal = '';
  for (;;) { const r = yield* s.ask('deal', [
    { id: 'share', say: '“Days for the works. Nights for us.”', on: 'bay4.drum', how: 'signal', weigh: true, aside: counted ? 'Nobody. You, a bit, every night at seven.' : 'Everything off the floor by seven. Every day. For ever.' },
    { id: 'hold', say: key ? '“I’ve got the key.”' : '“You’ll have to carry us out.”', on: key ? 'me.pocket' : 'bay4.drum', how: 'hold', weigh: true, aside: counted ? way === 'crew' || four.length ? 'Twelve. He’s got it written down.' : 'One. He’s standing there.' : four.length ? `${s.name(four[four.length - 1])}’s on that list.` : way === 'crew' ? 'It’s twelve people’s work for two years.' : 'He hasn’t got the legs to carry anybody.' },
    { id: 'give', say: key ? 'Give him the key' : '“All right.”', on: `p:${LINUS}`, how: 'give', weigh: true, aside: counted ? 'Five, and a sofa.' : d(w, 'idea') ? 'There’s a place in the middle of the river that nobody owns.' : 'There’s always somebody’s kitchen.' },
    ...(counted ? [] : inclined(s, 'tally', { id: 'count', say: 'Count who gets left', on: 'bay4.sofa', how: 'count', cost: 5 })),
  ], { self: 'share', knew: [...did].map(x => 'd2.' + x), touches: ['bay4', 'works', 'band'] });
    deal = r.a; if (deal !== 'count') break; counted = true; used(s, 'tally', true, 5); s.say(LINUS, 'What are you counting?', { to: DELL }).say(DELL, 'I don’t know yet.');
  }
  put(s, 'deal', deal); const because = roots(w, DELL, 'dell2/deal', deal);
  if (deal === 'share') { s.say(LINUS, 'Who’ll see it’s swept?').say(DELL, 'Me.').say(LINUS, forgiven ? 'Then I’ll hold the letter till it’s swept.' : 'I’ll put that in the minutes.').does(LINUS, 'write').see('He writes it down. DAYS. NIGHTS. He draws a line between them with the edge of an envelope.'); w.town.tell({ k: 'works', set: { bays: 4 }, by: LINUS, because }); s.set('hangarInside', { four: 'band' }); }
  else if (deal === 'hold') { s.say(DELL, key ? 'I’ve got the key, Linus.' : 'You’ll have to carry us out.').rest(1.2).say(LINUS, forgiven ? 'So you have. I’ll tell them I couldn’t find it.' : 'Yes. I was afraid that was what she gave it to you for.'); if (way === 'crew') { s.say(LINUS, 'Kit’ll be the one who has to turn them down. I’d tell him yourself.'); w.town.tell({ k: 'feel', who: KIT, about: DELL, trust: -14, strain: 16 }); } }
  else { if (key) { s.thing('key', `p:${LINUS}`).hear('token', undefined, { gain: .5 }); hand(w, 'key', LINUS, 'Dell gave it back.'); } s.see(key ? 'The tape’s still on it. He holds it so that the name shows.' : 'He nods for a bit longer than he needs to.').say(LINUS, 'It’ll go on the nail. In case.'); w.town.tell({ k: 'works', set: { bays: way === 'crew' ? 4 : 3 }, by: LINUS, because }); }
  s.world.story.flags['g.four'] = deal === 'share' ? 'band' : deal === 'hold' ? 'club' : way === 'crew' ? 'busy' : 'flats';
  // Even when skipping lines, let Linus clear the narrow aisle first.
  s.go(LINUS, 'bay4.corner', { gait: 'stroll', meanwhile: true }).rest(3.4, 2.6).me({ mark: 'bay4.work0', look: 'bay4.drum' }).out(LINUS);
  yield* linger(s, 'Six summers go by', [
    { id: 'stool', say: 'Play it once with nobody there', on: 'bay4.drum', how: 'sit', cost: 6 }, { id: 'taps', say: 'Knock on the wall', on: 'bay4.craft', how: 'knock', cost: 1 },
  ], x => { if (x === 'stool') s.me({ mark: 'bay4.drummer', stance: 'sit', look: 'floor.door' }).hear('drum', 'It’s a big empty shed. Everything you hit comes back a bit later, from the doors.', { at: 'bay4.drum', beats: w.story.arg.song as number[] }).rest(1.4).hear('drum', undefined, { at: 'floor.door', beats: w.story.arg.song as number[], gain: .3 }); else s.hear('knock', undefined, { at: 'bay4.craft', beats: TAPS }).rest(2).think('Then you go around and look.'); }, undefined, { say: 'Lock up', on: 'bay4.lock' });
  s.fade('black', 2); w.story.next = 'dell3';
};

// ================================================================ Low water
export const dell3: Script = function* (s) {
  const w = s.world, forgiven = d(w, 'forgiven') === true, kitName = hasDrum(w) ? 'spinner' : 'crate', song = (w.story.arg.song as number[] | undefined) ?? [0, 34, 52, 104, 138], theaPlays = g(w, 'house') === 'keep', dry = LOWTIDE + 20 * 60 + 5;
  yield* s.live(LOWTIDE + 19 * 60 + 50); lived(s, DELL);
  // The concert is on the sand. Four still belongs to whoever got it
  // six summers ago. On a direct start the property record stands alone.
  const four = g(w, 'four');
  porch(s).set('hangarInside', {
    year: 15, bays: workingBays(w, worksOpen(w) ? 3 : 0),
    ...(typeof four === 'string' ? { four } : {}), ...chalked(w, 15),
  });
  s.ride('ferry', dry - 14, dry, 'east').set('spit', { height: 1, concert: true }).cut('ferry', DELL, 'ferry.wing', { t: dry - 6, look: 'ferry.ahead', on: 'ferry', title: 'Low water', sub: 'Six summers on', weather: 'fair' });
  s.put(NELL, 'ferry.nell', { stance: 'helm', gaze: 'ferry.ahead' }).put(JUNE, 'ferry.first', { gaze: 'ferry.ahead' }).put(OSRIC, 'ferry.seat4', { stance: 'sit' }).put(BIX, 'ferry.seat3', { stance: 'sit' }).put(CASS, 'ferry.seat5', { stance: 'sit' }).thing('tuba', `p:${OSRIC}`).thing('drumkit', 'ferry.deck', kitName);
  const isle = island(w); s.say(NELL, `There she is.${isle ? ` ${isle}.` : ''}`, { to: DELL }).see('Out in the middle of the Cut there’s forty yards of sand that wasn’t there at supper. A heron’s standing on it. It looks at the boat, and at the tuba, and leaves.');
  s.say(DELL, 'How long have we got?').say(NELL, 'It’s dry till ten to ten. I’ll be back at ten to ten.').say(DELL, 'What if we’re not finished?').say(NELL, 'Then you’ll be the first band I’ve ever had to *steer around*.');
  yield* s.ask('off', [{ id: 'off', say: 'Get your boots off', on: 'me', how: 'leave' }], { self: 'off' });
  s.cut('spit', DELL, 'spit.edge', { t: dry + 6, look: 'spit.stage', stance: 'stand', weather: 'fair' });
  const back = LOWTIDE + 21 * 60 + 44;
  s.set('concert', { yard: 206, town: 205, apart: !forgiven, start: dry + 25, back });
  for (const p of [JUNE, BIX, CASS, OSRIC, ...(theaPlays ? [THEA] : [])]) s.thing('bare' + p, `p:${p}`, 'worn');
  waiting(s, ['spit.mike', 'spit.b', 'spit.c', 'spit.o'], theaPlays ? 'spit.piano' : ''); if (theaPlays) s.thing('piano', 'spit.piano'); s.thing('drumkit', 'spit.drum', kitName).moor('ferry', 'east');
  s.hear('gull', undefined, { gain: .3 }).see('Sand with the ripples still in it. On both banks they’ve come down with lamps. You can see them all along the rail, and all along the pier. Nobody’s near enough to have a face. June’s stood a lamp either side of the drum.');
  // Somebody came out on foot before the boat did, and has not asked anybody. It's there to be seen from the first minute.
  const child = somebody(w, 'spit', v => v.age >= 7 && v.age <= 10 && SPOTS[v.home!.spot].bank === 'town');
  s.thing('lamp1', 'spit.lamp1', 'lit').thing('lamp2', 'spit.lamp2', 'lit'); if (child) { put(s, 'child', child); s.put(child, 'spit.far', { stance: 'crouch', act: 'sand', gaze: null }).thing('lamp0', 'spit.lamp0', 'lit').see('There’s a third one a long way down, by the sign that says SOFT.'); }
  s.rest(2.4).me({ mark: 'spit.side', look: `p:${JUNE}` });
  if (d(w, 'hush')) s.say(JUNE, 'I asked you about this six years ago, and you looked at your sticks.', { to: DELL }).say(DELL, 'I was thinking.').say(JUNE, 'It looked like a no.');
  if (forgiven) s.put(LINUS, 'spit.chair', { stance: 'sit', act: 'write' }).say(LINUS, 'Four hundred and eleven. I make it four hundred and eleven. We should have charged.', { to: DELL }); else s.see('On the yard side there’s one lamp a long way along from the others. That’ll be Linus.');
  if (theaPlays) s.say(THEA, 'I only do the left.', { to: DELL }).say(DELL, 'That’s all right. We’ve all got one half of something.');
  const seen = new Set<string>();
  while (seen.size < 2) {
    const { a } = yield* s.ask('before', ([
      { id: 'yell', say: 'Shout something at the yard', on: 'spit.west', how: 'talk', cost: 3 },
      { id: 'pim', say: 'See who’s rowing out', on: 'spit.east', how: 'look', cost: 5 },
      { id: 'sand', say: 'Stand in the exact middle', on: 'spit.stage', how: 'walk', cost: 2 },
      ...(child ? [{ id: 'lamp', say: 'See whose lamp that is', on: `p:${child}`, how: 'walk', walk: true, cost: 8 } as Act] : []),
      { id: 'sit', say: 'Sit down at the drum', on: 'spit.drum', how: 'sit', walk: true },
    ] as Act[]).filter(x => !seen.has(x.id)), { self: 'sit' });
    if (a === 'sit') break; seen.add(a);
    if (a === 'yell') s.me({ look: 'spit.west' }).say(DELL, 'HELLO THE YARD.').rest(1.4).say(DELL, 'HELLO THE YARD.', { via: 'far' }).say(BIX, 'Who’s that?').say(DELL, 'That’s me. That’s how long I take.');
    else if (a === 'pim') s.set('concert', { row: true }).put(PIM, 'row.oars', { stance: 'sit', act: 'haul' }).see('It’s a rowing boat with a young woman in it, going very straight. She’s got a notebook in her teeth.').me({ look: `p:${PIM}` }).say(PIM, 'I’m counting how many came from each side.', { to: DELL, via: 'far' }).say(DELL, 'Who’s winning?').say(PIM, 'It isn’t a race. It’s two hundred and six to two hundred and five.', { via: 'far' });
    else if (a === 'lamp') {
      put(s, 'warned'); s.me({ mark: 'spit.near', look: `p:${child}` }).looks(child, `p:${DELL}`).say(DELL, 'What are you doing?', { to: child }).say(child, 'I’m digging to the yard.').say(DELL, 'How far have you got?').say(child, 'It keeps filling in.').rest(.8).say(DELL, 'When that boat shouts, you come. All right?').say(child, 'Which boat?').say(DELL, 'The one that’s shouting.').me({ mark: 'spit.side', look: `p:${JUNE}` });
    }
    else s.me({ mark: 'spit.middle', look: 'spit.east' }).say(DELL, 'If you clap on the pier, they hear it late at the yard.').me({ look: 'spit.west' }).say(DELL, 'If you clap at the yard, they hear it late on the pier.').say(JUNE, 'And here?').say(DELL, 'Here it’s now.');
  }
  s.until(dry + 25).me({ mark: 'spit.drummer', stance: 'sit', look: 'spit.band' }).see('There’s no plug. There’s no amplifier. There’s five of you, some sand, and a river with people down both sides of it.').say(JUNE, 'They’ll never hear us.', { to: DELL }).say(DELL, 'They don’t have to. They only have to hear *me*.');
  // Cass looks to June, Bix watches the brushes, and Osric leans over
  // the mouthpiece to see the sticks come down.
  s.looks(CASS, `p:${JUNE}`).looks(BIX, `p:${CASS}`).looks(OSRIC, 'spit.drum').rest(.86, .55);
  let held = false;
  const callAct: Act = { id: 'call', say: 'Two quick, and wait for it', on: 'spit.drum', how: 'drum', play: 'drum', with: { kit: kitName, echo: 142 } };
  let one = yield* s.ask('call', [callAct, ...inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: 'spit.east', how: 'wait', cost: 14 })], { self: 'call' });
  if (one.a === 'wait') {
    held = true; used(s, 'quiet', true, 14); s.rest(2.4).see('The yard stops talking first. Then the landing does. It goes along the rail from one end to the other, like somebody pulling a sheet up.').rest(2.4).hear('cough', 'Four hundred people, and one cough. You can’t tell which side it’s on.', { at: 'spit.west', gain: .25 }).rest(1.8);
    one = yield* s.ask('call', [callAct], { self: 'call' });
  }
  const called = strikes(one.p, TAPS); s.hear('drum', undefined, { at: 'spit.drum', beats: called, gain: 1.2 }).me({ look: 'spit.west' }).rest(1.4).hear('clap', 'From the yard, a second and a half late, four hundred hands. Then from the landing, on top of it, exactly.', { at: 'spit.west', beats: called, gain: .8 }).hear('clap', undefined, { at: 'spit.east', beats: called, gain: .8 }).me({ look: 'spit.east' });
  s.looks(BIX, 'spit.east').looks(CASS, 'spit.west').rest(1.3);
  s.looks(OSRIC, `p:${DELL}`).rest(.7).say(OSRIC, 'So that’s what the wait’s for.').say(DELL, 'That isn’t a wait. That’s it coming back.');
  s.looks(CASS, `p:${DELL}`).looks(BIX, `p:${DELL}`);
  const reply = inclined(s, 'answer', { id: 'back', say: 'Answer them', on: 'spit.drum', how: 'answer', cost: 9 });
  if (reply.length && (yield* s.ask('reply', [...reply, { id: 'on', say: 'Nod to June', on: `p:${JUNE}`, how: 'signal' }], { self: 'on' })).a === 'back') {
    held = true; used(s, 'answer', true, 9); s.hear('drum', undefined, { at: 'spit.drum', beats: called, gain: 1.2 }).rest(1.4).hear('clap', 'It comes back. So you do it again, and it comes back again.', { at: 'spit.west', beats: called, gain: .8 }).hear('clap', undefined, { at: 'spit.east', beats: called, gain: .8 }).rest(1);
    s.hear('clap', 'Then the landing sends you one you never gave them.', { at: 'spit.east', beats: [0, 24, 48, 100, 170], gain: .8 }).rest(.8).hear('drum', undefined, { at: 'spit.drum', beats: [0, 24, 48, 100, 170], gain: 1.1 }).say(JUNE, 'We did come out here with a *song*.', { to: DELL });
  }
  const two = yield* s.ask('song', [{ id: 'play', say: 'Play', on: 'spit.drum', how: 'drum', play: 'drum', with: { kit: kitName, call: song, echo: 142 } }], { self: 'play' });
  w.story.arg.song = strikes(two.p, song); s.music('band', theaPlays ? 5 : 4).hear('drum', undefined, { at: 'spit.drum', beats: w.story.arg.song as number[] }).me({ look: 'spit.band' }).rest(.5); playing(s, theaPlays).rest(8);
  if (d(w, 'middle')) s.say(BIX, 'There was a middle bit, once.', { to: JUNE }).say(JUNE, 'Don’t.');
  // Turn at the usual angle of view. Pick out the lights only when they
  // come into the picture. Keep the length of the verse on each bank.
  s.set('concert', { swing: 'yard' }).me({ look: 'spit.west' }).rest(.3).me({ look: 'spit.yardLights' }).rest(1.1);
  s.me({ look: 'spit.band' }).rest(.3);
  s.set('concert', { swing: 'both' }).me({ look: 'spit.east' }).rest(.3).me({ look: 'spit.townLights' }).rest(2.1);
  s.see('You can see it go. The lamps on the yard side start to swing, and then a bit after that the lamps on the town side, and then for one whole verse they’re together, and you’re in the middle of it with sand in your ears.').me({ look: 'spit.band' }).rest(6);
  if (forgiven) s.does(LINUS, 'clap', { loop: true }).me({ look: `p:${LINUS}` }).see('Linus Vane is clapping on the wrong beat with his whole heart.').rest(3);
  s.music(null).set('concert', { swing: 'quiet', held }); resting(s).until(back).see('June’s hem is wet. So are your feet. Along the edge of the sand the Soonest’s coming up slow with all her lamps on.').say(NELL, 'TEN TO TEN.', { via: 'far' }).say(JUNE, 'One more?', { to: DELL });
  // It's nearly dark, five people are talking about a tuba, and somebody small is a long way from the boat.
  const warned = d(w, 'warned') === true, ends: Act[] = [
    { id: 'more', say: 'One more', on: 'spit.drum', how: 'drum', weigh: true, aside: 'It’s only up to your ankles.', ...(held ? { off: 'It’s up to your knees. You spent that one waiting.' } : {}) },
    { id: 'boat', say: 'Get the tuba onto the boat', on: `p:${OSRIC}`, how: 'carry', weigh: true, aside: 'It isn’t your tuba.' },
  ];
  let end = '', heard = false, found = warned ? 'warned' : '';
  for (;;) {
    const r = yield* s.ask('end', [...ends, ...(child && !heard ? [...inclined(s, 'listen', { id: 'feet', say: 'Listen for somebody running', on: 'spit.lamp0', how: 'listen', cost: 1 }), ...inclined(s, 'tally', { id: 'count', say: 'Count who gets left', on: 'spit.lamp0', how: 'count', cost: 4 })] : [])], { self: held ? 'boat' : 'more', touches: ['band'] });
    end = r.a; if (end !== 'feet' && end !== 'count') break; heard = true; used(s, end === 'feet' ? 'listen' : 'tally', !warned, end === 'feet' ? 1 : 4);
    if (warned) { s.go(child, 'spit.kid', { gait: 'run' }).hear('splash', 'Small feet, coming this way.', { at: 'spit.lamp0', beats: [0, 30, 60, 92, 122], gain: .45 }).say(child, 'It was *that* boat.', { to: DELL }); continue; }
    if (end === 'feet') {
      s.does(child, 'idle').hear('splash', 'Small quick splashing. It’s going the wrong way.', { at: 'spit.lamp0', beats: [0, 30, 61, 95, 128], gain: .45 });
      yield* s.ask('wade', [{ id: 'fetch', say: 'Go after it', on: `p:${child}`, how: 'walk', walk: true }], { self: 'fetch' });
      s.me({ mark: 'spit.near', look: `p:${child}` }).say(DELL, 'Where are you going?', { to: child }).say(child, 'I’ve lost a shoe.').say(DELL, 'Which one?').say(child, 'The other one.').rest(.8).say(DELL, 'Get on my back.').thing('lamp0', 'me', 'lit').out(child).set('concert', { finish: true }).me({ mark: 'spit.edge', look: 'spit.west' }).say(NELL, 'Is that everybody?', { via: 'far' }).say(DELL, 'It is now.'); found = 'me'; end = 'child'; break;
    }
    s.think('We brought two lamps. That’s three.').say(DELL, 'WHOSE IS THAT?').rest(1.6).say(child, 'MINE.', { via: 'far' }).say(DELL, 'BRING IT HERE.').say(child, 'I’M NOT FINISHED.', { via: 'far' }).rest(1).go(child, 'spit.kid', { gait: 'walk' }).thing('lamp0', `p:${child}`, 'lit').say(OSRIC, 'There’s a fish in my tuba.', { to: DELL }).say(DELL, 'Is it all right?').say(OSRIC, 'It’s doing better than the tuba.').set('concert', { finish: true }); found = 'lamp'; end = 'count'; break;
  }
  put(s, 'end', end);
  if (end === 'more') { s.set('concert', { swing: 'both', finish: true }).music('band', theaPlays ? 5 : 4).rest(.6); playing(s, theaPlays).see('So you play one more, sitting in the river. The drum’s floating a little. It’s gone up nearly to a B flat.').rest(5); hand(w, 'spinner', DELL, 'It floated.', 'The spinner'); }
  else if (end === 'boat') { s.me({ mark: 'spit.edge', act: 'carry' }).say(OSRIC, 'Mind the bell.', { to: DELL }).see('You hand it up to Tolly like a baby. When you look around there isn’t any sand. Everyone’s standing in the river up to their shins, laughing, holding their shoes.').set('concert', { finish: true }); }
  if (child) {
    if (!found) { found = 'pim'; s.me({ look: 'spit.lamp0' }).set('concert', { fetch: true }).put(PIM, 'row.oars', { stance: 'sit', act: 'haul', gaze: `p:${child}` }).say(NELL, 'There’s a lamp still out there.', { via: 'far' }).say(PIM, 'I’ve got it.', { via: 'far' }).rest(1.4).think('I never saw a lamp.'); }
    put(s, 'found', found); const by = found === 'pim' ? PIM : DELL;
    w.town.tell({ k: 'remember', who: child, with: by, tone: found === 'pim' ? 60 : 92, note: found === 'pim' ? 'Pim rowed out for me when the tide came in.' : found === 'me' ? 'Dell came back for me when the tide came in.' : found === 'lamp' ? 'Dell counted the lamps.' : 'Dell told me which boat.' });
  }
  if (g(w, 'four') === undefined) w.story.flags['g.four'] = 'busy';
  put(s, 'done'); const l = w.story.lives[w.story.lives.length - 1]; l.to = s.t; l.end = 'stayed'; w.town.tell({ k: 'remember', who: DELL, with: JUNE, tone: 100, note: 'We played on the spit and both sides heard it.' });
  s.fade('under', 6); w.story.next = 'under';
};
