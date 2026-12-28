// One performance, from the first call to the wet decision. Move the game
// clock by hand so the pictures can be compared even on a software GPU.
// node tools/shore.mjs out --url http://127.0.0.1:4181/ --screen desk,phone --tier medium --run 6 --cost
// node tools/shore.mjs seats --sequence both --run 5 --chart --clip
// node tools/shore.mjs out --measure     # read the same frame sequence offline, with ImageMagick
// node tools/shore.mjs seats --measure --sequence both --chart --clip
// node tools/shore.mjs banks --measure --edges --only swing,answer   # image strips at both sides of the river
// node tools/shore.mjs depth --only stage --chart     # repeat with --measure for this pair alone
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { DataUtils, HalfFloatType, UnsignedByteType } from 'three';
import { TOOLS } from './frames.mjs';
import { angle, slow } from './gl.mjs';
import { SCREENS, VIEWS } from './views.mjs';

const [out, ...args] = process.argv.slice(2);
if (!out || out.startsWith('--')) throw new Error('Give the output directory first');
const flag = (k, fallback) => args.includes('--' + k) ? args[args.indexOf('--' + k) + 1] : fallback;
const url = flag('url', 'http://127.0.0.1:4181/'), tier = flag('tier', 'medium');
if (!['low', 'medium', 'high'].includes(tier)) throw new Error('Unknown tier ' + tier);
const run = Number(flag('run', '6')), screens = flag('screen', 'desk,phone').split(',');
const sequence = flag('sequence', 'swing');
if (!['night', 'swing', 'both'].includes(sequence)) throw new Error('--sequence needs night, swing or both');
const sequences = sequence === 'both' ? ['night', 'swing'] : [sequence];
const series = name => (sequence === 'both' ? name + '-' : '') + 'run';
const pictures = ['night', 'yard', 'town', 'swing', 'answer', 'rising', 'flood', 'stage'];
const only = flag('only', pictures.join(',')).split(',');
for (const name of only) if (!pictures.includes(name)) throw new Error('Unknown picture ' + name);
if (args.includes('--chart') && !only.includes('stage')) throw new Error('--chart needs stage');
if (args.includes('--clip') && !['night', 'swing', 'answer', 'rising'].every(n => only.includes(n))) {
  throw new Error('--clip needs night, swing, answer and rising');
}
for (const screen of screens) if (!Object.hasOwn(SCREENS, screen)) throw new Error('Unknown screen ' + screen);
if (!Number.isInteger(run) || run < 0) throw new Error('--run needs a count of consecutive frames');
const timeout = slow || 180000, began = Date.now(), notes = [];
const log = (...line) => console.log(Math.round((Date.now() - began) / 1000), ...line);
if (args.includes('--measure')) {
  const samples = JSON.parse(readFileSync(join(out, 'notes.json'), 'utf8'));
  for (const screen of screens) {
    const shots = samples.filter(s => s.screen === screen && s.id);
    if (args.includes('--edges')) { measureEdges(screen, shots); continue; }
    for (const name of sequences) {
      if (!only.includes(name)) continue;
      // A single sequence can also be inspected during a longer shoot.
      const prefix = 'spit-' + name + '-run';
      const frames = shots.filter(s => s.id === 'spit-' + name || s.id.startsWith(prefix) ||
        sequence !== 'both' && s.id.startsWith('spit-run'));
      measure(screen, name, frames);
    }
    if (args.includes('--clip')) checkLens(screen, shots);
    if (args.includes('--chart')) measureChart(screen, shots);
  }
  process.exit(0);
}
mkdirSync(out, { recursive: true });
const record = sample => { notes.push(sample); writeFileSync(join(out, 'notes.json'), JSON.stringify(notes, null, 2)); };

