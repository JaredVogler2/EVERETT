// What people know, who they had it from, and what they said they would do.
// A story always goes back to the event it is about and the eyes that saw it.
// Hearing it again from the same eyes, by however many mouths, adds nothing.
import { DAY, YEAR } from '../clock.ts';
import { roll, word } from '../dice.ts';
import { HERE, KIND, KINDS, TALK, WAKE } from './codes.ts';
import { BELIEFS_EACH, TIES_EACH } from './state.ts';
import type { State } from './state.ts';
import { feel, remember, slot } from './ties.ts';

export const F_WHO = 0, F_WHAT = 1, F_VALUE = 2, F_EVENT = 3, F_AT = 4, F_WEIGHT = 5;
const DELAY = word('word gets round'), LISTENER = word('who hears'), PASS = word('passes it on');
const eye = (p: number): number => 1 << (Math.imul(p, 0x9e3779b1) >>> 27);
/** Where p keeps what they know about an event, or -1. */
export function knows(s: State, p: number, root: number): number { const P = s.people, a = p * BELIEFS_EACH; for (let i = a, z = a + BELIEFS_EACH; i < z; i++) if (P.bFact[i] && P.bRoot[i] === root) return i; return -1; }
/** Something true happened, seen by some. Returns the fact. */
export function fact(s: State, subject: number, what: string, value: number, event: number, weight: number, seen: readonly number[]): number {
  const F = s.facts, f = F.add(); F.set(f, F_WHO, subject); F.set(f, F_WHAT, s.words.id(what)); F.set(f, F_VALUE, value); F.set(f, F_EVENT, event); F.set(f, F_AT, s.now); F.set(f, F_WEIGHT, weight);
  for (const p of seen) if (s.here(p)) { hold(s, p, f, value, 100, 0, eye(p)); spread(s, p, f, 0); }
  return f;
}
/** How much room a belief is worth keeping. */
const keep = (s: State, f: number, sure: number, t: number): number => s.facts.get(f, F_WEIGHT) * (40 + sure) - Math.floor((s.now - t) / (30 * DAY)) * 12;
/** p comes to believe something. True when it was news, or when somebody else's eyes bear it out. */
export function hold(s: State, p: number, f: number, value: number, sure: number, from: number, eyes: number): boolean {
  const P = s.people, root = s.facts.get(f, F_EVENT); let i = knows(s, p, root);
  if (i >= 0) {
    if (!from) { P.bFrom[i] = 0; P.bSure[i] = 100; P.bValue[i] = value; P.bEyes[i] |= eyes; return true; }
    if ((P.bEyes[i] & eyes) === eyes) return false;
    P.bEyes[i] |= eyes; P.bSure[i] = Math.min(P.bFrom[i] ? 97 : 100, 100 - Math.floor((100 - P.bSure[i]) * (100 - sure) / 100)); P.bAt[i] = s.now; if (P.bFrom[i]) P.bFrom[i] = from;      // whoever said it last, and when, go together
    if (P.bValue[i] !== value && sure > P.bSure[i]) P.bValue[i] = value; return true;
  }
  const a = p * BELIEFS_EACH; let at = -1, low = 1e9;
  for (let k = a, z = a + BELIEFS_EACH; k < z; k++) { if (!P.bFact[k]) { at = k; break; } const w = keep(s, P.bFact[k], P.bSure[k], P.bAt[k]); if (w < low) { low = w; at = k; } }
  if (P.bFact[at] && low >= keep(s, f, sure, s.now)) return false;
  P.bFact[at] = f; P.bValue[at] = value; P.bSure[at] = sure; P.bFrom[at] = from; P.bRoot[at] = root; P.bEyes[at] = eyes; P.bAt[at] = s.now; return true;
}
/** A story starts looking for somebody to hear it. */
function spread(s: State, p: number, f: number, hop: number): void { if (hop > 4) return; const t = s.now + 240 + roll(8400, s.seed, DELAY, s.lot(p), s.tag(f), hop); s.diary.add(t, TALK, WAKE.rumour, p, f * 8 + hop, 0, p); }
/** One person tells one other. Returns how sure the listener now is, or 0 when nothing changed. */
export function pass(s: State, p: number, q: number, f: number, said?: number): number {
  const P = s.people, F = s.facts, root = F.get(f, F_EVENT), i = knows(s, p, root); if (i < 0 || p === q) return 0;
  const k = slot(s, q, p), trust = k >= 0 ? P.tTrust[k] : 30, sure = Math.max(1, Math.floor((said ?? P.bSure[i]) * (60 + 0.35 * trust) / 100)), was = knows(s, q, root) >= 0;
  if (!hold(s, q, f, P.bValue[i], sure, p, P.bEyes[i])) return 0;
  if (!was && F.get(f, F_WHO) !== q) feel(s, q, F.get(f, F_WHO), 0, s.facts.get(f, F_WEIGHT) > 6 ? 0 : -1, 0, false, root); return P.bSure[knows(s, q, root)];
}
/** The wake-up: somebody finds a chance to say it. */
export function rumour(s: State, p: number, arg: number): void {
  if (!s.here(p)) return;
  const f = arg >> 3, hop = arg & 7, P = s.people, F = s.facts, subject = F.get(f, F_WHO), i = knows(s, p, F.get(f, F_EVENT)); if (i < 0) return;
  const shy = 9 - s.temperOf(p, 2), start = roll(TIES_EACH, s.seed, LISTENER, s.lot(p), s.tag(f)), a = p * TIES_EACH; let told = 0;
  for (let k = 0; k < TIES_EACH && told < 2; k++) {
    const at = a + (start + k * 5) % TIES_EACH, q = P.tTo[at]; if (!q || q === subject || !s.here(q) || P.tWarm[at] < 38 + shy * 2) continue;
    const sure = pass(s, p, q, f); if (!sure) continue; told++;
    if (sure > 25 && roll(100, s.seed, PASS, s.lot(q), s.tag(f), hop) < sure * 7 / 10 + s.temperOf(q, 2) * 2) spread(s, q, f, hop + 1);
  }
}
/** The town hears about something. Who saw it decides who can say so. */
export function news(s: State, e: number, subject: number, what: string, weight: number, seen: number[], value = 1): number {
  const P = s.people, list = new Set(seen); for (const p of seen) { const h = P.house[p]; if (h) for (const q of s.members(h)) if (s.age(q) >= 8) list.add(q); }
  return fact(s, subject, what, value, e, weight, [...list].sort((a, b) => a - b).slice(0, 6));
}
/** Old news goes. Called once a year for each person. */
export function fade(s: State, p: number): void {
  const P = s.people, a = p * BELIEFS_EACH;
  for (let i = a, z = a + BELIEFS_EACH; i < z; i++) if (P.bFact[i] && P.bFrom[i] && s.now - P.bAt[i] > 2 * YEAR && s.facts.get(P.bFact[i], F_WEIGHT) < 9) { P.bFact[i] = 0; P.bRoot[i] = 0; P.bSure[i] = 0; P.bFrom[i] = 0; P.bEyes[i] = 0; }
}

