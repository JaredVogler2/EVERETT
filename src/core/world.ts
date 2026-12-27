// Everything that is true, and separately, everything the story has to keep
// hold of. The town is shared between copies until somebody changes it.
import type { Pid } from './cast.ts';
import { START } from './clock.ts';
import { Digest } from './dice.ts';
import type { SpotId } from './places.ts';
import type { Decision } from './scene.ts';
import type { Because, Census, Chosen, Fabric, Frame, History, Led, PersonView, PlaceView, Sailing, Belief, Stood, TownApi, TownCommand, TownEvent, TownEventKind, TownReply, Whereabouts } from './town/types.ts';
import type { EveningChoices, EveningFacts } from './evening.ts';

export const RULES = '11';

/** A thing that keeps its identity while it goes from hand to hand. */
export interface Keepsake { id: string; name: string; holder: Pid | SpotId; trail: { t: number; to: Pid | SpotId; from: Pid | SpotId; how: string }[]; note?: string }
/** A way of paying attention, learned by doing something once. */
export interface Habit { id: string; learned: { t: number; who: Pid; from: string; branchKey: string }; tried: number; /** How often there was something there. */ found?: number; cost: number }
export interface Life { who: Pid; from: number; to?: number; end?: 'died' | 'left' | 'stayed'; scenes: string[]; deeds: string[] }
/** What the player did with their attention, beat by beat, so that they can be recognised later. */
export interface Trace { key: string; a: string; t: number; /** tenths of a second they took */ waited: number }

export interface Story {
  next: string;
  /** Arguments for the next scene. Plain data. */
  arg: Record<string, unknown>;
  lives: Life[];
  choices: Partial<EveningChoices>;
  evening: Omit<EveningFacts, 'record'> | null;
  /** The player's own ring, as gaps between strikes in hundredths of a second. */
  bell: number[];
  /** And how they answered the wall. */
  answer: number[];
  trace: Trace[];
  keepsakes: Record<string, Keepsake>;
  habits: Habit[]; active: string[];
  flags: Record<string, number | string | boolean>;
  /** Every scene that has begun, in order. */
  seen: string[];
}
export interface World {
  readonly seed: number;
  t: number;
  town: TownApi;
  story: Story;
  decisions: Decision[];
  /** Answers fixed in advance, by question. Empty in an ordinary life. */
  changes: Record<string, string>;
  clone(): World;
  digest(rules?: string): string;
}

/** Copy on write. Ten branches can point at one unchanged town. */
class TownBox implements TownApi {
  private inner: TownApi | null;
  private make: () => TownApi;
  private own: boolean;
  /** Whether anything has ever happened in it. Being looked at is not something that happens to a town. */
  lived: boolean;
  constructor(make: () => TownApi, inner: TownApi | null = null, own = true, lived = inner !== null) { this.make = make; this.inner = inner; this.own = own; this.lived = lived; }
  private get read() { return this.inner ??= (this.own = true, this.make()); }
  private get write() { this.lived = true; const r = this.read; if (!this.own) { this.inner = r.clone(); this.own = true; } return this.inner!; }
  /** Both copies stop owning the shared one. */
  share(): TownBox { if (this.inner) this.own = false; return new TownBox(this.make, this.inner, false, this.lived); }
  get built() { return this.inner !== null; }
  get raw(): TownApi { return this.read; }
  get seed() { return this.read.seed; }
  get now() { return this.inner ? this.inner.now : START; }
  advance(to: number, steps?: number) { return to < this.now || to === this.now && !this.due ? true : (this.due = !this.write.advance(to, steps), !this.due); }
  /** Stopped half way through a minute, with some of it still to come. */
  private due = false;
  clone(): TownApi { return this.share(); }
  person(id: Pid): PersonView | undefined { return this.read.person(id); }
  living() { return this.read.living(); }
  whereabouts(id: Pid, t: number): Whereabouts { return this.read.whereabouts(id, t); }
  present(spot: SpotId, t: number, limit?: number) { return this.read.present(spot, t, limit); }
  events(q?: { since?: number; until?: number; who?: Pid; kinds?: TownEventKind[]; limit?: number }): TownEvent[] { return this.read.events(q); }
  event(id: number) { return this.read.event(id); }
  beliefs(id: Pid): Belief[] { return this.read.beliefs(id); }
  sailings(): Sailing[] { return this.read.sailings(); }
  tell(c: TownCommand): TownReply { return this.write.tell(c); }
  census(): Census { return this.read.census(); }
  digest() { return this.read.digest(); }
  pack(): object { return this.read.pack(); }
  fact(id: number) { return this.read.fact?.(id); }
  promise(id: number) { return this.read.promise?.(id); }
  applications(q?: { who?: Pid; since?: number; limit?: number }) { return this.read.applications?.(q) ?? []; }
  homes(q?: { vacant?: boolean }) { return this.read.homes?.(q) ?? []; }
  day(id: Pid, t: number) { return this.read.day?.(id, t) ?? []; }
  plate(id: Pid) { return this.read.plate?.(id); }
  // What the walls remember (town/fabric.ts), and why anything is the way it is (town/trace.ts).
  fabric(t?: number): Fabric { return this.read.fabric!(t); }
  place(id: string, t?: number): PlaceView | undefined { return this.read.place?.(id, t); }
  street(spot: SpotId, t?: number, most?: number): PlaceView[] { return this.read.street?.(spot, t, most) ?? []; }
  because(what: number | string, o?: { to?: string; most?: number; t?: number }): Because { return this.read.because!(what, o); }
  led(from: number | string, most?: number): Led | undefined { return this.read.led?.(from, most); }
  history(id: string, o?: { since?: number; until?: number; most?: number }): History | undefined { return this.read.history?.(id, o); }
  reel(id: string, o?: { from?: number; to?: number; step?: number; most?: number; pages?: number }): Frame[] { return this.read.reel?.(id, o) ?? []; }
  chosen(): Chosen[] { return this.read.chosen?.() ?? []; }
  stood(who: Pid, t?: number): Stood | undefined { return this.read.stood?.(who, t); }
  lot(who: Pid): number { return this.read.lot?.(who) ?? 0; }
  whose(lot: number): Pid | 0 { return this.read.whose?.(lot) ?? 0; }
}

