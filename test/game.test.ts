import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, quickly } from '../src/core/game.ts';
import { clockText } from '../src/core/clock.ts';
import { rig } from '../src/content/rig.ts';
import { evening, EVENING } from '../src/core/evening.ts';
import { roll } from '../src/core/dice.ts';
import { linesOf } from '../src/play/print.ts';
import { principal } from '../src/core/cast.ts';
import { alike, KNOCK, spoken, strikes } from '../src/core/rhythm.ts';
import type { View } from '../src/core/scene.ts';

const name = (p: number) => p ? principal(p)?.first ?? '?' + p : 'nobody';
const open = (v: View) => v.acts.filter(a => !a.off && !a.meta);
/** Play to the end of the first evening. `pick` gets the view and answers it. */
function play(g: Game, pick: (v: View) => string, check?: (v: View) => void, payload?: (v: View, a: string) => unknown): string[] {
  const said: string[] = [];
  for (let n = 0; g.view.scene !== 'under'; n++) { if (n > 90) throw new Error('This evening does not end'); check?.(g.view); const a = pick(g.view); said.push(g.view.key + '=' + a); g.act(a, payload?.(g.view, a)); }
  check?.(g.view); return said;
}
const wander = (seed: number) => { let n = 0; return (v: View) => { const o = open(v); return o[roll(o.length, seed, 'wander', n++, 0)].id; }; };
/** Straight to the commitments, choosing these. */
const direct = (pilot: string, runner: string, driver: string) => (v: View) => { const ids = open(v).map(a => a.id); return ids.find(x => x === pilot || x === runner || x === driver) ?? ids.find(x => ['cord', 'wait', 'run', 'ring', 'open', 'go', 'knock', 'shore', 'quiet'].includes(x)) ?? ids[0]; };
const EIGHT = ['sail', 'wait'].flatMap(p => ['keep', 'give'].flatMap(r => ['leave', 'hold'].map(d => [p, r, d] as const)));

test('every one of the eight evenings plays to the end and agrees with the rules', () => {
  for (const [p, r, d] of EIGHT) {
    const g = Game.create(rig(), 4); play(g, direct(p, r, d));
    const { record, ...facts } = evening({ pilot: p, runner: r, driver: d } as never); void record;
    assert.deepEqual(g.world.story.evening, facts, `${p} ${r} ${d}`);
  }
});

test('Nell remembers what Ari asked in private before deciding whether to say it on the radio', () => {
  for (const sock of [false, true]) {
    const g = Game.create(rig(), 3);
    if (sock) g.act('sock');
    const view = g.act('radio');
    assert.equal(view.key, 'nell/radio');
    const thought = view.beats.find(b => b.b === 'think');
    assert.ok(thought?.b === 'think');
    assert.match(thought.text, sock ? /Ari.*sock/ : /Ari.*parcels shed.*Ma.*myself/);
    assert.ok(!view.beats.some(b => b.b === 'say' && /Ari/.test(b.text)));
    g.act('off');
    assert.equal(g.world.story.flags['evening.toldAri'], undefined);
  }
});

test('Kit’s first minute in words starts back at the crossing, before the run', () => {
  for (const pilot of ['wait', 'sail']) {
    const g = Game.create(rig(), 3);
    const pick = direct(pilot, 'keep', 'leave');
    let last = g.view.t;
    while (g.view.scene === 'nell') { last = g.view.t; g.act(pick(g.view)); }
    const v = g.view;
    assert.equal(v.scene, 'kit');
    const i = v.beats.findIndex(b => b.b === 'cut' && b.who === v.who);
    const cut = v.beats[i];
    assert.ok(cut?.b === 'cut');
    assert.deepEqual(linesOf(v.beats.slice(i), name)[0], { kind: 'time', text: clockText(cut.t) });
    if (pilot === 'wait') {
      assert.equal(cut.t, last - 1);
      assert.equal(v.acts.find(a => a.id === 'run')?.cost, 1);
      assert.equal(g.act('run').t, last);
    }
  }
});

