// Ringing, knocking, tapping. Your hand sets the rhythm. If you strike once
// and stop, the thing itself finishes the way old things do.
import { KNOCK } from '../core/rhythm.ts';

export type Tool = 'bell' | 'knock' | 'lamp' | 'drum';
interface Opt {
  tool: Tool;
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
  private hit(ms: number, by: 'hand' | 'self') { const at = Math.round((ms - this.first) / 10); if (this.beats.length && at - this.beats[this.beats.length - 1] < 6) return; this.beats.push(this.beats.length ? at : 0); this.last = ms; this.opt.onstrike(this.beats.length, by); }
  press(ms: number) {
    if (this.over || this.beats.length >= 9) return;
    if (!this.beats.length) { this.first = ms; this.hit(ms, 'hand'); return; }
    this.free = true; this.hit(ms, 'hand');
  }
  tick(ms: number) {
    if (this.over || !this.beats.length) return;
    // One pull only: the clapper falls back, and much later swings across once more.
    if (!this.free && this.auto < this.lead.length) { const slack = this.opt.tool === 'bell' ? 0 : 160; if (ms - this.first >= this.lead[this.auto] * 10 + slack) { this.hit(ms, 'self'); this.auto++; } }
    const quiet = (this.opt.quiet ?? 1.5) * 1000, wait = this.free || this.auto >= this.lead.length;
    if (wait && (ms - this.last > quiet || this.beats.length >= 9)) { this.over = true; this.opt.ondone([...this.beats]); }
  }
}
