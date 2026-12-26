// What somebody has found out at the table under the river. None of it happened
// in Bellwether, so it isn't in any world, or in anybody's answers, or in what
// two histories are compared by. It's a few punched transfers in a coat pocket.
import type { Pid } from './cast.ts';

export interface Found {
  /** There's a way, there isn't one, or there is and they'd said so themselves. */ k: 'yes' | 'no' | 'idea';
  /** Whose question it was. Nobody's, if it was only ever whoever is playing. */ who?: Pid;
  ask: string; say: string;
  /** The history it was asked about, and how late it had got there. */ here: string; t: number;
}
/** As many as a pocket holds. After that the oldest is the one that falls out. */
export const POCKET = 40;
const words = (v: unknown, most = 400): string => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, most) : '';
/** Whatever can be read of them. One that can't be is no reason to lose the others, or a town. */
export function founds(v: unknown): Found[] {
  if (!Array.isArray(v)) return []; const out: Found[] = [];
  for (const x of v.slice(-4 * POCKET) as unknown[]) {
    if (typeof x !== 'object' || x === null) continue; const { k, who, ask, say, here, t } = x as Record<string, unknown>, q = words(ask), a = words(say); if ((k !== 'yes' && k !== 'no' && k !== 'idea') || !q || !a) continue;
    out.push({ k, ...(Number.isSafeInteger(who) && Number(who) > 0 ? { who: Number(who) } : {}), ask: q, say: a, here: words(here, 60), t: Number.isFinite(t) ? Math.round(Number(t)) : 0 });
  }
  return out.slice(-POCKET);
}
/** The same thing asked again about the same history has one answer, and it's the last one. */
export const pocketed = (list: readonly Found[], f: Found): Found[] => founds([...list.filter(x => !(x.here === f.here && x.who === f.who && x.ask === f.ask)), f]);
