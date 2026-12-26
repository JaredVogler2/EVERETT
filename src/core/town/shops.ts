// The three places on Front Street that change hands. Somebody who lives here
// puts what they have into one of them, a few dozen households get into the way
// of going in, and it lasts as long as those have anything left over at the end
// of the month.
import { castId } from '../cast.ts';
import { DAY, dayOf, START, YEAR } from '../clock.ts';
import { chance, roll, word } from '../dice.ts';
import { AT, FIRM, HEART, KIND, monthNo, SKILL, WAKE, WANT } from './codes.ts';
import { COLORS, COLOR_SAYS, LOT, LOTS, USE } from './lots.ts';
import { LAST } from './names.ts';
import { replan } from './plan.ts';
import { homeSpot } from './roof.ts';
import { OUTSIDE, PRIDE, WARMTH } from './state.ts';
import type { State } from './state.ts';
import { news } from './talk.ts';
import { begun, feel, remember } from './ties.ts';
import { STATION_SIDE, YARD_SIDE } from './travel.ts';
import { change, fixer, line, LINE, pays, wall } from './walls.ts';
import { leaveJob, region } from './work.ts';

/** What sort of shop, who could run one, what goes over the door, how many households in a hundred stop for it, and how much of every thousand they have over they leave there. */
export const TRADE_IN = [
  { say: 'bread', skill: SKILL.cook, sign: 'BREAD', draw: 36, leave: 32 }, { say: 'soup and coffee', skill: SKILL.cook, sign: 'SOUP', draw: 29, leave: 33 }, { say: 'bicycles', skill: SKILL.machine, sign: 'BICYCLES', draw: 13, leave: 68 }, { say: 'books', skill: SKILL.teach, sign: 'BOOKS', draw: 17, leave: 44 },
  { say: 'flowers', skill: SKILL.farm, sign: 'FLOWERS', draw: 19, leave: 37 }, { say: 'records', skill: SKILL.music, sign: 'RECORDS', draw: 15, leave: 45 }, { say: 'nets and rope', skill: SKILL.boat, sign: 'NETS & ROPE', draw: 12, leave: 66 }, { say: 'paint and paper', skill: SKILL.paint, sign: 'PAINT & PAPER', draw: 16, leave: 54 },
  { say: 'haircuts', skill: SKILL.care, sign: 'HAIR', draw: 35, leave: 29 }, { say: 'lamps and radios', skill: SKILL.electrical, sign: 'LAMPS & RADIOS', draw: 15, leave: 54 }, { say: 'tables and chairs', skill: SKILL.build, sign: 'TABLES & CHAIRS', draw: 13, leave: 74 }, { say: 'shoes', skill: SKILL.trade, sign: 'SHOES', draw: 21, leave: 46 }, { say: 'hats', skill: SKILL.trade, sign: 'HATS', draw: 11, leave: 42 },
] as const;
const UNITS = [LOT.hats, LOT.bread, LOT.lane], WIDE = 16;
/** What suits each of them: an oven that still draws, a window for hats, a floor you can drop things on. */
const SUITS = [[3, 4, 5, 7, 8, 9, 11, 12, 12], [0, 0, 0, 1, 1, 4, 8], [2, 2, 6, 6, 10, 9]] as const;
/** The number for somebody's own account that means the first of these. The other two follow it. */
export const IN_SHOP = 5;
const KEEPER = 0, TRADE = 1, BEGAN = 2, MONTH = 3, NET = 4, BAD = 5, REV = 6, ENDED = 7, FREE = 8, CAME = 9, TILL = 10, MOST = 11, SAID = 12;
const TASTE = word('what they stop for'), OPENS = word('a shop'), WORD = word('to let');
const RENT = 38000, SHUTS = 1;
const at = (s: State, u: number, f: number): number => s.shops[u * WIDE + f], put = (s: State, u: number, f: number, v: number): void => { s.shops[u * WIDE + f] = v; };
const inTown = (s: State, p: number): boolean => { const h = s.people.house[p]; if (!h) return false; const spot = homeSpot(s, h); return !YARD_SIDE[spot] && !STATION_SIDE[spot]; };

