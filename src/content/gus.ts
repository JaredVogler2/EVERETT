// Gus Marrow. Seventy-one, half an aircraft works, the left hand of a piano.
// Three days: the morning after, a payday, and a Sunday.
import { at, clockText } from '../core/clock.ts';
import { castId, type Pid } from '../core/cast.ts';
import { DELL, evening, GUS, HOLLIS, JO, KIT, LINUS, NELL, PIM, WREN } from '../core/evening.ts';
import { KNOCK, spoken, strikes } from '../core/rhythm.ts';
import type { Act, Part, Scene, Script } from '../core/scene.ts';
import { hand, type World } from '../core/world.ts';
import { MAIL_PLANE } from '../core/works/start.ts';
import { cameOf } from './came.ts';
import { how } from './folk.ts';
import { inclined, used } from './habits.ts';
import { march } from './march.ts';
import { somebody } from './runner.ts';
import { chalked, learn, numbers, roots, say, settle, told, who, workingBays } from './tell.ts';

const FINCH = who('finch'), THEA = who('thea'), FERRIS = who('ferris'), MAGS = who('mags'), CORVIN = who('corvin'), HOB = who('hob'), TOLLY = who('tolly'), LORETTA = who('loretta');
export const TOKEN_TIN = 'Gus filled it. On the card, in her hand, TAKE ONE IF YOU’RE SHORT.';
export const SATURDAY = at(0, 287), PAYDAY = at(1, 320), SUNDAY = at(4, 123);
const SKIP = { one: 'Thirteen months go by', two: 'Three springs go by' };
const get = (w: World, k: string) => w.story.flags['g.' + k];
const put = (s: Scene, k: string, v: number | string | boolean = true) => { s.world.story.flags['g.' + k] = v; };
/** Whoever did not get across. If the evening has never been played, it still happened. */
export const sleptAtYard = (w: World): Pid => { const c = w.story.choices, e = w.story.evening ?? evening({ pilot: c.pilot ?? 'sail', runner: c.runner ?? 'keep', driver: c.driver ?? 'leave' }, numbers(w)); return e.stayed[0] ?? (e.crossed === KIT ? JO : KIT); };
const lived = (s: Scene, who: Pid) => { const l = s.world.story.lives; if (l[l.length - 1]?.who !== who || l[l.length - 1]?.to !== undefined) l.push({ who, from: s.t, scenes: [], deeds: [] }); l[l.length - 1].scenes.push(s.tag); };
const deed = (s: Scene, d: string) => { const l = s.world.story.lives; l[l.length - 1]?.deeds.push(d); };
export { lived, deed };
/** Two quick, a long wait, one more: good, good, and then the next one. */
const TAPS = [...KNOCK];

// ================================================================ Saturday
export const gus1: Script = function* (s) {
  const w = s.world, story = w.story, slept = sleptAtYard(w), kit = slept === KIT, dell = slept === DELL, late = story.evening?.late ?? false, them = s.name(slept), him = kit || dell;
  for (const g of cameOf(w)) { yield* s.live(g.t); for (const c of g.tell) w.town.tell(c); }
  // They may already have seen Wren's shift eighteen years from here.
  const start = SATURDAY + 7 * 60 + 20;
  yield* s.live(start); w.t = start; settle(w); lived(s, GUS);
  s.moor('ferry', 'east').moor('launch', 'west').set('hangarInside', { year: 0, bays: 3, four: 'shut', lamps: 'low', note: 'raffle', over: '' }).set('floor.clock', { fast: 0 });
  s.cut('works', GUS, 'bay4.gate', { t: SATURDAY + 7 * 60 + 24, look: 'bay4.lock', title: 'Saturday', sub: 'The next morning', weather: 'fog' });
  s.see('A padlock the size of your fist, furred with salt, on a steel gate at the back of a dark shed. A brass key. It’s so cold that neither of them wants to know the other.');
  yield* s.ask('lock', [
    { id: 'breathe', say: 'Breathe on the key', on: 'bay4.lock', how: 'turn', cost: 1 },
    { id: 'lean', say: 'Lean on it', on: 'bay4.lock', how: 'turn', cost: 1 },
  ], { self: 'breathe' });
  s.me({ act: 'turn', at: 'bay4.lock' }).hear('latch', 'It gives, all at once.', { at: 'bay4.lock' }).hear('doorIron', undefined, { at: 'bay4.gate' }).set('hangarInside', { four: 'idle' });
  s.me({ mark: 'bay4.work0', look: 'bay4.craft' }).see('Bay Four. The island plane, one float on and one float off, like a man who’s lost a shoe.');
  s.say(GUS, 'Morning, you.');
  if (kit) s.hear('copier', 'Upstairs, the copier. It’s half past seven on a Saturday.', { at: 'office.copier', gain: .5 });
  else if (dell) s.hear('drumRim', 'Upstairs, somebody’s tapping on something. It’s very steady. It sounds as though it’s been going all night.', { at: 'office.chairs', beats: [0, 42, 63, 104, 146, 188, 209, 250], gain: .4 });
  else s.hear('soft', 'Upstairs, somebody’s snoring like a bilge pump.', { at: 'office.chairs', gain: .5 });

  const seen = new Set<string>(); let warned = false;
  while (seen.size < 2) {
    const { a } = yield* s.ask('early', ([
      { id: 'hooks', say: 'Look at the coat hooks', on: 'floor.coats', how: 'look', cost: 1 },
      ...inclined(s, 'listen', { id: 'feet', say: 'Listen for somebody', on: 'office.stairs', how: 'listen', cost: 2 }),
      { id: 'up', say: 'Go up and see', on: 'office.stairs', how: 'walk', walk: true },
    ] as Act[]).filter(x => !seen.has(x.id)), { self: 'up' });
    if (a === 'up') break; seen.add(a);
    if (a === 'feet') {
      // Whoever's up there gets a moment to be somebody who wasn't asleep. She never finds out what they were doing with it.
      warned = true; s.me({ mark: 'stairs.foot', look: 'office.top' }); used(s, 'listen', true, 2);
      if (dell) s.hear('drumRim', 'The tapping stops. Then there’s one more, as if it couldn’t help it.', { at: 'office.chairs', beats: [0, 42, 180], gain: .4 }).rest(1.2);
      else s.hear('step', kit ? 'Socks. Eleven steps one way, and a stop. Eleven steps back.' : 'The snoring stops. One boot. A hop. One boot.', { at: 'office.top', beats: kit ? [0, 48, 96, 144, 192, 240, 288, 420, 468, 516] : [0, 74, 148], gain: .4 }).rest(1.2);
      s.hear('chair', 'The third stair squeals. You let it.', { at: 'office.stairs' }).rest(1.6); break;
    } else {
      s.me({ mark: 'floor.coats', look: 'floor.coats' }).see('Fourteen hooks and no coats. There’s one ferry token on the floor underneath, and it’s been trodden on.');
      s.me({ look: 'floor.clock' }).think('One token. There were two of them on that job.');
    }
  }

  // The office.
  const near = kit ? 'office.byCopier' : 'office.bySleeper';
  s.me({ mark: 'office.top', look: kit ? 'office.copier' : 'office.chairs' }).hear('step', undefined, { at: 'office.stairs', beats: [0, 60, 120, 180] });
  if (dell) {
    s.put(DELL, 'office.chairs', { stance: 'sit', ...(warned ? { gaze: `p:${GUS}` } : { act: 'drum', gaze: 'office.lamp' }) }).see(warned ? 'Dell Quarles, from stores, on the middle one of three chairs. He’s holding a pencil in each hand as if somebody’s just passed them to him.' : 'Dell Quarles, from stores, on the middle one of three chairs. He’s got a pencil in each hand, and he’s playing the chair on either side. He doesn’t take his eyes off the lamp.');
    s.say(DELL, 'It never went blue.', { to: GUS }).me({ mark: near, look: `p:${DELL}` }).say(GUS, 'Good morning, Dell.').say(DELL, 'I looked at eight, and ten, and two. Then I kept looking.').say(GUS, 'You’re *stores*.').say(DELL, 'I’m resin. Since last night.');
  } else if (warned && kit) {
    s.put(KIT, 'office.copy', { act: 'hide', gaze: `p:${GUS}` }).see('Kit’s standing very straight in front of the copier with both hands behind his back. The green light’s just going down.');
    s.say(KIT, 'I was just going.', { to: GUS }).me({ mark: near, look: `p:${KIT}` }).say(GUS, 'You’ve got no shoes on.'); hand(w, 'hands', KIT, 'He made it on the office copier one morning. He never said whose paper it was.', 'The hands book');
  } else if (warned) {
    s.put(JO, 'office.chairs', { stance: 'sit', gaze: `p:${GUS}` }).see('Jo Amadi, bolt upright on the middle one of three chairs, with one boot on.').say(JO, 'I wasn’t asleep.', { to: GUS }).me({ mark: near, look: `p:${JO}` }).say(GUS, 'No.').say(JO, 'I was trying out the chairs.');
  } else if (kit) {
    s.put(KIT, 'office.copy', { act: 'press', at: 'office.copier' }).see('Kit has both hands flat on the glass. A green light goes by underneath them. He turns them over and does the backs.');
    s.me({ mark: near, look: `p:${KIT}` }).say(GUS, 'I’m not going to ask.', { to: KIT }).say(KIT, 'It’s for a book.').say(GUS, 'I said I wasn’t going to.').say(KIT, 'I’ll pay for the paper.');
    hand(w, 'hands', KIT, 'He made it on the office copier at half past seven in the morning.', 'The hands book');
  } else {
    s.put(JO, 'office.chairs', { stance: 'lie', act: 'sleep' }).see('Jo Amadi, asleep across three chairs, with every coat in the building on top of her. One boot’s still on.');
    s.me({ mark: near, look: `p:${JO}` }).say(GUS, 'Jo.', { to: JO }).say(JO, 'It’s supposed to go *around* the piano.', { to: GUS }).say(GUS, 'I’m sure it is.').put(JO, 'office.chairs', { stance: 'sit' });
  }
  s.thing('coat', 'office.coats').see(dell ? 'There’s a pile of coats on the floor. He’s folded them. All fourteen. The top one says GUS on the pocket.' : kit ? 'On the floor there’s a bed made out of coats. The top one says GUS on the pocket.' : 'The one on top says GUS on the pocket.');
  const what = () => {
    if (dell) s.say(DELL, 'There were two of them, and there was one place. So I got off.', { to: GUS }).say(GUS, 'That makes two people and one ticket.').say(DELL, 'Tolly did it on his fingers.').say(GUS, 'What did he do it *for*? There’s a tin.').say(DELL, 'It’s one a job, now. Since the summer.');
    else if (late) s.say(slept, 'Nell held it for us. Four minutes. There was one place.').say(GUS, 'And?').say(slept, 'And we had one token.');
    else s.say(slept, 'The boat went at ten past.').say(GUS, 'It always goes at ten past.').say(slept, 'We got there at fourteen. So there was the launch, only we had one token.');
    if (!dell) s.say(GUS, 'One? Between two of you?').say(slept, 'It’s one a job now. Since the summer.');
    s.say(GUS, 'Who says?').say(slept, 'There’s a note on the tin.').say(GUS, 'Whose writing?').rest(.8).say(slept, 'It’s very neat.');
    learn(s, 'token'); s.think('Linus.');
  };
  const did = new Set<string>(); let count = false, easy = false;
  if (warned) { s.say(slept, 'You stood on that stair on purpose.', { to: GUS }).say(GUS, 'It’s a loud stair.').rest(1).say(slept, dell ? 'I didn’t sleep. I want that written down.' : 'I slept here, Gus.'); what(); did.add('ask'); }
  else s.say(GUS, 'Did you sleep here?').say(slept, dell ? 'No. I didn’t like to.' : kit ? 'Not so you’d notice.' : 'I had a lovely time. That chair’s got a bolt in it.');
  while (did.size < 2) {
    const { a } = yield* s.ask('sleeper', ([
      { id: 'ask', say: 'Ask what happened', on: `p:${slept}`, how: 'talk', cost: 2 },
      ...(dell ? [{ id: 'band', say: 'Ask if he wasn’t playing last night', on: `p:${slept}`, how: 'talk', cost: 2 } as Act] : []),
      { id: 'kettle', say: 'Put the kettle on', on: 'office.kettle', how: 'put', cost: 3, walk: true },
      { id: 'coat', say: 'Pick up your coat', on: 'office.coats', how: 'walk', walk: true, cost: 1 },
      ...inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: `p:${slept}`, how: 'wait', cost: 2 }),
      ...inclined(s, 'tally', { id: 'count', say: 'Ask how many times', on: `p:${slept}`, how: 'count', cost: 2 }),
      { id: 'on', say: 'Go and find the chalk', on: 'office.stairs', how: 'walk' },
    ] as Act[]).filter(x => !did.has(x.id) && (x.id !== 'on' || did.has('ask'))), { self: 'ask' });
    if (a === 'on') break; did.add(a);
    if (a === 'ask') what();
    else if (a === 'band') {
      const seven = w.story.arg.seven as number[] | undefined; s.say(GUS, 'Don’t you play on Fridays?', { to: DELL });
      if (!seven?.length) s.say(DELL, 'They’ve got a machine.').say(GUS, 'Is it any good?').say(DELL, 'You can’t hear it from here. That’s the best thing about it.');
      else { s.say(DELL, 'I did play.').say(GUS, 'Where?').say(DELL, 'On the pier.').rest(1.2); if (w.story.flags['evening.lamp'] === true) s.say(DELL, 'Somebody put a light on and off, over there. Right on the beat.').say(GUS, 'Who?').say(DELL, 'I don’t know. They were good.'); else s.say(GUS, 'How was it?').say(DELL, 'It was a bit quiet.'); }
    } else if (a === 'wait') {
      easy = true; used(s, 'quiet', true, 2); s.rest(2.6);
      if (dell) s.say(DELL, 'It’ll have been fine. The machine.', { to: GUS }).rest(1.8).say(DELL, 'Nobody’ll have noticed.');
      else if (kit) s.say(KIT, 'Wren’ll have done the voices herself.', { to: GUS }).rest(1.8).say(KIT, 'She does me better than I do.');
      else s.say(JO, 'I told Pim I’d be there for her robot.', { to: GUS }).rest(1.8).say(JO, 'She won’t say anything. She’ll have written it down.');
      w.town.tell({ k: 'feel', who: slept, about: GUS, warmth: 8, trust: 4 });
    } else if (a === 'count') {
      count = true; used(s, 'tally', true, 2); s.say(GUS, 'How many times is that?', { to: slept });
      if (dell) s.say(DELL, 'Me? That’s my first.').rest(1.2).say(DELL, 'Everybody else, eleven. I do the tokens.');
      else s.say(slept, 'This year?').rest(1).say(slept, 'Me, or everybody?').say(GUS, 'Everybody.').rest(1.2).say(slept, 'Eleven. That’s only the ones I know about.');
    } else if (a === 'kettle') {
      s.me({ mark: 'office.byKettle', look: 'office.kettle', act: 'put', at: 'office.kettle' }).hear('kettle', undefined, { at: 'office.kettle' }).me({ mark: near, look: `p:${slept}` });
      s.say(slept, 'You’ve only got the one mug.').say(GUS, 'I’ve got a jar.').say(slept, dell ? 'I know. I washed it. At about three.' : kit ? `Wren’ll be up. She gets up with the ${late ? 'gulls' : 'spoons'}.` : 'Pim’ll be cross with me. She does it by being polite.');
    } else {
      s.me({ mark: 'office.byCoats', look: 'office.coats', act: 'take', at: 'office.coats' }).thing('coat', `p:${slept}`, 'worn').me({ mark: near, look: `p:${slept}` }).say(slept, dell ? 'I was only folding it.' : 'Sorry. It was the warm one.').say(GUS, dell ? 'Put it on. I’ve got a cardigan.' : 'Keep it on. I’ve got a cardigan.').say(slept, 'It’s got your name on it.').say(GUS, 'Then you’ll know whose it is.');
      hand(w, 'coat', 'floor', 'It went back on the hook, and after that it was anybody’s.', 'The coat that says GUS'); put(s, 'coat');
    }
  }

  // Kept past the last boat.
  const { a: ride } = yield* s.ask('ride', [
    { id: 'voucher', say: 'Write it on the board downstairs', on: 'office.stairs', how: 'leave', weigh: true, aside: `“If we keep you, we carry you.” ${count ? 'That’d be eleven nights, this year.' : 'Linus will want to know what that costs.'}` },
    { id: 'promise', say: 'Say it won’t happen again', on: `p:${slept}`, how: 'talk', weigh: true, aside: 'You’d mean it.' },
    { id: 'none', say: `Give ${him ? 'him' : 'her'} the token out of your own pocket`, on: 'me.pocket', how: 'give', weigh: true, aside: count ? 'That’s one of the eleven.' : 'That’s today fixed.' },
  ], { self: 'none', knew: ['somebody slept here', ...(told(w, GUS, 'token') ? ['one token a job'] : []), ...(count ? ['eleven times this year'] : [])], touches: ['ride', 'trust', 'works'] });
  put(s, 'ride', ride); w.town.tell({ k: 'works', set: { ride: ride as 'voucher' | 'promise' | 'none' }, by: GUS, because: roots(w, GUS, 'gus1/ride', ride) });
  if (ride === 'voucher') {
    s.fade('black', .8).cut('works', GUS, 'floor.board', { look: 'floor.note', keep: true }).fade('clear', .8).me({ mark: 'floor.atNote', look: 'floor.note', act: 'write', at: 'floor.note' }).hear('pencil', undefined, { at: 'floor.note' }).set('hangarInside', chalked(w, 0)).me({ mark: 'floor.board', look: 'floor.note' }).see('IF WE KEEP YOU, WE CARRY YOU. G. MARROW.').rest(2.4);
    s.put(slept, 'floor.timeside', { gaze: 'floor.note' }).say(slept, 'Does Linus know?').say(GUS, 'He can read.').say(slept, 'Can I wipe off the bit about the raffle?').say(GUS, 'Leave the raffle.');
    w.town.tell({ k: 'feel', who: slept, about: GUS, trust: 18, warmth: 10 });
  } else if (ride === 'promise') {
    s.say(GUS, 'That won’t happen again.', { to: slept }).see(`${them} nods, the way you’d nod at a weather forecast.`).say(slept, dell ? 'It’s all right, boss.' : 'It’s all right, Gus.').say(GUS, 'It isn’t, though.');
    const r = w.town.tell({ k: 'promise', from: GUS, to: slept, what: 'nobody gets left on the wrong side again', due: at(1, 286) }); if (r.ok && r.id) put(s, 'vow', r.id); w.town.tell({ k: 'feel', who: slept, about: GUS, trust: 6, warmth: 8 });
  } else {
    s.thing('token', `p:${slept}`).hear('token').say(slept, 'That’s yours.').say(GUS, 'I’ll swim.').say(slept, 'You’re seventy-one.').say(GUS, 'I’ll swim slowly.');
    w.town.tell({ k: 'feel', who: slept, about: GUS, trust: 4, warmth: 14 });
  }

  yield* thePaper(s, slept, easy);
  yield* theSpinner(s);
  yield* theNoonBoat(s, slept, late);
  yield* theLeftHand(s);
  yield* thePorch(s);
};

