// Being born, getting older, getting ill, falling for somebody, leaving, coming
// back and dying. Once a year, on the morning of their birthday, each person's
// next year is drawn; whatever it holds then happens at its own minute, if the
// person is still there for it to happen to.
import { castId, principal } from '../cast.ts';
import { DAY, dayOf, YEAR } from '../clock.ts';
import { bits, chance, roll, still, word } from '../dice.ts';
import { AT, AWAY, BODY, DEAD, FIRM, HE, HEART, HERE, hm, JOB, KIND, PRONOUNS, SHE, SKILL, THEY, TIE, WAKE, WANT } from './codes.ts';
import { OWNED } from './firms.ts';
import { firstNo, lastNo } from './names.ts';
import { family, firstName, hopesFor, make, pronounFor, skillsFor } from './people.ts';
import { addGap, CLINIC, depart, G_KIND, gapAt, ILL, LEARNS, MOURNING, OWN_SAYS, replan } from './plan.ts';
import { better, cot, crowded, drives, findHome, fits, freed, goOut, homeName, homeSpot, jobsOf, joinHouse, moveTo, openHouse, rentOf, setUp, share } from './roof.ts';
import { OUTSIDE, TIES_EACH } from './state.ts';
import type { State } from './state.ts';
import { fade, news } from './talk.ts';
import { begun, between, both, feel, heirs, meet, remember, season, slot } from './ties.ts';
import { NOTHING, trip, wayOver, YARD_SIDE } from './travel.ts';
import { BOARDED, BUILDING, dear, DRY, movedIn, owns, putUp, sapling, sound, step } from './walls.ts';
import { landlord, steady } from './money.ts';
import { leaveJob, morning, onTheDeed, ownerGone, region } from './work.ts';
import { keptFrom, SHORT_OF_IT } from './hands.ts';

const DEATH = word('death'), DEATH_AT = word('death.when'), SICK = word('ill'), COLD = word('cold'), BABY = word('baby'), LOVE = word('love'), LOVE_WHO = word('love.who'), APART = word('apart'), GO = word('go'), NEST = word('nest'), WORK = word('work.year'), FACE = word('taste'), COME = word('come'), NEWS = word('newborn'), SCHOOL = word('school out'), BUY = word('buy'), BUILD = word('build');
const later = (s: State, key: number, p: number, year: number, lo: number, hi: number): number => dayOf(s.now) + lo + roll(hi - lo + 1, s.seed, key, s.lot(p), year);
/** A day in the coming year, at an hour when people decide things. */
const some = (s: State, key: number, p: number, year: number, lo = 1, hi = 364): number => s.daytime(later(s, key, p, year, lo, hi), s.lot(p), key & 0xffff);
/** A day in the coming year, at any hour at all. Nobody picks when they are born, or ill, or die. */
const any = (s: State, key: number, p: number, year: number, lo = 1, hi = 364): number => later(s, key, p, year, lo, hi) * DAY + roll(DAY, s.seed, key, s.lot(p), year, 1);
const alive = (s: State, p: number): boolean => p > 0 && s.people.fate[p] === HERE;
/** Chances in a hundred thousand of not seeing the next birthday. */
export const mortality = (a: number): number => a < 1 ? 420 : a < 15 ? 18 : a < 25 ? 60 : a < 35 ? 95 : a < 45 ? 170 : a < 55 ? 380 : a < 65 ? 850 : a < 75 ? 2100 : a < 85 ? 5300 : a < 95 ? 13500 : 27000;
const BABIES = [[18, 32], [20, 108], [25, 200], [30, 218], [35, 118], [40, 24], [45, 0]] as const;

