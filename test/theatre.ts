// The real town, standing in memory with no picture of it. Everybody is put
// where the script puts them, and then somebody checks what can be seen.
import { Raycaster, Scene, Vector3, type Mesh } from 'three';
import type { Beat, View } from '../src/core/scene.ts';
import { yearOf } from '../src/core/clock.ts';
import type { Options, Piece } from '../src/render/pieces/index.ts';
import { M, type Mesh as Cut } from '../src/render/kit.ts';
import { TownSet } from '../src/play/set.ts';
import type { Walls } from '../src/play/walls.ts';

export interface Slip { key: string; what: 'hidden' | 'far' | 'lost' | 'shared' | 'shout' | 'inside' | 'behind'; detail: string }
interface At { mark: string; stance: string; pid: number }
/** How far away a thing can sensibly be done to something. */
const REACH: Record<string, number> = { give: 5.5, take: 4.5, hold: 5, put: 5, pull: 4.2, turn: 4.2, write: 4.5, wind: 4, light: 4.2, peg: 4.5, tune: 4, crank: 4.5, steer: 4, knock: 6.2, drum: 4, read: 6.5, talk: 13, keep: 9, lean: 6, carry: 6, sit: 11 };

/** How far off somebody may be and still be talking to you, in meters. Any farther and it's a call, and these are the ones that are meant to be: from the foot of the ferry's steps, across the shop floor, and from the rows at a meeting. */
const TALK = 6, CALLS = /^(dell1 ferry\.tolly|wren18 floor\.machine|pim2 hall\.row\d+)$/;
export class Theatre {
  readonly set: TownSet; readonly slips: Slip[] = []; private cuts = new Map<string, Cut | null>(); private ray = new Raycaster(); private you: At = { mark: '', stance: 'stand', pid: 0 }; readonly cast = new Map<number, At>(); private place = ''; private standing = ''; private said = new Set<string>(); asks = 0; lines = 0;
  constructor(PIECES: Record<string, Piece>) {
    const shop = { cut: async (piece: string, opt?: Options) => { const k = piece + JSON.stringify(opt ?? {}); if (!this.cuts.has(k)) this.cuts.set(k, PIECES[piece]?.(opt) ?? null); return this.cuts.get(k) ?? null; }, person: async () => null };
    const stage = { scene: new Scene(), water: { hide: [], level: 0, setWake() {}, bed() {} }, glasses: [], post: { hush: 0 }, deep: false, reach: 0, bounce: { on: false, part() {}, stand() {}, open() {}, update() {}, tag() {} } }; this.set = new TownSet(stage as never, shop as never); this.set.still = true;
  }
  private slip(key: string, what: Slip['what'], detail: string) { const k = `${key.replace(/[~#]\d+/g, '')}|${what}|${detail.replace(/[\d.]+ m/g, '')}`; if (this.said.has(k)) return; this.said.add(k); this.slips.push({ key, what, detail }); }
  private eyes(a: At): Vector3 { const w = this.set.where(a.mark), p = w.at.clone(); p.y += a.stance === 'sit' || a.stance === 'drive' || w.pose === 'sit' ? w.h + .72 : a.stance === 'crouch' ? .95 : a.stance === 'lie' ? .5 : 1.5; return p; }
  private point(h: string): Vector3 | null { if (h === 'me' || h.startsWith('me.')) return null; const p = /^p:(\d+)$/.exec(h); if (p) { const a = this.cast.get(Number(p[1])); return a ? this.eyes(a) : null; } const w = this.set.where(h), at = w.at.clone(); if (w.stand) at.y += w.pose === 'sit' ? w.h + .5 : 1.1; return at; }
  /** What is in the way, if anything is. */
  blocked(from: Vector3, to: Vector3, slack = .45): string | null {
    const d = to.clone().sub(from), l = d.length(); if (l < .5) return null; this.ray.set(from, d.multiplyScalar(1 / l)); this.ray.near = .12; this.ray.far = Math.max(.13, l - slack); const all: Mesh[] = []; for (const b of Object.values(this.set.bodies)) if (b.group.visible) for (const p of b.parts.values()) if (p.mesh.visible) all.push(p.mesh);
    const hit = this.ray.intersectObjects(all, false).find(h => !this.glass(h.object as Mesh, h.faceIndex ?? 0)); return hit ? `${hit.object.name} ${hit.distance.toFixed(1)} m` : null;
  }
  /** Windows are for looking through. */
  private glass(m: Mesh, face: number): boolean { const g = m.geometry, i = g.index!.getX(face * 3); return g.getAttribute('aAux').array[i * 4] % 16 === M.glass; }
  /** Can it be made out at all? A hand's breadth to either side counts. */
  private hidden(from: Vector3, to: Vector3): string | null { let first: string | null = null; const side = new Vector3(to.z - from.z, 0, from.x - to.x).normalize(); for (const [a, b] of [[0, 0], [.28, .1], [-.28, .1], [0, .3], [0, -.3]]) { const t = to.clone().addScaledVector(side, a); t.y += b; const x = this.blocked(from, t); if (!x) return null; first ??= x; } return first; }

