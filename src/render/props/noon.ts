// What turns up in the lost afternoons and nowhere else: whatever Ari's
// machines are showing, a card nobody has signed, a pole with feet on it.
import type { Options } from '../pieces/index.ts';
import { S, card, paint, wood } from './stuff.ts';
import { M, Shop, circle, gather, held, oblong, type Mesh, type Paint, type V2, type V3 } from './shop.ts';

const footed = (m: Mesh): Mesh => { m.anchors.rest = [0, 0, 0]; m.anchors.grip ??= [0, 0, 0]; return m; };
const PH = (c: number, glow = .3): Paint => ({ c, m: M.lamp, glow, vary: 0 });
const HI = 0xf3ecd2, RIVER = 0x24465a, LINE = 0x6fc3d0, GOLD = 0xe0b04c, GREEN = 0x8fd07a, DIM = 0x4d6468;
const W = 356, H = 312;
/** Something on glass, a hair further out each time so that nothing fights. */
class Tube extends Shop {
  private z = 1;
  dot(x: number, y: number, r: number, c: number, glow = .55): this { return this.paint(PH(c, glow)).fill(circle(r, 9, x, y), this.z += .05); }
  bar(x: number, y: number, w: number, h: number, c: number, glow = .3): this { return this.paint(PH(c, glow)).fill(oblong(w, h, Math.min(w, h) * .2, 1, x, y), this.z += .05); }
  way(a: V2, b: V2, w: number, c: number, glow = .3): this { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, ny = (b[0] - a[0]) / L * w / 2; return this.paint(PH(c, glow)).fill([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], this.z += .05); }
  say(t: string, h: number, x: number, y: number, c = HI, align: 'left' | 'middle' | 'right' = 'left', glow = .6): this { return this.paint(PH(c, glow)).text(t, h, x, y, { weight: h * .15, align, z: this.z += .05 }); }
}
/** What the thing calls itself, across the top. */
const band = (k: Tube, t: string): Tube => k.bar(0, H - 18, W - 10, 28, 0x1f5560, .22).say(t, 15, -164, H - 25, HI);
/** One evening: a river, a line across it, a bus with its doors open, a train, and some dots. The names are on masking tape. They're stuck to the glass, so when the dots go somewhere else the names stay where they were. */
function evening(k: Tube, f: string[]) {
  const [late, three, one, six, names, left, stuck, bus, coin] = f, PIER: V2 = [-150, 116], SHORE: V2 = [-12, 116], STOP: V2 = [36, 168], TRAIN: V2 = [150, 226], WHITE = 0xf3ecd2, HOT = 0xff8f6a, up = Number(names);
  band(k, 'DISPATCH').say(`6:2${late}`, 19, 164, H - 26, HI, 'right');
  k.bar(-78, 148, 62, 226, RIVER, .14).way(PIER, SHORE, 4, LINE).way(SHORE, STOP, 4, LINE).way(STOP, TRAIN, 4, GOLD).way(STOP, [134, 62], 4, DIM);
  for (const [x, y] of [PIER, SHORE, STOP, TRAIN]) k.bar(x, y, 11, 11, HI, .4); k.say('PIER', 13, -166, 92, DIM).say('BUS', 13, 46, 140, DIM).say('TRAIN', 13, 82, 259, DIM, 'right');
  if (three !== 'gone') for (let i = 0; i < 3; i++) k.bar(108 + i * 26, 266, 23, 14, LINE, .5);
  // Ten seats, and whoever is in them.
  const [bx, by]: V2 = bus === 'way' ? [80, 214] : bus === 'there' ? [92, 231] : [24, 194], seat = (i: number): V2 => [bx + (i % 5 - 2) * 15.5, by + (i > 4 ? -7.5 : 7.5)], away = bus === 'there';
  k.bar(bx, by, 88, 40, GOLD, .34).bar(bx, by, 82, 34, 0x16262b, .1); if (bus === 'open') k.bar(bx + 43, by - 7, 6, 20, 0x16262b, .1).bar(bx + 48, by - 7, 9, 3, HI, .7); if (!away) for (let i = 0; i < 10; i++) k.dot(...seat(i), 1.6, DIM);
  for (let i = 0; i < 3; i++) if (three === 'bus') k.dot(...seat(i), 6, GOLD); else if (three === 'stuck') k.dot(116 + i * 19, 193, 6.6, GOLD, .8);
  const n = Number(six), climb: V2 = n < .62 ? [PIER[0] + (SHORE[0] - PIER[0]) * n / .62, 130] : [SHORE[0] + (STOP[0] - SHORE[0]) * (n - .62) / .38, 130 + 44 * (n - .62) / .38]; for (let i = 0; i < 6; i++) { if (six === 'on') { if (!away) k.dot(...seat(3 + i), 5, GREEN); } else { const [x, y] = six === 'stop' ? [2, 158] as V2 : climb; k.dot(x - 11 + i % 3 * 12, y - (i / 3 | 0) * 12, 4.8, GREEN); } }
  const r = Number(one), a: V2 = one === 'corner' ? [58, 160] : one === 'on' ? away ? [84, 193] : seat(9) : [134 + (STOP[0] + 14 - 134) * r, 62 + (STOP[1] - 8 - 62) * r]; k.dot(a[0], a[1], 7.4, HOT, .95);
  // Whoever had the token went over. Whoever didn't went back along the pier.
  const over: V2 = [-4, 100], back: V2 = [-168, 128]; [[-154, 132, 'kit'], [-138, 132, 'jo']].forEach(([x, y, who], i) => { const [q, z]: V2 = !coin ? [x as number, y as number] : coin === who ? over : [back[0] + i * 6, back[1]]; if (coin) k.way([x as number, y as number], [q, z], 1.8, DIM); k.dot(q, z, 5.6, WHITE); });
  k.say(`LATE ${late}`, 27, -166, 18, HI); if (Number(left)) k.say(`LEFT ${left}`, 27, 10, 18, HOT, 'left', .9);
  const tape = (t: string, x: number, y: number, tilt = 0) => { const w = t.length * 13.4 + 16; k.push().move(x, y, 1.4 + (tilt + 1) * .2).roll(tilt * .06); k.paint({ c: 0xe6d6a8, m: M.paper, vary: .04 }).fill([[-w / 2, -12.5], [w / 2 - 2, -13], [w / 2, -4], [w / 2 - 2.5, 5], [w / 2, 12.5], [-w / 2 + 2, 13], [-w / 2 - 1, 3]], 0).paint(S.ink).text(t, 16.5, 0, -8, { weight: 2.5, hand: .5, z: .3 }).pop(); }, [w3, w1] = (stuck || 'gone-corner').split('-');
  if (up & 1) { const y = w3 === 'gone' ? 190 : 167; tape('TEO', 147, y, 1); tape('IMOGEN', 123, y - 27, -.6); tape('CASS', 141, y - 54, .5); } if (up & 2) { tape('KIT', -142, 163, -1); tape('JO', -148, 191, .7); } if (up & 4) w1 === 'on' ? tape('ARI', 80, 168, -.8) : tape('ARI', 62, 122, .8);
}
/** Half a year of buses, three districts, and the weeks one of them went without. */
function season(k: Tube, f: string[]) {
  const [l, r, m, left] = f.map(Number), rows: [string, number, number, number][] = [['LANDING', l, LINE, 22], ['THE RISE', r, GOLD, 18], ['MARSH ROW', m, GREEN, 11]];
  band(k, 'DISPATCH'); rows.forEach(([t, gone, c, people], i) => { const y = 222 - i * 58; k.say(t, 13, -164, y + 14, c).say(String(people), 13, 164, y + 14, c, 'right'); for (let w = 0; w < 26; w++) { const out = gone > 0 && (w * 7 + i * 3) % 26 < gone; k.bar(-158 + w * 12.6, y - 4, 9, 14, out ? 0x5a2a2a : c, out ? .1 : .42); if (out) k.bar(-158 + w * 12.6, y - 4, 9, 2.4, 0xff8f6a, .7); } });
  k.say('LATE 0', 22, -164, 22, HI); if (left) k.say(`LEFT ${m * 11}`, 22, -30, 22, 0xff8f6a, 'left', .85);
}
/** The town, asleep, at whatever time it is in there. */
function night(k: Tube, f: string[]) {
  const [which, minute, state] = f; if (state === 'off') return; if (state === 'dark') { k.dot(160, 12, 3, GREEN, .9); return; }
  const m = Number(minute) % 1440, h = Math.floor(m / 60), clock = `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}`; k.bar(-62, 130, 74, 214, RIVER, .12).way([-150, 100], [60, 100], 3.5, LINE).way([60, 100], [60, 190], 3.5, LINE).way([60, 190], [150, 190], 3.5, GOLD);
  for (let i = 0; i < 38; i++) { const x = 18 + (i * 37 % 146), y = 60 + (i * 53 % 150); k.dot(x, y, 3.4, [HI, GREEN, GOLD, LINE][i % 4], .35); } for (let i = 0; i < 5; i++) k.dot(-150 + i * 13, 126 + i % 2 * 12, 3.4, GREEN, .35);
  k.dot(which === 'waited' ? -112 : 96, which === 'waited' ? 108 : 176, 6.4, 0xff8f6a, .9); band(k, which === 'waited' ? 'IT WAITED' : 'IT WENT').say(clock, 30, 166, 18, HI, 'right');
}
/** A Monday, one line to a job. One of the lines is very short. */
function week(k: Tube) {
  const rows: [string, number, number, number][] = [['HINGES', 0, 240, LINE], ['PINS', 240, 4, 0xff8f6a], ['TAIL', 240, 120, GOLD], ['CABLES', 240, 90, GREEN], ['WING', 240, 200, LINE], ['MAIL', 420, 60, GOLD], ['YELLOW', 485, 45, GREEN]];
  rows.forEach(([t, a, n, c], i) => { const y = 250 - i * 31; k.say(t, 13, -164, y - 6, HI).bar(-70 + (a + n / 2) * .42, y, Math.max(3, n * .42), 13, c, .5); }); band(k, 'MONDAY').say('LATE 0', 19, -164, 18, HI);
}
function tube(o: Options | undefined): Mesh {
  const s = String(o?.state ?? ''), f = s.split(','), boxed = f[f.length - 1] === 'box', k = new Tube(520), up = boxed ? 42 : 0; if (boxed) f.pop(); k.push().move(0, up, boxed ? 150 : 0);
  k.paint({ c: 0x10201f, m: M.glass, vary: 0 }).fill(oblong(W, H, 10, 2, 0, H / 2), 0); k.move(0, 0, .5);
  if (f[0] === 'season') season(k, f.slice(1)); else if (f[0] === 'night') night(k, f.slice(1)); else if (f[0] === 'week') week(k); else if (f.length > 3) evening(k, f); k.pop();
  if (boxed) { const C = paint(0xc4b998, .02), D = paint(0x8f866c, .02); k.push().move(0, up, 0); k.paint(C).block(W + 56, 14, 60, 0, H + 8, 120, { r: 6, b: 3 }).block(W + 56, 30, 60, 0, -26, 120, { r: 6, b: 3 }); for (const e of [-1, 1]) k.block(28, H + 48, 60, e * (W / 2 + 14), -26, 120, { r: 4, b: 3 }); k.block(W + 30, H + 20, 150, 0, -10, 18, { r: 12, b: 6 }); k.paint(D).block(W - 90, H - 70, 120, 0, 24, -96, { r: 14, b: 8 }); k.pop(); k.paint(C).block(W - 110, 16, 190, 0, 0, 40, { r: 8, b: 3 }).block(390, 24, 150, 0, 0, 320, { r: 6, b: 3 }); k.paint(D); for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) k.block(24, 7, 22, -165 + i * 30, 24, 272 + r * 29, { r: 2, b: 2 }); }
  if (f[0] !== 'night' || f[3] === 'on') k.light(0, up + H / 2 + 120, 460, { c: 0xa8d8d0, r: 6, p: .62, name: 'dots' });
  return footed(k.finish({ shade: 0 }));
}
export const dots = (o?: Options): Mesh => tube(o), dots2 = (o?: Options): Mesh => tube(o);

