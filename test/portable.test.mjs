// Execute the actual standalone export in a minimal DOM. This tests behavior,
// not rendering, browser compatibility or GPU support.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

function standalone() {
  const tmp = mkdtempSync(join(tmpdir(), 'everett-'));
  try {
    const path = join(tmp, 'game.html');
    execFileSync(process.execPath, [fileURLToPath(new URL('../tools/portable.mjs', import.meta.url)), path]);
    const html = readFileSync(path, 'utf8');
    assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+stylesheet/i);
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length, 1);
    return new Script(scripts[0][1], {filename: 'game.html'});
  } finally { rmSync(tmp, {recursive: true, force: true}); }
}
const game = standalone();

function visit(storage) {
  const events = {};
  let context;
  const scene = {classList: {toggle() {}}, contains: () => true};
  const elements = {'#scene': scene, '#restart': {}, '#sound': {}, h1: {focus() {}},
    '#water': {getContext(name) { context = name; return null; }}};
  for (const [id, element] of Object.entries(elements)) {
    element.addEventListener = (type, fn) => { if (type === 'click') events[id] = fn; };
  }
  game.runInNewContext({
    document: {querySelector: key => elements[key]}, window: {scrollTo() {}},
    localStorage: storage && {getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v)},
  });
  assert.equal(context, 'webgl2');
  return {
    html: () => scene.innerHTML,
    restart: events['#restart'],
    click(action) {
      const button = [...scene.innerHTML.matchAll(/<button\b[^>]*>/g)]
        .map(m => m[0]).find(b => b.includes(action === 'switch' ? 'class="switch"' : `data-action="${action}"`));
      assert.ok(button, `Missing rendered action ${action}`);
      const dataset = {action, index: button.match(/data-index="(\d+)"/)?.[1]};
      const classList = {contains: key => button.includes(`class="${key}"`)};
      events['#scene']({target: {closest: () => ({dataset, classList})}});
    },
  };
}

test('standalone without WebGL: all eight routes, save and reload, all single changes, compare and restart', () => {
  const pairs = [['sail','wait'], ['keep','give'], ['leave','hold']];
  const endings = new Set();
  for (const pilot of pairs[0]) for (const hand of pairs[1]) for (const driver of pairs[2]) {
    const storage = new Map();
    let page = visit(storage);
    const opening = page.html();
    const route = [pilot, hand, driver];
    for (const action of route) {
      page.click(action);
      const restored = visit(storage);
      assert.equal(restored.html(), page.html());
      page = restored;
    }
    const story = () => page.html().split('<div class="choices">')[0];
    const ending = story();
    endings.add(ending);
    assert.match(ending, /class="aftermath"/);
    const saved = () => JSON.parse([...storage.values()][0]).actions;
    for (const [i, pair] of pairs.entries()) {
      const other = pair.find(a => a !== route[i]);
      page.click(other);
      assert.deepEqual(saved(), route.map((choice, j) => i === j ? other : choice));
      assert.notEqual(story(), ending);
      page.click('switch');
      assert.deepEqual(saved(), route);
      assert.equal(story(), ending);
    }
    page.restart();
    assert.equal(page.html(), opening);
    assert.equal(visit(storage).html(), opening);
  }
  assert.equal(endings.size, 8);
});

test('standalone can finish with storage unavailable', () => {
  const page = visit();
  for (const action of ['wait','give','hold','sail','switch']) page.click(action);
  assert.match(page.html(), /class="aftermath"/);
});

test('every shift finishes, restores and opens the two-date explanation',()=>{
  let cases=0;
  for(const a of ['sail','wait'])for(const b of ['keep','give'])for(const c of ['leave','hold'])
    for(const d of ['freight','show','workshop'])for(const e of ['kitCargo','kitShow','coach'])for(const f of ['home','stay']){
      const storage=new Map();
      const page=visit(storage);
      for(const action of [a,b,c,'future',d,e,f]) page.click(action);
      assert.equal(visit(storage).html(),page.html());
      page.click('trace');
      assert.match(page.html(),/Projected finishes/);
      page.click('done');
      page.click('replan');
      assert.match(page.html(),/girl with the bird/);
      page.click('back');
      assert.match(page.html(),/Bellwether Cut/);
      cases++;
    }
  assert.equal(cases,144);
});

test('protect goals, find the smallest intervention, adopt and restore',()=>{
  const storage=new Map(), page=visit(storage);
  for(const action of ['wait','give','leave','future','workshop','coach','stay']) page.click(action);
  const first=page.html().split('<div class="choices">')[0];
  for(const action of ['goals','goal-story','goal-apprentice','goal-freight','lock','search'])page.click(action);
  assert.match(page.html(),/Something has to give/);
  for(const action of ['revise','lock','search'])page.click(action);
  assert.match(page.html(),/Change one decision/);
  assert.match(page.html(),/Give it to Jo → Keep the token/);
  page.click('adopt');
  assert.match(page.html(),/makes its slot/);
  const reload=visit(storage);
  reload.click('compare');
  assert.equal(reload.html().split('<div class="choices">')[0],first);
  reload.restart();
  assert.match(reload.html(),/Nell · Ferry pilot/);
});
