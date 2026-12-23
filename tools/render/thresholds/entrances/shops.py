"""Food and shops."""

import math

from entrance import *
from entrances.shop_goods import *


def shopfront():
    """A small shop on any street: one door, one window full of real things, blind down. Nobody's name on it."""
    look(11.5, -1.35, 10.0, 1.5)
    opening(0.98, 2.2, 1, "swing", -0.72)
    paint = mat("paint", "#274f52", 0.35, coat=0.5)
    brass = mat("brass", "#d9a441", 0.25, 1)
    cream, rust = mat("cream", "#f4ead6", 0.85), mat("rust", "#c2643f", 0.85)
    tones = [mat(f"brick{k}", c, 0.85, noise=120, bump=0.25) for k, c in enumerate(("#c9b08c", "#bda27c", "#d3bd9b"))]
    mortar = mat("mortar", "#a39a8b", 0.95)
    slab, joint = mat("slab", "#cfccc5", tex="microcement", tile=2.4, bump=0.15), mat("joint", "#8f8d88", 0.9)
    oak = mat("oak", "#d9a066", tex="oak-warm", tile=1.2, bump=0.2)
    plaster = mat("plaster", "#eddcc0", 0.9)
    flags(-8, 8, -2.7, -0.0, slab, joint)
    box((0, 2.5, -0.05), (16, 5, 0.1), oak, 0)
    kerb(-2.7, mat("kerb", "#dcdad4", 0.7), mat("road", "#44474c", 0.75, noise=160, bump=0.4))
    glass = pane(shine=0.1)
    surround(paint, 0.1, 0.26)
    box((-0.18, 0, 1.15), (0.14, 0.26, 2.3), paint, 0.01)
    # the window beside the door, and the wall round both
    glazing(-0.13, 1.32, 0.62, 2.3, (-0.085, 1.275), (0.66, 2.26), paint, glass, 0.08, 0.2)
    box((0.595, 0, 0.31), (1.45, 0.24, 0.62), paint, 0.01)
    for x in (0.25, 0.94):
        box((x, -0.125, 0.33), (0.6, 0.02, 0.4), paint, 0.012)
    box((0, 0, 2.62), (3.0, 0.3, 0.64), paint, 0.02)
    box((0, -0.06, 2.96), (3.12, 0.44, 0.1), paint, 0.02)
    for x in (-1.4, 1.4):
        box((x, -0.02, 1.48), (0.2, 0.32, 2.96), paint, 0.02)
    awning(0, 2.9, 2.86, -0.16, rust, cream, 0.95, 0.4)
    bricks(-7, -1.5, 0, 4.7, 0.02, tones, mortar, seed=6)
    bricks(1.5, 7, 0, 4.7, 0.02, tones, mortar, seed=8)
    bricks(-1.5, 1.5, 3.0, 4.7, 0.02, tones, mortar, seed=9)
    white, dark = mat("sash", "#f1ede4", 0.5), mat("panes", "#4a6078", 0.1, coat=1)
    for x in (-4.8, -2.7, -0.75, 0.75, 2.7, 4.8):
        box((x, 0.0, 3.95), (1.0, 0.12, 1.4), white, 0.01)
        box((x, -0.055, 3.95), (0.84, 0.03, 1.24), dark, 0)
        box((x, -0.08, 3.95), (0.05, 0.03, 1.24), white, 0)
        box((x, -0.084, 3.95), (0.84, 0.03, 0.05), white, 0)
        box((x, -0.08, 3.2), (1.2, 0.24, 0.09), white, 0.02)
    box((0, -0.08, 4.78), (14, 0.5, 0.2), white, 0.04)
    box((0, 1.4, 5.0), (14, 3.2, 0.3), mat("roof", "#4d5358", 0.8), 0.02)
    timber_leaves(paint, pane(shine=0.08), brass, 0.5)
    # inside
    box((0, 3.6, 1.8), (16, 0.1, 3.6), plaster, 0)
    box((0, 1.9, 3.05), (16, 3.7, 0.1), plaster, 0)
    box((0.6, 0.55, 0.62), (1.4, 0.8, 0.05), oak, 0.01)
    prop("ph-ceramic-vase-01", (0.05, 0.45, 0.645), 0, 0.42)
    prop("kit-living-succulent-row", (0.33, 0.35, 0.645), 0, 0.16)
    prop("kit-bedroom-bedside-lamp", (0.6, 0.6, 0.645), 0, 0.56)
    prop("kit-hall-mug-planter", (0.88, 0.38, 0.645), 0, 0.3)
    prop("ph-ceramic-vase-02", (1.2, 0.5, 0.645), 0, 0.46)
    prop("ph-wooden-display-shelves-01", (1.5, 3.1, 0), 0, 2.0)
    prop("ph-steel-frame-shelves-01", (-0.3, 3.1, 0), 0, 2.0)
    prop("kit-kitchen-spice-rack", (0.62, 3.45, 1.3), 0, 0.7)
    prop("kit-living-plant-monstera", (-1.0, 2.4, 0), 0, 1.2)
    for x in (-0.7, 0.3, 1.2):
        prop("kit-luxe-pendant-rattan-dome", (x, 1.4, 2.35), 0, 0.5)
        glow((x, 1.4, 2.3), (x, 1.4, 0), 0.3, 80, "#ffd29a")
    for q in (-1, 1):
        box((q * 2.1, -0.2, 2.62), (0.05, 0.4, 0.05), brass, 0.01)
        lathe([(0, 0), (0.09, 0.03), (0.14, 0.3), (0, 0.32)], (q * 2.1, -0.4, 2.26), lit("#ffd9a0", 3))
        lathe([(0.17, 0), (0.05, 0.1), (0, 0.13)], (q * 2.1, -0.4, 2.58), paint)
    prop("kit-street-bench-iron", (3.3, -0.5, 0), 0)
    prop("kit-street-bike-stands", (-3.4, -0.7, 0), 0)
    prop("kit-market-flower-buckets", (0.74, -0.45, 0), 0, 0.5)
    person("shopkeeper", "idle", (-0.5, 1.7), -8)
    sheen(((-3, 0.7), (-1.2, 0.3), (1.6, 0.6), (4, 1.0)), power=0.45)
    day(0.75, 3.6, (-0.5, -1.0, 1.0))


