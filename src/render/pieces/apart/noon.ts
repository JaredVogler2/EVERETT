// Two mornings with something in the wrong place: a yellow airplane on the
// soft end of a sandbar, and a truck across the only road there is. And a
// thousand pounds, most of which is in the right place all along.
import { plates } from '../../../core/afternoons/lift.ts';
import { LAND } from '../../../core/places.ts';
import { Kit, M, weld, type Mesh, type Paint, type V2, type V3 } from '../../kit.ts';
import { FERRY } from '../ferry.ts';
import { bus } from '../landing/bus.ts';
import { P } from '../palette.ts';
import { hash, lerp, tint } from '../rise/bits.ts';
import { stand } from '../yard/craft.ts';
import { floatplane } from '../yard/plane.ts';

type Opt = Record<string, string | number | boolean>;
const HALF = Math.PI / 2, TAU = Math.PI * 2, num = (o: Opt | undefined, k: string, d = 0): number => o?.[k] === undefined ? d : Number(o[k]);
/** A finished thing, tipped over about its own keel and then about its own beam, before anybody stands it anywhere. */
function tip(m: Mesh, roll: number, pitch: number, about = 0): Mesh {
  const c = Math.cos(roll), s = Math.sin(roll), C = Math.cos(pitch), Q = Math.sin(pitch), go = ([x, y, z]: V3): V3 => { const b = y * c - z * s, d = y * s + z * c, a = x - about; return [a * C - b * Q + about, a * Q + b * C, d]; };
  for (let i = 0; i < m.position.length; i += 3) m.position.set(go([m.position[i], m.position[i + 1], m.position[i + 2]]), i);
  for (let i = 0; i < m.normal.length; i += 4) { const x = m.normal[i], y = m.normal[i + 1], z = m.normal[i + 2], b = y * c - z * s, d = y * s + z * c; m.normal[i] = Math.round(x * C - b * Q); m.normal[i + 1] = Math.round(x * Q + b * C); m.normal[i + 2] = Math.round(d); }
  m.anchors = Object.fromEntries(Object.entries(m.anchors).map(([k, v]) => [k, go(v)])); m.marks = Object.fromEntries(Object.entries(m.marks).map(([k, v]) => [k, { ...v, at: go(v.at) }])); for (const l of m.lights) l.at = go(l.at); return m;
}
const none = (): Mesh => new Kit(5600).build();

