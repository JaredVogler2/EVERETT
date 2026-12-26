// Things that happen once, or three times with a gap. All the blows of one
// rhythm hang from one moment on the audio clock, so whatever the page is busy
// with, two quick and one late stays two quick and one late.
import { backward, pressing, type Bank } from './bank.ts';
import { moments, nth, turnout } from './beats.ts';
import { blow, CUES, edge, type Recipe, type Take } from './cues.ts';
import type { Desk } from './desk.ts';
import { clamp, db } from './dsp.ts';
import { bent, semis, slipped } from './kin.ts';
import { carry, slaps, underfoot, type Ear } from './place.ts';
import { Rack, take } from './rack.ts';
import { answer } from './rooms.ts';
import type { Cue, CueOptions, XYZ } from './types.ts';

/** What the hall piano's D is, on the keyboard, and how far out the piano is when you first meet it, in cents. */
const KEY = 62, FOUND = 12;
/** Seconds of warning the clock is given, for one blow and for several. */
const LEAD = 0.004, RUN = 0.022;
/** Blows handed to the clock at once, however far off they are, so that nothing the page does can move them. A long run is handed over the rest of the way a second and a half ahead. */
const HANDFUL = 8, AHEAD = 1.5;
/** An echo below this is under the river, LUFS. */
const LOST = -50;
interface Blow { t: number; bufs: AudioBuffer[]; rates: number[]; level: number }
interface Live { src: AudioBufferSourceNode[]; gain: GainNode | null; t: number; ends: number }
interface Strip {
  cue: Cue; at: XYZ | null; reach: number; base: number; cut: number; ends: number; born: number;
  gain: GainNode; pan: StereoPannerNode | null; lp: BiquadFilterNode | null; head: AudioNode; rest: AudioNode[]; live: Live[]; todo: Blow[]; given: number; many: boolean; echo: number;
  was: { gain: number; pan: number; top: number }; lean: number; gone: boolean;
}

export class Strikes {
  private readonly bank: Bank; private readonly desk: Desk; private readonly rack: Rack; private readonly ear: Ear; private readonly evening: number;
  private strips: Strip[] = []; private count = 0; private waiting = 0; private era = 0;
  constructor(bank: Bank, desk: Desk, rack: Rack, ear: Ear, evening: number) { this.bank = bank; this.desk = desk; this.rack = rack; this.ear = ear; this.evening = evening; }
  get active(): number { return this.strips.length + this.waiting; }

  strike(cue: Cue, beats: readonly number[], o: CueOptions = {}, single = false): void {
    const c = CUES[cue], gain = clamp(o.gain ?? 1, 0, 2), list = c ? moments(beats) : []; if (!list.length || !(gain > 0.0005)) return;
    const force = clamp(o.force ?? 0.35 + 0.25 * Math.min(1, gain), 0, 1), known = o.seed !== undefined, seed = known ? o.seed! : nth(this.evening, ++this.count), at: XYZ | null = o.at ? [o.at[0], o.at[1], o.at[2]] : null;
    const more = { ground: c.ground ? underfoot(at ?? this.ear.at, this.ear.room) : 'plank' as const, gentle: !!c.gentle && force < 0.47, crowd: Math.max(1, Math.round(o.crowd ?? (single ? c.crowd ?? 1 : 1))) }, wants: Take[] = [];
    const blows = list.map((b, k) => {
      const v = turnout(nth(seed, k), c.takes, c.loose); let n = v.take;
      // If nobody minds which, the one that is ready is better than the one that is not.
      if (!known && !this.rack.has(take(cue, n, more))) { this.rack.soon(take(cue, n, more)); for (let i = 1; i < c.takes; i++) { const j = (n + i) % c.takes; if (this.rack.has(take(cue, j, more))) { n = j; break; } } }
      const first = wants.length; wants.push(take(cue, n, more)); if (c.pair) wants.push(take(cue, n, { ...more, second: true })); return { b, v, first, last: wants.length };
    });
    const pitch = semis(clamp(o.pitch ?? 0, -36, 36)), era = this.era, slip = c.pair ? slipped(KEY + Math.round(o.pitch ?? 0), Math.max(0, o.detune ?? FOUND)) : null; this.waiting++;
    this.rack.get(wants, 0, bufs => {
      this.waiting--; if (era !== this.era) return; if (o.back) bufs = bufs.map(backward);
      this.lay(cue, c, blows.map(({ b, v, first, last }) => ({ t: b, bufs: bufs.slice(first, last), rates: slip ? [pitch * bent(slip.key), pitch * bent(slip.key + slip.apart)].slice(0, last - first) : [pitch * bent(v.cents)], level: db(v.level) })), { gain, force, at, delay: Math.max(0, o.delay ?? 0), lean: turnout(seed, 1, 0).lean });
    });
  }

