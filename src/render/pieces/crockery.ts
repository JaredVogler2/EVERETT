// What is on the table. From across a room a mug is a stub with a dark top and
// nobody can tell. From the chair it has a foot and a lip, an ear with room for
// two fingers, and tea in it. So each of these is made twice, and the one for
// arm's length covers the other by a hair.
import { M, type Kit, type Paint, type V2, type V3 } from '../kit.ts';
import { HALF, TAU, smoother } from './handwork.ts';
import { P } from './palette.ts';
import { dip } from './rise/bits.ts';

export const ENAMEL: Paint = { c: 0xe4e0d3, m: M.paint, vary: 0.015 }, TIN: Paint = { c: 0x9aa19e, m: M.metal, vary: 0.04 }, SILVER: Paint = { c: 0xc4c6c1, m: M.metal, v: 8, vary: 0 };
/** Enameled iron is dipped twice, and the second time only the edge. Anything else is a shade darker where the glaze ran off it. */
const RIM = 0x2b3d54, edged = (p: Paint): Paint => ({ c: p.c === ENAMEL.c ? RIM : dark(p.c, .62), m: M.paint, vary: 0 });
const dark = (c: number, k: number) => Math.round((c >> 16 & 255) * k) << 16 | Math.round((c >> 8 & 255) * k) << 8 | Math.round((c & 255) * k);
/** A round flat thing that lies face up. */
const disc = (k: Kit, r: number, y: number, n: number, x = 0, z = 0) => dip(k).fan(Array.from({ length: n }, (_, i): V3 => [x + Math.cos(i / n * TAU) * r, y, z - Math.sin(i / n * TAU) * r]));