// ---- the sandbar, ten years on
const S = LAND.spit, mid = (v: number) => S.x + 1.1 * Math.sin(v * 4.2) - .9 * v, wide = (v: number) => 8.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, .05 + v * .9))) ** .55 * (1 + .1 * Math.sin(v * 9));
/** How high the sand is there, dry. The same sums the sand was made with. */
const sand = (x: number, z: number): number => { const v = Math.min(1, Math.max(0, (z - 11) / 38)), u = (x - mid(v)) / wide(v); return .44 - .66 * Math.abs(u) ** 1.9 - .48 * (v - .5) ** 2; };
/** Where she comes to rest first, and how far one length of winding brings her. */
const LAY = 15.1, BAY = .92, BOW = 3.45, BAYS = 10, WOOD: Paint = { c: 0xa58a62, m: M.wood, vary: .1 }, MUD: Paint = { c: 0x51473a, m: M.ground, vary: .05 }, LINE: Paint = { c: 0xb7a274, m: M.rope, vary: .05 };
/** Somewhere for people to stand in her wheelhouse so that whoever's steering can see their faces, and somewhere for her to sit and look at who's on the bench. Nothing to look at: it's only floor. */
function aboard(): Mesh {
  const k = new Kit(5612), y = FERRY.roof + .08, [x, , z] = FERRY.eye; for (const [n, a, c] of [['radio', 3.25, .9], ['left', 1.48, .9], ['right', 1.98, -1.2], ['back', -.35, -1.1]] as const) k.mark('ferry.' + n + 'Side2', a, y, c, Math.atan2(x - a, z - c));
  const R = FERRY.roof + .07, [px, pz] = [-.52, .05], S = FERRY.bench, to = (a: number, c: number) => Math.atan2(px - a, pz - c); k.mark('ferry.perch', px, R, pz, -2.4, 'sit', .52);
  for (const [n, a, c] of [['along', -3.5, -.45], ['far', -5.6, -2.05]] as const) k.mark('ferry.' + n, a, R, c, to(a, c));
  k.mark('ferry.top', -.55, R, -1.3, to(-.55, -1.3)).mark('ferry.fare', 2.62, y, -1.0, Math.PI / 2).mark('ferry.bitt', -7.6, 1.62, -1.02, -2.25).anchor('ferry.lamp', -3.05, R, .1).anchor('ferry.place3', S[2], R + .95, -2.28).anchor('ferry.place6', S[5], R + .95, -2.28).mark('ferry.book', S[5], R + .445, -2.24, .2, 'sit', -.445).mark('ferry.plaque', FERRY.wheel.x0 + .05, FERRY.roof + 2.045, -.32, Math.PI / 2, 'sit', -1.965); return k.build();
}
/** `gone` in lengths wound, `water` in hundredths of the way up to her engine, `planks` down in front of her, `bogged`, and whether the `sign` is still up. */
export function aground(o?: Opt): Mesh {
  if (o?.here === 'aboard') return aboard();
  if (!num(o, 'here')) return none();
  const gone = num(o, 'gone'), water = num(o, 'water') / 100, down = num(o, 'planks'), home = gone >= BAYS, sunk = !home && (gone === 0 && !num(o, 'dry') || !!num(o, 'bogged')), z0 = LAY + gone * BAY, k = new Kit(5601); k.openSky(1);
  // The soft part. It looks like the hard part, only it shines.
  const blob = (cx: number, cz: number, a: number, b: number, p: Paint, lift: number, seed: number) => { const n = 20, ring = (q: number): V3[] => Array.from({ length: n }, (_, i): V3 => { const t = -i / n * TAU, e = q * (.82 + .32 * hash(i, seed)), x = cx + Math.cos(t) * a * e, z = cz + Math.sin(t) * b * e; return [x, sand(x, z) + lift * (q > .9 ? .4 : 1), z]; }); k.paint(p).skin([ring(1), ring(.62), ring(.28)], { closed: true }); k.fan(ring(.28), true); };
  blob(6, 16.2, 3.5, 5.6, MUD, .014, 1); blob(6.4, 15.4, 2.2, 3.6, { c: 0x3c4440, m: M.glass, vary: .02 }, .026, 2);
  for (const e of [-1, 1]) if (gone) { const x = 6 + e * .93, q = (z: number, s: number, h: number): V3 => [x + s * (.2 + .05 * Math.sin(z * 3)), sand(x, z) + h, z]; for (let z = LAY - 2.6; z < z0 - 1; z += .5) k.paint({ ...MUD, c: 0x3d352b }).quad(q(z, 1, .03), q(z, -1, .03), q(z + .5, -1, .03), q(z + .5, 1, .03)); }
  if (sunk) for (let i = 0; i < 9; i++) { const a = i * .7 + .3, x = 6.95 + Math.cos(a) * (.5 + .2 * hash(i, 4)), z = z0 + .4 + Math.sin(a) * 2.6; k.paint(MUD).ball(.16 + .1 * hash(i, 5), .09, .2, x, sand(x, z) + .02, z, 7, 4); }
  // Planks: laid across in front of her, one length to a plank, with the others in a heap by Harlan.
  const plank = (x: number, y: number, z: number, a: number, i: number) => { k.at(x, y, z, a, k => { k.paint({ ...WOOD, c: [0xa58a62, 0x94795a, 0xb09a72][i % 3] }).box(3.1, .055, .3, 0, 0, 0); }); };
  const nose = z0 + BOW, laid = home ? BAYS - 4 : sunk && gone ? Math.min(gone, down) : down, heap = home ? 0 : 6 - laid;
  if (home) for (let i = 0; i < 6; i++) plank(6 + .1 * hash(i, 6), sand(6, nose - 1 - i * BAY) + .01, nose - 1 - i * BAY, .05 * (hash(i, 7) - .5), i); else if (sunk && gone) for (let i = 0; i < laid; i++) plank(6 + .1 * hash(i, 6), sand(6, 19 + i) + .01, nose - 1.4 - (laid - i) * BAY, .12 * (hash(i, 7) - .5), i); else for (let i = 0; i < laid; i++) plank(6 + .1 * hash(i, 6), sand(6, nose + i * BAY) + .01, nose + .2 + i * BAY, .05 * (hash(i, 7) - .5), i);
  for (let i = 0; i < heap; i++) plank(3.3 + .1 * hash(i, 8), sand(3.3, 27.4) + .01 + Math.floor(i / 2) * .06, 27.2 + (i % 2) * .36, .3 + .12 * (hash(i, 9) - .5), i);
  k.anchor('mud.planks', 3.5, sand(3.3, 27.4) + .3, 27.4);
  // A hand winch on two sledge runners, held by four stakes and by everybody hoping.
  const wx = 6.2, wz = 31.2, wy = sand(wx, wz), iron = tint(P.iron, 0x4d565a), drum: V3 = [wx, wy + .56, wz];
  k.paint({ ...WOOD, c: 0x6f5a42 }); for (const e of [-1, 1]) { k.beam([wx + e * .42, wy + .06, wz - .7], [wx + e * .42, wy + .06, wz + .7], .12, .12).beam([wx + e * .42, wy + .08, wz - .5], [wx + e * .42, wy + .74, wz], .08, .1).beam([wx + e * .42, wy + .08, wz + .5], [wx + e * .42, wy + .74, wz], .08, .1); for (const f of [-.62, .62]) k.paint(iron).beam([wx + e * .54, wy - .3, wz + f], [wx + e * .5, wy + .34, wz + f * 1.1], .03).paint({ ...WOOD, c: 0x6f5a42 }); }
  k.push().move(...drum).roll(HALF).paint(LINE).cyl(.15, .52, 0, -.26, 0, 14).paint(iron).cyl(.2, .03, 0, -.3, 0, 14).cyl(.2, .03, 0, .27, 0, 14).cyl(.03, 1.2, 0, -.6, 0, 8).pop();
  k.anchor('mud.axle', wx + .62, wy + .56, wz).anchor('mud.crank', wx + .72, wy + .86, wz + .2).anchor('mud.line', 6.1, sand(6.1, 27.6) + .42, 27.6);
  // Hers, as far as the winch, and what's left of it, as far as Etta.
  const post: V3 = [8.85, sand(8.85, 32.2), 32.2], hand: V3 = [7.95, sand(8.1, 31) + 1.02, 31.05], held = num(o, 'rope', 1); k.paint({ ...WOOD, c: 0x5c4c3b }).cyl(.115, 1.5, post[0], post[1] - .4, post[2], 11, .1).paint(P.iron).cyl(.121, .05, post[0], post[1] + .98, post[2], 11); k.anchor('mud.post', post[0], post[1] + .72, post[2]);
  if (num(o, 'post')) { k.paint(LINE); for (const h of [.6, .66, .72]) k.push().move(post[0], post[1] + h, post[2]).pitch(HALF).torus(.135, .02, 0, 0, 0, 14, 6).pop(); k.sag(drum, [post[0] - .12, post[1] + .66, post[2] + .06], .1, .019, 8).sag([post[0], post[1] + .62, post[2] - .13], hand, .12, .019, 7).sag(hand, [7.62, sand(7.62, 30.7) + .02, 30.7], .06, .019, 6); for (let i = 0; i < 3; i++) k.push().move(7.5, sand(7.5, 30.5) + .02 + i * .03, 30.5).pitch(HALF).torus(.2 - i * .018, .019, 0, 0, 0, 16, 5).pop(); }
  else if (held) k.paint(LINE).sag([drum[0] + .1, drum[1] + .12, drum[2]], hand, .1, .019, 8).sag(hand, [8.4, sand(8.4, 31.9) + .02, 31.8], .02, .019, 6); else k.paint(LINE).sag([drum[0], drum[1], drum[2] - .1], [7.2, sand(7.2, 26) + .02, 26], .35, .019, 10);
  if (held && !home) for (const e of [-1, 1]) k.paint(LINE).tube([[drum[0], drum[1] - .05, drum[2] - .14], [6 + e * .02, wy + .5, nose + 1.6 > wz - .6 ? wz - .6 : nose + 1.6], [6 + e * .9, sand(6, nose) + (sunk && e > 0 ? .14 : .42), nose - .2]], .019, 6);
  // SOFT.
  const sx = 9.7, sz = 18.2, sy = sand(sx, sz); if (num(o, 'sign', 1)) k.at(sx, sy, sz, -.24, k => { k.roll(-.05).paint(tint(P.timber, 0x75664f)).box(.1, 1.75, .1, 0, -.4, 0).paint(tint(P.white, 0xd3cab0)).box(1.02, .4, .035, 0, .98, .07).paint(tint(P.navy, 0x2c3b45)).letters('SOFT', .21, 0, 1.075, .09, { weight: .04, track: .3 }); }); else k.at(8.2, sand(8.2, 14) + .02, 14.2, .9, k => { k.pitch(-HALF + .1).paint(tint(P.white, 0xb9ad92)).box(1.02, .4, .035, 0, -.2, 0).paint(tint(P.navy, 0x2c3b45)).letters('SOFT', .21, 0, -.1, .02, { weight: .04, track: .3 }).paint(tint(P.timber, 0x75664f)).box(.1, .5, .1, 0, -.68, -.02); });
  k.anchor('mud.sign', sx, sy + 1.18, sz);
  // It comes back as a skin first, in tongues, with a white hem.
  if (water > 0) { const up = 12.5 + 8.5 * Math.min(1, water * 2.2), front = (x: number) => up + 1.3 * Math.sin(x * .8 + .6) + .5 * Math.sin(x * 2.3), xs = Array.from({ length: 15 }, (_, i) => -1.6 + i * 1.12), at = (x: number, q: number, l = .02): V3 => { const z = 8 + (front(x) - 8) * q; return [x, Math.max(.05, sand(x, z)) + l, z]; }; for (let i = 0; i + 1 < xs.length; i++) { k.paint({ c: 0x5a7379, m: M.glass, vary: .015 }); for (let j = 0; j < 7; j++) k.quad(at(xs[i], (j + 1) / 7), at(xs[i + 1], (j + 1) / 7), at(xs[i + 1], j / 7), at(xs[i], j / 7)); k.paint({ c: 0xdcded2, m: M.cloth, vary: .02 }).quad(at(xs[i], 1.012, .026), at(xs[i + 1], 1.012, .026), at(xs[i + 1], .996, .028), at(xs[i], .996, .028)); } }
  const y = (x: number, z: number) => sand(x, z) - .012, mark = (n: string, x: number, z: number, face: number, pose: 'stand' | 'sit' | 'lie' = 'stand', h = 0) => k.mark('mud.' + n, x, y(x, z), z, face, pose, h);
  mark('winch', 6.5, 31.96, Math.PI); mark('kit', 4.1, 30.2, 1.9); mark('etta', 8.25, 31.0, -1.1); mark('cass', 8.75, 27.5, -.46); mark('harlan', 4.9, 26.2, .55); mark('lay', 4.1, Math.min(nose + 1.2, 25), 1.4); mark('by', 8.1, 33.1, 2.4); mark('under', 8.6, LAY + 1.1, -1.57); mark('lie', 3.9, 29.4, .2, 'lie'); mark('pull', 9.6, 30.6, .3); mark('sit', 7.35, 33.5, 3.0, 'sit', .3);
  k.paint({ ...WOOD, c: 0x7d7360 }).box(.52, .29, .38, 7.35, y(7.35, 33.5), 33.5);
  const plane = stand(tip(floatplane({ kind: 'duster', stage: 1 }), sunk ? .15 : 0, sunk ? -.035 : 0), [6, sand(6, z0) + (sunk ? -.2 : home ? .03 : .07), z0], -HALF, s => s === 'craft.nose' ? 'mud.nose' : 'mud.' + s.split('.').pop());
  plane.solids = []; const m = weld([k.build(), plane]); m.anchors['mud.nose'] = plane.anchors['mud.nose']; return m;
}

