// Anybody at all. A day in the life of somebody nobody wrote, made out of what
// the town already knows about them: who they live with, what they do, who is
// ill, who has been left behind, and what they have heard that is not true.
import type { Pid } from '../core/cast.ts';
import { clockText, dateText, DAY, dayOf, MONTHS, monthOf, WEEKDAYS, weekdayOf } from '../core/clock.ts';
import { pick, roll } from '../core/dice.ts';
import { SPOTS } from '../core/places.ts';
import { spoken, strikes } from '../core/rhythm.ts';
import type { Act, Part, Scene, Script } from '../core/scene.ts';
import type { PersonView } from '../core/town/types.ts';
import type { World } from '../core/world.ts';
import { cases, did, flag, homeOf, mark, ours, person, roomFor, type Case, type Slot } from './cases.ts';
import { alive, called, cap, first, how, mine, myQuirk, PIMS, say1, tieTo, together, whoIam } from './folk.ts';
import { lived } from './gus.ts';
import { holds, inclined, used } from './habits.ts';
import { landed } from './pim.ts';
import { runner, somebody } from './runner.ts';
import { say } from './tell.ts';

const midnight = (w: World) => dayOf(w.t) * DAY;
const later = (days: number): string => days < 14 ? `${cap(say(days))} days on` : days < 45 ? `${cap(say(Math.round(days / 7)))} weeks on` : days < 340 ? `${cap(say(Math.round(days / 30)))} months on` : days < 550 ? 'A year on' : `${cap(say(Math.round(days / 365)))} years on`;

// ---------------------------------------------------------------- coming in
/** Running for it. Whoever was on the other end of the bell is still there. */
function* arrive(s: Scene, me: Pid, entry: string): Part {
  const w = s.world, v = person(w, me), last = w.story.flags['p.last'], pim = alive(w, PIMS) && me !== PIMS, boat = entry === 'boats';
  if (boat || entry === 'bridge') {
    const gone = last === 'ring', at_ = w.t;
    if (boat) s.moor('ferry', 'west');
    s.cut(boat ? 'pier' : 'bridge', me, boat ? 'pier.root' : 'bridge.west', { t: at_, look: boat ? 'pier.head' : 'bridge.hut', title: v.first, sub: 'Ten past six', weather: 'haze' }); if (gone) s.hear('bell', undefined, { at: boat ? 'ferry.bell' : 'bridge.bell', beats: ours(w), gain: .8 });
    s.hear('stepRun', undefined, { beats: [0, 30, 60, 90, 120] }).think(whoIam(v, 'Late.')).think(myQuirk(w, me));
    if (gone) {
      if (boat) s.ride('ferry', at_, at_ + 9, 'west'); s.see(boat ? 'The line’s in the water. The gap’s a yard, and then it’s two.' : 'The middle of the bridge is going up, very slowly, with a gull sitting on it.');
      const { a, p: beat } = yield* s.ask('gap', [{ id: 'stop', say: 'Stop', on: boat ? 'pier.rail' : 'bridge.west', how: 'wait' }, { id: 'shout', say: 'Shout something', on: boat ? 'ferry.bell' : 'bridge.hut', how: 'talk' }, ...inclined(s, 'answer', { id: 'knock', say: 'Knock on the rail', on: boat ? 'pier.rail' : 'bridge.west', how: 'answer', play: 'knock' })], { self: 'stop' });
      if (a === 'knock') { yield* turned(s, me, boat, pim, strikes(beat, ours(w))); return; }
      if (a === 'shout') s.say(me, say1(w, 'shout', me, 0, ['I’VE GOT A *CAKE*!', 'I’M RIGHT *HERE*!', 'WAIT! No. No, all right. GO ON!'])); if (pim) s.put(PIMS, boat ? 'ferry.nell' : 'bridge.hut', { gaze: `p:${me}` }).rest(1).think('She’s looking back at me with one hand up, flat. It could be *sorry*. It could be *stay there*.');
      s.pass(boat ? 24 : 9); if (boat) s.moor('ferry', 'west'); if (pim) s.say(PIMS, 'You could have knocked.', { to: me, via: 'far' }); s.think(boat ? 'Twenty-four minutes. She’s come back for one person.' : 'Nine minutes. The gull hasn’t moved.');
    } else {
      if (pim) s.put(PIMS, boat ? 'ferry.nell' : 'bridge.hut', { gaze: `p:${me}`, act: 'fold' }); s.say(me, 'You *waited*.', pim ? { to: PIMS } : {}); if (pim) s.say(PIMS, 'I had a lot of help.', { to: me });
      yield* s.ask('ride', [{ id: 'thank', say: 'Say thank you', on: pim ? `p:${PIMS}` : 'pier.head', how: 'talk' }, { id: 'sit', say: 'Get my breath back', on: boat ? 'pier.head' : 'bridge.west', how: 'sit' }], { self: 'thank' }); s.pass(9);
    }
    return;
  }
  s.cut('pier', me, 'pier.end', { t: w.t, look: 'pier.post', title: v.first, sub: 'Ten past six', weather: 'haze' }).think(whoIam(v, 'Late.')).think(myQuirk(w, me)).think('And I’ve got hold of a doorknocker, on a post, on the end of a pier. This is the silliest thing I’ve ever done sober.');
  if (last === 'answer') s.hear('knock', `And it comes back, over the water. ${spoken(ours(w))}.`, { at: 'rail.post', beats: ours(w), gain: .35 }).say(me, 'Oh!'); else s.rest(2).hear('splash', 'Nothing. And then, a good way out, an oar.', { at: 'landing.water', gain: .2 });
  const off = w.t + 4; s.ride('rowboat', off, off + 14, 'west').pass(4).cut('row', me, 'row.stern', { look: pim ? `p:${PIMS}` : 'row.oars', stance: 'sit', on: 'rowboat' }); if (!pim) { s.pass(10); return; }
  s.put(PIMS, 'row.oars', { stance: 'sit', act: 'pull', gaze: `p:${me}` }).say(PIMS, `You’re ${v.first} ${v.last}. ${v.home?.name ?? 'Front Street'}.`, { to: me }).say(me, 'How do you know that?').say(PIMS, 'I count things.');
  const { a } = yield* s.ask('row', [{ id: 'who', say: 'Ask what she’d have done if I hadn’t knocked', on: `p:${PIMS}`, how: 'talk', cost: 9 }, { id: 'oar', say: 'Offer to take an oar', on: 'row.oars', how: 'pull', cost: 9 }], { self: 'who' });
  if (a === 'who') s.say(PIMS, 'Come around and looked.', { to: me }); else s.say(PIMS, 'You’re in the wrong seat.', { to: me }).say(me, 'Where’s the right one?').say(PIMS, 'Facing backwards.');
}

