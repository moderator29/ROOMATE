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
    """One of the game's own cars, a body from `street-cars`; `turn` 0 has its nose to the street."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{WORK}/props/street-cars.glb")
    parts = []
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.type != "MESH" or not o.name.startswith(kind) or ".far." in o.name:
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


def keyturn():
    """Keyturn Motors at blue hour: a black glass box, one pane two storeys high, one car on a turntable behind it."""
    look(16.0, -1.85)
    opening(3.5, 4.3, 1, "slide")
    black = mat("black", "#0e0e10", 0.16, coat=1)
    steel = mat("steel", "#2a2d33", 0.35, 0.8)
    silver, chrome = mat("silver", "#8f949b", 0.3, 0.9), mat("chrome", "#e4e8ec", 0.1, 1)
    blue = mat("blue line", "#9cc4ff", 0.4, emit=("#2f7dff", 6))
    white = mat("white line", "#ffffff", 0.4, emit=("#eaf2ff", 5))
    stone = mat("granite", "#cfd3d8", tex="microcement", tile=2.6, bump=0.08)
    joint = mat("joint", "#6d737b", 0.8)
    smoky = pane("#c3ccd6", 0.11)
    clear = pane("#f3f8fb", 0.0)  # a shine here comes out as grain over the car at few samples

    # the forecourt: big pale flags, a line of light on each side of the way in
    flags(-20, 20, -4.4, 0, stone, joint, 1.6, 1.1)
    kerb(-4.4, mat("kerb", "#b9bdc2", 0.6, noise=60, bump=0.1), mat("road", "#2c3038", 0.35, noise=160, bump=0.35))
    for q in (-1, 1):
        box((q * 1.9, -2.2, 0.002), (0.05, 4.2, 0.012), blue, 0.002)
    box((0, 7, -0.05), (40, 14, 0.1), mat("floor", "#a9a9a6", 0.16, noise=5, bump=0.02), 0)

    # the box: smoked glass from the ground to the roof, black ends, a flat black lid
    high, side = 5.9, 7.1
    for q in (-1, 1):
        for k in range(3):
            a = 1.79 + k * 1.77
            x0, x1 = sorted((q * a, q * (a + 1.75)))
            sheet(x0, x1, 0.06, 4.36, 0.0, smoky)
            box((q * (a - 0.01), 0.03, 2.2), (0.03, 0.1, 4.3), steel, 0.004)
        box((q * side, 0.0, high / 2), (0.22, 0.5, high), black, 0.02)
        box((q * 4.45, 0.03, 0.03), (5.3, 0.12, 0.07), steel, 0.004)
        box((q * 1.765, 0.0, 2.19), (0.03, 0.14, 4.38), steel, 0.004)
    box((0, 0.02, (4.36 + high) / 2), (2 * side, 0.12, high - 4.36), black, 0.012)
    box((0, -0.4, high + 0.1), (2 * side + 0.9, 2.2, 0.2), mat("lid", "#15161a", 0.7), 0.03)
    box((0, -1.42, high + 0.02), (2 * side + 0.7, 0.03, 0.03), white, 0)
    box((0, -0.06, 4.39), (2 * side - 0.3, 0.03, 0.03), white, 0)
    glow((0, -1.2, high - 0.05), (0, 0.2, 4.0), 12, 60, "#dfeaff", 0.2)

    # the pane: no frame, a shoe of steel top and bottom, a bar as tall as a door to pull it by
    width, height = 3.5, 4.3
    sheet(-width / 2, width / 2, 0.09, height - 0.07, 0.03, clear)
    for z, tall in ((0.045, 0.085), (height - 0.035, 0.066)):
        box((0, 0.03, z), (width - 0.006, 0.05, tall), silver, 0.004)
    for q in (-1, 1):
        box((q * (width / 2 - 0.006), 0.03, height / 2), (0.01, 0.024, height - 0.1), mat("edge", "#bfe6ea", 0.1, emit=("#a8dfe8", 0.35)), 0)
    lathe([(0, 0), (0.026, 0), (0.026, 1.9), (0, 1.9)], (1.52, -0.07, 0.5), chrome, 24)
    for z in (0.75, 2.15):
        lathe([(0, 0), (0.018, 0), (0.018, 0.1), (0, 0.1)], (1.52, -0.06, z), chrome, 16, (-math.pi / 2, 0, 0))

    # the name, standing off the glass with its light behind it
    letters = mat("letters", "#ffffff", 0.3, emit=("#ffffff", 2.4))
    halo("KEYTURN", (0, -0.12, 5.26), 3.72, letters, "#3a86ff", 7, "motor")
    # its small line in another hand, set wide: in this one an S is an 8
    for y, m in ((-0.065, lit("#3a86ff", 5)), (-0.12, letters)):
        lettering("MOTORS", (0, y, 4.7), 1.56, m, None, "wide", 0.01).data.space_character = 1.22

    # inside: charcoal, long lamps, the cars lit like pictures
    back = 11.5
    charcoal = mat("charcoal", "#4a545f", 0.85)
    box((0, back, 2.6), (17, 0.2, 5.4), charcoal, 0)
    for q in (-1, 1):
        box((q * side, back / 2, 2.6), (0.2, back, 5.4), charcoal, 0)
    box((0, back / 2 + 0.2, 5.3), (15, back, 0.1), mat("ceiling", "#23282e", 0.8), 0)
    tube = mat("tube", "#ffffff", 0.4, emit=("#fff3e0", 9))
    for y in (2.2, 5.2, 8.4):
        for x in (-5.2, 0, 5.2):
            box((x, y, 4.62), (2.7, 0.13, 0.05), steel, 0.01)
            box((x, y, 4.585), (2.6, 0.08, 0.02), tube, 0)
            glow((x, y, 4.5), (x, y, 0), 2.6, 330 if x else 210, "#fff0dc", 0.2)
    # the key whose head is a wheel, in light on the far wall
    mark = mat("mark", "#ffffff", 0.4, emit=("#ffffff", 2.4))
    with placed((-0.35, back - 0.16, 3.55)):
        hoop(0, 0, 0, 0.62, 0.075, mark)
        ball((0, 0, 0), 0.17, blue)
        box((0, 0, 0), (1.2, 0.06, 0.1), mark, 0.01)
        box((0, 0, 0.3), (0.1, 0.06, 0.6), mark, 0.01)
        box((1.25, 0, 0), (1.2, 0.08, 0.2), mark, 0.02)
        for x, tall in ((1.35, 0.26), (1.7, 0.2)):
            box((x, 0, -0.1 - tall / 2), (0.15, 0.08, tall), mark, 0.01)
    paints = {
        "blue": mat("paint blue", "#0a45d8", 0.25, 0.2, coat=1),
        "white": mat("paint white", "#eceff2", 0.22, coat=1),
        "black": mat("paint black", "#15171b", 0.14, 0.3, coat=1),
        "silver": mat("paint silver", "#aeb4bb", 0.25, 0.7, coat=1),
    }
    disc_top = mat("turntable", "#eef0f2", 0.3, coat=0.4)
    for x, y, r, kind, turn, paint in (
        (0.0, 4.3, 2.35, "kiri10", 42, "blue"),
        (-5.0, 5.0, 2.0, "urban10", 35, "white"),
        (5.0, 5.2, 2.0, "sigil07", -38, "silver"),
    ):
        lathe([(0, 0.2), (r - 0.04, 0.2), (r, 0.17), (r, 0)], (x, y, 0), disc_top, 96)
        lathe([(r + 0.012, 0.05), (r + 0.012, 0.09)], (x, y, 0), blue, 96)
        lathe([(r - 0.2, 0.203), (r - 0.14, 0.203)], (x, y, 0), blue, 96)
        car(kind, (x, y, 0.2), turn, paints[paint])
        glow((x - 1.8, y - 2.6, 4.4), (x, y, 0.8), 0.7, 70, "#ffffff")
        glow((x + 2.0, y - 1.6, 4.4), (x, y, 0.8), 0.7, 50, "#dbe8ff")
    person("banker", "idle", (1.3, 1.35), -28)
    person("techbro", "idle", (-1.25, 1.5), 150)
    person("bosslady", "idle", (-3.1, 2.6), 60)
    person("student", "idle", (3.4, 2.7), -140)

    # outside, at the edges: clipped hedges in black troughs, two more cars with their noses out
    hedge = mat("hedge", "#4c7a48", 0.55)
    for q in (-1, 1):
        box((q * 4.4, -0.62, 0.2), (3.6, 0.46, 0.4), black, 0.02)
        leaves((q * 4.4, -0.62, 0.34), (3.5, 0.42, 0.42), hedge, seed=3 + q)
        glow((q * 1.79, -0.3, 0.05), (q * 1.79, -0.05, 4), 0.2, 12, "#6aa2ff")
    car("sigil07", (-5.6, -2.6, 0), 28, paints["black"])
    car("compact07", (5.5, -2.5, 0), -30, paints["white"])

    for x, y, w, tall, c in ((-15, 90, 13, 58, "#8c9cb8"), (9, 110, 14, 74, "#7e8fae"), (24, 95, 14, 62, "#93a2bc"), (-38, 100, 16, 70, "#8796b3"), (46, 105, 15, 74, "#8393b0")):
        tower(x, y, w, tall, c, "#ffe2ad" if x == 9 else "#b9c9e0")
    heaven("#24519f", "#d3def0", 0.8, 0.0, 0.62, "#e8eef8", 0.25)
    sheen(((-5, 1.0), (-1.4, 0.35), (2.6, 0.5), (7, 1.4)), "#dbe8ff", 0.35)
    glow((0, -7, 7), (0, 0, 2.0), 12, 330, "#c4d6f5", 4)


def long_room():
    """The Long Room in low sun: one long wall of dark stone, a lamp and a seat lit in each tall window, and an oak
    door taller than it needs to be that turns on its own middle."""
    look(13.6, -1.5)
    opening(1.6, 3.2, 1, "swing")
    slate = mat("slate", "#66717d", tex="microcement", tile=2.4, bump=0.35)
    seam = mat("seam", "#262c34", 0.9)
    bronze = mat("bronze", "#5a4a36", 0.36, 0.8)
    oak = mat("oak", "#f4dcb8", tex="oak-warm", tile=1.3, bump=0.25)
    pale = mat("pale", "#d9cdbc", 0.8, noise=50, bump=0.08)
    plaster = mat("plaster", "#efe6d6", 0.9)
    clear = pane(shine=0.09)

    flags(-20, 20, -3.9, 0, mat("flag", "#d3cabb", tex="microcement", tile=2.8, bump=0.1), mat("grout", "#9b9284", 0.9), 1.2, 0.78)
    kerb(-3.9, mat("kerb", "#dcd4c6", 0.7, noise=60, bump=0.1), mat("road", "#47484c", 0.75, noise=160, bump=0.35))
    box((0, 7, -0.05), (40, 14, 0.1), mat("boards", "#c99a68", tex="oak-light", tile=2.0, bump=0.1), 0)

    # the wall, in slabs the height of the room, with five holes in it
    top, sill, head, face = 4.9, 0.42, 3.32, -0.06
    holes = [(-6.5, -4.35), (-3.6, -0.9), (0.9, 3.6), (4.35, 6.5)]
    piers = [(-8.4, -6.5), (-4.35, -3.6), (3.6, 4.35), (6.5, 8.4)]
    for a, b in piers:
        box(((a + b) / 2, face + 0.2, head / 2), (b - a, 0.4, head), slate, 0.012)
    for a, b in holes:
        box(((a + b) / 2, face + 0.2, sill / 2), (b - a, 0.4, sill), slate, 0.012)
    box((0, face + 0.2, (head + top) / 2), (16.8, 0.4, top - head), slate, 0.012)
    for x in (-6.5, -4.35, -2.2, 2.2, 4.35, 6.5):
        box((x, face - 0.001, (head + top) / 2), (0.012, 0.004, top - head), seam, 0)
    box((0, face - 0.001, head + 0.012), (16.8, 0.004, 0.012), seam, 0)
    box((0, 0.1, top + 0.07), (17.4, 0.9, 0.14), bronze, 0.02)
    for a, b in holes:
        c, w = (a + b) / 2, b - a
        sheet(a, b, sill, head, 0.1, clear)
        for x in (a + 0.03, b - 0.03):
            box((x, 0.08, (sill + head) / 2), (0.06, 0.2, head - sill), bronze, 0.006)
        for z in (sill + 0.03, head - 0.03):
            box((c, 0.084, z), (w - 0.1, 0.19, 0.06), bronze, 0.006)
        box((c, 0.95, sill / 2 - 0.02), (w, 1.7, sill - 0.04), pale, 0.01)
        glow((c, 0.5, head - 0.1), (c, 1.2, 0.5), w * 0.8, 60, "#ffdcae", 0.3)

    # the door: broad oak boards on a pin, light round its edges, a bronze bar to push
    width, height = 1.6, 3.2
    for q in (-1, 1):
        box((q * 0.835, 0.0, height / 2), (0.07, 0.36, height), bronze, 0.006)
    box((0, 0.0, height + 0.06), (1.74, 0.36, 0.12), bronze, 0.006)
    # it stands a hand's width open on its pin, and the room's light falls out
    pin, n = -0.42, 8
    with placed((pin, 0, 0), 25):
        for k in range(n):
            each = (width - 0.03) / n
            box((-width / 2 + 0.015 + each * (k + 0.5) - pin, 0.0, height / 2), (each - 0.007, 0.07, height - 0.03), oak, 0.008)
        box((-pin, 0.0, height / 2), (width - 0.05, 0.03, height - 0.05), mat("behind", "#5b3d22", 0.8), 0)
        rod([(0.76, -0.04, 0.62), (0.76, -0.12, 0.66), (0.76, -0.12, 2.2), (0.76, -0.04, 2.24)], 0.024, bronze)
    glow((0.72, 1.1, 2.4), (0.72, -1.2, 0), 0.5, 90, "#ffc884", 1.6)
    box((0, -0.5, 0.004), (1.9, 0.75, 0.014), mat("mat", "#4b4238", 0.95, noise=300, bump=0.6), 0.003)

    # the name, cream, standing off the stone with its light behind it
    letters = mat("letters", "#fff6e2", 0.4, emit=("#fff0d0", 1.8))
    for y, m, more in ((face - 0.015, lit("#ffc169", 8), 0.007), (face - 0.07, letters, 0.003)):
        name = lettering("The Long Room", (0, y, 4.12), 3.4, m, None, "fine")
        name.data.offset = more

    # the room: pale, long, every lamp lit
    back = 13.5
    box((0, back, 2.2), (18, 0.2, 4.6), plaster, 0)
    box((0, back / 2, 4.3), (18, back, 0.1), plaster, 0)
    for q in (-1, 1):
        box((q * 8.3, back / 2, 2.2), (0.2, back, 4.6), mat("side", "#8aa8c4", 0.85), 0)
    prop("kit-luxe-lounge-chair-velvet", (-2.55, 1.15, 0.4), 28, scale=1.3)
    prop("rm-floor-lamp-linen", (-1.45, 1.05, 0.4), 0, 1.85)
    prop("kit-luxe-rattan-armchair", (2.05, 1.15, 0.4), -28, scale=0.95)
    prop("rm-floor-lamp-linen", (2.95, 1.15, 0.4), 0, 1.75)
    prop("rm-sofa-boucle-cream", (-5.4, 1.05, 0.4), 0, scale=1.95)
    prop("kit-luxe-bankers-lamp", (-4.65, 0.6, 0.4), 0, 0.5)
    prop("rm-chair-rattan", (5.1, 1.0, 0.4), -15, 1.25)
    prop("kit-luxe-plant-bird-of-paradise", (6.1, 1.2, 0.4), 10, 1.7)
    for x, y, kind in ((-2.5, 1.3, "bell"), (1.55, 1.3, "drum"), (-5.4, 1.2, "dome"), (5.3, 1.2, "bell")):
        prop(f"kit-luxe-pendant-rattan-{kind}", (x, y, 2.35), 0, scale=1.15)
        glow((x, y, 2.5), (x, y, 0.5), 0.3, 40, "#ffcf92")
    for x in (-1.45, 2.95):
        glow((x, 1.0, 1.9), (x, 0.9, 0.3), 0.35, 34, "#ffd49c")
        glow((x, 0.45, 2.1), (x, 1.1, 2.0), 0.3, 9, "#ffe2b4")
        glow((x, 1.15, 2.3), (x, 1.15, 4), 0.3, 16, "#ffd49c")
    prop("kit-luxe-library-wall", (-5.6, 12.8, 0), 0)
    prop("kit-luxe-glazed-cabinet", (-2.6, 12.8, 0), 0)
    prop("kit-luxe-buffet-sideboard", (3.6, 12.8, 0), 0)
    prop("kit-luxe-relief-set", (3.6, 13.3, 1.7), 0)
    prop("kit-luxe-sofa-curved-boucle", (-4.4, 7.0, 0), 0)
    prop("rm-coffee-table-round", (-4.3, 5.4, 0), 0)
    prop("rm-dining-table-oak", (4.6, 7.4, 0), 0, 0.76)
    prop("rm-dining-chair-leather", (3.6, 6.6, 0), 160, 0.9)
    prop("rm-dining-chair-leather", (5.4, 6.6, 0), 200, 0.9)
    prop("kit-luxe-chandelier-ring", (4.6, 7.4, 2.5), 0)
    for x in (-5, 0, 5):
        for y in (4.5, 9.5):
            glow((x, y, 4.1), (x, y, 0), 2.2, 190, "#ffe0b4")
    person("shopkeeper", "idle", (1.36, 2.5), -10)
    person("influencer", "idle", (-1.9, 3.6), 25)

    # outside: box in low bronze troughs, two trees in leaf, more behind
    leaf = mat("leaf", "#5f8f4c", 0.55)
    for q in (-1, 1):
        box((q * 2.25, -0.42, 0.17), (2.3, 0.42, 0.34), bronze, 0.02)
        leaves((q * 2.25, -0.42, 0.28), (2.2, 0.38, 0.34), leaf, seed=4 + q)
        tree(q * 6.3, -1.6, 5.4, leaf, 7 + q)
    person("billpayer", "phone", (-4.7, -1.5), 30)
    for x, y, tall, seed in ((-9, 15, 11, 3), (-2.6, 19, 13.5, 5), (4.2, 18, 11.5, 8), (12, 15, 12, 11)):
        tree(x, y, tall, leaf, seed)
    day(0.95, 5.2, (-0.6, -1.0, 0.75), "#3a7fd0", "#dcebf6", "#ffe0b8")
    sheen(((-6, 1.0), (-2.4, 0.4), (3.4, 0.7), (8, 1.4)), "#fff0dc", 0.4)


def tyres(x, y, count, m, rim):
    """Old tyres, stacked."""
    ring = [(0.17, 0.02), (0.29, 0.0), (0.32, 0.04), (0.32, 0.14), (0.29, 0.18), (0.17, 0.16), (0.17, 0.02)]
    for k in range(count):
        lathe(ring, (x + 0.025 * math.sin(k * 2.3), y + 0.02 * math.cos(k * 1.7), k * 0.185), m, 48)
        lathe([(0.322, 0.075), (0.322, 0.105)], (x + 0.025 * math.sin(k * 2.3), y + 0.02 * math.cos(k * 1.7), k * 0.185), rim, 48)


def dome(x, y, z, shade, arm, reach=0.55, power=30):
    """An enamel lamp on a swan's neck out from the wall."""
    lathe([(0, 0.17), (0.05, 0.17), (0.06, 0.12), (0.2, 0.0), (0.205, -0.02), (0.19, -0.02), (0.05, 0.1)], (x, y, z), shade, 40)
    ball((x, y, z + 0.01), 0.055, mat("lamp", "#fff2d8", 0.4, emit=("#ffd592", 9)))
    bend = [(x, y, z + 0.17), (x, y, z + 0.36), (x, y + reach * 0.35, z + 0.44), (x, y + reach * 0.8, z + 0.36), (x, y + reach, z + 0.28)]
    rod(bend, 0.016, arm, True)
    glow((x, y, z - 0.04), (x, y + 0.35, z - 1.5), 0.25, power, "#ffd49a")