function size(file) { return execFileSync('identify', ['-format', '%w %h', file], { encoding: 'utf8' }).split(' ').map(Number); }
function rgb(file, w, h) {
  const pixels = execFileSync('convert', [file, '-depth', '8', 'rgb:-'], { maxBuffer: w * h * 3 + 1024 });
  if (pixels.length !== w * h * 3) throw new Error('Size changed at ' + file);
  return pixels;
}
// The strip immediately below the bank stays in the water in both long
// shots. Compare the outer 1% to a strip just beyond the former 3% fade.
// A lamp, a boat or a different sky also changes this number. Keep the
// two edges separate and inspect the pictures along with these readings.
function measureEdges(screen, shots) {
  for (const name of ['swing', 'answer']) {
    if (!only.includes(name)) continue;
    const first = shots.find(s => s.id === 'spit-' + name);
    if (!first) throw Error('Need ' + name + ' on ' + screen);
    const file = join(out, first.id + '.' + screen + '.png'), [w, h] = size(file);
    const pixels = rgb(file, w, h), portrait = h > w;
    const top = Math.round(h * (portrait ? .524 : .565));
    const bottom = Math.round(h * (portrait ? .559 : .642));
    function band(a, b, right) {
      let sum = 0, gradient = 0, n = 0;
      for (let i = Math.round(a * w); i < Math.round(b * w); i++) {
        const x = right ? w - 1 - i : i;
        let last;
        for (let y = top; y < bottom; y++) {
          const k = (w * y + x) * 3;
          const light = .2126 * pixels[k] + .7152 * pixels[k+1] + .0722 * pixels[k+2];
          sum += light;
          if (y > top) gradient += Math.abs(light - last);
          last = light; n++;
        }
      }
      return { mean: +(sum / n).toFixed(2), ripple: +(gradient / (n - n / (bottom-top))).toFixed(2) };
    }
    const edge = right => {
      const outer = band(0, .01, right), inner = band(.035, .045, right);
      return { outer, inner, difference: +(outer.mean - inner.mean).toFixed(2) };
    };
    console.log(JSON.stringify({ version:first.version, screen, name, w, h, top, bottom, t:first.time,
      left:edge(false), right:edge(true), centre:band(.25, .75, false) }));
  }
}
function checkLens(screen, shots) {
  const first = shots.find(s => s.id === 'spit-night'), back = shots.find(s => s.id === 'spit-rising');
  if (!first || !back || first.near !== first.originalNear || back.near !== first.near || Math.abs(back.fov - first.fov) >= .03) {
    throw new Error('Need the original lens at the drum and again on the rising tide at ' + screen);
  }
  for (const bank of ['swing', 'answer']) {
    const control = shots.find(s => s.id === 'spit-' + bank + '-near');
    const same = control && shots.find(s => s.time === control.time && s.fov);
    if (!same || same.hands !== 0 || same.plate || control.plate || control.near !== first.near ||
        same.near !== control.farView || same.near <= first.near || same.fov >= first.fov) {
      throw new Error('Need an unobstructed pair of long shots at ' + screen + ' ' + bank);
    }
    console.log(screen, bank, { normal: first.fov, bank: same.fov, back: back.fov, near: [first.near, same.near, back.near] });
  }
}
/** Horizontal steps in the shallows. Repeat the first picture at the end
 * to check for a change in light between renders at the same instant. */
function measureChart(screen, shots) {
  const ids = ['spit-stage', 'spit-stage-byte', 'spit-stage-repeat'];
  const first = shots.find(s => s.id === ids[0]);
  if (!first || !ids.every(id => shots.some(s => s.id === id && s.time === first.time && s.level === first.level))) {
    throw new Error('Mismatched chart samples at ' + screen);
  }
  const file = id => join(out, id + '.' + screen + '.png');
  const [w, h] = size(file(ids[0])), before = rgb(file(ids[0]), w, h);
  const light = (pixels, i) => (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) / 4;
  // In the wider shot the rope and crates enter the strip. Also report
  // the open patch of water between them. The portrait strip is clear.
  const strips = [[.15, .85]];
  if (w > h) strips.push([7 / 16, 12 / 16]);
  for (const id of ids) {
    const pixels = id === ids[0] ? before : rgb(file(id), w, h);
    for (const [a, b] of strips) {
      const left = Math.floor(a * w), right = Math.floor(b * w);
      let over6 = 0, max = 0, count = 0, difference = 0;
      for (let y = Math.floor(.9 * h); y < Math.floor(.98 * h); y++) for (let x = left + 1; x < right; x++) {
        const i = (y * w + x) * 3, d = Math.abs(light(pixels, i) - light(pixels, i - 3));
        difference += Math.abs(light(before, i) - light(pixels, i));
        count++; max = Math.max(max, d); if (d > 6) over6++;
      }
      console.log(screen, id, { left, right, count, over6, max, meanChange: difference / count });
    }
  }
}

