// Nell, a form from the county, and two numbers: how many people the late boat
// carries, and how many the one before it leaves standing there. They're
// mostly the same people.
import { CARRIED, COUNTY, counted, review, sofar, type Tally } from '../../core/afternoons/count.ts';
import { at } from '../../core/clock.ts';
import { DELL, evening, JO, NELL, TOLLY } from '../../core/evening.ts';
import { KNOCK, strikes } from '../../core/rhythm.ts';
import type { Act, Part, Scene, Script } from '../../core/scene.ts';
import type { World } from '../../core/world.ts';
import { cap } from '../folk.ts';
import { numbers, say, who } from '../tell.ts';
import { noon, note, noted } from './noon.ts';

const EMMETT = who('emmett'), GUS = who('gus'), HOB = who('hob'), HOLLIS = who('hollis'), LINUS = who('linus'), LOTTIE = who('lottie'), MAGS = who('mags'), OSRIC = who('osric'), PRIYA = who('priya');
export const COUNT = at(0, 325);
const T = (h: number, m: number) => COUNT + h * 60 + m, NEW = at(1, 1), N = (h: number, m: number) => NEW + h * 60 + m, up = (n: number) => cap(say(n));
/** What the pencil and the log come to by tonight, in this history. */
export function tonight(w: World) { const c = w.story.choices, e = w.story.evening ?? evening({ pilot: c.pilot ?? 'sail', runner: c.runner ?? 'keep', driver: c.driver ?? 'leave' }, numbers(w)); return sofar({ late: e.late, left: e.late ? 1 : 2 }); }

/** What's been settled by the time the boat's come back for the second lot. */
interface Sheet { shown: boolean; held: boolean; forged: boolean; kept: boolean; clock: boolean; tally: Tally }

