// Under the hull. Every lamp anybody has hung out for somebody else lets a
// line of light down through the water, and here you can get hold of one.
import { KNOCK, spoken } from '../core/rhythm.ts';
import type { Cmd } from '../core/game.ts';
import type { Act, Ask, Reply, Script } from '../core/scene.ts';
import type { World } from '../core/world.ts';
import { AFTERNOONS, NOON } from './afternoons/index.ts';
import { clear } from './afternoons/noon.ts';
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
  { id: 'run', scene: 'life', say: 'Somebody running', aside: 'Ten past six', on: 'under.run', open: w => flag(w, 'p.done'), arg: w => ({ life: runner(w, Math.max(w.t, w.town.now)), entry: String(w.story.flags['p.way'] ?? 'boats') }) },
  { id: 'wren18', scene: 'wren18', say: 'Something small, wound up tight', aside: 'Eighteen years on, if it goes this way', on: 'under.wren', open: w => !flag(w, 'w18.done') },
  // A month on the Rise has a light of its own. Adding an object to
  // the balanced shelf would move older players' saved page turns.
  { id: 'strainer', scene: 'strainer', say: 'Water hitting the bottom of a tin', aside: 'Emeline, in March', on: 'under.strainer',
    open: w => !flag(w, 'a.strainer.done') && (flag(w, 'a.count.done') || flag(w, 'a.door.done') || flag(w, 'g.done')) },
];

/** How much of what people have dropped you can look at in one go. */
export const REACH = 5;

