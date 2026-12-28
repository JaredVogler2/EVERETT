// An isolated WebGL readback. One shoe over a floor, over open space, and
// above the same floor in mid-stride. The corner buffer's other three channels
// are not available to this effect. A change to any of them is a regression.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { build } from 'vite';
import { resolve } from 'node:path';
import { angle, slow } from './gl.mjs';

const entry = resolve('tools/shoe-entry.js');
const bundle = await build({
  configFile: false, logLevel: 'error', publicDir: false,
  plugins: [{ name: 'sole-test', enforce: 'pre', resolveId: id => id === entry ? entry : undefined, load: id => id === entry ?
    "export { Soles } from '../src/render/soles.ts'; export { Post } from '../src/render/post.ts'; export { Scene, PerspectiveCamera, DepthTexture, WebGLRenderer, WebGLRenderTarget, Mesh, Group, PlaneGeometry, MeshBasicMaterial, Color } from 'three';" : undefined }],
  build: { write: false, minify: false, lib: { entry, name: 'Rig', formats: ['iife'] } },
});
const code = [bundle].flat().flatMap(b => b.output).find(q => q.isEntry)?.code;
assert.ok(code);
const browser = process.argv.includes('--webkit')
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE ?? webkit.executablePath() })
  : await chromium.launch({ args: angle });
try {
  const page = await browser.newPage(), errors = [];
  page.setDefaultTimeout(slow || 120000);
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.addScriptTag({ content: code });
  const result = await page.evaluate(() => {
    const T = globalThis.Rig, camera = new T.PerspectiveCamera(42, 1.5, .02, 100);
    camera.position.set(.15, .94, 1.25); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const r = new T.WebGLRenderer(), gl = r.getContext();
    r.autoClear = false;
    const scene = new T.Scene(), field = new T.Mesh(new T.PlaneGeometry(4, 5), new T.MeshBasicMaterial());
    field.rotation.x = -Math.PI * .5;
    scene.add(field);
    const depth = new T.DepthTexture(384, 256), frame = new T.WebGLRenderTarget(384, 256, { depthTexture: depth });
    const w = 192, h = 128, target = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
    const soles = new T.Soles(), root = new T.Group();
    let above = 0, x = 0;
    const fig = { height: 1.7, root, sole(side, a, b) {
      a.set(x, above, -.085); b.set(x, above, .085);
      return side === 'L' ? 1 : 0;
    } };
    soles.source = () => [{ fig }];
    r.setClearColor(new T.Color(.65, .54, .32), 1);
    const read = (lift, ground, offset, enabled) => {
      above = lift; x = offset; field.position.y = ground; soles.enabled = enabled;
      r.setRenderTarget(frame); r.clear(); r.render(scene, camera);
      r.setRenderTarget(target); r.clear(); r.info.reset();
      soles.draw(r, camera, depth, w, h);
      const out = new Uint8Array(w * h * 4);
      r.readRenderTargetPixels(target, 0, 0, w, h, out);
      return { out, calls: r.info.render.calls, triangles: r.info.render.triangles };
    };
    const blank = read(0, 0, 0, false);
    const report = ({ out, calls, triangles }) => {
      let touched = 0, changed = 0, min = 255, centre = 0, weight = 0;
      for (let i = 0; i < out.length; i++) {
        if (i % 4 !== 3) { if (blank.out[i] !== out[i]) changed++; continue; }
        if (out[i] !== blank.out[i]) {
          touched++;
          min = Math.min(min, out[i]); centre += ((i - 3) / 4 % w) * (255 - out[i]); weight += 255 - out[i];
        }
      }
      return { calls, triangles, touched, min, changed, x: centre / (weight || 1) };
    };
    const stats = { disabled: report(blank), down: report(read(0, 0, 0, true)),
      moved: report(read(0, 0, .21, true)), stride: report(read(.31, 0, 0, true)),
      gap: report(read(0, -.4, 0, true)), above: report(read(0, .20, 0, true)) };
    // Now go all the way through the real final exposure. Low quality has
    // no ambient occlusion target. A planted foot must still have weight.
    r.setRenderTarget(null); r.setSize(w * 2, h * 2); r.info.autoReset = false;
    field.position.y = 0; x = 0; field.material.color.setRGB(.34, .32, .28);
    const post = new T.Post(r);
    post.soles.source = soles.source;
    const finish = (corners, bloom) => {
      post.finish = { corners, bloom, msaa: 0, sharp: .06 };
      post.resize(w * 2, h * 2);
      const picture = (enabled, lift) => {
        above = lift;
        post.soles.enabled = enabled;
        r.setRenderTarget(post.picture); r.clear(); r.render(scene, camera);
        r.info.reset();
        const start = performance.now();
        post.develop(camera, 0);
        const pixels = new Uint8Array(w * h * 16);
        gl.readPixels(0, 0, w * 2, h * 2, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return { pixels, calls: r.info.render.calls, textures: r.info.memory.textures, ms: performance.now() - start };
      };
      // Warm the shaders and hold adaptation still between exposures.
      picture(true, 0);
      const plain = picture(false, 0), on = picture(true, 0), away = picture(true, .31);
      let touched = 0, wrong = 0, lingering = 0, darkest = 0;
      for (let i = 0; i < plain.pixels.length; i += 4) {
        const loss = plain.pixels[i] - on.pixels[i];
        if (loss > 1) touched++;
        if (loss < -1) wrong++;
        if (Math.abs(plain.pixels[i] - away.pixels[i]) > 1) lingering++;
        darkest = Math.max(darkest, loss);
      }
      return { corners, bloom, touched, darkest, wrong, lingering, centre: plain.pixels[(w * 2 * h + w) * 4], calls: on.calls - plain.calls,
        textures: on.textures - plain.textures, offMs: plain.ms, onMs: on.ms };
    };
    const final = [finish(0, true), finish(0, false), finish(2, true)];
    post.dispose();
    const error = gl.getError();
    r.setRenderTarget(null); soles.dispose(); frame.dispose(); target.dispose();
    field.material.dispose(); field.geometry.dispose(); r.dispose();
    return { stats, final, error };
  });
  assert.deepEqual(errors, []);
  assert.equal(result.error, 0);
  const { disabled, down, moved, stride, gap, above } = result.stats;
  console.log(browser.version(), result.stats, result.final);
  for (const frame of result.final) {
    assert.equal(frame.calls, 1);
    assert.equal(frame.textures, 0);
    assert.ok(frame.touched > 100 && frame.touched < 10000 && frame.darkest > 4);
    assert.equal(frame.lingering, 0);
    assert.equal(frame.wrong, 0);
  }
  for (const sample of Object.values(result.stats)) assert.equal(sample.changed, 0);
  assert.equal(disabled.calls, 0);
  assert.equal(down.calls, 1);
  assert.equal(down.triangles, 2);
  assert.ok(down.touched > 80 && down.touched < 3000 && down.min < 120);
  assert.ok(moved.x > down.x + 10);
  for (const sample of [stride, gap, above]) assert.equal(sample.touched, 0);
} finally { await browser.close(); }
