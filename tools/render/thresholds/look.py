"""Where the kit works, and the roommates' own shoes, cut from their models."""

import os

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
# Decoded models, fonts and drafts: `prepare.ts` and `prepare.py` fill it.
WORK = os.environ["THRESHOLD_WORK"]


def shoes(n):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f"{WORK}/{n}.glb")
    new = [o for o in bpy.data.objects if o not in before]
    m = [o for o in new if o.type == "MESH" and len(o.data.vertices) > 500][0]
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(
        m.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg
    )
    me.transform(m.matrix_world)
    names = {g.index: g.name for g in m.vertex_groups}
    foot = {i for i, k in names.items() if any(t in k for t in ("Foot", "Toe"))}
    w = [sum(g.weight for g in v.groups if g.group in foot) for v in m.data.vertices]
    for o in new:
        bpy.data.objects.remove(o)
    return me, w
