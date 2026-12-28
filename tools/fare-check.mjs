#!/usr/bin/env node
// Follow the sole brass token through the four scenes, including the
// two transfers when Kit gives it away. This is an animation bench. See
// bell-check.mjs and smoke.mjs for the tests that use the real controls.
// node tools/fare-check.mjs .cache/fare [--route sail-give] [--film] [--webkit]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { B } from '../src/render/people/bones.ts';
import { castId } from '../src/core/cast.ts';
import { JO, KIT, TOLLY } from '../src/core/evening.ts';
import { angle, slow } from './gl.mjs';

const { values: o, positionals: [out] } = parseArgs({ allowPositionals: true, options: {
  url: { type: 'string', default: 'http://127.0.0.1:4181/' }, route: { type: 'string' },
  film: { type: 'boolean' }, webkit: { type: 'boolean' }, fps: { type: 'string', default: '30' },
} });
const routes = ['sail-give', 'wait-keep', 'wait-give', 'sail-keep'], fps = Number(o.fps);
assert.ok(out && [30, 60].includes(fps) && (!o.route || routes.includes(o.route)));
mkdirSync(out, { recursive: true });
const BRAM = castId('bram');
async function trace({ runner, collector, JO, KIT, fps, film, pupil }) {
  const e = globalThis.everett, s = e.stage, player = e.performer;
  const frames = [], shots = [], dt = 1 / fps;
  const coordinates = p => p?.toArray().map(n => +n.toFixed(5));
  const token = () => e.things.all.get('token');
  const actor = pid => {
    const a = e.actors.cast.get(pid), side = a?.fig.offeredHand;
    const eye = e.actors.point(pid, 'eyes'), coin = e.things.point('token'), fig = a?.fig;
    let degrees, toKit;
    if (eye && coin && fig?.puppet) {
      const q = fig.root.quaternion.clone().fromArray(fig.puppet.rig.Q, pupil * 4);
      const line = eye.clone().set(0, 0, 1).applyQuaternion(q).transformDirection(fig.root.matrixWorld);
      toKit = +(line.angleTo(e.eye.at.clone().sub(eye)) * 180 / Math.PI).toFixed(2);
      degrees = +(line.angleTo(coin.sub(eye)) * 180 / Math.PI).toFixed(2);
    }
    return { pid, side, mark: a?.mark, eye: coordinates(eye), degrees, toKit,
      palm: coordinates(e.actors.point(pid, side === 'L' ? 'handL' : 'handR')) };
  };
  const gl = s.renderer.getContext();
  let remaining = 0, cut = 0, index = 0;
  if (film) {
    // Start the recording as the arm sets out. Keep the normal play clock.
    const reach = player.passFare;
    player.passFare = function (...args) {
      remaining = Math.ceil(fps * 1.3);
      cut++;
      index = 0;
      return reach.apply(this, args);
    };
  }
  const step = async (hurry = false) => {
    const draw = remaining > 0;
    e.step(dt, draw);
    if (draw) {
      const image = e.canvas.toDataURL('image/jpeg', .96).split(',')[1];
      if (!image || image.length < 1000 || gl.getError() || gl.isContextLost()) throw Error('Frame lost');
      shots.push([cut, index, e.time]);
      await globalThis.writeFrame(cut, index++, image);
      remaining--;
    }
    s.tend();
    s.camera.updateMatrixWorld();
    e.hands.tie();
    if (hurry && !e.eye.way) e.pulse.hurry();
    if (e.busy || e.shop.owing) await new Promise(r => setTimeout(r, 12));
  };
  function sample() {
    const t = e.things.point('token');
    frames.push({ time: e.time, at: token()?.at, state: token()?.state, reaching: e.hands.arm('R').goal === 4,
      eye: coordinates(e.eye.at), gaze: coordinates(e.eye.ahead), fov: s.camera.fov, dark: s.dark,
      jo: actor(JO), seller: actor(collector), coin: coordinates(t), screen: coordinates(t?.clone().project(s.camera)) });
  }
  for (let i = 0; i < 8000 && (e.busy || !e.handles.count || player.playing || e.shop.owing); i++) await step(true);
  if (e.frame.view.key !== 'kit/token' || player.you !== KIT) throw Error('At ' + e.frame.view.key);
  // A restored point can have controls while the texture workers are
  // still busy. Yield to real loading before timing the release.
  for (let i = 0; s.dark > .002 || s.waiting() || e.shop.owing; i++) {
    if (i === 6000) throw Error('Curtain still down at the fare');
    await step();
    await new Promise(r => setTimeout(r, 30));
  }
  // Sample the drawn eye, not the commanded direction. Kit has not
  // reached toward either person yet and can take as long as he likes.
  const waiting = [];
  for (let i = 0; i < fps * 2.5; i++) {
    await step();
    const { degrees, toKit } = actor(JO);
    waiting.push({ degrees, toKit });
  }
  if (film) { s.post.cut(); e.step(dt, true); }
  const act = e.frame.view.acts.find(a => a.id === runner);
  sample();
  void e.hold(act);
  for (let i = 0; i < 1.5 * fps; i++) { await step(); sample(); }
  void e.submit(act);
  for (let i = 0; i < 120 * fps; i++) {
    await step();
    if (e.busy) continue;
    sample();
    if (player.you !== KIT || (token()?.state === 'pocket' && !remaining)) break;
  }
  return { waiting, frames, shots };
}
const between = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
const browser = o.webkit
  ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE })
  : await chromium.launch({ args: angle });
