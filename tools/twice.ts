#!/usr/bin/env node
// Finds places that one answer of the first evening left otherwise, for the list
// in src/content/came.ts. That list holds real histories of real towns, so any
// change of the town's rules can spoil it, and test/came-seen.test.ts says so.
//   node tools/twice.ts              the ten that are kept: do they still hold
//   node tools/twice.ts --pair 10 --years 28,29,30  other places reached by the tenth decision
//   node tools/twice.ts --look 1-20  every evening of these towns against every other, one answer apart
// What counts is what test/came-seen.test.ts asks for: it looks different from the
// road, and the way back to the answer is written down in at least one of the two
// towns, step by step, through at least one person the story never cast.
import { parseArgs } from 'node:util';
import { alone, BELL, flip, GATE, madeSo, TOKEN, TWICE, type Twice } from '../src/content/came.ts';
import { rig, settleTown } from '../src/content/rig.ts';
import { parting } from '../src/core/apart.ts';
import { START, YEAR } from '../src/core/clock.ts';
import type { EveningChoices } from '../src/core/evening.ts';
import { Town } from '../src/core/town/index.ts';
import type { Feature, PlaceView } from '../src/core/town/types.ts';

settleTown(s => Town.create(s), p => Town.unpack(p));
const { values: o } = parseArgs({ options: { look: { type: 'string' }, pair: { type: 'string' }, years: { type: 'string', default: '8,12,16,20,25,30' } } });
const seen = (p: PlaceView): string => [p.use, p.sign?.text ?? '-', ...p.added.filter(a => a.what === 'ramp' || a.what === 'swings' || a.what === 'bench' && a.name).map(a => a.name ?? a.what)].join(', ');
const said = (c: EveningChoices): string => `${c.pilot} ${c.runner} ${c.driver}`, WHO: Record<string, 'pilot' | 'runner' | 'driver'> = { [BELL]: 'pilot', [TOKEN]: 'runner', [GATE]: 'driver' };
/** Whether the way back is all there, in the one it is asked about. */
function whole(t: Town, p: PlaceView, x: Twice, option: string, only: (e: number) => boolean): number {
  const e = madeSo(p, x); if (!e) return 0; const way = t.because(e, { to: x.key }), last = way.spine.at(-1);
  if (way.ends !== 'decision' || last?.kind !== 'chose' || last.note === `${x.key} ${option}`) return 0;
  return way.spine.every((q, j) => only(q.id) && (!j || way.spine[j - 1].why.includes(q.id))) && way.spine.some(q => q.who.some(w => w > 63)) ? way.spine.length : 0;
}
const live = (seed: number, c: EveningChoices) => { const t = rig().town(seed) as Town; return { t, to: (year: number): void => { const g = alone(t, c, START + year * YEAR); while (!g.next().done); } }; };

const pair = o.pair === undefined ? undefined : TWICE[Number(o.pair) - 1];
if (o.pair !== undefined && (!pair || o.look !== undefined)) throw Error('Use either --look with a seed range or --pair with an example number, 1 to ' + TWICE.length);
if (!o.look && !pair) {
  let bad = 0; for (const [i, x] of TWICE.entries()) {
    const a = live(x.seed, x.c), b = live(x.seed, flip(x.c, x.key, x.other)), at = START + x.year * YEAR; a.to(x.year); b.to(x.year); const pa = a.t.place(x.place, at)!, pb = b.t.place(x.place, at)!, two = parting(a.t, b.t);
    const here = whole(a.t, pa, x, x.other, e => two.only(e, 'here')), there = whole(b.t, pb, x, x.c[WHO[x.key]]!, e => two.only(e, 'there')), ok = seen(pa) !== seen(pb) && (x.told === 'there' || here) && (x.told === 'here' || there); if (!ok) bad++;
    console.log(`${ok ? 'holds ' : 'SPOILT'} ${i + 1} town ${x.seed}, ${said(x.c)}, ${x.key} ${x.other}, year ${x.year}, ${x.place}: ${seen(pa)} | ${seen(pb)} | steps ${here} ${there}`);
  } process.exit(bad ? 1 : 0);
}
const [first, last = first] = (o.look ?? String(pair!.seed)).split('-').map(Number);
const years = o.years.split(',').map(Number);
if (years.some((y, i) => !Number.isInteger(y) || y < 1 || (i && y <= years[i-1]))) throw Error('Expected increasing whole years');
const all: EveningChoices[] = [];
if (pair) all.push(pair.c, flip(pair.c, pair.key, pair.other));
else for (const pilot of ['sail', 'wait'] as const) for (const runner of ['give', 'keep'] as const) for (const driver of ['leave', 'hold'] as const) all.push({ pilot, runner, driver });
for (let seed = first; seed <= last; seed++) {
  // Advance each history once, stopping at the same dates along the way.
  const lives = all.map(c => ({ c, l: live(seed, c) }));
  for (const year of years) {
    const ts = new Map(lives.map(({ c, l }) => { l.to(year); return [said(c), { c, t: l.t, places: new Map(l.t.fabric().places.map(p => [p.id, p])) }]; }));
    for (const a of ts.values()) for (const [key, options] of [[BELL, ['sail', 'wait']], [TOKEN, ['give', 'keep']], [GATE, ['leave', 'hold']]] as const) {
      if (pair ? key !== pair.key || a.c !== pair.c : a.c[WHO[key]] !== options[0]) continue;
      const other = pair?.other ?? options[1], b = ts.get(said(flip(a.c, key, other)))!, two = parting(a.t, b.t);
      for (const [id, pa] of a.places) {
        const pb = b.places.get(id); if (!pb || seen(pa) === seen(pb)) continue; const added = (p: PlaceView, q: PlaceView) => p.added.find(f => (f.what === 'ramp' || f.what === 'swings' || f.what === 'bench' && f.name) && !q.added.some(g => g.what === f.what && g.name === f.name)), up = pa.use === pb.use && pa.sign?.text === pb.sign?.text ? added(pa, pb) ?? added(pb, pa) : undefined;
        const x: Twice = { seed, c: a.c, key, other, year, place: id, told: 'here', ...(up ? { what: up.what as Feature, ...(up.name ? { name: up.name } : {}) } : {}) }, here = whole(a.t, pa, x, other, e => two.only(e, 'here')), there = whole(b.t, pb, x, a.c[WHO[key]]!, e => two.only(e, 'there'));
        if (here || there) console.log(`${id}\ttown ${seed}\tyear ${year}\t${said(a.c)}\t${key} ${other}\t${seen(pa)} | ${seen(pb)}\t${here && there ? 'both' : here ? 'here' : 'there'} ${here}/${there}${up ? `\t${up.what} ${up.name ?? ''}` : ''}`);
      }
    }
  }
  console.error(`town ${seed}, ${(performance.now() / 1000).toFixed(0)} s`);
}
