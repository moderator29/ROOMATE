"""Travel and open air: the ways in that are seen from a road, a platform or a gate."""

import math

import bpy
from entrance import *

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
    # rows of light, as a board is from across a road: nothing on it can be read
    row = [lit(c, 1.5) for c in ("#ffffff", "#ffc247", "#ffffff", "#7be0a0")]
    box((-1.2, 5.895, 3.27), (1.35, 0.006, 0.11), lit("#ffffff", 1.8), 0.003)
    for k in range(4):
        z = 2.93 - k * 0.235
        for n, (x, wide) in enumerate(((-1.7, 0.34), (-0.75, 0.8 - k % 2 * 0.2), (0.45, 0.5), (1.62, 0.5 + k % 3 * 0.1))):
            box((x, 5.895, z), (wide, 0.006, 0.062), row[(n + (n == 3) * k) % 4 if n != 1 else 0], 0.003)
    person("landlord", "phone", (-0.95, 1.2), 24)
    person("influencer", "stand-use", (2.55, 8.2), 180)
    person("gymbro", "wave", (0.9, 1.7), -18)
    person("billpayer", "phone", (3.5, 2.4), -30)
    person("student", "walk", (-4.2, 3.0), 80)
    person("techbro", "idle", (-6.6, 4.0), 30)
    person("musician", "walk", (6.6, 3.2), -80)
    for q in (-1, 1):
        box((q * 5.4, -0.62, 0.24), (2.6, 0.5, 0.48), white, 0.04)
        leaves((q * 5.4, -0.62, 0.44), (2.5, 0.44, 0.5), hedge, seed=5 + q)

    jet((5.4, 62, 37.6), 9.0, white, teal)
    day(0.85, 4.6, (-0.6, -1.0, 0.85), warm="#ffdfb8")
    sheen(((-5, 1.6), (-2.4, 0.5), (3.5, 1.2), (9, 2.0)), power=0.6)


def carriage(x, start, long, white, green, dark, lamp):
    """A Moss Line train standing along a platform: its side at `x`, going away from us."""
    q = 1 if x > 0 else -1
    box((x + q * 1.35, start + long / 2, 1.75), (2.7, long, 2.9), white, 0.25)
    box((x - q * 0.005, start + long / 2, 2.05), (0.03, long - 0.6, 0.95), dark, 0.01)
    box((x - q * 0.012, start + long / 2, 1.05), (0.03, long - 0.4, 0.14), green, 0)
    for k in range(int(long / 4.2)):
        y = start + 1.6 + k * 4.2
        box((x - q * 0.02, y, 1.62), (0.05, 1.35, 2.2), green, 0.02)
        for e in (-1, 1):
            box((x - q * 0.045, y + e * 0.33, 1.95), (0.02, 0.44, 0.95), lamp, 0.01)


