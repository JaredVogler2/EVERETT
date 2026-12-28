// A scene is a script that talks to whoever is playing. It is written as a
// generator: it stages what this person can perceive, stops when there is
// something to decide, and goes on from the answer. Because the only input is
// the list of answers, any scene can be replayed exactly, run without a screen,
// or run again with one answer changed.
import type { Pid } from './cast.ts';
import { principal } from './cast.ts';
import type { World } from './world.ts';

/** An anchor or mark in the town, or `p:12` for a person, or `me`. */
export type Handle = string;
export type Gesture = 'pull' | 'hold' | 'give' | 'keep' | 'lean' | 'listen' | 'look' | 'talk' | 'walk' | 'turn' | 'write' | 'wind' | 'knock' | 'wait' | 'read' | 'take' | 'put' | 'steer' | 'crank' | 'signal' | 'tune' | 'peg' | 'light' | 'carry' | 'sit' | 'leave' | 'drum' | 'answer' | 'count';
export type Stance = 'stand' | 'lean' | 'sit' | 'perch' | 'kneel' | 'crouch' | 'lie' | 'drive' | 'helm';
export type Weather = 'fair' | 'haze' | 'rain' | 'storm' | 'fog';

/** One thing the person you are could do now. */
export interface Act {
  id: string;
  /** What you would call it yourself. */
  say: string;
  /** Same act in a tight space, only when its target is in sight. */
  brief?: string;
  /** The object or person it belongs to. */
  on?: Handle;
  how?: Gesture;
  /** Whole minutes it uses up. */
  cost?: number;
  /** Something you already know that bears on it. Never something you could not know. */
  aside?: string;
  /** A commitment. Asked for twice: once to take hold, once to mean it. */
  weigh?: boolean;
  /** You could simply walk there instead. */
  walk?: boolean;
  /** Cannot be done, and why, as far as this person can tell. */
  off?: string;
  /** Played with the hands: the answer comes back with it. */
  play?: 'bell' | 'knock' | 'tune' | 'pegs' | 'drum' | 'left' | 'steer' | 'crank' | 'lift' | 'doors' | 'write';
  /** Settings for the thing being played. */
  with?: Record<string, number | string | number[] | string[]>;
  /** Which way of paying attention this comes from. It is only on offer to somebody who carries it. */
  habit?: string;
  /** Not something this person does: a door the player opens in the game itself. Never enters a history. */
  meta?: 'fork' | 'bench' | 'loom' | 'histories' | 'keepsakes' | 'pause';
}
/** An answer. `w` is how long they took over it, in tenths of a second. It is remembered but never decides anything. `s` marks an answer the person gave by themselves, with nobody playing them. */
export interface Reply { a: string; p?: unknown; w?: number; s?: 1 }

/** How the words arrive. */
export type Via = 'far' | 'radio' | 'phone' | 'page' | 'wall' | 'low';
/**
 * A line on the plate that comes up when somebody asks how a thing came about.
 * What kind of knowing it is matters as much as what it says: something that
 * happened, something a person thought, or the way a thing works.
 */
export interface Row { k: 'ask' | 'keep' | 'record' | 'belief' | 'rule' | 'had' | 'hadnt' | 'changed' | 'gain' | 'loss' | 'took' | 'same' | 'guess' | 'proof'; text: string; t?: number; /** A heading of its own: which of two histories it is about. */ head?: string }
/** The same minute from the same spot in another history, and what there is to say about each. */
export interface Pair { k: Row['k']; t: number; stage: Tableau; was: string; now: string; names: [string, string] }
/**
 * One thing that happens. `see` is for people who are reading and for screen
 * readers: whatever it says must also be staged. `think` is the person's own
 * words and is shown to everybody, so it is rationed.
 */