function theClock(s: Scene) {
  s.me({ mark: 'floor.underClock', look: 'floor.clock', act: 'turn', at: 'floor.clock' }).set('floor.clock', { fast: 4 }).hear('tick', undefined, { at: 'floor.clock' }); put(s, 'clock');
  s.go(HOLLIS, 'floor.timeside', { gaze: 'floor.clock' }).say(HOLLIS, 'That was right.', { to: GUS }).say(GUS, 'It’s still right. It’s just right sooner.');
}

/** One sheet of paper, three signatures, and not enough people. */
function* thePaper(s: Scene, slept: Pid, easy: boolean) {
  // If it was Dell upstairs then the two who know how are both at home. One of them would come back, if you asked.
  const w = s.world, dell = slept === DELL, hand1 = dell ? KIT : slept, kit = hand1 === KIT, name = s.name(hand1); let gone = false, rings = false, kept = false;
  s.cut('works', GUS, 'floor.orders', { t: SATURDAY + 8 * 60 + 5, look: 'floor.rack' });
  s.set('hangarInside', { lamps: 'day' }).put(HOLLIS, 'floor.byRack', { act: 'read', at: 'floor.rack', gaze: null }).put(DELL, 'stores.hand', { act: 'drum', at: 'stores.sticks' }); if (!dell) s.put(slept, 'floor.morning', { act: 'drink', gaze: `p:${GUS}` });
  s.hear('doorIron', undefined, { at: 'floor.door' }).hear('drumRim', 'From behind the stores hatch. Tap. Tap-tap. Tap.', { at: 'stores.sticks', beats: [0, 42, 63, 104], gain: .6 });
  s.say(HOLLIS, 'Island plane.', { to: GUS }).say(GUS, 'Good morning, Hollis.').say(HOLLIS, 'Forty houses out there, and the mail’s been going by rowboat since June. One float to skin and she’s off my floor.');
  for (;;) {
    const { a } = yield* s.ask('paper', [{ id: 'take', say: 'Take the paper around yourself', on: 'floor.rack', how: 'carry', cost: 2 }, ...(gone ? [] : inclined(s, 'ask', { id: 'who', say: 'Ask who else is waiting', on: `p:${HOLLIS}`, how: 'talk', cost: 12 }))], { self: 'take' });
    if (a === 'take') break;
    // Whoever rows it is somebody real, and it costs a quarter of an hour to hear about them. The ten past eight doesn't wait for that.
    const v = w.town.person(somebody(w, 'mail', x => x.age >= 15 && x.age <= 17)), h = v ? how(v) : null; gone = true; used(s, 'ask', !!v, 12);
    if (!v || !h) { s.say(GUS, 'Who’s rowing it?', { to: HOLLIS }).say(HOLLIS, 'Whoever’s got a boat.'); continue; }
    put(s, 'rower', v.id); s.say(GUS, 'Who’s rowing it?', { to: HOLLIS }).say(HOLLIS, `${v.first} ${v.last}. ${say(v.age).replace(/^./, x => x.toUpperCase())}.`).say(GUS, 'Every day?').say(HOLLIS, 'Not Sundays.').rest(.8).say(GUS, `What ${h.many ? 'do' : 'does'} ${h.s} say about it?`).say(HOLLIS, `Nothing. That’s how you can tell.`);
    s.say(GUS, 'Put a one on it.').does(HOLLIS, 'write', { at: 'floor.rack' }).hear('pencil', undefined, { at: 'floor.rack' }); w.town.tell({ k: 'works', set: { first: MAIL_PLANE }, by: GUS });
    if (!dell) s.go(slept, 'floor.door', { gait: 'hurry', gaze: 'floor.door' }).say(slept, 'That’s my ten past, Gus.', { via: 'far' }).out(slept);
  }
  s.thing('workOrder', 'me', 'three').see('One sheet. Three lines at the bottom for three people to sign. The last one has a pencil ring around it.');
  s.me({ mark: 'floor.stores', look: `p:${DELL}` }).does(DELL, 'idle').looks(DELL, `p:${GUS}`);
  s.say(DELL, dell ? 'I’m stores again. You want it in three or in four?' : 'Morning, boss. You want it in three or in four?').say(GUS, 'I want it in rivets.').say(DELL, 'Rivets I’ve got.').does(DELL, 'write', { at: 'floor.stores' }).say(DELL, 'What I haven’t got is anybody to hold the other side.');
  s.say(GUS, 'Who’s meant to?').say(DELL, 'Marsh. He left in August.').say(GUS, 'Nobody told me.').say(DELL, 'He did a card and everything.');
  const He = kit ? 'He' : 'She'; let a = '';
  for (;;) {
    const r = yield* s.ask('hands', [
      dell ? { id: 'stay', say: 'Call Kit, and ask him to come back over', on: 'office.phone', how: 'leave', weigh: true, aside: 'He’s only just got there.', ...(gone ? { off: 'It’s seventeen minutes past. He’d never make the 8:25.' } : {}) }
        : { id: 'stay', say: `Ask ${name} to stay till noon`, on: gone ? 'floor.door' : `p:${slept}`, how: gone ? 'look' : 'talk', weigh: true, aside: rings ? `${He}’s got ${kit ? 'his' : 'her'} coat on.` : easy ? `${He} hasn’t looked at the clock once.` : `${He}’s looked at the clock twice.`, ...(gone ? { off: `${He}’s on the ten past eight.` } : {}) },
      { id: 'dell', say: 'Show Dell how', on: `p:${DELL}`, how: 'signal', weigh: true, aside: `He’s only stores. ${dell ? 'He’s been up all night.' : 'It’ll take all morning.'}${rings ? ' Then there’d be two of you.' : ''}` },
      { id: 'me', say: 'Hold it yourself', on: 'me.hands', how: 'hold', weigh: true, aside: 'Your hands know how. They don’t always do it.' },
      ...(rings ? [] : inclined(s, 'hands', { id: 'rings', say: 'Look who’s in the pencil rings', on: 'floor.rack', how: 'read', cost: 4 })),
    ], { self: gone ? 'dell' : 'stay', knew: ['one skilled person on the floor', 'the island plane', ...(rings ? ['one name in every ring'] : [])], touches: ['works', 'training', 'trust'] });
    a = r.a; if (a !== 'rings') break; rings = true;
    s.me({ look: 'floor.rack' }); used(s, 'hands', true, 4); s.hear('page', undefined, { at: 'floor.rack' }).think('Eleven sheets. There’s a pencil ring on every one, and it’s the same name in all of them.');
    s.say(GUS, 'What happens if you get a cold?', { to: HOLLIS }).say(HOLLIS, 'I don’t get colds.'); if (!gone && !dell) s.looks(slept, 'floor.clock');
  }
  put(s, 'hands', a);
  const other = a === 'dell' ? DELL : hand1;
  if (a === 'stay' && dell) {
    s.me({ mark: 'office.gus', look: 'office.phone', act: 'take', at: 'office.phone' }).say(GUS, 'Could you give me till noon?', { to: KIT }).rest(1.4).say(KIT, 'Course I can.', { via: 'phone' }).say(WREN, 'Course you can *what*?', { via: 'phone' }).rest(.8).say(KIT, 'I’ll be on the 8:25.', { via: 'phone' });
    w.town.tell({ k: 'feel', who: KIT, about: GUS, strain: 18, trust: -8 });
  } else if (a === 'stay') { s.say(GUS, 'Could you give me till noon?', { to: slept }).rest(.9).say(slept, 'Course I can.').see(kit ? 'He puts the mug down. In the back pocket of his overalls there’s a roll of warm paper.' : 'She puts the mug down and goes to find her other boot.'); w.town.tell({ k: 'feel', who: slept, about: GUS, strain: rings ? 16 : easy ? 4 : 12, trust: easy ? 0 : -5 }); }
  else if (a === 'dell') { s.say(GUS, 'Come around this side of the counter.', { to: DELL }).say(DELL, 'I’m not allowed around that side.').say(HOLLIS, 'He isn’t.').say(GUS, 'I own half the counter.'); if (!dell) s.out(slept); w.town.tell({ k: 'works', set: { training: rings ? 4 : 3 }, by: GUS, because: roots(w, GUS, 'gus1/hands', a) }); }
  else if (gone || dell) s.say(DELL, 'Who’s going to hold the—', { to: GUS }).say(GUS, 'I was holding the other side before you were born.');
  else s.say(GUS, `Go home, ${name}.`, { to: slept }).say(slept, 'Who’s going to hold the—').say(GUS, 'I was holding the other side before you were born.').out(slept);
  s.until(SATURDAY + 8 * 60 + 40);

  // Two people and a skin of metal between them.
  s.me({ mark: 'bay4.skin', look: 'bay4.rivets' }); if (a !== 'me') s.put(other, 'bay4.behind', { act: 'hold', at: 'bay4.far' }); else s.put(HOLLIS, 'bay4.behind', { act: 'hammer', at: 'bay4.far' });
  s.hear('hammer', undefined, { at: 'bay4.rivets', beats: [0, 9, 18, 27, 36, 45] }).see('You can’t see who’s on the other side of the metal. You can only knock.');
  if (a === 'dell') s.say(DELL, 'How do I tell you if it’s good?', { via: 'wall' }).say(GUS, 'Two taps, it’s good. Then wait. Then one, and that’s me asking for the next.');
  else s.think('Two for good. Then one, for the next.');
  const { p } = yield* s.ask('tap', [{ id: 'tap', say: 'Knock through the metal', on: 'bay4.rivets', how: 'knock', play: 'knock' }], { self: 'tap' });
  const mine = strikes(p); s.me({ act: 'knock', at: 'bay4.rivets' }).hear('knock', undefined, { at: 'bay4.rivets', beats: mine, gain: .9 }).rest(.6);
  if (a === 'dell') {
    s.hear('knock', `It comes back. ${spoken(TAPS)}. Then a little extra bit on the end.`, { at: 'bay4.rivets', beats: [...TAPS, 200, 211], gain: .7 }).say(GUS, 'What was that last part?').say(DELL, 'That’s just me.', { via: 'wall' });
    s.hear('hammer', undefined, { at: 'bay4.rivets', beats: [0, 9, 18, 27, 36, 45, 54] }).rest(.5).say(GUS, 'What do you do if nobody answers?').say(DELL, 'Shout?', { via: 'wall' }).say(GUS, 'Knock again. Then you go around and look.');
    learn(s, 'taps', DELL);
  } else s.hear('knock', `It comes back. ${spoken(TAPS)}.`, { at: 'bay4.rivets', beats: TAPS, gain: .7 }).hear('hammer', undefined, { at: 'bay4.rivets', beats: [0, 9, 18, 27, 36, 45, 54] });
  const back = inclined(s, 'answer', { id: 'back', say: a === 'dell' ? 'Do his extra bit back' : 'Knock again', on: 'bay4.rivets', how: 'answer', cost: 11 });
  if (back.length && (yield* s.ask('back', [...back, { id: 'on', say: 'Get on with the row', on: 'bay4.rivets', how: 'hold' }], { self: 'on' })).a === 'back') {
    kept = true; used(s, 'answer', a !== 'me', 11);
    if (a === 'dell') {
      s.hear('knock', undefined, { at: 'bay4.rivets', beats: [0, 11], gain: .9 }).rest(1.4).hear('knock', 'Nothing. Then all of it, twice as fast, with a new end on it.', { at: 'bay4.rivets', beats: [0, 17, 88, 100, 111, 122, 128], gain: .7 }).say(DELL, 'Nobody’s ever done it *back*.', { via: 'wall' });
      s.think('Eleven minutes, and not one rivet.'); w.town.tell({ k: 'feel', who: DELL, about: GUS, warmth: 14, trust: 6 });
    } else if (a === 'me') s.hear('knock', undefined, { at: 'bay4.rivets', beats: mine, gain: .9 }).rest(1).hear('knock', 'It comes back. It’s exactly what you did.', { at: 'bay4.rivets', beats: mine, gain: .7 }).say(HOLLIS, 'Are we doing this all day?', { via: 'wall' });
    else s.hear('knock', undefined, { at: 'bay4.rivets', beats: mine, gain: .9 }).rest(1).hear('knock', 'It comes back. It sounds tired.', { at: 'bay4.rivets', beats: TAPS, gain: .55 }).say(hand1, 'Is that a good one or are you just saying hello?', { via: 'wall' }).say(GUS, 'Hello.');
  }

  // Then somebody has to look at it.
  s.until(SATURDAY + (a === 'dell' ? 11 : 10) * 60 + 25).put(HOLLIS, 'bay4.thumb', { act: 'read', at: 'bay4.rivets' }).me({ mark: 'bay4.look', look: `p:${HOLLIS}` }); if (a !== 'me') s.put(other, 'bay4.left', { act: 'fold', gaze: `p:${HOLLIS}` });
  if (a === 'stay') { s.say(HOLLIS, 'That’s fine.').see(`He signs inside the pencil ring. ${name}’s already got ${kit ? 'his' : 'her'} coat on.`).go(hand1, 'floor.door', { gait: 'hurry' }); put(s, 'smile', 'none'); }
  else {
    s.see('Hollis goes along the row with his thumb. Forty-one rivets. He stops at the thirty-eighth.').say(HOLLIS, 'This one’s smiling.').say(HOLLIS, a === 'dell' ? 'Which of you did the smiler?' : 'That’s not like you, Gus.');
    const r = yield* s.ask('smile', a === 'dell' ? [
      { id: 'mine', say: 'Say it was you', on: `p:${HOLLIS}`, how: 'signal' }, { id: 'quiet', say: 'Say nothing', on: 'bay4.rivets', how: 'wait' },
    ] : [{ id: 'mine', say: 'Show him your hands', on: 'me.hands', how: 'give' }, { id: 'quiet', say: 'Drill it out and do it over', on: 'bay4.rivets', how: 'hold', cost: 20 }], { self: 'quiet' });
    put(s, 'smile', r.a);
    if (a === 'dell') {
      if (r.a === 'mine') s.say(GUS, 'Me.').say(HOLLIS, 'You don’t lean left.').rest(.7).looks(DELL, `p:${GUS}`).say(HOLLIS, 'Somebody drill it out.').see('He doesn’t sign. He looks at Dell for a bit, and goes to find his tea.');
      else { s.rest(1).say(DELL, 'That’s mine.').say(HOLLIS, 'Drill it out. Do it again. Then do it again.').see('It takes him three goes. Next to the ring, very small, Hollis writes two letters in pencil. D.Q.'); w.town.tell({ k: 'feel', who: DELL, about: HOLLIS, trust: 10 }); }
    } else if (r.a === 'mine') s.me({ look: 'me.hands' }).see('They’re doing it now. A small, quick shake, like something idling.').say(HOLLIS, 'How long?').say(GUS, 'Since the summer.').say(HOLLIS, 'I’ll do the small ones, then.').see('He says it to the rivet. It’s the kindest thing he’s said since he started here.');
    else s.say(HOLLIS, 'I’d have let it go, for you.').say(GUS, 'No, you wouldn’t.').say(HOLLIS, 'No.');
  }
  // Eleven minutes of knocking come out of something. Hollis is standing under the clock by then.
  if (!get(w, 'clock') && !kept) {
    s.go(HOLLIS, 'floor.timeside', { gaze: 'floor.clock', meanwhile: true }).me({ mark: 'floor.orders', look: 'floor.clock' });
    const r = yield* s.ask('clock', [
      { id: 'clock', say: 'Put the clock on four minutes', on: 'floor.clock', how: 'turn', cost: 2, aside: told(w, GUS, 'token') ? w.story.evening?.late ? 'That’s all the boat had to wait.' : 'That’s all they missed it by.' : 'Nobody in this town was ever early for a boat.' },
      { id: 'on', say: 'Go out to the scrap', on: 'floor.door', how: 'walk', walk: true },
    ], { self: 'on' });
    if (r.a === 'clock') theClock(s);
  }
}

