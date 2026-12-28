#!/usr/bin/env node
// Check the actual seven meshes made for the mechanical heron. These
// are made on entering the fair. Playback only chooses which one to show.
// node tools/people/heron.mjs .cache/before .cache/after
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const poses = [0, .12, .28, .46, .64, .82, 1];
const rows = [], warm = 3, sets = 4, runs = 8;
const mm = x => +(1000 * x).toFixed(3);
for (const root of process.argv.slice(2)) {
  const url = pathToFileURL(resolve(root, 'src/render/pieces/landing/fair.ts'));
  const { contestBird, fair, STAND } = await import(url);
  const marks = fair({ stage: 'during', moving: false }).anchors;
  const [x, y, z] = marks['fair.board'].map((v, i) => v - marks['fair.stand'][i]);
  const c = Math.cos(STAND.ry), s = Math.sin(STAND.ry);
  const curve = poses.map(peck => {
    const { position, index } = contestBird({ peck });
    const used = new Set(index);
    let along, height = Infinity, across, front = -Infinity;
    for (const i of used) front = Math.max(front, (position[3 * i] - x) * c - (position[3 * i + 2] - z) * s);
    for (const i of used) {
      const dx = position[i * 3] - x, dy = position[i * 3 + 1] - y, dz = position[i * 3 + 2] - z;
      if (dx * c - dz * s > front - .01 && dy < height) {
        height = dy;
        along = dx * c - dz * s;
        across = dx * s + dz * c;
      }
    }
    if (!Number.isFinite(height)) throw Error('No bill above the board');
    return { peck, mmFromBoardMark: [mm(along), mm(height), mm(across)], triangles: index.length / 3 };
  });
  const build = () => {
    for (const peck of poses) contestBird({ peck });
  };
  for (let n = 0; n < warm; n++) build();
  rows.push({ root, curve, build, samples: [] });
}
if (!rows.length) throw Error('Give one or more source trees');
for (let n = 0; n < runs; n++) {
  for (const row of n % 2 ? rows.toReversed() : rows) {
    const start = process.threadCpuUsage();
    for (let k = 0; k < sets; k++) row.build();
    const { user, system } = process.threadCpuUsage(start);
    row.samples.push((user + system) / sets / 1000);
  }
}
const timing = rows.map(({ root, curve, samples }) => {
  const values = samples.toSorted((a, b) => a - b);
  return { root, curve, samples, median: (values[runs / 2 - 1] + values[runs / 2]) / 2 };
});
console.log(JSON.stringify({ node: process.version, warm, runs, sets,
  unit: 'thread CPU ms per set of seven poses', timing }, null, 2));
