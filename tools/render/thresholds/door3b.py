import sys, os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from set import *

random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
DW, DH = 1.05, 2.1
wall = mat("wall", "#f0e2cb", tex="plaster-painted", tile=1.6, bump=0.25)
green = mat("green", "#5d7a66", 0.42, noise=60, bump=0.05, coat=0.15)
rail = mat("rail", "#efe6d6", 0.4, coat=0.2)
floor = mat("floor", "#d9b48c", tex="oak-warm", tile=2.2, bump=0.35)
leaf = mat("leaf", "#33383a", 0.34, coat=0.35, noise=90, bump=0.04)
frame = mat("frame", "#23282a", 0.4, coat=0.25)
steel = mat("steel", "#c9ccc6", 0.24, 1)
gold = mat("gold", "#f2b53a", 0.28, 1)
brass = mat("brass", "#b98a3c", 0.3, 1)
dark = mat("dark", "#121518", 0.5)
coir = mat("coir", "#c9965e", 0.95, noise=420, bump=1)
inkm = mat("ink", "#1c2233", 0.9)
paper = mat("paper", "#ffd75e", 0.8)
tape = mat("tape", "#e8e2d2", 0.5)
pen = mat("pen", "#1b2748", 0.8)
card = mat("card", "#b98a5c", 0.8, noise=30, bump=0.08)
terra = mat("terra", "#b9603c", 0.75, noise=40, bump=0.1)
soil = mat("soil", "#33241a", 0.95, noise=90, bump=1)
leafg = mat("leafg", "#4d7a3f", 0.5)
leafb = mat("leafb", "#a88a45", 0.7)
glow = mat("glow", "#ffd9a0", emit=("#ffc37a", 22))
white = mat("white", "#f4f1ea", 0.35, coat=0.4)
red = mat("red", "#c8402f", 0.55, sheen=0.3)
wood = mat("wood", "#8a5a35", 0.45, coat=0.3)
blue = mat("blue", "#2f5fb0", 0.5)


# the wall, round the doorways
def wallwith(holes, x0=-4, x1=4, top=3.6):
    xs = [x0] + [e for h in holes for e in (h - DW / 2 - 0.05, h + DW / 2 + 0.05)] + [x1]
    for a, b in zip(xs[::2], xs[1::2]):
        box(((a + b) / 2, 0.1, top / 2), (b - a, 0.2, top), wall, 0)
        box(((a + b) / 2, -0.012, 0.56), (b - a, 0.03, 1.12), green, 0.002)
        box(((a + b) / 2, -0.03, 1.135), (b - a, 0.06, 0.05), rail, 0.012)
        box(((a + b) / 2, -0.02, 0.07), (b - a, 0.045, 0.14), rail, 0.008)
        n = max(1, round((b - a) / 0.46))
        s = (b - a) / n
        for i in range(n):
            cx = a + (i + 0.5) * s
            if s > 0.2:
                for q in (-1, 1):
                    box(
                        (cx + q * (s / 2 - 0.055), -0.032, 0.62), (0.014, 0.018, 0.82), green, 0.006
                    )
                for q in (0.21, 1.03):
                    box((cx, -0.032, q), (s - 0.11, 0.018, 0.014), green, 0.006)
    for h in holes:
        box((h, 0.1, (DH + 0.05 + top) / 2), (DW + 0.1, 0.2, top - DH - 0.05), wall, 0)


wallwith([0, 2.62])
box((0, -3, -0.05), (9, 6.4, 0.1), floor, 0)
box((0, 0.6, -0.05), (3, 1.2, 0.1), floor, 0)
for h, plate in ((0, "3B"), (2.62, "3C")):
    for q in (-1, 1):
        box((h + q * (DW / 2 + 0.028), 0.02, DH / 2 + 0.01), (0.056, 0.16, DH + 0.02), frame, 0.008)
    box((h, 0.02, DH + 0.03), (DW + 0.112, 0.16, 0.056), frame, 0.008)
    box((h, 0.02, 0.006), (DW, 0.17, 0.012), brass, 0.004)
    gap = 0.022 if h == 0 else 0.004
    box((h, 0.05, (DH + gap) / 2), (DW - 0.006, 0.055, DH - gap), leaf, 0.005)
    box((h + DW * 0.36, -0.035, DH * 0.47), (0.032, 0.032, 0.62), steel, 0.014)
    for q in (-0.24, 0.24):
        box((h + DW * 0.36, -0.005, DH * 0.47 + q), (0.02, 0.06, 0.02), steel, 0.006)
    box((h, 0.017, 1.62), (0.25, 0.012, 0.17), dark, 0.01)
    text(plate, (h, 0.008, 1.62), 0.125, gold, depth=0.004)
    lathe([(0, 0.004), (0.011, 0.004), (0.017, 0)], (h, 0.02, 1.44), steel, rot=(math.pi / 2, 0, 0))
