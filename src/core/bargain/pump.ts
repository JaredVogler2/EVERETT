// The pump on Cooper's Rise. Two houses share it and take a week each: the
// strainer out, the grit off it, the strainer back. Nobody watches anybody do it.
// A dry week hides a missed turn, and a storm browns the water of somebody who
// was out there on Monday with a brush. So the tap is not a fair witness, and
// each of them has to decide what to make of the other from it.
//
// Money is whole cents and rounds down. Odds are per 1000.
import type { Pid } from '../cast.ts';
import { bits, chance, roll } from '../dice.ts';
import type { Temper } from './ride.ts';

/** 0 is Emeline and 1 is Walt. */
export type Side = 0 | 1;
export type Act = 'keep' | 'skip';
export type Tap = 'clear' | 'brown' | 'dry';
/** Dry, showers, wet, storm. */
export type Rain = 0 | 1 | 2 | 3;
/** Weeks since the strainer was last out. After two it makes no odds. */
export type Left = 0 | 1 | 2;

/** How the week turns out, given the forecast: settled, or unsettled. */
export const ODDS: readonly (readonly number[])[] = [[650, 280, 60, 10], [100, 400, 350, 150]];
/** Four weeks in ten are unsettled, whatever the season. */
export const UNSETTLED = 400;
/** The man from the pump company, between the two of them. He cleans the strainer while he is there. */
export const BILL = 14000;

export interface House { side: Side; pid: Pid; temper: Temper; /** what an hour and a half with a wire brush is worth to them */ work: number; /** boiling it for a week */ brown: number; /** carrying it up the hill for a week */ dry: number }
export const HOUSES: readonly [House, House] = [
  { side: 0, pid: 35, temper: [5, 6, 5, 7, 6], work: 4200, brown: 1500, dry: 11000 },     // four hundred seedlings
  { side: 1, pid: 36, temper: [4, 7, 5, 4, 4], work: 3000, brown: 900, dry: 3000 },       // did this for a living
];
export interface Rules { /** A dial on the wall that says how long the strainer has been left. Either can read it. */ gauge: boolean; /** Cents each has in the tin at the hall. If your week ends badly, yours goes to the other one, and you put it back. 0: no tin. */ tin: number }

// ---- what happens ----

export const forecast = (seed: number, week: number): boolean => chance(UNSETTLED, 1000, seed, 'pump forecast', week);
export function rain(seed: number, week: number): Rain { let n = roll(1000, seed, 'pump rain', week); const odds = ODDS[forecast(seed, week) ? 1 : 0]; for (let r = 0; r < 3; r++) { n -= odds[r]; if (n < 0) return r as Rain; } return 3; }
export const tapOf = (left: Left, fell: Rain): Tap => (left + fell >= 4 ? 'dry' : left + fell === 3 ? 'brown' : 'clear');
export const leaves = (left: Left, act: Act): Left => (act === 'keep' ? 0 : Math.min(2, left + 1) as Left);
/** What that water costs somebody. */
export const harm = (h: House, tap: Tap): number => (tap === 'dry' ? h.dry + BILL / 2 : tap === 'brown' ? h.brown : 0);

export interface Week { week: number; who: Side; unsettled: boolean; fell: Rain; act: Act; left: Left; /** what the dial said on Sunday, if there was one */ dial: Left | null; tap: Tap; /** cents out of the tin to the other one */ fined: number }
export interface Pump { seed: number; week: number; turn: Side; left: Left; rules: Rules; /** oldest first. Nobody goes back further than ten years. */ weeks: readonly Week[]; spent: readonly [number, number]; kept: readonly [number, number]; turns: readonly [number, number]; dry: number }
export const pump = (seed: number, rules: Rules, turn: Side = 0): Pump => ({ seed, week: 0, turn, left: 0, rules, weeks: [], spent: [0, 0], kept: [0, 0], turns: [0, 0], dry: 0 });