/** She hears it, and she comes about. Everybody she has got on board comes about with her. */
function* turned(s: Scene, me: Pid, boat: boolean, pim: boolean, beats: number[]): Part {
  const w = s.world; s.hear('knock', undefined, { at: boat ? 'pier.rail' : 'bridge.west', beats }); used(s, 'answer', boat && pim, boat && pim ? 11 : 9);
  if (!boat) { s.rest(1.4).see('It’s halfway up already. The gull shifts its feet, and settles down again.').pass(9).think('Nine minutes. Once it’s started going up it goes up.'); if (pim) s.say(PIMS, 'I heard you. I can’t stop it in the middle.', { to: me, via: 'far' }); return; }
  if (!pim) { s.rest(2).think('Nobody turns around. It must be the engine.').pass(24).moor('ferry', 'west').think('Twenty-four minutes. She’s come back for one person.'); return; }
  s.put(PIMS, 'ferry.nell', { gaze: `p:${me}` }).rest(1.2).hear('bell', 'The boat rings it back at me. Then the whole boat starts to turn around.', { at: 'ferry.bell', beats, gain: .6 }).pass(11).moor('ferry', 'west');
  const them = somebody(w, `aboard ${dayOf(w.t)}`, v => v.age > 16 && !!v.job && SPOTS[v.job.spot].bank === 'yard' && SPOTS[v.home!.spot].bank === 'town' && w.town.whereabouts(v.id, s.t).doing !== 'home', [me]);
  s.think('Eleven minutes.'); if (!them) return; const v = person(w, them);
  s.put(them, 'ferry.wing', { act: 'fold', gaze: `p:${me}` }).think(`There’s somebody standing at the rail with a hand over a watch. I know that one. ${v.first} ${v.last}.`).say(them, say1(w, 'turned', them, me, ['No, no. I’ve only got a bus.', 'You’re all right. It was only my dinner.', 'I expect it’s important.']), { to: me });
  w.town.tell({ k: 'late', who: them, minutes: 22, why: 'the boat went back' }); w.town.tell({ k: 'feel', who: them, about: me, trust: -4, strain: 12 }); mark(w, me, 'turned', them);
}

