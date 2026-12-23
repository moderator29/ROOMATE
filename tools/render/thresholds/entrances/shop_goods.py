"""What the shops share and nobody else needs: fruit and vegetables, crates, stalls, brickwork with
an arch in it, and a name painted on the bricks themselves."""

import math
import random

import bpy
from entrance import *

SKIN = {
    "apple": ("#b3261e", 0.3, 0.5),
    "russet": ("#8fae3a", 0.35, 0.4),
    "orange": ("#ee8416", 0.45, 0.15),
    "lemon": ("#f3c926", 0.45, 0.1),
    "tomato": ("#cf2b1d", 0.18, 0.7),
    "pear": ("#b9bf45", 0.45, 0.1),
    "plum": ("#5d2546", 0.35, 0.3),
    "carrot": ("#e8701a", 0.55, 0),
    "aubergine": ("#33173a", 0.15, 0.8),
    "courgette": ("#3f6b2c", 0.4, 0.2),
    "onion": ("#c98f4a", 0.35, 0.2),
    "potato": ("#b58d5c", 0.85, 0),
    "cabbage": ("#7fae58", 0.6, 0),
    "pumpkin": ("#dd7420", 0.5, 0.15),
}
# Half an outline, stalk end up, in units of the thing's own width.
OUTLINE = {
    "apple": [(0, 0.08), (0.2, 0.02), (0.4, 0.2), (0.5, 0.5), (0.45, 0.76), (0.26, 0.9), (0.1, 0.86), (0, 0.78)],
    "lemon": [(0, 0), (0.1, 0.06), (0.28, 0.2), (0.44, 0.5), (0.5, 0.75), (0.44, 1.0), (0.28, 1.25), (0.1, 1.38), (0, 1.45)],
    "tomato": [(0, 0), (0.3, 0.04), (0.48, 0.24), (0.5, 0.44), (0.42, 0.66), (0.22, 0.76), (0, 0.7)],
    "pear": [(0, 0.03), (0.3, 0.02), (0.48, 0.24), (0.48, 0.5), (0.34, 0.8), (0.2, 1.05), (0.12, 1.22), (0, 1.26)],
    "carrot": [(0, 0), (0.12, 0.4), (0.26, 1.4), (0.4, 2.6), (0.5, 3.4), (0.42, 3.7), (0.15, 3.76), (0, 3.7)],
    "aubergine": [(0, 0), (0.3, 0.06), (0.48, 0.4), (0.5, 0.8), (0.4, 1.4), (0.28, 1.9), (0.2, 2.1), (0, 2.16)],
    "courgette": [(0, 0), (0.36, 0.08), (0.48, 0.4), (0.5, 1.8), (0.42, 3.2), (0.3, 3.6), (0.2, 3.9), (0, 3.9)],
    "onion": [(0, 0), (0.24, 0.05), (0.48, 0.3), (0.5, 0.5), (0.36, 0.76), (0.12, 0.95), (0.06, 1.15), (0, 1.16)],
}
OUTLINE["russet"], OUTLINE["plum"] = OUTLINE["apple"], OUTLINE["lemon"]
WIDTH = {
    "apple": 0.105, "russet": 0.105, "orange": 0.11, "lemon": 0.075, "tomato": 0.1, "pear": 0.1, "plum": 0.07,
    "carrot": 0.05, "aubergine": 0.09, "courgette": 0.055, "onion": 0.095, "potato": 0.1, "cabbage": 0.21, "pumpkin": 0.3,
}
LYING = ("carrot", "aubergine", "courgette")
made = {}


def smooth(points, times=2):
    """An outline with its corners rounded off."""
    for _ in range(times):
        out = [points[0]]
        for a, b in zip(points, points[1:]):
            out += [tuple(a[i] * 0.75 + b[i] * 0.25 for i in (0, 1)), tuple(a[i] * 0.25 + b[i] * 0.75 for i in (0, 1))]
        points = [*out, points[-1]]
    return points


