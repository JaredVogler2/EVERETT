// The table on the bed of the river, where somebody can ask what it would have
// taken. Whatever it says there is held against every history there is, and
// whatever anybody does there has to leave the town upstairs alone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Desk } from '../../src/content/bench.ts';
import * as words from '../../src/content/tell.ts';
import type { Goal } from '../../src/core/butterfly.ts';
import { quickly, type Cmd, type Game } from '../../src/core/game.ts';
import type { View } from '../../src/core/scene.ts';
import { besides, dice, engine, odd, short, SHIFT_DONE, trapped } from './kit.ts';
import { answer, every, type Every } from './oracle.ts';

const e = await engine(), still = (g: Game): string => JSON.stringify([g.here, g.digest(), g.save(), g.list()]);
/** A number the way it might be written there. */
const reads = (text: string, n: number): boolean => Object.values(words).filter((f): f is (n: number) => string => typeof f === 'function' && /^(say|many)$/.test(f.name)).map(f => f(n)).concat(String(n)).some(w => new RegExp(`(^|[^\\w-])${w}($|[^\\w-])`, 'i').test(text));
const list = (v: View, what: string): string[] => String(v.stage.sets.desk?.[what] ?? '').split(' ').filter(Boolean), notes = (v: View): string => (v.stage.note ?? []).map(r => r.text).join(' ');
/** The same histories, also asked whether each thing did not come about. */
const both = (all: Every): Every => { const twice = (f: Record<string, boolean>): Record<string, boolean> => ({ ...f, ...Object.fromEntries(Object.entries(f).map(([k, v]) => ['!' + k, !v])) }); return { ...all, was: twice(all.was), leaves: all.leaves.map(l => ({ ...l, facts: twice(l.facts) })) }; };

test('whatever anybody presses at the table, it says what is so, and nothing upstairs has moved', () => {
  let answers = 0, none = 0, receipts = 0, stopped = 0; const wrong: string[] = [], been = new Set<string>();
  for (let seed = 1; seed <= 18; seed++) {
    const g = seed % 6 === 0 ? besides(e, seed, 'shift') : odd(e, seed, seed % 5 === 0 ? 'evening' : 'shift', { plain: true }); if (seed % 2) { quickly(g.fork(Math.max(0, g.log.length - 3), 'the other')); quickly(g.visit('a')); }
    const was = still(g), d = dice('desk', seed), all = both(every(e, g, e.QUESTIONS)), who = new Map(all.leaves.flatMap(l => l.world.decisions.map(x => [x.key, x.who] as const))); let desk = new Desk(g), v = quickly(desk.open()), table = v;
    for (let i = 0; i < 70; i++) {
      const open = v.acts.filter(a => !a.off), keen = open.filter(a => /^(find|how|not\.|push)/.test(a.id)), l = keen.length && d(3) ? keen : open, a = l[d(l.length)], at = `town ${seed}, ${v.key}=${a.id}`; answers++; been.add(v.key.split('/')[1].split('#')[0]);
      let r; try { r = quickly(desk.answer(a.id)); } catch (x) { wrong.push(`${at}: ${(x as Error).message}\n    after ${short(g.log)}`); break; }
      if (still(g) !== was) { wrong.push(`${at}: the game has moved`); break; } if ('k' in r) { desk = new Desk(g); v = table = quickly(desk.open()); continue; }
      v = r; if (v.stage.sets.desk) table = v; const over = /^bench\/none/.test(v.key), told = notes(v); if (!over && a.id !== 'how') continue;
      // What is on the table says what was asked. Something that did come about can only have been asked the other way round.
      const tag = (k: string): string => all.was[k] ? '!' + k : k, want = list(v, 'asked').map(tag), keep = list(v, 'kept'), out = list(v, 'out').map(Number), extra: Goal[] = want.filter(k => k[0] === '!').map(k => ({ ...e.QUESTIONS.find(q => q.id === k.slice(1))!, id: k })), A = answer([...e.QUESTIONS, ...extra], all, want, keep, k => out.includes(who.get(k)!)), asked = `${at}, wanting ${want}${keep.length ? `, keeping ${keep}` : ''}${out.length ? `, without ${out}` : ''}`; stopped += extra.length ? 1 : 0;
      if (over) { none++; if (A.why !== 'none' || !reads(told, A.total)) wrong.push(`${asked}: it says "${told}" and it is ${A.why}, of ${A.total}`); continue; }
      receipts++; const n = A.layers.reduce((s, x) => s + x, 0), lines = (v.stage.note ?? []).map(x => x.text); if (A.why !== 'found' || !reads(lines[0], n) || A.layers.slice(1).some((x, i) => x > 1 && !reads(lines[i + 1], x)) || A.ties.length > 0 && !reads(lines[A.layers.length - 1], A.ties.length + 1)) wrong.push(`${asked}: it says "${lines.join(' ')}" and it is ${A.why}, ${A.layers.join(' + ')}, with ${A.ties.length} other ways`);
    }
  }
  console.log(`# at the table: ${answers} answers in ${been.size} rooms (${[...been].sort().join(', ')}); ${receipts} times it said how it knew and ${none} times that there was no way, ${stopped} of them about what would have stopped something`);
  assert.deepEqual(wrong, []); assert.ok(receipts > 40 && none > 5 && stopped > 15 && been.size >= 9);
});

