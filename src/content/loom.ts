// A loose thread on something. Pull it and the years come undone a row at a
// time, everything the town wrote down about that place and everything behind
// it, back to one evening when somebody did one thing and not the other. Then
// it can be done the other way, and the town is lived again from there, all of
// it, and the same spot looked at. Nobody writes what comes of it. If it comes
// to the same, it says so.
import type { Pid } from '../core/cast.ts';
import { clockText, dateText, DAY, dayOf, dayOfYear, monthOf, MONTHS, START, YEAR, yearOf } from '../core/clock.ts';
import { DELL, GUS, KIT, LINUS, PIM, type EveningChoices } from '../core/evening.ts';
import { inside } from '../core/far.ts';
import type { Game, Imagined } from '../core/game.ts';
import type { SpotId } from '../core/places.ts';
import { Scene, TOWN_BATCH, type Act, type Ask, type Decision, type Part, type Row, type View, type Work } from '../core/scene.ts';
import type { PlaceView, TownApi, TownEvent, TownEventKind } from '../core/town/types.ts';
import type { World } from '../core/world.ts';
import { annal, called, FLOOR, named, shared } from './annals.ts';
import type { Leave } from './bench.ts';
import { alone, BELL, flip, GATE, TOKEN } from './came.ts';
import { MOMENTS, show, when } from './moments.ts';
import { say, workingBays } from './tell.ts';

/** One row of it. The look of the place from before this happened is what is underneath. */
export interface Stitch {
  t: number; id: number; kind: TownEventKind; say: string; /** What else came to pass at the same stroke. */ more?: string; /** How long before the one it leads to, or how long after the last. */ when: string; /** The month, and how many years on. */ date: string;
  who: Pid[]; spot?: SpotId;
  /** On the thread itself: the next one down is why. The others happened to the place, and are what anybody passing would have seen. */ on: boolean;
  /** Words this one has in common with what came of it, and with why it was, as they stand here. The thread goes through them. */ up?: string; down?: string;
}
/** One place, and what has to come undone to get back to where it was decided. Latest first. */
export interface Skein { place: string; name: string; spot: SpotId; t: number; key: string; option: string; pages: Stitch[] }
/** Somewhere to start pulling, and what is known to come of it. */
export interface Loose { place: string; event: number; key: string; to: string; imagined: Imagined | null; /** The two towns by themselves, so many years on, with nothing in them of the story but that first evening. */ far?: { mine: TownApi; other: TownApi } }

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1), years = (n: number): string => `${say(n)} year${n === 1 ? '' : 's'}`;
const whole = (a: number, b: number): number => yearOf(b) - yearOf(a) - (dayOfYear(b) < dayOfYear(a) ? 1 : 0);
/** "Two years ago, in June." */
export const ago = (t: number, now: number): string => {
  const n = whole(t, now), m = MONTHS[monthOf(t)], days = dayOf(now) - dayOf(t);
  if (days === 0) return 'Today'; if (days === 1) return 'Yesterday';
  if (n > 0) return `${cap(years(n))} ago, in ${m}`;
  if (yearOf(t) !== yearOf(now)) return `Last ${m}`;
  return monthOf(t) === monthOf(now) ? 'This month' : `In ${m}`;
};
/** Told one after another, each is so long before the last, or so long after it. */
export const apart = (a: number, b: number, word: 'before' | 'after'): string => {
  const d = Math.abs(a - b), n = Math.floor(Math.max(a, b) / DAY) - Math.floor(Math.min(a, b) / DAY), m = Math.round(d / (YEAR / 12)); if (n < 1) return 'The same day'; if (n < 2) return `The day ${word}`; if (n > 5 && n < 9) return `A week ${word}`; if (n < 11) return `${cap(say(n))} days ${word}`; if (n < 26) return `${n < 18 ? 'Two' : 'Three'} weeks ${word}`;
  return m < 12 ? m < 2 ? `A month ${word}` : `${cap(say(m))} months ${word}` : m < 18 ? `A year ${word}` : `${cap(years(Math.max(2, Math.round(d / YEAR))))} ${word}`;
};
/** "June, eighteen years on." */
export const stamp = (t: number): string => { const n = whole(START, t), m = MONTHS[monthOf(t)], d = Math.floor((t - START) / DAY), k = Math.max(1, Math.round(d / 30.4)); return d < 1 ? 'That evening' : n > 0 ? `${m}, ${years(n)} on` : d < 21 ? `${m}, ${say(d)} day${d === 1 ? '' : 's'} on` : `${m}, ${k === 1 ? 'a month' : `${say(k)} months`} on`; };

// ---- what to ask about
const PLAY = /^play/, SHOP = new Set(['hats', 'bread', 'lane']), HOME = /^home:/;
/** The things that have been made of a place, by what there is to see of them from across the road. */
export function made(p: PlaceView): number[] {
  const l: number[] = [], add = (e: number | undefined): void => { if (e && !l.includes(e)) l.push(e); }, grown = [...p.added].reverse();
  if (p.use !== 'used' || p.trade || PLAY.test(p.id)) add(p.event); for (const a of grown) if (a.what === 'bench' || a.what === 'swings' || a.what === 'ramp') add(a.event); add(p.sign?.event); if (!HOME.test(p.id)) add(p.owner.event); add(p.event); if (p.people || p.who.length) add(p.whoEvent); return l;
}
/** How different the same spot is in two towns, as far as anybody could tell by looking. */
export function unlike(a: PlaceView | undefined, b: PlaceView | undefined): number {
  if (!a || !b) return a || b ? 40 : 0; const shut = (p: PlaceView): boolean => p.use !== 'used', key = (p: PlaceView): string => p.added.filter(x => x.what !== 'tree').map(x => `${x.what}${x.name ?? ''}`).sort().join(), big = a.id === 'works' ? 100 : PLAY.test(a.id) ? 95 : a.id === 'kitchen' ? 80 : SHOP.has(a.id) ? 70 : a.drawn || !HOME.test(a.id) ? 45 : 20;
  // Boards over the windows and an offer to let are visible even if
  // neither place has anybody working in it.
  const use = shut(a) !== shut(b) ? big : a.use !== b.use ? 30 : 0;
  return use + (key(a) !== key(b) ? a.kind === 'home' ? 30 : 50 : 0) + (a.sign?.text !== b.sign?.text ? 30 : 0) + ((a.trade ?? '') !== (b.trade ?? '') ? 25 : 0) + (a.owner.kind !== b.owner.kind && !HOME.test(a.id) ? 12 : 0) + (a.paint?.color !== b.paint?.color ? 6 : 0);
}

