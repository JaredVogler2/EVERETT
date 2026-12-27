// What anybody may ask. Nothing in here changes the town or draws a number
// that something else will need.
import { DAY, YEAR } from '../clock.ts';
import type { Skill } from '../cast.ts';
import { AWAY, DEAD, FIRMS, HERE, KINDS, NOBODY, PRONOUNS, SKILLS, SPOT_IDS, TIES, WAKE, WANT, WANTS } from './codes.ts';
import { FIRST, LAST } from './names.ts';
import { BELIEFS_EACH, COUNTED, MEMORIES_EACH, TIES_EACH } from './state.ts';
import type { State } from './state.ts';
import { FERRY_MINUTES, FERRY_SEATS, FIRST_OVER, FROM_YARD, LAUNCH, LAUNCH_OVER, LAUNCH_SEATS, wayOver, WAYS, WEEKEND_BOATS } from './travel.ts';
import { houseHunt, party, WORDS } from './life.ts';
import type { Application, Belief, Census, Fact, HomeView, JobView, PersonView, Plate, Promised, Sailing, TownEvent, TownEventKind } from './types.ts';

// ---- what happened
export function event(s: State, e: number): TownEvent | undefined {
  if (!Number.isInteger(e) || e < 1 || e > s.events.n) return undefined;
  const E = s.events, code = E.get(e, 1), spot = (code >>> 8 & 255) - 1, who = code >>> 16 & 255, why = code >>> 24, c = E.get(e, 4), w = E.get(e, 5), n = E.get(e, 2), say = E.get(e, 3);
  const out: TownEvent = { id: e, t: E.get(e, 0), kind: KINDS[code & 255], who: [], why: [] };
  for (let i = 0; i < who; i++) out.who.push(s.cast.get(c + i, 0)); for (let i = 0; i < why; i++) out.why.push(s.causes.get(w + i, 0));
  if (spot >= 0) out.spot = SPOT_IDS[spot]; if (n) out.n = n; if (say) out.note = s.words.list[say]; return out;
}
/** Oldest first. With a limit, the latest that many. */
export function events(s: State, q: { since?: number; until?: number; who?: number; kinds?: TownEventKind[]; limit?: number } = {}): TownEvent[] {
  const E = s.events, since = q.since ?? -Infinity, until = q.until ?? Infinity, most = q.limit ?? Infinity, out: number[] = []; let want = 0, more = 0;
  if (q.kinds) for (const k of q.kinds) { const i = KINDS.indexOf(k); if (i < 32) want |= 1 << i; else more |= 1 << i - 32; }
  const fits = (e: number): boolean => { if (!q.kinds) return true; const k = E.get(e, 1) & 255; return k < 32 ? (want >>> k & 1) === 1 : (more >>> k - 32 & 1) === 1; };
  if (most <= 0) return [];
  if (q.who !== undefined) { if (!(q.who > 0 && q.who <= s.people.n)) return []; for (let c = s.people.tale[q.who]; c && out.length < most; c = s.cast.get(c, 2)) { const e = s.cast.get(c, 1), t = E.get(e, 0); if (t < since) break; if (t <= until && fits(e)) out.push(e); } }
  else {
    let lo = 0, hi = E.n; while (lo < hi) { const m = lo + hi + 1 >> 1; if (E.get(m, 0) <= until) lo = m; else hi = m - 1; }
    for (let e = lo; e > 0 && out.length < most; e--) { if (E.get(e, 0) < since) break; if (fits(e)) out.push(e); }
  }
  return out.reverse().map(e => event(s, e)!);
}

