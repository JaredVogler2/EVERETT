// Both houses can see the water. Neither house can see its neighbour's
// Monday. Nothing from the pump's private record goes into the picture.
import { BILL, HOUSES, pump, step, think, view } from '../../core/bargain/pump.ts';
import type { Act, Pump, Seen, View } from '../../core/bargain/pump.ts';
import { at, dateText, DAY } from '../../core/clock.ts';
import type { Scene, Script, Weather } from '../../core/scene.ts';
import { noon, note } from './noon.ts';

const EME = HOUSES[0].pid, WALT = HOUSES[1].pid, HIM = 'p:' + WALT;
export const MARCH = at(1, 64, 7 * 60);
const MIDWEEK: readonly Weather[] = ['fair', 'haze', 'rain', 'storm'];
const SKY = ['No rain', 'A shower', 'Three days of rain', 'A storm'];
const WATER = { clear: 'a clear bucket', brown: 'a brown bucket', dry: 'nothing coming out' };
const DIAL = ['cleaned', 'one week', 'two weeks or more'];

/** All either neighbour can use to answer, including the sight of a
 * repairman. No private record of a skipped turn crosses the street. */
export const onTheRise = (v: View): string[] => {
  const out = [v.unsettled ? 'Bad weather coming' : 'A fair forecast'];
  if (v.rules.gauge) out.push('A clock on the basket');
  if (v.rules.tin) out.push('Forty dollars a turn');
  for (const w of v.weeks) {
    const dial = w.left === null ? '' : ', dial says ' + DIAL[w.left];
    const work = w.act === null ? '' : w.act === 'keep' ? 'I scrubbed it. ' : 'I left it. ';
    out.push(work + SKY[w.fell] + ', ' + WATER[w.tap] + dial);
  }
  return out;
};

function here(s: Scene, v: View, mark: string, look: string, t: number, title: string, weather: Weather) {
  const last = v.weeks.at(-1);
  // A dry Sunday brings a repairman before the next turn. Both
  // neighbours see the reset. The forfeit was settled on Sunday.
  const fixed = mark !== 'pump.draw' && last?.tap === 'dry';
  s.cut('rise', EME, mark, { look, t, title, sub: dateText(t), weather })
    .set('pumpHouse', { rota: true, tap: fixed ? 'clear' : last?.tap ?? 'clear', dial: v.rules.gauge ? fixed ? 0 : last?.left ?? 0 : -1,
      tin: !!v.rules.tin, trays: v.weeks.filter(q => q.act === 'skip').length });
}

function water(s: Scene, w: Seen) {
  const mine = w.who === 0, bucket = 'pump.bucket';
  s.hear(w.tap === 'dry' ? 'wrenchRail' : 'splash',
    w.tap === 'dry' ? 'The handle falls against the stop.' : 'Water in a tin pail.', { at: bucket, gain: .45 });
  s.see(SKY[w.fell] + '. ' + (w.tap === 'dry' ? 'The bucket is empty.' :
    w.tap === 'brown' ? 'Water the color of strong tea.' : 'You can see the seam in the bottom.'));
  if (w.tap === 'dry') s.think('Seventy dollars apiece to get it going. And a week carrying water up here.');
  else if (w.tap === 'brown') s.think('There goes the good kettle.');
  if (w.left !== null) s.me({ mark: 'pump.read', look: 'pump.dial' }).rest(.95, .45).think(w.left === 0 ? 'The little hand’s back on zero.' :
    w.left === 1 ? 'One week since it came out.' : 'Two weeks. That’s as far as the hand goes.');
  if (w.fined) s.hear('token', 'The lid comes off the coffee tin.', { at: 'pump.tin' })
    .think(mine ? 'My forty goes next door.' : 'Forty dollars of Walt’s, on my step.');
  else if (w.left === null && !mine && w.tap === 'clear') s.think('I could ask him. He could say yes.');
}

// Show the two Sundays separately. If the pump company has to visit,
// the dial on Sunday still describes the week for which the tin is settled.
function sunday(s: Scene, p: Pump) {
  const v = view(p, 0), w = v.weeks.at(-1)!;
  here(s, v, 'pump.draw', 'pump.bucket', MARCH + (w.week * 7 + 6) * DAY + 10 * 60,
    w.who === 0 ? 'Your Sunday' : 'His Sunday', MIDWEEK[w.fell]);
  water(s, w);
  s.rest(1.1, .6);
}