/** They put up a dial, or start a tin, or stop. It says nothing about the weeks before. */
export const agreeTo = (p: Pump, rules: Rules): Pump => ({ ...p, rules });
/** Whether a week looks as if somebody did not do it. The dial says so outright. Without it all anybody has is the tap. */
export const looksBad = (rules: Rules, left: Left, tap: Tap): boolean => (rules.gauge ? left > 0 : tap !== 'clear');
export function step(p: Pump, act: Act): Pump {
  const who = p.turn, other = 1 - who as Side, fell = rain(p.seed, p.week), left = leaves(p.left, act), tap = tapOf(left, fell), fined = looksBad(p.rules, left, tap) ? p.rules.tin : 0;
  const spent: [number, number] = [p.spent[0], p.spent[1]], kept: [number, number] = [p.kept[0], p.kept[1]], turns: [number, number] = [p.turns[0], p.turns[1]];
  for (const h of HOUSES) spent[h.side] += harm(h, tap); spent[who] += (act === 'keep' ? HOUSES[who].work : 0) + fined; spent[other] -= fined; turns[who]++; if (act === 'keep') kept[who]++;
  const week: Week = { week: p.week, who, unsettled: forecast(p.seed, p.week), fell, act, left, dial: p.rules.gauge ? left : null, tap, fined };
  return { ...p, week: p.week + 1, turn: other, left: tap === 'dry' ? 0 : left, weeks: [...p.weeks.slice(-519), week], spent, kept, turns, dry: p.dry + (tap === 'dry' ? 1 : 0) };
}

// ---- what either of them can know ----

export interface Seen { week: number; who: Side; unsettled: boolean; fell: Rain; tap: Tap; /** their own doing. null when it was the other one's week */ act: Act | null; /** null without a dial */ left: Left | null; fined: number }
export interface View { me: Side; week: number; mine: boolean; unsettled: boolean; rules: Rules; /** oldest first */ weeks: readonly Seen[] }
/** Everything somebody could say about it and nothing they could not. Every mind below is handed one of these. */
export const view = (p: Pump, me: Side): View => ({ me, week: p.week, mine: p.turn === me, unsettled: forecast(p.seed, p.week), rules: p.rules, weeks: p.weeks.map(w => ({ week: w.week, who: w.who, unsettled: w.unsettled, fell: w.fell, tap: w.tap, act: w.who === me ? w.act : null, left: w.dial, fined: w.fined })) });

// ---- making something of it ----

