"""Paints the four eggs of the endless game and packs them into dist/village/eggs.webp.

    python3 tools/eggs.py

One egg for each grade in dist/copper/pips.js: a weak one that is cracked and patched, a normal one with freckles, a
good one with spots and a golden one. They have the outline, the cream edge and the light from the upper left of the
painted things in treasures.webp. It prints the frames for dist/village/sprites.js. Needs numpy, scipy and Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

N, SIZE = 1200, 300           # working size, and the size in the sheet, both in pixels
U = N / 100                   # an egg is drawn in a box of 100 by 100 units
INK, EDGE = (92, 29, 3), (253, 242, 218)
yy, xx = np.mgrid[0:N, 0:N] / U

# ---- the shape ---------------------------------------------------------------
TOP, FOOT, WIDE = 7.0, 93.0, 33.5
v = (2 * yy - TOP - FOOT) / (FOOT - TOP)                                          # -1 at the tip, 1 at the foot
half = WIDE * np.sqrt(np.clip(1 - v ** 2, 0, 1)) * (1 + .17 * v - .05 * v ** 2)   # half the width at this height
EGG = (np.abs(v) < 1) & (np.abs(xx - 50) < half)
bulge = np.where(EGG, half * np.sqrt(np.clip(1 - ((xx - 50) / np.maximum(half, 1e-6)) ** 2, 0, 1)), 0) * U
gy, gx = np.gradient(blur(bulge, 9))
normal = np.stack([-gx, -gy, np.full_like(gx, .9)], -1); normal /= np.linalg.norm(normal, axis=-1, keepdims=True)

rng = np.random.default_rng(11)
def noise(size): n = blur(rng.standard_normal((N, N)), size); return n / n.std()
GRAIN, WASH = noise(4), noise(60)                                                 # paper, and uneven paint
unit = lambda a: np.array(a, float) / np.linalg.norm(a)
soft = lambda mask, by=1.4: blur(mask.astype(float), by)

def on_shell(a, b, r, squash=1.0, turn=0.0):
    """A round spot of radius r painted on the shell, a across and b down (both -1 to 1). It narrows towards the sides."""
    y = (TOP + FOOT) / 2 + b * (FOOT - TOP) / 2; w = np.interp(y, yy[:, 0], half.max(1)); x = 50 + a * w
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn)); dx, dy = xx - x, yy - y
    p, q = (dx * c + dy * s) / max(.35, np.sqrt(max(0, 1 - a * a))), (dy * c - dx * s) / (squash * max(.45, np.sqrt(max(0, 1 - (b * .8) ** 2))))
    return p ** 2 + q ** 2 < r * r

def line(points, start, end):
    """A line that gets thinner from start to end."""
    im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); pts = np.array(points, float); run = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    for q in np.linspace(0, run[-1], int(run[-1] * 8)):
        x, y = np.interp(q, run, pts[:, 0]) * U, np.interp(q, run, pts[:, 1]) * U; r = U / 2 * (start + (end - start) * q / run[-1]); d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(im) > 127

def bar(x, y, w, h, r, turn):
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn)); p, q = (xx - x) * c + (yy - y) * s, (yy - y) * c - (xx - x) * s
    dx, dy = np.maximum(np.abs(p) - w / 2 + r, 0), np.maximum(np.abs(q) - h / 2 + r, 0); return np.hypot(dx, dy) < r

def sparkle(x, y, r):
    p, q = np.abs(xx - x) / r, np.abs(yy - y) / r; return np.sqrt(p) + np.sqrt(q) < 1

# ---- the paint ---------------------------------------------------------------
def shade():
    """How light the shell is, from 0 to 1, with the soft steps of gouache."""
    lit = normal @ unit((-.50, -.58, .64)); k = np.clip(.5 + .5 * lit, 0, 1)
    steps = blur(np.digitize(k, [.34, .52, .70, .86]) / 4, 16)
    back = np.clip(normal @ unit((.62, .56, .40)), 0, 1) ** 9                    # light coming back off the table
    return np.clip(.58 * k + .42 * steps + .20 * back + .012 * WASH + .010 * GRAIN, 0, 1)
SHADE = shade()

def ramp(stops, k=None):
    c = np.array([[int(s[i:i + 2], 16) for i in (1, 3, 5)] for s in stops], float); at = np.linspace(.12, .98, len(c))
    return np.stack([np.interp(SHADE if k is None else k, at, c[:, i]) for i in range(3)], -1)
def over(under, paint, mask):
    m = np.clip(mask, 0, 1)[..., None]; return under * (1 - m) + np.asarray(paint, float) * m

def shine(rgb, strength=.92):
    """The wet gleam at the upper left: a long stroke along the edge, and a dab below it."""
    ring = (xx - 50) / np.maximum(half, 1e-6); long = (np.abs(ring + .66) < .115 * np.sqrt(np.clip(1 - ((v + .34) / .30) ** 2, 0, 1)))
    return over(rgb, (255, 253, 246), strength * soft(long | on_shell(-.70, .14, 2.5, 1.35), 3.2))

def bake(rgb, extra=None):
    """Puts the outline and the cream edge around it. extra is anything that sticks out of the shell."""
    inside = edt(EGG); rgb = over(rgb, INK, .34 * np.exp(-inside / (1.5 * U)))
    out = edt(~EGG); img = np.zeros((N, N, 4)); img[out <= 5.4 * U] = (*EDGE, 255); img[out <= 2.7 * U] = (*INK, 255)
    img[EGG] = np.c_[rgb[EGG], np.full(EGG.sum(), 255)]
    if extra is not None:
        d = edt(~extra); img[d <= 2.1 * U] = (*INK, 255); img[extra] = (255, 251, 232, 255)
    a = img[..., 3:] / 255; pre = np.concatenate([img[..., :3] * a, img[..., 3:]], -1).astype(np.float32)
    small = np.stack([np.asarray(Image.fromarray(pre[..., i]).resize((SIZE, SIZE), Image.LANCZOS)) for i in range(4)], -1); al = np.clip(small[..., 3:], 0, 255)
    return Image.fromarray(np.concatenate([np.clip(small[..., :3] / np.maximum(al / 255, 1e-3), 0, 255), al], -1).round().astype(np.uint8), 'RGBA')

# ---- the four eggs -----------------------------------------------------------
def tired():
    rgb = shine(ramp(['#6f6a80', '#8f8b9f', '#aeabbd', '#c9c7d4', '#dedde6']), .75)
    crack = [(68, 17), (60, 25), (67.5, 32), (57, 40), (64, 48), (53, 56), (58, 64), (49, 71)]
    marks = line(crack, 3.2, 1.6) | line([(67.5, 32), (76, 36)], 2.2, .8) | line([(57, 40), (47, 37.5)], 2.2, .8) | line([(53, 56), (45, 55)], 2.0, .7)
    rgb = over(rgb, (240, 239, 246), .75 * soft(np.roll(marks, (int(.9 * U), int(1.1 * U)), (0, 1)), 3)); rgb = over(rgb, (74, 38, 40), soft(marks))
    pad, tape = bar(55, 58, 11, 13, 2.2, -24), bar(55, 58, 36, 13.5, 6.4, -24)
    rgb = over(rgb, (60, 40, 60), .30 * soft(np.roll(tape, (int(1.6 * U), int(.8 * U)), (0, 1)), 14)); rgb = over(rgb, INK, soft(edt(~tape) <= 1.7 * U))
    rgb = over(rgb, ramp(['#c98246', '#dc9a5b', '#ecb375', '#f6c78e', '#fcd9a8']), soft(tape)); rgb = over(rgb, ramp(['#dcb68b', '#ebcca4', '#f6dfbd', '#fcecd2', '#fff6e4']), soft(pad))
    c, s = np.cos(np.radians(-24)), np.sin(np.radians(-24))
    for p in (-13.2, -9.6, 9.6, 13.2):
        for q in (-2.5, 2.5): rgb = over(rgb, (150, 84, 40), .8 * soft(np.hypot(xx - 55 - p * c + q * s, yy - 58 - p * s - q * c) < .95))
    return bake(rgb)

def plain():
    rgb = ramp(['#c98f5c', '#e2b483', '#f3d2a6', '#fce7c6', '#fff5e0'])
    for a, b, r in ((.30, -.52, 1.9), (.02, -.68, 1.2), (.52, -.16, 1.5), (.12, -.20, 1.1), (.66, .20, 2.0), (.30, .14, 1.3), (-.06, .30, 1.8), (.48, .54, 1.4), (.12, .62, 2.1), (-.40, .48, 1.3), (-.28, .74, 1.6), (-.62, .30, 1.1), (-.14, -.02, .9), (.36, .82, 1.1)):
        rgb = over(rgb, (176, 111, 62), .62 * soft(on_shell(a, b, r, .84, 20), 3))
    return bake(shine(rgb))

def fine():
    rgb = ramp(['#0f5f66', '#1c8587', '#35a9a3', '#61c7bb', '#97e0d1'])
    cream = ramp(['#c2a878', '#dfc896', '#f2e0b5', '#fdf0cf', '#fffaea'])
    for a, b, r in ((.18, -.52, 6.6), (.74, -.20, 6.4), (-.30, -.10, 5.0), (.22, .16, 7.6), (-.74, .34, 6.2), (.80, .46, 6.4), (-.16, .60, 7.0), (.44, .78, 5.0), (-.42, -.62, 3.4)):
        rgb = over(rgb, cream, soft(on_shell(a, b, r), 2))
    return bake(shine(rgb))

def golden():
    rgb = ramp(['#a34d02', '#d67c05', '#f7a912', '#ffcb2e', '#ffe768'])
    glow = blur(on_shell(-.18, -.16, 17).astype(float), 60); rgb = over(rgb, (255, 243, 150), .55 * glow)
    rgb = shine(rgb, .97)
    for x, y, r in ((66, 60, 9.5), (55, 79, 5.4)): rgb = over(rgb, (255, 253, 235), soft(sparkle(x, y, r), 2))
    return bake(rgb, sparkle(78, 19, 15) | (np.hypot(xx - 78, yy - 19) < 2.6))

# ---- the sheet ---------------------------------------------------------------
def sheet(gap=14, edge=8):
    place, frames, x, tall = [], {}, edge, 0
    for egg in (tired, plain, fine, golden):
        art = egg(); art = art.crop(art.getbbox()); w, h = art.size; frames[egg.__name__] = [x, edge, x + w, edge + h]; place.append((art, (x, edge))); x += w + gap; tall = max(tall, h)
    out = Image.new('RGBA', (x - gap + edge, tall + 2 * edge))
    for art, at in place: out.paste(art, at)
    return out, frames

if __name__ == '__main__':
    out, frames = sheet(); file = Path(__file__).resolve().parent.parent / 'dist/village/eggs.webp'
    out.save(file, quality=90, method=6, alpha_quality=95)
    print(f'{file.name}: {out.width} x {out.height}')
    for name, box in frames.items(): print(f'  {name}: {box}')
