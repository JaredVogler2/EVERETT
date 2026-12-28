// The standing set: builds the town a piece at a time, keeps track of what is
// where, and moves the boats. Everything a script can name is found here.
import { Box3, Group, Mesh, Object3D, Vector3, type BufferGeometry, type ShaderMaterial } from 'three';
import type { SpotId } from '../core/places.ts';
import { RACKED } from '../core/afternoons/lift.ts';
import { LAND, SPOTS } from '../core/places.ts';
import { RunningGear } from './freight.ts';
import { Kit, type Mark, type Mesh as Cut, type V3, type Zone } from '../render/kit.ts';
import { chooseLamps, placeLight, type PlacedLight } from '../render/lamps.ts';
import { look } from '../render/look.ts';
import { standing } from '../render/leaves.ts';
import { paintMaterial, toGeometry } from '../render/paint.ts';
import type { Room } from '../render/bounce/mill.ts';
import type { Options } from '../render/pieces/index.ts';
import { FERRY, GANG } from '../render/pieces/ferry.ts';
import { shoal } from '../render/pieces/concert.ts';
import type { Stage } from '../render/stage.ts';
import { Undertow } from '../render/under.ts';
import { deck, Ground, type Deck, type Frame } from './ground.ts';
import { aged, ALIAS, BAND, CLOCKS, CORD, dress, HELM, homeAt, idOf, LAYOUT, meaning, NEAR, NOTES, PLACES, POINTS, ROOMS, spotPoint, SWITCHED, TOPS, type Area, type Entry, type Now } from './layout.ts';
import { INSIDE_WORKS, kept, onRecord, type Walls } from './walls.ts';
import { Moving } from './moving.ts';
import { Concert } from './concert.ts';
import { Traffic } from './traffic.ts';
import { boatAt, busAt, CARS, freightAt, type CarKind, type Trip, HINGE, plank, updateGangway } from './ride.ts';
import type { Shop } from './shopfront.ts';

export interface Where { at: Vector3; face: number; pose: Mark['pose']; h: number; body: Body; stand: boolean }
export interface Part { entry: Entry; cut: Cut; mesh: Mesh; lights: PlacedLight[]; mid: Vector3; size: number }

/** Something that carries people. The land is one and never goes anywhere. */
export class Body {
  readonly deck: Deck; readonly group = new Group(); readonly parts = new Map<string, Part>();
  speed = 0; under = false; phase: number; stale = false;
  constructor(id: string, phase = 0) { this.deck = deck(id); this.group.name = id; this.phase = phase; }
  get id() { return this.deck.id; }
  world(p: V3, out = new Vector3()): Vector3 { return out.set(...p).applyMatrix4(this.group.matrixWorld); }
}

const NEARBY: Partial<Record<Area, (x: number) => boolean>> = { yard: x => x < -92, landing: x => x > 66, rise: x => x > 66 };
const FAR: Partial<Record<Area, string>> = { yard: 'yardFar', landing: 'landingFar', rise: 'riseFar' };
const BOATS = ['ferry', 'launch', 'rowboat'] as const, ABOARD: Partial<Record<Area, string>> = { ferry: 'ferry', launch: 'launch', bus: 'bus', row: 'rowboat', under: 'under' };

export class TownSet {
  readonly ground = new Ground(); readonly land: Body; readonly bodies: Record<string, Body>;
  readonly paint: ShaderMaterial; readonly trips: Record<string, Trip | undefined> = {};
  /** Fraction of the wheel's lock, the swing of the bell and the pull on its cord. */
  helm = 0; pull = 0; swing = 0;
  /** Pushed off her line by whoever has hold of her: how far round, how far to the left and how far on. */
  readonly adrift: Record<string, { yaw: number; side: number; on: number; held: boolean }> = {};
  readonly wheel = new Object3D(); readonly cord = new Object3D(); readonly gangW = new Object3D(); readonly gangE = new Object3D(); readonly planks = { west: plank('west'), east: plank('east') };
  /** Birds, and anything else that belongs to nobody. */
  readonly air = new Group(); readonly moving: Moving; readonly traffic: Traffic; readonly concert = new Concert(); readonly deep = new Undertow();
  /** Where the story is. Decides what is worth drawing. */
  now: Now = { place: '', area: null, year: 0, way: '', low: false };
  readonly stage: Stage; private shop: Shop; private asked = new Map<string, Promise<void>>(); private far = new Map<Area, Mesh>(); private wish = new Map<string, Options>(); private standing = new Map<string, string>(); private coming = new Map<string, { key: string; job: Promise<void> }>(); private wanted = new Set<Area>(); private seat = new Map<string, V3>();
  private gear?: RunningGear;
  private lamps: PlacedLight[] = []; private lampAge = 99; private carParts = new Map<CarKind, BufferGeometry>(); private cars: Mesh[] = []; private carList: { z: number; kind: CarKind; n: number }[] = [];
  private index = new Map<string, { body: Body; mark?: Mark; at: V3 }>(); private room = ''; fast = 0; lanterns = 7;
  still = false; t = 0; trainSpeed = 0; private lull = 1;

