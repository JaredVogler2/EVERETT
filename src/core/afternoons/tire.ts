// One lane of road over a marsh, a truck standing in it on three good wheels,
// and a train. A corner of the truck weighs nine hundred pounds, which is a lot
// for a jack that has to be found and not very much for nine people.
export const ROAD = { /** Minutes past eight. */ stops: 28, /** From there to the station. */ on: 7, train: 42, corner: 900, /** What most people can lift, once, if they're all doing it. */ each: 115, find: 3, nuts: 2, wheel: 1, down: 1, /** To get everybody down and standing in the right place, the first time. */ ask: 1, shove: 2, away: 2, alone: 14 } as const;
export type Way = 'jack' | 'hands' | 'ditch' | 'wait';
export interface Fix { minutes: number; /** Whether there were enough of them. */ up: boolean; truck: 'goes' | 'marsh' }
/** `hands` is everybody who's got down. `known` is when they've done it before. */
export function fix(way: Way, hands = 2, known = false): Fix {
  if (way === 'wait') return { minutes: ROAD.alone, up: true, truck: 'goes' };
  if (way === 'ditch') return { minutes: ROAD.shove + ROAD.away, up: true, truck: 'marsh' };
  if (way === 'jack') return { minutes: ROAD.find + ROAD.nuts * 2 + ROAD.wheel + ROAD.down, up: true, truck: 'goes' };
  const up = hands * ROAD.each >= ROAD.corner; return up ? { minutes: (known ? 0 : ROAD.ask) + ROAD.nuts * 2 + (known ? 0 : ROAD.wheel), up, truck: 'goes' } : { minutes: ROAD.ask + fix('jack').minutes, up, truck: 'goes' };
}
export const enough = (hands: number): boolean => hands * ROAD.each >= ROAD.corner;
/** Who is on the platform in time, and by how many minutes. */
export const spare = (minutes: number): number => ROAD.train - (ROAD.stops + minutes + ROAD.on);
