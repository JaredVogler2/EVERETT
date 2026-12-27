// Everything that has the river for a neighbor, and what it has done about it.
import type { Piece } from '../index.ts';
import { marshFar, marshRow, marshYards } from './row.ts';
import { egret, egretNeck, pelican, pelicanWings } from './birds.ts';
import { shrimpBoat } from './boats.ts';
import { shrimpDock, shrimpYard } from './dock.ts';
import { workshopRow, workshopYards } from './shops.ts';

export const PIECES: Record<string, Piece> = { marshRow, marshYards, marshFar, workshopRow, workshopYards, shrimpBoat, shrimpDock, shrimpYard, egret, egretNeck, pelican, pelicanWings };
