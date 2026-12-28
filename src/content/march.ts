// One evening in March: a job that will not keep, the last boat about to go, and
// one way home in the tin. It only comes if she gave her word about it in October.
//
// What each of them says to her comes out of core/bargain/ride.ts. That is told
// what she said to them, what they know of her and what they have waiting at
// home. It is not told what is in the tin, or whose name is on it.
import { respond, usual, type Answer, type Cover, type Offer, type Way } from '../core/bargain/ride.ts';
import type { Pid } from '../core/cast.ts';
import { at, DAY } from '../core/clock.ts';
import { chance } from '../core/dice.ts';
import { DELL, GUS, HOLLIS, JO, KIT } from '../core/evening.ts';
import type { Act, Part, Scene } from '../core/scene.ts';
import { sleptAtYard } from './gus.ts';

export const MARCH = at(1, 74);
/** A night on somebody else's coats, at the price ride.ts puts on one. */
const COATS = 4500, OCTOBER = at(0, 286, 18 * 60 + 30), FARE = 1200, STOPS = 17 * 60 + 40, DONE = 19 * 60 + 7, COVER: Record<string, Cover> = { tin: 'voucher', word: 'promise', plain: 'none', call: 'none' };

// Same friend, price and weather whether or not anybody telephones.
// If they arrange it at twenty to six, the skiff can meet Dell at
// the pier. Otherwise the 45 minutes include looking for each other.
const drummer = usual(DELL, MARCH / DAY).ways![0];
const playing = (seed: number): boolean => !chance(drummer.sure, 1000, seed, 'a drummer with a skiff', MARCH / DAY);
export function ringDrummer(seed: number, cash: number): 'out' | 'short' | Way {
  if (playing(seed)) return 'out';
  if (cash < drummer.cents) return 'short';
  return { ...drummer, minutes: 18, sure: 1000 };
}

/** What this one says to it. They know somebody was left there in October. Whoever it was knows it better. */
function answer(s: Scene, p: Pid, slept: Pid, cover: Cover, asked = false, called?: Way | null): Answer {
  // An hour and a quarter at time and a half, out of what the town's own book pays them. A month is 195 hours.
  const day = MARCH / DAY, wage = s.world.town.person(p)?.job?.wage ?? 0;
  const offer: Offer = { id: day * 100 + p, t: s.t, boss: GUS, worker: p, until: MARCH + DONE, pay: Math.floor(wage * 15 / 1560), fare: FARE, cover, matters: 8, ...(asked ? { asked } : {}) };
  const me = usual(p, day);
  if (called !== undefined) me.ways = called ? [called] : [];
  return respond(me, [{ root: 1, about: GUS, cents: p === slept ? COATS : FARE, mended: 0, t: OCTOBER, cover: 'promise', how: p === slept ? 'self' : 'heard', eyes: [], kept: false, sure: p === slept ? 1000 : 500 }], offer).says;
}