export const count: Script = noon('count', function* (s) {
  const w = s.world, bell = w.story.bell.length ? w.story.bell : [...KNOCK], tally = tonight(w);
  s.moor('ferry', 'west').moor('launch', 'west').moor('bus', 'road');
  s.cut('ferry', NELL, 'ferry.nell', { t: T(17, 51), look: `p:${PRIYA}`, stance: 'helm', title: 'A Tuesday in November', sub: 'Nine minutes to six', weather: 'haze', on: 'ferry' });
  s.put(PRIYA, 'ferry.radioSide2', { act: 'write', gaze: `p:${NELL}` }).put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' }).put(EMMETT, 'ferry.seat0', { stance: 'sit' }).put(MAGS, 'ferry.seat1', { stance: 'sit' }).put(LOTTIE, 'ferry.seat3', { stance: 'sit' }).put(OSRIC, 'ferry.seat4', { stance: 'sit' }).thing('clipboard', `p:${PRIYA}`);
  s.see('The wheelhouse, tied up at the yard, with the lamps lit. Priya Voss works for the county. She’s gone home on this boat every night for two years, and tonight she’s brought a clipboard.');
  s.does(PRIYA, 'idle').say(PRIYA, 'It only wants a signature. It’s the seven-forty.', { to: NELL }).say(NELL, 'What’s the matter with it?', { to: PRIYA }).say(PRIYA, `There were ${say(CARRIED[0])} people on it last night.`).say(NELL, 'They were very *nice* people.').say(PRIYA, `It’s the count this week. Any night with ${say(COUNTY.floor)} on it, they leave alone. The others stop at New Year’s.`).say(NELL, 'It only *holds* seven.').say(PRIYA, 'I know. It’s the same form for everybody. Friday’ll be all right.');
  s.think('When I ring off, and there’s somebody still on that pier, I think, well. There’s the seven-forty.');
  s.say(PRIYA, `They do keep one if the boat before it’s been leaving people behind. ${up(COUNTY.refused)}, since June. There’s a box for it.`, { to: NELL }).say(NELL, 'What’s in the box?').say(PRIYA, 'Nobody’s ever put anything in the box. You’d have to have *counted*.').looks(NELL, 'ferry.chart').rest(1);
  const one = yield* s.ask('papers', [
    { id: 'sign', say: 'Sign it with the box empty', on: `p:${PRIYA}`, how: 'write', weigh: true, aside: 'Everybody else does. It’s a very small box.' },
    { id: 'pencil', say: 'Show her the edge of the chart', on: 'ferry.chart', how: 'give', weigh: true, aside: `${up(tally.left)}. They all got a good look at me going.` },
  ], { self: 'sign', knew: [`${say(CARRIED[0])} last night`, `${tally.left} in pencil`], touches: ['ferry', 'county'] });
  const shown = one.a === 'pencil'; note(s, 'count.shown', shown);
  if (shown) {
    s.me({ act: 'give', at: 'ferry.chart' });
    s.does(PRIYA, 'read', { at: 'ferry.chart' }).see('Down the margin, in pencil, in fives. She goes down them with the end of her pen, and her lips move.').does(PRIYA, 'idle').say(PRIYA, 'Is this *everybody*?', { to: NELL }).say(NELL, 'It’s everybody I saw when I looked around.').rest(1.2).say(PRIYA, `${up(tally.left)}.`).say(NELL, 'There you are, then.').say(PRIYA, 'It has to be forty.').say(NELL, 'It’s *pencil*, Priya. What’s one?').rest(.8).say(PRIYA, 'It’s a person. Isn’t it?');
  } else {
    s.me({ act: 'write', at: `p:${PRIYA}` }).hear('pencil').say(PRIYA, 'I’m sorry. Thank you.', { to: NELL }).rest(.8).looks(PRIYA, 'ferry.chart').say(PRIYA, 'What are those?').say(NELL, 'What are what?').say(PRIYA, 'Down the side.').rest(1).say(NELL, 'Crabs.');
  }
  s.until(T(18, 9)).say(TOLLY, 'THAT’S EVERYBODY, NELL.', { via: 'far' }).put(DELL, 'pier.run2', { act: 'carry', gaze: 'ferry' }).thing('box', `p:${DELL}`).me({ stance: 'lean', look: `p:${DELL}`, at: 'ferry.port' });
  s.see(`A long way down the pier there’s one person, with a big box. He was running. Then he saw how far it was, and he’s stopped.${shown ? ' Priya’s looking at him too. Neither of you says the number.' : ''}`);
  const two = yield* s.ask('ten', [
    { id: 'ring', say: 'Ring off', on: 'ferry.cord', how: 'pull', play: 'bell', weigh: true, aside: shown ? 'He’s forty.' : 'There’s a seven-forty. Till New Year’s.' },
    { id: 'hold', say: 'Hold her', on: `p:${DELL}`, how: 'signal', weigh: true, aside: shown ? 'With him on it, it’s thirty-nine.' : 'It’d be four minutes, and she’s got a clipboard.' },
  ], { self: 'ring', knew: ['Dell on the pier'], touches: ['ferry', 'dell'] });
  const held = two.a === 'hold'; note(s, 'count.held', held);
  if (held) {
    s.me({ mark: 'ferry.nell', stance: 'helm', act: 'signal', look: `p:${DELL}` }).say(NELL, 'Leave the gate, Tolly.').until(T(18, 12)).say(NELL, 'Look at him. He’s *strolling*.', { to: PRIYA }).go(DELL, 'ferry.first', { gait: 'walk' }).until(T(18, 14)).hear('gangway', undefined, { at: 'ferry.steps' }).put(DELL, 'ferry.backSide2', { gaze: `p:${NELL}` });
    s.say(DELL, 'Were you waiting for *me*?', { to: NELL }).say(NELL, 'No, I like it here.').say(DELL, 'I’d have run.').say(NELL, 'You *were* running. You stopped.').say(DELL, 'You let go, and I think, that’s that, and I stop. And then you *sit* there. Four minutes. I could have been on it.').say(NELL, 'So don’t stop.').rest(.8).say(DELL, 'Half the time you go.');
    s.ride('ferry', T(18, 14), T(18, 23), 'west').hear('bell', undefined, { at: 'ferry.bell', beats: bell, gain: .8 });
  } else {
    const b = strikes(two.p, bell); s.me({ mark: 'ferry.nell', stance: 'helm', act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: b, gain: 1 }).ride('ferry', T(18, 10), T(18, 19), 'west').until(T(18, 11)).put(DELL, 'pier.run2', { stance: 'crouch', act: 'watch', gaze: 'ferry' }).thing('box', 'pier.run1').see('Dell puts the box down on the boards. After a minute he sits on it.');
    if (shown) s.say(NELL, 'Don’t look at me like that.', { to: PRIYA }).say(PRIYA, 'I’m not looking at you.', { to: NELL });
  }
  const now: Tally = { ...tally, left: tally.left + (held ? 0 : 1), late: tally.late + (held ? 1 : 0), got: tally.got + (held ? 1 : 0) }, sheet: Sheet = { shown, held, forged: false, kept: false, clock: false, tally: now };
  if (shown) yield* box(s, sheet, tally.both > 0);
  if (sheet.clock) note(s, 'count.clock'); if (sheet.forged) note(s, 'count.forged');
  const bench = yield* late(s, sheet, bell), { nights } = review({ pencil: shown && !sheet.forged, log: sheet.clock, bench }, now); note(s, 'count.nights', nights);
  yield* january(s, sheet, nights, bell);
});

