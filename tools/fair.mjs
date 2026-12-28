#!/usr/bin/env node
// A close view of Wren at the fair after the same real comparison as
// shift-check.mjs. Borrow the lens, leave the players and controls alone.
// node tools/fair.mjs .cache/fair --url http://127.0.0.1:4181/ --screen phone,desk --webkit
// Use --live for the player's camera with the game clock running at the fair.
// Use --reference for a held take on builds predating Wren's grip.
// Use --detail for the fingers in portrait and the bill's strike on desktop.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { castId } from '../src/core/cast.ts';
import { STAND } from '../src/render/pieces/landing/fair.ts';
import { straight } from '../test/histories.ts';
import { TOOLS } from './frames.mjs';
import { angle, slow } from './gl.mjs';
import { SCREENS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  reference: { type: 'boolean' }, detail: { type: 'boolean' },
  webkit: { type: 'boolean' }, live: { type: 'boolean' }, url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  screen: { type: 'string', default: 'phone,desk' }, tier: { type: 'string', default: 'medium' },
} });
if (values.live && (values.reference || values.detail)) throw Error('Use --live on its own for the player view');
const url = new URL(values.url), screens = values.screen.split(','), timeout = slow || 300000, seed = 3;
if (!out || screens.some(screen => !Object.hasOwn(SCREENS, screen))) throw Error('Give an output directory and --screen phone,desk');
const game = straight(['wait', 'give', 'leave', 'workshop', 'show', 'stay'], seed);
const query = new URLSearchParams({ seed, do: game.log.map(x => x.a).join(','), silent: '', hand: '', tier: values.tier });

// Run the actual desk worker. The fair is on the second comparison.
async function visit({ key, timeout }) {
  const e = globalThis.everett, s = e.stage, turns = [];
  if (!await globalThis.looks.settle() || e.frame.view.key !== key) throw Error('Could not finish the shift');
  for (const id of [null, 'find', 'on']) {
    const before = e.frame.view, start = performance.now();
    if (id) {
      const a = before.acts.find(a => a.id === id && !a.off);
      if (!a) throw Error(id + ' not offered at ' + before.key);
      void e.submit(a);
    } else void e.sit(null, { at: 'child' });
    let quiet = 0;
    while (quiet < 24 && performance.now() - start < timeout) {
      e.step(1 / 30, false);
      s.tend(1 / 30);
      if (e.frame.view.key === before.key || e.busy || e.performer.playing || !e.handles.count ||
          e.shop.owing || s.waiting() || s.dark > .002) quiet = 0;
      else quiet++;
      await new Promise(r => setTimeout(r, e.shop.owing ? 30 : 4));
    }
    const { key, stage, pair } = e.frame.view;
    if (quiet !== 24 || !!pair !== e.seam.on) throw Error('Incomplete scene at ' + key);
    turns.push({ id, key, mark: stage.you.mark, t: pair?.t, was: pair?.was, now: pair?.now });
  }
  const v = e.frame.view;
  if (v.stage.you.mark !== 'from.fair' || v.pair?.k !== 'gain') throw Error('Unexpected view at ' + v.key);
  return turns;
}

