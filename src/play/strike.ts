// Ringing, knocking, tapping. Your hand sets the rhythm. If you strike once
// and stop, the thing itself finishes the way old things do.
import { KNOCK } from '../core/rhythm.ts';

export type Tool = 'bell' | 'knock' | 'lamp' | 'drum';
interface Opt {
  tool: Tool | 'left';
  /** What to fall back on after a single strike: the pattern just heard, or the bell's own. */
  lead?: readonly number[];
  /** Called for every strike, with whether a hand did it. */
  onstrike: (n: number, by: 'hand' | 'self') => void;
  ondone: (beats: number[]) => void;
  /** Quiet needed after the last strike, seconds. */
  quiet?: number;
}
/** Runs on the frame clock, but keeps the times that the hand really used. */
export class Strike {
  readonly beats: number[] = []; private first = 0; private last = 0; private opt: Opt; private lead: readonly number[]; private auto = 1; private free = false; over = false;
  constructor(opt: Opt) { this.opt = opt; this.lead = opt.lead && opt.lead.length > 1 ? opt.lead : KNOCK; }
  get begun() { return this.beats.length > 0; }
  // In hundredths, as in core/rhythm. A piano key takes a little longer to return.
  private get gap() { return this.opt.tool === 'left' ? 8 : 6; }
  private hit(ms: number, by: 'hand' | 'self') {
    const at = Math.round((ms - this.first) / 10), i = this.beats.length - 1;
    if (i >= 0 && at - this.beats[i] < this.gap) {
      // The clapper may already have sounded in this same beat. Keep the
      // player's timing without striking it a second time.
      if (by === 'hand' && !this.free && i > 0) { this.beats[i] = at; this.last = ms; }
      return;
    }
    this.beats.push(at); this.last = ms; this.opt.onstrike(this.beats.length, by);
  }
  /** A slow frame can cover several beats. Each still belongs to the moment it was due. */
  private follow(until: number) {
    const slack = this.opt.tool === 'bell' || this.opt.tool === 'left' ? 0 : 16;
    while (!this.free && this.auto < this.lead.length && this.beats.length < 9) {
      const at = this.lead[this.auto] + slack;
      if (at > until) break;
      this.auto++;
      this.hit(this.first + at * 10, 'self');
    }
  }
  press(ms: number) {
    if (this.over || this.beats.length >= 9) return;
    if (!this.beats.length) { this.first = ms; this.hit(ms, 'hand'); return; }
    // A hand can arrive between frames. Catch up to it and leave room for it.
    const at = Math.round((ms - this.first) / 10);
    if (at < this.gap) return;
    this.follow(at - this.gap);
    // The ninth strike ends the rhythm immediately. If it already fell,
    // even a hand within the gap is too late to replace it.
    if (this.beats.length === 8) this.follow((ms - this.first) / 10);
    if (this.finished(ms)) return;
    this.hit(ms, 'hand');
    this.free = true;
  }
  tick(ms: number) {
    if (this.over || !this.beats.length) return;
    // One pull only: the clapper falls back, and much later swings across once more.
    this.follow((ms - this.first) / 10);
    this.finished(ms);
  }
  /** The quiet period can also end while waiting for the next frame. */
  private finished(ms: number) {
    const quiet = (this.opt.quiet ?? 1.5) * 1000, wait = this.free || this.auto >= this.lead.length;
    if ((wait && ms - this.last > quiet) || this.beats.length >= 9) { this.over = true; this.opt.ondone([...this.beats]); }
    return this.over;
  }
}