/** In the middle of the river, with the pencil out. */
function* box(s: Scene, sheet: Sheet, both: boolean): Part {
  const { held, tally } = sheet;
  if (held) s.say(DELL, 'What’s thirty-nine?', { to: PRIYA }).say(PRIYA, 'How many people she’s left behind.', { to: DELL }).rest(.8).say(DELL, 'Was I going to be *forty*?').rest(1).say(DELL, 'I could get off.').say(NELL, 'We’re in the middle of the *river*, Dell.');
  const { a } = yield* s.ask('box', [
    held ? { id: 'same', say: 'Let it say thirty-nine', on: `p:${PRIYA}`, how: 'keep', weigh: true, aside: 'It’s what it is.' } : { id: 'forty', say: 'Let her write forty', on: `p:${PRIYA}`, how: 'signal', weigh: true, aside: 'He’s sitting on a box.' },
    ...(held ? [{ id: 'one', say: 'Put one more on the end', on: 'ferry.chart', how: 'write', weigh: true, aside: 'It was nearly him.' } as Act] : []),
    { id: 'log', say: 'Give her the log as well', on: 'ferry.shelf', how: 'give', weigh: true, aside: 'It’s when I really went. Every night. Nobody’s ever asked to see it.' },
  ], { self: held ? 'same' : 'forty', knew: ['the log'], touches: ['county', 'ferry'] });
  if (a !== 'one') { const found = review({ pencil: true, log: a === 'log' }, tally); sheet.kept = found.nights === CARRIED.length; sheet.clock = found.clock; } else sheet.forged = true;
  if (a === 'log') {
    s.thing('ledger', 'ferry.chart').me({ act: 'give', at: 'ferry.chart' }).does(PRIYA, 'read', { at: 'ferry.chart' }).say(PRIYA, `You’re *late*. You’ve been late ${say(tally.late)} times.`, { to: NELL }).say(NELL, 'There was somebody coming.').rest(1).see('She puts the book flat on the chart, next to the pencil, and runs a finger down each of them at once.').does(PRIYA, 'idle');
    s.say(PRIYA, both ? 'It’s never the same night. Except once.' : 'It’s never the same night.', { to: NELL }).say(NELL, both ? 'There was one seat.' : 'What isn’t?').say(PRIYA, 'The nights you’re late, nobody’s left. So who were they? The ones you were late for?').say(NELL, 'Whoever it was.').rest(.8).say(PRIYA, `It’s ${say(tally.got)}. And ${say(tally.left)}. That’s ${say(tally.got + tally.left)} people who needed there to be another boat.`);
    s.say(NELL, 'Then *keep* the other boat.').say(PRIYA, 'I can. They’ll see this column as well, though.').say(NELL, 'What do they do about that one?').say(PRIYA, 'They send you a clock.');
  } else if (a === 'forty') { s.does(PRIYA, 'write').hear('pencil').say(PRIYA, 'Forty.', { to: NELL }).rest(1.4).does(PRIYA, 'idle').say(PRIYA, 'I’ll put it through. You’ll get a letter. There’s generally a plaque.'); }
  else if (a === 'one') { s.me({ act: 'write', at: 'ferry.chart' }).hear('pencil', undefined, { at: 'ferry.chart' }).say(PRIYA, 'Who’s that one?', { to: NELL }).say(NELL, 'That’s Dell.').say(DELL, 'Hello.').say(PRIYA, 'Dell’s *here*.').say(DELL, 'I was nearly left.').rest(1.4).see('Priya looks at the pencil marks for a long time. She doesn’t write any of them down.').feels(PRIYA, -40, -40).say(PRIYA, 'Now I don’t know which of the others are people.', { to: NELL }); }
  else s.say(PRIYA, 'I could come back tomorrow.', { to: NELL }).say(NELL, 'And I’d leave somebody tomorrow, would I?').rest(1).say(PRIYA, 'No. I don’t suppose you would, now.');
}

