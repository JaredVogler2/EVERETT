#!/usr/bin/env node
// Start from Gus's actual gift. Test Dell's turn, reach and departure from
// the gate by tapping the presented action. The probe reads the animated
// fingers at the end of the reach, including the limit imposed by arm length.
// node tools/tin-check.mjs .cache/tin --url http://127.0.0.1:4181/ [--film]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { SCREENS } from './views.mjs';
import { TOOLS } from './frames.mjs';
import { angle, slow } from './gl.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type:'string', default:'http://127.0.0.1:4181/' },
  screen: { type:'string', default:'phone,hall' }, action: { type:'string' },
  webkit: { type:'boolean' }, film: { type:'boolean' },
} });
if (!out) throw Error('Supply an output folder.');
mkdirSync(out, { recursive:true });
const browser = o.webkit ? await webkit.launch() : await chromium.launch({ args:angle });
const url = new URL(o.url);
url.search = 'from=gus3&until=dell1/tin&do=flour:tin,drift:dell&seed=1&hand&silent&tier=low';

async function run(screen) {
  const { w, h, dpr, touch } = SCREENS[screen];
  const action = o.action ?? (touch ? 'take' : 'in');
  assert.ok(['take','in','by'].includes(action));
  const p = await browser.newPage({ viewport:{width:w,height:h}, isMobile:!!touch, hasTouch:!!touch,
    deviceScaleFactor:dpr, serviceWorkers:'block' });
  const faults = [], frames = [], name = screen + '-' + action;
  p.setDefaultTimeout(slow || 360000);
  p.on('pageerror', e => faults.push(e.message));
  p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) faults.push(r.url()); });
  await p.goto(url.href);
  await p.waitForFunction(() => globalThis.everett?.frame);
  const version = await p.locator('meta[name=everett]').getAttribute('content');
  console.log(name, version, browser.version());
  await p.evaluate(TOOLS);
  if (o.webkit && o.film) await p.evaluate(installProof);
  const start = await p.evaluate(async ({ film, timeout }) => {
    const e = everett, s = e.stage;
    if (!await looks.settle()) throw Error('No question');
    if (!await looks.pass(12,30,() => s.dark < .002)) throw Error('The curtain stayed down');
    // Direct entry can finish its first question ahead of the separate
    // sleeve and hand meshes. A grip measurement requires the actual paw.
    const t = performance.now();
    if (film) looks.draw();
    while (!e.hands.arm('R').made || !e.hands.arm('L').made || (film && (s.waiting() || e.shop.owing))) {
      if (performance.now()-t > timeout) throw Error('Not ready ' + JSON.stringify({
        hands:!!e.hands.arm('R').made, scene:e.shop.owing, bounce:s.bounce.settling,
        paint:s.matter.waiting, trees:s.woods.waiting, sky:s.clouds.waiting, shaders:s.brewing,
      }));
      e.step(1/60,false); s.tend(1/60); await new Promise(r => setTimeout(r,35));
    }
    if (film) { s.post.cut(); e.step(.001,true); }
    const slot = e.things.part('tin','slot').getWorldPosition(e.eye.at.clone());
    const camera = s.camera;
    const note = e.things.part('tin','note').getWorldPosition(e.eye.at.clone());
    const radius = .085 * innerHeight / (2 * Math.tan(camera.fov * Math.PI/360)) / note.distanceTo(e.eye.at);
    note.project(camera);
    const x = (1 + note.x) * innerWidth / 2, y = (1 - note.y) * innerHeight / 2;
    const over = e.handles.pins.flatMap(({el,act}) => {
      const b = el.getBoundingClientRect();
      const d = Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom));
      return d < radius ? [act.id] : [];
    });
    return { key:e.frame.view.key, note:{x,y,radius,over}, slot:slot.toArray(), screen:slot.project(camera).toArray(),
      state:e.things.state('tin'), at:camera.position.toArray(), rotation:camera.rotation.toArray(), fov:camera.fov };
  }, { film:!!o.film, timeout:slow || 240000 });
  console.log('At the gate',start.key,start.screen,start.note);
  assert.equal(start.key, 'dell1/tin');
  assert.equal(start.state, 'full');
  const photo = async label => {
    if (!o.film) return;
    const row = await p.evaluate(async () => {
      const e = everett, s = e.stage, c = s.camera;
      e.step(1/30,true);
      const gl = s.renderer.getContext();
      const info = { t:e.time, key:e.frame.view.key, at:c.position.toArray(), rotation:c.rotation.toArray(),
        fov:c.fov, dark:s.dark, tin:e.things.state('tin'), coin:e.things.state('token'),
        calls:s.renderer.info.render.calls, triangles:s.renderer.info.render.triangles, error:gl.getError(), lost:gl.isContextLost() };
      if (globalThis.freezeFrame) await globalThis.freezeFrame(e.canvas,gl);
      return info;
    });
    const file = name + '-' + label + '.png';
    await p.screenshot({path:join(out,file)});
    frames.push({file,...row});
    if (row.dark > .02 || row.error || row.lost) faults.push(file + ' failed to draw');
  };
  await photo('offer');
  const pin = p.locator('.pin.on[data-id="' + action + '"]');
  const press = async b => {
    await b.scrollIntoViewIfNeeded();
    const box = await b.boundingBox();
    // Chromium reports 43.999969 for a 44px target at a fractional y.
    const epsilon = .0001;
    assert.ok(box && box.width + epsilon >= 44 && box.height + epsilon >= 44, JSON.stringify(box));
    if (touch) await b.tap(); else await b.click();
  };
  const control = await pin.evaluate(el => ({ edge:el.classList.contains('edge'), text:el.innerText,
    opacity:Number(getComputedStyle(el).opacity) }));
  console.log('Choice',control);
  await press(pin);
  const contact = await p.evaluate(async () => {
    const e = everett, now = performance.now();
    for (let i=0;i<1200;i++) {
      if (performance.now()-now > 300000) throw Error('Waiting at the gate');
      e.hands.tie();
      for (const side of ['L','R']) {
        const a = e.hands.arm(side);
        if (a.goal !== 4 || a.t < a.T + .15 || !a.mesh.visible) continue;
        const slot = e.things.part('tin','slot').getWorldPosition(e.eye.at.clone());
        const target = slot.clone();
        a.spot.world(target);
        // The hand writes its own joint matrices, bypassing Three's Bone
        // objects. spotOf applies those same finger curls and wrist pose.
        const touch = e.hands.spotOf(side);
        const nearest = touch.distanceTo(slot);
        return {side, grip:a.spot.shape, target:target.toArray(), slot:slot.toArray(), nearest,
          distance:slot.distanceTo(target), time:e.time};
      }
      if (e.frame.view.key === 'dell1/key' && !e.performer.playing || e.held && !e.performer.playing && i>100) break;
      await looks.pass(1/30);
      if (e.busy) await new Promise(r => setTimeout(r,15));
    }
    return null;
  });
  console.log('Reach',contact);
  if (contact) for (let i=0;i<5;i++) await photo('reach' + i);
  const yes = p.locator('.grip-yes:visible');
  if (await yes.count()) await press(yes);
  const end = await p.evaluate(async () => {
    const e = everett;
    if (!await looks.settle()) throw Error('No handover');
    return { key:e.frame.view.key, state:e.things.state('tin'), coin:e.things.state('token'),
      label:e.things.state('key'), digest:await e.link.ask({k:'digest'}) };
  });
  console.log('Thea',end);
  await photo('handover');
  const record = {browser:browser.version(),version,url:url.search,w,h,dpr,screen,action,start,control,contact,end,frames,faults};
  writeFileSync(join(out,name + '.json'),JSON.stringify(record,null,2)+'\n');
  await p.close();
  assert.deepEqual(faults,[]);
  assert.ok(start.screen.every(v => Math.abs(v)<1), 'Tin outside the frame');
  assert.deepEqual(start.note.over, [], 'Choice covers the note');
  assert.ok(!control.edge && control.opacity === 1);
  if (action !== 'by') {
    assert.equal(contact?.grip,'pinch');
    assert.ok(contact.distance < .001, 'Aimed away from the tin');
    assert.ok(contact.nearest < .015, 'Missed the mouth of the tin');
    if (o.film) for (let i=2;i<=5;i++) assert.ok(Math.abs(frames[i].t-frames[i-1].t-1/30)<.0001);
  }
  assert.equal(end.key,'dell1/key');
  assert.equal(end.state,action === 'by' ? 'full' : action);
  assert.equal(end.label,'tag:DELL');
  if (action === 'take') assert.equal(end.coin,'pocket');
}
try { for (const screen of o.screen.split(',')) await run(screen); }
finally { await browser.close(); }
