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
    # its own mark, as it hangs over the desk: a coral heart on a cream tile
    box((-1.16, -1.36, 3.22), (0.66, 0.06, 0.66), mat("tile", "#fbf3e2", 0.5, emit=("#fbf3e2", 0.9)), 0.13)
    cutout(heart(0.44), (-1.16, -1.4, 3.215), 0.02, mat("heart", "#e0533f", 0.4, emit=("#e0533f", 0.7)))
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
    person("nurse", "idle", (0.5, 2.7), -12)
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
    """A way through under a glass bridge, and the plaza by daylight: water, trees, the pink kiosk, the shops beyond."""
    look(15.0, -1.8)
    opening(3.4, 1.15)
    stone = mat("stone", "#dfd3bf", 0.75, noise=18, bump=0.12)
    band = mat("band", "#f6f3ec", 0.6)
    steel = mat("steel", "#c9d1d6", 0.2, 1)
    dark = mat("dark steel", "#2f3a42", 0.3, 0.8)
    slab, joint = mat("slab", "#d8cdba", 0.7, noise=24, bump=0.1), mat("joint", "#8f8575", 0.9)
    panes = mat("panes", "#7597b4", 0.06, coat=1)
    lamplit = mat("within", "#f7ecd9", 0.9, emit=("#ffe9c9", 0.5))
    pink, blush = mat("pink", "#cf4f74", 0.45, coat=0.3), mat("blush", "#f7d9dc", 0.7)
    leaf = mat("tree", "#74a655", 0.55)
    glass, clear = pane(shine=0.18), pane(tint="#eaf6f6", shine=0.08)
    flags(-11, 11, -8, 40, slab, joint, 1.2, 1.2)

    # two buildings of pale stone and long glass
    for q in (-1, 1):
        a, b = sorted((q * 2.25, q * 11))
        middle, wide = (a + b) / 2, b - a
        box((q * 2.1, 1.5, 4.6), (0.3, 3.4, 9.2), stone, 0.02)
        glazing(a, b, 0.0, 3.4, [q * x for x in (2.3, 4.0, 5.7, 7.4, 9.1)], (0.05, 3.36), steel, glass, 0.06, 0.16)
        box((middle, 3.3, 1.7), (wide, 0.1, 3.4), lamplit, 0)
        box((middle, 1.7, -0.02), (wide, 3.4, 0.08), slab, 0)
        for base in (3.4, 5.5, 7.6):
            box((middle, 1.5, base + 0.32), (wide, 3.2, 0.64), stone, 0.02)
            box((middle, 0.12, base + 1.4), (wide, 0.04, 1.6), panes, 0)
            for k in range(12):
                box((q * (2.3 + k * 0.75), 0.02, base + 1.4), (0.07, 0.24, 1.6), steel, 0.01)
        for x in (3.2, 4.9, 6.6):
            glow((q * x, 1.6, 3.3), (q * x, 1.7, 0), 0.8, 50, "#ffe6c4")
        box((q * 3.1, -0.9, 0.28), (1.3, 0.7, 0.56), stone, 0.04)
        leaves((q * 3.1, -0.9, 0.52), (1.16, 0.58, 0.5), leaf, seed=8 + q)
    for thing, x, tall in (
        ("ph-mid-century-lounge-chair", -4.8, 1.0),
        ("rm-floor-lamp-linen", -3.4, 1.8),
        ("ph-pachira-aquatica-01", -6.4, 1.9),
        ("kit-luxe-clothes-rail", 3.3, 1.7),
        ("kit-luxe-bag-shelf", 4.9, 2.1),
        ("kit-bedroom-mirror-full", 6.5, 1.8),
    ):
        prop(thing, (x, 1.7, 0), 0, tall)

    # the bridge, and the name along its edge
    box((0, 1.4, 3.72), (4.0, 2.4, 1.0), band, 0.03)
    box((0, 1.4, 6.5), (4.0, 2.4, 0.22), band, 0.03)
    glazing(-1.96, 1.96, 4.22, 6.4, (-1.3, 0, 1.3), (4.27, 6.36), steel, clear, 0.045, 0.08, 0.24)
    for x, tall, who in ((-0.75, 1.0, "bosslady"), (0.85, 1.3, "banker")):
        person(who, "walk", (x, tall, 4.22), 90 if x < 0 else -90)
    for words, wide, z in (("GLASSWHARF", 3.66, 3.92), ("PLAZA", 1.3, 3.42)):
        name = lettering(words, (0, 0.15, z), wide, dark, font="thin", depth=0.03)
        name.data.offset = 0.024

    # two low panes that slide aside
    for q in (-1, 1):
        box((q * 1.8, 0, 0.6), (0.12, 0.5, 1.2), steel, 0.03)
        c = q * 0.85
        box((c, 0, 0.6), (1.68, 0.02, 1.06), clear, 0.01)
        box((c, 0, 1.11), (1.69, 0.035, 0.03), steel, 0.01)

    # the plaza: jets of water in their basin, the kiosk, benches under trees
    box((-0.55, 7.2, 0.0), (3.6, 4.4, 0.03), mat("basin", "#4c5a63", 0.12, coat=1), 0.01)
    jet = pane(tint="#ffffff", shine=0.45, rough=0.25)
    foam = mat("foam", "#ffffff", 0.4, emit=("#ffffff", 0.25))
    pick = random.Random(3)
    for k in range(5):
        for n in range(4):
            x, y, tall = -1.95 + k * 0.7, 5.6 + n * 1.1, pick.uniform(0.75, 1.3)
            lathe([(0.035, 0), (0.045, tall * 0.6), (0.075, tall * 0.92), (0, tall)], (x, y, 0), jet, 12)
            lathe([(0.02, tall * 0.5), (0.05, tall * 0.9), (0, tall * 1.02)], (x, y, 0), foam, 10)
            lathe([(0.16, 0.02), (0, 0.05)], (x, y, 0), foam, 16)
    with placed((2.5, 13.0, 0), -14):
        box((0, 0, 0.55), (1.9, 1.5, 1.1), pink, 0.05)
        for q in (-1, 1):
            box((q * 0.88, 0, 1.6), (0.12, 1.4, 1.1), pink, 0.02)
        box((0, 0.66, 1.6), (1.8, 0.1, 1.1), blush, 0.01)
        box((0, -0.8, 1.12), (2.0, 0.4, 0.06), blush, 0.02)
        box((0, 0, 2.45), (2.0, 1.6, 0.6), pink, 0.05)
        awning(0, 1.9, 2.2, -0.78, pink, blush, 0.7, 0.28)
        glow((0, 0, 2.1), (0, 0, 1), 0.8, 22, "#ffe2bc")
        prop("kit-kitchen-coffee-machine", (0.42, 0.1, 1.12), 0, 0.42)
        prop("kit-kitchen-dish-rack", (-0.35, 0.1, 1.12), 0, 0.22)
        person("server", "idle", (0.0, 0.34, 0.42), 0)
    for x, y, tall, seed in ((-3.3, 11.5, 4.8, 1), (5.2, 17, 5.4, 2), (-4.6, 18, 5.8, 3), (0.2, 20.5, 5.2, 4)):
        box((x, y, 0.2), (1.3, 1.3, 0.4), stone, 0.04)
        tree(x, y, tall, leaf, seed)
    prop("kit-street-bench-iron", (-1.9, 11.8, 0), 25)

    # the shops across it, and the town over their roofs
    back = 27.0
    for level, base in ((0, 0.0), (1, 4.2)):
        for k in range(10):
            x = -20.25 + k * 4.5
            tone = ("#f3e2c6", "#d5e6dd", "#f2d3c2", "#dbe0ec")[(k + level) % 4]
            front = ("#5f8f8c", "#e08a5a", "#4c5f73", "#d8cdbb")[(k * 3 + level) % 4]
            box((x, back + 2.2, base + 1.7), (4.5, 0.1, 3.4), mat("shop", tone, 0.9, emit=("#ffe6c4", 0.45)), 0)
            box((x, back, base + 3.15), (4.5, 0.3, 0.8), mat("fascia", front, 0.6), 0.02)
            box((x - 2.25, back, base + 1.7), (0.24, 0.4, 3.4), stone, 0.02)
            box((x, back, base + 1.5), (0.06, 0.1, 2.6), steel, 0)
            sheet(x - 2.1, x + 2.1, base + 0.05, base + 2.8, back, glass)
        box((0, back - 0.9, base + 3.9), (46, 2.6, 0.5), stone, 0.03)
    sheet(-22, 22, 4.2, 5.2, back - 2.1, clear)
    box((0, back - 2.1, 5.22), (44, 0.06, 0.05), steel, 0.01)
    goods = ("kit-luxe-clothes-rail", "ph-wooden-display-shelves-01", "rm-armchair-boucle", "kit-luxe-bag-shelf")
    for k, thing in enumerate(goods):
        prop(thing, (-3.4 + k * 2.3, back + 1.2, 0), 0, 1.6)
    for x, y, wide, tall, wall in (
        (-15, 60, 12, 26, "#c9ced3"),
        (0, 70, 14, 19, "#dcd6ca"),
        (15, 62, 12, 30, "#bfc9d2"),
        (6, 110, 13, 46, "#cfd8e0"),
    ):
        tower(x, y, wide, tall, wall)
    person("influencer", "walk", (1.5, 6.2), 170)
    person("techbro", "idle", (1.55, 11.2), 170)
    person("student", "walk", (0.1, 11.0), 100)
    person("rider", "walk", (-0.4, 19), 0)
    sheen(((-6, 1.4), (-3, 0.6), (4, 1.2), (8, 1.8)), power=0.5)
    day(0.8, 3.3, (-0.8, -0.7, 0.9))


