// The other shore. Somebody's evening was put right at the table, and it came
// out of three other people's. One of them had half a sandwich with him, for
// reasons nobody had thought to put on the chart. Be him, for two minutes.
import { castId as who } from '../core/cast.ts';
import { ARI, EVENING, SIX_PM } from '../core/evening.ts';
import type { Part, Scene } from '../core/scene.ts';
import type { World } from '../core/world.ts';

const TEO = who('teo'), IMOGEN = who('imogen'), CASS = who('cass'), IVO = who('ivo');
const PICKING = 'He’s picking somewhere to live, out of a train window. He gives every place as long as the train does.';

export function* shore(s: Scene, w: World): Part<void> {
  const e = w.story.evening!, train = SIX_PM + EVENING.train, t = e.stationAt, me = { title: 'Bellwether Road', sub: `Teo Lisk, 6:${t - SIX_PM} pm` };
  if (e.three) {
    // A minute of the four, if the bus left when it says on the shelter.
    s.cut('station', TEO, 'station.b', { t, look: `p:${IVO}`, ...me }).music(null).set('memory', { on: false }).set('thread', { on: false }).set('station', { train: 'in' }).put(IVO, 'station.in1', { stance: 'sit', gaze: `p:${TEO}` }).put(IMOGEN, 'station.door', { gaze: 'station.in0' }).put(CASS, 'station.in2', { stance: 'sit' }).thing('case', `p:${CASS}`).thing('sandwich', 'me', 'wrapped');
    s.see('There’s a man at the nearest window with his elbow out of it. He’s got your nose.').say(IVO, 'Is this it?', { to: TEO }).say(TEO, 'This is the station. It’s ten minutes down the road.', { to: IVO }).say(IVO, 'What’s it like?', { to: TEO }).think(PICKING);
    const { a } = yield* s.ask('one', [
      { id: 'give', say: 'Give him his half', on: `p:${IVO}`, how: 'give', with: { after: 160 } },
      { id: 'river', say: '“There’s a river.”', on: `p:${IVO}`, how: 'talk' }, { id: 'off', say: '“Get off here.”', on: `p:${IVO}`, how: 'talk' },
    ], { self: 'give', who: TEO });
    if (a === 'river') s.say(TEO, 'There’s a river.', { to: IVO }).say(IVO, 'There’s a river at Harrow.', { to: TEO }).say(TEO, e.late ? 'The boat on this one waits for people.' : 'The boat on this one goes when it says it does.', { to: IVO }).say(IVO, 'Is that good?', { to: TEO }).say(TEO, 'It depends where you’re standing.', { to: IVO });
    if (a === 'off') s.say(TEO, 'Get off here.', { to: IVO }).say(IVO, 'What is there?', { to: TEO }).say(TEO, 'There’s a room going, over the grocer’s.', { to: IVO }).say(IVO, 'What does it look out on?', { to: TEO }).say(TEO, 'Me, going past.', { to: IVO });
    s.hear('whistle', 'The whistle.', { at: 'station.train', gain: .8 }).does(TEO, 'give', { at: `p:${IVO}` }).thing('sandwich', `p:${IVO}`, 'half').hear('paper').rest(1.2).say(IVO, 'You’ve put too much pickle in this.', { to: TEO }).say(TEO, 'You like too much pickle.', { to: IVO }).say(IVO, 'I do.', { to: TEO });
    s.until(train).say(IVO, 'Right. That’s the town, then.', { to: TEO }).fade('black', .7).set('station', { train: 'gone' }).out(IVO).out(IMOGEN).out(CASS).thing('case', null).thing('sandwich', null).me({ look: 'station.train' }).fade('clear', .9).see('Two red lamps, a long way down the line. There’s a square of paper in your hand, folded corner by corner.');
    yield* s.ask('gone', [{ id: 'down', say: 'Go', on: 'me', how: 'leave' }], { self: 'down', who: TEO }); return;
  }
  s.cut('station', TEO, 'station.teo', { t, look: 'station.train', ...me }).music(null).set('memory', { on: false }).set('thread', { on: false }).set('station', { train: 'gone' }).put(IMOGEN, 'station.a', { gaze: 'station.train' }).put(CASS, 'station.c', { gaze: 'station.train' }).thing('case', `p:${CASS}`).thing('sandwich', 'me', 'wrapped');
  s.see('Two red lamps, a long way down the line.').hear('whistle', undefined, { at: 'station.train', gain: .3 }).rest(1).think(`My brother’s on that. ${PICKING}`).say(CASS, 'There’s a 6:58.').say(IMOGEN, 'That’s the morning, honey. And it goes the other way.', { to: CASS }).rest(1).looks(IMOGEN, `p:${TEO}`).say(IMOGEN, 'Mine’ll think I changed my mind.', { to: TEO }).say(CASS, 'Did you?', { to: IMOGEN }).say(IMOGEN, 'Twice. On the bus.');
  let gave = false;
  if (e.ari) {
    // He starts at seven, in the parcels office, behind the shed.
    s.put(ARI, 'station.shed', { gaze: 'station.train' }).go(ARI, 'station.late', { gait: 'walk' }).looks(ARI, `p:${TEO}`).me({ look: `p:${ARI}` }).looks(IMOGEN, `p:${ARI}`).looks(CASS, `p:${ARI}`).say(ARI, 'Was that the 6:31?').say(CASS, 'That was it.', { to: ARI }).rest(1).say(ARI, 'She held it for me. The bus.');
    const { a } = yield* s.ask('him', [
      { id: 'tell', say: '“It was two minutes.”', on: `p:${ARI}`, how: 'talk' }, { id: 'early', say: '“It goes early, Fridays.”', on: `p:${ARI}`, how: 'talk' },
      { id: 'give', say: 'Give him the half', aside: 'He’ll be here till morning.', on: `p:${ARI}`, how: 'give' },
    ], { self: 'early', who: TEO });
    if (a === 'tell') s.say(TEO, 'It was two minutes.', { to: ARI }).say(ARI, 'I couldn’t find my other sock.', { to: TEO }).rest(1).looks(IMOGEN, `p:${ARI}`).say(IMOGEN, 'Did it turn up?', { to: ARI }).say(ARI, 'It’s on a boat.', { to: IMOGEN }).does(CASS, 'laugh').hear('laugh', undefined, { at: `p:${CASS}`, gain: .4 }).say(ARI, 'I’m really sorry.');
    else if (a === 'early') s.say(TEO, 'It goes early, Fridays.', { to: ARI }).say(CASS, 'Every Friday.', { to: ARI }).say(ARI, 'It says 6:31 on the board.').say(IMOGEN, 'That’s what I wrote to them about.', { to: ARI });
    else { gave = true; s.does(TEO, 'give', { at: `p:${ARI}` }).thing('sandwich', `p:${ARI}`, 'wrapped').say(TEO, 'There’s too much pickle in it.', { to: ARI }).say(ARI, 'Whose is it?', { to: TEO }).say(TEO, 'My brother’s.', { to: ARI }).say(ARI, 'Won’t he want it?', { to: TEO }).say(TEO, 'He’s gone to have a look at Harrow.', { to: ARI }); }
    s.go(ARI, 'station.shed', { gait: 'walk', meanwhile: true });
  }
  if (!gave) {
    s.me({ look: 'me.hands' }); const { a } = yield* s.ask('half', [{ id: 'eat', say: 'Eat it', on: 'me.hands', how: 'take' }, { id: 'seat', say: 'Leave it on the bench', on: 'station.seat', how: 'put' }], { self: 'eat', who: TEO });
    if (a === 'eat') s.thing('sandwich', 'me', 'half').hear('paper').rest(1.4).looks(IMOGEN, `p:${TEO}`).say(IMOGEN, 'Is it nice?', { to: TEO }).say(TEO, 'There’s too much pickle in it.', { to: IMOGEN }).rest(1.6).say(TEO, 'He likes too much pickle.');
    else s.me({ mark: 'station.by', look: 'station.seat', act: 'put', at: 'station.seat' }).thing('sandwich', 'station.seat', 'wrapped').hear('paper').looks(IMOGEN, `p:${TEO}`).say(IMOGEN, 'You can’t just leave it there.', { to: TEO }).say(TEO, 'It’s lost property.', { to: IMOGEN }).say(IMOGEN, 'Who sees to that?', { to: TEO }).say(TEO, 'I do.', { to: IMOGEN });
  }
  yield* s.ask('gone', [{ id: 'down', say: 'Go', on: 'me', how: 'leave' }], { self: 'down', who: TEO });
}