function* theSpinner(s: Scene) {
  const w = s.world, taught = get(w, 'hands') === 'dell';
  s.cut('works', GUS, 'scrap.gus', { t: Math.max(s.t, SATURDAY + 11 * 60 + 30), look: 'scrap.rim', keep: true }).put(DELL, 'scrap.hand', { act: 'drum', at: 'scrap.rim' }).put(LINUS, 'office.sill', { gaze: 'scrap.rim' });
  s.thing('spinner', 'scrap.rim', 'dented').hear('drum', 'Dell’s wheeled the scrap out for Hob. He’s found out what one of the bits does.', { at: 'scrap.rim', beats: [0, 34, 52, 104, 138], gain: .9 });
  s.see('It’s the nose off a propeller, a big dented aluminum bowl. He’s got it balanced on three fingers.');
  s.say(DELL, 'Hear that? That’s a B flat.', { to: GUS }).say(GUS, 'It’s an A. It’s a flat A. We’ve already got one of those at the hall.');
  const { a } = yield* s.ask('spinner', [
    { id: 'dell', say: 'Tell him to take it home', on: `p:${DELL}`, how: 'give' },
    { id: 'hob', say: 'Tell him it’s four dollars at Hob’s', on: 'scrap.bin', how: 'signal' },
  ], { self: 'hob' });
  put(s, 'spinner', a);
  if (a === 'dell') { s.say(GUS, 'It’s scrap, Dell. Take it home before I charge you.').does(DELL, 'hide', { at: 'scrap.rim' }); hand(w, 'spinner', DELL, 'Gus said it was scrap and he could have it.', 'The spinner'); }
  else { s.say(GUS, 'It’s scrap, Dell. It’s four dollars at Hob’s.').say(DELL, 'It’s a *drum*.').say(GUS, 'Then it’s a four-dollar drum.').hear('drum', undefined, { at: 'scrap.bin', beats: [0], gain: .8 }); hand(w, 'spinner', HOB, 'It went in the Saturday load, for four dollars.', 'The spinner'); }
  s.rest(.8).looks(DELL, 'floor.door').say(DELL, taught ? 'If Bay Four ever opens. Properly. Would you want somebody in there who can do that?' : 'If Bay Four ever opens. Properly, I mean. Would you want somebody in there? To learn it?', { to: GUS });
  const { a: words } = yield* s.ask('words', [
    { id: 'yours', say: '“It’s yours to learn in.”', on: `p:${DELL}`, how: 'talk', weigh: true, aside: taught ? 'He got it in three goes.' : 'He hasn’t held a rivet gun.' },
    { id: 'find', say: '“When it opens, come and find me.”', on: `p:${DELL}`, how: 'talk', weigh: true, aside: 'It isn’t a no.' },
    { id: 'no', say: '“I wouldn’t wait on it.”', on: `p:${DELL}`, how: 'talk', weigh: true, aside: 'There’s one plane in there, and it isn’t paying.' },
  ], { self: 'find', knew: ['one plane in Bay Four', 'no money for a second'], touches: ['promise', 'training', 'trust'] });
  put(s, 'words', words); const said = { yours: 'It’s yours to learn in.', find: 'When it opens, come and find me.', no: 'I wouldn’t wait on it.' }[words]!;
  s.say(GUS, said, { to: DELL }).hear('doorWood', 'Up at the office, a window shuts.', { at: 'office.sill', gain: .6 }).out(LINUS);
  if (words === 'yours') s.say(DELL, 'Say that again?').say(GUS, 'You heard.').does(DELL, 'drum', { at: 'scrap.rim' });
  else if (words === 'find') s.say(DELL, 'I know where you live.').say(GUS, 'Everybody knows where I live.');
  else s.say(DELL, 'No. Fair enough.').see('He puts the barrow handles down, and picks them up again, and goes on standing there.');
  if (words !== 'no') w.town.tell({ k: 'promise', from: GUS, to: DELL, what: words === 'yours' ? 'Bay Four is his to learn in' : 'to give him a try when Bay Four opens', due: at(2, 0) });
  // Up at the window, the first half of a sentence is as good as a whole one.
  w.town.tell({ k: 'fact', subject: GUS, what: 'words.' + words, value: 1, seenBy: [DELL] }); learn(s, words === 'no' ? 'heardNo' : 'heardOpens', LINUS);
}

function* theNoonBoat(s: Scene, slept: Pid, late: boolean) {
  const w = s.world, name = s.name(slept);
  s.moor('ferry', 'west').cut('ferry', GUS, 'ferry.stoolSide', { t: SATURDAY + 12 * 60 + 5, look: 'ferry.ahead', on: 'ferry', weather: 'haze' }).put(NELL, 'ferry.nell', { stance: 'helm', gaze: 'ferry.ahead' }).put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' });
  s.ride('ferry', s.t + 1, s.t + 10, 'west').hear('bell', undefined, { at: 'ferry.bell', beats: w.story.bell.length ? w.story.bell : TAPS });
  s.say(NELL, 'You’re not meant to be up here.', { to: GUS }).say(GUS, 'I’m deaf. What?').say(NELL, 'I said mind the socks.');
  s.see('One sock, on the ledge by the wheel. Nobody’s moved it.').me({ mark: 'ferry.stool', stance: 'perch', look: `p:${NELL}` }).say(GUS, 'How did he get on?').say(NELL, w.story.evening?.ari ? 'He got there. He’s asleep with his boots on the pillow.' : 'He missed the bus. By about a leg.');
  s.rest(.8).say(NELL, late ? 'I was four minutes behind on the ten past.' : 'Quiet, last night. Ten past on the dot.');
  const { a } = yield* s.ask('nell', [
    { id: 'tell', say: slept === DELL ? 'Tell her who was in your office' : `Tell her where ${name} slept`, on: `p:${NELL}`, how: 'talk', cost: 1 },
    { id: 'wheel', say: 'Ask for a go of the wheel', on: 'ferry.wheel', how: 'talk', cost: 1 },
    { id: 'water', say: 'Watch the water', on: 'ferry.ahead', how: 'look', cost: 1 },
    ...inclined(s, 'listen', { id: 'feet', say: 'Listen for somebody running', on: 'ferry.stern', how: 'listen', cost: 1 }),
    ...inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: `p:${NELL}`, how: 'wait', cost: 1 }),
  ], { self: 'water' });
  put(s, 'nell', a);
  if (a === 'tell') {
    if (slept === DELL) {
      s.say(GUS, 'I’ve had Dell Quarles up in my office all night, looking at a lamp.', { to: NELL }).looks(NELL, 'ferry.clock').rest(1.4).say(NELL, 'He gave them his place.').say(GUS, 'He missed his band.');
      if ((w.story.arg.seven as number[] | undefined)?.length) s.say(NELL, 'No, he didn’t. I had the window open.').rest(1.2).say(NELL, 'Seven o’clock. I was tied up over there with the engine off, and somebody was drumming on your pier.'); else s.say(NELL, 'I know he did.');
    } else s.say(GUS, `${name} slept on my office floor.`, { to: NELL }).looks(NELL, 'ferry.clock').rest(1.4);
    if (slept === DELL) s.see('There’s an empty seat behind the wheelhouse. Nobody’s sat in it.');
    else if (late) s.say(NELL, 'I held it for them.').say(GUS, 'There were two of them and one token.').say(NELL, 'I’d have had them both for nothing. They only had to say.').say(GUS, 'They never say.');
    else s.say(NELL, 'What time did they get to the pier?').say(GUS, 'Fourteen minutes past.').say(NELL, 'So that’s who that was.').rest(.8).see('She takes a pencil stub from behind the clock and makes a mark in the margin of the chart. There are quite a few there already.');
    learn(s, 'leftBehind', NELL); w.town.tell({ k: 'fact', subject: slept, what: 'was left at the pier', value: 1, seenBy: [GUS] });
  } else if (a === 'wheel') {
    s.say(GUS, 'Can I have a turn?').looks(NELL, `p:${GUS}`).rest(.7).say(NELL, 'You can have the bit in the middle. There’s nothing in it.').go(NELL, 'ferry.wing', { gaze: 'ferry.ahead' }).me({ mark: 'ferry.nell', look: 'ferry.ahead', stance: 'helm' });
    yield* s.ask('steer', [{ id: 'steer', say: 'Take hold of it', on: 'ferry.wheel', how: 'steer', play: 'steer' }], { self: 'steer' });
    s.say(NELL, 'Mind the spit.').say(GUS, 'What’s it called?').say(NELL, 'It’s called PLEASE LET ME DRIVE.').say(GUS, 'That’s a good name.').say(NELL, 'It’s his. He was six.');
  }
  else if (a === 'feet') {
    used(s, 'listen', false, 1); s.hear('gull', 'A gull. The engine. No feet.', { at: 'ferry.stern', gain: .5 }).say(NELL, 'Have you left something?', { to: GUS }).say(GUS, 'I thought somebody might be running.').say(NELL, 'At *noon*?').rest(.7).say(NELL, 'At noon they stroll.');
  } else if (a === 'wait') {
    used(s, 'quiet', true, 1); s.me({ look: 'ferry.ahead' }).rest(3).looks(NELL, 'ferry.clock');
    if (late) s.say(NELL, 'Four minutes. I’ve been around it all night.', { to: GUS }).rest(1.8).say(NELL, 'It’s who had four minutes, and who didn’t.');
    else s.say(NELL, 'There was a light on the pier. When I was halfway.', { to: GUS }).rest(1.8).say(NELL, 'It was going up and down. The way they do if you’re running.').rest(1.2).say(NELL, 'I can’t turn around halfway.');
    w.town.tell({ k: 'feel', who: NELL, about: GUS, trust: 10, warmth: 8 });
  }
  else s.see('Under the haze, the spit’s just showing. A heron stands on the very end of it as if it had paid.');
  s.until(SATURDAY + 12 * 60 + 15);
}

