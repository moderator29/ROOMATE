"""Travel and open air: the ways in that are seen from a road, a platform or a gate."""

import math

import bpy
from entrance import *

FLIGHTS = (
    ("07:40", "SALTMERE", "BOARDING", "#7be0a0"),
    ("08:05", "WHITEPINE", "ON TIME", "#ffc247"),
    ("08:50", "SALTMERE", "ON TIME", "#ffc247"),
    ("09:15", "WHITEPINE", "PILOT ASLEEP", "#ff7d5c"),
)


def jet(at, long, body, tail):
    """One going up, far off, nose to the right."""
    x, y, z = at
    up = -0.28
    k = long / 10
    parts = [
        lathe(
            [(0, -5), (0.25, -4.6), (0.5, -2.8), (0.56, 0), (0.56, 3.2), (0.42, 4.4), (0.2, 4.9), (0, 5)],
            (0, 0, 0),
            body,
            24,
            (0, math.pi / 2, 0),
        ),
        box((-0.6, -2.4, -0.2), (1.5, 4.8, 0.09), body, 0.02, (0, 0, -0.42)),
        box((-0.6, 2.4, -0.2), (1.5, 4.8, 0.09), body, 0.02, (0, 0, 0.42)),
        box((-4.35, 0, 1.0), (0.95, 0.09, 1.7), tail, 0.02, (0, -0.5, 0)),
        box((-4.4, 0, 0.15), (0.7, 3.4, 0.07), body, 0.02),
    ]
    whole = link(bpy.data.objects.new("jet", None))
    for part in parts:
        part.parent = whole
    whole.location, whole.scale, whole.rotation_euler = (x, y, z), (k, k, k), (0.25, up, 0.35)


