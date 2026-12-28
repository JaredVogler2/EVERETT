// Turns a script into something that happens in front of you. The script only
// ever says what; how long, from which side and with which hand is up to here.
import { Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import { clockText, DAY, yearOf } from '../core/clock.ts';
import { KIT, NELL, TOLLY } from '../core/evening.ts';
import type { Act, Beat, Gesture, Handle, Pair, Stance, Tableau, View, Weather } from '../core/scene.ts';
import { setLight } from '../render/look.ts';
import type { Stage } from '../render/stage.ts';
import { look as light } from '../render/look.ts';
import type { Sound, Cue, XYZ } from '../audio/types.ts';
import type { Hands } from '../render/people/own.ts';
import { DRUM_LIFT, type Figure as Person_, type Gait, type Grip } from '../render/people/types.ts';
import type { Options } from '../render/pieces/index.ts';
import type { Actors, Person } from './actors.ts';
import { Captions } from './captions.ts';
import { Eye, type Build } from './eye.ts';
import { Feeler } from './feeler.ts';
import type { Handles } from './handles.ts';
import { headOf } from './print.ts';
import { clamp, ease, Pulse, smooth, turnBy } from './pulse.ts';
import { inward } from './ground.ts';
import { CLOSE } from './layout.ts';
import { Between, SEALED } from './between.ts';
import { minuteAt, passage, type Bystander, type Passage, type Request } from './passage.ts';
import type { Plate } from './plate.ts';
import type { Seam } from './seam.ts';
import type { Body, TownSet } from './set.ts';
import type { Bench, Toy } from './toys.ts';
import { pecking, type Things } from './things.ts';
import { PECK } from '../render/props/rigs.ts';

export interface Crew { stage: Stage; set: TownSet; eye: Eye; actors: Actors; things: Things; hands: Hands | null; captions: Captions; handles: Handles; sound: Sound; pulse: Pulse; curtain: Curtain; motion: () => boolean; turns: boolean; ring: (at: Vector3, strong?: number) => void; plate: Plate; seam: Seam; /** How much of the foot of the picture has words over it, pixels. */ foot?: () => number; /** Whoever is about and has no part in it. */ folk?: () => readonly { fig: Person_ | null; body: Body; tall: number }[] }
export type V3 = [number, number, number];
/** A way, taken apart so many meters along it. */
const parted = (way: V3[], far: number): [V3[], V3[]] => { for (let i = 1, l = 0; i < way.length; i++) { const a = way[i - 1], b = way[i], s = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (l + s >= far && s > 0) { const k = (far - l) / s, m: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; return [[...way.slice(0, i), m], [m, ...way.slice(i)]]; } l += s; } return [way, way.slice(-2)]; };
export interface Curtain { fade(to: number, s: number): Promise<void>; lids(open: number, s: number): Promise<void>; card(title: string, sub?: string, s?: number, until?: Promise<unknown> | null): Promise<void>; /** Whether it is knitted. */ readonly wool: boolean; soften(hue: V3, k: number): void; knit(hue: V3, s: number): Promise<void> }
/** Wool for the curtain: yours, and the other one's. */
export const YARN: V3 = [.52, .036, .012], SPUN: V3 = [.72, .41, .115];
type Of<K extends Beat['b']> = Extract<Beat, { b: K }>;
const SETUP = new Set<Beat['b']>(['be', 'thing', 'ride', 'set', 'sky', 'music']);
/** Beats that put the stage in order and take no time. */
const sets = (b: Beat): boolean => SETUP.has(b.b) || (b.b === 'do' && !!b.loop && !b.text);
/** Beds with covers on them, by the room they are in and in the order it wants to know. */
const BEDS: Record<string, readonly Handle[]> = { wrenRoom: ['wren.bed', 'wren.odie', 'wren.tam'] };
/** A place is often described before everybody has been put in it, and nobody should come out of the air for that. So whatever only sets the stage and comes before anything happens belongs to the cut as well. Once somebody has had a thought about it, that is only true of people who were not there yet. */
function already(setup: Beat[], b: Beat[], from: number): Beat[] {
  const there = new Set<number>(), came = new Set<number>(), out: Beat[] = []; let thought = false; for (const s of setup) if (s.b === 'be' && s.mark) there.add(s.who);
  for (let i = from; i < b.length; i++) {
    const y = b[i]; if (y.b === 'see') continue; if (y.b === 'think') { thought = true; continue; } if (!sets(y)) break;
    if (y.b === 'be' && y.mark && !there.has(y.who)) { there.add(y.who); came.add(y.who); out.push(y); } else if (y.b === 'be' || y.b === 'do') { if (came.has(y.who) && !(y.b === 'be' && (y.mark || y.out))) out.push(y); else thought = true; } else if (!thought) out.push(y);
  }
  return out;
}
/** Cold river, and a lamp from very close up. */
const DEEP: V3 = [.004, .02, .03], WARM: V3 = [1.5, 1.02, .52];
/** Handles that aren't the bird's: which thing goes round, how thick its grip is, and what you're watching while you do it. */
const ARMS: Record<Handle, { id: string; size: number; see: Handle; far: number }> = { 'mud.crank': { id: 'winchArm', size: .052, see: 'mud.nose', far: .042 }, 'repair.crank': { id: 'dynamoArm', size: .03, see: 'repair.dots2', far: .2 } };
/** What somebody can be seen doing with their hands when you look back at them. */
const STILL_AT = new Set<Gesture>(['pull', 'hold', 'turn', 'write', 'wind', 'knock', 'take', 'put', 'steer', 'crank', 'tune', 'peg', 'light', 'drum']);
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
    if (h === 'token') return this.c.things.point(h, out) ?? this.point('me', out);
    if (h === 'me') return out.copy(this.c.eye.at).addScaledVector(UPWARD, -.42).addScaledVector(this.c.eye.ahead, .34);
    if (h.startsWith('me.')) return out.copy(this.c.eye.at).addScaledVector(UPWARD, -.5).addScaledVector(this.c.eye.ahead, .3);
    if (h === 'loom.at') return out.copy(this.end); if (h === 'under.desk') return this.c.set.deep.where(h, out); if (h.startsWith('chart:')) { const at = this.point(h.slice(6), out); return this.c.set.deep.desk.chart(at.x, at.z, out); }
    const p = /^p:(\d+)$/.exec(h); if (p) { const pid = Number(p[1]); if (pid === this.you) return this.point('me', out); const e = this.c.actors.point(pid, 'eyes'); return e ? out.copy(e) : out.copy(this.c.set.where('square').at); }
    const w = this.c.set.where(h); out.copy(w.at); if (w.stand) out.y += w.pose === 'sit' ? w.h + .6 : 1.35; return out;
  }
  /** Where the eyes go when they are told to look at it. */
  sight(h: Handle, out = new Vector3()): Vector3 { return h.startsWith('under.desk') ? this.c.set.deep.desk.glance(h.slice(11), out) : this.framed(h, out); }
  private framed(h: Handle, out = new Vector3(), from?: Vector3): Vector3 {
    const aim = this.point(h, out);
    if (this.you === KIT && h === `p:${TOLLY}` && this.c.things.mine.R === 'token') return this.c.eye.offer(aim, from);
    // The grip on the left, Dell at the rail on the right. Any further
    // than fourteen degrees and we start losing the boy on a tall phone.
    if (h === 'ferry.first' && this.you === NELL) {
      return this.c.eye.include(this.point('ferry.nell'), aim, this.point('ferry.cord'), .245, 'helm');
    }
    return aim;
  }
  /** Somewhere to tie a thread. To a person, it's round the wrist. */
  knot(h: Handle, out = new Vector3()): Vector3 { if (h.startsWith('under.desk.')) return this.c.set.deep.desk.where(h.slice(11), out, true); this.point(h, out); if (h.startsWith('p:')) out.y -= Math.min(.62, .1 + .25 * out.distanceTo(this.c.eye.at)); else if (!h.includes(':') && !h.startsWith('under.') && this.c.set.where(h).stand) out.y -= .3; return out; }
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
    const w = c.set.where(s.you.mark), deep = s.place === 'under' && v.scene !== 'bench'; c.eye.settle(w, s.you.stance === 'stand' && w.pose === 'sit' ? 'sit' : s.you.stance, deep ? c.set.deep.where('under.ahead') : s.you.look ? this.framed(s.you.look, undefined, w.at) : undefined); if (s.you.look && !deep) c.eye.attend(() => this.framed(s.you.look!), { force: true });
    this.lastMark = s.you.mark; c.sound.theme((s.music?.theme ?? null) as never, { voices: s.music?.voices }); this.last = v;
  }
  /** Everybody and everything the way a tableau has them, all at once. Whoever is looking stays where they are. */
  async stand_(s: Tableau, t: number, scene: string, gone: () => boolean): Promise<void> {
    const c = this.c, cast = Object.keys(s.cast).map(Number); this.enter(s.you.pid, s.place, scene); this.t = this.limit = t; this.weather = s.weather; c.set.forget(); c.set.asOf(t); await Promise.all([c.set.scene(s.place, yearOf(t), [...this.covers(s.place, new Map<number, { mark?: Handle; stance?: string; act?: string }>([[s.you.pid, s.you], ...Object.entries(s.cast).map(([pid, p]): [number, typeof p] => [Number(pid), p])])), ...Object.entries(s.sets)]), c.actors.ready(cast, s.place === 'kitchen' && s.sets.kitchen?.soup === true)]); if (gone()) return;
    light.uMemory.value = s.sets.memory?.on ? 1 : 0; for (const [id, r] of Object.entries(s.rides)) c.set.trips[id] = r; this.step(0); c.set.update(0, t, 0, c.eye.at, c.eye.ahead);
    c.actors.only(new Set(cast));
    for (const [pid, p] of Object.entries(s.cast)) this.stand(Number(pid), p.mark, p);
    c.things.clear(new Set(Object.keys(s.things)));
    // A comparison freezes one side as soon as this promise resolves.
    // Keep every prop in the shot, including the last one out of the shop.
    await Promise.all(Object.entries(s.things).map(([id, x]) => c.things.put(id, x.at, x.state)));
  }
  private stand(pid: number, mark: Handle, p: Tableau['cast'][string], soft = false) { if (this.c.actors.people[pid]) this.c.actors.put(pid, mark, p, false, soft); }
  /** On their way out when the picture changes. */
  private parting = new Set<number>();
  /** Whether somebody standing at this spot would be in the picture just now. */
  private shows(at: Vector3, more = 1.05): boolean {
    const c = this.c, v = c.stage.camera.fov * Math.PI / 360, p = new Vector3(at.x, at.y + .9, at.z); if (this.passing || light.uFade.value >= .9 || p.distanceTo(c.eye.at) > 45 || c.eye.off(p) > Math.hypot(v, Math.atan(Math.tan(v) * c.stage.camera.aspect)) * more) return false;
    const old = this.sense, f = (old && old.cut === this.cut && Math.abs(old.t - this.t) < .01 ? old : this.sense = { cut: this.cut, t: this.t, f: new Feeler(c.set) }).f; if (!f.hit(c.eye.at, p, 'soft')) return true; p.y = at.y + 1.5; return !f.hit(c.eye.at, p, 'soft');
  }
  private sense: { cut: number; t: number; f: Feeler } | null = null;
  private watched(pid: number): boolean { const a = this.c.actors.cast.get(pid); return !!a && a.fig.root.visible && this.shows(a.fig.root.getWorldPosition(new Vector3())); }
  /** The nearest spot out of the picture with nothing between it and here. People come in from there, and that is where they go. */
  private wings(at: V3): V3 | null {
    const g = this.c.set.ground, eye = this.c.eye.at; for (const r of [2, 3, 4.2, 5.6, 7.4, 9.5]) for (let i = 0; i < 20; i++) {
      const a = i * 2.4, x = at[0] + Math.sin(a) * r, z = at[2] + Math.cos(a) * r, y = g.open(x, z, at[1]); if (y === null || Math.abs(y - at[1]) > .4 || Math.hypot(x - eye.x, z - eye.z) < 1.3 || this.shows(new Vector3(x, y, z), 1.2) || !g.clearWay([x, y, z], at)) continue; return [x, y, z];
    } return null;
  }
  /** Whoever is done here goes, on their own feet if there is somewhere near to go to. */
  private goes(pid: number): void {
    const c = this.c, a = c.actors.cast.get(pid); if (!a || a.off) return; if (!this.watched(pid)) { c.actors.out(pid); return; }
    const p = a.fig.root.getWorldPosition(new Vector3()), f = c.set.ground.floor(p.x, p.z, p.y + .1), to = p.distanceTo(c.eye.at) < 18 && a.stance !== 'lie' ? this.wings([p.x, f?.y ?? p.y, p.z]) : null; if (to) void c.actors.leave(pid, to); else c.actors.out(pid, true);
  }
  /** Somebody is wanted somewhere in the middle of a scene. Nobody is moved like a chess piece while you look on: they walk if it is near, and otherwise they come in from the side. */
  private async comes(x: Of<'be'>, gone: () => boolean, early = false): Promise<void> {
    const c = this.c, a = c.actors.cast.get(x.who), p = x as never as Tableau['cast'][string], w = c.set.where(x.mark!), there = this.shows(w.at); if (!c.actors.people[x.who]) return;
    const upright = !x.stance || x.stance === 'stand' || x.stance === 'sit' || x.stance === 'lean', enter = (): boolean => { const f = there && upright && w.at.distanceTo(c.eye.at) < 14 ? c.set.ground.floor(w.at.x, w.at.z, w.at.y + .3) : null, from = f ? this.wings([w.at.x, f.y, w.at.z]) : null; if (!from) return false; if (!c.actors.cast.has(x.who)) this.stand(x.who, x.mark!, p); c.actors.wait_(x.who, from); return true; };
    if (!a) { if (early || !enter()) return this.stand(x.who, x.mark!, p, there); return this.walks(x, gone); }
    const from = a.fig.root.getWorldPosition(new Vector3()), here = this.shows(from);
    if ((here || there) && from.distanceTo(w.at) < 16) {
      const f = c.set.ground.floor(from.x, from.z, from.y + .1), end = c.set.ground.floor(w.at.x, w.at.z, w.at.y + .3), way = c.set.ground.way([from.x, f?.y ?? from.y, from.z], [w.at.x, end?.y ?? w.at.y, w.at.z]), last = way[way.length - 1]; let long = 0; for (let i = 1; i < way.length; i++) long += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]);
      if (long < 18 && Math.hypot(last[0] - w.at.x, last[2] - w.at.z) < 1.3 && Math.abs(last[1] - w.at.y) < 1) {
        return this.walks(x, gone, long > 6);
      }
    }
    if (here) { await c.pulse.tween(.4, k => a.fig.ghost?.(k), false); if (gone()) return; } if (!early && enter()) return this.walks(x, gone); this.stand(x.who, x.mark!, p, there);
  }
  private async walks(x: Of<'be'>, gone: () => boolean, far = false): Promise<void> {
    const c = this.c, mark = x.mark!; if (x.gaze !== undefined) c.actors.gaze(x.who, null); await Promise.race([c.actors.go(x.who, mark, far ? 'hurry' : 'walk', x.stance), c.pulse.wait(8)]); if (gone() || c.actors.cast.get(x.who)?.mark !== mark) return;
    if (x.gaze !== undefined) c.actors.gaze(x.who, x.gaze === `p:${this.you}` ? 'me' : x.gaze); if (x.mood) c.actors.mood(x.who, x.mood);
  }
  enter(pid: number, place: string, scene: string) {
    this.you = pid; this.place = place; this.scene = scene; this.c.actors.you = pid; this.embody(pid);
  }
  /** Eyes as high as theirs, and their hands. */
  private embody(pid: number) { const c = this.c, p = c.actors.people[pid]; if (c.hands) c.hands.root.visible = !!p; c.eye.build = this.built(pid); if (p) c.hands?.dress(p.look, p.age, p.seed); }
  /** Between people there is no body to speak of: a pair of eyes, a little under two metres of them. */
  private built(pid: number): Build { const p = this.c.actors.people[pid]; if (!p) return { stand: 1.5, torso: .7 }; const h = height(p); return { stand: h * .935, torso: h * .45 }; }
  /** Down there, whatever could be taken hold of is already hanging in the light before anybody says so. */
  signs(v: View) { this.c.set.deep.offer(v.acts.map(a => a.on ?? '').filter(on => on.startsWith('under.') && on !== 'under.hull')); }

  // ---- playing it through
  async play(v: View, people: Record<number, Person>): Promise<boolean> {
    const mine = ++this.cut, c = this.c, b = v.beats; c.actors.people = { ...c.actors.people, ...people }; this.playing = true; this.last = v; c.captions.hold(false); if (this.place === 'under') this.signs(v);
    const gone = () => mine !== this.cut, early = new Set<Beat>();
    for (let i = 0; i < b.length; i++) {
      const x = b[i]; if (gone()) return false;
      if (early.has(x)) continue;
      // The heard phrase and the hands that keep it going start together.
      // Use the half second already allowed after the sound to lift the hands.
      const next = b[i + 1];
      if (x.b === 'hear' && x.cue === 'drumRim' && x.beats?.length && x.at &&
          next?.b === 'do' && next.act === 'drum' && next.at === x.at &&
          next.loop && !next.text && next.who !== this.you) {
        const playing = c.actors.act(next.who, next.act, next.at, true, next.s, next.hand, x.beats.map(b => b / 100));
        await this.hear(x, playing ? DRUM_LIFT : 0);
        i++;
        continue;
      }
      // Whoever is taken out just before the picture changes goes with the picture. Whoever you walk up to is there before you set off.
      if (x.b === 'be' && x.out) { const next = b.slice(i + 1).find(y => !(y.b === 'be' && y.out) && y.b !== 'ride'); if (next?.b === 'cut') { this.parting.add(x.who); continue; } }
      if (x.b === 'me' && x.mark) for (let j = i + 1; j < b.length; j++) { const y = b[j]; if (y.b === 'see' || y.b === 'thing' || (y.b === 'hear' && !y.text)) continue; if (y.b !== 'be' || !y.mark) break; if (y.who !== this.you && !c.actors.cast.has(y.who)) { early.add(y); void this.comes(y, gone, true); } }
      if (x.b === 'be' && x.mark) {
        // Several of them at once, each with whatever they start on when they get there.
        const all = new Map<number, Beat[]>([[x.who, [x]]]); while (i + 1 < b.length) { const y = b[i + 1]; if (early.has(y)) break; if (y.b === 'be' && y.mark && !all.has(y.who)) all.set(y.who, [y]); else if (y.b === 'do' && sets(y) && all.has(y.who)) all.get(y.who)!.push(y); else break; i++; }
        await Promise.all([...all.values()].map(async l => { for (const y of l) if (!gone()) await this.beat(y, gone); })); continue;
      }
      if (x.b === 'cut') { let j = i + 1; while (j < b.length && sets(b[j])) j++; const setup = b.slice(i + 1, j); if (v.scene === 'bench') await this.between.cut(x, setup, v, gone); else { const more = already(setup, b, j); for (const y of more) early.add(y); await this.change(x, [...setup, ...more], v, gone); } this.parting.clear(); i = j - 1; continue; }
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
        c.actors.gaze(x.who, null); const p = c.actors.go(x.who, x.to, x.gait as Gait); if (x.text) c.captions.show({ kind: 'see', text: x.text });
        if (x.watch && c.motion()) {
          const eyes = new Vector3(), actor = `p:${x.who}`;
          const release = c.eye.watch(() => this.point(actor, eyes).addScaledVector(UPWARD, -.13));
          void p.then(release, release);
        }
        if (x.meanwhile === 'together') await p;
        if (x.meanwhile) return c.captions.read(c.pulse, 0);
        /* Nobody speaks before they have got there, unless it is a long way or you are in a hurry. */ const from = c.pulse.now; await Promise.race([p, c.pulse.wait(9)]); if (c.pulse.now - from > 8.9 && c.actors.cast.get(x.who)?.fig.walking) await Promise.race([p, c.pulse.wait(7)]); return c.captions.read(c.pulse, 0);
      }
      case 'do': {
        if (x.who === this.you) { if (x.at) await this.reach(x.act as Gesture, x.at, .9); return; }
        if (x.act === 'tuba' && c.set.concert.active) c.set.concert.join();
        const s = c.actors.act(x.who, x.act, x.at, x.loop, x.s, x.hand); if (x.text) c.captions.show({ kind: 'see', text: x.text }); return c.pulse.wait(x.loop ? 0 : Math.min(s * .5, .8)).then(() => c.captions.read(c.pulse, 0));
      }
      case 'be': {
        if (x.out) return this.goes(x.who); if (x.who === this.you) return; const a = c.actors.cast.get(x.who);
        if (x.mark && (!a || a.mark !== x.mark)) return this.comes(x, gone); if (x.stance && a && a.stance !== x.stance && !a.busy) c.actors.stance(x.who, x.stance);
        /* Put there again, they have stopped what they were doing, unless the next thing said is that they go on. */ if (x.mark && a) a.free = !!a.loop;
        if (x.gaze !== undefined) c.actors.gaze(x.who, x.gaze === `p:${this.you}` ? 'me' : x.gaze); if (x.mood) c.actors.mood(x.who, x.mood); return;
      }
      case 'me': return this.me(x);
      case 'thing': {
        const release = x.id === 'token' && x.state === 'palm' && x.at?.startsWith('p:') && c.motion()
          ? await this.passFare(x.at) : undefined;
        if (gone()) return;
        const s = x.text ? c.captions.show({ kind: 'see', text: x.text }) : 0;
        await c.things.put(x.id, x.at, x.state, release);
        if (release?.mine && !gone()) void c.hands?.leave('R', .46);
        if (x.id === 'yardLamp' && x.state === 'mad') void this.rave('officeLamp');
        return c.captions.read(c.pulse, s);
      }
      case 'ride': { const r = { leaves: x.leaves, arrives: x.arrives, from: x.from }; /* Nobody is left in the water because you were quick. */ if (x.leaves <= this.t + .01) await c.actors.aboard(x.id); c.set.trips[x.id] = r; return; }
      case 'set': if (this.between.set(x.piece, x.opt)) return; if (x.piece === 'memory') { void this.remember(!!x.opt.on, 1.9); return c.pulse.wait(x.opt.on ? 0 : .5); } return void c.set.change(x.piece, x.opt);
      case 'clock': return this.pass(x.t);
      case 'sky': this.weather = x.weather; return;
      case 'rest':
        if (x.minimum) { await Promise.all([c.pulse.wait(x.s), c.pulse.wait(x.minimum, false)]); return; }
        return c.pulse.wait(x.s);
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
      const p = () => this.point(`p:${x.who}`); a.fig.speak(s * .86, x.via === 'far' ? .9 : x.via === 'low' ? .35 : .6, x.text);
      // Nobody talks to somebody without looking at them. If their eyes have something else to do, they finish the sentence on you and go back to it.
      const to = x.to && x.to !== this.you ? `p:${x.to}` : 'me', wheel = a.stance === 'helm' || a.stance === 'drive', late = s > 1.7 ? s * .42 : .1; if (!a.gaze || a.gaze === 'me' || a.gaze === to) { c.actors.gaze(x.who, to); a.fig.heed?.(s); } else c.actors.glance(x.who, to, late, wheel ? 1.3 : s - late + .7);
      c.actors.facing(x.who, this.point(to), s); if (x.to && x.to !== this.you) { c.actors.glance(x.to, `p:${x.who}`, .22, s + .5); c.actors.facing(x.to, p(), s); } if (x.via !== 'far' && x.via !== 'phone' && x.via !== 'radio') c.actors.heard(p(), `p:${x.who}`, x.who, x.to ?? 0, s);
      const [ax, ay] = this.inPicture(p()); c.captions.from(Math.abs(ax) < .97 && Math.abs(ay) < .97 ? 0 : this.side(p()));
      // Heads turn to people near enough to talk to. A shout from the deck below does not need a face.
      const turn = () => { const near = p().distanceTo(c.eye.at), steep = Math.abs(c.eye.toward(p()).pitch); if (!this.faced(p()) && near < 14 && (steep < .5 || near < 3) && (!x.via || x.via === 'low') && c.turns) c.eye.attend(p, { rate: 1.7, edge: .2 }); };
      turn(); if (a.fig.walking) for (const at of [.7, 1.4, 2.1, 2.8]) if (at < s) void c.pulse.wait(at, false).then(() => { if (!gone() && c.actors.cast.get(x.who) === a) turn(); });
    } else { c.captions.from(0); if (mine && x.to) { const t = c.actors.cast.get(x.to); if (t) { if (!t.gaze || t.gaze === 'me') { c.actors.gaze(x.to, 'me'); t.fig.heed?.(s + .5); } else c.actors.glance(x.to, 'me', .15, s + .8); c.actors.facing(x.to, c.eye.at, s); c.actors.heard(c.eye.at, 'me', 0, x.to, s); const p = () => this.point(`p:${x.to}`); if (!this.faced(p())) c.eye.attend(p, { rate: 1.9, edge: .2 }); } } }
    c.sound.hush?.(1, .25); await c.captions.read(c.pulse, s); if (!gone()) await c.pulse.wait(.14); c.sound.hush?.(0, 1.1);
  }
  /** Where in the picture something is: from the middle, 1 at the right edge and 1 at the top. */
  private inPicture(p: Vector3): [number, number] { const e = this.c.eye, d = e.toward(p), v = this.c.stage.camera.fov * Math.PI / 360, a = -turnBy(e.yaw, d.yaw); return [a / Math.atan(Math.tan(v) * this.c.stage.camera.aspect), (d.pitch - e.pitch) / v]; }
  /** Whether you're as good as looking at them already. A phone held upright is narrow, and along the foot of every picture there are words. */
  private faced(p: Vector3): boolean { const [x, y] = this.inPicture(p); return Math.abs(x) < .64 && y < .62 && y > -.3; }
  private side(p: Vector3): -1 | 1 | 2 { const e = this.c.eye, d = turnBy(e.yaw, e.toward(p).yaw); return Math.abs(d) > 2.4 ? 2 : d > 0 ? -1 : 1; }
  private async hear(x: Of<'hear'>, delay = 0) {
    const c = this.c, at = x.at ? this.xyz(x.at) : undefined, s = x.text ? c.captions.show({ kind: 'hear', text: x.text }) : 0, own = this.rung && x.cue === 'bell'; let span = 0;
    if (x.beats) {
      span = (x.beats[x.beats.length - 1] ?? 0) / 100;
      if (!own) {
        const times = x.beats.map(b => b / 100);
        c.sound.rhythm(x.cue as Cue, times, { at, gain: x.gain, force: x.force, ...(delay ? { delay } : {}) });
        for (const time of times) void c.pulse.wait(delay + time, false).then(() => {
          if (x.cue === 'bell') c.set.swing = 1;
          if (x.cue === 'clap' && x.at) c.set.concert.clap(x.at);
          if (x.at) c.ring(this.point(x.at), x.gain ?? 1);
          if (x.at === 'office.window') this.blink('officeLamp');
          if (x.at === 'wren.lamp') this.blink('wrenLamp');
          if (x.at === 'hall.switch') this.blink('hall');
        });
      }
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
    if (x.mark) { const w = c.set.where(x.mark), d = w.at.distanceTo(c.eye.world()); if (x.stance === 'lie' || (w.pose === 'sit' && d < .4)) { c.eye.settle(w, x.stance ?? 'sit'); } else if (d > .35) { legs.push(this.walk(x.mark, x.gait ? 4.7 : 1.8, x.stance, x.look)); if (x.look) { this.lookedAt = x.look; x = { ...x, look: undefined }; } } else if (x.stance) c.eye.pose(x.stance, w); }
    else if (x.stance) c.eye.pose(x.stance);
    if (x.stance === 'lean' && x.at) c.eye.leanOut(c.set.where(x.at)); else if (x.stance || x.mark) c.eye.leanOut(null);
    if (x.look) {
      const l = x.look, near = x.mark ? undefined : CLOSE[l]; this.lookedAt = l;
      c.eye.attend(() => this.sight(l), { force: true, rate: x.mark ? 1.6 : 2.6, hold: !!near });
      if (near && (c.motion() || !l.startsWith('spit.'))) c.eye.peer(() => this.sight(l), ...near);
      legs.push(c.pulse.wait(near ? 2.6 : .7));
    }
    if (x.act && x.at && !this.holding) legs.push(this.reach(x.act, x.at, x.s ?? 1.1)); else if (x.act && !x.at) legs.push(this.manner(x.act));
    await Promise.all(legs);
  }
  private lookedAt = '';
  /** Where everybody else's heads are just now, so as not to walk through one. */
  heads(): [number, number, number][] { const c = this.c, out: [number, number, number][] = []; for (const a of c.actors.cast.values()) { const p = a.pid !== c.actors.you && a.fig.root.visible ? c.actors.point(a.pid, 'eyes') : null; if (p) out.push([p.x, p.y, p.z]); } return out; }
  /** Your own legs, along the floor, at the pace the moment needs. */
  async walk(mark: Handle, speed: number, stance?: Tableau['you']['stance'], look?: Handle) {
    const c = this.c, w = c.set.where(mark), from = c.eye.world(), f = c.set.ground.floor(from.x, from.z, from.y + .1), end = c.set.ground.floor(w.at.x, w.at.z, w.at.y + .3), way = c.set.ground.past(c.set.ground.way([from.x, f?.y ?? from.y, from.z], [w.at.x, end?.y ?? w.at.y, w.at.z]), this.heads());
    let l = 0; for (let i = 1; i < way.length; i++) l += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]);
    const frame = c.eye.body === w.body ? w.body : c.set.land, start = c.eye.world(); c.eye.yaw += c.eye.body.deck.ry - frame.deck.ry; c.eye.body = frame; c.eye.feet.set(...inward(frame.deck, start.x, start.y, start.z));
    const see = () => { if (look) c.eye.attend(() => this.point(look), { force: true, rate: 2.2, hold: true }); }, legs = way.map((p): V3 => inward(frame.deck, ...p)); this.step_ = speed > 3 ? 'run' : 'walk';
    if (l > 14 && speed < 3) await this.skip(legs, l, speed, frame, see); else { const s = clamp(l / speed, .5, 12.5); if (look) void c.pulse.wait(s * .62, false).then(() => { if (this.step_) see(); }); await c.eye.travel(legs, frame, s); } this.step_ = null;
    const n = c.set.where(mark), sit = stance ?? (n.pose === 'sit' ? 'sit' : undefined); if (c.eye.body !== n.body) { c.eye.yaw += c.eye.body.deck.ry - n.body.deck.ry; c.eye.body = n.body; } c.eye.feet.set(...inward(n.body.deck, n.at.x, n.at.y, n.at.z)); if (sit) c.eye.pose(sit, n); if (look) { c.eye.attend(() => this.point(look), { force: true, rate: 2.6 }); await c.pulse.wait(.45); }
  }
  step_: 'run' | 'walk' | null = null;
  /** Further than anybody wants to watch. You set off, and the next you know you're nearly there. Whoever else was on their way has come as far in the meantime. */
  private async skip(way: V3[], l: number, speed: number, frame: Body, see: () => void) {
    const c = this.c, cut = this.cut, [off, rest] = parted(way, 2.7), [, on] = parted(rest, l - 2.7 - 3.3), dark = c.pulse.wait(2.7 / speed - .42, false).then(() => cut === this.cut ? c.curtain.fade(1, .42) : undefined);
    await c.eye.travel(off, frame, 2.7 / speed); await dark; if (cut !== this.cut) return;
    c.eye.feet.set(...on[0]); c.eye.yaw = Math.atan2(on[1][0] - on[0][0], on[1][2] - on[0][2]); c.eye.pitch = -.04;
    c.actors.ahead((l - 6) / speed); see();
    // During a hurried approach the last steps can finish before the set
    // is ready. Keep them concurrent, but never offer a decision in black.
    await Promise.all([c.curtain.fade(0, .5), c.eye.travel(on, frame, 3.3 / speed)]);
  }

  // ---- hands
  holding: Act | null = null;
  /** What a name is fastened to, so that a hand on it goes where it goes. */
  private on(at: Handle): Object3D | undefined { if (at === 'ferry.cord') return this.c.set.cord; if (at === 'ferry.wheel') return this.c.set.wheel; const p = /^p:(\d+)$/.exec(at); if (p) return this.c.actors.cast.get(Number(p[1]))?.fig.root; return this.c.set.where(at).body.group; }
  /** An arm is as long as it is. Further off than that, a hand goes out toward it and stops. */
  private within(at: Handle, most = 1.05): { p: Vector3; near: boolean; grip?: Grip } {
    // The wire is the hanging point. The fingertips need the mouth
    // of the tin, a hand's breadth nearer, even when turning back to it.
    const slot = at === 'yard.latch' ? this.c.things.part('tin', 'slot') : undefined;
    const p = slot ? slot.getWorldPosition(new Vector3()) : this.point(at);
    const l = p.distanceTo(this.c.eye.at);
    if (/^p:/.test(at)) p.y -= .34;
    if (l <= most) return { p, near: true, grip: slot ? 'pinch' : undefined };
    const d = p.clone().sub(this.c.eye.at);
    return { p: this.c.eye.at.clone().addScaledVector(d, .56 / l).addScaledVector(UPWARD, -.1), near: false };
  }
  private async reach(how: Gesture, at: Handle, s: number) {
    const c = this.c, h = c.hands; if (!h || !c.motion() || at === 'me' || at.startsWith('me.') || at.startsWith('under.') || how === 'look' || how === 'listen' || how === 'wait' || how === 'walk') { await c.pulse.wait(Math.min(s, .5)); return; }
    const { p, near, grip: hold } = this.within(at), side = this.handFor(at), grip = near ? hold ?? GRIP[how] ?? 'rest' : 'open'; await Promise.race([h.reach(side, p, grip, { seconds: .42, on: near ? this.on(at) : c.eye.body.group }), c.pulse.wait(.7, false)]); await c.pulse.wait(s * .5); void h.leave(side, .5);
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

  /** Bring the one token up to the other palm before the grip changes.
   * Aim in the recipient's frame, so both wrists ride the launch together. */
  private async passFare(to: Handle) {
    const c = this.c, pid = Number(to.slice(2)), receiver = c.actors.cast.get(pid);
    const hand = receiver?.fig.offeredHand, from = c.things.carrier('token');
    if (!receiver || !hand || !from || from === to) return;
    const on = receiver.body.group, at = receiver.fig.point(hand === 'R' ? 'handR' : 'handL');
    at.y += .055;
    // Start with the giver, track the moving brass through contact, then
    // let the recipient return to the face or task they were watching.
    if (from === 'me') {
      if (!c.hands || c.things.mine.R !== 'token') return;
      c.actors.glance(pid, 'token', .10, 1.08);
      const look = at.clone().lerp(receiver.fig.point('eyes'), .30);
      c.eye.attend(() => look, { force: true, rate: 5 });
      // Come in from Kit’s right. His wrist should turn far enough to
      // let the token drop off the side, with its face still in view.
      const normal = c.eye.at.clone().sub(at).applyAxisAngle(UPWARD, 1.04);
      await Promise.race([c.hands.reach('R', at, 'palm', { seconds: .64, on, normal, roll: 2.4 }), c.pulse.wait(.88, false)]);
    } else {
      const giver = c.actors.cast.get(Number(from.slice(2)));
      if (!giver || giver.fig.walking) return;
      c.actors.glance(pid, 'token', .14, 1.12);
      giver.fig.act('give', { at, on, hand: 'R' });
      await c.pulse.wait(.72, false);
    }
    const coin = c.things.get('token');
    if (!coin?.parent) return;
    if (from === 'me') c.hands?.tie();
    coin.updateWorldMatrix(true, false);
    return { pose: coin.matrixWorld.clone(), pulse: c.pulse, mine: from === 'me' };
  }
  /** Take hold of something you might not go through with. */
  async take(a: Act) {
    this.holding = a; if (Array.isArray(a.with?.pegs)) this.c.things.plan?.think(a.with.pegs as number[]); const c = this.c, h = c.hands, at = a.on;
    // The coin stays in Kit's palm while he turns to face the recipient.
    if (a.how === 'give' && at?.startsWith('p:') && c.things.mine.R === 'token') {
      c.eye.attend(() => this.point(at).addScaledVector(UPWARD, -.18), { force: true, rate: 3 });
      c.actors.gaze(Number(at.slice(2)), 'me');
      return;
    }
    const v = a.play ? this.aim(a) : null; c.eye.focus(v ? v.zoom : 1); if (v?.lean) c.eye.leanOut(c.set.where(v.lean)); if (v || at) c.eye.attend(v ? v.at : () => this.point(at!), { force: true, rate: 3 });
    if (!h || !at || !c.motion() || at.startsWith('under.')) return; const soon = (p: Promise<unknown>) => Promise.race([p, c.pulse.wait(.8, false)]), pid = /^p:(\d+)$/.exec(at);
    if (a.how === 'give' && c.things.mine.R) { const p = c.eye.at.clone().addScaledVector(c.eye.ahead, .5).addScaledVector(UPWARD, -.2); await soon(h.reach('R', p, 'palm', { seconds: .5, on: c.eye.body.group })); if (pid) c.actors.gaze(Number(pid[1]), 'me'); return; }
    if (a.how === 'look' || a.how === 'listen' || a.how === 'wait' || a.how === 'walk' || ((a.how === 'signal' || a.how === 'talk') && !at.includes('radio'))) return;
    if (a.play) { const both = this.fit(a); if (both) { await soon(both); return; } }
    const { p, near, grip } = this.within(at); await soon(h.reach(a.play === 'bell' ? 'R' : this.handFor(at), p, near ? grip ?? GRIP[a.how ?? 'hold'] ?? 'wrap' : 'open', { seconds: .5, on: near ? this.on(at) : c.eye.body.group, ...(a.play === 'bell' ? { size: .024 } : {}) }));
  }
  /** What you watch while your hands are busy. It's hardly ever your hands. */
  private aim(a: Act): { at: () => Vector3; zoom: number; lean?: Handle } | null {
    const c = this.c, b = c.eye.body, at = a.on!, over = (x: number, y: number, z: number) => () => b.world([x, y, z]), here = this.c.eye.at;
    if (a.play === 'steer' && a.with?.oars) return this.place === 'row' ? { at: over(-9, -1.1, 0), zoom: 0 } : { at: over(-15, .9, 1.4), zoom: 0 };
    if (a.play === 'steer') return { at: () => this.point('ferry.ahead'), zoom: 0 };
    if (a.play === 'tune' && a.with?.hands !== 'pim') return { at: () => this.point('hall.pin').clone().lerp(this.point('hall.glass'), .5), zoom: .7, lean: 'hall.pinLean' };
    if (a.play === 'tune') return { at: () => this.point('hall.glass').clone().add(new Vector3(-.3, 0, 0)), zoom: .7 };
    if (a.play === 'left') return at === 'gus.arm' ? { at: () => new Vector3(here.x - 9, here.y - 2.3, here.z), zoom: 0 } : { at: () => this.point(at).clone().lerp(this.point('hall.hands'), c.stage.camera.aspect < 1 ? .35 : .8).addScaledVector(UPWARD, .04), zoom: .2 };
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
    if (a.play === 'left') { const p = this.point(a.on!), on = this.on(a.on!); return h.reach('L', p.clone().addScaledVector(r, a.on === 'gus.arm' ? 0 : -.07).addScaledVector(UPWARD, .02), 'rest', { seconds: s, on }); }
    if (a.play === 'drum') { const p = this.point(a.on!), on = c.eye.body.group; return Promise.all((['L', 'R'] as const).map(k => h.reach(k, p.clone().addScaledVector(r, k === 'R' ? .15 : -.15).addScaledVector(UPWARD, .22), 'wrap', { seconds: s, on }))); }
    return null;
  }
  /** Changed your mind. */
  release() { this.loose(); this.holding = null; this.c.eye.focus(0); if (!this.heft) void this.c.hands?.leave(undefined, .45); }
  /** Whatever was being worked goes back to doing what it does by itself. */
  private loose() { this.toy = null; if (this.holding?.play === 'tune') this.c.eye.leanOut(null); if (this.holding?.play === 'doors') this.push(0); const m = this.c.set.moving; m.oar = m.scull = m.beak = null; this.c.things.water = null; for (const o of Object.values(this.c.set.adrift)) o.held = false; this.c.things.plan?.think(null); }
  done() { this.loose(); this.holding = null; this.c.eye.focus(0); void this.c.pulse.wait(.5, false).then(() => { if (!this.holding && !this.heft && this.c.things.mine.R !== 'token') void this.c.hands?.leave(undefined, .6); }); }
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
  /** Covers go over whoever is in bed, as far as they reach, and lie flat over nobody. */
  private covers(place: string, all: Map<number, { mark?: Handle; stance?: string; act?: string }>): [string, Options][] {
    const beds = BEDS[place]; if (!beds) return []; const lie = [...all].filter(([, p]) => p.stance === 'lie' && !!p.mark && beds.includes(p.mark)), long = beds.map(m => { const who = lie.find(([, p]) => p.mark === m)?.[0], p = who === undefined ? undefined : this.c.actors.people[who]; return p ? height(p).toFixed(2) : '0'; });
    return [[place, { abed: long.join(','), ...(lie.length && lie.every(([, p]) => p.act === 'sleep') ? { asleep: true } : {}) }]];
  }
  /** Leaving one pair of eyes for another. */
  private async change(x: Of<'cut'>, setup: Beat[], v: View, gone: () => boolean) {
    const c = this.c, first = !this.started, under = this.place === 'under', into = x.place === 'under', before = { you: this.you, t: this.t, at: c.eye.at.clone(), ahead: c.eye.ahead.clone(), body: c.eye.body, feet: c.eye.feet.clone(), yaw: c.eye.yaw, stance: c.eye.stance };
    // Somebody else, about now, and not far off: there is a way there. Nobody flies back to themselves. They walk there if it is only a step, and otherwise it is a blink.
    const about = !first && x.t - before.t > -1.5 && x.t - before.t <= 12 && !SEALED.has(this.place) && !SEALED.has(x.place), dark = light.uFade.value > .95, near = about && !dark && x.who !== before.you, self = about && x.who === before.you, on = self && !dark && this.goesOn(x, setup), lying = new Map<number, { mark?: Handle; stance?: string; act?: string }>([[x.who, { mark: x.mark, stance: x.stance }]]), said = setup.filter((s): s is Of<'set'> => s.b === 'set').map((s): [string, Options] => [s.piece, s.opt]); this.started = true;
    for (const s of setup) if (s.b === 'be' && s.mark) lying.set(s.who, { mark: s.mark, stance: s.stance }); else if (s.b === 'do') { const l = lying.get(s.who); if (l) l.act = s.act; } said.unshift(...this.covers(x.place, lying));
    c.captions.clear(); if (!near && !on && !first && !this.washed) await c.curtain.fade(1, self ? .3 : .8); if (into) { this.t = x.t; this.limit = x.t + .85; }
    // The first sky and the light through the windows are already
    // being made while the set arrives. Hold them at the opening hour.
    if (first && !into) this.t = this.limit = x.t;
    const here = new Set<number>([x.who]); for (const s of setup) if (s.b === 'be' && s.mark) here.add(s.who);
    if (x.fresh) { c.set.forget(); said.unshift(...x.fresh); } c.set.asOf(x.t); await Promise.all([c.set.scene(x.place, yearOf(x.t), said), c.actors.ready([...here, ...(near ? [before.you] : [])], x.place === 'kitchen' && said.some(([k, o]) => k === 'kitchen' && o.soup === true))]); if (gone()) return;
    { const m = said.filter(([p]) => p === 'memory').pop(); if (!near && !on) light.uMemory.value = m?.[1].on ? 1 : 0; else void this.remember(!!m?.[1].on, 2.4); }
    for (const s of setup) if (s.b === 'ride') c.set.trips[s.id] = { leaves: s.leaves, arrives: s.arrives, from: s.from };
    if (near) { this.you = x.who; this.place = x.place; this.scene = v.scene; } else this.enter(x.who, x.place, v.scene); if (into) this.signs(v); c.set.update(0, near ? this.t : x.t, 0, c.eye.at, c.eye.ahead);
    // A cut forgets everything that was put out before it, unless it's said again. What's in sight stays till it's out of sight, but it isn't in your hands any more.
    { const kept = new Set(setup.flatMap(s => s.b === 'thing' ? [s.id] : [])); if (!near && !on) c.things.clear(kept); else for (const id of [c.things.mine.L, c.things.mine.R]) if (id && !kept.has(id)) void c.things.put(id, null); }
    if (near) {
      // Whoever we were stays where they are, and can be seen from outside.
      if (c.actors.people[before.you]) {
        // Sitting, they face the way the seat does, and only their head is turned to what you were looking at. On their feet, they face it.
        const mark = this.lastMark ?? x.mark, w = c.set.where(mark), set = c.eye.seated, a = c.actors.put(before.you, mark, { stance: before.stance === 'helm' ? 'stand' : before.stance }); before.body.group.add(a.fig.root); a.body = before.body; a.fig.place(before.feet, set ? w.face - before.body.deck.ry : before.yaw, before.stance === 'helm' ? 'stand' : before.stance, set ? w.h || .46 : 0); a.fig.gaze(before.at.clone().addScaledVector(before.ahead, 5)); /* You are still in there. It comes out of the air once you’re a step away from it. */ a.fig.ghost?.(1); c.actors.you = 0;
      }
      // Whoever is about already, and can be seen, goes there on their own feet. You yourself go there once the camera is out of your head.
      const me = setup.filter((s): s is Of<'be'> => s.b === 'be' && !!s.mark && s.who === before.you).pop(), mine = (s: Beat) => !!me && 'who' in s && s.who === before.you;
      for (const s of setup) if (s.b === 'be' && s.mark && s.who !== before.you) { const a = c.actors.cast.get(s.who); if (a?.mark === s.mark && a.fig.walking) { if (s.gaze) c.actors.gaze(s.who, s.gaze); } else void this.comes(s, gone, true); }
      this.stand(x.who, x.mark, { mark: x.mark, stance: x.stance }); for (const s of setup) if (s.b !== 'ride' && s.b !== 'set' && !(s.b === 'be' && s.mark) && !mine(s)) await this.beat(s, gone);
      c.things.reseat(); await this.fly(x, { ...before, to: me?.mark }, gone);
      if (me && !gone()) { this.stand(me.who, me.mark!, me as never, this.shows(c.set.where(me.mark!).at)); for (const s of setup) if (mine(s) && s !== me) await this.beat(s, gone); }
    } else if (on) { for (const pid of this.parting) c.actors.out(pid, true);
      this.t = Math.max(this.t, x.t); this.limit = x.t + .85; for (const s of setup) if (s.b !== 'ride' && s.b !== 'set') await this.beat(s, gone); if (gone()) return; await this.walk(x.mark, 1.9, x.stance, x.look);
    } else {
      this.t = x.t; this.limit = x.t + .85; c.actors.only(here); for (const s of setup) if (s.b !== 'ride' && s.b !== 'set') await this.beat(s, gone);
      const w = c.set.where(x.mark); c.eye.settle(w, x.stance ?? 'stand', into ? c.set.deep.where('under.ahead') : x.look ? this.framed(x.look) : undefined);
    }
    if (gone()) return; c.actors.only(here); c.actors.you = x.who; const me = c.actors.cast.get(x.who); if (me) c.actors.out(x.who); c.things.reseat();
    this.t = Math.max(this.t, x.t); this.limit = x.t + .85; this.lastMark = x.mark; if (x.look && !into) c.eye.attend(() => this.framed(x.look!), { force: true, hold: false }); void c.set.soon(x.place);
    if (into) { if (first) this.setWash(DEEP, 1); void c.curtain.fade(0, .01); await this.arrive(gone); return; }
    if (x.title && !first) { await c.curtain.fade(1, .9); this.clearWash(); await c.curtain.card(x.title, x.sub, 3); } else if (x.title) await c.curtain.card(x.title, x.sub, 0); else if (under && this.washed) await this.tint(WARM, 0, 1.9); else { this.clearWash(); if (!near && !on) await c.curtain.fade(0, self ? .45 : .9); } if (!gone()) c.captions.tick(clockText(x.t));
  }
  lastMark: Handle | null = null;
  /** Whether it is only a few steps to there, and everybody and everything is where it was. */
  private goesOn(x: Of<'cut'>, setup: Beat[]): boolean {
    const c = this.c; if (x.place !== this.place || x.t - this.t > 1 || x.title || c.eye.seated || c.eye.stance === 'helm') return false; for (const s of setup) { if (s.b === 'set' || s.b === 'ride' || s.b === 'sky') return false; if (s.b === 'be' && s.mark && c.actors.cast.get(s.who)?.mark !== s.mark) return false; } if ([...c.actors.cast.keys()].some(p => p !== x.who && !this.parting.has(p) && !c.actors.cast.get(p)!.off && !setup.some(s => s.b === 'be' && s.who === p))) return false;
    const w = c.set.where(x.mark), from = c.eye.world(), way = c.set.ground.way([from.x, from.y, from.z], [w.at.x, w.at.y, w.at.z]); let l = 0; for (let i = 1; i < way.length; i++) l += Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]); const end = way[way.length - 1]; return w.body === c.eye.body && l < 14 && Math.hypot(end[0] - w.at.x, end[2] - w.at.z) < 1.3;
  }
  /** The same minute, from the other side. The camera goes with the sound that both of them heard, by whatever is open: see passage.ts. */
  async fly(x: Of<'cut'>, from: { t: number; you: number; stance?: Stance; to?: Handle }, gone: () => boolean) {
    const c = this.c, stance = x.stance ?? 'stand', t0 = this.t, build = this.built(x.who), there = <T>(job: () => T): T => { c.set.update(0, x.t, 0, c.eye.at, c.eye.ahead); const r = job(); c.set.update(0, t0, 0, c.eye.at, c.eye.ahead); return r; }, face = () => x.look ? this.point(x.look) : undefined, get = (pid: number) => pid ? c.actors.cast.get(pid) : undefined;
    this.limit = t0; this.passing = true; const bare = { nobody: !from.you && !x.who }, ends = { from: { ...c.eye.end, ...bare }, to: { ...there(() => Eye.would(c.set.where(x.mark), stance, build, face())), ...bare } }, way = c.motion() ? await this.plan({ ...ends, t0, t1: x.t, others: this.about(from.you, x.who) }, gone) : null; if (gone()) return;
    if (!way) { await c.curtain.fade(1, .35); if (gone()) return; this.passing = false; this.t = x.t; this.limit = x.t + .85; get(from.you)?.fig.ghost?.(0); c.set.update(0, x.t, 0, c.eye.at, c.eye.ahead); this.embody(x.who); c.actors.you = x.who; c.eye.settle(c.set.where(x.mark), stance, face()); await c.curtain.fade(0, .5); return; }
    const was = c.eye.snap(), spot = new Vector3(); this.embody(x.who); if (c.hands) c.hands.root.visible = false; there(() => c.eye.settle(c.set.where(x.mark), stance, face())); c.eye.board(way, was); c.sound.play('soft', { gain: .4 }); void this.goOn(from.you, from.stance, gone, from.to);
    // Nobody is seen from inside their own head. They come out of the air a step away, and are gone again a step before. The same goes for anybody you brush past on a full bus.
    const near = (pid: number, eyes: Vector3, a: number, b: number) => { const f = get(pid)?.fig; if (!f) return; const g = smooth(clamp((a - eyes.distanceTo(c.stage.camera.position)) / (a - b), 0, 1)); f.root.visible = g < .995; f.ghost?.(g); };
    const close = way.flaws.includes('somebody') ? .62 : .38; await c.pulse.tween(way.seconds, k => { c.eye.carry(k); this.t = minuteAt(way, k); near(from.you, way.from.world(ends.from.at, spot), 1.05, .5); near(x.who, way.to.world(ends.to.at, spot), 1.05, .5); for (const [pid, a] of c.actors.cast) if (pid !== from.you && pid !== x.who) near(pid, a.fig.point('eyes'), close, close * .66); if (way.lying && k > .93) light.uFade.value = clamp((k - .93) / .06, 0, 1); }, true);
    this.passing = false; c.actors.you = x.who; for (const a of c.actors.cast.values()) { a.fig.root.visible = a.pid !== x.who; a.fig.ghost?.(0); } c.eye.land(); if (c.hands) c.hands.root.visible = !!c.actors.people[this.you]; if (gone()) return; if (way.lying) { light.uFade.value = 1; await c.curtain.lids(1, 1.6); }
  }
  /** What you did last. */
  did: Act | null = null;
  /** You are out of there, and whoever it was is still doing what you had them do. Then they go back to their work. */
  private async goOn(pid: number, stance: Stance | undefined, gone: () => boolean, to?: Handle) {
    const c = this.c, did = this.did, a = c.actors.cast.get(pid), mark = this.lastMark; this.did = null; if (!a) return;
    if (did?.on && did.how && STILL_AT.has(did.how) && !/^(me|under)\b/.test(did.on) && this.point(did.on).distanceTo(a.fig.point('chest')) < 1.05) { const s = c.actors.act(pid, did.how, did.on); await c.pulse.wait(s, true); } else await c.pulse.wait(.6, true);
    if (!gone() && this.passing && to && c.actors.cast.get(pid) === a) return c.actors.go(pid, to, 'hurry');
    if (!gone() && this.passing && stance === 'helm' && mark && c.actors.cast.get(pid) === a) await c.actors.go(pid, mark, 'walk', 'helm');
  }
  /** Think of a way, a little every frame. Nobody waits for it much longer than a second. */
  private async plan(q: Request, gone: () => boolean): Promise<Passage | null> {
    const c = this.c, begun = performance.now(); let was = begun, job: Generator<void, Passage | null> | null = null, way: Passage | null = null;
    await c.pulse.until(() => {
      const now = performance.now(), most = clamp((now - was) * .4, 6, 60); was = now; if (gone()) return true; job ??= passage(c.set, new Feeler(c.set), { ...q, enough: () => performance.now() - begun > 1300 });
      for (let r = job.next(); ; r = job.next()) { if (r.done) { way = r.value; return true; } if (performance.now() - now > most) return false; }
    }, 30); return way;
  }
  /** Everybody else who is about, and how much of the air they take up. */
  private about(...but: number[]): Bystander[] {
    const c = this.c, out: Bystander[] = [], one = (body: Body, r: Vector3, high: number) => out.push({ body, at: [r.x, r.y, r.z], high }); for (const a of c.actors.cast.values()) { if (but.includes(a.pid)) continue; const e = a.fig.point('eyes'), f = a.fig.root.getWorldPosition(new Vector3()); one(a.body, a.fig.root.position, Math.max(.4, e.y - f.y + .14)); } for (const e of c.folk?.() ?? []) if (e.fig) one(e.body, e.fig.root.position, e.tall); return out;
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
