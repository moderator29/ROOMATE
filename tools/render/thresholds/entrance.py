"""What every way in shares, seen from outside: the view, the light, the ground, glass, signs,
people, the opening itself, and the two files the game asks for.

    python entrance.py <place> <share> <out.png> <samples> <threads>   draws it
    python entrance.py <place> cut <render.png>                        writes both files, each under 120 KB

A place is one function in `entrances/<family>.py`, named as in the game with `_` for `-`.
Metres. The front of the building stands on y = 0, the street is y < 0, inside is y > 0.
The camera looks straight on, so whatever lies on y = 0 keeps its true shape.
"""

import importlib
import json
import math
import os
import random
import sys

import bpy

import set as kit
from look import ROOT, WORK
from set import area, box, lathe, link, mat, rgb, sun, text

HERE = os.path.dirname(os.path.abspath(__file__))
FAMILIES = ("travel", "open_air", "shops", "nights", "homes")
# The share of the picture's width a 360 x 780 phone sees, upright. A 390 x 844 one sees a hair more.
PHONE = 360 / 780 / (5 / 3)


class View:
    """How much of the front the picture covers, and where the doorway is in it."""

    wide = 14.0
    foot = -2.0
    back = 11.0
    eye = 1.6
    door = None

    @property
    def high(self):
        return self.wide * 0.6

    @property
    def upright(self):
        """Metres of the front, left to right, that a phone sees."""
        return self.wide * PHONE

    def at(self, y):
        """How much larger a thing at depth y is drawn than one on the front."""
        return self.back / (self.back + y)


view = View()


def look(wide, foot, back=11.0, eye=1.6):
    """`wide` metres of front from edge to edge, the bottom edge `foot` metres below the ground."""
    view.wide, view.foot, view.back, view.eye = wide, foot, back, eye


def opening(width, height, leaves=2, opens="slide", x=0.0):
    """The hole the leaves fill. Say it once: the leaves and the game's table both read it."""
    if width > view.upright:
        raise SystemExit(f"The doorway is {width} m, and a phone sees {view.upright:.2f} m.")
    view.door = (width, height, leaves, opens, x)


def shares():
    """The opening as `packages/content` wants it: shares of the picture from its top left."""
    width, height, leaves, opens, x = view.door
    return {
        "opening": {
            "x": round(0.5 + (x - width / 2) / view.wide, 4),
            "y": round(1 - (height - view.foot) / view.high, 4),
            "width": round(width / view.wide, 4),
            "height": round(height / view.high, 4),
        },
        "leaves": leaves,
        "opens": opens,
    }


class placed:
    """Whatever is built inside `with placed((x, y, z), turn):` is built about its own middle, then stood there."""

    def __init__(self, at, turn=0):
        self.at, self.turn = at, turn

    def __enter__(self):
        self.before = set(bpy.data.objects)

    def __exit__(self, *_):
        whole = bpy.data.objects.new("placed", None)
        for o in [o for o in bpy.data.objects if o not in self.before and o is not whole and o.parent is None]:
            o.parent = whole
        link(whole)
        whole.location, whole.rotation_euler = self.at, (0, 0, math.radians(self.turn))


# ---------------------------------------------------------------- light


def heaven(top, low, power=1.0, line=0.0, reach=0.45, cloud=None, much=0.5):
    """The sky, from the colour at the roofs to the colour overhead. It lights the scene and lies in the glass.

    `cloud` is a colour for thin high cloud, `much` how far it covers."""
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    t = w.node_tree
    where = t.nodes.new("ShaderNodeTexCoord")
    part = t.nodes.new("ShaderNodeSeparateXYZ")
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = max(0.0, line)
    ramp.color_ramp.elements[0].color = rgb(low)
    ramp.color_ramp.elements[1].position = line + reach
    ramp.color_ramp.elements[1].color = rgb(top)
    t.links.new(where.outputs["Generated"], part.inputs[0])
    t.links.new(part.outputs[2], ramp.inputs[0])
    back = t.nodes["Background"]
    colour = ramp.outputs[0]
    if cloud:
        lie = t.nodes.new("ShaderNodeMapping")
        lie.inputs["Scale"].default_value = (1.6, 1.0, 6.0)
        puff = t.nodes.new("ShaderNodeTexNoise")
        puff.inputs["Scale"].default_value = 2.6
        puff.inputs["Detail"].default_value = 8
        thin = t.nodes.new("ShaderNodeValToRGB")
        thin.color_ramp.elements[0].position = 0.66 - much * 0.3
        thin.color_ramp.elements[1].position = 0.86 - much * 0.3
        over = t.nodes.new("ShaderNodeMix")
        over.data_type = "RGBA"
        over.inputs[7].default_value = rgb(cloud)
        t.links.new(where.outputs["Generated"], lie.inputs[0])
        t.links.new(lie.outputs[0], puff.inputs[0])
        t.links.new(puff.outputs[0], thin.inputs[0])
        t.links.new(thin.outputs[0], over.inputs[0])
        t.links.new(colour, over.inputs[6])
        colour = over.outputs[2]
    t.links.new(colour, back.inputs[0])
    back.inputs[1].default_value = power


def day(power=0.8, strength=4.2, frm=(-0.55, -1.0, 0.95), top="#3f86d6", low="#d6e9f7", warm="#ffe9c8"):
    heaven(top, low, power, 0.05, 0.6, "#ffffff")
    sun(frm, strength, warm, 1.0)


def dusk(power=0.7, top="#24407f", low="#f2ab84", cloud="#e79a94"):
    """Lamps win: the front glows and the sky still has colour."""
    heaven(top, low, power, 0.0, 0.5, cloud)


def night(power=0.35, top="#0a1024", low="#2a2c4c"):
    heaven(top, low, power, 0.0, 0.3)


def hidden(lamp):
    """A lamp's square is never seen, not even in the glass: only what it lights."""
    lamp.visible_camera = lamp.visible_glossy = lamp.visible_transmission = False
    return lamp


def indoors(high=4.3, deep=14.0):
    """Shuts out the sky on our side, for a door seen from inside: only its lamps light it."""
    dull = mat("dull", "#8a7f72", 1)
    box((0, -deep / 2 - 0.02, high), (30, deep, 0.1), dull, 0)
    box((0, -deep, high / 2), (30, 0.1, high), dull, 0)


def glow(at, to, size, power, colour, deep=None):
    return hidden(area(at, to, size, power, colour, deep))