// ---- the rows
/** What anybody passing would have noticed, and how much. */
function worth(e: TownEvent): number {
  const n = e.note ?? ''; switch (e.kind) {
    case 'opened': case 'closed': case 'started': return 100; case 'shut': return n === 'boarded up' || n.startsWith('boards') ? 96 : 90; case 'built': return 80;
    case 'policy': return /bays? open|every bay/.test(n) ? 50 : /night shift/.test(n) ? 44 : 0; case 'mended': return /painted/.test(n) ? 26 : 12;
    case 'works': return /mail contract/.test(n) ? 72 : /pay kept back|paid short/.test(n) ? 58 : /notice given/.test(n) ? 56 : /machine is sold/.test(n) ? 52 : /has made an offer/.test(n) ? 30 : /away unfinished/.test(n) ? 40 : 0; default: return 0;
  }
}
/** The fewest people let go on one day that anybody would call a lot. */
const MANY = 4, ROWS = 24;
/** The place from `since` to `until`, with everybody who was sent home from it on one day counted as one thing. */
function passed(town: TownApi, place: string, since: number, until: number, have: ReadonlySet<number>, room: number): { e: TownEvent; also: TownEvent[] }[] {
  const all: readonly TownEvent[] = town.history?.(place, { since, until, most: 4000 })?.pages ?? [], out: { e: TownEvent; also: TownEvent[]; v: number }[] = [], gone = new Map<number, TownEvent[]>(); let lost = 0;
  for (const e of all) { if (have.has(e.id)) continue; if (e.kind === 'letgo') { const d = Math.floor(e.t / DAY); gone.set(d, [...gone.get(d) ?? [], e]); continue; } let v = worth(e); if (v === 40) { if (e.t - lost < 2 * YEAR) continue; lost = e.t; } if (v) out.push({ e, also: [], v }); }
  // They were told on the day it shut, or on the day a bay did.
  for (const l of gone.values()) if (l.length >= MANY) { const by = out.find(x => l[0]!.why.includes(x.e.id)); if (by) by.also = l; else out.push({ e: l[0], also: l.slice(1), v: 64 }); }
  return out.sort((a, b) => b.v - a.v || b.e.t - a.e.t).slice(0, Math.max(0, room));
}
const letGo = (town: TownApi, l: readonly TownEvent[], t: number): string => `${named(town, l.map(e => e.who[0]), t)} were let go`;
/** Whether it happened at the place itself. The first of them did, whatever it was. */
const here = (place: string, first: TownEvent) => (e: TownEvent): boolean => e.id === first.id || first.n !== undefined && first.n !== 0 && e.n === first.n && first.spot === e.spot || place === 'works' && FLOOR.has(e.spot ?? '');
/** Kinds of thing that go on happening. */
const AGAIN = new Set<TownEventKind>(['nobody', 'works']), ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
/**
 * The way down, latest first, and among it whatever happened to the place for
 * as long as the thread is still there. Once it has gone off down the street
 * nobody is looking at the place any more.
 */