/** The piano that will not stay in tune, and who gets shown how to ask it to. */
function* theLeftHand(s: Scene): Part {
  const w = s.world, shown = w.story.evening?.club ?? false;
  s.set('hall', { use: 'club' }).cut('hall', GUS, 'hall.pianoEnd', { t: SATURDAY + 13 * 60, look: `p:${PIM}` }).put(FINCH, 'hall.finch', { stance: 'sit', gaze: `p:${GUS}` }).put(PIM, 'hall.pim', { act: 'watch', gaze: 'hall.piano' });
  s.thing('robot', 'hall.robot', shown ? 'collar' : 'tape').hear('pianoNote', 'One note. It leans.', { at: 'hall.piano', force: .4 });
  s.see('Upright piano, lid off. A little cart on wheels has parked itself underneath and is pressing one key with a wooden finger. It’s wearing a paper collar.');
  s.say(FINCH, 'It’s been doing that since last night. We think it’s proud.', { to: GUS }).say(PIM, 'It isn’t proud. There isn’t an instruction to stop.').say(GUS, 'Same thing.');
  s.say(PIM, 'It’s wobbling.').say(GUS, 'The robot?').say(PIM, 'The *note*.').looks(FINCH, `p:${GUS}`).say(FINCH, 'I didn’t hear it till I was thirty.', { via: 'low' });
  s.thing('hammer', 'hall.piano', 'on').thing('glass', 'hall.glass', 'ripple').see('There’s a glass of water on the lid. When the note sounds, rings go across it, and the rings are breathing.');
  const { a, p } = yield* s.ask('tuner', [
    { id: 'pim', say: 'Give Pim the hammer', on: `p:${PIM}`, how: 'give', play: 'tune', with: { off: 14, hands: 'pim' }, aside: 'She’ll go past it twice. Everybody does.' },
    { id: 'me', say: 'Bring it up yourself', on: 'hall.pins', how: 'tune', play: 'tune', with: { off: 14, hands: 'gus' } },
  ], { self: 'me' });
  const off = Math.max(-30, Math.min(30, Math.round(typeof (p as { cents?: unknown })?.cents === 'number' ? (p as { cents: number }).cents : 0)));
  put(s, 'tuner', a); put(s, 'cents', off);
  s.hear('tuningFork', undefined, { at: 'hall.piano' });
  if (a === 'pim') {
    s.say(GUS, 'Slower than that. Slower than you think slow is.', { to: PIM }).say(PIM, 'How do I know when it stops?').say(GUS, 'You’ll think you’ve gone deaf.').rest(1.6);
    s.thing('glass', 'hall.glass', 'still').hear('pianoNote', 'One note. It stands up straight.', { at: 'hall.piano' }).say(PIM, 'Oh.').see('She keeps her hand on the wood until it’s quite finished.'); hand(w, 'tuningHammer', GUS, 'She put it back in her cardigan, and Pim watched which pocket.', 'The tuning hammer'); w.town.tell({ k: 'remember', who: PIM, with: GUS, tone: 80, note: 'She let me tune the A.' });
  } else { s.thing('glass', 'hall.glass', 'still').hear('pianoNote', 'One note. It stands up straight.', { at: 'hall.piano' }).say(FINCH, 'It’ll be out by Christmas.').say(GUS, 'Everything’s out by Christmas.').say(PIM, 'What did you *do*?').say(GUS, 'I asked it nicely.'); hand(w, 'tuningHammer', GUS, 'It lives in her cardigan.', 'The tuning hammer'); }
  s.say(FINCH, 'I’ll do the top.').me({ mark: 'hall.pianoLeft', stance: 'sit', look: 'hall.hands' }).say(GUS, 'You always do the top.').say(FINCH, 'You’ve always got the bottom.', { to: GUS });
  s.music('keeper', 1).does(FINCH, 'pianoRight', { at: 'hall.keys', loop: true }).see('He plays the tune with his right hand and leaves holes in it. The holes are yours.');
  const { p: q } = yield* s.ask('left', [{ id: 'left', say: 'Play the left hand', on: 'hall.bass', how: 'drum', play: 'left' }], { self: 'left' });
  w.story.arg.left = strikes(q, [0, 60, 120]); s.music('keeper', 2).does(PIM, 'clap').see('He nods when you come in. He’s been nodding at the same place for twenty years.');
  s.until(SATURDAY + 16 * 60);
}

function* thePorch(s: Scene) {
  const w = s.world, dell = LORETTA;
  s.music(null).moor('ferry', 'east').cut('rise', GUS, 'gus.porch', { t: SATURDAY + 18 * 60 + 5, look: 'gus.view', weather: 'haze' });
  s.see('Your own porch, halfway up the hill. From here you can see all of it. The pier, the boat, the river, the yard on the far side with its lamps going on.');
  s.put(dell, 'lantern.p3', { act: 'light', at: 'lantern.3' }).thing('lantern3', 'lantern.3', 'lit').see('Down on the landing, somebody’s hanging a lantern on the rail. You put one up when your person’s still on the other side. You take it in when they’re not.');
  s.hear('phone', 'In the kitchen, the phone.', { at: 'gus.phone' });
  const { a } = yield* s.ask('phone', [
    { id: 'answer', say: 'Answer it', on: 'gus.door', how: 'walk' },
    { id: 'ring', say: 'Let it ring', on: 'gus.view', how: 'wait' },
  ], { self: 'answer' });
  put(s, 'thea1', a);
  if (a === 'answer') {
    s.me({ mark: 'gus.inside', look: 'gus.phone' }).say(THEA, 'Mom. Have you thought about it?', { via: 'phone' }).say(GUS, 'I’ve thought about it.').say(THEA, 'It’s got an elevator.', { via: 'phone' }).say(GUS, 'I’ve got an elevator. It’s called a hill.');
    s.say(THEA, 'That’s not what an elevator *is*.', { via: 'phone' }).say(GUS, 'Come on Sunday. I’ll make the thing.').say(THEA, 'Don’t make the thing.', { via: 'phone' }).say(GUS, 'I’m making the thing.').me({ mark: 'gus.porch', look: 'gus.view' }); w.town.tell({ k: 'feel', who: THEA, about: GUS, warmth: 6 });
  } else { s.hear('phone', 'Nine rings. Thea always gives it nine.', { at: 'gus.phone', gain: .6 }); w.town.tell({ k: 'feel', who: THEA, about: GUS, strain: 8 }); }
  yield* linger(s, SKIP.one, ([
    { id: 'rail', say: 'Count the lanterns', on: 'gus.view', how: 'look', cost: 6 },
    { id: 'tune', say: 'Listen to the hall', on: 'hall.roof', how: 'listen', cost: 8 },
    { id: 'cat', say: 'See who’s on the wall', on: 'gus.wall', how: 'look', cost: 4 },
    ...(a === 'ring' ? [{ id: 'thea', say: 'Call Thea back', on: 'gus.door', how: 'walk', cost: 9 } as Act] : []),
  ]), x => {
    if (x === 'rail') s.me({ look: 'gus.view' }).see('Three. Then the ten past comes in, and there are two.').say(GUS, 'Come on, Dell.').see('Then there’s one, for a while. Then there isn’t.');
    else if (x === 'tune') s.me({ look: 'hall.roof' }).hear('pianoRoll', 'Finch has got the windows open. He’s playing the top by himself, with the holes in it.', { at: 'hall.piano', gain: .35 });
    else if (x === 'cat') s.see('It’s a cat you don’t know. It looks at you as though you’re the one who’s visiting.');
    else { s.me({ mark: 'gus.inside', look: 'gus.phone', act: 'take', at: 'gus.phone' }).say(THEA, 'You were in, weren’t you.', { via: 'phone' }).say(GUS, 'I was on the porch.').say(THEA, 'That’s in, Mom.', { via: 'phone' }).say(GUS, 'Come on Sunday.').me({ mark: 'gus.porch', look: 'gus.view' }); put(s, 'thea1', 'back'); w.town.tell({ k: 'feel', who: THEA, about: GUS, strain: -8, warmth: 6 }); }
  }, () => get(w, 'thea1') === 'ring' ? 'Thea’s still waiting for you to call.' : undefined);
  s.fade('black', 2); w.story.next = 'gus2';
}

/** The day is over and there is nothing you have to do. Stay as long as you like. */
export function* linger(s: Scene, skip: string, things: Act[], go: (id: string) => void, owed: () => string | undefined = () => undefined, way: { say: string; on: string } = { say: 'Go in', on: 'gus.door' }): Part {
  const done = new Set<string>();
  for (;;) {
    const left = things.filter(x => !done.has(x.id)), aside = owed();
    const { a } = yield* s.ask('linger', [...left, { id: 'bed', say: way.say, on: way.on, how: 'walk', aside: aside ?? skip }], { self: 'bed' });
    if (a === 'bed') return; done.add(a); go(a);
  }
}

