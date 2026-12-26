// Every cent is in somebody's tin. It comes in from firms and from outside, and
// goes out in rent and food. The first of the month settles what can be seen
// coming; anything that might go wrong happens at its own minute.
import { DAY, dayOf } from '../clock.ts';
import { chance, roll, word } from '../dice.ts';
import { DEAD, FIRM, FIRMS, HERE, hm, KIND, MONEY, TALK, TIE, WAKE, WANT, weekday } from './codes.ts';
import { OWNED } from './firms.ts';
import { FIRST } from './names.ts';
import { adults, cot, findHome, homeSpot, jobsOf, joinHouse, moveTo, rentOf } from './roof.ts';
import { OUTSIDE, PRIDE, TIES_EACH } from './state.ts';
import type { State } from './state.ts';
import { news, promise, settle } from './talk.ts';
import { between, feel, remember, slot } from './ties.ts';
import { started } from './work.ts';
import { goAway, offCot, takenIn } from './life.ts';
import { IN_SHOP, shopPays, spends, tills } from './shops.ts';

const PENSION = word('pension'), SEASON = word('own account'), DEADLINE = word('deadline'), LEND = word('lend');
/** Cents a month: a front door, each grown person, each child, a car. */
export const DOOR = 26000, GROWN = 46000, CHILD = 23000, CAR = 21000, FOOD = 18000;
export const needs = (s: State, h: number): number => { let n = DOOR; for (const p of s.members(h)) n += s.age(p) < 16 ? CHILD : GROWN; return n + (s.houses.car[h] ? CAR : 0); };
/** What one person brings in by the month, not counting the works, which pays on its own day. */
export function earns(s: State, p: number): number {
  const P = s.people, j = P.post[p], a = s.age(p); if (j) return s.posts.trade[j] ? 0 : P.ill[p] > s.now ? Math.floor(s.posts.wage[j] * 6 / 10) : s.posts.wage[j];
  if (P.own[p] >= IN_SHOP) return shopPays(s, p); if (P.own[p]) return 62000 + roll(70000, s.seed, SEASON, s.lot(p), Math.floor(s.now / (30 * DAY))) + s.temperOf(p, 4) * 4000;
  if (a >= 67 || P.retired[p] && a >= 60) return 112000 + roll(62000, s.seed, PENSION, s.lot(p));
  if (P.limit[p] === 3 && a >= 18) return 88000; if (P.retired[p]) return 80000;
  if (P.course[p] && !P.seek[p]) return a < 18 ? 0 : 58000;                 // the county gives students a little
  if (P.seek[p]) return a < 18 ? 0 : s.now - P.seek[p] < 183 * DAY ? 96000 : 72000; return a < 16 ? 11000 : 0;
}
/** What they could count on, wages from the works included. */
export const steady = (s: State, h: number): number => s.members(h).reduce((n, p) => n + earns(s, p) + (s.people.post[p] && s.posts.trade[s.people.post[p]] ? s.posts.wage[s.people.post[p]] : 0), 0);
/** Rent goes to whoever owns the place. */
export function landlord(s: State, home: number, cents: number): void {
  const o = s.homes.owner[home], P = s.people; if (o && P.fate[o] === HERE && P.post[o] && s.posts.firm[P.post[o]] === FIRM.astley && s.chief[FIRM.astley] === o) s.account[FIRM.astley] += cents;
  else if (o && P.fate[o] === HERE && P.house[o] && s.houses.home[P.house[o]]) s.houses.cash[P.house[o]] += cents; else s.account[OUTSIDE] += cents;
}

