import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Performer } from '../src/play/performer.ts';

// Walking from the rivets to the orders clock takes a shortcut under
// darkness. A slow renderer may still be hanging the new set when the
// last stride ends. Neither the listener nor the question should be lost.
function corridor() {
  const latch = () => {
    let resolve!: () => void;
    const promise = new Promise<void>(r => { resolve = r; });
    return { promise, resolve };
  };
  const light = latch(), end = latch();
  const events: string[] = [];
  let stride = 0;
  const crew = {
    eye: {
      feet: { set() {} },
      async travel() { events.push('walk'); if (++stride === 2) await end.promise; },
    },
    curtain: { async fade(to: number) {
      events.push(to ? 'close' : 'open');
      if (!to) { await light.promise; events.push('lit'); }
    } },
    pulse: { wait: async () => {} },
    actors: { ahead() { events.push('catch up'); } },
  };
  const performer = Object.assign(Object.create(Performer.prototype), { c: crew, cut: 1 }) as Performer;
  const run = performer['skip']([[0,0,0], [0,0,12]], 12, 1.5,
    {} as Parameters<Performer['skip']>[3], () => events.push('face')).then(() => { events.push('ask'); });
  return { light, end, events, run };
}
const next = () => new Promise<void>(r => setImmediate(r));

for (const slow of ['lamp','walk']) test('the workshop clock waits for the last stride and a lit room, slow ' + slow, async () => {
  const {light, end, events, run} = corridor();
  await next();
  assert.deepEqual(events, ['walk','close','catch up','face','open','walk']);
  (slow === 'lamp' ? end : light).resolve();
  await next();
  assert.ok(!events.includes('ask'), 'the clock was offered too soon');
  (slow === 'lamp' ? light : end).resolve();
  await run;
  assert.deepEqual(events.slice(-2),['lit','ask']);
});
