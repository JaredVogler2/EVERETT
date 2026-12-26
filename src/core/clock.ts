// Time in Bellwether is whole minutes since midnight at the start of Year 0.
// Years have 365 days. The first evening is Friday, October 14, Year 0.
export const HOUR = 60, DAY = 1440, YEAR = 365 * DAY;
export const FIRST_DAY = 286;
/** Midnight at the start of the first evening. */
export const START = FIRST_DAY * DAY;
export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
export const MONTH_START: readonly number[] = MONTH_DAYS.map((_, i) => MONTH_DAYS.slice(0, i).reduce((a, b) => a + b, 0));
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

/** at(year, day of year 0..364, minute of day) */
export const at = (year: number, day: number, minute = 0): number => (year * 365 + day) * DAY + minute;
export const dayOf = (t: number): number => Math.floor(t / DAY);
export const minuteOf = (t: number): number => ((t % DAY) + DAY) % DAY;
export const yearOf = (t: number): number => Math.floor(dayOf(t) / 365);
export const dayOfYear = (t: number): number => ((dayOf(t) % 365) + 365) % 365;
/** 0 is Monday. */
export const weekdayOf = (t: number): number => (((dayOf(t) + 5) % 7) + 7) % 7;
export const monthOf = (t: number): number => { const d = dayOfYear(t); let m = 11; while (MONTH_START[m] > d) m--; return m; };
export const dateOf = (t: number): number => dayOfYear(t) - MONTH_START[monthOf(t)] + 1;
/** The first minute of the next calendar month after t. */
export const nextMonth = (t: number): number => { const y = yearOf(t), m = monthOf(t); return m === 11 ? at(y + 1, 0) : at(y, MONTH_START[m + 1]); };

/** "6:08 pm" the way a person would say it. */
export const clockText = (t: number): string => {
  const m = minuteOf(t), h = Math.floor(m / 60), n = h % 12 || 12;
  return `${n}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
export const dateText = (t: number): string => `${WEEKDAYS[weekdayOf(t)]}, ${MONTHS[monthOf(t)]} ${dateOf(t)}`;
export const seasonOf = (t: number): 'winter' | 'spring' | 'summer' | 'autumn' => { const m = monthOf(t); return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; };