// ---- somebody
export function home(s: State, h: number): HomeView | null { if (!Number.isInteger(h) || h < 1 || h > s.homes.n) return null; const B = s.homes; return { id: h, spot: SPOT_IDS[B.spot[h]], name: s.words.list[B.name[h]], rent: B.rent[h], owner: B.owner[h], rooms: B.rooms[h] }; }
export function job(s: State, j: number): JobView | null { if (!j) return null; const J = s.posts; return { firm: FIRMS[J.firm[j]], role: s.words.list[J.name[j]], spot: SPOT_IDS[J.spot[j]], start: J.start[j], end: J.end[j], wage: J.wage[j], since: J.since[j], apprentice: J.learner[j] === 1 }; }
export function person(s: State, p: number): PersonView | undefined {
  const P = s.people, H = s.houses; if (!Number.isInteger(p) || p < 1 || p > P.n || P.fate[p] === NOBODY) return undefined;
  const h = P.house[p], fate = P.fate[p], until = fate === DEAD ? P.gone[p] : s.now, skills: Skill[] = [], ties: PersonView['ties'] = [], memories: PersonView['memories'] = [], temper = [0, 1, 2, 3, 4].map(i => s.temperOf(p, i)) as PersonView['temper'];
  for (let i = 0; i < SKILLS.length; i++) if (P.skills[p] >> i & 1) skills.push(SKILLS[i]);
  for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) if (P.tTo[i]) {
    // A tie remembers where two people met even after one of them leaves.
    const q = P.tTo[i], kind = TIES[P.tKind[i]];
    const tie: PersonView['ties'][number] = { to: q, kind, trust: P.tTrust[i], warmth: P.tWarm[i], strain: P.tStrain[i], met: P.tMet[i] };
    if (kind === 'housemate' && (!h || h !== P.house[q]) ||
        kind === 'colleague' && (!P.post[p] || !P.post[q] || s.posts.firm[P.post[p]] !== s.posts.firm[P.post[q]]) ||
        kind === 'neighbour' && (!h || !P.house[q] || s.spotOf(p) !== s.spotOf(q))) {
      tie.kind = 'acquaintance'; tie.former = kind;
    }
    ties.push(tie);
  }
  ties.sort((a, b) => b.warmth - a.warmth || a.to - b.to);
  for (let i = p * MEMORIES_EACH, z = i + MEMORIES_EACH; i < z; i++) if (P.mEvent[i]) memories.push({ event: P.mEvent[i], t: s.events.get(P.mEvent[i], 0), tone: P.mTone[i], with: P.mWith[i] });
  memories.sort((a, b) => b.t - a.t || b.event - a.event);
  const w = P.want[p], sore = w === WANT.mend ? ties.reduce((a, b) => b.strain > a.strain ? b : a, { to: 0, strain: 20 }).to : 0, about = P.about[p] || (w === WANT.care ? s.members(h).find(q => s.age(q) < 5 && (P.mother[q] === p || P.father[q] === p)) ?? 0 : sore);
  return {
    id: p, first: FIRST[P.first[p]], last: LAST[P.last[p]], pron: PRONOUNS[P.pron[p]], age: Math.floor((until - P.born[p]) / YEAR), born: P.born[p], ...(fate === DEAD ? { died: P.gone[p] } : fate === AWAY ? { left: P.gone[p] } : {}),
    home: h ? home(s, H.home[h]) : null, household: h ? s.members(h) : [], job: job(s, P.post[p]), skills, temper, car: h > 0 && H.car[h] > 0, cash: h ? Math.floor(H.cash[h]) : 0, short: h ? H.short[h] + H.owed[h] : 0, health: P.health[p],
    want: { kind: WANTS[w], about, ...(P.where[p] ? { spot: SPOT_IDS[P.where[p] - 1] } : {}) }, ties, memories,
  };
}
export function living(s: State): number[] { const P = s.people, out: number[] = []; for (let p = 1; p <= P.n; p++) if (P.fate[p] === HERE) out.push(p); return out; }
const VIA = [undefined, 'room', 'phone', 'notice'] as const;
export function beliefs(s: State, p: number): Belief[] {
  const P = s.people, out: Belief[] = []; if (!Number.isInteger(p) || p < 1 || p > P.n) return out;
  for (let i = p * BELIEFS_EACH, z = i + BELIEFS_EACH; i < z; i++) if (P.bFact[i]) out.push({ fact: P.bFact[i], value: P.bValue[i], sure: P.bSure[i], from: P.bFrom[i], root: P.bRoot[i], t: P.bAt[i], ...(P.bVia[i] ? { via: VIA[P.bVia[i]] } : {}) });
  return out.sort((a, b) => b.t - a.t || b.fact - a.fact);
}
export function fact(s: State, f: number): Fact | undefined { const F = s.facts; if (!Number.isInteger(f) || f < 1 || f > F.n) return undefined; return { id: f, subject: F.get(f, 0), what: s.words.list[F.get(f, 1)], value: F.get(f, 2), root: F.get(f, 3), t: F.get(f, 4), weight: F.get(f, 5) }; }
const STATES = ['open', 'kept', 'broken', 'forgiven'] as const, ANSWERS = ['waiting', 'accepted', 'refused', 'withdrawn'] as const;
export function promised(s: State, v: number): Promised | undefined { const V = s.vows; if (!Number.isInteger(v) || v < 1 || v > V.n) return undefined; return { id: v, from: V.from[v], to: V.to[v], what: s.words.list[V.what[v]], made: V.made[v], due: V.due[v], state: STATES[V.state[v]], event: V.event[v], ...(V.answer[v] ? { answer: V.answer[v] } : {}) }; }
export function applications(s: State, q: { who?: number; since?: number; limit?: number } = {}): Application[] {
  const A = s.asks, out: Application[] = [], most = q.limit ?? Infinity; for (let a = A.n; a > 0 && out.length < most; a--) { if (q.since !== undefined && A.t[a] < q.since) break; if (q.who !== undefined && A.who[a] !== q.who) continue; out.push({ id: a, who: A.who[a], firm: FIRMS[A.firm[a]], trade: SKILLS[A.skill[a] - 1], t: A.t[a], state: ANSWERS[A.state[a]], event: A.event[a], ...(A.state[a] ? { decided: A.decided[a], why: s.words.list[A.say[a]], answer: A.answer[a] } : {}) }); }
  return out.reverse();
}

