// The works on the first morning, Friday, October 14, Year 0. The same in every
// history: three planes in, Bay Four dark, one inspector, and a mail plane
// promised to the outer islands by five o'clock next Friday with a strut
// fitting still on a truck somewhere. What comes after is up to the seed.
import { DAY, FIRST_DAY } from '../clock.ts';
import { bits } from '../dice.ts';
import { LOSSES, LOST, SHIFT, type Job, type Step } from './floor.ts';
import { sum } from './money.ts';
import type { OrderKind, Trade } from './types.ts';

/** The mail plane's number on the board. */
export const MAIL_PLANE = 1;
/** Who was on the books the day before, by trade: one inspector, where there should be two. Two of these are learning. */
export const FIRST_HANDS: readonly number[] = [14, 8, 6, 1, 4, 4, 4];
const FIRST_PAYROLL = 14 * 340000 + 8 * 350000 + 6 * 355000 + 450000 + 4 * 345000 + 4 * 300000 + 4 * 265000 + 2 * 150000;

type Line = [trade: Trade, left: number, mark?: 'jig' | 'part'];
const job = (seed: number, id: number, kind: OrderKind, customer: string, craft: string, place: number, bay: number, taken: number, due: number, price: number, deposit: number, whole: number, part: string, partsDue: number, kit: number, sworn: boolean, lines: Line[]): Job => {
  const steps: Step[] = lines.map(([trade, left, mark]) => ({ trade, left, machine: mark === 'jig', ...(mark === 'part' ? { part: true } : {}) })), left = sum(steps.map(s => s.left));
  return {
    id, kind, customer, craft, sworn, steps, whole, left, part, partsDue, kit, need: 0, bought: true, fitted: !steps.some(s => s.part), taken: taken * DAY + 600, due: due * DAY + 1020, price, deposit, spent: 0,
    place, bay, late: false, tries: 0, lost: new Array<number>(LOSSES).fill(0), ahead: 0, lot: bits(seed, 'lot', id), done: 0, gone: 0, hush: { pays: 0, patience: 40, slip: 0 },
  };
};
export function opening(seed: number): { cash: number; bank: number; jobs: Job[]; dues: { day: number; cents: number; order: number; missed: number; pays: number }[]; bills: { day: number; cents: number; kind: 'parts' | 'running'; order: number }[]; hands: readonly number[]; payroll: number } {
  const d = FIRST_DAY;
  const mail = job(seed, MAIL_PLANE, 'mail', 'Outer Isles Mail', 'mail plane', 1, 3, d - 24, d + 7, 3150000, 0, 27400, 'a strut fitting', (d + 5) * DAY + 630, 5, true, [['airframe', 1900, 'part'], ['electrical', 600], ['inspect', 1100]]);
  mail.lost[LOST.part] = 7 * SHIFT;
  return {
    cash: 33000000, bank: 3500000, hands: FIRST_HANDS, payroll: FIRST_PAYROLL,
    jobs: [
      mail,
      job(seed, 2, 'survey', 'Longtide Survey', 'survey plane', 1, 2, d - 46, d + 21, 7900000, 2370000, 61500, 'a camera mount', 0, 9, false, [['paint', 2600], ['inspect', 2400]]),
      job(seed, 3, 'duster', 'Pell and Daughters', 'crop duster', 1, 1, d - 11, d + 157, 6800000, 1700000, 58200, 'a spray pump', 0, 11, false, [['airframe', 9500], ['machine', 1700, 'jig'], ['airframe', 11000, 'part'], ['engine', 12000], ['paint', 8000], ['inspect', 2300]]),
      job(seed, 4, 'boat', 'a crabber', 'crab boat engine', 2, 0, d - 9, d + 7, 372000, 0, 4600, 'a water pump', 0, 2, false, [['engine', 3600, 'part'], ['inspect', 380]]),
      job(seed, 5, 'boat', 'the oyster dock', 'launch engine', 2, 0, d - 4, d + 14, 455000, 0, 5000, 'a shaft seal', 0, 3, false, [['engine', 4600, 'part'], ['inspect', 400]]),
      job(seed, 6, 'boat', 'the pilot station', 'launch engine', 2, 0, d - 2, d + 14, 498000, 0, 5180, 'a magneto', 0, 4, false, [['engine', 1500], ['machine', 420, 'jig'], ['engine', 2900, 'part'], ['inspect', 360]]),
      job(seed, 7, 'float', 'the Teal sisters', 'floatplane', 0, 0, d - 4, d + 77, 6450000, 1935000, 55900, 'a float keel', (d + 12) * DAY + 600, 9, false, [['stores', 2600], ['airframe', 16500], ['airframe', 1500, 'jig'], ['airframe', 13000, 'part'], ['electrical', 9000], ['paint', 10700], ['inspect', 2600]]),
    ],
    dues: [
      { day: d + 11, cents: 4120000, order: 0, missed: 0, pays: 0 },
      { day: d + 25, cents: 2875000, order: 0, missed: 0, pays: 0 },
    ],
    bills: [
      { day: d + 3, cents: 1140000, kind: 'parts', order: 0 },
      { day: d + 10, cents: 305000, kind: 'running', order: 0 },
      { day: d + 17, cents: 1390000, kind: 'parts', order: 3 },
      { day: d + 26, cents: 990000, kind: 'parts', order: 7 },
    ],
  };
}
