// What a day can have in it. Each of these looks at the town as it really is
// and either finds somebody it is true of, or says nothing. Nobody is made up
// to fit, and whatever is done about it is done to them.
import type { Pid } from '../core/cast.ts';
import { DAY, dayOf, MONTHS, monthOf, WEEKDAYS, weekdayOf } from '../core/clock.ts';
import { pick, roll } from '../core/dice.ts';
import { SPOTS } from '../core/places.ts';
import { KNOCK } from '../core/rhythm.ts';
import type { Act, Part, Scene } from '../core/scene.ts';
import type { PersonView, TownEventKind } from '../core/town/types.ts';
import { hand, type World } from '../core/world.ts';
import { alive, called, cap, coin, first, how, legends, mine, near, ofMine, PIMS, quirk, say1, temper, tieTo } from './folk.ts';
import { runner } from './runner.ts';
import { say } from './tell.ts';

/** At work, on a day off, or in what is left of a day after it. */
export type Slot = 'work' | 'pier' | 'free' | 'after' | 'night';
/** Something with somebody in it. `play` gives back whoever it changed most. */
export interface Case { id: string; who: Pid; weight: number; when: readonly Slot[]; say: string; aside?: string; on: string; /** Takes the rest of the day. */ late?: true; play: (s: Scene) => Part<Pid> }
type Finder = (w: World, me: Pid) => Case | undefined;
const WORK = ['work'] as const, OFF = ['free', 'after'] as const, FREE = ['free'] as const, PIER = ['pier'] as const, NIGHT = ['night'] as const;

export const person = (w: World, id: Pid): PersonView => w.town.person(id)!;
export const flag = (w: World, me: Pid, k: string) => w.story.flags[`l:${me}:${k}`];
export const mark = (w: World, me: Pid, k: string, v: number | string | boolean = true) => { w.story.flags[`l:${me}:${k}`] = v; };
export const money = (cents: number) => `$${Math.round(Math.abs(cents) / 100).toLocaleString('en-US')}`;
export const ago = (w: World, t: number): string => { const n = dayOf(w.t) - dayOf(t); return n < 1 ? 'today' : n < 2 ? 'yesterday' : n < 7 ? `on ${WEEKDAYS[weekdayOf(t)]}` : n < 330 ? `in ${MONTHS[monthOf(t)]}` : n < 730 ? 'last year' : `${say(Math.round(n / 365))} years ago`; };
export const wayOver = (w: World): string => String(w.story.flags['p.way'] ?? 'boats');
export const ours = (w: World): number[] => (w.story.arg.lastBell as number[] | undefined) ?? (w.story.bell.length ? w.story.bell : [...KNOCK]);
const midnight = (w: World) => dayOf(w.t) * DAY;
const today = (w: World) => dayOf(w.t);
const feel = (s: Scene, who: Pid, about: Pid, trust: number, warmth: number, strain: number) => { if (who !== about && alive(s.world, who) && alive(s.world, about)) s.world.town.tell({ k: 'feel', who, about, trust, warmth, strain }); };
const both = (s: Scene, a: Pid, b: Pid, trust: number, warmth: number, strain: number) => { feel(s, a, b, trust, warmth, strain); feel(s, b, a, trust, warmth, strain); };
const recall = (s: Scene, who: Pid, withWhom: Pid, tone: number, note: string) => { if (alive(s.world, who)) s.world.town.tell({ k: 'remember', who, with: withWhom, tone, note }); };
const weigh = (id: string, words: string, on: string, how_: Act['how'], aside?: string, off?: string): Act => ({ id, say: words, on, how: how_, weigh: true, ...(aside ? { aside } : {}), ...(off ? { off } : {}) });
/** The first time I meet somebody today, what everybody knows about them. */
const meet = (s: Scene, them: Pid) => { const k = `met:${them}`; if (!flag(s.world, s.you, k)) { mark(s.world, s.you, k); s.think(quirk(s.world, them)); } };
const does = (v: PersonView, one: string, many: string) => how(v).many ? many : one;
/** Somebody keeps their word, or does not. The town's own book gets the answer. */
const owe = (s: Scene, them: Pid, me: Pid, what: 'hours' | 'cash', n: number, words: string, days: number) => { const r = s.world.town.tell({ k: 'promise', from: them, to: me, what: words, due: s.t + days * DAY }); mark(s.world, me, `owed:${them}`, `${r.ok ? r.id ?? 0 : 0}|${what}|${n}|${today(s.world)}`); };
const settled = (s: Scene, me: Pid, them: Pid, id: number, kept: boolean) => { if (id) s.world.town.tell({ k: 'settle', promise: id, kept }); mark(s.world, me, `owed:${them}`, ''); };
export const homeOf = (s: Scene, id: Pid, more: Record<string, string | number | boolean> = {}) => { const v = person(s.world, id); s.set('home', { bank: v.home?.spot ?? 'frontSouth', n: Math.min(id, ...v.household) % 64, rooms: v.home?.rooms ?? 2, kids: v.household.filter(x => (s.world.town.person(x)?.age ?? 99) < 14).length, ...more }); };
/** A counter, a ward, a classroom: one honest room with somebody on the other side of it. */
const room = (s: Scene, me: Pid, kind: string, them?: Pid) => { s.cut('room', me, 'room.me', { look: them ? `p:${them}` : 'room.thing' }).set('room', { kind }); if (them) s.put(them, 'room.them', { gaze: `p:${me}` }); };
/** People the town has lately had something happen to, newest first. */
const lately = (w: World, me: Pid, kinds: TownEventKind[], days: number, ok: (v: PersonView, note: string) => boolean = () => true): { who: Pid; t: number; note: string } | undefined => {
  const list = w.town.events({ since: w.t - days * DAY, kinds, limit: 400 }).filter(e => e.who[0] !== me && alive(w, e.who[0]) && ok(person(w, e.who[0]), e.note ?? '')); if (!list.length) return;
  const known = list.filter(e => tieTo(w, me, e.who[0])), e = known.length ? known[known.length - 1] : pick(list, w.seed, 'lately ' + kinds[0], me, today(w)); return { who: e.who[0], t: e.t, note: e.note ?? '' };
};

// ================================================================ At work
const shift: Finder = (w, me) => {
  const v = person(w, me); if (!v.job) return; const mate = near(w, me, (t, o) => t.kind !== 'partner' && o.job?.firm === v.job!.firm && !o.household.includes(me)).find(t => person(w, t.to).household.some(x => x !== t.to && alive(w, x) && (person(w, x).health < 62 || person(w, x).age < 12 || person(w, x).age > 74))); if (!mate) return;
  const c = person(w, mate.to), ill = c.household.find(x => x !== c.id && alive(w, x) && (person(w, x).health < 62 || person(w, x).age < 12 || person(w, x).age > 74))!, i = person(w, ill), h = how(c), kid = v.household.find(x => x !== me && alive(w, x) && person(w, x).age < 15), other = near(w, me, (t, o) => t.to !== c.id && o.job?.firm === v.job!.firm)[0];
  return { id: 'shift', who: c.id, weight: 34 + mate.warmth / 5, when: WORK, say: `${c.first} wants a word`, on: `p:${c.id}`, *play(s) {
    if (v.job!.firm === 'works') s.cut('works', me, 'floor.bench0', { look: `p:${c.id}` }).put(c.id, 'floor.mate', { gaze: `p:${me}` }); else room(s, me, roomFor(v), c.id);
    if (other) s.put(other.to, v.job!.firm === 'works' ? 'floor.stove2' : 'room.c1', { act: 'fold', gaze: null });
    meet(s, c.id); s.say(c.id, say1(w, 'ask shift', c.id, me, ['You’re on till the end, aren’t you?', 'I need to ask you something, and I’d like you to know I hate asking.', 'You know when somebody says “quick question”?']), { to: me });
    s.say(c.id, i.age < 12 ? `It’s ${i.first}. There’s nobody there when ${how(i).s} ${does(i, 'gets', 'get')} in. Could you do my last two hours?` : i.age > 74 ? `It’s ${ofMine(w, c.id, ill)}. ${how(i).Is} started leaving the stove on. Could you do my last two hours?` : `It’s ${ofMine(w, c.id, ill)}. ${how(i).Is} not getting better the way they said. Could you do my last two hours?`);
    const { a } = yield* s.ask('shift', [
      weigh('do', 'Do them', `p:${c.id}`, 'signal', kid ? `I told ${person(w, kid).first} six.` : 'It’s never two hours.'), weigh('no', 'Say I can’t', `p:${c.id}`, 'talk', 'I’d have to say why.'),
      ...(other ? [weigh('split', `Get ${first(w, other.to)} to split it`, `p:${other.to}`, 'signal', `${first(w, other.to)} still owes ${coin(w, 'owes', me) ? 'me' : c.first} for the snow.`)] : []),
    ], { self: temper(w, me).warmth > 4 ? 'do' : 'no', knew: [`${c.first} has somebody at home`], touches: ['work', 'home'] });
    if (a === 'do') { s.say(c.id, say1(w, 'thank shift', c.id, me, ['I’ll do yours. Any time. I’ll do your *year*.', 'You’re a—thank you. I’m going. I’m gone.', 'I’d hug you, but look at my hands.'])); both(s, c.id, me, 12, 10, -4); recall(s, c.id, me, 45, `${v.first} did my last two hours.`); mark(w, me, 'late', kid ?? 0); if (kid) feel(s, kid, me, -4, 0, 8); owe(s, c.id, me, 'hours', 2, 'two hours, back', 40); return kid ?? c.id; }
    if (a === 'split') { s.looks(other!.to, `p:${c.id}`).say(other!.to, 'An hour each? I can do anything for an hour.').say(c.id, 'I didn’t like to ask you both.').say(other!.to, 'You didn’t. That’s what’s so good about it.'); both(s, c.id, me, 8, 8, 0); both(s, c.id, other!.to, 8, 10, -6); return other!.to; }
    s.say(me, kid ? `I can’t. I told ${person(w, kid).first} six.` : 'I can’t. Not this time.').rest(.8).say(c.id, temper(w, c.id).pride > 5 ? 'No. No, of course. I don’t know why I asked.' : 'All right. It was only a chance.').think(`${h.S} ${does(c, 'doesn’t', 'don’t')} look up again till five.`); feel(s, c.id, me, -6, -4, 10); w.town.tell({ k: 'late', who: c.id, minutes: 120, why: 'had to go home' }); return c.id;
  } };
};
/** Somebody turns up to pay back two hours. */
const paidHours: Finder = (w, me) => {
  const v = person(w, me); if (!v.job) return; const t = near(w, me).find(x => { const o = String(flag(w, me, `owed:${x.to}`) ?? '').split('|'); return o[1] === 'hours' && today(w) - Number(o[3]) > 6; }); if (!t) return; const c = person(w, t.to), id = Number(String(flag(w, me, `owed:${c.id}`)).split('|')[0]);
  return { id: 'paidHours', who: c.id, weight: 90, when: WORK, say: `${c.first}’s got ${how(c).p} sleeves rolled up`, on: `p:${c.id}`, *play(s) {
    room(s, me, roomFor(v), c.id); s.say(c.id, 'Go home.', { to: me }).say(me, 'What?').say(c.id, 'I’m doing your last two hours. I’ve got it written down.').rest(.6).say(c.id, 'Go *home*. I’ve never seen your face at this time of day. It’s nice.');
    const { a } = yield* s.ask('paid', [weigh('go', 'Go home', 'room.door', 'walk', 'It’s still light.'), weigh('stay', '“Keep it. For when it’s worse.”', `p:${c.id}`, 'give', `${how(c).S}’ll only write it down again.`)], { self: 'go', touches: ['work', 'home'] });
    settled(s, me, c.id, id, a === 'go'); if (a === 'go') { mark(w, me, 'early'); both(s, c.id, me, 8, 8, -6); s.think('Nobody’s expecting me anywhere. I walk the long way, to make it last.'); } else { both(s, c.id, me, 6, 12, 4); owe(s, c.id, me, 'hours', 2, 'two hours, still', 200); s.say(c.id, 'I’m *underlining* it.'); } return c.id;
  } };
};
export const roomFor = (v: PersonView): string => ({ clinic: 'ward', school: 'class', parcels: 'depot', county: 'office', astley: 'office', grocer: 'shop', bait: 'shop', repair: 'repair', club: 'club', kitchen: 'canteen', hall: 'office', crab: 'dock', scrap: 'depot', buses: 'depot', crossing: 'ticket', works: 'bench' } as Record<string, string>)[v.job?.firm ?? 'county'] ?? 'office';

