"""Nights out, the hotel, showrooms and lettings."""

import math
import random

import bpy
from entrance import *

PLUM, BRASS, CREAM = "#3d2c5e", "#c9a96e", "#f2e2b1"  # the hotel's own, `OVERNIGHT_COLOURS`


# ---------------------------------------------------------------- what these places share


def curved(radius, middle, z0, z1, m, a0=0.0, a1=360.0, thick=0.0, seg=64):
    """A standing piece of a drum: degrees run from the right, 270 faces the street."""
    v, f = [], []
    rings = [radius] if not thick else [radius, radius - thick]
    for k in range(seg + 1):
        a = math.radians(a0 + (a1 - a0) * k / seg)
        for r in rings:
            for z in (z0, z1):
                v.append((middle[0] + r * math.cos(a), middle[1] + r * math.sin(a), z))
    n = 2 * len(rings)
    for k in range(seg):
        a, b = k * n, (k + 1) * n
        f.append((a, b, b + 1, a + 1))
        if thick:
            f += [(a + 2, a + 3, b + 3, b + 2), (a + 1, b + 1, b + 3, a + 3), (a, a + 2, b + 2, b)]
    me = bpy.data.meshes.new("curved")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = not thick
    return link(bpy.data.objects.new("curved", me))


def slab(points, y0, y1, m):
    """A flat shape, `points` as (x, z), given the depth from y0 to y1."""
    n = len(points)
    v = [(x, y0, z) for x, z in points] + [(x, y1, z) for x, z in points]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    f += [(k, n + k, n + (k + 1) % n, (k + 1) % n) for k in range(n)]
    me = bpy.data.meshes.new("slab")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    return link(bpy.data.objects.new("slab", me))


def checks(x0, x1, y0, y1, one, two, size=0.6, z=0.0):
    """A floor of two marbles, square by square."""
    for m, odd in ((one, 0), (two, 1)):
        v, f = [], []
        for i in range(math.ceil((x1 - x0) / size)):
            for j in range(math.ceil((y1 - y0) / size)):
                if (i + j) % 2 == odd:
                    a, b, n = x0 + i * size, y0 + j * size, len(v)
                    v += [(a, b, z), (a + size, b, z), (a + size, b + size, z), (a, b + size, z)]
                    f.append((n, n + 1, n + 2, n + 3))
        me = bpy.data.meshes.new("checks")
        me.from_pydata(v, [], f)
        me.materials.append(m)
        link(bpy.data.objects.new("checks", me))


def ball(at, r, m, squash=1.0):
    ring = [(max(0.0, math.sin(math.pi * k / 16)) * r, -math.cos(math.pi * k / 16) * r * squash) for k in range(17)]
    return lathe(ring, at, m, 32)


def courses(x0, x1, z0, z1, y, stone, joint, tall=0.55, long=1.25, gap=0.014, deep=0.3):
    """Dressed stone: whole blocks, every other course shifted."""
    box(((x0 + x1) / 2, y + deep / 2 + 0.02, (z0 + z1) / 2), (x1 - x0, deep, z1 - z0), joint, 0)
    rows = max(1, round((z1 - z0) / tall))
    each = (z1 - z0) / rows
    for row in range(rows):
        x = x0 - (long / 2 if row % 2 else 0)
        while x < x1 - 0.02:
            a, b = max(x, x0), min(x + long, x1)
            if b - a > 0.05:
                box(((a + b) / 2, y + 0.03, z0 + each * (row + 0.5)), (b - a - gap, 0.06, each - gap), stone, 0.01)
            x += long


def lit_block(x, y, wide, floors, wall, panes, ledge, each=3.3, bay=2.2, deep=10, seed=1, odds=0.5):
    """A tall building a street or two away; `panes` is (lit, dark)."""
    pick = random.Random(seed)
    high = floors * each
    box((x, y + deep / 2, high / 2), (wide, deep, high), wall, 0)
    n = int(wide / bay)
    for r in range(floors + 1):
        box((x, y - 0.1, r * each), (wide + 0.3, 0.3, 0.25), ledge, 0)
    for r in range(floors):
        for k in range(n):
            c = x + (k - (n - 1) / 2) * bay
            m = panes[0] if pick.random() < odds else panes[1]
            box((c, y - 0.05, r * each + each * 0.52), (bay * 0.62, 0.2, each * 0.62), m, 0)


# ---------------------------------------------------------------- The Overnight


def suitcase(x, y, z, size, m, metal, turn=0):
    """A hard case standing up: ribs and a handle."""
    w, d, h = size
    with placed((x, y, z), turn):
        box((0, 0, h / 2), (w, d, h), m, 0.035)
        for k in (-2, -1, 0, 1, 2):
            box((k * w / 5, -d / 2, h / 2), (0.018, 0.012, h * 0.86), m, 0.004)
        box((0, 0, h + 0.05), (w * 0.34, 0.025, 0.02), metal, 0.006)
        for q in (-1, 1):
            box((q * w * 0.16, 0, h + 0.022), (0.018, 0.02, 0.06), metal, 0.004)


def trolley(x, y, brass, red, turn=0):
    """A bell cart: brass hoops over a red deck."""
    tyre = mat("tyre", "#23211f", 0.8)
    with placed((x, y, 0), turn):
        box((0, 0, 0.2), (1.05, 0.55, 0.05), red, 0.02)
        box((0, 0, 0.17), (1.09, 0.59, 0.035), brass, 0.01)
        for d in (-0.24, 0.24):
            bend = [math.pi - math.pi * k / 16 for k in range(17)]
            hoop = [(0.5 * math.cos(t), d, 1.25 + 0.42 * math.sin(t)) for t in bend]
            rod([(-0.5, d, 0.2), *hoop, (0.5, d, 0.2)], 0.017, brass)
            for q in (-1, 1):
                wheel = [(0, -0.03), (0.075, -0.03), (0.075, 0.03), (0, 0.03)]
                lathe(wheel, (q * 0.4, d, 0.078), tyre, 24, (math.pi / 2, 0, 0))
        rod([(0, -0.24, 1.67), (0, 0.24, 1.67)], 0.017, brass)


