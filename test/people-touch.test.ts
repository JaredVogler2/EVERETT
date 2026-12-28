// Hands that meet things. The game's own props are put into people's hands, and
// the gap between finished skin and finished prop is measured: thumb, fingers and
// palm, how far apart, and how deep in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, Object3D, PerspectiveCamera, Quaternion, Ray, Triangle, Vector3 } from 'three';
import { castId, principal } from '../src/core/cast.ts';
import { DELL, KIT } from '../src/core/evening.ts';
import type { View } from '../src/core/scene.ts';
import { Actors } from '../src/play/actors.ts';
import { Body, type TownSet } from '../src/play/set.ts';
import { yardPier } from '../src/render/pieces/pier.ts';
import { Eye } from '../src/play/eye.ts';
import { Performer, type Crew } from '../src/play/performer.ts';
import { Pulse } from '../src/play/pulse.ts';
import { ferryHouse } from '../src/render/pieces/ferry.ts';
import { contestBird, fair, fairCrank, STAND } from '../src/render/pieces/landing/fair.ts';
import { spit } from '../src/render/pieces/rise/river.ts';
import { kitchen } from '../src/render/pieces/yard/kitchen.ts';
import { gusHouse } from '../src/render/pieces/rise/gus.ts';
import { ACTS } from '../src/render/people/acts.ts';
import { mouth } from '../src/render/people/band.ts';
import { ARM, armAt, B, KNUCKLE, knuckleAt } from '../src/render/people/bones.ts';
import { makeFigure, makeHands, type Doing, type Person, type Side } from '../src/render/people/index.ts';
import { toGeometry } from '../src/render/paint.ts';
import { staged } from '../src/render/props/staged.ts';
import { make } from '../src/worker/shop.ts';
import { Theatre } from './theatre.ts';
import { Skin, bones, type Finger } from './skin.ts';

const somebody = (id: number): Person => { const c = principal(id)!, f = makeFigure({ look: c.look, age: c.age, seed: c.id }); f.place(new Vector3(), 0, 'stand'); return f; }, name = (id: number) => principal(id)!.key;
/** A prop as a scene would hand it over, with the places it is known by. */
function prop(id: string, state?: string): Group { const w = staged(id, 'p:1', state)!, m = make({ id: 0, name: w.piece, opt: w.opt }).mesh!, g = new Group(); g.add(new Mesh(toGeometry(m))); for (const [k, v] of Object.entries(m.anchors)) { const o = new Object3D(); o.name = k; o.position.set(...v); g.add(o); } return g; }
test('Pim finds Thea keeping time with her left hand on Gus’s chair', () => {
  const house = gusHouse({ year: 34, after: 'keep' }), chair = house.marks['gus.chair'];
  const arm = new Vector3(...house.anchors['gus.arm']), c = principal(castId('thea'))!;
  const f = makeFigure({ look: c.look, age: 78, seed: Math.imul(c.id, 2654435761) >>> 0, pron: c.pron });
  f.place(new Vector3(...chair.at), chair.face, chair.pose, chair.h);
  f.gaze(new Vector3(...house.marks['gus.gate'].at).add(new Vector3(0, 1.6, 0)));
  f.act('tap', { loop: true, at: arm });
  const skin = new Skin(f), left = skin.of(Object.values(bones('L')).flat()), v = new Vector3();
  let nearest = Infinity, close = 0;
  for (let i = 0; i < 180; i++) {
    f.update(1 / 30); f.root.updateMatrixWorld(true);
    if (i < 30) continue;
    let gap = Infinity;
    for (const index of left) gap = Math.min(gap, skin.at(index, v).distanceTo(arm));
    nearest = Math.min(nearest, gap);
    if (gap < .035) close++;
  }
  f.dispose();
  assert.ok(nearest < .008, `nearest approach was ${nearest} m`);
  assert.ok(close >= 115 && close < 150, `the hand should rest, then lift. ${close} close frames`);
});

/** A thing in the world, to be measured against. Below nothing is inside it. */
class Hull {
  private t: { t: Triangle; m: Vector3; r: number }[] = [];
  constructor(o: Object3D) { o.updateWorldMatrix(true, true); o.traverse(e => { if (!(e instanceof Mesh)) return; const p = e.geometry.getAttribute('position'), ix = e.geometry.index!, at = (i: number) => new Vector3().fromBufferAttribute(p, ix.getX(i)).applyMatrix4(e.matrixWorld); for (let i = 0; i < ix.count; i += 3) { const t = new Triangle(at(i), at(i + 1), at(i + 2)), m = t.getMidpoint(new Vector3()); this.t.push({ t, m, r: Math.max(m.distanceTo(t.a), m.distanceTo(t.b), m.distanceTo(t.c)) }); } }); }
  gap(v: Vector3): number { let best = 1, sign = 1; for (const { t, m, r } of this.t) { if (m.distanceTo(v) - r > best) continue; t.closestPointToPoint(v, Q); const l = Q.distanceTo(v), out = N.copy(v).sub(Q).dot(t.getNormal(M)) >= 0; if (l < best - 1e-7) { best = l; sign = out ? 1 : -1; } else if (l < best + 1e-6 && out) sign = 1; } return best * sign; }
}
const Q = new Vector3(), N = new Vector3(), M = new Vector3(), V = new Vector3();
function measure(f: Person, s: Side, o: Object3D): { gap: Record<Finger, number>; deep: number } { f.root.updateMatrixWorld(true); const skin = new Skin(f), hull = new Hull(o), b = bones(s), gap = { thumb: 9, index: 9, others: 9, palm: 9 }; let deep = 0; for (const k of ['thumb', 'index', 'others', 'palm'] as const) for (const i of skin.of(b[k])) { const d = hull.gap(skin.at(i, V)); gap[k] = Math.min(gap[k], Math.abs(d)); if (d < -deep && k !== 'palm') deep = -d; } return { gap, deep }; }
const mm = (x: number) => (x * 1000).toFixed(1) + ' mm';

test('a hand lets go as soon as somebody else takes the same token', () => {
  const jo = somebody(castId('jo')), tolly = somebody(castId('tolly')), token = prop('token', 'palm');
  jo.hold('R', token, 'palm');
  jo.hold('R', token, 'palm'); // seating the same prop again after changing detail
  assert.ok(jo.puppet.held[1]);
  tolly.hold('R', token, 'palm');
  assert.equal(jo.puppet.held[1], null);
  assert.ok(tolly.puppet.held[1]);
  jo.dispose();
  assert.ok(token.parent);
  token.removeFromParent(); // Tolly has put it away
  assert.equal(tolly.puppet.held[1], null);
  tolly.dispose();
});

