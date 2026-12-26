// People who care about one number, let loose on the town through the same door
// the scenes use, against the same town left to its own habits.
import { castId } from '../../src/core/cast.ts';
import { DAY, START, YEAR } from '../../src/core/clock.ts';
import { Town } from '../../src/core/town/index.ts';
import type { TownCommand, TownEventKind } from '../../src/core/town/types.ts';
import type { Owner, WorksPolicy } from '../../src/core/works/types.ts';

/** Whoever is still about to sign for it. */
const by = (t: Town): number => { const here = new Set(t.living()); return [castId('gus'), castId('linus'), castId('corvin'), castId('dell')].find(p => here.has(p)) ?? t.living().find(p => t.person(p)!.age > 25)!; };
const works = (set: Partial<WorksPolicy>) => (t: Town): void => { if (t.works.open) for (const [k, v] of Object.entries(set)) t.tell({ k: 'works', set: { [k]: v }, by: by(t) } as TownCommand); };
const once = (f: (t: Town) => void) => (t: Town, half: number): void => { if (!half) f(t); };
const sell = (owner: Owner) => (t: Town): void => { if (t.works.open && t.works.policy.owner !== owner) t.tell({ k: 'works', set: { owner }, by: by(t) }); };
const TIMES = [400, 490, 740, 990, 1090, 1180, 1350] as const;
/** Every half year, stop whichever boat somebody was most often too late for. Nobody can miss a boat that does not go. */
const punctual = (t: Town): void => { const n = new Map<number, number>(); for (const e of t.events({ kinds: ['missed'], since: t.now - 182 * DAY })) if (TIMES.includes(e.n as 400)) n.set(e.n!, (n.get(e.n!) ?? 0) + 1); for (const [at] of [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])) if (t.tell({ k: 'sailing', at, running: false, by: by(t) }).ok) return; };
/** Called at the start of every half year. */
export const HANDS: Record<string, (t: Town, half: number) => void> = {
  'left alone': () => {},
  'as many planes as possible': works({ training: 0, night: true, push: 'easy', upkeep: 0, ride: 'none' }),
  'nobody late for a boat': punctual,
  'no learners': works({ training: 0 }), 'nights always': works({ night: true }), 'easy jobs first': works({ push: 'easy' }), 'nothing on the big machine': works({ upkeep: 0 }), 'no ride home': works({ ride: 'none' }), 'a ride home': works({ ride: 'voucher' }), 'one bay': works({ bays: 1 }),
  'sold to head office': sell('outside'), 'sold to Astley': sell('astley'), 'given to the hands': sell('cooperative'),
  'no 6:10': t => { t.tell({ k: 'sailing', at: 1090, running: false, by: by(t) }); }, 'no 7:40': t => { t.tell({ k: 'sailing', at: 1180, running: false, by: by(t) }); },
  'a small boat, when called': once(t => { t.tell({ k: 'crossing', way: 'call', nights: 2, by: by(t) }); }), 'nothing across': once(t => { t.tell({ k: 'crossing', way: 'none', by: by(t) }); }), 'a bridge': once(t => { t.tell({ k: 'crossing', way: 'bridge', by: by(t) }); }),
};
export interface Told { years: number; living: number; planes: number; late: number; billed: number; wages: number; open: number; /** months of thirty days the works was shut */ shut: number; closures: number; missed: number; evicted: number; short: number; solitary: number; left: number; learnt: number; refused: number; letgo: number; working: number; seeking: number; sailings: number; children: number; crossers: number; /** Minutes from knocking off to the front door, for people who cross to work and got home that day. */ home: number; /** Of those minutes, the ones spent standing and waiting. */ stood: number; /** Out of a hundred such days, the ones that did not end at home. */ away: number }
/** The last two working weeks of the people whose work is on the other bank: when they knocked off, and when they opened their own front door. */
function evenings(t: Town): { home: number; stood: number; away: number } {
  let n = 0, home = 0, stood = 0, away = 0; const today = Math.floor(t.now / DAY), over = t.living().filter(p => { const v = t.person(p)!; return v.job && v.home && YARD.has(v.job.spot) !== YARD.has(v.home.spot); });
  for (let d = today - 15; d < today - 1; d++) for (const p of over) {
    const v = t.person(p)!, l = t.day(p, d * DAY), from = l.findLastIndex(s => s.doing === 'working' && s.spot === v.job!.spot); if (from < 0 || v.job!.end >= DAY || l[from].until % DAY < v.job!.end - 5) continue;
    n++; const to = l.findIndex((s, i) => i > from && s.spot === v.home!.spot && (s.doing === 'home' || s.doing === 'sleeping')); if (to < 0) { away++; continue; } home += l[to].from - l[from].until; for (const s of l.slice(from, to)) if (s.doing === 'waiting') stood += s.until - s.from;
  }
  const back = Math.max(1, n - away); return { home: home / back, stood: stood / back, away: 100 * away / Math.max(1, n) };
}
/** What a town looks like after so many years of somebody's idea. */
export function life(seed: number, hand: (t: Town, half: number) => void, marks: readonly number[]): Told[] {
  const t = Town.create(seed), out: Told[] = []; let shut = 0;
  for (let half = 0; half < marks[marks.length - 1] * 2; half++) {
    hand(t, half); const from = START + Math.round(half * YEAR / 2), to = START + Math.round((half + 1) * YEAR / 2); for (let m = 1; m <= 6; m++) { t.advance(Math.min(to, from + m * 31 * DAY)); if (!t.works.open) shut++; } t.advance(to);
    const y = (half + 1) / 2; if (!marks.includes(y)) continue; const c = t.census(), n = (k: TownEventKind): number => t.events({ kinds: [k] }).length, m = t.works.books().moved as unknown as Record<string, number>;
    out.push({ years: y, living: c.living, planes: m.finished, late: m.late ?? 0, billed: m.invoiced, wages: m.wages, open: c.worksOpen ? 1 : 0, shut, closures: n('closed'), missed: n('missed'), evicted: n('evicted'), short: n('rentshort'), solitary: c.solitary, left: t.events({ kinds: ['left'] }).reduce((s, e) => s + e.who.length, 0), learnt: n('qualified'), refused: n('refused'), letgo: n('letgo'), working: c.working, seeking: c.seeking, sailings: c.sailings, children: c.children, crossers: t.living().filter(p => { const v = t.person(p)!; return v.job && v.home && t.person(p) && YARD.has(v.job.spot) && !YARD.has(v.home.spot); }).length, ...evenings(t) });
  }
  return out;
}
const YARD = new Set(['yardPierHead', 'yardPierRoot', 'crossing', 'gate', 'court', 'hangarDoor', 'floor', 'bayFour', 'office', 'catwalk', 'kitchen', 'scrap', 'slip', 'wheelhouse', 'ferry']);
