// What people cost: triangles at three distances, time to shape them, bytes to fetch.
//   node tools/people/count.mjs [how many residents, 1000] [how many of the dearest to name, 3]
import { readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { sculpt } from '../../src/render/people/model.ts';
import { lookFor } from '../../src/render/people/lookfor.ts';
import { CAST, LATER } from '../../src/core/cast.ts';

const many = +(process.argv[2] ?? 1000), show = +(process.argv[3] ?? 3), LIMITS = [['near', 14000], ['middle', 3500], ['far', 900]], rows = [];
const one = (name, o) => { const t = performance.now(), m = sculpt({ ...o, detail: 'near' }), ms = performance.now() - t, [a, b, c, middle, far] = m.triangles; rows.push({ name, age: o.age, ms, near: a + b + c, middle, far, worn: m.worn.map(w => w.name).join(' ') }); };

// the cast at three ages each, then residents of every age
for (const p of [...CAST, ...LATER]) for (const age of new Set([Math.max(5, p.age), p.age + 9, p.age + 24])) if (age < 96) one(p.key, { look: p.look, age, seed: 1, pron: p.pron });
for (let i = 0; i < many; i++) { const age = 4 + i * 37 % 88; one('resident ' + (64 + i), { look: lookFor(64 + i, age, 5), age, seed: 5 }); }

let bad = 0; for (const [k, most] of LIMITS) {
  rows.sort((a, b) => b[k] - a[k]); const over = rows.filter(r => r[k] > most).length; bad += over;
  console.log(`${k}: ${over} of ${rows.length} over ${most}, mean ${Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length)}`); for (const r of rows.slice(0, show)) console.log(`  ${r[k]}  ${r.name}, ${r.age}: ${r.worn}`);
}
const first = rows.reduce((a, b) => a.ms > b.ms ? a : b).ms, ms = rows.map(r => r.ms).sort((a, b) => a - b); ms.pop(); console.log(`shaping: median ${ms[ms.length >> 1].toFixed(1)} ms, nine in ten under ${ms[Math.floor(ms.length * .9)].toFixed(1)} ms; the first one, with unpacking, ${first.toFixed(0)} ms`);
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(d, e.name)) : [statSync(join(d, e.name)).size]), all = files(resolve(import.meta.dirname, '../../public/people')); console.log(`files: ${all.length}, ${all.reduce((a, b) => a + b, 0).toLocaleString('en-US')} bytes`);
if (bad) process.exitCode = 1;
