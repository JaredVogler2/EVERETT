// People, as far as they can be tested without eyes. Everything here is
// measured on the finished skin: the real underside of a shoe, the real tips
// of the fingers. What the puppet believes about itself does not count.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, PerspectiveCamera, Scene, Triangle, Vector3, type Object3D, CylinderGeometry } from 'three';
import { CAST, principal, type Look } from '../src/core/cast.ts';
import { ACTS } from '../src/render/people/acts.ts';
import { ARM, armAt, B, KNUCKLE, knuckleAt, SKINNED } from '../src/render/people/bones.ts';
import { lookFor, makeFigure, makeHands, sculpt, type Doing, type Gait, type Grip, type Hands, type Person, type Sculpted, type Side, type Stance } from '../src/render/people/index.ts';
import { skinMaterial } from '../src/render/people/figure.ts';
import { HOLD } from '../src/render/people/stride.ts';
import { PART } from '../src/render/people/pile.ts';

const GAITS: Gait[] = ['stroll', 'walk', 'hurry', 'run', 'carry', 'shuffle', 'limp'], STANCES: Stance[] = ['stand', 'lean', 'sit', 'perch', 'kneel', 'crouch', 'lie', 'drive', 'helm'], GRIPS: Grip[] = ['open', 'rest', 'fist', 'pinch', 'palm', 'point', 'wrap', 'hook', 'press', 'cradle'];
const SEATS: Partial<Record<Stance, number>> = { sit: .45, perch: .6, lie: .5, drive: .47 }, mm = (m: number) => (m * 1000).toFixed(1) + ' mm';
const somebody = (id: number, detail: 'near' | 'far' = 'near'): Person => { const c = principal(id)!; return makeFigure({ look: c.look, age: c.age, seed: c.id, detail }); };

/** The skin as it is drawn, vertex by vertex, in the space the person is walking about in. */
class Skin {
  readonly f: Person; private p: ArrayLike<number>; private si: ArrayLike<number>; private sw: ArrayLike<number>; readonly n: number; /** One body holds the shapes for every distance. These are the near one's corners. */ readonly index: number[]; private mine: Set<number>;
  constructor(f: Person) { this.f = f; const g = f.mesh.geometry; this.p = g.getAttribute('position').array; this.si = g.getAttribute('skinIndex').array; this.sw = g.getAttribute('skinWeight').array; this.n = this.p.length / 3; const all = g.index!.array, runs = g.userData.runs as number[][], near = runs.slice(0, 3); this.index = near.flatMap(([a, n]) => Array.from(all.subarray(a, a + n))); this.mine = new Set(this.index); }
  /** Everything that mostly belongs to these bones. */
  of(bones: readonly number[], least = .6, keep: (x: number, y: number, z: number) => boolean = () => true): number[] { const o: number[] = []; for (const i of this.mine) { let w = 0; for (let e = 0; e < 4; e++) if (bones.includes(this.si[i * 4 + e])) w += this.sw[i * 4 + e] / 255; if (w >= least && keep(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2])) o.push(i); } return o; }
  at(i: number, o: number[] | Float64Array): void {
    const M = this.f.mesh.skeleton.boneMatrices!, x = this.p[i * 3], y = this.p[i * 3 + 1], z = this.p[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let e = 0; e < 4; e++) { const w = this.sw[i * 4 + e] / 255; if (!w) continue; const m = this.si[i * 4 + e] * 16; X += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); Y += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); Z += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]); }
    const { position: r, quaternion: q } = this.f.root, a = 2 * Math.atan2(q.y, q.w), c = Math.cos(a), s = Math.sin(a); o[0] = r.x + X * c + Z * s; o[1] = r.y + Y; o[2] = r.z - X * s + Z * c;
  }
  /** The faces of a hand. */
  faces(bones: readonly number[]): number[] { const idx = this.index, mine = new Set(this.of(bones, .5)), o: number[] = []; for (let t = 0; t < idx.length; t += 3) if (mine.has(idx[t]) && mine.has(idx[t + 1]) && mine.has(idx[t + 2])) o.push(idx[t], idx[t + 1], idx[t + 2]); return o; }
  /** How near a surface comes to a point. Anything that cannot be better than `best` is not looked at closely. */
  nearest(faces: readonly number[], x: number, y: number, z: number, best = 9): number {
    P.set(x, y, z); const o = [0, 0, 0], seen = new Map<number, Vector3>(), get = (i: number) => { let v = seen.get(i); if (!v) { this.at(i, o); seen.set(i, v = new Vector3(o[0], o[1], o[2])); } return v; }; for (let t = 0; t < faces.length; t += 3) { T.set(get(faces[t]), get(faces[t + 1]), get(faces[t + 2])); if (T.a.distanceTo(P) - best > .06) continue; T.closestPointToPoint(P, Q); best = Math.min(best, Q.distanceTo(P)); } return best;
  }
}
const P = new Vector3(), Q = new Vector3(), T = new Triangle();
const thumbBones = (s: Side) => [armAt(s) + ARM.th1, armAt(s) + ARM.th2, knuckleAt(s) + KNUCKLE.th3], handBones = (s: Side) => [...[ARM.hand, ARM.in1, ARM.in2, ARM.fi1, ARM.fi2].map(b => armAt(s) + b), ...thumbBones(s), ...Object.values(KNUCKLE).filter(k => k !== KNUCKLE.th3).map(k => knuckleAt(s) + k)];
const sound = (f: Person, what = '') => { const M = f.mesh.skeleton.boneMatrices!; for (let i = 0; i < SKINNED * 16; i++) if (!Number.isFinite(M[i])) assert.fail(`${what}: bone ${i >> 4} is nowhere`); };

