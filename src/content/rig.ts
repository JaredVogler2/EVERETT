// Everything a Game needs to run: the scenes, and a town to run them in.
import type { Rig } from '../core/game.ts';
import type { TownApi } from '../core/town/types.ts';
import { CONTENT, SCENES } from './index.ts';

const missing = (): never => { throw new Error('The town has not been built yet'); };
let make: (seed: number) => TownApi = missing, open: (packed: object) => TownApi = missing;
/** The population is large, so it is handed in rather than imported here. */
export const settleTown = (m: typeof make, o: typeof open): void => { make = m; open = o; };
export const rig = (): Rig => ({ scenes: SCENES, town: s => make(s), open: p => open(p), content: CONTENT });
