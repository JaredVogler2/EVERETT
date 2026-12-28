// Down to the table, into the chart that is on it, along the thread to
// wherever it leads, and back up again. Time goes both ways here. Whatever is
// seen from here has already happened, and happens the same way every time.
import { Vector3 } from 'three';
import { yearOf } from '../core/clock.ts';
import type { Beat, Handle, Pair, Tableau, View } from '../core/scene.ts';
import { look as light } from '../render/look.ts';
import type { Options } from '../render/pieces/index.ts';
import { Thread } from '../render/thread.ts';
import type { Person } from './actors.ts';
import type { Performer, V3 } from './performer.ts';
import { inward } from './ground.ts';
import { clamp, ease, smooth } from './pulse.ts';

type Of<K extends Beat['b']> = Extract<Beat, { b: K }>;
/** What a script says about the table and the thread is not about the town. */
const OWN = new Set(['desk', 'thread', 'memory']);
/** The chart, from as close to it as anybody can get. Cold river. */
const PAPER: V3 = [.47, .445, .37], DEEP: V3 = [.004, .02, .03];
const UP = new Vector3(0, 1, 0);
/** Rooms that are nowhere near where they say they are. */
export const SEALED = new Set(['home', 'room', 'under', 'station']);

export class Between {
  readonly thread = new Thread(); private p: Performer;
  constructor(p: Performer) {
    this.p = p; p.c.stage.scene.add(this.thread.mesh);
    // Small things put down on a thick table, a long way under water.
    this.table.onset = (at, heavy) => p.c.sound.play('peg', { at: [at.x, at.y, at.z], gain: heavy ? .7 : .32, pitch: heavy ? -8 : -3 });
  }
  private get table() { return this.p.c.set.deep.desk; }
  /** Sitting at it. */
  get here(): boolean { return this.p.place === 'under' && this.table.open; }

  /** Whatever a script puts on the table, or ties to something. True if it was one of these. */
  set(piece: string, o: Options): boolean { if (piece === 'desk') { this.table.lay(o); return true; } if (piece === 'thread') { this.tie(o); return true; } return false; }
  private tie(o: Options) {
    if (!o.on || !o.at) { this.thread.cut(); this.table.pin = null; return; } const end = (h: unknown) => { if (!h) return null; const at = new Vector3(), name = String(h); return () => this.p.knot(name, at); }; this.thread.still = !this.p.c.motion(); this.thread.tie(end(o.at)!, end(o.to), end(o.from)); this.thread.leads = String(o.to ?? ''); const flat = this.thread.leads.startsWith('chart:'), out = String(o.from ?? ''), off = !o.to && out.startsWith('chart:'); this.table.pin = flat ? this.p.knot(this.thread.leads, new Vector3()) : null; this.thread.floor = flat ? this.table.pin!.y - .002 : off ? this.p.knot(out, new Vector3()).y - .002 : -Infinity; this.thread.tail = off ? .44 : .24;
  }
  /** After the eyes have been put where they are going to be. */
  update(dt: number) {
    // The table stays in what is left of the picture, whatever shape that is.
    const { eye, stage, set, plate } = this.p.c, box = plate.box, w = stage.renderer.domElement.clientWidth || 1, h = stage.renderer.domElement.clientHeight || 1, wide = box ? box.w < w * .6 : true; eye.aside.x = box && wide ? (box.x + box.w) / 2 : 0; eye.aside.y = ((box && !wide ? box.y + box.h : 0) - (this.p.c.foot?.() ?? 0)) / 2;
    if (this.here) { const r = this.table.room; r.x = box && wide ? 1 - (box.x + box.w) / w : 1; r.y = box && !wide ? 1 - (box.y + box.h) / h : 1; const to = set.where('under.desk'), d = to.body.deck, q = inward(d, to.at.x, to.at.y, to.at.z), k = this.p.c.motion() ? ease(2.6, dt) : 1; eye.feet.x += (q[0] - eye.feet.x) * k; eye.feet.y += (q[1] - eye.feet.y) * k; eye.feet.z += (q[2] - eye.feet.z) * k; }
    this.thread.update(dt, this.p.c.stage.camera, this.p.c.stage.renderer.domElement.clientHeight); }

