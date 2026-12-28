// What came of it. The first evening is over by a quarter past six. This tells
// the town what was decided, minute by minute, and what a few people meant to
// do about it afterwards. What does happen is the town's own business.
import { at, DAY, HOUR } from '../core/clock.ts';
import { evening, EVENING, JO, PIM, KIT, NELL, RUTH, SIX_PM } from '../core/evening.ts';
import type { EveningChoices, EveningFacts, EveningNumbers } from '../core/evening.ts';
import { TOWN_BATCH, type Work } from '../core/scene.ts';
import type { Feature } from '../core/town/lots.ts';
import type { PlaceView, TownApi, TownCommand } from '../core/town/types.ts';
import type { World } from '../core/world.ts';
import { numbers, who } from './tell.ts';

/** Things to tell the town once it has got as far as `t`. */
export interface Told { t: number; tell: TownCommand[] }
type Facts = Omit<EveningFacts, 'record'>;
export const BELL = 'nell/bell', TOKEN = 'kit/token', GATE = 'ruth/gate';
const [ARI, TEO, IMOGEN, LOTTIE, EMMETT, PRIYA, DELL, MAGS, OSRIC, ETTA, IVO] = ['ari', 'teo', 'imogen', 'lottie', 'emmett', 'priya', 'dell', 'mags', 'osric', 'etta', 'ivo'].map(who);

/** Which of the three it was down to: those that would have made the difference by themselves, or all of them together if none would. */
export function downTo(c: EveningChoices, n: EveningNumbers, of: (e: Facts) => unknown): string[] {
  const is = of(evening(c, n)), l = ([[BELL, { ...c, pilot: c.pilot === 'wait' ? 'sail' : 'wait' }], [TOKEN, { ...c, runner: c.runner === 'keep' ? 'give' : 'keep' }], [GATE, { ...c, driver: c.driver === 'hold' ? 'leave' : 'hold' }]] as const).filter(([, x]) => of(evening(x, n)) !== is).map(x => x[0]);
  return l.length ? [...l] : [BELL, TOKEN, GATE];
}
/** The evening as orders to the town, in the order it happened. */
export function came(c: EveningChoices, e: Facts, n: EveningNumbers): Told[] {
  const six = SIX_PM, out: Told[] = [], say = (t: number, ...tell: TownCommand[]): void => { out.push({ t, tell }); }, by = (of: (e: Facts) => unknown): string[] => downTo(c, n, of), stood = e.ferryLeft - six - n.ferryReady, waited = e.busLeft - six - n.busReady;
  say(six + n.ferryReady, { k: 'chose', who: NELL, key: BELL, option: c.pilot });
  if (stood > 0) say(six + n.ferryReady, { k: 'held', by: NELL, what: 'boat', at: 18 * 60 + n.ferryReady, minutes: stood, because: [BELL] });
  say(six + n.runnersAt, { k: 'chose', who: KIT, key: TOKEN, option: c.runner });
  say(six + n.busReady, { k: 'chose', who: RUTH, key: GATE, option: c.driver }, { k: 'held', by: RUTH, what: 'bus', at: 18 * 60 + n.busReady, minutes: Math.max(0, waited), because: [GATE] });

  // Pim's robot, on a table at the hall, and whether the one person who could explain it was there.
  const over = (x: Facts): boolean => !x.stayed.includes(JO), jo = e.club ? 'on time' : over(e) ? 'late' : 'no';
  say(jo === 'on time' ? six + 26 : six + 35, { k: 'shows', who: JO, to: PIM, skill: 'electrical', there: jo, note: jo === 'on time' ? 'Pim’s robot, which plays one note' : jo === 'late' ? 'Pim’s robot, after half of them had been fetched' : 'Pim’s robot, and nobody to say why it stopped', because: by(x => x.club ? 2 : over(x) ? 1 : 0) });

  const night: TownCommand[] = [];
  if (!e.ari) night.push({ k: 'late', who: ARI, minutes: 70, first: true, why: 'the bus had gone', because: by(x => x.ari) });
  if (!e.six) {
    const why = by(x => x.six > 0);
    night.push({ k: 'late', who: LOTTIE, minutes: 70, keeps: 'Anders', why: 'the bus had gone', because: why }, { k: 'cold', who: EMMETT, minutes: 55, note: 'walked home over the marsh', because: why }, { k: 'evidence', by: PRIYA, crossing: 'late', n: 6, because: why },
      { k: 'remember', who: DELL, with: NELL, tone: -28, note: 'a stage up the line, and forty people waiting', because: why }, { k: 'remember', who: MAGS, with: OSRIC, tone: 34, note: 'the marsh road in the dark, and a tuba', because: why });
  } else if (waited > 0) night.push({ k: 'evidence', by: PRIYA, crossing: 'counted', n: e.busCount, because: by(x => x.busCount > 9) });
  if (night.length) say(six + HOUR, ...night);

  // Three people for the 6:31, and somebody on it with his head out of the window.
  const train = by(x => x.three > 0);
  if (e.three > 0) say(six + 90,
    { k: 'comes', who: IVO, to: TEO, as: 'family', on: at(1, 99, 11 * 60 + 20), brings: true, stay: at(2, 60), note: 'to be near his brother', because: train },
    { k: 'born', who: ETTA, to: IVO, on: at(1, 251, 4 * 60 + 35), stay: at(18, 300), because: train },
    { k: 'comes', to: IMOGEN, as: 'sweetheart', on: at(1, 162, 15 * 60 + 5), note: 'to live with somebody he met on a platform', because: train });
  else say(six + 90, { k: 'wont', who: IVO, to: TEO, on: at(1, 99, 11 * 60 + 20), brings: true, note: 'his brother has a room in Harrow now', because: train }, { k: 'comes', who: ETTA, to: TEO, as: 'child', on: at(17, 250, 12 * 60 + 10), stay: at(18, 300), note: 'to live with her uncle and learn a trade', because: train });
  out[out.length - 1].tell.push({ k: 'asks', who: ETTA, skill: 'airframe', on: at(18, 22, 8 * 60 + 40), because: train });
  return out;
}
/** The whole of it, for a world where the evening is over. If it was never played, it still happened. */
export function cameOf(w: World): Told[] {
  const c = w.story.choices, n = numbers(w), full: EveningChoices = { pilot: c.pilot ?? 'sail', runner: c.runner ?? 'keep', driver: c.driver ?? 'leave', ...(c.seat ? { seat: c.seat } : {}) };
  return came(full, w.story.evening ?? evening(full, n), n).filter(x => x.t >= w.town.now && x.t < w.town.now + 3 * DAY);
}