type Floor = (x: number, z: number) => number;
/** Walk somewhere, watching every point of the sole that is on the floor. Returns how far the worst of them slid, and how deep one went. */
function tread(id: number, gait: Gait, path: [number, number][], floor: Floor = () => 0, pace?: number, deck?: { group: Group; move: (t: number) => void }) {
  const f = somebody(id), skin = new Skin(f), soles = [[B.footL, B.toeL], [B.footR, B.toeR]].map(b => skin.of(b, .98, (_, y) => y < .012)), was = soles.map(l => l.map(() => null as number[] | null)), p = [0, 0, 0]; let slid = 0, deep = 0, t = 0, steps = 0, held = [true, true];
  deck?.group.add(f.root); f.groundAt = (x, z) => floor(x, z); const line = path.map(([x, z]) => new Vector3(x, floor(x, z), z)); f.place(line[0], Math.atan2(line[1].x - line[0].x, line[1].z - line[0].z)); f.update(1 / 60); const T = f.walk(line, gait, pace);
  while (f.walking && t < 60) {
    deck?.move(t); f.update(1 / 60); t += 1 / 60;
    for (const s of [0, 1]) { const on = f.puppet.st.feet[s][HOLD] >= 1; if (on && !held[s]) steps++; held[s] = on; soles[s].forEach((v, i) => { if (!on) { was[s][i] = null; return; } skin.at(v, p); const h = p[1] - floor(p[0], p[2]); deep = Math.min(deep, h); if (h > .003 || h < -.03) { was[s][i] = null; return; } const w = was[s][i]; if (w) slid = Math.max(slid, Math.hypot(p[0] - w[0], p[1] - w[1], p[2] - w[2])); else was[s][i] = [...p]; }); }
  }
  const end = line[line.length - 1]; return { slid, deep: -deep, t, T, steps, off: Math.hypot(f.root.position.x - end.x, f.root.position.z - end.z), f };
}

test('a planted foot stays where it was put, in every gait and at several speeds', () => {
  const bend: [number, number][] = [[0, 0], [0, 2.2], [1.8, 4.2], [4, 4.6]];
  for (const id of [1, 4, 7, 9, 24]) for (const gait of GAITS) for (const k of [.75, 1, 1.35]) { const usual = { stroll: 1, walk: 1.3, hurry: 1.8, run: 3, carry: 1.05, shuffle: .6, limp: .8 }[gait] * (id === 7 ? .55 : id === 4 ? .8 : 1), r = tread(id, gait, bend, undefined, usual * k), who = `${principal(id)!.key} ${gait} ×${k}`; assert.ok(r.slid <= .01, `${who} slid ${mm(r.slid)}`); assert.ok(r.steps >= 3, `${who} took ${r.steps} steps`); assert.ok(r.off < .05, `${who} stopped ${mm(r.off)} short`); assert.ok(r.t < r.T * 1.25 + .6 && r.t > r.T * .6, `${who} said ${r.T.toFixed(2)} s and took ${r.t.toFixed(2)} s`); }
});

test('and on a slope, up, down and across', () => {
  const g = .21; for (const id of [1, 4, 24]) for (const gait of ['walk', 'hurry', 'carry', 'shuffle'] as Gait[]) for (const [name, floor] of [['up', (_: number, z: number) => g * z], ['down', (_: number, z: number) => -g * z], ['across', (x: number) => g * x]] as [string, Floor][]) { const r = tread(id, gait, [[0, 0], [.4, 2], [0, 4]], floor), who = `${principal(id)!.key} ${gait} ${name}`; assert.ok(r.slid <= .01, `${who} slid ${mm(r.slid)}`); assert.ok(r.deep <= .02, `${who} sank ${mm(r.deep)}`); }
});

test('and on stairs, where no shoe goes through a tread', () => {
  const stairs: Floor = (_, z) => Math.max(0, Math.min(7, Math.floor((z - .6) / .28) + 1)) * .17; for (const id of [1, 9, 24]) for (const down of [false, true]) { const r = tread(id, 'walk', [[0, 0], [0, 4]], (x, z) => stairs(x, down ? 3.9 - z : z)), who = `${principal(id)!.key} ${down ? 'down' : 'up'}`; assert.ok(r.slid <= .01, `${who} slid ${mm(r.slid)}`); }
});

test('and on a deck that is itself under way, turning and pitching', () => {
  const sea = new Scene(), deck = new Group(); sea.add(deck); const r = tread(1, 'walk', [[0, 0], [1, 3], [-1, 5]], undefined, undefined, { group: deck, move: t => { deck.position.set(3 * t, Math.sin(t) * .2, t * t * .2); deck.rotation.set(.04 * Math.sin(t), .3 * t, .05 * Math.cos(t)); deck.updateMatrixWorld(true); } }); assert.ok(r.slid <= .01, mm(r.slid));
});

/** Root, hips, knees and ankles, in the space they walk about in. */
const joints = (f: Person): number[] => { const { P } = f.puppet.rig, p = f.puppet, c = Math.cos(p.yaw), s = Math.sin(p.yaw), o = [p.x, p.y, p.z]; for (const b of [B.hips, B.hipL, B.kneL, B.footL, B.hipR, B.kneR, B.footR]) { const x = P[b * 3], z = P[b * 3 + 2]; o.push(p.x + x * c + z * s, p.y + P[b * 3 + 1], p.z - x * s + z * c); } return o; };
test('a walk is the same walk whichever way the film is run', () => {
  for (const id of [1, 4, 24]) for (const sat of [false, true]) {
    const f = somebody(id), who = `${principal(id)!.key}${sat ? ', from a chair' : ''}`, off = (a: number[], b: number[]) => { let m = 0; for (let i = 0; i < a.length; i += 3) m = Math.max(m, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2])); return m; }, dt = 1 / 60; let steps = 0; f.footfall = () => { steps++; }; f.place(new Vector3(), 0, sat ? 'sit' : 'stand'); for (let i = 0; i < 30; i++) f.update(dt);
    const T = f.walk([new Vector3(), new Vector3(0, 0, 3.4), new Vector3(2.6, 0, 3.6)], 'walk'), n = Math.floor(T / dt), out: number[][] = []; for (let i = 0; i <= n; i++) { f.along(i * dt); f.update(dt); out.push(joints(f)); assert.ok(f.walking, who + ' is still walking'); }
    f.along(T); f.update(dt); const end = joints(f), stay = [0, 1, 2].map(k => [end[9 + k], end[18 + k]]); assert.ok(off(out[n], end) < .03, `${who} ends where the walk ends`); for (let i = 0; i < 60; i++) f.update(dt); assert.ok(off(joints(f), end) < .0015, `${who} stays in the last moment: ${mm(off(joints(f), end))}`); void stay;
    for (let i = n; i >= 0; i--) { f.along(i * dt); f.update(dt); const d = off(joints(f), out[i]); assert.ok(d < .0015, `${who} at ${(i * dt).toFixed(2)} s, coming back: ${mm(d)} off`); } for (let k = 0; k < 60; k++) { const i = (k * 7919) % (n + 1); f.along(i * dt); f.update(k % 3 ? dt : 0); const d = off(joints(f), out[i]); assert.ok(d < .0015, `${who} at ${(i * dt).toFixed(2)} s, out of order: ${mm(d)} off`); }
    assert.equal(steps, 0, who + ' makes no sound on film'); f.along(T * .5); f.update(dt); f.along(null); let t = 0; while (f.walking && t < 20) { f.update(dt); t += dt; } assert.ok(Math.abs(t - T * .5) < .1, `${who} goes on from there: ${t.toFixed(2)} s of ${(T * .5).toFixed(2)}`); assert.ok(steps > 1, who + ' can be heard again'); const done = joints(f); f.along(T); f.update(dt); assert.ok(off(joints(f).slice(0, 3), done.slice(0, 3)) < .03 && f.walking, who + ' can be taken back into it after arriving'); f.along(T - .5); f.update(dt); assert.ok(off(joints(f), out[Math.round((T - .5) / dt)]) < .02, who + ' half a second before the end'); f.walk([new Vector3(3, 0, 4), new Vector3(3, 0, 6)]); f.update(dt); assert.ok(f.puppet.st.t < .1, who + ' has a new walk'); f.place(new Vector3(9, 0, 9), 0); f.along(1); f.update(dt); assert.ok(!f.walking, who + ' has no walk to be in');
  }
});

