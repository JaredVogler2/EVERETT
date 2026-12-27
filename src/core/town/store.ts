// Columns that can grow, sheets that are only ever added to, words kept once,
// and a diary of what is due. Everything the town remembers lives in one of
// these, so copying a town is copying a few arrays and pointing at the finished
// pages of its past.
import { MONTH_START } from '../clock.ts';

export type Col = Int32Array | Float64Array | Uint8Array | Int8Array | Uint16Array | Int16Array;
type Maker = new (size: number) => Col;
type Bag = Record<string, unknown>;
/** Columns that came later. They are left out while they are empty, so that a town that never needed one is the same town as before. */
const LATER = new Set(['stay', 'moved', 'cut', 'given', 'course', 'lot', 'came', 'got', 'pair', 'hope', 'lost', 'tWhy', 'tLast', 'free', 'wall', 'fit', 'bVia']);
const blank = (k: string, c: Col): boolean => LATER.has(k) && !(c as Int32Array).some(v => v !== 0);
const columns = (t: object): string[] => Object.keys(t).filter(k => ArrayBuffer.isView((t as Bag)[k]));
export interface PackedTable { n: number; cols: Record<string, Col> }

/** Rows 1..n, side by side. Row 0 stays empty and stands for nobody, nowhere, nothing. */
export class Table {
  n = 0;
  cap: number;
  /** `cap` is at least 1, for row 0. */
  constructor(cap: number) { this.cap = cap; }
  /** The next row. A number is never handed out twice. */
  add(): number { if (this.n + 1 >= this.cap) this.stretch(this.n > 2000 ? this.n + 64 + (this.n >> 2) : (this.n + 64) * 3 >> 1); return ++this.n; }
  private stretch(cap: number): void {
    for (const k of columns(this)) {
      const old = (this as unknown as Bag)[k] as Col, wide = old.length / this.cap, now = new (old.constructor as Maker)(cap * wide);
      now.set(old as never); (this as unknown as Bag)[k] = now;
    }
    this.cap = cap;
  }
  copy(): this {
    const o = new (this.constructor as new (cap: number) => this)(0); o.n = this.n; o.cap = this.cap;
    for (const k of columns(this)) (o as unknown as Bag)[k] = ((this as unknown as Bag)[k] as Col).slice();
    return o;
  }
  pack(): PackedTable {
    const cols: Record<string, Col> = {};
    for (const k of columns(this)) { const c = (this as unknown as Bag)[k] as Col; if (!blank(k, c)) cols[k] = c.slice(0, c.length / this.cap * (this.n + 1)); }
    return { n: this.n, cols };
  }
  fill(p: PackedTable): this {
    const was = this.cap; this.n = p.n; this.cap = p.n + 1;
    for (const k of columns(this)) { const mine = (this as unknown as Bag)[k] as Col, c = p.cols[k] ?? (LATER.has(k) ? new (mine.constructor as Maker)(mine.length / was * this.cap) : undefined); if (!c || c.length % this.cap) throw new RangeError(`This town has no ${k}`); (this as unknown as Bag)[k] = c.slice(); }
    return this;
  }
  /** Every number that counts, in the order the columns were declared. */
  each(see: (name: string, c: Col, count: number) => void): void { for (const k of columns(this)) { const c = (this as unknown as Bag)[k] as Col; if (!blank(k, c)) see(k, c, c.length / this.cap * (this.n + 1)); } }
  get bytes(): number { let b = 0; for (const k of columns(this)) b += ((this as unknown as Bag)[k] as Col).byteLength; return b; }
}

