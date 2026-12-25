"""Cuts the app icon out of docs/icon.webp, in the sizes that the pages and manifests name.

    python3 tools/icon.py

Needs numpy, scipy and Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter

ROOT = Path(__file__).resolve().parent.parent
SMALL = .86                                                # how much of the round icon the picture takes up


def rounded(im):
    """Android cuts an icon to a circle or a drop and promises only the middle 80 %. So the picture is set a little
    smaller there, and its background is carried on to the edges."""
    n, pad = im.width, round(im.width * (1 - SMALL) / SMALL / 2)
    wide = np.pad(np.asarray(im).astype(float), ((pad, pad), (pad, pad), (0, 0)), 'edge')
    soft = np.stack([gaussian_filter(wide[..., c], 26, mode='nearest') for c in range(3)], -1)
    y, x = np.mgrid[0:wide.shape[0], 0:wide.shape[1]]
    beyond = np.maximum(np.maximum(pad - x, x - (pad + n - 1)), np.maximum(pad - y, y - (pad + n - 1)))
    k = np.clip((beyond + 14) / 28, 0, 1)[..., None]
    return Image.fromarray((wide * (1 - k) + soft * k).clip(0, 255).astype('uint8'))


def main():
    picture = Image.open(ROOT / 'docs/icon.webp').convert('RGB')
    for name, im, n in (('emblem-512', picture, 512), ('emblem-180', picture, 180), ('emblem-48', picture, 48), ('emblem-mask', rounded(picture), 512)):
        im = im.resize((n, n), Image.LANCZOS)
        if n < 100: im = im.filter(ImageFilter.UnsharpMask(.6, 60, 2))
        path = ROOT / f'dist/village/{name}.png'
        im.save(path, optimize=True)
        print(name, im.size, path.stat().st_size)


if __name__ == '__main__': main()
