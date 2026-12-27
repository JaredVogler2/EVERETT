// Hands that meet things. The game's own props are put into people's hands, and
// the gap between finished skin and finished prop is measured: thumb, fingers and
// palm, how far apart, and how deep in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, Object3D, Ray, Triangle, Vector3 } from 'three';
import { castId, principal } from '../src/core/cast.ts';
import { DELL } from '../src/core/evening.ts';
import { ferryHouse } from '../src/render/pieces/ferry.ts';
import { ACTS } from '../src/render/people/acts.ts';
import { mouth } from '../src/render/people/band.ts';
import { ARM, armAt, B, KNUCKLE, knuckleAt } from '../src/render/people/bones.ts';
import { makeFigure, type Doing, type Person, type Side } from '../src/render/people/index.ts';
import { toGeometry } from '../src/render/paint.ts';
import { staged } from '../src/render/props/staged.ts';
import { make } from '../src/worker/shop.ts';

const somebody = (id: number): Person => { const c = principal(id)!, f = makeFigure({ look: c.look, age: c.age, seed: c.id }); f.place(new Vector3(), 0, 'stand'); return f; }, name = (id: number) => principal(id)!.key;
/** A prop as a scene would hand it over, with the places it is known by. */
function prop(id: string): Group { const w = staged(id, 'p:1')!, m = make({ id: 0, name: w.piece, opt: w.opt }).mesh!, g = new Group(); g.add(new Mesh(toGeometry(m))); for (const [k, v] of Object.entries(m.anchors)) { const o = new Object3D(); o.name = k; o.position.set(...v); g.add(o); } return g; }
type Finger = 'thumb' | 'index' | 'others' | 'palm';
const bones = (s: Side): Record<Finger, number[]> => { const a = armAt(s), k = knuckleAt(s), { th3, in3, ...rest } = KNUCKLE; return { thumb: [a + ARM.th1, a + ARM.th2, k + th3], index: [a + ARM.in1, a + ARM.in2, k + in3], others: [a + ARM.fi1, a + ARM.fi2, ...Object.values(rest).map(x => k + x)], palm: [a + ARM.hand] }; };
class Skin {
  private p: ArrayLike<number>; private si: ArrayLike<number>; private sw: ArrayLike<number>; private used: number[]; private f: Person;
  constructor(f: Person) { this.f = f; const g = f.mesh.geometry; this.p = g.getAttribute('position').array; this.si = g.getAttribute('skinIndex').array; this.sw = g.getAttribute('skinWeight').array; this.used = [...new Set(Array.from(g.index!.array.slice(0, f.triangles * 3)))]; }
  of(b: readonly number[]): number[] { return this.used.filter(i => { let w = 0; for (let e = 0; e < 4; e++) if (b.includes(this.si[i * 4 + e])) w += this.sw[i * 4 + e]; return w >= 128; }); }
  at(i: number, o: Vector3): Vector3 { const M = this.f.mesh.skeleton.boneMatrices!, x = this.p[i * 3], y = this.p[i * 3 + 1], z = this.p[i * 3 + 2]; o.set(0, 0, 0); for (let e = 0; e < 4; e++) { const w = this.sw[i * 4 + e] / 255; if (!w) continue; const m = this.si[i * 4 + e] * 16; o.x += w * (M[m] * x + M[m + 4] * y + M[m + 8] * z + M[m + 12]); o.y += w * (M[m + 1] * x + M[m + 5] * y + M[m + 9] * z + M[m + 13]); o.z += w * (M[m + 2] * x + M[m + 6] * y + M[m + 10] * z + M[m + 14]); } return o.applyMatrix4(this.f.root.matrixWorld); }
}
/** A thing in the world, to be measured against. Below nothing is inside it. */
class Hull {
  private t: { t: Triangle; m: Vector3; r: number }[] = [];
  constructor(o: Object3D) { o.updateWorldMatrix(true, true); o.traverse(e => { if (!(e instanceof Mesh)) return; const p = e.geometry.getAttribute('position'), ix = e.geometry.index!, at = (i: number) => new Vector3().fromBufferAttribute(p, ix.getX(i)).applyMatrix4(e.matrixWorld); for (let i = 0; i < ix.count; i += 3) { const t = new Triangle(at(i), at(i + 1), at(i + 2)), m = t.getMidpoint(new Vector3()); this.t.push({ t, m, r: Math.max(m.distanceTo(t.a), m.distanceTo(t.b), m.distanceTo(t.c)) }); } }); }
  gap(v: Vector3): number { let best = 1, sign = 1; for (const { t, m, r } of this.t) { if (m.distanceTo(v) - r > best) continue; t.closestPointToPoint(v, Q); const l = Q.distanceTo(v), out = N.copy(v).sub(Q).dot(t.getNormal(M)) >= 0; if (l < best - 1e-7) { best = l; sign = out ? 1 : -1; } else if (l < best + 1e-6 && out) sign = 1; } return best * sign; }
}
const Q = new Vector3(), N = new Vector3(), M = new Vector3(), V = new Vector3();
function measure(f: Person, s: Side, o: Object3D): { gap: Record<Finger, number>; deep: number } { f.root.updateMatrixWorld(true); const skin = new Skin(f), hull = new Hull(o), b = bones(s), gap = { thumb: 9, index: 9, others: 9, palm: 9 }; let deep = 0; for (const k of ['thumb', 'index', 'others', 'palm'] as const) for (const i of skin.of(b[k])) { const d = hull.gap(skin.at(i, V)); gap[k] = Math.min(gap[k], Math.abs(d)); if (d < -deep && k !== 'palm') deep = -d; } return { gap, deep }; }
const mm = (x: number) => (x * 1000).toFixed(1) + ' mm';

