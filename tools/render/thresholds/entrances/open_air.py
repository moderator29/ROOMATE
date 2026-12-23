"""Streets, squares, greens and closes: open air has a gateway, never a door."""

from entrance import *


def market_row():
    """The mouth of the street: its iron arch, a folding market gate, the shops and their blinds going away behind."""
    look(13.0, -1.55)
    opening(2.9, 2.55)
    iron = mat("iron", "#1d3f36", 0.38, 0.3, coat=0.4)
    gold = mat("gold", "#e2ad45", 0.3, 0.9)
    stone = mat("stone", "#cfc6b8", 0.85, noise=30, bump=0.2)
    slab = mat("slab", "#cbc5ba", tex="microcement", tile=2.4, bump=0.2)
    cream = mat("cream", "#f3e8d2", 0.8)
    red, sage, navy = mat("red", "#b4453a", 0.8), mat("sage", "#4f8570", 0.8), mat("navy", "#2f4a74", 0.8)
    walls = [
        brickwork("#a9553f", "#96482f"),
        brickwork("#cfb48c", "#bea077"),
        brickwork("#8a5a48", "#7a4b3b"),
        brickwork("#b9683f", "#a65a35"),
    ]
    blinds = [(cream, red), (cream, sage), (cream, navy)]
    flags(-9, 9, -4.0, 46, slab, stone)
    kerb(-4.0, stone, mat("road", "#45494f", 0.75, noise=160, bump=0.4))

    # the two corner houses, and the row itself between them
    for q in (-1, 1):
        with placed((q * 2.47, 0, 0)):
            own = 0 if q < 0 else 1
            houses(0.0, [walls[own]], [blinds[own]], None, 5 + q, 5.6, 9.0, 0 if q > 0 else -5.6, 1)
        with placed((q * 2.45, 0.35, 0), -90 * q):
            houses(0.0, walls[1:] + walls[:1], blinds[1:] + blinds[:1], None, 11 + q, 5.4, 10.0, -43.2 if q > 0 else 0, 8, blind=(2.8, 1.15, 0.6))
    houses(44.0, walls, blinds, None, 21, 5.4, 9.0, -8.1, 3)
    for x, y, wide, tall in ((-13, 150, 13, 74), (11, 170, 13, 96), (-3, 230, 14, 92), (24, 150, 15, 60)):
        tower(x, y, wide, tall)

    # the arch: two posts, a beam, and the name riding on it
    for q in (-1, 1):
        x = q * 1.56
        post = [(0.17, 0), (0.17, 0.3), (0.12, 0.36), (0.085, 0.5), (0.075, 2.5), (0.12, 2.6), (0.12, 2.7), (0, 2.72)]
        lathe(post, (x, 0, 0), iron)
        lathe([(0.0, 0.2), (0.07, 0.13), (0.09, 0.07), (0.05, 0), (0, 0)], (x, 0, 3.58), gold)
        lathe([(0.055, 2.7), (0.055, 3.58)], (x, 0, 0), iron)
    box((0, 0, 2.6), (3.0, 0.1, 0.09), iron, 0.01)
    curve = [(x / 10, 0, 3.42 + 0.62 * math.cos(x / 15.6 * math.pi / 2)) for x in range(-15, 16)]
    rod(curve, 0.04, iron)
    rod([(x, y, z + 0.13) for x, y, z in curve], 0.022, gold)
    box((0, -0.01, 3.13), (2.96, 0.05, 0.72), iron, 0.02)
    for z in (2.8, 3.46):
        box((0, -0.04, z), (2.84, 0.012, 0.022), gold, 0.003)
    lettering("MARKET ROW", (0, -0.05, 3.13), 2.66, gold, font="slab", depth=0.025)
    for x in range(-13, 14, 2):
        top = 3.42 + 0.62 * math.cos(x / 15.6 * math.pi / 2)
        rod([(x / 10, 0, 3.46), (x / 10, 0, top)], 0.012, iron)
    lattice_leaves(iron, gold, 0.24, tall=1.12)

    # what the Row sells, where it sells it
    prop("kit-market-bread-stall", (-1.3, 5.6, 0), 90)
    prop("kit-market-crates-produce", (1.4, 3.4, 0), -90)
    prop("kit-market-flower-buckets", (-1.35, 2.6, 0), 60)
    prop("kit-market-cheese-wheels", (1.5, 8.4, 0), -90)
    prop("kit-luxe-clothes-rail", (-3.5, 0.6, 0.6), 0, 1.5)
    prop("ph-mid-century-lounge-chair", (-5.2, 0.7, 0.6), 30, 0.9)
    prop("rm-floor-lamp-linen", (-6.2, 0.6, 0.6), 0, 1.6)
    prop("ph-wooden-display-shelves-01", (3.6, 0.8, 0.6), 0, 1.7)
    prop("kit-living-plant-monstera", (5.2, 0.6, 0.6), 0, 1.1)
    prop("ph-pachira-aquatica-01", (6.2, 0.7, 0.6), 0, 1.5)
    prop("kit-street-post-box", (2.75, -0.9, 0), 0)
    for y in (4, 9.5, 15, 20.5):
        for q in (-1, 1):
            box((q * 2.2, y, 3.02), (0.5, 0.03, 0.03), iron, 0.004)
            lathe([(0, 0), (0.09, 0.03), (0.14, 0.3), (0, 0.32)], (q * 1.96, y, 2.66), lit("#ffd9a0", 5))
            lathe([(0.17, 0), (0.05, 0.1), (0, 0.13)], (q * 1.96, y, 2.97), iron)
        bulbs([(-2.4, y, 4.3), (2.4, y, 4.3)], 0.45)
    person("gymbro", "wave", (0.78, 2.2), -12)
    person("shopkeeper", "idle", (-0.75, 4.0), 35)
    person("influencer", "walk", (0.12, 7.5), 5)
    person("student", "walk", (-0.55, 11.5), 170)
    person("billpayer", "walk", (0.75, 16.0), 0)
    glow((0, 1.2, 5.5), (0, 6, 0), 2.6, 420, "#fff1dc")
    sun((-0.2, -1.0, 0.62), 4.2, "#ffdcae", 1.0)
    heaven("#4a86d0", "#f3dcc4", 0.85, 0.02, 0.5, "#fff3e6")


