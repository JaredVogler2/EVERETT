// How the director talks to a body. Implementations live beside this file.
import type { Object3D, Vector3 } from 'three';
import type { Look, Pronoun } from '../../core/cast.ts';

export type Side = 'L' | 'R';
export type Gait = 'stroll' | 'walk' | 'hurry' | 'run' | 'carry' | 'shuffle' | 'limp';
export type Stance = 'stand' | 'lean' | 'sit' | 'perch' | 'kneel' | 'crouch' | 'lie' | 'drive' | 'helm';
export type Doing =
  | 'idle' | 'talk' | 'listen' | 'nod' | 'shake' | 'shrug' | 'laugh' | 'sigh' | 'breathless' | 'wave' | 'point' | 'beckon' | 'palm' | 'clap' | 'tap' | 'watch' | 'fold' | 'hips' | 'hide'
  | 'give' | 'take' | 'accept' | 'pull' | 'push' | 'crank' | 'write' | 'type' | 'hammer' | 'wrench' | 'sand' | 'stir' | 'eat' | 'drink' | 'drum' | 'piano' | 'knock' | 'lift' | 'haul' | 'coil' | 'read' | 'sweep' | 'sleep'
  /** hop: on one leg, looking for the other sock (loop). signal: a flat raised palm, hold on. */
  | 'hop' | 'signal' | 'fairCrank'
  /** What a band does, by the beat (band.ts). The ones with `Rest` have it down on a knee, or loosely in both hands, and are for talking. Everybody who is in the middle of one is in the same bar. pianoLeft: with the left hand only. pianoRight: the tune and nothing under it, for somebody who has company; not by the beat. */
  | 'tuba' | 'tubaRest' | 'clarinet' | 'clarinetRest' | 'brushes' | 'brushesRest' | 'sing' | 'singRest' | 'pianoLeft' | 'pianoRight';
/** What somebody is going through, for a scene that knows. */
export type Feel = 'tired' | 'worried' | 'glad' | 'angry' | 'grieving' | 'embarrassed' | 'amused';
export type Grip = 'open' | 'rest' | 'fist' | 'pinch' | 'palm' | 'point' | 'wrap' | 'hook' | 'press' | 'cradle';

/** What a world target belongs to. Given `on`, it rides along with that deck, wall or person; without it, it stays put in the world. */
export interface Riding { on?: Object3D }

/** Seconds to bring the hands up from a lap before the first sound. */
export const DRUM_LIFT = .5;
export interface ActOptions {
  hand?: Side; seconds?: number; loop?: boolean; strength?: number;
  /** Seconds to a beat, for whatever goes by the beat. The band starts at 88. */
  beat?: number;
  /** Strike times in seconds from the start of a phrase, after DRUM_LIFT. */
  taps?: readonly number[];
}

/** Someone else, seen from outside. The origin is on the floor between the feet and they look along +Z.
 *  `place`, `walk`, `turn` and `groundAt` speak the space of root's parent (the land, or a moving deck).
 *  `gaze`, `act({ at })`, `reach` and `point` speak world space, and are followed every frame as the deck moves. */
