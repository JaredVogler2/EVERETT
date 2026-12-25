// From a look to a body, as plain typed arrays. Nothing here touches a scene,
// so it can all happen in a worker.
import { M } from '../kit.ts';
import type { Pronoun } from '../../core/cast.ts';
import type { FigureOptions } from './types.ts';
import { blend, clamp, luma, mix, rgb, tint, Clay, type Lump, type RGB } from './clay.ts';
import { B, BONES } from './bones.ts';
import { plainFace, recut, type Face } from './face.ts';
import { sculptHead } from './head.ts';
import { sculptHair } from './hair.ts';
import { bodyOf, type Body } from './body.ts';
import { SKIN, Tailor, clothe, hue } from './clothes.ts';
import { bag, earrings, glasses, hatOn, scarf, shoes } from './extras.ts';
import { farHead } from './farhead.ts';
import { FINGERS, handJoint, handShape, sculptHand, type HandShape } from './hand.ts';
import { ARM, armAt } from './bones.ts';
import { bump, ease } from './clay.ts';
import { bindArm } from './body.ts';
import { slim } from './slim.ts';
import { whoIs, type Who } from './who.ts';

/** The most triangles a distant figure may have. */
const FAR = 1160, NEAR = 9950;

export interface Sculpted {
  lump: Lump;
  /** Rest position of every joint, metres. */
  joints: Float32Array;
  body: Body; who: Who; face: Face; hand: HandShape;
  /** metres: crown, eyes above the floor, and which way each hand lies at rest: fingers, thumb, back. */
  height: number; eye: [number, number, number]; frames: { L: Float32Array; R: Float32Array };
}
export interface SculptOptions extends FigureOptions { pron?: Pronoun; temper?: readonly number[] }

/** Skin as pigment: a little deeper and redder than the swatch, so that full sun does not bleach it. */
export const flesh = (hex: number): RGB => { const c = rgb(hex), l = luma(c); return tint(blend(c, [l * 1.05, l * 0.97, l * 1.0], mix(0.30, 0.02, clamp(l * 1.5))), mix(0.98, 0.93, l), mix(0.97, 0.855, l), mix(1.02, 0.83, l)); };
const SOLE: Record<string, number> = { boots: 30, shoes: 20, trainers: 27, wellies: 24, barefoot: 0, socks: 4 };
const spare: Clay[] = [];

