"""Homes, halls and landings."""

from entrance import *


def number_14():
    """The house on the Row: five stone steps, railings, tall black doors, the number in the fanlight."""
    street = -0.8
    look(11.0, -2.25, 10.0, 1.2)
    opening(1.5, 2.45, 2, "swing")
    wall = mat("wall", "#cdb18a", 0.85, noise=50, bump=0.12)
    stone = mat("stone", "#e6dcc8", 0.75, noise=22, bump=0.2)
    black = mat("black", "#16201d", 0.18, coat=1)
    brass = mat("brass", "#d9a441", 0.25, 1)
    iron = mat("iron", "#1c2422", 0.4, 0.3, coat=0.3)
    navy, panes = mat("frames", "#2b3f63", 0.4, coat=0.3), mat("panes", "#6f8fae", 0.07, coat=1)
    warm = mat("lamplit", "#ffe3b4", 0.4, emit=("#ffd9a0", 1.1))
    slab, joint = mat("slab", "#cdc7bb", tex="microcement", tile=2.4, bump=0.15), mat("joint", "#8f8d88", 0.9)
    leaf = mat("box", "#4f8a55", 0.55)
    with placed((0, 0, street)):
        flags(-8, 8, -5.2, 0, slab, joint)
        kerb(-5.2, stone, mat("road", "#45494f", 0.75, noise=160, bump=0.4))
    for q in (-1, 1):
        box((q * 4.5, 0.2, 2.6), (7.0, 0.4, 7.0), wall, 0)
        for x in (2.5, 4.4):
            sash(q * x, 1.35, 1.05, 1.75, navy, warm if x < 3 and q < 0 else panes, 0.0, stone)
            box((q * x, -0.03, 2.42), (1.5, 0.14, 0.2), stone, 0.02)
        for x in (0.75, 2.5, 4.4):
            sash(q * x, 4.3, 0.95, 1.5, navy, panes, 0.0, stone)
    box((0, 0.2, 4.6), (2.0, 0.4, 3.0), wall, 0)
    box((0, -0.05, 3.28), (12, 0.2, 0.16), stone, 0.02)
    box((0, -0.12, 5.45), (12, 0.5, 0.22), stone, 0.03)
    # the doorcase: pilasters, a fanlight with the number, a hood
    for q in (-1, 1):
        box((q * 0.98, -0.08, 1.45), (0.3, 0.22, 2.9), stone, 0.03)
        box((q * 0.98, -0.1, 0.12), (0.38, 0.3, 0.24), stone, 0.02)
    box((0, -0.05, 2.5), (1.6, 0.2, 0.08), black, 0.01)
    box((0, -0.18, 3.02), (2.5, 0.5, 0.16), stone, 0.03)
    box((0, 0.05, 2.74), (1.62, 0.02, 0.42), warm, 0)
    for q in (-1, 1):
        box((q * 0.52, -0.01, 2.74), (0.03, 0.06, 0.42), black, 0)
    lettering("14", (0, -0.02, 2.74), 0.42, brass, font="didone", depth=0.02)
    panel_leaves(black, brass, ((0.1, 0.36), (0.41, 0.62), (0.67, 0.95)))
    ring = [(0.05 * math.cos(k * math.tau / 24), -0.05, 1.5 + 0.05 * math.sin(k * math.tau / 24)) for k in range(25)]
    rod([(x - 0.37, y, z) for x, y, z in ring], 0.01, brass)
    # the stoop and its railings
    for k in range(5):
        box((0, -0.55 - k * 0.32, street / 2 - k * 0.08 - 0.02), (2.5 + k * 0.12, 1.1, -street - k * 0.16), stone, 0.02)
    for q in (-1, 1):
        top, foot = (q * 1.18, -0.35, 0.95), (q * 1.42, -1.95, 0.2)
        rod([(q * 1.18, 0.0, 0.95), top, foot, (q * 1.42, -2.1, 0.14)], 0.028, iron, False)
        for k in range(9):
            t = k / 8
            x, y = q * (1.18 + 0.24 * t), -0.35 - 1.6 * t
            z = 0.95 - 0.75 * t
            lathe([(0.012, 0), (0.012, 0.93)], (x, y, z - 0.93), iron, 8)
        lathe([(0.045, 0), (0.045, 1.0), (0.075, 1.05), (0.05, 1.15), (0, 1.2)], (q * 1.42, -2.1, street), iron)
        for x in (1.9, 3.1):
            lathe([(0, 0), (0.24, 0), (0.3, 0.5), (0.27, 0.5), (0, 0.45)], (q * x, -0.55, street), mat("tub", "#33403d", 0.5))
            for z, size in ((0.46, 0.72), (1.02, 0.5)) if x < 2 else ((0.46, 0.7),):
                leaves((q * x, -0.55, street + z), (size, size, size), leaf, seed=int(x * 10) + q, soft=1.0)
        lathe([(0, 0), (0.07, 0.03), (0.11, 0.3), (0, 0.32)], (q * 1.42, -0.22, 2.1), lit("#ffd9a0", 5))
        lathe([(0.13, 0), (0.04, 0.1), (0, 0.13)], (q * 1.42, -0.22, 2.42), iron)
        box((q * 1.42, -0.1, 2.5), (0.03, 0.26, 0.03), iron, 0)
    prop("kit-street-bike-railing", (3.0, -1.3, street), 0)
    sheen(((-3, 0.7), (1.6, 0.6)), power=0.4)
    day(0.85, 4.0, (-0.6, -1.0, 0.9), warm="#ffe2b8")


def _landing(high=3.1):
    """Number 14's own landings: boards, green to a pale rail, cream over it."""
    green, rail = mat("green", "#7f9f7c", 0.55), mat("rail", "#f1e8d4", 0.5)
    cream = mat("cream", "#efe4cc", 0.85, noise=60, bump=0.05)
    boards = mat("boards", "#d9b483", tex="oak-boards", tile=2.0, bump=0.2)
    box((0, -4, -0.05), (16, 12, 0.1), boards, 0)
    box((0, -4, high + 0.05), (16, 12, 0.1), mat("ceiling", "#f6efe0", 0.9), 0)
    return green, rail, cream


