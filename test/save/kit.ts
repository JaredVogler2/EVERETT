// Things the save tests share. The file writer here is made from the description
// in src/save/file.ts and from Node's own gzip and SHA-256, never from the code
// under test, so that the two have to agree.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { gzipSync } from 'node:zlib';
import type { Cargo } from '../../src/save/generation.ts';
import { Elsewhere, Gone, type Store } from '../../src/save/disk.ts';
import { litter, tidy, type Ledger, type Slot } from '../../src/save/ledger.ts';
import type { SaveDoc } from '../../src/save/types.ts';

export const stamp = (format = 1) => ({ format, rules: 'r1', content: 'c1', build: 'test' });
export const doc = (turn = 1, more: Partial<SaveDoc> = {}): SaveDoc => ({
  stamp: stamp(), id: 'town-a', slot: 'auto', savedAt: 1_790_000_000_000 + turn, turn,
  reminder: { who: 'Wren', when: 'Friday 14 October, 6:08 pm', did: 'Held the gate for Jo', where: 'Landing' },
  game: { seed: 7, log: Array.from({ length: turn }, (_, i) => ({ t: i, k: 'wait' })) }, ...more,
});
/** Deep equality for anything that may be large. If two of those differ, assert prints both and compares them line by line, and that took 13 GB once. */
export const same = (a: unknown, b: unknown, what = 'they differ'): void => assert.ok(isDeepStrictEqual(a, b), what);
/** The sentence somebody was turned away with. */
export const no = (r: { ok: boolean; why?: string }): string | undefined => r.ok ? 'it was let in' : r.why;
/** A promise somebody else will keep. */
export const later = () => { let done!: () => void; const promise = new Promise<void>(r => { done = r; }); return { promise, done }; };
/** A small repeatable source of noise. */
export const noise = (seed: number) => { let s = seed | 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s >>> 0; }; };
/** A year of events as the town might shelve them: columns that share a beginning with every other branch. */
export const events = (seed: number, from: { t: Int32Array; who: Uint16Array; kind: Uint8Array } | null, keep: number, total: number) => {
  const r = noise(seed), t = new Int32Array(total), who = new Uint16Array(total), kind = new Uint8Array(total);
  if (from) { t.set(from.t.subarray(0, keep)); who.set(from.who.subarray(0, keep)); kind.set(from.kind.subarray(0, keep)); }
  for (let i = from ? keep : 0; i < total; i++) { t[i] = (i ? t[i - 1] : 0) + r() % 40; who[i] = r() % 2048; kind[i] = r() % 40; }
  return { t, who, kind };
};

