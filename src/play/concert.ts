// The lights across the Cut. The script says who came, when to play, and
// how much of the tide we spent. The only clock here is for the performance.
import { DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Object3D, type ShaderMaterial } from 'three';
import { toGeometry } from '../render/paint.ts';
import { TIME } from '../render/people/band.ts';
import type { Footfall } from '../render/soles.ts';
import { atRail, dye, knit, paperLight, stance } from '../render/pieces/listeners.ts';
import { lifted, listener, listeners, type Bank, type Listener } from '../render/pieces/concert.ts';
import type { Options } from '../render/pieces/index.ts';
import type { Boat, Pose } from './ride.ts';
import { clamp, ease, smooth } from './pulse.ts';

const fraction = (k: number) => smooth(clamp(k, 0, 1));

type Eye = { x: number; z: number };
type Section = { people: InstancedMesh; lamps?: InstancedMesh; seats: Listener[]; hands: Listener[] };

// This root supplies the same heel/toe transform as a walking figure.
// A seated section reuses it for as long as the concert is in memory.
function shoes(p: Listener) {
  const root = new Object3D();
  root.position.set(p.x, p.y, p.z);
  root.rotation.y = p.face;
  root.scale.set(p.wide, p.tall, p.wide);
  root.updateMatrixWorld();
  const left = stance(p.cut, 1), right = stance(p.cut, -1);
  const fig: Footfall['fig'] = {
    root, height: 1.73 * p.tall,
    sole(side, heel, toe) {
      const { x, z, turn } = side === 'L' ? left : right;
      const dx = Math.sin(turn), dz = Math.cos(turn);
      heel.set(x - .05 * dx, 0, z + .041 - .05 * dz).applyMatrix4(root.matrixWorld);
      toe.set(x + .088 * dx, 0, z + .041 + .088 * dz).applyMatrix4(root.matrixWorld);
      return 1;
    },
  };
  return { fig };
}

class Audience {
  private readonly crowd: Listener[];
  private readonly sections = new Map<number, Section>();
  private readonly shoes = new Map<Listener, Footfall>();
  readonly floor: Footfall[] = [];
  private readonly arm = new Object3D();
  private readonly pose = new Object3D();
  private readonly group: Group;
  private readonly bank: Bank;
  private readonly paint: ShaderMaterial;
  private near?: Eye;
  private swing = 0;
  private steady = false;
  reply = 0;

  constructor(paint: ShaderMaterial, group: Group, bank: Bank, count: number, apart: boolean) {
    this.group = group; this.paint = paint; this.bank = bank;
    this.crowd = listeners(bank, count, apart);
    this.seat();
  }