const cut = (a: number, b: number, c: number): number => Math.floor(a * b / c);
const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export interface Reckoning { /** per 1000, that the other one does their week */ other: number; /** per 1000 each: how long they think the strainer has been left */ left: readonly [number, number, number]; /** per 1000, that they were let down last week */ sore: number }
/** What somebody makes of what they can see. Patient or curious people remember that it stormed. The rest look at the tap. */
export function reckon(h: House, v: View): Reckoning {
  const [patience, pride, warmth, caution, curiosity] = h.temper, fair = patience + curiosity > 9, open = clamp(560 + 25 * (warmth - 5) - 25 * (caution - 5), 250, 800);
  let good = 0, bad = 0, sore = 0, left: [number, number, number] = [1000, 0, 0]; const other = (): number => Math.floor((2500 * open + 1000 * good) / (2500 + good + bad));
  for (const w of v.weeks) {
    const missed: [number, number, number] = [0, left[0], left[1] + left[2]];
    if (w.who === v.me) left = w.act === 'keep' ? [1000, 0, 0] : missed;
    else {
      const p = other(); let done: number;
      if (w.left !== null) done = w.left === 0 ? 1000 : 0;
      else if (!fair) done = w.tap === 'clear' ? 1000 : 0;
      else { const did = tapOf(0, w.fell) === w.tap ? p : 0, not = cut(1000 - p, missed.reduce((n, m, i) => n + (tapOf(i as Left, w.fell) === w.tap ? m : 0), 0), 1000); done = did + not ? cut(did, 1000, did + not) : 0; }
      good = cut(good, 97, 100) + done; bad = cut(bad, 97, 100) + cut(1000 - done, 20 + pride, 10); sore = 1000 - done;
      left = [done, cut(missed[1], 1000 - done, 1000), 0]; left[2] = 1000 - left[0] - left[1];
    }
    // The dial knows. So does anybody who saw the man from the pump company.
    if (w.left !== null) left = [0, 1, 2].map(i => (i === w.left ? 1000 : 0)) as [number, number, number];
    if (w.tap === 'dry') left = [1000, 0, 0];
  }
  return { other: other(), left, sore };
}
export interface Weighing { act: Act; cents: number; parts: Record<string, number> }
export interface Thought { act: Act; reckoning: Reckoning; considered: Weighing[] }
/** What the weather makes of a strainer left this long, on average: what it costs them, and the odds of it looking bad. */
const outlook = (h: House, odds: readonly number[], left: readonly number[], rules: Rules): { water: number; bad: number } => {
  let water = 0, bad = 0;
  for (let l = 0; l < 3; l++) for (let r = 0; r < 4; r++) { const n = left[l] * odds[r]; if (!n) continue; const tap = tapOf(l as Left, r as Rain); water += n * harm(h, tap); if (looksBad(rules, l as Left, tap)) bad += n; }
  return { water: Math.floor(water / 1e6), bad: Math.floor(bad / 1000) };
};
const USUAL = ODDS[0].map((n, i) => Math.floor((n * (1000 - UNSETTLED) + ODDS[1][i] * UNSETTLED) / 1000));
/** Monday, and it is their week. They reckon this week, the next one, and what it would cost if the other one stopped bothering. */
export function think(h: House, v: View): Thought {
  const [patience, pride, warmth] = h.temper, reckoning = reckon(h, v), { other, left, sore } = reckoning, odds = ODDS[v.unsettled ? 1 : 0], missed: [number, number, number] = [0, left[0], left[1] + left[2]];
  const next = (from: readonly [number, number, number]): number => Math.floor((other * outlook(h, USUAL, [1000, 0, 0], v.rules).water + (1000 - other) * outlook(h, USUAL, [0, from[0], from[1] + from[2]], v.rules).water) / 1000);
  // If they come to think badly of you, they do one week in four less than they did, for as long as you are the sort to look ahead.
  const dear = outlook(h, USUAL, [0, 1000, 0], v.rules).water - outlook(h, USUAL, [1000, 0, 0], v.rules).water, considered: Weighing[] = [];
  for (const act of ['keep', 'skip'] as const) {
    const after: [number, number, number] = act === 'keep' ? [1000, 0, 0] : missed, o = outlook(h, odds, after, v.rules);
    const parts = { work: act === 'keep' ? h.work : 0, water: o.water, tin: cut(o.bad, v.rules.tin, 1000), next: next(after), goodwill: cut(o.bad * (4 + patience), cut(other, dear, 4000), 1000), ...(act === 'keep' ? { fool: cut(sore, 150 * pride, 1000) } : { conscience: 60 * (pride + warmth) + 40 * warmth }) };
    considered.push({ act, parts, cents: Object.values(parts).reduce((a, b) => a + b, 0) });
  }
  considered.sort((a, b) => a.cents - b.cents || bits(v.week, 'which', h.pid, a.act.length) - bits(v.week, 'which', h.pid, b.act.length));
  return { act: considered[0].act, reckoning, considered };
}

// ---- habits ----