/** Whether this household has got into the way of going in there. The same people like the same things all their lives, and most of them like to be asked how they are. */
const goes = (s: State, h: number, trade: number, warm: number): boolean => roll(100, s.seed, TASTE, s.lot(s.houses.head[h]), trade) < TRADE_IN[trade].draw + warm;
const nice = (s: State, p: number): number => (s.temperOf(p, WARMTH) - 4) * 3 >> 1;
/** What one household leaves on Front Street this month, out of what it has over. It goes in the till. */
export function spends(s: State, h: number, over: number): number {
  if (over < 3000) return 0; let sum = 0; const spot = homeSpot(s, h), far = STATION_SIDE[spot] ? 35 : YARD_SIDE[spot] ? 55 : 100;
  for (let u = 0; u < UNITS.length; u++) { const p = at(s, u, KEEPER); if (!p || s.people.house[p] === h || !goes(s, h, at(s, u, TRADE), nice(s, p))) continue; const c = Math.floor(Math.min(over, 160000) * TRADE_IN[at(s, u, TRADE)].leave * far / 185000); put(s, u, TILL, at(s, u, TILL) + c); put(s, u, CAME, at(s, u, CAME) + 1); sum += c; } return sum;
}
/** What the shop has been bringing home, for the person whose shop it is. */
export function shopPays(s: State, p: number): number { for (let u = 0; u < UNITS.length; u++) if (at(s, u, KEEPER) === p) return Math.max(0, at(s, u, NET)); return 0; }
/** The end of the month, on the counter, after closing. */
export function tills(s: State): void {
  const P = s.people, H = s.houses, A = s.account, m = monthNo(s.now); for (let u = 0; u < UNITS.length; u++) {
    const p = at(s, u, KEEPER), take = at(s, u, TILL); put(s, u, TILL, 0); if (!p) continue; const h = P.house[p], goods = Math.floor(take * 46 / 100); A[OUTSIDE] += goods;
    if (!h || !H.home[h]) { A[OUTSIDE] += take - goods; continue; } const rent = Math.min(RENT, Math.max(0, Math.floor(H.cash[h]) + take - goods)); H.cash[h] += take - goods - rent; A[s.here(castId('corvin')) ? FIRM.astley : OUTSIDE] += rent;
    const net = take - goods - RENT, age = m - at(s, u, MONTH); put(s, u, NET, age < 2 ? net : Math.trunc((at(s, u, NET) * 3 + net) / 4)); put(s, u, MOST, Math.max(at(s, u, MOST), at(s, u, CAME)));
    if (net < 78000) put(s, u, BAD, at(s, u, BAD) + 1); else if (net > 130000 && at(s, u, BAD)) put(s, u, BAD, at(s, u, BAD) - 1);
    // Some give it a season, and some would sooner lose the house.
    if (age > 6 && at(s, u, BAD) > 4 + (s.temperOf(p, PRIDE) >> 1) && !at(s, u, SAID)) { put(s, u, SAID, 1); s.diary.add(s.saturday(s.now + (8 + roll(14, s.seed, OPENS, u, m, 1)) * DAY, s.lot(p)) + 6 * 60, HEART, WAKE.shop, u, SHUTS, at(s, u, REV)); } put(s, u, CAME, 0);
  }
}
/** The customers it has lost, and the one thing that most of them would say if they were asked. */
function lost(s: State, u: number): number[] {
  const P = s.people, H = s.houses, trade = at(s, u, TRADE), warm = nice(s, at(s, u, KEEPER)), n = new Map<number, number>(); for (let h = 1; h <= H.n; h++) {
    if (!H.home[h] || !H.size[h] || !goes(s, h, trade, warm)) continue; let e = 0; for (let p = H.head[h]; p && !e; p = P.next[p]) if (s.age(p) > 17 && P.seek[p]) { const w = P.why[p], k = s.kindOf(w); if (k === KIND.letgo || k === KIND.quit) e = s.events.get(w, 1) >>> 24 ? s.causes.get(s.events.get(w, 5), 0) : w; if (e && s.kindOf(e) === KIND.hired) e = w; } if (!e && H.missed[h]) e = H.missed[h]; if (e) n.set(e, (n.get(e) ?? 0) + 1);
  }
  return [...n].filter(x => s.now - s.events.get(x[0], 0) < 3 * YEAR).sort((a, b) => b[1] - a[1] || b[0] - a[0]).slice(0, 2).map(x => x[0]);
}
const shopName = (s: State, u: number): string => ['Pyne’s', 'the old baker’s', 'the shed in the lane'][u];
/** The last day. */
function shuts(s: State, u: number, why: number[], say: string): void {
  const P = s.people, p = at(s, u, KEEPER), here = s.here(p), t = TRADE_IN[at(s, u, TRADE)], e = s.tell(KIND.shut, here ? [p] : [], { spot: LOTS[UNITS[u]].spot, n: -UNITS[u], say: `${shopName(s, u)}: no more ${t.say}${say ? `. ${say}` : ''}`, why: [...why, at(s, u, BEGAN)] });
  line(s, UNITS[u], LINE.use, USE.offered, e); line(s, UNITS[u], LINE.who, 0, e); put(s, u, KEEPER, 0); put(s, u, ENDED, e); put(s, u, FREE, dayOf(s.now)); put(s, u, REV, at(s, u, REV) + 1); put(s, u, SAID, 0); if (P.own[p] >= IN_SHOP) P.own[p] = 0; if (!here) return;
  remember(s, p, e, -58, 0); P.why[p] = e; P.got[p] = 0; if (s.age(p) > 66) P.retired[p] = 1; else if (!P.post[p] && !P.coming[p] && P.limit[p] < 3) { s.look(p, true); P.want[p] = WANT.work; } replan(s, P.house[p]); news(s, e, p, 'has shut the shop', 5, [p]);
}
/** Somebody turns the sign round on the door. */
function opens(s: State, u: number, p: number): void {
  const P = s.people, H = s.houses, h = P.house[p], l = UNITS[u], trade = tradeOf(s, u, p); if (at(s, u, KEEPER) || !s.here(p) || !h || !inTown(s, p) || P.post[p] && s.chief[s.posts.firm[P.post[p]]] === p || P.coming[p] || P.ill[p] > s.now || P.limit[p] > 2 || trade < 0 || H.cash[h] < 260000) return;
  const by = fixer(s, h, LOTS[l].spot, s.lot(p)), had = P.post[p], w = wall(s, l), c = w.cond, t = TRADE_IN[trade]; pays(s, h, by, 170000); const color = roll(COLORS.length, s.seed, OPENS, s.lot(p), u, 2);
  const e = s.tell(KIND.started, by && by !== p ? [p, by] : [p], { spot: LOTS[l].spot, n: -l, say: `${t.say}, in ${u ? shopName(s, u) : 'what was Pyne’s'}. Painted ${COLOR_SAYS[COLORS[color]]}`, why: [at(s, u, ENDED), P.why[p], P.got[p], by && by !== p ? begun(s, p, by) : 0, s.lately(P.lost[p], 700)] });
  if (had) leaveJob(s, p, 'quit', [e], 'for the shop', true, false); s.look(p, false); P.own[p] = IN_SHOP + u; P.retired[p] = 0; P.got[p] = e; P.why[p] = e; P.want[p] = WANT.rest; remember(s, p, e, 62, by); if (by && by !== p) { feel(s, p, by, 2, 3); feel(s, by, p, 1, 2); }
  line(s, l, LINE.use, USE.used, e); change(s, l, LINE.who, 0, p, e); line(s, l, LINE.sign, s.words.id(`${LAST[P.last[p]].toUpperCase()} ${t.sign}`), e); line(s, l, LINE.paint, color, e); line(s, l, LINE.trade, trade + 1, e); line(s, l, LINE.mend, Math.max(c, 7200), e);
  put(s, u, KEEPER, p); put(s, u, TRADE, trade); put(s, u, BEGAN, e); put(s, u, MONTH, monthNo(s.now)); put(s, u, NET, 60000); put(s, u, BAD, 0); put(s, u, MOST, 0); put(s, u, REV, at(s, u, REV) + 1); put(s, u, SAID, 0); replan(s, h, s.now); news(s, e, p, 'has opened a shop', 6, [p]);
}
/** Which sort they would open there, or -1 if nothing they know would do. */
function tradeOf(s: State, u: number, p: number): number { const l = SUITS[u].filter(k => s.people.skills[p] >> TRADE_IN[k].skill & 1); return l.length ? l[roll(l.length, s.seed, OPENS, s.lot(p), u)] : -1; }
/** Whoever has the shop next: a grown child who has been behind the counter since they could see over it, or whoever they are with. */
function heir(s: State, p: number): number { const P = s.people, l: number[] = []; for (let q = 64; q <= P.n; q++) if ((P.mother[q] === p || P.father[q] === p) && s.here(q) && s.age(q) > 18 && s.age(q) < 60 && inTown(s, q) && (!P.post[q] || P.want[q] === WANT.better) && !P.own[q] && !P.coming[q] && P.limit[q] < 2) l.push(q); return l[0] ?? 0; }

