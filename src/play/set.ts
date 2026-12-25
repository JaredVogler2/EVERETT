// The standing set: builds the town a piece at a time, keeps track of what is
// where, and moves the boats. Everything a script can name is found here.
import { Group, Mesh, Object3D, Vector3, type BufferGeometry, type ShaderMaterial } from 'three';
import { Kit, type Mark, type Mesh as Cut, type V3, type Zone } from '../render/kit.ts';
import { paintMaterial, toGeometry } from '../render/paint.ts';
import { chooseLamps, placeLight, type PlacedLight } from '../render/lamps.ts';
import type { Stage } from '../render/stage.ts';
import type { Options } from '../render/pieces/index.ts';
import type { SpotId } from '../core/places.ts';
import { SPOTS } from '../core/places.ts';
import { deck, Ground, type Deck } from './ground.ts';
import { boatAt, busAt, CARS, freightAt, type CarKind, type Trip } from './ride.ts';
import { ALIAS, CLOCKS, CORD, dress, HELM, LAYOUT, NEAR, POINTS, spotPoint, type Area, type Entry } from './layout.ts';
import type { Shop } from './shopfront.ts';

export interface Where { at: Vector3; face: number; pose: Mark['pose']; h: number; body: Body; stand: boolean }
interface Part { entry: Entry; cut: Cut; mesh: Mesh; lights: PlacedLight[] }

/** Something that carries people. The land is one and never goes anywhere. */
export class Body {
  readonly deck: Deck; readonly group = new Group(); readonly parts = new Map<string, Part>();
  speed = 0; under = false; phase: number;
  constructor(readonly_id: string, phase = 0) { this.deck = deck(readonly_id); this.group.name = readonly_id; this.phase = phase; }
  get id() { return this.deck.id; }
  world(p: V3, out = new Vector3()): Vector3 { return out.set(...p).applyMatrix4(this.group.matrixWorld); }
}

const NEARBY: Partial<Record<Area, (x: number) => boolean>> = { yard: x => x < -92, landing: x => x > 66, rise: x => x > 66 };
const FAR: Partial<Record<Area, string>> = { yard: 'yardFar', landing: 'landingFar', rise: 'riseFar' };

export class TownSet {
  readonly ground = new Ground(); readonly land: Body; readonly bodies: Record<string, Body>;
  readonly paint: ShaderMaterial; readonly trips: Record<string, Trip | undefined> = {};
  /** Fraction of the wheel's lock, the swing of the bell and the pull on its cord. */
  helm = 0; pull = 0; swing = 0;
  readonly wheel = new Object3D(); readonly cord = new Object3D(); readonly gangW = new Object3D(); readonly gangE = new Object3D();
  private stage: Stage; private shop: Shop; private asked = new Map<string, Promise<void>>(); private far = new Map<Area, Mesh>();
  private lamps: PlacedLight[] = []; private lampAge = 99; private carParts = new Map<CarKind, BufferGeometry>(); private cars: Mesh[] = []; private carList: { z: number; kind: CarKind; n: number }[] = [];
  private index = new Map<string, { body: Body; mark?: Mark; at: V3 }>();
  still = false; t = 0; trainSpeed = 0;

  constructor(stage: Stage, shop: Shop) {
    this.stage = stage; this.shop = shop; this.paint = paintMaterial();
    this.land = new Body('land'); this.bodies = { land: this.land, ferry: new Body('ferry', 0), launch: new Body('launch', 2.1), bus: new Body('bus', 4.4) };
    for (const b of Object.values(this.bodies)) { stage.scene.add(b.group); this.ground.add(b.deck); if (b !== this.land) b.deck.off = true; }
    this.bodies.ferry.group.add(this.wheel, this.cord); this.wheel.position.set(...HELM); this.cord.position.set(...CORD);
    this.gangW.position.set(-200.6, 1.9, 2.6); this.gangE.position.set(199.4, 1.9, 2.6); stage.scene.add(this.gangW, this.gangE);
    for (let i = 0; i < CARS; i++) { const m = new Mesh(undefined, this.paint); m.visible = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = true; this.cars.push(m); stage.scene.add(m); }
  }

