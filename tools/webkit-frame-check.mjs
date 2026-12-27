// Test the paused-canvas screenshot path, including row order and native UI.
// node tools/webkit-frame-check.mjs [--webkit]
import { chromium, webkit } from 'playwright';
import { strict as assert } from 'node:assert';
import { installProof } from './webkit-frame.mjs';
import { angle, slow } from './gl.mjs';
const kit = process.argv.includes('--webkit');
const browser = kit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE }) : await chromium.launch({args:angle});
try {
  const p = await browser.newPage({viewport:{width:140,height:160}, deviceScaleFactor:2});
  p.setDefaultTimeout(slow || 90000);
  await p.setContent('<style>body{margin:0} canvas{position:fixed;width:100%;height:100%} b{position:fixed;left:30%;top:30%;width:40%;height:40%}</style><canvas width="280" height="320"></canvas><b></b>');
  await p.evaluate(installProof);
  for (const v of [0, 37, 89, 250]) {
    await p.evaluate(async v => {
      const c = document.querySelector('canvas'), gl = c.getContext('webgl2',{alpha:false,preserveDrawingBuffer:false});
      const b = document.querySelector('b');
      b.style.backgroundColor = 'rgb(128, ' + v + ', 78)';
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(v / 255, 0, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0,0,280,160);
      gl.clearColor(0, 1, v / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      await freezeFrame(c, gl);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, v);
    const png = await p.screenshot({ type:'png' });
    const samples = await p.evaluate(async encoded => {
      const img = new Image(); img.src = 'data:image/png;base64,' + encoded; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      return [.1, .5, .9].map(y => [...ctx.getImageData(c.width / 2, c.height * y, 1, 1).data]);
    }, png.toString('base64'));
    assert.deepEqual(samples, [[v,0,255,255],[128,v,78,255],[0,255,v,255]]);
    console.log(v, samples);
  }
  console.log(browser.version(), 'four matched frames');
} finally { await browser.close(); }
