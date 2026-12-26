// Why, and what came of it. Everything in the record has its causes written
// beside it, as far as anybody knew them. This walks them: back from a chained
// gate to somebody deciding something, on from a decision to everybody it got
// to, and along one building page by page. Nothing in here changes anything.
//
// A cause is always written down before what it caused. So one pass down the
// list finds everything behind an event, by the shortest way, and one pass up
// it finds everything that followed.
import { START, YEAR } from '../clock.ts';
import { AT, DEAD, FIRMS, KIND, KINDS, NOBODY } from './codes.ts';
import type { Looker } from './day.ts';
import { crowd, placeId, view } from './fabric.ts';
import { HOMES, LOT, LOTS } from './lots.ts';
import { NO_FIRM, OWN, R_FROM, R_HOME, R_HOMEPREV, R_JOB, R_PID, R_PREV, readRow, rowAt } from './plan.ts';
import type { State } from './state.ts';
import type { Because, Chosen, Frame, History, Led, Reached, Stood, TownEvent, TownEventKind } from './types.ts';
import { event, home } from './views.ts';
import { head } from './walls.ts';

const time = (s: State, e: number): number => s.events.get(e, 0), kind = (s: State, e: number): number => s.events.get(e, 1) & 255;
const causes = (s: State, e: number): number => s.events.get(e, 1) >>> 24;

/** What somebody decided, as it was written down when they did. */
function chosen(s: State, e: number, far = 0): Chosen {
  const say = s.words.list[s.events.get(e, 3)], i = say.indexOf(' '); return { key: say.slice(0, i), option: say.slice(i + 1), event: e, t: time(s, e), who: s.cast.get(s.events.get(e, 4), 0), far };
}
export const decisions = (s: State): Chosen[] => Array.from(s.roots.slice(1, s.roots[0] + 1), e => chosen(s, e));

/** How many links from `e` to everything that is behind it, and by way of what. */
function behind(s: State, e: number): { far: Uint16Array; via: Int32Array; n: number } {
  const E = s.events, C = s.causes, far = new Uint16Array(e + 1), via = new Int32Array(e + 1); let n = 0; far[e] = 1;
  for (let x = e; x > 0; x--) { const d = far[x]; if (!d) continue; n++; for (let i = E.get(x, 5), z = i + causes(s, x); i < z; i++) { const c = C.get(i, 0); if (c && c < x && (!far[c] || far[c] > d + 1)) { far[c] = d + 1; via[c] = x; } } }
  return { far, via, n };
}
/** Back from something that happened to a decision: the one asked for, or else the nearest. If nobody decided it, to the earliest thing there is behind it. */
export function because(s: State, e: number, o: { to?: string; most?: number } = {}): Because {
  if (!(e > 0 && e <= s.events.n)) return { spine: [], ends: e === 0 ? 'first morning' : 'nobody wrote down why', choices: [], behind: 0 };
  const { far, via, n } = behind(s, e), choices = decisions(s).filter(c => c.event <= e && far[c.event]).map(c => ({ ...c, far: far[c.event] - 1 })).sort((a, b) => a.far - b.far || b.event - a.event), most = Math.max(2, Math.min(400, o.most ?? 60));
  let to = o.to ? choices.find(c => c.key === o.to)?.event ?? 0 : choices[0]?.event ?? 0; if (o.to && !to) return { spine: [event(s, e)!], ends: 'nobody wrote down why', choices, behind: n - 1 };
  const decided = to > 0; if (!to) { to = e; for (let x = 1; x < e; x++) if (far[x]) { to = x; break; } }
  const path: number[] = []; for (let x = to; x; x = x === e ? 0 : via[x]) path.push(x); path.reverse(); const cut = path.length > most, spine = (cut ? path.slice(0, most) : path).map(x => event(s, x)!);
  return { spine, ends: cut ? 'too far back' : decided ? 'decision' : time(s, to) <= START ? 'first morning' : 'nobody wrote down why', choices, behind: n - 1 };
}
/** On from something that happened: who it got to and when, in the order it got to them, and what it did to the place. */
export function led(s: State, from: number, most = 200): Led | undefined {
  const E = s.events, C = s.causes, n = E.n; if (!(from > 0 && from <= n)) return undefined; const far = new Uint16Array(n + 1), who = new Map<number, Reached>(), places = new Map<number, Led['places'][number]>(), years: number[] = [], t0 = time(s, from); let events = 0; far[from] = 1;
  for (let x = from + 1; x <= n; x++) {
    let d = 0; for (let i = E.get(x, 5), z = i + causes(s, x); i < z; i++) { const v = far[C.get(i, 0)]; if (v && (!d || v < d)) d = v; } if (!d) continue; far[x] = d + 1; events++; const t = time(s, x), y = Math.floor((t - t0) / YEAR); years[y] = (years[y] ?? 0) + 1;
    for (let i = E.get(x, 4), z = i + (E.get(x, 1) >>> 16 & 255); i < z; i++) { const p = s.cast.get(i, 0), r = who.get(p); if (r) r.times++; else who.set(p, { who: p, t, event: x, far: d, times: 1 }); }
  }
  const W = s.walls; for (let i = 1; i <= W.n; i++) { const e = W.get(i, 4), p = W.get(i, 1); if (e > from && far[e] && !places.has(p)) places.set(p, { id: placeId(p), t: time(s, e), event: e, far: far[e] - 1 }); }
  for (let y = 0; y < years.length; y++) years[y] ??= 0;
  return { from, events, years, people: [...who.values()].slice(0, most), everybody: who.size, places: [...places.values()].filter(p => p.id).slice(0, most), everywhere: places.size };
}

