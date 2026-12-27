// Two histories of one town, side by side. They were the same up to some evening,
// and then somebody did one thing in one of them and something else in the other.
//
// An event's causes say what it came from in its own town. They cannot say what it
// came from that did not happen there: whoever would have had the house, if they
// had come. The other town can say it. So an event that is in only one of the two
// goes back by its causes for as long as those are in only that one too. Where all
// of them are in both, that is where the two parted on the way back from it. From
// there it goes to the last thing before it, in either town, that was different
// for the same home, the same place on the books, or the same people.
//
// The first kind of step is a record. The second is a comparison, and is called
// one everywhere. Nobody in either town knows any of it.
import { YEAR } from '../clock.ts';
import { word } from '../dice.ts';
import { AT, KIND, KINDS, SPOT_IDS } from './codes.ts';
import { placeId } from './fabric.ts';
import { HOMES, LOT, LOTS } from './lots.ts';
import { R_FROM, R_HOME, R_HOMEPREV, R_PID, rowAt } from './plan.ts';
import { TIES_EACH } from './state.ts';
import type { State } from './state.ts';
import { F_AT, F_EVENT, F_VALUE, F_WHAT, F_WHO } from './talk.ts';
import type { ApartAbout, ApartShares, ApartStep, Parted } from './types.ts';
import { event } from './views.ts';

const set = (...k: (keyof typeof KIND)[]): Set<number> => new Set(k.map(x => KIND[x]));
/** Kinds whose number is only the number of a form or of a promise. */
const COUNTED = set('applied', 'accepted', 'refused', 'promised', 'kept', 'broken');
/** A teller and a listener can refer to a fact by its row in their own
 * register. Its source is the first cause of the report. Other notices
 * carry actual numbers, including headcounts and intended travel dates. */
function refersToFact(s: State, e: number, h: number, n: number): boolean {
  return (h >>> 16 & 255) === 2 && (h >>> 24) > 0 && n > 0 && n <= s.facts.n &&
    s.causes.get(s.events.get(e, 5), 0) === s.facts.get(n, F_EVENT);
}
/** An observation and each report of it follow the fact, even when another
 * history filed it under a different number. Keep the underlying value apart
 * from anybody's recollection of it. Many other 'told' lines have no fact. */
function reports(s: State, keys: Map<string, number>): Map<number, number> {
  const out = new Map<number, number>(), F = s.facts, E = s.events;
  const identify = (f: number): number => {
    const key = JSON.stringify([s.lot(F.get(f, F_WHO)), s.words.list[F.get(f, F_WHAT)], F.get(f, F_VALUE), F.get(f, F_AT)]);
    const known = keys.get(key); if (known) return known;
    const next = keys.size + 1; keys.set(key, next); return next;
  };
  for (let f = 1; f <= F.n; f++) {
    const e = F.get(f, F_EVENT);
    if (e && (E.get(e, 1) & 255) === KIND.told) out.set(e, identify(f));
  }
  for (let e = 1; e <= E.n; e++) {
    const h = E.get(e, 1); if ((h & 255) !== KIND.told) continue;
    const f = E.get(e, 2); if (refersToFact(s, e, h, f)) out.set(e, identify(f));
  }
  return out;
}
/** Kinds whose number is a front door, or, with a minus, somewhere in the street. */
const DOORS = set('moved', 'arrived', 'built', 'mended', 'started', 'shut', 'nobody', 'played');
/** What leaves a front door behind it, and what is about a place on the books. */
const LEAVES = set('moved', 'left', 'died', 'evicted'), BOOKS = set('hired', 'quit', 'letgo', 'retired'), YARD = set('works', 'policy', 'closed', 'opened');
/** What makes a different life of it, and not only a different day. */
const TURNS = set('hired', 'quit', 'letgo', 'retired', 'moved', 'arrived', 'left', 'died', 'born', 'partnered', 'parted', 'ill', 'evicted', 'qualified', 'accepted', 'refused', 'started', 'shut', 'closed', 'opened', 'gave');

