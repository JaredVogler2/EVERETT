// What the walls remember. Every building, road and boat in Bellwether has a
// short list of lines: who had it, who painted it, what was put up and what
// came down, each with the event that did it. How a place looks on any day is
// that list played from the beginning, less the weather and the years. Nobody
// writes down a condition that somebody's work, somebody's money or a storm did
// not leave behind.
import { castId } from '../cast.ts';
import { DAY, dayOf, START, YEAR } from '../clock.ts';
import { chance, roll, still, word } from '../dice.ts';
import { storm, weekNo } from '../works/outside.ts';
import { AT, FIRM, HEART, HERE, KIND, MONEY, SKILL, TIE, WAKE } from './codes.ts';
import { COLOR_SAYS, COLORS, FEATURE, HOMES, KEPT, LOT, LOTS, street, TREES, USE } from './lots.ts';
import { FIRST, LAST } from './names.ts';
import { adults, COT, homeSpot } from './roof.ts';
import { OUTSIDE, PRIDE, TIES_EACH, WARMTH } from './state.ts';
import type { State } from './state.ts';
import { news } from './talk.ts';
import { begun, between, feel, remember, slot } from './ties.ts';
import { BOATS, BRIDGE, CALL, STATION_SIDE, wayOver, YARD_SIDE } from './travel.ts';
import { region } from './work.ts';

/** What a line can say. */
export const LINE = { use: 1, owner: 2, in: 3, out: 4, who: 5, paint: 6, mend: 7, sign: 8, add: 9, gone: 10, harm: 11, bays: 12, trade: 13 } as const;
/** Boarded up, and not to be had until somebody takes the boards off. Kept where a cot at the hall is kept, with what is not anybody's to rent. */
export const BOARDED = 2, BUILDING = 3;
const FIX = word('who can fix it'), LOOK = word('a look at the roof'), GALE = word('what the wind took'), HUE = word('which paint'), NEW = word('first morning'), DEAR = word('a bench'), PLANT = word('a tree'), DUG = word('footings');

export const head = (s: State, place: number): number => place > HOMES ? s.homes.wall[place - HOMES] : s.places[place];
/** Writes one more line about a place. */
export function line(s: State, place: number, what: number, value: number, e: number): void {
  const L = s.walls, was = head(s, place), i = L.add(); L.set(i, 0, was); L.set(i, 1, place); L.set(i, 2, what); L.set(i, 3, value); L.set(i, 4, e); L.set(i, 5, e ? s.now : START); if (place > HOMES) s.homes.wall[place - HOMES] = i; else s.places[place] = i;
}
/** The same for something that has always been one thing and is now another. The first time, how it was goes in ahead of it. */
export function change(s: State, place: number, what: number, was: number, now: number, e: number): void {
  let known = false; for (let i = head(s, place); i && !known; i = s.walls.get(i, 0)) known = s.walls.get(i, 2) === what; if (!known) line(s, place, what, was, 0); line(s, place, what, now, e);
}

