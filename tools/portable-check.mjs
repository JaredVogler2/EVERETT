// Open the packed game from disk. No static server, no requests to siblings,
// no previous installation. Exercise the inline worker and its local fallback.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import assert from 'node:assert/strict';

const file = resolve(process.argv[2] || 'dist/EVERETT.html');
const html = await readFile(file, 'utf8');
assert.ok(html.includes((await readFile('src/play/pause/crossing.webp')).toString('base64')), 'the crossing travels with the game');
assert.ok(html.includes(await readFile('node_modules/three/LICENSE', 'utf8')), 'three.js license travels with the game');
const packed = JSON.parse(html.match(/id="everett-assets">([^<]+)<\/script>/)?.[1] ?? '{}');
const assets = (await readdir('public', { recursive: true })).filter(p => /\.(bin|webp)$/.test(p));
assert.ok(assets.length);
assert.equal(Object.keys(packed).length, assets.length);
for (const path of assets) {
  const encoded = packed[path.split(sep).join('/')];
  assert.match(encoded, /^data:.*;base64,/);
  assert.deepEqual(Buffer.from(encoded.split(',')[1], 'base64'), await readFile(resolve('public', path)), path);
}
const url = pathToFileURL(file).href;
const browser = await chromium.launch();
async function keep() {
  const ctx = await browser.newContext({ offline: true, reducedMotion: 'reduce', acceptDownloads: true });
  try {
    const page = await ctx.newPage(), errors = [];
    page.setDefaultTimeout(180_000);
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    ctx.on('request', r => {
      if (!/^(data|blob):/.test(r.url()) && r.url().split('?')[0] !== url) errors.push(r.url().slice(0, 150));
    });
    await page.goto(url + '?read&silent');
    await page.getByRole('button', { name: 'Begin the evening' }).click();
    await page.waitForFunction(() => !document.querySelector('#door') && everett.frame?.view.key === 'nell/look');
    await page.keyboard.press('6');
    await page.waitForFunction(() => everett.frame.view.key === 'nell/bell');
    const was = await page.evaluate(async () => {
      dispatchEvent(new Event('pagehide'));
      await everett.link.ask({ k: 'keep', ask: { do: 'list' } });
      return everett.link.ask({ k: 'digest' });
    });
    await page.getByRole('button', { name: 'Pause and settings' }).click();
    await page.locator('[data-go=town]').click();
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Take it with you/ }).click()]);
    assert.match(file.suggestedFilename(), /\.everett$/);
    const bytes = (await readFile(await file.path())).length;
    assert.ok(bytes > 0);
    await page.reload();
    await page.getByRole('button', { name: 'Go on', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('#door') && everett.frame?.view.key === 'nell/bell');
    assert.equal(await page.evaluate(() => everett.link.ask({ k: 'digest' })), was);
    assert.deepEqual(errors, []);
    console.log('Offline file save, export and reload agree', was, bytes, 'bytes');
  } finally { await ctx.close(); }
}
const replay = async threaded => {
  const ctx = await browser.newContext({ offline: true, reducedMotion: 'reduce' });
  try {
    const page = await ctx.newPage(), errors = [], requests = [];
    page.setDefaultTimeout(120_000);
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    ctx.on('request', r => {
      if (!/^(data|blob):/.test(r.url()) && r.url().split('?')[0] !== url) requests.push(r.url().slice(0, 150));
    });
    await page.goto(url + '?read&silent&seed=1' + (threaded ? '' : '&nothreads'));
    await page.waitForFunction(() => globalThis.everett?.frame || document.querySelector('.notice'));
    assert.equal(await page.evaluate(() => everett.link.threaded), threaded);
    assert.equal(await page.evaluate(() => everett.stage), null, 'reading must not allocate a WebGL context');
    await page.keyboard.press('6');
    await page.waitForFunction(() => everett.frame.view.key === 'nell/bell');
    await page.locator('.read-acts [data-id=sail]').click();
    await page.locator('.read-acts .strike').click();
    await page.waitForFunction(() => everett.frame.view.key === 'kit/breath');
    // Timing an actual bell by hand is part of the save. Compare the boat,
    // decision and place instead of asking two keypresses to be identical.
    const result = await page.evaluate(async () => {
      const { doc } = await everett.link.ask({ k: 'save' });
      return { key: everett.frame.view.key, seed: doc.seed,
        answers: doc.branches.find(b => b.id === doc.here).log.map(c => [c.k, c.a]) };
    });
    assert.ok(result.answers.some(([k, a]) => k === 'nell/bell' && a === 'sail'));
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
    return result;
  } finally { await ctx.close(); }
};
try {
  const worker = await replay(true);
  assert.deepEqual(await replay(false), worker);
  console.log(relative(process.cwd(), file), browser.version(), assets.length, 'verified assets, offline, worker and local replay agree', worker);
  await keep();
} finally { await browser.close(); }
