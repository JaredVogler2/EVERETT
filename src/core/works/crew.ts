// A stand-in for the town, so the works can be run, tested and compared without
// two thousand people in the room. It hires when there are places, slowly where
// a trade is scarce. People fall ill, move on and finish their time. It knows
// nothing about the works except what openings() says.
import type { Pid } from '../cast.ts';
import { DAY, START, dayOf, monthOf, nextMonth, yearOf } from '../clock.ts';
import { between, bits, chance } from '../dice.ts';
import { SHIFT } from './floor.ts';
import { APPRENTICE, WAGES, Works } from './index.ts';
import { cut, sum } from './money.ts';
import { storm, weekNo, weekday } from './outside.ts';
import { TRADES, type Hand, type Opening, type Trade, type WorksNews, type WorksPolicy } from './types.ts';

/** Chances in a hundred of filling one place in one month. */
const FOUND: Record<Trade, number> = { airframe: 50, engine: 45, electrical: 32, inspect: 9, machine: 40, paint: 55, stores: 75 };

export class Crew {
  readonly seed: number;
  roster: Hand[] = [];
  next: Pid = 1000;
  hired = 0; letGo = 0; trained = 0; quit = 0;
  constructor(seed: number) { this.seed = seed; }

  /** The people who were already there. */
  static first(seed: number, works: Works): Crew {
    const c = new Crew(seed);
    for (const o of works.openings(START, [])) {
      for (let i = 0; i < o.change; i++) { const pid = c.next++; c.roster.push({ pid, trade: o.trade, shift: o.shift, wage: o.wage, apprentice: o.apprentice, since: START - between(o.apprentice ? 60 : 200, o.apprentice ? 800 : 6000, seed, 'crew.since', pid) * DAY }); }
    }
    return c;
  }
  clone(): Crew { const c = new Crew(this.seed); Object.assign(c, this); c.roster = this.roster.map(h => ({ ...h })); return c; }

  /** What everyone really gave between two moments: the shift, less illness, holidays and weather. */
  minutes(from: number, to: number): Record<Trade, number> {
    const out = Object.fromEntries(TRADES.map(k => [k, 0])) as Record<Trade, number>;
    let days = 0;
    for (let d = dayOf(from); d < dayOf(to); d++) if (weekday(d) < 5) days++;
    const w = weekNo(dayOf(from)), m = monthOf(from), off = (storm(this.seed, w) ? 60 : 0) + (m === 7 ? 90 : 0) + (dayOf(from) % 365 > 355 ? 400 : 0);
    TRADES.forEach((k, i) => { const heads = this.roster.reduce((n, h) => n + (h.trade === k ? 1 : 0), 0); out[k] = cut(heads * SHIFT * days, between(890, 985, this.seed, 'turned up', i, w) - off, 1000); });
    return out;
  }
  /** A shut works opens. Three in four of the places fill at once, from people who never stopped listening for the whistle. */
  back(t: number, openings: readonly Opening[]): void {
    const day = dayOf(t);
    this.roster = [];
    for (const o of openings) for (let i = 0; i < o.change; i++) if (chance(3, 4, this.seed, 'comes back', TRADES.indexOf(o.trade), day, i)) this.roster.push({ pid: this.next++, trade: o.trade, shift: o.shift, wage: o.wage, apprentice: o.apprentice, since: t });
  }
  /** One month of people coming and going. Draws hang on the month and the place, not on who happened to be hired before. */
  month(t: number, openings: readonly Opening[], sour = false, thin = 0): void {
    const m = yearOf(t) * 12 + monthOf(t), s = this.seed;
    // `thin` is how much of their pay is being kept back, per 1000, once it has gone on a while. Whoever could have all of it somewhere else is the first to go.
    this.roster = this.roster.filter(h => { if (!chance(6 + (h.apprentice ? 0 : cut(thin, 50, 1000)), 1000, s, 'moves on', h.pid, m)) return true; this.quit++; return false; });
    for (const h of this.roster) if (h.apprentice && t - h.since >= 3 * 365 * DAY) { h.apprentice = false; h.wage = WAGES[h.trade]; h.since = t; this.trained++; }
    for (const o of openings) {
      if (o.change < 0) {
        // Last in, first out. A tie on the date goes by lot.
        const go = this.roster.filter(h => h.trade === o.trade && h.shift === o.shift && h.apprentice === o.apprentice).sort((a, b) => b.since - a.since || bits(s, 'last in', a.pid) - bits(s, 'last in', b.pid)).slice(0, -o.change);
        this.letGo += go.length; const out = new Set(go); this.roster = this.roster.filter(h => !out.has(h));
      }
      const odds = cut(cut(o.apprentice ? 70 : FOUND[o.trade], sour ? 1 : 2, 2), o.apprentice ? 1000 : Math.min(1000, 1000 - 2 * cut(WAGES[o.trade] - o.wage, 1000, WAGES[o.trade])), 1000);
      for (let i = 0; i < o.change; i++) if (chance(odds, 100, s, 'hired', TRADES.indexOf(o.trade) * 4 + (o.apprentice ? 2 : 0) + (o.shift === 'night' ? 1 : 0), m, i)) { this.roster.push({ pid: this.next++, trade: o.trade, shift: o.shift, wage: o.apprentice ? APPRENTICE : o.wage, apprentice: o.apprentice, since: t }); this.hired++; }
    }
  }
}

