// The sound of Bellwether.
//
// createSound() is safe anywhere: on a page nobody has touched, in a browser
// with its sound switched off, in a test with no browser at all. Nothing is
// opened until somebody touches something, and everything that was asked for
// in the meantime (a river, a tune) is there when they do.
import { Bandstand, type ThemeOptions } from './bandstand.ts';
import { Bank } from './bank.ts';
import { Desk } from './desk.ts';
import { Foundry } from './foundry.ts';
import { away, space, type Ear, type Space } from './place.ts';
import { Rack } from './rack.ts';
import { Staying, type BedOptions } from './staying.ts';
import { Strikes } from './strikes.ts';
import type { Bed, Cue, CueOptions, Held, Room, Sound, Theme, XYZ } from './types.ts';

export type * from './types.ts';
export { Ambience, around, type Here, type Near } from './ambience.ts';

export interface Setup {
  /** The same evening again: same small variations, same phrases. */
  seed?: number;
  /** A context somebody else made. An offline one is worked out ahead of time with `ahead`. */
  context?: BaseAudioContext;
  /** Do the work on this thread. */
  here?: boolean;
  /** Another way to start the second thread, for a page that has to be all one file: import Foundry from './audio/foundry.worker.ts?worker&inline', and then () => new Foundry(). */
  worker?: () => Worker;
}
export interface Count { nodes: number; most: number; cues: number; beds: number; themes: number; shelf: number; bytes: number; waiting: number; made: number; faults: readonly string[]; state: string }
/** A Sound with its back open, for the bench. */
export interface Workings extends Sound { hush(amount: number, seconds?: number): void; count(): Count; ahead(until: number): void }

/** Everything that needs a context. */
class Rig {
  readonly bank: Bank; readonly desk: Desk; readonly strikes: Strikes; readonly band: Bandstand; readonly foundry: Foundry; readonly ear: Ear; readonly beds = new Set<Staying>();
  private since = 0; private readonly was: number[] = [1e9, 0, 0, 0, 0]; private step = 0;
  constructor(ctx: BaseAudioContext, foundry: Foundry, rack: Rack, ear: Ear, evening: number) { this.foundry = foundry; this.ear = ear; this.bank = new Bank(ctx); this.desk = new Desk(this.bank, foundry); this.strikes = new Strikes(this.bank, this.desk, rack, ear, evening); this.band = new Bandstand(this.bank, this.desk, foundry, ear, evening); this.desk.room(space(ear)); }
  /** Up to twenty-five times a second, however often it is asked. */
  tick(force = false, until = 0): void {
    const now = this.bank.ctx.currentTime; if (!force && now - this.since < 0.04 && now >= this.since) return; this.since = now; const e = this.ear, w = this.was, f = e.facing;
    const moved = Math.abs(e.at[0] - w[0]) + Math.abs(e.at[1] - w[1]) + Math.abs(e.at[2] - w[2]) > 0.05 || Math.abs(f[0] - w[3]) + Math.abs(f[2] - w[4]) > 0.02 || ++this.step % 12 === 0; if (moved) { w[0] = e.at[0]; w[1] = e.at[1]; w[2] = e.at[2]; w[3] = f[0]; w[4] = f[2]; }
    this.strikes.tick(now, moved, until); for (const b of this.beds) { b.tick(now, moved, until); if (b.gone) this.beds.delete(b); } this.band.tick(now, moved, until); this.desk.tick(now);
  }
  get busy(): boolean { return this.strikes.active > 0 || this.beds.size > 0 || this.band.active > 0; }
  close(): void { this.strikes.stop(); for (const b of this.beds) b.end(); this.beds.clear(); this.band.stop(); }
}

/** A bed as the caller holds it. It may have been asked for before there was anything to play it on. */
class Hold implements Held {
  readonly name: Bed; readonly o: BedOptions; bed: Staying | null = null; over = false;
  constructor(name: Bed, o: BedOptions) { this.name = name; this.o = { ...o, at: o.at ? [o.at[0], o.at[1], o.at[2]] : undefined }; }
  set(o: BedOptions, seconds?: number): void { if (this.over) return; if (o.gain !== undefined) this.o.gain = o.gain; if (o.pitch !== undefined) this.o.pitch = o.pitch; if (o.busy !== undefined) this.o.busy = o.busy; if (o.at) this.o.at = [o.at[0], o.at[1], o.at[2]]; this.bed?.set(o, seconds); }
  stop(seconds?: number): void { this.over = true; this.bed?.stop(seconds); }
}