/** Reachable places, in front, to the side, high, low and across. Said in arm lengths from the shoulder. */
const PLACES: [number, number, number][] = [[.1, 0, .82], [.5, -.1, .66], [-.32, -.12, .72], [.15, .5, .62], [.1, -.62, .5], [.05, -.25, .9], [.3, .2, .8]];
const shoulder = (f: Person, s: Side) => { const J = f.puppet.rig.J, b = (armAt(s) + ARM.arm) * 3; return [J[b], J[b + 1], J[b + 2]]; };

test('a hand sent somewhere gets there', () => {
  let worst = 0; for (const id of [1, 4, 9, 16, 22, 24]) for (const s of ['L', 'R'] as Side[]) {
    const f = somebody(id), skin = new Skin(f), hand = skin.faces(handBones(s)), arm = f.puppet.arm, S = shoulder(f, s), o = s === 'L' ? 1 : -1; for (const [x, y, z] of PLACES) for (const face of [0, 2.4]) {
      f.place(new Vector3(3, 0, -2), face); f.update(1 / 60); const X = S[0] + o * x * arm, Y = S[1] + y * arm, Z = S[2] + z * arm, c = Math.cos(face), n = Math.sin(face), at = new Vector3(3 + X * c + Z * n, Y, -2 - X * n + Z * c); f.reach(s, at, .5); for (let i = 0; i < 80; i++) f.update(1 / 60); const d = skin.nearest(hand, at.x, at.y, at.z); worst = Math.max(worst, d); assert.ok(d <= .015, `${principal(id)!.key} ${s} missed ${[x, y, z]} by ${mm(d)}`); f.reach(s, null, .2); }
  } assert.ok(worst > 0);
});

test('a gesture that touches something touches it', () => {
  // Done with empty hands, since a thing held would do the touching. For keys and skins the place is the middle, with a hand to either side of it, and what counts is that fingers go down that far and no further.
  const touching: Doing[] = ['knock', 'tap', 'push', 'pull', 'give', 'take', 'crank', 'type', 'piano', 'drum', 'hammer', 'wrench', 'sand', 'stir', 'write'], keys = new Set<Doing>(['type', 'piano', 'drum']);
  for (const id of [1, 4, 22, 24]) { const f = somebody(id), skin = new Skin(f), all = [...skin.faces(handBones('L')), ...skin.faces(handBones('R'))], corners = [...new Set(all)], o = [0, 0, 0], S = shoulder(f, 'R'), arm = f.puppet.arm; for (const name of touching) { f.place(new Vector3(), 0); f.update(1 / 60); const at = new Vector3(S[0] * .5, S[1] - .28 * arm, S[2] + .72 * arm); const T = f.act(name, { at, hand: 'R', loop: !!ACTS[name].loop }); let d = 9; for (let i = 0; i < Math.min(5, T + .1) * 60; i++) { f.update(1 / 60); if (keys.has(name)) { let low = 9; for (const v of corners) { skin.at(v, o); low = Math.min(low, o[1]); } if (i > 40) { d = Math.min(d, Math.abs(low - at.y)); assert.ok(low > at.y - .03, `${principal(id)!.key} ${name} goes through it by ${mm(at.y - low)}`); } } else d = skin.nearest(all, at.x, at.y, at.z, d); } assert.ok(d <= .015, `${principal(id)!.key} ${name}: ${mm(d)}`); } }
});

test('a hand on a rail stays on it while the boat turns under them', () => {
  const sea = new Scene(), deck = new Group(), f = somebody(1), skin = new Skin(f), hand = skin.faces(handBones('L')); sea.add(deck); deck.add(f.root); deck.position.set(40, 1, -12); deck.rotation.y = 1; deck.updateMatrixWorld(true); f.place(new Vector3(1, 0, 2), .4, 'lean', .96); f.update(1 / 60);
  const rail = new Vector3(1.35, 1.02, 2.42), at = deck.localToWorld(rail.clone()); f.reach('L', at, .5); for (let i = 0; i < 60; i++) f.update(1 / 60); let worst = 0; for (let i = 0; i < 300; i++) { const t = i / 60; deck.position.x += 4 / 60; deck.rotation.set(.03 * Math.sin(t * 2), 1 + t * .5, .04 * Math.sin(t)); deck.updateMatrixWorld(true); f.update(1 / 60); worst = Math.max(worst, skin.nearest(hand, rail.x, rail.y, rail.z)); } assert.ok(worst <= .015, mm(worst));
  // A post on the quay stays behind instead, for as long as an arm is long enough.
  const post = new Group(); sea.add(post); post.updateMatrixWorld(true); const p = f.point('handL').clone(); f.reach('L', p, .3, { on: post }); for (let i = 0; i < 30; i++) f.update(1 / 60); deck.position.x += .08; deck.updateMatrixWorld(true); for (let i = 0; i < 30; i++) f.update(1 / 60); assert.ok(f.point('handL').distanceTo(p) < .08);
});