def airport():
    """A terminal's glass front at first light: white steel, an oak soffit, the hall lit behind it."""
    look(15.5, -1.8)
    opening(3.7, 2.95)
    white = mat("white", "#eef0ef", 0.35, coat=0.4)
    steel = mat("steel", "#c3c9cc", 0.28, 1)
    dark = mat("dark", "#1d2226", 0.4, coat=0.3)
    navy = mat("navy", "#0d1a33", 0.35, coat=0.5)
    teal = mat("teal", "#12857d", 0.4, coat=0.4)
    oak = mat("oak", "#d9a066", tex="oak-warm", tile=1.2, bump=0.2)
    slab = mat("slab", "#dedcd6", tex="microcement", tile=3.0, bump=0.1)
    joint = mat("joint", "#8f8d88", 0.9)
    road = mat("road", "#3a3d42", 0.75, noise=160, bump=0.4)
    hall = mat("hall", "#f4f1ea", tex="terrazzo-white", tile=1.4, bump=0.02)
    hedge = mat("hedge", "#5c8f4a", 0.55)
    glass = pane()

    ground(slab, -4.0, hall, 14)
    for k in range(-9, 10):
        box((k * 1.0, -2.0, 0.0), (0.014, 4.0, 0.004), joint, 0)
    for y in (-1.0, -2.0, -3.0):
        box((0, y, 0.0), (40, 0.014, 0.0044), joint, 0)
    kerb(-4.0, mat("kerb", "#dcdad4", 0.7, noise=60, bump=0.1), road)
    paint = mat("line", "#f1f0ea", 0.7)
    for y in (-4.72, -5.5):
        box((0, y, -0.128), (4.4, 0.42, 0.006), paint, 0)
    # a mat to wipe the journey off on
    box((0, -0.55, 0.004), (3.7, 0.8, 0.012), mat("mat", "#2c3134", 0.95, noise=300, bump=0.6), 0.003)
    # the ribbed strip people who cannot see the kerb can feel
    rib = mat("rib", "#e7b63f", 0.6)
    for k in range(5):
        box((0, -3.72 + k * 0.09, 0.004), (40, 0.045, 0.012), rib, 0.004)

    # the front: glass from the ground to the roof
    door = 1.85
    top = 5.3
    xs = [q * (door + 0.09 + k * 1.52) for q in (-1, 1) for k in range(1, 6)]
    for q in (-1, 1):
        a, b = sorted((q * (door + 0.09), q * 10.2))
        glazing(a, b, 0.0, 3.05, [x for x in xs if x * q > 0], (0.06, 1.02), dark, glass)
        box((q * 6.0, 0.01, 0.2), (8.0, 0.1, 0.3), dark, 0.01)
    glazing(-10.2, 10.2, 3.05, top, [*xs, -door - 0.045, 0, door + 0.045], (3.1, 4.3), dark, glass)
    surround(steel)
    glass_leaves(steel, pane(shine=0.09))
    for q in (-1, 1):
        for z in (1.78, 1.85):
            box((q * 0.925, 0.0, z), (1.62, 0.004, 0.035), teal, 0)
    # the canopy, and the name standing along its edge
    box((0, -1.0, 3.42), (20.4, 2.1, 0.2), white, 0.03)
    for k in range(120):
        box((-10.1 + k * 0.17, -1.0, 3.29), (0.1, 2.0, 0.06), oak, 0.004)
    box((0, -2.056, 3.355), (20.4, 0.02, 0.05), teal, 0.004)
    for x in (-7.2, -5.4, -3.6, -1.2, 0, 1.2, 3.6, 5.4, 7.2):
        downlight(x, -1.15, 3.262, 20)
    box((0, -1.98, 4.17), (4.7, 0.14, 1.26), navy, 0.03)
    box((0, -2.056, 3.61), (4.5, 0.012, 0.035), lit("#35d0c0", 2.2), 0)
    face = lit("#ffffff", 2.6)
    lettering("RIVERSIDE", (0, -2.07, 4.46), 2.92, face, depth=0.02)
    lettering("INTERNATIONAL", (0, -2.07, 3.95), 2.92, face, depth=0.02)
    glow((0, -2.7, 4.2), (0, -2, 4.2), 3.0, 14, "#dfe9ff", 0.6)
    for x in (-3.35, 3.35, 7.4, -7.4):
        lathe([(0.13, 0), (0.13, 3.3)], (x, -1.75, 0), white)
        lathe([(0.2, 0), (0.2, 0.12), (0.13, 0.14)], (x, -1.75, 0), steel)

    # the roof, tipped up over the front, oak beneath
    box((0, 0.6, 5.44), (24, 4.4, 0.2), white, 0.05, (-0.12, 0, 0))
    for k in range(130):
        box((-11.6 + k * 0.18, 0.6, 5.31), (0.11, 4.3, 0.05), oak, 0.004, (-0.12, 0, 0))
    glow((0, -1.3, 4.9), (0, -0.7, 5.5), 14, 90, "#ffd2a0", 0.4)

    # inside: the hall as the game has it, oak behind white desks, and the board over them
    bright = mat("bright", "#f6f2ea", 0.7)
    box((0, 11.2, 3), (44, 0.2, 6.2), bright, 0)
    for k in range(200):
        box((-18 + k * 0.18, 11.0, 1.75), (0.09, 0.12, 3.5), oak, 0.008)
    box((0, 6, 5.12), (44, 11, 0.08), bright, 0)
    for x in (-12, -7.2, -2.4, 2.4, 7.2, 12):
        for y in (3.0, 6.5, 9.5):
            lathe([(0, 0), (0.55, 0), (0.55, 0.06)], (x, y, 5.0), mat("lamp", "#ffffff", emit=("#ffe3bd", 6)))
            glow((x, y, 4.95), (x, y, 0), 1.0, 190, "#ffd8a4")
    for x in (-10.4, -5.2, 5.2, 10.4):
        lathe([(0.24, 0), (0.24, 4.0), (0.75, 4.95), (0.8, 5.1)], (x, 5.0, 0), bright)
    for x in (-10.5, -6.3, -2.1, 2.1, 6.3, 10.5):
        box((x, 9.2, 0.55), (3.0, 0.7, 1.1), white, 0.03)
        box((x, 8.84, 0.12), (3.0, 0.02, 0.1), teal, 0)
        box((x, 9.1, 1.12), (3.1, 0.85, 0.05), oak, 0.01)
    box((0, 6.0, 2.78), (4.3, 0.16, 1.5), dark, 0.03)
    box((0, 5.91, 2.78), (4.16, 0.01, 1.38), mat("screen", "#0c1830", 0.3, emit=("#12284e", 0.9)), 0)
    for x in (-1.7, 1.7):
        box((x, 6.0, 4.3), (0.04, 0.04, 1.6), steel, 0)
    text("DEPARTURES", (-1.95, 5.89, 3.27), 0.25, lit("#ffffff", 2.6), align="LEFT")
    for k, (when, where, how, colour) in enumerate(FLIGHTS):
        z = 2.93 - k * 0.235
        text(when, (-1.95, 5.89, z), 0.155, lit("#ffc247", 2.4), align="LEFT")
        text(where, (-1.25, 5.89, z), 0.155, lit("#ffffff", 2.0), align="LEFT")
        text(how, (1.98, 5.89, z), 0.155, lit(colour, 2.4), align="RIGHT")
    person("landlord", "phone", (-0.95, 1.2), 24)
    person("influencer", "stand-use", (2.55, 8.2), 180)
    person("gymbro", "wave", (0.9, 1.7), -18)
    person("billpayer", "phone", (3.5, 2.4), -30)
    person("student", "walk", (-4.2, 3.0), 80)
    person("techbro", "idle", (-6.6, 4.0), 30)
    person("musician", "walk", (6.6, 3.2), -80)
    for q in (-1, 1):
        box((q * 5.4, -0.62, 0.24), (2.6, 0.5, 0.48), white, 0.04)
        leaves((q * 5.4, -0.62, 0.44), (2.5, 0.44, 0.5), hedge, 1500, 0.06, 5 + q)

    jet((5.4, 62, 37.6), 9.0, white, teal)
    day(0.85, 4.6, (-0.6, -1.0, 0.85), warm="#ffdfb8")
    sheen(((-5, 1.6), (-2.4, 0.5), (3.5, 1.2), (9, 2.0)), power=0.6)
