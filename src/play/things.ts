// The small objects that change hands. Each keeps one identity wherever it
// goes: a palm, a pocket, a shelf, somebody else's coat.
import { Box3, Color, Group, Matrix4, Mesh, Object3D, Quaternion, Vector3, type BufferGeometry, type ShaderMaterial } from 'three';
import type { Look } from '../core/cast.ts';
import type { Handle } from '../core/scene.ts';
import type { Options } from '../render/pieces/index.ts';
import type { OwnHands } from '../render/people/types.ts';
import { standing } from '../render/leaves.ts';
import { heronCamTurn, heronKeyTurn, heronPose, PECK, RIGS } from '../render/props/rigs.ts';
import { staged } from '../render/props/staged.ts';
import type { PlacedLight } from '../render/lamps.ts';
import type { Pulse } from './pulse.ts';
import { inward } from './ground.ts';
import type { Actors } from './actors.ts';
import { clamp } from './pulse.ts';
import type { Shop } from './shopfront.ts';
import type { TownSet } from './set.ts';
import { Plan } from './plan.ts';
import { Ripples } from './ripples.ts';

type State = string | number | undefined;
/** How it's carried. What it looks like is the prop shop's business. */
interface Kind {
  hand?: 'L' | 'R'; /** Worth holding up to look at. */ near?: boolean; tilt?: [number, number, number];
  /** Too big for a hand. It stands by the person: a mark, or how far off to their right, up and in front. */
  beside?: string | [number, number, number];
  /** Where your hands go, in its own meters, if there’s a good deal more of it than that. Nobody carries a thing by the middle of its mast. */
  by?: [number[], number[]];
}
const LOOK: Kind = { near: true }, LEFT: Kind = { hand: 'L' }, BOTH: Kind = { near: true, hand: 'L' };
const KINDS: Record<string, Kind> = {
  robot: { by: [[-.152, -.2, -.1], [.148, .33, .1]] },
  pie: LEFT, sandwich: LEFT, book: LEFT, parcel: LEFT, shopping: LEFT, lantern: LEFT, tin: LEFT, flour: LEFT, coat: LEFT,
  sock: LOOK, heron: LOOK, sketchbook: LOOK, key: LOOK, letter: LOOK, postcard: LOOK, note: LOOK, paper: LOOK, envelope: LOOK, sheet: LOOK, drawing: LOOK, chart: LOOK, nameTape: LOOK, hammer: LOOK, token: { near: true, tilt: [.5, 0, 0] },
  work: BOTH, workOrder: BOTH, hands: BOTH, handsBook: BOTH, notebook: BOTH, ledger: BOTH,
  tuba: { beside: 'ferry.tuba' }, clarinet: LEFT, case: { beside: [.42, 0, .1] }, drum: { beside: [0, 0, .55] }, chair: { beside: [.5, 0, .2] }, box: { beside: [0, .9, .42] },
};
/** On wet sand. Whatever hung on their shoulder has been opened by then. */
const BARE = (l: Look): Look => ({ ...l, feet: 'barefoot', feetC: l.skin, bag: undefined });
/** Things a person puts on instead of carrying, and what they look like in them. With `bare` and their number they have taken their shoes off. */
const WORN: Readonly<Record<string, (l: Look) => Look>> = { ...Object.fromEntries([12, 20, 22, 26, 30, 38].map(i => ['bare' + i, BARE])), unslung: l => ({ ...l, bag: undefined }), coat: l => ({ ...l, top: 'jacket', topC: 0x5e4b3b, underC: l.topC }), hat: l => ({ ...l, hat: 'beanie', hatC: 0xb9862e }) };
const LAMPS = /^(lantern|lamp)\d*$/, FLAME = new Color(0xffcf9a);
interface Joint { name: string; axis: [number, number, number]; obj: Object3D }
interface Thing { id: string; kind: Kind; at: Handle | null; state: State; obj: Group; parts: Map<string, Object3D>; joints: Joint[]; key: string; page: boolean; order: number; owned: Set<BufferGeometry>; /** In somebody's hand, too far off to be worth the detail: 1 for some of it, 2 for most. */ over?: 0 | 1 | 2; /** Who is playing it. */ lap?: number }
/** Any rhythm he hasn't got a cam for: down on the beat, up again as far as there's time for. */
export function pecking(s: number, beats: readonly number[]): number {
  let last = -9, next = 99; for (const b of beats) if (b <= s) last = b; else { next = b; break; }
  const down = clamp((s - next + .13) / .13, 0, 1), up = clamp((s - last) / .22, 0, 1); return PECK * Math.max(down * down, 1 - up * up * (3 - 2 * up));
}