/** Twenty-four minutes to eight, and everybody the number's about. Says how many of them she wrote down. */
function* late(s: Scene, sheet: Sheet, bell: number[]): Part<number> {
  const { held, shown, forged, kept } = sheet, on = { dell: !held, priya: false, tolly: false, doubt: forged }, all = CARRIED.reduce((a, b) => a + b, 0);
  s.moor('ferry', 'west').cut('ferry', NELL, 'ferry.perch', { t: T(19, 36), look: `p:${PRIYA}`, stance: 'sit', title: 'The same Tuesday', sub: 'Twenty-four minutes to eight', weather: 'haze', on: 'ferry' });
  s.put(PRIYA, 'ferry.top', { gaze: `p:${NELL}` }).thing('clipboard', `p:${PRIYA}`).thing('lantern', `p:${PRIYA}`, 'lit').put(TOLLY, 'ferry.far', { act: 'fold', gaze: `p:${NELL}` });
  s.put(HOLLIS, 'ferry.seat0', { stance: 'sit', act: 'fold' }).put(JO, 'ferry.seat1', { stance: 'sit', act: 'sleep' }).put(HOB, 'ferry.seat3', { stance: 'sit' }).put(LINUS, 'ferry.seat4', { stance: 'sit' }).put(GUS, 'ferry.seat6', { stance: 'sit' }).thing('ledger', 'ferry.book');
  if (!held) s.put(DELL, 'ferry.seat2', { stance: 'sit', gaze: `p:${NELL}` }).thing('box', 'ferry.tuba');
  s.see('The top deck, back at the yard, in the dark. There’s one long bench up here, with the numbers painted on. Priya got off at the landing an hour ago. She’s come back over with a lamp.');
  s.say(PRIYA, 'I’ve never been on this one. I’ve only got the *numbers* for it.', { to: NELL }).say(PRIYA, `It’s ${say(all)} people a week.`).say(NELL, `It’s the same ones, Priya. That’s Hollis. He’s five of them.`, { to: PRIYA }).say(HOLLIS, 'Evening.', { to: PRIYA });
  if (forged) s.looks(PRIYA, `p:${HOLLIS}`).say(PRIYA, 'Excuse me. Are you a person?', { to: HOLLIS }).rest(.8).say(HOLLIS, 'Yes.', { to: PRIYA }).say(HOB, 'So far.', { to: PRIYA }).say(PRIYA, 'I have to ask, now.', { to: NELL });
  s.me({ look: 'ferry.place3' }).go(PRIYA, 'ferry.along', { gait: 'stroll', text: 'She goes along the bench with the lamp, and it does one face at a time.' }).say(PRIYA, 'One. Two. Is she all right?', { to: NELL }).say(NELL, 'That’s Jo. Somebody wakes her at the landing.').say(PRIYA, 'There isn’t a three.');
  if (held) s.me({ look: 'ferry.place3' }).say(NELL, 'That’s Dell’s. He sat it off.').rest(.6).say(PRIYA, 'Where *is* he?', { to: NELL }).say(NELL, 'Home. I *took* him.').rest(1);
  else s.say(DELL, 'No. I sat it off.', { to: PRIYA });
  s.does(PRIYA, 'write').hear('pencil', undefined, { at: `p:${PRIYA}` }).say(PRIYA, `${up(counted(on))}.`, { to: NELL }).does(PRIYA, 'idle');
  if (!held) s.rest(.6).me({ look: `p:${DELL}` }).say(NELL, 'Why’d you stop running?', { to: DELL }).say(DELL, 'I thought you’d go.', { to: NELL }).say(NELL, 'I *did* go.').say(DELL, 'Well, then.').rest(.8).say(NELL, 'Half the time I wait.').say(DELL, 'I know. It’s *awful*.');
  if (kept) { yield* told(s, sheet); return counted(on); }

  while (counted(on) < COUNTY.floor && !(on.priya && on.tolly)) {
    s.me({ look: 'ferry.place6' }); const n = counted(on), { a } = yield* s.ask('bench', [
      ...(on.priya ? [] : [{ id: 'you', say: '“You didn’t count you”', on: `p:${PRIYA}`, how: 'talk', weigh: true, aside: 'There’s a place. It’s between Gus and Linus.' } as Act]),
      ...(on.tolly ? [] : [{ id: 'tolly', say: '“Sit down, Tolly”', on: held ? 'ferry.place3' : 'ferry.place6', how: 'signal', weigh: true, aside: 'He’s nineteen. I’ve never seen him sit.' } as Act]),
      { id: 'go', say: '“That’s everybody, Tolly”', on: `p:${TOLLY}`, how: 'signal', weigh: true, aside: n === COUNTY.floor - 1 ? 'Six. It’s so nearly a Tuesday.' : `${up(n)}. That’s Tuesdays, then.` },
    ], { self: 'go', knew: [`${say(n)} on the bench`], touches: ['ferry', 'county'] });
    if (a === 'go') break;
    if (a === 'you') {
      on.priya = true; s.say(PRIYA, 'I’m *working*.', { to: NELL }).say(NELL, 'You’re on my boat.', { to: PRIYA }).me({ look: `p:${PRIYA}` }).thing('lantern', 'ferry.lamp', 'lit').go(PRIYA, 'ferry.seat5', { stance: 'sit', text: 'There’s a big gray book on it. She has to pick that up first.' }).thing('ledger', `p:${PRIYA}`).rest(.6).say(LINUS, 'I’ll have that.', { to: PRIYA }).say(GUS, 'Linus.', { to: LINUS }).say(LINUS, 'She’s from the *county*, Gus.', { to: GUS }).thing('ledger', `p:${LINUS}`);
      s.hear('pencil', undefined, { at: `p:${PRIYA}` }).say(PRIYA, `${up(counted(on))}.`, { to: NELL });
      if (counted(on) < COUNTY.floor && shown && !forged) s.rest(.8).say(PRIYA, 'So that’s one short. And the other one was one short.', { to: NELL }).me({ look: 'ferry.place3' }).say(NELL, 'It’s the same *one*.').rest(1);
    } else {
      on.tolly = true; const seat = held ? 'ferry.seat2' : 'ferry.seat5'; s.say(TOLLY, 'I’ve got the *rope*.', { to: NELL }).say(NELL, 'Sit *down*, Tolly.', { to: TOLLY }); if (!held) s.thing('ledger', `p:${LINUS}`); s.go(TOLLY, seat, { stance: 'sit' });
      if (forged) s.rest(.6).say(PRIYA, 'That’s Tolly.', { to: NELL }).say(NELL, 'He’s in a seat.').say(PRIYA, 'It’s *Tolly*, Nell.').rest(1).say(PRIYA, 'I’d have let you have him. Before the pencil.').go(TOLLY, 'ferry.far', { gait: 'walk' });
      else s.say(PRIYA, 'He *works* here.', { to: NELL }).say(TOLLY, 'Not sitting down, I don’t.', { to: PRIYA }).rest(.8).hear('pencil', undefined, { at: `p:${PRIYA}` }).say(PRIYA, `${up(counted(on))}.`, { to: NELL });
    }
  }
  const n = counted(on), full = n >= COUNTY.floor; if (full && on.priya) note(s, 'count.priya'); if (full && on.tolly) note(s, 'count.tolly');
  if (full && on.tolly) { yield* rope(s); return n; }
  if (full) s.rest(1).looks(PRIYA, 'ferry.place3').say(PRIYA, 'I thought seven would look like more.', { to: HOLLIS }).say(HOLLIS, 'It does on a Friday.', { to: PRIYA });
  else s.say(PRIYA, 'They’re very *nice* people.', { to: NELL }).say(NELL, 'I said that.');
  s.rest(.8).fade('black', 1.6).hear('bell', undefined, { at: 'ferry.bell', beats: bell, gain: .8 }); return n;
}

