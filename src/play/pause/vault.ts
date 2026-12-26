// The keeper, in the same thread as the town. A town that has lived for thirty
// years is some nine megabytes. Sending that to the page and copying it there
// held up a frame for 24 ms on a fast machine and 75 ms on a slow one, and with
// four histories twice that. Here nobody waits for it: the page asks for the
// town to be kept and hears how it went.
import type { GameDoc, Game, PackedStop } from '../../core/game.ts';
import { createKeeper, fileName, FORMAT, WORDS, type Keeper, type Reminder, type SaveDoc, type Sizes, type Trouble } from '../../save/index.ts';
import type { Store } from '../../save/disk.ts';
import type { Frame, Saved } from '../host.ts';

/** What the page knows about the town and the game does not. */
export interface Label { id: string; turn: number; build: string; reminder: Reminder }
export type KeepAsk =
  /** `path` is where the game is served from. A worker cannot see it. */
  | { do: 'open'; path: string }
  /** The town as it is now. Told how it went when it is safely down, and nobody waits meanwhile. */
  | { do: 'save'; as: Label }
  /** `midway` is the town and the turn that somebody left in the middle of being told about. */
  | { do: 'list' } | { do: 'load'; slot: string; midway?: string } | { do: 'copy'; from: string; to: string } | { do: 'remove'; slot: string } | { do: 'sizes' }
  /** A file to take away: the town as it is now, or one that was kept. */
  | { do: 'file'; as?: Label; slot?: string }
  /** Look at a file. Nothing changes until `take`. */
  | { do: 'bring'; file: Blob } | { do: 'take' }
  /** Answered when another tab takes over. */
  | { do: 'elsewhere' };
export interface Entry { slot: string; id: string; savedAt: number; turn: number; reminder: Reminder; good: boolean; why?: string; held?: boolean }
export type Put = { ok: true; at: number; note?: string } | { ok: false; trouble: Trouble; why: string; held?: boolean };
/** A town that is open again. `short` if the old story no longer fits all the way and it goes on from earlier. */
export type Back = { ok: true; frame: Frame; id: string; turn: number; at: number; reminder: Reminder; note?: string; short?: boolean; /** How things stood before the last thing that was done, and what that was. */ prev?: { frame: Frame; did: string } } | { ok: false; why: string };
export type Offer = { ok: true; id: string; turn: number; at: number; reminder: Reminder; note?: string } | { ok: false; why: string };
export type Took = { ok: true; file: Blob; name: string } | { ok: false; why: string };
export interface Keeps { open: Trouble; save: Put; list: Entry[]; load: Back; copy: boolean; remove: void; sizes: Sizes; file: Took; bring: Offer; take: Back; elsewhere: void }
/** An answer that is still on its way, while the game goes on with other things. */
export class Later { readonly rest: Promise<unknown>; constructor(rest: Promise<unknown>) { this.rest = rest; } }

type Shelves = Record<string, PackedStop>;
/** One turn in one town. */
export const turnOf = (id: string, turn: number): string => `${id} ${turn}`;
/** What the vault may ask of the game. */
export interface Hatch { now: () => Saved; raise: (doc: GameDoc, shelves?: Shelves) => Promise<Game>; seat: (g: Game) => Frame }
/** The scenes have been rewritten since, and somebody's old answers stop fitting part of the way. */
export const EARLIER = 'The game has changed a little since then, so this picks up from somewhat earlier.';
export const STUCK = 'This town did not open, so it was left as it is.';
/** Every answer still fits, and the same answers under other rules may come to something else. */
export const CHANGED = 'The game has changed a little since then, so a few things may have turned out differently.';

const isLoose = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Has it the shape of a game? Whether it can be played shows when it is opened. */
export function validateGame(v: unknown): string | null {
  if (!isLoose(v) || !Number.isSafeInteger(v.seed) || typeof v.here !== 'string' || !Number.isSafeInteger(v.count) || !Array.isArray(v.branches) || !v.branches.length) return WORDS.odd;
  const names = new Set<unknown>(); for (const b of v.branches as unknown[]) { if (!isLoose(b) || typeof b.id !== 'string' || names.has(b.id) || typeof b.name !== 'string' || !Array.isArray(b.log) || !b.log.every(c => isLoose(c) && typeof c.k === 'string' && typeof c.a === 'string')) return WORDS.odd; names.add(b.id); }
  return names.has(v.here) ? null : WORDS.odd;
}

export class Vault {
  /** Tests only: somewhere to keep things that is not a browser. */
  static store: Store | undefined;
  private keeper: Required<Keeper> | null = null; private hatch: Hatch; private standing: (() => void)[] = []; private offer: { doc: SaveDoc; game: Game; note?: string; short?: boolean } | null = null;
  constructor(hatch: Hatch) { this.hatch = hatch; }
  private get k(): Required<Keeper> { if (!this.keeper) throw new Error('Nothing has been opened to keep towns in'); return this.keeper; }