def _wainscot(x0, x1, green, rail, cream, high=3.1, y=0.0):
    """One run of a landing's wall between two points."""
    middle, wide = (x0 + x1) / 2, x1 - x0
    box((middle, y + 0.1, 0.55), (wide, 0.2, 1.1), green, 0)
    box((middle, y + 0.1, (high + 1.1) / 2), (wide, 0.2, high - 1.1), cream, 0)
    box((middle, y - 0.015, 1.12), (wide, 0.05, 0.07), rail, 0.012)
    box((middle, y - 0.012, 0.09), (wide, 0.03, 0.18), rail, 0.008)
    for k in range(int(wide / 0.17)):
        box((x0 + 0.085 + k * 0.17, y - 0.004, 0.63), (0.012, 0.012, 0.9), rail, 0)


def _stairs(x, y, down, wood, white, steps=9, wide=1.5):
    """A flight going up away from us, or down toward us, with its rail."""
    for k in range(steps):
        z = -(k + 1) * 0.17 if down else (k + 1) * 0.17
        at = y - 0.14 - k * 0.27 if down else y + 0.14 + k * 0.27
        box((x, at, z - 0.09), (wide, 0.29, 0.18), white, 0.006)
        box((x, at - 0.01, z + 0.012), (wide + 0.02, 0.31, 0.03), wood, 0.01)


def number_14_third():
    """The third floor by the lift: brass gates folded across the car, 3 on the dial over it."""
    look(8.6, -1.05, 8.0, 1.3)
    opening(1.35, 2.2, 1, "slide")
    green, rail, cream = _landing()
    oak = mat("oak", "#a9713f", tex="oak-warm", tile=1.1, bump=0.2)
    brass, dark = mat("brass", "#d9a441", 0.25, 1), mat("charcoal", "#2b2f33", 0.5)
    _wainscot(-7, -1.0, green, rail, cream)
    _wainscot(1.0, 7, green, rail, cream)
    box((0, 0.1, 2.85), (2.0, 0.2, 0.5), cream, 0)
    # the case, its arched head, the dial
    for q in (-1, 1):
        box((q * 0.84, -0.04, 1.3), (0.32, 0.28, 2.6), oak, 0.02)
        box((q * 0.84, -0.19, 1.25), (0.16, 0.02, 1.9), oak, 0.01)
    box((0, -0.04, 2.42), (2.0, 0.28, 0.44), oak, 0.02)
    box((0, -0.06, 2.68), (2.16, 0.36, 0.1), oak, 0.03)
    half = [(0.5 * math.cos(math.pi * k / 24), 0.5 * math.sin(math.pi * k / 24)) for k in range(25)]
    cutout(half, (0, -0.2, 2.76), 0.05, brass, 0.01)
    cutout([(x * 0.88, z * 0.88 + 0.02) for x, z in half], (0, -0.235, 2.76), 0.02, lit("#fff1d6", 1.2))
    lettering("3", (0, -0.25, 2.97), 0.2, dark, font="didone", depth=0.006)
    box((0.2, -0.254, 2.9), (0.3, 0.01, 0.018), brass, 0, (0, -0.6, 0))
    # the car behind the gate
    box((0, 1.5, 1.2), (1.6, 0.05, 2.4), oak, 0)
    for q in (-1, 1):
        box((q * 0.78, 0.8, 1.2), (0.05, 1.5, 2.4), oak, 0)
        box((q * 0.38, 1.46, 0.6), (0.6, 0.02, 0.9), oak, 0.02)
    box((0, 1.46, 1.65), (1.3, 0.02, 1.0), mat("mirror", "#dfe6e6", 0.03, 1), 0.01)
    box((0, 0.8, 0.0), (1.6, 1.6, 0.02), mat("carpet", "#8a3a34", 0.95, noise=300, bump=0.4), 0)
    box((0, 0.8, 2.4), (1.6, 1.6, 0.05), cream, 0)
    downlight(0, 0.75, 2.37, 16)
    box((0, 1.42, 1.02), (1.3, 0.05, 0.05), brass, 0.02)
    lattice_leaves(brass, brass, 0.2)
    # the call plate, the stairs going on up, a neighbour's plant and the window over the Row
    box((1.18, -0.02, 1.3), (0.13, 0.03, 0.3), dark, 0.02)
    for z in (1.36, 1.25):
        lathe([(0, 0.02), (0.024, 0.014), (0.026, 0)], (1.18, -0.035, z), lit("#ffcf7d", 2.4), 24, (math.pi / 2, 0, 0))
    prop("ph-pachira-aquatica-01", (-1.55, -0.45, 0), 0, 1.5)
    sash(3.0, 1.95, 1.2, 1.3, rail, mat("sky", "#bfdcf2", 0.3, emit=("#cfe6f7", 1.3)))
    prop("kit-living-print-landscape", (-2.9, -0.03, 1.55), 0, 0.7)
    prop("kit-street-bike-railing", (2.9, -0.7, 0), 0)
    for x in (-2.6, 0, 2.6):
        prop("ph-modern-ceiling-lamp-01", (x, -1.5, 2.72), 0, 0.36)
        glow((x, -1.5, 2.7), (x, -0.6, 0.6), 0.5, 42, "#ffe0b0")
    person("student", "idle", (1.55, -0.75), -30)
    glow((0, -5, 2.8), (0, 0, 1.2), 3, 90, "#fff0d8")
    heaven("#dfe9f0", "#dfe9f0", 0.25)