def garage(half, back, high, lamps, left=None):
    """The hire firm's inside, on the Row as at Glasswharf: sunny walls, slate trusses, orange lamps, bare concrete."""
    left = -half if left is None else left
    middle, wide = (left + half) / 2, half - left
    sunny, slate = mat("sunny", "#e2b45c", 0.85), mat("truss", "#4e6470", 0.5)
    orange, iron = mat("shade", "#d9662b", 0.35, coat=0.5), mat("cord", "#2a3238", 0.5)
    bright = mat("lamp", "#fff2d8", 0.4, emit=("#ffd592", 9))
    box((middle, back / 2 + 0.2, -0.05), (wide, back, 0.1), mat("concrete in", "#b9b4aa", tex="microcement", tile=3.0, bump=0.1), 0)
    box((middle, back, high / 2), (wide, 0.2, high), sunny, 0)
    for x in (left + 0.1, half - 0.1):
        box((x, back / 2 + 0.25, high / 2), (0.2, back, high - 0.02), sunny, 0)
    box((middle, back / 2 + 0.3, high), (wide - 0.4, back, 0.08), mat("ceiling", "#7f8f94", 0.85), 0)
    bays = round((wide - 0.8) / 0.7)
    for y in (2.4, 5.2, 8.0):
        for z in (high - 0.68, high - 0.13):
            box((middle, y, z), (wide - 0.5, 0.09, 0.09), slate, 0.01)
        for k in range(bays):
            x = middle + (k - bays / 2) * 0.7
            rod([(x, y, high - 0.68), (x + 0.35, y, high - 0.13), (x + 0.7, y, high - 0.68)], 0.022, slate)
    duct = mat("duct", "#e0a53f", 0.4, coat=0.3)
    lathe([(0.24, -wide / 2 + 0.2), (0.24, wide / 2 - 0.2)], (middle, back - 1.4, high - 0.53), duct, 32, (0, math.pi / 2, 0))
    for x in lamps:
        for y in (3.4, 7.0):
            lathe([(0, 0.27), (0.05, 0.27), (0.08, 0.2), (0.33, 0.0), (0.32, 0.0), (0.06, 0.18)], (x, y, 2.62), orange, 40)
            ball((x, y, 2.66), 0.07, bright)
            lathe([(0.008, 0), (0.008, high - 2.9)], (x, y, 2.86), iron, 8)
            glow((x, y, 2.6), (x, y, 0), 0.6, 120, "#ffd9a0")


