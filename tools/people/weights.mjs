// Which joints a point answers to. MakeHuman's own weights say how much of a
// point belongs to each limb; ours has half joints between the bones, so that
// an elbow or a hip bends round instead of folding, and more trunk than theirs
// has names for.
import { BONE } from './bones.mjs';
import { read, spot } from './rest.mjs';

const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Share out between a parent, the half joint and a child, given how much of it is the child's. */
export const thirds = t => { const h = 1 - Math.abs(2 * t - 1); return [Math.max(0, 1 - 2 * t), h, Math.max(0, 2 * t - 1)]; };
/** The four strongest, adding up to 255. */
export function four(m) {
  const l = [...m].filter(e => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), t = l.reduce((s, e) => s + e[1], 0) || 1, w = l.map(e => Math.floor(e[1] / t * 255)); let left = 255 - w.reduce((a, b) => a + b, 0); for (let i = 0; left > 0; i = (i + 1) % l.length) { w[i]++; left--; } const o = { i: [0, 0, 0, 0], w: [0, 0, 0, 0] }; l.forEach((e, k) => { o.i[k] = w[k] ? e[0] : 0; o.w[k] = w[k]; }); return o;
}
/** Weights of every point of the source mesh, as maps from joint number to share. */
export function skinning(T, J) {
  const { rest, R, of, n } = T, y = k => J[k][1], out = new Array(n), ys = y('spine'), yc = y('chest'), h = 1.72, w = h * .036;
  for (let i = 0; i < n; i++) {
    const l = of[i], m = new Map(), add = (b, x) => { if (x > 0) m.set(BONE[b], (m.get(BONE[b]) ?? 0) + x); }; if (!l.length) { out[i] = null; continue; }
    const X = R[i * 3] * .1, Y = R[i * 3 + 1] * .1; let trunk = 0, neck = 0, neck3 = 0, head = 0, tot = 0;
    for (const [b, q] of l) tot += q; const side = q => { const e = q ? '.R' : '.L', s = q ? 'R' : 'L', g = r => l.reduce((a, [b, x]) => a + (b.endsWith(e) && r.test(b) ? x : 0), 0) / tot; return { s, clav: g(/^(clavicle|shoulder01)/), up: g(/^upperarm/), lo1: g(/^lowerarm01/), lo2: g(/^lowerarm02/), th: g(/^upperleg/), sh: g(/^lowerleg/), ft: g(/^foot/), toe: g(/^toe/) }; };
    for (const [b, q0] of l) { const q = q0 / tot; if (/^(spine|root|breast|pelvis)/.test(b)) trunk += q; else if (/^neck01/.test(b)) neck += q; else if (/^neck0[23]/.test(b)) neck3 += q; else if (!/\.(L|R)$/.test(b) || !/^(clavicle|shoulder|upper|lower|wrist|metacarpal|finger|foot|toe)/.test(b)) head += q; }
    const sides = [side(0), side(1)];
    // ---- arms
    for (let q = 0; q < 2; q++) {
      const a = sides[q], s = a.s, D = rest.digit[q].get(i), hd = D ? D.share / Math.max(1, tot) : 0, lower = a.lo1 + a.lo2 + hd, arm = a.up + lower;
      if (arm > 0) { // clavicle against arm
        const body = trunk + a.clav, t = arm / (arm + body || 1), [p, half, c] = thirds(t), all = arm + (body > 0 && t > 0 ? body : 0); if (body > 0) { const keep = p / Math.max(1e-6, 1 - t); trunk *= Math.min(1, keep * (1 - t) * all / Math.max(1e-6, body)); a.clav *= Math.min(1, keep * (1 - t) * all / Math.max(1e-6, body)); add('sho' + s, half * all); const k = c * all / arm; a.up *= k; a.lo1 *= k; a.lo2 *= k; if (D) D.k = k; } else if (D) D.k = 1;
        const u = a.up, v = lower * (body > 0 ? c * all / arm : 1), e = thirds(v / (u + v || 1)), both = u + v; if (u > 0 && v > 0) { add('arm' + s, e[0] * both); add('elb' + s, e[1] * both); const f = e[2] * both / v; a.lo1 *= f; a.lo2 *= f; if (D) D.k *= f; } else add('arm' + s, u); add('fore' + s, a.lo1); add('twi' + s, a.lo2);
        if (D) { const g = hd * D.k; add('hand' + s, g * D.hand); for (const [f, p2, x] of D.out) add(['th', 'in', 'mi', 'ri', 'li'][f] + (p2 + 1) + s, g * x); }
      }
      add('clav' + s, a.clav * ease(0, .06, Math.abs(X))); trunk += a.clav * (1 - ease(0, .06, Math.abs(X)));
    }
    // ---- legs
    for (const a of sides) {
      const s = a.s, low = a.sh + a.ft + a.toe, leg = a.th + low; if (leg <= 0) continue; const t = leg / (leg + trunk || 1), all = leg + trunk; if (trunk > 0) { const [p, half, c] = thirds(t); add('hip' + s, half * all); trunk = p * all; const k = c * all / leg; a.th *= k; a.sh *= k; a.ft *= k; a.toe *= k; }
      const v = a.sh + a.ft + a.toe, u = a.th; if (u > 0 && v > 0) { const e = thirds(v / (u + v)), both = u + v, f = e[2] * both / v; add('leg' + s, e[0] * both); add('kne' + s, e[1] * both); a.sh *= f; a.ft *= f; a.toe *= f; } else add('leg' + s, u); add('shin' + s, a.sh); add('foot' + s, a.ft); add('toe' + s, a.toe);
    }
    // ---- trunk, neck and head
    if (trunk > 0) { const tc = ease(yc - w * 1.2, yc + w * 1.2, Y), ts = ease(ys - w, ys + w, Y); add('chest', trunk * tc); add('spine', trunk * (1 - tc) * ts); add('hips', trunk * (1 - tc) * (1 - ts)); }
    add('neck', neck * .8 + neck3 * .55); add('chest', neck * .2); add('head', head + neck3 * .45); out[i] = m;
  }
  return out;
}
/** What hangs from the hips: cloth over the thighs goes with the legs, shared across the middle, and the hem goes with both. p is on the plain body, in metres; h its height. */
export function hanging([x, y, z], J, how = 1, h = 1.66) {
  const m = new Map(), pull = (b, w) => { if (w > 1e-4) m.set(BONE[b], (m.get(BONE[b]) ?? 0) + w); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, hy = J.hipL[1], hx = Math.abs(J.hipL[0]) * .8, kn = J.kneL[1], r = .046 * h, rk = .0305 * h; z -= J.hipL[2];
  const side = ease(-hx, hx, x), down = ease(hy + r * .35, hy - r * 1.5, y) * how, half = 4 * down * (1 - down) * .6, shin = ease(kn + rk * .9, kn - rk * 1.3, y), far = ease(hy - r, kn + rk, y), fb = clamp(z / (h * .055), -1, 1), front = Math.max(0, fb), back = Math.max(0, -fb);
  const D = Math.max(.001, hy - y), len = hy - kn, th = mix(r, rk, clamp(D / len)) * 1.05 + .007, zz = Math.abs(z), up = down * (1 - shin), dn = down * shin, lap = front * clamp((zz - th) / (.3 * zz + .7 * D), 0, .5), tuck = back * far * clamp((zz - th) / (zz + Math.max(0, len - D)), 0, .45), own = .42 + .3 * (1 - front - back);
  for (const [q, k] of [['L', side], ['R', 1 - side]]) { pull('hip' + q, k * half + up * k * lap * (1 - half)); pull('leg' + q, up * k * (1 - half) * (1 - lap - tuck)); pull('shin' + q, dn * k * own); }
  pull('hemB', up * (1 - half) * tuck + dn * (1 - own) * (.5 - .5 * fb)); pull('hemF', dn * (1 - own) * (.5 + .5 * fb)); pull('hips', Math.max(0, 1 - half - up * (1 - half) - dn)); return m;
}
/** A point of a coat or a skirt: its own weights above the hips, hanging ones below. */
export function tails(w, p, J, how = 1, h = 1.66) { const t = ease(J.hipL[1] + .050 * h, J.hipL[1] + .012 * h, p[1]); if (!t) return w; let arm = 0; for (const [b, x] of w) if (b >= 17 && b <= 42 || b >= 60) arm += x; const k = t * (1 - Math.min(1, arm * 1.6)); if (!k) return w; const o = new Map([...w].map(([b, x]) => [b, x * (1 - k)])); for (const [b, x] of hanging(p, J, how, h)) o.set(b, (o.get(b) ?? 0) + x * k); return o; }
void read; void spot;
