// What somebody said would happen, and the day it does. A scene tells the town
// what one person means to do, and why. From then on it is up to what is empty,
// what is going and who else lives here, and any of it can come to nothing.
import { principal } from '../cast.ts';
import type { Principal } from '../cast.ts';
import { DAY, dayOf, YEAR } from '../clock.ts';
import { bits, chance, roll, word } from '../dice.ts';
import { AT, BODY, FIRM, HE, HEART, HERE, hm, KIND, NOBODY, SHE, SKILL, THEY, TIE, WAKE, WANT, weekday } from './codes.ts';
import { again, clockShort, dayFor } from './cross.ts';
import { T_RUN1, T_RUN2, T_WHO, WIDE } from './day.ts';
import type { Day } from './day.ts';
import { birth, fallIll, goAway, land, moveIn, party } from './life.ts';
import { FIRST, firstNo, lastNo } from './names.ts';
import { family, firstName, make, pronounFor, skillsFor } from './people.ts';
import { addGap, gapAt, HELD } from './plan.ts';
import { cot, crowded, findHome, homeSpot, joinHouse } from './roof.ts';
import type { State } from './state.ts';
import { both, fallOut, feel, meet, remember, slot } from './ties.ts';
import { BACK, STOP_FROM, UP, YARD_SIDE } from './travel.ts';
import { answer, ask, leaveJob, morning, place, started, suits, take } from './work.ts';

/** What a plan can be. */
export const PLAN = { family: 1, child: 2, sweetheart: 3, goes: 4, asks: 5, newborn: 6, quits: 7, sick: 8, word: 9, wont: 10 } as const;
const COMES = word('means to come'), PIER = word('off the boat'), WORN = word('worn out'), CLUB = word('the club'), RAW = word('a bad start'), OUT = word('out in it'), KEEN = word('hit it off');

/** Puts it in the diary. `event` is what said so, and everything that comes of it will be traced to that. */
export function plan(s: State, what: number, who: number, to: number, on: number, event: number, a = 0, b = 0, say = ''): number {
  const L = s.plans, k = L.add(); L.what[k] = what; L.who[k] = who; L.to[k] = to; L.on[k] = on; L.event[k] = event; L.a[k] = a; L.b[k] = b; L.say[k] = say ? s.words.id(say) : 0;
  s.diary.add(on, what === PLAN.newborn || what === PLAN.sick ? BODY : HEART, WAKE.plan, k, 0, 0, who || to); return k;
}
/** The wake-up: this is the day. */
export function due(s: State, k: number): void {
  const L = s.plans, P = s.people; if (L.done[k]) return; const who = L.who[k], to = L.to[k], a = L.a[k], say = s.words.list[L.say[k]] ?? ''; s.since = [L.event[k]]; let over = true;
  switch (L.what[k]) {
    case PLAN.family: over = household(s, k, who, to, say); break;
    case PLAN.child: over = byThemselves(s, k, who, to, say); break;
    case PLAN.wont: elsewhere(s, k, who, to, say); break;
    case PLAN.sweetheart: courting(s, k, to, say); break;
    case PLAN.goes: if (s.here(who)) { const l = party(s, who); if (!l.some(p => s.stays(p))) goAway(s, l, say, []); } break;
    case PLAN.asks: learns(s, who, a); break;
    case PLAN.newborn: { const mum = P.partner[to]; if (P.fate[who] === NOBODY && s.here(to) && mum && s.here(mum) && P.pron[mum] === SHE) { birth(s, mum, to, who); if (s.here(who)) P.stay[who] = L.b[k]; } break; }
    case PLAN.quits: if (P.post[who] && P.rWork[who] === a && !s.kept(who)) leaveJob(s, who, 'quit', [], say); break;
    case PLAN.sick: fallIll(s, who, a); break;
    case PLAN.word: if (s.here(who) && !P.post[who] && !P.coming[who] && P.seek[who] && !s.posts.shut[a] && !s.posts.who[a] && suits(s, who, a, L.b[k]) > 24) take(s, a, who, [s.posts.why[a]]); break;
  }
  if (!over && ++L.tries[k] > 5) { over = true; if (s.here(to)) s.tell(KIND.told, [to], { spot: homeSpot(s, P.house[to]), say: 'they wrote to say there was nowhere to live' }); }
  if (over) L.done[k] = 1; else s.diary.add(s.saturday(s.now + 40 * DAY, s.lot(who || to)), HEART, WAKE.plan, k, 0, 0, who || to); s.since = [];
}