  // ---- getting about
  async cut(x: Of<'cut'>, setup: Beat[], v: View, gone: () => boolean): Promise<void> {
    const p = this.p, c = p.c, e = c.eye, from = { place: p.place, desk: this.here, t: p.t, at: e.at.clone(), ahead: e.ahead.clone(), you: 0 }, down = x.place === 'under', wet = down && from.place === 'under', moves = c.motion();
    const sets = setup.filter((s): s is Of<'set'> => s.b === 'set'), own = (k: string) => sets.filter(s => s.piece === k).pop()?.opt, along = !down && !v.pair && !x.title && !SEALED.has(from.place) && !SEALED.has(x.place) && Math.abs(x.t - from.t) < 400;
    c.captions.clear(); c.plate.clear(); c.seam.clear(); e.steady = false; const at = from.desk ? this.spot(x) : null;
    if (!along && !wet) { if (at && moves) await this.dive(at, gone); else if (x.title) { if (!c.curtain.wool) await c.curtain.fade(1, .6); } else await p.tint(PAPER, 1, moves ? .42 : .3); } if (gone()) return; if (from.desk && !down) { this.table.open = false; this.thread.cut(); }
    // On wool the title can be read while the rest is still being put where it goes.
    let there = (): void => {}; const read = x.title && !along && c.curtain.wool ? c.curtain.card(x.title, x.sub, 2.4, new Promise<void>(r => { there = r; })) : null; if (read) p.clearWash();
    const here = new Set<number>(); for (const s of setup) if (s.b === 'be' && s.mark) here.add(s.who);
    if (x.fresh) c.set.forget(); c.set.asOf(x.t); await Promise.all([c.set.scene(x.place, yearOf(x.t), [...(x.fresh ?? []).map(([p, o]) => ({ piece: p, opt: o })), ...sets].filter(s => !OWN.has(s.piece)).map((s): [string, Options] => [s.piece, s.opt])), c.actors.ready([...here], x.place === 'kitchen' && own('kitchen')?.soup === true)]); if (gone()) return;
    for (const s of setup) if (s.b === 'ride') c.set.trips[s.id] = { leaves: s.leaves, arrives: s.arrives, from: s.from };
    const memory = own('memory')?.on ? 1 : 0; if (along) void p.remember(memory > 0, 1.2); else light.uMemory.value = memory; p.enter(x.who, x.place, v.scene); if (down) { this.table.open = true; const d = own('desk'); if (d) this.table.lay(d); p.signs(v); }
    if (!along) { p.t = x.t; c.actors.only(here); } p.limit = down ? x.t : x.t + .85; for (const s of setup) if (s.b !== 'ride' && s.b !== 'set') { if (gone()) return; await p.beat(s, gone); }
    if (along) { c.things.reseat(); await p.fly(x, from, gone); if (gone()) return; c.actors.only(here); p.t = x.t; p.limit = x.t + .85; }
    else { c.set.update(0, x.t, 0, e.at, e.ahead); e.settle(c.set.where(x.mark), x.stance ?? 'stand', x.look ? p.sight(x.look) : undefined); }
    c.things.reseat(); p.lastMark = x.mark; const t = own('thread'); if (t) this.tie(t); void c.set.soon(x.place); if (x.look) e.attend(() => p.sight(x.look!), { force: true });
    if (along) return; if (read) { there(); await read; return; } if (x.title) { p.clearWash(); await c.curtain.card(x.title, x.sub, 2.2); return; }
    if (wet) await this.kneel(from.at, from.ahead, gone); else if (down) await this.leaveChart(this.paper(from.at), gone); else await this.open(gone, v.pair ? .55 : 1.1);
  }
  /** Where on the chart a scene is, before anybody has gone there. */
  private spot(x: Of<'cut'>): Vector3 { const n = this.thread.leads; if (n.startsWith('chart:')) return this.p.knot(n, new Vector3()); return this.paper(this.p.c.set.where(x.mark).at); }
  private paper(at: Vector3): Vector3 { return this.table.chart(at.x, at.z, new Vector3()); }
  /** Down through the paper, at the very place. */
  private async dive(at: Vector3, gone: () => boolean) {
    const p = this.p, e = p.c.eye, a = e.at.clone(), back = a.clone().sub(at).setY(0).normalize(), by = (up: number, off: number) => at.clone().addScaledVector(UP, up).addScaledVector(back, off); p.c.sound.play('page', { gain: .5, at: [at.x, at.y, at.z] });
    await e.fly([a, by(.52, .5), by(.17, .1), by(.055, .012)], [a.clone().addScaledVector(e.ahead, 1.6), at, at, at.clone().addScaledVector(back, -.02)], 1.75, k => { if (!gone()) p.setWash(PAPER, smooth(clamp((k - .56) / .4, 0, 1))); }, false); if (!gone()) p.setWash(PAPER, 1);
  }
  /** Off the table for good, down through the chart, at somewhere that has no name. */
  async under(at: Vector3, gone: () => boolean): Promise<void> { if (this.p.c.motion()) await this.dive(this.paper(at), gone); else await this.p.tint(PAPER, 1, .4); if (gone()) return; this.p.c.eye.land(); this.table.open = false; this.thread.cut(); this.p.c.plate.clear(); this.p.c.seam.clear(); }
  /** The other way: the picture goes flat, and turns out to be a small part of a chart. */
  private async leaveChart(at: Vector3, gone: () => boolean) {
    const p = this.p, e = p.c.eye; p.setWash(PAPER, 1); if (!p.c.motion()) { await p.tint(PAPER, 0, .5); return; } const to = e.at.clone(), back = to.clone().sub(at).setY(0).normalize(), by = (up: number, off: number) => at.clone().addScaledVector(UP, up).addScaledVector(back, off), end = to.clone().addScaledVector(e.ahead, 1.6);
    await e.fly([by(.06, .012), by(.2, .14), by(.55, .6), to], [at, at, at.clone().lerp(end, .6), end], 1.9, k => { if (!gone()) p.setWash(PAPER, 1 - smooth(clamp(k / .42, 0, 1))); }); if (!gone()) p.clearWash();
  }
  /** Down from where the lines are to where the table is. */
  private async kneel(a: Vector3, ahead: Vector3, gone: () => boolean) {
    const p = this.p, e = p.c.eye, to = e.at.clone(), end = to.clone().addScaledVector(e.ahead, 1.5); if (!p.c.motion()) { await p.tint(DEEP, 1, .35); await p.tint(DEEP, 0, .6); return; } p.c.sound.play('undertow', { gain: .35 });
    await e.fly([a, a.clone().lerp(to, .3).add(new Vector3(0, -.2, -.35)), a.clone().lerp(to, .72).add(new Vector3(0, .32, .3)), to], [a.clone().addScaledVector(ahead, 6), end.clone().add(new Vector3(0, 1.1, -1.2)), end, end], 3.1); void gone;
  }
  /** Out of the paper and into the place. */
  private async open(gone: () => boolean, s: number) {
    const p = this.p, e = p.c.eye; p.setWash(PAPER, 1); if (!p.c.motion()) { await p.tint(PAPER, 0, .5); return; } const to = e.at.clone(), f = e.ahead.clone().setY(0).normalize(), end = to.clone().addScaledVector(e.ahead, 6);
    await e.fly([to.clone().addScaledVector(f, -.75).addScaledVector(UP, .24), to.clone().addScaledVector(f, -.3).addScaledVector(UP, .07), to], [end, end, end], s + .5, k => { if (!gone()) p.setWash(PAPER, 1 - smooth(clamp(k * 1.35, 0, 1))); }); if (!gone()) p.clearWash();
  }

