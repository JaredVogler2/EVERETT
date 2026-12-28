// Everything a Game needs to run: the scenes, and a town to run them in.
import type { Rig } from '../core/game.ts';
import { castId, type CastKey } from '../core/cast.ts';
import { at } from '../core/clock.ts';
import type { TownApi } from '../core/town/types.ts';
import { CONTENT, SCENES } from './index.ts';
import { pastOf } from './overlap.ts';
import { TOKEN_TIN } from './gus.ts';
import { retrace } from './under.ts';

const missing = (): never => { throw new Error('The town has not been built yet'); };
let make: (seed: number) => TownApi = missing, open: (packed: object) => TownApi = missing;
/**
 * People a scene is waiting for. The town rolls dice for everybody else, and
 * would for them: until the day their last scene is over, only a scene can kill
 * them or send them away. After that they are as unlucky as anyone.
 */
const WAITED: readonly [until: number, who: readonly CastKey[]][] = [
  [at(1, 330), ['mags', 'ferris']], [at(2, 300), ['emmett']], [at(4, 126), ['gus', 'hob']], [at(9, 165), ['loretta']], [at(15, 210), ['linus', 'thea', 'june', 'bix', 'cass', 'osric']], [at(20, 70), ['tolly']],
  [at(24, 104), ['nell', 'kit', 'jo', 'wren', 'dell', 'hollis', 'finch', 'ari', 'harlan', 'nessa', 'priya', 'lottie', 'corvin', 'tam', 'ruth', 'emeline', 'walt']], [at(34, 289), ['pim']],
];
/** And on Payday they are all at the works, with nineteen envelopes on the desk. What becomes of them after five o'clock that day is for whoever is sitting there to say, and then for the works. */
const PAYROLL: readonly CastKey[] = ['kit', 'jo', 'dell', 'hollis', 'ferris'], FIVE = at(1, 320, 17 * 60);
/** Three of their days are spent in a works that is going. The bank waits that long for its money, and not a day longer, unless one of them sells. */
const LETS = at(9, 165);
/** The population is large, so it is handed in rather than imported here. */
export const settleTown = (m: typeof make, o: typeof open): void => { make = m; open = o; };
const settled = (seed: number): TownApi => { const t = make(seed); for (const [until, who] of WAITED) for (const k of who) t.tell({ k: 'stay', who: castId(k), until }); for (const k of PAYROLL) t.tell({ k: 'keeps', who: castId(k), until: FIVE }); t.tell({ k: 'lets', until: LETS }); return t; };
// Earlier saves promised a future refill the town had yet to record.
const reviseStory: Rig['reviseStory'] = story => {
  const first = story.keepsakes.tin?.trail[0];
  if (first?.to === 'gate' && first.how === 'Gus filled it, and after that somebody always did.') first.how = TOKEN_TIN;
};
// Before evening-10, gossip could change the feelings of somebody who
// wasn't there. Rebuild those days from the choices, including later visits.
const replayOnUpgrade: Rig['replayOnUpgrade'] = c => /^life(?:~\d+)?\/(?:rumor|round|classmate)(?:#\d+)?$/.test(c.k);
export const rig = (): Rig => ({ scenes: SCENES, town: settled, open: p => open(p), content: CONTENT, retrace, reviseStory, replayOnUpgrade, doors: { beside: w => ({ past: pastOf(w) }) } });