// ================================================================ Payday
type Way = 'shut' | 'night' | 'crew' | 'house' | 'sell';
/** What's been done about her house, for anybody who can see it from where they are. */
export const porch = (s: Scene): Scene => { const h = get(s.world, 'house'); return h ? s.set('gusHouse', { after: String(h) }) : s; };
export const gus2: Script = function* (s) {
  const w = s.world, story = w.story, done = new Set<string>(), names = new Set<Pid>(); let thea = false, month = false, last = false, counted = false;
  if (get(w, 'ride') === 'promise') yield* march(s);
  yield* s.live(PAYDAY + 7 * 60 + 50); lived(s, GUS);
  s.moor('ferry', 'west').set('hangarInside', { year: 1, bays: workingBays(w), four: 'idle', ...chalked(w, 1) }).set('floor.clock', { fast: get(w, 'clock') ? 4 : 0 });
  s.cut('works', GUS, 'office.gus', { t: PAYDAY + 8 * 60, look: 'office.envelopes', title: 'Payday', sub: get(w, 'march') ? 'Eight months go by' : SKIP.one, weather: 'rain' });
  s.put(LINUS, 'office.linus', { stance: 'sit', act: 'write', at: 'office.envelopes', gaze: null }).thing('envelopes', 'office.envelopes', 19);
  s.see('Linus is laying out the pay envelopes, square to the edge of the desk. Nineteen of them. The last two are flat. One says MARROW and one says VANE.');
  s.say(GUS, 'Two thin ones.', { to: LINUS }).say(LINUS, 'We said we’d go last.').say(GUS, 'I know what we said.');
  s.say(LINUS, 'We can pay everybody today. We can pay most of everybody next Friday.').say(GUS, 'And the one after?').rest(1).say(LINUS, 'I’ve stopped doing that page.');
  s.say(LINUS, 'You can shut Four. You can send the nights home. You can put your house on it. You can give it to the crew, if there is a crew.').say(GUS, 'What would you do?');
  s.say(LINUS, 'Sell it to Corvin Astley while there’s enough left to pay them properly. I’d do it today, and I’d hate it.', { to: GUS }).say(LINUS, 'He wants to know by five.');

  // One wet day, and time for about four conversations.
  while (s.t < PAYDAY + 15 * 60 + 40) {
    if (done.size) { s.cut('works', GUS, 'office.gus', { look: 'office.linus' }).put(LINUS, 'office.linus', { stance: 'sit', act: 'write', at: 'office.envelopes', gaze: null }).thing('envelopes', 'office.envelopes', 19); if (done.has('ledger')) s.thing('ledger', 'me'); }
    const hour = s.t - PAYDAY, noon = hour >= 11 * 60 + 30 && hour < 13 * 60, acts: Act[] = [];
    if (hour < 9 * 60) acts.push({ id: 'night', say: 'Catch the night watch before he goes home', on: 'office.sill', how: 'walk', cost: 105 });
    acts.push({ id: 'ledger', say: 'Read the ledger yourself', on: 'office.ledger', how: 'read', cost: 105 }, { id: 'four', say: 'Go down to Bay Four', on: 'office.window', how: 'walk', cost: 105 });
    if (hour < 13 * 60) acts.push({ id: 'crew', say: 'Eat in the kitchen', on: 'office.stairs', how: 'walk', cost: noon ? 105 : 12 * 60 + 105 - hour, aside: noon ? 'They’re all in there now.' : 'They’re all in there at noon.' });
    acts.push({ id: 'thea', say: 'Call Thea', on: 'office.phone', how: 'take', cost: 105, aside: 'Her name’s on the house too.' });
    acts.push(...inclined(s, 'ask', { id: 'who', say: 'Ask who else it lands on', on: `p:${LINUS}`, how: 'talk', cost: 105 }));
    if (hour >= 13 * 60) acts.push({ id: 'astley', say: 'Go and see who’s measuring the doors', on: 'office.window', how: 'walk', cost: 90 });
    const { a } = yield* s.ask('round', [...acts.filter(x => !done.has(x.id)), { id: 'desk', say: 'Tell Linus what you’ll do', on: `p:${LINUS}`, how: 'talk', aside: `He wants to know by five. It’s ${clockText(s.t).replace(/ [ap]m$/, '')}.` }], { self: () => !done.has('crew') && hour < 13 * 60 ? 'crew' : 'desk' });
    if (a === 'desk') break; done.add(a);
    if (a === 'night') watch(s); else if (a === 'ledger') yield* ledger(s); else if (a === 'who') { last = true; lands(s); } else if (a === 'four') bayFour(s);
    else if (a === 'crew') for (const p of yield* kitchen(s, done.has('ledger'))) names.add(p);
    else if (a === 'thea') thea = yield* theHouse(s);
    else { doors(s); month = true; }
  }

  // Five o'clock.
  s.cut('works', GUS, 'office.gus', { t: Math.max(s.t, PAYDAY + 16 * 60 + 40), look: 'office.linus', keep: true }).put(LINUS, 'office.linus', { stance: 'sit', gaze: `p:${GUS}` }).thing('envelopes', 'office.envelopes', 2);
  s.see('Two envelopes left on the desk. He’s got his coat on.').say(LINUS, 'Well?');
  let way = '';
  for (;;) { const r = yield* s.ask('bay', [
    { id: 'shut', say: 'Shut Bay Four', on: 'office.key', how: 'put', weigh: true, aside: counted ? 'One. Dell.' : done.has('four') ? 'Dell’s got her nearly ready to paint.' : 'It’s the one that doesn’t pay.' },
    { id: 'night', say: 'Send the nights home', on: 'office.window', how: 'signal', weigh: true, aside: counted ? `Four, and a baby at Christmas.${last ? ' Then the half past ten.' : ''}` : last ? 'Four people. Then nobody’s on the half past ten.' : 'Four people. After New Year’s.', ...(done.has('night') ? {} : { off: 'You haven’t told Ferris. You’re not doing that to a man in a note.' }) },
    { id: 'crew', say: 'Give it to the crew', on: 'office.paper', how: 'give', weigh: true, aside: counted && names.size >= 3 ? 'None. Not till the next bad month, and then it’s all of them.' : names.size ? [...names].map(p => s.name(p)).join(', ').replace(/, ([^,]*)$/, ' and $1') + (names.size > 1 ? ' have' : ' has') + ' said yes.' : 'They’d have to want it.', ...(names.size >= 3 ? {} : { off: names.size ? `You’ve got ${names.size === 1 ? 'one name' : 'two names'}. It takes three.` : 'Nobody’s said they want it.' }) },
    { id: 'house', say: 'Put your house on it', on: 'office.deed', how: 'write', weigh: true, aside: counted ? 'One. She’d say two.' : 'Eighteen months, if nothing breaks.', ...(thea ? {} : { off: 'It needs Thea’s name as well as yours.' }) },
    { id: 'sell', say: 'Let him sell it', on: `p:${LINUS}`, how: 'signal', weigh: true, aside: counted ? 'Nineteen.' : month ? 'A month each, in writing.' : 'You don’t know what Corvin wants it for.' },
    ...(counted ? [] : inclined(s, 'tally', { id: 'count', say: 'Count who gets left', on: 'office.envelopes', how: 'count', cost: 6 })),
  ], { self: () => names.size >= 3 ? 'crew' : 'shut', knew: ['two empty envelopes', ...done].map(x => x), touches: ['works', 'bay4', 'training', 'home', 'trust'] });
    way = r.a; if (way !== 'count') break; counted = true; used(s, 'tally', true, 6); s.hear('paper', undefined, { at: 'office.envelopes' }).say(LINUS, 'I’ve done that sum.', { to: GUS }).say(GUS, 'I’m not doing a sum.');
  }
  put(s, 'bay', way); deed(s, 'g.bay.' + way);
  const because = roots(w, GUS, 'gus2/bay', way), set = (p: object, asked?: true) => w.town.tell({ k: 'works', set: p, by: GUS, because, ...(asked ? { asked } : {}) });
  if (way === 'shut') { set({ bays: Math.min(3, w.town.place?.('works', s.t)?.bays ?? 3) }); s.say(GUS, 'Four. Just Four.', { to: LINUS }).say(LINUS, 'Till spring.').say(GUS, 'Don’t say till spring.'); }
  else if (way === 'night') { set({ night: false }); s.say(GUS, 'The nights. After New Year’s, and not a day before.', { to: LINUS }).say(LINUS, 'I’ll do the letters.').say(GUS, 'I’ve done them. I said them.'); }
  else if (way === 'crew') { set({ owner: 'cooperative' }); s.thing('names', 'office.paper').say(GUS, 'Here.', { to: LINUS }).see('He reads the names twice. He gets a pen out of his good coat, and writes VANE at the bottom, under the others, the same size.').say(LINUS, 'You’ll want somebody who can add.'); }
  else if (way === 'house') { w.town.tell({ k: 'loan', cents: 6_000_000, by: GUS, because }); s.me({ act: 'write', at: 'office.deed' }).hear('pencil', undefined, { at: 'office.deed' }).say(LINUS, 'I said I’d stand on the pier and watch you do it.').say(GUS, 'It’s raining.').say(LINUS, 'Then I’ll watch from here.'); }
  else { set({ owner: 'astley' }, true); s.say(GUS, 'Go on, then.', { to: LINUS }).rest(1).say(LINUS, 'I’d hoped you’d shout.').say(GUS, 'So did I.'); }

  // Somebody still has to hear it.
  const whom: Record<Way, Pid> = { shut: DELL, night: FERRIS, crew: HOLLIS, house: THEA, sell: DELL }, hears = whom[way as Way], he = s.name(hears);
  const { a: tell } = yield* s.ask('tell', [
    { id: 'go', say: `Go and tell ${he}`, on: 'office.stairs', how: 'walk', weigh: true, aside: 'Before anybody else does.' },
    { id: 'board', say: way === 'house' ? 'Leave it till Sunday' : 'Put it up on the board', on: way === 'house' ? 'office.phone' : 'office.paper', how: 'write', weigh: true, aside: 'You’re tired, and there’s a boat.' },
  ], { self: 'go', knew: [], touches: ['trust', 'rumor'] });
  put(s, 'told', tell); w.town.tell({ k: 'fact', subject: GUS, what: 'bay.' + way, value: 1, seenBy: tell === 'go' ? [LINUS, hears] : [LINUS] });
  if (tell === 'go') yield* hard(s, way as Way);
  else { w.town.tell({ k: 'feel', who: hears, about: GUS, trust: -16, strain: 18 }); if (way !== 'house') s.fade('black', .8).cut('works', GUS, 'floor.board', { look: 'floor.raffle', keep: true }).fade('clear', .8).me({ mark: 'floor.atRaffle', look: 'floor.raffle', act: 'write', at: 'floor.raffle' }).hear('pencil', undefined, { at: 'floor.raffle' }).set('hangarInside', chalked(w, 1)).see('Your writing slopes when you’re tired. It takes up the whole of the space where the raffle was.').rest(2.8).hear('step', undefined, { at: 'floor.door' }).see('Behind you, somebody comes in out of the rain, reads it over your shoulder, and goes out again.').rest(1.2).hear('step', undefined, { at: 'floor.door', gain: .6 }); }
  if (way === 'shut' || way === 'sell') { s.me({ mark: 'bay4.gate', look: 'bay4.lock', act: 'turn', at: 'bay4.lock' }).set('hangarInside', { four: 'shut' }).hear('latch', undefined, { at: 'bay4.lock' }); }
  hand(w, 'key', GUS, 'It went home in her pocket, next to the hammer.', 'The Bay Four key');

  if (get(w, 'round')) yield* theDarkHall(s); else {
  // And Finch is expecting you.
  s.moor('ferry', 'east').cut('landing', GUS, 'landing.kerb', { t: PAYDAY + 19 * 60 + 2, look: 'hall.door', weather: 'rain' });
  s.music('keeper', 1).see('The hall’s lit. The tune’s already going, with holes in it.').say(FINCH, 'You’re late.', { via: 'far' });
  const { a: go } = yield* s.ask('finch', [{ id: 'in', say: 'Go in and do your half', on: 'hall.door', how: 'walk', walk: true }, { id: 'home', say: 'Go home', on: 'rise.foot', how: 'walk', walk: true }], { self: 'in' });
  put(s, 'finch', go);
  if (go === 'in') {
    s.cut('hall', GUS, 'hall.pianoLeft', { look: 'hall.hands', stance: 'sit' }).put(FINCH, 'hall.finch', { stance: 'sit', act: 'pianoRight', at: 'hall.keys' });
    const { p } = yield* s.ask('left', [{ id: 'left', say: 'Play the left hand', on: 'hall.bass', how: 'drum', play: 'left' }], { self: 'left' });
    story.arg.left = strikes(p, (story.arg.left as number[] | undefined) ?? [0, 60, 120]); s.music('keeper', 2).see('He nods where he always nods. When it’s over he goes on sitting there.').say(FINCH, 'Do you want to tell me?').say(GUS, 'No.').say(FINCH, 'Do you want to do it again?').say(GUS, 'Yes.');
    w.town.tell({ k: 'feel', who: FINCH, about: GUS, warmth: 8 });
  } else { s.say(FINCH, 'I’ll do both hands, then.', { via: 'far' }).see('He doesn’t, though. You can hear the holes all the way up the hill.'); w.town.tell({ k: 'feel', who: FINCH, about: GUS, warmth: -4, strain: 8 }); }
  }
  s.music(null).cut('rise', GUS, 'gus.porch', { t: PAYDAY + 21 * 60 + 10, look: 'gus.view', weather: 'rain' });
  yield* linger(s, SKIP.two, [
    { id: 'key', say: 'See what’s in your pocket', on: 'me.pocket', how: 'take', cost: 2 }, { id: 'yard', say: 'Look across at the yard', on: 'gus.yard', how: 'look', cost: 5 },
    ...(tell === 'board' && way === 'house' ? [{ id: 'thea', say: 'Call Thea', on: 'gus.door', how: 'walk', cost: 12 } as Act] : []),
  ], x => {
    if (x === 'key') s.see('A key, a hammer, a mint, and a ferry token somebody trod on.').say(GUS, 'Well, that’s everything.');
    else if (x === 'yard') s.me({ look: 'gus.yard' }).see(way === 'night' || way === 'sell' ? 'It’s dark over there. You’ve never seen it dark. There’s one small light going around it very slowly. That’ll be Ferris.' : way === 'shut' ? 'Three lit windows, and then one that isn’t.' : 'All the lamps are on. You count them, and then you count what they cost.');
    else { s.me({ mark: 'gus.inside', look: 'gus.phone', act: 'take', at: 'gus.phone' }).say(THEA, 'You did it, didn’t you.', { via: 'phone' }).say(GUS, 'I did it.').say(THEA, 'You could have called before it rained.', { via: 'phone' }).me({ mark: 'gus.porch', look: 'gus.view' }); w.town.tell({ k: 'feel', who: THEA, about: GUS, strain: -8 }); put(s, 'told', 'late'); }
  }, () => get(w, 'told') === 'board' ? way === 'house' ? 'Thea doesn’t know yet.' : `You didn’t tell ${he} yourself.` : undefined);
  s.fade('black', 2); story.next = 'gus3';
};

/** The twenty to eight gets in at ten to. He played till half past, and went home. */
function* theDarkHall(s: Scene): Part {
  const w = s.world; s.moor('ferry', 'east').set('hall', { use: 'dark' }).cut('landing', GUS, 'landing.kerb', { t: PAYDAY + 19 * 60 + 52, look: 'hall.door', weather: 'rain' });
  s.see('The hall’s dark. There’s a light on the river, and that’s the boat you came on, going back.').think('He’ll have done both halves.');
  const { a } = yield* s.ask('finch', [{ id: 'in', say: 'Go in and do yours', on: 'hall.door', how: 'walk', walk: true }, { id: 'home', say: 'Go home', on: 'rise.foot', how: 'walk', walk: true }], { self: 'home' });
  put(s, 'finch', a === 'in' ? 'alone' : 'missed');
  if (a === 'in') {
    s.cut('hall', GUS, 'hall.pianoLeft', { look: 'hall.hands', stance: 'sit' }).see('He’s left the lid up on your side.');
    const { p } = yield* s.ask('left', [{ id: 'left', say: 'Play the left hand', on: 'hall.bass', how: 'drum', play: 'left' }], { self: 'left' });
    w.story.arg.left = strikes(p, (w.story.arg.left as number[] | undefined) ?? [0, 60, 120]); s.rest(1.6).think('It’s mostly waiting, this half.');
  }
  w.town.tell({ k: 'feel', who: FINCH, about: GUS, warmth: -6, strain: 14 });
}

function watch(s: Scene) {
  s.me({ mark: 'yard.domino2', stance: 'sit', look: `p:${FERRIS}` }).put(FERRIS, 'yard.hut', { act: 'drink', gaze: `p:${GUS}` });
  s.say(FERRIS, 'You’re up early.', { to: GUS }).say(GUS, 'You’re up late.').say(FERRIS, 'Thirty-one years I’ve watched this place in the dark. It’s never tried anything.');
  s.say(GUS, 'If I sent the nights home. Who’d mind it?').say(FERRIS, 'It’d mind itself.').rest(.8).say(FERRIS, 'There’s the two Penns, and Walt’s nephew, and me. Walt’s nephew’s got a baby coming at Christmas.').say(GUS, 'After Christmas, then.').say(FERRIS, 'After New Year’s. Nobody wants to be let go with a hat on.');
  s.see('He writes it on the back of his hand, so that he won’t forget he’s been told.').out(FERRIS); learn(s, 'nights');
}
/** A boat only stops because of who's on it. The county counts them once a year. */
function lands(s: Scene) {
  s.me({ look: `p:${LINUS}` }); used(s, 'ask', true, 105); s.say(GUS, 'Say I send the nights home. Who else does it land on?', { to: LINUS }).rest(1).say(LINUS, 'The half past ten.').say(GUS, 'Who’s on the half past ten?').say(LINUS, 'The nights. And whoever we’ve kept.');
  s.say(LINUS, 'The county counts heads at New Year’s. There wouldn’t be any.').say(GUS, 'Then what’s the last boat?').say(LINUS, 'Twenty to eight.').rest(1.2); learn(s, 'halfTen');
}
function* ledger(s: Scene): Part {
  s.me({ mark: 'office.gus', look: 'office.ledger', act: 'read', at: 'office.ledger' }).thing('ledger', 'office.ledger', 'open').see('Wages. Rivets. Rent, late. Rent, late. And every Friday for a year and a half the same small line, very neat. L.V., TOKENS. There’s no receipt next to it.');
  s.say(GUS, 'Linus. What’s this line?', { to: LINUS }).say(LINUS, 'Sundries.').say(GUS, 'It says tokens.').say(LINUS, 'They’re sundry tokens.').rest(1);
  const wait = inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: `p:${LINUS}`, how: 'wait', cost: 45 });
  if (wait.length && (yield* s.ask('sundry', [...wait, { id: 'on', say: 'Turn the page', on: 'office.ledger', how: 'read' }], { self: 'on' })).a === 'wait') {
    used(s, 'quiet', true, 45); s.rest(3).does(LINUS, 'idle').rest(1.4).say(LINUS, 'I could do two a job until June.', { to: GUS }).rest(1.6).say(LINUS, 'Then I could do one. So I wrote the note.').say(GUS, 'You could have said.').say(LINUS, 'You’d have given me yours.');
    s.world.town.tell({ k: 'feel', who: LINUS, about: GUS, trust: 12, warmth: 12, strain: -10 }); put(s, 'said'); learn(s, 'lvTokens'); s.thing('ledger', 'me'); return;
  }
  s.think('He’s been buying them himself. One a job was all he could buy.'); learn(s, 'lvTokens'); s.thing('ledger', 'me');
}
function bayFour(s: Scene) {
  const w = s.world, taught = get(w, 'hands') === 'dell' || get(w, 'words') === 'yours';
  s.me({ mark: 'bay4.work0', look: 'bay4.craft' }).put(DELL, 'bay4.work1', { act: taught ? 'hammer' : 'drum', at: 'bay4.craft' });
  s.see(taught ? 'A crop duster with no wings on. Dell’s got his ear against the skin of it and a rivet gun the right way up.' : 'A crop duster with no wings on. Dell’s sitting underneath it with his lunch, playing the fuselage.');
  s.say(DELL, 'She’s nearly ready to paint.', { to: GUS }).say(GUS, 'Nobody’s paying for her, Dell. He went under in April.').say(DELL, 'I know. But she’s *nearly ready to paint*.');
  s.see('On the wall behind him there’s a row of pencil marks. Somebody’s been measuring how many he gets right.').out(DELL);
}
function doors(s: Scene) {
  s.put(CORVIN, 'floor.door', { act: 'write', gaze: 'floor.door' }).me({ mark: 'floor.goods', look: `p:${CORVIN}` }).see('There’s a man in a good coat measuring the big doors, in the rain, with a very small tape.');
  s.say(CORVIN, 'They’d make a wonderful window.', { to: GUS }).say(GUS, 'They’re doors.').see('He writes DOORS in his notebook.');
  s.say(CORVIN, 'I’ve got eleven people on Front Street with a bucket in the hall. I can mend that roof if I sell something, and I can mend it if I buy something. Nobody’s been able to explain it to me either.');
  s.say(GUS, 'What happens to nineteen people?').say(CORVIN, 'A month each. I’ll put it in writing.').say(GUS, 'Write it next to DOORS.').see('He does.').out(CORVIN); learn(s, 'month');
}

