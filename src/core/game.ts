// Branches, checkpoints and the one door through which anything happens.
// A branch is a name, a parent and a list of answers. Everything else can be
// worked out again.
import type { TownApi } from './town/types.ts';
import { Scene, type Ask, type Beat, type Decision, type Reply, type Script, type View, type Work } from './scene.ts';
import { newWorld, packWorld, RULES, unpackWorld, type PackedWorld, type World } from './world.ts';

export interface Cmd { k: string; a: string; p?: unknown; w?: number }
export interface Branch { id: string; name: string; from?: { id: string; at: number }; log: Cmd[] }
/** The world as a scene was about to begin. */
interface Stop { at: number; scene: string; tag: string; world: World }
const tagOf = (w: World, id: string): string => { const n = w.story.seen.filter(x => x === id).length + 1; return n > 1 ? `${id}~${n}` : id; };
export interface Rig {
  scenes: Record<string, Script>;
  town: (seed: number) => TownApi;
  open: (packed: object) => TownApi;
  content: string;
}
export interface GameDoc { rules: string; content: string; seed: number; here: string; count: number; branches: Branch[] }
/** A scene boundary put away for later, so that opening a save does not mean living it all again. */
export interface PackedStop { branch: string; at: number; scene: string; world: PackedWorld }

type Going = Generator<Ask | Work, void, Reply | undefined>;
const KEEP_TOWNS = 20;

/** One run of history, live or replayed. */
class Run {
  readonly rig: Rig;
  world: World;
  stops: Stop[];
  log: Cmd[];
  used: number;
  scene!: Scene; going!: Going; ask: Ask | null = null; view!: View;
  steer: Scene['steer'] = null;
  /** What a scene staged after its last question, still to be shown when the next one opens. */
  private tail: Beat[] = [];
  constructor(rig: Rig, stop: Stop, log: Cmd[], stops: Stop[]) { this.rig = rig; this.world = stop.world.clone(); this.log = log; this.used = stop.at; this.stops = stops; this.world.story.next = stop.scene; }

  private begin(): Ask | Work | null {
    const id = this.world.story.next, script = this.rig.scenes[id]; if (!script) throw new Error('No scene called ' + id);
    const tag = tagOf(this.world, id);
    if (!this.stops.some(s => s.tag === tag)) this.stops.push({ at: this.used, scene: id, tag, world: this.world.clone() });
    this.world.story.next = ''; this.world.story.seen.push(id);
    this.scene = new Scene(id, this.world, this.world.story.seen.filter(x => x === id).length); this.scene.steer = this.steer; this.going = script(this.scene);
    return this.take(this.going.next());
  }
  private take(r: IteratorResult<Ask | Work, void>): Ask | Work | null {
    if (!r.done) return r.value;
    this.tail.push(...this.scene.beats); this.scene.beats = [];
    if (!this.world.story.next) throw new Error(`${this.scene.id} ended without saying what comes next`);
    return null;
  }
  private show(ask: Ask): View {
    const s = this.scene; s.stage.t = this.world.t;
    const v: View = { scene: s.id, key: ask.key, who: ask.who, t: this.world.t, beats: [...this.tail, ...s.beats], stage: structuredClone(s.stage), acts: ask.acts };
    s.beats = []; this.tail = []; return v;
  }
  /** Go on until something is asked that the log has no answer for. Yields while the town is catching up. */
  *go(reply?: Reply): Generator<Work, View, void> {
    let now: Ask | Work | null;
    if (reply) { this.log.push({ k: this.ask!.key, a: reply.a, ...(reply.p === undefined ? {} : { p: reply.p }), ...(reply.w ? { w: reply.w } : {}) }); this.used++; now = this.take(this.going.next(reply)); }
    else now = this.begin();
    for (;;) {
      while (now === null) now = this.begin();
      if (now.k === 'work') { yield now; now = this.take(this.going.next()); continue; }
      if (this.used < this.log.length) {
        const c: Cmd = this.log[this.used]; if (c.k !== now.key) throw new Error(`This history says ${c.k} where the scene asks ${now.key}`);
        this.used++; this.scene.beats = []; this.tail = []; now = this.take(this.going.next({ a: c.a, p: c.p, w: c.w })); continue;
      }
      this.ask = now; this.view = this.show(now); return this.view;
    }
  }
  /** Run headless with a hand on the tiller, scene by scene, until `stop` says so. */
  *alone(steer: NonNullable<Scene['steer']>, until: (w: World, scene: string) => boolean): Generator<Work, World, void> {
    this.steer = steer;
    for (let n = 0; n < 400; n++) {
      if (until(this.world, this.world.story.next)) return this.world;
      let now = this.begin();
      while (now !== null) { if (now.k !== 'work') throw new Error('Nobody answered ' + now.key); yield now; now = this.take(this.going.next()); }
    }
    throw new Error('That history does not end');
  }
}
const finish = <T>(g: Generator<Work, T, void>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };

export class Game {
  readonly rig: Rig; readonly seed: number;
  private branches = new Map<string, Branch>();
  private stops = new Map<string, Stop[]>();
  private runs = new Map<string, Run>();
  private count = 0;
  here = 'a';

  private constructor(rig: Rig, seed: number) { this.rig = rig; this.seed = seed; }
  static *start(rig: Rig, seed: number, scene = 'nell'): Generator<Work, Game, void> {
    const g = new Game(rig, seed), w = newWorld(seed, rig.town); w.story.next = scene;
    g.branches.set('a', { id: 'a', name: '', log: [] }); g.count = 1; g.stops.set('a', [{ at: 0, scene, tag: scene, world: w }]);
    yield* g.wake('a'); return g;
  }
  static create(rig: Rig, seed: number, scene?: string): Game { return finish(Game.start(rig, seed, scene)); }

  private *wake(id: string): Generator<Work, Run, void> {
    const live = this.runs.get(id); if (live) return live;
    const b = this.branches.get(id)!, stops = this.stops.get(id)!;
    const run = new Run(this.rig, stops[stops.length - 1], b.log, stops);
    yield* run.go(); this.runs.set(id, run);
    // One other life can stay warm. The rest can be told again.
    for (const k of [...this.runs.keys()]) if (this.runs.size > 2 && k !== id && k !== this.here) this.runs.delete(k);
    return run;
  }
  private get run(): Run { return this.runs.get(this.here) ?? finish(this.wake(this.here)); }
  get view(): View { return this.run.view; }
  get world(): World { return this.run.world; }
  /** What this person would do here if nobody were playing them. */
  suggest(): string { return this.run.ask!.self; }
  get log(): readonly Cmd[] { return this.branches.get(this.here)!.log; }
  list(): { id: string; name: string; from?: { id: string; at: number }; length: number }[] { return [...this.branches.values()].map(b => ({ id: b.id, name: b.name, ...(b.from ? { from: b.from } : {}), length: b.log.length })); }
  digest(id = this.here): string { return finish(this.wake(id)).world.digest(); }

  *step(a: string, p?: unknown, w?: number): Generator<Work, View, void> {
    const run = this.run, act = run.view.acts.find(x => x.id === a);
    if (!act) throw new RangeError(`There is no "${a}" here`); if (act.off) throw new RangeError(act.off); if (act.meta) throw new RangeError(`"${a}" is not something that happens in Bellwether`);
    if (JSON.stringify(p ?? null).length > 4000) throw new RangeError('That is too much to carry in one act');
    const waited = Number.isFinite(w) ? Math.max(0, Math.min(36000, Math.round(w!))) : 0;
    const v = yield* run.go({ a, ...(p === undefined ? {} : { p }), ...(waited ? { w: waited } : {}) });
    this.thin(); return v;
  }
  act(a: string, p?: unknown, w?: number): View { return finish(this.step(a, p, w)); }

