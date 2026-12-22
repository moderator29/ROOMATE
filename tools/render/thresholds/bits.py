"""The umbrella and the plant that both doors have. The scene sets their materials."""

from set import *

red = wood = dark = terra = soil = leafg = leafb = None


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
