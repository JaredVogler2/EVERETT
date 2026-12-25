// The search against the oracle, over stories nobody wrote.
import type { Finding, Verdict } from '../../src/core/butterfly.ts';
import type { Game } from '../../src/core/game.ts';
import { dice, free, short, type Engine } from './kit.ts';
import { madeUp, type Story } from './madeup.ts';
import { answer, changed, every, patient } from './oracle.ts';

export interface Trial { stories: number; histories: number; searches: number; wrong: string[]; /** Histories that went on after everything asked about was settled, and the replays it would take to go through that as well. */ late: { histories: number; replays: number }; tally: Record<string, number> }
const finishIt = (g: Game, d: (n: number) => number, plain = false): void => { while (g.view.scene !== 'end') { const l = free(g.view), a = l[d(l.length)]; g.act(a.id, !plain && d(2) ? d(10) : undefined); } };
const steps = (f: Finding): string => f.changes.map(c => `${c.key}:${c.from}>${c.to}`).join(' ');

/** Each story is lived once at random, searched, and then twice more from wherever the first thing found leads. `enough` stops at the first thing wrong. */
export function trial(e: Engine, from: number, to: number, enough = false, make: (seed: number) => Story = madeUp): Trial {
  const t: Trial = { stories: 0, histories: 0, searches: 0, wrong: [], late: { histories: 0, replays: 0 }, tally: {} }, add = (k: string): void => { t.tally[k] = (t.tally[k] ?? 0) + 1; };
  for (let seed = from; seed <= to; seed++) {
    const st = make(seed), g = e.Game.create(st.rig, seed), d = dice('player', seed); finishIt(g, d); t.stories++;
    for (let round = 0; round < 3; round++) {
      if (enough && t.wrong.length) return t;
      const all = every(e, g, st.goals); t.histories += all.leaves.length; let onward: Finding | null = null; const at = `story ${seed}, ${['as it was lived', 'after walking into another', 'after walking into a third'][round]}`;
      // What was decided after the last thing was settled cannot matter, and nothing is to be spent on it. This is what it would have cost.
      const late = g.decisions().slice(all.base.decisions.length).reduce((n, x) => n + x.options.filter(o => !o.off && o.id !== x.chosen).length, 0); if (late) { t.late.histories++; t.late.replays += late; }
      for (const goal of st.goals) for (const keep of [[], st.goals.filter(x => all.was[x.id] && x !== goal).slice(0, 1).map(x => x.id)]) {
        const a = answer(st.goals, all, [goal.id], keep), name = `${at}, wanting ${goal.id}${keep.length ? ` and keeping ${keep.join()}` : ''}`; let v: Verdict; t.searches++;
        try { v = patient(e.smallest(g, st.goals, { want: [goal.id], keep }), all.leaves.length + 200); } catch (x) { t.wrong.push(`${name}: ${(x as Error).message}`); continue; }
        const its = JSON.stringify([v.why, v.changes, v.exact, v.finding && steps(v.finding), v.ties.map(steps), v.layers, v.needed]), mine = JSON.stringify([a.why, a.changes, true, a.best && changed(a.best), a.ties.map(changed), a.layers, a.best ? a.best.picks.filter(p => p.to !== p.was).map(() => true) : []]);
        if (its !== mine) t.wrong.push(`${name}: the oracle says ${mine} and the search says ${its}\n    after ${short(g.log)}`); else add(a.why === 'found' ? `found at ${a.changes}` : a.why); onward ??= v.finding;
      }
      if (!onward) break;
      // Walking into it gives the history that was found, and a save of it opens as the same one, with its shelf and without.
      const found = JSON.stringify(onward.imagined.world.decisions.map(x => [x.key, x.chosen])); e.quickly(g.adopt(onward.imagined)); if (JSON.stringify(g.decisions().slice(0, onward.imagined.world.decisions.length).map(x => [x.key, x.chosen])) !== found) t.wrong.push(`${at}: walking into what was found leads somewhere else`);
      finishIt(g, d, true); const doc = JSON.parse(JSON.stringify(g.save())), shelf = JSON.parse(JSON.stringify(g.shelves())), was = g.digest(); add('walked into'); if (g.save().branches.at(-1)!.fixed) add('somebody else’s mind changed');
      for (const s of [shelf, {}]) if (e.quickly(e.Game.open(st.rig, doc, s)).digest() !== was) t.wrong.push(`${at}: a save of it opens as something else`);
    }
  }
  return t;
}