/** What anybody could say about a week that is over. `sure`: it could not have looked like that if they had done it. */
export interface Looked { bad: boolean; sure: boolean; unsettled: boolean; dry: boolean }
/** A rule of thumb with a mood. The mood moves only on what anybody could see. */
export interface Habit {
  name: string; moods: number;
  /** What they do, given the forecast, the dial if there is one, and their mood. */
  does(mood: number, unsettled: boolean, dial: Left | null): Act;
  /** Their mood after the other one's week. */
  then(mood: number, looked: Looked): number;
  /** And after their own. */
  after?(mood: number, act: Act, looked: Looked): number;
}
const same = (mood: number): number => mood, minimum = (unsettled: boolean, left: number | null): Act => (unsettled && left !== 0 ? 'keep' : 'skip');
export const HABITS = {
  /** Every week, whatever anybody else does. */
  steady: { name: 'steady', moods: 1, does: () => 'keep', then: same },
  /** Not once. */
  idle: { name: 'idle', moods: 1, does: () => 'skip', then: same },
  /** When the forecast is bad. */
  weather: { name: 'weather', moods: 1, does: (_, unsettled) => (unsettled ? 'keep' : 'skip'), then: same },
  /** Only when it is that or no water: the forecast is bad and the dial says the last week was not done. Without a dial, when the forecast is bad. */
  needs: { name: 'needs', moods: 1, does: (_, unsettled, dial) => minimum(unsettled, dial), then: same },
  /** The same without looking at anything. Counts the weeks it ought to have been left, supposing the other one counts too. */
  counts: { name: 'counts', moods: 3, does: (mood, unsettled) => minimum(unsettled, mood), then: (mood, l) => (l.dry ? 0 : leaves(mood as Left, minimum(l.unsettled, mood))), after: (mood, act, l) => (l.dry ? 0 : leaves(mood as Left, act)) },
  /** Does as was done. Every week, until one looks bad, and then not the next one. */
  even: { name: 'even', moods: 2, does: mood => (mood ? 'skip' : 'keep'), then: (_, l) => (l.bad ? 1 : 0) },
  /** The same, but remembers that it stormed. */
  fair: { name: 'fair', moods: 2, does: mood => (mood ? 'skip' : 'keep'), then: (_, l) => (l.bad && l.sure ? 1 : 0) },
  /** When the forecast is bad, unless the other one missed one that mattered. One each and it is forgotten. */
  bargain: { name: 'bargain', moods: 2, does: (mood, unsettled) => (unsettled && !mood ? 'keep' : 'skip'), then: (mood, l) => (l.bad && l.sure && l.unsettled ? 1 : mood), after: (mood, act) => (mood && act === 'skip' ? 0 : mood) },
  /** Every week until one looks bad. Then never again. */
  grudge: { name: 'grudge', moods: 2, does: mood => (mood ? 'skip' : 'keep'), then: (mood, l) => (mood || l.bad ? 1 : 0) },
} as const satisfies Record<string, Habit>;
export type HabitName = keyof typeof HABITS;
/** Somebody who goes by habit: what they do this week, from what they can see. */
export function habitual(habit: Habit, v: View): Act {
  let mood = 0;
  for (const w of v.weeks) { const l: Looked = { bad: w.left !== null ? w.left > 0 : w.tap !== 'clear', sure: w.left !== null || tapOf(0, w.fell) !== w.tap, unsettled: w.unsettled, dry: w.tap === 'dry' }; mood = w.who === v.me ? habit.after?.(mood, w.act!, l) ?? mood : habit.then(mood, l); }
  const last = v.weeks.at(-1), dial = !v.rules.gauge ? null : !last || last.tap === 'dry' ? 0 : last.left;
  return habit.does(mood, v.unsettled, dial);
}
/** So many weeks with nobody playing either of them. A mind is handed only its own view. */
export type Mind = (v: View) => Act;
export const mind = (who: Habit | 'self', side: Side): Mind => (who === 'self' ? v => think(HOUSES[side], v).act : v => habitual(who, v));
export function weeks(p: Pump, count: number, minds: readonly [Mind, Mind]): Pump { for (let n = 0; n < count; n++) p = step(p, minds[p.turn](view(p, p.turn))); return p; }
