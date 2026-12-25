// Development only. Times the keeper on whatever machine opens save.html, and gives
// tools/save-check.mjs something to hold on to. Never part of the game's build.
import { createKeeper, homePath, named, type KeeperOptions, type Point, type SaveDoc, type Trouble } from './save/index.ts';
import { leansOn } from './save/generation.ts';
import { LIMITS } from './save/check.ts';
import { readFile } from './save/file.ts';
import { sum } from './save/sum.ts';
import { pack } from './save/pack.ts';
import * as old from '../test/save/old.ts';

const PLACES = ['Landing', 'Hall', 'Works', 'Yard', 'Rise'];
/** Columns of made-up events. Branches share everything up to `parts`, as real ones do. */
function columns(n: number, branch: number, parts: number): Record<string, Int32Array | Uint16Array | Uint8Array> {
  const t = new Int32Array(n), who = new Uint16Array(n), other = new Uint16Array(n), kind = new Uint8Array(n), money = new Int32Array(n); let s = 12345;
  for (let i = 0; i < n; i++) {
    if (i === parts) s = s ^ Math.imul(branch + 1, 0x9e3779b1) | 1;
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const x = s >>> 0;
    t[i] = (i ? t[i - 1] : 411840) + x % 9; who[i] = x >>> 4 & 2047; other[i] = x >>> 13 & 2047; kind[i] = x >>> 24 & 31; money[i] = (x & 7) === 0 ? x >>> 10 & 0xffff : 0;
  }
  return { t, who, other, kind, money };
}
/** A town at a given turn: about 200 bytes a turn, and `mb` megabytes of checkpoints over `branches` histories. */
export function make(turn: number, { mb = 0, branches = 1, id = 'town-a', slot = 'auto' }: { mb?: number; branches?: number; id?: string; slot?: string } = {}): SaveDoc {
  const each = Math.round(mb * 1048576 / 13 / branches), n = each + turn * 40;
  return {
    stamp: { format: 1, rules: 'r1', content: 'c1', build: 'bench' }, id, slot, savedAt: 1_798_000_000_000 + turn * 60_000, turn,
    reminder: { who: 'Wren', when: 'Friday 14 October, 6:08 pm', did: `Held the gate, turn ${turn}`, where: PLACES[turn % 5] },
    game: { seed: 7, log: Array.from({ length: turn }, (_, i) => ({ t: 411840 + i * 7, k: i % 3 ? 'say' : 'go', to: PLACES[i % 5], note: `“Four minutes,” said Jo. ${i * 7919 % 1000}` })), branches: Array.from({ length: branches }, (_, b) => ({ b, at: b * 3 })) },
    ...(mb ? { shelves: Object.fromEntries(Array.from({ length: branches }, (_, b) => [`branch ${b}`, columns(n, b, Math.floor(each * .9))])) } : {}),
  };
}
/** One line that is the same only if the whole document is. */
export const digest = (doc: unknown): Promise<string> => sum(pack(doc));

const ask = <T>(r: IDBRequest<T>): Promise<T> => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
/** Everything in one of our stores, as an outsider would see it. */
async function peek(store: string, name = named('saves')): Promise<[IDBValidKey, unknown][]> {
  const db = await ask(indexedDB.open(name)); try { const s = db.transaction(store).objectStore(store); const [keys, all] = await Promise.all([ask(s.getAllKeys()), ask(s.getAll())]); return keys.map((k, i) => [k, all[i]]); } finally { db.close(); }
}
/** Changes one stored value behind the keeper's back. */
async function poke(store: string, key: IDBValidKey, change: (v: never) => unknown): Promise<void> {
  const db = await ask(indexedDB.open(named('saves')));
  try {
    const tx = db.transaction(store, 'readwrite'), s = tx.objectStore(store), done = new Promise((yes, no) => { tx.oncomplete = yes; tx.onabort = () => no(tx.error); }), next = change(await ask(s.get(key)) as never);
    if (s.keyPath === null) s.put(next, key); else s.put(next);
    await done;                                              // the browser may be closed the moment this returns
  } finally { db.close(); }
}
/** Lays down a town the way an older build left it: straight into the stores, never through the keeper. Returns its checksum. */
async function plant(file: Blob, format: number): Promise<string> {
  const { outline: o, blocks } = await readFile(file, LIMITS), body = pack({ v: 1, doc: o.doc, shelves: o.shelves }), name = await sum(body), z = old.zero;
  const keeper = createKeeper(); await keeper.open(); keeper.close();
  const db = await ask(indexedDB.open(named('saves'))), tx = db.transaction(['slots', 'gens', 'bodies', 'blocks'], 'readwrite');
  const gen = await ask(tx.objectStore('gens').add({ slot: 'auto', id: z.id, format, savedAt: z.savedAt, turn: z.step, reminder: { who: '', when: z.reminder, did: '', where: '' }, stamp: z.stamp, sum: name, size: body.length, whole: body.length, refs: leansOn(o) }));
  tx.objectStore('bodies').put(body.buffer, gen); for (const [h, b] of blocks) tx.objectStore('blocks').put(b.slice().buffer, h);
  tx.objectStore('slots').put({ slot: 'auto', active: gen, previous: 0, origin: 0 });
  await new Promise(done => { tx.oncomplete = done; }); db.close(); return name;
}

