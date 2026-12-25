// Turns a script into something that happens in front of you. The script only
// ever says what; how long, from which side and with which hand is up to here.
import { Vector3 } from 'three';
import { DAY } from '../core/clock.ts';
import { clockText } from '../core/clock.ts';
import type { Act, Beat, Gesture, Handle, Tableau, View, Weather } from '../core/scene.ts';
import { setLight } from '../render/look.ts';
import type { Stage } from '../render/stage.ts';
import { look as light } from '../render/look.ts';
import type { Sound, Cue, XYZ } from '../audio/types.ts';
import type { Gait, Grip, OwnHands } from '../render/people/types.ts';
import type { Actors, Person } from './actors.ts';
import { Captions } from './captions.ts';
import type { Eye } from './eye.ts';
import type { Handles } from './handles.ts';
import type { Area } from './layout.ts';
import { clamp, ease, Pulse, smooth, turnBy } from './pulse.ts';
import { inward } from './ground.ts';
import type { TownSet } from './set.ts';
import { Strike, type Tool } from './strike.ts';
import type { Things } from './things.ts';

export interface Crew { stage: Stage; set: TownSet; eye: Eye; actors: Actors; things: Things; hands: OwnHands | null; captions: Captions; handles: Handles; sound: Sound; pulse: Pulse; curtain: Curtain; motion: () => boolean; turns: boolean; ring: (at: Vector3, strong?: number) => void }
export interface Curtain { fade(to: number, s: number): Promise<void>; lids(open: number, s: number): Promise<void>; card(title: string, sub?: string, s?: number): Promise<void> }
type Of<K extends Beat['b']> = Extract<Beat, { b: K }>;
const SETUP = new Set<Beat['b']>(['be', 'thing', 'ride', 'set', 'sky', 'music']);
/** Which parts of the town each place needs before the curtain goes up, and which can follow. */
const NEEDS: Record<string, [Area[], Area[]]> = {
  ferry: [['ferry', 'yard'], ['launch', 'freight', 'landing', 'rise']], yardPier: [['yard', 'ferry', 'launch', 'freight'], ['landing', 'bus']], bus: [['bus', 'landing'], ['rise', 'ferry', 'yard', 'launch']], wrenRoom: [['landing'], ['bus', 'ferry', 'yard', 'launch', 'rise']],
};
const GRIP: Partial<Record<Gesture, Grip>> = { pull: 'wrap', hold: 'wrap', take: 'wrap', put: 'wrap', give: 'pinch', knock: 'fist', turn: 'rest', wind: 'pinch', write: 'pinch', light: 'pinch', peg: 'pinch', tune: 'wrap', crank: 'wrap', steer: 'rest' };

export class Performer {
  private c: Crew; private cut = 0;
  /** Story minutes, moving smoothly. The rules only ever know whole ones. */
  t = 0; private limit = 0; private weather: Weather = 'fair'; private wash = 0; private strike: Strike | null = null;
  playing = false; you = 0; place = ''; scene = '';
  /** Used when something should be looked at while it speaks. */
  private last: View | null = null;
  constructor(crew: Crew) { this.c = crew; }
  set turns(on: boolean) { this.c.turns = on; }

  // ---- where a name is, whoever or whatever it is
  point(h: Handle, out = new Vector3()): Vector3 {
    if (h === 'me') return out.copy(this.c.eye.at).addScaledVector(UPWARD, -.42).addScaledVector(this.c.eye.ahead, .34);
    if (h.startsWith('me.')) return out.copy(this.c.eye.at).addScaledVector(UPWARD, -.5).addScaledVector(this.c.eye.ahead, .3);
    const p = /^p:(\d+)$/.exec(h); if (p) { const pid = Number(p[1]); if (pid === this.you) return this.point('me', out); const e = this.c.actors.point(pid, 'eyes'); return e ? out.copy(e) : out.copy(this.c.set.where('square').at); }
    const w = this.c.set.where(h); out.copy(w.at); if (w.stand) out.y += w.pose === 'sit' ? w.h + .6 : 1.35; return out;
  }
  private xyz(h: Handle): XYZ { const p = this.point(h); return [p.x, p.y, p.z]; }

