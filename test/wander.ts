// Somebody who does not know what is good for them. Picks any answer that can
// be given, with any rhythm, and reads everything that comes back.
import assert from 'node:assert/strict';
import { castId, type Pid } from '../src/core/cast.ts';
import { pick, roll } from '../src/core/dice.ts';
import { Game } from '../src/core/game.ts';
import type { Beat, View } from '../src/core/scene.ts';
import { Town } from '../src/core/town/index.ts';
import { rig, settleTown } from '../src/content/rig.ts';
import { carrying } from '../src/content/habits.ts';

settleTown(seed => Town.create(seed), p => Town.unpack(p));
export { carrying, rig };
export const id = (k: string): Pid => castId(k as never);
const WRONG = /undefined|NaN|\[object|null|  |‘‘|’’|\bsomeone\b|\$0\b|\.\.(?!\.)|’s’s|\bno minutes\b|, \.|“”/;
/** Everything that would be said out loud, read out, or written on a button. */
export const words = (v: View): string[] => [...v.beats.flatMap((b: Beat) => [('text' in b && b.text) || '', b.b === 'cut' ? `${b.title ?? ''}|${b.sub ?? ''}` : '']), ...v.acts.flatMap(a => [a.say, a.aside ?? '', a.off ?? ''])].filter(Boolean);
/** What a pair of hands might do to a bell, or a drum, or a piano. */
export const fiddle = (seed: number, step: number) => ({ beats: [0, 20 + roll(60, seed, 'gap', step), 90 + roll(160, seed, 'wait', step)], cents: roll(40, seed, 'cents', step) - 20 });
export interface Walk { game: Game; scenes: string[]; asked: Set<string>; steps: number }
export interface Way { habits?: readonly string[]; most?: number; town?: number; check?: (v: View, g: Game) => void; /** Answers to give when they are asked for. */ fixed?: Record<string, string>; game?: Game; from?: number }
export function wander(seed: number, from: string, until: (g: Game, scenes: string[]) => boolean, way: Way = {}): Walk {
  const game = way.game ?? Game.create(rig(), way.town ?? 1 + seed % 5, from, way.habits && carrying(way.habits)), scenes: string[] = [], asked = new Set<string>(); let last = '';
  for (let step = way.from ?? 0, n = 0; n < (way.most ?? 900); step++, n++) {
    const v = game.view, sitting = v.key.split('/')[0]; if (last !== sitting) { scenes.push(v.scene); last = sitting; }
    if (until(game, scenes)) return { game, scenes, asked, steps: n };
    for (const t of words(v)) assert.doesNotMatch(t, WRONG, `${v.key} seed ${seed}: ${t}`);
    way.check?.(v, game); const can = v.acts.filter(a => !a.off && !a.meta), q = v.scene + '/' + v.key.split('/')[1].replace(/#\d+/, ''), want = way.fixed?.[q]; assert.ok(can.length, 'stuck at ' + v.key);
    const a = can.find(x => x.id === want) ?? pick(can, seed, 'wander', step); asked.add(q + '=' + a.id); game.act(a.id, a.play ? fiddle(seed, step) : undefined);
  }
  throw new Error(`seed ${seed} never got anywhere: ${scenes.slice(-12).join(' ')}`);
}