  // ---- clocks
  private dials = new Map<string, { big: Mesh; small: Mesh; body: Body }>();
  /** Every clock in town is right, give or take the one in the hangar. */
  private wind() {
    for (const c of CLOCKS) {
      const hit = this.index.get(c.on), old = this.dials.get(c.on); if (!hit) { continue; } let d = old;
      if (!d) { const cut = (l: number, w: number, z: number) => { const k = new Kit(1); k.paint({ c: c.ink ?? 0x1b1512, m: 0, vary: 0 }).prism([[-w, -l * .16], [w, -l * .16], [w * .5, l], [-w * .5, l]], 0, .0025 * c.r / .13); const m = this.piece(k.build()), g = new Object3D(); m.castShadow = false; m.geometry.rotateX(-Math.PI / 2); m.position.z = z + .003; g.add(m); return m; }; d = { big: cut(c.r * .82, c.r * .045, .004), small: cut(c.r * .56, c.r * .065, .001), body: hit.body }; this.dials.set(c.on, d); for (const m of [d.big, d.small]) { const h = new Object3D(); h.position.set(...hit.at); h.rotation.y = c.ry; h.add(m); hit.body.group.add(h); } }
      else for (const m of [d.big, d.small]) m.parent!.position.set(...hit.at);
    }
  }
  private tellTime(t: number) { const m = ((t % 1440) + 1440) % 1440; for (const [id, d] of this.dials) { const slow = CLOCKS.find(c => c.on === id)!.slow ?? 0, q = m - slow, tick = Math.floor(q) + Math.max(0, (q % 1) * 6 - 5); d.big.rotation.z = -tick / 60 * Math.PI * 2; d.small.rotation.z = -q / 720 * Math.PI * 2; } }

  // ---- building
  private body(area: Area): Body { return area === 'ferry' || area === 'launch' || area === 'bus' ? this.bodies[area] : this.land; }
  private async raise(e: Entry): Promise<void> {
    const cut = await this.shop.cut(e.piece, e.opt); if (!cut) return;
    const body = this.body(e.area), old = body.parts.get(e.piece); if (old) { body.group.remove(old.mesh); old.mesh.geometry.dispose(); }
    const mesh = new Mesh(toGeometry(cut), this.paint); mesh.name = e.piece; mesh.castShadow = !e.noShade; mesh.receiveShadow = true;
    const [x, y, z] = e.at ?? [0, 0, 0]; mesh.position.set(x, y, z); mesh.rotation.y = e.ry ?? 0; body.group.add(mesh);
    if (body === this.land) { mesh.matrixAutoUpdate = false; mesh.updateMatrix(); }
    if (e.inside) this.stage.water.hide.push(mesh);
    body.parts.set(e.piece, { entry: e, cut, mesh, lights: cut.lights.map(l => placeLight(l, x, y, z, e.ry ?? 0)) }); this.refresh(body);
  }
  private refresh(body: Body) {
    const d = body.deck; dress(d, [...body.parts.values()]);
    this.ground.reset(d); this.index.clear();
    for (const b of Object.values(this.bodies)) { for (const [k, v] of Object.entries(b.deck.anchors)) this.index.set(k, { body: b, at: v }); for (const [k, v] of Object.entries(b.deck.marks)) { const a = this.index.get(k); this.index.set(k, { body: b, at: a?.at ?? v.at, mark: v }); } }
    this.lampAge = 99; this.wind();
  }
  /** Have these areas ready. Resolves when every piece in them is standing. */
  async need(...areas: Area[]): Promise<void> {
    const jobs: Promise<void>[] = [];
    for (const area of areas) {
      if (area === 'freight') { for (const kind of ['locomotive', 'boxcar', 'flatcar', 'tankcar'] as const) jobs.push(this.once('car:' + kind, async () => { const c = await this.shop.cut(kind); if (c) this.carParts.set(kind, toGeometry(c)); })); continue; }
      for (const e of LAYOUT) if (e.area === area) jobs.push(this.once(e.piece, () => this.raise(e)));
      const far = FAR[area]; if (far) jobs.push(this.once(far, async () => { const c = await this.shop.cut(far); if (!c) return; const m = new Mesh(toGeometry(c), this.paint); m.name = far; m.matrixAutoUpdate = false; this.stage.scene.add(m); this.far.set(area, m); }));
      if (area === 'ferry') jobs.push(this.once('helm', async () => {
        const [w, c, g] = await Promise.all([this.shop.cut('shipWheel'), this.shop.cut('bellCord'), this.shop.cut('gangway')]);
        if (w) this.wheel.add(this.piece(w)); if (c) this.cord.add(this.piece(c)); if (g) { this.gangW.add(this.piece(g)); this.gangE.add(this.piece(g)); this.gang = g; }
      }));
    }
    await Promise.all(jobs);
  }
  private gang: Cut | null = null;
  piece(c: Cut): Mesh { const m = new Mesh(toGeometry(c), this.paint); m.castShadow = m.receiveShadow = true; return m; }
  private once(k: string, f: () => Promise<void>): Promise<void> { let p = this.asked.get(k); if (!p) this.asked.set(k, p = f()); return p; }
  /** The far bank only needs its outline until somebody goes there. */
  async outline(...areas: Area[]): Promise<void> { await Promise.all(areas.map(a => { const far = FAR[a]; return far ? this.once(far, async () => { const c = await this.shop.cut(far); if (!c) return; const m = new Mesh(toGeometry(c), this.paint); m.name = far; m.matrixAutoUpdate = false; this.stage.scene.add(m); this.far.set(a, m); }) : Promise.resolve(); })); }
  /** Give a piece different settings: a padlock, a year, a number of lanterns. */
  async change(piece: string, opt: Options): Promise<void> {
    const e = LAYOUT.find(x => x.piece === piece); if (!e) return; const next = { ...e.opt, ...opt }; if (JSON.stringify(next) === JSON.stringify(e.opt ?? {})) return;
    e.opt = next; if (this.body(e.area).parts.has(piece)) await this.raise(e);
  }
  ready(area: Area): boolean { return LAYOUT.filter(e => e.area === area).every(e => this.body(e.area).parts.has(e.piece)); }