test('both hands stay on a wheel, wherever it is and however far it is turned', () => {
  for (const [id, stance, wheel] of [[9, 'drive', { y: .72, z: .42, r: .2, tilt: 35 }], [1, 'helm', { y: 1.0, z: .56, r: .33, tilt: 90 }], [26, 'helm', { y: 1.02, z: .5, r: .4, tilt: 80 }]] as [number, Stance, { y: number; z: number; r: number; tilt: number }][]) {
    const f = somebody(id), skin = new Skin(f), hands = [skin.faces(handBones('L')), skin.faces(handBones('R'))], up = Math.sin(wheel.tilt * Math.PI / 180), on = Math.cos(wheel.tilt * Math.PI / 180); f.wheel(wheel); f.place(new Vector3(), 0, stance, stance === 'drive' ? .47 : 0);
    for (let i = 0; i < 480; i++) { f.steer(Math.sin(i / 70) * .5); f.update(1 / 60); if (i < 60 || i % 12) continue; for (const [s, h] of hands.entries()) { let d = 9; for (let a = .2; a < 2.2; a += .06) { const x = (s ? -1 : 1) * Math.sin(a) * wheel.r, u = Math.cos(a) * wheel.r; d = skin.nearest(h, x, wheel.y + u * up, wheel.z + u * on, d); } assert.ok(d <= .015, `${stance}: ${mm(d)} from the rim`); } }
  }
});

test('nothing anybody is asked to do, in any order and at any frame rate, breaks a body', () => {
  const dts = [0, 1e-7, 1 / 240, 1 / 60, 1 / 30, .1, .25, 1, 7, -1, NaN], names = Object.keys(ACTS) as Doing[]; let k = 7; const roll = (n: number) => { k = Math.imul(k ^ k >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; return (k >>> 3) % n; };
  for (const id of [1, 7, 24]) { const f = somebody(id), box = new Mesh(new BoxGeometry(.2, .3, .02)); let was = ''; for (let i = 0; i < 9000; i++) {
    if (i % 6 === 0) switch (roll(12)) { case 0: f.walk(Array.from({ length: 1 + roll(4) }, () => new Vector3(roll(40) / 5 - 4, 0, roll(40) / 5 - 4)), GAITS[roll(7)], roll(3) ? undefined : .1 + roll(60) / 10); was = 'walk'; break; case 1: { const s = STANCES[roll(9)]; f.stance(s, SEATS[s], roll(10) / 5); was = s; break; } case 2: { const s = STANCES[roll(9)]; f.place(new Vector3(roll(9) - 4, 0, roll(9) - 4), roll(7), s, SEATS[s]); was = 'place ' + s; break; } case 3: case 4: { const n = names[roll(names.length)]; f.act(n, { loop: roll(2) > 0, hand: roll(2) ? 'L' : 'R', strength: roll(3) / 2, at: roll(2) ? new Vector3(roll(20) / 5 - 2, roll(20) / 8, roll(20) / 5 - 2) : undefined }); was = n; break; } case 5: f.gaze(roll(3) ? new Vector3(roll(9) - 4, roll(5) / 2, roll(9) - 4) : null); break; case 6: f.speak(roll(9) / 2, roll(5) / 4); break; case 7: f.turn(roll(13) - 6, roll(5) / 4); break; case 8: f.hold(roll(2) ? 'L' : 'R', roll(2) ? box : null, GRIPS[roll(10)]); break; case 9: f.reach(roll(2) ? 'L' : 'R', roll(3) ? new Vector3(roll(9) / 2 - 2, roll(9) / 4, roll(9) / 2 - 2) : null, roll(5) / 4); break; case 10: f.stop(); break; default: f.mood({ ease: roll(5) / 2 - 1, joy: roll(5) / 2 - 1, tired: roll(5) / 2 - 1, wary: roll(5) / 2 - 1 }); }
    f.update(dts[roll(dts.length)]); if (i % 5 === 0) sound(f, `${principal(id)!.key} after ${was}`);
  } const o = [0, 0, 0], skin = new Skin(f); for (let v = 0; v < skin.n; v += 40) { skin.at(v, o); assert.ok(Math.hypot(o[0] - f.root.position.x, o[1] - f.root.position.y, o[2] - f.root.position.z) < 2.6, 'somebody has come apart'); } }
});

test('the same person does the same thing the same way; nobody else does', () => {
  const play = (id: number, seed: number) => { const c = principal(id)!, f = makeFigure({ look: c.look, age: c.age, seed }), out: number[] = []; f.place(new Vector3(), 0); f.mood({ ease: -.3, tired: .2 }); const keep = () => { for (let i = 0; i < 960; i += 7) out.push(f.mesh.skeleton.boneMatrices![i]); }; for (let i = 0; i < 1500; i++) { if (i === 200) f.walk([new Vector3(), new Vector3(1, 0, 3)], 'walk'); if (i === 600) f.speak(4); if (i === 900) f.act('laugh'); if (i === 1100) f.stance('sit', .45); f.update(1 / 60); if (i % 50 === 0) keep(); } return out; };
  const a = play(3, 3); assert.deepEqual(play(3, 3), a); const other = play(3, 4); assert.ok(other.some((v, i) => Math.abs(v - a[i]) > .003), 'the seed makes no difference');
});

test('somebody who has just been put somewhere is already in the right pose, before anything is updated', () => {
  for (const id of [1, 13, 24]) for (const st of STANCES) for (const used of [false, true]) {
    const f = somebody(id), M = f.mesh.skeleton.boneMatrices!, joints = f.mesh.skeleton as unknown as { fresh: boolean }, J = f.puppet.rig.J, spots = () => Array.from({ length: 60 }, (_, b) => { const m = b * 16, x = J[b * 3], y = J[b * 3 + 1], z = J[b * 3 + 2]; return new Vector3(M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12], M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13], M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]); });
    if (used) { f.place(new Vector3(5, 0, 5), 1); f.walk([new Vector3(5, 0, 5), new Vector3(5, 0, 9)]); for (let i = 0; i < 80; i++) f.update(1 / 60); f.act('wave'); for (let i = 0; i < 20; i++) f.update(1 / 60); joints.fresh = false; }
    f.place(new Vector3(), .4, st, SEATS[st]); assert.ok(joints.fresh, 'the new pose is never sent to be drawn'); const shown = spots(); f.update(1 / 60); const then = spots(); for (let b = 0; b < 60; b++) assert.ok(shown[b].distanceTo(then[b]) < .045, `${principal(id)!.key}, ${used ? 'used' : 'new'}, ${st}: bone ${b} jumps ${mm(shown[b].distanceTo(then[b]))} after one frame`);
  }
});

