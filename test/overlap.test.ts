// Going back as somebody else. Looking on changes nothing, one thing said or
// done begins another evening, and in that one nobody remembers what never
// happened in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { smallest } from '../src/core/butterfly.ts';
import { DELL, JO, KIT, NELL, RUTH, SIX_PM, THREE, TOLLY, went } from '../src/core/evening.ts';
import { Game, quickly } from '../src/core/game.ts';
import { KNOCK } from '../src/core/rhythm.ts';
import type { Act, View } from '../src/core/scene.ts';
import type { World } from '../src/core/world.ts';
import { Desk } from '../src/content/bench.ts';
import { outcome, OUTCOMES, question } from '../src/content/goals.ts';
import { offered } from '../src/content/habits.ts';
import { nellDoes, pastOf, ruthDoes, type Goes, type Past } from '../src/content/overlap.ts';
import { told } from '../src/content/tell.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { Theatre } from './theatre.ts';
import { rig, wander } from './wander.ts';

const BELL = [0, 50, 100, 230], TAPS = [0, 20, 40, 60, 80, 200], after = (...scenes: string[]) => (g: Game) => scenes.includes(g.view.scene);
/** Gives these answers as they come up, and the ordinary one the rest of the time. A door is only opened when it is on the list. */
function go(g: Game, picks: string, until: (g: Game) => boolean, beats: (a: Act) => unknown = a => ({ beats: a.id === 'tap' || a.id === 'drum' ? TAPS : BELL })): Game {
  const todo = picks.split(' ').filter(Boolean);
  for (let n = 0; n < 900 && !until(g); n++) {
    const v = g.view, q = v.scene + '/' + v.key.split('/')[1].replace(/[~#]\d+/g, ''), i = todo.findIndex(x => x.split(':')[0] === q && v.acts.some(y => y.id === x.split(':')[1] && !y.off));
    const a = i < 0 ? g.suggest() : todo.splice(i, 1)[0].split(':')[1], act = v.acts.find(x => x.id === a)!, p = act.play ? beats(act) : undefined;
    if (act.meta === 'fork') quickly(g.enter(a, p, 12)); else g.act(a, p, a === 'sail' || a === 'wait' ? 87 : 12);
  }
  assert.deepEqual(todo, [], `never came up, at ${g.view.key}`); return g;
}
const EVENING = 'nell/look:quay nell/look:dell nell/look:radio nell/radio:off nell/bell:sail kit/token:give ruth/gate:leave';
/** The evening, a first shift, and then down again to where the tapping is. */
const lived = (picks = EVENING, seed = 8) => go(Game.create(rig(), seed, 'nell'), picks + ' under/drift:wren18 under/drift:beside', after('beside'));
const here = (w: World) => { const { evening, choices, flags, habits, active, lives, bell, answer, keepsakes, arg } = w.story; return JSON.stringify({ evening, choices, flags, habits, active, lives, bell, answer, keepsakes, arg, decisions: w.decisions }); };

function inspect(g: Game, ...start: string[]) {
  const d = new Desk(g);
  quickly(d.open());
  const pick = (...ids: string[]) => { for (const id of ids) quickly(d.answer(id)); };
  const finish = () => { while (d.view.pair) pick('on'); return d.view.stage.note!; };
  pick(...start);
  return { d, pick, finish };
}

test('two sides of the last seat name the person who gave something away', () => {
  const first = EVENING.replace('bell:sail', 'bell:wait').replace('gate:leave', 'gate:hold');
  const g = go(lived(first), 'beside/now:watch beside/now:say beside/say:nothing beside/seat:up', after('under'));
  const [a, b] = g.list().map(x => x.id);
  const kit = 'Kit gave Jo the token.', dell = 'Dell gave up his seat.';
  for (const [here, there, was, now] of [[a, b, kit, dell], [b, a, dell, kit]]) {
    quickly(g.visit(here));
    const { d, pick, finish } = inspect(g, 'beside');
    assert.ok(d.view.acts.find(x => x.id === there)!.say.includes(now.slice(0, -1)));
    pick(there);
    assert.equal(d.view.pair?.k, 'changed');
    assert.equal(d.view.pair?.was, was);
    assert.equal(d.view.pair?.now, now);
    assert.ok(finish().some(row => row.k === 'changed' && row.text === now));
  }
});

test('Dell standing up takes the choice away from Kit, even when both were requested', () => {
  const first = EVENING.replace('bell:sail', 'bell:wait').replace('token:give', 'token:keep').replace('gate:leave', 'gate:hold');
  const g = go(lived(first), 'beside/now:watch beside/now:say beside/say:nothing beside/seat:sit', after('under'));
  const { d, pick, finish } = inspect(g, 'robotics', 'idea', 'p' + KIT, 'kit/token=give');
  assert.ok(finish().some(x => x.text === 'Kit gave Jo the token.'));
  pick('and', 'p' + DELL, 'beside/seat=up');
  const rows = finish();
  assert.deepEqual(rows.filter(x => x.k === 'changed').map(x => x.text), ['Dell gave up his seat.']);
  assert.ok(rows.some(x => x.k === 'proof' && x.text.includes('Kit') && x.text.includes('token')));
  const goIn = quickly(d.answer('in'));
  assert.ok('k' in goIn && goIn.k === 'in');
  quickly(g.adopt(goIn.imagined));
  assert.equal(g.world.story.choices.runner, 'keep');
  assert.equal(g.world.story.choices.seat, 'give');
  assert.ok(!g.world.decisions.some(x => x.key === 'kit/token'));
});

test('a line Dell said stays in the comparison even without a matching camera', () => {
  const g = go(lived(), 'beside/now:pier beside/ten:say beside/say:nothing', after('under'));
  const { finish } = inspect(g, 'story', 'idea', 'p' + DELL, 'beside/say=offer');
  const rows = finish();
  assert.ok(rows.some(x => x.k === 'changed' && /Dell said .*I’d wait/.test(x.text)));
  assert.ok(rows.some(x => x.k === 'gain'));
});

test('looking on is only looking on', () => {
  const g = lived(), before = here(g.world), log = g.log.length; assert.equal(g.world.story.seen.at(-1), 'beside');
  go(g, 'beside/now:pier beside/asked:same beside/after:look', after('under'));
  assert.equal(here(g.world), before); assert.equal(g.list().length, 1); assert.ok(g.log.length > log);
});

test('one thing nobody did begins another evening, and the first is left as it was', () => {
  const g = go(lived(), 'beside/now:watch', x => x.view.key === 'beside/now#1'), a = g.digest('a'), steps = g.log.length;
  const unopened = JSON.stringify(g.save()), position = g.view.key;
  // He is still getting a word in when she would have come and asked him what he was tapping for, so she never does.
  go(g, 'beside/now:say beside/say:nothing', x => x.here === 'b' && x.view.key.startsWith('beside/now')); const b = g.here; assert.equal(b, 'b');
  assert.equal(g.digest('a'), a); assert.equal(told(g.lived('a'), NELL, 'six'), true); assert.equal(told(g.world, NELL, 'six'), false);
  const at = g.log.length; go(g, 'beside/ten:still', after('under')); const first = g.digest(b); assert.equal(told(g.world, NELL, 'six'), false);
  assert.ok(!g.log.some(c => c.k === 'beside/asked')); assert.ok(!offered(g.world).some(x => x.kind.id === 'ask'), 'nobody asked him anything, so nobody learned to ask'); assert.ok(offered(g.lived('a')).some(x => x.kind.id === 'ask'));

  // And another inside that one, where he does say something, at the last minute there is.
  quickly(g.fork(g.log.findIndex((c, i) => i >= at && c.k === 'beside/ten'))); const c = g.here; go(g, 'beside/ten:say beside/say:offer', after('under')); const second = g.digest(c);
  assert.equal(told(g.world, NELL, 'six'), false); assert.equal(told(g.world, NELL, 'offered'), true); assert.equal(told(g.lived(b), NELL, 'offered'), false); assert.equal(g.world.story.choices.pilot, 'wait'); assert.equal(g.lived(b).story.choices.pilot, 'sail');
  for (let i = 0; i < 10; i++) quickly(g.visit(['a', b, c][i % 3]));
  const alone = quickly(Game.open(rig(), JSON.parse(unopened)));
  assert.equal(alone.list().length, 1); assert.equal(alone.digest(), a);
  assert.equal(alone.view.key, position); assert.equal(alone.log.length, steps);
  const before = g.list().find(x => x.id === b)!.name;
  g.rename(b, 'Quiet at ten past');
  assert.equal(g.digest(b), first);
  const doc = JSON.parse(JSON.stringify(g.save())), short = JSON.parse(JSON.stringify(g.shelves()));
  for (const shelves of [short, {}]) {
    const h = quickly(Game.open(rig(), doc, shelves)); assert.equal(h.digest('a'), a); assert.equal(h.digest(b), first); assert.equal(h.digest(c), second); assert.equal(h.list().find(x => x.id === b)!.opens, 'beside'); assert.equal(h.lived('a').story.choices.pilot, 'sail'); assert.equal(h.save().branches[0].log.length, steps);
    assert.equal(h.list().find(x => x.id === b)!.name, 'Quiet at ten past');
    h.rename(b, before); assert.equal(h.list().find(x => x.id === b)!.name, before);
    assert.equal(h.digest(b), first);
    assert.equal(told(h.lived(c), NELL, 'six'), false); quickly(h.visit('a')); go(h, '', after('under')); quickly(h.visit(c)); go(h, '', after('gus1'));
  }
});

test('nobody has to say anything, and nobody has to agree', () => {
  const g = go(lived(), 'beside/now:fore beside/ten:say beside/say:nothing', after('under')); assert.equal(g.here, 'b'); assert.equal(g.world.story.choices.pilot, 'sail'); assert.ok(g.world.story.evening); go(g, '', after('gus1'));
  // An empty seat is enough by itself to stop one conversation, and she does something else with the minute.
  assert.equal(told(g.world, NELL, 'six'), false); assert.equal(told(g.world, NELL, 'tally'), true);
});

test('what she does about it', () => {
  const g = (runners: boolean, bus: boolean, six: boolean, offered = false): Goes => ({ runners, bus, six, offered }), all = [0, 1, 2, 3, 4, 5, 6, 7].map(i => g(!!(i & 1), !!(i & 2), !!(i & 4)));
  for (const then of all) for (const did of ['sail', 'wait'] as const) {
    assert.equal(nellDoes(then, { ...then }, did), did, 'she knows what she knew, so she does what she did'); assert.equal(nellDoes(then, { ...then, offered: true }, did), 'wait');
    for (const now of all) if (now.runners && !now.bus) assert.notEqual(`${then.runners && !then.bus} ${nellDoes(then, now, did)}`, 'false sail', 'two people behind a train and nobody to tell her she can’t'); else if (!now.runners && then.runners) assert.equal(nellDoes(then, now, did), 'sail', 'she won’t hold a boat for people she has never seen');
  }
  // Saw them, heard about the bus and the six, and went. Nobody told her about the six this time, and nobody told her about the bus.
  assert.equal(nellDoes(g(true, true, true), g(true, false, false), 'sail'), 'wait'); assert.equal(nellDoes(g(true, false, false), g(true, true, false), 'wait'), 'sail'); assert.equal(nellDoes(g(true, true, true), g(true, true, false), 'sail'), 'sail');
  for (const late of [false, true]) for (const ari of [false, true]) for (const did of ['leave', 'hold'] as const) { assert.equal(ruthDoes({ late, ari }, { late, ari }, did), did); if (!late && !ari) assert.equal(ruthDoes({ late, ari }, { late: false, ari: true }, did), 'hold'); }
});

const said = (over: Partial<Past> = {}): Past => ({ looks: ['quay', 'dell', 'radio'].map(a => ({ a, w: 14 })), radio: { a: 'off', w: 9 }, bell: 'sail', held: 87, waits: [{ a: 'shore', w: 9 }, { a: 'late', w: 9 }], beats: BELL, answer: [], token: 'give', gate: 'leave', why: 'quiet', told: { late: false, ari: false }, moved: {}, ...over });
const beside = (past: Past, seed = 8) => Game.create(rig(), seed, 'beside', w => { w.story.arg.past = structuredClone(past); });

test('leave it alone and it comes out the same, whichever evening it was', () => {
  let n = 0;
  for (const looks of ['quay dell radio', 'radio chart sock', 'dell quay chart', 'sock dell quay', 'quay sock dell']) for (const bell of ['sail', 'wait']) for (const token of ['keep', 'give']) for (const gate of ['leave', 'hold']) {
    const g = go(Game.create(rig(), 5, 'nell'), [...looks.split(' ').map(x => 'nell/look:' + x), looks.includes('radio') ? `nell/radio:${n % 2 ? 'ari' : 'off'}` : '', `nell/bell:${bell}`, `kit/token:${token}`, `ruth/gate:${gate}`].join(' '), after('wren')), past = pastOf(g.world); n++;
    const h = go(beside(past, 5), '', after('wren')), { evening: a, choices: b, bell: c } = g.world.story, { evening: x, choices: y, bell: z } = h.world.story; assert.deepEqual([x, y, z], [a, b, c], looks + ' ' + bell + ' ' + token + ' ' + gate);
    for (const what of ['runners', 'six', 'busCannotWait', 'tally', 'sock']) assert.equal(told(h.world, NELL, what), told(g.world, NELL, what), what); for (const what of ['ferryLate', 'ari']) assert.equal(told(h.world, RUTH, what), told(g.world, RUTH, what), what);
  }
  assert.equal(n, 40);
});

test('Dell sees Jo pay the same fare, and Tolly puts it away before hauling the line', () => {
  const first = () => beside(said({ bell: 'wait', token: 'give' }));
  const sat = go(first(), 'beside/seat:sit', x => x.view.key === 'beside/after');
  assert.deepEqual(sat.view.beats.flatMap(b => b.b === 'thing' && b.id === 'token' && b.state === 'palm' ? [b.at] : []), [`p:${JO}`, `p:${TOLLY}`]);
  assert.deepEqual(sat.view.stage.things.token, { at: `p:${TOLLY}`, state: 'pocket' });
  assert.equal(sat.view.stage.cast[TOLLY].mark, 'ferry.gate0');
  const path = sat.view.beats.flatMap(b => b.b === 'go' && [TOLLY, JO].includes(b.who) ? [b.to] : []);
  assert.deepEqual(path, ['pier.pay', 'ferry.gate0', 'ferry.next']);
  const stood = go(first(), 'beside/seat:up', x => x.view.key === 'beside/rap');
  assert.deepEqual(stood.view.stage.things.token, { at: `p:${TOLLY}`, state: 'pocket' });
  assert.equal(stood.world.story.keepsakes.token.holder, TOLLY);
  const beats = stood.view.beats;
  const away = beats.findIndex(b => b.b === 'thing' && b.id === 'token' && b.state === 'pocket');
  assert.ok(away >= 0 && away < beats.findIndex(b => b.b === 'do' && b.who === TOLLY && b.act === 'haul'));
});

test('two people, one place, and a third who can stand up', () => {
  const g = go(lived(EVENING.replace('bell:sail', 'bell:wait').replace('gate:leave', 'gate:hold')), 'beside/now:watch beside/now:say beside/say:nothing beside/seat:sit', after('under')), one = g.world.story.evening!; assert.deepEqual([one.story, one.club].filter(Boolean).length, 1);
  // From the first evening there is no way to do it. Nobody in it could give up a seat.
  quickly(g.visit('a')); const none = quickly(smallest(g, OUTCOMES, { want: ['story', 'robotics'] })); assert.equal(none.why, 'none'); assert.equal(none.exact, true);
  quickly(g.visit('b')); const v = quickly(smallest(g, OUTCOMES, { want: ['story', 'robotics'] })); assert.equal(v.why, 'found'); assert.equal(v.exact, true); assert.deepEqual(v.finding!.changes.map(c => [c.key, c.to]), [['beside/seat', 'up']]);
  const e = v.finding!.imagined.world.story.evening!; assert.ok(e.story && e.club); assert.deepEqual(e.stayed, [DELL]); assert.ok(went(e, KIT) && went(e, JO) && !went(e, DELL)); assert.match(outcome(question('bus')!, v.finding!.imagined.world), e.six ? /Five of them/ : /Five people/);
  assert.deepEqual(v.finding!.lost, ['bus', 'band'], 'and somebody pays for it'); assert.equal(outcome(question('band')!, v.finding!.imagined.world), 'They used the machine. Dell played at seven, on a pier.');
});

test('what was played goes out over the water, and only somebody awake can send it back', () => {
  const g = go(beside(said({ bell: 'wait' })), 'beside/seat:up beside/seven:play', after('wren')); assert.deepEqual(g.world.story.arg.seven, BELL);
  assert.ok(g.view.beats.some(b => b.b === 'see' && b.text.includes('leave a space for somebody')));
  go(g, 'wren/knock:knock wren/seven:knock', after('under')); assert.equal(g.world.story.flags['evening.lamp'], true);
  const h = go(beside(said({ bell: 'wait' })), 'beside/seat:up beside/seven:not', after('under')); assert.equal(h.world.story.arg.seven, undefined); assert.ok(!h.log.some(c => c.k === 'wren/seven'));
});

test('playing her bell back to her before she has rung it', () => {
  const g = go(beside(said()), 'beside/now:tap beside/now:again', x => x.log.length > 1, () => ({ beats: BELL })); assert.ok(g.view.beats.some(b => b.b === 'say' && /Where did you get that/.test(b.text))); go(g, '', after('wren')); assert.deepEqual(g.world.story.bell, [...KNOCK]);
  // Anything else is only tapping.
  const h = go(beside(said()), 'beside/now:tap', x => x.log.length > 0); assert.ok(!h.view.beats.some(b => b.b === 'say' && /Where did you get that/.test(b.text))); go(h, '', after('wren')); assert.deepEqual(h.world.story.bell, BELL);
});

test('ringing ahead for somebody who swore she wouldn’t', () => {
  const g = go(beside(said({ looks: ['quay', 'dell', 'sock'].map(a => ({ a, w: 9 })) })), 'beside/ten:still beside/over:radio beside/call:call', after('wren')), e = g.world.story.evening!; assert.equal(told(g.world, RUTH, 'ari'), true); assert.ok(e.ari); assert.equal(e.three, 0); assert.equal(e.busLeft, SIX_PM + 23); assert.equal(THREE.length, 3);
});

test('whatever they do, the words hold and everything can be seen and reached from where they are', async () => {
  const views: View[] = [], some: View[] = [], keys = new Set<string>(), th = new Theatre(PIECES), looks = ['quay', 'dell', 'radio', 'chart', 'sock'], see = (v: View) => { keys.add(v.key.split('/')[1].replace(/[~#]\d+/g, '')); views.push(JSON.parse(JSON.stringify(v)) as View); };
  for (let i = 0; i < 90; i++) {
    const p = said({ looks: [0, 1, 2].map(j => ({ a: looks[(i + j * (1 + i % 2)) % 5], w: i })), bell: i % 3 ? 'wait' : 'sail', token: i & 1 ? 'keep' : 'give', gate: i & 2 ? 'hold' : 'leave', radio: { a: i & 4 ? 'ari' : 'off', w: 20 }, told: { late: i % 3 > 0, ari: !!(i & 4) } });
    wander(700 + i, 'beside', (_g, sc) => sc.at(-1) === 'wren', { game: beside(p, 1 + i % 5), check: see, from: i, ...(i % 4 === 1 ? { fixed: { 'beside/seat': 'up' } } : i % 4 === 3 ? { fixed: { 'beside/ten': 'say', 'beside/say': 'offer' } } : {}) });
  }
  assert.deepEqual([...keys].sort(), ['after', 'asked', 'call', 'hold', 'now', 'over', 'rap', 'say', 'seat', 'seven', 'sock', 'ten', 'walk']);
  // Standing the town up for every one of them would take all day, so it's whole evenings, until there's been one of everything.
  const left = new Set(keys); for (let i = 0; i < views.length && (left.size || some.length < 120);) { let j = i + 1; while (j < views.length && views[j].key !== 'beside/now') j++; const run = views.slice(i, j); if (some.length < 120 || run.some(v => left.has(v.key.split('/')[1].replace(/[~#]\d+/g, '')))) { some.push(...run); for (const v of run) left.delete(v.key.split('/')[1].replace(/[~#]\d+/g, '')); } i = j; }
  for (const v of some) await th.watch(v);
  assert.deepEqual([...th.set.missing], [], 'names nobody has given a place to'); assert.deepEqual(th.slips.map(s => `${s.key}: ${s.what}: ${s.detail}`), []);
});
