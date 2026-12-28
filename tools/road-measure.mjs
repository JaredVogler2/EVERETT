// node tools/road-measure.mjs .cache/road-*  (after road-check.mjs --run 5)
// ImageMagick reads the unmodified WebGL captures at native resolution.
// The four windows cover only sky and the upper span on Gus's third day.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Drawing buffer width, height, then x/y of both ends of the sight line.
// WPE at DPR 2 and low quality can use 1.5 samples per CSS pixel.
const spans = {
  '360x640': [360, 640, 236, 150, 355, 134],
  '1440x900': [1440, 900, 510, 121, 709, 114],
  '390x844': [585, 1266, 351, 316, 570, 287],
  '844x390': [1266, 585, 491, 78, 620, 74],
};

function missing(file, [w, h, left, top, right, end]) {
  const green = execFileSync('magick', [file, '-channel', 'G', '-separate', '-depth', '8', 'gray:-'], { maxBuffer: w * h + 1024 });
  assert.equal(green.length, w * h, 'The drawing buffer has changed size');
  let gaps = 0, consecutive = 0, longest = 0;
  for (let x = left; x <= right; x++) {
    const mid = Math.round(top + (end - top) * (x - left) / (right - left));
    let contrast = 0;
    for (let y = mid - 3; y <= mid + 3; y++) {
      const at = y * w + x;
      // A faint stroke must still be darker than sky on both sides.
      contrast = Math.max(contrast, Math.min(green[at - 2*w], green[at + 2*w]) - green[at]);
    }
    if (contrast < 6) { gaps++; longest = Math.max(longest, ++consecutive); }
    else consecutive = 0;
  }
  return { gaps, longest };
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Give at least one directory from road-check.mjs --run 5');
for (const folder of paths) {
  const take = JSON.parse(readFileSync(join(folder, 'walk.json'), 'utf8'));
  const size = take.w + 'x' + take.h, span = spans[size];
  assert.ok(span && take.frames?.length, 'No measured sky window or frames in ' + folder);
  assert.equal(take.steps[0].key, 'gus3/day#3');
  const rows = take.frames.map((f, i) => {
    assert.equal(f.key, take.steps[0].key);
    if (i) assert.ok(Math.abs(f.time - take.frames[i - 1].time - 1/30) < 1e-6);
    return missing(join(folder, 'step-' + i + '.png'), span);
  });
  const times = take.frames.map(f => f.ms).sort((a, b) => a - b);
  console.log(take.build, size, span[4] - span[2] + 1, 'columns, gaps', rows.map(r => r.gaps).join('/'),
    'longest', Math.max(...rows.map(r => r.longest)), 'median draw + readback', Math.round(times[times.length >> 1]), 'ms');
}