export type Beat =
  // The first of a story carries whatever it has said about the scenery so far. What the last one said was about another day.
  | { b: 'cut'; place: string; who: Pid; t: number; mark: Handle; look?: Handle; title?: string; sub?: string; stance?: Stance; on?: string; fresh?: [string, Record<string, string | number | boolean>][] }
  | { b: 'say'; who: Pid; text: string; to?: Pid; how?: string; via?: Via; as?: string }
  | { b: 'see'; text: string; at?: Handle }
  | { b: 'think'; text: string }
  | { b: 'hear'; cue: string; text?: string; at?: Handle; beats?: number[]; gain?: number; force?: number }
  | { b: 'go'; who: Pid; to: Handle; gait?: 'stroll' | 'walk' | 'hurry' | 'run' | 'carry' | 'shuffle'; text?: string; meanwhile?: boolean | 'together'; watch?: boolean }
  | { b: 'do'; who: Pid; act: string; at?: Handle; text?: string; loop?: boolean; hand?: 'L' | 'R'; s?: number }
  | { b: 'be'; who: Pid; mark?: Handle; stance?: Stance; gaze?: Handle | null; mood?: [number, number]; out?: boolean }
  | { b: 'me'; mark?: Handle; look?: Handle; stance?: Stance; act?: Gesture; at?: Handle; s?: number; gait?: 'run' }
  | { b: 'thing'; id: string; at: Handle | null; state?: string | number; text?: string }
  | { b: 'ride'; id: string; leaves: number; arrives: number; from: 'west' | 'east' | 'road' | 'north' | 'south' }
  | { b: 'set'; piece: string; opt: Record<string, string | number | boolean> }
  | { b: 'clock'; t: number }
  | { b: 'sky'; weather: Weather }
  | { b: 'rest'; s: number; minimum?: number }
  | { b: 'card'; title: string; sub?: string }
  | { b: 'music'; theme: string | null; voices?: number }
  | { b: 'fade'; to: 'black' | 'under' | 'clear'; s: number }
  | { b: 'note'; rows: Row[] };

export interface Placed { mark: Handle; stance?: Stance; act?: string; at?: Handle; gaze?: Handle | null; mood?: [number, number] }
/** Where everything has got to. Enough to open the curtain in the middle of a scene. */
export interface Tableau {
  place: string; on?: string; t: number; weather: Weather;
  you: { pid: Pid; mark: Handle; look?: Handle; stance: Stance };
  cast: Record<string, Placed>;
  things: Record<string, { at: Handle | null; state?: string | number }>;
  rides: Record<string, { leaves: number; arrives: number; from: string }>;
  sets: Record<string, Record<string, string | number | boolean>>;
  music?: { theme: string; voices?: number };
  note?: Row[];
}
export interface View {
  scene: string;
  /** Which question this is. Stable across replays. */
  key: string;
  who: Pid; t: number;
  beats: Beat[];
  stage: Tableau;
  acts: Act[];
  /** The scene has nothing more to ask. */
  over?: boolean;
  /** Two histories at once. */
  pair?: Pair;
}

/** A commitment somebody made, with what they could see and what else they could have done. */
export interface Decision {
  /** Names the decision itself. How often somebody looked around first does not change it. */
  key: string;
  /** The exact question in the log that settled it. */
  ask: string;
  scene: string; who: Pid; t: number;
  chosen: string;
  options: { id: string; say: string; off?: string }[];
  /** What this person had to go on. */
  knew: string[];
  /** Which kinds of fact it can reach. Used to decide what to try first, never to skip a legal try. */
  touches: string[];
  by: 'you' | 'habit' | 'self';
}
export interface AskOptions {
  /** What this person does if left to themselves. */
  self: string | (() => string);
  who?: Pid;
  knew?: string[];
  touches?: string[];
}
export interface Ask { k: 'ask'; key: string; /** The decision this question would settle. */ settles: string; acts: Act[]; who: Pid; self: string }
/** Bound the work between opportunities to pause or cancel a replay.
 * A single wake-up can update a whole workplace or neighbourhood. */
