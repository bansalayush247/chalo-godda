"""Electric poles of a small town in Jharkhand, in parts that the game puts together: poles, arms, lamp, transformer, stays and coiled cable.

Metres. The road lies towards -y and the wires run along x; on every arm they rest at y = -0.65, 0 and 0.65, 7.88 m up.
"""
import math

import bmesh
import bpy
from mathutils import Vector

import kit
from kit import box, card, lathe, picture, plain, rgb, rod, steel, tube, worn
from library import Library, fetch, photo
from stalls import slat, tile

HIGH = 8.2


def concrete(name="concrete", white=0.0):
    """Cast concrete after many monsoons: dark runs from the top, moss and mud at the foot, rust where the bars show."""
    m = photo(name, "concrete_wall_008", 1.3, "#e4ded0", dirt=0.25, rough=0.9, bump=0.8, light=1.25)
    n = kit.Nodes.__new__(kit.Nodes)
    n.mat, n.tree, n.bsdf = m, m.node_tree, m.node_tree.nodes["Principled BSDF"]
    n.pos = n.add("ShaderNodeNewGeometry").outputs["Position"]
    z = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs["Z"]
    col = n.bsdf.inputs["Base Color"].links[0].from_socket
    if white:
        chips = n.ramp(n.noise(7, 10, 0.75), 0.46, 0.52)
        col = n.mix(n.math("MULTIPLY", n.math("LESS_THAN", n.math("ADD", z, n.math("MULTIPLY", n.noise(9), 0.03)), white), n.math("MULTIPLY", chips, 0.85)), col, rgb("#d8d4c6"))
    run = n.ramp(n.noise(13, 6, 0.7, (1, 1, 0.045)), 0.48, 0.72)
    col = n.mix(n.math("MULTIPLY", run, n.ramp(z, 1.5, 7.5, 0.25, 0.8)), col, rgb("#2b2924"))
    rust = n.math("MULTIPLY", n.ramp(n.noise(21, 6, 0.7, (1, 1, 0.12)), 0.63, 0.72), 0.7)
    col = n.mix(rust, col, rgb("#6d3a1e"))
    mud = n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", n.noise(6, 8, 0.7), 0.5), 0.8))
    col = n.mix(n.ramp(mud, 0.75, 0.05, 0, 0.85), col, rgb("#574632"))
    n.put(n.bsdf.inputs["Base Color"], col)
    return m


def painted(name, low, high, at):
    """Steel in old aluminium paint with a darker foot, rust breaking through."""
    def color(n):
        z = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs["Z"]
        return n.mix(n.math("LESS_THAN", z, at), rgb(high), rgb(low))
    return worn(name, color, 1.3, 0.55, 0.25, chip="#5d3420", chips=1.1, dirt=0.6, streaks=0.5, chip_metal=0.2)


class Mats:
    def __init__(self):
        self.concrete, self.limed = concrete(), concrete("limed", 1.45)
        self.silver, self.rail = painted("silver", "#3b3a38", "#a9adae", 1.3), painted("rail", "#7d2018", "#8d8f8e", 1.1)
        self.rust, self.iron = photo("rust", "rusty_metal_02", 0.8, dirt=0.3), worn("iron", "#77797a", 0.6, 0.5, 0.7, chips=0.8, dirt=0.6, chip="#5b3420")
        self.brown, self.white = worn("glaze", "#4f2415", 0.3, 0.16, chips=0.0, dirt=0.5, vary=0.2, grain=0.05), worn("china", "#d9d5c8", 0.3, 0.2, chips=0.0, dirt=0.6, vary=0.3, grain=0.05)
        self.black, self.grey = worn("cable", "#1b1b1c", 0.5, 0.6, chips=0.0, dirt=0.4), worn("tank", "#6d7674", 1.2, 0.45, 0.2, chips=0.6, dirt=0.7, streaks=0.5, chip="#5b3420")
        self.lamp, self.posters, self.numbers = worn("lamp", "#9a9d9e", 0.5, 0.4, 0.4, chips=0.2, dirt=0.5), picture("posters", "posters.png", 0.85, age=0.75, size=0.7), picture("numbers", "numbers.png", 0.8, age=0.6, size=0.5)
        self.copper = plain("copper", "#8a5a34", 0.4, 0.9)


