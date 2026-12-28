// A small gunzip, for a browser that has none. A town carried over from a new
// phone still has to open on an old laptop. It is slow and it is careful.
import type { Bytes } from './pack.ts';

const LENGTH = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_MORE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const BACK = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const BACK_MORE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

interface Tree { count: Uint16Array; symbol: Uint16Array }
function tree(lengths: readonly number[]): Tree {
  const count = new Uint16Array(16), next = new Uint16Array(16), symbol = new Uint16Array(lengths.length);
  for (const l of lengths) count[l]++;
  count[0] = 0;
  let room = 1;
  for (let i = 1; i < 16; i++) { room = room * 2 - count[i]; if (room < 0) throw Error('more codes than there is room for'); next[i] = next[i - 1] + count[i - 1]; }
  lengths.forEach((l, s) => { if (l) symbol[next[l]++] = s; });
  return { count, symbol };
}
const FIXED = tree(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), FIXED_BACK = tree(Array<number>(30).fill(5));

/** Ask how much more to accept each time a complete prefix has arrived.
 * A reader may stop before reserving space for any of the following bytes. */
export type Next = (prefix: Bytes) => number;
export class Output {
  private readonly full: number;
  private readonly next?: Next;
  private out = new Uint8Array(0);
  private at = 0;
  constructor(full: number, next?: Next) { this.full = full; this.next = next; if (full) this.more(); }
  private more(): void {
    if (this.at >= this.full) throw Error('longer than it said');
    const end = this.next ? this.next(this.out) : this.full;
    if (!Number.isInteger(end) || end <= this.at || end > this.full) throw Error('bad prefix length');
    const part = new Uint8Array(end); part.set(this.out); this.out = part;
  }
  append(part: Uint8Array): void {
    if (this.at + part.length > this.full) throw Error('longer than it said');
    for (let i = 0; i < part.length;) {
      const n = Math.min(part.length - i, this.out.length - this.at);
      this.out.set(part.subarray(i, i + n), this.at); this.at += n; i += n;
      if (this.at === this.out.length && this.at < this.full) this.more();
    }
  }
  literal(b: number): void {
    if (this.at >= this.full) throw Error('longer than it said');
    this.out[this.at++] = b;
    if (this.at === this.out.length && this.at < this.full) this.more();
  }
  back(distance: number, length: number): void {
    if (distance > this.at || this.at + length > this.full) throw Error('points outside');
    for (let from = this.at - distance; length--;) this.literal(this.out[from++]);
  }
  done(): Bytes {
    if (this.at !== this.full) throw Error('shorter than it said');
    return this.out;
  }
}

/** `full` is how long the answer has to be. Anything else throws. */
export function gunzip(data: Uint8Array, full: number, next?: Next): Bytes {
  if (data.length < 18 || data[0] !== 31 || data[1] !== 139 || data[2] !== 8 || data[3] !== 0) throw Error('not a plain gzip');
  const out = new Output(full, next), last = data.length - 8;
  let at = 10, held = 0, have = 0;
  const bits = (n: number): number => {
    while (have < n) { if (at >= last) throw Error('ran out'); held |= data[at++] << have; have += 8; }
    const v = held & (1 << n) - 1; held >>>= n; have -= n; return v;
  };
  const read = ({ count, symbol }: Tree): number => {
    for (let len = 1, code = 0, first = 0, index = 0; len < 16; len++) {
      code |= bits(1); const n = count[len];
      if (code - n < first) return symbol[index + code - first];
      index += n; first = first + n << 1; code <<= 1;
    }
    throw Error('no such code');
  };
  for (let final = 0; !final;) {
    final = bits(1); const kind = bits(2);
    if (kind === 0) {
      held = have = 0;                                  // the rest of this byte is padding
      const n = data[at] | data[at + 1] << 8; if (at + 4 > last || (n ^ (data[at + 2] | data[at + 3] << 8)) !== 0xffff || at + 4 + n > last) throw Error('a stored part that does not fit');
      out.append(data.subarray(at + 4, at + 4 + n)); at += 4 + n; continue;
    }
    if (kind === 3) throw Error('no such kind');
    let main = FIXED, back = FIXED_BACK;
    if (kind === 2) {
      const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, small = Array<number>(19).fill(0);
      if (a > 286 || b > 30) throw Error('too many codes');
      for (let i = 0; i < c; i++) small[ORDER[i]] = bits(3);
      const t = tree(small), all: number[] = [];
      while (all.length < a + b) {
        const s = read(t); if (s < 16) { all.push(s); continue; }
        if (s === 16 && !all.length) throw Error('nothing to repeat');
        const v = s === 16 ? all[all.length - 1] : 0;
        for (let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); n--;) all.push(v);
      }
      if (all.length > a + b || !all[256]) throw Error('codes that do not add up');
      main = tree(all.slice(0, a)); back = tree(all.slice(a));
    }
    for (let s; (s = read(main)) !== 256;) {
      if (s < 256) { out.literal(s); continue; }
      if (s > 285) throw Error('no such length');
      const n = LENGTH[s - 257] + bits(LENGTH_MORE[s - 257]); const d = read(back); if (d > 29) throw Error('no such distance');
      out.back(BACK[d] + bits(BACK_MORE[d]), n);
    }
  }
  if (at !== last) throw Error('it does not end where it should');
  return out.done();
}
