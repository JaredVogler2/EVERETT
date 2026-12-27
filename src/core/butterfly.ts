// The smallest change. Given a history and something that did not happen in
// it, look for the fewest commitments anybody would have had to make
// differently. Every candidate is a real replay of the real scenes. Nothing is
// ever written into a result.
//
// Layers are searched whole, one change, then two, then three. A second change
// is only ever made to a commitment that comes later in the history the first
// one led to. Every set of changes has exactly one such order, so nothing is
// missed and nothing is tried twice.
import type { Game, Imagined } from './game.ts';
import type { Decision, Work } from './scene.ts';
import type { World } from './world.ts';

/** Something that either came about or did not. */
export interface Goal { id: string; /** The history has gone far enough to say. */ settled: (w: World) => boolean; met: (w: World) => boolean; touches: readonly string[] }
export interface Wish {
  want: readonly string[];
  /** Things that were so and have to stay so. */
  keep?: readonly string[];
  /** Commitments that are not to be touched. */
  fixed?: (d: Decision) => boolean;
  /** Most changes to consider, and most replays to spend. */
  most?: number; runs?: number;
  /** Somebody has had enough. Whatever has been found by then is what there is. */
  halt?: () => boolean;
}
export interface Change { key: string; ask: string; who: number; t: number; from: string; to: string }
export interface Finding { changes: Change[]; /** Asked for, but no longer possible in this replay. */ unavailable?: Change[]; facts: Record<string, boolean>; lost: string[]; gained: string[]; imagined: Imagined }
export interface Progress { depth: number; checked: number; /** in this layer */ of: number; best: Finding | null }
export type Why = 'already' | 'found' | 'none' | 'budget' | 'unsettled' | 'stale';
export interface Verdict {
  finding: Finding | null; why: Why;
  /** Fewest changes, when that has been proved. */
  changes: number | null;
  /** How many other ways need just as few. */
  ties: Finding[];
  /** Every smaller layer, and this one, was searched to the end. */
  exact: boolean;
  /** Replays run, by layer. */
  layers: number[]; checked: number;
  /** Things that would not have worked without: one entry a change, true when it is needed. */
  needed: boolean[];
}
interface Node { changes: Change[]; imagined: Imagined | null; decisions: Decision[]; last: number }

export const factsOf = (goals: readonly Goal[], w: World): Record<string, boolean> => Object.fromEntries(goals.map(g => [g.id, g.settled(w) && g.met(w)]));
/** Other things this person could really have done. */
const others = (d: Decision) => d.options.filter(o => !o.off && o.id !== d.chosen);
/** Position of a history among all histories, taking each commitment's options in the order they were offered. */
const place = (w: World) => w.decisions.map(d => Math.max(0, d.options.findIndex(o => o.id === d.chosen)));
const compare = (a: number[], b: number[]) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? -1) - (b[i] ?? -1); if (d) return d; } return 0; };
/** Fewest things lost, then the order things were offered in. Never anybody's opinion of what matters. */
const better = (a: Finding, b: Finding) => a.lost.length - b.lost.length || compare(place(a.imagined.world), place(b.imagined.world));

export function weigh(goals: readonly Goal[], was: Record<string, boolean>, changes: Change[], imagined: Imagined): Finding {
  const facts = factsOf(goals, imagined.world); return { changes, facts, imagined, lost: goals.filter(g => was[g.id] && !facts[g.id]).map(g => g.id), gained: goals.filter(g => !was[g.id] && facts[g.id]).map(g => g.id) };
}

export function* smallest(game: Game, goals: readonly Goal[], wish: Wish, onto: (p: Progress) => void = () => {}, id = game.here): Generator<Work, Verdict, void> {
  // An answer can change while a replay is yielding, even after the last
  // progress report or while we are checking that every change was needed.
  const length = () => game.here === id ? game.log.length : game.list().find(b => b.id === id)?.length;
  const had = length(), layers = [1], run = search(game, goals, wish, onto, id, layers);
  const stale = (): Verdict => ({
    finding: null, why: 'stale', changes: null, ties: [], exact: false, needed: [],
    layers, checked: layers.reduce((n, k) => n + k, 0),
  });
  let step = run.next();
  try {
    while (!step.done) {
      yield step.value;
      if (length() !== had) return stale();
      step = run.next();
    }
    return step.value;
  } finally {
    if (!step.done) run.return(stale());
  }
}