const SHEET = 10, ROWS = 1 << SHEET, REST = ROWS - 1;
/** Rows written once, straight away, and never touched again. Copies share every finished sheet. */
export class Log {
  readonly wide: number;
  n = 0;
  sheets: Int32Array[] = [];
  constructor(wide: number) { this.wide = wide; }
  /** A new row. Fill it in before doing anything else. */
  add(): number { const i = ++this.n; if (i >> SHEET >= this.sheets.length) this.sheets.push(new Int32Array(ROWS * this.wide)); return i; }
  get(i: number, f: number): number { return this.sheets[i >> SHEET][(i & REST) * this.wide + f]; }
  /** The sheet a row is on, and where on it the row starts. For going through a lot of them. */
  sheet(i: number): Int32Array { return this.sheets[i >> SHEET]; }
  start(i: number): number { return (i & REST) * this.wide; }
  set(i: number, f: number, v: number): void { this.sheets[i >> SHEET][(i & REST) * this.wide + f] = v; }
  copy(): Log {
    const o = new Log(this.wide), last = this.sheets.length - 1; o.n = this.n; o.sheets = this.sheets.slice();
    if (last >= 0) o.sheets[last] = this.sheets[last].slice();
    return o;
  }
  pack(): Int32Array { const out = new Int32Array((this.n + 1) * this.wide), size = ROWS * this.wide; this.sheets.forEach((s, i) => out.set(i * size + size <= out.length ? s : s.subarray(0, Math.max(0, out.length - i * size)), i * size)); return out; }
  static open(wide: number, flat: Int32Array): Log {
    const o = new Log(wide), size = ROWS * wide; if (flat.length % wide) throw new RangeError('A torn page');
    o.n = flat.length / wide - 1;
    if (o.n > 0) for (let i = 0; i < flat.length; i += size) { const s = new Int32Array(size); s.set(flat.subarray(i, i + size)); o.sheets.push(s); }
    return o;
  }
  get bytes(): number { return this.sheets.length * ROWS * this.wide * 4; }
}

/** Each phrase kept once and known by a number. */
export class Words {
  list: string[] = [''];
  private at = new Map<string, number>([['', 0]]);
  id(s: string): number { let i = this.at.get(s); if (i === undefined) { i = this.list.length; this.list.push(s); this.at.set(s, i); } return i; }
  copy(): Words { return Words.open(this.list); }
  static open(list: readonly string[]): Words { const o = new Words(); o.list = [...list]; o.at = new Map(o.list.map((s, i) => [s, i])); return o; }
}

const MONTH_OF = new Uint8Array(365); for (let d = 0, m = 0; d < 365; d++) { while (m < 11 && MONTH_START[m + 1] <= d) m++; MONTH_OF[d] = m; }
/** Months since the start of Year 0. */
export const monthNo = (t: number): number => { const d = t / 1440 | 0, y = d / 365 | 0; return y * 12 + MONTH_OF[d - y * 365]; };
const FAR = 4096;

/** What a wake-up says when it is read back. */
export interface Due { t: number; phase: number; what: number; who: number; arg: number; rev: number; key: number; seq: number }
/**
 * What is due, soonest first. This month is kept in strict order: time, then
 * phase, then whose it is, then which was written down first. Later months are
 * only sorted when they come round.
 */
export class Diary {
  cap = 4096;
  /** minute * 16 + phase */
  private when = new Int32Array(this.cap); private key = new Int32Array(this.cap); private seq = new Int32Array(this.cap); private link = new Int32Array(this.cap);
  what = new Uint8Array(this.cap); who = new Int32Array(this.cap); arg = new Int32Array(this.cap); rev = new Int32Array(this.cap);
  private heap = new Int32Array(this.cap); private size = 0;
  private far = new Int32Array(FAR); private month = 0; private free = 0; private used = 0;
  private count = 0; pending = 0; done = 0; deepest = 0;