def station():
    """Riverside Central at the blue hour: a great glazed arch, a clock, and the barriers to the trains."""
    look(16.0, -1.85, 12.0)
    opening(3.5, 2.6)
    black = mat("black", "#17191c", 0.4, coat=0.4)
    steel = mat("steel", "#cfd5d8", 0.22, 1)
    blue = mat("blue", "#16305c", 0.3, coat=0.6)
    white = mat("white", "#f2f3f1", 0.4, coat=0.3)
    green = mat("green", "#5aa03c", 0.4, coat=0.3)
    stone = mat("stone", "#d9d4ca", tex="microcement", tile=2.6, bump=0.12)
    joint = mat("joint", "#96918a", 0.9)
    oak = mat("oak", "#c98f58", tex="oak-warm", tile=1.2, bump=0.2)
    dark = mat("train glass", "#26313a", 0.1, coat=1)
    slat = mat("slat", "#dca568", 0.55, noise=30, bump=0.1)
    lamp = mat("train lamp", "#ffe9c6", 0.5, emit=("#ffe3b4", 1.6))
    strip = lit("#fff1dc", 7)
    signal = lit("#7ed05c", 2.2)
    glass, clear = pane(shine=0.13), pane(tint="#dff2ec", shine=0.1)
    flags(-11, 11, -4.2, 40, stone, joint, 1.2, 0.8)
    kerb(-4.2, mat("kerb", "#dcdad4", 0.7), mat("road", "#33373d", 0.55, noise=160, bump=0.4))

    # the arch: a segment of a circle, glazed like a fan
    r, low = 7.4, -0.1

    def rim(x, by=0.0):
        return low + math.sqrt(max(0.0, (r + by) ** 2 - x * x))

    arc = [(x / 10, 0.05, rim(x / 10)) for x in range(-64, 65, 2)]
    me = bpy.data.meshes.new("fan")
    me.from_pydata([(-6.4, 0.05, 3.5), (6.4, 0.05, 3.5), *reversed(arc)], [], [range(len(arc) + 2)])
    me.materials.append(glass)
    link(bpy.data.objects.new("fan", me)).visible_shadow = False
    for by, y, thick, m in ((0.0, 0.0, 0.13, black), (0.12, -0.05, 0.16, black), (0.26, -0.12, 0.1, white)):
        rod([(x / 10, y, rim(x / 10, by)) for x in range(-66, 67, 2)], thick, m)
    for k in range(-5, 6):
        x = k * 1.12
        box((x, 0, (3.5 + rim(x)) / 2), (0.08, 0.2, rim(x) - 3.5), black, 0.006)
    for z in (4.6, 5.7):
        box((0, 0.006, z), (2 * math.sqrt(r * r - (z - low) ** 2), 0.18, 0.06), black, 0.006)
    for q in (-1, 1):
        box((q * 7.6, 0.3, 2.4), (2.4, 0.9, 5.2), stone, 0.04)
        box((q * 7.6, 0.25, 5.05), (2.7, 1.2, 0.2), white, 0.03)

    # the blue band with the name, and the clock over it
    box((0, -0.12, 3.12), (12.8, 0.4, 0.78), blue, 0.03)
    box((0, -0.33, 2.8), (12.6, 0.012, 0.035), signal, 0)
    lettering("RIVERSIDE CENTRAL", (0, -0.33, 3.15), 3.86, lit("#ffffff", 2.4), font="enamel", depth=0.02)
    with placed((0, -0.32, 4.75)):
        tip = (math.pi / 2, 0, 0)
        lathe([(0, 0.05), (0.72, 0.05), (0.78, 0.0), (0.78, -0.14), (0, -0.14)], (0, 0, 0), black, 64, tip)
        lathe([(0, 0.056), (0.68, 0.056)], (0, 0, 0), lit("#fff6e6", 1.9), 64, tip)
        for k in range(12):
            a = k * math.tau / 12
            box((math.sin(a) * 0.58, -0.062, math.cos(a) * 0.58), (0.035, 0.008, 0.12), black, 0, (0, a, 0))
        for a, long, wide in ((-0.95, 0.36, 0.06), (1.1, 0.54, 0.04)):
            box((math.sin(a) * long / 2, -0.074, math.cos(a) * long / 2), (wide, 0.01, long), black, 0.003, (0, a, 0))

    # glazed bays, and the barriers in the middle one
    for q in (-1, 1):
        a, b = sorted((q * 2.35, q * 6.4))
        glazing(a, b, 0.0, 2.73, [q * x for x in (2.4, 3.7, 5.0, 6.35)], (0.06, 1.0, 2.7), black, glass, 0.08, 0.2)
        box((q * 2.06, -0.06, 0.56), (0.42, 1.5, 1.12), steel, 0.08)
        box((q * 2.06, -0.82, 0.86), (0.26, 0.02, 0.2), signal, 0.01)
        box((q * 2.06, -0.06, 1.13), (0.36, 1.3, 0.03), black, 0.01)
        c = q * 0.875
        box((c, 0, 0.82), (1.73, 0.03, 1.36), clear, 0.02)
        for z in (0.14, 1.51):
            box((c, 0, z), (1.73, 0.05, 0.05), steel, 0.02)
        box((c, -0.02, 1.0), (1.65, 0.006, 0.09), green, 0)

    # the hall behind the side bays: oak, two ticket machines, a bench and green
    for q in (-1, 1):
        for k in range(26):
            box((q * (2.75 + k * 0.15), 3.1, 1.36), (0.085, 0.08, 2.72), slat, 0.006)
        box((q * 4.7, 3.2, 1.36), (4.0, 0.08, 2.72), white, 0)
        for x in (3.3, 4.15):
            box((q * x, 2.6, 0.85), (0.6, 0.5, 1.7), blue, 0.04)
            box((q * x, 2.34, 1.2), (0.4, 0.02, 0.36), lit("#bfe6ff", 1.8), 0.02)
            box((q * x, 2.34, 0.82), (0.3, 0.02, 0.06), signal, 0.01)
        prop("kit-luxe-palm-potted", (q * 5.7, 2.4, 0), 0, 2.0)
        for x in (3.2, 5.2):
            glow((q * x, 1.4, 2.7), (q * x, 2.2, 0), 0.9, 75, "#ffdcae")

    # the platform between two trains
    for q in (-1, 1):
        carriage(q * 2.85, 3.4, 34, white, green, dark, lamp)
        box((q * 2.55, 20, 0.004), (0.3, 34, 0.012), mat("edge", "#f0bf3c", 0.6), 0)
        for y in range(4, 38, 2):
            box((q * 1.25, y, 5.05), (0.1, 1.9, 0.05), strip, 0)
        lamp_post(q * 4.4, -2.6, 3.4, black)
        glow((q * 4.4, -2.6, 3.3), (q * 4.4, -2.0, 0), 0.4, 60, "#ffd49a")
    for k in range(48):
        box((-5.9 + k * 0.25, 19, 5.25), (0.16, 36, 0.06), oak, 0)
    box((0, 19, 5.4), (13, 36, 0.1), black, 0)
    for y in (6, 13, 20, 27):
        lathe([(0.12, 0), (0.12, 5.2)], (0, y, 0), white)
        glow((0, y - 2.5, 5.0), (0, y - 2.5, 0), 3.2, 330, "#ffe2b6", 1.4)
        for q in (-1, 1):
            box((q * 1.15, y - 1.2, 3.5), (1.5, 0.08, 0.42), blue, 0.02)
            box((q * 1.15 - 0.55, y - 1.245, 3.5), (0.26, 0.01, 0.26), signal, 0.02)
            box((q * 1.15 + 0.16, y - 1.245, 3.5), (0.85, 0.01, 0.07), lit("#ffffff", 1.2), 0)
    glow((0, 1.5, 5.6), (0, 0.5, 4), 7, 300, "#ffe0b4", 1.2)
    person("freeloader", "phone", (-0.85, 2.4), 24)
    person("billpayer", "walk", (0.8, 3.6), 170)
    person("student", "walk", (0.7, 8.5), 175)
    person("bosslady", "idle", (-1.3, 8.0), -60)
    heaven("#1c3c86", "#c79ab4", 1.0, 0.0, 0.42, "#8f86bd")