/** The first of the month. */
export function month(s: State): void {
  const H = s.houses, P = s.people, J = s.posts, A = s.account;
  // Firms first: what trade there was, and somebody to make up what is short.
  const bill = new Float64Array(FIRMS.length); for (let j = 1; j <= J.n; j++) if (!J.trade[j] && started(s, j)) bill[J.firm[j]] += J.wage[j];
  for (let f = 0; f < FIRMS.length; f++) {
    if (f === FIRM.works) continue; const come = f === FIRM.astley ? 0 : Math.floor(bill[f] * (f === FIRM.grocer ? 420 : 1030 + (s.level[f] - 1000) / 4) / 1000); A[f] += come; A[OUTSIDE] -= come;
    if (A[f] < bill[f]) { A[OUTSIDE] -= bill[f] - A[f]; A[f] = bill[f]; } const most = bill[f] * 5; if (A[f] > most) { const over = A[f] - most, c = s.chief[f]; A[f] = most; if (OWNED.has(f) && c && P.house[c] && f !== FIRM.parcels) { const keep = Math.min(over, 400000); H.cash[P.house[c]] += keep; A[OUTSIDE] += over - keep; } else A[OUTSIDE] += over; }
  }
  const m = Math.floor(dayOf(s.now) % 365 / 30.5);
  for (let h = 1; h <= H.n; h++) {
    if (!H.home[h] || !H.size[h]) continue; let out = DOOR + (H.car[h] ? CAR : 0), in0 = 0, all = 0, kids = 0, grown = 0, working = 0;
    for (let p = H.head[h]; p; p = P.next[p]) {
      const a = s.age(p), j = P.post[p], e = earns(s, p), c = !j && P.own[p] >= IN_SHOP ? 0 : e; all += e + (j && J.trade[j] ? J.wage[j] : 0); if (a < 16) kids++; else grown++; if (j && !J.trade[j]) { A[J.firm[j]] -= c; } else A[OUTSIDE] -= c; in0 += c; if (j || P.own[p]) working++; if (a >= 16) out += GROWN; else out += CHILD;
    }
    if (kids && !working) { in0 += 21000; A[OUTSIDE] -= 21000; } if (m > 9 || m < 2) out += 6000;
    const rent = rentOf(s, h), hands = all - in0, gap = out + rent - in0 - Math.max(0, hands); if (H.help[h] && gap <= 0) H.help[h] = 0; if (H.help[h] && rent) { const c = Math.min(gap, Math.floor(rent * 7 / 10)); in0 += c; A[OUTSIDE] -= c; }
    H.cash[h] += in0; if (H.owed[h]) clear(s, h);
    // The rent is kept back first, then people eat, then they live. Some months that means going without.
    const cushion = out * 5 / 2 + rent * 2, extra = H.cash[h] > cushion ? Math.floor((H.cash[h] - cushion) * 28 / 100) : 0, cash = Math.floor(H.cash[h]), bare = Math.min(cash, Math.floor(out * 6 / 10)), spent = Math.max(bare, Math.min(out + extra, cash - rent));
    H.cash[h] -= spent; H.short[h] = Math.max(0, out - spent); const food = Math.floor(Math.min(spent, out) * 22 / 100), here = spends(s, h, spent - out); A[FIRM.grocer] += food; A[OUTSIDE] += spent - food - here;
    // If there is plainly enough it is as good as paid; if not, it falls due when it falls due.
    if (!rent) continue; const day = s.homes.day[H.home[h]], due = (dayOf(s.now) + day - 1) * DAY + s.homes.minute[H.home[h]];
    if (H.cash[h] >= rent && !H.owed[h]) { H.cash[h] -= rent; landlord(s, H.home[h], rent); } else { H.due[h] = rent; s.diary.add(due, MONEY, WAKE.rent, h, 0, H.rRent[h]); }
  }
  tills(s);
}
/** The wake-up: today, at this minute, the rent is due. */
export function rentDue(s: State, h: number): void {
  const H = s.houses, home = H.home[h], rent = H.due[h]; if (!home || !rent) return; H.due[h] = 0; if (!H.owed[h] && H.cash[h] >= rent || H.owed[h] && H.cash[h] >= rent + FOOD) { H.cash[h] -= rent; landlord(s, home, rent); clear(s, h); return; }
  // Not enough. What there is goes on food.
  const who = adults(s, h), miss = rent - Math.max(0, Math.floor(H.cash[h]) - FOOD), part = rent - miss; if (part > 0) { H.cash[h] -= part; landlord(s, home, part); } H.owed[h] += miss; if (H.owed[h] > rent * 3 / 2 || !who.some(p => s.temperOf(p, PRIDE) > 6)) H.help[h] = 1;
  const e = s.tell(KIND.rentshort, who, { spot: s.homes.spot[home], n: miss, say: s.words.list[s.homes.name[home]], why: [H.missed[h], H.why[h], ...who.map(p => s.lives(p)), ...who.map(p => s.people.post[p] ? 0 : s.lately(s.people.lost[p], 700))] }), o = s.homes.owner[home];
  if (!H.missed[h]) H.missed[h] = e; for (const p of who) { remember(s, p, e, -35, 0); if (s.people.want[p] === WANT.rest) s.people.want[p] = WANT.mend; if (o && s.here(o)) feel(s, p, o, -2, -4, 5); } if (o && s.here(o) && who[0]) feel(s, o, who[0], -8, -3, 8);
  if (borrow(s, h, who, H.owed[h], e)) return;
  if (!H.until[h] && H.owed[h] >= rent * 2) {
    let d = dayOf(s.now) + 27 + roll(4, s.seed, DEADLINE, s.lot(H.head[h]), dayOf(s.now)); while (weekday(d) > 4) d++; const t = d * DAY + hm(9) + roll(420, s.seed, DEADLINE, s.lot(H.head[h]), dayOf(s.now), 1);
    H.until[h] = t; s.diary.add(t, MONEY, WAKE.evict, h, 0, H.rRent[h]); H.missed[h] = s.tell(KIND.rentshort, who, { spot: s.homes.spot[home], n: H.owed[h], say: 'told to pay or go', why: [e] });
  }
}
/** Somebody who can spare it, and who minds. It is lent, and there is a day it is meant to come back. */
function borrow(s: State, h: number, who: readonly number[], cents: number, why: number): boolean {
  const H = s.houses, P = s.people; let from = 0, to = 0, top = 0;
  for (const p of who) if (s.temperOf(p, PRIDE) < 8) for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) {
    const q = P.tTo[i], g = q ? P.house[q] : 0; if (!g || g === h || !s.here(q) || s.age(q) < 18 || H.owed[g] || H.cash[g] < cents * 3 + 60000) continue;
    const k = slot(s, q, p); if (k < 0 || P.tTrust[k] < 45) continue; const v = P.tWarm[k] + P.tTrust[k] - P.tStrain[k] + s.temperOf(q, 2) * 4 + (P.tKind[k] <= TIE.sibling ? 30 : 0); if (v > 128 && v > top) { top = v; from = q; to = p; }
  }
  if (!from || !chance(50, 100, s.seed, LEND, s.lot(from), s.lot(to), dayOf(s.now))) return false;
  const g = P.house[from], e = s.tell(KIND.gave, [from, to], { spot: homeSpot(s, h), n: cents, say: 'toward the rent', why: [why, ...between(s, from, to)] }); H.cash[g] -= cents; H.cash[h] += cents; feel(s, to, from, 4, 5); remember(s, to, e, 38, from);
  H.cash[h] -= H.owed[h]; landlord(s, H.home[h], H.owed[h]); H.owed[h] = 0; H.missed[h] = 0; if (H.until[h]) { H.until[h] = 0; H.rRent[h]++; }
  // Nobody asks for it back from somebody who plainly has nothing coming.
  if (steady(s, h) + Math.floor(rentOf(s, h) * 7 / 10) < needs(s, h) * 95 / 100 + rentOf(s, h)) return true;
  promise(s, to, from, `to pay back $${Math.round(cents / 100)}`, (dayOf(s.now) + 150 + roll(120, s.seed, LEND, s.lot(from), s.lot(to), -dayOf(s.now))) * DAY + hm(19), cents, [e]); return true;
}
/** The money itself, when a scene says a debt is paid. Returns why not. */
export function paysBack(s: State, v: number): string {
  const V = s.vows, H = s.houses, g = s.people.house[V.from[v]], h = s.people.house[V.to[v]], c = V.cents[v]; if (!g || !h || g === h) return '';
  if (H.cash[g] < c) return `${FIRST[s.people.first[V.from[v]]]} does not have $${Math.floor(c / 100)}.`; H.cash[g] -= c; H.cash[h] += c; return '';
}
/** The wake-up: the day a loan between friends was meant to come back. */
export function repay(s: State, v: number): void {
  const V = s.vows, P = s.people, H = s.houses; if (V.state[v]) return; const a = V.from[v], b = V.to[v], g = P.house[a], h = P.house[b], c = V.cents[v];
  // Gone, or under one roof by now. Nobody asks.
  if (!s.here(b) || !s.here(a) && s.people.fate[a] === DEAD || s.here(a) && g === h) { V.state[v] = 3; return; }
  if (s.here(a) && g && h && H.cash[g] >= c + FOOD) { H.cash[g] -= c; H.cash[h] += c; settle(s, v, true); return; }
  // Patient people say next month will do. Once.
  const k = slot(s, b, a); if (s.here(a) && V.due[v] - V.made[v] < 300 * DAY && (s.temperOf(b, 0) > 3 || k >= 0 && P.tKind[k] <= TIE.sibling)) { V.due[v] += 120 * DAY; s.diary.add(V.due[v], TALK, WAKE.vow, v, 0, 0, v); return; }
  settle(s, v, false, g ? [H.why[g], P.why[a]] : [P.why[a]]);
}
/** Money has come in. What is owed goes first, once there is enough left for food. */
export function clear(s: State, h: number): void {
  const H = s.houses; if (!H.owed[h] || !H.home[h]) return; const pay = Math.min(H.owed[h], Math.max(0, Math.floor(H.cash[h]) - FOOD - rentOf(s, h))); if (pay <= 0) return;
  H.cash[h] -= pay; landlord(s, H.home[h], pay); H.owed[h] -= pay; if (H.until[h] && H.owed[h] < s.homes.rent[H.home[h]]) { H.until[h] = 0; H.rRent[h]++; } if (!H.owed[h]) H.missed[h] = 0;
}
/** The wake-up: the minute the landlord said. */
export function evict(s: State, h: number): void {
  const H = s.houses, B = s.homes, home = H.home[h]; if (!home || H.until[h] !== s.now || !H.owed[h]) return;
  const who = s.members(h), spot = B.spot[home], why = H.missed[h], owed = H.owed[h], o = B.owner[home], e = s.tell(KIND.evicted, who, { spot, n: owed, say: s.words.list[B.name[home]], why: [why] }); H.owed[h] = 0; H.missed[h] = 0; H.until[h] = 0; H.why[h] = e;
  for (const p of who) { remember(s, p, e, -90, o); s.people.why[p] = e; } news(s, e, who[0], 'was put out', 9, o && s.here(o) ? [...who, o] : who); const pay = steady(s, h);
  const next = findHome(s, who.length, jobsOf(s, who), Math.max(36000, Math.floor(pay / 3)), s.lot(H.head[h]) + s.now % 64, homeSpot(s, h), H.car[h] > 0); if (next && H.cash[h] > B.rent[next] / 2) { moveTo(s, h, next, [e]); return; }
  // Somebody who has room, and who would not say no.
  for (const p of who) for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const P = s.people, q = P.tTo[i], g = q ? P.house[q] : 0; if (!g || g === h || !s.here(q) || P.tKind[i] > TIE.sibling && P.tWarm[i] < 74 || B.kind[H.home[g]]) continue; if (H.size[g] + who.length > B.rooms[H.home[g]] * 2 + 1) continue; joinHouse(s, who, g, [e], 'staying with family'); return; }
  const c = cot(s); if (c) { moveTo(s, h, c, [e], 'a cot at the hall'); H.seek[h] = s.now; offCot(s, h); return; } if (who.some(p => s.stays(p))) takenIn(s, who, e); else goAway(s, who, 'nowhere left to stay', [e]);
}
