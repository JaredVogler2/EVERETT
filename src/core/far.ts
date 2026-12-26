// Which decision? Somebody stands in front of a place, or thinks of a person, in
// some year, and it is the way it is. This goes back through everything that was
// decided before then and tries each of them the other way, one at a time: the
// same scenes and the same town, lived again from there to that year. What is
// found was found by living it. Nothing is written into a result, and when none
// of them would have changed it, it says so.
//
// The town's own record says what to try first. A decision that stands behind
// the thing, by way of causes somebody wrote down, comes before one that does
// not, the nearest first, and after those the latest. That changes what turns up
// early. It never changes what is tried.
import type { Change } from './butterfly.ts';
import type { Pid } from './cast.ts';
import type { Game, Imagined } from './game.ts';
import type { Decision, Work } from './scene.ts';
import type { PlaceView, Stood, TownApi, TownEvent } from './town/types.ts';
import type { World } from './world.ts';

/** One side of a place: whether anybody uses it, whose it is, who keeps it or lives there, what it sells, what has been added, what the sign says. Or of a person: whether they are here, behind which door, at what work, with whom. */
export type Side = 'use' | 'owner' | 'who' | 'trade' | 'added' | 'sign' | 'here' | 'home' | 'work' | 'partner';
/** A place by its name, 'works' or 'home:45', or a person by their number in this history, at a minute it has already got to. Without `sides`, the ones anybody would mean. */
export interface Aim { place?: string; who?: Pid; t: number; sides?: readonly Side[] }
/** How it stands, in one history. */
export interface Standing { place?: PlaceView; stood?: Stood }
export interface Turn {
  change: Change;
  /** Which sides of it would have been otherwise. None: it would have come to the same. */
  differs: Side[];
  /** The way back to that decision that somebody wrote down, in this many steps. Nothing: nobody wrote one down. */
  steps: number | null;
  /** It was tried and it did not come to be asked, or could not be answered that way. */
  moot?: true;
}
export interface Found extends Turn { would: Standing; imagined: Imagined; /** From the thing back to the decision, as it was written down here, when it was. */ chain: TownEvent[] }
export interface FarProgress { checked: number; of: number; best: Found | null }
export type FarWhy = 'found' | 'none' | 'budget' | 'unsettled' | 'stale';
export interface FarVerdict {
  /** 'none' has been through all of them. 'budget' was stopped before that. 'unsettled': this history has not got that far, or there is no such place or person in it. 'stale': the history went on while this was looking. */
  why: FarWhy;
  found: Found | null; was: Standing | null; sides: Side[];
  /** Everything that was tried, in the order it was, and how many there were to try. */
  tried: Turn[]; of: number;
}
export interface FarWish {
  /** Go on after the first, to the end. */
  every?: boolean;
  /** What would do. Left out, anything that differs. */
  like?: (would: Standing, w: World) => boolean;
  /** Decisions that are not to be touched. */
  fixed?: (d: Decision) => boolean;
  /** Most replays to spend, and whether somebody has had enough. That is asked all the time, also half way through one. */
  runs?: number; halt?: () => boolean;
}

/** The town itself, for asking the things a scene never asks. */
export const inside = (w: World): TownApi => (w.town as { raw?: TownApi }).raw ?? w.town;
const others = (d: Decision) => d.options.filter(o => !o.off && o.id !== d.chosen);
const HOME = /^home:/, PLAY = /^play/, UNITS = new Set(['hats', 'bread', 'lane']);
/** People have other numbers in other histories. This is what they go by in all of them. */
const known = (town: TownApi, p: Pid): string => p ? String(town.lot?.(p) ?? p) : '';
/** One side of it, in a word that means the same in every history. Boards or a sign in the window: nobody is using it either way. */
function word(side: Side, x: Standing, town: TownApi): string {
  const v = x.place, p = x.stood;
  switch (side) {
    case 'use': return !v ? '' : v.use === 'boarded' || v.use === 'offered' ? 'empty' : v.use;
    case 'owner': return !v ? '' : v.owner.kind === 'person' ? known(town, v.owner.who) : v.owner.kind;
    case 'who': return !v ? '' : v.who.map(q => known(town, q)).sort().join();
    case 'trade': return v?.trade ?? ''; case 'sign': return v?.sign?.text ?? '';
    case 'added': return !v ? '' : v.added.map(a => `${a.what} ${a.of ?? ''}${a.name ?? ''}`).sort().join();
    case 'here': return p?.is ?? 'not yet'; case 'home': return p?.home?.name ?? '';
    case 'work': return p?.work ? `${p.work.firm} ${p.work.role}` : ''; case 'partner': return p ? known(town, p.partner) : '';
  }
}
/** The events that made it so, one for each side that has one. */
function made(side: Side, x: Standing): number {
  const v = x.place, p = x.stood; if (v) return side === 'use' || side === 'trade' ? v.event : side === 'owner' ? v.owner.event : side === 'who' ? v.whoEvent : side === 'sign' ? v.sign?.event ?? 0 : side === 'added' ? v.added.at(-1)?.event ?? 0 : 0;
  return !p ? 0 : side === 'here' ? p.events.is : side === 'home' ? p.events.home : side === 'work' ? p.events.work : side === 'partner' ? p.events.partner : 0;
}
const usual = (aim: Aim, x: Standing): Side[] => x.stood ? x.stood.is === 'here' ? ['here', 'home', 'work', 'partner'] : ['here'] : PLAY.test(aim.place!) ? ['use'] : HOME.test(aim.place!) || x.place!.kind === 'home' ? ['use', 'who'] : UNITS.has(aim.place!) ? ['use', 'who', 'trade'] : ['use', 'owner'];
/** How it stands in some history, whoever they are there. A house that was never built stands nowhere. */
function standing(town: TownApi, aim: Aim, lot: number, t: number): Standing | null {
  if (aim.place !== undefined) { const v = town.place?.(aim.place, t); return v ? { place: v } : null; }
  const p = lot ? town.whose?.(lot) ?? 0 : 0, v = p ? town.stood?.(p, t) : undefined; return v ? { stood: v } : null;
}

