// Works out the light in rooms, somewhere nobody is waiting for it.
import type { Bulb, Weather } from '../render/bounce/field.ts';
import { Mill, type Baked, type Part, type Room } from '../render/bounce/mill.ts';

export type Word = { k: 'part'; part: Part } | { k: 'drop'; id: string } | { k: 'stand'; id: string; on: boolean } | { k: 'room'; room: Room } | { k: 'forget'; id: string } | { k: 'light'; id: string; weather: Weather; lamp: number; lamps: Bulb[]; ask: number };
export type Reply = { ask: number; baked: Baked | null };

export class Miller {
  private mill = new Mill(); private jobs: Extract<Word, { k: 'light' }>[] = []; private busy = false; private send: (r: Reply, t: Transferable[]) => void; private rest: () => Promise<void>;
  constructor(send: (r: Reply, t: Transferable[]) => void, rest: () => Promise<void>) { this.send = send; this.rest = rest; }
  hear(w: Word) {
    switch (w.k) {
      case 'part': this.mill.part(w.part); break; case 'drop': this.mill.drop(w.id); break; case 'stand': this.mill.stand(w.id, w.on); break; case 'room': this.mill.room(w.room); break; case 'forget': this.mill.forget(w.id); this.jobs = this.jobs.filter(j => j.id !== w.id || (this.send({ ask: j.ask, baked: null }, []), false)); break;
      // Only the last thing asked about a room is worth answering.
      case 'light': { const i = this.jobs.findIndex(j => j.id === w.id); if (i >= 0) { this.send({ ask: this.jobs[i].ask, baked: null }, []); this.jobs[i] = w; } else this.jobs.push(w); void this.work(); }
    }
  }
  private async work() { if (this.busy) return; this.busy = true; try { while (this.jobs.length) { await this.rest(); await this.next(false); } } finally { this.busy = false; } }
  /** Rooms before streets: somebody may be standing in one, waiting. */
  private async next(rooms: boolean) {
    const at = this.jobs.findIndex(j => !this.mill.wide(j.id)), i = at >= 0 ? at : rooms ? -1 : 0, j = this.jobs[i]; if (!j) return; this.jobs.splice(i, 1); let fresh = false;
    if (this.mill.stale(j.id)) { fresh = true; let last = performance.now(); const wide = this.mill.wide(j.id); for (const _ of this.mill.bake(j.id)) { void _; if (performance.now() - last > 24) { await this.rest(); if (wide) while (this.jobs.some(j => !this.mill.wide(j.id))) await this.next(true); last = performance.now(); } } }
    const b = this.mill.light(j.id, j.weather, j.lamp, j.lamps, fresh); this.send({ ask: j.ask, baked: b }, b ? [b.data.buffer] : []);
  }
}

const here = globalThis as unknown as { WorkerGlobalScope?: unknown; onmessage: unknown; postMessage: (m: unknown, t?: Transferable[]) => void };
if (here.WorkerGlobalScope) { const line = new MessageChannel(), waiting: (() => void)[] = []; line.port1.onmessage = () => waiting.shift()?.(); const m = new Miller((r, t) => here.postMessage(r, t), () => new Promise<void>(f => { waiting.push(f); line.port2.postMessage(0); })); here.onmessage = (e: MessageEvent<Word>) => m.hear(e.data); }
