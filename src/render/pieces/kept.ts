// What has become of a place. The town keeps a record of every building it has:
// who painted it and when, how it has been looked after, whether anybody is in.
// It arrives here as a few short words, and the same house is built again the
// way those words say. None of it is made up here.
import { ageOf } from '../care.ts';
import { M, type Home, type Kit, type Paint } from '../kit.ts';

export type Use = 'used' | 'empty' | 'boarded' | 'offered' | 'building' | 'gone' | 'never';
/** One place, in short names, because it travels as text. Anything left out is the way it was on the first evening. */
export interface Kept {
  /** What it is being used for, if it is not simply used. */ u?: Use;
  /** How many years of weather there are on it, 0 to 55. */ y?: number;
  /** Nobody's lamp is on. */ d?: 1;
  /** Number of places taken up on the drying rail. */ wash?: number;
  /** Not used, and for how many years. */ z?: number;
  /** The last coat it had, if that was after the first evening, and how many years ago. */ c?: string; f?: number;
  /** What the board over the door says now. */ s?: string;
  /** What is sold there. */ t?: string;
  /** Whose it is, where that shows. */ o?: string;
  /** What has been added: what, how many years ago, whose name is on it or what kind, how many. */ a?: [what: string, years: number, name?: string, n?: number][];
  /** For the works: how many bays are going, and whether there is an evening shift. */ b?: number; n?: 1;
}
const read = new Map<string, Record<string, Kept>>();
/** What an option says about one place. */
export function keptAt(opt: Readonly<Record<string, unknown>> | undefined, id: string): Kept | null {
  const s = opt?.walls; if (typeof s !== 'string' || !s) return null; let all = read.get(s); if (!all) { if (read.size > 60) read.clear(); read.set(s, all = JSON.parse(s) as Record<string, Kept>); } return all[id] ?? null;
}
/** The tins there are on the shelf at the county store, after a summer. */
export const TIN: Record<string, number> = { white: 0xd6d1c3, cream: 0xddcfa8, sky: 0x9cb9c4, sage: 0x90a286, rose: 0xc59283, mustard: 0xcda85a, teal: 0x5a8a88, oxblood: 0x7d3f33, river: 0x35594f };
const parts = (c: number): [number, number, number] => [c >> 16 & 255, c >> 8 & 255, c & 255], put = (r: number, g: number, b: number): number => { const q = (v: number) => Math.max(0, Math.min(255, Math.round(v))); return q(r) << 16 | q(g) << 8 | q(b); };
const apart = (a: number, b: number): number => { const p = parts(a), q = parts(b); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); };
const toward = (a: number, b: number, t: number): number => { const p = parts(a), q = parts(b); return put(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t); };
const COATED = new Set<number>([M.paint, M.wood, M.brick, M.stone, M.corrugated]);
/** Years of weather in the town's count, as years since anybody came with a brush in the picture's. */
export const seenYears = (y: number): number => (y < 10 ? y * .36 : 3.6 + (y - 10) * .33);
/** Nobody has been in there for a good while, or nobody is meant to go in. */
export const left = (h: Kept | null | undefined): boolean => !!h && (h.u === 'empty' || h.u === 'boarded' || h.u === 'offered');

/** Whatever is near one of these colors was meant to be the walls, and goes with them when they are painted. */
type Coat = { base: [number, number, number]; c: number; to: [number, number, number] };
const coated = (h: Kept | null | undefined, base: number): Coat | null => { const tin = h?.c === undefined ? undefined : TIN[h.c]; return tin === undefined ? null : { base: parts(base), c: base, to: parts(toward(tin, 0xb8b2a2, Math.min(1, (h!.f ?? 0) / 14) * .26)) }; };
/** The color a house has been painted since, or the one it had. */
export const coat = (h: Kept | null | undefined, base: number): number => { const c = coated(h, base); return c ? put(...c.to) : base; };
function home(h: Kept | null, coats: readonly Coat[]): Home {
  const out = !!h?.d || left(h), dim = (q: Paint): Paint => { const m = q.m ?? 0; return !out || !q.glow ? q : m === M.glass ? { ...q, c: 0x25333d, glow: 0 } : m === M.lamp ? { ...q, m: M.paint, c: toward(q.c, 0x4a463e, .55), glow: 0 } : { ...q, c: toward(q.c, 0x1c1a18, .42), glow: 0 }; };
  return { dark: out, boarded: h?.u === 'boarded', empty: left(h), sign: h?.s, trade: left(h) ? undefined : h?.t, dim, coat(p: Paint): Paint {
    let q = p; const m = q.m ?? 0;
    if (!q.glow && COATED.has(m)) for (const t of coats) if (apart(q.c, t.c) <= 24) { const c = parts(q.c); q = { ...q, c: put(t.to[0] + c[0] - t.base[0], t.to[1] + c[1] - t.base[1], t.to[2] + c[2] - t.base[2]), ...(m === M.wood && q.v === undefined ? { v: 1 } : {}) }; break; }
    return dim(q); } };
}
/**
 * Build a house the way the town says it is. `base` is the color its walls
 * have in the drawing. When other people live over a shop, `over` is theirs.
 */
export function living(k: Kit, h: Kept | null, base: number, build: (k: Kit) => void, over?: { h: Kept | null; base?: number }): void {
  if (!h && !over?.h) { build(k); return; }
  const before = k.home, coats = [coated(h, base), over ? coated(over.h, over.base ?? base) : null].filter(c => c !== null), at = home(h, coats); if (over) at.upper = home(over.h, coats);
  const y = Math.max(h?.y ?? 0, over?.h?.y ?? 0) || 18; k.home = at; k.worn(ageOf(seenYears(y) + (at.boarded ? 6 : at.empty ? 2.5 : 0)) / 3.3, at.empty ? .22 : .1); build(k); k.home = before; k.worn();
}