/** Off a bus. The ball's been polished by two men and Ruth. Its foot is where it turns. `state`: 'open' once somebody has pushed it over. */
export function doorLever(o?: Options): Mesh {
  const k = new Shop(540), a = o?.state === 'open' ? -.4 : .4, at = (r: number): V3 => [0, Math.cos(a) * r, Math.sin(a) * r]; k.paint(S.dull).turned([-15, 0, 0], [15, 0, 0], [[0, 15], [30, 15]], 12, { caps: true }).paint(S.bright).turned(at(8), at(212), [[0, 8.5], [60, 7.5], [204, 6.5]], 10, { caps: true }).paint({ c: 0x17181a, m: M.paint, vary: .01, glow: .02 }); const b = at(232); k.ball(23, 23, 23, b[0], b[1], b[2], 14, 10);
  const m = footed(k.finish({ shade: .3 })); m.anchors.grip = b.map(v => v / 1000) as V3; return m;
}
/** What he's screwed it to, and where the wire goes. */
export function doorPlank(): Mesh {
  const k = new Shop(541); k.paint(wood(0x9a7748)).block(92, 18, 196, 0, 0, 0, { r: 3, b: 2 }).paint(S.steel); for (const s of [-1, 1]) k.block(5, 40, 34, s * 21, 18, 0, { r: 2, b: 1 }).block(20, 4, 34, s * 32, 18, 0, { r: 2, b: 1 }).turned([s * 34, 22, 0], [s * 34, 26, 0], [[0, 5], [4, 4]], 8, { caps: true });
  for (const [t, z] of [['OPEN', -72], ['SHUT', 76]] as const) k.paint(paint(0xe9e2cc, .02)).push().move(0, 18.4, z).pitch(-Math.PI / 2).fill(oblong(64, 24, 3, 1), 0).paint(paint(0x8a2f28)).text(t, 14, 0, -6.6, { weight: 2.2, z: .4 }).pop();
  k.paint({ c: 0x2b2c30, m: M.cloth, vary: .02 }).wire([[-20, 26, -10], [-44, 20, -70], [-70, 5, -110], [-150, 5, -132], [-190, 8, -150]], 3.2, 6); return footed(k.finish({ shade: .5, stand: true }));
}
/** Masking tape, stuck by one end along the edge of the desk, writing side down. `state`: how many are left. */
export function flaps(o?: Options): Mesh {
  const k = new Shop(542), n = Number(o?.state ?? 6), LONG = [52, 88, 66, 52, 40, 52]; k.paint({ c: 0xdccb9a, m: M.paper, vary: .05 }); let x = -150; for (let i = 0; i < 6; i++) { const w = LONG[i]; if (i < n) k.push().move(x + w / 2, 0, 0).turn((i % 3 - 1) * .05).block(w, .5, 22, 0, .1, -9, { b: 0 }).block(w, 17, .5, 0, -16.6, 2.2, { b: 0 }).pop(); x += w + 9; } return footed(k.finish({ shade: .4 }));
}
/** One of them, the right way up. */
export function nameTape(o?: Options): Mesh {
  const k = new Shop(543), t = String(o?.state ?? 'ARI'), w = t.length * 17 + 22, T: Paint = { c: 0xe6d6a8, m: M.paper, vary: .03 }; k.paint(T).paper([-w / 2, -w / 4, 0, w / 4, w / 2], [-15, 0, 15], { back: { ...T, c: 0xd2c08c } }).paint(S.ink).text(t, 21, 0, -10, { weight: 3.2, hand: .6, z: .2 }); k.anchor('grip', w / 2 - 6, -6, 0); return held(k.finish({ shade: .2, bend: p => [p[0], p[1], p[2] + 5 * (p[0] / w) ** 2 * 4] }));
}

