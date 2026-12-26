// Saves belong to the player and stay on the device. Documents are inert data.
export interface Stamp { format: number; rules: string; content: string; build: string }
/** One line shown when a player comes back: who, when, and the last thing they did. */
export interface Reminder { who: string; when: string; did: string; where: string }
export interface SaveDoc {
  stamp: Stamp;
  id: string;
  slot: string;                         // 'auto', 'before', or a name the player typed
  savedAt: number;                      // real clock, only for the list. Never read by the simulation.
  turn: number;                         // rises with every committed boundary
  reminder: Reminder;
  /** The whole game as plain data: seed, command logs, branches, notes. */
  game: unknown;
  /** Optional heavy checkpoints, keyed by name. Typed arrays allowed. Losing one costs time, not history. */
  shelves?: Record<string, unknown>;
}
export type Trouble = 'none' | 'private' | 'full' | 'blocked' | 'elsewhere';
/** What the towns weigh, in bytes. */
export interface Sizes {
  /** On the disk: every document, and each shared block once. */
  kept: number;
  /** What the same saves would take if nothing were shared. */
  whole: number;
  saves: number; blocks: number;
  /** What the browser says about this whole host, other apps included. */
  used?: number; room?: number;
  /** The browser has promised not to clear it on its own. */
  staying?: boolean;
}
export interface Keeper {
  /** Finds out what this browser will allow. Never throws. */
  open(): Promise<Trouble>;
  readonly trouble: Trouble;
  /** Writes a new generation, reads it back, then moves the pointer. */
  save(doc: SaveDoc): Promise<{ ok: true; /** bytes written */ wrote?: number; note?: string } | { ok: false; trouble: Trouble; why: string; /** kept, but only in this tab */ held?: boolean }>;
  list(): Promise<{ slot: string; id: string; savedAt: number; turn: number; reminder: Reminder; stamp: Stamp; good: boolean; /** when it is not good */ why?: string; held?: boolean }[]>;
  load(slot: string): Promise<{ ok: true; doc: SaveDoc; recovered: boolean; note?: string } | { ok: false; why: string }>;
  remove(slot: string): Promise<void>;
  /** Gives a saved town a second name. Costs nothing, since both point at the same bytes. */
  copy?(from: string, to: string): Promise<boolean>;
  sizes?(): Promise<Sizes>;
  /** Asks the browser not to clear this on its own. Firefox shows the player a question, so call it from a tap. */
  stay?(): Promise<boolean>;
  /** A single file the player can carry. Compressed, checksummed, readable by nothing but this game. */
  exportFile(doc: SaveDoc): Promise<Blob>;
  importFile(file: Blob): Promise<{ ok: true; doc: SaveDoc; note: string } | { ok: false; why: string }>;
  /** Another tab took over. */
  onElsewhere(fn: () => void): void;
  close(): void;
}