def number_14_fifth():
    """The top of the house: the last stairs, daylight from the roof, a 5 on the wall and the last door."""
    look(9.0, -1.35, 8.0, 1.6)
    opening(1.0, 2.15, 1, "swing", -0.35)
    green, rail, cream = _landing(3.9)
    oak, white = mat("oak", "#b98350", tex="oak-warm", tile=1.1, bump=0.2), mat("white", "#f7f1e3", 0.5)
    brass = mat("brass", "#d9a441", 0.25, 1)
    door = mat("door", "#2f6150", 0.35, coat=0.5)
    _wainscot(-7, -0.95, green, rail, cream, 3.9)
    _wainscot(0.25, 7, green, rail, cream, 3.9)
    box((-0.35, 0.1, 3.08), (1.2, 0.2, 1.64), cream, 0)
    for x in (-0.92, 0.22):
        box((x, -0.03, 1.13), (0.13, 0.14, 2.26), white, 0.015)
    box((-0.35, -0.03, 2.3), (1.36, 0.16, 0.16), white, 0.015)
    panel_leaves(door, brass, ((0.08, 0.38), (0.45, 0.93)), 2)
    box((-0.35, -0.55, 0.008), (0.95, 0.6, 0.018), mat("coir", "#8a6a45", 0.95, noise=260, bump=0.8), 0.004)
    lettering("5", (0.8, -0.006, 2.25), 0.42, mat("paint", "#2f6150", 0.8), font="didone", depth=0.002)
    # the roof light, and the sun it lets down the wall
    box((0.2, -1.6, 3.93), (2.3, 1.7, 0.1), mat("sky", "#d6ebfa", 0.4, emit=("#d3e9fb", 5)), 0)
    for x in (-0.95, 0.2, 1.35):
        box((x, -1.6, 3.86), (0.06, 1.8, 0.08), white, 0.01)
    for y in (-2.48, -0.72):
        box((0.2, y, 3.86), (2.5, 0.08, 0.12), white, 0.01)
    glow((0.2, -1.6, 3.8), (-0.2, 0.0, 0.8), 2.0, 210, "#eef6ff", 1.4)
    beam = glow((1.6, -2.6, 3.7), (-0.7, 0, 1.2), 0.5, 120, "#ffe6bd")
    beam.data.spread = 0.5
    # the stairhead: rails round the well, the flight coming up on the right
    for x0, x1 in ((0.95, 4.2),):
        box(((x0 + x1) / 2, -1.15, 0.98), (x1 - x0, 0.09, 0.07), oak, 0.025)
        for k in range(int((x1 - x0) / 0.13)):
            lathe([(0.018, 0), (0.024, 0.3), (0.014, 0.5), (0.018, 0.96)], (x0 + 0.06 + k * 0.13, -1.15, 0), white, 12)
    lathe([(0.06, 0), (0.06, 1.05), (0.09, 1.1), (0.08, 1.2), (0, 1.25)], (0.95, -1.15, 0), oak)
    # the drying landing, as it is up there
    prop("kit-hall-balcony-washing", (-2.6, -0.8, 0), 0, 1.15)
    sash(2.7, 2.1, 1.5, 1.4, white, mat("outside", "#c6dff2", 0.3, emit=("#cfe6f7", 1.5)))
    prop("kit-living-plant-calathea", (-1.4, -0.4, 0), 0, 0.8)
    prop("kit-hall-umbrella-stand", (0.62, -0.25, 0), 0, 0.62)
    glow((0, -5, 3.2), (0, 0, 1.4), 3, 80, "#fff0d8")
    heaven("#dfe9f0", "#dfe9f0", 0.3)


def tern_house():
    """The tower on the water: a tall portico of bronze fins, glass doors, the lobby's pale terrazzo."""
    look(15.0, -1.8)
    opening(3.0, 2.8)
    bronze = mat("bronze", "#7a5636", 0.3, 0.85)
    pale = mat("pale", "#e9e3d6", 0.7, noise=20, bump=0.1)
    dark = mat("dark", "#2a2622", 0.4, 0.5)
    slab, joint = mat("slab", "#d8d2c5", 0.7, noise=24, bump=0.12), mat("joint", "#968e80", 0.9)
    terrazzo = mat("terrazzo", "#f0ece2", tex="terrazzo-white", tile=1.4, bump=0.02)
    oak = mat("oak", "#c99459", tex="oak-warm", tile=1.2, bump=0.2)
    panes = mat("panes", "#6f95b0", 0.05, coat=1)
    leaf = mat("leaf", "#6d9a56", 0.55)
    glass = pane(shine=0.12)
    flags(-11, 11, -4.4, 0, slab, joint, 1.2, 0.8)
    # the quay's edge and the river in front of it
    box((0, -4.6, -0.12), (40, 0.4, 0.34), pale, 0.04)
    box((0, -10, -0.75), (60, 11, 0.1), mat("river", "#4d8aa6", 0.08, noise=1.6, bump=0.5, coat=1), 0)
    for x in (-5.6, -2.9, 2.9, 5.6):
        lathe([(0.12, 0), (0.1, 0.32), (0.17, 0.38), (0.17, 0.46), (0, 0.5)], (x, -4.15, 0), dark)
    box((0, 5, -0.05), (24, 10, 0.1), terrazzo, 0)
    # the portico
    fins = [q * (1.72 + k * 0.52) for q in (-1, 1) for k in range(14)]
    for x in fins:
        box((x, -0.75, 2.75), (0.1, 1.3, 5.5), bronze, 0.015)
    box((0, -0.75, 5.62), (18.6, 1.7, 0.3), bronze, 0.03)
    box((0, -0.75, 5.44), (18.4, 1.5, 0.06), oak, 0)
    for x in (-1.0, 0, 1.0):
        downlight(x, -0.8, 5.4, 60, "#ffe0b0", 0.08)
    for q in (-1, 1):
        a, b = sorted((q * 1.55, q * 9.2))
        glazing(a, b, 0.0, 5.4, [q * (1.6 + k * 1.52) for k in range(6)], (0.05, 2.85, 5.36), dark, glass, 0.06, 0.12, 0.25)
    glazing(-1.55, 1.55, 2.85, 5.4, (0,), (2.9, 5.36), dark, glass, 0.06, 0.12, 0.25)
    surround(dark, 0.05, 0.14)
    glass_leaves(dark, glass, bronze, 0.04, 0.08)
    box((0, -0.92, 3.42), (3.34, 0.16, 0.82), dark, 0.02)
    lettering("TERN HOUSE", (0, -1.01, 3.42), 3.0, mat("letters", "#e8c08a", 0.3, 0.6, emit=("#ffd29a", 1.4)), font="round", depth=0.02)
    # floors above, balconies over the water
    for k in range(3):
        z = 5.8 + k * 2.4
        box((0, 0.6, z + 1.25), (18.4, 0.1, 1.9), panes, 0)
        box((0, 0.3, z + 0.12), (18.6, 1.2, 0.3), pale, 0.02)
        sheet(-9.2, 9.2, z + 0.3, z + 1.2, -0.28, pane(tint="#dcebef", shine=0.25))
        for n in range(13):
            box((-9 + n * 1.5, 0.5, z + 1.25), (0.1, 0.24, 1.9), bronze, 0.01)
    # the lobby: the desk, the lift hall, the low seats
    box((0, 9, 2.7), (24, 0.1, 5.4), pale, 0)
    box((0, 5, 5.45), (24, 10, 0.1), pale, 0)
    for k in range(20):
        box((-1.9 + k * 0.2, 8.85, 2.0), (0.09, 0.1, 4.0), oak, 0.006)
    box((0.1, 6.6, 0.55), (3.0, 0.8, 1.1), pale, 0.12)
    box((0.1, 6.6, 1.12), (3.1, 0.9, 0.05), oak, 0.01)
    prop("kit-luxe-chandelier-ring", (0, 4.6, 3.5), 0, 0.9)
    prop("rm-sofa-boucle-cream", (-3.6, 3.4, 0), 25)
    prop("rm-coffee-table-round", (-3.2, 2.0, 0), 0)
    prop("kit-luxe-palm-potted", (-5.6, 3.4, 0), 0, 2.4)
    prop("rm-armchair-boucle", (3.4, 2.8, 0), -25)
    prop("kit-luxe-palm-potted", (5.2, 3.6, 0), 0, 2.4)
    for x in (-4.5, 0, 4.5):
        for y in (2.0, 6.0):
            glow((x, y, 5.3), (x, y, 0), 1.4, 190, "#ffe0b4")
    person("caretaker", "idle", (0.35, 7.3, 0.35), 0)
    person("influencer", "walk", (-0.7, 3.0), 20)
    for q in (-1, 1):
        box((q * 2.25, -2.0, 0.28), (0.8, 0.8, 0.56), dark, 0.03)
        leaves((q * 2.25, -2.0, 0.5), (0.74, 0.74, 0.74), leaf, seed=9 + q, soft=1.0)
    sheen(((-5, 1.4), (-2, 0.4), (3, 1.0), (7, 1.6)), power=0.5)
    sun((-0.9, -0.8, 0.4), 2.6, "#ffdcae", 1.4)
    heaven("#4b7dc0", "#ffe2c2", 0.85, 0.0, 0.5, "#fff0de")


