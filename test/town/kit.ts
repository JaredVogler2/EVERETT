// What the town's tests share: towns made once and copied, and one long look at whether a town adds up.
import assert from 'node:assert/strict';
import { castId, type CastKey } from '../../src/core/cast.ts';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { SPOTS } from '../../src/core/places.ts';
import { FIXTURE, Town } from '../../src/core/town/index.ts';
import type { TownCommand } from '../../src/core/town/types.ts';

// The first majority sale in the first twelve years of towns 1–132
// under rules 9. Vote and sale are left to the simulation in every test.
export const SALE_TOWN = 132;
const made = new Map<string, Town>();
/** A copy of a town at a certain age, lived through once however many tests want it. */
export function town(seed: number, years = 0, residents?: number): Town {
  const key = `${seed}/${residents ?? 'full'}`, at = `${key}/${years}`; let t = made.get(at);
  if (!t) {
    let from = 0; for (const k of made.keys()) { const n = Number(k.slice(key.length + 1)); if (k.startsWith(`${key}/`) && n <= years && n >= from) { from = n; t = made.get(k)!; } }
    t = t ? t.clone() : Town.create(seed, { residents }); t.advance(START + Math.round(years * YEAR)); made.set(at, t);
  }
  return t.clone();
}
/** The first `n` towns in which something has happened by a certain age. Which ones they are is nobody's promise; that there are some is. */
export function towns(n: number, years: number, has: (t: Town) => unknown, most = 24): number[] { const out: number[] = []; for (let seed = 1; seed <= most && out.length < n; seed++) if (has(town(seed, years))) out.push(seed); assert.equal(out.length, n, `only ${out.length} of the first ${most} towns`); return out; }
/** A few hundred people. Quicker, and it goes wrong in the same ways. */
export const small = (seed: number, years = 0): Town => town(seed, years, FIXTURE);
export const id = (key: CastKey): number => castId(key);
/** An order that has to be taken. */
export function must(t: Town, c: TownCommand): { event: number; id: number } { const r = t.tell(c); assert.ok(r.ok, r.ok ? '' : `${c.k}: ${r.why}`); assert.ok(t.event(r.event), `${c.k} is not in the journal`); return { event: r.event, id: r.id ?? 0 }; }
/** An order that has to be refused, in words, without a trace. */
export function never(t: Town, c: TownCommand, why: RegExp): void { const was = t.digest(), r = t.tell(c); assert.ok(!r.ok, `${JSON.stringify(c)} was taken`); assert.match(r.why, why); assert.match(r.why, /^[A-Z].*\.$/, 'a sentence'); assert.equal(t.digest(), was, 'a refusal changes nothing'); }

const YARD = new Set(['yardPierHead', 'yardPierRoot', 'crossing', 'gate', 'court', 'hangarDoor', 'floor', 'bayFour', 'office', 'catwalk', 'kitchen', 'scrap', 'slip']);
export const yard = (spot: string): boolean => { assert.ok(spot in SPOTS, spot); return YARD.has(spot); };
/** Monday is 0. */
export const weekday = (t: number): number => (Math.floor(t / DAY) + 5) % 7;
export const clock = (t: number): string => { const m = ((t % DAY) + DAY) % DAY; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** The next ordinary Wednesday on or after a minute, at midnight. */
export const wednesday = (t: number): number => { let d = Math.ceil(t / DAY); while (weekday(d * DAY) !== 2) d++; return d * DAY; };

interface Rows { n: number; [column: string]: number | ArrayLike<number> }
/** The tables themselves. Only for asking whether they agree with one another. */
export const tables = (t: Town) => (t as unknown as { s: { people: Rows; houses: Rows; homes: Rows; posts: Rows; account: ArrayLike<number> } }).s;
/** Everything that has to be true of households, families, homes and jobs. Returns what is not. */
export function faults(t: Town): string[] {
  const s = tables(t), out: string[] = [], c = (rows: Rows, k: string): ArrayLike<number> => rows[k] as ArrayLike<number>, no = (what: string, ...ids: number[]): void => { out.push(`${what}: ${ids.join(', ')}`); };
  const P = s.people, H = s.houses, B = s.homes, J = s.posts, fate = c(P, 'fate'), house = c(P, 'house'), post = c(P, 'post'), coming = c(P, 'coming'), mate = c(P, 'partner'), born = c(P, 'born'), mother = c(P, 'mother'), father = c(P, 'father'), who = c(J, 'who'), shut = c(J, 'shut'), age = (p: number): number => (t.now - born[p]) / YEAR;
  let living = 0;
  for (let p = 1; p <= P.n; p++) {
    if (fate[p] === 3) continue; if (fate[p]) { if (house[p] || post[p] || coming[p] || mate[p] && fate[p] === 1) no('gone, but still has a home, a job or somebody waiting', p); continue; }
    living++; if (!house[p]) { no('no household', p); continue; } const q = mate[p], j = post[p];
    if (q && (mate[q] !== p || fate[q] || age(p) < 18 || [mother[p], father[p]].includes(q) || mother[p] && mother[p] === mother[q])) no('not a pair', p, q);
    for (const m of [mother[p], father[p]]) if (m && ((born[p] - born[m]) / YEAR < 15 || (born[p] - born[m]) / YEAR > 62)) no('not old enough to be a parent, or too old', p, m);
    if (j && (who[j] !== p || shut[j] || age(p) < 14)) no('not really in that job', p, j); if (coming[p] && who[coming[p]] !== p) no('nobody is expecting them', p, coming[p]);
  }
  const taken = new Set<number>(); let housed = 0;
  for (let h = 1; h <= H.n; h++) {
    const l: number[] = [], home = c(H, 'home')[h]; for (let p = c(H, 'head')[h]; p && l.length < 50; p = c(P, 'next')[p]) l.push(p); housed += l.length;
    if (l.length !== c(H, 'size')[h] || l.some(p => house[p] !== h || fate[p])) no('a household that cannot count itself', h); if (!!l.length !== !!home) no('people without a home, or a home without people', h);
    if (home) { if (taken.has(home) || c(B, 'house')[home] !== h) no('two households at one address', h, home); taken.add(home); } if (l.length && !l.some(p => age(p) >= 16)) no('children on their own', ...l); if (l.length > 11) no('eleven to a house is enough', h, l.length);
  }
  for (let j = 1; j <= J.n; j++) if (who[j] && post[who[j]] !== j && coming[who[j]] !== j) no('a job held by nobody who knows it', j, who[j]);
  if (housed !== living || living !== t.census().living || living !== t.living().length) no('the count is out', housed, living, t.census().living); return out;
}
