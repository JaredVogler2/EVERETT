// The page's end of the line to the game. If this browser will not run a
// worker, the same game runs here instead, a little less smoothly.
import type { Answer, Host, Request, Step } from './host.ts';

interface Waiting { ok: (v: unknown) => void; no: (e: Error) => void; step?: Step; ask: Request }
export class Link {
  private worker: Worker | null = null; private local: Promise<Host> | null = null; private n = 1; private waiting = new Map<number, Waiting>(); private alive = false;
  private start: (() => Worker) | null; ontrouble: (e: Error) => void = () => {};
  private ended: Error | null = null;
  constructor(start: (() => Worker) | null) { this.start = start; this.connect(); }
  get threaded() { return this.worker !== null; }
  private connect() {
    if (!this.start) { this.fall(); return; }
    try {
      const w = this.start(); this.worker = w;
      w.onmessage = e => { const m = e.data as { id: number; ok?: unknown; no?: string; kind?: string; done?: number; of?: number; say?: string }; this.alive = true; if (!m.id) return; const x = this.waiting.get(m.id); if (!x) return; if (m.of !== undefined) { x.step?.(m.done!, m.of, m.say); return; } this.waiting.delete(m.id); if (m.no !== undefined) { const err = m.kind === 'RangeError' ? new RangeError(m.no) : new Error(m.no); x.no(err); } else x.ok(m.ok); };
      w.onerror = e => { e.preventDefault(); this.failed(w, new Error(e.message || 'The game stopped')); };
      w.onmessageerror = () => this.failed(w, new Error('The town could not send its answer'));
    } catch { this.fall(); }
  }
  private failed(w: Worker, err: Error) {
    if (w !== this.worker) return;
    // Only a startup failure can be replayed safely. A live worker may
    // already have acted on a choice whose reply never reached the page.
    if (!this.alive) { this.fall(); return; }
    this.end(err);
    this.ontrouble(err);
  }
  private end(err: Error) {
    this.ended = err;
    this.worker?.terminate(); this.worker = null;
    for (const x of this.waiting.values()) x.no(err);
    this.waiting.clear();
  }
  private send(w: Worker, message: { id: number; ask?: Request; stop?: boolean }) {
    try { w.postMessage(message); }
    catch (e) { this.failed(w, e instanceof Error ? e : new Error(String(e))); }
  }
  /** No worker here. Ask again, on this thread. */
  private fall() { this.worker?.terminate(); this.worker = null; this.local ??= import('./host.ts').then(m => new m.Host()); for (const [id, x] of [...this.waiting]) { this.waiting.delete(id); void this.near(x.ask, id, x.step).then(x.ok, x.no); } }
  private async near(ask: Request, id: number, step?: Step) { return (await this.local!).ask(ask, id, step); }
  ask<R extends Request>(ask: R, step?: Step): Promise<Answer<R>> { return this.job(ask, step).answer; }
  /** Something that may take a while, and can be called off. */
  job<R extends Request>(ask: R, step?: Step): { answer: Promise<Answer<R>>; stop: () => void } {
    if (this.ended) return { answer: Promise.reject(this.ended), stop: () => {} };
    const id = this.n++; if (!this.worker) return { answer: this.near(ask, id, step) as Promise<Answer<R>>, stop: () => void this.local?.then(h => h.stop(id)) };
    const answer = new Promise<Answer<R>>((ok, no) => { this.waiting.set(id, { ok: ok as (v: unknown) => void, no, step, ask }); this.send(this.worker!, { id, ask }); });
    return { answer, stop: () => this.worker ? this.send(this.worker, { id, stop: true }) : void this.local?.then(h => h.stop(id)) };
  }
  close() { if (!this.ended) this.end(new Error('The game has closed')); }
}