  private lay(cue: Cue, c: Recipe, blows: Blow[], o: { gain: number; force: number; at: XYZ | null; delay: number; lean: number }): void {
    const { bank, desk, ear } = this, now = bank.ctx.currentTime, many = blows.length > 1, way = carry(ear, o.at ?? undefined, c.reach), t0 = now + (many ? RUN : LEAD) + o.delay + way.late;
    // Struck hard it is brighter. Far away it is not.
    const base = o.gain * blow(o.force) * (many ? 1 : blows[0].level), cut = edge(c.soft, o.force), top = Math.min(cut, way.top), gain = bank.gain(base * way.gain), long = Math.max(...blows.map(b => b.bufs[0].duration / b.rates[0])), stays = blows[blows.length - 1].t + long > 1, pan = o.at && (Math.abs(way.pan) > 0.02 || stays) ? bank.pan(clamp(way.pan + o.lean, -1, 1)) : null, out = pan ?? gain, rest: AudioNode[] = []; let head: AudioNode = gain;
    const lp = top < 16000 || o.at && stays ? bank.filter('lowpass', top) : null; if (way.bottom > 60) { const hp = bank.filter('highpass', way.bottom); hp.connect(head); head = hp; rest.push(hp); } if (lp) { lp.connect(head); head = lp; }
    // Your own feet are in the middle.
    if (pan) gain.connect(pan); out.connect(desk.master); out.connect(way.loose > 0.35 ? desk.far : desk.near); let echo = 0;
    // Loud things out of doors get an answer from the other bank, if there is enough left of it to hear.
    if (o.at && c.reach >= 12 && ear.room === 'open') slaps(ear, o.at, c.reach).forEach((s, i) => { if (c.loud + 20 * Math.log10(base * s.gain + 1e-9) < LOST) return; const wait = bank.delay(s.after), say = bank.convolver(pressing(answer({ ...s, gain: s.gain / Math.max(1e-6, way.gain) }, 71 + i, bank.ctx.sampleRate))); gain.connect(wait); wait.connect(say); say.connect(desk.master); rest.push(wait, say); echo = Math.max(echo, s.after + 0.14); });
    const strip: Strip = { cue, at: o.at, reach: c.reach, base, cut, ends: 0, born: now, gain, pan, lp, head, rest, live: [], given: 0, many, echo, was: { gain: way.gain, pan: way.pan, top }, lean: o.lean, gone: false, todo: blows.map(b => ({ ...b, t: bank.snap(t0 + b.t) })) };
    // Only so many at once. The oldest is let go, quickly but not suddenly.
    const same = this.strips.filter(s => s.cue === cue && !s.gone); if (c.one) for (const s of same) this.hand(s, strip.todo[0].t, 0.03); else for (const s of same.slice(0, Math.max(0, same.length + 1 - (c.most ?? 4)))) this.hand(s, now, 0.03);
    this.strips.push(strip); const last = strip.todo[strip.todo.length - 1]; strip.ends = last.t + long + echo; this.feed(strip, now + AHEAD, !!c.one);
    if (c.hush) desk.duck(t0 - 0.05, last.t + (c.hold ?? clamp(long * 0.4, 0.35, 1.8)), c.hush * Math.sqrt(Math.min(1, o.gain)));
  }
  /** Hand over the blows that are due before `until`. */
  private feed(s: Strip, until: number, one: boolean): void {
    while (s.todo.length && (s.given < HANDFUL || s.todo[0].t <= until)) {
      s.given++; const b = s.todo.shift()!, gain = one && s.many ? this.bank.gain(b.level) : null, live: Live = { src: [], gain, t: b.t, ends: b.t }; gain?.connect(s.head);
      b.bufs.forEach((buf, i) => { const src = this.bank.source(buf, b.rates[i]); src.connect(gain ?? s.head); src.start(b.t); live.src.push(src); live.ends = Math.max(live.ends, b.t + buf.duration / b.rates[i]); });
      const prev = s.live[s.live.length - 1]; if (one && prev?.gain) { prev.gain.gain.setTargetAtTime(0, b.t, 0.012); for (const x of prev.src) x.stop(b.t + 0.12); prev.ends = Math.min(prev.ends, b.t + 0.12); }
      s.live.push(live);
    }
  }
  /** Take a hand to it. */
  private hand(s: Strip, t: number, tau: number): void { s.gone = true; s.todo.length = 0; s.gain.gain.setTargetAtTime(0, t, tau); const e = t + tau * 7; for (const l of s.live) for (const x of l.src) try { x.stop(Math.max(e, l.t)); } catch { /* it had already finished */ } s.ends = Math.min(s.ends, e + s.echo); }

  /** You have moved, or it has been a while. */
  tick(now: number, moved: boolean, until = 0): void {
    for (const s of this.strips) {
      if (s.todo.length) this.feed(s, until || now + AHEAD, !!CUES[s.cue].one);
      if (s.many && s.live.length > 1) s.live = s.live.filter(l => { if (l.ends > now - 0.05 || s.live[s.live.length - 1] === l) return true; this.bank.back(...l.src, l.gain); return false; });
      if (moved && s.at && !s.gone && s.ends - now > 0.25) {
        const w = carry(this.ear, s.at, s.reach), top = Math.min(s.cut, w.top), k = w.gain / (s.was.gain || 1e-6);
        if (k > 1.06 || k < 0.94) { s.was.gain = w.gain; s.gain.gain.setTargetAtTime(s.base * w.gain, now, 0.05); }
        if (s.pan && Math.abs(w.pan - s.was.pan) > 0.015) { s.was.pan = w.pan; s.pan.pan.setTargetAtTime(clamp(w.pan + s.lean, -1, 1), now, 0.04); }
        if (s.lp && Math.abs(Math.log2(top / s.was.top)) > 0.12) { s.was.top = top; s.lp.frequency.setTargetAtTime(top, now, 0.05); }
      }
    }
    if (this.strips.some(s => s.ends < now - 0.05)) this.strips = this.strips.filter(s => { if (s.ends >= now - 0.05) return true; this.drop(s); return false; });
  }
  private drop(s: Strip): void { for (const l of s.live) this.bank.back(...l.src, l.gain); this.bank.back(s.lp, ...s.rest, s.gain, s.pan); s.live = []; }
  /** Everything that was ringing, or was about to. */
  stop(): void { this.era++; for (const s of this.strips) { for (const l of s.live) for (const x of l.src) try { x.stop(); } catch { /* already */ } this.drop(s); } this.strips = []; }
}
