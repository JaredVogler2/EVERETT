// The town side, from the kerb to the Lamp, and the river it looks at.
import type { Piece } from '../index.ts';
import { dellHouse } from './dell.ts';
import { riseGardens, riseHill } from './gardens.ts';
import { gusHouse } from './gus.ts';
import { lampTower, lowWater } from './lamp.ts';
import { nellHouse } from './nell.ts';
import { streetNorth } from './north.ts';
import { pumpHouse } from './pump.ts';
import { riseStreet } from './rise.ts';
import { channelMarks, rowboat, spit } from './river.ts';
import { farShore } from './shore.ts';
import { clubInside, grocerInside, repairInside } from './shops.ts';
import { streetSouth } from './south.ts';
import { streetRoad } from './street.ts';
import { riseFar } from './far.ts';
import { boxcar, flatcar, locomotive, tankcar } from './train.ts';
import { crab, gull, gullWing, heronBody, heronNeck, washingLine } from './wild.ts';

export const PIECES: Record<string, Piece> = { 'frontStreet.road': streetRoad, 'frontStreet.north': streetNorth, 'frontStreet.south': streetSouth, 'rise.street': riseStreet, 'rise.gardens': riseGardens, 'rise.hill': riseHill, nellHouse, pumpHouse, gusHouse, dellHouse, lampTower, lowWater, grocerInside, repairInside, clubInside, farShore, spit, channelMarks, rowboat, gull, gullWing, heronBody, heronNeck, 'heronBody.neck': heronNeck, crab, washingLine, locomotive, boxcar, flatcar, tankcar, riseFar };