// ---------------------------------------------------------------- the kitchen
type Bit = [id: string, ok: boolean, play: (s: Scene) => void];
/** Home, and whoever is in it, doing whatever they really are. */
function home(s: Scene, me: Pid, evening: boolean): void {
  const w = s.world, v = person(w, me), all = v.household.filter(x => x !== me && alive(w, x)), here = all.filter(x => { const a = w.town.whereabouts(x, s.t); return a.doing === 'home' || a.doing === 'sleeping' || a.spot === v.home?.spot; }), out = all.filter(x => !here.includes(x));
  // Whoever has something to say gets a chair. There are three, and room for one more to stand about.
  const grown = here.find(x => person(w, x).age > 17), small = here.find(x => person(w, x).age < 13 && person(w, x).age > 3), sat = [...new Set([small, grown, ...[...here].sort((a, b) => Number((w.town.plate?.(me)?.ill ?? []).includes(b)) - Number((w.town.plate?.(me)?.ill ?? []).includes(a)) || person(w, b).age - person(w, a).age)].filter((x): x is Pid => x !== undefined))].slice(0, 4), all_ = here.length; here.splice(0, here.length, ...here.filter(x => sat.includes(x)));
  s.cut('home', me, 'home.door', { look: 'home.table' }); homeOf(s, me); sat.forEach((x, i) => s.put(x, i < 3 ? `home.chair${i + 1}` : 'home.stand', { ...(i < 3 ? { stance: 'sit' as const } : {}), act: person(w, x).age < 12 ? 'write' : i < 3 ? 'eat' : 'fold', gaze: `p:${me}` })); 
  // Who's in is news once. After that it's only news if it isn't who it was.
  const who = here.join(' '), same = flag(w, me, 'in') === who, us = together(w, me, here), many = here.length > 1 || /^The /.test(us); mark(w, me, 'in', who);
  if (all_ > here.length && here.length) s.see(same ? 'Everybody’s in.' : 'Everybody’s in. It takes some counting.');
  else if (here.length) s.see(!same ? `${us} ${many ? 'are' : 'is'} in.` : say1(w, 'who’s in', me, here[0], many ? ['Everybody looks up.', 'Same people, same chairs.', here.length < 3 ? 'There’s a chair left.' : 'There isn’t a chair left.'] : [`${us} looks up.`, 'There are two chairs left.', `${us}’s got the same chair as ever.`]));
  const kid = here.find(x => person(w, x).age < 13 && person(w, x).age > 3), baby = here.find(x => person(w, x).age < 3), teen = here.find(x => { const y = person(w, x); return y.age > 12 && y.age < 19 && tieTo(w, me, x)?.kind === 'child'; }), mate = here.find(x => person(w, x).age > 17), gone = out.find(x => person(w, x).age > 17), ill = here.find(x => (w.town.plate?.(me)?.ill ?? []).includes(x)), late = Number(flag(w, me, 'late') ?? 0), left = Number(flag(w, me, 'gone') ?? 0), old = here.find(x => person(w, x).age > 72);
  const bits: Bit[] = [
    ['late', evening && late > 0 && here.includes(late), x => { x.thing('drawing', 'home.table').think('There’s a drawing on my chair. It’s of somebody with very long arms. It says 6:00.'); mark(w, me, 'late', 0); }],
    ['gone', evening && left > 0, x => { x.think('There’s one plate too many. Nobody says so. Somebody puts it back.'); mark(w, me, 'gone', 0); }],
    ['chair', !!flag(w, me, 'chair'), x => { x.think('We’ve got five chairs now, and four of us think the new one’s theirs.'); mark(w, me, 'chair', 0); }],
    ['rivet', evening && !!flag(w, me, 'rivet'), x => { x.think('Eleven rivets. I can hear the one that isn’t bored from *here*.'); mark(w, me, 'rivet', 0); }],
    ['early', !!flag(w, me, 'early'), x => { if (mate) x.say(mate, 'What’s wrong?', { to: me }).say(me, 'Nothing.').say(mate, 'You’ve got your *day* face on.'); else x.think('So that’s what the light does in here at four o’clock.'); mark(w, me, 'early', 0); }],
    ['ill', !!ill, x => { x.think(`${cap(mine(w, me, ill!))}’s asleep in the chair with a light on. Better than yesterday. I think it’s better than yesterday.`); }],
    ['rent', v.short > 0 && !!mate, x => { x.say(mate!, 'I’ve counted it twice.', { to: me }).say(me, 'What did you get?').say(mate!, 'Two different numbers. I liked the first one.'); }],
    ['baby', !!baby, x => { x.think(`${first(w, baby!)}’s down. Nobody breathe.`); }],
    ['shift', evening && !!gone && !!person(w, gone).job, x => { x.thing('note', 'home.table').think(`There’s a plate with another plate on top of it, and a note from ${mine(w, me, gone!)}. It says HOT. It was.`); }],
    ['teen', !!teen, x => { x.think(`${first(w, teen!)}’s door’s shut. There’s a sign on it. It says KNOCK.`); }],
    ['old', !!old && evening, x => { x.say(old!, 'Is the boat in?', { to: me }).say(me, 'It’s in.').say(old!, 'Then we can eat.'); }],
    ...['teeth', 'face', 'veg', 'hat', 'break', 'job'].map((k, i): Bit => ['kid' + k, !!kid, x => { x.say(kid!, [`${called(w, me, kid!)}, did you know a crab’s got its teeth in its *stomach*?`, 'I’m not tired. I’m just resting my face on this.', `${called(w, me, kid!)}. If you had to be a *vegetable*.`, 'I drew you. That’s your hat. That’s *also* your hat.', 'Guess what I didn’t break.', 'When I’m grown up I’m going to be on a *boat* and I’m going to *not* ring the bell.'][i], { to: me }); }]),
    ...['some', 'drain', 'came', 'light'].map((k, i): Bit => ['mate' + k, !!mate, x => { x.say(mate!, ['There’s some left. I didn’t say of what.', 'I’ve had a thought about the drain.', 'Somebody came by. They didn’t say who. They said you’d know.', 'You left the porch light on.'][i], { to: me }); if (i === 3) x.say(me, 'You weren’t in.'); }]),
    ...['plant', 'say', 'curtains'].map((k, i): Bit => ['one' + k, !all.length, x => { x.think(['The radio’s on. I leave it on for the plant.', 'It’s very quiet. I say “well,” out loud, just to see how it sounds.', 'There’s a light on across the way. I’ve never met them. We’ve got the same curtains.'][i]); }]),
  ];
  const had = String(flag(w, me, 'bits') ?? '').split(' '), b = bits.find(x => x[1] && /^(late|gone|chair|rivet|early)$/.test(x[0])) ?? (() => { const can = bits.filter(x => x[1] && !had.includes(x[0])); return can.length ? pick(can, w.seed, 'bit', me, dayOf(w.t)) : undefined; })();
  if (b) { b[2](s); mark(w, me, 'bits', [...had, b[0]].slice(-9).join(' ')); }
}
/** What has gone on while nobody was looking. Only what they would have heard. */
function since(w: World, me: Pid, from: number): string[] {
  const out: string[] = [], v = person(w, me), close = new Set([me, ...v.household, ...v.ties.filter(t => t.warmth > 40).map(t => t.to)]);
  for (const e of w.town.events({ since: from, limit: 9000 })) {
    const x = e.who[0]; if (!close.has(x) || !w.town.person(x)) continue; const o = person(w, x), self = x === me, m = MONTHS[monthOf(e.t)], n = cap(mine(w, me, x)); let line = '';
    if (e.kind === 'born' && v.household.includes(x)) line = `${o.first} was born in ${m}. Everybody says it’s my nose.`;
    else if (e.kind === 'died' && !self) line = `${n} died in ${m}. I’ve still got ${how(o).p} ladder.`;
    else if (e.kind === 'left' && !self && Number(flag(w, me, 'gone') ?? 0) !== x) line = `${n} left in ${m}. There’s been one postcard.`;
    else if (e.kind === 'hired' && self) line = `New job. ${cap(v.job?.role ?? 'something')}.`;
    else if (e.kind === 'letgo' && self) line = 'They let me go. It was a short letter, and there was a mistake in it.';
    else if (e.kind === 'moved' && self) line = `We’ve moved. ${v.home?.name ?? ''}. The boxes are nearly gone.`;
    else if (e.kind === 'partnered' && self && e.who[1]) line = `Me and ${first(w, e.who[1])}. Nobody was surprised but me.`;
    else if (e.kind === 'parted' && self) line = 'On my own again. I keep making too much rice.';
    else if (e.kind === 'ill' && self) line = `I was ill. ${cap(e.note ?? 'it passed')}. People brought soup till I hid.`;
    else if (e.kind === 'missed' && self) line = `Missed the 6:10, in ${m}.`;
    else if (e.kind === 'qualified' && self) line = 'I passed. I’ve got a piece of paper. It’s in a drawer. I go and look at it.';
    if (line && !out.includes(line)) out.push(line);
  }
  return out.slice(-3);
}

