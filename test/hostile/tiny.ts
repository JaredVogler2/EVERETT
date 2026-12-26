// Little plays with two or three people in them, for showing one thing at a time.
import type { Goal } from '../../src/core/butterfly.ts';
import type { Rig } from '../../src/core/game.ts';
import type { Act, Script } from '../../src/core/scene.ts';
import type { TownApi } from '../../src/core/town/types.ts';
import type { World } from '../../src/core/world.ts';

/** Something somebody can say or do. An exclamation mark makes it a commitment. */
export const act = (id: string): Act => id.endsWith('!') ? { id: id.slice(0, -1), say: id, on: 'x', weigh: true } : { id, say: id, on: 'x' };
export const acts = (...ids: string[]): Act[] => ids.map(act);
const nobody = (): TownApi => { throw new Error('There is no town in this one'); };
/** The first scene is always called "nell", because that is where a game starts. The last one asks for nothing but to stand still. */
export const play = (scenes: Record<string, Script>, town: () => TownApi = nobody): Rig => ({ scenes: { ...scenes, end: function* (s) { for (;;) yield* s.ask('still', acts('stand'), { self: 'stand' }); } }, town, open: nobody, content: 'tiny' });
export const flag = (id: string, k: string, v: unknown = true, touches: string[] = []): Goal => ({ id, touches, settled: w => w.story.seen.includes('end') || w.story.next === 'end', met: (w: World) => w.story.flags[k] === v });
export const over = (w: World): boolean => w.story.next === 'end' || w.story.seen.includes('end');