  constructor(stage: Stage, shop: Shop) {
    this.stage = stage; this.shop = shop; this.paint = paintMaterial();
    this.land = new Body('land'); this.bodies = { land: this.land, ferry: new Body('ferry', 0), launch: new Body('launch', 2.1), bus: new Body('bus', 4.4), rowboat: new Body('rowboat', 5.2), under: new Body('under', 1.3) };
    for (const b of Object.values(this.bodies)) { stage.scene.add(b.group); this.ground.add(b.deck); if (b !== this.land) b.deck.off = true; } for (const p of Object.values(this.planks)) this.ground.add(p);
    this.bodies.ferry.group.add(this.wheel, this.cord); this.wheel.position.set(...HELM); this.cord.position.set(...CORD);
    this.gangW.position.set(...HINGE.west); this.gangE.position.set(...HINGE.east); stage.scene.add(this.gangW, this.gangE, this.air, this.deep.group);
    for (let i = 0; i < CARS; i++) { const m = new Mesh(undefined, this.paint); m.visible = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = true; this.cars.push(m); stage.scene.add(m); }
    this.moving = new Moving(this, shop); this.traffic = new Traffic(this, shop);
  }

  // ---- clocks
  private dials = new Map<string, { big: Mesh; small: Mesh; hold: Object3D }>();
  /** Every clock in town is right, give or take the one in the hangar. */
  private wind() {
    for (const c of CLOCKS) {
      const hit = this.index.get(c.on); let d = this.dials.get(c.on); if (!hit) { if (d) d.hold.removeFromParent(); continue; }
      if (!d) { const cut = (l: number, w: number, z: number) => { const k = new Kit(1); k.paint({ c: c.ink ?? 0x1b1512, m: 0, vary: 0 }).prism([[-w, -l * .16], [w, -l * .16], [w * .5, l], [-w * .5, l]], 0, .0025 * c.r / .13); const m = this.piece(k.build()); m.castShadow = false; m.geometry.rotateX(-Math.PI / 2); m.position.z = z + .003; return m; }; d = { big: cut(c.r * .82, c.r * .045, .004), small: cut(c.r * .56, c.r * .065, .001), hold: new Object3D() }; d.hold.add(d.big, d.small); this.dials.set(c.on, d); }
      const e = LAYOUT.find(e => idOf(e) === c.piece); d.hold.position.set(...hit.at); d.hold.rotation.y = (c.on === 'room.clock' && this.wish.get('room')?.kind === 'class' ? 0 : c.ry) + (e?.ry ?? 0); if (d.hold.parent !== hit.body.group) hit.body.group.add(d.hold);
    }
  }
  private tellTime(t: number) { const m = ((t % 1440) + 1440) % 1440; for (const [id, d] of this.dials) { const q = m + (id === 'floor.clock' ? this.fast : 0), tick = Math.floor(q) + Math.max(0, (q % 1) * 6 - 5); d.big.rotation.z = -tick / 60 * Math.PI * 2; d.small.rotation.z = -q / 720 * Math.PI * 2; const c = CLOCKS.find(c => c.on === id)!, p = this.index.get(id)?.body.parts.get(c.piece); d.hold.visible = p?.mesh.visible ?? false; } }