def tern_house_twelfth():
    """The twelfth floor by the lift: brushed steel in pale stone, 12 in light, the river far below."""
    look(8.6, -1.05, 8.0, 1.3)
    opening(1.5, 2.25, 2, "slide")
    pale = mat("pale", "#ebe5d8", 0.6, noise=16, bump=0.08)
    steel = mat("steel", "#c3c9cc", 0.24, 1)
    dark = mat("dark", "#2a2622", 0.4, 0.4)
    oak = mat("oak", "#a8693c", tex="oak-warm", tile=1.2, bump=0.2)
    terrazzo = mat("terrazzo", "#f0ece2", tex="terrazzo-white", tile=1.2, bump=0.02)
    box((0, -4, -0.05), (16, 12, 0.1), terrazzo, 0)
    box((0, -4, 3.25), (16, 12, 0.1), mat("ceiling", "#f8f5ee", 0.9), 0)
    joint = mat("joint", "#c9c0ae", 0.8)
    for q in (-1, 1):
        a, b = sorted((q * 0.85, q * 2.25))
        box(((a + b) / 2, 0.1, 1.6), (b - a, 0.2, 3.2), pale, 0)
        box((q * 1.55, -0.001, 1.6), (0.008, 0.01, 3.2), joint, 0)
        for z in (0.8, 1.6, 2.4):
            box(((a + b) / 2, -0.001, z), (b - a, 0.01, 0.008), joint, 0)
    box((0, 0.1, 2.78), (1.7, 0.2, 0.84), pale, 0)
    surround(steel, 0.06, 0.26)
    width, height, *_ = view.door
    for q in (-1, 1):
        box((q * width / 4, 0.02, height / 2), (width / 2 - 0.004, 0.04, height - 0.006), steel, 0.004)
        box((q * width / 4, -0.004, height / 2), (0.012, 0.012, height - 0.1), dark, 0)
    box((0, 0.05, height / 2), (0.03, 0.01, height), dark, 0)
    box((0, -0.02, 2.62), (0.74, 0.05, 0.4), dark, 0.03)
    lettering("12", (0, -0.05, 2.62), 0.36, lit("#ffd9a0", 4), font="round", depth=0.004)
    box((1.12, -0.02, 1.25), (0.14, 0.03, 0.34), steel, 0.015)
    for z in (1.32, 1.19):
        lathe([(0, 0.02), (0.026, 0.014), (0.028, 0)], (1.12, -0.035, z), lit("#ffd9a0", 3), 24, (math.pi / 2, 0, 0))
    # right: the corridor's window over the river; left: the first of its doors
    for x0, x1 in ((2.25, 7),):
        glazing(x0, x1, 0.0, 3.2, (2.3, 4.0, 5.7), (0.05, 3.15), dark, pane(shine=0.1), 0.07, 0.14)
    box((0, 60, -30), (300, 100, 0.1), mat("river", "#5f9bb8", 0.12, noise=0.5, bump=0.4), 0)
    for x, y, wide, tall in ((16, 60, 9, 34), (27, 66, 10, 46), (38, 62, 9, 30), (22, 90, 9, 58), (46, 80, 10, 50)):
        with placed((0, 0, -30)):
            tower(x, y, wide, tall)
    box((-4.6, 0.1, 1.6), (4.7, 0.2, 3.2), pale, 0)
    box((-3.5, -0.02, 1.1), (1.0, 0.06, 2.2), oak, 0.01)
    box((-3.12, -0.07, 1.05), (0.12, 0.05, 0.03), steel, 0.01)
    box((-3.5, -0.0, 1.13), (1.16, 0.05, 2.34), dark, 0.01)
    box((-2.3, -0.02, 1.6), (0.05, 0.05, 3.2), lit("#ffe3b8", 3.5), 0)
    prop("kit-luxe-palm-potted", (-1.72, -0.55, 0), 0, 1.6)
    prop("kit-luxe-accent-stool", (1.75, -0.7, 0), 0)
    for x in (-3, 0, 3):
        downlight(x, -0.9, 3.19, 26, "#ffe6c4")
    person("techbro", "idle", (1.62, -1.2), -30)
    glow((0, -5, 3.0), (0, 0, 1.2), 3, 90, "#fff3e2")
    sun((0.8, 0.5, 0.5), 2.2, "#ffe2b8", 1.0)
    heaven("#5c93d0", "#f3e6d6", 0.8, 0.0, 0.5, "#ffffff")


