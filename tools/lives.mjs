#!/usr/bin/env node
// Plays every life in the built game from its first question to its last, with
// the clock moved by hand, and keeps an eye on the camera. It must never be in
// anybody's head who can be seen. When a question is asked, everybody has to be
// there, the picture has to be lit, there has to be something to do, and whoever
// is asked has to stand where the story says. It also tells how each change of
// person was made (flown, walked, or by the curtain), and who was seen to jump
// from one spot to another, to come out of nothing, or to be gone all at once.
// With --eyes the talk is not hurried along, and it tells how much of each line
// was said to somebody's face, and which lines were said past them.
// With --shots it also takes a picture in the middle of every line that is said
// to you, and one of every question, and puts a sheet of them together for each
// part, so that all the people in it can be looked at. And it measures the light
// on the face of whoever is talking: how light a gray card would be if they held
// it to their cheek, from 0 for black to 100 for white. In a film that is seldom
// under 30. Skin is allowed for, and so is a head that is turned away.
//   node tools/lives.mjs [--site dir] [--only word,word] [--jobs 2] [--phone] [--eyes] [--dwell] [--shots dir [--tier high] [--size 720x405]]
// --dwell spends the same 24 frames at each question as a photo run.
//   --webkit uses Playwright WebKit. --frames 0,1,9 keeps a subset of the pictures, retaining their original numbers.
//   --track launch.seat1 --shots reel --only 'evening sail give leave' --size 512x288
//   follows the first actor heading there for ten seconds at 30 Hz, including both endpoints.
// Without --shots no picture is made, so it says nothing about how any of it looks. For places there is tools/look.mjs.
import { chromium, webkit } from 'playwright';
import { angle, slow } from './gl.mjs';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installProof } from './webkit-frame.mjs';