  // ---- curtain up in the middle of a scene
  async open(v: View, people: Record<number, Person>) {
    this.stop(); const mine = ++this.cut, c = this.c, s = v.stage; c.actors.people = { ...c.actors.people, ...people }; this.enter(s.you.pid, s.place, v.scene); this.t = v.t; this.limit = v.t + .85; this.weather = s.weather;
    const [now, soon] = NEEDS[s.place] ?? [['landing', 'yard', 'ferry'], []]; await c.set.need(...now); if (mine !== this.cut) return; void c.set.need(...soon);
    for (const [id, r] of Object.entries(s.rides)) c.set.trips[id] = r; this.step(0); c.set.update(0, this.t, 0, c.eye.at, c.eye.ahead);
    c.actors.only(new Set(Object.keys(s.cast).map(Number))); for (const [pid, p] of Object.entries(s.cast)) this.stand(Number(pid), p.mark, p);
    c.things.clear(new Set(Object.keys(s.things))); for (const [id, x] of Object.entries(s.things)) void c.things.put(id, x.at, x.state);
    const w = c.set.where(s.you.mark); c.eye.settle(w, s.you.stance, s.you.look ? this.point(s.you.look) : undefined); if (s.you.look) c.eye.attend(() => this.point(s.you.look!), { force: true });
    c.sound.theme((s.music?.theme ?? null) as never, { voices: s.music?.voices }); this.last = v;
  }
  private stand(pid: number, mark: Handle, p: Tableau['cast'][string]) { if (this.c.actors.people[pid]) this.c.actors.put(pid, mark, p); }
  private enter(pid: number, place: string, scene: string) { this.you = pid; this.place = place; this.scene = scene; const c = this.c, p = c.actors.people[pid]; c.actors.you = pid; if (p) { const h = height(p); c.eye.build = { stand: h * .935, torso: h * .45 }; c.hands?.dress(p.look, p.age); } }

  // ---- playing it through
  async play(v: View, people: Record<number, Person>): Promise<boolean> {
    const mine = ++this.cut, c = this.c, b = v.beats; c.actors.people = { ...c.actors.people, ...people }; this.playing = true; this.last = v; c.captions.hold(false);
    const gone = () => mine !== this.cut;
    for (let i = 0; i < b.length; i++) {
      const x = b[i]; if (gone()) return false;
      if (x.b === 'cut') { let j = i + 1; while (j < b.length && (SETUP.has(b[j].b) || (b[j].b === 'do' && (b[j] as Of<'do'>).loop && !(b[j] as Of<'do'>).text))) j++; await this.change(x, b.slice(i + 1, j), v, gone); i = j - 1; continue; }
      // Time and feet move together: running down a pier takes the minute it takes.
      if (x.b === 'clock') { const legs: Promise<unknown>[] = [this.pass(x.t)]; let j = i + 1; while (j < b.length && (b[j].b === 'clock' || (b[j].b === 'me' && (b[j] as Of<'me'>).mark) || (b[j].b === 'go' && (b[j] as Of<'go'>).meanwhile) || b[j].b === 'ride')) { const y = b[j]; if (y.b === 'clock') legs[0] = legs[0].then(() => this.pass(y.t)); else legs.push(this.beat(y, gone)); j++; } await Promise.all(legs); i = j - 1; continue; }
      await this.beat(x, gone);
    }
    if (gone()) return false; this.t = Math.max(this.t, v.t); this.limit = v.t + .85; this.playing = false; return true;
  }
  /** Stop everything at once. Used when the player leaves for another history. */
  stop() { this.cut++; this.passing = false; this.strike = null; this.c.pulse.clear(); this.c.eye.land(); this.c.captions.clear(); this.c.handles.clear(); this.playing = false; }

