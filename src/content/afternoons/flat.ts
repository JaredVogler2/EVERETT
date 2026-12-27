// Walt Dray's truck goes to the station, same as the bus, sooner. This morning
// it's standing across the only road there is on three good wheels, with five
// people sitting in the back. Behind it is the bus.
import { fix, ROAD, spare, type Way } from '../../core/afternoons/tire.ts';
import { at, clockText } from '../../core/clock.ts';
import { KIT, RUTH } from '../../core/evening.ts';
import type { Scene, Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { minutesOf, say, who } from '../tell.ts';
import { noon, note, noted } from './noon.ts';

const WALT = who('walt'), IMOGEN = who('imogen'), TEO = who('teo'), CASS = who('cass'), OSRIC = who('osric'), LOTTIE = who('lottie'), DOT = who('dot'), PRIYA = who('priya'), CORVIN = who('corvin');
/** Four of hers and five of his. */
const HERS = [KIT, IMOGEN, TEO, CASS], HIS = [OSRIC, LOTTIE, DOT, PRIYA, CORVIN];
export const FLAT = at(2, 191), OCTOBER = at(2, 289);

export const flat: Script = noon('flat', function* (s) {
  const w = s.world, M = (m: number) => FLAT + 8 * 60 + m, hm = (t: number) => clockText(t).replace(/ [ap]m$/, ''), turned = noted(w, 'thousand.told') === false, known = noted(w, 'thousand.done') === true;
  const inTruck = () => HIS.forEach((p, i) => s.put(p, `flat.b${i}`, { stance: 'sit', gaze: `p:${WALT}` })), inBus = () => HERS.forEach((p, i) => s.put(p, `flat.s${i}`, { stance: 'sit' }));
  const round = () => [...HERS, ...HIS].forEach((p, i) => s.put(p, `flat.r${i}`, { act: 'lift', gaze: 'flat.wheel' }));
  s.ride('bus', M(ROAD.stops - 20), M(ROAD.stops - 10), 'road').set('flat', { here: 'walt', up: 0, fixed: 0, soft: 0, painted: 0 }).cut('front', RUTH, 'flat.me', { t: M(ROAD.stops), look: 'flat.board', title: 'A Wednesday in July', sub: `${clockText(M(ROAD.stops))}, on the road out`, weather: 'fair' }).put(WALT, 'flat.walt', { act: 'hips', gaze: `p:${RUTH}` }); inTruck(); inBus();
  s.see('There’s a truck across the road, with one flat tire. There’s a board on the side of it. STATION. SAME AS THE BUS. SOONER.').say(RUTH, 'Morning, Walt.', { to: WALT }).say(WALT, 'I’ve got it in hand.', { to: RUTH }).say(RUTH, 'Have you got a jack?').rest(.8).say(WALT, 'It’s in *hand*, Ruth.');
  s.think('He’s had eleven of mine since Easter. I know all their names.');
  s.say(IMOGEN, 'Can’t you go around him?', { to: RUTH, via: 'far' }).say(RUTH, 'It’s soft. I went around, once. It took a tractor.', { to: IMOGEN }).say(LOTTIE, 'Is that the 8:42 we’re missing?', { to: WALT }).say(WALT, 'Nobody’s missing anything.', { to: LOTTIE });
  const { a } = yield* s.ask('way', [
    { id: 'hands', say: 'Get everybody off, both of them', on: `p:${HIS[0]}`, how: 'signal', weigh: true, aside: 'That’s nine people and one corner of a truck.' },
    { id: 'jack', say: 'Find him your jack', on: 'flat.locker', how: 'turn', weigh: true, aside: `It’s under all the coats. That’s ${minutesOf(fix('jack').minutes)}. We’ve got ${minutesOf(ROAD.train - ROAD.stops - ROAD.on)}.` },
    { id: 'ditch', say: 'Shove it off the road', on: 'flat.wheel', how: 'signal', weigh: true, aside: 'It’s what he’d do.' },
    { id: 'wait', say: 'Let him have it in hand', on: `p:${WALT}`, how: 'wait', weigh: true, aside: 'I could sit here all day. I’ve got a flask.' },
  ], { self: 'jack', knew: ['8:42', 'nine people'], touches: ['walt', 'ruth', 'train'] });
  const way = a as Way, f = fix(way, HERS.length + HIS.length), left = spare(f.minutes); note(s, 'flat.way', way); note(s, 'flat.train', left >= 0);
  let took = false;
  if (way === 'hands') {
    s.say(RUTH, 'Everybody off. Both lots.', { to: IMOGEN }).say(IMOGEN, 'I’ve paid.', { to: RUTH }).say(RUTH, 'I know you have.').put(WALT, 'flat.nuts', { stance: 'crouch', act: 'wrench', at: 'flat.wheel' }); round(); s.put(KIT, 'flat.kit', { gaze: `p:${RUTH}` }).me({ mark: 'flat.count', look: 'flat.wheel' }).see('Nine people stand around one corner of a truck and look at it. Nobody’s got a jacket on by now.');
    s.say(KIT, 'It’s about nine hundred pounds, that corner.', { to: RUTH }); pounds(s, known, turned); s.go(KIT, 'flat.r0', { gait: 'walk' }).put(KIT, 'flat.r0', { act: 'lift', gaze: 'flat.wheel' });
    yield* s.ask('three', [{ id: 'count', say: '“On three.”', on: 'flat.wheel', how: 'count' }], { self: 'count' });
    s.say(RUTH, 'One. Two.', { to: KIT }).say(DOT, 'On three, or after?', { to: RUTH }).say(RUTH, 'THREE.').hear('breath', undefined, { gain: .6 }).set('flat', { here: 'walt', up: 1 }).see('It comes up as if it had only been waiting to be asked.').say(WALT, 'Don’t put it down.', { to: KIT }).say(KIT, 'We *know* not to put it down.', { to: WALT }).hear('wrenchRail', undefined, { at: 'flat.wheel', gain: .5 }).rest(1.4);
  } else if (way === 'jack') s.me({ mark: 'flat.boot', look: 'flat.locker' }).see('You take out nine coats, a tuba stand, one ski, and the jack.').say(WALT, 'I’d have found one.', { to: RUTH }).say(RUTH, 'I know you would.', { to: WALT }).go(WALT, 'flat.nuts', { gait: 'walk' }).put(WALT, 'flat.nuts', { stance: 'crouch', act: 'wrench', at: 'flat.wheel' }).hear('wrenchRail', undefined, { at: 'flat.wheel', gain: .5 }).rest(1.6);
  else if (way === 'ditch') { s.say(RUTH, 'Is the brake off?', { to: WALT }).say(WALT, 'What for?', { to: RUTH }).say(RUTH, 'Everybody that wants the train, get behind it.', { to: OSRIC }); round(); s.hear('coupling', undefined, { at: 'flat.wheel', gain: .6 }).rest(.8).set('flat', { here: 'walt', soft: 1 }).see('It rolls off the road quite slowly, and goes into the soft up to its lamps, and stops there with its nose down, like somebody reading.').rest(1).say(WALT, 'That’s my *living*.', { to: RUTH }); }
  else s.me({ mark: 'flat.step', stance: 'sit', look: `p:${WALT}` }).see('He walks around it twice. He kicks it. He goes down the road, and comes back with a fence post.').rest(1.2).say(CASS, 'Is he all right?', { to: RUTH, via: 'low' }).say(RUTH, 'He’s got it in hand.', { to: CASS });
  s.until(M(ROAD.stops + f.minutes));
  if (way === 'ditch') { took = true; s.put(WALT, 'flat.walt', { act: 'fold', gaze: 'flat.board' }); HIS.forEach((p, i) => p === OSRIC ? s.put(p, 'flat.bus.outside', { gaze: `p:${RUTH}` }) : s.put(p, `flat.t${i}`, { stance: 'sit' })); HERS.forEach((p, i) => s.put(p, `flat.s${i}`, { stance: 'sit' })); }
  else { s.set('flat', { here: 'walt', fixed: 1 }).put(WALT, 'flat.walt', { gaze: `p:${RUTH}` }); inTruck(); inBus(); }
  s.see(left >= 0 ? `${hm(s.t)}. It’s seven minutes to the station. ${left === 1 ? 'That’s the train, with one to spare.' : `That’s the train, with ${say(left)} to spare.`}` : `${hm(s.t)}. It’s seven minutes to the station. You hear the 8:42 go, from here, a long way off, all of you at once.`).hear('horn', undefined, { gain: left >= 0 ? .1 : .3 });
  if (took) s.say(OSRIC, 'Do we pay you, or him?', { to: RUTH }).rest(1);
  // The part she's no good at. He wants to owe her something.
  s.say(WALT, way === 'wait' ? 'Told you.' : took ? 'Who’s going to get me *out*?' : 'I suppose I owe you one.', { to: RUTH });
  const { a: owe } = yield* s.ask('owe', [
    { id: 'none', say: way === 'wait' ? '“You did.”' : took ? '“I’ll send a tractor.”' : '“You don’t owe me anything.”', on: `p:${WALT}`, how: 'talk', aside: 'If he owes me one, I’ve got to have it back.' },
    { id: 'board', say: '“Take SOONER off the board.”', on: 'flat.board', how: 'signal', weigh: true, aside: 'It’s only the one word I mind.' },
  ], { self: 'none', touches: ['walt'] });
  const painted = owe === 'board' && !took; note(s, 'flat.board', painted);
  if (owe === 'board') s.say(WALT, took ? 'Take it off yourself. It’s in the *marsh*.' : 'It *is* sooner.', { to: RUTH }).rest(1).say(RUTH, took ? 'So it is.' : 'It was sooner. It’s behind a bus.', { to: WALT }); else if (!took && way !== 'wait') s.say(WALT, 'I don’t like owing.', { to: RUTH }).say(RUTH, 'I don’t like being owed. Get in, Walt.', { to: WALT });

  // October, in the rain, in the same place. This time it's hers.
  const O = (m: number) => OCTOBER + 8 * 60 + m, LED = ROAD.stops, friend = way === 'hands' || way === 'jack';
  s.fade('black', 2).ride('bus', O(LED - 20), O(LED - 10), 'road').set('flat', { here: 'ruth', up: 0, fixed: 0, soft: 0, painted: painted ? 1 : 0 }).cut('front', RUTH, 'flat.october', { t: O(LED), look: 'flat.board', title: 'A Wednesday in October', sub: `${clockText(O(LED))}. The same road.`, weather: 'rain' }).put(WALT, 'flat.cab', { gaze: `p:${RUTH}`, act: way === 'ditch' ? 'fold' : 'idle' }); HIS.forEach((p, i) => s.put(p, `flat.c${i}`, { stance: 'sit' })); inBus(); if (way !== 'hands') s.put(IMOGEN, 'flat.dot', { act: 'fold', gaze: 'flat.wheel2' });
  s.see(`It’s your flat, this time. There’s a pair of headlights behind you. The board over them says STATION. SAME AS THE BUS.${painted ? ' There’s a stripe of new paint after that.' : ' SOONER.'}`);
  if (way === 'hands') {
    HIS.forEach((p, i) => s.go(p, p === DOT ? 'flat.dot' : `flat.o${i}`, { gait: 'walk', meanwhile: true })); s.me({ look: 'flat.wheel2' }); s.rest(1.6).see('Nobody’s said anything. They’ve got down off his truck and walked up in the rain, and they’re standing where they stood last time.').put(WALT, 'flat.nuts2', { stance: 'crouch', act: 'wrench', at: 'flat.wheel2' }).say(DOT, 'It’s *on* three.', { to: RUTH });
    yield* s.ask('again', [{ id: 'count', say: '“One. Two.”', on: 'flat.wheel2', how: 'count' }], { self: 'count' }); s.put(DOT, 'flat.o2', { act: 'lift' });
    s.set('flat', { here: 'ruth', up: 1, painted: painted ? 1 : 0 }).hear('breath', undefined, { gain: .6 }).until(O(LED + fix('hands', 9, true).minutes)).say(WALT, `${cap(minutesOf(fix('hands', 9, true).minutes))}.`, { to: RUTH }).say(RUTH, 'I counted that one.', { to: WALT }); if (painted) s.rest(.8).say(WALT, 'It isn’t sooner, is it? It’s only *different*.');
  } else {
    if (friend) s.say(WALT, 'It’s under the coats.', { to: RUTH, via: 'far' }).rest(.8).say(WALT, 'I’ve got one. I bought one. Do you want it?', { to: RUTH, via: 'far' }); else if (way === 'ditch') s.see('He’s turned his engine off. He’s folded his arms. He’s got all morning.'); else s.say(WALT, 'Have you got it in hand?', { to: RUTH, via: 'far' });
    const { a: r } = yield* s.ask('him', [
      { id: 'yes', say: friend ? '“Yes. Please.”' : 'Walk back and ask him', on: `p:${WALT}`, how: friend ? 'talk' : 'walk', weigh: true, aside: friend ? 'That’s two things. We’re even.' : 'He’ll make me say it.' },
      { id: 'no', say: 'Do it yourself', on: 'flat.wheel2', how: 'turn', weigh: true, aside: `The 8:42’s in ${minutesOf(ROAD.train - LED)}. It’s seven from here.` },
    ], { self: friend ? 'yes' : 'no', knew: ['July'], touches: ['walt', 'ruth'] });
    const min = r === 'yes' ? friend ? fix('jack').minutes - ROAD.find : fix('jack').minutes : fix('jack').minutes; note(s, 'flat.asked', r === 'yes');
    if (r === 'yes' && !friend) s.me({ mark: 'flat.window', look: `p:${WALT}` }).say(RUTH, 'I haven’t got it in hand.', { to: WALT }).rest(1.6).say(WALT, 'No.', { to: RUTH }).rest(1).see('He looks at you for about as long as it takes a wiper to go over and come back. Then he gets down.').put(WALT, 'flat.nuts2', { stance: 'crouch', act: 'wrench', at: 'flat.wheel2' }).me({ mark: 'flat.october', look: 'flat.wheel2' });
    else if (r === 'yes') s.put(WALT, 'flat.nuts2', { stance: 'crouch', act: 'wrench', at: 'flat.wheel2' }).hear('wrenchRail', undefined, { at: 'flat.wheel2', gain: .5 }).say(WALT, 'You want to get new coats.', { to: RUTH });
    else s.me({ mark: 'flat.nuts2', stance: 'crouch', look: 'flat.wheel2', act: 'turn', at: 'flat.wheel2' }).hear('wrenchRail', undefined, { at: 'flat.wheel2', gain: .5 }).rest(1.4).see('The headlights stay on the whole time, pointing at your hands. You can’t tell if he’s being kind.');
    s.until(O(LED + min)); const made = spare(min) >= 0; if (!made) s.hear('horn', 'The 8:42, going.', { gain: .3 }).rest(1);
    s.me({ mark: 'flat.october', look: `p:${IMOGEN}` }).looks(IMOGEN, `p:${RUTH}`);
    s.say(IMOGEN, made ? 'Is that it?' : 'That was ours, wasn’t it?', { to: RUTH }).say(RUTH, made ? 'That’s it. Get in.' : 'That was everybody’s.', { to: IMOGEN });
  }
  s.rest(1.8);
});
/** What Kit has to say about nine hundred pounds depends on a morning in April, and who was in the room. */
function pounds(s: Scene, known: boolean, turned: boolean) {
  if (!known) { s.say(RUTH, 'Then it’s a hundred each.', { to: KIT }); return; }
  if (!turned) { s.say(RUTH, 'Real ones?', { to: KIT }).say(KIT, 'Real ones.', { to: RUTH }); return; }
  s.say(RUTH, 'Is that real pounds?', { to: KIT }).rest(1.4).say(KIT, 'How long have you known?', { to: RUTH }).say(RUTH, 'I put the plates away, Kit. I’ve got eyes.').rest(1).say(RUTH, 'You let me light a *candle*.').rest(1.4).say(KIT, 'I couldn’t think how to stop you.');
}
