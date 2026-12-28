#!/usr/bin/env node
// Walk a month in Emeline's boots or arrange a ride for Dell. Use the
// visible choices including both taps of each commitment.
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
import { at, DAY } from '../src/core/clock.ts';
import { DELL } from '../src/core/evening.ts';
import { HOUSES } from '../src/core/bargain/pump.ts';
import { ringDrummer } from '../src/content/march.ts';
import { MARCH } from '../src/content/afternoons/strainer.ts';
import { SCREENS } from './views.mjs';
import { TOOLS } from './frames.mjs';
import { angle, slow } from './gl.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' },
  webkit: { type: 'boolean' }, screen: { type: 'string', default: 'phone,desk' },
  tier: { type: 'string', default: 'medium' }, seed: { type: 'string', default: '1' },
  answers: { type: 'string', default: 'trust,pay,skip,skip,across' },
  shots: { type: 'string' }, skiff: { type: 'boolean' },
  run: { type: 'string', default: '1' },
} });
const run = Number(o.run), folder = out, base = new URL(o.url);
const ids = o.skiff ? ['call'] : o.answers.split(',');
const shots = new Set((o.shots ?? (o.skiff ? 'cover,going,return' :
  'dial,tin,work,week1,week2,again,week3,week4,border,july')).split(','));
const keys = ['dial', 'tin', 'monday', 'monday#1', 'border'], names = ['dial','tin','work','again','border'];
if (!folder || !Number.isInteger(run) || run < 1 || !o.skiff && ids.length !== 5) throw Error('Expected folder, a complete route and a positive run');
mkdirSync(folder, { recursive: true });
const browser = o.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({ args: angle });

