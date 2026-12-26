// Faces and bodies that act: lips that follow the words, eyes that look away to
// think and come back, blinks that never fall together, and moods that can be
// told from one another without looking at a picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { principal } from '../src/core/cast.ts';
import { B } from '../src/render/people/bones.ts';
import { body } from '../src/render/people/data.ts';
import { FEELS } from '../src/render/people/feel.ts';
import { makeFigure, type Person } from '../src/render/people/index.ts';
import { SHAPES, SHUT, sounds, spoken, utter, VOWEL_SHAPES } from '../src/render/people/speech.ts';

const somebody = (id: number, detail: 'near' | 'far' = 'far'): Person => { const c = principal(id)!; const f = makeFigure({ look: c.look, age: c.age, seed: c.id, detail }); f.place(new Vector3(), 0, 'stand'); return f; };
const LINES: [string, number][] = [
  ['Nine minutes over. Six for the 6:20.', 2.4], ['No.', .5], ['What?', .6], ['Mm.', .6], ['You held the boat for me, and I never even asked whose boat it was.', 4.2], ['Thank you. I’m sorry — I ought to have come sooner, but the bridge was up… and then it wasn’t.', 6],
  ['Bring me the big blue box, please, before Pim breaks it.', 3.2], ['Papa, my bird flew!', 1.6], ['It’s 1978, and that thing has 41 bolts in it!', 3.4], ['Who?', .4], ['Everybody comes back sometime, if somebody keeps the light on for them and doesn’t make a speech about it.', 7],
];

test('letters become the shapes a mouth makes of them', () => {
  const of = (w: string) => utter(w, 3), has = (w: string, ...want: string[]) => { const q = of(w), got = new Set(Array.from(q.shape).filter(x => x >= 0).map(x => SHAPES[x])); for (const x of want) assert.ok(got.has(x as never), `${w} needs ${x}, but has ${[...got].join(' ')} (${sounds(w)})`); };
  has('boat', 'p_b_m_21', 'ao_03', 'w_uw_07', 'd_t_n_19'); has('five', 'f_v_18', 'aa_02', 'y_iy_ih_ix_06'); has('moon', 'p_b_m_21', 'w_uw_07'); has('ship', 'sh_ch_jh_zh_16', 'p_b_m_21'); has('teeth', 'th_dh_17', 'y_iy_ih_ix_06'); has('light', 'l_14', 'aa_02'); has('bird', 'er_05'); has('keys', 'k_g_ng_20', 's_z_15');
  // Silent letters stay silent, and what is written alike is not always said alike.
  assert.equal(sounds('knee')[0], 'D'); assert.equal(sounds('lamb').at(-1), 'P'); assert.notEqual(sounds('though'), sounds('tough')); assert.equal(sounds('late').length, 3); assert.equal(sounds('walked').at(-1), 'D'); assert.equal(sounds('phone')[0], 'F'); assert.equal(spoken('6:20').trim(), 'six twenty'); assert.match(spoken('1978'), /nineteen seventy eight/);
});

test('a line is over when it is over, breathes where it should, and leans on the words that matter', () => {
  for (const [text, s] of LINES) for (const k of [.8, 1, 1.6]) {
    const q = utter(text, s * k); assert.ok(q.n > 0, text); assert.ok(q.end <= s * k + 1e-6, `${text}: ends at ${q.end} of ${s * k}`); assert.ok(q.lead > 0 && q.at[0] >= q.lead - 1e-6); for (let i = 1; i < q.n; i++) assert.ok(Math.abs(q.at[i] - q.at[i - 1] - q.len[i - 1]) < 1e-4, `${text}: a hole at ${i}`); for (let i = 0; i < q.n; i++) assert.ok(q.len[i] > 0 && q.firm[i] >= 0 && q.firm[i] <= 1.01 && q.jaw[i] <= 1);
    const quiet = q.stops.filter(x => x.len > 0).length, marks = (text.replace(/\d:\d/g, '').match(/[,.!?;:—…]+(?=.*[\p{L}\d])/gu) ?? []).length; assert.equal(quiet, marks, `${text}: ${quiet} pauses for ${marks} marks`); if (text !== 'Mm.') assert.ok(Math.max(...q.stress) > .9, `${text}: nothing in it is leant on`);
  }
  const long = utter(LINES[10][0], 7), short = utter('No.', 1); assert.ok(long.lead > .3 && short.lead < .15, 'a long line wants a breath first'); const slow = utter('Come here.', 9); assert.ok(slow.end < 1.6, 'nobody drawls because there is time');
});

