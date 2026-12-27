// Ways of paying attention. Each is learned by doing something once, and
// carried by whoever comes next. It buys a look nobody else would think to
// take, and that look is paid for out of the same small allowance as the rest.
import type { World } from '../core/world.ts';
import { evening, KIT, went } from '../core/evening.ts';
import type { Act, Scene } from '../core/scene.ts';
import { minutesOf, numbers, say } from './tell.ts';

export interface HabitKind {
  id: string;
  /** Said as something you do, never as something you have. */
  say: string;
  /** What you did that taught it. Null when you never did. */
  from: (w: World) => string | null;
  /** The small thing that stands for it. */
  sign: string;
  object: string;
}
const did = (w: World, ...keys: string[]) => w.story.trace.find(t => keys.some(k => `${t.key.split('#')[0]}:${t.a}` === k)), MOST = 2;
// The same question at Wren's bed can be answered three different ways.
const AT_THE_DOOR = 'Somebody knocked, and you knocked back.';
function replyAtBed(w: World): string {
  const c = w.story.choices;
  const e = w.story.evening ?? evening({ pilot: c.pilot ?? 'sail', runner: c.runner ?? 'keep', driver: c.driver ?? 'leave', ...(c.seat ? { seat: c.seat } : {}) }, numbers(w));
  if (!went(e, KIT)) return 'A light blinked across the water. You answered with the lamp.';
  return e.ride === 'ferry' ? AT_THE_DOOR : 'You tapped on the wall. He answered on the bed frame.';
}
export const HABITS: readonly HabitKind[] = [
  { id: 'listen', say: 'Listen for somebody running', sign: 'boots', object: 'boots', from: w => did(w, 'nell/look:quay') ? 'You leaned out, and there were two people behind a train.' : did(w, 'beside/now:pier') ? 'You looked back, and there were two people behind a train.' : null },
  { id: 'ask', say: 'Ask who else is waiting', sign: 'timetable', object: 'timetable', from: w => did(w, 'nell/look:dell') ? 'You asked him what he was tapping for.' : did(w, 'ruth/gate:mirror') ? 'You asked him who the other half was for.' : null },
  { id: 'quiet', say: 'Let the quiet go on a bit longer', sign: 'glass', object: 'glass', from: w => did(w, 'ruth/why:quiet') ? 'Nobody asked, and you didn’t say.' : did(w, 'wren18/lesson:wait') ? 'You let her find out.' : did(w, 'kit/breath:wait') ? 'You stood there and just breathed.' : did(w, 'beside/over:quiet') ? 'You sat behind her the whole way over, and neither of you said anything.' : null },
  { id: 'answer', say: 'Answer a knock', sign: 'knocker', object: 'knocker', from: w => did(w, 'wren/knock:knock') ? replyAtBed(w) : did(w, 'wren18/crate:knock') ? 'There was only a spring in there, and you knocked back.' : did(w, 'wren/seven:knock') ? 'Somebody was playing on the other side, and you did it back with a lamp.' : null },
  { id: 'tally', say: 'Count who gets left', sign: 'pencil', object: 'pencil', from: w => did(w, 'nell/look:chart') ? 'There was a second list, down the margin, in pencil.' : did(w, 'beside/over:count') ? 'You asked her what the pencil was for.' : null },
  { id: 'hands', say: 'Find the one job only one person can do', sign: 'ring', object: 'circled name', from: w => did(w, 'wren18/before:rings') ? 'You asked about the pencil rings.' : null },
];
export const habitKind = (id: string): HabitKind => HABITS.find(h => h.id === id)!;
/** Everything this history has taught that nobody is carrying. Something you put down is still there to pick up. */
export const offered = (w: World): { kind: HabitKind; from: string }[] => HABITS.flatMap(kind => { const from = kind.from(w); return from && !holds(w, kind.id) ? [{ kind, from }] : []; });
export const holds = (w: World, id: string): boolean => w.story.active.includes(id);
export const full = (w: World): boolean => w.story.active.length >= MOST;
export function pickUp(w: World, id: string): void {
  const from = habitKind(id).from(w); if (!from) return; const last = w.story.lives[w.story.lives.length - 1];
  if (!w.story.habits.some(h => h.id === id)) w.story.habits.push({ id, learned: { t: w.t, who: last?.who ?? 0, from, branchKey: w.story.seen.join('>').slice(-80) }, tried: 0, cost: 0 });
  if (!holds(w, id) && !full(w)) w.story.active.push(id);
}
/** Somebody with these already in their pockets, for looking at one scene without living everything before it. No way of playing comes through here. */
export const carrying = (habits: readonly string[]) => (w: World): void => { for (const id of habits.filter(h => HABITS.some(k => k.id === h))) { w.story.habits.push({ id, learned: { t: 0, who: 0, from: 'A test put it there.', branchKey: '' }, tried: 0, cost: 0 }); w.story.active.push(id); } };
export function letGo(w: World, id: string): void { w.story.active = w.story.active.filter(x => x !== id); }

/**
 * A look that only comes to mind if you carry the habit. It is paid for out of
 * the same few minutes as everything else, so whoever listens for feet is not
 * looking at the ledger. It says what you do, never what you know: whoever you
 * are now has not met anybody you used to be.
 */
export const inclined = (s: Scene, id: string, act: Act): Act[] => holds(s.world, id) ? [{ ...act, habit: id }] : [];
/** What the body does about it. It is the same in every life. Somebody who knew you would know it. */
const BODY: Record<string, (s: Scene) => void> = {
  listen: s => s.me({ act: 'listen' }), ask: s => s.me({ act: 'lean' }), quiet: s => s.me({ act: 'wait' }), answer: s => s.me({ act: 'answer' }), tally: s => s.me({ act: 'count' }), hands: s => s.me({ act: 'look' }),
};
/** It came up, and you went with it. `there` is whether there was anything to notice. Whether it was worth it is for the player to say. */
export function used(s: Scene, id: string, there: boolean, cost = 0): void {
  const h = s.world.story.habits.find(x => x.id === id); if (h) { h.tried++; h.cost += cost; if (there) h.found = (h.found ?? 0) + 1; } BODY[id]?.(s);
}
const times = (n: number): string => n === 1 ? 'once' : n === 2 ? 'twice' : `${say(n)} times`, spent = (m: number): string => m <= 90 ? minutesOf(m) : m < 1440 ? `about ${m < 105 ? 'an hour and a half' : `${say(Math.round(m / 60))} hours`}` : 'days';
/** What it has come to so far, for anybody who wants to look at it before they put it down. */
export function record(w: World, id: string): string {
  const h = w.story.habits.find(x => x.id === id); if (!h) return '';
  // Older saves used the line about the door for all three encounters.
  const from = id === 'answer' && h.learned.from === AT_THE_DOOR && did(w, 'wren/knock:knock') ? replyAtBed(w) : h.learned.from;
  if (!h.tried) return `${from} You haven’t tried it since.`;
  const t = times(h.tried), f = h.found ?? 0;
  return `${from} ${t.charAt(0).toUpperCase()}${t.slice(1)} since.${h.cost ? ` It’s cost ${spent(h.cost)}.` : ''} ${!f ? 'Nothing came of it.' : f === h.tried ? 'There was always something.' : `There was something ${times(f)}.`}`;
}
