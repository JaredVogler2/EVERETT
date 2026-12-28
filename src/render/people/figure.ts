// Somebody, put together: the sculpted skin, the puppet inside it, and the
// thin layer between them and the rest of the town. Decks move, so everything
// that is said in world space is kept with whatever it belongs to and looked
// up again every frame.
import { Group, Matrix4, Mesh, Quaternion, SkinnedMesh, Vector3, type Box3, type BufferGeometry, type Object3D } from 'three';
import type { Look } from '../../core/cast.ts';
import { B } from './bones.ts';
import { bring, has } from './data.ts';
import { CURL, PEN, type Hold } from './mitts.ts';
import type { Aim, Held, HeldKind } from './parts.ts';
import { Puppet } from './puppet.ts';
import { clamp, qmul, qput, qxy } from './rig.ts';
import { Pads } from './fit.ts';
import { BRUSH, Played, mouth, type Tune } from './band.ts';
import { gauge } from './gauge.ts';
import { needs, sculpt, type Sculpted, type SculptOptions } from './model.ts';
import { rough } from './rough.ts';
import { Joints, Shell } from './shell.ts';
import type { ActOptions, Doing, Figure, Gait, Grip, Riding, Side, Stance, Feel } from './types.ts';
import { TURNING } from './feel.ts';
export { skinMaterial } from './glove.ts';

/** A place somebody else named. Kept in the space of whatever it is on. */
class Pin {
  set = false; private on: Object3D | null = null; private p = new Vector3();
  put(at: Vector3, on: Object3D | null) { this.set = true; this.on = on; this.p.copy(at); if (on) { on.updateWorldMatrix(true, false); on.worldToLocal(this.p); } }
  drop() { this.set = false; this.on = null; }
  get(o: Vector3): Vector3 { o.copy(this.p); if (this.on) { this.on.updateWorldMatrix(true, false); o.applyMatrix4(this.on.matrixWorld); } return o; }
  /** Same deck, new space: nothing to do. New deck: only the pins that were riding on the old one go with it. */
  get rides() { return this.on; }
}
const V = new Vector3(), W = new Vector3(), TURN = new Quaternion(), IN = new Matrix4(), D = new Float64Array(16), SEAT: Partial<Record<Stance, number>> = { sit: 0.45, perch: 0.6, lie: 0.46, drive: 0.47 };
const HELD: Record<HeldKind, Hold> = { page: 'page', tray: 'palm', tool: 'wrap', pen: 'pinch', cup: 'wrap', small: 'pinch', hook: 'hook', palm: 'palm', box: 'palm' };

