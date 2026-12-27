import test from 'node:test';
import assert from 'node:assert/strict';
import { KNOCK } from '../src/core/rhythm.ts';
import { Strike, type Tool } from '../src/play/strike.ts';

const clocks = [1000 / 60, 1000 / 30, 100, 383, 5000];
function play(step: number, hands = [0], tool: Tool = 'bell', lead?: number[]) {
  const start = 1234.56, heard: string[] = [], saved: number[][] = [];
  const s = new Strike({ tool, lead, onstrike: (_, by) => heard.push(by), ondone: beats => saved.push(beats) });
  let next = 0;
  for (let t = 0; t <= 10000; t += step) {
    while (next < hands.length && hands[next] <= t) s.press(start + hands[next++]);
    s.tick(start + t);
  }
  assert.equal(saved.length, 1);
  assert.equal(saved[0].length, heard.length);
  return saved[0];
}

test('one pull always records the same bell, even if both rebounds fall between frames', () => {
  for (const ms of clocks) assert.deepEqual(play(ms), KNOCK, String(ms));
});

test('a borrowed knock keeps the existing 160 ms of slack once, including on a late frame', () => {
  for (const ms of clocks) for (const tool of ['knock', 'lamp', 'drum'] as const) {
    assert.deepEqual(play(ms, [0], tool, [0, 42, 63, 104]), [0, 58, 79, 120]);
  }
});

test('a hand can take over before, during or after the first rebound', () => {
  for (const ms of clocks) {
    assert.deepEqual(play(ms, [0, 39]), KNOCK);
    assert.deepEqual(play(ms, [0, 201, 612, 622, 948]), [0, 20, 61, 95]);
    assert.deepEqual(play(ms, [0, 372, 611]), [0, 37, 61]);
    assert.deepEqual(play(ms, [0, 604, 930]), [0, 34, 60, 93]);
  }
});

test('a late press after the quiet period cannot reopen a rhythm between frames', () => {
  for (const ms of clocks) {
    assert.deepEqual(play(ms, [0, 3800]), KNOCK);
    assert.deepEqual(play(ms, [0, 250, 2000]), [0, 25]);
  }
});

test('the ninth borrowed beat closes the instrument even when no frame landed on it', () => {
  const lead = [0, 10, 20, 30, 40, 50, 60, 70, 80];
  for (const ms of clocks) {
    const prefix = [0, 26, 36, 46, 56, 66, 76, 86];
    assert.deepEqual(play(ms, [0, 940], 'drum', lead), [...prefix, 94]);
    assert.deepEqual(play(ms, [0, 987], 'drum', lead), [...prefix, 96]);
  }
});

test('presses around each borrowed beat leave the same record across frame schedules', () => {
  for (const tool of ['bell', 'drum'] as const) {
    for (let n = 2; n <= 9; n++) {
      const lead = Array.from({ length: n }, (_, i) => i * 8);
      const due = lead.at(-1)! + (tool === 'bell' ? 0 : 16);
      for (let d = -7; d <= 7; d++) {
        const hands = [0, (due + d) * 10, (due + 30) * 10];
        const slow = play(5000, hands, tool, lead);
        assert.deepEqual(play(13, hands, tool, lead), slow, `${tool} ${n} at ${d}`);
      }
    }
  }
});
