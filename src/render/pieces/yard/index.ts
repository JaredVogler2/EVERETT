// Bellwether Air Works and its yard, by name.
import type { Piece } from '../index.ts';
import { yardGround } from './ground.ts';
import { yardGate } from './gate.ts';
import { hangar } from './hangar.ts';
import { hangarFrame } from './frame.ts';
import { hangarBays } from './bays.ts';
import { hangarStores } from './stores.ts';
import { hangarCommon } from './common.ts';
import { hangarFour } from './four.ts';
import { catwalk, office } from './office.ts';
import { kitchen, kitchenFan } from './kitchen.ts';
import { scrapBins } from './scrap.ts';
import { launchBoat } from './boat.ts';
import { yardFar, yardLamp } from './far.ts';
import { fixture, fixtureCrank, fixtureHead, fixtureSpindle, peg, pegboard } from './jig.ts';
import { fixtureWheel } from './wheel.ts';
import { floatplane, floatplaneProp } from './plane.ts';
import { craftFour, craftIsland, craftMail, craftYellow } from './craft.ts';

export const PIECES: Record<string, Piece> = {
  yardGround, yardGate, hangar,
  hangarInside: hangarFrame, 'hangarInside.bays': hangarBays, 'hangarInside.stores': hangarStores, 'hangarInside.common': hangarCommon, 'hangarInside.four': hangarFour,
  office, catwalk,
  'craft.yellow': craftYellow, 'craft.island': craftIsland, 'craft.mail': craftMail, 'craft.four': craftFour,
  kitchen, kitchenFan, scrapBins, launchBoat, yardFar, yardLamp,
  fixture, fixtureHead, fixtureSpindle, fixtureCrank, fixtureWheel, pegboard, peg,
  floatplane, floatplaneProp,
};