def saltmere():
    """The way onto the sand: a timber gateway on the boardwalk, blue louvred gates, the sea behind."""
    look(13.0, -1.5, 10.0, 2.0)
    opening(2.4, 1.12, 2, "swing")
    wood = mat("wood", "#e9d9ba", 0.8, noise=26, bump=0.35)
    plank = mat("plank", "#cdab7c", 0.85, noise=30, bump=0.4)
    paint = mat("paint", "#2aa7b5", 0.45, coat=0.3)
    white = mat("white", "#fbf8f0", 0.5, coat=0.3)
    coral, yellow = mat("coral", "#ee6f57", 0.6), mat("yellow", "#f6c14b", 0.6)
    rope = mat("rope", "#cdb489", 0.95, noise=200, bump=0.6)
    sand = mat("sand", "#f0d6a2", 0.95, noise=9, bump=0.5)
    marram = mat("marram", "#9fae5e", 0.7)
    brass = mat("brass", "#d9a441", 0.25, 1)
    box((0, 14, -0.13), (60, 48, 0.1), sand, 0)
    for k in range(70):
        box((0, -8 + k * 0.29, 0.0), (3.0, 0.25, 0.06), plank, 0.01)
    # water, and the line where it breaks
    box((0, 123, -0.1), (400, 200, 0.1), mat("water", "#0f92bd", 0.6, noise=1.4, bump=0.5, coat=0.1), 0)
    for y, thick in ((22.8, 0.2), (25.5, 0.09), (30, 0.08)):
        rod([(x, y + math.sin(x * 0.35 + y) * 0.5, -0.04) for x in range(-40, 41, 2)], thick, white, True)

    # the gateway
    for q in (-1, 1):
        x = q * 1.38
        box((x, 0, 1.85), (0.26, 0.26, 3.7), wood, 0.03)
        box((x, 0, 3.74), (0.36, 0.36, 0.08), white, 0.02)
        lathe([(0, 0.24), (0.08, 0.17), (0.11, 0.09), (0.07, 0), (0, 0)], (x, 0, 3.78), paint)
        for z in (0.35, 0.42):
            lathe([(0.19, 0), (0.19, 0.05)], (x, 0, z), rope, 4, (0, 0, math.pi / 4))
    box((0, -0.02, 3.5), (3.26, 0.16, 0.14), wood, 0.02)
    box((0, -0.02, 2.48), (2.7, 0.14, 0.12), wood, 0.02)
    box((0, -0.06, 2.98), (2.6, 0.09, 0.76), paint, 0.03)
    for z in (2.66, 3.3):
        box((0, -0.112, z), (2.44, 0.01, 0.025), white, 0)
    lettering("SALTMERE", (0, -0.115, 2.98), 2.28, white, font="round", depth=0.03)
    slatted_leaves(paint, brass, 0.075, 0.03)
    # a ring on the post, flags from post to dune
    with placed((1.38, -0.2, 1.95)):
        turns = [k * math.tau / 16 for k in range(17)]
        ring = [(0.25 + 0.07 * math.cos(a), 0.07 * math.sin(a)) for a in turns]
        lathe(ring, (0, 0, 0), white, 48, (math.pi / 2, 0, 0))
        for k in range(4):
            a = math.pi / 4 + k * math.pi / 2
            at = (math.cos(a) * 0.27, 0, math.sin(a) * 0.27)
            box(at, (0.17, 0.165, 0.1), coral, 0.03, (0, math.pi / 2 - a, 0))
    tones = (coral, yellow, white, paint)
    for q in (-1, 1):

        def line(t, q=q):
            return (q * (1.6 + t * 0.6), -0.01, 3.6 - 0.1 * t - 0.35 * math.sin(t / 9 * math.pi))

        rod([line(k) for k in range(10)], 0.008, rope)
        for k in range(1, 18):
            cutout([(-0.11, 0), (0.11, 0), (0, -0.27)], line(k / 2), 0.006, tones[k % 4])
        for k in range(5):
            x = q * (2.6 + k * 1.15)
            box((x, 0.1, 0.45), (0.13, 0.13, 1.1), wood, 0.02)
            for z in (0.85, 0.5) if k else ():
                rod([(x - q * 1.15 * (1 - t / 6), 0.1, z - 0.4 * (t / 6) * (1 - t / 6)) for t in range(7)], 0.022, rope)
    pick = random.Random(4)
    for k in range(46):
        x, y = (1 if k % 2 else -1) * pick.uniform(2.2, 7.5), pick.uniform(-2.8, 2.4)
        for _ in range(9):
            a, long = pick.uniform(0, math.tau), pick.uniform(0.3, 0.7)
            c, s = math.cos(a) * long, math.sin(a) * long
            rod([(x, y, -0.1), (x + c * 0.1, y, long * 0.6), (x + c * 0.4, y + s * 0.4, long)], 0.007, marram, True)
    # the beach: umbrellas, loungers, the bar with its striped blind, palms
    spots = ((-1.55, 13, coral), (1.8, 11, yellow), (4.6, 15, paint), (-4.8, 16, yellow), (8, 14, coral))
    for x, y, tone in spots:
        lathe([(0.03, 0), (0.03, 2.2)], (x, y, 0), white, 12)
        lathe([(1.25, 0), (0.7, 0.36), (0, 0.5)], (x, y, 1.75), tone, 8)
        box((x + 0.9, y - 0.4, 0.28), (0.62, 1.7, 0.08), white, 0.03)
        box((x + 0.9, y + 0.55, 0.52), (0.62, 0.62, 0.08), white, 0.03, (0.8, 0, 0))
    for x, y, tall, seed in ((-3.3, 9.5, 5.6, 1), (3.6, 13, 6.4, 2), (-6.4, 12, 6.0, 3), (7.2, 10, 5.4, 4)):
        palm(x, y, tall, seed, -0.1 if x > 0 else 0.1)
    with placed((-5.4, 5.6, 0), 14):
        box((0, 0.8, 1.2), (2.9, 1.6, 2.4), wood, 0.02)
        box((0, -0.02, 1.62), (2.4, 0.06, 1.0), mat("bar", "#6d4b33", 0.8), 0)
        box((0, -0.18, 1.08), (2.7, 0.5, 0.08), white, 0.02)
        box((0, 0.7, 2.5), (3.3, 2.3, 0.14), wood, 0.02)
        awning(0, 2.9, 2.42, -0.05, paint, white, 0.9, 0.35)
    for x, tone, turn in ((3.2, yellow, 0.1), (3.75, coral, -0.06), (4.3, paint, 0.05)):
        board = [(0, 0), (0.17, 0.25), (0.26, 0.8), (0.27, 1.3), (0.18, 1.85), (0, 2.2)]
        lathe(board, (x, -0.35, 0.02), tone, 32, (0.12, turn, 0)).scale = (1, 0.13, 1)
    person("influencer", "idle", (0.5, 5.6), -14)
    person("gymbro", "wave", (-0.55, 7.4), 12)
    day(1.0, 5.0, (-0.6, -0.8, 0.95), "#2f86dc", "#cfeaf6", "#fff0cf")


