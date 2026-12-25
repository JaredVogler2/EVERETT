// Orders pieces from the model shop, which works in the background when it can.
import { roll } from '../core/dice.ts';
import type { Mesh } from '../render/kit.ts';
import type { Sculpted, SculptOptions } from '../render/people/sculpt.ts';
import type { Options } from '../render/pieces/index.ts';
import type { Made, Order } from '../worker/shop.ts';

export class Shop {
  private worker: Worker | null = null; private next = 1; private waiting = new Map<number, (m: Made) => void>(); private done = new Map<string, Mesh>();
  private near: Promise<typeof import('../worker/shop.ts')> | null = null;
  built = 0; ms = 0;
  /** How many orders have not come back yet. */
  get owing(): number { return this.waiting.size; }
  constructor(start: (() => Worker) | null) {
    try { this.worker = start ? start() : null; } catch { this.worker = null; }
    if (this.worker) { this.worker.onmessage = (e: MessageEvent<Made>) => { const f = this.waiting.get(e.data.id); this.waiting.delete(e.data.id); f?.(e.data); }; this.worker.onerror = () => { this.worker = null; for (const [id, f] of this.waiting) f({ id, mesh: null, ms: 0 }); this.waiting.clear(); }; }
  }
  /** Small pieces asked for over and over are only cut once. */
  async cut(name: string, opt?: Options, keep = false, flat = false): Promise<Mesh | null> {
    const k = name + JSON.stringify(opt ?? {}), old = this.done.get(k); if (old) return old;
    const id = this.next++, order: Order = { id, name, opt, ...(flat ? { flat } : {}) }; let m: Made | null = null;
    if (this.worker) m = await new Promise<Made>(f => { this.waiting.set(id, f); this.worker!.postMessage(order); });
    if (!m?.mesh && !this.worker) { this.near ??= import('../worker/shop.ts'); const s = await this.near; m = s.make(order); }
    if (m?.mesh) { this.built++; this.ms += m.ms; if (keep) this.done.set(k, m.mesh); }
    return m?.mesh ?? null;
  }
  /** A body, shaped out of sight. Null if there is nobody to do it, in which case it gets done on the spot. */
  async person(o: SculptOptions): Promise<Sculpted | null> {
    if (!this.worker) return null; const id = this.next++, m = await new Promise<Made>(f => { this.waiting.set(id, f); this.worker!.postMessage({ id, name: '', person: o } satisfies Order); }); this.built++; this.ms += m.ms; const b = m.body; if (b) b.who.rnd = n => roll(100000, b.who.seed, 'figure', n, 0) / 100000; return b ?? null;
  }
  close() { this.worker?.terminate(); this.worker = null; }
}
