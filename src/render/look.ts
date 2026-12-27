// The light over Bellwether. One set of values is shared by the sky, the water
// and every painted surface, so an evening always agrees with itself. The
// colors come from air.ts: nobody mixes a sunset by hand.
import { ClampToEdgeWrapping, Color, DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat, Vector3, Vector4, type Texture } from 'three';
import { Air, gather, SKY_H, SKY_W, skyAt, SUN, type RGB, seen } from './air.ts';

export type Weather = 'fair' | 'haze' | 'rain' | 'storm' | 'fog';

/** What no physics decides: when lamps are lit, how far one can see through the damp, and how wide the eye is open. Minutes after midnight for a mid-October day. */
const KEYS: readonly { at: number; lamps: number; haze: number; exposure: number }[] = [
  { at: 0, lamps: 1, haze: 1500, exposure: 1.9 }, { at: 330, lamps: .95, haze: 900, exposure: 1.7 }, { at: 385, lamps: .55, haze: 700, exposure: 1.2 }, { at: 470, lamps: .06, haze: 1500, exposure: .92 }, { at: 720, lamps: 0, haze: 3200, exposure: .82 },
  { at: 930, lamps: .02, haze: 2900, exposure: .86 }, { at: 1040, lamps: .22, haze: 2100, exposure: .96 }, { at: 1090, lamps: .62, haze: 1700, exposure: 1.04 }, { at: 1106, lamps: .86, haze: 1500, exposure: 1.12 }, { at: 1122, lamps: 1, haze: 1400, exposure: 1.25 }, { at: 1160, lamps: 1, haze: 1400, exposure: 1.7 }, { at: 1230, lamps: 1, haze: 1500, exposure: 1.9 }, { at: 1440, lamps: 1, haze: 1500, exposure: 1.9 },
];
const LAMPS = 8, OUTS = 6;

const halves = new Uint16Array(SKY_W * SKY_H * 4), skyTexture = new DataTexture(halves, SKY_W, SKY_H, RGBAFormat, HalfFloatType);
skyTexture.minFilter = skyTexture.magFilter = LinearFilter; skyTexture.wrapS = skyTexture.wrapT = ClampToEdgeWrapping; skyTexture.generateMipmaps = false;
const one = (v: number[]): DataTexture => { const t = new DataTexture(new Uint8Array(v), 1, 1, RGBAFormat); t.needsUpdate = true; return t; };

/** Uniform objects, shared by reference with every material. */
export const look = {
  uTime: { value: 0 },
  /** Toward whatever is lighting the place: the sun, and once it has gone the moon. */
  uSun: { value: new Vector3(-0.9, 0.1, 0.3) },
  uSunColor: { value: new Color() },
  /** Toward the sun itself, wherever it has got to. The sky goes on glowing round it. */
  uDay: { value: new Vector3(-0.9, 0.1, 0.3) },
  uSky: { value: skyTexture as Texture },
  /** The open sky as light: how much, and which way it leans (up, and toward the sun). */
  uAirAll: { value: new Vector3() }, uAirUp: { value: new Vector3() }, uAirSide: { value: new Vector3() },
  uZenith: { value: new Color() }, uHigh: { value: new Color() }, uSunside: { value: new Color() }, uFarside: { value: new Color() },
  uShade: { value: new Color() }, uBounce: { value: new Color() },
  uCloudLit: { value: new Color() }, uCloudShade: { value: new Color() },
  uCloud: { value: 0.5 },          // cover
  uSea: { value: new Color(0x0b2624) },
  uLamps: { value: 0 },
  uHaze: { value: 1 / 900 },
  uExposure: { value: 1 },
  uNight: { value: 0 },            // stars
  uDisc: { value: 1 },             // sun disc visibility
  uRain: { value: 0 },
  uWet: { value: 0 },              // how much of the rain is still lying about
  uOutAt: { value: Array.from({ length: OUTS }, () => new Vector4(0, -999, 0, 0)) },      // lamps that have been put out: the middle, and how far gone
  uOutBy: { value: Array.from({ length: OUTS }, () => new Vector3()) },                    // and how far either way
  /** What time of year it is out in the marsh: how green, how red, how dead. */
  uSeason: { value: new Vector3(.37, 0, 0) },
  uWind: { value: new Vector3(1, 0, 0.4) },
  uLampAt: { value: Array.from({ length: LAMPS }, () => new Vector4(0, -999, 0, 1)) },    // xyz, radius
  uLampTint: { value: Array.from({ length: LAMPS }, () => new Color(0, 0, 0)) },
  uFade: { value: 0 },             // to black
  /** A curtain that is knitted: whether it is, how much of it is simply there, how much has been knitted from the foot of the picture up, and how large the stitches are. */
  uWool: { value: new Vector4(0, 0, 0, 1) }, uWoolHue: { value: new Color(.62, .042, .014) },
  uTintWash: { value: new Vector4(0, 0, 0, 0) },  // rgb, amount. Undertow and memory washes.
  uStill: { value: 0 },            // 1 when motion should rest
  uMemory: { value: 0 },           // 1 when this has already happened
  /** The clouds as one wide picture of the whole sky, and the sun as it reaches them. */
  uClouds: { value: null as unknown as Texture }, uCloudSun: { value: new Color() }, uCloudTop: { value: new Color() },
  /** 1 when a material has to turn its light into a picture itself, because nothing after it will. */
  uDirect: { value: 0 },
};
export const LAMP_COUNT = LAMPS, OUT_COUNT = OUTS;
/** The clock the sky is set by. Clouds go by it. */
export const hour: { minute: number; day: number; weather: Weather } = { minute: 1088, day: 286, weather: 'fair' };
/** A plain gray pixel, for anything that has not been fetched yet. */
export const blank = one([128, 128, 128, 128]), none = one([0, 0, 0, 0]);
look.uClouds.value = none;

