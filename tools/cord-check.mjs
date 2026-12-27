#!/usr/bin/env node
// On the stage, take hold of the bell cord twice. First let go, then
// go through with it. The equivalent reading route runs in access.mjs.
// node tools/cord-check.mjs --url http://127.0.0.1:4181/ --webkit --shots .cache/cord
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';
import { TOOLS } from './frames.mjs';
import { SCREENS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: o } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' }, webkit: { type: 'boolean' },
  shots: { type: 'string' }, screen: { type: 'string', default: 'phone,desk' },
} });
const browser = o.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: angle });
if (o.shots) mkdirSync(o.shots, { recursive: true });
try {
  for (const size of o.screen.split(',')) {
    const { w, h, dpr, touch } = SCREENS[size], issues = [];
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: dpr });
    page.setDefaultTimeout(slow || 180000);
    page.on('pageerror', e => issues.push(e.message));
    page.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
    page.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(o.url).origin) issues.push(r.url()); });
    const digest = () => page.evaluate(() => everett.link.ask({ k: 'digest' }));
    const key = () => page.evaluate(() => everett.frame.view.key);
    const run = async () => page.evaluate(async () => {
      const e = everett, s = e.stage;
      for (let n = 0, clear = 0; n < 6000; n++) {
        e.step(1 / 30, false); s.tend();
        if (e.busy || e.performer.playing || !e.handles.count || s.waiting() || s.dark > .002 || e.shop.owing) clear = 0;
        else if (++clear === 24) return;
        await new Promise(r => setTimeout(r, e.shop.owing || s.waiting() ? 35 : 2));
      }
      throw Error('Waiting at ' + e.frame.view.key + ' with fade ' + s.dark);
    });
    const pin = page.locator('.pin[data-id=cord]'), held = page.locator('.grip.on .grip-yes');
    const pull = async () => {
      for (let i = 0; i < 3 && !await held.count(); i++) {
        if (touch) await pin.tap();
        else { await pin.focus(); await page.keyboard.press('Enter'); }
        await page.evaluate(() => looks.pass(2));
      }
      assert.equal(await held.count(), 1);
      assert.equal(await held.getAttribute('aria-describedby'), 'stage-fork-note');
      assert.equal(await page.locator('#stage-fork-note').textContent(), 'Another evening starts here. Yours stays as it was.');
      assert.equal(await key(), 'under/drift');
    };
    try {
      await page.goto(o.url + '?hand&silent&tier=low&seed=3&from=nell&until=under/drift');
      await page.waitForFunction(() => globalThis.everett?.frame);
      await page.evaluate(TOOLS);
      if (o.webkit) await page.evaluate(installProof);
      await run();
      const old = await digest(), build = await page.locator('meta[name=everett]').getAttribute('content');
      console.log(browser.version(), build, size, await key(), old);
      await pull();
      if (o.shots) {
        await page.evaluate(async () => {
          const gl = everett.stage.renderer.getContext();
          everett.stage.render(); looks.draw();
          if (everett.stage.dark > .002 || gl.getError() || gl.isContextLost()) throw Error('Unfinished frame');
          if (globalThis.freezeFrame) await globalThis.freezeFrame(gl.canvas, gl);
        });
        await page.screenshot({ path: join(o.shots, size + '-confirm.png') });
      }
      if (touch) await page.locator('.grip.on .grip-no').tap(); else await page.keyboard.press('Escape');
      await run();
      assert.equal(await key(), 'under/drift');
      assert.equal(await digest(), old);
      assert.equal(await held.count(), 0);
      if (!touch) assert.ok(await pin.evaluate(b => b === document.activeElement));
      await pull();
      if (touch) await held.tap(); else await page.keyboard.press('Enter');
      await run();
      assert.equal(await key(), 'nell/bell');
      const branches = await page.evaluate(async () => {
        const { doc } = await everett.link.ask({ k: 'save' });
        return [doc.here, ...doc.branches.map(b => b.id)];
      });
      assert.deepEqual(branches, ['b', 'a', 'b']);
      await page.evaluate(async () => {
        const f = await everett.link.ask({ k: 'visit', id: 'a' });
        let done = false;
        const back = everett.leap(f).then(() => { done = true; });
        if (!await looks.pass(90, 30, () => { everett.stage.tend(); return done; })) throw Error('Could not return to the river');
        await back;
      });
      await run();
      assert.equal(await digest(), old);
      assert.equal(await key(), 'under/drift');
      assert.deepEqual(issues, []);
      console.log(size, 'cancel, confirm and return', old, 'ok');
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