const ward: Finder = (w, me) => {
  const v = person(w, me); if (v.job?.firm !== 'clinic' || /cook|clean|recep/.test(v.job.role)) return; const e = lately(w, me, ['ill'], 40, o => o.age > 8 && (w.town.plate?.(o.id)?.ill.includes(o.id) ?? o.health < 80)); if (!e) return; const p = person(w, e.who), h = how(p), k = near(w, p.id, (_t, o) => o.id !== me && o.age > 15)[0]?.to;
  return { id: 'ward', who: p.id, weight: 52, when: WORK, say: `Bed six`, on: `p:${p.id}`, *play(s) {
    room(s, me, 'ward', p.id); s.put(p.id, 'room.bed', { stance: 'lie', gaze: `p:${me}` }).think(`Bed six. ${cap(e.note || 'nobody’s sure')}.`); meet(s, p.id); s.say(p.id, say1(w, 'ward', p.id, me, ['You’re the one with the warm hands.', 'Is it raining? I can only see the wall.', 'Am I going home?', 'Everybody who comes in here looks at the board and not at me.']), { to: me });
    const { a } = yield* s.ask('ward', [weigh('chart', 'Say what’s on the chart', 'room.thing', 'read', 'It isn’t nothing.'), weigh('sit', 'Sit down for five minutes', `p:${p.id}`, 'sit', 'There are six more beds, and one of me.'), ...(k ? [weigh('ring', `Ring ${first(w, k)}`, 'room.door', 'signal', `Nobody’s been in to see ${h.o}.`)] : [])], { self: temper(w, me).warmth > 5 ? 'sit' : 'chart', touches: ['care', 'work'] });
    if (a === 'chart') { s.say(me, 'It’s going to take a while.').rest(1).say(p.id, temper(w, p.id).pride > 5 ? 'I’ve got things to *do*.' : 'Thank you. Everybody else said “we’ll see.”'); both(s, p.id, me, 14, 4, 0); return p.id; }
    if (a === 'sit') { const told = legends(w); s.pass(25); if (told.length) s.say(p.id, pick(told, w.seed, 'ward legend', p.id, me)); else s.say(p.id, 'You don’t have to say anything.'); s.think('I’m half an hour behind for the rest of the day. It was a good half hour.'); both(s, p.id, me, 8, 16, -6); recall(s, p.id, me, 60, `${v.first} sat down.`); return p.id; }
    s.pass(50).put(k!, 'room.c0', { gaze: `p:${p.id}`, act: 'breathless' }).say(k!, 'I didn’t know. Nobody *said*.', { to: p.id }).say(p.id, 'I didn’t want to make a fuss.').say(k!, 'I’ve brought grapes. I don’t know why. You hate grapes.'); both(s, p.id, k!, 10, 16, -20); recall(s, k!, me, 55, `${v.first} called me.`); return k!;
  } };
};
const desk: Finder = (w, me) => {
  const v = person(w, me); if (v.job?.firm !== 'school' || !/teacher|aide|leader|secret/.test(v.job.role)) return;
  for (const e of w.town.events({ since: w.t - 60 * DAY, kinds: ['ill', 'rentshort', 'parted', 'arrived', 'evicted'], limit: 400 }).reverse()) {
    if (!alive(w, e.who[0])) continue; const kid = person(w, e.who[0]).household.find(x => x !== me && alive(w, x) && person(w, x).age >= 6 && person(w, x).age <= 13 && (e.kind !== 'ill' || x !== e.who[0])); if (!kid || person(w, kid).household.includes(me)) continue;
    const k = person(w, kid), h = how(k), big = k.household.find(x => alive(w, x) && person(w, x).age > 18), up = big ? mine(w, kid, big) : 'Nobody';
    return { id: 'desk', who: kid, weight: 56, when: WORK, say: `${k.first}’s asleep`, on: `p:${kid}`, *play(s) {
      room(s, me, 'class', kid); s.put(kid, 'room.them', { stance: 'sit', act: 'sleep' }).think(`${k.first}’s asleep on ${h.p} arm. Everybody’s being very good about it.`);
      const { a } = yield* s.ask('desk', [weigh('let', `Let ${h.o} sleep`, 'room.window', 'wait', 'It’s only fractions.'), weigh('wake', '“What’s a third of nine?”', `p:${kid}`, 'talk', `It’s the third time this week.`), weigh('walk', `Walk home with ${h.o}, after`, 'room.door', 'walk', 'It isn’t my job.')], { self: temper(w, me).warmth > 5 ? 'walk' : 'wake', touches: ['school', 'home'] });
      if (a === 'let') { s.pass(40).say(kid, 'I wasn’t asleep. I was doing it with my eyes shut.', { to: me }).say(me, 'What did you get?').say(kid, 'A horse.'); both(s, kid, me, 6, 10, -4); return kid; }
      if (a === 'wake') { s.say(kid, ({ ill: `${up}’s up all night coughing.`, rentshort: 'We’ve put the furniture further apart so it looks like more.', parted: 'I’ve got two bedrooms now.', arrived: 'It’s only six in the morning where we were.', evicted: 'I’m on my cousin’s floor. You can hear the fridge *thinking*.' } as Record<string, string>)[e.kind], { to: me }).rest(1.4).say(me, 'Three.').say(kid, 'What?').say(me, 'It’s three. You had enough to carry.'); both(s, kid, me, 10, 10, -6); return kid; }
      s.pass(25).cut('front', me, 'front.step', { look: 'front.door' }); if (big) s.put(big, 'front.door', { gaze: `p:${me}` }).say(big, 'What’s happened?', { to: me }).say(me, 'Fractions.').rest(.8).say(big, 'You’d better come in, then. It’s a bit of a—there’s a chair under that.'); if (big) { both(s, big, me, 12, 14, -4); recall(s, big, me, 60, `${v.first} walked ${k.first} home.`); return big; } return kid;
    } };
  }
};
/** The other end of somebody running. */
const stop: Finder = (w, me) => {
  const v = person(w, me), boat = v.job?.firm === 'crossing' && /pilot|launch/.test(v.job.role); if (!boat && !(v.job?.firm === 'buses' && v.job.role === 'driver')) return; const x = runner(w, w.t, [me]); if (!x) return; const r = person(w, x), h = how(r), pax = near(w, me, t => t.to !== x)[0]?.to;
  // Relief pilots can be on the other boat for a single watch.
  const watch = boat ? w.town.day?.(me, w.t).find(x => x.doing === 'working' && (x.spot === 'launch' || x.spot === 'wheelhouse')) : undefined;
  const launch = boat && (watch?.spot ?? v.job?.spot) === 'launch';
  const handle = launch ? 'launch.line' : boat ? 'ferry.cord' : 'bus.doors';
  return { id: 'stop', who: x, weight: 50, when: WORK, say: launch ? 'Look back at the pier' : 'Look in the mirror', on: launch ? 'launch.aft' : boat ? 'ferry.port' : 'bus.mirror', *play(s) {
    if (launch) s.moor('launch', 'west').cut('launch', me, 'launch.helm', { look: 'pier.kit', on: 'launch', stance: 'sit' }).put(x, 'pier.kit', { act: 'breathless' });
    else if (boat) s.moor('ferry', 'west').cut('ferry', me, 'ferry.nell', { look: 'ferry.port', on: 'ferry', stance: 'helm' }).put(x, 'pier.kit', { act: 'breathless' }); else s.moor('bus', 'road').cut('bus', me, 'bus.driver', { look: 'bus.mirror', stance: 'drive', on: 'bus' }).put(x, 'shelter.c', { act: 'breathless' });
    if (pax) s.put(pax, launch ? 'launch.seat2' : boat ? 'ferry.wing' : 'bus.seat1', { stance: 'sit', gaze: `p:${me}` }); s.hear('stepRun', undefined, { beats: [0, 30, 60, 90, 120, 150] }).think(`Time. And there’s somebody running with one arm in a coat.`);
    const pressure = launch ? (pax ? 'I can hear a shoe tapping on the fuel tank.' : 'The tide’s carrying the bow away from the pier.') : `${cap(say(12 + roll(18, w.seed, 'aboard', me, today(w))))} people are looking at the back of my head.`;
    const { a } = yield* s.ask('stop', [
      weigh('wait', 'Wait', handle, 'leave', pressure),
      weigh('go', launch ? 'Cast off' : boat ? 'Ring' : 'Go', handle, boat ? 'pull' : 'put', launch && !pax ? 'I’ll miss the tide.' : 'They’ve all got somebody waiting too.'),
    ], { self: temper(w, me).patience > 5 ? 'wait' : 'go', touches: ['ferry', 'home'] });
    if (a === 'wait') { if (pax) s.say(pax, 'Come *on*.', { via: 'far' }); s.rest(1.6).put(x, launch ? 'launch.step' : boat ? 'ferry.gang' : 'bus.step', { act: 'breathless', gaze: `p:${me}` }).say(x, 'Thank you. Thank you. I’ve got the—hang on.', { to: me }).rest(1).say(x, 'I haven’t got any money.').say(me, 'Sit down.'); meet(s, x); both(s, x, me, 14, 14, 0); recall(s, x, me, 65, 'They waited for me.'); if (pax) feel(s, pax, me, -2, 0, 4); w.town.tell({ k: 'late', who: me, minutes: 3, why: `waited for ${r.first}` }); return x; }
    s.hear(launch ? 'rope' : boat ? 'bell' : 'doorBus', undefined, { at: launch ? 'launch.line' : boat ? 'ferry.bell' : 'bus.door' }).rest(1.4).think(`${h.S} ${does(r, 'stops', 'stop')} running. People stop so politely.`); feel(s, x, me, -8, -6, 12); w.town.tell({ k: 'evidence', crossing: 'left behind', n: 1, by: me }); return x;
  } };
};
const rivet: Finder = (w, me) => {
  const v = person(w, me); if (v.job?.firm !== 'works' || /office|watch|owner/.test(v.job.role)) return; const t = near(w, me, (x, o) => x.kind !== 'partner' && o.job?.firm === 'works')[0]; if (!t) return; const m = person(w, t.to), h = how(m), proud = temper(w, m.id).pride > 5;
  return { id: 'rivet', who: m.id, weight: 40, when: WORK, say: 'Knock on it', on: 'floor.bench1', *play(s) {
    s.cut('works', me, 'bay4.work0', { look: 'bay4.craft' }).put(m.id, 'bay4.work1', { act: 'write', gaze: null }).hear('peck', 'Eleven rivets. Ten of them sound bored.', { at: 'bay4.craft', beats: [0, 40, 80, 120, 160] }).think('That one doesn’t sound bored.'); meet(s, m.id);
    const { a } = yield* s.ask('rivet', [weigh('tell', `Tell ${m.first}`, `p:${m.id}`, 'talk', proud ? `${h.Is} signed for it. ${h.S} won’t like it.` : `${h.Is} signed for it.`), weigh('fix', 'Stay late and do it again', 'bay4.craft', 'put', 'Nobody’d know.'), weigh('pass', 'It’s signed for', 'floor.clock', 'leave', 'It’s probably fine.')], { self: temper(w, me).caution > 4 ? 'tell' : 'fix', touches: ['work', 'training'] });
    if (a === 'tell') { if (proud) s.say(m.id, 'I listened to that one.', { to: me }).say(me, 'Listen to it again.').rest(1.2).hear('peck', undefined, { at: 'bay4.craft', beats: [0, 34] }).think(`${h.S} ${does(m, 'hears', 'hear')} it. It’s awful, watching somebody hear it.`); else s.say(m.id, 'Oh, for—thank you. Don’t tell anybody.', { to: me }).say(me, 'Who’d I tell?').say(m.id, 'I’d tell *everybody*.'); both(s, m.id, me, 10, proud ? 0 : 8, proud ? 8 : -2); return m.id; }
    if (a === 'fix') { s.pass(80).hear('hammer', undefined, { at: 'bay4.craft', beats: [0, 20, 40] }).think('Nobody’ll ever know about that one. There’s quite a lot of this town like that.'); mark(w, me, 'late', 0); return m.id; }
    s.think('It’s *probably fine*. That’s two words you never see on a tag.'); mark(w, me, 'rivet', today(w)); return m.id;
  } };
};
const parcel: Finder = (w, me) => {
  const v = person(w, me); if (v.job?.firm !== 'parcels') return; const e = w.town.events({ since: w.t - 500 * DAY, kinds: ['died', 'left'], limit: 400 }).reverse().find(x => { const p = w.town.person(x.who[0]); return p && p.age > 17 && p.ties.some(t => alive(w, t.to) && t.warmth > 40 && person(w, t.to).age > 15); }); if (!e) return;
  const x = person(w, e.who[0]), h = how(x), to = x.ties.filter(t => alive(w, t.to) && person(w, t.to).age > 15).sort((a, b) => b.warmth - a.warmth)[0].to, dead = e.kind === 'died', inside = pick(['a pair of slippers. There’s a card in them. TO ME, FROM ME', 'a harmonica, and a book called *Harmonica in a Week*', 'eleven packets of seeds, and every one of them’s a sunflower', 'a wig. It’s a very good wig', 'a jigsaw of the lamp tower. It’s got one piece taped to the lid so that it won’t get lost'], w.seed, 'parcel', x.id);
  return { id: 'parcel', who: to, weight: 48, when: WORK, say: 'There’s one left over', on: 'room.thing', *play(s) {
    room(s, me, 'depot'); s.thing('parcel', 'room.thing').think(`One left. ${x.first} ${x.last}. ${dead ? `${cap(h.p)} funeral was ${ago(w, e.t)}.` : `Left town ${ago(w, e.t)}.`}`);
    const shook = { v: false }; let a = '';
    do { ({ a } = yield* s.ask('parcel', [weigh('back', 'Stamp it', 'room.thing', 'put', 'RETURN TO SENDER. It’ll be a shelf in another town.'), weigh('take', `Take it around to ${first(w, to)}`, 'room.door', 'carry', 'It’s against the rules. The rules are on the wall.'), ...(shook.v ? [] : [{ id: 'shake', say: 'Shake it', on: 'room.thing', how: 'listen' } as Act])], { self: temper(w, me).caution > 5 ? 'back' : 'take', touches: ['work', 'rules'] })); if (a === 'shake') { shook.v = true; s.hear('soft', 'Something soft, and then something that isn’t.', { at: 'room.thing' }); } } while (a === 'shake');
    if (a === 'back') { s.hear('typing', undefined, { at: 'room.thing', beats: [0] }).think('It goes in the cage with the others. There’s a cello in there.'); return to; }
    s.cut('front', me, 'front.step', { look: 'front.door' }).put(to, 'front.door', { gaze: `p:${me}` }); meet(s, to); s.say(to, `It’s got ${h.p} name on it.`, { to: me }).say(me, 'I know. I didn’t want to just—').rest(1.6).see(`It’s ${inside}.`).say(to, `It’s ${inside.replace(/\. There’s a card.*/, '. There’s a card. “To me, from me.”')}.`).rest(1).say(to, dead ? `That’s ${h.o}. That’s ${h.o} *exactly*.` : `I’m keeping this. ${h.S} can come and get it.`); both(s, to, me, 12, 18, -6); recall(s, to, me, 75, `${v.first} brought it around.`); return to;
  } };
};
const SHORT = (w: World, me: Pid) => lately(w, me, ['rentshort'], 60, o => o.short > 0 || o.cash < 60_000);
const fare: Finder = (w, me) => {
  const v = person(w, me); if (v.job?.firm !== 'crossing' || !/clerk|deck|pier/.test(v.job.role)) return; const e = SHORT(w, me); if (!e) return; const x = person(w, e.who), h = how(x), tin = w.story.flags['g.flour'] === 'tin';
  return { id: 'fare', who: x.id, weight: 50, when: WORK, say: 'Next, please', on: `p:${x.id}`, *play(s) {
    room(s, me, 'ticket', x.id); meet(s, x.id); s.say(x.id, 'I’ve left it in my other coat.', { to: me }).think('It’s the same coat. It’s always been the same coat.');
    const { a } = yield* s.ask('fare', [...(tin ? [weigh('tin', 'Rattle the tin', 'room.thing', 'give', 'It’s off the yard gate. It’s never been empty. I don’t know who does it.')] : []), weigh('wave', 'Look at the river', 'room.window', 'look', 'I can’t see anything from here.'), weigh('pay', '“It’s a token each way.”', 'room.thing', 'talk', 'I’ve got a drawer that has to add up.')], { self: tin ? 'tin' : 'wave', touches: ['money', 'ferry'] });
    if (a === 'tin') { s.hear('token', undefined, { at: 'room.thing', beats: [0, 14, 22] }).say(x.id, 'Whose is that?').say(me, 'Yours, by the look of it.'); mark(w, me, 'tin'); both(s, x.id, me, 8, 12, -4); } else if (a === 'wave') { s.say(me, 'Is that a heron?').say(x.id, 'Where?').say(me, 'Out there. Take your time.').rest(1).think(`When I look around ${h.is} on the boat.`); both(s, x.id, me, 6, 14, -4); } else { s.say(x.id, 'I know what it costs.').rest(1).think(`${h.S} ${does(x, 'walks', 'walk')} back up the pier like somebody who’d meant to.`); feel(s, x.id, me, -8, -8, 14); }
    return x.id;
  } };
};
const till: Finder = (w, me) => {
  const v = person(w, me); if (!['grocer', 'bait'].includes(v.job?.firm ?? '') || /driver|cook/.test(v.job!.role)) return; const e = SHORT(w, me); if (!e) return; const x = person(w, e.who), h = how(x), kid = x.household.find(q => q !== x.id && alive(w, q) && person(w, q).age < 13);
  return { id: 'till', who: x.id, weight: 52, when: WORK, say: 'Ring it up', on: `p:${x.id}`, *play(s) {
    room(s, me, 'shop', x.id); meet(s, x.id); s.thing('shopping', 'room.thing').see('A loaf, a pint of milk, a bar of soap, and one birthday candle.').say(x.id, 'What’s that come to?', { to: me }).rest(.8).say(x.id, 'Take the candle off.');
    const { a } = yield* s.ask('till', [weigh('offer', '“They’re free with the bread.”', 'room.thing', 'give', 'They aren’t.'), weigh('slate', 'Write it down', 'room.window', 'write', 'There’s nine names on the slate. One of them’s mine.'), weigh('off', 'Take the candle off', 'room.thing', 'take', 'It’s forty cents.')], { self: temper(w, me).warmth > 5 ? 'offer' : 'slate', touches: ['money', 'trust'] });
    if (a === 'offer') { s.say(x.id, 'Since when?').say(me, 'Since just now.').rest(1); if (kid) s.say(x.id, `It’s ${person(w, kid).first}. ${how(person(w, kid)).S}’ll be ${say(person(w, kid).age + 1)}. ${how(person(w, kid)).S} ${does(person(w, kid), 'says', 'say')} ${how(person(w, kid)).is} already ${say(person(w, kid).age + 1)}.`); else s.say(x.id, 'It’s for me. Don’t tell anybody how many.'); both(s, x.id, me, 8, 16, -6); recall(s, x.id, me, 60, 'The candle.'); }
    else if (a === 'slate') { s.say(x.id, temper(w, x.id).pride > 5 ? 'Not on the *wall*.' : 'I’ll be in Friday.').say(me, temper(w, x.id).pride > 5 ? 'I’ll write it small.' : 'I know you will.'); both(s, x.id, me, 8, 4, temper(w, x.id).pride > 5 ? 8 : 0); } else { s.think(`I put it back in the box. It rolls. We both watch it roll.`); feel(s, x.id, me, -4, -6, 8); }
    return x.id;
  } };
};
const form: Finder = (w, me) => {
  const v = person(w, me); if (!['county', 'astley', 'hall'].includes(v.job?.firm ?? '') || !/clerk|officer|manager|agent|planner|landlord|librar/.test(v.job!.role)) return; const e = SHORT(w, me); if (!e) return; const x = person(w, e.who), h = how(x);
  return { id: 'form', who: x.id, weight: 52, when: WORK, say: 'The next one down', on: 'room.thing', *play(s) {
    room(s, me, 'office'); s.thing('letter', 'room.thing', 'open').think(`NOTICE TO QUIT. ${x.first} ${x.last}. ${x.home?.name ?? ''}. ${tieTo(w, me, x.id) ? 'I know those stairs.' : 'I could see it from here if I stood up.'}`);
    const { a } = yield* s.ask('form', [weigh('send', 'Put it in the tray', 'room.thing', 'put', 'It’s only a form.'), weigh('lose', 'Find something wrong with it', 'room.thing', 'write', 'If it’s signed in the wrong box it has to go back. That’s three weeks.'), weigh('tell', `Go and say it to ${h.o}`, 'room.door', 'walk', 'It’s on my way. It isn’t on my way.')], { self: temper(w, me).caution > 5 ? 'send' : 'lose', touches: ['rules', 'home'] });
    if (a === 'send') { s.think('It’s gone by the time I look up. They’re very quick with those.'); feel(s, x.id, me, -4, 0, 10); return x.id; }
    if (a === 'lose') { s.hear('pencil', undefined, { at: 'room.thing' }).think('There. I’ve signed it in the wrong box myself, to be sure.'); w.town.tell({ k: 'cash', who: x.id, cents: 9000, note: 'three more weeks' }); return x.id; }
    s.cut('front', me, 'front.step', { look: 'front.door' }).put(x.id, 'front.door', { gaze: `p:${me}` }); meet(s, x.id); s.say(x.id, 'You’ve got a face like a letter.', { to: me }).say(me, 'It *is* a letter. I’m only the envelope.').rest(1.2).say(x.id, temper(w, x.id).pride > 5 ? 'Well, you’ve delivered it.' : 'Do you want to come in? It’s warmer than it’s going to be.').say(me, 'There’s somebody you can go and see. I’ve written it on the back.'); both(s, x.id, me, 12, 10, 0); recall(s, x.id, me, 40, `${v.first} came and said it to my face.`); return x.id;
  } };
};
/** It has never worked. */
const heron: Finder = (w, me) => {
  const v = person(w, me), k = w.story.keepsakes.heron; if (!k || w.story.flags['heron.four'] || !(v.job?.firm === 'repair' || v.skills.some(x => x === 'electrical' || x === 'engine' || x === 'machine'))) return; const kit = 3, x = alive(w, kit) ? kit : typeof k.holder === 'number' && alive(w, k.holder) ? k.holder : 0; if (!x || x === me) return;
  return { id: 'heron', who: x, weight: 58, when: ['work', 'free'], say: 'There’s something ticking on the bench', on: 'room.thing', *play(s) {
    room(s, me, 'repair', x); s.thing('heron', 'room.thing').hear('peck', undefined, { at: 'room.thing', beats: [...KNOCK] }).say(x, x === kit ? 'It’s number forty-one. It’s never worked.' : 'It was Dad’s. It’s never worked.', { to: me }).say(me, 'What’s it meant to do?').say(x, 'Four.'); meet(s, x);
    s.think('One tooth’s been filed wrong. It’s nothing. It’s a minute’s work.');
    const { a } = yield* s.ask('heron', [weigh('fix', 'Make it do four', 'room.thing', 'put', 'It’s what they asked for.'), weigh('leave', '“There’s nothing wrong with it.”', `p:${x}`, 'give', 'Two quick, and a long wait. And then one more.'), weigh('ask', 'Ask what happens in the wait', `p:${x}`, 'listen')], { self: temper(w, me).curiosity > 5 ? 'ask' : 'fix', touches: ['heron'] });
    if (a === 'fix') { w.story.flags['heron.four'] = true; s.pass(2).hear('peck', 'One, two, three, four.', { at: 'room.thing', beats: [0, 60, 120, 180] }).rest(1.6).say(x, 'There.').rest(1.8).say(x, 'Huh.').think(`${how(person(w, x)).S} ${does(person(w, x), 'winds', 'wind')} it again, as if it might change its mind.`).hear('winding', undefined, { at: 'room.thing' }).hear('peck', 'One, two, three, four.', { at: 'room.thing', beats: [0, 60, 120, 180] }); hand(w, 'heron', k.holder, `${v.first} made it do four.`); both(s, x, me, 6, 2, 0); }
    else if (a === 'leave') { s.rest(1).say(x, 'No?').say(me, 'It’s waiting for something. I wouldn’t touch it.').rest(1.4).say(x, x === kit ? 'Thirty-four years I’ve been trying to fix that.' : 'He’d have liked you.'); both(s, x, me, 12, 18, 0); recall(s, x, me, 70, `${v.first} said there was nothing wrong with it.`); }
    else { s.say(me, 'What’s it doing, in the gap?').rest(1).say(x, x === kit ? 'I don’t know. I always thought it was listening.' : 'We used to answer it. When we were small. Everybody in the house’d go *tock*.').hear('peck', undefined, { at: 'room.thing', beats: [...KNOCK] }).think('Well, I’m not touching it now.'); both(s, x, me, 10, 16, 0); }
    return x;
  } };
};
const net: Finder = (w, me) => {
  const v = person(w, me); if (v.job?.firm !== 'crab') return; const x = near(w, me, (_t, o) => !!o.job && o.job.firm !== 'crab')[0]?.to ?? near(w, me)[0]?.to; if (!x || flag(w, me, 'net')) return; const o = person(w, x);
  return { id: 'net', who: x, weight: 44, when: WORK, say: 'Haul it in', on: 'landing.pots', *play(s) {
    s.cut('landing', me, 'landing.crabber', { look: 'landing.pots' }).hear('splash', undefined, { at: 'landing.pots' }).thing('token', 'landing.pots').think('Nine crabs, a boot, and a brass token gone green. SOONEST. ONE.');
    const { a } = yield* s.ask('net', [weigh('back', 'Throw it back', 'landing.water', 'put', 'Somebody’s been waiting for that for thirty years.'), weigh('keep', 'Spit on it and rub it', 'landing.pots', 'hold', 'It says it’s good for one crossing.'), weigh('give', `Give it to ${o.first}`, `p:${x}`, 'give', `${how(o).S}’ll ask what it’s for.`)], { self: 'keep', touches: ['token'] });
    mark(w, me, 'net'); if (a === 'back') s.hear('splash', undefined, { at: 'landing.water', gain: .4 }).think('It’ll come up again. They do.'); else if (a === 'keep') s.think('There’s a tooth mark on it. I’d like to have met them.'); else { s.put(x, 'landing.head', { gaze: `p:${me}` }).say(x, 'What’s it for?', { to: me }).say(me, 'One person. One way.').rest(1).say(x, 'Which way?'); both(s, x, me, 4, 14, 0); } return x;
  } };
};
const wall: Finder = (w, me) => {
  const v = person(w, me); if (!/road|track|garden|repairs hand|waterworks|caretaker/.test(v.job?.role ?? '')) return; const x = near(w, me, (_t, o) => o.job?.firm === v.job!.firm)[0]?.to ?? near(w, me)[0]?.to; if (!x || flag(w, me, 'wall')) return;
  return { id: 'wall', who: x, weight: 44, when: WORK, say: 'Take the panel off', on: 'room.thing', *play(s) {
    room(s, me, 'office', x); s.thing('tape', 'room.thing').think('Behind the panel there’s a bit of masking tape stuck on the pipe. It says NOT YET.'); s.say(x, 'Not yet *what*?', { to: me });
    const { a } = yield* s.ask('wall', [weigh('leave', 'Put the panel back', 'room.thing', 'put', 'Whoever it was, they asked nicely.'), weigh('add', 'Put another bit under it', 'room.thing', 'write', 'STILL NOT.'), weigh('fix', 'Fix the pipe', 'room.thing', 'hold', 'It’s been dripping since before I was born.')], { self: 'add', touches: ['work'] });
    mark(w, me, 'wall'); if (a === 'leave') s.say(x, 'Aren’t you going to *do* anything?').say(me, 'It says not yet.'); else if (a === 'add') s.hear('pencil', undefined, { at: 'room.thing' }).think('There’s a bit of space under that, for the next one.'); else s.pass(40).think('It stops dripping. It’s very quiet. I think I liked it better.'); both(s, x, me, 2, 8, 0); return x;
  } };
};
const soup: Finder = (w, me) => {
  const v = person(w, me); if (!/cook|kitchen|server|canteen|baker/.test(v.job?.role ?? '')) return; const spot = v.job!.spot, alone = w.town.present(spot, midnight(w) + 12 * 60 + 40, 80).map(x => x.pid).filter(x => x !== me && alive(w, x) && person(w, x).household.length === 1 && person(w, x).age > 17); if (alone.length < 2) return;
  const a0 = alone[roll(alone.length, w.seed, 'soup', me, today(w))], b0 = alone.find(x => x !== a0 && !tieTo(w, a0, x)); if (!b0) return; const A = person(w, a0), B = person(w, b0);
  return { id: 'soup', who: a0, weight: 50, when: WORK, say: 'Two tables', on: 'room.them', *play(s) {
    room(s, me, 'canteen', a0); s.put(a0, 'room.them', { stance: 'sit', act: 'eat', gaze: null }).put(b0, 'room.c1', { stance: 'sit', act: 'eat', gaze: null }).think(`${A.first} has that table. ${B.first} has that one. Same time every day. They’ve never once looked up.`); meet(s, a0); meet(s, b0);
    const { a } = yield* s.ask('soup', [weigh('send', `Say ${B.first}’s table’s broken`, `p:${b0}`, 'talk', 'It isn’t.'), weigh('leave', 'Let them be', 'room.thing', 'put', 'Some people like a wall.'), weigh('sit', 'Go and sit down between them', 'room.c0', 'sit', 'There’s forty more to feed.')], { self: temper(w, me).caution > 5 ? 'leave' : 'send', touches: ['lonely'] });
    if (a === 'send') { s.put(b0, 'room.c0', { stance: 'sit', gaze: `p:${a0}` }).say(b0, 'Is this anybody’s?', { to: a0 }).say(a0, 'It’s got a chair in front of it, hasn’t it.').pass(20).think('They’re arguing about salt. It’s going very well.'); both(s, a0, b0, 22, 30, 0); recall(s, a0, b0, 50, 'Their table was broken.'); }
    else if (a === 'sit') { s.say(me, 'Mind if I—').say(a0, 'It’s a free country.').say(b0, 'It’s a free *lunch*.').rest(.6).think('They both laughed. They both looked quite surprised about it.'); both(s, a0, me, 6, 14, 0); both(s, b0, me, 6, 14, 0); feel(s, a0, b0, 8, 10, 0); } else s.think('They finish at the same time. They get up at the same time. One waits by the door for the other to go.'); return a0;
  } };
};
const bin: Finder = (w, me) => {
  const v = person(w, me); if (!/clean|porter|orderly/.test(v.job?.role ?? '')) return; const x = w.town.present(v.job!.spot, midnight(w) + 11 * 60, 120).map(q => q.pid).find(q => q !== me && alive(w, q) && (person(w, q).want.kind === 'better' || person(w, q).want.kind === 'train' || person(w, q).want.kind === 'leave') && !!person(w, q).job); if (!x) return; const o = person(w, x), h = how(o);
  return { id: 'bin', who: x, weight: 46, when: WORK, say: 'Empty the trash', on: 'room.thing', *play(s) {
    room(s, me, 'office'); s.thing('paper', 'room.thing', 'balls').think(`${o.first}’s wastebasket. It’s been written five times. DEAR SIR. DEAR SIR OR MADAM. TO WHOM. HELLO. The last one only says I’D LIKE TO TRY.`);
    const { a } = yield* s.ask('bin', [weigh('desk', 'Smooth it out and leave it on the desk', 'room.thing', 'put', `${h.S}’d know somebody’d read it.`), weigh('bag', 'In the bag', 'room.door', 'carry', 'That’s what the bag’s for.'), weigh('add', 'Write SEND THIS ONE on it', 'room.thing', 'write', 'It isn’t my desk.')], { self: temper(w, me).caution > 4 ? 'bag' : 'add', touches: ['work', 'trust'] });
    if (a === 'bag') s.think('You hear a lot, emptying wastebaskets. Nobody ever empties one twice.'); else { s.think(a === 'desk' ? 'I stood the stapler on it so that it couldn’t get away.' : 'In capitals, so they wouldn’t know it was me. Everybody here writes in capitals now.'); w.town.tell({ k: 'cash', who: x, cents: 0, note: 'a stamp' }); w.town.tell({ k: 'remember', who: x, with: me, tone: 45, note: 'Somebody got it out of the trash.' }); mark(w, me, 'bin', x); } return x;
  } };
};

