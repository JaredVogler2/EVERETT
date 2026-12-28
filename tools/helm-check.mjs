#!/usr/bin/env node
// Check the first view before turning, with all six choices in place.
// node tools/helm-check.mjs .cache/helm --screen phone,desk,tiny,wide --webkit
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { castId } from '../src/core/cast.ts';
import { PULL } from '../src/play/layout.ts';
import { angle, slow } from './gl.mjs';
import { TOOLS } from './frames.mjs';
import { installDiners } from './people/diners.mjs';
import { SCREENS, VIEWS } from './views.mjs';
import { installProof } from './webkit-frame.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type:'string', default:'http://127.0.0.1:4181/' }, webkit: { type:'boolean' },
  screen: { type:'string', default:'phone,desk,tiny,wide' }, tier: { type:'string', default:'medium' },
  run: { type:'string', default:'3' }, seed: { type:'string', default:'1' },
} });
const base = new URL(o.url);
const screens = o.screen.split(','), run = Number(o.run);
if (!out || !Number.isInteger(run) || run < 1 || screens.some(s => !Object.hasOwn(SCREENS, s))) {
  throw Error('Expected a folder, a list of screens and a positive frame count');
}
mkdirSync(out, {recursive:true});

async function first() {
  const e = globalThis.everett, s = e.stage;
  if (!await looks.settle()) throw Error('No question');
  for (let i = 0; i < 1800; ++i) {
    e.step(1/30, false); s.tend();
    if (!e.shop.owing && !s.waiting() && s.dark < .002 && !e.busy && e.handles.count) {
      await looks.pass(.5); return;
    }
    await new Promise(r => setTimeout(r, 20));
  }
  throw Error('The first picture did not settle');
}
async function observe({id, pull}) {
  const e = globalThis.everett, s = e.stage, cam = s.camera, gl = s.renderer.getContext();
  e.step(1/30, true);
  const project = p => {
    const v = p.clone().project(cam);
    return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2,v.z];
  };
  const cord = e.set.cord;
  const place = offset => project(cord.localToWorld(cam.position.clone().set(0, -offset, 0)));
  const wool = e.things.part('sock', 'wool').getWorldPosition(cam.position.clone());
  const points = { top:place(pull.top), waist:place(pull.waist), foot:place(pull.foot), sock:project(wool) };
  for (const name of ['eyes','handL','handR']) points[name] = project(e.actors.point(id, name));
  const labels = e.handles.pins.map(({act,mode,el}) => {
    const {x,y,width:w,height:h} = el.getBoundingClientRect();
    return {id:act.id,mode,x,y,w,h,text:el.innerText,description:el.getAttribute('aria-label')};
  });
  const report = { at:cam.position.toArray(), fov:cam.fov, rotation:cam.rotation.toArray(),
    key:e.frame.view.key, t:e.performer.t, time:e.time, points, labels, target:globalThis.diners(),
    layout:e.handles.pins.map(({act,mode,vx,vy,w,h,rx,ry,aim}) => ({id:act.id,mode,x:vx,y:vy,w,h,rx,ry,aim})),
    faces:e.faces(innerWidth,innerHeight), bodies:e.bodies, column:e.handles.column,
    gl:gl.getError(), lost:gl.isContextLost(), calls:s.renderer.info.render.calls, buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight] };
  if (globalThis.freezeFrame) await globalThis.freezeFrame(e.canvas, gl);
  return report;
}
function check(f, w, h) {
  const errors = [];
  if (f.key !== 'nell/look' || f.gl || f.lost || f.labels.length !== 6) errors.push('Scene or controls missing');
  if (f.column) errors.push('First view needs a scrolling list');
  for (const b of f.labels) {
    if (b.w < 44 || b.h < 44 || b.x < -1 || b.y < -1 || b.x+b.w > w+1 || b.y+b.h > h+1) errors.push('Unreachable '+b.id);
    if (!b.text.includes('min') || !b.description) errors.push('Missing price or name '+b.id);
    for (const c of f.labels) if (b !== c && b.x < c.x+c.w-1 && c.x < b.x+b.w-1 && b.y < c.y+c.h-1 && c.y < b.y+b.h-1) errors.push(b.id+' covers '+c.id);
  }
  for (const [name,[x,y,z]] of Object.entries(f.points)) {
    const margin = Math.min(x, w-x, y, h-y);
    if (![x,y,z].every(Number.isFinite) || Math.abs(z) >= 1 || margin < 8) errors.push(name+' at edge '+margin.toFixed(1));
    const r = name.startsWith('hand') ? 9 : 6;
    for (const b of f.labels) {
      const distance = Math.hypot(Math.max(0, b.x-x, x-b.x-b.w), Math.max(0, b.y-y, y-b.y-b.h));
      if (distance < r) errors.push(b.id+' covers '+name+' at '+distance.toFixed(1));
    }
  }
  const dell = f.target[0];
  if (!dell?.tip || dell.mode !== 'near' || dell.miss > .1) errors.push('Question missed Dell');
  else {
    const [x, y] = dell.tip, dx = dell.from[0] - x, dy = dell.from[1] - y;
    for (const name of ['handL','handR']) {
      const [u,v] = f.points[name], a = u-x, b = v-y;
      const t = Math.max(0, Math.min(1, (a*dx + b*dy) / Math.max(1, dx*dx+dy*dy)));
      const gap = Math.hypot(a - t*dx, b - t*dy);
      if (gap < .085 * dell.scale) errors.push('Pointer across ' + name + ' at ' + gap.toFixed(1));
    }
  }
  return errors;
}
const browser = o.webkit ? await webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE}) : await chromium.launch({args:angle});
const issues = [];
try {
  for (const name of screens) {
    const {w,h,dpr,touch} = SCREENS[name], frames = [], errors = [];
    const ctx = await browser.newContext({viewport:{width:w,height:h},hasTouch:!!touch,isMobile:!!touch,deviceScaleFactor:dpr});
    const page = await ctx.newPage();
    page.setDefaultTimeout(slow || 300000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== base.origin) errors.push(r.url()); });
    await page.goto(base.href+'?'+VIEWS['first-look'].q+'&hand&silent&seed='+o.seed+'&tier='+o.tier);
    await page.waitForFunction(() => globalThis.everett?.frame);
    const version = await page.locator('meta[name=everett]').getAttribute('content');
    await page.evaluate(TOOLS); await page.evaluate(installDiners);
    if (o.webkit) await page.evaluate(installProof);
    await page.evaluate(first);
    for (let i = 0; i < run; i++) {
      const data = await page.evaluate(observe, {id:castId('dell'),pull:PULL});
      const file = name+'.'+i+'.png';
      await page.screenshot({path:join(out,file)});
      const problems = check(data,w,h);
      console.log(version,file,data.fov.toFixed(1),problems);
      frames.push({file,...data}); errors.push(...problems.map(p => file+' '+p));
    }
    await ctx.close();
    writeFileSync(join(out,name+'.json'), JSON.stringify({browser:browser.version(),version,seed:o.seed,tier:o.tier,w,h,dpr,frames,errors},null,2));
    issues.push(...errors);
  }
} finally { await browser.close(); }
assert.deepEqual(issues, []);