/** A place as it was at one minute. The numbers ending in By are events, and 0 is how it already was on the first morning. */
export interface Wall {
  use: number; useAt: number; useBy: number; owner: number; ownerBy: number; who: number; whoBy: number;
  /** Thousandths of a point, 0 to 9000, and the last thing to raise or lower it by more than weather. */
  cond: number; condBy: number;
  /** When somebody last saw to it, with a hammer or a brush. Before the first morning, as long ago as it looks. */
  careAt: number; careBy: number;
  color: number; paintAt: number; paintBy: number; sign: number; signBy: number;
  /** How many bays were open at the works, and 8 more with a night shift on. What was sold in a shop, counted from 1. */
  bays: number; trade: number;
  /** What has been added and is still there: what, and the event, in pairs. */
  adds: number; add: Int32Array;
}
export const blankWall = (): Wall => ({ use: 0, useAt: 0, useBy: 0, owner: -1, ownerBy: 0, who: 0, whoBy: 0, cond: 0, condBy: 0, careAt: 0, careBy: 0, color: -1, paintAt: 0, paintBy: 0, sign: 0, signBy: 0, bays: 0, trade: 0, adds: 0, add: new Int32Array(48) });
const HERE_NOW = blankWall(), CHAIN = new Int32Array(1024);
/** Thousandths of a point a year, by what it is being used for. An empty house goes faster than one with people in it. */
export function wears(s: State, place: number, use: number): number {
  if (use >= USE.building) return 0; const wet = place > HOMES ? street(s.homes.spot[place - HOMES]).wet : 100; if (use === USE.used) return place > HOMES ? Math.floor(165 * wet / 100) : LOTS[place].wear;
  return Math.floor((use === USE.boarded ? 330 : 420) * wet / 100);
}
/** How a home was on the first morning, or on the day it was finished. */
function first(s: State, home: number): number {
  const at = street(s.homes.spot[home]).at + roll(2600, s.seed, NEW, s.door(home)) + roll(2600, s.seed, NEW, s.door(home), 1) - 2600; return Math.max(700, Math.min(8800, at));
}
/** Plays the list from the beginning up to minute `t`. */
export function wall(s: State, place: number, t = s.now, w: Wall = HERE_NOW): Wall {
  const L = s.walls, B = s.homes, home = place - HOMES; let k = 0; for (let i = head(s, place); i && k < CHAIN.length; i = L.get(i, 0)) CHAIN[k++] = i;
  w.useAt = w.useBy = w.ownerBy = w.who = w.whoBy = w.condBy = w.careBy = w.paintBy = w.sign = w.signBy = w.trade = w.adds = 0; w.bays = place === LOT.works ? 3 : 0;
  if (home > 0) {
    // Whether anybody was in it to begin with is what the first line about people says, or else how it is now.
    let use: number = B.house[home] ? USE.used : USE.empty; for (let i = 0; i < k; i++) { const a = L.get(CHAIN[i], 2), v = L.get(CHAIN[i], 3); if (a === LINE.in) use = USE.empty; else if (a === LINE.out) use = USE.used; else if (a === LINE.use) use = v === USE.building ? USE.never : USE.empty; }
    const l = street(B.spot[home]).colors, own = s.door(home); w.use = use; w.owner = B.owner[home]; w.cond = first(s, home); w.color = l[roll(l.length, s.seed, NEW, own, 2)]; w.paintAt = START - (roll(9, s.seed, NEW, own, 3) + roll(8, s.seed, NEW, own, 4)) * YEAR - roll(YEAR, s.seed, NEW, own, 5);
  } else { const l = LOTS[place]; w.use = l.use; w.owner = -1; w.cond = l.at; w.color = l.color; w.paintAt = START - l.dry * YEAR; w.who = l.firm >= 0 && KEPT[l.firm] === place && place !== LOT.works ? s.chief[l.firm] : 0; }
  w.careAt = START - Math.min(40, Math.floor((9000 - w.cond) / Math.max(1, wears(s, place, USE.used)))) * YEAR;
  let at = START; const wear = (to: number): void => { if (to <= at) return; w.cond = Math.max(0, w.cond - Math.floor(wears(s, place, w.use) * (to - at) / YEAR)); at = to; };
  while (k-- > 0) {
    const i = CHAIN[k], what = L.get(i, 2), v = L.get(i, 3), e = L.get(i, 4), when = L.get(i, 5); if (when > t) continue; wear(when);
    if (what === LINE.use) { w.use = v; w.useAt = when; w.useBy = e; if (v === USE.building || v === USE.gone) w.cond = 9000; } else if (what === LINE.owner) { w.owner = v; w.ownerBy = e; } else if (what === LINE.in) { w.use = USE.used; w.useAt = when; w.useBy = w.whoBy = e; w.who = v; } else if (what === LINE.out) { w.use = USE.empty; w.useAt = when; w.useBy = e; w.who = 0; w.whoBy = e; }
    else if (what === LINE.who) { w.who = v; w.whoBy = e; } else if (what === LINE.paint) { w.color = v; w.paintAt = when; w.paintBy = e; if (e) { w.careAt = when; w.careBy = e; } } else if (what === LINE.mend) { w.cond = Math.max(w.cond, v); w.condBy = e; w.careAt = when; w.careBy = e; } else if (what === LINE.sign) { w.sign = v; w.signBy = e; }
    else if (what === LINE.harm) { w.cond = Math.max(0, w.cond - v); w.condBy = e; } else if (what === LINE.add) { if (w.adds * 2 + 1 < w.add.length) { w.add[w.adds * 2] = v; w.add[w.adds * 2 + 1] = e; w.adds++; } }
    else if (what === LINE.bays) w.bays = v; else if (what === LINE.trade) w.trade = v;
    else if (what === LINE.gone) for (let a = w.adds - 1; a >= 0; a--) if (w.add[a * 2] === v) { for (let b = a; b < w.adds - 1; b++) { w.add[b * 2] = w.add[b * 2 + 2]; w.add[b * 2 + 1] = w.add[b * 2 + 3]; } w.adds--; break; }
  }
  wear(t); return w;
}
/** Only what a lot was being used for at one minute: the last line that says so. */
export function useAt(s: State, lot: number, t: number): number {
  const L = s.walls; for (let i = s.places[lot]; i; i = L.get(i, 0)) { const a = L.get(i, 2); if (a !== LINE.use && a !== LINE.in && a !== LINE.out || L.get(i, 5) > t) continue; return a === LINE.use ? L.get(i, 3) : a === LINE.in ? USE.used : USE.empty; } return LOTS[lot].use;
}
/** Something added is what it is, and then a number: which kind of tree, or whose name. */
export const added = (feature: number, n = 0): number => feature | n << 5;
export const hasAdded = (w: Wall, feature: number): number => { for (let a = 0; a < w.adds; a++) if ((w.add[a * 2] & 31) === feature) return w.add[a * 2 + 1] || -1; return 0; };

// ---- who has it, and who is in it
/** Somebody has moved in behind this door. */
export function movedIn(s: State, home: number, e: number): void { if (s.homes.kind[home] === COT) return; line(s, HOMES + home, LINE.in, s.cast.get(s.events.get(e, 4), 0), e); }
/** The last one out. */
export function movedOut(s: State, home: number, e: number): void { if (s.homes.kind[home] !== COT) line(s, HOMES + home, LINE.out, 0, e); }
export function owns(s: State, home: number, p: number, e: number): void { const B = s.homes, was = B.owner[home]; if (was === p) return; change(s, HOMES + home, LINE.owner, was, p, e); B.owner[home] = p; }
/** Whoever keeps a place that belongs to a firm. */
export function keeps(s: State, f: number, was: number, p: number, e: number): void { const l = KEPT[f]; if (l && l !== LOT.works && was !== p) change(s, l, LINE.who, was, p, e); }
/** Somebody has been and put it right not long ago, and it shows. */
export function sound(s: State, home: number): number { if (s.homes.fit[home] < 8) return 0; const e = wall(s, HOMES + home).condBy; return s.kindOf(e) === KIND.mended ? s.lately(e, 1100) : 0; }
/** The last few front doors somebody moved in behind, latest first. When there is nowhere to be had, it is because of them. */
function lastToGo(s: State): number[] { const R = s.filled, l: number[] = []; for (let i = 2; i < R.length; i += 2) if (s.lately(R[i], 200)) l.push(R[i]); return l.sort((a, b) => b - a).slice(0, 3); }
/** New houses, on a street that already has some. For the first few months they are string and a hole in the ground. */
export function putUp(s: State, homes: readonly number[], road: string, m: number): void {
  const B = s.homes, h0 = homes[0], o = B.owner[h0], e = s.tell(KIND.started, o && s.here(o) ? [o] : [], { spot: B.spot[h0], n: h0, say: `digging, for ${['', 'a house', 'two houses', 'three houses', 'four houses'][homes.length]} on ${road}`, why: lastToGo(s) }); for (const h of homes) { line(s, HOMES + h, LINE.use, USE.building, e); B.free[h] = e; }
  s.diary.add(s.office(dayOf(s.now) + 110 + roll(120, s.seed, DUG, m), s.door(h0)), MONEY, WAKE.walls, HOMES + h0, VISIT.done, homes.length);
}
function finished(s: State, h0: number, n: number): void {
  const B = s.homes, o = B.owner[h0], e = s.tell(KIND.built, o && s.here(o) ? [o] : [], { spot: B.spot[h0], n: h0, say: n === 1 ? `${s.words.list[B.name[h0]]}, new` : `${n} new houses on ${s.words.list[B.name[h0]].replace(/^\d+ /, '')}`, why: [B.free[h0]] });
  for (let h = h0; h < h0 + n; h++) { line(s, HOMES + h, LINE.paint, hue(s, h, h, -1), e); line(s, HOMES + h, LINE.out, 0, e); line(s, HOMES + h, LINE.mend, 9000, e); B.kind[h] = 0; B.free[h] = e; B.empty[h] = s.now; B.fit[h] = 10; }
}
export function used(s: State, place: number, use: number, e: number): boolean { if (wall(s, place).use === use) return false; line(s, place, LINE.use, use, e); return true; }

