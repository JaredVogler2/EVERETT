// From one pair of eyes to the next, with nothing solid in between. Every way
// that the first evening can go is flown here, and every step along the thread.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { Desk } from '../src/content/bench.ts';
import { OUTCOMES } from '../src/content/goals.ts';
import { quickly } from '../src/core/game.ts';
import type { Beat, Handle, Stance, View } from '../src/core/scene.ts';
import { SEALED } from '../src/play/between.ts';
import { Eye } from '../src/play/eye.ts';
import { Feeler } from '../src/play/feeler.ts';
import { inward, outward } from '../src/play/ground.ts';
import { along, minuteAt, passage, waysOf, type Bystander, type End, type Passage, type Pose } from '../src/play/passage.ts';
import { combed } from '../src/render/kit.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { EVERY, straight } from './histories.ts';
import { Theatre } from './theatre.ts';
import { wander } from './wander.ts';

interface You { pid: number; place: string; mark: Handle; stance: Stance; t: number }
interface Leap { say: string; you: You; before: View; view: View; at: number }
type Cut = Extract<Beat, { b: 'cut' }>;
const FORE = new Set(['be', 'ride', 'set', 'thing', 'do', 'sky']), copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)), done = <T>(g: Generator<unknown, T>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
/** Every change of eyes in a view that has a way to be gone. */
function leaps(before: View | null, v: View, most: number, all: Map<string, Leap>): void {
  let you: You | null = before && { pid: before.stage.you.pid, place: before.stage.place, mark: before.stage.you.mark, stance: before.stage.you.stance, t: before.t };
  for (const [i, b] of v.beats.entries()) {
    if (b.b === 'cut') { if (before && you && (b.who !== you.pid || !b.who) && !v.pair && !b.title && !SEALED.has(you.place) && !SEALED.has(b.place) && Math.abs(b.t - you.t) <= most) { const say = `${you.place}/${you.mark} to ${b.place}/${b.mark}`; if (!all.has(say)) all.set(say, { say, you: { ...you }, before: copy(before), view: copy(v), at: i }); } you = { pid: b.who, place: b.place, mark: b.mark, stance: b.stance ?? 'stand', t: b.t }; }
    else if (b.b === 'me' && b.mark && you) you = { ...you, mark: b.mark, stance: b.stance ?? 'stand' }; else if (b.b === 'clock' && you) you = { ...you, t: b.t };
  }
}
/** The town as it stands in the moment of leaving, and both ends of the way. */
async function ready(l: Leap, stand = 1.55): Promise<{ th: Theatre; from: End; to: End; t0: number; t1: number; others: Bystander[]; feel: Feeler }> {
  const th = new Theatre(PIECES), set = th.set, x = l.view.beats[l.at] as Cut, zero = new Vector3(), build = { stand, torso: stand * .48 }, nobody = !l.you.pid && !x.who, spot = (h: Handle) => { const w = set.where(h), at = w.at.clone(); if (w.stand) at.y += w.pose === 'sit' ? w.h + .5 : 1.1; return at; };
  await th.watch({ ...l.before, acts: [] }); set.update(0, l.you.t, 0, zero, new Vector3(0, 0, 1)); const from = { ...Eye.would(set.where(l.you.mark), l.you.stance, build), nobody };
  for (let i = 0; i < l.view.beats.length; i++) { const b = l.view.beats[i]; if (i > l.at && !FORE.has(b.b)) break; await th.beat(b, l.view, i); }
  set.update(0, x.t, 0, zero, new Vector3(0, 0, 1)); const to = { ...Eye.would(set.where(x.mark), x.stance ?? 'stand', build, x.look && !x.look.startsWith('p:') ? spot(x.look) : undefined), nobody };
  const others = [...th.cast.values()].filter(c => c.pid !== l.you.pid && c.pid !== x.who).map(c => { const w = set.where(c.mark); return { body: w.body, at: inward(w.body.deck, w.at.x, w.at.y, w.at.z), high: c.stance === 'sit' || w.pose === 'sit' ? w.h + .85 : 1.72 }; }); return { th, from, to, t0: l.you.t, t1: x.t, others, feel: new Feeler(set) };
}
/** Go along it a sixtieth of a second at a time, the way the page does, and say what is wrong with it. */
function fly(name: string, th: Theatre, p: Passage, from: End, to: End, t1: number, feel: Feeler): string[] {
  const set = th.set, bad: string[] = [], pose: Pose = { at: new Vector3(), yaw: 0, pitch: 0, lens: 1, t: 0 }, was = new Vector3(), at = new Vector3(), move = new Vector3(), n = Math.ceil(p.seconds * 60), sees = new Vector3(), saw = new Vector3(), eyes = new Vector3(), no = (s: string) => { if (bad.length < 4) bad.push(`${name}: ${s}`); };
  // What is solid, with everything where it is at that minute.
  for (let i = 0; i < p.n; i++) { at.fromArray(p.at, i * 3); if (!i) feel.when(p.t[0]); else { const hit = feel.next(p.t[i]).hit(was, at); if (hit) no(`goes through ${hit.name} at ${(i / 60).toFixed(1)} s`); } was.copy(at); }
  // And then as it is seen, on boats that are never still.
  for (let i = 0; i <= n; i++) {
    const k = i / n, s = (k * p.seconds).toFixed(1); set.update(1 / 60, minuteAt(p, k), i / 60, was, saw.setLength(1)); along(p, set, k, pose); assert.ok(Number.isFinite(pose.at.x + pose.at.y + pose.at.z + pose.yaw + pose.pitch + pose.lens + pose.t), name); sees.set(Math.sin(pose.yaw) * Math.cos(pose.pitch), Math.sin(pose.pitch), Math.cos(pose.yaw) * Math.cos(pose.pitch));
    if (!i) { const d = pose.at.distanceTo(from.body.world(from.at, eyes)); if (d > .02) no(`begins ${d.toFixed(2)} m from the eyes`); }
    else { const step = at.copy(pose.at).sub(was); if (i > 1 && step.distanceTo(move) > .1 + move.length() * .12) no(`jerks at ${s} s, ${move.length().toFixed(2)} and then ${step.length().toFixed(2)} m`); move.copy(step); if (sees.angleTo(saw) * 60 > 2.4) no(`spins at ${s} s, ${Math.round(sees.angleTo(saw) * 60 * 57.3)}° a second`); if (pose.at.y < set.stage.water.level + .5) no(`is under water at ${s} s`); }
    was.copy(pose.at); saw.copy(sees);
  }
  const d = was.distanceTo(to.body.world(to.lying ? [to.at[0], to.at[1] + .6, to.at[2]] : to.at, eyes)); if (d > (to.lying ? .35 : .02)) no(`ends ${d.toFixed(2)} m from the eyes`); if (Math.abs(minuteAt(p, 1) - t1) > .35) no(`ends ${(minuteAt(p, 1) - t1).toFixed(2)} minutes late`); return bad;
}

// ---- who knows about the same minute as somebody else
const evening = new Map<string, Leap>(); for (const c of [['wait', 'give', 'hold'], ['sail', 'give', 'leave'], ['wait', 'keep', 'leave'], ['sail', 'keep', 'hold']]) for (let seed = 1; seed < 9; seed++) { let before: View | null = null; wander(seed, 'nell', (_, s) => s.includes('under'), { fixed: { 'nell/bell': c[0], 'kit/token': c[1], 'ruth/gate': c[2] }, check: v => { leaps(before, v, 12, evening); before = v; } }); }

test('a line finds the same wall that three finds', async () => {
  const l = [...evening.values()].find(l => l.view.scene === 'ruth')!, { th, feel } = await ready(l), set = th.set, meshes: Mesh[] = [], look = new MeshBasicMaterial({ side: DoubleSide }); feel.when(set.t);
  for (const b of Object.values(set.bodies)) for (const p of b.parts.values()) { if (!p.cut.index.length || p.entry.unless || b.deck.off || (p.entry.when && !p.entry.when(set.now)) || (p.entry.piece === 'hallPanes' && set.land.parts.has('hallInside'))) continue; const c = p.cut.slices ? p.cut : combed({ ...p.cut }), g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(c.position as Float32Array, 3)); g.setIndex(new BufferAttribute(Uint32Array.from(c.index).slice(0, c.near ?? c.leaf ?? c.clear ?? c.index.length), 1)); const m = new Mesh(g, look); p.mesh.updateWorldMatrix(true, false); m.matrixAutoUpdate = false; m.matrixWorld.copy(p.mesh.matrixWorld); m.name = p.entry.piece; meshes.push(m); }
  let r = 11, hits = 0, n = 0; const rand = () => (r = r * 48271 % 2147483647) / 2147483647, ray = new Raycaster(), bad: string[] = [];
  for (const [mark, wide] of [['bus.driver', 1.6], ['ferry.nell', 2.4], ['wren.bed', 2.6], ['shelter.a', 7], ['landing.kerb', 14]] as const) {
    const w = set.where(mark), mid = w.at.clone(); mid.y += 1.3; for (let i = 0; i < 70; i++) {
      const at = () => new Vector3(mid.x + (rand() - .5) * 2 * wide, mid.y + (rand() - .42) * wide, mid.z + (rand() - .5) * 2 * wide), a = at(), b = at(), d = a.distanceTo(b); ray.set(a, b.clone().sub(a).normalize()); ray.near = 0; ray.far = d; const one = feel.hit(a, b), two = ray.intersectObjects(meshes, false)[0]; n++; if (two) hits++;
      if (!one !== !two || (one && two && Math.abs(one.k * d - two.distance) > .002)) bad.push(`${mark} ${i}: ${one ? `${one.name} ${(one.k * d).toFixed(3)}` : 'nothing'}, and three says ${two ? `${two.object.name} ${two.distance.toFixed(3)}` : 'nothing'}`);
      const near = feel.gap(a, .3); if (near.d < .3) { const q = a.clone().add(new Vector3(rand() - .5, rand() - .5, rand() - .5).setLength(near.d * .96)); if (feel.hit(a, q)) bad.push(`${mark} ${i}: ${near.name} is nearer than ${near.d.toFixed(3)}`); }
    }
  }
  assert.deepEqual(bad, []); assert.ok(hits > n * .3 && hits < n, `${hits} of ${n} hit something`);
});

