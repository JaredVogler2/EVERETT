// Whoever a line of the record is about, near the place it happened, at the age
// they were. They come up to it, stand there while it is being read, and go;
// and when the years run the other way they do all of that backward, with their
// feet where they were. Where somebody is follows from how far along the track
// is. Nothing about them has to be remembered.
import { Vector3 } from 'three';
import type { Known } from './host.ts';
import type { Leaf } from './pages.ts';
import type { MakeFigure, Person, Sculptor } from './actors.ts';
import type { Doing, Figure, Gait } from '../render/people/types.ts';
import { clamp, smooth } from './pulse.ts';
import type { TownSet } from './set.ts';
import type { Shot } from './shots.ts';
import { leaving, type Stop, type Track } from './track.ts';

export interface WalkersCrew { set: TownSet; make: MakeFigure; sculpt: Sculptor | null; /** What one of them looks like. */ who: (pid: number, k: Known) => Person; still: () => boolean }
interface Walker { key: string; fig: Figure | null; /** Which line of the record, and which of the people in it. */ stop: number; n: number; before: Vector3[]; after: Vector3[]; stand: Vector3; face: number; gait: Gait; /** 0 standing there, 1 on the way to it, 2 on the way from it. */ part: 0 | 1 | 2; long: number; late: number; /** Seconds since anybody saw them. */ idle: number; solid: number; low: boolean; /** What they do with themselves while they stand there. */ doing: string }
const hash = (a: number, b: number): number => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
const DOWN = /^(closed|letgo|quit|left|shut|died|late|missed|nobody|works)$/;

export class Walkers {
  private c: WalkersCrew; private all = new Map<string, Walker>(); private making = 0; /** At most so many to a line. */ most = 6; private track: Track | null = null; private v = new Vector3();
  constructor(c: WalkersCrew) { this.c = c; }
  /** Somebody else's story. */
  begin(t: Track): void { this.clear(); this.track = t; }
  clear(): void { for (const w of this.all.values()) this.drop(w); this.all.clear(); this.track = null; }
  private drop(w: Walker): void { if (!w.fig) return; const hide = this.c.set.stage.water.hide, i = hide.indexOf(w.fig.root); if (i >= 0) hide.splice(i, 1); w.fig.root.removeFromParent(); w.fig.dispose(); w.fig = null; }
  private y(x: number, z: number, near: number): number { return this.c.set.ground.floor(x, z, near + .6, 1.6)?.y ?? near; }
  private route(a: readonly number[], b: readonly number[]): Vector3[] { const l = this.c.set.ground.way([a[0], a[1], a[2]], [b[0], b[1], b[2]], 6000), end = l[l.length - 1]; return (Math.hypot(end[0] - b[0], end[2] - b[2]) > 2.5 ? [a, b] : l).map(p => new Vector3(p[0], p[1], p[2])); }