test('the hand asking for the fare takes it, including left-handed Tolly', () => {
  for (const [name, hand] of [['tolly', 'L'], ['bram', 'R'], ['jo', 'R']] as const) {
    const c = principal(castId(name))!, f = makeFigure({ look: c.look, age: c.age, seed: Math.imul(c.id, 2654435761) >>> 0 });
    const token = prop('token', 'palm'), side = hand === 'L' ? 0 : 1;
    f.place(new Vector3(), 0, name === 'bram' ? 'sit' : 'stand', .44);
    f.act('palm', { loop: true });
    for (let i = 0; i < 60; i++) f.update(1 / 30);
    assert.equal(f.puppet.h, side, name + ' offers the expected hand');
    const offered = f.offeredHand ?? 'R';
    assert.equal(offered, hand, name + ' receives it in that palm');
    const start = f.point(hand === 'L' ? 'handL' : 'handR');
    f.hold(offered, token, 'palm');
    f.act('accept');
    f.update(0); // a paused frame before resuming
    assert.equal(f.puppet.h, side, name + ' closes the same hand');
    assert.equal(f.puppet.held[1 - side], null);
    let last = token.getWorldPosition(new Vector3()), worst = 0;
    assert.ok(last.distanceTo(start) < .12, name + ' starts on the offered hand');
    for (let i = 0; i < 24; i++) {
      f.update(1 / 30);
      const next = token.getWorldPosition(new Vector3());
      worst = Math.max(worst, next.distanceTo(last));
      if (i === 7 || i === 20) {
        const { gap, deep } = measure(f, hand, token);
        assert.ok(gap.palm < .007 && deep < .005, name + ' lost contact at ' + i + ' ' + mm(gap.palm) + ', ' + mm(deep));
      }
      last = next;
    }
    assert.ok(worst < .04, name + ' jumps ' + mm(worst));
    assert.ok(start.z - last.z > .12, name + ' draws the fare in ' + mm(start.z - last.z));
    token.removeFromParent();
    f.dispose();
  }
});

test('Jo stays over the fare while she reaches down to the seated collector', () => {
  const c = principal(castId('jo'))!;
  for (const hz of [30, 60]) {
    const f = makeFigure({ look: c.look, age: c.age, seed: Math.imul(c.id, 2654435761) >>> 0 });
    const token = prop('token', 'palm'), at = new Vector3(.21, 1.15, .63);
    f.place(new Vector3(), 0);
    f.hold('R', token, 'palm');
    for (let i = 0; i < hz; i++) f.update(1 / hz);
    f.act('give', { hand: 'R', at });
    let prev = f.point('eyes'), gap = 0, jump = 0;
    for (let i = 1; i <= hz; i++) {
      f.update(1 / hz);
      const eye = f.point('eyes');
      if (i / hz > .65) {
        jump = Math.max(jump, eye.distanceTo(prev));
        gap = Math.max(gap, token.getWorldPosition(new Vector3()).distanceTo(at));
      }
      prev = eye;
    }
    f.dispose();
    (token.children[0] as Mesh).geometry.dispose();
    assert.ok(jump < .022, `At ${hz} Hz her head jumped ${mm(jump)}`);
    assert.ok(gap < .04, `At ${hz} Hz her palm missed by ${mm(gap)}`);
  }
});

test('Kit can see Tolly’s open palm past his own fingers on the pier', () => {
  const who = principal(KIT)!, stage = new Group(), hands = makeHands(), token = prop('token', 'palm');
  hands.dress(who.look, who.age, Math.imul(who.id, 2654435761) >>> 0);
  stage.add(hands.root);
  const { marks } = yardPier(), kit = marks['pier.kit'], tolly = marks['pier.tolly'];
  const c = principal(castId('tolly'))!;
  const f = makeFigure({ look: c.look, age: c.age, seed: Math.imul(c.id, 2654435761) >>> 0 });
  const from = new Vector3(...kit.at); from.y += 1.634;
  f.place(new Vector3(...tolly.at), tolly.face, 'stand');
  f.act('palm', { loop: true });
  f.gaze(from);
  for (let i = 0; i < 60; i++) f.update(1 / 30);
  const eyes = f.point('eyes').clone(), palm = f.point('handL').clone();
  const body = new Body('land'), at = { ...kit, body, stand: true, at: new Vector3(...kit.at) };
  for (const [w, h] of [[390, 844], [320, 568], [430, 932], [844, 390], [1440, 900]]) {
    const lens = new PerspectiveCamera(58, w / h, .03, 600), eye = new Eye(lens, { land: body } as TownSet);
    eye.build = { stand: 1.634, torso: .74 };
    eye.settle(at, 'stand', eye.offer(eyes.clone(), at.at)); lens.updateMatrixWorld();
    const e = eyes.clone().project(lens), p = palm.clone().project(lens);
    stage.add(lens);
    hands.camera = lens;
    stage.updateMatrixWorld(true);
    assert.ok(e.x > -.76 && e.x < -.14 && e.y > -.1 && e.y < .24);
    assert.ok(p.x > -.55 && p.x < .25 && p.y < -.1 && p.y > -.71);
    for (const near of [true, false]) {
      hands.hold('R', token, { near, tilt: [.5, 0, 0] });
      for (let i = 0; i < 60; i++) { hands.update(1 / 30); stage.updateMatrixWorld(true); }
      const mesh = hands.arm('R').mesh, vertex = new Vector3();
      hands.tie();
      const skin = new Skin({ root: mesh, mesh, triangles: mesh.geometry.index!.count / 3 });
      let gap = Infinity;
      for (const j of skin.used) {
        skin.at(j, vertex).project(lens);
        if (Math.abs(vertex.z) < 1) gap = Math.min(gap, Math.hypot((p.x - vertex.x) * w / h, p.y - vertex.y));
      }
      assert.ok(gap > .07 && Number.isFinite(gap), `${w}×${h} ${near ? 'up' : 'down'} left only ${gap * h / 2} px to the offered palm`);
    }
    stage.remove(lens);
  }
  f.dispose();
  hands.dispose();
  (token.children[0] as Mesh).geometry.dispose();
});