/** What a comparison can go by, and how far off each is. A step by the record costs nothing. */
const RECORD = 0, INSTEAD = 1, OPENING = 2, HOME = 3, PLACE = 4, PERSON = 5, HOUSE = 6, WORKS = 7, KNOWN = 8, STREET = 9;
const SAYS: readonly ApartAbout['by'][] = ['record', 'instead', 'opening', 'home', 'place', 'person', 'household', 'works', 'known', 'street'];
const FAR = 1e9, STEP = 16, EXTRA = [0, 0, 0, 0, 0, 1, 2, 3, 7, 9];
const key = (of: number, v: number): number => v * 16 + of, yard = (spot: number): boolean => LOTS.some(l => l && l.kind === 'works' && l.spot === spot) || spot === (AT.office as number) || spot === (AT.gate as number);

/** The common prefix must compare the people on each line, even before
 * the first different word. A count of witnesses cannot identify them. */
function sameLine(a: State, b: State, e: number): boolean {
  const A = a.events, B = b.events, header = A.get(e, 1), num = A.get(e, 2);
  if (A.get(e, 0) !== B.get(e, 0) || header !== B.get(e, 1) || num !== B.get(e, 2) || a.words.list[A.get(e, 3)] !== b.words.list[B.get(e, 3)]) return false;
  if (num > 0 && DOORS.has(header & 255) && a.door(num) !== b.door(num)) return false;
  const i = A.get(e, 4), j = B.get(e, 4), count = header >>> 16 & 255;
  for (let k = 0; k < count; k++) if (a.lot(a.cast.get(i + k, 0)) !== b.lot(b.cast.get(j + k, 0))) return false;
  return true;
}

export class Apart {
  /** How many events the two have word for word before the first that is in only one, and the minute of that one. */
  readonly same: number; readonly t: number;
  /** Everything that is in only one of them, in order: twice its number, and one more if it is in the second. */
  readonly one: number[] = [];
  private s: readonly [State, State]; private twin: [Int32Array, Int32Array]; private cost: [Float64Array, Float64Array]; private via: [Int32Array, Int32Array]; private how: [Uint8Array, Uint8Array]; private about: [Float64Array, Float64Array];
  private names: [Int32Array, Int32Array]; private works: Uint8Array; private lots: [Map<number, number>, Map<number, number>] = [new Map(), new Map()];

