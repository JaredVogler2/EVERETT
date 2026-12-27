#!/usr/bin/env python3
"""Draws the growing things: a spray of live oak, a palmetto fan, pine needles,
Spanish moss, cordgrass, lawn grass, a shrub, a fern, a banana leaf and a cluster
of flowers. Every leaf is drawn
from numbers in this file. Nothing here comes from a photograph.

    python3 -I tools/matter/sprays.py public/matter [names]

In a folder that already has a matter.json, the drawings are put down in it behind the scans.

Each sheet is laid out like the scans (see build.py): color as a multiple of the
paint's own, height, roughness, and in the fourth quarter how much of the pixel is
leaf at all."""
import json, os, sys
import numpy as np
from PIL import Image

N, UP, G = 512, 4, 8
S = N * UP
QUALITY = 78


class Sheet:
    """Things are laid on one after another. The later one lies on top."""

    def __init__(self, seed, wrap=False):
        self.r = np.random.default_rng(seed); self.wrap = wrap; self.fit = Sheet.fits; self.box = [9., 9., -9., -9.]
        self.c = np.full((S, S, 3), .5, 'f4'); self.a = np.zeros((S, S), 'f4'); self.h = np.zeros((S, S), 'f4'); self.g = np.full((S, S), .55, 'f4'); self.level = 0.

    fits = None  # (across, up, x, y): set for the second drawing, when it is known how much room the first one took

    def at(self, p):
        """Where a point goes, so that the whole thing fills the sheet and nothing is cut off."""
        p = np.asarray(p, 'f8')
        if self.fit is None: self.box = [min(self.box[0], p[..., 0].min()), min(self.box[1], p[..., 1].min()), max(self.box[2], p[..., 0].max()), max(self.box[3], p[..., 1].max())]; return p
        kx, ky, ox, oy = self.fit; return np.stack([p[..., 0] * kx + ox, p[..., 1] * ky + oy], -1)

    def _put(self, x0, y0, x1, y1, f):
        """f(X, Y) -> cover 0/1, height, color multiple, roughness, over a box in units of the sheet, y up."""
        i0, i1 = int(np.floor(x0 * S)) - 1, int(np.ceil(x1 * S)) + 2; j0, j1 = max(0, int(np.floor((1 - y1) * S)) - 1), min(S, int(np.ceil((1 - y0) * S)) + 2)
        if not self.wrap: i0, i1 = max(0, i0), min(S, i1)
        if i1 <= i0 or j1 <= j0 or self.fit is None: return
        ii = np.arange(i0, i1); X, Y = np.meshgrid((ii + .5) / S, 1 - (np.arange(j0, j1) + .5) / S); on, h, c, g = f(X.astype('f4'), Y.astype('f4'))
        if not on.any(): return
        J, I = np.nonzero(on); jj = J + j0; kk = ii[I] % S if self.wrap else ii[I]
        self.a[jj, kk] = 1; self.h[jj, kk] = h[J, I] + self.level; self.c[jj, kk] = c[J, I]; self.g[jj, kk] = g[J, I]

    def leaf(self, x, y, a, L, W, tone, bend=0., fold=.35, tip=1.6, base=1.15, rough=.42, rib=.18, tilt=0., spots=0., teeth=0., lie=None):
        """One leaf: from (x, y), towards angle a (0 is up), L long and W wide. `lie` is how far its tip and its right side are up, and then every height is in sheets and not in guesses."""
        o = self.at([x, y]); e = self.at([x + np.sin(a) * L, y + np.cos(a) * L]); (x, y), k = o, float(np.hypot(*(e - o))) / L; a = np.arctan2(*(e - o)); L *= k; W *= k
        tone = np.asarray(tone, 'f4'); d = np.array([np.sin(a), np.cos(a)]); q = np.array([d[1], -d[0]]); m = L * 1.08 + W; sq = np.cos(tilt)

        def f(X, Y):
            px, py = X - x, Y - y; u = (px * d[0] + py * d[1]) / L; w = px * q[0] + py * q[1] - bend * L * u * u
            t = np.clip(u, 0, 1); prof = np.power(np.maximum(1 - np.power(t, tip), 0), .8) * np.power(np.minimum(t * 5 + .02, 1), base / 2); half = W * .5 * prof * sq + 1e-6
            if teeth: half = half * (1 - teeth * np.abs(np.modf(t * 9)[0] - .5))
            v = w / half; on = (u > 0) & (u < 1) & (np.abs(v) < 1); mid = np.exp(-(v * half / (W * .035 + 1e-6)) ** 2); side = np.sin((t * 22 - np.abs(v) * 7) * 1.0) * (1 - np.abs(v)) * (1 - mid)
            h = .55 * (1 - np.abs(v)) * fold + .25 * (1 - v * v) + .10 * mid + .05 * side - .25 * t * t
            shade = 1 + .10 * np.where(v > 0, 1, -1) * fold + .05 * side + .08 * (t - .5); col = tone[None, None, :] * shade[..., None]; col = col * (1 + rib * mid[..., None] * np.array([1.25, 1.05, .75], 'f4'))
            if spots: s = np.sin(X * 911 + tone[0] * 40) * np.sin(Y * 877 + tone[1] * 71) > 1 - spots; col = np.where(s[..., None], col * np.array([1.5, 1.05, .7], 'f4'), col)
            if lie: h = h * W * .5 + (t - .5) * L * lie[0] + v * half * lie[1]; return on, h, col * (1 + .30 * lie[1] * v - .16 * lie[0])[..., None], np.full(on.shape, rough, 'f4') + .1 * mid
            return on, h * .5, col, np.full(on.shape, rough, 'f4') + .1 * mid
        self._put(x - m, y - m, x + m, y + m, f); self.level += .00002 if lie else .004

    def line(self, pts, w0, w1, tone, high=.3, rough=.7, tone1=None, lit=.16):
        """A stem, a needle, a blade: a line that gets thinner."""
        pts = self.at(pts).astype('f4'); n = len(pts); tone = np.asarray(tone, 'f4'); end = tone if tone1 is None else np.asarray(tone1, 'f4')
        seg = np.hypot(*(pts[1:] - pts[:-1]).T); at = np.concatenate([[0], np.cumsum(seg)]) / max(seg.sum(), 1e-6)
        for i in range(n - 1):
            a, b = pts[i], pts[i + 1]; L = float(np.hypot(*(b - a)))
            if L < 1e-6: continue
            d = (b - a) / L; wa, wb = w0 + (w1 - w0) * at[i], w0 + (w1 - w0) * at[i + 1]; m = max(wa, wb)

            def f(X, Y):
                px, py = X - a[0], Y - a[1]; t = np.clip((px * d[0] + py * d[1]) / L, 0, 1); ox, oy = px - d[0] * L * t, py - d[1] * L * t; w = wa + (wb - wa) * t; k = np.hypot(ox, oy) / w; side = (ox * d[1] - oy * d[0]) / w; on = k < 1; along = at[i] + (at[i + 1] - at[i]) * t
                col = (tone + (end - tone) * along[..., None]) * (1 + lit * side)[..., None]; return on, high * np.sqrt(np.maximum(1 - k * k, 0)) * min(1, m * 90) + .02, col.astype('f4'), np.full(on.shape, rough, 'f4')
            self._put(min(a[0], b[0]) - m, min(a[1], b[1]) - m, max(a[0], b[0]) + m, max(a[1], b[1]) + m, f)
        self.level += .0015

    def save(self, path):
        a = self.a; h = self.h; m = a > 0
        if m.any(): lo, hi = np.percentile(h[m], [2, 99.5]); h = np.clip((h - lo) / max(hi - lo, 1e-6), 0, 1) * .8 + .15
        down = lambda x: x.reshape(N, UP, N, UP, *x.shape[2:]).mean((1, 3)); cov = down(a); k = np.maximum(cov, 1e-4); c = down(self.c * a[..., None]) / k[..., None]; hh = down(h * a) / k; g = down(self.g * a) / k
        # What shows between the leaves when the picture is made small has to be leaf-colored too.
        c, hh, g = (spread(x, cov) for x in (c, hh, g))
        big = N + 2 * G; sheet = np.zeros((2 * big, 2 * big, 3), 'f4'); mode = 'wrap' if self.wrap else 'edge'
        def cell(x, col, row, vert=False):
            if x.ndim == 2: x = np.repeat(x[..., None], 3, 2)
            x = np.pad(x, ((G, G), (0, 0), (0, 0)), 'edge'); x = np.pad(x, ((0, 0), (G, G), (0, 0)), mode); sheet[row * big:(row + 1) * big, col * big:(col + 1) * big] = x
        cell(np.sqrt(np.clip(c / 4, 0, 1)), 0, 0); cell(hh, 1, 0); cell(g, 0, 1); cell(cov, 1, 1); Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype('u1')).save(path, quality=QUALITY, method=6)
        return dict(cover=round(float(cov.mean()), 3), mean=[round(float(v), 3) for v in (c * cov[..., None]).sum((0, 1)) / cov.sum()], high=round(float((hh * cov).sum() / cov.sum()), 3), rough=round(float((g * cov).sum() / cov.sum()), 3), bytes=os.path.getsize(path))