  // One pair of draws from the island. Build the closer cuts lazily,
  // then keep their buffers even if the eye goes away and comes back.
  private section(style: number) {
    const was = this.sections.get(style);
    if (was) return was;
    const all = style < 0 ? this.crowd : this.crowd.filter(p => p.cut === style);
    const make = (cut: ReturnType<typeof listener>, n: number, kind: string) => {
      const g = toGeometry(cut);
      g.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(4 * n).fill(1), 4));
      const mesh = new InstancedMesh(g, this.paint, n);
      mesh.name = this.bank + '.' + kind + (style < 0 ? '' : '.' + style);
      if (style >= 0 || kind === 'lights') mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.group.add(mesh);
      return mesh;
    };
    const people = make(style < 0 ? listener() : atRail(style), all.length, 'listeners');
    const lights = all.filter(p => p.light).length;
    const lamps = lights ? make(style < 0 ? lifted() : paperLight(style), lights, 'lights') : undefined;
    const section: Section = { people, lamps, seats: [], hands: [] };
    this.sections.set(style, section);
    return section;
  }

  private seat(eye?: Eye) {
    this.near = eye && { x: eye.x, z: eye.z };
    this.steady = false;
    this.floor.length = 0;
    if (eye) {
      // Space in the existing contact draw goes to the cast first,
      // then the closest of the people at the rail.
      const range = (p: Listener) => (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2;
      const near = this.crowd.filter(p => range(p) < 18 ** 2).sort((p, q) => range(p) - range(q));
      for (const p of near) {
        if (!this.shoes.has(p)) this.shoes.set(p, shoes(p));
        this.floor.push(this.shoes.get(p)!);
      }
    }
    for (const s of this.sections.values()) { s.seats.length = 0; s.hands.length = 0; }
    for (const p of this.crowd) {
      const close = eye && (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 < 20 ** 2;
      const s = this.section(close ? p.cut : -1);
      s.seats.push(p);
      if (p.light) s.hands.push(p);
    }
    for (const [style, { people, lamps, seats, hands }] of this.sections) {
      const fit = (mesh: InstancedMesh, group: Listener[], paper: boolean) => {
        mesh.count = group.length;
        mesh.visible = !!mesh.count;
        mesh.boundingSphere = null;
        const tint = mesh.geometry.getAttribute('aTint');
        group.forEach((p, i) => {
          if (style >= 0) {
            tint.setXYZW(i, ...dye(p), -knit);
          } else if (paper) tint.setXYZ(i, 1, .81 + p.tint * .39, .69 + p.tint * .61);
          else tint.setXYZ(i, .46 + p.tint * .52, .38 + p.reach * .45, .47 + .38 * (1 - p.tint));
        });
        tint.needsUpdate = true;
      };
      fit(people, seats, false);
      if (lamps) fit(lamps, hands, true);
      if (style < 0) this.stand(people, seats, 0, true);
    }
  }

  private stand(mesh: InstancedMesh, seats: Listener[], time: number, still: boolean) {
    const pose = this.pose;
    for (let i = 0; i < seats.length; i++) {
      const p = seats[i];
      pose.position.set(p.x, p.y, p.z); pose.rotation.y = p.face;
      pose.scale.set(p.wide, height(p, time, still), p.wide);
      pose.updateMatrix(); mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt: number, time: number, beat: number, playing: boolean, still: boolean, eye?: Eye) {
    const close = eye && (this.bank === 'yard' ? eye.x < -166 : eye.x > 166);
    if (eye && close) {
      if (!this.near || Math.hypot(eye.x - this.near.x, eye.z - this.near.z) > 1) this.seat(eye);
    } else if (this.near) this.seat();
    this.swing += ((playing ? 1 : 0) - this.swing) * ease(2, dt);
    this.reply *= Math.exp(-dt * 4.2);
    if (still && this.steady) return;
    this.steady = still;
    for (const [style, { people, lamps, seats, hands }] of this.sections) {
      if (!seats.length) continue;
      if (style >= 0) this.stand(people, seats, time, still);
      if (!lamps) continue;
      const arm = this.arm;
      for (let i = 0; i < hands.length; i++) {
        const p = hands[i], side = p.cut % 2 ? 1 : -1;
        const rest = side * (.24 + .6 * (1 - p.reach));
        const rock = .077 * Math.sin(time * (1.2 + p.tint) + p.phase);
        const play = this.swing * p.reach * Math.sin((beat - p.delay) * Math.PI * .5);
        arm.position.set(p.x + Math.cos(p.face) * .16 * p.wide * side, p.y + height(p, time, still || style < 0) * 1.37,
          p.z - Math.sin(p.face) * .16 * p.wide * side);
        arm.rotation.set(0, p.face, -rest + (still ? 0 : rock + play + side * this.reply * .52), 'YXZ');
        arm.scale.setScalar(p.tall * (.79 + p.reach * .22)); arm.updateMatrix(); lamps.setMatrixAt(i, arm.matrix);
      }
      lamps.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    for (const { people, lamps } of this.sections.values()) {
      for (const mesh of [people, lamps]) if (mesh) {
        mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose();
      }
    }
    this.sections.clear();
  }
}

function height(p: Listener, time: number, still: boolean) {
  return p.tall * (still ? 1 : 1 + .0021 * Math.sin(time * (1.17 + .56 * p.reach) + p.phase));
}

export class Concert {
  private cue: Options = {};
  private banks: Partial<Record<Bank, Audience>> = {};
  private extra = 0;
  private dock = 0;
  private arrive = 0;
  private fetch = 0;
  private beat = 0;
  private from = 0;
  private group = new Group();
  get active() { return !!this.cue.back; }
  get swing() { return this.cue.swing; }
  get rowing() { return !!this.cue.row || !!this.cue.fetch; }
  say(opt: Options, snap: boolean) {
    this.cue = { ...this.cue, ...opt };
    if (snap) {
      this.dock = this.cue.swing === 'quiet' || this.cue.finish ? 1 : 0;
      this.extra = this.cue.finish ? 1 : 0; this.arrive = this.cue.row ? 1 : 0; this.fetch = this.cue.fetch ? 1 : 0;
    }
  }
  forget() {
    for (const bank of Object.values(this.banks)) bank.dispose();
    this.group.removeFromParent(); this.banks = {}; this.cue = {};
    this.beat = this.from = this.extra = this.dock = this.arrive = this.fetch = 0;
  }
  *footfalls() {
    if (this.group.visible && this.group.parent) {
      if (this.banks.yard) yield* this.banks.yard.floor;
      if (this.banks.town) yield* this.banks.town.floor;
    }
  }
  clap(at: string) {
    const bank = at === 'spit.west' ? this.banks.yard : at === 'spit.east' ? this.banks.town : undefined;
    if (bank) bank.reply = 1;
  }
  /** The first instrument also starts the clock on silent hardware. */
  join() { this.beat = this.from = TIME.from; }
  /** From ankle to knee if Dell used the extra verse to wait or answer.
   * Leave the sand, boxes, performers and their marks where they are. */
  update(air: Group, paint: ShaderMaterial, dt: number, t: number, time: number, still: boolean, eye?: Eye): number {
    if (!this.active) return 0;
    const cue = this.cue, start = Number(cue.start), back = Number(cue.back);
    // The band clock follows the recorded soundtrack when it plays.
    // The silent build keeps the same tempo from elapsed game time.
    this.beat = TIME.from !== this.from ? TIME.from : this.beat + dt / TIME.beat;
    this.from = TIME.from;
    if (!this.group.parent) { this.group.name = 'concert'; air.add(this.group); }
    for (const side of ['yard', 'town'] as const) {
      let bank = this.banks[side];
      if (!bank) {
        bank = this.banks[side] = new Audience(paint, this.group, side, Number(cue[side]), !!cue.apart);
      }
      bank.update(dt, time, this.beat, cue.swing === 'both' || cue.swing === side, still, eye);
    }
    if (cue.finish) this.extra = Math.min(1, this.extra + dt / 4);
    if (t >= back) this.dock = Math.min(1, this.dock + dt / 7);
    if (cue.row) this.arrive = Math.min(1, this.arrive + dt / 7);
    if (cue.fetch) this.fetch = Math.min(1, this.fetch + dt / 10);
    const tide = .54 * fraction((t - start) / (back - start));
    // Both waits may already have taken 23 minutes when the player is asked.
    // Bring in their extra water afterwards so the surface never jumps.
    return tide + (cue.held ? .27 * fraction((t - start - 25) / (back - start - 25)) : .16 * smooth(this.extra));
  }
  /** The Soonest backs away from the town pier. The punt rounds the
   * shoal only on the ending in which Pim goes for the child. */
  boat(id: Boat, pose: Pose, t: number): Pose {
    if (!this.active || id === 'launch') return pose;
    if (id === 'rowboat') {
      const x = 16.6, z = 27.2;
      if (this.cue.row && this.arrive < 1) {
        const left = 1 - smooth(this.arrive);
        return { x: x + 3.2 * left, z: z - 7 * left, ry: -2 + this.arrive * .3, under: true, speed: 1.65 * Math.sin(this.arrive * Math.PI) };
      }
      const f = smooth(this.fetch);
      return { x: x - 10.6 * f * f, z: z + 18.4 * f, ry: -1.7 - f * .72, under: f > 0 && f < 1, speed: 1.8 * Math.sin(this.fetch * Math.PI) };
    }
    // The long crossing shares the time lapse with the tide. Give the
    // final eleven metres real seconds, while Nell calls out to the band.
    const k = (t - Number(this.cue.back) + 48) / 48;
    if (k <= 0) return pose;
    const left = 11 * (1 - smooth(this.dock)) + (pose.x - 17.2) * (1 - fraction(k));
    return { x: 6.2 + left, z: pose.z, ry: 0, under: true, speed: k < 1 ? .10 * Math.sin(k * Math.PI) : 66 / 7 * this.dock * (1 - this.dock) };
  }
}