const problems = [];
try {
  for (const route of o.route ? [o.route] : routes) {
    const [pilot, runner] = route.split('-'), collector = pilot === 'wait' ? TOLLY : BRAM;
    const url = new URL(o.url), viewport = { width: 640, height: 360 };
    url.search = 'hand&silent&seed=1&from=nell&until=kit/token&do=bell:' + pilot + '&tier=' + (o.film ? 'medium' : 'low');
    const p = await browser.newPage({ viewport });
    p.setDefaultTimeout(slow || 240000);
    p.on('pageerror', e => problems.push(e.message));
    p.on('request', r => { if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== url.origin) problems.push(r.url()); });
    if (o.film) await p.exposeFunction('writeFrame', (cut, index, data) => {
      const file = route + '-' + cut + '-' + String(index).padStart(3, '0') + '.jpg';
      writeFileSync(join(out, file), Buffer.from(data, 'base64'));
    });
    await p.goto(url.href);
    await p.waitForFunction(() => globalThis.everett?.frame);
    const build = await p.locator('meta[name=everett]').getAttribute('content');
    const { waiting, frames, shots } = await p.evaluate(trace, { runner, collector, JO, KIT, fps, film: o.film, pupil: B.eyeL });
    await p.close();
    const log = { build, browser: browser.version(), query: url.search, viewport, fps, waiting, frames, shots };
    writeFileSync(join(out, route + '.json'), JSON.stringify(log) + '\n');
    const met = waiting.filter(w => w.toKit <= 6).length;
    console.log(route, 'Jo looks at Kit for', met, 'of', waiting.length, 'steps before the choice');
    if (met < fps / 3) problems.push([route, 'missed Kit', met]);
    const given = runner === 'give', count = given ? 2 : 1;
    const moves = frames.flatMap((a, i) => i && a.at !== frames[i - 1].at ? [i] : []);
    assert.deepEqual(moves.map(i => frames[i].at), (given ? [JO, collector] : [collector]).map(n => 'p:' + n));
    assert.equal(frames.at(-1).state, 'pocket');
    if (given) {
      const other = frames[moves[1]];
      assert.ok(!other.reaching, 'Kit still reaches for Jo when she pays the collector');
    }
    if (o.film) {
      const each = Math.ceil(fps * 1.3);
      assert.equal(shots.length, each * count);
      for (let i = 0; i < shots.length; i++) {
        const [cut, index, t] = shots[i];
        assert.equal(cut, Math.floor(i / each) + 1);
        assert.equal(index, i % each);
        if (index) assert.ok(Math.abs(t - shots[i-1][2] - 1 / fps) < 1e-6);
      }
    }
    for (const i of moves) {
      // Include the last part of the reach and the time it takes the
      // released coin to fall, rather than only sampling the change of owner.
      let worst = 0, head = 0;
      for (let j = i - Math.floor(.12 * fps); j <= i + Math.ceil(.18 * fps); j++) {
        const a = frames[j-1], b = frames[j];
        if (!a.coin || !b.coin || b.dark > .02 || b.screen.some(n => Math.abs(n) > 1)) problems.push([route, j, 'out of view']);
        if (a.coin && b.coin) worst = Math.max(worst, between(a.coin, b.coin));
        for (const key of ['jo', 'seller']) head = Math.max(head, between(a[key].eye, b[key].eye));
      }
      const target = frames[i].at === 'p:' + JO ? 'jo' : 'seller';
      const degrees = frames.slice(i - Math.round(.1 * fps), i + Math.round(.15 * fps)).map(f => f[target].degrees);
      if (degrees.some(v => !Number.isFinite(v)) || Math.min(...degrees) > 12)
        problems.push([route, target, 'did not look at the fare', degrees]);
      console.log(route, target, 'angle to token', degrees.join(' '));
      console.log(build, route, frames[i].at, 'maximum step in mm, token', Math.round(worst * 1000), 'head', Math.round(head * 1000));
      if (worst > .05 || head > .04) problems.push([route, i, worst, head]);
    }
  }
  assert.deepEqual(problems, []);
} finally {
  await browser.close();
}