def moulded(kind):
    """One fruit's mesh, made once however many are laid out, its middle at the origin."""
    if kind in made:
        return made[kind]
    colour, rough, coat = SKIN[kind]
    skin = mat(kind, colour, rough, coat=coat, noise=0 if coat > 0.3 else 60, bump=0.2)
    mottle(skin, colour)
    stalk = mat("stalk", "#5d6b34", 0.8)
    wide = WIDTH[kind]
    half = OUTLINE.get(kind) or [(math.sin(k / 10 * math.pi) / 2, 0.5 - math.cos(k / 10 * math.pi) / 2) for k in range(11)]
    half = smooth(half) if kind in OUTLINE else half
    tall = max(z for _, z in half)
    seg = 40 if kind == "pumpkin" else 18
    v, f, which = [], [], []
    pick = random.Random(kind)
    for i in range(seg):
        a = i / seg * math.tau
        for r, z in half:
            z -= tall / 2
            if kind == "pumpkin":
                r *= 0.9 + 0.1 * abs(math.cos(a * 5))
                z *= 0.72
            if kind == "potato":
                r *= 1 + 0.12 * math.sin(a * 2 + z * 5)
                z *= 1.25
            if kind == "cabbage":
                r *= 1 + 0.05 * math.sin(a * 5 + z * 9)
            v.append((r * math.cos(a) * wide, r * math.sin(a) * wide, z * wide))
    n = len(half)
    for i in range(seg):
        for j in range(n - 1):
            a, b = i * n + j, ((i + 1) % seg) * n + j
            f.append((a, b, b + 1, a + 1))
            which.append(0)

    def blade(foot, tip, thick):
        k = len(v)
        side = (-(tip[1] - foot[1]), tip[0] - foot[0])
        size = math.hypot(*side) or 1
        side = (side[0] / size * thick or thick, side[1] / size * thick)
        middle = [(foot[i] + tip[i]) / 2 for i in range(3)]
        v.extend([tuple(foot), (middle[0] + side[0], middle[1] + side[1], middle[2] + thick * 0.4), tuple(tip)])
        v.append((middle[0] - side[0], middle[1] - side[1], middle[2] + thick * 0.4))
        f.append((k, k + 1, k + 2, k + 3))
        which.append(1)

    top = tall / 2 * wide * (0.72 if kind == "pumpkin" else 1)
    if kind == "carrot":
        for k in range(11):
            a = pick.uniform(0, math.tau)
            blade((0, 0, top * 0.97), (math.cos(a) * 0.035, math.sin(a) * 0.035, top + pick.uniform(0.07, 0.13)), 0.009)
    elif kind in ("tomato", "aubergine"):
        for k in range(6):
            a = k * math.tau / 6
            r = wide * (0.32 if kind == "tomato" else 0.36)
            down = 0.01 if kind == "tomato" else 0.045
            blade((0, 0, top), (math.cos(a) * r, math.sin(a) * r, top - down + 0.004), 0.012)
    elif kind in ("apple", "russet", "pear", "pumpkin", "plum"):
        for a in (0, 1.6):
            thick = 0.016 if kind == "pumpkin" else 0.003
            blade((0, 0, top * 0.72), (math.cos(a) * 0.012, math.sin(a) * 0.012, top * 1.02 + wide * 0.16), thick)
    elif kind == "cabbage":
        for k in range(16):
            a, up = pick.uniform(0, math.tau), pick.uniform(-0.6, 0.7)
            r = wide * 0.56
            blade((math.cos(a) * r * 0.6, math.sin(a) * r * 0.6, up * r - 0.05), (math.cos(a + 0.4) * r, math.sin(a + 0.4) * r, up * r + 0.05), 0.06)
    me = bpy.data.meshes.new(kind)
    me.from_pydata(v, [], f)
    me.materials.append(skin)
    me.materials.append(stalk if kind != "cabbage" else mat("outer leaf", "#4f8242", 0.6))
    for p, m in zip(me.polygons, which):
        p.use_smooth, p.material_index = True, m
    made[kind] = me
    return me


