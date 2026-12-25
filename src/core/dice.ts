// Keyed dice. A draw depends on what it is for and never on what was drawn
// before it, so a new conversation leaves next winter's weather alone.

/** One round of a 32-bit mix. */
const mix = (h: number, k: number): number => {
  k = Math.imul(k, 0xcc9e2d51); k = (k << 15) | (k >>> 17); k = Math.imul(k, 0x1b873593);
  h ^= k; h = (h << 13) | (h >>> 19);
  return (Math.imul(h, 5) + 0xe6546b64) | 0;
};
const finish = (h: number): number => {
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
};
const names = new Map<string, number>();
/** A stable number for a word. */
export function word(s: string): number {
  let h = names.get(s);
  if (h === undefined) {
    h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    h >>>= 0;
    if (names.size < 4096) names.set(s, h);
  }
  return h;
}
/** 32 random bits for (seed, process, entity, occasion). */
export function bits(seed: number, process: number | string, a = 0, b = 0, c = 0): number {
  let h = mix(seed | 0, typeof process === 'string' ? word(process) : process | 0);
  h = mix(h, a | 0); h = mix(h, b | 0); h = mix(h, c | 0);
  return finish(h ^ 20);
}
/** An integer in 0..n-1. */
export const roll = (n: number, seed: number, process: number | string, a = 0, b = 0, c = 0): number => Math.floor(bits(seed, process, a, b, c) / 4294967296 * n);
/** One of 0..n-1, for a list that only ever gets longer. One more on the end leaves nearly every other draw where it was. */
export function still(n: number, seed: number, process: number | string, a = 0, b = 0, c = 0): number {
  let wide = 4096; while (wide < n) wide *= 2;
  for (let i = 0; i < 80; i++) { const r = bits(seed, process, a, b, (c + Math.imul(i, 0x9e3779b1)) | 0) & (wide - 1); if (r < n) return r; }
  return roll(n, seed, process, a, b, c);
}
/** True `per` times in `of`. */
export const chance = (per: number, of: number, seed: number, process: number | string, a = 0, b = 0, c = 0): boolean => roll(of, seed, process, a, b, c) < per;
export const between = (lo: number, hi: number, seed: number, process: number | string, a = 0, b = 0, c = 0): number => lo + roll(hi - lo + 1, seed, process, a, b, c);
export const pick = <T>(list: readonly T[], seed: number, process: number | string, a = 0, b = 0, c = 0): T => list[roll(list.length, seed, process, a, b, c)];

/** Order-sensitive running digest for canonical state summaries. */
export class Digest {
  private a = 0x9e3779b9 | 0;
  private b = 0x243f6a88 | 0;
  private n = 0;
  int(v: number): this { this.a = mix(this.a, v | 0); this.b = mix(this.b ^ 0x5bd1e995, (v / 4294967296) | 0); this.b = mix(this.b, (v | 0) ^ this.n); this.n++; return this; }
  text(s: string): this { this.int(s.length); for (let i = 0; i < s.length; i++) this.a = mix(this.a, s.charCodeAt(i)); this.b = mix(this.b, this.a); return this; }
  ints(list: ArrayLike<number>, count = list.length): this { this.int(count); for (let i = 0; i < count; i++) this.int(list[i]); return this; }
  /** Plain data with sorted keys, so insertion order cannot matter. */
  data(v: unknown): this {
    if (v === null || v === undefined) return this.int(-1);
    if (typeof v === 'number') { if (Number.isInteger(v)) return this.int(v); return this.text('f' + v); }
    if (typeof v === 'boolean') return this.int(v ? 2 : 3);
    if (typeof v === 'string') return this.text(v);
    if (Array.isArray(v)) { this.int(v.length); for (const x of v) this.data(x); return this; }
    if (ArrayBuffer.isView(v)) return this.ints(v as unknown as ArrayLike<number>);
    if (v instanceof Map) { const keys = [...v.keys()].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)); this.int(keys.length); for (const k of keys) { this.data(k); this.data(v.get(k)); } return this; }
    if (v instanceof Set) return this.data([...v].sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)));
    const o = v as Record<string, unknown>, keys = Object.keys(o).filter(k => o[k] !== undefined).sort();
    this.int(keys.length); for (const k of keys) { this.text(k); this.data(o[k]); }
    return this;
  }
  done(): string { return finish(this.a ^ this.n).toString(16).padStart(8, '0') + finish(this.b ^ this.n).toString(16).padStart(8, '0'); }
}