test('whatever somebody holds, they have hold of it', () => {
  // What touches each kind of thing: a sheet lies between thumb and finger, a handle in all of them, a pie on the flat of the hand.
  const held: [string, Finger[], number][] = [
    ['letter', ['thumb', 'index', 'others'], 3], ['envelope', ['thumb', 'index', 'others'], 3], ['book', ['thumb', 'index', 'others'], 4], ['notebook', ['thumb', 'index', 'others'], 4], ['work', ['thumb', 'index', 'others'], 3], ['nameTape', ['thumb', 'index'], 3], ['key', ['thumb', 'index', 'palm'], 4],
    ['hammer', ['thumb', 'index', 'others', 'palm'], 3], ['wrench', ['thumb', 'index', 'others', 'palm'], 3], ['mug', ['thumb', 'index', 'others', 'palm'], 3], ['heron', ['index', 'others', 'palm'], 7], ['lantern', ['others', 'palm'], 4], ['tin', ['index', 'others', 'palm'], 4], ['sandwich', ['index', 'others', 'palm'], 4], ['pie', ['index', 'others', 'palm'], 4], ['token', ['palm'], 3],
  ];
  for (const [what, who, most] of held) { const o = prop(what); for (const id of [1, 4, 10]) for (const s of ['L', 'R'] as Side[]) { const f = somebody(id); f.hold(s, o, what === 'token' ? 'palm' : undefined); for (let i = 0; i < 70; i++) f.update(1 / 60); const { gap, deep } = measure(f, s, o); for (const k of who) assert.ok(gap[k] < .010, `${name(id)}'s ${k} is ${mm(gap[k])} from the ${what} in their ${s}`); assert.ok(deep < most / 1000 + .001, `${name(id)}'s fingers are ${mm(deep)} deep in the ${what}`); f.dispose(); } }
});