def studio_12a():
    """A door as tall as the wall: flush walnut, a line of light beside it, 12A let into the stone."""
    look(8.6, -1.05, 8.0, 1.3)
    opening(1.12, 2.85, 1, "swing", -0.3)
    pale = mat("pale", "#ece6da", 0.6, noise=16, bump=0.08)
    walnut = mat("walnut", "#8a5a38", tex="oak-warm", tile=1.6, bump=0.25)
    deep = mat("walnut wall", "#6f4529", tex="oak-warm", tile=1.6, bump=0.25)
    steel, dark = mat("steel", "#c9b28c", 0.28, 1), mat("dark", "#2a2622", 0.5)
    carpet = mat("carpet", "#7c8a86", 0.95, noise=260, bump=0.6)
    box((0, -4, -0.05), (16, 12, 0.1), carpet, 0)
    box((0, -4, 3.1), (16, 12, 0.1), mat("ceiling", "#f8f5ee", 0.9), 0)
    box((3.95, 0.1, 1.55), (7.2, 0.2, 3.1), pale, 0)
    box((-4.6, 0.1, 1.55), (7.2, 0.2, 3.1), pale, 0)
    box((-0.3, 0.1, 2.98), (1.4, 0.2, 0.26), pale, 0)
    # walnut panels either side make one tall leaf-coloured bay
    for x0, x1 in ((-1.78, -0.88), (0.38, 0.62)):
        box(((x0 + x1) / 2, -0.02, 1.43), (x1 - x0 - 0.012, 0.06, 2.86), deep, 0.004)
    width, height, _, _, at = view.door
    box((at, 0.0, height / 2), (width - 0.006, 0.06, height - 0.006), walnut, 0.004)
    box((at + width / 2 - 0.1, -0.06, 1.2), (0.03, 0.05, 1.1), steel, 0.012)
    box((0.32, -0.03, 1.43), (0.045, 0.04, 2.8), lit("#ffdca8", 9), 0.01)
    glow((0.34, -0.2, 1.4), (0.9, 0.02, 1.4), 0.12, 26, "#ffd9a0", 2.6)
    lettering("12A", (1.12, -0.004, 1.72), 0.66, steel, font="round", depth=0.008)
    box((-0.3, -0.5, 0.008), (1.0, 0.6, 0.018), mat("mat", "#3f4a48", 0.95, noise=260, bump=0.8), 0.004)
    prop("kit-luxe-plant-bird-of-paradise", (1.55, -0.45, 0), 0, 1.35)
    prop("kit-luxe-relief-set", (3.1, -0.04, 1.2), 0, 1.0)
    prop("kit-luxe-buffet-sideboard", (3.1, -0.35, 0), 0, 0.75)
    prop("kit-bedroom-bedside-lamp", (3.6, -0.35, 0.76), 0, 0.5)
    prop("kit-luxe-lounge-chair-velvet", (-3.0, -0.7, 0), 20)
    prop("kit-living-print-arches", (-3.0, -0.03, 1.4), 0, 0.9)
    for x in (-2.9, -0.3, 1.2, 3.1):
        downlight(x, -0.55, 3.04, 26, "#ffe0b8")
    glow((0, -5, 2.9), (0, 0, 1.3), 3, 60, "#fff0dc")
    heaven("#dfe9f0", "#dfe9f0", 0.15)


def glasshouse():
    """A pavilion of glass among trees: a flat oak roof, one wall that slides, the room lit behind it."""
    look(14.0, -1.7)
    opening(2.4, 2.5, 1, "slide")
    dark = mat("dark", "#23282b", 0.4, 0.5)
    oak = mat("oak", "#cf9a62", tex="oak-warm", tile=1.3, bump=0.2)
    white = mat("white", "#f3efe6", 0.6)
    slab, joint = mat("slab", "#d9d3c6", 0.7, noise=24, bump=0.12), mat("joint", "#98917f", 0.9)
    stone = mat("stone", "#cfc5b2", 0.85, noise=16, bump=0.45)
    leaf, deep = mat("crown", "#7aa655", 0.55), mat("crown deep", "#4f8246", 0.55)
    glass = pane(shine=0.11)
    box((0, 25, -0.12), (120, 90, 0.1), mat("grass", "#6f9f48", 0.9), 0)
    lawn(-8, -1.6, -4.8, -0.4, seed=1)
    lawn(1.6, 8, -4.8, -0.4, seed=2)
    for k in range(5):
        box((0, -0.75 - k * 1.05, -0.03), (2.7, 0.92, 0.1), slab, 0.015)
    box((0, 3.2, -0.04), (12.4, 6.8, 0.12), oak, 0.01)
    # posts, glass and the deep roof
    glazing(-6.0, -1.25, 0.02, 2.75, (-5.95, -3.6, -1.3), (0.05, 2.72), dark, glass, 0.07, 0.12)
    glazing(1.25, 6.0, 0.02, 2.75, (1.3, 3.6, 5.95), (0.05, 2.72), dark, glass, 0.07, 0.12)
    glazing(-1.25, 1.25, 2.55, 2.75, (), (2.6,), dark, glass, 0.07, 0.12)
    glass_leaves(dark, glass, dark, 0.045, 0.07)
    box((0, 2.6, 3.02), (13.6, 8.6, 0.42), dark, 0.03)
    for k in range(76):
        box((-6.7 + k * 0.178, 2.6, 2.79), (0.11, 8.5, 0.05), oak, 0.004)
    box((0, -1.71, 3.02), (13.6, 0.02, 0.36), oak, 0.01)
    for x in (-4.6, -2.3, 0, 2.3, 4.6):
        downlight(x, -0.9, 2.765, 18, "#ffe0b4", 0.07)
    # the name on the stone by the path
    cutout([(-0.62, 0), (0.62, 0), (0.62, 0.5), (-0.58, 0.56)], (1.02, -2.55, 0), 0.3, stone, 0.02)
    lettering("GLASSHOUSE", (1.02, -2.71, 0.29), 1.08, dark, font="round", depth=0.01)
    # the room: living side left, table right, the garden through the far wall
    box((0, 6.5, 1.4), (4.6, 0.12, 2.8), oak, 0)
    prop("rm-sofa-boucle-cream", (-3.3, 4.0, 0.02), 25)
    prop("rm-coffee-table-round", (-2.3, 2.6, 0.02), 0)
    prop("rm-floor-lamp-linen", (-5.1, 4.2, 0.02), 0)
    prop("ph-pachira-aquatica-01", (-1.7, 5.4, 0.02), 0, 2.0)
    prop("rm-dining-table-oak", (3.4, 3.4, 0.02), 0)
    for x, turn in ((2.6, 90), (4.3, -90)):
        prop("rm-dining-chair-oak", (x, 3.4, 0.02), turn)
    prop("kit-luxe-pendant-rattan-dome", (3.4, 3.4, 1.75), 0, 0.5)
    prop("kit-living-print-landscape", (0.0, 6.4, 1.15), 0, 0.95)
    prop("kit-luxe-buffet-sideboard", (0, 6.1, 0.02), 0, 0.8)
    for x in (-3.4, 0, 3.4):
        glow((x, 3.2, 2.7), (x, 3.2, 0), 1.0, 95, "#ffdcae")
    person("influencer", "idle", (0.55, 2.2, 0.02), -12)
    trees = ((-5.6, 9.5, 6.4, 1), (-2.6, 11.5, 7.0, 2), (1.2, 12.5, 6.8, 3), (4.8, 10.5, 6.6, 4), (8.2, 9, 6.6, 5), (-8.6, 8, 6.6, 6), (-7.4, -0.6, 5.0, 7), (7.6, -0.8, 5.4, 8))
    for x, y, tall, seed in trees:
        tree(x, y, tall, leaf if seed % 2 else deep, seed)
    for q in (-1, 1):
        leaves((q * 4.0, -0.75, 0), (4.0, 0.55, 0.5), deep, seed=20 + q)
    sheen(((-5, 1.4), (-2, 0.5), (4, 1.2)), power=0.45)
    sun((-0.8, -0.7, 0.6), 3.4, "#ffdcae", 1.2)
    heaven("#4f84c8", "#ffe8cd", 0.85, 0.0, 0.5, "#fff2e2")


