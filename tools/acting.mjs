#!/usr/bin/env node
// Keep the game's controls, camera and performance. The album opens on a
// question. Here we want the reach under a caption and a line sung between
// questions, at the same points in the phrase on two different builds.
// node tools/acting.mjs .cache/take rail band hem --screen phone,desk --url http://127.0.0.1:4181/
// node tools/acting.mjs .cache/live rail --live --tier low --url http://127.0.0.1:4181/
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { castId } from '../src/core/cast.ts';
import { B } from '../src/render/people/bones.ts';
import { angle, slow } from './gl.mjs';
import { SCREENS, VIEWS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values, positionals: [out, ...scenes] } = parseArgs({ allowPositionals: true, options: {
  webkit: { type: 'boolean' }, live: { type: 'boolean' }, url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  screen: { type: 'string', default: 'phone' }, tier: { type: 'string', default: 'medium' },
} });
const screens = values.screen.split(','), url = new URL(values.url);
const takes = {
  rail: { q: 'from=nell', id: castId('dell'), frames: [0, 10, 11, 12, 13, 14, 19, 31] },
  band: { q: VIEWS['spit-night'].q, id: castId('june'), frames: [0, 45, 116, 140, 141, 142, 143, 144] },
  // When a gust caught June's skirt in a desktop album. Wait at the
  // question so the wind is at the same point regardless of load time.
  hem: { q: VIEWS['spit-night'].q, id: castId('june'), frames: [0, 1, 2], at: 20.468666666666888 },
};
if (!out || !scenes.length || scenes.some(name => !Object.hasOwn(takes, name)) ||
    screens.some(name => !Object.hasOwn(SCREENS, name))) throw Error('Give an output folder and rail, band or hem, then --screen phone,desk');

if (values.live && scenes.some(name => name !== 'rail')) throw Error('Live playback observes the unprompted rail cue');

