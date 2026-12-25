// Things drawn by the people of Bellwether. Everything is laid flat in local
// XY, facing +Z, in millimetres. Whoever calls bends the paper afterwards.
import { S } from './stuff.ts';
import { Shop, TAU, arc, area2, blend, circle, clamp, curve, ease, inset, mix, oblong, oval, shift, type Paint, type V2 } from './shop.ts';

/** The station bus, side on, nose to the right. `w` long, wheels on y. */
export function bus(k: Shop, x: number, y: number, w: number, o: { body: Paint; glass: Paint; tyre?: Paint; trim?: Paint; faces?: number[]; z?: number; wheels?: boolean } ) {
  const s = w / 100, z = o.z ?? 0.12, at = (p: V2[]) => p.map(([u, v]): V2 => [x + u * s, y + v * s]), tyre = o.tyre ?? S.ink;
  k.paint(o.body).fill(at([[-50, 10], [47, 10], [50, 13], [49.4, 25], [45, 42], [41, 46], [-46, 46], [-50, 42]]), z);
  if (o.trim) k.paint(o.trim).fill(at([[-50, 19], [49.6, 19], [49.4, 23], [-50, 23]]), z + 0.05);
  k.paint(o.glass); for (let i = 0; i < 4; i++) k.fill(at(oblong(15, 13.5, 2.4, 1, -39 + i * 17.4, 34)), z + 0.08); k.fill(at([[30, 27.5], [47.4, 27.5], [43.6, 41], [30, 41]]), z + 0.08);
  o.faces?.forEach((c, i) => { if (c) { const u = -39 + (i % 4) * 17.4; k.paint({ ...o.body, c }).fill(at(circle(4.4, 9, u, 31.6)), z + 0.13); k.paint({ ...o.body, c: blend(c, 0x201712, 0.8) }).fill(at(arc(4.8, 0.2, Math.PI - 0.2, 6, u, 32)), z + 0.16); } });
  if (o.wheels !== false) for (const u of [-30, 31]) k.paint(tyre).fill(at(circle(10, 14, u, 10)), z + 0.12).paint(o.glass).fill(at(circle(4, 9, u, 10)), z + 0.17);
  return k;
}

