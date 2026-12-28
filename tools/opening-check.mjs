#!/usr/bin/env node
// Keep the first town in the game worker's queue. There is nothing
// for the camera to see until it arrives. Exercise the actual WebGL
// path, including the choice to switch to words on the front page.
// node tools/opening-check.mjs [--url http://127.0.0.1:4181/] [--webkit] [--read | --during] [--prepared] [--keys] [--shots dir]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';

const { values: options } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  during: { type: 'boolean' }, keys: { type: 'boolean' }, shots: { type: 'string' },
  webkit: { type: 'boolean' }, read: { type: 'boolean' }, prepared: { type: 'boolean' },
} });
assert.ok(!options.during || !options.read);
const target = new URL(options.url);
target.search = 'silent&tier=medium';
const browser = options.webkit
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE ?? webkit.executablePath() })
  : await chromium.launch({ args: angle });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  p.setDefaultTimeout(slow || 240000);
  const issues = [];
  p.on('pageerror', e => issues.push(e.message));
  p.on('request', r => {
    const url = new URL(r.url());
    if (/^https?:$/.test(url.protocol) && url.origin !== target.origin) issues.push(r.url());
  });
  await p.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (msg, ...rest) {
      if (msg?.ask?.k !== 'start') return send.call(this, msg, ...rest);
      if (window.deliverStart) throw Error('More than one start');
      window.deliverStart = () => send.call(this, msg, ...rest);
    };
    const see = new MutationObserver(() => {
      if (document.querySelector('#door .yes')) {
        window.buttonAt = performance.now();
        see.disconnect();
      }
    });
    see.observe(document, { childList: true, subtree: true });
  });
  const reply = await p.goto(target.href, { waitUntil: 'domcontentloaded' });
  assert.equal(reply.status(), 200);
  const start = p.getByRole('button', { name: options.read ? /Read it instead/ : /Begin the evening/ });
  await start.waitFor();
  await p.waitForFunction(() => !!window.deliverStart);
  const before = await p.evaluate(async () => {
    for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
    const e = globalThis.everett;
    return { build: document.querySelector('meta[name=everett]').content,
      button: Math.round(window.buttonAt), seen: Math.round(performance.now()),
      waiting: e.down && !e.frame, drawn: e.drawn, frames: e.stage?.frame,
      calls: e.stage?.renderer.info.render.calls };
  });
  console.log(browser.browserType().name(), browser.version(), before);
  assert.ok(before.waiting && before.drawn, 'Expected the front page with WebGL available');
  assert.equal(before.frames, 0, 'Drew the empty stage behind the front page');
  await p.evaluate(() => {
    // A reflection probe can be prepared while the curtain is down.
    // Rendering and processing the *main* picture then wastes a frame.
    const s = everett.stage, post = s.post, develop = post.develop;
    const stats = window.pictures = { dark: 0, visible: 0, calls: 0, triangles: 0 };
    const title = document.querySelector('#door');
    const change = new MutationObserver(() => {
      if (!title.classList.contains('named')) return;
      stats.reveal = { pictures: stats.visible, fade: s.dark };
      change.disconnect();
    });
    change.observe(title, { attributes: true, attributeFilter: ['class'] });
    post.develop = function (...args) {
      const value = develop.apply(this, args);
      if (s.dark > .999) {
        stats.dark++;
        stats.calls += s.renderer.info.render.calls;
        stats.triangles += s.renderer.info.render.triangles;
      } else stats.visible++;
      return value;
    };
  });
  // Keep the first picture waiting, even on a very fast GPU. The worker
  // and all real button handlers are live. Nothing advances the scene.
  if (options.during) await p.evaluate(() => { everett.byHand = true; });
  if (options.prepared) {
    await p.evaluate(() => window.deliverStart());
    await p.waitForFunction(() => !!globalThis.everett?.frame);
    const behind = await p.evaluate(async () => {
      for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame);
      return { waiting: everett.down, frames: everett.stage.frame, ms: Math.round(performance.now()) };
    });
    console.log('first town ready', behind);
    assert.ok(behind.waiting);
    assert.equal(behind.frames, 0, 'Drew the first town behind an opaque title');
    await start.tap();
  } else {
    await start.tap();
    await p.locator('#door.going .door-wait:not(:empty)').waitFor();
    assert.equal(await p.evaluate(() => everett.stage.frame), 0, 'Still waiting for the first scene');
    await p.evaluate(() => window.deliverStart());
  }
  if (options.during) {
    const readNow = p.getByRole('button', { name: 'Read the evening now' });
    await readNow.waitFor({ timeout: 60000 });
    assert.ok(await p.evaluate(() => everett.drawn && everett.ui.inert && !everett.down));
    const check = async name => {
      const box = await readNow.boundingBox(), view = p.viewportSize();
      assert.ok(box && box.height >= 44 && box.x >= 0 && box.y >= 0 &&
        box.x + box.width <= view.width && box.y + box.height <= view.height, name);
      if (options.shots) {
        mkdirSync(options.shots, { recursive: true });
        await p.screenshot({ path: join(options.shots, name + '.png') });
      }
    };
    await check('phone');
    await p.setViewportSize({ width: 568, height: 320 });
    await check('short');
    await p.setViewportSize({ width: 390, height: 844 });
    if (options.keys) { await readNow.focus(); await p.keyboard.press('Enter'); }
    else await readNow.tap();
    await p.evaluate(() => { everett.byHand = false; });
  }
  await p.locator('#door').waitFor({ state: 'detached' });
  await p.waitForFunction(() => !!globalThis.everett?.frame);
  const after = await p.evaluate(() => ({ at: Math.round(performance.now()), key: everett.frame.view.key,
    mode: everett.settings.mode, held: everett.down, frames: everett.stage.frame, pictures: window.pictures }));
  console.log('entered', after);
  assert.equal(after.key, 'nell/look');
  assert.equal(after.held, false);
  assert.equal(after.mode, options.read || options.during ? 'read' : 'stage');
  if (options.read || options.during) {
    assert.equal(after.frames, 0);
    assert.equal(after.pictures.visible, 0);
    if (options.during) {
      assert.ok(await p.evaluate(() => !everett.ui.inert && document.activeElement === everett.reader.root));
      const cord = p.locator('.r-act[data-id=cord]');
      await cord.waitFor({ timeout: 15000 });
      if (options.shots) await p.screenshot({ path: join(options.shots, 'reading.png') });
      await cord.tap();
      await p.waitForFunction(() => everett.frame.view.key !== 'nell/look', null, { timeout: 15000 });
      console.log('answered', await p.evaluate(() => everett.frame.view.key));
    }
  } else {
    const reveal = after.pictures.reveal;
    assert.ok(reveal?.pictures > 0 && reveal.fade <= .75,
      'The title began to lift before the first lit picture ' + JSON.stringify(reveal));
    await p.waitForFunction(() => window.pictures.visible > 0 && everett.stage.dark < .95);
    const first = await p.evaluate(() => {
      const s = everett.stage, gl = s.renderer.getContext();
      return { at: Math.round(performance.now()), frames: s.frame, fade: s.dark,
        probe: !s.around.due, lost: gl.isContextLost(), error: gl.getError(), ...window.pictures };
    });
    console.log('fading in', first);
    assert.ok(first.frames > 0 && first.probe && !first.lost && !first.error);
    assert.equal(first.dark, 0, 'Developed a picture behind the closed curtain');
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
