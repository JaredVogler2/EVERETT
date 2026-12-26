// The air over the river. Sunlight is followed through a shell of gas, dust
// and ozone, so noon, the last ten minutes of an evening and the blue after it
// all come out of the same few numbers. No browser and no three.js: this can
// be tested, and it can run in a worker.
//
// Radiance is in units where a sheet of white paper facing a sun with nothing
// in front of it is SUN bright.

export const SUN = 6.4;
export type RGB = [number, number, number];
const GROUND = 6360, TOP = 6440, HR = 8, HM = 1.25, R = [5.802e-3, 13.558e-3, 33.1e-3], MS = 3.996e-3, MA = 4.4e-4, OZ = [0.65e-3, 1.881e-3, 0.085e-3];
const { sqrt, exp, max, min, abs, cos, sin, PI, asin, acos } = Math;

/**
 * Three wavelengths are enough for noon and wrong at dusk, when they give a
 * violet sky that nobody has ever stood under. The same air followed at
 * eighteen wavelengths and seen through the eye's own curves differs from the
 * quick sum by very nearly this one matrix, at every height of the sun from
 * 35 degrees down to -6. A sunbeam has a different mix in it and needs 6/10 of it.
 */
const EYE = [[.3420, .7501, -.2112], [-.0193, 1.0083, .0265], [-.0093, .0402, .9957]];
export function seen(c: ArrayLike<number>, much = 1): RGB { const o: RGB = [0, 0, 0]; for (let k = 0; k < 3; k++) { const e = EYE[k]; o[k] = max(0, c[k] + (e[0] * c[0] + e[1] * c[1] + e[2] * c[2] - c[k]) * much); } return o; }

export interface AirOptions { /** Dust and damp, 1 on a clear day. */ dust?: number; /** What the ground gives back. */ ground?: RGB; /** Eyes above the sea, km. */ at?: number; /** Other wavelengths than the usual three: how they are scattered, and what ozone takes of them. */ bands?: { r: RGB; oz: RGB } }
/** Sky pictures are this big. Across: half the compass, from the sun round to its back. Up: straight down to straight up, with the horizon stretched. */
export const SKY_W = 48, SKY_H = 96;
const TW = 96, TH = 24, MW = 12, MH = 8;

/** Smooth steps from a slanting ray to a cell of the transmittance table (Bruneton's mapping). */
const H2 = TOP * TOP - GROUND * GROUND, H1 = sqrt(H2);
const toTop = (r: number, mu: number) => max(0, -r * mu + sqrt(max(0, r * r * (mu * mu - 1) + TOP * TOP)));
const toGround = (r: number, mu: number) => { const d = r * r * (mu * mu - 1) + GROUND * GROUND; return d < 0 || mu >= 0 ? -1 : max(0, -r * mu - sqrt(d)); };