export const TOWN_BATCH = 64;
export interface Work { k: 'work'; done: number; of: number; /** What is being gone through, when it’s worth saying. */ say?: string }
/** Part of a scene, split off, that still gets to ask things. */
export type Part<T = void> = Generator<Ask | Work, T, Reply | undefined>;
export type Script = (s: Scene) => Generator<Ask | Work, void, Reply | undefined>;

/** A departure nobody has decided on yet. */
export const NEVER = 1e9;
const clean = <T extends object>(o: T): T => { for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k]; return o; };

export class Scene {
  readonly id: string;
  /** Unique to this visit, for scenes that can happen more than once. */
  readonly tag: string;
  readonly world: World;
  beats: Beat[] = [];
  stage: Tableau;
  /** Set by whoever is running the scene: a changed answer, a remembered one, or nothing. */
  steer: ((ask: Ask) => Reply | undefined) | null = null;
  private seen = new Map<string, number>();
  private made = new Map<string, number>();

  constructor(id: string, world: World, visit = 1) {
    this.id = id; this.tag = visit > 1 ? `${id}~${visit}` : id; this.world = world;
    this.stage = { place: '', t: world.t, weather: 'fair', you: { pid: 0, mark: '', stance: 'stand' }, cast: {}, things: {}, rides: {}, sets: {} };
  }
  get t() { return this.world.t; }
  get you(): Pid { return this.stage.you.pid; }
  name(pid: Pid): string { return principal(pid)?.first ?? this.world.town.person(pid)?.first ?? 'somebody'; }
  push(b: Beat): this { this.beats.push(clean(b)); return this; }

