#!/usr/bin/env node
// Every frame through a start, a straight and a turn on a rise.
// node tools/sleeves.ts [dell pim ...]
import { CAST, LATER } from '../src/core/cast.ts';
import { DELL } from '../src/core/evening.ts';
import { idleArms, swing } from '../test/sleeves.ts';

const keys = process.argv.slice(2), cast = [...CAST, ...LATER];
for (const key of keys) if (!cast.some(p => p.key === key)) throw Error('Unknown person ' + key);
let poses = 0, people = 0, total = 0;
let resting = 0, inside = 0;
for (const p of cast) {
  if (keys.length && !keys.includes(p.key)) continue;
  // Etta is born after the crossing. Measure her when she asks at the works.
  const years = p.key === 'etta' ? 18 : p.key === 'ivo' || p.id === DELL ? 1 : 0;
  const rows = swing(p.id, years);
  const crossed = rows.filter(r => Math.max(r.hand, r.sleeve) > .005);
  console.log(p.key, crossed.length, 'of', rows.length, 'more than 5 mm inside the envelope');
  for (const r of crossed) console.log(' ', r.gait, r.frame, 'hand', (1000 * r.hand).toFixed(1), 'mm, sleeve', (1000 * r.sleeve).toFixed(1), 'mm');
  poses += rows.length;
  total += crossed.length;
  const idle = idleArms(p.id, years);
  for (const r of idle) if (Math.max(r.hand, r.sleeve) > .005) {
    inside++;
    console.log(' ', p.key, 'rest', r.way, r.tenth + '/10', 'hand', (1000 * r.hand).toFixed(1), 'mm, sleeve', (1000 * r.sleeve).toFixed(1), 'mm');
  }
  resting += idle.length;
  people++;
}
console.log(people, 'people,', total, 'of', poses, 'walking poses and', inside, 'of', resting, 'idle poses to inspect');