export const strainer: Script = noon('strainer', function* (s) {
  const w = s.world;
  here(s, view(pump(w.seed, { gauge: false, tin: 0 }), 0),
    'pump.line', HIM, MARCH, 'Emeline Cho', 'haze');
  s.put(WALT, 'pump.walt', { act: 'fold', gaze: 'pump.gauge' })
    .see('Two pumps. One main. The line up the middle of the yard is blue on his side and green on yours.')
    .say(WALT, 'It’s your week, Em.')
    .think('Four hundred marigolds to prick out. Ninety minutes before I have to open up.')
    .say(EME, 'Walt, when you said you took the strainer out last spring, did you mean you *took it out*?')
    .looks(WALT, 'me').say(WALT, 'I mean I had every intention of it.')
    .say(WALT, 'Company left it clean this morning. Put the clock back on if you like. Starts over when the basket comes up.');
  const dial = yield* s.ask('dial', [
    { id: 'fit', say: 'Fit the clock', aside: 'It counts weeks since a cleaning', on: 'pump.dial', how: 'turn', weigh: true },
    { id: 'trust', say: 'Go by the water', aside: 'A storm can fool you', on: 'pump.bucket', how: 'look', weigh: true },
  ], { self: 'fit', touches: ['pump'] });
  const gauge = dial.a === 'fit';
  if (gauge) s.set('pumpHouse', { dial: 0 }).hear('latch', 'The clock clicks into place.', { at: 'pump.dial' });
  s.looks(WALT, 'pump.tin')
    .say(WALT, 'Forty dollars apiece in the coffee tin at the hall. If I fall down on my week, you get mine. I put in another forty.')
    .say(EME, gauge ? 'If that hand’s off zero on Sunday. Works both ways.' :
      'If the water’s brown or it goes dry. Even if you did it. Even if *I* did it.');
  const stake = yield* s.ask('tin', [
    { id: 'pay', say: 'Put up forty dollars', on: 'pump.tin', how: 'put', weigh: true },
    { id: 'word', say: 'Shake on it', on: HIM, how: 'talk', weigh: true },
  ], { self: 'word', touches: ['pump'] });
  const rules = { gauge, tin: stake.a === 'pay' ? 4000 : 0 };
  let p = pump(w.seed, rules);
  if (rules.tin) s.hear('token', 'Two envelopes in the coffee tin.', { at: 'pump.tin' });
  s.say(WALT, 'Give me a shout when they’re big enough to move, will you? She used to have a whole bed of those.');
  for (const n of [0, 1]) {
    const v = view(p, 0);
    here(s, v, 'pump.work', 'pump.bench', MARCH + p.week * 7 * DAY + 5,
      n ? 'Your turn again' : 'Your turn', v.unsettled ? 'haze' : 'fair');
    s.think(v.unsettled ? 'They’re giving rain. They gave rain last time it was dry.' : 'They say it’ll hold.');
    const mine = yield* s.ask('monday', [
      { id: 'keep', say: 'Scrub the strainer', on: 'pump.sieve', how: 'take', cost: 90, weigh: true },
      { id: 'skip', say: 'Prick out the seedlings', on: 'pump.starts', how: 'leave', cost: 90, weigh: true },
    ], { self: () => think(HOUSES[0], v).act, knew: onTheRise(v), touches: ['pump'] });
    if (mine.a === 'keep') s.hear('wrenchRail', 'Wire on the rim of the basket.', { at: 'pump.sieve', gain: .32 })
      .think('The grit gets up under my cuffs. That’s one flat I’ll have to find time for.');
    else s.think('Two little leaves. Just clear of the dirt. You have to hold them by one of those.');
    p = step(p, mine.a as Act);
    sunday(s, p);

    const his = view(p, 1);
    const other = s.mind('walt' + n, WALT, [
      { id: 'keep', say: 'Scrub the strainer' }, { id: 'skip', say: 'Let it go a week' },
    ], () => think(HOUSES[1], his).act, { knew: onTheRise(his), t: MARCH + p.week * 7 * DAY, touches: ['pump'] });
    p = step(p, other as Act);
    sunday(s, p);
  }
  const v = view(p, 0), ours = v.weeks.filter(q => q.fined && !q.who).length;
  const his = v.weeks.filter(q => q.fined && q.who).length;
  here(s, v, 'pump.line', HIM, MARCH + 28 * DAY, 'At the line', 'fair');
  s.put(WALT, 'pump.walt', { gaze: 'pump.starts' });
  if (p.dry) s.say(WALT, p.dry === 1 ? 'He’s sent the bill.' : 'He’s sent both bills.');
  if (rules.tin) s.say(EME, ours === his ? 'We’re square.' : (ours > his ? 'You’re up ' : 'I’m up ') + (Math.abs(ours - his) === 1 ? 'forty.' : 'eighty.'));
  s.looks(WALT, 'me').say(WALT, 'She called them little suns. I thought you’d want to know.');
  const catchUp = v.weeks.filter(q => q.act === 'keep').length * 90;
  if (catchUp) s.think(catchUp === 90 ? 'One flat to do before I can start on his.' : 'Both flats still to do. There goes the morning.');
  const give = yield* s.ask('border', [
    { id: 'across', say: 'Plant his half too', on: HIM, how: 'talk', weigh: true, cost: 30 + catchUp },
    { id: 'line', say: 'Stop at the stripe', on: 'pump.starts', how: 'look', weigh: true, cost: 15 },
  ], { self: 'across', touches: ['pump'] });
  const across = give.a === 'across';
  s.say(EME, across ? 'You dig. I’ll tell you when to stop.' : 'I’ve got as many as I can manage, Walt.');
  s.looks(WALT, 'pump.starts').say(WALT, across ? 'Where do I start?' : 'Can I buy six?');
  if (across) s.say(EME, 'Right on that line.');
  else s.say(EME, 'The six are free.');
  s.cut('rise', EME, 'pump.curb', { t: at(1, 187, 18 * 60 + 15), look: 'pump.stripe', title: 'July', weather: 'fair' })
    .set('pumpHouse', { rota: false, flower: across ? 'across' : 'six' })
    .see(across ? 'You can still see the stripe at the curb. For the rest of the way you have to part the flowers.' :
      'On the other side, six pots in a line. The first one is an old coffee tin.')
    .hear('gull', undefined, { at: 'pump.gauge', gain: .4 }).rest(3.2, 1.2);
  note(s, 'strainer.across', across);
  note(s, 'strainer.dry', p.dry);
  note(s, 'strainer.repairs', p.dry * BILL / 2);
  note(s, 'strainer.dial', gauge);
  note(s, 'strainer.paid', (ours - his) * rules.tin);
});
