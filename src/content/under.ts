// Under the hull. Every lamp anybody has hung out for somebody else lets a
// line of light down through the water, and here you can get hold of one.
import { KNOCK, spoken } from '../core/rhythm.ts';
import type { Act, Script } from '../core/scene.ts';
import type { World } from '../core/world.ts';
import { full, HABITS, holds, letGo, offered, pickUp } from './habits.ts';

/** A way out of here, into somebody. */
export interface Thread { id: string; scene: string; /** What it sounds like from below. */ say: string; aside?: string; on: string; open: (w: World) => boolean; arg?: Record<string, unknown> }
const flag = (w: World, k: string) => w.story.flags[k] === true;
export const THREADS: Thread[] = [
  { id: 'gus', scene: 'gus1', say: 'A key in a cold lock', aside: 'Tomorrow morning', on: 'under.gus', open: w => !flag(w, 'gus.done') && !w.story.seen.includes('gus1') },
  { id: 'wren18', scene: 'wren18', say: 'Something small, wound up tight', aside: 'Eighteen years on, if it goes this way', on: 'under.wren', open: w => !flag(w, 'w18.done') },
];

export const under: Script = function* (s) {
  const w = s.world, story = w.story, visit = story.seen.filter(x => x === 'under').length, bell = story.bell.length ? story.bell : [...KNOCK];
  s.cut('under', 0, 'under.eye', { t: w.t, look: 'under.hull' }).music('under');
  if (visit === 1) {
    s.see('Down through the floor, and the bait shop under it, and the boards of the pier, and in. The hull of the Soonest goes over you like a slow cloud. Every lamp along the pier lets a long line of light down through the water, and the lines sway.');
    s.hear('undertow', `The bell again, from underneath. ${spoken(bell)}.`, { at: 'under.cord', beats: bell, gain: .7 });
  } else s.see('The underside of the river. Lines of light, and the hull going over.');
  for (;;) {
    const threads = THREADS.filter(t => t.open(w)), acts: Act[] = threads.map(t => ({ id: t.id, say: t.say, on: t.on, how: 'listen', ...(t.aside ? { aside: t.aside } : {}) }));
    if (flag(w, 'w18.done')) acts.push({ id: 'chair', say: story.flags['w18.fair'] ? 'A folding chair' : 'An empty folding chair', on: 'under.chair', how: 'look', meta: 'bench' });
    if (visit === 1 || flag(w, 'w18.done')) acts.push({ id: 'cord', say: 'The bell cord', aside: 'Ten past six, again', on: 'under.cord', how: 'pull', meta: 'fork', with: { at: 'nell/bell' } });
    for (const { kind, from } of offered(w)) if (!full(w)) acts.push({ id: 'keep.' + kind.id, say: kind.say, aside: from, on: 'under.' + kind.sign, how: 'take' });
    for (const h of HABITS) if (holds(w, h.id)) acts.push({ id: 'let.' + h.id, say: `Stop: ${h.say.charAt(0).toLowerCase()}${h.say.slice(1)}`, on: 'me.pocket', how: 'put' });
    if (!threads.length) acts.push({ id: 'rest', say: 'Just float', on: 'under.hull', how: 'wait', cost: 1 });
    const { a } = yield* s.ask('drift', acts, { self: acts[0].id });
    if (a.startsWith('keep.')) { pickUp(w, a.slice(5)); s.hear('undertow', undefined, { gain: .5 }); continue; }
    if (a.startsWith('let.')) { letGo(w, a.slice(4)); continue; }
    const t = threads.find(x => x.id === a); if (!t) continue;
    if (t.arg) Object.assign(story.arg, t.arg); s.me({ look: t.on }).music(null).fade('black', 2); story.next = t.scene; return;
  }
};
