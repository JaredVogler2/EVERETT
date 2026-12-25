// What the director may ask of the sound. Everything is made on the spot by
// oscillators, noise and small physical models. No recordings, no downloads.
export type XYZ = readonly [number, number, number];
export type Room = 'open' | 'wood' | 'iron' | 'water' | 'cloth';

/** One-shot sounds. */
export type Cue =
  | 'bell' | 'bellRope' | 'horn' | 'knock' | 'peck' | 'pianoNote' | 'pianoRoll' | 'pianoDamp' | 'wrenchRail' | 'token' | 'tokenPass' | 'paper' | 'page' | 'pencil' | 'spoons' | 'latch' | 'doorWood' | 'doorIron' | 'doorBus' | 'airbrake' | 'gangway' | 'rope' | 'splash'
  | 'step' | 'stepRun' | 'breath' | 'laugh' | 'sigh' | 'cough' | 'clap' | 'chair' | 'peg' | 'crank' | 'winding' | 'flap' | 'drum' | 'drumRim' | 'match' | 'lantern' | 'kettle' | 'radioIn' | 'radioOut' | 'phone' | 'typing' | 'copier' | 'hammer' | 'drill' | 'press' | 'saw' | 'whistle' | 'coupling' | 'crossingBell' | 'gull' | 'heronCall' | 'plates' | 'switch' | 'tuningFork' | 'undertow' | 'tick' | 'soft';
/** Sounds that stay. */
export type Bed = 'river' | 'wharf' | 'wind' | 'crickets' | 'gulls' | 'rain' | 'ferryEngine' | 'launchEngine' | 'busEngine' | 'train' | 'worksBusy' | 'worksQuiet' | 'machine' | 'hallRoom' | 'kitchenFan' | 'monitors' | 'crowd' | 'under' | 'fridge' | 'surf';
/** Short original pieces. Each can be thinned to a single instrument. */
export type Theme = 'cut' | 'keeper' | 'hand' | 'builder' | 'under' | 'home' | 'band';

export interface CueOptions {
  at?: XYZ;
  /** 0..1.5, default 1 */
  gain?: number;
  /** semitones */
  pitch?: number;
  /** Seconds from now. Use for rhythms so they stay tight. */
  delay?: number;
  /** Same seed, same small variation. */
  seed?: number;
  /** How the thing is struck, 0 gentle .. 1 hard */
  force?: number;
}
export interface Held { set(o: { gain?: number; at?: XYZ; pitch?: number; busy?: number }, seconds?: number): void; stop(seconds?: number): void }
export interface Sound {
  /** Nothing exists until the first touch or key. Safe to call repeatedly. */
  unlock(): Promise<boolean>;
  readonly ready: boolean;
  play(cue: Cue, opt?: CueOptions): void;
  /** Beats in seconds: the Knock, a run on the rail, a drum fill. */
  rhythm(cue: Cue, beats: readonly number[], opt?: CueOptions): void;
  bed(name: Bed, opt?: { at?: XYZ; gain?: number; busy?: number }): Held;
  theme(name: Theme | null, opt?: { voices?: number; seconds?: number; detune?: number }): void;
  listen(at: XYZ, facing: XYZ, room: Room): void;
  volume(all: number, music?: number): void;
  readonly muted: boolean;
  mute(on: boolean): void;
  /** Tab hidden, phone call, headphones pulled. */
  rest(): void;
  wake(): void;
  dispose(): void;
}