export class Air {
  private raw: boolean; private R: readonly number[]; private OZ: readonly number[];
  private T = new Float32Array(TW * TH * 3); private M = new Float32Array(MW * MH * 3); private mie: number; private ground: RGB; readonly at: number;
  constructor(o: AirOptions = {}) {
    this.raw = !!o.bands; this.R = o.bands?.r ?? R; this.OZ = o.bands?.oz ?? OZ;
    this.mie = o.dust ?? 1.6; this.ground = o.ground ?? [.10, .105, .085]; this.at = GROUND + (o.at ?? .03);
    // How much of the sun is left at each height and slant.
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
      const rho = H1 * j / (TH - 1), r = sqrt(rho * rho + GROUND * GROUND), dn = TOP - r, dx = rho + H1, d = dn + i / (TW - 1) * (dx - dn), mu = d < 1e-6 ? 1 : (H2 - rho * rho - d * d) / (2 * r * d), o = [0, 0, 0], n = 40;
      for (let k = 0; k < n; k++) { const t = d * (k + .5) / n, h = sqrt(r * r + t * t + 2 * r * max(-1, min(1, mu)) * t) - GROUND; this.thick(h, o, d / n); }
      for (let c = 0; c < 3; c++) this.T[(j * TW + i) * 3 + c] = exp(-o[c]);
    }
    // Light that has been scattered more than once, taken as even in all directions (Hillaire's sum).
    const L = [0, 0, 0], F = [0, 0, 0], tr: RGB = [0, 0, 0], N = 24;
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
      const mus = i / (MW - 1) * 1.3 - .3, r = GROUND + .02 + (j / (MH - 1)) ** 2 * (TOP - GROUND - 1), sx = sqrt(max(0, 1 - mus * mus)); L.fill(0); F.fill(0);
      for (let q = 0; q < N; q++) {
        const y = 1 - (q + .5) / N * 2, a = q * 2.399963, s = sqrt(1 - y * y), dx = s * cos(a), g = toGround(r, y), D = g >= 0 ? g : toTop(r, y), o = [0, 0, 0], n = 14;
        for (let k = 0; k < n; k++) {
          const t0 = D * (k / n) ** 1.6, t1 = D * ((k + 1) / n) ** 1.6, dt = t1 - t0, t = (t0 + t1) / 2, rr = sqrt(r * r + t * t + 2 * r * y * t), h = rr - GROUND, was = [o[0], o[1], o[2]]; this.thick(h, o, dt);
          const m = (r * mus + t * (dx * sx + y * mus)) / rr; this.through(rr, m, tr); const er = exp(-h / HR), em = exp(-h / HM) * this.mie;
          for (let c = 0; c < 3; c++) { const sc = this.R[c] * er + MS * em, T = exp(-(was[c] + o[c]) / 2) * dt * sc; L[c] += T * tr[c] / (4 * PI) / N * 4 * PI / (4 * PI) * 4 * PI; F[c] += T / N; }
        }
        if (g >= 0) { const rr = GROUND, nx = (r * y + g) / rr, m = (r * mus + g * (dx * sx + y * mus)) / rr; this.through(rr, m, tr); void nx; for (let c = 0; c < 3; c++) L[c] += exp(-o[c]) * tr[c] * max(0, m) * this.ground[c] / PI / N * 4 * PI / 4; }
      }
      for (let c = 0; c < 3; c++) this.M[(j * MW + i) * 3 + c] = L[c] / (4 * PI) / max(.05, 1 - F[c]);
    }
  }
  private thick(h: number, o: number[], dt: number) { const er = exp(-max(h, 0) / HR), em = exp(-max(h, 0) / HM) * this.mie * (MS + MA), z = max(0, 1 - abs(h - 25) / 15); for (let c = 0; c < 3; c++) o[c] += (this.R[c] * er + em + this.OZ[c] * z) * dt; }
  /** What share of the sun gets this far, for each color. */
  through(r: number, mu: number, out: RGB): RGB {
    if (toGround(r, mu) >= 0) { const hid = mu + sqrt(max(0, 1 - (GROUND / r) ** 2)); if (hid < -.005) { out[0] = out[1] = out[2] = 0; return out; } }
    const rho = sqrt(max(0, r * r - GROUND * GROUND)), d = toTop(r, mu), dn = TOP - r, dx = rho + H1, u = max(0, min(TW - 1.001, (d - dn) / (dx - dn) * (TW - 1))), v = max(0, min(TH - 1.001, rho / H1 * (TH - 1))), i = u | 0, j = v | 0, f = u - i, g = v - j, T = this.T;
    // The edge of the earth is not a knife: the disc goes down behind it over half a degree.
    const hz = -sqrt(max(0, 1 - (GROUND / r) ** 2)), k = max(0, min(1, (mu - hz) / .0093 + .5)), s = k * k * (3 - 2 * k);
    for (let c = 0; c < 3; c++) { const a = (j * TW + i) * 3 + c, b = a + TW * 3; out[c] = ((T[a] * (1 - f) + T[a + 3] * f) * (1 - g) + (T[b] * (1 - f) + T[b + 3] * f) * g) * s; } return out;
  }
  private many(h: number, mus: number, out: RGB): RGB {
    const u = max(0, min(MW - 1.001, (mus + .3) / 1.3 * (MW - 1))), v = max(0, min(MH - 1.001, sqrt(max(0, h) / (TOP - GROUND - 1)) * (MH - 1))), i = u | 0, j = v | 0, f = u - i, g = v - j, M = this.M;
    for (let c = 0; c < 3; c++) { const a = (j * MW + i) * 3 + c, b = a + MW * 3; out[c] = (M[a] * (1 - f) + M[a + 3] * f) * (1 - g) + (M[b] * (1 - f) + M[b + 3] * f) * g; } return out;
  }
  /** The sun as it arrives, on paper that faces it. */
  sun(up: number): RGB { const o: RGB = [0, 0, 0]; this.through(this.at, up, o); const c = this.raw ? o : seen(o, .6); return [c[0] * SUN, c[1] * SUN, c[2] * SUN]; }

  /**
   * The whole clear sky for one height of the sun (its sine). Writes RGBA rows
   * from straight down to straight up. `rows` lets the caller spread the work.
   */
  sky(up: number, out: Float32Array, from = 0, to = SKY_H): Float32Array {
    const r = this.at, sx = sqrt(max(0, 1 - up * up)), tr: RGB = [0, 0, 0], ms: RGB = [0, 0, 0], E = SUN * PI, g = .78, g2 = g * g, n = 22;
    for (let j = from; j < to; j++) for (let i = 0; i < SKY_W; i++) {
      const v = (j + .5) / SKY_H * 2 - 1, el = Math.sign(v) * v * v * PI / 2, az = ((i + .5) / SKY_W) ** 2 * PI, y = sin(el), c0 = cos(el), dx = c0 * cos(az), hit = toGround(r, y), D = hit >= 0 ? hit : toTop(r, y), nu = dx * sx + y * up;
      const pr = 3 / (16 * PI) * (1 + nu * nu), pm = 3 / (8 * PI) * (1 - g2) * (1 + nu * nu) / ((2 + g2) * max(1e-4, 1 + g2 - 2 * g * nu) ** 1.5), o = [0, 0, 0], L = [0, 0, 0];
      for (let k = 0; k < n; k++) {
        const t0 = D * (k / n) ** 2, t1 = D * ((k + 1) / n) ** 2, dt = t1 - t0, t = t0 + dt * .4, rr = sqrt(r * r + t * t + 2 * r * y * t), h = rr - GROUND, w0 = o[0], w1 = o[1], w2 = o[2]; this.thick(h, o, dt);
        const m = (r * up + t * nu) / rr; this.through(rr, m, tr); this.many(h, m, ms); const er = exp(-h / HR), em = exp(-h / HM) * this.mie * MS;
        for (let c = 0; c < 3; c++) { const was = c === 0 ? w0 : c === 1 ? w1 : w2, d = o[c] - was, seen = d > 1e-6 ? exp(-was) * (1 - exp(-d)) / d : exp(-was); L[c] += seen * dt * (tr[c] * (this.R[c] * er * pr + em * pm) + ms[c] * (this.R[c] * er + em)); }
      }
      if (hit >= 0) { const m = (r * up + hit * nu) / GROUND; this.through(GROUND + .001, m, tr); this.many(0, m, ms); for (let c = 0; c < 3; c++) L[c] += exp(-o[c]) * (tr[c] * max(0, m) + ms[c] * PI) * this.ground[c] / PI; }
      const q = (j * SKY_W + i) * 4, C = this.raw ? L : seen(L); out[q] = C[0] * E; out[q + 1] = C[1] * E; out[q + 2] = C[2] * E; out[q + 3] = 1;
    }
    return out;
  }
}

