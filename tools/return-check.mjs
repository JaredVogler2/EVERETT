#!/usr/bin/env node
// Play the muted review again, through the public page, including a real
// download and an offline reload. No scene, seed or test-mode shortcuts.
// node tools/return-check.mjs [--site dist/game] [--shots dir] [--webkit]
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import { slow } from './gl.mjs';

const arg = key => process.argv.includes(key) ? process.argv[process.argv.indexOf(key) + 1] : '';
const site = resolve(arg('--site') || 'dist/game'), shots = arg('--shots'), wk = process.argv.includes('--webkit');
const route = readFileSync(new URL('../evidence/stranger/taps.tsv', import.meta.url), 'utf8').trim().split(/\r?\n/).slice(1).map(row => row.split('\t'));
if (shots) mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: site }, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
const viewport = { width: 390, height: 844 }, deviceScaleFactor = 2;
const failures = [], record = [], start = Date.now(), timeout = slow || 180000;
const seen = new Set([14, 30, 33, 38, 39, 62, 70, 109, 111, 140, 157, 169, 183, 184, 186, 188]);
let browser, page, count = 0, saved, version;
try {
  browser = wk ? await webkit.launch({executablePath: process.env.WEBKIT_EXECUTABLE || webkit.executablePath()}) :
    await chromium.launch({ args: ['--mute-audio', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  const context = await browser.newContext({ viewport, deviceScaleFactor, hasTouch:true, isMobile:true, locale:'en-US' });
  page = await context.newPage();
  page.setDefaultTimeout(timeout);
  page.on('pageerror', e => failures.push(e.message));
  page.on('crash', () => failures.push('crash'));
  page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(url)) failures.push(r.url()); });
  page.on('response', r => { if (r.status() >= 400) failures.push([r.status(), r.url()]); });
  await page.goto(url);
  const build = () => page.locator('meta[name=everett]').getAttribute('content');
  version = await build();
  assert.ok(version);
  console.log(wk ? 'webkit' : 'chromium', browser.version(), version, viewport, deviceScaleFactor);
  for (const [, step, expected] of route) {
    if (step === '-') {
      if (expected === 'offline') {
        await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
        await page.waitForFunction(() => !!navigator.serviceWorker.controller);
        // WebKit's Playwright offline switch rejects the navigation itself
        // before a service worker can answer it. Stop the HTTP listener on
        // both engines, and also disable the context network on Chromium.
        if (!wk) await context.setOffline(true);
        // navigator.onLine can report the host's connection after reload.
        // Pull the actual server out from under the page as well.
        await server.close();
        assert.equal(server.httpServer.listening, false);
      } else if (expected === 'reload') {
        const response = await page.reload();
        assert.equal(await build(), version);
        assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller));
        assert.ok(response?.ok(), 'the installed site reopened without a server');
      } else {
        assert.ok(expected.startsWith('scroll '));
        const [x, y, d] = expected.slice(7).split(',').map(Number);
        // Playwright has no wheel in mobile WebKit. Read down the same
        // scroll pane there. All the choices still need a real tap.
        if (wk) await page.locator('.read-page').evaluate((p, by) => p.scrollBy(0, by), d);
        else {
          await page.mouse.move(x, y);
          await page.mouse.wheel(0, d);
        }
      }
      continue;
    }
    count++;
    assert.equal(Number(step), count);
    if (count === 183) {
      // The repair now has a third cut, the plane that used to disappear.
      const next = page.locator('.r-act[data-id="on"]').filter({hasText: 'What else?'});
      await next.tap();
      record.push({tap:'182a', ms:Date.now()-start, label:'What else?'});
    }
    // The verbs on the two pockets changed. The status of the autosave
    // includes how long ago it happened. A thread can change an ordinal.
    const prefix = ({30:'Take the knocker', 31:'Take the boots', 33:'Your town'})[count];
    const target = await page.waitForFunction(({ expected, prefix, count }) => {
      if (document.querySelector('.read-acts.busy') || window.everett?.busy) return;
      const clean = s => s.replace(/\s+/g, ' ').trim().replace(/^\d+ /, '');
      const controls = [...document.querySelectorAll('button,input,select,a,[role=button]')].filter(b =>
        b.offsetWidth && b.offsetHeight && !b.disabled && !b.closest('[inert]') && getComputedStyle(b).visibility === 'visible');
      if ((count === 32 || count === 109) && !controls.some(b => b.matches('.r-act'))) return;
      return controls.find(b => {
        const text = clean(b.getAttribute('aria-label') || b.innerText || b.value || b.title);
        return prefix ? text.startsWith(prefix) : text === clean(expected);
      });
    }, { expected, prefix, count }, { polling: 40, timeout });
    const label = await target.evaluate(b => (b.getAttribute('aria-label') || b.innerText || b.value || b.title).replace(/\s+/g,' '));
    if (seen.has(count)) await check(count);
    const download = count === 34 && page.waitForEvent('download');
    await target.asElement().tap();
    await target.dispose();
    record.push({ tap: count, ms: Date.now()-start, label });
    if (download) {
      const file = await download;
      assert.match(file.suggestedFilename(), /\.everett$/);
      const data = readFileSync(await file.path());
      assert.ok(data.length > 100);
      console.log('Exported', data.length, 'bytes');
      if (shots) writeFileSync(join(shots, 'pockets.everett'), data);
    }
    if (count % 10 === 0) console.log(count, label.slice(0,60));
    assert.deepEqual(failures, []);
  }
  assert.equal(count, 188);
  await page.getByText('You are here.', {exact:false}).last().waitFor();
  const last = await page.locator('.down-page').innerText();
  assert.match(last, /Dell said something/);
  assert.match(last, /Wren hung the coat up and ran/);
  assert.equal((last.match(/Name it/g) || []).length, 3);
  await photo('histories');
  assert.deepEqual(failures, []);
  assert.equal(record.length, 189);
  console.log(record.length, 'taps · three histories · offline through the last one', Date.now()-start, 'ms');
} catch (e) {
  console.error('At', count, route.find(r => +r[1] === count)?.[2]);
  if (page && !page.isClosed()) {
    console.error((await page.locator('body').innerText().catch(() => '')).slice(-1100));
    await photo('failure').catch(() => {});
  }
  throw e;
} finally {
  if (shots) writeFileSync(join(shots, 'trace.json'), JSON.stringify({version, browser:browser?.version(), viewport, deviceScaleFactor, failures, record}, null, 2));
  await browser?.close();
  if (server.httpServer.listening) await server.close();
}

