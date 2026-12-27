// Somebody has hold of the end of it, and pulls. As far as they pull, the years
// come undone: the edge goes over everything there is a picture of, and what
// is on the other side of it is what was there before. Let go, and it stays.
// The other way, in the other town's wool, it is knitted up again.
//
// Nobody's eyes are looking. The camera stands in a few places, and goes from
// one to the next along the thread, across the river if it has to.
import { BufferAttribute, BufferGeometry, Group, Mesh, Vector3, type ShaderMaterial } from 'three';
import { dateText, minuteOf, START, yearOf } from '../core/clock.ts';
import type { Act, View } from '../core/scene.ts';
import type { Cue, Sound } from '../audio/types.ts';
import { clearMaterial } from '../render/clear.ts';
import { fold, folded, SLOPE, take, Yarn, away } from '../render/fold.ts';
import { leafMaterial } from '../render/leaves.ts';
import { look as light } from '../render/look.ts';
import type { Stage } from '../render/stage.ts';
import type { Actors, MakeFigure, Person, Sculptor } from './actors.ts';
import type { Captions } from './captions.ts';
import type { Crowd } from './crowd.ts';
import type { Eye } from './eye.ts';
import type { Handles } from './handles.ts';
import type { Known } from './host.ts';
import { idOf, LAYOUT, type Area, type Entry } from './layout.ts';
import { Loft, type Coat, type Row } from './loft.ts';
import type { Pages } from './pages.ts';
import { SPUN, YARN, type Curtain, type Performer, type V3 } from './performer.ts';
import type { Plate } from './plate.ts';
import { clamp, ease, smooth, turnBy, type Pulse } from './pulse.ts';
import type { TownSet } from './set.ts';
import { ABOUT, AREAS, between, STAGE, type Shot } from './shots.ts';
import { lineOf, Spool, type Line } from './spool.ts';
import type { Things } from './things.ts';
import { edgeAt, Track } from './track.ts';
import { Walkers } from './walkers.ts';

export interface RewindCrew { ui: HTMLElement; stage: Stage; set: TownSet; eye: Eye; actors: Actors; things: Things; crowd: Crowd; performer: Performer; sound: Sound; pulse: Pulse; curtain: Curtain; captions: Captions; handles: Handles; plate: Plate; make: MakeFigure; sculpt: Sculptor | null; who: (pid: number, k: Known) => Person; still: () => boolean; act: (a: Act) => void }
interface Pose { at: Vector3; yaw: number; pitch: number; fov: number }
interface Pair { e: Entry; id: string; a: Row; b: Row }
const PAPER: V3 = [.47, .445, .37], GOLD: V3 = [.62, .36, .10], RED = [.80, .064, .020] as const, WARM = [.86, .50, .14] as const, UP = new Vector3(0, 1, 0);
/** What each kind of thing sounds like from where it happened. */
const HEARD: Record<string, Cue> = { shut: 'hammer', closed: 'doorIron', opened: 'doorIron', works: 'press', hired: 'page', letgo: 'page', quit: 'doorWood', moved: 'doorWood', arrived: 'airbrake', left: 'airbrake', missed: 'horn', late: 'horn', chose: 'bell', started: 'flap', built: 'hammer', mended: 'hammer', partnered: 'latch', told: 'soft', nobody: 'latch', born: 'lantern', gave: 'token' };
/** One page at most so many times as quickly as it would like to go. */
const HURRY = 6.5;

export class Rewind {
  readonly spool: Spool; readonly loft: Loft; readonly yarn = new Yarn(1400); readonly folk: Walkers;
  /** The years are in somebody's hand. */ on = false;
  track: Track | null = null; /** How far along. */ p = 0;
  private c: RewindCrew; private aim: number | null = null; private pace = 1; private speed = 0; private held: { p: number; d: number } | null = null; private then: (() => void) | null = null; private tug = 0; private stuck = 0; private acts: readonly Act[] = []; private view: View | null = null; private pages: Pages | null = null; private clock = 0;
  private from: { pose: Pose; k: number; s: number } | null = null; private push = 0; private nodding = 0; private last = -1; private pairs: Pair[] = []; private pairsOf = ''; private rooted = ''; private laid = new Set<string>(); private grit = 0; private wheel = 0; private era = 0; private lead = new Vector3(); private done = false; private reach_ = 0; private turning: { to: number; k: number; there: boolean; rest: number } | null = null; private shown = 0; private tried = false;
  constructor(c: RewindCrew) {
    this.c = c; this.spool = new Spool(c.ui); this.loft = new Loft(c.set); this.folk = new Walkers({ set: c.set, make: c.make, sculpt: c.sculpt, who: c.who, still: c.still }); c.stage.scene.add(this.yarn.mesh);
    this.spool.onpull = (k, d, v) => this.pulled(k, d, v); this.spool.ongo = n => { this.learned(); this.go(n, 2.4); }; this.spool.onact = a => this.did(a); this.spool.onwheel = d => { this.wheel += d; if (Math.abs(this.wheel) > 46) { const n = Math.sign(this.wheel); this.wheel = 0; this.nudge(n); } }; this.spool.ontap = () => { if (this.aim !== null) this.halt(); };
  }

