// Keeps the picture moving on whatever machine this is. Sharpness goes first,
// because hardly anybody notices; then the finer kinds of light; and when even
// that is not enough, aim for thirty presented frames per second.
import type { Tier } from '../render/stage.ts';

const SCALE = [1, .87, .75, .65] as const, NEXT: Record<Tier, Tier | null> = { high: 'medium', medium: 'low', low: null }, LAST: Record<Tier, Tier | null> = { low: 'medium', medium: 'high', high: null };
/** Where to begin on a machine nobody has measured yet. The finest kind needs a big graphics card's worth of room, and a phone that runs out of it closes the page. */
export const firstTier = (o: { touch: boolean; short: number; memory?: number }): Tier => o.touch && o.short < 1000 || o.memory !== undefined && o.memory <= 4 ? 'medium' : 'high';
/** What this page is being looked at on. */
export const thisOne = (): Tier => firstTier({ touch: matchMedia('(pointer: coarse)').matches, short: Math.min(screen.width, screen.height), memory: (navigator as { deviceMemory?: number }).deviceMemory });

export class Governor {
  tier: Tier; /** The finest it may go back to. */ private top: Tier;
  half = false; private step = 0; private mean = 16.7; private since = 0; private slow = 0; private calm = 0; private trust = 7; private rose = -1; private clock = 0;
  private lead = 0;
  private stalls = 0; private clear = 0;
  constructor(tier: Tier) { this.tier = this.top = tier; }
  get scale(): number { return SCALE[this.step]; }
  /** Elapsed time since the last presented frame. Low power mode may
   * already limit us to 30 callbacks a second. Skip only early callbacks.
   * Carry a fraction of a frame across uneven refresh rates, never a pause. */
  due(elapsed: number): boolean {
    if (!this.half || elapsed > 50 || elapsed <= 0) { this.lead = 0; return true; }
    const period = 1000 / 30;
    const extra = elapsed + this.lead - period;
    if (elapsed < period - 3 && extra < -1.5) return false;
    this.lead = Math.min(period / 2, Math.max(-1.5, extra));
    return true;
  }
  private sample = 0;
  private longFrames: number[] = [];
  /** A real interruption breaks a run of missed frames. */
  rest() {
    this.lead = this.stalls = this.clear = this.sample = 0;
    this.longFrames.length = 0;
  }
  /** One more picture took so many milliseconds. True when something has been changed. */
  frame(ms: number, loading = false): boolean {
    if (!(ms > 0) || !Number.isFinite(ms)) { this.rest(); return false; }
    // Three waits of a second each in eight callbacks are severe even
    // while the model shop is busy. Drop the expensive light before
    // the first reflection. Retain the original ceiling for recovery.
    this.sample++;
    if (ms >= 1000 && this.tier !== 'low') {
      this.longFrames.push(this.sample);
      if (this.longFrames.length === 3 && this.sample - this.longFrames.shift()! < 8) {
        this.rest();
        this.tier = 'low'; this.step = 2; this.half = true;
        return this.turn();
      }
    }
    if (loading) return false;
    // A pause or a single compilation must not change quality. Repeated
    // stalls on a visible, loaded scene used to look like an endless
    // succession of pauses, even on a device drawing one frame per second.
    if (ms > 250) {
      this.clear = this.since = this.slow = this.calm = 0;
      if (++this.stalls < 3) return false;
      this.stalls = 1;
      return this.down();
    }
    if (this.stalls && ms < 42 && ++this.clear >= 8) this.stalls = this.clear = 0;
    const s = ms / 1000; this.clock += s; this.since += s; this.mean += (ms - this.mean) * Math.min(1, s * 3.2); if (this.since < .9) return false;
    const late = this.mean > (this.half ? 38.5 : 21.5); this.slow = late ? this.slow + s : Math.max(0, this.slow - s * 2); this.calm = late ? 0 : this.calm + s;
    if (this.slow > 1.2) return this.down(); if (this.calm > this.trust && this.mean < (this.half ? 35.5 : 18.6)) return this.up(); return false;
  }
  private turn(): true { this.lead = 0; this.since = 0; this.slow = 0; this.calm = 0; this.mean = this.half ? 33 : 16.7; return true; }
  private down(): boolean {
    // It was better before the last try. Leave it longer this time.
    if (this.rose >= 0 && this.clock - this.rose < 8) this.trust = Math.min(240, this.trust * 2.5); this.rose = -1; const next = NEXT[this.tier];
    if (next && this.step >= 2) { this.tier = next; this.step = next === 'low' ? 0 : 1; } else if (this.step < 2 || this.half && this.step < 3) this.step++; else if (!this.half) { this.half = true; this.step = 1; } else { this.slow = 0; return false; } return this.turn();
  }
  private up(): boolean {
    this.calm = 0;
    if (this.half) {
      if (this.step > 1) this.step--;
      // Probe the faster cadence at the quality we last tried there.
      // If this is too early, down() lengthens the next quiet interval.
      else { this.half = false; this.step = 2; }
    } else if (this.step) this.step--;
    else { const last = LAST[this.tier]; if (!last || this.tier === this.top) return false; this.tier = last; this.step = 2; }
    this.rose = this.clock; return this.turn();
  }
}