function rows(town: TownApi, spine: readonly TownEvent[], place: string, now: number, most = ROWS): Stitch[] {
  const have = new Set(spine.map(e => e.id)), at = here(place, spine[0]), since = Math.min(...spine.filter(at).map(e => e.t)), folded = new Map<number, number>(), way: TownEvent[] = [];
  // The same thing over again is one thing, and how many times.
  for (const e of spine) { const last = way.at(-1); if (last && last.kind === e.kind && AGAIN.has(e.kind) && last.note === e.note && (e.kind !== 'nobody' || last.n === e.n)) folded.set(last.id, (folded.get(last.id) ?? 1) + 1); else way.push(e); }
  const own = way.map(e => ({ e, also: together(town, e, have), on: true })), i = new Map(way.map((e, n) => [e.id, n])); for (const x of own) for (const y of x.also) have.add(y.id);
  const seen = passed(town, place, since, now, have, most - way.length), all = [...own, ...seen.map(x => ({ ...x, on: false }))].sort((a, b) => b.e.t - a.e.t || b.e.id - a.e.id), out: Stitch[] = []; let prefer: Pid[] = [], over: Stitch | null = null;
  for (const { e, also, on } of all) {
    const n = i.get(e.id) ?? -1, toward = on ? way[n - 1] : undefined, from = on ? way[n + 1] : undefined, mine = toward ? e.who.filter(p => toward.who.includes(p)) : [], group = !on && e.kind === 'letgo', l = group ? [e, ...also] : also, line = group ? `${letGo(town, l, e.t)}.` : annal(town, e, toward, from, prefer), times = folded.get(e.id), last = out.at(-1);
    const s: Stitch = { t: e.t, id: e.id, kind: e.kind, say: line, ...(times ? { more: `That was the ${ORDINAL[times] ?? 'last'} time.` } : !group && l.length >= MANY ? { more: `${letGo(town, l, e.t)}.` } : {}), when: last ? apart(e.t, last.t, 'before') : ago(e.t, now), date: stamp(e.t), who: [...new Set([...mine, ...e.who, ...l.map(x => x.who[0])])].slice(0, 10), ...(e.spot ? { spot: e.spot } : {}), on };
    if (on) { prefer = e.who.filter(p => line.includes(called(town, p))); const both = over && shared(over.say, line); if (both) { over!.down = both[0]; s.up = both[1]; } over = s; } out.push(s);
  } return out;
}
/** Whoever was sent home by it. */
const together = (town: TownApi, e: TownEvent, have: ReadonlySet<number>): TownEvent[] => e.kind === 'closed' || e.kind === 'policy' ? town.events({ since: e.t - 1, until: e.t + 1, kinds: ['letgo'], limit: 400 }).filter(x => x.why.includes(e.id) && !have.has(x.id)) : [];
/** Everything from the thing as it is back to that decision, or nothing if nobody wrote the way down. */
export function skeinOf(town: TownApi, place: string, event: number, key: string, t: number): Skein | null {
  const p = town.place?.(place, t), b = event ? town.because?.(event, { to: key }) : undefined, c = b?.choices.find(x => x.key === key); if (!p || !b || !c || b.spine.at(-1)?.id !== c.event) return null;
  return { place, name: p.name, spot: p.spot, t, key, option: c.option, pages: rows(town, b.spine, place, t) };
}
/** The same spot in the other town, from the bottom up: what was done there instead, and then whatever happened to it. */
function woven(town: TownApi, place: string, key: string, t: number): Stitch[] {
  const last = [...town.chosen?.() ?? []].reverse().find(c => c.key === key), e = last && town.event(last.event); if (!town.place?.(place, t) || !e) return []; const out: Stitch[] = [];
  for (const { e: x, also, on } of [{ e, also: [] as TownEvent[], on: true }, ...passed(town, place, e.t, t, new Set([e.id]), 8).map(x => ({ ...x, on: false }))].sort((a, b) => a.e.t - b.e.t || a.e.id - b.e.id)) {
    const l = x.kind === 'letgo' ? [x, ...also] : also.length ? also : together(town, x, new Set()), group = x.kind === 'letgo', last = out.at(-1); out.push({ t: x.t, id: x.id, kind: x.kind, say: group ? `${letGo(town, l, x.t)}.` : annal(town, x), ...(!group && l.length >= MANY ? { more: `${letGo(town, l, x.t)}.` } : {}), when: last ? apart(x.t, last.t, 'after') : x.t < START + DAY ? 'That evening' : 'That day', date: stamp(x.t), who: [...new Set([...x.who, ...l.map(y => y.who[0])])].slice(0, 10), ...(x.spot ? { spot: x.spot } : {}), on });
  } return out;
}

// ---- which one it comes down to
const EVE = [GATE, TOKEN, BELL];
/** What could have been said instead. */
const others = (d: Decision): string[] => d.options.filter(o => !o.off && o.id !== d.chosen).map(o => o.id);
function* later(town: TownApi, t: number, halt: () => boolean): Generator<Work, TownApi | null, void> { if (town.now >= t) return town; const c = town.clone(); while (!c.advance(t, TOWN_BATCH)) { if (halt()) return null; yield { k: 'work', done: 0, of: 1 }; } return c; }
/** The minute both towns are looked at: the last one before whatever is going on now had begun. A scene tells the town things as it goes along, and only one of the two has got as far as that. */
export const minute = (w: World): number => Math.min(w.t, w.town.now) - 1;
/** How often a scene has been begun. */
const times = (w: World, id: string): number => w.story.seen.filter(x => x === id).length;
/** Lived again with one thing the other way, until whatever is going on now has been gone through there as well, or as much time has. */
export function* otherwise(game: Game, key: string, to: string, t: number, halt: () => boolean): Generator<Work, { town: TownApi; imagined: Imagined } | null, void> {
  const now = game.lived(), seen = now.story.seen, id = seen.at(-1)!, n = times(now, id), g = game.imagine({ [key]: to }, w => w.town.now > t && (times(w, id) >= n || w.story.seen.length >= seen.length && w.t >= now.t) || w.story.seen.length > seen.length + 12, { id: game.here }); let r = g.next(); while (!r.done) { if (halt()) { g.return(undefined as never); return null; } yield r.value; r = g.next(); }
  const town = yield* later(inside(r.value.world), t, halt); return town && { town, imagined: r.value };
}
/** As much of that as leads up to the scene somebody is in the middle of here, so that they can go on with it there. */
export function asFar(x: Imagined, w: World, key: string): Imagined {
  const id = w.story.seen.at(-1)!, n = times(w, id), tag = n > 1 ? `${id}~${n}` : id, i = x.stops.findIndex(s => s.tag === tag), stop = x.stops[i];
  return stop?.world.decisions.some(d => d.key === key && d.chosen === x.changes[key]) ? { ...x, world: stop.world, log: x.log.slice(0, stop.at), stops: x.stops.slice(0, i + 1) } : x;
}
/**
 * Whether there is a thread on any of these places, at this minute, that comes
 * away. It has to be written down all the way to something somebody decided,
 * and that has to have mattered: it is lived the other way first, and looked at.
 * What was decided on the first evening is tried before anything later.
 */
