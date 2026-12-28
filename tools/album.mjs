#!/usr/bin/env node
// Capture player views from several chapters on the same stage. Like a save
// restore, this keeps the WebGL context and reopens a question. No synthetic
// actors or edits to the game state. External views require --inspect and are
// identified in the JSON. Use look.mjs for cost breakdowns and flicker maps.
//   npm run preview
//   node tools/album.mjs out first-look yard-pier hangar-floor --screen story,phone --tier high --run 3
import { chromium, webkit } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { join } from 'node:path';
import { angle, slow } from './gl.mjs';
import { TOOLS } from './frames.mjs';
import { SCREENS, VIEWS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values, positionals: [out, ...names] } = parseArgs({ allowPositionals: true, options: {
  inspect: { type: 'boolean' },
  url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  tier: { type: 'string', default: 'high' }, screen: { type: 'string', default: 'story' },
  run: { type: 'string', default: '1' }, fps: { type: 'string', default: '30' },
  webkit: { type: 'boolean' }, bare: { type: 'boolean' }, contacts: { type: 'boolean' }, gear: { type: 'boolean' },
} });
const shots = Number(values.run), fps = Number(values.fps);
if (values.contacts && values.gear) throw Error('Compare one effect at a time');
const sizes = { ...SCREENS, story: { w: 1600, h: 900, dpr: 1 } };
if (!out || names.length === 0 || !Number.isInteger(shots) || shots < 1 || !(fps > 0 && fps <= 240)) throw new Error('Give an output directory, player views and a positive step count and frequency.');
const url = new URL(values.url), screens = values.screen.split(',');
for (const screen of screens) if (!Object.hasOwn(sizes, screen)) throw new Error('Unknown screen ' + screen);
for (const key of names) {
  const v = VIEWS[key];
  if (!v?.q || v.view && !values.inspect) throw new Error('Expected a player view, got ' + key);
  for (const k of new URLSearchParams(v.q).keys()) if (!['from', 'until', 'seed'].includes(k)) throw new Error('Use tools/look.mjs for ' + k);
}
const wait = slow || 240000, began = Date.now(), log = (...a) => console.log(((Date.now() - began) / 1000).toFixed(1), ...a);
mkdirSync(out, { recursive: true });
const browser = values.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: angle });
try {
  for (const screen of screens) {
    const { w, h, dpr, touch } = sizes[screen];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: !!touch, isMobile: !!touch });
    const p = await ctx.newPage(), errors = [];
    p.setDefaultTimeout(wait);
    p.on('pageerror', e => { errors.push(e.message); log('page error', e.message); });
    p.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); log('console error', m.text().slice(0, 200)); } });
    p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) errors.push('nonlocal ' + r.url()); });
    try {
      let fresh = true;
      for (const key of names) {
        const view = VIEWS[key], q = new URLSearchParams(view.q);
        const scene = q.get('from'), until = q.get('until'), seed = Number(q.get('seed')) || 1;
        log('opening', key, screen);
        if (fresh) {
          await p.goto(url.href + '?' + view.q + '&silent&hand&tier=' + values.tier);
          await p.waitForFunction(() => globalThis.everett?.frame);
          await p.evaluate(TOOLS);
          if (values.webkit) await p.evaluate(installProof);
          fresh = false;
        } else {
          await p.evaluate(async ({ seed, scene, until }) => {
            const e = globalThis.everett;
            let f = await e.link.ask({ k: 'start', seed, scene });
            for (let i = 0; until && i < 400 && f.view.key !== until; i++) {
              f = await e.link.ask({ k: 'act', a: await e.link.ask({ k: 'habit' }) });
            }
            if (until && f.view.key !== until) throw new Error('Could not reach ' + until);
            let done = false, problem;
            e.leap(f).then(() => { done = true; }, err => { problem = err; });
            for (let n = 0; !done && !problem && n < 9000; n++) {
              e.step(1 / 30, false);
              await new Promise(r => setTimeout(r, e.shop.owing ? 25 : 2));
            }
            if (problem || !done) throw problem ?? new Error('Could not reopen ' + f.view.key);
          }, { seed, scene, until });
        }
        const version = await p.locator('meta[name=everett]').getAttribute('content');
        const info = await p.evaluate(async ({ view, until, wait, bare }) => {
          const e = globalThis.everett, l = globalThis.looks, s = e.stage;
          if (!await l.settle() || (until && e.frame.view.key !== until)) throw new Error('Unexpected question ' + e.frame.view.key + ' for ' + until);
          if (view.face || view.turn) {
            if (view.face) e.eye.attend(() => e.performer.sight(view.face), { rate: 5, hold: 60, force: true });
            else { e.eye.yaw -= view.turn[0] * Math.PI / 180; e.eye.pitch += view.turn[1] * Math.PI / 180; }
            await l.pass(2.4);
          }
          if (view.view) {
            // Match look.mjs. Load near details for the borrowed camera as
            // well. A fresh page follows a borrowed view so no override,
            // lens or point of interest leaks into a player capture.
            const set = e.set, was = set.update;
            e.view = view.view;
            set.update = function (dt, t, time, eye, ...more) {
              return was.call(this, dt, t, time, eye.clone().set(...view.view.at), ...more);
            };
            await l.pass(.2);
          }
          if (view.run) await l.pass(view.run);
          const started = performance.now();
          while ((s.waiting() || s.dark > .002 || e.shop.owing) && performance.now() - started < wait) {
            e.step(1 / 60, false);
            s.tend();
            await new Promise(r => setTimeout(r, 35));
          }
          if (s.waiting() || s.dark > .002 || e.shop.owing) throw new Error('Unfinished view ' + e.frame.view.key);
          document.getElementById('ui').style.visibility = bare || view.bare ? 'hidden' : 'visible';
          s.post.cut();
          const gl = s.renderer.getContext();
          return { key: e.frame.view.key, time: e.frame.view.t, place: e.performer.place, at: view.view?.at ?? e.eye.at.toArray(), tier: s.tier,
            camera: view.view ?? 'player',
            buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], viewport: [innerWidth, innerHeight, devicePixelRatio], ui: !(bare || view.bare) };
        }, { view, until, wait, bare: values.bare });
        log('settled', key, screen, JSON.stringify(info));
        if (view.view) fresh = true;
        const name = key + '.' + screen, sequence = [];
        for (let i = 0; i < shots; i++) {
          const observed = await p.evaluate(async ({ i, fps, fare }) => {
            const e = globalThis.everett, s = e.stage;
            // Let the first frame populate reflections and the exposure before taking its picture.
            if (!i) s.render();
            e.step(i ? 1 / fps : .001, true);
            const g = s.renderer.getContext(), r = s.renderer.info;
            const m = { gl: g.getError(), lost: g.isContextLost(),
              calls: r.render.calls, triangles: r.render.triangles, textures: r.memory.textures, shapes: r.memory.geometries,
              time: e.time, gaze: [e.eye.yaw, e.eye.pitch] };
            // Track the centre of Kit's 28 mm fare, in both backing pixels
            // and screen fractions. Compare only the interior, clear of skin
            // and of glints on the rim. Keep the actual picture alongside.
            if (fare && e.frame.view.key === 'kit/token') {
              const centre = e.things.point('token')?.clone();
              if (!centre) throw Error('Missing fare');
              const rim = centre.clone().setFromMatrixColumn(s.camera.matrixWorld, 0).multiplyScalar(.014).add(centre).project(s.camera);
              centre.project(s.camera);
              const w = g.drawingBufferWidth, h = g.drawingBufferHeight;
              const x = (centre.x + 1) * .5, y = (1 - centre.y) * .5, radius = (rim.x - centre.x) * .5 * w;
              const r = Math.floor(.38 * radius), n = 2 * r + 1;
              if (r < 1 || Math.min(x, 1 - x) * w <= r || Math.min(y, 1 - y) * h <= r) throw Error('Fare outside view');
              const pixels = new Uint8Array(n * n * 4), values = [];
              g.readPixels(Math.floor(x * w) - r, Math.floor((1 - y) * h) - r, n, n, g.RGBA, g.UNSIGNED_BYTE, pixels);
              for (let j = 0; j < pixels.length; j += 4) values.push((pixels[j] + 2 * pixels[j + 1] + pixels[j + 2]) / 4);
              values.sort((a, b) => a - b);
              m.fare = { x, y, w, h, radius, n, quantiles: [.1, .5, .9].map(q => values[Math.floor(q * values.length)]) };
              m.gl = m.gl || g.getError();
            }
            // freezeFrame awaits a decode. Read the backing pixels above
            // in the draw task, before a compositor can clear the buffer.
            if (globalThis.freezeFrame) await globalThis.freezeFrame(g.canvas, g);
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
            return m;
          }, { i, fps, fare: key === 'token' });
          if (observed.gl || observed.lost) throw new Error('WebGL ' + JSON.stringify(observed));
          const path = join(out, name + (i ? '.run' + String(i).padStart(3, '0') : '') + '.png');
          await p.screenshot({ path, timeout: wait });
          if ((values.contacts || values.gear) && !i) {
            // No simulation step inside the comparison. Reuse the same
            // scene for the train, or the same depth buffer for the soles.
            const paired = await p.evaluate(gear => {
              const s = everett.stage, p = s.post, r = s.renderer, gl = r.getContext();
              const detail = gear && everett.set.gear;
              if (gear && !detail) throw Error('No train near this shot');
              const visible = !!detail?.wheels.visible;
              const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
              const pairs = [], stats = [];
              for (const on of [false, true, true, false]) {
                if (gear) detail.wheels.visible = detail.trucks.visible = on && visible;
                else p.soles.enabled = on;
                p.cut();
                const calls = r.info.render.calls, tris = r.info.render.triangles, began = performance.now();
                if (gear) {
                  r.setRenderTarget(p.picture);
                  r.setClearColor(0x04080a, 1); r.clear();
                  r.render(s.scene, s.camera);
                }
                p.develop(s.camera, 0);
                const a = new Uint8Array(w * h * 4);
                gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
                const ms = performance.now() - began;
                if (gl.getError() || gl.isContextLost()) throw Error('Comparison lost its WebGL frame');
                stats.push({ on, calls: r.info.render.calls - calls, triangles: r.info.render.triangles - tris, ms });
                pairs.push(a);
              }
              if (gear) detail.wheels.visible = detail.trucks.visible = visible;
              else p.soles.enabled = true;
              const images = pairs.slice(0, 2).map(data => {
                const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d'), image = new ImageData(w, h);
                for (let y = 0; y < h; y++) image.data.set(data.subarray((h - y - 1) * w * 4, (h - y) * w * 4), y * w * 4);
                ctx.putImageData(image, 0, 0);
                return canvas.toDataURL('image/png').split(',')[1];
              });
              const compare = (a, b) => {
                let darker = 0, brighter = 0, most = 0, minX = w, maxX = 0, minY = h, maxY = 0;
                for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
                  const k = ((h - 1 - y) * w + x) * 4;
                  const diff = a[k] - b[k] + a[k + 1] - b[k + 1] + a[k + 2] - b[k + 2];
                  if (!diff) continue;
                  if (diff > 0) darker++; else brighter++;
                  most = Math.max(Math.abs(diff), most);
                  minX = Math.min(x, minX); maxX = Math.max(x, maxX);
                  minY = Math.min(y, minY); maxY = Math.max(y, maxY);
                }
                return { darker, brighter, most, bounds: [minX, minY, maxX, maxY] };
              };
              return { stats, images, [gear ? 'gear' : 'contact']: compare(pairs[0], pairs[1]), control: compare(pairs[0], pairs[3]), second: compare(pairs[1], pairs[2]) };
            }, !!values.gear);
            const { images, ...stats } = paired;
            for (const [n, image] of images.entries()) writeFileSync(join(out, name + (n ? '.on' : '.off') + '.png'), Buffer.from(image,'base64'));
            observed.pair = stats;
            log('effect', name, JSON.stringify(stats));
          }
          sequence.push(observed);
          writeFileSync(join(out, name + '.json'), JSON.stringify({ version, browser: browser.version(), scene, seed, ...info, fps, sequence, errors }, null, 2) + '\n');
          log('saved', path, observed.triangles, 'triangles', observed.calls, 'calls');
        }
      }
      if (errors.length) throw new Error(errors.slice(0, 6).join('\n'));
    } finally { await ctx.close(); }
  }
} finally { await browser.close(); }