/** The wake-up: eight in the morning on a birthday. */
export function review(s: State, p: number): void {
  const P = s.people; if (P.fate[p] !== HERE) return; s.diary.add(s.now + YEAR, BODY, WAKE.review, p, 0, P.rBody[p], p);
  const a = Math.floor((s.now + DAY - P.born[p]) / YEAR), y = Math.floor(s.now / YEAR), h = P.house[p]; if (a > 4) season(s, p); fade(s, p);
  if (P.late[p]) P.late[p] >>= 1; if (P.early[p] && chance(1, 2, s.seed, WORK, s.lot(p), y, 9)) P.early[p]--;
  P.health[p] = Math.max(8, Math.min(99, P.health[p] + (a > 60 ? -1 : 1) + (a > 72 ? -2 : 0) - (P.limit[p] > 1 ? 1 : 0)));
  // The body.
  const q = mortality(a) * (P.health[p] < 35 ? 2 : 1) * (P.limit[p] === 3 ? 1.6 : 1); if (roll(100000, s.seed, DEATH, s.lot(p), y) < q) { const t = any(s, DEATH_AT, p, y, 1, 360); s.diary.add(t, BODY, WAKE.die, p, 0, P.rBody[p]); const before = roll(60, s.seed, DEATH_AT, s.lot(p), y, 5); if (before > 14 && t - before * DAY > s.now) s.diary.add(t - before * DAY, BODY, WAKE.ill, p, before * 4 + 3, P.rBody[p]); }
  const sick = a < 5 ? 14 : a < 50 ? 9 : a < 70 ? 17 : 32; if (chance(sick, 100, s.seed, SICK, s.lot(p), y)) s.diary.add(any(s, SICK, p, y), BODY, WAKE.ill, p, (8 + Math.min(roll(50, s.seed, SICK, s.lot(p), y, 3), roll(50, s.seed, SICK, s.lot(p), y, 4))) * 4 + (chance(a > 60 ? 45 : 25, 100, s.seed, SICK, s.lot(p), y, 5) ? 2 : 1), P.rBody[p]);
  if (P.post[p] && chance(70, 100, s.seed, COLD, s.lot(p), y)) s.diary.add(any(s, COLD, p, y), BODY, WAKE.ill, p, (2 + roll(3, s.seed, COLD, s.lot(p), y, 3)) * 4, P.rBody[p]);
  if (P.limit[p] < 3 && a > 50 && chance(a > 80 ? 11 : a > 65 ? 5 : 2, 100, s.seed, SICK, s.lot(p), y, 7)) { P.limit[p]++; replan(s, h); }
  // Growing up.
  if (a === 16) { if (!P.hope[p] || !P.aim[p]) { P.aim[p] = hopesFor(s, p); P.hope[p] = 0; follows(s, p); } P.skills[p] |= skillsFor(s, p, 18) & -(roll(3, s.seed, SCHOOL, s.lot(p)) === 0 ? 1 : 0); if (chance(22, 100, s.seed, SCHOOL, s.lot(p), 1)) { s.look(p, true); P.want[p] = WANT.work; } }
  if (a === 17 && !P.post[p] || a === 18 && P.aim[p]) s.diary.add(morning(s, 5 + roll(330, s.seed, WORK, s.lot(p), y, 14), s.lot(p)), JOB, WAKE.apply, p, a === 17 ? IF_IDLE : ANYWAY, 0, p);
  if (a === 18 || a === 19) { if (a === 19 && !P.post[p] && !P.own[p] && !P.retired[p] && P.want[p] !== WANT.train && !P.course[p] && !P.coming[p]) { s.look(p, true); P.want[p] = WANT.work; } }
  if (a === 3 || a === 10 || a === 13 || a === 16 || a === 18 || a === 19) replan(s, h);
  if (a < 18) return;
  // Work.
  const j = P.post[p]; if (j) {
    const old = P.limit[p] > 1 ? 3 : 0, mine = runsIt(s, p), stop = mine ? (a > 84 ? 45 : a > 78 ? 20 : a > 71 ? 9 : a > 64 ? 5 : 1) : a > 67 ? 80 : a > 64 ? 38 : a > 61 ? 14 : 6; if (a >= 60 && roll(100, s.seed, WORK, s.lot(p), y) < stop + old * (mine ? 4 : 9)) { const t = some(s, WORK, p, y, 20, 300); s.diary.add(t, JOB, WAKE.leave, p, RETIRE, P.rWork[p]); }
    else if (chance(4 + (s.temperOf(p, 1) > 7 ? 4 : 0) + (P.want[p] === WANT.better ? 5 : 0), 100, s.seed, WORK, s.lot(p), y, 2)) P.want[p] = WANT.better;
    if (chance(P.want[p] === WANT.better ? 14 : s.posts.trade[j] ? 3 : 5, 100, s.seed, WORK, s.lot(p), y, 3)) s.diary.add(some(s, WORK, p, y, 5, 350), JOB, WAKE.leave, p, QUIT, P.rWork[p]);
  } else if (P.want[p] === WANT.care && !s.members(h).some(q => s.age(q) < 5 && (P.mother[q] === p || P.father[q] === p)) && !P.own[p] && !P.retired[p]) { s.look(p, true); P.want[p] = WANT.work; }
  else if (!P.seek[p] && !P.own[p] && !P.retired[p] && !P.coming[p] && P.want[p] !== WANT.train && !P.course[p] && a < 62 && P.limit[p] < 3 && chance(35, 100, s.seed, WORK, s.lot(p), y, 4)) { s.look(p, true); P.want[p] = WANT.work; }
  else if (P.seek[p] && a < 61 && s.now - P.seek[p] > 270 * DAY && P.limit[p] < 3 && chance(26, 100, s.seed, WORK, s.lot(p), y, 11)) s.diary.add(s.daytime(dayOf(s.now) + 1 + roll(120, s.seed, WORK, s.lot(p), y, 15), s.lot(p)), JOB, WAKE.apply, p, ON_THEIR_OWN, 0, p);
  else if (P.own[p] && P.own[p] < 5 && !P.seek[p] && a < 60 && !P.coming[p] && chance(12, 100, s.seed, WORK, s.lot(p), y, 12)) s.look(p, true);
  else if (P.seek[p] && a > 60 && s.now - P.seek[p] > 300 * DAY && chance(40, 100, s.seed, WORK, s.lot(p), y, 5)) { s.look(p, false); P.retired[p] = 1; replan(s, h); }
  if (a < 30 && a > 18 && !P.aim[p] && !P.post[p] && chance(18, 100, s.seed, WORK, s.lot(p), y, 6)) { P.aim[p] = hopesFor(s, p); P.hope[p] = s.kindOf(P.why[p]) === KIND.well ? 0 : s.lately(P.why[p], 1000); }
  // The heart.
  const mate = P.partner[p]; if (mate) {
    if (P.pron[p] === SHE || P.pron[p] === THEY && P.pron[mate] !== SHE) { let rate = 0; for (const [from, r] of BABIES) if (a >= from) rate = r; let kids = 0; for (const c of s.members(h)) if (P.mother[c] === p) kids++; rate = rate * [115, 108, 52, 20, 8][Math.min(4, kids)] / 100; if (P.house[mate] !== h) rate /= 3; if (s.houses.size[h] > s.homes.rooms[s.houses.home[h]] * 2) rate = 0; if (roll(1000, s.seed, BABY, s.lot(p), y) < rate) s.diary.add(any(s, BABY, p, y, 30, 360), BODY, WAKE.birth, p, mate, P.rBody[p]); }
    if (p < mate && P.house[mate] === h) { const i = slot(s, p, mate), k = slot(s, mate, p), sore = (i >= 0 ? P.tStrain[i] : 20) + (k >= 0 ? P.tStrain[k] : 20), rate = (a < 30 ? 30 : a < 45 ? 21 : a < 60 ? 11 : 4) + (sore >> 1) + (s.houses.short[h] ? 14 : 0) + (P.seek[p] || P.seek[mate] ? 9 : 0); if (roll(1000, s.seed, APART, s.lot(p), y) < rate) s.diary.add(some(s, APART, p, y), HEART, WAKE.part, p, mate, P.rHeart[p]); }
    // An eviction can put two people back under separate roofs. Keep the
    // Saturday they already picked, whichever of them wrote it down.
    if (P.house[mate] !== h && !houseHunt(s, p, mate)) lookTogether(s, p, mate, 70);
  } else {
    if (P.pron[p] === SHE && a < 45 && !s.members(h).some(c => P.mother[c] === p) && roll(1000, s.seed, BABY, s.lot(p), y) < (a < 20 ? 6 : a < 40 ? 15 : 3)) s.diary.add(any(s, BABY, p, y, 30, 360), BODY, WAKE.birth, p, 0, P.rBody[p]);
    if (a < 80 && roll(1000, s.seed, LOVE, s.lot(p), y) < (a < 21 ? 120 : a < 25 ? 180 : a < 35 ? 230 : a < 50 ? 110 : a < 65 ? 50 : 22)) { const c = chooseSomebody(s, p, y); if (c) s.diary.add(some(s, LOVE, p, y, 10, 350), HEART, WAKE.couple, p, c, P.rHeart[p]); }
  }
  // Under whose roof, and whether to stay.
  const parent = P.mother[p] && P.house[P.mother[p]] === h || P.father[p] && P.house[P.father[p]] === h, jobless = P.seek[p] > 0 && s.now - P.seek[p] > 200 * DAY;
  if (parent && a < 32 && !mate && (P.post[p] || a > 23) && chance(a < 21 ? 14 : 24, 100, s.seed, NEST, s.lot(p), y)) s.diary.add(s.saturday(some(s, NEST, p, y, 5, 340), s.lot(p)), HEART, WAKE.home, p, NEST_OUT, P.rHeart[p]);
  const go = a < 19 ? 4 : a < 25 ? (mate ? 5 : 12) : a < 40 ? (mate ? 13 : 34) / 10 : a < 60 ? 8 / 10 : 11 / 10;
  if (roll(10000, s.seed, GO, s.lot(p), y) < Math.floor((go + (jobless ? 9 : 0) + (s.homes.kind[s.houses.home[h]] ? 30 : 0)) * 100)) s.diary.add(some(s, GO, p, y), HEART, WAKE.leave, p, jobless ? NO_WORK : a < 25 ? YOUNG : a > 59 ? NEARER : ELSEWHERE, P.rBody[p]);
  // The household as a whole is looked at on the birthday of the one who has been here longest.
  if (s.members(h).find(q => s.age(q) >= 18) === p) household(s, h, y);
}
/** Whether they only want it because a friend did. */
const borrowed = (s: State, p: number): boolean => { const e = s.people.hope[p]; return s.kindOf(e) === KIND.told && (s.events.get(e, 1) >>> 16 & 255) === 2 && s.cast.get(s.events.get(e, 4), 0) === p; };
/** At sixteen some of them want whatever their best friend wants, if the friend has a reason. Not half as many, if all the friend has is another friend. */
function follows(s: State, p: number): void {
  const P = s.people; let q = 0, top = 52; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const o = P.tTo[i]; if (o && P.tWarm[i] > top && P.hope[o] && P.aim[o] && alive(s, o) && Math.abs(P.born[o] - P.born[p]) < 6 * YEAR) { top = P.tWarm[i]; q = o; } }
  if (q && !(P.skills[p] >> P.aim[q] - 1 & 1) && chance(35 + s.temperOf(p, 4) * 3 >> (borrowed(s, q) ? 1 : 0), 100, s.seed, SCHOOL, s.lot(p), 4)) { P.aim[p] = P.aim[q]; P.hope[p] = s.tell(KIND.told, [p, q], { spot: homeSpot(s, P.house[p]), say: `${LEARNS[P.aim[q] - 1] ?? 'to be out of school'}, the same as a friend`, why: [P.hope[q], ...between(s, p, q)] }); }
}
/** It is their place. Nobody is going to tell them when. */
const runsIt = (s: State, p: number): boolean => { const f = s.posts.firm[s.people.post[p]]; return p === castId('gus') || p === castId('linus') || s.chief[f] === p && OWNED.has(f) && f !== FIRM.parcels; };
/** Nobody will give them a job, so they stop asking and find something to charge for. */
export function alone(s: State, p: number): void {
  const P = s.people, can = P.skills[p]; if (!alive(s, p) || !P.seek[p] || P.post[p] || P.coming[p] || P.course[p] || P.limit[p] > 2) return; const own = P.own[p] = can >> SKILL.farm & 1 ? 1 : can & (1 << SKILL.teach | 1 << SKILL.music) ? 4 : 2 + roll(2, s.seed, WORK, s.lot(p), 13); s.look(p, false); P.want[p] = WANT.rest;
  const e = s.tell(KIND.hired, [p], { spot: homeSpot(s, P.house[p]), say: `${OWN_SAYS[own]}, on their own account`, why: [P.why[p], s.lately(P.lost[p], 700)] }); P.got[p] = e; P.why[p] = e; remember(s, p, e, 30, 0); replan(s, P.house[p]);
}
/** What a form is about when it is not for one of the county's courses. */
export const IF_IDLE = 1, ANYWAY = 2, ON_THEIR_OWN = 3;
const RETIRE = 1, QUIT = 2, NO_WORK = 3, YOUNG = 4, NEARER = 5, ELSEWHERE = 6, NEST_OUT = 1, MORE_ROOM = 2, CHEAPER = 3, OFF_COT = 4;
const BUYS = 6;
export const NEAR_WORK = 5;
function household(s: State, h: number, y: number): void {
  const H = s.houses, B = s.homes, home = H.home[h], rent = rentOf(s, h), n = H.size[h], head = H.head[h], pay = steady(s, h); if (B.kind[home]) return;
  if (crowded(B.rooms[home], n)) s.diary.add(s.saturday(s.now + (10 + roll(60, s.seed, NEST, s.lot(head), y, 6)) * DAY, s.lot(head)), HEART, WAKE.home, head, MORE_ROOM, s.people.rHeart[head]);
  else if (rent > pay * 46 / 100 && H.cash[h] < rent * 4) s.diary.add(s.saturday(s.now + (10 + roll(90, s.seed, NEST, s.lot(head), y, 6)) * DAY, s.lot(head)), HEART, WAKE.home, head, CHEAPER, s.people.rHeart[head]);
  // Somebody with a lot put by buys the place they are in.
  else if (rent && H.cash[h] > rent * 26 && chance(30, 100, s.seed, BUY, s.lot(head), y)) s.diary.add(morning(s, 10 + roll(200, s.seed, BUY, s.lot(head), y, 1), s.lot(head)), HEART, WAKE.home, head, BUYS, s.people.rHeart[head]);
}
/** The papers are signed in the Astley office, or in whoever's kitchen it is. */
const P_got = (s: State, p: number): number => s.people.got[p];
function buys(s: State, h: number): void {
  const H = s.houses, B = s.homes, home = H.home[h], rent = rentOf(s, h), cost = rent * 20, buyer = s.members(h).find(p => s.age(p) > 24); if (!rent || !buyer || B.kind[home] || H.cash[h] < cost + rent * 4) return;
  H.cash[h] -= cost; landlord(s, home, cost); owns(s, home, buyer, s.tell(KIND.moved, [buyer], { spot: B.spot[home], n: home, say: `bought ${homeName(s, home)}`, why: [H.why[h], P_got(s, buyer)] }));
}