export type Lives = Map<string, { town: TownApi; imagined: Imagined }>;
/** `lives` is whatever has been lived the other way already, for somebody who was interrupted. */
export function* loose(game: Game, places: readonly string[], t: number, runs = 5, halt: () => boolean = () => false, lives: Lives = new Map()): Generator<Work, Loose | null, void> {
  const w = game.lived(), town = inside(w); t = Math.min(t, minute(w)); if (t < START + 300 * DAY) return null;
  interface Try { place: string; event: number; d: Decision; to: string; far: number; v: number }
  const tries: Try[] = [], first = (id: string): PlaceView | undefined => town.place?.(id, START + 60);
  for (const place of places) { const p = town.place?.(place, t); if (!p) continue; const v = unlike(first(place), p); if (v < 12) continue; for (const event of made(p)) { const l = town.because?.(event).choices ?? []; if (!l.length) continue; for (const c of l) { const d = w.decisions.find(x => x.key === c.key); if (d && d.t < t && TIED.includes(c.key)) for (const to of others(d)) if (!tries.some(x => x.place === place && x.d === d && x.to === to)) tries.push({ place, event, d, to, far: c.far, v }); } break; } }
  const eve = (x: Try): number => EVE.includes(x.d.key) ? 0 : 1; tries.sort((a, b) => eve(a) - eve(b) || b.v - a.v || a.far - b.far);
  for (const x of tries) {
    const k = `${x.d.key}=${x.to}`; let o = lives.get(k); if (!o) { if (lives.size >= runs) continue; const r = yield* otherwise(game, x.d.key, x.to, t, halt); if (!r) return null; if (r.imagined.world.decisions.find(d => d.key === x.d.key)?.chosen !== x.to) continue; lives.set(k, o = r); }
    if (unlike(town.place?.(x.place, t), o.town.place?.(x.place, t)) >= 25 && skeinOf(town, x.place, x.event, x.d.key, t)) return { place: x.place, event: x.event, key: x.d.key, to: x.to, imagined: o.imagined };
  } return null;
}
/** Places there is a picture of, from outside. */
export const SPOTS: readonly string[] = ['works', 'playSquare', 'hats', 'bread', 'lane', 'kitchen', 'grocer', 'repair', 'club', 'square', 'bait', 'lamp', 'pump', 'home:2', 'home:12', 'home:3', 'home:25', 'home:8', 'home:27', 'home:14'];
/** Twenty years on and more, from that evening alone: both towns by themselves, with nobody in the story lifting a finger. The biggest difference any one of the three makes to anything with the way back written down. */
export function* ahead(game: Game, town: () => TownApi, year: number, halt: () => boolean = () => false): Generator<Work, Loose | null, void> {
  const w = game.lived(), c = chosen(w); if (!c) return null; const until = START + year * YEAR, live = function* (x: EveningChoices, n: number): Generator<Work, TownApi | null, void> { const g = alone(town().clone(), x, until); let r = g.next(); while (!r.done) { if (halt()) return null; yield { ...r.value, done: r.value.done + n * r.value.of, of: r.value.of * 4 }; r = g.next(); } return inside({ town: r.value } as unknown as World); };
  const mine = yield* live(c, 0); if (!mine) return null; let best: Loose | null = null, top = 0;
  for (const [n, [key, to]] of ([[GATE, c.driver === 'hold' ? 'leave' : 'hold'], [BELL, c.pilot === 'wait' ? 'sail' : 'wait'], [TOKEN, c.runner === 'keep' ? 'give' : 'keep']] as const).entries()) {
    const other = yield* live(flip(c, key, to), n + 1); if (!other) return best;
    for (const place of SPOTS) { const a = mine.place?.(place, until), b = other.place?.(place, until); if (!a) continue; const v = unlike(a, b); if (v < 40 || v <= top) continue; for (const event of made(a)) if (skeinOf(mine, place, event, key, until)) { best = { place, event, key, to, imagined: null, far: { mine, other } }; top = v; break; } }
    if (top >= 95) break;
  } return best;
}
/** What the three of them did, if all of them have. */
const chosen = (w: World): EveningChoices | null => { const c = w.story.choices; return c.pilot && c.runner && c.driver ? { pilot: c.pilot, runner: c.runner, driver: c.driver, ...(c.seat ? { seat: c.seat } : {}) } : null; };