/** Where a direction falls in the sky picture, 0..1 each way. `turn` is the cosine of the angle round from the sun. */
export const skyAt = (y: number, turn: number): [number, number] => { const e = asin(max(-1, min(1, y))) / (PI / 2); return [sqrt(acos(max(-1, min(1, turn))) / PI), .5 + .5 * Math.sign(e) * sqrt(abs(e))]; };

/**
 * Light from every side at once, as four numbers for each color: an even part
 * and which way it leans. Divide by pi and it is what white paper would send
 * back. x runs toward the sun, y up, z to its left.
 */
export function gather(sky: Float32Array, lowest = -1): { all: RGB; x: RGB; y: RGB } {
  const all: RGB = [0, 0, 0], X: RGB = [0, 0, 0], Y: RGB = [0, 0, 0]; let W = 0;
  for (let j = 0; j < SKY_H; j++) {
    const v = (j + .5) / SKY_H * 2 - 1, el = Math.sign(v) * v * v * PI / 2, dEl = 2 * abs(v) * PI / 2 * (2 / SKY_H), y = sin(el); if (y < lowest) continue;
    for (let i = 0; i < SKY_W; i++) { const u = (i + .5) / SKY_W, az = u * u * PI, dA = 2 * u * PI / SKY_W * 2, w = cos(el) * dEl * dA, q = (j * SKY_W + i) * 4, dx = cos(el) * cos(az); W += w; for (let c = 0; c < 3; c++) { const l = sky[q + c] * w; all[c] += l; X[c] += l * dx; Y[c] += l * y; } }
  }
  void W; return { all, x: X, y: Y };
}
