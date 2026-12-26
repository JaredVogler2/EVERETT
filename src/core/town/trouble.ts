// What went wrong at the works, written down the week it did, with what held it up.
// A works does not shut in an afternoon. When it has, somebody can walk back through this.
import { DAY } from '../clock.ts';
import type { Trade, WorksNews, WorksOrder } from '../works/types.ts';
import { TRADES } from '../works/types.ts';
import { AT, KIND } from './codes.ts';
import { TRADE_ROLE } from './firms.ts';
import type { State } from './state.ts';
import { lights } from './walls.ts';

/** `s.lack`: the event that last changed each of the first four. Then how many orders have been late and how many lost, the last six that were late by event and by number, and the last six that were lost. */
const MACHINE = 0, BAYS = 1, UPKEEP = 2, SUPPLIERS = 3, LATES = 4, LOSSES = 5, LATE = 6, WHICH = 12, LOST = 18, SIX = 6;

/** Something about how the works is run has changed, and this is where that was written. */
export function noted(s: State, note: string, e: number): void { if (/\bbays\b/.test(note)) s.lack[BAYS] = e; if (/\bupkeep\b/.test(note)) s.lack[UPKEEP] = e; lights(s, e); }
export function machine(s: State, n: WorksNews): void {
  const up = n.kind === 'mended', e = s.tell(KIND.works, [], { spot: AT.floor, n: n.cents, say: up ? 'the big machine is mended' : n.why === 'run down' ? 'the big machine has given out' : 'the big machine is down', why: [up ? s.lack[MACHINE] : n.why === 'run down' ? s.lack[UPKEEP] : 0] }); if (!up) s.lack[MACHINE] = e;
}
export const unpaid = (s: State, e: number): void => { s.lack[SUPPLIERS] = e; };

/** Who was not there to do it: a place nobody has filled yet, somebody let go this year, somebody off ill, somebody who keeps missing the boat. */
function short(s: State, k: number): number[] {
  const J = s.posts, P = s.people, gone: number[] = [], off: number[] = [];
  for (let j = 1; j <= J.n; j++) {
    if (J.trade[j] !== k + 1 || J.learner[j]) continue; const p = J.who[j], why = J.why[j];
    if (J.shut[j]) { if (s.kindOf(why) === KIND.letgo && s.lately(why, 240)) gone.push(why); }
    else if (!p || P.coming[p] === j) { if (why) gone.push(why); }
    else for (const e of [s.lately(s.last(p, KIND.ill, 12), 30), s.lately(s.last(p, KIND.missed, 12), 14)]) if (e) off.push(e);
  }
  const newest = (a: number, b: number): number => b - a; return [...gone.sort(newest).slice(0, 2), ...off.sort(newest)].slice(0, 3);
}
function gale(s: State, since: number): number { const E = s.events; for (let e = E.n; e > 0 && E.get(e, 0) > Math.max(since, s.now - 24 * DAY); e--) if (s.kindOf(e) === KIND.storm) return e; return 0; }
const wasLate = (s: State, id: number): number => { for (let i = 0; i < SIX; i++) if (s.lack[WHICH + i] === id) return s.lack[LATE + i]; return 0; };

function heldUp(s: State, why: string, o: WorksOrder, all: readonly WorksOrder[]): number[] {
  const [what, trade] = why.split(' '), k = TRADES.indexOf(trade as Trade), L = s.lack; if (k >= 0) return short(s, k);
  if (what === 'broken' || what === 'jig') return [s.lately(L[MACHINE], 150)];
  // The bay was not empty. What was standing in it may have been late itself.
  if (what === 'place') return [...all.filter(x => x.id !== o.id && x.place === (o.kind === 'boat' ? 'bench' : o.kind === 'ferry' ? 'slip' : 'bay')).map(x => wasLate(s, x.id)).filter(e => e).slice(0, 2), L[BAYS]];
  return [what === 'stop' ? L[SUPPLIERS] : what === 'part' ? gale(s, o.taken) : 0];
}
const HELD: Record<string, string> = { part: 'a part not come', place: 'no bay free', broken: 'the big machine down', jig: 'a queue for the big machine', stop: 'the suppliers not paid', rework: 'sent back to be done again' };
function said(why: string, o: WorksOrder): string {
  const [what, trade] = why.split(' '); if (trade) return what === 'hands' ? `no ${TRADE_ROLE[trade as Trade]}` : `not enough ${TRADE_ROLE[trade as Trade]}s`;
  return what === 'place' && o.kind === 'boat' ? 'no bench free' : what === 'place' && o.kind === 'ferry' ? 'the slip not free' : HELD[what] ?? 'started late';
}
const the = (craft: string): string => craft.startsWith('the ') ? craft : `the ${craft}`;

/** An order that was promised for a day and was not ready, or that somebody came and took away. A crabber waiting a week longer on a gasket is how it always is, and nobody writes that down. */
export function order(s: State, n: WorksNews): void {
  if (n.why === 'closing' || n.why === 'closed') return; const all = s.works.orders(), o = all.find(x => x.id === n.order), why = n.why ?? ''; if (!o) return;
  const held = heldUp(s, why, o, all), L = s.lack;
  if (n.kind === 'cancelled') {
    const left = o.steps.reduce((m, x) => m + x.left, 0), whole = o.whole ?? left, worth = whole ? Math.floor(Math.floor(o.price * Math.max(0, whole - left) / whole) / 2) : 0;
    L[LOST + L[LOSSES]++ % SIX] = s.tell(KIND.works, [], { spot: AT.gate, n: o.price - worth, say: `${o.customer} took ${the(o.craft)} away unfinished`, why: [wasLate(s, o.id), ...held] }); return;
  }
  if (o.kind === 'boat' && !o.promisedTo && /^(part|place)/.test(why)) return;
  const e = s.tell(KIND.works, [], { spot: AT.floor, n: o.price, say: `${the(o.craft)} is late for ${o.customer}, ${said(why, o)}`, why: held }), i = L[LATES]++ % SIX; L[LATE + i] = e; L[WHICH + i] = o.id;
}
/** The last few things that cost the works money or its name, newest first. */
export function troubles(s: State, days: number, most = 4): number[] {
  const L = s.lack, out: number[] = []; for (let i = 0; i < SIX; i++) { if (s.lately(L[LOST + i], days)) out.push(L[LOST + i]); if (s.lately(L[LATE + i], days >> 1)) out.push(L[LATE + i]); }
  return out.sort((a, b) => b - a).slice(0, most);
}
/** Why the mail went to somebody else. */
export const mail = (s: State): number[] => troubles(s, 1500, 12).filter(e => s.words.list[s.events.get(e, 3)].includes('the mail plane')).slice(0, 4);
