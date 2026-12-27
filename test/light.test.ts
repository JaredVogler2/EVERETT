// Light that has already touched something. A room is a place where it should add up.
import assert from 'node:assert/strict'; import { test } from 'node:test';
import { Kit } from '../src/render/kit.ts';
import { patchesOf } from '../src/render/bounce/patches.ts';
import { between, Mill, half } from '../src/render/bounce/mill.ts';
import { PIECES } from '../src/render/pieces/landing/index.ts';
import { SWITCHED } from '../src/play/layout.ts';
import { RAYS } from '../src/render/bounce/mill.ts';
import { reach, type Bulb, type Field, type Weather } from '../src/render/bounce/field.ts';

const W = 6, H = 3, T = .3, GRAY = 0xbababa; // reflects about half
const DAY: Weather = { sun: [.6, .5, .62], light: [5, 4.6, 4], sky: new Float32Array(RAYS * 3).fill(.8), ground: [.4, .4, .35] }, NIGHT: Weather = { sun: [0, 1, 0], light: [0, 0, 0], sky: new Float32Array(RAYS * 3), ground: [0, 0, 0] };
/** Four walls, a floor and a roof. With `window` there is a hole in the wall towards +X. */
function box(window = false) {
  const k = new Kit(3); k.paint({ c: GRAY, m: 0, vary: 0 }); k.box(W + 2 * T, T, W + 2 * T, 0, -T, 0).box(W + 2 * T, T, W + 2 * T, 0, H, 0).box(T, H, W + 2 * T, -W / 2 - T / 2, 0, 0).box(W, H, T, 0, 0, -W / 2 - T / 2).box(W, H, T, 0, 0, W / 2 + T / 2);
  const x = W / 2 + T / 2; if (!window) k.box(T, H, W + 2 * T, x, 0, 0); else { k.box(T, .9, W + 2 * T, x, 0, 0).box(T, .5, W + 2 * T, x, H - .5, 0); for (const s of [-1, 1]) k.box(T, H - 1.4, 2, x, .9, s * 2.3); } return k.build();
}
function room(window: boolean, w: Weather, lamps: Bulb[] = []) {
  const m = new Mill(); m.part({ id: 'box', body: 'land', patches: patchesOf(box(window)), x: 0, y: 0, z: 0, ry: 0 }); m.room({ id: 'r', body: 'land', x: 0, y: 0, z: 0, w: W, h: H, d: W, ry: 0, cells: 1, closed: true }); for (const _ of m.bake('r')) void _;
  const baked = m.light('r', w, 1, lamps, true)!; const f = (m as unknown as { rooms: Map<string, { field: Field }> }).rooms.get('r')!.field; return { baked, f, l: f.l as { nx: number; ny: number; nz: number; at(i: number, j: number, k: number, o: Float32Array): void } };
}
const UP = [0, 1, 0] as const, mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

test('a shut box is dark, however bright the day', () => { const { f, l } = room(false, DAY); let most = 0; for (let i = 0; i < l.nx * l.ny * l.nz; i++) for (const d of [UP, [0, -1, 0], [1, 0, 0], [0, 0, 1]] as const) most = Math.max(most, ...f.look(i, d)); assert.ok(most < .004, 'light got in: ' + most); });

test('what a lamp gives a gray room is what it ought to be', () => {
  const lamp: Bulb = { x: 0, y: 1.6, z: 0, r: 40, c: [1, 1, 1], own: true }, { f, l } = room(false, NIGHT, [lamp]);
  // By hand: what every wall gets straight from the lamp, on average; then half of it goes round again, and half of that.
  let sum = 0, area = 0; const wall = (p: (a: number, b: number) => [number, number, number], n: readonly number[], A: number, B: number) => { for (let a = .05; a < A; a += .1) for (let b = .05; b < B; b += .1) { const q = p(a, b), dx = lamp.x - q[0], dy = lamp.y - q[1], dz = lamp.z - q[2], d2 = dx * dx + dy * dy + dz * dz; sum += reach(d2, lamp.r) * Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / Math.sqrt(d2)); area++; } };
  const h = W / 2; wall((a, b) => [a - h, 0, b - h], [0, 1, 0], W, W); wall((a, b) => [a - h, H, b - h], [0, -1, 0], W, W); for (const s of [-1, 1]) { wall((a, b) => [s * h, b, a - h], [-s, 0, 0], W, H); wall((a, b) => [a - h, b, s * h], [0, 0, -s], W, H); }
  const lin = ((0xba / 255 + .055) / 1.055) ** 2.4, want = sum / area * lin / (1 - lin), got: number[] = []; const o = new Float32Array(3);
  for (let j = 0, i = 0; j < l.ny; j++) for (let k = 0; k < l.nz; k++) for (let x = 0; x < l.nx; x++, i++) { l.at(x, j, k, o); const edge = h - Math.max(Math.abs(o[0]), Math.abs(o[2])); if (edge < .5 && o[1] > .3 && o[1] < H - .3) { const d: [number, number, number] = Math.abs(o[0]) > Math.abs(o[2]) ? [-Math.sign(o[0]), 0, 0] : [0, 0, -Math.sign(o[2])]; got.push(f.look(i, d)[1]); } }
  const g = mean(got); assert.ok(g > want * .7 && g < want * 1.35, `by hand ${want.toFixed(4)}, by the mill ${g.toFixed(4)}`);
});

