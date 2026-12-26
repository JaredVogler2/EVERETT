// The search against the oracle, over whatever histories it is given. Says what
// came out different, in words, and never throws because of it, so that the
// same duel can be fought against a copy somebody has damaged on purpose.
import type { Verdict, Wish } from '../../src/core/butterfly.ts';
import type { Game } from '../../src/core/game.ts';
import { dice, odd, short, TRAP, type Engine } from './kit.ts';
import { answer, changed, every, live, patient, stageOf, type Answer, type Every } from './oracle.ts';

export interface Score {
  bases: number; searches: number; same: number;
  /** The search finished and the oracle says otherwise. */ wrong: string[];
  /** The search went off to live a different life. */ strayed: string[];
  tally: Record<string, number>;
}
/** The right answer, reached through people who forgot what they had got into the way of doing. */
export const HABIT = 'somebody lost a habit and did what a stranger would do';
const said = (v: Verdict): string => JSON.stringify([v.why, v.changes, v.exact, v.finding ? v.finding.changes.map(c => `${c.key}:${c.from}>${c.to}`).join(' ') : null, v.ties.map(t => t.changes.map(c => `${c.key}:${c.from}>${c.to}`).join(' ')), v.layers, v.needed]);
const ought = (a: Answer): string => JSON.stringify([a.why, a.changes, true, a.best ? changed(a.best) : null, a.ties.map(changed), a.layers, a.best ? a.best.picks.filter(p => p.to !== p.was).map(() => true) : []]);
const facts = (f: Record<string, boolean>): string => Object.keys(f).sort().filter(k => f[k]).join();

/** Everything the search says about one wish, held up against every history there is. Empty when there is nothing to say. */
export function judge(e: Engine, g: Game, all: Every, want: readonly string[], keep: readonly string[], shut: readonly string[]): { what: string; v: Verdict | null; a: Answer } {
  const goals = e.QUESTIONS, a = answer(goals, all, want, keep, k => shut.includes(k)), wish: Wish = { want, ...(keep.length ? { keep } : {}), ...(shut.length ? { fixed: d => shut.includes(d.key) } : {}) };
  let v: Verdict; try { v = patient(e.smallest(g, goals, wish), all.leaves.length + 200); } catch (x) { return { what: (x as Error).message, v: null, a }; }
  if (said(v) !== ought(a)) return { what: `the oracle says ${ought(a)} and the search says ${said(v)}`, v, a };
  if (v.checked !== v.layers.reduce((n, x) => n + x, 0)) return { what: `${v.checked} replays do not add up to ${v.layers.join(' + ')}`, v, a };
  for (const [i, f] of [v.finding, ...v.ties].entries()) {
    if (!f) continue; const leaf = i ? a.ties[i - 1] : a.best!;
    if (facts(f.facts) !== facts(leaf.facts)) return { what: `it says ${facts(f.facts)} came about where living it gives ${facts(leaf.facts)}`, v, a };
    const lost = goals.filter(q => all.was[q.id] && !leaf.facts[q.id]).map(q => q.id).sort().join(), gained = goals.filter(q => !all.was[q.id] && leaf.facts[q.id]).map(q => q.id).sort().join();
    if ([...f.lost].sort().join() !== lost || [...f.gained].sort().join() !== gained) return { what: `it says ${f.lost.join()} was lost and ${f.gained.join()} gained, and it was ${lost} and ${gained}`, v, a };
    if (f.imagined.world.digest() !== leaf.world.digest()) return { what: f.imagined.world.digest() === all.plain(leaf).digest() ? `${HABIT}, in the history it found for ${changed(leaf)}` : `the history it found for ${changed(leaf)} is not the one that comes of living it`, v, a };
    // The witness: its own list of answers, given again from the first minute, is the same history.
    if (i > 1) continue; let n = 0; const log = f.imagined.log, again = live(e, g.seed, ask => { const c = log[n++]; if (c?.k !== ask.key) throw new Error(`The witness says ${c?.k} where the scene asks ${ask.key}`); return { a: c.a, p: c.p, w: c.w, s: c.s }; }, () => n >= log.length, stageOf(g, g.here, e.SCENES, f.changes));
    if (again.world.digest() !== f.imagined.world.digest()) return { what: 'the witness does not lead to the history that was found', v, a };
  }
  return { what: '', v, a };
}