def mottle(m, colour, much=0.35):
    """No two alike: a fruit's colour drifts a little over its skin and from one to the next."""
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    noise = t.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 9
    own = t.nodes.new("ShaderNodeObjectInfo")
    join = t.nodes.new("ShaderNodeMath")
    join.operation = "MULTIPLY"
    where = t.nodes.new("ShaderNodeNewGeometry")
    t.links.new(where.outputs["Position"], noise.inputs["Vector"])
    t.links.new(noise.outputs[0], join.inputs[0])
    t.links.new(own.outputs["Random"], join.inputs[1])
    dark = t.nodes.new("ShaderNodeMix")
    dark.data_type = "RGBA"
    r, g, blue, _ = rgb(colour)
    dark.inputs[6].default_value = (r, g, blue, 1)
    dark.inputs[7].default_value = (min(1, r * 1.1 + 0.05), min(1, g * 1.5 + 0.05), blue * 0.9, 1)
    t.links.new(join.outputs[0], dark.inputs[0])
    t.links.new(dark.outputs[2], b.inputs["Base Color"])


def under(parent, o):
    o.parent = parent
    return o


def tray(kind, at, size=(0.52, 0.36, 0.15), lean=24, seed=1, wood=None, turn=0, full=1.0):
    """A slatted crate tipped to the street and heaped. `at` is the middle of its floor."""
    pick = random.Random(seed * 77 + len(kind))
    wide, deep, high = size
    wood = wood or bpy.data.materials.get("crate") or mat("crate", "#c79a62", tex="oak-light", tile=0.7, bump=0.4)
    whole = link(bpy.data.objects.new("tray", None))
    under(whole, box((0, 0, 0), (wide, deep, 0.012), wood, 0.002))
    for q in (-1, 1):
        under(whole, box((q * (wide / 2 - 0.008), 0, high / 2), (0.016, deep, high), wood, 0.003))
        for z in (0.2, 0.72):
            under(whole, box((0, q * (deep / 2 + 0.004), z * high), (wide + 0.012, 0.012, high * 0.4), wood, 0.003))
        for e in (-1, 1):
            under(whole, box((q * (wide / 2 - 0.026), e * (deep / 2 - 0.018), high / 2), (0.028, 0.028, high), wood, 0.002))
    me, each = moulded(kind), WIDTH[kind]
    lying = kind in LYING
    long = each * max(z for _, z in OUTLINE[kind]) if lying else each
    across, along = (each * 1.02, long * 0.8) if lying else (each * 0.94, each * 0.94)
    levels = max(1, int(high * full / (each * 0.72))) + 1
    for level in range(levels):
        shrink = level * 0.35 if level == levels - 1 else 0
        nx = max(1, int((wide - 0.05) / across - shrink))
        ny = max(1, int((deep - 0.04) / along - shrink))
        if level < levels - 3:
            continue
        for i in range(nx):
            for j in range(ny):
                if level == levels - 1 and pick.random() < 0.12:
                    continue
                o = under(whole, link(bpy.data.objects.new(kind, me)))
                x = (i - (nx - 1) / 2) * (wide - 0.05) / nx + pick.uniform(-0.1, 0.1) * each
                y = (j - (ny - 1) / 2) * (deep - 0.04) / ny + pick.uniform(-0.1, 0.1) * each
                o.location = (x, y, 0.012 + each * (0.42 + level * 0.72) + pick.uniform(-0.05, 0.08) * each)
                if lying:
                    o.rotation_euler = (math.pi / 2 + pick.uniform(-0.1, 0.1), 0, pick.uniform(-0.16, 0.16))
                else:
                    o.rotation_euler = (pick.uniform(-0.7, 0.5), pick.uniform(-0.6, 0.6), pick.uniform(0, 6))
                o.scale = (pick.uniform(0.9, 1.08),) * 3
    whole.location = at
    whole.rotation_euler = (math.radians(lean), 0, math.radians(turn))
    return whole


