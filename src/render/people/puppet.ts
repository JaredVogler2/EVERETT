// Somebody, from the neck down and from the inside. Every frame the feet are
// settled first, the pelvis is hung from them, the back rises out of the
// pelvis, the head finds what it is looking at, and the hands go last because
// they have the most to say. Nothing is a recording. No three.js here.
import { joinIn, keep, MUSIC, type Played } from './band.ts';
import { TURNING } from './feel.ts';
import { ARM, B, BONES } from './bones.ts';
import { section } from './measure.ts';
import { mannerOf, paceOf, temperOf, type Self, type Style } from './gaits.ts';
import { CURL, Mitt, type Hold, type Tool } from './mitts.ts';
import { clamp, glide, luck, mix, qaxis, qmix, qmul, qput, qturn, ramp, Rig, wrapPi, type Arr } from './rig.ts';
import type { Sculpted } from './model.ts';
import { AX, AY, AZ, FOOT, FPITCH, FROLL, FYAW, HOLD, PRINT, Stride, TOE, type Ground } from './stride.ts';
import type { ActOptions, Gait, Side, Stance } from './types.ts';
import type { Mood } from './feel.ts';
import { Mind } from './mind.ts';
import { poseBody, poseArm, bow, releaseArc, riseTime } from './stances.ts';
import { ACTS, type Move } from './acts.ts';
import { aim, arc, BEND, FOL, GOAL, LEGN, LEVEL, NC, PITCH, ROLL, SIDE, SPIN, TWIST, UPL, X, Y, YAW, Z, type Aim, type Held } from './parts.ts';

/** Whatever was happening carries over into whatever is wanted next, and dies away. So nothing ever jumps. */
class Carry {
  readonly last: Arr; private vel: Arr; private o: Arr; private v: Arr; cut = false; fresh = true; quiet = true;
  constructor(n: number) { this.last = new Float64Array(n); this.vel = new Float64Array(n); this.o = new Float64Array(n); this.v = new Float64Array(n); }
  from(was: Carry) { this.last.set(was.last); this.vel.set(was.vel); this.fresh = was.fresh; this.cut = true; }
  run(a: Arr, dt: number, w: number): void {
    const { last, vel, o, v } = this, n = last.length; if (this.fresh) { last.set(a); vel.fill(0); o.fill(0); v.fill(0); this.fresh = this.cut = false; this.quiet = true; return; }
    if (this.cut) { for (let i = 0; i < n; i++) { o[i] = last[i] - a[i]; v[i] = clamp(vel[i], -4, 4); } this.cut = false; this.quiet = false; }
    if (!this.quiet) { const e = Math.exp(-w * dt); let most = 0; for (let i = 0; i < n; i++) { const c = v[i] + w * o[i]; o[i] = (o[i] + c * dt) * e; v[i] = (v[i] - w * c * dt) * e; a[i] += o[i]; const m = Math.abs(o[i]) + Math.abs(v[i]) * 0.1; if (m > most) most = m; } if (most < 1e-5) this.quiet = true; }
    if (dt > 0) for (let i = 0; i < n; i++) { vel[i] = (a[i] - last[i]) / dt; last[i] = a[i]; }
  }
}
/** The same for an arm, which has a turn in the middle of it. */
class CarryArm {
  readonly last = new Float64Array(GOAL); private vel = new Float64Array(GOAL); private o = new Float64Array(GOAL); private v = new Float64Array(GOAL); private r0 = new Float64Array(3); private rt = 0; cut = false; fresh = true; quiet = true; w = 11;
  from(was: CarryArm) { this.last.set(was.last); this.vel.set(was.vel); this.fresh = was.fresh; this.cut = true; }
  private around = 0;
  run(a: Arr, dt: number, through: number, side: number): void {
    if (this.cut) this.around = through;
    const { last, vel, o, v, r0 } = this; if (this.fresh) { last.set(a); vel.fill(0); o.fill(0); v.fill(0); this.fresh = this.cut = false; this.quiet = true; return; }
    if (this.cut) { for (let i = 0; i < GOAL; i++) { o[i] = last[i] - a[i]; v[i] = i < 3 ? clamp(vel[i], -3, 3) : 0; } this.cut = false; this.quiet = false; this.rt = 0; Q1[0] = -a[6]; Q1[1] = -a[7]; Q1[2] = -a[8]; Q1[3] = a[9]; qmul(Q1, 4, last, 6, Q1, 0); const s = Q1[7] < 0 ? -1 : 1, l = Math.sqrt(Q1[4] * Q1[4] + Q1[5] * Q1[5] + Q1[6] * Q1[6]), g = l > 1e-7 ? 2 * Math.atan2(l, s * Q1[7]) * s / l : 0; r0[0] = Q1[4] * g; r0[1] = Q1[5] * g; r0[2] = Q1[6] * g; }
    if (!this.quiet) {
      const w = this.w, e = Math.exp(-w * dt); let most = 0; for (let i = 0; i < GOAL; i++) { if (i > 5 && i < 10) continue; const c = v[i] + w * o[i]; o[i] = (o[i] + c * dt) * e; v[i] = (v[i] - w * c * dt) * e; a[i] += o[i]; const m = Math.abs(o[i]) + Math.abs(v[i]) * 0.1; if (m > most) most = m; }
      this.rt += dt; const k = (1 + w * this.rt) * Math.exp(-w * this.rt), x = r0[0] * k, y = r0[1] * k, z = r0[2] * k, l = Math.sqrt(x * x + y * y + z * z); if (l > 1e-6) { qaxis(Q1, 0, x / l, y / l, z / l, l); qmul(a, 6, Q1, 0, a, 6); }
      bow(a, side, this.around, k);
      if (most < 1e-5 && l < 1e-5) this.quiet = true;
    }
    if (dt > 0) for (let i = 0; i < GOAL; i++) { vel[i] = (a[i] - last[i]) / dt; last[i] = a[i]; }
  }
}
const Q1 = new Float64Array(16), V1 = new Float64Array(24), V2 = new Float64Array(24);

