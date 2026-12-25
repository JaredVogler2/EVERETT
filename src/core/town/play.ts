// Somewhere to play. Nobody is told to build one. Now and then somebody who has
// a little put by, and a reason of their own, pays for swings on a piece of
// ground that had nothing on it. Children who live near enough go there. Some
// of them remember it, and are the ones who turn up with paint when the chains
// have rusted.
import { DAY, dayOf, dayOfYear, YEAR } from '../clock.ts';
import { chance, roll, word } from '../dice.ts';
import { AT, HEART, hm, KIND, SKILL, WAKE, weekday, WEEKDAYS_ONLY } from './codes.ts';
import { dayFor } from './cross.ts';
import { holiday, term } from './day.ts';
import type { Day } from './day.ts';
import { COLORS, FEATURE, LOT, LOTS, TREES, USE } from './lots.ts';
import { FIRST } from './names.ts';
import { gapAt, R_CARE, R_HOME, R_HOURS, rowAt, SCHOOL_OUT } from './plan.ts';
import { homeSpot } from './roof.ts';
import { MEMORIES_EACH, TIES_EACH, WARMTH } from './state.ts';
import type { State } from './state.ts';
import { news } from './talk.ts';
import { feel, meet, remember, slot } from './ties.ts';
import { STATION_SIDE, walk, YARD_SIDE } from './travel.ts';
import { added, fixer, line, LINE, pays, useAt, wall } from './walls.ts';
import { region } from './work.ts';

const GROUNDS = [LOT.playSquare, LOT.playRise, LOT.playMarsh, LOT.playDepot];
const IDEA = word('somewhere to play'), GOES = word('the swings'), TREAT = word('home by the swings'), NOON = word('an afternoon there'), GREW = word('went back');
/** Nobody under ten walks further than this for a swing, or anybody over. */
const FAR = 17, DAWN = 239, WHOLE = 620000;

/** Which of them were there on the morning of day `d`. */
export function grounds(s: State, d: number): number[] { const out: number[] = []; for (const l of GROUNDS) if (s.places[l] && useAt(s, l, d * DAY + DAWN) === USE.used) out.push(l); return out; }
/** The nearest to a front door, or 0. */
function near(day: Day, s: State, from: number): number { let best = 0, w = FAR + 1; for (const l of day.play(s)) { const at = LOTS[l].spot; if (YARD_SIDE[from] || STATION_SIDE[from] !== STATION_SIDE[at]) continue; const m = walk(from, at); if (m < w) { w = m; best = l; } } return best; }

export interface Outing { lot: number; /** When they get there and when they leave, in minutes of the day. */ a: number; z: number; /** Whoever takes them, or 0. */ by: number; /** Straight from school. */ school: boolean }
/** Whether whoever minds the small ones of a house has the time today, and the patience, to stand about while they go up and down. Asked for the grown-up and for each of the children, and always answered the same. */
export function treat(s: State, day: Day, care: number, d: number): Outing | null {
  if (!day.play(s).length) return null; const D = s.days, known = d * DAY + DAWN, r = rowAt(s, care, known), home = r ? D.get(r, R_HOME) : 0; if (!home) return null; const from = s.homes.spot[home], lot = near(day, s, from); if (!lot) return null;
  const school = term(d), hours = D.get(r, R_HOURS), days = hours >>> 23 & 127, y = rowAt(s, care, known - DAY), yh = y ? D.get(y, R_HOURS) : 0; if (roll(100, s.seed, TREAT, s.lot(care), d) >= (school ? 34 : 46)) return null;
  if (days >> weekday(d) & 1 && !(holiday(d) && days === WEEKDAYS_ONLY) || (yh >>> 11 & 4095) >= DAY && yh >>> 23 >> (weekday(d) + 6) % 7 & 1 || day.find(care, 0) >= 0 || day.last?.slept(s, care, from, r)) return null;
  const a = school ? SCHOOL_OUT + 4 + walk(AT.school, LOTS[lot].spot) : hm(10, 5) + roll(40, s.seed, TREAT, s.lot(care), d, 1), z = a + 35 + roll(35, s.seed, TREAT, s.lot(care), d, 2); if (school && !day.near(from, AT.school)) return null;
  if (!school) { const c = D.get(r, R_CARE), born = c ? s.people.born[c] : 0; if (!c || born + 3 * YEAR > d * DAY || born + 10 * YEAR <= d * DAY) return null; }
  for (const m of [a - 60, SCHOOL_OUT, a, z]) if (gapAt(s, care, d * DAY + m, known)) return null; return { lot, a, z, by: care, school };
}
/** Where one child is going to play today, and when. `age` is how old they are, `from` their own front door. */
export function outing(s: State, day: Day, p: number, d: number, age: number, from: number, care: number, known: number): Outing | null {
  if (age < 3 || age > 12 || !day.play(s).length) return null; const school = term(d); if (gapAt(s, p, d * DAY + (school ? hm(9) : hm(10, 30)), known) || gapAt(s, p, d * DAY + hm(16), known)) return null;
  if (age < 10) { const o = care ? treat(s, day, care, d) : null; return o && (school || !gapAt(s, p, d * DAY + o.a, known)) ? o : null; }
  const lot = near(day, s, from); if (!lot || roll(100, s.seed, GOES, s.lot(p), d) >= (school ? 30 : 42) || school && !day.near(from, AT.school)) return null;
  const a = school ? SCHOOL_OUT + 4 + walk(AT.school, LOTS[lot].spot) : hm(10) + roll(50, s.seed, GOES, s.lot(p), d, 1); return { lot, a, z: a + 45 + roll(50, s.seed, GOES, s.lot(p), d, 2), by: 0, school };
}

