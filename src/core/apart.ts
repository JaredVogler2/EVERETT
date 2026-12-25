// Something happened in one history of the town and not in another. Where did the
// two part, on the way back from it?
//
//   const two = parting(here, there);      // about 40 ms for ten years, once for the pair
//   two.of(event);                         // the way back from one event of `here`
//   two.shares();                          // how much of the difference has a way back at all
//
// What this says is a comparison of two histories. It is not something anybody in
// either of them knows, and whoever reads it is told so. See core/town/apart.ts.
import type { ApartShares, Parted, TownApi } from './town/types.ts';

export interface Parting {
  /** How many events the two histories have word for word before the first difference, and the minute of that. */
  readonly same: number; readonly t: number;
  /** Whether event `e` is in only this one of the two. */
  only(e: number, side?: 'here' | 'there'): boolean;
  /** The way back from event `e`, by the record for as far as the record goes and by comparison after that. Nothing, if it is in both. */
  of(e: number, side?: 'here' | 'there', most?: number): Parted | undefined;
  shares(until?: number): ApartShares;
}
interface Both { apart(other: unknown): { same: number; t: number; only(w: 0 | 1, e: number): boolean; of(e: number, side: 'here' | 'there', most?: number): Parted | undefined; shares(until?: number): ApartShares } }
/** The town itself, under whatever box a scene keeps it in. */
const inside = (t: TownApi): Both => ((t as { raw?: unknown }).raw ?? t) as Both;

export function parting(here: TownApi, there: TownApi): Parting {
  const a = inside(here).apart(inside(there));
  return { same: a.same, t: a.t, only: (e, side = 'here') => a.only(side === 'here' ? 0 : 1, e), of: (e, side = 'here', most) => a.of(e, side, most), shares: until => a.shares(until) };
}
