// The table at the bottom of the river, sat at by people who mean it and by
// people who don't. Nothing anybody does there may leave a mark in Bellwether.
import test from 'node:test';
import assert from 'node:assert/strict';
import { smallest } from '../src/core/butterfly.ts';
import { castId } from '../src/core/cast.ts';
import { pick, roll } from '../src/core/dice.ts';
import { quickly, Game } from '../src/core/game.ts';
import type { View } from '../src/core/scene.ts';
import { Desk, type Laid, type Leave } from '../src/content/bench.ts';
import { outcome, OUTCOMES, question } from '../src/content/goals.ts';
import { Host } from '../src/play/host.ts';
import { linesOf, pairOf } from '../src/play/print.ts';
import { PIECES } from '../src/render/pieces/index.ts';
import { EVERY, straight } from './histories.ts';
import { Theatre } from './theatre.ts';
import { rig, wander, words } from './wander.ts';

const WRONG = /undefined|NaN|\[object|null|  |‘‘|’’|\bsomeone\b|\.\.(?!\.)|’s’s|, \.|“”|\?\?|\bnobody couldn/i;
const KINDS = ['ask', 'keep', 'record', 'belief', 'rule', 'had', 'hadnt', 'changed', 'gain', 'loss', 'took', 'same', 'guess', 'proof'];
/** Everything a view of the table has to be, whoever is looking. */
function sound(v: View): View {
  // Nobody is anybody here, but for two minutes on a platform.
  const teo = v.who === 18 && v.stage.place === 'station' && !v.pair; assert.ok(teo || v.who === 0, `${v.key}: somebody is ${v.who}`); assert.ok(v.acts.length > 0, v.key); assert.equal(new Set(v.acts.map(a => a.id)).size, v.acts.length, `${v.key}: ${v.acts.map(a => a.id)}`); assert.equal(new Set(v.acts.map(a => `${a.say}|${a.aside ?? ''}`)).size, v.acts.length, `${v.key} says the same thing twice: ${v.acts.map(a => a.say).join(' / ')}`);
  const notes = v.beats.flatMap(b => b.b === 'note' ? b.rows : []); for (const r of notes) { assert.ok(KINDS.includes(r.k)); assert.ok(r.text.length > 0, v.key); } if (v.pair) { assert.ok(v.pair.was && v.pair.now); assert.equal(v.pair.stage.place, v.stage.place); assert.equal(v.pair.stage.you.mark, v.stage.you.mark); assert.equal(v.pair.stage.t, v.stage.t); assert.ok(pairOf(v.pair).length); } else assert.ok(teo || v.stage.note?.length || v.key.startsWith('bench/table'), `${v.key} has nothing on it to read`);
  for (const w of [...words(v), ...notes.map(r => r.text), ...(v.pair ? [v.pair.was, v.pair.now] : []), ...linesOf(v.beats, p => `n${p}`).map(l => l.text)].filter(Boolean)) { assert.doesNotMatch(w, WRONG, `${v.key}: ${w}`); assert.ok(w.length < 230, `${v.key} goes on: ${w}`); }
  for (const a of v.acts) assert.ok(a.on && a.how, `${v.key}/${a.id} is nowhere`); return v;
}
const sit = (g: Game, laid: Laid = {}) => { const d = new Desk(g, laid); sound(quickly(d.open())); return d; }, stays = (r: View | Leave): View => { if ('k' in r) throw new Error('Got up: ' + r.k); return sound(r); };
const say = (d: Desk, ...acts: string[]): View => { let v = d.view; for (const a of acts) v = stays(quickly(d.answer(a))); return v; }, can = (v: View) => v.acts.filter(a => !a.off).map(a => a.id);
/** Straight to the end of whatever is being shown. */
const skip = (d: Desk): View => { for (let i = 0; d.view.key.startsWith('bench/watch'); i++) { assert.ok(i < 40); say(d, can(d.view).includes('all') ? 'all' : 'on'); } return d.view; };
const rows = (v: View) => v.stage.note ?? [];
const SOME = [3, 20, 47, 71, 86, 102, 119, 140].map(i => straight(EVERY[i], i + 1));

test('everything on the table can be followed back to the first thing it hung on, and forward again', () => {
  let long = 0, turns = 0;
  for (const g of SOME) for (const q of OUTCOMES.filter(q => q.settled(g.world))) {
    const d = sit(g, { at: q.id }); assert.ok(rows(d.view).some(r => r.k === 'record' && r.text === outcome(q, g.world)), q.id);
    let v = say(d, 'thread'), n = 0; const seen: string[] = [], links = q.thread(g.world); assert.equal(rows(v)[0].text, outcome(q, g.world));
    while (can(v).includes('earlier')) { seen.push(rows(v)[0].text); v = say(d, 'earlier'); n++; if (can(v).includes('knew')) { v = say(d, 'knew'); assert.ok(rows(v).length > 1, `${q.id}: ${rows(v)[0].text}: nothing to go on`); assert.ok(!can(v).includes('knew')); } assert.ok(n < 30); }
    assert.equal(n, links.length); assert.equal(rows(v)[0].text, links[n - 1]?.say ?? outcome(q, g.world)); long = Math.max(long, n); turns += v.acts.filter(a => a.id.startsWith('if.')).length;
    while (can(v).includes('later')) { v = say(d, 'later'); n--; assert.equal(rows(v)[0].text, seen[n]); } assert.equal(n, 0); assert.equal(say(d, 'desk').key.split('#')[0], 'bench/thing');
  }
  assert.ok(long >= 5, `the longest had ${long} steps in it`); assert.ok(turns > 10);
});

test('what the table finds is what the search finds, and it says what it cost', () => {
  let none = 0, free = 0, dear = 0;
  for (const g of SOME) for (const q of OUTCOMES.filter(q => q.settled(g.world) && !q.met(g.world))) {
    const d = sit(g, { at: q.id }), v = quickly(smallest(g, OUTCOMES, { want: [q.id] })); say(d, 'find'); if (!v.finding) { none++; assert.match(d.view.key, /^bench\/none/); assert.ok(rows(d.view).some(r => r.k === 'proof')); continue; }
    const f = v.finding; for (let i = 0; i < f.changes.length; i++) { assert.ok(d.view.pair, `${q.id} ${i}`); assert.equal(d.view.pair!.k, 'changed'); assert.notEqual(d.view.pair!.was, d.view.pair!.now); if (i + 1 < f.changes.length) say(d, 'on'); }
    say(d, 'on'); assert.equal(d.view.pair!.k, 'gain'); assert.equal(d.view.pair!.now, outcome(q, f.imagined.world)); const e = skip(d), lost = f.lost;
    for (const id of lost) assert.ok(rows(e).some(r => r.k === 'loss' && r.text === outcome(question(id)!, f.imagined.world)), `${q.id} hid ${id}`);
    assert.equal(rows(e).filter(r => r.k === 'changed').length, f.changes.length); if (lost.length) { dear++; assert.equal(rows(e).filter(r => r.k === 'loss').length, lost.length); } else { free++; assert.ok(rows(e).some(r => r.k === 'loss' && /^Nothing/.test(r.text))); }
    assert.equal(can(e).includes('tie'), v.ties.length > 0); const proof = say(d, 'how'); assert.match(rows(proof)[0].text, /histories/); assert.equal(rows(proof).length, 1 + (v.layers.length - 1) + (v.ties.length ? 1 : 0) + (f.changes.length > 1 ? 1 : 0) + 1);
  }
  assert.ok(free > 3 && dear > 3, `${none} could not be done, ${free} cost nothing here, ${dear} did`);
});

test('two pictures of the same minute never look the same when somebody did something else', () => {
  for (const g of SOME) for (const q of OUTCOMES.filter(q => q.settled(g.world) && !q.met(g.world) && !q.quiet)) {
    const d = sit(g, { at: q.id }); say(d, 'find'); if (!d.view.pair) continue;
    for (let i = 0; i < 40 && d.view.pair; i++) {
      const { stage: a, pair: b } = d.view, look = (s: typeof a) => JSON.stringify([Object.entries(s.cast).map(([p, c]) => [p, c.mark, c.act, c.stance]), s.things, Object.entries(s.rides).map(([k, r]) => [k, s.t < r.leaves ? 'before' : s.t >= r.arrives ? 'after' : 'on it']), Object.fromEntries(Object.entries(s.sets).filter(([k]) => k !== 'memory' && k !== 'thread'))]);
      if (b.k !== 'same') assert.notEqual(look(a), look(b.stage), `${b.was} / ${b.now} at ${a.t % 1440}`); if (!can(d.view).includes('on')) break; say(d, 'on');
    }
  }
});

test('what is protected stays as it was, and what stops it can be let go one at a time', () => {
  const g = straight(['wait', 'keep', 'hold', 'freight', 'freight', 'stay'], 3), d = sit(g, { at: 'story' }); say(d, 'keep'); assert.ok(rows(d.view).some(r => r.k === 'keep')); say(d, 'table', 'robotics', 'find');
  assert.match(d.view.key, /^bench\/none/, 'there is one seat, and he is in it'); assert.ok(can(d.view).includes('keep.story'));
  const e = (say(d, 'keep.story'), skip(d)); assert.ok(rows(e).some(r => r.k === 'loss' && r.text === question('story')!.no)); const again = say(d, 'not.story'); assert.match(again.key, /^bench\/none/);
  // Nobody else can be asked, and then somebody can.
  const w = sit(straight(['sail', 'give', 'leave', 'freight', 'freight', 'stay'], 3)); say(w, 'who', 'late', 'table', 'child', 'find'); assert.match(w.view.key, /^bench\/none/, 'nobody on the old evening could have got her there'); const v = say(w, `out.${castId('wren')}`); assert.ok(v.pair, 'and she could');
});

test('the inheritance: with the old evening left alone there is still an afternoon to be had, and sometimes there is not', () => {
  let easier = 0, needed = 0;
  for (const g of SOME) for (const id of ['freight', 'show', 'apprentice', 'child']) {
    if (question(id)!.met(g.world)) continue; const any = sit(g, { at: id }), late = sit(g, { at: id }); say(any, 'find'); say(late, 'table', 'who', 'old', 'table', id, 'find'); const open = !any.view.key.startsWith('bench/none'), shut = !late.view.key.startsWith('bench/none');
    if (open && shut) easier++; if (open && !shut) needed++; if (shut) for (const r of rows(skip(late)).filter(r => r.k === 'changed')) assert.match(r.text, /^(Wren|Hollis) /);
  }
  assert.ok(easier > 5, `${easier} could be done that afternoon, ${needed} only on the evening`);
});

test('somebody’s own idea is lived through as given, and a guess is said back without being marked', () => {
  const g = straight(['sail', 'give', 'leave', 'show', 'show', 'stay'], 3), d = sit(g, { at: 'freight' }), hollis = castId('hollis'); say(d, 'idea', `p${hollis}`, 'wren18/hollis=quick'); const e = skip(d);
  assert.ok(rows(e).some(r => r.k === 'loss' && r.text === question('sound')!.no)); assert.ok(!rows(e).some(r => r.k === 'gain'), 'it was not Hollis'); assert.ok(can(e).includes('find')); assert.ok(!rows(e).some(r => r.k === 'guess'));
  const f = (say(d, 'find'), skip(d)); assert.ok(rows(f).some(r => r.k === 'gain')); assert.ok(rows(f).some(r => r.k === 'guess' && r.text === 'Hollis.')); assert.ok(!/wrong|right|correct/i.test(rows(f).map(r => r.text).join(' ')));
  // Two people at once, picked one after the other.
  const two = sit(g, { at: 'story' }); say(two, 'idea', 'nobody'); skip(two); say(two, 'leave', 'idea', `p${castId('nell')}`, 'nell/bell=wait'); skip(two); say(two, 'and', `p${castId('kit')}`, 'kit/token=keep'); assert.equal(rows(skip(two)).filter(r => r.k === 'changed').length, 2); assert.ok(can(two.view).includes('find'), 'it can be asked whether less would do');
});

test('looking can be stopped, says so, and can go on', () => {
  const g = straight(['wait', 'give', 'hold', 'workshop', 'workshop', 'home'], 2), d = sit(g, { want: ['freight', 'show', 'train'] }), it = d.answer('find'); let n = 0, r = it.next(), last = '';
  while (!r.done) { last = r.value.say ?? ''; if (++n === 12) d.halted = true; r = it.next(); } assert.match(last, /done differently|Looking/);
  const v = stays(r.value); assert.match(v.key, /^bench\/(none|watch)/); if (v.key.startsWith('bench/none')) { assert.ok(can(v).includes('more')); assert.ok(rows(v).some(x => /There are more/.test(x.text))); } else { skip(d); say(d, 'how'); assert.ok(rows(d.view).some(x => /more to try/.test(x.text))); }
});

test('already, not yet and a changed history are three different answers, none of them a failed search', () => {
  const g = Game.create(rig(), 3);
  while (g.view.scene !== 'under') g.act(g.suggest());
  const early = sit(g, { want: ['freight'] }), v = say(early, 'find');
  assert.match(rows(v).at(-1)!.text, /haven’t got that far/);
  assert.deepEqual(can(v), ['table', 'up']);
  assert.match(say(early, 'table').key, /^bench\/table/);
  const later = straight(['sail', 'give', 'leave', 'freight', 'freight', 'stay'], 3);
  assert.ok(question('freight')!.met(later.world));
  const already = say(sit(later, { want: ['freight'] }), 'find');
  assert.match(rows(already).at(-1)!.text, /happened that way/);
  assert.deepEqual(can(already), ['table', 'up']);
  const stale = sit(later, { want: ['child'] }), it = stale.answer('find');
  assert.ok(!it.next().done);
  later.act('shelf');
  const moved = stays(quickly(it));
  assert.match(rows(moved).at(-1)!.text, /history moved on/);
  assert.deepEqual(can(moved), ['up']);
  assert.deepEqual(quickly(stale.answer('up')), { k: 'up' });
  assert.equal(later.found.length, 0);
});

test('finding a way before stopping is not an exhaustive comparison, and the player can continue', () => {
  const g = straight(['sail', 'give', 'leave', 'freight', 'freight', 'stay'], 3);
  const d = sit(g, { want: ['story'] }), it = d.answer('find');
  for (let i = 0; i < 4; i++) assert.ok(!it.next().done);
  d.halted = true;
  stays(quickly(it));
  const partial = skip(d);
  assert.match(partial.key, /^bench\/after/);
  assert.ok(can(partial).includes('in') && can(partial).includes('more'));
  assert.match(rows(partial)[0].text, /There are more to try/);
  assert.equal(g.found.length, 0);
  say(d, 'more');
  const complete = skip(d);
  assert.ok(can(complete).includes('in') && !can(complete).includes('more'));
  assert.doesNotMatch(rows(say(d, 'how')).map(r => r.text).join(' '), /more to try|so far/);
  const r = quickly(d.answer('in')) as Extract<Leave, { k: 'in' }>;
  assert.ok(question('story')!.met(r.imagined.world));
});

test('walking into a found history makes it the one that is happening, and the first is where it was', () => {
  const g = straight(['sail', 'give', 'leave', 'freight', 'freight', 'stay'], 6), first = g.here, before = g.digest(), d = sit(g, { at: 'child' }); say(d, 'find'); skip(d); const r = quickly(d.answer('in')) as Extract<Leave, { k: 'in' }>; assert.equal(r.k, 'in');
  const now = quickly(g.adopt(r.imagined, 'x')); assert.equal(g.here, now); assert.ok(question('child')!.met(g.world)); quickly(g.visit(first)); assert.equal(g.digest(), before); assert.ok(!question('child')!.met(g.world));
  // And then there are two, and either can be put next to the other.
  const e = sit(g); say(e, 'beside'); assert.ok(can(e.view).includes(now)); say(e, now); assert.ok(e.view.pair); const end = skip(e); assert.ok(rows(end).some(x => x.k === 'gain')); assert.ok(!can(end).includes('find')); assert.deepEqual(quickly(e.answer('in')), { k: 'visit', id: now });
});

test('an evening is enough to sit down with, and so is one seen again from the roof', () => {
  const g = wander(5, 'nell', (_, s) => s.at(-1) === 'under').game; assert.ok(Desk.ready(g.world)); const d = sit(g); assert.ok(can(d.view).includes('story') && !can(d.view).includes('freight')); assert.ok(!can(d.view).includes('end'));
  const roof = wander(9, 'beside', (_, s) => s.at(-1) === 'under').game; if (Desk.ready(roof.world)) { const b = sit(roof, { at: 'bus' }); while (can(b.view).includes('earlier')) say(b, 'earlier'); }
  const fresh = straight(EVERY[0], 1); assert.ok(Desk.ready(fresh.world));
});

test('somebody who does not know what is good for them can do nothing here that shows upstairs', () => {
  const been = new Set<string>(); let left = 0, steps = 0;
  for (const [i, g] of [SOME[1], SOME[4], SOME[6]].entries()) {
    const all = g.list().map(h => [h.id, g.digest(h.id)] as const), log = JSON.stringify(g.log); let d = sit(g, i === 1 ? { want: ['robotics', 'freight'], keep: [] } : {});
    for (let n = 0; n < 260; n++) { const v = d.view, a = pick(can(v), i + 1, 'table', n); been.add(v.key.split('/')[1].replace(/#\d+/, '') + '=' + a.replace(/[.\d].*$|=.*$/, '')); steps++; if (v.acts.some(x => x.id === a && x.meta)) continue; /* A door, and not the table's to open. test/unravel.test.ts goes through it. */ const r = quickly(d.answer(a)); if ('k' in r) { left++; d = sit(g, roll(2, i + 1, 'laid', n) ? { at: pick(OUTCOMES.filter(q => q.settled(g.world)), i + 1, 'at', n).id } : {}); } else sound(r); }
    assert.equal(JSON.stringify(g.log), log); for (const [id, was] of all) assert.equal(g.digest(id), was);
  }
  assert.ok(left > 3 && been.size > 45, `${steps} steps, ${been.size} different things done, got up ${left} times`);
});

test('every spot anybody is stood in, to look at it, has a view', { timeout: 240_000 }, async () => {
  // Doors, trains and wards are all somewhere. What is looked at has to be in the picture, or there's no telling two of them apart.
  const th = new Theatre(PIECES), seen = new Set<string>(); let n = 0;
  for (const g of [SOME[0], SOME[2], SOME[5]]) for (const q of OUTCOMES.filter(q => q.settled(g.world) && !q.quiet)) {
    const d = sit(g, { at: q.id }), look = async (v: View) => { if (v.stage.place === 'under') return; const k = `${v.stage.place} ${v.stage.you.mark} ${v.stage.you.look} ${v.stage.t % 1440}`; if (seen.has(k)) return; seen.add(k); n++; await th.watch({ ...v, acts: v.acts.filter(a => a.on !== 'me').map(a => ({ ...a, how: 'look' as const })) }); }; say(d, 'thread'); await look(d.view); while (can(d.view).includes('earlier')) { say(d, 'earlier'); await look(d.view); }
    say(d, 'desk', 'find'); while (d.view.pair) { await look(d.view); await look({ ...d.view, stage: d.view.pair.stage }); say(d, 'on'); }
  }
  assert.deepEqual([...th.set.missing], []); assert.deepEqual(th.slips.map(s => `${s.what}: ${s.key}: ${s.detail}`), []); assert.ok(n > 30, `${n} views`);
});

test('through the page’s own door: sit down, stop a long look, walk into what was found, and go back', async () => {
  const g = straight(['sail', 'keep', 'leave', 'freight', 'workshop', 'home'], 6), h = new Host(), said: string[] = []; const plain = await h.ask({ k: 'open', doc: g.save(), shelves: g.shelves() }), was = await h.ask({ k: 'digest' }); assert.equal(plain.desk, undefined);
  let f = await h.ask({ k: 'desk' }); assert.equal(f.desk, true); assert.equal(f.view.scene, 'bench'); assert.equal(f.here, plain.here); sound(f.view); const thing = OUTCOMES.find(q => !q.quiet && q.settled(g.world) && !q.met(g.world) && f.view.acts.some(a => a.id === q.id))!.id;
  const go = async (a: string, id = 0, step?: (n: number, of: number, say?: string) => void) => { const x = await h.ask({ k: 'desk', a }, id, step); for (const p of Object.keys(x.view.stage.cast)) assert.ok(x.people[Number(p)], `nobody said who ${p} is`); return f = x; };
  // Somebody who has had enough of looking gets told how far it had got, and can go on from there. Two things that never come together, and one from years later, take every history there is, so there is time to say so.
  await go('up'); f = await h.ask({ k: 'desk', open: { want: ['story', 'robotics', 'freight'] } }); await go('find', 7, (n, of, say) => { said.push(`${n}/${of} ${say}`); h.stop(7); }); assert.ok(said.length > 0); assert.match(said[0], /done differently|Looking/); assert.match(f.view.key, /bench\/none/); assert.match(f.view.stage.note!.at(-1)!.text, /so far/);
  await go('more'); assert.match(f.view.key, /bench\/none/); assert.match(f.view.stage.note!.at(-1)!.text, /^No\. There are .+ ways it could have gone/); await go('up');
  f = await h.ask({ k: 'desk' }); await go(thing); await go('find'); for (let i = 0; !f.view.key.startsWith('bench/after'); i++) { assert.ok(i < 40, f.view.key); await go(f.view.acts.some(a => a.id === 'all') ? 'all' : 'on'); }
  // Getting up leaves everything where it was. Walking in does not.
  const up = await (async () => { await go('leave'); return go('up'); })(); assert.equal(up.desk, undefined); assert.equal(up.view.key, plain.view.key); assert.equal(await h.ask({ k: 'digest' }), was); await assert.rejects(h.ask({ k: 'desk', a: 'up' }), /Nobody is sitting/);
  await h.ask({ k: 'desk', open: { want: [thing] } }); await go('find'); for (let i = 0; !f.view.key.startsWith('bench/after'); i++) { assert.ok(i < 40); await go(f.view.acts.some(a => a.id === 'all') ? 'all' : 'on'); }
  const there = await go('in'); assert.equal(there.desk, undefined); assert.notEqual(there.here, plain.here); assert.notEqual(await h.ask({ k: 'digest' }), was); const both = await h.ask({ k: 'histories' }); assert.equal(both.length, 2); assert.equal(both.find(x => x.here)!.id, there.here); assert.equal(both.find(x => x.here)!.from?.id, plain.here);
  // From there the first one is lying on the table, rolled up, and can be gone back to.
  await h.ask({ k: 'desk' }); await go('beside'); await go(plain.here); for (let i = 0; !f.view.key.startsWith('bench/after'); i++) { assert.ok(i < 40); await go(f.view.acts.some(a => a.id === 'all') ? 'all' : 'on'); } const home = await go('in'); assert.equal(home.here, plain.here); assert.equal(await h.ask({ k: 'digest' }), was); assert.equal((await h.ask({ k: 'histories' })).length, 2);
});

test('the other shore: whatever was put right at the table, somebody on that platform had half a sandwich', () => {
  // Each way round, everything he can do, and then back to the reckoning with nothing changed.
  let held = 0, ran = 0; const ends = new Set<string>();
  for (const [i, choices] of [['sail', 'keep', 'leave'], ['wait', 'keep', 'leave'], ['sail', 'give', 'hold'], ['wait', 'give', 'hold']].entries()) {
    const g = straight([...choices, 'freight', 'freight', 'stay'], i + 1), late = choices[2] === 'hold', log = JSON.stringify(g.log), d = sit(g, { at: late ? 'train' : 'ari' }); let v = say(d, 'find'); v = skip(d); assert.ok(can(v).includes('shore'), v.key); const before = JSON.stringify(rows(v));
    const go = (path: string[]): void => { const e = sit(g, { at: late ? 'train' : 'ari' }); say(e, 'find'); skip(e); let u = say(e, 'shore', ...path); if (u.who !== 18) { ends.add(path.join(' ')); assert.equal(JSON.stringify(rows(u)), before); return; } for (const a of can(u)) go([...path, a]); };
    go([]); if (late) ran++; else held++; assert.equal(JSON.stringify(g.log), log);
  }
  assert.ok(held && ran); assert.deepEqual([...ends].sort(), ['early eat down', 'early seat down', 'give down', 'off down', 'river down', 'tell eat down', 'tell seat down']);
});
