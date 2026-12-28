// Inspect the real WebGL arrays before the first upload and after it. Hold
// the game clock still to reproduce a page paused during the downloads.
// node tools/atlas-check.mjs [--before .cache/original] [--site dist/game] [--tier low]
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import { angle, slow } from './gl.mjs';

const flag = (key, fallback) => process.argv.includes('--' + key) ? process.argv[process.argv.indexOf('--' + key) + 1] : fallback;
const tier = flag('tier', 'low'), timeout = slow || 360000;
const wk = process.argv.includes('--webkit'), reduced = process.argv.includes('--reduced');
const browser = wk ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: angle });
async function measure(path, before) {
  const host = await preview({ logLevel: 'error', build: { outDir: resolve(path) }, preview: { host: '127.0.0.1', port: 0 } });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const errors = [];
  try {
    page.setDefaultTimeout(timeout);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 140)); });
    await page.addInitScript(() => {
      const load = globalThis.createImageBitmap, close = ImageBitmap.prototype.close, here = new Set();
      let bytes = 0;
      const n = globalThis.scans = { open: 0, count: 0, peak: 0, clears: 0, draws: 0, mips: 0, small: 0, bytes: 0, peakBytes: 0 };
      globalThis.createImageBitmap = async (...args) => {
        const b = await load(...args);
        if ((b.width === 1056 || b.width === 528) && b.height === b.width) {
          if (b.width === 528) n.small++;
          const size = 4 * b.width * b.height;
          n.bytes += size; bytes += size;
          n.peakBytes = Math.max(n.peakBytes, bytes);
          here.add(b); n.open++; n.count++; n.peak = Math.max(n.open, n.peak);
        }
        return b;
      };
      ImageBitmap.prototype.close = function () { if (here.delete(this)) { n.open--; bytes -= this.width * this.height * 4; } return close.call(this); };
      const api = WebGL2RenderingContext.prototype, generate = api.generateMipmap;
      api.generateMipmap = function (target) {
        if (target === this.TEXTURE_2D_ARRAY) n.mips++;
        return generate.call(this, target);
      };
      for (const name of ['clearBufferfv', 'drawElements', 'drawArrays']) {
        const api = WebGL2RenderingContext.prototype, doIt = api[name];
        api[name] = function (...args) {
          if (!globalThis.everett) n[name === 'clearBufferfv' ? 'clears' : 'draws']++;
          return doIt.apply(this, args);
        };
      }
    });
    await page.goto('http://127.0.0.1:' + host.httpServer.address().port + '/?hand&silent&seed=1&tier=' + tier);
    await page.waitForFunction(() => !!globalThis.everett?.stage && !everett.stage.matter.due && scans.open > 0, null, {polling: 120});
    const result = await page.evaluate(async ({ limit, reduced }) => {
      const { renderer: r, matter: m } = everett.stage, gl = r.getContext(), began = performance.now();
      // A sample on a fixed grid supplements the complete digests when
      // comparing the browser's prefilter with the driver's bilinear one.
      const points = [];
      const read = async (record = false) => {
        const w = m.a.width, n = m.a.depth, bytes = new Uint8Array(w * w * 4);
        let plain = 0;
        const sample = [], empty = [];
        for (const t of [m.a, m.b]) for (let i = 0; i < n; i++) {
          r.setRenderTarget(t, i);
          gl.readPixels(0, 0, w, w, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
          if (bytes.every(x => x === 127 || x === 128)) { plain++; empty.push(sample.length); }
          if (record && reduced) {
            let s = '';
            for (let j = 3; j < w; j += 11) for (let x = 4; x < w; x += 13) {
              const k = (j * w + x) * 4;
              s += String.fromCharCode(bytes[k], bytes[k + 1], bytes[k + 2], bytes[k + 3]);
            }
            points.push(btoa(s));
          }
          sample.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))));
        }
        r.setRenderTarget(null);
        return { plain, sample, empty };
      };
      const neutral = (await read()).plain;
      const pending = scans.open, cleared = scans.mips;
      let tend = 0;
      while (m.waiting && performance.now() - began < limit) {
        m.tend(4, true); tend++;
        await new Promise(resolve => setTimeout(resolve, 16));
      }
      const {plain, sample, empty} = await read(true);
      return { version: document.querySelector('meta[name=everett]')?.content, tier: everett.stage.tier,
        layers: m.a.depth, neutral, pending, ...scans, uploadMips: scans.mips - cleared, plain, empty, tend,
        waiting: m.waiting, glError: gl.getError(), sample, points };
    }, { limit: timeout, reduced });
    const {sample, points, ...facts} = result;
    console.log(path, browser.version(), JSON.stringify(facts));
    assert.deepEqual(errors, []);
    assert.equal(result.tier, tier);
    assert.equal(result.glError, 0);
    assert.equal(result.waiting, 0);
    assert.equal(result.count, result.layers);
    assert.equal(result.open, 0);
    assert.equal(result.neutral, result.layers * 2);
    assert.equal(result.plain, 0);
    if (!before) {
      assert.ok(result.peak <= 6);
      assert.equal(result.clears, result.layers * 2);
      assert.equal(result.draws, 0);
      assert.equal(result.uploadMips, 2, 'Regenerate each full array once under cover');
    }
    if (reduced && !before) {
      assert.equal(result.small, result.layers, 'All sheets should reach the browser at half width');
      assert.ok(result.peakBytes <= 6 * 528 * 528 * 4);
    }
    if (reduced) assert.equal(points.length, result.layers * 2);
    return { sample, points, bytes: result.bytes };
  } finally { await page.close(); await host.close(); }
}
try {
  const before = flag('before'), baseline = before && await measure(before, true);
  const current = await measure(flag('site', 'dist/game'), false);
  if (baseline && reduced) {
    assert.equal(current.bytes * 4, baseline.bytes);
    assert.equal(current.points.length, baseline.points.length);
    const shifts = current.points.map((encoded, i) => {
      const a = Buffer.from(encoded, 'base64'), b = Buffer.from(baseline.points[i], 'base64');
      assert.ok(a.length && a.length === b.length);
      return a.reduce((n, x, j) => n + Math.abs(x - b[j]), 0) / a.length;
    });
    for (let i = 0; i < 2; i++) {
      const data = shifts.slice(i * shifts.length / 2, (i + 1) * shifts.length / 2);
      const worst = Math.max(...data), mean = data.reduce((n, x) => n + x, 0) / data.length;
      console.log('Array', i, 'mean absolute difference per byte', mean, 'worst layer', data.indexOf(worst), worst);
      // The two filtering paths need not round each byte the same way.
      // Catch widespread shifts and an isolated bad layer independently.
      assert.ok(mean <= (i ? 3 : .25), 'Mean colour or detail shift in array ' + i);
      assert.ok(worst <= (i ? 8 : .5), 'Excess shift on layer ' + data.indexOf(worst) + ' in array ' + i);
    }
  } else if (baseline) {
    assert.deepEqual(current.sample, baseline.sample);
    console.log('Both arrays agree on all pixels of every layer.');
  }
} finally { await browser.close(); }
