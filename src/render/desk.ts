// What stands on the table under the river, and which side of the chart it is
// on. Whatever came about has got across and stands by the lamp. Whatever
// didn't is still on the yard side, with a line of light of its own let down
// over it. Things in the middle of the river are being asked about.
import { Box3, Group, Matrix4, Mesh, Object3D, Quaternion, Vector3, type ShaderMaterial } from 'three';
import type { Mesh as Cut } from './kit.ts';
import { toGeometry } from './paint.ts';
import { CHART, TOP } from './pieces/apart/desk.ts';

type Opt = Record<string, string | number | boolean>;
export type Fetch = (piece: string, opt?: Opt) => Promise<Cut | null>;
/** Where the middle of its top is, under the middle of the drift. */
export const TABLE: [number, number, number] = [0, -8.6, -4.25];
interface Spec { piece: string; opt?: Opt; /** It has writing on it, and should stay the right way up. */ read?: true; size?: number; /** How it is put down. */ lie?: [number, number, number]; /** Its place on the town side. The other side is the same place in a mirror. */ x: number; z: number; ry?: number }
const DOWN: [number, number, number] = [-Math.PI / 2, 0, 0], ALONG: [number, number, number] = [0, 0, 0];
const tag: Spec = { piece: 'onTable', read: true, opt: { kind: 'tag' }, size: 1.15, x: .5, z: -.34, ry: -.2 }, prop: Spec = { piece: 'onTable', opt: { kind: 'propeller' }, size: 1.05, x: .82, z: -.07, ry: .5 }, ring: Spec = { piece: 'onTable', read: true, opt: { kind: 'ring' }, size: 1.05, x: .43, z: .02, ry: .13 }, bed: Spec = { piece: 'onTable', opt: { kind: 'bed' }, x: .42, z: .3, ry: .3 };
/** One place for each, whichever side it is on. */
const THINGS: Record<string, Spec> = {
  story: { piece: 'heron', size: 3.5, x: .5, z: -.33, ry: Math.PI + .35 }, robotics: { piece: 'robot', opt: { state: 'collar' }, size: .42, x: .82, z: -.17, ry: Math.PI + .5 }, ari: { piece: 'sock', size: .74, lie: DOWN, x: .46, z: -.03, ry: -.7 }, train: { piece: 'strip', read: true, size: 1.75, lie: DOWN, x: .84, z: .17, ry: .24 }, bus: { piece: 'folded', read: true, size: 1.3, lie: [-1.35, 0, Math.PI / 2], x: .5, z: .2, ry: -.16 },
  freight: tag, show: prop, apprentice: ring, child: { piece: 'foldingChair', size: .33, x: .84, z: .19, ry: -2.2 }, band: { piece: 'sticks', size: .74, x: .73, z: .03, ry: .42 }, sound: { piece: 'pencil', size: 2.3, x: .84, z: -.36, ry: -.5 },
  freightReady: tag, showReady: prop, workshop: ring, kitHome: bed, joHome: { ...bed, x: .7, z: -.38, ry: -.2 },
};
/** Something of theirs, along the near edge. */
const THEIRS: Record<number, Spec> = {
  1: { piece: 'onTable', opt: { kind: 'cord' }, size: 1, x: 0, z: 0, ry: .1 }, 3: { piece: 'token', size: 2.7, lie: DOWN, x: 0, z: 0 }, 9: { piece: 'punch', size: 1.05, lie: DOWN, x: 0, z: 0, ry: .3 }, 12: { piece: 'sticks', size: .5, x: 0, z: 0, ry: .3 }, 14: { piece: 'pencil', size: 1.55, x: 0, z: 0, ry: -.25 }, 4: { piece: 'peg', size: 1.15, lie: [-Math.PI / 2, 0, 1.2], x: 0, z: 0 },
};
/** Left to right, in the order they did anything. */
const ROW = [1, 3, 9, 12, 14, 4];
const EXTRA: Record<string, Spec> = { token: { piece: 'onTable', opt: { kind: 'fares' }, x: 1.09, z: .3 }, chart: { piece: 'onTable', opt: { kind: 'notes' }, size: 1.05, x: -1.09, z: .3, ry: .3 }, scroll: { piece: 'onTable', opt: { kind: 'scroll' }, x: -1.09, z: -.2, ry: 1.45 } };
const EDGE = .545, /** Where the wood ends. */ RIM = TOP.z + .008;
/** Other people's questions: how big they are drawn, where the stack is, and where the one that's being asked lies while it's asked. */
const SLIP = 1.9, PILE = { x: .71, z: .535, ry: -.11 }, ASKED = { x: 0, z: .4, ry: .035 }, /** Clear of the chart, which has never lain flat either. */ OVER = .024, ROWS = .172;
/** Spread out, two rows of them at most, and nobody has laid them straight. With a phone held upright it's two across, and as far back as that takes, or nobody could read what they say. */
function dealt(i: number, n: number, upright: boolean): [x: number, z: number, ry: number] { if (upright) return [n % 2 && i === n - 1 ? 0 : (i % 2 - .5) * .3, .553 - (Math.ceil(n / 2) - 1 - (i >> 1)) * ROWS, .045 * Math.sin(i * 2.4 + 1)]; const top = n > 4 ? Math.ceil(n / 2) : 0, row = i < top ? 0 : 1, l = row ? n - top : top, k = row ? i - top : i; return [(k - (l - 1) / 2) * .318 + (row && top ? .02 : 0), top ? row ? .553 : .372 : .5, .07 * Math.sin(i * 2.4 + 1)]; }

