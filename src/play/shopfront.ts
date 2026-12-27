// Orders pieces from the model shop, which works in the background when it can.
import { roll } from '../core/dice.ts';
import type { Mesh } from '../render/kit.ts';
import { paintOf, stuffOf } from '../render/people/ahead.ts';
import type { Sculpted, SculptOptions } from '../render/people/sculpt.ts';
import type { Options } from '../render/pieces/index.ts';
import type { Made, Order } from '../worker/shop.ts';

export class Shop {
  private worker: Worker | null = null; private next = 1; private waiting = new Map<number, (m: Made) => void>(); private done = new Map<string, Mesh>();
  private near: Promise<typeof import('../worker/shop.ts')> | null = null;
  private closed = false;
  built = 0; ms = 0;
  /** How many orders have not come back yet. */
  get owing(): number { return this.waiting.size + this.fetching; }
  private fetching = 0; /** what the worker has already been handed */ private given = new Set<string>();
  constructor(start: (() => Worker) | null) {
    try { this.worker = start ? start() : null; } catch { this.worker = null; }
    if (this.worker) {
      this.worker.onmessage = (e: MessageEvent<Made>) => { const f = this.waiting.get(e.data.id); this.waiting.delete(e.data.id); f?.(e.data); };
      this.worker.onerror = e => { e.preventDefault(); this.disconnect(); };
      this.worker.onmessageerror = () => this.disconnect();
    }
  }
  /** These orders have no effect on the town, so they can be made again locally. */
  private disconnect() {
    this.worker?.terminate(); this.worker = null;
    for (const [id, f] of this.waiting) f({ id, mesh: null, ms: 0 });
    this.waiting.clear(); this.given.clear();
  }
  private order(order: Order): Promise<Made> {
    return new Promise(resolve => {
      this.waiting.set(order.id, resolve);
      try { this.worker!.postMessage(order); }
      catch { this.disconnect(); }
    });
  }
  /** Small pieces asked for over and over are only cut once. */
  async cut(name: string, opt?: Options, keep = false, flat = false): Promise<Mesh | null> {
    if (this.closed) return null;
    const k = JSON.stringify([name, opt ?? {}, flat]), old = this.done.get(k); if (old) return old;
    const id = this.next++, order: Order = { id, name, opt, ...(flat ? { flat } : {}) }; let m: Made | null = null;
    if (this.worker) m = await this.order(order);
    if (this.closed) return null;
    if (!m?.mesh && !this.worker) {
      this.fetching++;
      try { this.near ??= import('../worker/shop.ts'); const s = await this.near; if (this.closed) return null; m = s.make(order); }
      finally { this.fetching--; }
    }
    if (m?.mesh) { this.built++; this.ms += m.ms; if (keep) this.done.set(k, m.mesh); }
    return m?.mesh ?? null;
  }
  /** A body, shaped out of sight. Null if there is nobody to do it, in which case it gets done on the spot. */
  async person(o: SculptOptions): Promise<Sculpted | null> {
    if (this.closed) return null;
    let files: Map<string, Uint8Array>, paint: Promise<void>; this.fetching++; try { files = await stuffOf(o); paint = paintOf(o); if (!this.worker) { await paint; return null; } } catch { return null; } finally { this.fetching--; }
    for (const p of files.keys()) if (this.given.has(p)) files.delete(p); else this.given.add(p);
    const [m] = await Promise.all([this.order({ id: this.next++, name: '', person: o, files }), this.after(paint)]);
    if (this.closed || !m.body) return null;
    this.built++; this.ms += m.ms;
    const b = m.body; b.who.rnd = n => roll(100000, b.who.seed, 'figure', n, 0) / 100000; return b;
  }
  private async after(p: Promise<void>) { this.fetching++; try { await p; } finally { this.fetching--; } }
  close() { this.closed = true; this.disconnect(); this.done.clear(); }
}
