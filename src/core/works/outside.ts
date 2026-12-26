// What the world asks of the works, and what it does to it. Everything here is a
// function of the seed and the calendar. No decision taken inside the gate can
// change a line of it, so two histories of one seed meet the same weather, the
// same customers at the door and the same bad luck.
import { MONTH_START, START, dayOf } from '../clock.ts';
import { between, bits, chance, pick, roll } from '../dice.ts';
import { LOSSES, type Job, type Step } from './floor.ts';
import { clamp, cut } from './money.ts';
import type { OrderKind, Trade } from './types.ts';

/** Weeks run Monday to Sunday. Day 2 of Year 0 is a Monday. */
export const weekNo = (day: number): number => Math.floor((day - 2) / 7);
export const mondayOf = (week: number): number => week * 7 + 2;
/** 0 is Monday. */
export const weekday = (day: number): number => (day + 5) % 7;
const yearOf = (day: number): number => Math.floor(day / 365);
const monthOf = (day: number): number => { const d = day % 365; let m = 11; while (MONTH_START[m] > d) m--; return m; };
const quarterOf = (day: number): number => yearOf(day) * 4 + Math.floor(day % 365 / 92);

// ---- slow things ----

const FADE = [1000, 900, 810, 729, 656, 590, 531, 478, 430, 387, 349, 314, 282, 254, 229, 206];
/** A slow tide. Each period's surprise fades over the sixteen after it. Per 1000, around 0. */
const tide = (seed: number, what: string, period: number, reach: number): number => {
  let n = 0;
  for (let k = 0; k < FADE.length; k++) n += FADE[k] * (roll(2 * reach + 1, seed, what, period - k) - reach);
  return Math.trunc(n / 1000);
};
/** Where thirty years take each kind of custom, per 1000 of where it began. */
const DRIFT: Record<OrderKind, [number, number]> = { float: [-300, 260], duster: [-650, 120], survey: [-250, 450], mail: [0, 0], boat: [-250, 250], ferry: [0, 0], group: [-300, 300] };
/** How much of this work there is about, per 1000 of an ordinary year. */
export function activity(seed: number, kind: OrderKind, day: number): number {
  const q = quarterOf(day), d = DRIFT[kind];
  if (!d[0] && !d[1]) return 1000;
  // Head office sends planes from everywhere, so its work does not go up and down with this coast's.
  return clamp(1000 + (kind === 'group' ? 0 : tide(seed, 'trade', q, 100)) + tide(seed, 'trade.' + kind, q, 74) + cut(between(d[0], d[1], seed, 'drift.' + kind), yearOf(day), 30), 300, 1800);
}
/** The share of planes a rival yard up the coast is taking this year, per 1000. Some last. Most do not. */
export function rival(seed: number, year: number): number {
  let until = 0, part = 0;
  for (let y = 1; y <= year; y++) if (y >= until && chance(7, 100, seed, 'rival', y)) { until = y + between(3, 11, seed, 'rival.stay', y); part = between(130, 330, seed, 'rival.share', y); }
  return year < until ? part : 0;
}
/** What the bank will risk this year, per 1000 of what it would usually risk. */
export const bank = (seed: number, year: number): number => { const n = roll(100, seed, 'bank', year); return n < 6 ? 250 : n < 22 ? 600 : 1000; };
/** What the site would fetch from someone who does not mend aeroplanes, per 1000 of the rent agreed in Year 0. */
export const letting = (seed: number, year: number): number => clamp(900 + tide(seed, 'letting', year, 60) + cut(between(-200, 700, seed, 'drift.letting'), year, 30), 500, 2200);
/** Someone from outside is looking for a yard to buy. Counted by half years. */
export const buyer = (seed: number, day: number): boolean => chance(35, 100, seed, 'buyer', Math.floor(day / 183));

// ---- quick things ----

const STORMY = [10, 9, 7, 5, 5, 7, 9, 12, 16, 15, 12, 10];      // weeks in a hundred
/** A week of weather that stops freight and breaks boats. */
export const storm = (seed: number, week: number): boolean => chance(STORMY[monthOf(mondayOf(week))], 100, seed, 'storm', week);
/** Compared with the wear on the jig. Low numbers find out. */
export const jigLuck = (seed: number, week: number): number => roll(10000, seed, 'jig', week);

// ---- who comes to the door ----

