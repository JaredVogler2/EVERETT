"""Turns the scans into what the game loads: one small picture per surface.

  python3 -I tools/matter/build.py <folder from fetch.mjs> <out folder> [name ...]

Each picture is four tiles with a gutter: the color divided by its own average
(the paint on the model says what color a thing is, the scan says how it
varies), the height, the roughness, and a mask. Normals are not shipped. They
are worked out from the height when the picture is loaded, which saves half the
download. The heights are solved so that doing so gives the scan's own normals
back.
"""
import json, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SIZE, PAD, QUALITY = 512, 8, 78
src, out, only = sys.argv[1], sys.argv[2], sys.argv[3:]
os.makedirs(out, exist_ok=True)
layers = json.load(open(os.path.join(HERE, 'list.json')))['layers']


def read(path, mode='RGB', n=SIZE):
    im = Image.open(path)
    if im.mode in ('I;16', 'I'): im = Image.fromarray((np.asarray(im, float) / 65535 * 255).astype('uint8'))
    a = np.asarray(im.convert(mode), np.float32) / 255
    return a

def fit(a, n=SIZE):
    """Area average down to n by n, a channel at a time."""
    if a.ndim == 3: return np.stack([fit(a[..., i], n) for i in range(a.shape[2])], -1)
    return np.asarray(Image.fromarray(a.astype('float32'), 'F').resize((n, n), Image.BOX), np.float32)

lin = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
lum = lambda c: c @ np.array([.2126, .7152, .0722], np.float32)

def blur(a, sigma):
    """A blur that wraps around, like the tile does."""
    if a.ndim == 3: return np.stack([blur(a[..., i], sigma) for i in range(a.shape[2])], -1)
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None]
    return np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * sigma) ** 2 * (fx * fx + fy * fy)), a.shape)

def rank(a):
    """So that a tenth of the picture is below .1, half of it below .5."""
    o = np.empty(a.size, np.float32); o[np.argsort(a, axis=None, kind='stable')] = np.linspace(0, 1, a.size, dtype=np.float32)
    return o.reshape(a.shape)

def goes_first(gone, grit):
    """How much wear it takes before each spot loses its paint. Starts from where the scan has already lost it and spreads from there."""
    s = gone + .8 * blur(gone, 2) + .6 * blur(gone, 6) + .5 * blur(gone, 18) + .4 * blur(gone, 45) + .10 * (grit - grit.mean()) / (grit.std() + 1e-6)
    return rank(-s)

def heights(sx, sy, px, py, keep=1 / 5):
    """The height whose central differences come closest to these slopes."""
    n = sx.shape[0]; ky, kx = np.fft.fftfreq(n)[:, None] * 2 * np.pi, np.fft.fftfreq(n)[None] * 2 * np.pi
    dx, dy = 1j * np.sin(kx) / px, 1j * np.sin(ky) / py
    p = np.abs(dx) ** 2 + np.abs(dy) ** 2; p += p.max() * 2e-4
    h = (np.conj(dx) * np.fft.fft2(sx) + np.conj(dy) * np.fft.fft2(sy)) / p
    k = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]) * n          # waves to the tile
    return np.real(np.fft.ifft2(h * (1 - np.exp(-(k * keep) ** 2))))

def crumbs(n=SIZE, seed=1909):
    """Which spots of a thin lawn, of blown sand or of a road's edge go first: clumps, tufts, blades lying every way, and crumbs. As much of it lies under .3 as under .3 of the way."""
    r = np.random.default_rng(seed); even = lambda a: (a - a.mean()) / a.std(); lumps = lambda s: even(blur(r.standard_normal((n, n)).astype('float32'), s))
    fy, fx = np.fft.fftfreq(n)[:, None], np.fft.rfftfreq(n)[None]
    def strokes(turn, long=7., wide=.85):
        u, v = fx * np.cos(turn) + fy * np.sin(turn), fy * np.cos(turn) - fx * np.sin(turn)
        return even(np.fft.irfft2(np.fft.rfft2(r.standard_normal((n, n))) * np.exp(-2 * np.pi ** 2 * ((long * u) ** 2 + (wide * v) ** 2)), (n, n)))
    blades = even(np.max([strokes(np.pi * i / 9) for i in range(9)], 0))
    return rank(lumps(24) + .85 * lumps(8) + .75 * blades + .45 * lumps(2.4))

slopes = lambda h, px, py: ((np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px), (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * py))
gut = lambda a: np.pad(a, ((PAD, PAD), (PAD, PAD)) + ((0, 0),) * (a.ndim - 2), mode='wrap')
gray = lambda a: np.repeat(a[..., None], 3, -1)

def where(name): return os.path.join(src, name)
def scan(name, turn=False):
    f = lambda k: next((os.path.join(where(name), k + e) for e in ('.jpg', '.png') if os.path.exists(os.path.join(where(name), k + e))), None)
    c = lin(read(f('color'))); n = read(f('normal')) * 2 - 1 if f('normal') else None
    r = read(f('rough'), 'L') if f('rough') else None; m = read(f('mask'), 'L') if f('mask') else None
    if turn:  # the grain of everything here runs along x
        c = np.rot90(c); r = np.rot90(r) if r is not None else None
        if n is not None: n = np.rot90(n); n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1)
    return c, n, r, m

