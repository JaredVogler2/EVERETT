// A body as a tailor would take it down: a few lengths, a few girths, and the
// joints underneath. Millimetres, standing on the floor, looking along +Z, so
// +X is the person's left. Limbs hang a little away from the trunk.
import { B, BONES, armAt, legAt, type BoneName } from './bones.ts';
import { bump, clamp, ease, mix, type Clay } from './clay.ts';

const RAD = Math.PI / 180;
export interface Body {
  /** Stature without shoes, sole, head scale. */
  h: number; sole: number; S: number;
  age: number; kid: number; old: number; fem: number; b: number; r: number;
  /** Rest position of every joint. */
  J: Float64Array;
  /** Trunk stations from crotch to armpit: height, half width, depth in front and behind, middle. */
  ys: number[]; aw: number[]; df: number[]; db: number[]; cz: number[];
  crotch: number; hipY: number; hipX: number; waistY: number; pitY: number; shX: number; shY: number; bustY: number; chinY: number; eyeY: number; headZ: number;
  upper: number; fore: number; hand: number; thigh: number; shin: number; foot: number; footW: number; ankle: number;
  /** Bare girths as radii. */
  rArm: number; rElb: number; rFore: number; rWri: number; rThi: number; rMid: number; rKnee: number; rCalf: number; rAnk: number; rNeck: number; bust: number;
}

const table = (keys: readonly (readonly [number, number])[], x: number) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) { const [a, p] = keys[i - 1], [c, q] = keys[i]; return p + (q - p) * (x - a) / (c - a); } return keys[keys.length - 1][1]; };
/** How much of their full height someone has at this age. */
export const grown = (age: number) => table([[1, .43], [2, .51], [3, .575], [4, .625], [5, .665], [6, .70], [7, .735], [8, .765], [9, .795], [10, .82], [11, .85], [12, .88], [13, .915], [14, .95], [15, .972], [16, .986], [17, .995], [18, 1], [50, 1], [85, .965]], age);

