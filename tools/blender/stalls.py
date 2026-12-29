"""Everything the stalls of the market are put together from: carts, roofs, baskets, pots, stoves, vegetables and fruit.

Metres; buyers stand at -y. The game sets the pieces out and paints those that are made in white.
"""
import math
import random

import bpy
from mathutils import Matrix, Vector

import kit
from kit import box, brass, card, cloth, lathe, picture, place, plain, rgb, rod, rubber, slab, steel, tube, wood, worn
from library import Library, coated, drop, fetch, hang, moved, photo, rolled

WHITE = "#f4f4f4"


def told(m, part="coat"):
    m["part"] = part
    return m


def skin(name, make, rough=0.45, bump=0.25, scale=1.0):
    """The skin of something that grew: make(nodes, large patches, fine grain) gives its colour."""
    n = kit.Nodes(name)
    patch, fine = n.noise(9 * scale, 6, 0.6), n.noise(70 * scale, 6, 0.7)
    return n.done(Base_Color=make(n, patch, fine), Roughness=n.ramp(fine, 0.3, 0.7, rough - 0.1, rough + 0.12), Normal=n.bump(fine, bump, 0.002))


def two(a, b, lo=0.35, hi=0.65, spots=None, much=0.6):
    def make(n, patch, fine):
        col = n.mix(n.ramp(patch, lo, hi), rgb(a), rgb(b))
        return n.mix(n.ramp(fine, 0.56, 0.7, 0, much), col, rgb(spots)) if spots else col
    return make


