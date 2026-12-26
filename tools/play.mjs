// Plays the real game in a real browser and keeps a record of what it saw.
//   node tools/play.mjs out "shot:open wait:4 shot:a pick:quay idle shot:lean" --size 1280x720 [--touch] [--url …] [--query tier=high]
// Steps: shot:name  wait:seconds  idle (until something is asked)  pick:id (turn, take hold, do it)  hold:id  yes  no  strike:0,30,170 (ms apart)
//        drag:dx,dy  key:Name  walk:keys,seconds  tap:x,y  text (print the captions so far)  where (print the camera)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

let chromium; try { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
const [, , out = '.', steps = 'shot:open', ...rest] = process.argv, flag = k => { const i = rest.indexOf('--' + k); return i < 0 ? undefined : rest[i + 1] ?? ''; }, has = k => rest.includes('--' + k);
const [w, h] = (flag('size') ?? '1280x720').split('x').map(Number), url = flag('url') ?? 'http://127.0.0.1:4180/', query = flag('query') ?? 'tier=high';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(flag('dpr') ?? 1), hasTouch: has('touch'), isMobile: has('touch'), reducedMotion: has('still') ? 'reduce' : 'no-preference' });
const errors = [], away = []; page.on('pageerror', e => errors.push('page: ' + e.message + '\n' + (e.stack ?? '').split('\n').slice(1, 4).join('\n'))); page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall')) errors.push(m.type() + ': ' + m.text()); }); page.on('request', r => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && u.host !== new URL(url).host) away.push(r.url()); });
const t0 = Date.now(); await page.goto(url + '?' + query); const say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
await page.waitForFunction(() => globalThis.everett?.frame, null, { timeout: 60000 });
const idle = async (ms = 120000) => { await page.waitForFunction(() => { const e = globalThis.everett; return e.drawn ? !e.performer.playing && !e.busy && (e.handles.count > 0 || e.held) : !e.busy; }, null, { timeout: ms, polling: 60 }); };
const count = async s => page.locator(s).count(), of = async id => `${await page.evaluate(() => globalThis.everett.drawn) ? '.handles' : '.read'} [data-id="${id}"], .grip [data-id="${id}"]`;
for (const step of steps.split(/\s+/).filter(Boolean)) {
  const [k, v = ''] = step.split(/:(.*)/s); try {
    if (k === 'shot') await page.screenshot({ path: `${out}/${v}.png` });
    else if (k === 'wait') await page.waitForTimeout(Number(v) * 1000);
    else if (k === 'idle') { await idle(); say('asked', await page.evaluate(() => globalThis.everett.frame.view.key + ' [' + globalThis.everett.frame.view.acts.map(a => a.id).join(' ') + ']')); }
    else if (k === 'pick') {
      await idle(); const b = await of(v), sure = await of(v + '!'), was = await page.evaluate(() => globalThis.everett.frame.view.key); for (let i = 0; i < 4 && await count(b); i++) { await page.locator(b).first().click({ force: true, noWaitAfter: true }); await page.waitForTimeout(900); if (await count(sure)) break; if (await page.evaluate(k => globalThis.everett.frame.view.key !== k || globalThis.everett.performer.playing, was)) break; }
      if (await count(sure)) { await page.waitForTimeout(500); if (has('hold')) await page.screenshot({ path: `${out}/hold-${v}.png` }); await page.locator(sure).first().click({ force: true }); }
      await page.waitForFunction(k => globalThis.everett.frame.view.key !== k || globalThis.everett.performer.playing, was, { timeout: 20000 }); say('did', v);
    } else if (k === 'hold') { await idle(); const b = await of(v), sure = await of(v + '!'); for (let i = 0; i < 4 && !await count(sure); i++) { await page.locator(b).first().click({ force: true }); await page.waitForTimeout(1200); } }
    else if (k === 'yes') await page.locator('.grip-yes, .r-act.held').first().click({ force: true });
    else if (k === 'no') await page.locator(await of('back')).first().click({ force: true });
    else if (k === 'strike') { const at = v.split(',').map(Number); const b = page.locator('.strike').first(), box = await b.boundingBox(); let last = 0; for (const t of at) { await page.waitForTimeout(t - last); last = t; await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.up(); } }
    else if (k === 'drag') { const [dx, dy] = v.split(',').map(Number); await page.mouse.move(w / 2, h / 2); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(w / 2 + dx * i / 8, h / 2 + dy * i / 8); await page.mouse.up(); }
    else if (k === 'key') await page.keyboard.press(v);
    else if (k === 'walk') { const [keys, s] = v.split(','); for (const c of keys) await page.keyboard.down(c); await page.waitForTimeout(Number(s) * 1000); for (const c of keys) await page.keyboard.up(c); }
    else if (k === 'tap') { const [x, y] = v.split(',').map(Number); if (has('touch')) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); }
    else if (k === 'text') console.log(await page.evaluate(() => globalThis.everett.drawn ? globalThis.everett.captions.history.map(h => (h.who ? h.who + ': ' : h.kind === 'hear' ? '♪ ' : '') + h.text).join('\n') : document.querySelector('.read-page').innerText));
    else if (k === 'where') say(await page.evaluate(() => { const e = globalThis.everett; return JSON.stringify({ at: e.eye.at.toArray().map(x => +x.toFixed(2)), yaw: +(e.eye.yaw + e.eye.body.deck.ry).toFixed(2), pitch: +e.eye.pitch.toFixed(2), body: e.eye.body.id, stance: e.eye.stance, t: +e.performer.t.toFixed(2), missing: [...e.set.missing], info: e.stage?.renderer.info.render, frames: e.frames, tier: e.stage?.tier }); }));
    else if (k === 'eval') say(JSON.stringify(await page.evaluate(v)));
    else throw new Error('no such step');
  } catch (e) { say('FAILED', step, e.message.split('\n')[0]); errors.push(step + ': ' + e.message.split('\n')[0]); await page.screenshot({ path: `${out}/failed.png` }); break; }
}
if (errors.length) console.log('ERRORS\n' + [...new Set(errors)].slice(0, 12).join('\n')); if (away.length) console.log('REQUESTS AWAY\n' + away.join('\n')); console.log(errors.length || away.length ? 'not clean' : 'clean: no errors, no requests to other hosts');
await browser.close(); process.exitCode = errors.length || away.length ? 1 : 0;
