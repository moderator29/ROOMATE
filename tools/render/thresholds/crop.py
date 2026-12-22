"""Cuts a finished render into the two files a door needs, each under 120 KB.

python crop.py <render.png> <id>
"""

import os
import sys

from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "../../../apps/client/public/thresholds")
LIMIT = 120 * 1024
source, door = sys.argv[1:3]
render = Image.open(source).convert("RGB")
width, height = render.size
middle = round(width * 0.45)
left = (width - middle) // 2
crops = {
    "wide": render.resize((2000, 1200), Image.LANCZOS),
    "tall": render.crop((left, 0, left + middle, height)),
}
for shape, picture in crops.items():
    path = f"{OUT}/{door}-{shape}.webp"
    for quality in range(86, 40, -4):
        picture.save(path, quality=quality, method=6)
        if os.path.getsize(path) < LIMIT:
            break
    print(path, picture.size, quality, os.path.getsize(path))
