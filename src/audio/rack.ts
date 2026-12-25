// Finished one-shots, kept where they can be reached. A bell cannot wait to be
// cast while somebody has their hand on the rope.
import { pressing, weight } from './bank.ts';
import { CUES, nameOf, usual, type Take } from './cues.ts';
import type { Foundry, Order, Rank } from './foundry.ts';
import type { Cue } from './types.ts';

interface Slot { buffer: AudioBuffer | null; order: Order | null; waiting: ((b: AudioBuffer) => void)[] }
/** Bytes kept before the least used are thrown out. */
const ROOM = 48e6;
export const take = (cue: Cue, n: number, more: Partial<Take> = {}): Take => ({ cue, take: n, ground: 'plank', gentle: false, crowd: 1, second: false, ...more });
/** What is made first, while the page is still finding its feet. The family, and whatever the first evening will want. */
const FIRST: readonly Cue[] = ['bell', 'soft', 'knock', 'switch', 'peck', 'wrenchRail', 'pianoNote', 'gangway', 'radioIn', 'radioOut', 'drumRim', 'coupling', 'winding', 'token', 'tokenPass', 'spoons', 'tick', 'drum', 'tuningFork', 'airbrake', 'doorBus', 'horn'];

export class Rack {
  private readonly slots = new Map<string, Slot>(); private readonly foundry: Foundry; bytes = 0;
  constructor(foundry: Foundry) { this.foundry = foundry; }
  get kept(): number { return this.slots.size; }
  has(t: Take): boolean { return !!this.slots.get(nameOf(t))?.buffer; }
  /** Hand them over together, now if they are here. */
  get(list: readonly Take[], rank: Rank, then: (b: AudioBuffer[]) => void): void {
    const out: AudioBuffer[] = []; let left = list.length; if (!left) return;
    list.forEach((t, i) => this.one(t, rank, b => { out[i] = b; if (!--left) then(out); }));
  }
  private one(t: Take, rank: Rank, then?: (b: AudioBuffer) => void): void {
    const name = nameOf(t); let s = this.slots.get(name);
    if (s) { this.slots.delete(name); this.slots.set(name, s); if (s.buffer) { then?.(s.buffer); return; } s.order?.raise(rank); if (then) s.waiting.push(then); return; }
    s = { buffer: null, order: null, waiting: then ? [then] : [] }; this.slots.set(name, s); const own = s;
    own.order = this.foundry.ask({ of: 'cue', take: t }, rank, m => { const b = pressing(m); own.buffer = b; own.order = null; this.bytes += weight(b); this.tidy(); for (const f of own.waiting.splice(0)) f(b); });
  }
  private tidy(): void { if (this.bytes < ROOM) return; for (const [k, s] of this.slots) { if (this.bytes < ROOM * 0.8) break; if (s.buffer && !s.waiting.length) { this.bytes -= weight(s.buffer); this.slots.delete(k); } } }
  /** Have one of these ready, some time. */
  soon(t: Take, rank: Rank = 3): void { if (!this.slots.has(nameOf(t))) this.one(t, rank); }
  /** The usual performance of a cue, both strings of it if it has two. */
  static usual(cue: Cue, n = 0): Take[] { const c = CUES[cue], a = take(cue, n, { crowd: usual(cue) }); return c.pair ? [a, { ...a, second: true }] : [a]; }
  /** Fill the shelves: everything once, and the family in all its moods. */
  stock(): void {
    for (const c of FIRST) for (const t of Rack.usual(c)) this.soon(t, 2);
    for (const c of ['bell', 'knock', 'peck', 'wrenchRail', 'drum', 'drumRim'] as const) for (let n = 1; n < CUES[c].takes; n++) this.soon(take(c, n));
    for (const c of Object.keys(CUES) as Cue[]) if (!CUES[c].ground) for (const t of Rack.usual(c)) this.soon(t);
  }
}