def jet_bridge():
    """The end of the glass bridge: the aircraft's white side, its own rounded door, the sky over it."""
    look(10.5, -1.35, 8.0, 1.5)
    opening(1.12, 2.02, 1, "slide")
    skin = mat("skin", "#f4f6f7", 0.25, coat=0.7)
    navy, gold = mat("navy", "#1b1464", 0.35, coat=0.5), mat("gold", "#f2b33a", 0.35, 0.6)
    steel, dark = mat("steel", "#c5ccd0", 0.25, 1), mat("dark", "#23282d", 0.6)
    rubber = mat("rubber", "#2b3035", 0.8)
    deck = mat("deck", "#3c4a5c", 0.95, noise=220, bump=0.5)
    panes = mat("cabin", "#ffe9c6", 0.4, emit=("#ffe6bd", 1.0))
    glass = pane(shine=0.1)
    light = lit("#fff6e6", 6)
    # the fuselage: a long round body lying across the end of the bridge
    r, middle, deep = 2.25, 1.35, 2.25
    lathe([(r, -30), (r, 22), (r * 0.93, 26), (r * 0.7, 30), (0, 34)], (0, deep, middle), skin, 96, (0, math.pi / 2, 0))

    def face(z):
        """How far off the body's side is at this height."""
        return deep - math.sqrt(max(0.0, r * r - (z - middle) ** 2))

    for z0, z1, m in ((0.05, 0.42, navy), (0.44, 0.5, gold)):
        steps = 6
        for k in range(steps):
            z = z0 + (z1 - z0) * (k + 0.5) / steps
            box((0, face(z) - 0.004, z), (60, 0.02, (z1 - z0) / steps + 0.012), m, 0)
    for k in range(-16, 17):
        x = k * 0.62
        if abs(x) > 1.2:
            cutout(rounded(0.3, 0.42, 0.13), (x, face(1.75) - 0.012, 1.75), 0.03, dark)
            cutout(rounded(0.23, 0.35, 0.1), (x, face(1.75) - 0.03, 1.75), 0.02, panes)
    # its door: a rounded plug with its own small window and handle
    width, height, *_ = view.door
    near = face(1.0)
    cutout(rounded(width + 0.2, height + 0.18, 0.3), (0, near - 0.02, height / 2), 0.06, dark)
    cutout(rounded(width, height, 0.24), (0, near - 0.05, height / 2), 0.06, skin)
    cutout(rounded(0.3, 0.42, 0.13), (0, near - 0.082, 1.5), 0.02, dark)
    cutout(rounded(0.23, 0.35, 0.1), (0, near - 0.094, 1.5), 0.02, panes)
    box((0.26, near - 0.1, 1.02), (0.3, 0.05, 0.07), steel, 0.02)
    box((0, near - 0.083, 0.3), (width - 0.02, 0.008, 0.26), navy, 0)
    box((0, near - 0.083, 0.47), (width - 0.02, 0.008, 0.06), gold, 0)
    # the bridge: a floor, ribs of steel, glass sides and roof, and the soft collar round the door
    box((0, -4.1, -0.05), (3.6, 8.0, 0.1), deck, 0)
    box((0, -0.22, 0.012), (1.5, 0.34, 0.03), steel, 0.01)
    for y in (-0.35, -0.5, -0.65):
        half = 1.32 - (y + 0.65) * 0.3
        rod([(-half, y, 0), (-half, y, 2.35), (-half + 0.25, y, 2.62), (half - 0.25, y, 2.62), (half, y, 2.35), (half, y, 0)], 0.075, rubber)
    # the airline's board over the way in, its crown beside the name
    box((0, -0.78, 2.84), (2.36, 0.1, 0.46), navy, 0.05)
    box((0, -0.835, 2.635), (2.24, 0.01, 0.025), gold, 0)
    lettering("ROOMATE", (0.17, -0.835, 2.86), 1.62, lit("#ffffff", 1.6), depth=0.012)
    crown = [(-0.13, -0.08), (0.13, -0.08), (0.17, 0.1), (0.075, 0.02), (0, 0.14), (-0.075, 0.02), (-0.17, 0.1)]
    cutout(crown, (-0.88, -0.84, 2.85), 0.012, gold)
    for k in range(5):
        y = -0.9 - k * 1.35
        for q in (-1, 1):
            box((q * 1.72, y, 1.5), (0.09, 0.12, 3.0), steel, 0.01)
        box((0, y, 3.02), (3.55, 0.12, 0.1), steel, 0.01)
    for q in (-1, 1):
        for z in (0.12, 1.0, 2.95):
            box((q * 1.72, -4.2, z), (0.07, 6.8, 0.07), steel, 0.01)
        box((q * 1.6, -4.2, 0.95), (0.05, 6.8, 0.05), gold, 0.02)
        box((q * 0.95, -3.8, 2.99), (0.1, 5.6, 0.03), light, 0)
    glow((0, -1.8, 2.9), (0, 0.6, 1.0), 1.6, 70, "#fff1dc", 0.6)
    # the apron and the terminal's far wing
    box((0, 60, -3.2), (300, 200, 0.1), mat("apron", "#b9babb", 0.85, noise=12, bump=0.1), 0)
    person("server", "idle", (-0.9, -1.0), 16)
    sheen(((-3, 0.6), (3.4, 0.9)), power=0.4)
    day(0.75, 2.9, (-0.75, -0.6, 0.9))
