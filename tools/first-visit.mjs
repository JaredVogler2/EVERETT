#!/usr/bin/env node
// Record a fresh visit at the unmodified site URL with the sound down.
// Only the visible controls. No stepping, saved game, query or access to game state.
// Keep the load and the wait for the first choice in the film, even if the
// software renderer takes longer than the inspection period to reach the cord.
// node tools/first-visit.mjs .cache/visit [--url http://127.0.0.1:4181/] [--phone]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { angle, slow } from './gl.mjs';

const { values: { url, phone }, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' }, phone: { type: 'boolean' },
} });
const home = new URL(url);
assert.ok(out && !home.search && !home.hash, 'Supply an output directory and an ordinary launch URL');
mkdirSync(out, { recursive: true });
const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const browser = await chromium.launch({ args: [...angle, '--mute-audio'] });
const file = phone ? 'phone' : 'desk', dpr = phone ? 2 : 1;
const state = { browser: browser.version(), viewport, dpr, inputs: [], issues: [], requests: 0 };
try {
  const context = await browser.newContext({ viewport, deviceScaleFactor: dpr, hasTouch: !!phone,
    isMobile: !!phone, recordVideo: { dir: out, size: viewport } });
  const page = await context.newPage(), video = page.video();
  page.setDefaultTimeout(slow || 180000);
  page.on('pageerror', e => state.issues.push(e.message));
  page.on('console', m => { if (m.type() === 'error') state.issues.push(m.text()); });
  page.on('crash', () => state.issues.push('page crashed'));
  page.on('response', r => { if (r.status() >= 400) state.issues.push(r.status() + ' ' + r.url()); });
  page.on('requestfailed', r => state.issues.push(r.url() + ' ' + r.failure()?.errorText));
  context.on('request', r => {
    if (!/^https?:/.test(r.url())) return;
    state.requests++;
    if (new URL(r.url()).origin !== home.origin) state.issues.push(r.url());
  });
  const start = Date.now(), ms = () => Date.now() - start;
  // Read the control, then press it where it is now. An edge control can turn
  // a head on the first press so the second press can reach the thing itself.
  const press = async (b, deadline = Infinity) => {
    const start = ms();
    // A label follows the boat. Waiting for its position to stay unchanged
    // across two frames can use the entire film. Aim once, check the glass
    // and make a real input. The boat can still move while a hand is on its way.
    const { words, x, y, clear } = await b.evaluate(el => {
      const box = el.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
      return { words: el.innerText, x, y, clear: el.contains(document.elementFromPoint(x, y)) };
    });
    assert.ok(x >= 0 && x < viewport.width && y >= 0 && y < viewport.height, words + ' offscreen');
    assert.ok(clear, 'Could not reach ' + words);
    if (ms() >= deadline) return;
    if (phone) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    state.inputs.push({ start, ms: ms(), words, x, y });
    console.log(ms(), words, Math.round(x), Math.round(y));
  };
  try {
    const res = await page.goto(home.href, { waitUntil: 'domcontentloaded' });
    assert.equal(res.status(), 200);
    const door = page.locator('#door .yes');
    await door.waitFor();
    state.door = ms();
    state.build = await page.locator('meta[name=everett]').getAttribute('content');
    await page.waitForTimeout(1800);
    await press(door);
    await page.locator('#door').waitFor({ state: 'detached' });
    state.open = ms();
    console.log(state.open, 'through the door');
    const cord = page.locator('.pin[data-id=cord]');
    await cord.waitFor();
    state.control = ms();
    console.log(state.control, 'first question');
    const end = state.control + 90000;
    const moves = [cord, page.locator('.pin[data-id=sail]'), page.locator('.grip.on .grip-yes')];
    for (const act of moves) {
      if (ms() >= end) break;
      try { await act.waitFor({ timeout: end - ms() }); }
      catch (e) { if (e.name === 'TimeoutError') break; throw e; }
      for (let i = 0; i < 3 && ms() < end; i++) {
        await page.waitForTimeout(i ? 2600 : 3700);
        if (ms() >= end || !await act.isVisible()) break;
        await press(act, end);
        if (act === moves[2]) break;
      }
    }
    if (ms() < end) await page.waitForTimeout(end - ms());
    state.progress = !await cord.isVisible();
    state.actions = await page.locator('.pin:visible, .grip.on .grip-yes:visible').allTextContents();
    assert.ok(state.inputs.length > 1 && state.progress, 'The first control never took effect');
    assert.deepEqual(state.issues, []);
  } finally {
    state.end = ms();
    await context.close();
    await video.saveAs(join(out, file + '.webm'));
    await video.delete();
    writeFileSync(join(out, file + '.json'), JSON.stringify(state, null, 2));
    console.log(state);
  }
} finally {
  await browser.close();
}