export function* turned(game: Game, aim: Aim, wish: FarWish = {}, onto: (p: FarProgress) => void = () => {}, id = game.here): Generator<Work, FarVerdict, void> {
  const base = game.lived(id), town = inside(base), t = Math.floor(aim.t), lot = aim.who ? town.lot?.(aim.who) ?? 0 : 0, was = t <= town.now ? standing(town, aim, lot, t) : null, tried: Turn[] = [];
  if (!was) return { why: 'unsettled', found: null, was: null, sides: [], tried, of: 0 };
  const sides = [...aim.sides ?? usual(aim, was)], words = sides.map(k => word(k, was, town)), from = [...new Set(sides.map(k => made(k, was)).filter(e => e > 0))], seen = base.story.seen.length, runs = wish.runs ?? Infinity, long = () => game.list().find(b => b.id === id)?.length, had = long();
  // What the town wrote down: how far back each decision stands behind this, and behind which side of it.
  const back = new Map<string, { steps: number; event: number }>(); for (const e of from) for (const c of town.because?.(e).choices ?? []) { const b = back.get(c.key); if (!b || c.far < b.steps) back.set(c.key, { steps: c.far, event: e }); }
  const tries = base.decisions.filter(d => d.t < t && !wish.fixed?.(d)).flatMap(d => others(d).map(o => ({ d, to: o.id, steps: back.get(d.key)?.steps ?? null }))).sort((a, b) => (a.steps ?? Infinity) === (b.steps ?? Infinity) ? b.d.t - a.d.t : (a.steps ?? Infinity) - (b.steps ?? Infinity));
  let found: Found | null = null; const done = (why: FarWhy): FarVerdict => ({ why, found, was, sides, tried, of: tries.length });
  for (const [n, x] of tries.entries()) {
    if (long() !== had) return done('stale'); if (n >= runs || wish.halt?.()) return done('budget');
    // As far as that year and no further. A history that has run out of things to decide before then has a town that goes on by itself.
    const g = game.imagine({ [x.d.key]: x.to }, w => w.town.now >= t || w.story.seen.length > seen + 40, { id }); let r = g.next(); while (!r.done) { if (wish.halt?.()) { g.return(undefined as never); return done('budget'); } yield r.value; r = g.next(); }
    const imagined = r.value; let there = inside(imagined.world); if (there.now < t) { there = there.clone(); while (!there.advance(t, 20_000)) { if (wish.halt?.()) return done('budget'); yield { k: 'work', done: n, of: tries.length, say: x.d.key }; } }
    const change: Change = { key: x.d.key, ask: x.d.ask, who: x.d.who, t: x.d.t, from: x.d.chosen, to: x.to }, moot = imagined.world.decisions.find(d => d.key === x.d.key)?.chosen !== x.to, would = standing(there, aim, lot, t) ?? {}, differs = moot ? [] : sides.filter((k, i) => word(k, would, there) !== words[i]), turn: Turn = { change, differs, steps: x.steps, ...(moot ? { moot } : {}) };
    tried.push(turn); if (differs.length && !found && (wish.like?.(would, imagined.world) ?? true)) { const b = back.get(x.d.key); found = { ...turn, would, imagined, chain: b ? town.because?.(b.event, { to: x.d.key }).spine ?? [] : [] }; }
    onto({ checked: n + 1, of: tries.length, best: found }); yield { k: 'work', done: n + 1, of: tries.length, say: x.d.key }; if (found && !wish.every) return done('found');
  }
  return done(found ? 'found' : 'none');
}
