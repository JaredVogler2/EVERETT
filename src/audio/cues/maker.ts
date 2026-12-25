import type { Dice, Sig } from '../dsp.ts';

/** What is underfoot. */
export type Ground = 'plank' | 'board' | 'stone' | 'concrete' | 'grate' | 'deck' | 'dirt' | 'rug' | 'silt';
export interface Asked { ground: Ground; /** barely touched */ gentle: boolean; /** how many people are doing it */ crowd: number }
/** One performance of a sound, at whatever level comes naturally. The table sets it right afterwards. */
export type Maker = (d: Dice, o: Asked) => Sig;