type Line = [trade: Trade, lo: number, hi: number, per1000: number, jig?: 'jig' | 'part'];
interface Trades {
  no: number;
  /** 1 a bay, 2 a bench, 3 the slip. */
  place: number;
  /** Chance per million on an ordinary working day. 0 for work that comes by arrangement. */
  rate: number; season: number[] | null;
  customers: string[]; craft: string[]; parts: string[];
  lines: Line[];
  /** Cents a minute of labour, cents a part, how many parts. */
  minute: number; unit: number; kit: [number, number];
  deposit: number;                       // per 1000 of the price
  terms: number;                         // days to pay after collection. -1: when the crop is in
  weeks: [number, number];               // from taking it to the date on the ticket
  fine: number;                          // per 1000 of the price, each day late
  missing: [number, number];             // per 1000: a part comes in days, a part comes in weeks
  sworn: number;                         // per 1000: somebody was given a word as well as a date
}
const COAST = [700, 800, 1100, 1200, 1200, 1100, 1000, 1100, 1200, 1100, 800, 700];
const CROPS = [1800, 1000, 300, 200, 200, 300, 400, 600, 1000, 2200, 2300, 1900];
const MAPS = [900, 1000, 1200, 1100, 900, 900, 900, 1000, 1100, 1100, 1000, 900];
const BOATS = [700, 900, 1300, 1400, 1300, 1100, 1000, 1000, 1000, 900, 700, 700];

export const BOOK: Record<OrderKind, Trades> = {
  float: {
    no: 0, place: 1, rate: 66000, season: COAST, customers: ['Sallow Point Charter', 'the Teal sisters', 'Bar Island Clinic', 'Low Water Lodge', 'a man who sells tide tables'], craft: ['floatplane'],
    parts: ['a strut fitting', 'a float keel', 'a propeller hub', 'a rudder cable set'],
    lines: [['stores', 1500, 4000, 1000], ['airframe', 11000, 24000, 1000], ['airframe', 2400, 5200, 700, 'jig'], ['machine', 3000, 8000, 500], ['airframe', 9000, 19000, 1000, 'part'], ['engine', 4000, 10000, 500], ['electrical', 5000, 13000, 700], ['paint', 5000, 11000, 700], ['inspect', 1800, 3400, 1000]],
    minute: 111, unit: 110000, kit: [6, 18], deposit: 300, terms: 14, weeks: [9, 14], fine: 6, missing: [300, 120], sworn: 200,
  },
  duster: {
    no: 1, place: 1, rate: 52000, season: CROPS, customers: ['Pell and Daughters', 'Brackfield Growers', 'Hanna Quill', 'Long Acre Dusting'], craft: ['crop duster'],
    parts: ['a hopper valve', 'a spray pump', 'a wing rib', 'an oil cooler'],
    lines: [['stores', 1200, 3200, 1000], ['airframe', 9000, 20000, 1000], ['machine', 2000, 4400, 600, 'jig'], ['airframe', 7000, 16000, 1000, 'part'], ['engine', 9000, 18000, 1000], ['electrical', 2000, 5000, 500], ['paint', 6000, 13000, 1000], ['inspect', 1600, 3000, 1000]],
    minute: 106, unit: 95000, kit: [6, 17], deposit: 250, terms: -1, weeks: [9, 13], fine: 8, missing: [300, 100], sworn: 150,
  },
  survey: {
    no: 2, place: 1, rate: 52000, season: MAPS, customers: ['Longtide Survey', 'the county map office', 'Heron Flats Timber', 'the storm office'], craft: ['survey plane'],
    parts: ['a camera mount', 'a wiring loom', 'a gyro', 'a cowl flap'],
    lines: [['stores', 1500, 3800, 1000], ['airframe', 8000, 17000, 1000], ['airframe', 2600, 5600, 750, 'jig'], ['machine', 2500, 6500, 600], ['electrical', 16000, 34000, 1000, 'part'], ['airframe', 5000, 10000, 1000], ['paint', 3000, 7000, 500], ['inspect', 2200, 4200, 1000]],
    minute: 120, unit: 150000, kit: [4, 13], deposit: 300, terms: 30, weeks: [8, 11], fine: 9, missing: [320, 140], sworn: 250,
  },
  mail: {
    no: 3, place: 1, rate: 0, season: null, customers: ['Outer Isles Mail'], craft: ['mail plane'],
    parts: ['a strut fitting', 'a cargo door hinge', 'an oil cooler', 'a mail net'],
    lines: [['airframe', 4000, 8000, 1000], ['engine', 2500, 5000, 1000, 'part'], ['electrical', 1500, 3500, 1000], ['inspect', 900, 1500, 1000]],
    minute: 126, unit: 90000, kit: [2, 6], deposit: 0, terms: 30, weeks: [5, 7], fine: 10, missing: [250, 60], sworn: 1000,
  },
  boat: {
    no: 4, place: 2, rate: 640000, season: BOATS, customers: ['a crabber', 'the oyster dock', 'the pilot station', 'a couple on a houseboat', 'the harbor watch', 'somebody’s uncle'], craft: ['crab boat engine', 'skiff engine', 'launch engine', 'outboard'],
    parts: ['a water pump', 'a shaft seal', 'a magneto'],
    lines: [['engine', 600, 2200, 1000], ['machine', 500, 2200, 500], ['machine', 300, 900, 150, 'jig'], ['engine', 700, 2400, 1000, 'part'], ['electrical', 300, 900, 300], ['inspect', 180, 420, 1000]],
    minute: 104, unit: 14000, kit: [1, 6], deposit: 0, terms: 0, weeks: [2, 5], fine: 4, missing: [200, 50], sworn: 60,
  },
  ferry: {
    no: 5, place: 3, rate: 0, season: null, customers: ['the crossing'], craft: ['the Soonest'],
    parts: ['a stern gland', 'a clutch plate', 'a length of shaft'],
    lines: [['stores', 1500, 3000, 1000], ['airframe', 8000, 14000, 1000], ['machine', 1800, 3200, 1000, 'jig'], ['machine', 3000, 6000, 1000], ['engine', 9000, 16000, 1000, 'part'], ['electrical', 3000, 6000, 1000], ['paint', 7000, 12000, 1000], ['inspect', 1500, 2500, 1000]],
    minute: 104, unit: 120000, kit: [5, 12], deposit: 0, terms: 30, weeks: [5, 6], fine: 10, missing: [250, 80], sworn: 1000,
  },
  group: {
    no: 6, place: 1, rate: 105000, season: null, customers: ['head office'], craft: ['company plane'],
    parts: ['a strut fitting', 'a propeller hub', 'a gyro'],
    lines: [['stores', 1500, 3500, 1000], ['airframe', 12000, 24000, 1000], ['airframe', 2400, 5000, 700, 'jig'], ['machine', 3000, 7000, 500], ['airframe', 9000, 18000, 1000, 'part'], ['engine', 6000, 12000, 700], ['electrical', 6000, 14000, 1000], ['paint', 5000, 9000, 600], ['inspect', 2000, 3400, 1000]],
    minute: 106, unit: 110000, kit: [6, 15], deposit: 0, terms: 14, weeks: [9, 12], fine: 6, missing: [260, 80], sworn: 0,
  },
};
/** The twice-yearly strip-down of a mail plane. The rest of its visits are the short list above. */
const OVERHAUL: Line[] = [['stores', 2000, 4000, 1000], ['airframe', 14000, 24000, 1000], ['airframe', 3000, 5200, 1000, 'jig'], ['machine', 4000, 8000, 1000], ['airframe', 10000, 18000, 1000, 'part'], ['engine', 8000, 14000, 1000], ['electrical', 8000, 14000, 1000], ['paint', 7000, 11000, 1000], ['inspect', 2600, 3800, 1000]];