// ---- where it was decided
const IF: Record<string, Record<string, string>> = {
  'gus1/hands': { stay: 'What if she’d asked for help till noon?', dell: 'What if she’d shown Dell how?', me: 'What if she’d held it herself?' },
  'gus2/ride': { give: 'What if she’d put the ride home in writing?', no: 'What if she’d said she couldn’t promise Kit a ride?' },
  'nell/bell': { sail: 'What if she’d rung off at 6:10?', wait: 'What if she’d held it?' }, 'kit/token': { keep: 'What if he’d used it himself?', give: 'What if he’d given it to Jo?' }, 'ruth/gate': { leave: 'What if she’d gone at 6:20?', hold: 'What if she’d held it?' },
  'gus1/ride': { voucher: 'What if she’d written it on the board?', promise: 'What if she’d said it wouldn’t happen again?', none: 'What if she’d just given away a token?' }, 'gus2/bay': { shut: 'What if she’d shut Four?', night: 'What if she’d sent the nights home?', crew: 'What if she’d given it to the crew?', house: 'What if she’d put her house on it?', sell: 'What if she’d let him sell it?' },
  'dell2/deal': { share: 'What if they’d shared it?', hold: 'What if he’d held on to it?', give: 'What if he’d given it back?' }, 'pim1/plan': { knock: 'What if she’d asked for a boat that comes?', bridge: 'What if she’d asked for a bridge?', keep: 'What if she’d asked for the old boat?' }, 'pim2/close': { ask: 'What if she’d asked for it anyway?', free: 'What if she’d done it for nothing?', roof: 'What if she’d let it go?' },
};
/** What each of the two is called, once there are two. */
const DEED: Record<string, string> = {
  'gus1/hands stay': 'Gus asked for help till noon', 'gus1/hands dell': 'Gus showed Dell how', 'gus1/hands me': 'Gus held it herself',
  'gus2/ride give': 'Gus put the ride home in writing', 'gus2/ride no': 'Gus said she couldn’t promise Kit a ride',
  'nell/bell sail': 'Nell rang off on time', 'nell/bell wait': 'Nell held the boat', 'kit/token keep': 'Kit used the token', 'kit/token give': 'Kit gave Jo the token', 'ruth/gate leave': 'Ruth went at 6:20', 'ruth/gate hold': 'Ruth held the bus', 'gus1/ride voucher': 'Gus wrote it on the board', 'gus1/ride promise': 'Gus gave her word', 'gus1/ride none': 'Gus gave away a token',
  'gus2/bay shut': 'Gus shut Bay Four', 'gus2/bay night': 'Gus sent the nights home', 'gus2/bay crew': 'Gus gave the works to the crew', 'gus2/bay house': 'Gus put her house on it', 'gus2/bay sell': 'Gus let Linus sell it', 'dell2/deal share': 'Dell and Linus shared it', 'dell2/deal hold': 'Dell held on to Bay Four', 'dell2/deal give': 'Dell gave Bay Four back',
  'pim1/plan knock': 'Pim asked for a boat that comes', 'pim1/plan bridge': 'Pim asked for a bridge', 'pim1/plan keep': 'Pim asked for the old boat', 'pim2/close ask': 'Pim asked for it anyway', 'pim2/close free': 'Pim did hers for nothing', 'pim2/close roof': 'Pim said mend the roof',
};
/** What it cost whoever it was. Only where somebody can say. */
const TOOK: Record<string, string> = { 'nell/bell wait': 'Four minutes of Nell’s, and telling them so to their faces.', 'nell/bell sail': 'Nell, not looking around.', 'kit/token keep': 'Jo’s night, under other people’s coats.', 'kit/token give': 'Kit’s night, under other people’s coats.', 'ruth/gate hold': 'Three minutes of Ruth’s.', 'ruth/gate leave': 'Ruth, not looking in the mirror.' };
/** The number of bays at this decision, even if the works have since changed hands. */
const floorAt = (s: Scene, d: Decision) => ({
  year: yearOf(d.t), bays: workingBays(s.world, 3, d.t),
  four: d.key === 'dell2/deal' ? 'band' : 'idle', lamps: d.key === 'gus1/ride' ? 'low' : 'day',
});
const WHERE: Record<string, { on: string; id?: string; stage?: (s: Scene, d: Decision) => void }> = {
  'nell/bell': { on: 'ferry.cord', id: 'bell' }, 'kit/token': { on: 'p:3', id: 'token' }, 'ruth/gate': { on: 'p:9', id: 'gate' },
  'gus1/ride': { on: `p:${GUS}`, stage: (s, d) => { s.cut('works', 0, 'office.stairs', { t: d.t, look: `p:${GUS}`, weather: 'fog' }).set('hangarInside', floorAt(s, d)).put(GUS, 'office.sill', { gaze: 'office.window' }); } },
  'gus1/hands': { on: `p:${GUS}`, stage: (s, d) => { s.cut('works', 0, 'floor.orders', { t: d.t, look: `p:${GUS}`, weather: 'fog' }).set('hangarInside', floorAt(s, d)).put(GUS, 'floor.stores', { gaze: `p:${DELL}` }).put(DELL, 'stores.hand', { gaze: `p:${GUS}` }).thing('workOrder', `p:${GUS}`, 'three'); } },
  'gus2/ride': { on: `p:${GUS}`, stage: (s, d) => { s.cut('kitchen', 0, 'kitchen.seat3', { t: d.t, look: `p:${GUS}`, weather: 'rain', stance: 'sit' }).put(GUS, 'kitchen.head', { stance: 'sit', gaze: `p:${KIT}` }).put(KIT, 'kitchen.seat0', { stance: 'sit', gaze: `p:${GUS}` }); } },
  'gus2/bay': { on: `p:${GUS}`, stage: (s, d) => { s.cut('works', 0, 'office.window', { t: d.t, look: `p:${GUS}`, weather: 'rain' }).set('hangarInside', floorAt(s, d)).put(GUS, 'office.gus', { stance: 'sit', gaze: `p:${LINUS}` }).put(LINUS, 'office.linus', { stance: 'sit', gaze: `p:${GUS}` }).thing('envelopes', 'office.envelopes', 2); } },
  'dell2/deal': { on: `p:${DELL}`, stage: (s, d) => { s.cut('works', 0, 'bay4.caller', { t: d.t, look: `p:${DELL}`, weather: 'fair' }).set('hangarInside', floorAt(s, d)).put(DELL, 'bay4.drummer', { stance: 'sit', gaze: `p:${LINUS}` }).put(LINUS, 'bay4.tuba', { stance: 'sit', gaze: `p:${DELL}` }).thing('drumkit', 'bay4.drum', 'crate'); } },
  'pim1/plan': { on: `p:${PIM}`, stage: (s, d) => { s.cut('landing', 0, 'rail.3', { t: d.t, look: `p:${PIM}`, weather: 'fair' }).put(PIM, 'rail.4', { act: 'write', at: 'rail.letter' }); } },
  'pim2/close': { on: `p:${PIM}`, stage: (s, d) => { s.cut('hall', 0, 'hall.aisle', { t: d.t, look: `p:${PIM}`, weather: 'fair' }).set('hall', { use: 'meeting' }).put(PIM, 'hall.lectern', { gaze: 'hall.crowd' }); } },
};
/** From where somebody would look at a place, in the pictures there are. */
const STAND: readonly [RegExp, string, string, string][] = [[/^(works|bayFour|gate|kitchen|office|scrap|slip|yard)/, 'yard', 'yard.outside', 'yard.inside'], [/^(playSquare|hall|square|shelter|bait|fish|rail|station|home:(2|12))$/, 'landing', 'square.c4', 'square.clock'], [/^(lamp|home:(1|5|7|8|25|14)|playRise|green)$/, 'rise', 'rise.head', 'rise.gate'], [/^/, 'front', 'front.c3', 'front.c7']];