def market_hall():
    """A market hall's brick gable in the morning: a great arch with a fan of glass over iron doors, the stalls behind."""
    look(17.0, -1.75)
    opening(2.9, 2.85, 2, "swing")
    half, spring = 1.6, 3.0
    clay = ("#a5553a", "#bb6c4b", "#8c4530", "#c07a55", "#9c5a3f", "#aa5f40")
    tones = [mat(f"brick{k}", c, 0.85, noise=90, bump=0.35) for k, c in enumerate(clay)]
    mortar = mat("mortar", "#cdb9a0", 0.95, noise=200, bump=0.3)
    stone = mat("stone", "#e4dccb", 0.75, noise=40, bump=0.12)
    iron = mat("iron", "#5c8c7b", 0.38, 0.1, coat=0.35)
    brass = mat("brass", "#c99a45", 0.28, 1)
    shade, cream = "#4a231a", "#f6ecd6"
    glass = pane(shine=0.1)

    ground(mat("setts", "#ffffff", tex="paving-slabs", tile=3.4, bump=0.5, tint=0.6), -14, mat("flags", "#cdbb9c", tex="paving-slabs", tile=2.6, bump=0.2), 16)

    # the gable, its name painted straight on the bricks
    board = (-2.12, 2.12, 5.14, 6.02)
    name = sign_writer("MARKET HALL", "slab", board[1] - board[0], board[3] - board[2], 3.95, "market-hall", 0.05)
    for m in (*tones, mortar):
        # its shadow first, painted a brush's width down and to the right
        painted(m, name, board[0] + 0.035, board[1] + 0.035, board[2] - 0.035, board[3] - 0.035, shade)
        painted(m, name, *board, cream)
    crown = lambda x: max(6.25, 7.55 - abs(x) * 0.42)
    windows = [(q * 5.0, 0.95, 1.05, 2.95) for q in (-1, 1)]
    arched_wall(-8.8, 8.8, 0, crown, [(0, half, 0, spring), *windows], 0.0, tones, mortar, stone=stone)
    for q in (-1, 1):
        box((q * 1.545, 1.78, 6.93), (3.32, 4.0, 0.13), stone, 0.03, (0, q * 0.3975, 0))
        box((q * 5.95, 1.78, 6.3), (5.8, 4.0, 0.15), stone, 0.03)
        for x in (3.05, 7.2):
            bricks(*sorted((q * (x - 0.24), q * (x + 0.24))), 0, 6.0, -0.1, tones, mortar, seed=int(x) + q)
            box((q * x, -0.08, 0.16), (0.6, 0.3, 0.32), stone, 0.02)
            box((q * x, -0.08, 6.02), (0.62, 0.32, 0.12), stone, 0.02)
        # the stone the arch springs from, and the plinth
        for a, b in ((half, 2.8), (3.3, 4.05), (5.95, 6.95)):
            box((q * (a + b) / 2, -0.015, 2.98), (b - a, 0.07, 0.13), stone, 0.015)
        for a, b in ((half, 2.8), (3.3, 6.95), (7.45, 8.8)):
            box((q * (a + b) / 2, -0.02, 0.16), (b - a, 0.1, 0.32), stone, 0.015)
    lathe([(0, 0), (0.13, 0), (0.13, 0.05), (0.07, 0.09), (0.15, 0.2), (0.16, 0.28), (0.1, 0.38), (0, 0.42)], (0, 0.0, 7.6), stone)
    # a round window under the ridge
    lathe([(0.3, 0), (0.42, 0), (0.42, 0.06), (0.3, 0.06)], (0, 0.0, 6.62), stone, 48, (math.pi / 2, 0, 0))
    lathe([(0, 0), (0.3, 0)], (0, -0.02, 6.62), lit("#ffd79a", 1.3), 48, (math.pi / 2, 0, 0))
    for a in range(4):
        box((0, -0.035, 6.62), (0.6, 0.02, 0.022), iron, 0, (0, a * math.pi / 4, 0))

    def fan(c, r, foot, sheeted):
        """Iron and glass filling a half circle, its bars spread from the middle."""
        back = 0.2
        ring = [(c + math.cos(t * math.pi / 32) * r, back, foot + math.sin(t * math.pi / 32) * r) for t in range(33)]
        for share, thick in ((0.985, 0.045), (0.62, 0.022), (0.24, 0.03)):
            rod([(c + (x - c) * share, y, foot + (z - foot) * share) for x, y, z in ring], thick, iron)
        for t in range(1, 10):
            a = t * math.pi / 10
            rod([(c + math.cos(a) * r * k, back, foot + math.sin(a) * r * k) for k in (0.24, 0.985)], 0.02, iron)
        me = bpy.data.meshes.new("fan")
        me.from_pydata([(x, back + 0.02, z) for x, _, z in ring], [], [tuple(range(33))])
        me.materials.append(sheeted)
        o = link(bpy.data.objects.new("fan", me))
        o.visible_shadow = False

    fan(0, half, spring, glass)
    box((0, 0.1, 2.93), (3.2, 0.3, 0.16), iron, 0.015)
    box((0, 0.1, 2.85), (2.9, 0.04, 0.06), iron, 0)
    for q in (-1, 1):
        box((q * 1.525, 0.1, 1.45), (0.15, 0.3, 2.9), iron, 0.015)
        c = q * 5.0
        fan(c, 0.95, 2.95, glass)
        glazing(c - 0.95, c + 0.95, 1.05, 2.95, [c - 0.92, c - 0.32, c + 0.32, c + 0.92], (1.08, 2.0, 2.92), iron, glass, 0.05, 0.08, 0.2)
        box((c, -0.03, 1.0), (2.16, 0.24, 0.1), stone, 0.015)

    meeting(iron, 0.03, 0.06)
    # iron doors: a panel to the knee, bars above it, and rings along the top
    for k in (-1, 1):
        c, w = k * 0.725, 1.442
        for e in (-1, 1):
            box((c + e * (w / 2 - 0.04), 0.03, 1.425), (0.08, 0.06, 2.84), iron, 0.008)
        for z, tall in ((0.07, 0.13), (0.46, 0.08), (1.34, 0.045), (2.36, 0.05), (2.79, 0.11)):
            box((c, 0.03, z), (w - 0.16, 0.058, tall), iron, 0.008)
        box((c, 0.05, 0.27), (w - 0.16, 0.02, 0.36), iron, 0)
        box((c, 0.035, 0.275), (w - 0.3, 0.03, 0.2), iron, 0.02)
        for i in range(1, 7):
            x = c - (w - 0.16) / 2 + i * (w - 0.16) / 7
            # few below the middle rail, so whoever is in there can be seen
            lathe([(0.01, 0.48 if i in (2, 5) else 1.34), (0.01, 2.36)], (x, 0.03, 0), iron, 10)
        for i in range(4):
            x = c + (i - 1.5) * (w - 0.18) / 4
            r = 0.148
            rod([(x + math.cos(t * math.tau / 24) * r, 0.03, 2.56 + math.sin(t * math.tau / 24) * r) for t in range(25)], 0.013, iron)
        for z in (1.0, 1.5):
            box((k * 0.045, -0.03, z + 0.05), (0.022, 0.08, 0.022), brass, 0.004)
        box((k * 0.045, -0.075, 1.3), (0.032, 0.03, 0.66), brass, 0.012)

    # out on the pavement: what came in this morning
    green, white = mat("green blind", "#3f7a3a", 0.8), mat("white blind", "#f3efe2", 0.8)
    fruit = ("orange", "apple", "courgette", "lemon", "tomato", "russet", "aubergine", "carrot")
    for q in (-1, 1):
        greens(*sorted((q * 1.72, q * 2.76)), -0.75, fruit, 3, 0.26, seed=3 + q)
        greens(*sorted((q * 3.4, q * 6.6)), -0.95, fruit, 3, 0.36, seed=8 + q)
        prop("ph-street-lamp-02", (q * 2.06, -0.26, 1.86), 0, 0.9)
        lathe([(0, 0), (0.035, 0.03), (0.03, 0.12), (0, 0.15)], (q * 2.06, -0.37, 2.42), lit("#ffd9a0", 9), 16)
        glow((q * 2.06, -0.6, 2.45), (q * 2.06, 0, 2.2), 0.2, 9, "#ffd9a0")
    for x, tone, s in ((-1.86, "#e2577c", 1), (-2.16, "#f4efe6", 2), (1.86, "#f0b429", 3), (2.16, "#d6455a", 4)):
        bucket_of(tone, (x, -1.35, 0), s)

    # inside: green trusses, daylight through the roof, cream walls, stalls either side of the walk
    wall = mat("wall", "#e6c79a", 0.9)
    red, blue = mat("red blind", "#b8452f", 0.8), mat("blue blind", "#2d5d8a", 0.8)
    box((0, 15.5, 3), (30, 0.2, 8), wall, 0)
    for q in (-1, 1):
        box((q * 12, 8, 3), (0.2, 16, 8), wall, 0)
    box((0, 8.4, 6.3), (24, 16, 0.1), mat("roof", "#a9b8ac", 0.8), 0)
    for y in (4.6, 9.6, 14.0):
        for z in (4.55, 5.75):
            box((0, y, z), (24, 0.14, 0.12), iron, 0.01)
        for k in range(-7, 7):
            a = 0.95 * (1 if k % 2 else -1)
            box(((k + 0.5) * 1.7, y, 5.15), (0.07, 0.08, 2.0), iron, 0, (0, a, 0))
        for x in (-4.6, 4.6):
            box((x, y, 2.3), (0.16, 0.16, 4.5), iron, 0.01)
    sky_ = mat("rooflight", "#ffffff", emit=("#e6f1fb", 2.2))
    for y in (3.7, 6.7, 9.7, 12.6):
        for x in (-4.5, 0, 4.5):
            box((x, y, 6.22), (3.4, 1.4, 0.04), sky_, 0)
        glow((0, y, 6.0), (0, y, 0), 3.0, 330, "#fff1d8", 1.2)
        glow((0, y, 4.4), (0, y, 6.2), 9.0, 90, "#fff1d8", 1.6)
    for x in (-1.5, 1.5, -5, 5):
        for y in (3.4, 7.4, 11.4):
            box((x, y, 3.9), (0.02, 0.02, 1.3), iron, 0)
            lathe([(0.02, 0.24), (0.1, 0.2), (0.27, 0.02), (0.29, 0)], (x, y, 3.05), iron, 32)
            lathe([(0, -0.03), (0.06, 0.0), (0.07, 0.06), (0, 0.1)], (x, y, 3.06), lit("#ffd9a0", 14), 16)
            glow((x, y, 3.0), (x, y, 0), 0.4, 85, "#ffd29a")
    for x, y, two, s in ((-1.95, 3.2, green, 1), (1.95, 3.2, blue, 2), (-2.1, 7.2, red, 3), (2.1, 7.2, green, 4), (-2.3, 11.0, blue, 5), (2.3, 11.0, red, 6), (-6.7, 3.6, red, 7), (6.7, 3.6, green, 8)):
        stall(x, y, 2.5, two, white, fruit[s % 3 :] + fruit[: s % 3], s)
    box((0, 14.2, 0.48), (4.4, 0.7, 0.95), mat("counter", "#8a5f3c", tex="oak-warm", tile=1.2, bump=0.1), 0.02)
    person("cook", "idle", (0.42, 3.0), 6)
    person("influencer", "walk", (-0.42, 4.4), 165)
    person("shopkeeper", "idle", (-1.7, 4.5), 10)
    person("caretaker", "idle", (1.8, 4.5), -10)
    person("student", "stand-use", (0.2, 7.4), 100)
    person("billpayer", "idle", (6.6, 3.0), -30)
    person("musician", "idle", (-6.4, 3.0), 30)
    day(0.75, 4.4, (-0.75, -1.0, 0.95), warm="#ffe2b8")
