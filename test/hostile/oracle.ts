// Another way to find the smallest change, that shares nothing with the real one.
//
// The search in src/core/butterfly.ts goes outward from what happened, one
// change at a time, picking each history up from a checkpoint. This does the
// opposite. It lives every history there is, from the first minute, in the
// order of a car's mileometer, and only afterwards asks how far each one is
// from the one that happened. It never looks at a checkpoint, at `imagine`, or
// at anything the search says.
//
// How far: the number of commitments where somebody did not do what they would
// have done if left alone. What they would have done is the game's own promise:
//   1. at the very same question, what they said then, if they still can;
//   2. at the same decision, however much looking about came first, what they
//      settled on then, if they still can;
//   3. for something that is not a commitment, the next thing they went on to
//      do there that can still be done;
//   4. otherwise whatever that person would do with nobody playing them.
// Number 3 is the only step the game does not have. Without it somebody who
// picked up a habit under the river is sent to live a different life.
import type { Goal } from '../../src/core/butterfly.ts';
import type { Cmd, Game } from '../../src/core/game.ts';
import type { Ask, Reply, Script } from '../../src/core/scene.ts';
import type { World } from '../../src/core/world.ts';
import { trapped, type Engine } from './kit.ts';

/** One history, whole. */
export interface Lived { world: World; log: Cmd[] }
/** Somebody nobody is playing, about to make up their mind. `self` is what they would do. */
export interface Mind { key: string; options: { id: string; off?: string }[]; self: () => string }
export interface Stage { scenes: Record<string, Script>; from?: string; arg?: Record<string, unknown>; mind?: (m: Mind) => string; /** Numbers somebody has moved before it all begins. */ flags?: Record<string, number> }
/** Lives a history from the first minute, asking `choose` at every question, until `over` says so between two scenes. */
export function live(e: Engine, seed: number, choose: (ask: Ask) => Reply, over: (w: World) => boolean, stage: Stage = { scenes: e.SCENES }): Lived {
  const w = e.newWorld(seed, trapped(e).town), story = w.story, log: Cmd[] = []; story.next = stage.from ?? 'nell'; if (stage.arg) story.arg = structuredClone(stage.arg); Object.assign(story.flags, stage.flags);
  for (let n = 0; n < 60; n++) {
    if (over(w)) return { world: w, log };
    const id = story.next, before = story.seen.filter(x => x === id).length; story.next = ''; story.seen.push(id);
    const scene = new e.Scene(id, w, before + 1);
    scene.mind = (name, who, options, self, o = {}) => {
      if (!stage.mind) throw new Error('Somebody makes up their own mind here, and the oracle was not told how'); const key = name.includes('/') ? name : `${scene.tag}/${name}`, chosen = stage.mind({ key, options, self });
      w.decisions.push({ key, ask: key, scene: scene.tag, who, t: o.t ?? w.t, chosen, options: options.map(x => ({ ...x })), knew: o.knew ?? [], touches: o.touches ?? [], by: 'self' }); return chosen;
    };
    const run = stage.scenes[id](scene); let r = run.next();
    while (!r.done) {
      if (r.value.k === 'work') { r = run.next(); continue; }
      const a = choose(r.value); log.push({ k: r.value.key, a: a.a, ...(a.p === undefined ? {} : { p: a.p }), ...(a.w ? { w: a.w } : {}), ...(a.s ? { s: a.s } : {}) }); r = run.next(a);
    }
  }
  throw new Error('That history does not end');
}

/** What people do when nobody has changed their mind for them, given what they did the first time. */
export function usual(base: readonly Cmd[], settled: ReadonlyMap<string, Cmd>, habits = true): (ask: Ask) => Reply {
  const said = new Map(base.map(c => [c.k, c])), root = (k: string): string => k.split('#')[0], turn = (k: string): number => Number(k.split('#')[1] ?? 0);
  return ask => {
    const can = (c: Cmd | undefined): c is Cmd => c !== undefined && ask.acts.some(x => x.id === c.a && !x.off && !x.meta), again = (c: Cmd): Reply => c.s ? { a: ask.self, s: 1 } : { a: c.a, p: c.p, w: c.w };
    const same = said.get(ask.key), then = settled.get(ask.settles); if (can(same)) return again(same); if (can(then)) return again(then);
    if (habits && same && !ask.acts.some(a => a.weigh)) { const next = base.filter(c => root(c.k) === root(ask.key) && turn(c.k) > turn(ask.key)).find(can); if (next) return again(next); }
    return { a: ask.self, s: 1 };
  };
}