def outdoors():
    """A garden gate in a low wall, a path and trees behind it. Nobody's name on it: open ground borrows it."""
    look(9.0, -1.15, 9.0, 1.45)
    opening(1.5, 1.35, 2, "swing")
    white = mat("white", "#f2efe6", 0.45, coat=0.2)
    brass = mat("brass", "#d9a441", 0.25, 1)
    grass = mat("grass", "#7fa35c", 0.9, noise=40, bump=0.6)
    crown = mat("crown", "#74a05a", 0.55)
    slab, joint = mat("slab", "#cfc8bb", tex="microcement", tile=2.4, bump=0.2), mat("joint", "#8f8d88", 0.9)
    box_leaf = mat("box leaf", "#5f9150", 0.55)
    tones = [mat(f"brick{k}", c, 0.85, noise=120, bump=0.25) for k, c in enumerate(("#b0705a", "#a2624c", "#bd8069"))]
    mortar = mat("mortar", "#cbbfae", 0.95)
    flags(-9, 9, -3.4, 0, slab, joint)
    kerb(-3.4, mat("kerb", "#dcdad4", 0.7), mat("road", "#44474c", 0.75, noise=160, bump=0.4))
    box((0, 30, -0.06), (90, 60, 0.1), grass, 0)
    flags(-0.7, 0.7, 0, 16, slab, joint, 0.7, 0.6)
    for q in (-1, 1):
        x = q * 0.99
        bricks(x - 0.23, x + 0.23, 0, 1.55, -0.1, tones, mortar, seed=3 + q)
        box((x, 0.12, 0.775), (0.45, 0.4, 1.55), mortar, 0)
        box((x, 0.08, 1.59), (0.6, 0.6, 0.09), white, 0.02)
        a, b = sorted((q * 1.22, q * 7))
        bricks(a, b, 0, 0.72, 0.0, tones, mortar, seed=7 + q)
        box(((a + b) / 2, 0.1, 0.76), (b - a, 0.34, 0.08), white, 0.02)
        leaves((q * 4.2, 0.55, 0.1), (5.9, 0.75, 1.3), box_leaf, seed=12 + q)
        for k in range(6):
            leaves((q * 1.15, 1.8 + k * 1.7, 0), (0.62, 0.62, 0.62), box_leaf, None, 0.045, 20 + k)
        lamp_post(q * 1.55, 5.2, 2.5, mat("post", "#2b3230", 0.4, coat=0.3))
    # palings in a frame, dipping to the middle
    width, height, *_ = view.door
    for k, q in ((0, -1), (1, 1)):
        c, w = q * width / 4, width / 2 - 0.012
        for z in (0.25, 0.92):
            box((c, 0.02, z), (w, 0.035, 0.09), white, 0.008)
        for n in range(6):
            at = c - w / 2 + 0.05 + n * (w - 0.1) / 5
            tall = 1.04 + 0.3 * (abs(at) / (width / 2)) ** 1.6
            box((at, -0.02, tall / 2 + 0.03), (0.085, 0.03, tall - 0.06), white, 0.008)
            lathe([(0, 0.075), (0.02, 0.06), (0.043, 0)], (at, -0.02, tall - 0.01), white, 4, (0, 0, math.pi / 4))
    box((0.09, -0.05, 0.92), (0.12, 0.03, 0.035), brass, 0.008)
    for x, y, tall, seed in ((-2.6, 7, 5.6, 1), (2.9, 9, 6.4, 2), (-4.8, 13, 7.5, 3), (4.9, 15, 7.6, 4), (-1.7, 19, 7.2, 5), (1.9, 22, 7.8, 6)):
        tree(x, y, tall, crown, seed)
    prop("kit-street-bench-iron", (1.9, 7.5, 0), -60)
    person("student", "walk", (0.25, 6.4), 170)
    sun((-0.7, -0.8, 0.55), 3.4, "#ffdfb4", 1.0)
    heaven("#4a86d0", "#f6dfc6", 0.85, 0.02, 0.45, "#fff3e6")