def short_lease():
    """The Short Lease on the Row: an old gabled garage in sage brick, its glazed door down, a little car nose-out."""
    look(14.4, -1.5)
    opening(3.2, 2.85, 1, "up")
    tones = [mat(f"brick{k}", c, 0.8, noise=120, bump=0.2) for k, c in enumerate(("#bfc9b4", "#b4bfa9", "#c9d2bf", "#aab69f"))]
    mortar, wash = mat("mortar", "#98a38f", 0.95), brickwork("#bfc9b4", "#afbba4", "#98a38f")
    slate, mustard = mat("slate", "#4e6470", 0.5, coat=0.2), mat("mustard", "#e2981c", 0.42, coat=0.3)
    iron, chrome = mat("iron", "#2a3238", 0.5, 0.4), mat("chrome", "#dfe4e8", 0.15, 1)
    orange = mat("orange", "#d9662b", 0.35, coat=0.5)
    concrete = mat("concrete", "#b9b4aa", tex="microcement", tile=3.0, bump=0.1)
    glass = pane(shine=0.09)
    rubber, wear = mat("rubber", "#22252a", 0.85), mat("wear", "#4a4e54", 0.8)
    paint = mat("road paint", "#f4efe2", 0.75)

    # the street, a dropped kerb and a painted way in
    flag, grout = mat("flag", "#cbc6ba", tex="microcement", tile=2.8, bump=0.1), mat("grout", "#948d80", 0.9)
    flags(-20, -2.0, -3.9, 0, flag, grout)
    flags(2.0, 20, -3.9, 0, flag, grout)
    box((0, -1.95, -0.06), (4.0, 3.9, 0.1), concrete, 0)
    box((0, 7, -0.12), (60, 14, 0.1), flag, 0)
    kerb(-3.9, mat("kerb", "#d8d2c6", 0.7, noise=60, bump=0.1), mat("road", "#43454a", 0.75, noise=160, bump=0.35))
    for k in range(4):
        box((0, -0.75 - k * 0.8, -0.006), (3.0, 0.36, 0.006), paint, 0)

    # the gable
    eaves, peak, half = 3.75, 6.35, 5.9
    slope = (peak - eaves) / half
    lean, long = math.atan(slope), math.hypot(half + 0.35, slope * (half + 0.35))
    for q in (-1, 1):
        for x0, x1, z0, z1 in ((1.75, 2.8, 0, 3.1), (5.1, half, 0, 3.1), (2.8, 5.1, 0, 0.8), (2.8, 5.1, 2.7, 3.1)):
            bricks(*sorted((q * x0, q * x1)), z0, z1, 0.0, tones, mortar, seed=int(x0 * 5 + z0) + q)
        # a factory window either side, small panes in iron
        c = q * 3.95
        for z in (0.82, 2.68):
            box((c, -0.03, z), (2.23, 0.1, 0.07), iron, 0.006)
        for x in (c - 1.15, c + 1.15):
            box((x, -0.03, 1.75), (0.07, 0.1, 1.9), iron, 0.006)
        sheet(c - 1.12, c + 1.12, 0.86, 2.64, -0.105, glass)
        for k in range(5):
            box((c - 1.12 + k * 0.56, -0.12, 1.75), (0.035, 0.05, 1.8), iron, 0.004)
        for k in range(4):
            box((c, -0.118, 0.86 + k * 0.593), (2.26, 0.045, 0.035), iron, 0.004)
        box((c, -0.1, 0.77), (2.5, 0.24, 0.09), slate, 0.012)
        # the roof's edge, slate over a mustard board
        x, z = q * (half + 0.35) / 2, eaves + slope * half - slope * (half + 0.35) / 2
        box((x, 0.35, z + 0.16), (long, 1.5, 0.1), slate, 0.02, (0, q * lean, 0))
        box((x, -0.36, z + 0.06), (long, 0.06, 0.2), mustard, 0.012, (0, q * lean, 0))
        box((q * half, -0.02, 1.88), (0.34, 0.16, 3.76), slate, 0.015)
    slab([(-half, 3.1), (half, 3.1), (half, eaves), (0, peak), (-half, eaves)], 0.0, 0.2, wash)
    slab([(0, peak + 0.24), (0.2, peak + 0.15), (0.2, peak - 0.1), (0, peak - 0.02), (-0.2, peak - 0.1), (-0.2, peak + 0.15)], -0.42, -0.34, slate)
    bricks(-1.75, 1.75, 3.0, 3.1, 0.0, tones, mortar, seed=9)

    # the name, painted on a slate board across the gable, two lamps over it
    box((0, -0.05, 4.02), (3.96, 0.1, 1.42), mustard, 0.015)
    box((0, -0.075, 4.02), (3.84, 0.1, 1.3), slate, 0.01)
    white = mat("sign white", "#fbfaf4", 0.5, emit=("#fff6e4", 0.35))
    for words, z in (("THE SHORT", 4.29), ("LEASE", 3.72)):
        lettering(words, (0, -0.13, z), 3.4, white, None, "enamel", 0.008, 0.74).scale.x = 1.25
    for q in (-1, 1):
        for z in (3.68, 3.8):
            box((q * 1.34, -0.128, z), (0.62, 0.008, 0.04), mustard, 0)
        dome(q * 1.15, -0.62, 4.98, orange, iron)

    # the door: a low panel and three lifts of glass in mustard rails, running up into the roof
    width, height = 3.2, 2.85
    for q in (-1, 1):
        box((q * 1.68, -0.02, 1.5), (0.16, 0.24, 3.0), slate, 0.012)
    box((0, -0.02, 2.93), (3.52, 0.26, 0.16), slate, 0.012)
    panes, low = 5, 0.42
    run, each = width / panes, (height - low) / 3
    for i, (z0, tall) in enumerate(((0, low), *((low + each * k, each) for k in range(3)))):
        for z in (z0 + 0.045, z0 + tall - 0.045):
            box((0, 0.0, z), (width - 0.008, 0.07, 0.082), mustard, 0.008)
        for k in range(panes + 1):
            x = min(max(-width / 2 + run * k, -width / 2 + 0.045), width / 2 - 0.045)
            box((x, 0.004, z0 + tall / 2), (0.08, 0.06, tall - 0.16), mustard, 0.006)
        if i == 0:
            box((0, 0.012, tall / 2), (width - 0.1, 0.03, tall - 0.15), mustard, 0)
        else:
            sheet(-width / 2 + 0.05, width / 2 - 0.05, z0 + 0.08, z0 + tall - 0.08, 0.01, glass)
    box((0, -0.06, 0.24), (0.34, 0.05, 0.05), chrome, 0.012)

    # inside: the little car and what stands behind it
    garage(5.7, 11.0, 3.88, (-3.4, -1.0, 1.0, 3.4))
    glow((0, 1.2, 3.7), (0, 3.4, 0.5), 3.0, 260, "#fff0d6", 0.6)
    for k in range(5):
        box((0, 1.0 + k * 0.85, 0.001), (2.4, 0.4, 0.006), paint, 0)
    car("compact07", (0.05, 3.3, 0), 14)
    car("ace11", (-3.3, 6.0, 0), 35, mat("slate paint", "#5f7f92", 0.25, 0.3, coat=1))
    car("shvan92", (3.4, 6.6, 0), -20, mat("cream paint", "#efe6d2", 0.25, coat=1))
    prop("ph-steel-frame-shelves-03", (0.4, 10.6, 0), 0, 2.1)
    person("student", "idle", (1.25, 2.4), 120)
    person("landlord", "idle", (-1.3, 4.6), 20)

    # out on the pavement: what is for hire by the hour, and the mechanic
    tyres(-2.15, -0.42, 4, rubber, wear)
    tyres(-2.85, -0.5, 2, rubber, wear)
    person("meterreader", "idle", (1.72, -1.05), -18)
    for k in range(3):
        prop("kit-street-scooter-parked", (2.7 + k * 0.62, -0.75, 0), 65)
    prop("kit-street-bike-stands", (-5.0, -1.0, 0), 0)
    person("rider", "idle", (4.95, -1.3), -40)
    leaf = mat("leaf", "#5f8f4c", 0.55)
    for x, y, tall, seed in ((-8.6, 5, 7, 3), (8.8, 5.5, 7.4, 6)):
        tree(x, y, tall, leaf, seed)
    walls = [mat(f"wall {k}", c, 0.85) for k, c in enumerate(("#c98f73", "#e0cda6", "#a9b7c2", "#d8b7a0"))]
    houses(13, walls, ((orange, paint), (slate, paint)), seed=5, start=-19, count=7, high=9.0)
    day(0.85, 4.4, (-0.6, -1.0, 0.9))
    sheen(((-5, 1.4), (-1.0, 0.4), (2.0, 0.6), (6, 1.6)), power=0.5)


# ---------------------------------------------------------------- Keyhole Lettings


def model_home(x, w, tall, wall, roof, lamp):
    """A home to let, small enough for a window: a gabled block with its lights on."""
    foot = 0.77
    walls = [(x - w / 2, foot), (x + w / 2, foot), (x + w / 2, foot + tall), (x, foot + tall + w * 0.45), (x - w / 2, foot + tall)]
    slab(walls, -0.02, 0.18, wall)
    for q in (-1, 1):
        box((x + q * w * 0.29, 0.08, foot + tall + w * 0.23), (w * 0.72, 0.24, 0.02), roof, 0.003, (0, q * math.atan(0.9), 0))
        for z in range(int(tall / 0.13)):
            box((x + q * w * 0.24, -0.024, 0.85 + z * 0.13), (0.045, 0.012, 0.065), lamp, 0)