// ---- work, and who does it
const sideOf = (spot: number): number => YARD_SIDE[spot] ? 1 : STATION_SIDE[spot] ? 2 : 0;
/** Somebody who can hold a hammer: one of the house if any of them can, then somebody they know, then whoever does odd jobs on that side. */
export function fixer(s: State, h: number, spot: number, key: number): number {
  const P = s.people, side = sideOf(spot), can = (p: number, odd = false): boolean => s.here(p) && P.house[p] > 0 && s.age(p) > 17 && s.age(p) < 71 && P.limit[p] < 2 && P.ill[p] <= s.now && ((P.skills[p] >> SKILL.build & 1) === 1 || odd && P.own[p] === 2);
  if (h) {
    const l = s.members(h); for (const p of l) if (can(p)) return p; let best = 0, top = 44; for (const p of l) if (s.age(p) > 17) for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (q && P.tWarm[i] > top && P.tKind[i] !== TIE.rival && can(q) && sideOf(homeSpot(s, P.house[q])) === side) { top = P.tWarm[i]; best = q; } } if (best) return best;
  }
  for (let k = 0; k < 90; k++) { const p = s.anybody(FIX, key, k); if (can(p, true) && (!P.post[p] || P.own[p] === 2) && sideOf(homeSpot(s, P.house[p])) === side) return p; } return 0;
}
/** Timber and paint come from out of town. The rest goes to whoever did it, unless they live there. `h` is a household, 0 the county, -1 the Astley office, which pays its own hands anyway. */
export function pays(s: State, h: number, by: number, cents: number): number {
  const H = s.houses, A = s.account, g = by ? s.people.house[by] : 0, labor = h > 0 && g !== h ? Math.floor(cents * 55 / 100) : 0, goods = Math.floor(cents * 45 / 100); if (h > 0) H.cash[h] -= goods + labor; else A[h ? FIRM.astley : OUTSIDE] -= goods;
  A[OUTSIDE] += goods; if (labor) { if (g && H.home[g]) H.cash[g] += labor; else A[OUTSIDE] += labor; } return goods + labor;
}
/** What somebody at a door needs put by before they will spend anything on it. */
const spare = (s: State, h: number): number => s.houses.cash[h] - 140000 - 90000 * s.houses.size[h];
const JOBS = [['a new roof, and the back wall', 'the floor, and most of what was under it', 'a new roof'], ['the roof', 'the porch steps, and the sills', 'the windows, all of them'], ['the gutters', 'the back step', 'the shutters']] as const;
/** What there is to be done to things that have no roof. */
const OUTDOORS: Record<string, readonly string[]> = {
  square: ['the flagstones lifted and laid again', 'new slats on the seats', 'the drain, and the hands of the clock'], fish: ['new planks', 'the legs, and the tap', 'new planks, and the hooks'], green: ['the wall', 'the path, and the steps up to it', 'the wall, where it leans'],
  rail: ['two new posts, and every hook', 'the hooks, and the long board', 'scraped, end to end'], track: ['new boards between the rails', 'the gate hung again', 'the bell, which had been stuck since the winter'], shelter: ['the roof', 'the seat', 'the timetable put back up'], lamp: ['the glass', 'the stair', 'nine panes, and the bolts'],
};
const mended = (s: State, place: number, cond: number): string => { const l = OUTDOORS[LOTS[place].id]; return l ? l[roll(l.length, s.seed, FIX, place, dayOf(s.now))] : job(s, cond, place); };
const job = (s: State, cond: number, key: number): string => { const l = JOBS[cond < 2400 ? 0 : cond < 4400 ? 1 : 2]; return l[roll(l.length, s.seed, FIX, key, dayOf(s.now))]; };
/** What a visit from the diary is about. The first few are about a place, the rest about a person. */
export const VISIT = { mend: 1, paint: 2, board: 3, unboard: 4, porch: 5, county: 6, road: 7, boat: 8, done: 9, stow: 10, shop: 11, bench: 16, ramp: 17, tree: 18 } as const;
const visit = (s: State, place: number, what: number, days: number, k = 0): void => { const key = (place > HOMES ? HOMES + s.door(place - HOMES) : place) * 32 + what; s.diary.add(s.office(dayOf(s.now) + 1 + roll(days, s.seed, LOOK, key, dayOf(s.now), k), key), MONEY, WAKE.walls, place, what); };