  // ---- what somebody does with it
  private get perPage(): number { const r = this.c.stage.renderer.domElement; return clamp(Math.min(r.clientWidth, r.clientHeight) * .27, 74, 210); }
  private pulled(k: 'take' | 'move' | 'let', d: number, v: number): void {
    const t = this.track; if (!t || !t.end) return; if (k === 'take') { this.then = null; this.aim = null; this.shown = 0; this.held = { p: this.p, d: 0 }; return; } if (Math.abs(d) > 12) this.learned(); const h = this.held; if (!h) return; h.d = d / this.perPage; if (k === 'move') { if (t.way === 'back' && this.p > t.end - .001 && h.d - this.span(h.p) > .42) { this.held = null; this.enter(); } return; }
    this.held = null; if (t.way === 'both') { if (Math.abs(v) > 260) this.go(v > 0 ? 1 : 0, 1.8); return; }
    // Past a third of the way it goes on by itself. A flick goes on for as many as it had in it.
    const at = Math.floor(this.p + 1e-6), u = this.p - at, more = Math.abs(v) > 300 ? Math.sign(v) * Math.min(6, Math.floor(Math.abs(v) / 520)) : 0, to = v > 300 ? at + 1 + more : v < -300 ? at + (u > 1e-3 ? 0 : -1) + more : d > 0 ? at + (u > .33 ? 1 : 0) : at + (u < .67 ? 0 : 1); if (Math.abs(to - this.p) > 1e-4) this.go(clamp(to, 0, t.end), 1.5 + Math.abs(more) * .5);
  }
  /** How much of a pull it takes to get from here to the end. */
  private span(p: number): number { const t = this.track!; let d = 0; for (let i = Math.floor(p); i < t.end; i++) d += (i === Math.floor(p) ? 1 - (p - i) : 1) * Math.sqrt(t.segs[i].seconds / 1.5); return d; }
  /** One more, or one fewer. */
  private nudge(n: number): void { const t = this.track; if (!t) return; this.learned(); if (t.way === 'back' && n > 0 && this.p > t.end - .001) { this.enter(); return; } const at = this.aim ?? this.p; this.go(clamp(n > 0 ? Math.floor(at + 1e-6) + n : Math.ceil(at - 1e-6) + n, 0, t.end), 1.6); }
  private go(to: number, pace: number, then: (() => void) | null = null): void { this.aim = to; this.pace = pace; this.then = then; this.held = null; if (Math.abs(to - this.p) < 1e-5) { this.p = to; this.aim = null; this.then = null; then?.(); } }
  private halt(): void { this.then = null; const t = this.track!, back = this.aim! < this.p; this.aim = back ? Math.floor(this.p + 1e-6) : Math.min(t.end, Math.ceil(this.p - 1e-6)); this.pace = 1.6; }
  /** All the way back, and into it. */
  private enter(): void { const a = this.acts.find(x => x.id === 'end'); if (a) this.c.act(a); }
  private did(a: Act): void {
    this.learned();    if (a.id === 'end' && this.on && this.track?.way === 'back') { if (this.p > this.track.end - .001) { this.c.act(a); return; } this.speed = 0; this.go(this.track.end, 0, () => { const era = this.era; void this.c.pulse.wait(1.5, false).then(() => { if (this.era === era && this.on && this.p > this.track!.end - .001 && !this.held) this.enter(); }); }); return; } this.c.act(a);
  }
  /** What the keyboard can do. Left is back. */
  key(k: string): boolean { if (!this.on || !this.track?.end) return false; const way = this.track.way === 'back' ? 1 : -1; switch (k) { case 'ArrowLeft': case 'ArrowDown': case 'a': this.nudge(way); return true; case 'ArrowRight': case 'ArrowUp': case 'd': this.nudge(-way); return true; case 'Home': this.go(way > 0 ? this.track.end : 0, 5); return true; case 'End': this.go(way > 0 ? 0 : this.track.end, 5); return true; case ' ': if (this.aim !== null) this.halt(); else { const a = this.acts.find(x => x.id === 'end'); if (a) this.did(a); } return true; default: return false; } }

