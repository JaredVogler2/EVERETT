import test from 'node:test';
import assert from 'node:assert/strict';
import { castId } from '../src/core/cast.ts';
import { idleArms, swing } from './sleeves.ts';

for (const who of ['dell', 'pim', 'linus', 'nell', 'loretta'] as const) {
  test(who + ' can set off and turn without burying a free wrist or sleeve in the clothes', () => {
    // The stores close-up is Dell a year after the first October. The others
    // include a flared skirt, the two sides of an elbow hold and coat pockets.
    const rows = swing(castId(who), who === 'dell' ? 1 : 0);
    assert.equal(rows.length, 4 * 112);
    for (const { gait, frame, hand, sleeve } of rows) {
      assert.ok(hand <= .005 && sleeve <= .005,
        `${who} ${gait} frame ${frame}, hand ${(1000 * hand).toFixed(1)} mm, sleeve ${(1000 * sleeve).toFixed(1)} mm`);
    }
  });
}

for (const who of ['nell', 'ari', 'tam', 'dell', 'bix'] as const) {
  test(who + ' can clasp and fold without losing a hand or sleeve in the coat', () => {
    const rows = idleArms(castId(who), who === 'dell' ? 1 : 0);
    assert.equal(rows.length, 8 * 11);
    for (const { way, tenth, hand, sleeve } of rows) {
      assert.ok(hand <= .005 && sleeve <= .005,
        `${who} rest ${way} at ${tenth}/10, hand ${(1000 * hand).toFixed(1)} mm, sleeve ${(1000 * sleeve).toFixed(1)} mm`);
    }
  });
}
