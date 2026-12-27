"""Puts the pictures of the far trees on one sheet.

    python3 -I tools/matter/woods.py <raw folder> <out.webp> [cell]

The raw pictures (tools/matter/woods.mjs) are 1024 a side with the first row at
the bottom. A cell is 256 a side: its colors are the mean of whatever is there,
and run on past the edge of the tree, so that a small picture of it never picks
up what stands behind. The sheet has the colors at the top left and how much of
each spot is covered at the top right. Under them, half as large: from which way
most of its light gets in (across, up, toward the viewer), and how much of the
sky that is.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

RAW, COLS, ROWS = 1024, 5, 5


def mean(a, n):
    h, w = a.shape[:2]
    return a.reshape(h // n, n, w // n, n, -1).mean(axis=(1, 3))


def spread(value, weight):
    """Fill what is empty from its neighbors, coarse to fine."""
    if value.shape[0] == 1:
        return value / np.maximum(weight, 1e-6)
    v, w = mean(value * 1.0, 2), mean(weight * 1.0, 2)
    up = spread(v, w).repeat(2, 0).repeat(2, 1)
    here = np.minimum(1, weight * 4)
    return np.where(weight > 1e-6, value / np.maximum(weight, 1e-6), up) * here + up * (1 - here)


def relief(sky, c):
    """What is darker than the leaves around it lies deeper. The lower half of the sheet is too coarse to say so, and a crown without it is a green cloud."""
    m = 32; w = mean(c, m); around = (mean(sky * c, m) + .02) / (w + .04)
    for ax in (0, 1): around = (np.roll(around, 1, ax) + around * 2 + np.roll(around, -1, ax)) / 4
    around = around.repeat(m, 0).repeat(m, 1); return np.clip((sky + .05) / (around + .05), .22, 2.1) ** .34


def main():
    raw, out, cell = Path(sys.argv[1]), sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 256
    n, k = RAW // cell, cell // 2
    color = np.zeros((ROWS * cell, COLS * cell, 3)); cover = np.zeros((ROWS * cell, COLS * cell, 1))
    low = np.zeros((4, ROWS * k, COLS * k, 1))
    for i in range(COLS * ROWS):
        body, light = (np.fromfile(raw / f'{i}.{w}.rgba', np.uint8).reshape(RAW, RAW, 4)[::-1].astype(float) / 255 for w in ('body', 'open'))
        c = body[..., 3:]; y, x = i // COLS, i % COLS; body[..., :3] = np.clip(body[..., :3] * relief(light[..., 3:], c), 0, 1)
        weight = mean(c, n); rgb = spread(mean(body[..., :3] * c, n), weight)
        color[y * cell:(y + 1) * cell, x * cell:(x + 1) * cell] = rgb; cover[y * cell:(y + 1) * cell, x * cell:(x + 1) * cell] = weight
        w2 = mean(c, n * 2); o = spread(mean(light * c, n * 2), w2)
        for j in range(4):
            low[j, y * k:(y + 1) * k, x * k:(x + 1) * k] = o[..., j:j + 1]
        print(i, f'covers {weight.mean():.2f}, color {np.round((rgb * weight).sum((0, 1)) / weight.sum() * 255).astype(int)}, open {(o * w2).sum((0, 1)) / w2.sum()}')
    gray = lambda a: a.repeat(3, 2)
    top = np.concatenate([color, gray(cover)], 1); low = np.concatenate([gray(q) for q in low], 1)
    Image.fromarray(np.clip(np.concatenate([top, low], 0) * 255 + .5, 0, 255).astype(np.uint8)).save(out, quality=84, method=6)
    print(out, Path(out).stat().st_size // 1024, 'KB')


main()