def keyhole():
    """Keyhole Lettings: a little green office squeezed between two tall houses, a bow window, a keyhole in its door."""
    look(13.0, -1.2)
    door = -0.93
    opening(1.04, 2.25, 1, "swing", door)
    green, dark = mat("green", "#2f5d4a", 0.32, coat=0.5), mat("dark green", "#234838", 0.35, coat=0.5)
    gilt = mat("gilt", "#f2c86b", 0.24, 1)
    gold = mat("gold leaf", "#ffcf5c", 0.3, 0.6, emit=("#ffb52e", 0.7))
    plaster, trim = mat("plaster", "#efe3cb", 0.85, noise=30, bump=0.06), mat("trim", "#faf5ea", 0.55)
    oak = mat("oak", "#d9a066", tex="oak-warm", tile=1.2, bump=0.2)
    iron = mat("iron", "#262b2b", 0.5, 0.4)
    slates = mat("slates", "#56616b", 0.7, noise=20, bump=0.2)
    glass = pane(shine=0.09)

    flag, grout = mat("flag", "#cfc8ba", tex="microcement", tile=2.8, bump=0.1), mat("grout", "#968e80", 0.9)
    flags(-20, 20, -3.3, 0, flag, grout, 0.9, 0.6)
    kerb(-3.3, mat("kerb", "#dcd4c6", 0.7, noise=60, bump=0.1), mat("road", "#45474b", 0.75, noise=160, bump=0.35))
    box((0, 7, -0.05), (30, 14, 0.1), oak, 0)

    # the house itself: cream, two floors and a steep gable, no wider than a bus
    half, eaves, peak = 1.86, 4.85, 6.05
    lean, long = math.atan((peak - eaves) / half), math.hypot(half, peak - eaves) + 0.12
    slab([(-half, 3.6), (half, 3.6), (half, eaves), (0, peak), (-half, eaves)], 0.0, 0.2, plaster)
    for q in (-1, 1):
        box((q * half / 2, 0.3, (eaves + peak) / 2 + 0.09), (long, 1.1, 0.1), slates, 0.02, (0, q * lean, 0))
        box((q * half / 2, -0.24, (eaves + peak) / 2 + 0.02), (long, 0.05, 0.16), trim, 0.012, (0, q * lean, 0))
    slab([(0, peak + 0.2), (0.16, peak + 0.06), (0.16, peak - 0.12), (0, peak - 0.02), (-0.16, peak - 0.12), (-0.16, peak + 0.06)], -0.3, -0.2, trim)
    box((0, -0.02, 4.42), (1.36, 0.1, 1.16), trim, 0.012)
    box((0, -0.05, 4.42), (1.2, 0.08, 1.0), mat("upstairs", "#ffe1ae", 0.6, emit=("#ffcd88", 0.5)), 0)
    for q in (-1, 1):
        curtain(q * 0.42 - 0.18, q * 0.42 + 0.18, -0.1, 3.92, 4.92, mat("linen", "#f7efdf", 0.9), 0.09, 0.012)
    sheet(-0.6, 0.6, 3.92, 4.92, -0.12, glass)
    for x in (-0.2, 0.2):
        box((x, -0.13, 4.42), (0.03, 0.03, 1.0), trim, 0.004)
    box((0, -0.13, 4.46), (1.2, 0.034, 0.04), trim, 0.004)
    box((0, -0.16, 3.83), (1.5, 0.26, 0.16), dark, 0.02)
    leaves((0, -0.18, 3.86), (1.42, 0.26, 0.2), mat("geranium leaf", "#5b8a48", 0.55), seed=3, leaf=0.04)
    pick = random.Random(8)
    blooms = [(pick.uniform(-0.66, 0.66), pick.uniform(-0.32, -0.18), pick.uniform(4.0, 4.11)) for _ in range(34)]
    studs(blooms, 0.034, mat("geranium", "#d2473f", 0.6))

    # the shop front: a green board with the name in gold leaf, pilasters, the door and the bow
    box((0, -0.06, 3.1), (2 * half, 0.2, 0.96), green, 0.015)
    box((0, -0.17, 3.1), (2 * half - 0.2, 0.02, 0.8), dark, 0.01)
    box((0, -0.16, 3.63), (2 * half + 0.16, 0.42, 0.1), green, 0.025)
    box((0, -0.12, 2.6), (2 * half + 0.06, 0.32, 0.06), green, 0.015)
    lettering("KEYHOLE", (0, -0.2, 3.24), 2.92, gold, None, "didone", 0.018, 0.68)
    lettering("LETTINGS", (0, -0.2, 2.86), 1.62, gold, None, "didone", 0.014)
    for q in (-1, 1):
        box((q * 1.18, -0.19, 2.86), (0.5, 0.01, 0.022), gold, 0)
        x = q * (half - 0.11)
        box((x, -0.05, 1.3), (0.22, 0.2, 2.6), green, 0.015)
        box((x, -0.16, 1.35), (0.1, 0.02, 2.1), dark, 0.01)
        box((x, -0.07, 0.14), (0.28, 0.28, 0.28), dark, 0.015)
    box((-0.26, -0.02, 1.3), (0.3, 0.2, 2.6), green, 0.015)
    box((door - 0.62, -0.02, 1.3), (0.2, 0.2, 2.6), green, 0.015)
    box((door, 0.0, 2.28), (1.06, 0.16, 0.06), green, 0.01)
    sheet(door - 0.52, door + 0.52, 2.31, 2.58, 0.02, glass)
    box((door, -0.32, 0.0), (1.3, 0.5, 0.05), mat("step", "#d9d2c4", 0.7), 0.015)

    # the door: a round pane over a skirt, the shape of a keyhole, edged in brass
    width, height = 1.04, 2.25
    middle, r, low, turn = 1.6, 0.25, 0.92, math.radians(-58)
    turns = [math.pi / 2 - (math.pi / 2 - turn) * k / 24 for k in range(25)]
    hole = [(r * math.cos(t), middle + r * math.sin(t)) for t in turns] + [(0.27, low), (0, low)]
    for q in (-1, 1):
        edge = q * (width / 2 - 0.004)
        shape = [(0, height - 0.004), (edge, height - 0.004), (edge, 0.006), (0, 0.006)]
        slab([(door + x, z) for x, z in shape + [(q * x, z) for x, z in reversed(hole)]], -0.03, 0.03, green)
    rim = [(door + x, -0.036, z) for x, z in hole] + [(door - x, -0.036, z) for x, z in reversed(hole)]
    rod([*rim, rim[0]], 0.02, gilt)
    sheet(door - 0.27, door + 0.27, low, middle + r, 0.0, glass)
    box((door, -0.034, 0.47), (0.8, 0.02, 0.54), dark, 0.012)
    box((door, -0.044, 0.47), (0.68, 0.02, 0.42), green, 0.012)
    knob = [(0, 0.075), (0.036, 0.06), (0.04, 0.03), (0.018, 0.0), (0.045, 0.0)]
    lathe(knob, (door + 0.43, -0.03, 1.08), gilt, 32, (math.pi / 2, 0, 0))
    box((door, -0.036, 0.1), (0.96, 0.01, 0.13), gilt, 0)

    # the bow window: curved glass in small panes on a panelled green belly
    cx, reach, out = 0.86, 0.98, 0.42
    big = (reach**2 + out**2) / (2 * out)
    centre, spread = (cx, big - out), math.degrees(math.asin(reach / big))
    a0, a1 = 270 - spread, 270 + spread
    for more, z0, z1, m, thick in (
        (0, 0.0, 0.72, green, 0.08),
        (0.05, 0.68, 0.77, dark, 0.16),
        (0.03, 0.0, 0.12, dark, 0.1),
        (-0.02, 0.77, 2.4, glass, 0),
        (0.03, 2.38, 2.56, green, 0.12),
        (0.08, 2.54, 2.6, dark, 0.2),
        *((0, z - 0.014, z + 0.014, trim, 0.04) for z in (1.18, 1.59, 2.0)),
    ):
        curved(big + more, centre, z0, z1, m, a0, a1, thick)

    def on_bow(share, more=0.0):
        t = math.radians(a0 + (a1 - a0) * share)
        return (centre[0] + (big + more) * math.cos(t), centre[1] + (big + more) * math.sin(t)), t + math.pi / 2

    for k in range(7):
        at, way = on_bow(k / 6, -0.02)
        box((*at, 1.58), (0.055 if k in (0, 6) else 0.028, 0.045, 1.64), trim, 0.005, (0, 0, way))
        if k < 6:
            at, way = on_bow((k + 0.5) / 6, 0.004)
            box((*at, 0.4), (0.24, 0.02, 0.4), dark, 0.01, (0, 0, way))
    # in it, on an oak shelf: the homes to let, small, with their lights on
    box((cx, 0.1, 0.74), (1.6, 0.6, 0.05), oak, 0.01)
    tiny = mat("tiny", "#ffe6b4", 0.5, emit=("#ffd48e", 1.6))
    for x, w, tall, c in ((0.3, 0.26, 0.3, "#c98f73"), (0.68, 0.22, 0.44, "#e0cda6"), (1.05, 0.3, 0.26, "#a9b7c2"), (1.42, 0.22, 0.38, "#d8b7a0")):
        model_home(x, w, tall, mat("model", c, 0.7), slates, tiny)
    glow((cx, 0.0, 2.36), (cx, 0.05, 0.8), 1.2, 26, "#ffdca8", 0.3)

    # inside: sage boards over oak, the desk, the key cabinet, and the Landlord himself
    back = 6.2
    sage, groove = mat("sage", "#90a68a", 0.8), mat("groove", "#6d8c5e", 0.9)
    box((0, back, 1.6), (3.6, 0.12, 3.4), sage, 0)
    for k in range(12):
        box((-1.75 + k * 0.32, back - 0.07, 1.6), (0.012, 0.02, 3.3), groove, 0)
    for q in (-1, 1):
        box((q * 1.78, back / 2 + 0.15, 1.6), (0.08, back, 3.4), sage, 0)
    box((0, back / 2 + 0.2, 3.3), (3.6, back, 0.08), trim, 0)
    box((0.1, 2.7, 0.5), (3.2, 0.6, 1.0), trim, 0.03)
    box((0.1, 2.68, 1.03), (3.3, 0.74, 0.06), mat("desk top", "#1f7a63", 0.4, coat=0.4), 0.02)
    prop("kit-luxe-bankers-lamp", (-0.55, 2.7, 1.06), 0, 0.42)
    box((-0.75, back - 0.14, 1.9), (0.9, 0.12, 0.8), oak, 0.02)
    studs([(-1.05 + i * 0.2, back - 0.23, 1.68 + j * 0.2) for i in range(4) for j in range(3)], 0.035, gilt)
    person("landlord", "idle", (-1.2, 3.2, 0.6), 0)
    globe = mat("globe", "#fff3dc", 0.4, emit=("#ffe2b0", 6))
    for x, y in ((0.55, 1.6), (1.35, 4.0)):
        ball((x, y, 2.3), 0.13, globe)
        lathe([(0.008, 0), (0.008, 0.9)], (x, y, 2.4), gilt, 8)
        glow((0, y, 3.1), (0, y, 0), 1.4, 110, "#ffe0b4")

    # its big neighbours, and what stands between their doors and the kerb
    sash = mat("sash", "#5f7487", 0.1, coat=1)
    base = mat("base", "#8d857a", 0.8, noise=40, bump=0.15)
    awake, linen = mat("awake", "#ffe1ae", 0.6, emit=("#ffcd88", 0.8)), mat("linen", "#f4ead6", 0.9)
    left, right = brickwork("#b9694f", "#a35a43", "#cdb9a4"), brickwork("#d9c6a3", "#c9b48f", "#b8a888")
    for q, m in ((-1, left), (1, right)):
        side = q * (half + 3.35)
        box((side, 0.5, 5.5), (6.6, 1.2, 11), m, 0)
        box((side, -0.14, 3.55), (6.6, 0.24, 0.22), trim, 0.02)
        box((side, -0.13, 0.3), (6.6, 0.14, 0.6), base, 0.01)
        for c in (1.45, 3.75):
            x = q * (half + c)
            for z, tall in ((2.0, 2.0), (5.3, 1.9)):
                box((x, -0.13, z), (1.26, 0.1, tall + 0.16), trim, 0.012)
                home = (q, c, z) == (1, 1.45, 5.3)
                box((x, -0.16, z), (1.1, 0.08, tall), awake if home else sash, 0)
                if home or (q, c, z) in ((-1, 3.75, 5.3), (-1, 1.45, 2.0), (1, 3.75, 2.0)):
                    for side in (-0.4, 0.4):
                        curtain(x + side - 0.15, x + side + 0.15, -0.2, z - tall / 2, z + tall / 2, linen, 0.075, 0.01)
                box((x, -0.225, z), (0.035, 0.03, tall), trim, 0.004)
                box((x, -0.225, z), (1.1, 0.034, 0.045), trim, 0.004)
                box((x, -0.2, z - tall / 2 - 0.1), (1.4, 0.28, 0.1), trim, 0.015)
    lamp_post(3.1, -2.5, 3.1, iron)
    person("freeloader", "look-around", (2.55, -1.2), -60)
    lathe([(0, 0), (0.17, 0), (0.22, 0.4), (0.2, 0.4), (0, 0.36)], (-2.35, -0.45, 0), iron)
    leaves((-2.35, -0.45, 0.36), (0.42, 0.42, 0.6), mat("bay", "#4d7a45", 0.55), seed=6, leaf=0.045)
    day(0.85, 4.2, (-0.45, -1.0, 0.95))
    sheen(((-4, 1.0), (-1.0, 0.25), (1.4, 0.4), (5, 1.4)), power=0.45)