// ---- somebody comes
/** One of the people the story knows and the town had not met. They keep the number that was put by for them. */
function known(s: State, id: number, born: number, father = 0): number {
  const c = principal(id) as Principal; return make(s, { id, born, pron: c.pron === 'she' ? SHE : c.pron === 'he' ? HE : THEY, first: firstNo(c.first), last: lastNo(c.last), temper: c.temper.reduce((n, v, i) => n | v << i * 4, 0), skills: c.skills.reduce((n, k) => n | 1 << SKILL[k], 0), father });
}
/** Somebody, whoever they are, of about an age. */
function stranger(s: State, key: number, k: number, pron: number, age: number): number {
  const last = family(s, key, k), p = make(s, { born: s.now - age * YEAR - roll(YEAR, s.seed, COMES, key, k + 20), pron, first: firstName(s, pron, last, key + k * 1000), last, lot: s.luck(COMES, key, k) }); s.people.skills[p] = skillsFor(s, p, age); return p;
}
const room = (s: State, h: number, n: number): boolean => h > 0 && s.houses.home[h] > 0 && !s.homes.kind[s.houses.home[h]] && !crowded(s.homes.rooms[s.houses.home[h]], s.houses.size[h] + n);
/** Off the train with everything they have, if anything is empty that they can pay for. If not, there may be room where they are expected. */
function household(s: State, k: number, who: number, to: number, say: string): boolean {
  const P = s.people, L = s.plans, tries = L.tries[k], c = who ? principal(who) : undefined; if (who && P.fate[who] !== NOBODY) return true; const key = who ? 500000 + who : 600000 + k, two = L.a[k] > 0, h = s.here(to) ? P.house[to] : 0, n = two ? 2 : 1;
  let home = findHome(s, two ? 3 : 1, [], 88000 + tries * 9000, key + tries, h ? homeSpot(s, h) : -1, false, two); const lodge = !home && tries > 1 && room(s, h, n); if (lodge) home = cot(s); if (!home) return false;
  const age = c ? c.age + Math.floor(s.now / YEAR) : 34, p = who ? known(s, who, s.now - age * YEAR - roll(YEAR, s.seed, COMES, key, 7)) : stranger(s, key, 1, pronounFor(s, key + 1), age), l = [p]; if (two) { const q = stranger(s, key, 2, P.pron[p] === SHE ? HE : SHE, Math.max(23, age - 6 - roll(5, s.seed, COMES, key, 8))); P.partner[p] = q; P.partner[q] = p; l.push(q); }
  land(s, l, home, 90000 + roll(160000, s.seed, COMES, key, 9), false, 0, say, 0); const e = P.came[p]; if (two) P.pair[l[0]] = P.pair[l[1]] = e;
  if (h) { both(s, p, to, c && principal(to)?.last === c.last ? TIE.sibling : TIE.friend, 84, 86); if (l[1]) meet(s, to, l[1], dayOf(s.now)); remember(s, to, e, 72, p); feel(s, to, p, 4, 6); } if (lodge) joinHouse(s, l, h, [e], 'with family, until something is empty');
  for (const q of l) P.stay[q] = Math.max(P.stay[q], L.b[k]); return true;
}
/** They were going to come, and this is what the letter says. Whichever home they would have had is still empty, and that is why. */
function elsewhere(s: State, k: number, who: number, to: number, say: string): void {
  if (!s.here(to)) return; const two = s.plans.a[k] > 0, home = findHome(s, two ? 3 : 1, [], 88000, who ? 500000 + who : 600000 + k, homeSpot(s, s.people.house[to]), false, two), e = s.tell(KIND.told, [to], { spot: homeSpot(s, s.people.house[to]), say, why: [home ? s.homes.free[home] : 0] }); if (home) s.homes.free[home] = e;
}
/** Somebody young with one bag, to people who said there would be a bed. */
function byThemselves(s: State, k: number, who: number, to: number, say: string): boolean {
  const P = s.people, L = s.plans, c = principal(who), h = s.here(to) ? P.house[to] : 0; if (!c || P.fate[who] !== NOBODY) return true; const home = room(s, h, 1) ? 0 : findHome(s, 1, [], 62000, 500000 + who, h ? homeSpot(s, h) : -1) || cot(s); if (!home && !room(s, h, 1)) return false;
  const age = Math.max(3, c.age + Math.floor(s.now / YEAR)), p = known(s, who, s.now - age * YEAR - roll(YEAR, s.seed, COMES, who, 7)); if (home) land(s, [p], home, 40000, false, 0, say, 0); else moveIn(s, p, h, 40000, say, []); P.stay[p] = Math.max(P.stay[p], L.b[k]);
  if (h) { both(s, p, to, principal(to)?.last === c.last ? TIE.sibling : TIE.friend, 80, 78); remember(s, to, P.came[p], 70, p); } return true;
}
/** Somebody of about their age, and one more coat behind the door. Or it is the other one who packs, or it comes to nothing. */
function courting(s: State, k: number, to: number, say: string): void {
  const P = s.people, h = P.house[to]; if (!s.here(to) || P.partner[to]) return; const key = 600000 + k, a = s.age(to), r = roll(100, s.seed, COMES, s.lot(to), 5), stays = 44 + s.temperOf(to, 3) * 3; if (r >= 90) return;
  if (r >= stays || !room(s, h, 1)) { const l = party(s, to); if (!l.some(p => s.stays(p))) goAway(s, l, 'to live with somebody up the line', []); return; }
  const p = stranger(s, key, 1, P.pron[to] === SHE ? HE : SHE, Math.max(20, a - 5 + roll(9, s.seed, COMES, key, 3)));
  P.partner[p] = to; P.partner[to] = p; P.rHeart[to]++; moveIn(s, p, h, 60000 + roll(300000, s.seed, COMES, key, 4), say, []); const e = P.pair[p] = P.pair[to] = P.came[p]; if (s.age(p) > 62) { s.look(p, false); P.retired[p] = 1; } both(s, p, to, TIE.partner, 82, 86); remember(s, to, e, 84, p); if (P.want[to] === WANT.company) P.want[to] = WANT.rest;
}
/** Hat in hand at the works. If the doors are open somebody will show them where the brooms are. */
function learns(s: State, p: number, skill: number): void {
  if (!s.here(p) || s.people.post[p]) return; const a = ask(s, p, FIRM.works, skill); s.people.aim[p] = skill + 1; if (!s.works.open) { answer(s, a, false, 'the works is shut', [s.worksWhy]); return; }
  const e = answer(s, a, true, 'taken on to learn', []); let d = dayOf(s.now) + 1; while (weekday(d) !== 0) d++; const { j } = place(s, p, FIRM.works, 'apprentice', AT.floor, hm(9), hm(17), 150000, true, d * DAY); s.posts.why[j] = s.posts.why[j] || e;
}

