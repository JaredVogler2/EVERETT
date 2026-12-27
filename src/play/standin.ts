// Stand-ins, so that scenes can be blocked before the cast arrives. Not used
// in the finished game unless a figure fails to build.
import { Group, Mesh, Vector3, type Object3D, type ShaderMaterial } from 'three';
import type { Look } from '../core/cast.ts';
import type { Figure, FigureOptions, Gait, Side, Stance } from '../render/people/types.ts';
import { Kit, type V3 } from '../render/kit.ts';
import { paintMaterial, toGeometry } from '../render/paint.ts';
import { ease, turnBy } from './pulse.ts';

let mat: ShaderMaterial | null = null;
const PACE: Record<Gait, number> = { stroll: 1.05, walk: 1.38, hurry: 1.95, run: 3.6, carry: 1.05, shuffle: .7, limp: .9 };
function dummy(l: Look, h: number) {
  const k = new Kit(3), w = .15 + l.build * .1; k.paint({ c: l.legsC, m: 5 }).lathe([[w * .5, 0], [w * .62, h * .2], [w * .85, h * .48]], 10); k.paint({ c: l.topC, m: 5 }).lathe([[w, h * .46], [w * 1.12, h * .62], [w * 1.05, h * .78], [w * .4, h * .83]], 12);
  k.paint({ c: l.skin, m: 6 }).ball(h * .056, h * .072, h * .062, 0, h * .915, .01, 12, 9).ball(.016, .02, .03, 0, h * .905, h * .066, 6, 5); k.paint({ c: l.hair, m: 5 }).ball(h * .062, h * .06, h * .064, 0, h * .945, -.012, 12, 8);
  k.paint({ c: 0x16110f, m: 3 }); for (const s of [-1, 1]) k.ball(.009, .011, .006, s * .028, h * .925, h * .06, 6, 5); k.paint({ c: l.feetC, m: 0 }); for (const s of [-1, 1]) k.soft(.09, .08, .24, s * .07, 0, .04, .02); return k.build();
}
export function makeStandin(o: FigureOptions): Figure {
  mat ??= paintMaterial(); const kid = o.age < 18 ? .42 + .58 * Math.min(1, (o.age + 1) / 18) : 1, h = o.look.h * kid, root = new Group(), body = new Group(), mesh = new Mesh(toGeometry(dummy(o.look, h)), mat); mesh.castShadow = mesh.receiveShadow = true; body.add(mesh); root.add(body);
  let face = 0, want = 0, sink = 0, path: Vector3[] = [], i = 0, v = 0, t = o.seed % 7, held: Object3D | null = null, saying = 0; const hand = new Group(); hand.position.set(-.24, h * .55, .22); body.add(hand);
  const drop = (s: Stance, seat = 0) => s === 'sit' || s === 'drive' || s === 'perch' ? h * .47 - seat : s === 'lie' ? h * .8 : s === 'kneel' ? h * .25 : 0;
  return {
    root, height: h, get walking() { return path.length > 0; },
    bite(paper) {
      body.add(paper);
      paper.position.set(0, h * .89, h * .062 + .01);
      paper.rotation.set(Math.asin(.6), -Math.PI / 2, 0);
      paper.rotateX(-Math.PI / 2);
      paper.translateX(.023);
    },
    place(at, f, s = 'stand', seat = 0) { root.position.copy(at); face = want = f; sink = drop(s, seat); path = []; }, stance(s, seat = 0) { sink = drop(s, seat); },
    walk(p, g: Gait = 'walk', mps) { path = p.map(x => x.clone()); i = 0; v = mps ?? PACE[g]; let l = 0; for (let j = 1; j < p.length; j++) l += p[j].distanceTo(p[j - 1]); if (p.length) root.position.copy(p[0]); sink = 0; return l / v; },
    stop() { path = []; }, turn(f) { want = f; }, gaze() { }, act() { return 1; }, reach() { }, hold(_s: Side, thing) { if (held) hand.remove(held); held = thing; if (thing) hand.add(thing); },
    speak(s) { saying = s; }, mood() { },
    point(n, out = new Vector3()) { const y: Record<string, V3> = { eyes: [0, h * .925, .05], handL: [.24, h * .55, .22], handR: [-.24, h * .55, .22], chest: [0, h * .7, .08], pocket: [-.12, h * .52, .1], crown: [0, h, 0] }; return body.localToWorld(out.set(...y[n])); },
    update(dt) {
      t += dt; saying = Math.max(0, saying - dt); let left = v * dt, bob = 0;
      while (path.length && left > 0) { const to = path[i + 1]; if (!to) { path = []; break; } const d = to.distanceTo(root.position); if (d <= left) { root.position.copy(to); left -= d; i++; continue; } want = Math.atan2(to.x - root.position.x, to.z - root.position.z); root.position.lerp(to, left / d); left = 0; bob = Math.abs(Math.sin(t * v * 3)) * .04; }
      face += turnBy(face, want) * ease(9, dt); root.rotation.y = face; body.position.y += (-sink + bob + Math.sin(t * 1.4) * .004 + (saying > 0 ? Math.sin(t * 14) * .004 : 0) - body.position.y) * ease(12, dt);
    }, dispose() { mesh.geometry.dispose(); },
  };
}