function* search(game: Game, goals: readonly Goal[], wish: Wish, onto: (p: Progress) => void, id: string, layers: number[]): Generator<Work, Verdict, void> {
  const byId = new Map(goals.map(g => [g.id, g])), needs = [...new Set([...wish.want, ...(wish.keep ?? [])])].map(k => { const g = byId.get(k); if (!g) throw new RangeError('Nothing here is called ' + k); return g; });
  const base = game.lived(id), was = factsOf(goals, base), until = (w: World) => goals.every(g => !g.settled(base) || g.settled(w));
  const good = (f: Record<string, boolean>) => needs.every(g => f[g.id]), most = wish.most ?? Infinity, runs = wish.runs ?? Infinity; let checked = 1;
  const early = new Set(goals.filter(g => needs.includes(g)).flatMap(g => g.touches)), done = (v: Omit<Verdict, 'layers' | 'checked'>): Verdict => ({ ...v, layers, checked });
  if (needs.some(g => !g.settled(base))) return done({ finding: null, why: 'unsettled', changes: null, ties: [], exact: false, needed: [] });
  if (good(was)) return done({ finding: null, why: 'already', changes: 0, ties: [], exact: true, needed: [] });

  // Whatever anybody decided after all of that was settled cannot have had anything to do with it.
  let front: Node[] = [{ changes: [], imagined: null, decisions: (yield* game.imagine({}, until, { id })).world.decisions, last: -1 }];
  for (let depth = 1; depth <= most; depth++) {
    // Try the likeliest first. It changes what turns up early, never what is tried.
    const tries = front.flatMap(node => node.decisions.flatMap((d, i) => i > node.last && !wish.fixed?.(d) ? others(d).map(o => ({ node, d, to: o.id })) : []));
    if (!tries.length) return done({ finding: null, why: 'none', changes: null, ties: [], exact: true, needed: [] });
    if (Number.isFinite(runs)) tries.sort((a, b) => likely(b.d, early) - likely(a.d, early));
    const wins: Finding[] = [], next: Node[] = []; layers.push(0);
    for (const [n, x] of tries.entries()) {
      if (checked >= runs || wish.halt?.()) { const best = wins.sort(better)[0] ?? null; return done({ finding: best, why: 'budget', changes: null, ties: wins.slice(1), exact: false, needed: best ? yield* necessary(game, goals, needs, best, id, until) : [] }); }
      const change: Change = { key: x.d.key, ask: x.d.ask, who: x.d.who, t: x.d.t, from: x.d.chosen, to: x.to }, all = [...x.node.changes, change];
      const imagined = yield* game.imagine({ [change.key]: change.to }, until, { id, ...(x.node.imagined ? { after: x.node.imagined } : {}) }); checked++; layers[depth]++;
      const f = weigh(goals, was, all, imagined); if (good(f.facts)) wins.push(f);
      if (!wins.length) { const last = imagined.world.decisions.findIndex(d => d.key === change.key); if (last >= 0) next.push({ changes: all, imagined, decisions: imagined.world.decisions, last }); }
      onto({ depth, checked: n + 1, of: tries.length, best: wins.length ? [...wins].sort(better)[0] : null }); yield { k: 'work', done: n + 1, of: tries.length, say: String(depth) };
    }
    if (wins.length) { wins.sort(better); return done({ finding: wins[0], why: 'found', changes: depth, ties: wins.slice(1), exact: true, needed: yield* necessary(game, goals, needs, wins[0], id, until) }); }
    front = next;
  }
  return done({ finding: null, why: 'none', changes: null, ties: [], exact: false, needed: [] });
}
const likely = (d: Decision, early: Set<string>) => d.touches.filter(x => early.has(x)).length * 1e12 + d.t;

/** Take each change back in turn and look again. */
function* necessary(game: Game, goals: readonly Goal[], needs: Goal[], f: Finding, id: string, until: (w: World) => boolean): Generator<Work, boolean[], void> {
  const out: boolean[] = [];
  for (const c of f.changes) { if (f.changes.length === 1) { out.push(true); break; } const rest = Object.fromEntries(f.changes.filter(x => x !== c).map(x => [x.key, x.to])), w = (yield* game.imagine(rest, until, { id })).world; out.push(!needs.every(g => factsOf(goals, w)[g.id])); }
  return out;
}

/** The player's own idea, tried as it stands. */
export function* attempt(game: Game, goals: readonly Goal[], changes: Record<string, string>, o: { id?: string; bend?: Record<string, number> } = {}): Generator<Work, Finding, void> {
  const id = o.id ?? game.here, base = game.lived(id), was = factsOf(goals, base), until = (w: World) => goals.every(g => !g.settled(base) || g.settled(w));
  const imagined = yield* game.imagine(changes, until, { id, ...(o.bend ? { bend: o.bend } : {}) });
  // A decision can disappear altogether when another one moves first.
  // Only count choices people actually made in this replay.
  const made: Change[] = [], unavailable: Change[] = [];
  for (const [key, to] of Object.entries(changes)) {
    const before = base.decisions.find(x => x.key === key);
    const now = imagined.world.decisions.find(x => x.key === key), d = now ?? before;
    if (before?.chosen === to) continue;
    const change = { key, to, ask: d?.ask ?? key, who: d?.who ?? 0, t: d?.t ?? 0, from: before?.chosen ?? '' };
    if (now?.chosen === to) made.push(change);
    else unavailable.push(change);
  }
  const result = weigh(goals, was, made, imagined);
  if (unavailable.length) result.unavailable = unavailable;
  return result;
}
/** Does it still work when the evening is a little different? One thing moved at a time. */
export function* shaken(game: Game, goals: readonly Goal[], wants: readonly string[], changes: Record<string, string>, shocks: readonly Record<string, number>[], id = game.here): Generator<Work, { held: number; of: number; broke: number[] }, void> {
  const broke: number[] = []; for (const [i, bend] of shocks.entries()) { const f = yield* attempt(game, goals, changes, { id, bend }); if (!wants.every(k => f.facts[k])) broke.push(i); yield { k: 'work', done: i + 1, of: shocks.length }; }
  return { held: shocks.length - broke.length, of: shocks.length, broke };
}