test('there is a way from every person to the next, wherever they had been looking, and nothing solid on it', { timeout: 300_000 }, async () => {
  const bad: string[] = [], how = new Set<string>(); assert.ok(evening.size >= 5, [...evening.keys()].join('; '));
  for (const l of evening.values()) for (const [stand, turn] of [[1.55, 0], [1.72, 2.1], [1.4, -2.1]]) {
    const { th, from, to, t0, t1, others, feel } = await ready(l, stand), name = `${l.say}${turn ? `, turned ${turn}` : ''}`, p = done(passage(th.set, feel, { from: { ...from, yaw: from.yaw + turn }, to, t0, t1, others })); if (!p) { bad.push(`${name}: no way`); continue; }
    how.add(p.how.replace(/[\d/+.-]+/g, '')); bad.push(...fly(name, th, p, { ...from, yaw: from.yaw + turn }, to, t1, feel)); if (p.seconds > 12.5) bad.push(`${name} takes ${p.seconds.toFixed(1)} s`); if (p.gap < .07) bad.push(`${name} comes within ${p.gap.toFixed(3)} m of something`); if (p.flaws.includes('somebody')) bad.push(`${name} goes through somebody`);
  }
  assert.deepEqual(bad, []); assert.ok(how.size > 2, `only ${[...how]}`);
});

