// The shelf: whose they are, when they are, and when they wash up.
import type { Script } from '../../core/scene.ts';
import type { World } from '../../core/world.ts';
import { ARI, JO, KIT, NELL, RUTH, WREN } from '../../core/evening.ts';
import { cabinet, CABINET } from './cabinet.ts';
import { circle, CIRCLE } from './circle.ts';
import { count, COUNT } from './count.ts';
import { door, DOOR } from './door.ts';
import { exclusive, EXCLUSIVE } from './exclusive.ts';
import { flat, FLAT } from './flat.ts';
import { hidden, HIDDEN } from './hidden.ts';
import { knees, KNEES } from './knees.ts';
import { lowwater, LOWWATER } from './lowwater.ts';
import { mudflat, MUDFLAT } from './mudflat.ts';
import { overnight, OVERNIGHT } from './overnight.ts';
import { strainer } from './strainer.ts';
import { thousand, THOUSAND } from './thousand.ts';
import { over, type Afternoon } from './noon.ts';

export type { Afternoon } from './noon.ts';
const flag = (w: World, k: string): boolean => w.story.flags[k] === true;
/** The last shift has been worked. Nothing from after it washes up before that. */
const shifted = (w: World): boolean => w.story.flags['w18.done'] === true;
const ALL: Afternoon[] = [
  { id: 'count', scene: 'count', who: NELL, t: () => COUNT, say: 'A clipboard with a wet form on it', aside: 'Nell, that November', on: 'under.lost.count', open: () => true },
  { id: 'door', scene: 'door', who: JO, t: () => DOOR, say: 'A small cart in a paper collar', aside: 'Jo, that April', on: 'under.lost.door', open: () => true },
  { id: 'hidden', scene: 'hidden', who: RUTH, t: () => HIDDEN, say: 'A key off a keyboard. It says N', aside: 'Ruth, that February', on: 'under.lost.hidden', open: () => true },
  { id: 'knees', scene: 'knees', who: KIT, t: () => KNEES, say: 'A wooden heron, on its side', aside: 'Kit, that January', on: 'under.lost.knees', open: w => w.story.keepsakes.heron?.holder === WREN },
  { id: 'thousand', scene: 'thousand', who: KIT, t: () => THOUSAND, say: 'A very small cake, in a box', aside: 'Kit, two springs on', on: 'under.lost.thousand', open: w => over(w, 'knees') || over(w, 'hidden') || flag(w, 'g.done') },
  { id: 'exclusive', scene: 'exclusive', who: ARI, t: () => EXCLUSIVE, say: 'A timetable somebody’s written in', aside: 'Ari, two springs on', on: 'under.lost.exclusive', open: w => over(w, 'hidden') || flag(w, 'd.done') },
  { id: 'mudflat', scene: 'mudflat', who: WREN, t: () => MUDFLAT, say: 'A sign that says SOFT', aside: 'Wren, when she’s nineteen', on: 'under.lost.mudflat', open: w => shifted(w) },
  { id: 'circle', scene: 'circle', who: WREN, t: () => CIRCLE, say: 'A pencil with nothing left of it', aside: 'Wren, on Monday', on: 'under.lost.circle', open: w => shifted(w) },
  { id: 'cabinet', scene: 'cabinet', who: JO, t: () => CABINET, say: 'A blue drawer full of left hands', aside: 'Jo, four summers on', on: 'under.lost.cabinet', open: w => over(w, 'door') || flag(w, 'g.done') },
  { id: 'flat', scene: 'flat', who: RUTH, t: () => FLAT, say: 'A board with one word painted out', aside: 'Ruth, two summers on', on: 'under.lost.flat', open: w => over(w, 'thousand') || flag(w, 'g.done') },
  { id: 'lowwater', scene: 'lowwater', who: NELL, t: () => LOWWATER, say: 'One small shoe, full of sand', aside: 'Nell, three summers on', on: 'under.lost.lowwater', open: w => over(w, 'count') || flag(w, 'd.done') },
  { id: 'overnight', scene: 'overnight', who: ARI, t: () => OVERNIGHT, say: 'A battery with a boat’s name on it', aside: 'Ari, three winters on', on: 'under.lost.overnight', open: w => over(w, 'exclusive') || over(w, 'thousand') || flag(w, 'd.done') },
];
export const AFTERNOONS: readonly Afternoon[] = ALL.map(a => ({ ...a, open: (w: World) => !over(w, a.id) && a.open(w) }));
export const NOON: Record<string, Script> = { count, door, hidden, knees, thousand, exclusive, mudflat, circle, cabinet, flat, lowwater, overnight, strainer };
