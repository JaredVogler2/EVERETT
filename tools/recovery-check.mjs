#!/usr/bin/env node
// Real WebGL loss while the game is put down. Also swap detail levels
// with reduced motion and compare against the same held view.
// node tools/recovery-check.mjs --site dist/game --shots .cache/recovery [--high]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import { angle, slow } from './gl.mjs';
import { TOOLS } from './frames.mjs';

const { values: o } = parseArgs({ options: {
  site: { type:'string', default:'dist/game' }, shots: { type:'string' },
  high: { type:'boolean' }, webkit: { type:'boolean' }, trace: { type:'boolean' }, tier: { type:'string', default:'low' },
} });
assert.ok(['medium', 'low'].includes(o.tier));
const host = await preview({ logLevel:'error', build:{ outDir:resolve(o.site) }, preview:{host:'127.0.0.1',port:0} });
let browser;
const issues = [], frames = [];
const report = { viewport:{width:390, height:844}, dpr:1, tier:o.tier, frames, issues };
if (o.shots) mkdirSync(o.shots, { recursive:true });
try {
  browser = o.webkit ? await webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE || webkit.executablePath()}) : await chromium.launch({args:angle});
  report.browser = (o.webkit ? 'WebKit ' : 'Chromium ') + browser.version();
  const page = await browser.newPage({viewport:report.viewport, deviceScaleFactor:report.dpr, hasTouch:true, reducedMotion:'reduce'});
  page.setDefaultTimeout(slow || 180000);
  page.on('pageerror', e => issues.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 300));
    if (m.text().startsWith('recovery:') || o.trace && m.type() === 'warning') console.log(m.text().slice(0, 360));
  });
  await page.goto('http://127.0.0.1:' + host.httpServer.address().port + '/?seed=3&hand&silent&tier=' + o.tier);
  await page.waitForFunction(() => globalThis.everett?.frame && everett.stage);
  report.version = await page.locator('meta[name=everett]').getAttribute('content');
  await page.evaluate(TOOLS);
  await page.evaluate(async trace => {
    const e = globalThis.everett, s = e.stage, gl = s.renderer.getContext();
    if (!e.still || !await looks.settle()) throw Error('Could not settle at the first question with reduced motion');
    const next = () => new Promise(resolve => requestAnimationFrame(resolve));
    const settle = async () => {
      // Keep the same question, sun and camera throughout. Let the real
      // background decoders complete, just as they would in a quiet scene.
      for (let i = 0; i < 1500; i++) {
        s.tend(.05);
        if (!s.waiting(false) && !e.shop.owing && s.dark < .01) break;
        if (i >= 1499) throw Error('The first view never settled');
        await new Promise(resolve => setTimeout(resolve, 25));
      }
    };
    await settle();
    const sample = () => {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, pixels = new Uint8Array(w*h*4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const lum = new Uint8Array(w*h);
      let sum = 0, square = 0;
      for (let i = 0; i < lum.length; i++) {
        const n = lum[i] = (pixels[i*4]*3 + pixels[i*4+1]*6 + pixels[i*4+2])/10;
        sum += n; square += n*n;
      }
      const mean = sum / lum.length;
      return { lum, png:e.canvas.toDataURL(), mean, sd:Math.sqrt(square/lum.length - mean*mean),
        gl:gl.getError(), lost:gl.isContextLost(), w, h, t:e.performer.t, key:e.frame.view.key, time:e.time, tier:s.tier,
        scans:s.matter.waiting, waiting:s.waiting(false), calls:s.renderer.info.render.calls };
    };
    // Re-read every colour/roughness and normal/occlusion layer. A
    // neutral atlas can still produce a bright, high-contrast picture.
    const layers = async () => {
      const r = s.renderer, {a, b} = s.matter;
      const bytes = new Uint8Array(a.width * a.height * 4), result = [];
      for (const target of [a, b]) for (let i = 0; i < target.depth; i++) {
        r.setRenderTarget(target, i);
        gl.readPixels(0, 0, target.width, target.height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        result.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).join('.'));
      }
      r.setRenderTarget(null);
      if (gl.getError()) throw Error('Layer readback failed');
      return result;
    };
    const render = s.render.bind(s);
    let snap, draws = 0, first;
    const references = new Map();
    s.render = dt => { render(dt); draws++; snap = sample(); };
    const take = async name => {
      if (name === 'first') {
        // Use the app's pause handler and its own animation-frame loop.
        e.setDown(true); e.byHand = false;
        await next(); await next(); first = snap;
      } else if (name.startsWith('restored')) {
        const lose = gl.getExtension('WEBGL_lose_context');
        if (!lose) throw Error('No context loss extension');
        const once = event => new Promise(resolve => e.canvas.addEventListener(event, resolve, {once:true}));
        const lost = once('webglcontextlost');
        lose.loseContext(); await lost;
        e.setDown(true); e.byHand = false;
        if (!gl.isContextLost()) throw Error('Context stayed alive');
        const restored = once('webglcontextrestored');
        await new Promise(resolve => setTimeout(resolve, 60));
        snap = null; lose.restoreContext(); await restored;
        // A single redraw with neutral textures can appear to recover.
        // Do not call tend or render on the application's behalf here.
        for (let i = 0; i < 240 && (!snap || s.matter.waiting || s.woods.waiting); i++) await next();
        if (!snap) throw Error('No redraw behind pause');
        const done = draws;
        await next(); await next(); await next();
        if (draws !== done) throw Error('The paused game kept drawing');
      } else {
        e.byHand = true; e.setDown(false);
        const r = s.renderer, undo = [];
        let found = 0;
        const check = method => {
          if (!trace) return;
          const code = gl.getError();
          if (!code) return;
          found ||= code;
          console.log('recovery: ' + name + ' ' + code + ' during ' + method + ' after ' + r.info.render.calls + ' calls');
        };
        if (trace) for (const [part, obj, methods] of [
          ['renderer', r, ['setRenderTarget', 'render', 'clear', 'setSize']],
          ['stage', s, ['setTier','tend']],
          ['water', s.water, ['reflect','tick']],
          ['around', s.around, ['tick']],
          ['post', s.post, ['develop']],
        ]) for (const method of methods) {
          const original = obj[method];
          if (typeof original !== 'function') continue;
          obj[method] = function(...args) {
            check('before ' + part + '.' + method);
            const result = original.apply(this, args);
            check(part + '.' + method);
            return result;
          };
          undo.push(() => { obj[method] = original; });
        }
        s.setTier(name);
        await settle();
        s.render(.1);
        if (found) snap.gl = found;
        for (const clear of undo) clear();
      }
      const {lum, ...rest} = snap;
      let difference = null;
      if (first.w === snap.w && first.h === snap.h && first.tier === snap.tier) {
        let sum = 0;
        for (let i = 0; i < lum.length; i++) sum += Math.abs(lum[i] - first.lum[i]);
        difference = sum / lum.length;
      }
      const maps = await layers();
      // Low and medium share a size. Compare a restored high atlas
      // with the one built from the full sheets on the way up.
      const width = s.matter.a.width;
      if (!references.has(width)) references.set(width, maps);
      const reference = references.get(width);
      const changed = maps.flatMap((value, i) => value === reference[i] ? [] : [i]);
      return {name, ...rest, draws, difference, width, layers:maps.length, changed};
    };
    globalThis.take = take;
  }, !!o.trace);
  const climb = o.high ? ['high', 'restored-high'] : [];
  for (const name of ['first', 'restored', o.tier === 'low' ? 'medium' : 'low', ...climb, o.tier, 'restored-again']) {
    const {png, ...frame} = await page.evaluate(name => globalThis.take(name), name);
    if (o.shots) writeFileSync(join(o.shots, name+'.png'), Buffer.from(png.split(',')[1], 'base64'));
    frames.push(frame);
    console.log(frame);
  }
  for (const frame of frames) {
    assert.equal(frame.t, frames[0].t);
    assert.equal(frame.time, frames[0].time);
    assert.equal(frame.key, frames[0].key);
    const expected = frame.name === 'restored-high' ? 'high' :
      ['first', 'restored', 'restored-again'].includes(frame.name) ? o.tier : frame.name;
    assert.equal(frame.tier, expected);
    assert.equal(frame.width, expected === 'high' ? 512 : 256);
    assert.equal(frame.scans, 0, 'An upload was left behind at ' + frame.name);
    assert.equal(frame.gl, 0);
    assert.ok(frame.layers > 0 && frame.layers === frames[0].layers);
    assert.deepEqual(frame.changed, [], 'Surface layers changed at ' + frame.name);
    assert.ok(!frame.lost && frame.calls > 0 && frame.sd > 10, 'Blank or lost picture at ' + frame.name);
    if (frame.difference !== null) assert.ok(frame.difference < 12, 'The held picture changed at ' + frame.name);
  }
  assert.deepEqual(issues, []);
} finally {
  if (o.shots) writeFileSync(join(o.shots,'report.json'), JSON.stringify(report,null,2)+'\n');
  await browser?.close();
  await host.close();
}
