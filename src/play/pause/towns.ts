// The town on the page's side: which one this is, when it was last put away,
// and how to go to another without losing this one. The keeping itself happens
// next to the game, in vault.ts. Nothing here ever holds a whole town.
import type { Act } from '../../core/scene.ts';
import { named } from '../../save/names.ts';
import { homePath, WORDS, type Reminder, type Sizes, type Trouble } from '../../save/index.ts';
import type { App } from '../app.ts';
import type { Frame } from '../host.ts';
import { ago, reminderOf } from './say.ts';
import { turnOf, type Back, type Entry, type KeepAsk, type Keeps, type Label, type Offer, type Put, type Took } from './vault.ts';

const token = (): string => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('-');
/** Which build wrote it. Only there to be read by somebody looking into a broken file. */
const BUILD = import.meta.url.replace(/^.*\/|[?#].*$/g, '').slice(0, 80) || 'dev';
const OLDER = 'An older town';
export const ASIDE = 'The town you were in could not be put aside, so nothing was changed.';
/** The names that are ours. Anything a player types begins with a capital, so the two never meet. */
export const isCopy = (slot: string): boolean => slot !== 'auto' && slot !== 'before';
export const copyName = (slot: string): string => slot === 'before' ? 'The town before this one' : /^before \d+$/.test(slot) ? OLDER : slot;

export class Towns {
  private app: App; id = ''; private turn = 0; private last: Record<string, Reminder> = {}; private here = '';
  trouble: Trouble = 'none';
  /** When it was last known to be safe, by the clock on the wall. */
  at = 0;
  /** What the keeper said when it could not be kept, or when it opened with something missing. */
  why = '';
  /** The last trouble that somebody was told about. */
  private known = '';
  /** A town that is only being looked at, for a test or a picture. Nobody's own town is read or written. */
  readonly idle: boolean;
  onkept: () => void = () => {}; ontrouble: (why: string) => void = () => {}; onelsewhere: () => void = () => {};
  constructor(app: App, idle: boolean) {
    this.app = app; this.idle = idle; const before = app.onframe; app.onframe = (f, a) => { before(f, a); this.heard(f, a); };
    // Whatever is still waiting its turn goes now. The page may not get another chance.
    const now = () => { if (this.dirty) this.put(); this.mark(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) now(); }); addEventListener('pagehide', now);
  }
  private keep<K extends KeepAsk>(ask: K): Promise<Keeps[K['do']]> { return this.app.link.ask({ k: 'keep', ask }) as Promise<Keeps[K['do']]>; }

  // ---- opening
  async open(): Promise<Trouble> { if (this.idle) return 'none'; this.trouble = await this.keep({ do: 'open', path: homePath() }); if (this.trouble !== 'none') this.why = this.known = WORDS[this.trouble]; this.taken = false; this.stand(); return this.trouble; }
  private standing = false; taken = false;
  /** Asks once, and is answered when another tab takes over. */
  private stand() { if (this.standing) return; this.standing = true; void this.keep({ do: 'elsewhere' }).then(() => { this.standing = false; this.taken = true; this.dirty = false; this.play(false); this.trouble = 'elsewhere'; this.why = WORDS.elsewhere; this.onelsewhere(); }, () => { this.standing = false; }); }
  async list(): Promise<Entry[]> { return this.idle ? [] : this.keep({ do: 'list' }); }
  /** A town that was put away is the one being played from here on. */
  private seat(r: Back): Back { if (r.ok) { this.id = r.id; this.turn = r.turn; this.at = r.at; this.why = r.note ?? ''; this.here = r.frame.here; this.last = { [r.frame.here]: r.reminder }; this.dirty = false; this.safe = turnOf(r.id, r.turn); this.guard(); } return r; }
  /** Back into the town as it was left. */
  async resume(): Promise<Back> { const r = this.seat(await this.keep({ do: 'load', slot: 'auto', midway: this.marked() })); if (r.ok && r.short) { await this.spare('auto', 'As it was'); } return r; }
  /** A town nobody has been in. It is kept from the first thing somebody does in it. */
  async fresh(seed: number): Promise<Frame> { const f = await this.app.link.ask({ k: 'start', seed }); this.id = token(); this.turn = 0; this.at = 0; if (this.trouble === 'none') this.why = ''; this.here = f.here; this.last = {}; this.dirty = false; this.safe = turnOf(this.id, 0); this.guard(); return f; }

  /** Somebody may leave while the town is still telling them what came of what they did. Then it tells them again. */
  private mark() { if (this.idle || this.taken || !this.id) return; try { const k = named('midway'); if (this.app.drawn && this.app.performer.playing && this.at && !this.app.frame?.desk) localStorage.setItem(k, turnOf(this.id, this.turn)); else localStorage.removeItem(k); } catch { /* then they come back to the question */ } }
  private marked(): string | undefined { try { return localStorage.getItem(named('midway')) ?? undefined; } catch { return undefined; } }

  /** The last turn that is somewhere besides this tab: on the disk, or in a file that was taken along. */
  private safe = ''; private guarding = false; private hold = (e: BeforeUnloadEvent) => { e.preventDefault(); };
  /** If closing the tab now would be the end of the town, the browser asks first. Not otherwise. */
  private guard() { const on = !this.idle && !this.taken && this.trouble !== 'none' && turnOf(this.id, this.turn) !== this.safe; if (on === this.guarding) return; this.guarding = on; if (on) window.addEventListener('beforeunload', this.hold); else window.removeEventListener('beforeunload', this.hold); }

  // ---- keeping
  private noted = 0; private dirty = false; private warned = false; private took = 0; private going: Promise<Put> | null = null; private timer: ReturnType<typeof setTimeout> | undefined;
  private get label(): Label { return { id: this.id, turn: this.turn, build: BUILD, reminder: this.last[this.here] ?? reminderOf(this.app.frame!, null) }; }
  /** Every answer is kept. One that matters is kept at once, and the small ones wait for a town so heavy that keeping it is work. */
  private heard(f: Frame, act: Act | null) {
    // Nothing done at the table is in anybody's history, but what was found out there is worth keeping.
    const news = (f.noted ?? 0) !== this.noted; this.noted = f.noted ?? 0; if (f.desk) { if (news) this.touch(); return; } const moved = f.here !== this.here; if (act || !this.last[f.here]) this.last[f.here] = reminderOf(f, act); this.here = f.here; if (!act && (!moved || !f.length)) return;
    this.turn++; this.dirty = true; if (this.took < 80 || act?.weigh || f.view.beats.some(b => b.b === 'cut')) this.put(); else this.timer ??= setTimeout(() => this.put(), Math.min(8000, this.took * 12));
  }
  /** Something about the town changed that nobody in it would notice, such as the name of a history. */
  touch() { if (!this.at) return; this.turn++; this.put(); }
  private put(): Promise<Put> | null {
    clearTimeout(this.timer); this.timer = undefined; if (this.idle || !this.id || this.taken) return null; this.dirty = false; const id = this.id, turn = this.turn, t = performance.now(), mine = this.keep({ do: 'save', as: this.label }); this.going = mine;
    void mine.then(r => {
      this.took = performance.now() - t; if (this.going === mine) this.going = null; if (id !== this.id) return;
      if (r.ok) { this.at = r.at; this.trouble = 'none'; this.why = r.note ?? ''; this.known = ''; this.warned = false; this.safe = turnOf(id, turn); }
      // Said when it is news. What was already said at the door is said once more, when there has come to be something to lose.
      else { this.trouble = r.trouble; const news = this.known !== r.why; this.why = this.known = r.why; if (r.trouble !== 'elsewhere' && (news || (!this.warned && this.turn > 15))) { this.warned = true; this.ontrouble(r.why); } } this.guard(); this.onkept();
    }, () => { if (this.going === mine) this.going = null; }); return mine;
  }
  /** Everything done so far is down before anything else happens. */
  private async settled() { if (this.dirty) this.put(); await this.going?.catch(() => {}); }
  /** How things stand, in one line. */
  status(): string {
    if (this.idle) return 'This town is only being looked at, so it is not being kept.'; if (this.trouble !== 'none' && this.why) return this.why;
    return this.at ? `Kept ${ago(this.at, Date.now())} on this device.${this.why ? ' ' + this.why : ''}` : 'It will be kept on this device from the first thing you do.';
  }

  /** Is that the very town we are in, as it was last kept? */
  same(e: Entry): boolean { return e.id === this.id && e.turn === this.turn; }

  // ---- going to another
  /** A name nobody has yet: "Friday", "Friday 2". */
  private async free(name: string): Promise<string> { const taken = new Set((await this.list()).map(e => e.slot)); for (let n = 1; ; n++) { const s = n > 1 ? `${name} ${n}` : name; if (!taken.has(s)) return s; } }
  private async spare(from: string, name: string): Promise<string> { const to = await this.free(name); return await this.keep({ do: 'copy', from, to }) ? to : ''; }
  /** The town on the disk makes room and becomes the one before. Whatever was there gets a name of its own, since it may be the last of it. */
  async aside(): Promise<string> {
    const l = await this.list(), now = l.find(e => e.slot === 'auto'), was = l.find(e => e.slot === 'before'); if (!now) return ''; let kept = '';
    if (was?.good && !(was.id === now.id && was.turn === now.turn && was.savedAt === now.savedAt)) { kept = await this.spare('before', OLDER); if (!kept) throw new Error(ASIDE); }
    if (now.good && !await this.keep({ do: 'copy', from: 'auto', to: 'before' })) throw new Error(ASIDE); return kept;
  }
  /** Go to a town that was put away. This one becomes the town before. */
  async go(slot: string): Promise<Back> {
    await this.settled(); let r = await this.keep({ do: 'load', slot }); if (!r.ok) return r; let kept: string; try { kept = await this.aside(); } catch (e) { const back = await this.keep({ do: 'load', slot: 'auto' }); this.seat(back); return { ok: false, why: (e as Error).message }; }
    // It was only moved out of the way, and is the one being played now. Unless not all of it opened: then that is the only place where the rest still is.
    r = this.seat(r); await this.put(); if (slot === 'before' && kept && this.trouble === 'none' && r.ok && !r.short) await this.keep({ do: 'remove', slot: kept }); return r;
  }
  /** Somewhere new. The town that was here is the one before. */
  async leave(seed: number): Promise<Frame> { await this.settled(); await this.aside(); return this.fresh(seed); }
  /** Under a name somebody gave it. Two of the same name are "Friday" and "Friday 2". */
  async copy(name: string): Promise<string> { await this.settled(); const s = name.trim().replace(/\s+/g, ' ').slice(0, 60); return this.spare('auto', s ? s.charAt(0).toUpperCase() + s.slice(1) : 'A copy'); }
  letGo(slot: string): Promise<void> { return this.keep({ do: 'remove', slot }); }
  async file(slot?: string): Promise<Took> { const turn = turnOf(this.id, this.turn), r = await this.keep(slot ? { do: 'file', slot } : { do: 'file', as: this.label }); if (r.ok && !slot) { this.safe = turn; this.guard(); } return r; }
  look(file: Blob): Promise<Offer> { return this.keep({ do: 'bring', file }); }
  /** Yes, that one. */
  async take(): Promise<Back> { await this.settled(); try { await this.aside(); } catch (e) { return { ok: false, why: (e as Error).message }; } const r = this.seat(await this.keep({ do: 'take' })); if (r.ok) await this.put(); return r; }

  // ---- how long it stays
  sizes(): Promise<Sizes> { return this.keep({ do: 'sizes' }); }
  /** Ask the browser not to clear it away on its own. Has to come from a tap, and Firefox puts a question to the player. */
  async stay(): Promise<boolean> { try { return await navigator.storage.persist(); } catch { return false; } }

  // ---- other tabs
  private release: (() => void) | null = null;
  /** A tab that somebody is playing in holds on to a name. It is let go of when the town goes elsewhere, and by the browser when the tab is closed. */
  play(on: boolean) { if (this.idle || on === !!this.release) return; if (!on) { this.release!(); this.release = null; return; } const held = new Promise<void>(done => { this.release = done; }); try { void navigator.locks.request(named('playing'), { mode: 'shared' }, () => held).catch(() => {}); } catch { /* then the other tab finds out when it goes in */ } }
  /** Is somebody playing in another tab right now? */
  async busy(): Promise<boolean> { try { return !!(await navigator.locks.query()).held?.some(l => l.name === named('playing')); } catch { return false; } }
}
export const seed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] % 2147483646 + 1;
