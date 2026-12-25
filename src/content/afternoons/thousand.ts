// Kit and Ruth, a bar, and three lifts that have to come to a thousand. There
// is a very small cake in the freezer for whoever gets there.
import { again, MEET, meet, type Plan } from '../../core/afternoons/lift.ts';
import { at } from '../../core/clock.ts';
import { KIT, RUTH, TOLLY, WREN } from '../../core/evening.ts';
import type { Act, Script } from '../../core/scene.ts';
import { cap } from '../folk.ts';
import { many } from '../tell.ts';
import { noon, note } from './noon.ts';

export const THOUSAND = at(2, 103, 10 * 60 + 40);
const START = MEET.squat + MEET.bench + MEET.dead, big = (n: number) => many(n).replace(' and ', ' '), up = (n: number) => cap(big(n));

export const thousand: Script = noon('thousand', function* (s) {
  s.cut('front', KIT, 'club.lift', { t: THOUSAND, look: `p:${RUTH}`, title: 'A Saturday in April', sub: 'Twenty to eleven in the morning', weather: 'fair' });
  s.put(RUTH, 'club.side', { gaze: `p:${KIT}`, act: 'fold' }).put(WREN, 'club.wren', { stance: 'sit', act: 'write' }).put(TOLLY, 'club.tolly', { act: 'hips' }).thing('chair', 'club.wrenChair').thing('clipboard', `p:${RUTH}`).thing('notebook', `p:${WREN}`);
  s.see('The lifting club, on Front Street. Ruth’s on the other side of the bar with a clipboard. On the chalkboard, under everybody’s numbers, it says 1000 IS CAKE.');
  s.say(RUTH, 'Three lifts. I count the good ones.', { to: KIT }).say(KIT, 'What about the bad ones?', { to: RUTH }).say(RUTH, 'I look at the ceiling.').say(WREN, `${up(START)} take away from a thousand is thirty-five.`, { to: KIT });
  s.think('It’s been nine sixty-five since October. There’s a cake in that freezer for whoever gets there first. It’s about as big as a matchbox. I think about it a lot.').me({ look: 'club.bar' });
  const one = yield* s.ask('squat', [350, 355, 365].map((n, i) => ({ id: 's' + n, say: `Put ${n} on it`, on: 'club.bar', how: 'carry', weigh: true, aside: ['Five more than ever. Leaves thirty.', 'Ten more than ever. Leaves twenty-five.', 'Twenty more than ever. Then it’s practically done.'][i] }) as Act), { self: 's355', knew: ['345 is his best'], touches: ['club'] });
  const plan: Plan = { squat: Number(one.a.slice(1)) as Plan['squat'], bench: 220, early: false }, first = meet(plan).squat;
  s.go(RUTH, 'club.spot', { gait: 'walk' });
  s.me({ mark: 'club.rack', look: `p:${RUTH}`, act: 'carry', at: 'club.bar' }).hear('plates', undefined, { at: 'club.bar', gain: .7 }).rest(1.2).hear('breath', undefined, { gain: .5 });
  if (first.up) s.say(RUTH, 'Down. Down. I’ll tell you. *Up*.', { to: KIT }).rest(1).hear('plates', undefined, { at: 'club.bar' }).say(KIT, 'Was that—').say(RUTH, 'I counted that one. You can argue with me when you can breathe.');
  else s.say(RUTH, 'Down. Down. I’ll tell you. Up.', { to: KIT }).rest(1.4).say(RUTH, 'Up, Kit.').rest(1).see('It doesn’t come up. Ruth takes it off you with two hands and no expression.').hear('plates', undefined, { at: 'club.bar' }).say(KIT, 'It went *down* all right.').say(RUTH, 'It did go down.');
  s.does(RUTH, 'write').say(WREN, first.up ? `${up(MEET.goal - first.said - MEET.bench - MEET.dead)}.` : 'Still thirty-five.', { to: KIT });

  s.me({ mark: 'club.lift', look: 'club.bar' }).go(RUTH, 'club.side', { gait: 'walk', meanwhile: true });
  const two = yield* s.ask('bench', [220, 225].map((n, i) => ({ id: 'b' + n, say: `Press ${n}`, on: 'club.bar', how: 'carry', aside: ['Five more. He’s done it in his kitchen, with children.', 'Ten more. Two big plates a side. It looks better.'][i] }) as Act), { self: 'b225' });
  plan.bench = Number(two.a.slice(1)) as Plan['bench']; s.go(RUTH, 'club.spot', { gait: 'walk' });
  s.me({ mark: 'club.rack', look: `p:${RUTH}`, act: 'carry', at: 'club.bar' }).hear('plates', undefined, { at: 'club.bar', gain: .6 }).rest(1).say(RUTH, 'That’s good.', { to: KIT }).say(KIT, 'Is that all?').say(RUTH, 'It’s a *bench*, Kit.').does(RUTH, 'write');
  const need = meet(plan).needs; s.say(WREN, `${up(need)}.`, { to: KIT }).say(KIT, 'Is what?', { to: WREN }).say(WREN, 'What you’ve got to pick up.').say(TOLLY, 'I did my back on *three hundred*.', { to: WREN }).rest(.8);
  s.me({ mark: 'club.lift', look: 'club.plate' }).go(RUTH, 'club.side', { gait: 'walk', meanwhile: true });
  const three = yield* s.ask('dead', [
    { id: 'now', say: `Go straight for ${need}`, on: 'club.plate', how: 'carry', weigh: true, aside: 'Cold. But there’d be one more go after it.' },
    { id: 'warm', say: 'Do a lighter one first', on: 'club.plate', how: 'carry', weigh: true, aside: `Then ${need}, warm. And that’s all three used up.` },
  ], { self: 'warm', knew: [`needs ${need}`], touches: ['club'] });
  plan.early = three.a === 'now'; const m = meet(plan);
  if (!plan.early) s.me({ act: 'carry', at: 'club.plate' }).hear('plates', undefined, { at: 'club.plate', gain: .5 }).say(RUTH, 'Pretty.', { to: KIT }).rest(.6);
  s.me({ act: 'carry', at: 'club.plate' }).hear('breath', undefined, { gain: .6 }).rest(1.6);
  note(s, 'thousand.plan', `${plan.squat}/${plan.bench}/${plan.early ? 'now' : 'warm'}`); note(s, 'thousand.made', m.made);
  let cake = false, told = true, honest = false;
  const read = () => s.go(WREN, 'club.lift2', { gait: 'walk' }).put(WREN, 'club.lift2', { stance: 'crouch', act: 'read', gaze: 'club.plate' }).say(WREN, 'Dad. What’s a kug?', { to: KIT });
  const less = (a: number) => big(a - 3 * MEET.short);

  if (!m.made) {
    s.see('It comes up as far as your knees, and stays there, and thinks about it.').say(RUTH, 'Down.', { to: KIT }).hear('plates', undefined, { at: 'club.plate' }).say(KIT, 'Nearly.').say(RUTH, 'Nearly’s what the freezer’s for.').rest(.8);
    if (plan.early) s.say(RUTH, 'You’ve got one left.', { to: KIT }).say(KIT, 'I know what I’ve got left.');
    read().say(KIT, 'A what?').say(WREN, 'This one says forty-five. This one says twenty K-G.').rest(1.4).say(RUTH, 'Turn it around.').see('There are two of them. They say 20 KG on the back, very small. That’s a pound light, each.');
    s.say(RUTH, `So you didn’t get nine sixty-five either.`, { to: KIT }).say(KIT, `I got nine fifty-nine.`).say(RUTH, 'In *October*.').rest(1).see('Ruth starts to laugh, and has to hold on to the bar.');
  } else {
    s.see('And then it’s all there, hanging off the ends of your arms, and nobody says anything.').say(RUTH, 'Down.', { to: KIT }).hear('plates', 'All of it, at once, on a wooden floor.', { at: 'club.plate', gain: 1 }).rest(1.4).say(RUTH, 'I counted that one.').say(WREN, 'That’s a *thousand*.').say(KIT, 'I can’t—').say(RUTH, 'Then don’t.');
    s.go(RUTH, 'club.ice', { gait: 'walk' }).thing('cakeBox', `p:${RUTH}`).put(RUTH, 'club.iceBack', { gaze: `p:${KIT}` }).say(RUTH, 'It’s been through two power outages. I carried it home on the bus both times. On my *knees*.', { to: KIT }).does(RUTH, 'light');
    read().say(KIT, 'A what?', { to: WREN, how: 'still bent over' }).say(WREN, 'This one says forty-five. This one says twenty K-G. And so does that one.');
    s.think('They came from the yard. I carried them up here myself. That’s a pound light, each. That’s two pounds, every lift. That’s nine ninety-four.').me({ look: 'club.plate' });
    const { a } = yield* s.ask('kug', [
      { id: 'tell', say: '“Read it out louder.”', on: `p:${WREN}`, how: 'talk', weigh: true, aside: 'Everybody’s used those. All winter.' },
      { id: 'turn', say: 'Turn the plate to the wall', on: 'club.plate', how: 'turn', weigh: true, aside: 'She’s lighting a candle.' },
    ], { self: 'tell', knew: ['the two plates'], touches: ['ruth', 'wren'] });
    if (a === 'turn') {
      told = false; cake = true; s.me({ act: 'turn', at: 'club.plate' }).hear('coupling', undefined, { at: 'club.plate', gain: .3 }).looks(WREN, `p:${KIT}`).rest(1.4).put(WREN, 'club.wren', { stance: 'sit', gaze: `p:${KIT}` });
      s.go(RUTH, 'club.side', { gait: 'carry' }).thing('cakeBox', null).thing('cake', 'me').say(RUTH, 'Blow it out. It’s dripping on the frosting.', { to: KIT }).hear('breath', undefined, { gain: .3 }).rest(1).say(RUTH, 'Well?').say(KIT, 'It’s very cold.').say(RUTH, 'You’re quiet.').say(KIT, 'I can’t breathe yet.');
      s.me({ mark: 'club.near', look: `p:${WREN}` });
      yield* s.ask('share', [{ id: 'half', say: 'Offer Wren the frosting', on: `p:${WREN}`, how: 'give' }], { self: 'half' });
      s.rest(1).say(WREN, 'No, thank you.', { to: KIT }).rest(2);
    } else {
      s.say(WREN, 'TWENTY KUG.').rest(1).looks(RUTH, 'club.plate').see('Ruth comes back with the box in one hand and a lit match in the other. She looks at the plate. She turns it over, and she looks at the other one.');
      s.go(RUTH, 'club.side', { gait: 'walk' }).say(RUTH, 'How long have we had these?', { to: KIT }).say(KIT, 'Since October.').rest(1.4).hear('breath', 'She blows out the match.', { at: `p:${RUTH}`, gain: .4 }).say(RUTH, `Then I’m not nine fifteen. I’m ${less(915)}.`).say(WREN, 'Who else?').say(RUTH, 'Everybody. It’ll all have to come down.').say(WREN, 'Tolly’s *back*?').say(RUTH, 'No, that was just his back.');
      if (plan.early) {
        const more = again(plan), clean = more.said; s.say(RUTH, 'You’ve got one left.', { to: KIT }).rest(.8).say(WREN, `${up(clean)}. If they’re real ones.`, { to: KIT });
        const { a: go } = yield* s.ask('again', [
          { id: 'lift', say: `Lift ${clean}, with real ones`, on: 'club.plate', how: 'carry', weigh: true, aside: 'My hands have stopped closing.' },
          { id: 'leave', say: 'Sit down on the floor', on: 'me', how: 'sit', weigh: true, aside: 'There’s always October.' },
        ], { self: 'lift', touches: ['club'] });
        if (go === 'lift') {
          s.hear('plates', undefined, { at: 'club.plate', gain: .5 }).me({ act: 'carry', at: 'club.plate' }).rest(2);
          if (more.up) { honest = true; cake = true; s.see('It comes up like a drawer that’s been painted shut.').rest(1.4).say(RUTH, 'Down.', { to: KIT }).hear('plates', undefined, { at: 'club.plate' }).rest(1.4).say(WREN, 'That’s a thousand *and one*.').say(KIT, 'Are you crying?', { to: RUTH }).say(RUTH, 'It’s the match.').go(RUTH, 'club.ice', { gait: 'walk' }).go(RUTH, 'club.side', { gait: 'carry' }).thing('cakeBox', null).thing('cake', `p:${RUTH}`).see('It’s about as big as a matchbox. She cuts it in three with a ruler.').say(TOLLY, 'Three?').rest(1).see('She cuts it in four.'); }
          else s.see('It comes up as far as your knees, and stays there, and thinks about it.').hear('plates', undefined, { at: 'club.plate' }).rest(1).say(WREN, 'That was *nearly*.', { to: KIT }).say(RUTH, 'Nearly’s what the freezer’s for.');
        } else s.me({ stance: 'sit', look: `p:${RUTH}` }).say(RUTH, 'Nine ninety-four’s a lot, Kit.', { to: KIT }).say(KIT, 'It’s six short.').say(RUTH, 'It’s a *lot*, though.');
      } else s.say(KIT, 'I haven’t got another one.', { to: RUTH }).say(RUTH, 'No.').rest(1);
      if (!cake) s.go(RUTH, 'club.ice', { gait: 'walk' }).hear('doorIron', 'The freezer.', { at: 'club.freezer', gain: .4 }).thing('cakeBox', null).put(RUTH, 'club.iceBack', { gaze: `p:${KIT}` }).say(RUTH, 'It’s been in there this long.', { to: KIT }).rest(1.2);
    }
  }
  note(s, 'thousand.told', told); note(s, 'thousand.cake', cake ? 'eaten' : 'frozen'); if (honest) note(s, 'thousand.honest');
  s.rest(1.4);
});
