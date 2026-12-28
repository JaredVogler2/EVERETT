// Feed the actual two-history record to the controls in isolation. Check
// the other side, the last line and its return through font and size changes.
// node tools/thread.ts 2 .cache/rooms.json
// node tools/record-check.mjs .cache/rooms.json [--webkit]
import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';
import { SCREENS } from './views.mjs';

const { values, positionals: [file] } = parseArgs({ allowPositionals: true, options: { webkit: { type: 'boolean' } } });
const { view: { stage: { note }, acts }, both } = JSON.parse(await readFile(file, 'utf8'));
assert.equal(note[0].k, 'changed');
assert.equal(note[1].k, 'changed');
const site = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
let browser;
try {
  await site.listen();
  const url = 'http://127.0.0.1:' + site.httpServer.address().port;
  browser = values.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: ['--disable-gpu'] });
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(Number(process.env.EVERETT_TEST_TIMEOUT) || 90_000);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route(url + '/', r => r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><div id="ui" class="still"></div>',
  }));
  await page.goto(url + '/');
  await page.evaluate(async ({ acts, note, name, t }) => {
    await import('/src/play/ui.css');
    await import('/src/play/controls.css');
    const { Spool } = await import('/src/play/spool.ts');
    const { Plate } = await import('/src/play/plate.ts');
    const { dateText } = await import('/src/core/clock.ts');
    const { yearsOn } = await import('/src/play/pause/say.ts');
    const ui = document.querySelector('#ui'), s = new Spool(ui), p = new Plate(ui);
    s.open(1, true, true, true);
    s.say({ head: dateText(t) + ', ' + yearsOn(t), say: name[0].toUpperCase() + name.slice(1) + '.' });
    s.offer(acts);
    p.show(note);
    window.side = i => { s.sides(note[1].head, note[0].head, i); p.compare(i === 0); };
    window.side(1);
    window.frame = () => new Promise(r => requestAnimationFrame(r));
    window.check = async () => {
      for (let i = 0; i < 4; i++) await window.frame();
      const r = p.root, b = r.getBoundingClientRect();
      const active = r.querySelector('[aria-current]'), box = active.getBoundingClientRect();
      const on = document.querySelector('.spool-names [aria-current]');
      const actions = [...document.querySelectorAll('.spool-act')].map(d => d.getBoundingClientRect());
      return {
        focus: box.top >= b.top - 1 && box.bottom <= b.bottom + 1 && on.textContent === active.querySelector('b').textContent,
        clipped: r.scrollWidth > r.clientWidth + 1,
        scroll: r.getAttribute('tabindex'), rows: r.children.length,
        overflow: r.scrollHeight - r.clientHeight,
        last: Math.round(b.bottom - r.lastElementChild.getBoundingClientRect().bottom),
        room: Math.round(innerHeight - s.comparisonHeight - b.bottom),
        buttons: actions.length === acts.length && actions.every(a => a.width >= 44 && a.height >= 44 && a.top >= 0 && a.left >= -1 && a.right <= innerWidth + 1 && a.bottom <= innerHeight + 1),
      };
    };
  }, { acts, note, name: both.name, t: both.t });
  console.log(browser.version(), both.place, note.length, 'rows');
  const failures = [];
  for (const scale of [1, 1.3]) for (const [screen, { w, h }] of Object.entries(SCREENS)) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate(scale => document.documentElement.style.setProperty('--text', scale), scale);
    for (const i of [1, 0, 1]) {
      const v = await page.evaluate(i => { window.side(i); return window.check(); }, i);
      if (i === 0) console.log(screen, scale, 'overflow', v.overflow, 'last', v.last, 'gap', v.room);
      if (!v.focus || v.clipped || !v.buttons || v.rows !== note.length || v.room < -1 ||
          (v.overflow > 0 && v.scroll !== '0')) failures.push({ screen, scale, i, ...v });
      if (screen === 'phone' && scale === 1 && both.place === 'home:2' && note.length === 6 && v.last < 4) {
        failures.push({ screen, scale, i, reason: 'Clipped final line of the rooms record', ...v });
      }
      if (i === 0 && v.overflow > 0) {
        await page.locator('.plate').focus();
        await page.keyboard.press('End');
        await page.waitForFunction(() => {
          const r = document.querySelector('.plate');
          return r.scrollHeight - r.scrollTop - r.clientHeight < 2;
        });
      }
    }
  }
  assert.deepEqual(errors, []);
  if (failures.length) throw Error(failures.length + ' comparison failures. First of each size ' +
    JSON.stringify(failures.filter((v, i, a) => a.findIndex(p => p.screen === v.screen && p.scale === v.scale) === i)));
} finally { await browser?.close(); await site.close(); }
