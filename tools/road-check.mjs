#!/usr/bin/env node
// Gus has one way up the hill. A seated passenger used to turn the
// walk control into a bearing that could never be followed.
// node tools/road-check.mjs .cache/road [--screen phone] [--run 5] [--feet] [--lines] [--passenger] [--webkit]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';
import { SCREENS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: opts, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  screen: { type: 'string', default: 'keys' }, webkit: { type: 'boolean' },
  passenger: { type: 'boolean' },
  feet: { type: 'boolean' }, lines: { type: 'boolean' }, run: { type: 'string', default: '0' }, tier: { type: 'string', default: 'low' },
} });
const sizes = { ...SCREENS, keys: { w: 360, h: 640, dpr: 1 } };
assert.ok(out && Object.hasOwn(sizes, opts.screen), 'Expected output folder and screen');
const run = Number(opts.run);
assert.ok(Number.isInteger(run) && run >= 0 && ['low', 'medium', 'high'].includes(opts.tier));
if (opts.passenger) assert.ok(run > 0, 'Supply --run with the number of study frames');
mkdirSync(out, { recursive: true });
const { w, h, dpr, touch } = sizes[opts.screen];
// The play camera chooses different bystanders in portrait. Turn an
// already open scene so the comparison follows the same person.
const turn = opts.passenger && h > w;
const url = new URL(opts.url), question = 'gus3/day#3';
url.search = 'hand&silent&tier=' + opts.tier + '&seed=1&from=gus1&do=ride:promise&until=' + encodeURIComponent(question);
const browser = opts.webkit
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE ?? webkit.executablePath() })
  : await chromium.launch({ args: angle });
const take = { engine: browser.browserType().name(), browser: browser.version(), w, h, dpr, q: url.search,
  input: touch ? 'touch' : 'keyboard', readback: !!opts.webkit, steps: [], issues: [] };

