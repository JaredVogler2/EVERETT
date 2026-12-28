// Everybody else. Finds them a body, gets them to their mark, and keeps their
// hands and eyes on the right things while boats move under them.
import { Object3D, Vector3 } from 'three';
import type { Look, Pronoun } from '../core/cast.ts';
import type { Placed, Stance } from '../core/scene.ts';
import type { Sculpted, SculptOptions } from '../render/people/sculpt.ts';
import { bread } from '../render/people/bread.ts';
import type { Doing, Figure, Gait } from '../render/people/types.ts';
import type { V3 } from '../render/kit.ts';
import { inward } from './ground.ts';
import { HELM, STOOLS } from './layout.ts';
import { clamp, turnBy } from './pulse.ts';
import type { Body, TownSet, Where } from './set.ts';

export interface Person { first: string; last: string; age: number; look: Look; seed: number; pron?: Pronoun }
export interface Actor { /** Their seat hasn't been built yet. They are put there as soon as it has. */ lost?: Omit<Placed, 'mark'> & { extra: boolean }; /** What the thing they go on doing is done to. */ on?: string; /** They have turned away from what they were at to talk to somebody, and turn back by then. */ back?: { face: number; at: number; act?: string; on?: string }; /** Nobody has said that they go on with what they were doing. */ free?: boolean; /** Their hands are at something that stays where it is. */ placed?: boolean; pid: number; fig: Figure; body: Body; mark: string; stance: Stance; loop: string | null; gaze: string | null; /** Something they look at for a moment, by the clock of these people, before they go back to that. */ peek?: { at: string; from: number; to: number; on: boolean }; busy: Promise<void> | null; trip: number; bound: string | null; /** How much of them is still missing: they came into the picture while somebody was looking. */ fade: number; /** On their way out of the story. */ off?: boolean; extra?: boolean; mood?: [number, number] }
export type MakeFigure = (o: SculptOptions, made?: Sculpted) => Figure;
/** Somebody who can shape a body out of sight, so that nobody waits for it. */
export type Sculptor = (o: SculptOptions) => Promise<Sculpted | null>;
/** Where to stand to have the ferry’s wheel within reach. Your own eyes are kept further back, so that you can see it. */
const ABREAST: [number, number] = [HELM[0] - .54, HELM[2]];
const LOOPS = new Set(['breathless', 'tap', 'coil', 'hide', 'write', 'eat', 'read', 'sleep', 'hop', 'palm', 'talk', 'watch', 'type', 'sand', 'hammer', 'wrench', 'stir', 'sweep', 'drum', 'crank', 'clap', 'lift', 'drink', 'piano', 'hips', 'fold']);
const dressed = (p: Person, on: ReadonlyMap<string, (l: Look) => Look>): Person => on.size ? { ...p, look: [...on.values()].reduce((l, f) => f(l), p.look) } : p;

export class Actors {
  readonly cast = new Map<number, Actor>(); private set: TownSet; private make: MakeFigure; private folk: Record<number, Person> = {}; private spare = new Map<number, Figure>(); private shaped = new Map<number, Promise<Sculpted | null>>(); private clay = new Map<number, Sculpted>(); private sculptor: Sculptor | null;
  /** A foot has come down, at this many metres a second. */
  onstep: (at: Vector3, speed: number, pid: number) => void = () => {};
  /** Whose eyes the player is behind. That body is not drawn. */
  you = 0; wait: (s: number) => Promise<void>; look: (name: string) => Vector3; until: (f: () => boolean, most?: number) => Promise<void>;
  constructor(set: TownSet, make: MakeFigure, time: { wait: (s: number) => Promise<void>; until: (f: () => boolean, most?: number) => Promise<void> }, look: (name: string) => Vector3, sculptor: Sculptor | null = null) { this.set = set; this.make = make; this.sculptor = sculptor; this.wait = s => time.wait(s); this.until = (f, most) => time.until(f, most); this.look = look; }