const { sin, cos, tan, acos, asin, max, min, abs, PI } = Math;
const smooth = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of a day there is in a window, by how high the sun is. It starts a little before the sun does. */
export const daylit = (up: number): number => smooth(-.02, .16, up);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lum = (c: ArrayLike<number>) => c[0] * .2126 + c[1] * .7152 + c[2] * .0722;

/** Sunrise and sunset in minutes for a day of the year. A southern estuary, a little under 33° north. */
export function sunTimes(dayOfYear: number): { rise: number; set: number } {
  const swing = cos(((dayOfYear - 172) / 365) * PI * 2);
  return { rise: Math.round(400 - 58 * swing), set: Math.round(1132 + 68 * swing) };
}
const NORTH = 32.6 * PI / 180, MOON = new Vector3(.35, .72, -.52).normalize();
/** Where the sun stands. Its path is the real one for the place and the season; the clock is stretched to meet it. */
export function sunAt(minute: number, dayOfYear: number, out: Vector3): Vector3 {
  const { rise, set } = sunTimes(dayOfYear), tilt = -.4093 * cos((dayOfYear + 10) / 365 * 2 * PI), half = acos(max(-1, min(1, -tan(NORTH) * tan(tilt)))), noon = (rise + set) / 2, m = ((minute % 1440) + 1440) % 1440, span = (set - rise) / 2;
  const away = m - noon, side = Math.sign(away) || 1, d = abs(away), h = side * (d <= span ? d / span * half : half + (d - span) / (720 - min(span, 719)) * (PI - half));
  return out.set(-cos(tilt) * sin(h), sin(NORTH) * sin(tilt) + cos(NORTH) * cos(tilt) * cos(h), sin(NORTH) * cos(tilt) * cos(h) - cos(NORTH) * sin(tilt)).normalize();
}

// ---- how bright a day is let get. Real light falls ten thousand times over between noon and seven o'clock. A film's falls about ten.
const BRIGHT: readonly [number, number][] = [[-14, 5e-5], [-9, 1.2e-4], [-7, 4e-4], [-4, 3.1e-3], [-2, .0197], [0, .1], [1.5, .40], [4, .91], [10, 1.75], [25, 2.7], [50, 3.05], [90, 3.2]];
function lift(up: number): number { const d = asin(max(-1, min(1, up))) * 180 / PI; let i = 0; while (i < BRIGHT.length - 2 && BRIGHT[i + 1][0] <= d) i++; const [a, b] = [BRIGHT[i], BRIGHT[i + 1]], t = max(0, min(1, (d - a[0]) / (b[0] - a[0]))), k = Math.exp(lerp(Math.log(a[1]), Math.log(b[1]), t)); return (3.05 / k) ** .6; }
/** How much each weather keeps of the sun, how much of the sky it covers, how thick the air near the ground is, and how much dust is in it. */
const SORT: Record<Weather, { sun: number; over: number; haze: number; dust: number; cloud: number; tone: RGB }> = {
  fair: { sun: 1, over: 0, haze: 1, dust: 1.7, cloud: .5, tone: [1, 1, 1] }, haze: { sun: .74, over: .16, haze: .6, dust: 4.2, cloud: .42, tone: [1.02, 1, .96] },
  rain: { sun: .05, over: .93, haze: .36, dust: 2.4, cloud: .92, tone: [.93, 1, 1.08] }, storm: { sun: .01, over: 1, haze: .3, dust: 2.4, cloud: 1, tone: [.90, 1, 1.1] }, fog: { sun: .16, over: .86, haze: .085, dust: 5, cloud: .75, tone: [.98, 1, 1.03] },
};
const airs = new Map<number, Air>(), airFor = (dust: number): Air => { let a = airs.get(dust); if (!a) airs.set(dust, a = new Air({ dust })); return a; };
/** Real sunsets are redder than anybody remembers them. */
const calm = (c: RGB, k = .80): RGB => { const l = max(1e-6, lum(c)); return [l * (c[0] / l) ** k, l * (c[1] / l) ** k, l * (c[2] / l) ** k]; };

