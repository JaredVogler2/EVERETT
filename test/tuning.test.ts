// A quiet room. Nobody needs to hear a beat frequency to see how far the pin has gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { toyFor, type Bench } from '../src/play/toys.ts';

const silent: Bench = { still: true, show() {}, ring() {}, play() {} };

test('the visible pitch and the spoken value both follow the pin as it sticks and slips', () => {
  const t = toyFor({ id: 'me', say: 'Bring it up yourself', play: 'tune' }, silent, () => {})!;
  const turn = (to: number, described: string) => {
    t.turn!(to);
    for (let i = 0; i < 40; i++) {
      t.tick(i * 20, .02);
      assert.equal(t.now, t.dial!.text());
    }
    assert.equal(t.now, described);
  };
  assert.equal(t.now, 'wobbling, flat');
  t.turn!(0);
  assert.equal(t.now, 'wobbling, flat');
  turn(0, 'steady');
  turn(3, 'wobbling very slowly, sharp');
  turn(-6, 'wobbling slowly, flat');
});

test('Pim can tune the piano without a timed response, with the same visible feedback', () => {
  let result: unknown;
  const t = toyFor({ id: 'pim', say: 'Give Pim the hammer', play: 'tune', with: {hands: 'pim'} }, silent, p => { result = p; })!;
  const seen = new Set<string>();
  assert.equal(t.dial, undefined);
  for (let i = 0; i < 190; i++) {
    t.tick(i * 100, .1);
    seen.add(t.now!);
    if (!result) assert.equal(t.begun, false, 'Not yet must work while the pin is moving');
  }
  assert.ok(seen.has('wobbling, flat') && seen.has('wobbling slowly, sharp'));
  assert.equal(t.now, 'steady');
  assert.deepEqual(result, {cents: 0});
});