interface Item { key: string; name: string; obj: Object3D; tip: Object3D; tall: number; x: number; z: number; y: number; ry: number; from: [number, number, number, number]; to: [number, number, number, number]; k: number; wait: number; size: number; want: number; side: -1 | 0 | 1; lamp: number; turned: number; spec: Spec; /** Picked up, and how far. */ held?: boolean; lift?: number; /** Going back on the pile. */ away?: boolean }
/** Light that comes down on it: where, how strong, what color, and whether it can be seen coming. */
export interface Beam { x: number; z: number; on: number; tint: readonly [number, number, number]; seen: boolean; y: number; /** How soon it gives out, going sideways. */ tight: number }

export class Table {
  readonly group = new Group(); private items = new Map<string, Item>(); private solid: ShaderMaterial; private cut: Fetch | null = null; private made = new Map<string, Promise<Object3D | null>>(); private laid: Opt = {}; private others = 0; private lamp = 0; private here = false; private up = ''; private spread = false; private aspect = 1.6; /** How many rows of slips there are, one behind the other, for a phone held upright. */ private rows = 0; still = false;
  readonly beams: Beam[] = []; private seat = new Vector3();
  /** Something has been set down, or picked up. */ onset: (at: Vector3, heavy: boolean) => void = () => {};
  constructor(solid: ShaderMaterial) { this.solid = solid; this.group.position.set(...TABLE); this.group.name = 'table'; }

  async build(cut: Fetch): Promise<void> {
    this.cut = cut; const [top, light] = await Promise.all([cut('deepTable'), cut('lantern')]); if (top) this.group.add(new Mesh(toGeometry(top), this.solid)); if (light) { const m = new Mesh(toGeometry(light), this.solid); m.scale.setScalar(1.12); m.position.set(1.1, .336, -.5); m.rotation.y = .4; this.group.add(m); }
    for (const k of ['token', 'chart']) this.want(k, k, EXTRA[k]);
  }
  /** Somebody has sat down to it, or got up. A lamp is left on either way for whoever comes next. */
  set open(on: boolean) { this.here = on; if (!on) { this.up = ''; for (const i of this.items.values()) if (i.key.includes(':')) i.want = 0; } }
  get open(): boolean { return this.here; }
  /** Whether it can be come to at all just now. */
  known = false;