/** Socket to the pin, butt to the ceiling. */
const PINNED = new Matrix4().makeBasis(new Vector3(0, -1, 0), new Vector3(0, 0, -1), new Vector3(1, 0, 0));
/** What goes out with what. Lights out is the lamp by the bed, the one over the table and the one she sews by. The one over the sink stays on. */
const SWITCHES: Readonly<Record<string, readonly string[]>> = { lamp: ['wrenLamp', 'wrenTable'], yardLamp: ['officeLamp'] };
/** The coin is released a few centimetres above an open palm. Interpolate
 * in the receiving grip's frame so a rolling deck carries it too. */
export function landToken(token: Object3D, release: Matrix4, pulse: Pulse): Promise<void> {
  const grip = token.parent;
  if (!grip) return Promise.resolve();
  grip.updateWorldMatrix(true, false);
  const start = new Matrix4().copy(grip.matrixWorld).invert().multiply(release);
  const offset = new Vector3().setFromMatrixPosition(start);
  // A cut, missing model or interrupted reach is not a throw.
  if (offset.length() > .14) return Promise.resolve();
  const turn = new Quaternion().setFromRotationMatrix(start), flat = new Quaternion();
  const seconds = Math.sqrt(2 * Math.max(.015, offset.length()) / 9.81);
  return pulse.tween(seconds, k => {
    if (token.parent !== grip) return;
    token.position.copy(offset).multiplyScalar(1 - k * k);
    token.quaternion.slerpQuaternions(turn, flat, k);
  });
}

export class Things {
  private all = new Map<string, Thing>(); private set: TownSet; private shop: Shop; private actors: Actors; private paint: ShaderMaterial; hands: OwnHands | null = null;
  /** What is in the player's own hands: thing id by hand. */
  readonly mine: { L: string | null; R: string | null } = { L: null, R: null };
  /** Lamps and windows that can be put out. The town owns the bulbs. */
  readonly lit: Record<string, number>;
  constructor(set: TownSet, shop: Shop, actors: Actors) { this.set = set; this.lit = set.lit; this.shop = shop; this.actors = actors; this.paint = set.paint; }
  get(id: string): Object3D | null { return this.all.get(id)?.obj ?? null; }
  part(id: string, name: string): Object3D | undefined { return this.all.get(id)?.parts.get(name); }
  carrier(id: string): Handle | null {
    const t = this.all.get(id);
    return t?.state === 'palm' && t.obj.parent ? t.at : null;
  }
  state(id: string): State { return this.all.get(id)?.state; }