box((0, 0.32, 0.012), (DW, 0.02, 0.024), glow, 0)
area((0, 0.2, 0.012), (0, -1, 0.0), DW, 9, "#ffb562", 0.02)
box((0, 1.0, 1.2), (3, 0.02, 2.6), dark, 0)
# a note on the door, taped on a slant
n = box((-0.2, 0.019, 1.27), (0.2, 0.0016, 0.2), paper, 0, rot=(0, math.radians(-5), 0))
text(
    "whose\nturn\nis it?",
    (-0.2, 0.0165, 1.262),
    0.054,
    pen,
    "baloo",
    rot=(math.pi / 2, math.radians(-5), 0),
    depth=0.0002,
)
box((-0.206, 0.0165, 1.37), (0.07, 0.001, 0.024), tape, 0, rot=(0, math.radians(8), 0))
# the mat, and what it thinks of you
box((0, -0.42, 0.011), (0.86, 0.5, 0.022), coir, 0.008)
text("OH. YOU.", (0, -0.43, 0.0235), 0.142, inkm, rot=(0, 0, 0), depth=0.0006)
# everybody's shoes: their own, off their own feet
S = 1.12
L, R = pair("nightowl", S)
put(L, -0.6, -0.52, -8)
put(R, -0.44, -0.5, 6)
L, R = pair("gymbro", S)
put(L, 0.42, -0.86, 38)
put(R, 0.68, -0.62, -24)
L, R = pair("influencer", S)
put(L, -0.36, -1.02, 20)
put(R, -0.62, -1.0, -14)
L, R = pair("billpayer", S)
put(L, 0.86, -0.24, 2)
put(R, 1.0, -0.24, 1)
L, R = pair("banker", S)
put(L, 1.2, -0.24, 3)
put(R, 1.34, -0.25, -2)
L, R = pair("meterreader", S)
put(L, -1.12, -0.3, -12)
put(R, -0.94, -0.32, 9)
VISITOR = sys.argv[5] if len(sys.argv) > 5 else None
if VISITOR == "cat":
    # Tuesday, who has decided where she lives
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{WORK}/tuesday.glb")
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    cat = max((o for o in new if o.type == "MESH"), key=lambda o: len(o.data.vertices))
    for o in new:
        if o.type == "MESH" and o is not cat:
            o.hide_render = True
    posed = cat.evaluated_get(bpy.context.evaluated_depsgraph_get())
    corners = [posed.matrix_world @ v.co for v in posed.data.vertices]
    tall = max(v.z for v in corners) - min(v.z for v in corners)
    hold = link(bpy.data.objects.new("cat", None))
    for o in new:
        if o.parent is None:
            o.parent = hold
    hold.scale = (0.29 / tall,) * 3
    hold.location = (0.08, -1.22, -min(v.z for v in corners) * 0.29 / tall)
    hold.rotation_euler = (0, 0, 0.35)
elif VISITOR == "pizza":
    lid = mat("lid", "#e9dcc3", 0.85, noise=30, bump=0.1)
    crust = mat("crust", "#d08a3e", 0.75, noise=60, bump=0.3)
    cheese = mat("cheese", "#f6c859", 0.4, noise=50, bump=0.3, coat=0.3)
    slice_red = mat("pepper", "#b23a2e", 0.45, coat=0.3)
    turn = 0.2
    box((0.1, -1.12, 0.02), (0.52, 0.46, 0.04), lid, 0.004, (0, 0, turn))
    box((0.055, -0.94, 0.09), (0.52, 0.01, 0.2), lid, 0.002, (-0.95, 0, turn))
    lathe(
        [(0, 0), (0.2, 0), (0.2, 0.012), (0, 0.014)],
        (0.1, -1.12, 0.042),
        mat("grease", "#d8bd8d", 0.5),
    )
    o = lathe(
        [(0, 0), (0.19, 0), (0.205, 0.018), (0.19, 0.03), (0.175, 0.018), (0, 0.016)],
        (0.1, -1.12, 0.05),
        crust,
        seg=48,
    )
    # one slice left, and it is the small one
    import bmesh as bm_

    b = bm_.new()
    b.from_mesh(o.data)
    gone = [
        v for v in b.verts if not -2.35 < math.atan2(v.co.y, v.co.x) < -1.05 and v.co.length > 0.02
    ]
    bm_.ops.delete(b, geom=gone, context="VERTS")
    b.to_mesh(o.data)
    b.free()
    o.data.materials[0] = cheese
    for a, r in ((-1.62, 0.09), (-1.85, 0.145), (-1.5, 0.155)):
        lathe(
            [(0, 0), (0.022, 0), (0.022, 0.006), (0, 0.007)],
            (0.1 + r * math.cos(a), -1.12 + r * math.sin(a), 0.068),
            slice_red,
            seg=20,
        )
