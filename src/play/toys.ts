// Things worked by hand: a bell cord, a wheel, a pair of oars, a pin that has
// to be asked nicely. Every one of them can be played with a single button, and
// not one of them can be got wrong. They only know about time and hands. What
// they look like and where they are is somebody else's business, so they work
// just as well for a person who is reading.
import type { Cue, CueOptions } from '../audio/types.ts';
import { STICK } from '../core/afternoons/lift.ts';
import type { Act } from '../core/scene.ts';
import { clamp, ease, smooth } from './pulse.ts';
import { Strike, type Tool } from './strike.ts';

/** Something that turns between two ends. */
export interface Dial { label: string; min: number; max: number; step: number; readonly value: number; /** For somebody who can't see it. */ text(): string }
export interface Toy {
  /** On the button, and on the one that lets go of it again. */
  readonly verb: string; readonly leave: string; readonly dial?: Dial;
  /** How it's going, in words, for as long as there's something to say. */
  readonly now?: string;
  /** Started. There's no "not yet" after this. */
  readonly begun: boolean;
  press(ms: number): void; let?(ms: number): void;
  /** Only instruments that remember real times need the length of a pause. */
  pause?(on: boolean, ms: number): void;
  /** The dial, moved by a hand. */
  turn?(v: number): void;
  tick(ms: number, dt: number): void;
}
/** The world, as far as a toy can tell. */
export interface Bench {
  play(cue: Cue, o?: CueOptions & { where?: string }): void;
  /** Something moved. The names are few: `helm yaw side oar surge crank beak bar lever minute glass strike note`. */
  show(what: string, v: number, w?: number): void;
  /** Sound anybody can see. */
  ring(k: number, where?: string): void;
  still: boolean;
}
type Done = (payload?: Record<string, unknown>) => void;
const num = (a: Act, k: string, d = 0) => { const v = a.with?.[k]; return typeof v === 'number' ? v : d; };

/** Time under a menu or in another tab is never part of the player's rhythm. */
class Timed {
  private stopped: number | null = null;
  private away = 0;
  pause(on: boolean, ms: number) {
    if (on) this.stopped ??= ms;
    else if (this.stopped !== null) { this.away += ms - this.stopped; this.stopped = null; }
  }
  protected at(ms: number) { return (this.stopped ?? ms) - this.away; }
}

/** Anything that's only struck. One strike is enough: the thing itself knows how it goes on. */
class Struck extends Timed implements Toy {
  readonly verb: string; readonly leave: string; private s: Strike; private call: readonly number[] | null; private said = 0; private from = 0;
  constructor(a: Act, tool: Tool, b: Bench, done: Done) {
    super();
    this.verb = tool === 'bell' ? 'Pull' : tool === 'drum' ? 'Hit it' : tool === 'lamp' ? 'Blink' : 'Knock'; this.leave = tool === 'bell' ? 'Let go' : 'Not yet'; const lead = (a.with?.lead ?? a.with?.call) as number[] | undefined, echo = num(a, 'echo') * 10, kit = a.with?.kit;
    this.call = tool === 'drum' && Array.isArray(a.with?.call) ? a.with.call as number[] : null;
    this.s = new Strike({ tool, lead, quiet: tool === 'bell' ? 1.7 : tool === 'drum' ? 1.5 : 1.3, onstrike: (n, by) => {
      const hand = by === 'hand'; b.show('strike', n, hand ? 1 : 0); b.ring(tool === 'bell' ? 1 : .8);
      if (tool === 'bell') b.play('bell', { force: hand ? .8 : .5, seed: n }); else if (tool === 'lamp') b.play('switch'); else if (tool === 'knock') b.play('knock', { force: hand ? .6 : .4, seed: n });
      else { const cue: Cue = kit === 'crate' ? 'drumRim' : 'drum'; b.play(cue, { force: hand ? .7 : .5, seed: n }); if (echo) for (const where of ['west', 'east']) { b.play(cue, { force: .4, gain: .42, delay: echo / 1000, seed: n + 20, where }); setTimeout(() => b.ring(.6, where), echo); } }
    }, ondone: beats => done({ beats }) }); this.hum = i => { b.play(kit === 'crate' ? 'drumRim' : 'drum', { gain: .26, force: .2, seed: 40 + i }); b.ring(.35); };
  }
  private hum: (i: number) => void;
  get begun() { return this.s.begun; }
  press(ms: number) { this.call = null; this.s.press(this.at(ms)); }
  tick(ms: number) {
    ms = this.at(ms);
    this.s.tick(ms); if (!this.call || this.s.begun) return; this.from ||= ms + 700;          // how you played it last time, very quietly, for as long as you haven't started
    const c = this.call, end = c[c.length - 1] * 10 + 2600, t = (ms - this.from) % end; if (t < 0) return; if (this.said >= c.length && t < 200) this.said = 0; if (this.said < c.length && t >= c[this.said] * 10 && t < c[this.said] * 10 + 400) this.hum(this.said++);
  }
}

