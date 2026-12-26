// Every way a building has ever looked, or as many of them as there is room
// for. Two of them can stand on the same spot at once, one on either side of
// the edge. The one the town is showing anyway counts as one of them.
import type { Material } from 'three';
import type { Options } from '../render/pieces/index.ts';
import { take } from '../render/fold.ts';
import { aged, idOf, LAYOUT, type Entry } from './layout.ts';
import type { Part, TownSet } from './set.ts';
import { kept, type Walls } from './walls.ts';

/** One piece, the way it was. */
export interface Row { id: string; entry: Entry; opt: Options; key: string }
export interface Coat { id: string; key: string; part: Part; own: boolean; side: -1 | 0 | 1 | null; last: number; /** Whether it throws a shadow when it is there on its own. */ dark?: boolean }

/** The years in which something about it is drawn differently, whatever the town did. In between it would be the same picture again. */
const ERAS: Record<string, readonly number[]> = { gusHouse: [0, 4, 18], dellHouse: [0, 4, 9, 15], lanternRail: [0, 10], wrenRoom: [0, 10] }, WORKS = [0, 1, 2, 4, 9, 18, 24, 34];
const era = (id: string, y: number): number => (ERAS[id] ?? WORKS).filter(e => e <= y).pop() ?? 0;
const keyOf = (id: string, o: Options): string => JSON.stringify(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, k === 'year' ? era(id, Number(v)) : v]).sort((a, b) => a[0]! < b[0]! ? -1 : 1));

export class Loft {
  private set: TownSet; private have = new Map<string, Coat>(); private coming = new Map<string, Promise<Coat | null>>(); private clock = 0; private sheets = new WeakMap<Walls, Map<number, Map<string, Row>>>(); private plain = new Map<number, Map<string, Row>>(); private mine = new Map<string, Coat & { made: string }>(); /** Put away, but not yet out of the picture. */ private out = new Set<Coat>();
  /** How many to keep that nobody is looking at. */ most = 18;
  constructor(set: TownSet) { this.set = set; }

  /** What everything was made of, by this record, in this year. */
  sheet(w: Walls | null, year: number): Map<string, Row> {
    const by = w ? this.sheets.get(w) ?? this.sheets.set(w, new Map()).get(w)! : this.plain, old = by.get(year); if (old) return old;
    const said = new Map(kept(w)), time = new Map(aged(year, this.set.now.way)), out = new Map<string, Row>(); for (const e of LAYOUT) { const id = idOf(e), y = time.get(id), opt: Options = { ...e.opt, ...said.get(id), ...(y?.year === undefined ? y : { ...y, year: era(id, Number(y.year)) }) }; out.set(id, { id, entry: e, opt, key: keyOf(id, opt) }); } by.set(year, out); return out;
  }
  /** The very one, if it is standing or lying ready. */
  get(r: Row): Coat | null {
    const now = this.set.now_(r.id); if (now) { let m = this.mine.get(r.id); if (!m || m.made !== now.made || m.part !== now.part) { const o = (JSON.parse(now.made) as [Options])[0]; this.mine.set(r.id, m = { id: r.id, key: keyOf(r.id, o), part: now.part, own: true, side: null, last: 0, made: now.made }); } if (m.key === r.key) return m; }
    return this.have.get(`${r.id} ${r.key}`) ?? null;
  }
  /** Not to be thrown out yet. */ keep(c: Coat): void { c.last = this.clock; }
  /** How many are being made. */ get owing(): number { return this.coming.size; }
  /** Have it made, for later. */
  want(r: Row): Promise<Coat | null> {
    const c = this.get(r); if (c) { c.last = this.clock; return Promise.resolve(c); } const k = `${r.id} ${r.key}`, on = this.coming.get(k); if (on) return on;
    const job = this.set.spare(r.entry, r.opt).then(part => { this.coming.delete(k); if (!part) return null; const c: Coat = { id: r.id, key: r.key, part, own: false, side: null, last: this.clock }; if (this.shut) { this.set.scrap(part); return null; } this.have.set(k, c); return c; }); this.coming.set(k, job); return job;
  }
  private shut = false;

  // ---- once a frame
  private shown = new Set<Coat>();
  begin(): void { this.clock++; this.out = this.shown; this.shown = new Set(); }
  /** In the picture, on this side of the edge; null if there is none. Of two in the same place only one throws a shadow. */
  show(c: Coat, side: -1 | 0 | 1 | null, seen: boolean, casts = true): void {
    c.dark ??= c.part.mesh.castShadow; c.part.mesh.castShadow = c.dark && casts;
    if (c.side !== side) { take(c.part.mesh, side); c.side = side; } c.last = this.clock; this.shown.add(c); this.out.delete(c); c.part.mesh.visible = seen && c.part.cut.index.length > 0;
  }
  /** Whatever is no longer in it. */
  end(eye: { distanceTo(v: Part['mid']): number }): void {
    for (const c of this.out) { c.part.mesh.visible = false; if (c.dark !== undefined) c.part.mesh.castShadow = c.dark; if (c.side !== null) { take(c.part.mesh, null); c.side = null; } } this.out.clear();
    for (const c of this.shown) { const f = c.part.mesh.userData.fine as { visible: boolean } | undefined; if (f) f.visible = eye.distanceTo(c.part.mid) < c.part.size + 24; }
    if (this.have.size > this.most) { const old = [...this.have].filter(([, c]) => !this.shown.has(c) && this.clock - c.last > 90).sort((a, b) => a[1].last - b[1].last); for (const [k, c] of old.slice(0, this.have.size - this.most)) { this.set.scrap(c.part); this.have.delete(k); } }
  }
  /** Their lamps, since they are not in the town's own list. */
  lamps(out: Part['lights']): void { for (const c of this.shown) if (c.part.mesh.visible) out.push(...c.part.lights); }
  get all(): Iterable<Coat> { return this.shown; }
  get size(): number { return this.have.size; }
  /** Everything back where it came from. */
  clear(): void { for (const c of this.shown) { if (c.dark !== undefined) c.part.mesh.castShadow = c.dark; if (c.side !== null) { take(c.part.mesh, null); c.side = null; } } for (const c of this.have.values()) this.set.scrap(c.part); this.have.clear(); this.mine.clear(); this.shown.clear(); this.out.clear(); this.plain.clear(); this.coming.clear(); }
  /** Not to be used again. */
  close(): void { this.shut = true; this.clear(); }
}
export type { Material };