/** One history out of all of them. `picks` has one entry for each commitment in it. */
export interface Leaf { picks: { key: string; to: string; was: string; at: number }[]; far: number; facts: Record<string, boolean>; decisions: string[]; world: World; log: Cmd[] }
export interface Every { leaves: Leaf[]; was: Record<string, boolean>; base: World; /** One of them again, by the rule as the game has it now, without number 3. */ plain: (l: Leaf, flags?: Record<string, number>) => World }

const factsIn = (goals: readonly Goal[], w: World): Record<string, boolean> => { const out: Record<string, boolean> = {}; for (const g of goals) out[g.id] = g.settled(w) ? g.met(w) : false; return out; };
/** Where a history begins, and what the people nobody is playing do in it: what this history has them do, if they can, and otherwise what they would do. */
export function stageOf(game: Game, id = game.here, scenes = game.rig.scenes, changes: readonly { key: string; to: string }[] = []): Stage & { mind: (m: Mind) => string } {
  const { start, fixed } = game.save().branches.find(b => b.id === id)!;
  return { scenes, ...(start ? { from: start.scene, arg: start.arg } : {}), mind: m => { const can = m.options.filter(o => !o.off).map(o => o.id), set = changes.find(c => c.key === m.key)?.to ?? fixed?.[m.key]; if (set !== undefined && can.includes(set)) return set; const own = m.self(); return can.includes(own) ? own : can[0]; } };
}
/** Every history the game could have had instead, from the first minute to the end of whatever the first one had settled. */
export function every(e: Engine, game: Game, goals: readonly Goal[], id = game.here, scenes = game.rig.scenes): Every {
  const log = game.save().branches.find(b => b.id === id)!.log, end = game.lived(id), over = (w: World): boolean => goals.every(g => !g.settled(end) || g.settled(w)), stage = stageOf(game, id, scenes), mind = stage.mind;
  // What happened, lived again by itself, to find out which answer settled which commitment.
  let n = 0; const base = live(e, game.seed, ask => { const c = log[n++]; if (c?.k !== ask.key) throw new Error(`The log says ${c?.k} where the scene asks ${ask.key}`); return { a: c.a, p: c.p, w: c.w, s: c.s }; }, over, stage), settled = new Map(base.world.decisions.flatMap(d => { const c = log.find(x => x.k === d.ask); return c ? [[d.key, c] as const] : []; })), rule = usual(log, settled);
  const leaves: Leaf[] = [], dial: number[] = [], bare = usual(log, settled, false);
  const plain = (l: Leaf, flags?: Record<string, number>): World => { const to = new Map(l.picks.map(p => [p.key, p.to])), mine = stageOf(game, id, scenes, l.picks); return live(e, game.seed, ask => { const own = bare(ask); if (!ask.acts.find(a => a.id === own.a)!.weigh) return own; const x = to.get(ask.settles) ?? own.a; return x === own.a ? own : { a: x, p: settled.get(ask.settles)?.p }; }, over, { ...mine, ...(flags ? { flags } : {}) }).world; };
  for (;;) {
    const width: number[] = [], picks: Leaf['picks'] = []; let at = 0;
    /** Turn to whatever the dial says at this commitment. */
    const turn = (key: string, was: string, offered: { id: string; off?: string }[]): string => { const open = offered.filter(o => !o.off); if (at === dial.length) dial.push(0); const to = open[dial[at]].id; width[at++] = open.length; picks.push({ key, to, was, at: offered.findIndex(o => o.id === to) }); return to; };
    const l = live(e, game.seed, ask => {
      const own = rule(ask); if (!ask.acts.find(a => a.id === own.a)!.weigh) return own;
      const to = turn(ask.settles, own.a, ask.acts.filter(a => a.weigh && !a.meta)); return to === own.a ? own : { a: to, p: settled.get(ask.settles)?.p };
    }, over, { ...stage, mind: m => turn(m.key, mind(m), m.options) });
    leaves.push({ picks, far: picks.filter(p => p.to !== p.was).length, facts: factsIn(goals, l.world), decisions: l.world.decisions.map(d => `${d.key}=${d.chosen}`), world: l.world, log: l.log });
    while (dial.length && dial[dial.length - 1] + 1 >= width[dial.length - 1]) dial.pop();
    if (!dial.length) return { leaves, was: factsIn(goals, base.world), base: base.world, plain };
    dial[dial.length - 1]++;
  }
}