def prism(mat, rows, at=(0, 0, 0), name="prism"):
    """A tapering bar drawn through outlines at given heights: (z, [(x, y), ...])."""
    verts, faces, n = [], [], len(rows[0][1])
    for z, ring in rows:
        verts += [(x, y, z) for x, y in ring]
    for j in range(len(rows) - 1):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    faces.append(tuple(range((len(rows) - 1) * n, len(rows) * n)))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.uv_layers.new(name="UVMap")
    ob = kit.own(me, name, mat, smooth=False)
    ob.location = at
    return ob


def shaft(m, kind):
    """The pole itself, 8.2 m high."""
    if kind == "pcc":
        # Broad faces with a long recess cast into each, and solid rungs between.
        def ring(z, deep):
            t = z / HIGH
            w, d = 0.105 - 0.045 * t, 0.15 - 0.075 * t
            e, k = w * 0.52, 0.03 * deep
            return z, [(-w, -d), (-w + 0.012, -d - 0.008), (w - 0.012, -d - 0.008), (w, -d), (w, -d + e), (w - k, -d + e + 0.015), (w - k, d - e - 0.015), (w, d - e), (w, d), (w - 0.012, d + 0.008), (-w + 0.012, d + 0.008), (-w, d), (-w, d - e), (-w + k, d - e - 0.015), (-w + k, -d + e + 0.015), (-w, -d + e)]
        rows = [ring(0, 0), ring(1.55, 0)]
        for a in (1.6, 2.85, 4.1, 5.35):
            rows += [ring(a, 1), ring(a + 1.08, 1), ring(a + 1.13, 0), ring(a + 1.2, 0)]
        prism(m.limed, rows + [ring(HIGH, 0)])
    elif kind == "square":
        ring = lambda z: (z, [(x * (0.115 - 0.005 * z), y * (0.115 - 0.005 * z)) for x, y in ((-1, -0.8), (-0.8, -1), (0.8, -1), (1, -0.8), (1, 0.8), (0.8, 1), (-0.8, 1), (-1, 0.8))])
        prism(m.concrete, [ring(z) for z in (0, 2, 4, 6, HIGH)])
        for z in (6.2, 6.6, 7.0):
            lathe([(0, 0), (0.012, 0), (0.012, 0.002), (0, 0.002)], m.rust, (0, -0.115 + 0.005 * z - 0.001, z), (90, 0, 0), 20)
    elif kind == "tube":
        prof = [(0.12, 0), (0.12, 0.35), (0.084, 0.38), (0.084, 3.9), (0.074, 4.0), (0.069, 4.02), (0.069, 6.2), (0.06, 6.28), (0.056, 6.3), (0.056, HIGH), (0.02, HIGH + 0.05), (0, HIGH + 0.06)]
        lathe(prof, m.silver, steps=36)
        box((0.36, 0.36, 0.1), (0, 0, 0.03), m.concrete, 0.02)
    else:
        # An old railway rail set on end.
        half = [(0.0, -0.075), (0.058, -0.075), (0.06, -0.066), (0.012, -0.05), (0.008, 0.03), (0.032, 0.042), (0.034, 0.068), (0.026, 0.076), (0.0, 0.077)]
        ring = half + [(-x, y) for x, y in reversed(half[1:-1])]
        prism(m.rail, [(z, ring) for z in (0, 2, 4, 6, HIGH)])
        box((0.42, 0.4, 0.14), (0, 0, 0.05), m.concrete, 0.03)


def notice(m, kind):
    """What people have painted and pasted on a pole: the number of the line, bills, and what is left of them."""
    face = {"pcc": -0.152, "square": -0.108}[kind]
    tile(card(0.13, 0.1, (0, face, 1.95), m.numbers, (0.4, 0, 0), 1), 0 if kind == "pcc" else 1, 0, 3, 1)
    for i, (z, x, c, r, a, h) in enumerate(((1.42, 0.0, 0, 1, 2, 0.24), (1.12, 0.005, 5, 0, -4, 0.24), (0.86, -0.01, 3, 1, 3, 0.2)) if kind == "pcc" else ((1.5, 0, 2, 1, -2, 0.25), (1.22, 0.0, 4, 0, 5, 0.22))):
        tile(card(0.165, h, (x, face - 0.004 - 0.001 * i, z), m.posters, (0, a, 0), 5, lambda u, v: (0, -0.03 * max(0, (u + v) - 1.55), 0)), c % 3, r, 3, 2)