const flag = k => process.argv.includes('--' + k) ? process.argv[process.argv.indexOf('--' + k) + 1] ?? '' : '', repo = fileURLToPath(new URL('..', import.meta.url)), scratch = mkdtempSync(join(tmpdir(), 'everett-lives-'));
let site = flag('site') && resolve(flag('site')); if (!site) { const { build } = await import('vite'); site = join(scratch, 'site'); await build({ root: repo, logLevel: 'error', build: { outDir: site, emptyOutDir: true } }); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = createServer((q, r) => { const f = join(site, decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html'); if (!f.startsWith(site) || !existsSync(f) || !statSync(f).isFile()) return void r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f)); });
await new Promise(d => server.listen(0, '127.0.0.1', d));
const useKit = process.argv.includes('--webkit'), browser = useKit
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE })
  : await chromium.launch({ args: angle });
const frames = flag('frames') ? flag('frames').split(',').map(Number) : null;
const track = flag('track');
if (track && (frames || !flag('shots') || !flag('only'))) throw Error('Use --track with --shots and --only, without --frames');
if (frames && (!flag('shots') || !frames.every(n => Number.isSafeInteger(n) && n >= 0))) throw Error('Use --frames with --shots and a comma-separated list of picture numbers.');

/** The first evening all eight ways, and then one scene after another, each as far as the next. The towns are ones where the scene has the most in it. */
const PARTS = [];
for (const bell of ['sail', 'wait']) for (const token of ['give', 'keep']) for (const gate of ['hold', 'leave']) PARTS.push({ name: `evening ${bell} ${token} ${gate}`, from: 'nell', seed: 1, stop: 'under', told: { 'nell/bell': bell, 'kit/token': token, 'ruth/gate': gate } });
for (const x of ['gus1:1:gus2', 'gus2:1:gus3', 'gus3:1:dell1', 'dell1:1:dell2', 'dell2:3:dell3', 'dell3:1:pim1', 'pim1:1:pim2', 'pim2:2:pim3', 'pim3:3:life', 'wren18:1:nothing']) { const [from, seed, stop] = x.split(':'); PARTS.push({ name: from, from, seed: +seed, stop, told: {} }); }

/** Runs in the page. */
const live = async ({ told, stop, faces, shots, dwell, frames, track, timeout }) => {
  const e = everett, P = e.performer, V = e.stage.camera.position.constructor, eye = new V(), bad = new Set(), ways = []; let now = null, near = [9, ''], asks = 0, flights = 0;
  const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { f(...a); return was.apply(this, a); }; };
  wrap(P, 'fly', () => now?.by.push('flown')); wrap(P, 'walk', () => now?.by.push('walked')); wrap(e.curtain, 'fade', to => { if (to) now?.by.push('curtain'); });
  let following, sample = 0, copy, pixels, frame2d;
  if (track) wrap(e.actors, 'go', (who, to) => { if (to === track && !following) following = who; });
  const rolling = () => !!following && sample <= 300;
  const readFrame = async () => {
    const s = e.stage, gl = s.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (!copy) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      copy = canvas.getContext('2d'); pixels = new Uint8Array(w*h*4); frame2d = new ImageData(w,h);
    }
    if (w !== copy.canvas.width || h !== copy.canvas.height) throw Error('Buffer size changed during the take');
    // Read before yielding to the compositor. No intervening draws, DOM
    // captions or new simulation steps between the pose and its image.
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL readback at frame ' + sample);
    for (let y = 0; y < h; y++) frame2d.data.set(pixels.subarray(y*w*4,(y+1)*w*4), (h-1-y)*w*4);
    copy.putImageData(frame2d, 0, 0);
    const to = e.actors.point(following, 'eyes');
    await globalThis.recordFrame({
      index: sample++, time: e.time, minute: P.t, who: P.you, actor: following, eye: eye.toArray(),
      head: to?.toArray(), gap: to?.distanceTo(eye), dark: s.dark, key: e.frame.view.key,
      moving: !!e.eye.way, buffer: [w,h], tier: s.tier, calls: s.renderer.info.render.calls,
      triangles: s.renderer.info.render.triangles, version: document.querySelector('meta[name=everett]')?.content,
    }, copy.canvas.toDataURL('image/jpeg', .95).split(',')[1]);
  };
  { const was = P.change; P.change = async function (x, ...a) { const n = now = { from: P.you, to: x.who, place: x.place, by: [] }; ways.push(n); const r = await was.call(this, x, ...a); if (now === n) now = null; return r; }; }
  // What an eye would catch: somebody in the picture who is a stride further on than a moment ago, or was not there at all.
  const odd = new Map(), last = new Map(), spot = new V(), ahead = new V(); let lit = 0, wasAt = new V(), tick = 0;
  const jumps = () => {
    const cam = e.stage.camera; tick++; lit = e.stage.dark < .5 ? lit + 1 : 0; const cut = eye.distanceTo(wasAt) > 1.2; wasAt.copy(eye); if (cut) lit = 0; cam.getWorldDirection(ahead);
    const seen = q => { const d = q.distanceTo(eye); if (d > 28 || d < .5) return false; const s = q.clone().project(cam); return s.z < 1 && Math.abs(s.x) < .95 && Math.abs(s.y) < .95 && P.shows(new V(q.x, q.y - .9, q.z)); }, at3 = q => q ? [q.x, q.y, q.z].map(n => n.toFixed(1)).join(' ') : '', note = (what, pid, d, a, b) => { const k = `${what} person ${pid} at ${e.frame.view.key}, ${d.toFixed(0)} m off`; if (!odd.has(k)) odd.set(k, ` (${at3(a)}${b ? ' to ' + at3(b) : ''}, minute ${(P.t % 1440).toFixed(1)}, ${e.actors.cast.get(pid)?.mark ?? 'gone'})`); };
    const here = new Set(); for (const [pid, a] of e.actors.cast) { if (!a.fig.root.visible || (a.fig.gone ?? 0) > .6) continue; here.add(pid); const p = e.actors.point(pid, 'chest'); if (!p) continue; const was = last.get(pid); if (lit > 2 && !e.eye.way) { const on = a.body.group.worldToLocal(p.clone()); if (was?.tick === tick - 1) { if ((was.body === a.body.id ? was.on.distanceTo(on) : was.at.distanceTo(p)) > .9 && (seen(p) || seen(was.at))) note('jumps:', pid, p.distanceTo(eye), was.at, p); } else if (seen(p)) note(a.fade > 0 ? 'fades in:' : 'comes out of nothing:', pid, p.distanceTo(eye), p); } last.set(pid, { at: p.clone(), on: a.body.group.worldToLocal(p.clone()), body: a.body.id, tick }); }
    if (lit > 2 && !e.eye.way) for (const [pid, w] of last) if (w.tick === tick - 1 && !here.has(pid) && pid !== P.you && seen(w.at)) note(e.actors.leaving.has(pid) ? 'fades out:' : 'is gone all at once:', pid, w.at.distanceTo(eye), w.at);
  };
  // Where somebody's eyes point: the head, and the eyes in it.
  const talk = { lines: 0, met: 0, past: [] }, saying = new Set(), aim = new V(), them = new V(), gazing = (pid, out) => { const a = e.actors.cast.get(pid), p = a?.fig.puppet; if (!p) return null; const Q = p.rig.Q, g = p.mind.g, [x, y, z, w] = [Q[16], Q[17], Q[18], Q[19]], a0 = Math.sin(g[4]) * Math.cos(g[6]), b0 = -Math.sin(g[6]), c0 = Math.cos(g[4]) * Math.cos(g[6]), tx = 2 * (y * c0 - z * b0), ty = 2 * (z * a0 - x * c0), tz = 2 * (x * b0 - y * a0); return out.set(a0 + w * tx + y * tz - z * ty, b0 + w * ty + z * tx - x * tz, c0 + w * tz + x * ty - y * tx).applyQuaternion(a.fig.root.getWorldQuaternion(e.stage.camera.quaternion.clone())); };
  if (faces) { const was = P.speak; P.speak = async function (x, ...a) { const l = x.who !== P.you && !x.via && e.actors.cast.has(x.who) ? { who: x.who, to: x.to ?? P.you, key: e.frame.view.key, text: x.text, n: 0, on: 0, best: 180 } : null; if (l) saying.add(l); const r = await was.call(this, x, ...a); if (l) { saying.delete(l); if (l.n > 12) { talk.lines++; talk.met += l.on / l.n; if (l.best > 14) talk.past.push(`${l.key}: ${l.who} to ${l.to === P.you ? 'you' : l.to}, ${l.best.toFixed(0)} degrees off at best (${l.how}): ${l.text.slice(0, 40)}`); } } return r; }; }
  const meet = () => { for (const l of saying) { const at = e.actors.point(l.who, 'eyes'), to = l.to === P.you ? eye : e.actors.point(l.to, 'eyes'); if (!at || !to || !e.actors.cast.get(l.who)?.fig.root.visible || at.distanceTo(eye) > 12) continue; const d = gazing(l.who, aim); if (!d) continue; const k = Math.acos(Math.max(-1, Math.min(1, d.dot(them.copy(to).sub(at).normalize())))) * 57.3; l.n++; if (k < 14) l.on++; if (k < l.best) { l.best = k; const a = e.actors.cast.get(l.who), f = a.fig, z = new V(0, 0, 1).applyQuaternion(f.root.getWorldQuaternion(e.stage.camera.quaternion.clone())), x = to.x - at.x, y = to.y - at.y, w = to.z - at.z, turn = Math.atan2(x, w) - Math.atan2(z.x, z.z); l.how = `${a.stance}, ${f.puppet.actName}, ${a.mark}, ${Math.hypot(x, w).toFixed(1)} m, ${(Math.atan2(Math.sin(turn), Math.cos(turn)) * 57.3).toFixed(0)} round and ${(Math.atan2(y, Math.hypot(x, w)) * 57.3).toFixed(0)} up from the way they sit or stand, looking at ${a.peek?.on ? a.peek.at + ' for a moment' : a.gaze}`; } } };
  const look = (talking = true) => {
    e.stage.camera.updateMatrixWorld(); eye.setFromMatrixPosition(e.stage.camera.matrixWorld); jumps(); if (talking) meet(); if (e.stage.dark > .98) return;
    for (const [pid, a] of e.actors.cast) {
      if (!a.fig.root.visible || (a.fig.gone ?? 0) > .9) continue;
      const p = e.actors.point(pid, 'eyes'); if (!p) continue;
      const d = p.distanceTo(eye);
      if (d < near[0]) {
        const at = v => v.toArray().map(x => x.toFixed(2)).join(' ');
        near = [d, `person ${pid} at ${e.frame.view.key}, ${a.mark} ${at(p)}, player ${P.you} at ${P.lastMark} ${at(eye)}`];
      }
      if (d < .24) bad.add(`the camera is in the head of person ${pid} at ${e.frame.view.key}, ${P.t.toFixed(2)}${e.eye.way ? ', flying' : ''}`);
    }
  };
  // The light on a face, read from the picture itself, as a gray card would show it there.
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, light = Y => Y > .008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y, faced = new V(), lit_ = [];
  const meter = pid => {
    const at = e.actors.point(pid, 'eyes'), cam = e.stage.camera, gl = e.stage.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; if (!at || !gazing(pid, faced)) return null; const d = at.distanceTo(eye), off = faced.dot(aim.copy(eye).sub(at).normalize()); at.y -= .045; const q = at.clone().project(cam), r = Math.round(.058 * H / (2 * Math.tan(cam.fov * Math.PI / 360)) / d); if (off < .3 || q.z > 1 || r < 3) return { d, off };
    const x = Math.round((q.x + 1) / 2 * W) - r, y = Math.round((q.y + 1) / 2 * H) - r, n = 2 * r + 1; if (x < 0 || y < 0 || x + n > W || y + n > H) return { d, off }; const px = new Uint8Array(n * n * 4); gl.readPixels(x, y, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); let sum = 0, many = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(i - r, j - r) <= r) { const o = (j * n + i) * 4; sum += .2126 * lin(px[o] / 255) + .7152 * lin(px[o + 1] / 255) + .0722 * lin(px[o + 2] / 255); many++; }
    const all = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, all); let mean = 0, c = 0; for (let i = 0; i < W * H; i += 37) { mean += .2126 * lin(all[i * 4] / 255) + .7152 * lin(all[i * 4 + 1] / 255) + .0722 * lin(all[i * 4 + 2] / 255); c++; }
    const s = e.actors.people[pid]?.look.skin ?? 0xb08060, skin = .2126 * lin((s >> 16) / 255) + .7152 * lin((s >> 8 & 255) / 255) + .0722 * lin((s & 255) / 255); return { d, off, card: light(Math.min(1, sum / many / skin * .18)), all: light(mean / c) };
  };
  // Nobody plays with the clock standing still. By the time a line is half said the light in the room has been worked out and the eye has got used to it.
  let frame = 0;
  const photo = async (what, text, pid) => {
    const index = frame++;
    if (frames && !frames.includes(index)) return;
    const t0 = performance.now();
    while (e.stage.waiting(true)) {
      if (performance.now() - t0 > timeout) throw Error('Still loading at ' + what);
      await new Promise(r => setTimeout(r, 30));
      e.step(1 / 1000, false); look(false);
      e.stage.tend(0);
    }
    for (let i = 0; i < 2; i++) { e.stage.post.cut(); e.step(1 / 1000, true); look(false); }
    const m = pid ? meter(pid) : null;
    if (m) lit_.push({ what, ...m });
    // A manually stepped WebKit canvas can lag the caption by one cut.
    const gl = e.stage.renderer.getContext();
    if (globalThis.freezeFrame) await globalThis.freezeFrame(gl.canvas, gl);
    if (gl.isContextLost()) throw Error('Lost WebGL at ' + what);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await globalThis.photograph(index, what + (m ? m.card === undefined ? ' [turned away or out of the picture]' : ` [${m.card.toFixed(0)} in ${m.all.toFixed(0)}, ${m.d.toFixed(1)} m]` : ''), text);
  };
  for (let i = 0; i < 200_000; i++) {
    if (!rolling() && !P.playing && !e.busy && e.handles.count > 0) {
      const v = e.frame.view, key = v.key.replace(/[~#].*/, '');
      if (key === 'kit/token') {
        const id = Number(v.acts.find(a => a.id === 'give')?.on?.split(':')[1]);
        const jo = e.actors.cast.get(id), gap = e.actors.point(id, 'eyes')?.distanceTo(e.eye.at);
        if (!jo || jo.fig.walking || !(gap < 1.6)) bad.add(`Jo isn't here to take the token (distance ${gap?.toFixed(2)} m, walking ${jo?.fig.walking})`);
        else await globalThis.recordHandoff(gap);
      }
      // Walking to the bus takes more than a metre in the time the
      // photographer waits. Compare adjacent frames even during the wait.
      if (shots || dwell) for (let k = 0; k < 24; k++) { e.step(1 / 30, false); look(); }
      if (shots) await photo(v.key, '');
      if (v.scene === 'under' || v.scene === 'bench' || v.scene === stop) return { asks, ways, near, talk, lit: lit_, bad: [...bad], odd: [...odd].map(x => x.join('')) };
      if (v.stage.place !== 'under') { for (const [pid, a] of e.actors.cast) if (a.fig.root.getWorldPosition(spot).distanceTo(eye) < 165 && ((a.fig.gone > 0 && !(a.fade > 0)) || !a.fig.root.visible)) bad.add(`person ${pid} cannot be seen at ${v.key}`); if (e.stage.dark > .02) bad.add('it is dark at ' + v.key); const w = e.eye.world(), m = e.set.where(v.stage.you.mark), d = Math.hypot(w.x - m.at.x, w.z - m.at.z); if (d > 2.2) bad.add(`${d.toFixed(1)} m from ${v.stage.you.mark} at ${v.key}`); }
      const want = told[key] ?? await e.link.ask({ k: 'habit' }), act = v.acts.find(a => a.id === want && !a.off) ?? v.acts.find(a => !a.off && !a.meta); if (!act) { bad.add('nothing to do at ' + v.key); return { asks, ways, near, talk, lit: lit_, bad: [...bad], odd: [...odd].map(x => x.join('')) }; } asks++; void e.submit(act, act.play ? { beats: [0, 34, 176], cents: 0 } : undefined);
    } else if (e.eye.way) flights++; else if (!rolling() && i % 5 === 0 && !(faces && saying.size)) e.pulse.hurry(); // talk is hurried along; a flight is flown to the end
    if (e.busy || e.shop?.owing) { await new Promise(r => setTimeout(r, 6)); if (e.busy) continue; }
    const filming = rolling();
    e.step(1 / 30, filming); look();
    if (filming) await readFrame();
    if (shots) for (const l of saying) if (l.to === P.you && !l.shot && l.n > 22 && !e.eye.way) { l.shot = true; const at = e.actors.point(l.who, 'eyes'); if (at && e.eye.off(at) < 1) await photo(`${l.key} ${l.who}`, l.text, l.who); } if (i % 6 === 0) await new Promise(r => setTimeout(r, 0));
  }
  throw new Error('it never came to an end, at ' + e.frame.view.key);
};

const only = flag('only'), T0 = Date.now(), phone = process.argv.includes('--phone'), todo = PARTS.filter(p => !only || only.split(',').some(w => p.name.includes(w))); const lights = []; let failed = 0, asked = 0, strange = 0, lines = 0, met = 0, past = 0; const how = {}, shots = flag('shots') && resolve(flag('shots')), size = (flag('size') || '1120x630').split('x').map(Number), faces = process.argv.includes('--eyes') || !!shots, tier = flag('tier') || (!shots ? 'low' : phone ? 'medium' : 'high'); if (shots) mkdirSync(shots, { recursive: true });
const one = async part => {
  const t0 = Date.now(), page = await (await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : shots ? { width: size[0], height: size[1] } : { width: 640, height: 360 }, deviceScaleFactor: shots ? 1 : .5, hasTouch: phone, isMobile: phone })).newPage(), gripes = []; page.on('pageerror', e => gripes.push('the page complains: ' + e.message)); page.on('console', m => m.type() === 'error' && gripes.push('the page complains: ' + m.text()));
  const name = part.name.replace(/ /g, '-'), roll = []; if (shots) await page.exposeFunction('photograph', async (index, what, text) => { const f = join(shots, `${name}-${String(index).padStart(3, '0')}.jpg`); await page.screenshot({ path: f, quality: 90, type: 'jpeg', timeout: slow || 180_000 }); console.log('saved', name, index, what); roll.push([f, `${what}  ${text.slice(0, 46)}`]); });
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/?hand&tier=${tier}&silent&seed=${part.seed}&from=${part.from}`, { timeout: slow || 120_000 }); await page.waitForFunction(() => globalThis.everett?.frame && everett.drawn !== undefined, null, { timeout: slow || 120_000, polling: 50 });
    const reel = [];
    await page.exposeFunction('recordHandoff', gap => console.log('token', name, Math.round(gap * 100), 'cm, Jo waiting'));
    if (track) await page.exposeFunction('recordFrame', (row, jpg) => {
      if (row.index !== reel.length || row.index && Math.abs(row.time - reel.at(-1).time - 1/30) > .00001) throw Error('Skipped step at ' + row.index);
      reel.push(row);
      writeFileSync(join(shots, name+'-'+String(row.index).padStart(3, '0')+'.jpg'), Buffer.from(jpg, 'base64'));
      writeFileSync(join(shots, name+'.json'), JSON.stringify({ track, fps: 30, browser: browser.version(), seed: part.seed, size: page.viewportSize(), frames: reel })+'\n');
      if (!(row.index % 15)) console.log('tracked', name, row.index, row.key, Math.round(row.gap * 100), 'cm');
    });
    if (useKit && shots && !track) await page.evaluate(installProof);
    const r = await page.evaluate(live, { ...part, faces, shots: !!shots && !track, dwell: process.argv.includes('--dwell'), frames, track, timeout: slow || 120_000 });
    if (track && reel.length !== 301) throw Error('Missing frames in the take for ' + track);
    if (frames && roll.length !== new Set(frames).size) throw Error('Not all requested pictures were found');
    const bad = [...r.bad, ...gripes]; asked += r.asks; lines += r.talk.lines; met += r.talk.met; past += r.talk.past.length; lights.push(...r.lit); for (const w of r.ways) { const k = w.from === w.to ? 'the same person' : 'somebody else', b = w.by[0] ?? 'at once'; ((how[k] ??= {})[b] ??= 0); how[k][b]++; } if (bad.length) failed++;
    console.log(`${bad.length ? 'FAIL ' : 'ok   '} ${part.name.padEnd(24)} ${String(r.asks).padStart(3)} answers, nobody's eyes nearer than ${r.near[0].toFixed(2)} m (${r.near[1]}), ${((Date.now() - t0) / 1000).toFixed(0)} s${bad.slice(0, 8).map(b => '\n        ' + b).join('')}${r.odd.slice(0, 30).map(b => '\n      ? ' + b).join('')}${r.talk.past.map(b => '\n      > ' + b).join('')}`); strange += r.odd.length;
  } catch (e) { failed++; console.log(`FAIL  ${part.name}: ${e.message.split('\n').slice(0, 3).join('\n        ')}\n        ${gripes.slice(0, 4).join('\n        ')}`); } finally { await page.context().close(); }
  for (let i = 0, n = phone ? 21 : 16; i < roll.length; i += n) execFileSync('montage', [...roll.slice(i, i + n).flatMap(([f, t]) => ['-label', t.replace(/[%\\@]/g, ''), f]), '-tile', phone ? '7x' : '4x', '-geometry', phone ? '280x+4+4' : '520x+4+4', '-font', 'DejaVu-Sans', '-pointsize', '13', join(shots, `sheet-${name}-${i / n + 1}.jpg`)]);
};
const line = [...todo]; await Promise.all(Array.from({ length: Number(flag('jobs')) || 2 }, async () => { while (line.length) await one(line.shift()); }));
await browser.close(); server.closeAllConnections(); server.close(); rmSync(scratch, { recursive: true, force: true });
for (const [k, v] of Object.entries(how)) console.log(`       to ${k}: ${Object.entries(v).map(([w, n]) => `${n} ${w}`).join(', ')}`);
if (faces) console.log(`       ${lines} lines, eyes on whoever they were said to for ${(met / Math.max(1, lines) * 100).toFixed(0)} % of the time, ${past} said past them`);
if (lights.length) { const seen = lights.filter(l => l.card !== undefined).sort((a, b) => a.card - b.card), at = k => seen[Math.min(seen.length - 1, Math.floor(seen.length * k))]?.card.toFixed(0), dark = seen.filter(l => l.card < 30), far = lights.filter(l => l.d > 4); console.log(`       light on ${seen.length} faces that were talking to you: half of them over ${at(.5)}, nine in ten over ${at(.1)}, ${dark.length} under 30. ${far.length} of ${lights.length} talked from more than 4 m away, ${lights.length - seen.length} with the head turned away or out of the picture.${dark.slice(0, 24).map(l => `\n      * ${l.what}: ${l.card.toFixed(0)}, where the whole picture is ${l.all.toFixed(0)}, ${l.d.toFixed(1)} m off`).join('')}`); writeFileSync(join(shots, 'faces.json'), JSON.stringify(lights)); }
console.log(`${failed ? failed + ' of ' + todo.length + ' failed' : 'all ' + todo.length + ' well'}, ${asked} answers, ${strange} odd things about where people are, ${((Date.now() - T0) / 1000).toFixed(0)} s. ${useKit ? 'WebKit' : 'Chromium'}, ${shots ? 'pictures in ' + shots : 'nothing drawn'}.`); process.exit(failed ? 1 : 0);
