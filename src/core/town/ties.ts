// How people hold one another. Each side keeps its own account, and nobody can
// keep up with more than twelve people.
import { DAY, dayOf, YEAR } from '../clock.ts';
import { bits, chance, roll, still, word } from '../dice.ts';
import { HEART, HERE, KIND, TIE, WAKE } from './codes.ts';
import { MEMORIES_EACH, TIES_EACH } from './state.ts';
import type { State } from './state.ts';

const clamp = (n: number, lo: number, hi: number): number => n < lo ? lo : n > hi ? hi : n;
/** Where p keeps q, or -1. */
export function slot(s: State, p: number, q: number): number { const T = s.people.tTo, a = p * TIES_EACH; for (let i = a, z = a + TIES_EACH; i < z; i++) if (T[i] === q) return i; return -1; }
const KIN = TIE.sibling;
/** How hard it would be to lose sight of them. Nobody forgets somebody they are not speaking to. */
const worth = (s: State, i: number): number => { const P = s.people, k = P.tKind[i]; return (k <= KIN ? 1000 : k === TIE.housemate ? 40 : 0) + P.tWarm[i] + (P.tTrust[i] >> 1) + (P.tStrain[i] >> (k === TIE.rival ? 0 : 2)); };
/** p gets to know q, or knows them better. The nearer name wins. Returns the slot, or -1 when there is no room for them. */
export function tie(s: State, p: number, q: number, kind: number, trust: number, warm: number, strain = 0, met = s.now, why = 0): number {
  if (p === q || !p || !q) return -1;
  const P = s.people; let i = slot(s, p, q);
  if (i >= 0) {
    if (kind < P.tKind[i] || P.tKind[i] === TIE.acquaintance || P.tKind[i] === TIE.rival && kind <= TIE.housemate) P.tKind[i] = kind;
    P.tTrust[i] = Math.max(P.tTrust[i], trust); if (why && warm > P.tWarm[i]) P.tLast[i] = why; P.tWarm[i] = Math.max(P.tWarm[i], warm); P.tStrain[i] = Math.max(P.tStrain[i], strain); P.tMet[i] = Math.max(P.tMet[i], met); return i;
  }
  i = slot(s, p, 0);
  if (i < 0) {
    let low = 1e9; for (let k = p * TIES_EACH, z = k + TIES_EACH; k < z; k++) { const w = worth(s, k); if (w < low) { low = w; i = k; } }
    if (low >= (kind <= KIN ? 1000 : kind === TIE.housemate ? 40 : 0) + warm + (trust >> 1)) return -1;
  }
  P.tTo[i] = q; P.tKind[i] = kind; P.tTrust[i] = trust; P.tWarm[i] = warm; P.tStrain[i] = strain; P.tMet[i] = met; P.tWhy[i] = why || s.since[0] || 0; P.tLast[i] = 0; return i;
}
export function both(s: State, p: number, q: number, kind: number, trust: number, warm: number, met = s.now, why = 0): void {
  const other = kind === TIE.parent ? TIE.child : kind === TIE.child ? TIE.parent : kind;
  tie(s, p, q, kind, trust, warm, 0, met, why); tie(s, q, p, other, clamp(trust + roll(17, s.seed, BOTH, s.lot(p), s.lot(q)) - 8, 0, 100), clamp(warm + roll(17, s.seed, BOTH, s.lot(p), s.lot(q), 1) - 8, 0, 100), 0, met, why);
}
const BOTH = word('both sides');
/** p's opinion of q moves, because of `by`. Strangers become acquaintances if it moves enough to notice. */
export function feel(s: State, p: number, q: number, trust: number, warm: number, strain = 0, met = true, by = s.events.n > s.fresh ? s.events.n : 0): void {
  if (!p || !q || p === q) return;
  let i = slot(s, p, q); if (i < 0) { if (Math.abs(trust) + Math.abs(warm) + strain < 8) return; const b = slot(s, q, p); i = tie(s, p, q, TIE.acquaintance, 40, 25, 0, met || b < 0 ? s.now : s.people.tMet[b]); if (i < 0) return; }
  const P = s.people; P.tTrust[i] = clamp(P.tTrust[i] + trust, 0, 100); P.tWarm[i] = clamp(P.tWarm[i] + warm, 0, 100); P.tStrain[i] = clamp(P.tStrain[i] + strain, 0, 100); if (by) P.tLast[i] = by; if (met) saw(s, p, q, s.now);
}
/** Two people met. It was the same minute for both of them, whatever either of them made of it. */
function saw(s: State, p: number, q: number, t: number): void { const P = s.people; for (const i of [slot(s, p, q), slot(s, q, p)]) if (i >= 0) P.tMet[i] = Math.max(P.tMet[i], t); }
export function forget(s: State, i: number): void { const P = s.people; P.tTo[i] = 0; P.tKind[i] = 0; P.tTrust[i] = 0; P.tWarm[i] = 0; P.tStrain[i] = 0; P.tMet[i] = 0; P.tWhy[i] = P.tLast[i] = 0; }
/** What first put p and q in the same place, if either of them still has it. */
export function begun(s: State, p: number, q: number): number { const i = slot(s, p, q), k = slot(s, q, p); return i >= 0 && s.people.tWhy[i] || k >= 0 && s.people.tWhy[k] || 0; }
/** The same, and the last thing that passed between them. */
export function between(s: State, p: number, q: number): number[] { const i = slot(s, p, q), k = slot(s, q, p), T = s.people.tLast; return [begun(s, p, q), Math.max(i >= 0 ? T[i] : 0, k >= 0 ? T[k] : 0)]; }
/** Every kind of kin, worked out from who their parents are. */
export function kinTies(s: State, p: number): void {
  const P = s.people, m = P.mother[p], f = P.father[p];
  for (const q of [m, f]) if (q) { const old = slot(s, p, q); if (old < 0 || P.tKind[old] !== TIE.parent) both(s, p, q, TIE.parent, 78, 82); }
  if (P.partner[p]) both(s, p, P.partner[p], TIE.partner, 80, 82);
}

