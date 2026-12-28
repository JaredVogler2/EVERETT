#!/usr/bin/env node
// Look down the table from Gus's seat. Wait for Kit to pick up a bite,
// then ask the actual question at his place instead of waiting him out.
// node tools/meal.mjs .cache/meal --screen phone,desk --url http://127.0.0.1:4181/
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { castId } from '../src/core/cast.ts';
import { tangled } from '../src/play/labels.ts';
import { angle, slow } from './gl.mjs';
import { TOOLS } from './frames.mjs';
import { installDiners } from './people/diners.mjs';
import { SCREENS, VIEWS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  labels: { type: 'boolean' }, webkit: { type: 'boolean' }, live: { type: 'boolean' }, url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  screen: { type: 'string', default: 'phone' }, tier: { type: 'string', default: 'medium' },
} });
if (values.live && values.labels) throw Error('--labels needs the held poses');
const url = new URL(values.url), screens = values.screen.split(','), timeout = slow || 300000;
if (!out || screens.some(screen => !Object.hasOwn(SCREENS, screen))) throw Error('Give an output folder and --screen phone,desk');

async function observe({ id, live, timeout }) {
  const e = globalThis.everett, stage = e.stage, start = performance.now();
  const sequence = [], gl = stage.renderer.getContext(), done = () => performance.now() - start > timeout;
  const kit = () => e.actors.cast.get(id)?.fig, mouthful = () => kit()?.puppet.when % 7.4;
  const ready = () => !e.performer.playing && !e.busy && !stage.waiting() && !e.shop.owing && stage.dark < .002 && e.handles.count;
  function record(index) {
    const f = kit(), p = f.puppet, hand = f.point('handR'), tip = f.root.getObjectByName('bread.bite');
    const row = { index, key: e.frame.view.key, minute: e.frame.view.t, seconds: e.time,
      labels: globalThis.diners?.(),
      elapsed: p.actT, phase: mouthful(), speaking: p.mind.talking, at: e.eye.at.toArray(),
      gaze: [e.eye.yaw, e.eye.pitch], right: hand.toArray(), left: f.point('handL').toArray(),
      bread: tip?.getWorldPosition(hand).toArray() ?? null, dark: stage.dark,
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], gl: gl.getError(), lost: gl.isContextLost(),
      triangles: stage.renderer.info.render.triangles, calls: stage.renderer.info.render.calls };
    if (p.actName !== 'eat' || row.gl || row.lost || row.dark > .02 || !Number.isFinite(row.phase)) throw Error(JSON.stringify(row));
    sequence.push(row);
    return row;
  }
  if (live) {
    if (e.byHand) throw Error('Expected game clock');
    let last = -1, high = false;
    while (!done()) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (!ready() || !kit() || last === e.time) continue;
      last = e.time;
      const row = record(sequence.length);
      if (!row.bread) throw Error('No bread in the running scene');
      row.ms = performance.now() - start;
      if (row.phase > 1.05 && row.phase < 1.55) high = true;
      if (high && row.phase > 2.4 && row.phase < 7.4) break;
    }
    if (done() || !high) throw Error('Missed the bite');
    const y = sequence.map(r => r.bread[1]);
    if (Math.max(...y) - Math.min(...y) < .14) throw Error('The bread did not move');
    await globalThis.photograph('live');
  } else {
    if (!await globalThis.looks.settle()) throw Error('No question');
    while (!ready() && !done()) {
      e.step(1 / 60, false);
      stage.tend();
      await new Promise(r => setTimeout(r, 40));
    }
    if (!ready() || e.frame.view.key !== 'gus2/names') throw Error('Expected the kitchen question');
    // Hold the same camera and measure time from the gesture. Building
    // the room or loading somebody's clothes can take different times.
    const p = kit().puppet, dt = 1 / 30;
    if (p.actT > 18) throw Error('Missed the start of the take at ' + p.actT);
    for (let n = 0; n < 550 && p.actT < 18 - .0001; n++) e.step(Math.min(dt, 18 - p.actT), false);
    for (let n = 0; n < 360 && !(mouthful() >= .24 && mouthful() < .29); n++) e.step(dt, false);
    if (!(mouthful() >= .24 && mouthful() < .29)) throw Error('Kit missed his cue at ' + p.actT);
    const at = p.actT;
    const shoot = async index => {
      if (!index) { stage.post.cut(); stage.render(); }
      stage.render();
      if (globalThis.freezeFrame) await globalThis.freezeFrame(gl.canvas, gl);
      const row = record(index);
      if (typeof index === 'number' && Math.abs(row.elapsed - at - index * dt) > .0001) throw Error('Missed frame ' + index);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await globalThis.photograph(index);
    };
    for (let i = 0; i <= 30; i++) {
      if (i) e.step(dt, false);
      if ([0, 10, 15, 16, 17, 18, 25, 30].includes(i)) await shoot(i);
    }
    const action = e.frame.view.acts.find(a => a.id === 'n' + id && !a.off);
    if (!action) throw Error('Cannot ask Kit');
    void e.submit(action);
    if (!await globalThis.looks.pass(25, 30, () => kit()?.puppet.mind.talking)) throw Error('Kit did not answer');
    await globalThis.looks.pass(.8);
    await shoot('reply');
    if (!sequence.at(-1).speaking) throw Error('Missed the first line');
  }
  return { sequence, tier: stage.tier, viewport: [innerWidth, innerHeight, devicePixelRatio] };
}