// ---- what differs
interface Who { p: Pid; q: Pid; name: string }
function* folk(mine: TownApi, other: TownApi, extra: readonly Pid[]): Generator<Who> { for (const p of [...Array.from({ length: 40 }, (_, i) => i + 1), ...extra]) { const q = p <= 40 ? p : other.whose?.(mine.lot?.(p) ?? 0) ?? 0; if (mine.person(p) || other.person(q)) yield { p, q, name: mine.person(p) ? called(mine, p) : called(other, q) }; } }
/** The same spot in both, then one thing somebody has there that they have not here, one the other way about, and what it took. All of it looked up. */
export function told(mine: TownApi, other: TownApi, k: Skein, to: string): Row[] {
  const t = k.t, a = mine.place?.(k.place, t), b = other.place?.(k.place, t), out: Row[] = [], is = (town: TownApi, p: Pid) => p ? town.stood?.(p, t) : undefined, gain: [number, string][] = [], loss: [number, string][] = [];
  let same = '', resident = '';
  const [was, now] = [k.option, to].map(o => DEED[`${k.key} ${o}`] ?? 'As it was'); if (a) out.push({ k: 'changed', head: now, text: stands(other, b ?? null, a, t) }, { k: 'changed', head: was, text: stands(mine, a, b ?? null, t) });
  for (const x of folk(mine, other, [...new Set(k.pages.filter(y => y.on).flatMap(y => y.who))].filter(p => p > 63).slice(0, 14))) {
    const u = is(mine, x.p), v = is(other, x.q); if (!v && !u) continue; const here = u?.is ?? 'not yet', there = v?.is ?? 'not yet', born = (mine.person(x.p) ?? other.person(x.q))!.born, age = Math.floor((t - born) / YEAR), job = (s: typeof u): string => s?.work ? s.work.role : '';
    // A shared address is worth recording even when a job has changed.
    // Require a home on each side at the minute on this page.
    if (!same && x.p > 1 && u?.is === 'here' && v?.is === 'here' && u.home && v.home) {
      if (!resident) resident = `${x.name} lives in Bellwether.`;
      if (u.home.id === v.home.id && u.home.name && u.home.name === v.home.name) {
        const sameWork = u.work?.role && u.work.role === v.work?.role && u.work.firm === v.work.firm;
        same = `${x.name} lives at the same address${sameWork ? ' and does the same work' : ''}.`;
      }
    }
    const put = (l: [number, string][], v: number, s: string): void => { l.push([v - (x.p > 40 ? 15 : 0), s]); }; if (here === 'died' && there === 'here') put(gain, 60, `${x.name} is alive.`); else if (here === 'here' && there === 'died') put(loss, 60, `${x.name} is dead.`);
    else if (here === 'left' && there === 'here') put(gain, 40, `${x.name} lives in Bellwether.`); else if (here === 'here' && there === 'left') put(loss, 40, `${x.name} has left Bellwether.`); else if (here === 'not yet' && there === 'here') put(gain, 45, `${x.name} lives in Bellwether.`); else if (here === 'here' && there === 'not yet') put(loss, 45, `${x.name} isn’t in town.`);
    else if (here === 'here' && there === 'here' && age < 66 && age > 18) { if (!job(u) && job(v)) put(gain, 20, `${x.name} has work, as ${an(job(v))}.`); else if (job(u) && !job(v)) put(loss, 20, `${x.name} is out of work.`); }
  }
  const best = (l: [number, string][]): string => l.reduce((m, x) => x[0] > m[0] ? x : m)[1]; if (gain.length) out.push({ k: 'gain', text: best(gain) }); if (loss.length) out.push({ k: 'loss', text: best(loss) });
  if (same || resident) out.push({ k: 'same', text: same || resident }); const cost = TOOK[`${k.key} ${to}`]; if (cost) out.push({ k: 'took', text: cost }); return out;
}
const an = (s: string): string => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;
/** Say what somebody could see from the street in this particular history. */
export function stands(town: TownApi, p: PlaceView | null, other: PlaceView | null, t: number): string {
  const n = p?.people ?? 0, y = p ? Math.floor((t - p.since) / YEAR) : 0, been = p?.since && y > 0 ? ` It has been for ${years(y)}.` : '';
  if (!p) return 'Nothing was ever built there.';
  const changedSign = p.use === other?.use && p.sign?.text !== other.sign?.text;
  const sign = changedSign ? p.sign ? `The sign reads ${p.sign.text}.` : 'There’s no sign.' : '';
  const closed = (state: string): string => state + been + (sign ? ' ' + sign : '');
  if (p.kind === 'works') {
    if (p.use === 'used') return `${sign ? sign + ' ' : ''}${cap(say(n))} ${n === 1 ? 'person works' : 'people work'} there.`;
    if (p.use === 'offered') return closed('It’s for rent.');
    if (p.use === 'boarded') return closed('It’s boarded up.');
    return closed('It’s shut.');
  }
  if (PLAY.test(p.id)) {
    if (p.use === 'building') return 'They’re building a playground.';
    if (p.use === 'gone') return 'They’ve taken the swings down.';
    const s = p.added.find(a => a.what === 'swings');
    if (p.use !== 'used' || !s) return 'It’s rough grass.';
    const age = s.years ? `and ${years(s.years)} of feet under them` : 'less than a year old';
    return `${sign ? sign + ' ' : ''}There are ${say(s.n ?? 2)} swings, ${age}.`;
  }
  if (p.use === 'never') return 'Nothing was ever built there.';
  if (p.use === 'building') return 'They’re building it.';
  if (p.use === 'gone') return 'It’s gone.';
  if (p.kind === 'home') {
    const occupants = p.use !== 'used' ? p.use === 'boarded' ? `It’s boarded up.${been}` : 'It’s empty.' : `${p.who.length ? named(town, p.who.slice(0, 2), t) : 'Somebody'} live${p.who.length > 1 ? '' : 's'} there.`;
    const ramp = p.added.some(a => a.what === 'ramp');
    if (ramp === !!other?.added.some(a => a.what === 'ramp')) return occupants;
    return occupants + (ramp ? ' There’s a ramp at the front.' : ' There’s no ramp at the front.');
  }
  // Several benches may share a stop. A plaque common to both towns
  // tells us nothing about the one that was put up later.
  const here = p.added.filter(a => a.what === 'bench'), there = other?.added.filter(a => a.what === 'bench') ?? [];
  const put = here.find(a => !there.some(b => b.name === a.name)), gone = there.find(b => !here.some(a => a.name === b.name));
  if (put) return put.name ? `There’s a bench with ${put.name}’s name on it.` : 'There’s a bench.';
  if (gone && !here.length) return 'There’s no bench.';
  if (gone?.name) return `There’s no bench for ${gone.name}.`;
  if (p.use === 'boarded') return closed('It’s boarded up.');
  if (p.use === 'offered') return closed('It’s for rent.');
  if (p.use === 'empty') return closed('It’s empty.');
  if (p.id === 'kitchen') return 'The union kitchen is open.';
  if (sign) return sign;
  return p.trade ? `It sells ${p.trade}.` : p.sign?.text ? `It says ${p.sign.text} over the door.` : 'It’s open.';
}
/** What else is not the same, when this is. */
function elsewhere(mine: TownApi, other: TownApi, t: number, not: string, was: string, now: string): Row[] {
  const l = SPOTS.filter(x => x !== not).map(x => ({ x, v: unlike(mine.place?.(x, t), other.place?.(x, t)) })).filter(x => x.v >= 25).sort((a, b) => b.v - a.v).slice(0, 2); return l.flatMap(({ x }): Row[] => { const a = mine.place!(x, t)!, b = other.place?.(x, t) ?? null; return [{ k: 'changed', head: now, text: `${cap(a.name)}. ${stands(other, b, a, t)}` }, { k: 'changed', head: was, text: stands(mine, a, b, t) }]; });
}

