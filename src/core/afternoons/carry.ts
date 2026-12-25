// A steel cabinet, two people and sixteen steps. Whoever goes below has more
// of it, because the weight leans that way. How much more depends on how steep
// it is and how thick the thing is, and nothing else.
export const STAIR = { steps: 16, /** Rise over run, in hundredths. */ slope: 75, /** Inches. */ tall: 34, deep: 17, /** Pounds. It isn’t the cabinet that’s heavy. */ empty: 110, drawer: 45, drawers: 4 } as const;
/** What each of them has got in their hands, in pounds carried down a step, before they have to put it down. */
export const GRIP = { kit: 2100, jo: 1250 } as const;
export interface Carry { below: 'kit' | 'jo'; /** The drawers stay in. */ full: boolean }
export interface Load { weight: number; below: number; above: number; /** The steps they have to stop at. */ rests: number[]; minutes: number }
export function carry(c: Carry): Load {
  const weight = STAIR.empty + (c.full ? STAIR.drawer * STAIR.drawers : 0), below = Math.round(weight * (STAIR.tall * 100 + STAIR.deep * STAIR.slope) / (STAIR.tall * 200)), above = weight - below;
  const other = c.below === 'kit' ? 'jo' : 'kit', reach = Math.min(Math.floor(GRIP[c.below] / below), Math.floor(GRIP[other] / above)), rests: number[] = []; for (let i = reach; i < STAIR.steps; i += reach) rests.push(i);
  return { weight, below, above, rests, minutes: 6 + rests.length * 5 + (c.full ? 0 : 2 * STAIR.drawers) };
}
/** Flat to full, and then the club’s own rule: when you’re full, go. */
export const CHARGE = 325;