  get people(): Record<number, Person> { return this.folk; }
  set people(l: Record<number, Person>) {
    for (const [pid, o] of this.worn) {
      const p = l[pid];
      if (!p || p === o.now) continue;
      // A quick answer can bring the same cast list back while the shop
      // is still making their clothes. Keep that request alive.
      if (p !== o.was) { o.was = p; o.now = dressed(p, o.on); }
      l[pid] = o.now;
    }
    this.folk = l;
  }
  /** What somebody has put on since, over whatever they came in. */
  private worn = new Map<number, { was: Person; now: Person; on: Map<string, (l: Look) => Look> }>();
  /** On it goes, or off again. Clothes are part of how a person is made, so they are made again, and change between one frame and the next. True if there is a new body for things to be handed to. */
  async wear(pid: number, id: string, how: ((l: Look) => Look) | null): Promise<boolean> {
    const p = this.folk[pid], o = this.worn.get(pid) ?? (how && p ? { was: p, now: p, on: new Map<string, (l: Look) => Look>() } : null); if (!o) return false; if (how) o.on.set(id, how); else o.on.delete(id); const now = this.folk[pid] = o.now = dressed(o.was, o.on); if (o.on.size) this.worn.set(pid, o); else this.worn.delete(pid);
    this.spare.get(pid)?.dispose(); this.spare.delete(pid); this.clay.delete(pid); const a = this.cast.get(pid); if (!a) return false; await a.busy; const made = await this.sculptor?.({ look: now.look, age: now.age, seed: now.seed, pron: now.pron, detail: 'near' }); if (this.cast.get(pid) !== a || this.folk[pid] !== now) return false; if (made) this.clay.set(pid, made);
    const old = a.fig, r = old.root, fig = a.fig = this.body(pid);
    r.parent!.add(fig.root);
    if (!fig.resume?.(old)) {
      fig.place(r.position, 2 * Math.atan2(r.quaternion.y, r.quaternion.w), a.stance, this.set.where(a.mark).h);
      if (a.mood) this.mood(pid, a.mood);
      this.gaze(pid, a.gaze);
      if (a.loop) this.act(pid, a.loop, a.on, true);
    }
    fig.root.visible = pid !== this.you; this.shade(a);
    old.hold('L', null); old.hold('R', null); old.dispose(); return true;
  }

