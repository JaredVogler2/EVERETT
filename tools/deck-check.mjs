// Exercise the first real camera, projected buttons and touch input, including
// a rotation and larger type. Presentation is stepped, rendering left to look.mjs.
// node tools/deck-check.mjs [--url http://127.0.0.1:4181/]
import { chromium, webkit } from 'playwright';
import { strict as assert } from 'node:assert';
import { parseArgs } from 'node:util';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { angle, slow } from './gl.mjs';
import { VIEWS } from './views.mjs';
import { TOOLS } from './frames.mjs';

const {values} = parseArgs({ options: {
  webkit:{type:'boolean'}, url:{type:'string',default:'http://127.0.0.1:4181/'},
  angles:{type:'string'},
} });
const url = new URL(values.url), wait = slow || 240000;
const browser = values.webkit ? await webkit.launch({ executablePath: webkit.executablePath() }) : await chromium.launch({ args: angle });
const p = await browser.newPage({
  viewport:{width:390,height:844}, hasTouch:true, isMobile:true, deviceScaleFactor:2,
  serviceWorkers:'block',
});
p.setDefaultTimeout(wait);
const problems = [];
p.on('pageerror', e => problems.push(e.message));
p.on('request', r => {
  const u = new URL(r.url());
  if (/^https?:/.test(u.protocol) && u.origin !== url.origin) problems.push('Remote ' + u.href);
});
try {
  await p.goto(url.href + '?' + VIEWS['first-look'].q + '&seed=1&silent&hand&tier=medium');
  await p.waitForFunction(() => window.everett?.frame);
  await p.evaluate(TOOLS);
  assert.ok(await p.evaluate(() => looks.settle()));
  console.log(browser.version(), await p.locator('meta[name=everett]').getAttribute('content'));
  await p.evaluate(() => {
    const e = window.everett;
    window.check = () => {
      const root = e.handles.root, pins = [...root.querySelectorAll('button')];
      const tray = root.classList.contains('column');
      const xy = pins.map(b => {
        if (tray) b.scrollIntoView({block:'center',behavior:'instant'});
        const r = b.getBoundingClientRect(), box = root.getBoundingClientRect();
        const x = r.left+r.width/2, y = (Math.max(r.top,box.top)+Math.min(r.bottom,box.bottom))/2;
        if (!b.contains(document.elementFromPoint(x,y))) throw Error('Unreachable ' + b.dataset.id + ' at ' + [x,y]);
        const m = e.see(e.handles.by(b.dataset.id));
        return [b.dataset.id, Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height), Math.round(m.x), Math.round(m.y)].join(' ');
      });
      root.scrollTop = 0;
      return { key:e.frame.view.key, tray, ways:pins.filter(b=>b.classList.contains('bearing')).map(b=>b.dataset.id), xy };
    };
  });
  for (const [width, height, scale] of [[390,844,1],[844,390,1],[844,390,2],[320,568,2],[390,844,1]]) {
    await p.setViewportSize({width,height});
    const result = await p.evaluate(async scale => {
      const e = window.everett;
      if (e.settings.text !== scale) { e.settings.text=scale; e.wear(); }
      await looks.pass(.8);
      return window.check();
    }, scale);
    console.log(width,height,scale,JSON.stringify(result));
    assert.equal(result.key,'nell/look');
    assert.equal(result.xy.length, 6);
    if (width === 390) {
      assert.equal(result.tray, false);
      for (const id of ['cord', 'dell', 'sock']) {
        assert.ok(!result.ways.includes(id), id + ' should be in view on arrival');
        const x = Number(result.xy.find(s => s.startsWith(id + ' ')).split(' ')[5]);
        assert.ok(x > 30 && x < width - 30, id + ' at ' + x + ' should have a margin');
      }
    }
  }
  const cord = p.locator('.handles button[data-id=cord]');
  const before = await p.evaluate(() => everett.frame.view.t);
  assert.ok(Number.isFinite(before));
  // Labels follow what they name and may occupy yesterday's empty sky.
  // Start each gesture where a player can actually touch the glass.
  const glass = x => p.evaluate(x => {
    for (let y = 90; y < innerHeight - 140; y += 16) {
      if (document.elementFromPoint(x,y) === everett.canvas) return y;
    }
    throw new Error('No clear glass at ' + x);
  }, x);
  // Dragging, a still press on empty glass, and R. Even with automatic
  // turning disabled the deliberate action should face the authored mark.
  for (const mode of ['full', 'still']) {
    await p.evaluate(mode => {
      const e = window.everett;
      e.settings.motion = mode; e.settings.turn = false; e.wear();
    }, mode);
    const y = await glass(100);
    await p.mouse.move(100,y);
    await p.mouse.down();
    await p.mouse.move(289,y-28,{steps:6});
    await p.mouse.up();
    const where = async seconds => p.evaluate(async seconds => {
      await looks.pass(seconds);
      const e = window.everett, v = e.frame.view;
      return {key:v.key, t:v.t, angle:e.eye.off(e.performer.sight(v.stage.you.look))};
    }, seconds);
    const away = await where(.2);
    assert.ok(away.angle > .2, 'A real drag must turn the head');
    if (mode === 'full') {
      await p.mouse.move(184,await glass(184));
      await p.mouse.down(); await p.waitForTimeout(710); await p.mouse.up();
    } else await p.keyboard.press('r');
    const back = await where(mode === 'full' ? 1.75 : .04);
    console.log('Recenter', mode, away, back);
    assert.ok(back.angle < .04, 'The same mark should be within the centre of the screen');
    assert.equal(back.key,'nell/look');
    assert.equal(back.t,before);
  }
  await p.evaluate(async () => {
    const e = window.everett;
    e.settings.motion = 'auto'; e.settings.turn = true; e.wear();
    await looks.pass(.25);
  });
  if (values.angles) {
    await mkdir(values.angles, {recursive:true});
    const start = await p.evaluate(() => everett.eye.yaw);
    for (const angle of [0, 12, 14, 16, 0]) {
      const layout = await p.evaluate(async ({start,angle}) => {
        const e = window.everett;
        e.eye.drag(start + angle * Math.PI / 180 - e.eye.yaw, 0);
        e.handles.refit();
        await looks.pass(.6);
        return window.check();
      }, {start,angle});
      console.log('Sightlines', angle, JSON.stringify(layout));
      // No scene drawn here. These are placement studies on a blank canvas.
      await p.screenshot({ path:join(values.angles, angle+'.png'), scale:'css' });
    }
  }
  // Actually look away. The first touch on a bearing must not spend
  // three minutes or choose for us. Only the second one takes the cord.
  const y = await glass(285);
  await p.mouse.move(285,y);
  await p.mouse.down();
  await p.mouse.move(110,y,{steps:6});
  await p.mouse.up();
  const lost = await p.evaluate(async () => { await looks.pass(.65); return window.check(); });
  console.log('Looking away', JSON.stringify(lost));
  assert.ok(lost.ways.includes('cord'));
  await cord.tap();
  const seen = await p.evaluate(async () => {
    await looks.pass(2.1);
    return {...window.check(), time:everett.frame.view.t, held:everett.held?.id};
  });
  console.log('After looking', JSON.stringify(seen));
  assert.equal(seen.key, 'nell/look');
  assert.equal(seen.time, before);
  assert.equal(seen.held, undefined);
  assert.ok(!seen.ways.includes('cord'));
  assert.match(await cord.locator('.pin-say').innerText(), /Take the cord and wait/);
  assert.match(await cord.locator('.pin-cost').innerText(), /3/);
  await cord.tap();
  assert.ok(await p.evaluate(() => looks.settle()));
  const acted = await p.evaluate(() => ({key:everett.frame.view.key, held:everett.held?.id}));
  console.log('After acting', acted);
  assert.ok(acted.key !== 'nell/look' || acted.held === 'cord');
  assert.deepEqual(problems,[]);
} finally { await browser.close(); }