/** What the hands would say to somebody from outside, when there is no town to ask them in. Whoever is owed some of their pay would like to have it, whoever has only just come has less to lose, and head office has no use for a boat engine. */
export function hands(seed: number, t: number, roster: readonly Hand[], works: Works): { yes: number; no: number } {
  const each = Math.floor(works.offer / Math.max(1, roster.length)), mood = between(-14, 14, seed, 'mood', dayOf(t)) + (each > 2000000 ? 8 : each > 1000000 ? 3 : 0) + (works.held ? 14 : 0);
  let yes = 0; for (const h of roster) if (chance(35 + mood + (t - h.since < 2 * 365 * DAY ? 12 : 0) - (h.trade === 'engine' ? 15 : 0), 100, seed, 'vote', h.pid, dayOf(t))) yes++; return { yes, no: roster.length - yes };
}
export interface Trial {
  works: Works; crew: Crew;
  /** Absolute minute it closed, 0 if it did not. */
  closed: number; why: string;
  weeks: number;
  /** Bays open at the end, and the fewest it ever ran on while it was open. */
  bays: number; least: number;
  /** Person-months of work given, wages paid, and wages never paid. */
  months: number; wages: number; unpaid: number;
}
export interface TrialOptions {
  years?: number; start?: Partial<WorksPolicy>;
  /** Called before each week is worked, with everything a person in the office could reach. */
  act?: (works: Works, t: number, crew: Crew) => void;
  /** Called with everything that happened, in order. `paid` is there on paydays. */
  hear?: (news: readonly WorksNews[], t: number, works: Works, crew: Crew, paid?: readonly { pid: Pid; cents: number }[]) => void;
  /** Called on the first of every month while the works is shut. Whoever wants it back can say so here. Without this, shut is the end. */
  after?: (works: Works, t: number, crew: Crew) => void;
}
/** Mondays and first-of-the-months from the first evening on, until the works shuts for good or the years run out. */
export function trial(seed: number, opt: TrialOptions = {}): Trial {
  const works = Works.create(seed), crew = Crew.first(seed, works), end = START + (opt.years ?? 30) * 365 * DAY;
  if (opt.start) works.set(START, opt.start, 0);
  let t = START, pay = nextMonth(START), months = 0, least = 4, sour = 0, weeks = 0, shut = 0;
  while (t < end && (works.open || opt.after)) {
    if (!works.open) {
      shut ||= t; crew.roster = [];
      opt.after!(works, t, crew);
      if (works.open) { shut = 0; crew.back(t, works.openings(t, [])); pay = nextMonth(t); }
      else t = nextMonth(t);
      continue;
    }
    const monday = (dayOf(t) + 7 - weekday(dayOf(t))) * DAY;
    opt.act?.(works, t, crew);
    if (!works.open) continue;
    if (pay <= monday && pay > t) {
      const news = works.week(pay, crew.roster, crew.minutes(t, pay)), day = works.payday(pay, crew.roster);
      months += crew.roster.length;
      sour = day.news.some(n => n.kind === 'shortpay') ? 6 : Math.max(0, sour - 1);
      opt.hear?.([...news, ...day.news], pay, works, crew, day.paid);
      if (works.open && works.offer) { const v = hands(seed, pay, crew.roster, works); works.vote(pay, v.yes, v.no, crew.roster[0]?.pid ?? 0); }
      if (works.open) crew.month(pay, works.openings(pay, crew.roster), sour > 0, works.held > 2 ? works.back : 0);
      t = pay; pay = nextMonth(pay);
      if (t === monday) { weeks++; least = Math.min(least, works.open ? works.policy.bays : least); }
      continue;
    }
    const news = works.week(monday, crew.roster, crew.minutes(t, monday));
    opt.hear?.(news, monday, works, crew);
    if (works.open) least = Math.min(least, works.policy.bays);
    t = monday; weeks++;
  }
  const b = works.books();
  return { works, crew, closed: works.open ? 0 : shut || t, why: works.open ? '' : (works.pack() as { why: string }).why, weeks, bays: works.policy.bays, least, months, wages: b.moved.wages, unpaid: works.open ? 0 : sum(works.claims().filter(c => c.to === 'wages').map(c => c.cents)) };
}
