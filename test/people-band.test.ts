// A band. Whatever is being played is at the mouth, in the lap and in both
// hands, all the way round, on any seat they are likely to be given.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Matrix4, Mesh, Object3D, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from 'three';
import { Eye } from '../src/play/eye.ts';
import { spit } from '../src/render/pieces/rise/river.ts';
import { Theatre } from './theatre.ts';
import { principal } from '../src/core/cast.ts';
import { TIME } from '../src/render/people/band.ts';
import { ARM, armAt, B, knuckleAt } from '../src/render/people/bones.ts';
import { makeFigure } from '../src/render/people/figure.ts';
import { PROPS } from '../src/render/props/index.ts';
import { RIGS } from '../src/render/props/rigs.ts';
import { staged } from '../src/render/props/staged.ts';

type V = [number, number, number];
const CLOSE = 0.015, tris = (n: string, o = {}) => PROPS[n](o).index.length / 3;
const prop = (id: string, opt = {}) => { const m = PROPS[id](opt), g = new Group(), geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(m.position, 3)); geo.setIndex(new BufferAttribute(m.index, 1)); g.add(new Mesh(geo)); for (const [k, v] of Object.entries(m.anchors)) { const o = new Object3D(); o.name = k; o.position.set(...(v as V)); g.add(o); } return g; };
/** From a point to a triangle. */
const A = new Vector3(), E = new Vector3(), F = new Vector3(), Q = new Vector3();
function off(p: Vector3, t: Vector3[], i: number): number {
  A.copy(t[i]); E.subVectors(t[i + 1], A); F.subVectors(t[i + 2], A); Q.subVectors(p, A); const a = E.dot(E), b = E.dot(F), c = F.dot(F), d = E.dot(Q), e = F.dot(Q), n = a * c - b * b; let s = n > 1e-16 ? (c * d - b * e) / n : 0, w = n > 1e-16 ? (a * e - b * d) / n : 0;
  if (s >= 0 && w >= 0 && s + w <= 1) return Q.addScaledVector(E, -s).addScaledVector(F, -w).length();
  let best = 9; const at = (x: number, y: number) => { best = Math.min(best, Q.subVectors(p, A).addScaledVector(E, -x).addScaledVector(F, -y).length()); }, lim = (x: number) => Math.min(1, Math.max(0, x)); at(lim(d / (a || 1)), 0); at(0, lim(e / (c || 1))); s = lim((c - b - e + d) / (a - 2 * b + c || 1)); w = 1 - s; at(s, w); return best;
}

