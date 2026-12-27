// Who is in for work, and how far along they are. One piece to a bay, set down
// where it belongs, so that each can be sent away without troubling the others.
import { Kit, weld, type Mesh, type V3 } from '../../kit.ts';
import { LAND } from '../../../core/places.ts';
import type { Options } from '../index.ts';
import { P } from '../palette.ts';
import { Q, hash, rod, scrawl, slab2, trestle } from './bits.ts';
import { dolly } from './bays.ts';
import { hallFills } from './frame.ts';
import { yardFills } from './ground.ts';
import { HALL_EYES, hallShade, settle } from './light.ts';
import { float, floatplane, floatplaneProp, wing, type Craft } from './plane.ts';
import { CRAFT, CRAFT_TURN, Y, flag, fourUse, num, yearOf } from './plan.ts';

/** Set a finished piece down somewhere. `name` says what its own places are called once it is there. */
export function stand(m: Mesh, [x, y, z]: V3, ry: number, name: (s: string) => string = s => s): Mesh {
  const c = Math.cos(ry), s = Math.sin(ry), P = m.position, N = m.normal, mv = ([a, b, d]: V3): V3 => [a * c + d * s + x, b + y, -a * s + d * c + z];
  for (let i = 0; i < P.length; i += 3) { const a = P[i], d = P[i + 2]; P[i] = a * c + d * s + x; P[i + 1] += y; P[i + 2] = -a * s + d * c + z; }
  for (let i = 0; i < N.length; i += 4) { const a = N[i], d = N[i + 2]; N[i] = Math.round(a * c + d * s); N[i + 2] = Math.round(-a * s + d * c); }
  m.anchors = Object.fromEntries(Object.entries(m.anchors).map(([k, v]) => [name(k), mv(v)])); m.marks = Object.fromEntries(Object.entries(m.marks).map(([k, v]) => [name(k), { ...v, at: mv(v.at), face: v.face + ry }]));
  for (const l of m.lights) l.at = mv(l.at); for (const f of m.floors) { [f.x, , f.z] = mv([f.x, 0, f.z]); f.ry += ry; f.y += y; if (f.y1 !== undefined) f.y1 += y; } for (const f of m.solids) { [f.x, , f.z] = mv([f.x, 0, f.z]); f.ry += ry; f.y0 += y; f.y1 += y; }
  return m;
}

type Job = [kind: Craft, stage: number];
/** What was on the books, bay by bay. The last line that is not later than the year. */
const BOOKS: [year: number, one: Job, two: Job, three: Job][] = [
  [0, ['duster', 0.27], ['survey', 0.92], ['mail', 0.87]],
  [1, ['survey', 0.36], ['duster', 0.93], ['mail', 0.6]],
  [4, ['mail', 0.3], ['survey', 0.88], ['duster', 0.72]],
  [9, ['duster', 0.5], ['mail', 0.93], ['survey', 0.33]],
  // Wren has one afternoon for pins, fittings and Hollis's signature.
  // Both engines are installed. The open cowls close on sign-off.
  [18, ['duster', 0.94], ['mail', 0.93], ['survey', 0.2]],
  [24, ['survey', 0.46], ['duster', 0.94], ['mail', 0.31]],
];
const job = (year: number, bay: 1 | 2 | 3): Job => { let b = BOOKS[0]; for (const q of BOOKS) if (q[0] <= year) b = q; return b[bay] as Job; };

/** An aeroplane with its nose to the aisle, on its dolly if it has floats to put on one. */
function parked(bay: 1 | 2 | 3 | 4, o: Options, dolly = true): Mesh[] {
  const [x, y, z] = CRAFT[`bay${bay}`], at: V3 = [x, dolly ? y : Y, z], name = (s: string) => `bay${bay}.` + s.replace(/^craft\./, ''), s = Number(o.stage);
  return [stand(floatplane(o), at, CRAFT_TURN, name), ...(s >= 0.8 ? [stand(floatplaneProp({ dull: s < 0.96, turn: 0.3 * bay, hold: o.hold }), [x, at[1] + 2, z + 3.2], CRAFT_TURN, id => `bay${bay}.` + (id === 'prop.hold' ? 'hold' : 'blade'))] : [])];
}
/** Chocks, and nothing between them. */
function gone(bay: 1 | 2 | 3 | 4): Mesh { const k = new Kit(70 + bay), [x, , z] = CRAFT[`bay${bay}`]; k.ground(Y, 0.8, 0.6); for (const s of [-1, 1]) k.at(x + s * 0.5 + 0.2, Y, z + 0.6 + s * 0.2, s * 0.5, k => slab2(k.paint(P.mustard), [[-0.12, 0], [0.12, 0], [-0.1, 0.13]], -0.1, 0.2)); k.paint(P.rope).sag([x - 0.3, Y + 0.1, z + 0.4], [x + 0.7, Y + 0.1, z + 0.8], 0.09, 0.006, 5, 3); return k.build(); }
const lit = (o: Options | undefined, parts: Mesh[]): Mesh => settle(parts.length > 1 ? weld(parts) : parts[0], { fills: hallFills(o), dim: hallShade, eyes: HALL_EYES, floor: Y });