  /** Put it the way the script says. */
  lay(o: Opt): void {
    this.laid = { ...this.laid, ...o }; const l = this.laid, list = (k: string) => new Set(String(l[k] ?? '').split(' ').filter(Boolean)), things = list('things'), across = list('across'), asked = list('asked'), kept = list('kept'), out = list('out'), hands = String(l.hands ?? '').split(' ').filter(Boolean).map(Number).sort((a, b) => ROW.indexOf(a) - ROW.indexOf(b)); this.up = String(l.up ?? ''); const n0 = String(l.slips ?? ''); let n = 0; this.deal(l);
    for (const i of this.items.values()) if (/^[qpk]:/.test(i.key) && !(i.key[0] === 'p' ? hands.includes(Number(i.key.slice(2))) : i.key[0] === 'k' ? kept.has(i.key.slice(2)) && things.has(i.key.slice(2)) : things.has(i.key.slice(2)))) i.want = 0;
    // Whatever is being asked about stands in the river, one behind the other, so that nothing hides anything.
    const stood = [...asked].filter(id => things.has(id) && THINGS[id]).sort((a, b) => THINGS[a].z - THINGS[b].z), row = (id: string) => stood.length < 2 ? THINGS[id].z * .8 : -.34 + .56 * stood.indexOf(id) / (stood.length - 1);
    for (const id of things) { const s = THINGS[id]; if (!s) continue; const side = asked.has(id) ? 0 : across.has(id) ? 1 : -1, x = side === 0 ? (stood.length > 2 ? (stood.indexOf(id) % 2 ? .13 : -.13) : across.has(id) ? .085 : -.085) : side * s.x, z = side === 0 ? row(id) : s.z; this.want('q:' + id, id, s, x, z, side < 0 || (!side && !across.has(id)) ? (s.read ? 0 : Math.PI) - (s.ry ?? 0) : s.ry, side, n++ * .09); }
    for (const id of kept) if (things.has(id)) { const s = THINGS[id], a = across.has(id) ? 1 : -1; this.want('k:' + id, 'token', { piece: 'onTable', opt: { kind: 'mark' }, x: 0, z: 0 }, a * (s.x - .13), s.z + .11, 0, a, .15); }
    hands.forEach((p, i) => { const s = THEIRS[p], w = Math.min(.29, 1.28 / Math.max(1, hands.length - 1)), gone = out.has(String(p)); if (s) { const it = this.want('p:' + p, 'p' + p, s, (i - (hands.length - 1) / 2) * w - (n0 ? .22 : 0), EDGE + (gone ? .075 : 0), s.ry, 1, .05 * i); it.turned = gone ? 1 : 0; } });
  }
  /** Out of the pile, one each, and back into it. Whichever has been picked up is held where it can be read. */
  private deal(l: Opt): void {
    const read = (k: string) => String(l[k] ?? '').split('\n').filter(Boolean).map(x => { const [pid, who, ...words] = x.split('|'); return { pid, who, text: words.join('|') }; }), whole = read('slips'), all = l.spread === true ? whole : [], one = read('slip')[0], done = new Set(String(l.punched ?? '').split(' ')), n = whole.length, out = all.length ? all : one ? [one] : []; this.spread = all.length > 0; this.rows = this.spread && this.aspect < .8 ? Math.ceil(all.length / 2) : 0;
    const pile = this.items.get('c:cards'); if (n && !this.spread) this.want('c:cards', 'cards', { piece: 'transfers', read: true, opt: { n, ...(whole[0] ? { who: whole[0].who, text: whole[0].text } : {}) }, size: SLIP, lie: DOWN, ...PILE }); else if (pile) pile.want = 0;
    // They take a moment each to write out, so that's done before anybody asks for them.
    if (this.cut) for (const c of whole) void this.shape({ piece: 'transfer', opt: { who: c.who, text: c.text, ...(done.has(c.pid) ? { punched: 1 } : {}) }, size: SLIP, lie: DOWN, x: 0, z: 0 });
    for (const i of this.items.values()) if (i.key[0] === 's' && i.want && !out.some(x => 's:' + x.pid === i.key)) { this.send(i, PILE.x, PILE.z, PILE.ry, 0); i.held = false; i.away = true; }
    out.forEach((c, k) => {
      const [x, z, ry] = all.length ? dealt(k, all.length, this.rows > 0) : [ASKED.x, ASKED.z, ASKED.ry], opt: Opt = { who: c.who, text: c.text, ...(done.has(c.pid) ? { punched: 1 } : {}) }, spec: Spec = { piece: 'transfer', read: true, opt, size: SLIP, lie: DOWN, x, z, ry }; let i = this.items.get('s:' + c.pid);
      if (!i) i = this.want('s:' + c.pid, 's' + c.pid, spec, x, z, ry); else if (JSON.stringify(i.spec.opt) !== JSON.stringify(opt)) { const was = i; i.spec = spec; void this.shape(spec).then(o => { if (o && was.spec === spec) { was.tip.clear(); was.tip.add(o.clone()); } }); }
      if (i.size < .05 || !i.want) { i.x = PILE.x; i.z = PILE.z; i.ry = PILE.ry; i.size = 1; } i.want = 1; i.away = false; i.held = !all.length && l.held === true; this.send(i, x, z, ry, all.length ? k * .055 : 0);
    });
  }
  private send(i: Item, x: number, z: number, ry: number, wait: number): void { if (i.k >= 1 && Math.abs(i.x - x) + Math.abs(i.z - z) < .004) { i.to = [x, z, ry, 0]; i.ry = ry; return; } i.from = [i.x, i.z, i.ry, i.y]; i.to = [x, z, ry, 0]; i.k = 0; i.wait = wait; }
  /** Held up, square to whoever's reading it, as large as there is room for. */
  private hand(at: Vector3, turn: Quaternion): void {
    const eye = this.eyes(this.aspect, this.v).sub(this.group.getWorldPosition(this.seat)), v = Math.max(58, Math.min(80, 2 * Math.atan(Math.tan(24.5 * Math.PI / 180) / this.aspect) * 180 / Math.PI)), high = Math.tan(v * Math.PI / 360), wide = high * this.aspect * this.room.x, ahead = new Vector3(0, 0, -.02).sub(eye).normalize(), right = new Vector3().crossVectors(ahead, new Vector3(0, 1, 0)).normalize(), up = new Vector3().crossVectors(right, ahead);
    const far = .15 * SLIP / (2 * wide * Math.min(.88, Math.max(.56, .66 / this.aspect))); at.copy(eye).addScaledVector(ahead, far).addScaledVector(up, far * high * .1); turn.setFromRotationMatrix(new Matrix4().makeBasis(right, ahead.negate(), up.negate()));
  }
  /** Rolled up on the left are the other evenings, if there are any. Only as many as are being offered. */
  offer(names: readonly string[]): void {
    this.known = names.includes('under.chair') || this.here; const rolls = names.filter(n => /^under\.desk\.h\d+$/.test(n)).length || (names.includes('under.desk.other') ? 1 : 0); if (!this.cut) return; this.others = rolls;
    for (const i of this.items.values()) if (i.key[0] === 'h' && Number(i.key.slice(2)) >= rolls) i.want = 0; for (let i = 0; i < Math.min(7, rolls); i++) this.want('h:' + i, 'h' + i, EXTRA.scroll, -1.09 + .012 * (i % 3), -.36 + i * .105, 1.5 + .07 * ((i * 3) % 4 - 1.5), -1, i * .06);
  }
  private want(key: string, name: string, spec: Spec, x = spec.x, z = spec.z, ry = spec.ry ?? 0, side: -1 | 0 | 1 = 1, wait = 0): Item {
    let i = this.items.get(key); const to: Item['to'] = [x, z, ry, 0];
    if (!i) { i = { key, name, obj: new Object3D(), tip: new Object3D(), tall: .05, x, z, y: 0, ry, from: to, to, k: 1, wait, size: 0, want: 1, side, lamp: 0, turned: 0, spec }; i.obj.add(i.tip); i.obj.visible = false; this.group.add(i.obj); this.items.set(key, i); const mine = i; void this.shape(spec).then(o => { if (!o) return; mine.tip.add(o.clone()); mine.tall = (o.userData.tall as number) ?? .05; }); }
    else if (Math.abs(i.to[0] - x) > .002 || Math.abs(i.to[1] - z) > .002) { if (i.want === 0 || i.size < .05) { i.x = x; i.z = z; i.ry = ry; i.k = 1; } else { i.from = [i.x, i.z, i.ry, i.y]; i.k = 0; } i.to = to; i.wait = wait; }
    if (!i.want) i.wait = wait; i.want = 1; i.side = side; return i;
  }
  /** Set down so that it touches the table, with its middle where its name is. */
  private shape(s: Spec): Promise<Object3D | null> {
    const key = JSON.stringify([s.piece, s.opt, s.size, s.lie]); let p = this.made.get(key); if (!p) this.made.set(key, p = (async () => {
      const c = await this.cut!(s.piece, s.opt); if (!c) return null; const m = new Mesh(toGeometry(c), this.solid), turn = new Object3D(), o = new Object3D(); m.scale.setScalar(s.size ?? 1); m.rotation.set(...(s.lie ?? ALONG)); turn.add(m); o.add(turn); o.updateMatrixWorld(true); const b = new Box3().setFromObject(m, true), mid = b.getCenter(new Vector3()); turn.position.set(-mid.x, -b.min.y, -mid.z); o.userData.tall = b.max.y - b.min.y; return o;
    })()); return p;
  }

