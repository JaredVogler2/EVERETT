// The story says "the key, on the table, with tape on it". This says which prop
// that is and how it should be lying.
import type { Options } from '../pieces/index.ts';

const CALLED: Record<string, string> = { tuba: 'tubaCase', timetable: 'folded', case: 'worksCase', book: 'busBook', work: 'workOrder', key: 'bayKey', hands: 'handsBook', drum: 'spinnerDrum' };
/** Taken out and played, by whoever has it. Everywhere else the tuba is a bag and the case is a case. */
const PLAYED: Record<string, string> = { tuba: 'tubaPlayed', clarinet: 'clarinet', case: 'casePlayed' };
/** Hooks, nails and latches. Things here hang from where a hand would hold them; anywhere else they stand or lie. */
const HOOKS = new Set(['lantern.7', 'gus.lantern', 'yard.latch', 'floor.coat']);
/** These stay the way they were made: the piano is lashed to its poles, and tape goes on whatever it's stuck to. */
const FIXED = new Set(['piano', 'labels', 'chairTape']);
/** Nobody stands about holding these. They're on the floor, next to whoever brought them. */
const STOOD = new Set(['tuba', 'case', 'drum', 'drumkit', 'crate', 'chair', 'robot']);
/** One mesh, moving parts and all. To move them, leave out `whole` and see `RIGS`. */
const WHOLE = new Set(['heron', 'robot']);
/**
 * A point on the set is somewhere to look, and has no front. What a thing needs
 * to sit there properly: people come in at the gate from +X; on the spit he's at
 * +Z, on a crate; the spinner's cloth is a hand below its rim; the kettle's point
 * is its handle; and the ferry's is a metre over the boards.
 */
const NUDGE: Record<string, Options> = { 'ferry.timetable': { turn: Math.PI / 2 }, 'yard.latch': { turn: Math.PI / 2 }, 'spit.drum': { turn: Math.PI, ahead: -0.26, stool: 0 }, 'scrap.rim': { up: -0.123 }, 'gus.kettle': { ahead: 0.094, up: -0.09, round: 90 }, 'ferry.deck': { up: -0.945 } };
/** Already there: the bus has its own strip, the fair its own bird, and the landing rail hangs its own lamps. */
const BUILT = new Set(['bus.strip', 'fair.stand', 'lantern.3']), hung = (id: string, at: string) => id.startsWith('lamp') && at.startsWith('rail.');
/** These belong to a room, not to a hand, and somebody else has built them. */
const ROOMS = new Set(['board', 'lamp', 'yardLamp']);

/** What to cut for `s.thing(id, at, state)`. Null when there is nothing to hold: it's part of the room, or they've put it on. */
export function staged(id: string, at: string | null, state?: string | number): { piece: string; opt: Options } | null {
  if (!at || ROOMS.has(id) || BUILT.has(at) || hung(id, at) || state === 'worn') return null;
  if (state === 'played' && PLAYED[id] && at.startsWith('p:')) return { piece: PLAYED[id], opt: {} };
  const held = at === 'me' || at.startsWith('p:'), opt: Options = {}; if (state !== undefined) opt.state = state;
  if (WHOLE.has(id)) opt.whole = 1; if (at === 'floor.coat') opt.state = 'hook';
  Object.assign(opt, NUDGE[at]);
  // A visible surface layer, not a count of fares left in the whole fund.
  if (id === 'tin' && at === 'yard.latch') opt.count = state === 'take' ? 25 : state === 'in' ? 27 : 26;
  // The mat, the pen beside it and the two signed things stay put when
  // Gus changes where she's looking. The hammer rests across its socket.
  if (at === 'gus.roll') Object.assign(opt, { flat: true, turn: -.06 });
  if (at === 'gus.tape') opt.turn = id === 'key' ? 3.02 : id === 'hammer' ? -1.49 : -1.61;
  if (at === 'gus.key') opt.turn = -2.94;
  if (at === 'gus.hammer') opt.turn = -1.52;
  if (id === 'hammer' && (at === 'gus.tape' || at === 'gus.hammer')) opt.flat = true;
  // In a hand the thin axis of the fare faces out of the palm. Turning it
  // onto a table first makes the hands measure the edge as its face.
  if (held && id === 'token' && state === 'palm') opt.down = 0;
  else if (STOOD.has(id) || (held ? state === 'palm' : !HOOKS.has(at) && !FIXED.has(id))) opt.down = 1;
  return { piece: at === 'office.coats' ? 'coatPile' : CALLED[id] ?? id, opt };
}