def greens(x0, x1, y, kinds, rows=2, foot=0.42, wood=None, seed=1, deep=0.36, each=0.52):
    """A stepped stand of crates, the front row low, its goods tipped to the street."""
    count = max(1, round((x1 - x0) / each))
    step = (x1 - x0) / count
    wood = wood or bpy.data.materials.get("stand") or mat("stand", "#8a6442", tex="oak-warm", tile=1.0, bump=0.3)
    for row in range(rows):
        z, back = foot + row * 0.27, y + row * (deep + 0.02)
        for k in range(count):
            kind = kinds[(k + row * 3 + seed) % len(kinds)]
            tray(kind, (x0 + step * (k + 0.5), back, z), (step - 0.03, deep, 0.13), 26, seed + k * 3 + row)
        box(((x0 + x1) / 2, back + 0.05, z - 0.13), (x1 - x0, deep * 0.8, 0.05), wood, 0.004)
    top = y + (rows - 1) * (deep + 0.02)
    for x in (x0 + 0.05, x1 - 0.05):
        for at in (y - 0.08, top + 0.12):
            box((x, at, foot / 2), (0.06, 0.06, foot), wood, 0.004)
    # boards across the front, so nobody looks at legs
    for k in range(3):
        box(((x0 + x1) / 2, y - 0.115, 0.08 + k * (foot - 0.2) / 2.4), (x1 - x0, 0.018, (foot - 0.2) / 2.7), wood, 0.003)


def bucket_of(flower, at, seed=1, tall=0.34, tin=None, stems=16):
    """Cut flowers in a zinc bucket."""
    pick = random.Random(seed)
    tin = tin or bpy.data.materials.get("zinc") or mat("zinc", "#aeb7ba", 0.35, 0.9, noise=20, bump=0.05)
    x, y, z = at
    lathe([(0, 0.01), (0.085, 0.01), (0.09, 0), (0.125, tall * 0.8), (0.133, tall * 0.8), (0.133, tall * 0.84), (0.118, tall * 0.84), (0.11, 0.06)], at, tin, 32)
    green = bpy.data.materials.get("stems") or mat("stems", "#4c7a3b", 0.6)
    petal = bpy.data.materials.get(flower) or mat(flower, flower, 0.6, sheen=0.3)
    heart = bpy.data.materials.get("heart") or mat("heart", "#e9b13a", 0.8)
    leaves((x, y, z + tall * 0.75), (0.27, 0.27, 0.2), green, 130, 0.045, seed)
    for k in range(stems):
        a, r = k * 2.4, 0.15 * math.sqrt((k + 0.5) / stems)
        up = z + tall + 0.17 - r * 0.5 + pick.uniform(-0.02, 0.05)
        c = (x + math.cos(a) * r, y + math.sin(a) * r, up)
        v, f = [], []
        for ring, (count, long, lift) in enumerate(((9, 0.05, 0.004), (7, 0.036, 0.018))):
            for i in range(count):
                b = i / count * math.tau + ring * 0.3
                n = len(v)
                for s, t in ((0.0, 0), (0.62, -0.26), (1.0, 0), (0.62, 0.26)):
                    v.append((math.cos(b + t) * long * s, math.sin(b + t) * long * s, lift * (s * 1.4)))
                f.append((n, n + 1, n + 2, n + 3))
        me = bpy.data.meshes.new("flower")
        me.from_pydata(v, [], f)
        me.materials.append(petal)
        o = link(bpy.data.objects.new("flower", me))
        o.location, o.rotation_euler = c, (0.75 + pick.uniform(-0.3, 0.3), math.cos(a) * 0.5, pick.uniform(-0.4, 0.4))
        dot = lathe([(0, 0.01), (0.013, 0.006), (0.014, 0)], c, heart, 10)
        dot.rotation_euler = o.rotation_euler


# ---------------------------------------------------------------- brickwork


