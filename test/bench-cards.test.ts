// The slips in the stack. Every one of them that anybody could have written,
// for every way that evening and that afternoon can go. The ones with an
// answer have to have a history to show for it, and a "No" has to have looked
// in all of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { factsOf } from '../src/core/butterfly.ts';
import { castId, type Pid } from '../src/core/cast.ts';
import { DAY } from '../src/core/clock.ts';
import { pick } from '../src/core/dice.ts';
import { SIX_PM } from '../src/core/evening.ts';
import { Game, quickly } from '../src/core/game.ts';
import type { Decision, View } from '../src/core/scene.ts';
import { Desk, type Leave } from '../src/content/bench.ts';
import { HAND, slips, type Slip, type Wanted } from '../src/content/cards.ts';
import { OUTCOMES, question } from '../src/content/goals.ts';
import { linesOf, pairOf } from '../src/play/print.ts';
import { HANDS, LETTERS, written } from '../src/render/props/hand.ts';
import { EVERY, KEYS, straight } from './histories.ts';
import { wander, words } from './wander.ts';

const WRONG = /undefined|NaN|\[object|null|  |‘‘|’’|\bsomeone\b|\.\.(?!\.)|’s’s|, \.|“”|\?\?|\bnobody couldn/i;
/** What any page of it has to be, whoever's asking. */
function sound(v: View): View {
  assert.ok(v.acts.length > 0, v.key); assert.equal(new Set(v.acts.map(a => a.id)).size, v.acts.length, v.key); assert.equal(new Set(v.acts.map(a => a.say)).size, v.acts.length, `${v.key} says the same thing twice: ${v.acts.map(a => a.say)}`);
  const notes = v.beats.flatMap(b => b.b === 'note' ? b.rows : []); assert.ok(v.pair ? pairOf(v.pair).length : notes.length || /^bench\/table/.test(v.key) || (v.who === 18 && v.stage.place === 'station'), `${v.key} has nothing on it`);
  for (const w of [...words(v), ...notes.map(r => r.text), ...(v.pair ? [v.pair.was, v.pair.now] : []), ...linesOf(v.beats, p => `n${p}`).map(l => l.text)].filter(Boolean)) { assert.doesNotMatch(w, WRONG, `${v.key}: ${w}`); assert.ok(w.length < 230, `${v.key} goes on: ${w}`); }
  for (const a of v.acts) assert.ok(a.on && a.how, `${v.key}/${a.id} is nowhere`); return v;
}
const stays = (r: View | Leave): View => { if ('k' in r) throw new Error('Got up: ' + r.k); return sound(r); }, sit = (g: Game) => { const d = new Desk(g, {}); sound(quickly(d.open())); return d; };
const say = (d: Desk, ...acts: string[]): View => { let v = d.view; for (const a of acts) v = stays(quickly(d.answer(a))); return v; }, can = (v: View) => v.acts.filter(a => !a.off).map(a => a.id), rows = (v: View) => v.stage.note ?? [];
const skip = (d: Desk): View => { for (let i = 0; d.view.key.startsWith('bench/watch'); i++) { assert.ok(i < 40); say(d, can(d.view).includes('all') ? 'all' : 'on'); } return d.view; };

// ---- all of them
const SEVEN = [...KEYS, 'wren18/hollis'], ALL = EVERY.flatMap(c => ['close', 'quick'].map(h => [...c, h]));
interface Lived { c: string[]; facts: Record<string, boolean>; made: Decision[]; slips: Slip[] }
const LIVED: Lived[] = (() => { const from = straight(EVERY[0], 1); return ALL.map(c => { const w = quickly(from.imagine(Object.fromEntries(SEVEN.map((k, i) => [k, c[i]])), x => OUTCOMES.every(q => q.settled(x)))).world; return { c, facts: factsOf(OUTCOMES, w), made: w.decisions, slips: slips(w, w.decisions) }; }); })();
const met = (x: Wanted, f: Record<string, boolean>) => (x.want ?? []).every(k => f[k]) && (x.keep ?? []).every(k => f[k]) && (!x.any?.length || x.any.some(k => f[k]));
/** Whether whoever is asking leaves this one alone. */
const shut = (x: Wanted, d: Decision) => { const old = x.before || [...x.want ?? [], ...x.any ?? [], ...x.keep ?? []].every(k => !question(k)!.touches.includes('floor')); return (x.out ?? []).includes(d.who) || (old && d.t >= SIX_PM + DAY); };
/** The one that does it with the fewest things done differently, out of every history there is, or nothing. */
function nearest(me: Lived, x: Wanted): { n: number; at: Lived } | null {
  const open = SEVEN.map(k => { const d = me.made.find(y => y.key === k); return !!d && !shut(x, d); }); let best: { n: number; at: Lived } | null = null;
  for (const o of LIVED) { let n = 0; if (o.c.some((a, i) => a !== me.c[i] && (n++, !open[i])) || !n || !met(x, o.facts)) continue; if (!best || n < best.n) best = { n, at: o }; } return best;
}
/** One line for each: who, over what, in how many histories they'd have written it, how many of those have an answer, by how much had to be different, and how many have none. */
interface Line { id: string; fits: number; by: number[]; no: number; yes: Lived[]; none: Lived[]; one?: { me: Lived; at: Lived } }
const NAME: Record<string, (s: Slip) => string> = { hollis: () => 'hollis', etta: s => 'etta ' + s.want![0] }, called = (s: Slip) => NAME[HAND[s.who]]?.(s) ?? HAND[s.who];
const LINES: Line[] = (() => {
  const all = new Map<string, Line>(), line = (id: string) => all.get(id) ?? (all.set(id, { id, fits: 0, by: [], no: 0, yes: [], none: [] }), all.get(id)!);
  for (const me of LIVED) for (const s of me.slips) {
    const ways: [string, Wanted][] = s.turn ? [] : [[called(s), s], ...s.rather.map((r): [string, Wanted] => [`${called(s)}: ${r.id}`, r])];
    for (const [id, x] of ways) { const l = line(id), v = nearest(me, x); l.fits++; if (v) { l.by[v.n] = (l.by[v.n] ?? 0) + 1; l.yes.push(me); l.one ??= { me, at: v.at }; } else { l.no++; l.none.push(me); } }
  }
  return [...all.values()];
})();
const told = (l: Line) => `| ${l.id} | ${l.fits} | ${l.yes.length} | ${[1, 2, 3, 4].filter(n => l.by[n]).map(n => `${l.by[n]} with ${n}`).join(', ') || '–'} | ${l.no} |`, shown = (l: Line) => l.one ? `\`${l.one.me.c.join(' ')}\` → \`${l.one.at.c.join(' ')}\`` : '';

test('all two hundred and eighty-eight: which can be answered, with a history to show for it, and which cannot be', t => {
  assert.equal(LIVED.length, 288); assert.equal(new Set(LIVED.map(x => x.c.join())).size, 288); const doc = readFileSync(new URL('../docs/TABLE.md', import.meta.url), 'utf8');
  for (const l of LINES) { t.diagnostic(`${told(l)} ${shown(l)}`); assert.equal(l.yes.length + l.no, l.fits); }
  // Nobody has a question in a history where they had nothing to ask, and Nell always has one.
  for (const me of LIVED) { assert.equal(HAND[me.slips[0].who], 'nell'); assert.notEqual(me.slips[0].turn!.to, me.made.find(d => d.key === 'nell/bell')!.chosen); assert.ok(me.slips.length >= 4 && me.slips.length <= 8, me.c.join(' ')); assert.equal(new Set(me.slips.map(s => s.who)).size, me.slips.length); for (const s of me.slips) { assert.ok(HAND[s.who]); if (!s.turn) assert.ok(!met(s, me.facts), `${s.ask} at ${me.c}: it already did`); for (const x of s.over) assert.ok(!me.facts[x], `${s.ask}: ${x} came about`); } }
  // Two that can always be done, three that never can, and the rest depend.
  const by = Object.fromEntries(LINES.map(l => [l.id, l])); for (const k of ['kit', 'wren']) assert.equal(by[k].no, 0, k); for (const k of ['jo', 'ruth', 'etta apprentice']) assert.equal(by[k].yes.length, 0, k); for (const k of ['hollis', 'emmett', 'etta workshop']) assert.ok(by[k].yes.length && by[k].no, k);
  for (const l of LINES) assert.ok(doc.includes(`${told(l)} ${shown(l) || '–'} |`), `docs/TABLE.md doesn’t say: ${told(l)} ${shown(l) || '–'} |`);
});

test('and the table says the same, on the real thing', { timeout: 600_000 }, t => {
  // One history for every way each of them can come out, sat down in and asked.
  let yes = 0, no = 0, after = 0; const games = new Map<string, Game>(), game = (me: Lived) => { const k = me.c.slice(0, 6).join(); if (!games.has(k)) games.set(k, straight(me.c.slice(0, 6), 1 + games.size)); return games.get(k)!; };
  const some = (l: Lived[], n: number) => Array.from({ length: Math.min(n, l.length) }, (_, i) => l[Math.floor((i + .5) * l.length / Math.min(n, l.length))]);
  for (const l of LINES.filter(x => !x.id.includes(':'))) for (const me of [...some(l.yes, 3), ...some(l.none, 2)]) {
    // He looked however he looked. It's his to say, not the test's.
    const g = game(me), h = g.decisions().find(d => d.key === 'wren18/hollis')!.chosen, real = LIVED.find(x => x.c.join() === [...me.c.slice(0, 6), h].join())!, s = real.slips.find(x => called(x) === l.id); if (!s) continue; const v = nearest(real, s), d = sit(g); say(d, 'cards', HAND[s.who], 'find');
    if (!v) { no++; assert.match(d.view.key, /^bench\/none/, `${l.id} at ${real.c}`); assert.match(rows(d.view).find(r => r.k === 'proof')!.text, /^No\. There are /); const r = s.rather[0], w = nearest(real, r); say(d, 'or.' + r.id); assert.equal(!!w, !d.view.key.startsWith('bench/none'), `${l.id}: ${r.id} at ${real.c}`); if (w) { assert.equal(rows(skip(d)).filter(x => x.k === 'changed').length, w.n); after++; } }
    else { yes++; const e = skip(d); assert.match(e.key, /^bench\/after/, `${l.id} at ${real.c}`); assert.equal(rows(e).filter(r => r.k === 'changed').length, v.n, `${l.id} at ${real.c}`); assert.ok(rows(e).some(r => r.k === 'gain')); for (const x of s.keep ?? []) assert.ok(!rows(e).some(r => r.k === 'loss' && r.text === question(x)!.no)); }
  }
  t.diagnostic(`${yes} answered, ${no} not, ${after} of those once they had asked for less`); assert.ok(yes > 8 && no > 6 && after > 3);
});

test('a seat somebody gave up is the one thing nobody on that evening could have thought of', { timeout: 600_000 }, () => {
  const found: string[] = [];
  for (const [i, choices] of [['wait', 'keep', 'hold'], ['wait', 'give', 'leave'], ['wait', 'keep', 'leave']].entries()) for (const seat of ['sit', 'up']) {
    // The evening, one shift, and then that queue again as somebody standing at the back of it.
    const g = straight([...choices, 'freight', 'freight', 'stay'], i + 3); wander(40 + i, 'beside', (_, s) => s.at(-1) === 'beside', { game: g, fixed: { 'under/drift': 'beside' } }); const todo = ['now:watch', 'now:say', 'say:nothing', 'seat:' + seat];
    for (let n = 0; g.view.scene !== 'under'; n++) { assert.ok(n < 400, g.view.key); const q = g.view.key.split('/')[1].replace(/[~#]\d+/g, ''), k = todo.findIndex(x => x.split(':')[0] === q && can(g.view).includes(x.split(':')[1])); const a = k < 0 ? g.suggest() : todo.splice(k, 1)[0].split(':')[1]; if (g.view.acts.find(x => x.id === a)!.meta === 'fork') quickly(g.enter(a)); else g.act(a); } const d = sit(g), had = g.decisions().find(x => x.key === 'beside/seat')?.chosen; const all = can(say(d, 'cards')).filter(a => a !== 'table'), log = JSON.stringify(g.log), was = g.digest(); assert.ok(all.length >= 3);
    for (const who of all) { say(d, who); say(d, can(d.view).includes('find') ? 'find' : 'see'); const v = skip(d); if (who === 'jo' && had) { found.push(`${had}:${v.key.split('/')[1].replace(/#\d+/, '')}`); if (had === 'sit') assert.ok(rows(v).some(r => r.k === 'changed' && r.text === 'Dell had given up his seat.' || r.text === 'Dell gave up his seat.'), rows(v).map(r => r.text).join(' ')); } say(d, v.key.startsWith('bench/none') ? 'table' : 'leave'); if (!d.view.key.startsWith('bench/cards')) say(d, 'cards'); }
    assert.equal(JSON.stringify(g.log), log); assert.equal(g.digest(), was);
  }
  assert.ok(found.includes('sit:after'), `for Jo it came to ${found}`);
});

test('everything that can be done with one of them can be done, and none of it leaves the table', { timeout: 600_000 }, t => {
  const been = new Set<string>(); let steps = 0;
  for (const [i, c] of [['wait', 'give', 'leave', 'freight', 'freight', 'stay'], ['sail', 'keep', 'hold', 'workshop', 'show', 'home'], ['sail', 'give', 'leave', 'show', 'workshop', 'home']].entries()) {
    const g = straight(c, i + 2), log = JSON.stringify(g.log), was = g.digest(); let d = sit(g); say(d, 'cards');
    // Down every branch of each, once, for as long as there's something in it that hasn't been read yet.
    for (const who of can(d.view).filter(a => a !== 'table')) { const seen = new Set<string>(), queue: string[][] = [[who]]; for (let n = 0; queue.length && n < 26; n++) { const path = queue.shift()!; d = sit(g); say(d, 'cards'); let v = d.view, ok = true; for (const a of path) { const r = quickly(d.answer(a)); if ('k' in r) { ok = false; break; } v = sound(r); steps++; } if (!ok) continue; const at = v.key.split('/')[1].replace(/#\d+/, ''); been.add(at); if (path.length > 6) continue; for (const a of can(v)) { const k = at + '=' + a; if (!seen.has(k)) { seen.add(k); if (!/^(up|in|table|cards|leave)$/.test(a)) queue.push([...path, a]); } } } }
    // And somebody who picks them up one after the other and never finishes any.
    d = sit(g); for (let n = 0; n < 120; n++) { const v = d.view, a = pick(can(v).filter(x => x !== 'in'), i + 9, 'slip', n), r = quickly(d.answer(a)); steps++; if ('k' in r) d = sit(g); else sound(r); if (d.view.key.startsWith('bench/table') && n % 3) say(d, 'cards'); }
    assert.equal(JSON.stringify(g.log), log); assert.equal(g.digest(), was);
  }
  t.diagnostic(`${steps} steps in ${been.size} rooms`); for (const x of ['card', 'whose', 'what', 'none', 'watch', 'after', 'thread']) assert.ok(been.has(x), x);
});

test('whatever was being asked before the slips came out is still being asked when they go back', () => {
  const g = straight(['sail', 'give', 'leave', 'freight', 'freight', 'stay'], 6), d = sit(g); say(d, 'end', 'story', 'push', 'who', `p${castId('nell')}`, 'table'); const note = JSON.stringify(rows(d.view)), set = () => { const o = { ...d.view.stage.sets.desk }; delete o.punched; return JSON.stringify(o); }, laid = set();
  say(d, 'cards', 'hollis', 'find'); const v = d.view.key.startsWith('bench/none') ? say(d, 'table') : (skip(d), say(d, 'leave')); assert.match(v.key, /^bench\/cards/); say(d, 'table'); assert.equal(JSON.stringify(rows(d.view)), note); assert.equal(set(), laid); assert.match(String(d.view.stage.sets.desk.punched), new RegExp(`\\b${castId('hollis')}\\b`), 'his has been answered');
});

test('they can all be written out, by hand, on the back of a transfer', () => {
  // Whoever it is, in their own hand, with every letter of it there and none of it too small to have written.
  const all = new Map<string, Pid>(); for (const me of LIVED) for (const s of me.slips) all.set(s.ask, s.who); assert.ok(all.size > 10);
  for (const [ask, who] of all) { const h = HAND[who]; assert.ok(HANDS[h], h); const w = written(h, ask, 128, 57, 8.4); assert.ok(w.o > 3.4, `${ask}: ${w.o}`); for (const ch of ask.replace(/\s/g, '')) assert.ok(LETTERS[ch], `nobody knows how to write ${ch}`); for (const s of w.strokes) for (const [x, y] of s) assert.ok(Math.abs(x) < 70 && Math.abs(y) < 36, `${ask} runs off the edge at ${x.toFixed(1)}, ${y.toFixed(1)}`); }
});
