"""Works out which of the 24 by 24 dots of the drawing room each mould covers, for dist/copper/masks.js.

    python3 tools/masks.py

Run it again after changing a mould's picture or its frame in dist/village/sprites.js. Needs numpy and Pillow.
"""
import re
from pathlib import Path

import numpy as np
from PIL import Image

DIST = Path(__file__).parent.parent / 'dist'
SIDE, SAMPLES = 24, 8
DOT, LEFT, TOP = 1.6, 0.8, 1.8          # in the 40 by 42 box of choc() in art.js; the same as in copper/sketch.js

source = (DIST / 'village/sprites.js').read_text()
def frames(text): return {name: [int(n) for n in box.split(',')] for name, box in re.findall(r'(\w+): \[([\d, ]+)\]', text)}
sheets = {
    'bonbons.webp': frames(re.search(r"sheet\('bonbons.webp'.*?\{(.*?)\}\)", source, re.S)[1]),
    'moulds.webp': frames(re.search(r'const dearest = \{(.*?)\};', source, re.S)[1]),
}

masks = {}
for file, boxes in sheets.items():
    alpha = np.asarray(Image.open(DIST / 'village' / file).convert('RGBA'))[..., 3] / 255
    for name, (x, y, right, bottom) in boxes.items():
        w, h = right - x, bottom - y
        scale = 38 / max(w, h)                                                  # as in sheet() and sweet()
        at = (np.arange(SIDE * SAMPLES) + 0.5) / SAMPLES * DOT
        px, py = (LEFT + at - (40 - w * scale) / 2) / scale, (TOP + at - 1 - (40 - h * scale) / 2) / scale
        inside = np.zeros((len(py), len(px)))
        rows, cols = (py >= 0) & (py < h), (px >= 0) & (px < w)
        inside[np.ix_(rows, cols)] = alpha[np.ix_((y + py[rows]).astype(int), (x + px[cols]).astype(int))]
        dots = inside.reshape(SIDE, SAMPLES, SIDE, SAMPLES).mean((1, 3)) > 0.5
        masks[name] = dots
        print(f'{name}: {dots.sum()} dots')
masks['button'] = masks.pop('star')                                             # the endless game's first mould is a star

lines = [f"  {name}: '{''.join(format(int(''.join('1' if d else '0' for d in dots.flat[i:i + 4]), 2), 'x') for i in range(0, SIDE * SIDE, 4))}'," for name, dots in masks.items()]
(DIST / 'copper/masks.js').write_text(
    '// Which of the 24 by 24 dots of the drawing room each mould covers: four dots to a letter, row by row.\n'
    '// Written by tools/masks.py. Don’t edit it by hand.\n'
    'export const MASKS = {\n' + '\n'.join(lines) + '\n};\n')