/** The boat's been saved already. It's only a question of what Dell's told about it, or of what goes in the book. */
function* told(s: Scene, sheet: Sheet): Part {
  if (sheet.clock) {
    s.me({ look: `p:${PRIYA}` }); if (sheet.held) s.thing('lantern', 'ferry.lamp', 'lit').thing('ledger', `p:${PRIYA}`);
    if (sheet.held) s.say(PRIYA, 'What time did you really go? The first time.', { to: NELL }).say(NELL, 'Fourteen minutes past.', { to: PRIYA }).say(PRIYA, 'Who for?').say(NELL, 'You *know* who for. He was standing next to you.').does(PRIYA, 'write').hear('pencil', undefined, { at: `p:${PRIYA}` }).see('She writes it in the log, after the minutes. DELL. It’s the only name in the book.').does(PRIYA, 'idle').say(NELL, 'It still says late.').say(PRIYA, 'It says Dell.').rest(1.2);
    else s.say(PRIYA, 'Which one’s he? On the chart?', { to: NELL }).say(NELL, 'The last one.', { to: PRIYA }).does(PRIYA, 'write').hear('pencil', undefined, { at: `p:${PRIYA}` }).see('She’s copied all forty of them onto the form, in fives. She writes his name by the last one, very small, and turns it around so that he can see.').does(PRIYA, 'idle').say(DELL, 'Is that *me*?', { to: NELL }).say(NELL, 'That’s you.', { to: DELL }).say(DELL, 'I look thin.').rest(1.2);
    s.fade('black', 1.6); return;
  }
  s.say(DELL, 'Why’s she counting us?', { to: NELL }).say(NELL, 'They were going to stop it.', { to: DELL }).say(DELL, 'Stop *this* one? When?').say(PRIYA, 'New Year’s.', { to: DELL }).say(DELL, 'When did they decide not to?', { to: PRIYA }).say(PRIYA, 'About ten past six.', { to: DELL }).rest(.6).me({ look: `p:${DELL}` });
  const { a } = yield* s.ask('dell', [
    { id: 'told', say: 'Let her tell him why', on: `p:${PRIYA}`, how: 'signal', weigh: true, aside: 'He’ll be unbearable.' },
    { id: 'rule', say: '“When I ring, I’ve gone”', on: `p:${DELL}`, how: 'talk', weigh: true, aside: 'Every time. He’d know where he was, and so would I.' },
  ], { self: 'told', knew: ['he was the fortieth'], touches: ['dell', 'ferry'] });
  note(s, 'count.told', a === 'told');
  if (a === 'told') s.say(PRIYA, 'You were the fortieth.', { to: DELL }).say(DELL, 'I was *what*?', { to: PRIYA }).say(PRIYA, 'Left behind. Since June. There had to be forty.').rest(.8).feels(DELL, 60, 80).say(DELL, 'I *saved* it?', { to: NELL }).say(NELL, 'You stood on a pier, Dell.', { to: DELL }).say(DELL, 'I stood on it really *well*.').say(HOLLIS, 'Well done.', { to: DELL });
  else s.say(DELL, 'Every time?', { to: NELL }).say(NELL, 'Every time.', { to: DELL }).say(DELL, 'Even if you can *see* me?').rest(1.2).say(NELL, 'Even if I can see you.').feels(DELL, 50, 40).say(DELL, 'Then I’ll *run*.');
  s.rest(1).fade('black', 1.6);
}

