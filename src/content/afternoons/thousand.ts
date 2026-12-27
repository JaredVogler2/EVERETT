// Kit and Ruth, a bar, and three lifts that have to come to a thousand. There
// is a very small cake in the freezer for whoever gets there. Your arms take it
// as far as the place where it always stops. The sum does the rest.
import { again, BACK, EASY, MEET, meet, RACKED, takes, UNDER, type Lift, type Plan, type Which } from '../../core/afternoons/lift.ts';
import { at } from '../../core/clock.ts';
import { KIT, RUTH, TOLLY, WREN } from '../../core/evening.ts';
import type { Act, Handle, Part, Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { many } from '../tell.ts';
import { noon, note } from './noon.ts';

export const THOUSAND = at(2, 103, 10 * 60 + 40);
const START = MEET.squat + MEET.bench + MEET.dead, big = (n: number) => many(n).replace(' and ', ' '), up = (n: number) => cap(big(n));

export const thousand: Script = noon('thousand', function* (s) {
  /** Whose hands it's in, and how far along. */
  const bar = (lift: Which | '', at: '' | 'low' | 'go' | 'down' = '', left = 0) => s.set('bar', { lift, at, left });
  /** By hand, up to where it stops and has a think. */
  const heave = function* (id: string, say: string, on: Handle, way: Which): Part { yield* s.ask(id, [{ id: 'up', say, on, how: 'carry', play: 'lift', with: { way } }], { self: 'up' }); };
  const down = (way: Which, l: Lift, heard = '') => { bar(way, 'down', l.left).rest(way === 'dead' ? .33 : BACK[way] * (way === 'squat' ? .47 : .85)).hear('plates', heard || undefined, { at: way === 'dead' ? 'club.plate' : way === 'bench' ? 'club.pressBar' : 'club.bar', gain: way === 'dead' ? 1 : .7 }); return s; };

  s.cut('front', KIT, 'club.under', { t: THOUSAND, look: `p:${RUTH}`, title: 'A Saturday in April', sub: 'Twenty to eleven in the morning', weather: 'fair' });
  s.put(RUTH, 'club.spot', { gaze: `p:${KIT}`, act: 'fold' }).put(WREN, 'club.wren', { stance: 'sit', act: 'write' }).put(TOLLY, 'club.tolly', { act: 'hips' }).thing('chair', 'club.wrenChair').thing('clipboard', `p:${RUTH}`).thing('notebook', `p:${WREN}`).set('bar', { ...RACKED, rack: 315, press: 185 });
  s.see('The lifting club, on Front Street. Ruth’s on the other side of the bar with a clipboard. On the chalkboard, under everybody’s numbers, it says 1000 IS CAKE.');
  s.say(RUTH, 'Three lifts. I count the good ones.', { to: KIT }).say(KIT, 'What about the bad ones?', { to: RUTH }).say(RUTH, 'I look at the ceiling.').say(WREN, `${up(START)} take away from a thousand is thirty-five.`, { to: KIT });
  s.think('It’s been nine sixty-five since October. There’s a cake in that freezer for whoever gets there first. It’s about as big as a matchbox. I think about it a lot.').me({ look: 'club.bar' });
  const one = yield* s.ask('squat', [350, 355, 365].map((n, i) => ({ id: 's' + n, say: `Put ${n} on it`, on: 'club.bar', how: 'carry', weigh: true, aside: ['Five more than ever. Leaves thirty.', 'Ten more than ever. Leaves twenty-five.', 'Twenty more than ever. Then it’s practically done.'][i] }) as Act), { self: 's355', knew: ['345 is his best'], touches: ['club'] });
  const plan: Plan = { squat: Number(one.a.slice(1)) as Plan['squat'], bench: 220, early: false }, first = meet(plan).squat;
  s.set('bar', { rack: plan.squat }).hear('plates', undefined, { at: 'club.bar', gain: .5 }).rest(.9).me({ look: `p:${RUTH}` });
  bar('squat', 'low').rest(UNDER.squat - 1.4).say(RUTH, 'Down. Down. I’ll tell you.', { to: KIT }).rest(.4).say(RUTH, '*Up*.');
  yield* heave('stand', 'Stand up', `p:${RUTH}`, 'squat');
  s.say(RUTH, 'Up, Kit.', { to: KIT }); bar('squat', 'go', first.left).rest(takes(first.left));
  if (first.up) down('squat', first).rest(.7).say(KIT, 'Was that—').say(RUTH, 'I counted that one. You can argue with me when you can breathe.');
  else { s.thing('clipboard', null).does(RUTH, 'lift', { at: 'club.bar' }); bar('squat', 'down', first.left).rest(2).hear('plates', undefined, { at: 'club.bar', gain: .7 }).see('It doesn’t come up. Ruth takes it off you with two hands and no expression.').thing('clipboard', `p:${RUTH}`).say(KIT, 'It went *down* all right.').say(RUTH, 'It did go down.'); }
  s.does(RUTH, 'write').say(WREN, first.up ? `${up(MEET.goal - first.said - MEET.bench - MEET.dead)}.` : 'Still thirty-five.', { to: KIT }).does(RUTH, 'idle'); bar('');

  s.go(RUTH, 'club.foot', { gait: 'walk', meanwhile: true }).me({ mark: 'club.side', look: 'club.pressBar' });
  const two = yield* s.ask('bench', [220, 225].map((n, i) => ({ id: 'b' + n, say: `Press ${n}`, on: 'club.pressBar', how: 'carry', aside: ['Five more. He’s done it in his kitchen, with children.', 'Ten more. Two big plates a side. It looks better.'][i] }) as Act), { self: 'b225' });
  plan.bench = Number(two.a.slice(1)) as Plan['bench']; const press = meet(plan).bench, need = meet(plan).needs;
  s.set('bar', { press: plan.bench }).hear('plates', undefined, { at: 'club.pressBar', gain: .5 }).rest(.7).fade('black', .35).me({ mark: 'club.press', stance: 'lie', look: 'club.over' }); bar('bench', 'low').fade('clear', .5).rest(UNDER.bench + .2).hear('breath', undefined, { gain: .5 });
  bar('bench', 'go', press.left).rest(.7 + takes(press.left)); down('bench', press).rest(.5).say(RUTH, 'That’s good.', { to: KIT }).say(KIT, 'Is that all?').say(RUTH, 'It’s a *bench*, Kit.').does(RUTH, 'write');
  s.say(WREN, `${up(need)}.`, { to: KIT }).say(KIT, 'Is what?', { to: WREN }).does(WREN, 'idle').say(WREN, 'What you’ve got to pick up.').say(TOLLY, 'I did my back on *three hundred*.', { to: WREN }).does(RUTH, 'idle').rest(.6);

  bar('').go(RUTH, 'club.side', { gait: 'walk', meanwhile: true }).me({ mark: 'club.lift', stance: 'stand', look: 'club.plate' });
  const three = yield* s.ask('dead', [
    { id: 'now', say: `Go straight for ${need}`, on: 'club.plate', how: 'carry', weigh: true, aside: 'Cold. But there’d be one more go after it.' },
    { id: 'warm', say: 'Do a lighter one first', on: 'club.plate', how: 'carry', weigh: true, aside: `Then ${need}, warm. And that’s all three used up.` },
  ], { self: 'warm', knew: [`needs ${need}`], touches: ['club'] });
  plan.early = three.a === 'now'; const m = meet(plan);
  if (!plan.early) { bar('dead', 'low').rest(UNDER.dead); bar('dead', 'go', EASY.left).rest(.9 + takes(EASY.left)); down('dead', EASY).rest(.5).say(RUTH, 'Pretty.', { to: KIT }); bar(''); }
  s.set('bar', { floor: need }).hear('plates', undefined, { at: 'club.plate', gain: .6 }).rest(.9); bar('dead', 'low').rest(UNDER.dead - .3).me({ look: 'club.floorBar' });
  yield* heave('pull', `Lift ${need}`, 'club.floorBar', 'dead');
  note(s, 'thousand.plan', `${plan.squat}/${plan.bench}/${plan.early ? 'now' : 'warm'}`); note(s, 'thousand.made', m.made);
  let cake = false, told = true, honest = false;
  const read = () => s.go(WREN, 'club.lift2', { gait: 'walk' }).put(WREN, 'club.lift2', { stance: 'crouch', act: 'read', gaze: 'club.plate' }).say(WREN, 'Dad. What’s a kug?', { to: KIT });
  const less = (a: number) => big(a - 3 * MEET.short);
  s.see('It comes up as far as your knees, and stays there, and thinks about it.'); bar('dead', 'go', m.dead.left).rest(takes(m.dead.left));

  if (!m.made) {
    s.hear('plates', undefined, { at: 'club.plate' }); bar('dead', 'down', m.dead.left).rest(.7).me({ look: `p:${RUTH}` }).say(KIT, 'Nearly.').say(RUTH, 'Nearly’s what the freezer’s for.').rest(.8);
    if (plan.early) s.say(RUTH, 'You’ve got one left.', { to: KIT }).say(KIT, 'I know what I’ve got left.');
    read().say(KIT, 'A what?').say(WREN, 'This one says forty-five. This one says twenty K-G.').rest(1.4).say(RUTH, 'Where?').see('There are two of them, one at each end. They say 20 KG on the back, very small. That’s a pound light, each.');
    s.say(RUTH, `So you didn’t get nine sixty-five either.`, { to: KIT }).say(KIT, `I got nine fifty-nine.`).say(RUTH, 'In *October*.').rest(1).see('Ruth starts to laugh, and has to hold on to the bar.');
  } else {
    s.me({ look: `p:${RUTH}` }).see('And then it’s all there, hanging off the ends of your arms, and nobody says anything.').say(RUTH, 'Down.', { to: KIT }); down('dead', m.dead, 'All of it, at once, on a wooden floor.').rest(1.4).say(RUTH, 'I counted that one.').go(WREN, 'club.step', { gait: 'hurry', gaze: `p:${KIT}` }).say(WREN, 'That’s a *thousand*.').say(KIT, 'I can’t—').say(RUTH, 'Then don’t.');
    s.go(RUTH, 'club.ice', { gait: 'walk' }).thing('cakeBox', `p:${RUTH}`).put(RUTH, 'club.iceBack', { gaze: `p:${KIT}` }).say(RUTH, 'It’s been through two power outages. I carried it home on the bus both times. On my *knees*.', { to: KIT }).does(RUTH, 'light');
    read().me({ look: 'club.plate' }).say(KIT, 'A what?', { to: WREN, how: 'still bent over' }).say(WREN, 'This one says forty-five. This one says twenty K-G. And so does the one at the other end.');
    s.think('They came from the yard. I carried them up here myself. That’s a pound light, each. That’s two pounds, every lift. That’s nine ninety-four.');
    const { a } = yield* s.ask('kug', [
      { id: 'tell', say: '“Read it out louder.”', on: `p:${WREN}`, how: 'talk', weigh: true, aside: 'Everybody’s used those. All winter.' },
      { id: 'turn', say: 'Stand in front of it', on: 'club.plate', how: 'walk', weigh: true, aside: 'She’s lighting a candle.' },
    ], { self: 'tell', knew: ['the two plates'], touches: ['ruth', 'wren'] });
    if (a === 'turn') {
      told = false; cake = true; s.me({ mark: 'club.hide', look: `p:${WREN}` }).looks(WREN, `p:${KIT}`).rest(1.4).go(WREN, 'club.wren', { gait: 'walk', meanwhile: true });
      s.me({ look: `p:${RUTH}` }).go(RUTH, 'club.side', { gait: 'carry' }).thing('cakeBox', null).thing('cake', 'me').say(RUTH, 'Blow it out. It’s dripping on the frosting.', { to: KIT }).hear('breath', undefined, { gain: .3 }).rest(1).say(RUTH, 'Well?').say(KIT, 'It’s very cold.').say(RUTH, 'You’re quiet.').say(KIT, 'I can’t breathe yet.').put(WREN, 'club.wren', { stance: 'sit', gaze: `p:${KIT}` });
      s.me({ mark: 'club.near', look: `p:${WREN}` });
      yield* s.ask('share', [{ id: 'half', say: 'Offer Wren the frosting', on: `p:${WREN}`, how: 'give' }], { self: 'half' });
      s.rest(1).say(WREN, 'No, thank you.', { to: KIT }).rest(2);
    } else {
      s.say(WREN, 'TWENTY KUG.').rest(1).looks(RUTH, 'club.plate').see('Ruth comes back with the box in one hand and a lit match in the other. She gets down and looks at the back of it. Then she goes around, and looks at the back of the other one.');
      s.go(RUTH, 'club.side', { gait: 'walk' }).say(RUTH, 'How long have we had these?', { to: KIT }).say(KIT, 'Since October.').rest(1.4).hear('breath', 'She blows out the match.', { at: `p:${RUTH}`, gain: .4 }).say(RUTH, `Then I’m not nine fifteen. I’m ${less(915)}.`).say(WREN, 'Who else?').say(RUTH, 'Everybody. It’ll all have to come down.').say(WREN, 'Tolly’s *back*?').say(RUTH, 'No, that was just his back.');
      if (plan.early) {
        const more = again(plan), clean = more.said; s.say(RUTH, 'You’ve got one left.', { to: KIT }).rest(.8).say(WREN, `${up(clean)}. If they’re real ones.`, { to: KIT });
        const { a: go } = yield* s.ask('again', [
          { id: 'lift', say: `Lift ${clean}, with real ones`, on: 'club.plate', how: 'carry', weigh: true, aside: 'My hands have stopped closing.' },
          { id: 'leave', say: 'Sit down on the floor', on: 'me', how: 'sit', weigh: true, aside: 'There’s always October.' },
        ], { self: 'lift', touches: ['club'] });
        if (go === 'lift') {
          bar('').set('bar', { floor: clean, real: true }).hear('plates', undefined, { at: 'club.plate', gain: .6 }).go(WREN, 'club.step', { gait: 'walk', gaze: `p:${KIT}`, meanwhile: true }).rest(1.2); bar('dead', 'low').rest(UNDER.dead - .3).me({ look: 'club.floorBar' });
          yield* heave('last', `Lift ${clean}`, 'club.floorBar', 'dead');
          s.rest(1.6); bar('dead', 'go', more.left).rest(takes(more.left));
          if (more.up) { honest = true; cake = true; s.me({ look: `p:${RUTH}` }).see('It comes up like a drawer that’s been painted shut.').rest(1).say(RUTH, 'Down.', { to: KIT }); down('dead', more).rest(1.4).say(WREN, 'That’s a thousand *and one*.').say(KIT, 'Are you crying?', { to: RUTH }).say(RUTH, 'It’s the match.').go(RUTH, 'club.ice', { gait: 'walk' }).go(RUTH, 'club.side', { gait: 'carry' }).thing('cakeBox', null).thing('cake', `p:${RUTH}`).see('It’s about as big as a matchbox. She cuts it in three with a ruler.').say(TOLLY, 'Three?').rest(1).see('She cuts it in four.'); }
          else { s.hear('plates', undefined, { at: 'club.plate' }); bar('dead', 'down', more.left).rest(1).say(WREN, 'That was *nearly*.', { to: KIT }).say(RUTH, 'Nearly’s what the freezer’s for.'); }
        } else s.me({ stance: 'sit', look: `p:${RUTH}` }).say(RUTH, 'Nine ninety-four’s a lot, Kit.', { to: KIT }).say(KIT, 'It’s six short.').say(RUTH, 'It’s a *lot*, though.');
      } else s.say(KIT, 'I haven’t got another one.', { to: RUTH }).say(RUTH, 'No.').rest(1);
      if (!cake) s.go(RUTH, 'club.ice', { gait: 'walk' }).hear('doorIron', 'The freezer.', { at: 'club.freezer', gain: .4 }).thing('cakeBox', null).put(RUTH, 'club.iceBack', { gaze: `p:${KIT}` }).say(RUTH, 'It’s been in there this long.', { to: KIT }).rest(1.2);
    }
  }
  note(s, 'thousand.told', told); note(s, 'thousand.cake', cake ? 'eaten' : 'frozen'); if (honest) note(s, 'thousand.honest');
  s.rest(1.4);
});
