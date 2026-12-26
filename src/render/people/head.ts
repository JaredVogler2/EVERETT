// Faces. The blank from mask.ts is pressed onto a soft solid built from this
// person's measurements, then lids, lips, eyes, ears and brows are set by hand.
import { M } from '../kit.ts';
import { blend, bump, clamp, ease, mix, press, settle, tint, luma, type Clay, type Field, type RGB } from './clay.ts';
import { B } from './bones.ts';
import { headField, neckField, type Face } from './face.ts';
import { EYE_POINTS, LID, LIP, MOUTH_HALF, mask } from './mask.ts';

export interface HeadPaint { skin: RGB; hair: RGB; iris: RGB; fem: number; kid: number; old: number; stubble: number; lash: number }
export interface Head { q: Face; f: Field; /** first and last vertex */ from: number; to: number; scalp: Uint8Array; neckRing: number[] }

const RAD = Math.PI / 180;
const blob = (u: number, v: number) => Math.exp(-u * u - v * v);

export function lidAt(q: Face, s: number, l: number, i: number, out: Float64Array, o: number): void {
  const t = i / EYE_POINTS * Math.PI * 2, c = Math.cos(t), n = Math.sin(t), g = LID[l], deg = 57.3 / (q.eyR + 2), up = n >= 0;
  const A = c > 0 ? q.eyA * 1.05 + g[2] * deg : q.eyA * 0.97 + g[3] * deg;
  const hood = l === 1 ? 1 : l === 2 ? 1 - 0.35 * q.hood : 1;
  let b = up ? (q.eyU * (1 - 0.13 * c) + g[0] * deg * hood) * Math.abs(n) ** 0.86 : -(q.eyL * (1 + 0.14 * c) + g[1] * deg) * Math.abs(n) ** 0.92;
  // The outer end of an old upper lid comes down over the corner.
  if (up && c > 0) b -= q.hood * 7 * c * n * (l < 3 ? 1 : 0.4);
  b += (q.eyT + s * q.s2 * 1.2) * c;
  const a = A * c * RAD, e = b * RAD;
  const r = q.eyR + (l === 0 ? 1.7 : l === 1 ? 2.3 + 0.5 * q.hood * (up ? n : 0) : l === 2 ? (up ? 1.5 + 1.3 * q.hood : 1.9 + 0.8 * q.bag) : 2);
  out[o] = s * (q.eyX + r * Math.sin(a) * Math.cos(e)); out[o + 1] = s * q.s2 * 0.7 + r * Math.sin(e); out[o + 2] = q.eyZ + r * Math.cos(a) * Math.cos(e);
}

