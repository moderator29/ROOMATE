"""Food and shops."""

from entrance import *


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
        box((x, -0.08, 3.95), (0.84, 0.03, 0.05), white, 0)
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
