// The top of a glass of water with a piano under it. Rings go out from the
// middle, and when two strings disagree the rings breathe.
import { BufferAttribute, Mesh, Object3D, type ShaderMaterial } from 'three';
import { toGeometry } from '../render/paint.ts';
import { clamp } from './pulse.ts';
import type { Shop } from './shopfront.ts';

const TAU = Math.PI * 2, DARK = [0x7d, 0xa5, 0xa4], PALE = [0xe4, 0xee, 0xe6], EDGE = [0x54, 0x80, 0x7f];
export class Ripples {
  readonly root = new Object3D(); time = 0; private paint: ShaderMaterial; private at: Float32Array | null = null; private mesh: Mesh | null = null; private amount = 0; private flat = false;
  constructor(paint: ShaderMaterial, shop: Shop) {
    this.paint = paint; void shop.cut('glassWater', { ripple: .001 }, true).then(c => { if (!c) return; const g = toGeometry(c); this.at = (g.getAttribute('position').array as Float32Array).slice(); for (const k of ['position', 'normal', 'aColor']) { const a = g.getAttribute(k) as BufferAttribute; a.array = a.array.slice(); a.setUsage(35048); } this.mesh = new Mesh(g, this.paint); this.mesh.receiveShadow = true; this.root.add(this.mesh); this.root.position.y = .0016; });
  }
  update(dt: number, on: Object3D, want: { a: number; hz: number } | null) {
    this.time += dt; if (this.root.parent !== on) on.add(this.root); const m = this.mesh, base = this.at; if (!m || !base) return; const target = want ? want.a * (.5 + .5 * Math.cos(this.time * TAU * want.hz)) : 0; this.amount += (target - this.amount) * Math.min(1, dt * 26); const A = this.amount * .0026; this.root.visible = A > 2e-5 || !!want; if (!this.root.visible) { this.flat = true; return; } this.flat = false;
    const p = m.geometry.getAttribute('position'), n = m.geometry.getAttribute('normal'), c = m.geometry.getAttribute('aColor'), R = .0314, h = (r: number) => A * Math.cos((r / .0066 - this.time * 5.2) * TAU) * Math.exp(-r / .034) * clamp((R - r) / .004, 0, 1); 
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], r = Math.hypot(x, z), y = h(r), s = (h(r + .0006) - h(Math.max(0, r - .0006))) / .0012, l = Math.hypot(s, 1), q = r > 1e-5 ? 1 / r : 0; (p.array as Float32Array)[i * 3 + 1] = base[i * 3 + 1] + y; (n.array as Int16Array | Int8Array)[i * 4] = full(n) * -s * x * q / l; (n.array as Int16Array)[i * 4 + 1] = full(n) / l; (n.array as Int16Array)[i * 4 + 2] = full(n) * -s * z * q / l; const k = clamp(.5 + s * 1.1, 0, 1), e = clamp((r / R - .86) / .14, 0, 1) * .7; for (let j = 0; j < 3; j++) (c.array as Uint8Array)[i * 4 + j] = (DARK[j] + (PALE[j] - DARK[j]) * k) * (1 - e) + EDGE[j] * e; }
    p.needsUpdate = n.needsUpdate = c.needsUpdate = true;
  }
}
const full = (a: { array: ArrayLike<number> }): number => a.array instanceof Int8Array ? 127 : 32767;
