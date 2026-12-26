// The mixing desk. A bus for what stays, a bus for the band, one room, and something at the end that puts a
// hand out when everybody is loud at once.
import { Fader, pressing, type Bank } from './bank.ts';
import { clamp, db } from './dsp.ts';
import type { Foundry, Order } from './foundry.ts';
import type { Space } from './place.ts';

/** Where the settings page starts. At these the mix is as it was balanced. */
export const USUAL = { all: 0.8, music: 0.7 } as const;
/** A slider to a level. Half way down sounds about half as loud, and the ordinary place is 0 dB. */
export const knob = (v: number, usual: number): number => v <= 0.001 ? 0 : Math.pow(clamp(v, 0, 1) / usual, 1.66);

/** Nothing happens below this, dBFS. Above it, eight in and one out. */
export const LIMIT = -8;
const RATIO = 8, KNEE = 0;
/** A browser's compressor turns itself up afterwards, by a rule in its specification, whether or not it was asked. So it is turned down first by as much. */
const THRESHOLD = LIMIT / (1 - 0.6 * (1 - 1 / RATIO)), MAKEUP = -0.6 * THRESHOLD * (1 - 1 / RATIO);
/** Straight up to -6 dBFS and then it leans. It never gets past -3. */
export const lean = (x: number): number => { const a = Math.abs(x), k = 0.5, top = db(-3) - 0.5; return a <= k ? x : Math.sign(x) * (k + top * Math.tanh((a - k) / top)); };
const curve = (): Float32Array => Float32Array.from({ length: 8193 }, (_, i) => lean(i / 4096 - 1));

interface Duck { from: number; until: number; by: number }
interface Room { space: Space; echo: ConvolverNode; wet: GainNode; fade: Fader }
/** How much of a sound beside you, and of one across the room, the room gets to hear. */
const NEAR = 0.6, FAR = 1.7;

export class Desk {
  readonly near: GainNode; readonly far: GainNode; readonly beds: GainNode; readonly music: GainNode; readonly master: GainNode;
  private readonly bank: Bank; private readonly foundry: Foundry;
  private readonly out: Fader; private readonly low: Fader; private readonly band: Fader;
  private all = 1; private tune = 1; private open = true; private quiet = 1; private ducks: Duck[] = [];
  private rooms: { now: Room | null; old: Room | null } = { now: null, old: null }; private readonly echoes = new Map<Space, AudioBuffer>(); private wanted: Space | null = null; private order: Order | null = null; private gone = 0;
  constructor(bank: Bank, foundry: Foundry) {
    this.bank = bank; this.foundry = foundry; const c = bank.ctx;
    this.near = bank.gain(NEAR); this.far = bank.gain(FAR); this.beds = bank.gain(); this.music = bank.gain(); this.master = bank.gain(db(-MAKEUP));
    const hold = bank.squeeze(), round = bank.bend(curve()); hold.threshold.value = THRESHOLD; hold.ratio.value = RATIO; hold.knee.value = KNEE; hold.attack.value = 0.002;
    // It wakes up holding its breath, and at this release it would keep the first fifth of a second to itself. Let it go at once, and then slow down.
    hold.release.setValueAtTime(0.001, 0); hold.release.setValueAtTime(0.16, c.currentTime + 0.15);
    for (const n of [this.beds, this.music]) n.connect(this.master); this.master.connect(hold); hold.connect(round); round.connect(c.destination);
    this.out = new Fader(this.master.gain, db(-MAKEUP)); this.low = new Fader(this.beds.gain, 1); this.band = new Fader(this.music.gain, 1);
  }
  private level(): number { return this.open ? db(-MAKEUP) * this.all : 0; }
  volume(all: number, music?: number): void {
    const now = this.bank.ctx.currentTime, a = knob(all, USUAL.all), m = music === undefined ? this.tune : knob(music, USUAL.music);
    if (a !== this.all) { this.all = a; if (this.open) { this.out.line(this.level(), now, now + 0.04).tell(now); } }
    if (m !== this.tune) { this.tune = m; this.balance(now); }
  }
  /** Is there any point in the band turning up? */
  get wantsMusic(): boolean { return this.tune > 0; }
  /** Off at once, or on. */
  shut(on: boolean, seconds: number): void { if (this.open === !on) return; this.open = !on; const now = this.bank.ctx.currentTime; this.out.line(this.level(), now, now + seconds).tell(now); }

  // ---- making room ------------------------------------------------------------

  /** Everything that stays steps back `by` dB while something that matters is said. */
  duck(from: number, until: number, by: number): void { const now = this.bank.ctx.currentTime; this.ducks = this.ducks.filter(d => d.until > now); this.ducks.push({ from: Math.max(now, from), until, by }); this.balance(now); }
  /** Somebody is talking. 0 nobody, 1 step well back. */
  hush(amount: number, seconds: number): void { this.quiet = db(-12 * clamp(amount, 0, 1)); this.balance(this.bank.ctx.currentTime, Math.max(0.03, seconds / 3)); }
  private balance(now: number, tau = 0.05): void {
    const at = (t: number) => this.ducks.reduce((m, d) => d.from <= t && d.until > t ? Math.max(m, d.by) : m, 0), turns = [now, ...new Set(this.ducks.flatMap(d => [d.from, d.until]))].filter(t => t >= now).sort((a, b) => a - b);
    for (const [f, k] of [[this.low, this.quiet], [this.band, this.quiet * this.tune]] as const) { let was = Infinity; f.clear(now); turns.forEach((t, i) => { const by = at(t); if (i && by === was) return; f.slide(k * db(-by), t, i === 0 && !by ? Math.max(tau, f.at(now) < k ? 0.3 : 0.05) : by > was || i === 0 ? 0.022 : 0.32); was = by; }); f.tell(now); }
  }

  // ---- the room ---------------------------------------------------------------

  room(space: Space): void {
    if (space === this.wanted) return; this.wanted = space; this.order?.stop(); this.order = null; const b = this.echoes.get(space); if (b) { this.enter(space, b); return; }
    this.order = this.foundry.ask({ of: 'room', space, rate: this.bank.ctx.sampleRate }, 0, m => { const e = pressing(m); this.echoes.set(space, e); this.order = null; if (this.wanted === space) this.enter(space, e); });
  }
  private enter(space: Space, b: AudioBuffer): void {
    const now = this.bank.ctx.currentTime, secs = 0.4; if (this.rooms.now?.space === space) return; this.clear();
    const echo = this.bank.convolver(b), wet = this.bank.gain(0), fade = new Fader(wet.gain, 0), old = this.rooms.now; this.near.connect(echo); this.far.connect(echo); echo.connect(wet); wet.connect(this.master);
    if (old) { fade.line(1, now, now + secs).tell(now); old.fade.line(0, now, now + secs).tell(now); this.rooms.old = old; this.gone = now + secs + 0.02; } else wet.gain.value = 1, fade.line(1, now, now).tell(now);
    this.rooms.now = { space, echo, wet, fade };
  }
  private clear(): void { const o = this.rooms.old; if (!o) return; this.near.disconnect(o.echo); this.far.disconnect(o.echo); this.bank.back(o.echo, o.wet); this.rooms.old = null; }
  /** Every so often. */
  tick(now: number): void { if (this.rooms.old && now > this.gone) this.clear(); }
}