  // ---- coming and going
  /** The way to the first of it, from wherever this is. True once it is somebody's turn. */
  async play(v: View, pages: Pages, gone: () => boolean): Promise<boolean> {
    const c = this.c, p = c.performer, room = v.key.replace(/[~#].*/, ''), mine = ++this.era, over = (): boolean => gone() || mine !== this.era, moves = !c.still(), way = room === 'bench/loom' ? 'back' : pages.on?.pages.length ? 'on' : 'both', t = Track.of(pages, way), back = way === 'back' && this.pages?.id === pages.id && this.done, start = back ? t.end : way === 'both' ? 1 : 0, s = t.stops[start], shot = s.shot, bank = shot.bank;
    const wool = way === 'back' ? YARN : SPUN; c.captions.clear(); c.plate.clear(); c.handles.clear(); this.spool.offer([]); this.acts = []; this.view = v; this.pages = pages; this.held = null; this.then = null; this.aim = null;
    const near = !this.on && p.place !== 'under' && c.set.now.area !== 'station' && !['home', 'room'].includes(p.place) && c.eye.at.distanceTo(new Vector3(...shot.wide[0])) < 110 && moves && way === 'back' && !back, was = this.eyes();
    // The other one is on the picture already. Undone as far as this one, it is the same picture.
    if (this.on && this.track?.way === 'both' && way === 'back') { if (this.p > .001) await new Promise<void>(r => this.go(0, 1.4, r)); if (over()) return false; }
    else if (this.on) { await c.curtain.knit(wool, moves ? 1.1 : .5); if (over()) return false; this.rest(); }
    else if (p.between.here) { await p.between.under(c.set.where(p.place === 'under' ? 'square' : 'square').at.clone().set(...shot.knot), gone); if (over()) return false; }
    else if (!near) { await c.curtain.knit(wool, moves ? 1.1 : .5); if (over()) return false; }
    const first = !this.on; this.shown = 0; this.turning = null; if (first) { c.eye.hold = { at: was.at.clone(), to: this.ahead(was), fov: was.fov }; p.limit = p.t; void c.sound.theme('under' as never); }
    if (near) void this.scatter(over); else { c.actors.only(new Set()); c.things.clear(new Set()); c.crowd.clear(); }
    p.enter(0, STAGE[bank], 'bench'); for (const k of Object.keys(c.set.trips)) delete (c.set.trips as Record<string, unknown>)[k]; if (!near) { light.uMemory.value = 0; p.weather = 'haze'; }
    if (first) { this.laid.clear(); this.laid.add(bank); c.set.forget(); c.set.recall(s.walls); await Promise.all([c.set.scene(STAGE[bank], s.year, []), c.stage.tier === 'low' ? null : c.set.need(...ABOUT[bank])]); if (over()) return false; if (near) { c.things.clear(new Set()); light.uMemory.value = 0; } p.weather = 'haze'; }
    this.track = t; this.p = start; this.done = false; this.last = -1; this.pairsOf = this.rooted = ''; this.on = true; this.folk.begin(t); this.folk.most = c.stage.tier === 'high' ? 6 : c.stage.tier === 'medium' ? 4 : 2; this.loft.most = c.stage.tier === 'high' ? 20 : c.stage.tier === 'medium' ? 10 : 6; if (way === 'both' && first) { this.folk.clear(); }
    const hue = way === 'back' ? RED : WARM; fold.uFoldHue.value.setRGB(hue[0], hue[1], hue[2]); this.tie(); this.spool.open(t.end, way !== 'back', way !== 'back', way === 'both'); if (first && near) { this.from = { pose: was, k: 0, s: clamp(1.6 + was.at.distanceTo(new Vector3(...shot.wide[0])) / 26, 2, 5) }; } else if (first) this.push = 1; this.say();
    // Everything there is to see from the first place has to be there before anybody sees it.
    for (let i = 0; i < 600 && !this.have(start) && !over(); i++) { this.stock(); await new Promise(r => setTimeout(r, 30)); } if (over()) return false;
    if (first && !near) { this.before(0); c.set.update(0, p.t, 0, c.eye.at, c.eye.ahead); if (c.curtain.wool) { p.clearWash(); await c.curtain.fade(0, moves ? 1.7 : .6); } else await p.tint(PAPER, 0, moves ? 1.1 : .6); if (over()) return false; p.clearWash(); } else if (near) { await c.pulse.wait(this.from ? this.from.s : 0, false); if (over()) return false; } void this.brew();
    if (way === 'on') { await c.pulse.wait(1.1, false); if (over()) return false; await new Promise<void>(r => { this.speed = 0; this.go(t.end, 0, r); }); if (over()) return false; await this.settle(pages); } if (over()) return false;
    if (way !== 'back') { if (v.stage.note) c.plate.show(v.stage.note); if (way === 'both') this.names(); } this.acts = v.acts; this.spool.offer(v.acts); if (way === 'back' && !back && !this.tried) this.shown = .01; return true;
  }
  /** It is all knitted up. From here on it is only the two of them, side by side. */
  private async settle(pages: Pages): Promise<void> { const t = Track.of(pages, 'both'); this.track = t; this.p = 1; this.aim = null; this.held = null; this.last = -1; this.pairsOf = this.rooted = ''; this.folk.clear(); this.tie(); this.spool.open(t.end, true, true, true); this.names(); this.say(); }
  private names(): void { const n = this.view?.stage.note ?? [], a = n.find((r, i) => r.k === 'changed' && i === 1)?.head ?? '', b = n.find(r => r.k === 'changed')?.head ?? ''; this.mine_ = a || 'As it was'; this.theirs = b || 'The other way'; }
  private mine_ = ''; private theirs = '';
  /** Into the knot, until there is nothing in the picture but wool. */
  async into(gone: () => boolean): Promise<void> {
    if (!this.on || !this.track) return; const c = this.c, p = c.performer; this.done = true; this.spool.offer([]); this.acts = []; this.held = null; this.aim = null; if (c.still()) { await c.curtain.knit(YARN, .5); return; } const from = this.pose(this.p), knot = new Vector3(...this.track.stops[this.track.near(this.p)].shot.knot), d = knot.clone().sub(from.at), l = d.length(), way = d.clone().divideScalar(l), yaw = Math.atan2(way.x, way.z), pitch = Math.asin(way.y); c.sound.play('undertow', { gain: .45, pitch: 7 });
    await c.pulse.tween(1.5, k => { if (gone()) return; const e = k * k * (1.6 - .6 * k), t = smooth(clamp(k * 1.7, 0, 1)); this.nod = { at: from.at.clone().addScaledVector(way, (l - .09) * e), yaw: from.yaw + turnBy(from.yaw, yaw) * t, pitch: from.pitch + (pitch - from.pitch) * t, fov: from.fov + (40 - from.fov) * e }; c.curtain.soften(YARN, smooth(clamp((k - .55) / .42, 0, .999))); }, false); this.nod = null; if (!gone()) c.curtain.soften(YARN, 1);
  }
  private nod: Pose | null = null;
  /** Let go of all of it, and put the town back into its own hands. */
  rest(): void { this.era++; if (!this.on) { this.spool.close(); return; } this.on = false; this.aim = null; this.held = null; this.then = null; this.from = null; this.nod = null; this.acts = []; this.track = null; if (this.turning) { this.turning = null; this.c.performer.clearWash(); } fold.uFold.value.y = 0; this.loft.begin(); this.loft.end(this.c.eye.at); this.c.set.lent.clear(); this.folk.clear(); this.yarn.update(900, 0); this.dress(null); this.c.eye.hold = null; this.c.performer.between.thread.cut(); this.c.performer.between.thread.pull = 0; this.c.performer.between.thread.ply = 1; this.c.performer.between.thread.hue.setRGB(...RED); this.spool.close(); this.c.plate.clear(); }
  /** Nobody is coming back to it. */
  drop(): void { this.rest(); this.loft.clear(); this.pages = null; this.done = false; }
  /** Whoever was there a moment ago was not there for long. */
  private async scatter(gone: () => boolean): Promise<void> { const c = this.c, all = [...c.actors.cast.values()]; await c.pulse.tween(1.1, k => { for (const a of all) a.fig.ghost?.(smooth(k)); c.crowd.haunt(k); }, false); if (gone()) return; c.actors.only(new Set()); for (const a of all) a.fig.ghost?.(0); c.crowd.clear(); }

  // ---- where the camera is
  private eyes(): Pose { const e = this.c.eye, cam = this.c.stage.camera, d = e.ahead; return { at: cam.position.clone(), yaw: Math.atan2(d.x, d.z), pitch: Math.asin(clamp(d.y, -1, 1)), fov: cam.fov }; }
  private ahead(q: Pose): Vector3 { const c = Math.cos(q.pitch); return new Vector3(q.at.x + Math.sin(q.yaw) * c * 6, q.at.y + Math.sin(q.pitch) * 6, q.at.z + Math.cos(q.yaw) * c * 6); }
  /** A wide picture, a tall one, or something in between. */
  private framed(s: Shot): Pose { const a = this.c.stage.camera.aspect, k = smooth(clamp((a - .72) / .56, 0, 1)), at = new Vector3(...s.tall[0]).lerp(new Vector3(...s.wide[0]), k), to = new Vector3(...s.tall[1]).lerp(new Vector3(...s.wide[1]), k), d = to.sub(at).normalize(); return { at, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(d.y), fov: s.tall[2] + (s.wide[2] - s.tall[2]) * k }; }
  private pose(p: number): Pose {
    const t = this.track!, { i, fly } = t.at(p), a = t.stops[i].shot, b = t.stops[Math.min(t.end, i + 1)].shot; if (a === b || fly <= 0) return this.framed(a); const B = this.framed(b); if (fly >= 1) return B; const A = this.framed(a), k = smooth(fly), at = between(A.at, B.at, k);
    // It looks where it is going, and comes round at the end to what it came for.
    const d = new Vector3(...b.knot).sub(at), y = Math.atan2(d.x, d.z), q = Math.atan2(d.y, Math.hypot(d.x, d.z)), one = smooth(clamp(fly / .46, 0, 1)), two = smooth(clamp((fly - .56) / .44, 0, 1)); let yaw = A.yaw + turnBy(A.yaw, y) * one, pitch = A.pitch + (q - A.pitch) * one; yaw += turnBy(yaw, B.yaw) * two; pitch += (B.pitch - pitch) * two; return { at, yaw, pitch, fov: A.fov + (B.fov - A.fov) * k };
  }
  private aimAt(dt: number): void {
    const e = this.c.eye, moves = !this.c.still(); let q = this.nod ?? this.pose(this.p); if (this.from) { const f = this.from; f.k = Math.min(1, f.k + dt / f.s); const k = smooth(f.k), at = between(f.pose.at, q.at, k); q = { at, yaw: f.pose.yaw + turnBy(f.pose.yaw, q.yaw) * k, pitch: f.pose.pitch + (q.pitch - f.pose.pitch) * k, fov: f.pose.fov + (q.fov - f.pose.fov) * k }; if (f.k >= 1) this.from = null; }
    if (moves && !this.nod) { const right = new Vector3(-Math.cos(q.yaw), 0, Math.sin(q.yaw)), s = this.clock; q.at = q.at.clone().addScaledVector(right, Math.sin(s * .23) * .055).addScaledVector(UP, Math.sin(s * .31 + 1) * .025); if (this.push > 0) { this.push = Math.max(0, this.push - dt / 2.4); const k = this.push * this.push * (3 - 2 * this.push); q.at.addScaledVector(new Vector3(Math.sin(q.yaw), 0, Math.cos(q.yaw)), -k * 1.5); q.at.y += k * .35; } }
    e.hold = { at: q.at, to: this.ahead(q), fov: q.fov };
  }

  // ---- what there is to see
  private areas(): Area[] { const t = this.track!, { i } = t.at(this.p), a = t.stops[i].shot.bank, b = t.stops[Math.min(t.end, i + 1)].shot.bank; return a === b ? [...AREAS[a]] : [...AREAS.yard, ...AREAS.town]; }
  private entries = new Map<string, Entry[]>(); private seen_ = new Map<string, { at: number; ids: Entry[] }>();
  private of(areas: readonly Area[]): Entry[] { const k = areas.join(), old = this.entries.get(k); if (old) return old; const l = LAYOUT.filter(e => areas.includes(e.area)); this.entries.set(k, l); return l; }
  /** Everything in the picture from one place. */
  private inSight(s: Shot): Entry[] {
    const key = `${s.id} ${this.c.stage.camera.aspect.toFixed(2)}`, old = this.seen_.get(key); if (old && this.clock - old.at < .5) return old.ids; const q = this.framed(s), f = new Vector3(Math.sin(q.yaw) * Math.cos(q.pitch), Math.sin(q.pitch), Math.cos(q.yaw) * Math.cos(q.pitch)), half = Math.atan(Math.tan(q.fov * Math.PI / 360) * Math.max(1, this.c.stage.camera.aspect)) * 1.08, v = new Vector3(), set = this.c.set;
    const ids = this.of(AREAS[s.bank]).filter(e => { if (e.when && !e.when(set.now)) return false; const now = set.now_(idOf(e)); if (!now) return !e.inside; const r = now.part; if (!r.cut.index.length) return false; if (e.inside && q.at.distanceTo(r.mid) > r.size + e.inside) return false; v.copy(r.mid).sub(q.at); const d = v.length(); return d < r.size * 1.02 || Math.acos(clamp(v.dot(f) / d, -1, 1)) - Math.asin(clamp(r.size / d, 0, 1)) < half; }); this.seen_.set(key, { at: this.clock, ids }); return ids;
  }
  private rows(i: number): Map<string, Row> { const s = this.track!.stops[i]; return this.loft.sheet(s.walls, s.year); }
  /** What this stop needs to be there, from where it is seen, and from where the next one or the last one is. */
  private needs(i: number): Row[] { const t = this.track!, all = new Set<Entry>(); for (const j of [i, i - 1, i + 1]) if (j >= 0 && j <= t.end && (j === i || t.stops[j].shot !== t.stops[i].shot)) for (const e of this.inSight(t.stops[j].shot)) all.add(e); const by = this.rows(i); return [...all].map(e => by.get(idOf(e))!).filter(Boolean); }
  private have(i: number): boolean { return i < 0 || i > this.track!.end || this.needs(i).every(r => this.loft.get(r) !== null); }
  /** Have things made that will be wanted soon, nearest first, and never so many that a change of mind has to wait for them. */
  private stock(): void {
    const t = this.track!, i = t.at(this.p).i, dir = this.aim !== null && this.aim < this.p ? -1 : 1, ahead = this.loft.most > 12 ? 2 : this.loft.most > 6 ? 1 : 0, list = (dir > 0 ? [i, i + 1, ...Array.from({ length: ahead }, (_, n) => i + 2 + n), i - 1] : [i + 1, i, i - 1, ...(ahead ? [i - 2] : []), i + 2]).filter(j => j >= 0 && j <= t.end);
    // The other side of the river is put up as it was when the thread gets there, while there is still this side to look at.
    const other = (['yard', 'town'] as const).find(b => !this.laid.has(b)); if (other) { const n = t.stops.findIndex((s, j) => j > this.p && s.shot.bank === other); if (n > 0 && this.have(i) && this.have(i + 1)) { this.laid.add(other); const s = t.stops[n - 1]; void (async () => { for (const a of AREAS[other]) await this.c.set.lay(s.walls, s.year, a); if (this.c.stage.tier !== 'low' && this.on) await this.c.set.need(...ABOUT[other]); })(); } }
    for (const j of list) for (const r of this.needs(j)) { const have = this.loft.get(r); if (have) this.loft.keep(have); else if (this.loft.owing < 3) void this.loft.want(r); }
    if (this.folk.waiting < 2) for (const j of [i, i + 1, i + 2, i - 1]) if (j >= 0 && j <= t.end) this.folk.ahead(j);
  }

  // ---- every frame
  /** Where things have got to, before anything is lit or drawn. */
  before(dt: number): void {
    const t = this.track; if (!this.on || !t) return; const c = this.c, p = c.performer; this.clock += dt; this.stock(); const was = this.p; if (c.still()) { this.quietly(dt); if (this.on && this.track) this.told(was, dt); return; } this.show_(dt); let to = this.p;
    if (this.held) to = this.p + (t.pull(this.held.p, this.held.d) - this.p) * ease(c.still() ? 60 : 17, dt); else if (this.aim !== null) { const back = this.aim < this.p, left = Math.abs(this.aim - this.p); if (!this.pace) this.speed = Math.min(HURRY, this.speed + dt * (t.way === 'on' ? .16 : .42)); const run = this.pace || (t.way === 'on' ? .82 : 1) + this.speed * smooth(clamp((left - .6) / 2.4, 0, 1)); to = this.p + Math.sign(this.aim - this.p) * Math.min(left, dt * run / t.seconds(this.p, back) * Math.min(1, .3 + left * 2.6)); if (left < 1e-4) to = this.aim; }
    // Nobody gets further than there is something to see. It holds, and the thread goes tight.
    const { i, u } = t.at(this.p); this.stuck = 0; if (to > this.p && to > i + .03 && !(this.have(i) && this.have(i + 1))) { to = Math.max(this.p, Math.min(to, i + .03)); this.stuck = 1; } if (to < this.p && u < .03 && i > 0 && !this.have(i - 1)) { to = Math.max(to, this.p - Math.max(0, u)); this.stuck = 1; }
    if (to > i + 1 && !this.have(i + 2)) to = Math.min(to, i + 1.03); if (to < i && !this.have(i - 1)) to = Math.max(to, i); this.p = clamp(to, 0, t.end);
    if (this.aim !== null && Math.abs(this.p - this.aim) < 1e-5) { this.p = this.aim; this.aim = null; const f = this.then; this.then = null; f?.(); if (!this.on || !this.track) return; }
    this.told(was, dt);
  }
  /** What follows from how far along it is. */
  private told(was: number, dt: number): void {
    const t = this.track!, p = this.c.performer; p.t = p.limit = t.when(this.p); this.aimAt(dt); const v = dt ? (this.p - was) / dt : 0; this.tug += (Math.max(this.held ? .72 : .10, Math.min(.85, Math.abs(v) * .5), this.stuck) - this.tug) * ease(6, dt); this.sounds(was); this.say(); this.spool.put(this.p, t.near(this.p));
  }
  /** For whoever would rather nothing flew about: it goes pale, and when it comes back it is the next one. */
  private quietly(dt: number): void {
    const t = this.track!, p = this.c.performer, to = this.held ? Math.round(t.pull(this.held.p, this.held.d)) : this.aim, q = this.turning; this.stuck = 0;
    /* It may have been asked for halfway between two of them. */ if (!q) { this.shown = 0; if (this.p % 1) this.p = t.near(this.p); if (to === null) return; if (to === this.p) { this.aim = null; const f = this.then; this.then = null; f?.(); return; } const n = clamp(this.p + Math.sign(to - this.p), 0, t.end); if (n === this.p) return; if (!this.have(n)) { this.stuck = 1; return; } this.turning = { to: n, k: 0, there: false, rest: this.pace ? 0 : 1.1 }; return; }
    if (!q.there) { q.k = Math.min(1, q.k + dt / .2); if (q.k >= 1) { this.p = q.to; q.there = true; } } else { q.k = Math.max(0, q.k - dt / .3); if (!q.k && (q.rest -= dt) <= 0) this.turning = null; } if (q.k) p.setWash(t.way === 'back' ? PAPER : GOLD, smooth(q.k)); else p.clearWash();
  }
  /** Somebody knows how by now. */
  private learned(): void { this.shown = 0; if (this.tried) return; this.tried = true; this.last = -1; }
  /** It gives a little, by itself, once, so that anybody can see that it would. */
  private show_(dt: number): void {
    if (!this.shown) return; const t = this.track!; if (this.held || this.aim !== null || t.way !== 'back') { this.shown = 0; return; } if (!this.have(0) || !this.have(1)) return; this.shown += dt; const s = this.shown - 1.6; if (s < 0) return; const k = s < 1.1 ? smooth(s / 1.1) : 1 - smooth(clamp((s - 1.35) / 1.3, 0, 1)); this.p = .34 * k; if (s > 2.7) { this.p = 0; this.shown = 0; }
  }
  /** Tied to whatever it all came down to, with the end of it still in somebody's hand. */
  hang(at: () => Vector3): void { const th = this.c.performer.between.thread, h = new Vector3(), moves = !this.c.still(); th.floor = -Infinity; th.leads = ''; th.still = !moves; th.pull = .12; th.ply = .8; th.hue.setRGB(...RED); th.tie(at, () => { const cam = this.c.stage.camera, f = this.c.eye.ahead; h.set(-.12, -1.12, .5).unproject(cam).sub(cam.position).normalize(); return h.multiplyScalar(.8 / Math.max(.3, h.dot(f))).add(cam.position); }, null); }
  /** Everything on its own side of the edge. */
  after(dt: number): void {
    const t = this.track; if (!this.on || !t) return; const c = this.c, set = c.set, eye = c.eye.at, moves = !c.still(), { i, u } = t.at(this.p), { in_, out, k } = t.sides(this.p), shot = t.stops[Math.min(t.end, t.at(this.p).fly > .5 ? i + 1 : i)].shot, going = u > 0 && k > 0 && k < 1, edge = edgeAt(k, shot.far), f = fold.uFold.value;
    fold.uFoldAt.value.set(shot.knot[0], shot.knot[1], shot.knot[2], SLOPE); f.set(edge, going && moves ? 1 : 0, moves ? this.clock : 3, 0); const sides = `${t.id} ${in_} ${out} ${i}`; if (this.pairsOf !== sides) { this.pairsOf = sides; const a = this.rows(in_), b = this.rows(out); this.pairs = this.of(this.areas()).map(e => { const id = idOf(e); return { e, id, a: a.get(id)!, b: b.get(id)! }; }); }
    this.loft.begin(); set.lent.clear(); const steep = Math.sqrt(1 + SLOPE * SLOPE), half = moves ? null : k > .5, /** From this far off nobody can see it change row by row. */ alone = c.stage.tier === 'high' ? 58 : c.stage.tier === 'medium' ? 40 : 24;
    for (const q of this.pairs) {
      const A = this.loft.get(q.a) ?? this.kept.get(q.id) ?? null, B = q.a.key === q.b.key ? A : this.loft.get(q.b) ?? this.kept.get(q.id) ?? null, one = !going ? (k >= 1 ? A : B) : half === null ? null : half ? A : B; if (!A && !B) continue; set.lent.add(q.id); const s = set.sees((A ?? B)!.part, eye);
      if (one || A === B || !A || !B) { const x = one ?? A ?? B!; this.loft.show(x, 0, s); this.kept.set(q.id, x); continue; }
      // Whatever is all on one side of it only has to be there once.
      const d = A.part.mid.distanceTo(eye), row = .125 * 2 ** clamp(Math.floor(Math.log2(Math.max(d, .1) / 9)) + 1, 0, 5), m = A.part.mid, r = Math.max(A.part.size, B.part.size) * steep, w = away(m.x, m.y, m.z); if (w + r < edge) this.loft.show(A, 0, s); else if (w - r > edge + row * 9) this.loft.show(B, 0, s); else if (d - r * .5 > alone) this.loft.show(w < edge ? A : B, 0, s); else { this.loft.show(A, 1, s, w < edge); this.loft.show(B, -1, s, w >= edge); } this.kept.set(q.id, k > .5 ? A : B);
    }
    this.loft.end(eye); this.dress(0); const tier = c.stage.tier, wool = going && moves && tier !== 'low' ? 1 : 0; if (wool && this.rooted !== sides) { this.rooted = sides; const near = this.pairs.map(q => ({ q, c: this.loft.get(q.a) })).filter((x): x is { q: Pair; c: Coat } => !!x.c && x.c.part.mesh.visible && !x.q.e.inside); let n = 0; const rnd = (): number => { n = n + 0x6d2b79f5 | 0; let h = Math.imul(n ^ n >>> 15, 1 | n); h = h + Math.imul(h ^ h >>> 7, 61 | h) ^ h; return ((h ^ h >>> 14) >>> 0) / 4294967296; }; this.yarn.root(near.map(({ q, c }) => ({ cut: c.part.cut, mesh: c.part.mesh, share: Math.min(c.part.size, 14) * (q.a.key === q.b.key ? .3 : 1.7) })), rnd, eye); }
    this.yarn.update(c.stage.renderer.domElement.height, wool); this.folk.update(this.p, dt); const th = c.performer.between.thread; th.still = !moves; th.pull = this.tug; th.ply = 1.15; const own = t.way === 'back' ? 0 : t.way === 'on' ? 1 : this.p; th.hue.setRGB(RED[0] + (WARM[0] - RED[0]) * own, RED[1] + (WARM[1] - RED[1]) * own, RED[2] + (WARM[2] - RED[2]) * own); if (t.way === 'both') { this.spool.sides(this.mine_, this.theirs, this.p); c.plate.compare(this.p < .5); }
  }
  private kept = new Map<string, Coat>();
  /** Whatever is standing about that is not a part of the town's own list: the bus, and the boats at the pier. */
  private dress(side: 0 | null): void { if (this.dressed === side) return; this.dressed = side; for (const id of ['bus', 'ferry', 'launch', 'rowboat']) { const b = this.c.set.bodies[id]; if (b) for (const p of b.parts.values()) take(p.mesh, side); } }
  private dressed: 0 | null = null;

  // ---- the thread
  /** The middle of the knot, wherever it has got to. */
  private knot(out = new Vector3()): Vector3 { const t = this.track; if (!t) return out; const { i, fly } = t.at(this.p), a = t.stops[i].shot.knot, b = t.stops[Math.min(t.end, i + 1)].shot.knot, k = smooth(clamp(fly * 1.15 - .1, 0, 1)); out.set(...a); if (a !== b) { const d = Math.hypot(a[0] - b[0], a[2] - b[2]); out.lerp(this.lead.set(...b), k); out.y += Math.min(16, d * .05) * 4 * k * (1 - k); } return out; }
  private tie(): void {
    const th = this.c.performer.between.thread, a = new Vector3(), b = new Vector3(), h = new Vector3(); th.floor = -Infinity; th.leads = '';
    // On from here it goes to the next thing, or to a door nobody has gone in at yet.
    th.tie(() => this.knot(a), () => this.hand(h), () => { const t = this.track; if (!t) return b; const { i, u } = t.at(this.p), n = Math.min(t.end, i + (u > 0 && t.segs[i]?.fly ? 1 : 2)), s = t.stops[Math.min(t.end, Math.max(i + 1, n))].shot, q = t.stops[i].shot === s ? s.lead : s.knot; return b.set(q[0], q[1] + (q === s.lead ? .9 : 0), q[2]); });
  }
  /** The end somebody has hold of: under the finger, or the bead on the thread at the foot of the picture. */
  private hand(out: Vector3): Vector3 { const cam = this.c.stage.camera, r = this.c.stage.renderer.domElement, q = this.spool.hand ?? this.spool.spot(); out.set(clamp(q.x / Math.max(1, r.clientWidth), -.1, 1.1) * 2 - 1, 1 - clamp(q.y / Math.max(1, r.clientHeight), -.1, 1.1) * 2, .5).unproject(cam).sub(cam.position).normalize(); const f = this.c.eye.ahead; return out.multiplyScalar(.85 / Math.max(.3, out.dot(f))).add(cam.position); }
  /** Where the knot is on the page, for a finger to pull away from. */
  foot(): void { if (!this.on) return; const cam = this.c.stage.camera, r = this.c.stage.renderer.domElement, v = this.knot(new Vector3()).project(cam); this.spool.knot = { x: (v.x + 1) / 2 * r.clientWidth, y: (1 - v.y) / 2 * r.clientHeight }; }

  // ---- what it says, and what it sounds like
  private say(): void { const t = this.track, g = this.pages; if (!t || !g) return; const n = t.near(this.p); if (n === this.last) return; this.last = n; const s = t.stops[n], when = `${dateText(s.t)}, ${ago(s.t)}`; const l: Line = s.leaf ? lineOf(s.leaf) : { head: when, say: `${g.name.charAt(0).toUpperCase()}${g.name.slice(1)}.`, ...(t.way === 'back' && !this.tried ? { more: 'Pull it.' } : {}) }; this.spool.say(l); }
  private sounds(was: number): void {
    const t = this.track!, a = t.near(was), b = t.near(this.p), at = this.knot(this.lead), xyz: [number, number, number] = [at.x, at.y, at.z], s = this.c.sound; if (a !== b) { const l = t.stops[b].leaf; s.play('peg', { at: xyz, gain: .5, pitch: b > a ? -3 : 2 }); const cue = l && HEARD[l.kind]; if (cue && Math.abs(b - this.reach_) >= 1) s.play(cue, { at: xyz, gain: t.way === 'back' ? .42 : .34, pitch: t.way === 'back' ? -2 : 0, force: .4, back: t.way === 'back' && b > a }); this.reach_ = b; }
    // Row after row lets go. A soft one for every stretch of it.
    const { k } = t.sides(this.p), e = edgeAt(k, 30), d = Math.abs(e - this.grit); if (d > 1.1) { this.grit = e; if (k > 0 && k < 1) s.play('tick', { at: xyz, gain: .11, pitch: clamp((20 - e) * .35, -8, 8) }); }
  }
  /** Have the shaders made before anybody pulls. */
  private brewed = false;
  private async brew(): Promise<void> {
    if (this.brewed) return; this.brewed = true; const c = this.c, g = new Group(), geo = new BufferGeometry(), any = [...c.set.land.parts.values()].find(p => p.cut.index.length)?.mesh.geometry; if (any) for (const [k, a] of Object.entries(any.attributes)) { const q = a as BufferAttribute; geo.setAttribute(k, new BufferAttribute(q.array.slice(0, q.itemSize * 3), q.itemSize, q.normalized)); } geo.setIndex([0, 1, 2]);
    for (const m of [c.set.paint, leafMaterial(), clearMaterial()] as ShaderMaterial[]) for (const s of [-1, 0, 1] as const) { const q = new Mesh(geo, folded(m, s)); q.receiveShadow = true; g.add(q); } await c.stage.renderer.compileAsync(g, c.stage.camera, c.stage.scene).catch(() => {}); geo.dispose();
  }
}
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const ago = (t: number): string => { const y = yearOf(t); return y < 1 ? t - START < 3000 ? 'that evening' : 'the first year' : `${NUMBERS[y] ?? (y < 30 ? `twenty-${NUMBERS[y - 20]}` : y === 30 ? 'thirty' : `thirty-${NUMBERS[y - 30]}`)} year${y === 1 ? '' : 's'} on`; };
export { minuteOf };