  /** `known` is what the town's own record says its buildings look like, when there is one to go by. */
  async watch(v: View, known: Record<number, Walls> = {}): Promise<void> {
    this.set.known = known;
    for (let i = 0; i < v.beats.length; i++) await this.beat(v.beats[i], v, i); const t = v.stage; this.you = { mark: t.you.mark, stance: t.you.stance, pid: t.you.pid };
    this.cast.clear(); for (const [pid, p] of Object.entries(t.cast)) this.cast.set(Number(pid), { mark: p.mark, stance: p.stance ?? 'stand', pid: Number(pid) }); for (const [id, r] of Object.entries(t.rides)) this.set.trips[id] = r; if (t.place !== this.place) await this.go(t.place, v); await this.dress(v);
    const eye = this.eyes(this.you); this.set.update(1, v.t, 0, eye, new Vector3(0, 0, 1)); if (t.place === 'under' || this.you.stance === 'lie') return; this.asks++;
    const seats = new Map<string, number>(); for (const a of [this.you, ...this.cast.values()]) { const w = this.set.where(a.mark), k = `${w.at.x.toFixed(1)},${w.at.y.toFixed(1)},${w.at.z.toFixed(1)}`; if (seats.has(k) && a.pid !== this.you.pid) this.slip(v.key, 'shared', `${a.mark} by ${seats.get(k)} and ${a.pid}`); seats.set(k, a.pid); }
    for (const a of v.acts) {
      if (!a.on || a.meta || a.on.startsWith('me')) continue; const p = this.point(a.on); if (!p) { this.slip(v.key, 'lost', `${a.id} on ${a.on}`); continue; } const e = this.eyes(this.you), d = p.distanceTo(e);
      const most = /^(landing\.water|spit\.(west|east))$/.test(a.on) ? 999 : REACH[a.how ?? ''] ?? 999; if (!a.walk && d > most) this.slip(v.key, 'far', `${a.id} (${a.how}) on ${a.on}, ${d.toFixed(1)} m from ${this.you.mark}`); if (d > 90 || a.walk || a.how === 'listen') continue; /* You can hear round a corner. */ const x = this.hidden(e, p); if (x) this.slip(v.key, 'hidden', `${a.id} on ${a.on}, ${d.toFixed(1)} m from ${this.you.mark}, by ${x}`);
    }
  }
  private async go(place: string, v: View) { this.place = place; this.set.asOf(v.t); await this.set.scene(place, yearOf(v.t), Object.entries(v.stage.sets)); await this.set.soon(place); }
  private async dress(v: View) { for (const [p, o] of Object.entries(v.stage.sets)) await this.set.change(p, o); }
  async beat(b: Beat, v: View, i: number): Promise<void> {
    switch (b.b) {
      case 'cut': { this.cast.clear(); const said: [string, Options][] = []; for (let j = i + 1; j < v.beats.length && v.beats[j].b !== 'cut'; j++) { const x = v.beats[j]; if (x.b === 'set') said.push([x.piece, x.opt]); if (x.b === 'ride' && j < i + 14) this.set.trips[x.id] = { leaves: x.leaves, arrives: x.arrives, from: x.from }; } this.place = b.place; this.set.asOf(b.t); await this.set.scene(b.place, yearOf(b.t), said); await this.set.soon(b.place); this.you = { mark: b.mark, stance: b.stance ?? 'stand', pid: b.who }; this.now(b.t); return; }
      case 'be': if (b.out) this.cast.delete(b.who); else if (b.mark) this.cast.set(b.who, { mark: b.mark, stance: b.stance ?? 'stand', pid: b.who }); return;
      case 'go': if (b.who === this.you.pid) this.you = { ...this.you, mark: b.to }; else this.cast.set(b.who, { mark: b.to, stance: this.set.where(b.to).pose === 'sit' ? 'sit' : 'stand', pid: b.who }); return;
      case 'me': if (b.mark) { this.you = { ...this.you, mark: b.mark, stance: b.stance ?? (this.set.where(b.mark).pose === 'sit' ? 'sit' : 'stand') }; } else if (b.stance) this.you = { ...this.you, stance: b.stance }; return;
      case 'ride': this.set.trips[b.id] = { leaves: b.leaves, arrives: b.arrives, from: b.from }; return;
      case 'clock': this.now(b.t); return;
      case 'set': await this.set.change(b.piece, b.opt); return;
      case 'say': {
        this.lines++; if (b.who === this.you.pid || (b.via && b.via !== 'low')) return; const a = this.cast.get(b.who); if (!a) { this.slip(v.key, 'lost', `${b.as ?? b.who} speaks from nowhere: ${b.text.slice(0, 34)}`); return; } if (this.you.stance === 'lie' || this.place === 'under') return;
        const p = this.eyes(a), e = this.eyes(this.you), d = p.distanceTo(e); if (d > 15 || d > TALK && (b.to === undefined || b.to === this.you.pid) && !CALLS.test(`${v.scene} ${a.mark}`)) this.slip(v.key, 'shout', `${a.pid} at ${a.mark}, ${d.toFixed(1)} m from ${this.you.mark}: ${b.text.slice(0, 30)}`); else { const x = this.hidden(e, p); if (x) this.slip(v.key, 'behind', `${a.pid} at ${a.mark} talks to ${this.you.mark}, ${d.toFixed(1)} m, behind ${x}`); } return;
      }
      default: return;
    }
  }
  private now(t: number) { this.set.update(1, t, 0, this.you.mark ? this.eyes(this.you) : new Vector3(), new Vector3(0, 0, 1)); }
}
