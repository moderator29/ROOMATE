"""The typefaces as Blender reads them, and the street seen through Number 14's glass."""

import io
import os
import tarfile
import urllib.request

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageFilter

PUBLIC = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../apps/client/public"))
WORK = os.environ["THRESHOLD_WORK"]

wide = TTFont(f"{PUBLIC}/fonts/mona-sans-latin.woff2")
wide.flavor = None
axes = {axis.axisTag for axis in wide["fvar"].axes}
at = {k: v for k, v in {"wght": 800, "wdth": 125, "ital": 0, "slnt": 0}.items() if k in axes}
instantiateVariableFont(wide, at).save(f"{WORK}/wide.ttf")

hand = TTFont(f"{PUBLIC}/fonts/baloo-2-600-latin.woff2")
hand.flavor = None
hand.save(f"{WORK}/baloo.ttf")

# Every sign has its own hand. All under the SIL Open Font License 1.1, pinned, and only ever
# drawn into a picture: none of them ships. The file's name is the name `lettering` takes.
SIGNS = {
    "carved": ("cinzel", 700),
    "enamel": ("bebas-neue", 400),
    "neon": ("tilt-neon", 400),
    "script": ("pacifico", 400),
    "painter": ("lobster", 400),
    "slab": ("alfa-slab-one", 400),
    "deco": ("limelight", 400),
    "thin": ("poiret-one", 400),
    "chalk": ("caveat-brush", 400),
    "stencil": ("saira-stencil-one", 400),
    "fine": ("cormorant-garamond", 600),
    "motor": ("michroma", 400),
    "didone": ("dm-serif-display", 400),
    "round": ("righteous", 400),
    "smallcaps": ("playfair-display-sc", 700),
}
VERSION = "5.3.1"
for name, (family, weight) in SIGNS.items():
    if os.path.exists(f"{WORK}/{name}.ttf"):
        continue
    url = f"https://registry.npmjs.org/@fontsource/{family}/-/{family}-{VERSION}.tgz"
    with urllib.request.urlopen(url) as got, tarfile.open(fileobj=io.BytesIO(got.read())) as pack:
        inside = pack.extractfile(f"package/files/{family}-latin-{weight}-normal.woff2")
        if inside is None:
            raise SystemExit(f"{family} has no {weight}")
        sign = TTFont(io.BytesIO(inside.read()))
    sign.flavor = None
    sign.save(f"{WORK}/{name}.ttf")

street = Image.open(f"{PUBLIC}/media/stills/market-row-1600.webp").convert("RGB")
street.filter(ImageFilter.GaussianBlur(1.6)).save(f"{WORK}/row.png")
