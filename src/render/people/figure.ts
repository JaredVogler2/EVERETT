// Somebody, put together: the sculpted skin, the puppet inside it, and the
// thin layer between them and the rest of the town. Decks move, so everything
// that is said in world space is kept with whatever it belongs to and looked
// up again every frame.
import { BufferAttribute, BufferGeometry, DataTexture, DetachedBindMode, FloatType, Group, Matrix4, Quaternion, RGBAFormat, Skeleton, SkinnedMesh, Sphere, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { B, BONES } from './bones.ts';
import type { Lump } from './clay.ts';
import { paintMaterial } from '../paint.ts';
import { PEN, type Hold } from './mitts.ts';
import type { Aim, Held, HeldKind } from './parts.ts';
import { Puppet } from './puppet.ts';
import { clamp, qmul, qput, qxy } from './rig.ts';
import { gauge } from './gauge.ts';
import { sculpt, type Sculpted, type SculptOptions } from './sculpt.ts';
import type { Doing, Figure, Gait, Grip, Riding, Side, Stance } from './types.ts';

export const geometryOf = (l: Lump): BufferGeometry => {
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(l.position, 3)); g.setAttribute('normal', new BufferAttribute(l.normal, 4, true)); g.setAttribute('aColor', new BufferAttribute(l.color, 4, true)); g.setAttribute('aAux', new BufferAttribute(l.aux, 4, true)); g.setAttribute('aUv', new BufferAttribute(l.uv, 2));
  g.setAttribute('skinIndex', new BufferAttribute(l.skinIndex, 4)); g.setAttribute('skinWeight', new BufferAttribute(l.skinWeight, 4, true)); g.setIndex(new BufferAttribute(l.index, 1)); return g;
};

/** Matrices come ready made from the puppet, in the space of the root. All that is left is to hand them over once a frame. */
export class Joints extends Skeleton {
  fresh = true;
  constructor() { super(); const t = new DataTexture(new Float32Array(1024), 16, 16, RGBAFormat, FloatType); this.boneMatrices = t.image.data as unknown as Float32Array; this.boneTexture = t; for (let i = 0; i < 64; i++) this.boneMatrices.set(ONE, i * 16); t.needsUpdate = true; }
  override update(): void { if (this.fresh) { this.boneTexture!.needsUpdate = true; this.fresh = false; } }
}
const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** The town's paint, with four things only people need: they can fade out, grain by grain; their own sleeves keep out of their eyes; their mottling travels with them; and the light round their edges takes the colour of their skin instead of lying on it like chalk. */
export function skinMaterial(indoor = 1): ShaderMaterial {
  const m = paintMaterial({ indoor }); m.uniforms.uGone = { value: 0 }; m.uniforms.uShy = { value: 0 };
  m.fragmentShader = m.fragmentShader.replace('if(vAt.y<uClipY) discard;', 'if(vAt.y<uClipY) discard;\n  float gone=uGone; if(uShy>0.) gone=max(gone,1.-smoothstep(uShy*.62,uShy,distance(vAt,cameraPosition)));\n  if(gone>.004&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<gone) discard;').replace('uniform float uIndoor,', 'uniform float uGone,uShy; varying vec3 vRest; uniform float uIndoor,').replace('float broad=vnoise3(vAt*.62)*.6+vnoise3(vAt*2.3)*.4;', 'float broad=vnoise3(vRest*.9)*.6+vnoise3(vRest*3.1)*.4;')
    .replace('*rimlight*soft*mix(.2,1.,sky);', '*rimlight*soft*mix(.2,1.,sky)*occl*(m==6?mix(vec3(.9),min(albedo*2.4,vec3(1.)),.72):mix(vec3(1.),min(albedo*2.6+.08,vec3(1.)),.86));');
  m.vertexShader = m.vertexShader.replace('varying vec4 vPaint;', 'varying vec3 vRest; varying vec4 vPaint;').replace('vec3 transformed=position;', 'vec3 transformed=position; vRest=position;'); return m;
}

