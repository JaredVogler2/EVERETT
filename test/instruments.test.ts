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

test('the doors count active time, whether held down or tapped twice', () => {
  for (const step of steps) for (const tap of [false, true]) for (const length of [300, 1299, 1300, 2700, 3900, 4200, 6600, Infinity]) {
    const done: unknown[] = [], said = ['now', 'one', 'two', 'three', 'four', 'five'];
    let shown = 0;
    const toy = toyFor({ id:'doors', say:'Hold the doors', play:'doors', with:{ most:5, said } },
      { ...silent, show(what, value) { if (what === 'minute') shown = value; } }, p => done.push(p))!;
    toy.press(100);
    if (tap) {
      toy.let!(180); // the first tap keeps them open
      toy.pause!(true, 210);
      toy.pause!(false, 40210);
    }
    const start = tap ? 40100 : 100;
    let open = true;
    for (let t = (tap ? 110 : 0) + step; t <= 20_000; t += step) {
      if (open && t >= length) {
        if (tap) toy.press(start + length);
        else toy.let!(start + length);
        open = false;
      }
      toy.tick(start + t, Math.min(.1, step / 1000));
    }
    const minute = Math.min(5, Math.floor(length / 1300));
    assert.deepEqual(done, [{ held:minute }], `${length} ms, ${tap ? 'tap' : 'hold'}, ${step} ms per step`);
    assert.equal(shown, minute);
    assert.equal(toy.now, said[minute]);
  }
});
