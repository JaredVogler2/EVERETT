// A game played the way the page plays it, by message, with a drawer for a disk.
import { quickly, Game, type GameDoc, type PackedStop } from '../../src/core/game.ts';
import type { View } from '../../src/core/scene.ts';
import { Host, type Frame } from '../../src/play/host.ts';
import { Vault, type Back, type Label, type Offer, type Put } from '../../src/play/pause/vault.ts';
import { createKeeper, FORMAT, type SaveDoc } from '../../src/save/index.ts';
import { rig } from '../../src/content/rig.ts';
import { Drawer } from '../save/kit.ts';
import { fiddle } from '../wander.ts';
import { dice } from './kit.ts';

export type Shelves = Record<string, PackedStop>;
export const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** What a history comes to when it is lived again from its answers and nothing else. */
export const fromAnswers = (doc: GameDoc): string => quickly(Game.open(rig(), copy(doc))).digest();

export class Table {
  readonly drawer = new Drawer(); readonly host: Host; private turn = 0; frame!: Frame;
  /** `pause` is what the host does between two slices of a long wait. */
  private constructor(pause: () => Promise<void>) { this.host = new Host(pause); }
  static async lay(seed: number, scene?: string, pause: () => Promise<void> = async () => {}): Promise<Table> {
    const t = new Table(pause); t.frame = await t.host.ask({ k: 'start', seed, ...(scene ? { scene } : {}) }); Vault.store = t.drawer; await t.host.ask({ k: 'keep', ask: { do: 'open', path: '/' } }); Vault.store = undefined; return t;
  }
  get view(): View { return this.frame.view; }
  label(): Label { return { id: 'town-a', turn: ++this.turn, build: 'test', reminder: { who: 'Nell', when: 'Friday', did: 'Rang', where: 'Landing' } }; }
  async act(a: string, p?: unknown): Promise<Frame> { return this.frame = await this.host.ask({ k: 'act', a, p }); }
  /** Goes on, doing whatever comes to hand, until something is so. */
  async roam(seed: number, until: (f: Frame) => boolean, most = 600): Promise<void> {
    const d = dice('roam', seed); for (let n = 0; !until(this.frame); n++) { if (n > most) throw new Error('This goes on for ever'); const l = this.view.acts.filter(a => !a.off && !a.meta), a = l[d(l.length)]; await this.act(a.id, a.play ? fiddle(seed, n) : undefined); }
  }
  digest(): Promise<string> { return this.host.ask({ k: 'digest' }); }
  async keep(): Promise<Put> { return await this.host.ask({ k: 'keep', ask: { do: 'save', as: this.label() } }) as Put; }
  async load(slot = 'auto'): Promise<Back> { return await this.host.ask({ k: 'keep', ask: { do: 'load', slot } }) as Back; }
  async bring(file: Blob): Promise<Offer> { return await this.host.ask({ k: 'keep', ask: { do: 'bring', file } }) as Offer; }
  async take(): Promise<Back> { return await this.host.ask({ k: 'keep', ask: { do: 'take' } }) as Back; }
  /** The town as a document. */
  async paper(): Promise<SaveDoc & { game: GameDoc; shelves: Shelves }> {
    const { doc, shelves } = await this.host.ask({ k: 'save' }), l = this.label(); return { stamp: { format: FORMAT, rules: doc.rules, content: doc.content, build: l.build }, id: l.id, slot: 'auto', savedAt: 1_790_000_000_000, turn: l.turn, reminder: l.reminder, game: structuredClone(doc), shelves: structuredClone(shelves) as Shelves & Record<string, unknown> };
  }
}
const writer = createKeeper({ path: '/', store: new Drawer() });
/** Written out and signed properly, whatever is in it. Whoever edits a save by hand can work out a checksum too. */
export const signed = (d: SaveDoc): Promise<Blob> => writer.exportFile(d);