def pin(m, x, y, z, mat, r=0.055):
    """An insulator on its bolt; the wire rests 0.17 above."""
    rod(0.009, (x, y, z), (x, y, z + 0.07), m.iron, 14)
    lathe([(0, 0.05), (r * 0.6, 0.05), (r, 0.062), (r * 0.98, 0.075), (r * 0.55, 0.09), (r * 0.82, 0.1), (r * 0.8, 0.112), (r * 0.42, 0.132), (r * 0.36, 0.145), (r * 0.5, 0.157), (r * 0.42, 0.172), (0, 0.178)], mat, (x, y, z), steps=40)


def arm(m, kind):
    """What carries the three wires."""
    if kind == "angle":
        box((0.05, 1.5, 0.007), (0.1, 0, 7.71), m.rust, 0.001)
        box((0.007, 1.5, 0.05), (0.125, 0, 7.685), m.rust, 0.001)
        for s in (-1, 1):
            slat((0.11, s * 0.5, 7.69), (0.1, 0, 7.3), 0.035, 0.006, m.rust)
        for y in (-0.65, 0.65, 0):
            pin(m, 0.1, y, 7.71, m.brown)
        box((0.17, 0.012, 0.03), (0.01, -0.1, 7.69), m.iron, 0.002)
        box((0.17, 0.012, 0.03), (0.01, 0.1, 7.69), m.iron, 0.002)
    elif kind == "vee":
        for s in (-1, 1):
            slat((0.075, s * 0.02, 7.32), (0.075, s * 0.66, 7.7), 0.055, 0.007, m.iron)
            slat((0.09, s * 0.035, 7.32), (0.09, s * 0.66, 7.7), 0.007, 0.05, m.iron)
            pin(m, 0.075, s * 0.65, 7.71, m.white, 0.062)
        box((0.045, 0.22, 0.24), (0.075, 0, 7.36), m.iron, 0.004)
        slat((0.075, 0, 7.4), (0.075, 0, 7.72), 0.06, 0.008, m.iron)
        pin(m, 0.075, 0, 7.71, m.white, 0.062)
    else:
        # A timber arm from older days, held by a strap.
        box((0.09, 1.55, 0.1), (0.11, 0, 7.66), m.timber, 0.008)
        for y in (-0.65, 0, 0.65):
            pin(m, 0.11, y, 7.71, m.brown, 0.05)
        for s in (-1, 1):
            slat((0.13, s * 0.45, 7.62), (0.1, 0, 7.2), 0.03, 0.005, m.rust)
    # Below hangs the line for the houses, on spools between two irons.
    box((0.012, 0.05, 0.75), (-0.1, 0, 6.6), m.iron, 0.002)
    for z in (6.3, 6.6, 6.9):
        box((0.1, 0.03, 0.006), (-0.15, 0, z + 0.05), m.iron, 0.001)
        box((0.1, 0.03, 0.006), (-0.15, 0, z - 0.05), m.iron, 0.001)
        lathe([(0, -0.045), (0.038, -0.045), (0.04, -0.03), (0.022, 0), (0.04, 0.03), (0.038, 0.045), (0, 0.045)], m.white if z != 6.6 else m.brown, (-0.17, 0, z), steps=32)
    for z in (6.4, 7.5):
        lathe([(0.115, 0), (0.12, 0), (0.12, 0.04), (0.115, 0.04)], m.iron, (0, 0, z), steps=40)


def lamp(m):
    """A lamp on a bent pipe over the road; the shining face itself is drawn by the game."""
    tube([(0, -0.09, 6.35), (0, -0.16, 6.62), (0, -0.42, 6.88), (0, -0.9, 6.98), (0, -1.45, 7.0)], 0.024, m.iron)
    slat((0, -0.1, 6.95), (0, -0.62, 6.94), 0.014, 0.014, m.iron)
    for z in (6.4, 6.94):
        lathe([(0.11, 0), (0.125, 0), (0.125, 0.05), (0.11, 0.05)], m.iron, (0, 0, z), steps=36)
    prism(m.lamp, [(6.99, [(-0.1, -2.0), (0.1, -2.0), (0.115, -1.9), (0.115, -1.52), (0.06, -1.42), (-0.06, -1.42), (-0.115, -1.52), (-0.115, -1.9)]), (7.03, [(-0.1, -2.0), (0.1, -2.0), (0.115, -1.9), (0.115, -1.52), (0.06, -1.42), (-0.06, -1.42), (-0.115, -1.52), (-0.115, -1.9)]), (7.06, [(-0.07, -1.95), (0.07, -1.95), (0.085, -1.88), (0.085, -1.55), (0.045, -1.46), (-0.045, -1.46), (-0.085, -1.55), (-0.085, -1.88)])])
    for i in range(6):
        box((0.12, 0.008, 0.02), (0, -1.62 - i * 0.045, 7.065), m.lamp, 0.001)
    tube([(0.03, -0.1, 6.3), (0.05, -0.2, 6.5), (0.03, -0.55, 6.86), (0.02, -1.2, 6.95)], 0.006, m.black)