  /** What replaces the game has its turn to itself. Everything else is let go of at once. */
  do(ask: KeepAsk): Later | Promise<Back> {
    switch (ask.do) {
      case 'open': if (!this.keeper) { this.keeper = createKeeper({ path: ask.path, validateGame, store: Vault.store }); this.keeper.onElsewhere(() => { for (const f of this.standing.splice(0)) f(); }); } return new Later(this.keeper.open());
      case 'save': { const doc = this.now(ask.as); return new Later(this.k.save(doc).then((r): Put => r.ok ? { ok: true, at: doc.savedAt, ...(r.note ? { note: r.note } : {}) } : { ok: false, trouble: r.trouble, why: r.why, ...(r.held ? { held: true } : {}) })); }
      case 'list': return new Later(this.k.list());
      case 'load': return this.load(ask.slot, ask.midway);
      case 'copy': return new Later(this.k.copy(ask.from, ask.to));
      case 'remove': return new Later(this.k.remove(ask.slot));
      case 'sizes': return new Later(this.k.sizes());
      case 'file': return new Later(this.file(ask.slot, ask.as && this.now(ask.as)));
      case 'bring': return new Later(this.bring(ask.file));
      case 'take': return this.take();
      case 'elsewhere': return new Later(new Promise<void>(yes => { if (this.k.trouble === 'elsewhere') yes(); else this.standing.push(yes); }));
    }
  }
  private now(as: Label): SaveDoc { const { doc, shelves } = this.hatch.now(); return { stamp: { format: FORMAT, rules: doc.rules, content: doc.content, build: as.build }, id: as.id, slot: 'auto', savedAt: Date.now(), turn: as.turn, reminder: as.reminder, game: doc, shelves: shelves as unknown as Record<string, unknown> }; }

  /** The town, and what somebody has to be told about it. */
  private async raise(d: SaveDoc): Promise<{ game: Game; note?: string; short?: boolean }> { const up = await this.follow(d), was = d.game as GameDoc, now = up.game.save(); return up.short || (was.rules === now.rules && was.content === now.content) ? up : { ...up, note: CHANGED }; }
  /** As far as this version of the game can follow it. Checkpoints are only a short cut, so they go first. */
  private async follow(d: SaveDoc): Promise<{ game: Game; note?: string; short?: boolean }> {
    const g = d.game as GameDoc, shelves = d.shelves as Shelves | undefined;
    try { return { game: await this.hatch.raise(g, shelves) }; } catch (e) { console.warn('This town did not open the usual way.', e); }
    if (shelves && Object.keys(shelves).length) try { return { game: await this.hatch.raise(g), note: WORDS.slower }; } catch { /* then it is the story itself */ }
    // Every answer up to some point still fits, and none after it. Find the point.
    const log = g.branches.find(b => b.id === g.here)!.log, upTo = (n: number): GameDoc => ({ ...g, branches: g.branches.map(b => b.id === g.here ? { ...b, log: log.slice(0, n) } : b) });
    let best: Game | null = null, good = 0, bad = log.length; for (const from of [shelves, undefined]) try { best = await this.hatch.raise(upTo(good), from); break; } catch { /* the checkpoint is no use either */ }
    if (!best) throw new Error(WORDS.odd);
    while (bad - good > 1) { const n = (good + bad) >> 1; try { best = await this.hatch.raise(upTo(n), shelves); good = n; } catch { bad = n; } }
    return { game: best, note: EARLIER, short: true };
  }
  private async load(slot: string, midway?: string): Promise<Back> {
    const r = await this.k.load(slot); if (!r.ok) return r; let up; try { up = await this.raise(r.doc); } catch { return { ok: false, why: STUCK }; }
    const prev = midway === turnOf(r.doc.id, r.doc.turn) && !up.short ? await this.before(r.doc) : undefined; return { ...this.seat(r.doc, up, r.note), ...(prev ? { prev } : {}) };
  }
  /** One answer earlier, only to be looked at. */
  private async before(d: SaveDoc): Promise<{ frame: Frame; did: string } | undefined> {
    const g = d.game as GameDoc, b = g.branches.find(x => x.id === g.here)!, last = b.log.at(-1); if (!last || last.s || (b.from && b.log.length <= b.from.at)) return undefined;
    try { return { frame: this.hatch.seat(await this.hatch.raise({ ...g, branches: g.branches.map(x => x === b ? { ...b, log: b.log.slice(0, -1) } : x) }, d.shelves as Shelves | undefined)), did: last.a }; } catch { return undefined; }
  }
  private seat(d: SaveDoc, up: { game: Game; note?: string; short?: boolean }, note?: string): Back { const said = up.note ?? note; return { ok: true, frame: this.hatch.seat(up.game), id: d.id, turn: d.turn, at: d.savedAt, reminder: d.reminder, ...(said ? { note: said } : {}), ...(up.short ? { short: true } : {}) }; }
  private async file(slot: string | undefined, doc?: SaveDoc): Promise<Took> {
    if (!doc) { const r = await this.k.load(slot ?? 'auto'); if (!r.ok) return r; doc = r.doc; }
    try { return { ok: true, file: await this.k.exportFile(doc), name: fileName(doc) }; } catch (e) { return { ok: false, why: (e as Error).message || WORDS.unwritten }; }
  }
  private async bring(file: Blob): Promise<Offer> {
    this.offer = null; const r = await this.k.importFile(file); if (!r.ok) return r;
    try { const up = await this.raise(r.doc), note = up.note ?? (r.note.endsWith(WORDS.forward) ? WORDS.forward : ''); this.offer = { doc: r.doc, ...up }; return { ok: true, id: r.doc.id, turn: r.doc.turn, at: r.doc.savedAt, reminder: r.doc.reminder, ...(note ? { note } : {}) }; } catch { return { ok: false, why: WORDS.odd }; }
  }
  private async take(): Promise<Back> { const o = this.offer; this.offer = null; return o ? this.seat(o.doc, o) : { ok: false, why: WORDS.nothing }; }
}