mkdirSync(out, { recursive: true });
const browser = values.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE })
  : await chromium.launch({ args: angle });
try {
  for (const screen of screens) {
    const { w, h, dpr, touch } = SCREENS[screen], base = join(out, 'kitchen.' + screen);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr,
      hasTouch: !!touch, isMobile: !!touch });
    const page = await ctx.newPage(), errors = [];
    page.setDefaultTimeout(timeout);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) errors.push(r.url()); });
    await page.exposeFunction('photograph', async index => {
      const path = base + '.' + String(index).padStart(3, '0') + '.png';
      await page.screenshot({ path, timeout }); console.log('saved', path);
    });
    const q = VIEWS.kitchen.q + '&seed=1' + (values.live ? '' : '&hand') + '&silent&tier=' + values.tier;
    await page.goto(url.href + '?' + q);
    await page.waitForFunction(() => globalThis.everett?.frame);
    if (!values.live) {
      await page.evaluate(TOOLS);
      await page.evaluate(installDiners);
      if (values.webkit) await page.evaluate(installProof);
    }
    const version = await page.locator('meta[name=everett]').getAttribute('content');
    const info = await page.evaluate(observe, { id: castId('kit'), live: values.live, timeout });
    if (values.labels) {
      const frames = info.sequence.filter(r => r.labels?.length);
      if (frames.length !== 8) errors.push('Expected eight held poses with the choices visible');
      for (const {index, labels} of frames) {
        const seen = labels.filter(l => l.mode === 'near');
        if (seen.length !== 4) errors.push(index + ': expected to see four people seated at the table');
        for (const [i, l] of seen.entries()) {
          if (!l.tip || l.nearest !== l.name || !(l.miss < .08)) {
            errors.push(index + ': ' + l.name + ' misses the shirt'); continue;
          }
          for (const m of seen.slice(i + 1)) if (m.tip && tangled([...l.from, ...l.tip], [...m.from, ...m.tip])) {
            errors.push(index + ': crossed lines for ' + l.name + ' and ' + m.name);
          }
        }
      }
    }
    const timing = values.live ? { live: true } : { fps: 30 };
    const result = { version, browser: browser.version(), q, ui: true, ...timing, camera: 'player', ...info, errors };
    writeFileSync(base + '.json', JSON.stringify(result, null, 2) + '\n');
    await ctx.close();
    if (errors.length) throw Error(errors.join('\n'));
  }
} finally { await browser.close(); }