// ---- sitting there with it
type Room = (l: Loom) => Part<Room | Leave>;
/** Work done with the thread held still. */
function* still<T>(g: Generator<Work, T, void>): Part<T> { let r = g.next(); while (!r.done) { yield r.value; r = g.next(); } return r.value; }
/** The thread in somebody's hand. */
function* pull(l: Loom): Part<Room | Leave> {
  const s = l.s, k = l.skein!, [, place, mark, look] = STAND.find(x => x[0].test(k.place))!; l.weft = null;
  s.cut(place, 0, mark, { t: k.t, look, weather: 'haze' }).see(`${cap(k.name)}, ${dateText(k.t)}. There is a loose thread on it, and it is red.`); for (const p of k.pages) s.see(`${p.when}. ${p.say}${p.more ? ` ${p.more}` : ''}`);
  const { a } = yield* s.ask('loom', [{ id: 'end', say: 'Follow it to the end', on: 'loom.thread', how: 'take' }, { id: 'up', say: 'Let go', on: 'loom.edge', how: 'leave' }], { self: 'up' }); return a === 'end' ? knot : { k: 'up' };
}
/** The minute it was decided, and whoever decided it. */
export function tiedAt(s: Scene, w: World, d: Decision, card?: { title: string; sub: string }): string {
  const at = WHERE[d.key]; if (at.id) { const t = when(at.id, w); show(s, w, at.id, t, MOMENTS[at.id].near(w, t), false, card); } else at.stage!(s, d); return at.on;
}
/** Everything that is ever told to the town as something somebody decided. */
export const TIED: readonly string[] = Object.keys(WHERE);
/** Where it was tied. */
function* knot(l: Loom): Part<Room | Leave> {
  const s = l.s, k = l.skein!, w = l.w, d = l.at(k.key)!; const last = k.pages.at(-1)!, card = { title: DEED[`${k.key} ${k.option}`] ?? last.say.replace(/\.$/, ''), sub: `${dateText(d.t)}, ${clockText(d.t)}` };
  const on = tiedAt(s, w, d, card); s.see(`${last.say} ${dateText(d.t)}, ${clockText(d.t)}.`);
  const acts: Act[] = others(d).map(o => ({ id: `if.${o}`, say: IF[k.key][o], on, how: 'take', weigh: true })), more = l.behind.filter(c => c !== k.key);
  const { a } = yield* s.ask('knot', [...acts, ...(more.length ? [{ id: 'else', say: 'What else was it?', on: 'loom.thread', how: 'look' } satisfies Act] : []), { id: 'back', say: 'Go back up it', on: 'loom.edge', how: 'walk' }, { id: 'up', say: 'Let go', on: 'loom.edge', how: 'leave' }], { self: 'up' });
  if (a === 'up') return { k: 'up' }; if (a === 'back') return pull; if (a === 'else') return (yield* still(l.along())) ? pull : knot; return weave(a.slice(3));
}
/** Lived again, all of it. */
const weave = (to: string): Room => function* (l) { const o = yield* still(l.lived(to)); return !o ? knot : unlike(l.town.place?.(l.skein!.place, l.skein!.t), o.place?.(l.skein!.place, l.skein!.t)) >= 12 ? weft(to) : alike(to); };
/** It came to something else. */
const weft = (to: string): Room => function* (l) {
  const s = l.s, k = l.skein!, o = l.other!, [, place, mark, look] = STAND.find(x => x[0].test(k.place))!, list = told(l.town, o, k, to); l.weft = { to, pages: woven(o, k.place, k.key, k.t) };
  s.cut(place, 0, mark, { t: k.t, look, weather: 'haze' }).see(`The same spot, ${dateText(k.t)}, in a town where it was done the other way.`); for (const p of l.weft.pages) s.see(`${p.when}. ${p.say}${p.more ? ` ${p.more}` : ''}`); s.note(list);
  const { a } = yield* s.ask('weft', [{ id: 'in', say: 'Go on from there', on: 'loom.thread', how: 'walk', weigh: true, aside: 'This one will still be here.' }, { id: 'again', say: 'Pull it again', on: 'loom.edge', how: 'pull' }, { id: 'up', say: 'Leave it as it was', on: 'loom.edge', how: 'leave' }], { self: 'up' });
  if (a === 'again') return pull; if (a !== 'in') return { k: 'up' }; const i = yield* still(l.adoptable(to)); return i ? { k: 'in', imagined: i } : { k: 'up' };
};
/** It came to the same. That is worth knowing too. */
const alike = (to: string): Room => function* (l) {
  const s = l.s, k = l.skein!, [, place, mark, look] = STAND.find(x => x[0].test(k.place))!, [was, now] = [k.option, to].map(o => DEED[`${k.key} ${o}`] ?? 'As it was'), list = elsewhere(l.town, l.other!, k.t, k.place, was, now), more = l.behind.filter(c => c !== k.key); l.weft = { to, pages: [] };
  s.cut(place, 0, mark, { t: k.t, look, weather: 'haze' }).note([{ k: 'same', text: `${cap(k.name)} came to the same.` }, ...(list.length ? list : [{ k: 'same', text: 'So did everything else there’s a picture of.' } satisfies Row])]);
  const { a } = yield* s.ask('same', [...(more.length ? [{ id: 'else', say: 'What else was it?', on: 'loom.thread', how: 'look' } satisfies Act] : []), { id: 'back', say: 'Go back to it', on: 'loom.edge', how: 'walk' }, { id: 'up', say: 'Let go', on: 'loom.edge', how: 'leave' }], { self: 'up' }); return a === 'up' ? { k: 'up' } : a === 'else' ? (yield* still(l.along())) ? pull : knot : knot;
};