def downlight(x, y, z, power=26, colour="#ffd9a6", size=0.09):
    """A round lamp let into a soffit, and the pool it throws."""
    lathe([(0, 0), (size, 0)], (x, y, z - 0.006), mat("lit", "#ffffff", emit=(colour, 14)))
    lathe([(size, 0), (size + 0.02, -0.006), (size + 0.02, 0.01)], (x, y, z - 0.004), mat("rim", "#e8e8e6", 0.3, 1))
    l = bpy.data.lights.new("down", "SPOT")
    l.energy, l.color = power * 8, rgb(colour)[:3]
    l.spot_size, l.spot_blend, l.shadow_soft_size = math.radians(104), 0.8, 0.06
    o = link(bpy.data.objects.new("down", l))
    o.location = (x, y, z - 0.03)
    return hidden(o)


def sheen(strips, colour="#eaf2ff", power=0.8, lean=0.42):
    """Tall bright shapes across the street, seen only in the glass, at a slant: (x, width) each."""
    bright = mat("across", "#000000", 1, emit=(colour, power))
    for x, wide in strips:
        o = box((x, -view.back - 6, view.high / 2), (wide, 0.02, view.high * 3), bright, 0, (0, lean, 0))
        o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False


# ---------------------------------------------------------------- ground


def ground(stone, front=-14.0, inside=None, deep=12.0):
    """The pavement up to the front, and the floor behind it."""
    box((0, front / 2, -0.05), (40, -front, 0.1), stone, 0)
    if inside:
        box((0, deep / 2, -0.05), (40, deep, 0.1), inside, 0)


def flags(x0, x1, y0, y1, m, joint, long=0.9, wide=0.6):
    """Paving flags, whole ones, every other course shifted by half a flag."""
    box(((x0 + x1) / 2, (y0 + y1) / 2, -0.055), (x1 - x0, y1 - y0, 0.1), joint, 0)
    v, f = [], []
    y, row = y1, 0
    while y > y0 + 0.01:
        near = max(y0, y - wide)
        x = x0 - (long / 2 if row % 2 else 0)
        while x < x1:
            a, b, e = max(x, x0), min(x + long, x1), 0.006
            if b - a > 0.05:
                n = len(v)
                v += [(a + e, near + e, 0), (b - e, near + e, 0), (b - e, y - e, 0), (a + e, y - e, 0)]
                f.append((n, n + 1, n + 2, n + 3))
            x += long
        y, row = near, row + 1
    me = bpy.data.meshes.new("flags")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    link(bpy.data.objects.new("flags", me))


def kerb(y, stone, road, drop=0.13, wide=0.16):
    """The street's edge at depth y; everything nearer is the road. Lay `ground` only as far as y."""
    box((0, y - wide / 2, -drop / 2 - 0.02), (40, wide, drop + 0.04), stone, 0.02)
    box((0, y - wide - 6, -drop - 0.05), (40, 12, 0.1), road, 0)


# ---------------------------------------------------------------- glass


def pane(tint="#eef6f4", shine=0.14, rough=0.02):
    """Clear glass that lets light through as air does, with the street lying faintly in it."""
    m = bpy.data.materials.new("pane")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    clear = t.nodes.new("ShaderNodeBsdfTransparent")
    clear.inputs["Color"].default_value = rgb(tint)
    shiny = t.nodes.new("ShaderNodeBsdfGlossy")
    shiny.inputs["Roughness"].default_value = rough
    mix = t.nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = shine
    t.links.new(clear.outputs[0], mix.inputs[1])
    t.links.new(shiny.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], out.inputs[0])
    return m