  /** Have these people's bodies ready before anybody has to look at them. */
  async ready(pids: readonly number[], atLunch = false): Promise<void> {
    // A tool roll and its strap are part of the coat mesh. While the
    // bag is on the bench, ask the shop for the coat by itself. Do this
    // at the cut so a cached figure from work cannot turn up wearing it.
    const bag = 'kitchen.tools';
    for (const pid of pids) {
      const down = this.worn.get(pid)?.on.has(bag) ?? false;
      const wanted = atLunch && (down || this.people[pid]?.look.bag === 'tool');
      if (wanted === down) continue;
      if (this.shaped.has(pid)) await this.shaped.get(pid);
      await this.wear(pid, bag, wanted ? l => ({ ...l, bag: undefined }) : null);
    }
    if (!this.sculptor) return; await Promise.all(pids.filter(p => p !== this.you && this.people[p] && !this.cast.has(p) && !this.spare.has(p) && !this.clay.has(p)).map(pid => { let j = this.shaped.get(pid); const p = this.people[pid]; if (!j) this.shaped.set(pid, j = this.sculptor!({ look: p.look, age: p.age, seed: p.seed, pron: p.pron, detail: 'near' }).then(m => { this.shaped.delete(pid); if (m) this.clay.set(pid, m); return m; })); return j; }));
  }
  private body(pid: number): Figure {
    const old = this.spare.get(pid); if (old) { this.spare.delete(pid); return old; }
    const p = this.people[pid]; if (!p) throw new Error('Nobody knows person ' + pid);
    const made = this.clay.get(pid); this.clay.delete(pid); const f = this.make({ look: p.look, age: p.age, seed: p.seed, pron: p.pron, detail: 'near' }, made); f.footfall = (_, at, speed) => this.onstep(at, speed, pid);
    f.groundAt = (x, z, near) => { const g = this.set.ground, a = f.root.parent; if (!a) return near; const b = Object.values(this.set.bodies).find(o => o.group === a); if (!b) return near; const w = b.world([x, near, z]), hit = g.floor(w.x, w.z, w.y); return hit ? inward(b.deck, w.x, hit.y, w.z)[1] : near; };
    return f;
  }
  /** How much daylight gets to where somebody is. */
  private shade(a: Actor) { const p = a.fig.root.getWorldPosition(this.tmp); a.fig.sky?.(this.set.zone(this.tmp.set(p.x, p.y + .9, p.z))?.sky ?? 1); }
  private seat(a: Actor, body: Body) { if (a.body !== body || a.fig.root.parent !== body.group) { body.group.add(a.fig.root); a.body = body; } }
  /** Those who have left, and are still going. */
  private leaving = new Map<number, Actor>();
  /** Put somebody on their mark at once, or, if that spot is being looked at, within half a second. */
  put(pid: number, mark: string, o: Omit<Placed, 'mark'> = {}, extra = false, soft = false): Actor {
    const w = this.set.where(mark), l = inward(w.body.deck, w.at.x, w.at.y, w.at.z), stance = o.stance ?? (w.pose === 'sit' || w.pose === 'lie' || w.pose === 'lean' ? w.pose : 'stand');
    let a = this.cast.get(pid) ?? this.leaving.get(pid); const was = this.cast.has(pid) ? a : undefined; this.leaving.delete(pid); if (!a) a = { pid, fig: this.body(pid), body: w.body, mark, stance, loop: null, gaze: null, busy: null, trip: 0, bound: null, fade: 0, ...(extra ? { extra } : {}) }; this.cast.set(pid, a);
    if (stance === 'helm') [l[0], l[2]] = ABREAST; /* Whoever is there already doesn't come out of the air. */ if (was?.body === w.body && was.fig.root.visible && was.fig.root.position.distanceTo(this.tmp.set(...l)) < .6) soft = false; this.seat(a, w.body); a.fig.place(new Vector3(...l), stance === 'helm' ? Math.PI / 2 : w.face - w.body.deck.ry, stance, w.h); a.mark = mark; a.stance = stance; a.bound = null; a.trip++; a.busy = null; a.off = false; delete a.back; a.free = false; if (this.set.has(mark)) delete a.lost; else a.lost = { ...o, extra }; a.fig.root.visible = pid !== this.you; a.fade = soft ? 1 : 0; a.fig.ghost?.(a.fade);
    a.mood = undefined; if (o.mood) this.mood(pid, o.mood); else a.fig.mood({ ease: 0, joy: 0, feel: null }); this.shade(a);
    this.gaze(pid, o.gaze ?? null); if (o.act) this.act(pid, o.act, o.at, true); else if (a.loop) { a.fig.act('idle'); a.loop = null; }
    return a;
  }
  /** Out of the picture: at once, or within half a second if somebody is looking. */
  out(pid: number, soft = false) { const a = this.cast.get(pid); if (!a) return; this.cast.delete(pid); if (soft && pid !== this.you) this.leaving.set(pid, a); else this.shelve(pid, a); }
  private shelve(pid: number, a: Actor) { a.fig.root.removeFromParent(); a.fig.hold('L', null); a.fig.hold('R', null); this.spare.set(pid, a.fig); if (this.spare.size > 14) { const [k, f] = this.spare.entries().next().value!; this.spare.delete(k); f.dispose(); } }
  /** Only these people are here now. */
  only(keep: Set<number>) { for (const pid of [...this.cast.keys()]) if (!keep.has(pid)) this.out(pid); for (const [pid, a] of this.leaving) this.shelve(pid, a); this.leaving.clear(); }