/** Three conversations over soup. What they want depends on what you have already done. */
function* kitchen(s: Scene, book: boolean): Part<Pid[]> {
  const w = s.world, yes: Pid[] = [], asked = new Set<Pid>(), ride = get(w, 'ride'), words = get(w, 'words'), table: [Pid, string][] = [[KIT, 'kitchen.seat0'], [JO, 'kitchen.seat1'], [HOLLIS, 'kitchen.seat2'], [DELL, 'kitchen.seat3']];
  s.set('kitchen', { soup: true }).cut('kitchen', GUS, 'kitchen.head', { look: 'kitchen.table', stance: 'sit' }).put(MAGS, 'kitchen.serving', { act: 'hips', gaze: `p:${GUS}` }); for (const [p, m] of table) s.put(p, m, { stance: 'sit', act: 'eat', gaze: `p:${p === HOLLIS ? DELL : p === KIT ? JO : GUS}` });
  s.hear('soft', 'A bent fan blade ticks once a turn.', { at: 'kitchen.fan' }).see('Four bowls of red soup on a striped cloth. Everybody stops talking and then everybody starts again, a bit louder.');
  s.say(GUS, 'If I gave you the works, would you take it?').rest(1.4).say(MAGS, 'Is that a joke or is it soup?').say(GUS, 'It takes three names. More would be better.');
  while (asked.size < 3) {
    const { a } = yield* s.ask('names', [KIT, JO, MAGS, HOLLIS, DELL].filter(p => !asked.has(p)).map((p): Act => ({ id: 'n' + p, say: `Ask ${s.name(p)}`, on: `p:${p}`, how: 'talk' })), { self: `n${[MAGS, KIT, JO].find(p => !asked.has(p)) ?? DELL}` });
    const p = Number(a.slice(1)) as Pid; asked.add(p); let ok = true; s.me({ look: `p:${p}` });
    const bargain = function* (name: string, give: string, no: string): Part<boolean> { return ((yield* s.ask(name, [{ id: 'give', say: give, on: `p:${p}`, how: 'give', weigh: true }, { id: 'no', say: no, on: `p:${p}`, how: 'signal', weigh: true }], { self: 'give', touches: ['trust', 'works'] })).a === 'give'); };
    if (p === MAGS) s.say(MAGS, 'I’ve fed nineteen people for six years with a fan like that. I could run the rest of it before breakfast.').say(GUS, 'I’ll mend the fan.').say(MAGS, 'You will not. I’m used to it.');
    else if (p === KIT) {
      const spring = get(w, 'march');
      if (ride === 'voucher') s.say(KIT, 'You wrote it on a wall. Then you did it, every week for a year. Where do I sign?');
      else if (spring === 'home' || spring === 'coats') s.say(KIT, spring === 'coats' ? 'You said it wouldn’t happen again. In March it happened to you.' : 'You said it wouldn’t happen again, and it hasn’t.').say(KIT, 'Where do I sign?');
      else { s.say(KIT, ride === 'promise' ? spring === 'left' ? 'You said it wouldn’t happen again. It happened in March.' : 'You said it wouldn’t happen again. Nobody’s stayed late since.' : 'You gave me a token once. It was nice of you. There are fourteen of us.').say(KIT, 'I’d want the ride home written down.'); ok = yield* bargain('ride', 'Write it down', 'Say you can’t promise that'); if (ok) { put(s, 'ride', 'voucher'); w.town.tell({ k: 'works', set: { ride: 'voucher' }, by: GUS, because: roots(w, GUS, 'gus2/ride', 'give') }); s.thing('names', 'kitchen.table').say(KIT, 'All right. Where do I sign?'); } else s.say(KIT, 'No. Well. I’ve got three kids, Gus.'); }
    } else if (p === JO) {
      s.say(JO, 'I want a room where nothing has to be put away.').say(GUS, 'What for?').say(JO, 'There’s eleven of them now, and a robot, and a thing that might be a pelican.');
      ok = yield* bargain('room', '“Bay Four. Evenings.”', '“I haven’t got a room.”'); if (ok) { put(s, 'club'); s.say(JO, 'It’ll get glitter in the airplanes.').say(HOLLIS, 'It will not.'); } else s.say(JO, 'Then I’m only signing for soup.');
    } else if (p === HOLLIS) { ok = book; if (book) s.thing('ledger', 'kitchen.table', 'open').see('You put the ledger down in front of him, next to the bread. He reads it from the back. He gets as far as the tokens, and stops, and goes on.').say(HOLLIS, 'I sign for what I’ve looked at.').see('He signs.'); else s.say(HOLLIS, 'I sign for what I’ve looked at. Where’s the book?').say(GUS, 'Upstairs.').say(HOLLIS, 'Then I’ve looked at soup.'); }
    else if (words === 'no') { s.say(DELL, 'You told me not to wait on it.').rest(.6); ok = yield* bargain('wrong', '“I was wrong.”', '“I did.”'); if (ok) s.say(DELL, 'Can I get that in writing too?'); else s.say(DELL, 'So I haven’t been.'); }
    else s.say(DELL, words === 'yours' ? 'It’s already mine. You said.' : 'You said come and find you. I’ve been sitting right here.').say(HOLLIS, 'Do we get a vote on the drumming?');
    if (ok) { yes.push(p); w.town.tell({ k: 'feel', who: p, about: GUS, trust: 8 }); } else w.town.tell({ k: 'feel', who: p, about: GUS, trust: -4 });
  }
  s.see(yes.length >= 3 ? 'Three names on the back of a menu. One of them has soup on it.' : yes.length ? `${yes.length === 1 ? 'One name' : 'Two names'} on the back of a menu.` : 'The back of a menu, with nothing on it.');
  put(s, 'names', yes.length); return yes;
}

function* theHouse(s: Scene): Part<boolean> {
  const w = s.world, rang = get(w, 'thea1') === 'ring';
  s.me({ mark: 'office.gus', look: 'office.phone', act: 'take', at: 'office.phone' }).hear('phone', undefined, { at: 'office.phone', gain: .4 });
  s.say(THEA, rang ? 'You’re calling me? What’s wrong?' : 'Is it the hill? Did you fall down the hill?', { via: 'phone' }).say(GUS, 'I need your name on something.').rest(.8).say(THEA, 'You want to put the house on the works.', { via: 'phone' }).say(GUS, 'For eighteen months.').say(THEA, 'That’s my bedroom you’re betting, Mom.', { via: 'phone' }).say(GUS, 'You don’t sleep in it.').say(THEA, 'I might have wanted to.', { via: 'phone' });
  const { a } = yield* s.ask('how', [
    { id: 'people', say: 'Tell her who it’s for', on: 'office.envelopes', how: 'talk', weigh: true, aside: 'Nineteen envelopes.' },
    { id: 'hands', say: 'Tell her about your hands', on: 'me.hands', how: 'look', weigh: true, aside: 'You haven’t told anybody who’d make a fuss.' },
    { id: 'trust', say: 'Tell her you know what you’re doing', on: 'office.phone', how: 'talk', weigh: true },
  ], { self: 'people', touches: ['trust', 'home'] });
  let ok = false;
  if (a === 'people') { s.say(GUS, 'There’s a man in stores who plays the fuselage. There’s a cook with a bent fan. Kit’s got the three kids.').rest(.8); ok = !rang; s.say(THEA, ok ? 'You never tell me their names. You always say *the crew*.' : 'I’d like to be on that list some time.', { via: 'phone' }); if (ok) s.say(THEA, 'Send it over. I’ll sign it on the bus.', { via: 'phone' }); else s.say(GUS, 'Thea.').say(THEA, 'No. I’m sorry. No.', { via: 'phone' }); }
  else if (a === 'hands') { ok = true; put(s, 'stopping'); s.say(GUS, 'My hands have gone.').rest(1.6).say(THEA, 'Gone how?', { via: 'phone' }).say(GUS, 'I put a smile on a rivet.').say(THEA, 'I don’t know what that is, and I’m crying in a staff room.', { via: 'phone' }).say(THEA, 'I’ll sign it. Then you stop. You hear me? Eighteen months, and you stop.', { via: 'phone' }).say(GUS, 'I hear you.'); }
  else s.say(GUS, 'I know what I’m doing.').say(THEA, 'You only ever say that when you don’t.', { via: 'phone' }).see('She doesn’t hang up. She just goes on not saying anything until one of you has to.');
  w.town.tell({ k: 'feel', who: THEA, about: GUS, ...(ok ? { trust: 6, warmth: 8 } : { strain: 14 }) }); put(s, 'thea2', a); return ok;
}

