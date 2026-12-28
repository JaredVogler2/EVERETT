#!/usr/bin/env node
// At the bell, play one stroke. Follow the same call from Nell's command
// through to the cue at Kit's ear. Pictures use a stepped clock, the grip
// uses the real input clock. Run separately from the live startup test.
// node tools/bell-check.mjs .cache/bell --url http://127.0.0.1:4181/ [--webkit]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { JO, TOLLY } from '../src/core/evening.ts';
import { KNOCK } from '../src/core/rhythm.ts';
import { angle, slow } from './gl.mjs';
import { SCREENS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' }, webkit: { type: 'boolean' },
  screen: { type: 'string', default: 'phone,desk' }, tier: { type: 'string', default: 'medium' },
  run: { type: 'string', default: '3' }, bird: { type: 'boolean' },
} });
const run = Number(o.run), screens = o.screen.split(',');
if (!out || !Number.isInteger(run) || run < 1 || screens.some(s => !Object.hasOwn(SCREENS, s))) {
  throw Error('Expected a folder, a list of screens and a positive frame count');
}
mkdirSync(out, { recursive: true });

async function settle(at) {
  const e = globalThis.everett, s = e.stage;
  for (let i = 0, still = 0; i < 6000; i++) {
    e.step(1 / 30, false);
    s.tend();
    const waiting = e.shop.owing || s.waiting();
    if (e.busy || e.performer.playing || e.held || e.frame.view.key !== at || !e.handles.count || waiting || s.dark > .002) still = 0;
    else if (++still === 24) {
      s.post.cut();
      e.step(.001, true);
      return;
    }
    await new Promise(r => setTimeout(r, waiting ? 35 : 4));
  }
  throw Error('Waiting for ' + at + ' at ' + e.frame.view.key);
}

async function observe(pid) {
  const e = globalThis.everett, s = e.stage, gl = s.renderer.getContext();
  e.step(1 / 30, true);
  const token = e.things.point('token')?.project(s.camera);
  const eyes = pid && e.actors.point(pid, 'eyes')?.clone().project(s.camera);
  const offer = pid && e.actors.cast.get(pid)?.fig.offeredHand;
  const palm = offer && e.actors.point(pid, offer === 'L' ? 'handL' : 'handR')?.clone().project(s.camera);
  const obscured = p => p && document.elementsFromPoint((p.x + 1) * innerWidth / 2, (1 - p.y) * innerHeight / 2)
    .find(el => el.closest('.pin'))?.closest('.pin').dataset.id;
  const covered = obscured(token);
  const row = {
    eyes: eyes?.toArray(), occluded: obscured(eyes), palm: palm?.toArray(), blocked: obscured(palm),
    hand: e.things.mine.R, near: e.hands.arm('R').carry?.near, token: token?.toArray(), covered,
    time: e.time, minute: e.performer.t, key: e.frame.view.key, mark: e.performer.lastMark,
    camera: s.camera.position.toArray(), rotation: s.camera.rotation.toArray(), fov: s.camera.fov,
    dark: s.dark, gl: gl.getError(), lost: gl.isContextLost(),
    labels: e.handles.pins.map(({ act, mode }) => [act.id, mode]),
  };
  if (globalThis.freezeFrame) await globalThis.freezeFrame(e.canvas, gl);
  return row;
}