def coil(m, turns, r, z):
    """Spare cable, wound up and hung on the pole on the side away from the road."""
    pts = []
    for i in range(turns * 12 + 1):
        a = i / 12 * math.tau
        k = r * (1 + 0.1 * math.sin(i * 0.9) + 0.05 * math.sin(i * 2.3))
        pts.append((math.sin(a) * k * 0.8, 0.14 + 0.03 * math.sin(i * 1.7) + 0.0035 * i / 12, z - r + math.cos(a) * k * 1.15))
    tube(pts, 0.009, m.black)
    tube([pts[0], (0.05, 0.14, z + 0.35), (-0.03, 0.1, z + 0.9), (0.0, 0.08, 6.6)], 0.009, m.black)
    tube([pts[-1], (-0.12, 0.17, z - r * 1.7), (-0.06, 0.15, z - r * 2.6), (0.02, 0.13, z - r * 2.9)], 0.009, m.black)
    for k in range(3):
        rod(0.012, (0.0, 0.1, z - 0.01 + 0.014 * k), (0.0, 0.2, z - 0.005 + 0.014 * k), m.rust, 10)


def meterbox(m):
    """A box for the switches, with cables that climb the pole."""
    obs = fetch("power_box_01", 0.7, faces=1500)
    bpy.context.view_layer.update()
    high = max((o.matrix_world @ Vector(c)).y for o in obs for c in o.bound_box)
    for o in obs:
        o.matrix_world.translation += Vector((0, -0.14 - high, 1.5))
    for i, x in enumerate((-0.09, -0.03, 0.03, 0.08)):
        tube([(x, -0.2, 2.18), (x * 0.9, -0.16, 2.5), (x * 0.8, -0.15 + 0.01 * i, 4.0), (x * 0.6, -0.12, 6.2 + 0.1 * i)], 0.011, m.black)
    tube([(-0.05, -0.2, 1.5), (-0.07, -0.17, 1.0), (-0.05, -0.18, 0.4), (-0.06, -0.19, -0.02)], 0.022, m.iron)
    for z in (1.62, 2.05):
        lathe([(0.15, 0), (0.156, 0), (0.156, 0.03), (0.15, 0.03)], m.iron, (0, 0, z), steps=40)


def stay(m):
    """A guy of twisted steel from the pole down to its anchor, 2.6 m away at +x."""
    a, b = Vector((0.06, 0, 6.9)), Vector((2.6, 0, 0.12))
    rod(0.006, a, b, m.iron, 14)
    mid = a.lerp(b, 0.52)
    lathe([(0, -0.07), (0.032, -0.06), (0.042, -0.02), (0.03, 0), (0.042, 0.02), (0.032, 0.06), (0, 0.07)], m.white, mid, steps=30).rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    rod(0.011, a.lerp(b, 0.86), b, m.rust, 16)
    lathe([(0, 0), (0.16, 0), (0.14, 0.1), (0.05, 0.14), (0, 0.14)], m.concrete, (2.6, 0, -0.02), steps=30)
    lathe([(0.115, 0), (0.123, 0), (0.123, 0.05), (0.115, 0.05)], m.iron, (0, 0, 6.86), steps=36)


