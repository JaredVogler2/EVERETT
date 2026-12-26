// Bus transfers. A pad of them hung by the driver's knee, a different color for
// every day of the week, and most of them went home in people's coats. The
// backs were blank. What's on the backs now is somebody else's business.
import type { Options } from '../pieces/index.ts';
import { HANDS, written } from './hand.ts';
import { M, Shop, blend, circle, type Mesh, type V2, type V3 } from './shop.ts';

/** Millimetres. */
const W = 150, H = 82;
/** The color of whichever day each of them kept one from. */
const DAY: Record<string, number> = { nell: 0xbfd0d1, kit: 0xddc793, jo: 0xe2b3a4, ruth: 0xe9cf84, emmett: 0xded3b6, hollis: 0xc0cda6, wren: 0xe8b98a, etta: 0xcfbfd6 };
const dye = (c: number) => ({ c, m: M.paper, vary: 0 });
const dice = (s: string) => [...s].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7) % 97 / 97;

/** The back of one, lying at z. The front shows through a bit, the wrong way round. */
function back(k: Shop, who: string, text: string, hole: boolean, z = 0): void {
  const tint = DAY[who] ?? 0xdccba3, ghost = dye(blend(tint, 0x55503f, .15)), xs = [-W / 2, -50, -25, 0, 25, 50, W / 2], ys = [-H / 2, -20, 0, 20, H / 2], edge: V2[] = [];
  // Torn off against the bar. It has teeth, and it's never quite straight.
  for (let i = 0; i <= 16; i++) edge.push([-W / 2 + (i % 2 ? 1.5 : 0) + .5 * Math.sin(i * 1.7 + dice(who) * 6), H / 2 - i * H / 16]);
  const round: V2[] = [...edge, [W / 2, -H / 2], [W / 2, H / 2]], punched = hole ? [circle(4.1, 14, W / 2 - 15, -H / 2 + 13)] : [];
  k.score(xs, ys).paint(dye(tint)).fill(round, z, punched).paint(dye(blend(tint, 0xf4ecd8, .35))).fill(round, z, punched, { inside: true }); if (hole) k.paint(dye(blend(tint, 0xffffff, .55))).ink(punched[0], .5, { closed: true, z: z + .07 });
  // Hours down one side, and the number of the bus.
  k.paint(ghost); for (let i = 0; i <= 6; i++) k.ink([[W / 2 - 4, H / 2 - 5 - i * 12], [W / 2 - 23, H / 2 - 5 - i * 12]], .5, { z: z + .04, step: 30 }); for (const x of [4, 13.5, 23]) k.ink([[W / 2 - x, H / 2 - 5], [W / 2 - x, H / 2 - 77]], .5, { z: z + .04, step: 30 });
  for (const s of written('hollis', '6', 40, 56, 30).strokes) k.ink(s.map(([x, y]): V2 => [-x - 42, y + 2]), 5.5, { z: z + .04, step: 30 });
  k.paint(dye(blend(tint, 0x4a4436, .62))).text('NOT GOOD FOR A RETURN TRIP', 2.5, -4, -H / 2 + 4.6, { weight: .34, track: .5, z: z + .09 });
  if (!text) return; const q = written(who, text, W - 22, H - 25, 8.4), h = HANDS[who] ?? HANDS.you; k.paint(dye(h.ink)); for (const s of q.strokes) k.ink(s.map(([x, y]): V2 => [x, y + 4.2]), q.nib, { z: z + .14, soft: h.soft, step: 30 });
}
/** It's been in a pocket. One end of it has never lain flat since. */
const pocket = (who: string) => { const a = dice(who), up = 2.2 + 4 * a, other = 1 + 2 * dice(who + 'x'); return ([x, y, z]: V3): V3 => { const u = x / (W / 2), v = y / (H / 2); return [x, y, z + (u > 0 ? up : other) * u * u * (1 + .5 * u * v * (a > .5 ? 1 : -1)) + .5 * v * v]; }; };
export function transfer(o?: Options): Mesh {
  const who = String(o?.who ?? 'you'), k = new Shop(611); back(k, who, String(o?.text ?? ''), Number(o?.punched ?? 0) > 0);
  return k.finish({ bend: pocket(who), shade: .25, crease: 30 });
}
/** All of them, with a rubber band round. `n` is how many. */
export function transfers(o?: Options): Mesh {
  const n = Math.max(1, Math.min(9, Number(o?.n ?? 8))), who = String(o?.who ?? 'nell'), k = new Shop(612), days = Object.values(DAY), T = .9;
  // Nobody has squared them up.
  for (let i = 1; i <= n + 4; i++) k.push().move((k.rand() - .5) * 5, (k.rand() - .5) * 4, -i * T - .2).roll((k.rand() - .5) * .05).paint(dye(blend(days[(i * 3) % days.length], 0x8a7a5c, .12))).block(W, H, T * .82, 0, -H / 2, 0, { r: .1, b: .1, n: 1 }).pop();
  back(k, who, String(o?.text ?? ''), false); const deep = (n + 5) * T;
  k.paint({ c: 0x9c5a3c, m: M.paint, vary: .05 }); for (const [x, a] of [[47, .03]] as const) k.push().move(x, 0, 0).roll(a).block(3.4, H + 2.4, .9, 0, -H / 2 - 1.2, .75, { r: .3, b: .25, n: 1 }).block(3.4, .9, deep + 1.2, 0, -H / 2 - 1.6, -deep / 2 + .5, { r: .2, b: .2, n: 1 }).block(3.4, .9, deep + 1.2, 0, H / 2 + .7, -deep / 2 + .5, { r: .2, b: .2, n: 1 }).pop();
  return k.finish({ shade: .5, crease: 30 });
}
