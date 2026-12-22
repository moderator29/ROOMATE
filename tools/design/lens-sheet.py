"""Lays each raccoon's approved sheet beside his face on the stage, before and after.

    python3 tools/design/lens-sheet.py <beforeDir> <afterDir> <out.jpg> <ids>

The two folders come from `tools/design/lens-shots.ts`, run before and after
a change to `packages/content/src/face/rigs.ts`. One row per raccoon: sheet,
before close, after close, before far, after far.
"""

import sys
from PIL import Image, ImageDraw

SHEETS = "docs/refs/characters/roster/"
SHEET_OF = {
    "rider": "crop-rider-alt.png",
    "banker": "crop-banker.png",
    "cryptodegen": "crop-cryptodegen.png",
    "nightowl": "crop-nightowl.png",
    "gymbro": "crop-gymbro.png",
}
CELL = 360
HEAD = 250
INK = (11, 18, 38)


def sheet_face(name):
    image = Image.open(SHEETS + SHEET_OF[name]).convert("RGB")
    w, h = image.size
    face = image.crop((int(w * 0.18), 0, int(w * 0.82), int(h * 0.42)))
    return face.resize((CELL, int(CELL * face.size[1] / face.size[0])))


def close_face(folder, name):
    image = Image.open(f"{folder}/{name}-close.png").convert("RGB")
    w, h = image.size
    face = image.crop((int(w * 0.2), int(h * 0.05), int(w * 0.8), int(h * 0.42)))
    return face.resize((CELL, int(CELL * face.size[1] / face.size[0])))


def far_face(folder, name):
    image = Image.open(f"{folder}/{name}-far.png").convert("RGB")
    w, h = image.size
    return image.crop((0, int(h * 0.5), w, int(h * 0.5) + HEAD))


before, after, out, ids = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(",")
heads = [
    "His sheet",
    "Before, creation stage",
    "After, creation stage",
    "Before, play size",
    "After, play size",
]
sheet = Image.new("RGB", (CELL * 5, 30 + HEAD * len(ids)), "white")
draw = ImageDraw.Draw(sheet)
for column, head in enumerate(heads):
    draw.text((column * CELL + 10, 8), head, fill=INK)
for row, name in enumerate(ids):
    y = 30 + row * HEAD
    cells = [
        sheet_face(name),
        close_face(before, name),
        close_face(after, name),
        far_face(before, name),
        far_face(after, name),
    ]
    for column, cell in enumerate(cells):
        cell = cell.crop((0, 0, min(cell.size[0], CELL), min(cell.size[1], HEAD)))
        sheet.paste(cell, (column * CELL + (CELL - cell.size[0]) // 2, y))
sheet.save(out, quality=90)
print(out, sheet.size)