// ---- illness
/** What goes wrong with children, with grown people and with people past fifty: what is over in a fortnight, and what is not. */
const ILLS = [
  [['a fever', 'a bad chest', 'tonsils', 'an ear that would not clear'], ['a broken wrist', 'a broken arm', 'a bad chest', 'a fall from the rail']],
  [['a fever', 'a bad chest', 'croup', 'an ear that would not clear'], ['a bad chest', 'croup', 'a fever that would not come down']],
  [['a back that locked', 'a fever', 'a bad chest', 'a burn', 'a cut that went bad'], ['a back that locked', 'a broken wrist', 'a broken ankle', 'an operation', 'a bad knee']],
  [['a back that locked', 'a fever', 'a bad chest', 'a heart scare', 'a fall'], ['a bad knee', 'a fall', 'a heart scare', 'an operation', 'pneumonia', 'something they are looking into']],
];
/** What some people do not get over, and how it is put afterwards. */
const FATAL: Record<string, string> = { 'something they are looking into': 'what the clinic had found', pneumonia: 'pneumonia', 'a heart scare': 'their heart', 'a bad chest': 'their chest', 'an operation': 'after an operation', 'a fall': 'after a fall' }, WORST = Object.keys(FATAL);
/** The illness somebody is in the middle of, as an event, or 0. */
function sickWith(s: State, p: number): number { if (s.people.ill[p] >= s.now) for (let c = s.people.tale[p]; c; c = s.cast.get(c, 2)) { const e = s.cast.get(c, 1); if (s.kindOf(e) === KIND.ill) return e; } return 0; }
const HARD = new Set<number>([KIND.letgo, KIND.parted, KIND.evicted, KIND.rentshort, KIND.died]);
/** The wake-up. `arg` is days and how bad: 0 a cold, 1 in bed, 2 the clinic first, 3 the same and they will not get up again. */
export function fallIll(s: State, p: number, arg: number): void {
  const P = s.people; if (!alive(s, p)) return; const days = arg >> 2, bad = arg & 3, end = s.now + days * DAY, home = homeSpot(s, P.house[p]), nurse = P.partner[p] && P.house[P.partner[p]] === P.house[p] ? P.partner[p] : 0;
  // A cold on top of something worse is only more of the same bed.
  if (P.ill[p] > s.now) return; if (!bad) { addGap(s, p, s.now, end, ILL, home, 0, nurse); return; } const a = s.age(p), l = ILLS[a < 4 ? 1 : a < 16 ? 0 : a < 50 ? 2 : 3][days > 16 ? 1 : 0];
  const e = s.tell(KIND.ill, [p], { spot: bad > 1 ? AT.station : home, n: days, say: bad === 3 ? WORST[roll(a < 16 ? 2 : WORST.length, s.seed, SICK, s.lot(p), s.now)] : l[roll(l.length, s.seed, SICK, s.lot(p), s.now)], why: [P.health[p] < 40 && HARD.has(s.kindOf(P.why[p])) ? P.why[p] : 0] }); P.ill[p] = end; P.health[p] = Math.max(5, P.health[p] - 6 - (days >> 2)); P.why[p] = e;
  const in0 = bad > 1 ? Math.min(end, letGo(s.now, Math.ceil(days / 3))) : s.now; if (in0 > s.now) addGap(s, p, s.now, in0, CLINIC, AT.station, e, nurse); addGap(s, p, in0, end, ILL, home, e, nurse); if (nurse) feel(s, p, nurse, 3, 3); if (days > 11 && bad < 3) looksIn(s, p, e); s.diary.add(end, BODY, WAKE.well, p, e, P.rBody[p]); if (days > 25 && P.post[p]) feel(s, p, s.chief[s.posts.firm[P.post[p]]], 0, 0, 5);
}
/** Somebody from another house, who has said it is no trouble. */
function looksIn(s: State, p: number, e: number): void {
  const P = s.people; let best = 0, top = 66; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) {
    const q = P.tTo[i]; if (!q || !alive(s, q) || s.age(q) < 16 || P.house[q] === P.house[p] || P.ill[q] > s.now || P.limit[q] > 1 || P.tKind[i] === TIE.rival || YARD_SIDE[homeSpot(s, P.house[q])] !== YARD_SIDE[homeSpot(s, P.house[p])]) continue;
    const k = slot(s, q, p), v = k < 0 ? 0 : P.tWarm[k] + s.temperOf(q, 2) * 3 - P.tStrain[k]; if (v > top) { top = v; best = q; } }
  if (!best || !chance(70, 100, s.seed, SICK, s.lot(best), s.lot(p), s.now)) return;
  const g = s.tell(KIND.gave, [best, p], { spot: homeSpot(s, P.house[p]), say: ['soup, and the dishes', 'the shopping, every other day', 'an hour in the chair by the bed, most evenings', 'the cat fed, and the trash out'][roll(4, s.seed, SICK, s.lot(best), s.lot(p), s.now + 1)], why: [e, ...between(s, best, p)] }); remember(s, p, g, 46, best); feel(s, p, best, 5, 7); feel(s, best, p, 1, 4);
}
/** The wake-up: up and about, or as near as it gets. */
export function getWell(s: State, p: number, e: number): void {
  const P = s.people; if (!alive(s, p) || s.now < P.ill[p]) return; P.ill[p] = 0; const days = s.events.get(e, 2), worse = P.limit[p] < 3 && chance(3 + (days >> 2) + (s.age(p) > 60 ? 8 : 0), 100, s.seed, SICK, s.lot(p), s.now); if (worse) P.limit[p]++;
  P.health[p] = Math.min(98, P.health[p] + 5); const w = s.tell(KIND.well, [p], { spot: homeSpot(s, P.house[p]), n: worse ? 1 : 0, say: worse ? 'well, but not as before' : '', why: [e] }); if (worse) { P.why[p] = w; if (P.limit[p] > 1 && s.age(p) > 12) step(s, p); const j = P.post[p]; if (j && (P.limit[p] === 3 || P.limit[p] === 2 && (s.posts.trade[j] || s.posts.firm[j] === FIRM.crab))) leaveJob(s, p, s.age(p) > 58 ? 'retired' : 'quit', [w], 'not up to the work now'); else replan(s, P.house[p]); }
}