def spread(x, cov):
    """Let the color of the leaves run out into the empty parts."""
    out = x.astype('f4').copy(); w = np.clip(cov, 0, 1).astype('f4'); acc, wt = (out * (w if x.ndim == 2 else w[..., None])), w.copy(); lv = []
    while acc.shape[0] > 1:
        lv.append((acc, wt)); acc = (acc[::2, ::2] + acc[1::2, ::2] + acc[::2, 1::2] + acc[1::2, 1::2]); wt = (wt[::2, ::2] + wt[1::2, ::2] + wt[::2, 1::2] + wt[1::2, 1::2])
    low = acc / np.maximum(wt if x.ndim == 2 else wt[..., None], 1e-6)
    for acc, wt in reversed(lv):
        low = np.repeat(np.repeat(low, 2, 0), 2, 1); ww = np.clip(wt * 3, 0, 1); ww = ww if x.ndim == 2 else ww[..., None]; low = np.where((wt if x.ndim == 2 else wt[..., None]) > 1e-4, acc / np.maximum(wt if x.ndim == 2 else wt[..., None], 1e-6), low) * ww + low * (1 - ww)
    return low


def green(r, spread_=.16, yellow=.05, old=.03):
    """A leaf's own color, as a multiple of what the paint says."""
    k = r.random(); t = 1 + r.normal(0, spread_)
    if k < old: return np.array([2.2, 1.25, .8]) * t
    if k < old + yellow: return np.array([1.55, 1.30, .75]) * t
    return np.array([1 + r.normal(0, .07), 1., 1 + r.normal(0, .10)]) * max(t, .5)


