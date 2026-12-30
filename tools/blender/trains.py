"""Indian trains in parts that the game joins into whole vehicles: window bays, doors, ends, roofs, bogies, cabs and what hangs below.

Metres, z = 0 is the top of the rails. Parts of a side face -y with their outer skin at y = 0 and run along x.
Roofs, bogies and gear run along y, as the train does; ends and cabs have their foremost plane near y = 0 and look to -y.
"""
import math

import bmesh
import bpy
from mathutils import Vector

import kit
from kit import box, lathe, plain, rgb, rod, rubber, slab, steel, tube, worn
from library import Library, photo
from vehicles import told

FLOOR = 1.22
WHITE = "#f1f1f0"
TAU = math.tau


def enamel(name, part, size=1.6, streaks=0.3):
    """Railway paint in white, which the game colours: streaks from the roof, dust, a few chips."""
    return told(worn(name, WHITE, size, 0.34, chips=0.12, dirt=0.55, dust="#8a7a62", vary=0.16, grain=0.06, streaks=streaks, chip="#8a857c", chip_metal=0.3), part)


class Mats:
    def __init__(self):
        self.a, self.b, self.c = enamel("base", "coat"), enamel("band", "coat2"), enamel("line", "coat3")
        self.top = told(worn("roof paint", WHITE, 1.4, 0.6, chips=0.25, dirt=0.8, dust="#6b5a44", vary=0.55, grain=0.25, streaks=0.5, chip="#6b4a34", chip_metal=0.0), "coat")
        self.frame = steel("window frame", 0.6, "#b4b8ba", 0.34, 0.12)
        self.bar = steel("bars", 0.3, "#9fa4a6", 0.36, 0.25)
        self.grab = worn("grab rail", "#e3b51c", 0.3, 0.35, 0.2, chips=0.6, dirt=0.4)
        self.iron = worn("underframe", "#2f3032", 0.9, 0.72, 0.3, chips=0.3, dirt=0.9, dust="#6d4c33", vary=0.75, grain=0.4, chip="#6b3f24", chip_metal=0.2)
        self.grime = worn("bogie", "#3d3b38", 0.6, 0.75, 0.3, chips=0.35, dirt=0.95, dust="#7a4f33", vary=0.8, grain=0.45, chip="#74452a", chip_metal=0.2)
        self.tank = worn("tank", "#8b8f91", 0.9, 0.5, 0.4, chips=0.4, dirt=0.8, dust="#6d5a44", vary=0.5)
        self.wheel = worn("wheel", "#54412f", 0.5, 0.75, 0.4, chips=0.0, dirt=0.8, dust="#6d4a30", vary=0.6, grain=0.4)
        self.tread = steel("tread", 0.4, "#c3c6c8", 0.16, 0.05)
        self.spring = worn("spring", "#6a2d1f", 0.3, 0.6, 0.2, chips=0.5, dirt=0.9)
        self.rubber = rubber("rubber", 0.6, "#161617", 0.5)
        self.glass = told(plain("tinted glass", "#46555c", 0.04, 0.55), "pane")
        self.clear = plain("shutter glass", "#28363a", 0.05)
        self.screen = plain("windscreen", "#33424a", 0.04, 0.5)
        self.cream = told(worn("inside wall", "#d9cfb2", 0.9, 0.5, chips=0.1, dirt=0.5, vary=0.25, grain=0.05, chip_metal=0.0), "inside")
        self.rexine = told(worn("berth", "#24517e", 0.5, 0.42, chips=0.05, dirt=0.4, vary=0.25, grain=0.2, chip_metal=0.0), "inside")
        self.deck = told(worn("floor", "#54585a", 0.6, 0.6, chips=0.1, dirt=0.7, vary=0.4, grain=0.4), "inside")
        self.plate = photo("chequer plate", "metal_plate", 0.6, "#a9a49a", dirt=0.6, rough=0.5, bump=0.9)
        self.dark = plain("dark", "#08090a", 0.9)
        self.red, self.white, self.yellow = worn("red paint", "#a81c1a", 0.6, 0.35, chips=0.25, dirt=0.5), worn("white paint", "#e9e8e2", 1.0, 0.35, chips=0.2, dirt=0.5, streaks=0.25), worn("yellow paint", "#dfb21a", 0.5, 0.4, chips=0.4, dirt=0.6)
        self.china = worn("insulator", "#5d2a1a", 0.3, 0.15, chips=0.0, dirt=0.5, vary=0.2, grain=0.05)
        self.lamp, self.tail = told(plain("lamp", "#eef1ea", 0.08), "head"), told(plain("tail lamp", "#a01510", 0.12), "tail")
        self.copper = plain("copper", "#8a5a34", 0.4, 0.9)
        self.carbon = plain("carbon", "#26282a", 0.55, 0.3)

        def warp(n):
            p = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs
            stripe = n.math("FRACT", n.math("MULTIPLY", n.math("ADD", p["X"], p["Z"]), 2.6))
            return n.mix(n.math("LESS_THAN", stripe, 0.5), rgb("#dfb21a"), rgb("#151515"))
        self.warn = worn("warning stripes", warp, 0.8, 0.45, chips=0.3, dirt=0.6)

        def engine(n):
            z = n.add("ShaderNodeSeparateXYZ", {"Vector": n.add("ShaderNodeNewGeometry").outputs["Position"]}).outputs["Z"]
            red = n.math("MULTIPLY", n.math("GREATER_THAN", z, 1.92), n.math("LESS_THAN", z, 2.2))
            return n.mix(n.math("LESS_THAN", z, 1.3), n.mix(red, rgb("#e6e4dc"), rgb("#b3271f")), rgb("#3a3a3b"))
        self.engine = worn("engine paint", engine, 1.8, 0.3, chips=0.15, dirt=0.65, dust="#8a765c", vary=0.18, grain=0.05, streaks=0.4)


# ---------------------------------------------------------------- shapes

