// A crossing through the real game worker and IndexedDB. The surrounding
// save-check harness owns the throwaway Chromium profile and the power cut.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Test only. Vary the batch in the worker module delivered by the local dev
// server. Keep the game, input sequence, worker protocol and disk unchanged.
async function batch(page, size) {
  if (size === 64) return () => {};
  let matched = 0;
  await page.context().route(/\/src\/core\/scene\.ts(?:\?.*)?$/, async route => {
    const response = await route.fetch();
    const source = await response.text();
    const body = source.replace(/\bconst TOWN_BATCH\s*=\s*64\b/, 'const TOWN_BATCH = ' + size);
    if (source !== body) matched++;
    await route.fulfill({ response, body });
  });
  return () => assert.ok(matched, 'the worker never loaded the alternate batch');
}

async function crossing({ at, phase, old }) {
  const { Link } = await import('/src/play/link.ts');
  const { GameWorker } = await import('/src/threads.ts');
  const link = new Link(() => new GameWorker());
  const ask = r => link.ask(r), keep = ask => link.ask({ k: 'keep', ask });
  const need = x => {
    if (!x.ok || x.short) throw new Error(JSON.stringify(x));
    return x;
  };
  const state = async () => [f.view.key, f.view.who, f.length, await ask({ k: 'digest' })];
  const choice = { 'nell/bell': 'wait', 'kit/token': 'give', 'ruth/gate': 'hold', 'under/drift': 'gus', 'gus1/ride': 'voucher' };
  let f;
  const act = async () => {
    const a = choice[f.view.key] ?? await ask({ k: 'habit' });
    f = await ask({ k: 'act', a });
  };
  const until = async key => {
    for (let i = 0; i < 48 && f.view.key !== key; i++) await act();
    if (f.view.key !== key) throw new Error('Expected ' + key + ', reached ' + f.view.key);
    if (!link.threaded) throw new Error('The worker fell back to the page');
  };
  const label = {
    id: 'crossing-check', build: 'test',
    reminder: { who: at.split('/')[0], when: 'Friday evening', did: at, where: 'The crossing' },
  };
  if (await keep({ do: 'open', path: '/' }) !== 'none') throw new Error('Storage unavailable');
  if (phase === 'resume') {
    const loaded = need(await keep({ do: 'load', slot: 'auto' }));
    f = loaded.frame;
    if (loaded.turn !== f.length || f.view.key !== at) throw new Error('The interrupted save became current at ' + f.view.key);
  } else if (old) {
    const offer = need(await keep({ do: 'bring', file: new Blob([new Uint8Array(old)]) }));
    if (!offer.note) throw new Error('No upgrade notice for the old crossing');
    f = need(await keep({ do: 'take' })).frame;
    if (f.view.key !== at || f.length !== 9) throw new Error('Incomplete old crossing');
  } else {
    f = await ask({ k: 'start', seed: 7 });
  }
  await until(at);
  const boundary = await state();
  if (phase === 'write') {
    need(await keep({ do: 'save', as: { ...label, turn: f.length } }));
    await act();
    const { doc, shelves } = await ask({ k: 'save' });
    if (f.length !== boundary[2] + 1) throw new Error('No new answer to write');
    const next = { ...label, turn: f.length, slot: 'auto', savedAt: Date.now(),
      stamp: { format: 1, rules: doc.rules, content: doc.content, build: label.build }, game: doc, shelves };
    // Leave the new generation on disk just before verification and promotion.
    const pending = bench.stalls('written', { path: '/' });
    void pending.save(next).then(r => { document.title = 'Save returned ' + JSON.stringify(r); });
    return boundary;
  }
  const stops = [boundary];
  for (const key of ['under/drift', 'gus1/ride', 'gus2/round']) {
    await until(key);
    stops.push(await state());
  }
  const { doc } = await ask({ k: 'save' });
  const answers = doc.branches.find(b => b.id === doc.here).log;
  link.close();
  return { stops, answers };
}

export async function crossingSave(profile, at, size, previous, timeout) {
  const old = previous ? [...readFileSync(new URL('../test/save/kit6.everett', import.meta.url))] : null;
  const p = profile('ferry-' + at.replace('/', '-') + '-' + size);
  let page = await p.open();
  try {
    const reference = await page.evaluate(crossing, { at, phase: 'whole', old });
    const before = await page.evaluate(crossing, { at, phase: 'write', old });
    assert.deepEqual(before, reference.stops[0]);
    await page.waitForFunction(() => document.title === 'at written' || document.title.startsWith('Save returned'), null, { timeout });
    assert.equal(await page.title(), 'at written');
    await p.kill();
    page = await p.open();
    const used = await batch(page, size);
    const recovered = await page.evaluate(crossing, { at, phase: 'resume' });
    used();
    assert.deepEqual(recovered, reference);
    return recovered.stops.map(([key, , , digest]) => key + ' ' + digest).join(', ');
  } finally { await p.close(); }
}