const Yc = [-125, -107, -92, -63, -44.5, -34, 0, 20, 62, 122];
export function sculptHead(k: Clay, q: Face, c: HeadPaint): Head {
  const m = mask(), f = headField(q), from = k.n, P = new Float64Array(m.n * 3), one = [0, 0, 0];
  const Yp = [q.chY - q.chR - 16, q.chY - q.chR + 1, q.chY, q.muY, q.baY - 1.5, q.tiY, 0, q.brY + 4, mix(q.brY + 4, q.skY + q.skH, 0.42), q.skY + q.skH];
  const wy = (y: number) => { let i = 0; while (i < Yc.length - 2 && y > Yc[i + 1]) i++; return Yp[i] + (Yp[i + 1] - Yp[i]) * (y - Yc[i]) / (Yc[i + 1] - Yc[i]); };
  const eyeW = (q.eyX * 1) / 32, sinA = Math.sin(q.eyA * RAD) * (q.eyR + 2);
  // ---- press the blank
  for (let i = 0; i < m.n; i++) {
    const o = i * 3, x = m.at[o], y = m.at[o + 1], z = m.at[o + 2], kind = m.kind[i], s = m.side[i], l = m.loop[i];
    if (kind === 'eye') {
      lidAt(q, s, l, m.step[i] , P, o);
      if (l === 3) settle(f, P, o, 0, 4); else if (l === 2) { one[0] = P[o]; one[1] = P[o + 1]; one[2] = P[o + 2]; settle(f, one, 0, 0, 3); const t = 0.5; for (let j = 0; j < 3; j++) P[o + j] = mix(P[o + j], one[j], t); }
      continue;
    }
    if (kind === 'mouth') continue;
    let X = x, Y = wy(y), Z = z;
    if (kind === 'nose') {
      const t = clamp((3 - y) / 36), under = l > 0 || y < -41;
      X = x * (Math.abs(x) > 3.6 && y > -24 && Math.abs(x) < 6 ? q.noR / 7 : mix(q.noR / 7, q.wiX / 12, t));
      Z = under ? mix(q.muZ + 1.5, q.tiZ, (z - 96) / 16) : mix(q.noZ, q.tiZ, (z - 87) / 25);
      if (l > 0) { X = (x > 0 ? 1 : -1) * mix(5.2, 9.6, (Math.abs(x) - 4.5) / 6.2) * q.wiX / 12; Y = q.baY - 0.4; }
      P[o] = X; P[o + 1] = Y; P[o + 2] = Z;
      if (under) settle(f, P, o, 0, 5, 0.3); else press(f, P, o, 0, 0, 1, 14);
      if (l === 2) { P[o + 1] += 4.2; P[o + 2] -= 1.5; }
      continue;
    }
    if (kind === 'edge') {
      // Under the jaw, where the head's skin becomes the neck's.
      const t = m.step[i] / 12, kx = q.neR / 52;
      P[o] = x * mix(q.jaX / 47, kx, t); P[o + 1] = t < 0.5 ? mix(q.chY - q.chR + 1, q.jaY - 11, t * 2) + 3 * Math.sin(t * Math.PI * 2) : mix(q.jaY - 11, wy(y) - 2, (t - 0.5) * 2); P[o + 2] = z * mix((q.chZ - 24) / 66, kx, clamp(t * 2));
      settle(f, P, o, 0, 6, 0.6); continue;
    }
    // Ordinary skin. Keep clear of the eyes, then come in square to the average head.
    const front = clamp((z - 10) / 60), low = clamp(-y / 60);
    X *= mix(q.skW / 74, mix(q.faW / 55, q.muW / 33, clamp((-y - 30) / 40) * front), low); Z *= mix(q.foZ / 86, q.faZ / 83, low);
    if (front > 0.3) {
      const ex = s * q.eyX, dx = X - ex, w = (sinA + 9) / 23.6, h = 1.06, r = Math.hypot(dx / (24 * w), Y / (17 * h));
      if (s && r < 2) { const push = 1 + 0.16 * (2 - r) * (w * eyeW - 1 + 0.35); X = ex + dx * push; Y *= push; }
    }
    let ex = X / (76 * 76) * (z > 30 ? 0.55 : 1), ey = (Y - 14) / (112 * 112) * (z > 30 && y < 50 ? 0.4 : 1), ez = (z + 2) / (z > -2 ? 7744 : 9604); const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
    P[o] = X; P[o + 1] = Y; P[o + 2] = Z; press(f, P, o, ex, ey, ez, 26, 14);
  }
  // ---- lips
  const lipZ = (x: number, y: number) => { one[0] = x; one[1] = y; one[2] = q.muZ; press(f, one, 0, 0, 0, 1, 16, 12); return one[2]; };
  for (let i = 0; i < m.n; i++) if (m.kind[i] === 'mouth') {
    const l = m.loop[i], step = m.step[i], t = Math.PI / 2 - step / MOUTH_HALF * Math.PI, co = Math.cos(t), si = Math.sin(t), s = m.side[i], up = step <= MOUTH_HALF / 2, mid = step === 0 || step === MOUTH_HALF, g = LIP[l], w = q.moW / 25, o = i * 3;
    const hu = q.liU / 8.2, d3 = Math.min(q.liL + 5.6, 0.617 * (q.muY - q.chY) - 2.4), hl = Math.min(q.liL, d3 - 3.4) / 10.3, x = mid ? 0 : s * g[2] * w * (l === 3 ? 1 : 1) * co, u = Math.abs(x) / (25 * w), full = Math.sqrt(Math.max(0, 1 - Math.min(1, u) ** 2.2));
    // The line itself: a low point in the middle, a rise, then the corner's own temper.
    const line = q.muY - 0.9 * bump(Math.abs(x), 0, 7 * w) + 0.7 * bump(Math.abs(x), 11 * w, 10 * w) + q.moT * 1.7 * ease(0.5, 1, u) + s * q.s3 * 0.9 * u;
    let y = line, z: number;
    if (l === 0) { z = lipZ(x, line) - 1.2 - 3.4 * ease(0.62, 1, u) + q.pout * 0.35 * full; y += up ? 0.12 : -0.12; }
    else if (l === 1) { y += up ? 4.1 * hu * Math.max(si, 0.05) : 5 * hl * Math.min(si, -0.05); z = lipZ(x, y) + q.pout * (up ? 0.86 : 1.06) * full * (1 - 0.18 * bump(x, 0, 5)) - 2 * ease(0.7, 1.05, u); }
    else if (l === 2) { y += up ? hu * (7.4 * Math.max(si, 0) ** 0.8 + 1.5 * bump(Math.abs(x), 7 * w, 7 * w)) : -10.3 * hl * Math.max(-si, 0) ** 0.85; z = lipZ(x, y) + q.pout * 0.28 * full + 0.2 - 0.8 * ease(0.75, 1.05, u); }
    else { y += up ? (7.4 * hu + 4.4) * Math.max(si, 0) : d3 * Math.min(si, 0); if (up) y = Math.min(y, q.baY - 3.2 - 0.35 * Math.max(0, Math.abs(x) - 12)); z = lipZ(x, y) + (up && Math.abs(x) < 1 ? -0.9 : 0); }
    P[o] = x; P[o + 1] = y; P[o + 2] = z;
  }

  // ---- into the clay, painted
  const S = c.skin, light = luma(S), warm: RGB = blend(tint(S, 1.05, 0.74, 0.66), S, 0.1), deep = tint(S, 0.72, 0.58, 0.54), rosy = c.fem * (1 - c.kid), deepSkin = clamp((0.52 - light) / 0.2), lip = blend(tint(S, mix(0.89, 0.8, deepSkin), mix(mix(0.72, 0.62, rosy), 0.76, deepSkin), mix(mix(0.80, 0.76, rosy), 0.88, deepSkin)), [0.58, 0.28, 0.3], light * mix(0.04, 0.1, rosy) * (1 - deepSkin)), pale = tint(S, 1.05, 1.06, 1.06);
  k.brush(S, M.skin);
  for (let i = 0; i < m.n; i++) k.vert(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], P[i * 3] / 1000, P[i * 3 + 1] / 1000);
  const v = (i: number) => from + i;
  for (let i = 0; i < m.tris.length; i += 3) k.tri(v(m.tris[i]), v(m.tris[i + 1]), v(m.tris[i + 2]));
  const beard = c.stubble, scalp = new Uint8Array(m.n);
  for (let i = 0; i < m.n; i++) {
    const o = i * 3, x = P[o], y = P[o + 1], z = P[o + 2], a = Math.abs(x), j = v(i), kind = m.kind[i], l = m.loop[i];
    // Painter's anatomy: red across the middle third, pale brow, a cool jaw.
    const cheek = blob((a - q.cbX * 0.86) / 17, (y - q.cbY + 5) / 15) * (z > 20 ? 1 : 0), tip = blob(a / 12, (y - q.tiY) / 10) * (z > q.muZ ? 1 : 0), chin = blob(a / 16, (y - q.chY) / 12) * (z > 40 ? 1 : 0);
    k.wash(j, warm, clamp(cheek * (0.26 + 0.34 * q.rose) + tip * (0.2 + 0.22 * q.rose) + chin * 0.14));
    if (z > 30 && y > q.brY + 4) k.wash(j, pale, 0.3 * ease(q.brY + 4, q.brY + 20, y));
    const sock = blob((a - q.eyX + 3) / 19, (y + 1) / 13) * (z > 30 ? 1 : 0); k.wash(j, deep, sock * (0.13 + 0.2 * q.bag));
    if (y < -8 && y > -24 && z > 40) k.wash(j, deep, 0.28 * q.bag * bump(a, q.eyX - 1, 17) * bump(y, -14, 9));
    if (beard > 0 && z > -6) { const zone = ease(q.baY - 0, q.baY - 8, y - 0.18 * Math.max(0, a - 22) * (a > 30 ? -1.4 : 0)) * ease(-6, 10, z); k.wash(j, blend(tint(S, 0.72, 0.72, 0.74), c.hair, 0.42), zone * beard * 0.62); }
    if (kind === 'eye' && l <= 1) k.wash(j, deep, l === 0 ? 0.36 : 0.18);
    if (kind === 'nose' && l === 2) k.paint(j, tint(S, 0.3, 0.18, 0.16)); else if (kind === 'nose' && l === 1) k.wash(j, deep, 0.5);
    weigh(k, j, q, x, y, z, kind, l, m.step[i], m.side[i]);
    scalp[i] = z < 52 - 0 ? 1 : 0;
  }
  // Lips get their own paint, with a clean edge.
  lip.forEach((v2, i) => { lip[i] = mix(v2, S[i], mix(0.12, 0.2, 1 - deepSkin)); });
  const L = m.mouth, line = L[0].map(v), ridge = L[1].map(v), edge = L[2].map(v);
  line.forEach(i => { k.paint(i, tint(lip, 0.62, 0.52, 0.52)); }); ridge.forEach((i, n) => { k.paint(i, n <= 5 || n >= 15 ? tint(lip, 0.92) : tint(lip, 1.08, 1.06, 1.05)); }); edge.forEach(i => k.wash(i, lip, 0.3 + 0.16 * c.fem));

  // ---- inside the mouth
  const up = (n: number) => n < 5 || n > 15, corner = (n: number) => n === 5 || n === 15;
  k.brush(tint(lip, 0.42, 0.3, 0.3), M.skin);
  const ring = (z: number, w: number, h: number, dark: RGB) => { k.brush(dark, M.paint); return line.map((i, n) => { const p = i * 3, y0 = q.muY, j = k.vert(k.p[p] * w, mix(k.p[p + 1], y0, 0.5) + (corner(n) ? 0 : up(n) ? h : -h) * (1 - 0.6 * (Math.abs(k.p[p]) / q.moW) ** 2), Math.min(k.p[p + 2], q.muZ + 2) - z); weighMouth(k, j, up(n), corner(n), Math.abs(k.p[p]) / q.moW, k.p[p]); k.ao[j] = 0.35; return j; }); };
  const lineIn = line.map((i, n) => { const j = k.twin(i, true); k.paint(j, tint(lip, 0.5, 0.36, 0.36)); void n; return j; });
  const a1 = ring(4, 0.97, 1.6, tint(lip, 0.34, 0.2, 0.2)), a2 = ring(17, 0.86, 6.5, [0.1, 0.035, 0.035]), a3 = ring(36, 0.5, 5, [0.045, 0.015, 0.018]);
  k.band(lineIn, a1, true, true); k.band(a1, a2, true, true); k.band(a2, a3, true, true);
  { let x = 0, y = 0, z = 0; for (const i of a3) { x += k.p[i * 3]; y += k.p[i * 3 + 1]; z += k.p[i * 3 + 2]; } const j = k.cap(a3, x / a3.length, y / a3.length, z / a3.length - 3, true); k.pull(j, B.head, 0.6); k.pull(j, B.jaw, 0.4); k.ao[j] = 0.2; }
  // Upper teeth as one worn strip, and a tongue.
  k.brush(mixTeeth(c), M.paint);
  const arc = (y: number, back: number, w: number, n = 7) => Array.from({ length: n }, (_, i) => { const u = (i / (n - 1)) * 2 - 1, x = u * q.moW * w, j = k.vert(x, q.muY + y, lipLine(q, lipZ, x) - back - 5.5 * u * u); k.pull(j, B.head, 1); k.ao[j] = 0.8 - 0.42 * u * u; return j; });
  const t1 = arc(4.6, 4.2, 0.66), t2 = arc(-2.6 * (1 - 0.35 * c.kid), 4.6, 0.64), t3 = arc(-2.2, 7.4, 0.62); k.band(t2, t1, false); k.band(t3, t2, false); t1.forEach(i => { k.ao[i] *= 0.5; });
  k.brush(tint(blend(lip, [0.68, 0.32, 0.3], 0.5), 0.8), M.skin);
  { const g = [-1, -0.45, 0.45, 1], rows = [0, 9, 20].map((d, r) => g.map(u => { const j = k.vert(u * q.moW * 0.44, q.muY - 4.4 - 1.6 * u * u + (r === 1 ? 1.2 : 0) - r * 0.6, q.muZ - 7.5 - d - 2 * u * u); k.pull(j, B.jaw, 1); k.ao[j] = 0.7 - r * 0.25; return j; })); k.band(rows[0], rows[1], false); k.band(rows[1], rows[2], false); }

  // ---- lids: a dark rim of lash, a wet edge below, and a tuck behind it so nothing shows when they move
  for (const s of [1, -1] as const) {
    const E = s > 0 ? m.eyes.L : m.eyes.R, rim = E[0].map(v), tmp = new Float64Array(3), lid = s > 0 ? B.lidUL : B.lidUR, low = s > 0 ? B.lidDL : B.lidDR;
    const lash = blend(tint(c.hair, 0.3), [0.05, 0.035, 0.03], 0.75), wet = tint(blend(warm, deep, 0.45), 0.92), rimC = blend(tint(S, 0.42, 0.3, 0.28), lash, 0.35 + 0.65 * c.lash);
    const out = rim.map((i, n) => { const j = k.twin(i, true), top = n > 0 && n < 9; k.paint(j, top ? rimC : n === 0 || n === 9 ? tint(deep, 0.6) : blend(wet, lash, 0.25 + 0.25 * c.lash)); return j; });
    const tuck = (back: number, shift: number, dark: number) => rim.map((_, n) => {
      const p = rim[n] * 3, dx = k.p[p] - s * q.eyX, dy = k.p[p + 1] - s * q.s2 * 0.7, dz = k.p[p + 2] - q.eyZ, r = q.eyR - back, l = Math.hypot(dx, dy, dz), t = n / EYE_POINTS * Math.PI * 2, e = shift * Math.sin(t); tmp[0] = dx / l; tmp[1] = dy / l + e; tmp[2] = dz / l; const h = Math.hypot(tmp[0], tmp[1], tmp[2]);
      const j = k.vert(s * q.eyX + tmp[0] / h * r, s * q.s2 * 0.7 + tmp[1] / h * r, q.eyZ + tmp[2] / h * r), top = n > 0 && n < 9; k.paint(j, top ? tint(lash, dark) : n === 0 || n === 9 ? tint(deep, 0.5) : tint(wet, 0.8 * dark)); k.ao[j] = 0.5;
      lidWeight(k, j, n, 0, lid, low); return j;
    });
    k.brush(lash, M.paint);
    const inn = tuck(-0.35, 0, 1), far = tuck(0.6, 0.5, 0.5);
    // Seen from the front these loops run anticlockwise on the left eye and clockwise on the right.
    k.band(out, inn, true, s < 0); k.band(inn, far, true, s < 0);
    // The far corner of the lashes lifts clear of the lid.
    for (const n of [1, 2, 3]) { const i = out[n] * 3, w = c.lash * (n === 1 ? 1 : n === 2 ? 0.75 : 0.35); k.p[i] += s * 1.5 * w; k.p[i + 1] += 0.9 * w; k.p[i + 2] += 1.3 * w; }
    eyeball(k, q, c, s);
    brow(k, q, c, f, s);
    ear(k, q, c, f, s, warm, deep);
  }
  // ---- neck
  k.brush(S, M.skin);
  const e = m.edge.map(v), rows = [e]; const drop = [-100, -128, -156, -184, -205];
  const lowest = Math.min(q.chY - q.chR - 9, -72);
  for (let r = 0; r < drop.length; r++) rows.push(e.map((i, n) => {
    const p = i * 3, y0 = k.p[p + 1], yb = lowest - (drop[0] - drop[r]), y = mix(y0, yb, r === 0 ? 0.55 : r === 1 ? 0.86 : 1), a = Math.atan2(k.p[p], k.p[p + 2] + 24), lean = -20 - (y + 40) * -0.115, w = [Math.sin(a) * q.neR, y, lean + Math.cos(a) * q.neR];
    settle((X, Y, Z) => neckField(q, X, Y, Z), w, 0, 0, 5, 0.6); void n;
    const j = k.vert(w[0], y, w[2], w[0] / 1000, y / 1000), t = ease(lowest - 6, lowest - 100, y); k.pull(j, B.head, clamp(1 - t * 3.4) * 0.5); k.pull(j, B.neck, 1 - Math.max(0, t - 0.45) * 1.6); k.pull(j, B.chest, Math.max(0, t - 0.45) * 1.6);
    k.wash(j, deep, 0.13 + 0.1 * (w[2] > 0 ? 1 : 0)); if (beard > 0 && w[2] > 0 && r === 0) k.wash(j, blend(tint(S, 0.7), c.hair, 0.4), beard * 0.4);
    return j;
  }));
  for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], true, true);
  return { q, f, from, to: k.n, scalp, neckRing: rows[rows.length - 1] };
}
const lipLine = (q: Face, z: (x: number, y: number) => number, x: number) => z(x, q.muY) - 1;
const mixTeeth = (c: HeadPaint): RGB => blend([0.9, 0.87, 0.79], [0.74, 0.66, 0.5], c.old * 0.8);

