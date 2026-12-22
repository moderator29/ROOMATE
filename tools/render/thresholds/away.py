"""The doors away from home: galleria, station, airport, quay, coast,
and hall, the ordinary doors for anywhere with none of its own.

python away.py <door> <share> <out.png> <samples> <threads> [visitor]

All five stand in the same opening as Number 14's street door, so they share
its numbers in `thresholds.ts`. Behind each is the game's own still of the
place, with two of them already there.
"""

import sys

from set import *
import bits

DOOR_W, DOOR_H = 1.46, 2.3
STILLS = f"{ROOT}/apps/client/public/media/stills"


def ring(at, big, small, m, rot=(0, 0, 0), squash=1.0):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=big,
        minor_radius=small,
        major_segments=64,
        minor_segments=24,
        location=at,
        rotation=rot,
    )
    o = bpy.context.object
    o.scale.z = squash
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def rod(a, b, r, m):
    from mathutils import Vector

    a, b = Vector(a), Vector(b)
    o = lathe([(0, 0), (r, 0), (r, (b - a).length), (0, (b - a).length)], a, m, seg=20)
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    return o


def bricks(name, col, other, mortar):
    m = mat(name, col, 0.85)
    t = m.node_tree
    g = t.nodes.new("ShaderNodeNewGeometry")
    turn = t.nodes.new("ShaderNodeMapping")
    turn.vector_type = "POINT"
    turn.inputs["Rotation"].default_value = (-math.pi / 2, 0, 0)
    n = t.nodes.new("ShaderNodeTexBrick")
    n.inputs["Color1"].default_value = rgb(col)
    n.inputs["Color2"].default_value = rgb(other)
    n.inputs["Mortar"].default_value = rgb(mortar)
    n.inputs["Scale"].default_value = 1
    n.inputs["Brick Width"].default_value = 0.23
    n.inputs["Row Height"].default_value = 0.077
    n.inputs["Mortar Size"].default_value = 0.006
    n.inputs["Mortar Smooth"].default_value = 0.3
    bump = t.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.6
    bump.inputs["Distance"].default_value = 0.008
    bump.invert = True
    b = t.nodes["Principled BSDF"]
    t.links.new(g.outputs["Position"], turn.inputs["Vector"])
    t.links.new(turn.outputs[0], n.inputs["Vector"])
    t.links.new(n.outputs["Color"], b.inputs["Base Color"])
    t.links.new(n.outputs["Fac"], bump.inputs["Height"])
    t.links.new(bump.outputs[0], b.inputs["Normal"])
    return m


def beyond(still, centre, apart, feet, glow=1.2, lift=0.0, soft=1.2, dusk=0.3):
    """The place through the glass: two raccoons `apart` (shares of the still's width), one a leaf."""
    from PIL import Image, ImageChops, ImageEnhance, ImageFilter

    draft = f"{WORK}/{still}.png"
    picture = Image.open(f"{STILLS}/{still}.webp").convert("RGB")
    # out of focus, calmer than our side, and lit by lamps
    picture = picture.filter(ImageFilter.GaussianBlur(soft * picture.width / 1600))
    picture = ImageEnhance.Contrast(picture).enhance(1.0)
    ImageChops.multiply(picture, Image.new("RGB", picture.size, (255, 236, 208))).save(draft)
    width = 1.2 / apart
    height = width * picture.height / picture.width
    left = -centre * width
    foot = lift - (1 - feet) * height
    m = bpy.data.materials.new("beyond")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    e = t.nodes.new("ShaderNodeEmission")
    i = t.nodes.new("ShaderNodeTexImage")
    i.image = bpy.data.images.load(draft)
    i.extension = "EXTEND"
    e.inputs[1].default_value = glow
    t.links.new(i.outputs[0], e.inputs[0])
    t.links.new(e.outputs[0], out.inputs[0])
    me = bpy.data.meshes.new("beyond")
    y = 2.6
    me.from_pydata(
        [
            (left, y, foot),
            (left + width, y, foot),
            (left + width, y, foot + height),
            (left, y, foot + height),
        ],
        [],
        [(0, 1, 2, 3)],
    )
    uv = me.uv_layers.new()
    for n, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[n].uv = c
    me.materials.append(m)
    link(bpy.data.objects.new("beyond", me)).visible_shadow = False
    for q in (-1, 1):
        shade((q * 0.6, y - 0.12, 0.004), 0.5, 0.42, 0.75)
    # their floor is darker than ours: ours goes down to meet it
    shade((0, y, 0.002), 3.4, 2.6, dusk)


def shade(at, wide, deep, most):
    """The soft dark patch under somebody who is only a picture."""
    m = bpy.data.materials.new("shade")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    where = t.nodes.new("ShaderNodeTexCoord")
    ball = t.nodes.new("ShaderNodeTexGradient")
    ball.gradient_type = "SPHERICAL"
    clear = t.nodes.new("ShaderNodeBsdfTransparent")
    dark = t.nodes.new("ShaderNodeBsdfDiffuse")
    dark.inputs["Color"].default_value = rgb("#1a1310")
    mix = t.nodes.new("ShaderNodeMixShader")
    t.links.new(where.outputs["Object"], ball.inputs["Vector"])
    part = t.nodes.new("ShaderNodeMath")
    part.operation = "MULTIPLY"
    part.inputs[1].default_value = most
    t.links.new(ball.outputs["Fac"], part.inputs[0])
    t.links.new(part.outputs[0], mix.inputs[0])
    t.links.new(clear.outputs[0], mix.inputs[1])
    t.links.new(dark.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], out.inputs[0])
    me = bpy.data.meshes.new("shade")
    me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
    me.materials.append(m)
    o = link(bpy.data.objects.new("shade", me))
    o.location, o.scale = at, (wide, deep, 1)
    o.visible_shadow = False