// ---- children
/** The wake-up, at whatever hour it is. */
/** When the clinic lets somebody go: so many days on, at eleven in the morning, while there is a boat to be had even on a Sunday. */
const letGo = (t: number, days: number): number => (dayOf(t) + days) * DAY + hm(11);
export function birth(s: State, mum: number, dad: number, id = 0): void {
  const P = s.people, two = letGo(s.now - hm(6), 2), c = id ? principal(id) : undefined; if (!alive(s, mum) || s.age(mum) > 50) return; const h = P.house[mum], n = !c && chance(12, 1000, s.seed, NEWS, s.lot(mum), s.now) ? 2 : 1;
  for (let k = 0; k < n; k++) {
    const lot = s.luck(s.lot(mum), dayOf(s.now), k), pron = c ? PRONOUNS.indexOf(c.pron) : pronounFor(s, lot), named = c ? lastNo(c.last) : dad && P.house[dad] === h && chance(66, 100, s.seed, NEWS, s.lot(mum), 7) ? P.last[dad] : P.last[mum]; if (named === undefined) return;
    const p = make(s, { born: s.now, pron, first: c ? firstNo(c.first) : firstName(s, pron, named, lot), last: named, mother: mum, father: dad, ...(c ? { id, temper: c.temper.reduce((t, v, i) => t | v << i * 4, 0) } : { lot }) }); s.join(p, h); both(s, p, mum, TIE.parent, 90, 92); if (alive(s, dad)) both(s, p, dad, TIE.parent, 86, 88);
    const e = s.tell(KIND.born, alive(s, dad) ? [p, mum, dad] : [p, mum], { spot: AT.station, why: [dad ? P.pair[mum] : 0] }); P.why[p] = P.came[p] = e; addGap(s, p, s.now, two, CLINIC, AT.station, e, mum); remember(s, mum, e, 90, p); if (alive(s, dad)) remember(s, dad, e, 88, p); for (const q of s.members(h)) if (q !== p && q !== mum && q !== dad) { const sib = P.mother[q] === mum || dad && P.father[q] === dad; both(s, q, p, sib ? TIE.sibling : TIE.housemate, 60, 66); if (s.age(q) > 4) remember(s, q, e, 45, p); }
    if (!k) sapling(s, p, s.houses.home[h]); s.diary.add((dayOf(s.now) + 365) * DAY + hm(8), BODY, WAKE.review, p, 0, P.rBody[p], p);
  }
  addGap(s, mum, s.now + 1, two, CLINIC, AT.station, P.tale[mum] ? s.cast.get(P.tale[mum], 1) : 0, dad); const j = P.post[mum]; if (j && chance(24, 100, s.seed, NEWS, s.lot(mum), 8)) { leaveJob(s, mum, 'quit', [s.cast.get(P.tale[mum], 1)], 'the baby', true, false); s.look(mum, false); P.want[mum] = WANT.care; } else if (P.seek[mum]) { s.look(mum, false); P.want[mum] = WANT.care; } replan(s, h, s.now);
}
/** Children whose grown-ups have all gone. */
function orphans(s: State, kids: number[], e: number): void {
  const P = s.people, H = s.houses, B = s.homes; const seen = new Set<number>(), look: number[] = []; for (const k of kids) for (const q of [P.mother[k], P.father[k]]) if (q) look.push(q);
  for (const k of kids) for (const m of [P.mother[k], P.father[k]]) if (m) for (const g of [P.mother[m], P.father[m]]) if (g) look.push(g); for (const k of kids) for (let i = k * TIES_EACH, z = i + TIES_EACH; i < z; i++) if (P.tTo[i] && (P.tKind[i] <= TIE.sibling || P.tWarm[i] > 70)) look.push(P.tTo[i]);
  for (const m of [...look]) for (const g of [P.mother[m], P.father[m]]) if (g) for (let i = g * TIES_EACH, z = i + TIES_EACH; i < z; i++) if (P.tKind[i] === TIE.child) look.push(P.tTo[i]);
  for (const g of look) { const o = P.house[g]; if (seen.has(g) || !alive(s, g) || s.age(g) < 21 || !o || P.limit[g] === 3 || B.kind[H.home[o]] || H.size[o] + kids.length > B.rooms[H.home[o]] * 2 + 2) continue; seen.add(g); joinHouse(s, kids, o, [e], 'to live with family'); return; }
  if (kids.some(k => s.stays(k))) takenIn(s, kids, e); else goAway(s, kids, 'to family away from here', [e]);
}
/** They are staying, whatever else happens, so somebody finds them a bed: the person fondest of them, a cot at the hall, or whoever has most room. */
export function takenIn(s: State, who: readonly number[], e: number): void {
  const P = s.people, H = s.houses, B = s.homes, own = new Set(who.map(p => P.house[p])), able = (q: number): boolean => alive(s, q) && s.age(q) > 20 && P.limit[q] < 3, any = (h: number): boolean => h > 0 && !own.has(h) && H.home[h] > 0 && !B.kind[H.home[h]], room = (h: number): number => B.rooms[H.home[h]] * 2 - H.size[h] - who.length;
  let best = 0, top = 0; for (const p of who) for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (!q || !able(q) || !any(P.house[q])) continue; const v = P.tWarm[i] + (P.tKind[i] <= TIE.sibling ? 30 : 0) + Math.min(0, room(P.house[q])) * 12; if (v > 40 && v > top) { top = v; best = P.house[q]; } }
  if (best) { joinHouse(s, who, best, [e], 'taken in by friends'); return; }
  const c = who.some(p => s.age(p) > 17) ? cot(s) : 0; if (c) { offCot(s, setUp(s, who, c, [e], 'a cot at the hall')); return; }
  let most = -99; for (let h = 1; h <= H.n; h++) if (any(h) && H.size[h] && room(h) > most && s.members(h).some(able)) { most = room(h); best = h; } if (best) joinHouse(s, who, best, [e], 'taken in');
}