// ---- a boat, a bus
const aboard = (s: State, day: Day, run: number): number[] => { const l: number[] = [], R = day.rec; for (let i = 0; i < day.n; i++) { const o = i * WIDE; if ((R[o + T_RUN1] === run + 1 || R[o + T_RUN2] === run + 1) && !gapAt(s, R[o + T_WHO], s.now)) l.push(R[o + T_WHO]); } return [...new Set(l)].sort((a, b) => a - b); };
/** Everybody ends up talking to whoever is beside them. There is nothing else to do. */
function talking(s: State, l: readonly number[], e: number, warm: number, say: string): void {
  const P = s.people, d = dayOf(s.now), row = l.map(p => [bits(s.seed, PIER, s.lot(p), d), p] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let i = 0; i + 1 < row.length; i++) {
    const p = row[i][1], q = row[i + 1][1]; if (s.age(p) < 5 || s.age(q) < 5) continue; if (slot(s, p, q) < 0) meet(s, p, q, d, e); const a = slot(s, p, q), sour = a >= 0 && P.tKind[a] === TIE.rival; feel(s, p, q, sour ? 0 : 3, sour ? 1 : warm, sour ? 4 : 0); feel(s, q, p, sour ? 0 : 3, sour ? 1 : warm, sour ? 4 : 0); if (sour) continue;
    // Now and then it turns out to be the beginning of something.
    if (chance(18 + s.temperOf(p, 2) * 2 + s.temperOf(q, 2) * 2 - (Math.abs(P.born[p] - P.born[q]) > 20 * YEAR ? 14 : 0), 100, s.seed, KEEN, s.lot(p), s.lot(q), d)) { const g = P.tKind[slot(s, p, q)] <= TIE.sibling ? 0 : s.tell(KIND.met, [p, q], { spot: s.spotOf(p), say, why: [e] }); for (const [x, y] of [[p, q], [q, p]]) { const k = slot(s, x, y); if (k < 0 || !g || P.tKind[k] <= TIE.sibling) continue; if (!P.tWhy[k] || P.tWhy[k] === e || P.tWarm[k] < 44) P.tWhy[k] = g; P.tLast[k] = g; P.tWarm[k] = Math.max(P.tWarm[k], 58 + roll(14, s.seed, KEEN, s.lot(x), s.lot(y))); P.tTrust[k] = Math.max(P.tTrust[k], 52); remember(s, x, g, 26, y); } }
    mentions(s, p, q, e); mentions(s, q, p, e); }
}
/** They need somebody where I am. You could ask. */
function mentions(s: State, p: number, q: number, e: number): void {
  const P = s.people, J = s.posts, f = P.post[q] ? J.firm[P.post[q]] : -1; if (!P.seek[p] || P.post[p] || P.coming[p] || f < 0) return; let best = 0, top = 24; for (let j = 1; j <= J.n; j++) { if (J.firm[j] !== f || J.shut[j] || J.who[j] || J.learner[j]) continue; const v = suits(s, p, j, dayOf(s.now)); if (v > top) { top = v; best = j; } }
  if (best) plan(s, PLAN.word, p, 0, morning(s, 2 + roll(4, s.seed, KEEN, s.lot(p), best), s.lot(p)), e, best, dayOf(s.now));
}
/** One of today's boats stands for a while, or the bus does, or will not. The whole day is worked out again for everybody who meant to be on it. Returns the event, or 0 if there is no such thing on the board. */
export function stands(s: State, by: number, bus: boolean, at: number, minutes: number): number {
  const d = dayOf(s.now), B = s.held, o = bus ? 4 : 0, run = dayFor(s, d).list.find(r => r.hop === (bus ? UP : BACK) && r.at === at); if (!run) return 0; if (B[0] && B[0] !== d) B.fill(0);
  const had = B.slice(); B.fill(0); again(s); const plain = dayFor(s, d); B.set(had); B[0] = d; B[o + 1] = run.id + 1; B[o + 2] = minutes; again(s); const now = dayFor(s, d), was = aboard(s, plain, run.id), is = aboard(s, now, run.id), name = `the ${clockShort(at)}${bus ? ' bus' : ''}`;
  const e = s.tell(KIND.met, [...new Set([by, ...is])].slice(0, 60), { spot: STOP_FROM[run.hop], n: minutes, say: minutes ? `${name} stood for ${COUNT[minutes] ?? minutes} minute${minutes > 1 ? 's' : ''}` : `${name} left on the minute` }); B[o + 3] = e;
  // The story says what became of its own people.
  const late = is.filter(p => p > 63 && !was.includes(p)), gone = was.filter(p => p > 63 && !is.includes(p));
  if (late.length) { const c = s.tell(KIND.met, [...late, by].slice(0, 60), { spot: STOP_FROM[run.hop], n: late.length, say: `came late for ${name}, and it was still there`, why: [e] }); for (const p of late) { remember(s, p, c, 28, by); feel(s, p, by, 3, 6); } }
  if (gone.length) { const m = s.tell(KIND.missed, gone.slice(0, 60), { spot: STOP_FROM[run.hop], n: at, say: `${name}, by the length of the pier`, why: [B[3], e] }); for (const p of gone) remember(s, p, m, -16, 0); talking(s, gone, m, 9, 'got talking, with nothing to get on'); }
  if (minutes) talking(s, is, e, 7, bus ? 'got talking on the bus' : 'got talking on the boat'); return e;
}
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// ---- people kept waiting
/** Whoever has to stay on until somebody comes: the one with that name who does the same work, or whoever has been there longest that day. */
export function keeper(s: State, p: number, called = ''): number {
  const J = s.posts, P = s.people, j = P.post[p]; if (!j) return 0; let best = 0, top = 1e9;
  for (let k = 1; k <= J.n; k++) { const q = J.who[k]; if (k === j || J.firm[k] !== J.firm[j] || J.skill[k] !== J.skill[j] || !q || !started(s, k) || J.start[k] >= J.start[j]) continue; if (called && FIRST[P.first[q]] === called) return q; const v = Math.abs(J.end[k] - J.start[j]) * 4096 + (bits(s.seed, WORN, s.lot(q)) & 4095); if (v < top && J.spot[k] === J.spot[j]) { top = v; best = q; } } return best;
}
/** Kept on for hours at the end of a long day. Some go down with something, some have had enough, some say so. `by` is who they waited for. */
export function worn(s: State, p: number, by: number, e: number, minutes: number): void {
  const P = s.people, d = dayOf(s.now), hard = Math.min(100, Math.floor(minutes * 3 / 2)), pride = s.temperOf(p, 1), patience = s.temperOf(p, 0), r = roll(100 * 100, s.seed, WORN, s.lot(p), d), ill = (14 + P.limit[p] * 8 + (s.age(p) >> 3)) * hard, quits = ill + (12 + pride * 2 - patience) * hard, says = quits + (10 + pride * 3) * hard;
  if (r < ill) plan(s, PLAN.sick, p, 0, (d + 1 + roll(3, s.seed, WORN, s.lot(p), d, 1)) * DAY + hm(6), e, (9 + roll(12, s.seed, WORN, s.lot(p), d, 2)) * 4 + 1);
  else if (r < quits && s.chief[s.posts.firm[P.post[p]]] !== p && P.post[p]) plan(s, PLAN.quits, p, 0, morning(s, 2 + roll(6, s.seed, WORN, s.lot(p), d, 3), s.lot(p)), e, P.rWork[p], 0, 'the hours');
  else if (r < says && by) fallOut(s, p, by, [e]);
}
/** Late on the very first day. Some people never get over the look they were given. */
export function badStart(s: State, p: number, e: number): void {
  const d = dayOf(s.now); if (chance(Math.max(5, Math.min(95, 70 + s.temperOf(p, 1) * 3 - s.temperOf(p, 0) * 4)), 100, s.seed, RAW, s.lot(p))) plan(s, PLAN.quits, p, 0, morning(s, 3 + roll(4, s.seed, RAW, s.lot(p), d), s.lot(p)), e, s.people.rWork[p], 0, 'a bad start');
}
/** Out too long in the cold, at an age when it matters. */
export function chilled(s: State, p: number, e: number, minutes: number): void {
  const a = s.age(p), d = dayOf(s.now), odds = Math.floor(minutes / 2) + (a > 74 ? 30 : a > 60 ? 16 : a < 6 ? 14 : 2) + (s.people.health[p] < 40 ? 20 : 0); if (chance(Math.min(90, odds), 100, s.seed, OUT, s.lot(p), d)) plan(s, PLAN.sick, p, 0, (d + 1 + roll(3, s.seed, OUT, s.lot(p), d, 1)) * DAY + hm(7), e, (7 + roll(14, s.seed, OUT, s.lot(p), d, 2)) * 4 + 1);
}

