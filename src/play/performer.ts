// Turns a script into something that happens in front of you. The script only
// ever says what; how long, from which side and with which hand is up to here.
import { Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import { clockText, DAY, yearOf } from '../core/clock.ts';
import type { Act, Beat, Gesture, Handle, Pair, Tableau, View, Weather } from '../core/scene.ts';
import { setLight } from '../render/look.ts';
import type { Stage } from '../render/stage.ts';
import { look as light } from '../render/look.ts';
import type { Sound, Cue, XYZ } from '../audio/types.ts';
import type { Hands } from '../render/people/own.ts';
import type { Gait, Grip } from '../render/people/types.ts';
import type { Options } from '../render/pieces/index.ts';
import type { Actors, Person } from './actors.ts';
import { Captions } from './captions.ts';
import type { Eye } from './eye.ts';
import type { Handles } from './handles.ts';
import { headOf } from './print.ts';
import { clamp, ease, Pulse, smooth, turnBy } from './pulse.ts';
import { inward } from './ground.ts';
import { CLOSE } from './layout.ts';
import { Between, SEALED } from './between.ts';
import type { Plate } from './plate.ts';
import type { Seam } from './seam.ts';
import type { TownSet } from './set.ts';
import type { Bench, Toy } from './toys.ts';
import { pecking, type Things } from './things.ts';
import { PECK } from '../render/props/rigs.ts';

export interface Crew { stage: Stage; set: TownSet; eye: Eye; actors: Actors; things: Things; hands: Hands | null; captions: Captions; handles: Handles; sound: Sound; pulse: Pulse; curtain: Curtain; motion: () => boolean; turns: boolean; ring: (at: Vector3, strong?: number) => void; plate: Plate; seam: Seam; /** How much of the foot of the picture has words over it, pixels. */ foot?: () => number }
export type V3 = [number, number, number];
export interface Curtain { fade(to: number, s: number): Promise<void>; lids(open: number, s: number): Promise<void>; card(title: string, sub?: string, s?: number, until?: Promise<unknown> | null): Promise<void>; /** Whether it is knitted. */ readonly wool: boolean; soften(hue: V3, k: number): void; knit(hue: V3, s: number): Promise<void> }
/** Wool for the curtain: yours, and the other one's. */
export const YARN: V3 = [.52, .036, .012], SPUN: V3 = [.72, .41, .115];
type Of<K extends Beat['b']> = Extract<Beat, { b: K }>;
const SETUP = new Set<Beat['b']>(['be', 'thing', 'ride', 'set', 'sky', 'music']);
/** Cold river, and a lamp from very close up. */
const DEEP: V3 = [.004, .02, .03], WARM: V3 = [1.5, 1.02, .52];
/** Handles that aren't the bird's: which thing goes round, how thick its grip is, and what you're watching while you do it. */
const ARMS: Record<Handle, { id: string; size: number; see: Handle; far: number }> = { 'mud.crank': { id: 'winchArm', size: .052, see: 'mud.nose', far: .042 }, 'repair.crank': { id: 'dynamoArm', size: .03, see: 'repair.dots2', far: .2 } };
const GRIP: Partial<Record<Gesture, Grip>> = { pull: 'wrap', hold: 'wrap', take: 'wrap', put: 'wrap', give: 'pinch', knock: 'fist', turn: 'rest', wind: 'pinch', write: 'pinch', light: 'pinch', peg: 'pinch', tune: 'wrap', crank: 'wrap', steer: 'rest' };

export class Performer {
  readonly c: Crew; private cut = 0; /** The table on the bed of the river, and everything that can be seen from it. */ readonly between: Between;
  /** Story minutes, moving smoothly. The rules only ever know whole ones. */
  t = 0; limit = 0; weather: Weather = 'fair'; private started = false;
  playing = false; you = 0; place = ''; scene = '';
  /** Where a loose thread hangs, if there is one. */ readonly end = new Vector3();
  /** Used when something should be looked at while it speaks. */
  private last: View | null = null;
  constructor(crew: Crew) { this.c = crew; this.between = new Between(this); }
  set turns(on: boolean) { this.c.turns = on; }

  // ---- where a name is, whoever or whatever it is
  point(h: Handle, out = new Vector3()): Vector3 {
    if (h === 'me') return out.copy(this.c.eye.at).addScaledVector(UPWARD, -.42).addScaledVector(this.c.eye.ahead, .34);
    if (h.startsWith('me.')) return out.copy(this.c.eye.at).addScaledVector(UPWARD, -.5).addScaledVector(this.c.eye.ahead, .3);
    if (h === 'loom.at') return out.copy(this.end); if (h === 'under.desk') return this.c.set.deep.where(h, out); if (h.startsWith('chart:')) { const at = this.point(h.slice(6), out); return this.c.set.deep.desk.chart(at.x, at.z, out); }
    const p = /^p:(\d+)$/.exec(h); if (p) { const pid = Number(p[1]); if (pid === this.you) return this.point('me', out); const e = this.c.actors.point(pid, 'eyes'); return e ? out.copy(e) : out.copy(this.c.set.where('square').at); }
    const w = this.c.set.where(h); out.copy(w.at); if (w.stand) out.y += w.pose === 'sit' ? w.h + .6 : 1.35; return out;
  }
  /** Where the eyes go when they are told to look at it. */
  sight(h: Handle, out = new Vector3()): Vector3 { return h.startsWith('under.desk') ? this.c.set.deep.desk.glance(h.slice(11), out) : this.point(h, out); }
  /** Somewhere to tie a thread. To a person, it's round the wrist. */
  knot(h: Handle, out = new Vector3()): Vector3 { if (h.startsWith('under.desk.')) return this.c.set.deep.desk.where(h.slice(11), out, true); this.point(h, out); if (h.startsWith('p:')) out.y -= .62; else if (!h.includes(':') && !h.startsWith('under.') && this.c.set.where(h).stand) out.y -= .3; return out; }
  /** What a thread could be wound round: somebody's wrist, whichever of them is more in the picture, or the thing itself. */
  wrist(h: Handle): () => Vector3 {
    const p = /^p:(\d+)$/.exec(h), out = new Vector3(), a = this.c.actors, e = this.c.eye; if (!p) return () => this.point(h, out); const pid = Number(p[1]), seen = (n: 'handL' | 'handR') => { const q = a.point(pid, n); return q ? out.copy(q).sub(e.at).normalize().dot(e.ahead) : -2; }, hand = seen('handL') > seen('handR') ? 'handL' : 'handR';
    return () => { const q = a.point(pid, hand); return q ? out.copy(q) : this.point(h, out); };
  }
  /** Somebody's face and what they have in their hand, in one picture. */
  both(h: Handle): () => Vector3 { const hand = this.wrist(h), out = new Vector3(), p = /^p:(\d+)$/.exec(h); return () => { const q = p && this.c.actors.point(Number(p[1]), 'eyes'); return q ? out.copy(q).lerp(hand(), .5) : out.copy(hand()); }; }
  private xyz(h: Handle): XYZ { const p = this.point(h); return [p.x, p.y, p.z]; }

  // ---- curtain up in the middle of a scene
  async open(v: View, people: Record<number, Person>) {
    this.stop(); const mine = ++this.cut, c = this.c, s = v.stage; c.actors.people = { ...c.actors.people, ...people }; this.started = true; this.enter(s.you.pid, s.place, v.scene); this.t = v.t; this.limit = v.t + .85; this.weather = s.weather; this.signs(v);
    await this.stand_(s, v.t, v.scene, () => mine !== this.cut); if (mine !== this.cut) return; void c.set.soon(s.place); this.limit = v.t + .85; if (v.scene === 'bench') { if (s.place === 'under') c.set.deep.desk.open = true; for (const [k, o] of Object.entries(s.sets)) this.between.set(k, o); if (s.note) c.plate.show(s.note); }
    const w = c.set.where(s.you.mark), deep = s.place === 'under' && v.scene !== 'bench'; c.eye.settle(w, s.you.stance === 'stand' && w.pose === 'sit' ? 'sit' : s.you.stance, deep ? c.set.deep.where('under.ahead') : s.you.look ? this.point(s.you.look) : undefined); if (s.you.look && !deep) c.eye.attend(() => this.point(s.you.look!), { force: true });
    this.lastMark = s.you.mark; c.sound.theme((s.music?.theme ?? null) as never, { voices: s.music?.voices }); this.last = v;
  }
  /** Everybody and everything the way a tableau has them, all at once. Whoever is looking stays where they are. */
  async stand_(s: Tableau, t: number, scene: string, gone: () => boolean): Promise<void> {
    const c = this.c, cast = Object.keys(s.cast).map(Number); this.enter(s.you.pid, s.place, scene); this.t = this.limit = t; this.weather = s.weather; c.set.forget(); c.set.asOf(t); await Promise.all([c.set.scene(s.place, yearOf(t), Object.entries(s.sets)), c.actors.ready(cast)]); if (gone()) return;
    light.uMemory.value = s.sets.memory?.on ? 1 : 0; for (const [id, r] of Object.entries(s.rides)) c.set.trips[id] = r; this.step(0); c.set.update(0, t, 0, c.eye.at, c.eye.ahead);
    c.actors.only(new Set(cast)); for (const [pid, p] of Object.entries(s.cast)) this.stand(Number(pid), p.mark, p); c.things.clear(new Set(Object.keys(s.things))); for (const [id, x] of Object.entries(s.things)) void c.things.put(id, x.at, x.state);
  }
  private stand(pid: number, mark: Handle, p: Tableau['cast'][string]) { if (this.c.actors.people[pid]) this.c.actors.put(pid, mark, p); }
  enter(pid: number, place: string, scene: string) {
    this.you = pid; this.place = place; this.scene = scene; const c = this.c, p = c.actors.people[pid]; c.actors.you = pid; if (c.hands) c.hands.root.visible = !!p;
    // Between people there is no body to speak of: a pair of eyes, a little under two metres of them.
    if (p) { const h = height(p); c.eye.build = { stand: h * .935, torso: h * .45 }; c.hands?.dress(p.look, p.age, p.seed); } else c.eye.build = { stand: 1.5, torso: .7 };
  }
  /** Down there, whatever could be taken hold of is already hanging in the light before anybody says so. */
  signs(v: View) { this.c.set.deep.offer(v.acts.map(a => a.on ?? '').filter(on => on.startsWith('under.') && on !== 'under.hull')); }

  // ---- playing it through
  async play(v: View, people: Record<number, Person>): Promise<boolean> {
    const mine = ++this.cut, c = this.c, b = v.beats; c.actors.people = { ...c.actors.people, ...people }; this.playing = true; this.last = v; c.captions.hold(false); if (this.place === 'under') this.signs(v);
    const gone = () => mine !== this.cut;
    for (let i = 0; i < b.length; i++) {
      const x = b[i]; if (gone()) return false;
      if (x.b === 'cut') { let j = i + 1; while (j < b.length && (SETUP.has(b[j].b) || (b[j].b === 'do' && (b[j] as Of<'do'>).loop && !(b[j] as Of<'do'>).text))) j++; await (v.scene === 'bench' ? this.between.cut(x, b.slice(i + 1, j), v, gone) : this.change(x, b.slice(i + 1, j), v, gone)); i = j - 1; continue; }
      // Time and feet move together: running down a pier takes the minute it takes.
      if (x.b === 'clock') { const legs: Promise<unknown>[] = [this.pass(x.t)]; let j = i + 1; while (j < b.length && (b[j].b === 'clock' || (b[j].b === 'me' && (b[j] as Of<'me'>).mark) || (b[j].b === 'go' && (b[j] as Of<'go'>).meanwhile) || b[j].b === 'ride')) { const y = b[j]; if (y.b === 'clock') legs[0] = legs[0].then(() => this.pass(y.t)); else legs.push(this.beat(y, gone)); j++; } await Promise.all(legs); i = j - 1; continue; }
      await this.beat(x, gone);
    }
    if (gone()) return false; if (v.pair) { await this.between.compare(v, gone); if (gone()) return false; } else if (v.scene === 'bench') { this.t = v.t; this.limit = this.place === 'under' ? v.t : v.t + .85; } else { this.t = Math.max(this.t, v.t); this.limit = v.t + .85; } this.playing = false; return true;
  }
  /** Up from the table. If they found another way for it to go, that is seen once more before they are in it. */
  async surface(v: View, people: Record<number, Person>, found: Pair | null): Promise<boolean> { this.stop(); const mine = ++this.cut, gone = () => mine !== this.cut; this.playing = true; this.last = v; await this.between.surface(v, people, found, gone); if (gone()) return false; this.playing = false; return true; }
  /** The window has changed shape. */
  refit() { const mine = this.cut; void this.between.again(() => mine !== this.cut || this.playing); }
  /** Stop everything at once. Used when the player leaves for another history. */
  stop() { this.clearWash(); this.cut++; this.passing = false; this.loose(); this.c.pulse.clear(); this.c.eye.land(); this.c.captions.clear(); this.c.handles.clear(); this.c.plate.clear(); this.c.seam.clear(); this.c.eye.steady = false; this.between.thread.cut(); this.playing = false; }

  async beat(x: Beat, gone: () => boolean): Promise<void> {
    const c = this.c;
    switch (x.b) {
      case 'say': return this.speak(x, gone);
      case 'think': { const s = c.captions.show({ kind: 'think', text: x.text }); return c.captions.read(c.pulse, s + .25); }
      case 'see': { const s = c.captions.show({ kind: 'see', text: x.text }); return c.captions.read(c.pulse, s || .35); }
      case 'hear': return this.hear(x);
      case 'go': {
        if (x.who === this.you) return this.walk(x.to, x.gait === 'run' ? 3.6 : 1.9);
        const p = c.actors.go(x.who, x.to, x.gait as Gait); if (x.text) c.captions.show({ kind: 'see', text: x.text }); return x.meanwhile ? c.captions.read(c.pulse, 0) : Promise.race([p, c.pulse.wait(9)]).then(() => c.captions.read(c.pulse, 0));
      }
      case 'do': { if (x.who === this.you) { if (x.at) await this.reach(x.act as Gesture, x.at, .9); return; } const s = c.actors.act(x.who, x.act, x.at, x.loop, x.s, x.hand); if (x.text) c.captions.show({ kind: 'see', text: x.text }); return c.pulse.wait(x.loop ? 0 : Math.min(s * .5, .8)).then(() => c.captions.read(c.pulse, 0)); }
      case 'be': {
        if (x.out) { c.actors.out(x.who); return; } if (x.who === this.you) return; const a = c.actors.cast.get(x.who);
        if (x.mark && (!a || a.mark !== x.mark)) this.stand(x.who, x.mark, x as never); else if (x.stance && a && a.stance !== x.stance && !a.busy) c.actors.stance(x.who, x.stance);
        if (x.gaze !== undefined) c.actors.gaze(x.who, x.gaze === `p:${this.you}` ? 'me' : x.gaze); if (x.mood) c.actors.mood(x.who, x.mood); return;
      }
      case 'me': return this.me(x);
      case 'thing': { const s = x.text ? c.captions.show({ kind: 'see', text: x.text }) : 0; await c.things.put(x.id, x.at, x.state); if (x.id === 'yardLamp' && x.state === 'mad') void this.rave('officeLamp'); return c.captions.read(c.pulse, s); }
      case 'ride': { const r = { leaves: x.leaves, arrives: x.arrives, from: x.from }; if (x.leaves <= this.t + .01) await Promise.race([c.actors.aboard(x.id), c.pulse.wait(6, false)]); c.set.trips[x.id] = r; return; }
      case 'set': if (this.between.set(x.piece, x.opt)) return; if (x.piece === 'memory') { void this.remember(!!x.opt.on, 1.9); return c.pulse.wait(x.opt.on ? 0 : .5); } return void c.set.change(x.piece, x.opt);
      case 'clock': return this.pass(x.t);
      case 'sky': this.weather = x.weather; return;
      case 'rest': return c.pulse.wait(x.s);
      case 'card': return c.curtain.card(x.title, x.sub);
      case 'music': c.sound.theme(x.theme as never, { voices: x.voices }); return;
      case 'note': c.plate.show(x.rows); for (const r of x.rows) c.captions.note({ kind: 'note', who: headOf(r), text: r.text }); return;
      case 'fade': return x.to === 'clear' ? c.curtain.fade(0, x.s) : x.to === 'under' ? this.sink(x.s) : this.place === 'under' ? this.rise(x.s) : c.curtain.fade(1, x.s);
      default: return;
    }
  }
  private async speak(x: Of<'say'>, gone: () => boolean) {
    const c = this.c, mine = x.who === this.you, who = x.as ?? c.actors.people[x.who]?.first; const s = c.captions.show({ kind: 'say', text: x.text, who, mine, via: x.via }), a = c.actors.cast.get(x.who);
    if (!mine && a) {
      const p = () => this.point(`p:${x.who}`); a.fig.speak(s * .86, x.via === 'far' ? .9 : x.via === 'low' ? .35 : .6, x.text); if (!a.gaze || a.gaze === 'me') c.actors.gaze(x.who, x.to && x.to !== this.you ? `p:${x.to}` : 'me');
      const off = c.eye.off(p()), wide = c.stage.camera.fov * Math.PI / 360 * .82; c.captions.from(off < wide * Math.max(1, c.stage.camera.aspect * .8) ? 0 : this.side(p()));
      // Heads turn to people near enough to talk to. A shout from the deck below does not need a face.
      const near = p().distanceTo(c.eye.at), steep = Math.abs(c.eye.toward(p()).pitch); if (off > wide && near < 14 && (steep < .5 || near < 3) && (!x.via || x.via === 'low') && c.turns) c.eye.attend(p, { rate: 1.7 });
    } else { c.captions.from(0); if (mine && x.to) { const t = c.actors.cast.get(x.to); if (t) { c.actors.gaze(x.to, 'me'); const p = () => this.point(`p:${x.to}`); if (c.eye.off(p()) > .5) c.eye.attend(p, { rate: 1.9 }); } } }
    c.sound.hush?.(1, .25); await c.captions.read(c.pulse, s); if (!gone()) await c.pulse.wait(.14); c.sound.hush?.(0, 1.1);
  }
  private side(p: Vector3): -1 | 1 | 2 { const e = this.c.eye, d = turnBy(e.yaw, e.toward(p).yaw); return Math.abs(d) > 2.4 ? 2 : d > 0 ? -1 : 1; }
  private async hear(x: Of<'hear'>) {
    const c = this.c, at = x.at ? this.xyz(x.at) : undefined, s = x.text ? c.captions.show({ kind: 'hear', text: x.text }) : 0, own = this.rung && x.cue === 'bell'; let span = 0;
    if (x.beats) {
      span = (x.beats[x.beats.length - 1] ?? 0) / 100;
      if (!own) { c.sound.rhythm(x.cue as Cue, x.beats.map(b => b / 100), { at, gain: x.gain, force: x.force }); x.beats.forEach(b => { void c.pulse.wait(b / 100, false).then(() => { if (x.cue === 'bell') { c.set.swing = 1; } if (x.at) c.ring(this.point(x.at), x.gain ?? 1); if (x.at === 'office.window') this.blink('officeLamp'); if (x.at === 'wren.lamp') this.blink('wrenLamp'); if (x.at === 'hall.switch') this.blink('hall'); }); }); }
    } else c.sound.play(x.cue as Cue, { at, gain: x.gain, force: x.force });
    if (x.cue === 'peck' && x.beats) { const beats = x.beats.map(b => b / 100); if (x.at === 'fair.stand') void c.pulse.tween(span + .7, k => { const s = k * (span + .7); c.set.moving.beak = pecking(s, beats) / PECK; }, false).then(() => { c.set.moving.beak = null; }); else c.things.peck(x.at, beats); }
    if (own) { this.rung = false; return c.pulse.wait(.3); }
    await c.captions.read(c.pulse, Math.max(s, x.beats ? Math.min(span + .5, 3.4) : .12));
  }
  /** The bell has already sounded under the player's own hand. */
  private rung = false;
  /** One strike on a switch: the other way, and back. Forty bulbs take a little longer over it than one. */
  private blink(lamp: string) { const { lit } = this.c.things, mine = this.struck[lamp] = (this.struck[lamp] ?? 0) + 1; lit[lamp] = 1 - this.c.set.resting(lamp); void this.c.pulse.wait(lamp === 'hall' ? .22 : .16, false).then(() => { if (this.struck[lamp] === mine) delete lit[lamp]; }); }
  private struck: Record<string, number> = {};
  /** No rhythm in it at all. */
  private async rave(lamp: string) { const cut = this.cut, { lit } = this.c.things; if (this.c.motion()) for (let i = 0; i < 9 && cut === this.cut; i++) { lit[lamp] = 0; await this.c.pulse.wait(.08 + .05 * (i * 7 % 3), false); delete lit[lamp]; await this.c.pulse.wait(.1 + .07 * (i * 5 % 4), false); } delete lit[lamp]; }

  private async me(x: Of<'me'>) {
    const c = this.c; const legs: Promise<unknown>[] = [];
    if (x.mark) { const w = c.set.where(x.mark), d = w.at.distanceTo(c.eye.world()); if (x.stance === 'lie' || (w.pose === 'sit' && d < .4)) { c.eye.settle(w, x.stance ?? 'sit'); } else if (d > .35) { legs.push(this.walk(x.mark, d > 12 ? 4.4 : 1.8, x.stance, x.look)); if (x.look) { this.lookedAt = x.look; x = { ...x, look: undefined }; } } else if (x.stance) c.eye.pose(x.stance, w); }
    else if (x.stance) c.eye.pose(x.stance);
    if (x.stance === 'lean' && x.at) c.eye.leanOut(c.set.where(x.at)); else if (x.stance || x.mark) c.eye.leanOut(null);
    if (x.look) { const l = x.look, near = x.mark ? undefined : CLOSE[l]; this.lookedAt = l; c.eye.attend(() => this.sight(l), { force: true, rate: x.mark ? 1.6 : 2.6, hold: !!near }); if (near) c.eye.peer(() => this.sight(l), ...near); legs.push(c.pulse.wait(near ? 2.6 : .7)); }
    if (x.act && x.at && !this.holding) legs.push(this.reach(x.act, x.at, x.s ?? 1.1)); else if (x.act && !x.at) legs.push(this.manner(x.act));
    await Promise.all(legs);
  }
  private lookedAt = '';
  /** Where everybody else's heads are just now, so as not to walk through one. */
  private heads(): [number, number, number][] { const c = this.c, out: [number, number, number][] = []; for (const a of c.actors.cast.values()) { const p = a.pid !== c.actors.you && a.fig.root.visible ? c.actors.point(a.pid, 'eyes') : null; if (p) out.push([p.x, p.y, p.z]); } return out; }
  /** Your own legs, along the floor, at the pace the moment needs. */
  async walk(mark: Handle, speed: number, stance?: Tableau['you']['stance'], look?: Handle) {
    const c = this.c, w = c.set.where(mark), from = c.eye.world(), f = c.set.ground.floor(from.x, from.z, from.y + .1), end = c.set.ground.floor(w.at.x, w.at.z, w.at.y + .3), way = c.set.ground.past(c.set.ground.way([from.x, f?.y ?? from.y, from.z], [w.at.x, end?.y ?? w.at.y, w.at.z]), this.heads());
    let l = 0; for (let i = 1; i < way.length; i++) l += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]);
    const frame = c.eye.body === w.body ? w.body : c.set.land, start = c.eye.world(); c.eye.yaw += c.eye.body.deck.ry - frame.deck.ry; c.eye.body = frame; c.eye.feet.set(...inward(frame.deck, start.x, start.y, start.z));
    const s = clamp(l / speed, .5, 11); this.step_ = speed > 3 ? 'run' : 'walk'; const see = () => { if (look) c.eye.attend(() => this.point(look), { force: true, rate: 2.2, hold: true }); }; if (look) void c.pulse.wait(s * .62, false).then(() => { if (this.step_) see(); }); await c.eye.travel(way.map(p => inward(frame.deck, ...p)), frame, s); this.step_ = null;
    const n = c.set.where(mark), sit = stance ?? (n.pose === 'sit' ? 'sit' : undefined); if (c.eye.body !== n.body) { c.eye.yaw += c.eye.body.deck.ry - n.body.deck.ry; c.eye.body = n.body; } c.eye.feet.set(...inward(n.body.deck, n.at.x, n.at.y, n.at.z)); if (sit) c.eye.pose(sit, n); if (look) { c.eye.attend(() => this.point(look), { force: true, rate: 2.6 }); await c.pulse.wait(.45); }
  }
  step_: 'run' | 'walk' | null = null;

  // ---- hands
  holding: Act | null = null;
  /** What a name is fastened to, so that a hand on it goes where it goes. */
  private on(at: Handle): Object3D | undefined { if (at === 'ferry.cord') return this.c.set.cord; if (at === 'ferry.wheel') return this.c.set.wheel; const p = /^p:(\d+)$/.exec(at); if (p) return this.c.actors.cast.get(Number(p[1]))?.fig.root; return this.c.set.where(at).body.group; }
  /** An arm is as long as it is. Further off than that, a hand goes out toward it and stops. */
  private within(at: Handle, most = 1.05): { p: Vector3; near: boolean } { const p = this.point(at), l = p.distanceTo(this.c.eye.at); if (/^p:/.test(at)) p.y -= .34; if (l <= most) return { p, near: true }; const d = p.clone().sub(this.c.eye.at); /* toward their hands: nobody holds a palm up at a face */ return { p: this.c.eye.at.clone().addScaledVector(d, .56 / l).addScaledVector(UPWARD, -.1), near: false }; }
  private async reach(how: Gesture, at: Handle, s: number) {
    const c = this.c, h = c.hands; if (!h || !c.motion() || at === 'me' || at.startsWith('me.') || at.startsWith('under.') || how === 'look' || how === 'listen' || how === 'wait' || how === 'walk') { await c.pulse.wait(Math.min(s, .5)); return; }
    const { p, near } = this.within(at), side = this.handFor(at), grip = near ? GRIP[how] ?? 'rest' : 'open'; await Promise.race([h.reach(side, p, grip, { seconds: .42, on: near ? this.on(at) : c.eye.body.group }), c.pulse.wait(.7, false)]); await c.pulse.wait(s * .5); void h.leave(side, .5);
  }
  private handFor(at: Handle): 'L' | 'R' { const free = this.c.things.mine; if (free.R && !free.L) return 'L'; if (free.L && !free.R) return 'R'; const d = turnBy(this.c.eye.yaw, this.c.eye.toward(this.point(at)).yaw); return d > .12 ? 'L' : 'R'; }
  /**
   * What you do with yourself when you are paying attention in a particular way.
   * Nobody else in the game does any of these, and you do them whoever you are.
   */
  private async manner(how: string): Promise<void> {
    const c = this.c, e = c.eye, h = c.motion() ? c.hands : null, on = e.body.group, right = this.sides(), to = (x: number, y: number, z: number) => e.at.clone().addScaledVector(right, x).addScaledVector(UPWARD, y).addScaledVector(e.ahead, z);
    const go = async (side: 'L' | 'R', p: Vector3, grip: Grip, s: number) => { if (h) await Promise.race([h.reach(side, p, grip, { seconds: s, on }), c.pulse.wait(s + .25, false)]); }, down = (s: number, side?: 'L' | 'R') => void h?.leave(side, s);
    switch (how) {
      case 'signal': await go('L', to(0, -.06, .52), 'open', .34); await c.pulse.wait(.8); return down(.5, 'L');
      // Everything that keeps on going steps back, and a hand comes up behind your ear.
      case 'listen': c.sound.hush?.(1, .5); e.focus(.35); await go('L', to(-.25, .02, .33), 'open', .5); await c.pulse.wait(1.5); down(.7, 'L'); e.focus(0); c.sound.hush?.(0, 1.6); return;
      // Both hands come to rest, and stay there for longer than is comfortable.
      case 'wait': c.sound.hush?.(.8, .9); await Promise.all([go('L', to(-.12, -.2, .44), 'rest', .7), go('R', to(.12, -.2, .44), 'rest', .8)]); await c.pulse.wait(1.8); down(.9); c.sound.hush?.(0, 1.6); return;
      // A finger goes along whatever it is.
      case 'count': { e.focus(.3); const turn = (k: number) => to(-.12 + k * .06, .0 + (k % 2 ? .012 : 0), .54); for (let k = 0; k < 5; k++) { await go('R', turn(k).addScaledVector(UPWARD, .02), 'point', k ? .14 : .42); await go('R', turn(k), 'point', .07); c.sound.play('tick', { gain: .22 }); await c.pulse.wait(.1); } down(.6, 'R'); e.focus(0); return; }
      // Three with the knuckles, on nothing. The sound is the script's, and comes when it comes.
      case 'answer': await go('R', to(.12, -.12, .4), 'fist', .3); for (const s of [.09, .1, .3]) { await go('R', to(.1, -.13, .5), 'fist', .06); await go('R', to(.12, -.11, .42), 'fist', s); } return down(.5, 'R');
      // In toward whoever it is, with a hand out flat, asking.
      case 'lean': e.focus(.5); await go('R', to(.1, -.22, .5), 'palm', .5); await c.pulse.wait(.9); down(.6, 'R'); e.focus(0); return;
      // Both of your own hands, turned over.
      case 'look': { const was = { yaw: e.yaw, pitch: e.pitch }, at = to(0, -.42, .42); e.attend(() => at, { force: true, rate: 3 }); await Promise.all([go('L', to(-.1, -.3, .38), 'palm', .55), go('R', to(.1, -.3, .38), 'palm', .65)]); await c.pulse.wait(1.2); down(.7); if (e.idle > 1.2) { const f = e.at.clone().add(new Vector3(Math.sin(was.yaw + e.body.deck.ry), Math.tan(clamp(was.pitch, -1, 1)), Math.cos(was.yaw + e.body.deck.ry))); e.attend(() => f, { force: true, rate: 2.4 }); } return; }
      default: await c.pulse.wait(.2);
    }
  }

  /** Take hold of something you might not go through with. */
  async take(a: Act) {
    this.holding = a; if (Array.isArray(a.with?.pegs)) this.c.things.plan?.think(a.with.pegs as number[]); const c = this.c, h = c.hands, at = a.on; const v = a.play ? this.aim(a) : null; c.eye.focus(v ? v.zoom : 1); if (v?.lean) c.eye.leanOut(c.set.where(v.lean)); if (v || at) c.eye.attend(v ? v.at : () => this.point(at!), { force: true, rate: 3 });
    if (!h || !at || !c.motion() || at.startsWith('under.')) return; const soon = (p: Promise<unknown>) => Promise.race([p, c.pulse.wait(.8, false)]), pid = /^p:(\d+)$/.exec(at);
    if (a.how === 'give' && c.things.mine.R) { const p = c.eye.at.clone().addScaledVector(c.eye.ahead, .5).addScaledVector(UPWARD, -.2); await soon(h.reach('R', p, 'palm', { seconds: .5, on: c.eye.body.group })); if (pid) c.actors.gaze(Number(pid[1]), 'me'); return; }
    if (a.how === 'look' || a.how === 'listen' || a.how === 'wait' || a.how === 'walk' || ((a.how === 'signal' || a.how === 'talk') && !at.includes('radio'))) return;
    if (a.play) { const both = this.fit(a); if (both) { await soon(both); return; } }
    const { p, near } = this.within(at); await soon(h.reach(a.play === 'bell' ? 'R' : this.handFor(at), p, near ? GRIP[a.how ?? 'hold'] ?? 'wrap' : 'open', { seconds: .5, on: near ? this.on(at) : c.eye.body.group, ...(a.play === 'bell' ? { size: .024 } : {}) }));
  }
  /** What you watch while your hands are busy. It's hardly ever your hands. */
  private aim(a: Act): { at: () => Vector3; zoom: number; lean?: Handle } | null {
    const b = this.c.eye.body, at = a.on!, over = (x: number, y: number, z: number) => () => b.world([x, y, z]), here = this.c.eye.at;
    if (a.play === 'steer' && a.with?.oars) return this.place === 'row' ? { at: over(-9, -1.1, 0), zoom: 0 } : { at: over(-15, .9, 1.4), zoom: 0 };
    if (a.play === 'steer') return { at: () => this.point('ferry.ahead'), zoom: 0 };
    if (a.play === 'tune' && a.with?.hands !== 'pim') return { at: () => this.point('hall.pin').clone().lerp(this.point('hall.glass'), .5), zoom: .7, lean: 'hall.pinLean' };
    if (a.play === 'tune') return { at: () => this.point('hall.glass').clone().add(new Vector3(-.3, 0, 0)), zoom: .7 };
    if (a.play === 'left') return at === 'gus.arm' ? { at: () => new Vector3(here.x - 9, here.y - 2.3, here.z), zoom: 0 } : { at: () => this.point(at).clone().addScaledVector(UPWARD, .06), zoom: .35 };
    if (a.play === 'crank') return at in ARMS ? { at: () => this.point(at).clone().lerp(this.point(ARMS[at].see), ARMS[at].far), zoom: 0 } : { at: () => this.point('fair.stand').clone().addScaledVector(UPWARD, -.03), zoom: 0 };
    if (a.play === 'doors') return { at: () => this.point('repair.glass'), zoom: 0 };
    if (a.play === 'lift') { const m = this.c.set.moving.iron; return { at: a.with?.way === 'dead' ? () => m.bar?.body.getWorldPosition(new Vector3()) ?? this.point(at) : a.with?.way === 'bench' ? () => new Vector3(here.x + 1, here.y + .9, here.z) : () => this.point(at), zoom: 0 }; }
    if (a.play === 'drum') return { at: () => { const p = this.point(at), d = p.clone().sub(here).setY(0); return p.clone().addScaledVector(d.lengthSq() > .01 ? d.normalize() : this.flat(), 2.1).addScaledVector(UPWARD, -.02); }, zoom: 0 };
    return null;
  }
  /** Where two hands go on something made for two hands. */
  private fit(a: Act): Promise<unknown> | null {
    const c = this.c, h = c.hands!, m = c.set.moving, s = .5, r = this.sides(), at = (o: Object3D, x: number, y: number, z: number) => { o.updateWorldMatrix(true, false); return o.localToWorld(new Vector3(x, y, z)); };
    if (a.play === 'steer' && a.with?.oars) {
      if (this.place === 'row') { if (m.oars.length < 2) return null; m.oar = 1; return Promise.all(m.oars.map((o, i) => h.reach(i ? 'L' : 'R', at(o, 0, 0, -.45), 'wrap', { seconds: s, on: o, size: .021 }))); }
      m.scull = 0; return Promise.all([h.reach('L', at(m.big, 0, 0, -.8), 'wrap', { seconds: s, on: m.big, size: .034 }), h.reach('R', at(m.big, 0, 0, -.42), 'wrap', { seconds: s, on: m.big, size: .034 })]);
    }
    if (a.play === 'steer') { const w = c.set.wheel, R = .43; return Promise.all([h.reach('L', at(w, -.02, R * .62, -R * .78), 'wrap', { seconds: s, on: w, size: .018 }), h.reach('R', at(w, -.02, R * .62, R * .78), 'wrap', { seconds: s, on: w, size: .018 })]); }
    if (a.play === 'crank') { const q = this.cranked(a); if (!q) return null; q.grip.updateWorldMatrix(true, false); return h.reach('R', q.grip.getWorldPosition(new Vector3()), 'wrap', { seconds: s, on: q.grip, size: q.size, roll: q.on === 'x' ? OVER : 0 }); }
    if (a.play === 'lift') return Promise.resolve();          // they're on it already
    if (a.play === 'doors') { const o = c.things.get('doorLever'), g = c.things.part('doorLever', 'grip')?.position; return o && g ? h.reach('R', at(o, g.x, g.y, g.z), 'wrap', { seconds: s, on: o, size: .024 }) : null; }
    if (a.play === 'tune') { const o = c.things.get('hammer'); if (!o?.parent || a.with?.hands === 'pim') return null; this.pin(-num(a.with?.off, 14)); return h.reach('R', at(o, -.235, .044, 0), 'wrap', { seconds: s, on: o, size: .014 }); }
    if (a.play === 'left') { const p = this.point(a.on!), on = this.on(a.on!); return h.reach('L', p.clone().addScaledVector(r, a.on === 'gus.arm' ? 0 : -.14).addScaledVector(UPWARD, .02), 'rest', { seconds: s, on }); }
    if (a.play === 'drum') { const p = this.point(a.on!), on = c.eye.body.group; return Promise.all((['L', 'R'] as const).map(k => h.reach(k, p.clone().addScaledVector(r, k === 'R' ? .15 : -.15).addScaledVector(UPWARD, .22), 'wrap', { seconds: s, on }))); }
    return null;
  }
  /** Changed your mind. */
  release() { this.loose(); this.holding = null; this.c.eye.focus(0); if (!this.heft) void this.c.hands?.leave(undefined, .45); }
  /** Whatever was being worked goes back to doing what it does by itself. */
  private loose() { this.toy = null; if (this.holding?.play === 'tune') this.c.eye.leanOut(null); if (this.holding?.play === 'doors') this.push(0); const m = this.c.set.moving; m.oar = m.scull = m.beak = null; this.c.things.water = null; for (const o of Object.values(this.c.set.adrift)) o.held = false; this.c.things.plan?.think(null); }
  done() { this.loose(); this.holding = null; this.c.eye.focus(0); void this.c.pulse.wait(.5, false).then(() => { if (!this.holding && !this.heft) void this.c.hands?.leave(undefined, .6); }); }
  /** Both hands on a bar, for as long as it has you. They ride on it, and so do your eyes. */
  private heft = 0;
  private heave(dt: number) {
    const c = this.c, m = c.set.moving.iron, h = c.hands; m.update(dt, c.set.land.parts.get('clubInside')?.mesh.visible ?? false, c.set.still); c.eye.bow.copy(m.bow); if (!h) return; if (m.strain || this.heft) h.tremble?.(m.strain * .8); if (m.grip === this.heft || !c.motion()) return; const was = this.heft; this.heft = m.grip; const o = m.bar?.body;
    if (m.grip && o) { o.updateWorldMatrix(true, false); for (const [k, side] of [['L', -1], ['R', 1]] as const) void h.reach(k, o.localToWorld(new Vector3(side * m.grip, 0, 0)), 'wrap', { seconds: was ? .2 : .55, on: o, size: .029, roll: m.lying ? 0 : OVER }); } else { h.tremble?.(0); if (!this.holding) void h.leave(undefined, .5); }
  }

  /** Something being worked by hand, and the hands on it. */
  toy: Toy | null = null;
  /** The room, as whatever you have hold of knows it. */
  bench(a: Act): Bench {
    const c = this.c, here: Handle = a.on ?? 'me.hands', m = c.set.moving, boat = this.place === 'row' ? 'rowboat' : 'ferry', off = c.set.adrift;
    const spot = (w?: string): Handle => w === 'west' ? 'spit.west' : w === 'east' ? 'spit.east' : w === 'piano' ? 'hall.piano' : a.play === 'bell' ? here === 'bridge.cord' ? 'bridge.bell' : 'ferry.bell' : a.play === 'steer' && a.with?.oars ? 'me.hands' : here;
    return {
      still: !c.motion(), play: (cue, o = {}) => { const { where, ...rest } = o; c.sound.play(cue, { ...rest, at: this.xyz(spot(where)) }); }, ring: (k, w) => c.ring(this.point(spot(w)), k),
      show: (what, v, w = 0) => {
        switch (what) {
          case 'strike': if (a.play === 'bell') { c.set.swing = w ? 1 : .6; if (w) this.tug = 1; this.rung = true; } else if (here === 'wren.lamp') this.blink('wrenLamp'); else if (here === 'hall.switch') this.blink('hall'); else if (a.play === 'drum') this.beat_(v); else this.rap(here); return;
          case 'note': this.key_(here, v); return;
          case 'glass': c.things.water = { a: v, hz: w }; return;
          case 'pin': this.pin(v); return;
          case 'helm': c.set.helm = v * .46; return;
          case 'yaw': off[boat] = { yaw: v, side: w, on: 0, held: true }; return;
          case 'home': if (off[boat]) off[boat].held = false; void c.pulse.tween(1.6, k => { c.set.helm *= 1 - k * .2; }, false); return;
          case 'oar': if (this.place === 'row') m.oar = v; else m.scull = v; return;
          case 'surge': { const o = off[boat] ??= { yaw: 0, side: 0, on: 0, held: true }; o.on = Math.min(14, o.on + v); return; }
          case 'crank': { const q = this.cranked(a); if (!q) return; if (q.on === 'x') { q.arm.rotation.set(v, q.arm.rotation.y, 0, 'YXZ'); q.grip.rotation.x = -v; } else { q.arm.rotation.z = -v; q.grip.rotation.z = v; } return; }
          case 'beak': m.beak = v; return;
          case 'bar': m.iron.drive(v, w); return;
          case 'lever': this.push(v); return;
          case 'minute': { const f = a.with?.glass; if (Array.isArray(f)) void c.things.put('dots', 'repair.dots', f[v] as string); return; }
        }
      },
    };
  }
  /** What goes round, and the grip, which goes round with it without turning over. */
  private cranked(a: Act): { arm: Object3D; grip: Object3D; on: 'x' | 'z'; size: number } | null {
    const w = ARMS[a.on ?? ''], { things, set } = this.c; if (!w) return { arm: set.moving.handle, grip: set.moving.knob, on: 'z', size: .034 }; const arm = things.get(w.id), grip = things.part(w.id, 'grip'); return arm && grip ? { arm, grip, on: 'x', size: w.size } : null;
  }
  /** The doors open away from you. */
  private push(v: number) { const o = this.c.things.get('doorLever'); if (o) o.rotation.set(-.8 * v, o.rotation.y, 0, 'YXZ'); }
  /** Clockwise is sharp. The hand goes round with it. */
  private pin(cents: number) { const h = this.c.things.get('hammer'); if (h && this.c.things.state('hammer') === 'on') h.quaternion.setFromAxisAngle(ALONG, (cents - 14) / 30 * .42).multiply(UPRIGHT); }
  /** One hand and then the other. */
  private beat_(n: number) { const c = this.c, h = c.hands; if (!h || !c.motion()) return; const side = n % 2 ? 'R' : 'L', r = this.sides(), on = c.eye.body.group, p = this.point(this.holding?.on ?? 'me.hands').clone().addScaledVector(r, side === 'R' ? .1 : -.1).addScaledVector(UPWARD, .05), up = p.clone().addScaledVector(UPWARD, .17).addScaledVector(r, side === 'R' ? .05 : -.05); void h.reach(side, p, 'wrap', { seconds: .06, on }).then(() => { if (this.toy) void h.reach(side, up, 'wrap', { seconds: .2, on }); }); }
  private rap(at: Handle) { const c = this.c, h = c.hands; this.tug = 1; if (!h || !c.motion()) return; const { p, near } = this.within(at); if (!near) return; const side = this.handFor(at), on = this.on(at), away = p.clone().addScaledVector(c.eye.at.clone().sub(p).normalize(), .09); void h.reach(side, p, 'fist', { seconds: .05, on }).then(() => { if (this.toy) void h.reach(side, away, 'fist', { seconds: .16, on }); }); }
  private key_(at: Handle, semis: number) { const c = this.c, h = c.hands; if (!h || !c.motion()) return; const q = this.point(at), r = this.sides(), p = q.clone().addScaledVector(r, at === 'gus.arm' ? semis * .005 + .03 : semis * .0137 - .02), on = this.on(at); void h.reach('L', p.clone().addScaledVector(UPWARD, -.008), 'rest', { seconds: .12, on }).then(() => { if (this.toy) void h.reach('L', p.clone().addScaledVector(UPWARD, .02), 'rest', { seconds: .3, on }); }); }
  private sides(): Vector3 { const y = this.c.eye.yaw + this.c.eye.body.deck.ry; return new Vector3(-Math.cos(y), 0, Math.sin(y)); }
  private tug = 0;

  // ---- time and light
  /** This has happened before, or it hasn't. */
  async remember(on: boolean, s: number) { const from = light.uMemory.value, to = on ? 1 : 0; if (from !== to) await this.c.pulse.tween(s, k => { light.uMemory.value = from + (to - from) * smooth(k); }); }
  private passing = false;
  /** Minutes go by. The river, the sky and the hands of the clock all show it. */
  private async pass(to: number) {
    if (to <= this.t + .001) return; const from = this.t, d = to - from; if (d > 200) { this.t = to; this.limit = to + .85; return; }
    this.limit = to; this.passing = true; const s = clamp(.8 + d * .85, 1.1, 5.4); await this.c.pulse.tween(s, k => { this.t = from + d * (d < 1.6 ? k : smooth(k)); }, true); this.passing = false; this.t = to; this.limit = to + .85; this.c.captions.tick(clockText(to));
  }
  /** Leaving one pair of eyes for another. */
  private async change(x: Of<'cut'>, setup: Beat[], v: View, gone: () => boolean) {
    const c = this.c, first = !this.started, under = this.place === 'under', into = x.place === 'under', before = { you: this.you, t: this.t, at: c.eye.at.clone(), ahead: c.eye.ahead.clone(), body: c.eye.body, feet: c.eye.feet.clone(), yaw: c.eye.yaw, stance: c.eye.stance };
    const near = !first && x.t - before.t > -1.5 && x.t - before.t <= 12 && !SEALED.has(this.place) && !SEALED.has(x.place), said = setup.filter((s): s is Of<'set'> => s.b === 'set').map((s): [string, Options] => [s.piece, s.opt]); this.started = true;
    c.captions.clear(); if (!near && !first && !this.washed) await c.curtain.fade(1, .8); if (into) { this.t = x.t; this.limit = x.t + .85; }
    const here = new Set<number>([x.who]); for (const s of setup) if (s.b === 'be' && s.mark) here.add(s.who);
    if (x.fresh) { c.set.forget(); said.unshift(...x.fresh); } c.set.asOf(x.t); await Promise.all([c.set.scene(x.place, yearOf(x.t), said), c.actors.ready([...here, ...(near ? [before.you] : [])])]); if (gone()) return;
    { const m = said.filter(([p]) => p === 'memory').pop(); if (!near) light.uMemory.value = m?.[1].on ? 1 : 0; else void this.remember(!!m?.[1].on, 2.4); }
    for (const s of setup) if (s.b === 'ride') c.set.trips[s.id] = { leaves: s.leaves, arrives: s.arrives, from: s.from };
    this.enter(x.who, x.place, v.scene); if (into) this.signs(v); c.set.update(0, near ? this.t : x.t, 0, c.eye.at, c.eye.ahead);
    // A cut forgets everything that was put out before it, unless it's said again. What's in sight stays till it's out of sight, but it isn't in your hands any more.
    { const kept = new Set(setup.flatMap(s => s.b === 'thing' ? [s.id] : [])); if (!near) c.things.clear(kept); else for (const id of [c.things.mine.L, c.things.mine.R]) if (id && !kept.has(id)) void c.things.put(id, null); }
    if (near) {
      // Whoever we were stays where they are, and can be seen from outside.
      if (c.actors.people[before.you]) { const a = c.actors.put(before.you, this.lastMark ?? x.mark, { stance: before.stance }); const p = before.feet; before.body.group.add(a.fig.root); a.body = before.body; a.fig.place(p, before.yaw, before.stance, c.eye.seated ? .46 : 0); a.fig.gaze(null); /* You are still in there. It comes out of the air once you’re a step away from it. */ a.fig.ghost?.(1); c.actors.you = 0; }
      for (const s of setup) if (s.b === 'be' && s.mark && !(s.who === before.you)) this.stand(s.who, s.mark, s as never); this.stand(x.who, x.mark, { mark: x.mark, stance: x.stance }); for (const s of setup) if (s.b !== 'ride' && s.b !== 'set') { if (s.b === 'be' && s.mark && s.who !== before.you) continue; await this.beat(s, gone); }
      c.things.reseat(); await this.fly(x, before, gone);
    } else {
      this.t = x.t; this.limit = x.t + .85; c.actors.only(here); for (const s of setup) if (s.b !== 'ride' && s.b !== 'set') await this.beat(s, gone);
      const w = c.set.where(x.mark); c.eye.settle(w, x.stance ?? 'stand', into ? c.set.deep.where('under.ahead') : x.look ? this.point(x.look) : undefined);
    }
    if (gone()) return; c.actors.only(here); c.actors.you = x.who; const me = c.actors.cast.get(x.who); if (me) c.actors.out(x.who); c.things.reseat();
    this.t = Math.max(this.t, x.t); this.limit = x.t + .85; this.lastMark = x.mark; if (x.look && !into) c.eye.attend(() => this.point(x.look!), { force: true, hold: false }); void c.set.soon(x.place);
    if (into) { if (first) this.setWash(DEEP, 1); void c.curtain.fade(0, .01); await this.arrive(gone); return; }
    if (x.title && !first) { await c.curtain.fade(1, .9); this.clearWash(); await c.curtain.card(x.title, x.sub, 3); } else if (x.title) await c.curtain.card(x.title, x.sub, 0); else if (under && this.washed) await this.tint(WARM, 0, 1.9); else { this.clearWash(); if (!near) await c.curtain.fade(0, .9); } if (!gone()) c.captions.tick(clockText(x.t));
  }
  lastMark: Handle | null = null;
  /** The same minute, from the other side. The camera goes with the sound that both of them heard. */
  async fly(x: Of<'cut'>, from: { at: Vector3; ahead: Vector3; t: number; you: number }, gone: () => boolean) {
    const c = this.c, w = c.set.where(x.mark), lying = x.stance === 'lie';
    if (!c.motion()) { await c.curtain.fade(1, .35); this.t = x.t; c.actors.cast.get(from.you)?.fig.ghost?.(0); c.eye.settle(w, x.stance ?? 'stand', x.look ? this.point(x.look) : undefined); await c.curtain.fade(0, .5); return; }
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
    const s = clamp(3 + span / 95, 3.4, 8.2), t0 = this.t, d = this.scene === 'bench' ? x.t - t0 : Math.max(0, x.t - t0); this.limit = Math.max(x.t, this.limit); c.sound.play('soft', { gain: .4 });
    await c.eye.fly(points, looks, s, k => {
      this.t = t0 + d * k; const me = c.actors.cast.get(x.who), eye = c.stage.camera.position; if (me) { const d = me.fig.point('eyes').distanceTo(eye), g = Math.max(smooth(clamp((1.15 - d) / .65, 0, 1)), smooth(clamp((k - .9) / .08, 0, 1))); me.fig.root.visible = g < .995; me.fig.ghost?.(g); } const old = c.actors.cast.get(from.you); if (old && old.pid !== x.who) { const g = smooth(clamp((1.1 - eye.distanceTo(from.at)) / .6, 0, 1)); old.fig.root.visible = g < .995; old.fig.ghost?.(g); }
      if (lying && k > .93) light.uFade.value = clamp((k - .93) / .06, 0, 1);
    });
    c.actors.cast.get(from.you)?.fig.ghost?.(0); c.actors.cast.get(x.who)?.fig.ghost?.(0); if (gone()) return; if (lying) { light.uFade.value = 1; await c.curtain.lids(1, 1.6); }
  }

  // ---- down, and back up into somebody
  /** The whole picture is one colour, so what is behind it can be changed. */
  private washed = false;
  setWash(c: V3, k: number) { light.uTintWash.value.set(c[0], c[1], c[2], k); this.washed = k > .97; }
  clearWash() { light.uTintWash.value.w = 0; this.washed = false; }
  async tint(c: V3, to: number, s: number) { const from = light.uTintWash.value.w; await this.c.pulse.tween(s, k => this.setWash(c, from + (to - from) * smooth(k))); this.setWash(c, to); }
  private flat(): Vector3 { const f = this.c.eye.ahead.clone().setY(0); return f.lengthSq() < 1e-4 ? new Vector3(0, 0, -1) : f.normalize(); }
  /** Through the floor, and whatever is under the floor, into the river. */
  async sink(s: number) {
    const c = this.c; c.captions.clear(); c.sound.play('undertow', { gain: .9 }); void c.hands?.leave(undefined, .5); if (!c.motion()) { await this.tint(DEEP, 1, Math.max(.9, s)); return; }
    const a = c.eye.at.clone(), f = this.flat(), at = (on: number, up: number) => a.clone().addScaledVector(f, on).addScaledVector(UPWARD, up);
    await c.eye.fly([a, at(.05, -.35), at(.12, -1.6), at(.2, -4.4)], [a.clone().addScaledVector(c.eye.ahead, 6), at(5, -1.4), at(3.4, .6), at(1.6, 1.4)], s + .8, k => this.setWash(DEEP, smooth(clamp(k * 1.9, 0, 1))), false); this.setWash(DEEP, 1);
  }
  /** It takes a moment to see anything. Then there are the lines. */
  async arrive(gone: () => boolean) {
    const c = this.c; if (!c.motion()) { await this.tint(DEEP, 0, 1.4); return; }
    const e = c.eye.at.clone(), f = this.flat(), at = (on: number, up: number) => e.clone().addScaledVector(f, on).addScaledVector(UPWARD, up);
    await c.eye.fly([at(-.5, 3.7), at(-.3, 2.1), at(-.06, .5), e], [at(3.2, 5.4), at(6, 3.4), at(9, 1), at(12, .4)], 5.2, k => { if (!gone()) this.setWash(DEEP, 1 - smooth(clamp(k * 1.35, 0, 1))); }); if (!gone()) this.clearWash();
  }
  /** Up along one of the lines, and into the lamp at the top of it. */
  private async rise(s: number) {
    const c = this.c, d = c.set.deep, on = this.lookedAt.startsWith('under.') ? this.lookedAt : ''; c.captions.clear(); c.sound.play('undertow', { gain: .5, pitch: 5 }); if (!on || !c.motion()) { await this.tint(WARM, 1, Math.max(.9, s)); return; }
    const a = c.eye.at.clone(), sign = d.where(on), lamp = d.lamp(on), back = a.clone().sub(sign).setY(0).normalize(), by = (y: number, off: number) => new Vector3(lamp.x, y, lamp.z).addScaledVector(back, off);
    await c.eye.fly([a, sign.clone().addScaledVector(back, 1.5).addScaledVector(UPWARD, .1), by(-1.7, .8), by(-.12, .12)], [sign, sign.clone().addScaledVector(UPWARD, .5), lamp.clone().addScaledVector(UPWARD, .6), lamp.clone().addScaledVector(UPWARD, 3)], s + 2.4, k => this.setWash(WARM, smooth(clamp((k - .42) / .5, 0, 1))), false); this.setWash(WARM, 1);
  }

  // ---- every frame
  step(dt: number) {
    // Between questions the world drifts on, but never as far as the next minute.
    if (!this.passing && this.t < this.limit) this.t = Math.min(this.limit, this.t + dt / 60 * (this.holding ? .35 : 1));
    this.tug *= Math.exp(-dt * 7); this.c.set.pull += (this.tug - this.c.set.pull) * ease(24, dt); this.toy?.tick(performance.now(), dt); this.heave(dt);
    const day = Math.floor(this.t / DAY); setLight(this.t - day * DAY, day % 365, this.weather); this.soak(dt);
  }
  /** Rain takes a few seconds to darken a street and most of a minute to leave it. Behind the curtain nobody sees which. */
  private soak(dt: number) { const w = light.uWet, to = this.weather === 'storm' ? 1 : this.weather === 'rain' ? .85 : 0; w.value = light.uFade.value > .95 || Math.abs(to - w.value) < .004 ? to : w.value + (to - w.value) * ease(to > w.value ? .8 : .055, dt); }
}
const UPWARD = new Vector3(0, 1, 0);
/** Knuckles on top, thumbs toward each other. */
const OVER = Math.PI / 2;
const ALONG = new Vector3(0, 0, 1), UPRIGHT = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, -1, 0), new Vector3(0, 0, -1), new Vector3(1, 0, 0))), num = (v: unknown, d: number) => typeof v === 'number' ? v : d;
/** Children are smaller. Kept in step with the figures. */
export const height = (p: Person): number => p.age >= 18 ? p.look.h : p.look.h * (.42 + .58 * Math.min(1, (p.age + 1) / 18));