/** The way round an ear, from where it leaves the mug to where it comes back. For a mug of the usual size. */
const EAR: V3[] = [[.0345, .071, 0], [.0475, .0765, 0], [.0600, .0690, 0], [.0628, .0510, 0], [.0545, .0315, 0], [.0350, .0205, 0]];
export function mug(k: Kit, x: number, y: number, z: number, paint: Paint = ENAMEL, r = 0.037, h = 0.088, tea = 0x5a3a22, turn = 0.6) {
  const glaze: Paint = { ...paint, vary: 0 }, inside: Paint = { c: dark(tea, .6), m: M.paint, vary: 0 }, ear = EAR.map(([a, b]): V3 => [a + r - .037, b * h / .088, 0]);
  k.at(x, y, z, turn, k => {
    k.paint(glaze).lathe([[r * .93, .001], [r * .985, h * .985]], 8, 0, 0, 0, { caps: false }); disc(k.paint(inside), r * .97, h * .80, 7); k.paint(glaze).tube([ear[0], ear[2], ear[3], ear[5]], .0026, 3, false);
    k.near(k => {
      k.paint(glaze).lathe([[r * .84, 0], [r * .92, 0], [r * .985, h * .06], [r * 1.02, h * .30], [r * 1.015, h * .80], [r * 1.045, h * .975], [r * 1.02, h], [r * .955, h * .992], [r * .925, h * .93], [r * .92, h * .80]], 20, 0, 0, 0, { caps: false });
      k.tube(smoother(ear, 3), t => .0044 + .0016 * (2 * t - 1) ** 4, 7, false); disc(k.paint(inside), r * .925, h * .815, 20); k.paint(edged(paint)).lathe([[r * 1.047, h * .955], [r * 1.052, h * .978], [r * 1.022, h * 1.005], [r * .95, h * .997], [r * .925, h * .955]], 20, 0, 0, 0, { caps: false });
    });
  });
}
export function dish(k: Kit, x: number, y: number, z: number, r = 0.11, paint: Paint = ENAMEL) {
  const glaze: Paint = { ...paint, vary: 0 }; k.paint(glaze).lathe([[r * .55, .001], [r * .975, .0150], [r * .6, .0050], [.001, .0040]], 12, x, y, z, { caps: false });
  k.near(k => {
    k.paint(glaze).lathe([[r * .52, 0], [r * .57, 0], [r * .61, .0036], [r * .965, .0156], [r * 1.004, .0184], [r * .996, .0204], [r * .95, .0198], [r * .71, .0126], [r * .635, .0078], [r * .55, .0060], [.001, .0056]], 32, x, y, z, { caps: false });
    k.paint(edged(paint)).lathe(paint.c === ENAMEL.c ? [[r * .985, .0166], [r * 1.008, .0184], [r * .998, .0207], [r * .955, .0201]] : [[r * .93, .0195], [r * .915, .0190]], 32, x, y, z, { caps: false });
  });
}
/** Something in a jar, and a lid that has been screwed on by hand. */
export function jar(k: Kit, x: number, y: number, z: number, r: number, h: number, what: Paint, lid: Paint = P.brass) {
  const full: Paint = { ...what, vary: 0 }, cap: Paint = { ...lid, vary: 0 };
  k.paint(full).lathe([[r * .94, .001], [r * .965, h * .74], [r * .72, h * .86]], 8, x, y, z, { caps: false }); k.paint(cap).lathe([[r * .77, h * .865], [r * .77, h * .99], [.001, h * .992]], 8, x, y, z, { caps: false });
  k.near(k => {
    k.paint(full).lathe([[r * .84, 0], [r * .93, .0015], [r * .995, h * .05], [r * 1.0, h * .66], [r * .975, h * .735], [r * .87, h * .80], [r * .765, h * .845], [r * .765, h * .88]], 22, x, y, z, { caps: false });
    // The glass is thick at the foot and empty at the shoulder.
    k.paint({ c: dark(what.c, .55), m: M.paint, vary: 0 }).lathe([[r * .945, .0018], [r * 1.003, h * .052], [r * 1.004, h * .075]], 22, x, y, z, { caps: false });
    k.paint(cap).lathe([[r * .80, h * .862], [r * .835, h * .868], [r * .825, h * .885], [r * .825, h * .968], [r * .80, h * .992], [r * .74, h * .998], [r * .71, h * .985], [.001, h * .988]], 24, x, y, z, { caps: false });
  });
}
export function bottle(k: Kit, x: number, y: number, z: number, paint: Paint, h = 0.26, r = 0.034, cap?: Paint) {
  const glass: Paint = { ...paint, vary: 0 }; k.paint(glass).lathe([[r * .96, .001], [r * .96, h * .56], [r * .35, h * .76], [r * .35, h * .99]], 8, x, y, z); if (cap) k.paint({ ...cap, vary: 0 }).cyl(r * .43, .013, x, y + h, z, 7);
  k.near(k => {
    k.paint(glass).lathe([[r * .86, 0], [r * .97, .0022], [r, .007], [r, h * .54], [r * .975, h * .585], [r * .86, h * .64], [r * .62, h * .705], [r * .45, h * .755], [r * .39, h * .82], [r * .38, h * .925], [r * .46, h * .935], [r * .46, h * .965], [r * .40, h * .975], [r * .39, h], [r * .30, h]], 20, x, y, z, { caps: false });
    if (cap) k.paint({ ...cap, vary: 0 }).lathe([[r * .47, h - .003], [r * .49, h + .001], [r * .48, h + .012], [r * .43, h + .015], [.001, h + .015]], 16, x, y, z, { caps: false });
    k.push().move(x, y, z).turn(.4); k.paint({ c: 0xd9cda9, m: M.paper, vary: 0 }).lathe([[r + .0005, h * .15], [r + .0005, h * .46]], 24, 0, 0, 0, { caps: false, arc: 3.9 }); k.paint({ c: 0x7a3a2c, m: M.paper, vary: 0 }).lathe([[r + .0008, h * .36], [r + .0008, h * .40]], 24, 0, 0, 0, { caps: false, arc: 3.9 }); k.pop();
  });
}
export function tin(k: Kit, x: number, y: number, z: number, r: number, h: number, label: Paint, band = 0.7) {
  const metal: Paint = { ...TIN, vary: 0 }, paper: Paint = { ...label, vary: 0 }; k.paint(metal).cyl(r * .965, h * .985, x, y + .001, z, 9); k.paint(paper).lathe([[r * .972, h * (.5 - band / 2)], [r * .972, h * (.5 + band / 2)]], 9, x, y, z, { caps: false });
  k.near(k => {
    k.paint(metal).lathe([[r * .95, 0], [r * 1.015, .0004], [r * 1.02, .0034], [r * .99, .005], [r * .99, h - .005], [r * 1.02, h - .0034], [r * 1.015, h - .0004], [r * .96, h], [r * .945, h - .0032], [r * .60, h - .0032], [r * .58, h - .0022], [.001, h - .0022]], 24, x, y, z, { caps: false });
    k.paint(paper).lathe([[r * .997, h * (.5 - band / 2)], [r * .997, h * (.5 + band / 2)]], 24, x, y, z, { caps: false }); k.paint({ c: 0xe4d9bb, m: M.paper, vary: 0 }).lathe([[r * 1.001, h * .40], [r * 1.001, h * .62]], 24, x, y, z, { caps: false, arc: 2.4 });
  });
}
export function kettle(k: Kit, x: number, y: number, z: number, paint: Paint = TIN) {
  const body: Paint = { ...paint, vary: 0 }, S = .985; k.paint(body).lathe(([[.085, .001], [.094, .02], [.088, .09], [.05, .135], [.03, .14]] as V2[]).map(([r, h]): V2 => [r * S, h * S]), 11, x, y, z); k.tube([[x + .07, y + .05, z], [x + .12, y + .08, z], [x + .145, y + .13, z]], t => .0175 - t * .008, 6); k.paint(P.black).tube([[x - .079, y + .108, z], [x - .062, y + .196, z], [x + .062, y + .196, z], [x + .079, y + .108, z]], .0026, 3, false);
  k.near(k => k.at(x, y, z, 0, k => {
    k.paint(body).lathe([[.080, 0], [.090, .0025], [.0962, .012], [.0965, .030], [.0925, .070], [.0865, .096], [.0700, .1195], [.0535, .1335], [.0500, .1340]], 28, 0, 0, 0, { caps: false }).lathe([[.0520, .1335], [.0515, .1375], [.0440, .1425], [.0200, .1480], [.001, .1492]], 24, 0, 0, 0, { caps: false });
    k.tube(smoother([[.072, .046, 0], [.100, .058, 0], [.121, .083, 0], [.134, .113, 0], [.150, .134, 0]], 3), t => .0205 - t * .0095, 10, false); k.paint({ ...P.black, vary: 0 }).lathe([[.006, .149], [.005, .155], [.0125, .160], [.0140, .166], [.0100, .1725], [.001, .1745]], 14, 0, 0, 0, { caps: false });
    k.paint({ ...P.steel, vary: 0 }).tube(smoother([[-.079, .108, 0], [-.090, .150, 0], [-.062, .196, 0], [-.030, .207, 0]], 3), .0032, 6, false).tube(smoother([[.079, .108, 0], [.090, .150, 0], [.062, .196, 0], [.030, .207, 0]], 3), .0032, 6, false); k.paint({ ...P.black, vary: 0 }).tube([[-.052, .2005, 0], [-.034, .2065, 0], [0, .2085, 0], [.034, .2065, 0], [.052, .2005, 0]], t => .0085 + .0022 * Math.sin(t * Math.PI), 10);
  }));
}

