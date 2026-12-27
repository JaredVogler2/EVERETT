#!/usr/bin/env node
// One life through the ordinary controls. DOM and worker reads check what happened.
// node tools/access.mjs [--site dist/game] [--only keyboard|touch|large|focus|edges|rest|radio] [--browser webkit] [--shots dir] [--video]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, webkit } from 'playwright';
import { preview } from 'vite';
import { angle, slow } from './gl.mjs';
import { SCREENS } from './views.mjs';

const flag = name => process.argv.includes('--' + name) ? process.argv[process.argv.indexOf('--' + name) + 1] : '';
const shots = flag('shots'), engine = flag('browser') || 'chromium';
const screens = Object.values(SCREENS), sizes = [...screens.map(({w,h}) => [w,h]), [768,600]];
const routes = { keyboard: SCREENS.desk, touch: SCREENS.phone, large: SCREENS.tiny, focus: {...SCREENS.tiny, touch:false, dpr:1}, edges: SCREENS.phone, rest: SCREENS.desk, radio: SCREENS.phone };
const run = flag('only') ? flag('only').split(',') : Object.keys(routes);
assert.ok(run.every(r => Object.hasOwn(routes, r)));
assert.ok(['chromium', 'webkit'].includes(engine));
if (shots) mkdirSync(shots, { recursive: true });
const site = resolve(flag('site') || 'dist/game');
const server = await preview({ build: { outDir: site }, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
let browser;
try {
  browser = engine === 'webkit' ? await webkit.launch({executablePath: process.env.WEBKIT_EXECUTABLE || webkit.executablePath()}) :
    await chromium.launch({args: angle});
  console.log(engine, browser.version(), site);
  let saved;
  const endings = new Map();
  for (const route of run) {
    const stamp = await play(route);
    if (stamp) {
      saved ??= stamp.original;
      assert.equal(stamp.original, saved, 'the same single pull must leave the same town on every screen');
      // A hand can leave the tuning pin in a different place. Compare like with like.
      const key = stamp.pitch.join(',');
      if (endings.has(key)) assert.equal(stamp.ending, endings.get(key), 'the same performance left a different town');
      endings.set(key, stamp.ending);
    }
  }
} finally {
  await browser?.close();
  await server.close();
}

async function play(route) {
  const rest = route === 'rest', focus = route === 'focus', edges = route === 'edges', large = focus || edges || route === 'large';
  const {w:width, h:height, touch = false, dpr} = routes[route];
  const started = Date.now(), problems = [], path = [], notices = new Set();
  const recordVideo = focus && shots && process.argv.includes('--video') ? { dir: shots, size: {width, height} } : undefined;
  const p = await browser.newPage({ recordVideo, viewport: {width, height}, hasTouch: touch, isMobile: touch, deviceScaleFactor: dpr, reducedMotion: large ? 'reduce' : 'no-preference' });
  p.setDefaultTimeout(slow || 90_000);
  p.on('pageerror', e => problems.push(e.message));
  p.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
  p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(origin)) problems.push(r.url()); });
  await p.addInitScript(settings => { localStorage['everett / settings'] ??= JSON.stringify(settings); },
    { mode: 'read', sound: 0, music: 0, text: large ? 2 : 1, contrast: large });
  const q = s => p.locator(s), button = name => p.getByRole('button', {name, exact: typeof name === 'string'});
  const key = k => p.keyboard.press(k);
  const photo = async name => { if (shots) await p.screenshot({path: join(shots, route + '-' + name + '.png')}); };
  const state = () => p.evaluate(() => {
    const f = window.everett?.frame;
    return { key: f?.view.key, here: f?.here, n: f?.length, acts: [...document.querySelectorAll('.read-acts button')].map(e => e.dataset.id) };
  });
  const digest = () => p.evaluate(() => everett.link.ask({k:'digest'}));
  const inputs = (...keys) => p.evaluate(async keys => {
    const {doc} = await everett.link.ask({k:'save'});
    const {log} = doc.branches.find(b => b.id === doc.here);
    return keys.map(k => log.find(c => c.k === k)?.p);
  }, keys);
  const savedBeats = async (...keys) => (await inputs(...keys)).map(p => p?.beats);
  const ready = () => p.waitForFunction(() => !everett.down && !everett.busy && !document.querySelector('#door') && document.querySelector('.r-act'));
  const focused = sel => p.evaluate(s => document.activeElement.matches(s), sel);
  const tabTo = async loc => {
    const seen = [];
    for (let i = 0; i < 36; i++) {
      if (await loc.evaluate(e => e === document.activeElement)) return;
      await key('Tab');
      seen.push(await p.evaluate(() => {
        const e = document.activeElement;
        return e.dataset.id || e.dataset.go || e.className || e.tagName;
      }));
    }
    assert.fail('Tab could not reach ' + loc + ' through ' + seen.join(' '));
  };
  const press = async loc => {
    await loc.waitFor();
    if (touch) await loc.tap();
    else { await tabTo(loc); await key('Enter'); }
  };
  // Vertical scrolling is fine. Text and controls disappearing off a side aren't.
  const look = async (label, sel, capture = true) => {
    const { issues, notice } = await q(sel).evaluate(root => {
      const issues = [];
      for (const el of [root, ...root.querySelectorAll('*')]) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || el.closest('.heard') || getComputedStyle(el).visibility === 'hidden') continue;
        const target = el.matches('button,input:not([type=radio],[type=checkbox]),.choices label,label.set');
        const clipped = !el.matches('input') && (!el.childElementCount || getComputedStyle(el).overflowX !== 'visible') && el.clientWidth && el.scrollWidth > el.clientWidth + 1;
        if (r.right > innerWidth + 1 || r.left < -1 || clipped || (target && Math.min(r.width, r.height) < 43.9))
          issues.push([el.className || el.tagName, el.textContent.slice(0, 26), r.x, r.width, r.height, el.scrollWidth, el.clientWidth]);
      }
      return { issues, notice: document.querySelector('.notice p')?.textContent };
    });
    if (notice && !notices.has(notice)) {
      notices.add(notice);
      console.log(route, 'notice after', label, notice);
      await photo('notice-' + notices.size);
    }
    if (capture) await photo(label);
    assert.deepEqual(issues, [], label);
  };
  const pause = async section => {
    if (touch) await press(q('.corner')); else await key('Escape');
    await q('.down[open]').waitFor();
    if (!touch) assert.ok(await focused('.down-head .yes'));
    if (section) await open(section);
  };
  const open = async section => {
    await press(q('[data-go=' + section + ']'));
    assert.ok(await focused('.down-page h2'));
  };
  const resume = async () => {
    if (touch) {
      if (await q('.down-page .back').isVisible()) await press(q('.down-page .back'));
      await press(q('.down-head .yes'));
    } else {
      await key('Escape');
      assert.ok(await focused('.down-list [data-go]:focus'));
      await key('Escape');
    }
    await ready();
  };
  const choice = id => q('.r-act[data-id="' + id + '"]');
  const act = async id => {
    const before = await state();
    assert.ok(before.acts.includes(id), id + ' missing at ' + before.key);
    path.push(id);
    const n = before.acts.indexOf(id) + 1;
    if (!touch && n <= 9 && id !== 'sail') await key(String(n));
    else await press(choice(id));
    const yes = q('.r-grip .grip-yes');
    if (await yes.count()) {
      const dial = q('.r-grip input');
      await look('confirm-' + id, '.read-acts', false);
      if (await dial.count()) {
        console.log(route, 'dial', before.key);
        const value = q('.r-grip .pitch');
        assert.equal(await value.textContent(), 'wobbling, flat');
        const v = Number(await dial.inputValue());
        assert.ok(await focused('.r-grip input'));
        if (touch) await dial.tap();
        else for (let i = 0; i < Math.abs(v); i++) await key(v < 0 ? 'ArrowRight' : 'ArrowLeft');
        assert.notEqual(Number(await dial.inputValue()), v);
        await p.waitForFunction(() => document.querySelector('.r-grip input')?.getAttribute('aria-valuetext') === 'steady' && document.querySelector('.r-grip .pitch')?.textContent === 'steady');
        await photo('dial-' + id);
      }
      await press(yes);
    }
    await ready();
    if (!touch) assert.ok(await focused('.read'), 'focus after ' + id);
    await look(id, '.read-acts', false);
  };
  const answer = async ids => { for (const id of ids.split(' ')) await act(id); };
  try {
    if (rest) await p.clock.install();
    await p.goto(origin);
    console.log(route, 'build', await q('meta[name=everett]').getAttribute('content'));
    await q('#door .yes').waitFor();
    const order = focus && shots && await p.evaluateHandle(() => {
      const seen = [];
      document.addEventListener('focusin', ({target:t}) => {
        const what = t.dataset.go || t.dataset.id || t.getAttribute('aria-label') || t.className || t.tagName;
        const label = t.matches('button,h2') ? '  ' + t.innerText.replace(/\s+/g, ' ').trim() : '';
        seen.push(what + label);
      });
      return seen;
    });
    if (!touch) await tabTo(q('#door .yes'));
    if (focus) {
      const colors = await q('#door .yes').evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]);
      assert.deepEqual(colors, ['rgb(0, 0, 0)', 'rgb(255, 255, 255)']);
    }
    await look('door', '#door');
    await press(q('#door .yes'));
    await ready();
    assert.ok(await focused('.read'));
    assert.equal(await p.evaluate(() => everett.settings.sound), 0);
    if (large) assert.ok(await p.evaluate(() => everett.still && everett.settings.text === 2));
    if (route === 'radio') {
      await answer('quay dell radio');
      assert.match(await q('.r-think').last().textContent(), /Ari.*parcels shed.*Ma/);
      await look('promise', '.read-page');
      await answer('off wait late deck ring');
      assert.equal((await state()).key, 'kit/run');
      const h = q('.r-cut').last();
      assert.equal(await h.textContent(), 'Kit');
      assert.equal(await h.evaluate(e => e.nextElementSibling?.textContent), '6:13 pm');
      await look('crossing', '.read-page');
      await act('run');
      assert.equal(await q('.r-time').last().textContent(), '6:14 pm');
      assert.deepEqual(problems, []);
      console.log(route, 'Ari’s request, Kit at 6:13, the pier at 6:14');
      await answer('give leave go knock');
      assert.match(await q('.read-page').textContent(), /Two pockets.*habit/);
      assert.match(await choice('keep.listen').textContent(), /Take the boots.*Listen for somebody running/);
      await photo('pockets');
      await act('keep.listen');
      await pause();
      assert.match(await q('.down-said').textContent(), /You took the boots\./);
      await photo('boots');
      await resume();
      const took = await digest();
      const saved = await p.evaluate(() => {
        dispatchEvent(new Event('pagehide'));
        return everett.link.ask({k:'keep', ask:{do:'list'}});
      });
      assert.ok(saved.some(s => s.slot === 'auto' && !s.held));
      await p.reload();
      await press(q('#door.known .yes'));
      await ready();
      assert.equal(await digest(), took);
      const putDown = choice('let.listen');
      assert.match(await putDown.textContent(), /Put down the boots.*You haven’t tried it since\./);
      await putDown.scrollIntoViewIfNeeded();
      await photo('untried');
      await act('let.listen');
      assert.ok((await state()).acts.includes('keep.listen'));
      assert.deepEqual(problems, []);
      console.log(route, 'took the boots, came back to two pockets, put them down without using them');
      return;
    }
    if (rest) {
      // Freeze the browser's clock between key presses. Leave the pause menu
      // up for forty seconds between pulls 320 and 310 milliseconds apart.
      await act('cord');
      await press(choice('sail'));
      assert.ok(await focused('.r-grip .grip-yes'));
      await p.clock.pauseAt(new Date(await p.evaluate(() => Date.now() + 60_000)));
      await key('Space');
      await p.clock.runFor(110);
      await key('Escape');
      assert.ok(await focused('.down-head .yes'));
      await p.clock.fastForward(40_000);
      await key('Escape');
      await p.waitForFunction(() => !everett.down);
      assert.ok(await focused('.r-grip .grip-yes'));
      await p.clock.runFor(210);
      await key('Space');
      await p.clock.runFor(310);
      await key('Space');
      await p.clock.resume();
      await ready();
      assert.deepEqual(await savedBeats('nell/bell'), [[0, 32, 63]]);
      assert.deepEqual(problems, []);
      console.log(route, 'a 40 s pause within the bell kept [0, 32, 63]');
      return;
    }
    await look('begin', '.read');
    assert.equal(await button(/Lean out.*1 minute/).count(), 1);
    if (focus) {
      if (shots) writeFileSync(join(shots, 'reader-tree.txt'), await q('.read').ariaSnapshot() + '\n');
      await key('ArrowDown');
      await p.waitForFunction(() => document.querySelector('.read').scrollTop > 0);
      await photo('scroll');
    }
    if (!touch) {
      await key('Tab');
      assert.ok(await focused('.r-act:first-child'));
      await photo('choice');
    }
    await pause();
    if (!touch) {
      await key('Tab');
      assert.ok(await focused('.down-said'));
    }
    const survey = async name => {
      const handheld = screens.filter(s => s.touch).map(({w,h}) => [w,h]);
      for (const [w, h] of focus ? sizes : edges ? handheld : [[width, height]]) {
        await p.setViewportSize({width:w, height:h});
        await p.evaluate(() => new Promise(requestAnimationFrame));
        await look(name + '-' + w + 'x' + h, '.down');
        if (name === 'pause') {
          const last = await q('.down-said').evaluate(box => ({
            text: box.querySelector('.said:last-child').getBoundingClientRect().bottom,
            box: box.getBoundingClientRect().bottom,
          }));
          assert.ok(last.text <= last.box + 1 && (!focus || last.text <= h + 1), 'the last line stayed in sight at ' + w + 'x' + h);
        }
      }
      await p.setViewportSize({width, height});
    };
    await survey('pause');
    if (focus) {
      await key('ArrowUp');
      await p.waitForFunction(() => document.querySelector('.down-said').scrollTop < -8);
      await key('End');
      // WPE rounds the scroll position at the end to +1. Check the actual
      // last line, including the outer scroller when the screen is short.
      await p.waitForFunction(() => {
        const box = document.querySelector('.down-said');
        const last = box.querySelector('.said:last-child').getBoundingClientRect();
        return Math.abs(box.scrollTop) <= 1 && last.bottom <= Math.min(innerHeight, box.getBoundingClientRect().bottom) + 1;
      });
    }
    await open('settings');
    await survey('settings');
    await resume();
    if (!touch) assert.ok(await focused('.r-act:first-child'));
    if (edges) {
      // Only Chromium exposes display insets. Also shorten the layout viewport
      // and traverse browser history while a page is open in either engine.
      const cdp = engine === 'chromium' ? await p.context().newCDPSession(p) : null;
      const clipped = [];
      const fit = async (width, height, insets, name) => {
        await p.setViewportSize({width, height});
        if (cdp) await cdp.send('Emulation.setSafeAreaInsetsOverride', {insets});
        await look(name, '.read');
        const r = await q('.corner').boundingBox();
        if (cdp && (r.y < (insets.top || 0) || r.x + r.width > width - (insets.right || 0))) clipped.push({name, r});
        assert.ok(r.width >= 44 && r.height >= 44);
        const lines = await q('.read-page .r-see').first().evaluate(e => Math.floor((innerHeight - e.getBoundingClientRect().top) / parseFloat(getComputedStyle(e).lineHeight)));
        console.log(name, 'pause', r, 'room for', lines, 'lines');
        assert.ok(lines >= 3, 'make enough room to start reading');
        await pause('settings');
        await look(name + '-settings', '.down');
        await p.goBack();
        await q('.down[open][data-at=""]').waitFor();
        await p.goBack();
        await ready();
      };
      await fit(390, 650, {top:47, bottom:34}, 'short');
      await fit(844, 390, {left:47, right:47, bottom:21}, 'landscape');
      await fit(width, height, {top:47, bottom:34}, 'portrait');
      await cdp?.detach();
      assert.deepEqual(problems, []);
      assert.deepEqual(clipped, [], 'pause must stay out of the cutout');
      console.log(route, 'portrait, short, landscape, back twice', cdp ? 'with simulated insets' : '');
      return;
    }
    await act('cord');
    // Sample each of the first twelve display frames after taking hold. The
    // reduced-motion confirmation should appear in one place and stay there.
    const frames = focus && await choice('sail').evaluateHandle(b => ({
      done: new Promise(resolve => b.addEventListener('click', async () => {
        const rows = [];
        for (let i = 0; i < 12; i++) {
          const ms = await new Promise(requestAnimationFrame);
          const yes = document.querySelector('.r-grip .grip-yes');
          if (!yes) break;
          const {x, y, width, height} = yes.getBoundingClientRect();
          rows.push({ms, x, y, width, height, focused: document.activeElement === yes, opacity: getComputedStyle(yes).opacity});
        }
        resolve(rows);
      }, {once:true})),
    }));
    await press(choice('sail'));
    if (frames) {
      const rows = await frames.evaluate(x => x.done);
      await frames.dispose();
      if (shots) writeFileSync(join(shots, 'focus-frames.json'), JSON.stringify(rows, null, 2));
      assert.equal(rows.length, 12);
      for (const row of rows) assert.deepEqual(row, {...rows[0], ms:row.ms, focused:true, opacity:'1'});
    }
    await look('grip', '.r-grip');
    if (touch) await press(q('.r-grip .grip-no'));
    else { await key('1'); assert.ok(await focused('.r-grip .grip-yes')); await key('Escape'); }
    assert.ok(await focused('.r-act[data-id=sail]'));
    if (focus) {
      await photo('cancel');
      await pause('town');
      await press(button(/^Start a new town/));
      assert.equal(await q('.twice :focus').textContent(), 'Stay here');
      await key('Enter');
      assert.equal(await q('.twice').count(), 0);
      await resume();
      assert.deepEqual(problems, []);
      if (order) writeFileSync(join(shots, 'focus-order.txt'), (await order.jsonValue()).join('\n') + '\n');
      console.log(route, 'high contrast, arrow scroll, pause and settings at', sizes.length, 'sizes, cancel, restart guard');
      return;
    }
    await answer('sail wait run keep leave open go still');
    const start = await state(), original = await digest();
    assert.equal(start.key, 'under/drift');
    await press(choice('cord'));
    const note = q('.r-grip .grip-note');
    assert.equal(await note.textContent(), 'Another evening starts here. Yours stays as it was.');
    assert.equal(await q('.r-grip .grip-yes').getAttribute('aria-describedby'), await note.getAttribute('id'));
    assert.equal(await digest(), original);
    await look('fork-warning', '.read-acts');
    if (touch) await press(q('.r-grip .grip-no')); else await key('Escape');
    assert.ok(await focused('.r-act[data-id=cord]'));
    assert.deepEqual(await state(), start);
    assert.equal(await digest(), original);
    await act('cord');
    assert.equal((await state()).key, 'nell/bell');
    assert.notEqual((await state()).here, start.here);
    await pause('histories');
    await press(button('Go there: The first one'));
    await p.waitForFunction(() => everett.frame.here === 'a');
    await ready();
    assert.equal(await digest(), original);
    console.log(route, 'cancelled and confirmed the cord, original history intact');
    const [bell] = await savedBeats('nell/bell');
    console.log(route, 'crossed', start.key, original, 'bell', bell);
    assert.deepEqual(bell, [0, 34, 176]);
    await pause('town');
    await press(button(/^Keep a copy/));
    const name = 'W'.repeat(60);
    if (touch) { await q('.naming input').fill(name); await press(q('.naming button[type=submit]')); }
    else { await p.keyboard.type(name); await key('Enter'); }
    await q('.copies h3').filter({hasText:name}).waitFor();
    await look('saved', '.down');
    console.log(route, 'copy saved');
    await press(button('Let it go: ' + name));
    assert.equal(await q('.twice :focus').textContent(), 'Keep it');
    await press(button('Keep it'));
    if (!touch) {
      // On the wide layout another section can open before a question closes.
      await press(button(/^Start a new town/));
      await open('settings');
    }
    await resume();
    await p.reload();
    const mystery = button('A saved mystery');
    await mystery.waitFor();
    await photo('resume');
    await press(mystery);
    await p.waitForFunction(() => everett.frame?.view.key === 'bench/table');
    await ready();
    await answer('cards kit find');
    for (let i = 0; i < 20 && (await state()).key.startsWith('bench/watch'); i++) await act('on');
    assert.equal((await state()).key, 'bench/after');
    const findings = await q('.read-page').innerText();
    assert.match(findings, /Nell held the boat/);
    assert.match(findings, /Ruth held the bus/);
    assert.match(findings, /Kit got there before the lamp went out/);
    assert.match(findings, /Three people stood on the platform/);
    await photo('butterfly');
    await answer('how sum in');
    assert.notEqual((await state()).here, start.here);
    console.log(route, 'fork', (await state()).here);
    await pause('histories');
    await press(button('Go there: The first one'));
    await p.waitForFunction(() => everett.frame.here === 'a');
    await ready();
    assert.equal(await digest(), original);
    await pause('histories');
    await press(q('.histories .let'));
    await look('undo', '.down');
    assert.notEqual(await q('.histories .back-again').evaluate(b => getComputedStyle(b.closest('li')).position), 'fixed');
    await press(q('.histories .back-again'));
    await resume();
    console.log(route, 'returned to original and undid removal');
    await answer('gus breathe up ask kettle promise take stay tap on hob find water me left');
    const headings = await q('.r-cut').allTextContents();
    assert.equal(headings.filter(h => h === 'Gus').length, 1, 'camera cuts did not change whose life this is');
    assert.equal(await q('.r-time').last().textContent(), '6:05 pm', 'clock on reaching the porch');
    await photo('porch');
    await answer('answer bed n8 word mine crew n21 n3 n8 give desk crew go true in left bed dell finch thea hall tune nell crab home dell light sit play');
    const end = await state();
    console.log(route, 'life', end);
    assert.match(end.key, /^under.*\/drift$/);
    assert.ok(end.acts.includes('thea') && end.acts.includes('dell'));
    const lastBreath = q('.r-see').filter({ hasText: 'You breathe out for the last time.' });
    assert.equal(await lastBreath.count(), 1);
    const box = await lastBreath.boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= height, 'Gus’s last breath is in view above the choices');
    const duets = await savedBeats('gus1/left', 'gus2/left', 'gus3/last');
    assert.deepEqual(duets, Array(3).fill([0, 62, 124]));
    const readings = await inputs('gus1/tuner', 'gus3/note');
    const pitch = readings.map(x => x.cents), ending = await digest();
    assert.ok(pitch.every(x => Number.isInteger(x) && Math.abs(x) <= 30));
    assert.equal(readings[1].measured, true);
    console.log(route, 'last duet', duets.at(-1), 'pitch in cents', pitch, 'ending', ending);
    await photo('end');
    // Restoring the earlier named copy alone can conceal a later failed
    // autosave. Settle the last answer and open it again from disk first.
    const saves = await p.evaluate(() => {
      dispatchEvent(new Event('pagehide'));
      return everett.link.ask({k:'keep', ask:{do:'list'}});
    });
    const auto = saves.find(s => s.slot === 'auto');
    assert.ok(auto && !auto.held, 'the last answer must be kept on disk');
    assert.equal(await q('.notice').count(), 0, 'a previous warning should clear after a successful save');
    await p.reload();
    await press(q('#door.known .yes'));
    await ready();
    assert.equal((await state()).key, end.key);
    assert.equal(await digest(), ending);
    console.log(route, 'reopened the completed life', ending);
    await pause('town');
    await press(button('Go there: ' + name));
    await p.waitForFunction(n => everett.frame.length === n, start.n);
    await ready();
    assert.equal(await digest(), original);
    await photo('restored');
    assert.deepEqual(problems, []);
    console.log(route, 'recovered', original, path.length, 'actions', ((Date.now()-started)/1000).toFixed(1) + 's');
    return { original, pitch, ending };
  } catch (e) {
    console.error(route, path.join(' '), await state(), problems);
    await photo('error');
    throw e;
  } finally {
    const video = p.video();
    await p.close();
    if (video) {
      await video.saveAs(join(shots, 'focus.webm'));
      await video.delete();
    }
  }
}
