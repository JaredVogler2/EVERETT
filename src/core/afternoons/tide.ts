// Low water in the Cut. The sea goes out for six hours and comes back for six,
// slow at each end and fast in the middle: a twelfth of it in the first hour,
// then two, three, three, two, and one. Whole inches, whole minutes.
const TWELFTHS = [0, 1, 3, 6, 9, 11, 12] as const;
export const EBB = 360;
/** How far it has fallen since high water, for a tide of this many inches. */
export function fallen(minutes: number, range: number): number {
  const m = Math.max(0, Math.min(2 * EBB, minutes)), x = m > EBB ? 2 * EBB - m : m, h = Math.min(5, Math.floor(x / 60));
  return Math.floor(range * (TWELFTHS[h] * 60 + (TWELFTHS[h + 1] - TWELFTHS[h]) * (x - h * 60)) / 720);
}
/** Where the Soonest lies off the bar on a Saturday in June. High water was at ten to twelve. */
export const BAR = { high: 11 * 60 + 50, range: 96, /** Of water there at the top of the tide. */ deep: 76, /** What she draws. */ draws: 40, /** When the first of the sand shows. */ sand: 130, /** Between ringing for four children and having four children. */ boarding: 4 } as const;
/** The pole, at a minute of the day. */
export const pole = (minute: number): number => BAR.deep - fallen(minute - BAR.high, BAR.range);
export const aground = (minute: number): boolean => pole(minute) <= BAR.draws;
/** When the same water comes back. */
export function floats(from: number): number { let m = Math.max(from, BAR.high + EBB); while (aground(m)) m++; return m; }

/** The yellow plane, on the wrong side of the same sand, ten years later. Low water was at five past nine. */
export const FLAT = {
  low: 9 * 60 + 5, start: 9 * 60 + 40, range: 96, /** Inches it has to come up before it's round her wheels, and before it's in the engine. */ wheels: 9, engine: 31,
  /** Plank-lengths of mud. */ bays: 10, planks: 6, /** To lay one from the pile with everybody carrying, to pull her one length, and for two people to dig one out from behind and take it round to the front. */ lay: 1, pull: 2, fetch: 3, /** To get her out again when she goes in. */ dig: 14, /** The rope turns a little more after you've stopped. */ creep: 1,
} as const;
export const risen = (minute: number): number => FLAT.range - fallen(minute - FLAT.low + EBB, FLAT.range);
/** The minute the water has come up this far. */
export function reaches(inches: number): number { let m = FLAT.low; while (risen(m) < inches) m++; return m; }
export interface Haul { /** When she is on the hard sand. */ done: number; bogged: number; /** When she first went in. */ at: number; /** Inches up the wheels when she came out. */ wet: number; saved: boolean }
/** Lay this many before anybody pulls. After that some of them pull while the others fetch, and if there's no wood in front of her when she stops, she doesn't stop. */
export function haul(first: number): Haul {
  let m: number = FLAT.start + first * FLAT.lay, ahead = first, pile = FLAT.planks - first, behind = 0, gone = 0, bogged = 0, fetching = 0, went = 0;
  const work = (minutes: number) => { for (let i = 0; i < minutes; i++) { m++; if (!pile && !behind) { fetching = 0; continue; } if (++fetching >= FLAT.fetch) { fetching = 0; if (pile) pile--; else behind--; ahead++; } } };
  while (gone < FLAT.bays) {
    if (!ahead) { bogged++; went ||= m; work(FLAT.dig); if (!ahead) { ahead++; if (pile) pile--; else behind--; } }
    ahead--; work(FLAT.pull); gone++; behind++; if (gone < FLAT.bays && ahead < FLAT.creep && !pile && behind > 0) work(FLAT.fetch - fetching);
  }
  return { done: m, bogged, at: went, wet: Math.max(0, risen(m) - FLAT.wheels), saved: risen(m) < FLAT.engine };
}