test('lips meet for every b, m and p, and stay closed when the line is done', () => {
  const f = somebody(1), at = body().unitAt, dt = 1 / 60; for (const [text, s] of LINES.slice(4, 9)) {
    f.speak(s, .6, text); const q = utter(text, s, 1 + .10 * f.puppet.me.old, .6), seen: number[] = [], face = () => f.puppet.mind.face; let t = 0, open = 0, i = 0; const shut = Array.from(q.shape, (x, k) => x === SHUT ? k : -1).filter(k => k >= 0), best = new Map<number, number>();
    while (t < s + 1.2) { f.update(dt); t += dt; while (i + 1 < q.n && t >= q.at[i + 1]) i++; for (const k of shut) if (t > q.at[k] - .02 && t < q.at[k] + q.len[k] + .05) best.set(k, Math.max(best.get(k) ?? 0, face()[at['p_b_m_21']] - face()[at['jawOpen']])); let m = 0; for (let v = 0; v < VOWEL_SHAPES; v++) m = Math.max(m, face()[at[SHAPES[v]]]); open = Math.max(open, m); if (t > q.end + .4) seen.push(m + face()[at['jawOpen']]); }
    for (const k of shut) assert.ok((best.get(k) ?? 0) > .45, `${text}: the lips never met at ${q.at[k].toFixed(2)}, ${best.get(k)?.toFixed(2)}`); assert.ok(open > .5, `${text}: hardly opened, ${open}`); assert.ok(Math.max(...seen) < .06, `${text}: still mouthing after the end, ${Math.max(...seen)}`);
  } f.dispose();
});

const LOOK = new Vector3(.2, 1.6, 2.4);
/** How far off the thing they were told to look at the eyes are, in degrees. */
function off(f: Person): number { const { P, Q } = f.puppet.rig, e = B.eyeL * 4, p = B.eyeL * 3, x = 2 * (Q[e] * Q[e + 2] + Q[e + 3] * Q[e + 1]), y = 2 * (Q[e + 1] * Q[e + 2] - Q[e + 3] * Q[e]), z = 1 - 2 * (Q[e] * Q[e] + Q[e + 1] * Q[e + 1]), dx = LOOK.x - P[p], dy = LOOK.y - P[p + 1], dz = LOOK.z - P[p + 2]; return Math.acos(Math.min(1, (x * dx + y * dy + z * dz) / Math.hypot(dx, dy, dz))) * 180 / Math.PI; }

test('nobody stares, and whoever looked away to think is back to finish', () => {
  let thought = 0; for (const id of [1, 3, 9, 10, 4, 8]) {
    const f = somebody(id); f.gaze(LOOK); let run = 0, most = 0, on = 0, n = 0; for (let i = 0; i < 60 * 60; i++) { f.update(1 / 60); const d = off(f); n++; if (d < 7) { on++; run++; most = Math.max(most, run); } else run = 0; } assert.ok(most / 60 < 7.5, `${id} stared for ${(most / 60).toFixed(1)} s`); assert.ok(on / n > .5, `${id} hardly looks: ${(on / n).toFixed(2)}`);
    for (const [text, s] of [LINES[4], LINES[5], LINES[10], LINES[4], LINES[10]]) { f.speak(s, .6, text); const end = utter(text, s, 1 + .10 * f.puppet.me.old).end; let away = 0, last = 0, k = 0; for (let t = 0; t < end; t += 1 / 60) { f.update(1 / 60); if (off(f) > 7) away++; if (t > end - .35) { last += off(f); k++; } } if (away > 12) thought++; assert.ok(last / k < 9, `${id} finishes “${text.slice(0, 20)}…” looking ${(last / k).toFixed(0)} degrees past them`); for (let i = 0; i < 90; i++) f.update(1 / 60); } f.dispose();
  } assert.ok(thought >= 12, `only ${thought} of 30 lines were thought about`);
});

test('two people side by side never blink together', () => {
  const at = body().unitAt['eyeBlinkLeft'], crowd = [1, 3, 9, 10].map(id => somebody(id)), was = crowd.map(() => false), starts: number[][] = crowd.map(() => []); for (const f of crowd) f.gaze(LOOK); for (let i = 0; i < 60 * 90; i++) crowd.forEach((f, k) => { f.update(1 / 60); const shut = f.puppet.mind.face[at] > .5; if (shut && !was[k]) starts[k].push(i / 60); was[k] = shut; });
  starts.forEach((l, k) => { assert.ok(l.length > 12 && l.length < 75, `${k} blinked ${l.length} times in a minute and a half`); for (let j = k + 1; j < starts.length; j++) for (const a of l) for (const b of starts[j]) assert.ok(Math.abs(a - b) > .07, `${k} and ${j} at ${a.toFixed(2)}`); }); for (const f of crowd) f.dispose();
});

