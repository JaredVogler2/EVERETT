// Everything about the town that will not keep still: doors, wheels, a fan,
// the machine three trades are waiting for, and the birds.
import { Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Object3D, Quaternion, Vector3, type BufferGeometry } from 'three';
import { bits } from '../core/dice.ts';
import { Glass } from '../render/mirror.ts';
import { toGeometry } from '../render/paint.ts';
import { MIRROR, WINGED, WINGS } from '../render/pieces/landing/round.ts';
import type { Mesh as Cut } from '../render/kit.ts';
import type { Options } from '../render/pieces/index.ts';
import { Iron } from './bar.ts';
import type { Area } from './layout.ts';
import { clamp, ease, smooth } from './pulse.ts';
import type { Shop } from './shopfront.ts';
import type { TownSet } from './set.ts';

const HALFTURN = Math.PI / 2;
/** Over the middle of the transom, where the big oar turns. */
const STERN = [-9.62, 2.63, 0] as const;
/** One pull: in, back, out, and round again with the blade flat. */
function pulled(p: number): { sweep: number; dip: number; feather: number } { const drive = smooth(clamp((p - .1) / .44, 0, 1)), back = smooth(clamp((p - .6) / .38, 0, 1)), wet = smooth(clamp(p / .12, 0, 1)) * (1 - smooth(clamp((p - .5) / .1, 0, 1))); return { sweep: .56 - 1.06 * drive + 1.06 * back, dip: .2 + .22 * wet, feather: (1 - smooth(clamp(p / .1, 0, 1)) * (1 - smooth(clamp((p - .54) / .1, 0, 1)))) * 1.3 }; }
const TILT = -.92, STAND = -.485, UP = new Vector3(0, 1, 0), ALONG = new Vector3(1, 0, 0), rnd = (...k: number[]) => bits(77, k[0], k[1] ?? 0) / 4294967296;
/** The same object in a few positions, like the corner of a schoolbook. */
class Flip { readonly root = new Group(); private pages: Mesh[] = []; at = 0; to = 0; add(m: Mesh) { m.visible = this.pages.length === 0; this.pages.push(m); this.root.add(m); } show(k: number) { const n = Math.round(clamp(k, 0, 1) * (this.pages.length - 1)); this.pages.forEach((p, i) => { p.visible = i === n; }); } get full() { return this.pages.length > 1; } }

export class Moving {
  private set: TownSet; private shop: Shop; private made = new Map<string, Promise<void>>(); private hung: { o: Object3D; on: string }[] = [];
  /** Her door when it is shut, for whoever would like to know if they can get by. */
  shut: Cut | null = null;
  /** How far round the wheel of the bus is. */ get turned_(): number { return this.steer.rotation.x; }
  readonly doors = new Flip(); readonly bill = new Flip(); private steer = new Object3D(); private tyres: Object3D[] = []; private fan = new Object3D(); private head = new Object3D(); private bit = new Object3D(); private crank = new Object3D(); private third = new Object3D(); readonly handle = new Object3D(); /** Where a hand goes on it. The bobbin turns in your hand, so this doesn't. */ readonly knob = new Object3D();
  private flock: { body: InstancedMesh; left: InstancedMesh; right: InstancedMesh; still: InstancedMesh } | null = null; private waders: { root: Group; neck: Object3D; seed: number }[] = [];
  private went = 0; private lastBus = new Vector3(); private turned = 0; private count = 0;
  /** Somebody else has hold of these. Seconds of story in which they do as they are told. */
  beak: number | null = null;
  /** The same for a pair of oars, or the big one over the stern: how far through a stroke. */
  oar: number | null = null; scull: number | null = null; readonly oars: Object3D[] = []; readonly big = new Object3D(); private out = 0; private stroke = 0;
  /** What gets lifted at the club. */
  readonly iron: Iron;
  constructor(set: TownSet, shop: Shop) { this.set = set; this.shop = shop; this.iron = new Iron((n, o) => this.cut(n, o), set.paint); }

