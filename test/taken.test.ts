// What somebody picks up was lying there. The first thing anybody could pick up
// in this game once wasn't: the sock appeared in the hand that reached for it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { View } from '../src/core/scene.ts';
import { wander } from './wander.ts';

/** What does come to hand out of nowhere anybody could look, and where it had been. */
const HAD: Record<string, string> = { phone: 'a pocket', heron: 'a pocket', nameTape: 'the roll in a pocket', hat: 'going round the hall', workOrder: 'under a clip', cake: 'a box that was there' };

test('whatever comes to hand was lying somewhere, or has a reason not to have been', () => {
  const wrong = new Set<string>(); let taken = 0; for (const from of ['nell', 'kit', 'gus1', 'dell1', 'pim1', 'wren18', 'gus2', 'dell2']) for (const seed of [1, 2]) {
    const lies = new Set<string>(); wander(seed, from, (_g, sc) => sc.length > 4, { most: 150, fixed: { 'nell/look': 'sock' }, check: (v: View) => {
      let fresh = false; for (const b of v.beats) {
        if (b.b === 'cut') { lies.clear(); fresh = true; } if (b.b !== 'thing') continue;
        if (b.at === 'me') { if (lies.has(b.id)) taken++; else if (!fresh && !HAD[b.id]) wrong.add(`${v.key}: ${b.id}`); } if (b.at === null) lies.delete(b.id); else lies.add(b.id);
      }
    } });
  }
  assert.deepEqual([...wrong], []); assert.ok(taken > 12, `${taken} things picked up from where they lay`);
});