/** As in looks.flicker, count changes in brightness which reverse the next
 * frame. Count the horizon strip separately so the empty sky can't bury a
 * flickering lamp. A moving silhouette can also cause a reversal here. */
function measure(screen, sequence, samples) {
  if (samples.length < 3 || samples[0].id !== 'spit-' + sequence) throw new Error('Need at least three frames at ' + screen);
  const camera = samples[0].orientation && { maxTurnDegrees: 0, maxRiseMm: 0, maxTurnPxAtCenter: 0 };
  for (let i = 1; i < samples.length; i++) {
    const now = samples[i], before = samples[i - 1], dt = now.time - before.time;
    if (Math.abs(dt - 1 / 30) > .000001 || !Number.isFinite(dt)) throw new Error('Nonconsecutive frames at ' + screen + ' ' + samples[i].id);
    if (camera) {
      const dot = now.orientation.reduce((s, q, j) => s + q * before.orientation[j], 0);
      const angle = 2 * Math.acos(Math.min(1, Math.abs(dot)));
      camera.maxTurnDegrees = Math.max(camera.maxTurnDegrees, 180 / Math.PI * angle);
      camera.maxTurnPxAtCenter = Math.max(camera.maxTurnPxAtCenter, .5 * now.heightPx * Math.tan(angle) / Math.tan(now.fov * Math.PI / 360));
      camera.maxRiseMm = Math.max(camera.maxRiseMm, 1000 * Math.abs(now.at[1] - before.at[1]));
    }
  }
  const files = samples.map(s => join(out, (s.raw ?? s.id) + '.' + screen + '.png'));
  const [w, h] = size(files[0]);
  const total = () => ({ count: 0, sum: 0, over: 0 }), frame = total(), rail = total();
  const add = (t, d) => { t.count++; t.sum += d; if (d > 10) t.over++; };
  let a, b, repeats = 0;
  for (const file of files) {
    const c = rgb(file, w, h);
    if (b && c.equals(b)) repeats++;
    if (a) for (let v = 0, i = 0; v < h; v++) for (let u = 0; u < w; u++, i += 3) {
      const x = a[i] + 2 * a[i + 1] + a[i + 2], y = b[i] + 2 * b[i + 1] + b[i + 2], z = c[i] + 2 * c[i + 1] + c[i + 2];
      const d = (y - x) * (z - y) < 0 ? Math.min(Math.abs(y - x), Math.abs(z - y)) / 4 : 0;
      add(frame, d);
      if (u >= Math.floor(w * .08) && u < Math.floor(w * .92) && v >= Math.floor(h * .455) && v < Math.floor(h * .545)) add(rail, d);
    }
    a = b; b = c;
  }
  const score = t => ({ mean: t.sum / t.count, share: t.over / t.count });
  console.log(screen, sequence, files.length, 'frames', { repeats, frame: score(frame), rail: score(rail), camera });
}

