// Words stand beside things: never on the thing they belong to, never on one
// another, and with a line that never runs through any of them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bits } from '../src/core/dice.ts';
import { crosses, place, shorten, SHIRT, tangled, type Block, type Rect } from '../src/play/labels.ts';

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

test('the old line from Jo to her name cut straight across Dell’s', () => {
  const jo = [80, 394, 150, 410] as const, dell = [124, 379, 124, 512] as const;
  assert.ok(tangled(jo, dell) && tangled(dell, jo));
  assert.ok(!tangled([80, 394, 80, 510], dell));
  assert.ok(!tangled([80, 394, 95, 399], dell));
});

test('words stay off the tapping fingers without stopping a line on the wrong side of the hands', () => {
  const hand = { x: 460, y: 245, r: 17, labelOnly: true };
  assert.deepEqual(shorten([435, 245, 496, 245], 3, 3, [hand]), [438, 245]);
  assert.deepEqual(shorten([435, 245, 496, 245], 3, 3, [{ ...hand, labelOnly:false }]), [482, 245]);
});

test('the opening question reaches Dell between his tapping hands', () => {
  const dell = { x:741, y:575, rx:60, ry:44, w:317, h:44, seated:true, was:null };
  const eyes = { x:743, y:478, r:51 };
  for (let i = -5; i <= 5; ++i) {
    const hands = [{ x:791, y:554+i, r:38, labelOnly:true }, { x:694, y:563-i, r:38, labelOnly:true }];
    const [spot] = place([dell], { w:1440, h:900, head:8, foot:96 }, [], [eyes,...hands], [], true);
    assert.ok(spot.line);
    for (const hand of hands) {
      assert.ok(!crosses(spot.line, { x:hand.x-23, y:hand.y-23, w:46, h:46 }));
    }
    const [x,y] = shorten(spot.line, dell.rx * SHIRT.x, dell.ry * SHIRT.y, [eyes,...hands]);
    assert.ok(Math.hypot(x-dell.x, y-dell.y) < 11);
  }
});

test('the actual four seats leave clear lines through a change of pose and a longer name', () => {
  // Rounded CSS geometry from Gus’s place, about 2.3 s after the
  // buttons appeared. At this moment Jo used to cross Dell’s label.
  for (const {w,h,raw,heads,edge} of [
    {w:390,h:844,raw:[[316,403,48,31,99],[73,391,47,31,94],[266,375,28,19,119],[123,376,27,19,106]],
      heads:[[314,323,37],[50,316,37],[110,327,22],[270,327,22],[14,342,12],[247,337,14],[151,337,14]],edge:674},
    {w:1440,h:900,raw:[[953,409,91,60,103],[482,390,90,59,97],[854,362,52,36,123],[581,364,52,36,110]],
      heads:[[964,254,70],[433,243,69],[555,270,42],[863,270,42],[175,288,34]],edge:790},
  ]) {
    const faces = heads.map(([x,y,r]) => ({x,y,r}));
    const kept = [{x:w-62,y:0,w:62,h:62},{x:w-164,y:edge,w:164,h:44}];
    const room = {w,h,head:8,foot:w<620?118:96};
    const seats: Block[] = raw.map(([x,y,rx,ry,w]) => ({x,y,rx,ry,w,h:44,was:null,seated:true}));
    let last: Rect[] | undefined;
    for (let frame = 0; frame < 90; ++frame) {
      for (const [i,p] of seats.entries()) {
        p.x = raw[i][0] + Math.sin(frame/13+i)*5; p.y = raw[i][1] + Math.sin(frame/17-i)*4;
        if (frame === 45 && i === 2) p.w += 12;
      }
      const spots = place(seats, room, kept, faces, [], frame === 0 || frame === 45);
      for (const [i,spot] of spots.entries()) {
        assert.ok(spot.line);
        assert.ok(spot.y > seats[i].y && spot.y + spot.h < h-room.foot);
        const line = spot.line;
        for (const r of [...spots,...kept]) if (spot !== r) {
          assert.ok(!hit(spot, r) && !crosses(line, r));
        }
        for (const other of spots) if (other.line && spot !== other) assert.ok(!tangled(line, other.line));
        if (last && frame !== 45) assert.ok(Math.hypot(last[i].x-spot.x,last[i].y-spot.y) < 1);
        seats[i].was = [spot.x-seats[i].x,spot.y-seats[i].y];
      }
      last = spots;
    }
  }
});

test('at the mess table every pointer reaches its own shirt, including Hollis behind Kit', () => {
  const places = [[337, 397, 54, 37, 106], [55, 387, 51, 37, 99], [277, 369, 31, 22, 117], [92, 379, 31, 22, 107]];
  const seats = places.map(([x, y, rx, ry, w]) => ({ x, y, rx, ry, w, h: 44, was: null, seated: true }));
  const bodies = seats.map(({ x, y, rx, ry }) => ({ x: x - rx, y: y - ry, w: rx * 2, h: ry * 3 }));
  const faces = [[341, 302, 43], [30, 298, 43], [278, 313, 27], [97, 311, 30]].map(([x, y, r]) => ({ x, y, r }));
  const spots = place(seats, { w: 390, h: 844, head: 8, foot: 42 }, [], faces, bodies, true);
  for (const [i, { line }] of spots.entries()) {
    assert.ok(line);
    const { x, y, rx, ry } = seats[i];
    const [a, b] = shorten(line, rx * SHIRT.x, ry * SHIRT.y, faces);
    assert.ok(Math.hypot(x - a, y - b) < 10);
    assert.ok(faces.every(f => Math.hypot(a - f.x, b - f.y) > f.r));
    assert.ok(spots.every(s => !s.line || !tangled(line, s.line)));
  }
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