// ---------------------------------------------------------------- what somebody like me would do
/** Not every day. You would never get anywhere. */
const minded = (w: World, me: Pid, id: string, every: number): boolean => { const last = Number(flag(w, me, 'h.' + id) ?? -99); return holds(w, id) && dayOf(w.t) - last >= every; };
const minding = (w: World, me: Pid, id: string) => mark(w, me, 'h.' + id, dayOf(w.t));
const FOR: Record<PersonView['want']['kind'], string[]> = {
  rest: ['Nothing. Isn’t it lovely?', 'I’m not waiting. I’m just not going home yet.'], work: ['A letter. It’s about a job. It was coming on Tuesday.', 'Somebody to call me back.'], better: ['I’m seeing whether I’d get off, if I got on.', 'Something else. I’ll know it when it pulls in.'],
  train: ['They’re going to tell me if I got in. On the course.', 'I’m learning it. I’m saying it over. Don’t mind my lips.'], move: ['Somewhere with a door on the kitchen.', 'I’m going to look at two rooms. I’ve been told one of them’s a room.'], mend: ['I’m working out what to say to somebody.', 'I’ve got to ask for some money. I’m letting two go first.'],
  care: ['A prescription. It’s not for me.', 'The six-thirty. I’m not allowed to be late, I’m on nights with my own mother.'], company: ['Anybody, really.', 'I always get here early. You get talking.'], leave: ['I’ve got a ticket. I’ve had it since March.', 'I’m seeing what it’s like, standing here with a bag.'],
};
/** Somebody I have never met, and would not have. */
function stranger(w: World, me: Pid, t: number): Pid { const v = person(w, me), know = new Set([me, ...v.household, ...v.ties.map(x => x.to)]); return somebody(w, `waiting ${dayOf(t)}`, x => x.age > 15 && !know.has(x.id) && SPOTS[x.home!.spot].bank === 'town'); }
function* whoElse(s: Scene, me: Pid): Part<Pid> {
  const w = s.world, them = stranger(w, me, s.t); minding(w, me, 'ask'); used(s, 'ask', !!them, 50); if (!them) return 0; const v = person(w, them), h = how(v);
  s.cut('shelter', me, 'shelter.b', { look: `p:${them}` }).put(them, 'shelter.bench', { stance: 'sit', gaze: `p:${me}` }).say(me, say1(w, 'who else', me, them, ['Are you waiting for this one?', 'Which one do you want?', 'Has it been?']), { to: them }).say(them, pick(FOR[v.want.kind], w.seed, 'waiting for', them)).think(`${v.first}. I’ve seen the coat before. I’d never seen ${h.o}.`);
  s.pass(50); w.town.tell({ k: 'feel', who: them, about: me, trust: 8, warmth: 12 }); w.town.tell({ k: 'feel', who: me, about: them, trust: 6, warmth: 10 }); w.town.tell({ k: 'remember', who: them, with: me, tone: 40, note: `${person(w, me).first} asked what I was waiting for.` }); return them;
}
/** The one thing at work that everybody comes and gets me for. */
function* passOn(s: Scene, me: Pid): Part<Pid> {
  const w = s.world, v = person(w, me); if (!v.job || !minded(w, me, 'hands', 20)) return 0;
  const them = v.ties.filter(t => alive(w, t.to) && person(w, t.to).job?.firm === v.job!.firm && person(w, t.to).age < v.age).sort((a, b) => person(w, a.to).age - person(w, b.to).age)[0]?.to; if (!them) return 0; const o = person(w, them), proud = (o.temper[1] ?? 5) > 7;
  if (v.job.firm === 'works') s.cut('works', me, 'floor.bench0', { look: `p:${them}` }).put(them, 'floor.mate', { gaze: `p:${me}` }); else s.cut('room', me, 'room.me', { look: `p:${them}` }).set('room', { kind: roomFor(v) }).put(them, 'room.them', { gaze: `p:${me}` });
  s.think('There’s one thing here that everybody comes and gets me for.'); minding(w, me, 'hands');
  if ((yield* s.ask('mine', [...inclined(s, 'hands', { id: 'show', say: `Show ${o.first} how`, on: `p:${them}`, how: 'give', cost: 40 }), { id: 'do', say: 'Do it myself', on: v.job.firm === 'works' ? 'floor.machineWork' : 'room.thing', how: 'put' }], { self: 'do' })).a !== 'show') return 0;
  used(s, 'hands', !proud, 40);
  if (proud) { s.say(them, 'I *know* how to do it.', { to: me }).rest(1).think(`${how(o).S} ${how(o).many ? 'don’t' : 'doesn’t'}. But now I can’t say so.`); w.town.tell({ k: 'feel', who: them, about: me, trust: -2, strain: 8 }); return 0; }
  s.say(them, 'Again?', { to: me }).say(me, 'Again.').rest(.8).think(`Forty minutes. I could’ve done it in four. ${how(o).S}’ll do it in five.`); w.town.tell({ k: 'feel', who: them, about: me, trust: 12, warmth: 8 }); w.town.tell({ k: 'remember', who: them, with: me, tone: 55, note: `${v.first} showed me how.` }); mark(w, me, 'shown', them); return them;
}