  /** Stand somebody where nobody is looking, to come in from. */
  wait_(pid: number, at: V3): void { const a = this.cast.get(pid); if (!a) return; delete a.lost; delete a.back; const body = this.on(at); this.seat(a, body); a.fig.place(new Vector3(...inward(body.deck, ...at)), 0, 'stand'); a.fig.act('idle'); a.stance = 'stand'; a.loop = null; a.placed = false; a.mark = ''; a.bound = null; a.trip++; a.busy = null; a.off = false; a.fade = 0; a.fig.root.visible = pid !== this.you; a.fig.ghost?.(0); }
  /** Out of the picture on their own feet, to a spot nobody is looking at. */
  async leave(pid: number, to: V3, gait: Gait = 'walk'): Promise<void> {
    const a = this.cast.get(pid); if (!a) return; delete a.lost; delete a.back; const p = a.fig.root.getWorldPosition(new Vector3()), f = this.set.ground.floor(p.x, p.z, p.y + .1), from: V3 = [p.x, f?.y ?? p.y, p.z], body = this.on(from) === this.on(to) ? this.on(to) : this.set.land, way = this.set.ground.way(from, to); if (a.placed) { a.placed = false; a.fig.act('idle'); }
    this.seat(a, body); a.stance = 'stand'; a.loop = null; a.off = true; a.bound = null; const s = a.fig.walk(way.map(q => new Vector3(...inward(body.deck, ...q))), gait), mine = ++a.trip; this.gaze(pid, null); await this.until(() => !a.fig.walking || a.trip !== mine, s * 1.5 + 2); if (a.trip === mine && this.cast.get(pid) === a) this.out(pid);
  }
  /** What the floor at a spot belongs to. */
  private on(at: V3): Body { const f = this.set.ground.floor(at[0], at[2], at[1] + .1); return Object.values(this.set.bodies).find(b => b.deck === f?.deck) ?? this.set.land; }
  /** On foot from where they are to a mark, across a gangway if they have to. */
  go(pid: number, mark: string, gait: Gait = 'walk', stance?: Stance): Promise<void> {
    const a = this.cast.get(pid); if (!a) { this.put(pid, mark, { stance }); return Promise.resolve(); } a.off = false; a.free = false; delete a.lost; delete a.back;
    const w = this.set.where(mark), from = a.body.world([a.fig.root.position.x, a.fig.root.position.y, a.fig.root.position.z]), sit = stance ?? (w.pose === 'sit' ? 'sit' : 'stand');
    const f = this.set.ground.floor(from.x, from.z, from.y + .1), start: [number, number, number] = [from.x, f?.y ?? from.y, from.z], end = this.set.ground.floor(w.at.x, w.at.z, w.at.y + .3), way = this.set.ground.way(start, [w.at.x, end?.y ?? w.at.y, w.at.z]);
    if (sit === 'helm') { const p = w.body.world([ABREAST[0], 0, ABREAST[1]]); w.at.x = p.x; w.at.z = p.z; } const frame = a.body === w.body ? w.body : this.set.land; if (a.placed) { a.placed = false; a.fig.act('idle'); } this.seat(a, frame); a.stance = 'stand'; a.loop = null; a.mark = mark; a.bound = w.body === this.set.land || a.body === w.body ? null : w.body.id;
    const s = a.fig.walk(way.map(p => new Vector3(...inward(frame.deck, ...p))), gait), me = a, mine = ++a.trip; const trip = (async () => {
      await this.until(() => !me.fig.walking || me.trip !== mine, s * 1.5 + 2); if (me.trip !== mine) return;
      const n = this.set.where(mark), l = inward(n.body.deck, n.at.x, n.at.y, n.at.z), over = me.body !== n.body; this.seat(me, n.body); me.stance = sit; me.bound = null; me.busy = null;
      if (sit === 'helm') { [l[0], l[2]] = ABREAST; me.fig.turn(Math.PI / 2, .5); me.fig.stance('helm', 0, .6); } else if (sit === 'stand' || sit === 'lean') { me.fig.turn(n.face - n.body.deck.ry, .5); if (sit === 'lean') me.fig.stance('lean', n.h, .6); if (over) me.fig.place(new Vector3(...l), n.face - n.body.deck.ry, sit, n.h); } else { me.fig.turn(n.face - n.body.deck.ry, .35); await this.wait(.3); if (this.cast.get(pid) === me) me.fig.place(new Vector3(...l), n.face - n.body.deck.ry, sit, n.h); }
      this.gaze(pid, me.gaze);
    })(); a.busy = trip; return trip;
  }
  /** Time has gone by while nobody was looking. Whoever is on their way is that much nearer. */
  ahead(seconds: number): void { for (const a of this.cast.values()) if (a.busy) for (let t = 0; t < seconds && a.fig.walking; t += .1) a.fig.update(.1); }
  act(pid: number, name: string, at?: string, loop = false, seconds?: number, hand?: 'L' | 'R', taps?: readonly number[]): number {
    const a = this.cast.get(pid); if (!a) return 0;
    if (a.free) { a.free = false; if (!taps && loop && a.loop === name && a.on === at) return 0; }
    if (a.back && (loop || at)) { a.fig.turn(a.back.face, .5); delete a.back; }
    // Breathless repeats by default in the pose library. In a scene the
    // runner recovers, even if a long conversation follows the crossing.
    const keep = name === 'breathless' ? false : loop || undefined;
    if (name === 'breathless') seconds ??= 7;
    a.loop = keep ? name : null;
    if (keep && at) a.on = at; else delete a.on;
    a.placed = !!at;
    // A witness can watch Wren at work here. The player's turn at the
    // same handle still belongs to their own hands in Performer.
    if (keep && name === 'crank' && at === 'fair.handle' && a.mark === 'fair.crank' &&
        pid !== this.you && this.set.moving?.knob?.parent) {
      this.turning = { actor: a, elapsed: 0 };
      this.crank(0);
      const on = this.set.moving.knob;
      if (!a.gaze) this.gaze(pid, 'fair.heron');
      const t = a.fig.act('fairCrank', { at: on.getWorldPosition(new Vector3()), on, hand: 'R', loop: true });
      a.fig.update(0);
      return t;
    }
    const supper = keep && name === 'eat' && !at && a.stance === 'sit' && /^kitchen\.seat[0-3]$/.test(a.mark);
    return a.fig.act(name as Doing, {
      ...(supper && this.set.paint ? { supper: bread(this.set.paint, pid) } : {}),
      ...(taps ? { taps } : {}), ...(at ? { at: this.look(at) } : {}), loop: keep,
      ...(seconds ? { seconds } : {}), ...(hand ? { hand } : {}),
    });
  }
  gaze(pid: number, at: string | null) { const a = this.cast.get(pid); if (!a) return; delete a.peek; a.gaze = at; a.fig.gaze(at ? this.face(at) : null); }
  /** Where to look. At you means into your eyes. Things that are handed to you go lower. */
  private face(at: string): Vector3 { return at === 'me' || at === `p:${this.you}` ? this.eyes() : this.look(at); }
  /** A look at something, in a moment and for a moment. Then back to whatever it was. */
  glance(pid: number, at: string, wait: number, seconds: number) { const a = this.cast.get(pid); if (a) a.peek = { at, from: this.clock + wait, to: this.clock + wait + seconds, on: false }; }
  /** Nobody talks over their shoulder for long. Whoever is on their feet, or on a stool, turns round to face them, or nearly. If their hands were at something, they go back to it afterwards. */
  facing(pid: number, to: Vector3, seconds: number) {
    const a = this.cast.get(pid); if (!a || a.busy || a.off || a.lost || a.fig.walking || a.loop === 'sleep' || a.loop === 'hop' || a.stance !== 'stand' && !(a.stance === 'sit' && STOOLS.has(a.mark))) return; const p = a.fig.root.getWorldPosition(this.tmp), dx = to.x - p.x, dz = to.z - p.z; if (Math.hypot(dx, dz) < .35) return;
    const q = a.fig.root.quaternion, now = 2 * Math.atan2(q.y, q.w), by = turnBy(now, Math.atan2(dx, dz) - a.body.deck.ry), sits = a.stance === 'sit'; if (a.back) a.back.at = this.clock + seconds + 1.7; if (Math.abs(by) < .85) return;
    if (!a.back && (a.placed || sits)) { const w = this.set.where(a.mark); a.back = { face: w.face - w.body.deck.ry, at: this.clock + seconds + 1.7, ...(a.loop ? { act: a.loop, ...(a.on ? { on: a.on } : {}) } : {}) }; if (a.loop) { a.fig.act('idle'); a.loop = null; } a.placed = false; }
    a.fig.turn(now + clamp(by - Math.sign(by) * .38, sits ? -1.2 : -9, sits ? 1.2 : 9), .5 + Math.abs(by) * .3);
  }
  /** Somebody within this many meters has said something. Whoever is not busy walking or sleeping may look round, each in their own time. */
  heard(at: Vector3, who: string, by: number, to: number, seconds: number, within = 5.5) {
    let i = 0; for (const a of this.cast.values()) {
      if (a.pid === this.you || a.pid === by || a.pid === to || a.off || a.peek || a.fig.walking || a.loop === 'sleep' || a.stance === 'helm' || a.stance === 'drive' || a.stance === 'lie' || !a.fig.root.visible) continue;
      const p = a.fig.root.getWorldPosition(this.tmp); if (Math.hypot(p.x - at.x, p.z - at.z) > within || Math.abs(p.y + 1.4 - at.y) > 1.1) continue; const u = this.whim(a.pid, i++), v = this.whim(a.pid, 7 + i); if (u > (a.gaze && a.gaze !== 'me' ? .3 : .62)) continue; this.glance(a.pid, who, .2 + .9 * v, Math.min(seconds, .9 + 2.6 * u) + .3);
    }
  }
  private whim(a: number, b: number): number { const x = Math.sin(a * 12.9898 + b * 78.233 + Math.floor(this.clock * 3) * 37.719) * 43758.5453; return x - Math.floor(x); }
  stance(pid: number, s: Stance) { const a = this.cast.get(pid); if (!a) return; a.stance = s; a.fig.stance(s, this.set.where(a.mark).h, .6); }
  mood(pid: number, m: [number, number]) { const a = this.cast.get(pid); if (!a) return; a.mood = m; a.fig.mood({ ease: m[0] / 100, joy: m[1] / 100 }); }
  /** Anyone still walking to a boat has to be aboard before she goes. They need not have sat down. */
  async aboard(id: string) { await this.until(() => ![...this.cast.values()].some(a => a.bound === id), 20); }
  /** From the first step on her deck they go where she goes. */
  private board(a: Actor, at: Vector3) { const b = Object.values(this.set.bodies).find(b => b.id === a.bound); if (b && this.set.ground.floor(at.x, at.z, at.y + .1)?.deck === b.deck) { this.seat(a, b); a.bound = null; } }
  busy(): Promise<unknown> { return Promise.all([...this.cast.values()].map(a => a.busy)); }