def the_mend():
    """The clinic on its corner: white walls, a rounded teal porch, one broad pane that slides."""
    look(14.0, -1.75)
    opening(2.1, 2.5, 1, "slide")
    white = mat("white", "#f3f2ec", 0.7, noise=40, bump=0.05)
    teal = mat("teal", "#1b8a7e", 0.35, coat=0.5)
    pale = mat("pale", "#d8ece6", 0.6)
    steel = mat("steel", "#cdd3d5", 0.25, 1)
    slab, joint = mat("slab", "#d3d0c9", tex="microcement", tile=2.4, bump=0.15), mat("joint", "#8f8d88", 0.9)
    tile = mat("tile", "#e9ebe4", 0.25, coat=0.4)
    leaf = mat("hedge", "#5f9a55", 0.55)
    panes = mat("panes", "#7fa0b8", 0.08, coat=1)
    glass = pane(shine=0.1)
    light = lit("#ffffff", 2.4)
    flags(-10, 10, -3.8, 0, slab, joint)
    kerb(-3.8, mat("kerb", "#e4e2dc", 0.7), mat("road", "#45494f", 0.75, noise=160, bump=0.4))
    flags(-10, 10, 0, 8, tile, joint, 0.6, 0.6)

    # two storeys of white, long windows let into them
    for q in (-1, 1):
        a, b = sorted((q * 1.95, q * 10))
        middle, wide = (a + b) / 2, b - a
        box((middle, 0.15, 0.45), (wide, 0.3, 0.9), white, 0)
        box((middle, 0.15, 3.25), (wide, 0.3, 1.3), white, 0)
        uprights = [q * x for x in (2.64, 3.95, 5.25, 6.56)]
        glazing(*sorted((q * 2.6, q * 6.6)), 0.9, 2.6, uprights, (0.94, 2.56), steel, glass, 0.06, 0.16, 0.1)
        for x0, x1 in ((1.95, 2.6), (6.6, 10)):
            box((q * (x0 + x1) / 2, 0.15, 1.75), (x1 - x0, 0.3, 1.7), white, 0)
        box((q * 4.6, -0.03, 0.82), (4.2, 0.12, 0.05), teal, 0.01)
        box((q * 4.6, -0.5, 0.2), (3.6, 0.5, 0.4), white, 0.05)
        leaves((q * 4.6, -0.5, 0.36), (3.4, 0.42, 0.42), leaf, seed=4 + q)
    box((0, 0.15, 3.35), (3.9, 0.3, 1.1), white, 0)
    box((0, 0.15, 4.0), (20, 0.36, 0.14), teal, 0.02)
    for x in (-5.6, -2.8, 0, 2.8, 5.6):
        box((x, 0.2, 5.0), (1.9, 0.1, 1.25), steel, 0.01)
        box((x, 0.14, 5.0), (1.78, 0.02, 1.13), panes, 0)
        box((x, 0.12, 5.0), (0.05, 0.04, 1.13), steel, 0)
        for q in (-1, 1):
            box((x + q * 1.175, 0.15, 5.0), (0.45, 0.3, 1.9), white, 0)
        box((x, 0.15, 4.2), (1.9, 0.3, 0.36), white, 0)
        box((x, 0.15, 5.8), (1.9, 0.3, 0.36), white, 0)
    box((0, 0.1, 6.02), (20, 0.5, 0.14), white, 0.03)

    # the porch: one rounded shell of teal, the name along its brow
    for q in (-1, 1):
        box((q * 1.62, -0.55, 1.5), (0.34, 1.3, 3.0), teal, 0.15)
        box((q * 1.26, 0.1, 1.25), (0.42, 0.3, 2.5), white, 0.01)
    box((0, -0.62, 3.2), (3.58, 1.44, 0.96), teal, 0.3)
    box((0, 0.1, 2.72), (2.9, 0.3, 0.4), white, 0.01)
    for x in (-0.9, 0, 0.9):
        downlight(x, -0.62, 2.72, 16, "#fff2dc", 0.08)
    lettering("The Mend", (0.36, -1.36, 3.2), 2.05, light, font="baloo", depth=0.02)
    cutout(heart(0.6), (-1.16, -1.36, 3.22), 0.04, light)
    red = mat("cross", "#e2574c", 0.5, emit=("#e2574c", 0.8))
    for wide, tall in ((0.26, 0.085), (0.085, 0.26)):
        box((-1.16, -1.395, 3.24), (wide, 0.02, tall), red, 0.006)
    surround(steel, 0.06, 0.2)
    glass_leaves(steel, glass, None, 0.05, 0.12)
    box((0, 0.0, 1.45), (1.96, 0.004, 0.1), mat("band", "#ffffff", 0.6, emit=("#ffffff", 0.2)), 0)
    box((0, -0.6, 0.004), (2.1, 0.9, 0.014), mat("mat", "#39504e", 0.95, noise=300, bump=0.6), 0.003)

    # the waiting room as it is inside
    box((0, 6.2, 1.6), (20, 0.1, 3.4), mat("wall", "#f1ebd8", 0.8), 0)
    for z in (1.18, 1.34):
        box((0, 6.13, z), (20, 0.02, 0.07), teal, 0)
    box((0, 3.4, 3.05), (20, 5.8, 0.1), white, 0)
    box((0.15, 4.4, 0.52), (3.0, 0.8, 1.04), teal, 0.06)
    box((0.15, 4.36, 1.07), (3.1, 0.92, 0.06), pale, 0.02)
    prop("kit-bedroom-desk-monitor", (1.05, 4.35, 1.1), 180, 0.42)
    prop("kit-bedroom-plant-bedroom", (-1.0, 4.35, 1.1), 0, 0.5)
    prop("kit-living-wall-clock", (0.1, 6.1, 2.0), 0, 0.5)
    person("nurse", "idle", (0.2, 5.0, 0.62), 0)
    person("musician", "idle", (-0.55, 2.4), 160)
    seat = mat("seat", "#4d78b0", 0.5)
    for q in (-1, 1):
        for n in range(4):
            x = q * (2.9 + n * 0.78)
            box((x, 3.0, 0.42), (0.66, 0.6, 0.12), seat, 0.05)
            box((x, 3.32, 0.8), (0.66, 0.12, 0.66), seat, 0.05)
        box((q * 4.07, 3.0, 0.3), (2.9, 0.08, 0.06), steel, 0.01)
        for x in (2.9, 5.2):
            box((q * x, 3.0, 0.15), (0.06, 0.5, 0.3), steel, 0.01)
        prop("kit-living-plant-monstera", (q * 6.1, 3.0, 0), 0, 1.3)
        tree(q * 6.0, -1.7, 4.8, leaf, 5 + q)
    panel = mat("panel", "#ffffff", emit=("#fff6e6", 5))
    for x in (-5.5, -3.2, -1.0, 1.0, 3.2, 5.5):
        box((x, 3.4, 2.98), (1.2, 0.5, 0.04), panel, 0.005)
        glow((x, 3.4, 2.94), (x, 3.4, 0), 1.1, 95, "#fff3e0", 0.5)
    sheen(((-4, 1.2), (-1.5, 0.4), (2.6, 1.0), (7, 1.6)), power=0.5)
    day(0.85, 3.6, (-0.55, -1.0, 0.95))


