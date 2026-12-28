// Takes the same pictures of the running game every time, so a change can be seen instead of argued about.
//   node tools/look.mjs out [names…|all] [--screen desk,phone] [--tier high] [--jobs 2] [--url http://127.0.0.1:4181/]
//     --run 12        also twelve consecutive steps of each view, and a map of whatever flickers between them
//     --fps 30        how long one of those steps is
//     --query a=b     anything more for the address
//   node tools/look.mjs --pair before after sheet-folder     the two side by side, with how much changed
// The clock is moved by hand in even steps, so a slow machine takes the same picture as a fast one. It says nothing about speed.
import { chromium } from 'playwright';
import { angle, slow } from './gl.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SCREENS, VIEWS } from './views.mjs';
import { TOOLS } from './frames.mjs';
import { yearOf } from '../src/core/clock.ts';
import { chained, shutUp } from '../src/render/pieces/yard/plan.ts';

const args = process.argv.slice(2), flag = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] ?? ''; };
if (args[0] === '--pair') { pair(args[1], args[2], args[3]); process.exit(0); }
const plain = args.filter((a, i) => !a.startsWith('--') && !(i && args[i - 1].startsWith('--'))), [out = 'look', ...names] = plain, ids = !names.length || names[0] === 'all' ? Object.keys(VIEWS) : names.flatMap(n => VIEWS[n] ? [n] : Object.keys(VIEWS).filter(k => k.startsWith(n)));
const url = flag('url', 'http://127.0.0.1:4181/'), tier = flag('tier', 'high'), jobs = Number(flag('jobs', '2')), run = Number(flag('run', '0')), fps = Number(flag('fps', '30')), screens = flag('screen', 'desk').split(','), more = flag('query', '');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: [...angle] }), todo = ids.flatMap(id => screens.map(s => [id, s])), t0 = Date.now(), notes = [];

