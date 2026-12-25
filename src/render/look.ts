// The light over Bellwether. One set of uniforms is shared by the sky, the
// water and every painted surface, so an evening always agrees with itself.
import { Color, Vector3, Vector4 } from 'three';

export type Weather = 'fair' | 'haze' | 'rain' | 'storm' | 'fog';

interface Key {
  at: number;            // minutes after midnight for a mid-October day
  zenith: number; high: number; sunside: number; farside: number;
  sun: number; sunPower: number;
  shade: number; shadePower: number;   // light from the open sky
  bounce: number;                      // light coming back up from water and ground
  cloudLit: number; cloudShade: number;
  sea: number;
  lamps: number;         // how much the lamps count for
  haze: number;          // metres to 63% haze
  exposure: number;
}

// Honey, lavender and a dark green river. Hand-mixed, then checked on screen.
const KEYS: Key[] = [
  { at: 0,    zenith: 0x05080f, high: 0x0a1120, sunside: 0x142033, farside: 0x101a2b, sun: 0x9db4dd, sunPower: .10, shade: 0x24334f, shadePower: .42, bounce: 0x0b1118, cloudLit: 0x26334a, cloudShade: 0x0c1220, sea: 0x04090d, lamps: 1.0, haze: 620, exposure: 1.36 },
  { at: 330,  zenith: 0x101a33, high: 0x24345a, sunside: 0x8d6f78, farside: 0x34456a, sun: 0xa8b6dd, sunPower: .12, shade: 0x43557f, shadePower: .55, bounce: 0x161c26, cloudLit: 0x9a7a86, cloudShade: 0x27314d, sea: 0x07130f, lamps: .95, haze: 480, exposure: 1.3 },
  { at: 385,  zenith: 0x2c4470, high: 0x6a7fae, sunside: 0xffb98a, farside: 0x9aa0c4, sun: 0xffb27a, sunPower: 1.15, shade: 0x7f92c4, shadePower: .82, bounce: 0x4a443f, cloudLit: 0xffc3a0, cloudShade: 0x6d7299, sea: 0x0c241f, lamps: .55, haze: 420, exposure: 1.12 },
  { at: 470,  zenith: 0x3f6fae, high: 0x86b0d8, sunside: 0xffe6bf, farside: 0xb9cfe3, sun: 0xffe0b0, sunPower: 2.1, shade: 0x9db8df, shadePower: .92, bounce: 0x6d6a5c, cloudLit: 0xfff3df, cloudShade: 0x9fb2ca, sea: 0x0f322c, lamps: .06, haze: 760, exposure: .98 },
  { at: 720,  zenith: 0x2f6aa9, high: 0x79aed4, sunside: 0xe6efe9, farside: 0xb8d3dc, sun: 0xfff1d6, sunPower: 2.65, shade: 0xa5c3df, shadePower: .92, bounce: 0x807c69, cloudLit: 0xfffaf0, cloudShade: 0xa3b8c8, sea: 0x10403a, lamps: 0, haze: 1100, exposure: .9 },
  { at: 930,  zenith: 0x35679f, high: 0x86aecb, sunside: 0xffe9bd, farside: 0xb9c9d3, sun: 0xffe3ad, sunPower: 2.5, shade: 0x9fb6d8, shadePower: .9, bounce: 0x7f7460, cloudLit: 0xfff1d8, cloudShade: 0xa0aebf, sea: 0x103a33, lamps: .02, haze: 900, exposure: .94 },
  { at: 1040, zenith: 0x3b5b8e, high: 0x8795b8, sunside: 0xffc983, farside: 0xb5aebd, sun: 0xffc37a, sunPower: 2.5, shade: 0x8d9ccb, shadePower: .86, bounce: 0x77624e, cloudLit: 0xffd9a6, cloudShade: 0x8d8fab, sea: 0x0e2f2b, lamps: .22, haze: 640, exposure: 1.02 },
  { at: 1090, zenith: 0x31467a, high: 0x7c78a0, sunside: 0xffa65c, farside: 0xb091a4, sun: 0xffa552, sunPower: 2.45, shade: 0x7c86bd, shadePower: .86, bounce: 0x6b5145, cloudLit: 0xffb681, cloudShade: 0x6f6c92, sea: 0x0b2624, lamps: .62, haze: 520, exposure: 1.08 },
  { at: 1106, zenith: 0x27386a, high: 0x6a6391, sunside: 0xff8a4b, farside: 0x957a99, sun: 0xff8843, sunPower: 1.75, shade: 0x6a74ae, shadePower: .84, bounce: 0x553f40, cloudLit: 0xff9a70, cloudShade: 0x57557d, sea: 0x091f20, lamps: .86, haze: 480, exposure: 1.16 },
  { at: 1122, zenith: 0x182650, high: 0x434a7c, sunside: 0xe06a4a, farside: 0x5f5680, sun: 0xc66a58, sunPower: .5, shade: 0x4f5b95, shadePower: .78, bounce: 0x2c2833, cloudLit: 0xb76670, cloudShade: 0x343a60, sea: 0x07171a, lamps: 1, haze: 460, exposure: 1.28 },
  { at: 1160, zenith: 0x0b1330, high: 0x1b2850, sunside: 0x5a4a64, farside: 0x27304f, sun: 0x8fa5d6, sunPower: .16, shade: 0x34457a, shadePower: .6, bounce: 0x141a26, cloudLit: 0x4a4b6c, cloudShade: 0x161f3a, sea: 0x050f13, lamps: 1, haze: 520, exposure: 1.36 },
  { at: 1230, zenith: 0x060a16, high: 0x0d162a, sunside: 0x1b2840, farside: 0x142036, sun: 0x9db4dd, sunPower: .11, shade: 0x283a5c, shadePower: .46, bounce: 0x0d131c, cloudLit: 0x2a3650, cloudShade: 0x0e1526, sea: 0x040a0f, lamps: 1, haze: 600, exposure: 1.36 },
  { at: 1440, zenith: 0x05080f, high: 0x0a1120, sunside: 0x142033, farside: 0x101a2b, sun: 0x9db4dd, sunPower: .10, shade: 0x24334f, shadePower: .42, bounce: 0x0b1118, cloudLit: 0x26334a, cloudShade: 0x0c1220, sea: 0x04090d, lamps: 1.0, haze: 620, exposure: 1.36 },
];

