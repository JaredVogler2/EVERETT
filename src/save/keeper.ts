// The keeper. A town is written beside the last one, read back from the disk, and
// only then becomes the one that will be opened. Whatever happens in between, the
// name still points at something whole.
//
//   freeze   copy the document while the game cannot change it
//   write    body and new blocks, one transaction          ← stop here and the last save opens
//   verify   read it all back and compare checksums        ← or here
//   point    move the name to it, a second transaction     ← from here on the new one opens
//   sweep    let go of what nothing points at
//
// One tab writes. Whichever last loaded or saved holds the pen, and every write
// checks for it in the same transaction. The other tab is told, and keeps its town.
import { LIMITS, type Limits } from './check.ts';
import { Disk, Elsewhere, Gone, nameOf, Newer, Shut, type Store } from './disk.ts';
import { readFile, writeFile } from './file.ts';
import { FORMAT, reaches, STEPS, type Steps } from './forward.ts';
import { build, freeze, leaner, leansOn, open, outline, type Cargo, type Frozen, type House, type Opened, type Row, type Validate } from './generation.ts';
import { candidates, settle, weigh, type Ledger } from './ledger.ts';
import { homePath, named } from './names.ts';
import { sum, sums } from './sum.ts';
import type { Keeper, SaveDoc, Sizes, Trouble } from './types.ts';
import { Refusal, WORDS } from './words.ts';

/** The places where the world may end in the middle of a save. */
export type Point = 'write' | 'written' | 'verified' | 'pointed' | 'swept';
/** Tests only. May wait forever, may change the bytes about to be written, may throw Crash. */
export type Fault = (at: Point, cargo: Cargo) => void | Promise<void>;
/** Thrown by a test to end a save on the spot, as if the tab had gone. */
export class Crash extends Error {}

export interface KeeperOptions {
  /** The directory the game is served from. Read from the page when left out. A worker has to be told. */
  path?: string;
  /** The game's look at its own document, on the way out as well as in. One sentence to refuse it, nothing to accept it. */
  validateGame?: Validate;
  /** The format this build writes and the steps from older ones. FORMAT and STEPS unless a test says otherwise. */
  format?: number;
  steps?: Steps;
  limits?: Partial<Limits>;
  /** Milliseconds to wait for a browser that does not answer. */
  patience?: number;
  /** Tests only. */
  fault?: Fault;
  /** Tests only: somewhere other than IndexedDB. */
  store?: Store;
}
type Saved = Awaited<ReturnType<Keeper['save']>>;
type Listed = Awaited<ReturnType<Keeper['list']>>[number];

const token = (): string => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(36)).join('-');
const troubleOf = (e: unknown): Trouble => e instanceof Shut ? e.trouble : nameOf(e) === 'QuotaExceededError' ? 'full' : 'blocked';
const why = (e: unknown): string => e instanceof Newer ? WORDS.newerHere : e instanceof Refusal ? e.message : WORDS[troubleOf(e) as 'full' | 'private' | 'blocked'];

