// Ways of paying attention. Each is learned by doing something once, and
// carried by whoever comes next. It buys a look nobody else would think to
// take, and that look is paid for out of the same small allowance as the rest.
import type { World } from '../core/world.ts';
import type { Act, Scene } from '../core/scene.ts';

export interface HabitKind {
  id: string;
  /** Said as something you do, never as something you have. */
  say: string;
  /** What you did that taught it. Null when you never did. */
  from: (w: World) => string | null;
  /** The small thing that stands for it. */
  sign: string;
}
const did = (w: World, ...keys: string[]) => w.story.trace.find(t => keys.some(k => `${t.key.split('#')[0]}:${t.a}` === k)), MOST = 2;
export const HABITS: readonly HabitKind[] = [
  { id: 'listen', say: 'Listen for somebody running', sign: 'boots', from: w => did(w, 'nell/look:quay') ? 'You leaned out, and there were two people behind a train.' : null },
  { id: 'ask', say: 'Ask who else is waiting', sign: 'timetable', from: w => did(w, 'nell/look:dell') ? 'You asked him what he was tapping for.' : did(w, 'ruth/gate:mirror') ? 'You asked him who the other half was for.' : null },
  { id: 'quiet', say: 'Let the quiet go on a bit longer', sign: 'glass', from: w => did(w, 'ruth/why:quiet') ? 'Nobody asked, and you didn’t say.' : did(w, 'wren18/lesson:wait') ? 'You let her find out.' : did(w, 'kit/breath:wait') ? 'You stood there and just breathed.' : null },
  { id: 'answer', say: 'Answer a knock', sign: 'knocker', from: w => did(w, 'wren/knock:knock') ? 'Somebody knocked, and you knocked back.' : did(w, 'wren18/crate:knock') ? 'There was only a spring in there, and you knocked back.' : null },
  { id: 'tally', say: 'Count who gets left', sign: 'pencil', from: w => did(w, 'nell/look:chart') ? 'There was a second list, down the margin, in pencil.' : null },
  { id: 'hands', say: 'Find the one job only one person can do', sign: 'ring', from: w => did(w, 'wren18/before:rings') ? 'You asked about the pencil rings.' : null },
];
export const habitKind = (id: string): HabitKind => HABITS.find(h => h.id === id)!;
/** Everything this history has taught and nobody has picked up yet. */
export const offered = (w: World): { kind: HabitKind; from: string }[] => HABITS.flatMap(kind => { const from = kind.from(w); return from && !w.story.habits.some(h => h.id === kind.id) ? [{ kind, from }] : []; });
export const holds = (w: World, id: string): boolean => w.story.active.includes(id);
export const full = (w: World): boolean => w.story.active.length >= MOST;
export function pickUp(w: World, id: string): void {
  const from = habitKind(id).from(w); if (!from) return; const last = w.story.lives[w.story.lives.length - 1];
  if (!w.story.habits.some(h => h.id === id)) w.story.habits.push({ id, learned: { t: w.t, who: last?.who ?? 0, from, branchKey: w.story.seen.join('>').slice(-80) }, tried: 0, cost: 0 });
  if (!holds(w, id) && !full(w)) w.story.active.push(id);
}
export function letGo(w: World, id: string): void { w.story.active = w.story.active.filter(x => x !== id); }

/**
 * A look that only comes to mind if you carry the habit. It takes the place of
 * another one: whoever listens for feet is not looking at the ledger.
 */
export function inclined(s: Scene, id: string, act: Act): Act[] { return holds(s.world, id) ? [{ ...act, id: act.id }] : []; }
/** It came up. Whether it helped is for the player to say. */
export function used(s: Scene, id: string, cost = 0): void { const h = s.world.story.habits.find(x => x.id === id); if (h) { h.tried++; h.cost += cost; } }