/** What people do again and again without anybody counting. Whatever has a sound or a crank to keep time with is not in it. */
const ROUNDS = new Set(['eat', 'drink', 'read', 'write', 'type', 'stir', 'sand', 'sweep', 'fold']);
export class Puppet {
  readonly rig: Rig; readonly me: Self; readonly body: Sculpted['body']; readonly mitts: [Mitt, Mitt]; mind: Mind;
  /** Metres to a person of 1.7 m. */ readonly u: number;
  /** Shoulder to wrist, hip to ankle. */ readonly arm: number; readonly leg: number;
  readonly seed: number; readonly looks: Sculpted['face']; /** which side of the face does more, -1..1 */ readonly odd: number; readonly eye: readonly [number, number, number];
  // ---- where the floor point is, in the space of the deck
  x = 0; y = 0; z = 0; yaw = 0; clock = 0;
  // ---- going
  readonly st: Stride; style: Style; gait: Gait = 'walk'; /** 0 still, 1 getting up first, 2 on the move */ mode: 0 | 1 | 2 = 0; spinning = false; private wait = 0; private beat = 0; private after: { stance: Stance; seat: number; seconds: number } | null = null; private afterFace: number | null = null; since = 99;
  /** Seconds into the walk when somebody else is running the film, or null. */ private film: number | null = null; /** the plan in hand is a walk, and how long they took to get up for it */ private track = false; private late = 0; private pull = 0;
  readonly prints: [Arr, Arr] = [new Float64Array(PRINT), new Float64Array(PRINT)]; private swivel = { on: false, from: 0, by: 0, t: 0, T: 1 };
  stepped: ((s: 0 | 1, x: number, y: number, z: number, speed: number) => void) | null = null; /** asked, once the root has moved, to say where everything outside has got to */ sense: (() => void) | null = null;
  // ---- standing, sitting and the rest
  pose: Stance = 'stand'; seat = 0; posed = 0; /** how far through a change of stance, 1 when done */ turnover = 1; private tT = 1; private tt = 1; private drop = 0;
  readonly C = new Float64Array(NC); private Cs = new Float64Array(NC); private C0 = new Float64Array(NC);
  readonly L: [Arr, Arr] = [new Float64Array(LEGN), new Float64Array(LEGN)]; private L0: [Arr, Arr] = [new Float64Array(LEGN), new Float64Array(LEGN)]; private Lf: [Arr, Arr] = [new Float64Array(LEGN), new Float64Array(LEGN)];
  readonly G: [Arr, Arr] = [new Float64Array(GOAL), new Float64Array(GOAL)]; private Gs: [Arr, Arr] = [new Float64Array(GOAL), new Float64Array(GOAL)]; private G0: [Arr, Arr] = [new Float64Array(GOAL), new Float64Array(GOAL)];
  private easeC = new Carry(NC); private easeG: [CarryArm, CarryArm] = [new CarryArm(), new CarryArm()];
  /** The frame gestures are made in: the way the chest faces, with a little of its lean. */
  readonly F = new Float64Array(4); readonly S0 = new Float64Array(6);
  // ---- what the hands have been asked to do
  act: Move = ACTS.idle; actName = 'idle'; actT = 0; actLen = 0; actLoop = false; /** where in a round they began, and how quickly they go round: nobody at a table lifts a spoon when their neighbor does */ private lead = 0; private pace = 1; actHand: 0 | 1 = 1; actK = 1; env = 0; readonly at = aim(); /** the two sides of what is carried in front, how high to take it, and how far out: metres from the root */ load: Arr | null = null; readonly A: [Arr, Arr] = [new Float64Array(GOAL), new Float64Array(GOAL)]; readonly Aw = new Float64Array(2); /** 1 where a hand is really touching something */ readonly firm = new Float64Array(2);
  /** Room for a gesture to remember something. */ readonly own = new Float64Array(10); /** up on the toes by this much, asked for afresh each frame */ lift = 0; hat = false;
  readonly go: [Aim, Aim] = [aim(), aim()]; readonly goW = new Float64Array(2); private goT = [0.6, 0.6]; private goU = new Float64Array(2); private goL: [Arr, Arr] = [new Float64Array(3), new Float64Array(3)];
  readonly held: [Held | null, Held | null] = [null, null]; private heldW = new Float64Array(2);
  /** Extra from leaning after something: bend, twist, side, x, z, drop, shoulders forward L R, up L R. */
  private H = new Float64Array(10); private Hw = 0;
  readonly look = aim(); /** for a wheel that is not where wheels usually are, and how far it is turned */ wheel: { y: number; z: number; r: number; tilt: number } | null = null; steer = 0;
  readonly mood: Mood = { ease: 0, joy: 0, tired: 0, wary: 0, feel: null, much: 1 };
  /** What they are playing, if they are, and how many beats into the tune they have got. `pulse`: seconds to a beat, for somebody who keeps a time of their own. */ play: Played | null = null; beats = 0; pulse = 0;
  taps?: readonly number[];
  // ---- small motions of loose things
  private swing = new Float64Array(8); private was = new Float64Array(6); hideHead = false;

  constructor(made: Sculpted, matrices: Float32Array, seed: number) {
    const b = made.body; this.body = b; this.rig = new Rig(made.joints, matrices); this.u = b.h / 1700; this.seed = seed | 0; this.looks = made.face; this.odd = made.who.odd[2]; this.eye = made.eye; const leg = this.rig.legs[0], arm = this.rig.arms[0]; this.leg = leg.l1 + leg.l2; this.arm = arm.l1 + arm.l2;
    const own = made.who.seed; this.me = { body: b, age: b.age, kid: b.kid, old: b.old, fem: b.fem, leg: this.rig.hip, u: this.u, temper: temperOf(made.who.temper), feet: 'shoes', luck: n => luck(own * 977 + 13, n), lefty: luck(own, 91) < 0.12, girth: 0, skirt: 0 };
    this.mitts = [new Mitt(this.rig, 0, made.frames.L, made.hand, 1), new Mitt(this.rig, 1, made.frames.R, made.hand, 1)]; const J = this.rig.J, f = (B.footL) * 3, t = (B.toeL) * 3;
    this.st = new Stride(J[f + 1], J[t + 1], J[t + 2] - J[f + 2], b.tip, b.heel); this.style = mannerOf('walk', 1.3, this.me, 0, false).s; this.mind = new Mind(this); this.place(0, 0, 0, 0, 'stand', 0, false);
  }
  wear(feet: string, hat: boolean, skirt = 0) { this.me.feet = feet; this.hat = hat; this.me.skirt = skirt; }
  set ground(g: Ground) { this.st.ground = g; }

