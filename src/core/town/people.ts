// Making a person: a name nobody else here has, a temper, and a few things they can do.
import { DAY, YEAR } from '../clock.ts';
import { chance, roll, word } from '../dice.ts';
import { HE, HERE, SHE, SKILL, THEY } from './codes.ts';
import { FAMILIES, FIRST, HERS, HIS, LAST, THEIRS, wellKnown } from './names.ts';
import type { State } from './state.ts';

const NAME = word('name'), FAMILY = word('family'), TEMPER = word('temper'), MIND = word('mind'), FACE = word('face');
export const NAMES_BYTES = Math.ceil(FIRST.length * LAST.length / 8);
const bit = (first: number, last: number): number => first * LAST.length + last;
export const nameTaken = (s: State, first: number, last: number): boolean => { const b = bit(first, last); return (s.names[b >> 3] >> (b & 7) & 1) === 1; };
const take = (s: State, first: number, last: number): void => { const b = bit(first, last); s.names[b >> 3] |= 1 << (b & 7); };
export const family = (s: State, key: number, n = 0): number => roll(FAMILIES, s.seed, FAMILY, key, n);
/** A first name that goes with a last name, belongs to nobody famous and to nobody here. */
export function firstName(s: State, pron: number, last: number, key: number): number {
  const [from, count] = pron === SHE ? HERS : pron === HE ? HIS : THEIRS;
  for (let k = 0; k < 200; k++) { const f = from + roll(count, s.seed, NAME, key, k); if (!wellKnown(f, last) && !nameTaken(s, f, last)) return f; }
  for (let f = 0; f < FIRST.length; f++) if (!wellKnown(f, last) && !nameTaken(s, f, last)) return f;
  throw new Error('This town has run out of names');
}
export const pronounFor = (s: State, key: number, she = 49): number => { const r = roll(100, s.seed, FACE, key); return r < she ? SHE : r < 98 ? HE : THEY; };
const nib = (r: number): number => r < 0 ? 0 : r > 9 ? 9 : r;
/** Five small numbers, somewhere between their parents if they have any. */
export function temperament(s: State, p: number, a = 0, b = 0): number {
  let t = 0; for (let i = 0; i < 5; i++) { let v = roll(5, s.seed, TEMPER, s.lot(p), i) + roll(6, s.seed, TEMPER, s.lot(p), i, 1); if (a) { const from = s.temperOf(b && chance(50, 100, s.seed, TEMPER, s.lot(p), i, 2) ? b : a, i); v = Math.floor((v + from * 2) / 3 + roll(2, s.seed, TEMPER, s.lot(p), i, 3)); } t |= nib(v) << i * 4; }
  return t;
}
export interface Birth { born: number; pron: number; first: number; last: number; mother?: number; father?: number; temper?: number; skills?: number; limit?: number; /** What their luck goes by, unless they were always here. */ lot?: number; /** A number that was put by for them. */ id?: number }
export function make(s: State, o: Birth): number {
  const P = s.people, p = o.id ?? P.add(); P.lot[p] = o.lot ?? 0; P.born[p] = o.born; P.pron[p] = o.pron; P.first[p] = o.first; P.last[p] = o.last; take(s, o.first, o.last); P.mother[p] = o.mother ?? 0; P.father[p] = o.father ?? 0; P.fate[p] = HERE;
  P.temper[p] = o.temper ?? temperament(s, p, o.mother, o.father); P.skills[p] = o.skills ?? 0; P.limit[p] = o.limit ?? 0; const a = Math.floor((s.now - o.born) / YEAR); P.health[p] = Math.max(20, 97 - Math.max(0, a - 30) * 2 / 3 - roll(12, s.seed, MIND, s.lot(p)) - (o.limit ?? 0) * 12 | 0); return p;
}
/** What grown people around here can do. Weights out of 1000. */
const CAN: [number, number][] = [[SKILL.trade, 150], [SKILL.office, 165], [SKILL.care, 145], [SKILL.teach, 45], [SKILL.cook, 100], [SKILL.drive, 90], [SKILL.stores, 85], [SKILL.build, 85], [SKILL.boat, 60], [SKILL.farm, 30], [SKILL.music, 50], [SKILL.machine, 35], [SKILL.engine, 28], [SKILL.electrical, 28], [SKILL.airframe, 38], [SKILL.paint, 24], [SKILL.inspect, 6]];
export function skillsFor(s: State, p: number, age: number): number {
  let out = 0; const n = age < 18 ? 0 : age < 21 ? roll(2, s.seed, MIND, s.lot(p), 9) : 1 + roll(2, s.seed, MIND, s.lot(p), 9);
  for (let k = 0; k < n; k++) { let r = roll(1000, s.seed, MIND, s.lot(p), k + 1); for (const [skill, w] of CAN) { r -= w; if (r < 0) { out |= 1 << skill; break; } } }
  return out;
}
/** What a youngster would like to do, or 0 once they can. */
export function hopesFor(s: State, p: number): number { const w = wish(s, p); return s.people.skills[p] >> w - 1 & 1 ? 0 : w; }
/** A parent's trade counts for something. */
function wish(s: State, p: number): number {
  const P = s.people, r = roll(100, s.seed, MIND, s.lot(p), 20), from = P.mother[p] && chance(50, 100, s.seed, MIND, s.lot(p), 21) ? P.mother[p] : P.father[p] || P.mother[p];
  if (from && r < 28) for (let i = 0; i < 17; i++) if (P.skills[from] >> ((i + roll(17, s.seed, MIND, s.lot(p), 22)) % 17) & 1) return (i + roll(17, s.seed, MIND, s.lot(p), 22)) % 17 + 1;
  let w = roll(1000, s.seed, MIND, s.lot(p), 23); const likes: [number, number][] = [[SKILL.airframe, 120], [SKILL.engine, 85], [SKILL.electrical, 85], [SKILL.machine, 55], [SKILL.paint, 45], [SKILL.inspect, 10], [SKILL.care, 145], [SKILL.teach, 75], [SKILL.office, 95], [SKILL.cook, 80], [SKILL.drive, 45], [SKILL.boat, 55], [SKILL.music, 50], [SKILL.build, 35], [SKILL.trade, 20]];
  for (const [skill, v] of likes) { w -= v; if (w < 0) return skill + 1; }
  return SKILL.office + 1;
}
/** The same person under another first name. Nobody was asked. */
export function rename(s: State, p: number, first: number): void { const P = s.people, b = bit(P.first[p], P.last[p]); s.names[b >> 3] &= ~(1 << (b & 7)); P.first[p] = first; take(s, first, P.last[p]); }
export const DAY_MINUTES = DAY;
