// A pair of grab irons at the meeting edges. The same stock and the
// same holes on the sliding doors and the gates out by the tracks.
// +Z is out of the door. The top return of each handle is at Y zero.
import type { Kit } from '../../kit.ts';
import { P } from '../palette.ts';
import { Q } from './bits.ts';

export const GRAB = .25;
export function grab(k: Kit) {
  k.paint(Q.rust).box(.074, .288, .025, 0, -.24, .038);
  k.paint(P.iron).tube([[0, 0, .04], [0, 0, .128], [0, -.014, .143],
    [0, -.181, .143], [0, -.195, .128], [0, -.195, .04]], .012, 6, false);
  k.near(k => {
    for (const y of [.026, -.219]) {
      k.paint(Q.galv).push().move(0, y, .048).pitch(Math.PI / 2).cyl(.011, .009, 0, 0, 0, 6).pop();
    }
  });
}

export function padlock(k: Kit) {
  // The chain hangs on the top returns, at the back of the handles.
  // Turn alternate links about the tangent. Keep the last hole on
  // either side facing the door, so the iron passes right through it.
  const drop = .094, depth = .092;
  for (let i = -7; i <= 7; i++) {
    const t = i / 7;
    k.push().move(GRAB * t, -drop * (1 - t * t), depth)
      .roll(Math.atan(2 * drop * t / GRAB)).pitch(i % 2 ? 0 : Math.PI / 2)
      .paint(i === -3 ? Q.rust : i % 2 ? Q.galv : P.steel)
      .size(1.46, 1, 1).torus(.019, .0055, 0, 0, 0, 8, 4).pop();
  }
  // One leg of the bow goes through the middle link. The lock hangs
  // a little to the right, with two thin plates over the brass body.
  k.push().move(.023, -drop, depth).roll(-.09);
  k.paint(Q.galv).tube([[-.023, -.045, 0], [-.023, .001, 0], [-.016, .016, 0],
    [0, .021, 0], [.016, .016, 0], [.023, .001, 0], [.023, -.045, 0]], .0068, 6, false);
  k.paint(P.brass).box(.082, .068, .042, 0, -.106, 0);
  for (const y of [-.107, -.046]) k.paint(Q.steelRed).box(.084, .009, .044, 0, y, 0);
  k.near(k => {
    k.push().move(0, -.072, .021).pitch(Math.PI / 2);
    k.paint(Q.galv).cyl(.012, .003, 0, 0, 0, 8);
    k.paint(P.iron).box(.004, .002, .016, 0, .003, 0).pop();
  });
  k.pop();
}
