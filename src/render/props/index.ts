// Everything small enough to be handed to somebody.
import type { Mesh } from '../kit.ts';
import type { Options, Piece } from '../pieces/index.ts';
import { birdCrank, contestBird, contestBirdPart } from './birds.ts';
import { busBook, clipboard, handsBook, ledger, tally } from './books.ts';
import { coat, coatPile, satchel, sock, umbrella, hat } from './cloth.ts';
import { barbell, bikeBell, chalk, dominoes, eraser, keys, plate, printer, robot, robotArm, robotWheel, spool } from './club.ts';
import { glass, glassWater, mug, pencil, photo, tape } from './desk.ts';
import { heron, heronCam, heronKey, heronNeck, heronOld, heronOldNeck } from './heron.ts';
import { biscuitTin, cake, lunchTin, pie, sandwich, teaTowel, wateringCan, flour } from './kitchen.ts';
import { cabinet, crate, foldingChair, worksCase } from './joinery.ts';
import { lantern } from './lanterns.ts';
import { box, chair, chairTape, chart, drawing, drumkit, envelopes, flask, labels, letter, names, note, notebook, paper, parcel, postcard, sheet, shopping, tin } from './left.ts';
import { spinner, spinnerDrum, sticks, tuba, tubaCase, tuningFork, tuningHammer, piano } from './music.ts';
import { bayKey, mallet, punch, screwdriver, token, tokenTin, wrench } from './tools.ts';
import { copierSheet, envelope, folded, map, petition, sketchbook, strip, workOrder } from './paper.ts';
import { RIGS } from './rigs.ts';
import { about, gather, putDown } from './shop.ts';
import { thin } from './thin.ts';
import { brush, campStool, casePlayed, clarinet, clarinetCase, lineCoil, shoesOnPlank, tubaBag, tubaPlayed } from './band.ts';
import { battery, blueDrawer, cakeBox, cardTable, doorLever, doorPlank, dots, dots2, dynamo, dynamoArm, flaps, glim, keycap, nameTape, offer, oneShoe, plaque, pole, softSign, soonerBoard, timecard, trashCan, warp, winchArm } from './noon.ts';
import { transfer, transfers } from './transfers.ts';
import { arisGame, bedLamp, phone, phoneBase, pocketPhone, radioHandset } from './wired.ts';

const ALL: Record<string, Piece> = {
  heron, heronNeck, heronKey, heronCam, heronOld, heronOldNeck,
  hat, flour, piano,
  strip, sketchbook, workOrder, copierSheet, folded, petition, envelope, map,
  handsBook, tally, busBook, ledger, clipboard,
  pencil, tape, photo, mug, glass, glassWater,
  token, tokenTin, punch, bayKey, wrench, screwdriver, mallet,
  spinner, spinnerDrum, sticks, tuba, tubaCase, tuningHammer, tuningFork,
  lantern,
  sandwich, pie, cake, teaTowel, biscuitTin, lunchTin, wateringCan,
  sock, satchel, coat, coatPile, umbrella,
  phone, phoneBase, pocketPhone, radioHandset, bedLamp, arisGame,
  foldingChair, cabinet, crate, worksCase,
  robot, robotWheel, robotArm, printer, spool, barbell, plate, keys, bikeBell, dominoes, eraser, chalk,
  contestBird, contestBirdPart, birdCrank,
  letter, postcard, note, drawing, parcel, shopping, paper, flask, box, envelopes, names, sheet, notebook, labels, chairTape, chart, chair, tin, drumkit,
  battery, cakeBox, cardTable, dots, dots2, doorLever, doorPlank, dynamo, dynamoArm, winchArm, flaps, glim, nameTape, offer, plaque, pole, timecard, transfer, transfers, trashCan, warp, blueDrawer, keycap, oneShoe, softSign, soonerBoard,
  tubaPlayed, clarinet, casePlayed, brush, tubaBag, clarinetCase, shoesOnPlank, lineCoil, campStool,
  // What a scene calls some of them.
  hammer: tuningHammer, lamp0: o => lantern({ kind: 0, ...o }), lamp1: o => lantern({ kind: 2, ...o }), lamp2: o => lantern({ kind: 0, ...o }), lantern3: o => lantern({ kind: 3, ...o }),
};