def reflections():
    """Our side of the glass, seen faintly in it: a tall window behind us, at a slant."""
    m = bpy.data.materials.new("sheen")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    clear = t.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs["Color"].default_value = (0.9, 0.94, 0.92, 1)
    shiny = t.nodes.new("ShaderNodeBsdfGlossy")
    shiny.inputs["Roughness"].default_value = 0.06
    mix = t.nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = 0.1
    t.links.new(clear.outputs[0], mix.inputs[1])
    t.links.new(shiny.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], out.inputs[0])
    box((0, 0.018, DOOR_H / 2), (DOOR_W - 0.02, 0.002, DOOR_H - 0.05), m, 0).visible_shadow = False
    pane = mat("pane", "#ffffff", 0.9, emit=("#dfeaff", 0.95))
    for x, w in ((-1.5, 0.5), (-0.75, 0.75), (1.6, 0.34)):
        o = box((x, -7.5, 1.6), (w, 0.02, 7.0), pane, 0, (0, 0.42, 0))
        o.visible_diffuse = o.visible_shadow = False


def shell(wall, floor, frame):
    """Wall either side of the opening, a floor, and the frame round the leaves."""
    side = DOOR_W / 2 + 0.06
    for q in (-1, 1):
        box((q * (side + 1.6), 0.1, 1.8), (3.2, 0.2, 3.6), wall, 0)
        box(
            (q * (DOOR_W / 2 + 0.03), 0.0, DOOR_H / 2 + 0.03),
            (0.06, 0.24, DOOR_H + 0.06),
            frame,
            0.006,
        )
    box((0, 0.1, DOOR_H + 0.76), (side * 2, 0.2, 1.4), wall, 0)
    # Between the uprights, not across them: two faces in one plane come out black.
    box((0, 0.0, DOOR_H + 0.03), (DOOR_W, 0.24, 0.06), frame, 0.006)
    box((0, -3, -0.05), (9, 6.4, 0.1), floor, 0)
    box((0, 1.4, -0.05), (4, 2.9, 0.1), floor, 0)


def glass_leaves(frame, handle, stile=0.05, rail=0.12):
    glass = mat("glass", "#ffffff", 0.02)
    b = glass.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 1
    b.inputs["IOR"].default_value = 1.1
    for q in (-1, 1):
        c, w, y = q * DOOR_W / 4, DOOR_W / 2 - 0.005, 0.03
        for e in (-1, 1):
            box(
                (c + e * (w / 2 - stile / 2), y, DOOR_H / 2),
                (stile, 0.05, DOOR_H - 0.01),
                frame,
                0.005,
            )
        between = w - 2 * stile
        box((c, y, DOOR_H - stile / 2), (between, 0.05, stile), frame, 0.005)
        box((c, y, rail / 2), (between, 0.05, rail), frame, 0.005)
        box((c, y, DOOR_H / 2), (w - stile, 0.012, DOOR_H - 0.1), glass, 0).visible_shadow = False
        if handle:
            box((q * 0.085, -0.02, 1.1), (0.026, 0.026, 0.62), handle, 0.012)


def lamplight():
    """Warmer in there than out here."""
    o = area((0, 1.3, 2.7), (0, 1.5, 0), 1.6, 16, "#ffc98a")
    o.visible_camera = o.visible_transmission = o.visible_glossy = False


def daylight(colour, power, fill, sky_colour="#8fa9d8", sky_power=0.4, frm=(0.5, 1.3, 0.98)):
    sun(frm, power, colour, 1.0)
    sky(sky_colour, sky_power)
    for q in (-1, 1):
        area((q * 1.8, -2.4, 2.9), (q * 0.7, 0, 1.0), 1.8, fill, "#ffe9cf").visible_camera = False


def ground_plant(x, y, s, tub):
    bits.terra = tub
    bits.soil = mat("soil", "#33241a", 0.95, noise=90, bump=1)
    bits.leafg = mat("leafg", "#4d7a3f", 0.5)
    bits.leafb = mat("leafb", "#a88a45", 0.7)
    bits.plant(x, y, s, False)


VISITOR = sys.argv[6] if len(sys.argv) > 6 else None


