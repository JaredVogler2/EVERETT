// The band, and when it comes in. It plays a phrase at a time and always has
// the next one ready. It does not stop in the middle of a bar: asked to go, it
// goes on to the next bar line, lands on it together, and lets it ring.
import { Fader, pressing, type Bank } from './bank.ts';
import type { Desk } from './desk.ts';
import { clamp } from './dsp.ts';
import type { Foundry, Job, Order } from './foundry.ts';
import { carry, type Ear } from './place.ts';
import { ORDER, uncounted } from './score.ts';
import type { Theme, XYZ } from './types.ts';

export interface ThemeOptions { voices?: number; seconds?: number; detune?: number; at?: XYZ; beats?: readonly number[] }
/** How long each form is, in phrases, so that a piece picked up again later starts at a beginning that has not been heard. */
const FORM: Record<Theme, number> = { band: 8, home: 6, hand: 8, builder: 7, cut: 4, keeper: 4, under: 3 };
/** Seconds: how long somebody will wait for a bar line, how long it takes to write an ending, how long it rings, and the breath before anyone else comes in. */
const PATIENCE = 4.8, WRITE = 0.9, RING = 2.5, BREATH = 0.7, AHEAD = 7, SOON = 1.2;
interface Sheet { n: number; t0: number; secs: number; ends: number; bars: number[]; buf: AudioBuffer; src: AudioBufferSourceNode | null; gain: GainNode | null; fade: Fader | null; over: number }
interface Set_ { theme: Theme; voices: number; detune: number; beats?: readonly number[]; at: XYZ | null; next: number; sheets: Sheet[]; order: Order | null; from: number; over: number; out: GainNode | null; lp: BiquadFilterNode | null; pan: StereoPannerNode | null; was: number; side: number; change: Order | null }

export class Bandstand {
  private readonly bank: Bank; private readonly desk: Desk; private readonly foundry: Foundry; private readonly ear: Ear; private readonly evening: number;
  private sets: Set_[] = []; private readonly heard = new Map<Theme, number>();
  constructor(bank: Bank, desk: Desk, foundry: Foundry, ear: Ear, evening: number) { this.bank = bank; this.desk = desk; this.foundry = foundry; this.ear = ear; this.evening = evening; }
  get active(): number { return this.sets.length; }
  private get on(): Set_ | null { const s = this.sets[this.sets.length - 1]; return s && s.over === Infinity ? s : null; }

  /** How far into the tune they are, in beats, for anybody who is listening and has a foot to tap. Between one bar line and the next it goes evenly, whatever the swing is. */
  get beat(): number | null {
    const s = this.on; if (!s || uncounted(s.theme)) return null; const { ctx } = this.bank, late = 'outputLatency' in ctx ? Number(ctx.outputLatency) || 0 : 0, now = ctx.currentTime - Math.min(0.3, late), p = s.sheets.find(x => x.src && x.over === Infinity && x.t0 <= now && now < x.t0 + x.secs); if (!p) return null;
    const at = now - p.t0; let i = 0; while (i + 1 < p.bars.length && p.bars[i + 1] <= at) i++; const a = p.bars[i], b = p.bars[i + 1] ?? p.secs; return (p.n * p.bars.length + i + clamp((at - a) / Math.max(0.1, b - a), 0, 1)) * 4;
  }