const time = async <T>(job: () => Promise<T>): Promise<[T, number]> => { const t = performance.now(), r = await job(); return [r, performance.now() - t]; };
/** The longest the page could not answer while something ran. This is what a player would feel, wherever in the save it happens. */
async function pause(job: () => Promise<unknown>): Promise<number> {
  const line = new MessageChannel(); let last = performance.now(), worst = 0, on = true;
  const tick = (): void => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; };
  line.port1.onmessage = () => { tick(); if (on) line.port2.postMessage(0); }; line.port2.postMessage(0);
  try { await job(); } finally { tick(); on = false; line.port1.close(); }
  return worst;
}
const median = (l: number[]): number => l.sort((a, b) => a - b)[l.length >> 1];
/** Milliseconds for each thing a player waits for, and for what holds up the next frame. */
export async function measure(mb: number, branches: number): Promise<Record<string, number | string>> {
  const slot = `bench ${mb}`, keeper = createKeeper(); await keeper.open();
  const [, first] = await time(() => keeper.save(make(200, { mb, branches, slot }))), docs = [201, 202, 203, 204, 205].map(t => make(t, { mb, branches, slot })), after: number[] = [], still: number[] = []; let wrote = 0;
  for (const d of docs) still.push(await pause(async () => { const [r, t] = await time(() => keeper.save(d)); after.push(t); if (r.ok) wrote = r.wrote ?? 0; }));
  const [, list] = await time(() => keeper.list()), [, load] = await time(() => keeper.load(slot)), [file, out] = await time(() => keeper.exportFile(docs[4])), [, back] = await time(() => keeper.importFile(file)), size = await keeper.sizes();
  await keeper.remove(slot); keeper.close();
  const ms = (n: number): number => Math.round(n * 10) / 10;
  return { town: `${mb} MB, ${branches} branches`, 'first save': ms(first), 'next save': ms(median(after)), 'longest pause': ms(median(still)), 'wrote KB': Math.round(wrote / 1024), list: ms(list), load: ms(load), export: ms(out), import: ms(back), 'file KB': Math.round(file.size / 1024), 'kept MB': ms(size.kept / 1048576), 'unshared MB': ms(size.whole / 1048576) };
}

/** What the harness drives. */
const bench = {
  createKeeper, homePath, named, make, digest, peek, poke, plant, measure, old, sum,
  /** A keeper that stops at one point of a save and waits there for the lights to go out. */
  stalls: (point: Point, opt: KeeperOptions = {}) => createKeeper({ ...opt, fault: p => { if (p === point) { document.title = `at ${point}`; return new Promise<never>(() => {}); } } }),
};
export type Bench = typeof bench;
Object.assign(globalThis, { bench });

const page = (globalThis as { document?: Document }).document, log = page?.querySelector('#log');       // a worker may borrow `make`, and has no page
if (log && new URLSearchParams(location.search).has('run')) {
  const keeper = createKeeper(), trouble: Trouble = await keeper.open(); log.textContent = `storage: ${trouble}\n`; keeper.close();
  for (const [mb, branches] of [[0, 1], [1, 1], [5, 3], [20, 10]]) { const r = await measure(mb, branches); log.textContent += Object.entries(r).map(([k, v]) => `${k} ${v}`).join(' · ') + '\n'; }
  log.textContent += 'done\n';
}
if (page) page.title = 'ready';