// ---- how one comes to be there
/** The one thing somebody has in mind that would make them do it. */
function reason(s: State, p: number): number {
  const P = s.people, E = s.events; let best = 0, top = 0; for (let i = p * MEMORIES_EACH, z = i + MEMORIES_EACH; i < z; i++) {
    const e = P.mEvent[i]; if (!e) continue; const k = s.kindOf(e), at = E.get(e, 4), who = E.get(e, 1) >>> 16 & 255 ? s.cast.get(at, 0) : 0, young = who > 0 && E.get(e, 0) - P.born[who] < 14 * YEAR;
    const v = k === KIND.played ? 9 : k === KIND.ill && young && who !== p ? 8 : k === KIND.died ? (young ? 9 : 5) : k === KIND.gave && P.mTone[i] > 0 && who !== p ? 7 : k === KIND.missed && young ? 6 : k === KIND.met && P.mTone[i] > 20 ? 6 : 0; if (v > top || v === top && v && e > best) { top = v; best = e; }
  } return best;
}
/** The first of the month, for all four pieces of ground. */
export function greens(s: State, m: number): void {
  let there = 0; for (const [i, l] of GROUNDS.entries()) {
    const w = wall(s, l); if (w.use === USE.used || w.use === USE.building) there++; if (w.use !== USE.used) continue;
    // One afternoon in the next few weeks that somebody will still be able to tell you about.
    if (chance(dayOfYear(s.now) > 330 || dayOfYear(s.now) < 45 ? 8 : 32, 100, s.seed, NOON, i, m)) { const d = dayOf(s.now) + 1 + roll(27, s.seed, NOON, i, m, 1); s.diary.add(d * DAY + (term(d) ? hm(15, 38) : hm(10, 52)), HEART, WAKE.play, l, AFTERNOON); }
    if (w.cond < 3900 && chance(24, 100, s.seed, GREW, i, m)) s.diary.add(s.saturday(s.now + (3 + roll(20, s.seed, GREW, i, m, 1)) * DAY, i), HEART, WAKE.play, l, REPAIRS);
  }
  const P = s.people, H = s.houses; for (let k = 0; k < 5; k++) {
    const p = s.anybody(IDEA, m, k); if (p < 64 || !s.here(p) || s.age(p) < 27 || s.age(p) > 82 || s.temperOf(p, WARMTH) < 6 || P.ill[p] > s.now) continue; const h = P.house[p]; if (!h || YARD_SIDE[homeSpot(s, h)] || H.cash[h] < 900000 + 90000 * H.size[h] || H.owed[h]) continue;
    const why = reason(s, p); if (!why || !chance(4 + s.temperOf(p, WARMTH), 100 + 130 * there, s.seed, IDEA, s.lot(p), m)) continue;
    // The nearest ground to them that has nothing on it.
    let to = 0, least = 1e9; const from = homeSpot(s, h); for (const l of GROUNDS) { const at = LOTS[l].spot; if (wall(s, l).use < USE.building || wall(s, l).use === USE.building || STATION_SIDE[from] !== STATION_SIDE[at]) continue; const n = walk(from, at); if (n < least) { least = n; to = l; } } if (!to) continue;
    s.diary.add(s.daytime(dayOf(s.now) + 2 + roll(24, s.seed, IDEA, s.lot(p), m, 1), s.lot(p), to), HEART, WAKE.play, to, p * 8 + GIFT, why); return;
  }
}
const GIFT = 1, DONE = 2, AFTERNOON = 3, REPAIRS = 4;
/** The wake-up. */
export function playground(s: State, lot: number, arg: number, rev: number): void { const what = arg & 7; if (what === GIFT) gives(s, lot, arg >> 3, rev); else if (what === DONE) done(s, lot, arg >> 3, rev); else if (what === AFTERNOON) afternoon(s, lot); else if (what === REPAIRS) again(s, lot); }

