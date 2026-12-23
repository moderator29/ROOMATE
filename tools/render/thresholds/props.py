"""A sheet of the game's own models with their names, to choose from.

python props.py <first> <count> <out.png>
"""

import os
import sys

import bpy

import set as kit
from entrance import WORK, box, day, mat, prop, text
from look import ROOT  # noqa: F401  (the kit needs its folder on the path)

first, count, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
bpy.ops.wm.read_factory_settings(use_empty=True)
names = sorted(f[:-4] for f in os.listdir(f"{WORK}/props"))[first : first + count]
wall, ink = mat("wall", "#e9e6df", 0.9), mat("ink", "#1c2233", 0.9)
across = 12
for k, name in enumerate(names):
    x, z = (k % across - (across - 1) / 2) * 1.2, 8.4 - (k // across) * 1.4
    whole = prop(name, (x, 0, z), 0, 1.0)
    bpy.context.view_layer.update()
    points = [o.matrix_world @ v.co for o in whole.children_recursive if o.type == "MESH" for v in o.data.vertices]
    wide = max(p.x for p in points) - min(p.x for p in points)
    if wide > 1.1:
        for o in whole.children_recursive:
            if o.type == "MESH":
                o.hide_render = True
        prop(name, (x, 0, z), 0, 1.1 / wide)
    text(name.replace("kit-", ""), (x, -0.7, z - 0.13), 0.085, ink, "enamel")
box((0, 2, 4), (18, 0.1, 14), wall, 0)
day(1.0, 2.6, (-0.4, -1, 0.8))
kit.VIEW = (15, 9)
kit.shoot(out, 0.8, 10, 5.0, 14, 0.4, 2)