/** A place somebody else named. Kept in the space of whatever it is on. */
class Pin {
  set = false; private on: Object3D | null = null; private p = new Vector3();
  put(at: Vector3, on: Object3D | null) { this.set = true; this.on = on; this.p.copy(at); if (on) { on.updateWorldMatrix(true, false); on.worldToLocal(this.p); } }
  drop() { this.set = false; this.on = null; }
  get(o: Vector3): Vector3 { o.copy(this.p); if (this.on) { this.on.updateWorldMatrix(true, false); o.applyMatrix4(this.on.matrixWorld); } return o; }
  /** Same deck, new space: nothing to do. New deck: only the pins that were riding on the old one go with it. */
  get rides() { return this.on; }
}
const V = new Vector3(), W = new Vector3(), IN = new Matrix4(), D = new Float64Array(16), SEAT: Partial<Record<Stance, number>> = { sit: 0.45, perch: 0.6, lie: 0.46, drive: 0.47 };
const HELD: Record<HeldKind, Hold> = { page: 'page', tray: 'palm', tool: 'wrap', pen: 'pinch', cup: 'wrap', small: 'pinch', hook: 'hook', palm: 'palm', box: 'palm' };

/** A thing in a hand, and how it lies there. */
class Grasp {
  readonly node = new Group(); thing: Object3D | null = null; held: Held | null = null; private q = new Float64Array(4); private o = new Float64Array(3);
  constructor() { this.node.matrixAutoUpdate = false; }
  take(thing: Object3D | null, grip: Grip | undefined, p: Puppet, s: 0 | 1): Held | null {
    if (this.thing && this.thing !== thing && this.thing.parent === this.node) this.node.remove(this.thing); this.thing = thing; this.held = null; if (!thing) return null;
    this.node.add(thing); this.node.matrix.identity(); this.node.matrixWorld.identity(); const G = gauge(thing, grip), { x, box } = G, slip = G.sort === 'slip', coin = G.sort === 'coin', m = p.mitts[s], /** a sheet or a book, made with one edge at its origin and the other at grip2 */ leaf = !!G.grip2 && !slip && (G.sort === 'page' || G.sort === 'cup' && !grip && G.z < 0.05 && Math.min(x, G.y) > G.z * 3), far = box.min.x + 0.012, wide = -far * 190000 / p.body.hand, k: HeldKind = slip || leaf ? 'page' : coin ? (grip === 'palm' ? 'palm' : 'small') : G.sort as HeldKind;
    const h: Held = { kind: k, curl: grip && grip !== 'open' && k !== 'page' && k !== 'pen' ? grip : HELD[k], both: k === 'box' || k === 'page' && !slip && (leaf ? wide > 150 : x > 0.3), half: leaf ? -far / 2 : x / 2, tip: k === 'tool' || k === 'pen' ? Math.max(0, box.max.x) : 0 }; this.held = h;
    // How far along the hand the edge lies: in the crook of the thumb, or a little further out so that the fingers of two hands do not meet behind it.
    if (leaf) h.tip = h.both ? clamp(195 - wide / 2, 88, 106) : 88;
    // Which way its axes go, on the hand as it is modelled: along the fingers a, towards the thumb c, out of the back n.
    const { a, c, n } = m, S = m.s, set = (xa: number, xc: number, xn: number, ya: number, yc: number, yn: number) => { for (let i = 0; i < 3; i++) { D[i] = a[i] * xa + c[i] * xc + n[i] * xn; D[3 + i] = a[i] * ya + c[i] * yc + n[i] * yn; } const l = Math.hypot(D[0], D[1], D[2]); for (let i = 0; i < 3; i++) D[i] /= l; const d = D[0] * D[3] + D[1] * D[4] + D[2] * D[5]; for (let i = 0; i < 3; i++) D[3 + i] -= d * D[i]; const e = Math.hypot(D[3], D[4], D[5]); for (let i = 0; i < 3; i++) D[3 + i] /= e; qxy(this.q, 0, D[0], D[1], D[2], D[3], D[4], D[5]); }, at = (A: number, C: number, N: number) => m.plan(A, C, N, this.o, 0);
    switch (k) {
      case 'tool': set(0, 1, 0, -1, 0, 0); at(80, 0, -29); break; case 'cup': set(0, 0, 1, 0, 1, 0); at(84, 4, -30); break; case 'page': if (slip) set(0.86, 0.5, 0, -0.5, 0.86, 0); else set(S, 0, 0, 0, 1, 0); at(h.tip || 104, 22, -26); if (leaf && !s) for (let i = 0; i < 3; i++) this.o[i] -= far * S * a[i] - G.grip2!.position.z * n[i]; /* a left hand has the left edge */ break;
      case 'pen': set(PEN[0], PEN[1], PEN[2], 0.5, 0.2, 0.8); at(128, 14, -52); break; case 'small': set(S, 0, 0, 0, 1, 0); at(132, 16, -50); break; case 'hook': set(S, 0, 0, 0, 1, 0); at(92, 0, -26); break; default: if (coin) { set(0, -S, 0, 1, 0, 0); at(70, -4, -16); } else { set(1, 0, 0, 0, 0, -1); at(74, -4, -15 - Math.max(0, -box.min.y * 1000) * 190 / p.body.hand); } }
    return h;
  }
  /** Follow the hand. M is column by column, root space. */
  follow(p: Puppet, s: 0 | 1): void {
    const h = this.held; if (!h) return; const { Q, P } = p.rig, b = (s ? B.handR : B.handL), e = this.node.matrix.elements; if (h.kind === 'box') { const l = B.handL, r = B.handR; mid(p, l, r, e); this.node.matrixWorldNeedsUpdate = true; return; }
    qput(Q, b * 4, this.o[0], this.o[1], this.o[2], D, 0); if (h.kind === 'hook') { const m = p.mitts[s], g = p.rig; void g; qput(Q, b * 4, m.a[0], m.a[1], m.a[2], D, 4); const l = Math.hypot(D[4], D[6]) || 1; D[8] = 0; D[9] = 0; D[10] = 0; D[11] = 1; qxy(D, 8, D[6] / l, 0, -D[4] / l, 0, 1, 0); } else qmul(D, 8, Q, b * 4, this.q, 0);
    const x = D[8], y = D[9], z = D[10], w = D[11]; e[0] = 1 - 2 * (y * y + z * z); e[1] = 2 * (x * y + w * z); e[2] = 2 * (x * z - w * y); e[4] = 2 * (x * y - w * z); e[5] = 1 - 2 * (x * x + z * z); e[6] = 2 * (y * z + w * x); e[8] = 2 * (x * z + w * y); e[9] = 2 * (y * z - w * x); e[10] = 1 - 2 * (x * x + y * y); e[12] = P[b * 3] + D[0]; e[13] = P[b * 3 + 1] + D[1]; e[14] = P[b * 3 + 2] + D[2]; this.node.matrixWorldNeedsUpdate = true;
  }
}
/** Something big, between two palms, kept level. */
function mid(p: Puppet, l: number, r: number, e: number[]): void { const P = p.rig.P, m = p.mitts, Q = p.rig.Q; m[0].plan(70, 0, -16, D, 0); qput(Q, l * 4, D[0], D[1], D[2], D, 3); m[1].plan(70, 0, -16, D, 0); qput(Q, r * 4, D[0], D[1], D[2], D, 6); const ax = P[l * 3] + D[3], ay = P[l * 3 + 1] + D[4], az = P[l * 3 + 2] + D[5], bx = P[r * 3] + D[6], by = P[r * 3 + 1] + D[7], bz = P[r * 3 + 2] + D[8], dx = ax - bx, dz = az - bz, n = Math.hypot(dx, dz) || 1, c = dx / n, s = -dz / n; e[0] = c; e[1] = 0; e[2] = -s; e[4] = 0; e[5] = 1; e[6] = 0; e[8] = s; e[9] = 0; e[10] = c; e[12] = (ax + bx) / 2; e[13] = (ay + by) / 2 - 0.02; e[14] = (az + bz) / 2; }

