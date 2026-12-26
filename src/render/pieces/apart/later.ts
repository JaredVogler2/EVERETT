// What the river has at the end of thirty-four years, and only on the evenings
// where somebody voted for it. A footbridge, a pair of boats, or a post.
import { Kit, M, type Mesh, type Paint, type V3 } from '../../kit.ts';
import { P } from '../palette.ts';
import { HALF, bar, bulb, card, dip, gabled, hash, lerp, pipe, rod, tint } from '../rise/bits.ts';
import { rowboat } from '../rise/river.ts';
import { stool } from '../rise/things.ts';

type Opt = Record<string, string | number | boolean>;
/** A brass knocker on a piece of oak, worn thin in the middle. Knock face along +z. */
export function knocker(k: Kit, y: number, s = 1, bright = 0) {
  k.at(0, y, 0, 0, k => { k.paint(tint(P.brass, bright ? 0xe0b45a : 0xb98f46)); k.soft(0.075 * s, 0.13 * s, 0.014, 0, -0.065 * s, 0.007, 0.004); for (const h of [-0.05, 0.052]) k.ball(0.007 * s, 0.007 * s, 0.005, 0, h * s, 0.016, 6, 4); k.push().move(0, 0.024 * s, 0.024); k.ball(0.016 * s, 0.013 * s, 0.013 * s, 0, 0, 0, 8, 6); k.pop();
    // The ring hangs, thinnest where the hand goes.
    const R = 0.042 * s; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, b = (i + 1) / 14 * Math.PI * 2, t = (1 + Math.cos(a)) / 2; k.tube([[Math.sin(a) * R, -0.018 * s - (1 - Math.cos(a)) * R, 0.03 + 0.008 * (1 - Math.cos(a)) / 2], [Math.sin(b) * R, -0.018 * s - (1 - Math.cos(b)) * R, 0.03 + 0.008 * (1 - Math.cos(b)) / 2]], (0.0045 + 0.0035 * t) * s, 6, false); } k.ball(0.011 * s, 0.009 * s, 0.009 * s, 0, -0.018 * s - 2 * R, 0.03, 7, 5); });
}
/** The last post on a pier. opt.knockers 0, 1 or 2. The second is at the height of a hip, and shines. */
export function lastPost(opt?: Opt): Mesh {
  const n = Number(opt?.knockers ?? 0), at: V3 = opt?.side === 'east' ? [188.36, 1.9, -0.62] : [-188.62, 1.9, 0.62], k = new Kit(opt?.side === 'east' ? 5301 : 5302);
  k.push().move(...at).turn(opt?.side === 'east' ? HALF : -HALF); k.ground(0, 0.4, 0.6).paint(tint(P.pile, 0x5d4a39, { vary: 0.04 })); k.lathe([[0.125, -2.6], [0.122, 0.98], [0.115, 1.06], [0.06, 1.1], [0.001, 1.105]], 11).noGround(); k.paint(tint(P.steel, 0x6b6257)).lathe([[0.128, 0.9], [0.128, 0.96]], 11, 0, 0, 0, { caps: false });
  // The bit people hold on to.
  k.paint(tint(P.pile, 0x7d654c, { vary: 0.03 })); for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4, r = 0.1235; k.quad([Math.sin(a) * r, 0.62, Math.cos(a) * r], [Math.sin(a + 0.38) * r, 0.62, Math.cos(a + 0.38) * r], [Math.sin(a + 0.38) * r, 0.86, Math.cos(a + 0.38) * r], [Math.sin(a) * r, 0.86, Math.cos(a) * r]); }
  if (n > 0) { k.paint(tint(P.pale, 0x9c7a4d)); k.push().move(0, 0, 0.12); k.soft(0.13, 0.26, 0.03, 0, 1.18 - 0.3, 0.012, 0.008); k.move(0, 0, 0.03); knocker(k, 1.02); if (n > 1) { k.paint(tint(P.pale, 0xb8935c)).soft(0.1, 0.17, 0.02, 0, 0.5, 0, 0.006); k.move(0, 0, 0.012); knocker(k, 0.6, 0.72, 1); } k.pop(); }
  k.anchor(opt?.side === 'east' ? 'rail.post' : 'pier.post', 0, n > 0 ? 0.98 : 0.96, 0.15); k.pop(); k.solid(0.26, 0.26, at[0], at[2], 1.9, 1.2); return k.build();
}
/** One the red of the old ferry, one the yellow of an airplane. Tied short, so that they knock. */
export function callBoats(opt?: Opt): Mesh {
  const k = new Kit(5310), one = opt?.only === true || opt?.only === 'one', parts: Mesh[] = [], put = (m: Mesh, x: number, z: number, ry: number, c: number) => { const s = Math.sin(ry), o = Math.cos(ry); for (let i = 0; i < m.position.length / 3; i++) { const px = m.position[i * 3], pz = m.position[i * 3 + 2]; m.position[i * 3] = x + px * o + pz * s; m.position[i * 3 + 1] += 0.02; m.position[i * 3 + 2] = z - px * s + pz * o; const nx = m.normal[i * 4], nz = m.normal[i * 4 + 2]; m.normal[i * 4] = Math.round(nx * o + nz * s); m.normal[i * 4 + 2] = Math.round(-nx * s + nz * o); const r = m.color[i * 4], g = m.color[i * 4 + 1], b = m.color[i * 4 + 2]; if (g > r * 1.12 && g > b) { const v = g / 0x5f; m.color[i * 4] = Math.min(255, ((c >> 16) & 255) * v); m.color[i * 4 + 1] = Math.min(255, ((c >> 8) & 255) * v); m.color[i * 4 + 2] = Math.min(255, (c & 255) * v); } } m.floors = []; m.marks = {}; m.anchors = {}; m.zones = []; m.solids = []; parts.push(m); };
  put(rowboat({ oars: 'in' }), 191.9, -5.15, 0.05, 0x8a3527); if (!one) put(rowboat({ oars: 'in' }), 191.6, -6.75, -0.07, 0xd09a2c); if (Number(opt?.n ?? 2) > 2) put(rowboat({ oars: 'in' }), 191.75, -8.4, 0.03, 0x3f6f86);
  k.paint(P.rope); k.sag([192.6, 2.12, -4.0], [193.6, 0.55, -5.1], 0.22, 0.011, 8, 4); if (!one) k.sag([192.6, 2.12, -4.0], [193.3, 0.55, -6.7], 0.35, 0.011, 9, 4); if (Number(opt?.n ?? 2) > 2) k.sag([192.6, 2.12, -4.0], [193.4, 0.55, -8.35], 0.5, 0.011, 10, 4); k.paint(P.iron).lathe([[0.09, 0], [0.07, 0.1], [0.1, 0.17], [0.05, 0.22]], 9, 192.6, 1.92, -4.0); k.anchor('landing.boat', 191.9, 0.75, -5.0); return weldAll([k.build(), ...parts]);
}
export function weldAll(ms: Mesh[]): Mesh {
  const v = ms.reduce((s, m) => s + m.position.length / 3, 0), n = ms.reduce((s, m) => s + m.index.length, 0), o: Mesh = { ...ms[0], position: new Float32Array(v * 3), normal: new Int8Array(v * 4), color: new Uint8Array(v * 4), aux: new Uint8Array(v * 4), uv: new Float32Array(v * 2), edge: new Int16Array(v * 4), more: new Uint8Array(v * 4), index: new Uint32Array(n) }; let a = 0, b = 0;
  for (const m of ms) { const c = m.position.length / 3; o.position.set(m.position, a * 3); o.normal.set(m.normal, a * 4); o.color.set(m.color, a * 4); o.aux.set(m.aux, a * 4); o.uv.set(m.uv, a * 2); if (m.edge) o.edge!.set(m.edge, a * 4); if (m.more) o.more!.set(m.more, a * 4); for (let i = 0; i < m.index.length; i++) o.index[b + i] = m.index[i] + a; a += c; b += m.index.length; } return o;
}

