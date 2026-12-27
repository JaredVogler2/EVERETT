/** Runs in the page. Even steps, with a turn of the real world between them so that whatever is loading can arrive. */
export const TOOLS = () => {
  const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }), e = () => globalThis.everett;
  globalThis.looks = {
    async pass(s, fps = 30, stop) { for (let i = 0; i < s * fps; i++) { e().step(1 / fps, false); await breathe(); if (e().shop.owing) await new Promise(r => setTimeout(r, 25)); /* The clock waits for whoever is still building. */ if (stop?.()) return true; } return false; },
    /** Until somebody is asked something and nothing is still being built. */
    async settle(most = 150) { const asked = () => !e().performer.playing && !e().busy && (e().handles.count > 0 || e().held), ok = await this.pass(most, 20, asked); for (let calm = 0; calm < 6;) { await new Promise(r => setTimeout(r, 60)); e().step(1 / 30, false); calm = e().shop.owing ? 0 : calm + 1; } await this.pass(1.4); return ok; },
    /** One picture with every pass due, counted pass by pass. The river, the sun and a looking glass are not drawn afresh every time, so what a frame costs on the whole is less than that: `mean`. `worst` is all of them at once, which the stage takes care never happens while anybody plays. */
    cost() {
      const s = e().stage, r = s.renderer, was = r.renderBufferDirect, by = new Map(), m = s.means; if (!m?.suns) return {}; s.since.fill(99); s.foci.forEach(f => f.set(0, 9999, 0)); s.frame = -1; s.glasses.forEach(g => { g.since = 99; });
      r.renderBufferDirect = function (c, ...a) { const t = r.info.render.triangles, k = r.info.render.calls; was.call(r, c, ...a); const o = by.get(c) ?? [0, 0]; by.set(c, [o[0] + r.info.render.triangles - t, o[1] + r.info.render.calls - k]); };
      const turns = new Map(), N = 48; try { s.render(); for (const g of s.glasses) if (!by.has(g.cam) && g.wants(s.camera, 1)) s.lookInto(g); for (let i = 0; i < N * 2; i++) { const g = s.turn(); if (g) { g.since = 0; if (i >= N) turns.set(g.cam, (turns.get(g.cam) ?? 0) + 1); } } } finally { r.renderBufferDirect = was; } const every = c => c === s.water.cam ? Math.max(1, m.mirrorEvery) : s.glasses.some(g => g.cam === c) ? N / (turns.get(c) ?? 1) : Math.max(1, m.suns[s.suns.findIndex(q => q.shadow.camera === c)] ?? 1);
      let mean = 0, calls = 0, worst = 0; for (const [c, [t, k]] of by) { mean += t / every(c); calls += k / every(c); worst += t; }
      const [eyeTriangles, eyeCalls] = by.get(s.camera) ?? [0, 0];
      return { mean: Math.round(mean / 1000), often: Math.round(calls), worst: Math.round(worst / 1000), eye: Math.round(eyeTriangles / 1000), eyeTriangles, eyeCalls };
    },
    draw() { e().step(1 / 1000, true); const i = e().stage.renderer.info; return { tris: Math.round(i.render.triangles / 1000), calls: i.render.calls, textures: i.memory.textures, shapes: i.memory.geometries, key: e().frame.view.key, place: e().performer.place }; },
    /** The same view for so many steps. Whatever goes up and down again from one to the next is a flicker; whatever moves on is not. */
    flicker(n, fps) {
      const gl = e().stage.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, grab = () => { e().step(1 / fps, true); const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }; let a = grab(), b = grab(), sum = 0, over = 0; const most = new Uint8ClampedArray(w * h);
      for (let k = 2; k < n; k++) { const c = grab(); for (let i = 0, p = 0; i < a.length; i += 4, p++) { const x = a[i] + a[i + 1] * 2 + a[i + 2], y = b[i] + b[i + 1] * 2 + b[i + 2], z = c[i] + c[i + 1] * 2 + c[i + 2], d = (y - x) * (z - y) < 0 ? Math.min(Math.abs(y - x), Math.abs(z - y)) / 4 : 0; sum += d; if (d > 10) over++; if (d > most[p]) most[p] = d; } a = b; b = c; }
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.min(255, most[(h - 1 - y) * w + x] * 6), i = (y * w + x) * 4; im.data[i] = v; im.data[i + 1] = v * .6; im.data[i + 2] = v * .3; im.data[i + 3] = 255; } g.putImageData(im, 0, 0);
      return { mean: sum / (w * h * (n - 2)), share: over / (w * h * (n - 2)), map: cv.toDataURL('image/png') };
    },
  };
};