// ---- the left hand
/** His hand leaves holes. These are the notes that go in them, bar by bar. Semitones from the D the hall piano is always asked for. */
const BARS: { his: (number | null)[]; yours: number[] }[] = [{ his: [15, 15, null], yours: [-16, -9, -4] }, { his: [17, 17, 13], yours: [-11, -4, 5] }, { his: [15, 15, null], yours: [-12, -7, -4] }, { his: [10, 10, 7], yours: [-9, -2, 1] }];
const HIS = [0, .51, 2.64], HOLES = [1.05, 1.57, 2.1], BAR = 4.5;
class LeftHand extends Timed implements Toy {
  readonly verb = 'Play'; readonly leave = 'Not yet'; private b: Bench; private s = 0; private next = 0; private hole = 0; private far: boolean; private n = 0; private strikes: Strike;
  constructor(a: Act, b: Bench, done: Done) {
    super(); this.b = b; this.far = !!a.with?.quiet;
    this.strikes = new Strike({ tool: 'left', lead: [0, 62, 124], quiet: 1.7, onstrike: (_, by) => this.note(by), ondone: beats => done({ beats }) });
  }
  get begun() { return this.strikes.begun; }
  private note(by: 'hand' | 'self') {
    const bar = BARS[Math.floor(this.s / BAR) % BARS.length], p = bar.yours[this.n++ % 3]; this.b.show('note', p, by === 'hand' ? 1 : .6); this.b.ring(.7);
    if (this.far) this.b.play('knock', { gain: .16, force: .1, seed: this.n }); else this.b.play('pianoNote', { pitch: p, force: by === 'hand' ? .5 : .36, detune: 0, seed: this.n });
  }
  press(ms: number) { this.strikes.press(this.at(ms)); }
  tick(ms: number, dt: number) {
    if (this.strikes.over) return; const was = this.s; this.s += Math.min(dt, .1); const bar = Math.floor(this.s / BAR), t = this.s % BAR; if (bar !== Math.floor(was / BAR)) { this.next = 0; this.hole = 0; this.n = 0; }
    // Finch does the top, whether or not anybody comes in underneath.
    while (this.next < 3 && t >= HIS[this.next]) { const p = BARS[bar % BARS.length].his[this.next++], o = { where: 'piano', gain: this.far ? .34 : .62, force: .34, detune: 0 }; if (p === null) this.b.play('pianoDamp', o); else this.b.play('pianoNote', { ...o, pitch: p }); }
    if (this.hole < 3 && t >= HOLES[this.hole] - .34) { this.hole++; if (!this.begun) this.b.ring(-.5); } // the ring closes on the key when he leaves it for you
    this.strikes.tick(this.at(ms));
  }
}