/** A pencil hero in a hundred-unit box. `w` is the width of the lead. */
type Draw = (k: Shop, at: (p: V2[]) => V2[], line: (p: V2[], w?: number, closed?: boolean) => void) => void;
export function sketch(k: Shop, x: number, y: number, size: number, lead: number, draw: Draw) {
  const s = size / 100, at = (p: V2[]) => p.map(([u, v]): V2 => [x + u * s, y + v * s]);
  draw(k, at, (p, w = 1, closed = false) => { k.ink(at(p), lead * w, { soft: 0.42, closed, step: 40 }); });
}
/** What he was going to be. One leg, very sure of itself. */
export const flamingo: Draw = (_k, _at, line) => {
  line(curve([[30, 57], [38, 66], [52, 66], [61, 58], [55, 49], [41, 47], [31, 52]], 3, true), 1.1); line(curve([[31, 57], [22, 61], [25, 54], [18, 53]], 2), 0.9);
  line(curve([[58, 62], [70, 68], [71, 78], [60, 84], [58, 93], [67, 98], [76, 95], [77, 90]], 3), 1.3); line(curve([[56, 55], [75, 65], [76, 80], [65, 86], [64, 92], [70, 92]], 3), 1); line([[77, 95], [86, 91], [87, 83], [83, 85], [81, 89], [76, 90]], 1.1); line(circle(1.1, 6, 71, 95), 1, true);
  line([[45, 47], [45.6, 28], [45, 7]], 1.2); line(circle(2.6, 7, 45.4, 28), 1, true); line([[37, 6], [45, 7], [55, 5.4]], 1.1); line([[50, 47.4], [60, 34], [47.6, 30]], 1); line(circle(2.2, 7, 60, 34), 0.9, true);
  line([[40, 57], [48, 55], [54, 58]], 0.7); line([[37, 61], [44, 60]], 0.6);
};
/** What happened. */
export const oops: Draw = (_k, _at, line) => {
  line(curve([[24, 30], [31, 40], [45, 43], [56, 36], [53, 25], [40, 20], [28, 23]], 3, true), 1.1); line(curve([[25, 32], [15, 41], [19, 32], [10, 34]], 2), 0.9);
  line(curve([[55, 37], [68, 45], [79, 39], [82, 26], [88, 18], [90, 9]], 3), 1.3); line(curve([[55, 29], [67, 35], [73, 32], [74, 20], [79, 11], [84, 8]], 3), 1); line([[90, 9], [84, 5], [75, 6], [76, 9], [84, 9]], 1); line([[83, 15], [86, 12]], 0.8); line([[86, 15], [83, 12]], 0.8);
  line([[38, 21], [28, 13], [44, 10], [26, 5]], 1.2); line(circle(2.6, 7, 28, 13), 1, true); line(circle(2.6, 7, 44, 10), 1, true); line([[20, 7], [26, 5], [28, 1]], 1); line([[47, 22], [58, 12], [68, 22]], 1); line(circle(2.6, 7, 58, 12), 1, true);
  for (const [a, b] of [[[40, 53], [41, 62]], [[53, 50], [59, 58]], [[27, 49], [22, 57]]] as [V2, V2][]) line([a, b], 0.9);
};
/** The knee, taken out and looked at. */
export const knee = (red: Paint): Draw => (k, at, line) => {
  line([[20, 93], [38, 63]], 1.1); line([[36, 98], [51, 70]], 1.1); line([[42, 40], [31, 4]], 1.1); line([[57, 39], [47, 2]], 1.1);
  line(circle(16.5, 18, 48, 53), 1.4, true); line(Array.from({ length: 6 }, (_, i): V2 => [48 + 7 * Math.cos(i * TAU / 6), 53 + 7 * Math.sin(i * TAU / 6)]), 1, true); line([[43.6, 50.6], [52.6, 55.6]], 1);
  line(arc(27, 2.5, 3.85, 7, 48, 53), 0.9); line([[31.4, 33], [27.6, 35.6], [27.4, 40.6]], 0.9);                                                    // which way it kept going
  line([[8, 68], [21, 45]], 1.2); line([[7, 47], [23, 66]], 1.2);
  line([[72, 53], [98, 53]], 0.8); line([[79, 57], [72, 53], [79, 49]], 0.8); line([[84, 60], [98, 60], [98, 46], [84, 46]], 0.9, true); line([[88, 60], [88, 46]], 0.6); line([[92.5, 60], [92.5, 46]], 0.6);
  k.paint(red).ink(at(curve([[28, 60], [36, 76], [56, 78], [70, 64], [68, 42], [53, 31], [34, 34], [26, 50], [30, 68], [44, 80]], 3)), 0.85, { soft: 0.4, z: 0.16 });
};
/** How he goes. The marks underneath are how it sounds. */
export const pecking = (red: Paint): Draw => (k, at, line) => {
  line(curve([[12, 50], [22, 60], [38, 64], [49, 59], [48, 49], [34, 45], [20, 46]], 3, true), 1.1); line([[13, 51], [5, 45], [15, 47]], 0.9);
  line(curve([[47, 60], [59, 58], [66, 64], [76, 66], [83, 59]], 3), 1.3); line(curve([[48, 52], [59, 50], [67, 57], [74, 57], [77, 53]], 3), 1); line([[83, 59], [80, 51], [75, 21], [77, 53]], 1.1); line(circle(1.2, 6, 79, 59), 1.1, true); line(curve([[76, 66], [73, 73], [66, 76]], 2), 0.9); line(curve([[74, 65], [69, 70], [63, 70]], 2), 0.8);
  line([[33, 45], [25, 33], [32, 21]], 1.2); line([[41, 46], [34, 33], [41, 21]], 1.2); line([[27, 20.6], [32, 21], [41, 20]], 1); line([[36, 20.6], [41, 21], [50, 20]], 1); line([[4, 19.4], [96, 19.8]], 0.7);
  k.paint(red).fill(at(circle(3.8, 10, 25, 33)), 0.1).fill(at(circle(3.8, 10, 34, 33)), 0.1); k.paint(S.pencil); line(circle(4, 9, 25, 33), 0.8, true); line(circle(4, 9, 34, 33), 0.8, true);
  const t = [0, 0.34, 1.76]; t.forEach((q, i) => line([[14 + q * 34, 12 - (i === 2 ? 0 : 1)], [14 + q * 34, i === 2 ? 1 : 6]], i === 2 ? 2.2 : 1.3));
};
/** Two long legs, a long neck, a longer bill. A child's version or a tired man's. */
export const wader: Draw = (_k, _at, line) => {
  line(curve([[14, 48], [28, 58], [46, 58], [54, 50], [42, 42], [26, 43]], 3, true), 1.1); line(curve([[52, 54], [63, 62], [56, 74], [54, 86], [64, 92], [72, 88]], 3), 1.2); line([[70, 91], [98, 78], [70, 86]], 1); line(circle(1, 6, 64, 88), 1, true); line(curve([[60, 92], [50, 92], [43, 86]], 2), 0.8);
  line([[34, 42], [28, 24], [34, 5], [43, 4]], 1.1); line([[42, 42], [37, 24], [43, 5], [52, 4]], 1.1); line(circle(2.6, 7, 28, 24), 1, true); line(circle(2.6, 7, 37, 24), 1, true);
};