  // ---- building
  private body(area: Area): Body { return this.bodies[ABOARD[area] ?? 'land']; }
  /** As it was drawn, then as the town's record has it, then as this scene says. */
  private options(e: Entry): Options {
    const id = idOf(e), opt = { ...e.opt, ...(e.piece === 'farShore' && (this.stage.tier ?? 'high') !== 'high' ? { fine: .6 } : {}), ...this.record.get(id), ...this.wish.get(id) };
    // Only a scene inside the works can put people back in a closed bay.
    // Dell can still be playing with the band out on the sandbar years later.
    if (this.now.area !== 'works' && this.record.get('hangar')?.shut && (id === 'hangar' || id === 'yardGate' || INSIDE_WORKS.includes(id))) {
      return { ...opt, bays: 0, four: 'shut' };
    }
    return opt;
  }
  private record = new Map<string, Options>();
  /** What the town's record says about its buildings, by the minute something is set in. */
  known: Readonly<Record<number, Walls>> = {};
  /** The scene that is coming is set at this minute. If nobody has looked it up, everything stays the way it was last seen. */
  asOf(t: number): void { const w = this.known[t]; if (w || !onRecord(t)) this.recall(w ?? null); }
  /** Every building as it says here, from the next time any of them is put up. */
  recall(w: Walls | null): void { for (const [id, o] of kept(w)) this.record.set(id, o); }
  private raise(e: Entry): Promise<void> {
    const id = idOf(e), opt = this.options(e), at = this.seat.get(id) ?? e.at, key = JSON.stringify([opt, at ?? 0]); if (this.standing.get(id) === key) return Promise.resolve(); const c = this.coming.get(id); if (c?.key === key) return c.job;
    const job = (async () => {
      const cut = await this.shop.cut(e.piece, opt, false, this.stage.bounce.on); if (this.coming.get(id)?.key !== key) return; this.coming.delete(id); if (!cut) return; const body = this.body(e.area), old = body.parts.get(id); if (old) { body.group.remove(old.mesh); old.mesh.geometry.dispose(); for (const c of old.mesh.children) (c as Mesh).geometry?.dispose(); this.stage.water.hide = this.stage.water.hide.filter(m => m !== old.mesh); }
      if (cut.bed) this.chart(cut.bed); const mesh = standing(cut, this.paint), [x, y, z] = at ?? [0, 0, 0], ry = e.ry ?? 0; mesh.name = id; mesh.castShadow = !e.noShade; mesh.receiveShadow = true; mesh.position.set(x, y, z); mesh.rotation.y = ry; if (!cut.index.length) mesh.visible = false; else { if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere(); } body.group.add(mesh);
      if (body === this.land) { mesh.matrixAutoUpdate = false; mesh.updateMatrix(); } if (e.inside) { this.stage.water.hide.push(mesh); mesh.userData.close = true; } else if (e.inland) this.stage.water.hide.push(mesh);
      const ball = cut.index.length ? mesh.geometry.boundingSphere! : null; body.parts.set(id, { entry: e, cut, mesh, lights: cut.lights.map(l => placeLight(l, x, y, z, ry)), mid: ball ? ball.center.clone().applyAxisAngle(new Vector3(0, 1, 0), ry).add(new Vector3(x, y, z)) : new Vector3(x, y, z), size: ball?.radius ?? 0 }); this.standing.set(id, key); body.stale = true; this.lampAge = 99;
      if (e.sham) delete cut.flat; if (cut.flat) { mesh.updateMatrix(); this.stage.bounce.part(id, body.id, body === this.land ? null : body.group, cut.flat, cut.zones, (mesh.geometry.boundingBox ?? new Box3()).clone().applyMatrix4(mesh.matrix), x, y, z, ry); delete cut.flat; }
    })(); this.coming.set(id, { key, job }); return job;
  }
  /** Pieces somebody has taken out of the picture, to put their own versions of them where they stood. */
  readonly lent = new Set<string>(); /** Which banks are drawn in full from here. */ near: Record<'yard' | 'landing' | 'rise', boolean> = { yard: false, landing: false, rise: false };
  /** What a piece is made of under this record, in this year, if no scene has said anything about it. */
  like(e: Entry, w: Walls | null, year: number): Options { const id = idOf(e); return { ...e.opt, ...kept(w).find(([p]) => p === id)?.[1], ...aged(year, this.now.way).find(([p]) => p === id)?.[1] }; }
  /** One more of it, made of something else, in the very same place. Nobody sees it until it is made visible. */
  async spare(e: Entry, opt: Options): Promise<Part | null> {
    const cut = await this.shop.cut(e.piece, opt); if (!cut) return null; const mesh = standing(cut, this.paint), [x, y, z] = this.seat.get(idOf(e)) ?? e.at ?? [0, 0, 0], ry = e.ry ?? 0; mesh.name = idOf(e); mesh.castShadow = !e.noShade; mesh.receiveShadow = true; mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.visible = false; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); if (cut.index.length && !mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere(); this.land.group.add(mesh); if (e.inside || e.inland) this.stage.water.hide.push(mesh);
    const ball = cut.index.length ? mesh.geometry.boundingSphere! : null; return { entry: e, cut, mesh, lights: cut.lights.map(l => placeLight(l, x, y, z, ry)), mid: ball ? ball.center.clone().applyAxisAngle(new Vector3(0, 1, 0), ry).add(new Vector3(x, y, z)) : new Vector3(x, y, z), size: ball?.radius ?? 0 };
  }
  /** Whether anybody could see it from here, if it was there. */
  sees(p: Part, eye: Vector3): boolean { const e = p.entry, a = e.area, up = e.unless ? this.land.parts.get(e.unless) : undefined; if (up && this.sees(up, eye)) return false; return p.cut.index.length > 0 && (e.when ? e.when(this.now) : true) && (a === 'yard' || a === 'landing' || a === 'rise' ? this.near[a] || !this.far.has(a) : e.inside ? eye.distanceTo(p.mid) < (p.size + e.inside) * (e.small && this.stage.tier !== 'high' ? .6 : 1) : true); }
  /** A part of town as the record has it at some other time, put up while nobody is there to see. */
  lay(w: Walls | null, year: number, ...areas: Area[]): Promise<void> { const said = new Map(kept(w)), time = new Map(aged(year, this.now.way)); for (const e of LAYOUT) if (areas.includes(e.area)) { const id = idOf(e), y = time.get(id); if (said.has(id)) this.record.set(id, said.get(id)!); if (y) this.put([[id, y]]); } return this.need(...areas); }
  /** Done with it. */
  scrap(p: Part): void { p.mesh.removeFromParent(); p.mesh.geometry.dispose(); for (const c of p.mesh.children) (c as Mesh).geometry?.dispose(); this.stage.water.hide = this.stage.water.hide.filter(m => m !== p.mesh); }
  /** What is standing there now, and what it was made of. */
  now_(id: string): { part: Part; made: string } | null { const p = this.land.parts.get(id), k = this.standing.get(id); return p && k ? { part: p, made: k } : null; }
  /** Work out again who can stand where, once, however many pieces went up. */
  private refresh() {
    let any = false; for (const b of Object.values(this.bodies)) if (b.stale) { b.stale = false; any = true; const off = b.deck.off; dress(b.deck, [...b.parts.values()].map(p => ({ entry: { ...p.entry, at: this.seat.get(idOf(p.entry)) ?? p.entry.at }, cut: p.cut }))); b.deck.off = b === this.land ? false : off && !b.parts.size; this.ground.reset(b.deck); } if (!any) return;
    this.index.clear(); for (const b of Object.values(this.bodies)) { for (const [k, v] of Object.entries(b.deck.anchors)) this.index.set(k, { body: b, at: v }); for (const [k, v] of Object.entries(b.deck.marks)) { const a = this.index.get(k); this.index.set(k, { body: b, at: a?.at ?? v.at, mark: v }); } }
    this.wind(); this.moving.settle();
  }
  /** Where an anchor is in the space of whatever carries it. */
  spot(name: string): { at: V3; body: Body } | null { this.refresh(); return this.index.get(name) ?? null; }