const browser = o.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: angle });
const url = new URL(o.url);
url.search = 'hand&silent&seed=1&until=nell/ring&do=bell:wait&tier=' + o.tier;
const worlds = new Set();
try {
  for (const size of screens) {
    const { w, h, dpr, touch } = SCREENS[size], frames = [], issues = [], requests = new Set(), presses = [];
    const p = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: dpr });
    p.setDefaultTimeout(slow || 300000);
    p.on('pageerror', e => issues.push(e.message));
    p.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
    p.on('requestfailed', r => issues.push(r.url() + ' ' + r.failure()?.errorText));
    p.on('response', r => { if (r.status() >= 400) issues.push(r.url() + ' ' + r.status()); });
    p.on('request', r => {
      if (!/^(https?|wss?):/.test(r.url())) return;
      if (new URL(r.url()).origin !== url.origin) issues.push(r.url());
      requests.add(r.url());
    });
    async function press(control) {
      const id = await control.getAttribute('data-id');
      if (touch) await control.tap();
      else {
        for (let i = 0; i < 18 && !await control.evaluate(b => b === document.activeElement); i++) await p.keyboard.press('Tab');
        assert.ok(await control.evaluate(b => b === document.activeElement), 'Tab could not reach ' + id);
        await p.keyboard.press('Enter');
      }
      presses.push(id);
    }
    const take = async (name, key) => {
      const at = frames.length;
      for (let i = 0; i < run; i++) {
        const file = [size, name, i, 'png'].join('.'), row = await p.evaluate(observe, name === 'kit' ? TOLLY : name === 'lower' || name === 'bird' ? JO : undefined);
        if (row.key !== key || row.dark > .002 || row.lost || row.gl || i && Math.abs(row.time - frames[at].time - i / 30) > .0001) {
          issues.push(file + ' wrong question, dark, lost or stalled');
        }
        if (name === 'run' && (row.hand === 'token' || row.token)) issues.push(file + ' fare before the pier');
        if (/^kit\/token/.test(key) && (row.hand !== 'token' || !row.token || row.token.some(n => Math.abs(n) > 1) || row.covered)) {
          issues.push(file + ' missing, outside view or behind ' + row.covered);
        }
        if (/^kit\/token/.test(key) && (!row.eyes || row.eyes.some(n => Math.abs(n) > 1) || row.occluded)) {
          issues.push(file + ' eyes outside view or behind ' + row.occluded);
        }
        if (name === 'kit' && (!row.palm || row.palm.some(n => Math.abs(n) > 1) || row.blocked)) {
          issues.push(file + ' open palm outside view or behind ' + row.blocked);
        }
        if (name === 'lower' && row.near !== false) issues.push(file + ' hand still raised');
        await p.screenshot({ path: join(out, file) });
        frames.push({ file, ...row });
        console.log(file, row.key, row.mark, row.time.toFixed(3));
      }
    };
    const start = Date.now();
    await p.goto(url.href);
    await p.waitForFunction(() => globalThis.everett?.frame);
    const opened = Date.now() - start;
    if (o.webkit) await p.evaluate(installProof);
    const build = await p.locator('meta[name=everett]').getAttribute('content');
    await p.evaluate(settle, 'nell/ring');
    const ready = Date.now() - start;
    console.log(size, build, browser.version(), 'ready for the cord after', ready, 'ms');
    await p.evaluate(() => {
      const e = globalThis.everett, sound = e.sound, rhythm = sound.rhythm.bind(sound);
      globalThis.calls = [];
      sound.rhythm = (cue, times, options) => {
        if (cue === 'bell') globalThis.calls.push({ who: e.performer.you, times: [...times], gain: options?.gain });
        return rhythm(cue, times, options);
      };
    });
    const pull = p.locator('.grip.on .grip-yes');
    for (let i = 0; i < 3 && !await pull.count(); i++) {
      await press(p.locator('.pin[data-id=ring]'));
      await p.evaluate(() => { for (let k = 0; k < 60; k++) everett.step(1 / 30, false); });
    }
    assert.equal(await pull.count(), 1);
    await take('nell', 'nell/ring');
    await press(pull);
    await p.evaluate(settle, 'kit/run');
    await take('run', 'kit/run');
    async function choose(id, from) {
      for (let i = 0; i < 3; i++) {
        await press(p.locator('.pin[data-id=' + id + ']'));
        const moved = await p.evaluate(async key => {
          const e = everett;
          for (let i = 0; i < 80; i++) {
            if (e.busy || e.performer.playing || e.frame.view.key !== key) return true;
            e.step(1 / 30, false);
            await new Promise(r => setTimeout(r, 2));
          }
          return false;
        }, from);
        if (moved) return;
      }
      throw Error('Did not leave ' + from + ' by ' + id);
    }
    await choose('run', 'kit/run');
    await p.evaluate(settle, 'kit/token');
    await take('kit', 'kit/token');
    const evidence = await p.evaluate(async () => {
      const e = globalThis.everett, { doc } = await e.link.ask({ k: 'save' });
      const log = doc.branches.find(b => b.id === doc.here).log;
      return {
        ring: log.find(c => c.k === 'nell/ring'), calls: globalThis.calls,
        hearing: e.captions.history.filter(h => h.kind === 'hear' && h.text.includes('bell')).map(h => h.text),
        kit: e.frame.view.who, digest: await e.link.ask({ k: 'digest' }),
      };
    });
    if (o.bird) {
      await choose('heron', 'kit/token');
      await p.evaluate(settle, 'kit/token#1');
      await take('bird', 'kit/token#1');
      await p.evaluate(async () => {
        for (let i = 0; i < 180; i++) {
          everett.step(1 / 30, false);
          await Promise.resolve();
        }
      });
      await take('lower', 'kit/token#1');
    }
    const note = { build, browser: browser.version(), q: url.search, w, h, dpr, opened, ready, presses, requests: requests.size, ...evidence, frames, issues };
    writeFileSync(join(out, size + '.json'), JSON.stringify(note, null, 2));
    console.log(size, presses, requests.size, JSON.stringify(evidence), issues);
    await p.close();
    assert.deepEqual(issues, []);
    assert.equal(evidence.ring.a, 'ring');
    assert.deepEqual(evidence.ring.p.beats, KNOCK);
    assert.ok(evidence.hearing.some(t => t.includes('over your head')));
    assert.deepEqual(evidence.calls.filter(c => c.who === evidence.kit).map(c => c.times), [KNOCK.map(b => b / 100)]);
    worlds.add(evidence.digest);
  }
} finally { await browser.close(); }
assert.equal(worlds.size, 1, 'Different worlds after the same bell and run');
