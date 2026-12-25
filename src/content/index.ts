// Every scene there is, by name.
import type { Script } from '../core/scene.ts';
import { kit, nell, ruth, wren } from './evening.ts';
import { wren18 } from './hangar.ts';
import { under } from './under.ts';

export const CONTENT = 'evening-1';
export const SCENES: Record<string, Script> = {
  nell, kit, ruth, wren, wren18, under,
};