// An afternoon can vanish, or move to another page of the shelf. One trip
// back to the lights then takes the place of a whole visit to the river.
// Follow the player's destinations in order, never the new visit numbers.
const drift = /^under(?:~\d+)?\/drift(?:#\d+)?$/, shelf = /^under(?:~\d+)?\/shelf(?:#\d+)?$/;
export function retrace(log: readonly Cmd[], at: number) {
  let i = at;
  const pages = new Set<string>();
  return (ask: Ask): Reply | undefined => {
    const can = (a: string) => ask.acts.some(x => x.id === a && !x.off && !x.meta);
    const alone: Reply = { a: ask.self, s: 1 };
    if (drift.test(ask.key)) {
      pages.clear();
      while (i < log.length) {
        const c = log[i++];
        if (!drift.test(c.k)) continue;
        if (c.s) return alone;
        if (can(c.a)) return { a: c.a, w: c.w };
      }
      return alone;
    }
    if (!shelf.test(ask.key)) return;
    // Keep real page turns, even if the player went all the way round.
    while (i < log.length && shelf.test(log[i].k)) {
      const c = log[i];
      if (c.s) { i++; return alone; }
      if (can(c.a)) { i++; return { a: c.a, w: c.w }; }
      if (c.a === 'along') { i++; continue; }
      // A different number of things got lost. Look once on each page.
      const page = ask.acts[0].id;
      if (can('along') && !pages.has(page)) { pages.add(page); return { a: 'along' }; }
      i++; break;
    }
    return alone;
  };
}

export const under: Script = function* (s) {
  // Going off for somebody's afternoon and coming back is still the same time down here.
  const w = s.world, story = w.story, fetched = story.seen.filter(x => x in NOON).length, fresh = !(String(story.seen.at(-2)) in NOON), visit = story.seen.filter(x => x === 'under').length - fetched, bell = story.bell.length ? story.bell : [...KNOCK], other = !story.seen.includes('nell');
  // For every story lived through there's another lamp let down to see by.
  s.set('under', { lines: 14 + 6 * story.seen.length }).cut('under', 0, 'under.eye', { t: w.t, look: 'under.hull' }).push({ b: 'sky', weather: 'fair' }).music('under'); clear(s, String(story.seen.at(-2)));
  if (visit === 1 && fresh) {
    s.see('Down through the floor, and the bait shop under it, and the boards of the pier, and in. The hull of the Soonest goes over you like a slow cloud. Every lamp along the pier lets a long line of light down through the water, and the lines sway.');
    s.hear('undertow', `The bell again, from underneath. ${spoken(bell)}.`, { at: 'under.cord', beats: bell, gain: .7 });
  } else s.see('The underside of the river. Lines of light, and the hull going over.');
  if (fresh && !story.habits.length && offered(w).length) {
    s.see('Two pockets. Each can carry a habit into the next life. Anything you put down will be here when you come back.');
  }
  let page = 0;
  for (;;) {
    const threads = THREADS.filter(t => t.open(w)), put = (x: string | ((w: World) => string)): string => typeof x === 'string' ? x : x(w), acts: Act[] = threads.map(t => ({ id: t.id, say: put(t.say), on: t.on, how: 'listen', ...(t.aside ? { aside: put(t.aside) } : {}) }));
    const lost = AFTERNOONS.filter(x => x.open(w)); if (lost.length) acts.push({ id: 'shelf', say: 'Things people dropped', aside: lost.length === 1 ? 'There’s one left' : 'Nobody’s come back for them', on: 'under.shelf', how: 'look' });
    if (flag(w, 'w18.done')) acts.push({ id: 'chair', say: story.flags['w18.fair'] ? 'A folding chair' : 'An empty folding chair', on: 'under.chair', how: 'look', meta: 'bench' });
    if ((!other || story.seen.includes('beside')) && (visit <= 1 || flag(w, 'w18.done'))) acts.push({ id: 'cord', say: 'The bell cord', aside: 'Ten past six, again', on: 'under.cord', how: 'pull', meta: 'fork', with: { at: other ? 'beside/now' : 'nell/bell' } });
    if (other && story.seen.includes('beside')) acts.push({ id: 'other', say: 'The other evening', aside: 'The one where you kept your seat', on: 'under.beside', how: 'listen', meta: 'histories' });
    for (const { kind, from } of offered(w)) acts.push({
      id: 'keep.' + kind.id, say: 'Take the ' + kind.object, aside: kind.say + '. ' + from, on: 'under.' + kind.sign,
      how: 'take', habit: kind.id, ...(full(w) ? { off: 'Both pockets are full. Put something down first.' } : {}),
    });
    for (const h of HABITS) if (holds(w, h.id)) acts.push({
      id: 'let.' + h.id, say: 'Put down the ' + h.object, aside: h.say + '. ' + record(w, h.id), on: 'me.pocket', how: 'put', habit: h.id,
    });
    if (!threads.length) acts.push({ id: 'rest', say: 'Just float', on: 'under.hull', how: 'wait', cost: 1 });
    const { a } = yield* s.ask('drift', acts, { self: threads[0]?.id ?? 'rest' });
    if (a === 'shelf') {
      s.me({ look: 'under.shelf' }).see(page || !fresh ? 'All of it’s where it was.' : 'Everything that ever went over the side of a boat. Somebody’s been hanging it up.');
      for (;;) {
        // Split evenly, so that further along there's never just one thing by itself.
        const pages = Math.max(1, Math.ceil(lost.length / REACH)), here = lost.slice(Math.round((page % pages) * lost.length / pages), Math.round((page % pages + 1) * lost.length / pages)), more: Act[] = lost.length > REACH ? [{ id: 'along', say: 'Further along', on: 'under.shelf', how: 'look' }] : [];
        const { a: got } = yield* s.ask('shelf', [...here.map(x => ({ id: x.id, say: put(x.say), aside: x.aside, on: x.on, how: 'take' }) as Act), ...more, { id: 'back', say: 'Back up to the lights', on: 'under.hull', how: 'look' }], { self: 'back' });
        if (got === 'along') { page++; s.rest(.4); continue; }
        const x = lost.find(l => l.id === got); if (!x) { s.me({ look: 'under.ahead' }); break; }
        if (x.arg) Object.assign(story.arg, x.arg(w)); s.me({ look: x.on }).music(null).fade('black', 2); story.next = x.scene; return;
      }
      continue;
    }
    if (a.startsWith('keep.')) { pickUp(w, a.slice(5)); s.hear('undertow', undefined, { gain: .5 }); continue; }
    if (a.startsWith('let.')) { letGo(w, a.slice(4)); continue; }
    const t = threads.find(x => x.id === a); if (!t) continue;
    if (t.arg) Object.assign(story.arg, t.arg(w)); s.me({ look: t.on }).music(null).fade('black', 2); story.next = t.scene; return;
  }
};