  // ---- staging
  /** Open on a new place, in a body. */
  cut(place: string, who: Pid, mark: Handle, o: { t?: number; look?: Handle; title?: string; sub?: string; stance?: Stance; weather?: Weather; keep?: boolean; on?: string } = {}): this {
    if (o.t !== undefined) this.world.t = o.t;
    const old = this.stage;
    this.stage = { place, t: this.world.t, weather: o.weather ?? old.weather, you: { pid: who, mark, look: o.look, stance: o.stance ?? 'stand' }, cast: o.keep ? old.cast : {}, things: o.keep ? old.things : {}, rides: old.rides, sets: old.sets, ...(o.on ? { on: o.on } : {}), ...(old.music ? { music: old.music } : {}) };
    // The first of a scene always says what the sky is doing, or it would still be raining from somebody else's day.
    if (!old.place || (o.weather && o.weather !== old.weather)) this.push({ b: 'sky', weather: this.stage.weather });
    this.push({ b: 'cut', place, who, t: this.world.t, mark, look: o.look, title: o.title, sub: o.sub, stance: o.stance, on: o.on, ...(old.place ? {} : { fresh: Object.entries(old.sets) as [string, Record<string, string | number | boolean>][] }) });
    // Whoever and whatever is still here is said again, so that a cut never depends on what came before it.
    if (o.keep) { for (const [pid, p] of Object.entries(this.stage.cast)) if (Number(pid) !== who) { this.push({ b: 'be', who: Number(pid), mark: p.mark, stance: p.stance, gaze: p.gaze, mood: p.mood }); if (p.act) this.push({ b: 'do', who: Number(pid), act: p.act, at: p.at, loop: true }); } for (const [id, x] of Object.entries(this.stage.things)) this.push({ b: 'thing', id, at: x.at, state: x.state }); }
    return this;
  }
  put(who: Pid, mark: Handle, o: Omit<Placed, 'mark'> = {}): this {
    this.stage.cast[who] = clean({ mark, ...o });
    this.push({ b: 'be', who, mark, stance: o.stance, gaze: o.gaze, mood: o.mood });
    if (o.act) this.push({ b: 'do', who, act: o.act, at: o.at, loop: true });
    return this;
  }
  out(who: Pid): this { delete this.stage.cast[who]; return this.push({ b: 'be', who, out: true }); }
  say(who: Pid, text: string, o: { to?: Pid; how?: string; via?: Via; as?: string } = {}): this { return this.push({ b: 'say', who, text, ...o }); }
  see(text: string, at?: Handle): this { return this.push({ b: 'see', text, at }); }
  think(text: string): this { return this.push({ b: 'think', text }); }
  hear(cue: string, text?: string, o: { at?: Handle; beats?: number[]; gain?: number; force?: number } = {}): this { return this.push({ b: 'hear', cue, text, ...o }); }
  /** 'together' starts on the same clock beat as me, and waits for both of us. */
  go(who: Pid, to: Handle, o: { gait?: 'stroll' | 'walk' | 'hurry' | 'run' | 'carry' | 'shuffle'; text?: string; meanwhile?: boolean | 'together'; stance?: Stance; gaze?: Handle; watch?: boolean } = {}): this {
    const p = this.stage.cast[who] ?? { mark: to }; this.stage.cast[who] = clean({ mark: to, stance: o.stance, gaze: o.gaze, mood: p.mood });
    this.push({ b: 'go', who, to, gait: o.gait, text: o.text, meanwhile: o.meanwhile, ...(o.watch ? { watch: true } : {}) });
    if (o.stance || o.gaze) this.push({ b: 'be', who, stance: o.stance, gaze: o.gaze });
    return this;
  }
  does(who: Pid, act: string, o: { at?: Handle; text?: string; loop?: boolean; hand?: 'L' | 'R'; s?: number } = {}): this {
    const p = this.stage.cast[who]; if (p) { if (o.loop) { p.act = act; if (o.at) p.at = o.at; } else { delete p.act; delete p.at; } }
    return this.push({ b: 'do', who, act, ...o });
  }
  looks(who: Pid, at: Handle | null): this { const p = this.stage.cast[who]; if (p) p.gaze = at; return this.push({ b: 'be', who, gaze: at }); }
  feels(who: Pid, ease: number, joy: number): this { const p = this.stage.cast[who]; if (p) p.mood = [ease, joy]; return this.push({ b: 'be', who, mood: [ease, joy] }); }
  me(o: { mark?: Handle; look?: Handle; stance?: Stance; act?: Gesture; at?: Handle; s?: number; /** All of the way is shown, however long it is. */ gait?: 'run' }): this {
    // Nobody walks across a room sitting down.
    if (o.mark && o.mark !== this.stage.you.mark) { this.stage.you.mark = o.mark; this.stage.you.stance = 'stand'; } if (o.look) this.stage.you.look = o.look; if (o.stance) this.stage.you.stance = o.stance;
    return this.push({ b: 'me', ...o });
  }
  thing(id: string, at: Handle | null, state?: string | number, text?: string): this { this.stage.things[id] = clean({ at, state }); return this.push({ b: 'thing', id, at, state, text }); }
  ride(id: string, leaves: number, arrives: number, from: 'west' | 'east' | 'road' | 'north' | 'south'): this { this.stage.rides[id] = { leaves, arrives, from }; return this.push({ b: 'ride', id, leaves, arrives, from }); }
  /** Tied up on one side until somebody says otherwise. */
  moor(id: string, side: 'west' | 'east' | 'road'): this { return this.ride(id, NEVER, NEVER + 9, side); }
  set(piece: string, opt: Record<string, string | number | boolean>): this { this.stage.sets[piece] = { ...this.stage.sets[piece], ...opt }; return this.push({ b: 'set', piece, opt }); }
  sky(weather: Weather): this { this.stage.weather = weather; return this.push({ b: 'sky', weather }); }
  /** A minimum can leave room for someone to get out of our way even in a hurry. */
  rest(s: number, minimum = 0): this { return this.push(minimum > 0 ? { b: 'rest', s, minimum: Math.min(s, minimum) } : { b: 'rest', s }); }
  card(title: string, sub?: string): this { return this.push({ b: 'card', title, sub }); }
  music(theme: string | null, voices?: number): this { if (theme) this.stage.music = clean({ theme, voices }); else delete this.stage.music; return this.push({ b: 'music', theme, voices }); }
  fade(to: 'black' | 'under' | 'clear', s = 1): this { return this.push({ b: 'fade', to, s }); }
  /** Stays up until something else is said there, or the place changes. */
  note(rows: Row[]): this { if (rows.length) this.stage.note = rows; else delete this.stage.note; return this.push({ b: 'note', rows }); }
  /** Minutes go by. */
  pass(minutes: number): this { return minutes > 0 ? this.until(this.world.t + minutes) : this; }
  until(t: number): this { if (t > this.world.t) { this.world.t = t; this.stage.t = t; this.push({ b: 'clock', t }); } return this; }