type Maker = new (o?: AudioContextOptions) => AudioContext;
const maker = (): Maker | null => { const g = globalThis as unknown as { AudioContext?: Maker; webkitAudioContext?: Maker }; return g.AudioContext ?? g.webkitAudioContext ?? null; };
/** Whether the browser agrees that somebody has touched the page. Where it will not say, we take the caller's word for it. */
const touched = (): boolean => { const n = typeof navigator === 'undefined' ? undefined : navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }; return n?.userActivation?.hasBeenActive ?? true; };
const TOUCHES = ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'] as const;
const SHUT = 0.008, FADE = 0.09, OPEN = 0.12;

export function createSound(setup: Setup = {}): Workings {
  const Context = maker(), possible = !!setup.context || !!Context, offline = !!setup.context && 'startRendering' in setup.context, evening = (setup.seed ?? Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const ear: Ear = { at: [0, 1.6, 0], facing: [0, 0, -1], room: 'open' }, holds = new Set<Hold>(), tally = new Map<Bed, number>();
  let foundry: Foundry | null = null, rack: Rack | null = null, rig: Rig | null = null, ctx: BaseAudioContext | null = null, live: AudioContext | null = null, dead = !possible, muted = false, resting = false, all = 0.8, music = 0.7, tune: { name: Theme; o: ThemeOptions } | null = null, talk = 0;
  let timer: ReturnType<typeof setTimeout> | null = null, off: ReturnType<typeof setTimeout> | null = null, born = 0, stage: Space = 'open', leaning: { to: Space; since: number } | null = null, listening = false;

  const shop = (): { foundry: Foundry; rack: Rack } => { foundry ??= new Foundry(offline ? 'now' : setup.here ? 'here' : 'away', setup.worker); rack ??= new Rack(foundry); return { foundry, rack }; };
  // Casting starts while the page loads, so that the first thing anybody touches can answer.
  if (possible && !offline) { const early = () => { if (!dead) shop().rack.stock(); }; const g = globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }; if (g.requestIdleCallback) g.requestIdleCallback(early, { timeout: 1500 }); else setTimeout(early, 300); }

  const start = (h: Hold): void => { if (!rig || h.over) return; const n = (tally.get(h.name) ?? 0) + 1; tally.set(h.name, n); h.bed = new Staying(h.name, h.o, { bank: rig.bank, desk: rig.desk, foundry: rig.foundry, ear, seed: `${evening}/${n}` }); rig.beds.add(h.bed); };
  const running = (): boolean => offline || live?.state === 'running';
  const pump = (): void => { timer = null; if (dead || !rig) return; if (running()) rig.tick(); if (!resting && !muted) timer = setTimeout(pump, rig.busy ? 90 : 400); };
  const awake = (): void => { if (timer === null && !offline && rig) timer = setTimeout(pump, 20); };

  /** Make the rig, and put on it whatever is already supposed to be going on. */
  const open = (): boolean => {
    if (rig || dead) return !!rig; const s = shop();
    if (setup.context) { ctx = setup.context; live = offline ? null : setup.context as AudioContext; }
    else { try { live = new Context!({ latencyHint: 'interactive', sampleRate: 48000 }); } catch { try { live = new Context!(); } catch { dead = true; return false; } } ctx = live; }
    stage = space(ear); rig = new Rig(ctx, s.foundry, s.rack, ear, evening); born = Date.now(); rig.desk.volume(all, music); if (talk) rig.desk.hush(talk, 0.1); if (muted || resting) rig.desk.shut(true, 0);
    for (const h of holds) start(h); if (tune) rig.band.play(tune.name, tune.o); if (live) live.onstatechange = () => { if (!dead && live!.state !== 'running' && live!.state !== 'closed' && !muted && !resting) wait(); }; if (!offline) s.rack.stock(); awake(); return true;
  };
  /** Ask the browser to begin, and do not wait for ever. Some of them answer only to a finger. */
  const begin = async (): Promise<boolean> => {
    if (dead || !live) return offline && !!rig; if (muted || resting) return live.state === 'running'; if (off !== null) { clearTimeout(off); off = null; }
    if (live.state !== 'running') { try { await Promise.race([live.resume(), new Promise(r => setTimeout(r, 900))]); } catch { /* not yet */ } }
    if (dead) return false; if (muted || resting) return running(); const ok = running(); if (ok) { done(); rig!.desk.shut(false, OPEN); awake(); } else wait(); return ok;
  };
  const touch = (): void => { if (dead) { done(); return; } if (!touched()) return; if (open()) void begin(); };
  const wait = (): void => { if (listening || typeof window === 'undefined') return; listening = true; for (const t of TOUCHES) window.addEventListener(t, touch, { capture: true, passive: true }); };
  const done = (): void => { if (!listening) return; listening = false; for (const t of TOUCHES) window.removeEventListener(t, touch, { capture: true }); };
  /** Shut the door and then, once nobody can hear, stop the machines. */
  const still = (seconds: number): void => { if (!rig) return; rig.desk.shut(true, seconds); if (timer !== null) { clearTimeout(timer); timer = null; } if (!live) return; if (off !== null) clearTimeout(off); off = setTimeout(() => { off = null; if ((muted || resting) && live && live.state === 'running') { rig?.strikes.stop(); void live.suspend().catch(() => {}); } }, seconds * 1000 + 40); };

  const hit = (cue: Cue, beats: readonly number[], o: CueOptions | undefined, single: boolean): void => {
    if (dead || !rig || muted || resting) return; if (live && live.state !== 'running' && Date.now() - born > 1200) return;
    rig.strikes.strike(cue, beats, o, single); awake();
  };
  if (offline) open();

  return {
    unlock() { if (dead) return Promise.resolve(false); if (!rig && !setup.context && !touched()) { wait(); return Promise.resolve(false); } return open() ? begin() : Promise.resolve(false); },
    get ready() { return !dead && !!rig && running(); },
    play(cue, o) { hit(cue, [0], o, true); },
    rhythm(cue, beats, o) { hit(cue, beats, o, false); },
    bed(name, o = {}) { const h = new Hold(name, o); if (dead) { h.over = true; return h; } for (const x of holds) if (x.over && (!x.bed || x.bed.gone)) holds.delete(x); holds.add(h); start(h); awake(); return h; },
    theme(name, o = {}) { if (dead) return; tune = name ? { name, o: { ...o } } : null; rig?.band.play(name, o); awake(); },
    get beat() { return !dead && rig && !muted && !resting && running() ? rig.band.beat : null; },
    listen(at, facing, room) {
      ear.at = [at[0], at[1], at[2]]; ear.facing = [facing[0], facing[1], facing[2]]; ear.room = room; if (!rig) return;
      // Standing in a doorway is not a reason to change rooms twenty times.
      const to = space(ear); if (to === stage) leaning = null; else if (offline || !running()) { stage = to; rig.desk.room(to); } else { const now = rig.bank.ctx.currentTime; if (leaning?.to !== to) leaning = { to, since: now }; else if (now - leaning.since > 0.15) { stage = to; leaning = null; rig.desk.room(to); } }
      if (running()) rig.tick();
    },
    volume(a, m) { all = a; if (m !== undefined) music = m; rig?.desk.volume(all, music); },
    hush(amount, seconds = 0.4) { talk = amount; rig?.desk.hush(amount, seconds); },
    get muted() { return muted; },
    mute(on) { if (muted === on) return; muted = on; if (on) still(SHUT); else if (!resting) void begin(); },
    rest() { if (resting) return; resting = true; still(FADE); },
    wake() { if (!resting) return; resting = false; if (rig && !muted) void begin(); },
    dispose() { if (dead) return; dead = true; done(); if (timer !== null) clearTimeout(timer); if (off !== null) clearTimeout(off); timer = off = null; rig?.close(); foundry?.close(); holds.clear(); tune = null; if (live) { live.onstatechange = null; if (!setup.context) void live.close().catch(() => {}); } rig = null; },
    count() { const b = rig?.bank; return { nodes: b?.nodes ?? 0, most: b?.most ?? 0, cues: rig?.strikes.active ?? 0, beds: rig?.beds.size ?? 0, themes: rig?.band.active ?? 0, shelf: rack?.kept ?? 0, bytes: rack?.bytes ?? 0, waiting: foundry?.waiting ?? 0, made: foundry?.made ?? 0, faults: foundry?.faults ?? [], state: ctx?.state ?? 'none' }; },
    ahead(until) { rig?.tick(true, until); },
  };
}
/** How far apart two places are, for anybody deciding what can be heard. */
export { away };
export type { ThemeOptions, BedOptions, Room, XYZ };