/** Seven people sitting down, one of whom does the rope. */
function* rope(s: Scene): Part {
  s.rest(.6).say(JO, 'Who’s doing the rope?', { to: NELL }).rest(.8).fade('black', .5).cut('ferry', NELL, 'ferry.bitt', { t: T(19, 40), look: 'bollardStern', stance: 'crouch', on: 'ferry', keep: true }).thing('warp', 'ferry.mooring', 'fast').fade('clear', .5);
  yield* s.ask('rope', [{ id: 'cast', say: 'Do the rope', on: 'ferry.mooring', how: 'pull', aside: 'I’ve only ever been the one who says so.' }], { self: 'cast' });
  s.me({ act: 'pull', at: 'ferry.mooring' }).hear('rope', undefined, { at: 'ferry.mooring' }).say(TOLLY, 'OTHER WAY, NELL.', { via: 'far' }).me({ act: 'pull', at: 'ferry.mooring', look: 'bollardStern' }).hear('rope', undefined, { at: 'ferry.mooring' }).thing('warp', 'ferry.mooring', 'off').hear('splash', undefined, { at: 'bollardStern', gain: .5 }).me({ stance: 'stand', look: 'bollardStern' }).ride('ferry', T(19, 40), T(19, 49), 'west').until(T(19, 41)).see('It comes off all at once. The pier starts to go by.').rest(1.2).say(PRIYA, 'NELL? WHO’S *DRIVING*?', { via: 'far' }).rest(.4).fade('black', .8);
}

