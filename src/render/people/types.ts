// How the director talks to a body. Implementations live beside this file.
import type { Object3D, Vector3 } from 'three';
import type { Look } from '../../core/cast.ts';

export type Side = 'L' | 'R';
export type Gait = 'stroll' | 'walk' | 'hurry' | 'run' | 'carry' | 'shuffle' | 'limp';
export type Stance = 'stand' | 'lean' | 'sit' | 'perch' | 'kneel' | 'crouch' | 'lie' | 'drive' | 'helm';
export type Doing =
  | 'idle' | 'talk' | 'listen' | 'nod' | 'shake' | 'shrug' | 'laugh' | 'sigh' | 'breathless' | 'wave' | 'point' | 'beckon' | 'palm' | 'clap' | 'tap' | 'watch' | 'fold' | 'hips' | 'hide'
  | 'give' | 'take' | 'pull' | 'push' | 'crank' | 'write' | 'type' | 'hammer' | 'wrench' | 'sand' | 'stir' | 'eat' | 'drink' | 'drum' | 'piano' | 'knock' | 'lift' | 'haul' | 'coil' | 'read' | 'sweep' | 'sleep';
export type Grip = 'open' | 'rest' | 'fist' | 'pinch' | 'palm' | 'point' | 'wrap' | 'hook' | 'press' | 'cradle';

/** Someone else, seen from outside. The origin is on the floor between the feet and they look along +Z. */
export interface Figure {
  readonly root: Object3D;
  /** Standing height, metres. Eyes are at about .935 of it. */
  readonly height: number;
  /** Snap into place. Used at cuts and when a save is opened. */
  place(at: Vector3, face: number, stance?: Stance, seat?: number): void;
  stance(s: Stance, seat?: number, seconds?: number): void;
  /** Walk a line of floor points. Returns the seconds it will take. Feet stay planted. */
  walk(path: Vector3[], gait?: Gait, metresPerSecond?: number): number;
  readonly walking: boolean;
  stop(): void;
  turn(face: number, seconds?: number): void;
  gaze(at: Vector3 | null): void;
  /** A gesture. `at` is a world point the working hand should really touch. Returns its length in seconds. */
  act(name: Doing, opt?: { hand?: Side; at?: Vector3; seconds?: number; loop?: boolean; strength?: number }): number;
  reach(hand: Side, at: Vector3 | null, seconds?: number): void;
  hold(hand: Side, thing: Object3D | null, grip?: Grip): void;
  /** Mouth, breath and small emphasis for a spoken line. */
  speak(seconds: number, energy?: number): void;
  /** -1..1 each. Shown in shoulders, pace and brow before any words. */
  mood(m: { ease?: number; joy?: number; tired?: number; wary?: number }): void;
  /** World position of a hand or the eyes, for props and eyelines. */
  point(name: 'eyes' | 'handL' | 'handR' | 'chest' | 'pocket' | 'crown', out?: Vector3): Vector3;
  /** Set by the game: height of the floor under a foot, for stairs and gangways. */
  groundAt?: (x: number, z: number, near: number) => number;
  footfall?: (foot: Side, at: Vector3, speed: number) => void;
  update(dt: number): void;
  dispose(): void;
}
export interface FigureOptions { look: Look; age: number; /** gives each body its own timing */ seed: number; detail?: 'near' | 'far' }

/** Your own hands and forearms, in close-up. Lives in the scene and follows the camera. */
export interface OwnHands {
  readonly root: Object3D;
  dress(look: Look, age: number): void;
  /** Bring a hand from out of frame to a world point and close it. Resolves when it is there. */
  reach(hand: Side, at: Vector3, grip: Grip, opt?: { seconds?: number; normal?: Vector3; roll?: number }): Promise<void>;
  /** Move a hand that is already in view, still gripping. */
  drag(hand: Side, to: Vector3, seconds: number): Promise<void>;
  grip(hand: Side, g: Grip, seconds?: number): Promise<void>;
  /** Put something in the hand and keep it in view at reading distance, or take it away. */
  hold(hand: Side, thing: Object3D | null, opt?: { grip?: Grip; near?: boolean; tilt?: [number, number, number] }): void;
  leave(hand?: Side, seconds?: number): Promise<void>;
  /** Both hands at rest on a wheel, a bench or a rail until told otherwise. */
  rest(at: { L?: Vector3; R?: Vector3 } | null, grip?: Grip): void;
  update(dt: number): void;
}
