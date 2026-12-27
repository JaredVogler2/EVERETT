// What goes by whether or not anybody looks up: a shrimp boat with a living to
// make, another waiting on a part, and the birds who live off the first one.
import { Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type PerspectiveCamera } from 'three';
import { bits } from '../core/dice.ts';
import { toGeometry } from '../render/paint.ts';
import type { Options } from '../render/pieces/index.ts';
import type { Area } from './layout.ts';
import { clamp, smooth } from './pulse.ts';
import type { TownSet } from './set.ts';
import type { Shop } from './shopfront.ts';

const TURN = Math.PI * 2, NORTH = Math.PI / 2, rnd = (...k: number[]) => bits(131, k[0], k[1] ?? 0) / 4294967296, UP = new Vector3(0, 1, 0), ALONG = new Vector3(1, 0, 0), ACROSS = new Vector3(0, 0, 1);
/** Minute, place, and how fast through it, if that matters. */
type Key = readonly [number, number, number, number?, number?];
/** Alongside, bow to the town. */
const BERTH = [[186.75, 65.5], [186.75, 82]] as const;
const DOWN = 284, HOME = 1084.5, IDLE: readonly [number, number] = [275, 1094.8];
/** All day up and down off the mouth of the river, with the doors open: half a lap more than an even number, so that she ends up on the right side to come in. */
const LAP = TURN * 56.5 / (HOME - DOWN), drag = (m: number) => { const a = (m - DOWN) * LAP; return { x: 30 + 260 * Math.cos(a), z: 880 + 90 * Math.sin(a), vx: -260 * LAP * Math.sin(a), vz: 90 * LAP * Math.cos(a) }; };
const LEAVE: readonly Key[] = [[275, 186.75, 82, 0, 0], [276, 186.3, 91], [277, 180.5, 98.5, -6, 2], [278, 170, 97, -9, 0], [279, 161, 106], [280, 156, 142], [281.6, 172, 330], [283, 246, 600], [DOWN, 290, 880, 0, 90 * LAP]];
const RETURN: readonly Key[] = [[HOME, -230, 880, 0, -90 * LAP], [1087.4, -40, 640], [1089.6, 88, 430], [1091.3, 130, 250], [1092.4, 151, 158], [1093.3, 172, 114], [1094.1, 184.2, 93], [IDLE[1], 186.75, 82, 0, 0]];
function along(way: readonly Key[], m: number): { x: number; z: number; vx: number; vz: number } {
  let i = 0; while (i < way.length - 2 && m >= way[i + 1][0]) i++; const v = (j: number, k: 1 | 2): number => { const q = way[j], said = q[k + 2]; if (said !== undefined) return said; const a = way[Math.max(0, j - 1)], b = way[Math.min(way.length - 1, j + 1)]; return (b[k] as number - (a[k] as number)) / (b[0] - a[0]); };
  const a = way[i], b = way[i + 1], T = b[0] - a[0], u = clamp((m - a[0]) / T, 0, 1), one = (k: 1 | 2) => { const p = a[k], q = b[k], s = v(i, k) * T, e = v(i + 1, k) * T, c = 3 * (q - p) - 2 * s - e, d = 2 * (p - q) + s + e; return [p + u * (s + u * (c + u * d)), (s + u * (2 * c + 3 * u * d)) / T]; }, [x, vx] = one(1), [z, vz] = one(2); return { x, z, vx, vz };
}
/** The bow, while she is being got out from behind the other one. */
const SWING: readonly (readonly [number, number])[] = [[275, 0], [276, .1], [277, .82], [278, 1.62], [279, 2.6], [280, 3.0]];
/** Where she is at any minute of any day. It works as well backward. */
export function shrimping(t: number): { x: number; z: number; ry: number; speed: number; nets: boolean; out: boolean } {
  const m = ((t % 1440) + 1440) % 1440; if (m <= IDLE[0] || m >= IDLE[1]) return { x: BERTH[1][0], z: BERTH[1][1], ry: NORTH, speed: 0, nets: false, out: false };
  const p = m < DOWN ? along(LEAVE, m) : m < HOME ? drag(m) : along(RETURN, m), free = Math.atan2(-p.vz, p.vx); let ry = free; const lean = (a: number, b: number, k: number) => a + (((b - a) % TURN + TURN * 1.5) % TURN - Math.PI) * k;
  if (m < 280) { let i = 0; while (i < SWING.length - 2 && m >= SWING[i + 1][0]) i++; const [a, x] = SWING[i], [b, y] = SWING[i + 1]; ry = lean(NORTH + x + (y - x) * smooth((m - a) / (b - a)), free, smooth(clamp(m - 279, 0, 1))); } else if (m > 1094) ry = lean(free, NORTH, smooth(clamp((m - 1094) / .75, 0, 1)));
  return { x: p.x, z: p.z, ry, speed: Math.hypot(p.vx, p.vz) / 60, nets: m > DOWN + .6 && m < HOME - .4, out: true };
}

