// Who lives where. A home is empty or it holds one household; a household is
// whoever shares the front door, the purse and the car.
import { roll, word } from '../dice.ts';
import { HERE, KIND, TIE, WANT } from './codes.ts';
import { replan } from './plan.ts';
import type { State } from './state.ts';
import { OUTSIDE, TIES_EACH } from './state.ts';
import { BRIDGE, NOTHING, trip, wayOver, YARD_SIDE } from './travel.ts';
import { movedIn, movedOut, sound } from './walls.ts';

const CHOICE = word('which home');
export const COT = 1;
export function vacate(s: State, home: number): void { if (!home) return; s.homes.house[home] = 0; s.homes.empty[home] = s.now; }
export function occupy(s: State, h: number, home: number): void { const old = s.houses.home[h]; if (old && old !== home) vacate(s, old); s.houses.home[h] = home; s.homes.house[home] = h; s.homes.empty[home] = 0; s.houses.rRent[h]++; s.houses.until[h] = 0; }
/** Written against an empty home: what emptied it. Whoever lives there next is there because of it. */
export function freed(s: State, home: number, e: number): void { if (home && !s.homes.house[home]) { s.homes.free[home] = e; movedOut(s, home, e); } }
/** Nobody left. Whatever was in the tin goes to `to`, or out of town. */
export function closeHouse(s: State, h: number, to = 0): void {
  const H = s.houses; vacate(s, H.home[h]); H.home[h] = 0; H.rRent[h]++; H.until[h] = 0; H.seek[h] = 0; H.owed[h] = 0; H.car[h] = 0;
  if (to) H.cash[to] += H.cash[h]; else s.account[OUTSIDE] += H.cash[h]; H.cash[h] = 0;
}
/** Somebody goes out of a household. Closes it behind the last one. */
export function goOut(s: State, p: number, to = 0): void { const h = s.people.house[p]; if (!h) return; s.part(p); if (!s.houses.head[h]) closeHouse(s, h, to); }
/** A new front door for people who are already out of their old ones. */
export function openHouse(s: State, home: number, who: readonly number[], cash: number): number {
  const h = s.houses.add(); s.houses.cash[h] = cash; for (const p of who) s.join(p, h); occupy(s, h, home); return h;
}
/** Money to set up with, taken from the household they are leaving. */
export function share(s: State, p: number, among: number): number { const h = s.people.house[p]; if (!h) return 0; const c = Math.floor(s.houses.cash[h] / Math.max(1, among + s.houses.size[h])); s.houses.cash[h] -= c; return c; }
export const fits = (rooms: number, n: number): boolean => rooms >= (n < 3 ? 1 : n < 5 ? 2 : 3);
export const crowded = (rooms: number, n: number): boolean => n > rooms * 2 + 1;
/** Places these people work, or have said they will. */
export const jobsOf = (s: State, who: readonly number[]): number[] => who.map(p => s.people.post[p] || s.people.coming[p]).filter(j => j > 0);
/** Somewhere for `n` people to live, if there is anywhere. Every worker must be able to get to work and back. */
export function findHome(s: State, n: number, jobs: readonly number[], most: number, key: number, near = -1, car = false, young = false, who: readonly number[] = []): number {
  const B = s.homes, J = s.posts, dry = wayOver(s.mask) === BRIDGE, cut = wayOver(s.mask) === NOTHING; let best = 0, top = -1e9; const [by, begun] = friendly(s, who);
  const rate = (home: number): number => {
    if (B.kind[home] || B.rent[home] > most || !fits(B.rooms[home], n)) return -1e9;
    const spot = B.spot[home]; if (young && cut && YARD_SIDE[spot]) return -1e9; let score = roll(20, s.seed, CHOICE, key, s.door(home)) - Math.floor(B.rent[home] / 3000) + (spot === near ? 14 : 0) + (spot === by ? 9 : 0) + (B.rooms[home] > n ? 3 : 0) - (B.rooms[home] > n + 2 ? 12 : 0) - (young && YARD_SIDE[spot] && !dry ? 14 : 0) + (B.fit[home] ? (B.fit[home] - 6) * 2 : 0);
    for (const j of jobs) { const t = trip(spot, J.spot[j], J.start[j], J.end[j], car, s.mask); if (!t.ok) return -1e9; score -= (J.start[j] - t.leave >> 2) + (t.idle >> 3) + Math.min(12, s.packed(t.out) + s.packed(t.back)); }
    return score;
  };
  for (let home = 1; home <= B.n; home++) { if (B.house[home]) continue; const v = rate(home); if (v > top) { top = v; best = home; } }
  // The ones they would sooner have had, if somebody had not got there first.
  const gone: [number, number][] = []; for (let i = 1, R = s.filled; i < R.length; i += 2) { if (!R[i] || !B.house[R[i]] || !s.lately(R[i + 1], 120)) continue; const v = rate(R[i]); if (v > top) gone.push([v, R[i + 1]]); }
  s.beaten = { home: best, gone: some(gone), friend: best && B.spot[best] === by && by !== near ? begun : [] }; return best;
}
/** The two they would have liked best, and whichever went last. Nobody can name more than that. */
export const some = (l: [number, number][]): number[] => { l.sort((a, b) => b[0] - a[0] || b[1] - a[1]); return [...new Set([...l.slice(0, 2).map(x => x[1]), Math.max(0, ...l.map(x => x[1]))])]; };
/** The street the person they like best lives on, and what those two owe it to that they know each other. */
function friendly(s: State, who: readonly number[]): [number, number[]] {
  const P = s.people; let top = 56, spot = -1, why: number[] = []; for (const p of who) if (s.age(p) > 17) for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (!q || P.tKind[i] === TIE.partner || P.tWarm[i] <= top || !s.here(q) || who.includes(q) || !P.house[q] || P.house[q] === P.house[p] || s.homes.kind[s.houses.home[P.house[q]]]) continue; top = P.tWarm[i]; spot = homeSpot(s, P.house[q]); why = [P.tWhy[i], P.tLast[i]]; } return [spot, why];
}
/** What took the place they would sooner have had, if this is the one they settled on. And whoever they know there, if it is that street. */
export const better = (s: State, home: number): number[] => s.beaten.home === home ? [...s.beaten.gone, ...s.beaten.friend] : [];
/** A household packs up and goes, today. */
export function moveTo(s: State, h: number, home: number, why: number[], say = ''): number {
  const spot = s.homes.spot[home], who = s.members(h), old = s.houses.home[h]; occupy(s, h, home); s.houses.seek[h] = 0; for (const p of who) if (s.people.want[p] === WANT.move) s.people.want[p] = WANT.rest;
  const e = s.tell(KIND.moved, who, { spot, n: home, say: say || s.words.list[s.homes.name[home]], why: [...why, s.homes.free[home], ...better(s, home), sound(s, home)] }); s.houses.why[h] = e; if (!s.homes.kind[home]) s.latest(s.filled, home, e); movedIn(s, home, e); freed(s, old, e); replan(s, h, s.now); return e;
}
/** The car goes along when nobody stays behind to need it. */
export const drives = (s: State, who: readonly number[]): boolean => who.some(p => { const h = s.people.house[p]; return h > 0 && s.houses.car[h] > 0 && s.members(h).every(q => who.includes(q)); });
/** Some of a household, or all of it, starts somewhere on their own. */
export function setUp(s: State, who: readonly number[], home: number, why: number[], say = '', cash = -1): number {
  const P = s.people, c = cash >= 0 ? cash : who.reduce((n, p) => n + share(s, p, 0), 0), left = new Set(who.map(p => P.house[p]).filter(h => h)), car = drives(s, who);
  const old = [...left].map(o => s.houses.home[o]); for (const p of who) if (P.house[p]) goOut(s, p); const h = openHouse(s, home, who, c); if (car) s.houses.car[h] = 1; const e = s.tell(KIND.moved, who, { spot: s.homes.spot[home], n: home, say: say || s.words.list[s.homes.name[home]], why: [...why, s.homes.free[home], ...better(s, home), sound(s, home)] }); s.houses.why[h] = e; if (!s.homes.kind[home]) s.latest(s.filled, home, e); movedIn(s, home, e); for (const o of old) freed(s, o, e);
  replan(s, h, s.now); for (const o of [...left].sort((a, b) => a - b)) if (s.houses.home[o]) replan(s, o, s.now); return h;
}
/** Somebody goes to live with people who already have a home. */
export function joinHouse(s: State, who: readonly number[], h: number, why: number[], say = ''): number {
  const P = s.people, left = new Set<number>(), old: number[] = [], car = drives(s, who); let cash = 0; for (const p of who) { if (P.house[p] === h) continue; if (P.house[p]) { left.add(P.house[p]); old.push(s.houses.home[P.house[p]]); cash += share(s, p, 0); goOut(s, p, h); } s.join(p, h); }
  s.houses.cash[h] += cash; if (car) s.houses.car[h] = 1; const e = s.tell(KIND.moved, who, { spot: s.homes.spot[s.houses.home[h]], n: s.houses.home[h], say, why }); for (const o of old) freed(s, o, e); replan(s, h, s.now); for (const o of [...left].sort((a, b) => a - b)) if (s.houses.home[o]) replan(s, o, s.now); return e;
}
/** The hall has a few cots behind the stage for people with nowhere. */
export function cot(s: State): number { const B = s.homes; for (let home = 1; home <= B.n; home++) if (B.kind[home] === COT && !B.house[home]) return home; return 0; }
/** What a household pays. People who own the place pay nobody. */
export function rentOf(s: State, h: number): number { const home = s.houses.home[h]; if (!home || s.homes.kind[home]) return 0; const o = s.homes.owner[home]; return o && s.people.house[o] === h ? 0 : s.homes.rent[home]; }
export const homeName = (s: State, home: number): string => s.words.list[s.homes.name[home]];
export const homeSpot = (s: State, h: number): number => s.homes.spot[s.houses.home[h]];
export const adults = (s: State, h: number): number[] => s.members(h).filter(p => s.age(p) >= 18);
export const alive = (s: State, p: number): boolean => p > 0 && s.people.fate[p] === HERE;