test('daylight comes in where the window is, and thins out on the way', () => {
  const { f, l } = room(true, DAY), o = new Float32Array(3), near: number[] = [], far: number[] = []; for (let j = 0, i = 0; j < l.ny; j++) for (let k = 0; k < l.nz; k++) for (let x = 0; x < l.nx; x++, i++) { l.at(x, j, k, o); if (o[1] > 1.6 || o[1] < .6 || Math.abs(o[2]) > 1) continue; const v = f.look(i, UP)[1]; if (o[0] > 1.6 && o[0] < 2.8) near.push(v); if (o[0] < -1.8 && o[0] > -2.8) far.push(v); }
  assert.ok(mean(far) > .01, 'the far end is black'); assert.ok(mean(near) > mean(far) * 1.8, `${mean(near)} by the window, ${mean(far)} at the back`);
});

test('the same room twice is the same room', () => { const a = room(true, DAY).baked, b = room(true, DAY).baked; assert.deepEqual(a.data, b.data); });

test('half floats come back as they went', () => { const back = (h: number) => { const s = h & 0x8000 ? -1 : 1, e = h >> 10 & 31, m = h & 1023; return e ? s * 2 ** (e - 15) * (1 + m / 1024) : 0; }; for (const v of [0, .001, .02, 1, -1, 3.75, -.33, 900]) assert.ok(Math.abs(back(half(v)) - v) <= Math.abs(v) * .001 + 1e-4, String(v)); });

test('from one light to another there is nothing in between that was in neither', () => {
  const back = (h: number) => { const s = h & 0x8000 ? -1 : 1, e = h >> 10 & 31, m = h & 1023; return e ? s * 2 ** (e - 15) * (1 + m / 1024) : 0; }, A = [0, .02, 3, .4, -.2, .3, -1], B = [.5, .5, .01, .4, -.9, -.3, 2], a = Uint16Array.from(A, half), b = Uint16Array.from(B, half);
  assert.deepEqual(between(a, b, 0), a); assert.deepEqual(between(a, b, 1), b); let was = A.map((_, i) => back(a[i]));
  for (let k = .1; k < .999; k += .1) { const now = [...between(a, b, k)].map(back); now.forEach((v, i) => { const up = B[i] >= A[i]; assert.ok(up ? v >= was[i] - 1e-6 && v <= B[i] + .002 : v <= was[i] + 1e-6 && v >= B[i] - .002, `${A[i]} to ${B[i]}: ${v} at ${k.toFixed(1)}`); }); was = now; }
});

test('lights out in the attic, and only the lamp over the sink is left', () => {
  const lamps = PIECES.wrenRoom({ door: false }).lights, out = (names: string[]) => lamps.filter(l => SWITCHED.some(([n, at, by]) => names.includes(n) && l.at.every((v, i) => Math.abs(v - at[i]) < by[i]))).map(l => l.name).sort(), all = lamps.map(l => l.name).sort();
  assert.deepEqual(all, ['wren.kitchen', 'wren.lamp', 'wren.room', 'wren.sewing']); assert.deepEqual(out(['wrenLamp']), ['wren.lamp']); assert.deepEqual(out(['wrenLamp', 'wrenTable']), ['wren.lamp', 'wren.room', 'wren.sewing']);
});
