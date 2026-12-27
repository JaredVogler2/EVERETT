// Twelve afternoons off the bed of the river: every way through each of them,
// what they leave behind, and what they have to leave alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { AFTERNOONS, NOON } from '../src/content/afternoons/index.ts';
import { OUTCOMES } from '../src/content/goals.ts';
import { REACH } from '../src/content/under.ts';
import { roll } from '../src/core/dice.ts';
import { WREN } from '../src/core/evening.ts';
import { Game, quickly } from '../src/core/game.ts';
import type { Act, View } from '../src/core/scene.ts';
import type { World } from '../src/core/world.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { staged } from '../src/render/props/staged.ts';
import { left, routes } from './afternoons-routes.ts';
import { fiddle, rig, words } from './wander.ts';

const WRONG = /undefined|NaN|\[object|null|  |‘‘|’’|\bsomeone\b|\$0\b|\.\.(?!\.)|’s’s|\bno minutes\b|, \.|“”/;
const read = (v: View): void => { for (const t of words(v)) assert.doesNotMatch(t, WRONG, v.key + ': ' + t); for (const a of v.acts) assert.ok(!/\*/.test(a.say + (a.aside ?? '') + (a.off ?? '')), `${v.key}: there's a star on a label: ${a.say} / ${a.aside}`); };
test('Kit can tell Ari who his six dots left out, on either side of the token', () => {
  for (const gave of [true, false]) for (const tok of ['keep', 'give']) {
    const g = Game.create(rig(), 8, 'hidden', w => {
      w.story.choices = { pilot: 'wait', runner: 'keep', driver: 'leave', ...(gave && { seat: 'give' as const }) };
    });
    for (const id of ['go', 'names', 'one', tok]) g.act(id);
    const talk = words(g.view).join(' ');
    if (gave) {
      assert.match(talk, /Where’s Dell.*Jo and I both got on/);
      assert.doesNotMatch(talk, /That’s what I did|I don’t know. I got on/);
    } else {
      assert.doesNotMatch(talk, /Where’s Dell/);
      assert.match(talk, tok === 'keep' ? /That’s what I did/ : /I don’t know. I got on/);
    }
    assert.equal(g.world.story.choices.seat, gave ? 'give' : undefined);
  }
});

test('catching the same bus riders does not imply the same wait', () => {
  const g = Game.create(rig(), 8, 'hidden', w => { w.story.choices.driver = 'hold'; });
  g.act('doors', { held: 5 });
  g.act('names');
  g.act('one');
  assert.match(words(g.view).join(' '), /That isn’t what I did/);
});

const from = (seed: number, scene: string, flags: Record<string, string | number | boolean> = {}): Game => Game.create(rig(), seed, scene, w => { Object.assign(w.story.flags, flags); w.story.keepsakes.heron = { ...w.story.keepsakes.heron, holder: WREN }; });
/** What there was in the world that isn't theirs to touch. */
const facts = (w: World) => JSON.stringify({ t: w.t, evening: w.story.evening, choices: w.story.choices, lives: w.story.lives, seven: w.story.arg.seven ?? null, bell: w.story.bell, holders: Object.fromEntries(Object.entries(w.story.keepsakes).map(([k, v]) => [k, v.holder])), flags: Object.fromEntries(Object.entries(w.story.flags).filter(([k]) => !k.startsWith('a.')).sort()) });

/** How many ways there are through each, and how many of those leave something different behind. When a scene is changed on purpose, so is this, and so is docs/AFTERNOONS.md. */
const WAYS: Record<string, [routes: number, outcomes: number]> = {
  count: [42, 22], lowwater: [24, 24], knees: [3086, 10], thousand: [24, 21], cabinet: [18, 18], door: [16, 9],
  hidden: [1120, 4], flat: [14, 12], exclusive: [160, 8], overnight: [33, 17], mudflat: [6, 6], circle: [12, 12],
};
/** The same, but only the differences that some other scene goes on to notice. An afternoon reading itself back doesn't count. */
const heard = ((): Record<string, string[]> => {
  const out: Record<string, Set<string>> = {}, here = new URL('../src/content/', import.meta.url), files = readdirSync(here, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts'));
  for (const f of files) for (const [, id, k] of readFileSync(new URL(f, here), 'utf8').matchAll(/noted\((?:w|s\.world), '(\w+)\.(\w+)'\)/g)) if (!f.endsWith(`/${id}.ts`)) (out[id] ??= new Set()).add(k);
  (out.lowwater ??= new Set()).add('name'); /* Dell's boat asks for it by way of `island()`. */ return Object.fromEntries(Object.entries(out).map(([id, ks]) => [id, [...ks].sort()]));
})();
let all = 0, different = 0, told = 0; const handed = new Map<string, [id: string, at: string, state?: string | number]>();
for (const x of AFTERNOONS) test(`${x.id}: every way through it`, () => {
  const ways = routes(x.scene), ends = new Set(ways.map(r => left(r.world, x.id))); let asks = 0;
  for (const r of ways) {
    for (const v of r.views) read(v); const n = r.took.length; asks = Math.max(asks, n); assert.ok(n >= 3 && n <= (x.id === 'knees' ? 14 : 8), `${x.id} asks ${n} things: ${r.took.join(' ')}`); assert.equal(r.world.story.seen.at(-1), 'under');
    assert.equal(r.world.story.flags[`a.${x.id}.done`], true); assert.ok(r.views.some(v => v.beats.some(b => b.b === 'cut' && b.t >= x.t(r.world) && b.t < x.t(r.world) + 1440)), 'it is on the day it says'); assert.ok(Object.keys(r.world.story.flags).every(k => k.startsWith('a.')), 'only its own flags');
    const out = new Map<string, string>(); for (const v of r.views) for (const b of v.beats) if (b.b === 'thing') { if (b.at === null) out.delete(b.id); else { out.set(b.id, b.at); handed.set(`${x.id}: ${b.id} ${b.state ?? ''}${b.at === 'me' ? ' in the hand' : ''}`, [b.id, b.at, b.state]); } } assert.deepEqual([...out], [], `left out at the end of ${x.id}: ${r.took.join(' ')}`);
  }
  all += ways.length; different += ends.size; told += new Set(ways.map(r => JSON.stringify((heard[x.id] ?? []).map(k => r.world.story.flags[`a.${x.id}.${k}`] ?? null)))).size; assert.deepEqual([ways.length, ends.size], WAYS[x.id], `${x.id} is ${ways.length} routes and ${ends.size} outcomes now`); console.log(`${x.id}: ${ways.length} routes, ${ends.size} outcomes, ${asks} asks at most`);
});
test('and nothing that was over when you went is any different when you get back', () => {
  for (const x of AFTERNOONS) for (const seed of [1, 4]) {
    const g = from(seed, 'under', { 'w18.done': true, 'g.done': true, 'd.done': true }), before = facts(g.world), t = g.world.t; if (!g.view.acts.some(a => a.id === 'shelf')) assert.fail('nothing on the shelf');
    open(g, x.id); for (let n = 0; g.view.scene === x.scene; n++) { const v = g.view, can = v.acts.filter(a => !a.off); const a = can[roll(can.length, seed, x.id, n)]; g.act(a.id, a.play ? fiddle(seed, n) : undefined); }
    assert.equal(g.view.scene, 'under'); assert.equal(g.world.t, t); assert.equal(facts(g.world), before, x.id); assert.ok(!onShelf(g).includes(x.id), 'and it has gone from the shelf');
  }
});

// ---- the shelf
const onShelf = (g: Game): string[] => { const ids = new Set<string>(); if (!g.view.acts.some(a => a.id === 'shelf')) return []; g.act('shelf'); for (let n = 0; n < 6; n++) { for (const a of g.view.acts) if (a.id in NOON) ids.add(a.id); if (!g.view.acts.some(a => a.id === 'along')) break; g.act('along'); } g.act('back'); return [...ids]; };
const open = (g: Game, id: string): void => { g.act('shelf'); for (let n = 0; n < 6 && !g.view.acts.some(a => a.id === id); n++) g.act('along'); g.act(id); assert.equal(g.view.scene, AFTERNOONS.find(x => x.id === id)!.scene); };
test('nobody brings the weather back with them', () => {
  for (const x of AFTERNOONS) {
    // Whatever it was doing up there before the river, the picture has to be told.
    let sky = 'storm'; const seen = (v: View) => { for (const b of v.beats) if (b.b === 'sky') sky = b.weather; assert.equal(sky, v.stage.weather, `${x.id}: ${v.key} is ${v.stage.weather}, and the picture still has it ${sky}`); };
    const g = from(2, 'under', { 'w18.done': true, 'g.done': true, 'd.done': true }); seen(g.view); open(g, x.id); for (let n = 0; g.view.scene === x.scene; n++) { const v = g.view, can = v.acts.filter(a => !a.off), a = can[roll(can.length, 2, x.id, n, 7)]; seen(v); g.act(a.id, a.play ? fiddle(2, n) : undefined); }
    seen(g.view); assert.equal(sky, 'fair');
  }
});
test('never more than five things to look at, and everything comes around', () => {
  const g = from(1, 'under', { 'w18.done': true, 'g.done': true, 'd.done': true }); g.act('shelf'); const seen = new Set<string>(), want = AFTERNOONS.filter(x => x.open(g.world)).map(x => x.id); assert.ok(want.length > 2 * REACH, `${want.length} things`);
  for (let n = 0; n < Math.ceil(want.length / REACH); n++) { const here = g.view.acts.filter(a => a.id in NOON); assert.ok(here.length > 1 && here.length <= REACH, `${here.length} at once`); assert.equal(new Set(here.map(a => a.on)).size, here.length); read(g.view); for (const a of here) { assert.ok(!seen.has(a.id), `${a.id} again, before the rest have come around`); seen.add(a.id); } assert.ok(g.view.acts.some(a => a.id === 'back')); g.act('along'); }
  assert.deepEqual([...seen].sort(), [...want].sort()); g.act('back'); assert.equal(g.view.key.split('/')[1].replace(/#\d+/, ''), 'drift');
});
test('there is something new on it after the evening, and after every life, and after the last shift', () => {
  const at = (f: Record<string, boolean>): number => onShelf(from(1, 'under', f)).length, evening = at({}), gus = at({ 'g.done': true }), dell = at({ 'd.done': true }), both = at({ 'g.done': true, 'd.done': true }), hangar = at({ 'g.done': true, 'd.done': true, 'w18.done': true });
  assert.ok(evening >= 3); assert.ok(gus > evening && dell > evening && both > gus && both > dell && hangar > both, [evening, gus, dell, both, hangar].join(' '));
  const empty = from(1, 'under', Object.fromEntries([...AFTERNOONS.map(x => [`a.${x.id}.done`, true]), ['w18.done', true], ['g.done', true], ['d.done', true]])); assert.ok(!empty.view.acts.some(a => a.id === 'shelf'), 'and when it is empty nobody mentions it');
});
test('put down in the middle and picked up again, it is the same afternoon', () => {
  const g = Game.create(rig(), 2, 'nell'), left = new Set(AFTERNOONS.map(x => x.id)); let reopened = 0;
  for (let n = 0; left.size && n < 900; n++) {
    const v = g.view, can = v.acts.filter(a => !a.off && !a.meta && !a.habit), a = can.find(x => left.has(x.id) && x.id in NOON) ?? can.find(x => x.id === 'shelf') ?? can.find(x => x.id === 'wren18') ?? can[0]; g.act(a.id, a.play ? fiddle(2, n) : undefined);
    // One answer in, close the lid, and open it again: once with everything that was kept, and once from the bare list of what was said.
    if (v.scene in NOON && left.has(v.scene) && g.view.scene === v.scene) {
      left.delete(v.scene); const doc = JSON.stringify(g.save()), packed = JSON.stringify(g.shelves());
      for (const shelves of [packed, '{}']) { const back = quickly(Game.open(rig(), JSON.parse(doc), JSON.parse(shelves))); assert.equal(back.digest(), g.digest(), v.scene); assert.deepEqual(JSON.parse(JSON.stringify(back.view)), JSON.parse(JSON.stringify(g.view)), v.scene); const on = back.view.acts.find(x => !x.off)!; back.act(on.id, on.play ? fiddle(3, n) : undefined); reopened++; }
    }
  }
  assert.deepEqual([...left], []); assert.equal(reopened, 2 * AFTERNOONS.length);
});

// ---- what they must not touch
/** Everybody else's answers come out of the name of the question and how often it's been asked, so they are the same however long you were away. `hand` is only for the afternoons. */
function live(seed: number, hand: number, when: 'before' | 'between' | 'after' | 'never'): World {
  const g = Game.create(rig(), 1 + seed % 3, 'nell'), times = new Map<string, number>(); let picked = 0, home = 0;
  for (let n = 0; n < 900; n++) {
    const v = g.view, q = v.scene + '/' + v.key.split('/')[1].replace(/#\d+/, ''), k = times.get(q) ?? 0, can = v.acts.filter(a => !a.off && !a.meta); times.set(q, k + 1); let a: Act;
    if (v.scene in NOON) a = can[roll(can.length, hand, q, k)];
    else if (q === 'under/shelf') { const things = can.filter(x => x.id in NOON); a = things[roll(things.length, hand, 'thing', picked++)]; times.set(q, 0); }
    else if (q === 'under/drift') {
      const over = !!g.world.story.flags['w18.done'], lives = home >= 2, shelf = can.find(x => x.id === 'shelf'), want = when === 'before' ? !over : when === 'after' ? over : when === 'between' ? home === 1 || over : false; if (shelf && want && picked < 14) { times.set(q, k); g.act('shelf'); continue; }
      if (over) return g.world; const rest = can.filter(x => x.id !== 'shelf' && !x.habit), next = lives ? can.find(x => x.id === 'wren18') : undefined; a = next ?? rest[roll(rest.length, seed, q, home)]; home++; times.set(q, 0);
    } else a = can[roll(can.length, seed, q, k)];
    g.act(a.id, a.play ? fiddle(seed, k) : undefined);
  }
  throw new Error(`seed ${seed}: never got to the end`);
}
const came = (w: World): string => OUTCOMES.map(o => `${o.id}=${o.settled(w) ? o.met(w) : 'open'}`).join(' ');
test('what happens in the afternoons changes no answer on the bench', () => {
  let flips = 0; const met = new Set<string>(); for (let seed = 1; seed <= 14; seed++) {
    const plain = live(seed, 0, 'never'), want = came(plain); met.add(want); assert.ok(plain.story.flags['w18.done']);
    for (const when of ['before', 'between', 'after'] as const) for (let hand = 1; hand <= 4; hand++) { const w = live(seed, hand, when); assert.equal(came(w), want, `seed ${seed}, hand ${hand}, ${when}`); assert.deepEqual(w.story.evening, plain.story.evening); assert.deepEqual(w.story.keepsakes.heron?.holder, plain.story.keepsakes.heron?.holder); assert.deepEqual(w.story.lives, plain.story.lives); flips += Object.keys(w.story.flags).filter(k => /^a\.\w+\.done$/.test(k)).length; }
  }
  assert.ok(met.size > 3, `only ${met.size} sorts of history`); assert.ok(flips > 300, `${flips} afternoons`); console.log(`${flips} afternoons in ${met.size} different histories`);
});
test('every decision in them, turned over one at a time, and the bench never notices', () => {
  let n = 0; for (const seed of [2, 5, 9, 12]) {
    const g = Game.create(rig(), 1 + seed % 3, 'nell'), done = (w: World): boolean => !!w.story.flags['w18.done'] && AFTERNOONS.every(x => !x.open(w)); let step = 0;
    while (!(g.view.scene === 'under' && done(g.world)) && step < 900) { const v = g.view, can = v.acts.filter(a => !a.off && !a.meta && !a.habit), a = can.find(x => x.id === 'shelf') ?? can.find(x => x.id === 'wren18') ?? can[roll(can.length, seed, 'turn', step)]; g.act(a.id, a.play ? fiddle(seed, step) : undefined); step++; }
    const want = came(g.world), mine = g.world.decisions.filter(d => d.key.split('/')[0] in NOON); assert.ok(mine.length > 12, `${mine.length} decisions`);
    for (const d of mine) for (const o of d.options) if (!o.off && o.id !== d.chosen) { const w = quickly(g.suppose({ [d.key]: o.id }, done)); assert.equal(came(w), want, `${d.key}: ${o.id}`); assert.equal(w.decisions.find(x => x.key === d.key)?.chosen, o.id); n++; }
  }
  assert.ok(n > 60, `${n} turned over`); console.log(`${n} decisions turned over`);
});
test('everything anybody picks up or puts down in them can be made, and there’s something to it', () => {
  assert.ok(handed.size > 60, String(handed.size)); const made = new Map<string, number>();
  for (const [what, [id, at, state]] of handed) {
    const want = staged(id, at, state); if (!want) continue; const key = JSON.stringify(want); if (made.has(key)) continue; const piece = PIECES[want.piece]; assert.ok(piece, `${what}: nobody can make a ${want.piece}`);
    const m = piece(want.opt); made.set(key, m.index.length / 3); assert.ok(m.index.length >= 12 && m.position.every(Number.isFinite), `${what}: ${m.index.length / 3} triangles`);
  }
  console.log(`${handed.size} things in ${made.size} shapes`);
});
test('counted, and docs/AFTERNOONS.md says the same', () => {
  assert.deepEqual([all, different, told], [4555, 163, 61]); const doc = readFileSync(new URL('../docs/AFTERNOONS.md', import.meta.url), 'utf8');
  for (const n of ['**4,555 routes**', '**163 distinct outcomes**', '**61**']) assert.ok(doc.includes(n), n); for (const [id, [r, o]] of Object.entries(WAYS)) assert.match(doc, new RegExp(`\\| \`${id}\` \\|[^\\n]*\\| ${r.toLocaleString('en-US')} \\| ${o} \\|`), id);
});