/** What somebody has on their mind. Reads the diary for plans that still stand. */
export function plate(s: State, p: number): Plate | undefined {
  const P = s.people, H = s.houses, V = s.vows, A = s.asks, D = s.diary, F = s.facts; if (!s.here(p)) return undefined; const h = P.house[p], m = s.members(h), out: Plate = { promises: [], applied: [], short: H.owed[h], ill: m.filter(q => P.ill[q] > s.now), heard: [], news: [] };
  for (let v = 1; v <= V.n; v++) if (!V.state[v] && (V.from[v] === p || V.to[v] === p)) out.promises.push(promised(s, v)!);
  for (let a = A.n; a > 0; a--) if (A.who[a] === p && !A.state[a]) out.applied.unshift(...applications(s, { who: p, since: A.t[a] }).filter(x => x.id === a));
  const j = P.coming[p], d = j ? D.find(WAKE.start, p, i => D.arg[i] === j) : 0; if (d) { const w = job(s, j)!; out.starting = { firm: w.firm, role: w.role, spot: w.spot, start: w.start, end: w.end, wage: w.wage, from: D.time(d) }; }
  const hunt = houseHunt(s, p, P.partner[p]); if (hunt) out.lookingTogether = { t: hunt, with: P.partner[p] };
  for (const q of m) { const i = D.find(WAKE.leave, q, k => D.arg[k] > 2 && D.rev[k] === P.rBody[q]); if (!i) continue; const t = D.time(i), who = party(s, q); if (!who.includes(p) || who.some(x => P.stay[x] > t) || out.leaving && out.leaving.t <= t) continue; out.leaving = { t, why: WORDS[D.arg[i]] }; }
  // So, unless something has happened since that says otherwise.
  const so = (b: Belief): boolean => { const f = b.fact; for (let k = F.n; k > f; k--) if (F.get(k, 0) === F.get(f, 0) && F.get(k, 1) === F.get(f, 1)) return F.get(k, 2) === b.value; return F.get(f, 2) === b.value; };
  for (const b of beliefs(s, p)) if (b.from && s.now - b.t <= 60 * DAY) out.heard.push({ belief: b, true: so(b) });
  const seen = new Set<number>(), since = s.now - 30 * DAY; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) for (let c = P.tTo[i] ? P.tale[P.tTo[i]] : 0; c; c = s.cast.get(c, 2)) { const e = s.cast.get(c, 1); if (s.events.get(e, 0) < since) break; seen.add(e); }
  for (const e of [...seen].sort((a, b) => b - a)) { if (out.news.length > 11) break; const x = event(s, e)!; if (!x.who.includes(p) && x.kind !== 'met' && x.kind !== 'told') out.news.push(x); } return out;
}