export function bodyOf(o: { h: number; build: number; age: number; fem: number; round: number; sole: number; crown: number; chin: number; neck: number }): Body {
  const { age, fem, build: b, round: r, sole } = o, h = o.h * 1000 * grown(age), kid = clamp((11 - age) / 8), old = clamp((age - 48) / 34), g = fem * clamp((age - 11) / 6), m = (1 - fem) * clamp((age - 12) / 6);
  const headH = h * table([[2, .222], [3, .212], [6, .187], [9, .168], [12, .154], [15, .144], [18, .137]], age) * (age >= 18 ? (0.157 + 0.0510 * h / 1000) / (0.137 * h / 1000) : 1) * mix(1.02, 1.12, clamp((age - 6) / 12)), S = headH / (o.crown - o.chin);
  const top = h + sole, eyeY = top - o.crown * S, chinY = eyeY + o.chin * S, shY = chinY - h * mix(0.0615, 0.046, kid) - h * 0.004 * b, hipY = sole + h * table([[2, .44], [3, .458], [6, .49], [9, .51], [12, .524], [15, .53]], age), T = shY - hipY;
  const shX = h * (0.086 + 0.024 * b - 0.0055 * g + 0.002 * m - 0.003 * kid), hipX = h * (0.047 + 0.006 * b + 0.003 * g + 0.003 * r), ankY = sole + h * 0.039, kneY = ankY + (hipY - ankY) * 0.497;
  const upper = h * mix(0.172, 0.155, kid), fore = h * mix(0.146, 0.128, kid), hand = h * mix(0.107, 0.112, kid) * (1 + 0.05 * (b - 0.5)), foot = h * 0.153, footW = foot * (0.186 + 0.02 * b);
  const Y = (t: number) => hipY + t * T;
  const w = (a: number, bb: number, rr: number, gg: number, kk: number) => h * (a + bb * b + rr * r + gg * g + kk * kid);
  const body: Body = {
    h, sole, S, age, kid, old, fem, b, r, J: new Float64Array(BONES * 3),
    ys: [Y(-0.155), Y(0), Y(0.16), Y(0.35), Y(0.55), Y(0.725), Y(0.832)],
    aw: [w(.074, .020, .018, .005, .008), w(.079, .021, .020, .008, .010), w(.075, .023, .029, .003, .014), w(.061, .026, .036, -.004, .022), w(.068, .030, .022, -.003, .016), w(.074, .035, .012, -.004, .010), w(.072, .036, .010, -.005, .008)],
    df: [w(.048, .012, .012, 0, .010), w(.050, .012, .030, 0, .014), w(.048, .012, .050, -.002, .020), w(.044, .014, .058, -.003, .022), w(.048, .021, .032, -.003, .014), w(.050, .027, .014, -.002, .008), w(.045, .025, .010, -.002, .006)],
    db: [w(.060, .013, .016, .003, .006), w(.063, .012, .018, .004, .006), w(.053, .012, .013, .002, .004), w(.043, .012, .010, -.002, .004), w(.050, .016, .012, -.002, .004), w(.056, .021, .012, -.003, .004), w(.057, .022, .012, -.003, .004)],
    cz: [w(-.002, 0, 0, 0, 0), w(-.001, 0, 0, 0, 0), w(.002, 0, 0, 0, 0), w(.003, 0, 0, 0, 0), w(-.001, 0, 0, 0, 0), w(-.005, 0, 0, 0, 0), w(-.007, 0, 0, 0, 0)],
    crotch: Y(-0.155), hipY, hipX, waistY: Y(0.35), pitY: Y(0.832), shX, shY, bustY: Y(0.72), chinY, eyeY, headZ: h * 0.014 + 4 * old,
    upper, fore, hand, thigh: hipY - kneY, shin: kneY - ankY, foot, footW, ankle: ankY,
    rArm: w(.0205, .0125, .007, -.0015, .002), rElb: w(.0180, .0060, .004, -.001, .003), rFore: w(.0192, .0080, .003, -.0018, .001), rWri: w(.0132, .0035, .001, -.001, .002),
    rThi: w(.040, .012, .013, .002, .004), rMid: w(.035, .011, .009, .001, .003), rKnee: w(.0285, .006, .004, -.001, .002), rCalf: w(.0275, .008, .005, 0, 0), rAnk: w(.0185, .003, .002, -.001, .002),
    rNeck: o.neck * S, bust: g * h * (0.012 + 0.010 * r + 0.006 * b) * (1 - 0.25 * old),
  };
  const J = body.J, put = (n: number, x: number, y: number, z: number) => { J[n * 3] = x; J[n * 3 + 1] = y; J[n * 3 + 2] = z; };
  put(B.hips, 0, Y(0.06), 0); put(B.spine, 0, Y(0.24), -h * 0.008); put(B.chest, 0, Y(0.55), -h * 0.014); put(B.neck, 0, shY + h * mix(0.034, 0.030, kid), body.headZ - 30 * S);
  put(B.head, 0, eyeY - 30 * S, body.headZ - 14 * S);
  const face = (n: BoneName, x: number, y: number, z: number) => put(B[n], x * S, eyeY + y * S, body.headZ + z * S);
  face('jaw', 0, -14, 6); face('lipU', 0, -45, 75);
  for (const s of [1, -1]) { const L = s > 0; face(L ? 'lidUL' : 'lidUR', s * 32, 0, 60); face(L ? 'lidDL' : 'lidDR', s * 32, 0, 60); face(L ? 'eyeL' : 'eyeR', s * 32, 0, 60); face(L ? 'browL' : 'browR', s * 30, 18, 78); face(L ? 'cornL' : 'cornR', s * 25, -62, 72); }
  // Arms: down and away, elbows a touch forward of the line.
  const al = 28 * RAD, joY = shY - body.rArm * 0.62, ux = Math.sin(al), uy = -Math.cos(al), fx = Math.sin(al - 4 * RAD), fy = -Math.cos(al - 4 * RAD) * 0.985, fz = 0.17, fl = Math.hypot(fx, fy, fz);
  for (const s of [1, -1]) {
    const a = armAt(s > 0 ? 'L' : 'R'), sx = s * shX, ex = sx + s * ux * upper, ey = joY + uy * upper, ez = -h * 0.012, wx = ex + s * fx / fl * fore, wy = ey + fy / fl * fore, wz = ez + fz / fl * fore;
    put(a, s * h * 0.016, shY + h * 0.012, -h * 0.004); put(a + 1, sx, joY, -h * 0.008); put(a + 2, sx, joY, -h * 0.008); put(a + 3, ex, ey, ez); put(a + 4, ex, ey, ez); put(a + 5, mix(ex, wx, 0.55), mix(ey, wy, 0.55), mix(ez, wz, 0.55)); put(a + 6, wx, wy, wz);
    const l = legAt(s > 0 ? 'L' : 'R'), out = h * 0.006;
    put(l, s * hipX, hipY, 0); put(l + 1, s * hipX, hipY, 0); put(l + 2, s * (hipX + out * 0.5), kneY, h * 0.003); put(l + 3, s * (hipX + out * 0.5), kneY, h * 0.003); put(l + 4, s * (hipX + out), ankY, -h * 0.004); put(l + 5, s * (hipX + out) + s * foot * 0.03, sole + h * 0.012, -h * 0.004 + foot * 0.47);
  }
  put(B.hemF, 0, kneY, 0); put(B.hemB, 0, kneY, 0); put(B.tail, 0, eyeY - 40 * S, body.headZ - 80 * S); put(B.tail2, 0, eyeY - 130 * S, body.headZ - 85 * S); put(B.bag, -h * 0.11, hipY + h * 0.01, 0);
  return body;
}

