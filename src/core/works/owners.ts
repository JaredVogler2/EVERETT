// The people who decide whether the lights stay on. They want different things,
// so the same bad winter ends differently under each of them.
import type { Owner } from './types.ts';

export type Cut = 'night' | 'bay' | 'training' | 'upkeep' | 'ride';
export interface Temper {
  /** Weeks of money kept back before anybody takes any out. */
  reserve: number;
  /** Under `tight` weeks they give something up. Over `ease` weeks, with planes waiting, they try something. */
  tight: number; ease: number;
  /** They give notice rather than go under this many weeks twice running. 0: they never would. */
  quit: number;
  /** What goes, in the order it goes. */
  cuts: readonly Cut[];
  /** Cents a month the owners live on. Skipped when money is tight. */
  living: number;
  /** Per 1000 of what is over the reserve, taken each month. */
  take: number;
  /** Per 1000 of everything invoiced, sent to head office. */
  fee: number;
  /** What the bank will lend on their name. */
  line: number;
  /** What they will put in of their own, in a bad year, before they have had enough. 0: there is nothing of their own left to put in. */
  backing: number;
  /** Cents a week for somebody to do what Gus and Linus did for nothing. */
  desk: number;
  /** Keeps people on through a slack season. */
  keeps: boolean;
  most: { bays: number; training: number };
}
export const OWNERS: Record<Owner, Temper> = {
  // Two people who built the place. They go without before anyone else does, and they stop too late.
  partners: { reserve: 15, tight: 8, ease: 12, quit: 0, cuts: ['night', 'bay', 'upkeep', 'training'], living: 900000, take: 250, fee: 0, line: 12000000, backing: 0, desk: 0, keeps: true, most: { bays: 4, training: 6 } },
  // The careful one, by himself. He would rather close with everyone paid.
  linus: { reserve: 20, tight: 11, ease: 18, quit: 6, cuts: ['training', 'night', 'bay', 'upkeep'], living: 500000, take: 200, fee: 0, line: 14000000, backing: 0, desk: 0, keeps: false, most: { bays: 4, training: 4 } },
  // Everyone who works there. Pay bends before the roster does. A bank is slow to lend to forty people at once.
  cooperative: { reserve: 14, tight: 8, ease: 12, quit: 0, cuts: ['night', 'upkeep', 'bay', 'training'], living: 0, take: 400, fee: 0, line: 7000000, backing: 0, desk: 110000, keeps: true, most: { bays: 4, training: 8 } },
  // The landlord. He can always meet a payday, and he can always count what the building would fetch without them.
  // When he has had enough he pays everybody to the cent. He has to walk down the Rise the next morning.
  astley: { reserve: 8, tight: 6, ease: 10, quit: 0, cuts: ['training', 'ride', 'night', 'bay'], living: 0, take: 800, fee: 0, line: 16000000, backing: 15000000, desk: 120000, keeps: false, most: { bays: 4, training: 2 } },
  // Head office. Deep pockets, short patience, no use for a crab boat engine. They send planes of their own to be
  // mended, and everything over six weeks of money goes the other way. At the end they pay wages and nobody else.
  outside: { reserve: 6, tight: 5, ease: 5, quit: 0, cuts: ['training', 'ride', 'night', 'bay', 'upkeep'], living: 0, take: 1000, fee: 50, line: 0, backing: 30000000, desk: 90000, keeps: false, most: { bays: 4, training: 1 } },
  nobody: { reserve: 0, tight: 0, ease: 0, quit: 0, cuts: [], living: 0, take: 0, fee: 0, line: 0, backing: 0, desk: 0, keeps: true, most: { bays: 0, training: 0 } },
};