  // ---- finding things
  /** Where a name is right now, in the world. */
  where(name: string): Where {
    const hit = this.index.get(name) ?? this.index.get(ALIAS[name] ?? '');
    if (hit) { const { body, mark } = hit; return { at: body.world(mark?.at ?? hit.at), face: (mark?.face ?? 0) + body.deck.ry, pose: mark?.pose ?? 'stand', h: mark?.h ?? 0, body, stand: !!mark }; }
    if (POINTS[name]) return { at: new Vector3(...POINTS[name]), face: 0, pose: 'stand', h: 0, body: this.land, stand: false };
    if (name === 'bus.ahead' || name === 'bus.wing') { const b = this.bodies.bus; return { at: b.world(name === 'bus.ahead' ? [16, 1.6, 0] : [3.4, 2.1, -1.9]), face: 0, pose: 'stand', h: 0, body: b, stand: false }; }
    const moving = /^(ferry|launch|bus)\./.exec(name)?.[1]; if (moving && this.bodies[moving]) { const b = this.bodies[moving]; return { at: b.world([0, 1.6, 0]), face: b.deck.ry, pose: 'stand', h: 0, body: b, stand: true }; }
    const spot = name in SPOTS ? name as SpotId : NEAR[name.split('.')[0].replace(/\d+$/, '')], n = Number(/(\d+)$/.exec(name)?.[1] ?? 0);
    const p = spotPoint(spot ?? 'square'); if (n) { p[0] += (n % 4 - 1.5) * 1.3; p[2] += (Math.floor(n / 4) - 1) * 1.5; }
    if (!spot || name in SPOTS === false) this.missing.add(name);
    return { at: new Vector3(...p), face: 0, pose: 'stand', h: 0, body: this.land, stand: true };
  }
  readonly missing = new Set<string>();
  has(name: string): boolean { return this.index.has(name) || this.index.has(ALIAS[name] ?? '') || name in POINTS; }
  /** Every mark whose name starts like this. */
  marks(start: string): string[] { return [...this.index].filter(([k, v]) => v.mark && k.startsWith(start)).map(([k]) => k); }
  zone(p: Vector3): Zone | null { return this.ground.zone(p.x, p.y, p.z); }

