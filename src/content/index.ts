// Every scene there is, by name.
import type { Script } from '../core/scene.ts';
import { kit, nell, ruth, wren } from './evening.ts';

export const CONTENT = 'evening-1';
export const SCENES: Record<string, Script> = {
  nell, kit, ruth, wren,
  *under(s) { s.cut('under', s.stage.you.pid, 'under.eye'); for (;;) yield* s.ask('drift', [{ id: 'drift', say: 'Drift', how: 'wait' }], { self: 'drift' }); },
};
