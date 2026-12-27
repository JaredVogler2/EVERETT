// Would the oracle notice? Each of these is the real source with one thing made
// wrong in it, in a copy in the temporary folder. A check that lets one of them
// by is not checking what it says it is.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { damaged, sweep, type Edit } from './damage.ts';
import { duel } from './duel.ts';
import { trial } from './fuzz.ts';
import { engine, odd, type Engine } from './kit.ts';

const FLY = 'core/butterfly.ts', GAME = 'core/game.ts', SCENE = 'core/scene.ts';
const MUTANTS: [name: string, ...edits: Edit[]][] = [
  ['the same commitment can be changed twice', [FLY, 'i > node.last &&', 'i >= node.last &&']],
  ['off by one: the next commitment is passed over', [FLY, 'i > node.last &&', 'i > node.last + 1 &&']],
  ['a second change can come before the first', [FLY, 'i > node.last &&', 'i !== node.last &&']],
  ['among equals the last is put first', [FLY, 'compare(place(a.imagined.world), place(b.imagined.world))', 'compare(place(b.imagined.world), place(a.imagined.world))']],
  ['what is lost is not counted', [FLY, 'a.lost.length - b.lost.length || ', '']],
  ['the other ways are not mentioned', [FLY, 'changes: depth, ties: wins.slice(1), exact: true', 'changes: depth, ties: [], exact: true']],
  ['running out of patience is called proof', [FLY, 'ties: wins.slice(1), exact: false', 'ties: wins.slice(1), exact: true']],
  ['running out of patience still gives a number', [FLY, "why: 'budget', changes: null", "why: 'budget', changes: best ? depth : null"]],
  ['one more replay than there was patience for', [FLY, 'if (checked >= runs ||', 'if (checked > runs ||']],
  ['nobody listens when they say that is enough', [FLY, 'if (checked >= runs || wish.halt?.())', 'if (checked >= runs)']],
  ['what was to be kept is forgotten', [FLY, '...new Set([...wish.want, ...(wish.keep ?? [])])', '...new Set([...wish.want])']],
  ['what was to be left alone is not', [FLY, ' && !wish.fixed?.(d)', '']],
  ['things that could not be done are tried', [FLY, 'd.options.filter(o => !o.off && o.id !== d.chosen)', 'd.options.filter(o => o.id !== d.chosen)']],
  ['it stops looking as soon as anything is settled', [FLY, "until = (w: World) => goals.every(g => !g.settled(base) || g.settled(w));\n  const good", "until = (w: World) => goals.some(g => g.settled(w));\n  const good"]],
  ['it goes through what came after everything was settled as well', [FLY, '(yield* game.imagine({}, until, { id })).world.decisions', 'base.decisions']],
  ['needed means the opposite', [FLY, 'out.push(!needs.every(', 'out.push(needs.every(']],
  ['nobody falls back on what they would have done', [GAME, ': { a: ask.self, s: 1 };', ': { a: ask.acts.find(x => !x.off && !x.meta)!.id, s: 1 };']],
  ['a decision is forgotten when more was looked at first', [GAME, 'then && can(then.a)', 'then && false']],
  ['a second change is made on top of the first history, not the one it led to', [GAME, 'const id = o.id ?? this.here', 'if (o.after) o = { ...o, after: undefined }; const id = o.id ?? this.here']],
  ['somebody nobody is playing cannot be made to change their mind', [SCENE, 'changed = this.world.changes[key];', 'changed = undefined as string | undefined;']],
  ['what somebody put to it is dropped', [GAME, 'p: c.p === undefined ? undefined : structuredClone(c.p), w: c.w', 'w: c.w']],
];
/** The first thing the oracle has to say about it, from the real scenes and from the made-up ones. */
const noticed = (e: Engine): { scenes: string | null; stories: string | null } => {
  const base = (seed: number) => odd(e, seed, seed % 5 ? 'shift' : 'evening', { plain: true }); let scenes: string | null = null, stories: string | null = null;
  for (let from = 1; from <= 81 && !stories; from += 20) { try { stories = trial(e, from, from + 19, true).wrong[0] ?? null; } catch (x) { stories = (x as Error).message; } }
  // Whatever the stories have let by gets all four of these. Otherwise two are enough to see whether it shows here as well.
  for (const seed of stories ? [5, 2] : [5, 2, 8, 11]) { let s; try { s = duel(e, [seed], { mixed: 8, budgets: seed < 6, base }); } catch (x) { scenes = (x as Error).message; break; } const bad = [...s.wrong, ...s.strayed]; if (bad.length) { scenes = bad[0]; break; } }
  return { scenes, stories };
};
const told: string[] = []; after(() => { sweep(); for (const l of told) console.log('# ' + l); });

test('left as it is, there is nothing to notice', async () => { assert.deepEqual(noticed(await engine(damaged([]))), { scenes: null, stories: null }); });
for (const [name, ...edits] of MUTANTS) test('noticed: ' + name, async () => {
  const n = noticed(await engine(damaged(edits))); told.push(`${n.scenes || n.stories ? 'caught' : 'MISSED'}  ${name}  (${[n.scenes && 'the real scenes', n.stories && 'the made-up stories'].filter(Boolean).join(' and ') || 'nothing'})`);
  assert.ok(n.scenes || n.stories, 'the oracle did not notice');
});
