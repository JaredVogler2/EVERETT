#!/usr/bin/env node
// Present both ends of a recorded thread through Rewind. No camera override.
// Take real-size screenshots in both directions and one on the return trip.
// node tools/thread-check.mjs .cache/73.json .cache/73 --url http://127.0.0.1:4181/ --screen phone,desk --webkit
import { chromium, webkit } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { wallsOf } from '../src/play/walls.ts';
import { angle, slow } from './gl.mjs';
import { TOOLS } from './frames.mjs';
import { SCREENS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: o, positionals: [input, out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  screen: { type: 'string', default: 'phone,desk' }, tier: { type: 'string', default: 'medium' },
  webkit: { type: 'boolean' }, run: { type: 'string', default: '1' },
} });
const screens = { ...SCREENS, story: { w: 1600, h: 900, dpr: 1 } };
if (!input || !out || !Number.isInteger(+o.run) || +o.run < 1) throw Error('Expected thread JSON, output directory and a positive frame count');
const { x, a, b, event, back, first, view, both, camera } = JSON.parse(readFileSync(input, 'utf8'));
const url = new URL(o.url), timeout = slow || 300000, start = Date.now();
const log = (...a) => console.log(((Date.now() - start) / 1000).toFixed(1), ...a);
if (both.place !== x.place || both.on.to !== x.other || back.id !== both.id || first.key.split(/[~#]/)[0] !== 'bench/loom') throw Error('Mismatched histories');
// A saved pair includes the rendering instructions of its own build.
// Verify both endpoints before spending time taking pictures of old walls.
for (const [place, walls] of [[a, both.now], [b, both.on.now]]) {
  const id = place.drawn ?? place.id;
  const wanted = wallsOf({ t: both.t, places: [place] })[id];
  // Unnamed houses may be represented only by their row in a street.
  if (!walls || ((place.drawn || Object.hasOwn(walls, id)) && !isDeepStrictEqual(walls[id], wanted))) {
    throw Error('Stale picture of ' + place.id + '. Rebuild the pair with tools/thread.ts');
  }
}
mkdirSync(out, { recursive: true });
const browser = o.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: angle });
try {
  for (const screen of o.screen.split(',')) {
    const { w, h, dpr, touch } = screens[screen];
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: !!touch, isMobile: !!touch });
    const p = await c.newPage(), errors = [];
    const issue = e => { log('error', e); errors.push(e); };
    p.on('pageerror', e => issue(e.message));
    p.on('console', m => { if (m.type() === 'error') issue(m.text().slice(0, 240)); });
    p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) issue('nonlocal ' + r.url()); });
    p.setDefaultTimeout(timeout);
    try {
      const q = new URLSearchParams({ seed: x.seed, from: 'nell', silent: '', hand: '', tier: o.tier });
      log('opening', screen, both.id, q.toString());
      await p.goto(url.href + '?' + q);
      await p.waitForFunction(() => globalThis.everett?.frame);
      await p.evaluate(TOOLS);
      if (o.webkit) await p.evaluate(installProof);
      const version = await p.locator('meta[name=everett]').getAttribute('content');
      const ready = await p.evaluate(async ({ view, both, timeout }) => {
        const e = globalThis.everett, l = globalThis.looks;
        if (!await l.settle()) throw Error('Could not take a seat');
        // The real page worker generates this View and these Pages in play.
        // Here they come from the recorded pair made by tools/thread.ts.
        let settled, problem;
        e.rewind.play(view, both, () => false).then(done => { settled = done; }, err => { problem = err; });
        const start = performance.now();
        while (settled === undefined && !problem && performance.now() - start < timeout) {
          e.step(1 / 30, false);
          await new Promise(r => setTimeout(r, e.shop.owing ? 30 : 2));
        }
        if (problem) throw problem;
        const r = e.rewind;
        if (!settled || !r.on || r.track.way !== 'both' || r.p !== 1) throw Error('Comparison unavailable ' + r.track?.way + ' ' + r.p);
        return { shot: r.track.stops[1].shot.id, key: view.key, tier: e.stage.tier, engineTime: e.time };
      }, { view, both, timeout });
      if (ready.shot !== camera.id || ready.tier !== o.tier) throw Error('Unexpected lens or tier ' + JSON.stringify(ready));
      log('settled', ready);
      const report = { version, browser: (o.webkit ? 'WebKit ' : 'Chromium ') + browser.version(), screen, w, h, dpr,
        x, event, a, b, ...ready, source: 'Rewind.play with tools/thread.ts pages', frames: [], errors };
      for (const [phase, key, target] of [['other', null, 1], ['mine', 'ArrowLeft', 0], ['again', 'ArrowRight', 1]]) {
        if (key) await p.keyboard.press(key);
        await p.evaluate(async ({ target, timeout }) => {
          const e = globalThis.everett, s = e.stage, r = e.rewind, start = performance.now();
          let quiet = 0;
          while (quiet < 24 && performance.now() - start < timeout) {
            e.step(1 / 30, false); s.tend();
            const wait = s.waiting() || s.dark > .002 || e.shop.owing || !r.have(target);
            if (!wait && Math.abs(r.p - target) < 1e-5) quiet++; else quiet = 0;
            if (performance.now() - start > 30000 && !wait && Math.abs(r.p - target) > .9999) throw Error('Rewind key ignored');
            await new Promise(res => setTimeout(res, wait ? 30 : 2));
          }
          if (quiet !== 24) throw Error('Unfinished view at ' + r.p + ' with ' + e.shop.owing + ' requests');
        }, { target, timeout });
        for (let i = 0; i < (phase === 'again' ? 1 : +o.run); i++) {
          const metrics = await p.evaluate(async ({ i, address, knot }) => {
            const e = globalThis.everett, s = e.stage, r = e.rewind;
            if (!i) s.render();
            e.step(i ? 1 / 30 : .001, true);
            const gl = s.renderer.getContext(), info = s.renderer.info, cam = s.camera;
            if (globalThis.freezeFrame) await globalThis.freezeFrame(gl.canvas, gl);
            const labels = [...document.querySelectorAll('.spool-names b')];
            const selected = labels.map(b => b.getAttribute('aria-current') === 'true');
            const record = document.querySelector('.plate'), top = record.getBoundingClientRect();
            const current = record.querySelector('[aria-current]'), rect = current?.getBoundingClientRect();
            const reading = current?.querySelector('b')?.textContent;
            const visible = !!rect && rect.top >= top.top - 1 && rect.bottom <= top.bottom + 1;
            const base = Math.min(...['head', 'acts'].map(cls => document.querySelector('.spool-' + cls).getBoundingClientRect().top));
            const frame = gl.canvas.getBoundingClientRect();
            // The thread, doorstep, and foot of the twelve-in-one ramp must
            // all be visible between the record above and the date below.
            const subject = address === 'home:14' ? [knot, [291.84, 8.215, 5.24], [295.10, 8.02, 5.24]] : [];
            const focus = subject.map(point => {
              const v = cam.position.clone().fromArray(point).project(cam);
              const x = frame.left + (v.x + 1) * frame.width / 2, y = frame.top + (1 - v.y) * frame.height / 2;
              const above = x < top.left || x > top.right ? frame.top : top.bottom;
              return { x, y, clearance: Math.min(x - frame.left, frame.right - x, y - above, base - y) };
            });
            const data = { selected, focus, recordGap: base - top.bottom, reading, visible, side: labels[r.p].textContent, at: r.p, eye: cam.position.toArray(), rotation: cam.quaternion.toArray(), fov: cam.fov, t: e.performer.t, time: e.time,
              buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], gl: gl.getError(), lost: gl.isContextLost(), triangles: info.render.triangles, calls: info.render.calls };
            await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res())));
            return data;
          }, { i, address: x.place, knot: camera.knot });
          if (metrics.gl || metrics.lost || metrics.at !== target) throw Error('WebGL or rewind problem ' + JSON.stringify(metrics));
          const file = screen + '.' + phase + (i ? '.' + i : '') + '.png';
          await p.screenshot({ path: join(out, file) });
          report.frames.push({ file, ...metrics });
          writeFileSync(join(out, screen + '.json'), JSON.stringify(report, null, 2) + '\n');
          log('saved', file, metrics.triangles, metrics.eye, metrics.t);
          if (metrics.selected.length !== 2 || !metrics.selected[target] || metrics.selected[1 - target]) throw Error('Wrong history selected ' + file);
          if (!metrics.visible || metrics.reading !== metrics.side) throw Error('Hidden or incorrect record ' + file + ' ' + JSON.stringify(metrics));
          if (metrics.recordGap < 0 || metrics.focus.some(p => !(p.clearance > 0))) throw Error('Obscured comparison ' + file + ' ' + JSON.stringify(metrics));
        }
      }
      if (errors.length) throw Error(errors.join('\n'));
    } finally { await c.close(); }
  }
} finally { await browser.close(); }