BROWN = np.array([1.9, 1.05, 1.15])


def branch(r, n, step=.034, rim=.36, holes=.30, at=(.5, .54), wide=(.47, .46), foot=(.5, .02), arms=((-.55, .30), (.10, .42), (.62, .28))):
    """Twigs that have looked for their light in a patch with a torn edge. -> the ways they went, how thick each is."""
    ph = r.random(8) * 6.283; light = []
    while len(light) < n:
        a, u = r.random() * 6.283, np.sqrt(r.random()); edge = 1 - rim * (.5 + .22 * np.sin(3 * a + ph[0]) + .18 * np.sin(5 * a + ph[1]) + .16 * np.sin(8 * a + ph[2])); x, y = at[0] + np.cos(a) * u * edge * wide[0], at[1] + np.sin(a) * u * edge * wide[1]
        if .5 + .25 * np.sin(x * 17 + ph[3] + 2 * np.sin(y * 9 + ph[4])) + .25 * np.sin(y * 19 + ph[5] + 2 * np.sin(x * 11 + ph[6])) > holes * (.4 + u): light.append((x, y))
    light = np.array(light); p, up = [np.array(foot, 'f8')], [-1]
    for a, L in arms:
        at_ = 0
        for i in range(int(L / step)): a += r.normal(0, .12); p.append(p[at_] + np.array([np.sin(a), np.cos(a)]) * step); up.append(at_); at_ = len(p) - 1
    for _ in range(70):
        P = np.array(p); d = np.hypot(light[:, None, 0] - P[None, :, 0], light[:, None, 1] - P[None, :, 1]); near = d.argmin(1); far = d.min(1); keep = far > step * 1.25; light, near = light[keep], near[keep]
        if not len(light): break
        for j in np.unique(near):
            to = light[near == j] - P[j]; to = (to / np.hypot(*to.T)[:, None]).sum(0); way = P[j] - P[up[j]] if up[j] >= 0 else np.array([0., step]); to = to / (np.hypot(*to) + 1e-6) + way / step * .45 + r.normal(0, .22, 2); p.append(P[j] + to / np.hypot(*to) * step); up.append(int(j))
    load = np.zeros(len(p)); kids = [[] for _ in p]
    for i in range(len(p) - 1, 0, -1): load[i] = max(load[i], 1); load[up[i]] += load[i]; kids[up[i]].append(i)
    return np.array(p), up, kids, np.maximum(load, 1)


def oak():
    """Live oak: small, thick, dark leaves on twigs that never go straight, and sky between them."""
    s = Sheet(17); r = s.r
    for back in (True, False):
        P, up, kids, load = branch(r, 380, step=.030, holes=.34, arms=((-.75, .34), (-.05, .30), (.85, .36)) if back else ((-.50, .30), (.12, .44), (.62, .28))); lay = []; dark = .66 if back else 1.
        for i in range(1, len(P)):
            if load[i] > 16: continue
            d = P[i] - P[up[i]]; a = np.arctan2(d[0], d[1])
            if not kids[i]:
                for q in (-.8, .0, .85): lay.append((P[i], a + q + r.normal(0, .24), .052 + .020 * r.random()))
            else: lay.append((P[i] - d * r.random() * .4, a + (1 if i % 2 else -1) * (.7 + r.random() * .6), .046 + .024 * r.random()))
        order = list(r.permutation(len(lay))); half = int(len(order) * .45)
        def put(q, a, L, tone, rough, spots=0.): s.leaf(q[0], q[1], a, L, L * (.42 + .12 * r.random()), tone * dark, r.normal(0, .14), rough=rough, tip=4.0, base=1.6, tilt=r.random() ** .7 * 1.1, spots=spots)
        for i in order[:half]: put(*lay[i], green(r, .10) * .80, .5)
        for i in range(1, len(P)): s.line([P[up[i]], P[i]], .0016 * load[up[i]] ** .30, .0016 * load[i] ** .30, BROWN * .95 * dark, .35, .8)
        for i in order[half:]: put(*lay[i], green(r, .10) * (.98 + .16 * r.random()), .38, .008)
    return s


