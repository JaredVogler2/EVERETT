// The near end of the light mill: which rooms are worth having, where each one
// is kept, and when the sun or the lamps have moved enough to ask again.
import { ClampToEdgeWrapping, Data3DTexture, DataTexture, HalfFloatType, LinearFilter, RedFormat, RGBAFormat, Vector3, Vector4, type Box3, type Object3D, type PerspectiveCamera, type Texture, type WebGLRenderer } from 'three';
import type { Reply, Word } from '../../worker/bounce.ts';
import type { Zone } from '../kit.ts';
import type { PlacedLight } from '../lamps.ts';
import { LAMP_COUNT, look, skyToward } from '../look.ts';
import { rays, reach, type Bulb, type Weather } from './field.ts';
import { between, CELL, half, LEVELS, whole, OPEN, OPEN_RAYS, RAYS, type Baked, type Room } from './mill.ts';
import type { Patches } from './patches.ts';

export const ROOMS = 8; const SIDE = 4, WIDE = CELL * SIDE, TALL = LEVELS * 4;
const shelf = new Uint16Array(WIDE * TALL * WIDE * 4), rooms = new Data3DTexture(shelf, WIDE, TALL, WIDE), outside = new Data3DTexture(new Uint16Array(OPEN.nx * OPEN.levels * 4 * OPEN.nz * 4), OPEN.nx, OPEN.levels * 4, OPEN.nz), floor = new DataTexture(new Uint16Array(OPEN.nx * OPEN.nz), OPEN.nx, OPEN.nz, RedFormat, HalfFloatType);
for (const t of [rooms, outside]) { t.format = RGBAFormat; t.type = HalfFloatType; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = ClampToEdgeWrapping; t.generateMipmaps = false; t.unpackAlignment = 2; t.needsUpdate = true; }
floor.minFilter = floor.magFilter = LinearFilter; floor.unpackAlignment = 2; floor.needsUpdate = true;
const four = () => Array.from({ length: ROOMS }, () => new Vector4(0, -9999, 0, 0));
/** Shared by everything that is lit. */
export const bounced = {
  uRooms: { value: rooms }, uOpen: { value: outside }, uOpenFloor: { value: floor },
  /** Middle of the floor, and the cosine of how it is turned. */ uRoomAt: { value: four() },
  /** Half across, height, half along, and the sine. */ uRoomBy: { value: four() },
  /** Where it is kept, how many places each way, and whether to believe it. */ uRoomTo: { value: four() },
  /** How whatever carries it is turned. */ uRoomWay: { value: four() },
  uOpenAt: { value: new Vector4(0, 0, 1, 1) }, uOpenOn: { value: 0 },
  /** 1 while the eye itself is in one of them. */ uCave: { value: 0 },
  /** Which room each lamp hangs in, or −1. */ uLampRoom: { value: Array.from({ length: LAMP_COUNT }, () => -1) },
};

interface Den { room: Room; key: string; group: Object3D | null; data: Uint16Array | null; y: number; h: number; cell: number; /** The question still out, if there is one. */ ask: number; shown: Mood | null; pending: Mood | null; /** Something in it has changed, and when. */ bad: boolean; at: number; /** Whether it is a room or a glass house. */ shut: number; /** Somebody has seen to a lamp: from what light, to what, and how far that is. */ from?: Uint16Array; to?: Uint16Array; over?: number }
interface Mood { sun: [number, number, number]; light: number; tone: number; sky: number; lamp: number; lamps: string }
type RGB = [number, number, number];
/** What color several lights are, taken together, as bright as white. Each counts by how much of the picture it falls on, and hardly by how strong it is: nobody calls a room blue because of one patch by the window. */
export function cast(lights: readonly (readonly [r: number, g: number, b: number, share: number])[]): RGB | null {
  let r = 0, g = 0, b = 0, w = 0; for (const [R, G, B, k] of lights) { const l = R * .2126 + G * .7152 + B * .0722; if (l < 1e-6) continue; const s = k * l ** .25, low = l * .02; r += s * Math.log(Math.max(R, low) / l); g += s * Math.log(Math.max(G, low) / l); b += s * Math.log(Math.max(B, low) / l); w += s; }
  if (!w) return null; r = Math.exp(r / w); g = Math.exp(g / w); b = Math.exp(b / w); const l = r * .2126 + g * .7152 + b * .0722; return [r / l, g / l, b / l];
}
/** Where in the picture to ask, from the middle, and how much each counts. People look at what is before them more than at the ceiling. */
const ASK = [-.8, -.4, 0, .4, .8].flatMap(x => [[x, -.7, .8], [x, -.2, 1], [x, .35, .6]] as const);
/** Not rooms, whatever they say: more roof than wall. */
const AIRY = new Set(['shelter', 'crib', 'gus.porch', 'catwalk', 'bus shed']);
const DIRS = rays(RAYS), WIDEDIRS = rays(OPEN_RAYS), inside = (r: Room, x: number, y: number, z: number, by = 0): boolean => { const c = Math.cos(r.ry), s = Math.sin(r.ry), dx = x - r.x, dz = z - r.z; return Math.abs(dx * c - dz * s) < r.w / 2 + by && Math.abs(dx * s + dz * c) < r.d / 2 + by && y > r.y - .3 - by && y < r.y + r.h + by; };

