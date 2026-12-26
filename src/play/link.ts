// The page's end of the line to the game. If this browser will not run a
// worker, the same game runs here instead, a little less smoothly.
import type { Answer, Host, Request, Step } from './host.ts';

interface Waiting { ok: (v: unknown) => void; no: (e: Error) => void; step?: Step; ask: Request }
export class Link {
  private worker: Worker | null = null; private local: Promise<Host> | null = null; private n = 1; private waiting = new Map<number, Waiting>(); private alive = false;
  private start: (() => Worker) | null; ontrouble: (e: Error) => void = () => {};
  constructor(start: (() => Worker) | null) { this.start = start; this.connect(); }
  get threaded() { return this.worker !== null; }
  private connect() {
    if (!this.start) { this.fall(); return; }
    try {
      const w = this.start(); this.worker = w;
      w.onmessage = e => { const m = e.data as { id: number; ok?: unknown; no?: string; kind?: string; done?: number; of?: number; say?: string }; this.alive = true; if (!m.id) return; const x = this.waiting.get(m.id); if (!x) return; if (m.of !== undefined) { x.step?.(m.done!, m.of, m.say); return; } this.waiting.delete(m.id); if (m.no !== undefined) { const err = m.kind === 'RangeError' ? new RangeError(m.no) : new Error(m.no); x.no(err); } else x.ok(m.ok); };
      w.onerror = e => { e.preventDefault(); if (!this.alive) this.fall(); else { const err = new Error(e.message || 'The game stopped'); for (const x of this.waiting.values()) x.no(err); this.waiting.clear(); this.ontrouble(err); } };
    } catch { this.fall(); }
  }
  /** No worker here. Ask again, on this thread. */
  private fall() { this.worker?.terminate(); this.worker = null; this.local ??= import('./host.ts').then(m => new m.Host()); for (const [id, x] of [...this.waiting]) { this.waiting.delete(id); void this.near(x.ask, id, x.step).then(x.ok, x.no); } }
  private async near(ask: Request, id: number, step?: Step) { return (await this.local!).ask(ask, id, step); }
  ask<R extends Request>(ask: R, step?: Step): Promise<Answer<R>> { return this.job(ask, step).answer; }
  /** Something that may take a while, and can be called off. */
  job<R extends Request>(ask: R, step?: Step): { answer: Promise<Answer<R>>; stop: () => void } {
    const id = this.n++; if (!this.worker) return { answer: this.near(ask, id, step) as Promise<Answer<R>>, stop: () => void this.local?.then(h => h.stop(id)) };
    const answer = new Promise<Answer<R>>((ok, no) => { this.waiting.set(id, { ok: ok as (v: unknown) => void, no, step, ask }); this.worker!.postMessage({ id, ask }); });
    return { answer, stop: () => this.worker ? this.worker.postMessage({ id, stop: true }) : void this.local?.then(h => h.stop(id)) };
  }
  close() { this.worker?.terminate(); this.worker = null; this.waiting.clear(); }
}