  // ---- moving things
  private place(b: Body, x: number, y: number, z: number, ry: number, pitch: number, roll: number) {
    const d = b.deck; d.x = x; d.y = y; d.z = z; d.ry = ry; b.group.position.set(x, y, z); b.group.rotation.set(roll, ry, pitch, 'YXZ'); b.group.updateMatrixWorld(true);
  }
  update(dt: number, t: number, time: number, eye: Vector3, ahead: Vector3) {
    this.t = t; this.tellTime(t); const sway = this.still ? 0 : 1, w = this.stage.water;
    let slot: 0 | 1 = 0;
    for (const id of ['ferry', 'launch'] as const) {
      const b = this.bodies[id], p = boatAt(id, this.trips[id], t), small = id === 'launch' ? 2.4 : 1, f = b.phase;
      const heave = (Math.sin(time * .83 + f) * .022 + Math.sin(time * 1.37 + f * 2) * .012) * small * sway, roll = (Math.sin(time * .61 + f) * .0052 + Math.sin(time * 1.13 + f) * .0024) * small * sway, pitch = (Math.sin(time * .71 + f + 1) * .0024 + p.speed * .0009) * small * sway;
      this.place(b, p.x, w.level + heave, p.z, p.ry, pitch, roll); b.speed = p.speed; b.under = p.under;
      w.setWake(slot, { x: p.x, z: p.z, heading: -p.ry, speed: Math.min(1, p.speed / 1.6), length: id === 'ferry' ? 20 : 6 }); slot = 1;
    }
    const bus = this.bodies.bus, q = busAt(this.trips.bus, t); this.place(bus, q.x, 2.1, q.z, q.ry, 0, bus.under && !this.still ? Math.sin(time * 9) * .0011 : 0); bus.speed = q.speed; bus.under = q.under; bus.group.visible = !q.away; bus.deck.off = q.away || !bus.parts.size;
    // Gangways sit on the boat while she is alongside and lift clear when she goes.
    const f = this.trips.ferry, home = this.bodies.ferry; for (const [g, side] of [[this.gangW, 'west'], [this.gangE, 'east']] as const) {
      const p = boatAt('ferry', f, t), here = !p.under && (side === 'west') === (p.x < 0), a = here ? .02 + (home.group.position.y - .02) * .4 : -1.05; g.rotation.x += (a - g.rotation.x) * Math.min(1, dt * 1.6);
    }
    this.wheel.rotation.x = this.helm; this.cord.position.y = CORD[1] - this.pull * .17; this.cord.rotation.x = this.swing * .16; this.cord.rotation.z = this.swing * .05;
    this.swing *= Math.exp(-dt * .9);
    this.trainSpeed = freightAt(this.trips.freight, t, this.carList);
    this.cars.forEach((m, i) => { const c = this.carList[i], g = c && this.carParts.get(c.kind); m.visible = !!g; if (!g) return; if (m.geometry !== g) m.geometry = g; m.position.set(-249.5, 2.1, c.z); m.rotation.y = -Math.PI / 2; });
    // Both banks in outline from the middle of the river, and only the near one in full.
    for (const a of ['yard', 'landing', 'rise'] as const) {
      const near = NEARBY[a]!(eye.x), full = this.ready(a) || !this.far.has(a); for (const e of LAYOUT) if (e.area === a) { const p = this.land.parts.get(e.piece); if (p) p.mesh.visible = near || !this.far.has(a); } const m = this.far.get(a); if (m) m.visible = !near || !full;
    }
    if ((this.lampAge += dt) > .2) {
      this.lampAge = 0; this.lamps.length = 0;
      for (const b of Object.values(this.bodies)) for (const p of b.parts.values()) { if (!p.mesh.visible) continue; if (b === this.land) this.lamps.push(...p.lights); else for (const l of p.cut.lights) this.lamps.push(placeLight({ ...l, at: l.at }, b.deck.x, b.deck.y, b.deck.z, b.deck.ry)); }
      this.lamps.push(...this.extra);
    }
    chooseLamps(this.lamps, eye, ahead);
  }
  /** Lamps somebody is carrying, or that a script has lit. */
  extra: PlacedLight[] = [];
}
