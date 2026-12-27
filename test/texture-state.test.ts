import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Vector3, type WebGLRenderer } from 'three';
import { Bounce } from '../src/render/bounce/bounce.ts';
import { CELL, LEVELS } from '../src/render/bounce/mill.ts';
import { patchesOf } from '../src/render/bounce/patches.ts';
import { Kit } from '../src/render/kit.ts';
import type { Word } from '../src/worker/bounce.ts';

test('a room light upload leaves the next narrow texture with its own row alignment', t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const data = new Uint16Array(CELL * CELL * LEVELS * 4 * 4);
  const worker = {
    postMessage(w: Word) {
      if (w.k !== 'light') return;
      worker.onmessage!({ data: { ask: w.ask, baked: { id: w.id, y: 0, h: 3, data, ms: 1, shut: 1 } } } as MessageEvent);
    },
    terminate() {},
  } as unknown as Worker;
  const bounce = new Bounce(() => worker);
  const room = new Kit(1).zone('shed', 6, 3, 4, 0, 0, 0, .1, 'wood').build();
  bounce.part('shed', 'land', null, patchesOf(room), room.zones, new Box3());
  now += 500;
  bounce.update(new Vector3(0, 1, 0), [], .1, true);

  // Three remembers gl.pixelStorei and skips calls that look redundant.
  const actual = new Map<number, number | boolean>(), cached = new Map(actual);
  let uploads = 0;
  const gl = {
    UNPACK_ALIGNMENT: 0x0cf5, UNPACK_FLIP_Y_WEBGL: 0x9240, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    pixelStorei(k: number, v: number | boolean) { actual.set(k, v); },
    texSubImage3D() {
      uploads++;
      assert.equal(actual.get(gl.UNPACK_ALIGNMENT), 2);
      assert.equal(actual.get(gl.UNPACK_FLIP_Y_WEBGL), false);
      assert.equal(actual.get(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL), false);
    },
  };
  const state = {
    activeTexture() {}, bindTexture() {},
    pixelStorei(k: number, v: number | boolean) {
      if (cached.get(k) !== v) { gl.pixelStorei(k, v); cached.set(k, v); }
    },
  };
  const renderer = { state, getContext: () => gl, properties: { get: () => ({ __webglTexture: {} }) } };
  state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  bounce.flush(renderer as unknown as WebGLRenderer, .1);
  bounce.close();
  assert.equal(uploads, 1);
  assert.deepEqual(actual, cached);
  state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  assert.equal(actual.get(gl.UNPACK_ALIGNMENT), 1, 'a 321-byte row must have no padding');
});
