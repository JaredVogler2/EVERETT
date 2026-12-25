// Wren's first shift, eighteen years on. Three jobs, one fixture, one
// specialist, one person who can make one fitting go faster. Minutes after
// three o'clock. The links from the old evening are declared, not buried.
import type { EveningFacts } from './evening.ts';
import { KIT } from './evening.ts';

export type Job = 'freight' | 'show' | 'workshop';
export const RING: readonly Job[] = ['freight', 'show', 'workshop'];
export type Lesson = 'kit' | 'jo' | 'book' | 'own';
export interface ShiftNumbers {
  fit: { freight: number; freightAlone: number; show: number; showPlain: number; lesson: Record<Lesson, number> };
  check: Record<Job, number>;
  help: number; fair: number; van: number; bus: number; close: number;
  /** What a specialist saves by looking less hard. */
  skimp: number;
  freightDue: number; showDue: number;
}
export const SHIFT: ShiftNumbers = {
  fit: { freight: 60, freightAlone: 70, show: 45, showPlain: 60, lesson: { kit: 45, jo: 50, book: 55, own: 60 } },
  check: { freight: 25, show: 20, workshop: 15 },
  help: 20, fair: 180, van: 25, bus: 40, close: 240, skimp: 5, freightDue: 120, showDue: 135,
};
/** What the old evening left lying about for this one to pick up. */
export interface Inheritance {
  /** Ari made his shift, kept the job, and came back as the best second pair of hands here. */
  hands: boolean;
  /** Someone made the train, and a tool shop thirty miles inland still answers the phone. */
  tool: boolean;
  /** Six people who once caught a bus together still share a van. */
  van: boolean;
  /** Where she learned how a bird goes: his lap, Jo's club, the book on her pillow, or alone. */
  lesson: Lesson;
}
export const inherit = (e: Omit<EveningFacts, 'record'>): Inheritance => ({ hands: e.ari, tool: e.three > 0, van: e.six === 6, lesson: e.story ? 'kit' : e.club ? 'jo' : e.crossed === KIT ? 'book' : 'own' });

/** `look` is Hollis’s own business, and he has always taken as long as it takes. */
export interface ShiftPlan { first: Job; bench: Job; until: 'home' | 'stay'; look?: 'close' | 'quick' }
export interface JobTimes { id: Job; start: number; end: number; check: number; finish: number; fit: number }
export interface ShiftFacts {
  jobs: JobTimes[]; leaveBy: number; cutoff: number;
  freightAt: number; showAt: number; workshopAt: number;
  freightReleased: boolean; showReleased: boolean; freightOnTime: boolean; showOnTime: boolean;
  workshopDone: boolean; trained: boolean; atFair: boolean;
}
export const fits = (from: Inheritance, n: ShiftNumbers = SHIFT): Record<Job, number> => ({ freight: from.hands ? n.fit.freight : n.fit.freightAlone, show: from.tool ? n.fit.show : n.fit.showPlain, workshop: n.fit.lesson[from.lesson] });
export const orderFrom = (first: Job): Job[] => { const i = RING.indexOf(first); return [...RING.slice(i), ...RING.slice(0, i)]; };

/** Lay jobs through the fixture and then past the specialist, each in turn. */
export function lay(order: readonly Job[], fit: Record<Job, number>, check: Record<Job, number>): JobTimes[] {
  let fixture = 0, eyes = 0;
  return order.map(id => { const start = fixture, end = start + fit[id], look = Math.max(end, eyes), finish = look + check[id]; fixture = end; eyes = finish; return { id, start, end, check: look, finish, fit: fit[id] }; });
}
export function shift(from: Inheritance, plan: ShiftPlan, n: ShiftNumbers = SHIFT): ShiftFacts {
  const fit = fits(from, n); fit[plan.bench] = Math.max(0, fit[plan.bench] - n.help);
  const jobs = lay(orderFrom(plan.first), fit, checks(plan.look, n)), at = (id: Job) => jobs.find(j => j.id === id)!.finish;
  const leaveBy = n.fair - (from.van ? n.van : n.bus), cutoff = plan.until === 'home' ? leaveBy : n.close;
  const freightAt = at('freight'), showAt = at('show'), workshopAt = at('workshop'), done = (t: number) => t <= cutoff;
  return {
    jobs, leaveBy, cutoff, freightAt, showAt, workshopAt,
    freightReleased: done(freightAt), showReleased: done(showAt), freightOnTime: done(freightAt) && freightAt <= n.freightDue, showOnTime: done(showAt) && showAt <= n.showDue,
    workshopDone: done(workshopAt), trained: plan.bench === 'workshop' && done(workshopAt), atFair: cutoff <= leaveBy,
  };
}
/** How long each thing is looked at. */
export const checks = (look: ShiftPlan['look'] = 'close', n: ShiftNumbers = SHIFT): Record<Job, number> => look === 'close' ? n.check : { freight: n.check.freight - n.skimp, show: n.check.show - n.skimp, workshop: n.check.workshop - n.skimp };
/** What a planner in a hurry would do: get both planes away on time if it can be done, and go home if they went. */
export function unaided(from: Inheritance, soFar: Partial<ShiftPlan> = {}, n: ShiftNumbers = SHIFT): ShiftPlan {
  let best = PLANS[0], top = -1;
  for (const p of PLANS) {
    if ((soFar.first && p.first !== soFar.first) || (soFar.bench && p.bench !== soFar.bench)) continue;
    const f = shift(from, { ...p, ...(soFar.look ? { look: soFar.look } : {}) }, n), away = Number(f.freightOnTime) + Number(f.showOnTime), score = away * 8 + (f.freightReleased && f.showReleased ? 4 : 0) + (p.until === 'home' && f.freightReleased && f.showReleased ? 2 : 0) + Number(f.trained);
    if (score > top) { top = score; best = p; }
  }
  return best;
}
export const PLANS: ShiftPlan[] = RING.flatMap(first => RING.flatMap(bench => (['home', 'stay'] as const).map(until => ({ first, bench, until }))));
