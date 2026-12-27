// IndexedDB. Five stores and nothing clever.
//
//   slots    name → the generations it points at
//   gens     one light row per generation
//   bodies   generation → the document itself, whole, never shared
//   blocks   sha256 → a piece of a shelf, shared by every generation that has it
//   meta     "pen" → the tab that may write
//
// Every write names its writer inside the same transaction. A tab that has lost
// the pen cannot change anything, however late it wakes up and whatever it missed.
import type { Cargo } from './generation.ts';
import { litter, tidy, type Ledger, type Slot } from './ledger.ts';
import type { Trouble } from './types.ts';

/** Raise this only when the stores themselves change shape, and add the change to `lay`. An older build then keeps its hands off. */
export const LAYOUT = 1;
const ALL = ['slots', 'gens', 'bodies', 'blocks', 'meta'];

/** Another tab holds the pen. */
export class Elsewhere extends Error {}
/** Somebody emptied the database between two of our steps. */
export class Gone extends Error {}
/** A newer build has changed the stores. We may look, and must not touch. */
export class Newer extends Error {}
/** It would not open at all. */
export class Shut extends Error {
  readonly trouble: Trouble;
  constructor(cause: unknown) { super(String(cause), { cause }); const n = nameOf(cause); this.trouble = n === 'QuotaExceededError' ? 'full' : n === 'InvalidStateError' ? 'private' : 'blocked'; }
}
export const nameOf = (e: unknown): string => String((e as { name?: unknown } | null)?.name ?? '');

/** What a keeper needs from a place to keep things. Each call is one transaction: it happens or it does not. */
export interface Store {
  /** Opens, and makes one small write to learn the truth before it matters. */
  probe(): Promise<void>;
  ledger(): Promise<Ledger>;
  claim(pen: string): Promise<void>;
  holds(pen: string): Promise<boolean>;
  /** `again` names blocks to write even though they seem to be there. */
  write(pen: string, cargo: Cargo, again: ReadonlySet<string>): Promise<{ gen: number; fresh: string[]; wrote: number }>;
  /** Undefined when it is not there, or when it is there and cannot be read. */
  body(gen: number): Promise<Uint8Array | undefined>;
  /** Those that could be read. */
  blocks(names: readonly string[]): Promise<Map<string, Uint8Array>>;
  point(pen: string, gen: number, slots: readonly Slot[]): Promise<void>;
  /** Clears what nothing points at. `drop` takes a name away first. */
  sweep(pen: string, format: number, drop?: string): Promise<void>;
  close(): void;
}

const ask = <T>(r: IDBRequest<T>): Promise<T> => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
/** One value, or nothing. Chromium keeps large values in files of their own and answers with an error when one is gone. That is one value lost, and not all of them. */
const askFor = (r: IDBRequest<unknown>): Promise<unknown> => new Promise((yes, no) => {
  r.onsuccess = () => yes(r.result);
  r.onerror = e => { if (nameOf(r.error) === 'AbortError') no(r.error); else { e.preventDefault(); yes(undefined); } };
});
/** Browsers have, at times, simply never answered. */
export const hurry = <T>(p: Promise<T>, ms: number): Promise<T> => {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<never>((_, no) => { t = setTimeout(() => no(new DOMException('No answer.', 'TimeoutError')), ms); })]).finally(() => clearTimeout(t));
};
/** A buffer of its own. Storing a view would store everything behind it. */
const own = (b: Uint8Array): ArrayBufferLike => b.byteLength === b.buffer.byteLength ? b.buffer : b.slice().buffer;
const bytes = (v: unknown): Uint8Array | undefined => v instanceof ArrayBuffer ? new Uint8Array(v) : undefined;

function lay(db: IDBDatabase, from: number): void {
  if (from < 1) {
    db.createObjectStore('slots', { keyPath: 'slot' });
    db.createObjectStore('gens', { keyPath: 'gen', autoIncrement: true });
    for (const name of ['bodies', 'blocks', 'meta']) db.createObjectStore(name);
  }
}