// ---- the pin
/** Two strings that ought to be one. The nearer they get the slower they argue. */
class Tuning implements Toy {
  readonly verb: string; readonly leave = 'Not yet'; readonly dial?: Dial; private b: Bench; private done: Done; private c: number; private want: number; private s = 0; private struck = -9; private touched = false; private over = false; private shake: boolean; private hers: boolean; private slip = 0;
  constructor(a: Act, b: Bench, done: Done) {
    this.b = b; this.done = done; this.c = this.want = -num(a, 'off', 14); this.shake = !!a.with?.shake; this.hers = a.with?.hands === 'pim'; this.verb = this.hers ? 'Say when' : 'There'; const me = this;
    if (!this.hers) this.dial = { label: 'The tuning pin', min: -30, max: 30, step: 1, get value() { return Math.round(me.want); }, text: () => this.now };
  }
  /** The ripples in Finch's glass, including when Pim has the hammer. */
  get now() {
    const c = Math.abs(this.c);
    if (c < 1.5) return 'steady';
    return (c < 4 ? 'wobbling very slowly' : c < 9 ? 'wobbling slowly' : 'wobbling') + (this.c < 0 ? ', flat' : ', sharp');
  }
  // Turning the pin leaves the choice open, whoever is holding the hammer.
  // "Say when" or the end of Pim's tune is what leaves a note in the log.
  get begun() { return this.over; }
  turn(v: number) { this.touched = true; this.want = clamp(v, -30, 30); }
  press() { if (this.over || !this.touched && !this.hers) { this.touched = true; this.struck = -9; return; } this.end(); }
  private end() {
    this.over = true; this.b.show('glass', 0, 0);
    // On Gus's last Sunday an older log used zero to recall Saturday's note.
    // A measured zero means that she brought this one exactly into tune.
    const cents = Math.round(this.c) || 0;
    this.done(this.shake ? { cents, measured: true } : { cents });
  }
  tick(_ms: number, dt: number) {
    if (this.over) return; this.s += dt; const s = this.s;
    if (this.hers) {
      // She goes past it twice. Everybody does. Left alone, she gets there.
      const way = [[0, -14], [2.4, -14], [5, 9], [6.2, 9], [9, -6], [10.4, -6], [13.6, 1.4], [15.5, 0], [18.4, 0]]; let i = 0; while (i < way.length - 2 && s >= way[i + 1][0]) i++; const [a, b] = [way[i], way[i + 1]]; this.want = a[1] + (b[1] - a[1]) * smooth(clamp((s - a[0]) / (b[0] - a[0]), 0, 1)); this.c = this.want; if (s > 18.4) { this.end(); return; }
    } else {
      // A pin sticks, and then it lets go all at once.
      const goal = this.want + (this.shake ? Math.sin(s * 1.9) * 1.5 + Math.sin(s * 5.3 + 1) * 1.1 + Math.sin(s * .43) * 1.6 : 0), d = goal - this.c; if (this.slip > 0) { this.slip -= dt; this.c += d * ease(14, dt); } else if (Math.abs(d) > (this.shake ? .5 : .8)) { this.slip = .16; if (Math.abs(d) > 1.6) this.b.play('peg', { gain: .22, force: .2, seed: Math.round(s * 10) }); }
    }
    if (s - this.struck > 2.5) { this.struck = s; this.b.play('pianoNote', { detune: Math.abs(this.c), force: .42, seed: 3 }); this.b.ring(.7); }
    const c = Math.abs(this.c), hz = 293.66 * (2 ** (c / 1200) - 1), since = s - this.struck; this.b.show('glass', Math.exp(-since * .42) * clamp(c / 6, 0, 1), hz); this.b.show('pin', this.c);
  }
}

// ---- the wheel
class Wheel implements Toy {
  verb = 'Give it back'; readonly leave = 'Not yet'; readonly dial: Dial; private b: Bench; private done: Done; private want = 0; private at = 0; private yaw = 0; private side = 0; private s = 0; private touched = false; private over = false; private held = 0;
  constructor(_a: Act, b: Bench, done: Done) { this.b = b; this.done = done; const me = this; this.dial = { label: 'The wheel', min: -100, max: 100, step: 10, get value() { return Math.round(me.want * 100); }, text: () => this.want < -.08 ? 'to the left' : this.want > .08 ? 'to the right' : 'straight ahead' }; }
  get begun() { return false; }
  turn(v: number) { this.touched = true; this.want = clamp(v / 100, -1, 1); this.held = 1.4; }
  press() { this.finish(); }
  private finish() { if (this.over) return; this.over = true; this.b.show('home', 1); this.done({}); }
  tick(_ms: number, dt: number) {
    if (this.over) return; dt = Math.min(dt, .1); this.held -= dt; if (this.held < 0) this.want -= this.want * ease(.9, dt); this.at += (this.want - this.at) * ease(3.2, dt); if (this.touched) this.s += dt;
    // Eighty tons, and a tide with an opinion.
    this.yaw = clamp(this.yaw + (-this.at * .11 + .008 - this.yaw * .05) * dt, -.3, .3); this.side = clamp(this.side + this.yaw * 3.1 * dt, -7, 7); this.b.show('helm', this.at * 2.4); this.b.show('yaw', this.yaw, this.side); if (this.s > 15) this.finish();
  }
}

