// Stories nobody wrote, to try the search where the real scenes do not go yet:
// other people making up their own minds, and defaults that change. The longer
// run of the same thing is `node tools/hostile.ts --search 1-6000`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { trial } from './fuzz.ts';
import { engine } from './kit.ts';

test('in stories nobody wrote the search still finds the smallest change', () => {
  const e = engine(); return e.then(e => {
    const parts = [[1, 500], [820, 830], [1175, 1185], [1270, 1280]].map(([a, b]) => trial(e, a, b)), wrong = parts.flatMap(p => p.wrong), n = (k: 'stories' | 'histories' | 'searches'): number => parts.reduce((s, p) => s + p[k], 0);
    console.log(`# ${n('stories')} stories, ${n('histories')} histories, ${n('searches')} searches, ${wrong.length} different; ${parts.reduce((s, p) => s + p.late.histories, 0)} histories went on after the last thing was settled, which would have been ${parts.reduce((s, p) => s + p.late.replays, 0)} replays for nothing`);
    assert.equal(wrong.length, 0, `DEFECT: ${wrong.length} came out different (see "defects.test.ts" for the two smallest ways to do it). The first:\n  ${wrong[0]}`);
  });
});