  private async beat(x: Beat, gone: () => boolean): Promise<void> {
    const c = this.c;
    switch (x.b) {
      case 'say': return this.speak(x, gone);
      case 'think': { const s = c.captions.show({ kind: 'think', text: x.text }); return c.pulse.wait(s + .25); }
      case 'see': { const s = c.captions.show({ kind: 'see', text: x.text }); return s ? c.pulse.wait(s) : c.pulse.wait(.35); }
      case 'hear': return this.hear(x);
      case 'go': {
        if (x.who === this.you) return this.walk(x.to, x.gait === 'run' ? 3.6 : 1.9);
        const p = c.actors.go(x.who, x.to, x.gait as Gait); if (x.text) c.captions.show({ kind: 'see', text: x.text }); return x.meanwhile ? undefined : Promise.race([p, c.pulse.wait(9)]).then(() => {});
      }
      case 'do': { if (x.who === this.you) { if (x.at) await this.reach(x.act as Gesture, x.at, .9); return; } const s = c.actors.act(x.who, x.act, x.at, x.loop, x.s, x.hand); if (x.text) c.captions.show({ kind: 'see', text: x.text }); return x.loop ? undefined : c.pulse.wait(Math.min(s * .5, .8)); }
      case 'be': {
        if (x.out) { c.actors.out(x.who); return; } if (x.who === this.you) return; const a = c.actors.cast.get(x.who);
        if (x.mark && (!a || a.mark !== x.mark)) this.stand(x.who, x.mark, x as never); else if (x.stance && a && a.stance !== x.stance && !a.busy) c.actors.stance(x.who, x.stance);
        if (x.gaze !== undefined) c.actors.gaze(x.who, x.gaze === `p:${this.you}` ? 'me' : x.gaze); if (x.mood) c.actors.mood(x.who, x.mood); return;
      }
      case 'me': return this.me(x);
      case 'thing': { const s = x.text ? c.captions.show({ kind: 'see', text: x.text }) : 0; await c.things.put(x.id, x.at, x.state); return s ? c.pulse.wait(s) : undefined; }
      case 'ride': { const r = { leaves: x.leaves, arrives: x.arrives, from: x.from }; if (x.leaves <= this.t + .01) await Promise.race([c.actors.aboard(x.id), c.pulse.wait(6, false)]); c.set.trips[x.id] = r; return; }
      case 'set': return void c.set.change(x.piece, x.opt);
      case 'clock': return this.pass(x.t);
      case 'sky': this.weather = x.weather; return;
      case 'rest': return c.pulse.wait(x.s);
      case 'card': return c.curtain.card(x.title, x.sub);
      case 'music': c.sound.theme(x.theme as never, { voices: x.voices }); return;
      case 'fade': return x.to === 'clear' ? c.curtain.fade(0, x.s) : x.to === 'under' ? this.sink(x.s) : c.curtain.fade(1, x.s);
      default: return;
    }
  }
  private async speak(x: Of<'say'>, gone: () => boolean) {
    const c = this.c, mine = x.who === this.you, who = x.as ?? c.actors.people[x.who]?.first; const s = c.captions.show({ kind: 'say', text: x.text, who, mine, via: x.via }), a = c.actors.cast.get(x.who);
    if (!mine && a) {
      const p = () => this.point(`p:${x.who}`); a.fig.speak(s * .86, x.via === 'far' ? .9 : x.via === 'low' ? .35 : .6); if (!a.gaze || a.gaze === 'me') c.actors.gaze(x.who, x.to && x.to !== this.you ? `p:${x.to}` : 'me');
      const off = c.eye.off(p()), wide = c.stage.camera.fov * Math.PI / 360 * .82; c.captions.from(off < wide * Math.max(1, c.stage.camera.aspect * .8) ? 0 : this.side(p()));
      // Heads turn to people near enough to talk to. A shout from the deck below does not need a face.
      const near = p().distanceTo(c.eye.at), steep = Math.abs(c.eye.toward(p()).pitch); if (off > wide && near < 14 && (steep < .5 || near < 3) && (!x.via || x.via === 'low') && c.turns) c.eye.attend(p, { rate: 1.7 });
    } else { c.captions.from(0); if (mine && x.to) { const t = c.actors.cast.get(x.to); if (t) { c.actors.gaze(x.to, 'me'); const p = () => this.point(`p:${x.to}`); if (c.eye.off(p()) > .5) c.eye.attend(p, { rate: 1.9 }); } } }
    await c.pulse.wait(s); if (!gone()) await c.pulse.wait(.14);
  }
  private side(p: Vector3): -1 | 1 | 2 { const e = this.c.eye, d = turnBy(e.yaw, e.toward(p).yaw); return Math.abs(d) > 2.4 ? 2 : d > 0 ? -1 : 1; }
  private async hear(x: Of<'hear'>) {
    const c = this.c, at = x.at ? this.xyz(x.at) : undefined, s = x.text ? c.captions.show({ kind: 'hear', text: x.text }) : 0, own = this.rung && x.cue === 'bell'; let span = 0;
    if (x.beats) {
      span = (x.beats[x.beats.length - 1] ?? 0) / 100;
      if (!own) { c.sound.rhythm(x.cue as Cue, x.beats.map(b => b / 100), { at, gain: x.gain, force: x.force }); x.beats.forEach(b => { void c.pulse.wait(b / 100, false).then(() => { if (x.cue === 'bell') { c.set.swing = 1; } if (x.at) c.ring(this.point(x.at), x.gain ?? 1); if (x.at === 'office.window') this.blink('officeLamp'); if (x.at === 'wren.lamp') this.blink('wrenLamp'); }); }); }
    } else c.sound.play(x.cue as Cue, { at, gain: x.gain, force: x.force });
    if (own) { this.rung = false; return c.pulse.wait(.3); }
    await c.pulse.wait(Math.max(s, x.beats ? Math.min(span + .5, 3.4) : .12));
  }
  /** The bell has already sounded under the player's own hand. */
  private rung = false;
  private blink(lamp: string) { this.c.things.lit[lamp] = 0; void this.c.pulse.wait(.16, false).then(() => { this.c.things.lit[lamp] = 1; }); }