def galleria():
    stone = mat("stone", "#f0e4d0", tex="travertine", tile=1.6, bump=0.15)
    timber = mat("timber", "#e2b27c", tex="oak-warm", tile=1.1, bump=0.2)
    floor = mat("floor", "#efe6d8", tex="terrazzo-speckled", tile=0.8, bump=0.02)
    bronze = mat("bronze", "#6b4a2c", 0.32, 0.9)
    gold = mat("gold", "#f2b53a", 0.28, 1)
    navy = mat("navy", "#1f3b4d", 0.8)
    beyond("mall-1280", 0.51, 0.215, 0.996, dusk=0.8)
    shell(stone, floor, bronze)
    glass_leaves(bronze, gold)
    reflections()
    lamplight()
    for q in (-1, 1):
        for k in range(19):
            box((q * (1.46 + k * 0.075), -0.03, 1.34), (0.05, 0.05, 2.68), timber, 0.006)
        box((q * 1.18, -0.05, 1.7), (0.34, 0.02, 1.5), navy, 0.004)
        ring((q * 1.18, -0.065, 2.05), 0.085, 0.012, gold, (math.pi / 2, 0, 0))
        ground_plant(q * 1.95, -0.35, 1.45, mat("tub", "#3b3f42", 0.5, coat=0.3))
    text("THE GALLERIA", (0, -0.012, 2.5), 0.165, gold, depth=0.008)
    paper = mat("paper", "#fbf4e2", 0.9)
    ink = mat("ink", "#1c2233", 0.9)
    box((-0.37, -0.004, 1.62), (0.3, 0.002, 0.24), paper, 0, (0, 0.04, 0))
    text(
        "LOST:\n1 doughnut",
        (-0.37, -0.006, 1.62),
        0.05,
        ink,
        "baloo",
        (math.pi / 2, 0.04, 0),
        0.0003,
    )
    # the doughnut, going nowhere fast
    dough = mat("dough", "#d9964e", 0.7, noise=60, bump=0.15)
    icing = mat("icing", "#f58fb0", 0.22, coat=0.6)
    ring((0.12, -0.75, 0.075), 0.17, 0.082, dough)
    ring((0.12, -0.75, 0.098), 0.17, 0.076, icing, squash=0.92)
    if VISITOR == "bitten":
        # found it
        import bmesh as bm_

        for o in [o for o in bpy.data.objects if o.name.startswith("Torus")]:
            if o.location.y > -0.7:
                continue
            b = bm_.new()
            b.from_mesh(o.data)
            gone = [v for v in b.verts if (v.co.x - 0.15) ** 2 + (v.co.y + 0.12) ** 2 < 0.17**2]
            bm_.ops.delete(b, geom=gone, context="VERTS")
            bm_.ops.holes_fill(b, edges=b.edges, sides=0)
            b.to_mesh(o.data)
            b.free()
        for k in range(16):
            at = (0.3 + random.uniform(-0.1, 0.16), -0.98 + random.uniform(-0.1, 0.08), 0.006)
            bits.ball(at, random.uniform(0.004, 0.011), dough)
    for k in range(46):
        a, r = random.uniform(0, math.tau), random.uniform(0.115, 0.225)
        if (
            VISITOR == "bitten"
            and (r * math.cos(a) - 0.15) ** 2 + (r * math.sin(a) + 0.12) ** 2 < 0.18**2
        ):
            continue
        z = 0.098 + 0.92 * math.sqrt(max(0, 0.076**2 - (r - 0.17) ** 2)) + 0.002
        colour = random.choice(["#fff4d6", "#f2b53a", "#4f8fd6", "#5fae6c", "#c8402f"])
        box(
            (0.12 + r * math.cos(a), -0.75 + r * math.sin(a), z),
            (0.026, 0.008, 0.008),
            mat("sprinkle", colour, 0.5),
            0.003,
            (0, 0, random.uniform(0, 3)),
        )
    daylight("#ffdcae", 11, 46)


def station():
    stone = mat("stone", "#e9e6df", tex="microcement", tile=2.0, bump=0.06)
    floor = mat("floor", "#d6d2c9", tex="terrazzo-white", tile=0.9, bump=0.02)
    soffit = mat("soffit", "#d99a63", tex="oak-warm", tile=1.0, bump=0.2)
    mullion = mat("mullion", "#1d1f22", 0.4, coat=0.3)
    steel = mat("steel", "#e4e6e5", 0.25, 1)
    blue = mat("blue", "#1f3f66", 0.5, coat=0.2)
    white = mat("white", "#ffffff", 0.6, emit=("#ffffff", 0.35))
    amber = mat("amber", "#ffb12e", 0.6, emit=("#ffb12e", 3.2))
    black = mat("black", "#101214", 0.45, coat=0.2)
    beyond("station-1600", 0.4625, 0.195, 0.97, dusk=0.05)
    shell(stone, floor, mullion)
    glass_leaves(mullion, steel)
    reflections()
    lamplight()
    screen = mat("screen", "#16324f", 0.3, coat=0.4, emit=("#1f4c78", 0.5))
    # stone panels and a timber soffit, as the hall has
    for q in (-1, 1):
        for z in (0.88, 1.76):
            box((q * 1.95, -0.002, z), (2.3, 0.012, 0.008), mullion, 0)
        box((q * 1.95, -0.05, 2.62), (2.4, 0.12, 0.14), soffit, 0.004)
    # the board over the doors
    box((0, -0.03, 2.52), (1.5, 0.06, 0.3), black, 0.01)
    text("08:14  Harbour  soonish", (0, -0.065, 2.575), 0.09, amber, depth=0.001)
    text("08:14  Yesterday  on time", (0, -0.065, 2.455), 0.09, amber, depth=0.001)
    for q in (-1, 1):
        box(
            (q * 1.6, -0.22, 0.85),
            (0.8, 0.42, 1.7),
            mat("machine", "#2b2f33", 0.45, coat=0.3),
            0.03,
        )
        box((q * 1.6, -0.435, 1.52), (0.74, 0.02, 0.24), blue, 0.006)
        text("Tickets", (q * 1.6, -0.448, 1.52), 0.1, white, depth=0.001)
        box((q * 1.6, -0.435, 1.08), (0.52, 0.02, 0.46), screen, 0.008)
        text("Ask the\nother one", (q * 1.6, -0.448, 1.08), 0.085, white, depth=0.001)
        box(
            (q * 1.6, -0.44, 0.62),
            (0.4, 0.03, 0.05),
            mat("slot", "#5fd39a", 0.5, emit=("#5fd39a", 2)),
            0.004,
        )
    paper = mat("paper", "#fbf4e2", 0.9)
    ink = mat("ink", "#1c2233", 0.9)
    # one ticket out, chewed
    card = mat("card", "#f4d98a", 0.85)
    me = bpy.data.meshes.new("ticket")
    edge = [(-0.26, -0.13), (0.14, -0.13)]
    edge += [(0.14 + 0.05 * (i % 2) + 0.012 * i, -0.13 + 0.26 * i / 9) for i in range(1, 9)]
    edge += [(0.2, 0.13), (-0.26, 0.13)]
    me.from_pydata([(x, y2, 0.0) for x, y2 in edge], [], [tuple(range(len(edge)))])
    me.materials.append(card)
    o = link(bpy.data.objects.new("ticket", me))
    o.location, o.rotation_euler = (0.05, -0.8, 0.012), (0.03, 0.02, 0.16)
    text(
        "RETURN\nnever" if VISITOR == "return" else "ONE WAY\nmostly",
        (0.0, -0.8, 0.018),
        0.085,
        ink,
        "wide",
        (0.03, 0.02, 0.16),
        0.0004,
    )
    for k in range(7):
        box(
            (0.36 + random.uniform(-0.05, 0.16), -0.78 + random.uniform(-0.14, 0.14), 0.004),
            (0.03, 0.02, 0.002),
            card,
            0,
            (0, 0, k),
        )
    daylight("#fff0da", 8, 62, "#c3d3ec", 0.8)