// ---- hands, as an office copier sees them ------------------------------------------

export interface Finger { path: V2[]; w: number; touch?: number; ring?: boolean; plaster?: boolean }
export interface Pose { palm: V2[]; mounts: [number, number, number, number][]; fingers: Finger[]; lines?: V2[][] }
/** Flat on the glass, fingers up. A hand 190 long. */
export const FLAT: Pose = {
  palm: curve([[-35, -44], [-44, -14], [-41, 26], [-36, 48], [-10, 54], [16, 51], [37, 41], [43, 14], [39, -20], [30, -50], [0, -57]], 2, true),
  mounts: [[-26, -16, 21, 1], [29, -14, 18, 0.95], [-24, 40, 15, 0.9], [-4, 43, 14, 0.95], [16, 41, 13, 0.9], [32, 31, 12, 0.8], [2, -46, 22, 0.7]],
  fingers: [{ path: [[-26, 46], [-31, 82], [-37, 118]], w: 9.4 }, { path: [[-7, 50], [-8, 92], [-11, 132]], w: 9.8 }, { path: [[13, 47], [16, 86], [18, 123]], w: 9.3 }, { path: [[31, 36], [39, 66], [45, 96]], w: 7.9 }, { path: [[-32, -26], [-56, 2], [-74, 20], [-86, 44]], w: 11.4 }],
  lines: [curve([[42, 28], [18, 27], [-6, 32], [-22, 44]], 4), curve([[-42, 24], [-18, 18], [10, 4], [30, -10]], 4), curve([[-38, 26], [-14, 12], [-4, -16], [-10, -46]], 4)],
};
/** A fist with one long finger out in front. Turn it on its side and it has a bill. */
export const BILL: Pose = {
  palm: curve([[-46, -22], [-50, 6], [-36, 28], [-8, 34], [18, 26], [26, 6], [18, -20], [-6, -34], [-32, -34]], 2, true),
  mounts: [[-26, -10, 22, 0.9], [2, 14, 15, 1], [12, -8, 13, 0.9], [-10, -20, 14, 0.7]],
  fingers: [{ path: [[14, 14], [50, 14], [90, 6]], w: 9.4 }, { path: [[-10, -22], [18, -16], [34, -4]], w: 9.6, touch: 0.8 }, { path: [[-40, 14], [-20, 36], [6, 38], [22, 30]], w: 11, touch: 0.9 }],
};
/** Two fingers walking and the rest tucked up out of the way. Comes down from the top of the page. */
export const WALK: Pose = {
  palm: curve([[-30, 58], [-36, 24], [-32, -8], [-14, -22], [12, -22], [30, -6], [33, 26], [27, 58]], 2, true),
  mounts: [[-14, 4, 18, 0.9], [14, 4, 18, 0.95], [0, 42, 22, 0.55]],
  fingers: [{ path: [[26, 8], [16, -14], [2, -10]], w: 9, touch: 0.8 }, { path: [[-13, -12], [-34, -46], [-22, -84]], w: 9.8 }, { path: [[7, -14], [16, -54], [42, -82]], w: 10 }, { path: [[-31, 32], [-40, 8], [-30, -10]], w: 9.6, touch: 0.7 }],
};
const DARK = 0x25221f, LIGHT = 0xe9e3d3;
/** Press one down and push the green button. */
export function copied(k: Shop, pose: Pose, o: { z?: number; seg?: number; dark?: number; light?: number } = {}) {
  const z = o.z ?? 0.1, dark = o.dark ?? DARK, light = o.light ?? LIGHT, was = S.toner, tone = (b: number) => blend(dark, light, clamp(b));
  const bright = (x: number, y: number) => pose.mounts.reduce((b, [u, v, r, q]) => Math.max(b, q * Math.exp(-((x - u) ** 2 + (y - v) ** 2) / (r * r) * 0.9)), 0.3);
  const palm = area2(pose.palm) < 0 ? [...pose.palm].reverse() : pose.palm, n = palm.length, c: V2 = [palm.reduce((s, p) => s + p[0], 0) / n, palm.reduce((s, p) => s + p[1], 0) / n], steps = [1, 0.9, 0.72, 0.5, 0.26, 0];
  const pts: V2[] = [], f: number[] = []; for (const t of steps) for (const p of palm) pts.push([mix(c[0], p[0], t), mix(c[1], p[1], t)]);
  for (let r = 0; r + 1 < steps.length; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; f.push(a, b, b + n, a, b + n, a + n); }
  k.paint(was).patch(pts.map(([x, y]) => [x, y, z]), pts, f, { tint: (p, _u, _v, i) => tone(bright(p[0], p[1]) * [0.08, 0.62, 0.92, 1, 1, 1][Math.floor(i / n)]) });
  pose.fingers.forEach((q, j) => {
    const p = curve(q.path, 5), m = p.length, touch = q.touch ?? 1, across = [-1, -0.62, 0, 0.62, 1], shade = [0.06, 0.72, 1, 0.72, 0.06], P: V2[] = [], tint: number[] = [], F: number[] = [], len: number[] = [0];
    for (let i = 1; i < m; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const L = len[m - 1], row = (d: number, w: number, b: number) => { let i = 1; while (i < m - 1 && len[i] < d) i++; const t = (d - len[i - 1]) / (len[i] - len[i - 1]), x = mix(p[i - 1][0], p[i][0], t), y = mix(p[i - 1][1], p[i][1], t), dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dy); across.forEach((s, e) => { P.push([x - dy / l * s * w, y + dx / l * s * w]); tint.push(tone(shade[e] * b)); }); };
    // Pads bright, joints dim, and a round end.
    for (let i = 0; i <= 8; i++) { const t = i / 8, pad = 0.52 + 0.48 * Math.max(Math.exp(-(((t - 0.97) / 0.2) ** 2)), Math.exp(-(((t - 0.55) / 0.13) ** 2)) * 0.8, Math.exp(-(((t - 0.18) / 0.15) ** 2)) * 0.7); row((L - q.w) * t, q.w * (1 - 0.1 * t), pad * touch); }
    for (const a of [0.45, 0.9, 1.25, 1.5]) row(L - q.w + q.w * Math.sin(a), q.w * 0.9 * Math.cos(a), touch * (1 - a * 0.42));
    const rows = P.length / 5; for (let r = 0; r + 1 < rows; r++) for (let e = 0; e < 4; e++) { const a = r * 5 + e; F.push(a, a + 6, a + 1, a, a + 5, a + 6); }
    const zz = z + 0.05 + j * 0.02; k.paint(was).patch(P.map(([x, y]) => [x, y, zz]), P, F, { tint: (_p, _u, _v, i) => tint[i] });
    const at = (t: number, s: number): V2 => { const r = t * 8, i = Math.min(7, Math.floor(r)), g = r - i, A = P[i * 5 + 2], B = P[(i + 1) * 5 + 2], C = P[i * 5]; return [mix(A[0], B[0], g) + (C[0] - A[0]) * -s, mix(A[1], B[1], g) + (C[1] - A[1]) * -s]; };
    k.paint({ ...was, c: tone(0.18) }); for (const t of [0.36, 0.4, 0.76]) k.ink([at(t, -0.7), at(t - 0.012, 0), at(t, 0.7)], 0.55, { z: zz + 0.06, soft: 0.5 });
    if (q.ring) { k.paint({ ...was, c: LIGHT }).ink([at(0.2, -0.98), at(0.185, 0), at(0.2, 0.98)], 3.6, { z: zz + 0.08 }); k.paint({ ...was, c: tone(0.3) }).ink([at(0.235, -0.95), at(0.22, 0), at(0.235, 0.95)], 0.6, { z: zz + 0.1 }); }
    if (q.plaster) { k.paint({ ...was, c: 0xb9b3a4 }).ink([at(0.84, -1), at(0.83, 0), at(0.84, 1)], 11, { z: zz + 0.08 }); k.paint({ ...was, c: 0x8d887b }); for (let i = 0; i < 6; i++) k.fill(circle(0.6, 5, ...at(0.8 + (i % 3) * 0.035, i < 3 ? -0.5 : 0.5)), zz + 0.1); }
  });
  k.paint({ ...was, c: tone(0.12) }); for (const l of pose.lines ?? []) k.ink(l, 0.9, { z: z + 0.045, soft: 0.45 });
  return k;
}
/** The black that comes out round the edges when nobody shuts the lid. */
export function toner(k: Shop, w: number, h: number, x = 0, y = 0, z = 0.05) {
  const n = 7; for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n; k.paint({ ...S.toner, c: blend(0x1d1d1e, 0x2a2a2b, k.rand()) }); k.fill([[x + a, y - h / 2], [x + a + w / n + 0.02, y - h / 2], [x + a + w / n + 0.02, y + h / 2], [x + a, y + h / 2]], z); }
  k.paint({ ...S.toner, c: 0x8d887d }); for (let i = 0; i < 9; i++) k.fill(circle(0.3 + k.rand() * 0.5, 4, x + (k.rand() - 0.5) * w * 0.96, y + (k.rand() - 0.5) * h * 0.96), z + 0.02);
  k.paint({ ...S.toner, c: 0x6f6a61 }).ink([[x + w * 0.31, y - h / 2], [x + w * 0.312, y + h / 2]], 0.5, { z: z + 0.02, step: 99 });
}
/** Ridges of a thumb, in whatever was on it. */
export function thumb(k: Shop, x: number, y: number, s: number, a: number, p: Paint, z = 0.13) {
  k.push().move(x, y, 0).roll(a).size(s); k.paint({ ...p, c: blend(p.c, S.page.c, 0.55) }).fill(oval(6.6, 9.4, 12), z / s);
  k.paint(p); for (let i = 0; i < 6; i++) { const r = 1.1 + i * 1.05, gap = 0.5 + k.rand() * 0.9, from = -Math.PI / 2 + gap + (i % 2 ? 0.5 : 0); k.ink(Array.from({ length: 9 }, (_, j): V2 => { const t = from + (TAU - gap * 1.6) * j / 8; return [r * Math.cos(t), r * 1.42 * Math.sin(t) + 0.5]; }), 0.42, { z: z / s + 0.02, soft: 0.5 }); }
  k.pop();
}
/** Pencil strokes in fives. Returns the height used. */
export function fives(k: Shop, count: number, x: number, y: number, w: number, h: number, lead = 0.55, per = 5): number {
  const gx = w / per, gy = h * 1.55;
  for (let i = 0; i < count; i++) {
    const g = Math.floor(i / 5), n = i % 5, u = x + (g % per) * gx, v = y - Math.floor(g / per) * gy, t = gx * 0.17, j = () => (k.rand() - 0.5) * t * 0.55;
    if (n < 4) k.ink([[u + n * t + j(), v + h + j() * 1.4], [u + n * t + j(), v + j()]], lead, { soft: 0.3 }); else k.ink([[u - t * 0.8 + j(), v + h * 0.2 + j()], [u + t * 3.8 + j(), v + h * 0.84 + j()]], lead * 1.05, { soft: 0.3, z: 0.15 });
  }
  return Math.ceil(count / 5 / per) * gy;
}
/** A mug stood here. */
export function mugRing(k: Shop, x: number, y: number, r: number, z = 0.07) { k.paint({ ...S.stain, c: 0xcdb489 }); k.ink(arc(r, 0.4, 5.6, 16, x, y), 1.1, { z, soft: 0.6 }); k.ink(arc(r - 1.6, 1.1, 3.9, 9, x, y), 0.5, { z, soft: 0.6 }); }
export { ease, inset, shift };
/** Masking tape stuck round a rod that runs along X, and to itself, and written on. */
export function flag(k: Shop, name: string, w: number, h: number, r: number): Shop {
  const T: Paint = { ...S.page, c: 0xdcc58e }; k.paint(T).turned([-w / 2, 0, 0], [w / 2, 0, 0], [[0, r], [0.1, r + 0.5], [w - 0.1, r + 0.5], [w, r]], 10).fine(9).plate([[-w / 2, r * 0.4], [w / 2, r * 0.4], [w / 2 + 0.4, r + h * 0.95], [w * 0.1, r + h], [-w / 2 + 0.8, r + h * 0.97]], 0.6, { lift: p => [p[0], p[1], p[2] + 0.0022 * (p[1] - r) ** 2] }).fine(0);
  if (name) { const t = Math.min(h * 0.56, w * 0.84 / (name.length * 0.86)); for (const s of [0, 1]) k.push().turn(s * Math.PI).pitch((s ? -1 : 1) * 0.02).paint(S.ink).text(name, t, 0, r + h * 0.5 - t / 2, { weight: t * 0.15, hand: 0.1, track: 0.3, z: s ? 0.55 : 0.0022 * (h * 0.62) ** 2 + 0.75 }).pop(); } return k;
}
