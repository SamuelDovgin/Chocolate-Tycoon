"""Cuts the pips out of the two pose sheets and packs them into dist/village/pips.webp.

    python3 tools/pips.py

docs/pips-plain.webp and docs/pips-chocolate.webp show the same 25 poses, without and with chocolate, on paper. This
enlarges them three times with crisp lines, cuts each pose out along its ink outline, takes the pipe out of pose 9 and
the tuft off the heads that carry a chocolate, and stands every pose on the same spot of its cell. The ground shadow,
motion lines, pipe and chocolate are left out: dist/village/pips.js draws those, in the colour of the mix. Needs
numpy, scipy and Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ni

ROOT = Path(__file__).resolve().parent.parent
K = 3                                                      # pixels of the new sheet to one of the old
XS, YS = [42, 294, 546, 798, 1050], [104, 229, 354, 479, 604]   # the lines between the poses on the old sheets
INSET = 3                                                  # leaves those lines out
WIDE, TALL = 252 - 2 * INSET, 125 - 2 * INSET
AXIS, GROUND = WIDE / 2 - .5, [109, 111, 111, 111, 111]    # where the pips stand inside a cell of the old sheets
CELL = (140, 113)                                          # a cell of the new sheet, in old pixels: 70 to each side, 111 above the ground
COLUMNS = 7
MIDDLE = WIDE * K // 2
# Where the tuft leaves the head, in pixels of the new sheet from the middle.
TUFT = {16: (-21, 26), 17: (-21, 35), 18: (-17, 39), 19: (-18, 39), 20: (-18, 38), 21: (-19, 38), 22: (-19, 37), 23: (-19, 38), 24: (-18, 39)}
# The poses in the order of the new sheet. 5 and 6 are 4 with chocolate in it. 'b' is without the tuft.
POSES = ['0', '1', '2', '3', '4', '7', '8', '9', '10', '11', '12', '13', '14', '15', '23',
         '18', '19', '20', '16b', '17b', '18b', '19b', '20b', '21b', '22b', '23b', '24b']
LUM = np.array([.299, .587, .114])


def ball(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + .5


def enlarge(path):
    """Three times as large. Every pixel is then read from a little further off the nearest edge, which pulls the soft
    lines together without the bright rims that ordinary sharpening leaves."""
    im = Image.open(path).convert('RGB')
    a = np.asarray(im.resize((im.width * K, im.height * K), Image.LANCZOS)).astype(float)
    lum = ni.gaussian_filter(a @ LUM, .7)
    edge = ni.gaussian_filter(np.minimum(np.hypot(ni.sobel(lum, 1), ni.sobel(lum, 0)) / 8, 40), 1.5)
    dx, dy = (np.clip(-ni.sobel(edge, axis) / 8 * 1.9, -1.8, 1.8) for axis in (1, 0))
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]].astype(float)
    return np.stack([ni.map_coordinates(a[..., c], [yy + dy, xx + dx], order=1, mode='nearest') for c in range(3)], -1)


def calm(a, reach=4, spread=11.):
    """Evens out the grain of the paint, but not across a line: a bilateral filter."""
    total, weight = np.zeros_like(a), np.zeros(a.shape[:2])
    for dy in range(-reach, reach + 1):
        for dx in range(-reach, reach + 1):
            if dx * dx + dy * dy > reach * reach: continue
            b = np.roll(np.roll(a, dy, 0), dx, 1)
            w = np.exp(-((a - b) ** 2).sum(-1) / (2 * spread ** 2) - (dx * dx + dy * dy) / (2 * (reach / 1.6) ** 2))
            total += b * w[..., None]; weight += w
    return total / weight[..., None]


def window(sheet, i):
    r, c = divmod(i, 5)
    y, x = (YS[r] + INSET) * K, (XS[c] + INSET) * K
    return sheet[y:y + TALL * K, x:x + WIDE * K]


def cut(c):
    """The figure inside its ink outline as RGBA, with a clean soft edge. Loose marks around it are left out."""
    lum = c @ LUM
    lab, n = ni.label(lum >= 150)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    lab, n = ni.label(~np.isin(lab, border[border > 0]))
    body = ni.binary_fill_holes(lab == 1 + int(np.argmax(ni.sum(lab > 0, lab, range(1, n + 1)))))
    # the paper just beyond the edge, and the ink nearest to each pixel, say how much of a pixel is which
    away = ni.distance_transform_edt(ni.binary_dilation(body, ball(7)), return_distances=False, return_indices=True)
    paper = c[away[0], away[1]]
    rim = body & ~ni.binary_erosion(body, ball(6))
    low = np.where(rim, lum, 999.)
    core = rim & (low <= ni.minimum_filter(low, size=7) + 6)
    near = ni.distance_transform_edt(~core, return_distances=False, return_indices=True)
    ink = c[near[0], near[1]]
    axis = paper - ink
    share = np.clip(((paper - c) * axis).sum(-1) / np.maximum((axis ** 2).sum(-1), 1), 0, 1)
    share = np.where(ni.binary_erosion(body, ball(3)), 1, np.where(ni.binary_dilation(body, ball(3)), share, 0))
    alpha = np.clip((share - .06) / .88, 0, 1)
    return np.dstack([np.where((alpha > .995)[..., None], c, ink), alpha * 255])


def bald(p, left, right, below=9):
    """Draws the line of the head straight on over the tuft, which stands between two columns. The strip along the line
    is taken from both sides and blended from one to the other, at the same depth under it."""
    left, right = MIDDLE + left - 7, MIDDLE + right + 7
    top = np.argmax(p[..., 3] > 128, axis=0).astype(float)
    cols = np.r_[left - 45:left + 1, right:right + 46]
    line = np.polynomial.Polynomial.fit(cols, top[cols], 4)
    ys, deep, out = np.arange(p.shape[0]), below * K, p.copy()
    column = lambda x, y: np.stack([np.interp(y, ys, p[:, x, k]) for k in range(4)], -1)
    side = lambda xs, depth: np.mean([column(x, top[x] + depth) for x in xs], 0)      # several, or the grain makes streaks
    for x in range(left + 1, right):
        t = (x - left) / (right - left)
        y = line(x) + (top[left] - line(left)) * (1 - t) + (top[right] - line(right)) * t
        rows = np.arange(0, int(y + deep)); depth = rows - y
        new = side(range(left - 6, left + 1), depth) * (1 - t) + side(range(right, right + 7), depth) * t
        keep = np.where(depth < deep - 10, 1, np.clip((deep - depth) / 10, 0, 1))[:, None]
        out[rows, x] = new * keep + out[rows, x] * (1 - keep)
    return out


def tufted(p, other, left, right, dy):
    """Pose 9 has the pipe in front of its forehead. The forehead is drawn anew, and the tuft comes from another pose."""
    bare = bald(other, left, right)
    tuft = ni.binary_dilation(ni.binary_opening(np.abs(other - bare).max(-1) > 24, ball(1)), ball(4))
    lab, n = ni.label(tuft)
    tuft = ni.binary_fill_holes(lab == 1 + int(np.argmax(ni.sum(tuft, lab, range(1, n + 1)))))
    t = np.roll(ni.gaussian_filter(tuft.astype(float), .8), dy, 0)[..., None]
    head = bald(p, -27, 29, below=34)
    return head * (1 - t) + np.roll(other, dy, 0) * t


def main():
    sheet = calm(enlarge(ROOT / 'docs/pips-plain.webp'))
    figure = {i: cut(window(sheet, i)) for i in range(25) if i not in (5, 6)}
    figure[9] = tufted(figure[9], figure[3], -17, 38, 5)
    w, h = CELL[0] * K, CELL[1] * K
    out = np.zeros((h * -(-len(POSES) // COLUMNS), w * COLUMNS, 4))
    for n, name in enumerate(POSES):
        i = int(name.rstrip('b'))
        p = bald(figure[i], *TUFT[i]) if name.endswith('b') else figure[i]
        ground, axis = GROUND[i // 5], AXIS
        if i == 13: ground = 98                            # the hop: the game does the jumping
        if i == 4: ground, axis = 110, AXIS + 1            # this is how it lies on poses 5 and 6
        x, y = round((axis - CELL[0] / 2) * K), round((ground - 111) * K)
        cell = np.zeros((h, w, 4))
        ya, yb, xa, xb = max(0, -y), min(h, p.shape[0] - y), max(0, -x), min(w, p.shape[1] - x)
        cell[ya:yb, xa:xb] = p[y + ya:y + yb, x + xa:x + xb]
        r, c = divmod(n, COLUMNS)
        out[r * h:r * h + h, c * w:c * w + w] = cell
        ys, xs = np.where(cell[..., 3] > 128)
        print(f'{name:>4}  x {xs.min() / K - 70:6.1f} {xs.max() / K - 70:6.1f}   y {ys.min() / K - 111:6.1f} {ys.max() / K - 111:6.1f}')
    im = Image.fromarray(np.clip(out + .5, 0, 255).astype('uint8'))
    im.save(ROOT / 'dist/village/pips.webp', quality=88, alpha_quality=92, method=6)
    print(im.size, (ROOT / 'dist/village/pips.webp').stat().st_size)


if __name__ == '__main__': main()