export function duel(e: Engine, seeds: readonly number[], o: { /** Wishes with more than one thing in them, for each history. */ mixed?: number; /** Every budget there could be, for one wish from each history. */ budgets?: boolean; base?: (seed: number) => Game; /** Everything that was lived on the way, for whoever wants it afterwards. */ hold?: Map<number, { g: Game; all: Every }> } = {}): Score {
  const s: Score = { bases: 0, searches: 0, same: 0, wrong: [], strayed: [], tally: {} }, add = (k: string): void => { s.tally[k] = (s.tally[k] ?? 0) + 1; }, ids = e.QUESTIONS.map(q => q.id), visible = e.QUESTIONS.filter(q => !q.quiet).map(q => q.id);
  for (const seed of seeds) {
    const g = o.base ? o.base(seed) : odd(e, seed, seed % 5 === 0 ? 'evening' : 'shift'), evening = e.QUESTIONS.filter(q => q.settled(g.world)).map(q => q.id), all = every(e, g, e.QUESTIONS), before = g.digest(), log = JSON.stringify(g.save()), d = dice('duel', seed); s.bases++; o.hold?.set(seed, { g, all }); add(`${all.leaves.length} histories`);
    const wishes: [string[], string[], string[]][] = visible.filter(q => evening.includes(q)).map(q => [[q], [], []]);
    for (let i = 0; i < (o.mixed ?? 0); i++) {
      const pool = ids.filter(k => evening.includes(k)), draw = (n: number, from: string[]): string[] => { const l = [...from], out: string[] = []; while (n-- > 0 && l.length) out.push(...l.splice(d(l.length), 1)); return out; };
      const want = draw(1 + d(3), pool), keep = d(2) ? draw(1 + d(2), pool.filter(k => all.was[k] && !want.includes(k))) : [], shut = d(3) === 0 ? e.OLD_EVENING.slice() : d(3) === 0 ? draw(1 + d(2), [...new Set(all.leaves.flatMap(l => l.picks.map(p => p.key)))]) : [];
      wishes.push([want, keep, shut]);
    }
    let patience = false; if (o.budgets) { const n = seed % 7; wishes.push(...wishes.splice(0, n)); }   // whichever comes first that takes some finding is also tried with every budget there could be
    for (const [want, keep, shut] of wishes) {
      const name = `town ${seed}, wanting ${want.join('+')}${keep.length ? `, keeping ${keep.join('+')}` : ''}${shut.length ? `, leaving ${shut.join('+')} alone` : ''}`, { what, v, a } = judge(e, g, all, want, keep, shut); s.searches++;
      if (!v || what.startsWith(HABIT)) { (v || what === TRAP || /does not end/.test(what) ? s.strayed : s.wrong).push(`${name}: ${what}\n    after ${short(g.log)}`); continue; }
      if (what) { s.wrong.push(`${name}: ${what}\n    after ${short(g.log)}`); continue; }
      s.same++; add(a.why === 'found' ? `found at ${a.changes}` : a.why); if (a.ties.length) add('ties'); if (keep.length) add('something kept'); if (shut.length) add('something left alone'); if (v.finding?.lost.length === 0) add('nothing lost');
      // Whatever it is allowed to spend, it never calls something proved that is not.
      if (!o.budgets || a.why === 'already' || a.why !== 'none' && patience) continue; if (a.why !== 'none') patience = true;
      const total = a.layers.reduce((n, x) => n + x, 0);
      for (const runs of new Set([...Array.from({ length: Math.min(total, 24) }, (_, n) => n + 1), ...Array.from({ length: 9 }, (_, n) => Math.ceil(total * (n + 1) / 10)), total - 1, total, total + 1].filter(n => n > 0).sort((x, y) => x - y))) {
        const w = patient(e.smallest(g, e.QUESTIONS, { want, keep, runs, ...(shut.length ? { fixed: x => shut.includes(x.key) } : {}) }), all.leaves.length + 200), done = runs >= total, bad = done ? w.why !== a.why || w.changes !== a.changes || !w.exact : w.why !== 'budget' || w.exact || w.changes !== null; s.searches++;
        if (bad) { s.wrong.push(`${name}, with ${runs} replays to spend of the ${total} it takes: it says ${said(w)}`); break; }
        if (w.checked > Math.max(1, runs)) { s.wrong.push(`${name}: it was given ${runs} replays and used ${w.checked}`); break; }
        // Something found on the way has to be a real way, whether or not it is the best one.
        if (!done && w.finding) { const f = w.finding, l = all.leaves.find(x => changed(x) === f.changes.map(c => `${c.key}:${c.from}>${c.to}`).join(' ')); if (!l || ![...want, ...keep].every(k => l.facts[k])) { s.wrong.push(`${name}, with ${runs} replays to spend: what it offers does not work`); break; } add('best found so far'); }
        s.same++; if (!done) add('budget');
      }
      // Somebody who has had enough says so, and is told what there is so far and that it proves nothing. They are asked before each replay, and what happened is not one.
      for (const enough of [1, 2, 5, 11, 29]) { let n = 0; const w = patient(e.smallest(g, e.QUESTIONS, { want, keep, halt: () => ++n > enough, ...(shut.length ? { fixed: x => shut.includes(x.key) } : {}) }), all.leaves.length + 200); s.searches++;
        if (enough < total - 1 && (w.exact || w.why !== 'budget' || w.changes !== null || w.checked > enough + 1) || enough >= total - 1 && (w.why !== a.why || w.changes !== a.changes)) { s.wrong.push(`${name}, called off after ${enough} of ${total}: it says ${said(w)}`); break; }
        if (enough < total - 1 && w.finding) { const f = w.finding, l = all.leaves.find(x => changed(x) === f.changes.map(c => `${c.key}:${c.from}>${c.to}`).join(' ')); if (!l || ![...want, ...keep].every(k => l.facts[k])) { s.wrong.push(`${name}, called off after ${enough}: what it offers does not work`); break; } add('called off with something in hand'); }
        s.same++; if (enough < total - 1) add('called off'); }
    }
    if (g.digest() !== before || JSON.stringify(g.save()) !== log) s.wrong.push(`town ${seed}: searching changed the history that was searched`);
  }
  return s;
}