  // ---- being told things ----------------------------------------------------
  /** Two feet on the floor under the pelvis. */
  private stepOut(x: number, y: number, z: number, yaw: number) {
    const w = this.standing() / 2, me = this.me, stagger = (me.luck(20) - 0.5) * 0.07 * this.u, c = Math.cos(yaw), n = Math.sin(yaw); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, f = s * stagger, p = this.prints[i], out = (0.09 + 0.11 * me.luck(21 + i) + 0.05 * me.body.r) * (1 - 0.5 * me.kid); p[0] = x + c * w * s + n * f; p[1] = y; p[2] = z - n * w * s + c * f; p[3] = yaw + s * out; p[4] = p[5] = 0; this.st.feel(p, 0, 0); }
  }
  /** Distance between the feet when there is nothing to do. */
  standing() { const b = this.body; return 2 * this.rig.J[B.footL * 3] + (4 + 26 * b.b * (1 - 0.6 * b.fem) + 20 * b.r + 22 * b.kid) * this.u / 1000 + (this.me.old > 0.5 ? 0.03 : 0); }
  /** when they were last put somewhere */ placed = 0;
  place(x: number, y: number, z: number, face: number, pose: Stance, seat: number, soft: boolean) {
    if (!soft) this.placed = this.clock;
    const ox = this.x, oy = this.y, oz = this.z, ow = this.yaw; this.mode = 0; this.st.on = false; this.spinning = false; this.after = null; this.afterFace = null; this.swivel.on = false; this.film = null; this.track = false; this.x = x; this.y = y; this.z = z; this.yaw = face; this.posed = this.clock; this.pose = pose; this.seat = seat;
    if (soft) { this.rebase(ox, oy, oz, ow); this.begin(0.8); this.stepOut(x, y, z, face); }
    else { this.stepOut(x, y, z, face); this.turnover = 1; this.tt = this.tT = 1; this.easeC.fresh = this.easeG[0].fresh = this.easeG[1].fresh = true; this.act = ACTS.idle; this.actName = 'idle'; this.env = 0; this.Hw = 0; this.goW.fill(0); this.goU.fill(0); this.go[0].on = this.go[1].on = false; this.swing.fill(0); this.mind.wake(); }
  }
  /** The root has moved under a body that has not. */
  private rebase(ox: number, oy: number, oz: number, ow: number) {
    const c0 = Math.cos(ow), s0 = Math.sin(ow), c1 = Math.cos(this.yaw), s1 = Math.sin(this.yaw), dy = oy - this.y, dw = wrapPi(ow - this.yaw), c = Math.cos(dw), s = Math.sin(dw);
    const move = (a: Arr) => { const px = ox + a[0] * c0 + a[2] * s0 - this.x, pz = oz - a[0] * s0 + a[2] * c0 - this.z; a[0] = px * c1 - pz * s1; a[2] = px * s1 + pz * c1; a[1] += dy; a[3] = wrapPi(a[3] + dw); }, turn = (a: Arr, i: number) => { const x = a[i], z = a[i + 2]; a[i] = x * c + z * s; a[i + 2] = -x * s + z * c; };
    move(this.Cs); move(this.easeC.last); for (let i = 0; i < 2; i++) { move(this.Lf[i]); turn(this.Lf[i], 8); for (const g of [this.Gs[i], this.easeG[i].last]) { turn(g, 0); turn(g, 3); qaxis(Q1, 0, 0, 1, 0, dw); qmul(g, 6, Q1, 0, g, 6); } } this.mind.spun(dw);
  }
  /** The deck underfoot is a different deck, and this is how to get from the one to the other. */
  moved(e: ArrayLike<number>) {
    const d = Math.atan2(e[8], e[0]), pt = (a: Arr, i: number, k: number, j: number) => { const x = a[i], y = a[k], z = a[j]; a[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[k] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[j] = e[2] * x + e[6] * y + e[10] * z + e[14]; }; V1[0] = this.x; V1[1] = this.y; V1[2] = this.z; pt(V1, 0, 1, 2); this.x = V1[0]; this.y = V1[1]; this.z = V1[2]; this.yaw = wrapPi(this.yaw + d); this.swivel.from += d;
    if (this.afterFace !== null) this.afterFace += d; for (const p of this.prints) { pt(p, 0, 1, 2); p[3] += d; } this.st.moved(pt, d);
  }
  /** Start changing stance from however things are now. */
  private begin(seconds: number) { this.C0.set(this.Cs); for (let i = 0; i < 2; i++) { this.L0[i].set(this.Lf[i]); this.G0[i].set(this.Gs[i]); } this.turnover = 0; this.tt = 0; this.tT = Math.max(0.05, seconds); this.drop = this.Cs[Y]; }
  stance(pose: Stance, seat: number, seconds: number) {
    if (this.mode === 2) { this.after = { stance: pose, seat, seconds }; return; } if (this.mode === 1) { this.mode = 0; this.st.on = false; }
    if (pose === this.pose && Math.abs(seat - this.seat) < 0.01) return; const down = pose === 'stand' || pose === 'helm' || pose === 'lean' || pose === 'crouch' || pose === 'kneel'; if (down && !upright(this.pose)) this.grounded(); this.pose = pose; this.seat = seat; this.posed = this.clock; this.begin(Math.max(seconds, 0.35));
  }
  /** Wherever the feet are, make footprints of them. */
  private grounded(): void {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), odd = Math.abs(this.Lf[0][4]) > 0.7 || Math.abs(this.Lf[1][4]) > 0.7 || this.pose === 'lie'; if (odd) { const px = this.x + this.Cs[X] * c + this.Cs[Z] * s, pz = this.z - this.Cs[X] * s + this.Cs[Z] * c; this.stepOut(this.pose === 'lie' ? this.x : px, this.y, this.pose === 'lie' ? this.z : pz, this.yaw); return; }
    for (let i = 0; i < 2; i++) { const l = this.Lf[i], p = this.prints[i]; p[0] = this.x + l[0] * c + l[2] * s; p[1] = this.y; p[2] = this.z - l[0] * s + l[2] * c; p[3] = this.yaw + l[3]; p[4] = p[5] = 0; this.st.feel(p, 0, 0); }
  }
  /** line is x y z ... in the space of the deck. Returns seconds. */
  walk(line: number[], gait: Gait, v?: number, face: number | null = null): number {
    const n = line.length / 3; if (!n) return 0; const film = this.film !== null; this.film = null; this.line = { go: line.slice(), gait, v, face, from: [this.x, this.y, this.z, this.yaw] }; const st = this.st, far = Math.hypot(line[0] - this.x, line[2] - this.z) > 1.2 || Math.abs(line[1] - this.y) > 1.2, pace = Math.max(0.15, v ?? paceOf(gait, this.me, this.weary())), { m, s } = mannerOf(gait, pace, this.me, this.weary(), !!(this.held[0]?.both || this.held[1]?.both)); this.after = null; this.afterFace = null; this.swivel.on = false;
    if (far) this.place(line[0], line[1], line[2], n > 1 ? Math.atan2(line[3] - line[0], line[5] - line[2]) : this.yaw, 'stand', 0, false); const go = line.slice(), now = this.now; this.wait = 0;
    if (this.mode === 2) { const k = film ? this.pull : 1; st.current(this.prints); st.velocity(V1); now.x = this.x; now.z = this.z; now.vx = V1[0] * k; now.vz = V1[1] * k; }
    else {
      now.vx = now.vz = 0; const up = upright(this.pose); if (!up) { this.grounded(); this.wait = riseTime(this.pose, this.me); } else if (this.pose === 'lean' || this.pose === 'helm') this.grounded(); if (this.pose !== 'stand') { this.pose = 'stand'; this.posed = this.clock; this.begin(up ? 0.45 : this.wait); }
      const c = Math.cos(this.yaw), sn = Math.sin(this.yaw); if (up) { now.x = this.x + this.Cs[X] * c + this.Cs[Z] * sn; now.z = this.z - this.Cs[X] * sn + this.Cs[Z] * c; } else { now.x = (this.prints[0][0] + this.prints[1][0]) / 2; now.z = (this.prints[0][2] + this.prints[1][2]) / 2; } for (let i = 0; i < 2; i++) { st.stance(this.prints[i], 0, 0, st.feet[i]); st.feet[i][HOLD] = 1; }
      // Both soles have just been set down. A run can lift off right away.
      // Its initial velocity must not come from a step in the previous shot.
      st.note(0);
    }
    go[0] = now.x; go[2] = now.z; go[1] = this.y; const T = st.plan(go, m, this.yaw, now, this.prints, this.standing(), face, this.me.lefty); this.gait = gait; this.style = s; this.spinning = false; this.beat = Math.floor(st.phi0at() + 1e-6); this.mode = 1; this.track = true; this.late = this.wait; if (this.wait <= 0) this.depart(); return T + this.wait;
  }
  /** The last line anybody asked them to walk, for whoever has to go on with it. */
  private line: { go: number[]; gait: Gait; v: number | undefined; face: number | null; from: [number, number, number, number] } | null = null;
  /** Go on from where somebody else was: the same person, in the body they were waiting for. */
  become(o: Puppet): void {
    this.clock = o.clock; this.wheel = o.wheel; this.steer = o.steer; this.hideHead = o.hideHead; Object.assign(this.mood, o.mood); const l = o.line, going = (o.mode === 1 || o.mode === 2 && !o.spinning) && l; this.place(o.x, o.y, o.z, o.yaw, o.pose, o.seat, false);
    for (const [a, b] of [[this.at, o.at], [this.look, o.look], [this.go[0], o.go[0]], [this.go[1], o.go[1]]] as const) { a.on = b.on; for (let i = 0; i < 3; i++) a.p[i] = b.p[i]; } for (let i = 0; i < 2; i++) { this.goU[i] = o.goU[i]; this.goT[i] = o.goT[i]; }
    if (going && o.film !== null) { this.place(...l.from, 'stand', 0, false); this.walk(l.go, l.gait, l.v, l.face); this.along(o.film); }
    else if (going) { let best = 1e9, k = 0; for (let i = 0; i < l.go.length; i += 3) { const d = Math.hypot(l.go[i] - o.x, l.go[i + 2] - o.z); if (d < best) { best = d; k = i; } } const rest = l.go.slice(Math.min(k + 3, l.go.length - 3)); this.walk([o.x, o.y, o.z, ...rest], l.gait, l.v, l.face); this.after = o.after; this.afterFace = o.afterFace; }
    else if (o.actName !== 'idle' && !o.actName.startsWith('i.')) {
      this.do(o.actName, { hand: o.actHand ? 'R' : 'L', seconds: o.actLen, loop: o.actLoop, strength: o.actK, taps: o.taps });
      this.actT = o.actT; this.lead = o.lead; this.pace = o.pace;
      if (o.held[o.h]?.bite) this.own.set(o.own);
    }
    this.mind = o.mind.inhabit(this);
    if (!going) {
      // Carry the last pose and its velocity into the refitted body.
      this.easeC.from(o.easeC);
      for (const i of [0, 1]) this.easeG[i].from(o.easeG[i]);
    }
    this.beats = o.beats; this.pulse = o.pulse; this.placed = o.placed;
  }
  private now = { x: 0, z: 0, vx: 0, vz: 0 };
  weary() { const m = this.mood, f = m.feel; return clamp((m.tired + (f === 'tired' ? m.much : f === 'grieving' ? m.much * 0.8 : 0)) * 0.6 + this.mind.puff * 0.15 - (f ? f === 'glad' ? m.much : f === 'angry' ? m.much * 1.4 : 0 : m.joy) * 0.12, -0.3, 1); }
  /** Off the mark. The root goes under the pelvis and stays there. */
  private depart() { const ox = this.x, oy = this.y, oz = this.z, ow = this.yaw; this.mode = 2; this.turnover = 1; this.tt = this.tT; this.st.at(0); this.x = this.st.x; this.z = this.st.z; this.y = this.st.y; this.yaw = this.st.yaw; this.rebase(ox, oy, oz, ow); this.easeC.cut = this.easeG[0].cut = this.easeG[1].cut = true; }
  halt() { if (this.mode === 1) { this.mode = 0; this.st.on = false; return; } if (this.mode !== 2 || this.spinning) return; const st = this.st, d = st.speed * st.speed / (2 * st.m.dec) + 0.12 * st.m.step; this.walk(st.rest(d, []), this.gait, Math.max(st.m.v, 0.3)); }
  face(to: number, seconds: number) {
    if (this.mode === 2 && !this.spinning || this.mode === 1) { this.afterFace = to; return; } const by = wrapPi(to - this.yaw), stands = this.pose === 'stand' || this.pose === 'helm' || this.pose === 'lean';
    if (stands && Math.abs(by) > 0.24) { if (this.mode === 2) this.st.current(this.prints); const { m, s } = mannerOf('stroll', 1, this.me, 0, false), st = this.st; if (this.mode !== 2) for (let i = 0; i < 2; i++) { st.stance(this.prints[i], 0, 0, st.feet[i]); st.feet[i][HOLD] = 1; } this.track = false; st.spin(this.x, this.y, this.z, this.yaw, this.yaw + by, seconds, m, this.prints, this.standing(), this.me.lefty, clamp(this.mind.heart.pace(TURNING), 0.78, 1.7)); this.style = s; this.gait = 'stroll'; this.spinning = true; this.beat = 0; if (this.mode !== 2) { this.easeC.cut = true; this.mode = 2; } this.easeC.cut = this.easeG[0].cut = this.easeG[1].cut = true; return; }
    const w = this.swivel; w.on = true; w.from = this.yaw; w.by = by; w.t = 0; w.T = Math.max(0.2, seconds);
  }
  /** Be so many seconds into the last walk, whichever way time is running. null: go on from there. */
  along(seconds: number | null): void {
    if (seconds === null || !this.track) { this.film = null; return; } if (this.film === null) this.pull = 0; this.film = seconds; if (this.mode === 2) return;
    // Still getting up, or there already: into the walk, at once.
    this.wait = 0; this.pose = 'stand'; this.posed = this.clock; this.swivel.on = false; this.spinning = false; this.st.on = true; this.depart();
  }
  /** One picture of the film. Legs, pelvis and root are where that moment of the walk has them and remember nothing of the picture before. */
  private frame(dt: number): void {
    const st = this.st, was = this.yaw, t = clamp(this.film! - this.late, 0, Math.max(0, st.T - 1e-6)), k = dt > 0 ? (t - st.t) / dt : 0, live = k > 0.3 && k < 1.7; /* only somebody who is really walking has a swing to carry over into the next walk */ if (live) st.note(dt); st.at(t); if (!live) st.note(0); if (dt > 0) this.pull = live ? k : 0;
    this.x = st.x; this.y = st.y; this.z = st.z; this.yaw = st.yaw; this.mind.spun(was - this.yaw); this.beat = Math.floor(st.phi + 1e-6); this.easeC.fresh = true;
  }
  private arrive() {
    const st = this.st, ox = this.x, oy = this.y, oz = this.z, ow = this.yaw; st.leave(this.prints); this.mode = 0; this.x = st.ends(0); this.z = st.ends(1); this.yaw = st.ends(2); this.rebase(ox, oy, oz, ow); this.easeC.cut = this.easeG[0].cut = this.easeG[1].cut = true; this.since = 0; this.spinning = false; this.mind.settle(); const f = this.afterFace, a = this.after; this.afterFace = null; if (f !== null) { this.after = null; this.face(f, 0.5); this.after = a; } if (a && this.mode === 0) { this.after = null; this.stance(a.stance, a.seat, a.seconds); }
  }

  // ---- gestures
  /** The time an act goes by. Everyday rounds have a beat of their own, which wanders a little. */
  private get when(): number { return this.pace === 1 ? this.actT : this.lead + this.pace * this.actT + 0.5 * Math.sin(0.37 * this.actT + this.lead); }
  do(name: string, opt: ActOptions): number {
    this.taps = opt.taps;
    if (name === 'fairCrank') this.easeC.fresh = this.easeG[0].fresh = this.easeG[1].fresh = true;
    const m = ACTS[name] ?? ACTS.idle; if (opt.beat !== undefined) this.pulse = opt.beat; if (MUSIC.has(name) && !MUSIC.has(this.actName)) this.beats = joinIn(this); this.easeC.cut = this.easeG[0].cut = this.easeG[1].cut = true; this.easeG[0].w = this.easeG[1].w = 11; this.act = m; this.actName = name; this.actT = 0; this.actK = opt.strength ?? 1; this.firm.fill(0); this.own.fill(0); this.actLoop = opt.loop ?? !!m.loop; this.lead = 0; this.pace = 1; if (this.actLoop && ROUNDS.has(name)) { this.lead = this.mind.whim() * 7.4; this.pace = 0.861 + 0.28 * this.mind.whim(); } const h = opt.hand ?? this.handy(m); this.actHand = h === 'L' ? 0 : 1; const len = m.len + (this.at.on ? 0.15 : 0); this.actLen = opt.seconds ?? len; return m === ACTS.idle ? 0.4 : this.actLen;
  }
  /** Talk for a while. Most people's hands join in; some people's hardly do. */
  speak(seconds: number, energy: number, text?: string) {
    this.mind.speak(seconds, energy, text); const free = this.actName === 'idle' || this.actName.startsWith('i.'), t = this.me.temper, keen = 0.55 * energy + 0.22 * t.warmth - 0.22 * t.caution + 0.35 * this.mind.whim(); if (seconds < 0.9 || !free || this.mode !== 0 || keen < 0.3 || this.held[0] && this.held[1] || this.play || this.pose === 'lie' || this.pose === 'drive' || this.pose === 'helm') return; this.at.on = false; this.do('chat', { seconds: seconds + 0.5, strength: clamp(0.2 + 0.55 * energy + 0.12 * t.warmth, 0.25, 1), loop: false });
  }
  /** Which hand somebody would use. */
  private handy(m: Move): Side {
    const l = this.held[0], r = this.held[1]; if (m.using) { if (l && !r) return 'L'; if (r && !l) return 'R'; } else { if (l && !r) return 'R'; if (r && !l) return 'L'; } if (this.at.on && !m.twoHands) { const x = this.at.p[0]; if (x > 0.16 * this.u) return 'L'; if (x < -0.06 * this.u) return 'R'; } return this.me.lefty ? 'L' : 'R';
  }
  /** Let the arms drift from what they are doing now to whatever comes next. */
  soften(w: number) { if (this.held[this.h]?.bite) return; for (const e of this.easeG) { e.cut = true; e.w = w; } }
  reach(i: 0 | 1, on: boolean, seconds: number) { if (on && this.go[i].on && this.goW[i] > 0.5) { for (let k = 0; k < 3; k++) this.goL[i][k] = this.go[i].p[k]; } this.go[i].on = on; this.goT[i] = Math.max(0.12, seconds); }
  hold(i: 0 | 1, h: Held | null) {
    this.held[i] = h;
    if (h) this.heldW[i] = Math.max(this.heldW[i], 0.001);
    this.easeG[i].cut = true;
    // A cut to a meal already in progress. Don't blend up through the tabletop.
    if (h?.bite && this.clock - this.placed < .2) this.easeG[0].fresh = this.easeG[1].fresh = true;
  }
  /** The hand an act is using, and the other one. */
  get h(): 0 | 1 { return this.actHand; }
  get o(): 0 | 1 { return (1 - this.actHand) as 0 | 1; }

  // ---- making gestures ----------------------------------------------------
  /** A direction in the gesture frame (out from the body on this side, up, forward) to root space. */
  dir(s: 0 | 1, x: number, y: number, z: number, o: Arr, j: number) { qput(this.F, 0, s ? -x : x, y, z, o, j); }
  /** Hold a hand somewhere in the air. Place in arm lengths from the shoulder: out, up, forward. Fingers along a, back of the hand to n, elbow towards e. */
  hand(s: 0 | 1, w: number, x: number, y: number, z: number, ax: number, ay: number, az: number, nx: number, ny: number, nz: number, ex: number, ey: number, ez: number, curl: Hold): void {
    const g = this.A[s], k = this.arm; this.dir(s, x * k, y * k, z * k, g, 0); this.dir(s, ex, ey, ez, g, 3); this.dir(s, ax, ay, az, V1, 0); this.dir(s, nx, ny, nz, V1, 3); this.mitts[s].lay(V1[0], V1[1], V1[2], V1[3], V1[4], V1[5], g, 6); this.curls(s, g, curl); this.Aw[s] = w; this.firm[s] = 0;
  }
  curls(s: 0 | 1, g: Arr, c: Hold) { const h = this.held[s]; g.set(h ? h.close ?? CURL[h.curl] : CURL[c], 10); }
  /** Bring a part of a hand to a point in root space. Directions are in root space too. */
  touch(s: 0 | 1, w: number, px: number, py: number, pz: number, tool: Tool, ax: number, ay: number, az: number, nx: number, ny: number, nz: number, ex: number, ey: number, ez: number, curl: Hold, g: Arr = this.A[s], stiff = 0.9): void {
    const m = this.mitts[s], S = this.S0, i = s * 3, L = this.rig.arms[s]; this.curls(s, g, curl);
    const bite = tool === 'pinch' && this.held[s]?.bite;
    if (bite) V2.set(bite);
    else m.tool(tool, g, 10, V2, 0, (tool === 'page' ? this.held[s] ?? this.held[1 - s] : this.held[s])?.tip ?? 0);
    let l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= l; ay /= l; az /= l; g[3] = ex; g[4] = ey; g[5] = ez;
    for (let e = 0; ; e++) {
      m.lay(ax, ay, az, nx, ny, nz, g, 6); qput(g, 6, V2[0], V2[1], V2[2], V2, 3); const wx = px - V2[3] - S[i], wy = py - V2[4] - S[i + 1], wz = pz - V2[5] - S[i + 2]; g[0] = wx; g[1] = wy; g[2] = wz; if (e === 2) break;
      // A wrist only bends so far. If this asks for more, give way towards the forearm and try again.
      let d = Math.sqrt(wx * wx + wy * wy + wz * wz); const far = Math.min(d, (L.l1 + L.l2) * 0.999); if (d < 1e-5) d = 1e-5; const ux = wx / d, uy = wy / d, uz = wz / d, k = ex * ux + ey * uy + ez * uz; let qx = ex - k * ux, qy = ey - k * uy, qz = ez - k * uz; const ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1; qx /= ql; qy /= ql; qz /= ql;
      const f = (L.l1 * L.l1 + far * far - L.l2 * L.l2) / (2 * far), h = Math.sqrt(Math.max(0, L.l1 * L.l1 - f * f)); let fx = ux * (far - f) - qx * h, fy = uy * (far - f) - qy * h, fz = uz * (far - f) - qz * h; const fl = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1; fx /= fl; fy /= fl; fz /= fl; const co = clamp(ax * fx + ay * fy + az * fz, -1, 1), an = Math.acos(co); if (an <= stiff) break;
      const t = (an - stiff) / an, sn = Math.sin(an) || 1, p = Math.sin(an * (1 - t)) / sn, q = Math.sin(an * t) / sn; ax = ax * p + fx * q; ay = ay * p + fy * q; az = az * p + fz * q;
    }
    if (g === this.A[s]) { this.Aw[s] = w; this.firm[s] = 1; }
  }
  /** Lay a hand on a point the way anybody would: over a rail, against a wall, on top of a table. */
  settleOn(s: 0 | 1, w: number, p: Arr, j: number, g: Arr, tool: Tool = 'palm', curl: Hold = 'palm') {
    const S = this.S0, i = s * 3, k = s ? -1 : 1; let dx = p[j] - S[i], dy = p[j + 1] - S[i + 1], dz = p[j + 2] - S[i + 2]; const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, h = Math.sqrt(dx * dx + dz * dz); if (h > 0.02) { dx /= h; dz /= h; } else { dx = 0; dz = 1; } const wall = ramp(-0.42, 0.02, dy / l) * ramp(0.25, 0.5, h / l), a = 1 - wall; dx = mix(dx, 0, 0.35) + k * -0.05; dz = mix(dz, 1, 0.35);
    this.touch(s, w, p[j], p[j + 1], p[j + 2], tool, dx * a + dx * 0.25 * wall, 0.95 * wall - 0.06 * a, dz * a + dz * 0.25 * wall, -dx * wall * 0.9, a + 0.12 * wall, -dz * wall * 0.9, k * 0.55, -0.75, -0.35, curl, g);
  }
  /** A point fixed to a bone, in rest-pose metres from the floor, sideways measured outwards. */
  on(bone: number, s: 0 | 1, x: number, y: number, z: number, o: Arr, j = 0) { this.rig.spot(bone, s ? -x : x, y, z, o, j); }
  /** Front of the clothes at a height given in rest-pose metres, in the middle. */
  belly(y: number) { const q = section(this.body, y * 1000); return (q[3] + q[1] + 22) / 1000; }
  back(y: number) { const q = section(this.body, y * 1000); return (q[3] - q[2] - 20) / 1000; }
  waist(y: number) { return (section(this.body, y * 1000)[0] + 14) / 1000; }

  /** An arm left to hang, or swung. Angles in radians, in the gesture frame. */
  hang(s: 0 | 1, g: Arr, swing: number, out: number, elbow: number, inward: number, twist: number, flex: number, curl: Hold, free = false): void {
    const L = this.rig.arms[s], ca = Math.cos(out), sa = Math.sin(out), cw = Math.cos(swing), sw = Math.sin(swing), ux = sa, uy = -ca * cw, uz = ca * sw, mx = -ca, my = -sa * cw, mz = sa * sw, ci = Math.cos(inward), si = Math.sin(inward), bx = si * mx, by = ci * sw + si * my, bz = ci * cw + si * mz, ce = Math.cos(elbow), se = Math.sin(elbow), vx = ce * ux + se * bx, vy = ce * uy + se * by, vz = ce * uz + se * bz;
    this.dir(s, L.l1 * ux + L.l2 * vx, L.l1 * uy + L.l2 * vy, L.l1 * uz + L.l2 * vz, g, 0); this.dir(s, -bx, -by, -bz, g, 3); const ct = Math.cos(twist), st = Math.sin(twist), qx = ct * mx - st * bx, qy = ct * my - st * by, qz = ct * mz - st * bz, cf = Math.cos(flex), sf = Math.sin(flex);
    this.dir(s, vx * cf + qx * sf, vy * cf + qy * sf, vz * cf + qz * sf, V1, 0); this.dir(s, -qx, -qy, -qz, V1, 3); this.mitts[s].lay(V1[0], V1[1], V1[2], V1[3], V1[4], V1[5], g, 6); this.curls(s, g, curl);
    if (!free) return;
    this.dir(s, ux, uy, uz, V1, 6);
    this.dir(s, vx, vy, vz, V1, 9);
    this.sleeve(s, g, V1);
  }

  /** Make room for a free swing. The shoulder turns with the chest, the coat
   * follows the pelvis, and a knee can be well out to one side on a turn.
   * Keep each segment's length and swing in the plane of travel. Let the
   * arm come in across the body again once it clears the front of the coat. */
  private sleeve(s: 0 | 1, g: Arr, v: Arr): void {
    const { u, rig, body: b } = this, k = s ? -1 : 1, j = s * 3, P = rig.P, { l1, l2 } = rig.arms[s];
    const x = k * (this.S0[j] - P[0]), z = this.S0[j + 2] - P[2];
    const hip = (s ? B.hipR : B.hipL) * 3, knee = hip + 6;
    const turn = .72 * Math.max(0, k * (P[knee] - P[hip]));
    const run = this.mode === 2 ? this.style.run : 0;
    // A skirt needs extra room in a stride. Let the arms settle beside
    // a still hem, keeping the wider clearance on short, growing bodies.
    const rest = this.mode === 0 && this.pose === 'stand' && this.me.skirt === 1 ? ramp(11, 18, this.me.age) : 0;
    const cuff = Math.min(.12 * u, b.rWri / 1000 + (.031 + this.me.skirt * .054) * u) - rest * .054 * u;
    const high = ramp(-.35, -.06, (P[knee + 1] - P[hip + 1]) / u);
    const ahead = Math.max(0, P[knee + 2] - P[hip + 2]) * high;
    const wrist = this.waist(b.hipY / 1000 + .02 * u) + cuff + ((this.mode === 2 ? .033 : .018) + .018 * run) * u + turn
      - .24 * u * ramp(.17, .485, Math.max(-z - g[2], z + g[2] - ahead) / u);
    const sleeve = clamp(1.25 * (b.rWri / 1000 - .034 * u), 0, .018 * u);
    const elbow = sleeve - (this.mode === 2 ? 0 : (.015 + .02 * rest) * u) + Math.max(this.waist(b.waistY / 1000) + .1 * u, this.waist(b.hipY / 1000) + .07 * u)
      - .20 * u * ramp(.13, .35, Math.abs(z + v[8] * l1) / u);
    if (x + k * g[0] >= wrist && x + k * v[6] * l1 >= elbow) return;

    // v[6..8] is the upper arm and v[9..11] the forearm, in root space.
    const a = Math.min(.76, Math.max(k * v[6], (elbow - x) / l1));
    const w = Math.min(.84, Math.max((Math.max(k * g[0], wrist - x) - l1 * a) / l2, k * v[9] - .15));
    const arm = Math.sqrt((1 - a * a) / Math.max(.0001, 1 - v[6] * v[6]));
    const fore = Math.sqrt((1 - w * w) / Math.max(.0001, 1 - v[9] * v[9]));
    const ax = k * a, ay = arm * v[7], az = arm * v[8], wx = k * w, wy = fore * v[10], wz = fore * v[11];
    g[0] = l1 * ax + l2 * wx; g[1] = l1 * ay + l2 * wy; g[2] = l1 * az + l2 * wz;
    const dot = ax * wx + ay * wy + az * wz;
    const d = Math.sqrt(Math.max(0, 1 - dot * dot));
    if (d > .001) {
      g[3] = (dot * ax - wx) / d; g[4] = (dot * ay - wy) / d; g[5] = (dot * az - wz) / d;
    }

    // Bring the fingers round by the same angle as the forearm.
    const len = Math.hypot(v[10], v[11]) || 1;
    qaxis(Q1, 0, 0, v[11] / len, -v[10] / len, Math.asin(wx) - Math.asin(clamp(v[9], -1, 1)));
    qmul(g, 6, Q1, 0, g, 6);
  }

  // ---- every frame ----------------------------------------------------------
  update(dt: number): void {
    dt = dt > 0 ? Math.min(dt, 0.25) : 0; this.clock += dt; this.since += dt; this.travel(dt); this.sense?.(); this.mind.tick(dt); const C = this.C, m = this.act;
    // An act that has run its course lets go by itself.
    this.actT += dt; keep(this, dt); const inn = m.in ?? 0.4, out = m.out ?? 0.45;
    const underway = this.actLoop && (this.held[this.h]?.bite || m === ACTS.fairCrank);
    // An offered palm is already extended on frame zero, including
    // a paused draw. Starting over from rest throws the coin upwards.
    const into = inn === 0 ? 1 : glide(0, inn, this.actT);
    this.env = m === ACTS.idle ? 0 : underway ? 1 : into * (this.actLoop ? 1 : 1 - glide(this.actLen - out, this.actLen, this.actT));
    if (!this.actLoop && m !== ACTS.idle && this.actT >= this.actLen) { this.act = ACTS.idle; this.actName = 'idle'; this.at.on = false; this.env = 0; this.firm.fill(0); }
    this.lift = 0; C.fill(0); C[LEVEL] = 1; poseBody(this, C, this.L); this.play?.stance(this);
    if (this.turnover < 1) this.changeOver(dt); this.Cs.set(C); for (let i = 0; i < 2; i++) this.Lf[i].set(this.L[i]);
    this.mind.body(C); if (this.env > 0 || this.act.body && this.act !== ACTS.idle) this.act.body?.(this, C, this.when, this.env * this.actK); this.play?.body(this, C); this.easeC.run(C, dt, 7.5);
    // Hands that want something out of reach take the shoulders with them.
    // Start each solve with unassisted shoulders. Counting the previous
    // correction as reach makes a planted hand pull the back in and out
    // on alternate frames, even for one hand passing a coin.
    this.Hw = 0;
    this.trunk(); this.wants(dt); this.trunk(); this.hangPelvis(); this.legs(); this.mind.head(dt); if (this.play) { this.play.head(this); this.play.lay(this, dt); } this.arms(dt); this.mind.expression(dt); if (this.env > 0) this.act.face?.(this, this.when, this.env * this.actK); this.play?.done(this); this.loose(dt); this.rig.write(); this.play?.digits(this); this.tuck();
  }

  private travel(dt: number) {
    if (this.film !== null) { this.frame(dt); return; }
    const w = this.swivel; if (w.on) { w.t += dt; const u = ramp(0, 1, w.t / w.T), to = w.from + w.by * u; this.mind.spun(this.yaw - to); this.yaw = to; if (w.t >= w.T) { w.on = false; this.yaw = wrapPi(this.yaw); } }
    if (this.mode === 1) { this.wait -= dt; if (this.wait <= 0) this.depart(); return; } if (this.mode !== 2) return; const st = this.st; if (dt > 0) st.note(dt); st.at(st.t + dt); const was = this.yaw; this.x = st.x; this.y = st.y; this.z = st.z; this.yaw = st.yaw; this.mind.spun(was - this.yaw);
    while (this.beat + 1 <= st.phi + 1e-6 && this.beat < st.N) { this.beat++; const s = st.fall(this.beat, V1); this.stepped?.(s, V1[0], V1[1], V1[2], st.speed); } if (st.t >= st.T - 1e-9) this.arrive();
  }
  /** Down into a chair is hips back, then down; up is nose over toes, then up. */
  private changeOver(dt: number) {
    this.tt += dt; const u = clamp(this.tt / this.tT, 0, 1), C = this.C, C0 = this.C0; this.turnover = u; if (u >= 1) return; const fall = C0[Y] - C[Y], low = Math.abs(fall) > 0.12, flat = glide(0, low ? (fall > 0 ? 0.8 : 0.62) : 1, u), tall = low ? (fall > 0 ? glide(0.1, 1, u) : glide(0.26, 1, u)) : glide(0, 1, u), all = glide(0, 1, u);
    for (let i = 0; i < NC; i++) C[i] = mix(C0[i], C[i], i === Y ? tall : i === X || i === Z ? flat : all); if (low) { const k = Math.min(1.2, Math.abs(fall) / 0.4) * hump(u, fall > 0 ? 0.42 : 0.38); C[PITCH] += 0.42 * k; C[BEND] += 0.24 * k; C[Z] -= fall > 0 ? 0.05 * k : -0.03 * k; }
    for (let i = 0; i < 2; i++) { const a = this.L0[i], b = this.L[i], d = Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2), first = (i === 0) === this.me.lefty, t = d < 0.025 ? all : first ? glide(0.02, 0.62, u) : glide(0.34, 0.96, u); for (let k = 0; k < LEGN; k++) if (k !== 7) b[k] = mix(a[k], b[k], t); if (d >= 0.025) b[1] += Math.min(0.07, 0.02 + d * 0.12) * hump1(t); }
  }

  private trunk() {
    const C = this.C, H = this.H, w = this.Hw, rig = this.rig, feet = this.pose !== 'sit' && this.pose !== 'drive' && this.pose !== 'lie' && this.pose !== 'perch', b = H[0] * w, up = rig.hip; rig.trunk(C[X] + H[3] * w, C[Y] - H[5] * w + this.lift, C[Z] + H[4] * w - (feet ? 0.2 * up * Math.sin(b) : 0), C[YAW], C[PITCH] + b * 0.62, C[ROLL] + H[2] * w * 0.4, C[BEND] + b * 0.38, C[TWIST] + H[1] * w, C[SIDE] + H[2] * w * 0.6, C[SPIN]);
    for (let i = 0; i < 2; i++) { const s = i as 0 | 1; rig.girdle(s, C[UPL + i] + H[8 + i] * w - DROP, C[FOL + i] + H[6 + i] * w); const p = (rig.arms[i].i) * 3; for (let k = 0; k < 3; k++) this.S0[i * 3 + k] = rig.P[p + k]; }
    // The gesture frame: mostly which way the chest faces.
    const Q = rig.Q, c = B.chest * 4, yaw = Math.atan2(2 * (Q[c] * Q[c + 2] + Q[c + 3] * Q[c + 1]), 1 - 2 * (Q[c] * Q[c] + Q[c + 1] * Q[c + 1])), lean = 1 - C[LEVEL] * 0.72; qturn(Q1, 0, C[LEVEL] < 0.5 ? 0 : yaw, 0, 0); if (C[LEVEL] < 0.5) for (let k = 0; k < 4; k++) this.F[k] = Q[c + k]; else qmix(this.F, 0, Q1, 0, Q, c, lean);
  }
  /** Work out how far the back, the hips and the shoulders have to go to make up what the arms lack. */
  private wants(dt: number) {
    const H = this.H; let need = 0; for (let i = 0; i < 2; i++) { const s = i as 0 | 1; if (this.go[i].on) { this.goU[i] = Math.min(1, this.goU[i] + dt / this.goT[i]); } else this.goU[i] = Math.max(0, this.goU[i] - dt / this.goT[i]); this.goW[i] = glide(0, 1, this.goU[i]); if (this.goW[i] > 0) need = Math.max(need, this.goW[i]); void s; }
    const act = this.act, body = act.arms && this.at.on && act.stretch !== 0 ? this.env : 0; need = Math.max(need, body); this.Hw = 0; if (need <= 0) { H.fill(0); return; } H.fill(0); this.Hw = 1;
    const sit = this.pose === 'sit' || this.pose === 'drive' || this.pose === 'perch', lie = this.pose === 'lie', top = lie ? 0.2 : sit ? 0.75 : 0.95; if (body > 0) { this.Aw.fill(0); act.arms!(this, this.when, this.env * this.actK); }
    for (let pass = 0; pass < 7; pass++) {
      let worst = 0; if (pass) this.trunk(); for (let i = 0; i < 2; i++) {
        const s = i as 0 | 1, reach = this.goW[i] > 0; let g: Arr; if (reach) { if (!pass) this.settleOn(s, 1, this.go[i].on ? this.go[i].p : this.go[i].p, 0, this.G[i]); g = this.G[i]; } else if (body > 0 && this.Aw[i] > 0 && this.firm[i] > 0) g = this.A[i]; else continue;
        if (!pass) { for (let k = 0; k < 3; k++) V2[8 + i * 3 + k] = g[k] + this.S0[i * 3 + k]; } const o = 8 + i * 3, dx = V2[o] - this.S0[i * 3], dy = V2[o + 1] - this.S0[i * 3 + 1], dz = V2[o + 2] - this.S0[i * 3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz), e = d - this.arm * 0.93; if (e < 0.0008) continue; if (e > worst) worst = e;
        const x = dx / d, y = dy / d, z = dz / d, hy = this.S0[i * 3 + 1] - this.C[Y], hx = this.S0[i * 3], k = s ? -1 : 1, rx = hx - this.C[X], rz = this.S0[i * 3 + 2] - this.C[Z];
        // How much each joint would help, going this way.
        const gB = -y * rz + z * hy, gT = x * rz - z * rx, gS = -x * hy + y * rx, gF = 0.13 * this.u * z, gU = 0.12 * this.u * y; let D = gB * gB * 0.9 + gT * gT * 0.8 + gS * gS * 0.3 + gF * gF * 2.4 + gU * gU * 2.4; if (!sit && !lie) D += (x * x + z * z) * 0.1 + (y < 0 ? y * y * 0.34 : y * y * 0.1); const q = e / Math.max(D, 0.02);
        H[0] = clamp(H[0] + q * gB * 0.9, -0.12, top); H[1] = clamp(H[1] + q * gT * 0.8, -0.55, 0.55); H[2] = clamp(H[2] + q * gS * 0.3, -0.35, 0.35); H[6 + i] = clamp(H[6 + i] + q * gF * 2.4, -0.1, 0.4); H[8 + i] = clamp(H[8 + i] + q * gU * 2.4, -0.1, 0.4); if (!sit && !lie) { H[3] = clamp(H[3] + q * x * 0.1, -0.09 * this.u, 0.09 * this.u); H[4] = clamp(H[4] + q * z * 0.1, -0.05 * this.u, 0.1 * this.u); H[5] = clamp(H[5] - q * y * (y < 0 ? 0.34 : 0.1), -0.055 * this.u, 0.42 * this.leg); } void k;
      } if (worst < 0.001) break;
    }
    this.Hw = need;
  }
  tiptoe = 0;
  /** The pelvis can be no further from a planted foot than a leg is long. */
  private hangPelvis() {
    this.tiptoe = Math.max(this.lift, -this.H[5] * this.Hw); if (!upright(this.pose) && this.turnover >= 1 && this.mode !== 1) return; const rig = this.rig, P = rig.P, most = this.leg * (this.mode === 2 ? 0.9925 : 0.9968 - 0.004 * this.me.old); let sum = 1, lack = 0; const k = 0.011 * this.u, sit = !upright(this.pose);
    if (this.tiptoe > 0.002) this.rise(this.tiptoe);
    for (let i = 0; i < 2; i++) { const l = this.L[i], j = rig.legs[i].i * 3, dx = P[j] - l[0], dz = P[j + 2] - l[2], h2 = most * most - dx * dx - dz * dz, cap = l[1] + Math.sqrt(Math.max(0.0004, h2)) - P[j + 1] + (1 - Math.min(1, l[7])) * 0.5 + (sit ? 0.12 : 0); if (cap < 0.2) sum += Math.exp(-cap / k); if (cap < lack) lack = cap; }
    const dy = sum > 1.0001 ? Math.min(lack, -k * Math.log(sum)) : 0; if (dy < -1e-6) { for (let b = 0; b <= B.eyeR; b++) P[b * 3 + 1] += dy; for (let b = 0; b < 2; b++) { const c = b ? B.clavR : B.clavL; P[c * 3 + 1] += dy; P[c * 3 + 4] += dy; this.S0[b * 3 + 1] += dy; P[rig.legs[b].i * 3 + 1] += dy; } }
  }
  /** Up on the balls of both feet. */
  private rise(h: number) { const J = this.rig.J, bf = J[B.toeL * 3 + 2] - J[B.footL * 3 + 2], r = Math.asin(clamp(h / bf, 0, 0.6)), th = J[B.toeL * 3 + 1], ah = J[B.footL * 3 + 1], up = th + (ah - th) * Math.cos(r) + bf * Math.sin(r) - ah, on = bf + (ah - th) * Math.sin(r) - bf * Math.cos(r); for (let i = 0; i < 2; i++) { const l = this.L[i]; if (l[7] < 0.999) continue; l[1] += up; l[0] += Math.sin(l[3]) * on; l[2] += Math.cos(l[3]) * on; l[4] += r; l[6] -= r; } }
  private legs() {
    const rig = this.rig; for (let i = 0; i < 2; i++) { const s = i as 0 | 1, l = this.L[i]; rig.solve(rig.legs[i], l[0], l[1], l[2], l[8], l[9], l[10]); rig.hipped(s); rig.foot(s, l[3], l[4], l[5], l[6]); }
  }

  private arms(dt: number) {
    const rig = this.rig, act = this.act; if (this.env > 0 && act.arms) { this.Aw.fill(0); act.arms(this, this.when, this.env * this.actK); } else this.Aw.fill(0);
    const u = glide(0.04, 0.94, this.turnover); for (let i = 0; i < 2; i++) {
      const s = i as 0 | 1, g = this.G[i], h = this.held[i]; poseArm(this, s, g); if (this.turnover < 1) arc(g, this.G0[i], g, u); this.Gs[i].set(g);
      if (h) { this.heldW[i] = Math.min(1, this.heldW[i] + dt / 0.5); carry(this, s, h, G1); arc(g, g, G1, glide(0, 1, this.heldW[i])); } else this.heldW[i] = 0;
      if (this.Aw[i] > 0) arc(g, g, this.A[i], Math.min(1, this.Aw[i]));
      const ease = this.easeG[i];
      const free = ease.cut && this.mode === 2 && !h && !this.play && this.Aw[i] <= 0 && this.goW[i] <= 0;
      ease.run(g, dt, free ? releaseArc(this, s) * this.mind.restW : 0, i ? -1 : 1);
      this.play?.arm(this, s, g, dt);
      if (this.goW[i] > 0) { this.settleOn(s, 1, this.go[i].p, 0, G1); arc(g, g, G1, this.goW[i]); }
      // A raised arm takes its shoulder up with it, and a stretched one brings it forward.
      const a = (rig.arms[i].i + 1) * 3, j = i * 3, l = Math.sqrt(g[0] * g[0] + g[1] * g[1] + g[2] * g[2]) || 1, wx = this.S0[j] + g[0], wy = this.S0[j + 1] + g[1], wz = this.S0[j + 2] + g[2], up = DROP * ramp(-0.9, -0.45, g[1] / l) + 0.34 * ramp(-0.35, 0.95, g[1] / l) * ramp(0.4, 0.9, l / this.arm), fo = 0.16 * ramp(0.1, 0.9, g[2] / l) * ramp(0.6, 1, l / this.arm);
      if (up + fo > 0.002) rig.girdle(s, this.C[UPL + i] + this.H[8 + i] * this.Hw - DROP + up, this.C[FOL + i] + this.H[6 + i] * this.Hw + fo); void a;
      rig.solve(rig.arms[i], wx, wy, wz, g[3], g[4], g[5]); const q = (this.mitts[i].at + ARM.hand) * 4; for (let k = 0; k < 4; k++) rig.Q[q + k] = g[6 + k]; rig.shrugged(s); rig.wring(s); this.mitts[i].curl(g, 10);
    }
  }
  /** Hair, bag and coat ends come after. */
  private loose(dt: number) {
    const { rig, swing: w, was } = this, P = rig.P, Q = rig.Q, h = B.head * 3, c = Math.cos(this.yaw), s = Math.sin(this.yaw), hx = this.x + P[h] * c + P[h + 2] * s, hz = this.z - P[h] * s + P[h + 2] * c;
    if (dt > 0) { const vx = (hx - was[0]) / dt, vz = (hz - was[1]) / dt, ok = Math.abs(vx) < 6 && Math.abs(vz) < 6, ax = ok ? clamp((vx - was[2]) / dt, -9, 9) : 0, az = ok ? clamp((vz - was[3]) / dt, -9, 9) : 0; was[0] = hx; was[1] = hz; was[2] = ok ? vx : 0; was[3] = ok ? vz : 0; const lx = ax * c - az * s, lz = ax * s + az * c, n = Math.max(1, Math.ceil(dt / 0.02)), e = dt / n; for (let i = 0; i < n; i++) { w[2] += (-52 * w[0] - 4.2 * w[2] - lz * 1.5) * e; w[0] = clamp(w[0] + w[2] * e, -0.5, 0.5); w[3] += (-52 * w[1] - 4.2 * w[3] + lx * 1.5) * e; w[1] = clamp(w[1] + w[3] * e, -0.4, 0.4); } }
    const H = B.head * 4, yaw = Math.atan2(2 * (Q[H] * Q[H + 2] + Q[H + 3] * Q[H + 1]), 1 - 2 * (Q[H] * Q[H] + Q[H + 1] * Q[H + 1])); qturn(Q1, 0, yaw, w[0] * 0.6, w[1] * 0.6); const lvl = this.C[LEVEL]; qmix(Q, B.tail * 4, Q, H, Q1, 0, 0.55 * lvl); rig.hang(B.tail, B.head); qturn(Q1, 0, yaw, w[0], w[1]); qmix(Q, B.tail2 * 4, Q, B.tail * 4, Q1, 0, 0.6 * lvl); rig.hang(B.tail2, B.tail);
    qturn(Q1, 0, this.C[YAW], w[0] * 0.25, w[1] * 0.25); qmix(Q, B.bag * 4, Q, 0, Q1, 0, 0.75 * lvl); rig.hang(B.bag, B.hips); rig.hem(rig.hip * 0.07);
    if (this.hideHead) { const p = B.neck * 3; for (let b = B.head; b <= B.lipU; b++) this.fold(b, P[p], P[p + 1] - 0.05, P[p + 2] - 0.02); this.fold(B.tail, P[p], P[p + 1] - 0.05, P[p + 2]); this.fold(B.tail2, P[p], P[p + 1] - 0.05, P[p + 2]); }
  }
  private folded = new Uint8Array(BONES);
  private fold(b: number, x: number, y: number, z: number) { this.folded[b] = 1; this.rig.P[b * 3] = x; this.rig.P[b * 3 + 1] = y; this.rig.P[b * 3 + 2] = z; }
  /** The matrices, with a head that has been put away shrunk to nothing. */
  private tuck() { if (!this.hideHead) return; const M = this.rig.M, P = this.rig.P; for (let b = 0; b < BONES; b++) if (this.folded[b]) { const m = b * 16; for (let i = 0; i < 12; i++) M[m + i] = 0; M[m + 12] = P[b * 3]; M[m + 13] = P[b * 3 + 1]; M[m + 14] = P[b * 3 + 2]; } const n = B.neck * 16, q = B.neck * 3; for (let c = 0; c < 3; c++) { for (let r = 0; r < 3; r++) M[n + c * 4 + r] *= .42; M[n + 12 + c] = P[q + c] + (M[n + 12 + c] - P[q + c]) * .42; } /* and the neck draws down into the collar */ }

  /** Footprints as legs, for anyone whose feet are on the floor. */
  planted(L: [Arr, Arr], knee = 0): void {
    const st = this.st, c = Math.cos(this.yaw), s = Math.sin(this.yaw); for (let i = 0; i < 2; i++) {
      const f = this.mode === 2 ? st.feet[i] : this.flat[i], l = L[i]; if (this.mode !== 2) { st.stance(this.prints[i], 0, 0, f); f[HOLD] = 1; } const x = f[AX] - this.x, z = f[AZ] - this.z; l[0] = x * c - z * s; l[1] = f[AY] - this.y; l[2] = x * s + z * c; l[3] = wrapPi(f[FYAW] - this.yaw); l[4] = f[FPITCH]; l[5] = f[FROLL]; l[6] = f[TOE]; l[7] = f[HOLD] >= 0.5 ? 1 : f[HOLD] / 0.49; const k = i ? -1 : 1, a = l[3] * 0.7 + k * knee; l[8] = Math.sin(a); l[9] = 0.35; l[10] = Math.cos(a);
    }
  }
  private flat: [Arr, Arr] = [new Float64Array(FOOT), new Float64Array(FOOT)];
}
const G1 = new Float64Array(GOAL);
/** How far a shoulder comes down when its arm does nothing but hang. */
const DROP = 0.13;
const hump = (u: number, at: number) => { const t = u < at ? u / at : (1 - u) / (1 - at); return t <= 0 ? 0 : t * t * (3 - 2 * t); };
const hump1 = (t: number) => 4 * t * (1 - t);
export const upright = (p: Stance) => p === 'stand' || p === 'lean' || p === 'helm';