async function photo(name) {
  if (shots) await page.screenshot({path:join(shots, name + '.png')});
}

async function check(before) {
  const body = (await page.locator('body').innerText()).replace(/\s+/g,' ');
  if (before === 14) assert.match(body, /Kit 6:13 pm/);
  if (before === 30) assert.match(body, /Two pockets/);
  if (before === 33) {
    const recap = await page.locator('.down-said').textContent();
    assert.match(recap, /You took the boots\./);
    assert.doesNotMatch(recap, /You listened for somebody running/);
    saved = await page.evaluate(() => everett.link.ask({k:'digest'}));
  }
  if (before === 38) assert.match(body, /You took the boots\./);
  if (before === 39) {
    assert.equal(await page.evaluate(() => everett.link.ask({k:'digest'})), saved);
    assert.match(body, /Put down the boots/);
  }
  if (before === 62) assert.match(body, /6:05 pm/);
  if (before === 70) assert.match(body, /Four bowls of red soup/);
  if (before === 109) assert.match(body, /You breathe out for the last time/);
  if (before === 111) assert.match(body, /Gus filled it.*TAKE ONE IF YOU’RE SHORT/);
  if (before === 140) assert.match(body, /You leave a space for somebody.*Boots on the outside stair/);
  if (before === 157) assert.match(body, /how Jo and I both got on.*I haven’t got a way to get one off/);
  if (before === 169) assert.match(body, /Last one’s off at 5:40/);
  if (before === 183) assert.match(body, /Lost, 5:40 pm.*The yellow one was finished that night.*The yellow one wasn’t finished/);
  if (before === 184) {
    assert.match(body, /Lost .*yellow one wasn’t finished/i);
    assert.doesNotMatch(body, /Lost Nothing that’s on this table/);
  }
  if (before === 186) assert.match(body, /Six evenings/);
  await photo('before-' + String(before).padStart(3,'0'));
  console.log('Checked before', before);
}
