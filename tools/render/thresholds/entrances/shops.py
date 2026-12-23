"""Food and shops."""

from entrance import *


def shopfront():
    """A shop on any street, blind down, lamps on. Nobody's name on it: others borrow it."""
    look(8.0, -0.95, 8.0, 1.3)
    opening(1.9, 2.5, 2, "swing")
    paint = mat("paint", "#2c5a58", 0.35, coat=0.5)
    brass = mat("brass", "#d9a441", 0.25, 1)
    cream, green = mat("cream", "#f4ead6", 0.85), mat("green", "#3e7a70", 0.85)
    tones = [mat(f"brick{k}", c, 0.85, noise=120, bump=0.25) for k, c in enumerate(("#c9b08c", "#bda27c", "#d3bd9b"))]
    slab = mat("slab", "#cfccc5", tex="microcement", tile=2.4, bump=0.15)
    joint = mat("joint", "#8f8d88", 0.9)
    oak = mat("oak", "#d9a066", tex="oak-warm", tile=1.2, bump=0.2)
    plaster = mat("plaster", "#f3e3c8", 0.9)
    ground(slab, -2.7, oak, 5)
    kerb(-2.7, mat("kerb", "#dcdad4", 0.7), mat("road", "#44474c", 0.75, noise=160, bump=0.4))
    for k in range(-6, 7):
        box((k * 0.8, -1.35, 0.0), (0.01, 2.7, 0.004), joint, 0)
    for y in (-0.9, -1.8):
        box((0, y, 0.0), (20, 0.01, 0.0044), joint, 0)
    surround(paint, 0.12, 0.3)
    glass = pane(shine=0.12)
    for q in (-1, 1):
        a, b = sorted((q * 1.07, q * 3.7))
        glazing(a, b, 0.62, 2.85, (a + 0.05, (a + b) / 2, b - 0.05), (0.66, 2.3, 2.8), paint, glass, 0.09, 0.2)
        box((q * 2.385, 0.0, 0.31), (2.63, 0.24, 0.62), paint, 0.01)
        for k in (-1, 1):
            box((q * 2.385 + k * 0.64, -0.125, 0.33), (1.1, 0.02, 0.4), paint, 0.012)
        bricks(*sorted((q * 3.7, q * 4.4)), 0, 5, 0.02, tones, joint, seed=6 + q)
        box((q * 2.385, 0.5, 0.64), (2.5, 0.8, 0.05), oak, 0.01)
        for n in range(4):
            x = q * 2.385 + (n - 1.5) * 0.56
            lathe([(0.13, 0), (0.16, 0.2), (0.15, 0.2), (0, 0.15)], (x, 0.42, 0.665), brass)
            leaves((x, 0.42, 0.8), (0.34, 0.34, 0.34), mat("sprig", "#5f9150", 0.55), 260, 0.05, n + 7)
        leaves((q * 1.42, -0.4, 0.42), (0.42, 0.42, 0.55), mat("box tree", "#4b7d44", 0.55), 700, 0.045, 3 + q)
        lathe([(0, 0), (0.17, 0), (0.22, 0.42), (0.2, 0.42), (0, 0.38)], (q * 1.42, -0.4, 0), mat("tub", "#3a3f42", 0.5))
    glazing(-1.07, 1.07, 2.62, 2.85, (-1.0, 1.0), (2.82,), paint, glass, 0.08, 0.2)
    timber_leaves(paint, pane(shine=0.1), brass, 0.44)
    box((0, 0.0, 2.95), (7.6, 0.3, 0.2), paint, 0.02)
    awning(0, 7.2, 3.3, -0.05, green, cream, 1.0, 0.45)
    box((0, 0.02, 3.4), (7.6, 0.36, 0.14), paint, 0.03)
    bricks(-3.7, 3.7, 3.47, 5, 0.02, tones, joint, seed=9)
    box((0, 4.9, 1.8), (18, 0.1, 3.6), plaster, 0)
    box((0, 2.5, 3.3), (18, 5, 0.1), plaster, 0)
    for z in (0.9, 1.4, 1.9, 2.4):
        box((0, 4.6, z), (14, 0.4, 0.05), oak, 0.008)
        for n in range(54):
            tone = ("#c8553d", "#e9b44c", "#5f8f7a", "#f1e4cb", "#446a9e")[(n * 7 + int(z * 10)) % 5]
            box((-6.9 + n * 0.26, 4.55, z + 0.15), (0.17, 0.2, 0.18 + (n % 3) * 0.05), mat("goods", tone, 0.7), 0.02)
    for x in (-4.2, -2.4, -0.55, 0.55, 2.4, 4.2):
        box((x, 1.6, 2.98), (0.012, 0.012, 0.6), brass, 0)
        lathe([(0, 0.2), (0.05, 0.18), (0.17, 0), (0, 0.05)], (x, 1.6, 2.5), lit("#ffd9a0", 3))
        glow((x, 1.6, 2.45), (x, 1.6, 0), 0.3, 75, "#ffd29a")
    person("shopkeeper", "idle", (0.46, 1.5), -10)
    sheen(((-3, 0.7), (-1.2, 0.3), (1.6, 0.6), (4, 1.0)), power=0.5)
    day(0.7, 3.6, (-0.5, -1.0, 1.1))
