// The years coming undone, as far as that can be tested without looking. What
// is drawn at any point has to be what the record says it was that day, it has
// to be the same going back as it was coming, and whoever lets go of the
// thread has to be where they were when they took hold of it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { alone, flip, TWICE } from '../src/content/came.ts';
import { Loom, made, skeinOf, TIED, tiedAt, type Loose } from '../src/content/loom.ts';
import { DAY, START, YEAR, yearOf } from '../src/core/clock.ts';
import { KIT } from '../src/core/evening.ts';
import { inside } from '../src/core/far.ts';
import { Game, quickly } from '../src/core/game.ts';
import { Scene, type Decision, type View, type Work } from '../src/core/scene.ts';
import type { TownApi } from '../src/core/town/types.ts';
import { Host, type Frame, type Slack } from '../src/play/host.ts';
import { idOf, LAYOUT } from '../src/play/layout.ts';
import { Loft } from '../src/play/loft.ts';
import { pagesOf, type Pages } from '../src/play/pages.ts';
import { between, PICTURED, knotOf, LOOSE, shotFor, shotOf, SHOTS, type Shot } from '../src/play/shots.ts';
import { LooseEnd } from '../src/play/slack.ts';
import { edgeAt, Track } from '../src/play/track.ts';
import { Walkers } from '../src/play/walkers.ts';
import { ROWS, wallsOf, type Walls } from '../src/play/walls.ts';
import { clearMaterial } from '../src/render/clear.ts';
import { away, fold, folded, take } from '../src/render/fold.ts';
import { COMMON } from '../src/render/glsl.ts';
import { leafMaterial, standing } from '../src/render/leaves.ts';
import { paintMaterial, toGeometry } from '../src/render/paint.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { Theatre } from './theatre.ts';
import { rig } from './wander.ts';