const LAMPS = 8, OUTS = 4;

/** Uniform objects, shared by reference with every material. */
export const look = {
  uTime: { value: 0 },
  uSun: { value: new Vector3(-0.9, 0.1, 0.3) },
  uSunColor: { value: new Color() },
  uZenith: { value: new Color() }, uHigh: { value: new Color() }, uSunside: { value: new Color() }, uFarside: { value: new Color() },
  uShade: { value: new Color() }, uBounce: { value: new Color() },
  uCloudLit: { value: new Color() }, uCloudShade: { value: new Color() },
  uCloud: { value: 0.5 },          // cover
  uSea: { value: new Color() },
  uLamps: { value: 0 },
  uHaze: { value: 1 / 600 },
  uExposure: { value: 1 },
  uNight: { value: 0 },            // stars
  uDisc: { value: 1 },             // sun disc visibility
  uRain: { value: 0 },
  uWet: { value: 0 },              // how much of the rain is still lying about
  uOutAt: { value: Array.from({ length: OUTS }, () => new Vector4(0, -999, 0, 0)) },      // lamps that have been put out: the middle, and how far gone
  uOutBy: { value: Array.from({ length: OUTS }, () => new Vector3()) },                    // and how far either way
  uWind: { value: new Vector3(1, 0, 0.4) },
  uLampAt: { value: Array.from({ length: LAMPS }, () => new Vector4(0, -999, 0, 1)) },    // xyz, radius
  uLampTint: { value: Array.from({ length: LAMPS }, () => new Color(0, 0, 0)) },
  uFade: { value: 0 },             // to black
  uTintWash: { value: new Vector4(0, 0, 0, 0) },  // rgb, amount. Undertow and memory washes.
  uStill: { value: 0 },            // 1 when motion should rest
  uMemory: { value: 0 },           // 1 when this has already happened
};
export const LAMP_COUNT = LAMPS, OUT_COUNT = OUTS;

const tmpA = new Color(), tmpB = new Color();
const mixTo = (out: Color, a: number, b: number, t: number) => out.copy(tmpA.setHex(a)).lerp(tmpB.setHex(b), t);
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Sunrise and sunset in minutes for a day of the year. A southern estuary, roughly 31° north. */
export function sunTimes(dayOfYear: number): { rise: number; set: number } {
  // A cosine approximation. The game only needs seasons to feel right.
  const swing = Math.cos(((dayOfYear - 172) / 365) * Math.PI * 2);
  return { rise: Math.round(400 - 58 * swing), set: Math.round(1104 + 68 * swing) };
}