export function sculpt(opt: SculptOptions): Sculpted {
  const { look, age, seed } = opt, near = opt.detail !== 'far', who = whoIs(look, age, seed, opt.pron, opt.temper), kid = clamp((12 - age) / 6), old = clamp((age - 46) / 38), k = spare.pop() ?? new Clay(); k.n = 0; k.ni = 0;
  const q: Face = recut(plainFace(age, who.fem, look.build, who.round), who.face, 1 - 0.4 * kid); [q.s1, q.s2, q.s3, q.s4] = who.odd;
  const skin = flesh(look.skin), hair = rgb(look.hair), sole = SOLE[look.feet] * (age < 12 ? 0.7 : 1);
  const b = bodyOf({ h: look.h, build: look.build, age, fem: who.fem, round: who.round, sole, crown: q.skY + q.skH, chin: q.chY - q.chR, neck: q.neR });
  // The joints of the face go where this face has its features.
  const pinTo = (bone: number, x: number, y: number, z: number) => { b.J[bone * 3] = x * b.S; b.J[bone * 3 + 1] = b.eyeY + y * b.S; b.J[bone * 3 + 2] = b.headZ + z * b.S; };
  for (const s of [1, -1]) { const L = s > 0, y = s * q.s2 * 0.7; for (const e of L ? [B.lidUL, B.lidDL, B.eyeL] : [B.lidUR, B.lidDR, B.eyeR]) pinTo(e, s * q.eyX, y, q.eyZ); pinTo(L ? B.browL : B.browR, s * (q.eyX - 2), q.brY + 1, q.brZ - 9); pinTo(L ? B.cornL : B.cornR, s * q.moW, q.muY, q.muZ - 20); }
  pinTo(B.lipU, 0, q.muY + 18, q.muZ - 18);
  const T = new Tailor(k, b, near, n => who.rnd(1000 + n));
  SKIN.c = skin; SKIN.warm = blend(tint(skin, 1.05, 0.74, 0.66), skin, 0.1);

  // ---- head, in its own millimetres, then set on the neck
  const first = k.n, paint = { skin, hair, iris: rgb(who.iris), fem: who.fem, kid, old, stubble: look.beard ? 1 : 0, lash: who.fem ? 1 : 0.35 }, head = near ? sculptHead(k, q, paint) : farHead(k, q, paint);
  const tie: RGB = luma(hair) > 0.45 ? [0.3, 0.22, 0.24] : [0.62, 0.35, 0.3];
  sculptHair(k, head, { style: look.style, color: hair, skin, age, fem: who.fem, hat: look.hat, beard: look.beard, rnd: n => who.rnd(2000 + n), tie, near });
  const worn = k.n; hatOn(T, head, look); if (look.glasses) glasses(T, head, Math.floor(who.rnd(6) * 300)); if (look.earrings) earrings(T, head, Math.floor(who.rnd(7) * 300));
  for (let i = first; i < k.n; i++) { k.p[i * 3] *= b.S; k.p[i * 3 + 1] = b.eyeY + k.p[i * 3 + 1] * b.S; k.p[i * 3 + 2] = b.headZ + k.p[i * 3 + 2] * b.S; }

  // ---- body
  const cloth = k.n, dress = clothe(T, look); shoes(T, look); const extra = k.n;
  if (look.scarfC !== undefined) scarf(T, dress.bodice, hue(look.scarfC)); if (look.bag) bag(T, dress, look.bag);

  // ---- hands, hanging from the wrists with the thumbs forward
  const hand = handShape(b.hand, age, who.fem, look.build, who.round), J = b.J, frames = { L: new Float32Array(9), R: new Float32Array(9) }, W = [0, 0, 0];
  for (const s of [1, -1]) {
    const side = s > 0 ? 'L' : 'R', a = armAt(side), e = (a + ARM.fore) * 3, w = (a + ARM.hand) * 3; let dx = J[w] - J[e], dy = J[w + 1] - J[e + 1], dz = J[w + 2] - J[e + 2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let cx = -dz * dx, cy = -dz * dy, cz = 1 - dz * dz; const m = Math.hypot(cx, cy, cz); cx /= m; cy /= m; cz /= m; const nx = s * (cy * dz - cz * dy), ny = s * (cz * dx - cx * dz), nz = s * (cx * dy - cy * dx);
    frames[side].set([dx, dy, dz, cx, cy, cz, nx, ny, nz]); const place = (A: number, C: number, N: number, o: number[]) => { o[0] = J[w] + dx * A + cx * C + nx * N; o[1] = J[w + 1] + dy * A + cy * C + ny * N; o[2] = J[w + 2] + dz * A + cz * C + nz * N; };
    const put = (bone: number, p: readonly number[]) => { place(p[0], p[1], p[2], W); J[bone * 3] = W[0]; J[bone * 3 + 1] = W[1]; J[bone * 3 + 2] = W[2]; }, mean = (i: number) => [0, 1, 2].map(x => (handJoint(hand, 2, i)[x] + handJoint(hand, 3, i)[x] + handJoint(hand, 4, i)[x]) / 3);
    put(a + ARM.th1, handJoint(hand, 0, 0)); put(a + ARM.th2, handJoint(hand, 0, 1)); put(a + ARM.in1, handJoint(hand, 1, 0)); put(a + ARM.in2, handJoint(hand, 1, 1)); put(a + ARM.fi1, mean(0)); put(a + ARM.fi2, mean(1));
    const K = b.hand / 190, bare = dress.hands !== 'long';
    if (near) sculptHand(k, { seg: 6, s, shape: hand, skin, place, wrist: [bare ? 20 : 30], bind: (j, part, x, A) => {
      x /= K; A /= K;
      if (part === 5) { const t1 = ease(2, 30, x), t2 = ease(42, 60, x); k.pull(j, a + ARM.hand, 1 - t1); k.pull(j, a + ARM.th1, t1 * (1 - t2)); k.pull(j, a + ARM.th2, t2); return; }
      const f = part || 0, idx = part ? f === 1 : false, one = part ? 1 : 0; if (part) { const l1 = FINGERS[f].l[0], w1 = ease(-8, 12, x), w2 = ease(l1 - 7, l1 + 7, x), b1 = a + (idx ? ARM.in1 : ARM.fi1), b2 = a + (idx ? ARM.in2 : ARM.fi2); k.pull(j, a + ARM.hand, 1 - w1); k.pull(j, b1, w1 * (1 - w2)); k.pull(j, b2, w1 * w2); return; } void one;
      const wr = ease(-20, 5, A); k.pull(j, a + ARM.hand, wr); k.pull(j, a + ARM.twi, 1 - wr); if (A < -5) k.ao[j] = 0.6;
    } });
    else mitten(k, a, place, skin, K, s);
    if (bare) forearm(T, s, dress.sleeve - 0.12, skin, SKIN.warm, K, near);
  }

  if (near) { slim(k, NEAR, i => i >= head.from && i < head.to || i >= worn && i < cloth || i >= extra); k.pack(); } else slim(k, FAR);
  // Everyone's skin and cloth is a hair darker where the light has to look for it.
  for (let i = 0; i < k.n * 3; i++) k.p[i] /= 1000;
  const lump = k.fire(), joints = new Float32Array(BONES * 3); for (let i = 0; i < joints.length; i++) joints[i] = b.J[i] / 1000;
  spare.push(k); void B;
  return { lump, joints, body: b, who, face: q, hand, height: (b.h + b.sole) / 1000, eye: [0, b.eyeY / 1000, (b.headZ + (q.eyZ + q.eyR) * b.S) / 1000], frames };
}

/** Skin from under a rolled sleeve to the wrist. */
function forearm(T: Tailor, s: number, u0: number, skin: RGB, warm: RGB, K: number, near: boolean): void {
  const { k, b } = T, n = near ? 12 : 6, a = [0, 0, 0, 0, 0, 0, 0], us = near ? [u0, mix(u0, 1.9, 0.25), mix(u0, 1.9, 0.5), mix(u0, 1.9, 0.76), 1.975] : [u0, 1.95], rows: number[][] = []; k.brush(skin, M.skin);
  for (const u of us) { T.armLine(s, u, a); const [cx, cy, cz, dx, dy, dz, r] = a; let fx = -dz * dx, fy = -dz * dy, fz = 1 - dz * dz; const l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l; const gx = fy * dz - fz * dy, gy = fz * dx - fx * dz, gz = fx * dy - fy * dx, end = ease(1.5, 1.9, u); // f towards the thumb
    rows.push(Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), rc = mix(r * 1.02, 27.4 * K, end), rn = mix(r * 0.97, 15 * K, end), x = cx + fx * c * rc + gx * sn * rn, y = cy + fy * c * rc + gy * sn * rn, z = cz + fz * c * rc + gz * sn * rn, j = k.vert(x, y, z, t * 0.03, u * 0.3); bindArm(k, j, b, s, x, y, z, 0); k.wash(j, warm, 0.12 + 0.1 * bump(u, 1.02, 0.1)); k.ao[j] = 1 - 0.45 * ease(u0 + 0.2, u0, u); return j; })); }
  for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], true, true);
}
/** A hand at sixty metres. */
function mitten(k: Clay, a: number, place: (A: number, C: number, N: number, o: number[]) => void, skin: RGB, K: number, s: number): void {
  const o = [0, 0, 0], n = 6, rows: number[][] = []; k.brush(skin, M.skin); for (const [A, w, t, bone] of [[-24, 24, 13, ARM.twi], [30, 38, 15, ARM.hand], [92, 40, 12, ARM.hand], [140, 30, 9, ARM.fi1]] as const) rows.push(Array.from({ length: n }, (_, i) => { const e = i / n * Math.PI * 2; place(A * K, -Math.sin(e) * w * K, Math.cos(e) * t * K - (A > 100 ? 10 * K : 0), o); const j = k.vert(o[0], o[1], o[2]); k.pull(j, a + bone, 1); return j; }));
  for (let r = 0; r < 3; r++) k.band(rows[r], rows[r + 1], true, s > 0); place(172 * K, -4 * K, -16 * K, o); const j = k.vert(o[0], o[1], o[2]); k.pull(j, a + ARM.fi2, 1); for (let i = 0; i < n; i++) { const e = (i + 1) % n; if (s > 0) k.tri(j, rows[3][e], rows[3][i]); else k.tri(j, rows[3][i], rows[3][e]); }
}
