import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { Performer } from '../src/play/performer.ts';
import { Pulse } from '../src/play/pulse.ts';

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

test('hurrying the lines never offers the token before both people arrive', async () => {
  const pulse = new Pulse();
  let arrive!: () => void;
  const walk = new Promise<void>(r => { arrive = r; });
  const c = { pulse, actors: { gaze() {}, go: () => walk }, captions: { async read() {} } };
  const performer = Object.assign(Object.create(Performer.prototype), { c, you: 3 }) as Performer;
  let taken = false;
  const go = { b: 'go', who: 8, to: 'pier.launchJo', gait: 'hurry' } as const;
  const landing = performer.beat({ ...go, meanwhile: 'together' }, () => false).then(() => { taken = true; });
  for (let i = 0; i < 12; i++) { pulse.hurry(); pulse.tick(1); await next(); }
  assert.equal(taken, false);
  // Background crossings still let the next line play immediately.
  await performer.beat({ ...go, meanwhile: true }, () => false);
  arrive();
  await landing;
  assert.equal(taken, true);
});

for (const rush of [false, true]) test('Linus gets down the aisle before Dell crosses it, hurry ' + rush, async () => {
  const pulse = new Pulse();
  const performer = Object.assign(Object.create(Performer.prototype), { c: { pulse } }) as Performer;
  let done = false;
  const crossing = performer.beat({ b: 'rest', s: 3.4, minimum: 2.6 }, () => false).then(() => { done = true; });
  if (rush) pulse.hurry();
  pulse.tick(2.5); await next();
  assert.equal(done, false);
  pulse.tick(.2); await next();
  assert.equal(done, rush);
  pulse.tick(.8);
  await crossing;
  assert.equal(done, true);
});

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
