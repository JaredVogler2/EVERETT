#!/usr/bin/env node
// At Kit's fare, turn and walk from the rail to the street and back. Only
// keyboard input moves the eye unless --tap is supplied. Record the canvas
// for a silent film and keep the native UI in separate stills. --trace
// skips both. With --every 0, --board keeps the boarding stills or
// --apron looks down at the steel between the boards and the yard.
// --back uses the control to walk back, stop, and continue. --launch
// starts at the launch after the ferry has gone. With --board --through
// use --back to take the return control all the way off the deck.
// --carry --every 0 looks at the hand for 26 frames as Kit leaves.
// --works --every 0 walks on to the hangar wall and looks at the
// fire buckets, small door and bench before returning.
// node tools/walk-check.mjs .cache/pier --url http://127.0.0.1:4181/
// ffmpeg -framerate 30 -i .cache/pier/%05d.jpg -pix_fmt yuv420p .cache/pier.mp4
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { JO, TOLLY } from '../src/core/evening.ts';
import { LAND } from '../src/core/places.ts';
import { angle, slow } from './gl.mjs';
import { SCREENS } from './views.mjs';
import { TOOLS } from './frames.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' }, apron: { type: 'boolean' },
  works: { type: 'boolean' }, back: { type: 'boolean' }, launch: { type: 'boolean' }, carry: { type: 'boolean' },
  screen: { type: 'string', default: 'hall' }, tier: { type: 'string', default: 'low' },
  every: { type: 'string', default: '1' }, board: { type: 'boolean' }, through: { type: 'boolean' }, tap: { type: 'boolean' }, trace: { type: 'boolean' },
} });
const every = o.trace ? 0 : Number(o.every);
if ([o.tap, o.board, o.apron, o.back && !o.board].filter(Boolean).length > 1 || (o.through && !o.board) || (o.launch && (!o.back || o.board)) || (o.board && o.back && !o.through)) throw Error('Use --tap, --apron, --back [--launch] or --board [--through [--back]]');
if (!out || !Number.isInteger(every) || every < 0 || !Object.hasOwn(SCREENS, o.screen)) throw Error('Expected folder, screen and interval');
if (o.works && (o.tap || o.apron || o.board || o.launch || o.carry)) throw Error('Use --works [--back]');
if (o.carry && (o.trace || every !== 0 || o.tap || o.apron || o.board || o.launch)) throw Error('Use --carry --every 0 [--back]');
const { w, h, dpr, touch } = SCREENS[o.screen];
const url = new URL(o.url);
url.search = 'seed=1&hand&silent&from=nell&do=bell:' + (o.launch ? 'sail' : 'wait') + '&until=kit/token&tier=' + o.tier;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: angle });
const rows = [], issues = [], stills = [];
let count = 0;
try {
  const p = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: dpr });
  p.setDefaultTimeout(slow || 300000);
  p.on('pageerror', e => issues.push(e.message));
  p.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
  p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) issues.push(r.url()); });
  await p.goto(url.href);
  await p.waitForFunction(() => globalThis.everett?.frame);
  const build = await p.locator('meta[name=everett]').getAttribute('content');
  await p.evaluate(TOOLS);
  await p.evaluate(async () => {
    if (!await looks.settle()) throw Error('No question');
    const e = globalThis.everett, s = e.stage;
    for (let n = 0; n < 2000; n++) {
      e.step(1 / 30, false);
      s.tend();
      if (!e.shop.owing && !s.waiting() && s.dark < .002) {
        if (!e.eye.free) throw Error('Kit cannot walk at ' + e.frame.view.key);
        if (e.frame.view.key !== 'kit/token') throw Error(e.frame.view.key);
        return;
      }
      await new Promise(r => setTimeout(r, 35));
    }
    throw Error('Pier did not settle');
  });
  const digest = () => p.evaluate(() => everett.link.ask({ k: 'digest' }));
  const start = await digest(), held = new Set();
  const keys = async (next = []) => {
    for (const k of held) if (!next.includes(k)) { await p.keyboard.up(k); held.delete(k); }
    for (const k of next) if (!held.has(k)) { await p.keyboard.down(k); held.add(k); }
  };
  async function tick(label, close = false) {
    const shoot = close || (every > 0 && rows.length % every === 0);
    const still = !!label && !o.trace && (every > 0 || o.board || o.apron || o.back || o.carry || o.works);
    const { jpeg, ...row } = await p.evaluate(({ shoot, still, pid, friend }) => {
      const e = globalThis.everett, stage = e.stage, gl = stage.renderer.getContext();
      e.step(1 / 30, shoot || still);
      const { x, y, z } = e.eye.world();
      const head = e.actors.point(pid, 'eyes'), gap = head && Math.hypot(head.x - x, head.z - z);
      const jo = e.actors.point(friend, 'eyes'), toJo = jo && Math.hypot(jo.x - x, jo.z - z);
      const jpeg = shoot ? e.canvas.toDataURL('image/jpeg', .93).split(',')[1] : null;
      return { jpeg, x, y, z, gap, toJo, body: e.eye.body.id, travelling: e.eye.travelling, yaw: e.eye.yaw + e.eye.body.deck.ry, pitch: e.eye.pitch,
        camera: stage.camera.position.toArray(), time: e.time, key: e.frame.view.key, dark: stage.dark,
        width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, gl: shoot || still ? gl.getError() : 0, lost: gl.isContextLost() };
    }, { shoot, still, pid: TOLLY, friend: JO });
    const prev = rows.at(-1);
    if (prev) {
      assert.ok(Math.abs(row.time - prev.time - 1 / 30) < .00001, 'Discontinuous time');
      const moved = Math.hypot(row.x - prev.x, row.z - prev.z);
      assert.ok(moved < .13 && Math.abs(row.y - prev.y) < .32, 'Unexpected step ' + JSON.stringify(row));
      assert.ok(Math.hypot(...row.camera.map((v, i) => v - prev.camera[i])) < .42, 'Camera jump ' + rows.length);
    }
    if (row.key !== 'kit/token' || row.dark > .002 || row.gl || row.lost) throw Error(JSON.stringify(row));
    rows.push({ ...row, keys: [...held], ...(shoot && { image: count }) });
    if (shoot) {
      assert.ok(jpeg && jpeg.length > 1000);
      writeFileSync(join(out, String(count++).padStart(5, '0') + '.jpg'), Buffer.from(jpeg, 'base64'));
    }
    if (still) {
      await p.screenshot({ path: join(out, label + '.png') });
      stills.push([label, rows.length - 1]);
    }
    if (label || rows.length % 120 === 0) console.log(build, rows.length, label ?? '', [row.x, row.y, row.z, row.yaw, row.pitch].map(x => +x.toFixed(3)), count, row.width, row.height);
    return row;
  }
  const home = await tick('fare');
  const atHead = await p.evaluate(pid => everett.actors.cast.get(pid)?.mark === 'pier.tolly', TOLLY);
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  const hold = async n => { await keys(); for (let i = 0; i < n; i++) await tick(); };
  async function face(yaw, pitch) {
    for (let i = 0; i < 80; i++) {
      const row = rows.at(-1), dx = turn(yaw - row.yaw), dy = pitch - row.pitch, next = [];
      if (Math.abs(dx) > .03) next.push(dx > 0 ? 'ArrowLeft' : 'ArrowRight');
      if (Math.abs(dy) > .021) next.push(dy > 0 ? 'ArrowUp' : 'ArrowDown');
      await keys(next);
      if (!next.length) return;
      await tick();
    }
    throw Error('Could not turn ' + JSON.stringify(rows.at(-1)));
  }
  async function walk(x, z, name, quick = true) {
    const bearing = row => Math.atan2(x - row.x, z - row.z);
    const apron = o.apron && (name === 'street' || name === 'back');
    const carry = o.carry && name === 'street';
    await face(bearing(rows.at(-1)), apron ? -.89 : carry ? -.66 : -.08);
    let sample = 0;
    for (let i = 0; i < 650; i++) {
      const row = rows.at(-1), dist = Math.hypot(x - row.x, z - row.z);
      if (dist < .14) {
        await keys();
        await tick(name);
        return;
      }
      const steering = turn(bearing(row) - row.yaw), next = [];
      if (quick && dist > 1) next.push('Shift');
      next.push('w');
      if (Math.abs(steering) > .03) next.push(steering > 0 ? 'ArrowLeft' : 'ArrowRight');
      await keys(next);
      const atPlate = apron && sample < 5 && Math.abs(row.x - LAND.yardPier.x0) < 1.9;
      const close = carry && count < 26 && Math.hypot(row.x - home.x, row.z - home.z) >= 2.87;
      await tick(atPlate ? name + '-plate-' + sample++ : undefined, close);
      if (close && count === 26) await face(bearing(rows.at(-1)), -.08);
      if (i > 24 && Math.hypot(row.x - rows.at(-22).x, row.z - rows.at(-22).z) < .1) {
        throw Error('Stuck towards ' + name + ' at ' + JSON.stringify(row));
      }
    }
    throw Error('Never reached ' + name);
  }
  await hold(20);
  const options = () => p.locator('.handles .pin.on').evaluateAll(nodes => nodes.map(b => b.dataset.id));
  const before = await options();
  if (o.tap) {
    // Find the point beneath the player's thumb by projection, then
    // use a real touchscreen or mouse press. The app must do the walk.
    for (const [x, z] of [[home.x - 3.1, -.65], [home.x - 6.4, -.65]]) {
      const last = rows.at(-1);
      let target;
      // Look down a bit more or less if the label for the bird is over
      // the board. Press only visible ground outside the tap allowance.
      for (const pitch of [-.49, -.27, -.68, -.11, -.87]) {
        await face(Math.atan2(x - last.x, z - last.z), pitch);
        await hold(16);
        target = await p.evaluate(([x, y, z]) => {
          const e = globalThis.everett, a = e.eye.at.clone().set(x, y, z).project(e.stage.camera);
          const r = e.canvas.getBoundingClientRect();
          const px = Math.round(r.left + (a.x + 1) * r.width / 2);
          const py = Math.round(r.top + (1 - a.y) * r.height / 2);
          for (const b of e.handles.root.querySelectorAll('button')) {
            const { left, right, top, bottom } = b.getBoundingClientRect();
            if (px > left - 30 && px < right + 30 && py > top - 30 && py < bottom + 30) return null;
          }
          return document.elementFromPoint(px, py) === e.canvas ? [px, py] : null;
        }, [x, home.y, z]);
        if (target) break;
      }
      assert.ok(target, 'Could not see the boards for the buttons');
      if (touch) await p.touchscreen.tap(...target);
      else await p.mouse.click(...target);
      assert.ok(await p.evaluate(() => everett.eye.travelling), 'The press should start a walk');
      for (let n = 0; n < 110; n++) if (!(await tick()).travelling) break;
      const stop = rows.at(-1);
      assert.equal(stop.travelling, false, 'The walk should stop on its own');
      const miss = Math.hypot(stop.x - x, stop.z - z);
      console.log(touch ? 'Tap' : 'Click', target, 'miss', miss, 'm');
      assert.ok(miss < .38 && Math.abs(stop.y - home.y) < .01);
    }
    await walk(home.x - .86, -.22, 'back');
  } else if (o.board) {
    const study = async (name, yaw, pitch) => {
      await face(yaw, pitch);
      await hold(10);
      for (let n = 0; n < 3; n++) await tick(name + n);
    };
    await study('hinge', .32, -.66);
    await walk(atHead ? -200.94 : -200.66, atHead ? 2.1 : 2.22, 'step', false);
    await study('ramp', 0, -.79);
    if (o.through) {
      // The early build lets us walk through the collector. Once he
      // meets the passenger ashore, there is a clear route to his left.
      // 4.58 minus the stopping allowance is still on the landing
      // shoe. Take a complete stride past the overlap before checking.
      await walk(-200.66, 5.18, 'deck', false);
      if (atHead) {
        assert.equal(rows.at(-1).body, 'ferry');
        assert.ok(Math.min(...rows.map(r => r.gap)) > .40, 'Crossed through the collector');
      }
    } else {
      const yaw = atHead ? await p.evaluate(pid => {
        const eye = everett.eye.world(), seller = everett.actors.point(pid, 'eyes');
        return Math.atan2(seller.x - eye.x, seller.z - eye.z);
      }, TOLLY) : 0;
      await face(yaw, -.10);
      await keys(['w']);
      for (let n = 0; n < 60; n++) await tick();
      await keys();
      const stop = await tick('deck');
      const near = Math.min(...rows.map(r => r.gap));
      console.log('Nearest to Tolly', near, 'm');
      assert.ok(atHead ? stop.z < 2.6 : stop.z > 3.44 && stop.z < 4.28, 'Did not stop at Tolly ' + stop.z);
      assert.ok(near >= .40 && near <= .62, 'Tolly clearance ' + near);
    }
    if (atHead && !o.through) {
      await study('across', .19, -.5);
    } else {
      await study('across', Math.PI, -.88);
      if (!o.back) {
        await walk(atHead ? -200.94 : -200.66, 2.22, 'off', false);
        if (atHead) assert.equal(rows.at(-1).body, home.body);
      }
    }
  } else {
    await walk(home.x - .86, -.22, 'rail', false);
    await walk(LAND.gate - 4, 0, 'street');
    if (o.works) {
      const wall = LAND.hangar.x1;
      // A walker can see both ends of the pail rail from here.
      await walk(wall + 5.2, .62, 'works');
      await face(-Math.PI / 2, -.085);
      await keys(['w']);
      for (let n = 0; n < 5; n++) await tick('sand-' + n);
      await keys();
      for (const [place, z, pitch] of [['door', 5.1, -.065], ['bench', -3.6, -.29]]) {
        await walk(wall + 3.7, z, place + '-side');
        await face(-Math.PI / 2, pitch);
        await hold(18);
        await tick(place);
      }
      await walk(LAND.gate - 4, 0, 'gate');
    }
    await hold(15);
    if (!o.back) {
      await face(Math.PI / 2, -.06);
      await hold(8);
      await walk(home.x - .86, -.22, 'back');
    }
  }
  if (o.back) {
    let started = false;
    const press = async id => {
      assert.deepEqual(await options(), [id]);
      const pin = p.locator('.handles .pin.on');
      const rect = await pin.boundingBox();
      assert.ok(rect && rect.width >= 44 && rect.height >= 44 && rect.y >= 0 && rect.y + rect.height <= h);
      if (touch) await pin.tap({ timeout: 30000 });
      else {
        if (!started) {
          for (let i = 0; i < 8 && !await pin.evaluate(b => b === document.activeElement); i++) await p.keyboard.press('Tab');
          started = true;
        }
        assert.ok(await pin.evaluate(b => b === document.activeElement), 'Keyboard focus missed ' + id);
        await p.keyboard.press('Enter');
      }
    };
    if (!o.board) {
      await press('back-to-jo');
      for (let i = 0; i < 40; i++) assert.ok((await tick(i === 39 ? 'walking' : undefined)).travelling);
      await press('stop-walking');
      const paused = await tick();
      assert.ok(!paused.travelling);
      await hold(20);
      assert.equal(rows.at(-1).x, paused.x);
      assert.equal(rows.at(-1).z, paused.z);
      assert.equal(await digest(), start);
    }
    await press('back-to-jo');
    for (let i = 0; i < 1200; i++) if (!(await tick()).travelling) break;
    const end = rows.at(-1);
    assert.ok(!end.travelling && Math.hypot(home.x - end.x, home.z - end.z) < .26, 'Return stopped at ' + JSON.stringify(end));
    await hold(24);
    assert.deepEqual(await options(), before);
    if (!touch) assert.ok(await p.locator('.handles .pin.on').first().evaluate(b => b === document.activeElement), 'Focus left the question');
    assert.ok(before.includes('give') && before.includes('keep'));
    const jo = rows.filter(r => r.toJo !== null && r.toJo !== undefined);
    assert.ok(jo.length && Math.min(...jo.map(r => r.toJo)) > .40, 'Walk back crossed Jo');
    if (o.board) assert.ok(Math.min(...rows.map(r => r.gap)) > .40, 'Walk back crossed the collector');
  } else await walk(home.x, home.z, 'return', false);
  await face(home.yaw, home.pitch);
  await hold(15);
  const last = await tick('fare-again');
  assert.ok(Math.hypot(last.x - home.x, last.z - home.z) < (o.back ? .26 : .15));
  assert.equal(last.body, home.body);
  assert.equal(await digest(), start);
  assert.deepEqual(issues, []);
  const meta = { build, atHead, tap: !!o.tap, board: !!o.board, through: !!o.through, apron: !!o.apron, back: !!o.back, carry: !!o.carry, works: !!o.works, browser: browser.version(), q: url.search, w, h, dpr, start, every, count, stills, issues, rows };
  writeFileSync(join(out, 'walk.json'), JSON.stringify(meta));
  if (!o.board && !o.tap) {
    if (o.carry) assert.equal(count, 26);
    if (o.works && !o.trace) assert.equal(stills.filter(([s]) => s.startsWith('sand-')).length, 5);
    if (o.apron && !o.trace) assert.equal(stills.filter(([s]) => s.includes('-plate-')).length, 10);
    const changes = rows.flatMap((q, i) => i && Math.abs(q.x - LAND.yardPier.x0) < .85 ? [Math.abs(q.y - rows[i - 1].y)] : []);
    assert.ok(changes.length > 20 && Math.max(...changes) < .032, 'Step at the apron ' + Math.max(...changes));
  }
  console.log('Back at the fare', start, rows.length, 'steps', count, 'film frames', stills.length, 'stills');
} finally {
  await browser.close();
}