test('Kit can see the fare in his palm when he opens it and after he lowers it', () => {
  const who = principal(KIT)!, camera = new PerspectiveCamera(), stage = new Group(), hands = makeHands();
  const token = prop('token', 'palm'), face = token.children[0] as Mesh, vertex = new Vector3();
  const points = face.geometry.getAttribute('position');
  stage.add(camera, hands.root);
  camera.position.set(0, 1.64, 0);
  hands.dress(who.look, who.age, Math.imul(who.id, 2654435761) >>> 0);
  hands.camera = camera;
  for (const [w, h, fov] of [[1440, 900, 58], [390, 844, 80], [844, 390, 58], [320, 568, 78], [390, 844, 56]]) {
    camera.aspect = w / h;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    for (const pitch of [-.1, .08, -.5, .55]) {
      camera.rotation.x = pitch;
      stage.updateMatrixWorld(true);
      for (const near of [true, false]) {
        hands.hold('R', token, { near, tilt: [.5, 0, 0] });
        for (let i = 0; i < 60; i++) { hands.update(1 / 30); stage.updateMatrixWorld(true); }
        assert.equal(hands.arm('R').carry?.sort, 'coin');
        const mid = token.getWorldPosition(new Vector3()).project(camera);
        assert.ok(mid.x > .02 && mid.x < .6 && mid.y < -.24 && mid.y > -.8, `${w}×${h} at ${pitch}, ${near ? 'up' : 'down'}: ${mid.toArray()}`);
        for (let j = 0; j < points.count; j++) {
          vertex.fromBufferAttribute(points, j).applyMatrix4(face.matrixWorld).project(camera);
          assert.ok(Math.abs(vertex.x) < .9 && Math.abs(vertex.y) < .9 && Math.abs(vertex.z) < 1);
        }
      }
    }
  }
  hands.dispose();
  face.geometry.dispose();
});

test('Kit lowers his hand around the fare on the walk and opens it again at the rail', () => {
  const who = principal(KIT)!, hands = makeHands(), camera = new PerspectiveCamera(), stage = new Group();
  const token = prop('token', 'palm');
  camera.position.set(0, 1.64, 0);
  camera.rotation.x = -.09;
  stage.add(camera, hands.root);
  hands.dress(who.look, who.age, Math.imul(who.id, 2654435761) >>> 0);
  hands.camera = camera;
  for (const [w, h, fov] of [[1440, 900, 58], [390, 844, 80], [844, 390, 58]]) {
    camera.aspect = w / h;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    hands.hold('R', token, { near: false, tilt: [.5, 0, 0] });
    const frame = (away: boolean) => {
      hands.update(1 / 30, away);
      stage.updateMatrixWorld(true);
      return token.getWorldPosition(new Vector3());
    };
    for (let i = 0; i < 60; i++) frame(false);
    const offer = frame(false), arm = hands.arm('R'), open = arm.g[1];
    let p = offer;
    for (const away of [true, false]) {
      for (let i = 0; i < 30; i++) {
        const q = frame(away);
        assert.ok(p.distanceTo(q) < .042, 'a jump in the fare ' + mm(p.distanceTo(q)));
        p = q;
      }
      if (away) {
        const view = p.clone().project(camera);
        assert.ok(p.y < offer.y - .22 && view.y < -1.1, w + 'px fare dropped ' + mm(offer.y - p.y) + ', still at ' + view.y);
        assert.ok(arm.g[1] > open + .36, 'the index finger is still straight');
      } else {
        assert.ok(p.distanceTo(offer) < .006);
        assert.ok(Math.abs(arm.g[1] - open) < .01);
      }
    }
  }
  hands.dispose();
  (token.children[0] as Mesh).geometry.dispose();
});