  // ---- two histories
  private shown: { v: View; pair: Pair } | null = null;
  /** What happened is on the picture already. Keep that picture, and put the other way it could have gone behind it. */
  async compare(v: View, gone: () => boolean): Promise<void> {
    const p = this.p, c = p.c, e = c.eye, q = v.pair!; this.shown = { v, pair: q }; e.steady = true; p.t = p.limit = q.t; e.leave(); await this.drawn(gone); if (gone()) return; const yaw = e.yaw, pitch = e.pitch;
    c.stage.render(); c.seam.hold(c.stage.renderer.domElement); await p.stand_(q.stage, q.t, 'bench', gone); if (gone()) return; e.leave(); e.yaw = yaw; e.pitch = pitch; p.t = p.limit = q.t; await this.drawn(gone); if (!gone()) await c.seam.show(q);
  }
  /** A normal cut lets the next street arrive while the eye settles. A
   * frozen picture cannot fill in missing houses later. Finish the same
   * scenery on both sides, including when a rotation retakes the first. */
  private async drawn(gone: () => boolean) {
    const p = this.p;
    await p.c.set.soon(p.place);
    for (let i = 0; i < 4 && !gone(); i++) await new Promise(r => requestAnimationFrame(r));
    if (!gone()) await p.c.pulse.wait(.28, false);
  }
  /** The window has changed shape, so the picture of what happened has to be taken again. */
  async again(gone: () => boolean): Promise<void> {
    const s = this.shown, p = this.p, c = p.c, e = c.eye; if (!s || !c.seam.on) return; const w = c.set.where(s.v.stage.you.mark), look = s.v.stage.you.look; await p.stand_(s.v.stage, s.pair.t, 'bench', gone); if (gone()) return; e.settle(w, s.v.stage.you.stance, look ? p.point(look) : undefined); const yaw = e.yaw, pitch = e.pitch; await this.drawn(gone); if (gone() || !c.seam.on) return;
    c.stage.render(); c.seam.refit(c.stage.renderer.domElement); await p.stand_(s.pair.stage, s.pair.t, 'bench', gone); if (gone()) return; e.leave(); e.yaw = yaw; e.pitch = pitch; p.t = p.limit = s.pair.t;
  }

