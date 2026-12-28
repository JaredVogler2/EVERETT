#!/usr/bin/env node
// Plays the built game the way a visitor does, with the outside world cut off.
// Every press goes through a real button, by key or by finger. A press that
// nothing comes of, a page that complains, and anything asked of another
// machine all fail it.
//   node tools/smoke.mjs                 builds the game into an empty folder and plays it, under three minutes
//   node tools/smoke.mjs --site dir      plays a build that is already there
//   node tools/smoke.mjs --force-offline  also force Playwright offline even if it blocks local Blob reads
//   node tools/smoke.mjs --only touch    the parts whose name holds that word
//   node tools/smoke.mjs --shots dir     and keeps a picture of the end of every part
//   node tools/smoke.mjs --crossings --jobs 1  play the eight evenings on stage by touch, or add --keys for keyboard
//   node tools/smoke.mjs --long          the long one: also all twelve afternoons and three of Gus's days, every answer pressed. Nobody has timed it yet
// The rules have a long one of their own: node tools/hostile.ts --seeds 1-100 --years 30.
//   node tools/smoke.mjs --browser webkit --jobs 1     one part at a time, in Playwright WebKit
// This checks interaction and state, not frame rate or physical device compatibility.
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';
import { EIGHT } from '../src/core/evening.ts';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { cpus, tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';


const has = k => process.argv.includes('--' + k), flag = k => has(k) ? process.argv[process.argv.indexOf('--' + k) + 1] ?? '' : '';
const engine = flag('browser') || 'chromium', jobs = Number(flag('jobs') || 2);
if (!['chromium', 'webkit'].includes(engine) || !Number.isSafeInteger(jobs) || jobs < 1) throw Error('Choose chromium or webkit and a positive number of jobs.');
const only = flag('only'), shots = flag('shots'), long = has('long'), repo = fileURLToPath(new URL('..', import.meta.url)), scratch = mkdtempSync(join(tmpdir(), 'everett-smoke-')), began = Date.now(), PATIENCE = slow || 120_000;
if (shots) mkdirSync(shots, { recursive: true });

// ---- a host: the built files and nothing else, at the root and further down
let site = flag('site') && resolve(flag('site'));
if (!site) { const { build } = await import('vite'), { precache } = await import('./precache.mjs'); site = join(scratch, 'site'); await build({ root: repo, logLevel: 'error', build: { outDir: site, emptyOutDir: true } }); await precache(site); }
const TYPES = { '.txt': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }, packed = new Map(), asked = { files: new Set(), missing: [] }, DOWN = '/some/where/else/';
const files = (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (path.startsWith(DOWN)) path = '/' + path.slice(DOWN.length); const file = join(site, path.slice(1) || 'index.html');
  if (!file.startsWith(site) || !existsSync(file) || !statSync(file).isFile()) { asked.missing.push(path); res.writeHead(404).end('nothing here'); return; }
  asked.files.add(path); if (!packed.has(file)) packed.set(file, gzipSync(readFileSync(file), { level: 1 })); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-encoding': 'gzip', 'cache-control': 'no-cache' }).end(packed.get(file));
};
async function listen() {
  const server = createServer(files);
  await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done));
  return { server, base: 'http://127.0.0.1:' + server.address().port + '/' };
}
async function unplug(server) {
  await new Promise((done, fail) => {
    server.close(e => e ? fail(e) : done());
    server.closeAllConnections();
  });
}
const host = await listen();
// No name but this machine's can be looked up, so a request that gets past the check below still arrives nowhere.
const browser = engine === 'webkit'
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE || undefined })
  : await chromium.launch({ args: [...angle, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- a visitor
/** Runs in the page. It looks, it waits, and it never presses anything. A frame takes a third of a second in software, so the waiting is done in here and not by asking over and over. */
const looks = () => {
  const drawn = () => everett.drawn, view = () => everett.frame.view, seen = e => { const r = e?.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility === 'visible'; };
  const pin = id => [...document.querySelectorAll(drawn() ? '.handles [data-id]' : '.read-acts [data-id]')].find(e => e.dataset.id === id && seen(e)) ?? null, yes = () => [...document.querySelectorAll('.grip .grip-yes, .read-acts .grip-yes')].find(seen) ?? null;
  const until = (test, ms) => new Promise(done => { const t = performance.now(), look = () => { if (test()) done(true); else if (performance.now() - t > ms) done(false); else setTimeout(look, 30); }; look(); });
  const at = globalThis.at = {
    until, pin, yes,
    ready() { const e = globalThis.everett; return !!e?.frame && !e.down && (e.drawn ? !e.performer.playing && !e.busy && (e.handles.count > 0 || e.held) : !e.busy); },
    now() { const v = view(); return { key: v.key, length: everett.frame.length, scene: v.scene, desk: !!everett.frame.desk, place: v.stage.place, acts: v.acts.filter(a => !a.off).map(a => ({ id: a.id, meta: a.meta ?? '' })) }; },
    /** Everything a press could have changed. */
    state() { const e = everett, d = document.querySelector('dialog[open]'), v = e.frame && view(); return JSON.stringify([v?.key, e.frame?.length, e.drawn && e.performer.playing, e.busy, e.drawn ? [e.eye.yaw.toFixed(2), e.eye.pitch.toFixed(2), e.eye.at.x.toFixed(1), e.eye.at.z.toFixed(1)] : 0, e.down, JSON.stringify(e.settings), ...['.grip', '#door', '.notice', '.read-acts', '.told'].map(s => document.querySelector(s)?.innerText), d?.dataset.at, d?.innerText, [...(d ?? document).querySelectorAll('input')].map(i => i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value), [...document.querySelectorAll('details')].map(x => x.open)]); },
    /** What there is to press for this answer: the thing itself, or the button that goes through with it. */
    next(id) { const y = yes(), e = y ?? pin(id); if (!e) return null; if (!y) e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { sure: !!y, long: !!y && y.classList.contains('strike'), x: r.left + r.width / 2, y: r.top + r.height / 2, tabs: at.tabs(e) }; },
    /** How often Tab has to be pressed to get there from here. */
    tabs(e) { const all = [...document.querySelectorAll('button, input, summary, a[href], [tabindex]')].filter(x => x.tabIndex >= 0 && !x.disabled && seen(x) && !(x.type === 'radio' && !x.checked && x !== document.activeElement && [...document.querySelectorAll('input[type=radio]')].some(y => y.name === x.name && y.checked)) && getComputedStyle(x).visibility !== 'hidden' && !x.closest('[inert]')), to = all.indexOf(e), from = document.activeElement; if (from === e) return 0; if (all.includes(from)) return (to - all.indexOf(from) + all.length) % all.length; const before = all.filter(x => x.compareDocumentPosition(from) & Node.DOCUMENT_POSITION_FOLLOWING).length; return from === document.body ? to + 1 : ((to - before + all.length) % all.length) + 1; },
    /** There is no graphics card here and a picture takes a third of a second, so most of them are not drawn. Every question is, at least once, and one frame in twenty between them. The clock, the people and the buttons go on as ever. */
    spare(stage) { const draw = stage.render.bind(stage); let n = 0, last = ''; stage.spared = true; stage.render = () => { const q = at.ready() ? view().key + everett.frame.length : ''; if (n++ % 20 === 0 || q !== last) { last = q; draw(); } }; },
    async whole() { const e = everett; return { digest: await e.link.ask({ k: 'digest' }), doc: (await e.link.ask({ k: 'save' })).doc }; },
  };
  setInterval(() => { const s = globalThis.everett?.stage; if (s && !s.spared) at.spare(s); }, 25);
};
const visitor = async (name, { size = [360, 640], touch = false, path = '/', base = host.base, ...more } = {}) => {
  // Drawn at half the size: there is no graphics card here, and nobody is looking at this one.
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: shots ? 1 : .5, hasTouch: touch, isMobile: touch, acceptDownloads: true, ...more }), gripes = [], away = []; await ctx.addInitScript(looks);
  ctx.on('page', p => { p.on('pageerror', e => gripes.push('page error: ' + e.message)); p.on('crash', () => gripes.push('the page crashed')); p.on('requestfailed', r => gripes.push(`not there: ${r.url().replace(base, '/')} ${r.failure()?.errorText ?? ''}`)); p.on('console', m => { if (m.type() === 'error') gripes.push('console: ' + m.location().url.replace(base, '/') + ' ' + m.text().slice(0, 240)); }); });
  if (has('closely')) {
    ctx.on('requestfailed', r => console.log('        failed', r.url().replace(base, '/'), r.failure()?.errorText));
    ctx.on('console', m => { if (m.type() === 'error') console.log('        console', m.location().url.replace(base, '/'), m.text().slice(0, 240)); });
  }
  ctx.on('request', r => { if (/^(https?|wss?):/.test(r.url()) && !r.url().startsWith(base)) away.push(r.url()); });
  const v = { name, ctx, touch, gripes, away, presses: 0, page: null }; v.open = async (query = '') => { const p = v.page = await ctx.newPage(); p.setDefaultTimeout(PATIENCE); await p.goto(base + path.slice(1) + '?tier=low&silent&rush=40' + query); return p; };
  return v;
};
const state = p => p.evaluate(() => at.state()), ready = async p => { if (!await p.evaluate(ms => at.until(at.ready, ms), PATIENCE)) throw new Error(`never ready: ${JSON.stringify(await p.evaluate(() => ({ playing: everett.performer?.playing, busy: everett.busy, down: everett.down, handles: everett.handles?.count, key: everett.frame?.view.key })))}`); }, now = p => p.evaluate(() => at.now());
/** By finger: tap the middle of it. By key: Tab as often as it takes, and Enter. */
async function to(v, p, spot, name) {
  v.presses++; if (v.touch) { await p.touchscreen.tap(spot.x, spot.y); return; }
  // Where Tab goes on from is only known for certain once it has gone somewhere, so it looks again after the first try.
  const there = () => p.evaluate(n => { const e = n.id ? at.yes() ?? at.pin(n.id) : [...document.querySelectorAll(n.css)].find(x => !n.text || x.textContent.trim().startsWith(n.text)); return e ? at.tabs(e) : -1; }, name); let left = spot.tabs, tries = 0;
  for (; left && tries < 4; tries++) { for (let i = 0; i < Math.max(1, left); i++) await p.keyboard.press('Tab'); left = await there(); } if (left) throw new Error(`Tab did not get to ${name.id ?? name.css + ' ' + (name.text ?? '')} but to ${await p.evaluate(() => document.activeElement?.outerHTML.slice(0, 160))}`);
  await p.keyboard.press(await p.evaluate(() => document.activeElement.type === 'checkbox') ? 'Space' : 'Enter');
}
/** One answer, through whatever stands between a hand and the thing it wants: turning to it, taking hold of it, doing it. */
async function answer(v, p, id) {
  await ready(p); const was = await now(p), t = Date.now(), moved = (was, id, sure, ms) => at.until(() => { const n = at.now(); return n.key !== was.key || n.length !== was.length || everett.drawn && (everett.performer.playing || everett.busy) || !sure && !!at.yes(); }, ms).then(() => { const n = at.now(); return n.key !== was.key || n.length !== was.length || everett.drawn && everett.performer.playing; });
  if (shots && trials && ['nell/bell', 'kit/token', 'ruth/gate', 'wren/knock'].includes(was.key)) {
    const name = (v.name + '-' + was.key).replace(/\W+/g, '-');
    await p.screenshot({ path: join(shots, name + '.png') });
  }
  for (;;) {
    if (await p.evaluate(w => { const n = at.now(); return n.key !== w.key || n.length !== w.length; }, was)) break; if (Date.now() - t > (slow || 60_000)) throw new Error(`nothing came of ${was.key} ${id}, ${await state(p)}`); const spot = await p.evaluate(id => at.next(id), id); if (!spot) { await sleep(100); continue; }
    // A bell or a wheel that has been started is left to finish by itself, as it would for anybody.
    await to(v, p, spot, { id }); if (has('closely')) console.log('        ', id, JSON.stringify(spot), (await state(p)).slice(0, 260)); if (await p.evaluate(`(${moved})(${JSON.stringify(was)}, ${JSON.stringify(id)}, ${spot.sure}, ${spot.long ? 6000 : 900})`)) break;
  }
  await ready(p); if (has('slowly')) console.log(`      ${((Date.now() - began) / 1000).toFixed(1).padStart(6)}  ${v.name}  ${was.key} ${id}, ${((Date.now() - t) / 1000).toFixed(1)} s`); return was.key + ':' + id;
}
/** Any other button on the page: pressed, and something must come of it. */
async function button(v, p, css, text = '') {
  const spot = await p.evaluate(([css, text]) => { const e = [...document.querySelectorAll(css)].find(x => !text || x.textContent.trim().startsWith(text)); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, tabs: at.tabs(e), was: at.state() }; }, [css, text]);
  if (!spot) throw new Error(`there is no ${css} ${text}`); let file = ''; const got = d => { file = d.suggestedFilename?.() ?? 'a file to choose'; }; p.once('download', got); p.once('filechooser', got); await to(v, p, spot, { css, text });
  for (const t = Date.now(); !file && !await p.evaluate(was => at.until(() => at.state() !== was, 700), spot.was);) if (Date.now() - t > 15_000) throw new Error(`nothing came of pressing ${css} ${text}`); p.off('download', got); p.off('filechooser', got); return file;
}
/** Go on as whoever it is would have done, except where told, until a question whose name begins like that. */
async function live(v, p, told, until, most = 80) {
  const said = []; for (let i = 0; i < most; i++) { await ready(p); const n = await now(p); if (n.key.replace(/~\d+/, '').startsWith(until)) return said; const id = told[n.key.replace(/[~#].*$/, '')] ?? await p.evaluate(() => everett.link.ask({ k: 'habit' })); assert.ok(n.acts.some(a => a.id === id), `${n.key} does not offer ${id}`); said.push(await answer(v, p, id)); }
  throw new Error(`never got to ${until}`);
}
/** The same answers again with no screen at all, in this process, must come to the same town. */
const { Game } = await import('../src/core/game.ts'), { rig, settleTown } = await import('../src/content/rig.ts'), { Town } = await import('../src/core/town/index.ts'); settleTown(s => Town.create(s), x => Town.unpack(x));
const quickly = g => { let r = g.next(); while (!r.done) r = g.next(); return r.value; };
function headless(doc, scene, id = doc.here) { const b = doc.branches.find(x => x.id === id), g = Game.create(rig(), doc.seed, scene); for (const c of b.log) { if (c.k !== g.view.key) throw new Error(`without a screen it asks ${g.view.key} and not ${c.k}`); g.act(c.a, c.p, c.w); } return g; }
const begin = async (v, p) => { await p.waitForSelector('#door .yes'); await button(v, p, '#door .yes'); await p.waitForFunction(() => !document.querySelector('#door')); await ready(p); };
const same = async (p, what, scene) => { const { digest, doc } = await p.evaluate(() => at.whole()), g = headless(doc, scene); assert.equal(g.digest(), digest, what + ': the browser and the rules without a screen disagree'); return g; };

const trials = has('crossings');
const parts = []; const part = (name, job) => { if (trials === name.startsWith('crossing ') && name.includes(only)) parts.push({ name, job }); };

const said = p => p.evaluate(() => [...document.querySelectorAll('dialog[open] p, dialog[open] h2, dialog[open] h3, .notice')].map(e => e.textContent).join(' | '));
part('the first evening by keyboard, below a folder; then one afternoon; then the same town after a reload', async visit => {
  const v = await visit('keys', { path: DOWN }); let p = await v.open(); await begin(v, p); const evening = await live(v, p, { 'nell/bell': 'wait', 'kit/token': 'keep', 'ruth/gate': 'leave' }, 'under/'); await same(p, 'the evening');
  // Down to the shelf, and out along one of the afternoons to its end.
  await answer(v, p, 'shelf'); const first = 'count'; await answer(v, p, first); const n = await now(p); assert.notEqual(n.scene, 'under/shelf', 'an afternoon'); const after = await live(v, p, {}, 'under/'); await same(p, 'the afternoon'); const where = await now(p), digest = (await p.evaluate(() => at.whole())).digest;
  await sleep(1200); await p.close(); p = await v.open(); await p.waitForSelector('#door.known .yes'); await button(v, p, '#door .yes'); await p.waitForFunction(() => !document.querySelector('#door')); await ready(p); assert.deepEqual([(await now(p)).key, (await p.evaluate(() => at.whole())).digest], [where.key, digest], 'the town that was left is the town that was found'); return `${evening.length} answers, then ${after.length + 2} for ${first}`;
});
// In some WPE builds Playwright's disconnect switch even makes a
// one-byte local Blob unreadable. Probe in a separate, empty context.
// ALWAYS stop the actual HTTP server and require a new offline page.
async function canDisconnect() {
  if (engine !== 'webkit' || has('force-offline')) return true;
  const ctx = await browser.newContext();
  try {
    const p = await ctx.newPage();
    await p.goto(host.base + 'NOTICE.txt');
    const read = () => p.evaluate(async () => {
      try { return (await new Blob(['x']).arrayBuffer()).byteLength; }
      catch (e) { return e.name; }
    });
    assert.equal(await read(), 1);
    await ctx.setOffline(true);
    const result = await read();
    if (result === 1) return true;
    assert.equal(result, 'NotReadableError', 'unexpected offline control failure');
    await ctx.setOffline(false);
    assert.equal(await read(), 1);
    console.log('      Playwright offline blocks a local Blob. Using host shutdown alone.');
    return false;
  } finally { await ctx.close(); }
}
part('the first evening by touch, with the network cut once it is open', async visit => {
  const disconnect = await canDisconnect(), { server, base } = await listen();
  try {
    const v = await visit('touch', { size: [390, 844], touch: true, base }), p = await v.open();
    await begin(v, p);
    // This visitor has a separate port. Nobody else can lose a request.
    const t = Date.now();
    while (!await p.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration();
      return !!r?.active && navigator.serviceWorker.controller === r.active;
    })) {
      if (Date.now() - t > PATIENCE) throw new Error('it never kept a copy of itself');
      await sleep(200);
    }
    await unplug(server);
    await assert.rejects(fetch(base), e => e.cause?.code === 'ECONNREFUSED');
    if (disconnect) await v.ctx.setOffline(true);
    const evening = await live(v, p, { 'nell/bell': 'sail', 'kit/token': 'give', 'ruth/gate': 'hold' }, 'under/');
    await same(p, 'by touch');
    // A different URL on the same origin must reach the cached door,
    // even with the HTTP listener gone and the playing page closed.
    await sleep(1200);
    await p.close();
    const back = await v.open('&returning=1');
    await back.waitForSelector('#door.known .yes');
    assert.ok(await back.evaluate(() => !!navigator.serviceWorker.controller));
    return evening.length + ' answers, server stopped, offline return' + (disconnect ? ', browser offline' : '');
  } finally { if (server.listening) await unplug(server); }
});
part('all eight evenings as words, by keyboard, against the rules without a screen', async visit => {
  const seen = new Map(); for (const bell of ['sail', 'wait']) for (const token of ['give', 'keep']) for (const gate of ['leave', 'hold']) {
    const v = await visit('words'), p = await v.open('&read&seed=1'); await ready(p); await live(v, p, { 'nell/bell': bell, 'kit/token': token, 'ruth/gate': gate }, 'under/'); const g = await same(p, `${bell} ${token} ${gate}`); seen.set(g.digest(), `${bell} ${token} ${gate}`); await v.ctx.close();
  } assert.equal(seen.size, 8, 'eight different towns'); return 'eight different towns';
});
// Use the offered controls, including their confirmation and their physical
// gestures. A correct replay is insufficient if we hit a neighbouring choice.
for (const { pilot, runner, driver } of EIGHT) {
  const route = [pilot, runner, driver].join(' '), touch = !has('keys');
  part('crossing ' + route + (touch ? ' by touch' : ' by keyboard'), async visit => {
    const v = await visit(route, { touch, size: touch ? [390, 844] : [1280, 720] });
    const p = await v.open('&seed=1');
    await ready(p);
    const initial = await p.evaluate(() => ({ build: document.querySelector('meta[name=everett]').content,
      key: everett.frame.view.key, drawn: everett.drawn, tier: everett.stage?.tier }));
    assert.equal(initial.key, 'nell/look');
    assert.ok(initial.drawn && initial.tier === 'low', 'Expected the 3D stage');
    const told = { 'nell/bell': pilot, 'kit/token': runner, 'ruth/gate': driver };
    const log = await live(v, p, told, 'under/');
    const game = await same(p, route), doc = game.save(), commands = doc.branches.find(b => b.id === doc.here).log;
    for (const [k, a] of Object.entries(told)) assert.deepEqual(commands.filter(c => c.k === k).map(c => c.a), [a], k);
    assert.ok(await p.evaluate(() => everett.drawn && !everett.stage.renderer.getContext().isContextLost()));
    return `${initial.build}, ${log.length} answers, world ${game.digest()}`;
  });
}
part('every button of the pause, and a mystery at the table', async visit => {
  // An evening that is over, got to in words because that is quick, and then kept like anybody's.
  const v = await visit('pause'); let p = await v.open('&read'), pressed = 0; await begin(v, p); await live(v, p, {}, 'under/');
  const things = 'button input summary'.split(' ').map(t => 'dialog.down[open] .down-page ' + t).join(), up = () => p.evaluate(() => document.querySelector('dialog.down[open]')?.dataset.at ?? null);
  const list = () => p.evaluate(css => { const all = [...document.querySelectorAll(css)].filter(e => e.getBoundingClientRect().width && !e.disabled && e.type !== 'hidden'); all.forEach((e, i) => { e.dataset.n = i; }); return all.map((e, n) => ({ n, text: (e.textContent || e.closest('label')?.textContent || e.getAttribute('aria-label') || e.value || '').trim().slice(0, 40), kind: e.type ?? 'summary', on: !!e.checked && e.type === 'radio' || e.getAttribute('aria-pressed') === 'true', back: e.classList.contains('back') })); }, things);
  const down = async () => { for (let i = 0; await up() === null; i++) { if (i > 40) throw new Error('Escape does not open the pause'); await p.keyboard.press('Escape'); await sleep(80); } for (let i = 0; await up(); i++) { if (i > 40) throw new Error('Escape does not lead back'); await p.keyboard.press('Escape'); await sleep(60); if (await up() === null) return down(); } };
  await down(); const places = await p.evaluate(() => [...document.querySelectorAll('dialog.down[open] [data-go]')].map(b => b.dataset.go)); assert.deepEqual([...places].sort(), ['histories', 'keepsakes', 'settings', 'town']);
  // The ones that leave the page for somewhere else are pressed at the end and in the other parts.
  const away = /^(Back|Start a new town|The first evening again|Go there|Watch it|Try drawing)/;
  for (const place of places) for (let i = 0; ; i++) {
    await down(); await button(v, p, `dialog.down[open] [data-go="${place}"]`); await sleep(120); const all = await list(), b = all[i]; if (!b) { assert.ok(all.length, `${place} has nothing on it`); break; } if (b.on || away.test(b.text)) continue; if (has('slowly')) console.log(`      ${place}: ${b.kind} ${b.text}`); pressed++; const it = `[data-n="${b.n}"]`;
    if (b.kind === 'range' || b.kind === 'radio') { const was = await state(p); v.presses++; await p.evaluate(s => { const e = document.querySelector(s); (e.type === 'radio' ? [...document.querySelectorAll('input[type=radio]')].find(x => x.name === e.name && x.checked) ?? e : e).focus(); }, it); for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowLeft']) if (await state(p) === was) { await p.keyboard.press(k); await sleep(120); } assert.notEqual(await state(p), was, `nothing came of moving ${b.text}`); }
    else await button(v, p, it);
  }
  await down(); await p.keyboard.press('Escape'); await p.waitForFunction(() => !everett.down); await sleep(1200); await p.close();
  p = await v.open(); await p.waitForSelector('#door.known .door-more'); await p.waitForFunction(() => [...document.querySelectorAll('#door button')].some(b => b.textContent.startsWith('A saved mystery')), null, { polling: 100 }); await button(v, p, '#door button', 'A saved mystery'); await p.waitForFunction(() => !document.querySelector('#door') && everett.frame?.desk && !everett.busy, null, { polling: 60 }); let sat = 0;
  for (; sat < 8; sat++) { await ready(p); const n = await now(p); if (!n.desk) break; const a = n.acts.find(a => !/^(back|up|out|leave)/.test(a.id)) ?? n.acts[0]; if (has('slowly')) console.log(`      table: ${n.key} of ${n.acts.map(a => a.id).join(' ')}`); await answer(v, p, a.id); }
  return `${places.length} pages, ${pressed} things pressed on them, ${sat} at the table`;
});

if (long) {
  for (const [i, id] of 'count lowwater knees thousand cabinet door hidden flat exclusive overnight mudflat circle'.split(' ').entries()) part(`the afternoon called ${id}, ${i % 2 ? 'by touch' : 'by keyboard'}`, async visit => {
    const v = await visit('after' + i, i % 2 ? { size: [390, 844], touch: true } : {}), p = await v.open('&from=' + id); await ready(p); const n = await live(v, p, {}, 'under/', 200); await same(p, id, id); return `${n.length} answers`;
  });
  part('three of Gus’s days by keyboard, after she gave her word', async visit => {
    const v = await visit('gus'), p = await v.open('&from=gus1'); await ready(p); const n = await live(v, p, { 'gus1/ride': 'promise', 'gus2/round': undefined }, 'under/', 300); assert.ok(n.some(x => x.startsWith('gus2/late')) && n.some(x => x.startsWith('gus3/')), 'an evening in March, and a Sunday four years on'); await same(p, 'Gus', 'gus1'); return `${n.length} answers`;
  });
}

let failed = 0; const lane = async () => { for (let j; (j = parts.shift());) {
  const t = Date.now(), mine = []; try { const note = await j.job((...a) => visitor(...a).then(v => { mine.push(v); return v; })); for (const v of mine) { assert.deepEqual(v.gripes, []); assert.deepEqual(v.away, [], 'asked something of another machine'); } console.log(`ok    ${j.name} · ${note ? note + ', ' : ''}${mine.reduce((n, v) => n + v.presses, 0)} presses (${((Date.now() - t) / 1000).toFixed(0)} s)`); }
  catch (e) { failed++; console.log(`FAIL  ${j.name} (${((Date.now() - t) / 1000).toFixed(0)} s)\n      ${[String(e.message), ...mine.flatMap(v => v.gripes)].join('\n').split('\n').slice(0, 8).join('\n      ')}`); if (shots) for (const v of mine) await v.page?.screenshot({ path: join(shots, 'failed-' + j.name.replace(/\W+/g, '-') + '.png') }).catch(() => {}); }
  finally { for (const v of mine) { if (shots) await v.page?.screenshot({ path: join(shots, j.name.replace(/\W+/g, '-') + '.png') }).catch(() => {}); await v.ctx.close(); } }
} };
const count = parts.length; await Promise.all(Array.from({ length: Math.min(jobs, count) }, lane)); await browser.close(); await unplug(host.server); rmSync(scratch, { recursive: true, force: true });
console.log(`${count - failed} of ${count} in ${((Date.now() - began) / 1000).toFixed(0)} s. ${asked.files.size} files served, ${asked.missing.length} asked for that are not there${asked.missing.length ? ': ' + [...new Set(asked.missing)].slice(0, 5).join(' ') : ''}. ${engine} ${browser.version()}, ${cpus().length} × ${cpus()[0].model.trim()}.`);
process.exit(failed || !count || asked.missing.length ? 1 : 0);