/** One sky, worked out a few rows at a time: what it is being painted for, how far it has got, and the last whole one. */
const N = SKY_W * SKY_H * 4, wip = new Float32Array(N), whole = new Float32Array(N), shown = new Float32Array(N);
let row = SKY_H, job = { up: 9, sort: 'fair' as Weather }, done = { up: 9, sort: '' as Weather | '' }, ask = { up: 0, sort: 'fair' as Weather }, settled = true;

function rows(from: number, to: number) {
  const s = SORT[job.sort], air = airFor(s.dust), up = job.up, g = lift(up), sun = air.sun(up); air.sky(up, wip, from, to);
  // Under cloud the brightness goes by how high you look and nothing else.
  const flux = (lum(sun) * max(0, up) * .30 + .03 + .10 * smooth(-.14, .25, up)) * min(g, 8), night = smooth(-.06, -.17, up);
  for (let j = from; j < to; j++) { const v = (j + .5) / SKY_H * 2 - 1, y = sin(Math.sign(v) * v * v * PI / 2), over = flux * (y < 0 ? .30 : (1 + 2 * y) / 3 * .62 + .16) * (1 - .82 * night);
    // The night has a color of its own: a little moon in it everywhere, and the glow of a county.
    const moon = night * (y < 0 ? .2 : 1), n0 = moon * lerp(.0125, .0042, smooth(0, .8, y)), n1 = moon * lerp(.0185, .0078, smooth(0, .8, y)), n2 = moon * lerp(.0315, .0178, smooth(0, .8, y));
    for (let i = 0; i < SKY_W; i++) { const q = (j * SKY_W + i) * 4, c = calm([wip[q] * g, wip[q + 1] * g, wip[q + 2] * g], .92); wip[q] = lerp(c[0], over * s.tone[0], s.over) + n0; wip[q + 1] = lerp(c[1], over * s.tone[1], s.over) + n1; wip[q + 2] = lerp(c[2], over * s.tone[2], s.over) + n2; wip[q + 3] = 1; } }
}
function send() { for (let i = 0; i < N; i++) halves[i] = DataUtils.toHalfFloat(min(60000, shown[i])); skyTexture.needsUpdate = true; tell(); }
const at = (y: number, turn: number, out: Color) => { const [u, v] = skyAt(y, turn), i = min(SKY_W - 1, u * SKY_W | 0), j = min(SKY_H - 1, v * SKY_H | 0), q = (j * SKY_W + i) * 4; out.setRGB(shown[q], shown[q + 1], shown[q + 2]); };
/** What one direction of the open sky sends down. Cloud counts as sky. */
export function skyToward(x: number, y: number, z: number, out: Float32Array, o: number): void { const d = look.uDay.value, l = Math.hypot(x, z) * Math.hypot(d.x, d.z) || 1, turn = max(-1, min(1, (x * d.x + z * d.z) / l)); const [u, v] = skyAt(y, turn), i = min(SKY_W - 1, u * SKY_W | 0), j = min(SKY_H - 1, v * SKY_H | 0), q = (j * SKY_W + i) * 4; for (let k = 0; k < 3; k++) out[o + k] = shown[q + k]; }
/** Everything that is read off the sky once it is painted. */
function tell() {
  const g = gather(shown), a = look.uAirAll.value, u = look.uAirUp.value, s = look.uAirSide.value; a.set(g.all[0], g.all[1], g.all[2]).multiplyScalar(1 / (4 * PI)); u.set(g.y[0], g.y[1], g.y[2]).multiplyScalar(1 / (2 * PI)); s.set(g.x[0], g.x[1], g.x[2]).multiplyScalar(1 / (2 * PI));
  look.uShade.value.setRGB(a.x + u.x, a.y + u.y, a.z + u.z); look.uBounce.value.setRGB(max(0, a.x - u.x), max(0, a.y - u.y), max(0, a.z - u.z));
  at(.95, 1, look.uZenith.value); at(.5, 0, look.uHigh.value); at(.03, .96, look.uSunside.value); at(.05, -.9, look.uFarside.value);
  const sc = sunNow, sh = look.uShade.value; look.uCloudLit.value.setRGB(sc[0] * .62 + sh.r * .9, sc[1] * .62 + sh.g * .9, sc[2] * .62 + sh.b * .9); look.uCloudShade.value.copy(sh).multiplyScalar(.72);
}
let sunNow: RGB = [0, 0, 0];
const near = (a: number, b: number) => abs(a - b) < .0011;
/** A little more of the next sky. The stage calls this once for every picture. `ms` is how long since the last. */
export function tendSky(ms = 16): void {
  if (row >= SKY_H && (!near(ask.up, done.up) || ask.sort !== done.sort)) { job = { ...ask }; row = 0; }
  if (row < SKY_H) { rows(row, min(SKY_H, row + 6)); row += 6; if (row >= SKY_H) { whole.set(wip); done = { ...job }; settled = false; } }
  if (!settled) { const k = min(1, ms / 260); let far = 0; for (let i = 0; i < N; i++) { const d = whole[i] - shown[i]; shown[i] += d * k; if (abs(d) > far) far = abs(d); } if (far < 2e-4 || k >= 1) { shown.set(whole); settled = true; } send(); }
}