test('a path rising round a corner does not invent a high tread in a gap in the floor survey', () => {
  for (const id of [1, 4, 7]) {
    const f = somebody(id), skin = new Skin(f), shoes = skin.of([B.footL, B.toeL, B.footR, B.toeR], .9);
    assert.ok(shoes.length);
    // Same fallback as an actor whose deck has no floor hit along part of the route.
    f.groundAt = (_x, _z, near) => near;
    const path = [new Vector3(), new Vector3(-.32, 0, -7.6), new Vector3(-2.2, .6, -7.7)];
    f.place(path[0], -Math.PI / 2);
    for (let i = 0; i < 70; i++) f.update(1 / 30);
    const v = [0, 0, 0], time = f.walk(path, 'run');
    let high = 0;
    for (let i = 0; i < Math.ceil(time * 60); i++) {
      f.update(1 / 60);
      for (const j of shoes) { skin.at(j, v); high = Math.max(high, v[1] - f.root.position.y); }
    }
    assert.ok(high < f.puppet.rig.hip, `${principal(id)!.key}'s shoe rose ${mm(high)} over the path`);
    f.dispose();
  }
});

test('a runner stepping out in a second shot leaves the momentum of the last footfall behind', () => {
  const c = principal(12)!;
  const f = makeFigure({ look: c.look, age: c.age + 1, seed: c.id * 2654435761 >>> 0, pron: c.pron, detail: 'near' });
  const skin = new Skin(f), crown = skin.of([B.head], .9), v = [0, 0, 0];
  const height = () => {
    let top = 0;
    for (const i of crown) { skin.at(i, v); top = Math.max(top, v[1]); }
    return top;
  };
  assert.ok(crown.length);
  for (const hz of [30, 60]) {
    const path = [new Vector3(), new Vector3(-.32, 0, -7.6), new Vector3(-2.2, .6, -7.7)];
    f.place(path[0], -Math.PI / 2);
    f.walk(path, 'hurry');
    for (let i = 0; i < 3.7 * hz; i++) f.update(1 / hz);
    f.place(path[0], -Math.PI / 2);
    for (let i = 0; i < 2 * hz; i++) f.update(1 / hz);
    const standing = height();
    f.walk(path, 'run');
    for (let i = 0; i < hz; i++) {
      f.update(1 / hz);
      const drop = standing - height();
      assert.ok(drop < .18, `Dell drops ${mm(drop)} on frame ${i + 1} at ${hz} Hz`);
    }
  }
  f.dispose();
});

test('two hands hold a page by its two edges, whichever hand has it', () => {
  const sheet = () => { const g = new Group(), m = new Mesh(new BoxGeometry(.21, .29, .002)), far = new Group(); m.position.set(-.096, .05, 0); far.name = 'grip2'; far.position.set(-.192, 0, 0); g.add(m, far); return g; };
  for (const id of [1, 13]) for (const s of ['L', 'R'] as Side[]) for (const st of ['stand', 'sit'] as Stance[]) {
    const f = somebody(id), skin = new Skin(f), page = sheet(); f.place(new Vector3(), 0, st, SEATS[st]); f.hold(s, page); f.act('read', { loop: true }); for (let i = 0; i < 150; i++) f.update(1 / 60); f.root.updateMatrixWorld(true); const inv = page.matrixWorld.clone().invert(), who = `${principal(id)!.key}, ${st}, page in ${s}`;
    assert.ok(f.point('eyes').applyMatrix4(inv).z > .1, `${who}: it is the back of it they are reading`);
    for (const h of ['L', 'R'] as Side[]) { const own = skin.of(handBones(h)), thumb = new Set(skin.of(thumbBones(h), .5)), edge = h === 'L' ? -.192 : 0, o = [0, 0, 0], v = new Vector3(); let through = 0, on = 0, near = 9; for (const i of own) { skin.at(i, o); v.set(o[0], o[1], o[2]).applyMatrix4(inv); near = Math.min(near, Math.abs(v.x - edge)); if (v.z < .003 || v.x < -.196 || v.x > .004) continue; if (!thumb.has(i)) through = Math.max(through, Math.abs(v.x - edge)); else on = Math.max(on, Math.abs(v.x - edge)); }
      assert.ok(near < .012, `${who}: the ${h} hand is ${mm(near)} from its edge`); assert.ok(on > .003 && on < .045, `${who}: the ${h} thumb lies ${mm(on)} in on the page`); assert.ok(through < .02, `${who}: something of the ${h} hand other than the thumb shows in front of the page, ${mm(through)} in`); }
  }
});

test('a figure faded to nothing is not drawn, and a head can be put away', () => {
  const f = somebody(5), skin = new Skin(f), head = skin.of([B.head], .9), o = [0, 0, 0]; f.ghost(1); assert.equal(f.mesh.visible, false); f.ghost(0); assert.equal(f.mesh.visible, true); f.hideHead(true); f.update(1 / 60); let r = 0, m = [0, 0, 0]; for (const v of head) { skin.at(v, o); m = m.map((x, i) => x + o[i] / head.length); } for (const v of head) { skin.at(v, o); r = Math.max(r, Math.hypot(o[0] - m[0], o[1] - m[1], o[2] - m[2])); } assert.ok(r < .012, `the head is still ${mm(r)} across`); f.hideHead(false); f.update(1 / 60); r = 0; for (const v of head) { skin.at(v, o); r = Math.max(r, Math.abs(o[1] - m[1])); } assert.ok(r > .08);
});

// ---- the sculpting