  /** Have these areas ready. Resolves when every piece in them is standing. */
  async need(...areas: Area[]): Promise<void> {
    for (const a of areas) this.wanted.add(a); const list = LAYOUT.filter(e => areas.includes(e.area) && (!e.when || e.when(this.now) || APPEARS.has(e.area)));
    const jobs: Promise<unknown>[] = [...list.map(e => this.raise(e)), ...areas.map(a => this.moving.need(a)), ...areas.map(a => this.traffic.need(a))];
    if (areas.includes('freight')) for (const kind of ['locomotive', 'boxcar', 'flatcar', 'tankcar'] as const) jobs.push(this.once('car:' + kind, async () => { const c = await this.shop.cut(kind); if (c) this.carParts.set(kind, toGeometry(c)); }));
    if (areas.includes('under')) jobs.push(this.deep.build((p, o) => this.shop.cut(p, o)));
    if (areas.includes('ferry')) jobs.push(this.once('helm', async () => {
      const [w, c, g] = await Promise.all([this.shop.cut('shipWheel'), this.shop.cut('bellCord'), this.shop.cut('gangway')]); if (w) this.wheel.add(this.piece(w)); if (c) this.cord.add(this.piece(c)); if (g) { this.gangW.add(this.piece(g)); this.gangE.add(this.piece(g)); }
    }));
    await Promise.all(jobs); this.refresh();
  }
  /** Both banks and the woods behind them, for looking at from the other one. */
  async outline(): Promise<void> { await Promise.all([this.need('river'), ...(['yard', 'landing', 'rise'] as const).map(a => this.distant(a))]); }
  private distant(a: 'yard' | 'landing' | 'rise'): Promise<void> {
    const id = FAR[a]!, opt: Options = { ...this.record.get(id), ...(a === 'landing' ? { lanterns: this.lanterns } : {}) }, key = JSON.stringify(opt); if (this.standing.get(id) === key) return Promise.resolve(); const c = this.coming.get(id); if (c?.key === key) return c.job;
    const job = (async () => {
      const cut = await this.shop.cut(id, opt); if (this.coming.get(id)?.key !== key) return; this.coming.delete(id); if (!cut) return; const m = standing(cut, this.paint), old = this.far.get(a); m.name = id; m.matrixAutoUpdate = false;
      if (old) { m.visible = old.visible; old.removeFromParent(); old.geometry.dispose(); for (const c of old.children) (c as Mesh).geometry?.dispose(); } this.stage.scene.add(m); this.far.set(a, m); this.standing.set(id, key);
    })(); this.coming.set(id, { key, job }); return job;
  }
  /** The one window in the works that anybody ever answers. Only there once a script has said something about it. */
  private pane: Mesh | null = null;
  watched(): Promise<void> { return this.once('yardLamp', async () => { const c = await this.shop.cut('yardLamp'); if (!c) return; const m = new Mesh(toGeometry(c), this.paint); m.matrixAutoUpdate = false; m.visible = false; this.stage.scene.add(m); this.pane = m; }); }
  piece(c: Cut): Mesh { const m = standing(c, this.paint); m.castShadow = m.receiveShadow = true; return m; }
  private once(k: string, f: () => Promise<void>): Promise<void> { let p = this.asked.get(k); if (!p) this.asked.set(k, p = f()); return p; }

