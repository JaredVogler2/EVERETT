// Sizing up a thing before it is picked up: how big, how thick, and so how a
// person would take hold of it. Shared by the figures and by your own hands.
import { Box3, type BufferGeometry, type Object3D } from 'three';
import type { Grip } from './types.ts';

/** page: flat, upright, held by an edge. slip: flat and held by its end. coin: flat and small. tray: from underneath. tool: like a hammer. pen: like a pencil. cup: by a handle or round its waist. */
export type Sort = 'page' | 'slip' | 'coin' | 'tray' | 'tool' | 'pen' | 'cup' | 'small' | 'hook' | 'palm' | 'box';
export interface Gauge { sort: Sort; box: Box3; x: number; y: number; z: number; long: number; /** where a second hand goes */ grip2: Object3D | undefined }

const HOME = new Box3();
function grow(o: Object3D, b: Box3): void { const g = (o as unknown as { geometry?: BufferGeometry }).geometry; if (g) { if (!g.boundingBox) g.computeBoundingBox(); b.union(HOME.copy(g.boundingBox!).applyMatrix4(o.matrixWorld)); } for (const c of o.children) grow(c, b); }

/** `thing` should already hang in a node at the origin of the world. */
export function gauge(thing: Object3D, grip?: Grip): Gauge {
  thing.updateWorldMatrix(false, true); const box = new Box3(); box.makeEmpty(); grow(thing, box); if (box.isEmpty()) { box.min.set(-0.02, -0.02, -0.02); box.max.set(0.02, 0.02, 0.02); }
  const x = box.max.x - box.min.x, y = box.max.y - box.min.y, z = box.max.z - box.min.z, long = Math.max(x, y, z), thin = Math.max(y, z), flat = z < 0.035 && x > 0.05 && y > 0.05 && Math.min(x, y) > z * 3;
  const sort: Sort = grip === 'palm' ? (z < 0.012 && long < 0.14 ? 'coin' : 'palm') : grip === 'hook' ? 'hook' : grip === 'cradle' ? 'tray' : grip === 'pinch' ? (long > 0.09 && thin < 0.02 ? 'pen' : 'small')
    : z < 0.012 && x < 0.05 && y < 0.05 ? 'coin' : flat && box.max.x > 0.09 && box.min.x > -0.05 ? 'slip' : flat && y > 0.07 ? 'page' : long > 0.3 && Math.min(x, z) > 0.14 && y > 0.14 ? 'box' : x > 2.2 * thin && x > 0.09 ? (thin < 0.02 && x < 0.21 ? 'pen' : 'tool') : long < 0.06 ? 'small' : box.min.y > -0.03 && x > 0.1 && z > 0.07 && y < 0.8 * x ? 'tray' : long < 0.09 ? 'small' : 'cup';
  return { sort, box, x, y, z, long, grip2: thing.getObjectByName('grip2') };
}
