"""Shared pieces for the threshold stills. Metres; the wall is y=0, the camera looks along +y."""

import math, os, random

import bpy
import bmesh  # only exists once bpy is loaded
from look import ROOT, WORK, shoes

TEX = f"{ROOT}/apps/client/public/assets/textures/pbr/"


def rgb(h, a=1):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (a,)


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def mat(
    name,
    col="#808080",
    rough=0.6,
    metal=0,
    emit=None,
    tex=None,
    tile=2.0,
    bump=0.3,
    tint=1,
    coat=0,
    noise=0,
    sheen=0,
):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(col)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Sheen Weight"].default_value = sheen
    if emit:
        b.inputs["Emission Color"].default_value = rgb(emit[0])
        b.inputs["Emission Strength"].default_value = emit[1]
    if tex:
        g = t.nodes.new("ShaderNodeNewGeometry")
        mp = t.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1 / tile,) * 3
        t.links.new(g.outputs["Position"], mp.inputs["Vector"])

        def img(k, cs):
            n = t.nodes.new("ShaderNodeTexImage")
            n.image = bpy.data.images.load(f"{TEX}{tex}/1k/{k}.webp", check_existing=True)
            n.image.colorspace_settings.name = cs
            n.projection = "BOX"
            n.projection_blend = 0.1
            t.links.new(mp.outputs[0], n.inputs[0])
            return n

        files = os.listdir(f"{TEX}{tex}/1k")
        pick = lambda *ks: next(
            (f[:-5] for f in files for k in ks if k in f and f.endswith(".webp")), None
        )
        c = img(pick("color", "albedo", "diff"), "sRGB")
        mx = t.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.blend_type = "MULTIPLY"
        mx.inputs[0].default_value = tint
        t.links.new(c.outputs[0], mx.inputs[6])
        mx.inputs[7].default_value = rgb(col)
        t.links.new(mx.outputs[2], b.inputs["Base Color"])
        r = img(pick("orm", "rough"), "Non-Color")
        s = t.nodes.new("ShaderNodeSeparateColor")
        t.links.new(r.outputs[0], s.inputs[0])
        t.links.new(s.outputs[1], b.inputs["Roughness"])
        bp = t.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.004
        t.links.new(c.outputs[0], bp.inputs["Height"])
        t.links.new(bp.outputs[0], b.inputs["Normal"])
    elif noise:
        n = t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = noise
        n.inputs["Detail"].default_value = 6
        bp = t.nodes.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.006
        t.links.new(n.outputs[0], bp.inputs["Height"])
        t.links.new(bp.outputs[0], b.inputs["Normal"])
    return m


def box(at, size, m, bev=0.006, rot=(0, 0, 0), name="box"):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bev:
        bmesh.ops.bevel(
            bm,
            geom=bm.edges[:],
            offset=min(bev, min(size) * 0.45),
            segments=3,
            profile=0.7,
            affect="EDGES",
        )
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = bev > 0
    o = link(bpy.data.objects.new(name, me))
    o.location = at
    o.rotation_euler = rot
    return o


def lathe(profile, at, m, seg=48, rot=(0, 0, 0)):
    me = bpy.data.meshes.new("lathe")
    v = []
    f = []
    n = len(profile)
    for i in range(seg):
        a = i / seg * math.tau
        for r, z in profile:
            v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        for j in range(n - 1):
            a, b = i * n + j, ((i + 1) % seg) * n + j
            f.append((a, b, b + 1, a + 1))
    me.from_pydata(v, [], f)
    me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new("lathe", me))
    o.location = at
    o.rotation_euler = rot
    return o


def text(s, at, size, m, font="wide", rot=(math.pi / 2, 0, 0), depth=0.002, align="CENTER"):
    c = bpy.data.curves.new("t", "FONT")
    c.body = s
    c.size = size
    c.extrude = depth
    c.align_x = align
    c.align_y = "CENTER"
    c.space_line = 0.95
    c.font = bpy.data.fonts.load(f"{WORK}/{font}.ttf", check_existing=True)
    c.materials.append(m)
    o = link(bpy.data.objects.new("t", c))
    o.location = at
    o.rotation_euler = rot
    return o


