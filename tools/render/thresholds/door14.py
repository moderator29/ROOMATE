import sys, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set import *
import bits

random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
OW, DH = 1.46, 2.3  # two leaves, .85 each
wall = mat("wall", "#f0e2cb", tex="plaster-painted", tile=1.6, bump=0.25)
green = mat("green", "#5d7a66", 0.42, noise=60, bump=0.05, coat=0.15)
rail = mat("rail", "#efe6d6", 0.4, coat=0.2)
floor = mat("floor", "#cfc6b6", tex="terrazzo-speckled", tile=0.75, bump=0.03)
leaf = mat("leaf", "#33383a", 0.34, coat=0.35, noise=90, bump=0.04)
frame = mat("frame", "#23282a", 0.4, coat=0.25)
steel = mat("steel", "#c9ccc6", 0.24, 1)
gold = mat("gold", "#f2b53a", 0.28, 1)
brass = mat("brass", "#b98a3c", 0.3, 1)
dark = mat("dark", "#121518", 0.5)
coir = mat("coir", "#8d6a48", 0.95, noise=420, bump=1)
inkm = mat("ink", "#1c2233", 0.9)
card = mat("card", "#b98a5c", 0.8, noise=30, bump=0.08)
tape = mat("tape", "#e8e2d2", 0.5)
cork = mat("cork", "#c39a6b", 0.95, noise=160, bump=0.6)
wood = mat("wood", "#8a5a35", 0.45, coat=0.3)
bits.red = mat("blueb", "#2c4f9a", 0.55, sheen=0.3)
bits.wood = wood
bits.dark = dark
bits.terra = mat("terra", "#b9603c", 0.75, noise=40, bump=0.1)
bits.soil = mat("soil", "#33241a", 0.95, noise=90, bump=1)
bits.leafg = mat("leafg", "#4d7a3f", 0.5)
bits.leafb = mat("leafb", "#a88a45", 0.7)
glass = mat("glass", "#ffffff", 0.02)
b = glass.node_tree.nodes["Principled BSDF"]
b.inputs["Transmission Weight"].default_value = 1
b.inputs["IOR"].default_value = 1.1
H = OW / 2 + 0.07
for a, b2 in ((-4, -H), (H, 4)):
    c = (a + b2) / 2
    w = b2 - a
    box((c, 0.1, 1.8), (w, 0.2, 3.6), wall, 0)
    box((c, -0.012, 0.56), (w, 0.03, 1.12), green, 0.002)
    box((c, -0.03, 1.135), (w, 0.06, 0.05), rail, 0.012)
    box((c, -0.02, 0.07), (w, 0.045, 0.14), rail, 0.008)
    n = round(w / 0.46)
    s = w / n
    for i in range(n):
        cx = a + (i + 0.5) * s
        for q in (-1, 1):
            box((cx + q * (s / 2 - 0.055), -0.032, 0.62), (0.014, 0.018, 0.82), green, 0.006)
        for q in (0.21, 1.03):
            box((cx, -0.032, q), (s - 0.11, 0.018, 0.014), green, 0.006)
box((0, 0.1, 3.3), (H * 2, 0.2, 0.86), wall, 0)
box((0, -3, -0.05), (9, 6.4, 0.1), floor, 0)
box((0, 0.5, -0.05), (4, 1.0, 0.1), mat("step", "#b9b3a6", 0.8, noise=40), 0)
for q in (-1, 1):
    box((q * (OW / 2 + 0.035), 0.02, 1.43), (0.07, 0.17, 2.86), frame, 0.008)
# Between the uprights, not across them: two faces in one plane come out black.
box((0, 0.02, DH + 0.03), (OW, 0.17, 0.06), frame, 0.008)
box((0, 0.02, 2.83), (OW, 0.17, 0.06), frame, 0.008)
box((0, 0.03, 2.57), (OW, 0.012, 0.46), glass, 0).visible_shadow = False
for q in (-0.3, 0.3):
    box((q * OW * 0.56, 0.02, 2.57), (0.03, 0.07, 0.46), frame, 0.006)