// ================================================================ In your own time
const missed: Finder = (w, me) => {
  if (wayOver(w) === 'none') return; const v = person(w, me); if (!v.job || SPOTS[v.job.spot].bank !== 'yard' || !v.home || SPOTS[v.home.spot].bank !== 'town' || v.job.end > 18 * 60 + 5 || v.job.end < 16 * 60) return;
  const e = w.town.events({ since: w.t - 150 * DAY, kinds: ['missed'], limit: 400 }).reverse().find(x => x.who[0] !== me && alive(w, x.who[0]) && tieTo(w, me, x.who[0])); if (!e) return; const them = e.who[0], o = person(w, them), h = how(o), full = /room/.test(e.note ?? '');
  return { id: 'missed', who: them, weight: 54, when: PIER, say: `Walk down with ${o.first}`, aside: `${h.S} missed it ${ago(w, e.t)}.`, on: 'yard.inside', *play(s) {
    s.until(Math.max(s.t, midnight(w) + 17 * 60 + 58)); s.moor('ferry', 'west').cut('pier', me, 'pier.jo', { look: 'pier.head' }).put(them, 'pier.kit', { act: 'breathless', gaze: `p:${me}` }); meet(s, them);
    s.say(them, full ? `I was on the end of the line. They got to the person in front of me, and that was that.` : 'I was late out. I could see everybody’s *backs*.', { to: me }).say(me, 'What did you do?').say(them, say1(w, 'did what', them, me, ['I walked up and down. I told the heron all about it.', 'I ate a whole pie. It wasn’t mine.', 'I sat in the gate hut with whoever’s on, and I learned cribbage. I lost a hat.', 'I waited. It’s amazing how much there is of it.']));
    s.think(`There’s room for about ${say(3 + roll(4, w.seed, 'room', me, today(w)))} more, and there’s a man behind us with a wheelbarrow.`);
    const last = near(w, me, (t, x) => t.to !== them && !!x.job && SPOTS[x.job.spot].bank === 'yard')[0]?.to;
    const { a } = yield* s.ask('board', [weigh('on', `Get ${o.first} on in front of me`, `p:${them}`, 'give', 'That’s one place less, then.'), weigh('go', 'Get on', 'pier.head', 'walk', 'Somebody’s got to be last.'), ...(last ? [weigh('back', `Go back and shout for ${first(w, last)}`, 'yard.inside', 'signal', 'There’s still a light on in there.')] : [])], { self: temper(w, me).warmth > 5 ? 'on' : 'go', touches: ['ferry', 'home'] });
    if (a === 'on') { s.say(them, 'After you.').say(me, 'After *you*.').say(them, 'We’ll both miss it at this rate.').think('I get the last bit of rail. If nobody breathes in, it’s nearly comfortable.'); both(s, them, me, 8, 8, -2); recall(s, them, me, 30, `${first(w, me)} let me on first.`); }
    else if (a === 'back') { s.say(me, `${first(w, last!).toUpperCase()}!`).rest(1.2).hear('stepRun', undefined, { at: 'yard.inside', beats: [0, 30, 60, 90, 120, 150] }).put(last!, 'pier.tolly', { act: 'breathless', gaze: `p:${me}` }).say(last!, 'What time *is* it?', { to: me }).think('Somebody’s holding the gate. I never see who.'); both(s, last!, me, 12, 14, -4); recall(s, last!, me, 55, `${first(w, me)} came back and shouted for me.`); s.until(midnight(w) + 18 * 60 + 19); return last!; }
    else { s.think(`When I look back ${h.is} reading the board, as if it might have changed.`); feel(s, them, me, -4, -4, 8); w.town.tell({ k: 'evidence', crossing: 'left behind', n: 1, by: me }); }
    s.until(midnight(w) + 18 * 60 + 19); return them;
  } };
};
/** I have said yes to something, and nobody in this house knows it. */
const starting: Finder = (w, me) => {
  const v = person(w, me), o = w.town.plate?.(me)?.starting; if (!o) return; const mate = v.household.find(x => x !== me && alive(w, x) && person(w, x).age > 17), more = o.wage - (v.job?.wage ?? 0), days = Math.max(1, dayOf(o.from) - today(w)), late = o.end > 20 * 60 || o.start < 6 * 60;
  return { id: 'starting', who: mate ?? me, weight: 66, when: OFF, say: 'Get the letter out again', aside: 'It’s been behind the clock since Tuesday.', on: 'home.clock', *play(s) {
    s.cut('home', me, 'home.table', { stance: 'sit', look: 'home.letter' }).thing('letter', 'home.letter', 'open'); homeOf(s, me); s.think(`${cap(o.role)}. I’ve said yes. It’s ${days === 1 ? 'tomorrow' : `in ${say(days)} days`}. ${v.job ? more > 0 ? `It’s ${money(more)} a month more.` : `It’s ${money(more)} a month less.` : 'It’s a job.'}`);
    if (!mate) { yield* s.ask('starting', [{ id: 'again', say: 'Read it again', on: 'home.letter', how: 'read' }, { id: 'coat', say: 'Try the coat on', on: 'home.coat', how: 'hold' }], { self: 'coat' }); s.think('I look like somebody who’s got a job there. I suppose that’s how it’s done.'); return me; }
    s.put(mate, 'home.chair1', { stance: 'sit', gaze: `p:${me}` }).say(mate, 'What’s that?', { to: me });
    const { a } = yield* s.ask('starting', [weigh('tell', 'Tell them', `p:${mate}`, 'give', late ? 'I’d be going out as they came in.' : 'It’s good news. It’s *mostly* good news.'), weigh('clock', '“It’s from the electric.”', 'home.clock', 'put', 'There’s Sunday.'), weigh('no', 'Ring up and say I’ve changed my mind', 'home.letter', 'signal', v.short > 0 ? `We’re ${money(v.short)} short this month.` : 'I haven’t, though.')], { self: temper(w, me).caution > 5 ? 'clock' : 'tell', touches: ['work', 'home', 'money'] });
    if (a === 'tell') { s.rest(1).say(mate, late ? 'So we’d see each other on Sundays.' : 'And you were going to say this *when*?').rest(.6).say(mate, late ? 'We’re having a proper supper, then. On Sunday. With a *cloth*.' : 'Come here. Well done. You idiot.'); both(s, mate, me, 8, 10, -4); } else if (a === 'clock') { s.say(mate, 'We don’t get anything from the electric.').rest(1).think('I’ve put it back behind the clock. The clock’s leaning.'); both(s, mate, me, -8, -2, 12); mark(w, me, 'hid', today(w)); }
    else { const j = v.job; if (j) w.town.tell({ k: 'hire', who: me, firm: j.firm, role: j.role, start: j.start, end: j.end, spot: j.spot, wage: j.wage }); s.say(me, 'I won’t be coming. No. No, it’s nothing you did.').think('There was somebody else’s name read out behind her before she’d even put it down.'); both(s, mate, me, 2, 2, 0); } return mate;
  } };
};
const rent: Finder = (w, me) => {
  const v = person(w, me), e = w.town.events({ since: w.t - 45 * DAY, kinds: ['rentshort'], limit: 200 }).reverse().find(x => !v.household.includes(x.who[0]) && alive(w, x.who[0]) && tieTo(w, me, x.who[0])); if (!e || v.cash < 40_000 || v.age < 18 || flag(w, me, `owed:${e.who[0]}`)) return; const o = person(w, e.who[0]), h = how(o), sum = Math.min(30_000, Math.floor(v.cash / 40_000) * 10_000), proud = temper(w, o.id).pride > 5;
  return { id: 'rent', who: o.id, weight: 44, when: OFF, say: `Look in on ${o.first}`, aside: `${h.S} ${does(o, 'hasn’t', 'haven’t')} been buying anything.`, on: `p:${o.id}`, *play(s) {
    s.cut('front', me, 'front.step', { look: 'front.door' }).put(o.id, 'front.door', { gaze: `p:${me}` }); meet(s, o.id); s.say(o.id, say1(w, 'rent', o.id, me, ['Oh. You. I thought you were somebody with a form.', 'I’d ask you in, but it’s all in boxes. It isn’t for any reason.', 'We’re having soup. We’ve *been* having soup.']), { to: me }).think('There’s an envelope on the mat, and it hasn’t been opened. There’s another one under it.');
    const { a } = yield* s.ask('rent', [weigh('lend', `Lend ${h.o} ${money(sum)}`, `p:${o.id}`, 'give', `I’ve got ${money(v.cash)}. That’s all there is.`), weigh('food', 'Say I made too much stew', 'front.step', 'put', 'I’d have to go home and make too much stew.'), weigh('say', 'Say I saw the envelope', 'front.door', 'talk', proud ? `${h.S} won’t like it.` : 'Somebody has to.')], { self: temper(w, me).warmth > 5 ? 'lend' : 'food', touches: ['money', 'trust'] });
    if (a === 'lend') { s.say(o.id, 'I can’t take that.').say(me, 'It isn’t a present. I want it back.').say(o.id, proud ? 'By June. I’m writing it down. Give me a pen. I’m writing it *down*.' : 'You’re an awful liar.'); if (w.town.tell({ k: 'cash', who: me, cents: -sum, note: `lent to ${o.first}` }).ok) w.town.tell({ k: 'cash', who: o.id, cents: sum, note: `lent by ${v.first}` }); owe(s, o.id, me, 'cash', sum, `${money(sum)}, back`, 120); both(s, o.id, me, 14, 10, proud ? 8 : 0); }
    else if (a === 'food') { s.say(me, 'I’ve made far too much stew.').say(o.id, 'When?').say(me, 'About an hour from now.').rest(.6).think(`${h.S} ${does(o, 'laughs', 'laugh')}, and then ${h.s} ${does(o, 'has', 'have')} to look at the street for a bit.`); both(s, o.id, me, 6, 14, -6); }
    else { s.say(me, 'You’ve got one there you haven’t opened.').rest(1).say(o.id, proud ? 'I know what’s in it.' : 'Would you open it? I’ll hold on to your arm.'); if (proud) both(s, o.id, me, -4, -4, 14); else { s.think('It says what they always say. But it says who to go and see, and we were both at school with her.'); both(s, o.id, me, 12, 8, 0); } }
    return o.id;
  } };
};
const paidCash: Finder = (w, me) => {
  const t = near(w, me).find(x => { const o = String(flag(w, me, `owed:${x.to}`) ?? '').split('|'); return o[1] === 'cash' && today(w) - Number(o[3]) > 25; }), book = t ? undefined : w.town.plate?.(me)?.promises.find(x => x.to === me && x.state === 'open' && /\$\d/.test(x.what) && alive(w, x.from) && w.t - x.made > 10 * DAY); if (!t && !book) return;
  const o = person(w, t?.to ?? book!.from), h = how(o), [id, , cents] = t ? String(flag(w, me, `owed:${o.id}`)).split('|').map(Number) : [book!.id, 0, Number(/\$([\d,]+)/.exec(book!.what)![1].replace(',', '')) * 100], able = o.cash > cents * 1.4;
  return { id: 'paidCash', who: o.id, weight: 90, when: OFF, say: `${o.first}’s at the door`, aside: `${h.S} knocked, and then ${h.s} went and stood by the gate.`, on: 'home.door', *play(s) {
    s.cut('front', me, 'front.door', { look: `p:${o.id}` }).put(o.id, 'front.step', { gaze: `p:${me}` });
    if (able) {
      s.thing('envelope', `p:${o.id}`).say(o.id, 'It’s all there. I’ve written PAID on the outside so that there’s no argument.', { to: me });
      const { a } = yield* s.ask('repaid', [weigh('take', 'Take it', `p:${o.id}`, 'take', 'It’s thicker than it ought to be. It’s all ones.'), weigh('back', '“Keep half.”', `p:${o.id}`, 'give', temper(w, o.id).pride > 5 ? `${h.S}’d never forgive me.` : `${h.S}’d let me.`)], { self: 'take', touches: ['money', 'trust'] });
      const back = a === 'take' ? cents : Math.round(cents / 2); if (w.town.tell({ k: 'cash', who: o.id, cents: -back, note: 'paid back' }).ok) w.town.tell({ k: 'cash', who: me, cents: back, note: `from ${o.first}` }); settled(s, me, o.id, id, true);
      if (a === 'take') { s.say(me, 'Thank you.').rest(.8).say(o.id, 'No, but—*thank* you.').think(`${h.S} ${does(o, 'goes', 'go')} down the path about a foot taller.`); both(s, o.id, me, 14, 8, -20); } else { s.say(o.id, temper(w, o.id).pride > 5 ? 'Don’t you *dare*.' : 'Really?'); both(s, o.id, me, 0, 8, temper(w, o.id).pride > 5 ? 10 : -6); } return o.id;
    }
    s.say(o.id, `I haven’t got it. I’ve got ${money(Math.max(2000, Math.round(cents / 4)))}, and I’ve got this chair.`, { to: me }).thing('chair', 'front.step').think('It’s a good chair. I’ve sat in it.');
    const { a } = yield* s.ask('chair', [weigh('chair', 'Take the chair', 'front.step', 'carry', 'We don’t need a chair.'), weigh('need', '“I need it back.”', `p:${o.id}`, 'talk', `It’s ${money(cents)}.`), weigh('let', '“What money?”', `p:${o.id}`, 'give', `It’s ${money(cents)}.`)], { self: temper(w, me).warmth > 5 ? 'let' : 'chair', touches: ['money', 'trust'] });
    settled(s, me, o.id, id, a !== 'need'); if (a === 'chair') { s.say(me, 'That’s worth more than I lent you.').say(o.id, 'It *is*, isn’t it.'); mark(w, me, 'chair', o.id); both(s, o.id, me, 10, 12, -14); } else if (a === 'let') { s.rest(.6).say(o.id, 'The—oh.').rest(1).say(o.id, 'You’re doing the thing again. You’re *lying*.').say(me, 'Mind the step.'); both(s, o.id, me, 16, 20, -10); recall(s, o.id, me, 85, `${first(w, me)} said “what money?”`); } else { s.rest(1).say(o.id, 'Right. No. You’re right.').think(`${h.S} ${does(o, 'takes', 'take')} the chair away with ${h.o}.`); both(s, o.id, me, -12, -14, 24); } return o.id;
  } };
};
// A report can establish a separation. It cannot tell you where one of
// them slept that night. Keep the second speaker's guess in a question.
const NEWS: Record<string, { heard: (n: string) => string; ask: string; guess: string; reply: string; correct: (n: string) => string; admit: string }> = {
  'has parted from somebody': {
    heard: n => `${n} split up with somebody`, ask: 'you two split up',
    guess: 'Which one had to move out?', reply: 'We did. I’m keeping the rest between us.',
    correct: () => 'I said they split up. I don’t know who lives where.',
    admit: 'I had the bags packed in my head.',
  },
  'is with somebody': {
    heard: n => `${n}’s seeing somebody`, ask: 'you’re seeing somebody',
    guess: 'Did you say they’d set a date?', reply: 'I am. Don’t go asking me for a name.',
    correct: () => 'A date? I don’t even know a name.',
    admit: 'I put a ring on it pretty quick, didn’t I?',
  },
  'was let go': {
    heard: n => `they let ${n} go`, ask: 'they let you go',
    guess: 'Was it the whole shift?', reply: 'They did. I’d like to tell the next person myself.',
    correct: n => `I said ${n}. That’s one name.`,
    admit: 'And here I had the whole shift out on the curb.',
  },
  'was put out': {
    heard: n => `${n} got put out`, ask: 'you got put out',
    guess: 'Did you say they changed the locks?', reply: 'Yes. If you hear of a place, come find me.',
    correct: () => 'I didn’t say a word about the locks.',
    admit: 'Funny. I could see the key going round and round.',
  },
  'broke a promise': {
    heard: n => `${n} went back on a promise`, ask: 'you went back on a promise',
    guess: 'Was it money you said?', reply: 'I did. That’s between me and the one I promised.',
    correct: () => 'I said a promise. You put the money in.',
    admit: 'I was going to ask how much.',
  },
};
const rumor: Finder = (w, me) => {
  const report = w.town.beliefs(me)
    .filter(b => b.from && b.value === 1 && b.sure < 80 && w.t - b.t < 200 * DAY)
    .map(b => ({ b, f: w.town.fact?.(b.fact) }))
    .find(({ f }) => f && Object.hasOwn(NEWS, f.what) && alive(w, f.subject) && f.subject !== me && !person(w, me).household.includes(f.subject));
  if (!report) return;
  const { b } = report, f = report.f!, sub = person(w, f.subject), topic = NEWS[f.what];
  const asks = near(w, me, (t, o) => t.to !== sub.id && t.to !== b.from && o.age > 11)[0]?.to;
  if (!asks) return;
  const from = first(w, b.from), line = topic.heard(sub.first), doubt = b.sure < 45;
  const heard = b.via === 'phone' ? `${from} told me over the phone.` : b.via === 'room' ? `${from} told me in person.` : `I had it from ${from}.`;
  return { id: 'rumor', who: sub.id, weight: 42, when: OFF, say: `${first(w, asks)} asks about ${sub.first}`, aside: `${heard} ${doubt ? 'I wouldn’t swear to it.' : 'It sounds right to me.'}`, on: `p:${asks}`, *play(s) {
    s.cut('shelter', me, 'shelter.b', { look: `p:${asks}` }).put(asks, 'shelter.bench', { stance: 'sit', gaze: `p:${me}` });
    meet(s, asks);
    const opening = tieTo(w, asks, me)?.kind === 'parent' ? `${mine(w, asks, me)}, how’s` : 'How’s';
    s.say(asks, `${opening} ${sub.first} ${sub.last} making out?`, { to: me }).rest(.5)
      .think(`${from} told me ${line}.`);
    const { a } = yield* s.ask('rumor', [
      weigh('tell', 'Say what I heard', `p:${asks}`, 'talk', `It’s what ${from} said.`),
      weigh('dont', '“You’d have to ask them.”', 'shelter.sign', 'leave', `${first(w, asks)} might take that as a yes.`),
      weigh('go', `Go and ask ${sub.first}`, 'rise.foot', 'walk', 'It’s right out of my way.'),
    ], { self: temper(w, me).caution > 5 ? 'dont' : 'tell', touches: ['rumor', 'trust'] });
    if (a === 'tell') {
      s.say(me, `${from} said ${line}.`, { to: asks }).say(me, doubt ? 'I wouldn’t put my name to it.' : 'That’s all I heard.');
      const told = w.town.tell({ k: 'tell', from: me, to: asks, fact: b.fact, sure: b.sure, spot: 'shelter' });
      if (told.ok) mark(w, me, 'said', `${sub.id}|${f.what}|${today(w)}|${told.event}`);
      s.say(asks, 'I’ll keep your name out of it.');
    } else if (a === 'dont') {
      s.say(me, 'You’d have to ask them.').say(asks, 'Oh. So there *is* something.').say(me, 'I didn’t say that.');
    } else {
      s.cut('front', me, 'front.c7', { look: `p:${sub.id}` }).put(sub.id, 'front.c6', { act: 'sweep', gaze: `p:${me}` });
      meet(s, sub.id);
      const firsthand = w.town.beliefs(sub.id).find(x => x.root === b.root && !x.from);
      const reply = !firsthand ? 'Who told you that?' : firsthand.value === b.value ? topic.reply : 'No. Somebody’s got that wrong.';
      s.say(me, `I heard ${topic.ask}. Is that right?`, { to: sub.id }).rest(1).say(sub.id, reply);
      if (firsthand) w.town.tell({ k: 'tell', from: sub.id, to: me, fact: firsthand.fact, spot: 'frontNorth' });
      both(s, sub.id, me, 14, 14, -2);
      recall(s, sub.id, me, 50, `${first(w, me)} came and asked me.`);
    }
    return a === 'go' ? sub.id : asks;
  } };
};

