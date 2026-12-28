// Branches, checkpoints and the one door through which anything happens.
// A branch is a name, a parent and a list of answers. Everything else can be
// worked out again.
import { Digest } from './dice.ts';
import type { TownApi } from './town/types.ts';
import { Scene, type Ask, type Beat, type Decision, type Reply, type Script, type View, type Work } from './scene.ts';
import { newStory, newWorld, packWorld, RULES, unpackWorld, type PackedWorld, type World } from './world.ts';
import { START } from './clock.ts';
import { depthOf } from './json.ts';
import { founds, pocketed, type Found } from './found.ts';

export interface Cmd { k: string; a: string; p?: unknown; w?: number; /** Nobody was playing them. They did it themselves. */ s?: 1 }
/** Where a history that does not open with the first scene opens instead, and what that scene has to be told. */
export interface Opening { scene: string; arg: Record<string, unknown> }
export interface Branch { id: string; name: string; from?: { id: string; at: number }; log: Cmd[]; /** Things other people did differently here, by decision. */ fixed?: Record<string, string>; start?: Opening }
/** A history nobody has walked into yet. */
export interface Imagined { /** Some of the numbers in it were moved, to see. */ bent?: true; world: World; changes: Record<string, string>; log: Cmd[]; stops: Stop[]; from: string }
const clean = <T extends object>(o: T): T => { for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k]; return o; };
/** The world as a scene was about to begin. */
export interface Stop { at: number; scene: string; tag: string; world: World }
const tagOf = (w: World, id: string): string => { const n = w.story.seen.filter(x => x === id).length + 1; return n > 1 ? `${id}~${n}` : id; };
export interface Rig {
  scenes: Record<string, Script>;
  town: (seed: number) => TownApi;
  open: (packed: object) => TownApi;
  content: string;
  /** Answers whose consequences need to be played again when the content changes. */
  replayOnUpgrade?: (cmd: Cmd) => boolean;
  /** Bring forward the text in a verified copy of an older scene boundary. */
  reviseStory?: (story: World['story']) => void;
  /** Scenes that can also open a history of their own, and what each has to be told about the one it is leaving. */
  doors?: Record<string, (w: World) => Record<string, unknown>>;
  /** Navigation through optional scenes can outlive the visit numbers in the log. */
  retrace?: (log: readonly Cmd[], at: number) => (ask: Ask) => Reply | undefined;
}
export interface GameDoc { rules: string; content: string; seed: number; here: string; count: number; branches: Branch[]; /** What's been found out at the table. It belongs to the town, not to any one history of it. */ table?: Found[] }
/** A scene boundary put away for later, so that opening a save does not mean living it all again. */
export interface PackedStop { branch: string; at: number; scene: string; /** The answers before it, and the town in it, each as one word. */ said?: string; sum?: string; world: PackedWorld }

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

  private begin(pending: Stop[] = this.stops): Ask | Work | null {
    const id = this.world.story.next, script = this.rig.scenes[id]; if (!script) throw new Error('No scene called ' + id);
    const tag = tagOf(this.world, id);
    if (!this.stops.some(s => s.tag === tag) && (pending === this.stops || !pending.some(s => s.tag === tag))) pending.push({ at: this.used, scene: id, tag, world: this.world.clone() });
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
    // Only the next question commits the answer. A save taken while the
    // town catches up must still describe the last question the player saw.
    const pending: Stop[] = [];
    let now: Ask | Work | null, answer: Cmd | undefined;
    if (reply) {
      answer = { k: this.ask!.key, a: reply.a, ...(reply.p === undefined ? {} : { p: reply.p }), ...(reply.w ? { w: reply.w } : {}) };
      this.used++;
      now = this.take(this.going.next(reply));
    } else now = this.begin(pending);
    for (;;) {
      while (now === null) now = this.begin(pending);
      if (now.k === 'work') { yield now; now = this.take(this.going.next()); continue; }
      if (this.used < this.log.length) {
        const c: Cmd = this.log[this.used]; if (c.k !== now.key) throw new Error(`This history says ${c.k} where the scene asks ${now.key}`);
        this.used++; this.scene.beats = []; this.tail = []; now = this.take(this.going.next({ a: c.a, p: c.p, w: c.w, s: c.s })); continue;
      }
      this.ask = now;
      this.view = this.show(now);
      if (answer) this.log.push(answer);
      this.stops.push(...pending);
      return this.view;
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
/** The first minute of a town, with nothing told yet. */
const dawn = (w: World, o?: Opening): Stop => { const world = w.clone(), scene = o?.scene ?? 'nell'; world.t = START; world.decisions = []; world.changes = {}; world.story = { ...newStory(), next: scene, arg: structuredClone(o?.arg ?? {}) }; return { at: 0, scene, tag: scene, world }; };
/** What was answered up to somewhere, in one word. A checkpoint is only as good as the answers that led to it. */
const said = (seed: number, b: Branch, at: number): string => new Digest().int(seed).text(JSON.stringify([b.start ?? null, b.fixed ?? null, b.log.slice(0, at)])).done();
/** What somebody has in their hand, as it can be written down. The log keeps its own copy. */
function carried(p: unknown): unknown {
  if (p === undefined) return undefined; let text: string | undefined; try { text = JSON.stringify(p); } catch { /* it has itself inside it, or cannot be written at all */ }
  if (text === undefined) throw new RangeError('That is not something that can be written down');
  if (text.length > 4000 || depthOf(new TextEncoder().encode(text)) > 16) throw new RangeError('That is too much to carry in one act');
  return JSON.parse(text);
}
// A command can hold nested drum beats, a sketch or another player's
// guess. No export or branch should retain a writable handle to them.
const copyAnswer = (c: Cmd): Cmd => c.p === undefined ? { ...c } : { ...c, p: structuredClone(c.p) };
const opens = (b: Branch) => b.start ? { start: structuredClone(b.start) } : {};
const copyBranch = (b: Branch): Branch => ({
  ...b, log: b.log.map(copyAnswer),
  ...(b.from ? { from: { ...b.from } } : {}),
  ...(b.fixed ? { fixed: { ...b.fixed } } : {}),
  ...opens(b),
});

export class Game {
  readonly rig: Rig; readonly seed: number;
  private branches = new Map<string, Branch>();
  private stops = new Map<string, Stop[]>();
  private runs = new Map<string, Run>();
  private count = 0;
  private busy = false;
  private table: Found[] = [];
  /** Goes up whenever there's something new to keep, though nothing has happened in Bellwether. */
  noted = 0;
  here = 'a';

  private constructor(rig: Rig, seed: number) { this.rig = rig; this.seed = seed; }
  /** `prime` is for tests: something to have happened already. */
  static *start(rig: Rig, seed: number, scene = 'nell', prime?: (w: World) => void): Generator<Work, Game, void> {
    const g = new Game(rig, seed), w = newWorld(seed, rig.town); w.story.next = scene; prime?.(w);
    g.branches.set('a', { id: 'a', name: '', log: [], ...(scene === 'nell' ? {} : { start: { scene, arg: {} } }) }); g.count = 1; g.stops.set('a', [{ at: 0, scene, tag: scene, world: w }]);
    yield* g.wake('a'); return g;
  }
  static create(rig: Rig, seed: number, scene?: string, prime?: (w: World) => void): Game { return finish(Game.start(rig, seed, scene, prime)); }

  private *replay(b: Omit<Branch, 'id'>, stops: Stop[]): Generator<Work, Run, void> {
    const run = new Run(this.rig, stops[stops.length - 1], b.log, stops);
    if (b.fixed) run.world.changes = { ...b.fixed };
    yield* run.go();
    return run;
  }
  private remember(id: string, run: Run): void {
    this.runs.set(id, run);
    // One other life can stay warm. The rest can be told again.
    for (const k of [...this.runs.keys()]) if (this.runs.size > 2 && k !== id && k !== this.here) this.runs.delete(k);
  }
  private *wake(id: string): Generator<Work, Run, void> {
    const live = this.runs.get(id); if (live) return live;
    const b = this.branches.get(id), stops = this.stops.get(id); if (!b || !stops) throw new RangeError('No such history');
    const run = yield* this.replay(b, stops);
    this.remember(id, run);
    return run;
  }
  /** Until a new history can be played, nothing in it belongs to the book.
   * A cancelled replay cannot leave a ghost branch or spend an identifier. */
  private *add(b: Omit<Branch, 'id'>, stops: Stop[], first?: Reply): Generator<Work, string, void> {
    if (this.busy) throw new RangeError('One thing at a time');
    this.busy = true;
    try {
      const run = yield* this.replay(b, stops);
      if (first) yield* run.go(this.answer(run, first.a, first.p, first.w));
      const id = this.fresh();
      this.branches.set(id, { id, ...b });
      this.stops.set(id, stops);
      this.remember(id, run);
      this.here = id;
      if (first) this.thin();
      return id;
    } finally { this.busy = false; }
  }
  private get run(): Run { return this.runs.get(this.here) ?? finish(this.wake(this.here)); }
  get view(): View { return this.run.view; }
  get world(): World { return this.run.world; }
  /** What this person would do here if nobody were playing them. */
  suggest(): string { return this.run.ask!.self; }
  get log(): readonly Cmd[] { return this.branches.get(this.here)!.log; }
  /** A fork can have exactly as many answers as its parent and still be a
   * different history. Other people can change their minds between prompts. */
  private waiting(b: Branch): boolean {
    if (!b.from || b.log.length !== b.from.at) return false;
    const parent = this.branches.get(b.from.id);
    if (!parent || parent.log.length < b.log.length) return false;
    if (JSON.stringify(b.fixed) !== JSON.stringify(parent.fixed) || JSON.stringify(b.start) !== JSON.stringify(parent.start)) return false;
    return b.log.every((c, i) => {
      const was = parent.log[i];
      return c.k === was.k && c.a === was.a && c.s === was.s && c.w === was.w && JSON.stringify(c.p) === JSON.stringify(was.p);
    });
  }
  list(): { id: string; name: string; from?: { id: string; at: number }; opens?: string; length: number; waiting?: true }[] {
    return [...this.branches.values()].map(b => ({
      id: b.id, name: b.name, ...(b.from ? { from: { ...b.from } } : {}),
      ...(b.start ? { opens: b.start.scene } : {}), length: b.log.length,
      ...(this.waiting(b) ? { waiting: true as const } : {}),
    }));
  }
  digest(id = this.here): string { return finish(this.wake(id)).world.digest(); }

  private answer(run: Run, a: string, p?: unknown, w?: number): Reply {
    const act = run.view.acts.find(x => x.id === a);
    if (!act) throw new RangeError(`There is no "${a}" here`); if (act.off) throw new RangeError(act.off); if (act.meta) throw new RangeError(`"${a}" is not something that happens in Bellwether`);
    const put = carried(p);
    const waited = Number.isFinite(w) ? Math.max(0, Math.min(36000, Math.round(w!))) : 0;
    return { a, ...(put === undefined ? {} : { p: put }), ...(waited ? { w: waited } : {}) };
  }

  *step(a: string, p?: unknown, w?: number): Generator<Work, View, void> {
    if (this.busy) throw new RangeError('One thing at a time');
    const run = this.run, reply = this.answer(run, a, p, w);
    let done = false;
    this.busy = true;
    try {
      const v = yield* run.go(reply);
      done = true;
      this.thin();
      return v;
    } finally {
      this.busy = false;
      // The generator and its world have advanced, even if the log has not.
      if (!done) for (const [id, r] of this.runs) if (r === run) this.runs.delete(id);
    }
  }
  act(a: string, p?: unknown, w?: number): View { return finish(this.step(a, p, w)); }

  /** Leave this history alone and start another from just before one of its answers. */
  *fork(at: number, name = '', from = this.here): Generator<Work, string, void> {
    const b = this.branches.get(from); if (!b) throw new RangeError('No such history');
    if (!Number.isInteger(at) || at < 0 || at > b.log.length) throw new RangeError('That moment is not in this history');
    const stops = this.stops.get(from)!.filter(s => s.at <= at);
    return yield* this.add({
      name, from: { id: from, at }, log: b.log.slice(0, at).map(copyAnswer),
      ...(b.fixed ? { fixed: { ...b.fixed } } : {}), ...opens(b),
    }, stops);
  }
  /**
   * Somebody who is only looking on gets up. The same evening begins again from
   * its first minute as a history of its own, opens where they were sitting, goes
   * as it went for as long as they only looked, and carries on from this. Nothing
   * is taken along but what the door says, and the history it came from is left
   * exactly where it was.
   */
  *enter(a: string, p?: unknown, w?: number): Generator<Work, View, void> {
    const from = this.here, was = this.run, act = was.view.acts.find(x => x.id === a), scene = act?.meta === 'fork' ? String(act.with?.door ?? '') : '', make = this.rig.doors?.[scene];
    if (!act || !make) throw new RangeError(`"${a}" is not a way into anywhere`); if (act.off) throw new RangeError(act.off);
    const stops = this.stops.get(from)!, stop = stops[stops.length - 1], start: Opening = { scene, arg: structuredClone(make(was.world)) }, root = [...this.branches.values()].find(b => !b.start);
    const log = this.branches.get(from)!.log.slice(stop.at).map(c => ({ ...copyAnswer(c), k: scene + c.k.slice(c.k.indexOf('/')) }));
    const first = dawn(root ? this.stops.get(root.id)![0].world : newWorld(this.seed, this.rig.town), start);
    yield* this.add({ name: '', from: { id: from, at: 0 }, log, start }, [first], { a, p, w });
    return this.view;
  }
  private fresh(): string { for (;;) { let n = this.count++, s = ''; do { s = String.fromCharCode(97 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); if (!this.branches.has(s)) return s; } }
  *visit(id: string): Generator<Work, View, void> { if (!this.branches.has(id)) throw new RangeError('No such history'); const r = yield* this.wake(id); this.here = id; return r.view; }
  rename(id: string, name: string) { const b = this.branches.get(id); if (b) b.name = [...String(name)].slice(0, 60).join(''); }
  /** A history somebody else grew out of cannot be thrown away. */
  drop(id: string, onlyIfWaiting = false): boolean {
    const branch = this.branches.get(id);
    if (!branch || id === this.here || [...this.branches.values()].some(b => b.from?.id === id)) return false;
    // The player could have answered or named this history since opening the menu.
    if (onlyIfWaiting && (branch.name || !this.waiting(branch))) return false;
    this.stops.delete(id); this.runs.delete(id);
    return this.branches.delete(id);
  }

  /** Where a decision, or the answer to one exact question, sits in the log, for going back to it. */
  find(key: string, id = this.here): number { if (!this.branches.has(id)) throw new RangeError('No such history'); const k = this.decisions(id).find(d => d.key === key)?.ask ?? key; return this.branches.get(id)!.log.findIndex(c => c.k === k); }
  decisions(id = this.here): Decision[] { return this.lived(id).decisions; }
  /** The world as it stands at the end of a history. To be read, never changed. */
  lived(id = this.here): World { return finish(this.wake(id)).world; }

  /**
   * What if. Runs a history again from before the first change, keeping every
   * answer that still makes sense and letting people decide for themselves where
   * one does not. Nothing here is saved. The result can be gone on from, with one
   * more change, or walked into with `adopt`.
   */
  *imagine(changes: Record<string, string>, until: (w: World, scene: string) => boolean, o: { id?: string; after?: Imagined; bend?: Record<string, number> } = {}): Generator<Work, Imagined, void> {
    const id = o.id ?? this.here; if (!this.branches.has(id)) throw new RangeError('No such history'); const b = this.branches.get(id)!, was = finish(this.wake(id)).world, known = (o.after?.world ?? was).decisions, stops = o.after?.stops ?? this.stops.get(id)!, all = { ...b.fixed, ...o.after?.changes, ...changes };
    const first = o.bend ? undefined : known.find(d => d.key in changes); let i = 0; if (first) for (let n = 0; n < stops.length; n++) if (stops[n].tag === first.scene) i = n;
    const stop: Stop = o.bend ? { ...stops[0], world: stops[0].world.clone() } : stops[i]; if (o.bend) Object.assign(stop.world.story.flags, o.bend);
    const said = new Map(b.log.map(c => [c.k, c])), meant = new Map(was.decisions.map(d => [d.key, said.get(d.ask)])), log = (o.after?.log ?? b.log).slice(0, stop.at).map(copyAnswer), run = new Run(this.rig, stop, [], stops.slice(0, i + 1));
    // Start at this stop in the history whose prefix we actually kept. A
    // replay back at the beginning always has the original choices to use.
    const retrace = this.rig.retrace?.(stop.at && o.after ? o.after.log : b.log, stop.at);
    run.world.changes = { ...all };
    const answer = (ask: Ask): Reply => {
      const way = retrace?.(ask); if (way) return way;
      const can = (a?: string) => ask.acts.some(x => x.id === a && !x.off && !x.meta), change = all[ask.settles], old = said.get(ask.key), then = meant.get(ask.settles);
      const again = (c: Cmd): Reply => c.s ? { a: ask.self, s: 1 } : { a: c.a, p: c.p === undefined ? undefined : structuredClone(c.p), w: c.w };   // left to themselves then, left to themselves now
      // They look around as they did before, and then do the other thing.
      if (change !== undefined) { const r = old && old !== then && can(old.a) ? again(old) : null; if (r && !ask.acts.find(x => x.id === r.a)!.weigh) return r; if (can(change)) return { a: change, p: then?.p }; }
      if (old && can(old.a)) return again(old); if (then && can(then.a)) return again(then);
      // What they filled the time with is not there in this history. The next thing they went on to do there may be.
      const place = ask.key.split('#')[0], next = old && !ask.acts.some(x => x.weigh) ? b.log.slice(b.log.indexOf(old) + 1).find(c => c.k.split('#')[0] === place && can(c.a)) : undefined;
      return next ? again(next) : { a: ask.self, s: 1 };
    };
    const world = yield* run.alone(ask => { const r = answer(ask); log.push(clean({ k: ask.key, a: r.a, p: r.p, w: r.w, s: r.s })); run.used++; return r; }, until);
    return { world, changes: all, log, stops: run.stops, from: id, ...(o.bend || o.after?.bent ? { bent: true } : {}) };
  }
  *suppose(changes: Record<string, string>, until: (w: World, scene: string) => boolean, id = this.here): Generator<Work, World, void> { return (yield* this.imagine(changes, until, { id })).world; }
  /** Go and live there. The history it grew from is left alone. */
  *adopt(x: Imagined, name = ''): Generator<Work, string, void> {
    const from = this.branches.get(x.from); if (!from) throw new RangeError('No such history'); if (x.bent) throw new RangeError('That evening was only tried on, a minute out. It cannot be walked into.'); let at = 0; while (at < x.log.length && at < from.log.length && x.log[at].k === from.log[at].k && x.log[at].a === from.log[at].a) at++;
    // What was fixed in advance while imagining is, from here on, simply what happened.
    const stops = x.stops.filter(s => s.at <= at).map(s => {
      if (!Object.keys(s.world.changes).length) return s;
      const world = s.world.clone(); world.changes = {}; return { ...s, world };
    });
    const minds = x.world.decisions.filter(d => d.by === 'self' && d.key in x.changes && !x.log.some(c => c.k === d.ask));
    return yield* this.add({
      name, from: { id: x.from, at }, log: x.log.map(copyAnswer), ...opens(from),
      ...(minds.length ? { fixed: Object.fromEntries(minds.map(d => [d.key, x.changes[d.key]])) } : {}),
    }, stops);
  }

  /** Old towns are heavy. Keep the recent ones and the first, and rebuild the rest if anyone asks. */
  private thin() {
    const seen = new Set<unknown>(); let n = 0;
    for (const list of this.stops.values()) for (let i = list.length - 1; i > 0; i--) { const t = list[i].world.town; if (seen.has(t)) continue; seen.add(t); if (++n > KEEP_TOWNS && i < list.length - 2) list.splice(i, 1); }
  }

  // ---- what's been found out
  /** It's in no history, so nothing that's worked out from one can ever depend on it. */
  get found(): readonly Found[] { return this.table; }
  keep(f: Found): void { const now = pocketed(this.table, f); if (JSON.stringify(now) === JSON.stringify(this.table)) return; this.table = now; this.noted++; }

  // ---- putting it away
  save(): GameDoc { return { rules: RULES, content: this.rig.content, seed: this.seed, here: this.here, count: this.count, branches: [...this.branches.values()].map(copyBranch), ...(this.table.length ? { table: this.table.map(f => ({ ...f })) } : {}) }; }
  shelves(): Record<string, PackedStop> {
    const out: Record<string, PackedStop> = {};
    for (const [id, list] of this.stops) { const s = list[list.length - 1]; if (s.at > 0) out[id] = { branch: id, at: s.at, scene: s.scene, said: said(this.seed, this.branches.get(id)!, s.at), sum: s.world.digest(), world: packWorld(s.world) }; }
    return out;
  }
  static *open(rig: Rig, doc: GameDoc, shelves: Record<string, PackedStop> = {}): Generator<Work, Game, void> {
    const g = new Game(rig, doc.seed), first = newWorld(doc.seed, rig.town);
    g.count = Math.max(0, doc.count); g.here = doc.here; g.table = founds(doc.table);
    for (const b of doc.branches) {
      if (b.start && !rig.scenes[b.start.scene]) throw new RangeError('This save opens with a scene that is not here');
      g.branches.set(b.id, copyBranch(b));
      const stops: Stop[] = [dawn(first, b.start)], s = shelves[b.id];
      const replay = s && doc.content !== rig.content && rig.replayOnUpgrade && b.log.slice(0, s.at).some(rig.replayOnUpgrade);
      if (s && !replay && s.at <= b.log.length && s.said === said(doc.seed, b, s.at)) {
        const world = unpackWorld(s.world, rig.town, rig.open);
        // Check the unaltered record by the rules it was lived under.
        if (world.digest(doc.rules) === s.sum) {
          if (doc.content !== rig.content) rig.reviseStory?.(world.story);
          stops.push({ at: s.at, scene: s.scene, tag: tagOf(world, s.scene), world });
        }
      }
      g.stops.set(b.id, stops);
    }
    if (!g.branches.has(g.here)) throw new RangeError('This save does not know where you were');
    yield* g.wake(g.here); return g;
  }
}
export { finish as quickly };