/** Numbers for orders are numbers for visits. The same visit has the same number in every history. */
const visit = (day: number, no: number): number => 100 + (day - dayOf(START)) * 8 + no;
/** Five on the first Friday at or after this day. */
const friday = (day: number): number => (day + (4 - weekday(day) + 7) % 7) * 1440 + 1020;
/** The day the crop money comes in. */
export const harvest = (day: number): number => { const y = yearOf(day), cutoff = y * 365 + 243; return day < cutoff ? cutoff : day + 30; };

/** The visit itself: what is wrong with the craft, what they will pay, and what only time will tell. */
function draw(seed: number, kind: OrderKind, day: number, lines: readonly Line[], scale: number, level: number): Job {
  const b = BOOK[kind], id = visit(day, b.no), steps: Step[] = [];
  let whole = 0;
  lines.forEach(([trade, lo, hi, per, mark], i) => {
    if (per < 1000 && !chance(per, 1000, seed, 'needs', id, i)) return;
    const left = cut(between(lo, hi, seed, 'size', id, i), scale, 100);
    steps.push({ trade, left, machine: mark === 'jig', ...(mark === 'part' ? { part: true } : {}) }); whole += left;
  });
  const kit = Math.max(1, cut(between(b.kit[0], b.kit[1], seed, 'kit', id), scale, 100)), mood = clamp(Math.trunc((level - 1000) / 4), -70, 70);
  const price = cut(cut(whole, b.minute * (1000 + mood + between(-60, 60, seed, 'price', id)), 1000) + cut(kit * b.unit, 115, 100), 1, 100) * 100;
  const m = roll(1000, seed, 'missing', id), wait = m < b.missing[1] ? between(20, 55, seed, 'wait', id) : m < b.missing[1] + b.missing[0] ? between(4, 14, seed, 'wait', id) : 0;
  const early = kind === 'duster' && (monthOf(day) >= 8 || monthOf(day) < 1), spring = (yearOf(day) + (monthOf(day) >= 8 ? 1 : 0)) * 365 + 78;
  const pay = roll(1000, seed, 'pays', id);
  return {
    id, kind, customer: pick(b.customers, seed, 'customer', id), craft: pick(b.craft, seed, 'craft', id), sworn: chance(b.sworn, 1000, seed, 'sworn', id),
    steps, whole, left: whole, part: pick(b.parts, seed, 'part', id), partsDue: wait ? (day + wait) * 1440 + 600 : 0, kit, need: kit, bought: true, fitted: false,
    taken: day * 1440 + 600 + roll(300, seed, 'hour', id), due: early ? friday(spring) : friday(day + between(b.weeks[0], b.weeks[1], seed, 'weeks', id) * 7),
    price, deposit: cut(price, b.deposit, 100000) * 100, spent: 0, place: 0, bay: 0, late: false, tries: 0, lost: new Array<number>(LOSSES).fill(0), ahead: 0, lot: bits(seed, 'lot', id), done: 0, gone: 0,
    hush: { pays: kind === 'ferry' || kind === 'mail' || kind === 'group' ? 0 : pay < 9 ? -1 : pay < 90 ? 30 : 0, patience: between(15, 75, seed, 'patience', id), slip: chance(16, 100, seed, 'slip', id) ? between(4, 16, seed, 'slip.days', id) : 0 },
  };
}

