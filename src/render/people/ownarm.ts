// Your own two arms, seen from your own eyes: the same person as the figure
// across the street, in the same clothes, ready to be read at forty
// centimeters. The hand is the finest one there is; the sleeve is the sleeve
// they really have on, with a turned edge. Plain arrays, no scene.
//
// Each hand lies palm down with its wrist at the origin: fingers along -Z,
// back up along +Y, thumb towards the middle. The arm runs back along +Z.
import { armAt } from './bones.ts';
import { sculpt, needs, type Sculpted, type SculptOptions } from './model.ts';
import { OWNFILE } from './data.ts';
import { shapeOf } from './faces.ts';
import { mold } from './mold.ts';
import { ownSkin, type OwnSkin } from './ownbody.ts';
import { cutOf, girthOf, sew, type Girth, type Sleeve } from './ownsleeve.ts';
import { OWN, OWN_BACK, OWN_BONES, ownFinger } from './ownrig.ts';
import { PART, Pile, type Lump } from './pile.ts';
import { handJoint, type HandShape } from './plan.ts';
import { clamp, ramp } from './rig.ts';
export { OWN, OWN_BACK, OWN_BONES, ownFinger } from './ownrig.ts';

export interface OwnArm {
  /** run 0 is skin, run 1 cloth */ lump: Lump; /** Rest place of every joint, metres. */ joints: Float32Array; s: 1 | -1; shape: HandShape;
  /** Metres. */ upper: number; fore: number;
  /** From the eyes to this shoulder: right, up, back. */ shoulder: [number, number, number];
  /** 1 for a grown man's hand. */ size: number;
  /** From the middle of each bone to the soft side of the finger, the thumb first, metres. */ flesh: Float64Array;
  /** Where the soft side of the palm is, by a and c of the plan. */ under: (a: number, c: number) => number;
}
/** Everything that has to be here before somebody can look at their own hands. */
export const ownNeeds = (o: SculptOptions): string[] => [...needs(o), OWNFILE];
const pile = new Pile();

export function ownArms(o: SculptOptions, fine: boolean): { made: Sculpted; arms: [OwnArm, OwnArm] } {
  const made = sculpt({ ...o, detail: 'near' }), shape = shapeOf(o.look, o.age, made.who), J = made.joints, at = (b: number) => [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]], far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), mean = mold(shape);
  let F = 0, U = 0; for (const X of ['L', 'R'] as const) { const a = armAt(X); F += far(at(a + 3), at(a + 6)) / 2; U += far(at(a + 2), at(a + 3)) / 2; } const skin = ownSkin(shape, mean, made.hand, F, fine), girth = girthOf(skin.P, (F + U) * 1000);
  return { made, arms: [0, 1].map(side => arm(made, skin, girth, side as 0 | 1, F, U, fine)) as [OwnArm, OwnArm] };
}