// A later conversation needs an actual listener. Older saves remember
// the day and topic. Recover a unique telling from that day's journal.
function listener(w: World, me: Pid, subject: Pid, what: string, day: number, receipt?: string) {
  const since = day * DAY, until = since + DAY - 1;
  const entries = receipt ? [w.town.event(Number(receipt))] : w.town.events({ who: me, kinds: ['told'], since, until });
  const heard = entries.filter(e => {
    if (!e || e.kind !== 'told' || !e.n || e.who[0] !== me || e.who.length !== 2 || e.t < since || e.t > until) return false;
    const f = w.town.fact?.(e.n);
    return f && f.subject === subject && f.what === what && e.why.includes(f.root);
  });
  return heard.length === 1 ? heard[0]!.who[1] : undefined;
}
const round: Finder = (w, me) => {
  const [sub, what, when, receipt] = String(flag(w, me, 'said') ?? '').split('|');
  const x = Number(sub), day = Number(when);
  if (!sub || !Number.isInteger(day) || today(w) - day < 3 || !alive(w, x) || !Object.hasOwn(NEWS, what)) return;
  const t = listener(w, me, x, what, day, receipt);
  if (!t || t === x || !alive(w, t)) return;
  const o = person(w, x), topic = NEWS[what], correction = topic.correct(o.first);
  return { id: 'round', who: x, weight: 64, when: OFF, say: `${first(w, t)} has one more question`, on: `p:${t}`, *play(s) {
    s.cut('landing', me, 'rail.4', { look: `p:${t}` }).put(t, 'rail.3', { gaze: `p:${me}` })
      .say(t, `When you said ${topic.heard(o.first)}…`, { to: me }).rest(.6).say(t, topic.guess)
      .think('I never said that part.');
    const { a } = yield* s.ask('round', [
      weigh('own', 'Set it straight', `p:${t}`, 'talk', `“${correction}”`),
      weigh('nod', 'Let it stand', 'landing.water', 'look', 'It’ll have a horse in it by Friday.'),
      weigh('tell', `Go and tell ${o.first}`, 'rise.foot', 'walk', `I owe ${how(o).o} that much.`),
    ], { self: temper(w, me).pride > 5 ? 'nod' : 'own', touches: ['rumor', 'trust'] });
    mark(w, me, 'said', '');
    if (a === 'own') {
      s.say(me, correction, { to: t }).rest(.8).say(t, topic.admit);
      both(s, t, me, 8, 8, 0);
    } else if (a === 'nod') {
      s.say(t, 'I thought that was what you meant.');
      feel(s, t, me, -6, -4, 10);
    } else {
      s.cut('front', me, 'front.c7', { look: `p:${x}` }).put(x, 'front.c6', { act: 'fold', gaze: `p:${me}` })
        .say(me, `I talked about you to ${first(w, t)}. At the bus stop.`, { to: x }).rest(1.6)
        .say(x, temper(w, x).pride > 5 ? 'Did you run out of things to say about yourself?' : 'Next time, send them up here.');
      both(s, x, me, 6, 4, temper(w, x).pride > 5 ? -8 : -16);
    }
    return a === 'tell' ? x : t;
  } };
};
const going: Finder = (w, me) => {
  const v = person(w, me), close = near(w, me, (_x, o) => o.age > 16 && !v.household.some(y => y === o.id && _x.kind === 'partner')).slice(0, 14), sure = close.find(x => w.town.plate?.(x.to)?.leaving), t = sure ?? close.find(x => (x.kind === 'child' && person(w, x.to).age < 30) || (x.kind === 'friend' && person(w, x.to).age < 28 && person(w, x.to).want.kind === 'better')); if (!t || v.age < 14) return; const o = person(w, t.to), h = how(o), kid = t.kind === 'child';
  return { id: 'going', who: o.id, weight: sure ? 74 : 34, when: FREE, say: `Carry ${o.first}’s bag`, aside: kid ? `${h.Is} only going to look. That’s what ${h.s} said.` : `${h.Is} bought a ticket.`, on: 'shelter.bench', *play(s) {
    s.moor('bus', 'road').cut('shelter', me, 'shelter.b', { look: `p:${o.id}` }).put(o.id, 'shelter.a', { gaze: 'shelter.sign' }).thing('case', 'shelter.bench'); meet(s, o.id); s.say(o.id, say1(w, 'going', o.id, me, ['It’s only a room. It’s got a sink in it. You can brush your teeth in *bed*.', 'It’s a year. Everybody goes for a year.', 'Don’t wait for it to go. It’s worse if you wait.']), { to: me });
    if (kid) s.say(me, 'Have you got your good coat?').say(o.id, `${called(w, me, o.id)}. I’m *wearing* it.`); else s.say(me, 'What’s there that isn’t here?').say(o.id, 'I don’t know. That’s what’s there.');
    const { a } = yield* s.ask('going', [weigh('money', 'Put something in the coat pocket', `p:${o.id}`, 'put', v.cash > 60_000 ? 'Two hundred dollars. For when it goes wrong.' : 'It’s forty dollars. It’s what there is.'), weigh('stay', '“You could stay till Sunday.”', 'shelter.bench', 'talk', 'I said that last Sunday.'), weigh('wave', 'Say nothing, and wave', 'shelter.c', 'wait', `${h.S} won’t look around. ${h.S} never ${does(o, 'does', 'do')}.`)], { self: temper(w, me).patience > 5 ? 'wave' : 'money', touches: ['home', 'leaving'] });
    if (a === 'stay') { s.rest(1.4).say(o.id, 'What’s on Sunday?').say(me, 'Lunch.').rest(1.6).hear('doorBus', undefined, { at: 'bus.door' }).think('The bus goes. There’s just the three of us. Me, and the suitcase, and what I’ve done.'); both(s, o.id, me, -2, 6, 14); return o.id; }
    s.hear('doorBus', undefined, { at: 'bus.door' }); if (a === 'money') { s.think(`${h.S} ${does(o, 'finds', 'find')} it before the doors are even shut, and ${does(o, 'makes', 'make')} a face at me through the glass.`); w.town.tell({ k: 'cash', who: me, cents: v.cash > 60_000 ? -20_000 : -4_000, note: `in ${o.first}’s coat pocket` }); } else s.think(`${h.S} ${does(o, 'looks', 'look')} around. ${h.S} never ${does(o, 'does', 'do')} that.`);
    both(s, o.id, me, 8, 10, -8); recall(s, o.id, me, 70, a === 'money' ? `${v.first} put money in my coat.` : `${v.first} waved.`); w.town.tell({ k: 'leave', who: o.id }); mark(w, me, 'gone', o.id); mark(w, me, 'away', `${o.id}|${today(w)}`); return near(w, me)[0]?.to ?? me;
  } };
};
const postcard: Finder = (w, me) => {
  const [id, day] = String(flag(w, me, 'away') ?? '').split('|').map(Number), o = id ? w.town.person(id) : undefined; if (!o || today(w) - day < 20 || o.died !== undefined) return; const h = how(o), v = person(w, me), bad = v.short > 0 || v.health < 55, who_ = near(w, me)[0]?.to ?? me;
  return { id: 'postcard', who: who_, weight: 72, when: OFF, say: `Write back to ${o.first}`, aside: `${h.S} sent a tram.`, on: 'home.letter', *play(s) {
    s.cut('home', me, 'home.table', { stance: 'sit', look: 'home.letter' }).thing('postcard', 'home.letter'); homeOf(s, me); s.see('A postcard of a tram.').say(o.id, say1(w, 'card', o.id, me, ['It’s loud. I can’t sleep. It’s wonderful. How’s everything?', 'You can get crab here. It isn’t crab. How’s everything?', 'I’ve met somebody from the *island*. How’s everything?']), { via: 'radio' });
    const { a } = yield* s.ask('card', [weigh('fine', 'EVERYTHING’S FINE', 'home.letter', 'write', bad ? 'It isn’t.' : 'It is. It’s a bit big, though, with two.'), weigh('true', 'Write what it’s really like', 'home.letter', 'write', `${h.S}’d be on the next bus.`), weigh('small', 'Tell them about the gull', 'home.window', 'look', 'It came in and stood on the bread.')], { self: temper(w, me).caution > 4 ? 'fine' : 'small', touches: ['home', 'leaving'] });
    mark(w, me, 'away', ''); s.hear('pencil', undefined, { at: 'home.letter' }); if (a === 'true') s.think('Four sides. I’ve crossed out *come home* three times. I’ve left it so you can read it.'); else if (a === 'small') s.think('It’s the longest thing I’ve ever written. It’s all gull.'); else s.think('I press so hard it goes through to the table. EVERYTHING’S FINE. It’ll be there for years.'); return who_;
  } };
};
const old: Finder = (w, me) => {
  const v = person(w, me), t = near(w, me, (_x, o) => o.age >= 70 && o.household.filter(y => alive(w, y)).length === 1)[0], id = t?.to ?? w.town.living().find(x => { const o = person(w, x); return o.age >= 74 && o.household.length === 1 && o.home?.spot === v.home?.spot && x !== me; }); if (!id || v.age > 74) return; const o = person(w, id), h = how(o), told = legends(w); if (!told.length) return; const story = pick(told, w.seed, 'legend', id, me);
  return { id: 'old', who: id, weight: 38, when: OFF, say: `Take ${o.first} ${coin(w, 'bring', id) ? 'a loaf' : 'the paper'}`, aside: `${cap(say(o.age))}, and nobody on the other side of the table.`, on: `p:${id}`, *play(s) {
    s.cut('home', me, 'home.chair1', { look: `p:${id}`, stance: 'sit' }).set('home', { bank: o.home?.spot ?? 'riseMid', n: id % 64, rooms: 1, old: true, kids: 0 }).put(id, 'home.table', { stance: 'sit', gaze: `p:${me}` }); meet(s, id); s.say(id, say1(w, 'old', id, me, ['You’ve got a look of somebody. It’ll come to me. It’ll come to me at four in the morning.', 'Sit there. Not there. *There*.', 'I was going to say something when you came in. It was very good.']), { to: me }).say(id, story);
    const { a } = yield* s.ask('old', [{ id: 'more', say: 'Ask what happened next', on: `p:${id}`, how: 'listen', cost: 40 }, { id: 'wrong', say: '“That’s not how I heard it.”', on: `p:${id}`, how: 'talk', cost: 15 }, { id: 'dishes', say: 'Do the dishes while it goes on', on: 'home.stove', how: 'put', cost: 25 }], { self: 'dishes' });
    if (a === 'more') { s.say(id, say1(w, 'next', id, me, ['Nothing happened next. That’s how you know it’s true.', 'Next? Next we all went home and had our supper. People always leave that out.', 'I’ll tell you who’d know. They’re dead, though.'])).think('It’s better the second time. There’s a horse in it now.'); w.story.flags['legend.horse'] = true; } else if (a === 'wrong') s.say(id, 'Were you there?').say(me, 'No.').say(id, 'Neither was I. So we’re even.'); else s.think('There’s one plate. There’s one of everything. I put it back exactly where it was.').say(id, 'You can come again.');
    both(s, id, me, 6, a === 'wrong' ? 4 : 14, 0); recall(s, id, me, 45, `${v.first} came and sat.`); return id;
  } };
};
/** What a trade knows, said to somebody who does not know it yet. */
const TRADE: Partial<Record<string, { ask: string; tell: string; made: string }>> = {
  airframe: { ask: 'How do you know if a rivet’s good?', tell: 'You knock on it twice. If it’s good, it sounds bored.', made: 'a strip of aluminum with eleven rivets in it. One of them’s good' }, engine: { ask: 'Why’s it stopped?', tell: 'It hasn’t stopped. It’s thinking. Listen to it think.', made: 'an engine into more pieces than it came in' }, electrical: { ask: 'What does the red one do?', tell: 'Whatever the last person thought it did.', made: 'a doorbell. It’s attached to the cat' },
  machine: { ask: 'How do you get it square?', tell: 'You don’t. You get it so that nobody else can tell.', made: 'a cube with five sides' }, stores: { ask: 'How do you know where everything is?', tell: 'It’s where you’d look second.', made: 'a system. It’s by color' }, boat: { ask: 'How do you know where the bottom is?', tell: 'You ask it. With a stick.', made: 'a stick with marks on it' }, drive: { ask: 'How do you get it around the corner?', tell: 'You look at where you’re going. You don’t look at the wall.', made: 'a dent' },
  care: { ask: 'What do you say to them?', tell: 'Mostly you say what you’re doing with your hands.', made: 'a splint for a chair leg' }, cook: { ask: 'How do you know when it’s done?', tell: 'It stops arguing.', made: 'something. It’s mainly cinnamon' }, trade: { ask: 'How do you add it up so fast?', tell: 'I don’t. I look at their faces.', made: 'a shop. It sells you your own pens' }, office: { ask: 'What’s all the paper for?', tell: 'So that nobody can say they weren’t told.', made: 'a form for borrowing the scissors' },
  music: { ask: 'How do you know when to come in?', tell: 'You breathe when they breathe.', made: 'up a tune with a hole in it, where you wait' }, farm: { ask: 'How do you know when to pick them?', tell: 'The day before you’d think. Every time. The day before.', made: 'friends with one tomato' }, build: { ask: 'How do you get it level?', tell: 'You put a marble on it and you’re honest with yourself.', made: 'a shelf. Marbles do run off it' }, paint: { ask: 'How do you get it so flat?', tell: 'You stop. Everybody’s all right at starting.', made: 'the gate green, and part of the dog' },
  inspect: { ask: 'How do you find the bad one?', tell: 'You look for the one that’s trying.', made: 'a list of what’s wrong with the house' }, teach: { ask: 'How do you get them to be quiet?', tell: 'You go quieter than they do.', made: 'a class. It’s four bears and a brother' },
};
const teach: Finder = (w, me) => {
  const v = person(w, me); if (v.age < 20 || !v.skills.length) return; const kid = near(w, me, (_t, o) => o.age >= 7 && o.age <= 16 && !flag(w, me, `taught:${o.id}`))[0]?.to; if (!kid) return; const o = person(w, kid), h = how(o), sk = pick(v.skills, w.seed, 'teach', me, kid), x = TRADE[sk]; if (!x) return;
  return { id: 'teach', who: kid, weight: 38, when: OFF, say: `${o.first} wants to know something`, on: `p:${kid}`, *play(s) {
    s.cut('home', me, 'home.table', { look: `p:${kid}`, stance: 'sit' }); homeOf(s, me); s.put(kid, 'home.chair2', { stance: 'sit', gaze: `p:${me}` }); meet(s, kid); s.say(kid, x.ask, { to: me }).say(me, x.tell);
    const { a } = yield* s.ask('teach', [weigh('now', `Show ${h.o}. Now`, `p:${kid}`, 'give', 'It’ll take all afternoon, and something’ll get broken.'), weigh('watch', '“Watch me do it.”', 'home.table', 'hold', 'It’ll take ten minutes.'), weigh('later', '“When you’re older.”', 'home.door', 'signal', o.age > 12 ? `${h.Is} ${say(o.age)}.` : 'Somebody said that to me.')], { self: temper(w, me).patience > 4 ? 'now' : 'watch', touches: ['training', 'home'] });
    if (a === 'now') { s.pass(150).think(`${s.t - midnight(w) > 19 * 60 ? 'By bedtime' : s.t - midnight(w) > 16 * 60 ? 'By suppertime' : 'By lunch'} ${h.has} made ${x.made}.`).say(kid, 'It’s not right, is it?', { to: me }).say(me, 'No.').say(kid, 'Can I do it again?'); both(s, kid, me, 14, 16, -4); recall(s, kid, me, 80, `${v.first} showed me.`); mark(w, me, `taught:${kid}`, `${sk}|${today(w)}`); if (sk === 'music' && w.story.keepsakes.tuningHammer) hand(w, 'tuningHammer', kid, `${v.first} let ${h.o} try.`); }
    else if (a === 'watch') { s.pass(10).say(kid, 'You do a thing with your thumb.').say(me, 'Do I?').think(`I’d never have known that. ${cap(say(Math.max(10, Math.round(v.age / 10) * 10)))} years, that thumb’s been doing it.`); both(s, kid, me, 4, 8, 0); mark(w, me, `taught:${kid}`, `${sk}|0`); }
    else { s.say(kid, 'How old?').say(me, 'Older.').rest(.8).think(`${h.S} ${does(o, 'writes', 'write')} it on ${h.p} hand. OLDER.`); both(s, kid, me, -8, -4, 8); recall(s, kid, me, -25, 'I asked and they said older.'); }
    return kid;
  } };
};
const grown: Finder = (w, me) => {
  const t = near(w, me).find(x => { const [, d] = String(flag(w, me, `taught:${x.to}`) ?? '').split('|'); return Number(d) > 0 && today(w) - Number(d) > 50; }); if (!t) return; const o = person(w, t.to), h = how(o), sk = String(flag(w, me, `taught:${o.id}`)).split('|')[0];
  return { id: 'grown', who: o.id, weight: 74, when: OFF, say: `${o.first}’s got something behind ${h.p} back`, on: `p:${o.id}`, *play(s) {
    s.cut('home', me, 'home.table', { look: `p:${o.id}`, stance: 'sit' }); homeOf(s, me); s.put(o.id, 'home.door', { gaze: `p:${me}` }).say(o.id, 'Shut your eyes.', { to: me }).rest(1).say(o.id, 'Now knock on it.').hear('knock', undefined, { at: 'home.table', beats: [0, 34] }).rest(.8).think('It sounds bored. It sounds *completely* bored.');
    const { a } = yield* s.ask('grown', [weigh('tools', 'Give them my good ones', 'home.stove', 'give', 'I’ve had those since I was eighteen.'), weigh('wrong', 'Find the one thing wrong with it', `p:${o.id}`, 'look', `There is one. ${h.S} ${does(o, 'knows', 'know')} there is.`), weigh('who', 'Ask who helped', `p:${o.id}`, 'talk')], { self: 'wrong', touches: ['training'] });
    mark(w, me, `taught:${o.id}`, `${sk}|0`); if (a === 'tools') { s.rest(1).say(o.id, 'These are *yours*.').say(me, 'They were somebody else’s first. There’s a bit of tape on the handle.'); both(s, o.id, me, 16, 18, -6); recall(s, o.id, me, 95, `${first(w, me)} gave me the good ones.`); } else if (a === 'wrong') { s.say(me, 'That corner.').say(o.id, 'I *know* about the corner.').rest(.6).say(me, 'I couldn’t do that corner till I was thirty.'); both(s, o.id, me, 12, 10, 0); } else { s.say(o.id, 'Nobody.').rest(.8).say(o.id, 'You.'); both(s, o.id, me, 8, 14, 0); } return o.id;
  } };
};
const mend: Finder = (w, me) => {
  const t = near(w, me).filter(x => x.strain >= 22).sort((a, b) => b.strain - a.strain)[0]; if (!t) return; const o = person(w, t.to), h = how(o), e = w.town.events({ who: me, limit: 60 }).reverse().find(x => x.who.includes(o.id) && (x.kind === 'fellout' || x.kind === 'broken' || x.kind === 'late')), proud = temper(w, o.id).pride > 5;
  return { id: 'mend', who: o.id, weight: 40 + t.strain / 2, when: OFF, say: `Go the long way, past ${o.first}’s`, aside: e ? `We haven’t talked, properly, since ${ago(w, e.t).replace(/^in /, '')}.` : 'We haven’t talked, properly, for a while. Neither of us has said so.', on: `p:${o.id}`, *play(s) {
    s.cut('rise', me, 'rise.path', { look: `p:${o.id}` }).put(o.id, 'rise.gate', { act: 'fold', gaze: null }); meet(s, o.id); s.rest(1).looks(o.id, `p:${me}`).say(o.id, say1(w, 'mend', o.id, me, ['You’re out early.', 'I thought that was your cough.', 'If it’s about the ladder, I haven’t got it.']), { to: me });
    const { a } = yield* s.ask('mend', [weigh('sorry', '“I was wrong.”', `p:${o.id}`, 'talk', temper(w, me).pride > 5 ? 'I wasn’t *entirely* wrong.' : 'I’ve been practicing it since the corner.'), weigh('do', 'Pick up the other end of that gate', 'rise.gate', 'hold', 'I could just not say it.'), weigh('by', 'Say good morning and keep going', 'rise.head', 'walk', 'There’s always tomorrow. There’ve been quite a few of them.')], { self: temper(w, me).pride > 5 ? 'do' : 'sorry', touches: ['trust'] });
    if (a === 'sorry') { s.say(me, 'I was wrong.').rest(1.4).say(o.id, proud ? 'Which part?' : 'I was too. I was going to say it Tuesday, and it rained.'); if (proud) s.say(me, 'Most of it.').say(o.id, 'I’d have settled for some.'); both(s, o.id, me, 14, 12, -40); recall(s, o.id, me, 55, `${first(w, me)} came and said it.`); }
    else if (a === 'do') { s.pass(12).hear('latch', undefined, { at: 'rise.gate' }).say(o.id, 'It’s never shut like that.').say(me, 'It will.').think('We neither of us said it. There’s a gate, though.'); both(s, o.id, me, 6, 8, -24); } else { s.say(me, 'Morning.').say(o.id, 'Morning.').think(`I can feel ${h.o} not watching me, all the way to the top.`); both(s, o.id, me, -2, -4, 6); }
    return o.id;
  } };
};
const lamp: Finder = (w, me) => {
  if (wayOver(w) === 'bridge') return; const t = near(w, me, (_x, o) => !!o.job && SPOTS[o.job.spot].bank === 'yard' && !!o.home && SPOTS[o.home.spot].bank === 'town')[0]; if (!t) return; const o = person(w, t.to), h = how(o), light = w.story.keepsakes.lantern;
  return { id: 'lamp', who: o.id, weight: 30 + t.warmth / 5, when: OFF, late: true, say: `Put a light up for ${o.first}`, aside: `${h.Is} on the other side till late.`, on: 'rail.7', *play(s) {
    s.until(Math.max(s.t, midnight(w) + 18 * 60 + 40)).cut('landing', me, 'rail.7', { look: 'lantern.7' }).thing('lantern', 'lantern.7', 'out').think(light && light.holder !== me ? flag(w, me, 'hook') ? 'It’s still there, on the end hook. Tape, and most of a D.' : 'There’s an old one on the end hook that nobody’s claimed. It’s got tape on the handle, and most of a D.' : flag(w, me, 'hook') ? 'The end hook again. I don’t think anybody else has noticed it.' : 'Six hooks taken, and one left.'); mark(w, me, 'hook');
    const alone = w.town.living().find(x => { const y = person(w, x); return x !== o.id && x !== me && !!y.job && SPOTS[y.job.spot].bank === 'yard' && y.household.length === 1 && !!y.home && SPOTS[y.home.spot].bank === 'town'; });
    const { a } = yield* s.ask('lamp', [weigh('them', `Light it for ${o.first}`, 'lantern.7', 'light', `${h.S} won’t say anything. ${h.S}’ll just walk a bit faster.`), ...(alone ? [weigh('who', `Light it for ${first(w, alone)} ${person(w, alone).last}`, 'rail.5', 'light', 'There’s nobody at home there to do it. There’s never been one up.')] : []), weigh('no', 'Leave the hook for somebody else', 'rail.6', 'leave', `${o.first} knows the way.`)], { self: 'them', touches: ['lantern'] });
    if (a === 'no') { s.think('It’s a good place to stand, anyway.'); return o.id; } s.me({ act: 'light', at: 'lantern.7' }).hear('match', undefined, { at: 'lantern.7' }).thing('lantern', 'lantern.7', 'lit');
    if (a === 'them') { s.see('A long line of light goes down into the water, and wanders about, and finds its feet.'); both(s, o.id, me, 4, 12, -4); recall(s, o.id, me, 45, `${first(w, me)} put a light up.`); return o.id; }
    s.until(Math.max(s.t, midnight(w) + 19 * 60 + 45)).put(alone!, 'landing.gangway', { gaze: 'lantern.7' }).rest(1.6).go(alone!, 'rail.6').say(alone!, 'I think this is a mistake.', { to: me }).say(me, 'No.').rest(1.2).think(`${how(person(w, alone!)).S} ${does(person(w, alone!), 'reads', 'read')} the tape again.`); both(s, alone!, me, 16, 24, 0); recall(s, alone!, me, 90, 'Somebody put a light up for me.'); return alone!;
  } };
};
const nights: Finder = (w, me) => {
  const n = Number(w.story.flags['p.cover'] ?? 0); if (wayOver(w) !== 'call' || n >= 7 || person(w, me).age > 72 || person(w, me).age < 16 || flag(w, me, 'night')) return; const asker = alive(w, PIMS) && me !== PIMS ? PIMS : near(w, me, (_t, o) => o.age > 17)[0]?.to; if (!asker || me === PIMS) return;
  return { id: 'nights', who: asker, weight: 56, when: OFF, say: 'Look at the hooks', aside: `${cap(say(7 - n))} of them ${7 - n === 1 ? 'hasn’t' : 'haven’t'} got a name.`, on: 'rail.2', *play(s) {
    s.cut('landing', me, 'rail.2', { look: 'rail.4' }).set('lanternRail', { hooks: 7, lit: n }).put(asker, 'rail.4', { gaze: `p:${me}` }).say(asker, 'You’re looking at it.', { to: me }).say(me, 'What do you have to do?').say(asker, 'Wake up.');
    const up = person(w, me).job && person(w, me).job!.start < 480; const { a } = yield* s.ask('nights', [weigh('yes', 'Hang my name on one', 'rail.3', 'give', up ? 'I’m up at six.' : 'I’m a terrible rower.'), weigh('no', '“I sleep like a dead man.”', `p:${asker}`, 'talk', 'Somebody’ll do it. Somebody has so far.')], { self: temper(w, me).warmth > 5 ? 'yes' : 'no', touches: ['crossing', 'nights'] });
    if (a === 'yes') { w.story.flags['p.cover'] = n + 1; w.town.tell({ k: 'crossing', way: 'call', nights: n + 1, by: me }); s.set('lanternRail', { lit: n + 1 }).think(`${WEEKDAYS[(n + 1) % 7]}. It’s only a bit of tape. I keep looking back at it.`); both(s, asker, me, 14, 12, 0); mark(w, me, 'night', today(w)); } else s.say(asker, 'So did I.').rest(1.2); return asker;
  } };
};
/** Your name is on the hook. */
const knocked: Finder = (w, me) => {
  if (wayOver(w) !== 'call' || !flag(w, me, 'night') || Number(flag(w, me, 'night')) >= today(w)) return; const v = person(w, me), x = near(w, me, (_t, o) => !!o.job && SPOTS[o.job.spot].bank === 'yard' && !!o.home && SPOTS[o.home.spot].bank === 'town' && !v.household.includes(o.id))[0]?.to ?? runner(w, w.t, [me]); if (!x) return; const o = person(w, x), h = how(o), mate = v.household.find(q => q !== me && alive(w, q) && person(w, q).age > 17);
  return { id: 'knocked', who: x, weight: 100, when: NIGHT, say: 'Ten past two', on: 'home.window', *play(s) {
    s.until(midnight(w) + DAY + 130).cut('home', me, 'home.bed', { look: 'home.window', stance: 'lie' }); homeOf(s, me, { dark: true }); s.hear('knock', 'A long way off. Two quick. A long wait. One more.', { at: 'pier.post', beats: ours(w), gain: .3 }).think('Oh, for heaven’s sake.'); let a = '', slept = 0;
    do { ({ a } = yield* s.ask('knocked', [weigh('up', 'Get up', 'home.door', 'walk', slept ? 'They’re still there.' : 'It’s my name on the hook.'), slept ? weigh('no', 'Leave it', 'home.bed', 'leave', 'Somebody’ll do it. No. It’s me. I’m somebody.') : { id: 'wait', say: 'Give it a minute', on: 'home.bed', how: 'wait' }, ...(mate && !slept ? [weigh('mate', `Put my cold feet on ${mine(w, me, mate)}`, `p:${mate}`, 'talk', `${how(person(w, mate)).S} can row.`)] : [])], { self: 'up', touches: ['crossing', 'nights'] })); if (a === 'wait') { slept = 1; s.pass(2).hear('knock', 'Again. Slower.', { at: 'pier.post', beats: ours(w).map(q => Math.round(q * 1.4)), gain: .28 }); } } while (a === 'wait');
    if (a === 'no') { s.pass(290).think(`${o.first} walked around by the rail bridge. It’s fourteen miles. ${h.S} got in at breakfast, and ${h.s} didn’t say anything to anybody.`); both(s, x, me, -14, -12, 26); const n = Number(w.story.flags['p.cover'] ?? 1); w.story.flags['p.cover'] = Math.max(1, n - 1); w.town.tell({ k: 'crossing', way: 'call', nights: Math.max(1, n - 1), by: me }); w.town.tell({ k: 'evidence', crossing: 'left behind', n: 1, by: me }); mark(w, me, 'night', ''); return x; }
    if (a === 'mate') { s.put(mate!, 'home.door', { gaze: `p:${me}` }).say(mate!, 'It’s *your* night.', { to: me }).say(me, 'You’re already standing up.').rest(1).say(mate!, 'I am. I hate that.'); both(s, mate!, me, 2, 6, 6); both(s, x, mate!, 12, 14, 0); mark(w, me, 'night', today(w) + 3); return mate!; }
    const off = s.t + 8; s.ride('rowboat', off, off + 14, 'west').cut('row', me, 'row.oars', { t: off, look: 'row.stern', stance: 'sit', on: 'rowboat', weather: 'fair' }).put(x, 'row.stern', { stance: 'sit', gaze: `p:${me}` }).say(x, 'I’m so sorry.', { to: me }).say(me, 'What for?').say(x, 'It’s ten past *two*.').rest(1).say(me, 'Is it? It’s nice out here.'); meet(s, x); s.pass(14).think('We neither of us know what to say after that. We don’t say it all the way across.');
    both(s, x, me, 18, 20, 0); recall(s, x, me, 90, `${v.first} came and got me.`); mark(w, me, 'night', today(w) + 5 + roll(20, w.seed, 'knock again', me, today(w))); return x;
  } };
};
const hallNight: Finder = (w, me) => {
  const t = near(w, me, (x, o) => o.age > 15 && x.kind !== 'child' && x.kind !== 'parent')[0]; if (!t || person(w, me).age < 15) return; const o = person(w, t.to);
  return { id: 'hall', who: o.id, weight: 18, when: OFF, late: true, say: 'Go down to the hall', aside: 'Somebody’s brought a tuba.', on: 'hall.door', *play(s) {
    s.until(Math.max(s.t, midnight(w) + 19 * 60 + 30)).set('hall', { use: 'gig' }).cut('hall', me, 'hall.row2', { look: 'hall.stage' }).put(o.id, 'hall.row3', { gaze: `p:${me}` }).music('band', 5).see('Windows open, lamps in the rafters, about sixty people, and a smell of floor polish and crab.'); meet(s, o.id);
    const { a } = yield* s.ask('dance', [{ id: 'dance', say: `Hold my hand out to ${o.first}`, on: `p:${o.id}`, how: 'give', cost: 30 }, { id: 'drum', say: 'Do the bit where everybody claps', on: 'me.hands', how: 'drum', play: 'drum', cost: 30 }, { id: 'door', say: 'Stand on the porch and listen', on: 'hall.door', how: 'listen', cost: 30, walk: true }], { self: 'dance' });
    if (a === 'dance') s.say(o.id, 'I don’t dance.', { to: me }).say(me, 'Neither do I.').think('We go around twice before either of us notices.'); else if (a === 'drum') s.hear('clap', 'Two quick, and a wait. The whole hall holds its breath, and somebody’s grandfather comes in early.', { at: 'hall.crowd', beats: ours(w) }); else s.hear('clap', 'A good way off, on the other bank, somebody’s clapping along. They’re late.', { at: 'pier.post', beats: ours(w).map(x => x + 60), gain: .2 });
    if (a !== 'door') both(s, o.id, me, 2, 14, -10); s.music(null); return o.id;
  } };
};
/** Somebody has to say something. */
const wake: Finder = (w, me) => {
  const e = w.town.events({ since: w.t - 60 * DAY, kinds: ['died'], limit: 60 }).reverse().find(x => tieTo(w, me, x.who[0]) && !flag(w, me, `wake:${x.who[0]}`)); if (!e || person(w, me).age < 12) return; const d = person(w, e.who[0]), h = how(d), t = d.ties.filter(x => x.to !== me && alive(w, x.to) && person(w, x.to).age > 15).sort((a, b) => b.warmth - a.warmth)[0]; if (!t) return; const k = person(w, t.to);
  return { id: 'wake', who: k.id, weight: 96, when: OFF, late: true, say: `Go to ${d.first}’s funeral`, aside: 'It’s folding chairs. It’s always folding chairs.', on: 'hall.door', *play(s) {
    mark(w, me, `wake:${d.id}`); s.until(Math.max(s.t, midnight(w) + 15 * 60)).set('hall', { use: 'meeting' }).cut('hall', me, 'hall.row1', { stance: 'sit', look: 'hall.lectern' }).put(k.id, 'hall.row2', { stance: 'sit', gaze: `p:${me}` }).say(k.id, 'Would you say something? I can’t. And if I don’t ask somebody, my uncle will.', { to: me });
    const { a } = yield* s.ask('wake', [weigh('true', `Say the thing ${h.s} always did`, 'hall.lectern', 'talk', 'Everybody here knows what it is.'), weigh('nice', '“Everybody’s friend.”', 'hall.cards', 'read', `${h.S} couldn’t stand half of them.`), weigh('chairs', 'Shake my head, and hold on', `p:${k.id}`, 'hold', 'The uncle’s got notes.')], { self: temper(w, me).caution > 5 ? 'nice' : 'true', touches: ['memory'] });
    if (a === 'true') { s.me({ mark: 'hall.lectern', look: 'hall.crowd' }).say(me, quirk(w, d.id)).rest(2).hear('laugh', 'It’s the wrong kind of laugh for a funeral. It goes on for quite a while.', { at: 'hall.crowd' }).think('Nobody tells me it’s the wrong tense.'); both(s, k.id, me, 16, 22, -10); recall(s, k.id, me, 95, `${first(w, me)} said it, about ${d.first}.`); } else if (a === 'nice') { s.me({ mark: 'hall.lectern', look: 'hall.crowd' }).say(me, `${d.first} was everybody’s friend.`).rest(1.4).think('They all nod. It could have been anybody.'); both(s, k.id, me, 4, 6, 0); } else { s.say(k.id, 'No. All right. No.').rest(1).hear('chair', undefined, { at: 'hall.stage' }).think('The uncle’s got eleven pages. We hold hands all the way through it, so hard it hurts.'); both(s, k.id, me, 10, 20, 0); } return k.id;
  } };
};
const newcomer: Finder = (w, me) => {
  const e = w.town.events({ since: w.t - 40 * DAY, kinds: ['arrived'], limit: 80 }).reverse().find(x => alive(w, x.who[0]) && !tieTo(w, me, x.who[0]) && x.who[0] !== me && person(w, x.who[0]).age > 17); if (!e) return; const x = person(w, e.who[0]), h = how(x), more = x.household.filter(q => q !== x.id && alive(w, q)).length;
  return { id: 'newcomer', who: x.id, weight: 34, when: OFF, say: 'Somebody’s reading the wrong timetable', on: 'shelter.sign', *play(s) {
    s.cut('shelter', me, 'shelter.b', { look: `p:${x.id}` }).put(x.id, 'shelter.a', { act: 'read', gaze: 'shelter.sign' }).say(x.id, wayOver(w) === 'call' ? 'It says here to knock on a *post*.' : 'It says here there’s a boat.', { to: me }).say(me, wayOver(w) === 'none' ? 'There was.' : 'That’s right.').say(x.id, `We came ${e.note || 'because it was cheaper'}. ${more ? `There’s ${say(more + 1)} of us and one key.` : 'There’s just me.'}`);
    const { a } = yield* s.ask('newcomer', [{ id: 'point', say: 'Tell them the way', on: 'shelter.sign', how: 'signal', cost: 3, aside: 'Left at the pump that burned down.' }, { id: 'walk', say: 'Walk them there', on: 'rise.foot', how: 'walk', cost: 30, walk: true }, { id: 'supper', say: '“Have you eaten?”', on: `p:${x.id}`, how: 'give', cost: 90, aside: more > 2 ? `There’s ${say(more + 1)} of them.` : 'There’s some left. I didn’t say of what.' }], { self: 'walk' });
    if (a === 'point') s.say(x.id, 'What pump?').say(me, 'It burned down.').think(`${h.S} ${does(x, 'thanks', 'thank')} me, and ${does(x, 'goes', 'go')} the wrong way.`); else if (a === 'walk') { s.cut('rise', me, 'rise.path', { look: `p:${x.id}` }).put(x.id, 'rise.gate', { gaze: 'landing.water' }).rest(1).say(x.id, 'You can see everybody’s lights from here.').say(me, 'That one’s mine.'); both(s, x.id, me, 14, 16, 0); } else { s.rest(.6).say(x.id, 'Is that—do people do that here?').say(me, 'I have no idea. I’ve never tried it.'); both(s, x.id, me, 20, 28, 0); recall(s, x.id, me, 90, 'The first night, somebody fed us.'); } return x.id;
  } };
};