function lidWeight(k: Clay, j: number, n: number, l: number, lid: number, low: number) {
  const t = n / EYE_POINTS * Math.PI * 2, s = Math.sin(t), w = Math.abs(s) ** 0.62 * (l === 0 ? 1 : l === 1 ? 0.8 : l === 2 ? 0.24 : 0);
  if (n % 9 !== 0) k.pull(j, s > 0 ? lid : low, w);
  k.pull(j, B.head, 1 - (n % 9 ? w : 0));
}
function weighMouth(k: Clay, j: number, up: boolean, corner: boolean, u: number, x: number) {
  const c = x > 0 ? B.cornL : B.cornR, w = ease(0.25, 1, u);
  if (corner) { k.pull(j, c, 0.8); k.pull(j, B.jaw, 0.1); k.pull(j, B.head, 0.1); }
  else if (up) { k.pull(j, c, w * 0.72); k.pull(j, B.lipU, (1 - w) * 0.85); k.pull(j, B.head, 0.15 + w * 0.13); }
  else { k.pull(j, c, w * 0.6); k.pull(j, B.jaw, 1 - w * 0.6); }
}
/** Which joints this bit of skin answers to. */
function weigh(k: Clay, j: number, q: Face, x: number, y: number, z: number, kind: string, l: number, step: number, side: number) {
  if (kind === 'eye' && l < 3) { lidWeight(k, j, step, l, side > 0 ? B.lidUL : B.lidUR, side > 0 ? B.lidDL : B.lidDR); return; }
  const a = Math.abs(x), u = a / q.moW;
  if (kind === 'mouth' && l < 3) { weighMouth(k, j, step < 5, step === 5, u, x); return; }
  const hinge = mix(-12, q.muY, clamp(z / (q.muZ - 26))), jaw = ease(hinge + 7, hinge - 10, y) * ease(-10, 12, z) * (kind === 'edge' ? 0.4 : 1);
  const cx = a - q.moW - 2, cy = y - q.muY, corner = Math.max(0, 1 - Math.hypot(cx / (cx > 0 ? 24 : 15), cy / (cy > 0 ? 31 : 17))) ** 0.8 * 0.85 * (z > 25 ? 1 : 0);
  const lift = Math.max(0, 1 - Math.hypot(x / 16, (y - q.muY - 6) / 13)) * 0.8 * (y > q.muY && kind !== 'nose' ? 1 : 0);
  const bro = z > 20 ? bump(a, 29, 34) * (y > q.brY ? ease(q.brY + 34, q.brY + 6, y) : ease(q.brY - 11, q.brY - 1, y)) * 0.86 : 0;
  let rest = 1; const put = (b: number, w: number) => { const t = Math.min(rest, w); k.pull(j, b, t); rest -= t; };
  if (corner > 0.02) put(x >= 0 ? B.cornL : B.cornR, corner);
  if (lift > 0.02) put(B.lipU, lift);
  if (jaw > 0.01) put(B.jaw, jaw * rest);
  if (bro > 0.02) { if (a < 5) { put(B.browL, bro * 0.5); put(B.browR, bro * 0.5); } else put(x > 0 ? B.browL : B.browR, bro); }
  if (kind === 'edge') put(B.neck, 0.5 * rest);
  k.pull(j, B.head, rest);
}

