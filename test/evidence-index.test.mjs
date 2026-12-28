import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkLinks } from '../tools/evidence-links.mjs';

function pages(t) {
  const base = mkdtempSync(join(tmpdir(), 'everett-index-'));
  t.after(() => rmSync(base, { recursive:true, force:true }));
  const write = (file, text) => writeFileSync(join(base,file), text);
  write('index.md', '# The ferry\n[The river](bank.md#four-minutes--28-december)\n[Here](#the-ferry)');
  write('bank.md', '## Four minutes · 28 December\n![By the river](at%20dawn.jpg)\n[Offsite](https://example.org)\n');
  write('at dawn.jpg', 'test fixture');
  return { write, run: () => checkLinks(base, ['index.md','bank.md']) };
}

test('check links inside the record as well as the link to it', t => {
  const { run, write } = pages(t);
  assert.equal(run(), 3);
  write('at dawn.jpg', '');
  assert.throws(run, /Empty.*bank.md.*at%20dawn.jpg/);
  write('bank.md', '## Four minutes · 28 December\n[One frame](absent.png)');
  assert.throws(run, /Broken.*bank.md.*absent.png/);
});

test('a renamed heading breaks a local reference even if the file still exists', t => {
  const { run, write } = pages(t);
  write('bank.md', '## Four minutes later\n');
  assert.throws(run, /Missing heading.*index.md.*four-minutes/);
  write('bank.md', '## Four minutes · 28 December\n```md\n[Sample](absent.png)\n```');
  assert.equal(run(), 2);
});