  async put(id: string, at: Handle | null, state?: State, release?: { pose: Matrix4; pulse: Pulse }): Promise<void> {
    if (id === 'board') { if (at && typeof state === 'string') { this.plan ??= new Plan(this.shop, this.set); await this.plan.show(state); } return; }
    if (id === 'lamp' || id === 'yardLamp') { for (const k of SWITCHES[id]) { if (state !== 'blink') this.set.rest[k] = state === 'off' ? 0 : 1; delete this.lit[k]; } this.switched.add(id); if (id === 'yardLamp') await this.set.watched(); return; }
    let t = this.all.get(id); if (!t) { t = { id, kind: KINDS[id] ?? {}, at: null, state: undefined, obj: new Group(), parts: new Map(), joints: [], key: '', page: false, order: 0, owned: new Set() }; this.all.set(id, t); }
    const order = ++t.order;
    t.at = at; t.state = state; if (id in WORN) this.dress(t); const want = staged(id, at, id === 'hammer' && state === 'on' ? undefined : state); if (!want) { this.seat(t); return; }
    const over = t.over = this.across(t), lap = this.player(t), less: Options = over === 2 ? { far: 1 } : over ? { mid: 1 } : {}, rig = (lap || !over) && RIGS[want.piece] && !/^phone/.test(want.piece) ? RIGS[id === 'heron' && state === 'old' ? 'heronOld' : want.piece] : undefined, opt: Options = over ? { ...want.opt, ...less } : rig ? { ...want.opt, whole: 0 } : want.opt, key = want.piece + JSON.stringify(opt);
    if (t.key !== key) {
      const [cut, ...limbs] = await Promise.all([this.shop.cut(want.piece, opt, true), ...(rig?.parts ?? []).map(p => this.shop.cut(p.piece, lap ? less : state === undefined ? {} : { state }, true))]);
      if (t.order !== order || this.all.get(id) !== t) return;
      this.release(t); t.key = key; t.page = !!want.opt.down && !want.opt.turn;
      if (cut) {
        const by = t.kind.by, mesh = (g: typeof cut, held?: Box3) => {
          const m = standing(g, this.paint);
          m.traverse(o => {
            if (!(o instanceof Mesh)) return;
            t.owned.add(o.geometry);
            if (held) o.geometry.boundingBox = held;
          });
          m.castShadow = m.receiveShadow = true; return m;
        };
        t.obj.add(mesh(cut, by && new Box3(new Vector3(...by[0]), new Vector3(...by[1])))); const pins = (g: typeof cut, to: Object3D) => { for (const [k, v] of Object.entries(g.anchors)) { const o = new Object3D(); if (lap) o.name = k; o.position.set(...v); to.add(o); if (to === t.obj) t.parts.set(k, o); } }; pins(cut, t.obj);
        // Laid down, everything has moved by as much as the place you'd hold it.
        const g = want.opt.down ? cut.anchors.grip ?? [0, 0, 0] : [0, 0, 0]; limbs.forEach((l, i) => { const p = rig!.parts[i]; if (!l) return; const o = new Object3D(); o.position.set(p.at[0] + g[0], p.at[1] + g[1], p.at[2] + g[2]); o.add(mesh(l, by && new Box3())); /* what you play it with is in your hands, and not on it */ if (lap) pins(l, o); else t.obj.add(o); t.joints.push({ name: p.name, axis: p.axis as [number, number, number], obj: o }); });
      }
    }
    this.seat(t);
    if (release && id === 'token' && at?.startsWith('p:')) {
      // Seat the grip and apply its starting offset in one step. A draw
      // between the two would show the landing before the release.
      this.actors.cast.get(Number(at.slice(2)))?.fig.update(0);
      return landToken(t.obj, release.pose, release.pulse);
    }
  }
  /** The brushes can be in two hands and the glass can have borrowed the
   * ripples. Only the geometry made for this particular prop belongs to it. */
  private release(t: Thing) {
    for (const j of t.joints) j.obj.removeFromParent();
    for (const g of t.owned) g.dispose();
    t.owned.clear(); t.obj.clear(); t.parts.clear(); t.joints.length = 0;
  }
  /** Who has what on. If it is the player, it is their sleeves that change. */
  private on = new Map<string, number>();
  private dress(t: Thing, off = false) {
    const a = this.actors, who = off || !t.at || t.state !== 'worn' ? 0 : t.at === 'me' ? a.you : Number(/^p:(\d+)$/.exec(t.at)?.[1] ?? 0), was = this.on.get(t.id) ?? 0; if (who === was) return; if (who) this.on.set(t.id, who); else this.on.delete(t.id);
    for (const pid of [was, who]) if (pid) { void a.wear(pid, t.id, pid === who ? WORN[t.id] : null).then(anew => { if (anew) this.reseat(); }); const p = a.people[pid]; if (p && pid === a.you) this.hands?.dress(p.look, p.age, p.seed); }
  }
  /** Whose lap or mouth it's at. Yours never: you've got the drum. */
  private player(t: Thing): number { const p = t.state === 'played' ? /^p:(\d+)$/.exec(t.at ?? '') : null, n = Number(p?.[1] ?? 0); return n === this.actors.you ? 0 : n; }
  private drumBase = 0; private rocking = 0;
  private seat(t: Thing) {
    if (t.lap && t.lap !== this.player(t)) { const f = this.actors.cast.get(t.lap)?.fig; f?.hold('R', null); if (t.id === 'case') f?.hold('L', null); t.lap = 0; }
    for (const h of ['L', 'R'] as const) if (this.mine[h] === t.id) { this.mine[h] = null; this.hands?.hold(h, null); }
    t.obj.removeFromParent(); t.obj.position.set(0, 0, 0); t.obj.rotation.set(0, 0, 0); t.obj.visible = true; const at = t.at; if (!at) return;
    if (at === 'me' || at === `p:${this.actors.you}`) {
      if (t.state === 'pocket' || t.state === 'worn' || t.state === 'off' && t.id in WORN) return; if (Array.isArray(t.kind.beside)) { const e = this.actors.me(), [r, u, f] = t.kind.beside, s = Math.sin(e.yaw), c = Math.cos(e.yaw); e.body.group.add(t.obj); t.obj.position.set(e.feet.x - c * r + s * f, e.feet.y + u, e.feet.z + s * r + c * f); t.obj.rotation.y = e.yaw; return; }
      const h = t.kind.hand ?? 'R'; this.mine[h] = t.id; this.show(t, h, t.kind.near ?? false); return;
    }
    const pid = /^p:(\d+)$/.exec(at); if (pid) {
      const a = this.actors.cast.get(Number(pid[1])); if (!a || t.state === 'pocket' || t.id in WORN) return; const b = t.kind.beside;
      if (t.id === 'timetable' && t.state === 'teeth') { a.fig.bite(t.obj); return; }
      if (this.player(t)) { if (!t.obj.children.length) return; t.lap = Number(pid[1]); a.fig.hold('R', t.obj); for (const j of t.joints) a.fig.hold(j.name === 'brushL' ? 'L' : 'R', j.obj); return; }
      if (typeof b === 'string') { const w = this.set.where(b), l = inward(w.body.deck, w.at.x, w.at.y, w.at.z); w.body.group.add(t.obj); t.obj.position.set(...l); return; }
      if (b) { a.fig.root.add(t.obj); t.obj.position.set(-b[0], b[1], b[2]); return; }
      if (t.id === 'token') a.fig.hold(a.fig.offeredHand ?? 'R', t.obj, 'palm');
      else a.fig.hold(t.kind.hand ?? 'R', t.obj);
      return;
    }
    // On the pin, with its handle in the air. Turned, it goes round the pin and not round itself.
    if (t.id === 'hammer' && t.state === 'on') { const w = this.set.where('hall.pin'); w.body.group.add(t.obj); t.obj.position.set(...inward(w.body.deck, w.at.x, w.at.y, w.at.z)); t.obj.quaternion.setFromRotationMatrix(PINNED); for (const o of t.obj.children) if (o instanceof Mesh) o.position.set(-.17, .044, 0); return; }
    const w = this.set.top(at); w.body.group.add(t.obj); t.obj.position.set(...inward(w.body.deck, w.at.x, w.at.y, w.at.z)); t.obj.rotation.y = w.face - w.body.deck.ry;
    if (at === 'spit.drum') this.drumBase = t.obj.position.y;
    // A place on a table has no front. Whoever sits down at it does.
    if (!w.stand && t.page) { const e = this.actors.me(), l = t.obj.position, dx = e.feet.x - l.x, dz = e.feet.z - l.z; if (e.body === w.body && Math.hypot(dx, dz) < 3.2) t.obj.rotation.y = Math.atan2(dx, dz); }
  }
  /** Held up to be looked at, and then out of the way of whoever is talking. */
  private show(t: Thing, h: 'L' | 'R', near: boolean) { this.hands?.hold(h, t.obj, { near, tilt: t.kind.tilt }); if (near) { const at = t.at, state = t.state, mine = ++this.shown; void this.later(3.6).then(() => { if (mine === this.shown && t.at === at && t.state === state && this.mine[h] === t.id) this.hands?.hold(h, t.obj, { near: false, tilt: t.kind.tilt }); }); } }
  private shown = 0; /** Waits on the story's clock. */ later: (s: number) => Promise<void> = () => new Promise(() => {});
  /** Look at it again. */
  raise(h: 'L' | 'R') { const id = this.mine[h], t = id ? this.all.get(id) : undefined; if (t) this.show(t, h, true); }
  /** Someone has just appeared: give them back what they were carrying. */
  reseat() { for (const t of this.all.values()) { const who = this.on.get(t.id); if (who && who !== this.actors.you && !this.actors.cast.has(who)) this.dress(t, true); if (t.at) this.seat(t); } }
  private switched = new Set<string>();
  clear(keep: Set<string> = new Set()) { for (const id of this.switched) if (!keep.has(id)) { for (const k of SWITCHES[id]) { delete this.set.rest[k]; delete this.lit[k]; } this.switched.delete(id); } for (const [id, t] of [...this.all]) if (!keep.has(id)) { t.at = null; if (id in WORN) this.dress(t); this.seat(t); this.release(t); this.all.delete(id); } }
  /** Nobody can count the spoons from over there. What is being played is looked at longer, and has a size between. */
  private across(t: Thing): 0 | 1 | 2 { const p = /^p:(\d+)$/.exec(t.at ?? ''), a = p && Number(p[1]) !== this.actors.you ? this.actors.cast.get(Number(p[1])) : undefined; if (!a) return 0; const e = this.actors.me(), f = a.fig.root.getWorldPosition(this.away), m = this.there.copy(e.feet).applyMatrix4(e.body.group.matrixWorld); const d = f.distanceTo(m), was = t.over ?? 0; return d > (was > 1 ? 13 : 14) ? 2 : d > (was ? 4.6 : 5.2) && this.player(t) ? 1 : 0; }
  private away = new Vector3(); private there = new Vector3(); private since = 0;
  point(id: string, out = new Vector3()): Vector3 | null { const t = this.all.get(id); if (!t || !t.obj.parent) return null; t.obj.updateWorldMatrix(true, false); return t.obj.getWorldPosition(out); }

