// What skin and cloth are like very close: pores, stubble, twill, denim, wool,
// knitting, leather and nylon, each a square that repeats. Drawn here once
// instead of being downloaded. One kind at a time, so that whoever is waiting
// for them can do something else in between.

const TAU = Math.PI * 2, clamp = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const dice = (seed: number) => () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d); seed = Math.imul(seed ^ seed >>> 12, 0x297a2d39); seed ^= seed >>> 15; return (seed >>> 0) / 4294967296; };
export const FINE_KINDS = ['pore', 'stubble', 'twill', 'denim', 'wool', 'knit', 'leather', 'nylon'] as const;

/** Fills `size * size * 4` bytes for each kind: lean across, lean up, lightness, height. */
export function* fine(size: number, into: Uint8Array): Generator<number> {
  const S = size, wrap = (x: number) => (x % S + S) % S, H = new Float32Array(S * S), L = new Float32Array(S * S);
  /** Noise that repeats after s cells. */
  const noise = (x: number, y: number, s: number, q: number) => { const a = x / S * s, b = y / S * s, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), i0 = i % s, i1 = (i + 1) % s, j0 = j % s, j1 = (j + 1) % s; return mix(mix(hash(i0, j0, q), hash(i1, j0, q), U), mix(hash(i0, j1, q), hash(i1, j1, q), U), V); };
  const each = (f: (x: number, y: number, o: number) => void) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) f(x, y, y * S + x); };
  const done = (k: number) => { const o0 = k * S * S * 4; each((x, y, o) => { const q = o0 + o * 4, h = (i: number, j: number) => clamp(H[(j & S - 1) * S + (i & S - 1)]) * 255; into[q] = Math.max(0, Math.min(255, 128 + (h(x + 1, y) - h(x - 1, y)) * 1.6)); into[q + 1] = Math.max(0, Math.min(255, 128 + (h(x, y + 1) - h(x, y - 1)) * 1.6)); into[q + 2] = clamp(L[o] * .75) * 255; into[q + 3] = h(x, y); }); H.fill(0); L.fill(1); return k; };
  /** Uneven cells, K across: how far it is to the nearest three middles. */
  const cells = (K: number, rnd: () => number, loose: number, off: number, f: (o: number, x: number, y: number, a: number, b: number, c: number) => void, bent = 0) => {
    const px = new Float32Array(K * K), py = new Float32Array(K * K); for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { px[j * K + i] = (i + .5 + (rnd() - .5) * loose) / K * S; py[j * K + i] = (j + .5 + (rnd() - .5) * loose) / K * S; }
    each((x, y, o) => { const ci = Math.floor(x / S * K), cj = Math.floor(y / S * K), wx = x + off + (bent ? bent * (noise(x, y, 24, 31) - .5) : 0), wy = y + off + (bent ? bent * (noise(x, y, 24, 32) - .5) : 0); let a = 1e9, b = 1e9, c = 1e9; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = (cj + j + K) % K * K + (ci + i + K) % K; let dx = Math.abs(wx - px[q]), dy = Math.abs(wy - py[q]); if (dx > S / 2) dx = S - dx; if (dy > S / 2) dy = S - dy; const d = dx * dx + dy * dy; if (d < a) { c = b; b = a; a = d; } else if (d < b) { c = b; b = d; } else if (d < c) c = d; } f(o, x, y, Math.sqrt(a), Math.sqrt(b), Math.sqrt(c)); });
  };
  /** A dab between four texels. */
  const dab = (X: number, Y: number, f: (o: number, w: number) => void) => { const i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j; f(wrap(j) * S + wrap(i), (1 - u) * (1 - v)); f(wrap(j) * S + wrap(i + 1), u * (1 - v)); f(wrap(j + 1) * S + wrap(i), (1 - u) * v); f(wrap(j + 1) * S + wrap(i + 1), u * v); };
  const rnd = dice(5), wave = (t: number) => Math.sin((t % 1 + 1) % 1 * Math.PI); L.fill(1);

  // skin: cells of uneven size with furrows between them, and a pore where furrows meet
  cells(26, rnd, .85, .5, (o, x, y, a, b, c) => { const furrow = ease(3.2, 0, b - a), pore = ease(3.4, .4, c - a); H[o] = .72 - .30 * furrow - .45 * pore + .16 * (noise(x, y, 64, 1) - .5); L[o] = 1 - .10 * furrow - .22 * pore; }); yield done(0);
  // stubble: short hairs, each a stroke
  for (let i = 0; i < 900; i++) { const x = rnd() * S, y = rnd() * S, a = 1.2 + (rnd() - .5) * 1.2, l = 3 + rnd() * 4.5, d = .55 + .45 * rnd(); for (let s = 0; s < l; s += .5) dab(x + Math.cos(a) * s, y + Math.sin(a) * s, (o, w) => { const k = w * d * (1 - s / l * .5); L[o] = Math.min(L[o], 1 - clamp(k * 1.15)); H[o] = Math.max(H[o], clamp(k)); }); } yield done(1);
  const p = S / 32; each((x, y, o) => { const w = wave((x + y) / p), thread = .5 + .5 * Math.sin(x / S * TAU * 64 + Math.floor((x + y) / p) * 2.1); H[o] = .25 + .55 * w ** .7 + .2 * thread * w; L[o] = .90 + .12 * w + .06 * (noise(x, y, 48, 3) - .5); }); yield done(2);
  each((x, y, o) => { const w = wave((x + y * .5) / p), slub = noise(x, y * .2, 64, 4), white = ease(.80, .98, hash(x >> 1, y >> 2, 9)) * (1 - w); H[o] = .2 + .7 * w ** .8 + .15 * slub; L[o] = .74 + .26 * w + .38 * white + .22 * (slub - .5); }); yield done(3);
  // wool: a felt of short curved fibres, some up, some down
  H.fill(.35); L.fill(.93); for (let i = 0; i < 5200; i++) { let X = rnd() * S, Y = rnd() * S, a = rnd() * TAU; const bend = (rnd() - .5) * .22, l = 6 + rnd() * 12, up = .15 + .8 * i / 5200, lit = .84 + .28 * rnd(); for (let s = 0; s < l; s += .6) { X += Math.cos(a) * .6; Y += Math.sin(a) * .6; a += bend; const e = Math.sqrt(Math.sin(s / l * Math.PI)) * .75; dab(X, Y, (o, w) => { H[o] = mix(H[o], up, w * e); L[o] = mix(L[o], lit, w * e); }); } } yield done(4);
  // knitting: columns of small Vs
  each((x, y, o) => { const a = x / (S / 16), u = a - Math.floor(a) - .5, row = y / (S / 20) + Math.abs(u) * 1.15, v = row - Math.floor(row) - .5, /* the chain that runs up the cloth is stronger than the step from one stitch to the next */ st = Math.sqrt(Math.max(0, 1 - ((Math.abs(u) * 2 - .52) / .50) ** 2)) * (.62 + .38 * Math.sqrt(Math.max(0, 1 - (v / .5) ** 2))); H[o] = .10 + .90 * st; L[o] = .74 + .32 * st + .06 * (noise(x, y, 90, 8) - .5); }); yield done(5);
  // leather: pebbles with soft creases between them, and a few long folds
  cells(20, rnd, 1, 0, (o, x, y, a, b) => { const crease = ease(4.2, 0, b - a), fold = ease(.10, 0, Math.abs(noise(x, y, 7, 33) - .5)); H[o] = .80 - .42 * crease - .22 * fold + .10 * (noise(x, y, 80, 34) - .5); L[o] = 1 - .10 * crease - .10 * fold; }, 6); yield done(6);
  // nylon: over and under
  const n = S / 48; each((x, y, o) => { const t = Math.abs(x / n % 1 - .5) * 2, u = Math.abs(y / n % 1 - .5) * 2, c = (Math.floor(x / n) + Math.floor(y / n)) % 2; H[o] = .4 + .3 * (c ? 1 - t * t : 1 - u * u); L[o] = .97 + .05 * (c ? 1 - t : 1 - u); }); yield done(7);
}