// ---- the road out
const Y = 2.1, OX: Paint = { c: 0x6d4038, m: M.metal, vary: .04 }, DARK: Paint = { c: 0x2e3133, m: M.metal, vary: .05 }, SLAT: Paint = { c: 0x8f7450, m: M.wood, vary: .1 }, CREAM: Paint = { c: 0xddd2b4, m: M.paint, vary: .02 }, INK: Paint = { c: 0x2a2f38, m: M.paint, vary: 0 }, TYRE: Paint = { c: 0x26262a, m: M.ground, vary: .05 };
/** Walt's, in its own frame, nose along +X. The side with the wheel that matters is +Z. */
function truck(flat: boolean, painted: boolean, lamps: boolean): Mesh {
  const k = new Kit(5610); k.openSky(1); k.paint(DARK); for (const e of [-1, 1]) k.box(5.2, .13, .09, -.05, .5, e * .4);
  const wheel = (x: number, e: number, soft: boolean) => { k.push().move(x, soft ? .34 : .41, e * .86).pitch(e * HALF); k.paint(TYRE).lathe([[.24, -.1], [.4, -.075], [.41, 0], [.4, .075], [.25, .1]], 16, 0, 0, 0, { caps: false }).paint(tint(P.cream, 0xb9ae90, { m: M.metal })).lathe([[.25, .1], [.2, .05], [.09, .06], [.07, .1], [.001, .11]], 14, 0, 0, 0, { caps: false }); k.pop(); if (soft) k.paint(TYRE).ball(.34, .07, .15, x, .055, e * .86, 12, 5); };
  for (const x of [-1.75, 1.75]) for (const e of [-1, 1]) wheel(x, e, flat && x > 0 && e > 0);
  // Cab, hood, a mudguard on each corner, and a face.
  const cab: [number, number][] = [[.42, .6], [1.62, .6], [1.62, 1.32], [1.4, 1.96], [1.26, 2.04], [.52, 2.04], [.42, 1.94]]; const slab = (p: [number, number][], half: number) => k.push().pitch(-HALF).prism(p, -half, half * 2).pop(); k.paint(OX); slab(cab, .82);
  k.paint(tint(OX, 0x7b4c42)); slab([[1.6, .66], [2.72, .66], [2.78, 1.1], [2.66, 1.24], [1.6, 1.34]], .54);
  for (const x of [1.75]) for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const a = .1 + i * .5, q = (t: number): [number, number] => [x + Math.cos(t) * .54, .4 + Math.sin(t) * .52], [u, v] = [q(a), q(a + .5)], z0 = e * .54, z1 = e * 1.0; k.paint(OX).sheet([u[0], u[1], Math.max(z0, z1)], [v[0], v[1], Math.max(z0, z1)], [v[0], v[1], Math.min(z0, z1)], [u[0], u[1], Math.min(z0, z1)]); }
  k.paint({ c: 0x22292c, m: M.glass, vary: 0 }); for (const e of [-1, 1]) k.quad(...(e > 0 ? [[.6, 1.36, .826], [1.5, 1.36, .826], [1.34, 1.86, .826], [.6, 1.86, .826]] : [[1.5, 1.36, -.826], [.6, 1.36, -.826], [.6, 1.86, -.826], [1.34, 1.86, -.826]]) as [V3, V3, V3, V3]); k.quad([1.622, 1.4, .7], [1.622, 1.4, -.7], [1.44, 1.9, -.7], [1.44, 1.9, .7]);
  k.paint(DARK); for (let i = 0; i < 7; i++) k.box(.02, .36, .04, 2.77, .72, -.33 + i * .11); k.paint(P.steel).box(.08, .12, 1.8, 2.9, .5, 0);
  for (const e of [-1, 1]) { k.paint(P.steel).push().move(2.7, 1.0, e * .7).roll(-HALF).lathe([[.04, -.16], [.12, 0], [.125, .05]], 12, 0, 0, 0, { caps: false }).pop(); k.paint(lamps ? { c: 0xfff0c4, m: M.lamp, glow: 1, vary: 0 } : { c: 0xc9c6b2, m: M.glass, vary: 0 }).push().move(2.752, 1.0, e * .7).turn(HALF).fan(Array.from({ length: 12 }, (_, i): V3 => [Math.cos(i / 12 * TAU) * .115, Math.sin(i / 12 * TAU) * .115, 0])).pop(); if (lamps) k.light(3.1, 1.0, e * .7, { c: 0xffe6ae, r: 13, p: 1.1, name: 'lamp' + (e > 0 ? 'R' : 'L') }); }
  // The back: a floor, a bench along the far side, stakes, and somewhere to nail a board.
  k.paint(SLAT).boards(3.1, 1.96, -1.2, .95, 0, { along: 'x', board: .2, thick: .06 }); k.paint(DARK).box(3.1, .08, .06, -1.2, .82, .97).box(3.1, .08, .06, -1.2, .82, -.97); k.paint(SLAT).box(2.95, .05, .36, -1.2, 1.35, -.72); for (const x of [-2.5, -1.2, .1]) k.box(.05, .4, .3, x, .95, -.72); for (const h of [1.5, 1.72]) k.box(3.06, .11, .03, -1.2, h, -.95); for (const x of [-2.7, -1.7, -.7, .3]) k.box(.06, .95, .06, x, .92, -.97);
  for (const x of [-2.7, -1.2, .3]) k.box(.06, .74, .06, x, .92, .97); k.paint(CREAM).box(3.04, .62, .035, -1.2, .99, 1.02);
  const shout = (z: number, w: number, big: number, small: number, y: number) => { k.paint(INK).letters('STATION', big, 0, y + small * 2.1, z, { weight: big * .19, track: .34 }).letters('SAME AS THE BUS.', small, -w / 2, y, z, { weight: small * .17, align: 'left' }); if (painted) k.paint({ ...CREAM, c: 0xeae3cc }).quad([w / 2 - w * .33, y - small * .35, z - .002], [w / 2, y - small * .3, z - .002], [w / 2 - .02, y + small * 1.4, z - .002], [w / 2 - w * .325, y + small * 1.32, z - .002]); else k.paint(tint(INK, 0x8a3b2c, { m: M.paint, vary: 0 })).letters('SOONER.', small, w / 2, y, z, { weight: small * .2, align: 'right' }); };
  k.push().move(-1.2, 1.09, 1.04); shout(0, 2.74, .235, .125, 0); k.pop();
  k.paint(CREAM).box(.035, .5, 1.76, 1.02, 2.06, 0).paint(SLAT).box(.05, .1, .06, 1.0, 2.0, .6).box(.05, .1, .06, 1.0, 2.0, -.6); k.push().move(1.04, 2.14, 0).turn(HALF); shout(0, 1.6, .19, .074, 0); k.pop();
  k.anchor('board', -1.2, 1.32, 1.05).anchor('wheel', 1.75, .46, .98).anchor('hood', 2.75, 2.3, 0); for (let i = 0; i < 5; i++) k.mark('b' + i, -2.42 + i * .58, .95, -.7, 0, 'sit', .43); k.mark('cab', 1.05, .72, .35, HALF, 'sit', .42); return k.build();
}
const renamed = (at: (s: string) => string) => (s: string) => 'flat.' + at(s);
/** `here` says whose flat it is. `up` with nine people on the corner, `fixed`, off in the `soft`, and whether anybody has `painted` out a word. */
export function flat(o?: Opt): Mesh {
  const whose = String(o?.here ?? ''); if (whose !== 'walt' && whose !== 'ruth') return none();
  const mine = whose === 'ruth', up = !!num(o, 'up'), soft = !!num(o, 'soft'), k = new Kit(5611); k.openSky(1);
  const parts: Mesh[] = [], seat = ['seat0', 'seat2', 'seat3', 'seat5'], more = ['seat6', 'seat7', 'seat8', 'seat9', 'seat4'];
  const b = bus({ door: 1, tyres: true, wheel: true, whole: true }), lean = mine && !up ? .022 : 0; b.floors = []; b.zones = []; tip(b, -lean, lean, 2.3);
  const placed = stand(b, [250.6, Y, 78], -HALF, renamed(s => { const n = s.slice(4), i = seat.indexOf(n), j = more.indexOf(n); return i >= 0 ? 's' + i : j >= 0 ? 't' + j : 'bus.' + n; })); parts.push(placed);
  const nail = (n: string, x: number, z: number, face: number, pose: 'stand' | 'sit' | 'kneel' = 'stand', h = 0) => k.mark('flat.' + n, x, Y - .02, z, face, pose, h);
  if (mine) {
    // October. Hers is the near back wheel, and he has stopped where he can see it.
    k.anchor('flat.wheel2', 251.62, Y + .45, 76.05); if (!up) k.paint(TYRE).push().move(251.54, Y + .05, 76.05).turn(HALF).ball(.36, .07, .16, 0, 0, 0, 12, 5).pop();
    parts.push(stand(truck(false, !!num(o, 'painted'), true), [250.9, Y, 67.2], -HALF - .06, renamed(s => s.startsWith('b') && s.length === 2 ? 'c' + s[1] : s === 'cab' ? 'cab' : s === 'hood' ? 'board' : 'truck.' + s)));
    nail('october', 254.9, 78.2, -2.3); nail('dot', 253.75, 74.8, .4); nail('nuts2', 252.35, 76.15, -HALF); nail('window', 249.3, 69.0, 2.5); for (const [i, x, z, f] of [[0, 252.15, 77.35, -HALF], [1, 252.15, 77.95, -HALF], [2, 252.2, 75.05, -HALF], [3, 251.35, 74.25, .1], [4, 250.7, 74.25, .1]] as const) nail('o' + i, x, z, f);
    return weld([k.build(), ...parts]);
  }
  const fixed = !!num(o, 'fixed'), t = truck(!fixed && !soft, false, false), tilt = fixed || soft ? 0 : up ? -.05 : .042; tip(t, tilt, soft ? -.2 : fixed ? 0 : up ? .02 : -.02);
  parts.push(stand(t, soft ? [243.2, Y - .22, 88.3] : [250.4, Y, 88], soft ? Math.PI + .16 : Math.PI, renamed(s => s))); if (soft) { k.paint(MUD); for (let i = 0; i < 9; i++) k.ball(.4 + .2 * hash(i, 2), .16, .34, 241.2 + i * .28 - hash(i, 3), Y - .16, 87 + (i % 3) * .95 + .4 * hash(i, 6), 8, 4); }
  // Under the seat by the door, with nine coats on it.
  k.anchor('flat.locker', 249.5, Y + .95, 79.6).anchor('flat.coats', 248.6, Y, 80.4);
  nail('me', 248.35, 81.2, .3); nail('walt', 248.0, 84.7, 2.9); nail('kit', 249.75, 85.35, -2.7); nail('nuts', 248.62, 86.2, .05); nail('count', 249.05, 84.1, 0); nail('boot', 248.55, 79.5, HALF); nail('step', 249.18, 79.05, -.75, 'sit', .42);
  for (const [i, x, z, f] of [[0, 249.75, 86.5, 0], [1, 250.32, 86.52, 0], [2, 250.9, 86.5, 0], [3, 251.48, 86.52, 0], [4, 247.05, 87.35, HALF], [5, 247.0, 87.95, HALF], [6, 247.05, 88.55, HALF], [7, 247.62, 86.62, .5], [8, 252.06, 86.5, 0]] as const) nail('r' + i, x, z, f);
  return weld([k.build(), ...parts]);
}