async function observe({ id, ry, live, detail, timeout }) {
  const e = globalThis.everett, s = e.stage, gl = s.renderer.getContext(), cam = s.camera;
  const f = e.actors.cast.get(id).fig, p = f.puppet, m = e.set.moving;
  const sequence = [], table = e.set.where('fair.stand').at.clone(), portrait = innerWidth < innerHeight;
  const result = { sequence, tier: s.tier, viewport: [innerWidth, innerHeight, devicePixelRatio] };
  function record(index) {
    const v = e.frame.view, right = f.point('handR'), knob = m.knob.getWorldPosition(right.clone());
    const row = { index, key: v.key, minute: e.performer.t, seconds: e.time, act: p.actName, elapsed: p.actT,
      rotation: m.handle.rotation.z, knob: knob.toArray(), right: right.toArray(), left: f.point('handL').toArray(),
      distance: right.distanceTo(knob), eyes: f.point('eyes').toArray(), beak: m.bill.root.children.findIndex(o => o.visible),
      gl: gl.getError(), lost: gl.isContextLost(), dark: s.dark, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      triangles: s.renderer.info.render.triangles, calls: s.renderer.info.render.calls };
    if (row.gl || row.lost || row.dark > .002 || row.minute !== v.pair.t) throw Error(JSON.stringify(row));
    sequence.push(row);
    return row;
  }
  if (live) {
    // Use the stepped visit above to reach the question. Give the clock
    // back before collecting any poses, without the proof canvas or lens.
    if (e.view || globalThis.freezeFrame || !e.byHand) throw Error('Unexpected camera or clock');
    const start = performance.now();
    let previous = e.time;
    e.byHand = false;
    while (performance.now() - start < timeout) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (previous === e.time) continue;
      previous = e.time;
      const row = record(sequence.length);
      row.ms = performance.now() - start;
      if (row.act !== 'fairCrank') throw Error('Unexpected act ' + row.act);
      if (row.elapsed - sequence[0].elapsed >= 2) break;
    }
    if (sequence.length < 2 || sequence.at(-1).elapsed - sequence[0].elapsed < 2) throw Error('Missed the turn');
    await globalThis.photograph('live');
    return { ...result, camera: { player: true, at: cam.position.toArray(), rotation: cam.quaternion.toArray(), fov: cam.fov } };
  }
  const lens = (x, y, z) => [table.x + x * Math.cos(ry) + z * Math.sin(ry), table.y + y,
    table.z - x * Math.sin(ry) + z * Math.cos(ry)];
  // Right side of the bicycle arm in the stand's frame. The working hand
  // and the braced one stay on either side of the top board.
  // Look back at the finger pads in portrait. On desktop the close
  // camera stays on the side where her elbow leaves the dish visible.
  const at = detail ? (portrait ? lens(-.92, .11, .66) : lens(1.18, .18, .85))
    : portrait ? lens(1.75, .18, .78) : lens(2.25, .33, 1.08);
  const to = detail ? (portrait ? lens(.14, -.10, .32) : lens(.53, .12, .05)) : lens(.02, -.04, .55);
  const fov = detail ? (portrait ? 58 : 43) : (portrait ? 62 : 48);
  const steps = detail ? [0, 11, 20, 21, 22, 23, 24, 25, 35, 46] : [0, 6, 10, 11, 12, 13, 23, 35, 46];
  const old = cam.position.toArray(), start = 20, dt = 1 / 30;
  if (p.actT > start || !['crank', 'fairCrank'].includes(p.actName)) throw Error('Unexpected act ' + p.actName + ' at ' + p.actT);
  for (let n = 0; n < 610 && p.actT < start - .00001; n++) e.step(Math.min(dt, start - p.actT), false);
  e.view = { at, to, fov };
  e.step(0, false);
  s.post.cut();
  s.render();
  for (let i = 0; i <= 46; i++) {
    if (i) e.step(dt, false);
    if (!steps.includes(i)) continue;
    s.render();
    if (globalThis.freezeFrame) await globalThis.freezeFrame(gl.canvas, gl);
    const row = record(i);
    if (Math.abs(row.elapsed - start - i * dt) > .0001) throw Error(JSON.stringify(row));
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await globalThis.photograph(i);
  }
  return { ...result, camera: { old, at, to, fov } };
}

mkdirSync(out, { recursive: true });
const browser = values.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE })
  : await chromium.launch({ args: angle });
try {
  for (const screen of screens) {
    const { w, h, dpr, touch } = SCREENS[screen], base = join(out, 'fair.' + screen);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr,
      hasTouch: !!touch, isMobile: !!touch });
    const page = await ctx.newPage(), errors = [];
    page.setDefaultTimeout(timeout);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) errors.push(r.url()); });
    await page.exposeFunction('photograph', async index => {
      const path = base + '.' + String(index).padStart(3, '0') + '.png';
      await page.screenshot({ path, timeout });
      console.log('saved', path);
    });
    await page.goto(url.href + '?' + query);
    await page.waitForFunction(() => globalThis.everett?.frame);
    await page.evaluate(TOOLS);
    if (values.webkit && !values.live) await page.evaluate(installProof);
    const version = await page.locator('meta[name=everett]').getAttribute('content');
    console.log(screen, version);
    const turns = await page.evaluate(visit, { key: game.view.key, timeout });
    console.log(screen, turns.at(-1));
    const dial = page.locator('.seam-dial');
    await dial.press('Home');
    await page.waitForTimeout(350);
    if (Number(await dial.inputValue())) throw Error('Wrong side');
    const info = await page.evaluate(observe, { id: castId('wren'), ry: STAND.ry,
      live: values.live, detail: values.detail, timeout });
    const first = info.sequence[0];
    // Older reference builds use the generic crank gesture. The fitted
    // one has to move the actual mechanism, with a fixed supporting hand.
    if (first.act === 'fairCrank') {
      const heights = info.sequence.map(r => r.knob[1]);
      if (Math.max(...heights) - Math.min(...heights) < .28) errors.push('The crank did not make a full stroke');
      if (Math.max(...info.sequence.map(r => r.beak)) < 5) errors.push('The heron did not peck');
      for (const r of info.sequence) {
        if (r.distance > .05) errors.push('Lost the grip at frame ' + r.index);
        if (Math.hypot(...r.left.map((p, i) => p - first.left[i])) > .003) errors.push('Support moved at frame ' + r.index);
      }
    } else if (!values.reference) errors.push('Expected Wren at the crank. Pass --reference for a pre-grip build.');
    const timing = values.live ? { live: true } : { fps: 30 };
    const result = { version, browser: browser.version(), q: query.toString(), ...timing, turns, ...info, errors };
    writeFileSync(base + '.json', JSON.stringify(result, null, 2) + '\n');
    await ctx.close();
    if (errors.length) throw Error(errors.join('\n'));
  }
} finally { await browser.close(); }
