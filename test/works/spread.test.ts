// In a file of its own because it is the slow one: forty works, thirty years each.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { yearOf } from '../../src/core/clock.ts';
import { trial } from '../../src/core/works/crew.ts';

test('thirty years go many ways, and no year is the year it happens', () => {
  const ends: number[] = []; let open = 0, two = 0; const n = 40;
  for (let seed = 201; seed <= 200 + n; seed++) { const r = trial(seed); if (r.closed) ends.push(yearOf(r.closed)); else { open++; if (r.bays <= 2) two++; } }
  const by = (y: number): number => ends.filter(e => e <= y).length, most = Math.max(...Array.from({ length: 31 }, (_, y) => ends.filter(e => e === y).length));
  console.log(`  ${n} seeds nobody tuned on: ${by(2)} shut by year 2, ${by(6)} by year 6, ${by(14)} by year 14, ${ends.length} by year 30. ${open} still open, ${two} of them on two bays.`);
  assert.ok(by(6) >= 4 && by(6) <= n / 2, 'some fail young'); assert.ok(open >= n / 6 && open <= 3 * n / 4, 'some last'); assert.ok(two > 0, 'some get smaller'); assert.ok(most <= n / 5, 'nothing is waiting for anybody in a given year');
});
