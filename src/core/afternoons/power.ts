// One battery out of a boat, a long night, and two machines that have been left
// running since October. Watts and hours.
export const NIGHT = { battery: 300, /** Half past eleven to half past six. */ from: 23 * 60 + 30, dawn: 30 * 60 + 30, machine: 40, /** With its clock turned down to half. */ slow: 21, screen: 45, lamp: 8 } as const;
export interface Load { /** The one where she waited, and the one where she didn't. */ waited: 'on' | 'slow' | 'off'; left: 'on' | 'slow' | 'off'; screens: number; lamp: boolean }
export const watts = (l: Load): number => (['waited', 'left'] as const).reduce((n, k) => n + (l[k] === 'on' ? NIGHT.machine : l[k] === 'slow' ? NIGHT.slow : 0), 0) + l.screens * NIGHT.screen + (l.lamp ? NIGHT.lamp : 0);
/** When it all goes dark, in minutes after the midnight before. */
export const until = (l: Load, charge: number = NIGHT.battery, from: number = NIGHT.from): number => { const w = watts(l); return w ? from + Math.floor(charge * 60 / w) : NIGHT.dawn; };
export const lasts = (l: Load): boolean => until(l) >= NIGHT.dawn;
/** What day it has got to, inside: a day a minute, or a day every two. */
export const inside = (k: 'on' | 'slow' | 'off', minutes: number): number => k === 'off' ? 0 : Math.floor(minutes / (k === 'slow' ? 2 : 1));