def transformer(m):
    """The transformer between two poles: the second pole stands 2.4 m off at +x, the platform at 3 m."""
    x, w = 1.2, 0.5
    for y in (-0.16, 0.16):
        box((2.7, 0.05, 0.1), (x, y, 2.95), m.rust, 0.004)
    for i in range(4):
        box((0.07, 0.62, 0.05), (x - 0.42 + i * 0.28, 0, 3.02), m.rust, 0.003)
    box((0.86, w, 0.78), (x, 0, 3.47), m.grey, 0.03)
    box((0.94, w + 0.08, 0.035), (x, 0, 3.87), m.grey, 0.006)
    for s in (-1, 1):
        for i in range(9):
            box((0.014, 0.13, 0.6), (x - 0.34 + i * 0.085, s * (w / 2 + 0.065), 3.46), m.grey, 0.002)
    lathe([(0, -0.24), (0.1, -0.24), (0.11, -0.22), (0.11, 0.22), (0.1, 0.24), (0, 0.24)], m.grey, (x + 0.3, 0.02, 4.13), (0, 90, 0), 50)
    rod(0.018, (x + 0.3, 0.02, 3.88), (x + 0.3, 0.02, 4.05), m.grey, 16)
    for i in (-1, 0, 1):
        lathe([(0.03, 0), (0.05, 0.02), (0.03, 0.04), (0.055, 0.07), (0.03, 0.09), (0.052, 0.12), (0.028, 0.14), (0.048, 0.17), (0.022, 0.2), (0.012, 0.26), (0, 0.26)], m.brown, (x - 0.2 + i * 0.17, -0.1, 3.89), steps=34)
        lathe([(0.022, 0), (0.034, 0.015), (0.022, 0.03), (0.034, 0.05), (0.012, 0.09), (0, 0.09)], m.white, (x - 0.25 + i * 0.12, 0.15, 3.89), steps=30)
        # Drop-out fuses on the cross irons above, with the leads down to the tank.
        fx = x + i * 0.55
        slat((fx, -0.1, 5.42), (fx, -0.22, 5.98), 0.03, 0.02, m.white)
        lathe([(0.02, 0), (0.045, 0.02), (0.022, 0.05), (0.045, 0.08), (0.02, 0.1)], m.brown, (fx, -0.02, 5.66), (90, 0, 0), 30)
        tube([(x - 0.2 + i * 0.17, -0.1, 4.14), (x - 0.1 + i * 0.35, -0.22, 4.7), (fx, -0.14, 5.4)], 0.005, m.copper)
        tube([(fx, -0.22, 5.98), (fx * 0.6 + 0.3, -0.1 + i * 0.2, 6.9), (0.1, i * 0.65, 7.84)], 0.005, m.copper)
        tube([(x - 0.25 + i * 0.12, 0.15, 3.97), (x - 0.5 + i * 0.1, 0.3, 4.1), (0.2, 0.2 + i * 0.03, 3.7), (0.1, 0.17, 2.4), (0.09 + i * 0.04, 0.17, 1.9)], 0.014, m.black)
    box((2.7, 0.06, 0.06), (x, 0.0, 5.66), m.rust, 0.004)
    box((2.7, 0.05, 0.08), (x, 0.0, 7.45), m.rust, 0.004)
    box((0.5, 0.26, 0.62), (0.05, 0.28, 1.6), m.grey, 0.012)
    box((0.02, 0.006, 0.5), (0.05, 0.413, 1.6), m.iron, 0.001)
    for t in range(5):
        # Barbed wire keeps climbers off.
        lathe([(0.17, 0), (0.176, 0.004), (0.17, 0.008)], m.rust, (0, 0, 2.3 + t * 0.05), (4 * (-1) ** t, 3, 0), 40)


def make(out, px=2048, samples=14):
    lib = Library()
    m = Mats()
    m.timber = photo("timber", "weathered_planks", 1.1, "#d8c2a6", dirt=0.5, light=1.5)
    for kind in ("pcc", "square", "tube", "rail"):
        def one(kind=kind):
            shaft(m, kind)
            if kind in ("pcc", "square"):
                notice(m, kind)
        lib.item(kind, one, 1.0, 0.18)
    for kind in ("angle", "vee", "timber"):
        lib.item(f"arm-{kind}", lambda kind=kind: arm(m, kind), 1.2, 0.09)
    lib.item("lamp", lambda: lamp(m), 1.1, 0.12)
    lib.item("coil", lambda: coil(m, 5, 0.2, 5.2), 1.0, 0.06)
    lib.item("coil-big", lambda: coil(m, 8, 0.27, 4.6), 1.0, 0.04)
    lib.item("box", lambda: meterbox(m), 1.3, 0.06)
    lib.item("stay", lambda: stay(m), 1.0, 0.15)
    lib.item("transformer", lambda: transformer(m), 0.9, 0.08)
    lib.make(out, "poles", px, samples)