/** Set the whole sky for a clock time. Returns the sun's height as a fraction. */
export function setLight(minute: number, dayOfYear = 286, weather: Weather = 'fair'): void {
  const { rise, set } = sunTimes(dayOfYear);
  // The palette is keyed to an October day. Stretch the clock so golden hour
  // lands at golden hour in every season.
  const m = ((minute % 1440) + 1440) % 1440;
  const RISE = 386, SET = 1106;
  const t = m < rise ? m / rise * RISE : m < set ? RISE + (m - rise) / (set - rise) * (SET - RISE) : SET + (m - set) / (1440 - set) * (1440 - SET);
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].at <= t) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = smooth(Math.max(0, Math.min(1, (t - a.at) / (b.at - a.at))));

  mixTo(look.uZenith.value, a.zenith, b.zenith, k); mixTo(look.uHigh.value, a.high, b.high, k);
  mixTo(look.uSunside.value, a.sunside, b.sunside, k); mixTo(look.uFarside.value, a.farside, b.farside, k);
  mixTo(look.uSunColor.value, a.sun, b.sun, k).multiplyScalar(lerp(a.sunPower, b.sunPower, k));
  mixTo(look.uShade.value, a.shade, b.shade, k).multiplyScalar(lerp(a.shadePower, b.shadePower, k));
  mixTo(look.uBounce.value, a.bounce, b.bounce, k);
  mixTo(look.uCloudLit.value, a.cloudLit, b.cloudLit, k); mixTo(look.uCloudShade.value, a.cloudShade, b.cloudShade, k);
  mixTo(look.uSea.value, a.sea, b.sea, k);
  look.uLamps.value = lerp(a.lamps, b.lamps, k);
  look.uExposure.value = lerp(a.exposure, b.exposure, k);
  let haze = lerp(a.haze, b.haze, k), cloud = 0.5;

  // Sun by day. By night the same vector carries a high, soft moon.
  const day = (t - RISE) / (SET - RISE), up = Math.sin(Math.max(0, Math.min(1, day)) * Math.PI);
  const daylit = day > -0.012 && day < 1.016;
  if (daylit) {
    const az = Math.PI * (-0.02 + day * 1.06);                     // east, through south, to west
    const el = Math.max(0.028, up * 0.98 + 0.005) * 0.94;
    look.uSun.value.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.82 + 0.16 * (1 - up)).normalize();
  } else look.uSun.value.set(0.35, 0.72, -0.52).normalize();
  look.uDisc.value = daylit ? 1 : 0;
  // Stars wait until the light is properly gone.
  look.uNight.value = daylit ? 0 : t > SET ? Math.min(1, Math.max(0, (t - SET - 14) / 46)) : Math.min(1, Math.max(0, (RISE - t - 14) / 46));

  const wash = (tone: number, amount: number, sunCut: number) => {
    const grey = tmpA.setHex(tone).multiplyScalar(0.25 + 0.75 * up);
    for (const u of [look.uZenith, look.uHigh, look.uSunside, look.uFarside]) u.value.lerp(grey, amount);
    look.uCloudLit.value.lerp(grey, amount * .9); look.uCloudShade.value.lerp(tmpB.copy(grey).multiplyScalar(.62), amount);
    look.uSunColor.value.multiplyScalar(sunCut); look.uShade.value.lerp(tmpB.copy(grey).multiplyScalar(1.35), amount * .7);
  };
  look.uRain.value = 0;
  if (weather === 'haze') { haze *= .62; cloud = .42; wash(0xcfc4b4, .22, .82); }
  else if (weather === 'rain') { haze *= .42; cloud = .92; wash(0x8b98a3, .72, .16); look.uRain.value = .6; look.uNight.value *= .06; look.uLamps.value = Math.max(look.uLamps.value, .5); }
  else if (weather === 'storm') { haze *= .34; cloud = 1; wash(0x5c6672, .86, .06); look.uRain.value = 1; look.uNight.value = 0; look.uLamps.value = Math.max(look.uLamps.value, .75); look.uExposure.value *= 1.06; }
  else if (weather === 'fog') { haze *= .16; cloud = .75; wash(0xc3c9cb, .74, .26); look.uNight.value *= .1; look.uLamps.value = Math.max(look.uLamps.value, .45); }
  look.uHaze.value = 1 / haze;
  look.uCloud.value = cloud;
}
