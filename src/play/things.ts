// The small objects that change hands. Each keeps one identity wherever it
// goes: a palm, a pocket, a shelf, somebody else's coat.
import { Group, Mesh, Object3D, Vector3, type ShaderMaterial } from 'three';
import type { Handle } from '../core/scene.ts';
import type { Options } from '../render/pieces/index.ts';
import type { OwnHands } from '../render/people/types.ts';
import { toGeometry } from '../render/paint.ts';
import { inward } from './ground.ts';
import type { Actors } from './actors.ts';
import type { Shop } from './shopfront.ts';
import type { TownSet } from './set.ts';

type State = string | number | undefined;
interface Kind { piece: (s: State) => string; opt?: (s: State) => Options; hand?: 'L' | 'R'; near?: boolean; /** Sits beside the person instead of in a hand. */ beside?: string; size?: number; tilt?: [number, number, number] }
const plain = (piece: string, more: Partial<Kind> = {}): Kind => ({ piece: () => piece, ...more });
export const KINDS: Record<string, Kind> = {
  pie: plain('pie', { hand: 'L' }), tuba: plain('tubaCase', { beside: 'ferry.tuba' }), timetable: plain('folded', { hand: 'R' }), sock: plain('sock', { near: true }), token: plain('token', { near: true, tilt: [.5, 0, 0] }), heron: plain('heron', { near: true }),
  sandwich: plain('sandwich', { opt: s => ({ state: s === undefined ? 'halves' : String(s) }), hand: 'L' }), case: plain('worksCase', { beside: 'lap' }), strip: plain('strip', { opt: s => ({ holes: s === 'three' ? 3 : Number(s) || 0 }) }),
  book: plain('busBook', { opt: s => ({ open: s === 'open' ? 1 : 0 }), hand: 'L' }), sketchbook: plain('sketchbook', { opt: s => ({ open: s === 'open' ? 1 : 0 }), near: true }), work: plain('workOrder', { near: true, hand: 'L' }), key: plain('bayKey', { near: true }), hands: plain('handsBook', { near: true }), drum: plain('spinnerDrum'), spinner: plain('spinner'),
};
interface Thing { id: string; kind: Kind; at: Handle | null; state: State; obj: Group; parts: Map<string, Object3D>; key: string }

export class Things {
  private all = new Map<string, Thing>(); private set: TownSet; private shop: Shop; private actors: Actors; private paint: ShaderMaterial; hands: OwnHands | null = null;
  /** What is in the player's own hands: thing id by hand. */
  readonly mine: { L: string | null; R: string | null } = { L: null, R: null };
  /** Lamps and windows that can be put out. */
  readonly lit: Record<string, number> = {};
  constructor(set: TownSet, shop: Shop, actors: Actors) { this.set = set; this.shop = shop; this.actors = actors; this.paint = set.paint; }
  get(id: string): Object3D | null { return this.all.get(id)?.obj ?? null; }
  part(id: string, name: string): Object3D | undefined { return this.all.get(id)?.parts.get(name); }
  state(id: string): State { return this.all.get(id)?.state; }

  async put(id: string, at: Handle | null, state?: State): Promise<void> {
    if (id === 'lamp' || id === 'yardLamp') { this.lit[id === 'lamp' ? 'wrenLamp' : 'officeLamp'] = state === 'off' ? 0 : 1; return; }
    const kind = KINDS[id] ?? plain(id); let t = this.all.get(id); if (!t) { t = { id, kind, at: null, state: undefined, obj: new Group(), parts: new Map(), key: '' }; this.all.set(id, t); }
    t.at = at; t.state = state; const piece = kind.piece(state), opt = kind.opt?.(state), key = piece + JSON.stringify(opt ?? {});
    if (t.key !== key) {
      const cut = await this.shop.cut(piece, opt, true); if (t.at !== at) return; t.key = key; t.obj.clear(); t.parts.clear();
      if (cut) { const m = new Mesh(toGeometry(cut), this.paint); m.castShadow = m.receiveShadow = true; t.obj.add(m); for (const [k, v] of Object.entries(cut.anchors)) { const o = new Object3D(); o.position.set(...v); t.obj.add(o); t.parts.set(k, o); } }
    }
    this.seat(t);
  }
  private seat(t: Thing) {
    for (const h of ['L', 'R'] as const) if (this.mine[h] === t.id) { this.mine[h] = null; this.hands?.hold(h, null); }
    t.obj.removeFromParent(); t.obj.position.set(0, 0, 0); t.obj.rotation.set(0, 0, 0); t.obj.visible = true; const at = t.at; if (!at) return;
    if (at === 'me' || at === `p:${this.actors.you}`) { if (t.state === 'pocket') return; const h = t.kind.hand ?? 'R'; this.mine[h] = t.id; this.hands?.hold(h, t.obj, { near: t.kind.near ?? false, tilt: t.kind.tilt }); return; }
    const pid = /^p:(\d+)$/.exec(at); if (pid) {
      const a = this.actors.cast.get(Number(pid[1])); if (!a || t.state === 'pocket') return;
      if (t.kind.beside) { const w = t.kind.beside === 'lap' ? null : this.set.where(t.kind.beside); if (w) { const l = inward(w.body.deck, w.at.x, w.at.y, w.at.z); w.body.group.add(t.obj); t.obj.position.set(...l); return; } }
      a.fig.hold(t.kind.hand ?? 'R', t.obj, t.id === 'token' ? 'palm' : undefined); return;
    }
    const w = this.set.where(at); w.body.group.add(t.obj); t.obj.position.set(...inward(w.body.deck, w.at.x, w.at.y, w.at.z)); t.obj.rotation.y = w.face - w.body.deck.ry;
  }
  /** Someone has just appeared: give them back what they were carrying. */
  reseat() { for (const t of this.all.values()) if (t.at) this.seat(t); }
  clear(keep: Set<string> = new Set()) { for (const [id, t] of [...this.all]) if (!keep.has(id)) { t.at = null; this.seat(t); this.all.delete(id); } }
  point(id: string, out = new Vector3()): Vector3 | null { const t = this.all.get(id); if (!t || !t.obj.parent) return null; t.obj.updateWorldMatrix(true, false); return t.obj.getWorldPosition(out); }
}