/** Brass, four screws, and somebody's wool hat on the corner of it. */
export function plaque(): Mesh {
  const k = new Shop(544), B: Paint = { c: 0xc9a14a, m: M.brass, vary: .02 }; k.paint(B).push().move(0, 0, 0).block(430, 170, 7, 0, 0, 4, { r: 6, b: 2 }).pop();
  for (const x of [-203, 203]) for (const y of [12, 158]) k.paint(S.dull).push().move(x, y, 8).ball(5, 5, 3, 0, 0, 0, 8, 6).pop();
  k.paint({ c: 0x3a2a16, m: M.paint, vary: 0 }).text('THIS SAILING', 40, 0, 96, { weight: 6, z: 8.4 }).text('RETAINED', 40, 0, 36, { weight: 6, z: 8.4 });
  k.paint({ c: 0x2f4a5c, m: M.cloth, vary: .08 }).push().move(196, 128, 34).roll(-.28).ball(86, 66, 62, 0, 26, 0, 18, 12).block(176, 34, 128, 0, -34, 0, { r: 50, b: 10 }).pop(); return footed(k.finish({ shade: .4 }));
}

/** What keeps her to the pier: around the iron on her stern, and across to the iron on the yard's. Or, all at once, not. */
export function warp(o?: Options): Mesh {
  const k = new Shop(545), R: Paint = { c: 0xa98f62, m: M.rope, vary: .06 }, WET: Paint = { c: 0x7d6a48, m: M.rope, vary: .06 }, ring = (r: number, y: number, x = 0, z = 0, w = 0): V3[] => Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2, q = r * (1 + w * Math.sin(3 * a + y)); return [x + Math.cos(a) * q, y + w * 60 * Math.sin(2 * a + x), z + Math.sin(a) * q]; });
  if (o?.state === 'off') { k.paint(WET); for (let i = 0; i < 6; i++) k.wire(ring(265 - i * 26, -250 + i * 30, 470 + (i % 3 - 1) * 24, 260 + (i % 2) * 30, .09), 17, 6); k.wire([[330, -110, 120], [180, -190, -120], [60, -262, -230], [-160, -262, -170], [-330, -258, 40]], 17, 6); return footed(k.finish({ shade: .5 })); }
  k.paint(R); for (let i = 0; i < 3; i++) k.wire(ring(116, -70 + i * 36), 17, 6);
  k.wire(Array.from({ length: 49 }, (_, i): V3 => { const a = i / 16 * Math.PI * 2; return [205 * Math.sin(a), 92 + i * 1.3 + 16 * Math.cos(a * 2), 118 * Math.sin(a * 2)]; }), 17, 6);
  k.wire(Array.from({ length: 19 }, (_, i): V3 => { const t = i / 18; return [70 + 730 * t, 30 + 190 * t - 420 * t * (1 - t), -112 - 3408 * t]; }), 17, 6); return footed(k.finish({ shade: .4 }));
}

