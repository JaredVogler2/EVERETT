// A random life through the real scenes, from the first evening for as many
// years as anybody likes, and then the same questions a town is asked.
import { START, YEAR } from '../../src/core/clock.ts';
import { Game, quickly } from '../../src/core/game.ts';
import { Town } from '../../src/core/town/index.ts';
import { runner } from '../../src/content/runner.ts';
import { faults } from '../town/kit.ts';
import { rig, wander } from '../wander.ts';
import { afterwards, causes, descent, type Broken, type Law, type Say } from './laws.ts';

export interface Life { scenes: number; /** Every scene there was, in order. */ route: string[]; answers: number; years: number; /** Milliseconds, the longest anybody waited for one answer. */ wait: number; lives: number; living: number; met: string }
export function lived(seed: number, years: number): { broken: Broken[]; digest: string; life: Life } {
  const found = new Map<Law, Broken>(), no: Say = (law, what) => { const b = found.get(law) ?? { law, n: 0, first: [] }; b.n++; if (b.first.length < 3) b.first.push(what); found.set(law, b); }, counts: Record<string, number> = {}, count = (k: string, n = 1): void => { counts[k] = (counts[k] ?? 0) + n; };
  let wait = 0, last = performance.now(); const w = wander(seed, 'nell', g => { const now = performance.now(); wait = Math.max(wait, now - last); last = now; return g.world.t >= START + years * YEAR; }, { town: seed, most: 2000 }), g = w.game, digest = g.digest(), t = (g.world.town as unknown as { raw: Town }).raw;
  // Put away and taken out again: from the list of answers alone, and from the last shelf. (Opened from a shelf, the last
  // few lines of the scene before are not said again. The history, the place and the choices are the same.)
  const doc = JSON.parse(JSON.stringify(g.save())), shelf = structuredClone(g.shelves()); for (const [how, s] of [['from its answers alone', {}], ['from its shelf', shelf]] as const) { const again = quickly(Game.open(rig(), doc, s)); if (again.digest() !== digest) no('steps', `${how} it opens as another history`); const seen = (x: Game): string => JSON.stringify([x.view.key, x.view.who, x.view.t, x.view.acts, x.view.stage]); if (seen(again) !== seen(g)) no('steps', `${how} it opens on other choices or another place`); }
  for (const f of faults(t)) no('homes', f); const was = Town.create(seed).money().all; if (t.money().all !== was) no('cents', `${t.money().all - was} cents from nowhere`);
  const l = t.events(); causes(l, no, count); afterwards(t, l, no, count); descent(t, l, no, count); const next = runner(g.world, g.world.t); if (!next) no('someone', 'nobody is left to be'); else { const v = t.person(next); if (!v?.home || v.died !== undefined || g.world.story.lives.some(x => x.who === next)) no('someone', `${next} is not somebody who could be`); }
  if (g.digest() !== digest) no('steps', 'looking at it changed it');
  return { broken: [...found.values()], digest, life: { scenes: w.scenes.length, route: w.scenes, answers: g.log.length, years: (g.world.t - START) / YEAR, wait: Math.round(wait), lives: g.world.story.lives.length, living: t.living().length, met: Object.keys(counts).filter(k => k.startsWith('dead')).join('; ') } };
}