try {
  const viewport = turn ? { width: h, height: w } : { width: w, height: h };
  const p = await browser.newPage({ viewport, deviceScaleFactor: dpr,
    isMobile: !!touch, hasTouch: !!touch });
  p.setDefaultTimeout(slow || 300000);
  p.on('pageerror', e => take.issues.push(e.message));
  p.on('console', m => { if (m.type() === 'error') take.issues.push(m.text()); });
  p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) take.issues.push(r.url()); });
  await p.goto(url.href);
  await p.waitForFunction(k => globalThis.everett?.frame?.view.key === k, question);
  if (opts.webkit) await p.evaluate(installProof);
  take.build = await p.locator('meta[name=everett]').getAttribute('content');
  console.log(take.build, take.engine, take.browser, w, h, take.input, take.q);
  const choice = p.locator('.pin[data-id=home]');
  const inspect = async () => {
    const row = await p.evaluate(async () => {
      const e = globalThis.everett, stage = e.stage;
      for (let i = 0, still = 0; ; i++) {
        if (i === 1600) throw Error('Did not reach a question at ' + e.frame?.view.key);
        e.step(1 / 30, false);
        stage.tend(1 / 30);
        const waiting = e.shop.owing || stage.waiting(false);
        if (e.busy || e.performer.playing || e.held || !e.handles.count || waiting || stage.dark > .002) still = 0;
        else if (++still === 60) break;
        if (i % 4 === 0 || waiting) await new Promise(resolve => setTimeout(resolve, waiting ? 40 : 0));
      }
      stage.post.cut();
      e.step(.001);
      const gl = stage.renderer.getContext();
      if (gl.getError() || gl.isContextLost()) throw Error('GL error at ' + e.frame.view.key);
      if (globalThis.freezeFrame) await globalThis.freezeFrame(e.canvas, gl);
      const walk = e.frame.view.acts.find(a => a.id === 'home');
      return { key: e.frame.view.key, spot: walk && e.see(walk), behind: !!walk && (e.behind.has(walk) || e.behind.has(walk.id)),
        pin: document.querySelector('.pin[data-id=home]')?.className, eye: e.eye.at.toArray(),
        digest: await e.link.ask({ k: 'digest' }) };
    });
    await p.screenshot({ path: join(out, take.steps.length + '.png') });
    take.steps.push(row);
    console.log(row.key, row.digest, row.pin, row.behind);
    return row;
  };
  const before = await inspect();
  assert.equal(before.key, question);
  if (opts.passenger) {
    if (turn) {
      take.openedAt = viewport;
      await p.setViewportSize({ width: w, height: h });
      await p.waitForFunction(w => everett.stage.camera.aspect === w / innerHeight, w);
    }
    // Study the same waiting woman at the same point between gestures.
    // Ask for the ordinary loose stance. Leave the animation to the
    // performer and the actual crowd, history and costume alone.
    take.study = await p.evaluate(async () => {
      const e = globalThis.everett;
      // A narrow view can have her still arriving from off camera.
      // Allow the walk-in, a turn or an earlier gesture to finish.
      const here = () => e.crowd.here.find(a => a.post?.id === 'bus.a' && a.pid === 899);
      const waiting = a => a?.life === 'here' && a.fig?.root.visible && a.fig.puppet.mode === 0 &&
        a.fig.puppet.pose === 'stand' && a.fig.puppet.actName === 'idle';
      let ticks = 0;
      for (; !waiting(here()) && ticks < 900; ticks++) {
        e.step(1 / 30, false);
        if (!(ticks % 4)) await new Promise(r => setTimeout(r, 10));
      }
      const person = here();
      if (!waiting(person)) {
        const cast = e.crowd.here.map(a => [a.pid, a.post?.id, a.life, a.fig?.puppet.mode]);
        throw Error('Expected the waiting passenger. Found ' + JSON.stringify(cast));
      }
      const g = person.fig.puppet;
      const view = e.view = { at: [230.7, 3.43, 7.72], to: [234, 3.10, 7.4], fov: 38 };
      g.mind.restTo = 0;
      g.mind.restNext = g.mind.idleAt = 8;
      for (let i = 0; i < 45; i++) e.step(1 / 30, false);
      if (!waiting(here()) || g.mind.restW || g.me.skirt !== 1) throw Error('Expected free hands');
      e.stage.post.cut();
      return { view, id: person.pid, detail: person.fig.opt.detail, pose: g.pose, clock: g.clock, ticks,
        buffer: [e.canvas.width, e.canvas.height] };
    });
    console.log('study', take.study.id, take.study.pose, take.study.detail, take.study.clock);
    assert.ok(Math.abs(take.study.buffer[0] / take.study.buffer[1] - w / h) < .002);
  }
  // Uncut, straight from WebGL. Time each actual draw up to a one-pixel
  // readback, excluding the PNG encoding. This is a diagnostic on a
  // stepped clock, never a live frame rate.
  if (run) {
    take.frames = [];
    for (let i = 0; i < run; i++) {
      const { data, ...row } = await p.evaluate(() => {
        const e = globalThis.everett, r = e.stage.renderer, gl = r.getContext();
        const pixel = new Uint8Array(4), start = performance.now();
        e.step(1 / 30);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        const ms = performance.now() - start;
        if (gl.getError() || gl.isContextLost()) throw Error('Lost the picture');
        return { ms, time: e.time, calls: r.info.render.calls, triangles: r.info.render.triangles,
          key: e.frame.view.key, data: e.canvas.toDataURL().split(',')[1] };
      });
      assert.equal(row.key, question);
      if (i) assert.ok(Math.abs(row.time - take.frames.at(-1).time - 1 / 30) < 1e-6);
      writeFileSync(join(out, 'step-' + i + '.png'), Buffer.from(data, 'base64'));
      take.frames.push(row);
      console.log('frame', i, row.ms, row.calls, row.triangles);
    }
    assert.equal(await p.evaluate(() => everett.link.ask({ k: 'digest' })), before.digest);
  }
  if (opts.passenger) {
    await p.evaluate(() => {
      const e = globalThis.everett;
      e.view = null;
      e.stage.post.cut();
      e.step(1 / 30);
    });
  }
  if (opts.feet) {
    // Develop the very same picture twice, including the same depth and
    // exposure. Alternate the order to separate first-use cost. The
    // measurement here covers the last part of a frame, not the scene.
    const { images, ...report } = await p.evaluate(() => {
      const e = globalThis.everett, { renderer: r, post, camera } = e.stage;
      const gl = r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const sample = new Uint8Array(4), images = [], timings = [];
      const draw = enabled => {
        post.soles.enabled = enabled;
        r.info.reset();
        const t = performance.now();
        post.develop(camera, 0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample);
        timings.push({ enabled, ms: performance.now() - t, calls: r.info.render.calls,
          triangles: r.info.render.triangles, textures: r.info.memory.textures });
        if (gl.getError() || gl.isContextLost()) throw Error('Lost the picture');
      };
      draw(false); draw(true);
      for (const on of [true, false, false, true]) draw(on);
      let darker = 0, brighter = 0, drop = 0;
      const pixels = () => {
        const all = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, all);
        images.push(e.canvas.toDataURL().split(',')[1]);
        return all;
      };
      draw(false);
      const off = pixels();
      draw(true);
      const on = pixels();
      for (let i = 1; i < on.length; i += 4) {
        const d = off[i] - on[i];
        if (d > 1) darker++;
        if (d < -1) brighter++;
        if (d > drop) drop = d;
      }
      return { images, w, h, darker, brighter, drop, timings };
    });
    for (const [i, data] of images.entries()) writeFileSync(join(out, 'feet-' + (i ? 'on' : 'off') + '.png'), Buffer.from(data, 'base64'));
    take.feet = report;
    const [off, on] = report.timings.slice(-2);
    console.log('contact', report.darker, report.brighter, report.drop, on.calls - off.calls, on.triangles - off.triangles);
    assert.equal(on.calls - off.calls, 1);
    assert.equal(on.textures, off.textures);
    assert.ok(report.darker > 4 && report.drop > 4);
    assert.equal(report.brighter, 0);
    assert.equal(await p.evaluate(() => everett.link.ask({ k: 'digest' })), before.digest);
  }
  if (opts.lines) {
    // Isolate only the spans with the same camera, lights, pieces and
    // frustum tests. Compare the original painted tube and its filtered
    // material. Several draws per readback, alternating the order.
    take.lines = await p.evaluate(() => {
      const { scene, renderer: r, camera, post } = everett.stage;
      const gl = r.getContext(), pixel = new Uint8Array(4), masks = [], lines = [];
      scene.traverse(o => {
        if (o.name === 'wires' && o.isMesh) {
          const paint = Array.isArray(o.parent.material) ? o.parent.material[0] : o.parent.material;
          const edge = o.geometry.attributes.aEdge, flat = edge.clone();
          flat.array.fill(0);
          lines.push({ mesh: o, filter: o.material, paint, edge, flat });
        } else if (o.isMesh || o.isLine || o.isPoints || o.isSprite) {
          masks.push([o, o.layers.mask]);
          o.layers.mask = 0;
        }
      });
      const select = on => {
        for (const { mesh, filter, paint, edge, flat } of lines) {
          mesh.material = on ? filter : paint;
          mesh.geometry.setAttribute('aEdge', on ? edge : flat);
        }
      };
      const repeat = 8;
      try {
        const draw = enabled => {
          select(enabled); r.info.reset();
          const start = performance.now();
          for (let i = 0; i < repeat; i++) { r.clear(); r.render(scene, camera); }
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          const ms = (performance.now() - start) / repeat;
          if (gl.getError() || gl.isContextLost()) throw Error('Lost the picture');
          return { enabled, ms, calls: r.info.render.calls / repeat, triangles: r.info.render.triangles / repeat };
        };
        r.setRenderTarget(null);
        draw(false); draw(true);
        return [false, true, true, false, true, false, false, true].map(draw);
      } finally {
        select(true);
        for (const [o, mask] of masks) o.layers.mask = mask;
        post.curtain();
      }
    });
    console.log('lines', take.lines);
    for (const sample of take.lines) assert.ok(sample.triangles > 0 && sample.calls > 0);
    assert.equal(await p.evaluate(() => everett.link.ask({ k: 'digest' })), before.digest);
  }
  for (let i = 0; i < 2; i++) {
    if (touch) await choice.tap();
    else {
      const focused = () => choice.evaluate(el => document.activeElement === el);
      for (let j = 0; j < 15 && !await focused(); j++) await p.keyboard.press('Tab');
      assert.ok(await focused(), 'Tab could not find the road');
      await p.keyboard.press('Enter');
    }
    const now = await inspect();
    if (now.key !== question) break;
    assert.equal(now.digest, before.digest, 'Turning toward the road committed a decision');
  }
  const last = take.steps.at(-1);
  assert.equal(last.key, 'gus3/lantern', 'Still turning at the foot of the hill');
  assert.notEqual(last.digest, before.digest);
  if (before.spot.front) assert.equal(take.steps.length, 2, 'Already facing the road');
  assert.deepEqual(take.issues, []);
} finally {
  writeFileSync(join(out, 'walk.json'), JSON.stringify(take, null, 2));
  await browser.close();
}