/** The ones a scene is about. The rest are only what people happened to have on them. */
const HERO = new Set(['heron', 'heronNeck', 'heronKey', 'heronCam', 'heronOld', 'heronOldNeck', 'token', 'strip', 'sketchbook', 'handsBook', 'bayKey', 'spinner', 'spinnerDrum', 'lantern', 'contestBird', 'contestBirdPart', 'transfer', 'transfers']);
/** Played two meters from whoever is looking, and how much of it there may be. The last one is played by whoever is looking. */
const PLAYED: Readonly<Record<string, number>> = { tubaPlayed: 4900, clarinet: 4900, casePlayed: 4900, brush: 4900, drumkit: 9800 };
const span = (m: Mesh) => { let r = 0; for (let a = 0; a < 3; a++) { let lo = 1e9, hi = -1e9; for (let i = a; i < m.position.length; i += 3) { lo = Math.min(lo, m.position[i]); hi = Math.max(hi, m.position[i]); } r = Math.max(r, hi - lo); } return r * 1000; };
/** All of it, moving parts and all, at rest. */
function assembled(name: string, o?: Options): Mesh {
  const m = ALL[name](o), rig = RIGS[name + (o?.kind ?? '')] ?? RIGS[name]; if (!rig) return m;
  const parts = rig.parts.map(p => { const q = ALL[p.piece](o); for (let i = 0; i < q.position.length; i++) q.position[i] += p.at[i % 3]; return q; }); return { ...gather([m, ...parts], { shade: 0 }), anchors: m.anchors };
}
/**
 * Every one of them also takes `far: 1`, the same thing in a few hundred
 * triangles for a shelf or a crowd or the other side of a room, and `whole: 1`,
 * which leaves the moving parts on where they rest. Otherwise what comes back
 * has lost only the points nobody could miss with it in their hand. `down: 1`
 * is for a table instead of a hand: the origin is where it touches. `turn` is
 * how far round, in radians, `ahead` and `up` how far, in metres.
 * `staged()` works all this out for a scene.
 */
const finished = (name: string): Piece => asked => {
  const said = asked && asked.state === undefined && (asked.kit ?? asked.n) !== undefined ? { ...asked, state: asked.kit ?? asked.n } : asked;
  const o = said?.state === undefined ? said : { ...SAID[String(said.state)], ...said }, n = name === 'heron' && o?.state === 'old' ? 'heronOld' : name, m = o?.whole ? assembled(n, o) : ALL[n](o), hero = HERO.has(n); if (!m.anchors.rest) return m;
  const near = thin(m, hero ? 1200 : 300, { within: hero ? 0.04 : Math.min(1, Math.max(0.05, span(m) * (PLAYED[n] ? 0.0003 : 0.0008))), cap: PLAYED[n] ?? 3500 }), few = hero ? 1200 : 700, q = o?.far && near.index.length / 3 > few ? thin(m, few) : near; const set = o?.down ? putDown(q, PAGE.has(n) && upright(q)) : q; return o?.turn || o?.ahead || o?.up ? about(set, Number(o.turn ?? 0), Number(o.ahead ?? 0), Number(o.up ?? 0)) : set;
};
/** Something flat that's standing on its edge, and wants laying down. */
const upright = (m: Mesh) => { const lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (let i = 0; i < m.position.length; i += 3) for (const c of [0, 1]) { const v = m.position[i + 1 + c]; lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); } return hi[0] - lo[0] > hi[1] - lo[1]; };
/** What a scene calls the state of a thing, in the words the thing itself uses. A scene may also say how many (`n`) or which kit (`kit`). */
const SAID: Record<string, Options> = { open: { open: 1 }, shut: { open: 0 }, three: { holes: 3 }, still: { ripple: 0 }, ripple: { ripple: 1 }, palm: { down: 1 }, lit: { lit: 1 }, out: { lit: 0 } };
/** Mostly page. Held, they face you. Put down, they go on their backs. */
const PAGE = new Set(['strip', 'sketchbook', 'workOrder', 'copierSheet', 'folded', 'petition', 'envelope', 'map', 'handsBook', 'tally', 'busBook', 'ledger', 'clipboard', 'token', 'sheet', 'notebook', 'bayKey', 'keys', 'sock', 'wrench', 'punch', 'letter', 'postcard', 'note', 'drawing', 'names', 'transfer', 'transfers']);
export const PROPS: Record<string, Piece> = Object.fromEntries(Object.keys(ALL).map(n => [n, finished(n)]));
export * from './rigs.ts';