def overnight():
    """The Overnight at dusk: a plum canopy to the kerb, a brass drum of revolving doors, the tower behind."""
    look(15.0, -1.7)
    opening(2.36, 2.5)
    front = 1.37  # the wall stands behind the drum's nose
    stone, joint = mat("stone", "#e4dccb", 0.75, noise=40, bump=0.12), mat("joint", "#a99f8c", 0.9)
    bronze, brass = mat("bronze", "#3e3a35", 0.38, 0.6), mat("brass", "#dfc878", 0.24, 1)
    plum = mat("plum", PLUM, 0.6, sheen=0.4)
    glass = pane(shine=0.1)
    paving = mat("paving", "#cfc8bb", tex="microcement", tile=3.0, bump=0.1)
    line = mat("line", "#8d877b", 0.9)
    teal, sage = mat("teal", "#4f7a72", 0.85), mat("sage", "#7f8f7f", 0.25, coat=0.4)
    marble = mat("marble", "#ece4d4", 0.22, coat=0.4)
    red, gold = mat("carpet", "#7d2420", 0.95, sheen=0.15, noise=500, bump=0.3), mat("border", "#d8b46c", 0.85)
    hedge = mat("box tree", "#4d7a45", 0.55)

    # the pavement, the carpet across it, the kerb
    ground(paving, -4.0)
    box((0, 0.75, -0.05), (40, 1.5, 0.1), paving, 0)
    for k in range(-8, 9):
        box((k * 1.2, -1.3, 0.0), (0.014, 5.4, 0.004), line, 0)
    for y in (0.2, -1.0, -2.2, -3.4):
        box((0, y, 0.0), (40, 0.014, 0.0044), line, 0)
    kerb(-4.0, mat("kerb", "#d8d2c6", 0.7, noise=60, bump=0.1), mat("road", "#33343b", 0.45, noise=160, bump=0.35))
    box((0, -1.98, 0.008), (1.92, 3.9, 0.016), gold, 0.004)
    box((0, -1.98, 0.011), (1.74, 3.72, 0.016), red, 0.004)

    # the front: dressed stone, bronze windows, a cornice
    wide = 8.6
    for q in (-1, 1):
        for near, far, long in ((1.36, 2.75, 1.25), (5.55, 6.25, 0.7)):
            courses(*sorted((q * near, q * far)), 0, 4.75, front, stone, joint, long=long)
        for c in (4.15, 7.65):
            a, b = sorted((q * (c - 1.4), q * (c + 1.4)))
            courses(a, b, 3.65, 4.75, front, stone, joint)
            courses(a, b, 0, 0.55, front, stone, joint)
            stands = (a + 0.04, a + 0.95, b - 0.95, b - 0.04)
            glazing(a, b, 0.55, 3.65, stands, (0.59, 2.85, 3.61), bronze, glass, 0.07, 0.16, front + 0.1)
            box((q * c, front - 0.05, 0.56), (2.95, 0.26, 0.09), stone, 0.015)
            leaves((q * c, front - 0.32, 0.34), (2.6, 0.36, 0.42), hedge, 1300, 0.055, int(c * 3) + q)
            box((q * c, front - 0.34, 0.19), (2.7, 0.44, 0.38), bronze, 0.02)
        for x in (2.75, 5.9):
            glow((q * x, front - 0.35, 0.1), (q * x, front - 0.1, 4), 0.3, 40, "#ffcf94")
    courses(-1.36, 1.36, 2.95, 4.75, front, stone, joint)
    box((0, front - 0.12, 4.82), (2 * wide, 0.5, 0.16), stone, 0.03)
    box((0, front - 0.02, 5.05), (2 * wide, 0.34, 0.36), stone, 0.02)
    box((0, front - 0.06, 5.26), (2 * wide, 0.44, 0.07), brass, 0.02)

    # the crest: three steps of plum with a brass edge, and the name
    for half, top, y in ((2.13, 5.84, 0.0), (1.3, 6.24, 0.05), (0.62, 6.48, 0.1)):
        box((0, front - 0.32 + y, (4.72 + top) / 2), (2 * half + 0.1, 0.24, top - 4.72 + 0.1), brass, 0.02)
        box((0, front - 0.42 + y, (4.72 + top) / 2), (2 * half, 0.1, top - 4.72), plum, 0.01)
    face = mat("name", "#ffe9b8", 0.3, 0.3, emit=("#ffdf9c", 1.7))
    halo("OVERNIGHT", (0, front - 0.52, 5.2), 3.86, face, "#ffb95e", 5, "deco")
    lettering("THE", (0, front - 0.5, 6.04), 0.62, face, None, "deco")
    for q in (-1, 1):
        box((q * 0.78, front - 0.4, 6.04), (0.6, 0.02, 0.028), brass, 0.004)

    # the canopy to the kerb
    out, half, low, rise = -2.6, 1.56, 3.02, 0.72
    turns = [math.pi * k / 24 for k in range(25)]
    arc = [(half * math.cos(t), low + 0.12 + rise * math.sin(t)) for t in turns]
    slab([(half, low), *arc, (-half, low)], out, front, plum)
    box((0, out - 0.025, low + 0.05), (2 * half - 0.04, 0.05, 0.1), brass, 0.01)
    rod([(x, out - 0.02, z) for x, z in arc], 0.035, brass)
    for k in range(1, 12):
        c, s = math.cos(math.pi * k / 12), math.sin(math.pi * k / 12)
        far = (1.42 * c, out - 0.015, low + 0.13 + (rise - 0.08) * s)
        rod([(0.3 * c, out - 0.015, low + 0.13 + 0.2 * s), far], 0.011, brass)
    rod([(0.3 * math.cos(t), out - 0.015, low + 0.13 + 0.2 * math.sin(t)) for t in turns], 0.02, brass)
    soffit = mat("soffit", "#fff1cf", 0.6, emit=("#ffe0a0", 1.3))
    box((0, (out + front) / 2, low - 0.012), (2 * half - 0.16, front - out - 0.1, 0.02), soffit, 0)
    lamp = mat("lamp", "#ffffff", emit=("#ffe6b8", 12))
    for y in (-2.1, -1.2, -0.3):
        for x in (-0.95, 0, 0.95):
            lathe([(0, 0), (0.06, 0)], (x, y, low - 0.03), lamp, 24)
    glow((0, -1.2, low - 0.06), (0, -1.2, 0), 2.6, 170, "#ffdba2", 2.6)
    post = [(0.11, 0), (0.11, 0.05), (0.05, 0.12), (0.034, 0.16), (0.034, low - 0.1), (0.07, low - 0.03), (0.07, low)]
    for q in (-1, 1):
        lathe(post, (q * 1.44, out + 0.12, 0), brass, 32)

    # the drum: brass above and below, curved glass, the wings within
    r, c = 1.32, (0, front)
    curved(r + 0.05, c, 2.5, 2.98, brass, 180, 360, 0.1)
    for z in (2.56, 2.9):
        curved(r + 0.075, c, z, z + 0.035, brass, 180, 360, 0.05)
    lathe([(0, 0), (r, 0)], (0, front, 2.52), mat("drum top", "#fff0cf", 0.6, emit=("#ffe0a6", 0.8)))
    lathe([(0, 0.012), (r + 0.06, 0.012), (r + 0.08, 0)], (0, front, 0), brass, 64)
    lathe([(0, 0.016), (r - 0.1, 0.016)], (0, front, 0), mat("well", "#3a2f2b", 0.95, noise=300, bump=0.6), 64)
    curved(r, c, 0.2, 2.43, glass, 181, 359)
    for z0, z1 in ((0.0, 0.2), (2.43, 2.5)):
        curved(r + 0.02, c, z0, z1, brass, 181, 359, 0.05)
    for a in (181, 226, 268.6, 271.4, 314, 359):
        curved(r + 0.025, c, 0.0, 2.5, brass, a - 1.35, a + 1.35, 0.06, 4)
    for x in (-0.15, 0.15):
        rod([(x, front - r - 0.1, 0.85), (x, front - r - 0.1, 1.75)], 0.018, brass)
        for z in (0.95, 1.65):
            rod([(x, front - r - 0.1, z), (x, front - r + 0.03, z)], 0.012, brass)
    lathe([(0.05, 0), (0.05, 2.5)], (0, front, 0), brass, 24)
    for a in (35, 125, 215, 305):
        t = math.radians(a)
        n = (math.cos(t), math.sin(t))
        for d in (r - 0.1, 0.1):
            box((n[0] * d, front + n[1] * d, 1.25), (0.05, 0.045, 2.44), brass, 0.006, (0, 0, t))
        for z, h in ((0.12, 0.2), (2.42, 0.08), (1.05, 0.05)):
            box((n[0] * r / 2, front + n[1] * r / 2, z), (r - 0.2, 0.04, h), brass, 0.006, (0, 0, t))

    # either side of it: lamps on the stone, box trees in brass tubs
    lantern = mat("lantern", "#fff2d8", 0.5, emit=("#ffd894", 7))
    for q in (-1, 1):
        x = q * 1.86
        box((x, front - 0.04, 2.35), (0.2, 0.08, 0.86), brass, 0.02)
        lathe([(0.075, 0), (0.09, 0.03), (0.09, 0.66), (0.075, 0.69)], (x, front - 0.14, 2.01), lantern, 32)
        for z in (1.96, 2.7):
            lathe([(0, 0), (0.115, 0), (0.115, 0.04), (0.06, 0.07), (0, 0.075)], (x, front - 0.14, z), brass, 32)
        glow((x, front - 0.5, 2.4), (x, front, 2.4), 0.5, 26, "#ffcf8c", 1.0)
        lathe([(0, 0), (0.24, 0), (0.29, 0.44), (0.26, 0.44), (0, 0.4)], (x, front - 0.62, 0), brass, 40)
        lathe([(0.028, 0.4), (0.022, 0.9)], (x, front - 0.62, 0), mat("stem", "#5a4433", 0.9), 12)
        leaves((x, front - 0.62, 0.4), (0.46, 0.46, 0.14), hedge, 260, 0.045, 5 + q)
        leaves((x, front - 0.62, 0.82), (0.6, 0.6, 0.58), hedge, 900, 0.05, 9 + q)

    # inside: teal walls over two marbles, globes, the long desk
    box((0, front + 0.09, -0.05), (40, 0.1, 0.1), marble, 0)
    checks(-18, 18, front + 0.1, 14.8, marble, sage)
    back = 13.0
    timber = mat("beam", "#6b4226", 0.6)
    box((0, back, 2.4), (46, 0.2, 4.8), teal, 0)
    box((0, back - 0.12, 0.12), (46, 0.06, 0.24), timber, 0)
    box((0, (back + front) / 2, 4.6), (46, back - front, 0.1), mat("ceiling", "#e3d3b4", 0.9), 0)
    for y in (3.6, 6.2, 8.8, 11.4):
        box((0, y, 4.38), (46, 0.3, 0.34), timber, 0.02)
    flute = mat("fluting", "#f3ecdd", 0.5)
    box((0.4, 10.9, 0.5), (6.6, 0.9, 1.0), marble, 0.03)
    for k in range(44):
        box((-2.84 + k * 0.15, 10.42, 0.5), (0.07, 0.04, 0.86), flute, 0.012)
    box((0.4, 10.85, 1.03), (6.8, 1.06, 0.07), mat("desk top", "#2b2f2e", 0.25, coat=0.6), 0.015)
    box((0.4, 10.4, 0.06), (6.7, 0.04, 0.08), brass, 0)
    glow((0, back - 1.6, 4.1), (0, back, 1.8), 20, 420, "#ffe6c4", 0.4)
    prop("kit-luxe-chandelier-ring", (0, 8.6, 2.2), 0, scale=1.5)
    globe = mat("globe", "#fff3dc", 0.4, emit=("#ffe2b0", 5))
    for x, y, z in ((-1.0, 5, 2.3), (1.25, 7, 2.45), (-4, 5.2, 3), (4.6, 5, 3), (-8, 6, 3), (8.4, 6, 3), (-5.6, 9.4, 3), (5.9, 9.4, 3), (-11, 7, 3), (11.4, 7, 3)):
        ball((x, y, z), 0.21, globe)
        lathe([(0, 0), (0.05, 0), (0.05, 0.07), (0.012, 0.08), (0.012, 2.2)], (x, y, z + 0.2), brass, 16)
        glow((x, y, z - 0.24), (x, y, 0), 0.5, 200, "#ffdcae")
    prop("kit-luxe-sofa-curved-boucle", (-5.0, 7.2, 0))
    prop("ph-modern-coffee-table-01", (-4.9, 5.4, 0))
    prop("kit-luxe-palm-potted", (-3.0, 3.6, 0), 20, 2.0)
    prop("kit-luxe-plant-bird-of-paradise", (6.0, 3.8, 0), 40, 2.1)
    prop("rm-armchair-boucle", (4.3, 5.8, 0), -40, 0.85)
    prop("kit-luxe-palm-bamboo-planter", (-7.6, 3.4, 0))
    # the key rack behind the clerk, lit, every hook with its key
    box((0, back - 0.14, 1.95), (3.5, 0.1, 1.5), brass, 0.03)
    box((0, back - 0.2, 1.95), (3.34, 0.06, 1.34), mat("rack", "#ffe6b4", 0.7, emit=("#ffd48e", 1.1)), 0.01)
    for k in range(10):
        box((-1.67 + k * 0.371, back - 0.27, 1.95), (0.04, 0.1, 1.34), timber, 0)
    for k in range(5):
        box((0, back - 0.265, 1.28 + k * 0.335), (3.34, 0.09, 0.035), timber, 0)
    for k in range(36):
        if k % 5 != 2:
            box((-1.485 + k % 9 * 0.371, back - 0.27, 1.4 + k // 9 * 0.335), (0.07, 0.03, 0.13), brass, 0.01)
    person("bosslady", "idle", (0.77, 11.75, 0.62))
    person("influencer", "walk", (-0.66, 4.6), 15)
    person("rider", "idle", (4.9, 4.2), 40)
    person("landlord", "phone", (-5.2, 4.4), 60)

    # at the kerb: the bell cart, and the caretaker who minds it
    trolley(3.15, -0.5, brass, red, -14)
    suitcase(2.98, -0.52, 0.24, (0.5, 0.26, 0.68), mat("case one", "#3f6f9a", 0.5, coat=0.3), brass, -14)
    suitcase(3.4, -0.62, 0.24, (0.34, 0.24, 0.5), mat("case two", "#c8553d", 0.5, coat=0.3), brass, -8)
    person("caretaker", "idle", (-2.95, -0.75), 24)
    for q in (-1, 1):
        for x in (4.4, 5.4, 6.4):
            lathe([(0.1, 0), (0.1, 0.03), (0.065, 0.06), (0.065, 0.84), (0, 0.86)], (q * x, -3.45, 0), bronze, 32)
            lathe([(0.068, 0.72), (0.072, 0.74), (0.072, 0.78), (0.068, 0.8)], (q * x, -3.45, 0), brass, 32)

    # the hotel's own tower and its neighbours
    shell, ledge = mat("far stone", "#a99fa6", 0.9), mat("far ledge", "#c9bdb8", 0.9)
    panes = (mat("far lit", "#ffd9a0", 0.6, emit=("#ffc878", 1.7)), mat("far dark", "#3b4668", 0.15, coat=1))
    lit_block(0, 60, 15.4, 11, shell, panes, ledge, 3.05, deep=12, seed=4, odds=0.7)
    lit_block(0, 62, 8.8, 12, shell, panes, ledge, 3.08, deep=8, seed=6, odds=0.75)
    dusky = [mat(f"block {k}", c, 0.95) for k, c in enumerate(("#6b6480", "#7b6a7c", "#5b5c7c"))]
    for k, (x, w, n) in enumerate(((-22, 13, 8), (-38, 15, 9), (21, 12, 7), (36, 16, 10), (-54, 14, 8), (54, 14, 8))):
        lit_block(x, 66 + k, w, n, dusky[k % 3], panes, dusky[(k + 1) % 3], bay=2.3, seed=20 + k, odds=0.35)

    heaven("#1f3f8c", "#f2b49a", 0.8, 0.0, 0.5, "#d9a0b4", 0.12)
    sheen(((-4, 1.2), (3.0, 0.8), (8, 1.6)), "#b9c6ff", 0.35)
    glow((0, -6, 7.5), (0, front, 3.5), 14, 700, "#d6d8f5", 3)


# ---------------------------------------------------------------- The Long Night


def studs(spots, r, m):
    """Many small round things in one mesh: lamps, nails, buttons."""
    v, f = [], []
    rows, turns = 6, 10
    for x, y, z in spots:
        n = len(v)
        for i in range(rows + 1):
            a = math.pi * i / rows
            for k in range(turns):
                t = math.tau * k / turns
                v.append((x + r * math.sin(a) * math.cos(t), y + r * math.sin(a) * math.sin(t), z + r * math.cos(a)))
        for i in range(rows):
            for k in range(turns):
                a, b = n + i * turns + k, n + i * turns + (k + 1) % turns
                f.append((a, a + turns, b + turns, b))
    me = bpy.data.meshes.new("studs")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    return link(bpy.data.objects.new("studs", me))


def along(a, b, each):
    """Points from a to b, both ends included, about `each` apart."""
    n = max(1, round(math.dist(a, b) / each))
    return [tuple(a[i] + (b[i] - a[i]) * k / n for i in range(3)) for k in range(n + 1)]


def circle(x, z, r, turns=48):
    return [(x + r * math.cos(math.tau * k / turns), z + r * math.sin(math.tau * k / turns)) for k in range(turns)]


def hoop(x, y, z, r, thick, m):
    """A round bar bent into a ring facing the street."""
    spots = [(a, y, b) for a, b in circle(x, z, r)]
    return rod([*spots, spots[0]], thick, m)


def disc(x, y, z, r, m):
    """A flat round pane facing the street."""
    me = bpy.data.meshes.new("disc")
    me.from_pydata([(a, y, b) for a, b in circle(x, z, r)], [], [tuple(range(48))])
    me.materials.append(m)
    o = link(bpy.data.objects.new("disc", me))
    o.visible_shadow = False
    return o


def quilted(x0, x1, z0, z1, y, m, button, hole=None, pitch=0.24, puff=0.028):
    """Buttoned leather over a door, with a round `hole` (x, z, r) left for its window."""
    nx, nz = round((x1 - x0) / 0.012), round((z1 - z0) / 0.012)
    v, f = [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            x, z = x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz
            a, b = math.pi * (x - x0 + z - z0) / pitch, math.pi * (x - x0 - z + z0) / pitch
            edge = min(1.0, min(x - x0, x1 - x, z - z0, z1 - z) / 0.02)
            v.append((x, y - puff * abs(math.sin(a) * math.sin(b)) ** 0.42 * edge, z))

    def cut(x, z, more=0.0):
        return hole is not None and math.dist((x, z), hole[:2]) < hole[2] + more

    for j in range(nz):
        for i in range(nx):
            q = j * (nx + 1) + i
            four = (q, q + 1, q + nx + 2, q + nx + 1)
            if not all(cut(v[k][0], v[k][2]) for k in four):
                f.append(four)
    me = bpy.data.meshes.new("quilted")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    link(bpy.data.objects.new("quilted", me))
    nails = []
    for i in range(-40, 80):
        for j in range(-40, 80):
            x, z = x0 + (i + j) * pitch / 2, z0 + (i - j) * pitch / 2
            if x0 + 0.03 < x < x1 - 0.03 and z0 + 0.03 < z < z1 - 0.03 and not cut(x, z, 0.05):
                nails.append((x, y - 0.002, z))
    studs(nails, 0.011, button)


def rope(points, brass, velvet, tall=0.86, sag=0.17):
    """Brass posts with a velvet rope hung between them."""
    post = [(0, 0), (0.15, 0), (0.15, 0.02), (0.05, 0.05), (0.022, 0.07), (0.022, tall - 0.07)]
    post += [(0.04, tall - 0.05), (0.04, tall), (0, tall + 0.05)]
    for x, y in points:
        lathe(post, (x, y, 0), brass, 32)
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        ts = [k / 14 for k in range(15)]
        spots = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, tall - 0.03 - sag * 4 * t * (1 - t)) for t in ts]
        rod(spots, 0.026, velvet)
        rod(spots[:2], 0.031, brass)
        rod(spots[-2:], 0.031, brass)


def star(x, y, z, r, m, deep=0.06):
    spots = []
    for k in range(10):
        a, d = math.pi / 2 + math.pi * k / 5, r if k % 2 == 0 else r * 0.44
        spots.append((x + d * math.cos(a), z + d * math.sin(a)))
    slab(spots, y, y + deep, m)


def curtain(x0, x1, y, z0, z1, m, fold=0.16, deep=0.08):
    """Velvet hanging in folds."""
    n = round((x1 - x0) / fold * 10)
    line = [(x0 + (x1 - x0) * k / n, y + deep * math.sin(math.tau * k / 10)) for k in range(n + 1)]
    me = bpy.data.meshes.new("curtain")
    v = [(a, b, z0) for a, b in line] + [(a, b, z1) for a, b in line]
    me.from_pydata(v, [], [(k, k + 1, n + k + 2, n + k + 1) for k in range(n)])
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    return link(bpy.data.objects.new("curtain", me))


def long_night():
    """The Long Night: a brick theatre front, a marquee of bulbs under a tin full moon, buttoned doors."""
    look(14.0, -1.45)
    opening(2.0, 2.36, 2, "swing")
    tones = ("#c86f52", "#b9634a", "#d27d5e", "#a95a45")
    tones = [mat(f"brick{k}", c, 0.85, noise=120, bump=0.25) for k, c in enumerate(tones)]
    mortar, coursed = mat("mortar", "#8d5f4e", 0.95), brickwork("#c86f52", "#b05d46", "#8d5f4e")
    brass, gold = mat("brass", "#dfc878", 0.24, 1), mat("gold", "#d9b25c", 0.3, 1)
    black = mat("black", "#17141a", 0.3, coat=0.6)
    slate, stone = mat("slate", "#4e6470", 0.6), mat("stone", "#cbb9a4", 0.75, noise=50, bump=0.12)
    leather, velvet = mat("leather", "#65213c", 0.38, coat=0.35), mat("velvet", "#8f2136", 0.75, sheen=0.7)
    lamp = mat("bulb", "#fff2d8", 0.4, emit=("#ffc874", 7))
    small = mat("bulb small", "#fff2d8", 0.4, emit=("#ffcb7d", 5))
    glass = pane(shine=0.1)
    oak = mat("oak", "#a86f42", tex="oak-boards", tile=1.6, bump=0.2)
    marble = mat("marble", "#ffffff", tex="marble-dark", tile=1.5, bump=0.05)

    # pavement, damp from the evening, the house's plum light lying on it
    ground(mat("paving", "#6d6870", 0.3, noise=26, bump=0.12), -4.2, oak, 13)
    seam = mat("seam", "#3f3b44", 0.8)
    for k in range(-10, 11):
        box((k * 0.9, -2.1, 0.0), (0.014, 4.2, 0.004), seam, 0)
    for k in range(1, 5):
        box((0, -0.9 * k, 0.0), (40, 0.014, 0.0044), seam, 0)
    kerb(-4.2, mat("kerb", "#9a939a", 0.6, noise=60, bump=0.1), mat("road", "#25242c", 0.35, noise=160, bump=0.35))
    glow((0, -0.5, 2.9), (0, -2.3, 0), 1.6, 420, "#a82fa8", 0.6)

    # the front: brick piers, tall arched windows, a stone cornice
    top, wide = 4.55, 17.4
    for q in (-1, 1):
        for x0, x1 in ((2.05, 3.1), (5.3, 5.95)):
            bricks(*sorted((q * x0, q * x1)), 0.5, top, 0.0, tones, mortar, seed=int(x0 * 11) + q)
        for x0, x1 in ((3.1, 5.3), (5.95, 8.15)):
            a, b = sorted((q * x0, q * x1))
            for z0, z1 in ((3.75, top), (0.5, 0.95)):
                bricks(a, b, z0, z1, 0.0, tones, mortar, seed=int(x0 * 7 + z0) + q)
            c, half, spring = (a + b) / 2, 0.86, 2.75
            for side in (-1, 1):
                rim = [(c + side * half, 0.95), (c + side * 1.1, 0.95), (c + side * 1.1, 3.75), (c, 3.75)]
                bend = [math.pi / 2 * k / 16 for k in range(17)]
                rim += [(c + side * half * math.sin(t), spring + half * math.cos(t)) for t in bend]
                slab(rim, 0.0, 0.22, coursed)
            arch = [math.pi * k / 24 for k in range(25)]
            arch = [(c + half * math.cos(t), -0.03, spring + half * math.sin(t)) for t in arch]
            rod([(c + half, -0.03, 0.95), *arch, (c - half, -0.03, 0.95)], 0.05, stone)
            sheet(c - half, c + half, 0.95, spring + half, 0.12, glass)
            for dx in (-half / 3, half / 3):
                box((c + dx, 0.12, 2.25), (0.045, 0.05, 2.6), black, 0.006)
            for z in (1.7, spring):
                box((c, 0.126, z), (2 * half, 0.04, 0.045), black, 0.006)
            box((c, -0.05, 0.92), (2.1, 0.24, 0.09), stone, 0.015)
        for x in (2.55, 5.62):
            box((q * x, -0.05, 2.3), (0.14, 0.1, 0.5), brass, 0.02)
            for z in (2.62, 1.98):
                ball((q * x, -0.17, z), 0.085, lamp)
            glow((q * x, -0.5, 2.3), (q * x, 0, 2.3), 0.5, 34, "#ffb868")
        for x in (3.1, 5.3):
            glow((q * x, -0.35, 4.4), (q * x, 0.0, 2), 1.6, 26, "#ffb27a", 0.2)
        box((q * 5.4, 0.05, 0.25), (6.7, 0.3, 0.5), mat("plinth", "#57474a", 0.7, noise=40, bump=0.2), 0.02)
    bricks(-2.05, 2.05, 3.05, top, 0.0, tones, mortar, seed=5)
    box((0, -0.08, top + 0.08), (wide, 0.5, 0.16), stone, 0.03)
    box((0, 0.1, top + 0.27), (wide, 0.44, 0.24), slate, 0.02)

    # the doorway: black marble either side with a strip of lamps, glass over the doors
    surround(brass, 0.07, 0.24)
    for q in (-1, 1):
        x = q * 1.62
        box((q * 1.56, 0.02, 1.53), (0.98, 0.12, 3.06), marble, 0.012)
        box((x, -0.06, 1.53), (0.34, 0.05, 2.74), brass, 0.02)
        box((x, -0.075, 1.53), (0.28, 0.05, 2.68), black, 0.01)
        studs(along((x, -0.12, 0.34), (x, -0.12, 2.72), 0.17), 0.042, small)
    glazing(-1.07, 1.07, 2.43, 3.03, (-1.03, -0.36, 0.36, 1.03), (3.0,), brass, glass, 0.05, 0.14)
    meeting(black, 0.0, 0.07)
    for q in (-1, 1):
        c, port = q * 0.5, 1.6
        box((c, 0.05, 0.6), (0.99, 0.04, 1.4), black, 0)
        box((c, 0.05, 2.1), (0.99, 0.04, 0.5), black, 0)
        for side in (-1, 1):
            box((c + side * 0.38, 0.05, 1.6), (0.23, 0.04, 0.9), black, 0)
        for z0, z1 in ((0.004, 0.05), (2.31, 2.355)):
            box((c, 0.0, (z0 + z1) / 2), (0.99, 0.08, z1 - z0), brass, 0.004)
        quilted(c - 0.476, c + 0.476, 0.36, 2.31, 0.02, leather, brass, (c, port, 0.235))
        disc(c, 0.02, port, 0.25, glass)
        hoop(c, -0.012, port, 0.245, 0.03, brass)
        box((c, -0.012, 0.2), (0.94, 0.012, 0.29), brass, 0.004)
        hx = q * 0.1
        rod([(hx, 0.0, 0.86), (hx, -0.09, 0.9), (hx, -0.09, 1.36), (hx, 0.0, 1.4)], 0.02, brass)

    # the marquee: lamps underneath, lamps round its edge, the name on black
    low, out, half = 3.12, -1.95, 1.56
    box((0, out / 2, low + 0.1), (2 * half, -out, 0.19), black, 0.02)
    box((0, out + 0.12, low + 0.86), (2 * half, 0.24, 1.72), black, 0.03)
    for z in (low + 0.02, low + 1.7):
        box((0, out - 0.03, z), (2 * half + 0.06, 0.12, 0.07), gold, 0.015)
    for q in (-1, 1):
        box((q * half, out - 0.03, low + 0.86), (0.07, 0.12, 1.72), gold, 0.015)
        # a lower wing, turned back to the wall
        with placed((q * half, out + 0.12, low), q * 38):
            box((q * 0.95, 0, 0.55), (1.9, 0.16, 1.1), black, 0.02)
            for z in (0.02, 1.08):
                box((q * 0.95, -0.07, z), (1.94, 0.1, 0.06), gold, 0.015)
            for z in (0.16, 0.94):
                studs(along((q * 0.12, -0.13, z), (q * 1.84, -0.13, z), 0.17), 0.042, small)
    me = bpy.data.meshes.new("under")
    corners = [(-half, out + 0.1), (half, out + 0.1), (half + 1.5, 0), (-half - 1.5, 0)]
    me.from_pydata([(x, y, low - 0.005) for x, y in corners], [], [(0, 1, 2, 3)])
    me.materials.append(mat("under", "#cdb06a", 0.32, 1))
    link(bpy.data.objects.new("under", me))
    rows = []
    for y in (-1.72, -1.36, -1.0, -0.64, -0.28):
        reach = half + 1.5 * (y - out) / -out - 0.16
        rows += along((-reach, y, low - 0.05), (reach, y, low - 0.05), 0.27)
    studs(rows, 0.045, lamp)
    edge, b, z0, z1 = out - 0.09, half - 0.11, low + 0.15, low + 1.57
    frame = [p for z in (z0, z1) for p in along((-b, edge, z), (b, edge, z), 0.17)]
    frame += [p for x in (-b, b) for p in along((x, edge, z0), (x, edge, z1), 0.17)[1:-1]]
    studs(frame, 0.042, small)
    face = mat("name", "#fff0cd", 0.4, emit=("#ffe2a4", 2.6))
    for words, z in (("THE LONG", 1.16), ("NIGHT", 0.57)):
        o = lettering(words, (0, out - 0.05, low + z), 9, face, None, "enamel", most=0.72)
        o.data.offset = 0.008
        o.scale.x = 2.42 / width_of(o)

    # the tin moon on top of it, with its own lamps
    foot = low + 1.74
    tin = mat("tin", "#f3e2b4", 0.4, 0.1, emit=("#f0c878", 0.75))
    bright = mat("star", "#ffe6ae", 0.4, 0.4, emit=("#ffd487", 1.6))
    moon = foot + 0.52
    slab(circle(0, moon, 0.5), out + 0.02, out + 0.12, tin)
    studs([(x, out - 0.02, z) for x, z in circle(0, moon, 0.43, 20)], 0.036, small)
    pit = mat("pit", "#d9bf85", 0.5, emit=("#d2a254", 0.5))
    for x, z, size in ((-0.13, 0.12, 0.095), (0.15, 0.16, 0.05), (0.1, -0.1, 0.12), (-0.18, -0.15, 0.055)):
        slab(circle(x, moon + z, size), out + 0.008, out + 0.03, pit)
    box((0, out + 0.1, foot + 0.02), (0.9, 0.2, 0.08), black, 0.02)
    for x, z, r in ((0.78, 0.62, 0.12), (1.2, 0.32, 0.085), (-0.84, 0.36, 0.11), (-1.22, 0.7, 0.08)):
        star(x, out + 0.03, foot + z, r, bright)
        rod([(x, out + 0.07, foot), (x, out + 0.07, foot + z)], 0.009, black)

    # light: warm down from the marquee, a cool edge from the square
    glow((0, -1.0, low - 0.12), (0, -1.0, 0), 3.4, 330, "#ffc27c", 1.5)
    glow((0, out - 1.7, low + 0.2), (0, out, low + 1.0), 2.6, 46, "#ffd9a0", 0.5)
    glow((0, -7, 7), (0, 0, 2.4), 12, 420, "#8f9be8", 4)

    # inside: mauve walls, dark beams, brass cones over a boarded floor, the stage at the back
    back = 12.0
    box((0, back, 2), (40, 0.2, 4.4), mat("mauve", "#7a5f6d", 0.9), 0)
    box((0, back / 2 + 0.1, 3.95), (40, back, 0.1), mat("ceiling", "#33272b", 0.9), 0)
    beam = mat("beam", "#3a2a26", 0.8)
    for y in (2, 4, 6, 8, 10):
        box((0, y, 3.8), (40, 0.24, 0.26), beam, 0.02)
    shade = mat("shade", "#a98a52", 0.4, 0.8)
    for x in (-7.2, -4.4, -2.9, -0.7, 0.75, 3.1, 4.6, 7.4):
        for y, z in ((3.4, 2.95), (6.8, 3.1)):
            lathe([(0.03, 0.26), (0.24, 0), (0.22, 0.0), (0.02, 0.24)], (x, y, z), shade, 32)
            ball((x, y, z + 0.03), 0.06, lamp)
            lathe([(0.008, 0), (0.008, 1)], (x, y, z + 0.2), black, 8)
            glow((x, y, z - 0.03), (x, y, 0), 0.4, 85, "#ffbf78")
    box((0, 10.2, 0.2), (7.5, 3.2, 0.4), mat("stage", "#7a4a2c", 0.5), 0.02)
    studs(along((-3.7, 8.56, 0.3), (3.7, 8.56, 0.3), 0.3), 0.04, small)
    curtain(-4.4, 4.4, 11.7, 0.4, 3.8, velvet)
    glow((0, 8.2, 3.6), (0, 11.4, 1.4), 2.4, 260, "#ffd0a0", 0.5)
    for x, y in ((-4.2, 3.2), (4.2, 3.4), (-7, 4), (7, 4.2)):
        prop("ph-coffee-table-round-01", (x, y, 0), 0, 0.62)
        for q in (-1, 1):
            prop("rm-armchair-boucle", (x + q * 0.8, y + 0.55, 0), -q * 40, 0.8)
    for q in (-1, 1):
        for x in (4.2, 7.05):
            glow((q * x, 1.2, 3.6), (q * x, 6, 1.6), 1.6, 230, "#ffc48a", 0.4)
            for side in (-1, 1):
                curtain(q * x + side * 0.62 - 0.3, q * x + side * 0.62 + 0.3, 0.42, 0.9, 3.8, velvet)
    person("musician", "idle", (0.45, 9.6, 0.4))
    person("cook", "idle", (-0.6, 4.2), 20)
    person("techbro", "idle", (-3.9, 4.6), 60)
    person("influencer", "idle", (4.4, 4.9), -50)

    # who is outside: one on the door, two who are waiting
    person("server", "idle", (-1.34, -1.5), 14)
    rope([(1.32, -0.9), (1.32, -2.4), (2.9, -2.4), (4.5, -2.4)], brass, velvet)
    rope([(-2.35, -2.4), (-3.7, -2.4)], brass, velvet)
    person("student", "idle", (2.3, -1.5), -50)
    person("cryptodegen", "phone", (3.3, -1.6), -70)
    leaf = mat("bay", "#3f6a43", 0.55)
    for q in (-1, 1):
        box((q * 4.2, -0.42, 0.26), (1.9, 0.44, 0.5), black, 0.02)
        leaves((q * 4.2, -0.42, 0.44), (1.84, 0.4, 0.5), leaf, seed=5 + q)

    panes = (mat("far lit", "#ffd9a0", 0.6, emit=("#ffc878", 1.3)), mat("far dark", "#1d2440", 0.2, coat=1))
    dark = [mat(f"block {k}", c, 0.95) for k, c in enumerate(("#3c3a5c", "#4a4060", "#33375a"))]
    for k, (x, w, n) in enumerate(((-3, 12, 8), (11, 11, 9), (-17, 13, 9), (26, 14, 8), (-33, 14, 7), (41, 14, 9))):
        lit_block(x, 58 + k, w, n, dark[k % 3], panes, dark[(k + 1) % 3], bay=2.3, seed=40 + k, odds=0.3)
    heaven("#0f1a4a", "#6a4a86", 0.55, 0.0, 0.55, "#54488a", 0.2)
    sheen(((-4, 1.2), (3.0, 0.8), (8, 1.6)), "#9fb0ff", 0.25)


# ---------------------------------------------------------------- The Deep End


def bent(c, half, spring, foot, side, steps=20):
    """One side of an arch's edge, from its foot up to its crown."""
    bend = [math.pi / 2 * k / steps for k in range(steps + 1)]
    return [(c + side * half, foot)] + [(c + side * half * math.cos(t), spring + half * math.sin(t)) for t in bend]


def pierced(x0, x1, z1, hole, y0, y1, m, joint=None, course=0.45, block=0.9):
    """A stone face with an arched `hole` (middle, half width, spring, foot) in it, and its joints."""
    c, half, spring, foot = hole
    for side, edge in ((-1, x0), (1, x1)):
        slab([(edge, foot), *bent(c, half, spring, foot, side), (c, z1), (edge, z1)], y0, y1, m)
    if not joint:
        return

    def clear(z):
        if z < spring:
            return half
        return math.sqrt(max(0.0, half * half - (z - spring) ** 2))

    row, z = 0, foot
    while z < z1 - 0.02:
        for side, edge in ((-1, x0), (1, x1)):
            gone = max(clear(z), clear(z + course)) if z + course < spring + half else clear(z)
            a, b = sorted((c + side * clear(z), edge))
            if z > foot and b - a > 0.02:
                box(((a + b) / 2, y0, z), (b - a, 0.006, 0.012), joint, 0)
            x = c + side * (block / 2 if row % 2 else block)
            while (x - edge) * side < -0.05:
                if abs(x - c) > gone + 0.03:
                    tall = min(course, z1 - z)
                    box((x, y0, z + tall / 2), (0.012, 0.0064, tall), joint, 0)
                x += side * block
        z += course
        row += 1


def arch_band(c, inner, outer, spring, foot, y0, y1, m):
    """A flat band of stone round an arch, jambs and all."""
    for side in (-1, 1):
        slab([*bent(c, outer, spring, foot, side), *reversed(bent(c, inner, spring, foot, side))], y0, y1, m)


def wave_line(wide, amp, waves, y, z, steps=90):
    return [(-wide / 2 + wide * k / steps, y, z + amp * math.sin(math.tau * waves * k / steps)) for k in range(steps + 1)]


def deep_end():
    """The Deep End: the old public baths, a stone arch up three steps between tiled pilasters, neon over it."""
    look(15.6, -1.95)
    half, spring, face = 1.2, 2.42, -0.3
    opening(2.1, 2.4, 1, "slide")
    street = -0.36  # the doorway stands on the landing, so the pavement lies three steps below nought
    stone, light = mat("stone", "#c8ad84", 0.8, noise=45, bump=0.14), mat("stone light", "#dccaa6", 0.75, noise=45, bump=0.1)
    joint, plinth = mat("joint", "#7d6849", 0.95), mat("plinth", "#8e7a5c", 0.8, noise=45, bump=0.15)
    steel, chrome = mat("steel", "#454b58", 0.36, 0.6, noise=8, bump=0.05), mat("chrome", "#dfe6ea", 0.12, 1)
    black = mat("black", "#101218", 0.4, coat=0.4)
    aqua = [mat(f"tile{k}", c, 0.12, coat=0.8) for k, c in enumerate(("#4fa9b8", "#43929f", "#5cb8c4", "#3f9dad"))]
    white = [mat(f"white{k}", c, 0.16, coat=0.6) for k, c in enumerate(("#e9ece8", "#dfe5e3", "#f3f4f0"))]
    grout = mat("grout", "#d8e2e0", 0.9)
    cyan, pink = mat("cyan", "#8ff4f8", 0.4, emit=("#22d8e6", 5)), mat("pink", "#ffb3d6", 0.4, emit=("#ff3d99", 5))
    glass = pane("#e8f6ff", 0.08)

    # the street: wet, so the neon lies in it twice
    wet = mat("paving", "#4a4c58", 0.13, noise=9, bump=0.1)
    box((0, -2.1, street - 0.05), (40, 4.2, 0.1), wet, 0)
    seam = mat("seam", "#23242c", 0.5)
    for k in range(-10, 11):
        box((k * 0.9, -2.2, street), (0.012, 4.0, 0.004), seam, 0)
    for y in (-1.7, -2.6, -3.5):
        box((0, y, street), (40, 0.012, 0.0044), seam, 0)
    box((0, -4.28, street - 0.08), (40, 0.16, 0.18), mat("kerb", "#8f8a92", 0.4, noise=60, bump=0.1), 0.02)
    box((0, -10.4, street - 0.19), (40, 12, 0.1), mat("road", "#1c1d26", 0.16, noise=90, bump=0.25), 0)
    for k in range(3):
        wide, out = 3.5 + k * 0.36, 0.36 * (k + 1)
        box((0, face - out / 2 + 0.2, -0.06 - k * 0.12), (wide, out + 0.4, 0.12), light, 0.012)
        box((0, face - out + 0.045, -k * 0.12 + 0.001), (wide - 0.06, 0.05, 0.006), black, 0)

    # the stone front and its three arches
    top = 5.78
    pierced(-2.15, 2.15, top, (0, half, spring, street), face, 0.12, stone, joint)
    arch_band(0, half, half + 0.34, spring, 0, face - 0.08, face + 0.02, light)
    slab([(-0.15, spring + half - 0.04), (0.15, spring + half - 0.04), (0.23, spring + half + 0.5), (-0.23, spring + half + 0.5)], face - 0.16, face, light)
    smoked = mat("smoked", "#1a0d28", 0.08, coat=1, emit=("#5a1f7a", 0.55))
    for q in (-1, 1):
        for c, w in ((3.55, 1.4), (6.55, 1.6)):
            x0, x1 = sorted((q * (c - w), q * (c + w)))
            box((q * c, (face + 0.12) / 2, (street + 1.0) / 2), (2 * w, 0.42, 1.0 - street), stone, 0)
            pierced(x0, x1, top, (q * c, 0.62, 2.7, 1.0), face, 0.12, stone, joint)
            arch_band(q * c, 0.62, 0.82, 2.7, 1.0, face - 0.06, face + 0.02, light)
            sheet(q * c - 0.62, q * c + 0.62, 1.0, 3.32, -0.02, smoked)
            for dx in (-0.21, 0.21):
                box((q * c + dx, -0.05, 2.15), (0.035, 0.05, 2.3), black, 0.005)
            for z in (1.55, 2.12, 2.7):
                box((q * c, -0.045, z), (1.24, 0.04, 0.035), black, 0.005)
            box((q * c, face - 0.06, 0.95), (1.75, 0.28, 0.12), light, 0.015)
            glow((q * c, face - 0.5, 0.7), (q * c, face, 3.4), 0.6, 30, "#ff5aa8")
        box((q * 5.3, face - 0.03, street + 0.3), (7.3, 0.08, 0.6), plinth, 0.012)
        # glazed pilasters, white at the foot and the head
        for c in (1.86, 5.05):
            x = q * c
            box((x, face - 0.04, 1.95), (0.42, 0.1, 4.0), grout, 0)
            bricks(x - 0.21, x + 0.21, 0.32, 4.0, face - 0.1, aqua, grout, (0.2, 0.1), 0.008, 3 + q, 0.05)
            box((x, face - 0.08, 0.14), (0.54, 0.24, 0.34), white[0], 0.02)
            box((x, face - 0.08, 4.07), (0.56, 0.26, 0.16), white[0], 0.02)
            box((x, face - 0.08, street + 0.17), (0.6, 0.3, 0.34), plinth, 0.015)
    box((0, face - 0.05, 4.22), (17, 0.18, 0.12), light, 0.015)

    # the head of it: cornice, teeth, a parapet with a carved ring
    box((0, face - 0.06, top + 0.02), (17, 0.34, 0.16), light, 0.02)
    for k in range(-28, 29):
        box((k * 0.3, face - 0.14, top + 0.15), (0.14, 0.2, 0.12), light, 0.01)
    box((0, face - 0.12, top + 0.29), (17.2, 0.56, 0.16), light, 0.03)
    slab([(-1.3, top + 0.36), (1.3, top + 0.36), (1.05, top + 0.6), (-1.05, top + 0.6)], face - 0.1, face + 0.2, stone)

    # neon: the name on its black plate, two waves over it, a line round the arch
    box((0, face - 0.06, 4.72), (3.94, 0.12, 0.78), black, 0.03)
    for z in (4.36, 5.08):
        rod([(-1.9, face - 0.15, z), (1.9, face - 0.15, z)], 0.012, pink)
    name = mat("name", "#ffd3e8", 0.4, emit=("#ff5fae", 4.2))
    halo("THE DEEP END", (0, face - 0.19, 4.71), 3.5, name, "#ff2e8c", 3.0, "neon")
    for z, thick in ((5.5, 0.034), (5.31, 0.022)):
        rod(wave_line(3.6, 0.11, 3, face - 0.12, z), thick, cyan)
    for q in (-1, 1):
        for z, thick in ((5.5, 0.034), (5.31, 0.022)):
            run = [(q * (2.3 + 5.8 * k / 90), face - 0.12, z + 0.11 * math.sin(math.tau * 5 * k / 90)) for k in range(91)]
            rod(run, thick, cyan)
    rim = [(x, face - 0.12, z) for x, z in bent(0, half + 0.02, spring, 0.02, -1)]
    rim += [(x, face - 0.12, z) for x, z in reversed(bent(0, half + 0.02, spring, 0.02, 1))]
    rod(rim, 0.026, cyan)
    glow((0, face - 0.9, 5.4), (0, face, 5.0), 3.6, 34, "#58b8ff", 0.5)
    for q in (-1, 1):
        glow((q * 4.8, face - 0.9, 5.7), (q * 4.8, face, 4.6), 4.6, 40, "#58b8ff", 0.4)
    glow((0, face - 0.7, 4.7), (0, face, 4.5), 3.2, 24, "#ff5aa8", 0.5)

    # the door: one steel leaf on a rail, a round window like a ship's, a bath ladder's rail to pull it by
    width, height = 2.1, 2.4
    for q in (-1, 1):
        box((q * (width / 2 + 0.08), 0, height / 2), (0.16, 0.24, height), steel, 0.01)
    box((0, 0, height + 0.05), (2.42, 0.26, 0.1), steel, 0.01)
    port, r = 1.36, 0.6
    ringed = circle(0, port, r)
    for side in (-1, 1):
        edge = [p for p in ringed if p[0] * side >= -1e-6]
        edge.sort(key=lambda p: p[1])
        slab([(0, 0.006), (side * (width / 2 - 0.003), 0.006), (side * (width / 2 - 0.003), height - 0.004), (0, height - 0.004), *reversed(edge)], -0.035, 0.035, steel)
    disc(0, 0.02, port, r + 0.01, glass)
    hoop(0, -0.045, port, r + 0.03, 0.05, chrome)
    hoop(0, -0.075, port, r + 0.115, 0.014, cyan)
    studs([(x, -0.085, z) for x, z in circle(0, port, r + 0.03, 12)], 0.018, chrome)
    edge = width / 2 - 0.07
    rivets = [p for q in (-1, 1) for p in along((q * edge, -0.036, 0.1), (q * edge, -0.036, height - 0.1), 0.19)]
    rivets += [p for z in (0.1, height - 0.1) for p in along((-edge, -0.036, z), (edge, -0.036, z), 0.19)[1:-1]]
    studs(rivets, 0.016, steel)
    box((0, -0.04, 0.36), (width - 0.3, 0.012, 0.3), mat("kick", "#b9c2c8", 0.42, 0.8), 0.004)
    rod([(0.86, -0.03, 0.72), (0.86, -0.13, 0.78), (0.86, -0.13, 1.98), (0.86, -0.03, 2.04)], 0.024, chrome)
    # glass over it, with bars like a fan
    fan = [(half * math.cos(t), spring + half * math.sin(t)) for t in [math.pi * k / 40 for k in range(41)]]
    me = bpy.data.meshes.new("fan")
    me.from_pydata([(x, 0.03, z) for x, z in fan], [], [tuple(range(41))])
    me.materials.append(glass)
    link(bpy.data.objects.new("fan", me)).visible_shadow = False
    for k in range(1, 6):
        t = math.pi * k / 6
        rod([(0.14 * math.cos(t), 0, spring + 0.06 + 0.14 * math.sin(t)), (half * math.cos(t), 0, spring + half * math.sin(t))], 0.02, steel)
    rod([(0.15 * math.cos(t), 0, spring + 0.06 + 0.15 * math.sin(t)) for t in [math.pi * k / 20 for k in range(21)]], 0.024, steel)

    # inside: the tiled hall, coloured washes, the mirror ball, everybody
    checks(-9, 9, 0.2, 14, mat("deck", "#b9b2a6", 0.3), mat("deck red", "#8a5a46", 0.35), 0.45, -0.005)
    box((0, 11.1, 3.1), (18, 0.2, 6.2), mat("far wall", "#1c2a78", 0.7, emit=("#1a2f9a", 0.25)), 0)
    box((0, 6, 6.1), (18, 12, 0.1), mat("ceiling", "#1a1f3c", 0.9), 0)
    for q in (-1, 1):
        box((q * 4.4, 5.6, 3), (0.2, 11, 6.2), mat("side", "#38407c", 0.8), 0)
    for z in (3.02, 5.2):
        box((0, 10.9, z), (18, 0.05, 0.06), cyan, 0)
    pick = random.Random(4)
    for name, colour in (("white", "#eaf2ff"), ("blue", "#5fd8ff"), ("rose", "#ff6fb4")):
        spots = [(pick.uniform(-3.6, 3.6), 10.95, pick.uniform(0.3, 5.6)) for _ in range(46)]
        studs(spots, 0.075, mat(f"speck {name}", colour, 0.4, emit=(colour, 2.2)))
    globe = ball((0.0, 4.4, 3.82), 0.4, mat("mirror", "#f4f7ff", 0.06, 1))
    for m in (("#ffffff", 3.0), ("#7be9ff", 1.8), ("#ff7dbd", 1.8), ("#9aa4d8", 0.4)):
        globe.data.materials.append(mat("speck", m[0], 0.3, emit=m))
    for p in globe.data.polygons:
        p.use_smooth, p.material_index = False, pick.choice((0, 0, 1, 2, 3, 4, 4))
    rod([(0, 4.4, 4.2), (0, 4.4, 6)], 0.012, chrome)
    glow((-2.6, 2.0, 4.6), (0, 4.4, 3.4), 0.3, 60, "#ffffff")
    glow((-3, 5.5, 4.6), (1.5, 9, 0.8), 0.6, 90, "#ff3fa0")
    glow((3, 5.5, 4.6), (-1.5, 9, 0.8), 0.6, 90, "#2f7dff")
    glow((-1.4, 1.0, 3.4), (0, 4, 0.8), 0.8, 120, "#ff9bd0")
    glow((1.6, 1.0, 3.4), (0, 4, 0.8), 0.8, 90, "#cfe4ff")
    for who, x, y, turn, frame in (("gymbro", -0.42, 3.4, 10, 18), ("freeloader", 0.42, 3.9, -30, 30), ("nightowl", 0.02, 6.0, 0, 8), ("billpayer", -0.95, 5.8, 40, 40), ("landlord", 1.0, 6.4, -20, 22)):
        person(who, "dance", (x, y, 0.2), turn, frame)

    # who is outside, as they stand in the game: two on the door, the queue along the wall
    person("caretaker", "idle", (1.36, -1.95, street), -12)
    person("nurse", "idle", (3.0, -1.2, street), -60)
    velvet, brass = mat("velvet", "#8a1f33", 0.75, sheen=0.7), mat("brass", "#dfc878", 0.24, 1)
    with_street = set(bpy.data.objects)
    rope([(2.1, -2.0), (3.3, -2.0), (4.5, -2.0), (5.7, -2.0)], brass, velvet)
    for o in set(bpy.data.objects) - with_street:
        o.location.z += street
    for who, x, turn in (("student", 3.8, -80), ("techbro", 4.6, -70), ("rider", 5.5, -85), ("banker", 6.4, -90)):
        person(who, "idle", (x, -1.15, street), turn)
    glow((0, -1.6, 4.0), (0, -1.4, street), 2.4, 170, "#ffcf98", 1.2)
    glow((0, -4.5, 2.2), (0, 0, 1.2), 2.2, 110, "#cfd6ff", 1.6)
    glow((0, -7, 7), (0, 0, 2.6), 12, 330, "#8b94ea", 4)

    panes = (mat("far lit", "#ffd9a0", 0.6, emit=("#ffc878", 1.3)), mat("far dark", "#1d2440", 0.2, coat=1))
    dark = [mat(f"block {k}", c, 0.95) for k, c in enumerate(("#38406a", "#46406a", "#2f3a62"))]
    for k, (x, w, n) in enumerate(((-9, 11, 12), (10, 12, 11), (-24, 13, 11), (27, 14, 12), (-41, 14, 12), (43, 14, 11))):
        lit_block(x, 60 + k, w, n, dark[k % 3], panes, dark[(k + 1) % 3], bay=2.3, seed=60 + k, odds=0.3)
    heaven("#15235e", "#4a4f9a", 0.6, 0.0, 0.55, "#4b4f8f", 0.25)


# ---------------------------------------------------------------- the showrooms


def car(kind, at, turn=0, paint=None):
    """One of the game's own cars, `hero` or a body from `street-cars`; `turn` 0 has its nose to the street."""
    before = set(bpy.data.objects)
    file = "hero-car" if kind == "hero" else "street-cars"
    bpy.ops.import_scene.gltf(filepath=f"{WORK}/props/{file}.glb")
    parts = []
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.type != "MESH" or (kind != "hero" and (not o.name.startswith(kind) or ".far." in o.name)):
            bpy.data.objects.remove(o)
        else:
            parts.append(o)
    bpy.context.view_layer.update()
    points = [o.matrix_world @ v.co for o in parts for v in o.data.vertices]
    middle = [(min(p[i] for p in points) + max(p[i] for p in points)) / 2 for i in range(2)]
    middle.append(min(p.z for p in points))
    whole = link(bpy.data.objects.new(kind, None))
    for o in parts:
        o.location = [o.location[i] - middle[i] for i in range(3)]
        o.parent = whole
        for slot in o.material_slots:
            if paint and slot.material and slot.material.name.split(".")[0] == "paint":
                slot.material = paint
    whole.location, whole.rotation_euler = at, (0, 0, math.radians(turn))
    return whole
