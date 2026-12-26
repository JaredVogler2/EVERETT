// Every way through one of the afternoons. Nothing is rolled: it takes the
// first answer all the way down, and then goes back for the ones it didn't take.
import assert from 'node:assert/strict';
import { Game } from '../src/core/game.ts';
import type { View } from '../src/core/scene.ts';
import type { World } from '../src/core/world.ts';
import { fiddle, rig } from './wander.ts';

/** The last of the views is the river again, and everything that happened after the last thing you did. */
export interface Route { took: string[]; views: View[]; world: World }
type Flags = Record<string, string | number | boolean>;
/** What an afternoon leaves behind it. Two routes that leave the same things are the same outcome, however different they were to sit through. */
export const left = (w: World, id?: string): string => JSON.stringify(Object.entries(w.story.flags).filter(([k]) => k.startsWith(id ? `a.${id}.` : 'a.')).sort());
export function routes(scene: string, flags: Flags = {}, most = Infinity): Route[] {
  const out: Route[] = [], todo: string[][] = [[]];
  while (todo.length && out.length < most) {
    const want = todo.pop()!, g = Game.create(rig(), 3, scene, w => Object.assign(w.story.flags, flags)), took: string[] = [], views: View[] = [];
    for (let n = 0; g.view.scene === scene; n++) {
      assert.ok(n < 40, `${scene} goes on for ever: ${took.join(' ')}`); const v = g.view; views.push(JSON.parse(JSON.stringify(v)) as View);
      const can = v.acts.filter(a => !a.off && !a.meta); assert.ok(can.length, 'stuck at ' + v.key); const id = want[n] ?? can[0].id, a = can.find(x => x.id === id); assert.ok(a, `${v.key} no longer offers ${id}`);
      if (n >= want.length) for (const x of can.slice(1)) todo.push([...took, x.id]); took.push(a.id); g.act(a.id, a.play ? fiddle(3, n) : undefined);
    }
    views.push(JSON.parse(JSON.stringify(g.view)) as View); out.push({ took, views, world: g.world });
  }
  return out;
}
/** A few of them, as far apart as they go. */
export const some = <T>(all: readonly T[], n: number): T[] => all.length <= n ? [...all] : Array.from({ length: n }, (_, i) => all[Math.round(i * (all.length - 1) / (n - 1))]);