def short_lease_glasswharf():
    """The Short Lease at Glasswharf: a drive-in bay under one long mustard canopy, the name standing on it, a corner
    of curved glass full of scooters, the barrier up."""
    look(15.6, -1.65)
    opening(3.3, 2.75, 1, "slide")
    slate, dark = mat("slate", "#4e6470", 0.42, coat=0.3), mat("dark slate", "#2b3840", 0.45, coat=0.3)
    mustard, white = mat("mustard", "#e9ab22", 0.42, coat=0.3), mat("white", "#f4f1e8", 0.5)
    chrome = mat("chrome", "#dfe4e8", 0.12, 1)
    orange = mat("orange", "#d9662b", 0.35, coat=0.5)
    glass = pane(shine=0.0)  # any shine comes out as grain over the car at few samples
    concrete = mat("concrete", "#a9a6a2", tex="microcement", tile=3.2, bump=0.1)
    paint = mat("paint", "#f4efe2", 0.7)

    # the forecourt, one arrow in
    box((0, -2.2, -0.05), (40, 4.4, 0.1), concrete, 0)
    box((0, 32, -0.12), (160, 64, 0.1), concrete, 0)
    for x in (-6, -2.4, 2.4, 6):
        box((x, -2.2, 0.001), (0.014, 4.4, 0.003), dark, 0)
    kerb(-4.4, mat("kerb", "#c9c6c0", 0.6, noise=60, bump=0.1), mat("road", "#34363d", 0.4, noise=160, bump=0.35))
    me = bpy.data.meshes.new("arrow")
    shaft = [(-0.16, -3.6), (0.16, -3.6), (0.16, -1.9), (0.5, -1.9), (0, -1.0), (-0.5, -1.9), (-0.16, -1.9)]
    me.from_pydata([(x, y, 0.004) for x, y in shaft], [], [tuple(range(7))])
    me.materials.append(paint)
    link(bpy.data.objects.new("arrow", me))
    for q in (-1, 1):
        box((q * 1.75, -2.0, 0.002), (0.1, 3.9, 0.006), mustard, 0)

    # the low building: slate on the left, the bay, then glass that runs round the corner
    top, high = 3.35, 3.95
    box((-4.7, 0.2, top / 2), (5.6, 0.4, top), slate, 0.02)
    for k in range(18):
        box((-7.35 + k * 0.31, -0.01, top / 2), (0.02, 0.03, top - 0.1), dark, 0)
    box((-4.7, -0.03, 1.0), (5.6, 0.04, 0.16), mustard, 0.004)
    for q in (-1, 1):
        box((q * 1.75, 0.0, 1.48), (0.2, 0.34, 2.96), dark, 0.015)
    box((0, 0.0, 2.86), (3.3, 0.33, 0.2), dark, 0.015)
    glazing(-1.65, 1.65, 2.96, top, (-1.6, -0.55, 0.55, 1.6), (top - 0.03,), dark, glass, 0.05, 0.14)
    glazing(1.85, 5.6, 0.1, top, (3.1, 4.35, 5.58), (0.13, 1.0, top - 0.03), dark, glass, 0.05, 0.14)
    turn = (5.6, 1.5)
    curved(1.5, turn, 0.1, top, glass, 270, 360)
    for z0, z1 in ((0.0, 0.16), (0.975, 1.025), (top - 0.06, top)):
        curved(1.52, turn, z0, z1, dark, 270, 360, 0.08)
    curved(1.52, turn, 0.1, top, dark, 299, 301, 0.08, 4)
    curved(1.52, turn, 0.1, top, dark, 329, 331, 0.08, 4)
    box((3.73, 0.02, 0.05), (3.8, 0.2, 0.1), dark, 0.01)
    box((-1.6, 0.5, (top + high) / 2), (12.0, 1.02, high - top), slate, 0.02)
    box((4.9, 0.72, (top + high) / 2), (1.4, 1.44, high - top), slate, 0)
    curved(1.52, turn, top, high, slate, 270, 360, 0.3)

    # the canopy, one blade of mustard on two slate posts, light in its belly
    front, low = -2.45, 3.42
    box((0.35, front / 2 + 0.1, low + 0.2), (9.6, -front + 0.2, 0.4), mustard, 0.05)
    box((0.35, front / 2 + 0.1, low - 0.01), (9.3, -front - 0.1, 0.03), white, 0)
    box((0.35, front - 0.005, low + 0.2), (9.62, 0.02, 0.05), white, 0)
    tube = mat("tube", "#ffffff", 0.4, emit=("#fff0d8", 7))
    for y in (-0.7, -1.7):
        box((0.35, y, low - 0.035), (8.6, 0.07, 0.03), tube, 0)
        glow((0.35, y, low - 0.06), (0.35, y, 0), 8.4, 190, "#ffe9cc", 0.15)
    for x in (-4.0, 4.7):
        lathe([(0.11, 0), (0.11, low)], (x, -1.9, 0), slate, 32)

    # the name, standing on the canopy's edge on its own frame
    face = mat("face", "#fffdf6", 0.4, emit=("#fff4dd", 3.0))
    for words, z in (("THE SHORT", 4.94), ("LEASE", 4.29)):
        o = lettering(words, (0, front + 0.1, z), 9, face, mustard, "enamel", 0.06, 0.8)
        o.scale.x = 3.0 / width_of(o) if words != "LEASE" else 1.72
    for z in (4.0, 4.6, 5.26):
        rod([(-1.6, front + 0.3, z), (1.6, front + 0.3, z)], 0.016, dark)
    for k in range(6):
        x = -1.5 + k * 0.6
        rod([(x, front + 0.3, 3.8), (x, front + 0.3, 5.26)], 0.016, dark)
        rod([(x, front + 0.3, 5.1), (x, front + 1.2, 3.8)], 0.012, dark)

    # the bay's one big pane, on a rail
    width, height = 3.3, 2.75
    for q in (-1, 1):
        box((q * (width / 2 - 0.035), 0.03, height / 2), (0.066, 0.06, height - 0.008), mustard, 0.006)
    for z, tall in ((0.09, 0.17), (height - 0.04, 0.07)):
        box((0, 0.034, z), (width - 0.14, 0.05, tall), mustard, 0.006)
    sheet(-width / 2 + 0.07, width / 2 - 0.07, 0.17, height - 0.07, 0.03, glass)
    rod([(1.44, -0.0, 0.85), (1.44, -0.08, 0.88), (1.44, -0.08, 1.7), (1.44, 0.0, 1.73)], 0.02, chrome)

    # the barrier, up: striped, on its box
    box((-2.02, -1.55, 0.5), (0.3, 0.34, 1.0), mustard, 0.03)
    box((-2.02, -1.55, 1.02), (0.34, 0.38, 0.06), dark, 0.015)
    ball((-2.02, -1.55, 1.12), 0.07, mat("beacon", "#ff9a3c", 0.4, emit=("#ff8a1e", 6)))
    a = math.radians(108)
    for k in range(8):
        d = 0.14 + k * 0.29
        at = (-2.02 + d * math.cos(a), -1.76, 0.86 + d * math.sin(a))
        box(at, (0.29, 0.05, 0.1), orange if k % 2 else white, 0.004, (0, -a, 0))

    # inside: a hatchback in slate blue with its nose out, scooters round the glass corner
    garage(7.0, 11.0, 3.6, (-1.0, 1.0, 4.2), -2.2)
    glow((0, 1.2, 3.3), (0, 3.4, 0.5), 2.6, 240, "#fff0d6", 0.5)
    glow((4.4, 0.9, 3.2), (4.4, 1.6, 0.5), 3.0, 200, "#fff0d6", 0.5)
    for k in range(5):
        box((0, 1.0 + k * 0.85, 0.002), (2.4, 0.4, 0.006), paint, 0)
    car("sigil07", (0, 3.6, 0), -20, mat("slate paint", "#3f7488", 0.22, 0.3, coat=1))
    car("compact07", (4.9, 5.2, 0), -35)
    lathe([(0, 0.08), (1.9, 0.08), (1.95, 0.0)], (4.4, 1.9, 0), white, 64)
    for k in range(4):
        prop("kit-street-scooter-parked", (2.75 + k * 0.72, 1.35, 0.06), 70)
    person("server", "idle", (1.35, 1.7), -25)
    person("musician", "idle", (3.4, 2.7), 20)
    person("student", "idle", (-1.25, 5.2), 40)

    # outside: the mechanic, one waiting, planting along the slate
    person("meterreader", "idle", (1.92, -1.25), -14)
    person("rider", "walk", (5.3, -1.2), -70)
    tyres(-2.75, -0.45, 3, mat("rubber", "#22252a", 0.85), mat("wear", "#4a4e54", 0.8))
    leaf = mat("grass", "#6d8f55", 0.55)
    box((-5.2, -0.5, 0.2), (3.6, 0.5, 0.4), dark, 0.02)
    leaves((-5.2, -0.5, 0.34), (3.5, 0.46, 0.5), leaf, seed=5)

    panes = (mat("far lit", "#ffdca8", 0.6, emit=("#ffcf8c", 1.5)), mat("far dark", "#5f7fa0", 0.12, coat=1))
    walls = [mat(f"block {k}", c, 0.7) for k, c in enumerate(("#8c97b0", "#a08fa6", "#7f8db0"))]
    for k, (x, w, n) in enumerate(((-22, 12, 9), (21, 11, 8), (-38, 14, 11), (36, 13, 10), (-54, 14, 9), (52, 14, 10))):
        lit_block(x, 62 + k, w, n, walls[k % 3], panes, walls[(k + 1) % 3], bay=2.0, seed=80 + k, odds=0.35)
    heaven("#4a66b8", "#ffc59a", 0.85, 0.0, 0.62, "#ffb7a0", 0.35)
    sheen(((-4, 1.0), (-1.0, 0.3), (2.6, 0.5), (6, 1.4)), "#ffd9c0", 0.3)
    glow((0, -7, 6.5), (0, 0, 2.4), 12, 330, "#ffdcc8", 4)