/** How far along, half how wide there, and how high the middle stands over the edge. */
type Station = readonly [number, number, number, number?];
const forged = (k: Kit, s: readonly Station[], off = 0) => k.skin(s.map(([a, w, c, y = 0]): V3[] => [[off + w, y, a], [off + w * .55, y + c * .8, a], [off, y + c, a], [off - w * .55, y + c * .8, a], [off - w, y, a]]), { closed: false });
const HANDLE: Station[] = [[-.006, .0010, .0012, .0008], [-.003, .0062, .0016], [.006, .0084, .0022], [.020, .0078, .0024], [.050, .0050, .0026], [.080, .0034, .0030, .0012], [.095, .0034, .0032, .0030]];
/** Knife, fork and spoon, lying along +z with the handle nearest. They come from three different sets. */
export function cutlery(k: Kit, what: 'knife' | 'fork' | 'spoon', x: number, y: number, z: number, turn = 0, paint: Paint = SILVER) {
  k.near(k => k.at(x, y, z, turn, k => {
    k.paint(paint);
    if (what === 'knife') { forged(k, [[-.002, .0040, .0030], [.002, .0080, .0052], [.030, .0078, .0058], [.070, .0066, .0056], [.082, .0060, .0050], [.0835, .0046, .0040], [.090, .0050, .0036]]); forged(k, [[.090, .0052, .0014, .0012], [.100, .0086, .0012, .0008], [.160, .0092, .0011, .0004], [.186, .0082, .0010, .0002], [.200, .0052, .0008, .0002], [.206, .0010, .0004, .0002]]); }
    else if (what === 'spoon') {
      // The rim stands a bowl's depth off the table. Carry the last
      // centimetres of the stem up to meet it.
      forged(k, [...HANDLE, [.116, .0036, .0034, .0082], [.122, .0050, .0030, .0086]]);
      const cup = (t: number, u: number, s: number): V3 => { const a = Math.PI * t, w = .0205 * Math.sin(a) ** .72 * (1 - .10 * Math.cos(a)), l = .147 - .0285 * Math.cos(a), q = 1 - u * u; return [u * w, .0092 - s * .0092 * q * Math.sin(a) ** .8 + (s < 1 ? .0006 : 0), l]; };
      for (const s of [1, .96]) k.net(8, 6, (r, c) => { const t = .02 + r / 8 * .96, u = (s < 1 ? 6 - c : c) / 3 - 1, p = cup(t, u, s), n: V3 = [-u * .9 * Math.sin(Math.PI * t), .75, .55 * Math.cos(Math.PI * t) * (1 - u * u)]; const f = s < 1 ? 1 : -1; return { p, n: [n[0] * f, n[1] * f, n[2] * f], u: p[0], v: p[2] }; });
    } else {
      forged(k, [...HANDLE, [.112, .0040, .0030, .0046], [.124, .0100, .0026, .0040], [.134, .0122, .0022, .0032], [.142, .0122, .0020, .0030]]);
      for (let i = 0; i < 4; i++) { const u = (i - 1.5) * .0066, e = u * .92; k.skin(([[.141, .0024, 0], [.165, .0021, .0008], [.183, .0016, .0032], [.191, .0005, .0052]] as const).map(([a, w, up]): V3[] => { const m = u + (e - u) * (a - .141) / .05; return [[m + w, .0030 + up, a], [m + w * .6, .0048 + up, a], [m - w * .6, .0048 + up, a], [m - w, .0030 + up, a]]; }), { closed: false }); }
    }
  }));
}
/** A cloth napkin somebody ironed in three. */
export function napkin(k: Kit, x: number, y: number, z: number, w: number, d: number, paint: Paint, turn = 0, hem = 0xa8624a) {
  k.at(x, y, z, turn, k => { k.paint({ ...paint, vary: 0 }).box(w * .97, .004, d * .97, 0, 0, 0, { bottom: true }); k.near(k => { k.paint({ ...paint, vary: .02 }); for (let i = 0; i < 3; i++) k.soft(w - i * .003, .0022, d - i * .002, i * .0012, i * .0021, 0, .0009); k.paint({ c: hem, m: M.cloth, vary: 0 }); for (const s of [-1, 1]) k.quad([w / 2 * s - .009 * (s > 0 ? 1 : -1) - .002, .00665, d / 2 - .003], [w / 2 * s - .009 * (s > 0 ? 1 : -1) + .002, .00665, d / 2 - .003], [w / 2 * s - .009 * (s > 0 ? 1 : -1) + .002, .00665, -d / 2 + .003], [w / 2 * s - .009 * (s > 0 ? 1 : -1) - .002, .00665, -d / 2 + .003]); }); });
}
/** The post, as it was put down. It gets answered from the bottom. */
export function letters(k: Kit, x: number, y: number, z: number, n: number, turn = 0, to: readonly string[] = []) {
  const W = .224, D = .112, SHEETS = [0xe9e2cf, 0xc9b48a, 0xe3dccb, 0xd9e0dc, 0xe6d9c0];
  k.at(x, y, z, turn, k => {
    k.paint(P.paper).box(W * .94, n * .0052 - .001, D * .94, 0, 0, 0, { bottom: true });
    k.near(k => {
      for (let i = 0; i < n; i++) k.at(k.range(-.007, .007), i * .0052, k.range(-.006, .006), i === n - 1 ? .07 : k.range(-.09, .09), k => {
        const c = SHEETS[i % SHEETS.length], fat = .0050; k.paint({ c, m: M.paper, vary: .03 }).soft(W, fat, D, 0, 0, 0, .0016); if (i < n - 1) return; const up = fat + .0002, ink: Paint = { c: 0x34405a, m: M.paper, vary: 0 }, flat = (x0: number, z0: number, x1: number, z1: number, y_ = up) => k.quad([x0, y_, z1], [x1, y_, z1], [x1, y_, z0], [x0, y_, z0]);
        k.paint({ c: 0x8a4a3c, m: M.paper, vary: 0 }); flat(W * .36, -D * .42, W * .46, -D * .16); k.paint({ c: 0xe6dcc2, m: M.paper, vary: 0 }); flat(W * .372, -D * .40, W * .448, -D * .18, up + .0002);
        if (to.length) { k.push().move(-W * .14, up + .0003, -D * .02).pitch(-HALF).paint(ink); to.forEach((t, j) => k.letters(t, .0088, 0, -j * .0155, 0, { weight: .0011, align: 'left', hand: .10, track: .2 })); k.pop(); }
        else k.paint(ink); if (!to.length) for (const [a, b, q] of [[-.16, .16, .02], [-.16, .21, .13], [-.16, .08, .24]]) for (let s = a; s < b - .01; s += .035) flat(W * s, D * (q + .008 * Math.sin(s * 60)), W * (s + .024), D * (q + .022 + .008 * Math.sin(s * 60)));
        k.push().move(W * .30, up + .0004, -D * .27).pitch(-HALF); k.paint({ c: 0x3a3a40, m: M.paper, vary: 0 }).torus(.0135, .0004, 0, 0, 0, 18, 3); k.pop();
      });
    });
  });
}