  /** Lanterns are only any use if they light something. */
  lamps(out: PlacedLight[]) { for (const t of this.all.values()) if (t.state === 'lit' && t.at && t.obj.parent && LAMPS.test(t.id)) { const p = this.point(t.id)!; out.push({ x: p.x, y: p.y + .1, z: p.z, r: 6, p: .52, c: FLAME, name: t.id }); } }

  // ---- clockwork
  /** The strips on the planning board. */
  plan: Plan | null = null;
  /** What a wrong note does to a glass of water: how much, and how many times a second it changes its mind. */
  water: { a: number; hz: number } | null = null; private rings: Ripples | null = null;
  private spring: { id: string; beats: number[]; s: number; own: boolean } | null = null;
  /** The bird is let go. Seconds of each strike, from now. Says whether there was a bird there to do it. */
  peck(at: Handle | undefined, beats: readonly number[]): boolean {
    for (const t of this.all.values()) if (t.id === 'heron' && t.joints.length && t.at && t.state !== 'pocket' && (t.at === at || t.at === 'me' && (!at || at.startsWith('me')))) {
      const k = beats.length === 3 ? beats[2] / 1.76 : 0, own = k > .5 && Math.abs(beats[1] - .34 * k) < .02; this.spring = { id: t.id, beats: own ? [k] : [...beats], s: 0, own }; const h = this.mine.R === t.id ? 'R' : this.mine.L === t.id ? 'L' : null; if (h) this.show(t, h, true); return true;
    }
    return false;
  }
  update(dt: number) {
    if ((this.since += dt) > .6) { this.since = 0; for (const t of this.all.values()) if (t.key && t.at && t.over !== undefined && this.across(t) !== t.over) void this.put(t.id, t.at, t.state); }
    const kit = this.all.get('drumkit');
    if (kit?.at === 'spit.drum' && this.set.concert.active) {
      const level = this.set.stage.water.level, drift = this.set.still ? 0 : Math.sin(this.rocking += dt * 1.6);
      kit.obj.position.y = Math.max(this.drumBase, level - .14 + .009 * drift);
      kit.obj.rotation.x = (kit.obj.position.y - this.drumBase) * .13 * drift;
    }
    this.plan?.update(dt); const g = this.all.get('glass'); if (g && g.at && g.parts.has('water')) { this.rings ??= new Ripples(this.paint, this.shop); const w = this.water ?? (g.state === 'ripple' ? { a: .55 + .45 * Math.sin(this.rings.time * .9), hz: 2.4 } : null); this.rings.update(dt, g.parts.get('water')!, w); } else this.rings?.root.removeFromParent();
    const p = this.spring, t = p && this.all.get(p.id); if (!p || !t || !t.joints.length) { this.spring = null; return; } p.s += dt; const k = p.own ? p.beats[0] : 1, s = p.s / k, end = p.own ? 4.1 : p.beats[p.beats.length - 1] + .6;
    for (const j of t.joints) { const a = s > end ? 0 : j.name === 'neck' ? p.own ? heronPose(s) : pecking(s, p.beats) : j.name === 'cam' ? heronCamTurn(s) : j.name === 'key' ? heronKeyTurn(s) : 0; j.obj.rotation.set(j.axis[0] * a, j.axis[1] * a, j.axis[2] * a); } if (s > end) this.spring = null;
  }
}
