import test from 'node:test';
import assert from 'node:assert/strict';
import { toyFor, type Bench, type Toy } from '../src/play/toys.ts';

const silent: Bench = { still: true, show() {}, ring() {}, play() {} };
const steps = [1000 / 60, 1000 / 30, 100, 383, 5000];

function play(play: 'left' | 'steer' | 'bell', step: number, hands: number[], interrupt = false) {
  const done: unknown[] = [];
  const toy = toyFor({ id:'a', say:'a', play, with:{oars:1} }, silent, p => done.push(p))!;
  const events = hands.map(at => ({ at, run: (t: Toy, ms: number) => t.press(ms) }));
  let away = 0;
  if (interrupt) events.push({ at:110, run(t, ms) {
    t.pause!(true, ms);
    t.pause!(true, ms + 2000); // the tab is hidden with the menu already open
    away += 40000;
    t.pause!(false, ms + away);
  } });
  events.sort((l, r) => l.at - r.at);
  for (let t = 0, i = 0; t <= 25000; t += step) {
    while (i < events.length && events[i].at <= t) {
      const e = events[i++];
      e.run(toy, 1000 + e.at + away);
    }
    toy.tick(1000 + t + away, Math.min(.1, step / 1000));
  }
  assert.equal(done.length, 1);
  return done[0];
}

test('the left hand keeps its own two notes until a hand takes over, including between frames', () => {
  for (const step of steps) {
    assert.deepEqual(play('left', step, [0, 45]), { beats:[0, 62, 124] });
    assert.deepEqual(play('left', step, [0, 790, 1130]), { beats:[0, 62, 79, 113] });
    assert.deepEqual(play('left', step, [0, 658, 980]), { beats:[0, 66, 98] });
    assert.deepEqual(play('left', step, [0, 3000]), { beats:[0, 62, 124] });
  }
});

test('a resting oar finishes the same next stroke, including when a pull comes between frames', () => {
  for (const step of steps) {
    assert.deepEqual(play('steer', step, [0]), { beats:[0, 250, 575, 970, 1365, 1760] });
    assert.deepEqual(play('steer', step, [0, 300, 1304, 3561]), { beats:[0, 130, 336, 616, 972, 1367] });
  }
});

test('putting the game down, even twice, adds no time to a rhythm', () => {
  for (const step of steps) {
    assert.deepEqual(play('bell', step, [0, 320, 630], true), { beats:[0, 32, 63] });
    assert.deepEqual(play('left', step, [0, 790, 1130], true), { beats:[0, 62, 79, 113] });
    assert.deepEqual(play('steer', step, [0, 1400, 3100], true), play('steer', step, [0, 1400, 3100]));
  }
});
