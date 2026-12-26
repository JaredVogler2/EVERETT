// Sounds that stay. Eight seconds at a time are fetched and laid end to end,
// and since every stretch agrees with the next about what they share, nobody
// can hear where. When a place changes its mind (the shop fills, you come in
// out of the rain) a second reel is started at the same moment and the first
// is taken away.
import { word } from '../core/dice.ts';
import { Fader, pressing, Reel, type Bank } from './bank.ts';
import { BEDS, plain, SHARED, STRETCH, type Lasting } from './beds.ts';
import type { Wanted } from './beds/stretch.ts';
import type { Desk } from './desk.ts';
import { clamp } from './dsp.ts';
import type { Foundry, Order } from './foundry.ts';
import { semis } from './kin.ts';
import { carry, type Ear } from './place.ts';
import type { Bed, Held, XYZ } from './types.ts';

export interface BedOptions { at?: XYZ; gain?: number; pitch?: number; busy?: number }
/** Seconds of the first stretch, so that there is something to hear soon; how far ahead the next is asked for; how long one reel takes to give way to another. */
const QUICK = 2.4, AHEAD = 6, SOON = 1.2, SWAP = 0.6;
/** Something under your feet, or in front of your nose, is neither dull nor to one side, and gets nothing that would make it so until you walk off. */
const DULL = 10000, ASIDE = 0.03;
/** One that starts at its beginning. Everything else is already going on when you arrive. */
const ONCE: readonly Bed[] = ['train'];
interface Piece { a: number; b: number; buf: AudioBuffer | null; src: AudioBufferSourceNode | null; begins: number; order: Order | null }
interface Lane { want: Wanted; reel: Reel | null; from: number; pieces: Piece[]; gain: GainNode; pan: StereoPannerNode | null; lp: BiquadFilterNode | null; fade: Fader; was: { k: number; pan: number; top: number }; over: number }

export class Staying implements Held {
  readonly name: Bed; private readonly b: Lasting; private readonly bank: Bank; private readonly desk: Desk; private readonly foundry: Foundry; private readonly ear: Ear; private readonly seed: number;
  private lanes: Lane[] = []; private gain: number; private at: XYZ | null; private pitch: number; private busy: number; private until = 0; private closing = Infinity; private turned = -1; private shifted = false; gone = false;
  constructor(name: Bed, o: BedOptions, w: { bank: Bank; desk: Desk; foundry: Foundry; ear: Ear; seed: string }) {
    this.name = name; this.b = BEDS[name]; this.bank = w.bank; this.desk = w.desk; this.foundry = w.foundry; this.ear = w.ear; this.seed = word(`${w.seed}/${name}`);
    this.gain = clamp(o.gain ?? 1, 0, 2); this.at = o.at ? [o.at[0], o.at[1], o.at[2]] : null; this.pitch = o.pitch ?? 0; this.busy = clamp(o.busy ?? 0.5, 0, 1); this.lane(null, 0.9);
  }
  private wanted(): Wanted { return plain(this.b.busy ? Math.round(this.busy * 16) / 16 : 0.5, this.b.room ? this.ear.room : 'open', this.seed); }
  /** Where it is, as a level and a direction. */
  private place(): { k: number; pan: number; top: number; loose: number } { const w = carry(this.ear, this.at ?? undefined, this.b.reach, this.name === 'under'); return { k: this.gain * w.gain, pan: w.pan * (this.b.wide ? 0.5 : 1), top: w.top, loose: w.loose }; }
  private lane(old: Lane | null, secs: number): void {
    const { bank, desk } = this, p = this.place(), gain = bank.gain(0), lp = p.top < DULL ? bank.filter('lowpass', p.top) : null, pan = Math.abs(p.pan) > ASIDE ? bank.pan(p.pan) : null, end = pan ?? gain; if (lp) lp.connect(gain); if (pan) gain.connect(pan);
    end.connect(desk.beds); if (this.b.wet >= 0.3 && !(this.at && this.ear.room === 'open')) end.connect(desk.near);
    const l: Lane = { want: this.wanted(), reel: old?.reel?.copy() ?? null, from: 0, pieces: [], gain, lp, pan, fade: new Fader(gain.gain, 0), was: p, over: Infinity }; this.lanes.push(l);
    // Nobody knows exactly when the first stretch will arrive, so the clock starts when it does.
    const now = bank.ctx.currentTime, soon = this.foundry.how === 'now' ? 0.01 : 0.12; l.from = l.reel ? l.reel.pos(now + soon) : ONCE.includes(this.name) ? 0 : 20 + (this.seed % 5400) / 9;
    this.order(l, l.from, QUICK, false, () => {
      const t = bank.ctx.currentTime + 0.012; if (!l.reel) l.reel = new Reel(t, l.from, semis(this.pitch));
      const up = Math.max(t, l.reel.when(l.from)), w = this.place(); l.was = { ...l.was, k: w.k }; l.fade.line(w.k, up, up + secs).tell(bank.ctx.currentTime); this.until = Math.max(this.until, up + secs);
      if (old) { old.fade.line(0, up, up + secs).tell(bank.ctx.currentTime); old.over = up + secs + 0.02; }
    });
  }
  private order(l: Lane, a: number, secs: number, rise: boolean, first?: () => void): void {
    const p: Piece = { a, b: a + secs, buf: null, src: null, begins: 0, order: null }; l.pieces.push(p);
    p.order = this.foundry.ask({ of: 'bed', bed: this.name, t0: a, secs: secs + SHARED, lap: SHARED, rise, want: l.want }, first ? 0 : 1, m => { p.order = null; if (this.gone || !this.lanes.includes(l)) return; p.buf = pressing(m); if (first) { first(); this.spin(l, p); } });
  }
  private spin(l: Lane, p: Piece): void {
    if (!p.buf || !l.reel) return; const now = this.bank.ctx.currentTime, r = l.reel, t = r.when(p.a), src = this.bank.source(p.buf); r.drive(src.playbackRate, now); src.connect(l.lp ?? l.gain);
    if (t >= now + 0.003) { p.begins = this.bank.snap(t); src.start(p.begins); } else { p.begins = this.bank.snap(now + 0.01); const off = r.pos(p.begins) - p.a; src.start(p.begins, Math.min(Math.max(0, off), p.buf.duration)); }
    p.src = src;
  }

