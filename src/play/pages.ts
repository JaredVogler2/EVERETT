// Everything the page needs to run the years backward and forward by itself,
// as fast or as slowly as somebody pulls: every row of the thread, what the
// buildings looked like just after it, and who it happened to, at the age they
// were. It is all read out of the town's record. Nothing is made up here.
import type { Pid } from '../core/cast.ts';
import { YEAR, yearOf } from '../core/clock.ts';
import type { SpotId } from '../core/places.ts';
import type { Work } from '../core/scene.ts';
import type { TownApi } from '../core/town/types.ts';
import type { Loom, Stitch } from '../content/loom.ts';
import { principal } from '../core/cast.ts';
import type { Known } from './host.ts';
import { onRecord, ROWS, wallsOf, type Walls } from './walls.ts';

export interface Somebody extends Known { pid: Pid }
export interface Leaf extends Stitch { /** Just after it happened. */ walls: Walls | null; folk: Somebody[] }
export interface Pages {
  /** The same as long as it is the same thread. */ id: string; place: string; name: string; spot: SpotId; key: string; option: string; /** When it is being looked at. */ t: number; now: Walls | null; back: Leaf[];
  /** The other town, first to last, once it has been lived. */ on: { to: string; now: Walls | null; pages: Leaf[] } | null;
}
const MOST = 6;
/** What the record says everything looked like. The first evening is the way it was drawn. */
function seen(town: TownApi, t: number): Walls | null { if (!onRecord(t)) return null; const f = town.fabric?.(t); return f ? wallsOf(f, Object.fromEntries(Object.entries(ROWS).map(([s, n]) => [s, town.street?.(s as SpotId, t, n) ?? []]))) : null; }
function folk(town: TownApi, who: readonly Pid[], t: number): Somebody[] {
  const out: Somebody[] = []; for (const pid of who) { const p = principal(pid), q = town.person(pid); if (out.length >= MOST) break; if (p) { out.push({ pid, first: p.first, last: p.last, pron: p.pron, age: p.age + yearOf(t) }); continue; } if (!q || q.born > t) continue; out.push({ pid, first: q.first, last: q.last, pron: q.pron, age: Math.floor((t - q.born) / YEAR) }); } return out;
}
const kept = new WeakMap<Loom, Map<string, Pages>>();
/** Worked out once for every thread, and again when there is another town to set beside it. */
export function* pagesOf(l: Loom): Generator<Work, Pages, void> {
  const k = l.skein!, { mine, other } = l.towns, id = `${k.place} ${k.key} ${k.t}`, by = kept.get(l) ?? kept.set(l, new Map()).get(l)!, full = id + (l.weft ? ` ${l.weft.to}` : ''), have = by.get(full); if (have) return have;
  const same = new Map<string, Walls>(), of = k.pages.length + (l.weft?.pages.length ?? 0) + 2; let done = 0;
  const look = (town: TownApi, t: number): Walls | null => { const w = seen(town, Math.min(t, town.now)); done++; if (!w) return null; const s = JSON.stringify(w), old = same.get(s); if (old) return old; same.set(s, w); return w; };
  const leaves = function* (town: TownApi, pages: readonly Stitch[]): Generator<Work, Leaf[], void> { const out: Leaf[] = []; for (const p of pages) { out.push({ ...p, walls: look(town, p.t + 1), folk: folk(town, p.who, p.t) }); yield { k: 'work', done, of }; } return out; };
  const old = by.get(id), back = old?.back ?? (yield* leaves(mine, k.pages)), now = old ? old.now : look(mine, k.t); yield { k: 'work', done, of }; const plain: Pages = { id, place: k.place, name: k.name, spot: k.spot, key: k.key, option: k.option, t: k.t, now, back, on: null }; by.set(id, plain);
  if (!l.weft || !other) return plain; const pages = yield* leaves(other, l.weft.pages), whole: Pages = { ...plain, on: { to: l.weft.to, now: look(other, k.t), pages } }; by.set(full, whole); return whole;
}