test('a bus that is moving off can be left at any moment, and nobody who is on it is flown through', { timeout: 300_000 }, async () => {
  const l = [...evening.values()].find(l => l.view.scene === 'wren')!, bad: string[] = [], head = new Vector3(), at = new Vector3(); let on = 0;
  for (const late of [0, .06, .1, .126, .15, .2]) for (const turn of [0, -.7]) {
    const { th, from, to, t0, t1, others, feel } = await ready(l), set = th.set, name = `${(late * 60).toFixed(0)} s after she let the brake go${turn ? `, turned ${turn}` : ''}`; set.update(0, t0 + late, 0, at, new Vector3(0, 0, 1));
    const seats = Object.entries(l.before.stage.cast).filter(([pid, p]) => Number(pid) !== l.you.pid && !!p.mark && set.has(p.mark) && set.where(p.mark).body.id === 'bus').map(([, p]): Bystander => { const w = set.where(p.mark); return { body: w.body, at: inward(w.body.deck, w.at.x, w.at.y, w.at.z), high: w.h + .85 }; }); on = seats.length;
    const p = done(passage(set, feel, { from: { ...from, yaw: from.yaw + turn }, to, t0: t0 + late, t1, others: [...others, ...seats] })); if (!p) { bad.push(`${name}: no way`); continue; }
    let least = 9; for (let i = 0; i < p.n; i++) for (const o of seats) { head.set(...outward(set.berth(o.body, p.t[i]), o.at[0], o.at[1] + o.high - .12, o.at[2])); least = Math.min(least, head.distanceTo(at.fromArray(p.at, i * 3))); }
    if (least < .3) bad.push(`${name}: ${least.toFixed(2)} m from somebody's eyes`); bad.push(...fly(name, th, p, { ...from, yaw: from.yaw + turn }, to, t1, feel));
  }
  assert.ok(on >= 3, `${on} on the bus`); assert.deepEqual(bad, []);
});