/** What the search ought to say. */
export interface Answer { why: 'already' | 'found' | 'none'; changes: number | null; best: Leaf | null; ties: Leaf[]; /** Histories at each distance, nearest first, up to the one where it was found. */ layers: number[]; total: number }
/** `lost` is counted over everything that was being watched. Then the order the options were offered in, first commitment first. */
export function answer(goals: readonly Goal[], all: Every, want: readonly string[], keep: readonly string[] = [], shut: (key: string) => boolean = () => false): Answer {
  const needs = [...want, ...keep], good = (f: Record<string, boolean>): boolean => needs.every(k => f[k]), lost = (l: Leaf): number => goals.filter(g => all.was[g.id] && !l.facts[g.id]).length;
  const allowed = all.leaves.filter(l => !l.picks.some(p => p.to !== p.was && shut(p.key))), most = Math.max(...allowed.map(l => l.far)), ring = (d: number): Leaf[] => allowed.filter(l => l.far === d);
  if (good(all.was)) return { why: 'already', changes: 0, best: null, ties: [], layers: [1], total: allowed.length };
  const layers = [1]; for (let d = 1; d <= most; d++) {
    const here = ring(d), wins = here.filter(l => good(l.facts)); layers.push(here.length); if (!wins.length) continue;
    wins.sort((a, b) => { if (lost(a) !== lost(b)) return lost(a) - lost(b); for (let i = 0; i < Math.max(a.picks.length, b.picks.length); i++) { const x = (a.picks[i]?.at ?? -1) - (b.picks[i]?.at ?? -1); if (x) return x; } return 0; });
    return { why: 'found', changes: d, best: wins[0], ties: wins.slice(1), layers, total: allowed.length };
  }
  return { why: 'none', changes: null, best: null, ties: [], layers, total: allowed.length };
}
export const changed = (l: Leaf): string => l.picks.filter(p => p.to !== p.was).map(p => `${p.key}:${p.was}>${p.to}`).join(' ');

/** Runs a search, but not for ever: an honest one never has more histories to try than there are. */
export function patient<T>(it: Generator<unknown, T, void>, most: number): T {
  for (let n = 0; ; ) { const r = it.next(); if (r.done) return r.value; if ((r.value as { of?: number }).of !== undefined && ++n > most) { it.return(undefined as never); throw new Error(`It has tried more than ${most} histories, and there are not that many`); } }
}

/** The same answers given again from the first minute, and on to the question after the last of them, which is where somebody stands who walks in. */
export function standing(e: Engine, seed: number, log: readonly Cmd[], stage: Stage): { digest: string; key: string; n: number } {
  let n = 0, digest = '', key = '', world: World | null = null; const done = new Error('That is all of them'), scenes = Object.fromEntries(Object.entries(stage.scenes).map(([id, script]) => [id, (function* (s) { world = s.world; yield* script(s); }) satisfies Script]));
  try { live(e, seed, ask => { const c = log[n++]; if (!c) { digest = world!.digest(); key = ask.key; throw done; } if (c.k !== ask.key) throw new Error(`The answers say ${c.k} where the scene asks ${ask.key}`); return { a: c.a, p: c.p, w: c.w, s: c.s }; }, () => false, { ...stage, scenes }); } catch (x) { if (x !== done) throw x; }
  return { digest, key, n };
}
