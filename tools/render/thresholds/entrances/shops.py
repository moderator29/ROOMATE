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


def kitchen(x, y, wide, tone, tiles, who, seed=1):
    """One of the food hall's counters: a hood, a pass lit from above, pans, and whoever is cooking."""
    steel = bpy.data.materials.get("steel")
    board = bpy.data.materials.get("board")
    paint = mat("kitchen", tone, 0.4, coat=0.35)
    tile = mat("tile", "#f3ddb6", 0.25, coat=0.5)
    warm = lit("#ffd9a0", 6)
    high = 3.3
    box((x, y + 2.0, high / 2), (wide, 0.1, high), brickwork(*tiles, "#f6ead2", 0.25, 0.26, 0.13), 0)
    # copper pans on a rail, their bottoms to the street
    pan = bpy.data.materials["copper"]
    rod([(x - wide * 0.44, y + 1.2, 2.2), (x + wide * 0.44, y + 1.2, 2.2)], 0.014, steel)
    for k, r in enumerate((0.13, 0.17, 0.11, 0.15, 0.19, 0.12, 0.16)):
        at = x + (k - 3) * wide * 0.127
        rod([(at, y + 1.2, 2.2), (at, y + 1.2, 1.98)], 0.012, steel)
        lathe([(0, 0.03), (r * 0.9, 0.03), (r, 0), (r, -0.07)], (at, y + 1.2, 1.98 - r), pan, 36, (math.pi / 2, 0, 0))
    for q in (-1, 1):
        box((x + q * wide / 2, y + 1.0, high / 2), (0.14, 2.1, high), paint, 0.01)
    # the front over the pass, bare: the only name here is the hall's own
    box((x, y, 2.86), (wide + 0.14, 0.22, 0.88), paint, 0.03)
    box((x, y - 0.115, 2.47), (wide - 0.1, 0.02, 0.035), warm, 0)
    for k in range(round(wide / 0.16)):
        box((x - wide / 2 + 0.08 + k * 0.16, y - 0.12, 0.44), (0.13, 0.03, 0.78), paint, 0.006)
    box((x, y, 0.44), (wide, 0.2, 0.88), paint, 0)
    box((x, y - 0.02, 0.89), (wide + 0.1, 0.62, 0.06), board, 0.012)
    # the range under its hood
    box((x, y + 1.6, 0.46), (wide - 0.3, 0.6, 0.92), steel, 0.01)
    box((x, y + 1.6, 2.42), (wide * 0.62, 0.6, 0.2), steel, 0.02)
    box((x, y + 1.65, 2.75), (wide * 0.3, 0.4, 0.7), steel, 0.02)
    prop("ph-pot-enamel-01", (x - wide * 0.2, y + 1.5, 0.92), 0, 0.3)
    lathe([(0, 0), (0.17, 0), (0.18, 0.26), (0.19, 0.27), (0.19, 0.29), (0.02, 0.32), (0.02, 0.36), (0, 0.36)], (x + wide * 0.18, y + 1.5, 0.92), steel)
    box((x, y + 1.85, 1.62), (wide * 0.9, 0.24, 0.035), steel, 0.004)
    for k in range(7):
        r = 0.1 - (k % 3) * 0.015
        for n in range(4 + k % 3):
            lathe([(0, 0), (r * 0.6, 0), (r, 0.022), (r * 0.96, 0.026), (0, 0.01)], (x - wide * 0.38 + k * wide * 0.127, y + 1.84, 1.64 + n * 0.022), tile, 24)
    for k in (-1, 0, 1):
        at = x + k * wide * 0.3
        rod([(at, y + 0.12, 2.42), (at, y + 0.12, 2.02)], 0.008, steel)
        lathe([(0.02, 0.16), (0.1, 0.1), (0.13, 0), (0.12, 0)], (at, y + 0.12, 1.88), bpy.data.materials.get("copper"), 32)
        lathe([(0, 0), (0.09, 0.02)], (at, y + 0.12, 1.88), warm, 24)
        glow((at, y + 0.12, 1.86), (at, y + 0.05, 1), 0.2, 26, "#ffc98a")
    glow((x, y + 0.7, 2.7), (x, y + 1.6, 0.9), wide * 0.8, 300, "#ffdcae", 0.6)
    # a cook stands on a duckboard, or only the ears would show
    person(who, "stand-use", (x + 0.1, y + 0.75, 0.32), 8, 12 + seed * 5)
    for n in range(9):
        prop("ph-croissant", (x - wide * 0.3 + (n % 3) * 0.13, y - 0.12 + (n // 3) * 0.13, 0.92), 40 * n, 0.1)
    tray(("orange", "lemon", "tomato", "russet", "pear")[seed % 5], (x + wide * 0.3, y - 0.06, 0.93), (0.6, 0.34, 0.1), 14, seed)


def forkyard():
    """A food hall at dusk: broad steps, a portal like the tines of a fork, one tall pane that turns, the kitchens lit."""
    look(17.0, -2.75)
    opening(1.9, 3.2, 1, "swing")
    slate = mat("slate", "#2d3142", 0.4, 0.3, coat=0.4)
    coral = mat("coral", "#f28a5c", 0.35, coat=0.6)
    steel = mat("steel", "#b9bec2", 0.3, 0.9)
    copper = mat("copper", "#c9793b", 0.25, 1)
    mat("board", "#c98f58", tex="oak-warm", tile=1.4, bump=0.1)
    step = mat("step", "#e6dfd3", tex="microcement", tile=2.6, bump=0.15)
    clay = mat("clay", "#c0734c", 0.55, coat=0.15, noise=30, bump=0.1)
    joint = mat("joint", "#d8b698", 0.9)
    glass = pane(shine=0.09)
    warm = lit("#ffcf96", 3.0)

    # six broad steps, a line of light under each edge
    rise, going, land = 0.15, 0.42, -1.25
    box((0, land / 2 + 0.05, -0.2), (40, -land + 0.1, 0.4), step, 0.015)
    for k in range(1, 6):
        y, z = land - (k - 1) * going, -k * rise
        box((0, y - going / 2, z - 0.2), (13.4, going + 0.02, 0.4), step, 0.012)
    for k in range(6):
        box((0, land + 0.004 - k * going, -k * rise - 0.045), (13.2, 0.03, 0.012), lit("#ffb066", 2.4), 0)
    box((0, -12, -0.95), (60, 20, 0.1), mat("street", "#c9cede", tex="paving-slabs", tile=3.0, bump=0.4, tint=0.8, coat=0.25), 0)
    for q in (-1, 1):
        lathe([(0, 0), (0.2, 0), (0.26, 0.5), (0.235, 0.5), (0.22, 0.44), (0, 0.44)], (q * 2.1, -1.45, 0), slate)
        prop("kit-luxe-plant-bird-of-paradise", (q * 2.1, -1.45, 0.36), 40 * q, 1.5)
        box((q * 9.6, -1.6, -0.35), (5.8, 3.3, 1.1), slate, 0.03)
        leaves((q * 9.6, -1.8, 0.15), (5.4, 2.6, 0.7), mat("hedge", "#4d7a45", 0.55), 2600, 0.08, 3 + q)

    # the hall: a slate roof floating on glass
    top = 4.7
    a = 1.02
    xs = [2.3, 3.5, 4.95, 6.4, 7.85]
    for q in (-1, 1):
        glazing(*sorted((q * a, q * 8.6)), 0, top, [q * a, *(q * x for x in xs), q * 8.55], (0.05, 3.27, top - 0.04), slate, glass, 0.07, 0.18)
    glazing(-a, a, 3.27, top, [], (3.27, top - 0.04), slate, glass, 0.07, 0.18)
    box((0, 3.6, 4.9), (19.4, 10.4, 0.34), slate, 0.04)
    box((0, -1.615, 4.9), (19.4, 0.02, 0.05), coral, 0)
    for k in range(-12, 13):
        box((k * 0.74, -0.8, 4.72), (0.5, 1.4, 0.03), bpy.data.materials["board"], 0.004)
    for x in (-7, -4.6, -2.3, 0, 2.3, 4.6, 7):
        downlight(x, -0.95, 4.69, 22)

    # the portal: four tines and the bar across them
    for x in (-1.72, -1.1, 1.1, 1.72):
        r = 0.1
        cap = [(r * math.cos(t * math.pi / 16), 6.15 + r * math.sin(t * math.pi / 16)) for t in range(9)]
        lathe([(r, 0), *cap], (x, -1.72, 0), coral, 32)
        lathe([(0.2, 0), (0.2, 0.025), (r, 0.03)], (x, -1.72, 0), slate, 32)
    rod([(-1.82, -1.72, 3.42), (1.82, -1.72, 3.42)], 0.06, coral)
    box((0, -1.9, 4.14), (3.72, 0.12, 0.98), slate, 0.05)
    aura("FORKYARD", (0, -1.972, 4.14), 3.2, "#ff7a35", 1.3, "round", 0.022)
    lettering("FORKYARD", (0, -2.02, 4.14), 3.2, mat("letter", "#fff6ea", 0.4, emit=("#fff0dc", 1.1)), None, "round", 0.02)
    glow((0, -3.0, 4.1), (0, -2, 4.1), 3.0, 10, "#ffe0c0", 0.6)

    # the pane that turns: hardly any frame, a long bar, a copper foot
    glass_leaves(copper, pane(shine=0.08), None, 0.065, 0.2)
    box((0, 0.0, 0.11), (1.78, 0.012, 0.17), copper, 0)
    box((0.7, -0.075, 1.45), (0.05, 0.04, 2.0), copper, 0.014)
    for z in (0.62, 2.28):
        box((0.7, -0.03, z), (0.025, 0.09, 0.025), copper, 0.004)

    # inside: terracotta, copper ducts under a dark roof, a kitchen in every colour
    box((0, 6, -0.05), (40, 12, 0.1), clay, 0)
    for k in range(-24, 25):
        box((k * 0.42, 6, 0.0), (0.012, 12, 0.003), joint, 0)
    for k in range(28):
        box((0, k * 0.42, 0.0), (40, 0.012, 0.0034), joint, 0)
    box((0, 9.2, 3), (44, 0.1, 6), mat("wall", "#e2bd94", 0.9), 0)
    for y, z in ((3.0, 4.2), (5.2, 4.0)):
        lathe([(0.27, -10), (0.27, 10)], (0, y, z), copper, 40, (0, math.pi / 2, 0))
        for x in range(-9, 10, 2):
            lathe([(0.295, -0.03), (0.295, 0.03)], (x + 0.4, y, z), copper, 40, (0, math.pi / 2, 0))
    cooks = ("cook", "server", "shopkeeper", "student", "meterreader")
    walls = (("#eda53c", "#e0902c"), ("#4f9c92", "#418a80"), ("#e8c069", "#dcb054"), ("#e58a78", "#d97a68"), ("#d9a9c4", "#cc98b5"))
    for k, (x, tone) in enumerate(((0, "#1f9a94"), (-3.5, "#eeb04a"), (3.5, "#e2703f"), (-7, "#9edccf"), (7, "#8a4272"), (-10.5, "#33507e"), (10.5, "#d9b48c"))):
        kitchen(x, 6.6, 3.2, tone, walls[k % 5], cooks[k % 5], k)
    chair = "kit-kitchen-bar-stool-oak"
    table = mat("table", "#c98f58", tex="oak-warm", tile=0.8, bump=0.1)
    for n, (x, y) in enumerate(((-2.0, 2.5), (2.0, 2.5), (-4.6, 2.7), (4.6, 2.7), (-3.1, 4.6), (3.1, 4.6), (7.2, 2.6), (-7.2, 2.6))):
        lathe([(0.24, 0), (0.24, 0.02), (0.035, 0.04), (0.035, 0.7), (0.44, 0.71), (0.44, 0.75), (0, 0.75)], (x, y, 0), slate)
        lathe([(0, 0.75), (0.45, 0.75), (0.45, 0.78), (0, 0.78)], (x, y, 0), table)
        for q in (-1, 1):
            prop("rm-dining-chair-oak", (x + q * 0.68, y, 0), 90 * q, 0.86)
        lathe([(0, 0), (0.08, 0), (0.13, 0.03), (0.125, 0.035), (0, 0.012)], (x - 0.14, y - 0.12, 0.78), mat("plate", "#f7f3ee", 0.25, coat=0.6))
        prop("ph-croissant", (x - 0.14, y - 0.12, 0.795), 30 * n, 0.075)
        rod([(x, y, 4.7), (x, y, 2.75)], 0.008, slate)
        lathe([(0.02, 0.3), (0.05, 0.28), (0.27, 0), (0.26, 0)], (x, y, 2.45), slate, 40)
        lathe([(0, -0.05), (0.06, -0.03), (0.075, 0.03), (0, 0.1)], (x, y, 2.45), lit("#ffd9a0", 9), 24)
        glow((x, y, 2.44), (x, y, 0), 0.4, 75, "#ffcb90")
    glow((0, 1.4, 4.6), (0, 3, 0), 16, 620, "#ffe2c0", 1.0)
    glow((0, 4.0, 4.5), (0, 6.6, 1.5), 18, 520, "#ffe6c8", 0.8)
    person("influencer", "sit", (-1.36, 2.5), -78, tall=0.95)
    person("gymbro", "sit", (1.36, 2.5), 78, tall=0.95)
    person("techbro", "walk", (0.62, 4.6), 160)
    person("rider", "idle", (-0.75, 5.5), 185)
    person("billpayer", "sit", (4.0, 2.7), 75, tall=0.95)
    person("musician", "sit", (-5.2, 2.7), 75, tall=0.95)
    # some on their way up, some sitting on the way down
    for who, clip, x, k, turn in (("server", "walk", 4.2, 3, 170), ("student", "walk", 5.0, 3, 190), ("banker", "stand-use", -4.4, 1, 20), ("nightowl", "idle", -5.3, 1, 60), ("nurse", "walk", -5.6, 4, 150), ("caretaker", "walk", 6.0, 1, 5)):
        person(who, clip, (x, land - (k - 0.5) * going, -k * rise), turn, 10 + k * 4)
    dusk(0.85, "#2c4f9a", "#f7bd98", "#f2b0a4")
    glow((0, -9, 7), (0, -1, 0), 9, 520, "#ffd9bd", 5)


def upstairs(x, z, wide, high, frame, glow_=None, sill=None):
    """An upstairs window: two panes that slide, dark or with somebody still up."""
    behind = lit(glow_, 1.6) if glow_ else mat("upstairs", "#1b2740", 0.08, coat=1)
    box((x, 0.03, z), (wide + 0.16, 0.1, high + 0.16), frame, 0.012)
    box((x, -0.025, z), (wide, 0.02, high), behind, 0)
    box((x, -0.035, z), (wide, 0.03, 0.05), frame, 0.004)
    # a hair behind the other: two faces in one plane come out black
    box((x, -0.032, z), (0.03, 0.03, high), frame, 0.004)
    if glow_:
        cloth = mat("curtain", "#c9824a", 0.9, emit=("#e09a55", 0.5))
        for q in (-1, 1):
            for k in range(4):
                lathe([(0.035, -high / 2), (0.028, high / 2)], (x + q * (wide / 2 - 0.03 - k * 0.05), -0.03, z), cloth, 10)
    box((x, -0.06, z - high / 2 - 0.12), (wide + 0.3, 0.2, 0.09), sill or frame, 0.012)


def late_shelf():
    """The last shop still open: one narrow house, one bright window with everything in it, a door just wide enough."""
    look(13.2, -1.75, 11.0, 1.35)
    opening(0.98, 2.2, 1, "swing", -0.98)
    slate = mat("slate", "#4e6470", 0.35, coat=0.5)
    deep = mat("deep", "#33444e", 0.4, coat=0.4)
    mustard = mat("mustard", "#e0a53f", 0.4, coat=0.4)
    brass = mat("brass", "#d9a441", 0.25, 1)
    stone = mat("stone", "#d8ccb6", 0.8, noise=50, bump=0.12)
    oak = mat("oak", "#c08a55", tex="oak-warm", tile=1.0, bump=0.2)
    white = mat("sash", "#ece4d4", 0.5)
    buff = [mat(f"buff{k}", c, 0.88, noise=110, bump=0.3) for k, c in enumerate(("#d2b283", "#c7a573", "#dcc096", "#bb9865", "#cfaa7c"))]
    red = [mat(f"red{k}", c, 0.88, noise=110, bump=0.3) for k, c in enumerate(("#8a4a3a", "#7b4034", "#965544", "#6f392f"))]
    mortar = mat("mortar", "#a89a86", 0.95)
    glass = pane(shine=0.07)

    wet = mat("pavement", "#c4c2c4", tex="paving-slabs", tile=2.2, bump=0.4, tint=0.8, coat=0.55)
    ground(wet, -3.6, mat("lino", "#cbb89a", tex="terrazzo-speckled", tile=1.2, bump=0.02), 6)
    kerb(-3.6, mat("kerb", "#b9b6b0", 0.5, coat=0.5), mat("road", "#3b3e46", 0.5, noise=160, bump=0.4, coat=0.5))

    # the house: one window wide upstairs, its neighbours dark
    side = 1.72
    bricks(-side, side, 3.2, 4.95, 0, buff, mortar, seed=4)
    for q in (-1, 1):
        bricks(*sorted((q * 1.62, q * side)), 0, 3.2, 0, buff, mortar, seed=5 + q)
    box((0, -0.04, 5.0), (side * 2 + 0.1, 0.34, 0.14), stone, 0.02)
    box((0, 0.0, 5.12), (side * 2, 0.24, 0.12), stone, 0.02)
    upstairs(-0.78, 4.22, 0.74, 0.98, white, "#ffc98a", stone)
    upstairs(0.78, 4.22, 0.74, 0.98, white, None, stone)
    bricks(-7.2, -side, 0, 5.7, 0.12, red, mortar, seed=9)
    box((4.5, 0.25, 2.7), (side + 3.85, 0.3, 5.4), mat("render", "#8d93a4", 0.9, noise=40, bump=0.1), 0)
    box((4.5, 0.05, 5.42), (side + 3.9, 0.34, 0.16), stone, 0.02)
    for x, on in ((-2.7, None), (-4.4, None), (-6.1, "#ffc98a")):
        upstairs(x, 4.2, 0.8, 1.3, white, on, stone)
    for x, on in ((2.7, None), (4.4, "#ffd9a8"), (6.1, None)):
        upstairs(x, 4.3, 0.8, 1.2, white, on, stone)
    shut = mat("shutter", "#6b7280", 0.5, 0.4)
    for c, tone in ((-4.2, "#3c5148"), (4.4, "#5b3f4a")):
        trim = mat("next door", tone, 0.45, coat=0.3)
        box((c, 0.08, 1.4), (4.5, 0.16, 2.8), trim, 0.01)
        box((c, -0.02, 2.95), (4.6, 0.3, 0.5), trim, 0.03)
        for k in range(27):
            box((c, -0.005, 0.2 + k * 0.09), (3.9, 0.035, 0.082), shut, 0.014)

    # the shopfront: slate paint, a fascia the width of the house, its name lit from behind
    box((0, -0.08, 2.87), (3.3, 0.3, 0.72), slate, 0.03)
    box((0, -0.16, 3.29), (3.44, 0.5, 0.1), slate, 0.02)
    box((0, -0.24, 2.545), (3.3, 0.02, 0.03), mustard, 0)
    aura("THE LATE SHELF", (0, -0.24, 2.88), 2.86, "#ff9a1f", 1.2, "enamel", 0.014)
    lettering("THE LATE SHELF", (0, -0.285, 2.88), 2.86, mat("enamel", "#fbf6ec", 0.2, coat=1, emit=("#fff2d8", 1.5)), None, "enamel", 0.02)
    for x in (-1.56, -0.4, 1.56):
        box((x, -0.02, 1.26), (0.13 if abs(x) > 1 else 0.14, 0.26, 2.52), slate, 0.012)
        box((x, -0.03, 0.14), (0.17, 0.3, 0.28), deep, 0.012)
    surround(mustard, 0.045, 0.16)
    glazing(-1.49, -0.47, 2.25, 2.5, (), (2.27, 2.49), mustard, glass, 0.03, 0.1)
    timber_leaves(slate, pane(shine=0.05), brass, 0.52, 0.1)
    # the window, to the ground but for a panel
    a, b = -0.33, 1.495
    glazing(a, b, 0.6, 2.5, (a + 0.02, b - 0.02), (0.62, 2.48), mustard, glass, 0.045, 0.12)
    box(((a + b) / 2, 0.0, 0.3), (b - a, 0.2, 0.6), slate, 0.01)
    for k in (-1, 0, 1):
        box(((a + b) / 2 + k * 0.6, -0.105, 0.32), (0.52, 0.02, 0.38), deep, 0.012)

    # the late shelf itself: boards to the ceiling, everything on them
    box((0, 4.2, 1.5), (3.3, 0.1, 3.2), mat("back", "#f0d9ae", 0.9), 0)
    for q in (-1, 1):
        box((q * 1.62, 2.1, 1.5), (0.1, 4.2, 3.2), mat("cheek", "#e9cf9f", 0.9), 0)
    box((0, 2.1, 2.72), (3.3, 4.2, 0.08), mat("ceiling", "#f3e6cc", 0.9), 0)
    cobalt = mat("cobalt", "#2d5a96", 0.6)
    box(((a + b) / 2, 0.68, 1.45), (b - a + 0.1, 0.04, 1.68), cobalt, 0)
    larder = ("jam-jar", "bread-loaf", "tinned-tomatoes", "honey-jar", "fresh-milk", "breakfast-cereal", "tinned-beans", "peanut-butter", "eggs-dozen", "tea-bags", "hot-sauce", "fresh-juice")
    house = ("kettle-fast", "washing-up-liquid", "desk-radio-fm", "laundry-powder", "mug-set", "candle-set", "dish-sponges", "hand-torch-led", "warm-bulb-pack", "floor-cleaner", "stopped-clock-old")
    box(((a + b) / 2, 0.42, 0.62), (b - a, 0.7, 0.05), oak, 0.006)
    for n, (z, names, high) in enumerate(((0.645, house, 0.36), (1.12, larder, 0.32), (1.56, house, 0.31), (1.98, larder, 0.32))):
        if n:
            box(((a + b) / 2, 0.5, z - 0.015), (b - a, 0.26, 0.03), oak, 0.004)
        shelved(names, a + 0.03, b - 0.03, 0.55, z, high * 0.96, n * 3 + 4)
        shelved(names, a + 0.03, b - 0.03, 0.42, z, high * 0.8, n * 3 + 1)
    for z, names in ((0.4, larder), (0.85, house), (1.3, larder), (1.75, house), (2.2, larder)):
        box((-0.9, 4.0, z - 0.02), (1.5, 0.3, 0.03), oak, 0.004)
        shelved(names, -1.56, -0.2, 3.95, z, 0.32, int(z * 10))
    # counter by the door, and a lamp over it
    box((-0.62, 2.3, 0.42), (0.62, 1.1, 0.84), slate, 0.02)
    box((-0.62, 2.3, 0.86), (0.7, 1.2, 0.05), oak, 0.01)
    person("shopkeeper", "lean", (-1.1, 1.5), 0)
    for x, y in ((-1.05, 1.0), (-1.05, 2.9)):
        rod([(x, y, 2.7), (x, y, 2.4)], 0.008, deep)
        lathe([(0.02, 0.2), (0.06, 0.17), (0.19, 0), (0.18, 0)], (x, y, 2.2), mustard, 40)
        lathe([(0, -0.03), (0.05, -0.01), (0.06, 0.05), (0, 0.1)], (x, y, 2.2), lit("#ffe0ae", 14), 20)
        glow((x, y, 2.18), (x, y, 0), 0.3, 60, "#ffd49a")
    glow(((a + b) / 2, 0.16, 2.44), ((a + b) / 2, 0.5, 0.8), 1.6, 34, "#ffe3b8", 0.1)
    glow(((a + b) / 2, -0.12, 1.5), ((a + b) / 2, 0.6, 1.5), 1.5, 11, "#ffe3b8", 1.6)
    glow((0, -1.5, 2.5), (0.3, -0.45, 0.1), 2.6, 16, "#ffcf94", 0.4)
    glow((0, 2.2, 2.6), (0, 2.6, 0), 2.6, 90, "#ffdcaa", 2.0)
    # what the shop throws on the wet pavement
    glow((0.55, -0.2, 1.7), (0.55, -2.2, 0), 1.7, 34, "#ffc987", 1.4)

    # under the window: the last oranges, and a crate of bottles gone back
    for k, kind in enumerate(("orange", "russet")):
        tray(kind, (0.18 + k * 0.62, -0.5, 0.34), (0.56, 0.38, 0.13), 22, k + 2)
        box((0.18 + k * 0.62, -0.42, 0.13), (0.5, 0.3, 0.26), oak, 0.006)
    box((-0.98, -0.62, 0.006), (0.95, 0.5, 0.014), mat("doormat", "#5b4a38", 0.95, noise=300, bump=0.6), 0.004)
    lamp_post(4.3, -2.9, 3.1, mat("post", "#20262c", 0.4, 0.4), "#ffcf8a", 7)
    glow((4.3, -2.7, 3.2), (3.4, 0, 1.6), 0.4, 170, "#ffbe78")
    glow((-4.6, -2.7, 3.4), (-4.2, 0, 1.6), 0.4, 90, "#ffbe78")
    glow((-6, -6, 7), (0, 0, 2.5), 5, 330, "#8fa9e6", 5)

    moon = mat("moon", "#ffffff", emit=("#fff1cf", 3.0))
    n = 28
    out = [(math.sin(t * math.pi / n), math.cos(t * math.pi / n)) for t in range(n + 1)]
    into = [(x * 0.45, z) for x, z in reversed(out[1:-1])]
    me = bpy.data.meshes.new("moon")
    me.from_pydata([(x, 0, z) for x, z in out + into], [], [tuple(range(2 * n))])
    me.materials.append(moon)
    o = link(bpy.data.objects.new("moon", me))
    o.location, o.rotation_euler, o.scale = (7.0, 60, 28.2), (0, 0.5, 0), (1.25,) * 3
    heaven("#101c48", "#6c5a96", 0.55, 0.0, 0.5, "#6b5f9a", 0.35)


def shingles(x0, x1, y0, z0, y1, z1, tones, seed=1, row=0.24, each=0.3):
    """A slated roof falling to the street, from its ridge (y1, z1) to its eaves (y0, z0)."""
    pick = random.Random(seed)
    long = math.hypot(y1 - y0, z1 - z0)
    lean = math.atan2(z1 - z0, y1 - y0)
    lots = [([], []) for _ in tones]
    for k in range(int(long / row) + 1):
        x = x0 - (each / 2 if k % 2 else 0)
        while x < x1:
            a, b = max(x, x0) + 0.004, min(x + each, x1) - 0.004
            if b > a:
                v, f = lots[pick.randrange(len(tones))]
                n = len(v)
                foot, head = k * row - 0.02, min(long, (k + 1) * row + 0.03)
                for lift, along in ((0.035 + pick.uniform(0, 0.008), foot), (0.004, head), (0.0, foot)):
                    y = y0 + math.cos(lean) * along - math.sin(lean) * lift
                    z = z0 + math.sin(lean) * along + math.cos(lean) * lift
                    v.extend([(a, y, z), (b, y, z)])
                f.extend([(n, n + 1, n + 3, n + 2), (n + 4, n + 5, n + 1, n)])
            x += each
    # boards under them, or the sun comes through between two slates
    middle = ((x0 + x1) / 2, (y0 + y1) / 2 + math.sin(lean) * 0.03, (z0 + z1) / 2 - math.cos(lean) * 0.03)
    box(middle, (x1 - x0, long, 0.05), tones[0], 0, (lean, 0, 0))
    for (v, f), m in zip(lots, tones):
        me = bpy.data.meshes.new("slates")
        me.from_pydata(v, [], f)
        me.materials.append(m)
        link(bpy.data.objects.new("slates", me))


def boards(x0, x1, z0, z1, y, m, tall=0.17):
    """Weatherboards, each lapped over the one below."""
    z = z0
    while z < z1 - 0.01:
        up = min(tall, z1 - z)
        box(((x0 + x1) / 2, y, z + up / 2), (x1 - x0, 0.03, up + 0.03), m, 0.004, (0.1, 0, 0))
        z += tall


def sack(at, kind, m, seed=1):
    """An open sack, its neck rolled down over what is in it."""
    x, y, z = at
    lathe(smooth([(0, 0), (0.17, 0), (0.24, 0.1), (0.23, 0.3), (0.2, 0.4), (0.24, 0.42), (0.245, 0.36), (0.2, 0.34)], 2), at, m, 40)
    pick = random.Random(seed)
    for k in range(26):
        a, r = k * 2.4, 0.19 * math.sqrt(k / 26)
        o = link(bpy.data.objects.new(kind, moulded(kind)))
        o.location = (x + math.cos(a) * r, y + math.sin(a) * r, z + 0.43 - r * r * 1.5)
        o.rotation_euler = [pick.uniform(0, 6) for _ in range(3)]


def green_crate():
    """A grocer's with no front at all: a wall of crates to the street, a stable door through the middle, its name on a crate."""
    look(13.6, -1.75, 11.0, 1.55)
    opening(1.02, 2.12, 1, "swing")
    sage = mat("sage", "#b4cdb9", 0.55, coat=0.15)
    green = mat("green", "#2f6b53", 0.4, coat=0.35)
    oat = mat("oat", "#e9dfcb", 0.55)
    timber = mat("timber", "#b98a5c", tex="oak-warm", tile=1.3, bump=0.3)
    beam = mat("stand", "#a5764b", tex="oak-warm", tile=1.0, bump=0.3)
    brass = mat("brass", "#c99a45", 0.28, 1)
    joint = mat("joint", "#9b958a", 0.95)
    slates = [mat(f"slate{k}", c, 0.7, noise=60, bump=0.2) for k, c in enumerate(("#66736b", "#5c6962", "#717e75", "#58635d"))]
    ivy = mat("ivy", "#4f8a3c", 0.5)

    flags(-9, 9, -4.7, 0, mat("flag", "#dcd2c0", tex="microcement", tile=2.1, bump=0.2), joint, 0.95, 0.62)
    box((0, 4, -0.05), (18, 8, 0.1), mat("floor", "#c99c6d", tex="oak-boards", tile=1.6, bump=0.2), 0)
    kerb(-4.7, mat("kerb", "#dcd6ca", 0.7, noise=60, bump=0.1), mat("road", "#55565a", 0.75, noise=160, bump=0.4))

    # upstairs: sage boards under a slate roof, the name on the side of a crate
    side, eaves = 3.5, 4.95
    boards(-side, side, 2.72, eaves, 0.0, sage)
    box((0, 0.1, 3.8), (side * 2, 0.12, 2.3), sage, 0)
    shingles(-side - 0.2, side + 0.2, -0.32, eaves + 0.02, 1.7, 6.35, slates)
    box((0, -0.3, eaves - 0.03), (side * 2 + 0.44, 0.1, 0.16), oat, 0.02)
    box((0, 1.72, 6.38), (side * 2 + 0.44, 0.2, 0.12), slates[1], 0.04)
    for q in (-1, 1):
        box((q * side, -0.01, 2.5), (0.16, 0.12, 5.0), oat, 0.01)
        with placed((0, -0.04, 0)):
            upstairs(q * 2.72, 3.95, 0.72, 1.0, oat, None, oat)
        box((q * 2.72, -0.2, 3.36), (0.92, 0.22, 0.2), green, 0.02)
        leaves((q * 2.72, -0.2, 3.42), (0.9, 0.24, 0.24), ivy, None, 0.05, 5 + q)
    stack = [mat(f"stack{k}", c, 0.85) for k, c in enumerate(("#a8644a", "#97573f"))]
    bricks(1.15, 1.75, 5.9, 6.6, 1.5, stack, joint, seed=4)
    box((1.45, 1.62, 6.64), (0.7, 0.4, 0.08), oat, 0.02)

    crate = mat("crate sign", "#2f7558", 0.5, noise=30, bump=0.25)
    for k in range(3):
        box((0, -0.2, 3.36 + k * 0.47), (3.3, 0.05, 0.42), crate, 0.012)
    for q in (-1, 1):
        box((q * 1.56, -0.25, 3.83), (0.16, 0.06, 1.42), crate, 0.012)
        for k in range(3):
            for e in (-1, 1):
                stud = [(0, 0.008), (0.016, 0.005), (0.018, 0)]
                lathe(stud, (q * 1.56 + e * 0.04, -0.281, 3.36 + k * 0.47 + e * 0.1), brass, 12, (math.pi / 2, 0, 0))
    paint = mat("letters", "#fbf5e6", 0.6, emit=("#fbf5e6", 0.12))
    lettering("The Green", (0, -0.232, 4.13), 2.85, paint, None, "painter", 0.006, 1.2)
    lettering("Crate", (0, -0.232, 3.5), 1.6, paint, None, "painter", 0.006, 1.2)
    for x, z, wide, tall in ((-1.75, 2.9, 0.34, 0.7), (-1.8, 3.4, 0.24, 0.8), (-1.72, 4.0, 0.16, 0.5), (1.78, 2.9, 0.2, 0.6), (1.76, 3.35, 0.36, 0.9), (1.82, 4.1, 0.3, 0.85)):
        leaves((x, -0.13, z), (wide, 0.16, tall), ivy, None, 0.055, int(z * 10))

    # the blind, and the posts that are all the front there is
    dark, light = mat("blind", "#2b604a", 0.8), mat("blind light", "#8bbf6a", 0.8)
    awning(0, side * 2 - 0.1, 2.86, -0.1, dark, light, 1.15, 0.36)
    fruit = ("orange", "tomato", "courgette", "lemon", "russet", "carrot", "aubergine", "apple", "onion", "pear")
    for q in (-1, 1):
        for x in (0.6, 3.36):
            box((q * x, 0.0, 1.36), (0.14 if x < 1 else 0.18, 0.2, 2.72), green, 0.012)
        greens(*sorted((q * 0.62, q * 3.2)), -1.0, fruit, 4, 0.24, beam, 3 + q * 2)
    box((0, 0, 2.6), (side * 2, 0.24, 0.26), green, 0.02)
    surround(green, 0.07, 0.17)

    # the stable door: planks and a brace below, open above
    w, half = 1.012, 0.8
    for e in (-1, 1):
        box((e * (w - 0.1) / 2, 0.0, 1.06), (0.1, 0.07, 2.112), green, 0.008)
    for z, tall in ((0.07, 0.13), (half, 0.1), (2.06, 0.11)):
        box((0, 0.0, z), (w - 0.2, 0.066, tall), green, 0.008)
    for k in range(6):
        box((-0.34 + k * 0.136, 0.012, 0.44), (0.13, 0.03, 0.64), crate, 0.006)
    box((0, -0.02, 0.44), (0.09, 0.028, 0.94), green, 0.006, (0, 0.93, 0))
    sheet(-(w - 0.2) / 2, (w - 0.2) / 2, half, 2.0, 0.0, pane(shine=0.05))
    box((0.4, -0.06, 0.98), (0.03, 0.05, 0.16), brass, 0.01)
    lathe([(0, 0), (0.03, 0.01), (0.034, 0.03), (0, 0.045)], (0.4, -0.045, 0.72), brass, 20, (math.pi / 2, 0, 0))
    box((0, -0.55, 0.006), (1.0, 0.55, 0.014), mat("mat", "#7a6143", 0.95, noise=300, bump=0.6), 0.004)

    # inside: green walls, beams, enamel shades, shelves with the shop's own goods
    wall = mat("wall", "#8fae74", 0.9)
    box((0, 5.6, 1.7), (12, 0.1, 3.4), wall, 0)
    for q in (-1, 1):
        box((q * 3.6, 2.8, 1.7), (0.1, 5.6, 3.4), wall, 0)
    box((0, 2.9, 2.98), (12, 5.6, 0.1), mat("ceiling", "#e3d0ae", 0.9), 0)
    for x in range(-3, 4):
        box((x * 1.05, 2.9, 2.84), (0.18, 5.6, 0.22), timber, 0.012)
    stock = ("jam-jar", "bread-loaf", "honey-jar", "tinned-tomatoes", "eggs-dozen", "peanut-butter", "fresh-milk", "long-rice", "hot-sauce", "fresh-juice")
    for z in (0.95, 1.4, 1.85, 2.3):
        box((0, 5.4, z - 0.02), (7.0, 0.34, 0.04), timber, 0.005)
        shelved(stock, -3.3, 3.3, 5.32, z, 0.34, int(z * 7))
    box((0.9, 3.9, 0.43), (2.4, 0.7, 0.86), oat, 0.02)
    box((0.9, 3.88, 0.88), (2.5, 0.8, 0.05), timber, 0.01)
    for x in (-2.3, -0.42, 0.42, 2.3):
        y = 2.0 if abs(x) < 1 else 1.0
        rod([(x, y, 2.9), (x, y, 2.35)], 0.008, green)
        lathe([(0.02, 0.2), (0.07, 0.18), (0.2, 0.02), (0.22, 0)], (x, y, 2.16), green, 40)
        lathe([(0, -0.03), (0.05, -0.01), (0.06, 0.05), (0, 0.1)], (x, y, 2.17), lit("#ffe0ae", 12), 20)
        glow((x, y, 2.14), (x, y, 0), 0.3, 48, "#ffd9a0")
    glow((0, 2.6, 2.75), (0, 3.4, 0), 4.0, 260, "#ffe3bb", 2.0)
    # on the box he stands on to see who is there
    person("cook", "idle", (0.08, 0.75, 0.4), 0)

    # what would not fit on the stand
    burlap = mat("burlap", "#b7986a", 0.95, noise=240, bump=0.5)
    for q in (-1, 1):
        sack((q * 0.98, -1.42, 0), "potato" if q < 0 else "onion", burlap, 4 + q)
        for k, (kind, x) in enumerate((("pumpkin", 1.55), ("cabbage", 2.1), ("pumpkin", 2.6))):
            o = link(bpy.data.objects.new(kind, moulded(kind)))
            o.location, o.rotation_euler = (q * x, -1.42, WIDTH[kind] * 0.4), (0, 0, k + q)
    walls = [brickwork("#c9a27c", "#b98f6a"), mat("render", "#e0cba8", 0.9), brickwork("#a8624a", "#965540")]
    blinds = [(mat("rust", "#b8573a", 0.8), mat("cream", "#f0e6d2", 0.8)), (mat("navy", "#34506e", 0.8), mat("cream", "#f0e6d2", 0.8))]
    neighbours(0.3, walls, blinds, None, 6, 5.4, 7.4, -side - 0.24 - 10.8, 2)
    neighbours(0.3, walls[1:], blinds[::-1], None, 9, 5.4, 7.4, side + 0.24, 2)
    next_door(-side - 2.94, 0.3, (("kit-living-plant-monstera", 1.45, 1.25), ("ph-ceramic-vase-01", -0.2, 0.6), ("ph-ceramic-vase-02", 0.35, 0.42)))
    next_door(side + 2.94, 0.3, (("ph-mid-century-lounge-chair", -1.45, 1.05), ("rm-floor-lamp-linen", 0.1, 1.6)))
    day(0.85, 4.0, (0.7, -1.0, 1.0), warm="#fff0d2")


def rail(x, y, wide, high, clothes, metal, seed=1):
    """Clothes on hangers along a rail, side by side and edge on, no two hanging alike."""
    pick = random.Random(seed)
    for q in (-1, 1):
        rod([(x + q * wide / 2, y, 0.02), (x + q * wide / 2, y, high)], 0.014, metal)
        rod([(x + q * wide / 2, y - 0.24, 0.03), (x + q * wide / 2, y + 0.24, 0.03)], 0.014, metal)
    rod([(x - wide / 2, y, high), (x + wide / 2, y, high)], 0.014, metal)
    count = int(wide / 0.075)
    for k in range(count):
        with placed((x - wide / 2 + (k + 0.5) * wide / count, y, 0), 62 + pick.uniform(-9, 9)):
            coat(0, 0, high, clothes[(k + seed) % len(clothes)], pick.uniform(0.78, 1.05), pick, metal)


def coat(x, y, top, cloth, size, pick, metal, sleeves=True):
    """One garment on its hanger, facing us: shoulders, sleeves, folds down the front, buttons."""
    rod([(x + 0.0, y, top + 0.012), (x + 0.02, y, top - 0.02), (x, y, top - 0.06)], 0.004, metal, True)
    z = top - 0.07
    long, wide = 0.62 * size, 0.2 * size
    n, rows = 26, 9
    v, f = [], []
    for j in range(rows):
        t = j / (rows - 1)
        half = wide * (0.42 if j == 0 else 0.98 if j == 1 else 0.86 + 0.24 * t)
        down = z - (0 if j == 0 else 0.045 if j == 1 else 0.045 + (t - 0.1) * long)
        for i in range(n):
            a = i / n * math.tau
            fold = 1 + 0.16 * t * math.sin(a * 5 + size * 9)
            v.append((x + math.cos(a) * half, y + math.sin(a) * 0.045 * fold * (0.6 + t), down))
    for j in range(rows - 1):
        for i in range(n):
            f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    me = bpy.data.meshes.new("garment")
    me.from_pydata(v, [], f)
    me.materials.append(cloth)
    for p in me.polygons:
        p.use_smooth = True
    link(bpy.data.objects.new("garment", me))
    if sleeves:
        for q in (-1, 1):
            spots = [(x + q * wide * 0.86, y, z - 0.06), (x + q * wide * 1.14, y, z - 0.2), (x + q * wide * 1.2, y - 0.01, z - 0.44 * size)]
            rod(spots, 0.042 * size, cloth, True)
        for k in range(4):
            lathe([(0, 0.006), (0.009, 0.004), (0.01, 0)], (x, y - 0.075 - k * 0.006, z - 0.14 - k * 0.11 * size), metal, 10, (math.pi / 2, 0, 0))


def woven(one, two, step, both):
    """Cloth with a stripe across it, or a check."""
    m = mat("woven", one, 0.92, sheen=0.4)
    t = m.node_tree
    at, part = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeSeparateXYZ")
    t.links.new(at.outputs["Object"], part.inputs[0])
    last = None
    for axis in (2, 0) if both else (2,):
        fold = t.nodes.new("ShaderNodeMath")
        fold.operation, fold.inputs[1].default_value = "PINGPONG", step
        line = t.nodes.new("ShaderNodeMath")
        line.operation, line.inputs[1].default_value = "LESS_THAN", step * (0.3 if both else 0.5)
        half = t.nodes.new("ShaderNodeMath")
        half.operation, half.inputs[1].default_value = "MULTIPLY", 0.5 if both else 1.0
        t.links.new(part.outputs[axis], fold.inputs[0])
        t.links.new(fold.outputs[0], line.inputs[0])
        t.links.new(line.outputs[0], half.inputs[0])
        if last:
            add = t.nodes.new("ShaderNodeMath")
            t.links.new(last.outputs[0], add.inputs[0])
            t.links.new(half.outputs[0], add.inputs[1])
            half = add
        last = half
    mix = t.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value, mix.inputs[7].default_value = rgb(one), rgb(two)
    t.links.new(last.outputs[0], mix.inputs[0])
    t.links.new(mix.outputs[2], t.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def dressed(x, y, z, cloth, trim, metal, what):
    """A dressmaker's stand wearing something: a belted coat with lapels, or a dress with a full skirt."""
    wood = bpy.data.materials["oak"]
    lathe([(0.17, 0), (0.17, 0.02), (0.05, 0.05), (0.016, 0.08), (0.016, 0.6)], (x, y, z), wood, 32)
    skin = bpy.data.materials.get("linen") or mat("linen", "#e6d5b8", 0.9, noise=300, bump=0.3)
    top = z + 1.32
    lathe([(0.07, -0.12), (0.055, -0.04), (0.056, 0.02), (0.045, 0.035), (0.02, 0.05), (0.025, 0.08), (0.0, 0.1)], (x, y, top + 0.02), skin, 32)
    long_coat = what == "coat"
    # half widths down from the neck: neck, shoulder, chest, waist, hip, hem
    shape = [(0.07, 0.0), (0.17, -0.05), (0.205, -0.1), (0.19, -0.25), (0.15, -0.42), (0.19, -0.56), (0.235, -0.8), (0.265, -1.0)]
    if not long_coat:
        shape = [(0.1, -0.03), (0.13, -0.05), (0.165, -0.12), (0.17, -0.24), (0.115, -0.4), (0.19, -0.54), (0.29, -0.76), (0.35, -0.94)]
    rows, n = smooth(shape), 72
    v, f = [], []
    for wide, down in rows:
        t = max(0, (-down - 0.42) / 0.55)
        for i in range(n):
            a = i / n * math.tau
            r = wide * (1 + (0.035 if long_coat else 0.09) * t * math.sin(a * (8 if long_coat else 13)))
            v.append((math.cos(a) * r, math.sin(a) * r * 0.62, down))
    for j in range(len(rows) - 1):
        f.extend((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n))
    me = bpy.data.meshes.new("worn")
    me.from_pydata(v, [], f)
    me.materials.append(cloth)
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new("worn", me))
    o.location = (x, y, top)
    lathe([(0.153, -0.028), (0.16, -0.02), (0.16, 0.02), (0.153, 0.028)] if long_coat else [(0.136, -0.03), (0.141, 0.0), (0.136, 0.03)], (x, y, top - 0.415), trim, 48).scale = (1, 0.66, 1)
    if long_coat:
        for q in (-1, 1):
            arm = [(x + q * 0.12, y, top - 0.075), (x + q * 0.235, y, top - 0.15), (x + q * 0.27, y - 0.03, top - 0.42), (x + q * 0.25, y - 0.09, top - 0.62)]
            rod(arm, 0.055, cloth, True)
            lapel = [(0, 0), (q * 0.085, -0.02), (q * 0.1, -0.13), (q * 0.055, -0.13), (q * 0.004, -0.31)]
            cutout(lapel, (x + q * 0.012, y - 0.135, top - 0.03), 0.012, trim, 0.004).rotation_euler = (math.pi / 2 + 0.05, 0, 0)
            box((x + q * 0.12, y - 0.135, top - 0.64), (0.1, 0.02, 0.028), trim, 0.006)
        for k in range(4):
            lathe([(0, 0.01), (0.013, 0.006), (0.015, 0)], (x + 0.03, y - 0.118 - 0.006 * k, top - 0.36 - k * 0.12), metal, 14, (math.pi / 2, 0, 0))
        lathe([(0, 0.02), (0.028, 0.012), (0.03, 0)], (x, y - 0.108, top - 0.415), metal, 4, (math.pi / 2, 0, 0))


def folded(x, y, z, cloths, wide=0.3, seed=1, count=5):
    """A pile of folded clothes."""
    pick = random.Random(seed)
    for k in range(count):
        box((x + pick.uniform(-0.01, 0.01), y, z + 0.025 + k * 0.048), (wide * pick.uniform(0.92, 1.02), 0.24, 0.046), cloths[(k + seed) % len(cloths)], 0.02, (0, 0, pick.uniform(-0.05, 0.05)))


def second_thread():
    """A second-hand shop with two dressed bays standing out into the street and a pink door set back between them."""
    look(13.0, -1.7, 11.0, 1.45)
    opening(1.0, 2.16, 1, "swing")
    berry = mat("berry", "#b8577f", 0.4, coat=0.35)
    plum = mat("plum", "#6d3350", 0.45, coat=0.3)
    cream = mat("cream", "#efe5d3", 0.5, coat=0.1)
    mustard = mat("mustard", "#e0a53f", 0.5)
    brass = mat("brass", "#cf9d47", 0.25, 1)
    oak = mat("oak", "#c79663", tex="oak-warm", tile=1.0, bump=0.2)
    red = [mat(f"red{k}", c, 0.88, noise=110, bump=0.3) for k, c in enumerate(("#a8654d", "#b87358", "#985842", "#ae6a50"))]
    mortar = mat("mortar", "#c9b7a0", 0.95)
    lead = mat("lead", "#7f8a92", 0.45, 0.6)
    glass = pane(shine=0.1)
    cloths = [mat(f"cloth{k}", c, 0.92, noise=260, bump=0.35, sheen=0.4) for k, c in enumerate(("#c4553f", "#2f5d73", "#e2b04a", "#7f9a6c", "#efe2cb", "#8a4a72", "#d98a5b", "#3c4560", "#b9c9cf", "#d9798f"))]

    flags(-9, 9, -4.6, 0.9, mat("flag", "#e0d4c6", tex="microcement", tile=2.0, bump=0.2), mat("joint", "#a0968c", 0.95), 0.8, 0.5)
    kerb(-4.6, mat("kerb", "#dcd5cb", 0.7, noise=60, bump=0.1), mat("road", "#5a5759", 0.75, noise=160, bump=0.4))
    # the way in is tiled, cream and berry
    for i in range(6):
        for j in range(7):
            box((-0.5 + (i + 0.5) / 6, -0.04 - j / 6, 0.002), (1 / 6 - 0.006, 1 / 6 - 0.006, 0.012), berry if (i + j) % 2 else cream, 0)

    # the house over the shop
    side = 3.1
    bricks(-side, side, 3.55, 5.55, 0.0, red, mortar, seed=5)
    for x in (-2.0, 0, 2.0):
        upstairs(x, 4.6, 0.8, 1.1, cream, "#ffdca6" if x == 2.0 else None, cream)
    box((0, -0.1, 5.62), (side * 2 + 0.2, 0.4, 0.16), cream, 0.03)
    for k in range(25):
        box((-side + 0.13 + k * 0.243, -0.12, 5.47), (0.1, 0.2, 0.13), cream, 0.01)
    for q in (-1, 1):
        for k in range(28):
            box((q * (side - 0.09), -0.02, 0.12 + k * 0.2), (0.34 if k % 2 else 0.24, 0.1, 0.19), cream, 0.012)

    # the name along the front on one long board
    box((0, -0.1, 3.17), (side * 2 - 0.3, 0.26, 0.78), berry, 0.02)
    for z in (2.8, 3.58):
        box((0, -0.16, z), (side * 2 - 0.2, 0.42, 0.07), cream, 0.015)
    lettering("Second Thread", (0, -0.245, 3.2), 3.2, mat("letters", "#fff3dc", 0.45, emit=("#fff3dc", 0.25)), plum, "script", 0.014)
    # one stitch under it, the needle still in
    spots = [(-1.15 + k * 0.05, -0.245, 2.89 + 0.012 * math.sin(k * 0.9)) for k in range(44)]
    for k in range(0, 40, 4):
        rod(spots[k : k + 3], 0.013, mustard)
    rod([(0.98, -0.255, 2.88), (1.42, -0.255, 2.92)], 0.011, lead)

    # two bays: a flat face to the street, a slanted one toward the door
    out = -0.95
    for q in (-1, 1):
        a, b, c = q * 0.62, q * 1.02, q * 2.62
        d = q * 2.95
        plan = [(a, 0.0), (b, out), (c, out), (d, 0.0)]
        for (x0, y0), (x1, y1) in zip(plan, plan[1:]):
            long, lean = math.dist((x0, y0), (x1, y1)), math.atan2(y1 - y0, x1 - x0)
            if q < 0:
                lean += math.pi
            with placed(((x0 + x1) / 2, (y0 + y1) / 2, 0), math.degrees(lean)):
                box((0, 0.04, 0.3), (long, 0.1, 0.6), berry, 0.008)
                panels = max(1, round(long / 0.8))
                for k in range(panels):
                    box(((k + 0.5) * long / panels - long / 2, -0.015, 0.32), (long / panels - 0.16, 0.02, 0.36), plum, 0.012)
                box((0, 0.0, 0.62), (long + 0.06, 0.2, 0.05), cream, 0.012)
                glazing(-long / 2, long / 2, 0.64, 2.66, [(k - panels / 2) * long / panels for k in range(panels + 1)], (0.67, 2.2, 2.64), cream, glass, 0.05, 0.08)
                box((0, 0.0, 2.7), (long + 0.08, 0.2, 0.1), cream, 0.015)
        flat = [(x, y + 0.03) for x, y in plan]
        for z, m in ((0.63, oak), (2.68, cream), (2.77, lead)):
            me = bpy.data.meshes.new("bay")
            me.from_pydata([(x, y, z) for x, y in flat] + [(x, 0.9 if z < 2 else 0.05, z) for x, _ in (flat[-1], flat[0])], [], [(0, 1, 2, 3, 4, 5)])
            me.materials.append(m)
            link(bpy.data.objects.new("bay", me))
        # dressed: a coat and a dress on stands, a hat, a pile of jumpers, a bag
        middle = q * 1.82
        check, spots_ = woven("#c9863a", "#7a3f2a", 0.075, True), woven("#2f5d73", "#f1e4cc", 0.05, False)
        if q < 0:
            dressed(-1.3, -0.45, 0.65, check, plum, brass, "coat")
            dressed(-1.98, -0.4, 0.65, woven("#f0e2c8", "#c4553f", 0.045, False), cloths[0], brass, "dress")
        else:
            dressed(1.3, -0.45, 0.65, spots_, cloths[2], brass, "dress")
            dressed(1.98, -0.4, 0.65, mat("wool", "#5d7a58", 0.95, noise=260, bump=0.4, sheen=0.4), mustard, brass, "coat")
        folded(q * 2.42, -0.5, 0.64, cloths, 0.34, 3 + q, 6)
        lathe([(0, 0.13), (0.07, 0.125), (0.085, 0.03), (0.17, 0.0), (0.175, 0.008), (0.09, 0.04)], (q * 2.42, -0.5, 0.95), cloths[4 if q < 0 else 7], 40)
        prop("kit-luxe-bag-shelf" if q > 0 else "kit-living-vinyl-crate", (q * 2.5, 0.3, 0.64), 0, 1.1 if q > 0 else 0.34)
        bulbs([(q * 0.95, out + 0.12, 2.6), (q * 2.62, out + 0.12, 2.6)], 0.04, 0.2, "#ffd59a", 12)
        glow((middle, -0.45, 2.6), (middle, -0.4, 0.7), 1.3, 46, "#ffdfb4", 0.6)

    # the door, set back, an oval of glass in it
    surround(cream, 0.09, 0.16)
    w = 0.992
    door = 2.152
    n = 40
    ring = [(math.cos(t * math.tau / n) * 0.3, 1.4 + math.sin(t * math.tau / n) * 0.52) for t in range(n)]
    v, f = [], []
    for x, z in ring:
        a = math.atan2(z - 1.4, x)
        k = min(w / 2 / max(1e-6, abs(math.cos(a))), ((door - 1.4) if z > 1.4 else 1.4) / max(1e-6, abs(math.sin(a))))
        v += [(x, -0.03, z), (math.cos(a) * k, -0.03, 1.4 + math.sin(a) * k)]
    for corner, a in (((w / 2, door), 0), ((-w / 2, door), 1), ((-w / 2, 0.004), 2), ((w / 2, 0.004), 3)):
        want = math.atan2(corner[1] - 1.4, corner[0])
        near = min(range(n), key=lambda t: abs(math.atan2(v[t * 2][2] - 1.4, v[t * 2][0]) - want))
        v[near * 2 + 1] = (corner[0], -0.03, corner[1])
    f = [(k * 2, k * 2 + 1, ((k + 1) % n) * 2 + 1, ((k + 1) % n) * 2) for k in range(n)]
    me = bpy.data.meshes.new("door")
    me.from_pydata(v, [], f)
    me.materials.append(berry)
    o = link(bpy.data.objects.new("door", me))
    o.modifiers.new("thick", "SOLIDIFY").thickness = 0.05
    rod([(x, -0.035, z) for x, z in [*ring, ring[0]]], 0.018, brass)
    sheet(-0.32, 0.32, 0.86, 1.94, 0.0, pane(shine=0.06))
    for x in (-0.22, 0.22):
        box((x, -0.036, 0.46), (0.34, 0.02, 0.5), plum, 0.012)
    box((0, -0.036, 0.1), (0.94, 0.006, 0.14), brass, 0)
    lathe([(0, 0.05), (0.03, 0.045), (0.035, 0.02), (0.015, 0)], (0.4, -0.04, 1.05), brass, 24, (math.pi / 2, 0, 0))
    glazing(-0.5, 0.5, 2.28, 2.62, (-0.48, 0.48), (2.3, 2.6), cream, glass, 0.04, 0.1)
    for q in (-1, 1):
        box((q * 0.56, 0.0, 1.4), (0.12, 0.2, 2.8), cream, 0.01)

    # inside: rails and a mirror, plum walls, rugs
    box((0, 4.6, 1.5), (7, 0.1, 3.2), mat("wall", "#e8cfc0", 0.9), 0)
    box((0, 2.3, 2.95), (7, 4.8, 0.1), mat("ceiling", "#f3e8d8", 0.9), 0)
    box((0, 2.8, -0.05), (7, 3.9, 0.1), mat("floor", "#b98a5c", tex="oak-wide", tile=1.6, bump=0.2), 0)
    for q in (-1, 1):
        box((q * 3.0, 2.3, 1.5), (0.1, 4.6, 3.2), mat("wall", "#e8cfc0", 0.9), 0)
        rail(q * 1.6, 2.6, 1.7, 1.5, cloths, brass, 4 + q)
        rail(q * 1.7, 4.0, 2.0, 1.6, cloths, brass, 8 + q)
    prop("kit-bedroom-mirror-full", (0.38, 4.2, 0), 0, 1.7)
    for x, y in ((0, 1.4), (0, 3.2), (-1.8, 1.8), (1.8, 1.8)):
        prop("kit-luxe-pendant-rattan-dome", (x, y, 2.2), 0, 0.7)
        glow((x, y, 2.2), (x, y, 0), 0.4, 90, "#ffdcaa")
    person("bosslady", "idle", (-0.04, 0.9, 0.3), 4)

    # out on the pavement: one rail pushed out for the morning
    rail(-4.4, -1.0, 1.5, 1.42, cloths, brass, 3)
    prop("ph-mid-century-lounge-chair", (4.3, -0.9, 0), -20, 0.95)
    walls = [mat("render", "#e4d3b8", 0.9), brickwork("#c9a27c", "#b98f6a")]
    blinds = [(mat("teal", "#3f7f80", 0.8), mat("blind cream", "#f0e6d2", 0.8)), (mat("ochre", "#d29a3c", 0.8), mat("blind cream", "#f0e6d2", 0.8))]
    neighbours(0.3, walls, blinds, None, 4, 5.4, 7.4, -side - 0.05 - 10.8, 2)
    neighbours(0.3, walls[::-1], blinds[::-1], None, 7, 5.4, 7.4, side + 0.05, 2)
    next_door(-side - 2.75, 0.3, (("rm-floor-lamp-linen", -0.1, 1.65),))
    next_door(side + 2.75, 0.3, (("rm-chair-rattan", -1.4, 1.1), ("kit-luxe-palm-potted", 0.2, 1.6)))
    day(0.7, 4.4, (-0.9, -1.0, 0.85), warm="#ffe3b4")
    glow((0, -2.2, 2.6), (0, 0, 1.2), 1.4, 18, "#fff0dc", 0.6)


def corrugated(x0, x1, z0, z1, y, m, wave=0.09, deep=0.018, lying=False):
    """Pressed sheet: ribs standing up a wall, or lying across a shutter."""
    a, b = (z0, z1) if lying else (x0, x1)
    n = max(4, round((b - a) / wave)) * 8
    v, f = [], []
    for k in range(n + 1):
        at, out = a + (b - a) * k / n, y - deep * (0.5 + 0.5 * math.cos(k * math.tau / 8))
        v.extend([(x0, out, at), (x1, out, at)] if lying else [(at, out, z0), (at, out, z1)])
        if k:
            f.append((2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k))
    me = bpy.data.meshes.new("corrugated")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    return link(bpy.data.objects.new("corrugated", me))


def pail(at, high, m, rim, turn=0.0):
    """A bucket: ribbed, rolled at the lip, its handle down."""
    x, y, z = at
    r = high * 0.5
    outline = [(0, 0.02), (0.68, 0.02), (0.7, 0), (0.79, 0.5), (0.82, 0.52), (0.82, 0.56), (0.805, 0.58), (0.93, 0.96), (0.98, 0.97), (0.98, 1.0), (0.92, 1.0), (0.68, 0.08), (0, 0.08)]
    lathe([(a * r, b * high) for a, b in outline], at, m, 64)
    arc = [(x + math.cos(t * math.pi / 16 + turn) * r * 0.99, y - math.sin(t * math.pi / 16) * r * 1.04, z + high * 0.93 - math.sin(t * math.pi / 16) * high * 0.42) for t in range(17)]
    rod(arc, high * 0.014, rim, True)
    for q in (-1, 1):
        lathe([(0, 0.02), (0.05, 0.015), (0.055, 0)], (x + q * r * 0.93, y - r * 0.2, z + high * 0.93), rim, 16, (math.pi / 2, 0, 0)).scale = (high, high, high)


def hammer(x, y, z, long, wood, steel):
    lathe([(0.016, 0), (0.019, 0.05), (0.013, 0.16), (0.014, long)], (x, y, z - long), wood, 16)
    box((x, y, z - 0.005), (0.036, 0.034, 0.05), steel, 0.006)
    lathe([(0, 0), (0.022, 0), (0.024, 0.012), (0.014, 0.03), (0.014, 0.075)], (x - 0.08, y, z - 0.004), steel, 20, (0, math.pi / 2, 0))
    claw = [(0.015, 0.018), (0.07, 0.012), (0.125, -0.025), (0.115, -0.033), (0.07, -0.01), (0.015, -0.018)]
    cutout(claw, (x, y, z), 0.026, steel, 0.003)


def saw(x, y, z, long, wood, steel):
    """Hanging by its handle, teeth to the left."""
    teeth = []
    n = 26
    for k in range(n + 1):
        t = k / n
        teeth += [(-0.075 + 0.03 * t, -0.11 - t * (long - 0.11)), (-0.063 + 0.03 * t, -0.11 - (t + 0.5 / n) * (long - 0.11))]
    cutout([(0.05, -0.1), *teeth[:-1], (0.01, -long)], (x, y, z), 0.004, steel)
    grip = [(math.cos(t * math.tau / 24) * 0.075, -0.06 + math.sin(t * math.tau / 24) * 0.07) for t in range(25)]
    rod([(x + a, y, z + b) for a, b in grip], 0.018, wood)


def spanner(x, y, z, long, steel):
    r = long * 0.13
    jaw = [(math.cos(a) * r, math.sin(a) * r) for a in [math.radians(d) for d in range(125, 416, 12)]]
    mouth = [(math.cos(math.radians(55)) * r * 0.5, r * 0.45), (r * 0.42, -r * 0.1), (-r * 0.42, -r * 0.1), (-math.cos(math.radians(55)) * r * 0.5, r * 0.45)]
    cutout([*jaw, *mouth], (x, y, z - r), 0.014, steel, 0.003)
    box((x, y, z - long / 2 - r * 0.4), (r * 0.8, 0.012, long - r * 3), steel, 0.004)
    ring = [(x + math.cos(t * math.tau / 24) * r * 0.75, y, z - long + r + math.sin(t * math.tau / 24) * r * 0.75) for t in range(25)]
    rod(ring, r * 0.27, steel)


def nail_and_bucket():
    """A hardware shop in a blue tin shed: a rolling shutter with the light on behind it, tools hung outside, a bucket with a nail in it on the roof."""
    look(13.2, -1.7, 11.0, 1.4)
    opening(2.0, 2.25, 1, "up")
    tin = mat("tin", "#8aa8c4", 0.42, 0.25, coat=0.15)
    trim = mat("trim", "#4e6470", 0.45, 0.2, coat=0.2)
    zinc = mat("zinc", "#b4bcc0", 0.34, 0.85, noise=14, bump=0.04)
    steel = mat("steel", "#c3c8cb", 0.25, 0.95)
    dark = mat("dark", "#2b2a26", 0.6)
    clay = mat("clay", "#c86f52", 0.45, coat=0.3)
    mustard = mat("mustard", "#e0a53f", 0.4, coat=0.4)
    plank = mat("plank", "#fff0d0", tex="oak-light", tile=1.1, bump=0.5, tint=0.75)
    wood = mat("wood", "#c78c50", tex="oak-warm", tile=0.7, bump=0.2)
    peg = mat("peg", "#d9b98a", 0.8)
    paint = [mat(f"handle{k}", c, 0.35, coat=0.5) for k, c in enumerate(("#c8402f", "#e0a53f", "#2f6f8f", "#4d7f4b"))]

    box((0, -2.4, -0.05), (40, 4.9, 0.1), mat("concrete", "#cfc9be", tex="microcement", tile=2.8, bump=0.25), 0)
    for x in range(-6, 7):
        box((x * 1.6 + 0.8, -2.4, 0.0), (0.014, 4.9, 0.004), mat("gap", "#8f8a80", 0.95), 0)
    kerb(-4.85, mat("kerb", "#d8d2c6", 0.7, noise=60, bump=0.1), mat("road", "#55575b", 0.75, noise=160, bump=0.4))

    # the shed: ribbed blue sheet, a dark plinth, a flat roof with a lip
    side, high = 3.6, 4.5
    for a, b, c, d in ((-side, -1.12, 0.3, high), (1.12, side, 0.3, high), (-1.12, 1.12, 2.25, high)):
        corrugated(a, b, c, d, 0.0, tin)
    for q in (-1, 1):
        box((q * (1.12 + side) / 2, 0.0, 0.15), (side - 1.12, 0.12, 0.3), trim, 0.01)
        box((q * side, -0.01, high / 2), (0.12, 0.12, high), trim, 0.012)
    box((0, 1.0, high + 0.06), (side * 2 + 0.36, 2.5, 0.16), trim, 0.03)
    lathe([(0.05, 0), (0.05, 4.3)], (side - 0.28, -0.09, 0.1), trim, 20)

    # the name, burnt through a stencil on raw boards, hung on two iron straps
    for k in range(4):
        box((0, -0.14, 3.13 + k * 0.325), (3.36, 0.05, 0.315), plank, 0.01)
    for x in (-1.5, 1.5):
        box((x, -0.175, 3.62), (0.09, 0.016, 1.42), dark, 0.004)
        for z in (3.1, 3.42, 3.76, 4.1):
            lathe([(0, 0.012), (0.018, 0.008), (0.02, 0)], (x, -0.183, z), steel, 14, (math.pi / 2, 0, 0))
    ink = mat("ink", "#2b2a26", 0.8)
    lettering("NAIL AND", (0, -0.168, 3.93), 2.5, ink, None, "stencil", 0.002)
    lettering("BUCKET", (0, -0.168, 3.32), 2.5, ink, None, "stencil", 0.002, 0.8)

    # up on the roof, as tall as whoever keeps the shop
    pail((0, 0.35, high + 0.13), 0.86, mustard, steel)
    lathe([(0.045, 0), (0.05, 0.74), (0.06, 0.76), (0.16, 0.78), (0.165, 0.82), (0.15, 0.835), (0, 0.84)], (0.06, 0.35, high + 0.52), mat("nail", "#7f878d", 0.5, 0.35), 40, (0, 0.14, 0))

    # the shutter in its rails, down but for a line of light: what is in the opening goes up with it
    gap = 0.045
    corrugated(-1.0, 1.0, gap + 0.09, 2.25, -0.02, zinc, 0.086, 0.026, True)
    box((0, -0.03, gap + 0.045), (1.99, 0.06, 0.09), zinc, 0.012)
    box((0, -0.075, gap + 0.045), (0.3, 0.04, 0.035), dark, 0.01)
    for q in (-1, 1):
        box((q * 1.06, -0.04, 1.13), (0.12, 0.15, 2.26), clay, 0.012)
        box((q * 0.7, -0.06, gap + 0.045), (0.07, 0.03, 0.05), steel, 0.006)
    lathe([(0.0, -1.24), (0.21, -1.24), (0.21, 1.24), (0.0, 1.24)], (0, -0.1, 2.5), clay, 48, (0, math.pi / 2, 0))
    for x in (-1.24, 1.24):
        box((x, -0.1, 2.5), (0.05, 0.5, 0.5), trim, 0.03)
    lathe([(0.012, 0), (0.012, 1.3)], (1.18, -0.32, 1.1), steel, 12)
    box((0, 0.02, 0.022), (1.99, 0.02, 0.044), lit("#ffd28f", 7), 0)
    glow((0, -0.09, 0.05), (0, -0.7, 0), 1.9, 5, "#ffcf8c", 0.05)

    # pegboards, and everything that hangs on them
    for q in (-1, 1):
        a, b = 1.36, 3.2
        middle, y = q * (a + b) / 2, -0.09
        box((middle, -0.06, 1.72), (b - a, 0.04, 1.5), peg, 0.01)
        for z in (0.98, 2.46):
            box((middle, -0.075, z), (b - a + 0.08, 0.07, 0.07), wood, 0.01)
        for i in range(18):
            for j in range(14):
                box((middle - (b - a) / 2 + 0.07 + i * 0.1, -0.081, 1.09 + j * 0.1), (0.014, 0.002, 0.014), dark, 0)
        hung = -0.13
        for k in range(3):
            hammer(q * (1.5 + k * 0.2), hung, 2.32, 0.36, paint[k % 4] if k else wood, steel)
        saw(q * 2.2, hung, 2.4, 0.62, wood, steel)
        saw(q * 2.42, hung, 2.4, 0.52, paint[0], steel)
        for k in range(5):
            spanner(q * (2.66 + k * 0.105), hung, 2.36, 0.4 - k * 0.045, steel)
        for k in range(4):
            x = q * (1.46 + k * 0.13)
            lathe([(0.02, 0), (0.024, 0.03), (0.02, 0.12), (0.008, 0.13), (0.007, 0.28), (0, 0.29)], (x, hung, 1.88), paint[k], 16, (math.pi, 0, 0))
        for k in range(3):
            c, r = q * (2.12 + k * 0.36), 0.13
            tone = (paint[2], mustard, paint[0])[k]
            for turn in range(4):
                ring = [(c + math.cos(t * math.tau / 28) * (r - turn * 0.006), hung - turn * 0.014, 1.5 + math.sin(t * math.tau / 28) * (r * 1.12 - turn * 0.006)) for t in range(29)]
                rod(ring, 0.013, tone)
        for k in range(3):
            pail((q * (1.52 + k * 0.0), -0.24 - k * 0.0, 1.06 + k * 0.1), 0.3, (zinc, paint[2], zinc)[k], steel)

    # on the ground: a trestle of fixings, paint, a ladder, brooms
    for q in (-1, 1):
        box((q * 2.3, -0.62, 0.62), (1.75, 0.5, 0.045), wood, 0.008)
        for x in (1.55, 3.05):
            for e in (-0.2, 0.2):
                box((q * x, -0.62 + e, 0.3), (0.05, 0.05, 0.62), wood, 0.006, (e * 0.5, 0, 0))
        for k in range(5):
            x = q * (1.58 + k * 0.35)
            pail((x, -0.64, 0.645), 0.27, (zinc, paint[1], zinc, paint[0], zinc)[k], steel)
            pick = random.Random(k * 3 + q)
            for n in range(34):
                a, r = pick.uniform(0, math.tau), 0.1 * math.sqrt(pick.random())
                lathe([(0.004, 0), (0.004, 0.09), (0.011, 0.092), (0, 0.096)], (x + math.cos(a) * r, -0.64 + math.sin(a) * r, 0.84 + pick.uniform(0, 0.03)), steel, 6, (pick.uniform(-0.7, 0.7), pick.uniform(-0.7, 0.7), 0))
        for k in range(4):
            x, z = q * (1.75 + (k % 3) * 0.32), 0.0 if k < 3 else 0.25
            lathe([(0, 0), (0.125, 0), (0.125, 0.235), (0.132, 0.24), (0.132, 0.25), (0.11, 0.25), (0.11, 0.24), (0, 0.24)], (x + (q * 0.16 if k == 3 else 0), -0.62, z), (zinc, paint[3], paint[2], paint[1])[k], 32)
    prop("ph-watering-can-metal-01", (-1.45, -1.15, 0), 60, 0.42)
    prop("ph-plastic-broom", (3.42, -0.3, 0), 0, 1.5)
    with placed((3.95, -0.55, 0)):
        for q in (-1, 1):
            for e, lean in ((-1, 0.2), (1, -0.2)):
                box((q * 0.24, e * 0.2, 0.95), (0.05, 0.03, 1.95), mustard, 0.006, (lean * -1, q * 0.05, 0))
        for k in range(6):
            box((0, -0.36 + k * 0.066, 0.25 + k * 0.32), (0.5 - k * 0.02, 0.12, 0.03), steel, 0.006)
        box((0, 0, 1.93), (0.42, 0.24, 0.04), paint[0], 0.01)
    person("meterreader", "stand-use", (1.47, -1.2), 20)
    person("caretaker", "stand-use", (-3.0, -1.7), 165)
    person("freeloader", "idle", (4.9, -1.5), 60)

    walls = [brickwork("#b98a68", "#a87a5a"), mat("render", "#e4d6bd", 0.9)]
    cream = mat("blind cream", "#f0e6d2", 0.8)
    neighbours(0.4, walls, [(mat("sea", "#3f7f80", 0.8), cream), (clay, cream)], None, 4, 5.4, 7.4, -side - 0.3 - 10.8, 2)
    neighbours(0.4, walls[::-1], [(clay, cream), (mat("sea", "#3f7f80", 0.8), cream)], None, 11, 5.4, 7.4, side + 0.3, 2)
    next_door(-side - 3.0, 0.4, (("ph-wooden-display-shelves-01", 1.5, 1.5), ("kit-luxe-plant-bird-of-paradise", 0.1, 1.5)))
    next_door(side + 3.0, 0.4, (("ph-modern-arm-chair-01", -1.4, 0.95), ("ph-ceramic-vase-01", 0.1, 0.7)))
    day(0.8, 4.4, (-0.8, -1.0, 1.1), warm="#ffecc8")