  play(theme: Theme | null, o: ThemeOptions = {}): void {
    const now = this.bank.ctx.currentTime, was = this.on, at: XYZ | null = o.at ? [o.at[0], o.at[1], o.at[2]] : null;
    if (theme && was?.theme === theme) {
      const v = this.count(theme, o.voices), d = Math.max(0, o.detune ?? was.detune), k = o.beats ?? was.beats, same = v === was.voices && d === was.detune && (k === was.beats || (!!k && !!was.beats && k.length === was.beats.length && k.every((b, i) => Math.abs(b - was.beats![i]) < 0.005)));
      if (at) { if (!was.pan) this.stand(was, at); was.at = at; } if (!same) { was.voices = v; was.detune = d; was.beats = k; this.rearrange(was, now); } return;
    }
    let from = now + 0.03; if (was) from = Math.max(from, this.leave(was, now, o.seconds ?? PATIENCE)); else for (const s of this.sets) from = Math.max(from, Math.min(s.over, now + 6));
    if (!theme) return;
    const next = this.heard.get(theme) ?? 0, s: Set_ = { theme, voices: this.count(theme, o.voices), detune: Math.max(0, o.detune ?? 0), beats: o.beats, at: null, next, sheets: [], order: null, from, over: Infinity, out: null, lp: null, pan: null, was: 1, side: 0, change: null };
    if (at) this.stand(s, at); this.sets.push(s); this.ask(s, 0);
  }
  private count(t: Theme, v?: number): number { return v === undefined ? ORDER[t].length : clamp(Math.round(v), 1, ORDER[t].length); }
  private job(s: Set_, n: number, stop?: number): Job { return { of: 'phrase', theme: s.theme, seed: this.evening, n, voices: s.voices, detune: s.detune, knock: s.beats, stop }; }
  /** Put them somewhere: on a stage across the square, with a wall in the way. */
  private stand(s: Set_, at: XYZ): void {
    s.at = at; const w = carry(this.ear, at, 9), begun = s.sheets.some(p => p.gain), out = s.out = this.bank.gain(begun ? 1 : w.gain), lp = s.lp = this.bank.filter('lowpass', begun ? 20000 : w.top), pan = s.pan = this.bank.pan(begun ? 0 : w.pan * 0.6); out.connect(lp); lp.connect(pan); pan.connect(this.desk.music);
    for (const p of s.sheets) if (p.gain) { p.gain.disconnect(); p.gain.connect(out); } if (begun) this.move(s, true); else { s.was = w.gain; s.side = w.pan; }
  }
  private move(s: Set_, all = false): void { if (!s.at || !s.out || !s.lp || !s.pan) return; const w = carry(this.ear, s.at, 9), now = this.bank.ctx.currentTime; if (!all && Math.abs(w.gain / s.was - 1) < 0.05 && Math.abs(w.pan - s.side) < 0.03) return; s.was = w.gain; s.side = w.pan; s.out.gain.setTargetAtTime(w.gain, now, 0.09); s.lp.frequency.setTargetAtTime(w.top, now, 0.09); s.pan.pan.setTargetAtTime(w.pan * 0.6, now, 0.09); }

  private ask(s: Set_, rank: 0 | 1 | 2): void { const n = s.next++; s.order = this.foundry.ask(this.job(s, n), rank, m => { s.order = null; if (!this.sets.includes(s) || s.over < Infinity) return; const last = s.sheets[s.sheets.length - 1], now = this.bank.ctx.currentTime; this.lay(s, n, Math.max(last ? last.t0 + last.secs : s.from, now + 0.05), m); }); if (this.foundry.how === 'now') s.order = null; }
  private lay(s: Set_, n: number, t0: number, m: { secs?: number; ends?: number; bars?: number[] } & Parameters<typeof pressing>[0]): Sheet {
    const sheet: Sheet = { n, t0: this.bank.snap(t0), secs: m.secs ?? 1, ends: m.ends ?? 1, bars: m.bars ?? [0], buf: pressing(m), src: null, gain: null, fade: null, over: Infinity }; s.sheets.push(sheet); s.sheets.sort((a, b) => a.t0 - b.t0); return sheet;
  }
  /** Start reading a sheet, at a moment, from wherever that is on the page. */
  private spin(s: Set_, p: Sheet, at = p.t0, up = 0): void { if (p.src) return; const now = this.bank.ctx.currentTime, t = this.bank.snap(Math.max(at, now + 0.004)); p.gain = this.bank.gain(up ? 0 : 1); p.fade = new Fader(p.gain.gain, up ? 0 : 1); p.src = this.bank.source(p.buf); p.src.connect(p.gain); p.gain.connect(s.out ?? this.desk.music); p.src.start(t, Math.max(0, t - p.t0)); if (up) p.fade.line(1, t, t + up).tell(now); }

