import type { Mesh } from '../kit.ts';
import { ferryHouse, ferryHull } from './ferry.ts';
import { bellCord, shipWheel, wheelhouse } from './wheelhouse.ts';
import { gangway, yardPier } from './pier.ts';
import { PIECES as landing } from './landing/index.ts';
import { PIECES as yard } from './yard/index.ts';
import { PIECES as rise } from './rise/index.ts';
import { PIECES as apart } from './apart/index.ts';
import { PIECES as water } from './water/index.ts';
import { PROPS } from '../props/index.ts';
import { specimen } from './grow.ts';

export type Options = Record<string, string | number | boolean>;
export type Piece = (opt?: Options) => Mesh;
/** Every set piece by name, for the bench and for the town itself. */
export const PIECES: Record<string, Piece> = { hull: ferryHull, house: ferryHouse, wheelhouse, shipWheel, bellCord, yardPier, gangway, specimen, ...landing, ...yard, ...rise, ...water, ...apart, ...PROPS,
  // Two pairs of birds have been given the same name. The big ones get another.
  fairHeron: landing.contestBird, wader: rise.heronBody, waderNeck: rise.heronNeck };
