// Every scene there is, by name.
import type { Script } from '../core/scene.ts';
import { kit, nell, ruth, wren } from './evening.ts';
import { wren18 } from './hangar.ts';
import { dell1, dell2, dell3 } from './dell.ts';
import { gus1, gus2, gus3, thea } from './gus.ts';
import { life } from './life.ts';
import { AFTERNOONS, NOON } from './afternoons/index.ts';
import { beside } from './overlap.ts';
import { pim1, pim2, pim3 } from './pim.ts';
import { under } from './under.ts';

export { AFTERNOONS };
export const CONTENT = 'evening-10';
export const SCENES: Record<string, Script> = {
  nell, kit, ruth, wren, wren18, under, gus1, gus2, gus3, thea, dell1, dell2, dell3, pim1, pim2, pim3, life, beside, ...NOON,
};