// ---- a writer that owes nothing to the reader ----
const u32 = (...n: number[]) => { const b = new Uint8Array(4 * n.length), v = new DataView(b.buffer); n.forEach((x, i) => v.setUint32(4 * i, x, true)); return b; };
export const join = (...parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
export const utf8 = (s: string) => new Uint8Array(new TextEncoder().encode(s));
export const sha = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
export const flat = (json: unknown, runs: Uint8Array[] = [], lengths = runs.map(r => r.length)) => { const j = typeof json === 'string' ? utf8(json) : json instanceof Uint8Array ? json : utf8(JSON.stringify(json)); return join(u32(lengths.length, j.length, ...lengths), j, ...runs); };
export const body = (inner: Uint8Array, shelves: unknown = [], more: object = {}) => flat({ v: 1, doc: { $: ['Uint8Array', 0] }, shelves, ...more }, [inner]);
export interface Forged { zip?: boolean; wrapping?: number; flag?: number; stored?: number; full?: number; magic?: number[]; badSum?: boolean; after?: Uint8Array; raw?: Uint8Array }
export const seal = (content: Uint8Array, f: Forged = {}): Uint8Array => {
  const rest = f.raw ?? (f.zip === false ? content : new Uint8Array(gzipSync(content))), head = new Uint8Array(32), v = new DataView(head.buffer);
  head.set(f.magic ?? [0x89, 0x45, 0x56, 0x52, 0x54, 0x0d, 0x0a, 0x1a]); v.setUint16(8, f.wrapping ?? 1, true); v.setUint16(10, f.flag ?? (f.zip === false ? 0 : 1), true);
  v.setUint32(12, f.stored ?? rest.length, true); v.setUint32(16, f.full ?? content.length, true);
  const mark = createHash('sha256').update(head).update(rest).digest(); if (f.badSum) mark[0] ^= 1;
  return join(head, new Uint8Array(mark), rest, f.after ?? new Uint8Array(0));
};
export const forge = (inner: unknown, f: Forged = {}, shelves: unknown = [], blocks: Uint8Array[] = []): Uint8Array => { const b = body(inner instanceof Uint8Array ? inner : flat(inner), shelves); return seal(join(u32(b.length), b, ...blocks), f); };
export const blob = (b: Uint8Array): Blob => new Blob([b as Uint8Array<ArrayBuffer>]);

// ---- somewhere to keep things that is not a browser ----
/** Behaves as the disk promises to: every call happens or does not. Share one between keepers and they are tabs. */
export class Drawer implements Store {
  slots = new Map<string, Slot>(); gens = new Map<number, Cargo['row'] & { gen: number }>(); bodies = new Map<number, Uint8Array>(); chunks = new Map<string, Uint8Array>();
  pen: string | undefined; next = 1; room = Infinity; broken = false; writes = 0;
  /** Bodies and rows that are there and cannot be read, as when a file under the browser's database is gone. */
  lost = new Set<string>();
  private books(): Ledger { return tidy([...this.slots.values()], [...this.gens.values()].filter(r => !this.lost.has(`row ${r.gen}`))); }
  private hold(pen: string) { if (this.broken) throw Error('no disk'); if (this.pen === undefined) this.pen = pen; else if (this.pen !== pen) throw new Elsewhere(); }
  used() { let n = 0; for (const b of [...this.bodies.values(), ...this.chunks.values()]) n += b.length; return n; }
  async probe() { if (this.broken) throw Error('no disk'); }
  async ledger() { if (this.broken) throw Error('no disk'); return structuredClone(this.books()); }
  async claim(pen: string) { if (this.broken) throw Error('no disk'); this.pen = pen; }
  async holds(pen: string) { return this.pen === undefined || this.pen === pen; }
  async write(pen: string, cargo: Cargo, again: ReadonlySet<string>) {
    this.hold(pen);
    const fresh = [...cargo.blocks].filter(([h]) => !this.chunks.has(h) || again.has(h)), wrote = fresh.reduce((n, [, b]) => n + b.length, cargo.body.length);
    if (this.used() + wrote > this.room) throw new DOMException('full', 'QuotaExceededError');
    const gen = this.next++; this.writes++;
    for (const [h, b] of fresh) this.chunks.set(h, b.slice());
    this.gens.set(gen, { ...structuredClone(cargo.row), gen }); this.bodies.set(gen, cargo.body.slice());
    return { gen, fresh: fresh.map(([h]) => h), wrote };
  }
  async body(gen: number) { return this.lost.has(`body ${gen}`) ? undefined : this.bodies.get(gen)?.slice(); }
  async blocks(names: readonly string[]) { return new Map(names.filter(h => this.chunks.has(h)).map(h => [h, this.chunks.get(h)!.slice()])); }
  async point(pen: string, gen: number, slots: readonly Slot[]) { this.hold(pen); if (!this.gens.has(gen)) throw new Gone(); for (const s of slots) this.slots.set(s.slot, { ...s }); }
  async sweep(pen: string, format: number, drop?: string) {
    this.hold(pen); if (drop !== undefined) this.slots.delete(drop);
    const waste = litter(this.books(), format, this.gens.keys(), this.chunks.keys());
    for (const g of waste.gens) { this.gens.delete(g); this.bodies.delete(g); } for (const h of waste.blocks) this.chunks.delete(h);
  }
  /** Everything lost at once, as when a player clears the site's data. */
  empty() { this.slots.clear(); this.gens.clear(); this.bodies.clear(); this.chunks.clear(); this.pen = undefined; this.next = 1; }
  close() {}
}