/** A lamp a quarter of a mile off, over water. The flame itself would be too small to draw, so this is as big as it looks. */
export function glim(): Mesh {
  const k = new Shop(549); k.paint({ c: 0xffb765, m: M.lamp, glow: 1, vary: 0 }).spin(Array.from({ length: 9 }, (_, i): V2 => { const a = (i / 8 - .5) * Math.PI; return [1250 * Math.cos(a), 1250 * Math.sin(a)]; }), 12); return footed(k.finish({ shade: 0 }));
}
/** Two inches of cake used to be in it. It's been tied and untied a good many times. */
export function cakeBox(): Mesh {
  const k = new Shop(521), C = card(0xf0e6d2); k.fine(40).paint(C).block(104, 62, 104, 0, 0, 0, { r: 2, b: 1, n: 2 }).paint(card(0xe4d6ba)).block(108, 12, 108, 0, 56, 0, { r: 2, b: 1, n: 2 }); k.paint({ c: 0xb4553f, m: M.cloth, vary: .05 }); k.block(6, 1.4, 109.6, 0, 68, 0, { b: .3 }).block(109.6, 1.4, 6, 0, 68, 0, { b: .3 }); for (const e of [-1, 1]) k.block(6, 68, 1.4, 0, 0, e * 54.6, { b: .3 }).block(1.4, 68, 6, e * 54.6, 0, 0, { b: .3 }); k.wire([[0, 70, 0], [16, 84, 6], [28, 74, 10], [0, 70, 0], [-15, 85, -4], [-29, 75, -9], [0, 70, 0]], 1.6, 5);
  k.paint(S.ink).push().move(0, 0, 54.8).text('1000', 15, 26, 24, { weight: 2, hand: .5, z: .3 }).pop(); const m = footed(k.finish({ shade: .5, stand: true })); m.anchors.grip = [0, .034, 0]; return m;
}
/** The club's, with a chair at each end out of two different kitchens. */
export function cardTable(): Mesh {
  const k = new Shop(527); k.paint(wood(0x8d6a3e)); for (const x of [-425, 425]) for (const z of [-355, 355]) k.block(34, 690, 34, x, 0, z, { b: 3 }); k.block(890, 50, 750, 0, 648, 0, { r: 4, b: 3 }).paint({ c: 0x4f6653, m: M.cloth, vary: .05 }).block(944, 34, 820, 0, 698, 0, { r: 10, b: 6 });
  for (const [e, c] of [[-1, 0x4d6d68], [1, 0xa87f36]] as const) { k.push().move(e * 890, 0, 0).turn(-e * Math.PI / 2).paint(paint(c, .06)).block(390, 26, 380, 0, 424, 0, { r: 16, b: 5 }); for (const x of [-160, 160]) k.turned([x, 0, 160], [x, 426, 150], [[0, 13], [426, 17]], 8).turned([x, 0, -170], [x * 1.04, 860, -196], [[0, 13], [430, 17], [860, 13]], 8, { caps: true }); k.block(372, 60, 18, 0, 800, -194, { r: 8, b: 3 }).block(340, 34, 14, 0, 640, -190, { r: 6, b: 3 }).block(320, 18, 18, 0, 200, 156, { b: 3 }).pop(); }
  return footed(k.finish({ shade: .5, stand: true }));
}
/** A year's rent. The word that matters is the big one. `state`: 'not' once Ari has been at it with a pencil, 'signed' once that's that. */
export function offer(o?: Options): Mesh {
  const st = String(o?.state ?? ''), w = 210, h = 268, T = h / 2, L = -w / 2 + 16, R = w / 2 - 16, k = new Shop(528); k.paint(S.white).paper([-w / 2, -w / 4, 0, w / 4, w / 2], [-T, -T * .6, -T * .2, T * .2, T * .6, T], { back: S.white });
  k.paint(S.print).fill([[-w / 2 + 8, T - 8], [-w / 2 + 8, T - 27], [w / 2 - 8, T - 27], [w / 2 - 8, T - 8]], .06).paint(S.white).text('BELLWETHER AIR WORKS', 8, L + 2, T - 21.6, { align: 'left', weight: 1.2, z: .12 });
  // What counts is in the top half, where it can be read over the edge of a table. Everything else is what they always put.
  k.paint(S.ink).text('EXCLUSIVE', 23, 0, T - 77, { weight: 3.6 }).text('3,900 A YEAR', 11, R, T - 107, { align: 'right', weight: 1.5 }).ink([[L, T - 112], [L + 78, T - 112]], .8).words(L, T - 120, 34, 1.8); for (let i = 0; i < 14; i++) if (i !== 5) k.words(L, T - 136 - i * 8, i === 4 || i === 13 ? 84 : R - L - i % 3 * 7, 2.4);
  if (st === 'not') k.paint(S.carbon).push().move(-6, T - 50, 0).roll(.07).text('NOT', 23, 0, 0, { weight: 3.6, hand: .25, z: .3 }).pop().ink([[-40, T - 56], [34, T - 51]], 2.2, { z: .3 }); if (st === 'signed') k.paint(S.carbon).push().move(L + 4, T - 107, 0).scrawl(0, 0, 70, 15, 1.6).pop();
  k.anchor('grip', w / 2 - 9, -h * .2, 0).anchor('grip2', -w / 2 + 9, -h * .2, 0); return held(k.finish({ shade: .25, crease: 22, bend: p => [p[0], p[1], p[2] + 9 * (1 - (p[0] / 105) ** 2)] }));
}
/** Friday. Somebody came in at some time after three, and didn't put a name. */
export function timecard(o?: Options): Mesh {
  const k = new Shop(522), t = String(o?.state ?? '3:08'); k.paint(S.buff).plate(oblong(84, 186, 5, 2, 0, 93), .8, { bevel: .2 }); k.paint(S.print).text('NAME', 6, -34, 168, { align: 'left', z: .9 }).ink([[-14, 167], [36, 167]], .7, { z: .9 }); for (let i = 0; i < 6; i++) k.ink([[-36, 142 - i * 18], [36, 142 - i * 18]], .6, { z: .9 }); k.ink([[0, 154], [0, 52]], .6, { z: .9 }).text('IN', 6, -20, 146, { z: .9 }).text('OUT', 6, 18, 146, { z: .9 }); k.paint(S.crimson).text(t, 11, -19, 55, { weight: 1.7, z: 1 });
  const m = footed(k.finish({ shade: 0 })); m.anchors.grip = [0, .06, 0]; return m;
}
/** Feet on one side and inches on the other. It's been over the side every day since before she had the boat. */
export function pole(): Mesh {
  const k = new Shop(523), n = 9, L = 250; for (let i = 0; i < n; i++) { k.paint(i % 2 ? wood(0xe9e0cc) : wood(0x2f5a66)); k.turned([0, i * L, 0], [0, (i + 1) * L, 0], [[0, 17], [L, 17]], 9, { caps: true }); if (i % 2) k.paint(S.ink).push().move(0, i * L + 90, 17.4).text(String(i), 34, 0, 0, { weight: 5 }).pop(); }
  k.paint(S.dull).turned([0, -30, 0], [0, 12, 0], [[0, 8], [20, 20], [42, 20]], 9, { caps: true }); const m = footed(k.finish({ shade: .3, stand: true })); m.anchors.grip = [0, 1.15, 0]; return m;
}
/** Borrowed off a boat. It says so. */
export function battery(): Mesh {
  const k = new Shop(524); k.paint(paint(0x26282c)).block(330, 190, 172, 0, 0, 0, { r: 10, b: 5 }).paint(paint(0x3a3d42)).block(336, 26, 178, 0, 190, 0, { r: 8, b: 4 }); for (const [x, c] of [[-120, 0xb4553f], [120, 0x23262b]] as const) { k.paint(S.dull).turned([x, 214, 0], [x, 240, 0], [[0, 12], [26, 10]], 10, { caps: true }); k.paint(paint(c)).wire([[x, 236, 0], [x, 262, 40], [x * .6, 210, 130], [x * .5, 60, 190], [x * .4, 8, 300]], 6, 6); }
  k.paint(card(0xe9dfc6)).push().move(0, 0, 86.4).fill(oblong(230, 74, 3, 1, 0, 104), .2).paint(S.ink).text('OTHERWISE', 25, 0, 102, { weight: 4, hand: .4, z: .5 }).text('put it back', 15, 0, 78, { weight: 2, hand: .8, z: .5 }).pop(); k.light(150, 200, 90, { c: 0x9fe0a0, r: .5, p: .1, name: 'battery' });
  return footed(k.finish({ shade: .5, stand: true }));
}
/** A handle, a drum and a small bulb. It's for the radio. */
export function dynamo(): Mesh {
  const k = new Shop(525), G = paint(0x4a5a4c); k.paint(G).block(150, 120, 96, 0, 0, 0, { r: 10, b: 6 }).paint(S.dull).turned([75, 66, 0], [104, 66, 0], [[0, 20], [29, 14]], 12, { caps: true }).paint(card(0xe9dfc6)).push().move(-6, 0, 48.6).fill(oblong(96, 34, 2, 1, 0, 60), .2).paint(S.ink).text('EMERGENCY', 12, 0, 56, { weight: 1.8, z: .5 }).pop();
  return footed(k.finish({ shade: .5, stand: true }));
}
/** What goes round on the side of it. The axle's where it's pinned, and runs along x. */
export function dynamoArm(): Mesh {
  const k = new Shop(543); k.paint(S.dull).turned([-2, 0, 0], [12, 0, 0], [[0, 16], [14, 13]], 12, { caps: true }).block(10, 118, 16, 3, -8, 0, { r: 3, b: 2 }).paint(S.handled).turned([2, 102, 0], [62, 102, 0], [[0, 12], [30, 15], [60, 12]], 10, { caps: true });
  const m = footed(k.finish({ shade: .4 })); m.anchors.grip = [.034, .102, 0]; return m;
}
/** The same for a winch: an arm off a truck, and a handle somebody whittled for it. */
export function winchArm(): Mesh {
  const k = new Shop(542), I = paint(0x4d565a, .06); k.paint(I).turned([-30, 0, 0], [30, 0, 0], [[0, 40], [60, 40]], 14, { caps: true }).turned([0, 0, 0], [0, 300, 200], [[0, 21], [360, 17]], 8, { caps: true }).turned([-20, 300, 200], [22, 300, 200], [[0, 28], [42, 28]], 12, { caps: true }).paint(wood(0x8d6a46)).turned([20, 300, 200], [250, 300, 200], [[0, 20], [14, 25], [120, 28], [214, 25], [230, 16]], 12, { caps: true });
  const m = footed(k.finish({ shade: .4 })); m.anchors.grip = [.13, .3, .2]; return m;
}
/** Galvanized, with a lid that has been driven over. */
export function trashCan(): Mesh {
  const k = new Shop(526), Z: Paint = { c: 0xa9b0ae, m: M.metal, vary: .06 }; k.paint(Z).spin([[1e-3, 0], [205, 0], [212, 14], [236, 560], [246, 572], [246, 592], [232, 592], [226, 566]], 22, { caps: false }); k.paint({ c: 0x5d6462, m: M.metal, vary: .05 }); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); k.wire([[c * 212, 60, s * 212], [c * 233, 520, s * 233]], 5, 4); }
  k.push().move(24, 602, -10).roll(.1).paint(Z).spin([[256, -8], [258, 4], [240, 18], [120, 44], [1e-3, 52]], 22).paint({ c: 0x5d6462, m: M.metal, vary: .05 }).wire([[-50, 46, 0], [-46, 84, 0], [0, 94, 0], [46, 84, 0], [50, 46, 0]] as V3[], 8, 6).pop(); return footed(gather([k.finish({ shade: .6, stand: true })], { shade: 0 }));
}