test('DEFECT 1, content/bench.ts Desk: after one what-if that cannot be answered nothing at the table works, not even getting up', () => {
  const f = JSON.parse(readFileSync(new URL('./fixtures/river.json', import.meta.url), 'utf8')) as { seed: number; log: Cmd[] }, g = e.Game.create(trapped(e), f.seed); for (const c of f.log) g.act(c.a, c.p, c.w); assert.ok(SHIFT_DONE(g)); const desk = new Desk(g), out: string[] = []; quickly(desk.open());
  for (const a of ['freight', 'find']) try { quickly(desk.answer(a)); } catch (x) { out.push(`${a}: ${(x as Error).message}`); }
  assert.deepEqual(out, [], 'asking what it would have taken');
  // And whatever goes wrong while it looks, there has to be a way back up.
  const h = odd(e, 2, 'shift', { plain: true }), other = new Desk(h); let v = quickly(other.open()); const first = v.acts.find(a => !/^(who|end|beside|up|find)$/.test(a.id))!.id; v = quickly(other.answer(first)) as View; const real = h.imagine; h.imagine = function* () { throw new Error('Something went wrong down there'); };
  try { quickly(other.answer('find')); } catch { /* it may say so */ } h.imagine = real; const up = quickly(other.answer('up')); assert.ok('k' in up && up.k === 'up', 'getting up');
});

test('DEFECT 21, content/bench.ts find and none: “There are more.” “Keep looking.” And it looks through the same six hundred again', () => {
  // With more than eight things decided it only looks at six hundred histories. Anybody who has been Gus has decided seventeen.
  const g = besides(e, 3, 'shift'), all = every(e, g, e.QUESTIONS), ids = e.QUESTIONS.filter(q => !q.quiet).map(q => q.id), d = new Desk(g, { want: ids.filter(k => !all.was[k]), keep: ids.filter(k => all.was[k]) }), told: string[] = []; quickly(d.open());
  for (let v = quickly(d.answer('find')) as View; ; v = quickly(d.answer('more')) as View) { told.push(v.stage.note!.filter(r => r.k === 'proof').map(r => r.text).join(' ')); if (told.length > 5 || !v.acts.some(a => a.id === 'more')) break; }
  assert.ok(reads(told[told.length - 1], all.leaves.length), `there are ${all.leaves.length} ways it could have gone, and none of them does it. Asked, and then asked ${told.length - 1} times to go on, it says:\n  ${told.join('\n  ')}`);
});
