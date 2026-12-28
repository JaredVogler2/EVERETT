// The people nobody wrote any lines for. They are real, they are really about at
// that minute, and the only thing they can do wrong is get in the way. This
// stands the town up with no picture of it, plays some of the story, puts bodies
// made of nothing in the square, and watches them every tick.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Frustum, Matrix4, Object3D, PerspectiveCamera, Sphere, Vector3 } from 'three';
import type { View } from '../src/core/scene.ts';
import { yearOf } from '../src/core/clock.ts';
import { PIECES, type Options } from '../src/render/pieces/index.ts';
import { look } from '../src/render/look.ts';
import type { Tier } from '../src/render/stage.ts';
import { CAP, Crowd, FAR, POSTS, ROOM, SHY, planFor, type Extra, type Post } from '../src/play/crowd.ts';
import { Actors } from '../src/play/actors.ts';
import { Host, type Frame } from '../src/play/host.ts';
import { Things } from '../src/play/things.ts';
import { Theatre } from './theatre.ts';

const RAD = Math.PI / 180, wait = () => new Promise<void>(r => { setImmediate(r); });

/** Enough of a person to be stood somewhere, walked about, and thrown away. */
class Nobody {
  readonly root = new Object3D(); readonly height = 1.72; near: boolean; gone = 0; faded = 0; groundAt?: (x: number, z: number, near: number) => number; private path: Vector3[] = []; private pace = 1.3;
  constructor(near: boolean) { this.near = near; }
  get walking() { return this.path.length > 0; }
  place(at: Vector3, face: number) { this.root.position.copy(at); this.path = []; this.turn(face); }
  turn(face: number) { this.root.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), face); }
  walk(path: Vector3[], gait = 'walk') { this.pace = gait === 'run' ? 3.4 : gait === 'stroll' ? 1 : 1.4; this.path = path.slice(1); let l = 0; for (let i = 1; i < path.length; i++) l += path[i].distanceTo(path[i - 1]); return l / this.pace; }
  update(dt: number) { let left = this.pace * dt; const p = this.root.position; while (left > 0 && this.path.length) { const d = this.path[0].distanceTo(p); if (d <= left) { p.copy(this.path.shift()!); left -= d; } else { p.lerp(this.path[0], left / d); left = 0; } } }
  point(_: string, out = new Vector3()) { return this.root.getWorldPosition(out).add(new Vector3(0, 1.6, 0)); }
  meals = 0;
  act(name: string, opt?: { supper?: Object3D }) {
    const old = this.root.getObjectByName('supper');
    if (old) old.removeFromParent();
    if (name === 'eat') {
      assert.ok(opt?.supper, 'empty hand at the table');
      assert.ok(opt.supper.getObjectByName('bread.bite'));
      this.root.add(opt.supper);
      this.meals++;
    }
    return 1;
  }
  ghost(k: number) { this.faded = k; } stop() { this.path = []; } dispose() { this.gone++; this.root.removeFromParent(); } stance() {} gaze() {} mood() {} sky() {} speak() {} reach() {} hold() {}
}