def bunches(r, n, gap, rim=.40, at=(.5, .56), wide=(.46, .42)):
    """Where the leaves have crowded together: (across, up, how big, how near), as many as there is room for in a patch with a torn edge."""
    ph = r.random(4) * 6.283; out = []
    for _ in range(3000):
        a, u = r.random() * 6.283, np.sqrt(r.random()); edge = 1 - rim * (.5 + .26 * np.sin(2 * a + ph[0]) + .22 * np.sin(3 * a + ph[1]) + .16 * np.sin(5 * a + ph[2])); x, y = at[0] + np.cos(a) * u * edge * wide[0], at[1] + np.sin(a) * u * edge * wide[1]
        if all(np.hypot(x - c[0], y - c[1]) > gap * (.82 + .5 * r.random()) for c in out): out.append((x, y, gap * (.46 + .30 * r.random()), r.random()))
        if len(out) >= n: break
    return out


def twigs(r, s, foot, ends, thick, tone):
    """Wood from the foot to every one of them, leaving what is there already wherever that is shortest."""
    P, up, way = [np.array(foot, 'f8')], [-1], [0.]
    for e in sorted((np.array(c[:2]) for c in ends), key=lambda e: np.hypot(*(e - P[0]))):
        d = np.hypot(*(np.array(P) - e).T); j = int(np.argmin(d + .35 * np.array(way))); a = P[j]; was = a - P[up[j]] if up[j] >= 0 else np.array([0., .05]); was = was / (np.hypot(*was) + 1e-6); L = d[j]; m = a + (e - a) * .5 + was * L * .22 + r.normal(0, .05, 2) * L; steps = max(2, int(L / .045))
        for i in range(1, steps + 1): t = i / steps; P.append(a * (1 - t) ** 2 + m * 2 * t * (1 - t) + e * t * t + r.normal(0, .0022, 2)); up.append(j); way.append(way[j] + L / steps); j = len(P) - 1
    load = np.zeros(len(P)); kids = np.zeros(len(P), int)
    for i in range(1, len(P)): kids[up[i]] += 1
    for i in range(len(P) - 1, 0, -1): load[i] = max(load[i], 1); load[up[i]] += load[i] if kids[up[i]] > 1 else 0; load[up[i]] = max(load[up[i]], load[i])
    for i in range(1, len(P)): s.line([P[up[i]], P[i]], thick * load[up[i]] ** .55, thick * load[i] ** .55, tone, .004, .8)


def bough():
    """Live oak from across a street: leaves in bunches, bunches on a limb, and sky wherever they haven't met. Every bunch is round, and dark where it goes under the next."""
    s = Sheet(19); r = s.r; twig = BROWN * .8
    for back in (True, False):
        B = bunches(r, 15 if back else 19, .150 if back else .145, rim=.34 if back else .42); s.level = -.055 if back else 0.; twigs(r, s, (.5, .02), B, .0021, twig * (.6 if back else 1.)); B.sort(key=lambda c: c[3])
        for x, y, q, near in B:
            lay = []; n = int(5200 * q * q * (1.1 if back else 1.35)) + 14; turn = r.normal(0, .5); squash = .74 + .2 * r.random()
            for i in range(n): a = r.random() * 6.283; d = q * r.random() ** .62 * (1 + .24 * np.sin(3 * a + near * 40)); lay.append((d, a))
            for d, a in sorted(lay, reverse=True):
                dx, dy = np.cos(a) * d, np.sin(a) * d * squash; u = d / q; o = np.arctan2(dx, dy + q * .55) + turn * .4 + r.normal(0, .55); L = .030 + .016 * r.random(); high = near * .022 + .050 * max(0., 1 - u * u) ** .7 * (q / .1); s.level = (-.055 if back else 0.) + high
                lit = (.50 if back else .70 + .16 * near) * (.70 + .42 * max(0., 1 - u ** 1.6)) * (1 + .22 * dy / q); lie = (r.normal(0, .35), r.normal(0, .55)); s.leaf(x + dx - np.sin(o) * L * .4, y + dy - np.cos(o) * L * .4, o, L, L * (.42 + .12 * r.random()), green(r, .10, .05, .012) * lit * 1.12, r.normal(0, .14), rough=.38 if u < .6 else .48, tip=4.0, base=1.6, tilt=r.random() ** .7 * 1.05, lie=lie)
    return s


def plume():
    """Loblolly from across a street: a limb that turns up at the end, a brush on every twig as far back as the needles have stayed on, and light between the brushes."""
    s = Sheet(29); r = s.r
    for back in (True, False):
        B = [(x, y, (.066 if back else .073) * (.80 + .44 * r.random()), z) for x, y, _, z in bunches(r, 15 if back else 24, .132 if back else .126, rim=.30 if back else .46, at=(.5, .57), wide=(.45, .40))]; low = -.06 if back else 0.; s.level = low; twigs(r, s, (.5, .02), B, .0030, BROWN * (.55 if back else .85)); B.sort(key=lambda c: c[3])
        for x, y, q, near in B:
            lean = np.arctan2(x - .5, y + .10) * .85 + r.normal(0, .22); d = np.array([np.sin(lean), np.cos(lean)]); c = np.array([x, y]); n = int(118 * (.8 if back else 1))
            for t in np.sort(r.random(n)):
                o = r.normal(0, 1.12 - .42 * t); L = q * (1.10 + .62 * r.random()) * (.74 + .34 * np.cos(o)); p = c + d * q * (t * 1.7 - 1.35) + r.normal(0, .004, 2); bend = r.normal(0, .16) + .16 * np.sin(o + lean); pts = []; s.level = low + .02 * near + .030 * max(0., np.cos(o * .8))
                for j in range(4): u = j / 3; w = lean + o + bend * u * 1.5; pts.append(p + np.array([np.sin(w), np.cos(w)]) * L * u)
                tone = green(r, .14, .05, .012) * (.48 if back else .78 + .14 * near) * (.72 + .24 * t + .20 * np.cos(o + lean)); s.line(pts, .0021, .0010, tone * .76, .010, .45, tone * [1.26, 1.20, .95])
    return s