test('whatever somebody holds, they have hold of it', () => {
  // What touches each kind of thing: a sheet lies between thumb and finger, a handle in all of them, a pie on the flat of the hand.
  const held: [string, Finger[], number][] = [
    ['letter', ['thumb', 'index', 'others'], 3], ['envelope', ['thumb', 'index', 'others'], 3], ['book', ['thumb', 'index', 'others'], 4], ['notebook', ['thumb', 'index', 'others'], 4], ['work', ['thumb', 'index', 'others'], 3], ['nameTape', ['thumb', 'index'], 3], ['key', ['thumb', 'index', 'palm'], 4],
    ['hammer', ['thumb', 'index', 'others', 'palm'], 3], ['wrench', ['thumb', 'index', 'others', 'palm'], 3], ['mug', ['thumb', 'index', 'others', 'palm'], 3], ['heron', ['index', 'others', 'palm'], 7], ['lantern', ['others', 'palm'], 4], ['tin', ['index', 'others', 'palm'], 4], ['sandwich', ['index', 'others', 'palm'], 4], ['pie', ['index', 'others', 'palm'], 4], ['token', ['palm'], 3],
  ];
  for (const [what, who, most] of held) { const o = prop(what, what === 'token' ? 'palm' : undefined); for (const id of [1, 4, 10]) for (const s of ['L', 'R'] as Side[]) { const f = somebody(id); f.hold(s, o, what === 'token' ? 'palm' : undefined); for (let i = 0; i < 70; i++) f.update(1 / 60); const { gap, deep } = measure(f, s, o); for (const k of who) assert.ok(gap[k] < .010, `${name(id)}'s ${k} is ${mm(gap[k])} from the ${what} in their ${s}`); assert.ok(deep < most / 1000 + .001, `${name(id)}'s fingers are ${mm(deep)} deep in the ${what}`); f.dispose(); } }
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

for (const fps of [30, 60]) test(`Dell taps the heard phrase at ${fps} Hz, including the lift from his lap`, async () => {
  const m = ferryHouse(), rail = 'ferry.dellRail', at = new Vector3(...m.anchors[rail]), seat = m.marks['ferry.dell'];
  const c = principal(DELL)!, f = makeFigure({ look: c.look, age: c.age, pron: c.pron, seed: Math.imul(c.id, 2654435761) >>> 0 });
  f.place(new Vector3(...seat.at), seat.face, 'sit', seat.h);
  const clock = new Vector3(150, 4, 5);
  f.gaze(clock);
  for (let i = 0; i < fps; i++) f.update(1 / fps);
  const skin = new Skin(f), tip = new Vector3(), hands = (['L', 'R'] as const).map(s => ({
    vertices: skin.of(Object.values(bones(s)).flat()), lifted: false,
  }));
  const pulse = new Pulse(), set = { where: () => ({ at }), deep: { desk: {} } } as unknown as Crew['set'];
  const actors = new Actors(set, makeFigure, pulse, () => at);
  actors.cast.set(c.id, { pid: c.id, fig: f, stance: 'sit', body: set.land, mark: 'ferry.dell',
    loop: null, gaze: 'landing.clock', busy: null, trip: 0, bound: null, fade: 0 });
  const skip = fps === 30, sound: number[] = [], seen: number[] = [], strikes: number[] = [], captions: string[] = [];
  const performer = new Performer({
    pulse, actors, set, stage: { scene: new Group() }, motion: () => !skip,
    sound: { rhythm(_cue: string, times: number[], o: { delay?: number }) {
      sound.push(...times.map(t => pulse.now + t + (o.delay ?? 0)));
    } },
    ring: () => seen.push(pulse.now),
    captions: { hold() {}, show(x: { text: string }) { captions.push(x.text); return 1; },
      read(clock: Pulse, s: number) { return clock.wait(s); } },
  } as unknown as Crew);
  // Change the timing on the hurried run to catch a gesture which only
  // knows how to play the first rhythm in the story.
  const beats = skip ? [0, 34, 53, 117] : [0, 42, 63, 104], text = 'Tap. Tap-tap. Tap.';
  let done = -1;
  const playing = performer.play({ scene: 'nell', t: 412927, beats: [
    { b: 'hear', at: rail, cue: 'drumRim', text, beats, gain: .5 },
    { b: 'do', who: DELL, at: rail, act: 'drum', loop: true },
  ] } as View, {}).then(() => { done = pulse.now; });
  if (skip) pulse.hurry();
  for (let frame = 1; frame <= 2 * fps; frame++) {
    pulse.tick(1 / fps);
    f.update(1 / fps); f.root.updateMatrixWorld(true);
    await new Promise<void>(r => setImmediate(r));
    if (frame === fps / 2 || frame === 1.5 * fps) {
      const target = frame < fps ? at : clock;
      const q = new Quaternion().fromArray(f.puppet.rig.Q, B.eyeL * 4);
      const looking = new Vector3(0, 0, 1).applyQuaternion(q).transformDirection(f.root.matrixWorld);
      const away = looking.angleTo(target.clone().sub(f.point('eyes')));
      assert.ok(away < .2, 'eyes off the ' + (target === at ? 'rail' : 'clock') + ' by ' + away);
    }
    let raised = 0;
    for (const h of hands) {
      let low = Infinity;
      for (const i of h.vertices) {
        skin.at(i, tip);
        // The solid part of the teak rail, allowing for the rounded edges.
        if (Math.abs(tip.x - at.x) < .065 && Math.abs(tip.z - at.z) < .30) {
          assert.ok(tip.y >= at.y - .003 || tip.y <= at.y - .042, 'through the rail at ' + frame);
        }
        low = Math.min(low, tip.y - at.y);
      }
      if (pulse.now < .445) continue;
      if (low > .03) { h.lifted = true; raised++; }
      if (h.lifted && low < .004) { strikes.push(pulse.now); h.lifted = false; }
    }
    assert.ok(raised < 2, 'both hands off the rail between taps');
  }
  assert.ok(done >= 0 && Math.abs(done - (skip ? 0 : 1.54)) < 1.01 / fps, 'time to the next line ' + done);
  await playing;
  assert.deepEqual(captions, [text]);
  assert.deepEqual(sound, beats.map(n => .5 + n / 100));
  for (const times of [strikes, seen]) {
    assert.equal(times.length, beats.length, 'detected contacts ' + times.join(', '));
    sound.forEach((t, i) => assert.ok(Math.abs(times[i] - t) < 1.01 / fps, 'tap at ' + times[i] + ', due ' + t));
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

// At stage distance, finding any lip vertex near the beak can still leave
// a stripe of chin showing. Locate the opening between the two lips on
// the finished head in its rest pose, then take it along with the head.
function lipLine(f: Person): Vector3 {
  const p = f.puppet, q = p.body.S / 1000, pos = f.mesh.geometry.getAttribute('position');
  const mark = p.eye[1] + p.looks.muY * q, lower = new Vector3(0, 0, -Infinity), upper = lower.clone();
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getX(i)) > .003) continue;
    const y = (pos.getY(i) - mark) / q;
    if (y < 0 || y > 28) continue;
    const lip = y < 10 ? lower : upper;
    if (pos.getZ(i) > lip.z) lip.set(0, pos.getY(i), pos.getZ(i));
  }
  return lower.lerp(upper, .5);
}

for (const hz of [30, 60]) test(`Wren turns the real bobbin with one hand and steadies the stand with the other at ${hz} Hz`, async () => {
  const set = new Theatre({ fair, fairCrank, fairHeron: contestBird }).set;
  await set.scene('fair', 18, [['fair', { stage: 'during' }]]);
  const c = principal(castId('wren'))!, look = (name: string) => set.where(name).at.clone();
  const actors = new Actors(set, makeFigure, new Pulse(), look), at = look('fair.crank');
  actors.people = { [c.id]: { ...c, age: c.age + 18, seed: Math.imul(c.id, 2654435761) >>> 0 } };
  const put = () => actors.put(c.id, 'fair.crank', { act: 'crank', at: 'fair.handle' });
  const f = put().fig as Person, skin = new Skin(f), { handle, knob, bill } = set.moving;
  const right = Object.values(bones('R')).map(b => skin.of(b)), left = skin.of(Object.values(bones('L')).flat());
  const tips = [KNUCKLE.in3, KNUCKLE.mi3, KNUCKLE.ri3, KNUCKLE.li3].map(k => skin.of([knuckleAt('R') + k]));
  const v = new Vector3(), w = new Vector3(), post = look('fair.stand'), bird = look('fair.heron');
  const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -STAND.ry);
  const eye = look('from.fair').add(new Vector3(0, 1.5, 0)), ahead = post.clone().sub(eye).normalize();
  const step = (dt: number) => {
    set.update(dt, 0, 0, eye, ahead);
    actors.update(dt, eye);
    f.root.updateMatrixWorld(true);
  };
  const last = f.point('handR'), eyes = f.point('eyes'), pages = new Set<number>();
  const { rig, mitts } = f.puppet, turn = new Quaternion(), fore = new Vector3();
  const axis = (direction: Float64Array) => fore.dot(v.fromArray(direction).applyQuaternion(turn));
  const soles = (['L', 'R'] as const).map(side => {
    const heel = new Vector3(), toe = new Vector3();
    f.sole!(side, heel, toe);
    return { side, heel, toe };
  });
  let high = -Infinity, low = Infinity, deep = 0, speed = 0, worst = 0, air = 0, under = 0;
  let neck = 0, bent = 0, aside = 0, nearestSteel = Infinity, checksGrip = 0, checksBird = 0;
  for (let i = 0; i <= 6 * hz; i++) {
    set.still = hz === 30 && (i < 15 || i >= 164);
    const prev = handle.rotation.z;
    step(i ? 1 / hz : 0);
    if (set.still) assert.equal(handle.rotation.z, prev);
    pages.add(bill.root.children.findIndex(o => o.visible));
    const h = knob.getWorldPosition(w).y - at.y;
    high = Math.max(high, h);
    low = Math.min(low, h);
    const hand = f.point('handR');
    speed = Math.max(speed, last.distanceTo(hand));
    last.copy(hand);
    const next = f.point('eyes');
    neck = Math.max(neck, eyes.distanceTo(next));
    eyes.copy(next);
    turn.fromArray(rig.Q, B.eyeL * 4);
    v.set(0, 0, 1).applyQuaternion(turn).transformDirection(f.root.matrixWorld);
    if (v.angleTo(w.sub(eyes)) < .26) checksGrip++;
    if (v.angleTo(w.copy(bird).sub(eyes)) < .26) checksBird++;
    // Measure this in the finished wrist frame. Even if the fingertips
    // touch the bobbin, a 70-degree sideways bend ruins the turn.
    turn.fromArray(rig.Q, B.handR * 4);
    fore.fromArray(rig.P, B.handR * 3).sub(v.fromArray(rig.P, B.elbR * 3)).normalize();
    bent = Math.max(bent, Math.abs(Math.atan2(axis(mitts[1].n), axis(mitts[1].a))));
    aside = Math.max(aside, Math.abs(Math.asin(axis(mitts[1].c))));
    for (const { side, heel, toe } of soles) {
      f.sole!(side, v, w);
      assert.ok(v.distanceTo(heel) < .001 && w.distanceTo(toe) < .001, 'foot slid');
    }
    // The bobbin has a 34 mm waist and two flared ends.
    for (const group of right) {
      let nearest = Infinity;
      for (const index of group) {
        knob.worldToLocal(skin.at(index, v));
        // The far face of the steel arm comes at most 12 + 13 mm
        // out from the hub. The knob's center is 70 mm out.
        nearestSteel = Math.min(nearestSteel, v.z + .070 - .025);
        if (v.z < -.05 || v.z > .055) continue;
        const radius = .017 + Math.max(0, (-v.z - .03) * .25, (v.z - .035) * .3);
        const gap = Math.hypot(v.x, v.y) - radius;
        deep = Math.max(deep, -gap);
        nearest = Math.min(nearest, Math.abs(gap));
      }
      worst = Math.max(worst, nearest);
    }
    let y = Infinity;
    for (const index of left) {
      skin.at(index, v).sub(post).applyQuaternion(spin);
      if (Math.abs(v.x) < .56 && Math.abs(v.z) < .29) y = Math.min(y, v.y);
    }
    under = Math.max(under, -y);
    air = Math.max(air, y);
    // Also check the actual ten-sided grip and its steelwork.
    if (i % (hz / 2) === 0) {
      const { gap, deep } = measure(f, 'R', handle);
      assert.ok(Math.max(...Object.values(gap)) < .0025 && deep < .002, 'slipped off the carved handle');
      // Check the pads separately. A middle finger hanging straight down
      // can trail 60 mm from the axle while the other three still touch.
      for (const pad of tips) {
        w.set(0, 0, 0);
        for (const index of pad) w.add(knob.worldToLocal(skin.at(index, v)));
        w.divideScalar(pad.length);
        assert.ok(Math.hypot(w.x, w.y) < .04 && Math.abs(w.z) < .055, 'fingertip hanging loose');
      }
    }
  }
  assert.ok(high - low > .299 && pages.size >= 6);
  if (hz === 60) assert.ok(checksGrip > 10 && checksBird > 10, 'never checked both the crank and the bird');
  assert.ok(speed * hz < 1.02, 'wrist jumped ' + speed);
  assert.ok(neck * hz < 1.5, 'back jolted ' + neck);
  assert.ok(bent < 1 && aside < .65, 'wrist bend ' + [bent, aside]);
  assert.ok(nearestSteel > .002, 'fingers brushed the crank arm');
  assert.ok(worst < .002 && deep < .002, 'hold ' + [worst, deep]);
  assert.ok(air < .005 && under < .002, 'brace ' + [air, under]);
  set.moving.beak = 1;
  step(.1);
  assert.ok(bill.root.children.at(-1)?.visible, 'overrode a spoken cue');
  set.moving.beak = null;
  actors.out(c.id);
  actors.update(0, eye);
  assert.equal(handle.rotation.z, 0);
  actors.you = c.id;
  put();
  set.still = false;
  handle.rotation.z = -.56;
  knob.rotation.z = .56;
  step(.1);
  assert.equal(handle.rotation.z, -.56, 'overrode the player');
  actors.dispose();
});

test('Jo gets her breath back seven seconds after the crossing', () => {
  const c = principal(castId('jo'))!, set = new Theatre({}).set, at = new Vector3();
  const pos = kitchen({ soup: true }).marks['kitchen.seat1'];
  set.where = () => ({ ...pos, pose: 'stand', at, body: set.land, stand: true });
  const actors = new Actors(set, makeFigure, new Pulse(), () => at);
  actors.people = { [c.id]: { ...c, seed: Math.imul(c.id, 2654435761) >>> 0 } };
  const jo = actors.put(c.id, 'crossing.jo', { stance: 'stand', act: 'breathless' }).fig as Person;
  for (let i = 0; i < 180; i++) jo.update(1 / 30);
  assert.equal(jo.puppet.actName, 'breathless');
  for (let i = 0; i < 60; i++) jo.update(1 / 30);
  assert.equal(jo.puppet.actName, 'idle');
  assert.equal(jo.puppet.env, 0);
  actors.dispose();
});

test('Jo sets the bag beside her for lunch and gets her own tools back for work', async () => {
  const c = principal(castId('jo'))!, set = new Theatre({}).set;
  const pos = kitchen({ soup: true }).marks['kitchen.seat1'], at = new Vector3(...pos.at);
  set.where = () => ({ ...pos, at, body: set.land, stand: true });
  const seen: (typeof c.look.bag)[] = [];
  const actors = new Actors(set, o => { seen.push(o.look.bag); return makeFigure(o); },
    new Pulse(), () => at);
  const people = { [c.id]: { ...c, age: c.age + 1, seed: Math.imul(c.id, 2654435761) >>> 0 } };
  actors.people = { ...people };
  const who = [c.id];
  actors.put(c.id, 'floor', { stance: 'stand' });
  actors.out(c.id); // the shop may still have a body from the factory
  await actors.ready(who, true);
  const jo = actors.put(c.id, 'kitchen.seat1', { stance: 'sit', act: 'eat' });
  assert.ok(jo.fig.root.getObjectByName('supper'));
  actors.people = { ...people }; // Kit answers and gets a new frame
  await actors.ready(who, true);
  assert.equal(actors.people[c.id].look.bag, undefined);
  await actors.ready(who);
  assert.deepEqual(seen, ['tool', undefined, 'tool']);
  assert.deepEqual(actors.people[c.id].look, c.look);
  actors.dispose();
});

function lunch() {
  const room = kitchen({ soup: true }), table = new Vector3(...room.anchors['kitchen.table']);
  const set = new Theatre({}).set, actors = new Actors(set, makeFigure, new Pulse(), () => table);
  const diners = ['kit', 'jo', 'hollis', 'dell'].map((who, i) => {
    const c = principal(castId(who))!, mark = 'kitchen.seat' + i, seat = room.marks[mark];
    const look = c.look.bag === 'tool' ? { ...c.look, bag: undefined } : c.look;
    const f = makeFigure({ look, age: c.age + 1, pron: c.pron, seed: Math.imul(c.id, 2654435761) >>> 0 });
    const at = new Vector3(...seat.at), bowl = new Vector3(at.x, at.y + .829, table.z + (i % 2 ? .244 : -.235));
    const toward = room.marks[i % 2 ? 'kitchen.head' : 'kitchen.seat' + (i + 1)];
    f.place(at, seat.face, 'sit', seat.h);
    f.gaze(new Vector3(...toward.at).add(new Vector3(0, 1.2, 0)));
    actors.cast.set(c.id, { pid: c.id, fig: f, stance: 'sit', body: set.land, mark,
      loop: null, gaze: null, busy: null, trip: 0, bound: null, fade: 0 });
    actors.act(c.id, 'eat', undefined, true);
    const bread = f.root.getObjectByName('supper'), edge = bread?.getObjectByName('bread.bite');
    assert.ok(bread && edge, who + ' has nothing to eat');
    return { who, c, f, bowl, edge, bread };
  });
  return { set, room, actors, table, diners };
}

test('Gus can see both far shirts past the raised hands and bread of his neighbours', () => {
  const { set, room, actors, table, diners } = lunch(), chair = room.marks['kitchen.head'];
  const cam = new PerspectiveCamera(58, 390 / 844, .03, 600), eye = new Eye(cam, set);
  set.now.place = 'kitchen';
  eye.build.torso = principal(castId('gus'))!.look.h * .45;
  eye.settle({ ...chair, body: set.land, stand: true, at: new Vector3(...chair.at) }, 'sit', table);
  cam.updateMatrixWorld();
  // Compare in CSS pixels. A close wrist can be metres from the intended
  // person in the room and still sit right over the tip of their pointer.
  const project = (p: Vector3) => {
    p.project(cam);
    return p.set(p.x * 195, p.y * 422, 0);
  };
  const t = new Triangle(), nearest = new Vector3(), target = new Vector3();
  for (const [i, { who, f, bread }] of diners.slice(0, 2).entries()) {
    const far = diners[i + 2], skin = new Skin(f), g = f.mesh.geometry;
    const points = Array.from({ length: g.getAttribute('position').count }, () => new Vector3());
    const food: { mesh: Mesh; vertices: Vector3[] }[] = [];
    bread.traverse(o => {
      if (o instanceof Mesh) food.push({ mesh: o,
        vertices: Array.from({ length: o.geometry.getAttribute('position').count }, () => new Vector3()) });
    });
    assert.ok(food.length);
    let gap = Infinity;
    const measure = (a: Vector3, b: Vector3, c: Vector3) => {
      t.set(a, b, c).closestPointToPoint(target, nearest);
      gap = Math.min(gap, nearest.distanceToSquared(target));
    };
    for (let step = 0; step < 540; ++step) {
      for (const person of [f, far.f]) {
        if (step) person.update(1 / 30);
        person.root.updateMatrixWorld(true);
      }
      project(far.f.point('chest', target));
      for (const j of skin.used) project(skin.at(j, points[j]));
      const ix = g.index!.array;
      for (let j = 0; j < f.triangles * 3; j += 3) measure(points[ix[j]], points[ix[j + 1]], points[ix[j + 2]]);
      for (const { mesh, vertices } of food) {
        const pos = mesh.geometry.getAttribute('position'), index = mesh.geometry.index;
        for (let j = 0; j < pos.count; ++j) project(vertices[j].fromBufferAttribute(pos, j).applyMatrix4(mesh.matrixWorld));
        const p = (j: number) => vertices[index ? index.getX(j) : j];
        for (let j = 0; j < (index?.count ?? pos.count); j += 3) measure(p(j), p(j + 1), p(j + 2));
      }
    }
    // The tip stops a few pixels short of the centre of a shirt.
    assert.ok(gap > 8 ** 2, who + ' came within ' + Math.sqrt(gap) + ' px of ' + far.who);
  }
  actors.dispose();
});

test('four diners keep their arms above the oilcloth, out of the soup and the torn edge at their lips', () => {
  const { table, actors, diners } = lunch();
  const tip = new Vector3(), center = new Vector3(), moving = new Float64Array(3), vertex = new Vector3();
  const first = new Set<number>();
  for (const { who, c, f, bowl, edge, bread } of diners) {
    const skin = new Skin(f), lips = lipLine(f);
    const hands = (['L', 'R'] as const).map(s => {
      const a = armAt(s);
      return skin.of([...Object.values(bones(s)).flat(), a + ARM.elb, a + ARM.fore, a + ARM.twi]);
    });
    let low = Infinity, inside = 0, wet = 0, touching = 0, mouthfuls = 0, close = false, fingers = Infinity;
    for (let step = 0; step < 540; step++) {
      if (step) f.update(1 / 30);
      f.root.updateMatrixWorld(true);
      f.puppet.on(B.head, 0, 0, lips.y, lips.z, moving);
      f.root.localToWorld(center.fromArray(moving));
      const distance = edge.getWorldPosition(tip).distanceTo(center), bite = distance < .009;
      if (bite) {
        touching++;
        if (!close) {
          mouthfuls++;
          if (mouthfuls === 1) first.add(step);
          const { gap, deep } = measure(f, 'R', bread);
          assert.ok(gap.thumb < .003 && gap.index < .003 && deep < .002, who + ' lost their grip');
        }
      }
      close = bite;
      for (const hand of hands) for (const index of hand) {
        skin.at(index, vertex);
        if (bite) fingers = Math.min(fingers, vertex.distanceToSquared(center));
        if (Math.abs(vertex.z - table.z) > .410) continue;
        const dy = vertex.y - table.y;
        if (dy < -.047) continue;
        low = Math.min(low, dy);
        if (dy < -.002) inside++;
        if (vertex.y > bowl.y - .073 && vertex.y < bowl.y &&
            (vertex.x - bowl.x) ** 2 + (vertex.z - bowl.z) ** 2 < .107 ** 2) wet++;
      }
    }
    assert.equal(inside, 0, who + ' went through the table');
    assert.equal(wet, 0, who + ' brushed the soup');
    assert.ok(low < .005, who + ' never touched the cloth');
    assert.ok(Math.sqrt(fingers) > .010, who + ' got fingers in the way of the bread');
    assert.ok(mouthfuls >= 2 && touching > 22 && touching < 100, who + ' took ' + mouthfuls + ' bites in ' + touching + ' frames');
    actors.act(c.id, 'idle');
    assert.equal(f.root.getObjectByName('supper'), undefined);
  }
  actors.dispose();
  assert.equal(first.size, 4, 'everybody ate in unison');
});

test('a reply interrupts a bite, a change of clothes keeps it in hand and explicit props take priority', () => {
  const room = kitchen({ soup: true }), mark = 'kitchen.seat0', seat = room.marks[mark];
  const set = new Theatre({}).set, actors = new Actors(set, makeFigure, new Pulse(), () => new Vector3());
  const c = principal(castId('kit'))!, opt = { look: c.look, age: c.age + 1, pron: c.pron, seed: Math.imul(c.id, 2654435761) >>> 0 };
  const f = makeFigure(opt), at = new Vector3(...seat.at);
  f.place(at, seat.face, 'sit', seat.h);
  actors.cast.set(c.id, { pid: c.id, fig: f, stance: 'sit', body: set.land, mark,
    loop: null, gaze: null, busy: null, trip: 0, bound: null, fade: 0 });
  actors.act(c.id, 'eat', undefined, true);
  const food = f.root.getObjectByName('supper')!, edge = food.getObjectByName('bread.bite')!, tip = new Vector3();
  for (let i = 0; i < 360 && edge.getWorldPosition(tip).y < at.y + 1.15; i++) f.update(1 / 30);
  assert.ok(tip.y > at.y + 1.15);
  const now = makeFigure(opt);
  assert.ok(now.resume?.(f));
  f.dispose();
  assert.equal(now.root.getObjectByName('supper'), food);
  assert.ok(tip.distanceTo(edge.getWorldPosition(new Vector3())) < .005);
  now.speak(2.4, .6, 'I’d want the ride home written down.');
  for (let i = 0; i < 72; i++) {
    now.update(1 / 30);
    if (i >= 18) assert.ok(edge.getWorldPosition(tip).y < at.y + 1.03, 'mouth covered during the answer');
  }
  const sandwich = prop('sandwich');
  now.hold('R', sandwich);
  assert.equal(now.root.getObjectByName('supper'), undefined);
  now.act('idle');
  assert.ok(sandwich.parent);
  actors.cast.get(c.id)!.fig = now;
  actors.act(c.id, 'eat', undefined, true);
  assert.equal(now.root.getObjectByName('supper'), undefined);
  now.hold('R', null);
  actors.cast.get(c.id)!.mark = 'square.bench';
  actors.act(c.id, 'eat', undefined, true);
  assert.equal(now.root.getObjectByName('supper'), undefined);
  now.dispose();
});

test('the band keeps both footprints through the count, a whole phrase, and the return to rest', () => {
  const set = spit({ height: 1, concert: true }), at = new Vector3();
  const drum = new Vector3(...set.anchors['spit.drum']), stool = new Vector3(...set.marks['spit.drummer'].at);
  const room = new Theatre({}).set, cam = new PerspectiveCamera(58, 390 / 844, .03, 600);
  new Eye(cam, room).settle({ ...set.marks['spit.drummer'], body: room.land, stand: true, at: stool.clone() },
    'sit', new Vector3(...set.anchors['spit.band']));
  cam.updateMatrixWorld();
  let bixRight = -Infinity, osricLeft = Infinity;
  const eyes = (where: string, h: number) => new Vector3(...set.marks['spit.' + where].at).add(new Vector3(0, h, 0));
  for (const [who, mark, act, instrument, gaze] of [
    ['cass', 'c', 'brushes', 'case', eyes('mike', 1.6)],
    ['osric', 'o', 'tuba', 'tuba', drum],
    ['bix', 'b', 'clarinet', 'clarinet', eyes('c', 1.2)],
    ['june', 'mike', 'sing', null, stool.add(new Vector3(0, 1.3, 0))],
  ] as const) {
    const c = principal(castId(who))!, m = set.marks['spit.' + mark], rest = `${act}Rest` as const;
    const f = makeFigure({ look: { ...c.look, feet: 'barefoot', feetC: c.look.skin, bag: undefined }, age: c.age + 15,
      seed: Math.imul(c.id, 2654435761) >>> 0, pron: c.pron });
    f.place(new Vector3(...m.at), m.face, m.pose, m.h);
    const thing = instrument && prop(instrument, 'played');
    if (thing) f.hold('R', thing);
    const lips = instrument === 'tuba' || instrument === 'clarinet' ? lipLine(f) : null;
    const moving = new Float64Array(3), center = new Vector3();
    if (instrument === 'case') { f.hold('L', prop('brush')); f.hold('R', prop('brush')); }
    f.gaze(gaze); f.act(rest, { loop: true });
    for (let i = 0; i < 90; i++) f.update(1 / 30);
    f.root.updateMatrixWorld(true);
    const skin = new Skin(f);
    const feet = [[B.footL, B.toeL], [B.footR, B.toeR]].map(bones => skin.of(bones).map(i => ({
      i, start: skin.at(i, new Vector3()), drift: 0,
    })));
    const hand = f.point('handR'), speed = new Vector3(), was = new Vector3();
    let tap = 0, wave = 0;
    for (let frame = 0; frame < 420; frame++) {
      if (!frame || frame === 360) f.act(frame ? rest : act, { loop: true });
      f.update(1 / 30); f.root.updateMatrixWorld(true);
      if (lips && thing && frame >= 30 && frame < 360) {
        f.puppet.on(B.head, 0, 0, lips.y, lips.z, moving);
        f.root.localToWorld(center.fromArray(moving));
        const off = thing.getWorldPosition(at).distanceTo(center);
        assert.ok(off < .004, who + ' mouthpiece off the lip line at ' + frame + ', ' + mm(off));
      }
      for (const foot of feet) {
        let low = Infinity;
        for (const v of foot) {
          skin.at(v.i, at);
          low = Math.min(low, at.y - m.at[1]);
          tap = Math.max(tap, Math.abs(at.y - v.start.y));
          v.drift = Math.max(v.drift, v.start.distanceTo(at));
          // In portrait, the reed player's left foot used to read as
          // if it were planted on top of the seated player's toes.
          if (who === 'bix') bixRight = Math.max(bixRight, at.project(cam).x);
          if (who === 'osric') osricLeft = Math.min(osricLeft, at.project(cam).x);
        }
        assert.ok(Math.abs(low) < .004, who + ' sole above the mark at ' + frame + ', ' + mm(low));
      }
      if (act === 'sing') {
        // At the end of her first line the opening gesture used to snap
        // back out just as June had started bringing her hand in.
        speed.subVectors(f.point('handR', at), hand);
        wave = Math.max(wave, at.y - m.at[1]);
        assert.ok(speed.distanceTo(was) < .012, 'June’s hand reversed abruptly at ' + frame);
        hand.copy(at); was.copy(speed);
      }
    }
    for (const foot of feet) assert.ok(foot.some(v => v.start.y < m.at[1] + .004 && v.drift < .005),
      who + ' has no point of contact that stays on the ground');
    assert.ok(tap > .008, who + ' stopped keeping time');
    if (act === 'sing') assert.ok(wave > 1, 'June stopped opening her hand to the room');
    f.dispose();
  }
  const pixels = (osricLeft - bixRight) * 390 / 2;
  assert.ok(Number.isFinite(pixels) && pixels > 2, 'gap between Bix and Osric’s feet ' + pixels + 'px');
});

test('answering the call while Osric’s bare feet are being made keeps his place in the song', async () => {
  const set = new Theatre({}).set, pos = spit({ height: 1, concert: true }).marks['spit.o'];
  const at = new Vector3(...pos.at), c = principal(castId('osric'))!, changed: string[] = [];
  set.where = () => ({ ...pos, at, body: set.land, stand: true });
  let ready!: () => void;
  const wait = new Promise<void>(r => { ready = r; });
  const actors = new Actors(set, o => { changed.push(o.look.feet); return makeFigure(o); },
    new Pulse(), () => at, async () => { await wait; return null; });
  const people = { [c.id]: { ...c, age: c.age + 15, seed: Math.imul(c.id, 2654435761) >>> 0 } };
  actors.people = { ...people };
  const a = actors.put(c.id, 'spit.o', { act: 'tubaRest', stance: 'sit' }), horn = prop('tuba', 'played');
  a.fig.hold('R', horn);
  for (let i = 0; i < 60; i++) a.fig.update(1 / 30);
  const barefoot = () => actors.wear(c.id, 'bare' + c.id, l => ({ ...l, feet: 'barefoot', feetC: l.skin, bag: undefined }));
  const bare = barefoot();
  // Each new frame repeats the same canonical person, in their street
  // clothes. The previous outfit request is still waiting on the shop.
  actors.people = { ...actors.people, ...people };
  actors.act(c.id, 'tuba', undefined, true);
  for (let i = 0; i < 9; i++) a.fig.update(1 / 30);
  const { actT, beats, play } = (a.fig as Person).puppet;
  const rim = horn.getObjectByName('tuba.bell')!, atRim = rim.getWorldPosition(new Vector3());
  const eyes = a.fig.point('eyes'), hand = a.fig.point('handR');
  ready();
  assert.ok(await bare, 'the clothing delivery was discarded');
  a.fig.hold('R', horn); // As Things.reseat does after a successful delivery.
  assert.deepEqual(changed, [c.look.feet, 'barefoot']);
  const p = (a.fig as Person).puppet;
  assert.equal(p.actName, 'tuba');
  assert.equal(p.actT, actT);
  assert.equal(p.beats, beats);
  assert.ok(play && play.up > 0 && play.up < 1, 'still lifting the horn');
  assert.equal(p.play?.up, play.up);
  const jump = rim.getWorldPosition(new Vector3()).distanceTo(atRim);
  assert.ok(jump < .025, 'bell travelled ' + mm(jump) + ' in the change of shoes');
  assert.ok(eyes.distanceTo(a.fig.point('eyes')) < .015, 'his head jumped');
  assert.ok(hand.distanceTo(a.fig.point('handR')) < .02, 'his hand jumped');

  // A different outfit, unlike a new frame, does supersede a request.
  const missed = actors.wear(c.id, 'bare' + c.id, null), corrected = barefoot();
  actors.people = { ...actors.people, ...people };
  assert.equal(await missed, false);
  assert.ok(await corrected);
  assert.deepEqual(changed, [c.look.feet, 'barefoot', 'barefoot']);
  actors.dispose();
});

// Four views from Kit's eye at the instant of release. The open hand
// is nearer at Tolly, lower at the seated helmsman. Ray test the final
// skinned sleeve and fingers against the whole fall, including halfway.
test('Kit turns the brass face toward us and leaves a clear drop to the other palm', async () => {
  const who = principal(KIT)!, stage = new Group(), hands = makeHands(), token = prop('token', 'palm');
  hands.dress(who.look, who.age, Math.imul(who.id, 2654435761) >>> 0);
  const lens = new PerspectiveCamera(58, 16 / 9, .03, 600);
  hands.camera = lens;
  stage.add(hands.root, lens);
  const mesh = hands.arm('R').mesh, triangles = mesh.geometry.index!.array;
  const skin = new Skin({ mesh, root: mesh, triangles: triangles.length / 3 });
  const vertices = Array.from({ length: mesh.geometry.getAttribute('position').count }, () => new Vector3());
  const item = new Vector3(), hit = new Vector3(), ray = new Ray();
  const routes = [
    [-.645, -.52, -.427, -.834, -.379, -.400],
    [-.595, -.50,  .347, -.841, -.344,  .418],
    [-.538, -.57,  .366, -.780, -.512,  .360],
    [ .375, -.494, .292,  .742, -.433,  .511],
  ];
  for (const [x, y, z, fx, fy, fz] of routes) {
    const palm = new Vector3(x, y, z), pulse = new Pulse();
    lens.lookAt(fx, fy, fz);
    stage.updateMatrixWorld(true);
    const tick = () => { hands.update(1 / 30); stage.updateMatrixWorld(true); hands.tie(); };
    hands.hold('R', token, { near: true, tilt: [.5, 0, 0] });
    for (let i = 0; i < 45; i++) tick();
    let followed = false;
    const other = { body: { group: stage }, fig: { offeredHand: 'R', point: () => palm.clone() } };
    const player = Object.assign(Object.create(Performer.prototype), { c: {
      hands, pulse, actors: { cast: new Map([[8, other]]), glance(pid: number, what: string, delay: number, duration: number) {
        assert.equal(pid, 8);
        assert.equal(what, 'token');
        assert.ok(delay >= 0 && delay < .3 && delay + duration > .8);
        followed = true;
      } }, eye: { at: lens.position, attend() {} },
      things: { mine: { R: 'token' }, carrier: () => 'me', get: () => token, point: (_id: string, out: Vector3) => token.getWorldPosition(out) },
    } });
    const transfer = player.passFare('p:8');
    assert.ok(followed, 'Jo missed the handover');
    for (let i = 0; i < 22; i++) { tick(); pulse.tick(1 / 30); await Promise.resolve(); }
    const release = (await transfer).pose;
    const coin = new Vector3().setFromMatrixPosition(release);
    assert.ok(player.point('token').distanceTo(coin) < .0001, 'the target moved off the token');
    const face = new Vector3(0, 0, 1).transformDirection(release);
    const facing = face.dot(coin.clone().normalize().negate());
    assert.ok(facing > .30, 'fare is edge-on at ' + facing);
    assert.ok(face.y < -.15, 'coin is falling through the palm');
    assert.ok(coin.distanceTo(palm) < .07);
    for (const i of skin.used) skin.at(i, vertices[i]);
    for (const fraction of [0, .25, .5, .75, 1]) {
      item.lerpVectors(coin, palm, fraction);
      ray.direction.copy(item).normalize();
      for (let j = 0; j < triangles.length; j += 3) {
        const a = vertices[triangles[j]], b = vertices[triangles[j + 1]], c = vertices[triangles[j + 2]];
        if (ray.intersectTriangle(a, b, c, false, hit)) assert.ok(hit.length() > item.length(), 'a hand across the fare at ' + fraction);
      }
    }
    void hands.leave('R', .4);
    hands.hold('R', null);
    for (let i = 0; i < 24; i++) tick();
  }
  hands.dispose();
});
