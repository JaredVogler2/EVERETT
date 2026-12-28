// From the spit, the back row is about five pixels high. Preserve gaps
// between families, the slope of shoulders and the lights above their heads.
import { bits } from '../../core/dice.ts';
import { LAND } from '../../core/places.ts';
import { Kit, M, type Bed } from '../kit.ts';

export const NORTH = 11, SOUTH = 49;
/** The same sand profile for the visible island and the depth underneath
 * the water. Other crossings have a clear channel here. */
export function profile(top = .44) {
  const wide = (v: number) => 8.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, .05 + v * .9))) ** .55 * (1 + .1 * Math.sin(v * 9));
  const mid = (v: number) => LAND.spit.x + 1.1 * Math.sin(v * 4.2) - .9 * v;
  const sand = (u: number, v: number) => {
    // The south end runs into the hummock. The north end has open water
    // under it, so take it below the surface just beyond the gauge.
    const lip = Math.max(0, 1 - v * (SOUTH - NORTH) / 1.45) * Math.max(0, 1 - u * u);
    return top - .66 * Math.abs(u) ** 1.9 - .12 * Math.abs(v - .5) ** 2 * 4 - Math.max(0, top) * lip;
  };
  return { wide, mid, sand };
}

/** Bed texels use the range −2.6 to +.8 m in land/chart.ts. Work on a
 * copy so we can lift the temporary island out again at the next cut. */
export function shoal(chart: Bed): Bed {
  const { x0, z0, w, h, size } = chart, data = chart.data.slice(), { wide, mid, sand } = profile();
  for (let j = Math.max(0, Math.ceil((NORTH - z0) / size)); j < h && z0 + j * size <= SOUTH; j++) {
    const v = (z0 + j * size - NORTH) / (SOUTH - NORTH), reach = wide(v), x = mid(v);
    for (let i = Math.max(0, Math.ceil((x - 2 * reach - x0) / size)); i < w && x0 + i * size < x + 2 * reach; i++) {
      const at = j * w + i, y = sand((x0 + i * size - x) / reach, v);
      data[at] = Math.max(data[at], Math.round((y + 2.6) / 3.4 * 255));
    }
  }
  return { ...chart, data };
}

export type Bank = 'yard' | 'town';
export interface Listener {
  x: number; y: number; z: number; face: number; tall: number; wide: number;
  light: boolean; phase: number; reach: number; delay: number; tint: number; cut: number;
}

// The first four poses have a free shoulder for the moving arm. Choose
// before the camera arrives so the light stays in the same hand at any
// distance. Leave space between repeats, including in the other row.
function fit(people: Listener[], x: number, z: number, light: boolean, preferred: number) {
  const room = [4, 4, 4, 4];
  for (const q of people) {
    if (q.light !== light || Math.abs(q.z - z) > 2 || Math.abs(q.x - x) > 2) continue;
    const d = (q.x - x) ** 2 + (q.z - z) ** 2;
    if (d < room[q.cut % 4]) room[q.cut % 4] = d;
  }
  let best = preferred;
  for (let i = 0; i < 4; i++) if (room[i] > room[best]) best = i;
  return best + (light ? 0 : 4);
}

/** The front and back of each run of quay, leaving the slips, stairs and
 * gangways clear. One person steps away from the rest on Linus's other night. */
export function listeners(bank: Bank, count: number, apart: boolean): Listener[] {
  const yard = bank === 'yard', people: Listener[] = [];
  function add(x: number, z: number, pier: boolean, front: boolean, alone = false) {
    const i = people.length, random = (key: number) => bits(2110, bank, i, key) / 4294967296;
    x += (random(1) - .5) * (pier ? .24 : .31); z += (random(2) - .5) * (pier ? .28 : .22);
    const tall = alone ? 1.04 : random(3) < .13 ? .64 + .16 * random(4) : .87 + random(4) * .24;
    const face = Math.atan2(LAND.spit.x - x, LAND.spit.z - z) + (random(5) - .5) * .7;
    const light = alone || tall > .82 && random(7) < (pier ? .29 : front ? .64 : .3);
    const tint = random(11), reach = .65 + .35 * random(9), phase = random(8) * Math.PI * 2;
    const preferred = light ? Number(tint > .5) + 2 * Number(reach > .83) : Math.floor(phase * 2 / Math.PI);
    people.push({
      x, y: pier ? LAND.pierDeck : LAND.bankTop, z, face, tall, wide: tall * (.83 + .4 * random(6)),
      light, phase, reach, tint, cut: fit(people, x, z, light, preferred),
      delay: alone ? .48 : random(10) * .18 + Math.abs(z) * .0018,
    });
  }
  for (let row = 0; row < 2; row++) {
    const walk = (x: number, a: number, b: number, n: number) => {
      for (let i = 0; i < n; i++) add(x + row * (yard ? -.79 : 1.85), a + (b - a) * (i + .45 * row) / n, false, row === 0);
    };
    if (yard) {
      walk(-242, -43, -29, 18); walk(-241, -15.5, -14.5, 1); walk(-241, -11.95, -3, 12);
      walk(-241, 3.6, 20.5, 21); walk(-242, 22, 44.4, 27);
    } else {
      walk(214.7, -31, -21.6, 13); walk(214.7, -15.7, -3.3, 15);
      walk(214.7, 3.7, 25.4, 26); walk(214.7, 29.6, 56.8, 34);
    }
  }
  // Seen nearly end-on from the stage. Split the people either side of the plank.
  const n = count - people.length, head = yard ? -189 : 189;
  for (let i = 0; i < n; i++) {
    if (yard && apart && i === n - 1) { add(-242, -58, false, true, true); continue; }
    const d = (yard ? 47 : 24) * (i + .5) / n;
    add(head + (yard ? -d : d), d < 1 ? 2 : d > 8.8 && d < 13.3 ? .94 : 1.57, true, true);
  }
  return people;
}

/** Ink-dark trousers, shirt, collar and a head turned towards June. */
export function listener() {
  const k = new Kit(2111, 'exact');
  // At the other end of the Cut, spend the sides saved on trousers
  // on the turn of a sleeve and a distinct dark crown above the face.
  k.paint({ c: 0x302932, m: M.cloth });
  for (const x of [-.1, .1]) k.tube([[x * 1.25, 0, 0], [x, .86, 0]], t => .078 + .036 * t, 3, false);
  k.paint({ c: 0xb2aca4, m: M.cloth }).push().size(1, 1, .72)
    .lathe([[.198, .76], [.267, 1.07], [.237, 1.34], [.08, 1.466]], 4, 0, 0, 0, { caps: false }).pop();
  k.paint({ c: 0xb88462, m: M.skin }).lathe([[.063, 1.45], [.119, 1.615]], 4, 0, 0, .035, { caps: false });
  k.paint({ c: 0x42332b, m: M.cloth }).lathe([[.121, 1.61], [.015, 1.73]], 4, 0, 0, .035, { caps: false });
  return k.build();
}

/** Origin on the shoulder. The bent arm and its paper lamp turn together. */
export function lifted() {
  const k = new Kit(2112, 'exact');
  k.paint({ c: 0xac7c61, m: M.skin }).tube([[0, 0, 0], [0, .222, .204], [0, .58, .308]], .059, 3, false);
  k.paint({ c: 0xffbd6f, m: M.lamp, glow: .93 }).lathe([[.132, .26], [.155, .409], [.119, .531]], 4, 0, 0, .458);
  return k.build();
}