function arm(m: Sculpted, skin: OwnSkin, girth: Girth, side: 0 | 1, F: number, U: number, fine: boolean): OwnArm {
  const s = side ? -1 : 1, X = side ? 'R' : 'L', J = m.joints, a0 = armAt(X), at = (b: number) => [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]], W = at(a0 + 6), f = m.frames[X], S0 = at(a0 + 2);
  const joints = new Float32Array(OWN_BONES * 3), put = (bone: number, a: number, c: number, n: number) => { joints[bone * 3] = s * c / 1000; joints[bone * 3 + 1] = n / 1000; joints[bone * 3 + 2] = -a / 1000; }; for (const e of [OWN.up, OWN.elb, OWN.f0, OWN.f1, OWN.f2, OWN.f3]) put(e, -F * 1000, 0, 0); put(OWN_BACK, -(F + U) * 1000, 0, 0); const h = m.hand;
  put(OWN.t1, ...handJoint(h, 0, 0)); put(OWN.t1h, ...handJoint(h, 0, 1)); put(OWN.t2, ...handJoint(h, 0, 1)); put(OWN.t2h, ...handJoint(h, 0, 2)); put(OWN.t3, ...handJoint(h, 0, 2)); for (let d = 0; d < 4; d++) for (let i = 0; i < 3; i++) { const p = handJoint(h, d + 1, i); put(ownFinger(d) + i * 2, ...p); put(ownFinger(d) + i * 2 + 1, ...p); }

  // ---- what is on this arm, how far down it comes, and how it is sewn
  const L = m.lump, [i0, n0] = L.runs[1], z = new Map<number, number[]>(), lo = a0 + 1, hi = a0 + 11, kn = side ? 71 : 60; for (let t = i0; t < i0 + n0; t++) { const v = L.index[t]; let w = 0; for (let k = 0; k < 4; k++) { const b = L.skinIndex[v * 4 + k]; if (b >= lo && b <= hi || b >= kn && b < kn + 11) w += L.skinWeight[v * 4 + k]; } if (w < 150) continue; const x = L.position[v * 3] - W[0], y = L.position[v * 3 + 1] - W[1], q = L.position[v * 3 + 2] - W[2], g = L.part[v * 4 + 1]; (z.get(g) ?? z.set(g, []).get(g)!).push(-(x * f[0] + y * f[1] + q * f[2]) * 1000); }
  const u = m.height / 1.75, FF = F * 1000, UU = U * 1000, all: Sleeve[] = []; m.worn.forEach((w, index) => { const cut = cutOf(w.name), l = z.get(index); if (!cut || !l || !l.length) return; l.sort((a, b) => a - b); const from = l[Math.floor(l.length * .03)], short = from > FF * .5; all.push({ worn: w, index, from: short ? clamp(from, FF * .6, FF + UU * .5) : /* arms that reach for something pull their sleeves up */ clamp(from + 20 * u, 4 * u, 30 * u), cut: short ? 'short' : cut }); });
  // the outermost sleeve, and of those under it only a cuff that shows
  const top = all.length - 1, list = all.filter((l, i) => i === top || i === top - 1 && l.cut !== 'short' && all[top].cut !== 'short'); if (list.length > 1) { const [a, b] = list; a.from = clamp(a.from, b.from - 17 * u, b.from - (b.cut === 'coat' ? 7 : 6) * u); }
  const hem = list.length ? Math.min(...list.map(l => l.from)) / 1000 : 9;

  // ---- into the pile
  pile.clear(); const K = skin.P.length / 3, cover = (z: number) => hem > 8 ? 0 : ramp(hem - .003, hem + .016, z), Sk = new Float32Array(skin.P), Sn = new Float32Array(skin.N); for (let i = 0; i < K; i++) { const c = cover(Sk[i * 3 + 2]) * .0022; for (let k = 0; k < 3; k++) Sk[i * 3 + k] -= Sn[i * 3 + k] * c; Sk[i * 3] *= s; Sn[i * 3] *= s; }
  pile.room(K + 64); for (let i = 0; i < K; i++) { const v = pile.put(Sk, Sn, i), a = v * 4; let dig = 0; for (let k = 0; k < 4; k++) { pile.si[a + k] = skin.si[i * 4 + k]; pile.sw[a + k] = skin.sw[i * 4 + k]; if (skin.si[i * 4 + k] >= OWN.t1h && skin.si[i * 4 + k] < OWN_BACK) dig += skin.sw[i * 4 + k]; pile.al[a + k] = 0; } pile.uv[v * 2] = Math.round((clamp(skin.nail[i * 2] / 8, -.5, .5) + .5) * 65535); pile.uv[v * 2 + 1] = Math.round((clamp(skin.nail[i * 2 + 1] / 8, -.5, .5) + .5) * 65535); pile.part[a] = PART.own; pile.part[a + 1] = side + 2 * skin.digit[i]; pile.part[a + 2] = 50 + Math.round(dig * .42); pile.part[a + 3] = 255; pile.tint[a] = Math.round(255 * (1 - .86 * cover(Sk[i * 3 + 2]))); pile.tint[a + 1] = 128; pile.tint[a + 2] = Math.round(dig * .10); pile.tint[a + 3] = 0; pile.face[v * 2] = 65535; pile.face[v * 2 + 1] = 0; }
  for (let t = 0; t < skin.tri.length; t += 3) { const [a, b, c] = [skin.tri[t], skin.tri[t + 1], skin.tri[t + 2]]; if (Math.min(Sk[a * 3 + 2], Sk[b * 3 + 2], Sk[c * 3 + 2]) > hem + .048 && hem < 8) continue; if (s > 0) pile.tri(0, a, b, c); else pile.tri(0, a, c, b); }
  if (list.length) sew(pile, list, girth, { s, F: FF, U: UU, u, fine, rnd: m.who.rnd, old: h.old });
  return { lump: pile.fire(0), joints, s, shape: m.hand, upper: U, fore: F, shoulder: [-S0[0], S0[1] - m.eye[1], m.eye[2] - S0[2]], size: m.hand.L / 190, flesh: skin.flesh, under: skin.under };
}