/** The one conversation you would rather put on a board. */
function* hard(s: Scene, way: Way): Part {
  const w = s.world, words = get(w, 'words') ?? 'find', ask = (name: string, acts: Act[], self: string) => s.ask(name, acts, { self, touches: ['trust'] });
  if (way === 'shut' || way === 'sell') {
    s.cut('works', GUS, 'bay4.gate', { t: s.t + 10, look: `p:${DELL}` }).put(DELL, 'bay4.work0', { act: 'fold', gaze: `p:${GUS}` }).me({ mark: 'bay4.inside', look: `p:${DELL}` });
    s.say(DELL, way === 'shut' ? 'It’s Four, isn’t it?' : 'It’s all of it, isn’t it?', { to: GUS }).say(GUS, 'It is.').rest(1);
    s.say(DELL, words === 'yours' ? 'You said it was mine to learn in.' : words === 'find' ? 'You said come and find you. This is me, finding you.' : 'You said not to wait on it. I know you did. I waited on it anyway.');
    const { a } = yield* ask('dell', [
      { id: 'meant', say: words === 'no' ? '“I should have said it louder.”' : '“I said it, and I meant it.”', on: `p:${DELL}`, how: 'talk' }, { id: 'thing', say: words === 'no' ? '“So did I.”' : '“It was a thing to say.”', on: `p:${DELL}`, how: 'talk' }, { id: 'help', say: 'Help him with the wing', on: `p:${DELL}`, how: 'carry' },
    ], 'meant');
    put(s, 'dell2', a);
    if (a === 'meant') s.say(GUS, words === 'no' ? 'I should have said it louder.' : 'I said it, and I meant it.').say(DELL, words === 'no' ? 'I’d have still waited.' : 'That’s worse. You know that’s worse?');
    else if (a === 'thing') s.say(GUS, words === 'no' ? 'So did I.' : 'It was a thing to say.').rest(1.2).say(DELL, words === 'no' ? 'Yeah.' : 'Right. I’ll remember that.').see(words === 'no' ? 'You stand there and wait on it together for a minute.' : 'He takes his hat off and puts it back on.');
    else s.me({ act: 'carry', at: 'bay4.craft' }).see('It takes two to lift a wing. You carry it to the wall and stand it up, and he puts a sheet over it as if it might get cold.').say(DELL, 'She was nearly ready to paint.').say(GUS, 'I know she was.');
    w.town.tell({ k: 'feel', who: DELL, about: GUS, trust: a === 'thing' && words !== 'no' ? -24 : -8, warmth: a === 'help' ? 10 : 0, strain: a === 'help' ? 6 : 16 });
    s.see('On his way out he knocks on the fuselage. Two, and a wait, and one. Nobody’s on the other side.').hear('knock', undefined, { at: 'bay4.craft', beats: TAPS });
    // Finch keeps a chair for her at seven, and the last boat that gets there is the ten past. She can't be on both sides of everything.
    const round = inclined(s, 'answer', { id: 'round', say: 'Go around and answer it', on: 'bay4.craft', how: 'answer', cost: 25 });
    if (round.length && (yield* s.ask('other', [...round, { id: 'lock', say: 'Let him go, and lock up', on: 'bay4.lock', how: 'turn' }], { self: 'lock' })).a === 'round') {
      used(s, 'answer', true, 100); put(s, 'round'); s.me({ mark: 'bay4.behind', look: 'bay4.far' }).hear('knock', undefined, { at: 'bay4.far', beats: TAPS, gain: .9 }).rest(1.8);
      s.say(DELL, 'There isn’t a next one, boss.', { via: 'wall' }).say(GUS, 'Then do that one again.').rest(1).hear('hammer', undefined, { at: 'bay4.rivets', beats: [0, 9, 18, 27, 36, 45] }).hear('knock', 'He does. It didn’t need it.', { at: 'bay4.rivets', beats: TAPS, gain: .7 });
      s.until(Math.max(s.t, PAYDAY + 18 * 60 + 12)).hear('bell', 'That was the ten past.', { at: 'pier.end', beats: w.story.bell.length ? w.story.bell : TAPS, gain: .3 }).say(DELL, 'That was your boat.', { via: 'wall' }).say(GUS, 'It was one of them.'); s.me({ mark: 'bay4.inside', look: `p:${DELL}` });
      w.town.tell({ k: 'feel', who: DELL, about: GUS, trust: 20, warmth: 24, strain: -12 }); w.town.tell({ k: 'remember', who: DELL, with: GUS, tone: 86, note: 'She went around the other side and answered.' });
    }
  } else if (way === 'night') {
    s.cut('works', GUS, 'yard.inside', { t: s.t + 10, look: 'hut.lamp' }).put(FERRIS, 'yard.hut', { act: 'watch', gaze: `p:${GUS}` }).me({ mark: 'yard.domino2', stance: 'sit', look: `p:${FERRIS}` });
    s.say(FERRIS, 'It’s me, then.', { to: GUS }).say(GUS, 'After New Year’s.').say(FERRIS, 'You told me this morning. I’ve got it on my hand.').rest(.8).say(FERRIS, 'You didn’t have to come down and tell me twice.');
    const { a } = yield* ask('ferris', [{ id: 'keys', say: 'Tell him to keep the lamp', on: 'hut.lamp', how: 'give' }, { id: 'sorry', say: 'Say you’re sorry', on: `p:${FERRIS}`, how: 'talk' }], 'keys');
    if (a === 'keys') { s.say(GUS, 'Keep the lamp.').say(FERRIS, 'What’ll I do with a lamp?').say(GUS, 'What do you do with it now?').see('He thinks about it.').say(FERRIS, 'Walk around.'); hand(w, 'watchLamp', FERRIS, 'Gus told him to keep it.', 'The night watch’s lamp'); } else s.say(GUS, 'I’m sorry, Ferris.').say(FERRIS, 'It never tried anything. I count that as the job done.');
    w.town.tell({ k: 'feel', who: FERRIS, about: GUS, warmth: 12, trust: 6 });
  } else if (way === 'crew') {
    s.cut('works', GUS, 'floor.orders', { t: s.t + 8, look: `p:${HOLLIS}` }).put(HOLLIS, 'floor.rack', { act: 'read', at: 'floor.rack', gaze: null });
    s.say(HOLLIS, 'So who’s foreman?', { to: GUS }).say(GUS, 'You’ll have to have a vote.').rest(1.2).say(HOLLIS, 'I’ve been here twenty-two years.').say(GUS, 'I know.').say(HOLLIS, 'They don’t like me.');
    const { a } = yield* ask('hollis', [{ id: 'true', say: '“They don’t like you. They’d fly in anything you signed.”', on: `p:${HOLLIS}`, how: 'talk' }, { id: 'kind', say: '“They like you fine.”', on: `p:${HOLLIS}`, how: 'talk' }], 'true');
    if (a === 'true') { s.say(GUS, 'They don’t like you, Hollis. They’d fly in anything you signed.').rest(1).say(HOLLIS, 'That’s the right way around.'); w.town.tell({ k: 'feel', who: HOLLIS, about: GUS, trust: 14, warmth: 8 }); } else { s.say(GUS, 'They like you fine.').say(HOLLIS, 'I inspect things for a living, Gus.'); w.town.tell({ k: 'feel', who: HOLLIS, about: GUS, warmth: -4 }); }
  } else {
    s.cut('landing', GUS, 'landing.head', { t: PAYDAY + 18 * 60 + 20, look: `p:${THEA}`, weather: 'rain' }).put(THEA, 'landing.gangway', { gaze: `p:${GUS}` });
    s.see('She’s come down to meet the boat. She’s got one umbrella, and she’s holding it over the place where you’re going to be.').say(THEA, 'Did you do it?', { to: GUS }).say(GUS, 'I did it.').say(THEA, 'Did he stand on the pier?').say(GUS, 'He stood in the office.');
    const { a } = yield* ask('thea', [{ id: 'arm', say: 'Take her arm', on: `p:${THEA}`, how: 'hold' }, { id: 'back', say: '“You’ll get it back.”', on: `p:${THEA}`, how: 'talk' }], 'arm');
    if (a === 'arm') s.me({ act: 'hold', at: `p:${THEA}` }).see('It’s uphill, and wet, and she doesn’t say one word about elevators.'); else s.say(GUS, 'You’ll get it back.').say(THEA, 'I don’t want it *back*, Mom. I want you to have an elevator.');
    w.town.tell({ k: 'feel', who: THEA, about: GUS, warmth: a === 'arm' ? 14 : 4 });
  }
}

// ================================================================ Sunday
export const gus3: Script = function* (s) {
  const w = s.world, story = w.story, way = get(w, 'bay') as Way, open = way === 'crew' || way === 'house' || way === 'night', learned = get(w, 'tuner') === 'pim';
  yield* s.live(SUNDAY + 9 * 60); lived(s, GUS); w.town.tell({ k: 'retire', who: GUS });
  s.moor('ferry', 'east').set('gusHouse', { year: 4, writing: true }).set('hangarInside', { year: 4, bays: workingBays(w), four: open ? 'busy' : 'shut', ...chalked(w, 4) });
  s.cut('gusHouse', GUS, 'gus.table', { t: SUNDAY + 9 * 60 + 10, look: 'gus.tape', title: 'Sunday', sub: SKIP.two, weather: 'fair' });
  s.thing('tape', 'gus.roll').thing('labels', 'gus.kettle', 'on').see('A roll of masking tape and a pen. You’ve been going around since six. The kettle says THEA. The good lamp says FINCH, IF HE’LL HAVE IT. The cat has a piece on its collar that says NOT MINE.');
  const rower = w.town.person(Number(get(w, 'rower') ?? 0)); if (rower) s.thing('postcard', 'gus.window').think(`There’s a postcard in the window from ${rower.first} ${rower.last}. THE MAIL CAME. IT CAME IN THE MAIL.`);
  s.say(GUS, 'Three to go.');
  const label = function* (name: string, thing: string, state: string, sees: string, acts: Act[], self: string): Part<string> {
    s.thing(thing, 'gus.tape', state, sees);
    const { a } = yield* s.ask(name, acts.map(x => ({ how: 'write' as const, on: 'gus.tape', weigh: true, ...x })), { self, touches: ['key', 'legacy'] });
    s.me({ act: 'write', at: 'gus.tape' }).hear('pencil', undefined, { at: 'gus.tape' });
    // Leave the last name in view while she makes up her mind about the next.
    if (thing === 'key' || thing === 'hammer') s.thing(thing, 'gus.' + thing, 'tag:' + a.toUpperCase());
    return a;
  };
  const owes = get(w, 'words') !== 'no', key = yield* label('key', 'key', 'tag', 'The Bay Four key. It’s been in the tea tin. It’s warm.', [
    { id: 'dell', say: 'DELL', aside: owes ? 'You said something to him once, by the scrap.' : 'He never did stop waiting on it.' },
    { id: 'linus', say: 'LINUS', aside: story.flags[`k:${GUS}:lvTokens`] ? 'He paid for four hundred boat rides and never said.' : 'It’s half his.' },
    { id: 'jo', say: 'JO', aside: get(w, 'club') ? 'It’s her pelican.' : 'She’d put something in it.' },
  ], 'dell');
  put(s, 'key', key); hand(w, 'key', who(key), 'There was a bit of tape on it with a name.');
  const hammer = yield* label('hammer', 'hammer', 'tag', 'The tuning hammer. The handle’s worn to the shape of somebody else’s hand, and then to yours.', [
    { id: 'pim', say: 'PIM', aside: learned ? 'She heard it when she was eight.' : 'She asked you once what you’d done to it.' },
    { id: 'finch', say: 'FINCH', aside: 'He can’t hear it. He’d keep it safe.' },
    { id: 'dell', say: 'DELL', aside: 'He’d hit something with it.' },
  ], learned ? 'pim' : 'finch');
  put(s, 'hammer', hammer); hand(w, 'tuningHammer', who(hammer), 'There was a bit of tape on it with a name.');
  const flour = yield* label('flour', 'flour', 'tin', 'Eleven hundred dollars, in the flour. It’s your own. It’s a bit floury.', [
    { id: 'thea', say: 'THEA', aside: 'She’d never ask.' },
    { id: 'tin', say: 'FERRY TOKENS', aside: 'For a tin on the yard gate. TAKE ONE IF YOU’RE SHORT.' },
    ...(way === 'house' ? [{ id: 'bank', say: 'THE BANK', aside: 'It’s the last four payments.' }] : []),
  ], way === 'house' ? 'bank' : 'thea');
  put(s, 'flour', flour); if (flour === 'tin') { hand(w, 'tin', 'gate', TOKEN_TIN, 'The token tin'); w.town.tell({ k: 'cash', who: GUS, cents: -110_000, note: 'tokens for whoever is short' }); } else if (flour === 'bank') w.town.tell({ k: 'cash', who: GUS, cents: -110_000, note: 'the last of the loan' });
  s.see('There’s a chair out on the porch. You look at it for a while. Then you write a piece for that too.').me({ mark: 'gus.porch', look: 'gus.chair', act: 'put', at: 'gus.chair' }).thing('chairTape', 'gus.chair', 'on').think('NOT YET.');

  // Nothing has to be done today.
  const done = new Set<string>(); let t = SUNDAY + 10 * 60;
  while (done.size < 4 && t < SUNDAY + 14 * 60) {
    s.cut('landing', GUS, 'square.sun', { t, look: 'square.bench', weather: 'fair' }).moor('ferry', 'east').put(NELL, 'square.bench', { stance: 'sit', act: 'eat' }).put(TOLLY, 'landing.gangway', { act: 'coil' });
    if (!done.size) s.see('It’s warm. The crabs are up the legs of the fish tables. Somebody’s child is lying on their stomach on the pier with a string.');
    const { a } = yield* s.ask('day', ([
      { id: 'hall', say: learned ? 'See what Pim’s doing to the piano' : 'Go and do the A', on: 'hall.door', how: 'walk', cost: 90, walk: true },
      { id: 'nell', say: 'Sit with Nell while she eats', on: `p:${NELL}`, how: 'sit', cost: 40 },
      { id: 'crab', say: 'See what the string’s for', on: 'landing.fishing', how: 'walk', walk: true, cost: 25 },
      ...inclined(s, 'ask', { id: 'over', say: 'Ask Tolly who’s still over there', on: `p:${TOLLY}`, how: 'walk', walk: true, cost: 10 }),
      { id: 'home', say: 'Go up before it gets hot', on: 'rise.foot', how: 'walk', walk: true, aside: 'The boats go on all day.' },
    ] as Act[]).filter(x => !done.has(x.id)), { self: 'hall' });
    if (a === 'home') break; done.add(a);
    if (a === 'hall') yield* theNote(s, learned);
    else if (a === 'over') {
      s.me({ mark: 'landing.head', look: `p:${TOLLY}` }); used(s, 'ask', true, 10); s.say(GUS, 'Who have you got over there tonight?', { to: TOLLY }).say(TOLLY, 'Four.').say(GUS, 'How many lamps?').rest(.8).say(TOLLY, 'Three.').say(GUS, 'Who’s the other one?').say(TOLLY, 'Dell. His mother’s on nights.'); learn(s, 'dellOver');
    }
    else if (a === 'nell') {
      s.me({ mark: 'square.bench1', stance: 'sit', look: `p:${NELL}` });
      s.say(NELL, 'Dell’s gone over.', { to: GUS }).say(GUS, 'It’s Sunday.').say(NELL, open ? 'That’s what I said. He says it’s the only day they’ll let him make a noise in there.' : 'That’s what I said. He says he’s only fetching his things. He’s been fetching them since April.');
      s.rest(.6).say(NELL, 'I’ll have him on the ten past.').say(GUS, 'Has he got anyone to put a light up?').say(NELL, 'Loretta’s on nights.'); learn(s, 'dellOver');
    } else { s.me({ mark: 'landing.fishing', stance: 'crouch', look: 'landing.water' }).put(who('tam'), 'landing.fishing1', { stance: 'crouch' }).see('It’s a paper clip on a string with bacon on it. The crab isn’t fooled. The crab has come up to have a look at the child.').say(GUS, 'What’s his name?').say(who('tam'), 'Kevin.').say(GUS, 'How do you know?').say(who('tam'), 'He *looks* like a Kevin.'); }
    t = Math.max(s.t, t + 60);
  }

  // Your person is on the other side.
  s.cut('rise', GUS, 'gus.porch', { t: SUNDAY + 17 * 60 + 40, look: 'gus.lantern', weather: 'fair' }).ride('ferry', SUNDAY + 17 * 60 + 40, SUNDAY + 17 * 60 + 49, 'east').thing('lantern', 'gus.lantern', 'out');
  s.see('There’s a lantern on the nail by your door. You haven’t lit it since Thea took the job inland.');
  const { a: lit } = yield* s.ask('lantern', [
    { id: 'dell', say: 'Take it down and light it for Dell', on: 'gus.lantern', how: 'light', weigh: true, aside: told(w, GUS, 'dellOver') ? 'Loretta’s on nights. Nobody’s put one up.' : 'His mother works nights. Somebody ought to.' },
    { id: 'no', say: 'Leave it on the nail', on: 'gus.lantern', how: 'leave', weigh: true, aside: 'It’s a long hill, twice.' },
  ], { self: 'dell', touches: ['lantern'] });
  put(s, 'lantern', lit);
  if (lit === 'dell') {
    s.cut('landing', GUS, 'rail.7', { t: SUNDAY + 17 * 60 + 58, look: 'lantern.7', weather: 'fair' }).thing('lantern', 'me', 'out');
    yield* s.ask('light', [{ id: 'light', say: 'Light it, and hang it up', on: 'lantern.7', how: 'light' }], { self: 'light' });
    s.me({ act: 'light', at: 'lantern.7' }).hear('match', undefined, { at: 'lantern.7' }).thing('lantern', 'lantern.7', 'lit').hear('lantern', undefined, { at: 'lantern.7' }).see('You’ve put tape on the handle. It says DELL. There are four up tonight, and he’s the one on the end. In the water under each of them there’s another one, much longer.');
    hand(w, 'lantern', 'lanterns', 'She hung it up for Dell.', 'Gus’s lantern');
  }

  // The chair.
  s.cut('rise', GUS, 'gus.porch', { t: SUNDAY + 18 * 60 + 6, look: 'gus.chair', weather: 'fair' }).ride('ferry', SUNDAY + 18 * 60 + 10, SUNDAY + 18 * 60 + 19, 'west').thing('chairTape', 'gus.chair', 'on');
  let ear = false;
  while ((yield* s.ask('sit', [{ id: 'sit', say: 'Sit down', on: 'gus.chair', how: 'sit' }, ...(ear ? [] : inclined(s, 'listen', { id: 'feet', say: 'Listen for somebody running', on: 'gus.view', how: 'listen', cost: 3 }))], { self: 'sit' })).a === 'feet') { ear = true; used(s, 'listen', false, 3); s.rest(1.8).think('Nobody. It’s Sunday.'); }
  s.me({ mark: 'gus.chair', stance: 'sit', look: 'gus.view' }).hear('chair', undefined, { at: 'gus.chair', gain: .5 });
  s.see('The hall has its windows open. Down there, a long way off, the Soonest lets go of the yard and turns her lamp this way.').music('keeper', 1);
  s.hear('pianoRoll', ear ? 'Finch. He’s started without you. He’s left the holes.' : 'Finch, doing the top. Leaving the holes.', { at: 'hall.piano', gain: .4 });
  const { p } = yield* s.ask('last', [{ id: 'play', say: 'Play your half on the arm of the chair', on: 'gus.arm', how: 'drum', play: 'left', with: { quiet: 1 } }], { self: 'play' });
  story.arg.last = strikes(p, (story.arg.left as number[] | undefined) ?? [0, 60, 120]);
  s.music('keeper', 2).rest(3).music('keeper', 1).see('Finch gets to the place where he nods.').rest(3);

  // Everything she was holding is in somebody else's hands now.
  s.until(SUNDAY + 18 * 60 + 40); w.town.tell({ k: 'die', who: GUS, spot: 'gusPorch' }); put(s, 'done');
  const l = story.lives[story.lives.length - 1]; l.to = s.t; l.end = 'died'; story.arg.after = GUS;
  s.see('Your fingers come to rest on the tape. NOT YET. You breathe out for the last time.').rest(3);
  s.fade('under', 6); story.next = 'under';
};