def sweep(ring, a, b, mat, axis="y", closed=False, name="sweep"):
    """Draws an outline along the train (axis y, outline in x and z) or along a side (axis x, outline in y and z)."""
    n = len(ring)
    verts = [((p, at, q) if axis == "y" else (at, p, q)) for at in (a, b) for p, q in ring]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n if closed else n - 1)]
    if closed:
        faces += [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    if closed:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
    me.uv_layers.new(name="UVMap")
    return kit.own(me, name, mat)


def rounded(w, h, r, x=0.0, z=0.0, n=4):
    """A rectangle with round corners, as an outline."""
    out = []
    for cx, cz, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(x + cx + r * math.cos(math.radians(a + 90 * i / n)), z + cz + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return out


def sheet(outline, holes, thick, mat, y=0.0, bevel=0.0):
    """A plate in x and z whose outer face is at y."""
    return slab(outline, holes, thick, mat, (0, y + thick / 2, 0), (90, 0, 0), bevel)


def oblong(x0, z0, x1, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def wheels(m, y, r, gauge=0.8, disc=False):
    """Two wheels on an axle across the track."""
    turn = (0, 90, 0)
    lathe([(0, -1.02), (0.075, -1.02), (0.085, -0.7), (0.085, 0.7), (0.075, 1.02), (0, 1.02)], m.wheel, (0, y, r), turn, 40)
    for s in (-1, 1):
        lathe([(0.1, -0.09), (0.12, -0.07), (0.14, -0.025), (r * 0.8, -0.012), (r * 0.86, -0.06), (r - 0.03, -0.066)], m.wheel, (s * (gauge + 0.03), y, r), (0, 90 * s, 0), 74)
        lathe([(0.1, 0.09), (0.12, 0.07), (0.14, 0.03), (r * 0.8, 0.02), (r * 0.86, 0.066), (r - 0.012, 0.07)], m.wheel, (s * (gauge + 0.03), y, r), (0, 90 * s, 0), 74)
        lathe([(r - 0.03, -0.066), (r + 0.028, -0.056), (r + 0.028, -0.036), (r, -0.02), (r - 0.012, 0.07)], m.tread, (s * (gauge + 0.03), y, r), (0, 90 * s, 0), 92)
        if disc:
            lathe([(0.12, -0.05), (0.3, -0.055), (0.305, 0), (0.3, 0.055), (0.12, 0.05)], m.tread, (s * 0.42, y, r), turn, 60)


def coil(m, x, y, z, r, high, turns=5, wire=0.018, mat=None):
    pts = [(x + r * math.cos(TAU * i / 7), y + r * math.sin(TAU * i / 7), z + wire + (high - 2 * wire) * i / (turns * 7)) for i in range(turns * 7 + 1)]
    tube(pts, wire, mat or m.spring, smooth=False)


# ---------------------------------------------------------------- sides

def inside(m, w, y=0.07, back=1.36, berths=True, top=3.34):
    """What one sees through an open window: berths of blue rexine across the coach, the cream wall and the floor."""
    box((w, 0.02, top - FLOOR), (0, back, (top + FLOOR) / 2), m.cream, 0)
    box((w, back, 0.02), (0, back / 2, top), m.cream, 0)
    box((w, back, 0.02), (0, back / 2, FLOOR), m.deck, 0)
    if not berths:
        return
    for s in (-1, 1):
        x = s * w * 0.5
        box((0.05, 1.05, 1.95), (x - s * 0.025, y + 0.53, FLOOR + 1.0), m.cream, 0.004)
        box((0.07, 0.96, 0.52), (x - s * 0.085, y + 0.52, FLOOR + 0.78), m.rexine, 0.025)
        box((0.42, 0.98, 0.09), (x - s * 0.24, y + 0.52, FLOOR + 0.44), m.rexine, 0.025)
        box((0.42, 0.98, 0.07), (x - s * 0.24, y + 0.52, FLOOR + 1.62), m.rexine, 0.02)
        rod(0.012, (x - s * 0.44, y + 0.98, FLOOR), (x - s * 0.44, y + 0.98, top), m.bar, 16)


def skin(m, w, z0, z1, lo, hi, hole, depth=0.045, top=None):
    """A piece of side wall in two colours: the base, and the band that holds the window."""
    h = w / 2
    sheet(oblong(-h, z0, h, lo), [], depth, m.a)
    sheet(oblong(-h, lo, h, hi), [hole] if hole else [], depth, m.b)
    sheet(oblong(-h, hi, h, z1), [], depth, top or m.a)


def rim(kind, z0):
    """The lower edge of a side, turned in under the floor."""
    return {"lhb": [(0, z0), (0.005, z0 - 0.06), (0.03, z0 - 0.12), (0.12, z0 - 0.13)], "icf": [(0, z0), (0.02, z0 - 0.07), (0.07, z0 - 0.14), (0.2, z0 - 0.17)], "emu": [(0, z0), (0.02, z0 - 0.12), (0.08, z0 - 0.24), (0.2, z0 - 0.26)]}[kind]


def foot(m, w, z0, kind):
    sweep(rim(kind, z0)[::-1], -w / 2, w / 2, m.a, "x")


def barred(m, w, ww, wh, wz, kind, count=4, open_=0.5):
    """An openable window: steel frame, bars, and glass shutters pushed up part of the way."""
    out, hole = rounded(ww + 0.11, wh + 0.11, 0.07, 0, wz), rounded(ww, wh, 0.045, 0, wz)
    sheet(out, [hole], 0.05, m.frame, -0.014, 0.005)
    shut = wh * (1 - open_)
    if shut > 0.05 and kind != "lhb":
        # Tin shutters with slats, pulled down from above.
        box((ww, 0.006, shut), (0, 0.058, wz + wh / 2 - shut / 2), m.tank, 0)
        n = max(2, round(shut / 0.062))
        for i in range(n):
            box((ww - 0.05, 0.026, 0.005), (0, 0.042, wz + wh / 2 - shut * (i + 0.5) / n), m.tank, 0, (-40, 0, 0))
        box((ww, 0.022, 0.03), (0, 0.045, wz + wh / 2 - shut), m.frame, 0.004)
    elif shut > 0.05:
        box((ww, 0.008, shut), (0, 0.05, wz + wh / 2 - shut / 2), m.clear, 0)
        box((ww, 0.022, 0.035), (0, 0.045, wz + wh / 2 - shut), m.frame, 0.004)
        box((0.022, 0.02, shut), (0, 0.045, wz + wh / 2 - shut / 2), m.frame, 0.003)
    for i in range(count):
        z = wz - wh / 2 + wh * (i + 0.75) / (count + 0.5)
        rod(0.0075, (-ww / 2 - 0.02, 0.012, z), (ww / 2 + 0.02, 0.012, z), m.bar, 18)
    if kind == "icf":
        # A rain gutter over each window.
        sweep([(0.0, wz + wh / 2 + 0.16), (-0.03, wz + wh / 2 + 0.13), (-0.032, wz + wh / 2 + 0.115), (0.0, wz + wh / 2 + 0.12)], -ww / 2 - 0.12, ww / 2 + 0.12, m.b, "x", True)


def lhb_bay(m, up=0.52):
    w = 1.42
    skin(m, w, 1.15, 3.24, 1.93, 2.91, rounded(0.98, 0.76, 0.06, 0, 2.42))
    foot(m, w, 1.15, "lhb")
    barred(m, w, 0.98, 0.76, 2.42, "lhb", 4, up)
    inside(m, w)
    sweep([(0, 3.2), (-0.025, 3.17), (-0.025, 3.16), (0, 3.165)], -w / 2, w / 2, m.c, "x", True)


def lhb_ac(m):
    w = 2.05
    skin(m, w, 1.15, 3.24, 1.93, 2.91, rounded(1.5, 0.82, 0.12, 0, 2.44))
    foot(m, w, 1.15, "lhb")
    sheet(rounded(1.5, 0.82, 0.12, 0, 2.44), [rounded(1.43, 0.75, 0.1, 0, 2.44)], 0.03, m.rubber, -0.004)
    sheet(rounded(1.44, 0.76, 0.1, 0, 2.44), [], 0.012, m.glass, 0.004)
    sweep([(0, 3.2), (-0.025, 3.17), (-0.025, 3.16), (0, 3.165)], -w / 2, w / 2, m.c, "x", True)


def panel(m, kind, w=0.5):
    z1 = {"lhb": 3.24, "icf": 3.14, "emu": 3.36}[kind]
    z0, lo, hi = {"lhb": (1.15, 1.93, 2.91), "icf": (1.2, 1.89, 2.83), "emu": (1.27, 1.95, 2.09)}[kind]
    skin(m, w, z0, z1, lo, hi, None, top=m.c if kind == "emu" else None)
    foot(m, w, z0, kind)
    if kind == "lhb":
        sweep([(0, 3.2), (-0.025, 3.17), (-0.025, 3.16), (0, 3.165)], -w / 2, w / 2, m.c, "x", True)


def doorway(m, kind, dw, w, z0, z1, lo, hi, head, ac=False):
    """An open door with the lobby behind it, a leaf folded inwards, hand rails and steps."""
    h, y1 = w / 2, 1.6
    upper = m.c if kind == "emu" else m.a
    for a, b, mat in ((z0, lo, m.a), (lo, hi, m.b), (hi, head, upper)):
        for s in (-1, 1):
            sheet(oblong(min(s * dw / 2, s * h), a, max(s * dw / 2, s * h), b), [], 0.045, mat)
    sheet(oblong(-h, head, h, z1), [], 0.045, upper)
    for s in (-1, 1):
        sweep(rim(kind, z0)[::-1], min(s * dw / 2, s * h), max(s * dw / 2, s * h), m.a, "x")
        # Door posts, and the walls of the lobby.
        box((0.05, 0.14, head - FLOOR), (s * (dw / 2 + 0.018), 0.075, (head + FLOOR) / 2), m.frame, 0.006)
        box((0.03, y1 - 0.12, head + 0.08 - FLOOR), (s * (h - 0.02), y1 / 2 + 0.06, (head + 0.08 + FLOOR) / 2), m.cream, 0)
        sheet(oblong(min(s * dw / 2, s * h), FLOOR, max(s * dw / 2, s * h), head), [], 0.01, m.cream, 0.05)
        # Hand rails outside, bent back to the wall.
        x = s * (dw / 2 + 0.085)
        tube([(x, 0.0, 1.5), (x, -0.055, 1.53), (x, -0.06, 1.6), (x, -0.06, 2.7), (x, -0.055, 2.77), (x, 0.0, 2.8)], 0.0145, m.grab, smooth=False)
    box((w, y1, 0.02), (0, y1 / 2, head + 0.08), m.cream, 0)
    box((w, y1, 0.05), (0, y1 / 2 + 0.01, FLOOR - 0.025), m.plate, 0.004)
    box((dw + 0.02, 0.05, 0.05), (0, 0.02, FLOOR - 0.03), m.yellow, 0.005)
    # The leaf stands open against the wall of the lobby.
    x = h - 0.075
    box((0.045, dw * 0.96, head - FLOOR - 0.06), (x, 0.13 + dw * 0.48, (head + FLOOR) / 2), m.b if ac else m.a, 0.008)
    box((0.055, 0.34, 0.42), (x, 0.13 + dw * 0.48, FLOOR + 1.35), m.frame, 0.02)
    box((0.06, 0.28, 0.36), (x, 0.13 + dw * 0.48, FLOOR + 1.35), m.clear, 0.015)
    box((0.07, 0.03, 0.14), (x - 0.02, 0.13 + dw * 0.88, FLOOR + 0.95), m.bar, 0.006)
    # Wash basin side: a mirror and a notice.
    box((0.012, 0.34, 0.42), (-h + 0.045, 0.9, FLOOR + 1.45), m.frame, 0.004)
    box((0.2, 0.36, 0.09), (-h + 0.12, 0.9, FLOOR + 0.86), m.frame, 0.03)
    box((0.3, 0.09, 0.03), (0, 0.8, head + 0.06), m.white, 0.005)
    # Steps.
    for i, z in enumerate((0.94, 0.68, 0.42)):
        box((dw * 0.86, 0.24, 0.028), (0, 0.13 - 0.018 * i, z), m.plate, 0.005)
        box((dw * 0.86, 0.02, 0.05), (0, 0.012 - 0.018 * i, z - 0.01), m.yellow, 0.004)
    for s in (-1, 1):
        box((0.02, 0.22, 0.78), (s * dw * 0.44, 0.13, 0.78), m.iron, 0.003)


def louvre(m, w=2.5):
    """The side of the generator van: tall slatted openings."""
    skin(m, w, 1.15, 3.24, 1.93, 2.91, None)
    foot(m, w, 1.15, "lhb")
    sheet(oblong(-1.02, 1.42, 1.02, 3.06), [oblong(-0.95, 1.49, 0.95, 2.99)], 0.05, m.frame, -0.02, 0.004)
    box((1.9, 0.01, 1.5), (0, 0.03, 2.24), m.dark, 0)
    for i in range(17):
        box((1.9, 0.07, 0.006), (0, 0.006, 1.54 + i * 0.087), m.tank, 0, (-38, 0, 0))
    for x in (-0.32, 0.32):
        box((0.03, 0.03, 1.5), (x, -0.012, 2.24), m.frame, 0.003)


def icf_bay(m, up=0.62):
    w = 0.94
    skin(m, w, 1.2, 3.14, 1.89, 2.83, rounded(0.6, 0.66, 0.05, 0, 2.38))
    foot(m, w, 1.2, "icf")
    barred(m, w, 0.6, 0.66, 2.38, "icf", 4, up)
    inside(m, w, top=3.26)


def icf_wide(m):
    w = 1.22
    skin(m, w, 1.2, 3.14, 1.89, 2.83, rounded(0.7, 0.66, 0.05, 0, 2.38))
    foot(m, w, 1.2, "icf")
    barred(m, w, 0.7, 0.66, 2.38, "icf", 4, 0.35)
    inside(m, w, top=3.26)


def luggage(m, w=2.0):
    """The double doors of the guard's van."""
    skin(m, w, 1.2, 3.14, 1.89, 2.83, None)
    foot(m, w, 1.2, "icf")
    sheet(oblong(-0.92, 1.23, 0.92, 3.08), [oblong(-0.87, 1.28, 0.87, 3.03)], 0.05, m.frame, -0.02, 0.004)
    for s in (-1, 1):
        for z, h in ((1.72, 0.76), (2.58, 0.8)):
            box((0.8, 0.02, h), (s * 0.43, -0.006, z), m.b, 0.012)
            for a in (-1, 1):
                kit.slab([(-0.38, a * (h / 2 - 0.06) - 0.02), (0.38, -a * (h / 2 - 0.06) - 0.02), (0.38, -a * (h / 2 - 0.06) + 0.02), (-0.38, a * (h / 2 - 0.06) + 0.02)], [], 0.012, m.a, (s * 0.43, -0.018, z), (90, 0, 0))
        box((0.03, 0.03, 0.5), (s * 0.07, -0.035, 2.0), m.bar, 0.006)
    for z in (1.5, 2.15, 2.85):
        for s in (-1, 1):
            box((0.05, 0.03, 0.12), (s * 0.87, -0.022, z), m.iron, 0.004)


def emu_bay(m, w, ww, wh, up=0.45):
    sheet(oblong(-w / 2, 1.27, w / 2, 1.95), [], 0.045, m.a)
    sheet(oblong(-w / 2, 1.95, w / 2, 2.09), [], 0.045, m.b)
    sheet(oblong(-w / 2, 2.09, w / 2, 3.36), [rounded(ww, wh, 0.06, 0, 2.62)], 0.045, m.c)
    foot(m, w, 1.27, "emu")
    barred(m, w, ww, wh, 2.62, "emu", 3, up)
    inside(m, w, top=3.46)


def grille(m, w=1.5):
    """Slats before the machines of a multiple unit."""
    panel(m, "emu", w)
    sheet(oblong(-0.7, 2.2, 0.7, 3.16), [oblong(-0.64, 2.26, 0.64, 3.1)], 0.05, m.frame, -0.02, 0.004)
    box((1.28, 0.01, 0.84), (0, 0.03, 2.68), m.dark, 0)
    for i in range(10):
        box((1.28, 0.07, 0.006), (0, 0.006, 2.3 + i * 0.084), m.tank, 0, (-38, 0, 0))


# ---------------------------------------------------------------- ends, roofs

SIDES = {"lhb": (1.62, 3.24), "icf": (1.62, 3.14), "emu": (1.68, 3.36)}
ROOFS = {
    "lhb": [(1.62, 3.24), (1.6, 3.36), (1.53, 3.54), (1.4, 3.69), (1.2, 3.81), (0.95, 3.9), (0.6, 3.97), (0.3, 4.0), (0, 4.02)],
    "icf": [(1.62, 3.14), (1.615, 3.26), (1.57, 3.4), (1.46, 3.54), (1.28, 3.67), (1.02, 3.79), (0.7, 3.89), (0.35, 3.95), (0, 3.97)],
    "emu": [(1.68, 3.36), (1.66, 3.46), (1.58, 3.58), (1.42, 3.68), (1.15, 3.77), (0.8, 3.84), (0.4, 3.88), (0, 3.9)],
}


def vault(kind):
    half = ROOFS[kind]
    return half + [(-x, z) for x, z in reversed(half[:-1])]


def roof(m, kind, long):
    """One length of roof. LHB roofs have ribs along the train, the older ones a weld every metre."""
    ring = vault(kind)
    if kind == "lhb":
        fine = []
        for (x0, z0), (x1, z1) in zip(ring, ring[1:]):
            fine.append((x0, z0))
            if abs(x0) <= 0.96 and abs(x1) <= 0.96:
                n = max(1, round(abs(x1 - x0) / 0.1))
                for i in range(n):
                    for t, up in ((0.1, 0), (0.3, 0.018), (0.7, 0.018), (0.9, 0)):
                        k = (i + t) / n
                        fine.append((x0 + (x1 - x0) * k, z0 + (z1 - z0) * k + up))
        ring = fine + [ring[-1]]
    sweep(ring[::-1], -long / 2, long / 2, m.top)
    if kind != "lhb":
        up = [(x * 1.004, z + 0.012) for x, z in vault(kind)]
        for y in (-long / 2 + 0.03, 0):
            sweep(up[::-1], y - 0.02, y + 0.02, m.top)
    for s in (-1, 1):
        x, z = SIDES[kind]
        gutter = [(s * (x - 0.004), z + 0.04), (s * (x + 0.035), z + 0.05), (s * (x + 0.035), z + 0.02), (s * (x - 0.004), z)]
        sweep(gutter, -long / 2, long / 2, m.top, closed=True)


def hoses(m, x, z=1.0):
    """Brake pipes with their taps, hanging in a loop."""
    for i, mat in enumerate((m.red, m.white)):
        a = x + i * 0.16
        rod(0.02, (a, 0.1, z), (a, -0.06, z), mat, 18)
        box((0.05, 0.05, 0.05), (a, -0.07, z), mat, 0.01)
        tube([(a, -0.09, z), (a, -0.2, z - 0.06), (a + 0.02, -0.26, z - 0.3), (a + 0.05, -0.2, z - 0.46)], 0.022, m.rubber)
        box((0.05, 0.06, 0.08), (a + 0.05, -0.2, z - 0.49), m.bar, 0.01)


def coupler(m, z=0.98):
    """The knuckle of a centre buffer coupler."""
    box((0.2, 0.5, 0.2), (0, 0.1, z), m.grime, 0.03)
    slab([(-0.19, 0.0), (-0.21, -0.2), (-0.12, -0.32), (-0.04, -0.3), (-0.06, -0.17), (0.04, -0.13), (0.1, -0.24), (0.19, -0.22), (0.2, 0.0)], [], 0.3, m.grime, (0, -0.08, z), (0, 0, 0), 0.02)
    lathe([(0, -0.19), (0.035, -0.19), (0.035, 0.19), (0, 0.19)], m.bar, (0.11, -0.2, z), steps=26)
    box((0.6, 0.06, 0.34), (0, 0.06, z), m.iron, 0.02)


def end(m, kind):
    """The end of a coach with its gangway, couplers, hoses and lamps."""
    x, z = SIDES[kind]
    foot_z = {"lhb": 1.02, "icf": 1.03, "emu": 1.01}[kind]
    ring = [(-x + 0.05, foot_z), (x - 0.05, foot_z), (x, foot_z + 0.12)] + vault(kind)[:-1] + [(-x, z), (-x, foot_z + 0.12)]
    sheet(ring, [], 0.05, m.a, 0.0, 0.008)
    for s in (-1, 1):
        for u in (0.92, 1.3):
            box((0.09, 0.05, 2.0), (s * u, -0.02, 2.2), m.a, 0.02)
        box((0.17, 0.09, 0.2), (s * 1.12, -0.03, 1.42), m.iron, 0.02)
        lathe([(0, 0.05), (0.055, 0.045), (0.07, 0.02), (0.07, 0)], m.tail, (s * 1.12, -0.075, 1.42), (90, 0, 0), 30)
    # The gangway: folded rubber or cloth around a dark passage.
    folds = 5
    for i in range(folds):
        w, h = 1.28 + (0.09 if i % 2 else 0), 2.24 + (0.09 if i % 2 else 0)
        sheet(rounded(w, h, 0.2, 0, 2.28), [rounded(w - 0.26, h - 0.22, 0.12, 0, 2.27)], 0.06, m.rubber, -0.38 + i * 0.072, 0.014)
    sheet(rounded(1.1, 2.06, 0.12, 0, 2.27), [], 0.02, m.dark, -0.05)
    box((1.0, 0.34, 0.04), (0, -0.2, 1.24), m.plate, 0.005)
    coupler(m)
    hoses(m, 0.42)
    hoses(m, -0.62)
    if kind == "lhb":
        for s in (-1, 1):
            box((0.24, 0.16, 0.2), (s * 1.32, -0.04, 1.14), m.iron, 0.02)
            tube([(s * 1.32, -0.1, 1.06), (s * 1.3, -0.28, 0.86), (s * 1.1, -0.36, 0.76), (s * 0.95, -0.3, 0.84)], 0.03, m.rubber)
    if kind == "icf":
        for s in (-1, 1):
            buffer(m, s * 0.98, 1.06)
        for i in range(6):
            rod(0.011, (-1.52, -0.05, 1.4 + i * 0.33), (-1.38, -0.05, 1.4 + i * 0.33), m.bar, 14)


def buffer(m, x, z):
    lathe([(0, 0.02), (0.13, 0.02), (0.13, -0.05), (0.1, -0.07), (0.095, -0.3), (0.07, -0.31), (0.07, -0.42), (0, -0.42)], m.grime, (x, 0, z), (-90, 0, 0), 46)
    lathe([(0, 0.0), (0.2, 0.012), (0.235, 0.03), (0.24, 0.06), (0.22, 0.07), (0, 0.075)], m.bar, (x, -0.47, z), (-90, 0, 0), 60)


def cooler(m):
    """The air conditioning unit on the roof."""
    slab(rounded(2.1, 2.7, 0.18), [], 0.24, m.top, (0, 0, 4.06), bevel=0.03)
    for y in (-0.82, 0, 0.82):
        lathe([(0.35, 0), (0.35, 0.05), (0.33, 0.06), (0.31, 0.02), (0.31, -0.02), (0, -0.02)], m.iron, (0, y, 4.18), steps=60)
        for i in range(3):
            tube([(math.cos(TAU * k / 14) * (0.09 + 0.09 * i), y + math.sin(TAU * k / 14) * (0.09 + 0.09 * i), 4.225) for k in range(14)], 0.005, m.bar, True, False)
        for k in range(5):
            box((0.3, 0.09, 0.008), (0.15 * math.cos(TAU * k / 5), y + 0.15 * math.sin(TAU * k / 5), 4.185), m.tank, 0, (18, 0, 72 * k))
    for s in (-1, 1):
        for i in range(12):
            box((0.05, 0.012, 0.15), (s * 1.045, -1.0 + i * 0.18, 4.06), m.dark, 0)


def ventilator(m):
    """The small tin hood on the roofs of older coaches."""
    lathe([(0.13, 0), (0.12, 0.06), (0.11, 0.07), (0.11, 0.1)], m.top, steps=34)
    lathe([(0.2, 0.09), (0.21, 0.1), (0.19, 0.15), (0.1, 0.185), (0, 0.19)], m.top, steps=44)


# ---------------------------------------------------------------- bogies and what hangs below

def fiat(m):
    """The bogie of an LHB coach: a Y frame, axle boxes on long arms, coil springs and brake discs."""
    r = 0.4575
    for y in (-1.28, 1.28):
        wheels(m, y, r, disc=True)
    for s in (-1, 1):
        x = s * 1.0
        ring = [(-1.92, 0.7), (-1.9, 0.84), (-1.5, 0.92), (-0.95, 0.9), (-0.6, 0.72), (0.6, 0.72), (0.95, 0.9), (1.5, 0.92), (1.9, 0.84), (1.92, 0.7), (1.5, 0.74), (1.02, 0.72), (0.66, 0.5), (-0.66, 0.5), (-1.02, 0.72), (-1.5, 0.74)]
        slab(ring, [], 0.17, m.grime, (x, 0, 0), (90, 0, 90), 0.018)
        for e in (-1, 1):
            y = e * 1.28
            lathe([(0, -0.1), (0.13, -0.1), (0.15, -0.08), (0.15, 0.1), (0.12, 0.13), (0, 0.135)], m.grime, (x + s * 0.02, y, r), (0, 90 * s, 0), 50)
            slab([(y - e * 0.02, r - 0.13), (y - e * 0.02, r + 0.13), (e * 0.7, r + 0.06), (e * 0.64, r - 0.04), (e * 0.7, r - 0.12)], [], 0.12, m.grime, (x + s * 0.02, 0, 0), (90, 0, 90), 0.02)
            coil(m, x + s * 0.03, y + e * 0.27, r + 0.02, 0.1, 0.3, 5, 0.02)
            lathe([(0, 0), (0.125, 0), (0.125, 0.03), (0, 0.03)], m.grime, (x + s * 0.03, y + e * 0.27, r - 0.02), steps=34)
            rod(0.035, (x + s * 0.13, y + e * 0.12, r), (x + s * 0.13, y + e * 0.18, r + 0.42), m.tank, 24)
            box((0.12, 0.3, 0.16), (s * 0.42, y - e * 0.36, r + 0.05), m.grime, 0.02)
        for y in (-0.24, 0.24):
            coil(m, x, y, 0.72, 0.13, 0.34, 5, 0.026)
            coil(m, x, y, 0.72, 0.07, 0.34, 6, 0.016)
        box((0.34, 0.86, 0.05), (x, 0, 1.075), m.iron, 0.01)
        rod(0.035, (x + s * 0.14, -0.95, 0.84), (x + s * 0.14, 0.05, 0.94), m.tank, 24)
        rod(0.022, (x + s * 0.14, 0.05, 0.94), (x + s * 0.14, 0.42, 0.98), m.bar, 18)
    for y in (-0.42, 0.42):
        rod(0.085, (-0.95, y, 0.62), (0.95, y, 0.62), m.grime, 34)
    box((0.4, 0.5, 0.36), (0, 0, 0.8), m.grime, 0.04)


def bogie(m, half=1.45, r=0.4575):
    """The bogie under older coaches and multiple units: a straight frame, long swing links, springs in guides."""
    for y in (-half, half):
        wheels(m, y, r)
    for s in (-1, 1):
        x = s * 1.03
        box((0.13, half * 2 + 1.0, 0.24), (x, 0, r + 0.36), m.grime, 0.025)
        for e in (-1, 1):
            y = e * half
            box((0.24, 0.27, 0.27), (x + s * 0.03, y, r), m.grime, 0.04)
            lathe([(0, 0.0), (0.11, 0.0), (0.12, 0.02), (0.1, 0.05), (0, 0.055)], m.grime, (x + s * 0.15, y, r), (0, 90 * s, 0), 40)
            for d in (-0.27, 0.27):
                box((0.2, 0.2, 0.045), (x + s * 0.02, y + d, r - 0.1), m.grime, 0.01)
                coil(m, x + s * 0.02, y + d, r - 0.08, 0.075, 0.34, 6, 0.017)
                rod(0.035, (x + s * 0.02, y + d, r - 0.08), (x + s * 0.02, y + d, r + 0.28), m.grime, 24)
        for y in (-0.42, 0.42):
            tube([(x + s * 0.1, y, r + 0.44), (x + s * 0.14, y, r + 0.2), (x + s * 0.14, y, r - 0.16)], 0.022, m.bar)
        box((0.22, 1.05, 0.06), (x + s * 0.06, 0, r - 0.18), m.grime, 0.015)
        for y in (-0.2, 0.2):
            coil(m, x + s * 0.05, y, r - 0.15, 0.12, 0.62, 6, 0.026)
        rod(0.018, (x - s * 0.16, -half, r - 0.1), (x - s * 0.16, half, r - 0.1), m.iron, 16)
        for y in (-half + 0.52, half - 0.52):
            box((0.1, 0.09, 0.32), (s * 0.83, y, r), m.spring, 0.02)
    box((2.3, 0.4, 0.2), (0, 0, r + 0.5), m.grime, 0.03)
    for y in (-half - 0.42, half + 0.42):
        box((2.1, 0.12, 0.16), (0, y, r + 0.36), m.grime, 0.02)


def loco_bogie(m):
    """Three driven axles with their motors."""
    r = 0.546
    for y in (-1.85, 0, 1.85):
        wheels(m, y, r)
        box((1.1, 0.8, 0.62), (0, y + 0.55, r + 0.06), m.grime, 0.08)
    for s in (-1, 1):
        x = s * 1.05
        slab([(-2.75, 0.86), (-2.7, 1.06), (-2.2, 1.12), (2.2, 1.12), (2.7, 1.06), (2.75, 0.86), (2.35, 0.8), (1.3, 0.72), (0.95, 0.8), (-0.95, 0.8), (-1.3, 0.72), (-2.35, 0.8)], [], 0.18, m.grime, (x, 0, 0), (90, 0, 90), 0.02)
        for y in (-1.85, 0, 1.85):
            lathe([(0, -0.12), (0.17, -0.12), (0.19, -0.1), (0.19, 0.1), (0.14, 0.14), (0, 0.145)], m.grime, (x + s * 0.02, y, r), (0, 90 * s, 0), 50)
            for d in (-0.3, 0.3):
                box((0.2, 0.22, 0.05), (x + s * 0.03, y + d, r - 0.05), m.grime, 0.01)
                coil(m, x + s * 0.03, y + d, r - 0.02, 0.085, 0.32, 5, 0.021)
            rod(0.04, (x + s * 0.13, y + 0.46, r - 0.02), (x + s * 0.13, y + 0.5, r + 0.42), m.tank, 24)
        for y in (-0.92, 0.92):
            coil(m, x, y, 1.0, 0.12, 0.14, 2, 0.028)
            box((0.12, 0.14, 0.4), (s * 0.84, y, r), m.spring, 0.02)
        tube([(x + s * 0.12, -2.6, 0.98), (x + s * 0.13, 0, 1.0), (x + s * 0.12, 2.6, 0.98)], 0.02, m.iron)
        for y in (-2.62, 2.62):
            box((0.2, 0.24, 0.34), (x, y, 1.16), m.tank, 0.03)
            tube([(x, y, 1.0), (x - s * 0.04, y, 0.4), (s * 0.84, y + math.copysign(0.05, y), 0.12)], 0.018, m.rubber)


def under(m, kind):
    """Boxes, tanks and pipes that hang between the bogies, 6 m long."""
    for s in (-1, 1):
        box((0.09, 6, 0.2), (s * 0.72, 0, 1.02), m.iron, 0.01)
        rod(0.022, (s * 1.18, -3, 0.96), (s * 1.18, 3, 0.96), m.iron, 16)
    for y in (-2.4, -0.8, 0.8, 2.4):
        box((2.6, 0.1, 0.16), (0, y, 1.02), m.iron, 0.01)
    if kind == "a":
        crate(m, -1.08, -1.5, 2.1, 0.68, 3)
        crate(m, 1.08, 1.0, 1.5, 0.6, 2)
        for x in (0.95, 1.25):
            tank(m, x, -1.6, 1.8, 0.16, 0.66)
        for y in (2.35, 2.6):
            rod(0.03, (1.2, y, 0.95), (1.2, y, 0.62), m.tank, 20)
    elif kind == "b":
        tank(m, 0.55, 0.0, 4.2, 0.3, 0.66, m.tank)
        crate(m, -1.05, 0.9, 2.4, 0.62, 3)
        crate(m, -1.05, -1.7, 1.2, 0.5, 1)
        tank(m, 1.25, 1.9, 1.3, 0.14, 0.72)
    else:
        crate(m, -1.05, -0.2, 3.4, 0.74, 4)
        crate(m, 1.05, 0.5, 2.9, 0.74, 4)
        tank(m, 1.1, -2.0, 1.4, 0.18, 0.7)
    for y in (-2.7, 2.7):
        tube([(-1.2, y, 0.96), (-0.6, y + 0.1, 0.86), (0.2, y, 0.9), (1.2, y + 0.1, 0.96)], 0.018, m.iron)


def crate(m, x, y, long, high, doors):
    """A steel locker with hinged doors, clasps and brackets."""
    s = 1 if x > 0 else -1
    box((0.62, long, high), (x, y, 0.94 - high / 2), m.iron, 0.02)
    for i in range(doors):
        a = y - long / 2 + long * (i + 0.5) / doors
        box((0.03, long / doors - 0.08, high - 0.1), (x + s * 0.315, a, 0.94 - high / 2), m.iron, 0.012)
        for d in (-0.25, 0.25):
            box((0.03, 0.06, 0.05), (x + s * 0.34, a + d * long / doors, 0.94 - high + 0.1), m.bar, 0.005)
    for d in (-1, 1):
        box((0.68, 0.05, 0.2), (x, y + d * (long / 2 - 0.15), 0.96), m.iron, 0.006)


def tank(m, x, y, long, r, z, mat=None):
    lathe([(0, -long / 2), (r * 0.6, -long / 2 + 0.02), (r * 0.95, -long / 2 + 0.08), (r, -long / 2 + 0.14), (r, long / 2 - 0.14), (r * 0.95, long / 2 - 0.08), (r * 0.6, long / 2 - 0.02), (0, long / 2)], mat or m.iron, (x, y, z), (90, 0, 0), 60)
    for d in (-0.3, 0.3):
        lathe([(r, -0.03), (r + 0.012, -0.03), (r + 0.012, 0.03), (r, 0.03)], m.grime, (x, y + d * long, z), (90, 0, 0), 60)
        box((0.05, 0.05, 1.0 - z), (x, y + d * long, (1.0 + z) / 2 + r / 2), m.iron, 0.004)


# ---------------------------------------------------------------- the engine

def loco_cab(m, long=3.4):
    """The cab of a WAP-7: two panes behind wire, twin lamp at waist height, buffers and the barred guard above the rails."""
    w = 3.06
    slab([(0.16, 1.02), (0.02, 1.14), (0.0, 1.55), (0.03, 2.4), (0.34, 3.42), (long, 3.42), (long, 1.02)], [], w, m.engine, (0, 0, 0), (90, 0, 90), 0.03)
    for y0, k in ((0.36, 0.72), (0.5, 0.9), (0.72, 1.0)):
        half = [(1.525, 3.4), (1.49, 3.4 + 0.16 * k), (1.36, 3.4 + 0.28 * k), (1.15, 3.4 + 0.335 * k)]
        sweep(half + [(-x, z) for x, z in reversed(half)], y0, long, m.engine, closed=True)
    tilt, face_at = math.degrees(math.atan2(0.27, 0.88)), lambda z: 0.03 + (z - 2.4) * 0.307
    for s in (-1, 1):
        x = s * 0.68
        box((1.14, 0.03, 0.82), (x, face_at(2.88) + 0.002, 2.88), m.rubber, 0.012, (-tilt, 0, 0))
        box((1.04, 0.03, 0.72), (x, face_at(2.88) - 0.006, 2.88), m.screen, 0.008, (-tilt, 0, 0))
        tube([(x + s * 0.3, face_at(2.46) - 0.03, 2.46), (x + s * 0.1, face_at(2.7) - 0.04, 2.7), (x - s * 0.16, face_at(2.96) - 0.04, 2.96)], 0.008, m.carbon, smooth=False)
        # Wire against thrown stones, on four short arms.
        lo, hi = 2.44, 3.32
        out = lambda z: face_at(z) - 0.1
        tube([(x - 0.6, out(lo), lo), (x + 0.6, out(lo), lo), (x + 0.6, out(hi), hi), (x - 0.6, out(hi), hi)], 0.011, m.frame, True, False)
        for i in range(11):
            a = x - 0.5 + i * 0.1
            rod(0.0045, (a, out(lo), lo), (a, out(hi), hi), m.frame, 14)
        for z in (2.73, 3.03):
            rod(0.0055, (x - 0.6, out(z), z), (x + 0.6, out(z), z), m.frame, 14)
        for a in (-0.58, 0.58):
            for z in (lo + 0.03, hi - 0.03):
                rod(0.01, (x + a, out(z), z), (x + a, face_at(z) + 0.02, z), m.frame, 14)
        # Marker lamps, one above the other in a black housing.
        box((0.2, 0.09, 0.4), (s * 1.06, 0.0, 2.08), m.carbon, 0.025)
        for z, mat in ((2.17, m.lamp), (1.99, m.tail)):
            lathe([(0, 0.02), (0.058, 0.016), (0.07, 0.0)], mat, (s * 1.06, -0.046, z), (90, 0, 0), 34)
            lathe([(0.07, 0), (0.08, 0.03), (0.086, 0)], m.bar, (s * 1.06, -0.044, z), (90, 0, 0), 34)
        buffer(m, s * 0.98, 1.1)
        tube([(s * 0.42, 0.02, 1.72), (s * 0.42, -0.07, 1.72), (s * 0.86, -0.07, 1.72), (s * 0.86, 0.02, 1.72)], 0.012, m.grab, smooth=False)
        # The side: window, door, rails and ladder.
        face = s * w / 2
        for y, z, a, b, mat, out_ in ((0.98, 2.86, 0.86, 0.74, m.frame, 0.006), (0.98, 2.86, 0.76, 0.64, m.screen, 0.012), (2.12, 2.72, 0.46, 0.54, m.rubber, 0.018), (2.12, 2.72, 0.4, 0.48, m.screen, 0.022)):
            box((0.02, a, b), (face + s * (out_ - 0.004), y, z), mat, 0.008)
        for a, b, y, z in ((0.03, 2.0, 1.73, 2.15), (0.03, 2.0, 2.51, 2.15), (0.8, 0.03, 2.12, 3.15), (0.8, 0.03, 2.12, 1.15)):
            box((0.02, a, b), (face + s * 0.004, y, z), m.rubber, 0.004)
        box((0.05, 0.03, 0.12), (face + s * 0.03, 2.4, 2.35), m.bar, 0.006)
        for y in (1.64, 2.6):
            tube([(face, y, 1.3), (face + s * 0.07, y, 1.33), (face + s * 0.07, y, 2.95), (face, y, 2.98)], 0.0145, m.grab, smooth=False)
        for i in range(4):
            box((0.16, 0.5, 0.03), (face - s * 0.03, 2.12, 0.28 + i * 0.26), m.plate, 0.004)
        for y in (1.87, 2.37):
            box((0.03, 0.03, 0.9), (face - s * 0.03, y, 0.68), m.iron, 0.004)
        for k, r in ((0, 0.075), (0.16, 0.095)):
            lathe([(0.018, 0), (0.02, 0.2), (0.035, 0.28), (r, 0.34)], m.bar, (s * (0.5 + k), 1.3 - k, 4.0), (90, 0, 0), 30)
        rod(0.02, (s * 0.56, 1.24, 3.7), (s * 0.56, 1.24, 4.0), m.iron, 14)
    # The twin lamp and the board beside it.
    slab(rounded(0.5, 0.28, 0.07), [], 0.08, m.frame, (0, -0.02, 2.08), (90, 0, 0), 0.01)
    for x in (-0.115, 0.115):
        lathe([(0, 0.02), (0.085, 0.016), (0.1, 0.0)], m.lamp, (x, -0.062, 2.08), (90, 0, 0), 40)
        lathe([(0.1, 0), (0.108, 0.025), (0.116, 0)], m.bar, (x, -0.06, 2.08), (90, 0, 0), 40)
    box((1.7, 1.1, 0.24), (0, 1.75, 3.86), m.tank, 0.05)
    box((3.04, 0.08, 0.3), (0, 0.02, 1.16), m.iron, 0.012)
    # The guard: bars in a frame, with a gap for the coupler.
    for z, a in ((0.24, 1.3), (0.52, 1.42), (0.8, 1.48)):
        rod(0.022, (-a, 0.02 - (0.8 - z) * 0.1, z), (a, 0.02 - (0.8 - z) * 0.1, z), m.iron, 18)
    for i in range(21):
        x = -1.35 + i * 0.135
        rod(0.012, (x * 0.95, -0.04, 0.22), (x, 0.03, 0.98 if abs(x) > 0.42 else 0.8), m.iron, 14)
    box((2.7, 0.03, 0.14), (0, -0.045, 0.2), m.iron, 0.006)
    coupler(m, 1.04)
    hoses(m, 0.5, 0.94)
    hoses(m, -0.7, 0.94)


def loco_bay(m, long=1.4):
    """One length of the engine's side and roof, with an air inlet."""
    ring = [(1.53, 1.02), (1.53, 3.42), (1.49, 3.58), (1.36, 3.7), (1.15, 3.74)]
    ring = ring + [(-x, z) for x, z in reversed(ring)]
    sweep(ring[::-1], -long / 2, long / 2, m.engine)
    for s in (-1, 1):
        x = s * 1.53
        for a, b, y, z in ((1.12, 0.05, 0, 3.22), (1.12, 0.05, 0, 2.5), (0.05, 0.77, -0.535, 2.86), (0.05, 0.77, 0.535, 2.86)):
            box((0.05, a, b), (x + s * 0.008, y, z), m.frame, 0.005)
        box((0.012, 1.04, 0.7), (x - s * 0.002, 0, 2.86), m.dark, 0)
        for i in range(9):
            box((0.06, 1.04, 0.006), (x + s * 0.012, 0, 2.55 + i * 0.078), m.tank, 0, (0, 38 * s, 0))
        box((0.03, 0.02, 2.36), (x, -long / 2, 2.22), m.engine, 0.004)


def loco_tank(m):
    """Transformer and air tanks between the bogies."""
    box((2.3, 2.7, 0.74), (0, 0, 0.64), m.iron, 0.05)
    for s in (-1, 1):
        for i in range(9):
            box((0.05, 0.03, 0.62), (s * 1.17, -1.15 + i * 0.29, 0.64), m.iron, 0.004)
        tank(m, s * 1.12, 2.1, 1.2, 0.17, 0.72)
        box((0.4, 0.7, 0.5), (s * 1.15, -1.85, 0.72), m.tank, 0.03)
    box((2.8, 5.4, 0.12), (0, 0, 1.04), m.iron, 0.01)


def loco_deck(m):
    """What stands on the engine's roof between the arms: coolers with fans, the busbar on its insulators, 7 m long."""
    for y in (-1.9, 1.9):
        box((1.9, 2.9, 0.3), (0, y, 3.88), m.tank, 0.04)
        for d in (-0.72, 0.72):
            lathe([(0.52, 0), (0.52, 0.07), (0.49, 0.08), (0.47, 0.01), (0, 0.01)], m.iron, (0, y + d, 4.03), steps=70)
            for i in range(4):
                tube([(math.cos(TAU * k / 16) * (0.1 + 0.11 * i), y + d + math.sin(TAU * k / 16) * (0.1 + 0.11 * i), 4.1) for k in range(16)], 0.006, m.bar, True, False)
            for k in range(6):
                box((0.44, 0.13, 0.01), (0.24 * math.cos(TAU * k / 6), y + d + 0.24 * math.sin(TAU * k / 6), 4.06), m.tank, 0, (20, 0, 60 * k))
    for y in (-3.2, -1.1, 1.1, 3.2):
        insulator(m, 1.15, y, 3.74, 0.3)
    rod(0.018, (1.15, -3.5, 4.06), (1.15, 3.5, 4.06), m.copper, 18)
    box((0.4, 0.5, 0.26), (-1.12, 0.0, 3.86), m.tank, 0.03)
    insulator(m, -1.12, 0.0, 3.98, 0.32)


def insulator(m, x, y, z, high, r=0.075):
    prof, n = [(0, 0), (r * 0.5, 0)], max(3, round(high / 0.06))
    for i in range(n):
        a = high * (i + 0.2) / n
        prof += [(r * 0.5, a), (r, a + high * 0.22 / n), (r * 0.96, a + high * 0.36 / n), (r * 0.5, a + high * 0.6 / n)]
    lathe(prof + [(r * 0.4, high), (0, high)], m.china, (x, y, z), steps=36)


def pantograph(m, up):
    """The single arm that takes the current. y = 0 is the middle of its frame, z = 0 the roof."""
    for x, y in ((-0.62, -0.5), (0.62, -0.5), (-0.62, 0.5), (0.62, 0.5)):
        insulator(m, x, y, 0, 0.2, 0.085)
    for y in (-0.5, 0.5):
        rod(0.028, (-0.72, y, 0.23), (0.72, y, 0.23), m.red, 22)
    for x in (-0.62, 0.62):
        rod(0.028, (x, -0.55, 0.23), (x, 0.55, 0.23), m.red, 22)
    knee, head = ((0, -0.95, 0.88), 1.72) if up else ((0, -1.25, 0.34), 0.42)
    foot_, top = (0, 0.42, 0.28), (0, 0.22, head)
    rod(0.05, foot_, knee, m.red, 28)
    rod(0.018, (0.1, 0.5, 0.24), (0.06, knee[1] - 0.08, knee[2] - 0.03), m.bar, 16)
    for s in (-1, 1):
        rod(0.02, (s * 0.06, knee[1], knee[2]), (s * 0.36, top[1], head - 0.09), m.red, 18)
        coil(m, s * 0.22, 0.3, 0.24, 0.035, 0.3, 6, 0.008)
    rod(0.055, (-0.14, knee[1], knee[2]), (0.14, knee[1], knee[2]), m.red, 26)
    rod(0.018, (-0.42, 0.22, head - 0.09), (0.42, 0.22, head - 0.09), m.bar, 16)
    for y in (0.05, 0.39):
        box((1.0, 0.05, 0.035), (0, y, head - 0.015), m.carbon, 0.006)
        for s in (-1, 1):
            tube([(s * 0.5, y, head - 0.015), (s * 0.68, y, head - 0.04), (s * 0.86, y, head - 0.16), (s * 0.94, y, head - 0.3)], 0.013, m.bar)
    for s in (-1, 1):
        rod(0.012, (s * 0.42, 0.05, head - 0.05), (s * 0.42, 0.39, head - 0.05), m.bar, 14)


def railcar(m, kind, long=1.9):
    """The driver's end of a multiple unit."""
    slope = 0.34 if kind == "demu" else 0.12
    f = lambda z: max(0.0, z - 2.1) * slope
    low = [(0.12, 1.01), (0.0, 1.12), (0.0, 1.95), (long, 1.95), (long, 1.01)]
    mid = [(0.0, 1.95), (0.0, 2.09), (long, 2.09), (long, 1.95)]
    high = [(0.0, 2.09), (0.0, 2.1), (f(3.36), 3.36), (long, 3.36), (long, 2.09)]
    crown = [(x * 0.994, z) for x, z in vault("emu")]
    sweep(crown, f(3.36) + 0.02, long, m.c, closed=True)
    for part, mat, w in ((low, m.a, 3.34), (mid, m.b, 3.345), (high, m.c, 3.34)):
        slab(part, [], w, mat, (0, 0, 0), (90, 0, 90), 0.03 if part is not mid else 0.004)
    tilt = math.degrees(math.atan(slope))
    for s in (-1, 1):
        x = s * 0.79
        box((1.36, 0.03, 0.94), (x, f(2.78) + 0.0, 2.78), m.rubber, 0.012, (-tilt, 0, 0))
        box((1.26, 0.03, 0.84), (x, f(2.78) - 0.01, 2.78), m.screen, 0.008, (-tilt, 0, 0))
        tube([(x + s * 0.2, f(2.36) - 0.03, 2.36), (x, f(2.6) - 0.045, 2.6), (x - s * 0.22, f(2.86) - 0.045, 2.86)], 0.008, m.carbon, smooth=False)
        lathe([(0, 0.02), (0.13, 0.016), (0.15, 0)], m.lamp, (s * 1.12, -0.02, 1.62), (90, 0, 0), 44)
        lathe([(0.15, -0.02), (0.165, 0.03), (0.185, 0.02), (0.19, -0.02)], m.bar, (s * 1.12, 0, 1.62), (90, 0, 0), 44)
        lathe([(0, 0.02), (0.05, 0.016), (0.06, 0)], m.tail, (s * 1.44, -0.005, 1.62), (90, 0, 0), 30)
        buffer(m, s * 0.98, 1.06)
        face = s * 1.67
        box((0.02, 0.72, 0.76), (face, 0.78, 2.72), m.rubber, 0.01)
        box((0.02, 0.62, 0.66), (face + s * 0.007, 0.78, 2.72), m.screen, 0.008)
        box((0.02, 0.6, 1.95), (face, 1.52, 2.24), m.c, 0.008)
        box((0.02, 0.34, 0.5), (face + s * 0.012, 1.52, 2.76), m.screen, 0.012)
        for y in (1.16, 1.86):
            tube([(face, y, 1.4), (face + s * 0.06, y, 1.43), (face + s * 0.06, y, 2.6), (face, y, 2.63)], 0.0145, m.grab, smooth=False)
        for i in range(3):
            box((0.16, 0.46, 0.03), (face - s * 0.06, 1.52, 0.4 + i * 0.26), m.plate, 0.004)
        lathe([(0.018, 0), (0.02, 0.2), (0.035, 0.28), (0.085, 0.34)], m.bar, (s * 0.5, 0.95, 3.96), (90, 0, 0), 30)
    box((1.6, 0.05, 0.3), (0, f(3.38) - 0.01, 3.4), m.dark, 0.02, (-tilt, 0, 0))
    box((0.5, 0.2, 0.2), (0, f(3.6) + 0.1, 3.72), m.white, 0.04)
    for x in (-0.11, 0.11):
        lathe([(0, 0.02), (0.07, 0.016), (0.085, 0)], m.lamp, (x, f(3.6) - 0.005, 3.72), (90, 0, 0), 30)
    slab([(-1.55, 0.98), (-1.5, 0.36), (-1.2, 0.24), (1.2, 0.24), (1.5, 0.36), (1.55, 0.98), (0.42, 0.98), (0.42, 0.74), (-0.42, 0.74), (-0.42, 0.98)], [], 0.035, m.warn, (0, 0.03, 0), (80, 0, 0), 0.006)
    coupler(m)
    hoses(m, 0.5)
    hoses(m, -0.7)


def stack(m):
    """Exhaust of an engine under the floor, with its hatch in the roof."""
    slab(rounded(1.3, 1.8, 0.12), [], 0.12, m.tank, (-0.55, 0, 0.05), bevel=0.02)
    lathe([(0.13, 0), (0.13, 0.32), (0.15, 0.32), (0.15, 0.36), (0.115, 0.36), (0.11, 0.1), (0, 0.1)], m.iron, (0.42, 0, 0), steps=44)
    for y in (-0.6, 0.6):
        for x in (-1.0, -0.1):
            tube([(x - 0.08, y, 0.11), (x - 0.08, y, 0.15), (x + 0.08, y, 0.15), (x + 0.08, y, 0.11)], 0.009, m.bar, smooth=False)


# ---------------------------------------------------------------- inside an unreserved coach

def seat_bay(m, long=1.76):
    """One bay of an unreserved coach on one side, seen from within: two benches face to face, window, rack. The wall is at y = 1.5, the aisle at y = 0.44."""
    wall, y0 = 1.5, FLOOR
    lo, hi, ww = 0.78, 1.62, 1.06
    slab(oblong(-long / 2, 0, long / 2, 2.2), [rounded(ww, hi - lo, 0.05, 0, (lo + hi) / 2)], 0.07, m.cream, (0, wall + 0.035, y0), (90, 0, 0), 0.004)
    sheet_ = rounded(ww + 0.09, hi - lo + 0.09, 0.06, 0, (lo + hi) / 2)
    slab(sheet_, [rounded(ww - 0.01, hi - lo - 0.01, 0.045, 0, (lo + hi) / 2)], 0.1, m.frame, (0, wall + 0.03, y0), (90, 0, 0), 0.006)
    for i in range(4):
        z = y0 + lo + (hi - lo) * (i + 0.7) / 4.6
        rod(0.0075, (-ww / 2, wall + 0.05, z), (ww / 2, wall + 0.05, z), m.bar, 18)
    box((ww, 0.012, 0.2), (0, wall - 0.012, y0 + hi - 0.1), m.frame, 0.004)
    for i in range(5):
        box((ww - 0.04, 0.02, 0.006), (0, wall - 0.022, y0 + hi - 0.18 + i * 0.036), m.tank, 0, (30, 0, 0))
    box((ww, 0.09, 0.03), (0, wall - 0.03, y0 + lo - 0.02), m.frame, 0.006)
    # The ceiling curves down to the wall.
    sweep([(0.0, y0 + 2.42), (0.7, y0 + 2.4), (1.1, y0 + 2.36), (1.36, y0 + 2.27), (1.5, y0 + 2.12)], -long / 2, long / 2, m.cream, "x")
    box((long, 1.52, 0.03), (0, 0.76, y0 - 0.015), m.deck, 0)
    for s in (-1, 1):
        x = s * 0.62
        box((0.44, 1.02, 0.075), (x, 0.97, y0 + 0.43), m.rexine, 0.03)
        box((0.4, 0.98, 0.03), (x, 0.97, y0 + 0.375), m.frame, 0.004)
        box((0.06, 1.02, 0.56), (x + s * 0.225, 0.97, y0 + 0.78), m.rexine, 0.025)
        box((0.02, 1.04, 1.0), (x + s * 0.262, 0.97, y0 + 0.62), m.cream, 0.004)
        tube([(x + s * 0.25, 0.45, y0), (x + s * 0.25, 0.45, y0 + 1.32), (x + s * 0.25, 0.5, y0 + 1.38), (x + s * 0.25, 0.62, y0 + 1.38)], 0.016, m.bar, smooth=False)
        for y in (0.56, 1.38):
            tube([(x - s * 0.17, y, y0), (x - s * 0.17, y, y0 + 0.36), (x + s * 0.2, y, y0 + 0.36), (x + s * 0.2, y, y0)], 0.014, m.bar, smooth=False)
    # The luggage rack.
    for i in range(6):
        rod(0.008, (-long / 2, 0.98 + i * 0.095, y0 + 1.78), (long / 2, 0.98 + i * 0.095, y0 + 1.78), m.bar, 14)
    rod(0.014, (-long / 2, 0.95, y0 + 1.79), (long / 2, 0.95, y0 + 1.79), m.bar, 18)
    for x in (-long / 2 + 0.02, 0):
        tube([(x, 0.95, y0 + 1.78), (x, 1.3, y0 + 1.75), (x, 1.49, y0 + 1.62)], 0.011, m.bar, smooth=False)


def aisle_fan(m):
    """The round caged fan under the ceiling."""
    lathe([(0.02, 0.1), (0.02, 0.0), (0.055, -0.01), (0.06, -0.08), (0.04, -0.12), (0, -0.125)], m.iron, steps=40)
    for k in range(3):
        slab([(0.05, -0.03), (0.17, -0.055), (0.185, 0.035), (0.05, 0.03)], [], 0.004, m.tank, (0, 0, -0.1), (14, 0, 120 * k))
    for r, z in ((0.2, -0.1), (0.2, -0.06), (0.17, -0.155), (0.12, -0.175), (0.06, -0.185)):
        tube([(r * math.cos(TAU * k / 18), r * math.sin(TAU * k / 18), z) for k in range(18)], 0.0035, m.bar, True, False)
    for k in range(10):
        a = TAU * k / 10
        tube([(0.05 * math.cos(a), 0.05 * math.sin(a), 0.0), (0.2 * math.cos(a), 0.2 * math.sin(a), -0.06), (0.2 * math.cos(a), 0.2 * math.sin(a), -0.1), (0.12 * math.cos(a), 0.12 * math.sin(a), -0.175), (0.02 * math.cos(a), 0.02 * math.sin(a), -0.187)], 0.003, m.bar, smooth=False)


def partition(m):
    """The wall at the end of the seats, with a sliding door ajar."""
    top = FLOOR + 2.4
    slab([(-1.52, FLOOR), (1.52, FLOOR), (1.52, FLOOR + 2.12), (1.36, FLOOR + 2.27), (1.1, FLOOR + 2.36), (0, top), (-1.1, FLOOR + 2.36), (-1.36, FLOOR + 2.27), (-1.52, FLOOR + 2.12)], [oblong(-0.4, FLOOR + 0.001, 0.4, FLOOR + 1.98)], 0.04, m.cream, (0, 0, 0), (90, 0, 0), 0.003)
    slab(oblong(-0.45, FLOOR, 0.45, FLOOR + 2.03), [oblong(-0.39, FLOOR + 0.001, 0.39, FLOOR + 1.97)], 0.07, m.frame, (0, 0, 0), (90, 0, 0), 0.006)
    box((0.76, 0.03, 1.94), (0.3, 0.035, FLOOR + 0.98), m.cream, 0.006)
    box((0.34, 0.036, 0.6), (0.3, 0.035, FLOOR + 1.42), m.frame, 0.02)
    box((0.28, 0.04, 0.54), (0.3, 0.035, FLOOR + 1.42), m.clear, 0.015)
    box((0.03, 0.06, 0.24), (-0.02, 0.02, FLOOR + 1.02), m.bar, 0.008)
    box((0.9, 1.1, 0.03), (0, 0.6, FLOOR - 0.01), m.plate, 0.003)
    box((3.0, 0.02, 2.4), (0, 1.2, FLOOR + 1.2), m.dark, 0)


def make(out, px=4096, samples=12):
    lib = Library()
    m = Mats()
    add = lib.item
    add("lhb-bay", lambda: lhb_bay(m), 1.0, 0.12)
    add("lhb-shut", lambda: lhb_bay(m, 0.12), 0.8, 0.12)
    add("lhb-ac", lambda: lhb_ac(m), 1.0, 0.16)
    add("lhb-panel", lambda: panel(m, "lhb"), 1.0, 0.3)
    add("lhb-door", lambda: doorway(m, "lhb", 0.95, 1.6, 1.15, 3.24, 1.93, 2.91, 3.16), 1.0, 0.12)
    add("lhb-louvre", lambda: louvre(m), 0.8, 0.12)
    add("lhb-end", lambda: end(m, "lhb"), 0.7, 0.1)
    add("lhb-roof", lambda: roof(m, "lhb", 2.0), 0.45, 0.12)
    add("roof-cooler", lambda: cooler(m), 0.6, 0.1)
    add("icf-bay", lambda: icf_bay(m), 1.0, 0.12)
    add("icf-shut", lambda: icf_bay(m, 0.05), 0.8, 0.12)
    add("icf-wide", lambda: icf_wide(m), 1.0, 0.12)
    add("icf-panel", lambda: panel(m, "icf"), 1.0, 0.3)
    add("icf-door", lambda: doorway(m, "icf", 0.82, 1.4, 1.2, 3.14, 1.89, 2.83, 3.06), 1.0, 0.12)
    add("icf-luggage", lambda: luggage(m), 0.9, 0.15)
    add("icf-end", lambda: end(m, "icf"), 0.7, 0.1)
    add("icf-roof", lambda: roof(m, "icf", 2.0), 0.45, 0.2)
    add("roof-vent", lambda: ventilator(m), 0.6, 0.2)
    add("emu-bay", lambda: emu_bay(m, 1.12, 0.78, 0.7), 1.0, 0.12)
    add("emu-wide", lambda: emu_bay(m, 1.66, 1.2, 0.82), 0.9, 0.12)
    add("emu-panel", lambda: panel(m, "emu"), 1.0, 0.3)
    add("emu-door", lambda: doorway(m, "emu", 1.25, 1.9, 1.27, 3.36, 1.95, 2.09, 3.22), 0.9, 0.12)
    add("emu-grille", lambda: grille(m), 0.8, 0.12)
    add("emu-end", lambda: end(m, "emu"), 0.7, 0.1)
    add("emu-roof", lambda: roof(m, "emu", 2.0), 0.45, 0.2)
    add("demu-cab", lambda: railcar(m, "demu"), 0.75, 0.12)
    add("memu-cab", lambda: railcar(m, "memu"), 0.75, 0.12)
    add("loco-cab", lambda: loco_cab(m), 0.85, 0.12)
    add("loco-bay", lambda: loco_bay(m), 0.8, 0.12)
    add("loco-deck", lambda: loco_deck(m), 0.45, 0.08)
    add("loco-tank", lambda: loco_tank(m), 0.5, 0.1)
    add("arm-up", lambda: pantograph(m, True), 0.6, 0.12)
    add("arm-down", lambda: pantograph(m, False), 0.6, 0.12)
    add("bogie-fiat", lambda: fiat(m), 0.7, 0.05)
    add("bogie-icf", lambda: bogie(m), 0.7, 0.05)
    add("bogie-loco", lambda: loco_bogie(m), 0.65, 0.05)
    add("under-a", lambda: under(m, "a"), 0.45, 0.06)
    add("under-b", lambda: under(m, "b"), 0.45, 0.06)
    add("under-c", lambda: under(m, "c"), 0.45, 0.06)
    add("belly", lambda: box((3.04, 1, 0.12), (0, 0, 1.07), m.iron, 0), 0.5, 1)
    add("strip", lambda: box((1, 0.006, 1), (0, 0, 0.5), m.a, 0), 0.5, 1)
    add("stack", lambda: stack(m), 0.5, 0.15)
    add("in-bay", lambda: seat_bay(m), 0.9, 0.12)
    add("in-fan", lambda: aisle_fan(m), 0.6, 0.12)
    add("in-end", lambda: partition(m), 0.6, 0.12)
    lib.make(out, "trains", px, samples)