def painted(m, picture, x0, x1, z0, z1, colour):
    """Lays a drawing, white on black, over a wall as paint: it goes into the joints and has worn a little."""
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    at = t.nodes.new("ShaderNodeNewGeometry")
    # x and z of the wall become across and up the drawing
    place = t.nodes.new("ShaderNodeMapping")
    place.inputs["Scale"].default_value = (1 / (x1 - x0), 1 / (z1 - z0), 1)
    place.inputs["Location"].default_value = (-x0 / (x1 - x0), -z0 / (z1 - z0), 0)
    turn = t.nodes.new("ShaderNodeSeparateXYZ")
    join = t.nodes.new("ShaderNodeCombineXYZ")
    t.links.new(at.outputs["Position"], turn.inputs[0])
    t.links.new(turn.outputs[0], join.inputs[0])
    t.links.new(turn.outputs[2], join.inputs[1])
    t.links.new(join.outputs[0], place.inputs[0])
    image = t.nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(picture, check_existing=True)
    image.image.colorspace_settings.name = "Non-Color"
    image.extension = "CLIP"
    t.links.new(place.outputs[0], image.inputs[0])
    worn = t.nodes.new("ShaderNodeTexNoise")
    worn.inputs["Scale"].default_value = 7
    worn.inputs["Detail"].default_value = 9
    t.links.new(at.outputs["Position"], worn.inputs["Vector"])
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.3, 0.42
    ramp.color_ramp.elements[0].color = (0.66, 0.66, 0.66, 1)
    t.links.new(worn.outputs[0], ramp.inputs[0])
    much = t.nodes.new("ShaderNodeMath")
    much.operation = "MULTIPLY"
    t.links.new(image.outputs[0], much.inputs[0])
    t.links.new(ramp.outputs[0], much.inputs[1])
    over = t.nodes.new("ShaderNodeMix")
    over.data_type = "RGBA"
    was = b.inputs["Base Color"]
    if was.links:
        t.links.new(was.links[0].from_socket, over.inputs[6])
    else:
        over.inputs[6].default_value = was.default_value
    over.inputs[7].default_value = rgb(colour)
    t.links.new(much.outputs[0], over.inputs[0])
    t.links.new(over.outputs[2], was)
    return m


def sign_writer(words, font, wide, high, letters, name, border=0.0):
    """The drawing for `painted`: the name filling `letters` metres of a patch `wide` by `high`, a line round it."""
    from PIL import Image, ImageDraw, ImageFont

    per = 420
    size = (round(wide * per), round(high * per))
    ink = Image.new("L", size, 0)
    pen = ImageDraw.Draw(ink)
    face = ImageFont.truetype(f"{WORK}/{font}.ttf", 400)
    a, _, c, _ = pen.textbbox((0, 0), words, font=face)
    face = ImageFont.truetype(f"{WORK}/{font}.ttf", int(400 * letters * per / (c - a)))
    a, b, c, d = pen.textbbox((0, 0), words, font=face)
    pen.text(((size[0] - a - c) / 2, (size[1] - b - d) / 2), words, font=face, fill=255)
    if border:
        inset = round(border * per)
        pen.rectangle((inset, inset, size[0] - inset, size[1] - inset), outline=255, width=round(0.028 * per))
    path = f"{WORK}/{name}.png"
    ink.save(path)
    return path


