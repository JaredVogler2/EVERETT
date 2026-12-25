// Lives the whole evening and the first shift from the inside, for tests.
import { Game } from '../src/core/game.ts';
import { rig } from '../src/content/rig.ts';
import type { Act, View } from '../src/core/scene.ts';

export const OPTIONS = [['sail', 'wait'], ['keep', 'give'], ['leave', 'hold'], ['freight', 'show', 'workshop'], ['freight', 'show', 'workshop'], ['home', 'stay']] as const;
/** The same six choices, in the study's words. */
export const inStudy = (c: readonly string[]): string[] => [...c.slice(0, 4), { freight: 'kitCargo', show: 'kitShow', workshop: 'coach' }[c[4]]!, c[5]];
export const EVERY: string[][] = OPTIONS.reduce<string[][]>((all, group) => all.flatMap(x => group.map(o => [...x, o])), [[]]);
export const KEYS = ['nell/bell', 'kit/token', 'ruth/gate', 'wren18/first', 'wren18/bench', 'wren18/until'] as const;
export const usable = (v: View): Act[] => v.acts.filter(a => !a.off && !a.meta);

/** Go straight through, making these six commitments and looking at nothing on the way. */
export function straight(choices: readonly string[], seed = 1): Game {
  const g = Game.create(rig(), seed), want: Record<string, string> = Object.fromEntries(KEYS.map((k, i) => [k, choices[i]]));
  for (let n = 0; !g.world.story.flags['w18.done']; n++) {
    if (n > 90) throw new Error('This never gets to the end of the shift: ' + g.view.key);
    const ids = usable(g.view).map(a => a.id), key = g.view.key.split('#')[0];
    g.act(want[key] && ids.includes(want[key]) ? want[key] : g.view.scene === 'under' ? 'wren18' : ids.find(x => ['cord', 'wait', 'run', 'ring', 'open', 'go', 'quiet', 'start', 'coat', 'crank'].includes(x)) ?? ids[0]);
  }
  return g;
}
