#!/usr/bin/env node
// Compare complete hostile.ts journals by seed, irrespective of worker order.
// node tools/replay-audit.mjs towns.jsonl lives.jsonl [reference.json]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function fingerprint(value) {
  const bytes = JSON.stringify(value, (_, obj) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
    return Object.fromEntries(Object.keys(obj).sort().map(k => [k, obj[k]]));
  });
  return createHash('sha256').update(bytes).digest('hex');
}

function ledger(lines, kind) {
  const rows = new Map();
  let version;
  for (const line of lines) {
    const { source, ms, cpu, mb, ...result } = line;
    const { seed, years, broken, digest, error } = result;
    assert.equal(result.kind, kind);
    assert.equal(years, 30);
    assert.match(source, /^[0-9a-f]{12}$/);
    version ??= source;
    assert.equal(source, version, 'Mixed sources in ' + kind);
    assert.ok(Number.isInteger(seed) && seed >= 1 && seed <= 100, 'Unexpected seed ' + seed);
    const name = kind + ' ' + seed;
    assert.ok(!rows.has(seed), 'Repeated ' + name);
    assert.ok(!error, name + ' failed');
    assert.deepEqual(broken, [], name + ' broke a law');
    assert.match(digest, /^[0-9a-f]{16}$/);
    if (kind === 'town') {
      assert.equal(result.yearly.length, years, name + ' missing census');
      result.yearly.forEach((c,i) => assert.equal(c.year,i+1, name + ' missing year'));
      assert.ok(result.story && result.class && result.counts, name + ' missing outcomes');
    } else {
      const {wait, ...life} = result.life;
      assert.ok(life.scenes && life.scenes === life.route.length, name + ' missing route');
      result.life = life;
    }
    rows.set(seed, {digest, record:fingerprint(result)});
  }
  assert.equal(rows.size, 100, 'Incomplete ' + kind + ' journal');
  return {source:version, rows};
}

export function audit(towns, lives, reference) {
  const t = ledger(towns, 'town'), l = ledger(lives, 'life');
  const seeds = Array.from({length:100}, (_,i) => ({
    seed:i+1, town:t.rows.get(i+1), life:l.rows.get(i+1),
  }));
  if (reference) {
    assert.equal(reference.seeds.length, seeds.length);
    for (const [i,row] of seeds.entries()) {
      assert.equal(reference.seeds[i].seed,row.seed);
      for (const key of ['town','life']) {
        assert.deepEqual(row[key],reference.seeds[i][key],key + ' changed in seed ' + row.seed);
      }
    }
  }
  return {townSource:t.source, lifeSource:l.source, years:30, seeds};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [towns, lives, ref] = process.argv.slice(2);
  const read = file => readFileSync(file,'utf8').trimEnd().split(/\r?\n/).map(line => JSON.parse(line));
  const result = audit(read(towns),read(lives),ref && JSON.parse(readFileSync(ref,'utf8')));
  console.log(JSON.stringify(result,null,2));
}
