// A small bench for taking the works apart on. Nothing in here is an answer.
import { LOSSES, type Job } from '../../src/core/works/floor.ts';
import { Works } from '../../src/core/works/index.ts';
import { TRADES, type Hand, type Trade } from '../../src/core/works/types.ts';

/** A works with nothing in it but what a test puts there. Nobody has heard of it, so nobody comes. */
export function quiet(seed: number, put: Record<string, unknown>): Works {
  const p = Works.create(seed).pack() as Record<string, unknown>;
  return Works.unpack({ ...p, jobs: [], dues: [], bills: [], regard: [0, 0, 0, 0, 0, 0, 0], mail: false, tender: 1e6, wear: 0, ...put });
}
export const plane = (id: number, steps: [Trade, number, 'jig'?][], more: Partial<Job> = {}): Job => {
  const list = steps.map(([trade, left, jig]) => ({ trade, left, machine: jig === 'jig' })), whole = list.reduce((n, s) => n + s.left, 0);
  return { id, kind: 'float', customer: 'nobody', craft: 'floatplane', sworn: false, steps: list, whole, left: whole, part: 'a bolt', partsDue: 0, kit: 1, need: 0, bought: true, fitted: true, taken: id, due: 1e8, price: 900000, deposit: 0, spent: 0, place: 1, bay: id, late: false, tries: 3, lost: new Array<number>(LOSSES).fill(0), ahead: 0, lot: id, done: 0, gone: 0, hush: { pays: 0, patience: 9999, slip: 0 }, ...more };
};
export const crew = (n: Partial<Record<Trade, number>>, since = 0): Hand[] => { let pid = 100; return TRADES.flatMap(trade => Array.from({ length: n[trade] ?? 0 }, () => ({ pid: pid++, trade, shift: 'day' as const, wage: 300000 + 1111 * (pid % 7), apprentice: false, since }))); };
export const minutes = (m: Partial<Record<Trade, number>>, times = 1): Record<Trade, number> => Object.fromEntries(TRADES.map(k => [k, (m[k] ?? 0) * times])) as Record<Trade, number>;
/** Everything anyone in the office could see. */
export const seen = (w: Works, t: number): string => JSON.stringify([w.open, w.policy, w.cash, w.orders(), w.ledger(36), w.runway(t), w.claims(), w.bottleneck(), w.leftOver(t), w.orders().map(o => w.explain(o.id)), w.books()]);
