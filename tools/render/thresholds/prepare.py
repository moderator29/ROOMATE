"""The two typefaces as Blender reads them, and the street seen through Number 14's glass."""

import os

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

street = Image.open(f"{PUBLIC}/media/stills/market-row-1600.webp").convert("RGB")
street.filter(ImageFilter.GaussianBlur(1.6)).save(f"{WORK}/row.png")