const base = principal(18)!.look, plain: Look = { h: 1.7, build: .45, skin: 0xc4936e, hair: 0x4a3324, style: 'short', top: 'shirt', topC: 0x8899aa, legs: 'trousers', legsC: 0x444450, feet: 'shoes', feetC: 0x3a2c22 };
const OPTIONS: [string, Partial<Look>][] = [
  ...(['crop', 'short', 'bob', 'long', 'bun', 'braid', 'puffs', 'curls', 'bald', 'thin', 'locs'] as Look['style'][]).map(style => [style, { style }] as [string, Partial<Look>]),
  ...(['shirt', 'tee', 'jumper', 'cardigan', 'jacket', 'peacoat', 'dress', 'apron', 'vest', 'raincoat', 'nightshirt'] as Look['top'][]).map(top => [top, { top, underC: 0xd8d2c4 }] as [string, Partial<Look>]), ['coverall', { top: 'coverall', legs: 'coverall' }],
  ...(['skirt', 'jeans', 'shorts', 'pyjamas', 'coverall'] as Look['legs'][]).map(legs => [legs, { legs }] as [string, Partial<Look>]), ['coat over a skirt', { top: 'raincoat', legs: 'skirt', underC: 0xd8d2c4 }], ['jumper over a skirt', { top: 'jumper', legs: 'skirt' }],
  ...(['boots', 'shoes', 'trainers', 'wellies', 'barefoot', 'socks'] as Look['feet'][]).map(feet => [feet, { feet, legs: feet === 'barefoot' ? 'shorts' : 'trousers' }] as [string, Partial<Look>]),
  ...(['cap', 'beanie', 'driver', 'sunhat', 'bandana'] as NonNullable<Look['hat']>[]).flatMap(hat => [[hat, { hat, hatC: 0x334455 }], [hat + ' on long hair', { hat, hatC: 0x334455, style: 'long' }]] as [string, Partial<Look>][]),
  ...(['stubble', 'full', 'moustache', 'goatee'] as NonNullable<Look['beard']>[]).map(beard => [beard, { beard }] as [string, Partial<Look>]), ['glasses', { glasses: true }], ['scarf', { scarfC: 0xaa3322 }], ['earrings', { earrings: true, style: 'bun' }],
  ...(['satchel', 'tool', 'tote', 'case'] as NonNullable<Look['bag']>[]).map(bag => [bag, { bag }] as [string, Partial<Look>]),
];

/** One body holds its shapes for every distance in one list of faces. These are the ones drawn at 0 near, 1 middling, 2 far. */
const drawn = (m: Sculpted, k: number): number[] => { const r = m.lump.runs; return (k ? [r[k + 2]] : r.slice(0, 3)).flatMap(([a, n]) => Array.from(m.lump.index.subarray(a, a + n))); };
const MOST = [14000, 3500, 900];
/** What must be true of any skin at all. */
function whole(m: Sculpted, who: string): void {
  const { position: p, skinWeight: w, skinIndex: b, normal: n, uv, part } = m.lump, count = p.length / 3; for (const v of p) if (!Number.isFinite(v)) assert.fail(who + ': a point is nowhere'); for (const v of uv) if (!Number.isFinite(v)) assert.fail(who + ': the grain is nowhere');
  for (let i = 0; i < count; i++) { const sum = w[i * 4] + w[i * 4 + 1] + w[i * 4 + 2] + w[i * 4 + 3]; if (sum !== 255) assert.fail(`${who}: a point is held by ${sum}/255`); for (let e = 0; e < 4; e++) if (b[i * 4 + e] >= SKINNED) assert.fail(who + ': no such bone'); const l = Math.hypot(n[i * 4], n[i * 4 + 1], n[i * 4 + 2]) / 127; if (l < .97 || l > 1.03) assert.fail(`${who}: a normal is ${l.toFixed(2)} long`); }
  for (const far of [0, 1, 2]) { const idx = drawn(m, far); let flat = 0, against = 0, lit = 0; const faces = idx.length / 3; assert.ok(faces <= MOST[far], `${who}: ${faces} triangles at distance ${far}`); for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, c = idx[t + 1] * 3, d = idx[t + 2] * 3; if (a >= p.length || c >= p.length || d >= p.length) assert.fail(who + ': a face with a corner missing'); const ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, area = Math.hypot(nx, ny, nz) / 2; if (area < 1e-10) { flat++; continue; } const i = idx[t] * 4, j = idx[t + 1] * 4, k = idx[t + 2] * 4; if (part[i] === PART.hair || part[i] === PART.cap) continue; /* hair is lit as part of the whole head, from whichever side it is seen */ lit++; if (nx * (n[i] + n[j] + n[k]) + ny * (n[i + 1] + n[j + 1] + n[k + 1]) + nz * (n[i + 2] + n[j + 2] + n[k + 2]) < 0) against++; }
  assert.equal(flat, 0, `${who}: ${flat} flat faces`); assert.ok(against <= lit * (lit < 1300 ? .015 : .006), `${who}: ${against} of ${lit} faces are lit from behind at distance ${far}`); }
}
/** Look at somebody from all round. Only the outsides of things are drawn, so where a line of sight meets an inside first there had better be an outside close behind it, or one can see in. */
/** Lines of sight from outside. open: the first thing met is the inside of skin, which is not drawn. empty: it is the wrong side of cloth, which is drawn, with nothing worn or alive behind it. */
function holes(m: Sculpted, rays: number, head = false): { seen: number; open: string[]; empty: string[] } {
  const p = m.lump.position, idx = drawn(m, 0), part = m.lump.part, H = m.height, open: string[] = [], empty: string[] = []; let seen = 0;
  for (let r = 0; r < rays; r++) {
    const a = r * 2.399963, up = (head ? -.6 : -.25) + (head ? 1.7 : .75) * ((r * .618034) % 1), dx = -Math.cos(a) * Math.cos(up), dy = -Math.sin(up), dz = -Math.sin(a) * Math.cos(up), wide = head ? .15 : .16 * H, tx = wide * (((r * .7548777) % 1) - .5), ty = head ? m.eye[1] - .12 + .26 * ((r * .5698403) % 1) : H * (.03 + .96 * ((r * .5698403) % 1)), tz = wide * (((r * .3819) % 1) - .5), ox = tx - dx * 3, oy = ty - dy * 3, oz = tz - dz * 3; let front = 1e9, back = 1e9, wrong = 1e9, whose = 0;
    for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, C = idx[t + 1] * 3, D = idx[t + 2] * 3, ex = p[C] - p[A], ey = p[C + 1] - p[A + 1], ez = p[C + 2] - p[A + 2], fx = p[D] - p[A], fy = p[D + 1] - p[A + 1], fz = p[D + 2] - p[A + 2], px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz; if (det > -1e-14 && det < 1e-14) continue; const sx = ox - p[A], sy = oy - p[A + 1], sz = oz - p[A + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue; const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue; const d = (fx * qx + fy * qy + fz * qz) / det; if (d <= 0) continue; const kind = part[idx[t] * 4], two = kind === PART.cloth || kind === PART.hair || kind === PART.cap; if (det > 0) front = Math.min(front, d); else if (!two) back = Math.min(back, d); else if (d < wrong) { wrong = d; whose = kind === PART.cloth ? m.worn[part[idx[t] * 4 + 1]].layer : 99; } }
    if (Math.min(front, back, wrong) > 1e8) continue; seen++; const at = (d: number) => [ox + dx * d, oy + dy * d, oz + dz * d].map(v => v.toFixed(3)).join(' '); if (Math.min(front, wrong) - back > .03) open.push(at(back)); else if (front - wrong > .03 && back - wrong > .03 && whose < 9) empty.push(at(wrong));
  } return { seen, open, empty };
}