// ---- two people
const wants = (s: State, p: number): number => { const r = roll(100, s.seed, FACE, s.lot(p)); return r < 87 ? 0 : r < 95 ? 1 : 2; };
const fancies = (s: State, p: number, q: number): boolean => { const w = wants(s, p), a = s.people.pron[p], b = s.people.pron[q]; return a === THEY || b === THEY || w === 2 || (w === 0 ? a !== b : a === b); };
export const kin = (s: State, a: number, b: number): boolean => { const P = s.people, up = (p: number): number[] => { const l = [P.mother[p], P.father[p]].filter(q => q); return [...l, ...l.flatMap(q => [P.mother[q], P.father[q]].filter(x => x))]; }, x = up(a), y = up(b); return x.includes(b) || y.includes(a) || x.some(q => y.includes(q)); };
/** Some like their own front door, and always did. */
const single = (s: State, p: number): boolean => p > 63 && chance(8, 100, s.seed, FACE, s.lot(p), 1);
function couldBe(s: State, p: number, q: number): boolean {
  const P = s.people; if (!alive(s, q) || q === p || P.partner[q] || single(s, p) || single(s, q)) return false; const a = s.age(p), b = s.age(q); return b >= 18 && a >= 18 && Math.abs(a - b) <= 4 + Math.floor(Math.min(a, b) / 6) && fancies(s, p, q) && fancies(s, q, p) && !kin(s, p, q);
}
/** Somebody they already know, or somebody they are about to. */
function chooseSomebody(s: State, p: number, y: number): number {
  const P = s.people; let best = 0, top = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (!q || !couldBe(s, p, q)) continue; const v = P.tWarm[i] + roll(40, s.seed, LOVE_WHO, s.lot(p), s.lot(q)); if (v > top) { top = v; best = q; } } if (best && chance(75, 100, s.seed, LOVE_WHO, s.lot(p), y)) return best;
  const near = homeSpot(s, P.house[p]); for (let k = 0; k < 40; k++) { const q = s.anybody(LOVE_WHO, s.lot(p), y, k + 5); if (couldBe(s, p, q) && (homeSpot(s, P.house[q]) === near || k > 14)) return q; } return best;
}
/** Somebody they would sooner have had, who is with somebody else now. */
function sooner(s: State, p: number, q: number): number {
  const P = s.people, k = slot(s, p, q); let e = 0, top = k < 0 ? 44 : P.tWarm[k]; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const x = P.tTo[i], m = x ? P.partner[x] : 0; if (!m || m === p || x === q || !P.pair[x] || P.tWarm[i] <= top) continue; P.partner[x] = 0; const ok = couldBe(s, p, x); P.partner[x] = m; if (ok) { top = P.tWarm[i]; e = P.pair[x]; } } return e;
}
/** How they came to be on their own, if it is the last thing that happened to them. */
const single0 = (s: State, p: number): number => { const e = s.people.why[p], k = s.kindOf(e); return k === KIND.parted || k === KIND.died || k === KIND.left ? e : 0; };
/** Both people have the same appointment. Older diaries can have an entry under either name. */
export function houseHunt(s: State, p: number, q: number): number {
  const P = s.people, D = s.diary;
  if (!q || P.partner[p] !== q || P.partner[q] !== p || P.house[p] === P.house[q]) return 0;
  const under = (a: number, b: number): number => D.find(WAKE.couple, a, i => D.arg[i] === -b && D.rev[i] === P.rHeart[a]);
  const a = under(p, q), b = under(q, p);
  return a && b ? Math.min(D.time(a), D.time(b)) : a || b ? D.time(a || b) : 0;
}
export function lookTogether(s: State, p: number, q: number, days: number): void {
  s.diary.add(s.saturday(s.now + days * DAY, s.lot(p)), HEART, WAKE.couple, p, -q, s.people.rHeart[p]);
}
/** The wake-up. A name: they are together. A name with a minus: they would like one front door. */
export function together(s: State, p: number, arg: number): void {
  const P = s.people, q = Math.abs(arg); if (!alive(s, p) || !alive(s, q)) return;
  if (arg > 0) { if (P.partner[p] || !couldBe(s, p, q)) return; P.partner[p] = q; P.partner[q] = p; P.rHeart[p]++; P.rHeart[q]++; const e = P.pair[p] = P.pair[q] = s.tell(KIND.partnered, [p, q], { spot: homeSpot(s, P.house[p]), why: [...between(s, p, q), sooner(s, p, q), sooner(s, q, p), single0(s, p), single0(s, q)] }); meet(s, p, q, dayOf(s.now), e); both(s, p, q, TIE.partner, 66 + roll(20, s.seed, LOVE, s.lot(p), s.lot(q), 1), 74 + roll(20, s.seed, LOVE, s.lot(p), s.lot(q), 2));
    // Somebody they buried is still theirs, but it is not who they mean now when they say "we".
    for (const [a, b] of [[p, q], [q, p]]) for (let i = a * TIES_EACH, z = i + TIES_EACH; i < z; i++) if (P.tKind[i] === TIE.partner && P.tTo[i] !== b) P.tKind[i] = TIE.friend;
    remember(s, p, e, 78, q); remember(s, q, e, 76, p); P.why[p] = P.why[q] = e;
    for (const x of [p, q]) if (P.want[x] === WANT.company) P.want[x] = WANT.rest;
    news(s, e, p, 'is with somebody', 4, [p, q]);
    if (P.house[p] !== P.house[q]) lookTogether(s, p, q, 60 + roll(420, s.seed, LOVE, s.lot(p), s.lot(q), 3));
    return;
  }
  // Their children come too, and anybody else's who would be left there with nobody grown.
  if (P.partner[p] !== q || P.house[p] === P.house[q]) return; const H = s.houses, B = s.homes, why = [P.pair[p]], mine = (x: number): number[] => { const all = s.members(P.house[x]).filter(c => c !== x), only = !all.some(c => s.age(c) > 17); return [x, ...all.filter(c => s.age(c) < 18 && (only || P.mother[c] === x || P.father[c] === x))]; }, a = mine(p), b = mine(q), n = a.length + b.length;
  const who = [...a, ...b], jobs = jobsOf(s, who), car = drives(s, who), young = who.some(c => s.age(c) < 16);
  const canStay = (x: number, own: number[]): boolean => {
    const h = P.house[x], home = H.home[h], spot = B.spot[home];
    if (H.size[h] !== own.length || B.kind[home] || !fits(B.rooms[home], n)) return false;
    if (young && wayOver(s.mask) === NOTHING && YARD_SIDE[spot]) return false;
    return jobs.every(j => trip(spot, s.posts.spot[j], s.posts.start[j], s.posts.end[j], car, s.mask).ok);
  };
  const here = canStay(p, a), there = canStay(q, b);
  if (here && (!there || B.rooms[H.home[P.house[p]]] >= B.rooms[H.home[P.house[q]]])) joinHouse(s, b, P.house[p], why, 'moved in together');
  else if (there) joinHouse(s, a, P.house[q], why, 'moved in together');
  else {
    const pay = steady(s, P.house[p]) / H.size[P.house[p]] * a.length + steady(s, P.house[q]) / H.size[P.house[q]] * b.length;
    const home = findHome(s, n, jobs, Math.max(42000, Math.floor(pay * 42 / 100)), s.lot(p), homeSpot(s, P.house[p]), car, young, who);
    if (!home) {
      for (const x of [p, q]) if (P.want[x] === WANT.rest) P.want[x] = WANT.move;
      if (!houseHunt(s, p, q)) lookTogether(s, p, q, 70);
      return;
    }
    setUp(s, who, home, why, 'moved in together');
  }
  for (const x of [p, q]) if (P.want[x] === WANT.move) P.want[x] = WANT.rest;
}
/** The wake-up: it is over. One of them goes. */
export function split(s: State, p: number, q: number, why: number[] = []): number {
  const P = s.people; if (P.partner[p] !== q || !alive(s, p) || !alive(s, q)) return 0; P.partner[p] = P.partner[q] = 0; P.rHeart[p]++; P.rHeart[q]++; const e = s.tell(KIND.parted, [p, q], { spot: homeSpot(s, P.house[p]), why: [...why, P.seek[p] ? P.why[p] : 0, P.seek[q] ? P.why[q] : 0, s.houses.missed[P.house[p]], P.pair[p]] }); P.pair[p] = P.pair[q] = 0;
  for (const [a, b] of [[p, q], [q, p]]) { const i = slot(s, a, b); if (i >= 0) { P.tKind[i] = P.tStrain[i] > 60 ? TIE.rival : TIE.acquaintance; P.tWarm[i] = Math.max(8, P.tWarm[i] - 34); P.tTrust[i] = Math.max(8, P.tTrust[i] - 22); P.tStrain[i] = Math.min(90, P.tStrain[i] + 20); } remember(s, a, e, -72, b); P.why[a] = e; P.want[a] = WANT.company; } news(s, e, p, 'has parted from somebody', 6, [p, q]); if (P.house[p] !== P.house[q]) return e;
  const h = P.house[p], own = s.homes.owner[s.houses.home[h]], kids = s.members(h).filter(c => s.age(c) < 18 && (P.mother[c] === p || P.father[c] === p || P.mother[c] === q || P.father[c] === q)), mum = kids.length ? (P.mother[kids[0]] === p ? p : q) : 0, stay = own === p ? p : own === q ? q : mum && chance(74, 100, s.seed, APART, s.lot(p), s.lot(q)) ? mum : bits(s.seed, APART, s.lot(p), s.lot(q)) & 1 ? p : q, goes = stay === p ? q : p;
  const pay = steady(s, h) / Math.max(1, s.houses.size[h]), home = findHome(s, 1, jobsOf(s, [goes]), Math.max(40000, Math.floor(pay * 55 / 100)), s.lot(goes), -1, false, false, [goes]); if (home) { setUp(s, [goes], home, [e], 'moved out'); return e; }
  for (const g of [P.mother[goes], P.father[goes]]) if (alive(s, g) && P.house[g] && P.house[g] !== h && !s.homes.kind[s.houses.home[P.house[g]]]) { joinHouse(s, [goes], P.house[g], [e], 'back to family'); return e; } if (s.stays(goes)) takenIn(s, [goes], e); else goAway(s, [goes], 'to start again somewhere else', [e]); return e;
}