function* theNote(s: Scene, learned: boolean): Part {
  const w = s.world, TAM = who('tam'), off = Number(get(w, 'cents') ?? 0);
  s.cut('hall', GUS, 'hall.pianoEnd', { look: 'hall.glass', weather: 'fair' }).put(FINCH, 'hall.finch', { stance: 'sit', gaze: `p:${GUS}` });
  if (learned) {
    s.put(PIM, 'hall.tuner', { act: 'wrench', at: 'hall.pins' }).put(TAM, 'hall.pim', { act: 'watch', gaze: 'hall.glass' }).thing('glass', 'hall.glass', 'ripple').hear('pianoNote', undefined, { at: 'hall.piano', force: .4 });
    s.see('Pim’s twelve now, and has her whole arm in the piano. Tam Hallow’s on a chair, being in charge of the water.').say(TAM, 'It’s wobbling.').say(PIM, 'Slower. Slower than you think slow is.', { to: TAM }).say(TAM, 'How do I know when it stops?').say(PIM, 'You’ll think you’ve gone deaf.');
    s.thing('glass', 'hall.glass', 'still').hear('pianoNote', 'One note. It stands up straight.', { at: 'hall.piano' }).rest(1.4).looks(FINCH, `p:${GUS}`).say(FINCH, 'I didn’t say anything.', { via: 'low' });
  } else {
    s.put(PIM, 'hall.pim', { act: 'read' }).thing('glass', 'hall.glass', 'ripple').hear('pianoNote', 'One note. It leans, the way it always does.', { at: 'hall.piano', force: .4 });
    const { a, p } = yield* s.ask('note', [{ id: 'tune', say: 'Bring it up', on: 'hall.pins', how: 'tune', play: 'tune', with: { off: 14, hands: 'gus', shake: 1 } }, ...inclined(s, 'hands', { id: 'pim', say: 'Make Pim do it', on: `p:${PIM}`, how: 'give', play: 'tune', with: { off: 14, hands: 'pim' }, aside: 'Nobody else can. It’ll take till two.', cost: 150 })], { self: 'tune' });
    if (a === 'pim') {
      const cents = Math.max(-30, Math.min(30, Math.round(typeof (p as { cents?: unknown })?.cents === 'number' ? (p as { cents: number }).cents : 0)));
      used(s, 'hands', true, 150); put(s, 'tuner', 'pim'); put(s, 'cents', cents); s.say(GUS, 'Pim. Come and hold this.', { to: PIM }).say(PIM, 'I’m on a good bit.').say(GUS, 'It’ll keep.').put(PIM, 'hall.tuner', { act: 'wrench', at: 'hall.pins' }).say(PIM, 'It’s *yours*.').say(GUS, 'I know. That’s what’s the matter with it.');
      s.say(GUS, 'Slower. Slower than you think slow is.', { to: PIM }).say(PIM, 'How do I know when it stops?').say(GUS, 'You’ll think you’ve gone deaf.').rest(1.6).thing('glass', 'hall.glass', 'still').hear('pianoNote', 'One note. It stands up straight.', { at: 'hall.piano' }).say(PIM, 'Oh.').rest(1);
      const named = get(w, 'hammer');
      if (named !== 'pim') {
        const before = typeof named === 'string' ? 'tag:' + named.toUpperCase() : 'tag';
        s.thing('hammer', 'me', before).say(GUS, 'Give me that back a second.').hear('page', undefined, { at: 'me.hands' })
          .think('That tape’s got the wrong name on it.').thing('hammer', 'me', 'tag:PIM');
        put(s, 'hammer', 'pim'); hand(w, 'tuningHammer', PIM, 'Gus took the tape off it and put another bit on.');
      }
      s.say(FINCH, 'I didn’t say anything.', { via: 'low' }).say(GUS, 'I might just listen, at six.', { to: FINCH }).say(FINCH, 'I’ll leave you the holes.'); return;
    }
    // Earlier saves used zero to keep Saturday's pitch. A measured zero
    // means the strings are now in tune, even if they were flat then.
    const pin = p as { cents?: unknown; measured?: boolean } | undefined;
    const c = Math.round(typeof pin?.cents === 'number' ? pin.cents : -6);
    const at = pin?.measured === true && c === 0 ? 0 : Math.max(-30, Math.min(30, c)) || off;
    put(s, 'cents', at);
    s.thing('glass', 'hall.glass', at > -3 && at < 3 ? 'still' : 'ripple').hear('pianoNote', at > -3 && at < 3 ? 'One note. It stands up straight.' : 'One note. It’s nearly standing up.', { at: 'hall.piano' }).say(FINCH, 'That’s it.', { to: GUS }).say(GUS, at > -3 && at < 3 ? 'That’s it.' : 'It isn’t.').say(FINCH, at > -3 && at < 3 ? 'I’ll have to take your word for it.' : 'No. But it’s nearer than I am.');
  }
  s.say(FINCH, 'Six o’clock?', { to: GUS }).say(GUS, 'I might just listen.').say(FINCH, 'I’ll leave you the holes.');
}

// ================================================================ Monday, and somebody else
export const thea: Script = function* (s) {
  const w = s.world, day = SUNDAY + 1440, flour = get(w, 'flour'), lantern = get(w, 'lantern') === 'dell';
  const back = Math.max(s.t, w.town.now), start = day + 10 * 60;
  yield* s.live(Math.max(w.town.now, start)); w.t = start; lived(s, THEA);
  s.cut('rise', THEA, 'gus.gate', { t: day + 10 * 60 + 12, look: 'gus.door', title: 'Monday', weather: 'fair' }).set('gusHouse', { year: 4 }).thing('chairTape', 'gus.chair', 'on').put(LORETTA, 'gus.top', { act: 'fold', gaze: `p:${THEA}` });
  if (lantern) s.thing('lantern', 'gus.step', 'out');
  s.see(`Your mother’s porch. The door’s open. Loretta Quarles is standing on the step in her clinic shoes${lantern ? ', and by her feet there’s a lantern somebody has blown out' : ''}.`);
  s.me({ mark: 'gus.foot', look: `p:${LORETTA}` }).say(LORETTA, 'I made a pot of coffee. I didn’t know whose cups to use.', { to: THEA }).rest(.7).say(LORETTA, 'I came off at seven. Nell told me on the gangway. Nell had it from Dell.').say(THEA, 'Dell found her?').say(LORETTA, lantern ? 'He brought her lantern back. She was in the chair. He thought she was asleep.' : 'He goes by here every morning. He said good morning, and she didn’t say anything rude.');
  s.go(LORETTA, 'gus.inside', { gaze: `p:${THEA}`, meanwhile: true }).me({ mark: 'gus.table', look: 'gus.kettle' }).see('The kettle says THEA.');
  const read = new Set<string>(), tags: [string, string, string, () => void][] = [
    ['lamp', 'Read the lamp', 'gus.lamp', () => s.see('FINCH, IF HE’LL HAVE IT.')], ['cat', 'Read the cat', 'gus.cat', () => s.see('NOT MINE.').say(THEA, 'Whose are you, then?').see('It thinks you’re the one who’s visiting.')],
    ['tin', 'Look in the flour', 'gus.flour', () => { if (flour === 'thea') s.see('There’s an envelope in it. THEA. It’s eleven hundred dollars and it’s got flour in all the corners. On the back she’s written NOT FOR THE ELEVATOR.'); else if (flour === 'tin') s.see('There’s a receipt in it, from the ferry. Tokens, 2,200. On the back, in pencil, she’s written DON’T BE CROSS.'); else s.see('There’s a letter in it, from the bank. PAID IN FULL. On the back, in pencil, she’s written THERE.'); }],
    ['photo', 'Look behind the clock', 'gus.clock', () => s.see('It’s you, at nine, up on the wing of something, in a coat that comes down to your ankles. The pocket says GUS.')],
  ];
  while (read.size < 3) {
    const { a } = yield* s.ask('tags', [...tags.filter(x => !read.has(x[0])).map(([id, say, on]): Act => ({ id, say, on, how: 'read', cost: 4 })), ...(read.has('who') ? [] : inclined(s, 'ask', { id: 'who', say: 'Ask Loretta who else knows', on: `p:${LORETTA}`, how: 'talk', cost: 4 })), { id: 'porch', say: 'Go and sit on the porch', on: 'gus.door', how: 'walk', walk: true }], { self: 'tin' });
    if (a === 'porch') break; read.add(a);
    if (a !== 'who') { tags.find(x => x[0] === a)![3](); continue; }
    const open = ['crew', 'house', 'night'].includes(String(get(w, 'bay'))); used(s, 'ask', true, 4); s.say(THEA, 'Who else knows?', { to: LORETTA }).say(LORETTA, open ? 'Dell. He’s gone to open up. He said somebody had to.' : 'Dell. He went over on the boat.').say(THEA, open ? 'Is there anybody with him?' : 'I thought it was shut.').say(LORETTA, open ? 'Hollis. He won’t say a word. It’s about right.' : 'It is.');
    if (get(w, 'hammer') === 'pim') s.rest(.8).say(LORETTA, 'And there’s a girl on the hall steps with a hammer in her lap. I didn’t like to ask.', { to: THEA });
  }
  s.out(LORETTA).cut('rise', THEA, 'gus.porch', { t: day + 11 * 60 + 5, look: 'gus.chair', keep: true, weather: 'fair' }).see('There’s one more bit of tape. It’s on the arm of her chair. NOT YET.');
  const { a: tape } = yield* s.ask('tape', [{ id: 'peel', say: 'Peel it off and sit down', on: 'gus.chair', how: 'sit' }, { id: 'leave', say: 'Sit on the step', on: 'gus.step', how: 'sit' }], { self: 'leave' });
  put(s, 'tape', tape); if (tape === 'peel') s.thing('chairTape', 'me', 'off').me({ mark: 'gus.chair', stance: 'sit', look: 'gus.view' }); else s.me({ mark: 'gus.stepSit', stance: 'sit', look: 'gus.view' });
  s.put(FINCH, 'gus.gate', { gaze: `p:${THEA}` }).see('A man in a good dark coat comes up the hill, very slowly, with some music under his arm. He stops at the gate and gets his breath back.'); if (tape === 'peel') s.go(FINCH, 'gus.byRail', { gait: 'shuffle', gaze: `p:${THEA}` });
  s.say(FINCH, 'I played it by myself for an hour last night. I thought she’d gone to sleep on me.', { to: THEA }).say(THEA, 'I think she had.').rest(1.2).say(FINCH, 'Do you play at all?').say(THEA, 'No.').say(FINCH, 'Neither did she, for the first ten years.');
  let house = '', still = false;
  for (;;) { const r = yield* s.ask('house', [
    { id: 'keep', say: 'Ask him which hand was hers', on: `p:${FINCH}`, how: 'talk', weigh: true, aside: still ? 'Somebody would have to come over every Saturday, and be told it’s out.' : 'You’d have to come over every Saturday. You’d have to live somewhere near it.' },
    { id: 'let', say: 'Tell him you’ll let the house', on: 'gus.door', how: 'signal', weigh: true, aside: 'June and Bix have been in one room since the wedding.' },
    { id: 'sell', say: 'Tell him you’ll have to sell it', on: 'gus.door', how: 'signal', weigh: true, aside: flour === 'bank' || get(w, 'bay') !== 'house' ? 'It’s a big hill, and a long bus.' : 'The bank would like you to.' },
    ...(still ? [] : inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: `p:${FINCH}`, how: 'wait', cost: 98 })),
  ], { self: 'keep', touches: ['home', 'legacy'] });
    house = r.a; if (house !== 'wait') break; still = true; used(s, 'quiet', true, 98); s.go(FINCH, 'gus.side', { gaze: 'gus.view' }).rest(3).say(FINCH, 'I can’t hear it, you know. The A. I haven’t for years.', { to: THEA }).rest(2).say(FINCH, 'I used to tell her it was out.').say(THEA, 'Why?').rest(.9).say(FINCH, 'She’d come and do it.').hear('airbrake', undefined, { at: 'bus.door', gain: .35 }).think('That was my bus.');
  }
  put(s, 'house', house); s.set('gusHouse', { year: 4, after: house });
  if (house === 'keep') { s.say(THEA, 'Which hand was hers?').say(FINCH, 'The left. It’s the difficult one.').say(THEA, 'Of course it was.').say(FINCH, 'It’s mostly waiting.'); w.town.tell({ k: 'feel', who: THEA, about: FINCH, trust: 14, warmth: 20 }); }
  else if (house === 'let') { s.say(THEA, 'I thought, June and Bix.').say(FINCH, 'They’ll be loud.').say(THEA, 'She’d have hated it quiet.').see('He looks at the window of the front room as if he’s seeing where you’d put a drum kit.'); }
  else s.say(THEA, 'I’ll have to sell it.').rest(1).say(FINCH, 'Whoever has it, tell them the third step’s a C sharp.').hear('step', undefined, { at: 'gus.step', beats: [0] });
  const l = w.story.lives[w.story.lives.length - 1]; l.to = s.t; l.end = 'stayed'; put(s, 'theaDone');
  w.t = Math.max(back, s.t);
  s.fade('under', 3); w.story.next = 'under';
};