def overnight_ninth():
    """The Overnight's ninth floor: the landing, a red runner to a brass lift with the sun on its doors, 9 on its dial."""
    look(11.4, -1.3)
    opening(1.7, 2.4)
    brass, bright = mat("brass", "#dfc878", 0.24, 1), mat("bright brass", "#f0d890", 0.16, 1)
    marble, plaster = mat("marble", "#ece4d4", 0.3, coat=0.3, noise=6, bump=0.02), mat("plaster", "#efe9dc", 0.9)
    plum, timber = mat("plum", PLUM, 0.6, sheen=0.4), mat("timber", "#4f301d", 0.5, coat=0.3)
    red, gold = mat("carpet", "#6a1e22", 0.95, sheen=0.15, noise=500, bump=0.3), mat("border", "#d8b46c", 0.85)
    teal, deep = mat("teal", "#2f4f58", 0.5, coat=0.2), mat("deep teal", "#284550", 0.5, coat=0.2)
    wide, high, near = 5.9, 3.85, -10.0

    # floor, walls, a ceiling in coffers
    checks(-6.0, 6.0, near, 0.0, marble, mat("sage", "#7f8f7f", 0.22, coat=0.4), 0.6)
    box((0, -2.6, 0.006), (2.3, 5.2, 0.012), gold, 0.003)
    box((0, -2.6, 0.009), (2.08, 4.98, 0.012), red, 0.003)
    for q in (-1, 1):
        box((q * wide, near / 2, high / 2), (0.1, -near, high), plaster, 0)
    box((0, near / 2, high + 0.05), (12, -near, 0.1), plaster, 0)
    for y in (-0.12, -2.0, -3.9, -5.8):
        box((0, y, high - 0.11), (12, 0.24, 0.24), timber, 0.02)
    for x in (-4.4, -2.2, 2.2, 4.4):
        box((x, near / 2, high - 0.1), (0.24, -near, 0.2), timber, 0.02)

    # the lift wall: marble to a brass rail, plaster over it, two lifts, a way through to the corridor
    def wall(x0, x1, z0, z1, m, y=0.1):
        box(((x0 + x1) / 2, y, (z0 + z1) / 2), (x1 - x0, 0.2, z1 - z0), m, 0)

    for q in (-1, 1):
        a, b = sorted((q * 1.2, q * 2.75))
        wall(a, b, 0, 1.15, teal)
        for x in ((a + b) / 2 - 0.33, (a + b) / 2 + 0.33):
            box((x, -0.005, 0.68), (0.56, 0.03, 0.74), teal, 0.012)
            box((x, -0.012, 0.68), (0.46, 0.03, 0.64), deep, 0.012)
        wall(a, b, 1.15, high, plaster)
        box(((a + b) / 2, -0.02, 1.17), (b - a, 0.06, 0.07), brass, 0.01)
        box(((a + b) / 2, -0.01, 0.1), (b - a, 0.05, 0.2), timber, 0.01)
        a, b = sorted((q * 2.75, q * 5.9))
        wall(a, b, 2.75, high, plaster)
        wall(*sorted((q * 5.4, q * 5.9)), 0, 2.75, plaster)
        box((q * 2.79, -0.03, 1.38), (0.12, 0.12, 2.76), brass, 0.012)
        box((q * 5.36, -0.03, 1.38), (0.12, 0.12, 2.76), brass, 0.012)
        box((q * 4.075, -0.03, 2.75), (2.44, 0.118, 0.12), brass, 0.012)
    wall(-1.2, 1.2, 2.6, high, plaster)

    # the lift: a stepped brass surround, its doors with a sun on them
    for k, out in enumerate((0.04, 0.09, 0.14)):
        x, z = 0.85 + 0.065 + k * 0.13, 2.4 + 0.06 + k * 0.12
        for q in (-1, 1):
            box((q * x, 0.05 - out, z / 2 + 0.03), (0.126, 0.2, z + 0.06), brass, 0.012)
        box((0, 0.05 - out, z), (2 * x - 0.13, 0.2, 0.116), brass, 0.012)
    each = 0.85
    meeting(brass, 0.05, 0.05)
    for q in (-1, 1):
        box((q * each / 2, 0.05, 1.2), (each - 0.004, 0.05, 2.392), brass, 0.004)
        for k in range(1, 9):
            t = math.pi / 2 * k / 9
            reach = min((each - 0.06) / max(math.cos(t), 1e-3), (2.4 - 0.95) / max(math.sin(t), 1e-3)) - 0.03
            start = 0.24
            rod([(q * start * math.cos(t), 0.018, 0.92 + start * math.sin(t)), (q * reach * math.cos(t), 0.018, 0.92 + reach * math.sin(t))], 0.013, bright)
        rod([(q * 0.22 * math.cos(t), 0.018, 0.92 + 0.22 * math.sin(t)) for t in [math.pi / 2 * k / 12 for k in range(13)]], 0.016, bright)
        box((q * each / 2, 0.02, 0.9), (each - 0.03, 0.02, 0.03), bright, 0.004)
        for k in range(6):
            box((q * (0.08 + k * 0.142), 0.02, 0.46), (0.07, 0.02, 0.74), bright, 0.008)
    box((0, -0.03, 0.004), (1.7, 0.16, 0.012), brass, 0)

    # the dial: half a clock over the door, the needle and the number at nine
    glowing = mat("nine", "#ffe9b8", 0.3, 0.2, emit=("#ffdf9c", 2.6))
    base, r = 2.8, 0.82
    fan = [(r * math.cos(t), base + r * math.sin(t)) for t in [math.pi * k / 40 for k in range(41)]]
    slab(fan, -0.05, 0.02, plum)
    rod([(x, -0.06, z) for x, z in fan], 0.035, brass)
    rod([(-r, -0.06, base), (r, -0.06, base)], 0.035, brass)
    for k in range(1, 13):
        t = math.pi - math.pi * k / 13
        a, b = (0.68, 0.76)
        rod([(a * math.cos(t), -0.065, base + a * math.sin(t)), (b * math.cos(t), -0.065, base + b * math.sin(t))], 0.011 if k != 9 else 0.026, bright if k != 9 else glowing)
    lettering("9", (0, -0.08, base + 0.33), 9, glowing, None, "didone", 0.02, 0.78)
    glow((0, -0.8, base + 0.4), (0, 0, base + 0.3), 0.8, 12, "#ffdba0")

    # call buttons, lamps, two palms, a chair to wait in
    box((1.62, -0.03, 1.3), (0.13, 0.05, 0.34), brass, 0.012)
    for z, on in ((1.37, True), (1.23, False)):
        ball((1.62, -0.055, z), 0.026, glowing if on else bright)
    globe = mat("globe", "#fff3dc", 0.4, emit=("#ffe2b0", 6))
    for q in (-1, 1):
        x = q * 2.02
        box((x, -0.02, 2.2), (0.09, 0.05, 0.42), brass, 0.015)
        rod([(x, -0.03, 2.2), (x, -0.14, 2.2)], 0.014, brass)
        ball((x, -0.18, 2.3), 0.125, globe)
        glow((x, -0.5, 2.3), (x, 0, 2.2), 0.4, 26, "#ffd9a0")
        prop("kit-luxe-palm-potted", (q * 1.98, -0.42, 0), 40 * q, 1.25)
    prop("kit-luxe-chandelier-ring", (0, -4.4, 3.0), 0, scale=1.12)
    glow((0, -3.0, 3.5), (0, -1.2, 0), 2.2, 210, "#ffecd2")
    glow((0, -5.0, 3.6), (0, 0, 1.6), 5, 170, "#ffe6c8", 1.0)

    # left, the corridor going away: the runner, doors, lamps; right, a window on the city and somewhere to sit
    depth = 13.0
    for x in (-5.4, -2.75):
        box((x, depth / 2 + 0.2, 1.4), (0.1, depth, 2.8), plaster, 0)
        side = 1 if x < -4 else -1
        box((x + side * 0.06, depth / 2 + 0.2, 1.17), (0.03, depth, 0.07), brass, 0)
        box((x + side * 0.055, depth / 2 + 0.2, 0.55), (0.02, depth, 1.1), teal, 0)
        for y in (2.6, 6.2, 9.8):
            box((x + side * 0.07, y, 1.08), (0.06, 1.0, 2.14), timber, 0.01)
            box((x + side * 0.05, y, 1.1), (0.06, 1.2, 2.26), brass, 0.01)
    box((-4.075, depth, 1.4), (2.7, 0.1, 2.8), plum, 0)
    box((-4.075, depth / 2, 2.8), (2.7, depth, 0.06), plaster, 0)
    box((-4.075, depth / 2, -0.03), (2.7, depth, 0.06), marble, 0)
    box((-4.075, depth / 2, 0.004), (1.5, depth, 0.012), gold, 0)
    box((-4.075, depth / 2, 0.007), (1.34, depth, 0.012), red, 0)
    for y in (1.6, 5.0, 8.4, 11.6):
        ball((-4.075, y, 2.6), 0.12, globe)
        glow((-4.075, y, 2.45), (-4.075, y, 0), 0.8, 60, "#ffdcae")
    box((4.075, 2.4, -0.03), (2.7, 4.8, 0.06), marble, 0)
    box((4.075, 2.4, 2.8), (2.7, 4.8, 0.06), plaster, 0)
    for x in (2.75, 5.4):
        box((x, 2.4, 1.4), (0.1, 4.8, 2.8), plaster, 0)
    glazing(2.8, 5.35, 0.5, 2.78, (2.84, 3.65, 4.5, 5.31), (0.53, 2.74), timber, pane(shine=0.05), 0.07, 0.12, 4.6)
    box((4.075, 4.6, 0.25), (2.6, 0.14, 0.5), marble, 0)
    night_wall = mat("night", "#24306a", 1, emit=("#2a3a86", 0.8))
    sheet(-6, 16, -4, 12, 30, night_wall)
    panes = (mat("far lit", "#ffd9a0", 0.6, emit=("#ffc878", 2.0)), mat("far dark", "#1d2440", 0.3))
    for k, (x, w, n) in enumerate(((5.0, 1.6, 2), (6.9, 1.7, 5), (8.8, 1.8, 3), (11.0, 2.0, 6), (13.4, 2.2, 4))):
        lit_block(x, 24 + k, w, n, mat("far", "#3c3a5c", 0.95), panes, mat("far ledge", "#4a4a70", 0.95), 0.62, 0.42, 2, 90 + k, 0.45)
    prop("kit-luxe-lounge-chair-velvet", (4.2, 2.7, 0), 20, scale=1.25)
    prop("kit-luxe-plant-bird-of-paradise", (3.25, 3.9, 0), 0, 1.6)
    glow((4.1, 1.8, 2.65), (4.1, 2.4, 0), 0.9, 70, "#ffdcae")
    person("influencer", "idle", (4.35, 1.2), -20)
    person("caretaker", "idle", (-3.9, 3.4), 20)
    # the bright end of the landing behind us, seen only in the brass
    for x, w, power in ((-4.2, 2.4, 0.9), (-1.1, 1.3, 1.5), (1.3, 1.0, 1.1), (4.0, 2.6, 0.8)):
        o = sheet(x - w / 2, x + w / 2, 0.3, 3.7, -9.4, lit("#ffe3b8", power))
        o.visible_camera = o.visible_diffuse = o.visible_transmission = False
    indoors(high + 0.2)
    night(0.2)