async function transact<T>(db: IDBDatabase, stores: string[], mode: 'readonly' | 'readwrite', job: (tx: IDBTransaction) => Promise<T>, timeout: number): Promise<T> {
  const tx = db.transaction(stores, mode, { durability: 'strict' });
  const ended = new Promise<void>((yes, no) => { tx.oncomplete = () => yes(); tx.onabort = () => no(tx.error ?? new DOMException('Dropped.', 'AbortError')); });
  ended.catch(() => {});
  // Reading is over when the last answer is in. After a lost value Chromium drops the whole transaction, but by then there is nothing in it to lose.
  const run = async () => { const out = await job(tx); if (mode === 'readwrite') await ended; return out; };
  // Closing a connection alone lets its queued transactions finish. On a
  // timeout cancel this one while we still have it, before reporting failure.
  try { return await hurry(run(), timeout); }
  catch (e) { const cause = tx.error ?? e; try { tx.abort(); } catch { /* it is already over */ } throw cause; }
}
/** Whoever claimed the pen last may write. In an empty database nobody has, so we do. */
async function hold(tx: IDBTransaction, pen: string): Promise<void> {
  const meta = tx.objectStore('meta'), now: unknown = await ask(meta.get('pen'));
  if (now === undefined) meta.put(pen, 'pen'); else if (now !== pen) throw new Elsewhere();
}

export class Disk implements Store {
  private readonly name: string;
  private readonly patience: number;
  private readonly onNewer: () => void;
  private db: IDBDatabase | null = null;
  private opening: Promise<IDBDatabase> | null = null;
  /** It has been waited for once already. */
  private late = false;
  constructor(name: string, patience: number, onNewer: () => void) { this.name = name; this.patience = patience; this.onNewer = onNewer; }