/** A thing in a hand, and how it lies there. */
class Grasp {
  readonly node = new Group(); thing: Object3D | null = null; grip: Grip | undefined; held: Held | null = null; private q = new Float64Array(4); private o = new Float64Array(3); /** from the thumb to the forefinger, when something hangs between them */ private line = new Float64Array(3);
  constructor(release: () => void) {
    this.node.matrixAutoUpdate = false;
    // A prop is one object. Being taken by the next hand, or put in a
    // pocket, must also end the old grip, even before the next update.
    this.node.addEventListener('childremoved', ({ child }) => {
      if (child !== this.thing) return;
      this.thing = null; this.grip = undefined; this.held = null;
      release();
    });
  }
  take(thing: Object3D | null, grip: Grip | undefined, p: Puppet, s: 0 | 1, pads: Pads | null): Held | null {
    if (this.thing && this.thing !== thing && this.thing.parent === this.node) this.node.remove(this.thing); this.thing = thing; this.grip = grip; this.held = null; if (!thing) return null;
    if (thing.parent !== this.node) this.node.add(thing);
    this.node.matrix.identity(); this.node.matrixWorld.identity(); const G = gauge(thing, grip), { x, box } = G, slip = G.sort === 'slip', coin = G.sort === 'coin', m = p.mitts[s], /** a sheet or a book, made with one edge at its origin and the other at grip2 */ leaf = !!G.grip2 && !slip && (G.sort === 'page' || G.sort === 'cup' && !grip && G.z < 0.06 && Math.min(x, G.y) > G.z * 2.4), far = box.min.x + 0.012, wide = -far * 190000 / p.body.hand, /** made from the top down: a lantern, a sock */ hung = !grip && !leaf && !slip && box.max.y < 0.03 && box.min.y < -0.09, thick = Math.min(x, G.z) > 0.11, rim = G.sort === 'cup' && !grip && G.z < 0.05 && (box.max.x < 0.01 || box.min.x > -0.01), k: HeldKind = slip || leaf || rim ? 'page' : coin ? (grip === 'palm' ? 'palm' : 'small') : hung && G.z < 0.03 ? 'small' : hung && Math.abs(box.min.z + box.max.z) < 0.04 ? 'hook' : G.sort === 'cup' && thick ? 'tray' : G.sort as HeldKind;
    const h: Held = { kind: k, slip, curl: slip ? 'pinch' : grip && grip !== 'open' && k !== 'page' && k !== 'pen' ? grip : HELD[k], both: k === 'box' || k === 'page' && !slip && !rim && (leaf ? wide > 150 : x > 0.3), plumb: k === 'hook' || hung && k === 'small', half: leaf ? -far / 2 : x / 2, side: 0, tip: k === 'tool' || k === 'pen' ? Math.max(0, box.max.x) : k === 'hook' && hung ? 1 : 0 }; this.held = h;
    // How far along the hand the edge lies: in the crook of the thumb, or a little further out so that the fingers of two hands do not meet behind it.
    if (leaf) h.tip = h.both ? clamp(195 - wide / 2, 88, 106) : 88;
    // Which way its axes go, on the hand as it is modelled: along the fingers a, towards the thumb c, out of the back n.
    const { a, c, n } = m, S = m.s, set = (xa: number, xc: number, xn: number, ya: number, yc: number, yn: number) => { for (let i = 0; i < 3; i++) { D[i] = a[i] * xa + c[i] * xc + n[i] * xn; D[3 + i] = a[i] * ya + c[i] * yc + n[i] * yn; } const l = Math.hypot(D[0], D[1], D[2]); for (let i = 0; i < 3; i++) D[i] /= l; const d = D[0] * D[3] + D[1] * D[4] + D[2] * D[5]; for (let i = 0; i < 3; i++) D[3 + i] -= d * D[i]; const e = Math.hypot(D[3], D[4], D[5]); for (let i = 0; i < 3; i++) D[3 + i] /= e; qxy(this.q, 0, D[0], D[1], D[2], D[3], D[4], D[5]); }, at = (A: number, C: number, N: number) => m.plan(A, C, N, this.o, 0);
    const bite = k === 'small' && thing.getObjectByName('bread.bite');
    switch (k) {
      case 'tool': { const slant = thing.getObjectByName('brush.end') ? BRUSH.across : 0, sb = Math.sin(slant), cb = Math.cos(slant); set(sb, cb, 0, -cb, sb, 0); at(80, 0, -29); break; } case 'cup': set(0, 0, 1, 0, 1, 0); at(84, 4, -30); break; case 'page': set(S, 0, 0, 0, 1, 0); at(h.tip || 104, 22, -26); if (leaf && !s) for (let i = 0; i < 3; i++) this.o[i] -= far * S * a[i] - G.grip2!.position.z * n[i]; /* a left hand has the left edge */ break;
      case 'pen': set(PEN[0], PEN[1], PEN[2], 0.5, 0.2, 0.8); at(128, 14, -52); break; case 'small': set(bite ? -1 : S, 0, 0, 0, 1, 0); at(132, 16, -50); break; case 'hook': set(0, 1, 0, 0, 0, 1); at(92, 0, -26); break; default: if (coin) { set(0, -S, 0, 1, 0, 0); at(70, -4, -16); } else { set(1, 0, 0, 0, 0, -1); at(74, -4, -15 - Math.max(0, -box.min.y * 1000) * 190 / p.body.hand); const r = thing.getObjectByName('rest'); if (r && k === 'tray') { qput(this.q, 0, r.position.x, 0, r.position.z, D, 0); for (let i = 0; i < 3; i++) this.o[i] -= D[i]; } } }
    if (k === 'box') { const [a, b] = flanks(thing, box); h.half = (b - a) / 2; h.side = (a + b) / 2; }
    if (slip) { // on from the ends of thumb and finger, away from the palm
      const g = CURL.pinch; m.tool('pinch', g, 0, this.o, 0); m.pinching(g, 0, D, 0); const x = [D[0], D[1], D[2]], z = [D[3], D[4], D[5]]; qxy(this.q, 0, x[0], x[1], x[2], z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]); for (let i = 0; i < 3; i++) this.o[i] -= x[i] * (box.min.x + 0.013);
    }
    if (k === 'small' || k === 'pen') { m.tool('pinch', CURL[h.curl], 0, this.o, 0); if (h.plumb) { m.pinching(CURL[h.curl], 0, D, 0); const up = [0, 1, 2].map(i => n[i] * 0.7 - a[i] * 0.7); let z = [-D[3], -D[4], -D[5]]; /* the long side of it away from the palm */ if (((up[1] * z[2] - up[2] * z[1]) * a[0] + (up[2] * z[0] - up[0] * z[2]) * a[1] + (up[0] * z[1] - up[1] * z[0]) * a[2] > 0) !== (box.max.x > -box.min.x)) z = z.map(e => -e); const x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]], l = Math.hypot(...x), L = Math.hypot(...z), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]].map(e => e / l / L); this.line.set(z); for (let i = 0; i < 3; i++) this.o[i] += y[i] * Math.min(0.016, -box.min.y * 0.2); /* well in from the edge */ qxy(this.q, 0, x[0] / l, x[1] / l, x[2] / l, y[0], y[1], y[2]); } }
    if (pads && k !== 'box') h.close = pads.hold(thing, slip ? 'small' : k, this.q, this.o, CURL[h.curl], coin);
    if (bite) {
      const { x, y, z } = bite.position;
      h.bite = new Float64Array(3);
      qput(this.q, 0, x, y, z, h.bite, 0);
      for (let i = 0; i < 3; i++) h.bite[i] += this.o[i];
    }
    return h;
  }
  /** Follow the hand. M is column by column, root space. */
  follow(p: Puppet, s: 0 | 1): void {
    const h = this.held; if (!h) return; const { Q, P } = p.rig, b = (s ? B.handR : B.handL), e = this.node.matrix.elements; if (h.kind === 'box') { const l = B.handL, r = B.handR; mid(p, l, r, h.side, e); this.node.matrixWorldNeedsUpdate = true; return; }
    qput(Q, b * 4, this.o[0], this.o[1], this.o[2], D, 0); if (h.plumb) { const small = h.kind === 'small', m = small ? this.line : p.mitts[s].c; qput(Q, b * 4, m[0], m[1], m[2], D, 4); const l = Math.hypot(D[4], D[6]) || 1; qxy(D, 8, (small ? D[6] : D[4]) / l, 0, (small ? -D[4] : D[6]) / l, 0, 1, 0); } else qmul(D, 8, Q, b * 4, this.q, 0);
    const x = D[8], y = D[9], z = D[10], w = D[11]; e[0] = 1 - 2 * (y * y + z * z); e[1] = 2 * (x * y + w * z); e[2] = 2 * (x * z - w * y); e[4] = 2 * (x * y - w * z); e[5] = 1 - 2 * (x * x + z * z); e[6] = 2 * (y * z + w * x); e[8] = 2 * (x * z + w * y); e[9] = 2 * (y * z - w * x); e[10] = 1 - 2 * (x * x + y * y); e[12] = P[b * 3] + D[0]; e[13] = P[b * 3 + 1] + D[1]; e[14] = P[b * 3 + 2] + D[2]; this.node.matrixWorldNeedsUpdate = true;
  }
}
/** What is it that is played? It says so itself, in the names of the places where the hands go. */
function tuneOf(thing: Object3D): Tune | null { let t: Tune | null = null; thing.traverse(o => { const m = /^(tuba|clarinet|case)\./.exec(o.name); if (m) t = m[1] as Tune; }); return t; }
/** Something big, between two palms, kept level. */
function mid(p: Puppet, l: number, r: number, side: number, e: number[]): void { const P = p.rig.P, m = p.mitts, Q = p.rig.Q; m[0].plan(64, -2, -14, D, 0); qput(Q, l * 4, D[0], D[1], D[2], D, 3); m[1].plan(64, -2, -14, D, 0); qput(Q, r * 4, D[0], D[1], D[2], D, 6); const ax = P[l * 3] + D[3], ay = P[l * 3 + 1] + D[4], az = P[l * 3 + 2] + D[5], bx = P[r * 3] + D[6], by = P[r * 3 + 1] + D[7], bz = P[r * 3 + 2] + D[8], dx = ax - bx, dz = az - bz, n = Math.hypot(dx, dz) || 1, c = dx / n, s = -dz / n; e[0] = c; e[1] = 0; e[2] = -s; e[4] = 0; e[5] = 1; e[6] = 0; e[8] = s; e[9] = 0; e[10] = c; e[12] = (ax + bx) / 2 - c * side; e[13] = (ay + by) / 2 - 0.02; e[14] = (az + bz) / 2 + s * side; }
/** How wide it is where two palms would go: not at its widest, which may be a shelf above them or a foot below. */
function flanks(thing: Object3D, box: Box3): [number, number] {
  let a = 9, b = -9; const v = new Vector3(), one = (g: BufferGeometry, m: Matrix4) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); if (Math.abs(v.y - 0.02) > 0.06 || Math.abs(v.z) > 0.08) continue; a = Math.min(a, v.x); b = Math.max(b, v.x); } }; thing.traverse(o => { if (o instanceof Mesh) one(o.geometry, o.matrixWorld); }); return b - a > 0.06 ? [Math.max(a, box.min.x), Math.min(b, box.max.x)] : [box.min.x, box.max.x];
}