def lounger(x, y, frame, cushion, towel, stripe, turn=0):
    """A pool bed with its back up and a striped towel over it."""
    with placed((x, y, 0), turn):
        box((0, 0, 0.26), (0.66, 1.75, 0.05), frame, 0.01)
        for q in (-1, 1):
            for d in (-0.75, 0.7):
                box((q * 0.29, d, 0.12), (0.045, 0.045, 0.25), frame, 0.006)
        box((0, -0.28, 0.32), (0.6, 1.12, 0.09), cushion, 0.03)
        box((0, 0.53, 0.5), (0.6, 0.66, 0.09), cushion, 0.03, (0.7, 0, 0))
        box((0, -0.35, 0.372), (0.44, 0.8, 0.02), towel, 0.008)
        for d in (-0.62, -0.08):
            box((0, d, 0.384), (0.445, 0.07, 0.004), stripe, 0)


def parasol(x, y, tall, canvas, pole, open_=1.15):
    lathe([(0.02, 0), (0.02, tall)], (x, y, 0), pole, 16)
    lathe([(0.24, 0), (0.24, 0.07), (0.03, 0.1)], (x, y, 0), pole, 32)
    lathe([(0, 0.34), (open_ * 0.5, 0.19), (open_, 0), (open_, -0.12)], (x, y, tall - 0.3), canvas, 8)


def overnight_roof():
    """The Overnight's roof at night: a slim glass hut at the stairhead, the pool glowing behind it, the city all round."""
    look(13.6, -1.45, eye=2.5)
    opening(1.6, 2.4, 1, "swing")
    bronze, brass = mat("bronze", "#4a4238", 0.35, 0.6), mat("brass", "#dfc878", 0.24, 1)
    stone, joint = mat("stone", "#d8d0c0", tex="microcement", tile=2.6, bump=0.08), mat("joint", "#8f877a", 0.9)
    deck = mat("deck", "#b98b62", tex="oak-boards", tile=2.0, bump=0.2)
    glass = pane("#f2f8fa", 0.07)
    leaf = mat("leaf", "#4f8050", 0.55)
    canvas, cushion = mat("canvas", "#efe6d2", 0.85), mat("cushion", "#9fb3a6", 0.9)
    towel, stripe = mat("towel", "#f4f1e8", 0.95), mat("stripe", "#3f6f9a", 0.95)

    # the paving on our side, a mat, lights let into the floor
    flags(-20, 20, -6.0, 0.4, stone, joint, 1.0, 0.7)
    box((0, -0.62, 0.004), (1.9, 0.9, 0.014), mat("mat", PLUM, 0.95, noise=300, bump=0.6), 0.003)
    dot = mat("dot", "#ffffff", emit=("#ffdfa8", 10))
    for q in (-1, 1):
        for y in (-1.3, -2.6, -3.9):
            lathe([(0, 0.004), (0.05, 0.004)], (q * 1.35, y, 0), dot, 24)
            glow((q * 1.35, y, 0.05), (q * 1.35, y, 2), 0.1, 3, "#ffdca8")

    # the hut: bronze posts, glass walls, a thin roof with light under it
    half, high = 2.05, 2.86
    for q in (-1, 1):
        box((q * 0.86, 0, high / 2), (0.12, 0.16, high), bronze, 0.008)
        box((q * half, 0, high / 2), (0.12, 0.16, high), bronze, 0.008)
        a, b = sorted((q * 0.92, q * (half - 0.06)))
        sheet(a, b, 0.06, high, 0.01, glass)
        box((q * (half + 0.86) / 2, 0.004, 0.05), (half - 0.98, 0.12, 0.1), bronze, 0.006)
        box((q * half, 1.1, high - 0.05), (0.1, 2.2, 0.1), bronze, 0.006)
        box((q * half, 2.2, high / 2), (0.12, 0.12, high), bronze, 0.008)
    box((0, 0.004, 2.46), (1.6, 0.13, 0.11), bronze, 0.008)
    sheet(-0.8, 0.8, 2.52, high, 0.01, glass)
    box((0, 0.75, high + 0.09), (2 * half + 1.0, 3.9, 0.18), bronze, 0.03)
    box((0, -1.21, high + 0.09), (2 * half + 0.96, 0.02, 0.04), brass, 0)
    box((0, 0.75, high - 0.008), (2 * half + 0.8, 3.7, 0.016), mat("soffit", CREAM, 0.6, emit=("#ffd48e", 0.75)), 0)
    for x in (-1.5, 0, 1.5):
        for y in (-0.7, 0.9):
            lathe([(0, 0), (0.055, 0)], (x, y, high - 0.02), dot, 24)
    glow((0, 0.6, high - 0.05), (0, 0.6, 0), 3.4, 130, "#ffd8a0", 2.4)

    # the door, one leaf of glass in bronze, a brass bar to pull it by
    width, height = 1.6, 2.4
    for q in (-1, 1):
        box((q * (width / 2 - 0.037), 0.02, height / 2), (0.07, 0.05, height - 0.008), bronze, 0.006)
    for z, tall in ((0.09, 0.17), (height - 0.04, 0.072)):
        box((0, 0.024, z), (width - 0.14, 0.045, tall), bronze, 0.006)
    sheet(-width / 2 + 0.07, width / 2 - 0.07, 0.17, height - 0.076, 0.02, glass)
    rod([(0.68, 0.0, 0.7), (0.68, -0.09, 0.74), (0.68, -0.09, 1.72), (0.68, 0.0, 1.76)], 0.02, brass)

    # the name in thin neon, standing on the hut's roof
    warm = mat("warm neon", "#fff1cf", 0.4, emit=("#ffd27a", 5))
    lilac = mat("lilac neon", "#efe2ff", 0.4, emit=("#b98cff", 5))
    for words, z, fill, m, most, fat in (("THE OVERNIGHT", 4.76, 2.98, lilac, 1.0, 0.007), ("ROOF", 3.84, 2.55, warm, 1.35, 0.013)):
        o = lettering(words, (0, -0.95, z), fill, m, None, "thin", 0.012, most)
        o.data.offset, o.data.space_character = fat, 1.02
    for z in (3.36, 4.42, 5.08):
        rod([(-1.75, -0.86, z), (1.75, -0.86, z)], 0.012, bronze)
    for x in (-1.75, -0.58, 0.58, 1.75):
        rod([(x, -0.86, high + 0.1), (x, -0.86, 5.08)], 0.012, bronze)
    glow((0, -1.4, 4.3), (0, 0, 3.0), 2.4, 14, "#ffd79a", 0.6)

    # on either side, planting in bronze troughs under a glass rail
    for q in (-1, 1):
        box((q * 4.75, 0.02, 0.28), (5.1, 0.6, 0.56), bronze, 0.02)
        leaves((q * 4.75, 0.02, 0.5), (5.0, 0.54, 0.42), leaf, seed=3 + q)
        sheet(*sorted((q * 2.2, q * 7.4)), 0.56, 1.32, 0.32, glass)
        box((q * 4.8, 0.32, 1.33), (5.2, 0.05, 0.04), brass, 0.006)
        prop("kit-luxe-palm-bamboo-planter", (q * 2.72, -0.72, 0), 30 * q, 1.7)
        for x in (3.4, 5.9):
            glow((q * x, -0.5, 0.2), (q * x, 0.1, 1.2), 0.4, 10, "#ffd79a")

    # the deck and the pool, lit from under its water
    box((0, 8.6, -0.06), (30, 16.4, 0.1), deck, 0)
    rim = mat("rim", "#e4dccb", 0.5)
    x0, x1, y0, y1 = -5.6, 5.6, 4.2, 10.6
    for at, size in (((0, y0, 0.12), (x1 - x0 + 0.5, 0.5, 0.26)), ((0, y1, 0.12), (x1 - x0 + 0.5, 0.5, 0.26)),
                     ((x0, 7.4, 0.12), (0.5, 6.9, 0.26)), ((x1, 7.4, 0.12), (0.5, 6.9, 0.26))):
        box(at, size, rim, 0.03)
    water = mat("water", "#2f9fb3", 0.05, coat=1, noise=2.2, bump=0.5, emit=("#1fb7cf", 0.9))
    box((0, 7.4, 0.1), (x1 - x0 - 0.4, 6.0, 0.16), water, 0)
    for k in range(7):
        box((-4.5 + k * 1.5, 5.4 + (k * 1.9) % 4.2, 0.184), (0.9, 0.06, 0.004), mat("ripple", "#c9f4f6", 0.3, emit=("#a8f0f4", 1.2)), 0)
    for x in (-3.5, 0, 3.5):
        glow((x, 7.4, 0.25), (x, 7.4, 4), 2.6, 40, "#4fd8e6")
    person("gymbro", "wave", (-0.5, 6.0, -0.45), 14)
    person("student", "idle", (0.75, 7.6, -0.5), -25)
    person("influencer", "idle", (-2.6, 7.6, -0.5), 30)
    for x, turn in ((-4.3, 8), (-3.1, 8), (3.0, -8), (4.2, -8)):
        lounger(x, 2.7, bronze, cushion, towel, stripe, turn)
    parasol(-3.7, 3.2, 2.35, canvas, bronze)
    parasol(3.6, 3.2, 2.35, canvas, bronze)
    person("billpayer", "idle", (1.86, 3.1), -25)

    # the bar under its pergola at the far side, bulbs strung out to it
    prop("kit-luxe-pergola-timber", (-3.4, 12.4, 0), 0, scale=1.05)
    for x in (2.2, 4.8):
        prop("ph-outdoor-table-chair-set-01", (x, 12.4, 0), 25 * x, 0.95)
    for x in (-3.4,):
        box((x, 12.2, 0.52), (2.5, 0.55, 1.04), deck, 0.02)
        box((x, 12.15, 1.06), (2.7, 0.7, 0.06), rim, 0.01)
        glow((x, 12.0, 2.6), (x, 12.2, 0.4), 1.8, 130, "#ffc27a")
        for k in range(3):
            lathe([(0, 0.7), (0.17, 0.7), (0.17, 0.75), (0, 0.76)], (x - 0.8 + k * 0.8, 11.5, 0), mat("stool", "#a63f35", 0.7), 24)
            lathe([(0.02, 0), (0.02, 0.7)], (x - 0.8 + k * 0.8, 11.5, 0), bronze, 8)
    person("server", "idle", (-2.9, 12.9, 0.3), 0)
    bulbs([(-6.8, 3.0, 3.2), (-2.2, 6.5, 3.7), (2.4, 6.5, 3.7), (6.8, 3.0, 3.2)], 0.35, 0.36)
    bulbs([(-6.8, 10.8, 3.5), (0, 11.4, 3.9), (6.8, 10.8, 3.5)], 0.35, 0.4)
    for x, y in ((-6.6, 4.0), (6.6, 4.0), (-1.0, 13.6), (0.6, 13.8)):
        prop("kit-luxe-palm-potted", (x, y, 0), x * 40, 2.3)
    box((0, 15.2, 0.5), (30, 0.1, 1.0), rim, 0.01)

    # the city, lower than here for the most part, with its lights on
    panes = (mat("far lit", "#ffd9a0", 0.6, emit=("#ffc878", 1.6)), mat("far dark", "#232b52", 0.25, coat=1))
    walls = [mat(f"block {k}", c, 0.95) for k, c in enumerate(("#3a4272", "#4a4378", "#313a66"))]
    pick = random.Random(12)
    for k in range(15):
        x = -56 + k * 8
        if abs(x) > 9:
            lit_block(x, 62 + (k * 7) % 13, 7.2, pick.choice((3, 4, 5, 6, 7)), walls[k % 3], panes, walls[(k + 1) % 3], 2.6, 1.6, 8, 120 + k, 0.4)
    # the streets between them, a dark band with a far row of lights behind it
    box((0, 57, -12), (240, 1, 30), mat("streets", "#232a55", 0.95), 0)
    for tone, power in (("#ffd59a", 5), ("#ffb870", 4), ("#bcd4ff", 3)):
        spots = [(pick.uniform(-60, 60), 56.4, pick.uniform(-6, 2.6)) for _ in range(110)]
        studs(spots, 0.13, mat("street light", tone, 0.5, emit=(tone, power)))
    lit_block(0, 100, 60, 2, walls[2], panes, walls[0], 2.4, 1.5, 6, 141, 0.4)
    glow((0, 3.4, 5.0), (0, 3.6, 0), 9, 330, "#ffdcb0", 2.0)
    for q in (-1, 1):
        glow((q * 3.65, 3.2, 1.2), (q * 3.65, 3.2, 2.4), 0.5, 18, "#ffd8a0")
    heaven("#16245e", "#8f68ac", 0.7, 0.0, 0.5, "#5a4f94", 0.25)
    sheen(((-4, 1.0), (2.6, 0.5), (6, 1.2)), "#a9b6ff", 0.2)
    glow((0, -6, 6), (0, 0, 1.6), 10, 180, "#aab4f0", 4)


