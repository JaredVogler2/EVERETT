#!/usr/bin/env node
// Whether it matters to the town how fast the machine is, or how often somebody
// stops. One evening is answered the same way, at the same moment of the game
// after each question, on five clocks: sixty, thirty and ten steps a second, a
// ragged one that stumbles, and one where the pause is opened and closed in the
// middle of people talking. Every answer has to leave the same world, and
// everything said has to have been said in the same order.
//   node tools/clock-check.mjs [--site dir] [--draw] [--keep file.json] [--clocks 60,10,ragged]
//   Add --evening sail,give,leave to check any of the eight crossings.
// Without --draw no picture is made, which changes nothing about the clock.
import { chromium } from 'playwright';
import { EIGHT } from '../src/core/evening.ts';
import { angle, slow } from './gl.mjs';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';


const flag = k => process.argv.includes('--' + k) ? process.argv[process.argv.indexOf('--' + k) + 1] ?? '' : '', repo = fileURLToPath(new URL('..', import.meta.url)), scratch = mkdtempSync(join(tmpdir(), 'everett-clock-'));
const evening = flag('evening') || 'wait,keep,leave';
assert.ok(EIGHT.some(c => [c.pilot, c.runner, c.driver].join() === evening), 'Unknown evening ' + evening);
const [pilot, runner, driver] = evening.split(',');
let site = flag('site') && resolve(flag('site')); if (!site) { const { build } = await import('vite'); site = join(scratch, 'site'); await build({ root: repo, logLevel: 'error', build: { outDir: site, emptyOutDir: true } }); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = createServer((q, r) => { const f = join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'); if (!f.startsWith(site) || !existsSync(f) || !statSync(f).isFile()) return void r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); });
await new Promise(d => server.listen(0, '127.0.0.1', d));
const browser = await chromium.launch({ args: angle });

/** What is answered: these three, and otherwise what whoever it is would do. And how many tenths of a second after the question, one after another. The same for every clock. */
console.log('Chromium', browser.version(), evening);
const TOLD = { 'nell/bell': pilot, 'kit/token': runner, 'ruth/gate': driver }, TENTHS = [21, 34, 12, 55, 87, 15, 9, 64, 71, 18, 6, 27];
/** Runs in the page: moves the clock by hand, one step at a time, until there is a question, and waits for the worker in between. */
const live = async ({ told, tenths: list, clock, draw }) => {
  const e = everett, out = [], naps = [], rest = () => new Promise(r => setTimeout(r, 0)); let n = 0, spent = 0, steps = 0;
  // The ragged one has a stutter in it that is the same every time, so that a failure can be had again.
  const next = () => { n++; if (clock === 'ragged') return [1 / 60, 1 / 60, 1 / 24, 1 / 75, .1, 1 / 60, 1 / 33, 1 / 144][n * 7 % 8]; return clock === 'paused' ? 1 / 30 : 1 / clock; };
  const step = async () => { e.step(next(), draw && steps % 40 === 0); steps++; if (steps % 6 === 0) await rest(); };
  const ready = () => !!e.frame && !e.performer.playing && !e.busy && e.handles.count > 0;
  // Along and across. How high they ride is only the swell, which is drawn by the clock on the wall.
  const places = () => Object.fromEntries(['ferry', 'bus', 'launch'].map(k => { const g = e.set.bodies[k].group; return [k, g.visible ? [g.position.x, g.position.z].map(v => +v.toFixed(2)) : null]; }));
  for (let k = 0; ; k++) {
    const tenths = list[k % list.length];
    let nap = 0; for (let i = 0; !ready(); i++) {
      if (i > 60_000) throw new Error('never got to a question after ' + JSON.stringify(out.at(-1)));
      // While the worker thinks this clock stands still. How long that takes is the machine's business, and the picture would run on by as much.
      if (e.busy) { await new Promise(r => setTimeout(r, 4)); continue; } await step();
      // Down and up again, twice in every scene, with somebody in the middle of a sentence.
      if (clock === 'paused' && e.performer.playing && i % 97 === 60 && nap < 2) { nap++; naps.push(e.frame.view.key); const t = e.performer.t, p = e.pulse.now; e.setDown(true); await new Promise(r => setTimeout(r, 40)); if (e.performer.t !== t || e.pulse.now !== p) throw new Error('something moved while it was paused'); e.setDown(false); }
    }
    const v = e.frame.view, asked = e.pulse.now; out.push({ key: v.key, t: v.t, digest: await e.link.ask({ k: 'digest' }), acts: v.acts.filter(a => !a.off && !a.meta).map(a => a.id).join(), stands: places(), said: e.captions.history.length }); const mine = out.at(-1);
    if (v.key.startsWith('under/')) break; const id = told[v.key] ?? await e.link.ask({ k: 'habit' }), act = v.acts.find(a => a.id === id); if (!act) throw new Error(`${v.key} does not offer ${id}`); while (e.pulse.now - asked < tenths / 10 - 1e-9) { const left = tenths / 10 - (e.pulse.now - asked), dt = Math.min(next(), left); e.step(dt, false); steps++; if (steps % 40 === 0) await rest(); } mine.rest = places(); mine.late = +(e.performer.t ?? 0); spent += tenths; void e.submit(act); await rest();
  }
  const { doc } = await e.link.ask({ k: 'save' });
  const log = doc.branches.find(b => b.id === doc.here).log;
  for (const [key, action] of Object.entries(told)) {
    if (!log.some(c => c.k === key && c.a === action)) throw Error('Did not play ' + key + '=' + action);
  }
  return { out, naps, steps, waited: spent, log, said: e.captions.history.map(h => `${h.kind ?? ''}|${h.who ?? ''}|${h.text}`) };
};
const runs = {}, clocks = flag('clocks') ? flag('clocks').split(',').map(c => Number(c) || c) : [60, 30, 10, 'ragged', 'paused'], T0 = Date.now(); let failed = 0;
for (const clock of clocks) {
  const t0 = Date.now(), page = await (await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: .5 })).newPage(), gripes = []; page.on('pageerror', e => gripes.push(e.message)); page.on('console', m => m.type() === 'error' && gripes.push(m.text()));
  if (slow) page.setDefaultTimeout(slow);
  try { await page.goto(`http://127.0.0.1:${server.address().port}/?hand&tier=low&silent&seed=1`); await page.waitForFunction(() => globalThis.everett?.frame && everett.drawn !== undefined, null, { timeout: slow || 120_000, polling: 50 }); runs[clock] = await page.evaluate(live, { told: TOLD, tenths: TENTHS, clock, draw: process.argv.includes('--draw') }); assert.deepEqual(gripes, []); console.log(`      ${String(clock).padEnd(7)} ${runs[clock].steps} steps, ${runs[clock].out.length} questions, ${runs[clock].said.length} things said${runs[clock].naps.length ? `, stopped ${runs[clock].naps.length} times` : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s, world ${runs[clock].out.at(-1).digest}`); }
  catch (e) { failed++; console.log(`FAIL  ${clock}: ${e.message.split('\n').slice(0, 4).join('\n      ')}\n      ${gripes.slice(0, 4).join('\n      ')}`); } finally { await page.context().close(); }
}
const same = (what, of) => { const first = runs[clocks[0]]; if (!first) return; for (const c of clocks.slice(1)) { if (!runs[c]) continue; try { assert.deepEqual(of(runs[c]), of(first)); } catch (e) { failed++; console.log(`FAIL  ${what}: ${c} against ${clocks[0]}\n      ${e.message.split('\n').slice(2, 16).join('\n      ')}`); continue; } console.log(`ok    ${what}: ${c} against ${clocks[0]}`); } };
same('the world after every answer, bit for bit', r => r.out.map(o => [o.key, o.t, o.digest, o.acts])); same('what is written down of it', r => r.log); same('what was said, in what order', r => r.said);
// The picture has a clock of its own. It runs on while people speak and while somebody thinks, as far as .85 of a minute past the minute it is, and there
// it stands still (src/play/performer.ts, limit). With longer steps it gets further, because everything said takes a whole number of steps. So this looks at
// two things: that it never leaves its minute, and that a boat drawn later is further on by no more than it goes in that time. Nothing in the rules reads it.
for (const c of clocks.slice(1)) {
  const a = runs[clocks[0]], b = runs[c]; if (!a || !b) continue; let late = 0, far = 0; const bad = [];
  b.out.forEach((o, i) => { const q = a.out[i]; if (!o.rest || !q?.rest) return; const s = Math.abs(o.late - q.late) * 60; late = Math.max(late, s); for (const [k, most] of [['ferry', 1.5], ['launch', 3], ['bus', 8]]) { const x = o.rest[k], y = q.rest[k]; if (!x !== !y) { bad.push(`${o.key} ${k}`); continue; } if (!x) continue; const d = Math.hypot(x[0] - y[0], x[1] - y[1]); far = Math.max(far, d); if (d > .02 + s * most) bad.push(`${o.key} ${k} ${d.toFixed(2)} m`); } });
  for (const o of [...a.out, ...b.out]) if (o.rest && (o.late < o.t - 1e-6 || o.late > o.t + .85 + 1e-6)) bad.push(`${o.key} is drawn ${((o.late - o.t) * 60).toFixed(1)} s past its minute`);
  const ok = !bad.length; if (!ok) failed++; console.log(`${ok ? 'ok   ' : 'FAIL '} what is drawn is where that minute has it: ${c} against ${clocks[0]}, at most ${late.toFixed(1)} s of the evening apart and ${far.toFixed(2)} m${bad.length ? ': ' + bad.slice(0, 4).join(', ') : ''}`);
}
if (flag('keep')) writeFileSync(flag('keep'), JSON.stringify(runs, null, 1)); await browser.close(); server.closeAllConnections(); server.close(); rmSync(scratch, { recursive: true, force: true });
console.log(`${failed ? failed + ' failed' : 'all the same'}, ${((Date.now() - T0) / 1000).toFixed(0)} s. Chromium, ${process.argv.includes('--draw') ? 'sampled frames drawn' : 'clock advanced without drawing frames'}.`); process.exit(failed ? 1 : 0);