def needle():
    """Loblolly: long needles in a brush at the end of everything."""
    s = Sheet(23); r = s.r; tufts = [(np.array([.5, .03]), np.array([.5, .52]), 1.)]
    for i, (t, side) in enumerate([(.18, -1), (.34, 1), (.52, -1), (.68, 1), (.86, -1)]): p = np.array([.5, .03 + .5 * t]); a = side * (.75 + .25 * r.random()); L = .26 + .10 * r.random(); tufts.append((p, p + np.array([np.sin(a), np.cos(a)]) * L, .85))
    for a, b, k in tufts: m = (a + b) / 2 + r.normal(0, .012, 2); s.line([a, m, b], .010 * k, .006 * k, BROWN * .85, .4, .85)
    for layer in range(2):
        for a, b, k in tufts:
            d = (b - a) / np.hypot(*(b - a)); base = np.arctan2(d[0], d[1])
            for i in range(int(150 * k)):
                t = 1 - (r.random() ** 1.7) * .62; p = a + (b - a) * t; o = base + r.normal(0, .34) + (1 if r.random() < .5 else -1) * (1.15 - .85 * t) * r.random() * 1.1; L = (.20 + .11 * r.random()) * (.8 + .3 * t); bend = r.normal(0, .16) - .10 * np.sin(o); pts = []
                for j in range(5): u = j / 4; w = o + bend * u * 1.6; pts.append(p + np.array([np.sin(w), np.cos(w)]) * L * u)
                tone = green(r, .14, .05, .02) * (.72 if layer == 0 else 1.05); s.line(pts, .0026, .0013, tone, .16, .45, tone * [1.12, 1.05, .85])
    return s


def fan():
    """Cabbage palm, one leaf, seen from above: a folded fan with a rib that bends back through it."""
    s = Sheet(37); r = s.r; hub = np.array([.5, .30]); n = 54
    for i in range(n):
        f = i / (n - 1) * 2 - 1; a = f * 2.42; reach = (.655 - .16 * abs(f) ** 1.7) * (1 + r.normal(0, .025)); start = hub + np.array([0, .10 * (1 - f * f)]); split = .52 + .16 * r.random(); d = np.array([np.sin(a), np.cos(a)]); q = np.array([d[1], -d[0]]); wide = 2.42 * 2 / (n - 1) * reach * split * .60; tone = green(r, .09, .03, .0); sag = r.normal(0, .05) + .10 * f; far = start + d * reach
        for lim, ax in ((.988, 1), (.988, 0)): reach *= min(1, (lim - start[ax]) / max(far[ax] - start[ax], 1e-6)) if far[ax] > start[ax] else 1
        reach *= min(1, (start[0] - .012) / max(start[0] - far[0], 1e-6)) if far[0] < start[0] else 1

        def f_(X, Y, start=start, d=d, q=q, reach=reach, split=split, wide=wide, tone=tone, sag=sag):
            px, py = X - start[0], Y - start[1]; u = (px * d[0] + py * d[1]) / reach; t = np.clip(u, 0, 1); over = np.maximum(t - split, 0) / (1 - split); w = px * q[0] + py * q[1] - sag * reach * over * over * .55; half = np.where(t < split, wide * t / split, wide * np.power(np.maximum(1 - over, 0), .85)) + 1e-6; v = w / half; on = (u > 0) & (u < 1) & (np.abs(v) < 1.02); fold = 1 - np.abs(v); mid = np.exp(-(w / .0016) ** 2)
            col = tone[None, None, :] * (1 + .17 * np.sign(v) + .10 * fold + .14 * mid + .05 * t)[..., None]; dry = np.clip((t - .86) / .14, 0, 1)[..., None]; col = col * (1 - dry * .55) + np.array([1.75, 1.2, .8]) * dry * .55; return on, (.15 + .5 * fold * np.minimum(t * 3, 1)) * 1., col.astype('f4'), np.full(on.shape, .42, 'f4')
        m = reach + .05; s._put(start[0] - m, start[1] - m, start[0] + m, start[1] + m, f_); s.level += .002
    s.line([[.5, 0.], [.5, .16], hub, hub + [0, .14], hub + [.004, .30]], .013, .003, np.array([1.35, 1.12, .85]), .8, .5)
    return s