/** A painted ball: white, ring, iris, pupil, and a fleck of light that belongs to the face and not the eye. */
function eyeball(k: Clay, q: Face, c: HeadPaint, s: number) {
  const ex = s * q.eyX, ey = s * q.s2 * 0.7, ez = q.eyZ, R = q.eyR, bone = s > 0 ? B.eyeL : B.eyeR, seg = 14;
  // Eyes at rest look a touch outward of straight ahead, as real ones do before they settle on something.
  const at = (deg: number, i: number, r = R) => { const t = i / seg * Math.PI * 2, a = deg * RAD; return k.vert(ex + r * Math.sin(a) * Math.cos(t), ey + r * Math.sin(a) * Math.sin(t), ez + r * Math.cos(a)); };
  const ring = (deg: number, col: RGB | ((i: number) => RGB), ao: number | ((i: number) => number) = 1, r = R) => Array.from({ length: seg }, (_, i) => { const j = at(deg, i, r); k.paint(j, typeof col === 'function' ? col(i) : col); k.pull(j, bone, 1); k.ao[j] = typeof ao === 'function' ? ao(i) : ao; return j; });
  const ir = c.iris, white: RGB = blend([0.87, 0.83, 0.77], [0.83, 0.72, 0.58], c.old * 0.6), iris = 33.5, pup = 14.5;
  const lower = (i: number) => 0.5 - 0.5 * Math.sin(i / seg * Math.PI * 2);
  k.brush([0.02, 0.015, 0.015], M.metal);
  const p0 = ring(pup, [0.018, 0.013, 0.013]), mid = k.vert(ex, ey, ez + R); k.paint(mid, [0.018, 0.013, 0.013]); k.pull(mid, bone, 1);
  for (let i = 0; i < seg; i++) k.tri(mid, p0[i], p0[(i + 1) % seg]);
  const i0 = ring(pup, i => tint(ir, 0.62 + 0.35 * lower(i))), i1 = ring(26, i => tint(ir, 0.74 + 0.72 * lower(i))), i2 = ring(iris, i => tint(ir, 0.3 + 0.14 * lower(i)));
  k.band(i0, i1, true, true); k.band(i1, i2, true, true);
  k.brush(white, M.paint);
  const shade = (i: number) => 0.62 + 0.38 * lower(i), w0 = ring(iris, tint(white, 0.86, 0.82, 0.8), shade), w1 = ring(48, white, shade), w2 = ring(68, tint(white, 0.96, 0.88, 0.84), i => shade(i) * 0.85), w3 = ring(96, tint(white, 0.8, 0.62, 0.58), 0.5);
  k.band(w0, w1, true, true); k.band(w1, w2, true, true); k.band(w2, w3, true, true);
  // Light from up and to the left of whoever is looking.
  k.brush([1, 0.98, 0.94], M.paint, 0.05);
  const dot = (az: number, el: number, size: number, n: number) => {
    const a = az * RAD, e = el * RAD, r = R + 0.32, X = Math.sin(a) * Math.cos(e), Y = Math.sin(e), Z = Math.cos(a) * Math.cos(e), ring = Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, u = Math.cos(t) * size, w = Math.sin(t) * size, dx = X * r + u * Z, dy = Y * r + w, dz = Z * r - u * X - w * Y, l = Math.hypot(dx, dy, dz); const j = k.vert(ex + dx / l * r, ey + dy / l * r, ez + dz / l * r); k.pull(j, B.head, 1); return j; });
    const j = k.cap(ring, ex + X * r, ey + Y * r, ez + Z * r); k.pull(j, B.head, 1);
  };
  dot(-14, 13, 3, 7); dot(13, -12, 1.2, 5);
}