async function one([id, screen]) {
  const v = VIEWS[id], s = SCREENS[screen], name = `${id}.${screen}`, ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, hasTouch: !!s.touch, isMobile: !!s.touch }), page = await ctx.newPage(), bad = []; page.on('pageerror', e => bad.push(e.message)); page.on('console', m => { if (m.type() === 'error') bad.push(m.text().slice(0, 200)); });
  try {
    const query = new URLSearchParams(`${v.q}&silent&hand&tier=${tier}${more ? '&' + more : ''}`);
    if (!query.has('seed')) query.set('seed', '1');
    await page.goto(`${url}?${query}`, { timeout: slow || 180000 }); await page.waitForFunction(() => globalThis.everett?.frame, null, { timeout: slow || 90000 }); await page.evaluate(TOOLS); if (!await page.evaluate(() => globalThis.looks.settle())) bad.push('nobody was asked anything');
    if (v.face || v.turn) await page.evaluate(async ({ face, turn }) => { const e = globalThis.everett; if (face) e.eye.attend(() => e.performer.sight(face), { rate: 5, hold: 60, force: true }); else { e.eye.yaw -= turn[0] * Math.PI / 180; e.eye.pitch += turn[1] * Math.PI / 180; } await globalThis.looks.pass(2.4); }, v);
    if (v.view) await page.evaluate(async view => { const app = globalThis.everett, set = app.set, was = set.update; app.view = view; /* What is near is what is near the camera, not the player it was borrowed from. */ set.update = function (dt, t, time, eye, ...more) { return was.call(this, dt, t, time, eye.clone().set(...view.at), ...more); }; await globalThis.looks.pass(.2); for (let i = 0; i < 400 && app.shop.owing; i++) { await globalThis.looks.pass(.1); await new Promise(r => setTimeout(r, 25)); } await globalThis.looks.pass(.2); }, v.view); if (v.run) await page.evaluate(n => globalThis.looks.pass(n), v.run); if (v.bare) await page.addStyleTag({ content: '#ui{visibility:hidden!important}' });
    const info = await page.evaluate(async () => { globalThis.looks.draw(); const e = globalThis.everett; for (let i = 0; i < 1200 && e.stage.waiting?.(); i++) { e.step(1 / 60, false); if (e.stage.tend) e.stage.tend(); else globalThis.looks.draw(); await new Promise(r => setTimeout(r, 50)); } for (let i = 0; i < 240 && e.stage.dark > .002; i++) { e.step(1 / 30, false); e.stage.tend(); await new Promise(r => setTimeout(r, 4)); } e.stage.around?.cut(); for (let i = 0; i < 7; i++) if (e.stage.around) e.stage.render(); const camera = e.stage.camera;
      return {
        ...globalThis.looks.draw(), ...globalThis.looks.cost(),
        version: document.querySelector('meta[name=everett]')?.content,
        seed: new URLSearchParams(location.search).get('seed'),
        tier: e.stage.tier, scale: e.stage.scale, dpr: devicePixelRatio,
        viewport: [innerWidth, innerHeight], clock: e.performer.t,
        camera: { at: camera.position.toArray(), rotation: camera.quaternion.toArray(), fov: camera.fov },
        works: e.set.record?.get('hangar'),
        yard: Object.fromEntries(['hangar', 'yardGate'].map(id => {
          const key = e.set.now_?.(id)?.made;
          return [id, key ? JSON.parse(key)[0] : null];
        })),
      };
    });
    info.year = yearOf(info.clock);
    if (v.year !== undefined && v.year !== info.year) bad.push(`Expected year ${v.year}, reached ${info.year}`);
    if (v.shut !== undefined) {
      if (v.shut !== info.works?.shut) bad.push('Unexpected works record ' + JSON.stringify(info.works));
      for (const [piece, opt] of Object.entries(info.yard)) {
        if (!opt || shutUp(opt) !== v.shut || chained(opt) !== (v.shut && !!info.works?.boards)) bad.push(piece + ' disagrees with the record ' + JSON.stringify(opt));
      }
    }
    await page.screenshot({ timeout: slow || 180000, path: join(out, name + '.png') });
    if (run) { for (let i = 0; i < run; i++) { await page.evaluate(f => globalThis.everett.step(1 / f, true), fps); await page.screenshot({ timeout: slow || 180000, path: join(out, `${name}.run${String(i).padStart(3, '0')}.png`) }); } const f = await page.evaluate(([n, k]) => globalThis.looks.flicker(n, k), [Math.max(5, Math.min(12, run)), fps]); writeFileSync(join(out, name + '.flicker.png'), Buffer.from(f.map.split(',')[1], 'base64')); info.flicker = +f.mean.toFixed(3); info.flickers = +(f.share * 100).toFixed(3); }
    notes.push({ id, screen, browser: 'Chromium ' + browser.version(), run, fps, ...info, bad }); console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(5), name.padEnd(26), info.mean ? `${info.mean}k a frame in ${info.often} calls (${info.eye}k of it for the eye, ${info.worst}k if all at once)` : `${info.tris}k in ${info.calls}`, info.place, info.flicker === undefined ? '' : `flicker ${info.flicker}, ${info.flickers}% of the picture`, bad.length ? 'ERRORS ' + bad.join(' | ') : '');
  } catch (e) { console.log(name, 'FAILED', e.message.split('\n')[0], bad.join(' | ')); notes.push({ id, screen, failed: e.message.split('\n')[0], bad }); } finally { await ctx.close(); }
}
await Promise.all(Array.from({ length: jobs }, async () => { for (let x; (x = todo.shift());) await one(x); })); await browser.close();
writeFileSync(join(out, 'notes.json'), JSON.stringify(notes.sort((a, b) => a.id < b.id ? -1 : 1), null, 1)); process.exitCode = notes.some(n => n.failed || n.bad.length) ? 1 : 0;

/** Before on the left, after on the right, one picture for each view that both have. */
function pair(before, after, to) {
  mkdirSync(to, { recursive: true }); for (const f of readdirSync(before).filter(f => /^[\w-]+\.\w+\.png$/.test(f) && !f.includes('.flicker') && existsSync(join(after, f)))) { let far = '?'; try { execFileSync('compare', ['-metric', 'RMSE', join(before, f), join(after, f), 'null:'], { stdio: 'pipe' }); far = '0'; } catch (e) { far = /\(([\d.e-]+)\)/.exec(String(e.stderr))?.[1] ?? '?'; } execFileSync('convert', [join(before, f), join(after, f), '+append', '-quality', '88', join(to, f.replace(/png$/, 'jpg'))]); console.log(f.padEnd(34), 'differs by', (Number(far) * 100).toFixed(1) + '%'); }
}
