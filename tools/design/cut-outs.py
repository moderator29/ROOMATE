"""Packs the cast's cut-outs for the interface.

    python3 tools/design/cut-outs.py <shotDir>

Reads `<shotDir>/<id>.png` from `tools/design/cut-outs.ts` and writes
`apps/client/public/kit/cast/<id>.webp`, 448 pixels wide with its clear
background kept. `kit/Portrait` shows them whole, or cropped to the head.
"""

import glob
import os
import sys
from PIL import Image

OUT = "apps/client/public/kit/cast"
WIDTH = 448

os.makedirs(OUT, exist_ok=True)
total = 0
for path in sorted(glob.glob(f"{sys.argv[1]}/*.png")):
    name = os.path.splitext(os.path.basename(path))[0]
    image = Image.open(path).convert("RGBA")
    # The stage's box rounds to 1116 tall on some runs: one height for all.
    image = image.crop((0, 0, 768, 1114)).resize((WIDTH, round(WIDTH * 1114 / 768)), Image.LANCZOS)
    target = f"{OUT}/{name}.webp"
    image.save(target, "WEBP", quality=80, method=6)
    total += os.path.getsize(target)
    print(name, os.path.getsize(target))
print("total bytes", total)
