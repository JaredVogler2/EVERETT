// The head of someone on the other bank. The same soft solid, pressed on a net
// of a hundred points, with the face put on in paint.
import { M } from '../kit.ts';
import { blend, clamp, tint, type Clay, type RGB } from './clay.ts';
import { B } from './bones.ts';
import { headField, type Face } from './face.ts';
import type { Head, HeadPaint } from './head.ts';

const AZ = [0, 15, 29, 52, 80, 112, 146, 180];
export function farHead(k: Clay, q: Face, c: HeadPaint): Head {
  const f = headField(q), from = k.n, S = c.skin, warm: RGB = blend(tint(S, 1.05, 0.74, 0.66), S, 0.1), deep = tint(S, 0.62, 0.48, 0.44), cols = [...AZ, ...AZ.slice(1, 7).map(a => 360 - a).reverse()], n = cols.length, rows: number[][] = []; k.brush(S, M.skin);
  const ys = [q.skY + q.skH * 0.72, q.brY + 26, q.brY + 2, 0, -15, q.tiY, q.muY + 8, q.muY - 3, q.chY - 2, q.chY - q.chR - 5, q.chY - q.chR - 42, q.chY - q.chR - 92];
  ys.forEach((y, r) => { const row: number[] = []; for (const az of cols) { const a = az * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a), neck = r > 8, zc = neck ? -22 : -4; let t = 130; for (let i = 0; i < 14; i++) { const d = f(dx * t, y, zc + dz * t); t -= d; if (Math.abs(d) < 0.1) break; } t = Math.max(t, 8); const j = k.vert(dx * t, y, zc + dz * t), h = az > 180 ? 360 - az : az;
    if (r === 3 && h === 29) k.paint(j, [0.13, 0.09, 0.08]); else if (r === 2 && (h === 29 || h === 15 || h === 52)) k.paint(j, blend(c.hair, S, h === 52 ? 0.6 : 0.3)); else if ((r === 3 || r === 4) && (h === 15 || h === 52)) k.wash(j, deep, 0.32); else if (r === 7 && h < 20) k.wash(j, tint(S, 0.72, 0.42, 0.4), 0.7); else if (r === 5 && h < 40) k.wash(j, warm, 0.34); if (c.stubble && r > 5 && r < 9 && h < 90) k.wash(j, blend(tint(S, 0.7), c.hair, 0.5), 0.4); if (r === 9 || r === 10) k.ao[j] = 0.62;
    if (r > 9) { k.pull(j, B.neck, 0.6); k.pull(j, r === 10 ? B.head : B.chest, 0.4); } else k.pull(j, B.head, 1); row.push(j); } rows.push(row); });
  const top = k.vert(0, q.skY + q.skH, q.skZ); k.pull(top, B.head, 1); for (let i = 0; i < n; i++) k.tri(top, rows[0][i], rows[0][(i + 1) % n]);
  for (let r = 0; r + 1 < rows.length; r++) k.band(rows[r], rows[r + 1], true, true); void clamp;
  return { q, f, from, to: k.n, scalp: new Uint8Array(0), neckRing: rows[rows.length - 1] };
}
