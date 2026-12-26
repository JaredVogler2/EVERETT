import type { Piece } from '../index.ts';
import { baitShop } from './bait.ts';
import { bus, busDoor, busTyre, busWheel } from './bus.ts';
import { busDash, busInside } from './cabin.ts';
import { contestBird, fair, fairBird, fairCrank } from './fair.ts';
import { hallPanes, landingFar } from './far.ts';
import { fishTables } from './fish.ts';
import { landingGreen } from './green.ts';
import { landingGround } from './ground.ts';
import { hall } from './hall.ts';
import { hallInside } from './inside.ts';
import { townPier } from './pier.ts';
import { lanternRail } from './rail.ts';
import { wrenDoor, wrenRoom } from './room.ts';
import { shelter } from './shelter.ts';

export const PIECES: Record<string, Piece> = { landingGround, landingGreen, townPier, bus, busInside, busDash, busDoor, busWheel, busTyre, shelter, lanternRail, fishTables, baitShop, wrenRoom, wrenDoor, hall, hallInside, hallPanes, fair, contestBird, fairCrank, fairBird, landingFar };