/** Hair on the brow: a tapered ridge that sits on the bone and rides with it. */
function brow(k: Clay, q: Face, c: HeadPaint, f: Field, s: number) {
  const n = 7, x0 = q.hbX, x1 = q.eyX + 19.5, rows: number[][] = [[], [], []], bone = s > 0 ? B.browL : B.browR, col = blend(c.hair, tint(c.skin, 0.4, 0.32, 0.3), luma(c.hair) > 0.45 ? 0.32 + 0.2 * (1 - c.old) : 0.12), p = [0, 0, 0], g = [0, 0, 0];
  k.brush(col, M.cloth);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = s * mix(x0, x1, t), y = q.brY + 1.6 + q.hbA * Math.sin(Math.min(1, t * 1.18) * Math.PI * 0.62) * 1.2 - 2.6 * ease(0.6, 1, t) + 2.8 * q.hbS * ease(0.55, 0, t) + s * q.s4 * 1.3, th = q.hbT * mix(mix(4.6, 6.4, ease(0, 0.35, t)), 1.5, ease(0.5, 1, t));
    for (let r = 0; r < 3; r++) {
      p[0] = x; p[1] = y + (r - 1) * th * 0.5; p[2] = q.brZ; press(f, p, 0, 0, 0, 1, 14, 12);
      const e = 0.6, d = f(p[0], p[1], p[2]); g[0] = f(p[0] + e, p[1], p[2]) - d; g[1] = f(p[0], p[1] + e, p[2]) - d; g[2] = f(p[0], p[1], p[2] + e) - d; const l = Math.hypot(g[0], g[1], g[2]) || 1, h = r === 1 ? 0.7 + 1.35 * q.hbT * Math.sin((0.16 + 0.76 * t) * Math.PI) : -0.35;
      const j = k.vert(p[0] + g[0] / l * h, p[1] + g[1] / l * h, p[2] + g[2] / l * h, t * 0.3, r * 0.02); rows[r].push(j); k.pull(j, bone, 0.92); k.pull(j, B.head, 0.08); if (r === 0) k.scale(j, 0.8);
    }
  }
  k.band(rows[0], rows[1], false, s < 0); k.band(rows[1], rows[2], false, s < 0);
}