/** Who has a claim on what somebody leaves: whoever they were with, then children, parents, brothers and sisters. */
export function heirs(s: State, p: number): number[] {
  const P = s.people, out: number[] = []; for (const kind of [TIE.partner, TIE.child, TIE.parent, TIE.sibling]) for (let i = p * TIES_EACH, z = i + TIES_EACH; i < z; i++) { const q = P.tTo[i]; if (P.tKind[i] === kind && s.here(q) && P.house[q] && s.age(q) > 17 && !out.includes(q)) out.push(q); } return out;
}

// ---- remembering
/** Something stuck. The faintest memory makes room for it. */
export function remember(s: State, p: number, event: number, tone: number, about: number): void {
  if (!p || !event) return;
  const P = s.people, a = p * MEMORIES_EACH; let at = -1, low = 1e9;
  for (let i = a, z = a + MEMORIES_EACH; i < z; i++) { if (!P.mEvent[i]) { at = i; break; } const w = Math.abs(P.mTone[i]) * 4 - Math.floor((s.now - s.events.get(P.mEvent[i], 0)) / YEAR) * 9; if (w < low) { low = w; at = i; } }
  if (P.mEvent[at] && low >= Math.abs(tone) * 4) return;
  P.mEvent[at] = event; P.mTone[at] = clamp(tone, -100, 100); P.mWith[at] = about;
}

