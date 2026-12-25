import type { Mesh } from '../kit.ts';
import { bellCord, ferryHouse, ferryHull, shipWheel, wheelhouse } from './ferry.ts';
import { gangway, yardPier } from './pier.ts';
import { PIECES as landing } from './landing/index.ts';
import { PIECES as yard } from './yard/index.ts';
import { PIECES as rise } from './rise/index.ts';
import { PROPS } from '../props/index.ts';

export type Options = Record<string, string | number | boolean>;
export type Piece = (opt?: Options) => Mesh;
/** Every set piece by name, for the bench and for the town itself. */
export const PIECES: Record<string, Piece> = { hull: ferryHull, house: ferryHouse, wheelhouse, shipWheel, bellCord, yardPier, gangway, ...landing, ...yard, ...rise, ...PROPS };
