// Where the game itself lives. The page asks for things by message, and the
// answer is always plain data. Runs the same in a worker or on the page.
import { quickly, type Branch, type Game as TheGame, type GameDoc, type PackedStop } from '../core/game.ts';
import { Game } from '../core/game.ts';
import { principal, type Pid, type Pronoun } from '../core/cast.ts';
import { yearOf } from '../core/clock.ts';
import type { SpotId } from '../core/places.ts';
import type { View, Work } from '../core/scene.ts';
import type { World } from '../core/world.ts';
import { Town } from '../core/town/index.ts';
import type { Whereabouts } from '../core/town/types.ts';
import { rig, settleTown } from '../content/rig.ts';

settleTown(seed => Town.create(seed), p => Town.unpack(p));

/** Enough to draw somebody and to say their name. */
export interface Known { first: string; last: string; age: number; pron: Pronoun }
export interface History { id: string; name: string; from?: { id: string; at: number }; length: number; here: boolean }
export interface Frame { view: View; people: Record<Pid, Known>; here: string; length: number; /** The evening's date, for saves. */ year: number }
export type Request =
  | { k: 'start'; seed: number; scene?: string }
  | { k: 'open'; doc: GameDoc; shelves?: Record<string, PackedStop> }
  | { k: 'act'; a: string; p?: unknown; w?: number }
  /** From just before one answer: its place in the log, or the name of the decision. */
  | { k: 'fork'; at: number | string; name?: string; from?: string }
  | { k: 'visit'; id: string } | { k: 'rename'; id: string; name: string } | { k: 'drop'; id: string }
  | { k: 'histories' } | { k: 'save' } | { k: 'digest' }
  /** What this person would do if nobody were being them. */
  | { k: 'habit' }
  | { k: 'crowd'; spots: SpotId[]; t: number; most: number };
export interface Crowd { people: Record<Pid, Known>; at: Record<string, Whereabouts[]> }
export interface Saved { doc: GameDoc; shelves: Record<string, PackedStop> }
/** What comes back, by what was asked. */
export interface Answers { start: Frame; open: Frame; act: Frame; fork: Frame; visit: Frame; rename: History[]; drop: History[]; histories: History[]; save: Saved; digest: string; crowd: Crowd; habit: string }
export type Answer<R extends Request> = Answers[R['k']];
export type Step = (done: number, of: number) => void;

const SLICE = 24;
/** Everyone the page is about to have to draw or name. */
function mentioned(v: View): Set<Pid> {
  const s = new Set<Pid>([v.who, v.stage.you.pid]); for (const k of Object.keys(v.stage.cast)) s.add(Number(k));
  const at = (h: unknown) => { const m = typeof h === 'string' && /^p:(\d+)$/.exec(h); if (m) s.add(Number(m[1])); };
  for (const b of v.beats) { if ('who' in b) s.add(b.who); if ('to' in b) { if (typeof b.to === 'number') s.add(b.to); else at(b.to); } if ('at' in b) at(b.at); if ('look' in b) at(b.look); if ('gaze' in b) at(b.gaze); }
  for (const a of v.acts) at(a.on); for (const x of Object.values(v.stage.things)) at(x.at); s.delete(0); return s;
}

export class Host {
  private game: TheGame | null = null; private queue: Promise<unknown> = Promise.resolve();
  private stopped = new Set<number>(); private pause: () => Promise<void>;
  /** A copy for asking who is about, so that looking never builds the story's own town. */
  private peek: { t: number; world: World; key: string } | null = null;
  constructor(pause: () => Promise<void> = () => new Promise(r => { setTimeout(r, 0); })) { this.pause = pause; }

  /** One at a time, in the order they were asked. */
  ask<R extends Request>(r: R, id = 0, step?: Step): Promise<Answer<R>> {
    const run = this.queue.then(() => this.answer(r, id, step)); this.queue = run.catch(() => {}); return run as Promise<Answer<R>>;
  }
  stop(id: number) { this.stopped.add(id); }

  private async slice<T>(g: Generator<Work, T, void>, id: number, step?: Step, canStop = false): Promise<T> {
    let t = performance.now();
    for (;;) {
      const r = g.next(); if (r.done) return r.value;
      if (performance.now() - t > SLICE) { step?.(r.value.done, r.value.of); await this.pause(); if (canStop && this.stopped.delete(id)) throw new Error('stopped'); t = performance.now(); }
    }
  }
  private get g(): TheGame { if (!this.game) throw new Error('Nothing has been started'); return this.game; }
  private async answer(r: Request, id: number, step?: Step): Promise<Answers[keyof Answers]> {
    switch (r.k) {
      case 'start': this.game = await this.slice(Game.start(rig(), r.seed, r.scene), id, step); this.peek = null; return this.frame();
      case 'open': this.game = await this.slice(Game.open(rig(), r.doc, r.shelves), id, step); this.peek = null; return this.frame();
      case 'act': await this.slice(this.g.step(r.a, r.p, r.w), id, step); return this.frame();
      case 'fork': { const from = r.from ?? this.g.here, at = typeof r.at === 'number' ? r.at : this.g.find(r.at, from); if (at < 0) throw new RangeError('That never came up'); await this.slice(this.g.fork(at, r.name ?? '', from), id, step); this.peek = null; return this.frame(); }
      case 'visit': await this.slice(this.g.visit(r.id), id, step); this.peek = null; return this.frame();
      case 'rename': this.g.rename(r.id, r.name); return this.histories();
      case 'drop': this.g.drop(r.id); return this.histories();
      case 'histories': return this.histories();
      case 'save': return { doc: this.g.save(), shelves: this.g.shelves() };
      case 'digest': return this.g.digest();
      case 'habit': return this.g.suggest();
      case 'crowd': return this.crowd(r.spots, r.t, r.most);
    }
  }
  private known(w: World, pid: Pid): Known {
    const p = principal(pid), year = yearOf(w.t); if (p) return { first: p.first, last: p.last, pron: p.pron, age: p.age + year };
    const q = w.town.person(pid); return q ? { first: q.first, last: q.last, pron: q.pron, age: q.age } : { first: 'Somebody', last: '', pron: 'they', age: 40 };
  }
  private frame(): Frame {
    const g = this.g, view = g.view, people: Record<Pid, Known> = {}; for (const pid of mentioned(view)) people[pid] = this.known(g.world, pid);
    return { view, people, here: g.here, length: g.log.length, year: yearOf(view.t) };
  }
  private histories(): History[] { return this.g.list().map(b => ({ ...b, here: b.id === this.g.here })); }
  private crowd(spots: SpotId[], t: number, most: number): Crowd {
    const g = this.g, key = `${g.here}:${g.log.length}`; if (!this.peek || this.peek.key !== key) this.peek = { t, world: g.world.clone(), key };
    const w = this.peek.world, people: Record<Pid, Known> = {}, at: Record<string, Whereabouts[]> = {};
    for (const s of spots) { at[s] = w.town.present(s, t, most); for (const x of at[s]) people[x.pid] = this.known(w, x.pid); } return { people, at };
  }
}
export { quickly }; export type { Branch };