def airport():
    wall = mat("wall", "#f2f3f1", tex="microcement", tile=2.2, bump=0.08)
    floor = mat("floor", "#f4f2ee", tex="terrazzo-white", tile=1.0, bump=0.02)
    teal = mat("teal", "#0f6d68", 0.4, coat=0.3)
    steel = mat("steel", "#cfd4d6", 0.22, 1)
    white = mat("white", "#ffffff", 0.6, emit=("#ffffff", 0.5))
    navy = mat("navy", "#12203a", 0.5, coat=0.2)
    gold = mat("gold", "#f2b53a", 0.5, emit=("#f2b53a", 0.5))
    beyond("airport-1600", 0.33, 0.24, 0.9)
    shell(wall, floor, steel)
    glass_leaves(steel, teal)
    reflections()
    lamplight()
    box((0, -0.03, 2.52), (1.62, 0.06, 0.3), navy, 0.01)
    text("DEPARTURES", (0.1, -0.065, 2.52), 0.13, white, depth=0.001)
    text(">", (-0.66, -0.065, 2.52), 0.17, gold, depth=0.001)
    for q in (-1, 1):
        box((q * 2.0, -0.012, 0.95), (2.4, 0.02, 0.1), teal, 0.002)
        for x in (1.1, 2.1):
            lathe(
                [
                    (0, 0),
                    (0.15, 0),
                    (0.15, 0.02),
                    (0.03, 0.035),
                    (0.024, 0.9),
                    (0.032, 0.9),
                    (0.032, 0.97),
                    (0, 0.98),
                ],
                (q * x, -0.42, 0),
                steel,
            )
        box((q * 1.6, -0.42, 0.9), (0.95, 0.006, 0.055), teal, 0)
    ground_plant(2.45, -0.75, 1.3, mat("tub", "#d9dcda", 0.5, coat=0.3))
    # nobody's suitcase
    case = mat("case", "#2f9aa6" if VISITOR == "still" else "#e0683c", 0.4, coat=0.4)
    tape = mat("tape", "#c9a06a", 0.45, coat=0.2)
    grey = mat("grey", "#3b3f42", 0.5)
    at = (0.02, -1.05)
    turn = 0.14
    box((*at, 0.13), (0.74, 0.46, 0.22), case, 0.045, (0, 0, turn))
    box((*at, 0.13), (0.755, 0.475, 0.012), grey, 0.003, (0, 0, turn))
    for k, a in ((-0.2, 0.1), (0.02, -0.12), (0.22, 0.05)):
        c, s = math.cos(turn), math.sin(turn)
        box(
            (at[0] + k * c, at[1] + k * s, 0.13),
            (0.075, 0.474, 0.232),
            tape,
            0.01,
            (0, 0, turn + a),
        )
    sock = mat("sock", "#f4f1e8", 0.95, noise=200, bump=0.4)
    box((-0.4, -1.12, 0.13), (0.2, 0.09, 0.035), sock, 0.016, (0.2, 0.3, 0.5))
    tag = mat("tag", "#fbf4e2", 0.9)
    box((0.29, -1.31, 0.06), (0.24, 0.12, 0.004), tag, 0, (1.15, 0, 0.1))
    text(
        "STILL NOT\nMINE" if VISITOR == "still" else "NOT MINE",
        (0.29, -1.315, 0.062),
        0.043,
        mat("ink", "#1c2233", 0.9),
        "wide",
        (1.15, 0, 0.1),
        0.0004,
    )
    daylight("#ffe6c0", 11, 74, "#cfdcf0", 0.8)