export type MakeOptions = SculptOptions;
export interface Person extends Figure {
  /** How much open sky reaches them: 1 outdoors, about .3 in a room. */ sky(k: number): void;
  /** A wheel that is not where wheels usually are (metres from the root, tilt 0 flat .. 90 degrees upright), and how far round it is. */ wheel(at: { y: number; z: number; r: number; tilt: number } | null): void; steer(angle: number): void;
  ghost(k: number): void; hideHead(on: boolean): void;
  /** For tests and for the curious. */ readonly puppet: Puppet; readonly mesh: SkinnedMesh; readonly triangles: number;
}

export function makeFigure(opt: MakeOptions, made?: Sculpted): Person { return new Somebody(opt, made ?? sculpt(opt)); }

class Somebody implements Person {
  readonly root = new Group(); readonly height: number; readonly puppet: Puppet; readonly mesh: SkinnedMesh; readonly triangles: number; groundAt?: Figure['groundAt']; footfall?: Figure['footfall'];
  private mat: ShaderMaterial; private joints = new Joints(); private hands: [Grasp, Grasp] = [new Grasp(), new Grasp()]; private at = new Pin(); private look = new Pin(); private go: [Pin, Pin] = [new Pin(), new Pin()]; private home: Object3D | null = null; private step = new Vector3(); private gone = 0;
  constructor(opt: MakeOptions, made: Sculpted) {
    this.height = made.height; const g = geometryOf(made.lump); this.triangles = made.lump.index.length / 3; this.mat = skinMaterial(); this.puppet = new Puppet(made, this.joints.boneMatrices!, opt.seed); const p = this.puppet, l = opt.look; p.wear(l.feet, !!l.hat, l.legs === 'skirt' || l.top === 'dress' ? 1 : l.top === 'nightshirt' || l.top === 'raincoat' ? 0.5 : l.top === 'apron' ? 0.3 : 0);
    const m = this.mesh = new SkinnedMesh(g, this.mat); m.bindMode = DetachedBindMode; m.skeleton = this.joints; m.castShadow = m.receiveShadow = true; m.boundingSphere = new Sphere(new Vector3(0, this.height * 0.55, 0), this.height * 0.95); g.boundingSphere = m.boundingSphere; this.root.add(m); for (const h of this.hands) this.root.add(h.node); this.root.name = 'person';
    p.ground = (x, z, near) => this.groundAt ? this.groundAt(x, z, near) : near; p.sense = this.sense; p.stepped = (s, x, y, z, speed) => { if (!this.footfall) return; this.step.set(x, y, z); const q = this.root.parent; if (q) { q.updateWorldMatrix(true, false); this.step.applyMatrix4(q.matrixWorld); } this.footfall(s ? 'R' : 'L', this.step, speed); };
    p.update(0); this.seat();
  }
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
  place(at: Vector3, face: number, stance: Stance = 'stand', seat?: number) { this.adopt(); const p = this.puppet, d = Math.hypot(at.x - p.x, at.z - p.z); p.place(at.x, at.y, at.z, face, stance, seat ?? SEAT[stance] ?? 0, p.since < 1.4 && d < 0.95 && Math.abs(at.y - p.y) < 0.6); if (p.since >= 1.4 || d >= 0.95) { this.at.drop(); p.at.on = false; } this.update(0); /* pose them now: somebody may look before the next update */ }
  stance(s: Stance, seat?: number, seconds = 0.8) { this.adopt(); this.puppet.stance(s, seat ?? SEAT[s] ?? 0, seconds); }
  walk(path: Vector3[], gait: Gait = 'walk', metresPerSecond?: number): number { this.adopt(); if (!path.length) return 0; const l: number[] = []; for (const p of path) l.push(p.x, p.y, p.z); const t = this.puppet.walk(l, gait, metresPerSecond); this.update(0); return t; }
  get walking() { return this.puppet.mode !== 0 && !this.puppet.spinning; }
  stop() { this.adopt(); this.puppet.halt(); }
  turn(face: number, seconds = 0.6) { this.adopt(); this.puppet.face(face, seconds); }
  gaze(at: Vector3 | null, opt?: Riding) { if (!at) { this.look.drop(); this.puppet.look.on = false; return; } this.look.put(at, this.rider(at, opt, 3)); this.puppet.look.on = true; }
  act(name: Doing, opt: { hand?: Side; at?: Vector3; seconds?: number; loop?: boolean; strength?: number } & Riding = {}): number { this.adopt(); const p = this.puppet; if (opt.at) { this.at.put(opt.at, this.rider(opt.at, opt, 1.4)); p.at.on = true; this.sense(); } else { this.at.drop(); p.at.on = false; } return p.do(name, opt); }
  reach(hand: Side, at: Vector3 | null, seconds = 0.6, opt?: Riding) { this.adopt(); const i = hand === 'L' ? 0 : 1; if (at) this.go[i].put(at, this.rider(at, opt, 1.4)); this.puppet.reach(i, !!at, seconds); if (at) this.sense(); }
  hold(hand: Side, thing: Object3D | null, grip?: Grip) { const i = hand === 'L' ? 0 : 1; this.puppet.hold(i, this.hands[i].take(thing, grip, this.puppet, i)); this.hands[i].follow(this.puppet, i); }
  speak(seconds: number, energy = 0.6) { this.puppet.speak(seconds, clamp(energy, 0, 1)); }
  mood(m: { ease?: number; joy?: number; tired?: number; wary?: number }) { const o = this.puppet.mood; for (const k of ['ease', 'joy', 'tired', 'wary'] as const) if (m[k] !== undefined) o[k] = clamp(m[k]!, -1, 1); }
  point(name: 'eyes' | 'handL' | 'handR' | 'chest' | 'pocket' | 'crown', out = new Vector3()): Vector3 {
    const p = this.puppet, r = p.rig, J = r.J, e = p.eye; switch (name) { case 'eyes': r.spot(B.head, 0, e[1], e[2], D, 0); break; case 'crown': r.spot(B.head, 0, this.height, J[B.head * 3 + 2], D, 0); break; case 'chest': r.spot(B.chest, 0, J[B.chest * 3 + 1] + 0.06 * p.u, p.belly(J[B.chest * 3 + 1]), D, 0); break; case 'pocket': r.spot(B.hips, -0.13 * p.u, r.hip + 0.02 * p.u, 0.07 * p.u, D, 0); break; default: { const i = name === 'handL' ? 0 : 1, b = i ? B.handR : B.handL; p.mitts[i].plan(80, 0, -20, D, 4); r.spot(b, J[b * 3] + D[4], J[b * 3 + 1] + D[5], J[b * 3 + 2] + D[6], D, 0); } }
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw); out.set(p.x + D[0] * c + D[2] * s, p.y + D[1], p.z - D[0] * s + D[2] * c); const q = this.root.parent; if (q) { q.updateWorldMatrix(true, false); out.applyMatrix4(q.matrixWorld); } return out;
  }
  sky(k: number) { this.mat.uniforms.uIndoor.value = k; }
  wheel(at: { y: number; z: number; r: number; tilt: number } | null) { this.puppet.wheel = at && { y: at.y, z: at.z, r: at.r, tilt: at.tilt * Math.PI / 180 }; } steer(angle: number) { this.puppet.steer = angle; }
  ghost(k: number) { if (k === this.gone) return; this.gone = k; this.mat.uniforms.uGone.value = k; this.mesh.visible = k < 0.995; for (const h of this.hands) h.node.visible = k < 0.5; }
  hideHead(on: boolean) { this.puppet.hideHead = on; }
  update(dt: number) { this.adopt(); this.puppet.update(dt); this.joints.fresh = true; this.seat(); for (let i = 0; i < 2; i++) if (this.hands[i].held) this.hands[i].follow(this.puppet, i as 0 | 1); }
  dispose() { this.mesh.geometry.dispose(); this.joints.dispose(); this.mat.dispose(); for (const h of this.hands) h.node.clear(); this.root.removeFromParent(); }
}
void BONES; void Quaternion;