  /** Another story. Whatever the last one said about the scenery was about another day. */
  forget() { this.clearConcert(); this.wish.clear(); this.lanterns = 7; this.now = { ...this.now, way: '', low: false }; }
  private chart(bed = this.land.parts.get('farShore')?.cut.bed) { if (bed) this.stage.water.bed(this.concert.active ? shoal(bed) : bed); }
  private clearConcert() { if (this.concert.active) { this.concert.forget(); this.stage.water.level = 0; this.chart(); } }
  /** What a script says about the scenery: a padlock, a year, a number of lanterns. Anything already standing is built again. */
  private snap = false;
  change(piece: string, opt: Options): Promise<void> { if (!this.say(piece, opt)) return Promise.resolve(); return this.catchUp(); }
  private say(piece: string, opt: Options): boolean {
    if (piece === 'concert') {
      const was = this.concert.active; this.concert.say(opt, this.snap);
      if (this.concert.active !== was) this.chart();
      return false;
    }
    if (piece === 'under') { this.lines = Number(opt.lines ?? this.lines); return false; }
    if (piece === 'floor.clock') { this.fast = Number(opt.fast) || 0; return false; } if (piece === 'bar') { void this.moving.iron.say(opt, this.snap); return false; } if (piece === 'town') { this.now = { ...this.now, year: Number(opt.year ?? this.now.year), way: String(opt.way ?? this.now.way) }; return this.put(aged(this.now.year, this.now.way)); }
    if (piece === 'spit') { this.now = { ...this.now, low: !!opt.height }; } if (piece === 'lanternRail') this.lanterns = Number(opt.lit ?? opt.lanterns ?? this.lanterns); if (piece === 'home') this.seat.set('home', homeAt(String(opt.bank ?? 'riseMid'))); if (piece === 'room') this.room = String(opt.kind ?? ''); if (piece === 'hall') this.side = String(opt.side ?? '');
    return this.put(meaning(piece, opt));
  }
  private put(list: [string, Options][]): boolean { let any = false; for (const [id, o] of list) { if (!LAYOUT.some(e => idOf(e) === id)) continue; const was = this.wish.get(id), next = { ...was, ...o }; if (JSON.stringify(next) === JSON.stringify(was ?? {})) continue; this.wish.set(id, next); any = true; } return any; }
  private catchUp(): Promise<void> { return Promise.all(LAYOUT.filter(e => this.wanted.has(e.area) && this.standing.has(idOf(e))).map(e => this.raise(e))).then(() => this.refresh()); }
  /** The curtain is down. Set the stage for a place and a year, with everything the script has said so far about how it looks. */
  async scene(place: string, year: number, said: readonly (readonly [string, Options])[], more = false): Promise<void> {
    if (place !== 'spit') this.clearConcert();
    for (const [p, o] of said) if (p === 'room') this.room = String(o.kind ?? ''); const real = place === 'room' ? ROOMS[this.room] : undefined, home = PLACES[place], area = real?.area ?? home?.area ?? null, needs = real ? Object.values(PLACES).find(p => p.area === real.area)!.needs : home?.needs ?? [['landing', 'ferry'], []];
    if (area === null) this.missing.add('place ' + place); this.now = { ...this.now, place, area, year }; this.put(aged(year, this.now.way)); this.snap = true; if (!more) this.say('bar', RACKED); for (const [p, o] of said) this.say(p, o); this.snap = false; if (place === 'spit') this.now.low = true;
    if (more) { void this.need(...needs[1]); return; } await Promise.all([this.need(...needs[0]), this.concert.active ? this.need('row') : null, place === 'under' ? null : this.outline()]);
  }
  soon(place: string): Promise<void> { const real = place === 'room' ? ROOMS[this.room] : undefined, needs = real ? Object.values(PLACES).find(p => p.area === real.area)!.needs : PLACES[place]?.needs; return needs ? this.need(...needs[1]) : Promise.resolve(); }
  ready(area: Area): boolean { return LAYOUT.filter(e => e.area === area && !e.when).every(e => this.standing.has(idOf(e))); }

  // ---- finding things
  private real(name: string): string { if (name.startsWith('room.') && ROOMS[this.room]) return ROOMS[this.room].names[name.slice(5)] ?? ROOMS[this.room].names.me; return name in BAND && this.wish.get('hallInside')?.use === 'gig' ? BAND[name] : name; }
  /** Where a name is right now, in the world. */
  where(said: string): Where {
    this.refresh(); if (said === 'under.desk') { const at = this.deep.desk.eyes(this.stage.camera.aspect); at.y -= 1.5; return { at, face: Math.PI, pose: 'stand', h: 0, body: this.bodies.under, stand: true }; }
    if (said.startsWith('under.') && said !== 'under.eye') return { at: this.deep.where(said), face: 0, pose: 'stand', h: 0, body: this.bodies.under, stand: false };
    const name = this.real(said), other = ALIAS[name], own = this.index.get(name), hit = own && (own.mark || !NOTES[name]) ? own : NOTES[name] ? undefined : this.index.get(other ?? '');
    if (hit) { const { body, mark } = hit; return { at: body.world(mark?.at ?? hit.at), face: (mark?.face ?? 0) + body.deck.ry, pose: mark?.pose ?? 'stand', h: mark?.h ?? 0, body, stand: !!mark }; }
    const note = NOTES[name] ?? NOTES[other ?? '']; if (note) return { at: new Vector3(...note.at), face: note.face ?? 0, pose: note.pose ?? 'stand', h: note.h ?? 0, body: this.land, stand: true };
    const point = POINTS[name] ?? POINTS[other ?? '']; if (point) return { at: new Vector3(...point), face: 0, pose: 'stand', h: 0, body: this.land, stand: false };
    if (name === 'bus.ahead') { const b = this.bodies.bus; return { at: b.world([16, 1.6, 0]), face: 0, pose: 'stand', h: 0, body: b, stand: false }; }
    const moving = /^(ferry|launch|bus)\./.exec(name)?.[1]; if (moving) { this.missing.add(name); const b = this.bodies[moving]; return { at: b.world([0, 1.6, 0]), face: b.deck.ry, pose: 'stand', h: 0, body: b, stand: true }; }
    const spot = name in SPOTS ? name as SpotId : NEAR[name.split('.')[0].replace(/\d+$/, '')], n = Number(/(\d+)$/.exec(name)?.[1] ?? 0), p = spotPoint(spot ?? 'square'); if (n) { p[0] += (n % 4 - 1.5) * 1.3; p[2] += (Math.floor(n / 4) - 1) * 1.5; }
    if (!spot || name in SPOTS === false) this.missing.add(name); return { at: new Vector3(...p), face: 0, pose: 'stand', h: 0, body: this.land, stand: true };
  }
  /** The same, for something put down there. */
  top(said: string): Where { const t = TOPS[this.real(said)]; return typeof t === 'string' ? this.where(t) : t ? { at: new Vector3(...t), face: 0, pose: 'stand', h: 0, body: this.land, stand: false } : this.where(said); }
  readonly missing = new Set<string>();
  has(said: string): boolean { this.refresh(); const name = this.real(said); return this.index.has(name) || name in NOTES || name in POINTS || this.index.has(ALIAS[name] ?? '') || (ALIAS[name] ?? '') in NOTES || (ALIAS[name] ?? '') in POINTS || said.startsWith('under.'); }
  /** Every mark whose name starts like this. */
  marks(start: string): string[] { this.refresh(); return [...this.index].filter(([k, v]) => v.mark && k.startsWith(start)).map(([k]) => k); }
  zone(p: Vector3): Zone | null { this.refresh(); return this.ground.zone(p.x, p.y, p.z); }

