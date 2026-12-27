// Habits. What somebody did in one life, done again by a stranger in another.
// Every one of these has to change something, cost something, come to nothing
// sometimes, and bring no secret with it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { at } from '../src/core/clock.ts';
import { CAST } from '../src/core/cast.ts';
import { Game, quickly } from '../src/core/game.ts';
import type { Act, Beat, View } from '../src/core/scene.ts';
import { Town } from '../src/core/town/index.ts';
import { HABITS, holds, record } from '../src/content/habits.ts';
import { rig } from '../src/content/rig.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { Theatre } from './theatre.ts';
import { carrying, wander, words } from './wander.ts';

const usable = (v: View): Act[] => v.acts.filter(a => !a.off && !a.meta), plain = (v: View): string => v.key.split('/')[0].replace(/~\d+/, '') + '/' + v.key.split('/')[1].replace(/[~#]\d+/g, '');
/** Do these once each, when they come up. Otherwise do what this person would do. */
function live(g: Game, wants: readonly string[], until: string, seen: string[] = [], most = 400): { log: string[]; seen: string[]; offered: Set<string>; text: string } {
  const todo = [...wants], log: string[] = [], offered = new Set<string>(); let text = '';
  for (let n = 0; n < most; n++) {
    const v = g.view, q = plain(v); text += '\n' + v.beats.map((b: Beat) => ('text' in b && b.text) || '').filter(Boolean).join('\n'); for (const a of v.acts) offered.add(`${q}:${a.id}`);
    if (v.scene === until) return { log, seen, offered, text };
    const can = usable(v), i = todo.findIndex(x => x.startsWith(q + ':') && can.some(a => a.id === x.slice(q.length + 1))), a = i >= 0 ? todo.splice(i, 1)[0].slice(q.length + 1) : can.some(x => x.id === g.suggest()) ? g.suggest() : can[0].id;
    log.push(`${q}:${a}`); g.act(a, can.find(x => x.id === a)!.play ? { beats: [0, 40, 170] } : undefined);
  }
  throw new Error('This never gets to ' + until + ': ' + log.slice(-6).join(' '));
}
const both = (scene: string, habit: string, wants: string[], until: string, seed = 8) => { const plainly = Game.create(rig(), seed, scene), minded = Game.create(rig(), seed, scene, carrying([habit])); return { without: live(plainly, wants, until), with: live(minded, wants, until), plainly, minded }; };
const said = (x: { text: string }, words_: string): boolean => x.text.includes(words_);

const TAUGHT: [habit: string, act: string][] = [['listen', 'nell/look:quay'], ['ask', 'nell/look:dell'], ['ask', 'ruth/gate:mirror'], ['quiet', 'ruth/why:quiet'], ['quiet', 'kit/breath:wait'], ['answer', 'wren/knock:knock'], ['tally', 'nell/look:chart']];
test('remember the light, the wall or the knock at the door that actually taught you', () => {
  for (const pilot of ['wait', 'sail']) for (const token of ['keep', 'give']) {
    const g = Game.create(rig(), 3);
    live(g, ['nell/look:quay', 'nell/bell:' + pilot, 'kit/token:' + token, 'wren/knock:knock'], 'under');
    const detail = token === 'give' ? /answered with the lamp/ : pilot === 'sail' ? /tapped on the wall.*answered on the bed frame/ : /knocked back/;
    const from = usable(g.view).find(a => a.id === 'keep.answer')!.aside!;
    assert.match(from, detail);
    g.act('keep.answer'); g.act('keep.listen');
    const h = g.world.story.habits.find(h => h.id === 'answer')!;
    assert.equal(from, 'Answer a knock. ' + h.learned.from);
    h.learned.from = 'Somebody knocked, and you knocked back.';
    assert.match(record(g.world, 'answer'), detail, 'the old entry can still be read');
    g.act('wren18');
    const shift = live(g, [], 'under');
    assert.ok([...shift.offered].some(x => x.endsWith(':feet')));
    assert.match(record(g.world, 'listen'), /You haven’t tried it since/);
  }
});
test('each one is learned by doing something, once, and only by doing it', () => {
  for (const [habit, act] of TAUGHT) {
    const g = Game.create(rig(), 3), l = live(g, ['ruth/gate:hold', act].slice(act === 'ruth/gate:mirror' ? 1 : 0), 'under'); assert.ok(l.log.includes(act), `${act} can be done`);
    const got = usable(g.view).filter(a => a.id.startsWith('keep.')).map(a => a.id.slice(5)); assert.ok(got.includes(habit), `${act} teaches ${habit}, not ${got}`);
    for (const other of got) assert.ok(TAUGHT.some(([h, a]) => h === other && l.log.includes(a)), `${other} is on offer, and nothing they did would teach it: ${l.log}`);
  }
  const none = Game.create(rig(), 3); live(none, [], 'under'); for (const a of none.view.acts.filter(a => a.id.startsWith('keep.'))) assert.ok(HABITS.find(h => 'keep.' + h.id === a.id)!.from(none.world), 'nothing is offered that was not done');
});

test('listening finds the boy a long way down the sand, and costs the last song', () => {
  const r = both('dell3', 'listen', ['dell3/end:feet', 'dell3/wade:fetch'], 'under');
  assert.ok(r.with.log.includes('dell3/end:feet')); assert.ok(!r.without.offered.has('dell3/end:feet'), 'nobody else would think of it');
  assert.equal(r.minded.world.story.flags['d.found'], 'me'); assert.equal(r.plainly.world.story.flags['d.found'], 'pim');
  assert.equal(r.plainly.world.story.flags['d.end'], 'more'); assert.equal(r.minded.world.story.flags['d.end'], 'child', 'you cannot be in both places'); assert.ok(!said(r.with, 'one more, sitting in the river'), 'so the last song goes unplayed');
  const child = Number(r.minded.world.story.flags['d.child']); assert.ok(r.minded.world.town.person(child)!.memories.some(m => m.with === 12 || m.tone > 80), 'the child has it for good');
});
test('and there are times when there is nobody to hear', () => {
  for (const [scene, act, until] of [['gus1', 'gus1/nell:feet', 'gus2'], ['gus3', 'gus3/sit:feet', 'under'], ['dell1', 'dell1/porch:feet', 'dell2'], ['pim1', 'pim1/ten:feet', 'pim2']] as const) {
    const r = both(scene, 'listen', [act], until), h = r.minded.world.story.habits[0]; assert.ok(r.with.log.includes(act), act); assert.ok(h.tried > 0 && h.cost > 0, `${act} costs something`); assert.equal(h.found ?? 0, 0, `${act}: nobody is there`); assert.match(record(r.minded.world, 'listen'), /Nothing came of it\.$/);
  }
});
test('listening to the engine saves it, and the meeting loses its best argument', () => {
  const r = both('pim2', 'listen', ['pim2/off:feet'], 'pim3'); assert.equal(r.plainly.world.story.flags['p.broke'], true); assert.equal(r.minded.world.story.flags['p.broke'], undefined);
  assert.ok(said(r.without, 'She did break down this morning')); assert.ok(!said(r.with, 'She did break down this morning'));
});
test('asking who else is waiting takes the time of somebody who was', () => {
  const r = both('pim2', 'ask', ['who', 'works', 'night', 'dad', 'astley', 'nell'].map(x => 'pim2/round:' + x), 'pim3'); assert.ok(r.with.log.includes('pim2/round:who')); const asked = (l: string[]) => l.filter(x => x.startsWith('pim2/round:') && !/who|cards/.test(x)).length;
  assert.equal(asked(r.with.log), asked(r.without.log) - 1, 'one person who was not asked for a lamp'); const cards = String(r.minded.world.story.flags['p.cards']).split(' ').map(Number); assert.ok(cards.length);
  for (const x of cards) { const v = r.minded.world.town.person(x)!; assert.ok(said(r.with, `${v.first} ${v.last}`), 'they are read out by name'); assert.ok(x > 64, 'and nobody wrote them'); }
});
test('the island plane really does go out in time, if somebody thought to ask who was waiting for it', () => {
  const leaves = (habits: string[]): number => {
    const g = Game.create(rig(), 8, 'gus1', carrying(habits)); for (let n = 0; n < 60 && g.view.key !== 'gus1/linger'; n++) { const can = usable(g.view), q = plain(g.view); g.act(q === 'gus1/paper' && can.some(a => a.id === 'who') ? 'who' : can.some(a => a.id === g.suggest()) ? g.suggest() : can[0].id, { beats: [0, 40, 170] }); }
    const t = (g.world.town as unknown as { raw: Town }).raw.clone(), from = t.now; for (let d = 0; d < 60; d++) { t.advance(from + d * 1440); const o = t.works.orders().find(x => x.id === 1) as { done?: number; due: number } | undefined; if (o?.done) return Math.round((o.done - o.due) / 1440); } return Infinity;
  };
  const late = leaves([]), asked = leaves(['ask']); assert.ok(late > 0, `it would have been ${late} days late`); assert.ok(asked <= 0, `and it was not: ${asked}`);
});
test('leaving a silence alone, and who will not be drawn', () => {
  const g = Game.create(rig(), 8, 'pim1', carrying(['quiet'])), l = live(g, ['pim1/ten:wait'], 'pim2'); assert.ok(said(l, 'I can do this till Easter.')); assert.equal(g.world.story.habits[0].found ?? 0, 0, 'Nell has been at it longer');
  const r = both('pim2', 'quiet', ['pim2/close:wait'], 'pim3'); assert.ok(r.with.log.includes('pim2/close:wait')); const up = r.minded.world.story.flags['p.stood']; if (up) assert.ok(said(r.with, 'I live on the other side.')); else assert.ok(said(r.with, 'If nobody’s got anything else.'));
});
test('answering is not always wanted', () => {
  const r = both('gus1', 'answer', ['gus1/hands:me', 'gus1/back:back'], 'gus2'); assert.ok(r.with.log.includes('gus1/back:back')); assert.equal(r.minded.world.story.habits[0].found ?? 0, 0, 'nobody knocks back at Hollis Crane'); assert.ok(!r.with.offered.has('gus1/clock:fast') || r.with.log.length !== r.without.log.length, 'and something else goes unasked');
  const d = both('dell3', 'answer', ['dell3/reply:back'], 'under'); assert.ok(d.with.log.includes('dell3/reply:back')); assert.notEqual(d.minded.world.story.flags['d.end'], 'more', 'the tide does not wait for it');
});
test('counting: what it is right about, and who it embarrasses', () => {
  const r = both('pim1', 'tally', ['pim1/ten:count'], 'pim2'), n = Number(r.minded.world.story.flags['p.counted']); assert.ok(n > 0);
  const really = r.minded.world.town.events({ kinds: ['missed'], until: at(20, 64) + 1090, limit: 100_000 }).filter(e => e.note?.startsWith('the 6:10')).length; assert.equal(n, really, 'the marks are the people who really missed it');
});
test('nobody has to learn anything', () => {
  const g = Game.create(rig(), 3); live(g, ['nell/look:quay', 'nell/look:dell', 'ruth/why:quiet'], 'gus2'); assert.deepEqual(g.world.story.active, []); assert.ok(!g.view.acts.some(a => a.habit));
});
test('only two can be carried, one can be put down, and what was put down is still there', () => {
  const g = Game.create(rig(), 3); live(g, ['nell/look:quay', 'nell/look:dell', 'ruth/why:quiet', 'wren/knock:knock', 'kit/breath:wait'], 'under'); const keeps = () => usable(g.view).filter(a => a.id.startsWith('keep.')).map(a => a.id);
  assert.ok(keeps().length >= 3, String(keeps())); const [one, two, three] = keeps(); g.act(one); g.act(two); assert.deepEqual(keeps(), [], 'two pockets'); assert.ok(g.view.acts.find(a => a.id === three)!.off);
  const put = 'let.' + one.slice(5), a = usable(g.view).find(x => x.id === put)!; assert.match(a.aside!, /You haven’t tried it since\.$/, 'and it says where it came from'); g.act(put); assert.ok(!holds(g.world, one.slice(5))); assert.ok(keeps().includes(one) && keeps().includes(three)); g.act(three); assert.deepEqual(g.world.story.active, [two.slice(5), three.slice(5)]);
});
test('it belongs to the history that learned it', () => {
  const g = Game.create(rig(), 3); live(g, ['nell/look:quay'], 'under'); const here = g.log.length; g.act('keep.listen'); live(g, ['gus1/early:feet'], 'gus2'); const a = g.digest('a'); assert.ok(g.world.story.habits[0].tried > 0);
  const b = quickly(g.fork(here, 'Never heard them')); assert.ok(!holds(g.world, 'listen')); const l = live(g, ['gus1/early:feet'], 'gus2'); assert.ok(!l.offered.has('gus1/early:feet'), 'a sibling has never heard of it'); assert.deepEqual(g.world.story.habits, []);
  quickly(g.visit('a')); assert.equal(g.digest('a'), a, 'and the first one has not moved'); assert.ok(holds(g.world, 'listen')); assert.equal(g.lived(b).story.habits.length, 0);
});
test('take away what taught it, and it is gone from everything after', () => {
  // Only one thing on this evening teaches it: nobody asks her why she is holding the bus. If she never holds it, nobody does not ask.
  const g = Game.create(rig(), 3), other = (q: string) => usable(g.view).find(a => a.id !== 'wait' && plain(g.view) === q)?.id;
  for (let n = 0; n < 90 && g.view.scene !== 'gus2'; n++) {
    const q = plain(g.view), can = usable(g.view).map(a => a.id), do_ = q === 'under/drift' ? (!g.world.story.flags['w18.done'] ? 'wren18' : can.includes('keep.quiet') ? 'keep.quiet' : 'gus') : q === 'ruth/gate' ? 'hold' : q === 'ruth/why' ? 'quiet' : q === 'kit/breath' || q === 'wren18/lesson' ? other(q) : q === 'gus1/sleeper' && can.includes('wait') ? 'wait' : undefined;
    g.act(do_ && can.includes(do_) ? do_ : can.includes(g.suggest()) ? g.suggest() : can[0]);
  }
  assert.equal(g.world.story.habits[0]?.learned.from, 'Nobody asked, and you didn’t say.'); assert.ok(g.log.some(c => /^gus1\/sleeper/.test(c.k) && c.a === 'wait')); const a = g.digest('a');
  const x = quickly(g.imagine({ 'ruth/gate': 'leave' }, (_w, scene) => scene === 'gus2')); assert.ok(!x.log.some(c => c.a === 'keep.quiet')); assert.deepEqual(x.world.story.habits, []); assert.ok(!x.log.some(c => /^gus1\/sleeper/.test(c.k) && c.a === 'wait'), 'and nobody lets the quiet go on in the morning'); assert.equal(g.digest('a'), a);
});
test('put it all back together from what was written down', () => {
  const g = Game.create(rig(), 3); live(g, ['nell/look:quay', 'nell/look:chart'], 'under'); g.act('keep.listen'); if (usable(g.view).some(a => a.id === 'keep.tally')) g.act('keep.tally'); live(g, ['gus1/early:feet', 'gus1/sleeper:count'], 'gus3');
  const again = quickly(Game.open(rig(), JSON.parse(JSON.stringify(g.save())))); assert.equal(again.digest('a'), g.digest('a')); assert.deepEqual(again.world.story.habits, g.world.story.habits);
});

// Nobody can say a name they have not been told, or be sure of something they have not seen, because of who somebody else used to be.
const NAMES = CAST.filter(p => p.first.length > 2).map(p => ({ id: p.id, first: p.first })), PAIRS = HABITS.flatMap((a, i) => HABITS.slice(i + 1).map(b => [a.id, b.id]));
/** Names a person has every reason to know before the scene begins. */
const KNOWN = ['dell2/round:who Linus'];
const ROUTES: [from: string, until: string][] = [['gus1', 'gus3'], ['gus3', 'under'], ['thea', 'under'], ['dell1', 'dell3'], ['dell3', 'under'], ['pim1', 'life']];
for (const [from, until] of ROUTES) test(`${from}: whichever two are carried, the words hold, and nothing private comes with them`, () => {
  const taken = new Set<string>();
  PAIRS.forEach((pair, i) => {
    let scene = '', met = new Set<number>(), heard = '';
    const w = wander(900 + i * 31, from, (_g, sc) => sc.at(-1) === until, { habits: pair, most: 700, check: v => {
      if (v.scene !== scene) { scene = v.scene; met = new Set(); heard = ''; } if (scene === 'under') return;
      for (const id of Object.keys(v.stage.cast)) met.add(Number(id)); heard += ' ' + words({ ...v, acts: v.acts.filter(a => !a.habit) }).join(' ');
      for (const a of v.acts.filter(a => a.habit)) {
        assert.ok(pair.includes(a.habit!), `${v.key}:${a.id} is not one of ${pair}`); assert.ok(!a.weigh, `${v.key}:${a.id} is a look, not a decision`);
        for (const n of NAMES) if (new RegExp(`\\b${n.first}\\b`).test(`${a.say} ${a.aside ?? ''}`)) assert.ok(met.has(n.id) || new RegExp(`\\b${n.first}\\b`).test(heard) || KNOWN.includes(`${plain(v)}:${a.id} ${n.first}`), `${v.key}:${a.id} names ${n.first}, whom they have not met: ${a.say}. ${a.aside ?? ''}`);
      }
    } });
    for (const c of w.game.log) taken.add(c.k.replace(/[~#]\d+/g, '') + ':' + c.a);
  });
  assert.ok(taken.size > 10);
});
test('everything a habit offers can be seen and reached from where they are standing', async () => {
  const views: View[] = [], th = new Theatre(PIECES); const RUNS: [string, string, string[], number][] = [['gus1', 'gus3', ['ask', 'answer'], 5], ['gus1', 'gus2', ['listen', 'tally'], 6], ['dell2', 'under', ['listen', 'tally'], 7], ['dell3', 'under', ['answer', 'quiet'], 8], ['pim1', 'life', ['answer', 'quiet'], 9], ['pim1', 'life', ['ask', 'listen'], 10], ['pim1', 'pim3', ['hands', 'tally'], 11]];
  for (const [from, until, habits, seed] of RUNS) wander(seed, from, (_g, sc) => sc.at(-1) === until, { habits, most: 700, check: v => views.push(JSON.parse(JSON.stringify(v)) as View) });
  for (const v of views) await th.watch(v); assert.deepEqual([...th.set.missing], [], 'names nobody has given a place to'); assert.deepEqual([...new Set(th.slips.map(s => `${s.key}: ${s.what}: ${s.detail}`))], []);
});
test('what Nell never found out is different depending on what she did, and only comes up if nobody helps', () => {
  const told = new Set<string>();
  for (const [bell, token] of [['wait', 'give'], ['wait', 'keep'], ['sail', 'give'], ['sail', 'keep']]) {
    const g = Game.create(rig(), 8), wants = ['nell/bell:' + bell, 'kit/token:' + token, 'kit/breath:wait']; live(g, wants, 'under', [], 200); g.act('keep.quiet');
    const route: Record<string, string> = { 'under/drift': '', 'pim2/crabs': 'front' }, todo = ['pim2/round:nell', 'pim3/walk:bench', 'pim3/bench:wait']; let text = '';
    for (let n = 0; n < 700 && g.view.scene !== 'life'; n++) {
      const v = g.view, q = plain(v), can = usable(v), ids = can.map(a => a.id); if (v.scene === 'pim3') text += v.beats.map(b => ('text' in b && b.text) || '').join('\n');
      const i = todo.findIndex(x => x.startsWith(q + ':') && ids.includes(x.slice(q.length + 1))), a = i >= 0 ? todo.splice(i, 1)[0].slice(q.length + 1) : route[q] && ids.includes(route[q]) ? route[q] : q === 'under/drift' ? ['gus', 'dell', 'pim', 'run'].find(x => ids.includes(x))! : ids.includes(g.suggest()) ? g.suggest() : ids[0]; g.act(a);
    }
    const e = g.world.story.evening!, jo = e.crossed === 8; assert.deepEqual(todo, [], `${bell} ${token}: she never gets to sit down with her`); told.add(text);
    assert.match(text, e.late ? (jo ? /I think it was for me/ : /I’d have gone \*back\*/) : jo ? /one I can rub out/ : /You might have \*said\*/, `${bell} ${token}`);
  }
  assert.equal(told.size, 4);
});