  set(o: BedOptions, seconds = 0.4): void {
    if (this.gone || this.closing < Infinity) return; const now = this.bank.ctx.currentTime;
    if (o.at) { this.at = [o.at[0], o.at[1], o.at[2]]; this.shifted = true; }
    if (o.busy !== undefined) this.busy = clamp(o.busy, 0, 1);
    if (o.pitch !== undefined && o.pitch !== this.pitch) { this.pitch = o.pitch; for (const l of this.lanes) if (l.reel) { l.reel.bend(now, semis(o.pitch), seconds); for (const p of l.pieces) if (p.src) { if (p.begins > now + 0.02) { p.src.stop(); this.bank.back(p.src); p.src = null; this.spin(l, p); } else l.reel.drive(p.src.playbackRate, now); } } }
    if (o.gain !== undefined && o.gain !== this.gain) { this.gain = clamp(o.gain, 0, 2); this.until = now + Math.max(0.02, seconds); this.settle(now, true); }
  }
  /** Bring the lanes to where they ought to be: by the time that was asked for, or gently, if it is only you who moved. */
  private settle(now: number, asked: boolean): void {
    const w = this.place(), l = this.lanes[this.lanes.length - 1]; if (!l?.reel || l.over < Infinity) return;
    const far = Math.abs(w.k - l.was.k) > 0.05 * Math.max(w.k, l.was.k) + 1e-5; if (asked || far) { l.was = { ...l.was, k: w.k }; if (now < this.until) l.fade.line(w.k, now, this.until).tell(now); else l.fade.slide(w.k, now, 0.09).tell(now); }
    if (l.pan && Math.abs(w.pan - l.was.pan) > 0.012) { l.was = { ...l.was, pan: w.pan }; l.pan.pan.setTargetAtTime(w.pan, now, 0.06); }
    if (l.lp && Math.abs(Math.log2(w.top / l.was.top)) > 0.1) { l.was = { ...l.was, top: w.top }; l.lp.frequency.setTargetAtTime(w.top, now, 0.07); }
  }
  stop(seconds = 1.2): void {
    if (this.gone || this.closing < Infinity) return; const now = this.bank.ctx.currentTime, e = now + Math.max(0.03, seconds); this.closing = e + 0.02; for (const l of this.lanes) { l.fade.line(0, now, Math.min(e, l.over)).tell(now); for (const p of l.pieces) { p.order?.stop(); p.order = null; } }
  }

  tick(now: number, moved: boolean, until = 0): void {
    const soon = until || now + SOON; until ||= now + AHEAD;
    if (this.gone) return; if (now >= this.closing) { this.end(); return; } if (this.closing < Infinity && this.closing <= until) return;
    for (const l of [...this.lanes]) {
      if (now > l.over) { this.lose(l); continue; }
      // Fetch what comes next, and put away what has been heard.
      if (l.reel && l.over === Infinity) for (let last = l.pieces[l.pieces.length - 1]; last && l.reel.when(last.b) < until; last = l.pieces[l.pieces.length - 1]) { if (!last.buf) break; this.order(l, last.b, STRETCH, true); }
      for (const p of l.pieces) if (l.reel && p.buf && !p.src && l.over === Infinity && l.reel.when(p.a) < soon) this.spin(l, p);
      while (l.reel && l.pieces.length > 1 && l.pieces[0].src && l.reel.when(l.pieces[0].b + SHARED) < now - 0.05) { this.bank.back(l.pieces.shift()!.src); }
    }
    // You have moved, or it has.
    if (moved || this.shifted || now < this.until) { this.shifted = false; this.settle(now, false); }
    // It has changed. Not too often, and only when it is worth it.
    const l = this.lanes[this.lanes.length - 1], w = this.wanted(); if (!l?.reel || this.lanes.length > 1 || now - this.turned < 0.9) return; const p = this.place();
    if (w.room !== l.want.room || Math.abs(w.busy - l.want.busy) > 0.05 || !l.lp && p.top < DULL || !l.pan && Math.abs(p.pan) > ASIDE) { this.turned = now; this.lane(l, SWAP); }
  }
  private lose(l: Lane): void { for (const p of l.pieces) { p.order?.stop(); if (p.src) { try { p.src.stop(); } catch { /* already */ } this.bank.back(p.src); } } this.bank.back(l.lp, l.gain, l.pan); this.lanes = this.lanes.filter(x => x !== l); }
  end(): void { if (this.gone) return; this.gone = true; for (const l of [...this.lanes]) this.lose(l); }
}