// ---- going, coming
/** Who goes with somebody who goes. */
export function party(s: State, p: number): number[] {
  const P = s.people, h = P.house[p], m = s.members(h), out = [p], q = P.partner[p]; if (q && P.house[q] === h) out.push(q);
  for (const c of m) if (s.age(c) < 18 && !out.includes(c)) { const l = [P.mother[c], P.father[c]].filter(x => alive(s, x) && P.house[x] === h); if (l.length ? l.every(x => out.includes(x)) : !m.some(x => s.age(x) > 20 && !out.includes(x))) out.push(c); } return out.sort((a, b) => a - b);
}
const STUDY = 'to study in the city';
export const WORDS: Record<number, string> = { 3: 'for work somewhere else', 4: 'to try the city', 5: 'to be nearer family', 6: 'for a job up the line' };
/** The wake-up: they said they would, and here is the bag. Or, for some, just the last day at work. */
export function leaves(s: State, p: number, arg: number): void {
  const P = s.people; if (!alive(s, p)) return; if (arg === RETIRE) { if (P.post[p] && !onTheDeed(s, p)) { const e = leaveJob(s, p, 'retired', [], ''); ownerGone(s, p, e); } return; }
  if (arg === SHORT_OF_IT) { const e = keptFrom(s); if (e && s.posts.trade[P.post[p]] && s.chief[FIRM.works] !== p) leaveJob(s, p, 'quit', [e], 'the pay kept back'); return; }
  if (arg === QUIT) { if (P.post[p] && s.chief[s.posts.firm[P.post[p]]] !== p && !s.kept(p) && s.posts.wage[P.post[p]] > 0) leaveJob(s, p, 'quit', [], ['had enough of it', 'the hours', 'words with the foreman', 'nothing more to learn there'][roll(4, s.seed, WORK, s.lot(p), s.now)]); return; }
  if (arg === NO_WORK && (P.post[p] || P.coming[p]) || arg === YOUNG && P.partner[p] && P.house[P.partner[p]] === P.house[p]) return; if (s.homes.owner[s.houses.home[P.house[p]]] === p && arg === ELSEWHERE && chance(60, 100, s.seed, GO, s.lot(p), s.now)) return;
  // Somebody among them is not going, so nobody does.
  const who = party(s, p); if (who.some(q => s.stays(q))) return;
  goAway(s, who, arg === YOUNG && P.aim[p] && P.want[p] !== WANT.train && chance(45, 100, s.seed, GO, s.lot(p), 6) ? STUDY : WORDS[arg], [P.seek[p] ? P.why[p] : arg === ELSEWHERE || arg === NO_WORK ? P.got[p] : 0, arg === NO_WORK ? s.lately(P.lost[p], 700) : 0]);
}
/** They are gone, with a suitcase each. People who stay remember it. */
export function goAway(s: State, who: readonly number[], say: string, why: number[]): number {
  const P = s.people, H = s.houses, h = P.house[who[0]], e = s.tell(KIND.left, who, { spot: AT.station, say, why }), stays = h ? s.members(h).filter(q => !who.includes(q)) : [];
  const old = h ? H.home[h] : 0; for (const p of who) { const q = P.partner[p]; if (q && !who.includes(q)) { P.partner[p] = P.partner[q] = 0; P.rHeart[q]++; remember(s, q, e, -76, p); P.want[q] = WANT.company; for (const [a, b] of [[q, p], [p, q]]) { const i = slot(s, a, b); if (i >= 0) P.tKind[i] = TIE.acquaintance; } } }
  for (const p of who) { leaveJob(s, p, 'silent', [e], '', true, false); s.look(p, false); const o = P.house[p]; if (o) { const c = stays.length && s.age(p) >= 18 ? share(s, p, 0) : 0; s.account[OUTSIDE] += c; goOut(s, p); } P.fate[p] = AWAY; P.gone[p] = s.now; P.stay[p] = P.course[p] = 0; P.rBody[p]++; P.rWork[p]++; P.rHeart[p]++; P.want[p] = WANT.leave; P.why[p] = e; depart(s, p); mourn(s, p, e, -34, who); ownerGone(s, p, e); } freed(s, old, e);
  if (h && H.home[h] && stays.length) { if (!stays.some(q => s.age(q) >= 18)) orphans(s, stays, e); else replan(s, h, s.now); } if (who.length === 1 && s.age(who[0]) > 17) news(s, e, who[0], 'has gone', 4, stays); return e;
}
/** Everyone near enough to mind keeps the day. */
function mourn(s: State, p: number, e: number, tone: number, except: readonly number[] = []): void { const P = s.people; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (alive(s, q) && !except.includes(q) && (P.tKind[i] <= TIE.sibling || P.tWarm[i] > 58)) remember(s, q, e, P.tKind[i] <= TIE.sibling ? tone * 5 / 4 : tone * 3 / 4, p); } }
/** The wake-up, or a scene. What they had goes to whoever is left. */
export function die(s: State, p: number, spot = -1, why: number[] = []): number {
  const P = s.people, H = s.houses, B = s.homes; if (!alive(s, p)) return 0; const h = P.house[p], mate = P.partner[p], here = s.members(h).filter(q => q !== p), a = s.age(p), sick = sickWith(s, p), of = sick ? FATAL[s.words.list[s.events.get(sick, 3)]] : undefined, ill = of ? sick : 0, g = gapAt(s, p, s.now);
  const e = s.tell(KIND.died, [p], { spot: spot >= 0 ? spot : g && s.gaps.get(g, G_KIND) === CLINIC ? AT.station : homeSpot(s, h), n: a, say: of ? of : a > 78 ? (s.now % DAY + hm(2) + DAY) % DAY < hm(9) ? 'in their sleep' : 'in their chair' : a > 60 ? 'their heart' : ['an accident', 'their heart', 'very suddenly'][roll(3, s.seed, DEATH, s.lot(p), 9)], why: [ill, ...why] }); mourn(s, p, e, -70); dear(s, p, e);
  leaveJob(s, p, 'silent', [e], '', true, false); s.look(p, false); P.fate[p] = DEAD; P.gone[p] = s.now; P.stay[p] = P.course[p] = 0; P.rBody[p]++; P.rWork[p]++; P.rHeart[p]++; if (mate) { P.partner[p] = P.partner[mate] = 0; P.rHeart[mate]++; if (alive(s, mate)) { remember(s, mate, e, -98, p); P.want[mate] = WANT.company; P.why[mate] = e; addGap(s, mate, s.now + 1, s.now + 6 * DAY, MOURNING, homeSpot(s, P.house[mate]), e, 0); } }
  // Heirs: whoever shared the house, then children, then parents and siblings.
  const next = heirs(s, p), old = H.home[h]; if (mate && alive(s, mate) && !next.includes(mate)) next.unshift(mate);
  for (let home = 1; home <= B.n; home++) if (B.owner[home] === p) owns(s, home, next[0] ?? (chance(55, 100, s.seed, BUY, s.door(home), s.lot(p)) && alive(s, castId('corvin')) ? castId('corvin') : 0), e);
  const left = here.filter(q => s.age(q) >= 18); if (!left.length) { let to = 0; for (const q of next) if (P.house[q] !== h) { to = P.house[q]; break; } if (here.length) { const c = H.cash[h]; if (to) { H.cash[to] += c; H.cash[h] = 0; } } goOut(s, p, to); } else goOut(s, p); depart(s, p); freed(s, old, e);
  if (here.length && !left.length && H.home[h]) orphans(s, here, e); else if (H.home[h]) replan(s, h, s.now); ownerGone(s, p, e); news(s, e, p, 'has died', 9, here.length ? here : next.slice(0, 2)); return e;
}