def moss():
    """Spanish moss: three beards side by side on one card, so that anybody who wants one can cut it out. Every beard is a few tresses that hang from the same bit of bark, each of them as long as it likes, and one can see between them."""
    s = Sheet(41); r = s.r; gray = np.array([1.02, 1., .95])
    for k in range(3):
        mid = (k + .5) / 3; many = 8; long = .84 + .14 * r.random(); sway = r.normal(0, .03)
        for i in sorted(range(many), key=lambda i: (i * 5) % many):
            f = (i + .5) / many * 2 - 1; x0 = mid + f * .095 + r.normal(0, .008); L = long * (1. if i == many // 2 else (.34 + .56 * r.random()) * (1 - .35 * f * f)); ph = r.random(3) * 6.283; fat = .009 + .010 * r.random(); lay = (i * 5 % many) / many; tone_ = .58 + .56 * lay + r.normal(0, .05); s.level = lay * .10
            way = lambda u, x0=x0, L=L, ph=ph, f=f: x0 + (sway - f * .045) * u * u * L + .012 * np.sin(u * 7 + ph[0]) * u + .005 * np.sin(u * 19 + ph[1]); wide = lambda u, fat=fat, ph=ph: fat * (.55 + .75 * np.sin(np.pi * min(u * 1.25 + .12, 1.)) ** .8 + .34 * np.sin(u * 17 + ph[2])) * (1 - u * .72)
            for j in range(int(150 * L) + 26):
                u0 = r.random() ** 1.1 * .93; l = (.05 + .10 * r.random()) / L; amp = .003 + .006 * r.random(); q = 8 + 16 * r.random(); o = r.random() * 6.283; e = r.normal(0, .62); pts = []
                for t in range(8): v = min(u0 + l * t / 7, 1.); pts.append(np.array([way(v) + e * wide(v) + amp * np.sin(q * t / 7 + o) * (1 - v * .5), .997 - v * L]))
                tone = gray * tone_ * (.80 + .36 * r.random()); s.line(pts, .0015, .0008, tone, .12, .92, tone * .94)
            for j in range(5): e = r.normal(0, .8); o = r.random() * 6.283; v0 = .3 + .4 * r.random(); v1 = min(1., v0 + .2 + .4 * r.random()); s.line([np.array([way(v0 + (v1 - v0) * t / 9) + e * .010 + .004 * np.sin(t * 1.3 + o), .997 - (v0 + (v1 - v0) * t / 9) * L]) for t in range(10)], .0014, .0007, gray * tone_ * 1.05, .10, .92)
    return s


def cord():
    """Cordgrass, waist high, wrapping round so that a row of it never shows a seam."""
    s = Sheet(53, wrap=True); r = s.r
    for layer in range(4):
        for i in range(62):
            x = r.random(); L = (.98, .90, .74, .52)[layer] * (.70 + .30 * r.random()); lean = r.normal(0, .15); bend = lean + r.normal(0, .22); n = 9; pts = [np.array([x + lean * L * (u := j / n) + bend * L * u * u * u * .55, L * u * (1 - .10 * abs(bend) * u)]) for j in range(n + 1)]; k = r.random(); t = (.60, .80, 1.0, 1.12)[layer] * (1 + r.normal(0, .12))
            foot, tip = np.array([1.05, .82, .75]) * t * .75, (np.array([1.30, 1.12, .72]) if k < .62 else np.array([.82, 1.02, .70]) if k < .84 else np.array([1.42, 1.02, .66])) * t; s.line(pts, .0062 * (.7 + .5 * r.random()), .0012, foot, .35, .62, tip, .22)
            if layer < 2 and r.random() < .20: # seed head
                q, d = pts[-2], pts[-1] - pts[-3]; d = d / np.hypot(*d)
                for m in range(11): u = q + d * (m * .0125 - .02); s.leaf(u[0], min(u[1], .955), np.arctan2(d[0], d[1]) + (.35 if m % 2 else -.35), .022, .006, np.array([1.55, 1.22, .92]) * t, rough=.8, rib=0)
    return s


def weed():
    """What a lawn does along the edges, and a verge everywhere."""
    s = Sheet(67, wrap=True); r = s.r
    for layer in range(3):
        for i in range(95):
            x = r.random(); L = (.80, .62, .42)[layer] * (.35 + .65 * r.random()); lean = r.normal(0, .36); bend = lean * 1.1 + r.normal(0, .3); n = 8; pts = [np.array([x + lean * L * (u := j / n) + bend * L * u * u * .6, L * u * (1 - .28 * abs(bend) * u)]) for j in range(n + 1)]; t = (.66, .9, 1.12)[layer] * (1 + r.normal(0, .14)); dry = r.random() < .22; s.line(pts, .0075 * (.6 + .5 * r.random()), .0012, np.array([.95, .92, .85]) * t * .8, .35, .6, np.array([1.75, 1.25, .85]) * t if dry else np.array([1.08, 1.08, .82]) * t, .24)
        for i in range(5):
            x = r.random(); L = .55 + .35 * r.random(); lean = r.normal(0, .12); pts = [np.array([x + lean * u * L, u * L]) for u in np.linspace(0, 1, 6)]; s.line(pts, .0034, .002, np.array([1.3, 1.12, .8]), .3, .7)
            for m in range(16): u = pts[-1] - (pts[-1] - pts[-2]) * m * .07; s.leaf(u[0], u[1], (.5 if m % 2 else -.5) + lean, .030, .008, np.array([1.8, 1.3, .9]) * (.9 + .3 * r.random()), rough=.85, rib=0)
    for i in range(9): # a broad leaf or two
        x = r.random(); a = r.normal(0, .8); L = .10 + .07 * r.random(); s.leaf(x, .0, a, L, L * .30, green(r, .1, .1, .06), r.normal(0, .3), fold=.5, rough=.5)
    return s


def shrub():
    """Wax myrtle, azalea, camellia, whatever is holding the fence up: narrow leaves in whorls at the ends of the twigs, shinier than an oak's, and daylight between."""
    s = Sheet(71); r = s.r
    for back in (True, False):
        P, up, kids, load = branch(r, 250, step=.036, holes=.36, rim=.42, arms=((-.80, .36), (-.10, .34), (.70, .40)) if back else ((-.55, .34), (.05, .46), (.62, .34))); lay = []; dark = .60 if back else 1.
        for i in range(1, len(P)):
            if load[i] > 14: continue
            d = P[i] - P[up[i]]; a = np.arctan2(d[0], d[1])
            if not kids[i]:
                for q in range(6): lay.append((P[i], a + (q - 2.5) * .62 + r.normal(0, .16), .060 + .026 * r.random(), 1))
            else:
                for side in (-1, 1):
                    if r.random() < .72: lay.append((P[i] - d * r.random() * .5, a + side * (.65 + r.random() * .6), .056 + .026 * r.random(), 0))
        order = list(r.permutation(len(lay))); half = int(len(order) * .42)
        def put(q, a, L, tone, rough): s.leaf(q[0], q[1], a, L, L * (.31 + .09 * r.random()), tone * dark, r.normal(0, .16), fold=.55, rough=rough, tip=2.1, base=1.25, tilt=r.random() ** .8 * 1.0)
        for i in order[:half]: put(*lay[i][:3], green(r, .13, .05, .015) * .74, .46)
        for i in range(1, len(P)): s.line([P[up[i]], P[i]], .0018 * load[up[i]] ** .34, .0018 * load[i] ** .34, BROWN * .85 * dark, .35, .8)
        for i in order[half:]: put(*lay[i][:3], green(r, .13, .05, .015) * (1.18 if lay[i][3] else .98), .30)
    return s


def paddle():
    """A banana leaf, torn along its veins by the same August as all the others. Drawn as wide as it is long."""
    s = Sheet(83); r = s.r; Y, X = np.meshgrid(1 - (np.arange(S) + .5) / S, (np.arange(S) + .5) / S, indexing='ij'); X, Y = X.astype('f4'), Y.astype('f4')
    half = .47 * np.power(np.clip(np.sin(np.pi * np.clip(Y, 0, 1) ** .72), 0, 1), .55) + 1e-4; v = (X - .5) / half; on = np.abs(v) < 1; col = np.ones((S, S, 3), 'f4'); h = np.zeros((S, S), 'f4'); rough = np.full((S, S), .42, 'f4')
    for side in (-1, 1):
        m = v * side > 0; w = np.abs(v); t = Y - .13 * w ** 1.3; cuts = np.sort(r.random(15)) * .92 + .04; deep = .05 + .75 * r.random(15) ** 1.4; wide = .0025 + .010 * r.random(15); strip = np.searchsorted(cuts, t)
        tone = r.normal(1, .09, 16); lift = r.normal(0, .5, 16); f = np.zeros((S, S), 'f4'); edge = np.zeros((S, S), 'f4')
        for c, d, g in zip(cuts, deep, wide): dist = np.abs(t - c); open_ = g * np.clip((w - d) / (1 - d), 0, 1) ** .7; f = np.maximum(f, (dist < open_).astype('f4')); edge = np.maximum(edge, np.exp(-np.maximum(dist - open_, 0) / .004) * (w > d))
        on = on & ~(m & (f > 0)); a, b = tone[strip], lift[strip]; at = np.concatenate([[0], cuts, [1]]); mid = (at[strip] + at[strip + 1]) / 2; tilt = (t - mid) / np.maximum(at[strip + 1] - at[strip], .02)
        vein = np.sin(t * 430 + np.sin(t * 31) * 2); c_ = (a * (1 + .035 * vein) * (1 + .16 * tilt * b))[..., None] * np.stack([1 + .30 * edge + .55 * (w > .965), 1 + .02 * edge, 1 - .20 * edge], -1); col = np.where(m[..., None], c_, col); h = np.where(m, .45 + .035 * vein + .22 * tilt * b - .10 * w, h)
    rib = np.exp(-((X - .5) / (.013 * (1.15 - Y))) ** 2); col = col * (1 - rib[..., None]) + np.array([1.9, 1.55, 1.25], 'f4') * rib[..., None]; h = h + .5 * rib; stalk = (np.abs(X - .5) < .016 * (1.1 - Y)) & (Y < .99); on = on | stalk
    s.a[:] = on; s.c[:] = col; s.h[:] = h; s.g[:] = rough + .1 * rib; return s


def bloom():
    """Flowers, white, so that a paint can make azaleas, crape myrtles or oleanders of them. Nothing but flowers."""
    s = Sheet(89); r = s.r; at = []
    for n_ in range(4000):
        a, u = r.random() * 6.283, np.sqrt(r.random()) * (.40 + .07 * np.sin(r.random() * 6.28)); p = np.array([.5 + np.cos(a) * u, .5 + np.sin(a) * u])
        if all(np.hypot(*(p - q)) > (.040 if n_ % 3 else .11) for q in at): at.append(p)
        if len(at) > 58: break
    for n, p in enumerate(at):
        L = .030 + .013 * r.random(); turn = r.random() * 6.283; look = r.random() * .7; t = np.array([1., 1 + r.normal(0, .03), 1 + r.normal(0, .03)]) * (.92 + .16 * r.random())
        for i in range(5): a = turn + i * 1.2566 + r.normal(0, .08); s.leaf(p[0], p[1], a, L * (1 - .3 * look * (i % 2)), L * .86, t * (.93 + .12 * r.random()), 0, fold=-.2, tip=5., base=1.0, rough=.7, rib=-.05)
        for i in range(4): a = turn + r.random() * 6.283; q = p + np.array([np.sin(a), np.cos(a)]) * L * .34; s.line([p, q], .0012, .0018, np.array([1.05, .95, .55]), .4, .7)
    return s


def fern():
    """Resurrection fern, sword fern: one stem and a ladder of leaves."""
    s = Sheet(83); r = s.r; fronds = []
    for i, a in enumerate([-1.05, 1.0, -.72, .75, -.42, .38, -.12, .12, .0]):
        L = (.95 - .28 * abs(a)) * (.9 + .1 * r.random()); p = np.array([.5 + .02 * a, .01]); b = a * .55; pts = [p]
        for _ in range(16): b += a * .055 + r.normal(0, .015); p = p + np.array([np.sin(b), np.cos(b)]) * L / 16; pts.append(p)
        t = .70 + .055 * i; pts = np.array(pts); tone = green(r, .06, .06, .02) * t
        for j in np.linspace(1.6, 15.6, 30):
            k = int(j); q = pts[k] + (pts[min(k + 1, 16)] - pts[k]) * (j - k); d = pts[min(k + 1, 16)] - pts[k - 1]; c = np.arctan2(d[0], d[1]); w = np.sin(np.pi * min(1, (j / 16) ** .75 * .97 + .03)) ** .7 * .105
            for side in (-1, 1): s.leaf(q[0], q[1], c + side * 1.22, w * (1 + r.normal(0, .06)), .024, tone * (1 + r.normal(0, .07)), side * -.12, fold=.4, rough=.5, rib=.12)
        s.line(pts, .0042, .0015, np.array([1.5, 1.05, .8]) * t, .5, .7)
    return s


# How deep each is, in meters, when the whole picture is a meter wide.
DEEP = dict(oak=.022, needle=.020, fan=.030, moss=.018, cord=.020, weed=.018, shrub=.026, fern=.014, paddle=.020, bloom=.016, bough=.110, plume=.100)
ALL = dict(oak=oak, needle=needle, fan=fan, moss=moss, cord=cord, weed=weed, shrub=shrub, fern=fern, paddle=paddle, bloom=bloom, bough=bough, plume=plume)

if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:] or list(ALL); os.makedirs(out, exist_ok=True); info = {}
    for n in names:
        # Once to see how much room it takes, once to draw it.
        Sheet.fits = None; b = ALL[n](); Sheet.fits = (1., 1., 0., 0.)
        if n in ('oak', 'needle', 'shrub', 'fern', 'bough', 'plume'): x0, y0, x1, y1 = b.box; kx, ky = .965 / (x1 - x0), .965 / (y1 - min(y0, 0)); kx, ky = min(kx, ky * 1.3), min(ky, kx * 1.3); Sheet.fits = (kx, ky, .5 - kx * (x0 + x1) / 2, .012 - ky * min(y0, 0))
        info[n] = ALL[n]().save(os.path.join(out, n + '.webp')); print(n, info[n], flush=True)
    book = os.path.join(out, 'matter.json')
    if os.path.exists(book):
        b = json.load(open(book)); first = sum(k not in ALL for k in b)
        for i, n in enumerate(ALL):
            if n in info: v = info[n]; b[n] = dict(at=first + i, tile=[1., 1.], relief=DEEP[n], rough=v['rough'], mean=v['mean'], cover=v['cover'], bytes=v['bytes'])
        json.dump(dict(sorted(b.items(), key=lambda e: e[1]['at'])), open(book, 'w'), indent=0)