  private ask(version?: number): Promise<IDBDatabase> {
    return new Promise((yes, no) => {
      const r = indexedDB.open(this.name, version);
      r.onupgradeneeded = e => lay(r.result, e.oldVersion);
      r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error);
    });
  }
  private async unlock(): Promise<IDBDatabase> {
    for (let wait = 20; ; wait *= 2) try { return await this.enter(); } catch (e) {
      // While the browser clears this very database it turns everyone away. That is over in a moment, and it is not a no.
      if (wait > 320 || !['AbortError', 'UnknownError'].includes(nameOf(e))) throw e;
      await new Promise(r => setTimeout(r, wait));
    }
  }
  private async enter(): Promise<IDBDatabase> {
    let db = await this.ask();                           // whatever is there, however new
    if (db.version < LAYOUT) { db.close(); db = await this.ask(LAYOUT); }
    // Someone is deleting the database or changing its layout. Standing in the doorway would only make them wait.
    db.onversionchange = e => { this.leave(db); if (e.newVersion) this.onNewer(); };
    db.onclose = () => this.leave(db);
    return this.db = db;
  }
  private leave(db: IDBDatabase): void { db.close(); if (this.db === db) this.db = null; }
  private async connect(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    this.opening ??= this.unlock().finally(() => { this.opening = null; this.late = false; });     // if it answers late, the next call finds it open
    try { return await hurry(this.opening, this.late ? 50 : this.patience); } catch (e) { this.late = this.opening !== null; throw new Shut(e); }
  }
  private async run<T>(stores: string[], mode: 'readonly' | 'readwrite', job: (tx: IDBTransaction) => Promise<T>): Promise<T> {
    for (let first = true; ; first = false) {
      const db = await this.connect();
      if (mode === 'readwrite' && db.version > LAYOUT) throw new Newer();
      try { return await transact(db, stores, mode, job, this.patience * 4); } catch (e) {
        if (e instanceof Elsewhere || e instanceof Gone || nameOf(e) === 'QuotaExceededError') throw e;
        // The door was closed on us, or something behind it broke. Nothing was written. Knock once more.
        this.leave(db);
        if (!first || nameOf(e) === 'TimeoutError') throw e;
      }
    }
  }

  probe(): Promise<void> { return this.run(['meta'], 'readwrite', async tx => { const meta = tx.objectStore('meta'); await ask(meta.put(new ArrayBuffer(4096), 'probe')); await ask(meta.delete('probe')); }); }
  ledger(): Promise<Ledger> {
    return this.run(['slots', 'gens'], 'readonly', async tx => {
      const gens = tx.objectStore('gens'), [slots, keys] = await Promise.all([ask(tx.objectStore('slots').getAll()), ask(gens.getAllKeys())]);
      return tidy(slots, await Promise.all(keys.map(k => askFor(gens.get(k)))));                  // one by one, so that a lost row is one lost row
    });
  }
  claim(pen: string): Promise<void> { return this.run(['meta'], 'readwrite', async tx => { await ask(tx.objectStore('meta').put(pen, 'pen')); }); }
  holds(pen: string): Promise<boolean> { return this.run(['meta'], 'readonly', async tx => { const now: unknown = await ask(tx.objectStore('meta').get('pen')); return now === undefined || now === pen; }); }
  write(pen: string, cargo: Cargo, again: ReadonlySet<string>): Promise<{ gen: number; fresh: string[]; wrote: number }> {
    return this.run(['meta', 'gens', 'bodies', 'blocks'], 'readwrite', async tx => {
      await hold(tx, pen);
      const blocks = tx.objectStore('blocks'), have = new Set<unknown>(await ask(blocks.getAllKeys())), fresh: string[] = [];
      let wrote = cargo.body.length;
      for (const [h, b] of cargo.blocks) if (!have.has(h) || again.has(h)) { blocks.put(own(b), h); fresh.push(h); wrote += b.length; }
      const gen = await ask(tx.objectStore('gens').add(cargo.row)) as number;
      tx.objectStore('bodies').put(own(cargo.body), gen);
      return { gen, fresh, wrote };
    });
  }
  body(gen: number): Promise<Uint8Array | undefined> { return this.run(['bodies'], 'readonly', async tx => bytes(await askFor(tx.objectStore('bodies').get(gen)))); }
  blocks(names: readonly string[]): Promise<Map<string, Uint8Array>> {
    return this.run(['blocks'], 'readonly', async tx => {
      const store = tx.objectStore('blocks'), got = await Promise.all(names.map(h => askFor(store.get(h)))), out = new Map<string, Uint8Array>();
      names.forEach((h, i) => { const b = bytes(got[i]); if (b) out.set(h, b); });
      return out;
    });
  }
  point(pen: string, gen: number, slots: readonly Slot[]): Promise<void> {
    return this.run(['meta', 'slots', 'gens'], 'readwrite', async tx => {
      await hold(tx, pen);
      if (await ask(tx.objectStore('gens').getKey(gen)) === undefined) throw new Gone();
      for (const s of slots) tx.objectStore('slots').put(s);
    });
  }
  async sweep(pen: string, format: number, drop?: string): Promise<void> {
    // Decided in one transaction and done in the next. Only the pen may write in between, and that is us.
    const l = await this.ledger(), [gens, blocks] = await this.run(['gens', 'blocks'], 'readonly', tx => Promise.all([ask(tx.objectStore('gens').getAllKeys()), ask(tx.objectStore('blocks').getAllKeys())]));
    const waste = litter({ ...l, slots: l.slots.filter(s => s.slot !== drop) }, format, gens as number[], blocks as string[]);
    await this.run(ALL, 'readwrite', async tx => {
      await hold(tx, pen);
      if (drop !== undefined) tx.objectStore('slots').delete(drop);
      for (const n of waste.gens) { tx.objectStore('gens').delete(n); tx.objectStore('bodies').delete(n); }
      for (const h of waste.blocks) tx.objectStore('blocks').delete(h);
    });
  }
  close(): void { if (this.db) this.leave(this.db); }
}
