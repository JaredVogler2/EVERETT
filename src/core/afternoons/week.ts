// Five days on the hangar floor, as a list. A job starts when whatever it waits
// for is done and whoever does it is free. Put a nothing in the middle of it and
// everything after the nothing happens at once, and it all fits.
export type Hand = 'hollis' | 'jo' | 'etta' | 'cass' | 'crew';
export interface Task { id: string; who: Hand; also?: Hand; minutes: number; after?: string[]; /** Minutes into the week it's wanted by. */ due?: number }
export const DAYLONG = 480, /** Work done after this belongs to the next morning. */ WEEK = 5 * DAYLONG;
/** The ring in pencil. Somebody typed what it looked like. */
export const RINGED = 'pins';
/** What was on the sheets for Monday and Tuesday, in minutes, in the order they came in. */
export const SHEETS: readonly Task[] = [
  { id: 'hinges', who: 'jo', minutes: 240 },
  { id: 'pins', who: 'hollis', also: 'etta', minutes: 0, after: ['hinges'] },
  { id: 'tail', who: 'jo', minutes: 120, after: ['pins'] },
  { id: 'cables', who: 'etta', minutes: 90, after: ['pins'] },
  { id: 'wing', who: 'cass', minutes: 200, after: ['pins'] },
  { id: 'lookTail', who: 'hollis', minutes: 60, after: ['tail', 'cables'] },
  { id: 'mail', who: 'crew', minutes: 60, after: ['lookTail'], due: DAYLONG + 60 },
  { id: 'lookWing', who: 'hollis', minutes: 45, after: ['wing', 'lookTail'] },
  { id: 'yellow', who: 'crew', minutes: 45, after: ['lookWing', 'mail'], due: DAYLONG + 180 },
];
/** What the ring takes: Hollis by himself, or Hollis with somebody's hands under his. */
export const ALONE = 30, TAUGHT = 90, /** From the other side, once somebody's found out why it was ever this one. */ AROUND = 20;
export type Plan = /** What was typed. */ 'typed' | /** He does it himself, and draws another ring next week. */ 'alone' | /** She learns it, and the mail goes when it goes. */ 'teach' | /** She learns it, and Cass leaves the wing to help with the tail. */ 'both';
export interface Placed extends Task { start: number; end: number }
export function lay(plan: Plan): Placed[] {
  const free: Record<Hand, number> = { hollis: 0, jo: 0, etta: 0, cass: 0, crew: 0 }, done = new Map<string, Placed>(), ring = plan === 'typed' ? 0 : plan === 'alone' ? ALONE : TAUGHT;
  const tasks: Task[] = SHEETS.map(t => t.id === RINGED ? { ...t, minutes: ring, ...(plan === 'alone' ? { also: undefined } : {}) } : plan === 'both' && t.id === 'tail' ? { ...t, minutes: t.minutes / 2, also: 'cass' as const } : plan === 'both' && t.id === 'wing' ? { ...t, after: ['tail'] } : { ...t });
  while (done.size < tasks.length) {
    const t = tasks.find(x => !done.has(x.id) && (x.after ?? []).every(a => done.has(a)))!, start = Math.max(free[t.who], t.also ? free[t.also] : 0, ...(t.after ?? []).map(a => done.get(a)!.end)), end = start + t.minutes;
    done.set(t.id, { ...t, start, end }); free[t.who] = end; if (t.also) free[t.also] = end;
  }
  return SHEETS.map(t => done.get(t.id)!);
}
/** A day he isn't there. A ring somebody's rubbed out is a job somebody else can do; any other ring stands and waits for him, and so does everything behind it. */
export function without(plan: Plan): { done: string[]; waits: string[] } {
  const learned = plan === 'teach' || plan === 'both', done: string[] = []; for (const t of SHEETS) if ((t.after ?? []).every(a => done.includes(a)) && (t.who !== 'hollis' || (t.id === RINGED && learned))) done.push(t.id);
  return { done, waits: SHEETS.map(t => t.id).filter(id => !done.includes(id)) };
}
/** Everything that has moved, and how far, when a job turns out to take longer than nothing. */
export const moved = (was: readonly Placed[], now: readonly Placed[]): { id: string; by: number }[] => now.map((t, i) => ({ id: t.id, by: t.start - was[i].start })).filter(m => m.by !== 0);
export const late = (p: readonly Placed[]): string[] => p.filter(t => t.due !== undefined && t.end > t.due).map(t => t.id);
/** Everybody who has been told to be in the same place at the same minute. */
export const crowd = (p: readonly Placed[]): Hand[] => { const at = p.find(t => t.id === RINGED)!.start; return [...new Set(p.filter(t => t.start === at).flatMap(t => t.also ? [t.who, t.also] : [t.who]))]; };