/** The first of the month. A twelfth of the front doors are looked at, by whoever has to live behind them or pay for them. */
export function upkeep(s: State, m: number): void {
  const B = s.homes, mood = region(s); let empty = 0, all = 0; for (let h = 1; h <= B.n; h++) if (B.kind[h] !== COT) { all++; if (!B.house[h] && !B.kind[h]) empty++; } const tight = empty * 1000 < all * 46;
  for (let home = 1 + m % 12; home <= B.n; home += 12) if (B.kind[home] !== COT) lookAt(s, home, Math.floor(m / 12), mood, tight);
  if (m % 3 === 1) council(s, m, mood); if (m % 12 === 1) boats(s); if (m % 12 === 7) hollow(s, m); premises(s, m);
}
/** Shops, sheds and yards, one a month or so. What is done about the roof is up to whoever has the place: some of them are up there themselves on a Sunday, and some would sooner not hear about it. */
const LETS_GO = [4300, 3300, 4700, 2700, 2300, 0];
function premises(s: State, m: number): void {
  const J = s.posts, n = new Int32Array(KEPT.length), e = new Int32Array(KEPT.length); for (let j = 1; j <= J.n; j++) { const f = J.firm[j], p = J.who[j]; if (p && s.people.post[p] === j) { n[f]++; if (s.people.got[p] > e[f]) e[f] = s.people.got[p]; } }
  for (let f = 1; f < KEPT.length; f++) { const l = KEPT[f]; if (!l) continue; if (n[f]) { if (wall(s, l).use !== USE.used) line(s, l, LINE.use, USE.used, f === FIRM.kitchen ? s.tell(KIND.started, [], { spot: AT.kitchen, n: -l, say: 'the union kitchen has its lights on again', why: [e[f], s.worksWhy] }) : e[f]); } else { let last = 0; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && J.why[j] > last) last = J.why[j]; used(s, l, USE.empty, last); } }
  for (let i = 1 + m % 12; i < LOTS.length; i += 12) { const l = LOTS[i], w = wall(s, i); if (l.kind !== 'shop' && l.kind !== 'works' || w.use !== USE.used) continue; const least = l.kind === 'works' ? LETS_GO[s.owned] : 3900; if (w.cond < least || l.color >= 0 && l.kind === 'shop' && s.now - w.paintAt > 11 * YEAR) visit(s, i, VISIT.shop, 40, m); }
}
function lookAt(s: State, home: number, y: number, mood: number, tight: boolean): void {
  const B = s.homes, P = s.people, place = HOMES + home, w = wall(s, place), h = B.house[home], o = B.owner[home], c = w.cond, at = s.now, key = s.door(home), idle = B.empty[home] ? at - B.empty[home] : 0; B.fit[home] = 1 + Math.floor(c / 1000);
  if (B.kind[home] === BOARDED) { if (tight && chance(40, 100, s.seed, LOOK, key, y)) visit(s, place, VISIT.unboard, 25); return; }
  // Nobody has wanted it at that. It is let for less, until somebody does.
  if (!h && idle > 150 * DAY && B.rent[home] > 45000) { B.rent[home] -= Math.floor(B.rent[home] * 11 / 100); B.free[home] = s.tell(KIND.nobody, o && s.here(o) ? [o] : [], { spot: B.spot[home], n: home, say: 'nobody has taken it, so the rent comes down', why: [B.free[home]] }); }
  if (!h) { if (idle > 700 * DAY && c < 3300 && !tight && chance(45, 100, s.seed, LOOK, key, y, 1)) visit(s, place, VISIT.board, 25); else if (idle > 90 * DAY && c < 3000 && chance(mood > 0 ? 30 : 12, 100, s.seed, LOOK, key, y, 2)) visit(s, place, VISIT.mend, 25); return; }
  const lives = o > 0 && s.here(o) && P.house[o] === h, who = lives ? o : adults(s, h)[0] ?? 0, proud = who ? s.temperOf(who, PRIDE) : 0, dry = at - w.paintAt; if (!who) return;
  if (lives) { if (c < 3200 + proud * 240 && spare(s, h) > 40000) visit(s, place, VISIT.mend, 25); else if (dry > (16 - (proud >> 1)) * YEAR && spare(s, h) > 90000) visit(s, place, VISIT.paint, 25); else if (c > 3000 && spare(s, h) > 420000 && s.houses.size[h] > 1 && !hasAdded(w, FEATURE.porch) && street(B.spot[home]).earth && chance(9, 100, s.seed, LOOK, key, y, 3)) visit(s, place, VISIT.porch, 25); return; }
  // Somebody else's roof. It is looked at when it comes in, if the rent does.
  if (c < (o === castId('corvin') ? 2800 : 3200) && !s.houses.owed[h] && chance(o ? 45 : mood > -50 ? 38 : 14, 100, s.seed, LOOK, key, y, 4)) visit(s, place, VISIT.mend, 25);
  else if (proud > 5 && dry > (17 - proud) * YEAR && s.now - s.events.get(s.houses.why[h], 0) > 2 * YEAR && spare(s, h) > 60000) visit(s, place, VISIT.paint, 25);
  // It comes in, and nobody has been.
  if (c < 1300 && o && s.here(o)) { feel(s, who, o, -3, -4, 6); if (chance(35, 100, s.seed, LOOK, key, y, 5)) s.diary.add(s.saturday(at + (10 + roll(60, s.seed, LOOK, key, y, 6)) * DAY, s.lot(s.houses.head[h])), HEART, WAKE.home, s.houses.head[h], DRY, P.rHeart[s.houses.head[h]]); }
}
/** Looking for somewhere the rain does not come in. One of the errands in life.ts. */
export const DRY = 7;
const cost = (c: number): number => Math.floor((8600 - c) * 48);
/** Whoever pays for a home: the household in it, the household of whoever owns it, the Astley office, or the county. `tenant` when it is the people living there and it is not theirs. */
function payer(s: State, home: number, tenant: boolean): number {
  const P = s.people, h = s.homes.house[home], o = s.homes.owner[home]; if (tenant) return h; if (!o || !s.here(o) || !P.house[o]) return 0; if (P.post[o] && s.posts.firm[P.post[o]] === FIRM.astley && s.chief[FIRM.astley] === o) return -1; return P.house[o];
}
/** One of the hands somebody already pays by the month. */
function onWages(s: State, f: number, key: number): number { const J = s.posts, l: number[] = []; for (let j = 1; j <= J.n; j++) if (J.firm[j] === f && J.who[j] && J.since[j] <= s.now && J.skill[j] === SKILL.build + 1 && s.people.ill[J.who[j]] <= s.now) l.push(J.who[j]); return l.length ? l[roll(l.length, s.seed, FIX, key, dayOf(s.now), 7)] : 0; }
const hue = (s: State, home: number, who: number, was: number): number => { const l = street(s.homes.spot[home]).colors, i = roll(l.length, s.seed, HUE, s.lot(who), s.door(home)); return l[i] === was && chance(60, 100, s.seed, HUE, s.lot(who), s.door(home), 1) ? l[(i + 1) % l.length] : l[i]; };

