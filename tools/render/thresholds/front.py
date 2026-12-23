"""A front door that could be anybody's: `python front.py <home|hotel> <share> <out.png> <samples> <threads>`.

The hall, the floor and the late light of `door3b.py`, with no number and no name.
"""

import sys, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set import *
import bits

HOTEL = sys.argv[1] == "hotel"
random.seed(11 if HOTEL else 7)
bpy.ops.wm.read_factory_settings(use_empty=True)
DW, DH, TOP = 1.05, 2.1, 3.6
wall = mat("wall", "#f0e2cb", tex="plaster-painted", tile=1.6, bump=0.25)
panel = mat("panel", "#35505a" if HOTEL else "#5d7a66", 0.42, noise=60, bump=0.05, coat=0.15)
rail = mat("rail", "#efe6d6", 0.4, coat=0.2)
floor = mat("floor", "#d9b48c", tex="oak-warm", tile=2.2, bump=0.35)
leaf = (
    mat("leaf", "#7a4a2c", 0.42, coat=0.35, noise=34, bump=0.08)
    if HOTEL
    else mat("leaf", "#274a52", 0.36, coat=0.35, noise=90, bump=0.04)
)
frame = mat("frame", "#efe6d6", 0.4, coat=0.2)
brass = mat("brass", "#c0903e", 0.26, 1)
steel = mat("steel", "#c9ccc6", 0.24, 1)
dark = mat("dark", "#121518", 0.5)
coir = mat("coir", "#c9965e", 0.95, noise=420, bump=1)
glow = mat("glow", "#ffd9a0", emit=("#ffc37a", 22))
white = mat("white", "#f4f1ea", 0.35, coat=0.4)
bits.terra = mat("terra", "#b9603c", 0.75, noise=40, bump=0.1)
bits.soil = mat("soil", "#33241a", 0.95, noise=90, bump=1)
bits.leafg = mat("leafg", "#4d7a3f", 0.5)
bits.leafb = mat("leafb", "#a88a45", 0.7)
bits.red = mat("umbrella", "#d9a441", 0.55, sheen=0.3)
bits.wood = mat("wood", "#8a5a35", 0.45, coat=0.3)
bits.dark = dark
UPRIGHT = (math.pi / 2, 0, 0)

# the wall either side of the doorway, panelled to the rail, and over it
for a, b in ((-4, -DW / 2 - 0.05), (DW / 2 + 0.05, 4)):
    middle, wide = (a + b) / 2, b - a
    box((middle, 0.1, TOP / 2), (wide, 0.2, TOP), wall, 0)
    box((middle, -0.012, 0.56), (wide, 0.03, 1.12), panel, 0.002)
    box((middle, -0.03, 1.135), (wide, 0.06, 0.05), rail, 0.012)
    box((middle, -0.02, 0.07), (wide, 0.045, 0.14), rail, 0.008)
    n = max(1, round(wide / 0.46))
    s = wide / n
    for i in range(n):
        cx = a + (i + 0.5) * s
        for q in (-1, 1):
            box((cx + q * (s / 2 - 0.055), -0.032, 0.62), (0.014, 0.018, 0.82), panel, 0.006)
        for q in (0.21, 1.03):
            box((cx, -0.032, q), (s - 0.11, 0.018, 0.014), panel, 0.006)
box((0, 0.1, (DH + 0.05 + TOP) / 2), (DW + 0.1, 0.2, TOP - DH - 0.05), wall, 0)
box((0, -3, -0.05), (9, 6.4, 0.1), floor, 0)
box((0, 0.6, -0.05), (3, 1.2, 0.1), floor, 0)

# the frame, and the leaf with light under it
for q in (-1, 1):
    box((q * (DW / 2 + 0.05), 0, DH / 2 + 0.01), (0.1, 0.2, DH + 0.02), frame, 0.01)
box((0, 0, DH + 0.05), (DW + 0.2, 0.2, 0.1), frame, 0.01)
box((0, 0.02, 0.006), (DW, 0.17, 0.012), brass, 0.004)
GAP = 0.022
box((0, 0.05, (DH + GAP) / 2), (DW - 0.006, 0.055, DH - GAP), leaf, 0.005)