  private async me(x: Of<'me'>) {
    const c = this.c; const legs: Promise<unknown>[] = [];
    if (x.mark) { const w = c.set.where(x.mark), d = w.at.distanceTo(c.eye.world()); if (x.stance === 'lie' || (w.pose === 'sit' && d < .4)) { c.eye.settle(w, x.stance ?? 'sit'); } else if (d > .35) legs.push(this.walk(x.mark, d > 12 ? 4.4 : 1.8, x.stance)); else if (x.stance) c.eye.pose(x.stance, w); }
    else if (x.stance) c.eye.pose(x.stance);
    if (x.stance === 'lean' && x.at) c.eye.leanOut(c.set.where(x.at)); else if (x.stance || x.mark) c.eye.leanOut(null);
    if (x.look) { const l = x.look; c.eye.attend(() => this.point(l), { force: true, rate: x.mark ? 1.6 : 2.6 }); legs.push(c.pulse.wait(.7)); }
    if (x.act && x.at && !this.holding) legs.push(this.reach(x.act, x.at, x.s ?? 1.1)); else if (x.act === 'signal') legs.push(this.signal());
    await Promise.all(legs);
  }
  /** Your own legs, along the floor, at the pace the moment needs. */
  async walk(mark: Handle, speed: number, stance?: Tableau['you']['stance']) {
    const c = this.c, w = c.set.where(mark), from = c.eye.world(), f = c.set.ground.floor(from.x, from.z, from.y + .1), end = c.set.ground.floor(w.at.x, w.at.z, w.at.y + .3), way = c.set.ground.way([from.x, f?.y ?? from.y, from.z], [w.at.x, end?.y ?? w.at.y, w.at.z]);
    let l = 0; for (let i = 1; i < way.length; i++) l += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]);
    const frame = c.eye.body === w.body ? w.body : c.set.land, start = c.eye.world(); c.eye.yaw += c.eye.body.deck.ry - frame.deck.ry; c.eye.body = frame; c.eye.feet.set(...inward(frame.deck, start.x, start.y, start.z));
    const s = clamp(l / speed, .5, 11); this.step_ = speed > 3 ? 'run' : 'walk'; await c.eye.travel(way.map(p => inward(frame.deck, ...p)), frame, s); this.step_ = null;
    const n = c.set.where(mark), sit = stance ?? (n.pose === 'sit' ? 'sit' : undefined); if (c.eye.body !== n.body) { c.eye.yaw += c.eye.body.deck.ry - n.body.deck.ry; c.eye.body = n.body; } c.eye.feet.set(...inward(n.body.deck, n.at.x, n.at.y, n.at.z)); if (sit) c.eye.pose(sit, n);
  }
  step_: 'run' | 'walk' | null = null;

  // ---- hands
  holding: Act | null = null;
  private async reach(how: Gesture, at: Handle, s: number) { const h = this.c.hands; if (!h || !this.c.motion()) { await this.c.pulse.wait(Math.min(s, .5)); return; } const side = this.handFor(at); await Promise.race([h.reach(side, this.point(at), GRIP[how] ?? 'rest', { seconds: .42 }), this.c.pulse.wait(.7, false)]); await this.c.pulse.wait(s * .5); void h.leave(side, .5); }
  private handFor(at: Handle): 'L' | 'R' { const d = turnBy(this.c.eye.yaw, this.c.eye.toward(this.point(at)).yaw); return d > .12 ? 'L' : 'R'; }
  private async signal() { const h = this.c.hands; if (!h) return this.c.pulse.wait(.5); const p = this.c.eye.at.clone().addScaledVector(this.c.eye.ahead, .52).addScaledVector(UPWARD, -.06); await Promise.race([h.reach('L', p, 'open', { seconds: .34 }), this.c.pulse.wait(.6, false)]); await this.c.pulse.wait(.8); void h.leave('L', .5); }

  /** Take hold of something you might not go through with. */
  async take(a: Act) {
    this.holding = a; const c = this.c, h = c.hands, at = a.on; c.eye.focus(1); if (at) c.eye.attend(() => this.point(at), { force: true, rate: 3 });
    if (h && at && c.motion()) {
      if (a.how === 'give' && c.things.mine.R) { const p = () => this.c.eye.at.clone().addScaledVector(this.c.eye.ahead, .5).addScaledVector(UPWARD, -.2); await Promise.race([h.reach('R', p(), 'palm', { seconds: .5 }), c.pulse.wait(.8, false)]); const pid = /^p:(\d+)$/.exec(at); if (pid) { c.actors.gaze(Number(pid[1]), 'me'); } }
      else if (a.how === 'signal' || a.how === 'talk') { if (a.on?.includes('radio')) await Promise.race([h.reach('R', this.point(at), 'wrap', { seconds: .5 }), c.pulse.wait(.8, false)]); }
      else await Promise.race([h.reach(a.play === 'bell' ? 'R' : this.handFor(at), this.point(at), GRIP[a.how ?? 'hold'] ?? 'wrap', { seconds: .5 }), c.pulse.wait(.8, false)]);
    }
  }
  /** Changed your mind. */
  release() { this.holding = null; this.strike = null; this.c.eye.focus(0); void this.c.hands?.leave(undefined, .45); }
  done() { this.holding = null; this.c.eye.focus(0); void this.c.pulse.wait(.5, false).then(() => { if (!this.holding) void this.c.hands?.leave(undefined, .6); }); }

  /** Something played with the hands. Resolves with the rhythm once it falls quiet. */
  beatOut(a: Act, lead: readonly number[] | undefined, ondone: (beats: number[]) => void): Strike {
    const c = this.c, tool: Tool = a.play === 'bell' ? 'bell' : a.on === 'wren.lamp' ? 'lamp' : a.play === 'drum' ? 'drum' : 'knock';
    this.strike = new Strike({ tool, lead, quiet: tool === 'bell' ? 1.7 : 1.3, onstrike: (n, by) => {
      const at = a.on ? this.point(a.on) : c.eye.at, p: XYZ = [at.x, at.y, at.z];
      if (tool === 'bell') { c.sound.play('bell', { at: this.xyz('ferry.bell'), force: by === 'hand' ? .8 : .5, seed: n }); c.set.swing = by === 'hand' ? 1 : .6; if (by === 'hand') this.tug = 1; c.ring(this.point('ferry.bell'), 1); this.rung = true; }
      else if (tool === 'lamp') { c.sound.play('switch', { at: p }); this.blink('wrenLamp'); c.ring(at, .8); }
      else { c.sound.play('knock', { at: p, force: by === 'hand' ? .6 : .4, seed: n }); this.tug = 1; c.ring(at, .8); }
    }, ondone: beats => { this.strike = null; ondone(beats); } }); return this.strike;
  }
  private tug = 0;

  // ---- time and light
  private passing = false;
  /** Minutes go by. The river, the sky and the hands of the clock all show it. */
  private async pass(to: number) {
    if (to <= this.t + .001) return; const from = this.t, d = to - from; if (d > 200) { this.t = to; this.limit = to + .85; return; }
    this.limit = to; this.passing = true; const s = clamp(.8 + d * .85, 1.1, 5.4); await this.c.pulse.tween(s, k => { this.t = from + d * (d < 1.6 ? k : smooth(k)); }, true); this.passing = false; this.t = to; this.limit = to + .85; this.c.captions.tick(clockText(to));
  }
  /** Leaving one pair of eyes for another. */
  private async change(x: Of<'cut'>, setup: Beat[], v: View, gone: () => boolean) {
    const c = this.c, first = this.you === 0, before = { you: this.you, t: this.t, at: c.eye.at.clone(), ahead: c.eye.ahead.clone(), body: c.eye.body, feet: c.eye.feet.clone(), yaw: c.eye.yaw, stance: c.eye.stance };
    const [now, soon] = NEEDS[x.place] ?? [['landing', 'yard', 'ferry'], []], near = !first && x.t - before.t > -1.5 && x.t - before.t <= 12 && this.place !== 'under' && x.place !== 'under';
    c.captions.clear(); if (!near && !first) await c.curtain.fade(1, .8);
    await c.set.need(...now); if (gone()) return; void c.set.need(...soon);
    for (const s of setup) if (s.b === 'ride') c.set.trips[s.id] = { leaves: s.leaves, arrives: s.arrives, from: s.from };
    const here = new Set<number>([x.who]); for (const s of setup) if (s.b === 'be' && s.mark) here.add(s.who);
    this.enter(x.who, x.place, v.scene); c.set.update(0, near ? this.t : x.t, 0, c.eye.at, c.eye.ahead);
    if (near) {
      // Whoever we were stays where they are, and can be seen from outside.
      if (c.actors.people[before.you]) { const a = c.actors.put(before.you, this.lastMark ?? x.mark, { stance: before.stance }); const p = before.feet; before.body.group.add(a.fig.root); a.body = before.body; a.fig.place(p, before.yaw, before.stance, c.eye.seated ? .46 : 0); a.fig.gaze(null); c.actors.you = 0; }
      for (const s of setup) if (s.b === 'be' && s.mark && !(s.who === before.you)) this.stand(s.who, s.mark, s as never); this.stand(x.who, x.mark, { mark: x.mark, stance: x.stance }); for (const s of setup) if (s.b !== 'ride') { if (s.b === 'be' && s.mark && s.who !== before.you) continue; await this.beat(s, gone); }
      await this.fly(x, before, gone);
    } else {
      this.t = x.t; this.limit = x.t + .85; c.actors.only(here); for (const s of setup) if (s.b !== 'ride') await this.beat(s, gone);
      const w = c.set.where(x.mark); c.eye.settle(w, x.stance ?? 'stand', x.look ? this.point(x.look) : undefined);
    }
    if (gone()) return; c.actors.only(here); c.actors.you = x.who; const me = c.actors.cast.get(x.who); if (me) c.actors.out(x.who);
    this.t = Math.max(this.t, x.t); this.limit = x.t + .85; this.lastMark = x.mark; if (x.look) c.eye.attend(() => this.point(x.look!), { force: true, hold: false });
    if (x.title) await c.curtain.card(x.title, undefined, first ? 0 : 3); else if (!near) await c.curtain.fade(0, .9); c.captions.tick(clockText(x.t));
  }
  private lastMark: Handle | null = null;
  /** The same minute, from the other side. The camera goes with the sound that both of them heard. */
  private async fly(x: Of<'cut'>, from: { at: Vector3; ahead: Vector3; t: number; you: number }, gone: () => boolean) {
    const c = this.c, w = c.set.where(x.mark), lying = x.stance === 'lie';
    if (!c.motion()) { await c.curtain.fade(1, .35); this.t = x.t; c.eye.settle(w, x.stance ?? 'stand', x.look ? this.point(x.look) : undefined); await c.curtain.fade(0, .5); return; }
    c.set.update(0, x.t, 0, c.eye.at, c.eye.ahead); c.eye.settle(w, x.stance ?? 'stand', x.look ? this.point(x.look) : undefined); const eyes = c.eye.at.clone(), facing = c.eye.ahead.clone(); facing.y = 0; facing.normalize(); const right = new Vector3(-facing.z, 0, facing.x);
    c.set.update(0, this.t, 0, from.at, from.ahead);
    const span = from.at.distanceTo(eyes), lift = clamp(span * .055, 1.2, 20), mid = from.at.clone().lerp(eyes, .5); mid.y = Math.max(from.at.y, eyes.y) + lift;
    const crowd = (s: number) => { const p = eyes.clone().addScaledVector(right, s * 1.05); let n = 0; for (const a of c.actors.cast.values()) if (a.pid !== x.who) { const q = c.actors.point(a.pid, 'eyes'); if (q && q.distanceTo(p) < 1.1) n++; } return n; }, side = crowd(1) <= crowd(-1) ? 1 : -1;
    const points = [from.at.clone(), from.at.clone().addScaledVector(from.ahead, 1.4).add(new Vector3(0, .5, 0)), mid], looks = [from.at.clone().addScaledVector(from.ahead, 8), eyes.clone(), eyes.clone()];
    if (lying) points.push(eyes.clone().addScaledVector(UPWARD, 1.5).addScaledVector(facing, 1.2)); else {
      const back = from.at.clone().sub(eyes); back.y = 0; const facingUs = back.normalize().dot(facing) > .1;
      if (facingUs) points.push(eyes.clone().addScaledVector(facing, 2.6).addScaledVector(right, side * .5).addScaledVector(UPWARD, .1), eyes.clone().addScaledVector(right, side * .85).addScaledVector(facing, .1).addScaledVector(UPWARD, .06)); points.push(eyes.clone().addScaledVector(facing, -1.05).addScaledVector(right, side * .3).addScaledVector(UPWARD, .16));
    }
    const ahead = eyes.clone().addScaledVector(facing, 7); looks.push(...(lying ? [eyes.clone()] : [eyes.clone(), ahead, ahead])); points.push(eyes);
    const s = clamp(3 + span / 95, 3.4, 8.2), t0 = this.t, d = Math.max(0, x.t - t0); this.limit = Math.max(x.t, this.limit); c.sound.play('soft', { gain: .4 });
    await c.eye.fly(points, looks, s, k => {
      this.t = t0 + d * k; const me = c.actors.cast.get(x.who); if (me) { const e = me.fig.point('eyes'); me.fig.root.visible = e.distanceTo(c.stage.camera.position) > .55 && k < .985; } const old = c.actors.cast.get(from.you); if (old && old.pid !== x.who) old.fig.root.visible = c.stage.camera.position.distanceTo(from.at) > .8;
      if (lying && k > .93) light.uFade.value = clamp((k - .93) / .06, 0, 1);
    });
    if (gone()) return; if (lying) { light.uFade.value = 1; await c.curtain.lids(1, 1.6); }
  }
  private async sink(s: number) { await this.c.pulse.tween(s, k => { light.uTintWash.value.set(.004, .02, .03, smooth(k)); }); }

  // ---- every frame
  step(dt: number) {
    // Between questions the world drifts on, but never as far as the next minute.
    if (!this.passing && this.t < this.limit) this.t = Math.min(this.limit, this.t + dt / 60 * (this.holding ? .35 : 1));
    this.tug *= Math.exp(-dt * 7); this.c.set.pull += (this.tug - this.c.set.pull) * ease(24, dt); if (this.strike) { this.strike.tick(performance.now()); if (this.holding?.play === 'bell' && this.c.hands && this.tug > .02) void 0; }
    const day = Math.floor(this.t / DAY); setLight(this.t - day * DAY, day % 365, this.weather);
  }
}
const UPWARD = new Vector3(0, 1, 0);
/** Children are smaller. Kept in step with the figures. */
export const height = (p: Person): number => p.age >= 18 ? p.look.h : p.look.h * (.42 + .58 * Math.min(1, (p.age + 1) / 18));