def quay():
    wall = bricks("wall", "#84503f", "#6b3f35", "#a89a8a")
    floor = mat("floor", "#e6e2da", tex="paving-slabs", tile=1.3, bump=0.35)
    stone = mat("stone", "#d8cdb8", tex="travertine", tile=1.2, bump=0.2)
    iron = mat("iron", "#16283a", 0.35, 0.3, coat=0.4)
    gold = mat("gold", "#f2b53a", 0.3, 1)
    beyond("glasswharf-1600", 0.594, 0.19, 0.985, 1.05)
    shell(wall, floor, stone)
    for q in (-1, 1):
        box((q * 0.87, -0.05, DOOR_H / 2), (0.2, 0.14, DOOR_H), stone, 0.012)
    box((0, -0.05, 2.5), (2.05, 0.16, 0.36), stone, 0.014)
    text("TOWER QUAY", (0, -0.135, 2.5), 0.175, mat("cut", "#5a4a38", 0.9), depth=0.002)
    for q in (-1, 1):
        c, w = q * DOOR_W / 4, DOOR_W / 2 - 0.006
        for e in (-1, 1):
            box(
                (c + e * (w / 2 - 0.022), 0.02, DOOR_H / 2),
                (0.044, 0.044, DOOR_H - 0.02),
                iron,
                0.006,
            )
        for z in (0.09, 1.02, 1.16, DOOR_H - 0.05):
            box((c, 0.02, z), (w, 0.034, 0.04), iron, 0.006)
        for k in range(1, 5):
            x = c - w / 2 + k * w / 5
            box((x, 0.02, DOOR_H / 2), (0.018, 0.018, DOOR_H - 0.1), iron, 0.006)
            ring((x, 0.02, 1.09), 0.036, 0.007, iron, (math.pi / 2, 0, 0))
        lathe(
            [(0, -0.03), (0.026, -0.018), (0.032, 0), (0.026, 0.018), (0, 0.03)],
            (q * 0.06, -0.03, 1.09),
            gold,
        )
        lathe(
            [
                (0, 0),
                (0.085, 0),
                (0.085, 0.06),
                (0.065, 0.08),
                (0.06, 0.6),
                (0.075, 0.63),
                (0.07, 0.68),
                (0.04, 0.72),
                (0, 0.73),
            ],
            (q * 1.5, -0.62, 0),
            iron,
        )
        lamp = mat("lamp", "#ffe6b8", 0.5, emit=("#ffd79a", 7))
        box((q * 1.35, -0.2, 2.0), (0.17, 0.17, 0.27), lamp, 0.01)
        for z in (1.85, 2.15):
            box((q * 1.35, -0.2, z), (0.21, 0.21, 0.03), iron, 0.006)
        rod((q * 1.35, -0.2, 2.17), (q * 1.35, 0, 2.27), 0.012, iron)
        area((q * 1.35, -0.45, 1.9), (q * 1.2, 0, 1.2), 0.2, 9, "#ffc98a").visible_camera = False
    ground_plant(2.2, -0.35, 1.3, iron)
    snow = mat("snow", "#f4f8ff", 0.9, noise=60, bump=0.5)
    for k in range(16):
        at = (-1.05 + k * 0.14, 2.5, 0)
        bits.ball(at, random.uniform(0.13, 0.19), snow, (1.3, 0.35, 0.6))
    for q in (-1, 1):
        bits.ball((q * 1.5, -0.62, 0.725), 0.062, snow, (1, 1, 0.42))
        box((q * 1.35, -0.2, 2.172), (0.2, 0.2, 0.03), snow, 0.014)
    for k in range(20):
        w = random.uniform(0.09, 0.2)
        bits.ball((-0.98 + k * 0.103, -0.06, 2.683), w * 0.6, snow, (1, 0.6, 0.2))
    for k in range(60):
        x = random.uniform(0.95, 2.9) * random.choice((-1, 1))
        size = random.uniform(0.1, 0.26)
        bits.ball((x, -0.03 - random.uniform(0, 0.16), 0), size, snow, (1.5, 0.5, 0.22))
    for k in range(70):
        x, y = random.uniform(-2.8, 2.8), -random.uniform(0.15, 2.0)
        if abs(x) < 0.55 and y < -0.85:
            continue
        bits.ball((x, y, 0), random.uniform(0.004, 0.011), snow, (1.6, 1.3, 0.35))
    # the briefcase of somebody important
    hide = mat("hide", "#5a3420", 0.45, coat=0.4, noise=80, bump=0.1)
    felt = mat("felt", "#c9a65e", 0.95)
    turn = -0.12
    box((0.0, -1.2, 0.045), (0.66, 0.42, 0.085), hide, 0.018, (0, 0, turn))
    box((0.0, -1.2, 0.087), (0.6, 0.36, 0.006), felt, 0, (0, 0, turn))
    box((0.035, -0.96, 0.17), (0.66, 0.045, 0.24), hide, 0.016, (-0.75, 0, turn))
    box((0.032, -0.985, 0.18), (0.6, 0.006, 0.2), felt, 0, (-0.75, 0, turn))
    if VISITOR == "duck":
        bits.duck(-0.02, -1.2, 0.75, 0.2)
    else:
        bread = mat("bread", "#f0d9a8", 0.9, noise=120, bump=0.25)
        leafy = mat("leafy", "#7fb04a", 0.6)
        for z, m2, s in (
            (0.105, bread, 0.2),
            (0.125, leafy, 0.215),
            (0.138, mat("ham", "#e79a92", 0.6), 0.2),
            (0.158, bread, 0.2),
        ):
            lathe(
                [(0, -0.011), (s * 0.62, -0.011), (s * 0.62, 0.011), (0, 0.011)],
                (-0.03, -1.2, z),
                m2,
                seg=3,
                rot=(0, 0, 0.5),
            )
    crust = mat("clasp", "#d9a548", 0.3, 1)
    box((0.0, -1.415, 0.05), (0.13, 0.014, 0.022), crust, 0.005, (0, 0, turn))
    daylight("#ffcf96", 12, 30, "#9db4dc", 0.55, (0.55, 1.2, 0.95))
    sun((-0.7, -1.1, 0.75), 4.5, "#ffc890", 2)