test('a slip of paper is held between a thumb and a finger, one on each side of it', () => {
  const slip = () => { const g = new Group(), m = new Mesh(new BoxGeometry(.13, .055, .0006)); m.position.set(.05, 0, 0); g.add(m); return g; }; for (const id of [1, 4, 9, 10, 22]) for (const s of ['L', 'R'] as Side[]) {
    const f = somebody(id), o = slip(); f.hold(s, o); for (const giving of [false, true]) { if (giving) f.act('give', { at: f.root.localToWorld(new Vector3(s === 'L' ? .06 : -.06, f.puppet.S0[1] - .3 * f.puppet.arm, f.puppet.S0[2] + .8 * f.puppet.arm)) }); for (let i = 0; i < 55; i++) f.update(1 / 60); f.root.updateMatrixWorld(true); const skin = new Skin(f), b = bones(s), inv = o.matrixWorld.clone().invert(), side = (k: Finger) => { let front = 9, back = 9; for (const i of skin.of(b[k])) { skin.at(i, V).applyMatrix4(inv); if (V.x < -.015 || V.x > .115 || Math.abs(V.y) > .0275) continue; if (V.z >= 0) front = Math.min(front, V.z); else back = Math.min(back, -V.z); } return { front, back }; }; const t = side('thumb'), i = side('index'), one = t.front < t.back;
      assert.ok(Math.min(t.front, t.back) < .004, `${name(id)} ${s}${giving ? ', giving it' : ''}: thumb ${mm(Math.min(t.front, t.back))} off`); assert.ok((one ? i.back : i.front) < .008, `${name(id)} ${s}${giving ? ', giving it' : ''}: forefinger ${mm(one ? i.back : i.front)} off the other side`); } f.dispose();
  }
});

test('something too big for one hand is carried by its two sides', () => {
  for (const id of [1, 13, 10]) { const f = somebody(id), u = f.height / 1.7; for (const wide of [.34, .44]) { const o = new Group(), box = new Mesh(new BoxGeometry(wide * u, .26 * u, .3 * u)); box.position.y = .13 * u; o.add(box); o.position.set(0, .86 * u, .38 * u); f.root.add(o); f.act('carry' as Doing); for (let i = 0; i < 80; i++) f.update(1 / 60); for (const s of ['L', 'R'] as Side[]) { const { gap, deep } = measure(f, s, o); assert.ok(Math.min(gap.palm, gap.others) < .010, `${name(id)}'s ${s} palm is ${mm(gap.palm)} from a box ${wide} m wide`); assert.ok(deep < .010, `${name(id)}'s ${s} hand is ${mm(deep)} inside it`); } f.root.remove(o); f.act('idle'); for (let i = 0; i < 40; i++) f.update(1 / 60); } f.dispose(); }
});

test('what is held keeps its distance from the hand while the rest of somebody moves', () => {
  const o = prop('hammer'), f = somebody(3), at = new Vector3(), was = new Vector3(); f.hold('R', o); for (let i = 0; i < 70; i++) f.update(1 / 60); const from = () => { f.root.updateMatrixWorld(true); const M = f.mesh.skeleton.boneMatrices!, b = B.handR * 16, J = f.puppet.rig.J, p = B.handR * 3; at.set(M[b] * J[p] + M[b + 4] * J[p + 1] + M[b + 8] * J[p + 2] + M[b + 12], M[b + 1] * J[p] + M[b + 5] * J[p + 1] + M[b + 9] * J[p + 2] + M[b + 13], M[b + 2] * J[p] + M[b + 6] * J[p + 1] + M[b + 10] * J[p + 2] + M[b + 14]).applyMatrix4(f.root.matrixWorld); return at.distanceTo(new Vector3().setFromMatrixPosition(o.matrixWorld)); }; const d = from(); void was; for (const act of ['hammer', 'wave', 'shrug', 'idle'] as Doing[]) { f.act(act); for (let i = 0; i < 90; i++) { f.update(1 / 60); assert.ok(Math.abs(from() - d) < 1e-6, act + ' lets it slip'); } } f.dispose();
});

