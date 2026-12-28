#!/usr/bin/env node
// Gus has one way up the hill. A seated passenger used to turn the
// walk control into a bearing that could never be followed.
// node tools/road-check.mjs .cache/road [--screen phone] [--webkit]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';
import { SCREENS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: opts, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  screen: { type: 'string', default: 'keys' }, webkit: { type: 'boolean' },
} });
const sizes = { ...SCREENS, keys: { w: 360, h: 640, dpr: 1 } };
assert.ok(out && Object.hasOwn(sizes, opts.screen), 'Expected output folder and screen');
mkdirSync(out, { recursive: true });
const { w, h, dpr, touch } = sizes[opts.screen];
const url = new URL(opts.url), question = 'gus3/day#3';
url.search = 'hand&silent&tier=low&seed=1&from=gus1&do=ride:promise&until=' + encodeURIComponent(question);
const browser = opts.webkit
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE ?? webkit.executablePath() })
  : await chromium.launch({ args: angle });
const take = { engine: browser.browserType().name(), browser: browser.version(), w, h, dpr, q: url.search,
  input: touch ? 'touch' : 'keyboard', readback: !!opts.webkit, steps: [], issues: [] };

try {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr,
    isMobile: !!touch, hasTouch: !!touch });
  p.setDefaultTimeout(slow || 300000);
  p.on('pageerror', e => take.issues.push(e.message));
  p.on('console', m => { if (m.type() === 'error') take.issues.push(m.text()); });
  p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) take.issues.push(r.url()); });
  await p.goto(url.href);
  await p.waitForFunction(k => globalThis.everett?.frame?.view.key === k, question);
  if (opts.webkit) await p.evaluate(installProof);
  take.build = await p.locator('meta[name=everett]').getAttribute('content');
  console.log(take.build, take.engine, take.browser, w, h, take.input, take.q);
  const choice = p.locator('.pin[data-id=home]');
  const inspect = async () => {
    const row = await p.evaluate(async () => {
      const e = globalThis.everett, stage = e.stage;
      for (let i = 0, still = 0; ; i++) {
        if (i === 1600) throw Error('Did not reach a question at ' + e.frame?.view.key);
        e.step(1 / 30, false);
        stage.tend(1 / 30);
        const waiting = e.shop.owing || stage.waiting(false);
        if (e.busy || e.performer.playing || e.held || !e.handles.count || waiting || stage.dark > .002) still = 0;
        else if (++still === 60) break;
        if (i % 4 === 0 || waiting) await new Promise(resolve => setTimeout(resolve, waiting ? 40 : 0));
      }
      stage.post.cut();
      e.step(.001);
      const gl = stage.renderer.getContext();
      if (gl.getError() || gl.isContextLost()) throw Error('GL error at ' + e.frame.view.key);
      if (globalThis.freezeFrame) await globalThis.freezeFrame(e.canvas, gl);
      const walk = e.frame.view.acts.find(a => a.id === 'home');
      return { key: e.frame.view.key, spot: walk && e.see(walk), behind: !!walk && e.behind.has(walk),
        pin: document.querySelector('.pin[data-id=home]')?.className, eye: e.eye.at.toArray(),
        digest: await e.link.ask({ k: 'digest' }) };
    });
    await p.screenshot({ path: join(out, take.steps.length + '.png') });
    take.steps.push(row);
    console.log(row.key, row.digest, row.pin, row.behind);
    return row;
  };
  const before = await inspect();
  assert.equal(before.key, question);
  for (let i = 0; i < 2; i++) {
    if (touch) await choice.tap();
    else {
      const focused = () => choice.evaluate(el => document.activeElement === el);
      for (let j = 0; j < 15 && !await focused(); j++) await p.keyboard.press('Tab');
      assert.ok(await focused(), 'Tab could not find the road');
      await p.keyboard.press('Enter');
    }
    const now = await inspect();
    if (now.key !== question) break;
    assert.equal(now.digest, before.digest, 'Turning toward the road committed a decision');
  }
  const last = take.steps.at(-1);
  assert.equal(last.key, 'gus3/lantern', 'Still turning at the foot of the hill');
  assert.notEqual(last.digest, before.digest);
  if (before.spot.front) assert.equal(take.steps.length, 2, 'Already facing the road');
  assert.deepEqual(take.issues, []);
} finally {
  writeFileSync(join(out, 'walk.json'), JSON.stringify(take, null, 2));
  await browser.close();
}