def fairlight_square():
    """A white stone arch strung with lamps at the golden hour, the fountain and the bandstand behind."""
    look(14.0, -1.7)
    opening(2.6, 1.15, 2, "swing")
    stone = mat("stone", "#f0e8d8", 0.7, noise=22, bump=0.18)
    shade = mat("shade", "#cfc4b0", 0.8, noise=22, bump=0.18)
    iron = mat("iron", "#2a3733", 0.4, 0.3, coat=0.3)
    gold = mat("gold", "#d8a23e", 0.3, 0.9)
    slab, joint = mat("slab", "#dccfb8", 0.7, noise=24, bump=0.12), mat("joint", "#a2947d", 0.9)
    grass = mat("grass", "#86aa58", 0.9, noise=40, bump=0.6)
    leaf = mat("crown", "#7da652", 0.55)
    red, cream = mat("red", "#b9503c", 0.6), mat("cream", "#f4ead6", 0.7)
    flags(-10, 10, -4.6, 0, slab, joint, 0.9, 0.9)
    kerb(-4.6, stone, mat("road", "#4a4c50", 0.75, noise=160, bump=0.4))
    box((0, 24, -0.07), (70, 48, 0.1), grass, 0)
    flags(-1.6, 1.6, 0, 8, slab, joint, 0.9, 0.9)
    lathe([(0, 0.0), (5.2, 0.0), (5.2, -0.05)], (0, 9.6, 0.004), slab, 64)

    # the arch: one wall with a round head cut out of it, piers, a cornice
    outer = [(-2.0, 0), (2.0, 0), (2.0, 4.95), (-2.0, 4.95)]
    cutout(outer, (0, 0.3, 0), 0.6, stone, holes=(archway(1.34, 2.3, -0.01),))
    for q in (-1, 1):
        box((q * 1.7, 0.0, 1.15), (0.5, 0.12, 2.3), stone, 0.03)
        box((q * 1.7, 0.02, 0.2), (0.66, 0.22, 0.4), shade, 0.03)
        box((q * 1.7, 0.0, 2.32), (0.64, 0.2, 0.14), shade, 0.03)
    ring = [(1.42 * math.cos(math.pi * k / 40), -0.03, 2.3 + 1.42 * math.sin(math.pi * k / 40)) for k in range(41)]
    rod(ring, 0.055, shade)
    for z, wide, tall in ((3.87, 4.1, 0.1), (4.95, 4.4, 0.16), (5.08, 4.2, 0.12)):
        box((0, 0.22, z), (wide, 0.86, tall), shade if tall > 0.11 else stone, 0.03)
    for q in (-1, 1):
        lathe([(0, 0.62), (0.05, 0.56), (0.17, 0.4), (0.2, 0.28), (0.12, 0.12), (0.16, 0.06), (0.16, 0), (0, 0)], (q * 1.8, 0.25, 5.14), stone)
    ink = mat("cut", "#6b5a40", 0.8)
    lettering("FAIRLIGHT", (0, -0.005, 4.64), 3.2, ink, font="smallcaps", depth=0.008)
    lettering("SQUARE", (0, -0.005, 4.2), 1.35, ink, font="smallcaps", depth=0.008)
    warm = mat("bulb", "#ffffff", emit=("#ffd18a", 16))
    for k in range(1, 24):
        a = math.pi * k / 24
        lathe([(0, 0.03), (0.032, 0), (0, -0.03)], (1.55 * math.cos(a), -0.07, 2.3 + 1.55 * math.sin(a)), warm, 12)
    iron_leaves(iron, gold, 0.13, (0.1, 0.8))
    for q in (-1, 1):
        for k in range(26):
            x = q * (2.15 + k * 0.24)
            lathe([(0.013, 0.3), (0.013, 1.25), (0.03, 1.3), (0, 1.42)], (x, 0.3, 0), iron, 8)
        for z in (0.4, 1.15):
            box((q * 5.2, 0.3, z), (6.2, 0.03, 0.04), iron, 0.004)
        box((q * 5.2, 0.3, 0.14), (6.4, 0.3, 0.28), stone, 0.03)
        leaves((q * 5.2, 0.95, 0), (6.2, 0.7, 0.95), leaf, seed=14 + q)
        lamp_post(q * 2.9, 4.2, 3.0, iron, power=9)
        prop("kit-street-bench-iron", (q * 1.95, 6.6, 0), -90 * q)

    # the fountain, the bandstand, the square's own houses
    foam = mat("foam", "#ffffff", 0.35, emit=("#f4fbff", 0.35))
    lathe([(1.45, 0.46), (1.45, 0.52), (1.75, 0.52), (1.8, 0.42), (1.7, 0.34), (1.7, 0.08), (1.85, 0)], (0, 9.6, 0), stone, 64)
    lathe([(0, 0.4), (1.5, 0.4)], (0, 9.6, 0), mat("pool", "#8fc3d2", 0.12, coat=1), 64)
    lathe([(0.24, 0.3), (0.14, 0.7), (0.16, 0.95), (0.62, 1.12), (0.68, 1.2), (0.6, 1.2), (0, 1.12)], (0, 9.6, 0), stone, 48)
    lathe([(0.02, 1.1), (0.035, 1.5), (0.06, 1.85), (0.03, 2.0), (0, 2.02)], (0, 9.6, 0), foam, 12)
    for k in range(18):
        a = k * math.tau / 18
        for start, high, out in ((0.02, 1.95, 0.5), (0.66, 1.2, 0.95)) if k % 2 else ((0.66, 1.2, 0.95),):
            fall = 1.2 if start < 0.1 else 0.42
            path = [(start + (out - start) * t, high + (0.06 if t < 0.4 else 0) - (high - fall) * t**2.2) for t in (0, 0.35, 0.7, 1)]
            rod([(math.cos(a) * d, 9.6 + math.sin(a) * d, z) for d, z in path], 0.013, foam, True)
    with placed((3.4, 17.5, 0)):
        lathe([(0, 0.6), (2.5, 0.6), (2.5, 0)], (0, 0, 0), stone, 8)
        for k in range(8):
            a = math.tau * (k + 0.5) / 8
            lathe([(0.07, 0.6), (0.06, 3.0)], (2.2 * math.cos(a), 2.2 * math.sin(a), 0), cream)
        lathe([(2.75, 3.0), (2.7, 3.15), (0.4, 4.5), (0.2, 4.9), (0, 5.3)], (0, 0, 0), red, 8)
        lathe([(0, 3.02), (2.7, 3.02)], (0, 0, 0), cream, 8)
        glow((0, 0, 2.9), (0, 0, 0.6), 1.2, 160, "#ffd9a0")
    walls = [brickwork("#b8674a", "#a65a3f"), brickwork("#d6bd95", "#c5aa80"), mat("rose", "#d8a08c", 0.85)]
    houses(30, walls, [(cream, red)], None, 8, 5.4, 11.0, -29.7, 11)
    for x, y, tall, seed in ((-4.4, 12.5, 5.0, 1), (-5.5, 16, 6.2, 2), (6.8, 12, 5.6, 3), (-2.4, 22, 6.0, 4), (1.4, 24, 5.6, 5)):
        tree(x, y, tall, leaf, seed)
    for y in (5.0, 9.0):
        bulbs([(-2.9, y, 3.3), (2.9, y, 3.3)], 0.5, 0.36)
    person("musician", "idle", (2.6, 16.2, 0.6), 0, tall=1.09)
    person("influencer", "walk", (0.7, 5.0), 170)
    person("landlord", "idle", (-0.75, 6.4), 20)
    person("student", "walk", (0.3, 8.0), 10)
    sun((-0.95, -0.75, 0.55), 4.6, "#ffcd8e", 1.2)
    heaven("#5a86c4", "#ffdcae", 0.8, 0.0, 0.5, "#ffe9d0")


