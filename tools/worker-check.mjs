#!/usr/bin/env node
// Compare the real town and a mesh across both worker entry points and
// their imports on the page. Opening in words keeps the renderer idle.
// node tools/worker-check.mjs [--url http://127.0.0.1:4181/] [--webkit]
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';

const { values: opts } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' }, webkit: { type: 'boolean' },
} });
const url = new URL(opts.url);
url.search = 'hand&read&silent&tier=low&seed=1';
const browser = opts.webkit
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE ?? webkit.executablePath() })
  : await chromium.launch({ args: angle });
try {
  let reference;
  for (const workers of [true, false]) {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const issues = [];
    p.setDefaultTimeout(slow || 180000);
    p.on('pageerror', e => issues.push(e.message));
    p.on('response', r => { if (r.status() >= 400) issues.push([r.status(), r.url()]); });
    p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) issues.push(r.url()); });
    if (!workers) await p.addInitScript(() => {
      window.Worker = class { constructor() { throw new DOMException('Workers disabled', 'SecurityError'); } };
    });
    await p.goto(url.href);
    await p.waitForFunction(() => globalThis.everett?.frame);
    const build = await p.locator('meta[name=everett]').getAttribute('content');
    const { game, shop, ...sample } = await p.evaluate(async () => {
      const e = globalThis.everett;
      if (e.stage) throw Error('Reading built a stage');
      if (!e.light('low')) throw Error('No WebGL2');
      const digest = await e.link.ask({ k: 'digest' });
      const mesh = await e.shop.cut('bellCord');
      if (!mesh?.index.length) throw Error('No bell cord');
      const fingerprint = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
        n => n.toString(16).padStart(2, '0')).join('');
      return { game: e.link.threaded, shop: !!e.shop.worker, digest, question: e.frame.view.key,
        triangles: mesh.index.length / 3, positions: await fingerprint(mesh.position), indices: await fingerprint(mesh.index) };
    });
    console.log(build, browser.version(), workers ? 'workers' : 'page', JSON.stringify(sample));
    assert.deepEqual({ game, shop }, { game: workers, shop: workers });
    assert.deepEqual(issues, []);
    if (workers) reference = sample;
    else assert.deepEqual(sample, reference);
    await p.close();
  }
} finally {
  await browser.close();
}