/** Trunk section at a height: [half width, front, back, middle]. Below the crotch it keeps the hips' girth. */
const SEC = [0, 0, 0, 0];
export function section(b: Body, y: number): number[] {
  const ys = b.ys, n = ys.length; let i = 0;
  if (y <= ys[0]) { SEC[0] = b.aw[0]; SEC[1] = b.df[0]; SEC[2] = b.db[0]; SEC[3] = b.cz[0]; return SEC; }
  if (y >= ys[n - 1]) { SEC[0] = b.aw[n - 1]; SEC[1] = b.df[n - 1]; SEC[2] = b.db[n - 1]; SEC[3] = b.cz[n - 1]; return SEC; }
  while (y > ys[i + 1]) i++;
  const t = (y - ys[i]) / (ys[i + 1] - ys[i]), i0 = Math.max(0, i - 1), i3 = Math.min(n - 1, i + 2);
  const cr = (a: number[]) => { const p0 = a[i0], p1 = a[i], p2 = a[i + 1], p3 = a[i3]; return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
  SEC[0] = cr(b.aw); SEC[1] = cr(b.df); SEC[2] = cr(b.db); SEC[3] = cr(b.cz); return SEC;
}
/** A point on the trunk. t is the bearing in radians from the breastbone round to the left side; `off` how far the cloth stands clear. */
export function onTrunk(b: Body, t: number, y: number, off: number, out: number[]): number[] {
  const s = section(b, y), sn = Math.sin(t) * 1.2, cs = Math.cos(t), a = s[0] + off, d = (cs > 0 ? s[1] : s[2]) + off, p = 2.25, k = 1 / (Math.abs(sn / a) ** p + Math.abs(cs / d) ** p) ** (1 / p);
  let x = sn * k, z = s[3] + cs * k;
  if (b.bust > 0 && cs > 0) { const u = (Math.abs(x) - b.h * 0.046) / (b.h * 0.036), v = (y - b.bustY) / (b.h * (y > b.bustY ? 0.05 : 0.034)), e = Math.exp(-u * u - v * v); z += b.bust * e * 1.15 + b.bust * 0.32 * Math.exp(-v * v) * bump(Math.abs(x), 0, b.h * 0.06); x += Math.sign(x) * b.bust * e * 0.12; }
  out[0] = x; out[1] = y; out[2] = z; return out;
}

// ---- which joint a point of cloth or skin answers to
export function bindTrunk(k: Clay, j: number, b: Body, x: number, y: number, z: number, skirt = 0): void {
  const J = b.J, h = b.h, ys = J[B.spine * 3 + 1], yc = J[B.chest * 3 + 1], w = h * 0.036;
  let rest = 1;
  // Shoulder girdle.
  const a = Math.abs(x), s = x > 0 ? 1 : -1, arm = armAt(s > 0 ? 'L' : 'R'), sx = Math.abs(J[(arm + 2) * 3]), up = ease(b.pitY - h * 0.012, b.shY, y);
  if (up > 0) {
    const al = (a - sx) * 0.47 - (y - J[(arm + 2) * 3 + 1]) * 0.88, r = b.rArm * 1.15, a1 = ease(-1.5 * r, 0.1 * r, al) * ease(sx * 0.7, sx * 1.02, a), a2 = ease(0, 1.3 * r, al), t = up * a1;
    const sho = t * (1 - a2) * 0.8, full = t * a2; k.pull(j, arm + 1, sho); k.pull(j, arm + 2, full); rest -= sho + full;
    const cl = rest * up * ease(h * 0.02, h * 0.075, a) * 0.85; k.pull(j, arm, cl); rest -= cl;
  }
  const tc = ease(yc - w * 1.2, yc + w * 1.2, y), ts = ease(ys - w, ys + w, y);
  k.pull(j, B.chest, rest * tc); k.pull(j, B.spine, rest * (1 - tc) * ts);
  let low = rest * (1 - tc) * (1 - ts);
  if (low > 0 && y < b.hipY + b.rThi) {
    const side = ease(-b.hipX, b.hipX, x), r = b.rThi;
    if (skirt <= 0) { // a hem over trousers goes exactly as the trousers do
      const lift = z < 0 ? -0.25 * r * ease(0, -r, z) : 0.1 * r, a1 = ease(b.hipY + 0.95 * r + lift, b.hipY - 0.1 * r + lift, y), a2 = ease(b.hipY + 0.05 * r + lift, b.hipY - 1.25 * r + lift, y);
      for (const [L, q] of [[legAt('L'), side], [legAt('R'), 1 - side]] as const) { k.pull(j, L, low * q * a1 * (1 - a2)); k.pull(j, L + 1, low * q * a1 * a2); }
      low *= 1 - a1;
    } else { // Cloth over the thighs goes with the legs, shared across the middle; the hem goes with both.
      const kn = J[(legAt('L') + 2) * 3 + 1], down = ease(b.hipY + r * 0.35, b.hipY - r * 1.5, y) * skirt, half = 4 * down * (1 - down) * 0.6, shin = ease(kn + b.rKnee * 0.9, kn - b.rKnee * 1.3, y), far = ease(b.hipY - r, kn + b.rKnee, y), fb = clamp(z / (h * 0.055), -1, 1), front = Math.max(0, fb), back = Math.max(0, -fb);
      // Just as much of the half joint, and of the hem, as lets the cloth down on to a lap and up under a seat.
      const D = Math.max(1, b.hipY - y), len = b.hipY - kn, th = mix(r, b.rKnee, clamp(D / len)) * 1.05 + 7, zz = Math.abs(z), all = low * down, up = all * (1 - shin), dn = all * shin, lap = front * clamp((zz - th) / (0.3 * zz + 0.7 * D), 0, 0.5), tuck = back * far * clamp((zz - th) / (zz + Math.max(0, len - D)), 0, 0.45), own = 0.42 + 0.3 * (1 - front - back);
      for (const [L, q] of [[legAt('L'), side], [legAt('R'), 1 - side]] as const) { k.pull(j, L, low * q * half + up * q * lap * (1 - half)); k.pull(j, L + 1, up * q * (1 - half) * (1 - lap - tuck)); k.pull(j, L + 3, dn * q * own); }
      k.pull(j, B.hemB, up * (1 - half) * tuck + dn * (1 - own) * (0.5 - 0.5 * fb)); k.pull(j, B.hemF, dn * (1 - own) * (0.5 + 0.5 * fb)); low = Math.max(0, low - low * half - up * (1 - half) - dn);
    }
  }
  k.pull(j, B.hips, low);
}
/** Along an arm. cloth is 1 for a sleeve, which does not turn over with the wrist. */
export function bindArm(k: Clay, j: number, b: Body, s: number, x: number, y: number, z: number, cloth = 1): void {
  const J = b.J, a = armAt(s > 0 ? 'L' : 'R'), S = (a + 2) * 3, E = (a + 3) * 3, W = (a + 6) * 3;
  let ux = J[E] - J[S], uy = J[E + 1] - J[S + 1], uz = J[E + 2] - J[S + 2], l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l;
  let vx = J[W] - J[E], vy = J[W + 1] - J[E + 1], vz = J[W + 2] - J[E + 2]; const f = Math.hypot(vx, vy, vz); vx /= f; vy /= f; vz /= f;
  const dx = x - J[S], dy = y - J[S + 1], dz = z - J[S + 2], su = dx * ux + dy * uy + dz * uz, r = b.rArm * 1.15;
  // Over the point of the shoulder cloth turns with the arm at once; in the armpit it gives way slowly.
  const over = clamp(0.5 + 0.55 * (dx * -uy * s + dy * ux * s) / r), a1 = ease(mix(-1.5, -1.25, over) * r, mix(0.1, -0.35, over) * r, su), a2 = ease(mix(0, -0.75, over) * r, mix(1.3, 0.35, over) * r, su);
  let mx = ux + vx, my = uy + vy, mz = uz + vz; const ml = Math.hypot(mx, my, mz); mx /= ml; my /= ml; mz /= ml;
  const se = (x - J[E]) * mx + (y - J[E + 1]) * my + (z - J[E + 2]) * mz, re = b.rElb * 1.35, e1 = ease(-1.15 * re, 0, se), e2 = ease(0, 1.15 * re, se), sf = ((x - J[E]) * vx + (y - J[E + 1]) * vy + (z - J[E + 2]) * vz) / f;
  k.pull(j, a, (1 - a1) * 0.8); k.pull(j, B.chest, (1 - a1) * 0.2);
  k.pull(j, a + 1, a1 * (1 - a2)); const up = a1 * a2;
  k.pull(j, a + 2, up * (1 - e1)); k.pull(j, a + 3, up * e1 * (1 - e2));
  const down = up * e2, tw = ease(0.25, 0.72, sf) * (1 - 0.45 * cloth), hd = ease(0.88, 1.03, sf) * (1 - cloth);
  k.pull(j, a + 6, down * hd); k.pull(j, a + 5, down * (1 - hd) * tw); k.pull(j, a + 4, down * (1 - hd) * (1 - tw));
}
export function bindLeg(k: Clay, j: number, b: Body, s: number, x: number, y: number, z: number, foot = 0): void {
  const J = b.J, l = legAt(s > 0 ? 'L' : 'R'), hy = b.hipY, r = b.rThi, kn = J[(l + 2) * 3 + 1], rk = b.rKnee * 1.3, an = J[(l + 4) * 3 + 1];
  // The seat stays with the pelvis a little longer than the lap does.
  const lift = z < 0 ? -0.25 * r * ease(0, -r, z) : 0.1 * r, mid = ease(r * 0.6, 0, s * x) * 0.55, a1 = ease(hy + 0.95 * r + lift, hy - 0.1 * r + lift, y) * (1 - mid * ease(b.crotch - r * 0.4, b.crotch + r * 0.5, y)), a2 = ease(hy + 0.05 * r + lift, hy - 1.25 * r + lift, y), k1 = ease(kn + 1.1 * rk, kn, y), k2 = ease(kn, kn - 1.1 * rk, y), f = foot * ease(an + b.rAnk * 0.9, an - b.rAnk * 0.5, y);
  k.pull(j, B.hips, 1 - a1); k.pull(j, l, a1 * (1 - a2)); const t = a1 * a2;
  k.pull(j, l + 1, t * (1 - k1)); k.pull(j, l + 2, t * k1 * (1 - k2)); k.pull(j, l + 3, t * k2 * (1 - f)); k.pull(j, l + 4, t * k2 * f);
}
