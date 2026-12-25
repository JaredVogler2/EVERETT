// Under the hull. Every lamp anybody has hung out for somebody else lets a
// line of light down through the water, and here you can get hold of one.
import { KNOCK, spoken } from '../core/rhythm.ts';
import type { Act, Script } from '../core/scene.ts';
import type { World } from '../core/world.ts';
import { runner } from './runner.ts';
import { full, HABITS, holds, letGo, offered, pickUp, record } from './habits.ts';

/** A way out of here, into somebody. */
export interface Thread { id: string; scene: string; /** What it sounds like from below. */ say: string | ((w: World) => string); aside?: string | ((w: World) => string); on: string; open: (w: World) => boolean; arg?: (w: World) => Record<string, unknown> }
const flag = (w: World, k: string) => w.story.flags[k] === true;
export const THREADS: Thread[] = [
  { id: 'gus', scene: 'gus1', say: 'A key in a cold lock', aside: 'Tomorrow morning', on: 'under.gus', open: w => !flag(w, 'g.done') && !w.story.seen.includes('gus1') },
  { id: 'dell', scene: 'dell1', say: w => w.story.flags['g.lantern'] === 'dell' ? 'A lantern with a name on it' : 'Somebody drumming on a crate', aside: w => w.story.flags['g.lantern'] === 'dell' ? 'The same evening' : 'The next morning', on: 'under.dell', open: w => flag(w, 'g.done') && !flag(w, 'd.done') && !w.story.seen.includes('dell1') },
  { id: 'pim', scene: 'pim1', say: 'An oar, going in and out', aside: 'Five winters go by', on: 'under.pim', open: w => flag(w, 'd.done') && !flag(w, 'p.done') && !w.story.seen.includes('pim1') },
  { id: 'thea', scene: 'thea', say: 'Coffee, in a house that isn’t yours', aside: 'The next morning', on: 'under.thea', open: w => flag(w, 'g.done') && !flag(w, 'g.theaDone') },
  // Somebody who was there as well. It's only here once you've been somewhere else, and only in a history where you were Nell.
  { id: 'beside', scene: 'beside', say: 'Somebody tapping on a ledge', aside: 'Ten past six, again. The next seat along.', on: 'under.beside', open: w => w.story.seen.includes('nell') && (flag(w, 'w18.done') || flag(w, 'g.done')) },
  // After those, whoever there is.
  { id: 'back', scene: 'life', say: w => `The light ${w.town.person(Number(w.story.arg.life))?.first ?? 'you'} put out`, aside: 'The next morning', on: 'under.life', open: w => flag(w, 'p.done') && !!w.story.arg.life && w.town.person(Number(w.story.arg.life))?.died === undefined, arg: () => ({ entry: 'day' }) },
  { id: 'run', scene: 'life', say: 'Somebody running', aside: 'Ten past six', on: 'under.run', open: w => flag(w, 'p.done'), arg: w => ({ life: runner(w, w.t), entry: String(w.story.flags['p.way'] ?? 'boats') }) },
  { id: 'wren18', scene: 'wren18', say: 'Something small, wound up tight', aside: 'Eighteen years on, if it goes this way', on: 'under.wren', open: w => !flag(w, 'w18.done') },
];

export const under: Script = function* (s) {
  const w = s.world, story = w.story, visit = story.seen.filter(x => x === 'under').length, bell = story.bell.length ? story.bell : [...KNOCK], other = !story.seen.includes('nell');
  s.cut('under', 0, 'under.eye', { t: w.t, look: 'under.hull' }).music('under');
  if (visit === 1) {
    s.see('Down through the floor, and the bait shop under it, and the boards of the pier, and in. The hull of the Soonest goes over you like a slow cloud. Every lamp along the pier lets a long line of light down through the water, and the lines sway.');
    s.hear('undertow', `The bell again, from underneath. ${spoken(bell)}.`, { at: 'under.cord', beats: bell, gain: .7 });
  } else s.see('The underside of the river. Lines of light, and the hull going over.');
  for (;;) {
    const threads = THREADS.filter(t => t.open(w)), put = (x: string | ((w: World) => string)): string => typeof x === 'string' ? x : x(w), acts: Act[] = threads.map(t => ({ id: t.id, say: put(t.say), on: t.on, how: 'listen', ...(t.aside ? { aside: put(t.aside) } : {}) }));
    if (flag(w, 'w18.done')) acts.push({ id: 'chair', say: story.flags['w18.fair'] ? 'A folding chair' : 'An empty folding chair', on: 'under.chair', how: 'look', meta: 'bench' });
    if (visit === 1 || flag(w, 'w18.done')) acts.push({ id: 'cord', say: 'The bell cord', aside: 'Ten past six, again', on: 'under.cord', how: 'pull', meta: 'fork', with: { at: other ? 'beside/now' : 'nell/bell' } });
    if (other && story.seen.includes('beside')) acts.push({ id: 'other', say: 'The other evening', aside: 'The one where you kept your seat', on: 'under.beside', how: 'listen', meta: 'histories' });
    for (const { kind, from } of offered(w)) acts.push({ id: 'keep.' + kind.id, say: kind.say, aside: from, on: 'under.' + kind.sign, how: 'take', habit: kind.id, ...(full(w) ? { off: 'You’ve only got two pockets.' } : {}) });
    for (const h of HABITS) if (holds(w, h.id)) acts.push({ id: 'let.' + h.id, say: `Stop: ${h.say.charAt(0).toLowerCase()}${h.say.slice(1)}`, aside: record(w, h.id), on: 'me.pocket', how: 'put', habit: h.id });
    if (!threads.length) acts.push({ id: 'rest', say: 'Just float', on: 'under.hull', how: 'wait', cost: 1 });
    const { a } = yield* s.ask('drift', acts, { self: acts[0].id });
    if (a.startsWith('keep.')) { pickUp(w, a.slice(5)); s.hear('undertow', undefined, { gain: .5 }); continue; }
    if (a.startsWith('let.')) { letGo(w, a.slice(4)); continue; }
    const t = threads.find(x => x.id === a); if (!t) continue;
    if (t.arg) Object.assign(story.arg, t.arg(w)); s.me({ look: t.on }).music(null).fade('black', 2); story.next = t.scene; return;
  }
};