// ---- oars, two of them or one long one
const PULL = 1.75;
class Rowing extends Timed implements Toy {
  readonly verb = 'Pull'; readonly leave = 'Not yet'; private b: Bench; private done: Done; private beats: number[] = []; private first = 0; private rate = 1 / PULL; private last = 0; private way = 0; private over = false; private gap = 0; private wet = false; private most: number;
  constructor(a: Act, b: Bench, done: Done) { super(); this.b = b; this.done = done; this.most = num(a, 'most', 6); }
  get begun() { return this.beats.length > 0; }
  private phase(ms: number) { return this.begun ? Math.min(1, (ms - this.last) * this.rate / 1000) : 1; }
  private pull(ms: number) {
    if (!this.begun) this.first = ms;
    else { this.gap = clamp(ms - this.last, 900, 3200); this.rate = 1000 / clamp(this.gap * .96, 1150, PULL * 1000); }
    this.beats.push(Math.round((ms - this.first) / 10)); this.last = ms; this.wet = false; this.b.play('rope', { gain: .35, force: .3, seed: this.beats.length });
  }
  /** Arms remember the interval. Even a very late frame cannot stretch it. */
  private follow(ms: number) {
    while (this.begun && this.beats.length < this.most) {
      const next = this.last + (this.gap || PULL * 1000) + 750;
      if (next > ms) break;
      this.pull(next);
    }
  }
  press(ms: number) {
    if (this.over) return;
    ms = this.at(ms); this.follow(ms);
    if (this.phase(ms) >= .62 && this.beats.length < this.most) this.pull(ms);
  }
  tick(ms: number, dt: number) {
    if (this.over) return;
    ms = this.at(ms); this.follow(ms);
    const phase = this.phase(ms);
    if (this.begun && !this.wet && phase > .12) { this.wet = true; this.b.play('splash', { gain: .4, force: .25, seed: this.beats.length }); this.b.ring(.6); }
    const drive = phase > .12 && phase < .52 ? Math.sin((phase - .12) / .4 * Math.PI) : 0; this.way += (drive * 1.5 - this.way * .55) * dt; this.b.show('oar', phase); this.b.show('surge', this.way * dt);
    if (phase >= 1 && this.beats.length >= this.most) { this.over = true; this.done({ beats: this.beats }); }
  }
}

// ---- the crank on the side of a bird, a winch, or a radio
class Cranking implements Toy {
  readonly verb = 'Turn'; readonly leave = 'Not yet'; private b: Bench; private done: Done; private a = 0; private v = 0; private down = false; private idle = 0; private over = false; private tick_ = 0; private all: number; begun = false;
  constructor(a: Act, b: Bench, done: Done) { this.b = b; this.done = done; this.all = Math.PI * 2 * (Number(a.with?.turns) || 1); }
  press() { this.begun = true; this.down = true; this.idle = 0; this.v = Math.min(5, this.v + 2.4); }
  let() { this.down = false; }
  tick(_ms: number, dt: number) {
    if (this.over || !this.begun) return; this.idle = this.down ? 0 : this.idle + dt; const on = this.down || this.idle > 1.1; this.v += ((on ? this.down ? 3.4 : 1.9 : 0) - this.v) * ease(on ? 5 : 2.2, dt); this.a += this.v * dt; const teeth = Math.floor(this.a / .42); if (teeth !== this.tick_) { this.tick_ = teeth; this.b.play('winding', { gain: .5, force: .3, seed: teeth }); }
    this.b.show('crank', this.a); this.b.show('beak', .1 * smooth(clamp(this.a / 6.28, 0, 1))); if (this.a >= this.all) { this.over = true; this.b.show('beak', 0); this.done({}); }
  }
}