/** The money. Most of it is theirs, and the rest is a tin that goes round the people they know. */
function gives(s: State, lot: number, p: number, why: number): void {
  const P = s.people, H = s.houses, h = P.house[p], use = wall(s, lot).use; if (!s.here(p) || !h || use !== USE.never && use !== USE.gone || H.cash[h] < 700000 + 60000 * H.size[h]) return; const by = fixer(s, h, LOTS[lot].spot, lot); if (!by) return;
  const tin: number[] = []; let got = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i], g = q && s.here(q) ? P.house[q] : 0; if (!g || g === h || P.tWarm[i] < 50 || s.age(q) < 18 || H.owed[g] || H.cash[g] < 330000 || tin.some(x => P.house[x] === g)) continue; const c = 6000 + roll(9, s.seed, IDEA, s.lot(q), lot, 2) * 2000; H.cash[g] -= c; got += c; tin.push(q); }
  // What they had in mind, and how there comes to be money in that house: their own work, and whoever they share it with.
  const with_ = P.partner[p], two = with_ && P.house[with_] === h ? [P.pair[p], s.lives(with_)] : [];
  H.cash[h] += got; pays(s, h, by, WHOLE); const e = s.tell(KIND.gave, [p, ...tin.slice(0, 4)], { spot: LOTS[lot].spot, n: WHOLE, say: `toward somewhere to play, on ${LOTS[lot].name}`, why: [why, s.lives(p), ...two, wall(s, lot).useBy] });
  line(s, lot, LINE.use, USE.building, e); remember(s, p, e, 52, 0); for (const q of tin) { feel(s, q, p, 3, 3); feel(s, p, q, 2, 3); } s.diary.add(s.saturday(s.now + (45 + roll(60, s.seed, IDEA, s.lot(p), lot, 3)) * DAY, s.lot(p)) + 4 * 60, HEART, WAKE.play, lot, by * 8 + DONE, e);
}
const RULES = ['ONE AT A TIME ON THE LONG SWING', 'NOBODY OVER TWELVE. THIS MEANS YOU', 'PLEASE TAKE YOUR SHOES HOME', 'KEEP TO THE LEFT GOING UP'] as const;
function done(s: State, lot: number, by: number, e0: number): void {
  const P = s.people, p = s.cast.get(s.events.get(e0, 4), 0), k = roll(3, s.seed, IDEA, s.lot(p), lot, 4), tree = roll(TREES.length, s.seed, IDEA, s.lot(p), lot, 5), why = s.causes.get(s.events.get(e0, 5), 0), dead = s.kindOf(why) === KIND.died ? s.cast.get(s.events.get(why, 4), 0) : 0;
  const what = ['two swings, and the ribs of a shrimp boat to climb on', 'three swings, and a rowing boat set in the sand', 'two swings, one of them long, and a boat’s ribs'][k], e = s.tell(KIND.built, [by, p].filter((q, i, l) => s.here(q) && l.indexOf(q) === i), { spot: LOTS[lot].spot, n: -lot, say: `${what}, and ${TREES[tree]} that will be shade one day`, why: [e0] });
  line(s, lot, LINE.use, USE.used, e); line(s, lot, LINE.owner, p, e); line(s, lot, LINE.add, added(FEATURE.swings, k === 1 ? 3 : 2), e); line(s, lot, LINE.add, added(k === 1 ? FEATURE.boat : FEATURE.ribs), e); line(s, lot, LINE.add, added(FEATURE.tree, tree), e); line(s, lot, LINE.paint, roll(COLORS.length, s.seed, IDEA, s.lot(by), lot, 6), e);
  line(s, lot, LINE.sign, s.words.id(dead ? `FOR ${FIRST[P.first[dead]].toUpperCase()}` : RULES[roll(RULES.length, s.seed, IDEA, s.lot(p), lot, 7)]), e); if (s.here(p)) { remember(s, p, e, 66, by); news(s, e, p, 'paid for the swings', 5, [p]); }
}

