"""Cuts a finished render into the files a door needs.

python crop.py <render.png> <id>            the two pictures, each under 120 KB
python crop.py <patch.png> <id> <visitor>   one day's joke, edges feathered, under 20 KB
"""

import os
import sys

from PIL import Image, ImageFilter

import copies

OUT = os.path.join(os.path.dirname(__file__), "../../../apps/client/public/thresholds")


def save(picture, name, limit):
    """Under the limit at the best quality that fits. The softened pass cannot be told apart at 100 percent."""
    path = f"{OUT}/{name}.webp"
    soft = picture.filter(ImageFilter.GaussianBlur(0.6)) if picture.mode == "RGB" else picture
    for which, qualities in ((picture, range(86, 40, -4)), (soft, range(54, 36, -4))):
        for quality in qualities:
            which.save(path, quality=quality, method=6)
            size = os.path.getsize(path)
            if size < limit * 1024:
                print(name, picture.size, quality, "softened" if which is not picture else "", size)
                return
    raise SystemExit(f"{name} is {size} bytes at its smallest, over {limit} KB: the picture has too much fine detail.")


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
    copies.write()
