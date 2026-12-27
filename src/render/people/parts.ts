// The words the moving parts share.
import { clamp, mix, qmix, type Arr } from './rig.ts';
import type { Hold } from './mitts.ts';

/** What a trunk can do. The pelvis first: where it is, which way it faces. Then the chest on the pelvis, the head, the shoulders. */
export const X = 0, Y = 1, Z = 2, YAW = 3, PITCH = 4, ROLL = 5, BEND = 6, TWIST = 7, SIDE = 8, TURN = 9, NOD = 10, TILT = 11, LEVEL = 12, UPL = 13, UPR = 14, FOL = 15, FOR = 16, SPIN = 17, NC = 18;
/** What a face can do. */
export const JAW = 0, WIDE = 1, SMILE = 2, BROW = 3, FROWN = 4, WORRY = 5, LID = 6, SQUINT = 7, LIP = 8, NF = 9;
/** An arm's intention: wrist from the shoulder, which way the elbow goes, how the hand lies, six curls. */
export const GOAL = 16;
/** A leg's: ankle, turn, toe, how firmly it is on the floor, which way the knee goes. */
export const LEGN = 12;

/** From one intention to another by way of an arc about the shoulder. o may be a. */
export function arc(o: Arr, a: Arr, b: Arr, t: number): void {
  if (t <= 0) { if (o !== a) o.set(a); return; } if (t >= 1) { o.set(b); return; }
  const la = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1e-6, lb = Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]) || 1e-6, d = clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb), -1, 1), g = Math.acos(d), l = mix(la, lb, t); let p = 1 - t, q = t;
  if (g > 0.02 && g < 3) { const s = Math.sin(g); p = Math.sin(g * (1 - t)) / s; q = Math.sin(g * t) / s; } p *= l / la; q *= l / lb; for (let i = 0; i < 3; i++) o[i] = a[i] * p + b[i] * q;
  for (let i = 3; i < 6; i++) o[i] = mix(a[i], b[i], t); qmix(o, 6, a, 6, b, 6, t); for (let i = 10; i < GOAL; i++) o[i] = mix(a[i], b[i], t);
}
/** Something outside the body that a hand or an eye is about. In root space, refreshed every frame by whoever owns the scene. */
export interface Aim { on: boolean; p: Arr }
export const aim = (): Aim => ({ on: false, p: new Float64Array(3) });
export type HeldKind = 'page' | 'tray' | 'tool' | 'pen' | 'cup' | 'small' | 'hook' | 'palm' | 'box';
export interface Held {
  /** Where the torn edge lies from the wrist, after fitting the fingers to the bread. */
  bite?: Arr;
  kind: HeldKind; curl: Hold; /** how far the fingers bend round this very thing, if anybody has tried */ close?: Arr | null; /** needs the other hand too */ both: boolean; /** a ticket: held by its end, between thumb and finger */ slip: boolean; /** hangs straight down from the hand, however that is turned */ plumb: boolean; /** how far its middle is to one side of where it was made round */ side: number; /** half its width, metres; for a page, half the way from one hand to the other */ half: number; /** how far its working end is from the hand, along the thumb side; for a page, how far along the hand its edge lies, in millimetres of a hand 190 long */ tip: number }