export class Bounce {
  private say: (w: Word, t?: Transferable[]) => void = () => {}; private dens = new Map<string, Den>(); private cells: (string | null)[] = Array(SIDE * SIDE).fill(null); private asks = 0; private shown: Den[] = []; private clock = 9; private seat = new Vector3(0, 9999, 0); private out: Den | null = null; private parts = new Map<string, { zones: string[]; body: string; box: Box3; on: boolean }>(); on = false; private since = 9; private worker: Worker | null = null; private fresh: Den[] = []; private wide = false;
  /** Open ground, by the name of whatever the ground is part of. */
  region: Room | null = null;
  constructor(start: (() => Worker) | null) {
    if (!start) return; try { this.worker = start(); this.worker.onmessage = (e: MessageEvent<Reply>) => this.hear(e.data); this.worker.onerror = () => { this.on = false; this.worker = null; }; this.say = (w, t) => this.worker?.postMessage(w, t ?? []); this.on = true; } catch { this.on = false; }
  }
  /** A piece of the town has gone up, or been built again. */
  part(id: string, body: string, group: Object3D | null, flat: Patches, zones: readonly Zone[], box: Box3, x = 0, y = 0, z = 0, ry = 0) {
    if (!this.on) return; this.say({ k: 'part', part: { id, body, patches: flat, x, y, z, ry } }, [flat.p.buffer, flat.e.buffer, flat.c.buffer] as ArrayBuffer[]); const c = Math.cos(ry), s = Math.sin(ry), names: string[] = [];
    for (const q of zones) { if (q.sky > .46 || AIRY.has(q.name) || q.w * q.d < 1.2) continue; const key = `${id}/${q.name}`, room: Room = { id: key, body, x: q.x * c + q.z * s + x, y: q.y0 + y, z: -q.x * s + q.z * c + z, w: q.w, d: q.d, h: q.y1 - q.y0, ry: q.ry + ry, cells: q.w * q.d > 190 ? 2 : 1, closed: true }; names.push(key); this.den(key, room, group); }
    for (const k of this.parts.get(id)?.zones ?? []) if (!names.includes(k)) this.lose(k); this.parts.set(id, { zones: names, body, box, on: true }); this.stir(body, box); this.clock = 9;
  }
  /** It is there, or for the moment it isn't. */
  stand(id: string, on: boolean) { const p = this.parts.get(id); if (!p || p.on === on) return; p.on = on; this.say({ k: 'stand', id, on }); this.stir(p.body, p.box); }
  /** Anything near by has to be looked at again. */
  private stir(body: string, b: Box3) { const now = performance.now(); for (const d of this.dens.values()) { const r = d.room, w = Math.hypot(r.w, r.d) / 2 + 5; if (r.body === body && b.max.x > r.x - w && b.min.x < r.x + w && b.max.z > r.z - w && b.min.z < r.z + w && b.max.y > r.y - 1 && b.min.y < r.y + r.h * 1.5 + 5) { d.bad = true; d.at = now; } } }
  /** One bank, all of it, out of doors. */
  open(r: Room | null) { if (!this.on || r?.id === this.region?.id) return; if (this.region) this.lose(this.region.id); this.region = r; this.out = null; this.wide = false; if (r) { this.den(r.id, r, null); this.out = this.dens.get(r.id)!; } }
  private den(key: string, room: Room, group: Object3D | null) { const old = this.dens.get(key); if (old && JSON.stringify(old.room) === JSON.stringify(room)) { old.group = group; return; } this.say({ k: 'room', room }); this.dens.set(key, { room, key, group, data: old?.data ?? null, y: old?.y ?? room.y, h: old?.h ?? room.h, cell: old?.cell ?? -1, ask: 0, shown: null, pending: null, bad: true, at: performance.now(), shut: old?.shut ?? 0 }); if (old) { const i = this.shown.indexOf(old); if (i >= 0) this.shown[i] = this.dens.get(key)!; } }
  private lose(key: string) { const d = this.dens.get(key); if (!d) return; this.dens.delete(key); this.say({ k: 'forget', id: key }); this.leave(d); }
  private leave(d: Den) { if (d.cell >= 0) for (let i = 0; i < this.cells.length; i++) if (this.cells[i] === d.key) this.cells[i] = null; d.cell = -1; this.shown = this.shown.filter(e => e !== d); }
  private place(d: Den): boolean {
    if (d.cell >= 0) return true; const n = d.room.cells; for (let z = 0; z + n <= SIDE; z += n) for (let x = 0; x + n <= SIDE; x += n) { let free = true; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (this.cells[(z + a) * SIDE + x + b]) free = false; if (!free) continue; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) this.cells[(z + a) * SIDE + x + b] = d.key; d.cell = z * SIDE + x; if (d.data) this.fresh.push(d); return true; } return false;
  }
  /** Hand over what has come in. Only the rooms that changed. */
  flush(r: WebGLRenderer, dt: number) {
    for (const d of this.dens.values()) if (d.to && d.from) { d.over = Math.min(1, d.over! + dt / .4); d.data = d.over < 1 ? between(d.from, d.to, d.over) : d.to; if (d.over >= 1) d.from = d.to = undefined; if (!this.fresh.includes(d)) this.fresh.push(d); }
    const to = this.wide ? 1 : 0, on = bounced.uOpenOn; on.value = to > on.value ? Math.min(to, on.value + (look.uFade.value > .9 ? 1 : dt / 1.6)) : to; if (!this.fresh.length) return; const gl = r.getContext() as WebGL2RenderingContext;
    for (const d of this.fresh.splice(0)) { if (!d.data) continue; if (d === this.out) { outside.image.data = d.data; outside.needsUpdate = true; continue; } if (d.cell < 0) continue; const n = d.room.cells * CELL, x0 = d.cell % SIDE * CELL, z0 = Math.floor(d.cell / SIDE) * CELL, row = n * 4; for (let z = 0; z < n; z++) for (let y = 0; y < TALL; y++) { const from = (z * TALL + y) * row; shelf.set(d.data.subarray(from, from + row), (((z0 + z) * TALL + y) * WIDE + x0) * 4); }
      const own = (r.properties.get(rooms as Texture) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!own) continue;
      r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_3D, own);
      // Keep Three's unpack cache in sync. Otherwise a later byte map
      // with odd-width rows can accidentally inherit two-byte alignment.
      r.state.pixelStorei(gl.UNPACK_ALIGNMENT, rooms.unpackAlignment);
      r.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, rooms.flipY);
      r.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, rooms.premultiplyAlpha);
      gl.texSubImage3D(gl.TEXTURE_3D, 0, x0, 0, z0, n, TALL, n, gl.RGBA, gl.HALF_FLOAT, d.data);
    }
  }

  private hear(r: Reply) {
    for (const d of this.dens.values()) if (d.ask === r.ask) { d.ask = 0; if (!r.baked) { d.pending = null; return; } this.take(d, r.baked); return; }
  }
  private take(d: Den, b: Baked) {
    d.shut = b.shut;
    // A sky takes hours. A lamp takes a moment, and so do walls that were lit by one.
    if (d.data && d.data.length === b.data.length && d.cell >= 0 && d.shown && d.pending && d.shown.lamps !== d.pending.lamps && look.uFade.value < .9) { d.from = d.data.slice(); d.to = b.data; d.over = 0; d.y = b.y; d.h = b.h; d.shown = d.pending; d.pending = null; return; }
    d.to = undefined; d.data = b.data; d.y = b.y; d.h = b.h; d.shown = d.pending; d.pending = null;
    if (d === this.out) { if (b.floor) { const f = floor.image.data as unknown as Uint16Array; for (let i = 0; i < f.length; i++) f[i] = half(b.floor[i]); floor.needsUpdate = true; } bounced.uOpenAt.value.set(d.room.x - d.room.w / 2, d.room.z - d.room.d / 2, 1 / d.room.w, 1 / d.room.d); this.wide = true; } if (!this.fresh.includes(d)) this.fresh.push(d);
  }

  private v = new Vector3();
  /** The sun as somebody riding along sees it. */
  private mood(d: Den, lamp: number, lamps: string): Mood { const s = look.uSun.value, a = -(d.group?.rotation.y ?? 0), c = Math.cos(a), q = Math.sin(a), l = look.uSunColor.value, k = look.uShade.value; return { sun: [s.x * c + s.z * q, s.y, -s.x * q + s.z * c], light: l.r * .3 + l.g * .6 + l.b * .1, tone: l.r / Math.max(1e-4, l.g), sky: k.r * .3 + k.g * .6 + k.b * .1, lamp, lamps }; }
  private same(a: Mood, b: Mood): boolean { const d = a.sun[0] * b.sun[0] + a.sun[1] * b.sun[1] + a.sun[2] * b.sun[2], near = (x: number, y: number, k: number) => Math.abs(x - y) <= k * Math.max(x, y, .002); return a.lamps === b.lamps && Math.abs(a.lamp - b.lamp) < .03 && near(a.sky, b.sky, .04) && (a.light < .02 && b.light < .02 || d > .99992 && near(a.light, b.light, .04) && Math.abs(a.tone - b.tone) < .1); }

  /** Once a picture. `lamps` is every lamp there is, `still` names the ones that won't be carried off. */
  update(eye: Vector3, lamps: readonly PlacedLight[], dt: number, cut = false) {
    if (!this.on) return; this.clock += dt; this.since += dt; if (this.clock > .5 || cut || this.seat.distanceToSquared(eye) > 9) { this.clock = 0; this.seat.copy(eye); this.choose(eye); } const now = performance.now();
    const level = .06 + .94 * look.uLamps.value;
    for (let i = 0; i < ROOMS; i++) {
      const d = this.shown[i], at = bounced.uRoomAt.value[i], by = bounced.uRoomBy.value[i], to = bounced.uRoomTo.value[i]; if (!d || !d.data || d.cell < 0 || d.group && !seen(d.group)) { at.set(0, -9999, 0, 1); by.set(0, 0, 0, 0); to.set(0, 0, 0, 0); continue; }
      const g = d.group, turn = g?.rotation.y ?? 0, r = d.room, c = Math.cos(turn), s = Math.sin(turn); this.v.set(r.x * c + r.z * s, d.y, -r.x * s + r.z * c); if (g) this.v.add(g.position); at.set(this.v.x, this.v.y, this.v.z, Math.cos(turn + r.ry)); by.set(r.w / 2, d.h, r.d / 2, Math.sin(turn + r.ry)); to.set(d.cell % SIDE * CELL, Math.floor(d.cell / SIDE) * CELL, r.cells * CELL, 1); bounced.uRoomWay.value[i].set(c, s, 0, 0);
    }
    if (this.since < .22 && !cut) return; const list = this.out ? [this.out, ...this.shown] : this.shown; let sent = 0;
    for (const d of list) { if (d.ask || d.bad && now - d.at < 380) continue; const hung = this.hung(d, lamps), m = this.mood(d, level, hung.key); if (!d.bad && d.shown && this.same(d.shown, m)) continue; this.since = 0; this.ask(d, m, hung.list, level); if (++sent > 1 && !cut) break; }
  }
  private ask(d: Den, m: Mood, lamps: Bulb[], lamp: number) {
    const dirs = d === this.out ? WIDEDIRS : DIRS, n = dirs.length / 3, sky = new Float32Array(n * 3), l = look.uSunColor.value, all = look.uAirAll.value, up = look.uAirUp.value, turn = d.group?.rotation.y ?? 0, c = Math.cos(turn), s = Math.sin(turn), low = Math.max(0, look.uSun.value.y);
    // Below the skyline outside there is grass, or there is river.
    const wet = d.room.body !== 'land' ? .10 : .20, ground: [number, number, number] = [l.r * low, l.g * low, l.b * low].map((v, i) => { const a = [all.x, all.y, all.z][i] + [up.x, up.y, up.z][i]; return (v * .8 + a) * wet * [1.05, 1, .82][i] + (wet < .15 ? a * .14 : 0); }) as [number, number, number];
    // A camera can hold a room and its windows at once only if somebody helps. Let in rather more day than there is.
    const help = d === this.out ? 1 : 2.1; for (let k = 0; k < 3; k++) ground[k] *= help;
    for (let i = 0; i < n; i++) { const x = dirs[i * 3], y = dirs[i * 3 + 1], z = dirs[i * 3 + 2]; skyToward(x * c + z * s, y, -x * s + z * c, sky, i * 3); for (let k = 0; k < 3; k++) sky[i * 3 + k] *= help; }
    d.ask = ++this.asks; d.pending = m; d.bad = false; const weather: Weather = { sun: m.sun, light: [l.r, l.g, l.b].map(v => v * (help > 1 ? 1.35 : 1)) as [number, number, number], sky, ground }; this.say({ k: 'light', id: d.key, weather, lamp, lamps, ask: d.ask });
  }
  /** The lamps that matter in there, in its own space. */
  private hung(d: Den, lamps: readonly PlacedLight[]): { key: string; list: Bulb[] } {
    const r = d.room, g = d.group, turn = -(g?.rotation.y ?? 0), c = Math.cos(turn), s = Math.sin(turn), list: Bulb[] = []; let key = '';
    for (const l of lamps) { if (l.p < .01) continue; let x = l.x, y = l.y, z = l.z; if (g) { const a = x - g.position.x, b = z - g.position.z; y -= g.position.y; x = a * c + b * s; z = -a * s + b * c; } const own = d === this.out ? !this.roomOf(l.x, l.y, l.z) : inside(r, x, y, z, .1); if (!own && !inside(r, x, y, z, Math.min(9, l.r))) continue; const k = 2.1 * l.p; list.push({ x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), r: l.r, c: [+(l.c.r * k).toFixed(3), +(l.c.g * k).toFixed(3), +(l.c.b * k).toFixed(3)], own }); if (list.length > 40) break; }
    key = JSON.stringify(list); return { key, list };
  }
  /** Which room somewhere is in, of all there are. */
  private roomOf(x: number, y: number, z: number): Den | null { for (const d of this.dens.values()) { if (d === this.out) continue; let X = x, Y = y, Z = z; const g = d.group; if (g) { const a = x - g.position.x, b = z - g.position.z, c = Math.cos(-g.rotation.y), s = Math.sin(-g.rotation.y); Y -= g.position.y; X = a * c + b * s; Z = -a * s + b * c; } if (inside(d.room, X, Y, Z, .1)) return d; } return null; }
  /** Which of the rooms somebody there is in, as far as the light goes, or −1 out of doors. */
  private slot(p: Vector3): number { for (let j = 0; j < ROOMS; j++) { const t = bounced.uRoomTo.value[j]; if (!t.w) continue; const r = bounced.uRoomAt.value[j], b = bounced.uRoomBy.value[j], dx = p.x - r.x, dz = p.z - r.z; if (Math.abs(dx * r.w - dz * b.w) < b.x && Math.abs(dx * b.w + dz * r.w) < b.z && p.y > r.y - .2 && p.y < r.y + b.y) return this.shown[j] ? j : -1; } return -1; }
  /** The room a camera is in, and what color the light is on what it sees there: along every ray until that leaves the room, what has bounced and what comes straight from a lamp. Nothing out of doors. */
  seen(camera: PerspectiveCamera): { hue: RGB | null; shut: number } | null {
    const e = camera.matrixWorld.elements, p = this.v.set(e[12], e[13], e[14]), j = this.slot(p); if (j < 0) return null; const d = this.shown[j], A = bounced.uRoomAt.value[j], b = bounced.uRoomBy.value[j], t = Math.tan(camera.fov * Math.PI / 360), n = d.room.cells * CELL, out: [number, number, number, number][] = []; if (!d.data) return { hue: null, shut: d.shut };
    const at = (x: number, z: number): [number, number] => [x * A.w - z * b.w, x * b.w + z * A.w], [ox, oz] = at(p.x - A.x, p.z - A.z), oy = p.y - A.y, lamps = bounced.uLampRoom.value, spot = (v: number, k: number) => Math.max(0, Math.min(k - 1, Math.floor(v * k)));
    for (const [sx, sy, share] of ASK) {
      const u = sx * t * camera.aspect, v = sy * t, x = e[0] * u + e[4] * v - e[8], y = e[1] * u + e[5] * v - e[9], z = e[2] * u + e[6] * v - e[10], l = Math.hypot(x, y, z), [dx, dz] = at(x / l, z / l), dy = y / l, far = Math.min(16, dx ? ((dx > 0 ? b.x : -b.x) - ox) / dx : 99, dz ? ((dz > 0 ? b.z : -b.z) - oz) / dz : 99, dy ? ((dy > 0 ? b.y : 0) - oy) / dy : 99);
      for (const k of [.5, .92]) {
        const m = Math.max(0, far * k), X = ox + dx * m, Y = oy + dy * m, Z = oz + dz * m, i = spot(X / b.x * .5 + .5, n), q = spot(Y / b.y, LEVELS), r = spot(Z / b.z * .5 + .5, n), part = (c: number) => Math.max(0, whole(d.data![((r * TALL + c * LEVELS + q) * n + i) * 4])), c: [number, number, number, number] = [part(0), part(1), part(2), share];
        for (let a = 0; a < LAMP_COUNT; a++) { if (lamps[a] !== j) continue; const w = look.uLampAt.value[a], tint = look.uLampTint.value[a], s = .4 * reach((w.x - p.x - x / l * m) ** 2 + (w.y - p.y - dy * m) ** 2 + (w.z - p.z - z / l * m) ** 2, w.w); c[0] += tint.r * s; c[1] += tint.g * s; c[2] += tint.b * s; } out.push(c);
      }
    }
    return { hue: cast(out), shut: d.shut };
  }
  /** Number a lamp's room for the shader. */
  tag(): void { const L = bounced.uLampRoom.value; for (let i = 0; i < LAMP_COUNT; i++) { const a = look.uLampAt.value[i]; L[i] = -1; if (a.y < -900 || !this.on) continue; for (let j = 0; j < ROOMS; j++) { const t = bounced.uRoomTo.value[j]; if (!t.w) continue; const r = bounced.uRoomAt.value[j], b = bounced.uRoomBy.value[j], dx = a.x - r.x, dz = a.z - r.z, x = dx * r.w - dz * b.w, z = dx * b.w + dz * r.w; if (Math.abs(x) < b.x + .1 && Math.abs(z) < b.z + .1 && a.y > r.y - .3 && a.y < r.y + b.y + .15) { L[i] = j; break; } } } }

  private choose(eye: Vector3) {
    const score = (d: Den): number => { const g = d.group, r = d.room; if (g && !seen(g)) return 1e9; let x = eye.x, y = eye.y, z = eye.z; if (g) { const a = x - g.position.x, b = z - g.position.z, c = Math.cos(-g.rotation.y), s = Math.sin(-g.rotation.y); y -= g.position.y; x = a * c + b * s; z = -a * s + b * c; } const c = Math.cos(r.ry), s = Math.sin(r.ry), dx = x - r.x, dz = z - r.z, u = Math.max(0, Math.abs(dx * c - dz * s) - r.w / 2), v = Math.max(0, Math.abs(dx * s + dz * c) - r.d / 2), h = Math.max(0, r.y - y, y - r.y - r.h); return Math.hypot(u, v, h) * (this.shown.includes(d) ? .85 : 1) - Math.min(20, Math.sqrt(r.w * r.d) * .8); };
    const list = [...this.dens.values()].filter(d => d !== this.out).map(d => ({ d, s: score(d) })).filter(e => e.s < 70).sort((a, b) => a.s - b.s).slice(0, ROOMS).map(e => e.d); for (const d of [...this.shown]) if (!list.includes(d)) this.leave(d);
    const next: Den[] = []; for (const d of list) if (this.place(d)) next.push(d);
    // Small ones first: a cupboard in a hangar is a cupboard.
    this.shown = next.sort((a, b) => a.room.w * a.room.d - b.room.w * b.room.d);
  }
  /** The room somebody is standing in, or one next to it, is still being worked out. */
  get waiting(): boolean { return this.on && this.shown.some(d => !d.data || d.bad || d.ask > 0 && !d.shown); }
  /** Or the street is. */
  get settling(): boolean { return this.waiting || this.on && !!this.out && (!this.out.data || this.out.bad); }
  get stats() { return this.shown.map(d => `${d.key}${d.data ? '' : ' …'}`); }
  close() { this.worker?.terminate(); this.worker = null; this.on = false; }
}
const seen = (o: Object3D): boolean => { for (let p: Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true; };
