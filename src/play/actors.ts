// Everybody else. Finds them a body, gets them to their mark, and keeps their
// hands and eyes on the right things while boats move under them.
import { Object3D, Vector3 } from 'three';
import type { Look, Pronoun } from '../core/cast.ts';
import type { Placed, Stance } from '../core/scene.ts';
import type { Sculpted, SculptOptions } from '../render/people/sculpt.ts';
import type { Doing, Figure, Gait } from '../render/people/types.ts';
import { inward } from './ground.ts';
import type { Body, TownSet, Where } from './set.ts';

export interface Person { first: string; last: string; age: number; look: Look; seed: number; pron?: Pronoun }
export interface Actor { /** Their hands are at something that stays where it is. */ placed?: boolean; pid: number; fig: Figure; body: Body; mark: string; stance: Stance; loop: string | null; gaze: string | null; busy: Promise<void> | null; trip: number; bound: string | null; fade: number; extra?: boolean; mood?: [number, number] }
export type MakeFigure = (o: SculptOptions, made?: Sculpted) => Figure;
/** Somebody who can shape a body out of sight, so that nobody waits for it. */
export type Sculptor = (o: SculptOptions) => Promise<Sculpted | null>;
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
  set people(l: Record<number, Person>) { for (const [pid, o] of this.worn) { const p = l[pid]; if (p && p !== o.now) { o.was = p; l[pid] = o.now = dressed(p, o.on); } } this.folk = l; }
  /** What somebody has put on since, over whatever they came in. */
  private worn = new Map<number, { was: Person; now: Person; on: Map<string, (l: Look) => Look> }>();
  /** On it goes, or off again. Clothes are part of how a person is made, so they are made again, and change between one frame and the next. True if there is a new body for things to be handed to. */
  async wear(pid: number, id: string, how: ((l: Look) => Look) | null): Promise<boolean> {
    const p = this.folk[pid], o = this.worn.get(pid) ?? (how && p ? { was: p, now: p, on: new Map<string, (l: Look) => Look>() } : null); if (!o) return false; if (how) o.on.set(id, how); else o.on.delete(id); const now = this.folk[pid] = o.now = dressed(o.was, o.on); if (o.on.size) this.worn.set(pid, o); else this.worn.delete(pid);
    this.spare.get(pid)?.dispose(); this.spare.delete(pid); this.clay.delete(pid); const a = this.cast.get(pid); if (!a) return false; await a.busy; const made = await this.sculptor?.({ look: now.look, age: now.age, seed: now.seed, pron: now.pron, detail: 'near' }); if (this.cast.get(pid) !== a || this.folk[pid] !== now) return false; if (made) this.clay.set(pid, made);
    const old = a.fig, r = old.root, fig = a.fig = this.body(pid); r.parent!.add(fig.root); fig.place(r.position, 2 * Math.atan2(r.quaternion.y, r.quaternion.w), a.stance, this.set.where(a.mark).h); fig.root.visible = pid !== this.you; if (a.mood) this.mood(pid, a.mood); this.shade(a); this.gaze(pid, a.gaze); if (a.loop) this.act(pid, a.loop, undefined, true); old.hold('L', null); old.hold('R', null); old.dispose(); return true;
  }

  /** Have these people's bodies ready before anybody has to look at them. */
  async ready(pids: readonly number[]): Promise<void> {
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
  /** Put somebody on their mark at once. */
  put(pid: number, mark: string, o: Omit<Placed, 'mark'> = {}, extra = false): Actor {
    const w = this.set.where(mark), l = inward(w.body.deck, w.at.x, w.at.y, w.at.z), stance = o.stance ?? (w.pose === 'sit' || w.pose === 'lie' || w.pose === 'lean' ? w.pose : 'stand');
    let a = this.cast.get(pid); if (!a) { a = { pid, fig: this.body(pid), body: w.body, mark, stance, loop: null, gaze: null, busy: null, trip: 0, bound: null, fade: 1, ...(extra ? { extra } : {}) }; this.cast.set(pid, a); }
    this.seat(a, w.body); a.fig.place(new Vector3(...l), w.face - w.body.deck.ry, stance, w.h); a.mark = mark; a.stance = stance; a.bound = null; a.trip++; a.busy = null; a.fig.root.visible = pid !== this.you; a.fig.ghost?.(0);
    a.mood = undefined; if (o.mood) this.mood(pid, o.mood); else a.fig.mood({ ease: 0, joy: 0, feel: null }); this.shade(a);
    this.gaze(pid, o.gaze ?? null); if (o.act) this.act(pid, o.act, o.at, true); else if (a.loop) { a.fig.act('idle'); a.loop = null; }
    return a;
  }
  out(pid: number) { const a = this.cast.get(pid); if (!a) return; this.cast.delete(pid); a.fig.root.removeFromParent(); a.fig.hold('L', null); a.fig.hold('R', null); this.spare.set(pid, a.fig); if (this.spare.size > 14) { const [k, f] = this.spare.entries().next().value!; this.spare.delete(k); f.dispose(); } }
  /** Only these people are here now. */
  only(keep: Set<number>) { for (const pid of [...this.cast.keys()]) if (!keep.has(pid)) this.out(pid); }

  /** On foot from where they are to a mark, across a gangway if they have to. */
  go(pid: number, mark: string, gait: Gait = 'walk', stance?: Stance): Promise<void> {
    const a = this.cast.get(pid); if (!a) { this.put(pid, mark, { stance }); return Promise.resolve(); }
    const w = this.set.where(mark), from = a.body.world([a.fig.root.position.x, a.fig.root.position.y, a.fig.root.position.z]), sit = stance ?? (w.pose === 'sit' ? 'sit' : 'stand');
    const f = this.set.ground.floor(from.x, from.z, from.y + .1), start: [number, number, number] = [from.x, f?.y ?? from.y, from.z], end = this.set.ground.floor(w.at.x, w.at.z, w.at.y + .3), way = this.set.ground.way(start, [w.at.x, end?.y ?? w.at.y, w.at.z]);
    const frame = a.body === w.body ? w.body : this.set.land; if (a.placed) { a.placed = false; a.fig.act('idle'); } this.seat(a, frame); a.stance = 'stand'; a.loop = null; a.mark = mark; a.bound = w.body === this.set.land ? null : w.body.id;
    const s = a.fig.walk(way.map(p => new Vector3(...inward(frame.deck, ...p))), gait), me = a, mine = ++a.trip; const trip = (async () => {
      await this.until(() => !me.fig.walking || me.trip !== mine, s * 1.5 + 2); if (me.trip !== mine) return;
      const n = this.set.where(mark), l = inward(n.body.deck, n.at.x, n.at.y, n.at.z); this.seat(me, n.body); me.stance = sit; me.bound = null; me.busy = null;
      if (sit === 'stand' || sit === 'lean') { me.fig.turn(n.face - n.body.deck.ry, .5); if (sit === 'lean') me.fig.stance('lean', n.h, .6); if (frame !== n.body) me.fig.place(new Vector3(...l), n.face - n.body.deck.ry, sit, n.h); } else { me.fig.turn(n.face - n.body.deck.ry, .35); await this.wait(.3); if (this.cast.get(pid) === me) me.fig.place(new Vector3(...l), n.face - n.body.deck.ry, sit, n.h); }
      this.gaze(pid, me.gaze);
    })(); a.busy = trip; return trip;
  }
  act(pid: number, name: string, at?: string, loop = false, seconds?: number, hand?: 'L' | 'R'): number { const a = this.cast.get(pid); if (!a) return 0; const keep = name !== 'breathless' && loop; if (name === 'breathless') seconds ??= 7; a.loop = keep ? name : null; a.placed = !!at; return a.fig.act(name as Doing, { ...(at ? { at: this.look(at) } : {}), ...(keep ? { loop: true } : {}), ...(seconds ? { seconds } : {}), ...(hand ? { hand } : {}) }); }
  gaze(pid: number, at: string | null) { const a = this.cast.get(pid); if (!a) return; a.gaze = at; a.fig.gaze(at ? this.look(at) : null); }
  stance(pid: number, s: Stance) { const a = this.cast.get(pid); if (!a) return; a.stance = s; a.fig.stance(s, this.set.where(a.mark).h, .6); }
  mood(pid: number, m: [number, number]) { const a = this.cast.get(pid); if (!a) return; a.mood = m; a.fig.mood({ ease: m[0] / 100, joy: m[1] / 100 }); }
  /** Anyone still walking to a boat has to be aboard before she goes. */
  async aboard(id: string) { await Promise.all([...this.cast.values()].filter(a => a.bound === id && a.busy).map(a => a.busy!)); }
  busy(): Promise<unknown> { return Promise.all([...this.cast.values()].map(a => a.busy)); }

  private tmp = new Vector3(); private round = 0;
  update(dt: number, eye: Vector3) {
    this.round++; this.set.ajar = false;
    for (const a of this.cast.values()) {
      const far = a.fig.root.getWorldPosition(this.tmp).distanceTo(eye); if (a.pid !== this.you && this.set.threshold(this.tmp)) this.set.ajar = true; a.fig.root.visible = a.pid !== this.you && far < 170; if (!a.fig.root.visible) continue;
      if (a.gaze && (a.gaze.startsWith('p:') || a.gaze === 'me')) a.fig.gaze(this.look(a.gaze));
      if ((this.round + a.pid) % 14 === 0) this.shade(a);
      a.fig.update(far > 60 ? dt : dt);
    }
  }
  /** Where the player's own feet are. Filled in by whoever owns the eyes. */
  me: () => { body: Body; feet: Vector3; yaw: number } = () => ({ body: this.set.land, feet: new Vector3(), yaw: 0 });
  point(pid: number, name: 'eyes' | 'handL' | 'handR' | 'chest' | 'pocket' | 'crown'): Vector3 | null { const a = this.cast.get(pid); return a ? a.fig.point(name) : null; }
  hold(pid: number, thing: Object3D | null, hand: 'L' | 'R' = 'R') { this.cast.get(pid)?.fig.hold(hand, thing); }
  dispose() { for (const a of this.cast.values()) a.fig.dispose(); for (const f of this.spare.values()) f.dispose(); this.cast.clear(); this.spare.clear(); }
}
export type { Where };
