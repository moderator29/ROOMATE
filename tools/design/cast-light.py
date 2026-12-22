"""Measures the cast's fur and cloth on the stage against the approved sheets.

    python3 tools/design/cast-light.py <dir of cast-light.ts renders> [ground]

For each named patch it prints the mean HSV value and saturation in the sheet
(`docs/refs/characters/<id>.png`) and in the render, and the difference. A
patch is a square, given as a fraction of the picture: centre x, centre y and
half-width. The same piece of fur or cloth is named in both pictures by eye,
once, here. The target is every patch within 0.05 of the sheet in both.
"""

import colorsys
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHEETS = ROOT / "docs" / "refs" / "characters"

# id -> patch -> (sheet patch, render patch)
PATCHES = {
    "boss": {
        "chest fur": ((0.50, 0.68, 0.04), (0.49, 0.56, 0.04)),
        "brow fur": ((0.50, 0.13, 0.03), (0.49, 0.19, 0.03)),
    },
    "billpayer": {
        "shirt": ((0.38, 0.45, 0.03), (0.37, 0.50, 0.03)),
        "trousers": ((0.42, 0.75, 0.03), (0.485, 0.70, 0.03)),
        "cheek fur": ((0.32, 0.28, 0.025), (0.31, 0.35, 0.025)),
    },
    "freeloader": {
        "t-shirt": ((0.50, 0.51, 0.03), (0.48, 0.50, 0.03)),
        "cheek fur": ((0.32, 0.28, 0.025), (0.305, 0.35, 0.025)),
    },
}


# id -> (sheet box, render box) round one eye behind its lens.
EYES = {
    "billpayer": ((0.42, 0.215, 0.04), (0.428, 0.272, 0.028)),
    "freeloader": ((0.42, 0.19, 0.04), (0.453, 0.238, 0.035)),
}


def eye_read(path, patch):
    """An eye behind its lens, as two luminances in a box round it: the lens
    itself (the median, since most of the box is tinted glass) and the white
    of the eye (the 97th centile). On the sheets the glass is a see-through
    brown and the eye is a soft off-white; a render where the glass is near
    black and the eye a hard white sliver has lost the face."""
    image = Image.open(path).convert("L")
    width, height = image.size
    cx, cy, half = patch
    box = (
        int((cx - half) * width),
        int(cy * height - half * width),
        int((cx + half) * width),
        int(cy * height + half * width),
    )
    pixels = sorted(image.crop(box).get_flattened_data())
    return pixels[len(pixels) // 2] / 255, pixels[int(len(pixels) * 0.97)] / 255


def measure(path, patch):
    image = Image.open(path).convert("RGB")
    width, height = image.size
    cx, cy, half = patch
    box = (
        int((cx - half) * width),
        int(cy * height - half * width),
        int((cx + half) * width),
        int(cy * height + half * width),
    )
    pixels = list(image.crop(box).get_flattened_data())
    hsv = [colorsys.rgb_to_hsv(r / 255, g / 255, b / 255) for r, g, b in pixels]
    count = len(hsv)
    return sum(p[2] for p in hsv) / count, sum(p[1] for p in hsv) / count


def main():
    renders = pathlib.Path(sys.argv[1])
    ground = sys.argv[2] if len(sys.argv) > 2 else "day"
    worst = 0.0
    for name, patches in PATCHES.items():
        render = renders / f"{name}-{ground}.png"
        if not render.exists():
            continue
        for label, (on_sheet, on_render) in patches.items():
            sv, ss = measure(SHEETS / f"{name}.png", on_sheet)
            rv, rs = measure(render, on_render)
            worst = max(worst, abs(rv - sv), abs(rs - ss))
            print(
                f"{name:11s}{label:11s} value {sv:.2f} -> {rv:.2f} ({rv - sv:+.2f})   "
                f"saturation {ss:.2f} -> {rs:.2f} ({rs - ss:+.2f})"
            )
    print(f"worst difference {worst:.2f}")
    for name, (on_sheet, on_render) in EYES.items():
        render = renders / f"{name}-{ground}.png"
        if not render.exists():
            continue
        sl, se = eye_read(SHEETS / f"{name}.png", on_sheet)
        rl, re_ = eye_read(render, on_render)
        print(
            f"{name:11s}lens {sl:.2f} -> {rl:.2f} ({rl - sl:+.2f})   "
            f"white of the eye {se:.2f} -> {re_:.2f} ({re_ - se:+.2f})"
        )

if __name__ == "__main__":
    main()