  constructor(month = 0) { this.month = month; }
  private widen(): void {
    const cap = this.cap * 2;
    for (const k of ['when', 'key', 'seq', 'link', 'who', 'arg', 'rev', 'heap'] as const) { const a = new Int32Array(cap); a.set(this[k]); this[k] = a; }
    const w = new Uint8Array(cap); w.set(this.what); this.what = w; this.cap = cap;
  }
  add(t: number, phase: number, what: number, who: number, arg = 0, rev = 0, key = who): void {
    let i = this.free; if (i) this.free = this.link[i]; else { if (this.used + 2 >= this.cap) this.widen(); i = ++this.used; }
    this.when[i] = t * 16 + phase; this.key[i] = key; this.seq[i] = ++this.count; this.what[i] = what; this.who[i] = who; this.arg[i] = arg; this.rev[i] = rev; this.link[i] = 0;
    this.pending++;
    const m = monthNo(t); if (m > this.month) { this.link[i] = this.far[m]; this.far[m] = i; } else this.rise(i);
  }
  private before(a: number, b: number): boolean { const x = this.when[a] - this.when[b]; if (x) return x < 0; const k = this.key[a] - this.key[b]; return k ? k < 0 : this.seq[a] < this.seq[b]; }
  private rise(i: number): void {
    const h = this.heap; let at = this.size++; if (this.size > this.deepest) this.deepest = this.size;
    while (at > 0) { const up = (at - 1) >> 1, j = h[up]; if (!this.before(i, j)) break; h[at] = j; at = up; }
    h[at] = i;
  }
  /** The next thing due no later than `to`, or 0. */
  next(to: number): number {
    while (!this.size) {
      if (!this.pending || this.month + 1 >= FAR || monthStart(this.month + 1) > to) return 0;
      this.month++; let i = this.far[this.month]; this.far[this.month] = 0;
      while (i) { const n = this.link[i]; this.link[i] = 0; this.rise(i); i = n; }
    }
    const i = this.heap[0]; return Math.floor(this.when[i] / 16) <= to ? i : 0;
  }
  time(i: number): number { return Math.floor(this.when[i] / 16); }
  /** Take the soonest one out. */
  take(): void {
    const h = this.heap, i = h[0], last = h[--this.size], n = this.size; let at = 0;
    if (n) { for (;;) { let c = at * 2 + 1; if (c >= n) break; if (c + 1 < n && this.before(h[c + 1], h[c])) c++; if (!this.before(h[c], last)) break; h[at] = h[c]; at = c; } h[at] = last; }
    this.link[i] = this.free; this.free = i; this.pending--; this.done++;
  }
  copy(): Diary {
    const o = new Diary(this.month); o.cap = this.cap;
    for (const k of ['when', 'key', 'seq', 'link', 'who', 'arg', 'rev', 'heap', 'far'] as const) o[k] = this[k].slice();
    o.what = this.what.slice(); o.size = this.size; o.free = this.free; o.used = this.used; o.count = this.count; o.pending = this.pending; o.done = this.done; o.deepest = this.deepest;
    return o;
  }
  /** Visit pending entries only, without changing their order. */
  each(see: (i: number) => void): void {
    for (let k = 0; k < this.size; k++) see(this.heap[k]);
    for (let m = this.month + 1; m < FAR; m++) for (let i = this.far[m]; i; i = this.link[i]) see(i);
  }
  /** The soonest entry of a kind for somebody that still means something, or 0. */
  find(what: number, who: number, means: (i: number) => boolean): number {
    let best = 0; const see = (i: number): void => { if (this.what[i] === what && this.who[i] === who && means(i) && (!best || this.before(i, best))) best = i; };
    this.each(see); return best;
  }
  /** Everything still to come, in the order it will happen. */
  list(): Due[] {
    const ids: number[] = [...this.heap.subarray(0, this.size)];
    for (let m = this.month + 1; m < FAR; m++) for (let i = this.far[m]; i; i = this.link[i]) ids.push(i);
    ids.sort((a, b) => (this.before(a, b) ? -1 : 1));
    return ids.map(i => ({ t: this.time(i), phase: this.when[i] & 15, what: this.what[i], who: this.who[i], arg: this.arg[i], rev: this.rev[i], key: this.key[i], seq: this.seq[i] }));
  }
  pack(): { month: number; count: number; done: number; deepest: number; rows: Int32Array } {
    const l = this.list(), rows = new Int32Array(l.length * 7);
    l.forEach((d, i) => rows.set([d.t * 16 + d.phase, d.what, d.who, d.arg, d.rev, d.key, d.seq], i * 7));
    return { month: this.month, count: this.count, done: this.done, deepest: this.deepest, rows };
  }
  static open(p: { month: number; count: number; done: number; deepest: number; rows: Int32Array }): Diary {
    const o = new Diary(p.month);
    for (let i = 0; i < p.rows.length; i += 7) { const r = p.rows; o.count = r[i + 6] - 1; o.add(Math.floor(r[i] / 16), r[i] & 15, r[i + 1], r[i + 2], r[i + 3], r[i + 4], r[i + 5]); }
    o.count = p.count; o.done = p.done; o.deepest = p.deepest; return o;
  }
  get bytes(): number { return this.cap * 33 + FAR * 4; }
}
/** The first minute of a month counted from the start of Year 0. */
export const monthStart = (no: number): number => ((no / 12 | 0) * 365 + MONTH_START[no % 12]) * 1440;