// ---- who goes, and what comes of it
const SAYS = ['captain, and nobody would be the fish', 'two to a swing', 'a tooth, and then the whole of the sand gone through for it', 'who could jump off furthest', 'it rained, and nobody went in', 'the long swing, by turns, with a count of twenty', 'they were called for twice', 'pirates, until somebody’s aunt was one'] as const;
/** What somebody has kept of a place they played in, if they have. */
const kept = (s: State, p: number, lot: number): number => { const P = s.people; for (let i = p * MEMORIES_EACH, z = i + MEMORIES_EACH; i < z; i++) { const e = P.mEvent[i]; if (e && s.kindOf(e) === KIND.played && s.events.get(e, 2) === -lot) return e; } return 0; };
function afternoon(s: State, lot: number): void {
  const P = s.people, d = dayOf(s.now), m = s.now - d * DAY, day = dayFor(s, d), known = d * DAY + DAWN, l: number[] = [], w = wall(s, lot); if (w.use !== USE.used) return;
  for (let p = 1; p <= P.n; p++) { if (!s.here(p) || s.age(p) > 12 || s.age(p) < 3) continue; const r = rowAt(s, p, known), home = r ? s.days.get(r, R_HOME) : 0; if (!home) continue; const o = outing(s, day, p, d, s.age(p), s.homes.spot[home], s.days.get(r, R_CARE), known); if (o && o.lot === lot && o.a <= m && o.z > m) l.push(p); } if (l.length < 2) return;
  // Somebody whose mother had the same swing.
  let from = 0; for (const p of l) if (!from) for (const q of [P.mother[p], P.father[p]]) if (q && !from) { from = kept(s, q, lot); if (from) l.sort((a, b) => (a === p ? -1 : b === p ? 1 : 0)); }
  const e = s.tell(KIND.played, l.slice(0, 5), { spot: LOTS[lot].spot, n: -lot, say: from ? 'on the swing that was always their mother’s, or their father’s' : SAYS[roll(SAYS.length, s.seed, NOON, lot, d)], why: [w.useBy, from] });
  for (const [i, p] of l.entries()) { const q = l[(i + 1) % l.length]; if (s.age(p) > 4 && !kept(s, p, lot)) remember(s, p, e, 58 + roll(16, s.seed, NOON, s.lot(p), lot, 1), q); if (slot(s, p, q) < 0) { if (Math.abs(P.born[p] - P.born[q]) < 4 * YEAR && chance(38, 100, s.seed, NOON, s.lot(p), s.lot(q), d)) meet(s, p, q, d, e); } else { feel(s, p, q, 1, 4); feel(s, q, p, 1, 4); } }
}
/** The chains have gone. Whoever used to go there does something about it, or nobody does and the county sends a truck. */
function again(s: State, lot: number): void {
  const P = s.people, w = wall(s, lot), l: number[] = []; if (w.use !== USE.used || w.cond >= 3900) return; const owner = w.owner, use = w.useBy, worn = w.condBy, cond = w.cond;
  for (let p = 1; p <= P.n && l.length < 40; p++) if (s.here(p) && !s.stays(p) && s.age(p) > 17 && s.age(p) < 70 && P.limit[p] < 2 && P.ill[p] <= s.now && !YARD_SIDE[s.spotOf(p)] && kept(s, p, lot)) l.push(p);
  l.sort((a, b) => (P.skills[b] >> SKILL.build & 1) - (P.skills[a] >> SKILL.build & 1) || s.temperOf(b, WARMTH) - s.temperOf(a, WARMTH) || a - b); const who = l.slice(0, 3); if (!who.length && owner > 0 && s.here(owner) && s.age(owner) < 76) who.push(owner);
  if (who.length && s.temperOf(who[0], WARMTH) > 2) { const e = s.tell(KIND.mended, who, { spot: LOTS[lot].spot, n: -lot, say: ['new chains, and the seats sanded', 'the swings painted, and one of them hung again', 'the ribs scraped, and a plank put back'][roll(3, s.seed, GREW, lot, dayOf(s.now))], why: [...who.map(p => kept(s, p, lot)), use, worn] }); line(s, lot, LINE.mend, 7800, e); line(s, lot, LINE.paint, roll(COLORS.length, s.seed, GREW, lot, dayOf(s.now), 2), e); for (const p of who) { remember(s, p, e, 44, 0); for (const q of who) if (q !== p) feel(s, p, q, 2, 4); } return; }
  if (cond > 1700 || region(s) > 60) return; const e = s.tell(KIND.shut, [], { spot: LOTS[lot].spot, n: -lot, say: 'the swings taken down, before somebody came off one', why: [worn, use] }); line(s, lot, LINE.use, USE.gone, e); for (const f of [FEATURE.ribs, FEATURE.boat]) line(s, lot, LINE.gone, added(f), e); for (const n of [2, 3]) line(s, lot, LINE.gone, added(FEATURE.swings, n), e);
}
