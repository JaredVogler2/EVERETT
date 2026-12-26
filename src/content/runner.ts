// Who is it, running for the boat? Somebody real, on their way home from
// somewhere real, at that minute. The town knows.
import { CAST, LATER, type Pid } from '../core/cast.ts';
import { roll } from '../core/dice.ts';
import { SPOTS } from '../core/places.ts';
import type { PersonView } from '../core/town/types.ts';
import type { World } from '../core/world.ts';

const FAMOUS = new Set<Pid>([...CAST, ...LATER].map(p => p.id));
/** A grown resident who works over the water and lives this side of it, and would be on their way. */
export function runner(w: World, t: number, not: readonly Pid[] = []): Pid {
  const lived = new Set(w.story.lives.map(l => l.who)); let best = 0, top = -1;
  for (const id of w.town.living()) {
    if (FAMOUS.has(id) || lived.has(id) || not.includes(id)) continue; const v = w.town.person(id)!; if (v.age < 17 || v.age > 68 || !v.home) continue;
    // Somebody with people, somebody with something on their mind, and best of all somebody who would really be on that pier.
    const over = v.job && SPOTS[v.job.spot].bank === 'yard' && SPOTS[v.home.spot].bank === 'town', at = w.town.whereabouts(id, t);
    const score = (over ? 60 : 0) + (at.doing === 'commuting' || at.doing === 'waiting' ? 40 : at.doing === 'working' ? 12 : 0) + Math.min(24, v.ties.length * 2) + Math.min(20, v.household.length * 5) + (v.want.kind === 'rest' ? 0 : 12) + (v.short > 0 ? 8 : 0) + v.memories.length + roll(30, w.seed, 'runner', id, Math.floor(t / 1440));
    if (score > top) { top = score; best = id; }
  }
  return best;
}
/** A resident nobody has written a word about, who fits. The same one every time for the same town and the same reason. */
export function somebody(w: World, why: string, fits: (v: PersonView) => boolean, not: readonly Pid[] = []): Pid {
  let best = 0, top = -1;
  for (const id of w.town.living()) { if (FAMOUS.has(id) || not.includes(id)) continue; const v = w.town.person(id)!; if (!v.home || !fits(v)) continue; const r = roll(100_000, w.seed, `somebody.${why}`, id); if (r > top) { top = r; best = id; } }
  return best;
}
