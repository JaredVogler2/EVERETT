// Places that belong to whoever is in them, and the ones the town has not built yet.
import type { Piece } from '../index.ts';
import { room } from './county.ts';
import { deepTable, onTable } from './desk.ts';
import { deepFish, deepFloor, deepHull, deepPiles, deepProp, sign, under } from './deep.ts';
import { home } from './home.ts';
import { callBoats, crossingBridge, lastPost } from './later.ts';
import { aground, flat, ironBar } from './noon.ts';
import { station } from './station.ts';
import { boatLamp, crutch, dueFlag, hours, jobStrip, rowOar, sweep, waitLine } from './work.ts';

export const PIECES: Record<string, Piece> = { home, room, aground, flat, ironBar, lastPost, callBoats, crossingBridge, station, deepFish, deepFloor, deepHull, deepPiles, deepProp, deepTable, onTable, sign, under, boatLamp, rowOar, sweep, crutch, jobStrip, waitLine, hours, dueFlag };
