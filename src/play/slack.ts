// A loose end. Now and then there is a red thread on something, and it comes
// away if anybody pulls it. Whether there is one is for the town's own record
// to say: it is looked for while nobody is doing anything, by living all of it
// again with one thing the other way, and that is put down the moment somebody
// does something. Most of the time there is nothing, and nothing is said.
import { Vector3, type PerspectiveCamera } from 'three';
import type { Act } from '../core/scene.ts';
import { START } from '../core/clock.ts';
import { Thread } from '../render/thread.ts';
import type { Frame, Request, Slack } from './host.ts';
import { knotOf, LOOSE } from './shots.ts';

export type Asker = (r: Extract<Request, { k: 'loose' }>) => { answer: Promise<Slack | null>; stop: () => void };
/** Nothing has had time to come of anything before this. */
const SOONEST = START + 300 * 1440;
/** Whose, where and which day. For as long as none of that changes, one answer will do. */
const keyOf = (f: Frame): string => `${f.here}|${f.view.scene}|${f.view.stage.place}|${Math.floor(f.view.t / 1440)}`;

export class LooseEnd {
  private ask: Asker; /** How often it has been said what it is. */ private told = 0; private key = ''; private asked = false; private halt: (() => void) | null = null; private found: Slack | null = null; private worn = false; private thread: Thread | null = null;
  /** Where it hangs. */ readonly at = new Vector3(); /** What can be done about it, if there is one. */ act: Act | null = null;
  constructor(ask: Asker) { this.ask = ask; }
  /** Something to hang in the picture. Nobody needs one who is reading. */
  hang(): Thread { const t = this.thread = new Thread(); t.tail = 1.5; t.ply = 1.9; return t; }
  /** Somebody is doing something. */
  stop(): void { this.halt?.(); this.halt = null; }
  /** Another place, another day, or another town. */
  clear(): void { this.stop(); this.key = ''; this.asked = false; this.found = null; this.worn = false; this.put(null); }
  /** Not while there is something else going on. */
  hide(): void { this.put(null); }
  /** It has been pulled, so nobody has to be told what it is. */
  pulled(): void { this.worn = true; this.told = 3; this.hide(); }
  get fresh(): boolean { return !this.worn && this.told < 3; }
  /** Still the same scene as when it was looked for. */
  same(f: Frame): boolean { return !f.desk && keyOf(f) === this.key; }
  private put(a: Act | null): void { this.act = a; if (!this.thread) return; if (!a) { this.thread.cut(); this.thread.mesh.visible = false; return; } this.thread.tie(() => this.at, null, null); }
  /** Is there one anywhere near? `far` is how far off a place is, or nothing if it cannot be seen from here. */
  async seek(f: Frame, far: (at: Vector3) => number | null, wait: () => Promise<boolean>): Promise<Act | null> {
    if (f.desk || f.view.t < SOONEST) { if (!f.desk) this.clear(); return null; } const key = keyOf(f); if (key !== this.key) { this.clear(); this.key = key; }
    if (!this.asked) {
      const l = (LOOSE[f.view.stage.place] ?? []).map(p => ({ p, d: far(new Vector3(...knotOf(p))) })).filter((x): x is { p: string; d: number } => x.d !== null).sort((a, b) => a.d - b.d).slice(0, 5).map(x => x.p); if (!l.length || !await wait() || this.key !== key) return null;
      const job = this.ask({ k: 'loose', places: l }); this.halt = job.stop; this.asked = true; try { this.found = await job.answer; } catch { if (this.key === key) this.asked = false; return null; } finally { if (this.halt === job.stop) this.halt = null; } if (this.key !== key) return null;
    }
    if (!this.found) return null; this.at.set(...knotOf(this.found.place, this.found.spot)); this.put({ id: 'loom', say: 'Pull the thread', on: 'loom.at', how: 'pull', meta: 'loom', with: { place: this.found.place } }); this.told++; return this.act;
  }
  update(dt: number, camera: PerspectiveCamera, height: number, still: boolean): void { const t = this.thread; if (!t || !this.act) return; t.still = still; t.update(dt, camera, height); }
}
