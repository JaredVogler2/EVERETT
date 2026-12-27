// One performance, from the first call to the wet decision. Move the game
// clock by hand so the pictures can be compared even on a software GPU.
// node tools/shore.mjs out --url http://127.0.0.1:4181/ --screen desk,phone --tier medium --run 6 --cost
// node tools/shore.mjs seats --only night,flood --sequence night --run 3
// node tools/shore.mjs out --measure     # read the same frame sequence offline, with ImageMagick
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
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
if (!['night', 'swing'].includes(sequence)) throw new Error('--sequence needs night or swing');
const pictures = ['night', 'yard', 'town', 'swing', 'answer', 'rising', 'flood', 'stage'];
const only = flag('only', pictures.join(',')).split(',');
for (const name of only) if (!pictures.includes(name)) throw new Error('Unknown picture ' + name);
for (const screen of screens) if (!Object.hasOwn(SCREENS, screen)) throw new Error('Unknown screen ' + screen);
if (!Number.isInteger(run) || run < 0) throw new Error('--run needs a count of consecutive frames');
const timeout = slow || 180000, began = Date.now(), notes = [];
const log = (...line) => console.log(Math.round((Date.now() - began) / 1000), ...line);
if (args.includes('--measure')) {
  const samples = JSON.parse(readFileSync(join(out, 'notes.json'), 'utf8'));
  for (const screen of screens) measure(screen, samples.filter(s => s.screen === screen && (s.id === 'spit-' + sequence || /^spit-run\d+$/.test(s.id))));
  process.exit(0);
}
mkdirSync(out, { recursive: true });
const record = sample => { notes.push(sample); writeFileSync(join(out, 'notes.json'), JSON.stringify(notes, null, 2)); };

/** As in looks.flicker, count changes in brightness which reverse the next
 * frame. Count the horizon strip separately so the empty sky can't bury a
 * flickering lamp. A moving silhouette can also cause a reversal here. */
function measure(screen, samples) {
  if (samples.length < 3 || samples[0].id !== 'spit-' + sequence) throw new Error('Need at least three frames at ' + screen);
  const files = samples.map(s => join(out, (s.raw ?? s.id) + '.' + screen + '.png'));
  const [w, h] = execFileSync('identify', ['-format', '%w %h', files[0]], { encoding: 'utf8' }).split(' ').map(Number);
  const total = () => ({ count: 0, sum: 0, over: 0 }), frame = total(), rail = total();
  const add = (t, d) => { t.count++; t.sum += d; if (d > 10) t.over++; };
  let a, b;
  for (const file of files) {
    const c = execFileSync('convert', [file, '-depth', '8', 'rgb:-'], { maxBuffer: w * h * 3 + 1024 });
    if (c.length !== w * h * 3) throw new Error('Size changed at ' + file);
    if (a) for (let v = 0, i = 0; v < h; v++) for (let u = 0; u < w; u++, i += 3) {
      const x = a[i] + 2 * a[i + 1] + a[i + 2], y = b[i] + 2 * b[i + 1] + b[i + 2], z = c[i] + 2 * c[i + 1] + c[i + 2];
      const d = (y - x) * (z - y) < 0 ? Math.min(Math.abs(y - x), Math.abs(z - y)) / 4 : 0;
      add(frame, d);
      if (u >= Math.floor(w * .08) && u < Math.floor(w * .92) && v >= Math.floor(h * .455) && v < Math.floor(h * .545)) add(rail, d);
    }
    a = b; b = c;
  }
  const score = t => ({ mean: t.sum / t.count, share: t.over / t.count });
  console.log(screen, files.length, 'frames', { frame: score(frame), rail: score(rail) });
}

async function show(page, screen) {
  page.on('pageerror', e => { log('ERROR', e.message); process.exitCode = 1; });
  page.on('console', m => { if (m.type() === 'error') { log('ERROR', m.text().slice(0, 300)); process.exitCode = 1; } });
  await page.goto(`${url}?${VIEWS['spit-night'].q}&seed=1&silent&hand&tier=${tier}`, { timeout });
  await page.waitForFunction(() => globalThis.everett?.frame, null, { timeout });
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
      return { png, key: e.frame.view.key, level: s.water.level, time: e.time, fov: s.camera.fov, calls: r.calls, tris: r.triangles,
        error: gl.getError(), readbackMs: Math.round(performance.now() - start) };
    }, consecutive);
    if (report.error) { log('ERROR', screen, id, 'WebGL', report.error); process.exitCode = 1; }
    if (!png.startsWith('data:image/png;base64,')) throw new Error('Missing drawing buffer for ' + id);
    if (name === 'night' || name === 'flood') {
      await page.screenshot({ path: file, timeout });
      if (name === sequence && run) {
        report.raw = id + '-canvas';
        writeFileSync(join(out, report.raw + '.' + screen + '.png'), Buffer.from(png.split(',')[1], 'base64'));
      }
    } else writeFileSync(file, Buffer.from(png.split(',')[1], 'base64'));
    record({ id, screen, tier, gpu, waiting, ...report });
    log(screen, id, report.key, report.level.toFixed(3), report.tris, report.calls);
    if (name === sequence) for (let i = 0; i < run; i++) await picture('run' + String(i).padStart(3, '0'), true);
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
    record({ screen, tier, gpu, name, ...cost }); log(screen, name, cost);
    if (cost.on.eyeCalls <= cost.off.eyeCalls) throw new Error('The audience did not draw at ' + name);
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
    if (cue !== 'tide') await compare(name);
  }
  if (only.includes('flood') || only.includes('stage')) {
    await ready('end');
    if (only.includes('flood')) await picture('flood');
    await look('stage', 'spit.stage');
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