def sheet(x0, x1, z0, z1, y, m):
    """One flat face, turned to the street."""
    me = bpy.data.meshes.new("sheet")
    me.from_pydata([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [], [(0, 1, 2, 3)])
    me.materials.append(m)
    o = link(bpy.data.objects.new("sheet", me))
    o.visible_shadow = False
    return o


def glazing(x0, x1, z0, z1, uprights, bars, frame, glass, bar=0.07, deep=0.16, y=0.0):
    """A glass wall: `uprights` and `bars` are where its frame stands and lies."""
    sheet(x0, x1, z0, z1, y + 0.01, glass)
    for x in uprights:
        box((x, y, (z0 + z1) / 2), (bar, deep, z1 - z0), frame, 0.008)
    # Bars lie a hair behind the uprights: two faces in one plane come out black.
    for z in bars:
        box(((x0 + x1) / 2, y + 0.006, z), (x1 - x0, deep - 0.02, bar), frame, 0.008)


def glass_leaves(frame, glass, handle=None, stile=0.07, rail=0.16, y=0.03, deep=0.05):
    """The doors themselves, filling the opening to the millimetre."""
    width, height, count, _, x = view.door
    each = width / count
    meeting(frame, y, deep)
    for k in range(count):
        c, w = x - width / 2 + each * (k + 0.5), each - 0.004
        for e in (-1, 1):
            box((c + e * (w - stile) / 2, y, height / 2), (stile, deep, height - 0.008), frame, 0.006)
        between = w - 2 * stile
        box((c, y, height - stile / 2 - 0.004), (between, deep, stile), frame, 0.006)
        box((c, y, rail / 2 + 0.004), (between, deep, rail), frame, 0.006)
        sheet(c - between / 2, c + between / 2, rail, height - stile, y, glass)
        if handle:
            inner = 1 if k == 0 else -1
            hx = c + inner * (w / 2 - stile - 0.05) if count == 2 else c + w / 2 - stile - 0.05
            for z in (0.95, 1.5):
                box((hx, y - 0.045, z), (0.02, 0.07, 0.02), handle, 0.004)
            box((hx, y - 0.085, 1.225), (0.032, 0.026, 0.8), handle, 0.012)


def meeting(m, y, deep):
    """What stands behind the line where two leaves meet, so the light beyond never shows through it."""
    _, height, count, _, x = view.door
    if count == 2:
        box((x, y + deep / 2 + 0.008, height / 2), (0.03, 0.012, height - 0.01), m, 0)


def timber_leaves(wood, glass, metal, kick=0.62, stile=0.11, y=0.0, deep=0.07, bar=None):
    """Glazed wooden doors: a panel to the knee, glass above it, a pull and a kick plate."""
    width, height, count, _, x = view.door
    each = width / count
    meeting(wood, y, deep)
    for k in range(count):
        c, w = x - width / 2 + each * (k + 0.5), each - 0.004
        inside = w - 2 * stile
        for e in (-1, 1):
            box((c + e * (w - stile) / 2, y, height / 2), (stile, deep, height - 0.008), wood, 0.008)
        for z, tall in ((stile / 2 + 0.06, stile + 0.11), (kick, stile), (height - stile / 2 - 0.004, stile)):
            box((c, y, z), (inside, deep, tall), wood, 0.008)
        middle = (stile + 0.115 + kick - stile / 2) / 2
        box((c, y + 0.015, middle), (inside, 0.03, kick - 0.2), wood, 0)
        box((c, y - 0.004, middle), (inside - 0.09, 0.03, kick - stile - 0.24), wood, 0.012)
        sheet(c - inside / 2, c + inside / 2, kick, height - stile, y, glass)
        if bar:
            box((c, y, bar), (inside, deep - 0.02, 0.04), wood, 0.006)
        side = 1 if k == 0 else -1
        hx = c + side * (w - stile) / 2
        for z in (1.0, 1.42):
            box((hx, y - 0.06, z), (0.018, 0.07, 0.018), metal, 0.004)
        box((hx, y - 0.095, 1.21), (0.026, 0.026, 0.54), metal, 0.011)
        box((c, y - deep / 2 - 0.002, 0.09), (w - 0.05, 0.004, 0.12), metal, 0)


def panel_leaves(wood, metal=None, rows=((0.14, 0.42), (0.47, 0.93)), lanes=1, y=0.0, deep=0.07, handle="knob"):
    """Solid panelled doors. `rows` are the panels from the foot to the top, as shares of the height."""
    width, height, count, _, x = view.door
    each = width / count
    meeting(wood, y, deep)
    for k in range(count):
        c, w = x - width / 2 + each * (k + 0.5), each - 0.004
        box((c, y + 0.015, height / 2), (w, deep, height - 0.008), wood, 0.006)
        lane = (w - 0.12) / lanes
        for low, top in rows:
            z, tall = (low + top) / 2 * height, (top - low) * height
            for n in range(lanes):
                cx = c - (w - 0.12) / 2 + lane * (n + 0.5)
                near = y + 0.015 - deep / 2
                for q in (-1, 1):
                    box((cx + q * (lane / 2 - 0.05), near, z), (0.03, 0.024, tall), wood, 0.008)
                    box((cx, near, z + q * (tall / 2 - 0.015)), (lane - 0.1, 0.024, 0.03), wood, 0.008)
                box((cx, near, z), (lane - 0.2, 0.014, tall - 0.12), wood, 0.012)
        if metal:
            side = 1 if k == 0 else -1
            hx = c + side * (w / 2 - 0.075)
            if handle == "knob":
                knob = [(0, 0.085), (0.034, 0.075), (0.042, 0.055), (0.03, 0.03), (0.014, 0.02), (0.014, 0.008), (0.035, 0.006), (0.036, 0)]
                lathe(knob, (hx, y - 0.02, 1.02), metal, 32, (math.pi / 2, 0, 0))
            else:
                box((hx, y - 0.075, 1.05), (0.026, 0.026, 0.5), metal, 0.011)
                for z in (0.87, 1.23):
                    box((hx, y - 0.045, z), (0.018, 0.06, 0.018), metal, 0.004)
            box((c, y - 0.024, 0.09), (w - 0.06, 0.006, 0.13), metal, 0)


def sash(x, z, wide, tall, frame, panes, y=0.0, sill=None):
    """A sash window let into a wall whose face is at y: two lights of two, a sill under it."""
    box((x, y, z), (wide + 0.14, 0.12, tall + 0.14), frame, 0.01)
    box((x, y - 0.055, z), (wide, 0.03, tall), panes, 0)
    box((x, y - 0.075, z), (0.04, 0.03, tall), frame, 0)
    box((x, y - 0.08, z), (wide, 0.03, 0.06), frame, 0)
    box((x, y - 0.1, z - tall / 2 - 0.1), (wide + 0.3, 0.26, 0.09), sill or frame, 0.02)


def bricks(x0, x1, z0, z1, y, tones, mortar, brick=(0.215, 0.065), gap=0.01, seed=3, deep=0.1):
    """A brick wall whose face is at depth y: whole courses, every other one shifted by half a brick."""
    pick = random.Random(seed)
    box(((x0 + x1) / 2, y + deep / 2 + 0.008, (z0 + z1) / 2), (x1 - x0, deep, z1 - z0), mortar, 0)
    lots = [([], []) for _ in tones]
    long, tall = brick
    row = 0
    z = z0
    while z < z1 - 0.01:
        top = min(z1, z + tall)
        x = x0 - (long / 2 if row % 2 else 0)
        while x < x1:
            a, b = max(x, x0), min(x + long, x1)
            if b - a > 0.02:
                v, f = lots[pick.randrange(len(tones))]
                out = y - pick.uniform(0, 0.004)
                n, e = len(v), 0.004
                v += [(a, y + 0.02, z), (b, y + 0.02, z), (b, y + 0.02, top), (a, y + 0.02, top)]
                v += [(a + e, out, z + e), (b - e, out, z + e), (b - e, out, top - e), (a + e, out, top - e)]
                f += [[n + 4, n + 5, n + 6, n + 7]]
                f += [[n + k, n + (k + 1) % 4, n + 4 + (k + 1) % 4, n + 4 + k] for k in range(4)]
            x += long + gap
        z += tall + gap
        row += 1
    for (v, f), m in zip(lots, tones):
        if v:
            me = bpy.data.meshes.new("bricks")
            me.from_pydata(v, [], f)
            me.materials.append(m)
            link(bpy.data.objects.new("bricks", me))


def surround(frame, bar=0.09, deep=0.3, y=0.0):
    """The frame round the opening, just outside it."""
    width, height, _, _, x = view.door
    for q in (-1, 1):
        box((x + q * (width / 2 + bar / 2), y, (height + bar) / 2), (bar, deep, height + bar), frame, 0.008)
    box((x, y, height + bar / 2), (width, deep, bar), frame, 0.008)


def beyond(still, high, y=3.0, foot=0.0, centre=0.5, feet=0.9, power=1.0, soft=1.0, tint=(255, 250, 240)):
    """A still of the game itself, seen through the doorway: the place he is going out into.

    `high` metres tall, standing at depth y with its row `feet` (a share from its top) on the ground
    and its column `centre` in the middle of the doorway.
    """
    from PIL import Image, ImageChops, ImageFilter

    picture = Image.open(f"{ROOT}/apps/client/public/media/stills/{still}.webp").convert("RGB")
    picture = picture.filter(ImageFilter.GaussianBlur(soft * picture.width / 1600))
    draft = f"{WORK}/beyond-{still}.png"
    ImageChops.multiply(picture, Image.new("RGB", picture.size, tint)).save(draft)
    wide = high * picture.width / picture.height
    left, low = -centre * wide, foot - (1 - feet) * high
    m = bpy.data.materials.new("beyond")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    e = t.nodes.new("ShaderNodeEmission")
    e.inputs[1].default_value = power
    i = t.nodes.new("ShaderNodeTexImage")
    i.image = bpy.data.images.load(draft)
    i.extension = "EXTEND"
    t.links.new(i.outputs[0], e.inputs[0])
    t.links.new(e.outputs[0], out.inputs[0])
    o = sheet(left, left + wide, low, low + high, y, m)
    uv = o.data.uv_layers.new()
    for n, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[n].uv = c
    return o


def awning(x, wide, z, y, one, two, out=1.0, drop=0.42, toward=-1):
    """A striped blind over a shop, falling away from the front at depth y; `toward` -1 comes to us."""
    count = max(4, round(wide / 0.26))
    each = wide / count
    for k in range(count):
        a = x - wide / 2 + k * each
        me = bpy.data.meshes.new("awning")
        far = y + toward * out
        me.from_pydata(
            [(a, y, z), (a + each, y, z), (a + each, far, z - drop), (a, far, z - drop)]
            + [(a + each, far, z - drop - 0.17), (a + each / 2, far, z - drop - 0.22), (a, far, z - drop - 0.17)],
            [],
            [(0, 1, 2, 3), (3, 2, 4, 5, 6)],
        )
        me.materials.append(one if k % 2 else two)
        link(bpy.data.objects.new("awning", me))
    for q in (-1, 1):
        me = bpy.data.meshes.new("cheek")
        end, far = x + q * wide / 2, y + toward * out
        me.from_pydata([(end, y, z), (end, far, z - drop), (end, far, z - drop - 0.17), (end, y, z - drop - 0.17)], [], [(0, 1, 2, 3)])
        me.materials.append(two)
        link(bpy.data.objects.new("cheek", me))


def brickwork(colour, other, mortar="#c9bba8", rough=0.85, long=0.225, tall=0.075):
    """Brick as a material, for walls far enough off that no brick is seen alone. Near ones: `bricks`."""
    m = mat("brickwork", colour, rough)
    t = m.node_tree
    where = t.nodes.new("ShaderNodeTexCoord")
    part = t.nodes.new("ShaderNodeSeparateXYZ")
    add = t.nodes.new("ShaderNodeMath")
    flat = t.nodes.new("ShaderNodeCombineXYZ")
    wall = t.nodes.new("ShaderNodeTexBrick")
    for key, value in (("Color1", rgb(colour)), ("Color2", rgb(other)), ("Mortar", rgb(mortar))):
        wall.inputs[key].default_value = value
    for key, value in (("Scale", 1), ("Mortar Size", 0.007), ("Brick Width", long), ("Row Height", tall)):
        wall.inputs[key].default_value = value
    t.links.new(where.outputs["Object"], part.inputs[0])
    t.links.new(part.outputs[0], add.inputs[0])
    t.links.new(part.outputs[1], add.inputs[1])
    t.links.new(add.outputs[0], flat.inputs[0])
    t.links.new(part.outputs[2], flat.inputs[1])
    t.links.new(flat.outputs[0], wall.inputs[0])
    t.links.new(wall.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def houses(y, walls, blinds, snow=None, seed=2, bay=5.4, high=11.0, start=-16.0, count=6, lamp="#ffd9a0", lights=0.3, blind=(2.98, 1.0, 0.42)):
    """A row of town houses facing us at depth y: shops lit downstairs, sash windows up to the roofs.

    Stand a run of them along a street with `placed`.
    """
    pick = random.Random(seed)
    stone = mat("stone across", "#d8cdbb", 0.8)
    frame = mat("frame across", "#efe9dc", 0.6)
    panes = mat("panes across", "#41566e", 0.12, coat=1)
    warm = mat("window across", "#ffe0b0", 0.6, emit=(lamp, 1.5))
    within = mat("inside across", "#d9b98c", 0.9, emit=(lamp, 0.8))
    glass = pane()
    fronts = [mat("shop across", c, 0.45, coat=0.3) for c in ("#23333a", "#4a2b2a", "#24443a", "#2b2f4a")]
    for k in range(count):
        x = start + bay * (k + 0.5)
        tall = high + pick.uniform(-1.4, 1.4)
        front = fronts[pick.randrange(4)]
        box((x, y + 2.2, tall / 2 + 1.7), (bay, 4.4, tall - 3.4), walls[k % len(walls)], 0)
        box((x, y - 0.06, tall), (bay, 0.4, 0.3), stone, 0.03)
        box((x, y - 0.02, 3.55), (bay, 0.25, 0.16), stone, 0.02)
        if snow:
            box((x, y - 0.08, tall + 0.19), (bay, 0.5, 0.1), snow, 0.05)
            box((x, y - 0.04, 3.67), (bay, 0.3, 0.09), snow, 0.04)
        box((x, y + 1.3, 1.7), (bay, 0.1, 3.4), within, 0)
        box((x, y, 3.2), (bay, 0.2, 0.5), front, 0.01)
        box((x, y, 0.3), (bay, 0.2, 0.6), front, 0.01)
        for q in (-1, 1):
            box((x + q * (bay / 2 - 0.14), y, 1.7), (0.28, 0.24, 3.4), front, 0.01)
        for q in (-0.17, 0.17):
            box((x + q * bay, y, 1.7), (0.09, 0.2, 2.6), front, 0.01)
        sheet(x - bay / 2, x + bay / 2, 0.6, 2.95, y, glass)
        glow((x, y + 0.6, 2.9), (x, y + 0.7, 0), 1.6, 26, lamp, 0.5)
        one, two = blinds[k % len(blinds)]
        awning(x, bay - 0.8, blind[0], y - 0.08, one, two, blind[1], blind[2])
        for row in range(int((tall - 4.4) / 2.5) + 1):
            for q in (-1, 0, 1):
                c, z = x + q * bay * 0.3, 4.95 + row * 2.5
                box((c, y - 0.02, z), (1.02, 0.1, 1.62), frame, 0.01)
                box((c, y - 0.06, z), (0.86, 0.04, 1.46), warm if pick.random() < lights else panes, 0)
                box((c, y - 0.09, z), (0.05, 0.03, 1.46), frame, 0)
                box((c, y - 0.094, z), (0.86, 0.03, 0.05), frame, 0)
                box((c, y - 0.1, z - 0.88), (1.2, 0.24, 0.09), snow or stone, 0.02)


def gabled(at, wide, deep, eaves, rise, wall, roof, turn=0, over=0.35, trim=None):
    """A house with its gable to us: walls, two slopes with their edges, and a board along the gable."""
    with placed(at, turn):
        half = wide / 2
        front = [(-half, 0), (half, 0), (half, eaves), (0, eaves + rise), (-half, eaves)]
        cutout(front, (0, deep / 2, 0), deep, wall)
        slope = math.hypot(half, rise)
        lean = math.atan2(rise, half)
        for q in (-1, 1):
            long = slope + over
            c, z = q * (half - long / 2 * math.cos(lean) + over * math.cos(lean)), eaves + rise - long / 2 * math.sin(lean)
            box((c, deep / 2, z + 0.09), (long, deep + 2 * over, 0.14), roof, 0.02, (0, q * lean, 0))
            if trim:
                box((c, -over - 0.02, z + 0.02), (long, 0.05, 0.22), trim, 0.01, (0, q * lean, 0))


def tower(x, y, wide, tall, wall="#aeb8c6", panes="#5b7696"):
    """A high building far off, its windows in the material: for a skyline, never for a front."""
    m = mat("tower", wall, 0.6)
    t = m.node_tree
    grid = t.nodes.new("ShaderNodeTexBrick")
    grid.offset = 0
    for key, value in (("Color1", rgb(panes)), ("Color2", rgb(panes)), ("Mortar", rgb(wall))):
        grid.inputs[key].default_value = value
    for key, value in (("Scale", 1), ("Mortar Size", 0.32), ("Brick Width", 2.0), ("Row Height", 3.2)):
        grid.inputs[key].default_value = value
    where = t.nodes.new("ShaderNodeTexCoord")
    turn = t.nodes.new("ShaderNodeMapping")
    turn.inputs["Rotation"].default_value = (math.pi / 2, 0, 0)
    t.links.new(where.outputs["Object"], turn.inputs[0])
    t.links.new(turn.outputs[0], grid.inputs[0])
    t.links.new(grid.outputs[0], t.nodes["Principled BSDF"].inputs["Base Color"])
    box((x, y, tall / 2), (wide, wide, tall), m, 0)
    box((x, y, tall + wide * 0.12), (wide * 0.6, wide * 0.6, wide * 0.24), mat("top", wall, 0.7), 0)


def cutout(points, at, deep, m, bev=0.0, holes=()):
    """A flat shape cut from board, facing us: `points` are x and z about its own middle, `holes` more of the same.

    A wall with an arch in it is one of these.
    """
    c = bpy.data.curves.new("cutout", "CURVE")
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth = "2D", "BOTH", deep / 2, bev
    c.materials.append(m)
    for shape in (points, *holes):
        line = c.splines.new("POLY")
        line.points.add(len(shape) - 1)
        line.use_cyclic_u = True
        for p, (x, z) in zip(line.points, shape):
            p.co = (x, z, 0, 1)
    o = link(bpy.data.objects.new("cutout", c))
    o.location, o.rotation_euler = at, (math.pi / 2, 0, 0)
    return o


def archway(half, spring, foot=0.0, steps=32):
    """The outline of an arched opening, for a hole in a `cutout`: `half` its width, `spring` where it starts to turn."""
    turns = [math.pi * k / steps for k in range(steps + 1)]
    return [(half, foot), *((half * math.cos(a), spring + half * math.sin(a)) for a in turns), (-half, foot)]


def rounded(wide, tall, radius, steps=8):
    """Points of a rectangle with round corners, for `cutout`."""
    out = []
    for k, (q, w) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        cx, cz = q * (wide / 2 - radius), w * (tall / 2 - radius)
        for n in range(steps + 1):
            a = math.pi / 2 * (k + n / steps)
            out.append((cx + radius * math.cos(a), cz + radius * math.sin(a)))
    return out


def heart(size):
    """Points of a heart `size` metres across, for `cutout`."""
    turns = [k * math.tau / 60 for k in range(60)]
    points = []
    for t in turns:
        z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        points.append((size / 2 * math.sin(t) ** 3, size / 32 * (z if z > 0 else z * 0.78)))
    return points


# ---------------------------------------------------------------- signs


def width_of(o):
    bpy.context.view_layer.update()
    return o.dimensions.x


def lettering(words, at, wide, face, side=None, font="wide", depth=0.03, most=9.0):
    """The name, drawn to fill `wide` metres (no taller than `most`), standing proud of what it is on.

    `face` is a material: a lit one for a lit sign, metal for metal. Returns the letters.
    """
    o = text(words, at, 1.0, face, font, depth=depth)
    size = min(most, wide / width_of(o))
    o.data.size, o.data.extrude = size, depth
    if side:
        o.data.materials.append(side)
        o.data.bevel_depth = 0.0
    return o


def lit(colour="#ffffff", power=3.0):
    return mat("letters", colour, 0.5, emit=(colour, power))


def halo(words, at, wide, face, colour, power=9.0, font="wide", most=9.0):
    """Letters of solid stuff standing off the wall, with their light behind them."""
    x, y, z = at
    behind = lettering(words, (x, y + 0.055, z), wide, lit(colour, power), None, font, 0.004, most)
    behind.data.offset = 0.012
    return lettering(words, at, wide, face, None, font, 0.03, most)


# ---------------------------------------------------------------- greenery


def leaves(at, size, m, count=None, leaf=0.055, seed=1, soft=0.75):
    """A clipped bush or a hedge: `size` metres across, deep and high, standing at `at`, leaves all over it."""
    pick = random.Random(seed)
    w, d, h = size
    faces = [(d * h, 0), (w * h, 1), (w * d, 2)]
    area = 2 * sum(a for a, _ in faces)
    v, f = [], []
    for _ in range(count or int(area * 1.25 / leaf**2)):
        axis = pick.choices([k for _, k in faces], [a for a, _ in faces])[0]
        p = [pick.uniform(-1, 1) for _ in range(3)]
        p[axis] = pick.choice((-1, 1))
        # round the corners off, more on a small bush than along a hedge; `soft` 1 is a ball
        far = math.sqrt(sum(c * c for c in p))
        ease = [min(size) / one * soft for one in size]
        c = [at[k] + p[k] * (1 - ease[k] * (1 - 1 / far)) * size[k] / 2 * pick.uniform(0.88, 1.03) for k in range(3)]
        c[2] += h / 2
        t, u = pick.uniform(0, math.tau), pick.uniform(-0.9, 0.9)
        one = (math.cos(t) * math.cos(u), math.sin(t) * math.cos(u), math.sin(u))
        two = (-math.sin(t) * 0.5, math.cos(t) * 0.5, pick.uniform(-0.3, 0.3))
        long = leaf * pick.uniform(0.7, 1.3)
        b = len(v)
        for a, q in ((-1, 0), (0, -0.8), (1, 0), (0, 0.8)):
            v.append([c[k] + long * (one[k] * a + two[k] * q) for k in range(3)])
        f.append((b, b + 1, b + 2, b + 3))
    me = bpy.data.meshes.new("leaves")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    inner = [max(q - 0.32 * min(size), q * 0.6) for q in size]
    box((at[0], at[1], at[2] + h / 2), inner, mat("within", "#2c4326", 0.95), min(size) * 0.3)
    return link(bpy.data.objects.new("leaves", me))


def lawn(x0, x1, y0, y1, tone="#86b45a", z=0.0, seed=1):
    """Mown grass: fine blades, standing, in the two greens a mower leaves."""
    pick = random.Random(seed)
    for part, m in enumerate((mat("mown", tone, 0.8), mat("mown away", tone, 0.55))):
        v, f = [], []
        for _ in range(int((x1 - x0) * (y1 - y0) * 620)):
            x, y = pick.uniform(x0, x1), pick.uniform(y0, y1)
            if int((x + 100) / 0.55) % 2 != part:
                continue
            a, high, thin = pick.uniform(0, math.pi), pick.uniform(0.035, 0.06), 0.007
            lean, n = pick.uniform(-0.02, 0.02), len(v)
            c, s = math.cos(a) * thin, math.sin(a) * thin
            v += [(x - c, y - s, z), (x + c, y + s, z), (x + lean, y + lean, z + high)]
            f.append((n, n + 1, n + 2))
        me = bpy.data.meshes.new("lawn")
        me.from_pydata(v, [], f)
        me.materials.append(m)
        link(bpy.data.objects.new("lawn", me))
    box(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.045), (x1 - x0, y1 - y0, 0.1), mat("earth", tone, 0.95), 0)


def tree(x, y, tall, leaf, seed=1, trunk="#6a5341"):
    """A round-headed street or park tree in leaf."""
    bare_tree(x, y, tall * 0.92, mat("bark", trunk, 0.9, noise=30, bump=0.4), None, seed, 3)
    pick = random.Random(seed)
    for k in range(7):
        a, r = k * math.tau / 6, tall * (0.19 if k < 6 else 0)
        size = tall * pick.uniform(0.3, 0.42)
        at = (x + math.cos(a) * r, y + math.sin(a) * r, tall * pick.uniform(0.42, 0.62))
        leaves(at, (size, size, size * 0.8), leaf, None, tall * 0.02, seed * 9 + k, 1.0)


def bare_tree(x, y, tall, bark, snow=None, seed=1, forks=5):
    """A tree in winter: branches that fork, and snow along the thick ones."""
    pick = random.Random(seed)
    v, f, sv, sf = [], [], [], []

    def limb(at, way, long, thick, left):
        end = [at[i] + way[i] * long for i in range(3)]
        n = len(v)
        for p, r in ((at, thick), (end, thick * 0.72)):
            v.extend((p[0] + math.cos(k * math.tau / 7) * r, p[1] + math.sin(k * math.tau / 7) * r, p[2]) for k in range(7))
        f.extend((n + k, n + (k + 1) % 7, n + 7 + (k + 1) % 7, n + 7 + k) for k in range(7))
        if snow and left < forks - 1 and abs(way[2]) < 0.9:
            n = len(sv)
            for p, r in ((at, thick), (end, thick * 0.72)):
                sv.extend(((p[0] - r, p[1], p[2] + r * 0.6), (p[0], p[1], p[2] + r * 1.9), (p[0] + r, p[1], p[2] + r * 0.6)))
            sf.extend(((n, n + 1, n + 4, n + 3), (n + 1, n + 2, n + 5, n + 4)))
        if left == 0:
            return
        start = pick.uniform(0, math.tau)
        for k in range(3 if left > 1 else 2):
            a, out = start + k * math.tau / 3 + pick.uniform(-0.4, 0.4), pick.uniform(0.35, 0.75)
            turn = (way[0] + math.cos(a) * out, way[1] + math.sin(a) * out, way[2] * 0.9 + 0.12)
            size = math.sqrt(sum(c * c for c in turn))
            limb(end, [c / size for c in turn], long * pick.uniform(0.66, 0.84), thick * 0.62, left - 1)

    limb((x, y, 0), (0, 0, 1), tall * 0.3, tall * 0.022, forks)
    for points, faces, m in ((v, f, bark), (sv, sf, snow)):
        if points:
            me = bpy.data.meshes.new("tree")
            me.from_pydata(points, [], faces)
            me.materials.append(m)
            for q in me.polygons:
                q.use_smooth = True
            link(bpy.data.objects.new("tree", me))


def palm(x, y, tall, seed=1, lean=0.12):
    """A coast palm: a trunk that leans, and a crown of split fronds."""
    pick = random.Random(seed)
    trunk, green = mat("palm trunk", "#8f7355", 0.9, noise=20, bump=0.6), mat("frond", "#5f9148", 0.5)
    spots = [(x + lean * tall * (k / 8) ** 2, y, tall * k / 8) for k in range(9)]
    for a, b in zip(spots, spots[1:]):
        r = 0.13 * tall / 6 * (1.35 - 0.6 * a[2] / tall)
        lathe([(r * 1.12, 0), (r, b[2] - a[2] + 0.02)], a, trunk, 12)
    top = spots[-1]
    v, f = [], []
    for k in range(17):
        a = k * math.tau / 17 + pick.uniform(-0.15, 0.15)
        long, up = tall * pick.uniform(0.3, 0.42), pick.uniform(0.25, 0.8)
        spine = []
        for n in range(9):
            t = n / 8
            out, z = long * t, long * (up * t - (0.55 + up) * t * t)
            spine.append((top[0] + math.cos(a) * out, top[1] + math.sin(a) * out, top[2] + z))
        for n in range(1, 8):
            step = [spine[n + 1][i] - spine[n][i] for i in range(3)]
            for h in (0.0, 0.5):
                at = [spine[n][i] + step[i] * h for i in range(3)]
                w = long * 0.3 * math.sin(math.pi * min(1, (n + h) / 8 * 0.9 + 0.1))
                for q in (-1, 1):
                    side = (-math.sin(a) * q + math.cos(a) * 0.45, math.cos(a) * q + math.sin(a) * 0.45, -0.4)
                    b = len(v)
                    v.extend((at, [at[i] + step[i] * 0.42 for i in range(3)], [at[i] + side[i] * w for i in range(3)]))
                    f.append((b, b + 1, b + 2))
        rod(spine, 0.012 * tall / 6, green)
    me = bpy.data.meshes.new("fronds")
    me.from_pydata(v, [], f)
    me.materials.append(green)
    link(bpy.data.objects.new("fronds", me))


def lamp_post(x, y, tall, metal, colour="#ffd9a0", power=6):
    lathe([(0.075, 0), (0.075, 0.3), (0.045, 0.4), (0.035, tall), (0, tall + 0.02)], (x, y, 0), metal)
    lathe([(0, 0), (0.09, 0.03), (0.15, 0.32), (0, 0.33)], (x, y, tall), mat("lantern", "#ffffff", emit=(colour, power)))
    lathe([(0.19, 0), (0.05, 0.12), (0, 0.17)], (x, y, tall + 0.33), metal)


def bulbs(points, sag=0.3, each=0.32, colour="#ffd08a", power=18, cable=None):
    """A string of lamps hung from point to point."""
    glowing = mat("bulb", "#ffffff", emit=(colour, power))
    black = cable or mat("cable", "#22262a", 0.6)
    for a, b in zip(points, points[1:]):
        n = max(2, round(math.dist(a, b) / each))
        spots = []
        for i in range(n + 1):
            t = i / n
            spots.append([a[k] + (b[k] - a[k]) * t for k in range(3)])
            spots[-1][2] -= sag * 4 * t * (1 - t)
        rod(spots, 0.006, black)
        for q in spots[1:-1]:
            lathe([(0, -0.085), (0.026, -0.065), (0.03, -0.045), (0.014, -0.012), (0, 0)], q, glowing, 12)


def rod(spots, thick, m, smooth=False):
    """A round bar through the given points: cables, arches, rails, handles."""
    c = bpy.data.curves.new("rod", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution = "3D", thick, 4
    c.materials.append(m)
    line = c.splines.new("NURBS" if smooth else "POLY")
    line.points.add(len(spots) - 1)
    if smooth:
        line.use_endpoint_u, line.order_u = True, 4
    for p, q in zip(line.points, spots):
        p.co = (*q, 1)
    return link(bpy.data.objects.new("rod", c))


# ---------------------------------------------------------------- gates


def iron_leaves(iron, knob=None, gap=0.125, bands=(0.12, 1.05, 1.2), y=0.0):
    """Gates of upright bars: what is behind them shows between."""
    width, height, count, _, x = view.door
    each = width / count
    for k in range(count):
        c, w = x - width / 2 + each * (k + 0.5), each - 0.01
        for e in (-1, 1):
            box((c + e * (w / 2 - 0.022), y, height / 2), (0.044, 0.05, height - 0.01), iron, 0.006)
        for z in (*bands, height - 0.03):
            box((c, y, z), (w - 0.06, 0.036, 0.04), iron, 0.005)
        n = max(2, round((w - 0.09) / gap))
        for i in range(1, n):
            at = c - (w - 0.088) / 2 + i * (w - 0.088) / n
            lathe([(0.011, 0.04), (0.011, height - 0.05)], (at, y, 0), iron, 10)
        if knob:
            hx = c + (1 if k == 0 else -1) * (w / 2 - 0.022)
            lathe([(0, 0), (0.035, 0.012), (0.035, 0.03), (0, 0.045)], (hx, y - 0.03, 1.12), knob, 24, (math.pi / 2, 0, 0))


def lattice_leaves(iron, knob=None, step=0.24, y=0.0, tall=None):
    """A market's folding gate: crossed flat bars that close up like a fan as it slides.

    `tall` stops it short of the opening's top: the street shows over it.
    """
    width, height, count, _, x = view.door
    height = tall or height
    each = width / count
    for k in range(count):
        a = x - width / 2 + each * k
        n = max(2, round(each / step))
        run, rows = each / n, max(1, round((height - 0.16) / (step * 1.7)))
        rise = (height - 0.16) / rows
        for i in range(n + 1):
            at = min(max(a + i * run, a + 0.018), a + each - 0.018)
            box((at, y + 0.012, height / 2), (0.024, 0.014, height - 0.02), iron, 0.003)
        lean = math.atan2(rise, run)
        for i in range(n):
            for j in range(rows):
                cx, cz = a + (i + 0.5) * run, 0.08 + (j + 0.5) * rise
                for q in (-1, 1):
                    at = (cx, y - 0.004 - (q + 1) * 0.006, cz)
                    box(at, (math.hypot(run, rise), 0.01, 0.02), iron, 0.002, (0, -q * lean, 0))
                stud = [(0, 0.018), (0.012, 0.012), (0.013, 0)]
                lathe(stud, (cx, y - 0.012, cz), knob or iron, 10, (math.pi / 2, 0, 0))
        for z in (0.04, height - 0.04):
            box((a + each / 2, y, z), (each, 0.05, 0.05), iron, 0.006)
        if knob:
            box((a + (each - 0.05 if k == 0 else 0.05), y - 0.04, height * 0.7), (0.05, 0.03, min(0.26, height / 4)), knob, 0.012)


def slatted_leaves(wood, metal=None, slat=0.09, gap=0.025, upright=False, y=0.0, frame=0.08):
    """Gates of boards in a frame."""
    width, height, count, _, x = view.door
    each = width / count
    for k in range(count):
        c, w = x - width / 2 + each * (k + 0.5), each - 0.008
        for e in (-1, 1):
            box((c + e * (w - frame) / 2, y, height / 2), (frame, 0.07, height - 0.008), wood, 0.008)
        for z in (frame / 2 + 0.004, height - frame / 2 - 0.004):
            box((c, y, z), (w - 2 * frame, 0.07, frame), wood, 0.008)
        long, tall = w - 2 * frame, height - 2 * frame - 0.008
        n = int(((long if upright else tall) + gap) / (slat + gap))
        step = (long if upright else tall) / n
        for i in range(n):
            if upright:
                box((c - long / 2 + step * (i + 0.5), y, height / 2), (step - gap, 0.035, tall), wood, 0.006)
            else:
                box((c, y, frame + step * (i + 0.5)), (long, 0.035, step - gap), wood, 0.006)
        if metal:
            hx = c + (1 if k == 0 else -1) * (w - frame) / 2
            for z in (0.98, 1.3):
                box((hx, y - 0.06, z), (0.018, 0.07, 0.018), metal, 0.004)
            box((hx, y - 0.095, 1.14), (0.028, 0.028, 0.44), metal, 0.011)


# ---------------------------------------------------------------- people


TALL = 1.09  # `PERSON_HEIGHT_M` in packages/content/src/size.ts
LIMBS = {
    "Arm": "ForeArm",
    "ForeArm": "Hand",
    "UpLeg": "Leg",
    "Leg": "Foot",
}


def slim(body, rig):
    """Draws a body in about its own bones, as the game does: `scene/slimBody.ts` and `CHARACTER_SIZE.slim`."""
    here = body.matrix_world.inverted() @ rig.matrix_world
    bones = {b.name.split(":")[-1].replace("mixamorig", ""): here @ b.head_local for b in rig.data.bones}
    trunk = {n for n in bones if n in ("Hips", "LeftShoulder", "RightShoulder") or n.startswith("Spine")}
    names = {g.index: g.name.split(":")[-1].replace("mixamorig", "") for g in body.vertex_groups}
    axes = {}
    for n in bones:
        side = next((q for q in ("Left", "Right") if n.startswith(q)), "")
        to = LIMBS.get(n[len(side) :])
        a, b = (bones["Hips"], bones["Neck"]) if n in trunk else (bones[n], bones.get(side + to) if to and side else None)
        if b is not None and (b - a).length > 0:
            axes[n] = (a, (b - a).normalized())
    points = body.data.vertices
    tall = max(v.co.z for v in points) - min(v.co.z for v in points)
    low, rise = bones["Hips"].z, bones["Neck"].z - bones["Hips"].z
    widest = [0.0] * 8
    for v in points:
        k = math.floor((v.co.z - low) / rise * 8)
        if 0 <= k < 8 and sum(g.weight for g in v.groups if names[g.group] in trunk) >= 0.8:
            widest[k] = max(widest[k], abs(v.co.x - bones["Hips"].x))
    share = min(1, max(0, (sorted(widest)[4] / tall - 0.1) / 0.08))
    keeps = 0.8 + (0.68 - 0.8) * share
    for v in points:
        moved = v.co * 0
        for g in v.groups:
            if names[g.group] in axes:
                a, along = axes[names[g.group]]
                off = v.co - a
                off -= along * off.dot(along)
                if off.length > 0:
                    moved -= off * (g.weight * (1 - keeps) * min(off.length, 0.17 * tall) / off.length)
        v.co += moved


def person(who, clip, at, turn=0, frame=12, tall=TALL):
    """Somebody from the game, in one of their own moves and at their own size. `turn` 0 faces the street."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{WORK}/people/{who}.glb")
    new = [o for o in bpy.data.objects if o not in before]
    rig = next(o for o in new if o.type == "ARMATURE")
    moves = rig.animation_data
    tracks = {t.name: t for t in moves.nla_tracks}
    if clip not in tracks:
        raise SystemExit(f"{who} has no '{clip}', only {sorted(tracks)}")
    moves.action = None
    for name, track in tracks.items():
        track.mute = name != clip
    bpy.context.scene.frame_set(frame)
    body = max((o for o in new if o.type == "MESH"), key=lambda o: len(o.data.vertices))
    slim(body, rig)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(body.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    me.transform(body.matrix_world)
    for o in new:
        bpy.data.objects.remove(o)
    low = min(v.co.z for v in me.vertices)
    size = tall / (max(v.co.z for v in me.vertices) - low)
    o = link(bpy.data.objects.new(who, me))
    o.location = (at[0], at[1], at[2] - low * size if len(at) > 2 else -low * size)
    o.scale = (size,) * 3
    o.rotation_euler = (0, 0, math.radians(turn))
    for m in me.materials:
        b = m.node_tree.nodes.get("Principled BSDF") if m else None
        if b:
            b.inputs["Metallic"].default_value = 0
    return o


# ---------------------------------------------------------------- the game's own things


def prop(name, at, turn=0, tall=None, scale=1.0):
    """One of the game's own models standing at `at`: real goods and furniture, not blocks.

    `ls $THRESHOLD_WORK/props` names them. Its own size, or `tall` metres high.
    """
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{WORK}/props/{name}.glb")
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    points = [o.matrix_world @ v.co for o in new if o.type == "MESH" for v in o.data.vertices]
    low, top = min(p.z for p in points), max(p.z for p in points)
    if tall:
        scale = tall / (top - low)
    middle = [(min(p[i] for p in points) + max(p[i] for p in points)) / 2 for i in range(2)]
    whole = link(bpy.data.objects.new(name, None))
    for o in new:
        if o.parent is None:
            o.parent = whole
    c, s = math.cos(math.radians(turn)) * scale, math.sin(math.radians(turn)) * scale
    whole.location = (at[0] - middle[0] * c + middle[1] * s, at[1] - middle[0] * s - middle[1] * c, at[2] - low * scale)
    whole.scale = (scale,) * 3
    whole.rotation_euler = (0, 0, math.radians(turn))
    return whole


# ---------------------------------------------------------------- the picture


def draw(place):
    for family in FAMILIES:
        if not os.path.exists(f"{HERE}/entrances/{family}.py"):
            continue
        scene = getattr(importlib.import_module(f"entrances.{family}"), place.replace("-", "_"), None)
        if scene:
            return scene
    raise SystemExit(f"No entrance is called {place}.")


def apart():
    """Moves every box a hair from its neighbours: two faces in one plane come out black, close to."""
    bpy.context.view_layer.update()
    boxes = [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("box")]
    for k, o in enumerate(boxes):
        o.location.y -= (k % 9) * 0.0007
        # Grown by a fixed hair, never shrunk by a share: wide panels would part and show dark slits.
        o.scale.x *= 1 + (k % 11) * 0.0003 / max(o.dimensions.x, 0.01)
        o.scale.z *= 1 + (k % 7) * 0.0003 / max(o.dimensions.z, 0.01)


def main():
    place, what, *rest = sys.argv[1:]
    if what == "cut":
        os.execv(sys.executable, [sys.executable, f"{HERE}/crop.py", rest[0], place])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    draw(place)()
    apart()
    if view.door is None:
        raise SystemExit(f"{place} never says where its doorway is: call opening().")
    print("OPENING", json.dumps(shares()))
    out, samples, threads = rest[0], int(rest[1]), int(rest[2])
    kit.VIEW = (view.wide, view.high)
    kit.shoot(out, float(what), samples, view.eye, view.back, view.foot, threads)


if __name__ == "__main__":
    # The scenes import this file by name: one view, not two.
    sys.modules["entrance"] = sys.modules["__main__"]
    main()
