// Which generation a name points at, and what has to stay when that changes.
// Pure bookkeeping, so that every awkward case can be tried without a browser.
import { isLoose, reminder, stamp } from './check.ts';
import type { Block, Row } from './generation.ts';

/** One name in the list. The numbers are generations, and 0 is none. */
export interface Slot {
  slot: string;
  active: number;
  /** The good one before it. */
  previous: number;
  /** The last one written before the format changed. Kept for as long as the name is. */
  origin: number;
}
export interface Ledger { slots: Slot[]; gens: Row[] }

/** Rows as they come off the disk, which may be older, newer or stranger than we are. Anything unusable is passed over. */
export function tidy(slots: readonly unknown[], gens: readonly unknown[]): Ledger {
  const count = (v: unknown): number => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
  const out: Ledger = { slots: [], gens: [] };
  for (const s of slots) if (isLoose(s) && typeof s.slot === 'string') out.slots.push({ slot: s.slot, active: count(s.active), previous: count(s.previous), origin: count(s.origin) });
  for (const r of gens) {
    if (!isLoose(r) || !count(r.gen) || typeof r.slot !== 'string' || typeof r.format !== 'number' || typeof r.sum !== 'string' || !Array.isArray(r.refs)) continue;
    let from = { format: r.format, rules: '', content: '', build: '' }; try { from = stamp(r.stamp); } catch { /* listed without it */ }
    const refs = r.refs.filter((b: unknown): b is Block => Array.isArray(b) && typeof b[0] === 'string' && typeof b[1] === 'number');
    out.gens.push({ gen: count(r.gen), slot: r.slot, id: String(r.id ?? ''), format: r.format, savedAt: count(r.savedAt), turn: count(r.turn), reminder: reminder(r.reminder), stamp: from, sum: r.sum, size: count(r.size), whole: count(r.whole), refs });
  }
  return out;
}

const row = (l: Ledger, gen: number): Row | undefined => l.gens.find(r => r.gen === gen);

/** "before", then "before 2" and so on. A name is free if nothing is there, or if what is there may be let go. */
function shelter(l: Ledger, format: number, mayLetGo: boolean): string {
  for (let n = 1; ; n++) {
    const name = n === 1 ? 'before' : `before ${n}`, there = l.slots.find(s => s.slot === name);
    if (!there || (mayLetGo && (row(l, there.active)?.format ?? 0) <= format)) return name;
  }
}

/**
 * The names to rewrite so that `slot` points at generation `gen`.
 * `sound` says whether what it points at now has been seen to be whole.
 *
 * The one before stays reachable. A save from a newer version is never replaced. It moves to a name of its own.
 * And when a different town moves into a name, the town that lived there is kept as "before".
 */
export function settle(l: Ledger, slot: string, gen: number, sound: boolean): Slot[] {
  const now = l.slots.find(s => s.slot === slot), old = now && row(l, now.active), next = row(l, gen)!;
  const mine: Slot = { slot, active: gen, previous: 0, origin: 0 };
  if (!now) return [mine];
  if (old && old.format > next.format) return [mine, { ...now, slot: shelter(l, next.format, false) }];
  mine.previous = old && sound ? now.active : now.previous;
  if (mine.previous === gen) mine.previous = now.previous === gen ? 0 : now.previous;
  mine.origin = old && old.format < next.format ? now.active : now.origin;
  if (!old || old.id === next.id || slot === 'before') return [mine];
  const kept = l.slots.find(s => s.slot === 'before'), there = kept && row(l, kept.active);
  // Already there, and no older by either count. A turn alone would not do, since it may fall when a player walks into another branch.
  if (there && there.id === old.id && there.turn >= old.turn && there.savedAt >= old.savedAt && there.format <= next.format) return [mine];
  return [mine, { ...now, active: mine.previous || now.active, slot: shelter(l, next.format, true) }];
}

/** Every generation a slot could be read from, best first. */
export function candidates(l: Ledger, slot: string): number[] {
  const now = l.slots.find(s => s.slot === slot); if (!now) return [];
  const pointed = new Set(l.slots.flatMap(s => [s.active, s.previous, s.origin]));
  // Written whole and never pointed at. Better than nothing, and only used when there is nothing else.
  const strays = l.gens.filter(r => r.slot === slot && !pointed.has(r.gen)).map(r => r.gen).sort((a, b) => b - a);
  return [...new Set([now.active, now.previous, now.origin, ...strays])].filter(g => g > 0);
}

/**
 * What nothing points at any more, out of everything that is there. Anything written by a newer version is left alone,
 * since we cannot know what it is for. A generation whose row cannot be read is of no use to anyone, and goes once nothing points at it.
 */
export function litter(l: Ledger, format: number, gens: Iterable<number>, blocks: Iterable<string>): { gens: number[]; blocks: string[] } {
  const pointed = new Set(l.slots.flatMap(s => [s.active, s.previous, s.origin])), newer = new Set(l.gens.filter(r => r.format > format).map(r => r.gen));
  const stays = (gen: number): boolean => pointed.has(gen) || newer.has(gen);
  const used = new Set(l.gens.filter(r => stays(r.gen)).flatMap(r => r.refs.map(([h]) => h)));
  return { gens: [...gens].filter(g => !stays(g)), blocks: [...blocks].filter(h => !used.has(h)) };
}

/** Bytes on the disk, and what they would be if every save kept its own copy of everything. */
export function weigh(l: Ledger): { kept: number; whole: number; saves: number; blocks: number } {
  const blocks = new Map<string, number>(l.gens.flatMap(r => r.refs.map(([h, n]): Block => [h, n])));
  const sum = (list: Iterable<number>): number => { let n = 0; for (const x of list) n += x; return n; };
  return { kept: sum(l.gens.map(r => r.size)) + sum(blocks.values()), whole: sum(l.gens.map(r => r.whole)), saves: l.gens.length, blocks: blocks.size };
}