// ---- a year passing between people
const DRIFT = word('drift'), FELL = word('fell out'), MEND = word('made up'), NEAR = word('near'), WHO = word('who they meet'), PROMOTE = word('became friends'), KEEPS = word('keeps up with');
/** Once a year each person's ties settle: people they still see come closer, people they do not see fade. */
export function season(s: State, p: number): void {
  const P = s.people, y = Math.floor(s.now / YEAR), a = p * TIES_EACH, home = s.spotOf(p), firm = P.post[p] ? s.posts.firm[P.post[p]] + 1 : 0;
  for (let i = a, z = a + TIES_EACH; i < z; i++) {
    const q = P.tTo[i]; if (!q) continue;
    const k = P.tKind[i], fate = P.fate[q], gone = P.gone[q];
    if (fate !== HERE) { if (k > KIN && s.now - gone > 3 * YEAR) forget(s, i); else { P.tStrain[i] = Math.max(0, P.tStrain[i] - 8); if (k > KIN) P.tWarm[i] = Math.max(0, P.tWarm[i] - 6); } continue; }
    const together = P.house[q] === P.house[p], near = together || firm && P.post[q] && s.posts.firm[P.post[q]] + 1 === firm || s.spotOf(q) === home || k <= KIN || k === TIE.friend && chance(34 + s.temperOf(p, 2) * 3 + (P.tWarm[i] > 64 ? 22 : 0), 100, s.seed, KEEPS, s.lot(p), s.lot(q), y);
    const w = roll(9, s.seed, DRIFT, s.lot(p), s.lot(q), y);
    if (near) {
      const ago = roll(20 * 760, s.seed, DRIFT, s.lot(p), s.lot(q), y + 1000); saw(s, p, q, (dayOf(s.now) - 1 - Math.floor(ago / 760)) * DAY + 500 + ago % 760);
      const drift = (w > 5 ? 3 : w > 1 ? 1 : -3) + (s.temperOf(p, 2) - 4 >> 1); P.tWarm[i] = clamp(P.tWarm[i] + drift, 5, k <= KIN ? 100 : 88); P.tTrust[i] = clamp(P.tTrust[i] + (w > 6 ? 2 : w === 0 ? -3 : 0), 0, 100);
      P.tStrain[i] = clamp(P.tStrain[i] + (together ? 1 : 0) - 3 - (w > 4 ? 3 : 0), 0, 100);
    } else { P.tWarm[i] = clamp(P.tWarm[i] - 4 - (w >> 1), 0, 100); P.tStrain[i] = clamp(P.tStrain[i] - 5, 0, 100); }
    if (k > TIE.friend && P.tWarm[i] < 14 && k !== TIE.rival || k === TIE.friend && P.tWarm[i] < 18) { forget(s, i); continue; }
    if (k > TIE.friend && k !== TIE.rival && P.tWarm[i] >= 54 && (Math.min(s.age(p), s.age(q)) > 15 || Math.abs(P.born[p] - P.born[q]) < 6 * YEAR) && chance(45, 100, s.seed, PROMOTE, s.lot(p), s.lot(q), y)) { P.tKind[i] = TIE.friend; const b = slot(s, q, p); if (b >= 0 && P.tKind[b] > TIE.friend) P.tKind[b] = TIE.friend; }
    if (k === TIE.rival) { P.tStrain[i] = Math.max(0, P.tStrain[i] - 6); if (P.tStrain[i] < 44 && chance(7 + s.temperOf(p, 0) * 2 + (near ? 6 : 0), 100, s.seed, MEND, s.lot(p), s.lot(q), y)) someday(s, p, q, 1); }
    else if (near && k !== TIE.partner && s.age(p) > 15 && s.age(q) > 15) { const odds = P.tStrain[i] > 55 ? 350 : (P.tStrain[i] >> 1) + (s.temperOf(p, 1) > 6 ? 2 : 0) + (together ? 1 : 0); if (odds && roll(1000, s.seed, FELL, s.lot(p), s.lot(q), y) < odds) someday(s, p, q, 0); }
  }
  // Somebody new: the bench, or the next door along. The boat and the school gate are in cross.ts.
  const free = slot(s, p, 0) >= 0; if (!free && roll(4, s.seed, NEAR, s.lot(p), y)) return;
  for (let k = 0; k < 2; k++) { const q = someone(s, p, y * 4 + k); if (!q || slot(s, p, q) >= 0 && s.people.tKind[slot(s, p, q)] < TIE.acquaintance) continue; meet(s, p, q, y, through, onward); }
}
/** Two people who keep turning up in the same place begin to nod, and then to talk. */
export function meet(s: State, p: number, q: number, key: number, why = 0, and = 0): void {
  const P = s.people, same = P.post[p] && P.post[q] && s.posts.firm[P.post[p]] === s.posts.firm[P.post[q]], next = s.spotOf(p) === s.spotOf(q), kind = same ? TIE.colleague : next ? TIE.neighbour : TIE.acquaintance;
  const warm = 24 + roll(24, s.seed, WHO, s.lot(p), s.lot(q), key) + (s.temperOf(p, 2) + s.temperOf(q, 2) >> 1); // Whichever of the two came to work there, or to live there, last.
  const later = (a: number, b: number): number => Math.max(a, b); both(s, p, q, kind, 38 + roll(20, s.seed, WHO, s.lot(q), s.lot(p), key), warm, s.now, why || (same ? later(P.got[p], P.got[q]) : next ? later(s.houses.why[P.house[p]] || P.came[p], s.houses.why[P.house[q]] || P.came[q]) : later(P.came[p], P.came[q])));
  if (and) for (const i of [slot(s, p, q), slot(s, q, p)]) if (i >= 0 && !P.tLast[i]) P.tLast[i] = and;
}
/** Whoever stands about in the same place that day, one in four of them gets talking to whoever they are next to. `where` tells one place from another. */
export function among(s: State, l: readonly number[], d: number, where: number): void {
  const row = l.map(p => [bits(s.seed, ABOUT, s.lot(p), d, where), p] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (l.length > 1) for (const [i0, [, p]] of row.entries()) {
    const q = row[(i0 + 1) % row.length][1]; if (!chance(1, 4, s.seed, ABOUT, s.lot(p), d, ~where)) continue; const i = slot(s, p, q); if (i < 0) { meet(s, p, q, d); continue; }
    const sour = s.people.tKind[i] === TIE.rival; for (const [a, b] of [[p, q], [q, p]]) feel(s, a, b, sour ? 0 : 1, sour ? 0 : 2, sour ? 3 : 0);
  }
}
const ABOUT = word('got talking');
/** When it was through a friend: how they came to know the friend, and how the friend came to know the other one. */
let through = 0, onward = 0;
/** Somebody they would really come across: at work, next door, or through a friend. */
function someone(s: State, p: number, key: number): number {
  through = onward = 0;
  const P = s.people, J = s.posts, r = roll(100, s.seed, NEAR, s.lot(p), key);
  if (r < 42 && P.post[p]) { const f = J.firm[P.post[p]]; for (let k = 0; k < 14; k++) { const q = s.anybody(WHO, s.lot(p), key, k + 10); if (q !== p && P.post[q] && J.firm[P.post[q]] === f && s.here(q)) return q; } }
  if (r < 74) { const h = P.house[p]; if (h) { const H = s.houses, spot = s.homes.spot[H.home[h]]; for (let k = 0; k < 8; k++) { const o = 1 + still(s.homes.n, s.seed, WHO, s.lot(p), key, k + 20), g = s.homes.house[o]; if (g && g !== h && s.homes.spot[o] === spot) { const m = s.members(g), q = m[roll(m.length, s.seed, WHO, s.lot(p), key, 40)]; if (q && Math.abs(P.born[q] - P.born[p]) < 25 * YEAR) return q; } } } }
  // A friend of a friend.
  const a = p * TIES_EACH, k1 = a + roll(TIES_EACH, s.seed, WHO, s.lot(p), key, 50), f1 = P.tTo[k1]; if (!f1 || !s.here(f1)) return 0; through = P.tWhy[k1];
  const k2 = f1 * TIES_EACH + roll(TIES_EACH, s.seed, WHO, s.lot(p), key, 51), q = P.tTo[k2]; onward = P.tWhy[k2]; return q && q !== p && s.here(q) && Math.abs(P.born[q] - P.born[p]) < 25 * YEAR ? q : 0;
}
/** Some day in the coming year it comes to words between them, or they make it up. */
function someday(s: State, p: number, q: number, up: number): void { s.diary.add(s.daytime(dayOf(s.now) + 1 + roll(363, s.seed, FELL, s.lot(p), s.lot(q), dayOf(s.now)), s.lot(p), q), HEART, WAKE.words, p, q * 2 + up, 0, p); }
/** The wake-up: this is the day, if there is still anything between them. */
export function words(s: State, p: number, arg: number): void {
  const P = s.people, q = arg >> 1, i = slot(s, p, q); if (i < 0 || !s.here(p) || !s.here(q)) return; const k = P.tKind[i];
  if (arg & 1) { if (k === TIE.rival) makeUp(s, p, q); } else if (k !== TIE.rival && k !== TIE.partner) fallOut(s, p, q);
}
/** The worst thing p remembers that has q in it. */
function grudge(s: State, p: number, q: number): number { const P = s.people; let e = 0, low = -9; for (let i = p * MEMORIES_EACH, z = i + MEMORIES_EACH; i < z; i++) if (P.mEvent[i] && P.mWith[i] === q && P.mTone[i] < low) { low = P.mTone[i]; e = P.mEvent[i]; } return e; }
export function fallOut(s: State, p: number, q: number, why: number[] = []): number {
  const P = s.people, e = s.tell(KIND.fellout, [p, q], { spot: s.spotOf(p), why: [...why, grudge(s, p, q), grudge(s, q, p), begun(s, p, q)] });
  for (const [a, b] of [[p, q], [q, p]]) { const i = slot(s, a, b); if (i >= 0) { if (P.tKind[i] > TIE.sibling) P.tKind[i] = TIE.rival; P.tTrust[i] = Math.max(0, P.tTrust[i] - 25); P.tWarm[i] = Math.max(0, P.tWarm[i] - 30); P.tStrain[i] = Math.max(60, P.tStrain[i]); } remember(s, a, e, -45, b); }
  return e;
}
/** The last time those two had words, if either of them still thinks about it. */
function quarrel(s: State, p: number, q: number): number { const P = s.people; let e = 0; for (const [a, b] of [[p, q], [q, p]]) for (let i = a * MEMORIES_EACH, z = i + MEMORIES_EACH; i < z; i++) if (P.mWith[i] === b && P.mEvent[i] > e && s.kindOf(P.mEvent[i]) === KIND.fellout) e = P.mEvent[i]; return e; }
export function makeUp(s: State, p: number, q: number): number {
  const P = s.people, e = s.tell(KIND.madeup, [p, q], { spot: s.spotOf(p), why: [quarrel(s, p, q)] });
  for (const [a, b] of [[p, q], [q, p]]) { const i = slot(s, a, b); if (i >= 0) { if (P.tKind[i] === TIE.rival) P.tKind[i] = TIE.friend; P.tTrust[i] = Math.min(100, P.tTrust[i] + 12); P.tWarm[i] = Math.min(100, P.tWarm[i] + 20); P.tStrain[i] = 10; } remember(s, a, e, 40, b); }
  return e;
}
