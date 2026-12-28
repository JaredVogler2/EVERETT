// Focus, touch and geometry of the actual first choices. Project known marks
// into the DOM without starting a GPU or scripting the simulation's answers.
// Use tools/look.mjs first-look separately to check the camera and the objects.
import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';
import { rig } from '../test/wander.ts';
import { Game } from '../src/core/game.ts';

const { values } = parseArgs({ options: {
  webkit: { type: 'boolean' }, shots: { type: 'string' },
} });
if (values.shots) await mkdir(values.shots, { recursive: true });
const acts = Game.create(rig(), 1, 'nell').view.acts;
assert.equal(acts.length, 6);
const site = await createServer({
  configFile: false, logLevel: 'error', appType: 'custom',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
let browser;
try {
  await site.listen();
  const url = 'http://127.0.0.1:' + site.httpServer.address().port;
  browser = values.webkit ? await webkit.launch({ executablePath: process.env.WEBKIT_EXECUTABLE ?? webkit.executablePath() }) : await chromium.launch({ args: ['--disable-gpu'] });
  const page = await browser.newPage({
    hasTouch: true, reducedMotion: 'reduce', deviceScaleFactor: 1,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(Number(process.env.EVERETT_TEST_TIMEOUT) || 90_000);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route(url + '/', r => r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><div id="ui"></div>',
  }));
  await page.goto(url + '/');
  await page.evaluate(async acts => {
    await import('/src/play/ui.css');
    await import('/src/play/controls.css');
    const { Handles } = await import('/src/play/handles.ts');
    const handles = window.handles = new Handles(document.querySelector('#ui'));
    window.log = [];
    handles.onpick = (a, seen) => window.log.push([a.id, seen]);
    handles.show(acts);
    const home = { dell: [.58, .60], sock: [.31, .65] };
    const room = { ...home, radio: [.2,.3], quay: [.75,.34], chart: [.43,.42], cord: [.18,.52] };
    window.draw = ({ scale, pose, notch }) => {
      if (scale) {
        const style = document.documentElement.style;
        style.setProperty('--text', String(scale));
        style.setProperty('--side', notch ? '48px' : '12px');
        style.setProperty('--low', notch ? '34px' : '14px');
        handles.refit();
      }
      const w = innerWidth, h = innerHeight;
      const mark = ({ id }) => {
        const [x, y] = (pose === 'crowd' ? room : pose === 'open' ? home : pose === id ? room : {})[id] || [-2, .5];
        const person = id === 'dell';
        return { x: x*w, y: y*h, front: x > 0, side: id === 'quay' ? 1 : -1,
          far: 1.5, rx: person ? 72 : 90, ry: person ? 90 : 44, hem: person };
      };
      for (let i = 0; i < 4; i++) handles.update(.31, mark, w, h, true, [{x:.58*w, y:.55*h, r:40}]);
      const column = handles.root.classList.contains('column');
      const buttons = [...handles.root.querySelectorAll('button')];
      const issues = [];
      for (const [i,b] of buttons.entries()) {
        const d = b.dataset.id;
        const box = b.getBoundingClientRect();
        const tag = b.getAttribute('aria-label');
        if (d !== acts[i].id || !tag.includes(acts[i].say) || !b.querySelector('.pin-cost')?.innerText) issues.push('missing '+d);
        if (b.offsetWidth < 44 || b.offsetHeight < 44 || getComputedStyle(b).pointerEvents === 'none') issues.push('small '+d+' '+b.offsetWidth+'×'+b.offsetHeight);
        // A pointer is deliberately painted outside the button. Check
        // text and cost against both edges, separately from the line.
        for (const t of b.querySelectorAll('span')) {
          const r = t.getBoundingClientRect();
          if (r.left < box.left-1 || r.right > box.right+1 || t.scrollWidth > t.clientWidth+1) issues.push('overflow '+d+' '+t.className);
        }
        if (box.left < -1 || box.right > w + 1 || (!column && (box.top < -1 || box.bottom > h+1))) issues.push('clipped '+d);
        if (!column && buttons.slice(0,i).some(a => {
          const x = a.getBoundingClientRect();
          return Math.min(x.right,box.right) - Math.max(x.left,box.left) > 1 && Math.min(x.bottom,box.bottom) - Math.max(x.top,box.top) > 1;
        })) issues.push('overlap '+d);
        if (!column && pose === 'open' && d === 'sock') {
          const line = b.querySelector('.pin-lead');
          const r = line.getBoundingClientRect();
          const x = .31*w, y = .65*h;
          if (!b.classList.contains('led') || !(Math.min(Math.abs(x-r.right),Math.abs(x-r.left)) < 3 && Math.min(Math.abs(y-r.top),Math.abs(y-r.bottom)) < 3)) issues.push('sock end');
          const x1 = Math.abs(x-r.right) < 3 ? r.left : r.right, y1 = Math.abs(y-r.top) < 3 ? r.bottom : r.top;
          for (const a of buttons) if (a !== b && (w < 620 || h <= 480)) {
            const q = a.getBoundingClientRect();
            for (let t=0; t<=1; t+=.025) {
              const u = x+(x1-x)*t, v = y+(y1-y)*t;
              if (u>q.left+1 && u<q.right-1 && v>q.top+1 && v<q.bottom-1) { issues.push('sock through '+a.dataset.id); break; }
            }
          }
        }
      }
      if (column && handles.root.scrollWidth > handles.root.clientWidth+1) issues.push('wide tray');
      return {column, count:buttons.length, ways:buttons.filter(b=>b.classList.contains('bearing')).length, issues};
    };
  }, acts);
  const issues = [];
  let layouts = 0, trays = 0;
  const sizes = [[390,844],[844,390],[320,568],[568,320],[360,740],[1280,720],[1440,900]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({ width, height });
    const notch = width === 844;
    for (const scale of [1,2,1]) {
      for (const pose of ['open','crowd','away','cord']) {
        const out = await page.evaluate(x => window.draw(x), { scale, pose, notch });
        const name = [width, height, scale, pose].join('-');
        if (values.shots && pose === 'open' && width < 1000) await page.screenshot({ path: join(values.shots, name+'.png') });
        if (out.issues.length || out.count !== 6) issues.push([name, out]);
        if (width === 390 && scale === 1 && pose === 'open') assert.equal(out.ways, 4, name);
        layouts++;
        if (out.column) trays++;
      }
      const reachable = await page.evaluate(() => {
        const out = [];
        for (const b of window.handles.root.querySelectorAll('button')) {
          b.focus({ preventScroll: true });
          const r = b.getBoundingClientRect(), root = b.parentElement.getBoundingClientRect();
          const x = r.left + r.width/2, y = (Math.max(r.top,root.top) + Math.min(r.bottom,root.bottom))/2;
          if (!b.contains(document.elementFromPoint(x,y))) out.push(b.dataset.id);
        }
        return out;
      });
      if (reachable.length) issues.push([width,height,scale,'inaccessible on focus',reachable]);
    }
  }
  await page.setViewportSize({width:390,height:844});
  const cord = page.locator('button[data-id=cord]');
  const hidden = await page.evaluate(() => {
    const h = window.handles;
    const stale = h.root.querySelector('button');
    h.show(h.acts);
    // A click queued on the previous question and two ways of activating
    // the next choice before layout cannot answer for the player.
    stale.click();
    h.root.querySelector('button').click();
    h.key(1);
    return window.log.splice(0);
  });
  assert.deepEqual(hidden, []);
  await page.evaluate(() => window.draw({scale:1,pose:'open'}));
  await cord.tap();
  assert.match(await cord.getAttribute('aria-label'), /^Turn toward Bell cord\./);
  await page.evaluate(() => window.draw({pose:'cord'}));
  assert.equal(await cord.locator('.pin-say').innerText(), acts[5].say);
  await cord.tap();
  await page.evaluate(() => { window.draw({scale:2,pose:'crowd'}); window.handles.key(1); });
  await page.keyboard.press('Enter');
  assert.deepEqual(await page.evaluate(() => window.log), [['cord',false],['cord',true],['quay',true],['quay',true]]);
  // The first offer, the other side of the river with Bram collecting,
  // and Kit looking up after putting the wind-up bird away.
  let offers = 0;
  for (const pilot of ['sail', 'wait']) {
    const g = Game.create(rig(), 1, 'nell');
    for (let i = 0; i < 24 && g.view.key !== 'kit/token'; i++) {
      g.act(g.view.key === 'nell/bell' ? pilot : g.view.key === 'kit/breath' ? 'wait' : g.suggest());
    }
    assert.equal(g.view.key, 'kit/token');
    for (const turn of [false, true]) {
      if (turn) g.act('heron');
      await page.evaluate(acts => handles.show(acts), g.view.acts);
      for (const [width,height] of sizes) {
        await page.setViewportSize({width, height});
        for (const scale of [1, 2]) {
          const out = await page.evaluate(({scale, turn, acts}) => {
            const w = innerWidth, h = innerHeight, style = document.documentElement.style;
            style.setProperty('--text', String(scale));
            style.setProperty('--side', w === 844 ? '48px' : '12px');
            style.setProperty('--low', '34px');
            handles.refit();
            const mark = ({id}) => {
              const free = id === 'heron', jo = id !== 'keep';
              const front = free || turn === jo;
              return { x:w * (free ? .5 : jo ? .74 : .52), y:h * (free ? .74 : jo ? .52 : .56),
                side: jo ? 1 : -1, front, free, rx:free ? 10 : 36, ry:free ? 10 : 66, hem:!free, far:2 };
            };
            for (let i = 0; i < 8; i++) handles.update(.31, mark, w, h, true,
              [{x:w * (turn ? .74 : .52), y:h * .49, r:28}], null, [], true);
            const column = handles.root.classList.contains('column');
            const failures = [], buttons = [...handles.root.querySelectorAll('button')];
            if (buttons.length !== acts.length) failures.push('lost a choice');
            const tray = handles.root.getBoundingClientRect();
            if (column && (tray.bottom > h * .415 || tray.top < 0 || tray.height < 44)) failures.push('tray over eyes');
            if (column && tray.right > w - (w === 844 ? 48 : 12) - 45 && tray.top < 56) failures.push('tray over pause');
            for (const [i, b] of buttons.entries()) {
              const id = b.dataset.id;
              if (!b.getAttribute('aria-label').includes(acts[i].say) || id !== acts[i].id) failures.push(id + ' name');
              b.focus({preventScroll:true});
              const r = b.getBoundingClientRect(), root = handles.root.getBoundingClientRect();
              const x = (r.left + r.right) / 2, y = (Math.max(r.top,root.top) + Math.min(r.bottom,root.bottom)) / 2;
              // Use the border box for size. Subtracting two transformed
              // edges can turn a 44px button into 43.99997px.
              if (b.offsetWidth < 44 || b.offsetHeight < 44 || !b.contains(document.elementFromPoint(x,y))) failures.push(id + ' reach ' + [b.offsetWidth,b.offsetHeight,x,y]);
              if (r.left < -1 || r.right > w+1) failures.push(id + ' width');
              for (const span of b.querySelectorAll('span')) {
                const text = span.getBoundingClientRect();
                if (text.width && (text.left < r.left - 1 || text.right > r.right + 1 || span.scrollWidth > span.clientWidth + 1)) failures.push(id + ' ' + span.className + ' overflow');
              }
              if (w >= 900 && h >= 500 && Math.min(root.bottom,r.bottom) > h * .57 && r.left < w * .665 && r.right > w * .48) failures.push(id + ' fingertips');
              if (h > w && Math.min(root.bottom,r.bottom) > h * .66 && r.left < w * .78 && r.right > w * .42) failures.push(id + ' tips in portrait');
              if (Math.min(root.bottom,r.bottom) > h * .735 && r.left < w * .71 && r.right > w * .53) failures.push(id + ' palm');
            }
            // On a walk the question waits at the rail. Replacing the
            // controls must not drop keyboard focus, expose a stale
            // choice or lose a discovery that arrives while away.
            const original = handles.acts;
            const stale = buttons.at(-1);
            const count = window.log.length;
            for (const [id, say] of [['back-to-jo', 'Walk back to Jo'], ['stop-walking', 'Stop walking']]) {
              handles.detour({ id, say });
              handles.update(.31, mark, w, h, true, [], null, [], true);
              const b = handles.root.querySelector('button');
              if (handles.count !== 1 || b.dataset.id !== id || b !== document.activeElement) failures.push(id + ' focus');
              const r = b.getBoundingClientRect();
              if (r.left < 0 || r.right > w || r.bottom > h - 34 || r.top < 0 || b.offsetHeight < 44 || b.offsetWidth < 44 ||
                  !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) failures.push(id + ' reach');
              stale.click();
              if (window.log.length !== count || handles.key(2)) failures.push('stale choice');
              handles.add({ id: 'late', say: 'Look again' });
              if (handles.count !== 1) failures.push('premature discovery');
            }
            handles.detour(null);
            for (let n = 0; n < 4; n++) handles.update(.31, mark, w, h, true, [], null, [], true);
            if (handles.acts.at(-1)?.id !== 'late' || handles.count !== original.length + 1 ||
                original.some((a,i) => handles.acts[i] !== a)) failures.push('changed options');
            if (document.activeElement !== handles.root.querySelector('button')) failures.push('lost focus');
            handles.detour({ id: 'away', say: 'Back' });
            handles.show(original);
            if (handles.away) failures.push('old walk survived a new question');
            return {column, failures};
          }, {scale, turn, acts: g.view.acts});
          if (out.failures.length) issues.push([pilot,width,height,scale,turn,out]);
          offers++;
        }
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), browser.version(), { layouts, trays, offers, problems: issues.length });
  if (issues.length) console.error(JSON.stringify(issues, null, 2));
  assert.equal(issues.length, 0);
} finally {
  await browser?.close();
  await site.close();
}