def pair(who, scale=1.0, cut=0.098):
    """One roommate's own shoes, left and right, each standing on the floor about its own middle."""
    me, w = shoes(who)
    z0 = min(v.co.z for v in me.vertices)
    H = max(v.co.z for v in me.vertices) - z0
    out = []
    for side in (-1, 1):
        m = me.copy()
        bm = bmesh.new()
        bm.from_mesh(m)
        bm.verts.ensure_lookup_table()
        keep = []
        bmesh.ops.delete(
            bm,
            geom=[v for v in bm.verts if v.co.x * side < 0 or v.co.z > z0 + H * 0.2],
            context="VERTS",
        )
        bmesh.ops.bisect_plane(
            bm,
            geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
            plane_co=(0, 0, z0 + H * cut),
            plane_no=(0, 0, 1),
            clear_outer=True,
        )
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=H * 1e-4)
        seen = set()
        isl = []
        for v in bm.verts:
            if v in seen:
                continue
            st = [v]
            one = []
            seen.add(v)
            while st:
                x = st.pop()
                one.append(x)
                for e in x.link_edges:
                    y = e.other_vert(x)
                    if y not in seen:
                        seen.add(y)
                        st.append(y)
            isl.append(one)
        main = max(isl, key=len)
        bx = [min(v.co.x for v in main), max(v.co.x for v in main)]
        by = [min(v.co.y for v in main), max(v.co.y for v in main)]
        inside = (
            lambda i: bx[0] - 1e-3 <= sum(v.co.x for v in i) / len(i) <= bx[1] + 1e-3
            and by[0] - 1e-3 <= sum(v.co.y for v in i) / len(i) <= by[1] + 1e-3
        )
        bmesh.ops.delete(bm, geom=[v for i in isl if not inside(i) for v in i], context="VERTS")
        cx = sum(v.co.x for v in bm.verts) / len(bm.verts)
        cy = sum(v.co.y for v in bm.verts) / len(bm.verts)
        for v in bm.verts:
            v.co.x -= cx
            v.co.y -= cy
            v.co.z -= z0
        bmesh.ops.scale(bm, vec=(scale / H,) * 3, verts=bm.verts)
        bm.to_mesh(m)
        bm.free()
        for p in m.polygons:
            p.use_smooth = True
        for mm in m.materials:
            b = mm.node_tree.nodes.get("Principled BSDF")
            if b:
                b.inputs["Metallic"].default_value = 0
        o = link(bpy.data.objects.new(who, m))
        sol = o.modifiers.new("s", "SOLIDIFY")
        sol.thickness = 0.006
        sol.offset = -1
        out.append(o)
    return out


def put(o, x, y, turn=0, roll=0, z=0, tilt=0):
    o.location = (x, y, z)
    o.rotation_euler = (math.radians(tilt), math.radians(roll), math.radians(turn))


def area(at, to, size, power, col, sy=None):
    from mathutils import Vector

    l = bpy.data.lights.new("a", "AREA")
    l.size = size
    l.energy = power
    l.color = rgb(col)[:3]
    if sy:
        l.shape = "RECTANGLE"
        l.size_y = sy
    o = link(bpy.data.objects.new("a", l))
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o


def sun(frm, power, col, angle=1.2):
    from mathutils import Vector

    l = bpy.data.lights.new("s", "SUN")
    l.energy = power
    l.color = rgb(col)[:3]
    l.angle = math.radians(angle)
    o = link(bpy.data.objects.new("s", l))
    o.rotation_euler = (-Vector(frm)).to_track_quat("-Z", "Y").to_euler()
    return o


def sky(col, power):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    n = w.node_tree.nodes["Background"]
    n.inputs[0].default_value = rgb(col)
    n.inputs[1].default_value = power


# The patch of floor before every door where the joke changes from day to day:
# left, top, width, height as shares of the picture. `THRESHOLD_VISITOR` in content.
SPOT = (0.34, 0.79, 0.32, 0.19)
VIEW = (5.6667, 3.4)  # what the picture covers on the wall, in metres


def shoot(out, share=1.0, samples=64, eye=1.35, back=4.8, low=-0.72, threads=2, spot=False):
    """Front on, with the lens shifted, so upright edges stay upright and the door is a true rectangle."""
    sc = bpy.context.scene
    c = bpy.data.cameras.new("c")
    o = link(bpy.data.objects.new("c", c))
    sc.camera = o
    o.location = (0, -back, eye)
    o.rotation_euler = (math.pi / 2, 0, 0)
    c.sensor_width = 36
    c.lens = 36 * back / VIEW[0]
    c.shift_y = (low + VIEW[1] / 2 - eye) / VIEW[0]
    r = sc.render
    r.engine = "CYCLES"
    r.resolution_x = 2400
    r.resolution_y = 1440
    r.resolution_percentage = int(100 * share)
    r.threads_mode = "FIXED"
    r.threads = threads
    if spot:
        x, y, w, h = SPOT
        r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_max_x = x, x + w
        r.border_min_y, r.border_max_y = 1 - y - h, 1 - y
    y = sc.cycles
    y.samples = samples
    y.use_denoising = True
    y.max_bounces = 6
    y.use_adaptive_sampling = True
    r.use_persistent_data = False
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    r.filepath = out
    bpy.ops.render.render(write_still=True)