/** The way the pelicans come: up the town's side, across well below the ferry, and back down the other. */
const LINE = (() => { const way = [[196, 760], [158, 470], [141, 230], [112, 112], [40, 62], [-52, 60], [-128, 108], [-166, 250], [-190, 480], [-250, 760]] as const, at: { x: number; z: number; d: number }[] = [], p = (i: number) => way[clamp(i, 0, way.length - 1)]; let d = 0; for (let i = 0; i + 1 < way.length; i++) for (let j = 0; j < 12; j++) { const t = j / 12, a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2), f = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t), q = { x: f(0), z: f(1) }, l = at[at.length - 1]; if (l) d += Math.hypot(q.x - l.x, q.z - l.z); at.push({ ...q, d }); } return { at, length: d }; })();
function online(d: number, out: Vector3): number { const { at } = LINE; let a = 0, b = at.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (at[m].d <= d) a = m; else b = m; } const p = at[a], q = at[b], k = clamp((d - p.d) / (q.d - p.d), 0, 1); out.set(p.x + (q.x - p.x) * k, 0, p.z + (q.z - p.z) * k); return Math.atan2(-(q.z - p.z), q.x - p.x); }
/** Meters from which a bird is worth drawing: on its feet, by what is doing the drawing, and on the wing. */
const FILE = 7, PACE = 9.2, LULL = 75, CLOSE = { high: 170, medium: 110, low: 70 }, ALOFT = { high: 300, medium: 210, low: 130 };