/** Somebody with it, and how far from them it is. */
class Player {
  readonly fig; readonly thing: Group; readonly parts: Record<string, number[]> = {}; private lump; private scene = new Group();
  constructor(id: number, age: number, piece: string, act: string, seat: number) {
    const f = this.fig = makeFigure({ look: { ...principal(id)!.look, feet: 'barefoot' }, age, seed: id }); this.scene.add(f.root); f.place(new Vector3(), 0, seat ? 'sit' : 'stand', seat); if (piece === 'casePlayed') { f.hold('L', prop('brush')); f.hold('R', prop('brush')); } f.hold('R', this.thing = prop(piece)); f.act(act as never, { loop: true });
    const l = this.lump = (f as unknown as { made: { lump: { position: Float32Array; skinIndex: Uint8Array; skinWeight: Uint8Array; index: Uint32Array; runs: [number, number][] } } }).made!.lump, p = f.puppet, q = p.body.S / 1000, seen = new Set<number>(), [from, count] = l.runs[0], put = (k: string, v: number) => (this.parts[k] ??= []).push(v);
    for (let e = from; e < from + count; e++) { const v = l.index[e]; if (seen.has(v)) continue; seen.add(v); let t = 0, w = 0; for (let j = 0; j < 4; j++) if (l.skinWeight[v * 4 + j] > w) { w = l.skinWeight[v * 4 + j]; t = l.skinIndex[v * 4 + j]; } for (const s of ['L', 'R'] as const) { const a = armAt(s), k = knuckleAt(s); if (t === a + ARM.th2 || t === k) put(s + 'thumb', v); if (t === a + ARM.in2 || t === k + 1) put(s + 'fore', v); for (const [n, i] of [['middle', 3], ['ring', 6], ['little', 9]] as const) if (t === k + i || t === k + i + 1) put(s + n, v); } if ((t === B.head || t === B.jaw || t === B.lipU) && Math.abs(l.position[v * 3]) < 0.02 && Math.abs(l.position[v * 3 + 1] - p.eye[1] - p.looks.muY * q) < 0.014 && l.position[v * 3 + 2] > p.body.headZ / 1000 + p.looks.muZ * q - 0.014) put('lips', v); }
  }
  private spot(v: number, out: Vector3): Vector3 { const M = this.fig.puppet.rig.M, { position: p, skinIndex: x, skinWeight: w } = this.lump; out.set(0, 0, 0); for (let j = 0; j < 4; j++) { const k = w[v * 4 + j] / 255, m = x[v * 4 + j] * 16; if (k) { out.x += k * (M[m] * p[v * 3] + M[m + 4] * p[v * 3 + 1] + M[m + 8] * p[v * 3 + 2] + M[m + 12]); out.y += k * (M[m + 1] * p[v * 3] + M[m + 5] * p[v * 3 + 1] + M[m + 9] * p[v * 3 + 2] + M[m + 13]); out.z += k * (M[m + 2] * p[v * 3] + M[m + 6] * p[v * 3 + 1] + M[m + 10] * p[v * 3 + 2] + M[m + 14]); } } return out; }
  /** Every part of them that has to do with it, meters. */
  gaps(): Record<string, number> {
    this.scene.updateMatrixWorld(true); const inv = new Matrix4().copy(this.fig.root.matrixWorld).invert(), me = this.thing.children[0] as Mesh, g = me.geometry, P = g.getAttribute('position'), ix = g.index!, t = Array.from({ length: ix.count }, (_, i) => new Vector3().fromBufferAttribute(P, ix.getX(i)).applyMatrix4(me.matrixWorld).applyMatrix4(inv)), p = new Vector3();
    return Object.fromEntries(Object.entries(this.parts).map(([k, l]) => { let best = 9; for (const v of l) { this.spot(v, p); for (let i = 0; i < t.length; i += 3) if (Math.abs(t[i].x - p.x) < 0.09 && Math.abs(t[i].y - p.y) < 0.09) best = Math.min(best, off(p, t, i)); } return [k, best]; }));
  }
}
const ROUND = 16 * TIME.beat;
test('the bell fits the portrait and stays clear of Osric’s eyes while he listens for the reply', () => {
  const bar = spit({ height: 1, concert: true }), set = new Theatre({}).set;
  const stool = bar.marks['spit.drummer'], seat = bar.marks['spit.o'], cam = new PerspectiveCamera(58, 390 / 844, .03, 600);
  new Eye(cam, set).settle({ ...stool, body: set.land, stand: true, at: new Vector3(...stool.at) }, 'sit', new Vector3(...bar.anchors['spit.band']));
  cam.updateMatrixWorld();
  const p = new Player(22, 32, 'tubaPlayed', 'tubaRest', seat.h), brass = p.thing.children[0] as Mesh, ray = new Raycaster();
  const f = p.fig, mesh = brass.geometry.getAttribute('position');
  for (const material of [brass.material].flat()) material.side = DoubleSide;
  f.place(new Vector3(...seat.at), seat.face, 'sit', seat.h);
  f.act('tubaRest', { loop: true });
  f.gaze(new Vector3(...bar.anchors['spit.drum']));
  let edge = -Infinity, obscured = 0;
  const v = new Vector3();
  for (let i = 0; i < 330; i++) {
    f.update(1 / 30);
    if (i < 30 || i % 4) continue;
    f.root.updateMatrixWorld(true);
    for (const x of [-.045, 0, .045]) {
      const d = f.point('eyes'); d.x += x; d.sub(cam.position);
      ray.far = d.length(); ray.set(cam.position, d.normalize());
      if (ray.intersectObject(brass).length) obscured++;
    }
    for (let j = 0; j < mesh.count; j++) {
      v.fromBufferAttribute(mesh, j).applyMatrix4(brass.matrixWorld).project(cam);
      edge = Math.max(edge, v.x);
    }
  }
  assert.equal(obscured, 0, 'the bell is between Dell and Osric’s face');
  assert.ok(edge < 1 && edge > .5, `outermost point of the brass at ${edge}`);
});