test("the town's paint still has the seams that people need to open", () => {
  // The words of paint.ts are matched exactly. If they change there, somebody has to look at skinMaterial again.
  const m = skinMaterial(); for (const [what, where, word] of [['fading out', m.fragmentShader, 'gone=uGone'], ['its uniforms', m.fragmentShader, 'uniform float uGone,uShy'], ['mottling that travels with them', m.vertexShader, 'vOwn=position']] as const) assert.ok(where.includes(word), `skinMaterial lost ${what}`); m.dispose();
});

test('every way of dressing somebody makes a whole body, near and far', () => {
  let worst = 0; for (const [name, o] of OPTIONS) for (const [age, build, h] of [[34, .45, 1.72], [71, .8, 1.6], [6, .35, 1.7]] as const) { const look = { ...plain, ...o, build, h }; for (const detail of ['near', 'far'] as const) { const m = sculpt({ look, age, seed: 900 + age, detail }), who = `${name}, ${age}, ${detail}`, n = drawn(m, 0).length / 3; whole(m, who); worst = Math.max(worst, detail === 'near' ? n : 0); } } assert.ok(worst > 5000);
});

test('and one with no holes in it', () => {
  // Nowhere may the inside of skin be met first. Up a skirt, down a collar or past a lapel one does see the wrong side of cloth: three in several hundred is that, and more is a hole. Hats and glasses are single sheets and are left out.
  for (const [name, o] of OPTIONS) { const m = sculpt({ look: { ...plain, ...o }, age: 38, seed: 938 }); for (const head of [false, true]) { const r = holes(m, 420, head); assert.ok(r.seen > 250, name); assert.equal(r.open.length, 0, `${name}: ${r.open.length} of ${r.seen} lines of sight go in and find nothing, at ${r.open.join('; ')}`); assert.ok(r.empty.length <= 3, `${name}: ${r.empty.length} of ${r.seen} look into empty cloth, at ${r.empty.join('; ')}`); } }
});

test('everybody in the cast is whole, inside the budget, and the height they should be', () => {
  for (const c of CAST) for (const detail of ['near', 'far'] as const) { const m = sculpt({ look: c.look, age: c.age, seed: c.id, detail }); whole(m, `${c.key} ${detail}`); if (c.age >= 18) assert.ok(Math.abs(m.height - c.look.h) < .06, `${c.key} is ${m.height.toFixed(2)}`); const eyes = m.eye[1] / m.height; assert.ok(c.age < 13 ? eyes > .84 && eyes < .94 : Math.abs(eyes - .935) < .035, `${c.key}'s eyes are at ${eyes.toFixed(3)}`); }
  const tall = (key: string) => { const c = CAST.find(p => p.key === key)!; return sculpt({ look: c.look, age: c.age, seed: c.id, detail: 'far' }).height; }; assert.ok(tall('tam') < 1.05 && tall('tam') > .85); assert.ok(tall('wren') > tall('tam') && tall('odie') > tall('pim') - .08 && tall('odie') < 1.45);
});

test('a body can be made in another room and posted', () => {
  const c = principal(6)!, m = sculpt({ look: c.look, age: c.age, seed: c.id }), { rnd, ...who } = m.who, twin = structuredClone({ ...m, who }) as unknown as Sculpted; twin.who.rnd = rnd; const a = makeFigure({ look: c.look, age: c.age, seed: c.id }, twin), b = makeFigure({ look: c.look, age: c.age, seed: c.id }); for (let i = 0; i < 100; i++) { a.update(1 / 60); b.update(1 / 60); } assert.deepEqual([...a.mesh.skeleton.boneMatrices!], [...b.mesh.skeleton.boneMatrices!]);
});

test('strangers are plausible, various, and age as people do', () => {
  const N = 1500, count = new Map<string, number>(), tick = (k: string) => count.set(k, (count.get(k) ?? 0) + 1), seen = new Set<string>(); for (let i = 0; i < N; i++) { const id = 64 + i, age = 3 + i * 7 % 83, l = lookFor(id, age, Math.imul(id, 2654435761) >>> 0); seen.add(JSON.stringify(l)); assert.deepEqual(lookFor(id, age, Math.imul(id, 2654435761) >>> 0), l); if (age < 16) assert.ok(!l.beard && l.style !== 'bald' && l.style !== 'thin', `${id}, ${age}`); if (l.legs === 'coverall' || l.top === 'coverall') assert.equal(l.legs, l.top); assert.ok(l.h > 1.45 && l.h < 2.02 && l.build >= 0 && l.build <= 1); if (age >= 18) { tick('grown'); if (l.hat) tick('hat'); if (l.glasses) tick('glasses'); if (l.beard) tick('beard'); tick(l.style); tick(l.top); } }
  assert.ok(seen.size > N * .97); const share = (k: string) => (count.get(k) ?? 0) / count.get('grown')!; assert.ok(share('hat') < .35 && share('hat') > .08); assert.ok(share('beard') < .4 && share('beard') > .1); assert.ok(share('glasses') < .5); for (const t of ['shirt', 'tee', 'jumper', 'cardigan', 'jacket']) assert.ok(share(t) < .4 && share(t) > .02, t);
  const young = lookFor(200, 22, 5), old = lookFor(200, 75, 5); assert.equal(young.skin, old.skin); assert.ok(Math.abs(young.h - old.h) < .08); const grey = (c: number) => { const r = c >> 16, g = c >> 8 & 255, b = c & 255, hi = Math.max(r, g, b); return hi > 90 && (hi - Math.min(r, g, b)) / hi < .24; }; let faded = 0, early = 0; for (let i = 0; i < 60; i++) { if (grey(lookFor(300 + i, 78, i).hair)) faded++; if (grey(lookFor(300 + i, 25, i).hair)) early++; } assert.ok(faded > 45 && early < 4, `${faded} of 60 are grey at seventy-eight, and ${early} at twenty-five`);
  for (let i = 0; i < 24; i++) { const id = 700 + i, age = 5 + i * 3; const m = sculpt({ look: lookFor(id, age, i * 77), age, seed: i * 77 }); whole(m, `resident ${id}`); }
});