// ---- one person, at a minute
/** How somebody stood: whether they were here, behind which door, at what work and with whom, and the event that made each of those so. */
export function stood(s: State, p: number, t: number): Stood | undefined {
  const P = s.people; if (!(Number.isInteger(p) && p > 0 && p <= P.n) || P.fate[p] === NOBODY) return undefined; const r = rowAt(s, p, t), h = r ? s.days.get(r, R_HOME) : 0, job = r ? readRow(s, r) : null, last = { is: 0, home: 0, work: 0, partner: 0 }; let q = 0, met = false, later = 0;
  for (let c = P.tale[p]; c; c = s.cast.get(c, 2)) {
    const e = s.cast.get(c, 1), k = kind(s, e), pair = k === KIND.partnered || k === KIND.parted, other = pair ? s.cast.get(s.events.get(e, 4), 0) === p ? s.cast.get(s.events.get(e, 4) + 1, 0) : s.cast.get(s.events.get(e, 4), 0) : 0;
    if (time(s, e) > t) { if (pair) later = k === KIND.parted ? other : 0; if (pair && k === KIND.partnered) met = true; continue; }
    if (pair && !last.partner) { last.partner = e; q = k === KIND.partnered ? other : 0; } if (!last.home && HOMED.has(k)) last.home = e; if (!last.work && WORKED.has(k)) last.work = e; if (!last.is && CAME.has(k)) last.is = e;
  }
  if (!last.partner) q = later || (met ? 0 : P.partner[p]); if (q) { const x = rowAt(s, q, t); if (!x || !s.days.get(x, R_HOME)) q = 0; }
  const firm = r ? s.days.get(r, R_JOB) >>> 16 & 31 : NO_FIRM;
  return { who: p, is: h ? 'here' : !r ? 'not yet' : P.fate[p] === DEAD && P.gone[p] <= t ? 'died' : 'left', home: h ? { id: h, name: home(s, h)!.name } : null, work: h && (firm < FIRMS.length || job!.flags & OWN) ? { firm: FIRMS[firm] ?? '', role: job!.role } : null, partner: h ? q : 0, events: last };
}
const HOMED = new Set<number>([KIND.moved, KIND.arrived, KIND.evicted, KIND.born]), WORKED = new Set<number>([KIND.hired, KIND.quit, KIND.letgo, KIND.retired, KIND.started]), CAME = new Set<number>([KIND.arrived, KIND.born, KIND.died, KIND.left]);
/** Whoever it is that goes by the same luck, in this history. Nobody, if they never came. */
export function whose(s: State, lot: number): number { const P = s.people; if (lot > 0 && lot <= P.n && !P.lot[lot]) return lot; for (let p = 1; p <= P.n; p++) if (P.lot[p] === lot) return p; return 0; }