function* january(s: Scene, sheet: Sheet, nights: number, bell: number[]): Part {
  const sub = 'Twenty to eight at night', { kept, clock } = sheet;
  if (!kept) {
    s.moor('ferry', 'east').moor('launch', 'west').cut('landing', NELL, 'landing.gangway', { t: N(19, 40), look: 'pier.post', title: 'The first Monday in January', sub, weather: 'fair' }).thing('glim', 'pier.post').put(PRIYA, 'landing.look', { act: 'fold', gaze: 'pier.post' });
    s.see(`The landing, and Priya. There isn’t a seven-forty${nights > 1 ? ' on a Monday' : ''}. Right across the river, on the end of the yard pier, somebody’s got a lamp.`).say(PRIYA, 'It’s Dell. He was inventorying something.', { to: NELL });
    if (nights > 1) s.say(PRIYA, 'There’s one tomorrow.', { to: NELL }).say(NELL, 'It isn’t tomorrow, Priya.'); else s.say(NELL, 'When’s the launch?').say(PRIYA, 'Half past ten.');
    s.rest(1).say(PRIYA, 'I’m not here, by the way. I’ve left my clipboard on the bus.').me({ look: 'pier.post' });
    const { a } = yield* s.ask('after', [
      { id: 'over', say: 'Go and get him', on: 'pier.post', how: 'walk', weigh: true, aside: 'She isn’t insured after seven. Not on a Monday.' },
      { id: 'home', say: 'Go home', on: 'landing.step', how: 'leave', weigh: true, aside: 'If I go once I’ll have to go every time.' },
    ], { self: 'home', touches: ['dell', 'ferry'] });
    note(s, 'count.went', a === 'over');
    if (a === 'home') {
      s.go(PRIYA, 'landing.root', { gait: 'walk', meanwhile: true }).me({ mark: 'landing.crate', stance: 'sit', look: 'pier.post' }).see('You get as far as the crate at the end. It’s what people sit on to fish.').rest(.6).think('I’ll go in a minute.').rest(.6);
      s.until(N(21, 5)).thing('glim', null).rest(.35).thing('glim', 'pier.post').see('Somebody goes past in front of it, over there, and comes back.').until(N(22, 30)).hear('bell', 'The launch, at half past ten.', { at: 'pier.end', beats: [0, 60], gain: .25 }).rest(.6);
      s.thing('glim', null).rest(1.4).thing('glim', 'launch.lamp').ride('launch', N(22, 31), N(22, 47), 'west').until(N(22, 37)).see('It goes out. Then it’s lit again, lower down, and coming this way.').rest(.6).think('He’d only want to know what I was doing here.').rest(1.4); return;
    }
    s.cut('ferry', NELL, 'ferry.wing', { t: N(19, 54), look: `p:${DELL}`, weather: 'fair', on: 'ferry' }).moor('ferry', 'west').put(DELL, 'pier.gang', { gaze: `p:${NELL}`, act: 'carry' }).thing('box', `p:${DELL}`).thing('lantern', 'pier.post', 'lit');
    s.say(DELL, 'I THOUGHT THERE WASN’T ONE.', { via: 'far' }).say(NELL, 'THERE ISN’T.').rest(1.2).hear('gangway', undefined, { at: 'ferry.tolly' }).go(DELL, 'ferry.tolly', { gaze: 'ferry.steps' });
    s.me({ mark: 'ferry.nell', stance: 'helm', look: 'ferry.ahead' }).hear('step', undefined, { at: 'ferry.steps', beats: [0, 32, 64, 96, 128] }).put(DELL, 'ferry.fare', { act: 'carry', gaze: 'ferry.ahead' }).thing('box', `p:${DELL}`).rest(1).me({ look: `p:${DELL}` });
    s.see('He stands next to you with his box and looks straight ahead, like somebody in an elevator.').rest(1.4).ride('ferry', N(19, 57), N(20, 6), 'west').until(N(19, 58)).rest(1); return;
  }
  const proud = noted(s.world, 'count.told') === true;
  s.moor('ferry', 'west').cut('ferry', NELL, 'ferry.nell', { t: N(19, 38), look: clock ? 'ferry.clock' : 'ferry.plaque', stance: 'helm', title: 'The first Monday in January', sub, weather: 'fair', on: 'ferry' }).put(TOLLY, 'ferry.tolly', { act: 'coil', at: 'ferry.line' }).put(HOLLIS, 'ferry.seat0', { stance: 'sit', act: 'fold' }).put(HOB, 'ferry.seat3', { stance: 'sit' }).put(LINUS, 'ferry.seat4', { stance: 'sit' });
  if (!clock) {
    s.thing('plaque', 'ferry.plaque').see('There’s a brass plaque on the back wall now. THIS SAILING RETAINED. Tolly’s hung his hat on it.');
    if (proud) s.put(DELL, 'ferry.backSide2', { gaze: `p:${NELL}` }).thing('box', 'ferry.shelf').say(DELL, 'I let the ten past six go.', { to: NELL }).say(NELL, 'Did you *miss* it?', { to: DELL }).say(DELL, 'I *let* it go. I was right there. Somebody’s got to.').say(NELL, 'It’s *saved*, Dell. It’s got a plaque.').rest(.8).say(DELL, 'That’s when they get you.');
    else s.put(EMMETT, 'ferry.backSide2', { gaze: `p:${NELL}` }).say(NELL, 'Where’s Dell?', { to: TOLLY }).say(TOLLY, 'HE GOT THE OTHER ONE. HE HEARD YOU GO, AND HE *RAN*.', { via: 'far' }).rest(.6).say(EMMETT, 'I heard you go, too.', { to: NELL }).say(NELL, 'I saw you.', { to: EMMETT }).say(EMMETT, 'I was nearly at the rope.').rest(.8).say(EMMETT, 'You waved.').say(NELL, 'I’d *rung*, Emmett.').rest(1).say(EMMETT, 'It’s a nice bell.');
    const { p } = yield* s.ask('after', [{ id: 'ring', say: 'Ring off', on: 'ferry.cord', how: 'pull', play: 'bell' }], { self: 'ring' }); s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: strikes(p, bell), gain: 1 }).ride('ferry', N(19, 40), N(19, 49), 'west').rest(1.6); return;
  }
  s.put(DELL, 'pier.run2', { act: 'carry', gaze: 'ferry' }).thing('box', `p:${DELL}`).hear('tick', undefined, { at: 'ferry.clock', gain: .5 }).see('There’s a new clock on the wheelhouse wall, with a slot in it. BELLS TO THE MINUTE. BY ORDER. Every time you ring, it prints a piece of paper.');
  s.say(NELL, 'Dell’s running.', { to: TOLLY }).say(TOLLY, 'HE KNOWS WHEN YOU’RE GOING.', { via: 'far' }).go(DELL, 'pier.run1', { gait: 'run' }).until(N(19, 40)).hear('tick', 'The clock clears its throat.', { at: 'ferry.clock' });
  const { a } = yield* s.ask('after', [
    { id: 'ring', say: 'Ring off', on: 'ferry.cord', how: 'pull', play: 'bell', weigh: true, aside: 'To the minute. He’s about twenty yards short.' },
    { id: 'wait', say: 'Let it print', on: 'ferry.clock', how: 'wait', weigh: true, aside: 'It’ll say so. It’ll say so in ink.' },
  ], { self: 'wait', touches: ['dell', 'ferry'] });
  note(s, 'count.went', a === 'wait');
  if (a === 'ring') { s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: bell, gain: 1 }).ride('ferry', N(19, 40), N(19, 49), 'west').thing('strip', 'ferry.clock').hear('pencil', 'DEPARTED 7:40. It’s very pleased with itself.', { at: 'ferry.clock' }).rest(1).think('There’s still room for one more, down the side of the chart.').rest(1.4); return; }
  s.until(N(19, 41)).thing('strip', 'ferry.clock').hear('pencil', 'NOT DEPARTED 7:40. REASON. And then a dotted line.', { at: 'ferry.clock' }).put(DELL, 'ferry.beside', { act: 'carry', gaze: `p:${NELL}` }).thing('box', `p:${DELL}`).hear('breath', undefined, { at: `p:${DELL}` }).say(DELL, 'Is that thing *talking* to you?', { to: NELL });
  yield* s.ask('reason', [{ id: 'write', say: 'Give it a reason', on: 'ferry.clock', how: 'write' }], { self: 'write' });
  s.thing('strip', 'me').me({ act: 'write', at: 'me' }).hear('pencil').see('You write DELL.').thing('strip', 'ferry.clock').say(DELL, 'You can’t put *me*.').say(NELL, 'They asked.').rest(1).hear('bell', undefined, { at: 'ferry.bell', beats: bell, gain: 1 }).ride('ferry', N(19, 41), N(19, 50), 'west').until(N(19, 44)).say(NELL, 'Priya says they’ve had a meeting. They want to know what an Osric is.', { to: DELL }).rest(1.4);
}