export function createKeeper(opt: KeeperOptions = {}): Required<Keeper> {
  const path = opt.path ?? homePath(), limits: Limits = { ...LIMITS, ...opt.limits }, patience = opt.patience ?? 4000;
  const house: House = { format: opt.format ?? FORMAT, steps: opt.steps ?? STEPS, limits, validateGame: opt.validateGame };
  const store: Store = opt.store ?? new Disk(named('saves', path), patience, () => told());
  /** Who we are to the disk. A new name with every claim, so that an old answer cannot be taken for a new one. */
  let me = token();
  /** What the browser would not take. Good for as long as this tab is. */
  const held = new Map<string, { f: Frozen; cargo: Cargo }>();
  /** Generations seen whole in this session, by number and checksum because numbers start again in an emptied database. And blocks seen damaged. */
  const sound = new Set<string>(), rotten = new Set<string>();
  const listeners = new Set<() => void>();
  let trouble: Trouble = 'none', pen: 'free' | 'mine' | 'gone' = 'free', shut = false, channel: BroadcastChannel | null = null;

  // One thing at a time, in the order it was asked for. Of several saves waiting in a row, only the last is written.
  interface Waiting { f: Frozen; result: Promise<Saved> }
  let queue: Promise<unknown> = Promise.resolve(), tail: Waiting | null = null;
  const inLine = <T>(job: () => Promise<T>): Promise<T> => { tail = null; const r = queue.then(job); queue = r.catch(() => {}); return r; };

  // ---- the pen ----
  function told(): void {
    if (pen === 'gone') return;
    pen = 'gone'; trouble = 'elsewhere';
    for (const fn of [...listeners]) try { fn(); } catch (e) { console.error(e); }
  }
  /** Has another tab taken the pen while we were not looking? */
  const look = async (): Promise<void> => { const mine = me; if (pen === 'mine' && !(await store.holds(mine).catch(() => true)) && mine === me) told(); };
  const onShow = (): void => { if (document.visibilityState === 'visible') void look(); };
  const listen = (): void => {
    if (channel) return;
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onShow);
    try {
      channel = new BroadcastChannel(named('pen', path)); channel.onmessage = () => void look();
      (channel as { unref?: () => void }).unref?.();                            // in Node, do not keep the process alive
    } catch { /* then we find out when we next write */ }
  };
  const takePen = async (): Promise<void> => {
    if (pen === 'gone') throw new Elsewhere();
    if (pen === 'mine') return;
    listen(); me = token(); await store.claim(me); pen = 'mine';
    try { channel?.postMessage(me); } catch { /* the other tab finds out when it next writes */ }
  };
  /** Before taking the pen, lets a save under way in another tab finish. Only a courtesy: the pen is what keeps two tabs apart. */
  const politely = async <T>(job: () => Promise<T>): Promise<T> => {
    const locks = globalThis.navigator?.locks; let begun = false;
    const go = (): Promise<T> => { begun = true; return job(); };
    if (!locks) return go();
    // Already ours. Show that we are busy if we can, and wait for nobody: a tab that fell asleep with the lock may never wake.
    if (pen === 'mine') try { return await locks.request(named('pen', path), { ifAvailable: true }, go); } catch (e) { if (begun) throw e; return await go(); }
    const late = new AbortController(), timer = setTimeout(() => late.abort(), patience);
    try { return await locks.request(named('pen', path), { signal: late.signal }, () => { clearTimeout(timer); return go(); }); }
    catch (e) { if (begun) throw e; return await go(); } finally { clearTimeout(timer); }
  };

  // ---- writing ----
  /** While this tab could not write, another may have taken the same town further. Then what we hold is only old. */
  const passed = (l: Ledger, slot: string): boolean => {
    const mine = held.get(slot)?.cargo.row, now = l.slots.find(s => s.slot === slot), there = now && l.gens.find(r => r.gen === now.active);
    return !!mine && !!there && there.id === mine.id && there.savedAt > mine.savedAt;
  };
  const at = async (point: Point, cargo: Cargo): Promise<void> => { await opt.fault?.(point, cargo); };
  const mark = (r: { gen: number; sum: string }): string => `${r.gen} ${r.sum}`;
  /** A body that is what its row says it is, or nothing. Asked for twice, because a virus scanner may be sitting on the file. */
  const whole = async (row: Row): Promise<Uint8Array | undefined> => {
    for (const wait of [0, 100]) {
      if (wait) await new Promise(r => setTimeout(r, wait));
      const body = await store.body(row.gen); if (body && await sum(body) === row.sum) { sound.add(mark(row)); return body; }
    }
    sound.delete(mark(row)); return undefined;
  };
  const isSound = async (gen: number, l: Ledger): Promise<boolean> => { const row = l.gens.find(r => r.gen === gen); return !!row && (sound.has(mark(row)) || !!(await whole(row))); };
  const put = async (cargo: Cargo): Promise<number> => {
    await takePen();
    // A test may spoil what goes to the disk. It does not get to spoil what we remember.
    const sent: Cargo = opt.fault ? { row: cargo.row, body: cargo.body.slice(), blocks: new Map([...cargo.blocks].map(([h, b]) => [h, b.slice()])) } : cargo;
    await at('write', sent);
    const { gen, fresh, wrote } = await store.write(me, sent, rotten);
    await at('written', sent);
    const [body, blocks] = await Promise.all([store.body(gen), store.blocks(fresh)]);
    if (!body || blocks.size < fresh.length) throw new Gone();
    const names = await sums([body, ...fresh.map(h => blocks.get(h)!)]);
    if (names[0] !== cargo.row.sum || fresh.some((h, i) => names[i + 1] !== h)) throw new Refusal('readback');
    await at('verified', sent);
    const l = await store.ledger(), now = l.slots.find(s => s.slot === cargo.row.slot);
    if (!l.gens.some(r => r.gen === gen)) throw new Gone();                     // swept away by a tab that took over while we slept
    await store.point(me, gen, settle(l, cargo.row.slot, gen, !!now && await isSound(now.active, l)));
    sound.add(mark({ gen, sum: cargo.row.sum })); for (const h of fresh) rotten.delete(h);
    await at('pointed', sent);
    await tidyUp();                                                             // the town is safe. If the broom is late, it is only late.
    await at('swept', sent);
    return wrote;
  };
  const tidyUp = (): Promise<void> => store.sweep(me, house.format).catch(() => {});
  /** Gets a town onto the disk. When there is no room it gives up the litter first, then the checkpoints, and only then the attempt. */
  const land = async (f: Frozen, cargo: Cargo): Promise<{ wrote: number; lean: boolean }> => {
    for (let gone = 0, full = 0; ;) {
      try { return { wrote: await politely(() => put(cargo)), lean: f.lean }; } catch (e) {
        if (e instanceof Gone) { if (gone++ < 2) continue; throw new Refusal('readback'); }      // emptied under our hands, so start again from what we hold
        if (troubleOf(e) !== 'full') throw e;
        if (!full++) await tidyUp(); else if (!f.lean && f.shelves.length) { f = leaner(f); cargo = await build(f); } else throw e;
      }
    }
  };
  const keep = async (f: Frozen): Promise<Saved> => {
    if (pen === 'gone') return { ok: false, trouble: 'elsewhere', why: WORDS.elsewhere };
    const slot = f.head.slot; let cargo: Cargo, done: { wrote: number; lean: boolean };
    try {
      await open({ doc: f.doc, shelves: [] }, new Map(), house);                // what could not be opened again must not replace what can
      cargo = await build(f);
    } catch (e) { return unfit(e); }
    try { done = await land(f, cargo); } catch (e) {
      if (e instanceof Crash) throw e;
      if (e instanceof Elsewhere) { told(); return { ok: false, trouble: 'elsewhere', why: WORDS.elsewhere }; }
      if (e instanceof Refusal) await tidyUp();                                 // the copy that did not read back
      held.set(slot, { f, cargo }); trouble = troubleOf(e);
      return { ok: false, trouble, why: nameOf(e) === 'TimeoutError' ? WORDS.timedOut : why(e), held: true };
    }
    held.delete(slot); trouble = 'none';
    if (held.size) await store.ledger().then(l => { for (const name of [...held.keys()]) if (passed(l, name)) held.delete(name); }).catch(() => {});
    for (const [name, h] of [...held]) try { await land(h.f, h.cargo); held.delete(name); } catch (e) { if (e instanceof Elsewhere) told(); break; }
    return done.lean ? { ok: true, wrote: done.wrote, note: WORDS.lean } : { ok: true, wrote: done.wrote };
  };
  /** The document itself is at fault. That is ours to fix, so it is said out loud where we will see it. */
  const unfit = (e: unknown): Saved => {
    console.error('A town could not be saved.', e instanceof Refusal ? e.detail : e);
    return { ok: false, trouble, why: e instanceof Refusal && e.kind === 'game' ? e.message : WORDS.unsaveable };
  };

  // ---- reading ----
  const read = async (gen: number, l: Ledger): Promise<Opened> => {
    const row = l.gens.find(r => r.gen === gen);
    if (row && row.format > house.format) throw new Refusal('newer', `format ${row.format}`);
    const body = row && await whole(row);
    if (!body) throw new Refusal('damaged', `generation ${gen}`);
    const o = outline(body, limits), r = await open(o, await store.blocks(leansOn(o).map(([h]) => h)), house);
    for (const h of r.rotten) rotten.add(h);                                    // written afresh if the game makes them again
    return r;
  };
  const entry = (r: Omit<Row, 'gen'>, slot: string, more: Partial<Listed>): Listed => ({ slot, id: r.id, savedAt: r.savedAt, turn: r.turn, reminder: r.reminder, stamp: r.stamp, good: false, ...more });
  /** What `load` would open, without opening it. */
  const glance = async (slot: string, l: Ledger): Promise<Listed> => {
    const rows = candidates(l, slot).map(g => l.gens.find(r => r.gen === g)).filter(r => r !== undefined);
    for (const r of rows) {
      if (r.format > house.format) return entry(r, slot, { why: WORDS.newer });
      if (await isSound(r.gen, l)) return entry(r, slot, reaches(r.format, house.format, house.steps) ? { good: true } : { why: WORDS.older });
    }
    const blank = { slot, id: '', format: 0, savedAt: 0, turn: 0, reminder: { who: '', when: '', did: '', where: '' }, stamp: { format: 0, rules: '', content: '', build: '' }, sum: '', size: 0, whole: 0, refs: [] };
    return entry(rows[0] ?? blank, slot, { why: WORDS.damaged });
  };
  const about = (r: Opened): string => {
    const { who, when } = r.doc.reminder, first = who && when ? `${who}, ${when}.` : who ? `${who}.` : 'A town from this file.';
    return r.from < house.format ? `${first} ${WORDS.forward}` : first;
  };
  const wrap = async (f: Frozen): Promise<Blob> => {
    const file = await writeFile(await build(f));
    if (file.size > limits.file) throw new Refusal('huge');
    const { outline: o, blocks } = await readFile(file, limits), r = await open(o, blocks, house);
    if (r.lost.length) throw new Refusal('unwritten');
    return file;
  };

  return {
    get trouble() { return trouble; },
    open: () => inLine(async () => {
      shut = false; listen();
      if (pen === 'gone') pen = 'free';
      try { await store.probe(); trouble = 'none'; } catch (e) { trouble = troubleOf(e); }
      return trouble;
    }),
    save(doc) {
      if (shut) return Promise.resolve({ ok: false, trouble: 'blocked', why: WORDS.closed });
      let f: Frozen; try { f = freeze(doc, house); } catch (e) { return Promise.resolve(unfit(e)); }
      if (tail && tail.f.head.slot === f.head.slot && tail.f.head.id === f.head.id) { tail.f = f; return tail.result; }
      const mine: Waiting = { f, result: inLine((): Promise<Saved> => { if (tail === mine) tail = null; return keep(mine.f); }) };
      tail = mine;
      return mine.result;
    },
    list: () => inLine(async () => {
      const out: Listed[] = []; let l: Ledger | null = null;
      try { l = await store.ledger(); for (const s of l.slots) if (!held.has(s.slot) || passed(l, s.slot)) out.push(await glance(s.slot, l)); } catch (e) { if (trouble === 'none') trouble = troubleOf(e); }
      for (const [slot, h] of held) if (!l || !passed(l, slot)) out.push(entry(h.cargo.row, slot, { good: true, held: true }));
      return out.sort((a, b) => b.savedAt - a.savedAt);
    }),
    load: slot => inLine(async () => {
      // Whoever opens a town is the one playing it. If the disk is too full even for that, it can still be read.
      if (pen === 'free') try { await politely(takePen); } catch (e) { trouble = troubleOf(e); }
      let l: Ledger | null = null, first: Refusal | null = null, closed: unknown;
      try { l = await store.ledger(); } catch (e) { trouble = troubleOf(e); closed = e; }
      const kept = held.get(slot);
      if (kept && !(l && passed(l, slot))) try { const r = await open(outline(kept.cargo.body, limits), kept.cargo.blocks, house); return { ok: true, doc: { ...r.doc, slot }, recovered: false, note: WORDS.held }; } catch { held.delete(slot); }
      if (!l) return { ok: false, why: why(closed) };
      const list = candidates(l, slot);
      for (const [i, gen] of list.entries()) {
        try {
          const r = await read(gen, l), note = i ? WORDS.earlier : r.lost.length ? WORDS.slower : undefined;
          return { ok: true, doc: { ...r.doc, slot }, recovered: note !== undefined, ...(note && { note }) };
        } catch (e) {
          if (e instanceof Shut || e instanceof DOMException) return { ok: false, why: why(e) };         // the disk is not answering, so the one before would not open either
          const no = e instanceof Refusal ? e : new Refusal('damaged', String(e));
          first ??= no; if (no.kind === 'newer') break;                         // going back in time behind the player's back would be worse
        }
      }
      return { ok: false, why: !list.length ? WORDS.nothing : !first || first.kind === 'odd' ? WORDS.damaged : first.message };
    }),
    remove: slot => inLine(async () => {
      if (pen === 'gone') return;
      held.delete(slot);
      try { await politely(async () => { await takePen(); await store.sweep(me, house.format, slot); }); } catch (e) { if (e instanceof Elsewhere) told(); else trouble = troubleOf(e); }
    }),
    copy: (from, to) => inLine(async () => {
      const kept = held.get(from);
      if (from === to || pen === 'gone') return false;
      if (kept) { held.set(to, { f: { ...kept.f, head: { ...kept.f.head, slot: to } }, cargo: { ...kept.cargo, row: { ...kept.cargo.row, slot: to } } }); return true; }
      try {
        return await politely(async () => {
          await takePen();
          const l = await store.ledger(), now = l.slots.find(s => s.slot === to);
          for (const gen of candidates(l, from)) if (await isSound(gen, l)) { await store.point(me, gen, settle(l, to, gen, !!now && await isSound(now.active, l))); held.delete(to); return true; }
          return false;
        });
      } catch (e) { if (e instanceof Elsewhere) told(); else trouble = troubleOf(e); return false; }
    }),
    sizes: () => inLine(async () => {
      const out: Sizes = { kept: 0, whole: 0, saves: 0, blocks: 0 };
      try { Object.assign(out, weigh(await store.ledger())); } catch { /* nothing on the disk to weigh */ }
      try {
        const box = navigator.storage, { usage, quota } = await box.estimate();
        if (usage !== undefined && quota !== undefined) { out.used = usage; out.room = quota - usage; }
        out.staying = await box.persisted();
      } catch { /* the browser would rather not say */ }
      return out;
    }),
    stay: async () => { try { return await navigator.storage.persist(); } catch { return false; } },
    async exportFile(doc) {
      const f = freeze(doc, house);
      try { return await wrap(f); } catch (e) { if (f.lean || !f.shelves.length) throw e; return wrap(leaner(f)); }     // the story without its checkpoints is still the story
    },
    async importFile(file) {
      try { const { outline: o, blocks } = await readFile(file, limits), r = await open(o, blocks, house); if (r.lost.length) throw new Refusal('odd', `shelves ${r.lost.join()}`); return { ok: true, doc: r.doc, note: about(r) }; }
      catch (e) { return { ok: false, why: e instanceof Refusal ? e.kind === 'newer' ? WORDS.newerFile : e.message : WORDS.odd }; }
    },
    onElsewhere(fn) { listeners.add(fn); if (pen === 'gone') queueMicrotask(fn); },
    close() {
      shut = true; channel?.close(); channel = null; listeners.clear();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onShow);
      void queue.then(() => { if (shut) store.close(); });
    },
  };
}
