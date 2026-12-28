#!/usr/bin/env node
// The exported study, without a server. Change Nell alone and then Kit.
// node tools/portable.mjs && node tools/study-check.mjs .cache/study
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';

const { positionals: [out], values: o } = parseArgs({ allowPositionals: true, options: {
  webkit: {type:'boolean'}, file: {type:'string', default:'dist/EVERETT_First_Crossing.html'},
} });
if (!out) throw Error('Expected output folder');
mkdirSync(out,{recursive:true});
const file = pathToFileURL(o.file).href;
const b = o.webkit ? await webkit.launch({executablePath:process.env.WEBKIT_EXECUTABLE}) : await chromium.launch({args:angle});
try {
  for (const [width,height,touch] of [[1280,720,false],[390,844,true]]) {
    const ctx = await b.newContext({ viewport:{width,height}, hasTouch:touch, isMobile:touch, deviceScaleFactor:touch ? 2 : 1, offline:!o.webkit });
    // In WPE, offline emulation can prevent even the initial file navigation.
    // Deny all HTTP(S) and also fail if the study attempts a single request.
    if (o.webkit) await ctx.route(/^https?:/, route => route.abort());
    const page = await ctx.newPage(), errors = [], frames = [];
    page.setDefaultTimeout(slow || 120000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
    page.on('request', r => { if (!r.url().startsWith('data:') && r.url() !== file) errors.push(r.url()); });
    const press = async id => {
      const el = page.locator(id === 'compare' ? '#scene .switch' : '#scene [data-action="'+id+'"]');
      if (touch) await el.tap();
      else { await el.focus(); await page.keyboard.press('Enter'); }
    };
    async function take(name, ...lines) {
      const text = await page.locator('#scene').innerText();
      for (const re of lines) assert.match(text,re);
      // The clipped halo on main extends well past the right edge.
      // Check the controls and their text, including after scroll.
      const clipped = await page.locator('h1,button,p').evaluateAll(els => els.flatMap(el => {
        const r = el.getBoundingClientRect();
        return r.width && (r.left < -1 || r.right > innerWidth+1 || el.scrollWidth > el.clientWidth+1)
          ? [[el.innerText,r.left,r.right,el.scrollWidth,el.clientWidth]] : [];
      }));
      assert.deepEqual(clipped,[],name);
      const image = width+'-'+name+'.png';
      await page.screenshot({path:join(out,image), animations:'disabled'});
      frames.push({image,text});
    }
    await page.goto(file);
    await take('pilot', /Two figures on the pier/);
    await press('sail');
    await take('worker', /You can still hear the bell/);
    await press('give');
    await take('driver', /Three tickets in the mirror/);
    await press('leave');
    await take('launch', /Jo reaches town at 6:32/, /Kit sleeps at the yard/, /All six make the bus/);
    await press('wait');
    await take('ferry', /Jo reaches town at 6:23/, /Kit sleeps at the yard/, /Six reach the stop three minutes late/);
    await press('compare');
    await take('return', /Jo reaches town at 6:32/, /Kit sleeps at the yard/);
    await press('keep');
    await press('hold');
    await take('kit', /Kit reaches town at 6:32/, /Jo sleeps at the yard/, /Three miss the train by two minutes/);
    await page.reload();
    await take('reopen', /Kit reaches town at 6:32/, /Jo sleeps at the yard/);
    assert.deepEqual(errors,[]);
    console.log(b.version(),width,height,touch?'touch':'key',frames.length,'pictures, no remote requests or errors');
    writeFileSync(join(out,width+'.json'),JSON.stringify({browser:b.version(),width,height,touch,frames,errors},null,2)+'\n');
    await ctx.close();
  }
} finally { await b.close(); }