// ---- the footbridge
export const SPAN = { y: 8.4, hut: 6, z: 29, end: 20.6, w: 1.5 } as const;
/** Up from the landing, out over the spit, down in the yard. The deck bends once, at the hut, because of the sand. */
const line = (x: number): number => { const t = Math.min(1, Math.abs(x - SPAN.hut) / 215); return lerp(SPAN.z, SPAN.end, t * t * (3 - 2 * t)); };
export function crossingBridge(opt?: Opt): Mesh {
  const k = new Kit(5320), up = opt?.up === true || opt?.up === 'true' || Number(opt?.up ?? 0) > 0.5, Y = SPAN.y, W = SPAN.w, IRON = tint(P.steel, 0x55656a, { vary: 0.03 }), OLD = tint(P.oxbloodIron, 0x7b3a2c), DECK = tint(P.deck, 0x8f7a60), GAP: [number, number] = [-14.5, 1.2];
  const frame = (x: number): { p: V3; ry: number } => { const a = line(x - 0.5), b = line(x + 0.5); return { p: [x, Y, line(x)], ry: Math.atan2(-(b - a), 1) }; }, at = (x: number, f: (k: Kit) => void) => { const { p, ry } = frame(x); k.at(p[0], p[1], p[2], ry, f); };
  const X0 = -224, X1 = 208, BAY = 7.2, n = Math.round((X1 - X0) / BAY); let lamp = 0;
  for (let i = 0; i < n; i++) {
    const a = X0 + (X1 - X0) * i / n, b = X0 + (X1 - X0) * (i + 1) / n, c = (a + b) / 2, L = b - a + 0.02; if (c > GAP[0] && c < GAP[1]) continue;
    at(c, k => {
      // A deck of boards on two lattice girders, light enough to be carried out in pieces.
      const m = Math.abs(c - SPAN.hut) < 60 ? 24 : 9; for (let j = 0; j < m; j++) { k.paint(DECK).box(L / m - 0.02, 0.045, W, -L / 2 + (j + 0.5) * L / m, -0.045, 0, { bottom: false }); }
      k.paint(IRON); for (const s of [-1, 1]) { const z = s * (W / 2 + 0.04); k.beam([-L / 2, -0.1, z], [L / 2, -0.1, z], 0.07, 0.1).beam([-L / 2, 1.08, z], [L / 2, 1.08, z], 0.055, 0.07); for (let j = 0; j < 4; j++) { const u = -L / 2 + j * L / 4, v = u + L / 4; rod(k, [u, j % 2 ? 1.08 : -0.1, z], [v, j % 2 ? -0.1 : 1.08, z], 0.018, 4); rod(k, [u, -0.1, z], [u, 1.08, z], 0.02, 4); } for (const h of [0.42, 0.78]) rod(k, [-L / 2, h, z * 0.985], [L / 2, h, z * 0.985], 0.006, 3); }
      if (i % 3 === 1) { const s = i % 2 ? 1 : -1, z = s * (W / 2 + 0.06); k.paint(IRON); pipe(k, [[0, 1.05, z], [0, 2.35, z], [0, 2.5, z - s * 0.12], [0, 2.46, z - s * 0.32]], 0.022, 5); k.paint(tint(P.riverDark, 0x274046)).lathe([[0.13, 0], [0.05, 0.08], [0.02, 0.1]], 9, 0, 2.36, z - s * 0.34, { caps: false }); bulb(k, 0, 2.35, z - s * 0.34, 0.05); k.light(0, 2.2, 0, { r: 8, p: 0.7, name: 'bridge.lamp' + lamp++ }); }
    });
  }
  // Legs. Each pair stands in the river with its feet apart.
  for (const x of [-216, -190, -152, -112, -72, -34, 40, 78, 118, 158, 190]) { const deep = Math.abs(x) > 205 ? 1.6 : -2.6; at(x, k => { k.paint(IRON); for (const s of [-1, 1]) { k.beam([0, -0.1, s * 0.6], [0, deep - Y, s * 1.7], 0.17); k.paint(P.concrete).cyl(0.42, 1.6, 0, deep - Y, s * 1.7, 10); k.paint(IRON); } for (const h of [0.3, 0.62]) { const y = lerp(-0.1, deep - Y, h), w = lerp(0.6, 1.7, h); rod(k, [0, y, -w], [0, y, w], 0.05, 5); } rod(k, [0, -0.3, -0.62], [0, lerp(-0.1, deep - Y, 0.62), 1.28], 0.028, 4); rod(k, [0, -0.3, 0.62], [0, lerp(-0.1, deep - Y, 0.62), -1.28], 0.028, 4); }); }
  // Stairs down to each bank.
  for (const [x, dir, foot] of [[X1, 1, 2.1], [X0, -1, 2.1]] as const) at(x, k => { const H = Y - foot, N = 34, run = 0.27, r = H / N; for (let j = 0; j < N; j++) { k.paint(DECK).box(run + 0.03, 0.04, W, dir * (j + 0.5) * run, -(j + 1) * r + 0.0, 0); } k.paint(IRON); const e = dir * N * run; for (const s of [-1, 1]) { const z = s * (W / 2 + 0.04); k.beam([0, -0.1, z], [e, -H, z], 0.06, 0.2).beam([0, 1.05, z], [e, -H + 1.05, z], 0.05, 0.06); for (let j = 0; j <= 8; j++) rod(k, [e * j / 8, -H * j / 8, z], [e * j / 8, -H * j / 8 + 1.05, z], 0.018, 4); } for (const q of [0.5]) for (const s of [-1, 1]) k.beam([e * q, -H * q - 0.1, s * 0.7], [e * q, -H - 0.2, s * 0.85], 0.12); });
  // The leaf that lifts, hinged on the hut side, so a mast can come through.
  at(GAP[1], k => { const L = GAP[1] - GAP[0] - 0.1; k.roll(up ? -0.92 : 0); for (let j = 0; j < 48; j++) k.paint(DECK).box(L / 48 - 0.02, 0.045, W, -(j + 0.5) * L / 48, -0.045, 0); k.paint(OLD); for (const s of [-1, 1]) { const z = s * (W / 2 + 0.04); k.beam([0, -0.1, z], [-L, -0.1, z], 0.08, 0.13).beam([0, 1.08, z], [-L, 1.08, z], 0.055, 0.07); for (let j = 0; j <= 8; j++) rod(k, [-L * j / 8, -0.1, z], [-L * j / 8, 1.08, z], 0.02, 4); for (let j = 0; j < 8; j++) rod(k, [-L * j / 8, j % 2 ? 1.08 : -0.1, z], [-L * (j + 1) / 8, j % 2 ? -0.1 : 1.08, z], 0.016, 4); } k.paint(P.lampRed); k.ball(0.07, 0.07, 0.07, -L, 1.2, 0, 8, 6); k.light(-L, 1.3, 0, { c: 0xff5a34, r: 5, p: 0.5, name: 'bridge.red' }); });
  // The mast that does the lifting, and the hut. No bigger than a wardrobe.
  at(SPAN.hut - 3.4, k => { k.paint(IRON); for (const s of [-1, 1]) { k.beam([0, -0.1, s * 0.95], [0.5, 6.4, s * 0.55], 0.12); k.beam([2.4, -0.1, s * 0.95], [0.5, 6.4, s * 0.55], 0.09); } rod(k, [0.5, 6.35, -0.6], [0.5, 6.35, 0.6], 0.09, 8); for (const s of [-1, 1]) { const tip: V3 = up ? [-1.6 - 14.2 * Math.cos(0.92), 1.1 + 14.2 * Math.sin(0.92), s * 0.75] : [-15.4, 1.1, s * 0.75]; k.paint(P.iron); rod(k, [0.5, 6.35, s * 0.6], tip, 0.012, 4); } k.paint(P.concrete).box(1.1, 0.7, 1.2, 3.2, up ? 0.6 : 3.4, 0); });
  at(SPAN.hut, k => { const w = 1.34, h = 2.12, T = 0.05, C = tint(P.cream, 0xd8c79f), R = tint(P.oxblood, 0x62403a), hz = 1.62;
    // Beside the walk rather than on it, with a window each way.
    k.push().move(0, 0, -hz); k.paint(DECK).box(w + 0.3, 0.06, w + 0.5, 0, -0.06, 0.1); k.paint(IRON); for (const x of [-0.6, 0.6]) k.beam([x, -0.12, 0.8], [x, -1.5, 1.0], 0.07).beam([x, -0.12, -0.6], [x, -1.5, 0.9], 0.06);
    const wall = (ry: number, hole: 'window' | 'door') => k.at(0, 0, 0, ry, k => { k.move(0, 0, w / 2); k.openSky(0.7); for (let j = 0; j < 9; j++) { const x0 = -w / 2 + j * w / 9, x1 = x0 + w / 9 - 0.006, m = (x0 + x1) / 2, open = Math.abs(m) < 0.44, y0 = hole === 'door' ? 0 : 0.96, y1 = hole === 'door' ? 1.95 : 1.72; k.paint(hash(j, ry) > 0.8 ? tint(R, 0x8a4532) : R); if (!open) bar(k, x0, x1, 0, h, -T, 0, ''); else { if (y0 > 0) bar(k, x0, x1, 0, y0, -T, 0, ''); bar(k, x0, x1, y1, h, -T, 0, ''); } } k.paint(C); if (hole === 'window') { bar(k, -0.5, 0.5, 0.92, 0.97, -0.08, 0.03, ''); bar(k, -0.5, 0.5, 1.71, 1.76, -0.06, 0.02, ''); for (const x of [-0.48, -0.015, 0.45]) bar(k, x, x + 0.03, 0.96, 1.72, -0.04, 0.0, ''); } else for (const x of [-0.5, 0.45]) bar(k, x, x + 0.05, 0, 1.98, -0.06, 0.02, ''); });
    wall(0, 'door'); wall(HALF, 'window'); wall(-HALF, 'window'); wall(Math.PI, 'window'); k.openSky(1); k.push().move(0, h, 0); gabled(k, tint(P.shingle, 0x55504a), -w / 2, w / 2, -w / 2, w / 2, 0, 0.62, 'z', { over: 0.16, rake: 0.16, barge: C }); k.pop();
    // A stool, a lamp, a lever, a cord, and a calendar nobody has needed.
    k.at(0.2, 0, -0.28, 0.3, k => stool(k, P.timber, 0.52, 0.17, { c: 0x4d6a6c, m: M.cloth })); k.paint(P.iron).beam([-0.45, 0, -0.42], [-0.38, 0.95, -0.36], 0.035); k.paint(P.brass).ball(0.035, 0.035, 0.035, -0.375, 0.98, -0.355, 8, 6); k.paint(P.iron); rod(k, [0, h + 0.18, 0], [0, 1.98, 0], 0.005, 4); k.paint(tint(P.brass, 0xc99a45)).lathe([[0.02, 0], [0.09, 0.05], [0.1, 0.08], [0.03, 0.12]], 10, 0, 1.86, 0, { caps: false }); bulb(k, 0, 1.87, 0, 0.04); k.light(0, 1.72, 0, { r: 5, p: 1, name: 'bridge.hutLamp' }); k.paint(P.paper); card(k.push().move(0, 0, -w / 2 + 0.012), 0.24, 1.78, 0.44, 2.02).pop();
    k.paint(P.rope); k.tube([[0.44, h + 0.02, 0.38], [0.44, 1.7, 0.39], [0.45, 1.52, 0.4]], 0.0085, 5); k.paint(P.vermilion).lathe([[0.012, 0], [0.026, 0.02], [0.028, 0.08], [0.018, 0.13], [0.012, 0.15]], 9, 0.45, 1.36, 0.4);
    // The Soonest’s own bell, on the ridge.
    k.push().move(0, h + 0.62, w / 2 + 0.02); k.paint(P.iron); pipe(k, [[-0.2, -0.05, 0], [-0.2, 0.38, 0], [0, 0.5, 0], [0.2, 0.38, 0], [0.2, -0.05, 0]], 0.02, 5); k.paint(P.brass).lathe([[0.15, 0], [0.14, 0.03], [0.1, 0.1], [0.085, 0.2], [0.05, 0.255], [0.001, 0.265]], 16, 0, 0.18, 0); k.ball(0.028, 0.028, 0.028, 0, 0.17, 0, 7, 5); k.anchor('bridge.bell', 0, 0.3, 0); k.pop();
    k.mark('bridge.hut', 0.12, 0, 0.12, -HALF + 0.5); k.anchor('bridge.cord', 0.45, 1.42, 0.4); k.zone('bridge.hut', w, h, w, 0, 0, 0, 0.35, 'wood'); k.floor(w + 0.2, w + 0.4, 0, 0, 0.1); k.pop();
  });
  for (let x = X0; x < X1 - 1; x += 18) { const m = Math.min(x + 9, X1 - 9); if (m > GAP[0] - 9 && m < GAP[1] + 9) continue; const f = frame(m); k.at(f.p[0], 0, f.p[2], f.ry, k => k.floor(18.2, W, 0, Y, 0)); } const g = frame(SPAN.hut + 4); k.at(g.p[0], 0, g.p[2], g.ry, k => k.floor(9.6, W, 0, Y, 0)); { const f = frame(-20); k.at(f.p[0], 0, f.p[2], f.ry, k => k.floor(11, W, 0, Y, 0)); }
  for (const [x, dir] of [[X1, 1], [X0, -1]] as const) { const f = frame(x); k.at(f.p[0] + dir * 4.6, 0, f.p[2], f.ry, k => dir > 0 ? k.floor(9.2, W, 0, Y, 0, 2.1) : k.floor(9.2, W, 0, 2.1, 0, Y)); }
  const west = frame(-19.5); k.mark('bridge.west', west.p[0], Y, west.p[2], HALF + west.ry); const c0 = frame(16); k.mark('bridge.east', c0.p[0], Y, c0.p[2], -HALF); k.anchor('bridge.water', -7, 0.5, SPAN.z - 6); dip(k);
  return k.build();
}