  // ---- asking
  /** Stop and wait for an answer. Costs are paid before the script goes on. */
  *ask(name: string, acts: Act[], o: AskOptions): Generator<Ask, Reply, Reply | undefined> {
    const n = this.seen.get(name) ?? 0; this.seen.set(name, n + 1);
    const key = `${this.tag}/${name}${n ? '#' + n : ''}`, who = o.who ?? this.you;
    const free = acts.filter(a => !a.off && !a.meta); if (!free.length) throw new Error('Nothing can be done at ' + key);
    let self = typeof o.self === 'function' ? o.self() : o.self;
    if (!free.some(a => a.id === self)) self = free[0].id;
    const m = this.made.get(name) ?? 0, settles = `${this.tag}/${name}${m ? '~' + (m + 1) : ''}`;
    const ask: Ask = { k: 'ask', key, settles, acts: acts.map(a => clean({ ...a })), who, self };
    let by: Decision['by'] = 'you';
    let r = this.steer?.(ask);
    if (r && !free.some(a => a.id === r!.a)) r = undefined;                         // that answer no longer exists here
    if (!r) { if (this.steer) { r = { a: self }; by = 'self'; } else r = yield ask; }
    if (!r || !free.some(a => a.id === r!.a)) throw new RangeError(`"${r?.a}" is not something ${this.name(who)} can do at ${key}`);
    const act = free.find(a => a.id === r!.a)!; if (r.s) by = 'self';
    if (by === 'you') this.world.story.trace.push({ key, a: act.id, t: this.world.t, waited: r.w ?? 0 });
    if (act.weigh) this.made.set(name, m + 1);
    if (act.weigh) this.world.decisions.push({ key: settles, ask: key, scene: this.tag, who, t: this.world.t, chosen: act.id, options: acts.filter(a => a.weigh).map(a => clean({ id: a.id, say: a.say, off: a.off })), knew: o.knew ?? [], touches: o.touches ?? [], by });
    if (act.cost) this.pass(act.cost);
    return r;
  }
  /** Somebody else makes up their mind. Not shown, but it can be asked about later and it can be changed. A name with a scene in it is one that scene would have settled, had anybody been playing them. */
  mind(name: string, who: Pid, options: { id: string; say: string; off?: string }[], self: () => string, o: { knew?: string[]; touches?: string[]; /** When, if this is only being told now. */ t?: number } = {}): string {
    const key = name.includes('/') ? name : `${this.tag}/${name}`, free = options.filter(x => !x.off), changed = this.world.changes[key];
    let pick = changed !== undefined && free.some(x => x.id === changed) ? changed : self(); if (!free.some(x => x.id === pick)) pick = free[0].id;
    this.world.decisions.push({ key, ask: key, scene: this.tag, who, t: o.t ?? this.world.t, chosen: pick, options: options.map(x => clean({ ...x })), knew: o.knew ?? [], touches: o.touches ?? [], by: 'self' });
    return pick;
  }
  /** Let the town live until t. Yields so that a long stretch can be watched, or called off. */
  *live(to: number): Generator<Work, void, Reply | undefined> {
    const from = this.world.town.now;
    while (!this.world.town.advance(to, TOWN_BATCH)) yield { k: 'work', done: this.world.town.now - from, of: to - from };
    this.world.t = Math.max(this.world.t, to); this.stage.t = this.world.t;
  }
}