else:
    L, R = pair("musician", S)
    put(R, 0.12, -1.16, 62, -84, 0.052)
    bpy.data.objects.remove(L)
# a parcel nobody has admitted to, and milk
box((-0.93, -0.2, 1.2), (0.001, 0.001, 0.001), card, 0)
box((-1.62, -0.25, 0.17), (0.5, 0.34, 0.34), card, 0.008, rot=(0, 0, 0.12))
box((-1.62, -0.25, 0.341), (0.07, 0.345, 0.002), tape, 0, rot=(0, 0, 0.12))
box((-1.57, -0.27, 0.43), (0.34, 0.26, 0.17), card, 0.007, rot=(0, 0, -0.16))
box((-1.57, -0.27, 0.516), (0.05, 0.262, 0.002), tape, 0, rot=(0, 0, -0.16))


# a plant doing its best
def plant(x, y, s, sad):
    lathe(
        [
            (0, 0),
            (0.1, 0),
            (0.105, 0.01),
            (0.135, 0.2),
            (0.15, 0.2),
            (0.15, 0.245),
            (0.13, 0.245),
            (0.125, 0.21),
            (0, 0.21),
        ],
        (x, y, 0),
        terra,
    )
    lathe([(0, 0.212), (0.126, 0.21)], (x, y, 0.004), soil)
    for i in range(26 if not sad else 15):
        a = random.uniform(0, math.tau)
        L = random.uniform(0.38, 0.75) * s
        droop = random.uniform(0.5, 1.0) if sad else random.uniform(0.12, 0.42)
        w = random.uniform(0.028, 0.05)
        v = []
        f = []
        N = 9
        for k in range(N + 1):
            t = k / N
            r = L * (t * 0.25 + droop * t * t * 0.62)
            z = 0.2 + L * (t * (1.05 - 0.2 * droop) - droop * t * t * 0.95)
            ww = w * math.sin(math.pi * min(1, t * 0.93 + 0.07)) ** 0.8
            for q in (-1, 0, 1):
                v.append(
                    (
                        x + math.cos(a) * r - math.sin(a) * ww * q,
                        y + math.sin(a) * r + math.cos(a) * ww * q,
                        max(0.015, z + (abs(q) * 0.008)),
                    )
                )
        for k in range(N):
            for q in (0, 1):
                b = k * 3 + q
                f.append((b, b + 1, b + 4, b + 3))
        me = bpy.data.meshes.new("l")
        me.from_pydata(v, [], f)
        me.materials.append(leafb if sad and random.random() < 0.55 else leafg)
        for p in me.polygons:
            p.use_smooth = True
        o = link(bpy.data.objects.new("l", me))
        o.modifiers.new("u", "SUBSURF").levels = 1


