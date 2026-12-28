// You are always inside somebody. This is where their eyes are, which way
// they are looking, and how their body carries that about.
import { CatmullRomCurve3, Euler, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import type { Stance } from '../core/scene.ts';
import type { V3 } from '../render/kit.ts';
import { inward, outward } from './ground.ts';
import { along, type End, type Passage, type Pose } from './passage.ts';
import { clamp, ease, smooth, turnBy } from './pulse.ts';
import type { Body, TownSet, Where } from './set.ts';

/** Heights by body: metres from the floor or the seat to the eyes. */
export interface Build { stand: number; torso: number }
const UP = new Vector3(0, 1, 0), HALF = Math.PI / 2;
interface Turn { at: () => Vector3; k: number; rate: number; hold: boolean; edge: number }
const seated = (s: Stance, w?: Where): number => s === 'sit' || s === 'drive' || s === 'perch' || s === 'lie' ? w?.h || (s === 'lie' ? .5 : .46) : 0;
/** In a bed there is a pillow under the head, and you see over the covers. A bench is only as high as it is. */
const PILLOW = .48;
const tall = (s: Stance, seat: number, b: Build): number => s === 'lie' ? seat + (seat > PILLOW ? .3 : .14) : seat ? seat + b.torso : s === 'kneel' ? b.stand * .62 : s === 'crouch' ? b.stand * .5 : b.stand;
const fenced = (s: Stance, w: Where): [number, number, number, number] | null => { const f = w.face - w.body.deck.ry; return s === 'lie' ? [f, 1.75, -.7, 1.3] : s === 'sit' || s === 'drive' || s === 'perch' ? [f, 2.35, -1.1, 1.1] : null; };

/** A picture: from where, which way, how crooked and how wide. */
export interface Snap { at: Vector3; yaw: number; pitch: number; roll: number; fov: number }

export class Eye {
  readonly camera: PerspectiveCamera; private set: TownSet;
  body: Body; build: Build = { stand: 1.62, torso: .74 }; stance: Stance = 'stand';
  /** Feet, in the deck's own space. */
  readonly feet = new Vector3(); private seat = 0; private high = 1.62; private lean = new Vector3(); /** Something heavy has hold of you: how far from standing there it has your eyes. */ readonly bow = new Vector3(); private leanTo: { at: Vector3; body: Body } | null = null;
  yaw = 0; pitch = 0; private turnTo: Turn | null = null; private spun = 0;
  private limit: [number, number, number, number] | null = null;          // yaw from, yaw reach, pitch low, pitch high
  /** Seconds since the player last moved their own head. */
  idle = 99; still = false; /** Not so much as a breath, while two pictures are being held against one another. */ steady = false; fov = 58; private zoom = 0; private zoomTo = 0;
  /** How far the middle of the picture has been pushed over to make room for a card, in pixels, and how far it should be. */
  private over = { x: 0, y: 0 }; aside = { x: 0, y: 0 };
  private stride = 0; private pace = 0; moving = false;
  private flight: { curve: CatmullRomCurve3; look: Vector3[]; k: number; s: number; home: boolean; pass?: (k: number) => void; done: () => void } | null = null;
  private route: { way: V3[]; i: number; v: number; body: Body; tap?: boolean; detoured?: boolean; done: () => void } | null = null;
  /** On the way from somebody to somebody else: which way, how far along it, and how far the picture was from where it ought to begin. */
  private way: { p: Passage; k: number; off: Vector3; yaw: number; pitch: number; roll: number; lens: number } | null = null; private now: Pose = { at: new Vector3(), yaw: 0, pitch: 0, lens: 1, t: 0 };
  readonly at = new Vector3(); readonly ahead = new Vector3(0, 0, 1); private dt = 0;
  /** Nobody's eyes: exactly here, looking there, for as long as somebody else says so. */ hold: { at: Vector3; to: Vector3; fov: number } | null = null;
  /** One of your own feet has come down, at so many metres a second. */
  onstep: (at: Vector3, speed: number) => void = () => {}; private trod = 0;

  private readonly normalNear: number;
  constructor(camera: PerspectiveCamera, set: TownSet) { this.camera = camera; this.normalNear = camera.near; this.set = set; this.body = set.land; }

  // ---- arriving in a body
  settle(w: Where, stance: Stance, look?: Vector3) {
    this.flight = this.way = null; this.body = w.body; const l = inward(w.body.deck, w.at.x, w.at.y, w.at.z); this.feet.set(...l); this.route = null; this.turnTo = null; this.near = null; this.closer = 0; this.leanTo = null; this.lean.set(0, 0, 0);
    this.pose(stance, w); this.high = this.height(); this.yaw = w.face - w.body.deck.ry; this.pitch = stance === 'lie' ? .55 : 0;
    this.place(0); if (look) { const d = this.toward(look); this.yaw = d.yaw; this.pitch = d.pitch; } this.fence(w); this.place(0);
  }
  pose(stance: Stance, w?: Where) { this.stance = stance; this.seat = seated(stance, w); }
  /** In a seat or a bed you cannot see behind your own back. */
  private fence(w: Where) { this.limit = fenced(this.stance, w); }
  private height(): number { return tall(this.stance, this.seat, this.build); }
  /** Where the eyes of somebody else would be, there and like that, and which way they would look. Nobody goes anywhere. */
  static would(w: Where, stance: Stance, build: Build, look?: Vector3): End {
    const d = w.body.deck, l = inward(d, w.at.x, w.at.y, w.at.z), seat = seated(stance, w), at: V3 = [l[0], l[1] + tall(stance, seat, build), l[2]], lying = stance === 'lie'; let yaw = w.face - d.ry, pitch = lying ? .55 : 0;
    if (look) { const q = inward(d, look.x, look.y, look.z), x = q[0] - at[0], z = q[2] - at[2]; yaw = Math.atan2(x, z); pitch = clamp(Math.atan2(q[1] - at[1], Math.hypot(x, z)), -1.35, 1.35); }
    const f = fenced(stance, w); if (f) { const o = turnBy(f[0], yaw); if (Math.abs(o) > f[1]) yaw = f[0] + f[1] * Math.sign(o); pitch = clamp(pitch, f[2], f[3]); } return { body: w.body, at, yaw, pitch, lying };
  }
  /** Where they are now. */
  get end(): End { const d = this.body.deck; return { body: this.body, at: inward(d, this.at.x, this.at.y, this.at.z), yaw: this.yaw, pitch: this.pitch, lying: this.stance === 'lie' }; }
  get seated() { return this.seat > 0; }
  /** Can this body walk about just now? */
  get free() { return !this.seat && !this.route && !this.flying && this.stance !== 'helm' && this.stance !== 'drive' && this.stance !== 'kneel'; }
  get flying() { return this.flight !== null || this.way !== null; }
  get travelling() { return this.route !== null; }

  // ---- looking
  /** Yaw and pitch from the eyes to a point in the world. */
  toward(p: Vector3): { yaw: number; pitch: number } { const dx = p.x - this.at.x, dy = p.y - this.at.y, dz = p.z - this.at.z; return { yaw: Math.atan2(dx, dz) - this.body.deck.ry, pitch: clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.35, 1.35) }; }
  /** Turn the head toward something, unless the player is already looking around. */
  attend(at: () => Vector3, o: { rate?: number; hold?: boolean; force?: boolean; /** Turn only until it is in the picture: as much of the way from the middle to the edge as this. */ edge?: number } = {}) { if (!o.force && this.idle < 1.2) return; this.turnTo = { at, k: 0, rate: o.rate ?? 2.4, hold: o.hold ?? false, edge: o.edge ?? 0 }; this.near = null; }
  leave() { this.turnTo = null; }
  /** Keep up with someone already in sight. A drag, a cut or a new
   * look ends this one. Arrival must never cancel the next look. */
  watch(at: () => Vector3): () => void {
    if (this.idle < 1.2 || this.still) return () => {};
    const turn: Turn = { at, k: 1, rate: 6, hold: true, edge: .04 };
    this.turnTo = turn;
    this.near = null;
    return () => { if (this.turnTo === turn) this.leave(); };
  }
  /** Where to look to have all of these in the picture at once, turning no farther than that takes. Null if no one picture can hold them. */
  gather(at: readonly (() => Vector3)[], edge = .74): (() => Vector3) | null {
    const shift = (): [number, number] | null => {
      const v = this.camera.fov * Math.PI / 360, wide = Math.atan(Math.tan(v) * this.camera.aspect) * edge, tall = v * edge, d = at.map(f => this.toward(f())), first = turnBy(this.yaw, d[0].yaw), x = d.map(q => first + turnBy(d[0].yaw, q.yaw)), y = d.map(q => q.pitch - this.pitch);
      const a = Math.max(...x) - wide, b = Math.min(...x) + wide, c = Math.max(...y) - tall, e = Math.min(...y) + tall; return a > b || c > e ? null : [clamp(0, a, b), clamp(0, c, e)];
    };
    if (!at.length || !shift()) return null;
    return () => { const [x, y] = shift() ?? [0, 0], yaw = this.yaw + x + this.body.deck.ry, p = clamp(this.pitch + y, -1.3, 1.3), c = Math.cos(p) * 4; return this.at.clone().add(this.aim.set(Math.sin(yaw) * c, Math.sin(p) * 4, Math.cos(yaw) * c)); };
  }
  private aim = new Vector3();
  drag(dx: number, dy: number) { this.idle = 0; this.turnTo = null; this.near = null; this.yaw += dx; this.pitch = clamp(this.pitch + dy, -1.35, 1.35); }
  /** How far off centre a point is, in radians, and whether it is in the picture. */
  off(p: Vector3): number { const d = this.toward(p); return Math.hypot(turnBy(this.yaw, d.yaw), d.pitch - this.pitch); }
  focus(k: number) { this.zoomTo = k; }
  inspect(by: number) { this.zoomTo = clamp(this.zoomTo + by, 0, 1); }
  private near: { at: () => Vector3; across: number; up: number; clip?: number } | null = null; private closer = 0; private nearer = 1;
  /** Look closely at something: so much of what is round it, meters across and up, and hardly anything else, until you look somewhere else. */
  peer(at: (() => Vector3) | null, across = .5, up = .5, clip?: number) { this.near = at ? { at, across, up, clip } : null; }

  // ---- moving
  leanOut(w: Where | null) { this.leanTo = w ? { at: new Vector3(...inward(w.body.deck, w.at.x, w.at.y, w.at.z)), body: w.body } : null; }
  /** Walk there on your own legs while the script waits. */
  travel(way: V3[], body: Body, seconds: number): Promise<void> {
    let l = 0; for (let i = 1; i < way.length; i++) l += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1], way[i][2] - way[i - 1][2]);
    if (l < .15) return Promise.resolve();
    this.seat = 0; this.limit = null; this.stance = 'stand'; this.leanTo = null; return new Promise(done => { this.route = { way, i: 0, v: l / Math.max(.3, seconds), body, done }; });
  }
  /** Leave this body, go through the air, and come in behind somebody else's eyes. */
  fly(points: Vector3[], look: Vector3[], seconds: number, pass?: (k: number) => void, home = true): Promise<void> { return new Promise(done => { this.flight = { curve: new CatmullRomCurve3(points, false, 'centripetal'), look, k: 0, s: seconds, home, pass, done }; }); }
  /** Be carried along a way that has been worked out, by whoever says how far it is by now. The eyes themselves are already where it ends. */
  board(p: Passage, was: Snap) {
    const o = along(p, this.set, 0, this.now); this.way = { p, k: 0, off: was.at.clone().sub(o.at), yaw: turnBy(o.yaw, was.yaw), pitch: was.pitch - o.pitch, roll: was.roll, lens: Math.tan(was.fov * Math.PI / 360) / Math.tan(this.plain() * Math.PI / 360) }; this.idle = 99; /* Settling at the other end has moved the camera there already. */ this.camera.position.copy(was.at); this.at.copy(was.at); this.ahead.set(Math.sin(was.yaw) * Math.cos(was.pitch), Math.sin(was.pitch), Math.cos(was.yaw) * Math.cos(was.pitch));
  }
  /** So much of it. All of it is the end of it. */
  carry(k: number) { if (this.way) { this.way.k = k; if (k >= 1) this.way = null; } }
  /** The picture as it is. */
  snap(): Snap { const c = this.camera; this.turned.setFromQuaternion(c.quaternion, 'YXZ'); return { at: c.position.clone(), yaw: this.turned.y - Math.PI, pitch: this.turned.x, roll: this.turned.z, fov: c.fov }; }
  private turned = new Euler();
  land() { this.way = null; const f = this.flight; this.flight = null; if (f) { f.pass?.(1); f.done(); } const r = this.route; this.route = null; r?.done(); }
  /** Whoever is in a hurry walks faster. */
  hasten() { if (this.route) this.route.v = Math.max(this.route.v, 5); }
  /** A tap is a request to walk there, not a scripted move. Follow the
   * deck if both feet and target are on it. Check again at every step
   * in case somebody moves or the way closes. */
  walkTo(to: V3) {
    if (!this.free) return false;
    const g = this.set.ground, start = this.world(), floor = g.floor(to[0], to[2], to[1]);
    if (!floor) return false;
    const path = g.way([start.x, start.y, start.z], to, undefined, this.neighbours()), end = path[path.length - 1];
    if (Math.hypot(end[0] - to[0], end[2] - to[2]) > 1.5 || start.distanceToSquared(this.aim.set(...end)) < .15 ** 2) return false;
    const body = floor.deck === this.body.deck ? this.body : this.set.land;
    const way = path.map(p => inward(body.deck, ...p));
    this.route = { way, i: 0, v: 2.1, body, tap: true, done: () => {} };
    return true;
  }
  /** Only visible neighbours can block free movement. Scripted travel
   * has its own timing and marks for meeting somebody at arm's length. */
  neighbours: () => V3[] = () => [];
  private followTap(r: NonNullable<Eye['route']>, dt: number) {
    const heads = this.neighbours();
    let left = dt * r.v, turn = this.idle > 1 && !this.turnTo;
    // Divide a full stride evenly. A tiny floating-point remainder
    // would otherwise look like a step stopped by an obstacle.
    while (left > .0004 && r.i + 1 < r.way.length) {
      const [x, y, z] = outward(r.body.deck, ...r.way[r.i + 1]);
      const p = this.world(this.aim), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d < .035) { r.i++; continue; }
      const step = Math.min(left / Math.ceil(left / .12), d);
      if (!this.shift(dx / d * step, dz / d * step, heads)) {
        // A long walk can end beside someone who has moved since
        // the tap. Give them room once, if the floor still leads to
        // the same corner. No extra stride and no retry at a closed gate.
        if (!r.detoured && d < 9 && heads.some(([u, v, w]) =>
          v - p.y >= .4 && v - p.y <= 2.3 && Math.hypot(u - p.x, w - p.z) < .64)) {
          const path = this.set.ground.way([p.x, p.y, p.z], [x, y, z], 256, heads);
          const end = path[path.length - 1];
          if (path.length > 2 && end[0] === x && end[1] === y && end[2] === z) {
            r.detoured = true;
            r.way.splice(r.i + 1, 0, ...path.slice(1, -1).map(q => inward(r.body.deck, ...q)));
            return;
          }
        }
        this.route = null;
        return;
      }
      left -= step;
      if (turn && d > .4) {
        const target = Math.atan2(dx, dz) - this.body.deck.ry;
        this.yaw += turnBy(this.yaw, target) * ease(2.6, dt);
        this.pitch += (-.03 - this.pitch) * ease(1.6, dt);
        turn = false;
      }
    }
    if (r.i + 1 >= r.way.length) this.route = null;
  }
  /** The player's own legs. f forward, s to the side, metres. */
  step(f: number, s: number): boolean {
    if (!this.free) return false; const a = this.yaw + this.body.deck.ry, dx = Math.sin(a) * f - Math.cos(a) * s, dz = Math.cos(a) * f + Math.sin(a) * s;
    return this.shift(dx, dz);
  }
  private shift(dx: number, dz: number, heads = this.neighbours()): boolean {
    const w = outward(this.body.deck, this.feet.x, this.feet.y, this.feet.z), p = { x: w[0], y: w[1], z: w[2] }, went = this.set.ground.stride(p, dx, dz, heads); if (!went) return false;
    this.leanTo = null; this.stand(p.x, p.y, p.z); this.stride += Math.hypot(p.x - w[0], p.z - w[2]); this.pace = 1; return true;
  }
  private stand(x: number, y: number, z: number) { const f = this.set.ground.floor(x, z, y + .05), b = f ? Object.values(this.set.bodies).find(o => o.deck === f.deck) : undefined; if (b && b !== this.body) { this.yaw += this.body.deck.ry - b.deck.ry; this.body = b; } this.feet.set(...inward(this.body.deck, x, y, z)); }
  world(out = new Vector3()): Vector3 { return out.set(...outward(this.body.deck, this.feet.x, this.feet.y, this.feet.z)); }

  // ---- every frame
  update(dt: number, time: number) {
    this.dt = dt; this.idle += dt; this.pace *= Math.exp(-dt * 6);
    const went = this.stride; if (this.route) this.follow(dt);
    { const n = Math.floor(this.stride / .74 + .5); if (n !== this.trod) { this.trod = n; if (this.pace > .2 && dt > 0) this.onstep(this.world(), this.route ? this.route.v : Math.max(1.4, (this.stride - went) / dt)); } }
    const high = this.height(); this.high += (high - this.high) * ease(5, dt);
    if (this.turnTo) {
      const t = this.turnTo, d = this.toward(t.at()), v = this.camera.fov * Math.PI / 360, off = (a: number, most: number) => Math.sign(a) * Math.max(0, Math.abs(a) - most * t.edge), dy = off(turnBy(this.yaw, d.yaw), Math.atan(Math.tan(v) * this.camera.aspect)), dp = off(d.pitch - this.pitch, v), k = t.k = Math.min(1, t.k + dt * 1.7), e = ease(t.rate * smooth(k), dt);
      this.yaw += dy * e; this.pitch += dp * e; if (!t.hold && Math.hypot(dy, dp) < .012) this.turnTo = null;
    }
    if (this.limit) { const [f, r, a, b] = this.limit, d = turnBy(f, this.yaw); if (Math.abs(d) > r) this.yaw = f + r * Math.sign(d); this.pitch = clamp(this.pitch, a, b); }
    this.zoom += (this.zoomTo - this.zoom) * (this.still ? 1 : ease(3.2, dt)); this.place(time);
    if (this.way) this.borne(this.way); else if (this.flight) this.glide(dt); if (this.hold) this.stay(this.hold);
  }
  private stay(h: { at: Vector3; to: Vector3; fov: number }) { const cam = this.camera; cam.position.copy(h.at); cam.up.copy(UP); cam.lookAt(h.to); cam.updateMatrixWorld(true); this.at.copy(h.at); this.ahead.copy(h.to).sub(h.at).normalize(); if (Math.abs(cam.fov - h.fov) > .02) { cam.fov = h.fov; cam.updateProjectionMatrix(); } }
  /** Not in anybody. The first half second makes up for wherever the head was turned, and the last of it for however whoever this is sways and breathes. */
  private borne(w: NonNullable<Eye['way']>) {
    const cam = this.camera, o = along(w.p, this.set, w.k, this.now), s = w.k * w.p.seconds, first = 1 - smooth(clamp(s / .7, 0, 1)), last = w.p.lying ? 0 : smooth(clamp((s - w.p.seconds + .8) / .8, 0, 1)), home = this.quat2.copy(cam.quaternion), goal = this.eyeTo.copy(cam.position), fov = cam.fov;
    cam.position.copy(o.at).addScaledVector(w.off, first).lerp(goal, last); cam.rotation.set(clamp(o.pitch + w.pitch * first, -1.5, 1.5), o.yaw + w.yaw * first + Math.PI, w.roll * first, 'YXZ'); this.quat.copy(cam.quaternion).slerp(home, last); cam.quaternion.copy(this.quat);
    const wide = Math.atan(Math.tan(this.plain() * Math.PI / 360) / o.lens * (1 + (w.lens - 1) * first)) * 360 / Math.PI, f = wide + (fov - wide) * last; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); }
    this.ahead.set(0, 0, -1).applyQuaternion(cam.quaternion); this.at.copy(cam.position);
  }
  private follow(dt: number) {
    const r = this.route!; if (r.tap) { this.followTap(r, dt); return; }
    let left = r.v * dt; const here = this.feet;
    while (left > 0 && r.i < r.way.length - 1) {
      const to = r.way[r.i + 1], dx = to[0] - here.x, dy = to[1] - here.y, dz = to[2] - here.z, l = Math.hypot(dx, dy, dz);
      if (l <= left) { here.set(...to); left -= l; r.i++; continue; }
      here.x += dx / l * left; here.y += dy / l * left; here.z += dz / l * left; this.stride += left; this.pace = 1; left = 0;
      if (this.idle > 1 && !this.turnTo && Math.hypot(dx, dz) > .4) { const y = Math.atan2(dx, dz); this.yaw += turnBy(this.yaw, y) * ease(2.6, dt); this.pitch += (-.03 - this.pitch) * ease(1.6, dt); }
    }
    if (r.i >= r.way.length - 1) { this.route = null; r.done(); }
  }
  private place(time: number) {
    const b = this.body, sway = this.still || this.steady ? 0 : 1, step = Math.sin(this.stride / .74 * Math.PI) * this.pace * sway;
    const want = new Vector3(); if (this.leanTo) { const l = this.leanTo.at; want.set(l.x - this.feet.x, 0, l.z - this.feet.z); const m = Math.min(1.5, want.length()); if (m > 0) want.setLength(m); }
    this.lean.lerp(want, this.still ? 1 : ease(3.4, this.dt));
    this.at.set(this.feet.x + this.lean.x + this.bow.x, this.feet.y + this.high + this.bow.y + Math.abs(step) * .028 - .012 * this.pace * sway + Math.sin(time * 1.25) * .0035 * sway, this.feet.z + this.lean.z + this.bow.z).applyMatrix4(b.group.matrixWorld);
    const y = this.yaw + b.deck.ry, c = Math.cos(this.pitch); this.ahead.set(Math.sin(y) * c, Math.sin(this.pitch), Math.cos(y) * c);
    const cam = this.camera; cam.position.copy(this.at); cam.rotation.set(this.pitch, y + Math.PI, -b.group.rotation.x * .45 * sway * Math.cos(this.yaw - HALF) + step * .0016, 'YXZ');
    this.lens();
  }
  /** Tall screens see more up and down so that they still see enough to the side. */
  private plain(stance = this.stance): number {
    // Make room on tall phones for Dell's two wrists opposite the red
    // pull, and for the pair of near shoulders at the mess table.
    const here = this.set.now;
    const acrossTable = stance === 'sit' && here?.place === 'kitchen';
    const atGlass = stance === 'helm' && here?.place === 'ferry' && here.year === 0;
    const across = 2 * Math.atan(Math.tan(24.5 * Math.PI / 180) / this.camera.aspect) * 180 / Math.PI;
    return clamp(Math.max(this.fov, across), 40, acrossTable || atGlass ? 90 : 80);
  }
  /** Leave the request on the left, away from our own raised fingers.
   * At the start of a saved question our head can still be in another body. */
  offer(aim: Vector3, from = this.at): Vector3 {
    const half = Math.tan(this.plain('stand') * Math.PI / 360);
    const turn = Math.atan(Math.min(.32, .70 * half * this.camera.aspect));
    aim.y -= Math.min(.22, .14 * half * Math.hypot(aim.x - from.x, aim.z - from.z));
    return aim.sub(from).applyAxisAngle(UP, -turn).add(from);
  }
  /** Give a foreground object some room in a narrow frame. Rotate only
   * the direction of the shot. Leave the mark, pitch and zoom alone. */
  include(from: Vector3, aim: Vector3, subject: Vector3, limit: number, stance = this.stance): Vector3 {
    const yaw = (p: Vector3) => Math.atan2(p.x - from.x, p.z - from.z);
    const apart = turnBy(yaw(aim), yaw(subject));
    const room = Math.atan(.71 * this.camera.aspect * Math.tan(this.plain(stance) * Math.PI / 360));
    if (Math.abs(apart) <= room) return aim;
    const by = Math.sign(apart) * Math.min(limit, Math.abs(apart) - room);
    return aim.sub(from).applyAxisAngle(UP, by).add(from);
  }
  private lens() { const cam = this.camera, a = cam.aspect, g = this.plain() * (1 - this.zoom * .3), n = this.near; if (n) this.nearer = Math.max(n.up, n.across / a) / 2 / Math.max(.2, n.at().distanceTo(this.at)); this.closer += ((n && !this.flying ? 1 : 0) - this.closer) * (this.still ? 1 : ease(2.4, this.dt));
    // Nobody's eyes are better than five times as good as they were.
    const t = Math.tan(g * Math.PI / 360), f = this.closer < .002 ? g : Math.atan(t * Math.pow(clamp(this.nearer / t, .2, 1), smooth(this.closer))) * 360 / Math.PI;
    // Only after turning out over open water. Restore room for hands
    // immediately on looking away, even while the zoom is easing out.
    const clip = n?.clip && this.closer > .7 && !this.flying && !this.hold ? n.clip : this.normalNear;
    if (Math.abs(cam.fov - f) > .02 || cam.near !== clip) { cam.fov = f; cam.near = clip; cam.updateProjectionMatrix(); }
    this.make();
  }
  /** Whatever is being looked at goes to the middle of what is left of the picture. */
  private make() {
    const o = this.over, a = this.aside, k = this.still ? 1 : ease(3.4, this.dt), cam = this.camera, dx = (a.x - o.x) * k, dy = (a.y - o.y) * k; if (Math.abs(dx) + Math.abs(dy) < .02 && (o.x || o.y || !cam.view?.enabled)) return; o.x += dx; o.y += dy; if (!a.x && !a.y && Math.abs(o.x) + Math.abs(o.y) < .6) { o.x = o.y = 0; cam.clearViewOffset(); return; }
    const e = this.set.stage.renderer.domElement, w = e.clientWidth || 1, h = e.clientHeight || 1; cam.setViewOffset(w, h, -o.x, -o.y, w, h);
  }
  private quat = new Quaternion(); private quat2 = new Quaternion(); private spot = new Vector3(); private eyeTo = new Vector3();
  private glide(dt: number) {
    const f = this.flight!; f.k = Math.min(1, f.k + dt / f.s); const u = f.k, k = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, cam = this.camera;
    const home = this.quat2.copy(cam.quaternion), goal = this.eyeTo.copy(cam.position);
    f.curve.getPoint(k, this.spot); const near = f.home ? smooth(clamp((k - .86) / .14, 0, 1)) : 1 - smooth(clamp(k / .12, 0, 1)); cam.position.copy(this.spot).lerp(goal, near);
    const n = f.look.length - 1, q = clamp(k * n, 0, n - 1e-6), i = Math.floor(q), look = this.spot.copy(f.look[i]).lerp(f.look[i + 1] ?? f.look[i], smooth(q - i));
    cam.up.copy(UP); cam.lookAt(look); this.quat.copy(cam.quaternion).slerp(home, near); cam.quaternion.copy(this.quat); this.ahead.set(0, 0, -1).applyQuaternion(cam.quaternion); this.at.copy(cam.position);
    f.pass?.(k); if (f.k >= 1) { if (f.home) this.flight = null; f.done(); }
  }
}