test('Osric supports the bell through a turn, a change of detail and lifting it to his lips', () => {
  const bar = spit({ height: 1, concert: true }), seat = bar.marks['spit.o'], c = principal(22)!;
  const f = makeFigure({ look: { ...c.look, feet: 'barefoot' }, age: c.age + 15,
    pron: c.pron, seed: Math.imul(c.id, 2654435761) >>> 0 });
  f.place(new Vector3(...seat.at), seat.face, seat.pose, seat.h);
  let brass = prop('tubaPlayed');
  f.hold('R', brass);
  const at = new Vector3(), rim = () => brass.getObjectByName('tuba.bell')!.getWorldPosition(at);
  const last = new Vector3(), l = new Vector3(), r = new Vector3();
  let frames = 0;
  for (const [look, act, seconds] of [
    ['drum', 'tubaRest', 12], ['west', 'tubaRest', 12], ['drum', 'tubaRest', 8],
    ['drum', 'tuba', 12], ['drum', 'tubaRest', 3],
  ] as const) {
    f.act(act, { loop: true });
    f.gaze(new Vector3(...bar.anchors['spit.' + look]));
    for (let i = 0; i < seconds * 30; i++, frames++) {
      // The new mesh may arrive between pose updates. Its very first draw
      // needs to inherit the transform of the previous one.
      if (act === 'tuba' && [35, 80, 150, 195].includes(i)) {
        brass = prop('tubaPlayed', i === 80 ? { far: 1 } : i === 195 ? {} : { mid: 1 });
        f.hold('R', brass);
        assert.ok(rim().distanceTo(last) < 1e-6, 'instrument jumped during replacement');
      }
      f.update(1 / 30); f.root.updateMatrixWorld(true);
      if (frames) {
        const label = look + ' at ' + frames;
        assert.ok(rim().distanceTo(last) < .020, label + ' bell');
        assert.ok(f.point('handL').distanceTo(l) < .020 && f.point('handR').distanceTo(r) < .020, label + ' grip');
        for (const d of f.puppet.play!.gaps) assert.ok(Math.abs(d) < CLOSE, label + ' lap, mm ' + d * 1000);
      }
      last.copy(rim()); f.point('handL', l); f.point('handR', r);
    }
  }
  f.dispose();
});
/** Two seconds to get hold of it, and then once round, looking at every frame and hard at every fifteenth. */
function round(p: Player, look: (n: number) => void) { for (let i = 0; i < 60; i++) p.fig.update(1 / 30); const o = p.fig.puppet.play!.o, was = o.slice(); let worst = 0; for (let n = 0; n < ROUND * 30; n++) { p.fig.update(1 / 30); worst = Math.max(worst, Math.hypot(o[0] - was[0], o[1] - was[1], o[2] - was[2])); was.set(o); if (n % 15 === 0) look(n); } assert.ok(worst < 0.03, `it jumps ${(worst * 100).toFixed(1)} cm in a frame`); }

for (const [who, id, age, piece, act, seats] of [['Osric', 22, 32, 'tubaPlayed', 'tuba', [0.4, 0.45, 0.5]], ['Bix', 38, 42, 'clarinet', 'clarinet', [0]]] as const) for (const seat of seats) for (const how of [act, act + 'Rest']) test(`${who}, ${how}${seat ? ', sitting at ' + seat : ''}: mouth, hands and lap are where it is`, () => {
  const p = new Player(id, age, piece, how, seat), rest = how !== act; round(p, n => {
    const g = p.gaps(), say = `at ${(n / 30).toFixed(1)} s: ` + Object.entries(g).map(([k, x]) => `${k} ${(x * 1000).toFixed(0)}`).join(', '); if (!rest) assert.ok(g.lips < CLOSE, say);
    for (const s of ['L', 'R']) { const f = ['fore', 'middle', 'ring', 'little'].map(k => g[s + k]).sort((a, b) => a - b); assert.ok(g[s + 'thumb'] < CLOSE && f[0] < CLOSE, say); assert.ok(f[2] < 0.026, 'a hand that is only near it. ' + say); }
    if (piece === 'tubaPlayed') for (const x of p.fig.puppet.play!.gaps) assert.ok(Math.abs(x) < CLOSE, `${(x * 1000).toFixed(0)} mm from a thigh`);
  });
});

