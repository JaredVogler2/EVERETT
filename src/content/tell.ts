// Small things every script needs.
import { castId, type Pid } from '../core/cast.ts';
import { EVENING, type EveningNumbers } from '../core/evening.ts';
import type { Scene } from '../core/scene.ts';
import type { World } from '../core/world.ts';
import type { TownCommand } from '../core/town/types.ts';

export const who = castId;
/** Aircraft in the other bays follow the works on this date. What the
 * neighbours do in Four after hours is a separate question. The small
 * scene fixtures have no property register, so supply their old default. */
export function workingBays(w: World, fallback = 3, t = w.t): number {
  return w.town.place?.('works', t)?.bays ?? fallback;
}
/** The evening's numbers for this world. Tests and later histories can move the weather or the clock. */
export function numbers(w: World): EveningNumbers {
  const over = w.story.flags; const n = { ...EVENING };
  for (const k of Object.keys(n) as (keyof EveningNumbers)[]) { const v = over['evening.' + k]; if (typeof v === 'number') n[k] = v; }
  return n;
}
/** A fact this person now holds. Used to pick what they can say, never to tell them something. */
export const knows = (s: Scene, what: string): boolean => s.world.story.flags[`k:${s.you}:${what}`] === true;
export const learn = (s: Scene, what: string, who: Pid = s.you): void => { s.world.story.flags[`k:${who}:${what}`] = true; };
export const told = (w: World, who: Pid, what: string): boolean => w.story.flags[`k:${who}:${what}`] === true;
/** Orders for the town that wait until the town is next awake. Scenes on the first evening run before it is built. */
export function owe(w: World, c: TownCommand): void { const list = (w.story.arg.owed as TownCommand[] | undefined) ?? []; list.push(c); w.story.arg.owed = list; }
export function settle(w: World): void { const list = (w.story.arg.owed as TownCommand[] | undefined) ?? []; delete w.story.arg.owed; for (const c of list) w.town.tell(c); }
/** A decision, for the town’s own memory, so that whatever follows from it can be followed back. What to put under `because` in the orders that carry it out. */
export const roots = (w: World, by: Pid, key: string, option: string): string[] => w.town.tell({ k: 'chose', who: by, key, option }).ok ? [key] : [];
const ONES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
/** Numbers the way people say them, up to a hundred. */
export const say = (n: number): string => n < 20 ? ONES[n] ?? String(n) : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '') : String(n);
/** The same, however many there are. */
export const many = (n: number): string => n < 100 ? say(n) : n < 1000 ? `${say(Math.floor(n / 100))} hundred${n % 100 ? ` and ${say(n % 100)}` : ''}` : `${say(Math.floor(n / 1000))} thousand${n % 1000 ? `${n % 1000 < 100 ? ' and' : ','} ${many(n % 1000)}` : ''}`;
export const minutesOf = (n: number): string => n === 1 ? 'a minute' : `${say(n)} minutes`;

/** What Gus put where the raffle was, the day she couldn't go and say it. */
const CHALK: Record<string, string> = { shut: 'BAY FOUR SHUTS FRIDAY.', night: 'NO NIGHTS AFTER NEW YEAR’S.', crew: 'IT’S ALL OF YOURS NOW.', sell: 'THE WORKS IS SOLD. I’M SORRY.' };
/** What's chalked along the bottom of the planning board by a given year. Nobody remembers who wrote the raffle. */
export function chalked(w: World, year: number): { note: 'raffle' | 'carry' | 'both' | 'none'; over: string } {
  const f = w.story.flags, kept = f['g.ride'] === 'voucher', said = f['g.told'] === 'board' ? CHALK[String(f['g.bay'])] ?? '' : '';
  if (kept) return { note: year < 4 && !said ? 'both' : 'carry', over: year < 4 ? said : '' };
  return said ? { note: 'none', over: year < 9 ? said : '' } : { note: 'raffle', over: '' };
}