  constructor(a: State, b: State) {
    this.s = [a, b]; const A = a.events, B = b.events; let n = 0;
    const keys = new Map<string, number>(), here = reports(a, keys), there = reports(b, keys);
    while (n < A.n && n < B.n && sameLine(a, b, n + 1) && here.get(n + 1) === there.get(n + 1)) n++;
    const make = <T>(f: (s: State) => T): [T, T] => [f(a), f(b)]; this.same = n; this.works = Uint8Array.from(SPOT_IDS, (_, i) => yard(i) ? 1 : 0); this.names = make(s => new Int32Array(s.words.list.length)); this.twin = make(s => new Int32Array(s.events.n + 1)); this.cost = make(s => new Float64Array(s.events.n + 1).fill(FAR)); this.via = make(s => new Int32Array(s.events.n + 1)); this.how = make(s => new Uint8Array(s.events.n + 1)); this.about = make(s => new Float64Array(s.events.n + 1));
    // The same thing at the same minute to the same people is the same event, whatever number it has.
    const seen = new Map<number, number>(); for (let e = n + 1; e <= A.n; e++) { let m = this.mark(0, e, here.get(e)); while (seen.has(m)) m++; seen.set(m, e); }
    const mine = new Set<number>(); for (let e = n + 1; e <= B.n; e++) { let m = this.mark(1, e, there.get(e)); while (mine.has(m)) m++; mine.add(m); const o = seen.get(m); if (o) { this.twin[0][o] = e; this.twin[1][e] = o; } }
    for (let i = n + 1, k = n + 1; i <= A.n || k <= B.n;) { if (i <= A.n && (k > B.n || A.get(i, 0) <= B.get(k, 0))) { if (!this.twin[0][i]) this.one.push(i * 2); i++; } else { if (!this.twin[1][k]) this.one.push(k * 2 + 1); k++; } }
    this.t = this.one.length ? this.time(this.one[0]) : Math.min(a.now, b.now); for (const w of [0, 1]) { const P = this.s[w].people; for (let p = 1; p <= P.n; p++) this.lots[w].set(this.s[w].lot(p), p); } this.walk();
  }
  private time(c: number): number { return this.s[c & 1].events.get(c >> 1, 0); }
  private kind(c: number): number { return this.s[c & 1].events.get(c >> 1, 1) & 255; }
  /** What there is to tell one event from the next, and nothing that is only the number of a row. */
  private mark(w: number, e: number, fact = 0): number {
    const s = this.s[w], E = s.events, h = E.get(e, 1), k = h & 255, say = E.get(e, 3), N = this.names[w], num = E.get(e, 2); let a = 0x2545f491, b = 0x1b873593; const add = (v: number): void => { a = Math.imul(a ^ v, 0x9e3779b1); a ^= a >>> 15; b = Math.imul(b + v | 0, 0x85ebca6b); b ^= b >>> 13; };
    const serial = COUNTED.has(k) || fact !== 0;
    if (say && !N[say]) N[say] = word(s.words.list[say]) | 1; add(E.get(e, 0)); add(k | (h >> 8 & 255) << 8); add(serial ? 0 : DOORS.has(k) && num > 0 ? s.door(num) : num); add(say ? N[say] : 0); add(fact);
    for (let i = E.get(e, 4), z = i + (h >>> 16 & 255); i < z; i++) add(s.lot(s.cast.get(i, 0))); return (a >>> 0) * 1048576 + (b >>> 12);
  }
  only(w: 0 | 1, e: number): boolean { return e > this.same && e <= this.s[w].events.n && !this.twin[w][e]; }
  /** What an event is about that there is one of in either town. */
  private things(c: number, out: number[]): void {
    const w = c & 1, e = c >> 1, s = this.s[w], E = s.events, h = E.get(e, 1), k = h & 255, n = E.get(e, 2), at = E.get(e, 4), who = h >>> 16 & 255, spot = (h >> 8 & 255) - 1; out.length = 0;
    if (DOORS.has(k) && n) out.push(n > 0 ? key(HOME, s.door(n)) : key(PLACE, -n));
    if (k === KIND.hired && h >>> 24) { const v = s.causes.get(E.get(e, 5), 0), v0 = v <= this.same ? v : w ? this.twin[1][v] : this.twin[0][v] ? v : 0; if (v0) out.push(key(OPENING, v0)); }
    if (k === KIND.accepted || k === KIND.refused) out.push(key(OPENING, -(E.get(e, 0) * 256 + spot)));
    if (who && LEAVES.has(k)) { const r = rowAt(s, s.cast.get(at, 0), E.get(e, 0) - 1), x = r ? s.days.get(r, R_HOME) : 0; if (x) out.push(key(HOME, s.door(x))); }
    for (let i = at, z = at + Math.min(6, who); i < z; i++) out.push(key(PERSON, s.lot(s.cast.get(i, 0))));
    if (YARD.has(k) || BOOKS.has(k) && spot >= 0 && this.works[spot]) out.push(key(WORKS, 0));
  }
  /** Whoever is behind the same front door as somebody in it, in either town, the day it happened. */
  private house(c: number): number[] {
    const w = c & 1, e = c >> 1, s = this.s[w], E = s.events, t = E.get(e, 0), at = E.get(e, 4), n = Math.min(4, E.get(e, 1) >>> 16 & 255), out = new Set<number>();
    for (let i = at; i < at + n; i++) { const l = s.lot(s.cast.get(i, 0)); for (const v of [0, 1]) { const o = this.s[v], q = this.lots[v].get(l); if (!q) continue; for (const m of [t - 1, t]) { const r = rowAt(o, q, m), x = r ? o.days.get(r, R_HOME) : 0; if (x) for (let y = o.homes.row[x], most = 0; y && most < 80; y = o.days.get(y, R_HOMEPREV), most++) { const z = o.days.get(y, R_PID); if (o.days.get(y, R_FROM) > m || out.has(o.lot(z))) continue; const u = rowAt(o, z, m); if (u && o.days.get(u, R_HOME) === x) out.add(o.lot(z)); } } } } return [...out];
  }
  /** Whoever they knew by then, as far as either town still remembers it. */
  private known(c: number): number[] {
    const w = c & 1, e = c >> 1, s = this.s[w], E = s.events, t = E.get(e, 0), at = E.get(e, 4), n = Math.min(2, E.get(e, 1) >>> 16 & 255), out = new Set<number>(); for (let i = at; i < at + n; i++) { const p = s.cast.get(i, 0), T = s.people; for (let k = p * TIES_EACH, z = k + TIES_EACH; k < z; k++) if (T.tTo[k] && (!T.tWhy[k] || E.get(T.tWhy[k], 0) < t)) out.add(s.lot(T.tTo[k])); } return [...out];
  }
  /** A first hire need not have a previous occupant or an opening on file.
   * The same work at the same rate and place, in the very same minute on
   * the other side, is still a comparison. It is never a recorded cause. */
  private sameWork(c: number, other: number): boolean {
    if (this.kind(c) !== KIND.hired || this.kind(other) !== KIND.hired) return false;
    const a = this.s[c & 1], b = this.s[other & 1], e = c >> 1, f = other >> 1;
    const spot = a.events.get(e, 1) >> 8 & 255, role = a.events.get(e, 3);
    return !!spot && !!role && spot === (b.events.get(f, 1) >> 8 & 255) &&
      a.events.get(e, 2) === b.events.get(f, 2) && a.words.list[role] === b.words.list[b.events.get(f, 3)];
  }
  /** Goes through everything that is in only one of them, once, in order. Each finds the shortest way back there is to the thing somebody decided, by the record first. */
  private walk(): void {
    const last = [new Map<number, number>(), new Map<number, number>()], one = this.one, of: number[] = [], street = (c: number): number => { const s = this.s[c & 1], k = this.kind(c), n = s.events.get(c >> 1, 2); return DOORS.has(k) && n > 0 ? key(STREET, s.homes.spot[n]) : 0; };
    for (let i = 0; i < one.length;) {
      const t = this.time(one[i]); let z = i; while (z < one.length && this.time(one[z]) === t) z++;
      for (let pass = 0, more = true; pass < 5 && more; pass++) { more = false; for (let x = i; x < z; x++) if (this.step(one[x], one, i, z, last, of, street)) more = true; }
      for (let x = i; x < z; x++) { const c = one[x], w = c & 1; if (this.cost[w][c >> 1] >= FAR) continue; this.things(c, of); const big = TURNS.has(this.kind(c)); for (const k of of) { last[w].set(k, c); if (big && k % 16 === PERSON) last[w].set(k + 1, c); } const st = street(c); if (st) last[w].set(st, c); }
      i = z;
    }
  }
  private step(c: number, one: readonly number[], i: number, z: number, last: readonly Map<number, number>[], of: number[], street: (c: number) => number): boolean {
    const w = c & 1, e = c >> 1, s = this.s[w], was = this.cost[w][e], C = s.causes, a = s.events.get(e, 5), n = s.events.get(e, 1) >>> 24; if (!was) return false; let best = FAR, via = 0, how = 0, what = 0;
    if (this.kind(c) === KIND.chose) best = 0;
    else {
      for (let k = a; k < a + n; k++) { const v = C.get(k, 0); if (v > this.same && !this.twin[w][v] && (this.cost[w][v] < best || this.cost[w][v] === best && best < FAR && v * 2 + w > via)) { best = this.cost[w][v]; via = v * 2 + w; } }
      if (best >= FAR) {
        const go = (o: number | undefined, by: number, k: number): void => { if (!o) return; const v = this.cost[o & 1][o >> 1] + STEP + EXTRA[by]; if (v < best || v === best && this.time(o) > this.time(via)) { best = v; via = o; how = by; what = k; } };
        this.things(c, of); const mine = of.slice();
        for (let x = i; x < z; x++) {
          const o = one[x]; if ((o & 1) === w || this.cost[o & 1][o >> 1] >= FAR) continue;
          this.things(o, of); const k = mine.find(m => of.includes(m));
          if (k !== undefined) go(o, INSTEAD, k);
          else if (this.sameWork(c, o)) go(o, INSTEAD, 0);
        }
        for (const k of mine) for (const l of last) { if (k % 16 === PERSON) go(l.get(k + 1) ?? l.get(k), PERSON, k); else go(l.get(k), k % 16, k); }
        if (best >= FAR) for (const p of this.house(c)) for (const l of last) go(l.get(key(PERSON, p) + 1), HOUSE, key(PERSON, p));
        if (best >= FAR) for (const p of this.known(c)) for (const l of last) go(l.get(key(PERSON, p) + 1), KNOWN, key(PERSON, p));
        if (best >= FAR) { const k = street(c); if (k) for (const l of last) go(l.get(k), STREET, k); }
      }
    }
    if (best >= was) return false; this.cost[w][e] = best; this.via[w][e] = via; this.how[w][e] = how; this.about[w][e] = what; return true;
  }
  private told(c: number, by: number, k: number): ApartStep {
    const s = this.s[c & 1], of = k % 16, v = Math.floor(k / 16), about: ApartAbout = { by: SAYS[by] }; if (k && of === HOME) for (let h = 1; h <= s.homes.n; h++) if (s.door(h) === v) { about.place = placeId(HOMES + h) || undefined; break; } if (k && of === PLACE) about.place = LOTS[v].id; if (k && of === WORKS) about.place = LOTS[LOT.works].id; if (k && of === PERSON) { about.lot = v; } if (k && of === STREET) about.spot = SPOT_IDS[v];
    return { side: c & 1 ? 'there' : 'here', event: event(s, c >> 1)!, about };
  }
  /** The way back from event `e` of one side. Nothing, if it is in both. */
  of(e: number, side: 'here' | 'there' = 'here', most = 60): Parted | undefined {
    const w = side === 'here' ? 0 : 1; if (!this.only(w, e)) return undefined; let c = e * 2 + w; const steps: ApartStep[] = [this.told(c, RECORD, 0)]; let compared = 0, at = 0, done = this.kind(c) === KIND.chose;
    while (!done && steps.length < most) { const v = c & 1, x = c >> 1, by = this.how[v][x], k = this.about[v][x], o = this.via[v][x]; if (!o) break; if (by) { if (!compared) at = steps.length - 1; compared++; } c = o; steps.push(this.told(c, by, k)); done = this.kind(c) === KIND.chose; }
    if (!compared) at = steps.length - 1; const p = steps[at], s = this.s[p.side === 'here' ? 0 : 1], both = p.event.why.filter(x => !this.only(p.side === 'here' ? 0 : 1, x)).map(x => event(s, x)!);
    return { steps, parted: p, both, compared, ends: done ? 'decision' : 'nobody wrote down why' };
  }
  /** Which events of one town have the thing that was decided differently anywhere behind them in its own record. */
  private behind(w: 0 | 1): Uint8Array { const s = this.s[w], E = s.events, C = s.causes, out = new Uint8Array(E.n + 1); for (let e = this.same + 1; e <= E.n; e++) { const h = E.get(e, 1); if ((h & 255) === KIND.chose && !this.twin[w][e]) { out[e] = 1; continue; } for (let i = E.get(e, 5), z = i + (h >>> 24); i < z; i++) if (out[C.get(i, 0)]) { out[e] = 1; break; } } return out; }
  /** How much of what differs goes back by the record alone, how much only by comparing, and how much not at all. `until` leaves out what came later. */
  shares(until = Infinity): ApartShares {
    const out: ApartShares = { here: 0, there: 0, record: 0, chained: 0, compared: 0, neither: 0, kinds: {}, years: [] }, far = [this.behind(0), this.behind(1)]; for (const c of this.one) { const t = this.time(c); if (t > until) break; const v = this.cost[c & 1][c >> 1], y = Math.floor((t - this.t) / YEAR); out[c & 1 ? 'there' : 'here']++; out.years[y] = (out.years[y] ?? 0) + 1; if (!v) out.record++; else if (far[c & 1][c >> 1]) out.chained++; else if (v < FAR) out.compared++; else { out.neither++; const k = KINDS[this.kind(c)]; out.kinds[k] = (out.kinds[k] ?? 0) + 1; } } for (let y = 0; y < out.years.length; y++) out.years[y] ??= 0; return out;
  }
}