  private tmp = new Vector3(); private round = 0; private clock = 0;
  private turning?: { actor: Actor; elapsed: number };
  private crank(dt: number) {
    const turn = this.turning!;
    const { actor: a } = turn, m = this.set.moving;
    if (this.cast.get(a.pid) !== a || a.pid === this.you || a.loop !== 'crank' || a.on !== 'fair.handle') {
      delete this.turning;
      if (a.pid !== this.you) m.handle.rotation.z = m.knob.rotation.z = 0;
      return;
    }
    if (!this.set.still) turn.elapsed += dt;
    // The bicycle arm turns. The bobbin turns back in the fist.
    const t = Math.PI * 1.3 * turn.elapsed, angle = t - .12 * Math.sin(t);
    m.handle.rotation.z = -angle;
    m.knob.rotation.z = angle;
    if (m.beak == null) m.bill.show(Math.sin(angle * .5) ** 10);
  }
  update(dt: number, eye: Vector3) {
    this.round++; this.clock += dt; this.set.ajar = false;
    if (this.turning) this.crank(dt);
    for (const a of [...this.cast.values()]) {
      if (a.lost && this.set.has(a.mark)) { const { extra, ...o } = a.lost; this.put(a.pid, a.mark, { ...o, ...(a.gaze ? { gaze: a.gaze } : {}), ...(a.mood ? { mood: a.mood } : {}), ...(a.loop ? { act: a.loop, ...(a.on ? { at: a.on } : {}) } : {}) }, extra); }
      const far = a.fig.root.getWorldPosition(this.tmp).distanceTo(eye); if (a.pid !== this.you && this.set.threshold(this.tmp)) this.set.ajar = true; if (a.bound) this.board(a, this.tmp); a.fig.root.visible = a.pid !== this.you && far < 170; if (a.fade > 0) a.fig.ghost?.(a.fade = Math.max(0, a.fade - dt / .5)); if (!a.fig.root.visible) continue;
      if (a.free) { a.free = false; if (a.loop) { a.loop = null; a.placed = false; delete a.on; a.fig.act('idle'); } }
      if (a.back && this.clock >= a.back.at && !a.fig.walking) { const { face, act, on } = a.back; delete a.back; a.fig.turn(face, .9); if (act) this.act(a.pid, act, on, true); }
      const k = a.peek; if (k && this.clock >= k.to) { delete a.peek; a.fig.gaze(a.gaze ? this.face(a.gaze) : null); }
      else if (k && this.clock >= k.from) { if (!k.on) { k.on = true; a.fig.heed?.(k.to - k.from); } a.fig.gaze(this.face(k.at)); }
      else if (a.gaze && (a.gaze.startsWith('p:') || a.gaze === 'me')) a.fig.gaze(this.face(a.gaze));
      if ((this.round + a.pid) % 14 === 0) this.shade(a); if (a.stance === 'helm') a.fig.steer?.(this.set.helm); else if (a.stance === 'drive') a.fig.steer?.(this.set.moving.turned_);
      a.fig.update(dt);
    }
    for (const [pid, a] of this.leaving) { a.fade = Math.min(1, a.fade + dt / .5); a.fig.ghost?.(a.fade); a.fig.update(dt); if (a.fade >= 1) { this.leaving.delete(pid); this.shelve(pid, a); } }
  }
  /** Where the player's own feet are, and the eyes. Filled in by whoever owns them. */
  me: () => { body: Body; feet: Vector3; yaw: number } = () => ({ body: this.set.land, feet: new Vector3(), yaw: 0 });
  eyes: () => Vector3 = () => this.look('me');
  point(pid: number, name: 'eyes' | 'handL' | 'handR' | 'chest' | 'pocket' | 'crown'): Vector3 | null { const a = this.cast.get(pid); return a ? a.fig.point(name) : null; }
  hold(pid: number, thing: Object3D | null, hand: 'L' | 'R' = 'R') { this.cast.get(pid)?.fig.hold(hand, thing); }
  dispose() { for (const a of [...this.cast.values(), ...this.leaving.values()]) a.fig.dispose(); this.leaving.clear(); for (const f of this.spare.values()) f.dispose(); this.cast.clear(); this.spare.clear(); }
}
export type { Where };
