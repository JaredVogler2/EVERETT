// Where the sounds are made. Nothing in this game is recorded, so every noise
// in it has to be worked out before it can be heard, and that is done out of
// the way of the picture, a little at a time, most urgent first.
import { stretched } from './beds.ts';
import type { Wanted } from './beds/stretch.ts';
import { perform, type Take } from './cues.ts';
import { RATE, type Sig } from './dsp.ts';
import type { Space } from './place.ts';
import { play } from './playing.ts';
import { impulse } from './rooms.ts';
import { compose, finish } from './score.ts';
import type { Bed, Theme } from './types.ts';

export type Job =
  | { of: 'cue'; take: Take }
  /** `rise`: comes up over what it shares with the stretch before. Every stretch goes down over what it shares with the next. */
  | { of: 'bed'; bed: Bed; t0: number; secs: number; lap: number; rise: boolean; want: Wanted }
  | { of: 'room'; space: Space; rate: number }
  | { of: 'phrase'; theme: Theme; seed: number; n: number; voices: number; detune: number; knock?: readonly number[]; stop?: number };
/** Finished sound, and for music where its bar lines fall. */
export interface Made { l: Sig; r?: Sig; rate: number; secs?: number; ends?: number; bars?: number[] }

/** Do one thing, stopping for breath wherever that is possible. */
export function* labour(j: Job): Generator<void, Made> {
  if (j.of === 'cue') return perform(j.take);
  if (j.of === 'room') return impulse(j.space, j.rate);
  if (j.of === 'phrase') { const p = compose(j.theme, j.seed, j.n, j.voices, j.knock); return yield* play(j.stop === undefined ? p : finish(p, j.stop), { detune: j.detune }); }
  const c = yield* stretched(j.bed, j.t0, j.secs, j.want), n = Math.round(j.lap * RATE);
  // The same thing twice, one going up while the other comes down, is the same thing once.
  for (const x of [c.l, c.r!]) for (let i = 0; i < n; i++) { const u = i / n; if (j.rise) x[i] *= u; x[x.length - n + i] *= 1 - u; }
  return c;
}

/** 0 somebody is waiting to hear it, 1 soon, 2 there will be a next one, 3 when there is nothing else to do. */
export type Rank = 0 | 1 | 2 | 3;
type Told = (id: number, made: Made | null, why?: string) => void;
interface Piece { id: number; job: Job; rank: number; run?: Generator<void, Made> }
export class Queue {
  private list: Piece[] = [];
  get length(): number { return this.list.length; }
  add(id: number, job: Job, rank: number): void { this.list.push({ id, job, rank }); }
  drop(id: number): void { this.list = this.list.filter(p => p.id !== id); }
  raise(id: number, rank: number): void { const p = this.list.find(x => x.id === id); if (p) p.rank = Math.min(p.rank, rank); }
  /** Work for about `ms`, then say whether there is any left. */
  work(ms: number, told: Told): boolean {
    const end = performance.now() + ms;
    while (this.list.length) {
      const p = this.list.reduce((a, b) => b.rank < a.rank ? b : a);
      try { p.run ??= labour(p.job); const s = p.run.next(); if (s.done) { this.drop(p.id); told(p.id, s.value); } } catch (e) { this.drop(p.id); told(p.id, null, `${p.job.of}: ${(e as Error)?.message ?? e}`); }
      if (performance.now() >= end) break;
    }
    return this.list.length > 0;
  }
}

/** Something that was asked for and may no longer be wanted. */
export interface Order { raise(rank: Rank): void; stop(): void }
/** What goes to the other thread, and what comes back. */
export type Asked = { id: number; job: Job; rank: number } | { id: number; rank: number } | { id: number; stop: true };
export type Told_ = { id: number; made: Made | null; why?: string };
const DONE: Order = { raise() {}, stop() {} };

/** `now` does it while you wait, for a bench. `here` does it between frames. `away` has its own thread, and falls back to `here`. */
export class Foundry {
  private worker: Worker | null = null; private queue: Queue | null = null; private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly out = new Map<number, { job: Job; rank: number; then: (m: Made) => void }>(); private id = 0;
  /** Anything that went wrong, for whoever is looking. */
  readonly faults: string[] = []; made = 0;
  readonly how: 'now' | 'here' | 'away';
  constructor(how: 'now' | 'here' | 'away', start?: () => Worker) {
    this.how = how; if (how === 'now') return;
    if (how === 'away' && typeof Worker !== 'undefined') try {
      const w = start ? start() : new Worker(new URL('./foundry.worker.ts', import.meta.url), { type: 'module', name: 'foundry' });
      w.onmessage = (e: MessageEvent<Told_>) => this.told(e.data.id, e.data.made, e.data.why); w.onerror = e => { e.preventDefault(); this.home(); }; w.onmessageerror = () => this.home(); this.worker = w; return;
    } catch { /* a page that may not have workers still gets its bell */ }
    this.home();
  }
  get waiting(): number { return this.out.size; }
  ask(job: Job, rank: Rank, then: (m: Made) => void): Order {
    if (this.how === 'now') { const g = labour(job); for (;;) { const s = g.next(); if (s.done) { this.made++; then(s.value); return DONE; } } }
    const id = ++this.id; this.out.set(id, { job, rank, then }); if (this.worker) this.worker.postMessage({ id, job, rank } satisfies Asked); else { this.queue?.add(id, job, rank); this.go(); }
    return { raise: r => { const o = this.out.get(id); if (!o || o.rank <= r) return; o.rank = r; this.queue?.raise(id, r); this.worker?.postMessage({ id, rank: r } satisfies Asked); }, stop: () => { if (!this.out.delete(id)) return; this.queue?.drop(id); this.worker?.postMessage({ id, stop: true } satisfies Asked); } };
  }
  private told(id: number, made: Made | null, why?: string): void { const o = this.out.get(id); this.out.delete(id); if (!made) { if (why && this.faults.length < 20) this.faults.push(why); return; } this.made++; o?.then(made); }
  /** Do the work on this thread after all. */
  private home(): void { this.worker?.terminate(); this.worker = null; if (this.queue) return; this.queue = new Queue(); for (const [id, o] of this.out) this.queue.add(id, o.job, o.rank); this.go(); }
  private go(): void { if (this.timer !== null || !this.queue?.length) return; this.timer = setTimeout(() => { this.timer = null; if (this.queue?.work(5, (id, m, why) => this.told(id, m, why))) this.go(); }, 6); }
  close(): void { this.worker?.terminate(); this.worker = null; if (this.timer !== null) clearTimeout(this.timer); this.timer = null; this.queue = null; this.out.clear(); }
}