// ---------------------------------------------------------------- one day of it
interface Hours { start: number; end: number; /** When the town really has them back at their own door. */ back: number }
/** When they really are at work or at school today, if they are. */
function hours(w: World, me: Pid): Hours | null {
  const day = w.town.day?.(me, midnight(w) + 720) ?? [], on = day.filter(x => x.doing === 'working' || x.doing === 'school'); if (!on.length) return null; const m = midnight(w), end = Math.min(DAY, on[on.length - 1].until - m), in_ = day.find(x => x.from - m >= end && x.doing === 'home'); return { start: Math.max(0, on[0].from - m), end, back: in_ ? in_.from - m : end + 25 };
}
/** The next day with something in it. Most days, thank goodness, there is nothing. */
function* onward(s: Scene, me: Pid, skip: number): Part<number> {
  const w = s.world; let went = Math.max(1, skip); yield* s.live((dayOf(w.t) + went) * DAY + 7 * 60 + 10);
  for (let n = 0; n < 6 && alive(w, me); n++) { const h = hours(w, me), found = cases(w, me, h ? 'work' : 'free').length + cases(w, me, h ? 'after' : 'free').length; if (found) break; const more = 4 + roll(15, w.seed, 'onward', me, dayOf(w.t)); went += more; yield* s.live((dayOf(w.t) + more) * DAY + 7 * 60 + 10); }
  return went;
}
/** Where people stop on Front Street, who has which chair, and what there is to look at while you make up your mind. */
const CORNERS = ['front.c6', 'front.c9', 'front.c5'], CHAIRS = ['home.chair2', 'home.chair3', 'home.chair1'], HOOKS = ['home.coat', 'home.letter', 'home.stove', 'home.clock'];
const SEEN: Record<string, string> = { rail: 'lantern.7', lantern: 'lantern.7', hall: 'hall.roof', shelter: 'shelter.sign', landing: 'landing.head', pier: 'landing.head', rise: 'rise.gate' };
export const life: Script = function* (s) {
  const w = s.world, story = w.story, arg = story.arg; let me = Number(arg.life); const entry = String(arg.entry ?? 'day'), skip = Number(arg.skip ?? 0); delete arg.entry; delete arg.skip;
  // Old saves can come back from the shift or the visit to Thea with
  // the clock still on that day. Their town has carried on meanwhile.
  w.t = Math.max(w.t, w.town.now);
  let touched: Pid = 0; const from = w.t; landed(s);
  if (['boats', 'bridge', 'call', 'none'].includes(entry)) {
    const six = midnight(w) + 18 * 60 + 10; if (Math.abs(w.t - six) > 5) yield* s.live(six > w.t ? six : six + DAY); lived(s, me); yield* arrive(s, me, entry); home(s, me, true);
  }
  else {
    const went = yield* onward(s, me, skip); let new_ = !story.lives.some(l => l.who === me);
    if (!alive(w, me)) {
      const was = w.town.person(me), l = story.lives[story.lives.length - 1]; if (l && l.who === me) { l.to = was?.died ?? was?.left ?? s.t; l.end = was?.died !== undefined ? 'died' : 'left'; }
      const n = was?.first ?? 'Somebody'; me = (was?.ties ?? []).filter(t => alive(w, t.to) && person(w, t.to).age > 6).sort((a, b) => b.warmth - a.warmth)[0]?.to ?? runner(w, s.t); arg.life = me; lived(s, me); new_ = false;
      s.cut('home', me, 'home.door', { t: s.t, look: 'home.coat', title: first(w, me), sub: cap(later(went)), weather: 'haze' }); homeOf(s, me); s.think(was?.died !== undefined ? `${n}’s coat’s still on the hook. I’ve been meaning to do something about it.` : `There’s a postcard on the shelf, from ${n}. It’s got a tram on it.`).think(whoIam(person(w, me))).think(myQuirk(w, me));
    } else {
      const v = person(w, me); lived(s, me);
      s.cut('home', me, 'home.table', { t: s.t, look: 'home.window', stance: 'sit', title: new_ ? v.first : WEEKDAYS[weekdayOf(s.t)], sub: new_ ? `${WEEKDAYS[weekdayOf(s.t)]} morning` : went > 1 ? later(went) : 'The next morning', weather: pick(['fair', 'fair', 'haze', 'rain', 'fog'] as const, w.seed, 'weather', dayOf(s.t)) }); homeOf(s, me);
      if (new_) s.think(whoIam(v)).think(myQuirk(w, me)); else if (entry === 'stay') s.think('Nowhere to be. It’s the first time since I was twenty-five.');
    }
    for (const x of since(w, me, from)) s.think(x);
    // Remember the plan when we first meet them, then at breakfast a
    // week before the visit. The appointment itself is later in the day.
    const visit = w.town.plate?.(me)?.lookingTogether;
    if (visit && visit.t > s.t && (new_ || dayOf(from) < dayOf(visit.t) - 7 && dayOf(s.t) >= dayOf(visit.t) - 7)) {
      s.think(`${dateText(visit.t)}, ${clockText(visit.t)}. ${first(w, visit.with)} and I said we’d look for a place. I’d like two keys to the same door.`);
    }
    const h = hours(w, me), plan: { slot: Slot; at: number }[] = !h ? [{ slot: 'free', at: 9 * 60 + 40 }, { slot: 'free', at: 15 * 60 }] : h.start < 11 * 60 ? [{ slot: 'work', at: Math.min(h.start + 150, h.end - 30) }, { slot: 'pier', at: h.end + 1 }, { slot: 'after', at: h.back + 6 }] : [{ slot: 'free', at: 9 * 60 + 40 }, { slot: 'work', at: Math.min(h.start + 90, h.end - 30, DAY - 60) }];
    let quiet = true; for (const { slot, at } of plan) {
      if (s.t > midnight(w) + at + 150) continue; s.until(Math.max(s.t, midnight(w) + at));
      // At work it comes to you. The rest of the time you go to it.
      if (slot === 'work') { const t = yield* passOn(s, me); if (t) { touched = t; quiet = false; } }
      if (slot === 'work' || slot === 'pier') { const c = cases(w, me, slot, 1)[0]; if (!c || slot === 'pier' && roll(3, w.seed, 'pier', me, dayOf(w.t))) { if (slot === 'work' && roll(3, w.seed, 'dull', me, dayOf(w.t)) === 0) s.think('Nothing happens at work. It takes eight hours.'); continue; } did(w, me, c); quiet = false; const t = yield* c.play(s); if (t && t !== me && alive(w, t)) touched = t; continue; }
      const list = cases(w, me, slot, slot === 'free' ? 4 : 3); if (!list.length) continue;
      const street = !!h && slot === 'after', v = person(w, me); if (street) s.cut('front', me, 'front.c7', { look: 'lantern.7' }); else if (s.t > midnight(w) + 8 * 60) { s.cut('home', me, 'home.door', { look: 'home.window' }); homeOf(s, me); }
      // Whoever it is about is standing there, if they could be. If not, it is on my mind, and that is a coat on a hook.
      const spots = street ? [...CORNERS] : [...CHAIRS], hooks = [...HOOKS], seen = new Set<string>(), on = (c: Case): string => {
        const p = /^p:(\d+)$/.exec(c.on), who = p ? Number(p[1]) : 0; if (who && !seen.has(c.on) && alive(w, who) && who !== me && (street || v.household.includes(who)) && spots.length) { const at = spots.shift()!; s.put(who, at, { ...(street ? {} : { stance: 'sit' as const }), act: pick(street ? ['fold', 'read', 'sweep', 'watch'] : ['read', 'write', 'eat'], w.seed, 'idle', who, dayOf(w.t)), gaze: null }); seen.add(c.on); return c.on; }
        if (street) return SEEN[c.on.split('.')[0]] ?? 'square.clock'; return c.on.startsWith('home.') && !seen.has(c.on) ? (seen.add(c.on), c.on) : hooks.shift() ?? 'home.door';
      };
      const { a } = yield* s.ask('today', [...list.map((c): Act => ({ id: c.id, say: c.say, on: on(c), how: 'walk', walk: true, ...(c.aside ? { aside: c.aside } : {}) })), ...(minded(w, me, 'ask', 6) ? inclined(s, 'ask', { id: 'who', say: 'Ask somebody at the shelter what they’re waiting for', on: street ? 'shelter.sign' : 'home.door', how: 'walk', walk: true, cost: 50 }) : []), { id: 'nothing', say: h ? 'Go home' : 'Do nothing at all', on: h ? 'rise.foot' : 'home.window', how: h ? 'walk' : 'wait', ...(h ? { walk: true } : { aside: 'It’s allowed.' }) }], { self: list[0].id });
      if (a === 'nothing') { if (!h) { s.pass(240).think('A cat goes by. A bit later the same cat goes back.'); quiet = false; } continue; }
      if (a === 'who') { const t = yield* whoElse(s, me); if (t) { touched = t; quiet = false; } continue; }
      const c = list.find(x => x.id === a)!; did(w, me, c); quiet = false; const t = yield* c.play(s); if (t && t !== me && alive(w, t)) touched = t; if (c.late) break;
    }
    if (h && h.end > 21 * 60) s.until(Math.min(midnight(w) + DAY + 60, Math.max(s.t, midnight(w) + h.end + 12))); else s.until(Math.max(s.t, midnight(w) + 19 * 60 + 40)); home(s, me, true); if (quiet) s.think('That was a day. There’ll be another one along.');
  }

  // The evening belongs to nobody in particular.
  yield* late(s, me, x => { touched = x; });
  const after = touched && touched !== me && alive(w, touched) && person(w, touched).age > 5 ? touched : 0, gap = (3 + roll(16, w.seed, 'gap', me, dayOf(w.t))) * 30 + roll(20, w.seed, 'days', me, dayOf(w.t));
  const { a } = yield* s.ask('bed', [
    { id: 'more', say: 'Go to bed', on: 'home.bed', how: 'sit', aside: 'There’s tomorrow.' },
    { id: 'later', say: 'Let some of it go by', on: 'home.window', how: 'look', aside: `${later(gap)}.` },
    ...(after ? [{ id: 'them', say: `Wonder what it’s like to be ${first(w, after)}`, on: 'home.window', how: 'listen', aside: whereNow(w, me, after, s.t) } as Act] : []),
    { id: 'under', say: 'Put the light out', on: 'home.lamp', how: 'light', aside: 'And let go.' },
  ], { self: 'more' });
  if (a === 'more') { const k = cases(w, me, 'night', 1)[0]; if (k) { did(w, me, k); yield* k.play(s); } }
  const l = story.lives[story.lives.length - 1];
  if (a === 'under') { l.to = s.t; l.end ??= 'stayed'; arg.life = me; s.fade('under', 3); story.next = 'under'; return; }
  if (a === 'them') { l.to = s.t; l.end ??= 'stayed'; arg.life = after; arg.entry = 'other'; } else { arg.life = me; arg.entry = 'day'; if (a === 'later') arg.skip = gap; }
  s.fade('black', 1.6); story.next = 'life';
};
/** The last of the evening, for whoever is still paying some sort of attention. One of these, and not every night. */
function* late(s: Scene, me: Pid, becomes: (x: Pid) => void): Part {
  const w = s.world, v = person(w, me), in_ = v.household.filter(x => x !== me && alive(w, x)), out = in_.filter(x => person(w, x).age > 11 && !['home', 'sleeping'].includes(w.town.whereabouts(x, s.t).doing)), mate = in_.find(x => !out.includes(x) && person(w, x).age > 17);
  const acts: Act[] = [
    ...(minded(w, me, 'listen', 5) ? inclined(s, 'listen', { id: 'feet', say: 'Listen for somebody running', on: 'home.window', how: 'listen', cost: 15 }) : []),
    ...(minded(w, me, 'tally', 7) && in_.length ? inclined(s, 'tally', { id: 'count', say: 'Count who’s in', on: 'home.table', how: 'count', cost: 5 }) : []),
    ...(minded(w, me, 'quiet', 7) && mate ? inclined(s, 'quiet', { id: 'wait', say: 'Let the quiet go on a bit longer', on: 'home.table', how: 'wait', cost: 20 }) : []),
  ]; if (!acts.length) return;
  const { a } = yield* s.ask('late', [...acts, { id: 'on', say: 'Wash up', on: 'home.stove', how: 'put' }], { self: 'on' }); if (a === 'on') return;
  if (a === 'feet') {
    minding(w, me, 'listen'); const out_ = w.town.living().filter(x => x !== me && !in_.includes(x) && person(w, x).age > 15 && w.town.whereabouts(x, s.t).doing === 'commuting' && (person(w, x).home?.spot ?? '').startsWith('front')), x = out_.length ? pick(out_, w.seed, 'feet', me, dayOf(s.t)) : 0; used(s, 'listen', !!x, 15);
    if (x) { s.hear('stepRun', undefined, { at: 'home.window', beats: [0, 30, 60, 90, 122, 160, 210], gain: .4 }).think(`Somebody running. They stop under the lamp to get their breath, and hold on to it. I think that’s ${person(w, x).first} ${person(w, x).last}, from ${person(w, x).home!.name}.`); becomes(x); }
    else s.rest(2.4).think('Nothing. The fridge. A long way off, the freight. Everybody who’s coming’s in.');
  } else if (a === 'count') {
    minding(w, me, 'tally'); used(s, 'tally', out.length > 0, 5); if (out.length) { s.think(`${cap(say(in_.length + 1 - out.length))}. It ought to be ${say(in_.length + 1)}. I’ll leave the light on for ${first(w, out[0])}.`); w.town.tell({ k: 'feel', who: out[0], about: me, trust: 4, warmth: 10, strain: -8 }); } else s.think(`${cap(say(in_.length + 1))}. I count again, because it’s nice.`);
  } else {
    minding(w, me, 'quiet'); const t = tieTo(w, me, mate!), short = v.short > 0, sick = (w.town.plate?.(me)?.ill ?? []).find(x => x !== me), sore = (t?.strain ?? 0) > 40; used(s, 'quiet', short || !!sick || sore, 20); s.rest(2.8);
    if (short) s.say(mate!, 'I didn’t pay it all. I said I had.', { to: me }).rest(1).say(me, 'How much?').say(mate!, 'You were so pleased.');
    else if (sick) s.say(mate!, `I keep listening to see if ${first(w, sick)}’s breathing.`, { to: me }).say(me, 'So do I.').say(mate!, 'Why didn’t you *say*?');
    else if (sore) s.say(mate!, 'I’m still cross with you.', { to: me }).say(me, 'I know.').rest(1).say(mate!, 'I’ve forgotten what about. It’s *very* annoying.');
    else s.say(mate!, 'What?', { to: me }).say(me, 'Nothing.').say(mate!, 'You’re *looking* at me.');
    if (short || sick || sore) for (const [x, y] of [[mate!, me], [me, mate!]]) w.town.tell({ k: 'feel', who: x, about: y, trust: 8, warmth: 8, strain: -18 });
  }
}
/** Where the town really has them, this minute. */
function whereNow(w: World, me: Pid, x: Pid, t: number): string {
  const v = person(w, x), a = w.town.whereabouts(x, t), h = how(v), alone = v.household.filter(y => alive(w, y)).length === 1; if (v.household.includes(me)) return `${h.Is} in the next room.`;
  return a.doing === 'working' ? `${h.Is} still at work.` : a.doing === 'commuting' || a.doing === 'waiting' ? `${h.Is} on ${h.p} way home.` : a.doing === 'sleeping' ? `${h.Is} asleep.` : a.doing === 'home' ? (alone ? `${h.Is} in. There’s nobody else to be.` : `${h.Is} in. I can see the light.`) : `${h.Is} at ${SPOTS[a.spot].name}.`;
}