// ================================================================ Small, and old
/** Through the wall. */
const wallpaper: Finder = (w, me) => {
  const v = person(w, me); if (v.age > 15 || v.age < 5) return; const up = v.household.filter(x => x !== me && alive(w, x) && person(w, x).age > 18); if (!up.length) return; const a0 = up[0], b0 = up[1], p = person(w, a0), what = p.short > 0 ? 'rent' : up.some(x => person(w, x).health < 55) ? 'ill' : up.some(x => !person(w, x).job) ? 'work' : up.some(x => person(w, x).want.kind === 'leave' || person(w, x).want.kind === 'move') ? 'move' : 'you';
  return { id: 'wallpaper', who: a0, weight: 60, when: ['after', 'free'], late: true, say: 'Put my ear to the wall', aside: 'They think I’m asleep.', on: 'home.window', *play(s) {
    s.until(Math.max(s.t, midnight(w) + 21 * 60 + 10)).cut('home', me, 'home.bed', { look: 'home.door', stance: 'lie' }); homeOf(s, me, { dark: true }); s.hear('soft', undefined, { at: 'home.door' }).say(a0, ({ rent: 'We’ve got till the first.', ill: 'They want to look at it again.', work: 'They said they’d let me know. They’ve let me know.', move: 'It’s got a yard. It’s a different *school*, though.', you: 'It’s not that. It’s what do we *get*? It has to be the right one.' } as Record<string, string>)[what], { via: 'wall' }); if (b0) s.say(b0, ({ rent: 'Don’t tell the kids.', ill: 'Don’t tell the kids.', work: 'We won’t say anything yet.', move: 'We won’t say anything yet.', you: 'It’s only a birthday.' } as Record<string, string>)[what], { via: 'wall' });
    const { a } = yield* s.ask('wallpaper', [weigh('go', 'Go in', 'home.door', 'walk', 'I’m meant to be asleep.'), weigh('save', 'Put my money where they’ll find it', 'home.clock', 'put', 'Four dollars and eleven cents, and a button.'), weigh('sleep', 'Be asleep', 'home.bed', 'wait')], { self: temper(w, me).curiosity > 5 ? 'go' : 'sleep', touches: ['home'] });
    if (a === 'go') { s.put(a0, 'home.chair2', { stance: 'sit', gaze: `p:${me}` }); if (b0) s.put(b0, 'home.chair3', { stance: 'sit', gaze: `p:${a0}` }); s.me({ mark: 'home.door', stance: 'stand', look: `p:${a0}` }).say(me, 'I had a dream about a horse.', { to: a0 }).say(a0, 'Did you hear anything?').say(me, what === 'you' ? 'No. A bike would be all right.' : 'No.').rest(1.2).think('They move up. There’s a place in the middle that’s already warm.'); both(s, a0, me, 6, 16, -6); } else if (a === 'save') { s.hear('token', undefined, { at: 'home.clock', beats: [0, 12] }).think('In the morning it’s still there, and nobody says anything, and there’s pancakes.'); both(s, a0, me, 10, 22, -8); recall(s, a0, me, 98, `${v.first}’s four dollars and eleven cents.`); } else s.think('I’m so good at being asleep.'); return a0;
  } };
};
/** There is nobody there. */
const post: Finder = (w, me) => {
  const v = person(w, me); if (v.age > 14 || v.age < 5 || wayOver(w) !== 'call') return; const x = alive(w, PIMS) ? PIMS : w.town.living().find(q => person(w, q).job?.firm === 'crossing') ?? 0; if (!x || flag(w, me, 'post')) return;
  return { id: 'post', who: x, weight: 62, when: OFF, say: 'Go and do the little knocker', aside: 'It’s my height.', on: 'rail.post', *play(s) {
    s.cut('landing', me, 'landing.head', { look: 'rail.post' }).think('Somebody put it here. It’s exactly my height. So it’s mine.'); const { p: beats } = yield* s.ask('small', [{ id: 'knock', say: 'Do it', on: 'rail.post', how: 'knock', play: 'knock' }], { self: 'knock' }); s.hear('knock', undefined, { at: 'rail.post', beats: Array.isArray((beats as { beats?: unknown } | undefined)?.beats) ? (beats as { beats: number[] }).beats.slice(0, 12) : ours(w) });
    s.pass(14).put(x, 'landing.gangway', { act: 'breathless', gaze: `p:${me}` }).say(x, 'Who is it? Who’s over there?', { to: me }).rest(1).say(me, 'Me.').say(x, 'You’re on *this* side.');
    const { a } = yield* s.ask('small2', [weigh('sorry', '“I wanted to see if it worked.”', `p:${x}`, 'talk'), weigh('go', '“I want to go over there.”', 'landing.water', 'signal', 'I don’t. I’ve got spelling.'), weigh('run', 'Run', 'rise.foot', 'walk')], { self: 'sorry', touches: ['crossing'] });
    mark(w, me, 'post'); if (a === 'sorry') { s.rest(.8).say(x, 'Well. Did it?').say(me, 'Yes.').say(x, 'Then that’s that tested.').think('Now I know. Somebody comes. I’m not going to tell anybody. I’m going to tell everybody.'); both(s, x, me, 10, 18, 0); recall(s, me, x, 90, 'I knocked, and somebody came.'); } else if (a === 'go') { s.say(x, 'What’s over there?').say(me, 'I don’t know. That’s why.').rest(1).say(x, 'Get in. Hold that. Don’t let go of it, and don’t tell your mother.'); both(s, x, me, 14, 24, 0); recall(s, me, x, 100, 'I got to hold the rope.'); } else { s.hear('stepRun', undefined, { beats: [0, 22, 44, 66, 88] }).say(x, 'I know where you LIVE!', { via: 'far' }).rest(.6).say(x, 'It works, by the way!', { via: 'far' }); both(s, x, me, 0, 10, 2); } return x;
  } };
};
const classmate: Finder = (w, me) => {
  const v = person(w, me); if (v.age > 17 || v.age < 6 || v.job) return; const x = near(w, me, (_t, o) => Math.abs(o.age - v.age) < 3 && !v.household.includes(o.id))[0]?.to ?? w.town.living().find(q => q !== me && Math.abs(person(w, q).age - v.age) < 2 && !v.household.includes(q)); if (!x) return; const o = person(w, x), h = how(o);
  return { id: 'classmate', who: x, weight: 50, when: WORK, say: `${o.first}’s got a secret`, on: `p:${x}`, *play(s) {
    room(s, me, 'class', x);
    s.put(x, 'room.them', { stance: 'sit', gaze: `p:${me}` });
    meet(s, x);
    const report = w.town.beliefs(x).filter(b => b.value === 1)
      .map(b => ({ b, f: w.town.fact?.(b.fact) }))
      .find(({ f }) => f && Object.hasOwn(NEWS, f.what) && v.household.includes(f.subject));
    const bad = report?.f;
    if (bad) {
      const topic = NEWS[bad.what], name = ofMine(w, me, bad.subject).replace(/^my /, 'your ');
      const line = bad.subject === me ? topic.ask : topic.heard(name);
      s.say(x, `Is it true ${line}?`, { to: me, how: 'whispering', via: 'low' });
      w.town.tell({ k: 'tell', from: x, to: me, fact: bad.id, spot: 'school' });
    } else {
      s.say(x, 'I’m going to tell you something and you’ve got to swear on your *life*.', { to: me }).say(x, 'I can’t do nines.');
    }
    const { a } = yield* s.ask('classmate', bad ? [weigh('so', '“So?”', `p:${x}`, 'talk', 'My ears have gone hot.'), weigh('no', '“That’s not true.”', `p:${x}`, 'talk', 'I don’t know if it’s true.'), weigh('home', 'Ask at home', 'room.door', 'walk')] : [weigh('trick', 'Show them the finger trick', `p:${x}`, 'signal', 'It’s *my* trick.'), weigh('me', '“Nor can I.”', `p:${x}`, 'talk', 'I can.'), weigh('tell', 'Tell the teacher', 'room.door', 'signal', 'I swore.')], { self: bad ? 'so' : 'trick', touches: ['school', 'trust'] });
    if (bad) {
      if (a === 'so') {
        s.rest(.8).say(x, 'So nothing. Do you want half of this?');
        both(s, x, me, 8, 14, 0);
      } else if (a === 'no') {
        s.say(x, 'Well, that’s what I heard.').think('We don’t talk till lunch. It’s the longest we’ve ever gone.');
        both(s, x, me, -6, -6, 14);
      } else {
        const adults = v.household.filter(q => q !== me && alive(w, q) && person(w, q).age >= 18);
        const up = adults.includes(bad.subject) ? bad.subject : adults[0];
        if (up) {
          s.cut('home', me, 'home.door', { look: `p:${up}` });
          homeOf(s, me);
          const topic = NEWS[bad.what], line = up === bad.subject ? topic.ask : topic.heard(mine(w, me, bad.subject));
          s.put(up, 'home.table', { stance: 'sit', gaze: `p:${me}` })
            .say(me, `${o.first} asked if ${line}.`, { to: up }).rest(1.4);
          const knew = w.town.beliefs(up).find(b => b.root === bad.root && !b.from);
          if (knew) {
            s.say(up, knew.value === report.b.value ? 'It’s true. How long have you been carrying that around in school?' : 'No, honey. Somebody’s got that wrong.');
            w.town.tell({ k: 'tell', from: up, to: me, fact: knew.fact, spot: v.home?.spot });
          } else {
            s.say(up, 'I don’t know, honey.').rest(.8).say(up, 'Come sit down. We’ll ask together.');
          }
          both(s, up, me, 14, 18, -8);
          return up;
        }
        s.think('There’s nobody here to ask. I do my nines on my fingers.');
      }
    } else if (a === 'trick') { s.think('Hold up ten. Put one down. Read what’s left.').say(x, 'It was in my *hands*?'); both(s, x, me, 14, 18, 0); recall(s, x, me, 90, `${v.first} showed me nines.`); } else if (a === 'me') { s.say(x, 'Really? You always get them right.').say(me, 'I look at yours.').rest(.6).say(x, 'Mine are *wrong*.'); both(s, x, me, 6, 16, 0); } else { s.think(`${h.S} ${does(o, 'doesn’t', 'don’t')} look at me. ${h.S} ${does(o, 'looks', 'look')} at ${h.p} hands.`); both(s, x, me, -18, -14, 24); } return x;
  } };
};
/** You are the one who remembers now. */
const horse: Finder = (w, me) => {
  const v = person(w, me); if (v.age < 68) return; const told = legends(w), kid = near(w, me, (_t, o) => o.age >= 5 && o.age <= 15)[0]?.to ?? w.town.living().find(x => { const o = person(w, x); return o.age >= 6 && o.age <= 12 && o.home?.spot === v.home?.spot && x !== me; }); if (!kid || !told.length) return; const o = person(w, kid), story = pick(told, w.seed, 'horse', me, kid);
  return { id: 'horse', who: kid, weight: 56, when: OFF, say: `${o.first} wants the one about the ${/works|Gus/.test(story) ? 'works' : /drum|band/.test(story) ? 'drummer' : 'boat'}`, on: `p:${kid}`, *play(s) {
    s.cut('home', me, 'home.table', { stance: 'sit', look: `p:${kid}` }); homeOf(s, me, { old: true }); s.put(kid, 'home.chair1', { stance: 'sit', gaze: `p:${me}` }); meet(s, kid); s.say(kid, 'Tell it properly.', { to: me });
    const { a } = yield* s.ask('horse', [weigh('true', 'Tell it the way it was', `p:${kid}`, 'talk', 'It’s shorter.'), weigh('horse', 'Put a horse in it', 'home.window', 'signal', 'There wasn’t a horse.'), weigh('dont', '“I wasn’t there.”', 'home.stove', 'leave', 'There’s nobody left who was.')], { self: 'horse', touches: ['memory'] });
    if (a === 'true') { w.story.flags['legend.horse'] = false; s.say(me, story).rest(1).say(kid, 'Is that *it*?').say(me, 'That’s it.').rest(1).say(kid, 'Then what did they have for supper?').think('Do you know, nobody’s ever asked me that. I had it all ready.'); both(s, kid, me, 10, 14, 0); }
    else if (a === 'horse') { w.story.flags['legend.horse'] = true; s.say(me, story.replace(/( On a horse\.)?$/, ' On a horse.')).rest(.8).say(kid, 'What was the horse called?').think('And there it is. Now there’s always been a horse.'); both(s, kid, me, 4, 20, 0); } else { s.say(kid, 'Who was?').rest(1.4).say(me, 'Let’s see.').think('We go through them, one by one. It takes most of the afternoon. It’s nice to say their names.'); both(s, kid, me, 12, 16, 0); } recall(s, kid, me, 60, 'The one about the horse.'); return kid;
  } };
};