/** An ear is a dish with a rolled rim and a soft tail. */
function ear(k: Clay, q: Face, c: HeadPaint, f: Field, s: number, warm: RGB, deep: RGB) {
  const n = 12, z = q.earS, flare = 0.26 + 0.42 * q.earO, p = [0, 0, 0];
  p[0] = s * 74; p[1] = -9; p[2] = -6; press(f, p, 0, s, 0, 0, 30, 14);
  const bx = p[0], by = p[1], bz = p[2], col = blend(c.skin, warm, 0.34);
  // u runs back along the head, w away from it, v up. The whole ear leans back.
  const place = (u: number, v: number, w: number) => { const V = v * 0.985 - u * 0.14, U = u * 0.985 + v * 0.17, W = w + U * flare; return k.vert(bx + s * W, by + V, bz - U * (1 - flare * flare * 0.35)); };
  const outline = (i: number): [number, number] => { const a = i / n * Math.PI * 2 + 0.35, cu = Math.cos(a), sv = Math.sin(a), r = 1 / Math.sqrt((cu / (cu > 0 ? 21 : 11.5)) ** 2 + (sv / (sv > 0 ? 29.5 : 33.5)) ** 2), pinch = sv < -0.3 ? 1 - 0.32 * ease(-0.3, -1, sv) * (cu > 0 ? 1 : 0.2) : 1; return [(9 + r * cu * pinch) * z, (3 + r * sv) * z]; };
  const ring = (scale: number, w: number, paint: RGB, ao: number, du = 0, front = 0) => { k.brush(paint, M.skin); return Array.from({ length: n }, (_, i) => { const [u, v] = outline(i), cu = 9 * z, cv = 1 * z, near = 1 - ease(-2, 9, u); const j = place(cu + (u - cu) * scale + du, cv + (v - cv) * scale, w * (1 - near * front)); k.pull(j, B.head, 1); k.ao[j] = ao; return j; }); };
  const back = ring(0.66, -3.5, tint(col, 0.92), 0.55), b2 = ring(0.95, 1.4, col, 0.8, 0, 1), rim = ring(1, 3.9, blend(col, warm, 0.25), 1, 0, 1), lip = ring(0.83, 4.1, col, 0.92, 0, 0.9), dip = ring(0.7, 1.7, blend(col, deep, 0.4), 0.6, 0, 0.6), ridge = ring(0.52, 3.1, col, 0.86, -1, 0.5), bowl = ring(0.27, -1.6, blend(col, deep, 0.75), 0.4, -4 * z, 0);
  const seq = [back, b2, rim, lip, dip, ridge, bowl]; for (let i = 0; i + 1 < seq.length; i++) k.band(seq[i], seq[i + 1], true, s < 0);
  let x = 0, y = 0, d = 0; for (const i of bowl) { x += k.p[i * 3]; y += k.p[i * 3 + 1]; d += k.p[i * 3 + 2]; } k.brush(tint(deep, 0.55), M.skin); const j = k.cap(bowl, x / n - s * 1.5, y / n, d / n, s < 0); k.pull(j, B.head, 1); k.ao[j] = 0.25;
}
