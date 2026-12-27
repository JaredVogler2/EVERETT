// The lights across the Cut. The script says who came, when to play, and
// how much of the tide we spent. The only clock here is for the performance.
import { DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Object3D, type ShaderMaterial } from 'three';
import { toGeometry } from '../render/paint.ts';
import { TIME } from '../render/people/band.ts';
import { lifted, listener, listeners, type Bank, type Listener } from '../render/pieces/concert.ts';
import type { Options } from '../render/pieces/index.ts';
import type { Boat, Pose } from './ride.ts';
import { clamp, ease, smooth } from './pulse.ts';

const fraction = (k: number) => smooth(clamp(k, 0, 1));

class Audience {
  readonly people: InstancedMesh;
  readonly lamps: InstancedMesh;
  readonly hands: Listener[];
  private arm = new Object3D();
  private swing = 0;
  private steady = false;
  reply = 0;
  constructor(paint: ShaderMaterial, bank: Bank, count: number, apart: boolean) {
    const crowd = listeners(bank, count, apart);
    this.hands = crowd.filter(p => p.light);
    const make = (cut: ReturnType<typeof listener>, n: number) => {
      const g = toGeometry(cut);
      g.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(4 * n).fill(1), 4));
      return new InstancedMesh(g, paint, n);
    };
    this.people = make(listener(), crowd.length);
    this.lamps = make(lifted(), this.hands.length);
    this.people.name = bank + '.listeners'; this.lamps.name = bank + '.lights';
    this.lamps.instanceMatrix.setUsage(DynamicDrawUsage);
    const shirts = this.people.geometry.getAttribute('aTint'), papers = this.lamps.geometry.getAttribute('aTint');
    const pose = new Object3D();
    crowd.forEach((p, i) => {
      pose.position.set(p.x, p.y, p.z); pose.rotation.y = p.face;
      pose.scale.set(p.wide, p.tall, p.wide); pose.updateMatrix(); this.people.setMatrixAt(i, pose.matrix);
      shirts.setXYZ(i, .36 + p.tint * .64, .45 + p.reach * .48, .46 + .44 * (1 - p.tint));
    });
    this.hands.forEach((p, i) => papers.setXYZ(i, 1, .81 + p.tint * .39, .69 + p.tint * .61));
  }
  update(dt: number, time: number, beat: number, playing: boolean, still: boolean) {
    this.swing += ((playing ? 1 : 0) - this.swing) * ease(2, dt);
    this.reply *= Math.exp(-dt * 4.2);
    if (still && this.steady) return;
    this.steady = still;
    const arm = this.arm;
    for (let i = 0; i < this.hands.length; i++) {
      const p = this.hands[i], side = p.tint > .5 ? 1 : -1;
      const rest = side * (.24 + .6 * (1 - p.reach));
      const rock = .077 * Math.sin(time * (1.2 + p.tint) + p.phase);
      const play = this.swing * p.reach * Math.sin((beat - p.delay) * Math.PI * .5);
      arm.position.set(p.x + Math.cos(p.face) * .16 * p.wide * side, p.y + p.tall * 1.37, p.z - Math.sin(p.face) * .16 * p.wide * side);
      arm.rotation.set(0, p.face, -rest + (still ? 0 : rock + play + side * this.reply * .52), 'YXZ');
      arm.scale.setScalar(p.reach); arm.updateMatrix(); this.lamps.setMatrixAt(i, arm.matrix);
    }
    this.lamps.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const mesh of [this.people, this.lamps]) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); }
  }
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
  clap(at: string) {
    const bank = at === 'spit.west' ? this.banks.yard : at === 'spit.east' ? this.banks.town : undefined;
    if (bank) bank.reply = 1;
  }
  /** The first instrument also starts the clock on silent hardware. */
  join() { this.beat = this.from = TIME.from; }
  /** From ankle to knee if Dell used the extra verse to wait or answer.
   * Leave the sand, boxes, performers and their marks where they are. */
  update(air: Group, paint: ShaderMaterial, dt: number, t: number, time: number, still: boolean): number {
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
        bank = this.banks[side] = new Audience(paint, side, Number(cue[side]), !!cue.apart);
        this.group.add(bank.people, bank.lamps);
      }
      bank.update(dt, time, this.beat, cue.swing === 'both' || cue.swing === side, still);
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