  // ---- moving things
  private readonly off = new Vector3();
  private place(b: Body, x: number, y: number, z: number, ry: number, pitch: number, roll: number) { const d = b.deck; d.x = x; d.y = y; d.z = z; d.ry = ry; b.group.position.set(x, y, z); b.group.rotation.set(roll, ry, pitch, 'YXZ'); b.group.updateMatrixWorld(true); }
  private boat(id: typeof BOATS[number], t: number) { return this.concert.boat(id, boatAt(id, this.trips[id], t), t); }
  /** Where something that moves will be at a minute, give or take the sea. */
  berth(b: Body, t: number): Frame { const id = b.id; if (id === 'bus') { const q = busAt(this.trips.bus, t); return { x: q.x, y: 2.1, z: q.z, ry: q.ry }; } if (id === 'ferry' || id === 'launch' || id === 'rowboat') { const p = this.boat(id, t); return { x: p.x, y: this.stage.water.level, z: p.z, ry: p.ry }; } return b.deck; }
  /** Is she still running? In some of these years she is not. */
  get ferry(): boolean { return !(this.now.year >= 34 && (this.now.way === 'call' || this.now.way === 'none')); }
  /** The share of the hands with something to do, and whether the machine is one of them. */
  busy = .6;
  private drawn: string | undefined;
  update(dt: number, t: number, time: number, eye: Vector3, ahead: Vector3) {
    this.refresh(); this.t = t; this.tellTime(t); const sway = this.still ? 0 : 1, w = this.stage.water, deep = this.now.place === 'under', inland = this.now.area === 'station'; let slot: 0 | 1 = 0;
    if (this.concert.active) w.level = this.concert.update(this.air, this.paint, dt, t, time, this.still, eye);
    let oars = this.now.area === 'row';
    for (const id of BOATS) {
      const b = this.bodies[id], p = { ...this.boat(id, t) }, small = id === 'launch' ? 2.4 : id === 'rowboat' ? 2.9 : 1, f = b.phase;
      const heave = (Math.sin(time * .83 + f) * .022 + Math.sin(time * 1.37 + f * 2) * .012) * small * sway, roll = (Math.sin(time * .61 + f) * .0052 + Math.sin(time * 1.13 + f) * .0024) * small * sway, pitch = (Math.sin(time * .71 + f + 1) * .0024 + p.speed * .0009) * small * sway;
      const a = this.adrift[id]; if (a) { const c = Math.cos(p.ry), q = Math.sin(p.ry); p.x += c * a.on - q * a.side; p.z += -q * a.on - c * a.side; p.ry += a.yaw; if (!a.held) { const k = Math.exp(-dt * .9); a.yaw *= k; a.side *= k; a.on *= k; if (Math.abs(a.yaw) + Math.abs(a.side) + Math.abs(a.on) < .002) delete this.adrift[id]; } }
      this.place(b, p.x, w.level + heave, p.z, p.ry, pitch, roll); b.speed = p.speed; b.under = p.under; b.deck.off = !b.parts.size || (id === 'ferry' && !this.ferry) || (id === 'rowboat' && this.concert.active && !this.concert.rowing);
      b.group.visible = !deep && !inland && b.parts.size > 0 && (id !== 'ferry' || this.ferry) && (id !== 'rowboat' || (this.concert.active ? this.concert.rowing : this.now.area === 'row' || this.now.place === 'pier' || this.trips.rowboat !== undefined));
      if (id === 'rowboat' && this.concert.rowing && p.under) oars = true;
      if (id !== 'rowboat' || oars) { w.setWake(slot, { x: p.x, z: p.z, heading: -p.ry, speed: b.group.visible ? Math.min(1, p.speed / 1.6) : 0, length: id === 'ferry' ? 20 : id === 'launch' ? 6 : 3.6 }); slot = 1; }
    }
    // There are two wakes to be had. The ferry has the first; the other goes to whichever of these is under way, or is nearer if both are.
    { const own = this.traffic.update(dt, t, time, eye, this.still), l = this.bodies.launch; if (own && !oars && (!(l.group.visible && l.speed > .05) || Math.hypot(eye.x - own.x, eye.z - own.z) < Math.hypot(eye.x - l.group.position.x, eye.z - l.group.position.z))) w.setWake(1, own); }
    if (this.drawn !== this.stage.tier) { this.drawn = this.stage.tier; if (this.standing.has('farShore')) void this.raise(LAYOUT.find(e => e.piece === 'farShore')!); }
    const bus = this.bodies.bus, q = busAt(this.trips.bus, t); this.place(bus, q.x, 2.1, q.z, q.ry, 0, bus.under && !this.still ? Math.sin(time * 9) * .0011 : 0); bus.speed = q.speed; bus.under = q.under; bus.group.visible = !q.away && !deep && !inland; bus.deck.off = q.away || !bus.parts.size;
    { const u = this.bodies.under; this.lull += ((this.deep.desk.open ? .1 : 1) - this.lull) * Math.min(1, dt * .8); const q = sway * this.lull; this.place(u, 120 + Math.sin(time * .05) * .3 * q, -Undertow.DEEP - 1.5 + Math.sin(time * .19) * .09 * q, -30 + Math.cos(time * .043) * .3 * q, Math.sin(time * .037) * .06 * q, 0, 0); u.deck.off = !deep; u.group.visible = deep; }
    // Gangways sit on the boat while she is alongside and lift clear when she goes.
    const home = this.bodies.ferry;
    const lift = this.off.set(GANG.centre, FERRY.deck, -2.75).applyMatrix4(home.group.matrixWorld).y - FERRY.deck;
    for (const [g, side] of [[this.gangW, 'west'], [this.gangE, 'east']] as const) {
      const bridge = this.planks[side];
      g.rotation.x = updateGangway(bridge, home.deck, home.under, lift);
      g.visible = !deep && !inland;
      if (!g.visible) bridge.off = true;
    }
    this.wheel.rotation.x = this.helm; this.cord.position.y = CORD[1] - this.pull * .17; this.cord.rotation.x = this.swing * .16; this.cord.rotation.z = this.swing * .05; this.swing *= Math.exp(-dt * .9);
    this.trainSpeed = freightAt(this.trips.freight, t, this.carList);
    this.cars.forEach((m, i) => { const c = this.carList[i], g = c && this.carParts.get(c.kind); m.visible = !!g && !deep && !inland; if (!g) return; if (m.geometry !== g) m.geometry = g; m.position.set(LAND.track, LAND.bankTop + .02, c.z); m.rotation.y = -Math.PI / 2; });
    const detailed = this.stage.tier !== 'low' && this.trainSpeed > 0 && !deep && !inland;
    if (!this.gear && detailed && this.carParts.size && Math.abs(eye.x - LAND.track) < 22) {
      this.gear = new RunningGear(this.paint);
      this.stage.scene.add(this.gear.trucks, this.gear.wheels);
    }
    if (this.gear && !detailed) this.gear.wheels.visible = this.gear.trucks.visible = false;
    this.land.group.visible = !deep; this.air.visible = !deep && !inland; this.stage.deep = deep; if (deep) { if (!this.deep.group.visible) this.deep.enter(this.bodies.under.group.position, this.lines); this.deep.still = this.still; this.deep.update(dt, time, eye); } else if (this.deep.group.visible) this.deep.leave();
    // Both banks in outline from the middle of the river, only the near one in full, and no rooms nobody could see into.
    const near = this.near = { yard: NEARBY.yard!(eye.x), landing: NEARBY.landing!(eye.x), rise: NEARBY.rise!(eye.x) }, full = { yard: this.ready('yard'), landing: this.ready('landing'), rise: this.ready('rise') };
    for (const p of this.land.parts.values()) { const e = p.entry, a = e.area; if (!p.cut.index.length) continue; p.mesh.visible = (!inland || a === 'station') && this.sees(p, eye); if (e.when) this.stage.bounce.stand(idOf(e), e.when(this.now)); }
    for (const id of this.lent) { const p = this.land.parts.get(id); if (p) p.mesh.visible = false; }
    // Nobody sees a screw across the street, or what is on the shelf of a bus.
    for (const b of Object.values(this.bodies)) for (const p of b.parts.values()) { if (b !== this.land && p.entry.inside) p.mesh.visible = p.cut.index.length > 0 && this.off.copy(p.mid).applyMatrix4(b.group.matrixWorld).distanceTo(eye) < p.size + p.entry.inside; const f = p.mesh.userData.fine as Mesh | undefined; if (f) f.visible = b === this.land ? eye.distanceTo(p.mid) < p.size + 24 : eye.distanceTo(b.group.position) < 34; }
    for (const a of ['yard', 'landing', 'rise'] as const) { const m = this.far.get(a); if (m) m.visible = !deep && !inland && (!near[a] || !full[a]); }
    if (this.pane) this.pane.visible = this.far.get('yard')?.visible ?? false;
    { const p = this.land.parts.get('hallPanes'), r = this.land.parts.get('hallInside'); if (p && r?.mesh.visible) p.mesh.visible = false; }
    this.hinge(dt, eye); this.switches(dt);
    this.moving.update(dt, t, time, eye, this.still);
    if ((this.lampAge += dt) > .2) {
      this.lampAge = 0; this.lamps.length = 0;
      for (const b of Object.values(this.bodies)) { if (!b.group.visible) continue; for (const p of b.parts.values()) { if (!p.mesh.visible) continue; if (b === this.land) this.lamps.push(...p.lights); else for (const l of p.cut.lights) this.lamps.push(placeLight({ ...l, at: l.at }, b.deck.x, b.deck.y, b.deck.z, b.deck.ry)); } }
      this.extra(this.lamps); const out = (l: PlacedLight) => SWITCHED.some(([lamp, at, by]) => this.resting(lamp) < .5 && Math.abs(l.x - at[0]) < by[0] && Math.abs(l.y - at[1]) < by[1] && Math.abs(l.z - at[2]) < by[2]); this.burning = this.lamps.filter(l => !out(l)); this.stage.post.hush = this.burning.length < this.lamps.length && this.lamps.some(l => Math.hypot(l.x - eye.x, l.z - eye.z) < 9 && Math.abs(l.y - eye.y) < 3 && out(l)) ? 1 : 0;
    }
    chooseLamps(this.lamps, eye, ahead);
    { const b = this.stage.bounce; b.open(deep || inland ? null : near.yard && full.yard ? YARD : near.landing && full.landing ? TOWN : null); b.update(eye, this.burning, dt); b.tag(); }
  }
  /** Somebody is standing at Wren's front door, or on the stair outside it. */
  ajar = false; private swung = 0;
  threshold(p: Vector3, up = 0): boolean { return Math.hypot(p.x - THRESHOLD[0], p.z - THRESHOLD[2]) < 1.4 && Math.abs(p.y - up - THRESHOLD[1]) < 1; }
  private hinge(dt: number, eye: Vector3) {
    const d = this.land.parts.get('wrenDoor'); if (!d) return; const to = this.ajar || this.threshold(eye, 1.4) ? 1 : 0, was = this.swung;
    this.swung += (to - was) * Math.min(1, dt * (to ? 5 : 2.4)); if (Math.abs(to - this.swung) < .002) this.swung = to; if (this.swung === was && d.mesh.rotation.y === HUNG + was * 2.62) return; d.mesh.rotation.y = HUNG + this.swung * 2.62; d.mesh.updateMatrix(); d.mesh.updateMatrixWorld(true);
  }
  /** Lamps that can be put out: 1 is lit and 0 is not. What a hand is doing to one of them this second, and how it was left. */
  readonly lit: Record<string, number> = {}; readonly rest: Record<string, number> = {}; private readonly out = SWITCHED.map(() => 0);
  resting(lamp: string): number { return this.rest[lamp] ?? (lamp === 'hall' && this.wish.get('hallInside')?.use === 'dark' ? 0 : 1); }
  /** A filament takes a moment either way. With motion turned down it takes longer, and never goes the whole way there and back. */
  private switches(dt: number) {
    for (let i = 0; i < SWITCHED.length; i++) {
      const [lamp, at, by] = SWITCHED[i], left = 1 - this.resting(lamp), now = this.lit[lamp], to = now === undefined ? left : left + (1 - now - left) * (this.still ? .45 : 1), e = Math.min(1, dt * (this.still ? 5 : 26));
      this.out[i] += (to - this.out[i]) * (dt ? e : 1); if (Math.abs(to - this.out[i]) < .004) this.out[i] = to; look.uOutAt.value[i].set(at[0], at[1], at[2], this.out[i]); look.uOutBy.value[i].set(by[0], by[1], by[2]);
    }
  }
  /** The eye can turn after the cars move. Cull against this draw's camera. */
  rollFreight() {
    if (!this.gear || this.stage.tier === 'low' || this.trainSpeed <= 0) return;
    const c = this.stage.camera;
    this.gear.update(this.carList, this.cars, c.position, c);
  }
  /** The nearest car of the freight, while it is going by. */
  train(from: Vector3): V3 | null { let best: V3 | null = null, d = 320; if (this.trainSpeed > .3) for (const c of this.carList) { const l = Math.hypot(from.x + 249.5, from.z - c.z); if (l < d) { d = l; best = [-249.5, 3.3, c.z]; } } return best; }
  /** People, and how many, when there are enough of them to be a noise. */
  company: { at: V3; many: number } | null = null;
  /** Which side of the hall people have been asked to stand on, once it comes to a vote. */
  side = '';
  /** How many lamps are out up there, for somebody underneath. */
  lines = 14;
  /** The lamps a room is bright with: all but those that have been put out. One that somebody only blinks with counts the way it was left. */
  private burning: PlacedLight[] = [];
  /** Lamps somebody is carrying, or that a script has lit. */
  extra: (out: PlacedLight[]) => void = () => {};
}
/** The way in to Wren's, and which way her door hangs when it is shut. */
const THRESHOLD: V3 = [224.5, 5.5, -24.2], HUNG = -Math.PI / 2;
/** Everything out of doors on either bank that light comes back off. */
const YARD: Room = { id: 'out.yard', body: 'land', x: -254, y: 0, z: -9, w: 150, d: 110, h: 24, ry: 0, cells: 1, closed: false, open: true }, TOWN: Room = { id: 'out.town', body: 'land', x: 264, y: 0, z: -20, w: 156, d: 156, h: 34, ry: 0, cells: 1, closed: false, open: true };
/** Pieces that come and go inside an area that is always there. Built with the rest, shown when it is their turn. */
const APPEARS = new Set<Area>(['fair', 'home', 'room', 'spit', 'bridge', 'under']);