def number_4():
    """The gabled house: a brick path, a timber porch with its lamp, 4 on a slate."""
    look(13.0, -1.6, 10.5, 1.5)
    opening(1.05, 2.15, 1, "swing", -0.25)
    render = mat("render", "#f3eee2", 0.85, noise=60, bump=0.08)
    slate, dark = mat("slate", "#3c4349", 0.6, noise=20, bump=0.2), mat("frames", "#2a2f33", 0.4)
    base = [mat(f"base{k}", c, 0.8, noise=90, bump=0.25) for k, c in enumerate(("#4a4644", "#3f3c3b", "#56514e"))]
    mortar = mat("mortar", "#77716a", 0.95)
    oak = mat("oak", "#bb8450", tex="oak-warm", tile=1.2, bump=0.25)
    brass = mat("brass", "#d9a441", 0.25, 1)
    panes, warm = mat("panes", "#7c9bb5", 0.07, coat=1), mat("lamplit", "#ffe3b4", 0.4, emit=("#ffd9a0", 0.9))
    leaf, deep = mat("crown", "#7aa655", 0.55), mat("crown deep", "#4f8246", 0.55)
    path = [mat(f"path{k}", c, 0.85, noise=90, bump=0.25) for k, c in enumerate(("#a8634a", "#975640", "#b67358"))]
    box((0, 25, -0.12), (120, 90, 0.1), mat("grass", "#6f9f48", 0.9), 0)
    lawn(-7.5, -1.15, -6.0, -0.4, seed=1)
    lawn(0.65, 7.5, -6.0, -0.4, seed=2)
    with placed((-0.25, -5.8, 0.0)):
        # bricks laid flat: the wall, tipped back into a path
        before = set(bpy.data.objects)
        bricks(-0.8, 0.8, 0, 5.0, 0.0, path, mortar, seed=5)
        for o in [o for o in bpy.data.objects if o not in before]:
            o.rotation_euler = (-math.pi / 2, 0, 0)
            o.location = (0, 5.0 - o.location.z, -o.location.y - 0.02)
    # the house: dark brick to the knee, white over it, a slate roof
    gabled((0.4, 0, 0), 8.2, 7.0, 4.5, 3.1, render, slate, 0, 0.45, dark)
    bricks(-3.72, -0.9, 0, 0.95, -0.06, base, mortar, seed=3)
    bricks(0.42, 4.52, 0, 0.95, -0.06, base, mortar, seed=4)
    for x, z, w, h, m in ((-2.35, 1.72, 1.5, 1.2, warm), (2.7, 1.72, 2.2, 1.2, warm), (-1.9, 4.0, 1.3, 1.3, panes), (2.7, 4.0, 1.3, 1.3, panes), (0.4, 5.7, 0.95, 1.0, panes)):
        box((x, -0.02, z), (w + 0.16, 0.12, h + 0.16), dark, 0.01)
        box((x, -0.07, z), (w, 0.05, h), m, 0)
        for n in range(1, 2 if w < 2 else 3):
            box((x - w / 2 + n * w / (2 if w < 2 else 3), -0.1, z), (0.05, 0.04, h), dark, 0)
        box((x, -0.1, z - h / 2 - 0.13), (w + 0.4, 0.24, 0.07), oak, 0.01)
    # the porch
    for x in (-1.25, 0.75):
        box((x, -1.15, 1.25), (0.15, 0.15, 2.5), oak, 0.015)
        box((x, -0.6, 2.48), (0.14, 1.25, 0.16), oak, 0.015)
        box((x, -0.62, 0.35), (0.1, 0.95, 0.7), oak, 0.01)
    box((-0.25, -1.15, 2.48), (2.3, 0.16, 0.16), oak, 0.015)
    cutout([(-1.28, 0), (1.28, 0), (0, 0.86)], (-0.25, -1.13, 2.56), 0.08, oak, 0.01)
    lean = math.atan2(0.86, 1.28)
    for q in (-1, 1):
        box((-0.25 + q * 0.72, -0.62, 3.04), (1.72, 1.4, 0.09), slate, 0.012, (0, q * lean, 0))
    box((-0.25, -0.62, 0.03), (2.2, 1.3, 0.14), mat("step", "#d6cfc1", 0.8, noise=22, bump=0.2), 0.02)
    surround(dark, 0.08, 0.16)
    panel_leaves(mat("door", "#2f5f74", 0.35, coat=0.5), brass, ((0.08, 0.36), (0.42, 0.62)), 1)
    width, height, _, _, at = view.door
    box((at, -0.03, height * 0.8), (0.56, 0.02, 0.5), warm, 0.01)
    for k in (-1, 0, 1):
        box((at + k * 0.18, -0.045, height * 0.8), (0.03, 0.02, 0.5), dark, 0)
    cutout(rounded(0.44, 0.54, 0.04), (0.72, -0.14, 1.72), 0.03, slate)
    lettering("4", (0.72, -0.16, 1.72), 0.24, mat("chalk", "#fbf6ea", 0.6, emit=("#fbf6ea", 0.5)), font="didone", depth=0.004)
    lathe([(0, 0), (0.07, 0.03), (0.1, 0.24), (0, 0.26)], (-0.25, -0.75, 2.12), lit("#ffd9a0", 6))
    prop("kit-market-doorstep-crates", (-1.9, -0.75, 0), 0, 0.5)
    leaves((1.35, -0.55, 0.0), (0.8, 0.6, 0.62), deep, seed=5)
    leaves((3.2, -0.55, 0.0), (2.4, 0.6, 0.62), leaf, seed=6)
    leaves((-3.2, -0.6, 0.0), (1.5, 0.6, 0.7), leaf, seed=7)
    for x, y, tall, seed in ((-6.4, 1.5, 6.2, 1), (7.0, 2.0, 6.6, 2), (-7.5, 9, 8.2, 3), (8.5, 10, 8.6, 4)):
        tree(x, y, tall, leaf if seed % 2 else deep, seed)
    person("student", "idle", (0.98, -1.75), -18)
    day(0.9, 4.0, (-0.7, -0.9, 0.8), warm="#ffe0b2")


