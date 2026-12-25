// One shift on the floor. Hands, the jig and the clock, all in whole minutes.
// A job is worked in the order of its steps. Inside a shift a trade's minutes
// move freely between jobs. Nothing is borrowed from tomorrow.
import type { OrderKind, Trade, WorksPolicy } from './types.ts';
import { TRADES } from './types.ts';
import { up } from './money.ts';

/** Nine to six. */
export const SHIFT = 540;
export interface Step { trade: Trade; left: number; machine: boolean; part?: boolean }
/** An order as the works carries it, with the things only the world knows under `hush`. */
export interface Job {
  id: number; kind: OrderKind; customer: string; craft: string; sworn: boolean;
  steps: Step[];
  /** Labour it came in with, and labour still to do. */
  whole: number; left: number;
  part: string; partsDue: number;
  /** Parts it takes, how many are still to be ordered, and whether they are in the craft yet. */
  kit: number; need: number; bought: boolean; fitted: boolean;
  taken: number; due: number; price: number; deposit: number; spent: number;
  /** 0 waiting, 1 bay, 2 bench, 3 slip. */
  place: number; bay: number;
  late: boolean;
  /** Times an inspector has looked at it. */
  tries: number;
  /** Working minutes stood still, by cause. See LOST. */
  lost: number[]; ahead: number;
  /** Drawn once. Settles ties without favouring low numbers. */
  lot: number;
  done: number; gone: number;
  /** Never read until the day it shows. */
  hush: { /** days late they will pay, or -1 for never */ pays: number; /** days late they will stand */ patience: number; /** days the part will slip when it is due */ slip: number };
}
export const NO = Object.fromEntries(TRADES.map((k, i) => [k, i])) as Record<Trade, number>;
export const LOST = { part: 0, place: 1, broken: 2, jig: 3, stop: 4, rework: 5, hands: 6, busy: 13 } as const;   // hands and busy run on for seven trades
export const LOSSES = 20;

/** How many of a trade can get round one craft. */
const CREW = [10, 5, 5, 2, 4, 4, 4];
const BENCH = 2;

export interface Shop {
  /** Hands of each trade here this shift, and the minutes they have not spent yet. */
  hands: number[]; supply: number[];
  jig: number; broken: boolean;
  used: number[]; jigUsed: number;
  /** Who had each trade last, and who had the jig. */
  last: number[]; lastJig: number;
}

const lose = (j: Job, cause: number, minutes: number): void => { if (minutes > 0) j.lost[cause] += minutes; };

/** Gives a job as much of this shift as it can use. Returns the minute of the shift it was finished, or -1. */
export function work(j: Job, shop: Shop): number {
  let clock = 0;
  while (j.steps.length) {
    const s = j.steps[0], k = NO[s.trade], rest = SHIFT - clock;
    if (rest === 0) return -1;
    if (j.place === 0 && s.trade !== 'stores') { lose(j, LOST.place, rest); return -1; }
    if (s.part && j.partsDue) { lose(j, j.bought ? LOST.part : LOST.stop, rest); return -1; }
    if (s.machine && shop.broken) { lose(j, LOST.broken, rest); return -1; }
    // One pair of hands fits at the jig.
    const crew = Math.min(s.machine ? 1 : j.place === 2 ? BENCH : CREW[k], shop.hands[k]);
    if (crew === 0) { lose(j, LOST.hands + k, rest); return -1; }
    const can = Math.min(s.left, crew * rest, shop.supply[k], s.machine ? shop.jig : s.left);
    if (can > 0) {
      s.left -= can; j.left -= can; clock += up(can, crew);
      shop.supply[k] -= can; shop.used[k] += can; shop.last[k] = j.id;
      if (s.machine) { shop.jig -= can; shop.jigUsed += can; shop.lastJig = j.id; }
    }
    if (s.left > 0) {
      const queue = s.machine && shop.jig === 0;
      if (clock < SHIFT) { lose(j, queue ? LOST.jig : LOST.busy + k, SHIFT - clock); const a = queue ? shop.lastJig : shop.last[k]; if (a && a !== j.id) j.ahead = a; }
      return -1;
    }
    j.steps.shift();
  }
  return clock;
}

/** Who gets the next free hour. */
export const line = (push: WorksPolicy['push'], first = 0) => (a: Job, b: Job): number =>
  (a.id === first ? -1 : b.id === first ? 1 : 0)
  || (push === 'oldest' ? a.taken - b.taken : push === 'easy' ? a.left - b.left : (b.sworn ? 1 : 0) - (a.sworn ? 1 : 0) || a.due - b.due)
  || a.lot - b.lot || a.id - b.id;