def glasswharf_plaza():
    """A portal between two buildings with a glass bridge over it, and the lit plaza through its panels."""
    look(15.0, -1.8)
    opening(3.3, 2.7)
    stone = mat("stone", "#dccfba", tex="travertine", tile=2.4, bump=0.12)
    bronze = mat("bronze", "#4b3526", 0.35, 0.85)
    steel = mat("steel", "#d5dadd", 0.2, 1)
    slab, joint = mat("slab", "#d9d3c7", tex="microcement", tile=2.8, bump=0.12), mat("joint", "#9c958a", 0.9)
    warm = mat("within", "#ecd3ac", 0.9, emit=("#ffd9a2", 0.7))
    panes = mat("panes", "#4d6a88", 0.08, coat=1)
    glass, clear = pane(shine=0.16), pane(shine=0.07)
    leaf = mat("tree", "#6d9a56", 0.55)
    flags(-11, 11, -8, 34, slab, joint, 1.2, 1.2)

    # the two buildings, stone above and glass at the foot
    for q in (-1, 1):
        a, b = sorted((q * 2.2, q * 11))
        middle, wide = (a + b) / 2, b - a
        box((q * 2.0, 1.4, 4.6), (0.4, 3.2, 9.2), stone, 0.02)
        box((middle, 1.6, 6.6), (wide, 3.0, 5.2), stone, 0)
        glazing(a, b, 0.0, 3.6, [q * x for x in (2.25, 3.9, 5.6, 7.3, 9.0)], (0.06, 3.0, 3.56), bronze, glass, 0.08, 0.2)
        box((middle, 0.0, 3.8), (wide, 0.5, 0.42), bronze, 0.02)
        box((middle, 3.4, 1.8), (wide, 0.1, 3.6), warm, 0)
        for x in (3.1, 4.75, 6.45):
            glow((q * x, 1.6, 3.4), (q * x, 1.7, 0), 0.8, 45, "#ffd6a0")
        for x in (3.3, 5.0, 6.7):
            for z in (5.5, 7.6):
                box((q * x, 0.08, z), (1.0, 0.1, 1.5), bronze, 0.01)
                box((q * x, 0.02, z), (0.88, 0.02, 1.38), warm if (x + z) % 2 > 1 else panes, 0)
        box((q * 2.75, -0.75, 0.3), (0.9, 0.6, 0.6), stone, 0.03)
        leaves((q * 2.75, -0.75, 0.56), (0.8, 0.5, 0.5), leaf, seed=8 + q)
    for thing, x, tall in (
        ("ph-mid-century-lounge-chair", -4.7, 1.0),
        ("rm-floor-lamp-linen", -3.4, 1.8),
        ("ph-pachira-aquatica-01", -5.9, 1.9),
        ("kit-luxe-glazed-cabinet", -7.0, 2.1),
        ("kit-luxe-clothes-rail", 3.3, 1.7),
        ("kit-luxe-bag-shelf", 4.9, 2.1),
        ("kit-bedroom-mirror-full", 6.2, 1.8),
        ("kit-luxe-palm-potted", 7.2, 2.0),
    ):
        prop(thing, (x, 1.7, 0), 0, tall)

    # the bridge, and the name on its edge
    box((0, 1.2, 3.5), (3.7, 2.2, 0.8), bronze, 0.03)
    box((0, 1.2, 6.35), (3.7, 2.2, 0.3), bronze, 0.03)
    glazing(-1.85, 1.85, 3.9, 6.2, (-1.2, 0, 1.2), (3.95, 6.15), steel, clear, 0.05, 0.08, 0.14)
    glow((0, 1.4, 6.1), (0, 1.4, 3.9), 1.6, 70, "#ffe2b8", 1.0)
    person("bosslady", "walk", (-0.7, 1.0, 3.9), 90)
    person("banker", "walk", (0.8, 1.2, 3.9), -90)
    face = lit("#fff4df", 3.0)
    lettering("GLASSWHARF", (0, 0.04, 3.64), 3.4, face, font="round", depth=0.02)
    lettering("PLAZA", (0, 0.04, 3.27), 0.95, face, font="round", depth=0.015)

    # tall panels that part
    surround(steel, 0.05, 0.16)
    glass_leaves(steel, clear, steel, 0.035, 0.07)

    # the plaza: two floors of shops round a tree and a terrace
    back = 24.0
    for level, base in ((0, 0.0), (1, 4.2)):
        for k in range(8):
            x = -15.75 + k * 4.5
            tone = ("#f0d9b5", "#cfe3da", "#f2cdb8", "#d6dcec")[(k + level) % 4]
            box((x, back + 1.4, base + 1.7), (4.5, 0.1, 3.4), mat("shop", tone, 0.9, emit=("#ffd9a8", 0.55)), 0)
            box((x - 2.25, back, base + 1.7), (0.3, 0.4, 3.4), bronze, 0.02)
            box((x, back, base + 3.2), (4.5, 0.3, 0.7), bronze if (k + level) % 2 else stone, 0.02)
            sheet(x - 2.1, x + 2.1, base + 0.05, base + 2.9, back, glass)
        box((0, back - 0.8, base + 3.9), (36, 2.4, 0.5), stone, 0.03)
    sheet(-18, 18, 4.2, 5.2, back - 1.9, clear)
    box((0, back - 1.9, 5.22), (36, 0.06, 0.05), steel, 0.01)
    for thing, x in (
        ("kit-luxe-clothes-rail", -4.0),
        ("rm-armchair-boucle", 0.6),
        ("ph-wooden-display-shelves-01", 3.6),
        ("kit-living-plant-monstera", -1.0),
    ):
        prop(thing, (x, back + 0.8, 0), 0, 1.6)
    pastel = [mat("house", c, 0.85) for c in ("#d99aa0", "#e3cba4", "#c98a62")]
    houses(back + 4, pastel, [(stone, bronze)], None, 4, 5.4, 15.0, -16.2, 6)
    prop("kit-square-benches-ring", (0.0, 13.0, 0), 0)
    tree(0.0, 13.0, 5.2, leaf, 3)
    prop("kit-square-cafe-terrace-square", (-3.0, 8.0, 0), 20)
    for y in (6.0, 11.0, 17.0):
        bulbs([(-6, y, 4.9), (0, y + 1.5, 4.5), (6, y, 4.9)], 0.5, 0.45)
    person("influencer", "walk", (0.75, 3.4), 10)
    person("techbro", "idle", (-0.8, 4.6), 25)
    person("rider", "walk", (0.2, 9.0), 180)
    glow((0, 9, 9), (0, 12, 0), 8, 900, "#ffd9b0")
    for x in (-1.1, 0, 1.1):
        downlight(x, 0.6, 3.1, 14, "#ffe0b8", 0.06)
    for q in (-1, 1):
        for x in (2.9, 4.6, 6.4):
            glow((q * x, -0.5, 4.1), (q * x, 0.0, 6.5), 0.5, 32, "#ffe3bf")
    sun((-0.8, -0.7, 0.35), 1.6, "#ffd2a0", 2.0)
    heaven("#4a6bb8", "#f8d6bd", 0.95, 0.0, 0.5, "#f3b9ae")