interface Boat { root: Group; near: Mesh | null; far: Mesh | null; down: Mesh | null }
export class Traffic {
  private set: TownSet; private shop: Shop; private made = new Map<string, Promise<void>>(); private boats: [Boat, Boat]; private egrets: { body: InstancedMesh; neck: InstancedMesh } | null = null; private sat: InstancedMesh | null = null; private flying: { body: InstancedMesh; wings: InstancedMesh } | null = null;
  /** The one with a day's work to do. */
  her = shrimping(0); private glide = rnd(1) * 90; private last = 0; private close: number = CLOSE.high; private aloft: number = ALOFT.high;
  constructor(set: TownSet, shop: Shop) { this.set = set; this.shop = shop; const boat = (): Boat => { const root = new Group(); root.visible = false; set.air.add(root); return { root, near: null, far: null, down: null }; }; this.boats = [boat(), boat()]; }
  private async cut(name: string, opt?: Options): Promise<BufferGeometry | null> { const c = await this.shop.cut(name, opt); return c && c.index.length ? toGeometry(c) : null; }
  private once(k: string, f: () => Promise<void>): Promise<void> { let p = this.made.get(k); if (!p) this.made.set(k, p = f()); return p; }
  private hang(b: Boat, as: 'near' | 'far' | 'down', g: BufferGeometry | null) { if (!g) return; const m = new Mesh(g, this.set.paint); m.castShadow = as === 'near'; m.receiveShadow = true; m.visible = false; m.name = `boat.${as}`; b[as] = m; b.root.add(m); if (as === 'down') this.set.stage.water?.hide.push(m); }
  /** A post has a bird on it whether or not the river says so. What flies low over the river is in it. */
  private many(g: BufferGeometry, n: number, flies = false): InstancedMesh { const m = new InstancedMesh(g, this.set.paint, n); g.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4)); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.visible = false; this.set.air.add(m); if (!flies) this.set.stage.water?.hide.push(m); return m; }
  async need(area: Area): Promise<void> {
    if (area === 'river') await this.once('far', async () => {
      const [a, b, down, egret, neck, sat, up, wings] = await Promise.all([this.cut('shrimpBoat', { which: 'nevertheless', far: 1 }), this.cut('shrimpBoat', { which: 'meanwhile', far: 1 }), this.cut('shrimpBoat', { which: 'meanwhile', nets: 'down' }), this.cut('egret'), this.cut('egretNeck'), this.cut('pelican'), this.cut('pelican', { up: 1 }), this.cut('pelicanWings')]);
      this.hang(this.boats[0], 'far', a); this.hang(this.boats[1], 'far', b); this.hang(this.boats[1], 'down', down); if (egret && neck) this.egrets = { body: this.many(egret, WADING), neck: this.many(neck, WADING) }; if (sat) this.sat = this.many(sat, POSTS); if (up && wings) this.flying = { body: this.many(up, FILE, true), wings: this.many(wings, FILE, true) };
    });
    if (area === 'marsh') await this.once('near', async () => { const [a, b] = await Promise.all([this.cut('shrimpBoat', { which: 'nevertheless' }), this.cut('shrimpBoat', { which: 'meanwhile' })]); this.hang(this.boats[0], 'near', a); this.hang(this.boats[1], 'near', b); });
  }

  private m = new Matrix4(); private q = new Quaternion(); private r = new Quaternion(); private p = new Vector3(); private s = new Vector3(1, 1, 1); private n = new Vector3();
  /** Returns the wake she is making, if she is making one. */
  update(dt: number, t: number, time: number, eye: Vector3, still: boolean): { x: number; z: number; heading: number; speed: number; length: number } | null {
    const back = t < this.last - 1e-6, minute = ((t % 1440) + 1440) % 1440, day = minute > 345 && minute < 1170, working = this.set.now.year < 34, her = this.her = shrimping(t), tier = this.set.stage.tier ?? 'high', high = tier === 'high'; this.last = t; this.close = CLOSE[tier]; this.aloft = ALOFT[tier];
    this.boats.forEach((b, i) => {
      const [x, z, ry, v] = i ? [her.x, her.z, her.ry, her.speed] : [BERTH[0][0], BERTH[0][1], NORTH, 0], d = Math.hypot(eye.x - x, eye.z - z); b.root.visible = working; if (!working) return; const f = 2.1 + i * 3.3, sway = still ? 0 : v > .3 ? 1.5 : 1;
      b.root.position.set(x, this.set.stage.water.level + (Math.sin(time * .74 + f) * .026 + Math.sin(time * 1.21 + f * 2) * .013) * sway, z); b.root.rotation.set((Math.sin(time * .66 + f) * .0105 + Math.sin(time * 1.07 + f) * .005) * sway, ry, (Math.sin(time * .58 + f) * .0042) * sway + Math.min(.014, v * .005), 'YXZ');
      const near = !!b.near && d < (high ? 125 : 72), down = !!b.down && i === 1 && her.nets; if (b.near) b.near.visible = near && !down; if (b.down) b.down.visible = down; if (b.far) b.far.visible = !near && !down;
    });
    this.facing(eye); this.wade(t, time, eye, day, still); this.perch(t, time, eye, day, still); this.file(dt, back, time, day, still);
    return working && her.out && her.speed > .25 && Math.hypot(eye.x - her.x, eye.z - her.z) < 420 ? { x: her.x, z: her.z, heading: -her.ry, speed: Math.min(1, her.speed / 2), length: 14 } : null;
  }
  /** Which way anybody is looking, and how much of it they see. Nothing with feathers is drawn behind their back. */
  private look = { x: 0, z: 0, fx: 0, fz: 1, cos: -2 };
  private facing(eye: Vector3) { const l = this.look, c = this.set.stage.camera as PerspectiveCamera | undefined; l.x = eye.x; l.z = eye.z; l.cos = -2; if (!c?.isPerspectiveCamera) return; const f = c.getWorldDirection(this.n), flat = Math.hypot(f.x, f.z); if (flat < .5) return; l.fx = f.x / flat; l.fz = f.z / flat; l.cos = Math.cos(Math.min(Math.PI, Math.atan(Math.tan(c.fov * Math.PI / 360) * Math.max(1, c.aspect)) / flat + .22)); }
  private ahead(x: number, z: number): boolean { const l = this.look, a = x - l.x, b = z - l.z; return a * l.fx + b * l.fz > Math.hypot(a, b) * l.cos - .5; }
  /** Up to their shins, a step at a time. Which step, and which of them came at all, is a matter of the hour. */
  private wade(t: number, time: number, eye: Vector3, day: boolean, still: boolean) {
    const e = this.egrets; if (!e) return; let n = 0; const today = Math.floor(t / 1440), tint = e.body.geometry.getAttribute('aTint') as InstancedBufferAttribute, tint2 = e.neck.geometry.getAttribute('aTint') as InstancedBufferAttribute;
    if (day) for (let i = 0; i < WADING; i++) {
      const a = this.set.spot(`wade.${i}`)?.at, b = this.set.spot(`wade.${i}.to`)?.at; if (!a || !b) break; if (rnd(i, today * 3 + 1) < .26) continue; const reach = Math.hypot(a[0] - eye.x, a[2] - eye.z); if (reach > this.close || reach < 5 || !this.ahead(a[0], a[2])) continue; const long = Math.hypot(b[0] - a[0], b[2] - a[2]), steps = Math.max(3, Math.round(long / .24)), u = t * (1.6 + rnd(i, 5) * 1.6) + rnd(i, 7) * 60, k = Math.floor(u), f = smooth(clamp(((u - k) - .78) / .22, 0, 1)), saw = (((k + f) % (steps * 2)) + steps * 2) % (steps * 2), way = saw < steps ? saw / steps : 2 - saw / steps, turn = smooth(clamp((saw < 1 ? saw + .5 : saw > steps * 2 - .5 ? saw - steps * 2 + .5 : 2) / 1, 0, 1)), turned = smooth(clamp((saw - steps + .5) / 1, 0, 1));
      const blue = rnd(i, 9) < .24, size = blue ? 1.22 : .82 + rnd(i, 10) * .2, ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]) + Math.PI * (turned + 1 - turn) + (rnd(i, 11) - .5) * .5 + Math.sin(u * .37) * .16; this.p.set(a[0] + (b[0] - a[0]) * way, a[1] + (b[1] - a[1]) * way + .04, a[2] + (b[2] - a[2]) * way); this.q.setFromAxisAngle(UP, ry); this.m.compose(this.p, this.q, this.s.setScalar(size)); e.body.setMatrixAt(n, this.m);
      // Nothing, for a long time, and then a fish.
      const w = still ? 0 : time, c = (t * 60 + rnd(i, 12) * 90) % 74, hit = smooth(clamp((c - 70) / .22, 0, 1)) * (1 - smooth(clamp((c - 71.1) / .9, 0, 1))), low = smooth(clamp((Math.sin(u * .21 + i) - .35) * 1.6, 0, 1)); this.n.set(.17, .74, 0).multiplyScalar(size).applyQuaternion(this.q).add(this.p); this.q.multiply(this.r.setFromAxisAngle(UP, Math.sin(w * .09 + i * 2) * .5 * (1 - hit))).multiply(this.r.setFromAxisAngle(ACROSS, -.1 - low * .5 - hit * 1.35 + Math.sin(w * .23 + i) * .03)); this.m.compose(this.n, this.q, this.s); e.neck.setMatrixAt(n, this.m); for (const o of [tint, tint2]) if (blue) o.setXYZ(n, .44, .5, .57); else o.setXYZ(n, 1, 1, 1); n++;
    }
    for (const m of [e.body, e.neck]) { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; m.geometry.getAttribute('aTint').needsUpdate = true; } }
  }
  /** Whoever got to the post first. */
  private perch(t: number, time: number, eye: Vector3, day: boolean, still: boolean) {
    const m = this.sat; if (!m) return; let n = 0; if (day) for (let i = 0; i < POSTS; i++) { const a = this.set.spot(`perch.${i}`)?.at; if (!a) continue; const watch = Math.floor((t + rnd(i, 2) * 300) / 300); if (rnd(i, watch) < .42) continue; const d = Math.hypot(a[0] - eye.x, a[2] - eye.z); if (d > this.close * 1.3 || d < 2.6 || !this.ahead(a[0], a[2])) continue; const w = still ? 0 : time; this.q.setFromAxisAngle(UP, rnd(i, watch + 50) * TURN + Math.sin(w * .05 + i * 3) * .35 + Math.sin(w * .31 + i) * .04); this.m.compose(this.p.set(a[0], a[1], a[2]), this.q, this.s.setScalar(.94 + .12 * rnd(i, 3))); m.setMatrixAt(n++, this.m); }
    m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
  }
  /** One behind the other, a yard over the water, each doing what the one in front has just thought of. */
  private file(dt: number, back: boolean, time: number, day: boolean, still: boolean) {
    const f = this.flying; if (!f) return; if (!still) this.glide += back ? -dt : dt; const cycle = LINE.length / PACE + LULL, lap = Math.floor(this.glide / cycle), d0 = (this.glide - lap * cycle) * PACE, on = day && !still && d0 < LINE.length; f.body.visible = f.wings.visible = on; if (!on) return; const count = 4 + Math.floor(rnd(lap, 77) * (FILE - 3)); f.body.count = f.wings.count = count; let any = false;
    for (let i = 0; i < count; i++) {
      const d = d0 - i * 2.35, own = d + Math.sin(time * .4 + i * 1.7) * .3, ry = online(clamp(own, 0, LINE.length), this.p), ahead = online(clamp(own + 9, 0, LINE.length), this.n), bend = Math.atan2(Math.sin(ahead - ry), Math.cos(ahead - ry)), beat = ((d / PACE) % 7.4 + 7.4) % 7.4, work = smooth(clamp(beat / .3, 0, 1)) * (1 - smooth(clamp((beat - 1.9) / .5, 0, 1))), lift = Math.sin(d * .045) * .35 + work * .12; this.p.y = 1.25 + lift; const out = Math.sin(i * 2.3) * .16; this.p.x += Math.sin(ry) * out; this.p.z += Math.cos(ry) * out; any ||= Math.hypot(this.p.x - this.look.x, this.p.z - this.look.z) < this.aloft && this.ahead(this.p.x, this.p.z);
      this.q.setFromAxisAngle(UP, ry).multiply(this.r.setFromAxisAngle(ALONG, clamp(-bend * 1.8, -.5, .5))); this.m.compose(this.p, this.q, this.s.setScalar(1.06)); f.body.setMatrixAt(i, this.m); this.s.set(1.06, 1.06 * (1 + Math.sin(beat * 14.2) * 5.2 * work), 1.06); this.p.y += .06; this.m.compose(this.p, this.q, this.s); f.wings.setMatrixAt(i, this.m);
    }
    f.body.visible = f.wings.visible = any; f.body.instanceMatrix.needsUpdate = f.wings.instanceMatrix.needsUpdate = true;
  }
}
const WADING = 23, POSTS = 14;