/** The client, as far as a crowd can tell. */
class House {
  readonly host = new Host(); readonly th = new Theatre(PIECES); readonly set = this.th.set; readonly camera = new PerspectiveCamera(58, 1.6, .05, 900); readonly stage; readonly crowd: Crowd; readonly made: Nobody[] = []; readonly asked = new Map<number, Set<string>>(); readonly faults: string[] = [];
  readonly cast = new Map<number, { fig: Nobody }>(); readonly eye = { at: new Vector3(), ahead: new Vector3(0, 0, 1) }; frame: Frame | null = null; quiet = false; most = 0; close = 0; private was = new Map<Extra, { at: Vector3; ghost: number }>(); private steps: number[] = [];
  readonly performer = { place: '', scene: '', you: 0, t: 0, playing: false, weather: 'fair', point: (n: string, out: Vector3) => { const p = /^p:(\d+)$/.exec(n), a = p && this.cast.get(Number(p[1])); if (a) return a.fig.point('eyes', out); const w = this.set.where(n); out.copy(w.at); if (w.stand) out.y += w.pose === 'sit' ? w.h + .5 : 1.1; return out; } };
  constructor(tier: Tier) {
    this.stage = { camera: this.camera, tier, water: { hide: [] as Object3D[] } }; const make = (o: { detail?: string }) => { const n = new Nobody(o.detail === 'near'); this.made.push(n); return n; };
    this.crowd = new Crowd({ stage: this.stage, set: this.set, eye: this.eye, actors: { cast: this.cast }, performer: this.performer, make, sculpt: null, frame: () => this.frame, still: () => this.quiet, who: (pid: number) => ({ look: {}, age: 30, seed: pid, pron: 'they' }),
      ask: async (spots: never, t: number, most: number) => { const r = await this.host.ask({ k: 'crowd', spots, t, most }); for (const [s, l] of Object.entries(r.at)) for (const x of l) { if (!this.asked.has(x.pid)) this.asked.set(x.pid, new Set()); this.asked.get(x.pid)!.add(s + ':' + x.doing); } return r; } } as never);
  }
  async begin(scene: string, until?: string, keep: Record<string, string> = {}) { let f = await this.host.ask({ k: 'start', seed: 1, scene }); for (let i = 0; until && i < 300 && !f.view.key.endsWith(until); i++) { const a = keep[f.view.key.replace(/^.*\//, '')]; f = await this.host.ask({ k: 'act', a: a && f.view.acts.some(x => x.id === a) ? a : await this.host.ask({ k: 'habit' }) }); } return f; }
  async next() { return this.host.ask({ k: 'act', a: await this.host.ask({ k: 'habit' }) }); }

  /** Put the curtain down, change everything, and put it up again. */
  async open(f: Frame) {
    const v = f.view, s = v.stage, p = this.performer; look.uFade.value = 1; this.frame = f; await this.set.scene(s.place, yearOf(v.t), Object.entries(s.sets) as [string, Options][]); await this.set.soon(s.place); for (const [id, r] of Object.entries(s.rides)) this.set.trips[id] = r; this.set.update(1, v.t, 0, this.eye.at, this.eye.ahead);
    Object.assign(p, { place: s.place, scene: v.scene, you: s.you.pid, t: v.t, weather: s.weather, playing: false }); this.people(v); this.stand(v); let up = false; void this.crowd.ready().then(() => { up = true; }); for (let i = 0; i < 90 && !up; i++) await this.tick(1 / 30); look.uFade.value = 0; this.crowd.settle(v);
  }
  private people(v: View) { this.cast.clear(); for (const [k, c] of Object.entries(v.stage.cast)) { const w = this.set.where(c.mark), fig = new Nobody(true); fig.place(w.at, w.face); this.cast.set(Number(k), { fig }); } }
  stand(v: View) {
    const y = v.stage.you, w = this.set.where(y.mark), e = this.eye; e.at.copy(w.at); e.at.y += y.stance === 'sit' || y.stance === 'drive' || w.pose === 'sit' ? w.h + .72 : y.stance === 'lie' ? .5 : 1.55; if (y.look) e.ahead.copy(this.performer.point(y.look, new Vector3())).sub(e.at).normalize(); else e.ahead.set(Math.sin(w.face), 0, Math.cos(w.face)); this.aim();
  }
  aim() { const c = this.camera; c.position.copy(this.eye.at); c.lookAt(this.eye.at.clone().add(this.eye.ahead)); c.updateMatrixWorld(true); }
  inView(p: Vector3, r = .7) { return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)).intersectsSphere(new Sphere(p.clone().setY(p.y + .9), r)); }
  shown() { return this.crowd.here.filter(e => e.fig && e.life !== 'wanted' && e.life !== 'made'); }
  private say(x: string) { const k = `${this.frame!.view.key}: ${x}`; if (!this.faults.includes(k)) this.faults.push(k); }
  /** Far off, they only move every third frame, and then by all the time that has gone by. */
  private get owed() { return this.steps.length < 3 ? 3 * Math.max(...this.steps) : this.steps[0] + this.steps[1] + this.steps[2]; }
  /** One frame, and then a hard look at who has come and who has gone. */
  async tick(dt: number) {
    this.steps = [dt, ...this.steps.slice(0, 2)]; const c = this.crowd, dark = look.uFade.value > .5; this.performer.t += dt / 60; c.update(dt); await wait(); const now = this.shown(); this.most = Math.max(this.most, now.length); this.close = Math.max(this.close, now.filter(e => e.near).length); const keep = () => { this.was = new Map(now.map(e => [e, { at: e.at.clone(), ghost: e.ghost }])); }; if (dark) { keep(); return; }
    for (const e of now) { const d = e.at.distanceTo(this.eye.at), old = this.was.get(e); if (!old && this.inView(e.at) && !(d > FAR - .5 && e.ghost > .8)) this.say(`${e.post?.id ?? e.life} comes out of nowhere, ${d.toFixed(1)} m off`); if (old && e.body.id === 'land' && old.at.distanceTo(e.at) > 3.5 * this.owed + .1 && this.inView(old.at) && this.inView(e.at)) this.say(`${e.post?.id ?? e.life} jumps ${old.at.distanceTo(e.at).toFixed(1)} m`); if (e.roam && d < 1.9) this.say(`${e.post?.id ?? e.life} brushes past you`); if (e.life === 'crossing') for (const o of now) if (o.life === 'crossing' && o.pid > e.pid && o.at.distanceTo(e.at) < .45) this.say(`${e.pid} and ${o.pid} walk through each other`); }
    for (const [e, old] of this.was) if (!now.includes(e) && this.inView(old.at) && !(old.ghost > .85 && old.at.distanceTo(this.eye.at) > FAR - 3)) this.say(`${e.post?.id ?? e.life} vanishes, ${old.at.distanceTo(this.eye.at).toFixed(1)} m off`);
    keep();
  }
  /** Is anybody where they should not be? */
  manners() {
    const v = this.frame!.view, c = this.crowd, eye = this.eye.at, now = this.shown(), here = now.filter(e => e.life === 'here' && !e.roam), pids = new Set<number>(); assert.ok(this.cast.size + now.filter(e => e.near).length <= 24 || !now.some(e => e.near), 'more faces than there is money for');
    const feet = Array.from(c.footfalls()), expected = [...this.cast.values(), ...now];
    assert.equal(feet.length, expected.length);
    assert.ok(feet.every((actor, i) => actor === expected[i]), 'a waiting body took a footprint from somebody on stage');
    if (now.filter(e => e.life !== 'fading' && e.life !== 'going').length > CAP[this.stage.tier].all) this.say(`${now.length} of them`);
    for (const e of now) { if (e.pid < 64 || this.cast.has(e.pid) || this.frame!.people[e.pid]) this.say(`${e.pid} has lines, or is nobody`); if (pids.has(e.pid)) this.say(`${e.pid} is in two places`); pids.add(e.pid); if (!this.asked.has(e.pid)) this.say(`${e.pid} was made up`); if (e.post?.as === 'work' && !c.here.some(o => o === e && (o.soul.doing === 'working' || v.stage.place === 'hall'))) this.say(`${e.pid} is at work and has not got a job here`); }
    for (const e of here) {
      const sat = e.post!.pose === 'sit', d = Math.hypot(e.at.x - eye.x, e.at.z - eye.z); if (d < (sat ? .9 : ROOM)) this.say(`${e.post!.id} is ${d.toFixed(2)} m from your face`);
      for (const [pid, a] of this.cast) { const p = a.fig.root.position, l = Math.hypot(p.x - e.at.x, p.z - e.at.z); if (l < (sat ? .45 : SHY - .1) && Math.abs(p.y - e.at.y) < 2) this.say(`${e.post!.id} is ${l.toFixed(2)} m from ${pid}`); }
      for (const a of v.acts) { if (!a.on || a.meta || a.on.startsWith('me') || !/^p:/.test(a.on) && !this.set.has(a.on)) continue; const to = this.performer.point(a.on, new Vector3()), dx = to.x - eye.x, dz = to.z - eye.z, l = Math.hypot(dx, dz); if (l < .6) continue; const u = ((e.at.x - eye.x) * dx + (e.at.z - eye.z) * dz) / l / l; if (u < .02 || u > 1 - .4 / l) continue; const off = Math.hypot(eye.x + dx * u - e.at.x, eye.z + dz * u - e.at.z), h = eye.y + (to.y - eye.y) * u; if (off < .3 && h > e.at.y && h < e.at.y + (sat ? e.post!.h + .8 : e.kid ? 1.25 : 1.7)) this.say(`${e.post!.id} is in front of ${a.on}`); }
    }
    for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) { const d = here[i].at.distanceTo(here[j].at); if (d < .42) this.say(`${here[i].post!.id} and ${here[j].post!.id} are ${d.toFixed(2)} m apart`); }
  }
}
const places = (l: readonly Post[]) => new Map(l.map(q => [q.id, q]));

test('there is a real place for everybody to be, and they can get into it', async () => {
  const th = new Theatre(PIECES), set = th.set, wrong: string[] = [], sets: [list: string, place: string, year: number, said: [string, Options][]][] = [['town', 'landing', 0, []], ['town', 'fair', 18, []], ['club', 'hall', 0, [['hall', { use: 'club' }]]], ['meeting', 'hall', 24, [['hall', { use: 'meeting' }]]], ['gig', 'hall', 0, [['hall', { use: 'gig' }]]], ['works', 'works', 0, []], ['yard', 'yard', 0, []], ['kitchen', 'kitchen', 0, []], ['rise', 'rise', 0, []], ['ferry', 'ferry', 0, []], ['passing', 'ferry', 0, []]];
  for (const [name, place, year, said] of sets) {
    await set.scene(place, year, said); await set.soon(place); const list = POSTS[name], by = places(list); assert.equal(by.size, list.length, `${name}: two of the same name`); assert.ok(list.length > 5, name);
    for (const q of list) {
      if (q.only && !q.only.includes(place) || q.not?.includes(place)) continue; const tag = `${name}: ${q.id}`; if (q.mate && by.get(q.mate)?.mate !== q.id) wrong.push(`${tag} is talking to somebody who is talking to somebody else`);
      if (q.mark) { if (!set.has(q.mark)) { wrong.push(`${tag} has no ${q.mark}`); continue; } if (name === 'ferry' || name === 'passing') continue; const w = set.where(q.mark), d = Math.hypot(w.at.x - q.x, w.at.z - q.z), turn = Math.abs(((w.face / RAD - q.face + 540) % 360 + 360) % 360 - 180); if (d > .35) wrong.push(`${tag} is ${d.toFixed(2)} m from ${q.mark}`); if (turn > 40 && q.pose === 'sit') wrong.push(`${tag} faces ${turn.toFixed(0)}° away from ${q.mark}`); }
      else { const y = set.ground.open(q.x, q.z, q.y + .3); if (y === null) wrong.push(`${tag} is inside something`); else if (Math.abs(y - q.y) > .5) wrong.push(`${tag} is ${(y - q.y).toFixed(2)} m off the floor`); }
    }
    const here = list.filter(q => (!q.only || q.only.includes(place)) && !q.not?.includes(place) && name !== 'ferry' && name !== 'passing' && name !== 'meeting'); for (let i = 0; i < here.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(here[i].x - here[j].x, here[i].z - here[j].z); if (d < .5) wrong.push(`${name}: ${here[i].id} and ${here[j].id} are ${d.toFixed(2)} m apart`); }
  } assert.deepEqual(wrong, []);
});

test('nobody is there when somebody says there is nobody there', async () => {
  const h = new Host(), v = structuredClone((await h.ask({ k: 'start', seed: 1, scene: 'gus1' })).view), at = (place: string, use?: string, scene = 'gus1', t = 1440 * 3 + 780) => { v.scene = scene; v.stage.sets = use ? { hall: { use } } : {}; return planFor(place, v, t); };
  for (const p of ['home', 'room', 'under', 'row', 'spit', 'pier', 'bridge', 'wrenRoom', 'gusHouse', 'nowhere']) assert.equal(at(p), null, p); for (const use of ['dark', 'empty']) assert.equal(at('hall', use), null, use); assert.equal(at('works', undefined, 'wren18', 1440 + 1040), null, 'they have gone home'); for (const s of ['nell', 'kit']) assert.equal(at('ferry', undefined, s), null, 'she knows them all by name');
  assert.ok(at('hall', 'gig')!.most > 20); assert.ok(at('landing')!.most > 10); assert.equal(at('works', undefined, 'wren18', 1440 + 960)!.most, 3);
});

const RUNS: [scene: string, until: string | undefined, steps: number, keep?: Record<string, string>][] = [['nell', undefined, 1], ['ruth', undefined, 3], ['gus1', 'gus1/tuner', 1], ['gus2', undefined, 5], ['gus3', 'gus3/day', 2], ['dell1', 'dell1/key', 3], ['wren18', undefined, 5], ['pim2', undefined, 6], ['life', '/dance', 1, { today: 'hall' }]];
for (const [scene, until, steps, keep] of RUNS) test(`${scene}: they are real, they keep out of the way, and nobody sees them come or go`, async () => {
  const h = new House('high'); let f = await h.begin(scene, until, keep), seen = 0;
  for (let i = 0; i < steps; i++) {
    const plan = planFor(f.view.stage.place, f.view, f.view.t); await h.open(f); for (let k = 0; k < 45; k++) await h.tick(1 / 15); h.manners(); if (!plan) assert.equal(h.shown().filter(e => !e.over).length, 0, f.view.key + ' should be empty'); seen += h.shown().length;
    // Turn right round, slowly, and give them a minute to get about.
    for (let k = 0; k < 90; k++) { h.eye.ahead.applyAxisAngle(new Vector3(0, 1, 0), Math.PI / 45); h.aim(); await h.tick(1 / 5); } h.stand(f.view); await h.tick(1 / 30); h.manners(); if (i + 1 < steps) f = await h.next();
  }
  assert.deepEqual(h.faults, []); assert.ok(h.most <= CAP.high.all && h.close <= CAP.high.near, `${h.most} people, ${h.close} faces`); assert.equal(seen > 0, scene !== 'nell', `${seen} seen in ${scene}`);
  h.crowd.clear(); assert.equal(h.crowd.here.length, 0); assert.deepEqual(h.made.filter(n => n.gone !== 1).length, 0, 'everybody is thrown away once'); assert.ok(h.made.every(n => !n.root.parent), 'somebody was left on the stage'); assert.equal(h.stage.water.hide.length, 0, 'somebody was left in the river');
});

test('the neighbours at lunch keep their bread while the other table plays', async () => {
  const h = new House('high');
  await h.open(await h.begin('gus2', 'gus2/names'));
  const diners = POSTS.kitchen.filter(q => q.as === 'eat');
  assert.deepEqual(diners.map(q => q.mark), ['kitchen.seat4', 'kitchen.seat5']);
  const players = POSTS.kitchen.filter(q => q.as === 'seat');
  assert.equal(players.length, 6);
  for (const q of players) {
    assert.ok(typeof q.to === 'string' && h.set.has(q.to));
    assert.ok(!q.acts?.includes('eat'));
  }
  for (let i = 0; i < 360; ++i) await h.tick(1 / 15);
  const eating = h.shown().filter(e => e.post?.as === 'eat' && e.life === 'here');
  assert.ok(eating.length > 0, 'nobody at the far end');
  for (const e of eating) {
    assert.ok(e.fig?.root.getObjectByName('bread.bite'));
    const body = h.made.find(n => n.root === e.fig!.root);
    assert.equal(body?.meals, 1, 'the roll was replaced mid-meal');
  }
  h.crowd.clear();
});

test('when a script wants a place with somebody in it, they get up and go', async () => {
  let asked = 0; for (const [scene, key] of [['pim2', 'pim2/start'], ['pim2', 'pim2/round'], ['gus2', 'gus2/round']] as const) {
    const h = new House('high'), f = await h.begin(scene, key); await h.open(f); for (let k = 0; k < 60; k++) await h.tick(1 / 15); const marks = key === 'pim2/start' ? ['hall.row6', 'hall.row8'] : h.shown().filter(e => e.life === 'here' && e.post?.mark && e.at.distanceTo(h.eye.at) < FAR).map(e => e.post!.mark!).slice(0, 2);
    for (const mark of marks) {
      const at = h.set.where(mark).at.clone(), who = h.shown().find(e => e.at.distanceTo(at) < .5); if (!who) continue; asked++; h.eye.ahead.copy(at).sub(h.eye.at).setY(0).normalize(); h.aim(); assert.ok(h.inView(who.at), mark); const view = structuredClone(f.view); view.beats = [{ b: 'be', who: 1e6, mark } as Extract<View['beats'][number], { b: 'be' }>]; h.frame = { ...f, view }; h.performer.playing = true;
      let k = 0; while (k < 60 && h.shown().includes(who) && who.at.distanceTo(at) < SHY - .1) { await h.tick(1 / 15); k++; } assert.ok(k < 60, `${who.pid} is still at ${mark} after four seconds`); h.performer.playing = false; h.frame = f;
    } assert.deepEqual(h.faults, []);
  } assert.ok(asked > 2, `only ${asked} places had anybody in them`);
});
test('people who are only passing do not walk through each other', async () => {
  const h = new House('high'), f = await h.begin('ruth', 'ruth/gate'), passed = new Set<number>(); await h.open(f); for (let k = 0; k < 700; k++) { await h.tick(1 / 5); for (const e of h.shown()) if (e.life === 'crossing') passed.add(e.pid); }
  assert.deepEqual(h.faults, []); assert.ok(passed.size > 1, `${passed.size} people went by in over two minutes`);
});
test('fewer of them on a smaller machine, and none of them moves for somebody who has asked for less of that', async () => {
  for (const tier of ['medium', 'low'] as const) { const h = new House(tier), f = await h.begin('gus3', 'gus3/day'); h.quiet = tier === 'low'; await h.open(f); for (let k = 0; k < 30; k++) await h.tick(1 / 15); const at = new Map(h.shown().map(e => [e.pid, e.at.clone()])); for (let k = 0; k < 120; k++) await h.tick(1 / 5); h.manners(); assert.deepEqual(h.faults, []); assert.ok(at.size > 3 && h.most <= CAP[tier].all && h.close <= CAP[tier].near, `${tier}: ${h.most} people, ${h.close} faces`); if (h.quiet) for (const e of h.shown()) assert.ok(e.at.distanceTo(at.get(e.pid) ?? e.at) < .05 && e.life !== 'crossing', `${e.pid} has moved`); }
});

test('somebody who is given a coat has it on until it goes back on the hook', async () => {
  const th = new Theatre(PIECES), set = th.set, made: { top: string; under?: number; fig: Nobody }[] = []; await set.scene('landing', 0, []); await set.soon('landing');
  const make = (o: { look: { top: string; underC?: number } }) => { const fig = new Nobody(true); made.push({ top: o.look.top, under: o.look.underC, fig }); return fig; }, actors = new Actors(set, make as never, { wait: async () => {}, until: async () => {} }, () => new Vector3()), things = new Things(set, { cut: async () => null } as never, actors), folk = () => ({ 70: { first: 'A', last: 'B', age: 30, seed: 1, look: { top: 'tee', topC: 7 } } }) as never as Actors['people'];
  actors.people = folk(); const a = actors.put(70, 'square.c2'), at = a.fig.root.position.clone(); await things.put('coat', 'p:70', 'worn'); await wait(); assert.deepEqual(made.map(m => [m.top, m.under, m.fig.gone]), [['tee', undefined, 1], ['jacket', 7, 0]]); assert.ok((a.fig as unknown) === made[1].fig, 'the old body is gone'); assert.ok(a.fig.root.parent && a.fig.root.position.distanceTo(at) < .01, 'they stay where they are');
  actors.people = { ...actors.people, ...folk() }; assert.equal(actors.people[70].look.top, 'jacket', 'being told again who they are does not take it off'); await things.put('coat', null); await wait(); assert.deepEqual(made.map(m => [m.top, m.fig.gone]), [['tee', 1], ['jacket', 1], ['tee', 0]]); assert.equal(actors.people[70].look.top, 'tee');
  await things.put('coat', 'p:70', 'worn'); await wait(); actors.only(new Set()); things.reseat(); await wait(); assert.equal(actors.people[70].look.top, 'tee', 'nobody goes home in it'); actors.dispose(); assert.ok(made.every(m => m.fig.gone === 1), 'every body is thrown away once');
});
