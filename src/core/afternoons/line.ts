// What a cart with one eye can see: the darkest line in front of it. It was
// built to follow tape. Nobody told it that a shadow isn’t tape.
export const EYE = { /** Black tape, after a winter of feet. */ tape: 40, /** The bar of the window lies across it, and gets darker as the sun gets lower. */ bar: 26, /** The join in the path. */ tar: 45, /** The gutter that goes by the bins. */ gutter: 47, /** The edge of the pier. */ edge: 50, /** The painted box where the bus stops. */ box: 52, /** Somebody standing next to a line. */ you: 9 } as const;
/** At half past three it starts, and it gains one every two minutes. */
export const shade = (m: number): number => EYE.bar + Math.floor(m / 2);
export type End = 'piano' | 'bin' | 'bus' | 'ferry';
export interface Fork { at: 'tape' | 'path' | 'pier'; /** What it reads, left and right. */ left: number; right: number; goes: 'left' | 'right' }
const fork = (at: Fork['at'], left: number, right: number): Fork => ({ at, left, right, goes: right > left ? 'right' : 'left' });
/** Minutes past half past three when it's let go, and where she is standing at the two places where it has to make up its mind. */
export interface Watch { start: number; path: 'left' | 'right'; pier: 'left' | 'right' }
export const first = (start: number): Fork => fork('tape', EYE.tape, shade(start));
export const second = (stand: Watch['path']): Fork => fork('path', EYE.gutter + (stand === 'left' ? EYE.you : 0), EYE.tar + (stand === 'right' ? EYE.you : 0));
export const third = (stand: Watch['pier']): Fork => fork('pier', EYE.edge + (stand === 'left' ? EYE.you : 0), EYE.box + (stand === 'right' ? EYE.you : 0));
export function follow(w: Watch): End { return first(w.start).goes === 'left' ? 'piano' : second(w.path).goes === 'left' ? 'bin' : third(w.pier).goes === 'left' ? 'ferry' : 'bus'; }
