// The contract between Bellwether Air Works and the town that staffs it.
// Money is integer cents. Labour is integer minutes unless a name says hours.
import type { Pid } from '../cast.ts';

export type Trade = 'airframe' | 'engine' | 'electrical' | 'inspect' | 'machine' | 'paint' | 'stores';
export const TRADES: readonly Trade[] = ['airframe', 'engine', 'electrical', 'inspect', 'machine', 'paint', 'stores'];
export type Shift = 'day' | 'night';
/** A name on the roster. The town owns the person; the works owns the job. */
export interface Hand { pid: Pid; trade: Trade; shift: Shift; /** cents a month */ wage: number; apprentice: boolean; /** absolute minute they started */ since: number }
export type Owner = 'partners' | 'linus' | 'cooperative' | 'astley' | 'outside' | 'nobody';
export interface WorksPolicy {
  /** Bays kept open, 0..4. Bay Four is the last to open and the first to be argued over. */
  bays: number;
  night: boolean;
  /** Apprentice places offered. */
  training: number;
  /** What the works does for someone kept past the last ferry. */
  ride: 'none' | 'promise' | 'voucher';
  /** Which job gets the next free hour. */
  push: 'oldest' | 'easy' | 'promised';
  /** Money spent on the shared machine: 0 let it run down, 1 keep it going, 2 put it right. */
  upkeep: number;
  owner: Owner;
}
export interface WorksOrder {
  id: number; customer: string; craft: string;
  /** Labour still to do, minutes by trade, in the order it must be done. */
  steps: { trade: Trade; left: number; machine: boolean }[];
  partsDue: number;             // absolute minute the missing part arrives, 0 when nothing is missing
  taken: number; due: number;   // absolute minutes
  price: number; deposit: number; spent: number;
  promisedTo?: string;
  done?: number;
}
export type WorksNewsKind = 'order' | 'finished' | 'late' | 'cancelled' | 'part' | 'breakdown' | 'mended' | 'shortpay' | 'paid' | 'loan' | 'hiring' | 'notice' | 'closed' | 'reopened' | 'sold' | 'policy' | 'claim' | 'ride';
export interface WorksNews { t: number; kind: WorksNewsKind; order?: number; pid?: Pid; cents?: number; note?: string; why?: string }
export interface Opening { trade: Trade; shift: Shift; apprentice: boolean; /** positive: places to fill. negative: people to let go. */ change: number; wage: number }