  // ---- getting up
  /** Up from the table, to wherever that leaves you. */
  async surface(v: View, people: Record<number, Person>, found: Pair | null, gone: () => boolean): Promise<void> {
    const p = this.p, c = p.c, e = c.eye; c.actors.people = { ...c.actors.people, ...people }; c.captions.hold(false); c.captions.clear(); c.plate.clear(); c.seam.clear(); this.thread.cut(); this.shown = null; e.steady = false;
    if (found) { await this.glimpse(found, gone); if (gone()) return; }
    if (v.stage.place === 'under' && p.place === 'under') {
      const a = e.at.clone(), ahead = e.ahead.clone(); this.table.open = false; p.enter(0, 'under', v.scene); p.signs(v); p.t = v.t; p.limit = v.t + .85; e.settle(c.set.where(v.stage.you.mark), 'stand', c.set.deep.where('under.ahead')); p.lastMark = v.stage.you.mark; const to = e.at.clone(); c.sound.play('undertow', { gain: .4, pitch: 3 });
      if (!c.motion()) { await p.tint(DEEP, 1, .35); await p.tint(DEEP, 0, .6); } else await e.fly([a, a.clone().lerp(to, .35).add(new Vector3(0, .5, .3)), to], [a.clone().addScaledVector(ahead, 1.5), to.clone().add(new Vector3(0, .3, -5)), to.clone().add(new Vector3(0, .4, -12))], 2.9); return;
    }
    this.table.open = false; if (v.stage.place === 'under') { await p.sink(1.5); if (gone()) return; } else await c.curtain.fade(1, .8); if (gone()) return; if (v.stage.place !== 'under') light.uFade.value = 1; await p.stand_(v.stage, v.t, v.scene, gone); if (gone()) return; p.signs(v); p.limit = v.t + .85;
    e.settle(c.set.where(v.stage.you.mark), v.stage.you.stance, v.stage.place === 'under' ? c.set.deep.where('under.ahead') : v.stage.you.look ? p.point(v.stage.you.look) : undefined); p.lastMark = v.stage.you.mark; c.sound.theme((v.stage.music?.theme ?? null) as never, { voices: v.stage.music?.voices });
    if (v.stage.place === 'under') { p.setWash(DEEP, 1); void c.curtain.fade(0, .01); await p.arrive(gone); } else { p.clearWash(); await c.curtain.fade(0, .9); }
  }
  /** The other way it could have gone, with nobody standing in front of it and nothing left to decide. */
  private async glimpse(q: Pair, gone: () => boolean) {
    const p = this.p, c = p.c, e = c.eye, s: Tableau = q.stage; if (this.here) { if (c.motion()) await this.dive(this.paper(c.set.where(s.you.mark).at), gone); else await p.tint(PAPER, 1, .4); } else await p.tint(PAPER, 1, .5); if (gone()) return; this.table.open = false;
    await p.stand_(s, q.t, 'bench', gone); if (gone()) return; light.uMemory.value = 0; e.settle(c.set.where(s.you.mark), s.you.stance, s.you.look ? p.point(s.you.look) : undefined); await this.open(gone, 1.4); if (!gone()) await c.pulse.wait(3.6);
  }
}
export type { Handle };