// ---- moving house
/** The wake-up, on a Saturday. */
export function looks(s: State, p: number, arg: number): void {
  const P = s.people, H = s.houses, B = s.homes, h = P.house[p], kind = arg & 7, n = arg >> 3; if (!alive(s, p) || !h) return; const again = (d: number): void => { P.want[p] = WANT.move; if (!H.seek[h]) H.seek[h] = s.now; if (n < 9) s.diary.add(s.saturday(s.now + d * DAY, s.lot(p)), HEART, WAKE.home, p, kind + (n + 1 << 3), P.rHeart[p]); };
  const who = s.members(h), pay = steady(s, h), near = homeSpot(s, h), car = H.car[h] > 0, young = who.some(q => s.age(q) < 16);
  if (kind === BUYS) { buys(s, h); return; }
  if (kind === NEST_OUT) { if (!(P.mother[p] && P.house[P.mother[p]] === h || P.father[p] && P.house[P.father[p]] === h)) return; const own = P.post[p] ? s.posts.wage[P.post[p]] : 70000, home = findHome(s, 1, jobsOf(s, [p]), Math.floor(own * 42 / 100), s.lot(p), near, false, false, [p]); if (home) setUp(s, [p], home, [P.got[p]], 'a place of their own'); else if (chance(60, 100, s.seed, NEST, s.lot(p), s.now)) again(90); return; }
  if (kind === MORE_ROOM && !crowded(B.rooms[H.home[h]], who.length) || kind === DRY && B.fit[H.home[h]] > 3) return; const most = kind === CHEAPER ? rentOf(s, h) * 85 / 100 : Math.max(40000, Math.floor(pay * (kind === OFF_COT ? 38 : 42) / 100)), home = findHome(s, who.length, jobsOf(s, who), most, s.lot(H.head[h]) + n, near, car, young, who);
  if (home && (kind !== MORE_ROOM || B.rooms[home] > B.rooms[H.home[h]]) && (kind !== DRY || !B.fit[home] || B.fit[home] > 3)) { if (kind === OFF_COT && H.cash[h] < B.rent[home] / 2) { again(45); return; } moveTo(s, h, home, [H.why[h], ...(kind === CHEAPER ? [H.missed[h], ...who.filter(q => s.age(q) > 17).slice(0, 3).map(q => s.lives(q))] : [])], kind === CHEAPER ? 'somewhere cheaper' : kind === DRY ? 'somewhere with a sound roof' : kind !== NEAR_WORK ? '' : young && YARD_SIDE[near] && wayOver(s.mask) === NOTHING ? 'nearer the school' : 'nearer work'); return; }
  if (kind === NEAR_WORK) { const j = P.post[p]; if (j && !trip(near, s.posts.spot[j], s.posts.start[j], s.posts.end[j], car, s.mask).ok) { leaveJob(s, p, 'quit', [P.why[p]], 'nowhere to live that is near enough'); return; } }
  if (kind === OFF_COT && n > 2 && !who.some(q => s.stays(q)) && chance(40, 100, s.seed, GO, s.lot(p), n)) { goAway(s, who, 'nowhere to live here', [H.why[h], ...(s.beaten.home ? [] : s.beaten.gone)]); return; } again(kind === OFF_COT ? 30 : 60);
}
/** Six weeks on a cot is long enough. */
export function offCot(s: State, h: number): void { const p = s.houses.head[h]; if (p) s.diary.add(s.saturday(s.now + 20 * DAY, s.lot(p)), HEART, WAKE.home, p, OFF_COT, s.people.rHeart[p]); }

