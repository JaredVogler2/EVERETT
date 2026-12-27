// Takes the same pictures of the running game every time, so a change can be seen instead of argued about.
//   node tools/look.mjs out [names…|all] [--screen desk,phone] [--tier high] [--jobs 2] [--url http://127.0.0.1:4181/]
//     --run 12        also twelve consecutive steps of each view, and a map of whatever flickers between them
//     --fps 30        how long one of those steps is
//     --query a=b     anything more for the address
//   node tools/look.mjs --pair before after sheet-folder     the two side by side, with how much changed
// The clock is moved by hand in even steps, so a slow machine takes the same picture as a fast one. It says nothing about speed.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SCREENS, VIEWS } from './views.mjs';

const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] ?? ''; };
if (args[0] === '--pair') { pair(args[1], args[2], args[3]); process.exit(0); }
const plain = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--'))), [out = 'look', ...names] = plain, ids = !names.length || names[0] === 'all' ? Object.keys(VIEWS) : names.flatMap(n => VIEWS[n] ? [n] : Object.keys(VIEWS).filter(k => k.startsWith(n)));
const url = flag('url', 'http://127.0.0.1:4181/'), tier = flag('tier', 'high'), jobs = Number(flag('jobs', '2')), run = Number(flag('run', '0')), fps = Number(flag('fps', '30')), screens = flag('screen', 'desk').split(','), more = flag('query', '');
mkdirSync(out, { recursive: true }); let chromium; try { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), todo = ids.flatMap(id => screens.map(s => [id, s])), t0 = Date.now(), notes = [];