def castle(wet, pole, flag):
    for x, y, r, h in (
        (-0.3, -1.28, 0.13, 0.13),
        (-0.42, -1.4, 0.06, 0.18),
        (-0.18, -1.4, 0.06, 0.18),
        (-0.3, -1.3, 0.07, 0.25),
    ):
        lathe([(0, 0), (r * 1.12, 0), (r * 0.9, h), (0, h)], (x, y, 0), wet, seg=28)
        for k in range(6):
            a = k / 6 * math.tau
            box(
                (x + r * 0.76 * math.cos(a), y + r * 0.76 * math.sin(a), h + 0.012),
                (0.026, 0.026, 0.03),
                wet,
                0.005,
                (0, 0, a),
            )
    rod((-0.3, -1.3, 0.24), (-0.3, -1.3, 0.35), 0.004, pole)
    box((-0.255, -1.3, 0.322), (0.09, 0.003, 0.05), flag, 0)


def winter():
    """Gull Point out of season: shut, except to gulls."""
    snow = mat("snow", "#f4f8ff", 0.9, noise=50, bump=0.6)
    coal = mat("coal", "#1b1d22", 0.8)
    carrot = mat("carrot", "#ee7b2b", 0.6)
    stick = mat("stick", "#5b3f2a", 0.9, noise=80, bump=0.5)
    scarf = mat("scarf", "#ea6a52", 0.95, noise=160, bump=0.5, sheen=0.4)
    wood = mat("sign", "#fbf4e2", 0.8, noise=20, bump=0.1)
    ink = mat("ink", "#1c2233", 0.9)
    # drifts: along the wall, on the step, on every ledge
    for k in range(46):
        x = random.uniform(-2.9, 2.9)
        if abs(x) < 0.76:
            continue
        bits.ball((x, -0.08, 0), random.uniform(0.16, 0.34), snow, (1.6, 0.8, 0.42))
    for k in range(26):
        x = -0.72 + k * 0.058
        bits.ball((x, -0.17 - random.uniform(0, 0.36), 0.045), 0.09, snow, (1.4, 1, 0.22))
    for k in range(22):
        bits.ball(
            (-0.93 + k * 0.089, -0.055, 2.7), 0.075, snow, (1.1, 0.6, random.uniform(0.3, 0.5))
        )
    for a in range(9):
        t = 0.62 + a * 0.23
        at = (-1.55 + 0.33 * math.cos(t), -0.11, 1.72 + 0.33 * math.sin(t))
        bits.ball(at, 0.055, snow, (1.2, 0.9, 0.6))
    # the snowman has brought his board and is not going in
    x, y = 1.18, -0.62
    for z, r in ((0.24, 0.29), (0.63, 0.215), (0.935, 0.15)):
        bits.ball((x, y, z), r, snow, (1, 1, 0.93))
    for q in (-1, 1):
        bits.ball((x - 0.03 + q * 0.05, y - 0.138, 0.975), 0.017, coal)
    for k in range(5):
        a = -0.8 + k * 0.4
        bits.ball(
            (x - 0.03 + 0.07 * math.sin(a), y - 0.143, 0.905 - 0.03 * math.cos(a)), 0.009, coal
        )
    for z in (0.58, 0.68):
        bits.ball((x, y - 0.21, z), 0.017, coal)
    nose = lathe([(0.021, 0), (0.012, 0.07), (0, 0.15)], (x - 0.03, y - 0.14, 0.94), carrot, seg=16)
    nose.rotation_euler = (math.pi / 2 + 0.1, 0, -0.35)
    ring((x, y, 0.81), 0.125, 0.036, scarf, (0.05, 0, 0))
    box((x - 0.09, y - 0.17, 0.67), (0.075, 0.03, 0.25), scarf, 0.012, (0.1, 0.12, 0))
    rod((x + 0.18, y, 0.68), (x + 0.42, y - 0.02, 0.86), 0.011, stick)
    rod((x - 0.18, y, 0.68), (x - 0.42, y - 0.08, 0.92), 0.011, stick)
    # the notice, nailed across both doors
    box((0, -0.092, 1.02), (1.16, 0.03, 0.3), wood, 0.008, (0, 0.05, 0))
    text("GULLS ONLY", (0, -0.11, 1.055), 0.125, ink, "wide", (math.pi / 2, 0.05, 0), 0.0008)
    text(
        "until it is nice again",
        (0, -0.11, 0.945),
        0.068,
        ink,
        "baloo",
        (math.pi / 2, 0.05, 0),
        0.0008,
    )
    if VISITOR == "castle":
        castle(snow, stick, scarf)
        return
    # one of them has been, and gone
    for k in range(7):
        a = (-0.42 + k * 0.135, -1.32 + 0.045 * k + (0.05 if k % 2 else 0))
        for t in (-0.5, 0, 0.5):
            box(
                (a[0] + 0.02 * math.cos(t), a[1] + 0.024 * math.sin(t), 0.003),
                (0.05, 0.007, 0.004),
                coal,
                0,
                (0, 0, t + 0.3),
            )


SEASON = os.environ.get("THRESHOLD_SEASON", "winter")


