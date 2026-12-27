// Nell, four children, and a piece of river that isn't there yet. Whoever is
// aboard when it comes up gets to say what it's called.
import { BAR, floats, pole } from '../../core/afternoons/tide.ts';
import { at, DAY } from '../../core/clock.ts';
import { NELL, PIM, WREN } from '../../core/evening.ts';
import { KNOCK, strikes } from '../../core/rhythm.ts';
import type { Act, Script } from '../../core/scene.ts';
import type { World } from '../../core/world.ts';
import { cap } from '../folk.ts';
import { many, say, who } from '../tell.ts';
import { noon, note, noted } from './noon.ts';

const ODIE = who('odie'), TAM = who('tam'), BRAM = who('bram'), LOTTIE = who('lottie');
export const LOWWATER = at(3, 165);
/** What it says on the chart, for whoever looks. */
export const island = (w: World): string | undefined => noted(w, 'lowwater.name') as string | undefined;
const up = (n: number): string => cap(say(n));

export const lowwater: Script = noon('lowwater', function* (s) {
  const w = s.world, bell = w.story.bell.length ? w.story.bell : [...KNOCK], clock = noted(w, 'count.clock') === true, min = () => s.t - LOWWATER;
  s.ride('ferry', LOWWATER - 300 * DAY, LOWWATER + 301 * DAY, 'east').moor('launch', 'west');
  s.set('spit', { height: 0 }).cut('spit', NELL, 'ferry.nell', { t: LOWWATER + 13 * 60 + 30, look: 'ferry.ahead', stance: 'helm', title: 'A Saturday in June', sub: 'Between the quarter to one and the half past four', weather: 'fair', on: 'ferry' });
  s.put(PIM, 'ferry.beside', { gaze: 'ferry.ahead' }).put(ODIE, 'ferry.radioSide2', { act: 'fold', gaze: `p:${NELL}` }).put(WREN, 'ferry.leftSide2', { act: 'read', at: 'ferry.chart' }).put(TAM, 'ferry.rightSide2', { act: 'hop' }).thing('pole', `p:${PIM}`);
  s.see('The Soonest, out in the middle of the Cut with her engine idling. Four children in the wheelhouse. The one by the door’s got a long striped pole.');
  s.say(PIM, `${up(pole(min()))}.`, { to: NELL }).say(NELL, 'And what does she draw?', { to: PIM }).say(PIM, 'Forty.').say(TAM, 'Forty *what*?').say(PIM, 'Inches. If it gets to forty we’re not a boat.');
  s.say(ODIE, 'I’m only here to look after Tam.', { to: NELL }).think('He’s twelve. I get them for about two more summers after they start saying that.');
  s.say(WREN, 'CHEESE. MY DAD’S BACK. PLEASE LET ME DRIVE.', { how: 'reading the chart' }).say(WREN, 'That’s not a name.', { to: NELL }).say(NELL, 'It’s an island. Whoever’s aboard when it comes up gets to name it.').say(WREN, 'Who named *that*?').say(NELL, 'Ari. He was six.').rest(.8).say(NELL, 'He wasn’t naming it.');
  yield* s.ask('bring', [{ id: 'bring', say: 'Bring her up to where it’ll be', on: 'ferry.wheel', how: 'steer', play: 'steer', cost: 20 }], { self: 'bring' });
  s.say(PIM, `${up(pole(min()))}.`, { to: NELL }).say(PIM, 'That’s six inches in twenty minutes. So we’ve got forty minutes.').say(NELL, 'It isn’t a tap, Pim. It’s more like a bath.').say(PIM, 'What does a bath do?').say(NELL, 'Goes along, and goes along. And then it goes.');
  s.until(LOWWATER + BAR.high + BAR.sand).set('spit', { height: 1 }).me({ look: 'sand.tam' }).see('It’s like watching somebody get out from under a blanket. There’s a line on the water, and then the line’s the color of a lion.').say(PIM, `${up(pole(min()))}.`).say(TAM, 'IT’S *THERE*.');
  s.out(TAM).out(WREN).out(ODIE).hear('splash', 'Three of them are over the side before you’ve said anything about shoes.', { at: 'ferry.shore' }).put(TAM, 'sand.tam', { act: 'hop' }).put(WREN, 'sand.wren', { act: 'watch' }).put(ODIE, 'sand.odie', { act: 'hide' });

  const seen = [
    () => { s.say(TAM, 'I’M THE TALLEST.', { via: 'far' }).see('Tam’s found the highest part, and is standing on it with her arms up.'); },
    () => { s.put(ODIE, 'sand.odie', { act: 'hop' }).see('Odie Hallow, who’s only here to look after Tam, has got a shoe in each hand.'); },
    () => { s.put(WREN, 'sand.wren', { stance: 'crouch', act: 'listen' }).say(WREN, 'IT’S FIZZING.', { via: 'far' }); },
  ];
  let i = 0, stuck = false;
  for (;;) {
    const last = i === seen.length, deep = pole(min());
    if (i) s.say(PIM, `${up(deep)}.`, { to: NELL }); if (last) s.rest(1.2).say(PIM, 'Do you think it’s warm?', { to: NELL }).say(NELL, 'What?').say(PIM, 'The sand.').rest(.8).say(PIM, `${up(deep)}.`);
    const { a, p } = yield* s.ask('sand', [
      last ? { id: 'pole', say: 'Take the pole off her', on: `p:${PIM}`, how: 'take', weigh: true, aside: 'Somebody’s got to hold it. It’s always her.' } : { id: 'let', say: 'Let them be', on: 'sand.sky', how: 'look', cost: 5 },
      { id: 'ring', say: 'Ring for them', on: 'ferry.cord', how: 'pull', play: 'bell', weigh: true, aside: last ? 'Two inches, and four minutes to get three children off a beach.' : 'It takes four minutes to get three children off a beach.' },
    ] as Act[], { self: () => i >= 2 ? 'ring' : 'let', knew: [`${deep} on the pole`], touches: ['ferry', 'children'] });
    if (a === 'pole') { stuck = true; break; }
    if (a === 'ring') { const b = strikes(p, bell); s.me({ act: 'pull', at: 'ferry.cord' }).hear('bell', undefined, { at: 'ferry.bell', beats: b, gain: 1 }); break; }
    seen[i++]();
  }
  const kids = [TAM, WREN, ODIE, PIM]; let ends: Record<number, string> = {};
  if (!stuck) {
    s.say(ODIE, 'ONE MORE MINUTE.', { via: 'far' }).until(s.t + BAR.boarding); const up4 = pole(min()), dry = min() - BAR.high - BAR.sand;
    s.hear('gangway', undefined, { at: 'ferry.steps' }).put(TAM, 'ferry.rightSide2', { act: 'hop' }).put(WREN, 'ferry.leftSide2', { gaze: 'ferry.chart' }).put(ODIE, 'ferry.backSide2', { act: 'hide' }).me({ look: `p:${PIM}` }).say(PIM, `${up(up4)}.`, { to: NELL });
    if (up4 <= BAR.draws + 1) s.hear('coupling', 'She comes off the bottom with a noise like a boot coming out of mud.', { at: 'ferry.deck', gain: .6 }).say(PIM, 'That was *one inch*.').say(NELL, 'That was plenty.');
    else s.see('You bring her around. There’s sand all over the wheelhouse floor.');
    ends = { [TAM]: 'I ONLY HAVE ONE SHOE', [WREN]: i >= 3 ? 'IT WAS TELLING ME SOMETHING' : 'WE JUST GOT HERE', [ODIE]: i >= 2 ? 'DON’T TELL MOM ABOUT THE SHOES' : 'I’M NOT NAMING IT', [PIM]: `${many(dry).toUpperCase()} MINUTES` };
    note(s, 'lowwater.minutes', dry);
  } else {
    const off = floats(min()), T = (h: number, m: number) => LOWWATER + h * 60 + m; note(s, 'lowwater.stuck');
    s.thing('pole', 'me').say(NELL, 'Go and see.', { to: PIM }).go(PIM, 'ferry.steps', { gait: 'run' });
    s.cut('spit', NELL, 'spit.edge', { t: Math.max(T(14, 20), s.t + 14), look: 'sand.pim', weather: 'fair' }).put(TAM, 'sand.tam', { act: 'hop' }).put(WREN, 'sand.wren', { stance: 'crouch', act: 'sand' }).put(ODIE, 'sand.odie', { act: 'hop' }).put(PIM, 'sand.pim', { act: 'hop' }).thing('pole', 'me');
    s.see('Pim Roe’s running round and round in a circle with her arms out. She doesn’t seem to be counting it.').rest(1.4).looks(PIM, 'ferry').say(PIM, 'Nell? What’s she on?', { to: NELL }).say(NELL, 'Forty.', { to: PIM }).say(PIM, 'She *draws* forty.').say(NELL, 'She does.').say(PIM, 'So how’s she floating?').rest(1).say(NELL, 'She isn’t.');
    s.go(TAM, 'sand.near', { gait: 'run', gaze: `p:${NELL}` }).say(TAM, 'Are we *stuck*?', { to: NELL }).say(NELL, `Till about twenty past nine.`, { to: TAM }).rest(.8).does(ODIE, 'clap').see('Nobody says anything. Then all four of them start screaming, and it takes you a second to understand that it’s joy.');
    s.think('That’s the four-thirty gone, and the ten past six, and the seven-forty.');
    s.put(BRAM, 'launch.helm', { stance: 'helm' }).ride('launch', T(14, 8), T(14, 44), 'west');
    const { a } = yield* s.ask('stuck', [
      { id: 'bram', say: 'Shout for Bram', on: 'spit.west', how: 'talk', weigh: true, aside: 'He’ll take my people over for me. He’ll tell everybody he ever meets.' },
      { id: 'boots', say: 'Take your boots off', on: 'me', how: 'leave', weigh: true, aside: 'It’s a Saturday. There’s a road.' },
    ], { self: 'bram', knew: ['the four-thirty', 'the ten past six'], touches: ['ferry', 'bram'] });
    note(s, 'lowwater.bram', a === 'bram');
    if (a === 'bram') s.say(NELL, 'BRAM.').rest(1.2).say(BRAM, 'IS THAT THE *SOONEST*?', { via: 'far' }).say(NELL, 'YOU KNOW IT IS.').say(BRAM, 'ONLY SHE LOOKS A BIT LATE.', { via: 'far' }).rest(.8).say(NELL, 'WILL YOU TAKE MY HALF PAST FOUR?').say(BRAM, 'I’VE BEEN WAITING THIRTY YEARS TO TAKE YOUR HALF PAST FOUR.', { via: 'far' });
    else s.see('You sit down on the edge of the river and pull them off. Nobody over there would believe it. You hope nobody’s got a telescope.').say(TAM, 'Your feet are really *white*.', { to: NELL }).say(NELL, 'They don’t get out much.');
    s.fade('black', 1.6).cut('spit', NELL, 'ferry.radioSide2', { t: T(20, 40), look: `p:${TAM}`, title: 'Twenty to nine', sub: 'The same Saturday', weather: 'fair', on: 'ferry' }).thing('pole', null);
    s.put(TAM, 'ferry.nell', { stance: 'helm', gaze: 'ferry.ahead' }).put(PIM, 'ferry.leftSide2', { gaze: `p:${TAM}` }).put(WREN, 'ferry.beside', { gaze: 'ferry.ahead' }).put(ODIE, 'ferry.rightSide2', { act: 'eat' });
    s.see('They’ve each had a turn at the wheel. There’s nothing to hit. It’s Tam’s turn again.').say(NELL, 'Where are you taking us?', { to: TAM }).say(TAM, 'There.', { to: NELL }).say(NELL, 'We’re *there*.').say(TAM, 'I know. I’m good at it.');
    s.think('I taught Ari to swim off this. It was called something else then.');
    if (clock) { const n = T(20, 40) - T(16, 30); note(s, 'lowwater.strip', n); s.thing('strip', 'ferry.clock').say(PIM, `It’s done ${many(n)}.`, { to: NELL }).see('The county’s clock has been printing since half past four, once a minute. NOT DEPARTED. NOT DEPARTED. NOT DEPARTED. The children have laid it all the way around the island, with shells on it.').say(ODIE, 'What happens if it runs out?').say(NELL, 'I expect they send a man.'); }
    s.until(LOWWATER + off).hear('coupling', 'Something lets go, a long way down, and the floor’s a boat again.', { at: 'ferry.deck', gain: .5 }).say(PIM, 'Forty-*one*!');
    ends = { [TAM]: 'ARE WE STUCK', [WREN]: 'NOBODY DO ANYTHING', [ODIE]: 'I’M STILL ONLY LOOKING AFTER TAM', [PIM]: 'I FORGOT TO COUNT' };
    s.put(TAM, 'ferry.backSide2', { act: 'hop' }).me({ mark: 'ferry.nell', stance: 'helm', look: `p:${WREN}` }).thing('strip', null);
  }
  s.say(NELL, 'Quick, then. Before it’s gone. What are we calling it?');
  const { a: whom } = yield* s.ask('name', kids.map(k => ({ id: s.name(k).toLowerCase(), say: `Ask ${s.name(k)}`, on: `p:${k}`, how: 'talk', weigh: true }) as Act), { self: 'tam', touches: ['chart'] });
  const child = kids.find(k => s.name(k).toLowerCase() === whom)!, name = ends[child]; note(s, 'lowwater.name', name); note(s, 'lowwater.child', whom);
  const line: Record<string, string> = { 'I ONLY HAVE ONE SHOE': 'I only have one shoe!', 'I’M NOT NAMING IT': 'I’m *not* naming it.', 'DON’T TELL MOM ABOUT THE SHOES': 'Don’t tell Mom about the shoes.', 'IT WAS TELLING ME SOMETHING': 'Wait. It was telling me something.', 'WE JUST GOT HERE': 'We just *got* here.', 'ARE WE STUCK': 'Are we stuck *now*?', 'NOBODY DO ANYTHING': 'Nobody do anything. It was perfect. Nobody do anything.', 'I’M STILL ONLY LOOKING AFTER TAM': 'I was only looking after Tam.', 'I FORGOT TO COUNT': 'I don’t know. I forgot to count.' };
  s.say(child, line[name] ?? `${cap(name.toLowerCase())}. I timed it.`, { to: NELL });
  yield* s.ask('chart', [{ id: 'write', say: 'Write it down exactly', on: 'ferry.chart', how: 'write' }], { self: 'write' });
  s.me({ act: 'write', at: 'ferry.chart' }).hear('pencil', undefined, { at: 'ferry.chart' }).see(`${name}. It goes next to PLEASE LET ME DRIVE.`);
  if (!stuck) { s.say(PIM, 'Do you ever get out and stand on them?', { to: NELL }).rest(1).say(NELL, 'Somebody’s got to hold the boat.').say(PIM, 'That’s what I thought.'); return; }
  s.cut('landing', NELL, 'landing.gangway', { t: LOWWATER + floats(14 * 60 + 20) + 14, look: noted(w, 'lowwater.bram') ? `p:${BRAM}` : `p:${LOTTIE}`, weather: 'fair' }).moor('ferry', 'east');
  if (noted(w, 'lowwater.bram')) s.moor('launch', 'east').put(BRAM, 'path.pierjo', { act: 'fold', gaze: `p:${NELL}` }).say(BRAM, 'Three trips. Forty-one people. I said the same thing to all of them.', { to: NELL }).say(NELL, 'What did you say?', { to: BRAM }).say(BRAM, '“She’s been held up.”').rest(1.4).say(BRAM, 'I didn’t say by who.');
  else { s.put(LOTTIE, 'path.pierjo', { gaze: `p:${NELL}` }).does(LOTTIE, 'sigh').say(LOTTIE, 'I walked around by the rail bridge.', { to: NELL }).rest(1).say(NELL, 'Lottie. I’m—').say(LOTTIE, 'You could hear them the whole way. All the way down one side and all the way back up the other.').rest(1.2).say(LOTTIE, 'Fourteen miles, I was *so* angry. And then about the bridge I thought, well, *somebody’s* having a nice time.'); }
  s.rest(1.6);
});