test('seven moods, and each of them shows in the face, the back, the hands and the pace', () => {
  const at = body().unitAt; for (const id of [3, 9, 10]) {
    const read = (feel: typeof FEELS[number] | null) => { const f = somebody(id); f.gaze(LOOK); if (feel) f.mood({ feel }); const o = new Float64Array(14); let n = 0; for (let i = 0; i < 240; i++) { f.update(1 / 60); if (i < 60) continue; n++; const w = f.puppet.mind.face, { P } = f.puppet.rig, u = f.puppet.u; [w[at['browInnerUp']], w[at['browDownLeft']], w[at['mouthSmileLeft']], w[at['mouthFrownLeft']], w[at['mouthPressLeft']], w[at['cheekSquintLeft']], Math.abs(w[at['browOuterUpLeft']] - w[at['browOuterUpRight']]), Math.abs(f.puppet.C[11]) * 2, (P[B.head * 3 + 2] - P[B.hips * 3 + 2]) / u * 5, (P[B.head * 3 + 1] - P[B.hips * 3 + 1]) / u * 6, (P[(B.clavL + 1) * 3 + 1] - P[B.chest * 3 + 1]) / u * 8, f.puppet.C[10] * 2, P[(B.clavL + 6) * 3 + 1] / u, P[(B.clavR + 6) * 3 + 1] / u].forEach((x, k) => { o[k] += x; }); } for (let k = 0; k < o.length; k++) o[k] /= n; f.dispose(); return o; };
    const all = [null, ...FEELS].map(x => [x ?? 'nothing', read(x)] as const); for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { let d = 0; all[i][1].forEach((x, k) => { d += (x - all[j][1][k]) ** 2; }); assert.ok(Math.sqrt(d) > .30, `${id}: ${all[i][0]} and ${all[j][0]} look alike, ${Math.sqrt(d).toFixed(2)}`); }
    const [, angry] = all[FEELS.indexOf('angry') + 1], [, sad] = all[FEELS.indexOf('grieving') + 1], [, glad] = all[FEELS.indexOf('glad') + 1]; assert.ok(angry[1] > .9 && sad[0] > .9 && glad[2] > .6); assert.ok(sad[9] < glad[9] - .1, 'grief is carried lower than joy');
  }
  // An angry turn is a short one.
  const time = (feel: typeof FEELS[number]) => { const f = somebody(3); f.mood({ feel }); for (let i = 0; i < 30; i++) f.update(1 / 60); f.turn(1.8); let t = 0; while (t < 5 && Math.abs(2 * Math.atan2(f.root.quaternion.y, f.root.quaternion.w) - 1.8) > .1) { f.update(1 / 60); t += 1 / 60; } f.dispose(); return t; }; assert.ok(time('angry') < time('grieving') * .75, `${time('angry')} against ${time('grieving')}`);
  // The numbers that scenes have used so far still say something.
  const f = somebody(1); f.mood({ ease: .4, joy: .8 }); for (let i = 0; i < 200; i++) f.update(1 / 60); assert.ok(f.puppet.mind.heart.w[FEELS.indexOf('glad')] > .4); f.mood({ ease: -.8, joy: -.05 }); for (let i = 0; i < 240; i++) f.update(1 / 60); assert.ok(f.puppet.mind.heart.w[FEELS.indexOf('worried')] > .4 && f.puppet.mind.heart.w[FEELS.indexOf('glad')] < .1); f.dispose();
});

test('nobody at a table eats in step with anybody else', () => {
  const up: number[][] = []; for (const id of [3, 8, 12, 14, 21, 10]) { const c = principal(id)!, f = makeFigure({ look: c.look, age: c.age, seed: c.id }); f.place(new Vector3(id, 0, 0), 0, 'sit'); f.act('eat', { loop: true }); const row: number[] = []; for (let i = 0; i < 60 * 24; i++) { f.update(1 / 60); if (i % 12 === 0 && i > 60) { const m = f.point('eyes')!, h = Math.min(f.point('handL')!.distanceTo(m), f.point('handR')!.distanceTo(m)); row.push(h < .2 ? 1 : 0); } } up.push(row); f.dispose(); }
  const at = up[0].map((_, i) => up.reduce((n, r) => n + r[i], 0)), share = at.reduce((a, b) => a + b, 0) / at.length / up.length; assert.ok(Math.max(...at) <= 4, `${Math.max(...at)} of ${up.length} at once`); assert.ok(at.filter(n => n >= 4).length < at.length * .06, `four or more at once in ${at.filter(n => n >= 4).length} of ${at.length} looks`); assert.ok(share > .08 && share < .4, `a hand is at the mouth ${(share * 100).toFixed(0)} % of the time`);
});