def number_4_up():
    """The head of the stairs at Number 4: white rails, a window on the trees, a panelled door."""
    look(8.4, -1.3, 8.0, 1.5)
    opening(0.98, 2.1, 1, "swing", 0.3)
    wall = mat("wall", "#e9e4d6", 0.85, noise=60, bump=0.05)
    paint = mat("skirt", "#fbf8f0", 0.45, coat=0.2)
    oak = mat("oak", "#c08d5a", tex="oak-light", tile=1.4, bump=0.2)
    brass = mat("brass", "#d9a441", 0.25, 1)
    door = mat("door", "#f4f0e4", 0.4, coat=0.4)
    runner = mat("runner", "#5f7f8c", 0.95, noise=260, bump=0.5)
    high = 2.75
    box((0, -1.0, -0.05), (16, 2.0, 0.1), oak, 0)
    box((-5.2, -4.0, -0.05), (7.0, 4.2, 0.1), oak, 0)
    box((5.4, -4.0, -0.05), (7.0, 4.2, 0.1), oak, 0)
    for x0, x1 in ((-7, -3.1), (-1.5, -0.25), (0.85, 7)):
        box(((x0 + x1) / 2, 0.1, high / 2 + 0.6), (x1 - x0, 0.2, high + 1.2), wall, 0)
        box(((x0 + x1) / 2, -0.015, 0.08), (x1 - x0, 0.04, 0.16), paint, 0.008)
    box((0.3, 0.1, 3.1), (1.1, 0.2, 1.9), wall, 0)
    box((-2.3, 0.1, 3.2), (1.6, 0.2, 1.6), wall, 0)
    box((-2.3, 0.1, 0.45), (1.6, 0.2, 0.9), wall, 0)
    # the roof's own slope overhead, with its beam
    for q in (-1, 1):
        box((q * 3.6, -2.0, 3.35), (7.6, 8, 0.12), paint, 0, (0, q * 0.33, 0))
    box((0, -0.35, 3.86), (0.3, 0.3, 0.3), oak, 0.02)
    # the window, and the trees outside it
    sheet(-3.1, -1.5, 0.9, 2.4, 0.06, pane(shine=0.08))
    for x in (-3.08, -2.3, -1.52):
        box((x, 0.02, 1.65), (0.07, 0.1, 1.5), paint, 0.008)
    for z in (0.93, 1.65, 2.37):
        box((-2.3, 0.025, z), (1.6, 0.09, 0.06), paint, 0.008)
    box((-2.3, -0.12, 0.88), (1.9, 0.34, 0.06), paint, 0.015)
    for x, y, tall, seed in ((-6, 9, 5.5, 1), (-2.6, 11, 6.0, 2), (-9.5, 12, 6.5, 3)):
        with placed((0, 0, -2.4)):
            tree(x, y, tall, mat("crown", "#7aa655", 0.55), seed)
    prop("kit-living-succulent-row", (-2.4, -0.13, 0.91), 0, 0.2)
    for x in (-0.25, 0.85):
        box((x, -0.03, 1.1), (0.12, 0.12, 2.2), paint, 0.015)
    box((0.3, -0.03, 2.2), (1.24, 0.14, 0.14), paint, 0.015)
    panel_leaves(door, brass, ((0.07, 0.33), (0.38, 0.62), (0.67, 0.94)), 2)
    # the flight we came up by, its rails, a runner held with brass
    _stairs(0, -2.0, True, oak, paint, 8, 3.0)
    for k in range(8):
        z, y = -(k + 1) * 0.17, -2.14 - k * 0.27
        box((0, y - 0.01, z + 0.031), (1.5, 0.32, 0.012), runner, 0.004)
        box((0, y + 0.13, z + 0.05), (1.6, 0.014, 0.014), brass, 0)
    box((0, -1.0, 0.008), (1.5, 1.9, 0.014), runner, 0.004)
    for q in (-1, 1):
        x0, x1 = 1.62, 4.2
        box((q * (x0 + x1) / 2, -2.0, 0.95), (x1 - x0, 0.08, 0.07), oak, 0.025)
        for k in range(19):
            lathe([(0.018, 0), (0.024, 0.3), (0.014, 0.5), (0.018, 0.93)], (q * (x0 + 0.1 + k * 0.135), -2.0, 0), paint, 12)
        lathe([(0.06, -0.2), (0.06, 1.02), (0.09, 1.07), (0.08, 1.17), (0, 1.22)], (q * x0, -2.0, 0), paint)
        rod([(q * x0, -2.0, 0.95), (q * x0, -4.4, -0.58)], 0.034, oak)
    prop("kit-living-print-leaf", (1.35, -0.03, 1.35), 0, 0.62)
    prop("kit-luxe-accent-stool", (1.4, -0.45, 0), 0)
    prop("ph-potted-plant-04", (-1.05, -0.4, 0), 0, 0.85)
    prop("kit-kitchen-pendant-dining", (0.3, -1.2, 2.55), 0, 0.9)
    glow((0.3, -1.2, 2.5), (0.3, -0.6, 0), 0.4, 60, "#ffdcae")
    glow((0, -5, 3.0), (0, 0, 1.2), 3, 120, "#fff0dc")
    sun((-0.7, 0.5, 0.55), 3.0, "#ffe2b8", 1.0)
    heaven("#5c93d0", "#f0ece0", 0.55, 0.0, 0.5, "#ffffff")