test('at the table, every step along the thread has a way as well, and the same spot is no journey', { timeout: 300_000 }, async () => {
  const all = new Map<string, Leap>();
  for (const i of [3, 47, 86, 140]) { const g = straight(EVERY[i], i + 1); for (const q of OUTCOMES.filter(q => q.settled(g.world) && !q.quiet)) { const d = new Desk(g, { at: q.id }); let before = quickly(d.open()); const say = (a: string) => { const r = quickly(d.answer(a)); assert.ok(!('k' in r)); leaps(before, r, 400, all); before = r; }, can = () => d.view.acts.filter(a => !a.off).map(a => a.id); if (!can().includes('thread')) continue; say('thread'); for (let n = 0; n < 14 && can().includes('earlier'); n++) say('earlier'); } }
  const bad: string[] = [], long: number[] = [], pick = [...all.values()].filter((_, i) => i % Math.max(1, Math.floor(all.size / 16)) === 0); let same = 0; assert.ok(pick.length > 9, `${all.size} steps`);
  for (const l of pick) { const { th, from, to, t0, t1, others, feel } = await ready(l), p = done(passage(th.set, feel, { from, to, t0, t1, others })); if (!p) { const a = new Vector3(...outward(th.set.berth(from.body, t0), ...from.at)), b = new Vector3(...outward(th.set.berth(to.body, t1), ...to.at)); if (a.distanceTo(b) < 1.2) same++; else bad.push(`${l.say}: no way`); continue; } bad.push(...fly(l.say, th, p, from, to, t1, feel)); long.push(p.seconds); }
  long.sort((a, b) => a - b); assert.deepEqual(bad, []); assert.ok(long.length > 8 && long[long.length >> 1] < 7, `${same} on the spot, the others ${long.map(s => s.toFixed(1)).join(' ')} s`);
});

test('a window that is wound down is a way out, and one that is shut is only glass', async () => {
  const l = [...evening.values()].find(l => l.view.scene === 'wren')!, { th, feel, t0, t1 } = await ready(l), set = th.set, room = (b: 'bus' | 'land', name: string) => set.bodies[b].deck.zones.find(z => z.name === name)!, bus = done(waysOf(feel, set, set.bodies.bus, room('bus', 'bus'), t0)), bay = done(waysOf(feel, set, set.land, room('land', 'wrenRoom'), t1));
  assert.ok(bus.some(w => !w.glass && w.out[2] < -.9), 'her own window is open'); assert.ok(bus.some(w => w.glass && w.out[0] > .9), 'and the windscreen is not'); assert.ok(bay.some(w => !w.glass && w.out[0] < -.9), 'the bay beside the bed is open');
});