export interface Figure {
  /** Continue in a new outfit, in place of the body that was wearing the old one. */
  resume?(previous: Figure): boolean;
  readonly root: Object3D;
  /** Standing height, metres. Eyes are at about .935 of it. */
  readonly height: number;
  /** Snap into place. Used at cuts and when a save is opened. */
  place(at: Vector3, face: number, stance?: Stance, seat?: number): void;
  stance(s: Stance, seat?: number, seconds?: number): void;
  /** Walk a line of floor points. Returns the seconds it will take. Feet stay planted. */
  walk(path: Vector3[], gait?: Gait, metresPerSecond?: number): number;
  readonly walking: boolean;
  /** Where in the walk they were last given they are, in seconds from its start, forward or back. Time no longer moves them along it by itself. null lets them go on from there. */
  along?(seconds: number | null): void;
  stop(): void;
  turn(face: number, seconds?: number): void;
  gaze(at: Vector3 | null, opt?: Riding): void;
  /** Look up from whatever the hands are doing, for this long. The hands go on. */
  heed?(seconds: number): void;
  /** A gesture. `at` is a world point the working hand should really touch. Returns its length in seconds. */
  act(name: Doing, opt?: ActOptions & Riding & { at?: Vector3; supper?: Object3D }): number;
  reach(hand: Side, at: Vector3 | null, seconds?: number, opt?: Riding): void;
  /** Something that is played (its anchors are called `tuba.…`, `clarinet.…` or `case.…`) goes to the body and both hands, whichever hand is named; null in the right hand takes it away again. */
  /** The palm already held out for a small object. */
  readonly offeredHand?: Side;
  hold(hand: Side, thing: Object3D | null, grip?: Grip): void;
  /** A folded timetable, held at the short edge while running. */
  bite(paper: Object3D): void;
  /** Mouth, breath and small emphasis for a spoken line. With its text the lips follow the words, and the eyes, the brows and the head go along with what is said. */
  speak(seconds: number, energy?: number, text?: string): void;
  /** -1..1 each. Shown in shoulders, pace and brow before any words. */
  mood(m: { ease?: number; joy?: number; tired?: number; wary?: number; /** or by its name, in place of the first two; null to go back to them */ feel?: Feel | null; /** how strongly, 0..1 */ much?: number }): void;
  /** World position of a hand or the eyes, for props and eyelines. */
  point(name: 'eyes' | 'handL' | 'handR' | 'chest' | 'pocket' | 'crown', out?: Vector3): Vector3;
  /** A segment under the articulated heel and forefoot in world space. Returns opacity. */
  sole?(side: Side, heel: Vector3, toe: Vector3): number;
  /** Set by the game: height of the floor under a foot, for stairs and gangways. */
  groundAt?: (x: number, z: number, near: number) => number;
  footfall?: (foot: Side, at: Vector3, speed: number) => void;
  /** 0 solid .. 1 gone. For the moment the camera passes into somebody's eyes, or out of them. */
  ghost?(k: number): void;
  /** Take the head, hair and hat away and leave the body, for a camera that sits behind the eyes. */
  hideHead?(on: boolean): void;
  /** How much open sky reaches them: 1 outdoors, about .3 in a room (a Zone's `sky`). */
  sky?(k: number): void;
  /** For `drive` and `helm`: where the hub of the wheel is, in metres from the root (up, forward), its radius, and how it is raked, in degrees, 0 flat to 90 upright. Then how far round it has been turned, in radians, the top going to the left. */
  wheel?(at: { y: number; z: number; r: number; tilt: number } | null): void;
  steer?(angle: number): void;
  update(dt: number): void;
  dispose(): void;
}
export interface FigureOptions { look: Look; age: number; /** gives each body its own timing */ seed: number; detail?: 'near' | 'far'; pron?: Pronoun; /** patience, pride, warmth, caution, curiosity, 0..9 each, for residents; principals have their own */ temper?: readonly number[] }

/** Your own hands and forearms, in close-up. Lives in the scene and follows the camera. */
export interface OwnHands {
  readonly root: Object3D;
  /** Whose eyes these are. Without it they find the camera by being drawn. */
  camera?: Object3D | null;
  dress(look: Look, age: number, seed?: number): void;
  /** Bring a hand from out of frame to a world point and close it. Resolves when it is there.
   *  `normal` points out of the surface, `roll` turns the hand about it, `size` is the thickness to close on, in metres, and with `on` the hand rides along with that deck. */
  reach(hand: Side, at: Vector3, grip: Grip, opt?: { seconds?: number; normal?: Vector3; roll?: number; size?: number } & Riding): Promise<void>;
  /** Move a hand that is already in view, still gripping. */
  drag(hand: Side, to: Vector3, seconds: number): Promise<void>;
  grip(hand: Side, g: Grip, seconds?: number): Promise<void>;
  /** Put something in the hand and keep it in view at reading distance, or take it away. */
  hold(hand: Side, thing: Object3D | null, opt?: { grip?: Grip; near?: boolean; tilt?: [number, number, number] }): void;
  leave(hand?: Side, seconds?: number): Promise<void>;
  /** Both hands at rest on a wheel, a bench or a rail until told otherwise. */
  rest(at: { L?: Vector3; R?: Vector3 } | null, grip?: Grip, opt?: { size?: number } & Riding): void;
  /** 0..1. Cold, tired or frightened hands. */
  tremble?(k: number): void;
  /** The same as for figures. */
  sky?(k: number): void;
  update(dt: number): void;
}