def coast():
    boards = mat("boards", "#f3efe2", 0.65, noise=14, bump=0.12)
    aqua = mat("aqua", "#2f9aa6", 0.55, noise=22, bump=0.12, coat=0.1)
    coral = mat("coral", "#ea6a52", 0.55, noise=22, bump=0.12, coat=0.1)
    sun_yellow = mat("yellow", "#f6c859", 0.55, noise=22, bump=0.12, coat=0.1)
    cold = SEASON == "winter"
    sand = mat("sand", "#eef3fb" if cold else "#e8cf9f", 0.95, noise=34, bump=1.0)
    deck = mat("deck", "#c9a87c", 0.8, noise=18, bump=0.3)
    brass = mat("brass", "#d9a548", 0.3, 1)
    rope = mat("rope", "#e6d3a8", 0.95, noise=180, bump=0.6)
    beyond("coast-1600", 0.4, 0.205, 0.93, 1.4, 0.72, 0.8)
    shell(boards, sand, boards)
    for i in range(24):
        z = 0.07 + i * 0.145
        for q in (-1, 1):
            box(
                (q * 2.42, -0.02, z),
                (3.2, 0.035, 0.137),
                boards if i % 6 else aqua,
                0.008,
                (0.09, 0, 0),
            )
    for q in (-1, 1):
        box((q * 0.79, -0.05, DOOR_H / 2), (0.11, 0.07, DOOR_H), boards, 0.01)
    box((0, -0.05, 2.52), (1.9, 0.07, 0.36), deck, 0.012)
    text("GULL POINT", (0, -0.092, 2.52), 0.18, boards, depth=0.004)
    for q in (-1, 1):
        for k in range(6):
            x = q * (0.062 + k * 0.121)
            m = aqua if k % 2 else boards
            low = 1.28
            # a round window cuts the middle boards
            half = math.sqrt(max(0, 0.24**2 - (abs(x) - 0.365) ** 2)) if 0.12 < abs(x) < 0.61 else 0
            for a, b in ((0.01, low + 0.3 - half), (low + 0.3 + half, DOOR_H - 0.01)):
                box((x, 0.03, (a + b) / 2), (0.119, 0.04, b - a), m, 0.005)
        ring((q * 0.365, 0.0, 1.58), 0.245, 0.03, brass, (math.pi / 2, 0, 0))
        for z in (0.34, 1.02):
            box((q * 0.365, -0.005, z), (0.7, 0.03, 0.1), boards, 0.008)
        box((q * 0.07, -0.05, 1.02), (0.03, 0.04, 0.2), brass, 0.01)
    # a life ring, a board, and the huts next door
    ring((-1.55, -0.1, 1.72), 0.27, 0.07, boards, (math.pi / 2, 0, 0), 0.8)
    for a in range(4):
        t = a * math.pi / 2 + 0.78
        box(
            (-1.55 + 0.27 * math.cos(t), -0.1, 1.72 + 0.27 * math.sin(t)),
            (0.15, 0.132, 0.16),
            coral,
            0.05,
            (0, -t, 0),
        )
    surf = [
        (0, 0),
        (0.09, 0.02),
        (0.17, 0.25),
        (0.215, 0.7),
        (0.21, 1.1),
        (0.15, 1.6),
        (0.06, 1.86),
        (0, 1.9),
    ]
    o = lathe(surf, (1.5, -0.22, 0), sun_yellow)
    o.scale.y = 0.13
    o.rotation_euler = (-0.1, 0.06, 0)
    o = lathe([(r * 0.35, z) for r, z in surf[1:-1]], (1.5, -0.236, 0.02), coral)
    o.scale.y = 0.3
    o.rotation_euler = (-0.1, 0.06, 0)
    ground_plant(2.35, -0.4, 1.4, sun_yellow)
    box((0, -0.36, 0.02), (1.5, 0.6, 0.04), deck, 0.006)
    for k in range(5):
        box(
            (0, -0.12 - k * 0.12, 0.034),
            (1.52, 0.108, 0.02),
            deck,
            0.005,
            (0, random.uniform(-0.01, 0.01), 0),
        )
    if cold:
        winter()
        sun((0.55, -0.95, 0.85), 4.2, "#ffd9b0", 1.6)
        sky("#a9c4ea", 0.75)
        return
    # one flip-flop, a bucket, and the notice
    foam = mat("foam", "#ea6a52", 0.7)
    o = lathe([(0, 0), (0.07, 0), (0.07, 0.02), (0, 0.02)], (0.33, -1.05, 0.005), foam)
    o.scale, o.rotation_euler = (0.95, 1.95, 1), (0, 0, -0.5)
    for s in (-1, 1):
        rod((0.335 + s * 0.055, -1.08, 0.025), (0.375, -0.98, 0.05), 0.007, boards)
    if VISITOR == "castle":
        castle(mat("wetsand", "#c9a468", 0.95, noise=70, bump=0.6), boards, coral)
    else:
        pail = [
            (0, 0),
            (0.085, 0),
            (0.115, 0.2),
            (0.124, 0.2),
            (0.124, 0.215),
            (0.108, 0.215),
            (0.08, 0.02),
        ]
        lathe(pail, (-0.32, -0.98, 0), aqua)
        lathe([(0, 0.17), (0.1, 0.185)], (-0.32, -0.98, 0), sand)
        rod((-0.29, -0.98, 0.1), (-0.12, -1.0, 0.33), 0.011, coral)
    paper = mat("paper", "#fbf4e2", 0.9)
    box((0.36, -0.03, 0.68), (0.42, 0.006, 0.3), paper, 0.002, (0, -0.05, 0))
    text(
        "GULLS BITE.\nso does Doc.",
        (0.36, -0.036, 0.68),
        0.064,
        mat("ink", "#1c2233", 0.9),
        "baloo",
        (math.pi / 2, -0.05, 0),
        0.0003,
    )
    rod((-2.8, -0.08, 2.3), (-0.95, -0.08, 2.42), 0.008, rope)
    for k in range(7):
        x = -2.65 + k * 0.26
        flag = bpy.data.meshes.new("flag")
        z = 2.3 + (x + 2.8) * 0.065
        flag.from_pydata(
            [(x - 0.08, -0.09, z), (x + 0.08, -0.09, z), (x, -0.1, z - 0.2)], [], [(0, 1, 2)]
        )
        flag.materials.append((coral, sun_yellow, aqua)[k % 3])
        link(bpy.data.objects.new("flag", flag))
    sun((0.55, -0.95, 0.85), 6.2, "#ffd9a0", 1.0)
    sky("#9cc6f0", 0.62)


