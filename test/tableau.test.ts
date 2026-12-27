// The comparison takes a picture as soon as a tableau says it's ready.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, PerspectiveCamera, Vector3 } from 'three';
import { Actors } from '../src/play/actors.ts';
import { Eye } from '../src/play/eye.ts';
import { Performer, type Crew } from '../src/play/performer.ts';
import { Pulse } from '../src/play/pulse.ts';
import { makeFigure } from '../src/render/people/index.ts';
import { Theatre } from './theatre.ts';

test('a comparison builds props together and waits for both before taking the picture', async () => {
  const set = new Theatre({}).set, pulse = new Pulse();
  const actors = new Actors(set, makeFigure, pulse, () => new Vector3());
  const waits = new Map<string, () => void>();
  const performer = new Performer({
    set, pulse, actors, stage: { scene: new Group() }, eye: new Eye(new PerspectiveCamera(), set),
    things: {
      clear() {},
      put: (id: string) => new Promise<void>(resolve => waits.set(id, resolve)),
    },
  } as unknown as Crew);
  let ready = false;
  const scene = performer.stand_({
    place: 'fair', weather: 'fair', t: 1, you: { pid: 0, mark: 'from.fair', stance: 'stand' },
    cast: {}, rides: {}, sets: {},
    things: { book: { at: 'fair.table' }, letter: { at: 'fair.tableEnd' } },
  }, 1, 'bench', () => false).then(() => { ready = true; });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([...waits.keys()].sort(), ['book', 'letter']);
  assert.equal(ready, false);
  waits.get('letter')!();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ready, false);
  waits.get('book')!();
  await scene;
  assert.equal(ready, true);
});