test('a hand sent to a place arrives there with a wrist somebody could have', () => {
  for (const act of ['give', 'take', 'put', 'hold'] as Doing[]) for (const id of [1, 4, 10]) { const f = somebody(id); f.update(1 / 60); const p = f.puppet, arm = p.arm, S = [...p.S0]; for (const x of [-.4, 0, .4]) for (const y of [-.85, -.45, -.1, .25]) for (const z of [.5, .85]) {
    const at = new Vector3(x * arm, S[1] + y * arm, S[2] + z * arm); if (Math.hypot(Math.max(0, Math.abs(at.x) - Math.abs(S[0])), y * arm, z * arm) > arm) continue; f.place(new Vector3(), 0); f.act(act, { at }); const hit = (ACTS[act].hit ?? .5) + .14; for (let t = 0; t < hit; t += 1 / 60) f.update(1 / 60); f.root.updateMatrixWorld(true); const s: Side = p.h ? 'R' : 'L', skin = new Skin(f), all = skin.of(Object.values(bones(s)).flat()); let d = 9; for (const i of all) d = Math.min(d, skin.at(i, V).distanceTo(at)); assert.ok(d < .010, `${name(id)}, ${act} at ${[x, y, z]}: ${mm(d)}`);
    const a = armAt(s), P = p.rig.P, h = (a + ARM.hand) * 3, e = (a + ARM.elb) * 3, fore = new Vector3(P[h] - P[e], P[h + 1] - P[e + 1], P[h + 2] - P[e + 2]).normalize(), q = (a + ARM.hand) * 4, m = p.mitts[s === 'R' ? 1 : 0], turn = (v: ArrayLike<number>) => new Vector3(v[0], v[1], v[2]).applyQuaternion({ x: p.rig.Q[q], y: p.rig.Q[q + 1], z: p.rig.Q[q + 2], w: p.rig.Q[q + 3] } as never), bent = Math.abs(Math.atan2(fore.dot(turn(m.n)), fore.dot(turn(m.a)))), aside = Math.abs(Math.asin(fore.dot(turn(m.c)))); assert.ok(bent < 1.2 && aside < .75, `${name(id)}, ${act} at ${[x, y, z]}: wrist bent ${(bent * 57.3).toFixed(0)}, aside ${(aside * 57.3).toFixed(0)} degrees`); } f.dispose(); }
});

test('a hop is a hop', () => {
  for (const [id, both] of [[7, true], [13, true], [6, true], [14, false]] as [number, boolean][]) { const f = somebody(id), low = [9, 9]; f.act('hop', { loop: true }); let air = 0, top = 0, was = false, hops = 0; const feet = [B.footL, B.footR], rest = feet.map(b => f.puppet.rig.P[b * 3 + 1]); for (let i = 0; i < 60 * 8; i++) { f.update(1 / 60); const up = feet.map((b, k) => { const y = f.puppet.rig.P[b * 3 + 1] - rest[k]; low[k] = Math.min(low[k], y); return y; }), off = Math.min(...up); if (i > 30 && off > .02) { air++; if (!was) hops++; } was = off > .02; if (both) top = Math.max(top, off); else top = Math.max(top, off); } assert.ok(hops >= 3, `${name(id)} left the floor ${hops} times in eight seconds`); assert.ok(top > .04 * f.height / 1.3 && top < .2, `${name(id)} got ${mm(top)} off it`); assert.ok(Math.min(...low) > -.02, `${name(id)} went through it by ${mm(-Math.min(...low))}`); assert.ok(air / 480 > .08 && air / 480 < .6); f.dispose(); }
});

test('the folded timetable rests completely on the rail beside Dell', () => {
  const m = ferryHouse(), at = new Vector3(...m.anchors['ferry.timetable']);
  const sheet = staged('timetable', 'ferry.timetable')!;
  const model = make({ id: 0, name: sheet.piece, opt: sheet.opt }).mesh!;
  const paper = new Mesh(toGeometry(model));
  paper.geometry.computeBoundingBox();
  const { min, max } = paper.geometry.boundingBox!;
  assert.ok(min.y >= 0 && min.y < .002);
  const tri = new Triangle(), ray = new Ray(), hit = new Vector3();
  for (const x of [min.x, max.x]) for (const z of [min.z, max.z]) {
    ray.origin.set(x, .05, z).add(at);
    ray.direction.set(0, -1, 0);
    let top = -Infinity;
    for (let i = 0; i < m.index.length; i += 3) {
      tri.a.fromArray(m.position, 3*m.index[i]); tri.b.fromArray(m.position, 3*m.index[i+1]); tri.c.fromArray(m.position, 3*m.index[i+2]);
      if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit)) top = Math.max(top, hit.y);
    }
    assert.ok(Math.abs(at.y - top) < .001, 'supported at the corner');
  }
  paper.geometry.dispose();
});