test('wandering through it never hits a wall, a blank or an unexplained word', () => {
  for (let i = 0; i < 160; i++) {
    const g = Game.create(rig(), i), seen = new Set<string>();
    play(g, wander(i), v => {
      const ids = v.acts.map(a => a.id); assert.equal(new Set(ids).size, ids.length, v.key); assert.ok(!seen.has(v.key), 'asked twice: ' + v.key); seen.add(v.key);
      for (const l of linesOf(v.beats, name)) { assert.ok(l.text.trim().length > 0); assert.doesNotMatch(l.text + (l.who ?? ''), /undefined|NaN|null|\[object|\?\d/); }
      for (const a of v.acts) assert.doesNotMatch(a.say + (a.aside ?? ''), /undefined|NaN|null/);
      assert.ok(Number.isInteger(v.t));
    });
  }
});

test('the same answers give the same world, whoever is watching and however long they take', () => {
  for (let i = 0; i < 24; i++) {
    const a = Game.create(rig(), 9), b = Game.create(rig(), 9), pick = wander(i);
    play(a, pick, undefined, (v, id) => v.acts.find(x => x.id === id)!.play ? { beats: [0, 20 + i, 90 + 3 * i] } : undefined);
    for (const c of a.log) { b.act(c.a, c.p, 17 * i + 3); b.view.beats.length; }
    assert.equal(a.digest(), b.digest());
  }
});

test('a wrong move is refused and leaves nothing behind', () => {
  const g = Game.create(rig(), 1), before = g.digest(), n = g.log.length;
  for (const bad of ['', 'nothing', 'sail', '__proto__', 'constructor']) assert.throws(() => g.act(bad), RangeError);
  assert.throws(() => g.act('quay', 'x'.repeat(9000)), RangeError);
  assert.equal(g.log.length, n); assert.equal(g.digest(), before);
  g.act('quay'); assert.notEqual(g.digest(), before);
});

test('another history leaves the first one exactly as it was', () => {
  const g = Game.create(rig(), 7); play(g, direct('sail', 'keep', 'leave'));
  const first = g.digest(), log = JSON.stringify(g.log), at = g.find('nell/bell');
  assert.ok(at >= 0);
  const b = quickly(g.fork(at, 'the other one')); assert.equal(g.here, b); assert.equal(g.view.key, 'nell/bell');
  play(g, direct('wait', 'give', 'hold')); assert.notEqual(g.digest(), first);
  assert.equal(g.digest('a'), first); quickly(g.visit('a')); assert.equal(JSON.stringify(g.log), log);
  assert.equal(g.drop('a'), false); assert.throws(() => quickly(g.fork(999)), RangeError);
  // A branch of a branch, taken from the middle.
  quickly(g.visit(b)); const c = quickly(g.fork(g.find('ruth/gate'))); play(g, direct('', '', 'leave')); assert.equal(g.drop(b), false); assert.equal(g.digest('a'), first); assert.equal(g.drop(c), false);
});

test('changing one answer moves only what follows from it, and matches having lived it', () => {
  const until = (_: unknown, scene: string) => scene === 'under';
  for (const [i, from] of EIGHT.entries()) {
    const g = Game.create(rig(), 3), pick = direct(...from);
    // Look around first, so that the questions are numbered differently from a straight run.
    play(g, v => v.key === 'kit/token' && open(v).length > 2 ? open(v)[0].id : v.key === 'ruth/gate' && i % 2 ? 'mirror' : pick(v));
    const untouched = g.digest();
    assert.equal(quickly(g.suppose({}, until)).story.evening!.busLeft, g.world.story.evening!.busLeft);
    for (const to of EIGHT) {
      const w = quickly(g.suppose({ 'nell/bell': to[0], 'kit/token': to[1], 'ruth/gate': to[2] }, until)), { record, ...facts } = evening({ pilot: to[0], runner: to[1], driver: to[2] } as never); void record;
      assert.deepEqual(w.story.evening, facts, `${from} to ${to}`);
    }
    assert.equal(g.digest(), untouched);
  }
});

test('a save opens to the same moment, with or without its shortcut', () => {
  for (let i = 0; i < 12; i++) {
    const g = Game.create(rig(), i), pick = wander(i + 50); for (let n = 0; n < 4 + 2 * i && g.view.scene !== 'under'; n++) g.act(pick(g.view));
    if (i % 3 === 0 && g.log.length > 3) { quickly(g.fork(2)); g.act(pick(g.view)); }
    const doc = JSON.parse(JSON.stringify(g.save())), short = JSON.parse(JSON.stringify(g.shelves()));
    for (const s of [short, {}]) { const h = quickly(Game.open(rig(), doc, s)); assert.equal(h.digest(), g.digest()); assert.equal(h.view.key, g.view.key); assert.deepEqual(h.view.acts, g.view.acts); assert.deepEqual(h.view.stage, g.view.stage); for (const b of g.list()) assert.equal(h.digest(b.id), g.digest(b.id)); }
  }
});

test('nobody is told what they could not know', () => {
  const g = Game.create(rig(), 2); g.act('cord');
  const bell = g.view.acts; assert.ok(!/Six for|Three minutes of train/.test(JSON.stringify(bell)), 'Nell has not looked and has not asked');
  g.act('sail'); play(g, direct('', 'keep', 'leave'), v => { const own = v.beats.slice(v.beats.findLastIndex(b => b.b === 'cut') + 1); if (v.scene === 'ruth') assert.doesNotMatch(JSON.stringify([v.acts, own]), /Kit|token|one leg/); if (v.scene === 'kit') assert.doesNotMatch(JSON.stringify(v.acts), /6:20|bus/i); });
});

test('the evening still holds together when its numbers move', () => {
  const g = Game.create(rig(), 5);
  for (const [k, v] of [['ferryMinutes', 7], ['wait', 3], ['weather', 2], ['busHold', 5]] as const) { assert.ok(k in EVENING, k); g.world.story.flags['evening.' + k] = v; }
  // The first scene has already begun, so the new numbers are felt from the pier on.
  play(g, wander(77)); assert.ok(g.world.story.evening);
});

test('a rhythm survives being handed on', () => {
  assert.deepEqual(strikes(undefined), [...KNOCK]); assert.deepEqual(strikes({ beats: [500] }), [...KNOCK]);
  assert.deepEqual(strikes({ beats: [90, 0, 30, NaN, -4, '7', 1e9, 31] }), [0, 30, 90]);
  assert.equal(alike(KNOCK, KNOCK), 100); assert.equal(alike(KNOCK, KNOCK.map(x => x * 2)), 100); assert.ok(alike(KNOCK, [0, 140, 176]) < 60); assert.equal(alike([0, 1], [0, 1, 2]), 0);
  assert.equal(spoken(KNOCK), 'Two quick. A long wait. One more');
  for (let i = 0; i < 300; i++) { const b = strikes({ beats: Array.from({ length: 1 + roll(12, i, 'n', 0, 0) }, (_, j) => roll(900, i, 'b', j, 0)) }); assert.deepEqual(strikes({ beats: b }), b); assert.ok(b[0] === 0 && b.length >= 2 && b.length <= 9 && spoken(b).length > 3); }
});
