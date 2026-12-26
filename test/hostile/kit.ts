// What the hostile tests share. Nothing in here trusts the code it is aimed at:
// the engine is loaded from a folder that can be pointed at a damaged copy, and
// the town the first evening is played in is a trap, because nothing that
// happens before the end of the first shift has any business waking it.
import { CAST } from '../../src/core/cast.ts';
import type { Goal } from '../../src/core/butterfly.ts';
import type { Cmd, Game, Rig } from '../../src/core/game.ts';
import type { Act, View } from '../../src/core/scene.ts';
import type { TownApi } from '../../src/core/town/types.ts';

export type Engine = Pick<typeof import('../../src/core/game.ts'), 'Game' | 'quickly'>
  & Pick<typeof import('../../src/core/butterfly.ts'), 'smallest' | 'attempt' | 'shaken' | 'factsOf'>
  & Pick<typeof import('../../src/core/scene.ts'), 'Scene'> & Pick<typeof import('../../src/core/world.ts'), 'newWorld'>
  & Pick<typeof import('../../src/content/index.ts'), 'SCENES' | 'CONTENT'> & Pick<typeof import('../../src/content/goals.ts'), 'QUESTIONS' | 'OLD_EVENING' | 'SHOCKS'> & Pick<typeof import('../../src/content/overlap.ts'), 'pastOf'>;
/** The real source, unless somebody hands over another copy of it. */
export const SOURCE = new URL('../../src/', import.meta.url).href;
export async function engine(root = SOURCE): Promise<Engine> {
  const from = async <T>(file: string): Promise<T> => await import(root + file) as T;
  const [game, fly, scene, world, content, goals, overlap] = await Promise.all([from<typeof import('../../src/core/game.ts')>('core/game.ts'), from<typeof import('../../src/core/butterfly.ts')>('core/butterfly.ts'), from<typeof import('../../src/core/scene.ts')>('core/scene.ts'),
    from<typeof import('../../src/core/world.ts')>('core/world.ts'), from<typeof import('../../src/content/index.ts')>('content/index.ts'), from<typeof import('../../src/content/goals.ts')>('content/goals.ts'), from<typeof import('../../src/content/overlap.ts')>('content/overlap.ts')]);
  return { Game: game.Game, quickly: game.quickly, smallest: fly.smallest, attempt: fly.attempt, shaken: fly.shaken, factsOf: fly.factsOf, Scene: scene.Scene, newWorld: world.newWorld, SCENES: content.SCENES, CONTENT: content.CONTENT, QUESTIONS: goals.OUTCOMES, OLD_EVENING: goals.OLD_EVENING, SHOCKS: goals.SHOCKS, pastOf: overlap.pastOf };
}

/** What anybody says who wakes the town before the first shift is over. */
export const TRAP = 'This went off to live in the town instead of answering';
export const trapped = (e: Pick<Engine, 'SCENES' | 'CONTENT' | 'pastOf'>): Rig => { const no = (): TownApi => { throw new Error(TRAP); }; return { scenes: e.SCENES, town: no, open: no, content: e.CONTENT, doors: { beside: w => ({ past: e.pastOf(w) }) } }; };

export const free = (v: View): Act[] => v.acts.filter(a => !a.off && !a.meta);
export const NAMES = new Map(CAST.map(p => [p.id, p.first]));
export const short = (log: readonly Cmd[]): string => log.map(c => `${c.k}=${c.a}${c.s ? '*' : ''}`).join(' ');
export const SHIFT_DONE = (g: Game): boolean => g.world.story.flags['w18.done'] === true;

/** Numbers that only depend on the words put in, for tests that want to look random and never are. */
export function dice(...key: (string | number)[]): (n: number) => number {
  let h = 2166136261; for (const c of key.join('/')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return n => { h = h + 0x6d2b79f5 >>> 0; let x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return Math.floor(((x ^ x >>> 14) >>> 0) / 4294967296 * n); };
}
/** What a pair of hands might really do to a bell or a wall. */
export const strike = (d: (n: number) => number) => ({ beats: [0, 20 + d(60), 90 + d(160)], cents: d(40) - 20 });

/** Somebody who tries things: any answer anybody could give, all the way through the evening and then the shift. They may pick things up under the river, and put them down again, but they do go on to Wren. */
export function odd(e: Engine, seed: number, window: 'evening' | 'shift' = 'shift', o: { plain?: boolean; must?: Record<string, string> } = {}): Game {
  const g = e.Game.create(trapped(e), seed), d = dice('odd', seed, window); let under = 0;
  for (let n = 0; n < 200; n++) {
    const v = g.view, acts = free(v); if (SHIFT_DONE(g) || window === 'evening' && v.scene === 'under') return g;
    let from = v.scene !== 'under' ? acts : acts.filter(a => a.id === 'wren18' || /^(keep|let)\./.test(a.id) && !o.plain && under < 4); const must = o.must?.[v.key] ?? o.must?.[v.key.split('#')[0]], want = from.find(a => a.id === must); if (want) from = [want];
    if (v.scene === 'under') under++; const a = from[d(from.length)]; g.act(a.id, a.play && d(3) ? strike(d) : undefined, d(4) ? undefined : d(600));
  }
  throw new Error('Nobody ever got to the end of that shift: ' + g.view.key);
}
export const goalsOf = (e: Engine): readonly Goal[] => e.QUESTIONS;
/** The same evening from the next seat along. Somebody lives the evening and the shift, goes back to sit beside Nell, looks on for a while, and then gets up. What is open afterwards is a history of its own that begins in that scene, in which the others make up their own minds. */
export function besides(e: Engine, seed: number, window: 'evening' | 'shift' = 'shift'): Game {
  const g = odd(e, seed, 'shift', { plain: true }), d = dice('beside', seed); for (let n = 0; n < 40; n++) {
    if (g.view.scene === 'under') { g.act('beside'); continue; } const doors = g.view.acts.filter(a => a.meta === 'fork' && !a.off && a.with?.door); if (doors.length && (n > 6 || d(2))) { e.quickly(g.enter(doors[d(doors.length)].id)); break; } const l = free(g.view), a = l[d(l.length)]; g.act(a.id, a.play && d(2) ? strike(d) : undefined);
  }
  if (g.here === 'a') throw new Error('Nobody got up');
  for (let n = 0; n < 200; n++) { const v = g.view; if (SHIFT_DONE(g) || window === 'evening' && v.scene === 'under') return g; const l = free(v), from = v.scene === 'under' ? l.filter(a => a.id === 'wren18') : l, a = from[d(from.length)]; g.act(a.id, a.play && d(3) ? strike(d) : undefined, d(4) ? undefined : d(600)); }
  throw new Error('Nobody ever got to the end of that evening: ' + g.view.key);
}