// ---- one town twice
/** A town that had this evening and nobody to decide anything after it, as it stands at `until`. A slice at a time, saying how many of the days are done. */
export function* alone(t: TownApi, c: EveningChoices, until: number, steps = TOWN_BATCH): Generator<Work, TownApi, void> {
  const from = t.now, of = Math.max(1, Math.ceil((until - from) / DAY)), on = function* (to: number): Generator<Work, void, void> { while (!t.advance(to, steps)) yield { k: 'work', done: Math.floor((t.now - from) / DAY), of }; };
  for (const g of came(c, evening(c), EVENING)) { if (g.t < from) continue; if (g.t > until) break; yield* on(g.t); for (const o of g.tell) t.tell(o); }
  yield* on(until); return t;
}
/** The same evening with one of the three answered otherwise. */
export const flip = (c: EveningChoices, key: string, option: string): EveningChoices => ({ ...c, [key === BELL ? 'pilot' : key === TOKEN ? 'runner' : 'driver']: option });
/** One town twice, one answer apart, and a place where it shows so many years on. `what` and `name` are for something that was put up there, when that is what to look at. `told` is the town that has the whole way back to the answer written down. */
export interface Twice { seed: number; c: EveningChoices; key: string; other: string; year: number; place: string; what?: Feature; name?: string; told: 'here' | 'there' | 'both' }
/** The event to ask about, in either of the two: whatever left the place as it is, or put the thing up. 0 if it is not there. */
export const madeSo = (p: PlaceView, x: Twice): number => x.what ? p.added.find(a => a.what === x.what && (!x.name || a.name === x.name))?.event ?? 0 : p.event;
const that = (pilot: EveningChoices['pilot'], runner: EveningChoices['runner'], driver: EveningChoices['driver']): EveningChoices => ({ pilot, runner, driver });
/** Ten of them, found by tools/twice.ts and all lived through again by test/came-seen.test.ts. When the town's rules change, some of these have to be looked for again. */
export const TWICE: readonly Twice[] = [
  { seed: 8, c: that('wait', 'give', 'leave'), key: GATE, other: 'hold', year: 20, place: 'works', told: 'here' },
  { seed: 1, c: that('wait', 'give', 'leave'), key: TOKEN, other: 'keep', year: 21, place: 'home:25', told: 'here' },
  { seed: 19, c: that('wait', 'give', 'hold'), key: TOKEN, other: 'keep', year: 29, place: 'home:2', told: 'here' },
  { seed: 14, c: that('wait', 'give', 'hold'), key: BELL, other: 'sail', year: 30, place: 'playSquare', told: 'here' },
  { seed: 1, c: that('wait', 'keep', 'leave'), key: GATE, other: 'hold', year: 18, place: 'kitchen', told: 'here' },
  { seed: 8, c: that('wait', 'give', 'leave'), key: GATE, other: 'hold', year: 21, place: 'square', what: 'bench', name: 'Konrad Oyelaran', told: 'here' },
  { seed: 2, c: that('sail', 'give', 'leave'), key: GATE, other: 'hold', year: 23, place: 'hats', told: 'both' },
  { seed: 8, c: that('wait', 'give', 'leave'), key: GATE, other: 'hold', year: 18, place: 'home:14', what: 'ramp', told: 'here' },
  { seed: 2, c: that('sail', 'keep', 'leave'), key: GATE, other: 'hold', year: 25, place: 'home:3', told: 'here' },
  { seed: 2, c: that('sail', 'give', 'leave'), key: GATE, other: 'hold', year: 23, place: 'home:27', told: 'both' },
];