/** A household from somewhere else, for the sake of a job, or of an empty house. Returns who has the job. */
export function newcomer(s: State, j: number, key = s.luck(COME, s.desk(j), dayOf(s.now))): number {
  const P = s.people, J = s.posts, r = roll(100, s.seed, COME, key), back = r < 24 ? returner(s, j, key) : 0, need = j ? J.skill[j] - 1 : -1; if (back) return back;
  const age = 22 + Math.min(roll(30, s.seed, COME, key, 1), roll(38, s.seed, COME, key, 2)), two = roll(100, s.seed, COME, key, 3) < (age < 26 ? 24 : 60), kids = age > 25 && roll(100, s.seed, COME, key, 4) < (two ? 64 : 14) ? 1 + roll(age > 32 ? 3 : 2, s.seed, COME, key, 5) : 0, n = 1 + (two ? 1 : 0) + kids, wage = j ? J.wage[j] : 210000, car = chance(40, 100, s.seed, COME, key, 6);
  const home = findHome(s, n, j ? [j] : [], Math.floor(wage * (two ? 52 : 40) / 100), key + 7000000, -1, car, kids > 0); if (!home) return 0;
  const fam = family(s, key, 3), who: number[] = [], pron = pronounFor(s, key + 8000000), p = make(s, { born: s.now - age * YEAR - roll(YEAR, s.seed, COME, key, 7), pron, first: firstName(s, pron, fam, key + 8000000), last: fam, lot: s.luck(COME, key, 0) }); P.skills[p] = skillsFor(s, p, age) | (need >= 0 ? 1 << need : 0); who.push(p); let mate = 0;
  if (two) { const pq = pronounFor(s, key + 8100000, pron === SHE ? 8 : pron === HE ? 91 : 50), other = chance(55, 100, s.seed, COME, key, 8) ? fam : family(s, key, 4), b = Math.max(20, age - 4 + roll(9, s.seed, COME, key, 9)); mate = make(s, { born: s.now - b * YEAR - roll(YEAR, s.seed, COME, key, 10), pron: pq, first: firstName(s, pq, other, key + 8100000), last: other, lot: s.luck(COME, key, 1) }); P.skills[mate] = skillsFor(s, mate, b); P.partner[p] = mate; P.partner[mate] = p; who.push(mate); }
  let ka = Math.min(16, age - 21, two ? s.age(mate) - 20 : 99); for (let k = 0; k < kids && ka >= 0; k++) { const pk = pronounFor(s, key + 8200000 + k), mum = !two || P.pron[p] === SHE ? p : mate, dad = two ? (mum === p ? mate : p) : 0, b = roll(ka + 1, s.seed, COME, key, 20 + k), c = make(s, { born: s.now - b * YEAR - roll(YEAR, s.seed, COME, key, 30 + k), pron: pk, first: firstName(s, pk, fam, key + 8200000 + k), last: fam, mother: mum, father: dad, lot: s.luck(COME, key, 2 + k) }); who.push(c); ka = b - 2; }
  return land(s, who, home, 30000 + roll(200000, s.seed, COME, key, 11), car, j, j ? `for work as ${article(s.words.list[J.name[j]])}` : ['for a quieter life', 'for the sea air', 'because it was cheaper', 'to start again'][roll(4, s.seed, COME, key, 12)], j ? J.why[j] : 0);
}
const article = (w: string): string => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
export function land(s: State, who: readonly number[], home: number, cash: number, car: boolean, j: number, say: string, why: number): number {
  const P = s.people; s.account[OUTSIDE] -= cash; const h = openHouse(s, home, who, cash); s.houses.car[h] = car ? 1 : 0; const e = s.tell(KIND.arrived, who, { spot: AT.station, n: home, say, why: [why, s.homes.free[home], ...better(s, home), sound(s, home)] }); s.houses.why[h] = e; if (!s.homes.kind[home]) s.latest(s.filled, home, e); movedIn(s, home, e); for (const p of who) P.came[p] = e;
  for (const p of who) {
    P.why[p] = e; for (const q of who) if (q > p) { const kind = P.partner[p] === q ? TIE.partner : P.mother[q] === p || P.father[q] === p ? TIE.child : P.mother[p] === q || P.father[p] === q ? TIE.parent : P.mother[p] && P.mother[p] === P.mother[q] ? TIE.sibling : TIE.housemate; both(s, p, q, kind, 72 + roll(18, s.seed, COME, s.lot(p), s.lot(q)), 72 + roll(22, s.seed, COME, s.lot(p), s.lot(q), 1)); }
    const born = P.born[p]; let d = dayOf(born) + (Math.floor((s.now - born) / YEAR) + 1) * 365; if (d * DAY + hm(8) <= s.now) d += 365; s.diary.add(d * DAY + hm(8), BODY, WAKE.review, p, 0, P.rBody[p], p); P.gone[p] = 0;
    const a = s.age(p); if (a > 18 && a < 63 && !(j && p === who[0])) { s.look(p, true); P.want[p] = WANT.work; } else if (a > 62) P.retired[p] = 1; else if (a > 4 && a < 17 && P.aim[p] === 0 && a > 15) P.aim[p] = hopesFor(s, p);
  }
  // The people next door say hello.
  const g = nextDoor(s, home, h); if (g) for (const p of who) if (s.age(p) > 15) meet(s, p, g, dayOf(s.now)); replan(s, h, s.now); return who[0];
}
const nextDoor = (s: State, home: number, h: number): number => { const B = s.homes; for (let k = 1; k < 40; k++) { const o = 1 + (home + k - 1) % B.n, g = B.house[o]; if (g && g !== h && B.spot[o] === B.spot[home]) return s.members(g).find(p => s.age(p) > 17) ?? 0; } return 0; };
/** Somebody who left once and has thought better of it. They keep their number, and their mother. */
function returner(s: State, j: number, key: number): number {
  const P = s.people, J = s.posts, need = j ? J.skill[j] - 1 : -1; for (let k = 0; k < 40; k++) {
    const p = s.anybody(COME, key, 60 + k); if (P.fate[p] !== AWAY || s.now - P.gone[p] < 300 * DAY) continue; const a = s.age(p); if (a < 20 || a > 62 || j && J.role[j] && need >= 0 && !(P.skills[p] >> need & 1)) continue;
    const home = findHome(s, 1, j ? [j] : [], j ? Math.floor(J.wage[j] * 42 / 100) : 70000, s.lot(p)); let say = 'home again', g = 0; for (const q of [P.mother[p], P.father[p]]) if (alive(s, q) && P.house[q] && !crowded(s.homes.rooms[s.houses.home[P.house[q]]], s.houses.size[P.house[q]] + 1) && !s.homes.kind[s.houses.home[P.house[q]]]) { g = P.house[q]; say = 'home again, to family'; break; }
    const aim = P.aim[p] - 1; if (aim >= 0 && (g || home) && s.now - P.gone[p] > 2 * YEAR && s.words.list[s.events.get(P.why[p], 3)] === STUDY) { P.skills[p] |= 1 << aim; P.aim[p] = 0; say += `, with ${LEARNS[aim]} behind them`; }
    // Whoever they went with is not with them.
    if (!g && !home) return 0; const was = P.partner[p]; if (was) { P.partner[p] = P.partner[was] = 0; for (const [a, b] of [[p, was], [was, p]]) { const i = slot(s, a, b); if (i >= 0) P.tKind[i] = TIE.acquaintance; } } P.fate[p] = HERE; P.rBody[p]++; if (need >= 0 && j) P.skills[p] |= 1 << need; const cash = 20000 + roll(120000, s.seed, COME, key, 11); if (!g) return land(s, [p], home, cash, false, j, say, P.why[p]);
    moveIn(s, p, g, cash, say, [P.why[p], j ? J.why[j] : 0], !j); return p;
  }
  return 0;
}
/** Somebody gets off the train and goes to people who already have a front door. */
export function moveIn(s: State, p: number, g: number, cash: number, say: string, why: number[], work = s.age(p) > 17 && s.age(p) < 63): number {
  const P = s.people; s.account[OUTSIDE] -= cash; s.join(p, g); s.houses.cash[g] += cash; const e = s.tell(KIND.arrived, [p], { spot: AT.station, n: s.houses.home[g], say, why }); P.why[p] = P.came[p] = e; P.gone[p] = 0; let d = dayOf(P.born[p]) + (s.age(p) + 1) * 365; if (d * DAY + hm(8) <= s.now) d += 365; s.diary.add(d * DAY + hm(8), BODY, WAKE.review, p, 0, P.rBody[p], p);
  if (work) { s.look(p, true); P.want[p] = WANT.work; } for (const q of s.members(g)) if (q !== p) { const i = slot(s, q, p); if (i < 0) both(s, p, q, TIE.housemate, 60, 60); remember(s, q, e, 55, p); } replan(s, g, s.now); return e;
}
/** The month's empty houses draw a few people who were only passing. Fewer when there is no work to be had. */
export function drift(s: State): void {
  const B = s.homes; let empty = 0, all = 0; for (let h = 1; h <= B.n; h++) if (!B.kind[h]) { all++; if (!B.house[h]) empty++; }
  const m = Math.floor(s.now / DAY), slack = s.seekers.length * 1000 / Math.max(1, s.houses.n ? all : 1), room = empty * 1000 / Math.max(1, all) - 14 - Math.max(0, slack - 100) / 6 + Math.trunc(region(s) / 9), n = Math.max(0, Math.min(5, Math.floor(room / 9) + (roll(100, s.seed, COME, m, 71) < 45 ? 1 : 0)));
  for (let k = 0; k < n; k++) s.diary.add((m + 1 + roll(27, s.seed, COME, m, k + 80)) * DAY + hm(9) + roll(600, s.seed, COME, m, k + 90), HEART, WAKE.arrive, m * 8 + k, 0);
  // Nobody digs while there are boards to take down.
  let going = 0; for (let h = 1; h <= B.n; h++) if (B.kind[h] === BUILDING) going += 2; else if (B.kind[h] === BOARDED) going++; going >>= 1; build(s, (empty + going) * 1000 / Math.max(1, all), m);
}
/** When nothing is standing empty, somebody puts up a few more. A house on a street that already has some. */
function build(s: State, empty: number, m: number): void {
  const mood = region(s); if (empty > 50 + mood / 6 || !chance(Math.max(0, (empty < 35 ? 45 : 16) + Math.trunc(mood / 3)), 100, s.seed, BUILD, m)) return; const B = s.homes, n = 1 + roll(3, s.seed, BUILD, m, 1); let like = 0; for (let k = 0; k < 30 && !like; k++) { const h = 1 + still(B.n, s.seed, BUILD, m, k + 2); if (!B.kind[h]) like = h; } if (!like) return;
  const road = s.words.list[B.name[like]].replace(/^\d+ /, ''); if (road === s.words.list[B.name[like]]) return;
  const up: number[] = []; for (let k = 0; k < n; k++) { const h = B.add(); up.push(h); B.lot[h] = s.luck(BUILD, m, k); B.kind[h] = BUILDING; B.spot[h] = B.spot[like]; B.rooms[h] = 2 + roll(3, s.seed, BUILD, m, k, 3); B.rent[h] = Math.round((B.rent[like] + (B.rooms[h] - B.rooms[like]) * 11000) * 106 / 100); B.day[h] = 1 + roll(28, s.seed, BUILD, m, k, 4); B.minute[h] = hm(8) + roll(540, s.seed, BUILD, m, k, 5); B.name[h] = s.words.id(`${97 + roll(60, s.seed, BUILD, m, k, 6)} ${road}`); B.owner[h] = chance(50, 100, s.seed, BUILD, m, k, 7) ? B.owner[like] : 0; B.empty[h] = s.now; }
  putUp(s, up, road, m);
}
export const arrives = (s: State, key: number): void => { newcomer(s, 0, 9000000 + key); };