/** The wake-up. Somebody has come about the roof, the road, the bench or the tree. */
export function calls(s: State, who: number, what: number, rev: number): void {
  if (what === VISIT.bench) { bench(s, who, rev); return; } if (what === VISIT.done) { finished(s, who - HOMES, rev); return; } if (what === VISIT.ramp) { ramp(s, who); return; } if (what === VISIT.tree) { tree(s, who); return; } if (what === VISIT.county || what === VISIT.road) { county(s, who, what); return; } if (what === VISIT.boat) { hauled(s, who); return; } if (what === VISIT.stow) { stowed(s); return; } if (what === VISIT.shop) { minded(s, who); return; }
  const home = who - HOMES, B = s.homes, spot = B.spot[home], P = s.people, w = wall(s, who), c = w.cond, h = B.house[home], o = B.owner[home], lives = o > 0 && h > 0 && P.house[o] === h, key = s.door(home);
  if (what === VISIT.board) { if (h || B.kind[home]) return; const e = s.tell(KIND.shut, o && s.here(o) ? [o] : [], { spot, n: home, say: 'boarded up', why: [B.free[home], w.condBy] }); line(s, who, LINE.use, USE.boarded, e); B.kind[home] = BOARDED; return; }
  if (what === VISIT.unboard && B.kind[home] !== BOARDED || what === VISIT.paint && !h) return;
  const tenant = what === VISIT.paint && !lives, from = payer(s, home, tenant), named = tenant ? adults(s, h).reduce((a, p) => !a || s.temperOf(p, PRIDE) > s.temperOf(a, PRIDE) ? p : a, 0) : o && s.here(o) ? o : 0, by = from > 0 ? fixer(s, from, spot, key) : onWages(s, from ? FIRM.astley : FIRM.county, key);
  if (what === VISIT.porch) { if (!lives || !by || spare(s, h) < 420000 || hasAdded(w, FEATURE.porch)) return; pays(s, h, by, 360000); const e = s.tell(KIND.built, by === o ? [o] : [o, by], { spot, n: home, say: 'a porch, with room for a bed on it', why: [w.ownerBy, P.got[o]] }); line(s, who, LINE.add, added(FEATURE.porch), e); line(s, who, LINE.mend, Math.min(9000, c + 900), e); if (by !== o) feel(s, o, by, 2, 3); return; }
  // As much of it as there is money for. The rest is next year.
  const mending = what !== VISIT.paint, can = from > 0 ? Math.floor(spare(s, from) * (lives ? 7 : 5) / 10) : from < 0 ? s.account[FIRM.astley] : 1e9, to = Math.min(lives || !from ? 8600 : 7400, c + Math.floor(can / 48)), fresh = 46000 + 9000 * B.rooms[home], paint = !mending || w.paintAt < s.now - 9 * YEAR && can > (to - c) * 48 + fresh, bill = (mending ? (to - c) * 48 : 0) + (paint ? fresh : 0);
  if (mending && to < c + 500 || from > 0 && s.houses.cash[from] < bill + 40000 || from < 0 && can < bill) return; pays(s, from, by, bill); const color = paint ? hue(s, home, named || by || home, w.color) : -1, done = mending ? job(s, to - c > 3600 ? 0 : c > 4400 ? c : 3000, key) : '', say = paint ? `${done ? `${done}, and ` : ''}painted ${COLOR_SAYS[COLORS[color]]}` : done;
  const e = s.tell(KIND.mended, [named, by].filter((p, i, l) => p && l.indexOf(p) === i), { spot, n: home, say, why: [w.condBy, w.useBy, w.ownerBy, named ? s.lives(named) : 0, ...(what === VISIT.unboard ? lastToGo(s) : [])] });
  if (mending) line(s, who, LINE.mend, to, e); if (paint) line(s, who, LINE.paint, color, e); B.fit[home] = 1 + Math.floor((mending ? to : c) / 1000); if (B.kind[home] === BOARDED) { B.kind[home] = 0; line(s, who, LINE.use, USE.empty, e); }
  // Tenants notice who came, and that somebody sent them.
  if (h && !tenant && !lives) for (const p of adults(s, h)) { if (named) feel(s, p, named, 3, 3); }
  if (by && named && by !== named && from > 0) { feel(s, named, by, 1, 2); feel(s, by, named, 1, 1); }
}

/** The same for somewhere people work. The shed at the yard is on a lease, and the roof is the landlord's; everybody waits to see who brings it up. */
function minded(s: State, place: number): void {
  const l = LOTS[place], w = wall(s, place), P = s.people, c = w.cond, who = l.kind === 'works' ? 0 : w.who; if (w.use !== USE.used) return; const paint = l.color >= 0 && s.now - w.paintAt > 9 * YEAR;
  if (l.kind === 'works') {
    const hands: number[] = []; for (let j = 1; j <= s.posts.n; j++) if (s.posts.trade[j] && s.posts.who[j] && P.post[s.posts.who[j]] === j && !s.posts.learner[j]) hands.push(s.posts.who[j]); if (!hands.length) return; const by = hands[roll(hands.length, s.seed, FIX, place, dayOf(s.now))], ours = s.owned < 3;
    const e = s.tell(KIND.mended, [by], { spot: l.spot, n: -place, say: `${l.name}: ${['the north side of the roof', 'the gutters, and the doors hung again', 'the sills, and nine panes'][roll(3, s.seed, FIX, place, dayOf(s.now), 1)]}${ours ? ', over two weekends' : ''}`, why: [w.condBy, w.ownerBy] }); line(s, place, LINE.mend, ours ? 7600 : 6200, e); return;
  }
  const h = s.here(who) ? P.house[who] : 0, own = h > 0 && l.firm !== FIRM.kitchen, can = own ? Math.floor(Math.max(0, spare(s, h)) * 6 / 10) : 1e9, to = Math.min(8300, c + Math.floor(can / 40)), bill = Math.max(0, to - c) * 40, by = own ? fixer(s, h, l.spot, place) : 0; if (to < c + 600 || own && s.houses.cash[h] < bill + 60000) return;
  if (own) pays(s, h, by, bill); const color = paint ? chance(55, 100, s.seed, HUE, place, dayOf(s.now)) ? w.color : roll(COLORS.length, s.seed, HUE, place, dayOf(s.now), 1) : -1;
  const e = s.tell(KIND.mended, [who, by].filter((p, i, a) => p && s.here(p) && a.indexOf(p) === i), { spot: l.spot, n: -place, say: `${l.name}: ${job(s, c, place)}${paint ? `, and painted ${COLOR_SAYS[COLORS[color]]}` : ''}`, why: [w.condBy, w.whoBy] }); line(s, place, LINE.mend, to, e); if (paint) line(s, place, LINE.paint, color, e); if (by && who && by !== who) { feel(s, who, by, 1, 2); feel(s, by, who, 1, 1); }
}

