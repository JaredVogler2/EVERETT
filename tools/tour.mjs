// Walks through one scene in a real browser, taking whatever each person would
// do if nobody were playing them, and pastes what it saw onto one sheet.
//   node tools/tour.mjs out.png --from gus1 [--asks 12] [--do 2:yes,5:left] [--size 640x360] [--url …] [--mid] [--query tier=high]
// --mid also takes a picture halfway through each run of beats. --pre 'flags as JSON' is not possible here: use tools/tell.ts for that.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let chromium; try { ({ chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
const [, , out = 'tour.png', ...rest] = process.argv, flag = (k, d) => { const i = rest.indexOf('--' + k); return i < 0 ? d : rest[i + 1] ?? ''; }, has = k => rest.includes('--' + k);
const [w, h] = flag('size', '640x360').split('x').map(Number), url = flag('url', 'http://127.0.0.1:4180/'), most = Number(flag('asks', '12')), want = new Map((flag('do', '') || '').split(',').filter(Boolean).map(x => x.split(':'))), dir = flag('keep', '') || mkdtempSync(join(tmpdir(), 'tour-'));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: has('still') ? 'reduce' : 'no-preference' });
const errors = []; page.on('pageerror', e => errors.push('page: ' + e.message + ' ' + (e.stack ?? '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a), shots = [];
const shot = async name => { const f = `${dir}/${String(shots.length).padStart(3, '0')}-${name.replace(/[^\w.-]/g, '_')}.png`; await page.screenshot({ path: f }); shots.push([f, name]); };
await page.goto(`${url}?${flag('query', 'tier=high')}&rush=${flag('rush', '6')}&from=${flag('from', 'nell')}`); await page.waitForFunction(() => globalThis.everett?.frame, null, { timeout: 60000 });
const end = t0 + Number(flag('seconds', '62')) * 1000;
for (let i = 0; i < most && Date.now() < end; i++) try {
  if (has('mid')) { await page.waitForTimeout(Number(flag('after', '2600'))); if (await page.evaluate(() => globalThis.everett.performer.playing)) await shot(`${i} mid`); }
  try { await page.waitForFunction(() => { const e = globalThis.everett; return !e.performer.playing && !e.busy && e.handles.count > 0; }, null, { timeout: Math.max(4000, end + 4000 - Date.now()), polling: 80 }); } catch { say('stuck', await page.evaluate(() => JSON.stringify({ playing: globalThis.everett.performer.playing, place: globalThis.everett.performer.place, key: globalThis.everett.frame.view.key }))); await shot(`${i} stuck`); break; }
  const now = await page.evaluate(() => { const e = globalThis.everett, v = e.frame.view, i = e.stage.renderer.info.render; return { key: v.key, place: v.stage.place, year: Math.floor(v.t / 525600), acts: v.acts.map(a => a.id + (a.meta ? '*' : '')), missing: [...e.set.missing], tris: Math.round(i.triangles / 1000), calls: i.calls, cast: [...e.actors.cast.keys()].length }; });
  await page.waitForTimeout(500); await shot(`${i} ${now.key}`); say(now.key, '@' + now.place, `y${now.year}`, `${now.tris}k/${now.calls}`, `${now.cast} people`, '[' + now.acts.join(' ') + ']', now.missing.length ? 'MISSING ' + now.missing.join(' ') : '');
  const pick = await page.evaluate(([i, want]) => { const e = globalThis.everett, v = e.frame.view, a = v.acts.find(a => a.id === want) ?? v.acts.find(a => !a.off && !a.meta && a.id === globalThis.everett.suggested) ?? v.acts.filter(a => !a.off && !a.meta)[i % 2 ? v.acts.filter(a => !a.off && !a.meta).length - 1 : 0]; if (!a) return null; void e.submit(a, a.play === 'bell' || a.play === 'knock' ? { beats: [0, 34, 176] } : undefined); return a.id; }, [i, want.get(String(i)) ?? want.get(now.key.split('/').pop())]);
  if (!pick) break; await page.waitForTimeout(120);
} catch (e) { errors.push(e.message.split('\n')[0]); break; }
if (errors.length) console.log('ERRORS\n' + [...new Set(errors)].slice(0, 8).join('\n'));
await browser.close(); if (shots.length) execFileSync('montage', [...shots.flatMap(([f, n]) => ['-label', n, f]), '-tile', flag('cols', '3') + 'x', '-geometry', '+4+4', '-background', '#15191d', '-fill', '#ddd', '-font', 'DejaVu-Sans', '-pointsize', '11', out]); say('sheet', out);
