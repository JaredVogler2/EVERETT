// How people hold one another. Each side keeps its own account, and nobody can
// keep up with more than twelve people.
import { DAY, YEAR } from '../clock.ts';
import { chance, roll, word } from '../dice.ts';
import { HERE, KIND, TIE } from './codes.ts';
import { MEMORIES_EACH, TIES_EACH } from './state.ts';
import type { State } from './state.ts';

const clamp = (n: number, lo: number, hi: number): number => n < lo ? lo : n > hi ? hi : n;
/** Where p keeps q, or -1. */
export function slot(s: State, p: number, q: number): number { const T = s.people.tTo, a = p * TIES_EACH; for (let i = a, z = a + TIES_EACH; i < z; i++) if (T[i] === q) return i; return -1; }
const KIN = TIE.sibling;
const worth = (s: State, i: number): number => { const P = s.people, k = P.tKind[i]; return (k <= KIN ? 1000 : k === TIE.housemate ? 40 : 0) + P.tWarm[i] + (P.tTrust[i] >> 1) + (P.tStrain[i] >> 2); };
/** p gets to know q, or knows them better. The nearer name wins. Returns the slot, or -1 when there is no room for them. */
export function tie(s: State, p: number, q: number, kind: number, trust: number, warm: number, strain = 0, met = s.now): number {
  if (p === q || !p || !q) return -1;
  const P = s.people; let i = slot(s, p, q);
  if (i >= 0) {
    if (kind < P.tKind[i] || P.tKind[i] === TIE.acquaintance || P.tKind[i] === TIE.rival && kind <= TIE.housemate) P.tKind[i] = kind;
    P.tTrust[i] = Math.max(P.tTrust[i], trust); P.tWarm[i] = Math.max(P.tWarm[i], warm); P.tStrain[i] = Math.max(P.tStrain[i], strain); P.tMet[i] = Math.max(P.tMet[i], met); return i;
  }
  i = slot(s, p, 0);
  if (i < 0) {
    let low = 1e9; for (let k = p * TIES_EACH, z = k + TIES_EACH; k < z; k++) { const w = worth(s, k); if (w < low) { low = w; i = k; } }
    if (low >= (kind <= KIN ? 1000 : kind === TIE.housemate ? 40 : 0) + warm + (trust >> 1)) return -1;
  }
  P.tTo[i] = q; P.tKind[i] = kind; P.tTrust[i] = trust; P.tWarm[i] = warm; P.tStrain[i] = strain; P.tMet[i] = met; return i;
}
export function both(s: State, p: number, q: number, kind: number, trust: number, warm: number, met = s.now): void {
  const other = kind === TIE.parent ? TIE.child : kind === TIE.child ? TIE.parent : kind;
  tie(s, p, q, kind, trust, warm, 0, met); tie(s, q, p, other, clamp(trust + roll(17, s.seed, BOTH, p, q) - 8, 0, 100), clamp(warm + roll(17, s.seed, BOTH, p, q, 1) - 8, 0, 100), 0, met);
}
const BOTH = word('both sides');
/** p's opinion of q moves. Strangers become acquaintances if it moves enough to notice. */
export function feel(s: State, p: number, q: number, trust: number, warm: number, strain = 0): void {
  if (!p || !q || p === q) return;
  let i = slot(s, p, q); if (i < 0) { if (Math.abs(trust) + Math.abs(warm) + strain < 8) return; i = tie(s, p, q, TIE.acquaintance, 40, 25); if (i < 0) return; }
  const P = s.people; P.tTrust[i] = clamp(P.tTrust[i] + trust, 0, 100); P.tWarm[i] = clamp(P.tWarm[i] + warm, 0, 100); P.tStrain[i] = clamp(P.tStrain[i] + strain, 0, 100); P.tMet[i] = Math.max(P.tMet[i], s.now);
}
export function forget(s: State, i: number): void { const P = s.people; P.tTo[i] = 0; P.tKind[i] = 0; P.tTrust[i] = 0; P.tWarm[i] = 0; P.tStrain[i] = 0; P.tMet[i] = 0; }
/** Every kind of kin, worked out from who their parents are. */
export function kinTies(s: State, p: number): void {
  const P = s.people, m = P.mother[p], f = P.father[p];
  for (const q of [m, f]) if (q) { const old = slot(s, p, q); if (old < 0 || P.tKind[old] !== TIE.parent) both(s, p, q, TIE.parent, 78, 82); }
  if (P.partner[p]) both(s, p, P.partner[p], TIE.partner, 80, 82);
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
    const together = P.house[q] === P.house[p], near = together || firm && P.post[q] && s.posts.firm[P.post[q]] + 1 === firm || s.spotOf(q) === home || k <= KIN || k === TIE.friend && chance(34 + s.temperOf(p, 2) * 3 + (P.tWarm[i] > 64 ? 22 : 0), 100, s.seed, KEEPS, p, q, y);
    const w = roll(9, s.seed, DRIFT, p, q, y);
    if (near) {
      P.tMet[i] = s.now - roll(20 * DAY, s.seed, DRIFT, p, q, y + 1000);
      const drift = (w > 5 ? 3 : w > 1 ? 1 : -3) + (s.temperOf(p, 2) - 4 >> 1); P.tWarm[i] = clamp(P.tWarm[i] + drift, 5, k <= KIN ? 100 : 88); P.tTrust[i] = clamp(P.tTrust[i] + (w > 6 ? 2 : w === 0 ? -3 : 0), 0, 100);
      P.tStrain[i] = clamp(P.tStrain[i] + (together ? 1 : 0) - 3 - (w > 4 ? 3 : 0), 0, 100);
    } else { P.tWarm[i] = clamp(P.tWarm[i] - 4 - (w >> 1), 0, 100); P.tStrain[i] = clamp(P.tStrain[i] - 5, 0, 100); }
    if (k > TIE.friend && P.tWarm[i] < 14 && k !== TIE.rival || k === TIE.friend && P.tWarm[i] < 18) { forget(s, i); continue; }
    if (k > TIE.friend && k !== TIE.rival && P.tWarm[i] >= 54 && chance(45, 100, s.seed, PROMOTE, p, q, y)) { P.tKind[i] = TIE.friend; const b = slot(s, q, p); if (b >= 0 && P.tKind[b] > TIE.friend) P.tKind[b] = TIE.friend; }
    if (k === TIE.rival) { P.tStrain[i] = Math.max(0, P.tStrain[i] - 6); if (P.tStrain[i] < 44 && chance(7 + s.temperOf(p, 0) * 2 + (near ? 6 : 0), 100, s.seed, MEND, p, q, y)) makeUp(s, p, q); }
    else if (near && k !== TIE.partner && s.age(p) > 15 && s.age(q) > 15 && roll(1000, s.seed, FELL, p, q, y) < (P.tStrain[i] > 55 ? 350 : (P.tStrain[i] >> 1) + (s.temperOf(p, 1) > 6 ? 2 : 0) + (together ? 1 : 0))) fallOut(s, p, q);
  }
  // Somebody new. The bench, the boat, the next door along.
  const free = slot(s, p, 0) >= 0; if (!free && roll(4, s.seed, NEAR, p, y)) return;
  for (let k = 0; k < 2; k++) { const q = someone(s, p, y * 4 + k); if (!q || slot(s, p, q) >= 0 && s.people.tKind[slot(s, p, q)] < TIE.acquaintance) continue; meet(s, p, q, y); }
}
/** Two people who keep turning up in the same place begin to nod, and then to talk. */
export function meet(s: State, p: number, q: number, key: number): void {
  const P = s.people, same = P.post[p] && P.post[q] && s.posts.firm[P.post[p]] === s.posts.firm[P.post[q]], next = s.spotOf(p) === s.spotOf(q), kind = same ? TIE.colleague : next ? TIE.neighbour : TIE.acquaintance;
  const warm = 24 + roll(24, s.seed, WHO, p, q, key) + (s.temperOf(p, 2) + s.temperOf(q, 2) >> 1); both(s, p, q, kind, 38 + roll(20, s.seed, WHO, q, p, key), warm);
}
/** Somebody they would really come across: at work, next door, through a friend, or on the way. */
function someone(s: State, p: number, key: number): number {
  const P = s.people, J = s.posts, r = roll(100, s.seed, NEAR, p, key);
  if (r < 42 && P.post[p]) { const f = J.firm[P.post[p]]; for (let k = 0; k < 6; k++) { const j = 1 + roll(J.n, s.seed, WHO, p, key, k + 10), q = J.who[j]; if (q && q !== p && J.firm[j] === f && s.here(q)) return q; } }
  if (r < 74) { const h = P.house[p]; if (h) { const H = s.houses, spot = s.homes.spot[H.home[h]]; for (let k = 0; k < 8; k++) { const o = 1 + roll(s.homes.n, s.seed, WHO, p, key, k + 20), g = s.homes.house[o]; if (g && g !== h && s.homes.spot[o] === spot) { const m = s.members(g), q = m[roll(m.length, s.seed, WHO, p, key, 40)]; if (q && Math.abs(P.born[q] - P.born[p]) < 25 * YEAR) return q; } } } }
  // A friend of a friend.
  const a = p * TIES_EACH, f1 = P.tTo[a + roll(TIES_EACH, s.seed, WHO, p, key, 50)]; if (!f1 || !s.here(f1)) return 0;
  const q = P.tTo[f1 * TIES_EACH + roll(TIES_EACH, s.seed, WHO, p, key, 51)]; return q && q !== p && s.here(q) && Math.abs(P.born[q] - P.born[p]) < 25 * YEAR ? q : 0;
}
/** The worst thing p remembers that has q in it. */
function grudge(s: State, p: number, q: number): number { const P = s.people; let e = 0, low = -9; for (let i = p * MEMORIES_EACH, z = i + MEMORIES_EACH; i < z; i++) if (P.mEvent[i] && P.mWith[i] === q && P.mTone[i] < low) { low = P.mTone[i]; e = P.mEvent[i]; } return e; }
export function fallOut(s: State, p: number, q: number, why: number[] = []): number {
  const P = s.people, e = s.tell(KIND.fellout, [p, q], { spot: s.spotOf(p), why: [...why, grudge(s, p, q), grudge(s, q, p)] });
  for (const [a, b] of [[p, q], [q, p]]) { const i = slot(s, a, b); if (i >= 0) { if (P.tKind[i] > TIE.sibling) P.tKind[i] = TIE.rival; P.tTrust[i] = Math.max(0, P.tTrust[i] - 25); P.tWarm[i] = Math.max(0, P.tWarm[i] - 30); P.tStrain[i] = Math.max(60, P.tStrain[i]); } remember(s, a, e, -45, b); }
  return e;
}
export function makeUp(s: State, p: number, q: number): number {
  const P = s.people, e = s.tell(KIND.madeup, [p, q], { spot: s.spotOf(p) });
  for (const [a, b] of [[p, q], [q, p]]) { const i = slot(s, a, b); if (i >= 0) { if (P.tKind[i] === TIE.rival) P.tKind[i] = TIE.friend; P.tTrust[i] = Math.min(100, P.tTrust[i] + 12); P.tWarm[i] = Math.min(100, P.tWarm[i] + 20); P.tStrain[i] = 10; } remember(s, a, e, 40, b); }
  return e;
}