plant(-0.86, -0.02 - 0.16, 0.0001, True) if False else None
plant(1.72, -0.24, 1.15, False)
plant(-2.12, -0.3, 1.2, True)
box((2.62, -0.4, 0.01), (0.8, 0.46, 0.02), mat("mat2", "#5a6470", 0.95, noise=300, bump=0.8), 0.008)
# the light, the bell, the umbrella
lathe(
    [(0, 0), (0.05, 0), (0.055, 0.02), (0.02, 0.03), (0.018, 0.09)],
    (-0.92, 0, 1.98),
    brass,
    rot=(math.pi / 2, 0, 0),
)
lathe(
    [
        (
            0.092 * math.cos(t / 16 * math.pi - math.pi / 2),
            0.092 * math.sin(t / 16 * math.pi - math.pi / 2),
        )
        for t in range(17)
    ],
    (-0.92, -0.15, 1.98),
    mat("globe", "#fff1d8", 0.3, emit=("#ffc98a", 2.4)),
)
area((-0.92, -0.3, 1.98), (-0.92, 0, 1.4), 0.12, 5, "#ffbe78")
box((0.72, -0.012, 1.36), (0.085, 0.026, 0.13), steel, 0.012)
lathe(
    [(0, 0.012), (0.018, 0.012), (0.022, 0)], (0.72, -0.025, 1.345), gold, rot=(math.pi / 2, 0, 0)
)


def brolly(x, y, lean):
    from mathutils import Matrix

    v = []
    f = []
    N = 48
    prof = [
        (0.006, 0.0),
        (0.012, 0.06),
        (0.03, 0.2),
        (0.043, 0.4),
        (0.047, 0.56),
        (0.036, 0.68),
        (0.02, 0.75),
        (0.012, 0.78),
    ]
    for r, z in prof:
        for i in range(N):
            a = i / N * math.tau
            p = abs(((i / N * 8 + z * 1.3) % 1) - 0.5) * 2
            q = r * (0.62 + 0.5 * p) if 0.03 < z < 0.76 else r
            v.append((q * math.cos(a), q * math.sin(a), z))
    for j in range(len(prof) - 1):
        for i in range(N):
            f.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
    me = bpy.data.meshes.new("b")
    me.from_pydata(v, [], f)
    me.materials.append(red)
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new("b", me))
    c = bpy.data.curves.new("h", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = 0.011
    c.bevel_resolution = 6
    c.materials.append(wood)
    sp = c.splines.new("NURBS")
    pts = [
        (0, 0, 0.76),
        (0, 0, 0.86),
        (0, 0, 0.95),
        (0.005, 0, 1.02),
        (0.045, 0, 1.05),
        (0.085, 0, 1.02),
        (0.088, 0, 0.97),
    ]
    sp.points.add(len(pts) - 1)
    sp.use_endpoint_u = True
    for q, p in zip(sp.points, pts):
        q.co = (*p, 1)
    h = link(bpy.data.objects.new("h", c))
    strap = lathe([(0.043, 0.5), (0.0445, 0.5), (0.0445, 0.53), (0.043, 0.53)], (0, 0, 0), dark)
    for k in (o, h, strap):
        k.location = (x, y, 0)
        k.rotation_euler = (math.radians(-9), math.radians(lean), math.radians(25))


brolly(-1.2, -0.24, 3)
# late sun through the stair window: its bars fall across the wall
D = (-0.86, -0.95, 0.58)


def bar(x, z, w, h):
    k = 2.6
    from mathutils import Vector

    d = Vector(D)
    p = Vector((x, 0, z)) + d * k
    o = box(tuple(p), (w, 0.03, h), dark, 0)
    o.visible_camera = o.visible_diffuse = o.visible_glossy = False


for x in (-1.2, -0.52, 0.16, 0.84):
    bar(x, 1.6, 0.055, 3)
for z in (0.55, 1.3, 2.05):
    bar(-0.2, z, 2.4, 0.05)
for x, w in ((-3.9, 5.3), (3.9, 6.0)):
    bar(x, 1.6, w, 4.5)
bar(0, 3.6, 4, 2.2)
bar(0, -0.75, 4, 1.2)
bar(0, -2.6, 16, 3.4)
o = box((0, -2.5, 0.4), (12, 1.75, 0.02), dark, 0)
o.visible_camera = o.visible_diffuse = o.visible_glossy = False
sun(D, 11, "#ffc98c", 1.0)
sky("#8fa6d0", 0.75)
area((0.5, -2.2, 0.9), (0.12, -1.16, 0.05), 0.5, 7, "#ffe2bd").visible_camera = False
for at, p, c in (((1.6, -2.3, 2.95), 70, "#b4c8ee"), ((-1.8, -2.3, 2.95), 44, "#b4c8ee")):
    area(at, (at[0] * 0.4, 0, 1), 1.8, p, c).visible_camera = False
shoot(
    sys.argv[2],
    float(sys.argv[1]),
    int(sys.argv[3]),
    threads=int(sys.argv[4]),
    spot=VISITOR is not None,
)