// ---- weather
/** Saturday morning, after a week with a gale in it. */
export function gale(s: State): void {
  const w = weekNo(dayOf(s.now)) - 1; if (!storm(s.seed, w)) return; const B = s.homes, hit: [number, number][] = [], n = 4 + roll(8, s.seed, GALE, w);
  for (let k = 0; k < n; k++) { const h = 1 + still(B.n, s.seed, GALE, w, k + 1), fit = B.fit[h] ? B.fit[h] - 1 : 5; if (B.kind[h] !== COT && !hit.some(x => x[0] === HOMES + h) && roll(10, s.seed, GALE, w, k, 2) >= fit - 2) hit.push([HOMES + h, 500 + roll(1700, s.seed, GALE, w, k, 3)]); }
  for (const [i, l] of [LOT.pier, LOT.yardPier, LOT.fish, LOT.shelter, LOT.launch, LOT.bait, LOT.lamp, LOT.works].entries()) if (chance(9, 100, s.seed, GALE, w, i, 4) && wall(s, l).use < USE.building) hit.push([l, 300 + roll(900, s.seed, GALE, w, i, 5)]); if (!hit.length) return;
  const e = s.tell(KIND.storm, [], { spot: AT.landing, n: hit.length, say: ['a gale up the river, most of the night', 'wind, and the tide over the road', 'a gale, and slates in the street'][roll(3, s.seed, GALE, w, 6)] }); for (const [l, by] of hit) line(s, l, LINE.harm, by, e);
}

// ---- what belongs to everybody
/** Four times a year the county looks at what it has, and puts the worst of it right if there is money that year. */
function council(s: State, m: number, mood: number): void {
  if (mood < -70) return; const l: { place: number; c: number }[] = []; for (let i = 1; i < LOTS.length; i++) { const k = LOTS[i].kind, f = LOTS[i].firm; if (k !== 'public' && k !== 'road' || f === FIRM.crossing) continue; const w = wall(s, i); if (w.use < USE.building && w.cond < (k === 'road' ? 2600 : 3300)) l.push({ place: i, c: w.cond }); }
  l.sort((a, b) => a.c - b.c || a.place - b.place); for (const x of l.slice(0, mood > 45 ? 2 : 1)) visit(s, x.place, LOTS[x.place].kind === 'road' ? VISIT.road : VISIT.county, 60, m);
}
const LAID = ['patched, end to end', 'dug up, and laid again', 'laid again, with a gutter this time'] as const;
function county(s: State, place: number, what: number): void {
  const l = LOTS[place], w = wall(s, place), chief = l.firm > 0 ? s.chief[l.firm] : 0, by = l.firm === FIRM.hall && s.here(chief) ? chief : onWages(s, FIRM.county, place), who = by ? [by] : [];
  if (what === VISIT.road) {
    // With a bridge there is more on that road than there was, and one day there are two of everything.
    const wide = (place === LOT.depot || place === LOT.front) && wayOver(s.mask) === BRIDGE && !hasAdded(w, FEATURE.lane), e = wide ? s.tell(KIND.built, who, { spot: l.spot, n: -place, say: `a second lane on ${l.name}`, why: [s.boatWhy, w.condBy] }) : s.tell(KIND.mended, who, { spot: l.spot, n: -place, say: `${l.name}, ${LAID[roll(3, s.seed, FIX, place, dayOf(s.now), 8)]}`, why: [w.condBy] });
    line(s, place, LINE.mend, 8800, e); if (wide) line(s, place, LINE.add, added(FEATURE.lane), e); return;
  }
  if (place === LOT.shelter && w.cond < 1800) { const e = s.tell(KIND.built, who, { spot: l.spot, n: -place, say: 'a new bus shelter, with a roof and three sides', why: [w.condBy] }); line(s, place, LINE.mend, 9000, e); line(s, place, LINE.add, added(FEATURE.shelter), e); line(s, place, LINE.sign, s.words.id('STATION AND MARSH ROW'), e); line(s, place, LINE.paint, COLORS.indexOf('river'), e); return; }
  const paint = l.color >= 0 && w.paintAt < s.now - 7 * YEAR, color = paint ? chance(70, 100, s.seed, HUE, place, dayOf(s.now)) ? w.color : roll(COLORS.length, s.seed, HUE, place, dayOf(s.now), 1) : -1, say = `${l.name}: ${mended(s, place, w.cond)}${paint ? `, and painted ${COLOR_SAYS[COLORS[color]]}` : ''}`;
  const e = s.tell(KIND.mended, who, { spot: l.spot, n: -place, say, why: [w.condBy] }); line(s, place, LINE.mend, 8400, e); if (paint) line(s, place, LINE.paint, color, e);
}
/** In the winter, when there is least to carry, the boats come out and the piers are gone along with a hammer. */
function boats(s: State): void { for (const l of [LOT.ferry, LOT.launch, LOT.pier, LOT.yardPier]) { const w = wall(s, l); if (w.use === USE.used && w.cond < 4300) visit(s, l, VISIT.boat, 40); } }
function hauled(s: State, place: number): void {
  const l = LOTS[place], w = wall(s, place), J = s.posts, crew: number[] = []; if (w.use !== USE.used) return; for (let j = 1; j <= J.n; j++) if (J.firm[j] === FIRM.crossing && J.who[j] && J.since[j] <= s.now && s.people.ill[J.who[j]] <= s.now) crew.push(J.who[j]); const by = crew.length ? crew[roll(crew.length, s.seed, FIX, place, dayOf(s.now))] : 0, boat = l.kind === 'boat';
  const e = s.tell(KIND.mended, by ? [by] : [], { spot: l.spot, n: -place, say: boat ? `${l.name} hauled out, scraped and painted` : `${l.name}: new boards, and the old ones to whoever wanted them`, why: [w.condBy] }); line(s, place, LINE.mend, 8400, e); if (boat) line(s, place, LINE.paint, w.color, e);
}
/** What there is to cross on has changed. Whatever is not wanted is tied up and left. */
export function crossings(s: State, e: number): void {
  const way = wayOver(s.mask), on = (b: boolean): number => b ? USE.used : USE.empty; used(s, LOT.ferry, on(way === BOATS), e); used(s, LOT.launch, on(way === BOATS || way === CALL), e); for (const l of [LOT.pier, LOT.yardPier]) used(s, l, on(way === BOATS || way === CALL), e);
  const had = wall(s, LOT.bridge).use; if (way === BRIDGE && had !== USE.used) { line(s, LOT.bridge, LINE.use, USE.used, e); line(s, LOT.bridge, LINE.mend, 9000, e); } else if (way !== BRIDGE && had === USE.used) line(s, LOT.bridge, LINE.use, USE.empty, e);
}

