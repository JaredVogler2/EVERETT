// What the moving parts want to know about a body: a few lengths, a few
// girths with the clothes on, and where the features of the face are. In
// millimetres, standing on the floor, looking along +Z.

export interface Body {
  /** Stature without shoes, sole, head scale. */ h: number; sole: number; S: number;
  age: number; kid: number; old: number; fem: number; /** build and roundness, 0..1 */ b: number; r: number;
  /** Trunk stations from the crotch up: height, half width, depth in front and behind, middle; already allowing for what they wear. */ ys: number[]; aw: number[]; df: number[]; db: number[]; cz: number[];
  hipY: number; hipX: number; waistY: number; bustY: number; bust: number; headZ: number; hand: number; foot: number;
  rThi: number; rMid: number; rKnee: number; rWri: number;
  /** From the ankle forward to the end of the shoe and back to its heel, metres. */ tip: number; heel: number;
}
/** Places on a face about the eye line, in millimetres of a head 232 high. */
export interface Face { muY: number; muZ: number; skW: number; tiY: number; tiZ: number; chY: number; chR: number; chZ: number; eyU: number; eyL: number; s1: number; s2: number }

const table = (keys: readonly (readonly [number, number])[], x: number) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) { const [a, p] = keys[i - 1], [c, q] = keys[i]; return p + (q - p) * (x - a) / (c - a); } return keys[keys.length - 1][1]; };
/** How much of their full height someone has at this age. */
export const grown = (age: number) => table([[1, .43], [2, .51], [3, .575], [4, .625], [5, .665], [6, .70], [7, .735], [8, .765], [9, .795], [10, .82], [11, .85], [12, .88], [13, .915], [14, .95], [15, .972], [16, .986], [17, .995], [18, 1], [50, 1], [85, .965]], age);

const SEC = [0, 0, 0, 0];
/** Trunk section at a height: [half width, front, back, middle]. Below the crotch it keeps the hips' girth. */
export function section(b: Body, y: number): number[] {
  const ys = b.ys, n = ys.length; let i = 0; const at = (k: number) => { SEC[0] = b.aw[k]; SEC[1] = b.df[k]; SEC[2] = b.db[k]; SEC[3] = b.cz[k]; return SEC; }; if (y <= ys[0]) return at(0); if (y >= ys[n - 1]) return at(n - 1); while (y > ys[i + 1]) i++;
  const t = (y - ys[i]) / (ys[i + 1] - ys[i]), i0 = Math.max(0, i - 1), i3 = Math.min(n - 1, i + 2), cr = (a: number[]) => { const p0 = a[i0], p1 = a[i], p2 = a[i + 1], p3 = a[i3]; return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); }; SEC[0] = cr(b.aw); SEC[1] = cr(b.df); SEC[2] = cr(b.db); SEC[3] = cr(b.cz); return SEC;
}