  // ---- finding things
  /** Where somewhere in the town is, on paper. The junction is off the edge of it. */
  chart(x: number, z: number, out = new Vector3()): Vector3 { const inland = x > 600; return out.set(inland ? .84 : Math.max(-.8, Math.min(.8, (x + 13) * 9e-4)), .012, inland ? .1 : Math.max(CHART.z0 + .06, Math.min(CHART.z1 - .05, z * .00105))).add(this.group.getWorldPosition(this.seat)); }
  /** Where eyes are, for somebody leaning on it. The narrower the picture, the further off they have to stand. */
  eyes(aspect: number, out = new Vector3()): Vector3 { this.aspect = aspect; const v = Math.max(58, Math.min(80, 2 * Math.atan(Math.tan(24.5 * Math.PI / 180) / aspect) * 180 / Math.PI)), half = Math.tan(v * Math.PI / 360) * aspect * this.room.x, tall = Math.max(0, Math.min(1, (1.3 - aspect) / .8)), near = this.up ? .78 : 1, deep = .553 - (this.rows - 1) * ROWS / 2, d = this.spread && this.rows ? Math.max(.7, .325 / half, (this.rows * ROWS / 2 + .1) / Math.tan(v * Math.PI / 360)) : this.spread ? Math.max(1.08, Math.min(2.5, .73 / half)) : Math.max(1.56, Math.min(3.1, (1.3 - .28 * tall) / half)) * near, up = this.spread ? .92 + .3 * tall : .5 + .64 * tall + (this.up ? .07 : 0), i = this.up ? this.items.get('q:' + this.up) : undefined; this.group.getWorldPosition(this.seat); return out.set((i?.to[0] ?? 0) * .4, Math.sin(up) * d, Math.cos(up) * d + .06 + (this.spread ? this.rows ? deep : .36 : (i?.to[1] ?? 0) * .3)).add(this.seat); }
  /** How much of the picture is free, across and down. */ readonly room = { x: 1, y: 1 };
  /** The place a thread on the table leads to, if one does. */ pin: Vector3 | null = null;
  /** Look at one of them and the rest of the table stays in the picture. */
  glance(name: string, out = new Vector3()): Vector3 { const mid = this.where('', new Vector3()); if (name === 'slips') return out.set(mid.x, mid.y, mid.z + (this.rows ? .56 - (this.rows - 1) * ROWS / 2 : .37)); if (!name) return out.copy(mid); this.where(name, out); return out.set(mid.x + (out.x - mid.x) * .46, mid.y, mid.z + (out.z - mid.z) * .3 + .04); }
  /** Where to put a finger, or higher up, where to tie something. */
  where(name: string, out = new Vector3(), high = false): Vector3 {
    const at = (x: number, y: number, z: number) => out.set(x, y, z).add(this.group.getWorldPosition(this.seat)); switch (name) { case '': return at(0, 0, -.02); case 'pin': if (this.pin) return out.copy(this.pin); return at(0, .02, 0); case 'river': return at(0, .01, .2); case 'end': return at(0, .05, -.58); case 'loose': return at(.46, high ? .008 : .02, RIM); case 'hands': return at(-.22, .02, EDGE + .02); case 'other': return at(-1.09, .05, -.36); case 'token': return at(1.09, .04, .3); case 'chart': return at(-1.09, .02, .3); case 'cards': return at(PILE.x, .03, PILE.z - .02); case 'slips': return at(0, .02, .46); }
    if (/^s\d+$/.test(name)) { const c = this.items.get('s:' + name.slice(1)); return c ? at(c.to[0] + .134, .01, c.to[1] - .07) : at(PILE.x, .04, PILE.z); }
    const i = this.items.get('q:' + name) ?? this.items.get((name[0] === 'p' ? 'p:' : 'h:') + name.slice(1)); if (!i) { const s = THINGS[name]; return s ? at(s.x, .08, s.z) : at(0, .05, 0); } return at(i.to[0], i.key[0] === 'q' ? high ? Math.min(.2, i.tall * .62) : Math.min(.05, i.tall * .5) : i.tall * .7, i.to[1] + (i.key[0] === 'q' && !high ? .045 : 0));
  }