/** The first of the month, after everything else: who is still there, and who would like to be. */
export function street(s: State, m: number): void {
  const P = s.people, H = s.houses; for (let u = 0; u < UNITS.length; u++) {
    const p = at(s, u, KEEPER); if (p) {
      if (s.here(p) && P.own[p] === IN_SHOP + u && inTown(s, p) && P.limit[p] < 3 && s.age(p) < 78) continue;
      // It passes to somebody, or it ends.
      const e = P.why[p], gone = !s.here(p), next = heir(s, p); if (next) { const n = s.tell(KIND.started, gone ? [next] : [next, p], { spot: LOTS[UNITS[u]].spot, n: -UNITS[u], say: `has the shop now: ${TRADE_IN[at(s, u, TRADE)].say}`, why: [gone ? s.last(p, KIND.died) || s.last(p, KIND.left) : e, at(s, u, BEGAN)] }); if (P.own[p] >= IN_SHOP) P.own[p] = 0; if (!gone) { P.retired[p] = 1; replan(s, P.house[p]); } s.look(next, false); if (P.post[next]) leaveJob(s, next, 'quit', [n], 'for the shop', true, false); P.own[next] = IN_SHOP + u; P.got[next] = P.why[next] = n; put(s, u, KEEPER, next); put(s, u, BEGAN, n); line(s, UNITS[u], LINE.who, next, n); remember(s, next, n, 50, p); replan(s, P.house[next]); continue; }
      shuts(s, u, [gone ? s.last(p, KIND.died) || s.last(p, KIND.left) : e], ''); continue;
    }
    // Pyne's was not to be had at first, and neither was the baker's: one had a card in the window and the other had somebody's piano.
    const idle = dayOf(s.now) - at(s, u, FREE); if (!at(s, u, ENDED)) { const wait = u === 2 ? 0 : 500 + roll(2600, s.seed, WORD, u); if (dayOf(s.now) - dayOf(START) < wait) continue; const e = s.tell(KIND.told, [], { spot: LOTS[UNITS[u]].spot, n: -UNITS[u], say: `${shopName(s, u)} is for rent. ${['It says so in the window, under the other card', 'They have moved the piano', 'Mind the third board'][u]}` }); put(s, u, ENDED, e); put(s, u, FREE, dayOf(s.now)); line(s, UNITS[u], LINE.use, USE.offered, e); continue; }
    if (idle > 360 && !at(s, u, SAID)) { put(s, u, SAID, 1); put(s, u, ENDED, s.tell(KIND.nobody, [], { spot: LOTS[UNITS[u]].spot, n: -UNITS[u], say: `${shopName(s, u)}: the card has been in the window a year`, why: [at(s, u, ENDED)] })); }
    if (idle > 540 && wall(s, UNITS[u]).use === USE.offered && chance(20, 100, s.seed, WORD, u, m)) { const e = s.tell(KIND.shut, [], { spot: LOTS[UNITS[u]].spot, n: -UNITS[u], say: `${shopName(s, u)}: boards over the window`, why: [at(s, u, ENDED)] }); line(s, UNITS[u], LINE.use, USE.boarded, e); }
    if (idle < 70 || !chance(13 + Math.trunc(region(s) / 14), 100, s.seed, OPENS, u, m, 3)) continue;
    let best = 0, top = 0; const see = (q: number): void => { if (!s.here(q) || s.stays(q) || P.coming[q] || P.own[q] >= IN_SHOP || P.limit[q] > 1 || P.ill[q] > s.now || !inTown(s, q)) return; const a = s.age(q); if (a < 24 || a > 61 || P.post[q] && s.chief[s.posts.firm[P.post[q]]] === q || H.cash[P.house[q]] < 420000 || tradeOf(s, u, q) < 0) return; const v = 10 + s.temperOf(q, 4) * 3 + s.temperOf(q, PRIDE) * 2 + (P.seek[q] ? 24 : 0) + (P.want[q] === WANT.better ? 18 : 0) + (P.own[q] ? 14 : 0) + roll(30, s.seed, OPENS, s.lot(q), u, 4); if (v > top) { top = v; best = q; } };
    if (u === 1 && m > 48) see(castId('june')); for (let k = 0; k < 60; k++) { const q = s.anybody(OPENS, u, m, k + 5); if (q > 63) see(q); } if (top < 44) continue;
    s.diary.add(s.saturday(s.now + (20 + roll(40, s.seed, OPENS, s.lot(best), 5)) * DAY, s.lot(best)), HEART, WAKE.shop, u, best * 2, at(s, u, REV));
  }
}
/** The wake-up. */
export function counter(s: State, u: number, arg: number, rev: number): void { if (at(s, u, REV) !== rev) return; if (arg === SHUTS) { if (at(s, u, KEEPER)) shuts(s, u, lost(s, u), ''); } else opens(s, u, arg >> 1); }
export const keeping = (s: State): readonly { lot: number; keeper: number; trade: number; net: number; came: number; most: number }[] => UNITS.map((l, u) => ({ lot: l, keeper: at(s, u, KEEPER), trade: at(s, u, TRADE), net: at(s, u, NET), came: at(s, u, CAME), most: at(s, u, MOST) }));