test('the edge of the timetable stays between his lips down the ramp and releases into his pocket', () => {
  const f = somebody(DELL), leaflet = prop('timetable'), a = new Float64Array(3);
  f.bite(leaflet);
  f.walk([new Vector3(), new Vector3(3, -.2, 2), new Vector3(7, -.2, 1)], 'run');
  for (let i = 0; i < 120; i++) {
    f.update(1 / 60);
    f.root.updateMatrixWorld(true);
    mouth(f.puppet, a, 0, 0);
    const lips = f.root.localToWorld(new Vector3(...a));
    const edge = leaflet.localToWorld(new Vector3(-.026, 0, 0));
    assert.ok(lips.distanceTo(edge) < .0031);
    if (!(i % 30)) assert.ok(Math.abs(new Hull(leaflet).gap(lips)) < .004);
    assert.ok(leaflet.localToWorld(new Vector3(.18, 0, 0)).y < edge.y - .02);
  }
  leaflet.removeFromParent();
  leaflet.position.set(0, 0, 0);
  f.update(1 / 60);
  assert.equal(leaflet.position.length(), 0);
  f.dispose();
});

test('both of Dell’s hands strike the real grab rail and lift off again', () => {
  const m = ferryHouse(), at = new Vector3(...m.anchors['ferry.dellRail']), seat = m.marks['ferry.dell'];
  const c = principal(DELL)!, f = makeFigure({ look: c.look, age: c.age, seed: Math.imul(c.id, 2654435761) >>> 0 });
  f.place(new Vector3(...seat.at), seat.face, 'sit', seat.h);
  f.act('drum', { loop: true, at });
  const skin = new Skin(f), p = new Vector3(), a = new Vector3(), tri = new Triangle(), ray = new Ray();
  const hands = (['L', 'R'] as const).map(s => ({
    tips: skin.of([...bones(s).index, ...bones(s).others]), low: new Vector3(), high: -Infinity,
  }));
  for (let i = 0; i < 145; i++) {
    f.update(1 / 60); f.root.updateMatrixWorld(true);
    if (i < 45) continue;
    for (const h of hands) {
      let min = Infinity;
      for (const v of h.tips) {
        skin.at(v, p); min = Math.min(min, p.y);
        if (Math.abs(p.y - at.y) < .012) assert.ok(p.z < m.anchors['ferry.timetable'][2] - .103, 'finger clear of the folded paper');
        if (p.y < h.low.y || !h.low.y) h.low.copy(p);
      }
      h.high = Math.max(h.high, min);
    }
  }
  for (const { low, high } of hands) {
    assert.ok(high - low.y > .045, 'the fingers lift between strikes');
    ray.origin.copy(low); ray.origin.y += .1; ray.direction.set(0, -1, 0);
    let top = -Infinity;
    for (let i = 0; i < m.index.length; i += 3) {
      tri.a.fromArray(m.position, 3 * m.index[i]); tri.b.fromArray(m.position, 3 * m.index[i + 1]); tri.c.fromArray(m.position, 3 * m.index[i + 2]);
      if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, a)) top = Math.max(top, a.y);
    }
    assert.ok(Math.abs(top - low.y) < .005, 'fingertip within 5 mm of wood, measured on the model');
  }
  f.dispose();
});