def inset(x, z, w, h):
    """A raised panel on the leaf, with its moulding."""
    for q in (-1, 1):
        box((x + q * w / 2, 0.018, z), (0.022, 0.016, h + 0.022), leaf, 0.007)
        box((x, 0.018, z + q * h / 2), (w + 0.022, 0.016, 0.022), leaf, 0.007)
    box((x, 0.02, z), (w - 0.09, 0.012, h - 0.09), leaf, 0.006)


def ring(r, tube):
    return [
        (r + tube * math.cos(t / 14 * math.tau), tube * math.sin(t / 14 * math.tau))
        for t in range(15)
    ]


if HOTEL:
    inset(0, 1.42, 0.78, 1.0)
    inset(0, 0.48, 0.78, 0.62)
    # the reader, its small green light, and the lever under it
    box((0.44, 0, 1.13), (0.075, 0.045, 0.17), dark, 0.012)
    box((0.44, -0.024, 1.185), (0.022, 0.004, 0.008), mat("go", "#58d68a", emit=("#58d68a", 9)), 0)
    box((0.44, -0.005, 0.98), (0.065, 0.04, 0.09), steel, 0.012)
    box((0.385, -0.05, 0.985), (0.16, 0.022, 0.026), steel, 0.01)
else:
    for x in (-0.23, 0.23):
        inset(x, 1.56, 0.34, 0.72)
        inset(x, 0.46, 0.34, 0.6)
    # a letterbox, a ring to knock with, a knob and its keyhole
    box((0, 0.012, 0.98), (0.3, 0.014, 0.085), brass, 0.012)
    box((0, 0.002, 0.985), (0.24, 0.01, 0.045), brass, 0.006)
    lathe([(0, 0.03), (0.034, 0.026), (0.04, 0)], (0, 0.02, 1.36), brass, rot=UPRIGHT)
    lathe(ring(0.05, 0.009), (0, -0.012, 1.31), brass, rot=UPRIGHT)
    knob = [(0, 0.075), (0.024, 0.07), (0.034, 0.052), (0.026, 0.034), (0.014, 0.024), (0.036, 0)]
    lathe(knob, (0.45, 0.02, 1.0), brass, rot=UPRIGHT)
    box((0.45, 0.018, 1.1), (0.026, 0.008, 0.05), brass, 0.01)
lathe([(0, 0.004), (0.011, 0.004), (0.017, 0)], (0, 0.02, 1.6), steel, rot=UPRIGHT)
box((0, 0.32, 0.012), (DW, 0.02, 0.024), glow, 0)
area((0, 0.2, 0.012), (0, -1, 0), DW, 9, "#ffb562", 0.02)
box((0, 1.0, 1.2), (3, 0.02, 2.6), dark, 0)

if HOTEL:
    # a runner down the corridor, and last night's supper: only the bones stayed
    carpet = mat("runner", "#5b2f38", 0.95, noise=300, bump=0.8)
    box((0, -1.1, 0.006), (9, 1.5, 0.012), carpet, 0.004)
    for y in (-0.42, -1.78):
        box((0, y, 0.0125), (9, 0.03, 0.002), brass, 0)
    x, y, z = 0.5, -0.78, 0.013
    tray = [(0, 0), (0.24, 0), (0.262, 0.022), (0.256, 0.024), (0.236, 0.008), (0, 0.008)]
    lathe(tray, (x, y, z), steel)
    plate = [(0, 0.008), (0.1, 0.008), (0.135, 0.02), (0.13, 0.022), (0, 0.012)]
    lathe(plate, (x - 0.06, y - 0.05, z + 0.004), white)
    dome = [
        (0.115 * math.cos(t / 14 * math.pi / 2), 0.1 * math.sin(t / 14 * math.pi / 2))
        for t in range(15)
    ]
    lathe(dome, (x + 0.1, y + 0.1, z + 0.012), steel)
    bits.ball((x + 0.1, y + 0.1, z + 0.122), 0.013, steel)
    bone = mat("bone", "#efe7d6", 0.6)
    bx, by, bz = x - 0.06, y - 0.05, z + 0.03
    box((bx, by, bz), (0.17, 0.006, 0.005), bone, 0.002)
    for k in range(5):
        box((bx - 0.04 + k * 0.025, by, bz), (0.005, 0.052 - k * 0.007, 0.004), bone, 0.002)
    bits.ball((bx - 0.085, by, bz), 0.017, bone, (1.2, 1, 0.4))
    for q in (-1, 1):
        box((bx + 0.09, by + q * 0.012, bz), (0.03, 0.006, 0.004), bone, 0.002, (0, 0, q * 0.7))
