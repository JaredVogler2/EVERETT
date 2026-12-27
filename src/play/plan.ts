// The planning board. Three strips of wood on three lines of pegs, each cut to
// the length of a job, and the marks for when Hollis can get to it. Take hold
// of a plan and the strips try it out; let go and they slide back.
import { Group, Mesh, type BufferGeometry, type ShaderMaterial } from 'three';
import { RING, SHIFT } from '../core/shift.ts';
import { toGeometry } from '../render/paint.ts';
import { along } from '../render/pieces/apart/work.ts';
import { clamp, smooth } from './pulse.ts';
import type { Shop } from './shopfront.ts';
import type { TownSet } from './set.ts';

/** Minutes after three: on the machine, off it, when Hollis gets to it, when he has finished. Minus one for not said yet. */
type Bar = [number, number, number, number];
const DUE: Record<string, string> = { freight: '5:00', show: '5:15' };
export class Plan {
  readonly root = new Group(); private shop: Shop; private set: TownSet; private paint: ShaderMaterial; private rows: { strip: Group; look: Group; wait: Mesh | null; key: string }[] = []; private from: Bar[] = []; private to: Bar[] = []; private k = 1; private shown = ''; private ready: Promise<void> | null = null;
  constructor(shop: Shop, set: TownSet) { this.shop = shop; this.set = set; this.paint = set.paint; }
  private mesh(g: BufferGeometry): Mesh { const m = new Mesh(g, this.paint); m.castShadow = m.receiveShadow = true; return m; }
  private async cut(name: string, opt?: Record<string, string | number>): Promise<Mesh | null> { const c = await this.shop.cut(name, opt, true); return c && c.index.length ? this.mesh(toGeometry(c)) : null; }
  private async lay(): Promise<void> {
    const at = (r: number, s: number) => this.set.spot(`floor.peg.${r}.${s}`), a = at(0, 0); if (!a) return; a.body.group.add(this.root); this.root.position.set(...a.at); this.root.rotation.y = Math.PI / 2; const drop = a.at[1] - (at(1, 0)?.at[1] ?? a.at[1] - .25);
    const [head, wait] = await Promise.all([this.cut('hours'), this.cut('waitLine')]); if (head) { head.position.set(0, .146, -.034); this.root.add(head); }
    for (const [r, job] of RING.entries()) { const strip = new Group(), look = new Group(), line = wait ? new Mesh(wait.geometry, this.paint) : null; for (const o of [strip, look, line]) if (o) { o.position.y = -r * drop; this.root.add(o); } this.rows.push({ strip, look, wait: line, key: '' }); if (DUE[job]) { const f = await this.cut('dueFlag', { at: DUE[job] }); if (f) { f.position.set(along(job === 'freight' ? SHIFT.freightDue : SHIFT.showDue), -r * drop + .012, .004); this.root.add(f); } } }
  }
  /** The strips are new meshes. The painted board and shared wait line stay. */
  private swap(group: Group, next: Mesh | null) {
    for (const old of group.children) if (old instanceof Mesh) old.geometry.dispose();
    group.clear();
    if (next) group.add(next);
  }
  private revision = 0;
  /** What the script says is on the board, or what somebody is only thinking of putting there. */
  async show(state: string): Promise<void> {
    if (state === this.shown) return; let n: number[]; try { n = JSON.parse(state) as number[]; } catch { return; } if (!Array.isArray(n) || n.length < 12) return;
    this.shown = state; const mine = ++this.revision;
    await (this.ready ??= this.lay()); if (this.revision !== mine) return;
    const want = RING.map((_, i): Bar => [n[i * 4], n[i * 4 + 1], n[i * 4 + 2], n[i * 4 + 3]]);
    // A finger can move back to the old plan while the shop is still
    // working. Change all the rows together and remember only installed cuts.
    const changes = await Promise.all(want.map(async (b, i) => {
      const row = this.rows[i], long = Math.round(b[1] - Math.max(0, b[0])), check = Math.round(b[3] - Math.max(0, b[2])), key = `${long}/${check}`;
      if (!row || row.key === key) return;
      const [strip, look] = await Promise.all([this.cut('jobStrip', { job: RING[i], long }), this.cut('jobStrip', { job: RING[i], long: check, look: 1 })]);
      return { row, key, strip, look };
    }));
    if (this.revision !== mine) {
      for (const change of changes) { change?.strip?.geometry.dispose(); change?.look?.geometry.dispose(); }
      return;
    }
    for (const change of changes) if (change) {
      const { row, key, strip, look } = change;
      this.swap(row.strip, strip); this.swap(row.look, look); row.key = key;
    }
    this.from = this.now(); this.to = want; if (!this.from.length) this.from = want.map(b => [...b]); this.k = 0;
  }
  /** What somebody has got hold of and not said yet. Nothing puts it back the way it was. */
  think(pegs: readonly number[] | null) { if (pegs) { if (!this.kept) this.kept = this.shown; void this.show(JSON.stringify(pegs)); } else if (this.kept) { const k = this.kept; this.kept = ''; void this.show(k); } }
  private kept = '';
  get state() { return this.shown; }
  private now(): Bar[] { const e = smooth(clamp(this.k, 0, 1)); return this.to.map((b, i) => b.map((v, j) => { const a = this.from[i]?.[j] ?? v; return a < 0 && v < 0 ? -1 : Math.max(0, a) + (Math.max(0, v) - Math.max(0, a)) * e; }) as Bar); }
  /** Moves, and says whether it's still moving. */
  update(dt: number): boolean {
    if (!this.to.length || this.k > 1) return false; this.k += dt / .7;
    this.now().forEach((b, i) => { const row = this.rows[i]; if (!row) return; const loose = this.to[i][0] < 0; row.strip.position.x = loose ? 0 : along(b[0]); row.strip.position.z = loose ? 0 : .012 * Math.sin(Math.PI * clamp(this.k, 0, 1)); row.look.visible = !loose; row.look.position.x = along(b[2]); if (row.wait) { const gap = b[2] - b[1]; row.wait.visible = !loose && gap > .6; row.wait.position.x = along(b[1]); row.wait.scale.x = Math.max(.01, gap); } }); return true;
  }
}