test('June’s fingers settle against the outside of her dress while she waits for the first note', () => {
  const c = principal(castId('june'))!;
  const f = makeFigure({ look: { ...c.look, feet: 'barefoot' }, age: c.age + 9, seed: Math.imul(c.id, 2654435761) >>> 0, pron: c.pron });
  f.place(new Vector3(), 0, 'stand');
  f.act('singRest', { loop: true });
  f.gaze(new Vector3(.5, 1.2, 2.6));
  const p = f.puppet, skin = new Skin(f), y = p.body.waistY / 1000;
  const waist = new Set(skin.of([B.hips, B.spine, B.chest, B.hipL, B.hipR, B.legL, B.legR, B.hemF, B.hemB]));
  const b = bones(p.o ? 'R' : 'L'), hand = skin.of([...b.thumb, ...b.index, ...b.others, ...b.palm]);
  const centre = new Float64Array(3), tip = new Vector3(), hit = new Vector3(), ray = new Ray();
  const ix = f.mesh.geometry.index!.array;
  assert.ok(hand.length > 450);
  // The first intersection from outside is cloth, even when more skin is
  // hidden beneath. A negative gap means the hand has gone through it.
  for (let step = 1; step <= 360; step++) {
    f.update(1 / 60);
    if (step % 60 !== 0) continue;
    f.root.updateMatrixWorld(true);
    p.rig.spot(B.hips, 0, y, 0, centre, 0);
    const cloth: Triangle[] = [];
    for (let j = 0; j < f.triangles * 3; j += 3) {
      if (!waist.has(ix[j]) || !waist.has(ix[j + 1]) || !waist.has(ix[j + 2])) continue;
      const a = skin.at(ix[j], tip);
      if (Math.abs(a.y - y) <= .21) cloth.push(new Triangle(a.clone(), skin.at(ix[j + 1], new Vector3()), skin.at(ix[j + 2], new Vector3())));
    }
    let lowest = Infinity, inside = 0;
    for (const vertex of hand) {
      skin.at(vertex, tip);
      ray.direction.set(centre[0] - tip.x, 0, centre[2] - tip.z).normalize();
      ray.origin.copy(tip).addScaledVector(ray.direction, -.35);
      let gap = Infinity;
      for (const t of cloth) if (ray.intersectTriangle(t.a, t.b, t.c, false, hit)) gap = Math.min(gap, ray.origin.distanceTo(hit) - .35);
      assert.ok(Number.isFinite(gap), 'the waist was missed');
      lowest = Math.min(lowest, gap);
      if (gap < -.005) inside++;
    }
    assert.ok(lowest < .01 && lowest > -.01, 'no visible gap or deep clip, mm ' + 1000 * lowest);
    assert.ok(inside < hand.length * .02, 'fingers buried in cloth ' + inside + '/' + hand.length);
  }
  f.dispose();
});

test('June stands on both bare soles as she breathes and waits on the sand', () => {
  const c = principal(castId('june'))!;
  const f = makeFigure({ look: { ...c.look, feet: 'barefoot' }, age: c.age + 9, seed: Math.imul(c.id, 2654435761) >>> 0, pron: c.pron });
  f.place(new Vector3(), 0, 'stand');
  f.act('singRest', { loop: true });
  f.gaze(new Vector3(.5, 1.2, 2.6));
  const skin = new Skin(f), pose = f.mesh.geometry.getAttribute('position'), point = new Vector3();
  const feet = [skin.of([B.footL, B.toeL]), skin.of([B.footR, B.toeR])];
  for (const foot of feet) {
    assert.ok(foot.length >= 120);
    const z = foot.map(i => pose.getZ(i)), tip = Math.max(...z), length = tip - Math.min(...z);
    // The sharp corners on the tips extended her foot to 226 mm.
    assert.ok(length > .210 && length < .222, String(length));
    assert.ok(z.filter(v => tip - v < .015).length >= 5, 'rounded toe ends');
  }
  for (let i = 0; i < 360; i++) {
    f.update(1 / 60);
    if (i % 12 !== 11) continue;
    f.root.updateMatrixWorld(true);
    f.mesh.skeleton.update();
    for (const foot of feet) {
      let bottom = Infinity;
      for (const v of foot) bottom = Math.min(bottom, skin.at(v, point).y);
      assert.ok(Math.abs(bottom) < .003, 'sole height ' + bottom + ' at ' + i);
    }
  }
  f.dispose();
});