// ---- the works
const SIGNS: Record<string, string> = { partners: 'BELLWETHER AIR WORKS', linus: 'BELLWETHER AIR WORKS', cooperative: 'BELLWETHER AIR WORKS COOPERATIVE', astley: 'ASTLEY ESTATES', outside: 'NORTHWATER AIR' };
/** The big shed and what goes with it, as the last thing decided about it leaves them. */
export function yard(s: State, e: number): void {
  const open = s.works.open, p = s.works.policy, was = wall(s, LOT.works), shut = was.use !== USE.used, whose = was.owner, now = OWNERS_AT.indexOf(p.owner); lights(s, e, was.bays); if (open && shut) { for (const l of [LOT.works, LOT.office, LOT.gate, LOT.slip]) { line(s, l, LINE.use, USE.used, e); line(s, l, LINE.mend, 3600, e); } line(s, LOT.works, LINE.gone, added(FEATURE.boats), e); line(s, LOT.works, LINE.gone, added(FEATURE.boards), e); }
  if (!open && !shut) for (const l of [LOT.works, LOT.office, LOT.gate, LOT.slip]) line(s, l, LINE.use, s.shutBy & 1 && l === LOT.works ? USE.offered : USE.empty, e);
  if (open && (whose < 0 ? 0 : whose) !== now) { change(s, LOT.works, LINE.owner, 0, now, e); if (p.owner !== 'linus') for (const l of [LOT.works, LOT.gate]) { line(s, l, LINE.sign, s.words.id(SIGNS[p.owner] ?? SIGNS.partners), e); line(s, l, LINE.paint, COLORS.indexOf(p.owner === 'cooperative' ? 'teal' : p.owner === 'astley' ? 'sage' : p.owner === 'outside' ? 'white' : 'river'), e); } }
}
/** How many bays there are lamps on in, and whether there are any at night. */
export function lights(s: State, e: number, was = wall(s, LOT.works).bays): void { const p = s.works.policy, now = s.works.open ? p.bays | (p.night ? 8 : 0) : 0; if (now === was) return; line(s, LOT.works, LINE.bays, now, e); used(s, LOT.bayFour, (now & 7) > 3 ? USE.used : USE.empty, e); }
export const OWNERS_AT = ['partners', 'linus', 'cooperative', 'astley', 'outside', 'nobody'] as readonly string[];
/** Once a year, for a works nobody has opened. First the county sends somebody round with boards. A good while after that somebody asks whether they could keep a boat in there. */
function hollow(s: State, m: number): void {
  if (s.works.open) return; const w = wall(s, LOT.works); if (!w.useBy) return; const long = s.now - s.events.get(w.useBy, 0);
  if (long > 500 * DAY && !hasAdded(w, FEATURE.boards)) { const by = onWages(s, FIRM.county, LOT.works), e = s.tell(KIND.shut, by ? [by] : [], { spot: AT.gate, n: -LOT.works, say: 'boards over the low windows at the works, and a chain on the gate', why: [w.useBy, w.condBy] }); line(s, LOT.works, LINE.add, added(FEATURE.boards), e); line(s, LOT.works, LINE.use, USE.boarded, e); return; }
  if (long > 4 * YEAR && !hasAdded(w, FEATURE.boats) && chance(24, 100, s.seed, LOOK, LOT.works, m)) visit(s, LOT.works, VISIT.stow, 90);
}
function stowed(s: State): void {
  const w = wall(s, LOT.works), P = s.people; if (s.works.open || hasAdded(w, FEATURE.boats)) return; let by = 0; for (let k = 0; k < 160 && !by; k++) { const p = s.anybody(LOOK, LOT.works, dayOf(s.now), k); if (s.here(p) && s.age(p) > 24 && s.age(p) < 74 && P.skills[p] >> SKILL.boat & 1) by = p; } if (!by) return;
  const e = s.tell(KIND.started, [by], { spot: AT.floor, n: -LOT.works, say: 'keeps boats in the old works over the winter, his own and other people’s'.replace('his', P.pron[by] === 0 ? 'her' : P.pron[by] === 1 ? 'his' : 'their'), why: [w.useBy] }); line(s, LOT.works, LINE.add, added(FEATURE.boats), e);
}

