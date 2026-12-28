// Lost property. Twelve afternoons and evenings that belong to somebody, lying
// on the bed of the river. You pick one up, and it's that day. When it's over
// you are back where you were, at the time you left, and the only things that
// have come with you are the ones other people noticed.
import { RACKED } from '../../core/afternoons/lift.ts';
import type { Pid } from '../../core/cast.ts';
import type { Part, Scene, Script } from '../../core/scene.ts';
import type { World } from '../../core/world.ts';

export interface Afternoon {
  id: string; scene: string; /** Whose it is. */ who: Pid; /** When it is. */ t: (w: World) => number;
  /** What it looks like from outside, and roughly when. */ say: string | ((w: World) => string); aside: string; on: string;
  /** Whether it has washed up yet, in this history. */ open: (w: World) => boolean; arg?: (w: World) => Record<string, unknown>;
}
/** Everything an afternoon leaves behind it is called `a.` something. Nothing that settles the first evening or the last shift ever looks there. */
export const noted = (w: World, k: string): number | string | boolean | undefined => w.story.flags['a.' + k];
export const note = (s: Scene, k: string, v: number | string | boolean = true): void => { s.world.story.flags['a.' + k] = v; };
export const over = (w: World, id: string): boolean => noted(w, id + '.done') === true;
const ROAD: Record<string, [string, Record<string, string | number | boolean>][]> = { strainer: [['pumpHouse', { rota: false, tap: '', dial: -1, tin: false, trays: 0, flower: '' }]], thousand: [['bar', { ...RACKED }]], flat: [['flat', { here: '' }]], mudflat: [['aground', { here: 0 }], ['spit', { height: 0 }]], lowwater: [['spit', { height: 0 }]] };
/** Once you're out of it, nothing it put in the road is still there for anybody else. */
export const clear = (s: Scene, was: string): void => { for (const [piece, gone] of ROAD[was] ?? []) s.set(piece, gone); };
/** A cut forgets whatever was in anybody's hands or on a table, unless it's said again. The picture doesn't, so it's told: or you'd be holding somebody's cake in the next afternoon. */
const tidy = (s: Scene): (() => void) => {
  const out = new Set<string>(), put = s.thing.bind(s), cut = s.cut.bind(s), away = () => { for (const id of [...out]) s.thing(id, null); };
  s.thing = (id, at, state, text) => { if (at === null) out.delete(id); else out.add(id); return put(id, at, state, text); };
  s.cut = (place, who, mark, o) => { cut(place, who, mark, o); if (!o?.keep) away(); return s; };
  return away;
};
/** One of them, from putting your hand on it to being let go. */
export const noon = (id: string, body: (s: Scene) => Part): Script => function* (s) {
  const left = s.world.t, away = tidy(s); yield* body(s);
  note(s, id + '.done'); s.music(null).fade('under', 4); away();
  s.world.t = left; s.world.story.next = 'under';
};
