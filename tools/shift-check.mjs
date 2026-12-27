#!/usr/bin/env node
// Run the shift twice through the actual desk worker and compare the visible costs.
// node tools/shift-check.mjs .cache/shift --url http://127.0.0.1:4181/ --screen phone,desk --run 3 --webkit
import { chromium, webkit } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { straight } from '../test/histories.ts';
import { THREE_PM, planned } from '../src/content/hangar.ts';
import { angle, slow } from './gl.mjs';
import { TOOLS } from './frames.mjs';
import { SCREENS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  screen: { type: 'string', default: 'phone,desk' }, tier: { type: 'string', default: 'low' },
  webkit: { type: 'boolean' }, run: { type: 'string', default: '3' },
} });
if (!out || !Number.isInteger(+o.run) || +o.run < 1) throw Error('Expected output directory and a positive frame count');
const url = new URL(o.url), timeout = slow || 300000, start = Date.now(), seed = 3;
const log = (...a) => console.log(((Date.now() - start) / 1000).toFixed(1), ...a);
const g = straight(['wait', 'give', 'leave', 'workshop', 'show', 'stay'], seed);
const answers = g.log.map(x => x.a).join(','), plan = planned(g.world);
const when = { island: THREE_PM + plan.freightAt, yellow: THREE_PM + plan.showAt };
mkdirSync(out, { recursive: true });
const browser = o.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: angle });
try {
  for (const screen of o.screen.split(',')) {
    const { w, h, dpr, touch } = SCREENS[screen];
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: !!touch, isMobile: !!touch });
    const p = await c.newPage(), errors = [];
    const issue = e => { log('error', e); errors.push(e); };
    p.on('pageerror', e => issue(e.message));
    p.on('console', m => { if (m.type() === 'error') issue(m.text().slice(0, 240)); else if (m.text().startsWith('waiting for')) log(m.text()); });
    p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) issue('nonlocal ' + r.url()); });
    p.setDefaultTimeout(timeout);
    try {
      const q = new URLSearchParams({ seed, do: answers, silent: '', hand: '', tier: o.tier });
      log('opening', screen, q.toString());
      await p.goto(url.href + '?' + q);
      await p.waitForFunction(() => globalThis.everett?.frame);
      await p.evaluate(TOOLS);
      if (o.webkit) await p.evaluate(installProof);
      const version = await p.locator('meta[name=everett]').getAttribute('content');
      const report = { version, browser: (o.webkit ? 'WebKit ' : 'Chromium ') + browser.version(), screen, w, h, dpr, seed, answers, tier: o.tier, when, turns: [], frames: [], errors };
      const record = () => writeFileSync(join(out, screen + '.json'), JSON.stringify(report, null, 2) + '\n');
      const ready = await p.evaluate(async () => {
        const e = globalThis.everett;
        if (!await globalThis.looks.settle()) throw Error('Could not finish shift');
        const key = e.frame.view.key;
        void e.sit(null, { at: 'child' });
        return { key, tier: e.stage.tier };
      });
      if (ready.key !== g.view.key || ready.tier !== o.tier) throw Error('Unexpected start ' + JSON.stringify(ready));
      const advance = async id => {
        if (id) {
          const b = p.locator('.pin[data-id="' + id + '"]');
          const limit = { timeout: 15000 };
          if (touch) await b.tap(limit); else await b.click(limit);
        }
        const v = await p.evaluate(async ({ timeout, key }) => {
          const e = globalThis.everett, s = e.stage, start = performance.now();
          let quiet = 0, next = 15000;
          while (quiet < 24 && performance.now() - start < timeout) {
            e.step(1 / 30, false); s.tend(1 / 30);
            const wait = e.busy || e.performer.playing || !e.handles.count || s.waiting() || s.dark > .002 || e.shop.owing || e.frame.view.key === key;
            if (wait) quiet = 0; else quiet++;
            if (performance.now() - start > next) {
              console.log('waiting for', e.frame.view.key, 'busy', e.busy, 'playing', e.performer.playing, 'handles', e.handles.count, 'stage', s.waiting(), 'dark', s.dark, 'shop', e.shop.owing);
              next += 30000;
            }
            if (!e.busy && e.frame.view.key === key && performance.now() - start > 20000) throw Error('Did not leave ' + key);
            await new Promise(res => setTimeout(res, e.shop.owing ? 30 : 4));
          }
          const v = e.frame.view, a = v.pair;
          if (quiet !== 24 || !!a !== e.seam.on) throw Error('Unfinished view at ' + v.key);
          e.step(.001, true);
          return { key: v.key, mark: v.stage.you.mark, acts: v.acts.filter(a => !a.off).map(a => a.id),
            kind: a?.k, t: a?.t, was: a?.was, now: a?.now, left: v.stage.sets, right: a?.stage.sets };
        }, { timeout: Math.min(timeout, 150000), key: report.turns.at(-1)?.key ?? ready.key });
        report.turns.push({ id, ...v }); record();
        log(screen, id, v.key, v.mark, v.kind, v.t);
        return v;
      };
      await advance(null);
      const dial = p.locator('.seam-dial');
      for (const name of ['coat', 'fair', 'island', 'yellow']) {
        const v = await advance(name === 'coat' ? 'find' : 'on'), plane = name in when;
        if (!v.kind) throw Error('Missing comparison ' + name);
        for (const [phase, key, target] of [['both', null, 50], ['was', 'End', 100], ['other', 'Home', 0]]) {
          if (key) { await dial.press(key); await p.waitForTimeout(350); }
          if (Number(await dial.inputValue()) !== target) throw Error('Failed to show ' + phase);
          for (let i = 0; i < (plane && phase === 'both' ? +o.run : 1); i++) {
            const data = await p.evaluate(async ({ name }) => {
              const e = globalThis.everett, s = e.stage, cam = s.camera;
              e.step(1 / 30, true);
              const gl = s.renderer.getContext(), info = s.renderer.info.render;
              if (globalThis.freezeFrame) await globalThis.freezeFrame(gl.canvas, gl);
              const was = document.querySelector('.seam-was'), pix = was.getContext('2d').getImageData(0, 0, was.width, was.height).data;
              let light = 0;
              for (let i = 0; i < pix.length; i += 64) light += pix[i] + pix[i + 1] + pix[i + 2];
              const box = el => { const {x, y, width, height} = el.getBoundingClientRect(); return {x, y, width, height}; };
              const labels = [...document.querySelectorAll('.seam-say')];
              const flip = box(document.querySelector('.seam-flip')), dial = box(document.querySelector('.seam-dial'));
              const hold = name === 'island' ? 'bay2.hold' : name === 'yellow' ? 'bay1.hold' : '';
              let sleeve;
              if (hold && e.set.has(hold)) {
                const v = e.set.where(hold).at.clone().project(cam);
                sleeve = [(v.x + 1) * innerWidth / 2, (1 - v.y) * innerHeight / 2, v.z];
              }
              const data = { flip, dial, sleeve, cards: labels.map(el => ({...box(el), opacity: +getComputedStyle(el).opacity})), held: (light * 64 / (3 * pix.length)), eye: cam.position.toArray(), rotation: cam.quaternion.toArray(), fov: cam.fov,
                t: e.performer.t, time: e.time, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], gl: gl.getError(), lost: gl.isContextLost(),
                triangles: info.triangles, calls: info.calls, labels: [...document.querySelectorAll('.seam-say')].map(x => x.innerText) };
              await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
              return data;
            }, { name });
            const file = [screen, name, phase, ...(i ? [i] : []), 'png'].join('.');
            await p.screenshot({ path: join(out, file) });
            report.frames.push({ file, ...data }); record();
            log('saved', file, data.triangles, Math.round(data.held));
            if (data.cards.length !== 2 || data.cards.some(card => card.opacity < 1 || card.y < 0 || card.y + card.height > h + 1)) issue('Unreadable caption ' + file);
            if (data.flip.height < 44 || data.flip.width < 44 || data.flip.x < -1 || data.flip.x + data.flip.width > w + 1 || data.dial.height < 44) issue('Control out of reach ' + file);
            if (plane && (!data.sleeve || data.sleeve[2] > 1 || data.sleeve[0] < 0 || data.sleeve[0] >= w || data.sleeve[1] <= data.flip.y + data.flip.height || data.sleeve[1] >= data.cards[1].y)) issue('Unseen hold ' + file);
            if (data.gl || data.lost || data.t !== v.t || data.held < 3 || data.held > 251) throw Error('Frame did not hold ' + file);
          }
        }
        if (plane) {
          const k = 'craft.' + name;
          if (v.kind !== 'loss' || v.t !== when[name] || v.mark !== 'from.' + name || v.left[k]?.done !== true || v.right[k]?.done !== false) {
            issue('Wrong view or sign-off for ' + name + ' at ' + v.t);
          }
        }
      }
      const end = await advance('on');
      if (!end.acts.includes('not.showReady') || !end.acts.includes('not.freightReady')) issue('One or both vetoes missing');
      record();
      if (errors.length) throw Error(errors.join('\n'));
    } catch (e) {
      await p.screenshot({ path: join(out, screen + '.failed.png') }).catch(() => {});
      throw e;
    } finally { await c.close(); }
  }
} finally { await browser.close(); }