async function town(screen) {
  const { w, h, dpr, touch } = SCREENS[screen], frames = [], presses = [], errors = [];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: !!touch, hasTouch: !!touch });
  const page = await ctx.newPage();
  const limit = slow || 300000;
  page.setDefaultTimeout(limit);
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== base.origin) errors.push(r.url()); });
  const from = o.skiff ? 'from=gus1&until=cover&do=ride:promise,hands:dell,late:n' + DELL : 'from=strainer&until=strainer/dial';
  const q = from + '&seed=' + o.seed + '&hand&silent&tier=' + o.tier;
  await page.goto(base.href + '?' + q);
  await page.waitForFunction(() => globalThis.everett?.frame);
  const version = await page.locator('meta[name=everett]').getAttribute('content');
  await page.evaluate(TOOLS);
  if (o.webkit) await page.evaluate(installProof);

  async function shot(name) {
    if (!shots.has(name)) return;
    // Run uploads and allow a millisecond for the scene to pick them
    // up, as in lives.mjs. Keep this outside each consecutive take.
    await page.evaluate(async () => {
      const e = globalThis.everett, s = e.stage, start = performance.now();
      while (s.waiting() || e.shop.owing) {
        if (performance.now()-start > 150000) throw Error('Scenery never settled ' + JSON.stringify({
          minute:e.performer.t, shop:e.shop.owing, matter:s.matter.waiting, bounce:s.bounce.settling,
          woods:s.woods.waiting, clouds:s.clouds.waiting, brewing:s.brewing,
        }));
        e.step(.001, false);
        s.tend();
        await new Promise(r => setTimeout(r, 35));
      }
      s.post.cut(); e.step(.001, true);
    });
    const start = frames.length;
    for (let i = 0; i < run; ++i) {
      const file = [screen,name,i,'png'].join('.');
      const targets = name.startsWith('read') ? ['dial'] : name.startsWith('week') ? ['bucket'] :
        name === 'work' || name === 'again' ? ['starts', 'sieve'] : name === 'july' ? ['stripe'] : [];
      const row = await page.evaluate(async ({targets, dell, walt}) => {
        const e = globalThis.everett, s = e.stage, c = s.camera;
        e.step(1 / 30, true);
        const gl = s.renderer.getContext(), labels = e.handles.pins.map(({el,act,mode}) => {
          const {x,y,width:w,height:h} = el.getBoundingClientRect();
          return {id:act.id, mode, x,y,w,h};
        });
        const inView = Object.fromEntries(targets.map(id => [id, e.performer.point('pump.' + id).project(c).toArray()]));
        if (walt) inView.walt = e.actors.point(walt, 'eyes')?.clone().project(c).toArray() ?? [];
        const actor = e.actors.cast.get(dell);
        const eyes = actor && e.actors.point(dell, 'eyes')?.clone().project(c).toArray();
        const info = { time: e.time, minute: e.performer.t, key: e.frame.view.key, at: c.position.toArray(), inView,
          dell: actor && { mark: actor.mark, at: actor.fig.root.position.toArray(), walking: actor.fig.walking, eyes },
          fov: c.fov, rotation: c.rotation.toArray(), mark: e.performer.lastMark, dark: s.dark, labels,
          gl: gl.getError(), lost: gl.isContextLost(), calls: s.renderer.info.render.calls, triangles: s.renderer.info.render.triangles };
        if (globalThis.freezeFrame) await globalThis.freezeFrame(e.canvas, gl);
        return info;
      }, {targets, dell: DELL, walt: ['dial','tin','border'].includes(name) ? HOUSES[1].pid : 0});
      if (row.lost || row.gl || row.dark > .02 || (i && Math.abs(row.time - frames[start].time - i / 30) > .0001)) errors.push(file + ' stalled, dark or lost');
      if (o.skiff && ['cover','going','top','return'].includes(name)) {
        const [x,y,z] = row.dell?.eyes ?? [];
        if (!(Math.abs(x) < .86 && Math.abs(y) < .84 && Math.abs(z) < 1)) errors.push(file + ' lost Dell at ' + [x,y,z]);
      }
      for (const [id, [x,y,z]] of Object.entries(row.inView)) {
        if (!(Math.abs(x) < (id === 'dial' ? .47 : .88) && Math.abs(y) < .84 && Math.abs(z) < 1)) errors.push(file + ' cropped ' + id);
      }
      await page.screenshot({ path: join(out,file) });
      frames.push({ file,...row }); console.log(version,file,row.mark,row.minute.toFixed(2),row.dark);
    }
  }
  async function prompt() {
    return page.evaluate(async () => {
      const e = globalThis.everett;
      if (!await looks.settle()) throw Error('No prompt at ' + e.frame.view.key);
      if (!await looks.pass(12, 30, () => e.stage.dark < .002)) throw Error('Curtain stayed down at ' + e.frame.view.key);
      return e.frame.view.key;
    });
  }
  async function glimpse(name, t) {
    const seen = await page.evaluate(async t => {
      const e = globalThis.everett;
      await looks.pass(90, 30, () => e.performer.t >= t && e.stage.dark < .002 || e.performer.t >= t+1);
      return [e.performer.t, e.stage.dark, e.performer.lastMark];
    }, t);
    if (seen[0] < t || seen[0] >= t+1 || seen[1] > .02) throw Error('Missed ' + name + ' at ' + t + ' saw ' + JSON.stringify(seen));
    await page.evaluate(() => looks.pass(.5));
    await shot(name);
    if (shots.has(name)) assert.ok(frames.at(-1).minute >= t && frames.at(-1).minute < t+1, name);
  }
  async function press(id) {
    const control = page.locator('button[data-id="' + id + '"]:visible').first();
    await control.scrollIntoViewIfNeeded();
    const b = await control.boundingBox();
    assert.ok(b && b.width >= 44 && b.height >= 44, id + ' ' + JSON.stringify(b));
    presses.push({id,...b});
    if (touch) await control.tap(); else await control.click();
  }
  async function read(n, t) {
    const name = 'read' + n;
    if (!shots.has(name)) return;
    const arrived = await page.evaluate(async t => {
      const e = globalThis.everett, here = e.set.where('pump.read').at;
      const close = () => e.eye.world().distanceTo(here) < .04 && !e.eye.travelling && e.stage.dark < .002;
      await looks.pass(20, 30, () => close() || e.performer.t >= t+1);
      return close() && e.performer.t < t+1;
    }, t);
    assert.ok(arrived, 'No close view of the clock on Sunday ' + n);
    await page.evaluate(() => looks.pass(1.48));
    await shot(name);
    assert.ok(frames.at(-1).minute < t+1, name);
  }
  async function choose(id) {
    for (let attempt = 0; attempt < 3; ++attempt) {
      await press(id);
      await page.evaluate(() => looks.pass(1.25));
      if (await page.locator('button.grip-yes:visible').count()) break;
    }
    await press(id + '!');
  }
  async function phone() {
    assert.equal(await prompt(), 'gus2/cover');
    await shot('cover');
    await choose('call');
    const path = [];
    for (const [name, mark, walking] of [['going','office.stairs',true], ['top','office.stairs',false], ['return','floor.stores',false]]) {
      const leg = await page.evaluate(async ({dell,mark,walking}) => {
        const e = globalThis.everett, steps = [], end = e.set.where(mark).at;
        const reached = await looks.pass(75, 30, () => {
          const a = e.actors.cast.get(dell);
          if (!a) return false;
          const pos = a.body.world(a.fig.root.position.toArray());
          const eyes = e.actors.point(dell,'eyes')?.clone().project(e.stage.camera);
          steps.push([e.time,...pos.toArray(),e.eye.yaw,eyes?.x,eyes?.y]);
          return a.mark === mark && (walking ? a.fig.walking && pos.distanceTo(e.set.where('floor.stores').at) > .7 :
            !a.fig.walking && pos.distanceTo(end) < .3);
        });
        return { reached, steps, end: end.toArray() };
      }, {dell:DELL, mark, walking});
      path.push(...leg.steps);
      assert.ok(leg.reached, 'Missed ' + mark + ' at ' + leg.end + ', last seen at ' + leg.steps.at(-1));
      if (name === 'return') await page.evaluate(() => looks.pass(.8));
      await shot(name);
    }
    writeFileSync(join(out,screen+'.walk.json'), JSON.stringify(path)+'\n');
    const answer = ringDrummer(Number(o.seed), 600) === 'out' ? 'first' : 'round';
    assert.equal(await prompt(), 'gus2/' + answer);
    await shot(answer);
    assert.deepEqual(errors, []);
    console.log(screen,'after the call',answer,presses.length,'presses');
  }
  try {
    if (o.skiff) return await phone();
    for (const [i,id] of ids.entries()) {
      const key = await prompt();
      assert.equal(key,'strainer/' + keys[i]); await shot(names[i]);
      await choose(id);
      if (i === 2 || i === 3) {
        for (const n of [2*i-4,2*i-3]) {
          const t = MARCH + (n*7+6) * DAY + 600;
          await glimpse('week' + (n+1), t);
          await read(n+1, t);
        }
      }
      if (i === 4) await glimpse('july', at(1,187,18 * 60 + 15));
    }
    assert.match(await prompt(), /^under(?:~\d+)?\/drift/);
    assert.deepEqual(errors, []);
    console.log(screen,'back in the river',presses.length,'presses');
  } catch (e) {
    errors.push(e.message);
    await page.screenshot({path: join(out,screen+'.failure.png')}).catch(() => {});
    throw e;
  } finally {
    writeFileSync(join(out,screen+'.json'), JSON.stringify({version,browser:browser.version(),w,h,dpr,q,ids,run,presses,frames,errors},null,2)+'\n');
    await ctx.close();
  }
}
try { for (const screen of o.screen.split(',')) await town(screen); }
finally { await browser.close(); }