def arched_wall(x0, x1, z0, top, holes, y, tones, mortar, brick=(0.215, 0.065), gap=0.01, seed=3, stone=None, deep=0.45):
    """A brick wall up to the line `top(x)`, with arched holes (middle, half width, foot, spring) each under
    a double ring of bricks on end."""
    pick = random.Random(seed)
    ring = 0.3

    def inside(x, z, more=0.0):
        for c, r, foot, spring in holes:
            if z >= foot and abs(x - c) < r + (more if z > spring else 0):
                if z <= spring or math.hypot(x - c, z - spring) < r + more:
                    return True
        return False

    lots = [([], []) for _ in tones]
    long, tall = brick

    def lay(corners, tone, out):
        v, f = lots[tone]
        n = len(v)
        cx, cz = sum(p[0] for p in corners) / 4, sum(p[1] for p in corners) / 4
        v.extend((px, y + 0.02, pz) for px, pz in corners)
        v.extend((px + (cx - px) * 0.03, y - out, pz + (cz - pz) * 0.08) for px, pz in corners)
        f.append((n + 4, n + 5, n + 6, n + 7))
        f.extend((n + k, n + (k + 1) % 4, n + 4 + (k + 1) % 4, n + 4 + k) for k in range(4))

    row, z = 0, z0
    while z < max(top(x0 + (x1 - x0) * k / 40) for k in range(41)):
        x = x0 - (long / 2 if row % 2 else 0)
        while x < x1:
            a, b, up = max(x, x0), min(x + long, x1), z + tall
            for c, r, foot, spring in holes:
                # cut square at an upright edge; the ring hides the rest
                if foot <= z < spring:
                    if a < c - r < b:
                        b = c - r
                    elif a < c + r < b:
                        a = c + r
            middle = (a + b) / 2
            if b - a > 0.02 and up <= top(middle) + 0.03 and not inside(middle, z + tall / 2, ring * 0.6):
                lay([(a, z), (b, z), (b, up), (a, up)], pick.randrange(len(tones)), pick.uniform(0, 0.004))
            x += long + gap
        z += tall + gap
        row += 1
    # the wall behind the bricks, with the holes left out
    v, f = [], []
    n = 600
    for k in range(n):
        a, b = x0 + (x1 - x0) * k / n, x0 + (x1 - x0) * (k + 1) / n
        m = (a + b) / 2
        spans = [(z0, top(m))]
        for c, r, foot, spring in holes:
            if abs(m - c) < r:
                crown = spring + math.sqrt(r * r - (m - c) ** 2)
                spans = [(z0, foot), (crown, top(m))]
        for low, high in spans:
            if high - low > 0.001:
                i = len(v)
                v.extend([(a, y + 0.008, low), (b, y + 0.008, low), (b, y + 0.008, high), (a, y + 0.008, high)])
                f.append((i, i + 1, i + 2, i + 3))
    me = bpy.data.meshes.new("mortar")
    me.from_pydata(v, [], f)
    me.materials.append(mortar)
    link(bpy.data.objects.new("mortar", me))
    for (v, f), m in zip(lots, tones):
        me = bpy.data.meshes.new("bricks")
        me.from_pydata(v, [], f)
        me.materials.append(m)
        link(bpy.data.objects.new("bricks", me))
    for c, r, foot, spring in holes:
        count = 2 * round(math.pi * (r + ring / 2) / 0.26) + 1
        for k in range(count):
            a, b = math.pi * k / count, math.pi * (k + 1) / count
            key = k == count // 2
            pale = stone and (key or k % 2 == (count // 2) % 2)
            wedge(c, spring, r, r + ring + (0.09 if key else 0), a + 0.006, b - 0.006, y - (0.06 if key else 0.03), y + deep, stone if pale else tones[k % len(tones)])
        for q in (-1, 1):
            box((c + q * (r + 0.01), y + deep / 2 + 0.01, (foot + spring) / 2), (0.02, deep, spring - foot), tones[0], 0)


def wedge(cx, cz, r0, r1, a, b, y0, y1, m):
    """One stone of an arch."""
    face = [(cx + math.cos(t) * r, cz + math.sin(t) * r) for r, t in ((r0, a), (r1, a), (r1, (a + b) / 2), (r1, b), (r0, b), (r0, (a + b) / 2))]
    v = [(x, y0, z) for x, z in face] + [(x, y1, z) for x, z in face]
    n = len(face)
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    me = bpy.data.meshes.new("wedge")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    o = link(bpy.data.objects.new("wedge", me))
    o.modifiers.new("soft", "BEVEL").width = 0.006
    return o


def stall(x, y, wide, one, two, kinds, seed=1, high=2.05):
    """A market stall under its blind, heaped to the street."""
    post = bpy.data.materials.get("post") or mat("post", "#8a5f3c", tex="oak-warm", tile=1.0, bump=0.2)
    greens(x - wide / 2, x + wide / 2, y, kinds, 2, 0.5, post, seed)
    for q in (-1, 1):
        for d, z in ((-0.2, high - 0.3), (0.85, high)):
            box((x + q * (wide / 2 + 0.03), y + d, z / 2), (0.055, 0.055, z), post, 0.006)
    awning(x, wide + 0.2, high + 0.06, y + 0.95, one, two, 1.4, 0.36)


# ---------------------------------------------------------------- small goods


def card(name, at, high, turn=0):
    """One of the game's goods as its own picture shows it, standing on a shelf."""
    from PIL import Image, ImageFilter

    m = bpy.data.materials.get(f"good {name}")
    if m is None:
        path = f"{WORK}/good-{name}.png"
        picture = Image.open(f"{ROOT}/apps/client/public/assets/goods/{name}.webp").convert("RGBA")
        # a label keeps its colours and loses its words: the shop's is the only name in the picture
        plain = picture.convert("RGB").filter(ImageFilter.MedianFilter(13))
        inner = picture.getchannel("A").filter(ImageFilter.MinFilter(9))
        picture = Image.composite(Image.merge("RGBA", (*plain.split(), picture.getchannel("A"))), picture, inner)
        picture.crop(picture.getbbox()).save(path)
        m = mat(f"good {name}", "#ffffff", 0.5)
        t = m.node_tree
        b = t.nodes["Principled BSDF"]
        i = t.nodes.new("ShaderNodeTexImage")
        i.image = bpy.data.images.load(path)
        t.links.new(i.outputs[0], b.inputs["Base Color"])
        t.links.new(i.outputs[1], b.inputs["Alpha"])
        m["shape"] = i.image.size[0] / i.image.size[1]
    wide = high * m["shape"]
    o = sheet(-wide / 2, wide / 2, 0, high, 0, m)
    uv = o.data.uv_layers.new()
    for n, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[n].uv = c
    o.visible_shadow = True
    o.location, o.rotation_euler = at, (0, 0, math.radians(turn))
    return wide


def shelved(names, x0, x1, y, z, high, seed=1, gap=0.02):
    """A shelf's worth: two or three of a kind side by side, then the next, until it is full."""
    pick = random.Random(seed)
    x, k = x0 + 0.02, seed
    while x < x1 - 0.08:
        name, tall = names[k % len(names)], high * pick.uniform(0.78, 1.0)
        for _ in range(pick.choice((2, 2, 3))):
            wide = tall * bpy.data.materials[f"good {name}"]["shape"] if f"good {name}" in bpy.data.materials else tall
            if x + wide > x1:
                return
            wide = card(name, (x + wide / 2, y + pick.uniform(-0.02, 0.02), z), tall)
            x += wide + gap
        k += 1


def aura(words, at, wide, colour, power, font, spread=0.02):
    """The light behind a name's letters: the letters again, a little to every side."""
    x, y, z = at
    face = lit(colour, power)
    for k in range(12):
        a = k * math.tau / 12
        lettering(words, (x + math.cos(a) * spread, y + k * 0.0002, z + math.sin(a) * spread), wide, face, None, font, 0.001)


def next_door(x, y, things):
    """What the neighbour has put in the window of one of the `houses`: (model, how far from its middle, how tall)."""
    box((x, y + 0.65, 0.6), (4.6, 0.9, 0.06), bpy.data.materials.get("sill") or mat("sill", "#b98a5c", tex="oak-warm", tile=1.2, bump=0.1), 0.01)
    for name, off, tall in things:
        prop(name, (x + off, y + 0.6, 0.63), 12 if off < 0 else -12, tall)


def neighbours(y, walls, blinds, snow, seed, bay, high, start, count):
    """A run of the kit's `houses`, each part moved a hair: two faces in one plane come out black, close to."""
    step = mat("step", "#8d867b", 0.9)
    box((start + bay * count / 2, y, -0.03), (bay * count, 1.0, 0.05), step, 0)
    before = set(bpy.data.objects)
    houses(y, walls, blinds, snow, seed, bay, high, start, count)
    fresh = [o for o in bpy.data.objects if o not in before and o.type == "MESH" and o.name.startswith("box")]
    for k, o in enumerate(fresh):
        o.location.y -= (k % 9) * 0.0009
        o.scale.x = 1 - (k % 11) * 0.0009
        o.scale.z = 1 - (k % 7) * 0.0008