// ---- the crossing
const over = (i: number): number => i === LAUNCH ? LAUNCH_OVER : 8 + i;
/** Average riders on one run over the last three counts, the same as a quarter of a year. */
export function ridersOn(s: State, run: number, counts = 3): number { const n = Math.min(counts, s.tally[COUNTED]); if (!n) return 0; let sum = 0; for (let k = 1; k <= n; k++) sum += s.riders[run * 12 + (s.tally[COUNTED] - k) % 12]; return Math.round(sum / n); }
/** Every departure on the board, from the yard and from the town, in the order they leave. A sailing that does not run is still painted there, with a line through it. */
export function sailings(s: State): Sailing[] {
  const out: Sailing[] = [], one = (i: number, from: 'yardPierHead' | 'landing', at: number, run: number): void => { const running = (s.mask >> i & 1) === 1; out.push({ from, at, seats: i === LAUNCH ? LAUNCH_SEATS : FERRY_SEATS, days: WEEKEND_BOATS >> i & 1 ? 'all' : 'week', running, riders: running ? ridersOn(s, run) : 0 }); };
  one(0, 'landing', FROM_YARD[0] - FERRY_MINUTES - 6, FIRST_OVER); FROM_YARD.forEach((at, i) => { one(i, 'yardPierHead', at, i); if (i === LAUNCH) one(i, 'landing', at - 20, LAUNCH_OVER); else if (i < LAUNCH - 1) one(i, 'landing', at + FERRY_MINUTES + 6, over(i)); });
  return out.sort((a, b) => a.at - b.at);
}

// ---- everybody at once
/** Somebody who is fond of people in at least three districts, their own not being all of it, ties the town together. */
export function bridges(s: State): number[] {
  const P = s.people, out: number[] = []; for (let p = 1; p <= P.n; p++) { if (P.fate[p] !== HERE) continue; const own = s.spotOf(p); let seen = 1 << own, far = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (!q || P.fate[q] !== HERE || P.tWarm[i] < 50) continue; const o = s.spotOf(q); if (o >= 0 && !(seen >> o & 1)) { seen |= 1 << o; far++; } } if (far >= 2) out.push(p); } return out;
}
/** Lives alone, and has hardly anybody. */
export function solitary(s: State): number[] {
  const P = s.people, out: number[] = []; for (let p = 1; p <= P.n; p++) { if (P.fate[p] !== HERE || s.houses.size[P.house[p]] !== 1) continue; let n = 0; for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) if (P.tTo[i] && P.fate[P.tTo[i]] === HERE && P.tWarm[i] >= 45) n++; if (n <= 2) out.push(p); } return out;
}
export function census(s: State): Census {
  const P = s.people, H = s.houses, B = s.homes, c: Census = { t: s.now, living: 0, everLived: 0, households: 0, homes: 0, vacant: 0, working: 0, seeking: 0, children: 0, retired: 0, carless: 0, meanTies: 0, bridges: 0, solitary: 0, events: s.events.n, pending: s.diary.pending, worksOpen: s.works.open, sailings: 0, crossing: WAYS[wayOver(s.mask)], short: 0 }; let ties = 0;
  for (let p = 1; p <= P.n; p++) {
    if (P.fate[p] === NOBODY) continue; c.everLived++; if (P.fate[p] !== HERE) continue; c.living++; if (P.post[p] || P.own[p]) c.working++; else if (P.seek[p]) c.seeking++; else if (s.age(p) < 18) c.children++; else if (P.retired[p]) c.retired++;
    for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) if (P.tTo[i]) ties++;
  }
  for (let h = 1; h <= H.n; h++) if (H.home[h] && H.size[h]) { c.households++; if (!H.car[h]) c.carless++; if (H.short[h] || H.owed[h]) c.short++; }
  for (let h = 1; h <= B.n; h++) if (!B.kind[h]) { c.homes++; if (!B.house[h]) c.vacant++; }
  c.meanTies = Math.round(ties * 10 / Math.max(1, c.living)) / 10; c.bridges = bridges(s).length; c.solitary = solitary(s).length; for (let i = 0; i <= LAUNCH; i++) if (s.mask >> i & 1) c.sailings++;
  return c;
}
/** Every cent there is, and where it is. The last number never moves. */
export function money(s: State): { households: number; firms: number; outside: number; works: number; all: number } {
  let households = 0, firms = 0; for (let h = 1; h <= s.houses.n; h++) households += s.houses.cash[h]; const A = s.account; for (let f = 0; f < FIRMS.length; f++) firms += A[f];
  return { households, firms, outside: A[FIRMS.length], works: A[FIRMS.length + 1], all: households + firms + A[FIRMS.length] + A[FIRMS.length + 1] };
}