/** Runs in the page. Even steps, with a turn of the real world between them so that whatever is loading can arrive. */
const TOOLS = () => {
  const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }), e = () => globalThis.everett;
  globalThis.looks = {
    async pass(s, fps = 30, stop) { for (let i = 0; i < s * fps; i++) { e().step(1 / fps, false); await breathe(); if (e().shop.owing) await new Promise(r => setTimeout(r, 25)); /* The clock waits for whoever is still building. */ if (stop?.()) return true; } return false; },
    /** Until somebody is asked something and nothing is still being built. */
    async settle(most = 150) { const asked = () => !e().performer.playing && !e().busy && (e().handles.count > 0 || e().held), ok = await this.pass(most, 20, asked); for (let calm = 0; calm < 6;) { await new Promise(r => setTimeout(r, 60)); e().step(1 / 30, false); calm = e().shop.owing ? 0 : calm + 1; } await this.pass(1.4); return ok; },
    /** One picture with every pass due, counted pass by pass. The river, the sun and a looking glass are not drawn afresh every time, so what a frame costs on the whole is less than that: `mean`. `worst` is all of them at once, which the stage takes care never happens while anybody plays. */
    cost() {
      const s = e().stage, r = s.renderer, was = r.renderBufferDirect, by = new Map(), m = s.means; if (!m?.suns) return {}; s.since.fill(99); s.foci.forEach(f => f.set(0, 9999, 0)); s.frame = -1; s.glasses.forEach(g => { g.since = 99; });
      r.renderBufferDirect = function (c, ...a) { const t = r.info.render.triangles, k = r.info.render.calls; was.call(r, c, ...a); const o = by.get(c) ?? [0, 0]; by.set(c, [o[0] + r.info.render.triangles - t, o[1] + r.info.render.calls - k]); };
      const turns = new Map(), N = 48; try { s.render(); for (const g of s.glasses) if (!by.has(g.cam) && g.wants(s.camera, 1)) s.lookInto(g); for (let i = 0; i < N * 2; i++) { const g = s.turn(); if (g) { g.since = 0; if (i >= N) turns.set(g.cam, (turns.get(g.cam) ?? 0) + 1); } } } finally { r.renderBufferDirect = was; } const every = c => c === s.water.cam ? Math.max(1, m.mirrorEvery) : s.glasses.some(g => g.cam === c) ? N / (turns.get(c) ?? 1) : Math.max(1, m.suns[s.suns.findIndex(q => q.shadow.camera === c)] ?? 1);
      let mean = 0, calls = 0, worst = 0; for (const [c, [t, k]] of by) { mean += t / every(c); calls += k / every(c); worst += t; } return { mean: Math.round(mean / 1000), often: Math.round(calls), worst: Math.round(worst / 1000), eye: Math.round((by.get(s.camera)?.[0] ?? 0) / 1000) };
    },
    draw() { e().step(1 / 1000, true); const i = e().stage.renderer.info; return { tris: Math.round(i.render.triangles / 1000), calls: i.render.calls, textures: i.memory.textures, shapes: i.memory.geometries, key: e().frame.view.key, place: e().performer.place }; },
    /** The same view for so many steps. Whatever goes up and down again from one to the next is a flicker; whatever moves on is not. */
    flicker(n, fps) {
      const gl = e().stage.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, grab = () => { e().step(1 / fps, true); const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }; let a = grab(), b = grab(), sum = 0, over = 0; const most = new Uint8ClampedArray(w * h);
      for (let k = 2; k < n; k++) { const c = grab(); for (let i = 0, p = 0; i < a.length; i += 4, p++) { const x = a[i] + a[i + 1] * 2 + a[i + 2], y = b[i] + b[i + 1] * 2 + b[i + 2], z = c[i] + c[i + 1] * 2 + c[i + 2], d = (y - x) * (z - y) < 0 ? Math.min(Math.abs(y - x), Math.abs(z - y)) / 4 : 0; sum += d; if (d > 10) over++; if (d > most[p]) most[p] = d; } a = b; b = c; }
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.min(255, most[(h - 1 - y) * w + x] * 6), i = (y * w + x) * 4; im.data[i] = v; im.data[i + 1] = v * .6; im.data[i + 2] = v * .3; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
      return { mean: sum / (w * h * (n - 2)), share: over / (w * h * (n - 2)), map: cv.toDataURL('image/png') };
    },
  };
};
async function one([id, screen]) {
  const v = VIEWS[id], s = SCREENS[screen], name = `${id}.${screen}`, ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, hasTouch: !!s.touch, isMobile: !!s.touch }), page = await ctx.newPage(), bad = []; page.on('pageerror', e => bad.push(e.message)); page.on('console', m => { if (m.type() === 'error') bad.push(m.text().slice(0, 200)); });
  try {
    await page.goto(`${url}?${v.q}&seed=1&silent&hand&tier=${tier}${more ? "&" + more : ""}`, { timeout: 180000 }); await page.waitForFunction(() => globalThis.everett?.frame, null, { timeout: 90000 }); await page.evaluate(TOOLS); if (!await page.evaluate(() => globalThis.looks.settle())) bad.push('nobody was asked anything');
    if (v.face || v.turn) await page.evaluate(async ({ face, turn }) => { const e = globalThis.everett; if (face) e.eye.attend(() => e.performer.sight(face), { rate: 5, hold: 60, force: true }); else { e.eye.yaw -= turn[0] * Math.PI / 180; e.eye.pitch += turn[1] * Math.PI / 180; } await globalThis.looks.pass(2.4); }, v);
    if (v.view) await page.evaluate(async view => { const app = globalThis.everett, set = app.set, was = set.update; app.view = view; /* What is near is what is near the camera, not the player it was borrowed from. */ set.update = function (dt, t, time, eye, ...more) { return was.call(this, dt, t, time, eye.clone().set(...view.at), ...more); }; await globalThis.looks.pass(.2); for (let i = 0; i < 400 && app.shop.owing; i++) { await globalThis.looks.pass(.1); await new Promise(r => setTimeout(r, 25)); } await globalThis.looks.pass(.2); }, v.view); if (v.run) await page.evaluate(n => globalThis.looks.pass(n), v.run); if (v.bare) await page.addStyleTag({ content: '#ui{visibility:hidden!important}' });
    const info = await page.evaluate(async () => { globalThis.looks.draw(); const e = globalThis.everett; for (let i = 0; i < 1200 && e.stage.waiting?.(); i++) { e.step(1 / 60, false); if (e.stage.tend) e.stage.tend(); else globalThis.looks.draw(); await new Promise(r => setTimeout(r, 50)); } for (let i = 0; i < 240 && e.stage.dark > .002; i++) { e.step(1 / 30, false); e.stage.tend(); await new Promise(r => setTimeout(r, 4)); } e.stage.around?.cut(); for (let i = 0; i < 7; i++) if (e.stage.around) e.stage.render(); return { ...globalThis.looks.draw(), ...globalThis.looks.cost() }; }); await page.screenshot({ timeout: 180000, path: join(out, name + '.png') });
    if (run) { for (let i = 0; i < run; i++) { await page.evaluate(f => globalThis.everett.step(1 / f, true), fps); await page.screenshot({ timeout: 180000, path: join(out, `${name}.run${String(i).padStart(3, '0')}.png`) }); } const f = await page.evaluate(([n, k]) => globalThis.looks.flicker(n, k), [Math.max(5, Math.min(12, run)), fps]); writeFileSync(join(out, name + '.flicker.png'), Buffer.from(f.map.split(',')[1], 'base64')); info.flicker = +f.mean.toFixed(3); info.flickers = +(f.share * 100).toFixed(3); }
    notes.push({ id, screen, ...info, bad }); console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(5), name.padEnd(26), info.mean ? `${info.mean}k a frame in ${info.often} calls (${info.eye}k of it for the eye, ${info.worst}k if all at once)` : `${info.tris}k in ${info.calls}`, info.place, info.flicker === undefined ? '' : `flicker ${info.flicker}, ${info.flickers}% of the picture`, bad.length ? 'ERRORS ' + bad.join(' | ') : '');
  } catch (e) { console.log(name, 'FAILED', e.message.split('\n')[0], bad.join(' | ')); notes.push({ id, screen, failed: e.message.split('\n')[0], bad }); } finally { await ctx.close(); }
}
await Promise.all(Array.from({ length: jobs }, async () => { for (let x; (x = todo.shift());) await one(x); })); await browser.close();
writeFileSync(join(out, 'notes.json'), JSON.stringify(notes.sort((a, b) => a.id < b.id ? -1 : 1), null, 1)); process.exitCode = notes.some(n => n.failed || n.bad.length) ? 1 : 0;

/** Before on the left, after on the right, one picture for each view that both have. */
function pair(before, after, to) {
  mkdirSync(to, { recursive: true }); for (const f of readdirSync(before).filter(f => /^[\w-]+\.\w+\.png$/.test(f) && !f.includes('.flicker') && existsSync(join(after, f)))) { let far = '?'; try { execFileSync('compare', ['-metric', 'RMSE', join(before, f), join(after, f), 'null:'], { stdio: 'pipe' }); far = '0'; } catch (e) { far = /\(([\d.e-]+)\)/.exec(String(e.stderr))?.[1] ?? '?'; } execFileSync('convert', [join(before, f), join(after, f), '+append', '-quality', '88', join(to, f.replace(/png$/, 'jpg'))]); console.log(f.padEnd(34), 'differs by', (Number(far) * 100).toFixed(1) + '%'); }
}
