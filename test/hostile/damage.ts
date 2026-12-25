// Copies of the source with one thing changed in them, for finding out whether
// the checks would notice. The real source is only ever read.
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SOURCE } from './kit.ts';

export type Edit = [file: string, from: string, to: string];
const made: string[] = [];
/** A copy of the engine and the scenes with these edits made. Every edit has to fit exactly one place, so that a change in the source cannot quietly make it harmless. */
export function damaged(edits: readonly Edit[]): string {
  const dir = mkdtempSync(join(process.env.EVERETT_SCRATCH ?? tmpdir(), 'everett-damaged-')); made.push(dir); writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
  for (const part of ['core', 'content']) cpSync(join(fileURLToPath(SOURCE), part), join(dir, part), { recursive: true });
  for (const [file, from, to] of edits) { const path = join(dir, file), was = readFileSync(path, 'utf8'), n = was.split(from).length - 1; if (n !== 1) throw new Error(`${file} has ${n} places that say: ${from}`); writeFileSync(path, was.replace(from, () => to)); }
  return pathToFileURL(dir).href + '/';
}
export function sweep(): void { for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true }); }
