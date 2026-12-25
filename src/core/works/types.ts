// The contract between Bellwether Air Works and the town that staffs it.
// Money is integer cents. Labour is integer minutes unless a name says hours.
import type { Pid } from '../cast.ts';

export type Trade = 'airframe' | 'engine' | 'electrical' | 'inspect' | 'machine' | 'paint' | 'stores';
export const TRADES: readonly Trade[] = ['airframe', 'engine', 'electrical', 'inspect', 'machine', 'paint', 'stores'];
export type Shift = 'day' | 'night';
/** A name on the roster. The town owns the person; the works owns the job. */
export interface Hand { pid: Pid; /** what their luck goes by, when it is not their number */ lot?: number; trade: Trade; shift: Shift; /** cents a month */ wage: number; apprentice: boolean; /** absolute minute they started */ since: number }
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
  /** One order somebody has asked for by number. It goes ahead of everything until it is done, then this clears itself. */
  first?: number;
}
export type OrderKind = 'float' | 'duster' | 'survey' | 'mail' | 'boat' | 'ferry' | 'group';
export interface WorksOrder {
  id: number; customer: string; craft: string;
  /** Labour still to do, minutes by trade, in the order it must be done. `part` marks the step that cannot start without the missing part. */
  steps: { trade: Trade; left: number; machine: boolean; part?: boolean }[];
  partsDue: number;             // absolute minute the missing part arrives, 0 when nothing is missing
  taken: number; due: number;   // absolute minutes
  price: number; deposit: number; spent: number;
  promisedTo?: string;
  done?: number;
  kind?: OrderKind;
  /** Where it stands now. A plane needs a bay, an engine a bench, a boat the slip. */
  place?: 'waiting' | 'bay' | 'bench' | 'slip';
  /** 1..4 when it is in a bay. */
  bay?: number;
  /** What the missing part is called on the paperwork. */
  part?: string;
  /** Labour it came in with, so progress can be shown. */
  whole?: number;
  /** Absolute minute it was taken away unfinished. */
  gone?: number;
}
export type WorksNewsKind = 'order' | 'finished' | 'late' | 'cancelled' | 'part' | 'breakdown' | 'mended' | 'shortpay' | 'paid' | 'loan' | 'hiring' | 'notice' | 'closed' | 'reopened' | 'sold' | 'policy' | 'claim' | 'ride' | 'held' | 'offer' | 'voted';
/** `paid` with a pid is money that has just left the works for that person outside a payday: last wages, a loan coming back.
 *  `paid` with no pid, and whatever `closed` had left over, belongs to the owners. `to` says which owners, because by then they may have gone. */
/** `held`: some of everybody's pay was kept back this month, `cents` in all, and `note` is how many months running. `offer`: somebody from outside would give `cents` for a works that belongs to its hands. `voted`: and what they said. */
export interface WorksNews { t: number; kind: WorksNewsKind; order?: number; pid?: Pid; cents?: number; note?: string; why?: string; to?: Owner }
export interface Opening { trade: Trade; shift: Shift; apprentice: boolean; /** positive: places to fill. negative: people to let go. */ change: number; wage: number }

// ---- Views. Nothing here is needed to run the works, only to show it. ----

/** Why an order has lost time. Causes, not sentences. */
export interface WorksCause {
  /** part: not here yet. place: no bay or bench. jig: the machine was busy. broken: the machine was down. hands: nobody of that trade on the books.
   *  busy: they were on another job. rework: an inspector sent it back. stop: suppliers want cash first. */
  cause: 'part' | 'place' | 'jig' | 'broken' | 'hands' | 'busy' | 'rework' | 'stop';
  trade?: Trade;
  /** Working minutes it stood still. For rework, the minutes of labour added. */
  minutes: number;
  /** The last job that went ahead of it. */
  order?: number;
}
/** What everything is waiting for. `days` is working days of it already spoken for. */
export interface WorksHold { on: Trade | 'jig' | 'part' | 'place' | 'nothing'; days: number; orders: number[] }
export type ClaimTo = 'wages' | 'supplier' | 'landlord' | 'bank' | 'deposit' | 'owner';
/** Money the works owes. `rank` is the order a failed works pays in. */
export interface WorksClaim { to: ClaimTo; rank: 1 | 2 | 3 | 4; cents: number; pid?: Pid; order?: number }
export type MoneyIn = 'deposits' | 'balances' | 'drawn' | 'lent' | 'capital' | 'sales';
export type MoneyOut = 'wages' | 'parts' | 'rent' | 'running' | 'upkeep' | 'rides' | 'hired' | 'interest' | 'refunds' | 'repaid' | 'returned' | 'owners';
/** One month in the ledger. opening + everything in - everything out = closing, to the cent. */
export interface WorksMonth {
  from: number; until: number; opening: number; closing: number;
  in: Record<MoneyIn, number>; out: Record<MoneyOut, number>;
  /** Work invoiced less everything the month cost, whether or not the money has moved. */
  result: number;
  taken: number; finished: number; late: number;
}