def room_904():
    """Room 904: the hotel's corridor as it is, a step further back: teal panels, a deep carpet, 904 in brass."""
    look(8.4, -1.1)
    opening(1.08, 2.2, 1, "swing")
    brass = mat("brass", "#dfc878", 0.24, 1)
    plaster, trim = mat("plaster", "#e6d9c2", 0.9, noise=30, bump=0.05), mat("trim", "#f1ebdf", 0.5, coat=0.2)
    teal, deep = mat("teal", "#2f4f58", 0.5, coat=0.2), mat("deep teal", "#284550", 0.5, coat=0.2)
    wood, groove = mat("mahogany", "#74402a", 0.32, coat=0.6, noise=3, bump=0.02), mat("groove", "#583020", 0.4, coat=0.4)
    red, gold = mat("carpet", "#5f1c24", 0.95, sheen=0.15, noise=500, bump=0.3), mat("border", "#c9a96e", 0.85)
    boards = mat("boards", "#6b3f22", tex="oak-boards", tile=1.6, bump=0.1)
    high, near = 3.05, -8.0

    box((0, near / 2, -0.05), (16, -near, 0.1), boards, 0)
    box((0, -2.75, 0.004), (16, 4.7, 0.012), red, 0)
    for y in (-0.56, -0.7, -4.8):
        box((0, y, 0.0065), (16, 0.035, 0.012), gold, 0)
    for row in range(6):
        for k in range(-14, 15):
            at = (k * 0.6 + (0.3 if row % 2 else 0), -1.1 - row * 0.62, 0.0085)
            box(at, (0.09, 0.09, 0.004), gold, 0, (0, 0, math.pi / 4))
    box((0, near / 2, high + 0.05), (16, -near, 0.1), mat("ceiling", "#efe6d4", 0.9), 0)
    for y, size in ((-0.07, 0.14), (-0.2, 0.07)):
        box((0, y, high - size / 2), (16, 0.14, size), trim, 0.02)
    for y in (-1.15, -2.5, -3.9, -5.3):
        box((0, y, high - 0.06), (16, 0.2, 0.12), trim, 0.02)
    for x in (-3.3, -1.65, 1.65, 3.3):
        box((x, near / 2, high - 0.055), (0.2, -near, 0.11), trim, 0.02)
    glow((0, -2.2, 0.6), (0, -2.2, high), 6.0, 120, "#ffe6c4", 3.0)
    lampish = mat("cove", "#fff3dc", 0.5, emit=("#ffdca4", 3))
    box((0, -0.36, high - 0.006), (16, 0.05, 0.012), lampish, 0)
    glow((0, -0.4, high - 0.03), (0, -0.1, 0), 8.0, 90, "#ffdcae", 0.1)

    # the wall: panels to the rail, plaster over it, a door every so often
    doors = (-3.3, 0.0, 3.3)
    edges = [-8.0]
    for x in doors:
        edges += [x - 0.54, x + 0.54]
    edges.append(8.0)
    for a, b in zip(edges[::2], edges[1::2]):
        c, w = (a + b) / 2, b - a
        box((c, 0.1, high / 2), (w, 0.2, high), plaster, 0)
        box((c, 0.0, 0.6), (w, 0.03, 1.2), teal, 0)
        box((c, -0.02, 1.22), (w, 0.07, 0.08), trim, 0.012)
        box((c, -0.02, 0.09), (w, 0.05, 0.18), trim, 0.012)
        n = max(1, round(w / 1.1))
        for k in range(n):
            x, each = a + w / n * (k + 0.5), w / n
            box((x, -0.012, 0.7), (each - 0.34, 0.03, 0.78), deep, 0.014)
            box((x, -0.018, 0.7), (each - 0.42, 0.03, 0.7), teal, 0.012)
    for x in doors:
        box((x, 0.1, (2.2 + high) / 2), (1.08, 0.2, high - 2.2), plaster, 0)
        for q in (-1, 1):
            box((x + q * 0.62, -0.03, 1.16), (0.16, 0.12, 2.32), trim, 0.014)
        box((x, -0.03, 2.28), (1.4, 0.13, 0.16), trim, 0.014)
        box((x, -0.06, 2.4), (1.52, 0.18, 0.07), trim, 0.014)
        # the leaf: two raised panels, a reader, a lever, a lit line under it
        box((x, 0.02, 1.106), (1.072, 0.05, 2.18), wood, 0.004)
        for z, tall in ((1.52, 1.06), (0.5, 0.62)):
            box((x, -0.008, z), (0.78, 0.02, tall), groove, 0.008)
            box((x, -0.014, z), (0.68, 0.03, tall - 0.1), wood, 0.014)
        box((x + 0.45, -0.02, 1.18), (0.075, 0.035, 0.17), mat("reader", "#17181b", 0.3, coat=0.5), 0.01)
        box((x + 0.45, -0.04, 1.235), (0.026, 0.004, 0.01), mat("green", "#b6ffd0", 0.4, emit=("#48f090", 6)), 0)
        rod([(x + 0.45, -0.005, 1.02), (x + 0.45, -0.065, 1.02), (x + 0.33, -0.065, 1.02)], 0.013, brass)
    box((0, 0.03, 0.008), (1.07, 0.05, 0.014), mat("under", "#ffe9c4", 0.5, emit=("#ffc56e", 7)), 0)
    glow((0, -0.06, 0.03), (0, -0.8, 0.0), 0.9, 5, "#ffc56e", 0.03)

    # the number, brass, as large as the door allows
    number = mat("number", "#f0cf7c", 0.3, 0.5, emit=("#e8b44e", 0.55))
    lettering("904", (0, -0.052, 1.7), 0.62, number, None, "didone", 0.018)
    glow((0, -0.75, 2.75), (0, 0, 1.4), 0.9, 75, "#ffc676", 0.2)

    # globes on brass arms, a picture each side, a console with a lamp, a palm, supper's tray
    globe = mat("globe", "#fff3dc", 0.4, emit=("#ffe2b0", 6))
    for x in (-4.15, -2.45, -0.98, 0.98, 2.45, 4.15):
        box((x, -0.01, 1.95), (0.07, 0.03, 0.26), brass, 0.012)
        rod([(x, -0.02, 1.95), (x, -0.13, 1.95)], 0.011, brass)
        ball((x, -0.16, 2.03), 0.095, globe)
        glow((x, -0.42, 2.03), (x, 0, 1.9), 0.3, 13, "#ffd9a0")
    prop("kit-living-print-arches", (-1.71, -0.03, 1.5), 0, scale=0.95)
    prop("kit-living-print-blocks", (1.71, -0.03, 1.45), 0, scale=0.9)
    prop("kit-luxe-plant-bird-of-paradise", (-1.12, -0.42, 0), 20, 1.3)
    box((1.75, -0.24, 0.8), (1.05, 0.34, 0.04), mat("console", "#5a3218", 0.35, coat=0.5), 0.01)
    for q in (-1, 1):
        for d in (-0.13, 0.13):
            box((1.75 + q * 0.48, -0.24 + d, 0.4), (0.035, 0.035, 0.78), brass, 0.005)
    prop("kit-luxe-bankers-lamp", (1.5, -0.24, 0.82), 0, 0.42)
    prop("ph-ceramic-vase-01", (2.05, -0.24, 0.82), 0, 0.28)
    steel = mat("steel", "#c9ced2", 0.18, 1)
    lathe([(0, 0.012), (0.25, 0.012), (0.28, 0.03), (0.27, 0.03), (0.245, 0.018)], (0.78, -0.62, 0.01), steel, 48)
    lathe([(0.17, 0.02), (0.165, 0.08), (0.13, 0.145), (0.06, 0.18), (0, 0.187)], (0.82, -0.6, 0.01), steel, 48)
    ball((0.82, -0.6, 0.215), 0.02, brass)
    person("caretaker", "walk", (-2.9, -1.3), 75)
    glow((0, -4.0, 2.9), (0, -0.5, 0.6), 5, 170, "#fff0dc", 1.0)
    indoors(high + 0.3)
    night(0.2)
