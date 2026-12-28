// The way in with a very slow game worker. No GPU, simulation changes or
// invented saves. Delay just the first start message, leaving storage alone.
// node tools/door-check.mjs [--site dist/game] [--shots dir] [--webkit]
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import { resolve, join } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  site: { type: 'string', default: 'dist/game' }, shots: { type: 'string' }, webkit: { type: 'boolean' },
} });
const host = '127.0.0.1', dir = resolve(values.site);
if (values.shots) await mkdir(values.shots, { recursive: true });
const server = await preview({ build: { outDir: dir }, preview: { host, port: 0 }, logLevel: 'error' });
const url = 'http://' + host + ':' + server.httpServer.address().port;
let browser;
try {
  browser = values.webkit ? await webkit.launch({executablePath: webkit.executablePath()}) :
    await chromium.launch({ args: ['--disable-gpu'] });
  const ctx = await browser.newContext({
    viewport: {width: 1440, height: 900}, deviceScaleFactor: 2, reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  const p = await ctx.newPage(), errors = [], requests = [];
  p.setDefaultTimeout(Number(process.env.EVERETT_TEST_TIMEOUT) || 240_000);
  p.on('pageerror', e => errors.push(String(e)));
  ctx.on('request', r => {
    if (!['blob:', 'data:'].includes(new URL(r.url()).protocol)) requests.push(r.url());
  });
  await p.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function(msg, ...rest) {
      if (msg?.ask?.k === 'start') {
        if (window.deliverStart) throw Error('More than one start');
        window.deliverStart = () => send.call(this, msg, ...rest);
        return;
      }
      return send.call(this, msg, ...rest);
    };
  });
  const entry = await p.goto(url + '/?read&silent', { waitUntil: 'domcontentloaded' });
  assert.equal(entry.status(), 200);
  await p.waitForFunction(() => typeof window.deliverStart === 'function');
  const shot = async name => {
    if (values.shots) await p.screenshot({ path: join(values.shots, name + '.png') });
  };
  const check = async (name, width, height, large = false, contrast = false) => {
    await p.setViewportSize({ width, height });
    const info = await p.evaluate(async ({ large, contrast }) => {
      const e = window.everett;
      e.settings.contrast = contrast;
      e.settings.text = large ? 2 : 1;
      e.wear();
      const root = document.querySelector('#door');
      // In reduced motion a change of text size must reach all children
      // together. A duration alone can start a transition on every
      // inherited property, rewrapping the button under a finger.
      const font = el => parseFloat(getComputedStyle(el).fontSize);
      const sizes = () => [document.body, root, ...root.querySelectorAll('.door-words, .yes, .act')].map(font);
      const first = sizes();
      const poster = getComputedStyle(root, '::before').backgroundImage;
      const match = poster.match(/url\(["']?([^"')]+)["']?\)/);
      if (match) {
        const img = new Image();
        img.src = match[1];
        await img.decode();
      }
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const buttons = [...root.querySelectorAll('button')].map(b => {
        const {x,y,width:w,height:h} = b.getBoundingClientRect();
        return {x,y,w,h};
      });
      return {buttons, first, last: sizes(), print: !!match, hidden: root.scrollWidth > root.clientWidth + 1, scroll: root.scrollHeight > root.clientHeight + 1};
    }, {large, contrast});
    for (const sizes of [info.first, info.last]) {
      const [body, door, words, main, alt] = sizes;
      assert.ok(body > 0 && [door, words, main / 1.2, alt].every(px => Math.abs(body - px) < 1),
        name + ' should respect text size immediately in reduced motion, got ' + sizes.join('/'));
    }
    assert.equal(info.print, !contrast, name + ' cover');
    assert.equal(info.hidden, false, name + ' horizontal scroll');
    assert.equal(info.buttons.length, 2);
    for (const {x, y, w, h} of info.buttons) {
      assert.ok(w >= 44 && h >= 44 && x >= 0 && x + w <= width + .5 && y >= 0, name + ': ' + JSON.stringify(info));
      if (!large) assert.ok(y + h <= height + 1, name + ' second action below the screen');
    }
    const clearance = large ? .45 : .55;
    if (width / height < 2.4) assert.ok(info.buttons[0].y >= clearance * height, name + ' ferry hidden');
    console.log(name, width, height, Math.round(info.buttons[0].y), info.scroll ? 'scroll' : 'fits', info.print ? 'print' : 'ink');
    await shot(name);
  };
  await check('wide', 1440, 900);
  await check('phone', 390, 844);
  await check('side', 844, 390);
  await check('short', 568, 320);
  await check('small', 320, 568);
  await check('large', 320, 568, true);
  await check('contrast', 390, 844, false, true);
  await check('back', 390, 844);
  await p.keyboard.press('Enter');
  await p.locator('#door.going .door-wait:not(:empty)').waitFor();
  assert.equal(await p.locator('#door .door-wait').textContent(), 'Opening Bellwether…');
  await shot('slow');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Enter');
  const trapped = await p.evaluate(() => {
    const root = document.querySelector('#door');
    root.querySelector('.act').click(); // also try a queued activation
    return root.querySelector('.door-words').inert && !root.contains(document.activeElement);
  });
  assert.ok(trapped, 'hidden choices still taking focus');
  await p.evaluate(() => window.deliverStart());
  await p.locator('#door').waitFor({state:'detached'});
  await p.locator('.r-act').first().waitFor();
  const actual = await p.evaluate(() => ({
    stage: !!everett.stage, key: everett.frame.view.key, mode: everett.settings.mode, busy: everett.busy,
  }));
  assert.equal(actual.stage, false, 'a second action also opened a graphics context');
  assert.match(actual.key, /^nell\//);
  assert.equal(actual.mode, 'read');
  assert.deepEqual(requests.filter(u => new URL(u).origin !== url), []);
  assert.equal(new Set(requests.filter(u => u.endsWith('.webp'))).size, 1, 'only the frontispiece is loaded for a reader');
  assert.deepEqual(errors, []);
  console.log(browser.version(), actual, 'one start, no page errors');
} finally {
  await browser?.close();
  await server.close();
}
