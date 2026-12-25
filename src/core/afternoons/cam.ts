// What makes a wooden bird hesitate. A cam goes round, a finger rides up it and
// drops, and the bill comes down. Three drops a turn. File a flat in front of
// the last one and the finger has further to go before it lets go.
import { KNOCK } from '../rhythm.ts';
export const CAM = { /** Between one drop and the next, the way it's drawn. Hundredths of a second. */ step: 34, /** What one stroke of the file adds. */ stroke: 36, /** Past this the finger rides over the end and never comes down at all. */ most: 4 } as const;
/** When he pecks, for a cam with this many strokes taken off it. */
export const pecks = (strokes: number): number[] => { const a = [0, CAM.step]; return strokes > CAM.most ? a : [...a, 2 * CAM.step + strokes * CAM.stroke]; };
/** Is that him? */
export const his = (strokes: number): boolean => { const p = pecks(strokes); return p.length === KNOCK.length && p.every((b, i) => b === KNOCK[i]); };