  private async cut(name: string, opt?: Options): Promise<BufferGeometry | null> { const c = await this.shop.cut(name, opt); return c && c.index.length ? toGeometry(c) : null; }
  private mesh(g: BufferGeometry): Mesh { const m = new Mesh(g, this.set.paint); m.castShadow = m.receiveShadow = true; return m; }
  private once(k: string, f: () => Promise<void>): Promise<void> { let p = this.made.get(k); if (!p) this.made.set(k, p = f()); return p; }
  private hang(o: Object3D, on: string) { this.hung.push({ o, on }); this.pin(o, on); }
  private pin(o: Object3D, on: string) { const p = this.set.spot(on); if (!p) { o.removeFromParent(); return; } if (o.parent !== p.body.group) p.body.group.add(o); o.position.set(...p.at); }
  /** The pieces have been moved about. Put everything back where it hangs. */
  settle() { for (const { o, on } of this.hung) this.pin(o, on); }

  async need(area: Area): Promise<void> {
    if (area === 'bus') await this.once('bus', async () => {
      const [tyre, wheel, ...leaves] = await Promise.all([this.cut('busTyre'), this.cut('busWheel'), ...[0, .25, .5, .75, 1].map(open => this.shop.cut('busDoor', { open }))]); this.shut = leaves[0]; for (const c of leaves) if (c?.index.length) this.doors.add(this.set.piece(c)); this.set.bodies.bus.group.add(this.doors.root);
      const glass = (g: Glass, on: string, turn: number, tip: number) => { const o = new Object3D(); o.rotation.set(tip, turn, 0, 'YXZ'); o.add(g.mesh); this.hang(o, on); this.set.stage.glasses.push(g); };
      glass(new Glass(MIRROR.edge, { bulge: MIRROR.bulge }), 'bus.mirror', MIRROR.turn, MIRROR.tip); WINGS.forEach((w, i) => glass(new Glass(WINGED, { round: true, bulge: .24, deep: 80, lift: .0025 }), i ? 'bus.wing' : 'bus.wingL', w.turn, w.tip));
      if (wheel) { const tip = new Object3D(); tip.rotation.z = TILT; this.steer.add(this.mesh(wheel)); tip.add(this.steer); const o = new Object3D(); o.add(tip); this.hang(o, 'bus.wheel'); }
      if (tyre) for (const n of ['FL', 'FR', 'RL', 'RR']) { const o = new Object3D(), spin = new Object3D(); o.rotation.y = n[1] === 'L' ? Math.PI : 0; spin.add(this.mesh(tyre)); o.add(spin); spin.userData.side = n[1] === 'L' ? -1 : 1; this.tyres.push(spin); this.hang(o, 'bus.axle' + n); }
    });
    if (area === 'yard') await this.once('fan', async () => { const g = await this.cut('kitchenFan'); if (g) { this.fan.add(this.mesh(g)); this.hang(this.fan, 'kitchen.fan'); } });
    if (area === 'works') await this.once('machine', async () => {
      const [head, bit, crank, wheel] = await Promise.all([this.cut('fixtureHead'), this.cut('fixtureSpindle'), this.cut('fixtureCrank'), this.cut('fixtureWheel', { load: 2 })]);
      if (head) { this.head.add(this.mesh(head)); this.hang(this.head, 'fixture.head0'); } if (bit) { this.bit.add(this.mesh(bit)); this.bit.position.set(0, .56, 0); this.head.add(this.bit); } if (crank) { this.crank.add(this.mesh(crank)); this.crank.position.set(.14, .04, .43); this.head.add(this.crank); } if (wheel) { this.third.add(this.mesh(wheel)); this.hang(this.third, 'fixture.axle'); }
    });
    if (area === 'fair') await this.once('fair', async () => {
      const [crank, ...pecks] = await Promise.all([this.cut('fairCrank', { turn: 0 }), ...[0, .12, .28, .46, .64, .82, 1].map(peck => this.cut('fairHeron', { peck }))]); for (const g of pecks) if (g) this.bill.add(this.mesh(g)); this.hang(this.bill.root, 'fair.stand');
      if (crank) { const m = this.mesh(crank), out = new Object3D(); m.rotation.y = -STAND; this.knob.position.set(.15, 0, .07); this.handle.add(m, this.knob); out.rotation.y = STAND; out.add(this.handle); this.hang(out, 'fair.handle'); }
    });
    if (area === 'shops') await this.once('iron', () => this.iron.need((o, on) => this.hang(o, on)));
    if (area === 'row') await this.once('oars', async () => { const g = await this.cut('rowOar'); if (g) for (let i = 0; i < 2; i++) { const o = new Object3D(); o.rotation.order = 'YXZ'; o.add(this.mesh(g)); this.set.bodies.rowboat.group.add(o); this.oars.push(o); } });
    if (area === 'ferry') await this.once('sweep', async () => { const [g, c] = await Promise.all([this.cut('sweep'), this.cut('crutch')]); if (g) { this.big.rotation.order = 'YXZ'; this.big.add(this.mesh(g)); } const o = new Object3D(); if (c) o.add(this.mesh(c)); o.add(this.big); o.position.set(...STERN); o.visible = false; this.big.userData.all = o; this.set.bodies.ferry.group.add(o); });
    if (area === 'landing' || area === 'yard' || area === 'ferry') await this.once('birds', async () => {
      const [body, sat, left, right, wader, neck] = await Promise.all([this.cut('gull'), this.cut('gull', { legs: 'down' }), this.cut('gullWing'), this.cut('gullWing', { side: 'R' }), this.cut('wader', { stance: 'one' }), this.cut('waderNeck')]);
      if (body && sat && left && right) { const many = (g: BufferGeometry, n: number) => { const m = new InstancedMesh(g, this.set.paint, n); g.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4)); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; this.set.air.add(m); return m; }; this.flock = { body: many(body, FLY + AFTER), left: many(left, FLY + AFTER), right: many(right, FLY + AFTER), still: many(sat, PERCH.length) }; }
      if (wader && neck) for (const [i, [x, y, z, ry]] of WADE.entries()) { const root = new Group(), n = new Object3D(); root.add(this.mesh(wader)); n.position.set(.178, .765, 0); n.add(this.mesh(neck)); root.add(n); root.position.set(x, y, z); root.rotation.y = ry; root.scale.setScalar(1.16); this.set.air.add(root); this.waders.push({ root, neck: n, seed: i * 7.3 }); }
    });
  }

  /** Does she have her door open? Until she is about to go, and as soon as she is there. */
  ajar(t: number): boolean { const b = this.set.trips.bus; return !b || t < b.leaves - .12 || t > b.arrives; }
  private m = new Matrix4(); private q = new Quaternion(); private q2 = new Quaternion(); private p = new Vector3(); private one = new Vector3(1, 1, 1); private hinge = new Vector3(); private wing = new Quaternion();
  update(dt: number, t: number, time: number, eye: Vector3, still: boolean) {
    const s = this.set, bus = s.bodies.bus, minute = ((t % 1440) + 1440) % 1440;
    if (this.doors.full) { const open = !bus.under && this.ajar(t); this.doors.to = open ? 1 : 0; this.doors.at += clamp(this.doors.to - this.doors.at, -dt * 1.15, dt * 1.15); this.doors.show(smooth(this.doors.at)); }
    { const g = bus.group.position, d = g.distanceTo(this.lastBus); if (d < 4) { this.went += d; const v = bus.deck.ry - this.turned; this.steer.rotation.x += ((d > 1e-4 ? clamp(-v / d * 9, -2.6, 2.6) : 0) - this.steer.rotation.x) * ease(5, dt); } this.lastBus.copy(g); this.turned = bus.deck.ry; for (const o of this.tyres) o.rotation.z = -this.went / .44 * o.userData.side; }
    const shift = minute > 435 && minute < 1005 && !(minute > 718 && minute < 765); if (!still && minute > 330 && minute < 1300) this.fan.rotation.y += dt * 4.4;
    // The machine only ever has one job on it, and somebody is always waiting for the next.
    if (this.head.parent && s.spot('fixture.head0')) { const a = s.spot('fixture.head0')!.at, b = s.spot('fixture.head1')?.at ?? a, on = shift && s.busy > 0; const u = on && !still ? (this.count += dt) / 38 : this.count / 38, f = u % 1, k = f < .82 ? smooth(f / .82) : 1 - smooth((f - .82) / .18); this.head.position.x = a[0] + (b[0] - a[0]) * k; this.bit.rotation.y += on && !still && f < .82 ? dt * 21 : 0; this.bit.position.y = .56 - (on && f < .82 ? .12 : 0); this.crank.rotation.z = -k * 46; this.third.rotation.z = -(Math.floor(u) + smooth(clamp((f - .9) / .1, 0, 1))) * Math.PI * 2 / 3; }
    if (this.bill.full) this.bill.show(this.beak ?? 0);
    if (this.oars.length) {
      const boat = s.bodies.rowboat, on = boat.under || this.oar !== null; this.out += ((on ? 1 : 0) - this.out) * ease(3.4, dt); if (this.oar === null) this.stroke = boat.under && !still ? (this.stroke + dt / 1.85) % 1 : 1; const p = pulled(this.oar ?? this.stroke);
      this.oars.forEach((o, i) => { const side = i ? 1 : -1, k = smooth(clamp(this.out, 0, 1)); o.position.set(-.55 + .39 * k, .4 + .13 * k, side * (.3 + .355 * k)); const yaw = side > 0 ? p.sweep : Math.PI - p.sweep; o.rotation.set(p.dip * k, HALFTURN + (yaw - HALFTURN) * k, side * p.feather * k); });
    }
    { const all = this.big.userData.all as Object3D | undefined; if (all) { all.visible = this.scull !== null; const q = (this.scull ?? 0) * Math.PI * 2; this.big.rotation.set(.52 + Math.cos(q * 2) * .02, -HALFTURN + Math.sin(q) * .34, Math.cos(q) * .75); } }
    this.fly(time, minute, eye, still);
  }
  private fly(time: number, minute: number, eye: Vector3, still: boolean) {
    const f = this.flock, day = minute > 360 && minute < 1135; for (const w of this.waders) { w.root.visible = w.root.position.distanceTo(eye) < 130; const t = still ? 0 : time + w.seed; w.neck.rotation.y = Math.sin(t * .07) * .7 + Math.sin(t * .19) * .25; w.neck.rotation.z = Math.sin(t * .11) * .06; }
    if (!f) return; const here = eye.x > 0 ? 0 : 1; f.body.visible = f.left.visible = f.right.visible = day; const t = still ? 20 : time;
    for (let i = 0; i < FLY; i++) {
      const r = 13 + rnd(i, 1) * 30, w = (.085 + rnd(i, 2) * .05) * (i % 2 ? 1 : -1), a = t * w * 2.2 + rnd(i, 3) * 6.283, x0 = (here ? -206 : 206) + (rnd(i, 4) - .5) * 44, z0 = -8 + (rnd(i, 5) - .5) * 60, h = 9 + rnd(i, 6) * 13;
      const at = (a: number) => this.p.set(x0 + Math.cos(a) * r, h + Math.sin(a * 2.3 + i) * 2.1 + Math.sin(a * .7) * 1.3, z0 + Math.sin(a) * r * .72); const b = at(a + .05 * Math.sign(w)).clone(), c = at(a).clone(), yaw = Math.atan2(-(b.z - c.z), b.x - c.x), climb = clamp((b.y - c.y) / Math.max(.01, b.distanceTo(c)), -.5, .5), bank = Math.sign(w) * .34, beat = smooth(clamp(Math.sin(t * .31 + i * 2.1) * 1.4 + climb * 2, 0, 1));
      this.q.setFromAxisAngle(UP, yaw).multiply(this.q2.setFromAxisAngle(SIDE, climb * .7)).multiply(this.q2.setFromAxisAngle(ALONG, bank)); this.m.compose(c, this.q, this.one); f.body.setMatrixAt(i, this.m);
      const flap = .10 + Math.sin(t * 8.4 + i * 3) * .62 * beat; for (const [m, s] of [[f.left, -1], [f.right, 1]] as const) { this.hinge.set(.03, .03, s * .045).applyQuaternion(this.q).add(c); this.wing.copy(this.q).multiply(this.q2.setFromAxisAngle(ALONG, -s * flap)); this.m.compose(this.hinge, this.wing, this.one); m.setMatrixAt(i, this.m); }
    }
    // Whoever is not doing that is behind the shrimp boat, telling it so.
    const her = this.set.traffic.her, off = !her.out || her.nets || this.set.now.year >= 34 || Math.hypot(her.x - eye.x, her.z - eye.z) > 460; for (let i = 0; i < AFTER; i++) { const j = FLY + i; if (off) { this.m.makeScale(0, 0, 0); f.body.setMatrixAt(j, this.m); f.left.setMatrixAt(j, this.m); f.right.setMatrixAt(j, this.m); continue; }
      const u = t * (.5 + .3 * rnd(i, 21)) + i * 1.9, on = -9 - 4.5 * i * .8 + Math.sin(u) * 3.4, side = Math.sin(u * .73 + i * 2.4) * 4.2, up = 4.4 + 2.2 * rnd(i, 22) + Math.sin(u * 1.31) * 1.7, cy = Math.cos(her.ry), sy = Math.sin(her.ry); this.p.set(her.x + cy * on + sy * side, up, her.z - sy * on + cy * side); this.q.setFromAxisAngle(UP, her.ry + Math.cos(u * .73 + i * 2.4) * .5).multiply(this.q2.setFromAxisAngle(ALONG, Math.sin(u * .73 + i * 2.4) * .4)); this.m.compose(this.p, this.q, this.one); f.body.setMatrixAt(j, this.m);
      const flap = .12 + Math.sin(t * 8.9 + i * 2.3) * .55 * smooth(clamp(Math.cos(u * 1.31) * 1.5 + .3, 0, 1)), c = this.p.clone(); for (const [m, s] of [[f.left, -1], [f.right, 1]] as const) { this.hinge.set(.03, .03, s * .045).applyQuaternion(this.q).add(c); this.wing.copy(this.q).multiply(this.q2.setFromAxisAngle(ALONG, -s * flap)); this.m.compose(this.hinge, this.wing, this.one); m.setMatrixAt(j, this.m); } }
    PERCH.forEach(([x, y, z], i) => { const d = still ? 0 : Math.sin(time * .13 + i * 4) * .5; this.q.setFromAxisAngle(UP, i * 1.9 + d); this.m.compose(this.p.set(x, y + .181, z), this.q, this.one); f.still.setMatrixAt(i, this.m); });
    f.body.instanceMatrix.needsUpdate = f.left.instanceMatrix.needsUpdate = f.right.instanceMatrix.needsUpdate = f.still.instanceMatrix.needsUpdate = true;
  }
}
const SIDE = new Vector3(0, 0, 1), FLY = 9, AFTER = 6;
/** Posts with somebody on them. */
const PERCH: [number, number, number][] = [[188.36, 2.86, 2.3], [215.6, 3.1, -16.4], [-188.4, 2.92, -2.35], [231.6, 5.02, 3.1]];
/** Shallow water, and nobody about. */
const WADE: [number, number, number, number][] = [[212.6, -.32, -27.4, 2.6], [-233.2, -.22, -30.5, .4], [8.8, -.42, 19.4, 1.9]];