/** Signed for, and out in the daylight. One waits on the launching rails, one on the painted compass so that its owner can get all the way round. */
const AWAY: Partial<Record<1 | 2 | 3, readonly [at: V3, heading: number, gauge: number]>> = { 1: [[-262.7, Y, -6.4], 100, 1.43], 2: [[-261.2, Y + 0.03, LAND.slipway.z], 90, 1.25] };
function outside(n: 1 | 2 | 3, o: Options): Mesh | null {
  const spot = AWAY[n]; if (!spot) return null; const [[x, y, z], heading, gauge] = spot, ry = (90 - heading) * Math.PI / 180, k = new Kit(80 + n); k.ground(Y, 0.8, 0.6); k.at(x, y, z, ry, k => dolly(k, gauge));
  return settle(weld([k.build(), stand(floatplane(o), [x, y + 0.26, z], ry, s => `bay${n}.` + s.replace(/^craft\./, '')), stand(floatplaneProp({ turn: 0.9 }), [x + 3.2 * Math.cos(ry), y + 2.26, z - 3.2 * Math.sin(ry)], ry, () => `bay${n}.blade`)]), { floor: Y, panes: [], base: 1, fills: yardFills(1), glow: 0.8 });
}
const bay = (n: 1 | 2 | 3) => (o?: Options): Mesh => {
  const year = yearOf(o, 0), [kind, stage] = job(year, n), there = num(o, 'bays', 3, 0, 4) >= n;
  const out = there && flag(o, 'out', false), ready = out || flag(o, 'done', false);
  const progress = ready ? 1 : num(o, 'stage', stage, 0, 1);
  const plane: Options = { kind, stage: progress, hold: year === 18 && n < 3 && progress >= .8 && progress < .965 };
  if (there && !out) return lit(o, parked(n, plane));
  const bare = lit(o, [gone(n)]), away = out && o?.lamps !== 'low' ? outside(n, plane) : null; return away ? weld([bare, away]) : bare; // by the time the lamps go down it has flown
};
/** Bay One. In eighteen years it has mostly been yellow. */
export const craftYellow = bay(1);
/** Bay Two. Whatever is nearly somebody's. */
export const craftIsland = bay(2);
/** Bay Three. */
export const craftMail = bay(3);
/** Bay Four, on the years there is one. */
export function craftFour(o?: Options): Mesh {
  const use = fourUse(o), year = yearOf(o), k = new Kit(74); k.ground(Y, 0.8, 0.6);
  if (use === 'busy') {
    // The fourth crew is covering the last wing. Look through the empty
    // engine mount and you can see the firewall. A job card hangs from it.
    const [x, y, z] = CRAFT.bay4;
    k.at(x, y + 2, z + 2.66, 0, k => {
      k.paint(P.rope).sag([-.07, .31, 0], [.07, .31, 0], .095, .005, 6, 3);
      k.push().move(0, .215, 0).roll(-.12).turn(.16);
      k.paint({ ...P.paper, c: 0xe6c489 }).box(.16, .21, .004, 0, -.21, 0);
      k.paint(Q.wineIron).box(.16, .025, .005, 0, -.052, 0);
      k.move(0, -.079, .002); scrawl(k, .12, 5, .019);
      k.anchor('bay4.tag', 0, -.033, 0).pop();
    });
    return lit(o, [...parked(4, { kind: 'duster', stage: .46 }), k.build()]);
  }
  if ((use === 'idle' || use === 'shut') && year < 1) { // one shoe on
    k.at(-306.3, Y + 0.74, -28.35, CRAFT_TURN, k => float(k, { ...P.alloy, c: 0xa3aaa6, vary: 0.05 }, 0.8, null, 0)); for (const z of [-30.2, -26.6]) k.at(-306.3, Y, z, 0, k => { trestle(k, 0.9, 0.7); k.paint(Q.brown).box(0.5, 0.05, 0.2, 0, 0.7, 0); }); k.solid(0.8, 6.2, -306.3, -28.2, Y, 1.4); k.anchor('bay4.float', -306.3, Y + 1.4, -27.6);
    return lit(o, [...parked(4, { kind: 'mail', stage: 0.93, feet: 'one', wait: false }), k.build()]);
  }
  if (use === 'idle' && year < 2) { // no wings on, and one of them in the way
    k.push().move(-306.75, Y - 2.16, -30.6); wing(k, 1, 0.55); k.pop(); for (const z of [-30.1, -26.4]) k.at(-306.3, Y, z, 0, k => trestle(k, 1.5, 0.76)); k.solid(1.7, 5.2, -306.3, -28.0, Y, 1.0); for (let i = 0; i < 3; i++) { k.paint(P.rope); rod(k, [-305.6, Y + 0.7, -29.6 + i * 1.4], [-305.6 + hash(i) * 0.1, Y + 0.3, -29.6 + i * 1.4], 0.005, 3); }
    return lit(o, [...parked(4, { kind: 'duster', stage: 0.64, wings: false, feet: 'none' }, false), k.build()]);
  }
  return lit(o, [gone(4)]);
}