def number_9():
    """The landlord's: a broad brick front, a porch on four columns, wide steps, 9 in iron."""
    look(15.0, -2.2, 11.0, 1.4)
    opening(1.7, 2.6, 2, "swing")
    ground_ = -0.55
    tones = [mat(f"brick{k}", c, 0.85, noise=120, bump=0.25) for k, c in enumerate(("#8f4a38", "#83412f", "#9c5542"))]
    mortar = mat("mortar", "#c4b5a0", 0.95)
    stone = mat("stone", "#eee6d6", 0.6, noise=22, bump=0.12)
    green = mat("green", "#1f4a38", 0.2, coat=1)
    brass, iron = mat("brass", "#d9a441", 0.25, 1), mat("iron", "#1c2422", 0.4, 0.4)
    panes, warm = mat("panes", "#6f8fae", 0.07, coat=1), mat("lamplit", "#ffe3b4", 0.4, emit=("#ffd9a0", 1.0))
    slate = mat("slate", "#3c4349", 0.6, noise=20, bump=0.2)
    gravel = mat("gravel", "#cbbd9f", 0.95, noise=150, bump=0.9)
    leaf, deep = mat("crown", "#7aa655", 0.55), mat("crown deep", "#4f8246", 0.55)
    with placed((0, 0, ground_)):
        box((0, 25, -0.12), (120, 90, 0.1), mat("grass", "#6f9f48", 0.9), 0)
        box((0, -5, -0.05), (4.6, 12, 0.1), gravel, 0)
        for q in (-1, 1):
            lawn(*sorted((q * 2.6, q * 8.8)), -7.0, -0.8, seed=3 + q)
            leaves((q * 2.45, -4.0, 0), (0.45, 5.6, 0.42), deep, seed=3 + q)
            leaves((q * 5.0, -0.55, 0), (4.6, 0.7, 0.75), leaf, seed=5 + q)
    # the front: brick, stone corners, tall windows, a slate roof with chimneys
    for q in (-1, 1):
        bricks(*sorted((q * 1.05, q * 6.2)), ground_, 5.6, 0.0, tones, mortar, seed=7 + q)
        for k in range(16):
            box((q * (6.05 - (k % 2) * 0.08), -0.03, ground_ + 0.19 + k * 0.385), (0.5 - (k % 2) * 0.16, 0.14, 0.36), stone, 0.015)
        for x in (2.9, 4.8):
            sash(q * x, 1.55, 1.05, 2.1, stone, warm if x < 3 else panes, 0.0, stone)
            sash(q * x, 4.35, 1.0, 1.5, stone, panes, 0.0, stone)
            box((q * x, -0.04, 2.82), (1.5, 0.14, 0.22), stone, 0.02)
        box((q * 4.2, 3.2, 8.2), (0.9, 0.8, 1.8), tones[0], 0.02)
        box((q * 4.2, 3.2, 9.1), (1.05, 0.95, 0.14), stone, 0.02)
    bricks(-1.05, 1.05, 2.7, 5.6, 0.0, tones, mortar, seed=12)
    sash(0, 4.35, 1.2, 1.6, stone, warm, 0.0, stone)
    box((0, -0.15, 5.7), (12.9, 0.6, 0.26), stone, 0.04)
    box((0, 1.85, 6.8), (12.9, 4.6, 0.16), slate, 0.02, (0.52, 0, 0))
    # the porch and its steps
    for k in range(4):
        box((0, -1.0 - k * 0.36, ground_ / 2 - k * 0.07 - 0.01), (4.2 + k * 0.2, 1.9, -ground_ - k * 0.14), stone, 0.02)
    column = [(0.2, 0), (0.2, 0.1), (0.15, 0.16), (0.14, 0.2), (0.115, 2.62), (0.15, 2.7), (0.19, 2.8), (0.19, 2.86)]
    for x in (-1.72, -1.2, 1.2, 1.72):
        lathe(column, (x, -1.45, 0), stone, 48)
    for x in (-1.72, 1.72):
        box((x, -0.02, 1.43), (0.3, 0.14, 2.86), stone, 0.02)
    box((0, -0.78, 3.12), (4.1, 1.75, 0.52), stone, 0.03)
    box((0, -0.8, 3.42), (4.4, 1.95, 0.12), stone, 0.03)
    lettering("9", (0, -1.68, 3.12), 0.26, iron, font="didone", depth=0.03)
    for q in (-1, 1):
        box((q * 1.0, -0.02, 1.38), (0.26, 0.2, 2.76), stone, 0.02)
    box((0, -0.02, 2.72), (1.76, 0.2, 0.22), stone, 0.02)
    panel_leaves(green, brass, ((0.09, 0.34), (0.39, 0.66), (0.71, 0.95)))
    glow((0, -0.9, 2.8), (0, -0.4, 0), 0.6, 60, "#ffdcae")
    lathe([(0, 0), (0.1, 0.04), (0.15, 0.36), (0, 0.4)], (0, -0.95, 2.4), lit("#ffd9a0", 6), 6)
    for q in (-1, 1):
        lathe([(0, 0), (0.22, 0), (0.17, 0.1), (0.3, 0.55), (0.34, 0.62), (0.28, 0.6), (0, 0.5)], (q * 1.98, -2.2, ground_ + 0.0), stone)
        leaves((q * 1.98, -2.2, ground_ + 0.56), (0.62, 0.62, 0.7), deep, seed=31 + q, soft=1.0)
    prop("hero-car", (5.0, -3.0, ground_), 70)
    for x, y, tall, seed in ((-8.6, 1.5, 7.6, 1), (8.8, 2.5, 8.0, 2)):
        with placed((0, 0, ground_)):
            tree(x, y, tall, leaf if seed % 2 else deep, seed)
    person("landlord", "idle", (0.62, -1.15), -14)
    sheen(((-4, 0.8), (3, 0.8)), power=0.4)
    day(0.85, 3.9, (-0.75, -0.9, 0.75), warm="#ffdcac")