def height(a, b, z0, z1, top=None):
    """Colours that change from the foot of a thing to its tip."""
    def make(n, patch, fine):
        z = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs["Z"]
        col = n.mix(n.ramp(n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", patch, 0.5), (z1 - z0) * 0.5)), z0, z1), rgb(a), rgb(b))
        return n.mix(n.ramp(fine, 0.5, 0.75, 0, 0.35), col, rgb(top or a, 0.6))
    return make


def tarpaulin(name, soil=0.45):
    """Woven plastic sheet: creases from folding, bleached patches, dust in the hollows."""
    n = kit.Nodes(name)
    uv = n.add("ShaderNodeTexCoord").outputs["UV"]
    part = n.add("ShaderNodeSeparateXYZ", {"Vector": uv}).outputs
    crease = 0.0
    for axis, k in (("X", 5), ("Y", 4)):
        f = n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", n.math("ADD", n.math("MULTIPLY", part[axis], k), n.math("MULTIPLY", n.noise(2), 0.06))), 0.5))
        crease = n.math("MAXIMUM", crease, n.ramp(f, 0.03, 0.0))
    small = n.noise(9, 10, 0.75)
    col = n.mix(n.ramp(n.noise(1.7, 8, 0.65), 0.35, 0.7, 0, 0.6), rgb("#e6e6e6"), rgb("#ffffff"))
    col = n.mix(n.math("MULTIPLY", crease, 0.55), col, rgb("#fffdf6"))
    col = n.mix(n.ramp(small, 0.5, 0.78, 0, soil), col, rgb("#7d6d55"))
    h = n.math("ADD", n.math("MULTIPLY", crease, 0.6), n.noise(6, 8, 0.6))
    return told(n.done(Base_Color=col, Roughness=n.ramp(small, 0.3, 0.7, 0.42, 0.7), Normal=n.bump(h, 0.6, 0.012)))


def bamboo_skin():
    n = kit.Nodes("bamboo")
    long = n.noise(60, 6, 0.7, (1, 1, 0.05))
    col = n.mix(n.ramp(n.noise(3, 6), 0.35, 0.65), rgb("#a98850"), rgb("#7f6a3e"))
    col = n.mix(n.ramp(long, 0.45, 0.75, 0, 0.7), col, rgb("#4a3820"))
    return n.done(Base_Color=n.mix(n.math("MULTIPLY", n.corners(0.03), 0.7), col, rgb("#2a1c0f")), Roughness=n.ramp(long, 0.3, 0.7, 0.4, 0.65), Normal=n.bump(long, 0.3, 0.002))


def wicker():
    """Split bamboo woven around a frame."""
    n = kit.Nodes("wicker")
    uv = n.add("ShaderNodeSeparateXYZ", {"Vector": n.add("ShaderNodeTexCoord").outputs["UV"]}).outputs
    a = n.math("SINE", n.math("MULTIPLY", uv["X"], math.tau * 40))
    row = n.math("MULTIPLY", uv["Y"], 34)
    flip = n.math("SUBTRACT", n.math("MULTIPLY", n.math("MODULO", n.math("FLOOR", row), 2), 2), 1)
    over = n.math("ADD", n.math("MULTIPLY", n.math("MULTIPLY", a, flip), 0.5), 0.5)
    gap = n.ramp(n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", row), 0.5)), 0.5, 0.34)
    h = n.math("MULTIPLY", over, gap)
    col = n.mix(n.ramp(n.noise(14, 6), 0.3, 0.7), rgb("#b58f52"), rgb("#8a6433"))
    col = n.mix(n.ramp(h, 0.0, 0.7), rgb("#5a3f20"), col)
    return n.done(Base_Color=col, Roughness=0.7, Normal=n.bump(h, 0.8, 0.006))


def clay(name="clay", color="#a8583a", dark="#6d3220", soot=0.0):
    n = kit.Nodes(name)
    ring = n.noise(26, 6, 0.6, (0.1, 0.1, 2.4))
    col = n.mix(n.ramp(n.noise(6, 8, 0.65), 0.3, 0.75), rgb(color), rgb(dark))
    col = n.mix(n.ramp(ring, 0.5, 0.8, 0, 0.35), col, rgb("#d79a74"))
    if soot:
        col = n.mix(n.ramp(n.noise(7, 8, 0.7), 0.3, 0.6, soot * 0.4, soot), col, rgb("#15110e"))
    return n.done(Base_Color=col, Roughness=0.88, Normal=n.bump(ring, 0.35, 0.003))


def sooty(name, color="#b3b6b8", z=0.08, high=0.12):
    """Aluminium that has stood on a fire for years: black below, dented and bright above."""
    n = kit.Nodes(name)
    up = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs["Z"]
    patch, fine = n.noise(11, 8, 0.7), n.noise(70, 6, 0.7)
    soot = n.ramp(n.math("ADD", up, n.math("MULTIPLY", n.math("SUBTRACT", patch, 0.5), 0.12)), z + high, z)
    soot = n.math("MAXIMUM", n.math("MULTIPLY", soot, 0.94), n.ramp(patch, 0.55, 0.8, 0, 0.6))
    return n.done(Base_Color=n.mix(soot, rgb(color), rgb("#14110f")), Metallic=n.math("SUBTRACT", 1.0, n.math("MULTIPLY", soot, 0.9)), Roughness=n.math("ADD", n.ramp(fine, 0.3, 0.7, 0.28, 0.45), n.math("MULTIPLY", soot, 0.4)), Normal=n.bump(patch, 0.3, 0.008))


def tile(ob, col, row, cols, rows):
    """Shows one field of a sheet of pictures; row 0 is the lowest."""
    for loop in ob.data.uv_layers[0].data:
        loop.uv = ((col + loop.uv[0]) / cols, (row + loop.uv[1]) / rows)
    return ob


class Mats:
    """All materials, each made once."""

    def __init__(self):
        self.plank = photo("plank", "weathered_planks", 1.1, "#e8d3b8", dirt=0.45, light=2.1)
        self.table = photo("table", "wood_table_worn", 0.9, "#e0c4a4", dirt=0.4, light=1.7)
        self.painted = photo("painted", "blue_painted_planks", 1.3, coat=True, dirt=0.45)
        self.paint = told(worn("paint", WHITE, 1.6, 0.42, chip="#6d5438", chips=0.75, dirt=0.75, streaks=0.35, chip_metal=0.0))
        self.enamel = told(worn("enamel", WHITE, 0.9, 0.35, chip="#7a4a30", chips=0.5, dirt=0.7, streaks=0.3))
        self.plastic = told(worn("plastic", WHITE, 0.5, 0.4, chips=0.0, dirt=0.5, vary=0.3, grain=0.12))
        self.bamboo, self.wicker, self.clay = bamboo_skin(), wicker(), clay()
        self.pot, self.burnt = clay("pot", "#9a4c33", "#5a2617"), clay("burnt", "#7d4a33", "#3a2116", 0.85)
        self.jute = photo("jute", "hessian_230", 0.34, "#cdb894", dirt=0.35, bump=1.0, light=1.1)
        self.tarp, self.poly = tarpaulin("tarp", 0.2), tarpaulin("poly", 0.32)
        self.stripe = told(cloth("stripe", WHITE, 1.6, 420, soil=0.5))
        self.cream = cloth("cream", "#e9dfc6", 1.6, 420, soil=0.5)
        self.red = cloth("red", "#9c1f1c", 0.5, 260, soil=0.4)
        self.rope = worn("rope", "#a88a5c", 0.4, 0.9, chips=0.0, dirt=0.8, vary=0.6, grain=0.6)
        self.nylon = plain("nylon", "#2f6a44", 0.6)
        self.iron = worn("iron", "#2c2a28", 0.8, 0.5, 0.6, chips=0.35, dirt=0.5, chip="#6a4a35")
        self.rust = photo("rust", "rusty_metal_02", 0.7, dirt=0.3)
        self.steel, self.bright = steel("steel", 0.6, "#bfc3c5", 0.24, 0.12), steel("bright", 0.4, "#d5d8da", 0.16, 0.04)
        self.tin = photo("tin", "worn_corrugated_iron", 1.4, dirt=0.35)
        self.kettle, self.pan = sooty("kettle", z=0.05), sooty("pan", "#a9acad", 0.09)
        self.brass = brass("brass", 0.3)
        self.rubber, self.black = rubber("tyre", 0.5, dust=0.4), plain("black", "#121110", 0.7)
        self.brick = photo("brick", "red_brick_03", 0.95, dirt=0.4)
        self.plaster = photo("plaster", "worn_mossy_plasterwall", 1.6, "#f0e6d2", dirt=0.4)
        self.gas = worn("gas", "#b3201a", 0.8, 0.35, chips=0.6, dirt=0.7, streaks=0.2)
        self.coal = skin("coal", two("#1a1817", "#3b3733", spots="#8f8a84", much=0.8), 0.9, 0.9)
        self.leaf = skin("leaf", two("#2f5a1f", "#4b7a2c", spots="#7f9a4a", much=0.4), 0.5)
        self.stem = skin("stem", two("#8fa65a", "#c3cc94"), 0.5)
        self.news = picture("news", "news.png", 0.85, age=0.35, size=0.5)
        self.packs = picture("packs", "packs.png", 0.22, age=0.1, size=0.4, coat=0.5)
        self.trades = picture("trades", "trades.png", 0.5, age=0.55, size=0.9)
        self.glass = told(plain("glass", "#dfeeee", 0.03), "glass")
        self.milk = skin("milk", two("#a8703f", "#8f5930", spots="#d9b48c", much=0.7), 0.25, 0.1)


# ---------------------------------------------------------------- carts

def bicycle(m, x, y, r=0.31):
    """A bicycle wheel with thin crossed spokes, its axle along y."""
    parts = [lathe([(r - 0.012, -0.017), (r + 0.008, -0.013), (r + 0.016, 0), (r + 0.008, 0.013), (r - 0.012, 0.017), (r - 0.024, 0.012), (r - 0.024, -0.012), (r - 0.012, -0.017)], m.rubber, steps=76), lathe([(r - 0.022, -0.013), (r - 0.036, -0.008), (r - 0.036, 0.008), (r - 0.022, 0.013)], m.rust, steps=76), lathe([(0, -0.05), (0.02, -0.05), (0.02, -0.03), (0.013, -0.02), (0.013, 0.02), (0.02, 0.03), (0.02, 0.05), (0, 0.05)], m.iron, steps=24)]
    for k in range(18):
        a, side = k * math.tau / 18, 1 if k % 2 else -1
        b = a + 0.32 * (1 if k % 4 < 2 else -1)
        spoke = tube([(math.cos(a) * 0.018, math.sin(a) * 0.018, side * 0.03), (math.cos(b) * (r - 0.03), math.sin(b) * (r - 0.03), 0)], 0.0028, m.iron, smooth=False)
        spoke.data.bevel_resolution = 0
        parts.append(spoke)
    hub = bpy.data.objects.new("wheel", None)
    bpy.context.collection.objects.link(hub)
    for p in parts:
        p.parent = hub
    place(hub, (x, y, r + 0.016), (90, 0, 0))


def axle(m, kind):
    """A pair of wheels with what holds them to the cart, 0.77 m high."""
    if kind == "a":
        for s in (-1, 1):
            bicycle(m, 0, s * 0.51)
            box((0.05, 0.05, 0.46), (0, s * 0.43, 0.55), m.plank, 0.006)
            for t in (-1, 1):
                rod(0.012, (t * 0.3, s * 0.43, 0.75), (0, s * 0.43, 0.36), m.iron, 14)
        rod(0.014, (0, -0.58, 0.326), (0, 0.58, 0.326), m.iron, 16)
        box((0.045, 0.84, 0.05), (0, 0, 0.42), m.plank, 0.006)
        return
    for s in (-1, 1):
        w = lathe([(0.0, -0.05), (0.06, -0.05), (0.12, -0.035), (0.145, -0.055), (0.2, -0.05), (0.22, -0.02), (0.22, 0.02), (0.2, 0.05), (0.145, 0.055), (0.12, 0.035), (0.06, 0.05), (0, 0.05)], m.rubber, (0, s * 0.42, 0.22), (90, 0, 0), 60)
        w.data.materials.append(m.enamel)
        for p in w.data.polygons:
            if math.hypot(p.center.x, p.center.y) < 0.13:
                p.material_index = 1
        for t in (-1, 1):
            box((0.04, 0.012, 0.6), (t * 0.075, s * 0.35, 0.49), m.rust, 0.002, (0, -t * 14, 0))
    rod(0.016, (0, -0.48, 0.22), (0, 0.48, 0.22), m.iron, 16)
    for z in (0.5, 0.74):
        box((0.3 if z > 0.6 else 0.05, 0.74, 0.03), (0, 0, z), m.rust, 0.003)


def deck(m, kind):
    """The bed of a cart, 1.75 x 0.95 m, with the floor at 0.83."""
    r = random.Random(4 if kind == "a" else 9)
    if kind == "a":
        for i in range(7):
            box((1.72 + r.random() * 0.05, 0.125, 0.024), (r.uniform(-0.01, 0.01), -0.405 + i * 0.135, 0.818 + r.uniform(-0.003, 0.003)), m.plank, 0.004, (0, 0, r.uniform(-0.3, 0.3)))
        for x in (-0.62, 0, 0.62):
            box((0.06, 0.9, 0.045), (x, 0, 0.785), m.plank, 0.005)
        for s in (-1, 1):
            box((1.76, 0.03, 0.115), (0, s * 0.475, 0.842), m.painted, 0.005)
            box((0.03, 0.93, 0.1), (s * 0.868, 0, 0.842), m.painted, 0.005)
            box((1.2 if s > 0 else 1.72, 0.035, 0.05), (0, s * 0.4, 0.765), m.plank, 0.005)
            for x in (-0.84, 0.84):
                box((0.05, 0.007, 0.13), (x, s * 0.493, 0.842), m.iron, 0.001)
        for y in (-0.3, 0.3):
            box((0.56, 0.045, 0.045), (-1.1, y, 0.8), m.plank, 0.012)
        rod(0.02, (-1.34, -0.34, 0.8), (-1.34, 0.34, 0.8), m.plank, 24)
        return
    box((1.75, 0.95, 0.02), (0, 0, 0.82), m.tin, 0.004)
    for s in (-1, 1):
        box((1.75, 0.03, 0.03), (0, s * 0.46, 0.8), m.rust, 0.003)
        box((0.03, 0.92, 0.03), (s * 0.86, 0, 0.8), m.rust, 0.003)
        box((1.75, 0.012, 0.05), (0, s * 0.47, 0.85), m.steel, 0.002)
        box((0.012, 0.95, 0.05), (s * 0.87, 0, 0.85), m.steel, 0.002)
    tube([(-0.86, -0.3, 0.8), (-1.2, -0.3, 0.86), (-1.32, -0.22, 0.88), (-1.34, 0, 0.88), (-1.32, 0.22, 0.88), (-1.2, 0.3, 0.86), (-0.86, 0.3, 0.8)], 0.014, m.rust)


def skirt(m, row=None, col=0):
    """The painted front of a cart, with what it sells."""
    box((1.5, 0.018, 0.36), (0, 0, 0.18), m.enamel, 0.003)
    for z in (0.012, 0.348):
        box((1.52, 0.024, 0.022), (0, 0, z), m.steel, 0.003)
    if row is not None:
        tile(card(1.0, 0.25, (0, -0.0145, 0.18), m.trades), col, row, 2, 3)


# ---------------------------------------------------------------- roofs

def slat(a, b, wide, thick, mat):
    """A flat strip from one point to another."""
    a, b = Vector(a), Vector(b)
    ob = box((wide, thick, (b - a).length), (0, 0, 0), mat, 0.001)
    ob.rotation_mode, ob.rotation_quaternion, ob.location = "QUATERNION", (b - a).to_track_quat("Z", "Y"), (a + b) / 2
    return ob


def lash(m, x, y, z):
    for k in range(3):
        lathe([(0.03, 0), (0.037, 0.006), (0.03, 0.012)], m.rope, (x, y, z + k * 0.013), (6 * (k - 1), 5, 0), 24)


def cane(m, a, b, r=0.024):
    """A bamboo pole with its knots."""
    a, b = Vector(a), Vector(b)
    long = (b - a).length
    prof, z, i = [(0, 0)], 0.0, 0
    while z < long:
        k = r * (1.1 - 0.25 * z / long)
        prof += [(k * 1.16, z + 0.004), (k, z + 0.02)]
        z += 0.27 + 0.05 * math.sin(i * 2.1)
        i += 1
    prof += [(r * 0.85, long), (0, long)]
    ob = lathe(prof, m.bamboo, steps=22)
    ob.rotation_mode, ob.rotation_quaternion, ob.location = "QUATERNION", (b - a).to_track_quat("Z", "Y"), a
    return ob


def roof(m, kind):
    """A roof on its own poles for a stall 2.4 m wide and 1.85 m deep; the front hangs at 2.1 m."""
    w, d = 1.2, 0.92
    if kind == "tarp":
        for x in (-1, 1):
            cane(m, (x * w, -d, 0), (x * (w + 0.03), -d - 0.03, 2.16), 0.026)
            cane(m, (x * (w - 0.03), d, 0), (x * w, d, 2.36), 0.028)
            lash(m, x * w, d, 2.28), lash(m, x * (w + 0.03), -d - 0.03, 2.08)
        cane(m, (-w - 0.15, d, 2.3), (w + 0.2, d, 2.33), 0.02)
        at = [((0.08, 0.1), (-w - 0.03, -d - 0.03, 2.17)), ((0.92, 0.1), (w + 0.03, -d - 0.03, 2.17)), ((0.08, 0.92), (-w, d, 2.37)), ((0.92, 0.92), (w, d, 2.37)), ((0.5, 0.92), (0, d, 2.345))]
        hang(2.88, 2.35, at, 30, 24, 0.05, mat=m.tarp)
        tube([(w + 0.03, -d - 0.03, 2.12), (w + 0.25, -d - 0.5, 1.1), (w + 0.42, -d - 0.72, 0.05)], 0.004, m.nylon)
        box((0.22, 0.11, 0.07), (w + 0.42, -d - 0.72, 0.035), m.brick, 0.008, (0, 0, 24))
    elif kind == "lean":
        for x, h in ((-1, 2.4), (1, 2.34)):
            cane(m, (x * w, -d + 0.02, 0), (x * (w - 0.05), -d - 0.05, h), 0.025)
            cane(m, (x * (w - 0.02), d, 0), (x * (w + 0.04), d, 1.86), 0.024)
            lash(m, x * (w - 0.05), -d - 0.05, h - 0.1)
        cane(m, (-w - 0.2, -d - 0.05, 2.33), (w + 0.12, -d - 0.05, 2.3), 0.019)
        at = [((0.06, 0.04), (-w - 0.1, -d - 0.06, 2.35)), ((0.35, 0.04), (-0.4, -d - 0.06, 2.345)), ((0.65, 0.04), (0.4, -d - 0.06, 2.335)), ((0.94, 0.04), (w + 0.05, -d - 0.06, 2.325)), ((0.06, 0.8), (-w - 0.02, d, 1.87)), ((0.94, 0.8), (w + 0.04, d, 1.87))]
        hang(2.75, 2.5, at, 30, 24, 0.035, mat=m.poly)
    else:
        for x in (-1, 1):
            cane(m, (x * (w + 0.02), 0.1, 0), (x * w, 0.1, 2.5), 0.027)
            cane(m, (x * w, -d, 0), (x * w, -d, 2.05), 0.02)
            cane(m, (x * w, d, 0), (x * w, d, 2.05), 0.02)
        cane(m, (-w - 0.12, 0.1, 2.49), (w + 0.12, 0.1, 2.47), 0.02)
        at = [((u, v), (x, y, z)) for v, y, z in ((0.1, -d, 2.06), (0.52, 0.1, 2.51), (0.94, d, 2.06)) for u, x in ((0.07, -w), (0.93, w))] + [((0.5, 0.52), (0, 0.1, 2.5))]
        hang(2.8, 2.3, at, 30, 24, 0.045, mat=m.stripe, bars=m.cream)


def umbrella(m):
    """The big sunshade of a cart, held up by a pipe that stands on the ground at the middle."""
    rod(0.017, (0, 0, 0), (0, 0, 2.52), m.rust, 18)
    top, ribs = 2.5, 8
    rim = lambda k, r=1.14: Vector((math.cos(k * math.tau / ribs) * r, math.sin(k * math.tau / ribs) * r, top - 0.47))
    verts, faces, uv = [(0, 0, top)], [], [(0.5, 0.5)]
    rows, seg = 5, 4
    for j in range(1, rows + 1):
        t = j / rows
        for k in range(ribs * seg):
            i, f = k // seg, k % seg / seg
            p = Vector((0, 0, top)).lerp(rim(i).lerp(rim(i + 1), f), t)
            p.z += 0.11 * math.sin(math.pi * t) * (1 - 0.35 * math.sin(math.pi * f)) - 0.05 * math.sin(math.pi * f) * t
            verts.append(tuple(p))
            uv.append((k / (ribs * seg), t))
    n = ribs * seg
    for k in range(n):
        faces.append((0, 1 + k, 1 + (k + 1) % n))
        for j in range(rows - 1):
            a, b = 1 + j * n + k, 1 + j * n + (k + 1) % n
            faces.append((a, a + n, b + n, b))
    for k in range(n):
        x, y, z = verts[1 + (rows - 1) * n + k]
        verts.append((x * 1.01, y * 1.01, z - 0.15 - 0.025 * (k % 2)))
        uv.append((k / n, 1.15))
    for k in range(n):
        a, b = 1 + (rows - 1) * n + k, 1 + (rows - 1) * n + (k + 1) % n
        faces.append((a, a + n, b + n, b))
    me = bpy.data.meshes.new("shade")
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new(name="UVMap")
    for f in me.polygons:
        us = [uv[me.loops[i].vertex_index] for i in f.loop_indices]
        wrap = max(u for u, _ in us) - min(u for u, _ in us) > 0.5
        for i, (u, v) in zip(f.loop_indices, us):
            layer.data[i].uv = (u + 1 if wrap and u < 0.5 else u, v)
    kit.own(me, "shade", m.stripe)
    me.materials.append(m.cream)
    for f in me.polygons:
        x, y, _ = f.center
        f.material_index = int((math.atan2(y, x) % math.tau) / math.tau * ribs) % 2
    for k in range(ribs):
        rod(0.005, (0, 0, top - 0.03), rim(k), m.iron, 9)
        rod(0.004, (0, 0, top - 0.55), Vector((0, 0, top - 0.02)).lerp(rim(k), 0.52), m.iron, 9)


def canopy(m, kind):
    """A small roof on a cart: it stands on the deck."""
    for x in (-0.82, 0.82):
        for y, h in ((-0.44, 1.28), (0.44, 1.46)):
            box((0.034, 0.034, h), (x, y, h / 2), m.plank, 0.004)
    if kind == "cloth":
        for y, h in ((-0.44, 1.27), (0.44, 1.45)):
            box((1.72, 0.03, 0.03), (0, y, h), m.plank, 0.004)
        at = [((u, v), (x, y, z)) for v, y, z in ((0.17, -0.45, 1.3), (0.9, 0.45, 1.48)) for u, x in ((0.06, -0.85), (0.5, 0), (0.94, 0.85))]
        hang(2.0, 1.25, at, 28, 18, 0.045, mat=m.stripe, bars=m.cream)
    else:
        slab([(-0.98, -0.66), (0.98, -0.66), (0.98, 0.56), (-0.98, 0.56)], [], 0.012, m.tin, (0, 0, 1.39), (11, 0, 0))
        for i in range(28):
            rod(0.011, (-0.96 + i * 0.071, -0.645, 1.272), (-0.96 + i * 0.071, 0.548, 1.504), m.tin, 9)
        box((1.96, 0.02, 0.15), (0, -0.65, 1.21), m.enamel, 0.003)


# ---------------------------------------------------------------- furniture

def bench(m):
    for i, y in enumerate((-0.1, 0.1)):
        box((1.12, 0.18, 0.032), (0.01 * i, y, 0.432), m.plank, 0.006, (0, 0, 0.6 * i))
    for s in (-1, 1):
        for y in (-0.13, 0.13):
            box((0.045, 0.045, 0.42), (s * 0.44, y, 0.21), m.table, 0.005, (0, s * 4, 0))
        box((0.04, 0.26, 0.04), (s * 0.45, 0, 0.16), m.table, 0.005)
    box((0.88, 0.03, 0.045), (0, 0, 0.16), m.table, 0.005)


def crate(m):
    """A fruit crate of thin rough slats, 0.5 x 0.32 m and 0.3 high."""
    r = random.Random(12)
    for i in range(3):
        for s in (-1, 1):
            z = 0.06 + i * 0.095
            box((0.5, 0.011, 0.076), (r.uniform(-0.004, 0.004), s * 0.155, z), m.table, 0.002, (0, r.uniform(-1, 1), 0))
            box((0.011, 0.3, 0.076), (s * 0.245, 0, z), m.table, 0.002)
    for i in range(4):
        box((0.48, 0.07, 0.01), (0, -0.115 + i * 0.077, 0.016), m.table, 0.002)
    for x in (-0.225, 0.225):
        for y in (-0.135, 0.135):
            box((0.03, 0.03, 0.29), (x, y, 0.15), m.plank, 0.003)


def stool(m):
    lathe([(0, 0.44), (0.12, 0.44), (0.142, 0.43), (0.148, 0.41), (0.142, 0.39), (0.135, 0.415), (0, 0.42)], m.plastic, steps=60)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        rod(0.016, (math.cos(a) * 0.12, math.sin(a) * 0.12, 0.42), (math.cos(a) * 0.17, math.sin(a) * 0.17, 0.0), m.plastic, 24)
    lathe([(0.148, 0.14), (0.155, 0.12), (0.148, 0.1)], m.plastic, steps=50)


def counter(m, kind):
    """A tea table 1.5 m wide whose top lies at 0.845."""
    if kind == "wood":
        for i in range(4):
            box((1.5, 0.15, 0.028), (0.006 * (i % 2), -0.33 + i * 0.156, 0.831), m.table, 0.005)
        for x in (-0.68, 0.68):
            for y in (-0.32, 0.14):
                box((0.055, 0.055, 0.82), (x, y, 0.41), m.plank, 0.006)
            box((0.05, 0.42, 0.05), (x, -0.09, 0.3), m.plank, 0.005)
        box((1.4, 0.4, 0.022), (0, -0.09, 0.32), m.plank, 0.005)
        box((1.46, 0.02, 0.16), (0, -0.36, 0.73), m.painted, 0.005)
        return
    box((1.5, 0.62, 0.78), (0, -0.09, 0.39), m.brick, 0.012)
    box((1.53, 0.02, 0.5), (0, -0.408, 0.27), m.plaster, 0.006)
    box((1.6, 0.72, 0.06), (0, -0.09, 0.815), m.plaster, 0.014)
    box((0.34, 0.03, 0.22), (-0.35, -0.412, 0.14), m.black, 0.01)


def gumti(m, kind):
    """The little shop of a paan seller: a cabin on legs, open in front, with its counter at 0.75."""
    for x in (-0.56, 0.56):
        for y in (-0.36, 0.36):
            if kind == "a":
                box((0.07, 0.07, 0.68), (x, y, 0.34), m.plank, 0.006)
            else:
                for k in range(4):
                    box((0.23, 0.12, 0.075), (x + 0.01 * (k % 2), y, 0.04 + k * 0.078), m.brick, 0.006, (0, 0, 90 * (k % 2)))
                box((0.05, 0.05, 0.4), (x, y, 0.5), m.rust, 0.004)
    for i in range(6):
        box((1.3, 0.15, 0.03), (0, -0.4 + i * 0.16, 0.725), m.table, 0.004)
    front = m.painted if kind == "a" else m.enamel
    if kind == "a":
        for s in (-1, 1):
            for i in range(6):
                box((0.022, 0.146, 1.32), (s * 0.635, -0.385 + i * 0.152, 1.39), front, 0.004)
        for i in range(8):
            box((0.158, 0.022, 1.32), (-0.56 + i * 0.16, 0.46, 1.39), front, 0.004)
    else:
        for s in (-1, 1):
            box((0.012, 0.92, 1.32), (s * 0.64, 0, 1.39), front, 0.003)
            for y in (-0.45, 0.45):
                box((0.035, 0.035, 1.36), (s * 0.63, y, 1.4), m.rust, 0.003)
        box((1.28, 0.012, 1.32), (0, 0.46, 1.39), front, 0.003)
    box((1.3, 0.025, 0.36), (0, -0.465, 0.54), front, 0.004)
    for z in (1.12, 1.44, 1.76):
        box((1.24, 0.2, 0.018), (0, 0.34, z), m.table, 0.003)
    if kind == "a":
        slab([(-0.78, -0.75), (0.78, -0.75), (0.78, 0.6), (-0.78, 0.6)], [], 0.012, m.tin, (0, 0, 2.1), (6, 0, 0))
        for i in range(23):
            x = -0.76 + i * 0.069
            rod(0.011, (x, -0.74, 2.03), (x, 0.59, 2.17), m.tin, 9)
        box((1.3, 0.03, 0.2), (0, -0.47, 1.95), m.plank, 0.004)
        tile(card(0.98, 0.18, (0, -0.492, 1.95), m.trades), 1, 2, 2, 3)
    else:
        slab([(-0.74, -0.55), (0.74, -0.55), (0.74, 0.58), (-0.74, 0.58)], [], 0.02, m.enamel, (0, 0, 2.08), (4, 0, 0))
        # The shutter is propped open and shades the counter.
        slab([(-0.64, 0), (0.64, 0), (0.64, -0.62), (-0.64, -0.62)], [], 0.014, m.enamel, (0, -0.5, 2.03), (12, 0, 0))
        tile(card(0.9, 0.2, (0, -1.139, 1.91), m.trades, (0, 0, 0)), 1, 2, 2, 3)
        box((0.94, 0.012, 0.23), (0, -1.13, 1.91), m.rust, 0.002)
        for x in (-0.6, 0.6):
            rod(0.007, (x, -0.47, 1.45), (x, -1.04, 1.9), m.iron, 10)


def showcase(m):
    """The glass box in which the golgappas wait, 0.68 m wide and 0.72 high."""
    for x in (-0.34, 0.34):
        for y in (-0.3, 0.3):
            box((0.018, 0.018, 0.72), (x, y, 0.36), m.bright, 0.002)
    for z in (0.01, 0.42, 0.71):
        for s in (-1, 1):
            box((0.7, 0.018, 0.018), (0, s * 0.3, z), m.bright, 0.002)
            box((0.018, 0.6, 0.018), (s * 0.34, 0, z), m.bright, 0.002)
    box((0.7, 0.62, 0.012), (0, 0, 0.722), m.steel, 0.002)
    box((0.68, 0.6, 0.008), (0, 0, 0.01), m.steel, 0.001)
    card(0.67, 0.7, (0, -0.302, 0.36), m.glass)
    for s in (-1, 1):
        card(0.6, 0.7, (s * 0.342, 0, 0.36), m.glass, (0, 0, 90 * s))


# ---------------------------------------------------------------- pots, tools and fire

def basket(m, r=0.28, h=0.13):
    prof = [(0, 0.004), (r * 0.62, 0.004), (r * 0.8, h * 0.3), (r * 0.94, h * 0.75), (r, h)]
    lathe(prof + [(r * 0.97, h * 0.98), (r * 0.9, h * 0.72), (r * 0.75, h * 0.3), (r * 0.6, 0.014), (0, 0.014)], m.wicker, steps=70, wobble=lambda a, z: 0.02 * math.sin(a * 3 + 1))
    lathe([(r * 0.97, h - 0.012), (r * 1.03, h - 0.008), (r * 1.04, h + 0.004), (r, h + 0.012), (r * 0.96, h + 0.004), (r * 0.97, h - 0.012)], m.rope, steps=70)


def sack(m, r=0.23, h=0.46, full=True):
    """Jute, standing and rolled down at the mouth, or tied up."""
    lump = lambda a, z: 0.07 * math.sin(a * 3 + z * 9) + 0.05 * math.sin(a * 5 - z * 14) + 0.03 * math.sin(a * 9 + z * 31)
    if full:
        lathe([(0, 0.004), (r * 0.86, 0.01), (r * 1.04, h * 0.14), (r * 1.08, h * 0.42), (r * 0.98, h * 0.74), (r * 0.62, h * 0.94), (r * 0.2, h * 1.02), (r * 0.17, h * 1.06), (r * 0.36, h * 1.2), (r * 0.3, h * 1.22), (0, h * 1.07)], m.jute, steps=52, wobble=lump)
        lathe([(r * 0.2, h * 1.02), (r * 0.25, h * 1.04), (r * 0.2, h * 1.06)], m.rope, steps=30)
    else:
        lathe([(0, 0.004), (r * 0.86, 0.01), (r * 1.05, h * 0.16), (r * 1.06, h * 0.5), (r * 0.98, h * 0.84), (r * 1.1, h * 0.86), (r * 1.13, h * 0.94), (r * 1.04, h), (r * 0.94, h * 0.97), (r * 0.9, h * 0.8), (0, h * 0.78)], m.jute, steps=56, wobble=lump)


def sheet(m, mat, w, d, seed):
    """A sheet spread on the ground, with creases and a turned corner."""
    def shape(u, v):
        x, y = u * 7, v * 6
        z = 0.012 + 0.011 * max(0, math.sin(x * 1.7 + math.sin(y + seed) * 1.6)) ** 3 + 0.01 * max(0, math.sin(y * 1.9 - x * 0.7 + seed)) ** 4
        curl = max(0, u + v - 1.82) * 0.9
        return (0.025 * math.sin(y * 1.3 + seed) - curl * 0.5, 0.025 * math.sin(x + seed) - curl * 0.5, z + curl * 0.5)
    r = 14
    verts, faces = [], []
    for j in range(r + 1):
        for i in range(r + 1):
            x, y, z = shape(i / r, j / r)
            verts.append(((i / r - 0.5) * w + x, (j / r - 0.5) * d + y, z))
    for j in range(r):
        for i in range(r):
            p = j * (r + 1) + i
            faces.append((p, p + 1, p + r + 2, p + r + 1))
    me = bpy.data.meshes.new("sheet")
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new(name="UVMap")
    for l in me.loops:
        layer.data[l.index].uv = (l.vertex_index % (r + 1) / r, l.vertex_index // (r + 1) / r)
    kit.own(me, "sheet", mat)


def pan_of(m, r, mat):
    return lathe([(0, 0), (r * 0.6, 0.004), (r * 0.9, 0.018), (r, 0.034), (r * 0.98, 0.036), (r * 0.86, 0.022), (r * 0.56, 0.01), (0, 0.007)], mat, steps=50)


def balance(m):
    """Beam scales as they hang from a hand or a hook: the ring is at 0.62."""
    lathe([(0.016, -0.004), (0.022, 0), (0.016, 0.004)], m.iron, (0, 0, 0.62), (90, 0, 0), 28)
    rod(0.005, (0, 0, 0.5), (0, 0, 0.6), m.iron, 12)
    tube([(-0.23, 0, 0.497), (-0.1, 0, 0.51), (0, 0, 0.515), (0.1, 0, 0.51), (0.23, 0, 0.497)], 0, m.iron, flat=(0.009, 0.004))
    for s in (-1, 1):
        place(pan_of(m, 0.125, m.brass), (s * 0.23, 0, 0.06 if s < 0 else 0.075))
        for k in range(3):
            a = k * math.tau / 3 + 0.5
            c = rod(0.0022, (s * 0.23, 0, 0.495), (s * 0.23 + math.cos(a) * 0.12, math.sin(a) * 0.12, 0.09 if s < 0 else 0.105), m.iron, 6)
            c.name = "chain"


def weights(m):
    for i, (r, x, y) in enumerate(((0.052, 0, 0), (0.042, 0.11, 0.02), (0.033, 0.19, -0.03), (0.024, 0.06, -0.09), (0.018, 0.12, -0.08))):
        lathe([(0, 0), (r, 0), (r, r * 0.8), (r * 0.8, r * 0.95), (r * 0.3, r * 0.95), (r * 0.25, r * 1.2), (r * 0.36, r * 1.35), (0, r * 1.4)], m.iron, (x, y, 0), (0, 0, i * 20), 18)


def digital(m):
    box((0.3, 0.28, 0.07), (0, 0, 0.045), m.enamel, 0.012)
    box((0.28, 0.24, 0.008), (0, 0.01, 0.092), m.bright, 0.003)
    box((0.13, 0.005, 0.034), (-0.05, -0.142, 0.05), m.black, 0.002)
    for i in range(4):
        box((0.018, 0.006, 0.014), (0.05 + i * 0.024, -0.142, 0.05), m.steel, 0.002)


def stove(m):
    """An iron gas ring on legs, its burner 0.14 above the table."""
    box((0.42, 0.34, 0.03), (0, 0, 0.09), m.iron, 0.004)
    for x in (-0.18, 0.18):
        for y in (-0.14, 0.14):
            rod(0.009, (x, y, 0), (x, y, 0.09), m.iron, 12)
    lathe([(0, 0.105), (0.05, 0.105), (0.062, 0.125), (0.05, 0.138), (0, 0.138)], m.rust, steps=44)
    for k in range(4):
        a = k * math.pi / 2 + 0.78
        tube([(math.cos(a) * 0.15, math.sin(a) * 0.15, 0.1), (math.cos(a) * 0.14, math.sin(a) * 0.14, 0.158), (math.cos(a) * 0.07, math.sin(a) * 0.07, 0.158)], 0.006, m.iron, smooth=False)
    lathe([(0, 0), (0.02, 0), (0.024, 0.02), (0, 0.024)], m.black, (-0.1, -0.17, 0.09), (90, 0, 0), 20)


def cylinder(m):
    lathe([(0, 0.05), (0.1, 0.05), (0.145, 0.085), (0.158, 0.13), (0.158, 0.23), (0.162, 0.235), (0.162, 0.25), (0.158, 0.255), (0.158, 0.36), (0.14, 0.42), (0.09, 0.455), (0.03, 0.465), (0.022, 0.5), (0, 0.5)], m.gas, steps=70)
    lathe([(0.12, 0), (0.125, 0), (0.125, 0.075), (0.12, 0.075)], m.gas, steps=60)
    lathe([(0.1, 0.55), (0.106, 0.556), (0.112, 0.55), (0.106, 0.544), (0.1, 0.55)], m.gas, steps=50)
    for k in range(3):
        a = k * math.tau / 3
        box((0.03, 0.008, 0.12), (math.cos(a) * 0.106, math.sin(a) * 0.106, 0.49), m.gas, 0.002, (0, 0, math.degrees(a) + 90))
    lathe([(0, 0), (0.026, 0), (0.026, 0.035), (0.014, 0.045), (0, 0.045)], m.black, (0, 0, 0.5), steps=22)
    tube([(0, -0.02, 0.52), (0.05, -0.16, 0.56), (0.2, -0.2, 0.4), (0.3, -0.12, 0.12), (0.42, -0.05, 0.02)], 0.007, m.gas)


def chulha(m):
    """A clay stove for coals, 0.24 high, with a mouth in front."""
    lathe([(0, 0), (0.19, 0), (0.2, 0.05), (0.18, 0.2), (0.17, 0.24), (0.14, 0.24), (0.13, 0.17), (0, 0.16)], m.burnt, steps=60, wobble=lambda a, z: 0.025 * math.sin(a * 4 + z * 20))
    box((0.15, 0.05, 0.1), (0, -0.175, 0.08), m.black, 0.02)
    for k in range(3):
        a = k * math.tau / 3 + 0.5
        lathe([(0, 0), (0.028, 0), (0.024, 0.035), (0, 0.04)], m.burnt, (math.cos(a) * 0.155, math.sin(a) * 0.155, 0.235), steps=20)


def kettle(m):
    lathe([(0, 0), (0.1, 0.002), (0.125, 0.03), (0.13, 0.07), (0.115, 0.115), (0.075, 0.15), (0.066, 0.155), (0.07, 0.162), (0, 0.166)], m.kettle, steps=70, wobble=lambda a, z: 0.012 * math.sin(a * 3 + z * 30))
    lathe([(0, 0.162), (0.05, 0.166), (0.03, 0.182), (0.01, 0.186), (0.012, 0.2), (0, 0.205)], m.kettle, steps=40)
    tube([(0.11, 0, 0.055), (0.17, 0, 0.085), (0.2, 0, 0.145), (0.225, 0, 0.165)], 0.014, m.kettle)
    tube([(-0.075, 0, 0.135), (-0.1, 0, 0.2), (-0.05, 0, 0.255), (0.05, 0, 0.255), (0.1, 0, 0.2), (0.075, 0, 0.135)], 0.006, m.iron)
    rod(0.011, (-0.045, 0, 0.256), (0.045, 0, 0.256), m.rope, 16)


def saucepan(m):
    """Tea with milk in a blackened pan, with its ladle."""
    lathe([(0, 0), (0.12, 0.002), (0.14, 0.02), (0.15, 0.13), (0.158, 0.134), (0.152, 0.14), (0.143, 0.13), (0.138, 0.1), (0, 0.1)], m.pan, steps=66)
    lathe([(0, 0.103), (0.139, 0.103)], m.milk, steps=40)
    tube([(-0.148, 0, 0.115), (-0.25, 0, 0.135), (-0.36, 0, 0.14)], 0, m.iron, flat=(0.012, 0.005))
    rod(0.005, (0.03, 0.03, 0.07), (0.13, 0.12, 0.3), m.bright, 12)


def kulhad(m):
    lathe([(0, 0), (0.021, 0), (0.024, 0.012), (0.031, 0.045), (0.037, 0.07), (0.039, 0.074), (0.036, 0.075), (0.029, 0.045), (0.02, 0.014), (0, 0.012)], m.clay, steps=38, wobble=lambda a, z: 0.02 * math.sin(a * 2 + z * 40))


def tumbler(m, full=True):
    if full:
        lathe([(0, 0.008), (0.024, 0.008), (0.028, 0.068), (0, 0.07)], m.milk, steps=30)
    lathe([(0, 0), (0.026, 0), (0.028, 0.03), (0.032, 0.09)], m.glass, steps=36)
    lathe([(0.0315, 0.089), (0.0325, 0.092), (0.031, 0.092)], m.bright, steps=36)


def jar(m, kind):
    """A glass jar with a plastic lid, 0.24 high, and what is sold from it."""
    if kind == "rusk":
        r = random.Random(3)
        for i in range(16):
            box((0.075, 0.045, 0.016), (r.uniform(-0.02, 0.02), r.uniform(-0.025, 0.025), 0.02 + i * 0.0105), m.biscuit, 0.005, (r.uniform(-14, 14), r.uniform(-14, 14), r.uniform(0, 180)))
    else:
        for i, (x, y, z) in enumerate(drop(44, 0.0165, 0.055, 7, 0.1)):
            lathe([(0, -0.012), (0.012, -0.009), (0.0165, 0), (0.012, 0.009), (0, 0.012)], m.sweet[i % 3], (x, y, z + 0.008), (i * 40, i * 70, 0), 18)
    lathe([(0, 0.002), (0.078, 0.002), (0.082, 0.02), (0.082, 0.17), (0.06, 0.2), (0.058, 0.212)], m.glass, steps=60)
    lathe([(0, 0.2), (0.062, 0.2), (0.066, 0.206), (0.066, 0.236), (0.06, 0.242), (0, 0.243)], m.plastic, steps=60)


def bucket(m):
    lathe([(0, 0.004), (0.105, 0.004), (0.11, 0.01), (0.145, 0.27), (0.156, 0.272), (0.156, 0.285), (0.14, 0.285), (0.105, 0.02), (0, 0.018)], m.plastic, steps=66)
    tube([(-0.15, 0, 0.275), (-0.13, -0.05, 0.18), (0, -0.155, 0.13), (0.13, -0.05, 0.18), (0.15, 0, 0.275)], 0.0035, m.steel)


def drum(m):
    lathe([(0, 0.01), (0.2, 0.01), (0.215, 0.03), (0.205, 0.05), (0.215, 0.2), (0.225, 0.21), (0.215, 0.22), (0.215, 0.36), (0.225, 0.37), (0.215, 0.38), (0.2, 0.52), (0.16, 0.56), (0.15, 0.6)], m.plastic, steps=72)
    lathe([(0, 0.6), (0.158, 0.6), (0.16, 0.63), (0.14, 0.645), (0, 0.645)], m.black, steps=60)


def matka(m, r=0.19, dress=True):
    lathe([(0, 0), (r * 0.5, 0.004), (r * 0.86, r * 0.42), (r, r * 0.95), (r * 0.9, r * 1.4), (r * 0.56, r * 1.72), (r * 0.5, r * 1.85), (r * 0.66, r * 2.02), (r * 0.6, r * 2.04), (r * 0.44, r * 1.86), (0, r * 1.8)], m.pot, steps=80)
    if dress:
        lathe([(r * 0.93, r * 1.28), (r * 0.985, r * 1.22), (r * 1.03, r * 0.9), (r * 1.015, r * 0.72), (r * 0.99, r * 0.72)], m.red, steps=76, wobble=lambda a, z: 0.02 * math.sin(a * 11 + z * 40))


def steelpot(m):
    """Spiced water with a long ladle."""
    lathe([(0, 0), (0.1, 0.002), (0.12, 0.02), (0.125, 0.17), (0.138, 0.18), (0.13, 0.184), (0.118, 0.172), (0.115, 0.14), (0, 0.14)], m.bright, steps=64)
    lathe([(0, 0.143), (0.116, 0.143)], m.mint, steps=40)
    tube([(-0.02, 0.02, 0.12), (0.06, 0.05, 0.24), (0.12, 0.08, 0.33), (0.14, 0.09, 0.32)], 0.004, m.bright)


def bowls(m, mat, count=9, r=0.075):
    for i in range(count):
        lathe([(0, 0.004), (r * 0.55, 0.004), (r, 0.03), (r * 0.98, 0.032), (r * 0.52, 0.01), (0, 0.01)], mat, (0.002 * math.sin(i * 2), 0.002 * math.cos(i * 3), i * 0.0085), (math.sin(i) * 2, 0, i * 50), 34, wobble=lambda a, z: 0.03 * math.sin(a * 6))


def plates(m):
    for i in range(7):
        lathe([(0, 0.002), (0.09, 0.002), (0.12, 0.014), (0.122, 0.012), (0.092, 0), (0, 0)], m.bright, (0.003 * math.sin(i * 2), 0, i * 0.0125), steps=46)


def sigri(m):
    """The iron trough in which litti are roasted, 0.86 x 0.5 m; the coals lie at 0.075."""
    for s in (-1, 1):
        box((0.86, 0.01, 0.13), (0, s * 0.25, 0.075), m.iron, 0.002, (s * 6, 0, 0))
        box((0.01, 0.5, 0.13), (s * 0.43, 0, 0.075), m.iron, 0.002)
        tube([(s * 0.435, -0.08, 0.11), (s * 0.49, -0.07, 0.13), (s * 0.49, 0.07, 0.13), (s * 0.435, 0.08, 0.11)], 0.007, m.iron)
    box((0.86, 0.5, 0.01), (0, 0, 0.02), m.iron, 0.002)
    for i in range(9):
        rod(0.004, (-0.42 + i * 0.105, -0.26, 0.137), (-0.42 + i * 0.105, 0.26, 0.137), m.iron, 9)


def paan(m):
    """Betel leaves under a wet red cloth, with the brass box beside them."""
    r = random.Random(8)
    for i in range(16):
        a = r.uniform(-0.5, 0.5)
        half = [(0.0, -0.075), (0.026, -0.052), (0.045, -0.015), (0.044, 0.02), (0.024, 0.045), (0.004, 0.036)]
        ring = half + [(-x, y) for x, y in reversed(half[1:])]
        verts = [(x * 1.2, y * 1.2, 0.006 * math.sin(x * 60) + abs(x) * 0.1) for x, y in ring] + [(0, 0, 0)]
        me = bpy.data.meshes.new("leaf")
        me.from_pydata(verts, [], [(len(ring), k, (k + 1) % len(ring)) for k in range(len(ring))])
        place(kit.own(me, "leaf", m.leaf), (r.uniform(-0.09, 0.09), r.uniform(-0.04, 0.04), 0.012 + i * 0.0028), (r.uniform(-5, 5), r.uniform(-5, 5), math.degrees(a) + (180 if i % 3 == 0 else 0)))
    sheet(m, m.red, 0.42, 0.26, 2)
    lathe([(0, 0), (0.045, 0), (0.05, 0.05), (0.044, 0.052), (0.04, 0.04), (0, 0.038)], m.brass, (0.29, 0.02, 0), steps=40)
    lathe([(0, 0), (0.036, 0), (0.042, 0.045), (0.036, 0.047), (0.033, 0.036), (0, 0.034)], m.brass, (0.29, -0.1, 0), steps=40)
    rod(0.004, (0.29, 0.02, 0.03), (0.36, 0.04, 0.12), m.brass, 10)


def sachets(m, first, wide=0.085, count=9):
    """A strip of small packets that hangs from a hook at the origin."""
    for i in range(count):
        c = (first + i // 3) % 8
        sway = 0.006 * math.sin(i * 1.3 + first)
        q = card(wide, wide * 1.18, (sway, 0.006 * math.cos(i * 2 + first), -0.04 - (i + 0.5) * wide * 1.2), m.packs, (5 * math.sin(i * 2.4 + first), 6 * math.cos(i * 1.7 + first), 9 * math.sin(i + first)), 3, lambda u, v: (0, -0.012 * math.sin(math.pi * u) * math.sin(math.pi * v), 0))
        tile(q, c % 4, 1 - c // 4, 4, 2)
    rod(0.0015, (0, 0, -0.05), (0, 0, 0), m.rope, 6)


def packet(m, i):
    q = card(0.15, 0.2, (0, -0.02, 0.1), m.packs, (-6, 0, 0), 4, lambda u, v: (0, -0.026 * math.sin(math.pi * u) ** 0.6 * math.sin(math.pi * v) ** 0.6, 0))
    tile(q, i % 4, 1 - i // 4, 4, 2)
    q = card(0.15, 0.2, (0, -0.018, 0.1), m.packs, (6, 0, 180), 4, lambda u, v: (0, -0.026 * math.sin(math.pi * u) ** 0.6 * math.sin(math.pi * v) ** 0.6, 0))
    tile(q, i % 4, 1 - i // 4, 4, 2)


def cones(m):
    """Newspaper rolled for peanuts, one in the other."""
    for i in range(7):
        lathe([(0.003, 0), (0.042, 0.15), (0.041, 0.15), (0, 0.01)], m.news, (0, 0, i * 0.026), (2 * math.sin(i * 2), 2 * math.cos(i * 3), i * 40), 30)


def papers(m):
    for i in range(6):
        box((0.3, 0.22, 0.012), (0.004 * math.sin(i * 2), 0.004 * math.cos(i * 3), 0.007 + i * 0.0125), m.news, 0.003, (0, 0, 4 * math.sin(i * 1.9)))


def cashbox(m):
    box((0.28, 0.2, 0.11), (0, 0, 0.055), m.enamel, 0.008)
    box((0.29, 0.21, 0.02), (0, 0, 0.116), m.enamel, 0.006)
    tube([(-0.05, 0, 0.126), (-0.04, 0, 0.15), (0.04, 0, 0.15), (0.05, 0, 0.126)], 0.004, m.steel)
    box((0.03, 0.01, 0.04), (0, -0.108, 0.1), m.brass, 0.003)


def balloon(m):
    lathe([(0, -0.165), (0.012, -0.168), (0.007, -0.152), (0.045, -0.12), (0.095, -0.055), (0.125, 0.03), (0.118, 0.095), (0.075, 0.143), (0, 0.16)], m.balloon, steps=64)


def pinwheel(m):
    for k in range(4):
        a = k * math.pi / 2
        me = bpy.data.meshes.new("vane")
        p = [(0, 0, 0), (0.085, 0.0, 0.004), (0.085, 0.045, 0.012), (0.045, 0.06, 0.03), (0.008, 0.012, 0.03)]
        me.from_pydata(p, [], [(0, 1, 2), (0, 2, 3), (0, 3, 4)])
        place(kit.own(me, "vane", m.foil[k % 2], smooth=False), (0, -0.02, 0), (90, math.degrees(a), 0))
    rod(0.004, (0, 0, 0), (0, 0.0, -0.36), m.bamboo, 10)
    lathe([(0, 0), (0.008, 0), (0, 0.008)], m.brass, (0, -0.052, 0), (90, 0, 0), 16)


def tawa(m, food=True):
    """The griddle of the dosa cart, with one dosa on it."""
    lathe([(0, 0.012), (0.3, 0.012), (0.36, 0.02), (0.38, 0.03), (0.382, 0.024), (0.36, 0.006), (0, 0)], m.iron, steps=90)
    if food:
        lathe([(0, 0.02), (0.2, 0.02), (0.245, 0.022), (0.25, 0.016)], m.dosa, (0.02, -0.02, 0), steps=70, wobble=lambda a, z: 0.03 * math.sin(a * 5))
        tube([(-0.16, 0.12, 0.035), (0.0, 0.16, 0.05), (0.17, 0.13, 0.035)], 0.032, m.dosa)


def steelcart(m):
    """The dosa cart of the platform: sheet steel, top at 1.03, 1.9 m wide."""
    box((1.9, 0.9, 0.74), (0, 0, 0.62), m.steel, 0.012)
    box((2.0, 1.0, 0.035), (0, 0, 1.012), m.bright, 0.008)
    for x in (-0.48, 0.48):
        box((0.86, 0.012, 0.56), (x, 0.455, 0.6), m.bright, 0.006)
        rod(0.008, (x - 0.06, 0.475, 0.78), (x + 0.06, 0.475, 0.78), m.steel, 12)
    box((1.8, 0.012, 0.36), (0, -0.456, 0.62), m.enamel, 0.004)
    for x in (-0.75, 0.75):
        for y in (-0.38, 0.38):
            lathe([(0, -0.02), (0.05, -0.02), (0.095, -0.03), (0.12, -0.02), (0.12, 0.02), (0.095, 0.03), (0.05, 0.02), (0, 0.02)], m.rubber, (x, y, 0.12), (90, 0, 0), 50)
            box((0.05, 0.07, 0.12), (x, y, 0.2), m.iron, 0.004)
    for s in (-1, 1):
        tube([(s * 0.95, -0.3, 0.86), (s * 1.06, -0.28, 0.9), (s * 1.06, 0.28, 0.9), (s * 0.95, 0.3, 0.86)], 0.013, m.bright)


def shopfront(m):
    """The wooden tea counter of the platform with its shelves behind and a tin roof, 2.3 m wide, top at 0.965."""
    for i in range(15):
        box((0.148, 0.022, 0.86), (-1.07 + i * 0.153, -0.37, 0.47), m.painted, 0.004)
    for i in range(5):
        box((2.4, 0.165, 0.028), (0, -0.34 + i * 0.17, 0.951), m.table, 0.005)
    for s in (-1, 1):
        box((0.022, 0.75, 0.9), (s * 1.14, 0, 0.47), m.plank, 0.004)
        for y, h in ((-0.36, 2.3), (1.18, 2.52)):
            box((0.075, 0.075, h), (s * 1.12, y, h / 2), m.plank, 0.006)
    for i in range(16):
        box((0.144, 0.02, 1.5), (-1.12 + i * 0.149, 1.2, 1.65), m.plank, 0.004)
    for z in (1.15, 1.53, 1.91):
        box((2.1, 0.24, 0.022), (0, 1.07, z), m.table, 0.004)
    slab([(-1.36, -1.05), (1.36, -1.05), (1.36, 1.08), (-1.36, 1.08)], [], 0.012, m.tin, (0, 0.36, 2.45), (7, 0, 0))
    for i in range(38):
        x = -1.33 + i * 0.072
        rod(0.012, (x, -0.68, 2.325), (x, 1.43, 2.584), m.tin, 9)


# ---------------------------------------------------------------- what grows

def produce(lib, m):
    s = m.s = {
        "potato": skin("potato", two("#b3915e", "#92703f", spots="#5a4227", much=0.75), 0.8, 0.5), "tomato": skin("tomato", two("#c02a18", "#cf4a1f", 0.45, 0.8), 0.18, 0.05),
        "curd": skin("curd", two("#f1e8cf", "#e0d2a6", spots="#b9a878", much=0.5), 0.85, 0.9, 1.6), "wrap": skin("wrap", two("#7d9a4f", "#a9bf78", spots="#dfe6bb", much=0.4), 0.55),
        "aubergine": skin("aubergine", two("#2b0f2e", "#431a40", 0.4, 0.8), 0.14, 0.04), "pod": skin("pod", two("#5f8f2e", "#7fae45", spots="#a9c96a", much=0.4), 0.4),
        "radish": skin("radish", height("#efe9da", "#d9dcb0", 0.0, 0.3, "#c9b896"), 0.4, 0.2), "spinach": skin("spinach", two("#23501c", "#37702a", spots="#5d9440", much=0.35), 0.5, 0.4),
        "chilli": skin("chilli", two("#3f7f1f", "#5f9f2f"), 0.2, 0.05), "gourd": skin("gourd", two("#a9c27a", "#86a85a", spots="#d3e0ac", much=0.5), 0.35, 0.1),
        "orange": skin("orange", two("#e0791a", "#d3641a", spots="#f0a040", much=0.5), 0.45, 0.6, 2.4), "guava": skin("guava", two("#b9bf5a", "#8fa83f", spots="#6a6a2f", much=0.4), 0.5, 0.35),
        "papaya": skin("papaya", height("#d98a22", "#5f7f2e", 0.02, 0.24, "#7a5a1f"), 0.4, 0.15), "peanut": skin("peanut", two("#c39a5e", "#a37a42", spots="#7a5529", much=0.7), 0.85, 0.9, 2.0),
        "carrot": skin("carrot", two("#c8431c", "#d9622a", spots="#8f2f14", much=0.4), 0.5, 0.3),
    }
    ribs = lambda k, much: lambda a, z: much * math.sin(a * k)
    for i, (rx, ry) in enumerate(((1, 0.8), (0.82, 0.9), (0.95, 0.72))):
        lib.item(f"potato{i}", lambda i=i, rx=rx, ry=ry: [setattr(o, "scale", (rx, ry, 1)) for o in [lathe([(0, -0.046), (0.022, -0.04), (0.036, -0.02), (0.039, 0.004), (0.031, 0.03), (0.016, 0.044), (0, 0.048)], s["potato"], steps=30, wobble=lambda a, z: 0.09 * math.sin(a * 2 + i * 2 + z * 40) + 0.05 * math.sin(a * 3 - z * 60 + i))]], 2.2, 0.16)

    def tomato(i):
        lathe([(0, -0.03), (0.016, -0.031), (0.032, -0.02), (0.038, 0), (0.033, 0.02), (0.018, 0.029), (0.006, 0.026), (0, 0.022)], s["tomato"], steps=36, wobble=ribs(5, 0.02))
        for k in range(5):
            a = k * math.tau / 5
            tube([(0, 0, 0.026), (math.cos(a) * 0.014, math.sin(a) * 0.014, 0.0315), (math.cos(a) * 0.026, math.sin(a) * 0.026, 0.028)], 0, m.leaf, flat=(0.003, 0.0006))
    lib.item("tomato", lambda: tomato(0), 2.4, 0.12, 0.5)
    lib.item("onion", lambda: fetch("yellow_onion", 0.066, tint=(0.85, 0.3, 0.38, 1), faces=140), 2.4, 0.14)

    def cauliflower():
        rnd = random.Random(2)
        for i in range(34):
            z = 1 - (i + 0.5) / 34 * 0.95
            a, q = i * 2.4, math.sqrt(1 - z * z)
            b = 0.03 + rnd.random() * 0.01
            lathe([(0, -b * 0.8), (b * 0.9, -b * 0.3), (b, b * 0.2), (b * 0.55, b * 0.75), (0, b * 0.9)], s["curd"], (math.cos(a) * q * 0.068, math.sin(a) * q * 0.068, 0.05 + z * 0.045), (rnd.uniform(-30, 30), rnd.uniform(-30, 30), 0), 20, wobble=lambda t, h: 0.12 * math.sin(t * 5 + i))
        for i in range(9):
            a = i * math.tau / 9 + 0.2
            c, d = math.cos(a), math.sin(a)
            card(0.1, 0.16, (c * 0.07, d * 0.07, 0.06), s["wrap"], (-14 if i % 2 else -24, 0, math.degrees(a) + 90), 4, lambda u, v: ((0.5 - u) * 0.07 * v * v, 0.035 * (2 * u - 1) ** 2 + 0.02 * math.sin(v * 3), 0))
        lathe([(0, 0), (0.02, 0), (0.028, 0.03), (0, 0.04)], m.stem, steps=24)
    lib.item("cauliflower", cauliflower, 1.5, 0.08, 0.62)

    def greens():
        """A bundle of spinach lying on its side, tied near the roots."""
        rnd = random.Random(6)
        for i in range(15):
            a, t = rnd.random() * math.tau, rnd.random()
            foot = Vector((math.cos(a) * 0.018 * t, -0.13, 0.035 + math.sin(a) * 0.02 * t))
            tip = Vector((math.cos(a) * (0.05 + 0.07 * t), 0.02 + rnd.random() * 0.1, 0.045 + (math.sin(a) + 0.35) * (0.03 + 0.045 * t)))
            tube([foot, foot.lerp(tip, 0.5) + Vector((0, 0, 0.006)), tip], 0.0028, m.stem)
            w, l = rnd.uniform(0.038, 0.055), rnd.uniform(0.08, 0.11)
            q = card(w * 2, l, tip + Vector((0, l * 0.3, 0)), s["spinach"], (0, 0, 0), 3, lambda u, v: ((0.5 - u) * w * 2 * (1 - math.sin(math.pi * min(1, v * 0.85 + 0.15)) ** 0.7), 0.014 * math.cos(u * 6), 0))
            q.rotation_euler = (math.radians(rnd.uniform(-105, -60)), math.radians(rnd.uniform(-35, 35)), math.radians(rnd.uniform(-25, 25)) - math.atan2(tip.x, 0.2))
        lathe([(0.03, -0.004), (0.034, 0), (0.03, 0.004)], m.rope, (0, -0.075, 0.037), (90, 0, 0), 24)
    lib.item("greens", greens, 1.5, 0.15, 0.6)

    def aubergine():
        lathe([(0, 0), (0.02, 0.003), (0.037, 0.03), (0.036, 0.07), (0.024, 0.12), (0.015, 0.15), (0, 0.155)], s["aubergine"], steps=36)
        lathe([(0.026, 0.128), (0.021, 0.146), (0.011, 0.156), (0.006, 0.17), (0.006, 0.19), (0, 0.19)], m.leaf, steps=24, wobble=ribs(5, 0.18))
    lib.item("aubergine", aubergine, 2.0, 0.12)
    lib.item("pod", lambda: tube([(-0.042, 0, 0.004), (-0.02, 0.004, 0.008), (0.015, 0.004, 0.008), (0.042, -0.002, 0.004)], 0, s["pod"], flat=(0.0085, 0.0045)), 3.2, 0.6, 0.55)
    lib.item("chilli", lambda: tube([(-0.035, 0, 0.004), (0, 0.006, 0.006), (0.035, 0.002, 0.003), (0.05, -0.006, 0.003)], 0.0045, s["chilli"]), 4.0, 0.5, 0.5)

    def radish():
        """Four white radishes tied by their leaves, lying along y."""
        rnd = random.Random(3)
        for i in range(4):
            x = -0.045 + i * 0.03
            q = lathe([(0, 0), (0.006, 0.05), (0.015, 0.13), (0.019, 0.22), (0.016, 0.26), (0, 0.27)], s["radish"], steps=28)
            place(q, (x, 0.0, 0.02 + 0.016 * (i % 2)), (-90, 0, -4 + i * 2.6))
            for k in range(5):
                a = rnd.uniform(-0.5, 0.5)
                foot = Vector((x + i * 0.004, 0.26, 0.022 + 0.016 * (i % 2)))
                tip = foot + Vector((math.sin(a) * 0.14, 0.13 + rnd.random() * 0.06, 0.02 + rnd.random() * 0.05))
                rod(0.0035, foot, foot.lerp(tip, 0.6), m.stem, 12)
                q = card(0.05, 0.15, foot.lerp(tip, 0.72), s["spinach"], (0, 0, 0), 3, lambda u, v: ((0.5 - u) * 0.05 * (1 - math.sin(math.pi * min(1, v * 0.8 + 0.2)) ** 0.6), 0.012 * math.cos(u * 6), 0))
                q.rotation_euler = (math.radians(-78 - 12 * rnd.random()), math.radians(rnd.uniform(-25, 25)), -a)
    lib.item("radish", radish, 1.5, 0.1)
    lib.item("gourd", lambda: place(lathe([(0, 0), (0.03, 0.004), (0.046, 0.04), (0.046, 0.12), (0.036, 0.24), (0.026, 0.33), (0.012, 0.36), (0.005, 0.37), (0.005, 0.4), (0, 0.4)], s["gourd"], steps=38), (0, -0.2, 0.046), (-90, 0, 0)), 1.4, 0.1)
    lib.item("carrot", lambda: place(lathe([(0, 0), (0.005, 0.02), (0.014, 0.1), (0.018, 0.17), (0.012, 0.185), (0, 0.186)], s["carrot"], steps=24), (0, -0.09, 0.017), (-90, 0, 0)), 1.8, 0.15)
    lib.item("ginger", lambda: fetch("food_ginger_01", 0.085, tint=(1.0, 0.8, 0.52, 1), faces=160, axis="x"), 2.0, 0.1)
    lib.item("apple", lambda: fetch("food_apple_01", 0.072, faces=220), 2.6, 0.1)
    lib.item("pomegranate", lambda: fetch("food_pomegranate_01", 0.09, faces=220), 2.2, 0.1)
    lib.item("bananas", lambda: fetch("bananas", 0.2, faces=900), 2.0, 0.1)

    def orange():
        lathe([(0, -0.031), (0.014, -0.0305), (0.029, -0.02), (0.036, 0), (0.03, 0.02), (0.014, 0.03), (0.004, 0.0285), (0, 0.027)], s["orange"], steps=36)
        lathe([(0, 0.026), (0.005, 0.0285), (0, 0.032)], m.leaf, steps=18)
    lib.item("orange", orange, 2.4, 0.1)
    lib.item("guava", lambda: lathe([(0, -0.034), (0.008, -0.032), (0.024, -0.026), (0.036, -0.004), (0.032, 0.018), (0.016, 0.034), (0.005, 0.038), (0, 0.044)], s["guava"], steps=34, wobble=lambda a, z: 0.03 * math.sin(a * 5 + z * 30)), 2.4, 0.1)
    lib.item("papaya", lambda: lathe([(0, 0), (0.02, 0.004), (0.062, 0.05), (0.078, 0.12), (0.066, 0.2), (0.034, 0.255), (0.012, 0.268), (0.008, 0.28), (0, 0.28)], s["papaya"], steps=44, wobble=ribs(5, 0.025)), 1.6, 0.1)
    lib.item("peanut", lambda: place(lathe([(0, -0.017), (0.007, -0.013), (0.0085, -0.006), (0.006, 0), (0.0085, 0.007), (0.006, 0.014), (0, 0.017)], s["peanut"], steps=18), turn=(90, 0, 0)), 2.6, 0.5)


def heaps(lib):
    """Piles: each is a small mountain on its own spot, about half a metre wide."""
    def heap(name, kinds, count, r, wide, seed, slope=0.85, flat=0.95, turn=rolled, tall=9.0, far=1.12, every=1):
        rnd = random.Random(seed)
        lib.pile(name, [(kinds[i % len(kinds)], Matrix.Translation(p) @ turn(rnd)) for i, p in enumerate(drop(count, r, wide, seed, slope, flat, tall))], far, every)
    level = lambda rnd: moved(turn=(rnd.uniform(-28, 28), rnd.uniform(-28, 28), rnd.uniform(0, 360)))
    heap("heap-potato", ["potato0", "potato1", "potato2"], 58, 0.036, 0.25, 1, 0.62, far=1.4, every=2)
    heap("heap-onion", ["onion"], 54, 0.034, 0.24, 2, 0.62, turn=lambda rnd: rolled(rnd) @ moved(z=-0.033), far=1.4, every=2)
    heap("heap-tomato", ["tomato"], 52, 0.036, 0.24, 3, 0.65, turn=level, far=1.4, every=2)
    heap("heap-pea", ["pod"], 230, 0.017, 0.24, 4, 0.4, 0.62, lambda rnd: moved(turn=(rnd.uniform(-90, 90), rnd.uniform(-22, 22), rnd.uniform(0, 360))), far=2.6, every=6)
    heap("heap-chilli", ["chilli"], 190, 0.013, 0.17, 5, 0.5, 0.62, lambda rnd: moved(turn=(0, rnd.uniform(-25, 25), rnd.uniform(0, 360))), far=2.6, every=6)
    heap("heap-ginger", ["ginger"], 24, 0.03, 0.2, 6, 0.6, 0.7, lambda rnd: moved(turn=(90 + rnd.uniform(-18, 18), rnd.uniform(-18, 18), rnd.uniform(0, 360))) @ moved(z=-0.04))
    heap("heap-apple", ["apple"], 30, 0.037, 0.16, 7, turn=lambda rnd: level(rnd) @ moved(z=-0.036), far=1.35, every=2)
    heap("heap-orange", ["orange"], 34, 0.036, 0.17, 8, turn=level)
    heap("heap-guava", ["guava"], 32, 0.036, 0.17, 9)
    heap("heap-pomegranate", ["pomegranate"], 20, 0.043, 0.16, 10, turn=lambda rnd: level(rnd) @ moved(z=-0.043))
    heap("heap-peanut", ["peanut"], 330, 0.0135, 0.23, 11, 0.55, 0.8, far=2.7, every=6)
    heap("heap-puri", ["puri"], 64, 0.026, 0.27, 12, 0.05, 0.9, tall=0.17)
    heap("heap-litti", ["litti"], 22, 0.032, 0.13, 13, turn=level)
    heap("coals", ["coal"], 105, 0.026, 0.0, 14)
    rnd = random.Random(20)
    lib.piles["coals"] = ([("coal", moved(-0.38 + (i % 15) * 0.054 + rnd.uniform(-0.015, 0.015), -0.2 + i // 15 * 0.068 + rnd.uniform(-0.015, 0.015), 0.03 + rnd.uniform(0, 0.02)) @ rolled(rnd)) for i in range(105)], 1.3, 2)
    lib.pile("litti-grid", [("litti", moved(-0.34 + (i % 6) * 0.092 + rnd.uniform(-0.01, 0.01), -0.16 + i // 6 * 0.1 + rnd.uniform(-0.012, 0.012), 0.165, (rnd.uniform(-40, 40), rnd.uniform(-40, 40), rnd.uniform(0, 360)))) for i in range(22)])
    lib.pile("row-aubergine", [("aubergine", moved(-0.2 + (i % 7) * 0.066 + (i // 7 % 2) * 0.03, 0.12 - i // 7 * 0.075 * (i // 7 < 2) - 0.03 * (i // 7), 0.036 + 0.058 * (i // 7), (78 + rnd.uniform(-6, 6), 0, rnd.uniform(-9, 9)))) for i in range(17)], 1.1)
    lib.pile("row-cauliflower", [("cauliflower", moved(-0.19 + (i % 3) * 0.2, -0.11 + i // 3 * 0.2, 0, (rnd.uniform(-10, 10), rnd.uniform(-10, 10), rnd.uniform(0, 360)), rnd.uniform(0.92, 1.12))) for i in range(6)])
    lib.pile("bank-spinach", [("greens", moved(-0.22 + (i % 5) * 0.11 + rnd.uniform(-0.01, 0.01), 0.06 - i // 5 * 0.12, i // 5 * 0.045, (0, rnd.uniform(-12, 12), rnd.uniform(-8, 8)), rnd.uniform(0.95, 1.15))) for i in range(10)], 1.35, 2)
    lib.pile("bank-radish", [("radish", moved(-0.17 + (i % 3) * 0.17, -0.14 + i // 3 * 0.05, i // 3 * 0.045, (0, 0, rnd.uniform(-7, 7)))) for i in range(6)])
    lib.pile("pile-gourd", [("gourd", moved(x, rnd.uniform(-0.02, 0.02), z, (0, rnd.uniform(0, 360) * 0, rnd.uniform(-5, 5)))) for x, z in ((-0.15, 0), (-0.05, 0), (0.05, 0), (0.15, 0), (-0.1, 0.078), (0, 0.078), (0.1, 0.078))])
    lib.pile("pile-carrot", [("carrot", moved(-0.13 + (i % 8) * 0.036 + (i // 8 % 2) * 0.018, rnd.uniform(-0.03, 0.03), i // 8 * 0.028, (0, 0, rnd.uniform(-10, 10) + (180 if i // 8 % 2 else 0)))) for i in range(30)])
    lib.pile("pile-papaya", [("papaya", moved(x, 0.13, z, (90 + rnd.uniform(-5, 5), rnd.uniform(0, 300), rnd.uniform(-6, 6)))) for x, z in ((-0.17, 0.075), (0, 0.075), (0.17, 0.075), (-0.085, 0.2), (0.085, 0.2))])
    lib.pile("bank-banana", [("bananas", moved(-0.25 + (i % 3) * 0.24, -0.06 + i // 3 * 0.14, i // 3 * 0.02, (0, 0, rnd.uniform(-20, 20)), rnd.uniform(0.9, 1.05))) for i in range(6)])
    lib.pile("kulhads", [("kulhad", moved(-0.17 + (i % 5) * 0.085, i // 5 % 2 * 0.085, 0.052 * (i // 10) + 0.0, (0, 0, i * 50))) for i in range(30)])
    lib.pile("kulhad-tower", [("kulhad", moved(0.0015 * math.sin(i * 2), 0.0015 * math.cos(i * 2), i * 0.026, (0, 0, i * 77))) for i in range(12)])


def make(out, px=4096, samples=12):
    lib = Library()
    m = Mats()
    m.biscuit = skin("biscuit", two("#c98a45", "#a8662c", spots="#7a4419", much=0.5), 0.8, 0.5)
    m.sweet = [plain("toffee a", "#c9281f", 0.2), plain("toffee b", "#e6b422", 0.2), plain("toffee c", "#2f8a4a", 0.2)]
    m.mint = skin("mint", two("#4a5a1f", "#6a7a2c", spots="#2f4a18", much=0.6), 0.15, 0.1)
    m.dosa = skin("dosa", two("#d99a45", "#b06a22", 0.4, 0.75, "#8a4a16", 0.6), 0.6, 0.4)
    m.balloon = told(skin("balloon", height("#cfcfcf", "#ffffff", -0.16, 0.05, "#ffffff"), 0.16, 0.02))
    m.foil = [told(plain("foil", WHITE, 0.25)), plain("foil b", "#e9c22c", 0.25)]
    m.crust = skin("crust", two("#d9a552", "#c08435", spots="#8a5520", much=0.6), 0.6, 0.6)
    m.baked = skin("baked", two("#b98d56", "#94683a", 0.4, 0.62, "#2a1a10", 0.95), 0.85, 0.6)
    m.mash = skin("mash", two("#8a5a3a", "#6a3a24", spots="#c9502a", much=0.6), 0.6, 0.9)
    m.dona = skin("dona", two("#7a7a3a", "#5f5a2a", spots="#a89a55", much=0.4), 0.7, 0.4)

    add = lib.item
    add("axle-spoke", lambda: axle(m, "a"), 0.9, 0.06)
    add("axle-solid", lambda: axle(m, "b"), 0.8, 0.1)
    add("deck-plank", lambda: deck(m, "a"), 0.8, 0.25)
    add("deck-tin", lambda: deck(m, "b"), 0.7, 0.3)
    add("skirt-plain", lambda: skirt(m), 0.7, 1)
    for name, row, col in (("chaat", 1, 0), ("litti", 1, 1), ("fruit", 0, 0), ("tea", 2, 0)):
        add(f"skirt-{name}", lambda row=row, col=col: skirt(m, row, col), 1.1, 1)
    for kind in ("tarp", "lean", "ridge"):
        add(f"roof-{kind}", lambda kind=kind: roof(m, kind), 0.5, 0.09)
    add("umbrella", lambda: umbrella(m), 0.5, 0.2)
    add("canopy-cloth", lambda: canopy(m, "cloth"), 0.6, 0.12)
    add("canopy-tin", lambda: canopy(m, "tin"), 0.6, 0.12)
    add("bench", lambda: bench(m), 0.8, 0.3)
    add("stool", lambda: stool(m), 0.8, 0.2)
    add("counter-wood", lambda: counter(m, "wood"), 0.8, 0.35)
    add("counter-brick", lambda: counter(m, "brick"), 0.8, 0.5)
    add("gumti-wood", lambda: gumti(m, "a"), 0.6, 0.12)
    add("gumti-tin", lambda: gumti(m, "b"), 0.6, 0.2)
    add("showcase", lambda: showcase(m), 0.8, 0.4)
    add("sheet-jute", lambda: sheet(m, m.jute, 2.1, 1.35, 1), 0.7, 0.08)
    add("sheet-poly", lambda: sheet(m, m.poly, 2.2, 1.4, 5), 0.6, 0.08)
    add("jute-square", lambda: sheet(m, m.jute, 0.62, 0.56, 3), 0.9, 0.08)
    add("sack-full", lambda: sack(m), 1.0, 0.12)
    add("sack-open", lambda: sack(m, full=False), 1.0, 0.12)
    add("basket", lambda: basket(m), 1.3, 0.15)
    add("basket-wide", lambda: basket(m, 0.36, 0.11), 1.3, 0.15)
    add("wicker", lambda: fetch("wicker_basket_01", 0.2, faces=1100), 1.2, 0.08)
    add("crate", lambda: crate(m), 1.0, 0.3)

    def tub():
        coated(fetch("plastic_crate_02", 0.24, faces=1500))
    add("tub", tub, 1.0, 0.1)
    add("jerrycan", lambda: fetch("plastic_jerrycan", 0.36, faces=700), 1.0, 0.1)
    add("balance", lambda: balance(m), 1.6, 0.2)
    add("weights", lambda: weights(m), 1.6, 0.15)
    add("digital", lambda: digital(m), 1.3, 0.2)
    add("stove", lambda: stove(m), 1.3, 0.1)
    add("cylinder", lambda: cylinder(m), 1.0, 0.1)
    add("chulha", lambda: chulha(m), 1.2, 0.12)
    add("kettle", lambda: kettle(m), 1.8, 0.1)
    add("saucepan", lambda: saucepan(m), 1.6, 0.15)
    add("kulhad", lambda: kulhad(m), 2.2, 0.15)
    add("tumbler", lambda: tumbler(m), 2.0, 0.3)
    add("jar-rusk", lambda: jar(m, "rusk"), 1.5, 0.12)
    add("jar-toffee", lambda: jar(m, "toffee"), 1.5, 0.05)
    add("bucket", lambda: bucket(m), 1.1, 0.15)
    add("drum", lambda: drum(m), 0.9, 0.15)
    add("matka", lambda: matka(m), 1.3, 0.15)
    add("claypot", lambda: matka(m, 0.1, False), 1.5, 0.15)
    add("steelpot", lambda: steelpot(m), 1.4, 0.15)
    add("donas", lambda: bowls(m, m.dona), 1.4, 0.1)
    add("plates", lambda: plates(m), 1.3, 0.1)
    add("sigri", lambda: sigri(m), 1.0, 0.25)
    add("chokha", lambda: (lathe([(0, 0), (0.07, 0), (0.13, 0.05), (0.15, 0.1), (0.143, 0.1), (0.12, 0.07), (0, 0.06)], m.clay, steps=50), lathe([(0, 0.105), (0.06, 0.1), (0.12, 0.082), (0.135, 0.07)], m.mash, steps=44, wobble=lambda a, z: 0.06 * math.sin(a * 5))), 1.4, 0.15)
    add("paan", lambda: paan(m), 1.5, 0.15)
    for i in range(4):
        add(f"sachets{i}", lambda i=i: sachets(m, i * 2, 0.085 if i % 2 else 0.11, 9 if i % 2 else 6), 1.6, 0.2)
    for i in range(8):
        add(f"packet{i}", lambda i=i: packet(m, i), 1.5, 0.15)
    add("cones", lambda: cones(m), 1.4, 0.2)
    add("papers", lambda: papers(m), 1.3, 0.2)
    add("cashbox", lambda: cashbox(m), 1.2, 0.2)
    add("brasspot", lambda: fetch("brass_pot_01", 0.2, faces=700), 1.2, 0.1)
    add("brick", lambda: box((0.23, 0.11, 0.075), (0, 0, 0.0375), m.brick, 0.008), 1.0, 1)
    add("pole", lambda: cane(m, (0, 0, 0), (0, 0, 2.3), 0.02), 0.7, 0.15)
    add("balloon", lambda: balloon(m), 1.2, 0.15)
    add("pinwheel", lambda: pinwheel(m), 1.2, 0.4)
    add("tawa", lambda: tawa(m), 1.2, 0.12)
    add("steelcart", lambda: steelcart(m), 0.6, 0.2)
    add("shopfront", lambda: shopfront(m), 0.55, 0.12)
    add("coal", lambda: lathe([(0, -0.022), (0.02, -0.014), (0.027, 0.002), (0.018, 0.018), (0, 0.022)], m.coal, steps=20, wobble=lambda a, z: 0.22 * math.sin(a * 3 + z * 80)), 2.0, 0.5)
    add("puri", lambda: lathe([(0, -0.018), (0.014, -0.016), (0.026, 0), (0.018, 0.017), (0, 0.022)], m.crust, steps=26, wobble=lambda a, z: 0.05 * math.sin(a * 3 + z * 50)), 2.4, 0.3)
    add("litti", lambda: lathe([(0, -0.028), (0.024, -0.021), (0.034, 0), (0.024, 0.02), (0, 0.027)], m.baked, steps=30, wobble=lambda a, z: 0.06 * math.sin(a * 2 + z * 50)), 2.4, 0.2)
    produce(lib, m)
    heaps(lib)
    lib.make(out, "stalls", px, samples)
