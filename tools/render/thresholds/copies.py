"""Writes the small soft copy of every way in, which stands there until its picture has come.

python copies.py    every pair of pictures in apps/client/public/thresholds

Each is a few hundred bytes, kept in the game's own code, with the marks of the
two files it was made from: a picture that is drawn again and not copied again
fails `apps/client/src/threshold/copies.test.ts`. `crop.py` runs this by itself.
"""

import base64
import hashlib
import io
import os

from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.path.join(HERE, "../../../apps/client/public/thresholds")
WRITTEN = os.path.join(HERE, "../../../packages/content/src/entrances/copies.ts")

"""The whole width, so one copy serves a phone held either way."""
SIZE = (96, 58)

HEAD = """/**
 * Written by `tools/render/thresholds/copies.py`. Do not edit.
 *
 * Every way in, very small: what stands there from the first frame, until the
 * picture itself has come. `of` marks the two files a copy was made from.
 */

export const THRESHOLD_COPIES = {
"""


def mark(name):
    both = hashlib.sha256()
    for shape in ("tall", "wide"):
        with open(f"{PICTURES}/{name}-{shape}.webp", "rb") as file:
            both.update(file.read())
    return both.hexdigest()[:16]


def copy(name):
    picture = Image.open(f"{PICTURES}/{name}-wide.webp").convert("RGB")
    small = picture.resize(SIZE, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    out = io.BytesIO()
    small.save(out, "WEBP", quality=20, method=6)
    return base64.b64encode(out.getvalue()).decode()


def write():
    names = sorted(f[: -len("-wide.webp")] for f in os.listdir(PICTURES) if f.endswith("-wide.webp"))
    with open(WRITTEN, "w") as file:
        file.write(HEAD)
        for name in names:
            key = name if name.isidentifier() else f"'{name}'"
            file.write(f"  {key}: {{\n    of: '{mark(name)}',\n    webp: '{copy(name)}',\n  }},\n")
        file.write("} as const satisfies Readonly<Record<string, { of: string; webp: string }>>;\n")


if __name__ == "__main__":
    write()