table = json.load(open(os.path.join(out, 'matter.json'))) if os.path.exists(os.path.join(out, 'matter.json')) else {}
total = 0
for at, l in enumerate(layers):
    if only and l['name'] not in only: continue
    tile = l['tile'] if isinstance(l['tile'], list) else [l['tile'], l['tile']]; px, py = tile[0] / SIZE, tile[1] / SIZE
    if l.get('kind') == 'three':
        parts = [fit(scan(p.split(':')[1])[3]) for p in l['parts']]
        parts = [np.clip((p - np.percentile(p, 1)) / (np.percentile(p, 99.5) - np.percentile(p, 1)), 0, 1) for p in parts]
        color = np.stack(parts, -1); h = np.full((SIZE, SIZE), .5); rough = h; mask = crumbs(); relief = 0; note = ''; mean = [.5] * 3
    else:
        c, n, rough, _ = scan(l['name'], l.get('turn')); c = fit(c); rough = fit(rough) if rough is not None else np.full((SIZE, SIZE), .8, np.float32)
        z = np.maximum(n[..., 2], .2); sx, sy = fit(-n[..., 0] / z), fit(n[..., 1] / z)
        k = l.get('relief', 1); sx, sy = sx * k, sy * k
        # What lies on the ground lies there for a hundred meters: waves longer than this part of a tile go, in height as in color.
        far = SIZE / l.get('even', 6)
        if 'even' in l: sx, sy = sx - .9 * blur(sx, far), sy - .9 * blur(sy, far)
        mean = c.mean((0, 1)); low = blur(c, far); c = c / np.maximum(low / mean, .05) ** l.get('flat', .5); mean = c.mean((0, 1))
        ratio = c / mean; gl = lum(c) / lum(c).mean(); ratio = gl[..., None] * (1 - l['hue']) + ratio * l['hue']
        if 'clip' in l: ratio = 1 + l['clip'] * np.tanh((ratio - 1) / l['clip'])
        color = np.sqrt(np.clip(ratio, 0, 4) / 4)
        h = heights(sx, sy, px, py); lo, hi = np.percentile(h, .15), np.percentile(h, 99.85); relief = float(hi - lo); h = np.clip((h - lo) / max(relief, 1e-9), 0, 1)
        mask = np.full((SIZE, SIZE), .5)
        if 'mask' in l:
            who, how = l['mask'].rsplit(':', 1); mc = c if who == 'color' else h if who == 'height' else fit(scan(who.split(':')[1])[0])
            if how == 'brown': b = mc / np.maximum(mc.sum(-1, keepdims=True), 1e-4); q = b[..., 0] - b[..., 2]; gone = np.clip((q - np.percentile(q, 50)) / (np.percentile(q, 97) - np.percentile(q, 50) + 1e-6), 0, 1); mask = goes_first((gone > .45).astype(np.float32), h)
            elif how == 'dark': q = lum(mc) / np.maximum(blur(lum(mc), 40), .02); mask = goes_first((q < .62).astype(np.float32), h)
            elif how == 'low': q = h - blur(h, 14); t = np.percentile(q, 24); mask = np.clip((q - t) / .10 + .5, 0, 1)
        a, b = slopes(h * relief, px, py); note = f'slope {np.hypot(sx, sy).std() + np.hypot(sx, sy).mean():.3f} off by {np.sqrt(((a - sx) ** 2 + (b - sy) ** 2).mean()):.3f}'
    sheet = np.concatenate([np.concatenate([gut(color), gut(gray(h))], 1), np.concatenate([gut(gray(rough)), gut(gray(mask))], 1)], 0)
    img = Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('uint8')); f = os.path.join(out, l['name'] + '.webp'); img.save(f, quality=l.get('quality', QUALITY), method=6)
    size = os.path.getsize(f); total += size
    if relief:
        back = np.asarray(Image.open(f), np.float32)[..., 1] / 255; hb = back[PAD:PAD + SIZE, SIZE + 3 * PAD:2 * SIZE + 3 * PAD] * relief; a, b = slopes(hb, px, py); note += f', {np.sqrt(((a - sx) ** 2 + (b - sy) ** 2).mean()):.3f} once packed'
    table[l['name']] = {'at': at, 'tile': tile, 'relief': round(relief, 5), 'rough': round(float(rough.mean()), 3), 'mean': [round(float(x), 4) for x in mean], 'bytes': size}
    print(f"{at:2d} {l['name']:9s} {size / 1024:6.0f} KB  relief {relief * 1000:5.1f} mm  rough {rough.mean():.2f}  {note}")
json.dump(dict(sorted(table.items(), key=lambda e: e[1]['at'])), open(os.path.join(out, 'matter.json'), 'w'), indent=0)
print(f'{total / 1024:.0f} KB')