export function* march(s: Scene): Part {
  const w = s.world, flags = w.story.flags, slept = sleptAtYard(w), asked = new Set<Pid>(), left: Pid[] = []; let who: Pid = 0, paid = '', vow = 0, skiff = false;
  const put = (k: string, v: string): void => { flags['g.' + k] = v; }, him = (p: Pid): string => (p === JO ? 'her' : 'him');
  yield* s.live(MARCH + STOPS);
  s.moor('ferry', 'east').cut('works', GUS, 'floor.late', { t: MARCH + STOPS, look: 'floor.rack', title: 'March', sub: 'Five months go by', weather: 'rain' });
  s.put(HOLLIS, 'floor.orders', { act: 'read', at: 'floor.rack', gaze: null }).put(KIT, 'floor.timeside', { gaze: 'floor.clock' }).put(JO, 'floor.underClock', { gaze: `p:${KIT}` }).put(DELL, 'floor.stores', { act: 'drum', at: 'stores.ledge' });
  s.say(HOLLIS, 'Island plane.', { to: GUS }).say(GUS, 'Good evening, Hollis.').say(HOLLIS, 'She hit a crab pot. They want her at first light.').say(GUS, 'How long?').say(HOLLIS, 'An hour. Hour and a quarter. Two of you, and me to look at it.').looks(JO, 'me').looks(KIT, 'me').looks(DELL, 'me');
  s.see('Twenty to six. Everybody’s got a coat on. There’s one token in the tin till tomorrow, with a piece of tape on it that says HOLLIS.');

  while (!who) {
    const next = [JO, DELL].find(p => !asked.has(p));
    const { a } = yield* s.ask('late', [
      ...[KIT, JO, DELL].filter(p => !asked.has(p)).map((p): Act => ({ id: 'n' + p, say: `Ask ${s.name(p)} to stay`, on: `p:${p}`, how: 'talk', weigh: true, cost: 2, aside: p === KIT ? 'He’s buttoned up wrong.' : p === JO ? 'She’s looking for her other boot.' : flags['g.hands'] === 'dell' ? 'He’s done it before.' : 'He can hold the other side.' })),
      { id: 'wait', say: 'Let it go till morning', on: 'floor.rack', how: 'leave', weigh: true, aside: 'It’d be noon. The mail would go by rowboat.' },
    ], { self: next ? 'n' + next : 'wait', knew: ['the last boat', 'one token in the tin'], touches: ['works', 'ride', 'trust'] });
    if (a === 'wait') break;
    const p = Number(a.slice(1)) as Pid, They = p === JO ? 'She' : 'He'; asked.add(p); s.me({ mark: p === JO ? 'floor.toJo' : p === DELL ? 'floor.toHatch' : 'floor.late', look: `p:${p}` });
    const { a: way } = yield* s.ask('cover', [
      { id: 'tin', say: `Give ${him(p)} the token in the tin`, on: 'floor.stores', how: 'give', walk: true, weigh: true, aside: 'That’s Hollis’s.' },
      { id: 'word', say: '“I’ll see you across.”', on: `p:${p}`, how: 'talk', weigh: true, aside: `You told ${p === slept ? him(p) : s.name(slept)} in October it wouldn’t happen again.` },
      { id: 'plain', say: 'Just ask', on: `p:${p}`, how: 'signal', weigh: true, aside: 'Time and a half. Don’t mention the boat.' },
      ...(p === DELL ? [{ id: 'call', say: 'Let him call the drummer', on: 'stores.ledge', how: 'talk', cost: 3, weigh: true,
        aside: 'Six dollars for gas if the skiff can meet him.' } as Act] : []),
    ], { self: 'word', knew: ['the last boat', 'one token in the tin'], touches: ['ride', 'trust', 'works'] });
    const word = (): void => { const r = w.town.tell({ k: 'promise', from: GUS, to: p, what: 'a way home that night', due: MARCH + 22 * 60 }); if (r.ok && r.id) vow = r.id; };
    if (way === 'tin') s.thing('token', `p:${p}`).hear('token'); s.say(GUS, way === 'word' ? 'Could you give me till seven? I’ll see you across.' : 'Could you give me till seven?', { to: p }).rest(.9);
    let called: Way | null | undefined;
    if (way === 'call') {
      s.say(DELL, 'Can I use the phone upstairs?').say(GUS, 'The drummer?').say(DELL, 'He’s got a skiff.')
        .go(DELL, 'office.stairs', { gait: 'hurry', gaze: 'office.phone', watch: true })
        .hear('chair', 'The third stair squeaks.', { at: 'office.stairs' }).rest(1.1);
      yield* s.live(s.t);
      const ride = ringDrummer(w.seed, w.town.person(DELL)?.cash ?? 0);
      called = typeof ride === 'string' ? null : ride;
      s.go(DELL, 'floor.stores', { gait: 'hurry', gaze: 'me', watch: true });
      if (ride === 'out') s.say(DELL, 'No answer. He’ll have a gig.');
      else if (ride === 'short') s.say(DELL, 'Six dollars for gas. I haven’t got it.');
      else s.say(DELL, 'Quarter past seven. Six for gas. He’ll wait if we’re late.');
    }
    let says = answer(s, p, slept, COVER[way], false, called), told = way === 'word';
    if (says === 'ask') {
      if (p === JO) s.say(JO, 'Token first.', { to: GUS }).say(GUS, 'Don’t you trust me?').say(JO, slept === JO ? 'I do. I’ve also slept on your floor.' : `I do. So did ${s.name(slept)}.`);
      else s.say(p, 'Could I have the token first?', { to: GUS }).say(GUS, 'Is that you asking?').say(p, 'It’s my mom.');
      const { a: first } = yield* s.ask('first', [
        { id: 'tin', say: `Give ${him(p)} the token in the tin`, on: 'floor.stores', how: 'give', walk: true, weigh: true, aside: 'That’s Hollis’s.' },
        { id: 'mine', say: `Give ${him(p)} yours`, on: 'me.pocket', how: 'give', weigh: true, aside: 'You’d be on the coats.' },
        { id: 'word', say: '“You’ve got my word.”', on: `p:${p}`, how: 'talk', weigh: true, aside: 'It’s all that’s left till tomorrow.' },
      ], { self: 'mine', knew: ['one token in the tin', 'one in your pocket'], touches: ['ride', 'trust'] });
      if (first === 'word') { s.say(GUS, 'You’ve got my word.', { to: p }).rest(.8); told = true; says = answer(s, p, slept, 'promise', true, called); if (says === 'stay') s.say(p, p === JO ? 'Then I’ll want to hear it again at seven.' : 'All right, boss.'); }
      else { paid = first; says = 'stay'; s.thing('token', `p:${p}`).hear('token').see(`${They} puts it in a pocket and does the button up.`); }
    } else if (says === 'stay') {
      if (way === 'tin') { paid = 'tin'; s.say(p, 'That says Hollis.', { to: GUS }).say(GUS, 'I can read.'); }
      else if (way === 'word') s.say(p, p === JO ? 'All right.' : 'Course I can, boss.').see(`${They} ${p === JO ? 'takes the coat off. She doesn’t ask how' : 'puts his sticks in his back pocket'}.`);
      else s.say(p, 'Time and a half?', { to: GUS }).say(GUS, 'Time and a half.').see(`${They} hangs the coat up.`);
    }
    if (says === 'leave') {
      if (way === 'tin') s.see(`${They} puts it back in the tin.`).thing('token', null);
      if (p === KIT) s.say(KIT, way === 'word' ? 'I know you would. It’s bath night, and there’s three of them.' : 'It’s bath night, Gus. There’s three of them.'); else s.say(p, p === JO ? 'Not tonight, Gus.' : 'I’d better not, boss. I said I’d be back.');
      s.go(p, 'floor.door', { gait: 'hurry', gaze: 'floor.door' }).out(p); continue;
    }
    if (says === 'other') {
      skiff = true;
      if (called) s.say(DELL, 'Leave Hollis’s in the tin. I’ll go with him.');
      else s.say(p, 'It’s all right. I know a drummer with a skiff.');
      s.say(GUS, 'Is he any good?').say(p, 'At drumming?');
    }
    who = p; if (told && !skiff) word(); put('asked', says === 'other' ? 'other' : way);
  }

  /** The one from October, whoever it was made to. It was about everybody. */
  const october = Number(flags['g.vow'] ?? 0), over = (kept: boolean): void => { if (october) w.town.tell({ k: 'settle', promise: october, kept }); };
  if (!who) {
    s.say(HOLLIS, 'Noon, then.', { to: GUS }).see('He rubs out FIRST LIGHT and writes NOON.'); put('march', 'wait'); over(true);
    w.town.tell({ k: 'fact', subject: GUS, what: 'let the island plane wait till noon', value: 1, seenBy: [GUS, HOLLIS] }); s.fade('black', 1.2); return;
  }

  // Two people, an hour and a quarter, and then somebody has to get everybody home.
  const They = who === JO ? 'She' : 'He'; s.fade('black', .8); for (const p of [KIT, JO, DELL]) if (p !== who) s.out(p);
  s.cut('works', GUS, 'floor.late', { t: MARCH + DONE, look: 'floor.rack', keep: true }).put(HOLLIS, 'floor.orders', { act: 'write', at: 'floor.rack' }).put(who, 'floor.timeside', { act: 'fold', gaze: `p:${HOLLIS}` }).fade('clear', .8);
  s.say(HOLLIS, 'That’s fine.', { to: GUS }).see('He signs. It’s seven minutes past seven, and you can hear the launch.');
  if (skiff) {
    yield* s.live(s.t);
    if (playing(w.seed)) { skiff = false; s.rest(1.4).say(who, 'He’ll have a gig.'); }
    else {
      // The town debits Dell only at collection. If his household spent
      // the money meanwhile, the tin still belongs to Hollis and Gus
      // still has to decide who will get home.
      skiff = w.town.tell({ k: 'cash', who, cents: -drummer.cents, note: 'gas for the drummer’s skiff' }).ok;
      if (skiff) s.hear('drumRim', 'Out past the pier, somebody’s drumming on the side of a boat.', { at: 'floor.door', beats: [0, 22, 44, 55, 66], gain: .5 })
        .say(who, 'That’s me.').see('Dell counts out six singles. Hollis peels the tape off his token.');
      else s.say(who, 'I’m short, boss.');
    }
  }
  if (!paid && !skiff) {
    if (vow && who === JO) s.say(JO, 'Say it again.', { to: GUS }); else s.see(`${They}’s looking at the tin.`);
    const { a } = yield* s.ask('owed', [
      { id: 'tin', say: `Give ${him(who)} the token in the tin`, on: 'floor.stores', how: 'give', walk: true, weigh: true, aside: 'That’s Hollis’s.' },
      { id: 'mine', say: `Give ${him(who)} yours`, on: 'me.pocket', how: 'give', weigh: true, aside: 'You’d be on the coats.' },
      { id: 'no', say: '“Tomorrow, when it’s full.”', on: `p:${who}`, how: 'talk', weigh: true, aside: 'There’s a chair upstairs.' },
    ], { self: 'mine', knew: ['one token in the tin', 'one in your pocket'], touches: ['ride', 'trust'] });
    if (a === 'no') { left.push(who); s.say(GUS, 'It’s filled on Fridays.', { to: who }).rest(1).say(who, who === JO ? 'I know when it’s filled.' : 'It’s all right, boss.').see(`${They} goes up the office stairs. ${They} knows which coat.`); }
    else { paid = a; s.thing('token', `p:${who}`).hear('token'); }
  }
  if (paid === 'tin') {
    s.say(HOLLIS, 'There was one in there.', { to: GUS }).say(GUS, 'There was.');
    const { a } = yield* s.ask('hollis', [{ id: 'mine', say: 'Give him yours', on: 'me.pocket', how: 'give', weigh: true, aside: 'You’d be on the coats.' }, { id: 'no', say: 'Say nothing', on: `p:${HOLLIS}`, how: 'wait', weigh: true, aside: 'He’s got a plane to sleep in.' }], { self: 'mine', knew: ['one in your pocket'], touches: ['ride', 'trust'] });
    if (a === 'mine') { paid = 'both'; s.thing('token', `p:${HOLLIS}`).hear('token'); } else { left.push(HOLLIS); s.rest(1.2).say(HOLLIS, 'She’s dry, anyway.').see('He climbs into the island plane with his lunch box and shuts the door.'); }
  }
  if (paid === 'mine' || paid === 'both') { left.push(GUS); s.say(paid === 'both' ? HOLLIS : who, 'How are you getting home?', { to: GUS }).say(GUS, 'I’ve got a chair upstairs.').say(paid === 'both' ? HOLLIS : who, 'There’s a bolt in it.'); }

  // Whoever is left on this side really is on this side.
  for (const p of left) w.town.tell({ k: 'absent', who: p, until: MARCH + DAY + 7 * 60, at: 'floor' });
  const kept = left.every(p => p === GUS); if (vow) w.town.tell({ k: 'settle', promise: vow, kept: !left.includes(who) }); over(kept);
  if (left.includes(HOLLIS)) w.town.tell({ k: 'feel', who: HOLLIS, about: GUS, trust: -10, strain: 14 }); if (left.includes(who) && !vow) w.town.tell({ k: 'feel', who, about: GUS, trust: -12, strain: 14 }); if (left.includes(GUS)) w.town.tell({ k: 'feel', who: paid === 'both' ? HOLLIS : who, about: GUS, trust: 10, warmth: 12 });
  put('march', kept ? left.length ? 'coats' : 'home' : 'left'); s.fade('black', 1.2);
}