  /** Stop, properly. Says when it will be quiet enough for somebody else. */
  private leave(s: Set_, now: number, seconds: number): number {
    s.order?.stop(); s.order = null; s.change?.stop(); s.change = null; const form = FORM[s.theme], here = s.sheets.find(p => p.t0 <= now && now < p.t0 + p.secs), done = here ?? s.sheets[0];
    if (done) this.heard.set(s.theme, Math.ceil((done.n + 1) / form) * form);
    const drop = (from: number) => { for (const p of [...s.sheets]) if (p.t0 >= from - 0.01) this.close(s, p); };
    if (!here || s.sheets.length === 0) { drop(now); s.over = now + 0.05; return now + 0.05; }
    // Already in one of its silences: then this is the end, and it has been for a while.
    if (now > here.t0 + here.ends + 0.4) { drop(now); s.over = here.t0 + here.buf.duration + 0.05; return now + BREATH; }
    if (seconds < 0.5 || s.theme === 'under') { const tau = seconds < 0.5 ? Math.max(0.01, seconds / 4) : Math.min(1.4, seconds / 3); drop(now); this.sink(here, now, now, tau); s.over = now + tau * 7; return now + tau * 3.5; }
    // The next bar line, which may be the first one of a phrase that has not begun. If that phrase begins with a rest, this one was the end anyway.
    const last = here.t0 + here.secs, rests = here.secs - here.ends > 0.05, a = now + WRITE, b = now + Math.max(WRITE + 0.1, seconds), bar = uncounted(s.theme) ? undefined : here.bars.map(x => here.t0 + x).find(t => t >= a && t <= b), edge = bar === undefined && !uncounted(s.theme) && last >= a && last - (rests ? here.secs - here.ends : 0) <= b;
    if (edge) { drop(now + 0.01); s.over = last + RING + 0.6; if (!rests) s.change = this.foundry.ask(this.job(s, here.n + 1, 0), 0, m => { s.change = null; if (this.sets.includes(s)) this.lay(s, here.n + 1, last, m); }); return rests ? here.t0 + here.ends + BREATH : last + RING * 0.6 + BREATH; }
    // If the ending is not written in time they simply stop. It usually is.
    const T = bar ?? now + Math.min(WRITE, seconds); drop(now + 0.01); this.sink(here, now, T - 0.005, 0.1); s.over = T + RING + 0.6;
    s.change = this.foundry.ask(this.job(s, here.n, T - here.t0), 0, m => { s.change = null; const t = this.bank.ctx.currentTime; if (!this.sets.includes(s) || t > T - 0.06 || !here.src) return; this.swap(s, here, m, t + 0.03, 0.03); });
    return T + RING * 0.6 + BREATH;
  }
  private sink(p: Sheet, now: number, t: number, tau: number): void { p.over = t + tau * 8; if (p.fade) { p.fade.slide(0, t, tau).tell(now); } else { p.over = now; } }
  /** Take one sheet away and put another in its place without losing your place. */
  private swap(s: Set_, old: Sheet, m: Parameters<Bandstand['lay']>[3], t: number, secs: number): void { const now = this.bank.ctx.currentTime, fresh = this.lay(s, old.n, old.t0, m); this.spin(s, fresh, t, secs); old.fade?.line(0, t, t + secs).tell(now); old.over = t + secs + 0.02; if (s.over < Infinity) s.over = fresh.t0 + fresh.buf.duration + 0.05; }
  /** Fewer of them, or more, or the piano has been seen to: from the next bar line on. */
  private rearrange(s: Set_, now: number): void {
    s.change?.stop(); s.change = null; s.order?.stop(); s.order = null; const here = s.sheets.find(p => p.t0 <= now && now < p.t0 + p.secs && p.over === Infinity); if (!here) { for (const p of [...s.sheets]) if (!p.src) this.close(s, p); s.next = s.sheets.length ? s.sheets[s.sheets.length - 1].n + 1 : Math.max(0, s.next - 1); this.ask(s, 0); return; }
    for (const p of [...s.sheets]) if (p.t0 > now) this.close(s, p); s.next = here.n + 1; const at = uncounted(s.theme) ? null : here.bars.map(b => here.t0 + b).find(t => t > now + WRITE);
    if (at) s.change = this.foundry.ask(this.job(s, here.n), 0, m => { s.change = null; if (!this.sets.includes(s) || s.over < Infinity || !here.src) return; const t = Math.max(at - 0.03, this.bank.ctx.currentTime + 0.02); if (t < here.t0 + here.ends) this.swap(s, here, m, t, 0.06); });
    this.ask(s, 1);
  }

  tick(now: number, moved: boolean, until = 0): void {
    const soon = until || now + SOON; until ||= now + AHEAD;
    for (const s of [...this.sets]) {
      for (const p of [...s.sheets]) if (now > p.over || now > p.t0 + p.buf.duration + 0.05) this.close(s, p); if (now > s.over) { this.end(s); continue; } if (moved) this.move(s);
      for (const p of [...s.sheets]) if (!p.src && p.t0 < soon && p.over === Infinity) this.spin(s, p);
      if (s.over < Infinity || !this.desk.wantsMusic) continue;
      for (;;) { const last = s.sheets.filter(p => p.over === Infinity).pop(); if (s.order || (last && last.t0 + last.secs > until)) break; this.ask(s, last ? 2 : 0); if (this.foundry.how !== 'now') break; for (const p of s.sheets) if (!p.src && p.t0 < soon) this.spin(s, p); }
    }
  }
  private close(s: Set_, p: Sheet): void { if (p.src) { try { p.src.stop(); } catch { /* already */ } this.bank.back(p.src, p.gain); } s.sheets = s.sheets.filter(x => x !== p); }
  private end(s: Set_): void { s.order?.stop(); s.change?.stop(); for (const p of [...s.sheets]) this.close(s, p); this.bank.back(s.out, s.lp, s.pan); this.sets = this.sets.filter(x => x !== s); }
  stop(): void { for (const s of [...this.sets]) this.end(s); }
}
