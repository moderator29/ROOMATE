"""Cuts a finished render into the files a door needs.

python crop.py <render.png> <id>            the two pictures, each under 120 KB
python crop.py <patch.png> <id> <visitor>   one day's joke, edges feathered, under 20 KB
"""

import os
import sys

from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "../../../apps/client/public/thresholds")


def save(picture, name, limit):
    path = f"{OUT}/{name}.webp"
    for quality in range(86, 40, -4):
        picture.save(path, quality=quality, method=6)
        if os.path.getsize(path) < limit * 1024:
            break
    print(name, picture.size, quality, os.path.getsize(path))


source, door = sys.argv[1:3]
render = Image.open(source).convert("RGB")
width, height = render.size
if len(sys.argv) > 3:
    patch = render.resize((640, round(640 * height / width)), Image.LANCZOS)
    w, h = patch.size
    soft = 14
    edge = Image.new("L", (w, h))
    edge.putdata(
        [min(255, 255 * min(x, y, w - 1 - x, h - 1 - y) // soft) for y in range(h) for x in range(w)]
    )
    patch.putalpha(edge)
    save(patch, f"{door}-visitor-{sys.argv[3]}", 20)
else:
    middle = round(width * 0.45)
    left = (width - middle) // 2
    save(render.resize((2000, 1200), Image.LANCZOS), f"{door}-wide", 120)
    save(render.crop((left, 0, left + middle, height)), f"{door}-tall", 120)
