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
  /** Months between the meetings at which anything can be settled. 1: whenever the figures come in. */
  meets: number;
  /** How many more they take in than there is room for, because nobody there has the job of saying no. */
  yes: number;
  /** Per 1000: how much more of it comes back. Everybody signed for it, so nobody did. */
  blame: number;
  /** Per 1000 of the way: how far a new pair of hands is offered what everybody gets, and not what the trade is worth. */
  level: number;
  /** Nobody sends a fitter to forty people at once without the money first. */
  upfront: boolean;
  /** Years a new plan is given, and how many quarters in a row it may fail to pay after that. Every quarter it has paid buys it one more, up to two years of them. */
  plan: number; waits: number;
  most: { bays: number; training: number };
}
/** One person, or two who have known each other for thirty years, and it is settled by the time the kettle has boiled. */
const ALONE = { meets: 1, yes: 0, blame: 0, level: 0, upfront: false, plan: 0, waits: 0 };
export const OWNERS: Record<Owner, Temper> = {
  // Two people who built the place. They go without before anyone else does, and they stop too late.
  partners: { reserve: 15, tight: 8, ease: 12, quit: 0, cuts: ['night', 'bay', 'upkeep', 'training'], living: 900000, take: 250, fee: 0, line: 12000000, backing: 0, desk: 0, keeps: true, ...ALONE, most: { bays: 4, training: 6 } },
  // The careful one, by himself. He would rather close with everyone paid.
  linus: { reserve: 20, tight: 11, ease: 18, quit: 6, cuts: ['training', 'night', 'bay', 'upkeep'], living: 500000, take: 200, fee: 0, line: 14000000, backing: 0, desk: 0, keeps: false, ...ALONE, most: { bays: 4, training: 4 } },
  // Everyone who works there. Pay bends before the roster does, and whoever can get whole pay somewhere else goes and gets it.
  // Nothing is settled between meetings. In a good year they share it out, so there is less put by when the big machine goes. A bank is slow to lend to forty people at once.
  cooperative: { reserve: 12, tight: 8, ease: 12, quit: 0, cuts: ['night', 'upkeep', 'training', 'bay'], living: 0, take: 500, fee: 0, line: 7000000, backing: 0, desk: 110000, keeps: true, meets: 3, yes: 2, blame: 20, level: 450, upfront: true, plan: 0, waits: 0, most: { bays: 4, training: 8 } },
  // The landlord. He can always meet a payday, and he can always count what the building would fetch without them.
  // He does not make it smaller. It pays or it goes. When he has had enough he pays everybody to the cent, because he has to walk down the Rise the next morning.
  astley: { reserve: 12, tight: 5, ease: 10, quit: 0, cuts: ['training', 'ride', 'night'], living: 0, take: 600, fee: 0, line: 16000000, backing: 25000000, desk: 120000, keeps: false, ...ALONE, plan: 2, waits: 4, most: { bays: 4, training: 1 } },
  // Head office. Deep pockets, short patience, no use for a crab boat engine. They send planes of their own to be
  // mended, and everything over six weeks of money goes the other way. At the end they pay wages and nobody else.
  outside: { reserve: 6, tight: 5, ease: 5, quit: 0, cuts: ['training', 'ride', 'night', 'bay', 'upkeep'], living: 0, take: 1000, fee: 50, line: 0, backing: 60000000, desk: 90000, keeps: false, ...ALONE, plan: 2, waits: 4, most: { bays: 4, training: 1 } },
  nobody: { reserve: 0, tight: 0, ease: 0, quit: 0, cuts: [], living: 0, take: 0, fee: 0, line: 0, backing: 0, desk: 0, keeps: true, ...ALONE, most: { bays: 0, training: 0 } },
};