// ---- your own hands

const eyes = (at: Vector3, to: Vector3) => { const c = new PerspectiveCamera(58, 1.6, .05, 100); c.position.copy(at); c.lookAt(to); c.updateMatrixWorld(true); return c; };
async function until(h: Hands, p: Promise<void>, most = 3): Promise<number> { let done = false, t = 0; void p.then(() => { done = true; }); while (!done && t < most) { h.update(1 / 60); h.tie(); t += 1 / 60; await null; } assert.ok(done, 'the hand never arrived'); return t; }
/** Nearest the skin of an own hand comes to a point in the world. */
function skinned(h: Hands, side: Side, at: Vector3): number {
  h.tie(); const a = h.arm(side), g = a.mesh.geometry, p = g.getAttribute('position').array, si = g.getAttribute('skinIndex').array, sw = g.getAttribute('skinWeight').array, idx = g.index!.array, M = a.joints.boneMatrices!, e = a.mesh.matrixWorld.elements, all: Vector3[] = [];
  for (let i = 0; i < p.length / 3; i++) { let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k] / 255; if (!w) continue; const m = si[i * 4 + k] * 16, x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; X += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); Y += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); Z += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]); } all.push(new Vector3(X + e[12], Y + e[13], Z + e[14])); }
  let d = 9; for (let t = 0; t < idx.length; t += 3) { T.set(all[idx[t]], all[idx[t + 1]], all[idx[t + 2]]); if (T.a.distanceTo(at) - d > .06) continue; T.closestPointToPoint(at, Q); d = Math.min(d, Q.distanceTo(at)); } return d;
}

test('your own hand comes, touches, holds on and goes, whoever you are', async () => {
  const h = makeHands(); h.camera = eyes(new Vector3(0, 1.55, 0), new Vector3(0, 1.3, -1)); for (const id of [1, 4, 9, 24]) { const c = principal(id)!; h.dress(c.look, c.age, c.id); for (const side of ['L', 'R'] as Side[]) for (const g of GRIPS) { const at = new Vector3((side === 'L' ? -1 : 1) * .12, 1.33, -.46); await until(h, h.reach(side, at, g, { seconds: .4 })); for (let i = 0; i < 40; i++) h.update(1 / 60); const d = skinned(h, side, at), told = h.spotOf(side).distanceTo(at), room = g === 'wrap' || g === 'rest' ? .006 + (g === 'wrap' ? .0125 : .016) : .015; assert.ok(d <= room, `${c.key} ${side} ${g}: ${mm(d)} away`); assert.ok(told < .003, `${c.key} ${side} ${g} thinks it is ${mm(told)} away`); await until(h, h.leave(side, .3)); } }
});

test('it holds on to a moving deck, and carries a thing until it is taken away', async () => {
  const sea = new Scene(), deck = new Group(), h = makeHands(), eye = eyes(new Vector3(0, 1.55, 0), new Vector3(0, 1.2, -1)), c = principal(1)!; sea.add(deck); deck.add(eye); deck.updateMatrixWorld(true); h.camera = eye; h.dress(c.look, c.age, c.id); const rail = new Vector3(.15, 1.25, -.45); await until(h, h.reach('R', deck.localToWorld(rail.clone()), 'wrap', { on: deck, size: .04 })); let worst = 0; for (let i = 0; i < 240; i++) { deck.position.x += .08; deck.rotation.y += .004; deck.updateMatrixWorld(true); h.update(1 / 60); worst = Math.max(worst, h.spotOf('R').distanceTo(deck.localToWorld(rail.clone()))); } assert.ok(worst < .003, mm(worst));
  const slip = new Mesh(new BoxGeometry(.12, .08, .001)); h.hold('L', slip, { near: true }); for (let i = 0; i < 90; i++) h.update(1 / 60); h.tie(); sea.updateMatrixWorld(true); const held: Object3D | null = slip.parent; assert.ok(held); const p = new Vector3().setFromMatrixPosition(held.matrix); assert.ok(p.distanceTo(new Vector3().setFromMatrixPosition(eye.matrixWorld)) < .6); h.hold('L', null); assert.equal(slip.parent, null);
});

test('a hand that is sent beside a handle closes on the handle', async () => {
  const sea = new Scene(), h = makeHands(), eye = eyes(new Vector3(0, 1.55, 0), new Vector3(0, 1.3, -1)), bar = new Mesh(new CylinderGeometry(.0136, .0136, .16, 14)), at = new Vector3(.12, 1.33, -.46); sea.add(eye, bar); bar.position.copy(at); sea.updateMatrixWorld(true); h.camera = eye;
  for (const id of [1, 4, 10]) for (const beside of [.03, .044]) { const c = principal(id)!; h.dress(c.look, c.age, c.id); await until(h, h.reach('R', at.clone().add(new Vector3(beside, 0, 0)), 'wrap', { on: bar, size: .014, seconds: .4 })); for (let i = 0; i < 40; i++) h.update(1 / 60); const d = skinned(h, 'R', at); assert.ok(d > .008 && d < .018, `${c.key}, sent ${mm(beside)} beside it: the skin is ${mm(d)} from the middle of a handle with a radius of 13.6 mm`); }
});

test('two own arms, in any sleeve, stay inside their budget', () => {
  /* Shaped twice as finely as the hand of somebody else seen from near, because they are never further away than an arm is long. */ const most = 21500; const h = makeHands(); for (const c of CAST) { h.dress(c.look, c.age, c.id); for (const n of h.triangles) assert.ok(n > 2500 && n <= most, `${c.key}: ${n}`); } for (const top of ['shirt', 'tee', 'jumper', 'cardigan', 'jacket', 'peacoat', 'dress', 'apron', 'vest', 'raincoat', 'nightshirt', 'coverall'] as Look['top'][]) for (const age of [4, 30, 80]) { h.dress({ ...base, top, legs: top === 'coverall' ? 'coverall' : 'trousers' }, age, 5); for (const n of h.triangles) assert.ok(n <= most, `${top}, ${age}: ${n}`); }
});