async function perform({ name, id, frames, timeout, live, eye, at }) {
  const e = globalThis.everett, stage = e.stage, start = performance.now(), dt = 1 / 30;
  const rhythm = e.sound.rhythm, actions = [], sequence = [];
  let cue, next = 0;
  // Observe the scheduled sound even in the silent test browser. This is
  // game time, with no estimate of speaker latency or audio buffer lead.
  if (name === 'rail') e.sound.rhythm = function (what, times, opt) {
    if (!cue && what === 'drumRim') cue = { at: e.time + (opt?.delay ?? 0), times };
    return rhythm.apply(this, arguments);
  };
  // A separate run on the browser clock. Observe one sample at most per
  // game update. No forced draws, frozen frames or synthetic input.
  if (live) {
    if (e.byHand) throw Error('Browser clock disabled');
    let last = -1, previous = -Infinity;
    while (performance.now() - start < timeout) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const ms = performance.now() - start;
      if (ms - previous > 60000) {
        console.log('running rail', Math.round(ms / 1000), 'wall seconds', e.time.toFixed(2), 'game seconds', sequence.length, 'samples');
        previous = ms;
      }
      if (!cue || e.time === last) continue;
      const actor = e.actors.cast.get(id), p = actor?.fig.puppet;
      if (!p || p.actName !== 'drum') throw Error('Missing performer at ' + e.time);
      last = e.time;
      const gl = stage.renderer.getContext();
      if (gl.isContextLost()) throw Error('Lost context at ' + last);
      // The bones face forward along +Z. Measure both directions during
      // the rise, and record any glance triggered by somebody speaking.
      const root = actor.fig.root, eyes = e.actors.point(id, 'eyes');
      const q = root.quaternion.clone().fromArray(p.rig.Q, eye * 4);
      const look = eyes.clone().set(0, 0, 1).applyQuaternion(q).transformDirection(root.matrixWorld);
      const degrees = target => look.angleTo(e.performer.point(target).clone().sub(eyes)) * 180 / Math.PI;
      sequence.push({ seconds: last, wallMs: ms, elapsed: p.actT, at: e.eye.at.toArray(),
        gaze: [e.eye.yaw, e.eye.pitch], buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        toward: actor.peek?.on ? actor.peek.at : actor.gaze,
        degreesToRail: degrees('ferry.dellRail'), degreesToClock: degrees('landing.clock'),
        left: e.actors.point(id, 'handL').y, right: e.actors.point(id, 'handR').y,
        caption: document.querySelector('.cap-sound.on')?.textContent ?? '', tier: stage.tier });
      if (e.performer.playing || !e.handles.count) continue;
      for (const hand of ['left', 'right']) {
        const y = sequence.filter(r => r.elapsed >= .45).map(r => r[hand]);
        if (Math.max(...y) - Math.min(...y) < .012) throw Error('No visible ' + hand + ' wrist movement');
      }
      if (!sequence.some(r => r.caption === 'Tap. Tap-tap. Tap.')) throw Error('No visible rail cue');
      if (e.frame.view.key !== 'nell/look') throw Error('Unexpected question ' + e.frame.view.key);
      const error = gl.getError();
      if (error) throw Error('WebGL ' + error);
      await globalThis.photograph(0);
      return { cue, sequence, key: e.frame.view.key, minute: e.frame.view.t,
        tier: stage.tier, gl: error, viewport: [innerWidth, innerHeight, devicePixelRatio] };
    }
    throw Error('Timed out before the question after ' + sequence.length + ' observations');
  }
  while (next < frames.length) {
    if (performance.now() - start > timeout) throw Error('Waiting for ' + name + ' at ' + e.frame.view.key);
    if (name === 'band' && !cue && !e.performer.playing && !e.busy && e.handles.count > 0) {
      const v = e.frame.view, want = { 'dell3/call': 'call', 'dell3/reply': 'on', 'dell3/song': 'play' }[v.key];
      const pick = v.acts.find(a => a.id === want && !a.off);
      if (!pick || actions.includes(v.key)) throw Error('Unexpected question ' + v.key);
      actions.push(v.key);
      void e.submit(pick, pick.play ? { beats: [0, 42, 63, 104] } : undefined);
    }
    if (e.busy || e.shop.owing || stage.waiting()) {
      await new Promise(r => setTimeout(r, 20));
      stage.tend();
      if (e.busy) continue;
    }
    if (name === 'hem' && !cue && e.time + dt >= at) {
      if (e.performer.playing || !e.handles.count || e.frame.view.key !== 'dell3/call' || e.time > at) {
        throw Error('The gust passed before the band was ready');
      }
      if (e.shop.owing || stage.waiting()) continue;
      cue = { at };
    }
    e.step(name === 'hem' && !next && cue ? at - e.time : dt, false);
    await new Promise(r => setTimeout(r, 0));
    const p = e.actors.cast.get(id)?.fig.puppet;
    if (name === 'band' && !cue && p?.actName === 'sing') cue = { at: e.time - p.actT };
    if (!cue) continue;
    const index = Math.round((e.time - cue.at) * 30);
    if (index < frames[next]) continue;
    if (index !== frames[next] || !p) throw Error('Missed ' + name + ' frame ' + frames[next]);
    const gl = stage.renderer.getContext();
    if (!next) { stage.post.cut(); stage.render(); }
    stage.render();
    if (globalThis.freezeFrame) await globalThis.freezeFrame(gl.canvas, gl);
    const row = { index, key: e.frame.view.key, at: e.eye.at.toArray(), gaze: [e.eye.yaw, e.eye.pitch],
      minute: e.frame.view.t, seconds: e.time, act: p.actName, elapsed: p.actT, beats: p.beats,
      left: e.actors.point(id, 'handL').toArray(), right: e.actors.point(id, 'handR').toArray(),
      buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], dark: stage.dark,
      gl: gl.getError(), lost: gl.isContextLost(), calls: stage.renderer.info.render.calls,
      triangles: stage.renderer.info.render.triangles };
    if (row.gl || row.lost || row.dark > .02) throw Error('Unfinished frame ' + JSON.stringify(row));
    sequence.push(row);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await globalThis.photograph(index);
    next++;
  }
  return { cue, actions, sequence, tier: stage.tier, viewport: [innerWidth, innerHeight, devicePixelRatio] };
}

mkdirSync(out, { recursive: true });
const timeout = slow || 300000, browser = values.webkit
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE })
  : await chromium.launch({ args: angle });
try {
  for (const screen of screens) for (const name of scenes) {
    const { w, h, dpr, touch } = SCREENS[screen], base = join(out, name + '.' + screen);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr,
      hasTouch: !!touch, isMobile: !!touch });
    const page = await ctx.newPage(), errors = [];
    page.setDefaultTimeout(timeout);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error') errors.push(m.text());
      else if (values.live && m.text().startsWith('running rail')) console.log(m.text());
    });
    page.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) errors.push(r.url()); });
    await page.exposeFunction('photograph', async index => {
      const path = base + '.' + String(index).padStart(3, '0') + '.png';
      await page.screenshot({ path, timeout }); console.log('saved', path);
    });
    const q = takes[name].q + '&seed=1' + (values.live ? '' : '&hand') + '&silent&tier=' + values.tier;
    await page.goto(url.href + '?' + q);
    await page.waitForFunction(() => globalThis.everett?.frame);
    if (values.webkit && !values.live) await page.evaluate(installProof);
    const version = await page.locator('meta[name=everett]').getAttribute('content');
    const info = await page.evaluate(perform, { ...takes[name], name, timeout, live: values.live, eye: B.eyeL });
    const timing = values.live ? { live: true } : { fps: 30 };
    const result = { version, browser: browser.version(), q, ui: true, ...timing, camera: 'player', ...info, errors };
    writeFileSync(base + '.json', JSON.stringify(result, null, 2) + '\n');
    await ctx.close();
    if (errors.length) throw Error(errors.join('\n'));
  }
} finally { await browser.close(); }