const done = <T>(g: Generator<Work, T, void>): T => quickly(g), room = (v: View): string => v.key.replace(/[~#].*/, '');
const lived = (i: number, other = false): TownApi => { const x = TWICE[i]; return done(alone(rig().town(x.seed), other ? flip(x.c, x.key, x.other) : x.c, START + x.year * YEAR)); };
const evening = (i: number): Game => { const x = TWICE[i], g = quickly(Game.start(rig(), x.seed, 'nell')); let n = 0; while (g.view.scene !== 'under' && n++ < 200) { const v = g.view, want = { 'nell/bell': x.c.pilot, 'kit/token': x.c.runner, 'ruth/gate': x.c.driver }[v.key.replace(/[~#].*/, '')], a = v.acts.find(q => q.id === want && !q.off)?.id; quickly(g.step(a ?? g.suggest())); } return g; };
/** Somebody at a table with the thread in their hand, the two towns, and everything there is to see along it, before and after. */
const all = new Map<number, { l: Loom; mine: TownApi; other: TownApi; back: Pages; whole: Pages }>();
const pulled = (i: number) => {
  const have = all.get(i); if (have) return have; const x = TWICE[i], mine = lived(i), other = lived(i, true), t = mine.now, p = mine.place!(x.place, t)!, event = made(p).find(e => skeinOf(mine, x.place, e, x.key, t))!, f: Loose = { place: x.place, event, key: x.key, to: x.other, imagined: null, far: { mine, other } }, l = new Loom(evening(i), f);
  l.fresh = () => rig().town(x.seed); done(l.open()); const back = done(pagesOf(l)); done(l.answer('end')); done(l.answer(`if.${x.other}`)); const o = { l, mine, other, back, whole: done(pagesOf(l)) }; all.set(i, o); return o;
};
const wall = (town: TownApi, t: number): Walls => wallsOf(town.fabric!(t), Object.fromEntries(Object.entries(ROWS).map(([s, n]) => [s, town.street?.(s as never, t, n) ?? []])));

// ---- the edge
test('everything that is drawn can come undone: the edge still finds its place in every shader', () => {
  for (const m of [paintMaterial(), paintMaterial({ double: true }), leafMaterial(), clearMaterial()]) for (const side of [-1, 0, 1] as const) {
    const f = folded(m, side), s = f.fragmentShader; assert.notEqual(s, m.fragmentShader); assert.match(s, /Fold fd=foldAt\(/); assert.equal(f.uniforms.uFoldSide.value, side); assert.equal(f.uniforms.uFold, fold.uFold, 'one edge for everything'); assert.equal(folded(m, side), f, 'made once'); assert.equal(f.transparent, m.transparent); assert.equal(f.side, m.side);
    // Nothing is thrown away in the middle of a wall unless the edge goes through it: some phones draw everything behind it again if it is.
    assert.equal(f.defines.FOLD_CUT, m === leafMaterial() || m === clearMaterial() || side ? 1 : 0);
  }
  assert.ok(COMMON.includes('return c*(1.-uFade);'), 'the knitted curtain has to know where the plain one comes down'); assert.match(readFileSync(new URL('../src/render/post.ts', import.meta.url), 'utf8'), /COMMON\.replace\('return c\*\(1\.-uFade\);'/);
});
test('put on one side of the edge and taken off again, a building is what it was', () => {
  const m = standing(PIECES.shelter()!, paintMaterial()), was = m.material, cast = m.customDepthMaterial; for (const side of [1, -1, 0] as const) { take(m, side); assert.notDeepEqual(m.material, was); } take(m, null); assert.equal(m.material, was); assert.equal(m.customDepthMaterial, cast); assert.ok(toGeometry(PIECES.shelter()!).index!.count > 3000);
  fold.uFoldAt.value.set(10, 3, -5, .5); assert.equal(away(10, 3, -5), 0); assert.ok(away(14, 3, -5) === 2 && away(10, 1, -5) === -2, 'out along the ground it is half as far as it is, and up the wall it is as far as it is'); let last = -99; for (let k = 0; k <= 1; k += .05) { const e = edgeAt(k, 40); assert.ok(e > last); last = e; } assert.ok(edgeAt(0, 40) < -4 && edgeAt(1, 40) > 46);
});

// ---- what there is to see along it
test('every page is what the town’s own record says it was that day, in this town and in the other', () => {
  for (const i of [0, 3]) {
    const { mine, other, back, whole, l } = pulled(i); assert.equal(back.back.length, l.skein!.pages.length); assert.equal(back.on, null); assert.equal(whole.back, back.back, 'worked out once'); assert.ok(whole.on!.pages.length > 0);
    for (const [town, pages] of [[mine, back.back], [other, whole.on!.pages]] as const) for (const p of pages) { if (p.t + 1 >= START + 1440) assert.deepEqual(p.walls, wall(town, p.t + 1), p.say); else assert.equal(p.walls, null, 'the first evening is the way it was drawn'); assert.ok(p.folk.length <= 6); for (const f of p.folk) assert.ok(f.first && f.age >= 0 && f.age < 112, `${f.first} is ${f.age}`); }
    assert.deepEqual(back.now, wall(mine, back.t)); assert.deepEqual(whole.on!.now, wall(other, back.t)); assert.notDeepEqual(whole.on!.now, back.now); const post = JSON.stringify(whole); assert.ok(post.length < 130_000, `${post.length} bytes`); assert.deepEqual(JSON.parse(post), structuredClone(whole), 'and it can be sent');
    // Somebody seen twice is older the second time.
    const seen = new Map<number, [number, number]>(); for (const p of back.back) for (const f of p.folk) { const o = seen.get(f.pid); if (o) assert.ok(f.age <= o[1] && Math.abs(o[1] - f.age - (o[0] - p.t) / YEAR) <= 1.01, `${f.first} ${f.last}`); seen.set(f.pid, [p.t, f.age]); }
  }
});
test('along the track everything follows from how far along it is, one way and the other', () => {
  for (const i of [0, 3]) for (const way of ['back', 'on', 'both'] as const) {
    const { whole } = pulled(i), k = Track.of(whole, way); assert.equal(k.end, way === 'both' ? 1 : way === 'back' ? whole.back.length : whole.on!.pages.length); assert.equal(k.segs.length, k.end); assert.equal(k.stops.filter(s => !s.leaf).length, way === 'both' ? 2 : 1);
    for (let p = 0; p <= k.end; p += .083) {
      const s = k.sides(p), a = k.at(p); assert.ok(a.i >= 0 && a.i < k.end && a.u >= 0 && a.u <= 1.0001 && a.fly >= 0 && a.fly <= 1 && a.run >= 0 && a.run <= 1); assert.ok(s.k >= 0 && s.k <= 1 && Math.abs(s.in_ - s.out) <= 1); assert.ok(k.stops[k.near(p)]); assert.ok(k.seconds(p, false) > .5 && k.seconds(p, true) > .5);
      // What is later is inside the edge.
      if (way !== 'both') assert.ok(k.stops[s.in_].t >= k.stops[s.out].t - 1, `${way} ${p}`); const w = k.when(p); assert.ok(Number.isFinite(w) && yearOf(w) >= 0); assert.equal(k.when(p), w);
    }
    // The sun never jumps, except when a year goes by under it.
    for (let n = 0; n < k.end; n++) for (let u = 0; u < 1; u += .05) { const [a, b] = [k.when(n + u), k.when(n + u + .0499)].map(t => (t % DAY + DAY) % DAY), d = Math.min(Math.abs(a - b), DAY - Math.abs(a - b)); assert.ok(d < 260, `${way} ${n + u}: ${d.toFixed(0)} minutes at once`); }
    for (const from of [0, k.end / 2, k.end]) for (const d of [.3, 1.7, 40]) { const q = k.pull(from, d), r = k.pull(q, -d); assert.ok(q >= from && q <= k.end); if (q < k.end) assert.ok(Math.abs(r - from) < 1e-6, `${from} and ${d} there and back is ${r}`); } assert.equal(k.pull(0, -3), 0); assert.equal(k.pull(k.end, 3), k.end);
  }
});

// ---- what stands there
test('what is put on either side of the edge is what the town itself would build from the same record', async () => {
  for (const [i, n] of [[0, 0], [0, 6], [3, 0], [3, 3]]) {
    const { back } = pulled(i), leaf = n ? back.back[n - 1] : null, walls = leaf ? leaf.walls : back.now, t = leaf ? leaf.t + 1 : back.t; if (!walls) continue; const th = new Theatre(PIECES), loft = new Loft(th.set); let have = 0;
    for (const place of ['yard', 'front']) { th.set.forget(); th.set.known = { [t]: walls }; th.set.asOf(t); await th.set.scene(place, yearOf(t), []); await th.set.soon(place === 'front' ? 'landing' : place); const sheet = loft.sheet(walls, yearOf(t)); for (const [id, r] of sheet) if (th.set.now_(id)) { assert.equal(loft.get(r)?.own, true, `${id}, year ${yearOf(t)}: ${r.key} is not what stands there: ${th.set.now_(id)!.made}`); have++; } } assert.ok(have > 25, `${have}`); loft.close();
  }
  assert.equal(new Set(LAYOUT.map(idOf)).size, LAYOUT.length, 'nothing stands for two things');
});
test('people come up to it, stand there and go, and undo every step of it when the years do', () => {
  const said: string[] = [], figs: Fig[] = []; class Fig { root = { visible: false, removeFromParent() {} }; along_ = 0; at = ''; long = 4; place(at: Vector3 | { x: number; y: number; z: number }, face: number) { this.at = `${at.x.toFixed(2)},${at.z.toFixed(2)},${face.toFixed(2)}`; this.along_ = -1; } walk(path: Vector3[], gait: string) { this.at = `${gait} ${path.map(p => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ')}`; return this.long; } along(s: number | null) { this.along_ = s ?? -1; } act() {} mood() {} gaze() {} ghost(g: number) { this.g = g; } g = 0; update() {} dispose() { said.push('gone'); } point() { return new Vector3(); } groundAt = null; }
  const { back } = pulled(0), k = Track.of(back, 'back'), set = { ground: { floor: (_x: number, _z: number, y: number) => ({ y }), open: (_x: number, _z: number, y: number) => y, way: (a: number[], b: number[]) => [a, b] }, land: { group: { add() {} } }, stage: { water: { hide: [] } } }, w = new Walkers({ set: set as never, make: (() => { const f = new Fig(); figs.push(f); return f; }) as never, sculpt: null, who: () => ({ look: {}, age: 30, seed: 1, pron: 'they' }) as never, still: () => false }); w.begin(k);
  const at = (p: number): string => { w.update(p, 1); return [...(w as unknown as { all: Map<string, { key: string; fig: Fig | null; part: number }> }).all.values()].filter(x => x.fig?.root.visible).map(x => `${x.key} ${x.part} ${x.fig!.at} ${x.fig!.along_.toFixed(3)} ${x.fig!.g.toFixed(3)}`).sort().join('\n'); };
  return (async () => { const stops: number[] = []; for (let p = 0; p <= Math.min(9, k.end); p += .21) stops.push(+p.toFixed(2)); const go = async (l: number[]) => { const out: string[] = []; for (const p of l) { at(p); await new Promise(r => setTimeout(r, 0)); out.push(at(p)); } return out; }; const there = await go(stops), again = await go([...stops].reverse()); assert.deepEqual(again.reverse(), there); assert.ok(there.some(s => / 0 /.test(s)) && there.some(s => / 1 /.test(s)) && there.some(s => / 2 /.test(s)), 'somebody stood there, somebody came and somebody went'); w.clear(); assert.equal(said.length, figs.length, 'and nobody is left over'); })();
});

// ---- from where
const eye = (v: Shot['wide'], a: number): PerspectiveCamera => { const c = new PerspectiveCamera(v[2], a, .1, 900); c.position.set(...v[0]); c.lookAt(...v[1]); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; };
const seen = (c: PerspectiveCamera, p: Vector3, edge = 1): boolean => { const q = p.clone().project(c); return q.z < 1 && Math.abs(q.x) < edge && Math.abs(q.y) < edge; };
test('the whole upstairs rail and the bay are in the picture when comparing the rooms', () => {
  const shot = shotOf('home:2', 'wrenRoom');
  for (const aspect of [16 / 9, 1440 / 900, 390 / 844, 360 / 800]) {
    const c = eye(aspect > 1 ? shot.wide : shot.tall, aspect);
    for (const [x, z] of [[222.29, -24.97], [222.43, -23.4], [223.58, -20.74], [223.58, -20.06]]) {
      for (const y of [5.55, 6.65]) assert.ok(seen(c, new Vector3(x, y, z), .95), 'cut off at ' + [aspect, x, y, z]);
    }
  }
});
test('every place there is a picture of can be seen from where it is looked at, wide or tall, and so can whoever stands there', async () => {
  const { back } = pulled(0), bad: string[] = [];
  for (const [id, s] of Object.entries(SHOTS) as [string, Shot][]) {
    const th = new Theatre(PIECES); th.set.known = { 1: back.now! }; th.set.asOf(1); await th.set.scene(s.bank === 'yard' ? 'yard' : ['stop', 'green', 'bait'].includes(id) ? 'landing' : 'front', 20, []); if (s.bank === 'town') { await th.set.soon('front'); await th.set.soon('rise'); }
    for (const [name, v, a] of [['wide', s.wide, 16 / 9], ['long', s.wide, 844 / 390], ['tall', s.tall, 390 / 844]] as const) {
      const c = eye(v, a), k = new Vector3(...s.knot); th.set.update(1, 0, 0, c.position, new Vector3(0, 0, 1)); for (const b of Object.values(th.set.bodies)) b.group.updateMatrixWorld(true); if (!seen(c, k, .96)) bad.push(`${id} ${name}: the knot is not in it`); const hid = th.blocked(c.position, k, .7); if (hid) bad.push(`${id} ${name}: the knot is behind ${hid}`); if (k.distanceTo(c.position) < 5) bad.push(`${id} ${name}: too close`);
      if (name !== 'long') for (const [x, z] of s.stands) { const fl = th.set.ground.floor(x, z, s.door[1] + 1.2, .3), y = fl ? th.set.ground.open(x, z, fl.y + .2) : null, at = new Vector3(x, (y ?? s.door[1]) + 1.5, z); if (id !== 'marsh' && y === null) { bad.push(`${id}: nobody can stand at ${x}, ${z}`); continue; } if (!seen(c, at, 1)) bad.push(`${id} ${name}: ${x}, ${z} is out of it`); else { const b = th.blocked(c.position, at, .5); if (b) bad.push(`${id} ${name}: ${x}, ${z} is behind ${b}`); } }
    }
    for (let i = 0; i < s.stands.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(s.stands[i][0] - s.stands[j][0], s.stands[i][1] - s.stands[j][1]) < .7) bad.push(`${id}: two people at one spot`);
  } assert.deepEqual([...new Set(bad)], []);
});
test('and from any of them to any other there is a way that goes through nothing', async () => {
  const { back } = pulled(0), bad: string[] = [];
  for (const bank of ['yard', 'town'] as const) {
    const th = new Theatre(PIECES); th.set.known = { 1: back.now! }; th.set.asOf(1); await th.set.scene(bank === 'yard' ? 'yard' : 'front', 20, []); if (bank === 'town') { await th.set.soon('rise'); await th.set.soon('landing'); } const all = Object.values(SHOTS).filter((s: Shot) => s.bank === bank) as Shot[];
    for (const a of all) for (const b of all) if (a.id < b.id) for (const v of ['wide', 'tall'] as const) { const A = new Vector3(...a[v][0]), B = new Vector3(...b[v][0]); let from = between(A, B, 0); for (let i = 1; i <= 16; i++) { const to = between(A, B, i / 16); th.set.update(1, 0, 0, from, new Vector3(0, 0, 1)); const x = th.blocked(from, to, 0); /* A wire is nothing, and they hang nine meters up. */ if (x && !(x.startsWith('frontStreet.road') && from.y + (to.y - from.y) * parseFloat(x.split(' ')[1]) / from.distanceTo(to) > 8)) bad.push(`${a.id} to ${b.id}, ${v}: ${x} at ${from.toArray().map(n => n.toFixed(1))}`); from = to; } }
  } assert.deepEqual(bad, []); const a = new Vector3(1, 2, 3), b = new Vector3(400, 4, 9); assert.deepEqual(between(a, b, 0), a); assert.ok(between(a, b, 1).distanceTo(b) < 1e-6); assert.ok(between(a, b, .5).y > 25);
  all.clear();
});
test('a loose end hangs on the place it belongs to, and that is the place that is shown', () => {
  for (const l of Object.values(LOOSE)) for (const p of l) { assert.ok(PICTURED[p], `${p} has no picture`); assert.deepEqual(knotOf(p), shotOf(p, undefined).knot); } for (const k of TIED) assert.ok(shotFor(k).id); for (const [p, id] of Object.entries(PICTURED)) assert.ok(SHOTS[id], p); assert.equal(PICTURED['home:2'], 'bait', 'the rooms over the bait shop are over the bait shop');
});
function gusAtTheTable(): Game {
  const g = quickly(Game.start(rig(), 7, 'gus1'));
  const fixed: Record<string, string> = { 'gus1/ride': 'none', 'gus1/hands': 'dell', 'gus2/round': 'crew', 'gus2/names': `n${KIT}`, 'gus2/ride': 'give' };
  for (let n = 0; n < 200 && room(g.view) !== 'gus2/bay' && !g.view.over; n++) {
    const want = fixed[room(g.view)], a = g.view.acts.find(x => x.id === want && !x.off);
    quickly(g.step(a?.id ?? g.suggest()));
  }
  assert.equal(room(g.view), 'gus2/bay'); return g;
}
test('Gus can be asked again about Dell at the stores hatch and Kit at the kitchen table', async () => {
  const g = gusAtTheTable();
  for (let n = 0; n < 100 && g.view.scene === 'gus2'; n++) quickly(g.step(g.suggest()));
  assert.equal(g.view.scene, 'gus3');
  const w = g.lived(), town = inside(w), th = new Theatre(PIECES), was = g.digest(), saved = g.save();
  for (const [key, to, shot, deed] of [['gus1/hands', 'me', 'floor', /Gus showed Dell how/], ['gus2/ride', 'no', 'gate', /Gus put the ride home in writing/]] as const) {
    const d = w.decisions.find(x => x.key === key)!, c = town.chosen!().find(x => x.key === key);
    assert.ok(c, key); assert.equal(c.option, d.chosen);
    const l = new Loom(g, { place: 'works', event: c.event, key, to, imagined: null });
    done(l.open()); const v = done(l.answer('end')) as View; assert.equal(room(v), 'bench/knot'); assert.equal(v.t, d.t);
    assert.ok(d.t < l.skein!.t && c.t < l.skein!.t);
    assert.match(l.skein!.pages.at(-1)!.say, deed); assert.equal(shotFor(key).id, shot);
    if (v.stage.place === 'works') assert.equal(v.stage.sets.hangarInside.bays, town.place!('works', d.t)!.bays);
    const acts = v.acts.filter(a => a.weigh); assert.ok(acts.some(a => a.id === `if.${to}`));
    assert.deepEqual(acts.map(a => a.id), d.options.filter(o => !o.off && o.id !== d.chosen).map(o => `if.${o.id}`));
    for (const a of acts) assert.match(a.say, /^What if .*\?$/);
    // As in App, the spool takes the controls at the edge of the screen.
    await th.watch({ ...v, acts: v.acts.filter(a => !a.on?.startsWith('loom.')) }, {});
    const after = done(l.answer(`if.${to}`)) as View;
    assert.ok(['bench/weft', 'bench/same'].includes(room(after)));
    const other = done(l.adoptable(to));
    assert.equal(other?.world.decisions.find(x => x.key === key)?.chosen, to);
    assert.equal(g.digest(), was); assert.deepEqual(g.save(), saved);
  }
  assert.deepEqual([...th.set.missing], []); assert.deepEqual(th.slips, []);
});
test('each of the things anybody ever decided can be gone back to, and whoever did it is there to be seen', async () => {
  const missing = new Set(TIED); let shown = 0;
  for (const [seed, from, until] of [[2, 'nell', 'life'], [5, 'nell', 'dell2'], [7, 'gus1', 'gus2']] as const) {
    const g = from === 'gus1' ? gusAtTheTable() : quickly(Game.start(rig(), seed, from)); let n = 0; while (g.view.scene !== until && n++ < 1200 && !g.view.over) quickly(g.step(g.suggest())); const w = g.lived(), th = new Theatre(PIECES);
    for (const d of w.decisions as readonly Decision[]) {
      if (!missing.has(d.key)) continue; missing.delete(d.key);
      const then = w.clone(); then.t = d.t;
      const s = new Scene('bench', then), on = tiedAt(s, w, d);
      if (s.stage.place === 'works') {
        const floor = s.stage.sets.hangarInside;
        assert.equal(floor.year, yearOf(d.t)); assert.equal(floor.bays, w.town.place!('works', d.t)!.bays);
        if (d.key === 'dell2/deal') assert.equal(floor.four, 'band');
        if (d.scene === 'gus1') assert.equal(s.stage.weather, 'fog');
      }
      await th.watch({ scene: 'bench', key: `bench/knot ${d.key}`, who: 0, t: s.world.t, beats: s.beats, stage: structuredClone(s.stage), acts: [{ id: 'if', say: 'What if?', on, how: 'talk' }] } as View, {}); shown++;
    }
    assert.deepEqual([...th.set.missing], []); assert.deepEqual(th.slips.map(x => `${x.key}: ${x.what}: ${x.detail}`), []);
  } assert.deepEqual([...missing], [], 'never came up'); assert.equal(shown, TIED.length);
});

// ---- finding one, and letting go of it
const upTo = async (h: Host, seed: number, until: RegExp, most = 700): Promise<Frame> => { let f = await h.ask({ k: 'start', seed }); for (let n = 0; n < most && !until.test(f.view.key) && !f.view.over; n++) f = await h.ask({ k: 'act', a: await h.ask({ k: 'habit' }) }); assert.match(f.view.key, until); return f; };
test('a loose end is looked for behind the player’s back, put down when they do something, picked up where it was left, and offered once', async () => {
  const h = new Host(), f = await upTo(h, 1, /^pim1\/plan/), was = await h.ask({ k: 'digest' }), places = [...LOOSE.landing];
  assert.equal(await h.ask({ k: 'loose', places: ['pump'] }), null, 'most places have none');
  // On rules 11 the first thread here leads to Wren’s rooms.
  // The address must survive both the interrupted search and the
  // visit to the table.
  let ticks = 0; await assert.rejects(h.ask({ k: 'loose', places }, 77, () => { if (++ticks === 3) h.stop(77); }), /stopped/); const l = await h.ask({ k: 'loose', places }) as Slack; assert.equal(l.place, 'home:2'); assert.equal(l.name, 'the rooms over the bait shop'); assert.deepEqual(await h.ask({ k: 'loose', places }), l, 'the same one as long as nothing has happened'); assert.equal(await h.ask({ k: 'digest' }), was, 'and nothing has');
  let g = await h.ask({ k: 'desk', open: { place: l.place } }); assert.equal(room(g.view), 'bench/loom'); assert.equal(g.desk, true); assert.equal(g.loom!.place, 'home:2'); assert.ok(g.loom!.back.length > 5 && !g.loom!.on);
  g = await h.ask({ k: 'desk', a: 'end' }); assert.equal(room(g.view), 'bench/knot'); g = await h.ask({ k: 'desk', a: g.view.acts.find(a => a.id.startsWith('if.'))!.id }); assert.ok(['bench/weft', 'bench/same'].includes(room(g.view))); g = await h.ask({ k: 'desk', a: 'up' }); assert.equal(g.view.key, f.view.key, 'where they were'); assert.equal(g.desk, undefined); assert.equal(g.here, f.here); assert.equal(await h.ask({ k: 'digest' }), was, 'and nobody is any the wiser');
  assert.notEqual((await h.ask({ k: 'loose', places }) as Slack | null)?.place, 'home:2', 'they have had that one');
});
test('and the one on the table leads back to the table, whichever way anybody lets go of it', async () => {
  const h = new Host(); let f = await upTo(h, 1, /^under\/drift/); const was = await h.ask({ k: 'digest' }); f = await h.ask({ k: 'desk', open: {} }); assert.equal(room(f.view), 'bench/table'); const far = f.view.acts.find(a => a.id === 'far')!; assert.equal(far.meta, 'loom'); assert.equal(f.view.stage.sets.thread?.on, true); const ahead = Number(far.with!.ahead);
  f = await h.ask({ k: 'desk', open: { ahead } }); assert.equal(room(f.view), 'bench/loom'); assert.equal(yearOf(f.loom!.t), 20); f = await h.ask({ k: 'desk', a: 'up' }); assert.equal(room(f.view), 'bench/table', 'back at the table'); assert.equal(f.desk, true); assert.ok(f.view.acts.some(a => a.id === 'far')); assert.ok(f.view.beats.some(b => b.b === 'cut'), 'and that is a new picture');
  // They can still do everything they could have done there.
  f = await h.ask({ k: 'desk', a: f.view.acts.find(a => a.id === 'who')!.id }); assert.equal(room(f.view), 'bench/who'); f = await h.ask({ k: 'desk', a: 'table' }); assert.equal(room(f.view), 'bench/table'); f = await h.ask({ k: 'desk', a: 'up' }); assert.notEqual(f.view.scene, 'bench'); assert.equal(await h.ask({ k: 'digest' }), was);
  await assert.rejects(h.ask({ k: 'desk', open: { place: 'pump' } }), /nothing loose/);
});
test('nobody is told of a loose end on the evening itself, or in the middle of doing something', async () => {
  const asked: string[][] = []; let give: (s: Slack | null) => void = () => {}, stops = 0; const e = new LooseEnd(r => { asked.push(r.places); return { answer: new Promise((ok, no) => { give = ok; void no; }), stop: () => { stops++; } }; });
  const frame = (t: number, place = 'landing', scene = 'pim1'): Frame => ({ here: 'a', view: { scene, key: `${scene}/x`, t, stage: { place } } }) as unknown as Frame, late = START + 20 * YEAR, far = (at: Vector3): number => at.x < 230 ? 20 : 40, now = async (): Promise<boolean> => true;
  assert.equal(await e.seek(frame(START + 100 * DAY), far, now), null); assert.equal(await e.seek({ ...frame(late), desk: true }, far, now), null); assert.equal(await e.seek(frame(late, 'home'), far, now), null, 'nothing to be seen from in there'); assert.equal(await e.seek(frame(late), () => null, now), null); assert.equal(await e.seek(frame(late), far, async () => false), null, 'they did something first'); assert.equal(asked.length, 0);
  const one = e.seek(frame(late), far, now); await new Promise(r => setTimeout(r, 0)); assert.equal(asked.length, 1); assert.ok(asked[0].length <= 5); give({ place: 'home:2', name: 'the rooms over the bait shop', spot: 'wrenRoom' }); const a = (await one)!; assert.equal(a.meta, 'loom'); assert.equal(a.with!.place, 'home:2'); assert.deepEqual(e.at.toArray(), [...SHOTS.bait.knot]);
  assert.equal(e.same(frame(late)), true); assert.equal(e.same(frame(late, 'front')), false); assert.ok(await e.seek(frame(late), far, now)); assert.equal(asked.length, 1, 'asked once'); assert.ok(e.fresh); e.pulled(); assert.equal(e.act, null); assert.ok(!e.fresh, 'nobody has to be told twice what it is');
  const two = e.seek(frame(late + 9 * DAY), far, now); await new Promise(r => setTimeout(r, 0)); e.stop(); assert.equal(stops, 1); e.clear(); give(null); assert.equal(await two, null);
});
