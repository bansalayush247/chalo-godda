"""Vehicles of Godda for the game: lean shapes that wear a picture of worn paint, rust and dust baked from the full materials.

Every vehicle gives two models, its body and its glass, and two pictures: colours, and facts (shade, roughness, metal).
The first three colour channels of a point tell what takes the paint chosen by the game, what is a head lamp and what is a tail lamp.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

import kit
import pack
import town
from kit import box, card, lathe, leather, picture, place, plain, rgb, rod, rubber, steel, tube, worn

WHITE = "#f2f2f2"


def coat(name="coat", size=2.5, chips=0.45, dirt=0.75, streaks=0.3, seams=()):
    """Car paint in white, with dust thrown up from the road and thin dark gaps between the panels. seams: (axis, place, from z, to z)."""
    m = worn(name, WHITE, size, 0.24, chips=chips, dirt=dirt, vary=0.12, streaks=streaks, grain=0.05)
    n = kit.Nodes.__new__(kit.Nodes)
    n.mat, n.tree, n.bsdf = m, m.node_tree, m.node_tree.nodes["Principled BSDF"]
    n.pos = n.add("ShaderNodeNewGeometry").outputs["Position"]
    part = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs
    base = n.bsdf.inputs["Base Color"].links[0].from_socket
    mud = n.math("MULTIPLY", n.ramp(part["Z"], 0.62, 0.22), n.ramp(n.noise(5, 8, 0.7, None, n.pos), 0.3, 0.7, 0.35, 0.95))
    col = n.mix(mud, base, rgb("#7d6a50"))
    for axis, at, lo, hi in seams:
        d = n.math("ABSOLUTE", n.math("SUBTRACT", part[axis], at))
        inside = n.math("MULTIPLY", n.math("GREATER_THAN", part["Z"], lo), n.math("LESS_THAN", part["Z"], hi))
        if axis != "Z":
            inside = n.math("MULTIPLY", inside, n.math("GREATER_THAN", n.math("ABSOLUTE", part["X"]), 0.45))
        col = n.mix(n.math("MULTIPLY", inside, n.ramp(d, 0.011, 0.005)), col, rgb("#14110e"))
    n.put(n.bsdf.inputs["Base Color"], col)
    rough = n.bsdf.inputs["Roughness"].links[0].from_socket
    n.put(n.bsdf.inputs["Roughness"], n.math("MAXIMUM", rough, n.math("MULTIPLY", mud, 0.9)))
    m["part"] = "coat"
    return m


def told(mat, part):
    mat["part"] = part
    return mat


def basics():
    return {
        "tyre": rubber("tyre", 0.8, dust=0.8), "black": rubber("black", 1.2, "#1b1b1d", 0.35), "trim": worn("trim", "#2a2b2d", 1.5, 0.55, chips=0.2, dirt=0.6, vary=0.3),
        "steel": steel("chrome", 1.0, "#c9cccd", 0.18, 0.3), "rim": steel("rim", 0.8, "#a5a8aa", 0.32, 0.45), "seat": leather("seat", "#3a332f", 1.2, 0.5),
        "head": told(plain("head", "#eef1ee", 0.08), "head"), "tail": told(plain("tail", "#a5140f", 0.12), "tail"), "amber": plain("amber", "#d9730d", 0.15),
        "glass": told(plain("pane", "#7f9490", 0.04), "glass"), "plate": picture("plate", "plate.png", 0.4, age=0.25, size=0.6), "dark": plain("dark", "#0d0c0b", 0.8),
    }


def wheel(x, y, r, w, b, side, style="cap"):
    """A road wheel: tyre with shoulders, rim, and a hub that differs by kind."""
    tyre = [(r * 0.62, -w * 0.42), (r * 0.8, -w * 0.5), (r * 0.95, -w * 0.46), (r, -w * 0.3), (r, w * 0.3), (r * 0.95, w * 0.46), (r * 0.8, w * 0.5), (r * 0.62, w * 0.42)]
    parts = [lathe(tyre, b["tyre"], steps=70)]
    if style == "cap":
        parts.append(lathe([(0, w * 0.36), (r * 0.2, w * 0.38), (r * 0.26, w * 0.3), (r * 0.5, w * 0.34), (r * 0.6, w * 0.44), (r * 0.64, w * 0.4)], b["rim"], steps=60))
        for k in range(8):
            a = k * math.tau / 8
            parts.append(box((r * 0.2, r * 0.09, 0.012), (math.cos(a) * r * 0.42, math.sin(a) * r * 0.42, w * 0.33), b["dark"], 0.002, (0, 0, math.degrees(a))))
    else:
        parts.append(lathe([(0, w * 0.5), (r * 0.17, w * 0.5), (r * 0.2, w * 0.2), (r * 0.42, w * 0.05), (r * 0.52, w * 0.3), (r * 0.62, w * 0.46), (r * 0.65, w * 0.42)], b["rim"], steps=60))
        for k in range(6):
            a = k * math.tau / 6
            parts.append(lathe([(0, 0.02), (r * 0.05, 0.015), (r * 0.05, 0)], b["steel"], (math.cos(a) * r * 0.3, math.sin(a) * r * 0.3, w * 0.13), steps=18))
    hub = bpy.data.objects.new("wheel", None)
    bpy.context.collection.objects.link(hub)
    for p in parts:
        p.parent = hub
    place(hub, (x, y, r), (0, 90 * side, 0))


def shell(stations, mats, glazed, cuts=(), smooth=2, name="shell", along={}, across={}):
    """A car body drawn through cross sections from front to back.

    A station is (y, sill z, half width at the sill, widest z, widest, belt z, half width at the belt, roof z, half width of the roof).
    Where the roof lies on the belt there is a bonnet or a boot. glazed(i, k) tells which patches are glass.
    along: how hard the body is folded on the long line k; across: the same at station i, above the belt.
    """
    bm = bmesh.new()
    rows = []
    for y, z0, w0, z1, w1, z2, w2, z3, w3 in stations:
        half = [(0, z0), (w0 * 0.9, z0), (w0, z0 + 0.05), (w1, z1), (w1 * 0.995, (z1 + z2) / 2), (w2, z2), (w3 + (w2 - w3) * 0.12, z3 - (z3 - z2) * 0.12), (w3 * 0.86, z3), (0, z3 + 0.012)]
        rows.append(([bm.verts.new((x, y, z)) for x, z in half], [bm.verts.new((-x, y, z)) if x else None for x, z in half]))
    glass = []
    for i in range(len(rows) - 1):
        for s in (0, 1):
            a, b = rows[i], rows[i + 1]
            pick = lambda row, k: row[1][k] if s and row[1][k] else row[0][k]
            for k in range(8):
                quad = [pick(a, k), pick(a, k + 1), pick(b, k + 1), pick(b, k)]
                f = bm.faces.new(quad if s else quad[::-1])
                if glazed(i, k):
                    glass.append(f)
    for row, back in ((rows[0], False), (rows[-1], True)):
        for k in range(8):
            for s in (0, 1):
                quad = [row[0][k], row[0][k + 1], row[1][k + 1], row[1][k]] if s else None
                if not quad:
                    continue
                quad = [v for v in quad if v]
                bm.faces.new(quad if back else quad[::-1])
    edge = bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge")
    for i in range(len(rows)):
        for s in (0, 1):
            here = [rows[i][s][k] or rows[i][0][k] for k in range(9)]
            for k, hard in along.items():
                if i + 1 < len(rows):
                    e = bm.edges.get((here[k], rows[i + 1][s][k] or rows[i + 1][0][k]))
                    e[edge] = max(e[edge], hard)
            for k in range(5, 8) if i in across else ():
                e = bm.edges.get((here[k], here[k + 1]))
                e[edge] = max(e[edge], across[i])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    panes = set(glass)
    for e in bm.edges:
        if len(panes & set(e.link_faces)) == 1:
            e[edge] = 1.0
    if glass:
        bmesh.ops.inset_region(bm, faces=glass, thickness=0.022, depth=0.0, use_even_offset=True)
        for f in bmesh.ops.inset_region(bm, faces=glass, thickness=0.016, depth=0.0, use_even_offset=True)["faces"]:
            f.material_index = 2
        for f in glass:
            f.material_index = 1
    for e in bm.edges:
        kinds = {f.material_index for f in e.link_faces}
        if len(kinds) > 1:
            e[edge] = 1.0
    point = bm.verts.layers.float.get("crease_vert") or bm.verts.layers.float.new("crease_vert")
    for v in bm.verts:
        if any(e[edge] == 1.0 for e in v.link_edges):
            v[point] = 1.0
    for e in bm.edges:
        if all(v[point] == 1.0 for v in e.verts) and e.calc_length() < 0.06:
            e[edge] = 1.0
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = kit.own(me, name, mats[0])
    for e, hard in zip(me.edges, me.attributes["crease_edge"].data):
        e.use_edge_sharp = e.use_edge_sharp or hard.value == 1.0
    for m in mats[1:]:
        me.materials.append(m)
    sub = ob.modifiers.new("round", "SUBSURF")
    sub.levels = sub.render_levels = smooth
    for y, z, r in cuts:
        # A wheel arch: a round cut through the whole body, lined in black.
        tool = lathe([(0, -1.4), (r, -1.4), (r, 1.4), (0, 1.4)], mats[2], (0, y, z), (0, 90, 0), steps=84, name="tool")
        cut = ob.modifiers.new("arch", "BOOLEAN")
        cut.object, cut.operation, cut.solver, cut.material_mode = tool, "DIFFERENCE", "EXACT", "TRANSFER"
        tool.hide_render = True
        tool["tool"] = True
    return ob


# ---------------------------------------------------------------- one of each

def toto():
    town.toto(True)
    for m in bpy.data.materials:
        m["part"] = {"blue": "coat", "roof": "coat", "lamp": "head", "red": "tail", "screen": "glass"}.get(m.name, "")
        if m["part"] == "coat":
            base = next(n for n in m.node_tree.nodes if n.type == "MIX" and not n.inputs[6].links and n.inputs[6].default_value[:3] != (0.5, 0.5, 0.5))
            old = tuple(base.inputs[6].default_value)
            for n in m.node_tree.nodes:
                if n.type == "MIX":
                    for i in (6, 7):
                        if not n.inputs[i].links and tuple(n.inputs[i].default_value) == old:
                            n.inputs[i].default_value = rgb(WHITE, 1.0 if m.name == "blue" else 0.94)


def auto():
    """The three-wheeler with a canvas roof."""
    b = basics()
    paint, hood = coat("body", 2.0, 0.6), leather("hood", "#1c1c1d", 2.0, 0.6, "#5a5650")
    yellow = worn("yellow", "#e0b21c", 1.8, 0.4, chips=0.5, dirt=0.6, streaks=0.3)
    side = [(-0.86, 0.3), (-1.18, 0.42), (-1.3, 0.62), (-1.28, 0.86), (-1.16, 1.02), (-0.98, 1.06), (-0.86, 0.96), (-0.78, 0.6), (-0.62, 0.36), (0.34, 0.36), (0.42, 0.72), (0.52, 0.96), (1.2, 0.98), (1.3, 0.86), (1.32, 0.5), (1.24, 0.34), (0.6, 0.3)]
    for s in (-1, 1):
        kit.slab([(y, z) for y, z in side[9:]] + [(-0.5, 0.3)], [], 0.05, paint, (s * 0.6, 0, 0), (90, 0, 90), 0.01)
    nose = shell([
        (-1.34, 0.42, 0.12, 0.62, 0.17, 0.8, 0.15, 0.9, 0.08), (-1.24, 0.36, 0.3, 0.6, 0.4, 0.84, 0.36, 1.0, 0.28), (-1.08, 0.33, 0.45, 0.6, 0.56, 0.86, 0.54, 1.06, 0.48), (-0.86, 0.32, 0.55, 0.6, 0.62, 0.88, 0.61, 1.08, 0.58), (-0.8, 0.32, 0.56, 0.6, 0.62, 0.88, 0.61, 1.08, 0.58),
    ], [paint], lambda i, k: False)
    nose.name = "nose"
    box((1.18, 1.95, 0.05), (0, 0.24, 0.33), b["trim"], 0.01)
    box((1.2, 0.05, 0.62), (0, 1.29, 0.66), paint, 0.02)
    box((1.18, 0.6, 0.4), (0, 0.98, 0.55), paint, 0.02)
    lathe([(0, 0.05), (0.1, 0.045), (0.12, 0), (0.1, -0.03)], b["steel"], (0, -1.36, 0.7), (-90, 0, 0), steps=60)
    lathe([(0, -0.045), (0.06, -0.04), (0.1, -0.02)], b["head"], (0, -1.355, 0.7), (-90, 0, 0), steps=60)
    for s in (-1, 1):
        lathe([(0, 0.02), (0.04, 0.015), (0.05, 0)], b["amber"], (s * 0.34, -1.24, 0.74), (90, 0, s * 25), steps=30)
        box((0.09, 0.03, 0.15), (s * 0.5, 1.325, 0.72), b["tail"], 0.01)
        rod(0.018, (s * 0.57, -0.98, 1.05), (s * 0.55, -0.72, 1.7), b["black"])
        rod(0.018, (s * 0.6, 0.38, 0.8), (s * 0.57, 0.34, 1.72), b["black"])
        rod(0.012, (s * 0.6, -0.55, 0.62), (s * 0.6, 0.36, 0.62), b["steel"], 14)
        box((0.02, 0.03, 0.03), (s * 0.63, 0, 0.6), b["steel"], 0.004)
        rod(0.007, (s * 0.58, -0.96, 1.12), (s * 0.72, -1.02, 1.2), b["black"], 12)
        box((0.12, 0.03, 0.16), (s * 0.76, -1.02, 1.25), b["black"], 0.012)
        box((0.012, 1.6, 0.05), (s * 0.632, 0.45, 0.45), yellow, 0.004)
    card(1.08, 0.62, (0, -0.86, 1.37), b["glass"], (-21, 0, 0), 6, lambda u, v: (0, -0.05 * (1 - (2 * u - 1) ** 2), 0))
    rod(0.008, (0.05, -1.0, 1.1), (0.3, -0.9, 1.4), b["black"], 10)
    roof = shell([
        (-0.84, 1.58, 0.5, 1.62, 0.56, 1.66, 0.56, 1.72, 0.48), (-0.6, 1.64, 0.56, 1.68, 0.61, 1.72, 0.6, 1.8, 0.5), (0.3, 1.66, 0.58, 1.7, 0.63, 1.74, 0.62, 1.84, 0.52), (1.05, 1.62, 0.58, 1.66, 0.63, 1.7, 0.62, 1.8, 0.5), (1.27, 1.5, 0.54, 1.54, 0.59, 1.58, 0.58, 1.68, 0.44),
    ], [hood], lambda i, k: False)
    roof.name = "roof"
    for s in (-1, 1):
        kit.slab([(0.42, 0.95), (1.27, 0.95), (1.26, 1.62), (0.5, 1.7), (0.36, 1.7)], [], 0.02, hood, (s * 0.59, 0, 0), (90, 0, 90), 0.004)
    kit.slab([(-0.56, 0.9), (0.56, 0.9), (0.53, 1.62), (-0.53, 1.62)], [[(-0.3, 1.22), (0.3, 1.22), (0.3, 1.48), (-0.3, 1.48)]], 0.02, hood, (0, 1.275, 0), (90, 0, 0), 0.004)
    card(0.6, 0.26, (0, 1.285, 1.35), b["glass"], (0, 0, 180))
    box((1.08, 0.42, 0.13), (0, 0.88, 0.8), b["seat"], 0.045)
    box((1.08, 0.1, 0.5), (0, 1.16, 1.08), b["seat"], 0.04, (8, 0, 0))
    box((0.46, 0.34, 0.1), (0, -0.2, 0.76), b["seat"], 0.04)
    box((0.44, 0.06, 0.26), (0, 0.0, 0.96), b["seat"], 0.03, (-8, 0, 0))
    box((0.4, 0.3, 0.36), (0, -0.2, 0.54), paint, 0.02)
    tube([(-0.3, -0.62, 1.04), (-0.16, -0.72, 1.06), (0, -0.76, 1.04), (0.16, -0.72, 1.06), (0.3, -0.62, 1.04)], 0.014, b["black"])
    rod(0.022, (0, -0.95, 0.5), (0, -0.76, 1.04), b["black"])
    card(0.38, 0.095, (0, 1.32, 0.5), b["plate"], (0, 0, 180))
    wheel(0, -1.1, 0.23, 0.11, b, 1)
    for s in (-1, 1):
        wheel(s * 0.55, 0.86, 0.23, 0.11, b, s)


def bike():
    """The 100 cc commuter that half of Jharkhand rides."""
    b = basics()
    paint, engine = coat("tank", 0.9, 0.35, 0.6, 0.0), worn("engine", "#8d9092", 0.6, 0.5, 0.8, chips=0.2, dirt=0.9, vary=0.4)
    exhaust = steel("exhaust", 0.8, "#b9b6ae", 0.24, 0.6)
    for y in (-0.63, 0.62):
        r = 0.3
        prof = [(r - 0.05, -0.03), (r - 0.02, -0.042), (r, -0.02), (r, 0.02), (r - 0.02, 0.042), (r - 0.05, 0.03)]
        parts = [lathe(prof, b["tyre"], steps=90), lathe([(r - 0.045, -0.028), (r - 0.07, -0.02), (r - 0.07, 0.02), (r - 0.045, 0.028)], b["steel"], steps=90)]
        parts.append(lathe([(0, -0.07), (0.035, -0.07), (0.075, -0.045), (0.075, 0.045), (0.035, 0.07), (0, 0.07)], engine, steps=40))
        for k in range(18):
            a = k * math.tau / 18 + 0.02
            parts.append(rod(0.0026, (math.cos(a) * 0.07, math.sin(a) * 0.07, 0.03 * (-1) ** k), (math.cos(a + 0.3) * (r - 0.065), math.sin(a + 0.3) * (r - 0.065), 0), b["steel"], 9))
        hub = bpy.data.objects.new("wheel", None)
        bpy.context.collection.objects.link(hub)
        for p in parts:
            p.parent = hub
        place(hub, (0, y, r), (0, 90, 0))
        fender = town.arc(y, r, r + 0.045, 20 if y > 0 else 35, 175 if y < 0 else 150, 10)
        inner = town.arc(y, r, r + 0.035, 175 if y < 0 else 150, 20 if y > 0 else 35, 10)
        town.side_slab(fender + inner, 0.11, paint if y < 0 else b["black"], bevel=0.002)
    for s in (-1, 1):
        rod(0.017, (s * 0.075, -0.63, 0.3), (s * 0.075, -0.42, 0.93), b["steel"])
        rod(0.026, (s * 0.075, -0.6, 0.38), (s * 0.075, -0.53, 0.62), engine)
        rod(0.02, (s * 0.12, 0.58, 0.34), (s * 0.115, 0.42, 0.76), b["steel"])
        for k in range(7):
            q = k / 7
            lathe([(0.02, -0.008), (0.033, 0), (0.02, 0.008)], b["black"], (s * 0.119, 0.565 - 0.13 * q, 0.38 + 0.34 * q), (-21, 0, 0), steps=24)
        rod(0.012, (s * 0.1, 0.1, 0.36), (s * 0.12, 0.62, 0.3), b["black"])
        tube([(s * 0.02, -0.44, 0.96), (s * 0.12, -0.42, 1.0), (s * 0.3, -0.36, 1.03), (s * 0.36, -0.3, 1.02)], 0.011, b["steel"])
        rod(0.017, (s * 0.27, -0.375, 1.026), (s * 0.375, -0.285, 1.018), b["black"])
        tube([(s * 0.24, -0.39, 1.03), (s * 0.27, -0.42, 1.12), (s * 0.29, -0.41, 1.17)], 0.005, b["steel"])
        lathe([(0, -0.012), (0.045, -0.01), (0.055, 0), (0.045, 0.012), (0, 0.014)], b["black"], (s * 0.3, -0.41, 1.2), (-90, 0, 0), steps=36)
        lathe([(0, 0.02), (0.025, 0.014), (0.032, 0)], b["amber"], (s * 0.16, -0.5, 0.86), (90, 0, 0), steps=24)
        lathe([(0, 0.02), (0.025, 0.014), (0.032, 0)], b["amber"], (s * 0.13, 0.79, 0.74), (-90, 0, 0), steps=24)
        rod(0.014, (s * 0.1, -0.02, 0.28), (s * 0.25, -0.02, 0.28), b["black"])
    tank = shell([
        (-0.4, 0.78, 0.03, 0.83, 0.05, 0.87, 0.05, 0.9, 0.03), (-0.33, 0.73, 0.08, 0.8, 0.115, 0.88, 0.11, 0.945, 0.06), (-0.18, 0.7, 0.1, 0.79, 0.145, 0.89, 0.135, 0.965, 0.075), (0.0, 0.71, 0.08, 0.78, 0.115, 0.86, 0.105, 0.92, 0.06), (0.1, 0.73, 0.05, 0.78, 0.075, 0.83, 0.07, 0.86, 0.045),
    ], [paint], lambda i, k: False)
    tank.name = "tank"
    lathe([(0, 0.018), (0.028, 0.016), (0.032, 0)], b["steel"], (0, -0.19, 0.965), steps=30)
    seat = shell([
        (0.02, 0.76, 0.07, 0.79, 0.09, 0.82, 0.085, 0.845, 0.06), (0.16, 0.755, 0.1, 0.79, 0.125, 0.825, 0.12, 0.855, 0.09), (0.42, 0.765, 0.1, 0.8, 0.125, 0.84, 0.12, 0.875, 0.09), (0.7, 0.79, 0.09, 0.82, 0.115, 0.855, 0.11, 0.885, 0.08), (0.78, 0.81, 0.05, 0.83, 0.07, 0.85, 0.065, 0.87, 0.04),
    ], [leather("saddle", "#171718", 0.8, 0.5)], lambda i, k: False)
    seat.name = "saddle"
    town.side_slab([(0.05, 0.72), (0.1, 0.48), (0.3, 0.52), (0.36, 0.7)], 0.26, paint, bevel=0.02)
    town.side_slab([(0.34, 0.72), (0.4, 0.66), (0.84, 0.77), (0.84, 0.82)], 0.15, paint, bevel=0.016)
    box((0.13, 0.05, 0.08), (0, 0.86, 0.76), b["tail"], 0.014)
    # Engine with cooling ribs, pipe and silencer.
    lathe([(0, -0.13), (0.1, -0.13), (0.125, -0.1), (0.125, 0.1), (0.1, 0.13), (0, 0.13)], engine, (0, 0.05, 0.37), (0, 90, 0), steps=50)
    box((0.2, 0.3, 0.16), (0, -0.05, 0.37), engine, 0.03)
    for k in range(6):
        box((0.17, 0.018, 0.15), (0, -0.21 - k * 0.026, 0.42), engine, 0.004)
    box((0.15, 0.06, 0.13), (0, -0.38, 0.42), engine, 0.016)
    tube([(0.05, -0.38, 0.38), (0.08, -0.42, 0.28), (0.1, -0.28, 0.2), (0.13, 0.1, 0.2), (0.15, 0.24, 0.24)], 0.018, exhaust)
    rod(0.045, (0.15, 0.2, 0.24), (0.18, 0.86, 0.36), exhaust)
    box((0.03, 0.42, 0.07), (-0.1, 0.4, 0.31), b["black"], 0.014)
    tube([(0, -0.4, 0.82), (0, -0.36, 0.6), (0, -0.2, 0.26), (0, 0.1, 0.22)], 0.02, b["black"])
    # Lamp, meters, plates, rack, leg guard.
    lathe([(0, 0.1), (0.07, 0.09), (0.1, 0.03), (0.1, 0)], paint, (0, -0.56, 0.9), (-90, 0, 0), steps=50)
    lathe([(0, -0.03), (0.06, -0.024), (0.092, 0)], b["head"], (0, -0.56, 0.9), (-90, 0, 0), steps=50)
    lathe([(0.09, -0.004), (0.103, 0), (0.1, 0.012)], b["steel"], (0, -0.56, 0.9), (-90, 0, 0), steps=50)
    box((0.17, 0.09, 0.06), (0, -0.47, 1.02), b["black"], 0.02, (-25, 0, 0))
    card(0.24, 0.07, (0, -0.71, 0.66), b["plate"])
    card(0.26, 0.075, (0, 0.885, 0.62), b["plate"], (0, 0, 180))
    tube([(-0.1, 0.62, 0.86), (-0.1, 0.92, 0.89), (0.1, 0.92, 0.89), (0.1, 0.62, 0.86)], 0.01, b["steel"], False, False)
    tube([(-0.06, -0.3, 0.7), (-0.3, -0.36, 0.6), (-0.32, -0.36, 0.4), (-0.08, -0.3, 0.3), (0.08, -0.3, 0.3), (0.32, -0.36, 0.4), (0.3, -0.36, 0.6), (0.06, -0.3, 0.7)], 0.01, b["steel"])


def cabin(b, seats, dash, floor):
    """Seats and a dashboard, seen dimly through the glass."""
    for x, y in seats:
        box((0.48, 0.46, 0.16), (x, y, floor + 0.2), b["seat"], 0.05)
        box((0.46, 0.12, 0.58), (x, y + 0.25, floor + 0.5), b["seat"], 0.05, (10, 0, 0))
    box((1.3, 0.3, 0.2), (0, dash, floor + 0.52), b["trim"], 0.06)
    lathe([(0.15, -0.012), (0.18, 0), (0.15, 0.012), (0.135, 0)], b["black"], (-0.36, dash + 0.24, floor + 0.55), (62, 0, 0), steps=60)


def car():
    """A small hatchback, the kind most families here have."""
    b = basics()
    paint = coat("body", 3.2, 0.2, 0.7, 0.12, [("Y", -0.42, 0.3, 0.93), ("Y", 0.48, 0.3, 0.93), ("Y", 1.18, 0.5, 0.93), ("Y", -0.98, 0.72, 0.99)])
    # y, sill z, half, widest z, half, belt z, half, roof z, half
    s = [
        (-1.82, 0.34, 0.5, 0.48, 0.6, 0.6, 0.56, 0.68, 0.46), (-1.74, 0.24, 0.68, 0.48, 0.76, 0.66, 0.71, 0.75, 0.6), (-1.5, 0.2, 0.74, 0.5, 0.81, 0.73, 0.75, 0.83, 0.64), (-1.02, 0.19, 0.76, 0.54, 0.825, 0.83, 0.76, 0.94, 0.66),
        (-0.86, 0.19, 0.76, 0.55, 0.825, 0.88, 0.755, 1.0, 0.66), (-0.3, 0.19, 0.76, 0.56, 0.825, 0.92, 0.745, 1.42, 0.56), (0.0, 0.19, 0.76, 0.56, 0.825, 0.93, 0.745, 1.49, 0.555), (0.44, 0.19, 0.76, 0.56, 0.825, 0.94, 0.745, 1.505, 0.555),
        (0.54, 0.19, 0.76, 0.56, 0.825, 0.945, 0.745, 1.505, 0.555), (1.16, 0.2, 0.76, 0.57, 0.82, 0.96, 0.735, 1.47, 0.54), (1.3, 0.21, 0.75, 0.57, 0.815, 0.97, 0.725, 1.43, 0.53), (1.66, 0.25, 0.7, 0.58, 0.79, 0.98, 0.69, 1.08, 0.56), (1.76, 0.33, 0.6, 0.56, 0.72, 0.86, 0.64, 0.94, 0.52),
    ]
    shell(s, [paint, b["glass"], b["dark"]], lambda i, k: (i in (5, 6, 8) and k == 5) or (i == 4 and k in (6, 7)) or (i == 10 and k in (6, 7)), [(-1.2, 0.27, 0.33), (1.13, 0.27, 0.33)], along={5: 0.3}, across={4: 0.3})
    for x in (-1, 1):
        for y in (-1.2, 1.13):
            wheel(x * 0.7, y, 0.275, 0.17, b, x)
        lathe([(0, 0.05), (0.08, 0.043), (0.125, 0.02), (0.14, -0.03), (0, -0.04)], b["head"], (x * 0.53, -1.775, 0.635), (80, 0, x * 20), steps=60).scale = (1.12, 0.66, 1)
        lathe([(0.12, 0.012), (0.155, 0.006), (0.16, -0.04)], b["dark"], (x * 0.53, -1.775, 0.635), (80, 0, x * 20), steps=60).scale = (1.12, 0.7, 1)
        box((0.13, 0.08, 0.3), (x * 0.66, 1.68, 0.84), b["tail"], 0.03, (0, 0, x * -28))
        box((0.05, 0.1, 0.02), (x * 0.8, -0.35, 0.96), b["trim"], 0.008)
        box((0.1, 0.09, 0.13), (x * 0.86, -0.4, 1.0), paint, 0.035)
        box((0.02, 0.16, 0.03), (x * 0.815, 0.34, 0.8), b["steel"], 0.008)
        box((0.02, 0.16, 0.03), (x * 0.81, 1.06, 0.82), b["steel"], 0.008)
        box((0.022, 2.0, 0.06), (x * 0.825, 0.0, 0.5), b["trim"], 0.01)
        rod(0.007, (x * 0.1 - 0.1, -0.9, 0.985), (x * 0.1 + 0.32, -0.72, 1.13), b["black"], 9)
    box((0.62, 0.06, 0.13), (0, -1.79, 0.56), b["dark"], 0.02)
    for k in range(3):
        box((0.6, 0.03, 0.012), (0, -1.825, 0.525 + k * 0.035), b["steel"], 0.004)
    box((0.9, 0.08, 0.12), (0, -1.76, 0.36), b["trim"], 0.03)
    card(0.46, 0.1, (0, -1.835, 0.42), b["plate"])
    card(0.46, 0.1, (0, 1.78, 0.6), b["plate"], (0, 0, 180))
    box((1.1, 0.06, 0.09), (0, 1.74, 0.36), b["trim"], 0.03)
    rod(0.02, (-0.45, 1.6, 0.24), (-0.45, 1.8, 0.24), b["steel"], 16)
    cabin(b, [(0.36, -0.1), (-0.36, -0.1), (0.0, 0.85)], -0.72, 0.3)


def jeep():
    """The square utility that serves as taxi, office car and wedding car."""
    b = basics()
    paint = coat("body", 3.6, 0.35, 0.8, 0.2, [("Y", -0.62, 0.42, 1.08), ("Y", 0.24, 0.42, 1.08), ("Y", 1.06, 0.42, 1.08), ("Y", -0.98, 0.9, 1.2)])
    s = [
        (-1.98, 0.5, 0.62, 0.68, 0.7, 0.86, 0.68, 0.98, 0.62), (-1.93, 0.42, 0.7, 0.68, 0.76, 0.92, 0.74, 1.04, 0.68), (-1.5, 0.4, 0.74, 0.7, 0.79, 0.97, 0.765, 1.09, 0.7), (-0.98, 0.4, 0.76, 0.72, 0.81, 1.03, 0.78, 1.13, 0.72),
        (-0.9, 0.4, 0.76, 0.72, 0.81, 1.05, 0.78, 1.16, 0.72), (-0.56, 0.4, 0.76, 0.73, 0.815, 1.07, 0.785, 1.72, 0.68), (-0.4, 0.4, 0.76, 0.73, 0.815, 1.07, 0.785, 1.79, 0.68), (0.2, 0.4, 0.76, 0.73, 0.815, 1.07, 0.785, 1.81, 0.685),
        (0.3, 0.4, 0.76, 0.73, 0.815, 1.07, 0.785, 1.81, 0.685), (1.02, 0.4, 0.76, 0.73, 0.815, 1.07, 0.785, 1.81, 0.685), (1.12, 0.4, 0.76, 0.73, 0.815, 1.07, 0.785, 1.81, 0.685), (1.84, 0.42, 0.75, 0.73, 0.81, 1.07, 0.78, 1.79, 0.67), (1.93, 0.45, 0.73, 0.73, 0.79, 1.07, 0.77, 1.74, 0.64),
    ]
    shell(s, [paint, b["glass"], b["dark"]], lambda i, k: (i in (6, 8, 10) and k == 5) or (i == 4 and k in (6, 7)), [(-1.32, 0.36, 0.42), (1.25, 0.36, 0.42)], along={2: 0.35, 5: 0.42, 6: 0.36, 7: 0.36}, across={1: 0.4, 4: 0.5, 5: 0.3, 11: 0.4})
    for x in (-1, 1):
        for y in (-1.32, 1.25):
            wheel(x * 0.7, y, 0.36, 0.22, b, x)
        town.side_slab(town.arc(-1.32, 0.36, 0.47, 5, 175, 10) + town.arc(-1.32, 0.36, 0.42, 175, 5, 10), 0.1, b["trim"], x * 0.8, 0.01)
        town.side_slab(town.arc(1.25, 0.36, 0.47, 5, 175, 10) + town.arc(1.25, 0.36, 0.42, 175, 5, 10), 0.1, b["trim"], x * 0.8, 0.01)
        lathe([(0, 0.02), (0.08, 0.012), (0.105, 0)], b["head"], (x * 0.52, -1.985, 0.84), (90, 0, 0), steps=50)
        lathe([(0.1, 0.004), (0.12, 0.0), (0.12, -0.03)], b["steel"], (x * 0.52, -1.985, 0.84), (90, 0, 0), steps=50)
        box((0.08, 0.03, 0.08), (x * 0.68, -1.955, 0.84), b["amber"], 0.01)
        box((0.09, 0.05, 0.26), (x * 0.7, 1.95, 0.88), b["tail"], 0.012)
        box((0.14, 0.05, 0.2), (x * 0.95, -0.66, 1.18), b["black"], 0.02)
        rod(0.012, (x * 0.79, -0.66, 1.1), (x * 0.92, -0.66, 1.15), b["black"], 12)
        box((0.02, 0.15, 0.04), (x * 0.82, 0.1, 0.92), b["black"], 0.008)
        box((0.02, 0.15, 0.04), (x * 0.82, 0.92, 0.92), b["black"], 0.008)
        box((0.14, 1.9, 0.03), (x * 0.84, 0, 0.4), b["trim"], 0.01)
        rod(0.012, (x * 0.6, -0.4, 1.9), (x * 0.6, 1.7, 1.9), b["black"], 14)
        for y in (-0.35, 0.65, 1.65):
            rod(0.01, (x * 0.6, y, 1.8), (x * 0.6, y, 1.9), b["black"], 10)
    for y in (-0.35, 0.3, 0.95, 1.65):
        rod(0.01, (-0.6, y, 1.9), (0.6, y, 1.9), b["black"], 12)
    box((0.72, 0.05, 0.2), (0, -1.975, 0.84), b["dark"], 0.01)
    for k in range(7):
        box((0.035, 0.03, 0.19), (-0.3 + k * 0.1, -2.0, 0.84), b["steel"], 0.006)
    box((1.6, 0.14, 0.17), (0, -2.02, 0.52), b["trim"], 0.03)
    box((1.55, 0.1, 0.14), (0, 1.98, 0.5), b["trim"], 0.03)
    card(0.48, 0.105, (0, -2.095, 0.53), b["plate"])
    card(0.48, 0.105, (0, 2.035, 0.66), b["plate"], (0, 0, 180))
    card(1.0, 0.44, (0, 1.948, 1.42), b["glass"], (4, 0, 180))
    spare = [lathe([(0.2, -0.09), (0.33, -0.1), (0.36, 0), (0.33, 0.1), (0.2, 0.09)], b["tyre"], (0.12, 2.07, 0.98), (90, 0, 0), steps=70), lathe([(0, 0.07), (0.1, 0.06), (0.21, 0.09)], b["rim"], (0.12, 2.07, 0.98), (-90, 0, 0), steps=60)]
    assert spare
    cabin(b, [(0.36, -0.25), (-0.36, -0.25), (-0.36, 0.65), (0.36, 0.65)], -0.82, 0.32)


def bus():
    """A country bus between Godda and Dumka."""
    b = basics()
    white = worn("white", "#e6e0d0", 6.0, 0.4, chips=0.35, dirt=0.7, streaks=0.4)
    paint = coat("band", 6.0, 0.4, 0.7, 0.3)
    outline = [(-1.17, 0.5), (1.17, 0.5), (1.2, 0.9), (1.2, 2.45), (1.12, 2.78), (0.8, 2.95), (-0.8, 2.95), (-1.12, 2.78), (-1.2, 2.45), (-1.2, 0.9)]
    windows = [(-3.35 + i * 1.02, -2.45 + i * 1.02) for i in range(7)]
    for s in (-1, 1):
        ring = [(-4.42, 0.5), (4.45, 0.5), (4.5, 0.8), (4.5, 2.5), (-4.4, 2.5), (-4.5, 1.5), (-4.5, 0.8)]
        holes = [[(a, 1.55), (c, 1.55), (c, 2.25), (a, 2.25)] for a, c in windows] + [[(-4.25, 1.45), (-3.6, 1.45), (-3.6, 2.25), (-4.2, 2.25)]]
        for y in (-2.9, 2.75):
            holes.append([(y + 0.6 * math.cos(math.pi * k / 10), 0.52 + 0.6 * math.sin(math.pi * k / 10)) for k in range(11)])
        kit.slab(ring, holes, 0.06, white, (s * 1.17, 0, 0), (90, 0, 90), 0.01)
        for y0, y1, z, h in ((-4.45, -3.52, 1.18, 0.3), (-2.28, 2.13, 1.18, 0.3), (3.37, 4.46, 1.18, 0.3), (-4.45, 4.46, 2.4, 0.12), (-2.28, 2.13, 0.72, 0.12)):
            box((0.02, y1 - y0, h), (s * 1.205, (y0 + y1) / 2, z), paint, 0.004)
        for a, c in windows:
            box((0.012, c - a, 0.4), (s * 1.15, (a + c) / 2, 2.03), b["glass"], 0)
            for q in range(1, 5):
                rod(0.009, (s * 1.19, a, 1.55 + q * 0.13), (s * 1.19, c, 1.55 + q * 0.13), b["steel"], 9)
            box((0.42, 0.8, 0.5), (s * 0.75, (a + c) / 2, 1.4), b["seat"], 0.06)
        box((0.012, 0.62, 0.78), (s * 1.16, -3.92, 1.85), b["glass"], 0)
        card(3.3, 0.36, (s * 1.219, -0.05, 1.19), picture("route", "route.png", 0.4, age=0.25, size=2), (0, 0, s * 90))
        for y in (-2.9, 2.75):
            wheel(s * 1.02, y, 0.48, 0.28, b, s, "truck")
        lathe([(0, 0.03), (0.09, 0.02), (0.12, 0)], b["head"], (s * 0.82, -4.53, 0.86), (90, 0, 0), steps=50)
        lathe([(0.11, 0.004), (0.14, 0), (0.14, -0.03)], b["steel"], (s * 0.82, -4.53, 0.86), (90, 0, 0), steps=50)
        box((0.1, 0.04, 0.1), (s * 1.02, -4.52, 0.86), b["amber"], 0.01)
        box((0.14, 0.04, 0.26), (s * 0.98, 4.53, 1.0), b["tail"], 0.01)
        tube([(s * 1.12, -4.4, 2.5), (s * 1.32, -4.75, 2.45), (s * 1.34, -4.78, 2.25)], 0.014, b["black"])
        box((0.16, 0.05, 0.36), (s * 1.34, -4.78, 2.05), b["black"], 0.02)
    front_glass = [(-1.05, 1.45), (1.05, 1.45), (1.02, 2.4), (-1.02, 2.4)]
    kit.slab(outline, [front_glass], 0.06, white, (0, -4.47, 0), (90, 0, 0), 0.01)
    kit.slab(outline, [[(-0.95, 1.6), (0.95, 1.6), (0.92, 2.3), (-0.92, 2.3)]], 0.06, white, (0, 4.48, 0), (90, 0, 0), 0.01)
    card(2.1, 0.95, (0, -4.48, 1.92), b["glass"])
    card(1.9, 0.7, (0, 4.49, 1.95), b["glass"], (0, 0, 180))
    box((0.05, 0.03, 0.95), (0, -4.5, 1.92), b["black"], 0.004)
    card(1.7, 0.26, (0, -4.515, 2.6), picture("board", "route.png", 0.4, age=0.2, size=2))
    box((2.36, 0.03, 0.3), (0, -4.505, 1.18), paint, 0.006)
    box((2.36, 0.03, 0.3), (0, 4.515, 1.3), paint, 0.006)
    box((1.3, 0.05, 0.3), (0, -4.51, 0.86), b["dark"], 0.01)
    for k in range(6):
        box((1.28, 0.03, 0.016), (0, -4.54, 0.74 + k * 0.048), b["steel"], 0.004)
    for y in (-4.6, 4.6):
        box((2.3, 0.12, 0.2), (0, y, 0.52), b["trim"], 0.03)
    roof = [(-1.2, 2.45), (-1.12, 2.78), (-0.8, 2.95), (0.8, 2.95), (1.12, 2.78), (1.2, 2.45), (1.15, 2.45), (1.08, 2.74), (0.78, 2.9), (-0.78, 2.9), (-1.08, 2.74), (-1.15, 2.45)]
    kit.slab(roof, [], 8.95, white, (0, 0, 0), (90, 0, 0), 0.0)
    box((2.2, 8.8, 0.06), (0, 0, 0.72), b["dark"], 0)
    # The carrier on the roof, with bundles and a cycle's worth of rope.
    for x in (-0.95, 0.95):
        for z in (3.05, 3.2):
            rod(0.014, (x, -1.6, z), (x, 4.0, z), b["black"], 12)
        for k in range(8):
            rod(0.012, (x, -1.6 + k * 0.8, 2.86), (x, -1.6 + k * 0.8, 3.2), b["black"], 10)
    for k in range(8):
        rod(0.012, (-0.95, -1.6 + k * 0.8, 3.04), (0.95, -1.6 + k * 0.8, 3.04), b["black"], 10)
    for i, (x, y, w, c) in enumerate(((-0.4, 0.4, 0.8, "#8a7a55"), (0.45, 1.1, 0.7, "#3f6fa3"), (-0.3, 2.3, 0.9, "#b9a987"), (0.4, 3.0, 0.6, "#8f3a2a"))):
        box((w, 0.7, 0.42), (x, y, 3.27), kit.cloth(f"bundle{i}", c, 1.0, 60), 0.16)
    for i in range(3):
        rod(0.012, (-0.9 + i * 0.12, 4.56, 0.7), (-0.9 + i * 0.12, 4.56, 2.9), b["steel"], 9) if i != 1 else None
    for k in range(8):
        rod(0.011, (-0.9, 4.56, 0.8 + k * 0.28), (-0.66, 4.56, 0.8 + k * 0.28), b["steel"], 9)
    card(0.5, 0.12, (0, -4.665, 0.52), b["plate"])
    card(0.5, 0.12, (0.5, 4.665, 0.52), b["plate"], (0, 0, 180))


def truck():
    """A goods carrier painted the way drivers here like it."""
    b = basics()
    cab = worn("cab", "#d4691a", 3.0, 0.38, chips=0.6, dirt=0.75, streaks=0.35)
    blue, yellow = worn("blue", "#1d5fa0", 3.0, 0.4, chips=0.5), worn("yellow", "#e8b923", 3.0, 0.4, chips=0.5)
    board = coat("board", 4.0, 0.7, 0.85, 0.45)
    shell([
        (-3.86, 0.86, 1.0, 1.15, 1.08, 1.55, 1.08, 1.62, 1.0), (-3.8, 0.72, 1.06, 1.15, 1.13, 1.6, 1.12, 1.72, 1.06), (-3.62, 0.7, 1.08, 1.15, 1.15, 1.64, 1.13, 2.5, 1.02), (-3.5, 0.7, 1.08, 1.15, 1.15, 1.65, 1.13, 2.62, 1.02),
        (-2.72, 0.7, 1.08, 1.15, 1.15, 1.65, 1.13, 2.68, 1.03), (-2.6, 0.7, 1.08, 1.15, 1.15, 1.65, 1.13, 2.68, 1.03), (-2.16, 0.7, 1.08, 1.15, 1.15, 1.65, 1.13, 2.66, 1.03), (-2.08, 0.74, 1.05, 1.15, 1.12, 1.65, 1.1, 2.6, 1.0),
    ], [cab, b["glass"], b["dark"]], lambda i, k: (i == 3 and k == 5) or (i == 1 and k in (6, 7)), [(-2.95, 0.5, 0.6)], along={5: 0.36, 6: 0.3, 7: 0.3}, across={1: 0.4, 2: 0.3, 6: 0.4})
    box((2.2, 0.36, 0.2), (0, -3.66, 2.72), blue, 0.03, (-6, 0, 0))
    card(1.9, 0.26, (0, -3.86, 2.74), picture("crown", "goods.png", 0.4, age=0.25, size=2), (-6, 0, 0))
    box((1.5, 0.06, 0.5), (0, -3.88, 1.2), b["dark"], 0.02)
    for k in range(9):
        box((1.46, 0.04, 0.02), (0, -3.92, 0.99 + k * 0.052), yellow if k % 2 else b["steel"], 0.004)
    box((2.36, 0.2, 0.3), (0, -3.92, 0.68), blue, 0.03)
    for k in range(12):
        box((0.1, 0.012, 0.24), (-1.05 + k * 0.19, -4.024, 0.68), yellow, 0.002, (0, 24, 0))
    card(0.5, 0.12, (0, -4.034, 0.68), b["plate"])
    for s in (-1, 1):
        lathe([(0, 0.03), (0.1, 0.02), (0.13, 0)], b["head"], (s * 0.9, -3.92, 1.06), (90, 0, 0), steps=50)
        lathe([(0.12, 0.004), (0.155, 0), (0.155, -0.05)], b["steel"], (s * 0.9, -3.92, 1.06), (90, 0, 0), steps=50)
        box((0.1, 0.05, 0.07), (s * 0.9, -3.9, 1.3), b["amber"], 0.01)
        tube([(s * 1.1, -3.6, 2.3), (s * 1.36, -3.8, 2.3), (s * 1.38, -3.8, 2.15)], 0.014, b["black"])
        box((0.18, 0.05, 0.4), (s * 1.38, -3.8, 1.92), b["black"], 0.02)
        box((0.03, 0.16, 0.05), (s * 1.16, -2.35, 1.5), b["steel"], 0.008)
        # Black tassels against the evil eye.
        for q in range(3):
            lathe([(0, 0), (0.012, -0.02), (0.03, -0.04), (0.02, -0.07), (0.05, -0.2), (0.03, -0.215), (0, -0.2)], b["black"], (s * (1.13 - q * 0.06), -4.03, 0.56), steps=22)
        wheel(s * 1.0, -2.95, 0.5, 0.28, b, s, "truck")
        for y in (1.55, 2.7):
            wheel(s * 0.98, y, 0.5, 0.44, b, s, "truck")
        for z in (1.05, 3.02):
            box((0.09, 5.5, 0.1), (s * 1.17, 0.98, z), blue, 0.01)
        for k in range(7):
            box((0.09, 0.09, 1.95), (s * 1.17, -1.74 + k * 0.907, 2.03), blue, 0.01)
        for k in range(5):
            box((0.05, 5.4, 0.34), (s * 1.13, 0.98, 1.3 + k * 0.365), board, 0.012)
        box((0.02, 5.44, 0.1), (s * 1.222, 0.98, 2.2), yellow, 0.003)
        box((0.14, 0.04, 0.12), (s * 0.95, 3.78, 0.98), b["tail"], 0.01)
        box((0.5, 0.02, 0.44), (s * 0.95, 3.4, 0.5), b["black"], 0.004)
    for k in range(5):
        box((2.2, 0.05, 0.34), (0, -1.72, 1.3 + k * 0.365), board, 0.012)
        box((2.2, 0.05, 0.34), (0, 3.68, 1.3 + k * 0.365), board, 0.012)
    card(2.1, 0.33, (0, 3.722, 1.3), picture("horn", "horn.png", 0.4, age=0.3, size=2), (0, 0, 180))
    card(1.5, 0.32, (0, 3.722, 2.4), picture("back", "goods.png", 0.4, age=0.3, size=2), (0, 0, 180))
    card(0.5, 0.12, (0, 3.74, 0.8), b["plate"], (0, 0, 180))
    box((2.3, 5.45, 0.1), (0, 0.98, 1.05), b["trim"], 0.01)
    for x in (-0.42, 0.42):
        box((0.12, 7.2, 0.22), (x, 0, 0.84), b["trim"], 0.01)
    lathe([(0, -0.5), (0.24, -0.5), (0.26, -0.46), (0.26, 0.46), (0.24, 0.5), (0, 0.5)], b["steel"], (0.85, -0.6, 0.72), (90, 0, 0), steps=60)
    sheet = kit.cloth("tarpaulin", "#6b6a52", 3.0, 200, soil=0.6)
    card(2.3, 5.5, (0, 0.98, 3.12), sheet, (-90, 0, 0), 12, lambda u, v: (0, -0.18 * (1 - (2 * u - 1) ** 2) - 0.05 * math.sin(v * 19) * math.sin(u * 7), 0))
    for y in (-0.8, 0.98, 2.7):
        tube([(-1.2, y, 2.8), (-1.0, y, 3.15), (0, y, 3.33), (1.0, y, 3.15), (1.2, y, 2.8)], 0.012, kit.cloth("rope", "#a08a5a", 1, 90))
    cabin(b, [(0.5, -2.75), (-0.5, -2.75)], -3.45, 1.05)


MAKES = {"toto": toto, "auto": auto, "bike": bike, "car": car, "jeep": jeep, "bus": bus, "truck": truck}


# ---------------------------------------------------------------- from Blender to the game

def join(pane):
    """All parts as one mesh, with the glass as another."""
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    whole = bmesh.new()
    mats = []
    for ob in list(bpy.context.scene.objects):
        if ob.type not in {"MESH", "CURVE"} or ob.get("tool"):
            continue
        e = ob.evaluated_get(deps)
        me = bpy.data.meshes.new_from_object(e, depsgraph=deps)
        me.transform(ob.matrix_world)
        if ob.matrix_world.determinant() < 0:
            me.flip_normals()
        slots = [m or bpy.data.materials["trim"] for m in me.materials] or [None]
        lookup = []
        for m in slots:
            m = m.original if m else None
            if m not in mats:
                mats.append(m)
            lookup.append(mats.index(m))
        for p in me.polygons:
            p.material_index = lookup[min(p.material_index, len(lookup) - 1)]
        for layer in list(me.uv_layers)[1:]:
            me.uv_layers.remove(layer)
        if me.uv_layers:
            me.uv_layers[0].name = "UVMap"
        whole.from_mesh(me)
    glass = [f for f in whole.faces if mats[f.material_index] and mats[f.material_index].get("part") == "glass"]
    out = []
    for keep_glass in (False, True):
        bm = whole.copy()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if (mats[f.material_index] and mats[f.material_index].get("part") == "glass") != keep_glass], context="FACES")
        me = bpy.data.meshes.new("whole")
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new("glass" if keep_glass else "body", me)
        for m in mats:
            me.materials.append(m)
        out.append(ob)
    assert pane is None or glass
    for ob in list(bpy.context.scene.objects):
        if ob.type != "EMPTY":
            bpy.data.objects.remove(ob)
    for ob in out:
        bpy.context.collection.objects.link(ob)
    return out


LETTERED = ("plate", "route", "goods", "horn")


def bake(ob, name, out, px, samples):
    """Wraps the body in one picture and paints it with what the full materials show."""
    scene = bpy.context.scene
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    me = ob.data
    me.uv_layers.new(name="wrap", do_init=False)
    me.uv_layers.active = me.uv_layers["wrap"]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0025, area_weight=0.2, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    wrap = me.uv_layers["wrap"].data
    signs = {i for i, m in enumerate(me.materials) if m and any(n.type == "TEX_IMAGE" and n.image and n.image.name.split(".")[0] in LETTERED for n in m.node_tree.nodes)}
    for face in me.polygons:
        if face.material_index in signs:
            mid = sum((wrap[i].uv for i in face.loop_indices), Vector((0, 0))) / face.loop_total
            for i in face.loop_indices:
                wrap[i].uv = mid + (wrap[i].uv - mid) * 2.6
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin=0.0025)
    bpy.ops.object.mode_set(mode="OBJECT")
    me.uv_layers["UVMap"].active_render = True
    scene.cycles.samples, scene.cycles.use_denoising = samples, False
    scene.render.bake.margin = 6
    pictures = {}
    mats = [m for m in me.materials if m]
    nodes = {m: m.node_tree.nodes.new("ShaderNodeTexImage") for m in mats}
    ends = {}
    for m in mats:
        tree = m.node_tree
        glow = tree.nodes.new("ShaderNodeEmission")
        end = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL")
        ends[m] = (tree, tree.nodes["Principled BSDF"], glow, end)

    def wire(tree, socket, to):
        if socket.links:
            tree.links.new(socket.links[0].from_socket, to)
            return
        v = socket.default_value
        to.default_value = v if not hasattr(v, "__len__") or hasattr(to.default_value, "__len__") else v[0]

    def shot(kind, mode, count):
        image = bpy.data.images.new(kind, px, px, float_buffer=True)
        image.colorspace_settings.name = "Non-Color" if kind != "color" else "Linear Rec.709"
        for m in mats:
            nodes[m].image = image
            m.node_tree.nodes.active = nodes[m]
        scene.cycles.samples = count
        try:
            bpy.ops.object.bake(type=mode, margin=6)
        except RuntimeError:
            scene.cycles.device = "CPU"
            bpy.ops.object.bake(type=mode, margin=6)
        a = np.empty(px * px * 4, np.float32)
        image.pixels.foreach_get(a)
        pictures[kind] = a.reshape(px, px, 4)[..., :3]

    shot("shade", "AO", samples * 2)
    for m, (tree, bsdf, glow, end) in ends.items():
        wire(tree, bsdf.inputs["Base Color"], glow.inputs["Color"])
        tree.links.new(glow.outputs[0], end.inputs["Surface"])
    shot("color", "EMIT", samples)
    for m, (tree, bsdf, glow, end) in ends.items():
        for l in list(glow.inputs["Color"].links):
            tree.links.remove(l)
        both = tree.nodes.new("ShaderNodeCombineColor")
        wire(tree, bsdf.inputs["Roughness"], both.inputs["Green"])
        wire(tree, bsdf.inputs["Metallic"], both.inputs["Blue"])
        tree.links.new(both.outputs[0], glow.inputs["Color"])
    shot("facts", "EMIT", samples)
    color = np.clip(pictures["color"], 0, 1)
    color = np.where(color <= 0.0031308, color * 12.92, 1.055 * np.maximum(color, 1e-6) ** (1 / 2.4) - 0.055)
    facts = np.concatenate([pictures["shade"][..., :1], pictures["facts"][..., 1:]], -1)
    from surfaces import write
    write(color, out / f"{name}.jpg", 88)
    write(facts, out / f"{name}-facts.jpg", 86)
    return "wrap"


def numbers(ob, uv_name):
    me = ob.data
    me.calc_loop_triangles()
    n = len(me.loops)
    where, facing = np.empty(len(me.vertices) * 3, np.float32), np.empty(n * 3, np.float32)
    me.vertices.foreach_get("co", where)
    me.corner_normals.foreach_get("vector", facing)
    own = np.empty(n, np.int32)
    me.loops.foreach_get("vertex_index", own)
    pos, facing = where.reshape(-1, 3)[own], facing.reshape(-1, 3)
    uv = np.zeros(n * 2, np.float32)
    if uv_name:
        me.uv_layers[uv_name].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    flag = np.zeros((n, 3), np.float32)
    for p in me.polygons:
        part = me.materials[p.material_index].get("part", "") if me.materials[p.material_index] else ""
        if part in ("coat", "head", "tail"):
            flag[list(p.loop_indices), ("coat", "head", "tail").index(part)] = 1
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("loops", tri)
    turn = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], -1)
    rows = np.concatenate([turn(pos).round(4), turn(facing).round(2), uv.round(5), flag], 1)
    kept, index = np.unique(rows, axis=0, return_inverse=True)
    out = {"position": kept[:, :3], "normal": kept[:, 3:6], "uv": kept[:, 6:8], "color": kept[:, 8:11], "index": index.ravel()[tri]}
    if not uv_name:
        del out["uv"], out["color"]
    return out


def thin(ob, share):
    c = ob.copy()
    c.data = ob.data.copy()
    bpy.context.collection.objects.link(c)
    m = c.modifiers.new("thin", "DECIMATE")
    m.ratio = share
    deps = bpy.context.evaluated_depsgraph_get()
    c.data = bpy.data.meshes.new_from_object(c.evaluated_get(deps), depsgraph=deps)
    c.modifiers.clear()
    return c


def make(out, px=1024, samples=24, only=None):
    models = {}
    for name, build in MAKES.items():
        if only and name not in only:
            continue
        kit.reset()
        kit.LEAN = True
        build()
        body, glass = join(None)
        uv = bake(body, name, out, px * 2 if name in ("bus", "truck") else px, samples)
        models[name], models[f"{name}-glass"] = numbers(body, uv), numbers(glass, None)
        faces = len(models[name]["index"]) // 3
        models[f"{name}-far"] = numbers(thin(body, min(1, 1500 / faces)), uv)
        kit.LEAN = False
        print("MADE", name, faces, len(models[name]["position"]), len(models[f"{name}-far"]["index"]) // 3)
    pack.write(out, "vehicles", models)