// ---- for somebody
/** Somebody a good many people will miss. A month or two later somebody asks where a bench would go. */
export function dear(s: State, p: number, e: number): void {
  const P = s.people; if (s.age(p) < 16) return; let n = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (!s.here(q)) continue; const k = slot(s, q, p); if (k >= 0 && P.tWarm[k] > 62 && P.tKind[k] !== TIE.rival) n++; }
  if (n > 6 && chance(n * 9 - 20, 100, s.seed, DEAR, s.lot(p))) s.diary.add(s.office(dayOf(s.now) + 45 + roll(90, s.seed, DEAR, s.lot(p), 1), s.lot(p)), MONEY, WAKE.walls, p, VISIT.bench, e);
}
function bench(s: State, p: number, died: number): void {
  // It takes a good many people who miss them. How the newest of those came to know them, and the last thing that passed between them, is part of why there is one.
  const P = s.people, met: number[][] = []; let from = 0, top = 0, n = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (!s.here(q) || s.age(q) < 18 || !P.house[q]) continue; const k = slot(s, q, p), v = k < 0 ? 0 : P.tWarm[k] + s.temperOf(q, WARMTH) * 2; if (v > 62) n++; if (k >= 0 && P.tWarm[k] > 62 && P.tKind[k] !== TIE.rival) met.push(between(s, q, p)); if (v > top && s.houses.cash[P.house[q]] > 150000) { top = v; from = q; } } if (!from) return;
  // Where they would have sat, if it is not somewhere that already has two.
  const lived = P.row[p] ? s.homes.spot[s.days.get(P.row[p], 2)] || homeSpot(s, P.house[from]) : homeSpot(s, P.house[from]), l = p === castId('nell') ? LOT.square : STATION_SIDE[lived] ? LOT.station : [AT.riseFoot, AT.riseMid, AT.riseTop, AT.gusPorch, AT.dellPorch, AT.pump].includes(lived as never) ? LOT.green : LOT.square, w = wall(s, l); let benches = 0; for (let a = 0; a < w.adds; a++) if ((w.add[a * 2] & 31) === FEATURE.bench) benches++; if (benches > 3) return;
  const by = fixer(s, P.house[from], LOTS[l].spot, s.lot(p)); pays(s, P.house[from], by, 62000); const e = s.tell(KIND.built, [from, ...(by && by !== from ? [by] : [])], { spot: LOTS[l].spot, n: -l, say: `a bench with ${FIRST[P.first[p]]} ${LAST[P.last[p]]}’s name on it, ${l === LOT.green ? 'at the top of the Rise' : l === LOT.station ? 'at the station' : 'on the square'}`, why: [died, begun(s, from, p), ...new Set(met.sort((a, b) => b[0] - a[0] || b[1] - a[1]).flat().filter(x => x > 0 && x !== died))].slice(0, 7).concat(s.lives(from)) }); line(s, l, LINE.add, added(FEATURE.bench, p), e); remember(s, from, e, 52, p); if (n > 4) news(s, e, p, 'has a bench now', 4, [from]);
}
/** They cannot manage the step any more. */
export function step(s: State, p: number): void { if (s.people.limit[p] < 3 && !(s.age(p) > 62 && chance(45, 100, s.seed, FIX, s.lot(p), 3))) return; s.diary.add(s.office(dayOf(s.now) + 9 + roll(50, s.seed, FIX, s.lot(p), dayOf(s.now)), s.lot(p)), MONEY, WAKE.walls, p, VISIT.ramp); }
function ramp(s: State, p: number): void {
  const P = s.people, h = P.house[p], home = h ? s.houses.home[h] : 0; if (!s.here(p) || !home || s.homes.kind[home] || STATION_SIDE[s.homes.spot[home]]) return; const w = wall(s, HOMES + home); if (hasAdded(w, FEATURE.ramp)) return;
  const by = fixer(s, h, s.homes.spot[home], s.lot(p)); if (!by) return; const kind = P.house[by] !== h && slot(s, by, p) >= 0, e = s.tell(KIND.built, by === p ? [p] : [by, p], { spot: s.homes.spot[home], n: home, say: 'a ramp at the front, where the steps were', why: [P.why[p], kind ? begun(s, by, p) : 0] }); if (!kind && s.houses.cash[h] > 60000) pays(s, h, by, 42000); line(s, HOMES + home, LINE.add, added(FEATURE.ramp), e); if (by !== p) { remember(s, p, e, 40, by); feel(s, p, by, 4, 6); feel(s, by, p, 1, 3); }
}
/** For somebody born this year. The ground has to be soft. */
export function sapling(s: State, kid: number, home: number): void {
  if (s.homes.kind[home] || !street(s.homes.spot[home]).earth || !chance(16, 100, s.seed, PLANT, s.lot(kid))) return; let d = dayOf(s.now) + 20 + roll(60, s.seed, PLANT, s.lot(kid), 1); while (d % 365 > 70 && d % 365 < 310) d += 7; s.diary.add(s.daytime(d, s.lot(kid), 9), HEART, WAKE.walls, kid, VISIT.tree);
}
function tree(s: State, kid: number): void {
  const P = s.people, h = P.house[kid], home = h ? s.houses.home[h] : 0; if (!s.here(kid) || !home || s.homes.kind[home]) return; const w = wall(s, HOMES + home); if (hasAdded(w, FEATURE.tree)) return; const who = [P.mother[kid], P.father[kid]].filter(q => s.here(q) && P.house[q] === h).sort((a, b) => s.temperOf(b, WARMTH) - s.temperOf(a, WARMTH) || a - b)[0]; if (!who) return;
  const k = roll(TREES.length, s.seed, PLANT, s.lot(kid), 2), e = s.tell(KIND.built, [who, kid], { spot: s.homes.spot[home], n: home, say: `${TREES[k]}, by the gate, no higher than a knee`, why: [P.came[kid]] }); line(s, HOMES + home, LINE.add, added(FEATURE.tree, k), e); remember(s, who, e, 44, kid);
}
export const stillHere = (s: State, p: number): boolean => s.people.fate[p] === HERE;
