// Three generations and then anybody. The fourth life is somebody nobody wrote,
// and so is the fifth, and it can go on like that.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FIRST_RESIDENT, principal, type Pid } from '../src/core/cast.ts';
import { Game, quickly } from '../src/core/game.ts';
import { id, rig, wander, type Walk } from './wander.ts';

const PIM = id('pim'), alive = (g: Game, p: Pid) => { const v = g.world.town.person(p); return !!v && v.died === undefined && v.left === undefined; };
const lives = (g: Game) => g.world.story.lives, latest = (g: Game) => lives(g)[lives(g).length - 1];
/** Everybody, up to the evening Pim hands it on to whoever is running. */
const generations = (seed: number, fixed: Record<string, string> = {}): Walk => wander(seed, 'gus1', (_g, scenes) => scenes.at(-1) === 'life', { fixed: { 'pim3/whose': 'them', ...fixed }, most: 1400, check: (v, g) => { if (v.scene.startsWith('pim')) assert.ok(alive(g, PIM), 'Pim is there for her own days'); } });
const WAYS = ['call', 'bridge', 'boats', 'none'] as const, seen = new Set<string>();

for (const part of [0, 1]) test(`three generations, and a fourth that nobody wrote (${part + 1} of 2)`, { concurrency: false }, () => {
  for (let seed = 201 + part * 5; seed < 206 + part * 5; seed++) {
    const { game } = generations(seed), way = String(game.world.story.flags['p.way']); seen.add(way); assert.ok(WAYS.includes(way as never), way);
    // Whoever is running is a real resident of this town, on the evening they are really in it.
    const fourth = latest(game).who; assert.ok(fourth >= FIRST_RESIDENT && !principal(fourth), 'the fourth life is outside the cast'); assert.ok(alive(game, fourth)); assert.equal(lives(game).filter(l => l.who === PIM).length, 1);
    const before = game.world.town.events({ since: game.world.t - 1, limit: 9999 }).length;
    const on = wander(seed, 'life', (g, scenes) => scenes.length > 14 && new Set(lives(g).map(l => l.who)).size > 4 && latest(g).who !== fourth, { game, most: 900, from: 5000, check: v => { seen.add('case ' + v.key.split('/')[1].replace(/[#~]\d+/, '')); if (v.scene === 'life') assert.ok(alive(game, v.who) || game.world.town.person(v.who)?.died! >= game.world.t - 1440, 'the dead do not get up'); }, fixed: { 'under/drift': 'run' } });
    assert.ok(on.game.world.town.events({ since: on.game.world.t - 400 * 1440, limit: 9999 }).length > before, 'the town went on');
    const fifth = latest(on.game).who; assert.ok(fifth !== fourth && alive(on.game, fifth), 'and somebody has it now');
  }
});
test('a town whose works never closed, and one where it did', () => {
  const after = (seed: number, bay: string) => { const { game } = generations(seed, { 'gus2/bay': bay }), w = game.world, at = w.town.census().worksOpen; assert.equal(w.story.flags['g.bay'], bay); assert.ok(alive(game, latest(game).who)); return at; };
  assert.equal(after(231, 'shut'), true); assert.equal(after(232, 'sell'), false);
});
test('the fifth handoff is still there after the lid has been shut and opened', () => {
  const { game } = generations(241), fourth = latest(game).who, one = wander(241, 'life', g => latest(g).who !== fourth && latest(g).who >= FIRST_RESIDENT && g.view.key.startsWith('life'), { game, from: 9000, fixed: { 'life/bed': 'them', 'under/drift': 'back' }, most: 900 }).game;
  const kept = JSON.parse(JSON.stringify(one.save())), shelves = one.shelves(), two = quickly(Game.open(rig(), kept, shelves)); assert.equal(two.world.digest(), one.world.digest()); assert.equal(two.view.key, one.view.key); assert.equal(latest(two).who, latest(one).who);
  for (let n = 0; n < 12; n++) { const a = one.suggest()!; one.act(a, one.view.acts.find(x => x.id === a)?.play ? { beats: [0, 30, 160] } : undefined); two.act(a, two.view.acts.find(x => x.id === a)?.play ? { beats: [0, 30, 160] } : undefined); } assert.equal(two.world.digest(), one.world.digest(), 'and it goes on the same');
});
test('two people who were only passing are the same two once you have been them: last Thursday, a year ago, and who they know', () => {
  // The same answers twice: once stopped while somebody else still has the story, and once lived on as both of them.
  const DAY = 1440, thursday = (t: number) => { let d = Math.floor(t / DAY) * DAY - DAY; while ((d / DAY + 5) % 7 !== 3) d -= DAY; return d; };
  const seen = (g: Game, p: Pid, d: number) => JSON.stringify([d, d - 364 * DAY].map(x => [g.world.town.day!(p, x), [430, 725, 1095, 1290].map(m => g.world.town.whereabouts(p, x + m))])), same = (g: Game, p: Pid) => { const v = g.world.town.person(p)!; return `${v.first} ${v.last} ${v.born} ${v.pron}`; };
  for (const seed of [201, 206]) {
    const before = wander(seed, 'gus1', (_g, scenes) => scenes.at(-1) === 'pim3', { fixed: { 'pim3/whose': 'them' }, most: 1400 }).game, one = generations(seed).game, fourth = latest(one).who, d = thursday(before.world.t), was = seen(before, fourth, d), name = same(before, fourth); assert.ok(before.world.story.lives.every(l => l.who !== fourth), 'nobody has been them yet');
    const e = thursday(one.world.t), had = new Set(lives(one).map(l => l.who)).size, next = wander(seed, 'life', g => new Set(lives(g).map(l => l.who)).size > had, { game: one, most: 900, from: 5000, fixed: { 'under/drift': 'run' } }).game;
    const fifth = latest(next).who; assert.notEqual(fifth, fourth); assert.equal(seen(next, fourth, d), was, `${name} was somewhere else last Thursday, now that it is you`); assert.equal(same(next, fourth), name); assert.ok(next.world.t > d + 7 * DAY);
    const other = seen(next, fifth, e), called = same(next, fifth); for (let n = 0; n < 10; n++) { const a = next.suggest()!; next.act(a, next.view.acts.find(x => x.id === a)?.play ? { beats: [0, 30, 160] } : undefined); } assert.equal(seen(next, fifth, e), other); assert.equal(same(next, fifth), called);
  }
});
test('enough different things happened', () => { const c = [...seen].filter(x => x.startsWith('case ')); assert.ok(c.length > 16, c.join(', ')); assert.ok(WAYS.filter(w => seen.has(w)).length >= 2, [...seen].join(' ')); });