for (const seat of [0.4, 0.5]) test(`Cass, sitting at ${seat}: the case is on both knees and the brushes are on the case`, () => {
  const p = new Player(20, 38, 'casePlayed', 'brushes', seat), hands = (p.fig as unknown as { hands: { node: Group }[] }).hands, at = new Vector3(), lid = new Vector3(), up = new Vector3(); let lifted = 0, inside = 0, wide = 0;
  round(p, () => {
    const t = p.fig.puppet.play!; for (const x of t.gaps) assert.ok(Math.abs(x) < CLOSE, `${(x * 1000).toFixed(0)} mm from a thigh`); p.gaps(); p.thing.getObjectByName('case.lid')!.getWorldPosition(lid); const q = new Quaternion(t.q[0], t.q[1], t.q[2], t.q[3]); up.set(0, 1, 0).applyQuaternion(q); const side = new Vector3(1, 0, 0).applyQuaternion(q);
    for (const s of [0, 1]) { hands[s].node.getObjectByName('brush.end')!.getWorldPosition(at).sub(lid); const h = at.dot(up), x = at.dot(side); assert.ok(h > -0.004, `a brush ${(h * 1000).toFixed(0)} mm into the lid`); if (!s) assert.ok(h < CLOSE, 'the left one stays down'); else { lifted = Math.max(lifted, h); if (h < 0.004) inside++; } wide = Math.max(wide, Math.abs(x)); }
  }); assert.ok(lifted > 0.03 && inside > 2, 'the right one comes up and goes down again'); assert.ok(wide < 0.2, 'and neither goes over the edge');
});

test('They keep time with the band, and the time can be changed', () => {
  const f = makeFigure({ look: principal(30)!.look, age: 40, seed: 30 }); f.place(new Vector3(), 0, 'stand'); f.act('sing' as never, { loop: true }); const a = f.puppet.beats; for (let i = 0; i < 300; i++) f.update(1 / 30); assert.ok(Math.abs(f.puppet.beats - a - 10 * 88 / 60) < 0.02); assert.ok(Math.abs(TIME.beat - 0.6818) < 1e-3);
  f.act('sing' as never, { loop: true, beat: 1 } as never); const b = f.puppet.beats; for (let i = 0; i < 90; i++) f.update(1 / 30); assert.ok(Math.abs(f.puppet.beats - b - 3) < 0.02, 'a beat a second when asked');
});

test('A tuba is a bag until somebody plays it, and a case is a case', () => {
  assert.equal(staged('tuba', 'p:22')!.piece, 'tubaCase'); assert.equal(staged('tuba', 'ferry.tuba')!.piece, 'tubaCase'); assert.equal(staged('case', 'p:20')!.piece, 'worksCase'); for (const [id, at, piece] of [['tuba', 'p:22', 'tubaPlayed'], ['clarinet', 'p:38', 'clarinet'], ['case', 'p:20', 'casePlayed']] as const) { assert.deepEqual(staged(id, at, 'played'), { piece, opt: {} }); assert.ok(piece in PROPS); } assert.equal(RIGS.casePlayed.parts.length, 2);
  for (const n of ['tubaPlayed', 'clarinet', 'casePlayed', 'brush']) { assert.ok(tris(n) <= 5000, n); assert.ok(tris(n, { mid: 1 }) <= 1500, n + ' from five meters'); assert.ok(tris(n, { far: 1 }) <= 600, n + ' from the bank'); }
});
