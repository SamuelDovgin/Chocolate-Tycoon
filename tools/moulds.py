"""Sculpts the six dearest moulds of Copper Kettle and packs them into dist/village/moulds.webp.

    python3 tools/moulds.py

Each mould is a relief made of simple shapes, lit from the upper left and coloured like the painted ones in
bonbons.webp. It prints the frames for dist/village/sprites.js. The tracing outlines in dist/art.js were taken
from these shapes, so trace them again if you change one. Needs numpy, scipy and Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

N = 1280                      # working size in pixels; the drawing box is 100 by 100 units with a margin
M = 0.085                     # margin on each side
K = N * (1 - 2 * M) / 100     # pixels in one unit
def px(p): return [(N * M + x * K, N * M + y * K) for x, y in p]

# ---- outlines ----------------------------------------------------------------
def poly(points):
    im = Image.new('L', (N, N)); ImageDraw.Draw(im).polygon(px(points), fill=255); return np.asarray(im) > 127
def ellipse(x, y, rx, ry=None, turn=0):
    a = np.linspace(0, 2 * np.pi, 220, endpoint=False); ry = rx if ry is None else ry; c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    return poly([(x + rx * np.cos(t) * c - ry * np.sin(t) * s, y + rx * np.cos(t) * s + ry * np.sin(t) * c) for t in a])
def smooth(points, closed=True, n=16):
    """A soft curve through the points (Catmull-Rom). A point with a third value of 0 is a corner."""
    P = [p if len(p) == 3 else (*p, 1) for p in points]; out = []; k = len(P)
    for i in range(k if closed else k - 1):
        p0, p1, p2, p3 = (P[(i + j) % k] if closed else P[min(k - 1, max(0, i + j))] for j in (-1, 0, 1, 2))
        t1 = ((p2[0] - p0[0]) / 2 * p1[2], (p2[1] - p0[1]) / 2 * p1[2]); t2 = ((p3[0] - p1[0]) / 2 * p2[2], (p3[1] - p1[1]) / 2 * p2[2])
        for u in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = 2*u**3 - 3*u**2 + 1, u**3 - 2*u**2 + u, -2*u**3 + 3*u**2, u**3 - u**2
            out.append((a*p1[0] + b*t1[0] + c*p2[0] + d*t2[0], a*p1[1] + b*t1[1] + c*p2[1] + d*t2[1]))
    if not closed: out.append(P[-1][:2])
    return out
def blob(points): return poly(smooth(points))
def rounded(x0, y0, x1, y1, r):
    c = [(x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)]
    return poly([(x + r * np.cos(np.radians(a + t)), y + r * np.sin(np.radians(a + t))) for x, y, a in c for t in range(0, 91, 9)])
def stroke(points, w, taper=None):
    """A thick line along a curve; taper gives the width at its end."""
    pts = np.array(points, float); m = np.zeros((N, N), bool); im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; q = np.linspace(0, seg[-1], max(2, int(seg[-1] * 5)))
    xs, ys = np.interp(q, seg, pts[:, 0]), np.interp(q, seg, pts[:, 1])
    for i, (x, y) in enumerate(px(list(zip(xs, ys)))):
        r = K / 2 * (w + ((taper if taper is not None else w) - w) * i / (len(q) - 1)); d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(im) > 127
def flip(mask): return mask[:, ::-1]

# ---- relief ------------------------------------------------------------------
class Relief:
    def __init__(self): self.z = np.zeros((N, N)); self.shape = np.zeros((N, N), bool)
    def add(self, mask, radius, height, base=0.0, on_top=True):
        """Lays a pillow with rounded edges on the piece. radius and height are in drawing units."""
        x = np.clip(edt(mask) / (radius * K), 0, 1); h = (base + height * np.sqrt(1 - (1 - x) ** 2)) * K
        self.z = np.where(mask, h if on_top else np.maximum(h, self.z), self.z); self.shape |= mask; return self
    def raise_(self, mask, radius, height):
        x = np.clip(edt(mask) / (radius * K), 0, 1); self.z = self.z + height * K * np.sqrt(1 - (1 - x) ** 2) * mask; return self
    def carve(self, mask, radius, depth): return self.raise_(mask, radius, -depth)
    def groove(self, points, width, depth):
        im = Image.new('L', (N, N), 255); ImageDraw.Draw(im).line(px(points), fill=0, width=2); d = edt(np.asarray(im) > 127) / (width * K / 2)
        self.z = self.z - depth * K * np.exp(-d ** 2 * 1.6) * self.shape; return self

RAMP = np.array([(40,63,9,0),(56,77,20,1),(72,96,30,2),(88,111,38,5),(104,130,49,11),(120,150,62,20),(136,164,72,29),(152,181,89,47),(168,195,107,67),(184,208,132,97),(200,221,155,124),(216,235,177,149),(232,247,207,183),(250,255,247,238)], float)
def colour(lum): return np.stack([np.interp(lum, RAMP[:, 0], RAMP[:, i]) for i in (1, 2, 3)], -1)
unit = lambda v: np.array(v, float) / np.linalg.norm(v)

rng = np.random.default_rng(7)
_n = blur(rng.standard_normal((N, N)), 34); BREAK = np.clip(.78 + .62 * _n / _n.std(), .12, 1.25)      # highlights come and go, as a brush leaves them
_g = blur(rng.standard_normal((N, N)), 5); GRAIN = _g / _g.std()
def normals(z, lift):
    gy, gx = np.gradient(z); n = np.stack([-gx, -gy, np.full_like(z, lift)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def light(r, soft=3.4):
    z = blur(r.z, soft); n = normals(z, .95); wide = normals(blur(r.z, 20), .8)
    L, half, back = unit((-.46, -.62, .66)), unit((-.36, -.50, .79)), unit((.52, .62, .60))
    dif = n @ L; lum = 134 + 70 * np.clip(dif - L[2], -1, 0) + 24 * np.clip(dif - L[2], 0, 1) + 34 * np.clip(wide @ L - L[2], -.7, .4)
    lum -= 1.05 * np.clip(blur(z, 13) - z, 0, 40)                                   # corners where parts meet
    lum += 30 * np.clip(n @ back, 0, 1) ** 20                                       # light coming back off the table
    glow = np.clip(n @ half, 0, 1) ** 9; lum += 22 * np.clip(glow - .35, 0, 1)
    s = blur(np.clip(n @ half, 0, 1) ** 15, 2.4) * BREAK
    lum = lum + (252 - lum) * np.clip((s - .40) * 2.3, 0, 1) ** 1.05                # wet white streaks
    return np.clip(lum + 1.1 * GRAIN, 44, 252)

def bake(r, size=360, line=3.1, edge=2.9):
    lum = light(r); near = edt(r.shape); lum = np.where(r.shape, lum - 26 * np.exp(-near / (0.9 * K)), lum)
    out = edt(~r.shape); rgb = colour(lum); rim = out <= line * K; far = out <= (line + edge) * K
    img = np.zeros((N, N, 4)); img[far] = (253, 242, 218, 255); img[rim] = (92, 29, 3, 255); img[r.shape] = np.c_[rgb[r.shape], np.full(r.shape.sum(), 255)]
    a = img[..., 3:] / 255; pre = np.concatenate([img[..., :3] * a, img[..., 3:]], -1).astype(np.float32)
    small = np.stack([np.asarray(Image.fromarray(pre[..., i]).resize((size, size), Image.LANCZOS)) for i in range(4)], -1); al = np.clip(small[..., 3:], 0, 255)
    return Image.fromarray(np.concatenate([np.clip(small[..., :3] / np.maximum(al / 255, 1e-3), 0, 255), al], -1).round().astype(np.uint8), 'RGBA')

# ---- the six moulds ------------------------------------------------------------

def anchor():
    r = Relief()
    arms = smooth([(13, 58), (17, 74), (31, 87), (50, 92), (69, 87), (83, 74), (87, 58)], closed=False)
    r.add(stroke(arms[:len(arms)//2 + 1], 6.5, 14), 6, 6); r.add(stroke(arms[len(arms)//2:], 14, 6.5), 6, 6, on_top=False)
    for f in (lambda m: m, flip): r.add(f(poly([(1.5, 65), (13.5, 44), (29, 61), (17, 64)])), 5, 6.5, on_top=False)
    r.add(poly([(43, 84), (57, 84), (50, 99.5)]), 5, 6, on_top=False)
    r.add(rounded(44, 24, 56, 90, 3), 6, 7.2)
    r.add(rounded(24, 29.5, 76, 40, 5), 5.2, 7.2, 1.6); r.add(ellipse(24.5, 34.7, 7.4), 7, 8, 1.4); r.add(ellipse(75.5, 34.7, 7.4), 7, 8, 1.4)
    ring = ellipse(50, 13.5, 13) & ~ellipse(50, 13.5, 5.6); r.add(ring, 3.7, 6, 1.2)
    return r

def butterfly():
    r = Relief(); W = lambda pts, *a, **k: [r.add(f(blob(pts)), *a, **k) for f in (lambda m: m, flip)]
    low = [(50, 54), (64, 53), (80, 59), (87, 71), (82, 85), (70, 93, 1), (60, 85), (53, 72)]; W(low, 6, 5.2)
    up = [(50, 45), (60, 27), (75, 13), (91, 8), (99, 17), (97, 34), (88, 50), (72, 57), (54, 57)]; W(up, 6, 5.6, 1.4)
    for pts in ([(60, 45), (68, 30), (80, 21), (90, 19), (91, 30), (84, 42), (72, 49)], [(60, 60), (69, 60), (78, 66), (79, 76), (71, 83), (63, 74)]):
        for f in (lambda m: m, flip): r.raise_(f(blob(pts)), 3.4, 3.2)
    for x, y, q in ((93, 41, 2.6), (87.5, 48.5, 2.2)):
        for f in (lambda m: m, flip): r.raise_(f(ellipse(x, y, q)), 2, 1.6)
    feel = smooth([(51, 22), (55, 11), (64, 4)], closed=False)
    for f in (lambda m: m, flip): r.add(f(stroke(feel, 3.8)), 1.9, 3.6, on_top=False); r.add(f(ellipse(65, 4, 3.6)), 3.4, 4.6, on_top=False)
    r.add(blob([(50, 27), (55.5, 35), (56, 52), (53.5, 72), (50, 83), (46.5, 72), (44, 52), (44.5, 35)]), 5.4, 8.5, 1.6); r.add(ellipse(50, 24, 7.2), 6.6, 8, 2.4)
    for y in (46, 54, 62, 70): r.groove([(43, y - 1), (50, y + 1), (57, y - 1)], 2.2, 1.5)
    return r

def teapot():
    r = Relief()
    handle = smooth([(27, 41), (12, 36), (3.5, 48), (7, 64), (23, 74)], closed=False); r.add(stroke(handle, 8.6), 4.3, 6)
    r.add(blob([(68, 72), (80, 62), (84, 45), (88, 35, .3), (99, 33, .3), (97, 47), (90, 66), (73, 84)]), 5.5, 6.4)
    r.add(blob([(33, 87), (50, 85), (67, 87), (69, 93), (62, 97.5), (38, 97.5), (31, 93)]), 4.4, 6)
    r.add(blob([(50, 35), (70, 39), (81, 55), (79, 74), (66, 89), (50, 91), (34, 89), (21, 74), (19, 55), (30, 39)]), 13, 11, 1)
    r.add(blob([(28, 39, .5), (34, 28), (50, 23), (66, 28), (72, 39, .5), (50, 44)]), 9, 7.5, 6); r.add(ellipse(50, 17.5, 7), 6.4, 8, 6)
    heart = smooth([(50, 57, .2), (56, 50), (64, 52), (65, 61), (58, 70), (50, 78, .2), (42, 70), (35, 61), (36, 52), (44, 50)]); r.raise_(poly(heart), 4, 3.6)
    return r

def balloon():
    r = Relief(); cx = 50
    env = [(50, 1.5), (68, 5), (81, 17), (85, 33), (79, 50), (66, 65), (58, 75, .4), (42, 75, .4), (34, 65), (21, 50), (15, 33), (19, 17), (32, 5)]; whole = blob(env)
    r.add(stroke([(43, 74), (44.5, 88)], 2.6), 1.3, 3); r.add(stroke([(57, 74), (55.5, 88)], 2.6), 1.3, 3)
    r.add(whole, 15, 8)
    yy, xx = np.mgrid[0:N, 0:N]; X = (xx - N * M) / K - cx; row = whole.sum(1) / K / 2; row = np.maximum(blur(row, 6), .01)[:, None]; u = X / row
    cuts = (-1.02, -.70, -.26, .26, .70, 1.02)
    for a, b in zip(cuts, cuts[1:]): r.raise_(whole & (u > a) & (u < b), 5, 4.4)
    band = whole & (np.abs((yy - N * M) / K - (41 + 3.6 * (1 - np.clip(u, -1, 1) ** 2))) < 5.2); r.raise_(band, 2.4, 2.6)
    for q in (-.82, -.48, 0, .48, .82):
        w = float(row[int(N * M + 44 * K), 0]); r.raise_(ellipse(cx + q * w, 41 + 3.6 * (1 - q * q), 2.6 - abs(q)), 2, 2)
    r.add(rounded(40, 73, 60, 80, 2.4), 2.6, 5, 4)
    r.add(blob([(39.5, 87, .2), (60.5, 87, .2), (58.5, 98), (50, 99.5), (41.5, 98)]), 3.6, 6); r.add(rounded(37.5, 85, 62.5, 90, 2.3), 2.3, 4, 3)
    return r

def ship():
    r = Relief(); mast = lambda x, y0, y1, w=3.4: r.add(rounded(x - w / 2, y0, x + w / 2, y1, 1.4), 1.7, 3.4)
    mast(27, 20, 68); mast(51, 5, 68); mast(76, 24, 66); r.add(stroke([(12, 66), (1.5, 55)], 4, 2.8), 1.8, 3.4)
    r.add(blob([(51, 3, .2), (61, 3), (70, 7), (61, 10.5), (51, 11, .2)]), 2, 3.4)
    def sail(x0, x1, y0, y1, sag=4, h=6): r.add(poly(smooth([(x0 + 2, y0, .1), ((x0 + x1) / 2, y0 + 1.4), (x1 - 2, y0, .1), (x1 + 1.5, (y0 + y1) / 2), (x1, y1, .1), ((x0 + x1) / 2, y1 - sag), (x0, y1, .1), (x0 - 1.5, (y0 + y1) / 2)])), 7, h, 1)
    sail(15, 38, 42, 64); sail(18, 35.5, 24, 40, 3.4); sail(37, 66, 36, 63, 5, 7); sail(41, 62, 14, 34, 4, 6.4)
    r.add(poly(smooth([(77.5, 26, .1), (86, 40), (95, 57, .1), (86, 55), (77.5, 58, .1)])), 5, 5.4, .6)
    hull = smooth([(6, 66, .1), (26, 71), (50, 71.5), (72, 68), (82, 62, .3), (97, 60, .1), (93, 74), (86, 89), (70, 93), (30, 93), (17, 86)]); r.add(poly(hull), 7, 7.6, 1.4)
    r.groove(smooth([(10, 73.5), (26, 77.5), (50, 78), (74, 75), (95, 68)], closed=False), 2.4, 1.7)
    for x, y in ((28, 84), (42, 85.4), (56, 85.2), (70, 83.4)): r.carve(ellipse(x, y, 2.9), 1.8, 2.8)
    wave = [(2, 99, 0)] + [(2 + i * 8, 90 if i % 2 else 95.5) for i in range(0, 13)] + [(98, 99, 0)]; r.add(poly(smooth(wave)), 3.4, 5.4, 3)
    return r

def tortoise():
    r = Relief()
    r.add(blob([(88, 66), (97, 70), (99.5, 78), (88, 77)]), 4, 4.6)
    for x in (36, 74):
        r.add(blob([(x - 7.5, 66), (x + 8, 66), (x + 8.5, 84), (x + 6, 92), (x - 9, 92), (x - 10, 85)]), 5.5, 7)
        for q in (-4.4, .6): r.groove([(x + q, 87.5), (x + q, 93)], 1.7, 1.3)
    r.add(blob([(38, 73), (27, 71), (17, 63), (14, 50), (28, 44), (42, 56)]), 6, 6.6)
    r.add(blob([(57, 15), (75, 21), (88, 38), (93.5, 60), (91, 70), (57, 74), (30, 71), (25, 60), (31, 37), (42, 21)]), 14, 11, 1.4)
    hexes = [[(50, 25), (67, 25), (74.5, 38.5), (67, 52), (50, 52), (42.5, 38.5)], [(72, 26.5), (81, 34), (87.5, 47), (86, 53), (72.5, 53), (79.5, 39)], [(45, 27), (37.5, 39), (44.5, 53), (32.5, 53), (32.5, 45), (37, 34)]]
    for h in hexes: r.raise_(poly(smooth([(*p, .25) for p in h])), 3.8, 3.8)
    r.add(poly(smooth([(22, 62, .6), (28, 57), (57, 61), (88, 57), (96.5, 62), (94.5, 70.5), (57, 77), (25, 71)])), 4.6, 5, 7.4)
    for x in (35, 46.5, 58, 69.5, 81): r.groove([(x, 60), (x - .5, 76)], 2, 1.5)
    r.add(ellipse(17.5, 13.5, 8), 7.2, 7.6, 1)                                               # her bun
    r.add(blob([(18, 23), (30, 27), (36, 40), (31, 54), (18, 59.5), (5.5, 55), (.8, 43), (6, 29)]), 11, 9, 2.2)
    r.add(blob([(2.5, 34), (4.5, 24.5), (13, 18.5), (24, 19), (33.5, 26), (37.5, 38), (33, 45), (30, 35.5), (22, 28.5), (12, 28.5)]), 4.4, 5.4, 8.4)
    for a, b, c in (((9, 21.5), (15, 24), (20, 28)), ((20, 19.5), (27, 25), (31, 34))): r.groove(smooth([a, b, c], closed=False), 1.5, 1.1)
    for x, w in ((8.6, 6), (22.6, 6.8)):                                                       # her glasses, and the eyes behind them
        r.raise_(ellipse(x, 41, w, w + .3) & ~ellipse(x, 41, w - 1.7, w - 1.4), .85, 1.9); r.carve(ellipse(x + .3, 41.4, 2.5, 3.1), 1.7, 4.4); r.raise_(ellipse(x - .5, 40.2, .9), .8, 2.6)
    r.groove(smooth([(9, 50), (15.5, 54), (22.5, 50)], closed=False), 2, 2.1)
    return r

# ---- the sheet ----------------------------------------------------------------

MOULDS = [anchor, butterfly, teapot, balloon, ship, tortoise]

def sheet(gap=14, edge=8, per_row=3):
    place, frames, x, y, tall, width, height = [], {}, edge, edge, 0, 0, 0
    for i, mould in enumerate(MOULDS):
        art = bake(mould()); art = art.crop(art.getbbox()); w, h = art.size
        if i and i % per_row == 0: x, y, tall = edge, y + tall + gap, 0
        frames[mould.__name__] = [x, y, x + w, y + h]; place.append((art, (x, y)))
        x += w + gap; tall = max(tall, h); width, height = max(width, x - gap + edge), max(height, y + h + edge)
    out = Image.new('RGBA', (width, height))
    for art, at in place: out.paste(art, at)
    return out, frames

if __name__ == '__main__':
    out, frames = sheet()
    file = Path(__file__).resolve().parent.parent / 'dist/village/moulds.webp'
    out.save(file, quality=90, method=6, alpha_quality=95)
    print(f'{file.name}: {out.width} x {out.height}')
    for name, box in frames.items(): print(f'  {name}: {box}')