/** How things stand this week. Worked out afresh when the week turns; never saved, because it can always be worked out again. */
export interface Air {
  q: number; w: number;
  /** How near each trade is to its ordinary year. */
  level: readonly number[]; rival: number;
  /** A storm in the last fortnight. Things that float are coming in broken. */
  blown: boolean;
  /** Where this seed's calendar work falls. */
  check: number; strip: number; refit: number;
}
export function air(seed: number, day: number, was: Air | null): Air {
  const q = quarterOf(day), w = weekNo(day);
  if (was && was.q === q && was.w === w) return was;
  const y = yearOf(day), quarter = was && was.q === q;
  return {
    q, w, level: quarter ? was.level : KINDS.map(k => activity(seed, k, day)), rival: quarter ? was.rival : rival(seed, y), blown: storm(seed, w - 1) || storm(seed, w - 2),
    check: was ? was.check : roll(5, seed, 'mail.check'), strip: was ? was.strip : roll(26, seed, 'mail.strip'), refit: weekNo(y * 365 + 12 + roll(12, seed, 'refit', y)),
  };
}
export const KINDS: readonly OrderKind[] = ['float', 'duster', 'survey', 'mail', 'boat', 'ferry', 'group'];
const DOOR = ['float', 'duster', 'survey', 'boat', 'group'] as const;

/** Everyone who comes to the gate on a working day, whether or not the works will have them. */
export function callers(seed: number, day: number, a: Air): Job[] {
  const out: Job[] = [], month = monthOf(day), wd = weekday(day);
  for (const kind of DOOR) {
    const b = BOOK[kind];
    let rate = cut(b.rate, a.level[b.no], 1000);
    if (b.season) rate = cut(rate, b.season[month], 1000);
    if (a.blown && (kind === 'float' || kind === 'boat')) rate = cut(rate, 160, 100);
    if (chance(rate, 1000000, seed, b.no + 1, day)) out.push(draw(seed, kind, day, b.lines, 100, a.level[b.no]));
  }
  // The mail planes and the ferry come by the calendar.
  if (wd === 1 && (a.w + a.check) % 5 === 0) out.push(draw(seed, 'mail', day, BOOK.mail.lines, 100, 1000));
  else if (wd === 3 && (a.w + a.strip) % 26 === 0) out.push(draw(seed, 'mail', day, OVERHAUL, 100, 1000));
  if (wd === 2 && a.w === a.refit) out.push(draw(seed, 'ferry', day, BOOK.ferry.lines, 100, 1000));
  else if (wd === 2 && chance(24, 1000, seed, 'ferry.repair', a.w)) out.push(draw(seed, 'ferry', day, BOOK.ferry.lines, 25, 1000));
  return out;
}
/** How much this caller cares what they have heard, 0..999. They come if the works is thought better of than this. */
export const doubt = (seed: number, id: number): number => roll(1000, seed, 'doubt', id);
/** The mail contract is put out to tender every three years. */
export const tender = (seed: number, after: number): number => {
  const first = weekNo(dayOf(START)) + between(28, 100, seed, 'tender');
  let w = first;
  while (w <= after) w += 156;
  return w;
};
/** What a hard-headed postmaster makes of everything the works cannot see. */
export const postmaster = (seed: number, week: number): number => roll(400, seed, 'postmaster', week);