// ---- something to look at
/** Six or nine children round a table at the hall. What they make of it is up to them, and to whether anybody is there to say how it works. */
export function shows(s: State, who: number, to: number, skill: number, there: number, say: string): number {
  const P = s.people, d = dayOf(s.now), l: { p: number; v: number }[] = [];
  for (let p = 64; p <= P.n; p++) { if (P.fate[p] !== HERE || !P.house[p]) continue; const a = s.age(p); if (a < 8 || a > 14 || s.temperOf(p, 4) < 4 || YARD_SIDE[homeSpot(s, P.house[p])] || gapAt(s, p, s.now)) continue; l.push({ p, v: s.temperOf(p, 4) * 4 + roll(30, s.seed, CLUB, s.lot(p), d) }); }
  const came = l.sort((a, b) => b.v - a.v || s.lot(a.p) - s.lot(b.p)).slice(0, 7 + roll(3, s.seed, CLUB, d)).map(x => x.p), saw = there === 2 ? came : there === 1 ? came.filter(p => chance(1, 2, s.seed, CLUB, s.lot(p), d, 1)) : [];
  const e = s.tell(KIND.met, [...(there ? [who] : []), to, ...(there ? saw : came)], { spot: AT.hall, n: saw.length, say }); if (!there) { remember(s, to, e, -26, who); feel(s, to, who, -4, -2, 6); return e; }
  remember(s, to, e, 58, who); for (const p of saw) { remember(s, p, e, 44, who); if (chance(30 + s.temperOf(p, 4) * 7, 100, s.seed, CLUB, s.lot(p), d, 2)) { P.aim[p] = skill + 1; P.hope[p] = e; } } talking(s, [to, ...saw], e, 14, 'got talking, over a robot'); return e;
}
/** Kept on at work, as a line in the day. */
export function heldOn(s: State, q: number, spot: number, minutes: number, e: number, by: number): void { addGap(s, q, s.now + 1, s.now + minutes + 6, HELD, spot, e, by); }