async function show(page, screen) {
  page.on('pageerror', e => { log('ERROR', e.message); process.exitCode = 1; });
  page.on('console', m => {
    if (m.type() === 'error') { log('ERROR', m.text().slice(0, 300)); process.exitCode = 1; }
    else if (m.type() === 'warning' && /WebGL: INVALID|GL_INVALID|CONTEXT_LOST/.test(m.text())) log('WARNING', m.text().slice(0, 300));
  });
  await page.goto(`${url}?${VIEWS['spit-night'].q}&seed=1&silent&hand&tier=${tier}`, { timeout });
  await page.waitForFunction(() => globalThis.everett?.frame, null, { timeout });
  const setup = await page.evaluate(() => ({
    version: document.querySelector('meta[name=everett]')?.content ?? document.querySelector('script[type=module]')?.getAttribute('src'),
    route: location.search, tier: globalThis.everett.stage.tier, width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
    originalNear: globalThis.everett.stage.camera.near,
  }));
  if (tier !== setup.tier) throw new Error('Expected tier ' + tier + ', got ' + setup.tier);
  const save = sample => record({ screen, browser: browser.version(), ...setup, ...sample });
  log(screen, browser.version(), setup.version, setup.route);
  await page.evaluate(TOOLS);
  const ready = async key => {
    const ok = await page.evaluate(async () => await globalThis.looks.settle() && globalThis.everett.frame.view.key);
    if (ok !== 'dell3/' + key) throw new Error(`Expected dell3/${key}, got ${ok}`);
    log(screen, ok);
  };
  await ready('call');
  const { gpu, waiting } = await page.evaluate(async () => {
    const e = globalThis.everett, s = e.stage;
    for (let i = 0; i < 1200 && (s.waiting() || s.dark > .002); i++) {
      e.step(1 / 60, false); s.tend(1 / 60); await new Promise(r => setTimeout(r, 50));
    }
    if (s.dark > .002) throw new Error('The scene did not finish fading in');
    const gl = s.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), waiting: s.waiting() };
  });
  log(screen, gpu);
  if (waiting) { log('ERROR', screen, 'still loading after 1200 steps'); process.exitCode = 1; }
  async function picture(name, consecutive = false) {
    const id = 'spit-' + name, file = join(out, id + '.' + screen + '.png');
    const { png, ...report } = await page.evaluate(next => {
      const e = globalThis.everett, s = e.stage, start = performance.now();
      // After turning, the next reflection should belong to this view.
      if (!next) { s.frame = -1; s.around.cut(); }
      e.step(next ? 1 / 30 : .001, true);
      const gl = s.renderer.getContext(), r = s.renderer.info.render;
      const png = s.renderer.domElement.toDataURL('image/png');
      if (gl.isContextLost() || !r.calls) throw new Error('No valid frame');
      let hands = 0;
      e.hands?.root.traverseVisible(o => { if (o.isSkinnedMesh) hands++; });
      return { png, key: e.frame.view.key, level: s.water.level, time: e.time, fov: s.camera.fov, calls: r.calls, tris: r.triangles,
        probeSide: s.around.side, probeRoom: s.around.room,
        near: s.camera.near, at: s.camera.position.toArray(), orientation: s.camera.quaternion.toArray(), hands, plate: !!e.plate.box,
        widthPx: gl.drawingBufferWidth, heightPx: gl.drawingBufferHeight,
        error: gl.getError(), readbackMs: Math.round(performance.now() - start) };
    }, consecutive);
    if (report.error) { log('ERROR', screen, id, 'WebGL', report.error); process.exitCode = 1; }
    if (!png.startsWith('data:image/png;base64,')) throw new Error('Missing drawing buffer for ' + id);
    if (name === 'night' || name === 'flood') {
      await page.screenshot({ path: file, timeout });
      if (sequences.includes(name) && run) {
        report.raw = id + '-canvas';
        writeFileSync(join(out, report.raw + '.' + screen + '.png'), Buffer.from(png.split(',')[1], 'base64'));
      }
    } else writeFileSync(file, Buffer.from(png.split(',')[1], 'base64'));
    save({ id, gpu, waiting, ...report });
    log(screen, id, report.key, report.level.toFixed(3), report.tris, report.calls);
    if (args.includes('--clip')) {
      const tracking = name === 'swing' || name === 'answer' || consecutive && name.startsWith(series('swing')) && sequences.includes('swing');
      if (tracking !== (report.near > setup.originalNear) || (tracking && (report.hands || report.plate))) {
        log('ERROR', screen, id, 'check near plane', report.near, 'hands', report.hands, 'plate', report.plate); process.exitCode = 1;
      }
    }
    if (sequences.includes(name)) for (let i = 0; i < run; i++) await picture(series(name) + String(i).padStart(3, '0'), true);
  }
  async function compare(name) {
    if (!args.includes('--cost')) return;
    const cost = await page.evaluate(() => {
      const e = globalThis.everett, gl = e.stage.renderer.getContext(), crowd = e.set.air.getObjectByName('concert');
      if (!crowd) throw new Error('No audience in this build');
      const pixel = new Uint8Array(4);
      const sample = visible => {
        crowd.visible = visible;
        const start = performance.now(), info = globalThis.looks.cost();
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        if (gl.isContextLost() || gl.getError() || !info.eyeCalls) throw new Error('Invalid comparison frame');
        return { ...info, readbackMs: Math.round(performance.now() - start), png: gl.canvas.toDataURL('image/png') };
      };
      try {
        return { off: sample(false), on: sample(true) };
      } finally { crowd.visible = true; }
    });
    for (const mode of ['off', 'on']) {
      const sample = cost[mode], file = join(out, 'spit-' + name + '-' + mode + '.' + screen + '.png');
      writeFileSync(file, Buffer.from(sample.png.split(',')[1], 'base64')); delete sample.png;
    }
    save({ gpu, name, ...cost }); log(screen, name, cost);
    if (cost.on.eyeCalls <= cost.off.eyeCalls) throw new Error('The audience did not draw at ' + name);
  }
  /** Repeat the last shot at the same instant with only the depth chart's
   * storage changed. Reconstruct its original bytes from the upload table. */
  async function compareChart() {
    const codes = Array.from({ length: 256 }, (_, i) => DataUtils.toHalfFloat(i / 255));
    const pair = await page.evaluate(({ codes, half, byte }) => {
      const e = globalThis.everett, s = e.stage, gl = s.renderer.getContext();
      const bed = s.water.mesh.material.uniforms.uBed, map = bed.value;
      if (map?.type !== half) throw new Error('Expected a half-float depth chart');
      const back = new Int16Array(65536).fill(-1);
      codes.forEach((v, i) => { back[v] = i; });
      const data = Uint8Array.from(map.image.data, v => {
        if (back[v] < 0) throw new Error('Unexpected chart value');
        return back[v];
      });
      const bytes = new map.constructor(data, map.image.width, map.image.height, map.format, byte);
      bytes.minFilter = map.minFilter; bytes.magFilter = map.magFilter; bytes.unpackAlignment = 1; bytes.needsUpdate = true;
      const check = step => {
        const error = gl.getError();
        if (gl.isContextLost() || error) throw new Error('Chart ' + step + ' failed, WebGL ' + error + ', context lost ' + gl.isContextLost());
        for (const p of [gl.UNPACK_ALIGNMENT, gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL]) {
          if (s.renderer.state.getParameter(p) !== gl.getParameter(p)) throw new Error('Unpack state ' + p + ' stale at ' + step);
        }
      };
      const draw = texture => {
        const start = performance.now();
        bed.value = texture; s.frame = -1; s.render(); check('draw');
        const png = gl.canvas.toDataURL('image/png');
        check('readback');
        if (!png.startsWith('data:image/png;base64,')) throw new Error('Missing chart readback');
        return { png, time: e.time, level: s.water.level, bytes: texture.image.data.byteLength, readbackMs: Math.round(performance.now() - start) };
      };
      try {
        check('before upload');
        s.renderer.initTexture(bytes); check('upload');
        if (gl.getParameter(gl.UNPACK_ALIGNMENT) !== 1) throw new Error('A byte map with odd-width rows must be tightly packed');
        return { byte: draw(bytes), repeat: draw(map) };
      } finally { bed.value = map; bytes.dispose(); }
    }, { codes, half: HalfFloatType, byte: UnsignedByteType });
    for (const [kind, { png, ...sample }] of Object.entries(pair)) {
      const id = 'spit-stage-' + kind;
      writeFileSync(join(out, id + '.' + screen + '.png'), Buffer.from(png.split(',')[1], 'base64'));
      save({ id, gpu, ...sample }); log(screen, id, sample);
    }
  }
  // Keep the uninterrupted run above, then repeat its last draw with
  // the ordinary near plane to check the letters and any nearby hands.
  async function compareClip(name) {
    const id = 'spit-' + name + '-near';
    await page.screenshot({ path: join(out, 'spit-' + name + '-page.' + screen + '.png'), timeout });
    const { png, ...sample } = await page.evaluate(normal => {
      const e = globalThis.everett, s = e.stage, camera = s.camera, farView = camera.near;
      if (farView <= normal) throw new Error('The long shot did not happen');
      const gl = s.renderer.getContext();
      try {
        camera.near = normal; camera.updateProjectionMatrix(); s.frame = -1; s.render();
        const png = gl.canvas.toDataURL('image/png');
        if (gl.isContextLost() || gl.getError()) throw new Error('Invalid depth comparison');
        return { png, time: e.time, near: normal, farView, plate: !!e.plate.box };
      } finally { camera.near = farView; camera.updateProjectionMatrix(); }
    }, setup.originalNear);
    writeFileSync(join(out, id + '.' + screen + '.png'), Buffer.from(png.split(',')[1], 'base64'));
    save({ id, gpu, ...sample }); log(screen, id, sample);
  }
  async function look(name, at) {
    if (!only.includes(name)) return;
    await page.evaluate(async h => {
      const e = globalThis.everett;
      e.eye.attend(() => e.performer.sight(h), { rate: 5, hold: true, force: true });
      await globalThis.looks.pass(2.4);
    }, at);
    await picture(name);
  }
  if (only.includes('night')) await picture('night');
  await look('yard', 'spit.west'); await look('town', 'spit.east');
  if (!only.some(n => ['swing', 'answer', 'rising', 'flood', 'stage'].includes(n))) return;
  const play = id => page.evaluate(id => {
    const e = globalThis.everett, choice = e.frame.view.acts.find(a => a.id === id && !a.off);
    if (!choice) throw new Error('No such choice ' + id);
    void e.submit(choice, { beats: [0, 34, 52, 104, 138] });
  }, id);
  await play('call'); await ready('song'); await play('play');
  // Take the actual tracking shots. Nobody turns the camera for these.
  for (const [name, cue] of [['swing', 'yard'], ['answer', 'both'], ['rising', 'tide']]) {
    if (!only.includes(name)) continue;
    const found = await page.evaluate(async cue => {
      const e = globalThis.everett;
      const ok = await globalThis.looks.pass(90, 30, () => cue === 'tide' ? e.stage.water.level >= .35 : e.set.concert.swing === cue);
      if (ok && cue !== 'tide') await globalThis.looks.pass(2.7);
      return ok;
    }, cue);
    if (!found) throw new Error('Missing cue ' + cue);
    await picture(name);
    if (cue !== 'tide') {
      if (args.includes('--clip')) await compareClip(name);
      await compare(name);
    }
  }
  if (only.includes('flood') || only.includes('stage')) {
    await ready('end');
    if (only.includes('flood')) await picture('flood');
    await look('stage', 'spit.stage');
    if (only.includes('stage') && args.includes('--chart')) await compareChart();
  }
}

const browser = await chromium.launch({ args: angle, timeout });
try {
  for (const screen of screens) {
    const { w: width, h: height, dpr, touch } = SCREENS[screen];
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: !!touch, isMobile: !!touch });
    try { await show(await ctx.newPage(), screen); } finally { await ctx.close(); }
  }
} finally {
  await browser.close();
}
