// Words stand beside things: never on the thing they belong to, never on one
// another, and with a line that never runs through any of them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bits } from '../src/core/dice.ts';
import { crosses, place, shorten, type Block, type Rect } from '../src/play/labels.ts';

const rnd = (...k: number[]) => bits(4711, k[0], k[1] ?? 0, k[2] ?? 0) / 4294967296, hit = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const SCREENS = [[1440, 900], [1280, 720], [390, 844], [360, 740], [320, 568], [844, 390]] as const;

test('a pointer stops at the sleeve or the first face, even on a long diagonal', () => {
  assert.deepEqual(shorten([180, 140, 100, 140], 12, 8, []), [168, 140]);
  const rail = [720, 960, 0, 0] as const, child = { x: 93, y: 124, r: 11 };
  const behind = { x: 300, y: 400, r: 60 };
  for (const list of [[child, behind], [behind, child]]) {
    const [x, y] = shorten(rail, 18, 18, list);
    assert.ok(Math.abs(Math.hypot(x, y) - 139) < .001);
  }
  assert.deepEqual(shorten([0, 0, 92, 125], 12, 10, [child]), [92, 125]);
});

for (const fresh of [false, true]) test(`no label covers its own thing, another label or a pointer, on any screen${fresh ? ', when the picture has come to rest' : ''}`, () => {
  let crossed = 0, lines = 0, far = 0;
  for (const [n, [W, H]] of SCREENS.entries()) for (let k = 0; k < 160; k++) {
    const many = 1 + Math.floor(rnd(n, k, 1) * (W < 620 ? 3 : 5)), blocks = Array.from({ length: many }, (_, i): Block => ({ x: 30 + rnd(n, k, i * 9 + 2) * (W - 60), y: 40 + rnd(n, k, i * 9 + 3) * (H - 190), rx: 10 + rnd(n, k, i * 9 + 4) * 40, ry: 10 + rnd(n, k, i * 9 + 5) * 30, w: 90 + rnd(n, k, i * 9 + 6) * (W < 620 ? 150 : 210), h: 44 + (rnd(n, k, i * 9 + 7) < .3 ? 24 : 0), was: null }));
    const foot = H < 480 ? 60 : W < 620 ? 118 : 96, put = place(blocks, { w: W, h: H, head: 8, foot }, [{ x: W - 62, y: 0, w: 62, h: 62 }], [], [], fresh);
    put.forEach((p, i) => {
      assert.ok(p.x >= 7.9 && p.x + p.w <= W - 7.9 && p.y >= 7.9 && p.y + p.h <= H - foot + .1, 'inside the picture'); assert.ok(!hit(p, { x: blocks[i].x - 9, y: blocks[i].y - 9, w: 18, h: 18 }), `label ${i} of ${many} at ${W}×${H} stands on its own mark`);
      for (let j = 0; j < i; j++) assert.ok(!hit(p, put[j]), `labels ${j} and ${i} at ${W}×${H} overlap`); assert.ok(!hit(p, { x: W - 62, y: 0, w: 62, h: 62 }));
      if (p.line) { lines++; assert.ok(!crosses(p.line, { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 2 }), 'its line stops at its edge'); if (put.some((q, j) => j !== i && crosses(p.line!, q))) crossed++; if (Math.hypot(p.line[2] - p.line[0], p.line[3] - p.line[1]) > 200) far++; }
    });
  }
  assert.ok(crossed < lines * (fresh ? .004 : .02), `${crossed} of ${lines} lines run through somebody else's words`); assert.ok(far < lines * .03, `${far} of ${lines} are far from what they belong to`);
});

test('a face is left alone while there is anywhere else, and a label stays where it stood', () => {
  const block: Block = { x: 640, y: 380, rx: 60, ry: 80, w: 200, h: 44, was: null }, face = { x: 640, y: 300, r: 40 }, body = { x: 580, y: 260, w: 120, h: 400 };
  const [a] = place([block], { w: 1280, h: 720, head: 8, foot: 96 }, [], [face], [body]); assert.equal(a.side, 'right'); assert.ok(a.x >= 700); assert.ok(!hit(a, body));
  // Somebody else's face where it would like to be: it goes to the other side.
  const [b] = place([block], { w: 1280, h: 720, head: 8, foot: 96 }, [], [face, { x: 780, y: 380, r: 45 }], [body]); assert.ok(b.x + b.w < 640 || Math.abs(b.y + 22 - 380) > 60);
  // The thing drifts across the middle of the picture. The words do not jump over it.
  let was: [number, number] = [a.x - block.x, a.y - block.y]; for (let x = 640; x < 860; x += 4) { const [p] = place([{ ...block, x, was }], { w: 1280, h: 720, head: 8, foot: 96 }, [], [], []); assert.equal(p.side, 'right', `at ${x}`); was = [p.x - x, p.y - block.y]; }
});