// ---- one building, from the first page
/** What anybody would want to be told first, if they could not be told all of it. */
const WEIGHT: Partial<Record<TownEventKind, number>> = { closed: 10, opened: 10, shut: 9, started: 9, policy: 7, evicted: 7, built: 6, storm: 6, letgo: 6, died: 6, gave: 6, mended: 5, moved: 5, arrived: 5, left: 5, told: 4, retired: 4, quit: 4, born: 4, partnered: 4, parted: 4, works: 4, played: 3, hired: 2 };
/** The works says more about itself than anybody else does, and not all of it matters as much. */
export const LOUDER: readonly (readonly [string, number])[] = [['own the works', 10], ['bought the works', 10], ['sold to people', 10], ['notice given', 9], ['the hands voted', 8], ['made an offer', 7], ['mail contract lost', 9], ['given out', 8], ['took the', 7], ['mail contract kept', 6], ['paid', 6], ['is down', 5], ['is late for', 3], ['is mended', 2]];
const weight = (s: State, e: number): number => { const k = KINDS[kind(s, e)]; if (k !== 'works') return WEIGHT[k] ?? 1; const say = s.words.list[s.events.get(e, 3)]; for (const [words, w] of LOUDER) if (say.includes(words)) return w; return 4; };
const YARD = new Set([AT.floor, AT.bayFour, AT.office, AT.hangarDoor, AT.catwalk, AT.gate, AT.court, AT.slip]);
const COMES = 1 << KIND.hired, GOES = 1 << KIND.quit | 1 << KIND.letgo | 1 << KIND.retired | 1 << KIND.died, ITS_OWN = new Set<number>([KIND.closed, KIND.opened, KIND.works]);
const firmAt = (s: State, p: number, t: number): number => { const r = rowAt(s, p, t); return r ? s.days.get(r, R_JOB) >>> 16 & 31 : 31; };
/** Everything that ever happened to a place, as event numbers, oldest first. */
function pages(s: State, place: number, since: number, until: number): number[] {
  const out = new Set<number>(), E = s.events, W = s.walls, home = place - HOMES, add = (e: number): void => { if (e) { const t = time(s, e); if (t >= since && t <= until) out.add(e); } }; for (let i = head(s, place); i; i = W.get(i, 0)) add(W.get(i, 4));
  if (home > 0) {
    // Whoever lived there, for as long as they did.
    const D = s.days, stays = new Map<number, [number, number][]>(); for (let r = s.homes.row[home]; r; r = D.get(r, R_HOMEPREV)) { const p = D.get(r, R_PID); let z = Infinity; for (let q = s.people.row[p]; q && q !== r; q = D.get(q, R_PREV)) z = D.get(q, R_FROM); const l = stays.get(p) ?? []; l.push([D.get(r, R_FROM), z]); stays.set(p, l); }
    const theirs = new Set<number>([KIND.born, KIND.died, KIND.left, KIND.arrived, KIND.moved, KIND.evicted, KIND.partnered, KIND.parted]);
    for (const [p, l] of stays) for (let c = s.people.tale[p]; c; c = s.cast.get(c, 2)) { const e = s.cast.get(c, 1), t = time(s, e); if (t < since) break; if (t <= until && theirs.has(kind(s, e)) && l.some(([a, z]) => t >= a - 1440 && t <= z)) out.add(e); }
    return [...out].sort((a, b) => a - b);
  }
  const l = LOTS[place], works = place === LOT.works, firm = l.firm, mine = (spot: number): boolean => works ? YARD.has(spot) : spot === l.spot;
  for (let e = 1; e <= E.n; e++) {
    const t = E.get(e, 0); if (t < since) continue; if (t > until) break; const code = E.get(e, 1), k = code & 255; if (E.get(e, 2) === -place && k !== KIND.hired) { out.add(e); continue; } if (firm < 0) continue; const spot = (code >>> 8 & 255) - 1;
    if (works && ITS_OWN.has(k)) out.add(e); else if (k === KIND.policy) { if (mine(spot)) out.add(e); }
    else if (k < 32 && (COMES | GOES) >>> k & 1 && (k === KIND.died || mine(spot))) { const p = code >>> 16 & 255 ? s.cast.get(E.get(e, 4), 0) : 0; if (p && (k === KIND.hired ? firmAt(s, p, t + 60 * 1440) : firmAt(s, p, t - 1)) === firm) out.add(e); }
  }
  return [...out].sort((a, b) => a - b);
}
/** The least of it goes first when there is too much, and it says how much went. */
export function history(s: State, place: number, o: { since?: number; until?: number; most?: number } = {}): History {
  const all = pages(s, place, o.since ?? -Infinity, o.until ?? Infinity), most = Math.max(1, Math.min(2000, o.most ?? 200)); let kept = all;
  if (all.length > most) { const w = all.map(e => weight(s, e)), n = new Int32Array(12); for (const x of w) n[x]++; let from = 11, room = most; while (from > 0 && n[from] <= room) room -= n[from--]; kept = all.filter((_, i) => w[i] > from || w[i] === from && room-- > 0); }
  return { id: placeId(place), pages: kept.map(e => event(s, e)!), left: all.length - kept.length };
}
/** The same place, a year at a time, latest first, each with what happened to it since the one before. For standing in front of it and watching it run back. */
export function reel(s: State, look: Looker, place: number, o: { from?: number; to?: number; step?: number; most?: number; pages?: number } = {}): Frame[] {
  const to = Math.min(s.now, o.to ?? s.now), from = Math.max(START, o.from ?? START), step = Math.max(1440, o.step ?? 364 * 1440), most = Math.min(200, o.most ?? 60), few = o.pages ?? 4, all = pages(s, place, from, to), out: Frame[] = [];
  let hi = all.length; for (let t = to; t >= from && out.length < most; t -= step) { let lo = hi; while (lo > 0 && time(s, all[lo - 1]) > t - step) lo--; const l = all.slice(lo, hi), top = [...l].sort((a, b) => weight(s, b) - weight(s, a) || b - a).slice(0, few).sort((a, b) => b - a); out.push({ t, place: view(s, place, crowd(s, look, t, false, place)), pages: top.map(e => event(s, e)!), more: l.length - top.length }); hi = lo; }
  return out;
}
/** Everybody who has ever had this front door, first to last, and from when. */
export function tenants(s: State, home: number): { who: number; from: number }[] { const D = s.days, first = new Map<number, number>(); for (let r = s.homes.row[home]; r; r = D.get(r, R_HOMEPREV)) if (D.get(r, R_HOME) === home) first.set(D.get(r, R_PID), D.get(r, R_FROM)); return [...first].map(([who, from]) => ({ who, from })).sort((a, b) => a.from - b.from || a.who - b.who); }