text("14", (0, 0.012, 2.57), 0.3, gold, depth=0.006)
box((0, 0.02, 0.006), (OW, 0.17, 0.012), brass, 0.004)
for q in (-1, 1):
    c = q * OW / 4
    w = OW / 2 - 0.006
    y = 0.05
    for e in (-1, 1):
        box((c + e * (w / 2 - 0.055), y, DH / 2), (0.11, 0.055, DH - 0.012), leaf, 0.006)
    for z, h in ((DH - 0.07, 0.13), (0.17, 0.33), (0.95, 0.09)):
        box((c, y, z), (w - 0.22, 0.055, h), leaf, 0.006)
    box((c, y, 1.3), (w - 0.2, 0.012, 1.95), glass, 0).visible_shadow = False
    box((q * 0.1, -0.03, 1.12), (0.03, 0.03, 0.5), steel, 0.013)
    for e in (-0.2, 0.2):
        box((q * 0.1, 0.0, 1.12 + e), (0.018, 0.06, 0.018), steel, 0.005)
# the street outside: the game's own, a little out of focus, with two of them waiting
sk = bpy.data.materials.new("sk")
sk.use_nodes = True
t = sk.node_tree
t.nodes.clear()
o = t.nodes.new("ShaderNodeOutputMaterial")
e = t.nodes.new("ShaderNodeEmission")
im = t.nodes.new("ShaderNodeTexImage")
im.image = bpy.data.images.load(WORK + "/row.png")
im.extension = "EXTEND"
e.inputs[1].default_value = 1.5
t.links.new(im.outputs[0], e.inputs[0])
t.links.new(e.outputs[0], o.inputs[0])
me = bpy.data.meshes.new("row")
k = 5.3 / 900
x0 = -540 * k
me.from_pydata(
    [(x0, 3, -0.76), (x0 + 1600 * k, 3, -0.76), (x0 + 1600 * k, 3, 4.54), (x0, 3, 4.54)],
    [],
    [(0, 1, 2, 3)],
)
uv = me.uv_layers.new()
[setattr(uv.data[n], "uv", c) for n, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
me.materials.append(sk)
link(bpy.data.objects.new("row", me)).visible_shadow = False
# the pigeonholes, one of them losing the battle
px, pz = -1.95, 1.72
box((px, -0.07, pz), (1.36, 0.16, 0.94), wood, 0.01)
paper = [
    mat("p%d" % i, c, 0.85) for i, c in enumerate(["#f6f1e4", "#cfdcef", "#f4d98a", "#e9b9a8"])
]
for r in range(3):
    for c in range(4):
        x = px - 0.495 + c * 0.33
        z = pz - 0.29 + r * 0.29
        box((x, -0.146, z), (0.29, 0.02, 0.25), dark, 0.006)
        n = [2, 1, 3, 2, 9, 1, 0, 2, 1, 2, 1, 0][r * 4 + c]
        for k in range(n):
            box(
                (
                    x + random.uniform(-0.03, 0.03),
                    -0.17 - (k * 0.006 if n > 5 else 0),
                    z - 0.08 + k * (0.022 if n > 5 else 0.03),
                ),
                (0.2, 0.09 + random.random() * 0.05, 0.006),
                random.choice(paper),
                0,
                rot=(random.uniform(-0.1, 0.25), random.uniform(-0.16, 0.16), 0),
            )
        text(
            ["3A", "3B", "3C", "2A", "1A", "1B", "2B", "2C", "4A", "4B", "4C", "5"][r * 4 + c],
            (x, -0.165, z - 0.112),
            0.034,
            gold,
            depth=0.001,
        )
for k, (x, y, a) in enumerate([(-2.25, -0.36, 0.4), (-2.05, -0.5, -0.5), (-1.8, -0.3, 1.1)]):
    box((x, y, 0.005 + k * 0.001), (0.23, 0.13, 0.004), paper[k], 0, rot=(0, 0, a))
# the noticeboard
nx = 1.95
box((nx, -0.02, 1.74), (1.2, 0.04, 0.8), wood, 0.01)
box((nx, -0.036, 1.74), (1.12, 0.03, 0.72), cork, 0.004)


def note(x, z, w, h, m, a, s, sz):
    r = math.radians(a)
    box((x, -0.0535, z), (w, 0.0014, h), m, 0, rot=(0, r, 0))
    text(s, (x, -0.0555, z - 0.005), sz, inkm, "baloo", rot=(math.pi / 2, r, 0), depth=0.0002)
    lathe(
        [(0, 0.016), (0.011, 0.013), (0.011, 0.004), (0, 0)],
        (x, -0.055, z + h / 2 - 0.02),
        mat("pin", "#c8402f", 0.3),
        rot=(math.pi / 2, 0, 0),
        seg=16,
    )


note(1.63, 1.87, 0.3, 0.32, paper[0], -3, "LOST\n1 sock.\nleft.", 0.056)
note(1.98, 1.68, 0.32, 0.28, paper[2], 2, "FOUND\n11 socks.", 0.056)
note(2.31, 1.9, 0.26, 0.24, paper[1], 5, "lift: soon", 0.045)
note(2.31, 1.56, 0.26, 0.22, paper[3], -4, "bins\nTuesday", 0.052)
box((0, -0.5, 0.011), (1.35, 0.62, 0.022), coir, 0.008)
text(
    "MIND THE WEATHER",
    (0, -0.5, 0.0235),
    0.1,
    inkm,
    rot=(0, 0, math.pi) if False else (0, 0, 0),
    depth=0.0006,
)
bits.plant(1.35, -0.3, 1.3, False)
bits.brolly(-1.12, -0.2, 3)
box((2.55, -0.28, 0.16), (0.55, 0.38, 0.32), card, 0.008, rot=(0, 0, 0.1))
box((2.55, -0.28, 0.321), (0.07, 0.385, 0.002), tape, 0, rot=(0, 0, 0.1))
for w, x, y, t1, x2, y2, t2 in (("gymbro", 1.72, -0.28, 8, 1.92, -0.3, -6),):
    L, R = pair(w, 1.12)
    put(L, x, y, t1)
    put(R, x2, y2, t2)
sun((0.5, 1.3, 0.98), 13, "#ffd39a", 1.0)
sky("#8fa9d8", 0.34)
for at, p in (((-1.8, -2.6, 2.95), 34), ((1.8, -2.6, 2.95), 34)):
    area(at, (at[0] * 0.5, 0, 1.2), 1.8, p, "#ffe9cf").visible_camera = False
o = area((0, 0.5, 1.4), (0, -2, 0.6), 1.5, 16, "#e6f0ff", 2)
o.visible_camera = o.visible_transmission = o.visible_glossy = False
VISITOR = sys.argv[5] if len(sys.argv) > 5 else None
if VISITOR == "duck":
    # somebody minded the weather
    wet = mat("wet", "#9db9c9", 0.12)
    for k, (x, y, r, w) in enumerate(
        ((0.02, -1.15, 0.27, 1.25), (0.22, -1.2, 0.17, 1.4), (-0.2, -1.12, 0.15, 1.3))
    ):
        top = 0.004 + k * 0.0004
        lathe([(0, top), (r * 0.9, top), (r, 0)], (x, y, 0), wet).scale.x = w
    bits.duck(0.06, -1.12, 0.95, 0.3)
shoot(
    sys.argv[2],
    float(sys.argv[1]),
    int(sys.argv[3]),
    threads=int(sys.argv[4]),
    spot=VISITOR is not None,
)