// ---- iron
/** What a plate says, and how big it is: from the middle to the edge, and how thick. */
const SIZE: Record<number, [number, number]> = { 45: [.225, .045], 25: [.165, .038], 10: [.115, .028], 5: [.09, .022], 2.5: [.072, .017] }, CAST = [0x33383a, 0x6a4a3c, 0x33383a, 0x3b3f3c];
/** A bar with its plates on, along x, with the middle of it where the middle is. The first one on each end came from the yard. It says so, on the back, very small. */
export function ironBar(o?: Opt): Mesh {
  const k = new Kit(5640), said = num(o, 'load', 45), bar: Paint = { c: 0x9aa0a0, m: M.metal, vary: .03 }, dark: Paint = { c: 0x5b605f, m: M.metal, vary: .06 }, w = 1.1;
  k.push().roll(HALF); for (let i = 0; i < 20; i++) { const u = -.655 + i * .0655, rough = Math.abs(u + .033) > .13 && Math.abs(Math.abs(u + .033) - .41) > .02; k.paint(rough ? dark : bar).cyl(.0145, .0656, 0, u, 0, 10); } for (const s of [-1, 1]) { k.paint(bar).cyl(.0252, w - .665, 0, s > 0 ? .665 : -w, 0, 12).cyl(.037, .022, 0, s > 0 ? .653 : -.675, 0, 14); } k.pop();
  const each = plates(said); for (const s of [-1, 1]) {
    let x = .68; for (const [i, lb] of each.entries()) {
      const [r, t] = SIZE[lb], face = i === each.length - 1 || SIZE[each[i + 1]][0] < r - .02, yard = i === 0 && lb === 45 && !o?.real, c: Paint = { c: yard ? 0x3f5662 : CAST[i % 4], m: M.metal, vary: .05 }, n = lb > 20 ? 30 : 18;
      k.push().move(s * (x + t / 2), 0, 0).roll(-HALF * s).paint(c).lathe([...(i ? [] : [[.028, -t / 2] as V2]), [r - .005, -t / 2], [r, -t / 2 + .006], [r, t / 2 - .006], [r - .005, t / 2], ...(face ? [[r * .85, t / 2], [r * .81, t * .16], [r * .34, t * .16], [r * .27, t / 2], [.027, t / 2]] as V2[] : [])], n, 0, 0, 0, { caps: false }).pop();
      if (yard) for (const up of [0, 1]) k.push().move(s * (x - .0008), 0, 0).turn(-HALF * s).roll(up * Math.PI).paint({ c: 0x7d929c, m: M.metal, vary: 0 }).letters('20 KG', .03, 0, .118, 0, { weight: .0055, track: .3 }).pop();
      if (face && lb === 45 && !yard) for (const up of [0, 1]) k.push().move(s * (x + t * .66 + .001), 0, 0).turn(HALF * s).roll(up * Math.PI).paint({ c: 0x6d7473, m: M.metal, vary: 0 }).letters('45', .052, 0, .1, 0, { weight: .012 }).pop();
      x += t + .003;
    }
    k.push().move(s * (x + .018), 0, 0).roll(-HALF * s).paint({ c: 0x2a2826, m: M.metal }).cyl(.042, .03, 0, -.015, 0, 12).pop();
  }
  return k.build();
}
