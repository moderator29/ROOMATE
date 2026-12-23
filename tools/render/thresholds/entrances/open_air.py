"""Streets, squares, greens and closes: open air has a gateway, never a door."""

from entrance import *


def market_row():
    """The mouth of the street: its iron arch, a folding market gate, the shops and their blinds going away behind."""
    look(13.0, -1.55)
    opening(2.9, 2.55)
    iron = mat("iron", "#1d3f36", 0.38, 0.3, coat=0.4)
    gold = mat("gold", "#e2ad45", 0.3, 0.9)
    snow = mat("snow", "#f2f5fa", 0.8, noise=6, bump=0.3)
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
            houses(0.0, [walls[own]], [blinds[own]], snow, 5 + q, 5.6, 9.0, 0 if q > 0 else -5.6, 1)
        with placed((q * 2.45, 0.35, 0), -90 * q):
            houses(0.0, walls[1:] + walls[:1], blinds[1:] + blinds[:1], snow, 11 + q, 5.4, 10.0, -43.2 if q > 0 else 0, 8, blind=(2.8, 1.15, 0.6))
    houses(44.0, walls, blinds, snow, 21, 5.4, 9.0, -8.1, 3)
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
    person("gymbro", "wave", (0.42, 2.0), 8)
    person("shopkeeper", "idle", (-0.45, 4.6), 40)
    person("influencer", "idle", (0.7, 5.0), -60)
    person("student", "walk", (-0.2, 9.5), 170)
    person("billpayer", "walk", (0.5, 13.0), 0)
    glow((0, 1.2, 5.5), (0, 6, 0), 2.6, 420, "#fff1dc")
    sun((-0.2, -1.0, 0.62), 4.2, "#ffdcae", 1.0)
    heaven("#4a86d0", "#f3dcc4", 0.85, 0.02, 0.5, "#fff3e6")