/** Set the whole sky for a clock time. */
export function setLight(minute: number, dayOfYear = 286, weather: Weather = 'fair'): void {
  const { rise, set } = sunTimes(dayOfYear), s = SORT[weather], m = ((minute % 1440) + 1440) % 1440, RISE = 386, SET = 1106;
  const t = m < rise ? m / rise * RISE : m < set ? RISE + (m - rise) / (set - rise) * (SET - RISE) : SET + (m - set) / (1440 - set) * (1440 - SET);
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1].at <= t) i++; const a = KEYS[i], b = KEYS[i + 1], k = smooth(0, 1, (t - a.at) / (b.at - a.at));
  hour.minute = m; hour.day = dayOfYear; hour.weather = weather;
  // Green comes up from the root in April and has gone to gold by November. Whatever sheds does it late here, and all in one week.
  look.uSeason.value.set(smooth(98, 158, dayOfYear) * smooth(304, 232, dayOfYear), smooth(290, 318, dayOfYear) * smooth(362, 338, dayOfYear), Math.max(smooth(112, 62, dayOfYear), smooth(322, 356, dayOfYear)));
  look.uLamps.value = lerp(a.lamps, b.lamps, k); look.uExposure.value = lerp(a.exposure, b.exposure, k); look.uHaze.value = 1 / (lerp(a.haze, b.haze, k) * s.haze); look.uCloud.value = s.cloud;

  const day = sunAt(m, dayOfYear, look.uDay.value), up = day.y, air = airFor(s.dust), sun = calm(air.sun(up)), g = lift(up) * s.sun, moon = smooth(-.07, -.15, up) * (weather === 'fair' ? 1 : s.sun * .6 + .06);
  sunNow = [sun[0] * g, sun[1] * g, sun[2] * g]; const lit = lum(sunNow) > 1e-4;
  if (lit) { look.uSun.value.copy(day); if (look.uSun.value.y < .012) { look.uSun.value.y = .012; look.uSun.value.normalize(); } look.uSunColor.value.setRGB(sunNow[0], sunNow[1], sunNow[2]); }
  else { look.uSun.value.copy(MOON); look.uSunColor.value.setRGB(.068 * moon, .088 * moon, .135 * moon); }
  // Up there the sun is still shining when it has gone from the street, and it is whiter.
  const high = (km: number, out: Color, night: number) => { const c = seen(air.through(6360 + km, up, [0, 0, 0]), .6), q = calm([c[0] * SUN, c[1] * SUN, c[2] * SUN], .9), w = lift(up) * lerp(1, .42, s.over); out.setRGB(q[0] * w + .068 * moon * night, q[1] * w + .088 * moon * night, q[2] * w + .135 * moon * night); }; high(1.9, look.uCloudSun.value, 1); high(8.4, look.uCloudTop.value, 1);
  look.uDisc.value = lit ? 1 : 0; look.uNight.value = smooth(-.08, -.2, up) * (weather === 'fair' ? 1 : weather === 'haze' ? .5 : weather === 'storm' ? 0 : .06);
  look.uRain.value = weather === 'rain' ? .6 : weather === 'storm' ? 1 : 0; if (weather !== 'fair' && weather !== 'haze') look.uLamps.value = max(look.uLamps.value, weather === 'storm' ? .75 : .5);
  const sea = look.uSea.value, sh = look.uShade.value; sea.setRGB(.030, .052, .036).multiplyScalar(1); void sh;

  ask = { up, sort: weather };
  // A cut is a different time of day at once. Otherwise the sky catches up by itself.
  if (done.sort === '' || abs(up - done.up) > .012 || weather !== done.sort) { job = { ...ask }; rows(0, SKY_H); row = SKY_H; whole.set(wip); shown.set(wip); done = { ...job }; settled = true; send(); }
}