def the_green():
    """The park's tall iron gates between brick piers, a painted board over them, lawns and the lake behind."""
    look(13.0, -1.5, 10.0)
    opening(2.7, 2.35, 2, "swing")
    iron = mat("iron", "#20302a", 0.4, 0.3, coat=0.3)
    gold = mat("gold", "#d8a23e", 0.3, 0.9)
    board = mat("board", "#2c5a3f", 0.4, coat=0.4)
    cream = mat("cream", "#f6eed9", 0.6, emit=("#f6eed9", 0.25))
    stone = mat("cap", "#ddd3c0", 0.8, noise=22, bump=0.2)
    slab, joint = mat("slab", "#cdbfa5", 0.8, noise=30, bump=0.2), mat("joint", "#94866e", 0.9)
    grass = mat("grass", "#7fae55", 0.9, noise=36, bump=0.7)
    leaf, deep = mat("crown", "#6f9f4c", 0.55), mat("crown deep", "#4f8246", 0.55)
    tones = [mat(f"brick{k}", c, 0.85, noise=120, bump=0.25) for k, c in enumerate(("#a5573f", "#944a35", "#b3684d"))]
    mortar = mat("mortar", "#cbbca6", 0.95)
    flags(-9, 9, -3.6, 0, slab, joint, 0.9, 0.6)
    kerb(-3.6, stone, mat("road", "#46494d", 0.75, noise=160, bump=0.4))
    box((0, 40, -0.07), (120, 80, 0.1), grass, 0)
    path = [(0, 0), (0.0, 5), (-0.7, 10), (-2.6, 16), (-3.0, 22)]
    for k in range(len(path) - 1):
        (x0, y0), (x1, y1) = path[k], path[k + 1]
        turn = math.atan2(x0 - x1, y1 - y0)
        box(((x0 + x1) / 2, (y0 + y1) / 2, -0.015 + k * 0.001), (2.3, math.hypot(x1 - x0, y1 - y0) + 0.7, 0.03), slab, 0.01, (0, 0, turn))
    for q in (-1, 1):
        x = q * 1.62
        bricks(x - 0.27, x + 0.27, 0, 2.75, -0.12, tones, mortar, seed=3 + q)
        box((x, 0.16, 1.37), (0.53, 0.5, 2.74), mortar, 0)
        box((x, 0.12, 2.8), (0.72, 0.72, 0.1), stone, 0.02)
        lathe([(0, 0.4), (0.12, 0.36), (0.18, 0.24), (0.16, 0.1), (0.08, 0.04), (0.13, 0)], (x, 0.12, 2.85), stone)
        a, b = sorted((q * 1.89, q * 7))
        bricks(a, b, 0, 0.5, 0.0, tones, mortar, seed=7 + q)
        box(((a + b) / 2, 0.12, 0.54), (b - a, 0.34, 0.08), stone, 0.02)
        for k in range(36):
            at = q * (1.98 + k * 0.14)
            lathe([(0.012, 0.58), (0.012, 1.75), (0.028, 1.8), (0, 1.94)], (at, 0.12, 0), iron, 8)
        for z in (0.75, 1.62):
            box(((a + b) / 2, 0.12, z), (b - a, 0.03, 0.04), iron, 0.004)
        leaves((q * 4.5, 0.85, 0), (5.0, 0.9, 1.45), deep, seed=12 + q)
    # an iron bow from pier to pier, the park's board hung in it
    bow = [(x / 10, 0.1, 2.92 + 1.05 * math.sqrt(max(0, 1 - (x / 13.4) ** 2))) for x in range(-13, 14)]
    rod(bow, 0.03, iron)
    rod([(x, y, z - 0.13) for x, y, z in bow], 0.018, iron)
    box((0, 0.06, 3.1), (2.62, 0.08, 0.68), board, 0.03)
    for z in (2.81, 3.39):
        box((0, 0.012, z), (2.5, 0.01, 0.02), gold, 0)
    lettering("THE GREEN", (0, 0.012, 3.1), 2.3, cream, font="didone", depth=0.01)
    lathe([(0, 0.3), (0.05, 0.2), (0.09, 0.1), (0, 0)], (0, 0.1, 3.99), gold)
    iron_leaves(iron, gold, 0.12, (0.12, 0.95, 1.1, 2.05))
    # the lake, the pavilion with its green roof, trees to the skyline
    lake = [(3.4 + 5.2 * math.cos(a) + 0.7 * math.sin(3 * a), 17 + 5.0 * math.sin(a)) for a in (math.tau * k / 48 for k in range(48))]
    me = bpy.data.meshes.new("lake")
    me.from_pydata([(x, y, -0.012) for x, y in lake], [], [range(48)])
    me.materials.append(mat("lake", "#6aa9c9", 0.05, coat=1))
    link(bpy.data.objects.new("lake", me))
    rod([(x, y, -0.01) for x, y in [*lake, lake[0]]], 0.07, stone)
    wood, roof = mat("pavilion", "#f1e6cc", 0.7), mat("roof", "#4c7a5e", 0.6)
    gabled((-4.6, 24, 0), 6.4, 4.0, 2.7, 1.7, wood, roof, 0, 0.5, mat("trim", "#fbf6ea", 0.5))
    panes = mat("panes", "#ffe7be", 0.3, emit=("#ffe0ae", 0.7))
    for x in (-6.6, -5.3, -3.9, -2.6):
        box((x, 23.97, 1.35), (0.95, 0.08, 1.7), panes, 0.01)
        box((x, 23.9, 1.35), (0.05, 0.06, 1.7), wood, 0)
    for x in (-7.6, -6.1, -4.6, -3.1, -1.6):
        lathe([(0.07, 0), (0.06, 2.5)], (x, 22.6, 0), wood)
    box((-4.6, 23.2, 2.55), (6.8, 1.8, 0.1), roof, 0.02, (0.14, 0, 0))
    trees = ((-3.0, 8.5, 5.4, 1), (3.3, 9.0, 5.8, 2), (-5.8, 14, 6.4, 3), (7.6, 13, 6.2, 4), (1.6, 26, 6.6, 5), (5.5, 27, 7.2, 6), (9.5, 25, 7.0, 7), (-9.5, 22, 7.2, 8), (0, 33, 7.4, 9))
    for x, y, tall, seed in trees:
        tree(x, y, tall, leaf if seed % 2 else deep, seed)
    for k in range(16):
        if abs(k - 7.5) > 1.6:
            tree(-30 + k * 4, 44 + k % 3 * 3, 7.4 + k % 4 * 0.5, leaf if k % 2 else deep, 30 + k)
    for x, y, wide, tall in ((-14, 120, 12, 38), (3, 140, 13, 54), (15, 125, 12, 42), (-3, 170, 12, 60)):
        tower(x, y, wide, tall)
    prop("kit-street-bench-iron", (1.75, 7.2, 0), -70)
    prop("ph-street-lamp-01", (-1.6, 5.4, 0), 0, 3.1)
    person("rider", "walk", (0.55, 4.6), 165)
    person("techbro", "idle", (-0.6, 9.2), 15)
    person("bosslady", "walk", (0.7, 11.5), 80)
    day(0.95, 4.2, (-0.6, -0.8, 0.85))