export type MakeOptions = SculptOptions;
export interface Person extends Figure {
  /** How much open sky reaches them: 1 outdoors, about .3 in a room. */ sky(k: number): void;
  /** A wheel that is not where wheels usually are (metres from the root, tilt 0 flat .. 90 degrees upright), and how far round it is. */ wheel(at: { y: number; z: number; r: number; tilt: number } | null): void; steer(angle: number): void;
  ghost(k: number): void; hideHead(on: boolean): void; along(seconds: number | null): void;
  /** For tests and for the curious. */ readonly puppet: Puppet; readonly mesh: SkinnedMesh; readonly triangles: number;
}

/** Shaped already, or shaped here and now, or, when the files that people are made of have not arrived yet, a little later. */
export function makeFigure(opt: MakeOptions, made?: Sculpted): Person { return new Somebody(opt, made ?? (needs(opt).every(has) ? sculpt(opt) : null)); }
const NOBODY = new SkinnedMesh();

// The timetable is folded along +X and droops below the mouth.
const FOLD = new Quaternion().setFromRotationMatrix(new Matrix4().set(
  0, 1, 0, 0,
  -.6, 0, .8, 0,
  .8, 0, .6, 0,
  0, 0, 0, 1,
));
class Somebody implements Person {
  private paper?: Object3D;
  bite(paper: Object3D) {
    this.root.add(paper);
    this.paper = paper;
    this.lips();
  }
  private lips() {
    const leaf = this.paper;
    if (!leaf || leaf.parent !== this.root) { this.paper = undefined; return; }
    const p = this.puppet;
    mouth(p, D, 0, 0);
    leaf.quaternion.fromArray(p.rig.Q, B.head * 4).multiply(FOLD);
    // The edge is 26 mm back from the grip. Bring 3 mm between the lips.
    leaf.position.set(D[0], D[1], D[2]).addScaledVector(V.set(1, 0, 0).applyQuaternion(leaf.quaternion), .023);
  }
  readonly root = new Group(); height!: number; puppet!: Puppet; triangles = 0; groundAt?: Figure['groundAt']; footfall?: Figure['footfall'];
  private shell: Shell | null = null; private joints!: Joints; private readonly opt: MakeOptions; private hands: [Grasp, Grasp] = [new Grasp(() => this.puppet.hold(0, null)), new Grasp(() => this.puppet.hold(1, null))]; private at = new Pin(); private look = new Pin(); private go: [Pin, Pin] = [new Pin(), new Pin()]; private home: Object3D | null = null; private step = new Vector3(); private gone = 0; private air = 1; private over = false; private made: Sculpted | null = null; private feel: [Pads | null, Pads | null] = [null, null]; /** what they are playing, on the body and not in a hand; and how finely it was cut when the hands were last laid on it */ private tune = new Group(); private cut = 0;
  constructor(opt: MakeOptions, made: Sculpted | null) {
    this.opt = opt; this.root.name = 'person'; for (const h of this.hands) this.root.add(h.node); this.tune.matrixAutoUpdate = false; this.root.add(this.tune); this.embody(made ?? rough(opt), !!made); this.puppet.update(0); this.seat();
    if (!made) void this.wait();
  }
  /** Asked for again and again until it is there: somebody without a body is worse than a slow line. */
  private async wait(): Promise<void> {
    for (let n = 0; !this.over; n++) {
      try { await bring(needs(this.opt)); break; }
      catch { await new Promise(f => setTimeout(f, Math.min(8000, 400 * 2 ** n))); }
    }
    if (this.over) return;
    const was = this.puppet;
    this.embody(sculpt(this.opt), true);
    this.puppet.become(was);
    for (const i of [0, 1] as const) {
      const g = this.hands[i], t = g.thing;
      if (t) this.puppet.hold(i, g.take(t, g.grip, this.puppet, i, this.pads(i)));
    }
    this.rejoin(was, this.tune.children[0]);
    this.update(0);
  }
  /** Refit to the new hands and lap at the same point in the lift. */
  private rejoin(was: Puppet, instrument?: Object3D) {
    if (!was.play || !instrument) return;
    this.cut = 0;
    this.plays(instrument);
    this.puppet.play!.up = was.play.up;
  }
  /** The skin of a hand, looked up the first time there is something to put in it. */
  private pads(s: 0 | 1): Pads | null { return this.made ? this.feel[s] ??= new Pads(this.made, this.puppet.mitts[s], this.puppet.rig.J) : null; }
  private embody(made: Sculpted, whole: boolean): void {
    this.made = whole ? made : null; this.feel = [null, null];
    this.height = made.height; this.triangles = made.triangles[0] + made.triangles[1] + made.triangles[2] || made.triangles[3]; const l: Look = this.opt.look; if (whole) { const s = this.shell = new Shell(made, l); this.joints = s.joints; s.node.traverse(o => { o.layers.mask = this.root.layers.mask; }); s.sky(this.air); s.ghost(this.gone); s.mesh.visible = this.gone < 0.995; this.root.add(s.node); } else this.joints = new Joints();
    const p = this.puppet = new Puppet(made, this.joints.boneMatrices!, this.opt.seed); p.wear(l.feet, !!l.hat, l.legs === 'skirt' || l.top === 'dress' ? 1 : l.top === 'nightshirt' || l.top === 'raincoat' ? 0.5 : l.top === 'apron' ? 0.3 : 0);
    p.ground = (x, z, near) => this.groundAt ? this.groundAt(x, z, near) : near; p.sense = this.sense; p.stepped = (s, x, y, z, speed) => { if (!this.footfall) return; this.step.set(x, y, z); const q = this.root.parent; if (q) { q.updateWorldMatrix(true, false); this.step.applyMatrix4(q.matrixWorld); } this.footfall(s ? 'R' : 'L', this.step, speed); };
  }
  get mesh(): SkinnedMesh { return this.shell?.mesh ?? NOBODY; }
  // ---- spaces
  private seat() { const p = this.puppet; this.root.position.set(p.x, p.y, p.z); this.root.quaternion.set(0, Math.sin(p.yaw / 2), 0, Math.cos(p.yaw / 2)); }
  /** Somebody has moved us to another deck since we last looked. */
  private adopt() { const q = this.root.parent; if (q === this.home) return; const old = this.home; this.home = q; if (!old || !q) return; old.updateWorldMatrix(true, false); q.updateWorldMatrix(true, false); IN.copy(q.matrixWorld).invert().multiply(old.matrixWorld); this.puppet.moved(IN.elements); this.seat(); }
  /** Everything anybody has pointed at, in the space of the root as it is now. */
  private sense = () => {
    const q = this.root.parent; if (q) { q.updateWorldMatrix(true, false); IN.copy(q.matrixWorld).invert(); } else IN.identity(); const p = this.puppet; this.find(this.at, p.at); this.find(this.look, p.look); for (let i = 0; i < 2; i++) { const g = this.go[i]; this.find(g, p.go[i]); if (g.set && !p.go[i].on && p.goW[i] <= 0) g.drop(); }
  };
  private find(pin: Pin, a: Aim) { if (!pin.set) return; pin.get(V).applyMatrix4(IN); const p = this.puppet, x = V.x - p.x, z = V.z - p.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw); a.p[0] = x * c - z * s; a.p[1] = V.y - p.y; a.p[2] = x * s + z * c; }
  /** Near things are taken to be on the same deck as the person, unless told otherwise. */
  private rider(at: Vector3, opt: Riding | undefined, within: number): Object3D | null { if (opt?.on) return opt.on; const q = this.root.parent; if (!q) return null; this.root.updateWorldMatrix(true, false); W.setFromMatrixPosition(this.root.matrixWorld); return Math.hypot(at.x - W.x, at.z - W.z) < within ? q : null; }

  // ---- the contract
  resume(previous: Figure): boolean {
    if (!(previous instanceof Somebody)) return false;
    this.adopt();
    this.at = previous.at; this.look = previous.look; this.go = previous.go;
    this.puppet.become(previous.puppet);
    this.rejoin(previous.puppet, previous.tune.children[0]);
    const s = this.puppet.h, held = previous.hands[s];
    if (held.held?.bite) this.hold(s ? 'R' : 'L', held.thing, 'pinch');
    this.ghost(previous.gone);
    this.update(0);
    return true;
  }
  place(at: Vector3, face: number, stance: Stance = 'stand', seat?: number) { this.adopt(); const p = this.puppet, d = Math.hypot(at.x - p.x, at.z - p.z); p.place(at.x, at.y, at.z, face, stance, seat ?? SEAT[stance] ?? 0, p.since < 1.4 && d < 0.95 && Math.abs(at.y - p.y) < 0.6); if (p.since >= 1.4 || d >= 0.95) { this.at.drop(); p.at.on = false; } this.update(0); /* pose them now: somebody may look before the next update */ }
  stance(s: Stance, seat?: number, seconds = 0.8) { this.adopt(); this.puppet.stance(s, seat ?? SEAT[s] ?? 0, seconds); }
  walk(path: Vector3[], gait: Gait = 'walk', metresPerSecond?: number): number { this.adopt(); if (!path.length) return 0; const l: number[] = []; for (const p of path) l.push(p.x, p.y, p.z); const t = this.puppet.walk(l, gait, metresPerSecond); this.update(0); return t; }
  get offeredHand(): Side | undefined {
    const p = this.puppet;
    return p.actName === 'palm' ? (p.h ? 'R' : 'L') : undefined;
  }
  get walking() { return this.puppet.mode !== 0 && !this.puppet.spinning; }
  along(seconds: number | null) { this.adopt(); this.puppet.along(seconds); }
  stop() { this.adopt(); this.puppet.halt(); }
  turn(face: number, seconds?: number) { this.adopt(); this.puppet.face(face, seconds ?? 0.6 * this.puppet.mind.heart.pace(TURNING)); }
  gaze(at: Vector3 | null, opt?: Riding) { if (!at) { this.look.drop(); this.puppet.look.on = false; return; } this.look.put(at, this.rider(at, opt, 3)); this.puppet.look.on = true; }
  heed(seconds: number) { this.puppet.mind.heed(seconds); }
  /** Something too big for one hand is not in a hand at all: it hangs in front of somebody, on the same root. Where its two sides are. */
  private burden(): Float64Array | null {
    const own = new Set<Object3D>([this.hands[0].node, this.hands[1].node, this.tune, ...(this.shell ? [this.shell.node] : [])]), v = new Vector3(); for (const o of this.root.children) {
      if (own.has(o) || !o.visible || Math.abs(o.position.x) > 0.3 || o.position.z < 0.15) continue; this.root.updateWorldMatrix(true, true); IN.copy(this.root.matrixWorld).invert(); const pts: number[] = []; let low = 9, top = -9; o.traverse(e => { if (!(e instanceof Mesh)) return; const p = (e.geometry as BufferGeometry).getAttribute('position'), M = IN.clone().multiply(e.matrixWorld), step = Math.max(1, Math.floor(p.count / 4000)); for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(M); pts.push(v.x, v.y, v.z); low = Math.min(low, v.y); top = Math.max(top, v.y); } }); if (!pts.length) continue;
      const y = low + Math.min(0.11, (top - low) * 0.4); let a = 9, b = -9, n = 9, f = -9; for (const all of [false, true]) { if (b > a) break; for (let i = 0; i < pts.length; i += 3) if (all || Math.abs(pts[i + 1] - y) < 0.07 || top - low > 0.2 && pts[i + 1] < y) { a = Math.min(a, pts[i]); b = Math.max(b, pts[i]); n = Math.min(n, pts[i + 2]); f = Math.max(f, pts[i + 2]); } } if (b - a > 0.08) return Float64Array.of(a, b, y, n + (f - n) * 0.45);
    } return null;
  }
  act(name: Doing, opt: ActOptions & Riding & { at?: Vector3; supper?: Object3D } = {}): number {
    this.adopt();
    const p = this.puppet;
    if (p.held[p.h]?.bite) this.hold(p.h ? 'R' : 'L', null);
    p.load = (name as string) === 'carry' ? this.burden() : null;
    this.kids = this.root.children.length;
    if (opt.at) { this.at.put(opt.at, this.rider(opt.at, opt, 1.4)); p.at.on = true; this.sense(); }
    else { this.at.drop(); p.at.on = false; }
    const t = p.do(name, opt);
    // The roll belongs to this one meal. Never supplant a prop someone was given.
    if (opt.supper && name === 'eat' && !p.play && !p.held[0] && !p.held[1]) {
      this.hold(p.h ? 'R' : 'L', opt.supper, 'pinch');
      this.update(0);
    }
    return t;
  }
  reach(hand: Side, at: Vector3 | null, seconds = 0.6, opt?: Riding) { this.adopt(); const i = hand === 'L' ? 0 : 1; if (at) this.go[i].put(at, this.rider(at, opt, 1.4)); this.puppet.reach(i, !!at, seconds); if (at) this.sense(); }
  /** An instrument belongs to the body: it hangs from the root, and both hands and the mouth go to it (band.ts). */
  private plays(thing: Object3D | null): void {
    const n = this.tune, p = this.puppet; if (n.children[0] !== thing) n.clear(); if (!thing) { p.play = null; this.cut = 0; return; } const kind = tuneOf(thing)!, at: Record<string, [number, number, number]> = {}, pts: number[] = [], was = p.play?.kind === kind ? p.play : null; n.add(thing); n.matrix.identity(); n.matrixWorld.identity(); thing.updateWorldMatrix(false, true); let cut = 0;
    thing.traverse(o => { if (o.name.startsWith(kind + '.')) { V.setFromMatrixPosition(o.matrixWorld); at[o.name.slice(kind.length + 1)] = [V.x, V.y, V.z]; } if (!(o instanceof Mesh) || !o.visible) return; const g = o.geometry as BufferGeometry, q = g.getAttribute('position'); cut += (g.index?.count ?? q.count) / 3; for (let i = 0; i < q.count; i++) { V.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); pts.push(V.x, V.y, V.z); } });
    const now = p.play = new Played(kind, at, pts, this.made, p.play); if (was && cut <= this.cut) now.like(was); else { this.cut = cut; now.fit(p, (s, k, q, o, curl, way) => { const h = this.pads(s), g = h?.hold(thing, k, q, o, CURL[curl], false, way); return h && g ? { g, each: h.each(g) } : null; }); } if (p.clock - p.placed < 0.1) this.update(0); this.bear();
  }
  private bear(): void { const t = this.puppet.play; if (!t) return; this.tune.matrix.makeRotationFromQuaternion(TURN.set(t.q[0], t.q[1], t.q[2], t.q[3])).setPosition(t.o[0], t.o[1], t.o[2]); this.tune.matrixWorldNeedsUpdate = true; }
  hold(hand: Side, thing: Object3D | null, grip?: Grip) { if (thing && tuneOf(thing)) { this.plays(thing); return; } if (!thing && hand === 'R' && this.puppet.play) this.plays(null); const i = hand === 'L' ? 0 : 1; this.puppet.hold(i, this.hands[i].take(thing, grip, this.puppet, i, thing && this.pads(i))); this.hands[i].follow(this.puppet, i); }
  speak(seconds: number, energy = 0.6, text?: string) { this.puppet.speak(seconds, clamp(energy, 0, 1), text); }
  mood(m: { ease?: number; joy?: number; tired?: number; wary?: number; feel?: Feel | null; much?: number }) { const o = this.puppet.mood; for (const k of ['ease', 'joy', 'tired', 'wary'] as const) if (m[k] !== undefined) o[k] = clamp(m[k]!, -1, 1); if (m.feel !== undefined) { o.feel = m.feel; o.much = m.much ?? 1; } else if (m.much !== undefined) o.much = m.much; this.puppet.mind.moved(this.puppet.clock - this.puppet.placed < 0.1); }
  point(name: 'eyes' | 'handL' | 'handR' | 'chest' | 'pocket' | 'crown', out = new Vector3()): Vector3 {
    const p = this.puppet, r = p.rig, J = r.J, e = p.eye; switch (name) { case 'eyes': r.spot(B.head, 0, e[1], e[2], D, 0); break; case 'crown': r.spot(B.head, 0, this.height, J[B.head * 3 + 2], D, 0); break; case 'chest': r.spot(B.chest, 0, J[B.chest * 3 + 1] + 0.06 * p.u, p.belly(J[B.chest * 3 + 1]), D, 0); break; case 'pocket': r.spot(B.hips, -0.13 * p.u, r.hip + 0.02 * p.u, 0.07 * p.u, D, 0); break; default: { const i = name === 'handL' ? 0 : 1, b = i ? B.handR : B.handL; p.mitts[i].plan(80, 0, -20, D, 4); r.spot(b, J[b * 3] + D[4], J[b * 3 + 1] + D[5], J[b * 3 + 2] + D[6], D, 0); } }
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw); out.set(p.x + D[0] * c + D[2] * s, p.y + D[1], p.z - D[0] * s + D[2] * c); const q = this.root.parent; if (q) { q.updateWorldMatrix(true, false); out.applyMatrix4(q.matrixWorld); } return out;
  }
  sole(side: Side, heel: Vector3, toe: Vector3): number {
    const p = this.puppet, r = p.rig, foot = side === 'L' ? B.footL : B.footR;
    const end = side === 'L' ? B.toeL : B.toeR, z = r.J[foot * 3 + 2];
    // Keep the endpoints just inside the shoe. Use the toe joint separately
    // so the shadow stays down at push-off while the heel comes up.
    r.spot(foot, r.J[foot * 3], 0, z - p.body.heel * .46, D);
    r.spot(end, r.J[end * 3], 0, z + p.body.tip * .79, D, 3);
    const m = this.root.matrixWorld;
    heel.fromArray(D, 0).applyMatrix4(m);
    toe.fromArray(D, 3).applyMatrix4(m);
    return 1 - this.gone;
  }
  sky(k: number) { this.air = k; this.shell?.sky(k); }
  wheel(at: { y: number; z: number; r: number; tilt: number } | null) { this.puppet.wheel = at && { y: at.y, z: at.z, r: at.r, tilt: at.tilt * Math.PI / 180 }; } steer(angle: number) { this.puppet.steer = angle; }
  ghost(k: number) { if (k === this.gone) return; this.gone = k; const s = this.shell; if (s) { s.ghost(k); s.mesh.visible = k < 0.995; } for (const h of this.hands) h.node.visible = k < 0.5; this.tune.visible = k < 0.5; }
  hideHead(on: boolean) { this.puppet.hideHead = on; }
  private kids = 0;
  update(dt: number) {
    this.adopt();
    const p = this.puppet;
    if (p.held[p.h]?.bite && (p.actName !== 'eat' || p.pose !== 'sit' || p.mode !== 0)) this.hold(p.h ? 'R' : 'L', null);
    if (this.puppet.actName === 'carry' && this.root.children.length !== this.kids) { /* what they carry may be put beside them later than they are told to carry it */ this.kids = this.root.children.length; this.puppet.load = this.burden(); } this.puppet.update(dt); this.joints.fresh = true; this.shell?.face(this.puppet.mind.face, this.puppet.mind.flush); this.shell?.tick(dt); this.seat(); for (let i = 0; i < 2; i++) if (this.hands[i].held) this.hands[i].follow(this.puppet, i as 0 | 1); this.bear(); if (this.paper) this.lips(); }
  dispose() { this.over = true; if (this.shell) this.shell.dispose(); else this.joints.dispose(); for (const h of this.hands) h.node.clear(); this.tune.clear(); this.paper = undefined; this.root.removeFromParent(); }
}