  // ---- every frame
  private v = new Vector3();
  update(dt: number, t: number, noticed: string | null): void {
    // Somebody has turned the phone over.
    if (this.spread && this.rows > 0 !== this.aspect < .8) this.deal(this.laid);
    this.beams.length = 0; const on = this.here || this.known ? 1 : .32; this.lamp += (on - this.lamp) * (1 - Math.exp(-dt * 1.6)); const flick = this.still ? 1 : .97 + .03 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    // A lamp that has got across, and enough to see your own hands by.
    this.beams.push({ x: .92, z: -.4, on: this.lamp * flick * .74, tint: [1.32, .86, .44], seen: false, y: .2, tight: .75 }, { x: .35, z: .15, on: this.lamp * .17, tint: [1.05, .9, .68], seen: false, y: .2, tight: .2 }, { x: 0, z: .8, on: (this.here ? .2 : 0) * this.lamp, tint: [1.1, .9, .62], seen: false, y: .2, tight: 1.1 });
    for (const i of this.items.values()) {
      if (i.wait > 0) { i.wait -= dt; if (!this.still) { if (i.size > .01 || !i.want) this.pose(i, t); if (i.wait > 0) { this.shine(i, dt, noticed); continue; } } }
      const grow = this.still ? 1 : 1 - Math.exp(-dt * (i.want ? 7 : 11)), before = i.size; i.size += (i.want - i.size) * grow; if (i.want && before < .6 && i.size >= .6 && this.here) this.onset(this.v.set(i.x, 0, i.z).add(this.group.getWorldPosition(this.seat)).clone(), i.key[0] === 'q');
      if (i.k < 1) { i.k = this.still ? 1 : Math.min(1, i.k + dt / .95); const k = i.k * i.k * (3 - 2 * i.k), far = Math.hypot(i.to[0] - i.from[0], i.to[1] - i.from[1]); i.x = i.from[0] + (i.to[0] - i.from[0]) * k; i.z = i.from[1] + (i.to[1] - i.from[1]) * k; let r = (i.to[2] - i.from[2]) % (Math.PI * 2); if (r > Math.PI) r -= Math.PI * 2; if (r < -Math.PI) r += Math.PI * 2; i.ry = i.from[2] + r * k; i.y = i.from[3] * (1 - k) + Math.sin(i.k * Math.PI) * Math.min(.2, far * .24); if (i.k >= 1) { i.y = 0; i.ry = i.to[2]; if (i.away) { i.away = false; i.want = i.size = 0; } this.onset(this.v.set(i.x, 0, i.z).add(this.group.getWorldPosition(this.seat)).clone(), i.key[0] !== 's'); } }
      if (i.held || i.lift) { const to = i.held ? 1 : 0, l = (i.lift ?? 0) + (to - (i.lift ?? 0)) * (this.still ? 1 : 1 - Math.exp(-dt * 5)); i.lift = Math.abs(l - to) < .001 ? to : l; }
      this.pose(i, t); this.shine(i, dt, noticed);
    }
  }
  private pose(i: Item, t: number) {
    const o = i.obj; o.visible = i.size > .02; if (!o.visible) return; const lifted = i.name === this.up && i.key[0] === 'q' ? 1 : 0, f = i.turned; o.position.set(i.x, i.y + (i.key[0] === 's' ? OVER : 0) + (1 - Math.min(1, i.size)) * .12 + lifted * .012 + (this.still ? 0 : lifted * .006 * Math.sin(t * 1.7)), i.z); o.rotation.y = i.ry; o.scale.setScalar(Math.max(.02, i.size)); const x = i.tip.rotation.x, to = f * Math.PI; if (Math.abs(x - to) > .001) { i.tip.rotation.x = this.still ? to : x + (to - x) * .16; i.tip.position.y = Math.sin(i.tip.rotation.x / 2) * i.tall; }
    if (!i.lift) return; this.hand(this.p, this.q); if (!this.still) this.p.y += .0025 * Math.sin(t * 1.3); o.position.lerp(this.p, i.lift); o.quaternion.slerp(this.q, i.lift);
  }
  private p = new Vector3(); private q = new Quaternion();
  private shine(i: Item, dt: number, noticed: string | null) {
    const hot = noticed === i.name || this.up === i.name, q = i.key[0] === 'q', to = i.want && q ? i.side > 0 ? hot ? .34 : 0 : hot ? .95 : .55 : i.key[0] === 'p' && hot && i.want ? .4 : 0; i.lamp += (to - i.lamp) * (1 - Math.exp(-dt * 3)); if (i.lift && i.lift > .01) this.beams.push({ x: i.obj.position.x, z: i.obj.position.z + .3, on: .8 * i.lift, tint: [1.2, 1, .76], seen: false, y: .5, tight: 1.2 }); if (i.lamp > .015) this.beams.push({ x: i.x, z: i.z, on: i.lamp, tint: i.side ? [1.3, .74, .38] : [1.16, .94, .6], seen: q && i.side <= 0, y: i.y + i.tall * .8, tight: 3.4 });
  }
  /** Its height above the bed, for whoever wants to walk round it. */
  static readonly LEGS = TOP.legs;
}