def fern_close():
    """A lane in the leaves: a five-bar gate, its name cut in the stone beside it, gables behind."""
    look(13.0, -1.5, 10.0)
    opening(2.05, 1.18, 1, "swing", -0.62)
    wood = mat("wood", "#c9ab7d", 0.75, noise=26, bump=0.35)
    iron = mat("iron", "#2c3233", 0.4, 0.4)
    stone = mat("stone", "#d9cfbd", 0.85, noise=16, bump=0.45)
    ink = mat("cut", "#4d473c", 0.85)
    grass = mat("grass", "#7fae55", 0.9, noise=36, bump=0.7)
    leaf, deep = mat("crown", "#6f9f4c", 0.55), mat("crown deep", "#4f8246", 0.55)
    lane = mat("lane", "#8f8a80", 0.85, noise=130, bump=0.4)
    render, brick = mat("render", "#f1ece0", 0.8, noise=60, bump=0.08), brickwork("#6a5a50", "#5b4d45", "#8d8176")
    slate = mat("slate", "#3c4349", 0.6, noise=20, bump=0.2)
    larch = mat("larch", "#c08a55", tex="oak-warm", tile=1.4, bump=0.2)
    dark = mat("frames", "#2a2f33", 0.4)
    panes = mat("panes", "#ffe4b8", 0.3, emit=("#ffdca6", 0.55))
    box((0, 40, -0.08), (120, 100, 0.1), grass, 0)
    box((-0.62, 20, -0.03), (2.9, 54, 0.04), lane, 0)
    for q in (-1, 1):
        box((-0.62 + q * 1.52, 20, -0.01), (0.14, 54, 0.08), stone, 0.02)
    lawn(-8, -2.2, -6.5, 0.0)
    lawn(0.95, 8, -6.5, 0.0)
    # the gate and its posts
    for x in (-1.78, 0.54):
        box((x, 0, 0.75), (0.24, 0.24, 1.5), wood, 0.03)
        lathe([(0.17, 0), (0.0, 0.13)], (x, 0, 1.5), wood, 4, (0, 0, math.pi / 4))
    width, height, _, _, at = view.door
    for z in (0.16, 0.38, 0.6, 0.83, 1.09):
        box((at, 0, z), (width - 0.03, 0.05, 0.1), wood, 0.01)
    for x in (at - width / 2 + 0.06, at + width / 2 - 0.06, at):
        box((x, -0.012, height / 2 + 0.02), (0.1, 0.07, height - 0.05), wood, 0.012)
    long = math.hypot(width / 2 - 0.1, 0.9)
    for q in (-1, 1):
        box((at + q * width / 4, 0.02, 0.62), (long, 0.04, 0.085), wood, 0.008, (0, q * 0.75, 0))
    box((at + width / 2 - 0.12, -0.06, 1.09), (0.18, 0.03, 0.05), iron, 0.01)
    # the street's plate, painted, low on its two posts
    paint = mat("plate", "#fbf8ef", 0.35, coat=0.5)
    green = mat("plate green", "#24503a", 0.4)
    for x in (0.78, 1.62):
        box((x, -0.42, 0.55), (0.08, 0.08, 1.1), green, 0.01)
    box((1.2, -0.48, 0.86), (1.14, 0.035, 0.6), green, 0.03)
    box((1.2, -0.5, 0.86), (1.08, 0.02, 0.54), paint, 0.02)
    lettering("FERN", (1.2, -0.512, 0.99), 0.72, green, font="enamel", depth=0.003)
    lettering("CLOSE", (1.2, -0.512, 0.73), 0.78, green, font="enamel", depth=0.003)
    for x0, x1, seed in ((-7.4, -1.95, 1), (1.85, 7.4, 2)):
        leaves(((x0 + x1) / 2, 0.45, 0), (x1 - x0, 0.95, 1.5), deep, seed=seed)
    fern = mat("fern", "#6fa04a", 0.55)
    pick = random.Random(6)
    for x in (-2.05, -2.5, 2.3, 2.9, -3.2, 3.6):
        for _ in range(11):
            a, far = pick.uniform(0, math.tau), pick.uniform(0.22, 0.42)
            tip = (x + math.cos(a) * far, -0.3 + math.sin(a) * far, pick.uniform(0.12, 0.34))
            rod([(x, -0.3, 0), (x + math.cos(a) * far * 0.45, -0.3 + math.sin(a) * far * 0.45, 0.32), tip], 0.016, fern, True)
    # the houses of the close
    for x, y, wide, turn, wall in ((-5.6, 15, 6.4, 24, render), (5.2, 17, 6.6, -22, render), (-5.2, 27, 6.4, 18, brick), (4.6, 30, 6.4, -14, brick), (-0.4, 42, 8.0, 0, render)):
        gabled((x, y, 0), wide, 7.5, 4.6, 2.6, wall, slate, turn, 0.35, dark)
        with placed((x, y, 0), turn):
            box((0, -0.03, 1.35), (wide - 0.1, 0.1, 2.7), larch if wall is render else render, 0.01)
            box((wide * 0.22, -0.1, 1.25), (1.0, 0.08, 2.2), dark, 0.02)
            for c, z, w, h in ((-wide * 0.2, 1.5, 1.9, 1.3), (-wide * 0.2, 3.7, 1.3, 1.2), (wide * 0.2, 3.7, 1.3, 1.2), (0, 5.4, 0.9, 0.9)):
                box((c, -0.1, z), (w + 0.14, 0.08, h + 0.14), dark, 0.01)
                box((c, -0.13, z), (w, 0.06, h), panes, 0)
                box((c, -0.17, z), (0.05, 0.03, h), dark, 0)
    trees = ((-3.6, 8.5, 5.6, 1), (3.0, 9.5, 5.4, 2), (-7.6, 10, 6.4, 3), (7.8, 11, 6.6, 4), (2.6, 23, 6.0, 5), (-2.9, 21, 5.8, 6), (-9, 33, 8, 7), (9, 35, 8, 8), (4, 50, 8.6, 9), (-5, 51, 8.6, 10))
    for x, y, tall, seed in trees:
        tree(x, y, tall, leaf if seed % 2 else deep, seed)
    prop("ph-street-lamp-01", (1.25, 7.0, 0), 0, 3.4)
    prop("hero-car", (1.9, 13.5, 0), 6)
    person("student", "walk", (-0.9, 6.0), 8)
    person("influencer", "walk", (-0.2, 12.0), 170)
    day(0.95, 4.2, (-0.7, -0.75, 0.8), warm="#ffe3b6")