def hall():
    """Any other way in: a corridor's double doors, and a floor somebody has just done."""
    wall = mat("wall", "#e9dfcd", tex="plaster-painted", tile=1.8, bump=0.15)
    dado = mat("dado", "#3f6f78", 0.45, coat=0.3, noise=20, bump=0.05)
    rail = mat("rail", "#f3efe2", 0.5, coat=0.2)
    floor = mat("floor", "#e9e1d2", tex="terrazzo-speckled", tile=0.9, bump=0.02)
    paint = mat("paint", "#c9573f", 0.35, coat=0.5, noise=16, bump=0.03)
    brass = mat("brass", "#d9a548", 0.28, 1)
    frame = mat("frame", "#8f3b2c", 0.4, coat=0.4)
    lit = mat("lit", "#ffe9c4", 0.6, emit=("#ffdca6", 1.8))
    shell(wall, floor, frame)
    for q in (-1, 1):
        box((q * 2.42, -0.012, 0.55), (3.2, 0.03, 1.1), dado, 0.003)
        box((q * 2.42, -0.03, 1.13), (3.2, 0.06, 0.06), rail, 0.012)
        box((q * 2.42, -0.03, 0.08), (3.2, 0.05, 0.16), rail, 0.01)
        c, w = q * DOOR_W / 4, DOOR_W / 2 - 0.006
        box((c, 0.03, DOOR_H / 2), (w, 0.05, DOOR_H - 0.012), paint, 0.008)
        lathe(
            [(0, 0), (0.17, 0), (0.17, 0.006), (0, 0.006)],
            (c, 0.004, 1.62),
            lit,
            rot=(math.pi / 2, 0, 0),
        )
        ring((c, -0.002, 1.62), 0.18, 0.022, brass, (math.pi / 2, 0, 0))
        box((c, -0.002, 0.16), (w - 0.06, 0.012, 0.26), brass, 0.003)
        box((q * 0.09, -0.002, 1.1), (0.085, 0.012, 0.36), brass, 0.006)
        lamp = mat("lamp", "#fff0d6", 0.5, emit=("#ffe0b0", 6))
        bits.ball((q * 1.32, -0.16, 2.05), 0.1, lamp)
        rod((q * 1.32, 0, 2.05), (q * 1.32, -0.1, 2.05), 0.022, brass)
        area((q * 1.32, -0.4, 2.0), (q * 1.2, 0, 1.2), 0.2, 9, "#ffd6a0").visible_camera = False
    # whoever is on the other side has ears
    head = mat("head", "#3b332e", 0.95)
    bits.ball((DOOR_W / 4 + 0.02, -0.004, 1.5), 0.085, head, (1.1, 0.02, 0.9))
    for e in (-1, 1):
        bits.ball((DOOR_W / 4 + 0.02 + e * 0.065, -0.004, 1.565), 0.032, head, (1, 0.05, 1.2))
    # the sign that warned everybody, and what the floor did to it
    yellow = mat("yellow", "#f6c22f", 0.4, coat=0.3)
    ink = mat("ink", "#1c2233", 0.9)
    turn = 0.22
    box((0.02, -1.02, 0.05), (0.62, 0.4, 0.016), yellow, 0.02, (0.1, 0, turn))
    box((0.02, -1.02, 0.018), (0.62, 0.4, 0.016), yellow, 0.02, (0, 0, turn - 0.05))
    text("WET", (0.0, -0.95, 0.067), 0.2, ink, "wide", (0.1, 0, turn), 0.0004)
    text("sorry", (0.05, -1.13, 0.049), 0.13, ink, "baloo", (0.1, 0, turn), 0.0004)
    wet = mat("wet", "#b9cdd2", 0.06)
    for k, (x, y, r, w) in enumerate(((0.05, -1.05, 0.34, 1.4), (0.4, -0.95, 0.16, 1.5))):
        top = 0.002 + k * 0.0004
        lathe([(0, top), (r * 0.94, top), (r, 0)], (x, y, 0), wet).scale.x = w
    ground_plant(1.95, -0.35, 1.4, mat("tub", "#3b3f42", 0.5, coat=0.3))
    daylight("#ffdcae", 9, 44)


DOORS = {
    "galleria": galleria,
    "station": station,
    "airport": airport,
    "quay": quay,
    "coast": coast,
    "hall": hall,
}

random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
door, share, out, samples, threads = sys.argv[1:6]
DOORS[door]()
shoot(out, float(share), int(samples), threads=int(threads), spot=VISITOR is not None)