export const newStory = (): Story => ({ next: 'nell', arg: {}, lives: [], choices: {}, evening: null, bell: [], answer: [], trace: [], keepsakes: {}, habits: [], active: [], flags: {}, seen: [] });

class TheWorld implements World {
  readonly seed: number; t: number; story: Story; decisions: Decision[]; changes: Record<string, string>;
  private box: TownBox;
  constructor(seed: number, box: TownBox, t = START, story = newStory(), decisions: Decision[] = [], changes: Record<string, string> = {}) { this.seed = seed; this.box = box; this.t = t; this.story = story; this.decisions = decisions; this.changes = changes; }
  get town(): TownApi { return this.box; }
  get townBuilt() { return this.box.lived; }
  clone(): World { return new TheWorld(this.seed, this.box.share(), this.t, structuredClone(this.story), this.decisions.slice(), { ...this.changes }); }
  /** Rules and history only. Real elapsed time and hesitation do not count as the world. `rules` is for one that was put away under older ones. */
  digest(rules: string = RULES): string {
    const { trace, ...story } = this.story;
    const d = new Digest().text(rules).int(this.seed).int(this.t).data(story).data(trace.map(x => [x.key, x.a, x.t])).data(this.decisions.map(x => [x.key, x.chosen, x.t, x.who]));
    if (this.box.lived) d.text(this.box.digest());
    return d.done();
  }
}
export const newWorld = (seed: number, make: (seed: number) => TownApi): World => new TheWorld(seed, new TownBox(() => make(seed)));
export interface PackedWorld { seed: number; t: number; story: Story; decisions: Decision[]; town: object | null }
export const packWorld = (w: World): PackedWorld => ({ seed: w.seed, t: w.t, story: structuredClone(w.story), decisions: structuredClone(w.decisions), town: (w as TheWorld).townBuilt ? w.town.pack() : null });
export const unpackWorld = (p: PackedWorld, make: (seed: number) => TownApi, open: (packed: object) => TownApi): World => new TheWorld(p.seed, p.town ? new TownBox(() => make(p.seed), open(p.town), true) : new TownBox(() => make(p.seed)), p.t, structuredClone(p.story), structuredClone(p.decisions));

/** Pass something on. The record of whose hands it has been in never shortens. */
export function hand(w: World, id: string, to: Pid | SpotId, how: string, name?: string): Keepsake {
  const k = w.story.keepsakes[id] ??= { id, name: name ?? id, holder: to, trail: [] };
  if (k.trail.length === 0 || k.holder !== to) { k.trail.push({ t: w.t, from: k.holder, to, how }); k.holder = to; }
  if (name) k.name = name;
  return k;
}