else:
    # a bare mat, and the spare key nobody would ever find
    box((0, -0.42, 0.011), (0.86, 0.5, 0.022), coir, 0.008)
    kx, ky = 0.27, -0.7
    lathe(ring(0.017, 0.0045), (kx, ky, 0.006), brass)
    box((kx - 0.012, ky + 0.045, 0.006), (0.008, 0.06, 0.005), brass, 0.002, (0, 0, 0.26))
    # somebody's boots, stood where they were told to stand
    left, right = pair("meterreader", 1.12)
    put(left, 0.86, -0.25, 3)
    put(right, 1.02, -0.24, -4)
    bits.brolly(1.3, -0.2, -3)
bits.plant(-1.05, -0.3, 1.25, False)
bits.plant(2.0, -0.28, 1.05, False)

# the lamp beside it, and one more in the corridor
for x in (-0.92, 0.92) if HOTEL else (-0.92,):
    stem = [(0, 0), (0.05, 0), (0.055, 0.02), (0.02, 0.03), (0.018, 0.09)]
    lathe(stem, (x, 0, 1.98), brass, rot=UPRIGHT)
    bits.ball((x, -0.15, 1.98), 0.092, mat("globe", "#fff1d8", 0.3, emit=("#ffc98a", 2.4)))
    area((x, -0.3, 1.98), (x, 0, 1.4), 0.12, 5, "#ffbe78")

if HOTEL:
    sky("#c9b8a6", 0.5)
    area((0, -2.0, 3.2), (0, -0.4, 0), 1.6, 62, "#ffdcb0").visible_camera = False
else:
    # late sun through the stair window, as on Number 14's landing
    from mathutils import Vector

    D = (-0.86, -0.95, 0.58)

    def bar(x, z, w, h):
        o = box(tuple(Vector((x, 0, z)) + Vector(D) * 2.6), (w, 0.03, h), dark, 0)
        o.visible_camera = o.visible_diffuse = o.visible_glossy = False

    for x in (-1.2, -0.52, 0.16, 0.84):
        bar(x, 1.6, 0.055, 3)
    for z in (0.55, 1.3, 2.05):
        bar(-0.2, z, 2.4, 0.05)
    for x, w in ((-3.9, 5.3), (3.9, 6.0)):
        bar(x, 1.6, w, 4.5)
    bar(0, 3.6, 4, 2.2)
    bar(0, -0.75, 4, 1.2)
    bar(0, -2.6, 16, 3.4)
    o = box((0, -2.5, 0.4), (12, 1.75, 0.02), dark, 0)
    o.visible_camera = o.visible_diffuse = o.visible_glossy = False
    sun(D, 11, "#ffc98c", 1.0)
    sky("#8fa6d0", 0.75)
area((0.5, -2.2, 0.9), (0.12, -1.16, 0.05), 0.5, 5, "#ffe2bd").visible_camera = False
for at, p in (((1.6, -2.3, 2.95), 70), ((-1.8, -2.3, 2.95), 44)):
    fill = area(at, (at[0] * 0.4, 0, 1), 1.8, p * (0.45 if HOTEL else 1), "#b4c8ee")
    fill.visible_camera = False
shoot(sys.argv[3], float(sys.argv[2]), int(sys.argv[4]), threads=int(sys.argv[5]))