// ---- promises
export function promise(s: State, from: number, to: number, what: string, due: number, cents = 0, why: number[] = []): number {
  const V = s.vows, v = V.add(); V.from[v] = from; V.to[v] = to; V.what[v] = s.words.id(what); V.made[v] = s.now; V.due[v] = due; V.cents[v] = cents;
  V.event[v] = s.tell(KIND.promised, [from, to], { spot: s.spotOf(from), n: v, say: what, why }); s.diary.add(due, TALK, WAKE.vow, v, 0, 0, v); return v;
}
export function settle(s: State, v: number, kept: boolean, why: number[] = []): number {
  const V = s.vows, P = s.people, a = V.from[v], b = V.to[v], warm = s.temperOf(b, 0) - 4;
  const e = V.answer[v] = s.tell(kept ? KIND.kept : KIND.broken, [a, b], { spot: s.spotOf(b), n: v, say: s.words.list[V.what[v]], why: [V.event[v], ...why] }); V.state[v] = kept ? 1 : 2;
  if (P.fate[b] !== HERE) return e;
  if (kept) feel(s, b, a, 10, 6, -6); else { feel(s, b, a, -22 + warm, -9, 14); remember(s, b, e, -40, a); if (s.here(a)) remember(s, a, e, -25, b); news(s, e, a, 'broke a promise', 6, [b]); }
  if (kept) remember(s, b, e, 25, a);
  return e;
}
/** The wake-up: nobody said it was done, so it was not. */
export function lapsed(s: State, v: number): void { if (s.vows.state[v]) return; if (!s.here(s.vows.from[v]) || !s.here(s.vows.to[v])) { s.vows.state[v] = 3; return; } if (s.vows.due[v] > s.now) { s.diary.add(s.vows.due[v], TALK, WAKE.vow, v, 0, 0, v); return; } settle(s, v, false); }
export const kindName = (k: number): string => KINDS[k];