// ---- the shelf under the river: five things nobody ever puts down anywhere else
/** Off Ari's keyboard. It's the one that got used most. */
export function keycap(): Mesh {
  const k = new Shop(530), C = paint(0xd6cbb0, .02), ring = (r: number, y: number, z = 0): V3[] => oblong(r, r, r * .14, 3, 0, 0).map(([x, q]): V3 => [x, y, -q + z]); k.fine(30).paint(C).loft([ring(300, 0), ring(300, 24), ring(206, 172, -14)]).fine(0);
  k.paint({ ...C, c: 0xe2d8c0 }).loft([ring(206, 172, -14), ring(188, 168, -14), ring(20, 156, -14)]); k.paint(S.ink).push().move(0, 173, -14).pitch(-Math.PI / 2).text('N', 104, 0, -46, { weight: 17, z: 0 }).pop(); return footed(k.finish({ shade: .5 }));
}
/** One word, and it was right. */
export function softSign(): Mesh {
  const k = new Shop(531), WHITE = paint(0xd3cab0, .06); k.paint(wood(0x75664f)).block(74, 760, 74, 0, -620, -40, { r: 4, b: 2 }).paint(WHITE).plate(oblong(760, 300, 6, 1), 18, { bevel: 2 }).paint(paint(0x2c3b45)).text('SOFT', 150, 0, -72, { weight: 28, z: 19 }); return footed(k.finish({ shade: .5 }));
}
/** Third one down. It has a label on it, and the label's right as well. */
export function blueDrawer(): Mesh {
  const k = new Shop(532), B = { ...paint(0x3f6a86, .05), m: M.metal }, IN = { ...paint(0x8c9698, .04), m: M.metal }, w = 420, h = 190, d = 300; k.paint(B).plate(oblong(w, h, 6, 2, 0, h / 2), 12, { z: d / 2, bevel: 2 }); k.paint(IN).block(w - 40, 6, d, 0, 0, 0).block(6, h - 50, d, -(w - 40) / 2, 0, 0).block(6, h - 50, d, (w - 40) / 2, 0, 0).block(w - 40, h - 50, 6, 0, 0, -d / 2);
  k.paint(card(0xe9dfc6)).fill(oblong(150, 44, 2, 1, 0, 132), d / 2 + 13).paint(S.ink).text('HANDS (L)', 22, 0, 124, { weight: 3, z: d / 2 + 13.4 }).paint(S.dull).turned([-58, 72, d / 2 + 34], [58, 72, d / 2 + 34], [[0, 8], [116, 8]], 8, { caps: true }).block(10, 14, 26, -54, 65, d / 2 + 20).block(10, 14, 26, 54, 65, d / 2 + 20);
  // All of them the same way around.
  for (let i = 0; i < 7; i++) { const x = -156 + i * 52, z = -70 + (i * 61 % 120), a = -.5 + (i * 37 % 10) * .1; k.push().move(x, 96 + i % 3 * 26, z).turn(a).pitch(-.9 + i % 4 * .22); k.paint(S.bright).block(46, 64, 20, 0, -52, 0, { r: 8, b: 3 }).block(26, 60, 18, 0, -108, 0, { r: 6, b: 2 }); for (let f = 0; f < 4; f++) k.paint(f % 2 ? S.steel : S.bright).turned([-17 + f * 11.4, 8, 0], [-20 + f * 13, 66 - Math.abs(f - 1.6) * 7, 14], [[0, 5.4], [56, 4]], 7, { caps: true }); k.paint(S.steel).turned([24, -30, 0], [50, 14, 12], [[0, 6], [46, 4.4]], 7, { caps: true }).pop(); }
  return footed(k.finish({ shade: .6, crease: 40 }));
}
/** Off the side of a truck. There was another word. */
export function soonerBoard(): Mesh {
  const k = new Shop(533), CREAM = paint(0xe4d9bc, .06), INK = paint(0x2a3338); k.paint(CREAM).plate(oblong(900, 270, 5, 1), 16, { bevel: 2 }).paint(INK).text('STATION', 78, 0, 26, { weight: 15, z: 17 }).text('SAME AS THE BUS.', 42, -418, -78, { weight: 7, align: 'left', z: 17 }); k.paint({ ...CREAM, c: 0xf2ecd8 }).fill([[196, -92], [424, -86], [418, -24], [202, -28]], 17.6).paint(S.steel); for (const x of [-430, 430]) for (const y of [-116, 116]) k.turned([x, y, 14], [x, y, 20], [[0, 6], [5, 6]], 8, { caps: 'last' }); return footed(k.finish({ shade: .4 }));
}
/** Left foot. There's no use looking for the other one; somebody's wearing it. */
export function oneShoe(): Mesh {
  const k = new Shop(534), RED = { ...paint(0xc65a3c, .05), m: M.cloth }, PALE = card(0xeee4cc);
  // Sole, then the upper, front to back, open at the top.
  const plan: V2[] = [[-150, 0], [-142, 42], [-90, 52], [-20, 46], [50, 58], [112, 56], [150, 28], [156, 0], [150, -30], [108, -56], [46, -58], [-20, -48], [-90, -52], [-142, -42]], foot = (s: number, y: number, dx = 0): V3[] => plan.map(([x, z]): V3 => [x * s + dx, y, -z * s]);
  k.fine(40).paint(PALE).loft([foot(1.02, 0), foot(1.06, 8), foot(1.05, 30), foot(1, 34)]).fine(24); const rise = (x: number) => x > 40 ? 62 - (x - 40) * .24 : 62 + (40 - x) * .28, top = (s: number, up: number): V3[] => plan.map(([x, z]): V3 => [x * (s * .9 + .06) - 8, 34 + (rise(x) - 6) * up, -z * s]);
  k.paint(RED).loft([foot(1, 34), top(.98, .5), top(.86, .86), top(.62, 1.02)]); k.paint({ ...PALE, c: 0xd7cba8 }).loft([top(.62, 1.02), top(.55, .8), top(.5, .5)]);
  for (let i = 0; i < 4; i++) { const x = -26 + i * 30, y = 34 + (rise(x) - 6) * 1.0; k.paint(PALE).wire([[x - 6, y - 10, 38], [x, y + 5, 14], [x + 4, y + 5, -14], [x + 8, y - 10, -38]], 4.2, 5); } k.wire([[-30, 98, 0], [-54, 120, 22], [-78, 96, 40], [-60, 78, 56]], 3.4, 5).wire([[-30, 98, 0], [-52, 118, -26], [-92, 98, -34], [-96, 62, -58]], 3.4, 5);
  // It is full of sand, and some of it's still coming out.
  k.paint({ c: 0xd9c08a, m: M.ground, vary: .1 }).loft([top(.54, .82), top(.36, .94), top(.06, 1)]); for (let i = 0; i < 9; i++) k.block(5, 4, 5, -120 - i * 9, -8 - i * 21, 30 - i * 3, { r: 1, b: .5 }); return footed(k.finish({ shade: .5 }));
}
