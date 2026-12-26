// Only eight lamps can matter at once. Pick the ones that do.
import { Color, Vector3 } from 'three';
import { LAMP_COUNT, look, OUT_COUNT } from './look.ts';
import type { Light } from './kit.ts';

export interface PlacedLight { x: number; y: number; z: number; r: number; p: number; c: Color; name?: string }
export const placeLight = (l: Light, x = 0, y = 0, z = 0, ry = 0): PlacedLight => {
  const s = Math.sin(ry), c = Math.cos(ry), [a, b, d] = l.at;
  return { x: x + a * c + d * s, y: y + b, z: z - a * s + d * c, r: l.r, p: l.p, c: new Color(l.c), name: l.name };
};
/** What is left of a lamp, if somebody has just put it out. */
const left = (l: PlacedLight): number => { let k = 1; for (let i = 0; i < OUT_COUNT; i++) { const a = look.uOutAt.value[i], b = look.uOutBy.value[i]; if (a.w > 0 && Math.abs(l.x - a.x) < b.x && Math.abs(l.y - a.y) < b.y && Math.abs(l.z - a.z) < b.z) k *= 1 - a.w; } return k; };
const order: { l: PlacedLight; p: number; w: number }[] = [];
/** Feed the shader the lamps that light what the viewer is looking at. */
export function chooseLamps(all: readonly PlacedLight[], eye: Vector3, ahead: Vector3, level = look.uLamps.value): void {
  order.length = 0;
  const fx = eye.x + ahead.x * 4, fy = eye.y + ahead.y * 3, fz = eye.z + ahead.z * 4;
  for (const l of all) {
    const dx = l.x - fx, dy = l.y - fy, dz = l.z - fz, d2 = dx * dx + dy * dy + dz * dz, reach = l.r + 26;
    if (d2 > reach * reach) continue;
    const p = l.p * left(l); if (p > 0.004) order.push({ l, p, w: p * l.r / (1 + d2 * 0.02) });
  }
  order.sort((a, b) => b.w - a.w);
  // Lamps count a little even in daylight indoors, and fade rather than pop as others take over.
  const cut = order.length > LAMP_COUNT ? order[LAMP_COUNT].w : 0;
  for (let i = 0; i < LAMP_COUNT; i++) {
    const at = look.uLampAt.value[i], tint = look.uLampTint.value[i], o = order[i];
    if (!o) { at.set(0, -999, 0, 1); tint.setRGB(0, 0, 0); continue; }
    const ease = cut > 0 ? Math.min(1, (o.w - cut) / (cut * 0.35 + 1e-6)) : 1;
    at.set(o.l.x, o.l.y, o.l.z, o.l.r); tint.copy(o.l.c).multiplyScalar(o.p * 2.1 * (0.06 + 0.94 * level) * ease);
  }
}