  /** Two people stand half toward each other and half toward whoever is watching. One alone stands three-quarters on, with the thing itself at their shoulder. */
  private facing(at: readonly [number, number], other: readonly [number, number] | null, shot: Shot, n: number): number {
    const eye = shot.wide[0], unit = (x: number, z: number): [number, number] => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }, cam = unit(eye[0] - at[0], eye[2] - at[1]), to = other ? unit(other[0] - at[0], other[1] - at[1]) : unit(shot.door[0] - at[0], shot.door[2] - at[1]), k = other ? 1.15 : .62;
    let x = cam[0] + to[0] * k, z = cam[1] + to[1] * k; if (Math.hypot(x, z) < .3) { const s = n % 2 ? 1 : -1; x = cam[0] - cam[1] * s; z = cam[1] + cam[0] * s; } return Math.atan2(x, z);
  }
  /** Where the last few steps begin, for somebody to end up facing that way. Nothing if there is no room for it. */
  private comeIn(at: readonly number[], want: number): { at: [number, number, number]; face: number } | null {
    const g = this.c.set.ground, near = at[1] + .3; for (const by of [0, .3, -.3, .6, -.6, .9, -.9]) for (const d of [1.3, 1, .75]) { const face = want + by, sx = Math.sin(face) * d, sz = Math.cos(face) * d, y = g.open(at[0] - sx, at[2] - sz, near); if (y !== null && g.open(at[0] - sx * .6, at[2] - sz * .6, near) !== null && g.open(at[0] - sx * .3, at[2] - sz * .3, near) !== null) return { at: [at[0] - sx, y, at[2] - sz], face }; } return null;
  }
  private cast(i: number, s: Stop): Walker[] {
    const l = s.leaf; if (!l?.folk.length) return []; const shot = s.shot, out: Walker[] = [];
    for (let n = 0; n < Math.min(this.most, l.folk.length, shot.stands.length); n++) {
      const f = l.folk[n], key = `${i}:${f.pid}`, old = this.all.get(key); if (old) { out.push(old); continue; }
      const spots = s.walls?.works && (s.walls.works.u ?? 'used') === 'used' && shot.within || shot.stands, [x, z] = spots[n], near = shot.door[1], y = this.y(x, z, near), fan = (n - 1.5) * .55, door = [shot.door[0], this.y(shot.door[0], shot.door[2] + fan * .5, near), shot.door[2] + fan * .5], off = [shot.off[0] + fan * .4, this.y(shot.off[0] + fan * .4, shot.off[2] + fan, near), shot.off[2] + fan], here = [x, y, z], goes = leaving(l), missed = l.kind === 'missed';
      const from = goes || missed ? door : off, to = goes ? off : door, count = Math.min(this.most, l.folk.length, shot.stands.length), other = (n ^ 1) < count ? spots[n ^ 1] : null, set = this.comeIn(here, this.facing([x, z], other, shot, n)), before = set ? [...this.route(from, set.at), new Vector3(x, y, z)] : this.route(from, here), after = this.route(here, to), p = before[before.length - 2] ?? before[0], face = set ? set.face : Math.atan2(x - p.x, z - p.z);
      const w: Walker = { key, fig: null, stop: i, n, before, after, stand: new Vector3(x, y, z), face, gait: missed || l.kind === 'late' ? 'run' : DOWN.test(l.kind) ? 'stroll' : 'walk', part: 0, long: 0, late: hash(f.pid, n) * .3, idle: 0, solid: 0, low: DOWN.test(l.kind), doing: (count < 2 ? DOWN.test(l.kind) ? ['fold'] : ['hips'] : DOWN.test(l.kind) ? ['talk', 'fold', 'listen', 'hips', 'fold', 'idle'] : ['talk', 'listen', 'hips', 'talk', 'listen', 'fold'])[n % 6] }; this.all.set(key, w); out.push(w); this.shape(w, l, n);
    } return out;
  }
  private shape(w: Walker, l: Leaf, n: number): void {
    const q = this.c.who(l.folk[n].pid, l.folk[n]), o = { look: q.look, age: q.age, seed: q.seed, pron: q.pron, detail: 'near' as const }; this.making++;
    void (this.c.sculpt ? this.c.sculpt(o) : Promise.resolve(null)).then(made => {
      if (this.all.get(w.key) !== w) return; const fig = w.fig = this.c.make(o, made ?? undefined), ground = this.c.set.ground; this.c.set.land.group.add(fig.root); fig.groundAt = (x, z, near) => ground.floor(x, z, near)?.y ?? near; fig.root.visible = false; fig.mood(w.low ? { ease: -.45, joy: -.55, tired: .3 } : { ease: .35, joy: .45 }); this.c.set.stage.water.hide.push(fig.root); this.stand(w);
    }).catch(() => {}).then(() => { this.making--; });
  }
  get waiting(): number { return this.making; }
  /** Make whoever comes next, so that they are ready when it is their turn. */
  ahead(i: number): void { const t = this.track, s = t?.stops[i]; if (s && this.making < 3) this.cast(i, s); }

  private stand(w: Walker): void { const f = w.fig!; f.along?.(null); f.place(w.stand, w.face, 'stand'); w.part = 0; f.act(w.doing as Doing, w.doing === 'idle' ? {} : { loop: true }); }
  /** s: −1 not here yet, 0 there, 1 gone. */
  private at(w: Walker, s: number, shot: Shot, dt: number): void {
    const f = w.fig; w.idle = 0; if (!f) return; const q = clamp((Math.abs(s) - w.late * (s ? 1 : 0)) / (1 - .3), 0, 1), part = q < .002 ? 0 : s < 0 ? 1 : 2;
    if (part !== w.part) { if (part === 0) this.stand(w); else { const way = part === 1 ? w.before : w.after; if (!w.part) f.act('idle'); f.place(way[0], part === 1 && way.length > 1 ? Math.atan2(way[1].x - way[0].x, way[1].z - way[0].z) : w.face, 'stand'); w.long = f.walk(way, w.gait); w.part = part; } }
    if (part) f.along?.(part === 1 ? w.long * (1 - q) : w.long * q);
    // The last thing somebody does before they go is look back at it.
    if (!part) { const pair = [...this.all.values()].filter(o => o.stop === w.stop && o.fig && o !== w && Math.abs(o.n - w.n) === 1 && (o.n >> 1) === (w.n >> 1))[0]; f.gaze(pair ? pair.fig!.point('eyes', this.v) : this.v.set(shot.door[0], shot.door[1] + 2.4, shot.door[2])); } else f.gaze(null);
    w.solid = Math.min(1, w.solid + dt / .35); const g = Math.max(smooth(clamp((q - .62) / .34, 0, 1)), 1 - w.solid); f.root.visible = g < .985; f.ghost?.(g); if (f.root.visible) f.update(this.c.still() ? Math.min(dt, .02) : dt);
  }
  /** Everybody where they are when it is this far along. */
  update(p: number, dt: number): void {
    const t = this.track; if (!t) return; const { i, u, run } = t.at(p), here = new Set<Walker>(), put = (k: number, s: number): void => { const stop = t.stops[k]; if (!stop) return; for (const w of this.cast(k, stop)) { here.add(w); this.at(w, s, stop.shot, dt); } };
    const back = t.way === 'back'; put(i, back ? -u : u); if (u > 0 && i < t.end) put(i + 1, back ? 1 - run : run - 1);
    for (const w of this.all.values()) if (!here.has(w)) { w.idle += dt; w.solid = 0; if (w.fig) w.fig.root.visible = false; if (w.idle > 9 && Math.abs(w.stop - p) > 3) { this.drop(w); this.all.delete(w.key); } }
  }
  /** Where the eyes are of whoever is standing nearest, if anybody is. */
  get count(): number { let n = 0; for (const w of this.all.values()) if (w.fig?.root.visible) n++; return n; }
}