  /** Leave this history alone and start another from just before one of its answers. */
  *fork(at: number, name = '', from = this.here): Generator<Work, string, void> {
    const b = this.branches.get(from); if (!b) throw new RangeError('No such history');
    if (!Number.isInteger(at) || at < 0 || at > b.log.length) throw new RangeError('That moment is not in this history');
    const id = this.fresh(), stops = this.stops.get(from)!.filter(s => s.at <= at);
    this.branches.set(id, { id, name, from: { id: from, at }, log: b.log.slice(0, at).map(c => ({ ...c })) }); this.stops.set(id, stops.slice());
    yield* this.wake(id); this.here = id; return id;
  }
  private fresh(): string { let n = this.count++, s = ''; do { s = String.fromCharCode(97 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s; }
  *visit(id: string): Generator<Work, View, void> { if (!this.branches.has(id)) throw new RangeError('No such history'); const r = yield* this.wake(id); this.here = id; return r.view; }
  rename(id: string, name: string) { const b = this.branches.get(id); if (b) b.name = name.slice(0, 60); }
  /** A history somebody else grew out of cannot be thrown away. */
  drop(id: string): boolean { if (id === this.here || [...this.branches.values()].some(b => b.from?.id === id)) return false; this.stops.delete(id); this.runs.delete(id); return this.branches.delete(id); }

  /** Where a decision, or the answer to one exact question, sits in the log, for going back to it. */
  find(key: string, id = this.here): number { const k = this.decisions(id).find(d => d.key === key)?.ask ?? key; return this.branches.get(id)!.log.findIndex(c => c.k === k); }
  decisions(id = this.here): Decision[] { return finish(this.wake(id)).world.decisions; }

  /**
   * What if. Runs this history again from before the first change, keeping every
   * answer that still makes sense and letting people decide for themselves where
   * one does not. Nothing here is saved.
   */
  *suppose(changes: Record<string, string>, until: (w: World, scene: string) => boolean, id = this.here): Generator<Work, World, void> {
    const b = this.branches.get(id)!, world = finish(this.wake(id)).world, first = world.decisions.findIndex(d => d.key in changes);
    const stops = this.stops.get(id)!; let stop = stops[0];
    if (first >= 0) { const scene = world.decisions[first].scene; for (const s of stops) { if (s.tag === scene) { stop = s; break; } } }
    const said = new Map(b.log.map(c => [c.k, c])), meant = new Map(world.decisions.map(d => [d.key, said.get(d.ask)])), run = new Run(this.rig, stop, [], []);
    run.world.changes = { ...changes };
    return yield* run.alone(ask => {
      const can = (a?: string) => ask.acts.some(x => x.id === a && !x.off && !x.meta), change = changes[ask.settles], was = said.get(ask.key), then = meant.get(ask.settles);
      // They look around as they did before, and then do the other thing.
      if (change !== undefined) { if (was && was !== then && can(was.a) && !ask.acts.find(x => x.id === was.a)!.weigh) return was; if (can(change)) return { a: change, p: then?.p }; }
      return was && can(was.a) ? was : then && can(then.a) ? then : undefined;
    }, until);
  }

  /** Old towns are heavy. Keep the recent ones and the first, and rebuild the rest if anyone asks. */
  private thin() {
    const seen = new Set<unknown>(); let n = 0;
    for (const list of this.stops.values()) for (let i = list.length - 1; i > 0; i--) { const t = list[i].world.town; if (seen.has(t)) continue; seen.add(t); if (++n > KEEP_TOWNS && i < list.length - 2) list.splice(i, 1); }
  }

  // ---- putting it away
  save(): GameDoc { return { rules: RULES, content: this.rig.content, seed: this.seed, here: this.here, count: this.count, branches: [...this.branches.values()].map(b => ({ ...b, log: b.log.map(c => ({ ...c })) })) }; }
  shelves(): Record<string, PackedStop> {
    const out: Record<string, PackedStop> = {};
    for (const [id, list] of this.stops) { const s = list[list.length - 1]; if (s.at > 0) out[id] = { branch: id, at: s.at, scene: s.scene, world: packWorld(s.world) }; }
    return out;
  }
  static *open(rig: Rig, doc: GameDoc, shelves: Record<string, PackedStop> = {}): Generator<Work, Game, void> {
    const g = new Game(rig, doc.seed), first = newWorld(doc.seed, rig.town);
    g.count = doc.count; g.here = doc.here;
    for (const b of doc.branches) {
      g.branches.set(b.id, { ...b, log: b.log.map(c => ({ ...c })) });
      const stops: Stop[] = [{ at: 0, scene: 'nell', tag: 'nell', world: first.clone() }], s = shelves[b.id];
      if (s && s.at <= b.log.length) { const world = unpackWorld(s.world, rig.town, rig.open); stops.push({ at: s.at, scene: s.scene, tag: tagOf(world, s.scene), world }); }
      g.stops.set(b.id, stops);
    }
    if (!g.branches.has(g.here)) throw new RangeError('This save does not know where you were');
    yield* g.wake(g.here); return g;
  }
}
export { finish as quickly };