// ---- iron
/** Nobody can make it weigh less. Held or tapped, it comes as far as the place where it always stops, and what happens there isn't up to your thumb. */
class Lifting implements Toy {
  readonly verb: string; readonly leave = 'Not yet'; private b: Bench; private done: Done; private k = 0; private push = 0; private down = false; private idle = 0; private off = false; private over = false; begun = false;
  constructor(a: Act, b: Bench, done: Done) { this.b = b; this.done = done; const way = a.with?.way; this.verb = way === 'squat' ? 'Stand up' : way === 'bench' ? 'Push' : 'Lift'; }
  press() { if (this.over) return; if (!this.begun) this.b.play('breath', { gain: .5 }); this.begun = true; this.down = true; this.idle = 0; }
  let() { this.down = false; }
  tick(_ms: number, dt: number) {
    if (this.over || !this.begun) return; dt = Math.min(dt, .1); this.idle = this.down ? 0 : this.idle + dt; const on = this.down || this.idle > .8;          // legs remember
    this.push += ((on ? 1 : 0) - this.push) * ease(on ? 2.6 : 3.4, dt); const up = clamp((this.push - .55) / .35, 0, 1); if (up > 0 && !this.off) { this.off = true; this.b.play('plates', { gain: .14, force: .15, seed: 5 }); this.b.ring(.6); }
    this.k = Math.max(0, this.k + (up > 0 ? up * .36 * (1 - .62 * this.k / STICK) : -.4 * (1 - this.push)) * dt); this.b.show('bar', Math.min(STICK, this.k), this.push); if (this.k >= STICK) { this.over = true; this.done({}); }
  }
}

// ---- the handle off a bus door
/** As long as you've got hold of it, they're open, and a minute goes by about as slowly as it does with somebody running. A tap takes hold of it too, and then the next tap lets go. */
class Doors extends Timed implements Toy {
  readonly leave = 'Not yet'; begun = false; private b: Bench; private done: Done; private most: number; private said: readonly string[]; private minute = 0; private a = 0; private from = 0; private latched = false; private shut = false; private over = false;
  constructor(a: Act, b: Bench, done: Done) { super(); this.b = b; this.done = done; this.most = num(a, 'most', 5); this.said = Array.isArray(a.with?.said) ? a.with.said as string[] : []; }
  get verb() { return this.begun ? 'Let go' : 'Hold it'; }
  get now() { return this.said[this.minute]; }
  press(ms: number) { if (this.shut) return; if (this.latched) { this.advance(ms, true); return; } if (this.begun) return; this.begun = true; this.from = this.at(ms); this.b.play('airbrake', { gain: .3, force: .3 }); }
  let(ms: number) { if (!this.begun || this.shut || this.latched) return; if (this.at(ms) - this.from < 300) this.latched = true; else this.advance(ms, true); }
  /** A release between frames counts up to the instant the hand lets go. */
  private advance(ms: number, release: boolean) {
    const held = this.at(ms) - this.from, m = Math.min(this.most, Math.floor(held / 1300));
    if (m !== this.minute) { this.minute = m; this.b.show('minute', m); this.b.play('tick', { gain: .5, seed: m }); this.b.ring(.5); }
    if (release || held > this.most * 1300 + 1000) { this.shut = true; this.b.play('doorBus', { gain: .8 }); }
  }
  tick(ms: number, dt: number) {
    if (this.over || !this.begun) return;
    if (!this.shut) this.advance(ms, false);
    this.a += ((this.shut ? 0 : 1) - this.a) * ease(this.shut ? 15 : 9, Math.min(dt, .1));
    this.b.show('lever', this.a);
    if (this.shut && this.a < .06) { this.over = true; this.b.show('lever', 0); this.done({ held: this.minute }); }
  }
}

/** Somebody has taken hold of this. What have they got? */
export function toyFor(a: Act, b: Bench, done: Done): Toy | null {
  switch (a.play) {
    case 'bell': return new Struck(a, 'bell', b, done);
    case 'knock': return new Struck(a, a.on === 'wren.lamp' || a.on === 'hall.switch' ? 'lamp' : 'knock', b, done);
    case 'drum': return new Struck(a, 'drum', b, done);
    case 'left': return new LeftHand(a, b, done);
    case 'tune': return new Tuning(a, b, done);
    case 'steer': return a.with?.oars ? new Rowing(a, b, done) : new Wheel(a, b, done);
    case 'crank': return new Cranking(a, b, done);
    case 'lift': return new Lifting(a, b, done);
    case 'doors': return new Doors(a, b, done);
    default: return null;
  }
}