const FINDERS: Finder[] = [knocked, paidHours, ward, desk, stop, rivet, parcel, fare, till, form, net, wall, soup, bin, shift, classmate, heron, wake, paidCash, postcard, grown, round, starting, going, nights, missed, rent, mend, rumor, old, teach, lamp, newcomer, wallpaper, post, horse, hallNight];
const log = (w: World, me: Pid): { id: string; who: number; day: number }[] => String(flag(w, me, 'log') ?? '').split(' ').filter(Boolean).map(x => { const [id, who, day] = x.split('/'); return { id, who: Number(who), day: Number(day) }; });
export function did(w: World, me: Pid, c: Case): void {
  mark(w, me, 'log', [...log(w, me).map(x => `${x.id}/${x.who}/${x.day}`), `${c.id}/${c.who}/${today(w)}`].slice(-24).join(' '));
  w.story.flags['l.seen'] = [...String(w.story.flags['l.seen'] ?? '').split(' ').filter(Boolean), c.id].slice(-16).join(' ');
}
/** What there is to do in this part of today. The same trouble with the same person is not offered twice in a season, and whatever you have lately been through as anybody waits its turn. */
export function cases(w: World, me: Pid, slot: Slot, most = 4): Case[] {
  const seen = log(w, me), d = today(w), lately_ = String(w.story.flags['l.seen'] ?? '').split(' ');
  return FINDERS.map(f => f(w, me)).filter((c): c is Case => !!c && c.when.includes(slot) && alive(w, c.who) && !seen.some(x => x.id === c.id && (d - x.day < 12 || (x.who === c.who && d - x.day < 200)))).map(c => ({ c, n: c.weight + roll(26, w.seed, 'case ' + c.id, me, d) - lately_.filter(x => x === c.id).length * 16 })).sort((a, b) => b.n - a.n).slice(0, most).map(x => x.c);
}