const MINE = new Float64Array(GOAL);
/** How a thing is carried when nothing else is going on. */
function carry(p: Puppet, s: 0 | 1, h: Held, g: Arr): void {
  const sit = p.pose === 'sit' || p.pose === 'drive' || p.pose === 'perch', b = p.body, k = s ? -1 : 1, still = sit ? 0.1 : 0, A = p.A[s], keep = p.Aw[s], firm = p.firm[s]; void k; MINE.set(A);
  switch (h.kind) {
    case 'hook': if (h.half < 0.13 && h.tip) { p.hand(s, 1, 0.06, -0.44, 0.60, -0.15, 0.10, 1, 0.30, 1, 0, 0.45, -0.85, -0.3, 'hook'); break; } p.hang(s, g, 0.02, 0.13 + b.b * 0.05, 0.1, 0.1, 0.15, 0, 'hook'); return;
    case 'tool': p.hang(s, g, 0.1 + still, 0.12, 0.62 + still * 4, 0.2, 0.1, 0, 'wrap'); return;
    case 'pen': case 'small': p.hang(s, g, 0.12 + still, 0.1, 1.05 + still * 2, 0.35, 0.45, 0, 'pinch'); return;
    case 'cup': p.hang(s, g, 0.16, 0.1, 1.35, 0.42, 0, 0, 'wrap'); return;
    case 'page': if (h.slip) { p.hang(s, g, 0.12 + still, 0.1, 1.05 + still * 2, 0.35, 0.45, 0, 'pinch'); return; } p.hand(s, 1, h.both ? 0.02 - 0.3 + h.half / p.arm : 0.0, sit ? -0.62 : -0.66, 0.6, -0.9, 0.12, 0.3, 0.1, -0.55, 0.9, 0.55, -0.8, -0.1, 'page'); break;
    case 'box': { const S = p.S0; p.dir(s, h.half + 0.019 * p.u, -0.52 * p.arm, 0.60 * p.arm, V1, 0); p.dir(s, -0.2, 0.06, 1, V1, 3); p.dir(s, 1, -0.05, 0.2, V2, 6); p.dir(s, 0.75, -0.65, -0.3, V2, 9); p.touch(s, 1, (S[0] + S[3]) / 2 + V1[0], (S[1] + S[4]) / 2 + V1[1], (S[2] + S[5]) / 2 + V1[2], 'palm', V1[3], V1[4], V1[5], V2[6], V2[7], V2[8], V2[9], V2[10], V2[11], 'flat'); break; }
    default: p.hand(s, 1, -0.2, -0.56, 0.62, -0.5, 0.05, 0.85, 0.1, -1, 0.05, 0.4, -0.9, -0.3, 'palm');
  }
  g.set(A); A.set(MINE); p.Aw[s] = keep; p.firm[s] = firm; // whatever the gesture wanted of this arm still stands
}