/** Somebody with a red thread in their hand. Nothing here is in anybody's history until they go on from it. */
export class Loom {
  s: Scene; w: World; town: TownApi; other: TownApi | null = null; skein: Skein | null = null; weft: { to: string; pages: Stitch[] } | null = null; /** Every decision behind it, the one being looked at first. */ behind: string[] = []; halted = false; view!: View;
  private game: Game; private from: Loose; private going!: Part<Leave>; private waiting: Ask | null = null; private lives = new Map<string, { town: TownApi; imagined: Imagined | null }>();
  constructor(game: Game, from: Loose) {
    this.game = game; this.from = from; this.w = game.lived(); this.s = new Scene('bench', this.w.clone()); this.town = from.far?.mine ?? inside(this.w); if (from.far) this.lives.set(`${from.key}=${from.to}`, { town: from.far.other, imagined: null });
  }
  /** What the pictures are to be of: the place on the way back, or in the other town on the way up. */
  get towns(): { mine: TownApi; other: TownApi | null } { return { mine: this.town, other: this.weft ? this.other : null }; }
  at(key: string): Decision | undefined { return this.w.decisions.find(d => d.key === key); }
  *open(): Generator<Work, View, void> {
    const f = this.from, t = f.far ? this.town.now : minute(this.w), k = skeinOf(this.town, f.place, f.event, f.key, t); if (!k) throw new RangeError('There is nothing loose on that'); this.skein = k;
    if (f.imagined) { const o = yield* later(inside(f.imagined.world), t, () => false); if (o) this.lives.set(`${f.key}=${f.to}`, { town: o, imagined: f.imagined }); }
    const all = (this.town.because?.(f.event).choices ?? []).map(c => c.key).filter(c => this.at(c) && IF[c]); this.behind = [f.key, ...all.filter(c => c !== f.key)]; this.sit(pull); const v = yield* this.run(this.going.next()); if ('k' in v) throw new Error('Nobody took hold of it'); return v;
  }
  /** The next thing behind it that somebody decided. */
  *along(): Generator<Work, boolean, void> { const k = this.skein!, n = this.behind.length, i = this.behind.indexOf(k.key); for (let j = 1; j < n; j++) { const x = skeinOf(this.town, k.place, this.from.event, this.behind[(i + j) % n], k.t); if (x) { this.skein = x; return true; } } return false; }
  /** The other town, if it can be got to. */
  *lived(to: string): Generator<Work, TownApi | null, void> {
    const k = this.skein!, id = `${k.key}=${to}`; let o = this.lives.get(id); if (!o) { if (this.from.far) { const c = chosen(this.w)!, g = alone(this.fresh(), flip(c, k.key, to), k.t); let r = g.next(); while (!r.done) { if (this.halted) return null; yield r.value; r = g.next(); } o = { town: inside({ town: r.value } as unknown as World), imagined: null }; } else { const r = yield* otherwise(this.game, k.key, to, k.t, () => this.halted); if (!r) return null; o = r; } this.lives.set(id, o); }
    return this.other = o.town;
  }
  /** Set by whoever can make one: the town on its first evening. */
  fresh: () => TownApi = () => { throw new Error('No town to begin from'); };
  /** The history to go on in: as far as this one has got, with that one thing the other way. */
  *adoptable(to: string): Generator<Work, Imagined | null, void> { const k = this.skein!, have = this.lives.get(`${k.key}=${to}`)?.imagined; const o = have && !this.from.far ? have : (yield* otherwise(this.game, k.key, to, minute(this.w), () => this.halted))?.imagined; return o ? asFar(o, this.w, k.key) : null; }
  private sit(first: Room): void { let room: Room | Leave = first; const l = this; this.going = (function* (): Part<Leave> { while (typeof room === 'function') room = yield* room(l); return room; })(); }
  *answer(a: string): Generator<Work, View | Leave, void> {
    const act = this.waiting?.acts.find(x => x.id === a); if (!act) throw new RangeError(`There is no "${a}" here`); if (act.off) throw new RangeError(act.off); this.halted = false;
    try { return yield* this.run(this.going.next({ a })); } catch (x) { this.sit(pull); yield* this.run(this.going.next()); throw x; }
  }
  private *run(r: IteratorResult<Ask | Work, Leave>): Generator<Work, View | Leave, void> { for (;;) { if (r.done) return r.value; if (r.value.k === 'work') { yield r.value; r = this.going.next(); continue; } this.waiting = r.value; const s = this.s, v: View = { scene: 'bench', key: r.value.key, who: s.stage.you.pid, t: s.world.t, beats: s.beats, stage: structuredClone(s.stage), acts: r.value.acts }; s.beats = []; return this.view = v; } }
}
