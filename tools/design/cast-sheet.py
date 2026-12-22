"""Lays the stills from `cast-light.ts` out as one contact sheet.

    python3 tools/design/cast-sheet.py <dir of renders> <out.jpg> [ground]

The eighteen playable raccoons, six to a row, in the order the creator lists
them. A missing still leaves a white cell, so a gap is seen and not hidden.

The whole sheet, from a dev server on <port>:

    IDS=boss,billpayer,freeloader,cryptodegen,nightowl,gymbro,rider,shopkeeper,cook,server,caretaker,meterreader,nurse,student,influencer,musician,techbro,banker
    flock -w 1500 /tmp/roomate-render.lock timeout 175 \\
      pnpm tsx tools/design/cast-light.ts http://localhost:<port> <dir> day $IDS 800
    python3 tools/design/cast-sheet.py <dir> docs/screens/<lane>/cast/all-eighteen-stage.jpg
"""

import pathlib
import sys

from PIL import Image

CAST = (
    "boss,billpayer,freeloader,cryptodegen,nightowl,gymbro,"
    "rider,shopkeeper,cook,server,caretaker,meterreader,"
    "nurse,student,influencer,musician,techbro,banker"
).split(",")
CELL = (260, 320)
ACROSS = 6


def main():
    renders = pathlib.Path(sys.argv[1])
    out = sys.argv[2]
    ground = sys.argv[3] if len(sys.argv) > 3 else "day"
    rows = -(-len(CAST) // ACROSS)
    sheet = Image.new("RGB", (CELL[0] * ACROSS, CELL[1] * rows), "white")
    for index, name in enumerate(CAST):
        still = renders / f"{name}-{ground}.png"
        if not still.exists():
            continue
        cell = Image.open(still).convert("RGB").resize(CELL)
        sheet.paste(cell, ((index % ACROSS) * CELL[0], (index // ACROSS) * CELL[1]))
    sheet.save(out, quality=86)


if __name__ == "__main__":
    main()
