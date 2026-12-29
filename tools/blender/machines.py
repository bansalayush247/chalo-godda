"""The large things that shops sell or work with: washing machines, cupboards, beds, cycles, mills, ovens and studio lights.

Metres; a thing stands in the middle of the ground and its front looks to -y. The game paints those that are made in white.
"""
import math

import bmesh
import bpy
from mathutils import Vector

import fittings
from fittings import legs
from kit import box, card, cloth, disc, lathe, own, picture, plain, rod, steel, tube, wood, worn
from library import Library, coated, fetch, photo
from stalls import WHITE, tile, told

TAU = math.tau


class Mats(fittings.Mats):
    """The materials of the fittings and those of heavier things."""

    def __init__(self):
        super().__init__()
        self.brick = photo("brick", "red_brick_03", 1.1, "#d9a08a", dirt=0.5)
        self.plank = photo("plank", "wood_table_worn", 1.0, "#d8a878", dirt=0.25, rough=0.6)
        self.pale = wood("pale", "#c99a5e", "#a06f3a", 0.9, "x", 0.5, 0.1)
        self.willow = wood("willow", "#dcbd8a", "#c39a62", 0.7, "z", 0.55, 0.05)
        self.ash = plain("ash", "#17100c", 0.95)
        self.fire = plain("fire", "#e0561a", 0.9)
        self.quilt = told(cloth("quilt", WHITE, 0.5, 260, soil=0.1))
        self.ticking = cloth("ticking", "#e7dfcc", 0.5, 240, soil=0.15)
        self.couch = told(worn("couch", WHITE, 0.6, 0.42, chips=0.0, dirt=0.35, vary=0.2, grain=0.3))
        self.board = worn("board", "#b98a55", 0.8, 0.35, chips=0.05, dirt=0.3, vary=0.35)
        self.gold = steel("gold", 0.3, "#d8a23a", 0.2, 0.0)
        self.velvet = cloth("velvet", "#32101c", 0.2, 500, soil=0.0)
        self.clear = plain("window", "#20262b", 0.06)
        self.dough, self.sauce, self.cheese = plain("dough", "#d9a45a", 0.75), plain("sauce", "#a8301a", 0.5), plain("cheese", "#efc760", 0.5)
        self.flower, self.flower2, self.leaf = plain("flower", "#ef7d0c", 0.9), plain("flower2", "#f6b81c", 0.9), plain("leaf", "#3c6a2c", 0.7)
        self.sea, self.land = plain("sea", "#2f6f9e", 0.3), plain("land", "#b9a55a", 0.4)
        self.page = plain("page", "#f1ead8", 0.85)
        self.views, self.faces = picture("views", "views.jpg", 0.35, age=0.08), picture("faces", "portraits.jpg", 0.35, age=0.05)
        self.scene = picture("scene", "views.jpg", 0.85, age=0.2, size=2.0)
        self.reflect = plain("reflect", "#dfe2e4", 0.3, 0.85)


def thin(a, b, r, mat):
    """A wire with three sides."""
    a, b = Vector(a), Vector(b)
    way = (b - a).normalized()
    side = way.orthogonal().normalized()
    ring = [side * r * math.cos(k * TAU / 3) + way.cross(side) * r * math.sin(k * TAU / 3) for k in range(3)]
    me = bpy.data.meshes.new("thin")
    me.from_pydata([tuple(p + q) for p in (a, b) for q in ring], [], [(k, (k + 1) % 3, 3 + (k + 1) % 3, 3 + k) for k in range(3)])
    me.uv_layers.new(name="UVMap")
    return own(me, "thin", mat)


def ring(r, t, mat, at=(0, 0, 0), turn=(0, 0, 0), steps=80, fat=1.0):
    """A round bar bent into a circle."""
    return lathe([(r + t * math.cos(k * TAU / 6), t * fat * math.sin(k * TAU / 6)) for k in range(7)], mat, at, turn, steps)


# ---------------------------------------------------------------- household machines

def washer(m, top):
    w, d, h = 0.6, 0.56, 0.86
    box((w, d, h - 0.03), (0, 0, 0.03 + (h - 0.03) / 2), m.paint, 0.018)
    for x in (-1, 1):
        for y in (-1, 1):
            rod(0.022, (x * 0.24, y * 0.22, 0), (x * 0.24, y * 0.22, 0.035), m.black, 24)
    if top:
        box((w - 0.03, 0.14, 0.09), (0, d / 2 - 0.08, h + 0.03), m.dark, 0.014, (-14, 0, 0))
        box((w - 0.09, d - 0.22, 0.02), (0, -0.06, h + 0.006), m.clear, 0.01)
        box((w - 0.03, d - 0.16, 0.018), (0, -0.06, h - 0.002), m.white, 0.008)
        for i in range(3):
            lathe([(0, 0), (0.024, 0), (0.02, 0.018), (0, 0.02)], m.steel, (-0.18 + i * 0.09, d / 2 - 0.142, h + 0.05), (76, 0, 0), 40)
        box((0.16, 0.004, 0.035), (0.17, d / 2 - 0.152, h + 0.045), m.screen, 0.001, (-14, 0, 0))
        box((0.3, 0.004, 0.012), (0, -d / 2 - 0.001, 0.16), m.dark, 0.001)
        return
    y = -d / 2
    box((w - 0.015, 0.012, 0.12), (0, y - 0.003, h - 0.075), m.white, 0.005)
    box((0.17, 0.008, 0.08), (-0.19, y - 0.01, h - 0.075), m.white, 0.004)
    lathe([(0, 0), (0.034, 0), (0.03, 0.022), (0, 0.024)], m.steel, (0.02, y - 0.008, h - 0.075), (90, 0, 0), 50)
    box((0.12, 0.004, 0.045), (0.17, y - 0.01, h - 0.075), m.screen, 0.001)
    lathe([(0.15, 0), (0.205, 0), (0.212, 0.012), (0.2, 0.034), (0.172, 0.04), (0.15, 0.03)], m.white, (0, y, 0.42), (90, 0, 0), 90)
    lathe([(0.172, 0.036), (0.168, 0.044), (0.15, 0.045), (0.146, 0.034)], m.bright, (0, y, 0.42), (90, 0, 0), 90)
    lathe([(0, -0.03), (0.09, -0.02), (0.15, 0.03)], m.clear, (0, y, 0.42), (90, 0, 0), 80)
    box((0.022, 0.03, 0.09), (0.186, y - 0.045, 0.42), m.dark, 0.007)
    box((w - 0.06, 0.004, 0.1), (0, y - 0.001, 0.1), m.white, 0.001)


def cooler(m):
    """A desert cooler: a box with wet pads at its sides and a large fan in front."""
    w, d, h = 0.58, 0.5, 1.02
    box((w, d, h - 0.12), (0, 0, 0.12 + (h - 0.12) / 2), m.plastic, 0.03)
    box((w + 0.01, d + 0.01, 0.24), (0, 0, 0.22), m.white, 0.02)
    y = -d / 2
    lathe([(0.2, 0.0), (0.235, 0.0), (0.24, 0.012), (0.215, 0.022), (0.2, 0.0)], m.white, (0, y, 0.66), (90, 0, 0), 90)
    disc(0.2, (0, y - 0.004, 0.66), m.black)
    for k in range(5):
        a = k * TAU / 5
        card(0.09, 0.15, (math.sin(a) * 0.1, y - 0.01, 0.66 + math.cos(a) * 0.1), m.blue, (0, math.degrees(a), 0), 4, lambda u, v: (0, 0.02 * (u - 0.5), 0))
    for r in (0.05, 0.09, 0.13, 0.17):
        ring(r, 0.0022, m.white, (0, y - 0.022, 0.66), (90, 0, 0), 70)
    for k in range(12):
        a = k * TAU / 12
        thin((0, y - 0.024, 0.66), (math.sin(a) * 0.21, y - 0.016, 0.66 + math.cos(a) * 0.21), 0.0024, m.white)
    for s in (-1, 1):
        for k in range(11):
            box((0.008, d - 0.12, 0.022), (s * (w / 2 + 0.002), 0, 0.42 + k * 0.048), m.white, 0.002, (0, s * 28, 0))
        for q in (-1, 1):
            lathe([(0, -0.012), (0.045, -0.012), (0.05, 0), (0.045, 0.012), (0, 0.012)], m.black, (s * 0.23, q * 0.18, 0.05), (0, 90, 0), 40)
            box((0.03, 0.03, 0.05), (s * 0.23, q * 0.18, 0.095), m.black, 0.004)
    for i in range(3):
        lathe([(0, 0), (0.022, 0), (0.018, 0.02), (0, 0.022)], m.dark, (-0.13 + i * 0.13, y, 0.955), (90, 0, 0), 36)


def fridge_home(m):
    """A fridge for a family, with two painted doors."""
    w, d, h = 0.6, 0.6, 1.6
    box((w, d - 0.07, h - 0.06), (0, 0.035, 0.06 + (h - 0.06) / 2), m.dark, 0.01)
    for z, a in ((1.36, 0.46), (0.6, 1.0)):
        box((w, 0.07, a), (0, -d / 2 + 0.035, z + (0 if a < 0.5 else 0.01)), m.paint, 0.022)
        box((0.026, 0.03, a * 0.42), (w / 2 - 0.055, -d / 2 - 0.018, z - 0.05 if a < 0.5 else z + 0.24), m.steel, 0.009)
    box((0.09, 0.003, 0.018), (-0.18, -d / 2 - 0.001, 1.5), m.bright, 0.0005)


def stove(m):
    """A kitchen stove for bottled gas with two flames."""
    box((0.64, 0.36, 0.055), (0, 0, 0.06), m.steel, 0.012)
    box((0.62, 0.34, 0.006), (0, 0.004, 0.09), m.screen, 0.002)
    for s in (-1, 1):
        for y in (-0.13, 0.13):
            rod(0.014, (s * 0.27, y, 0), (s * 0.27, y, 0.035), m.black, 24)
        x = s * 0.155
        lathe([(0, 0), (0.042, 0), (0.046, 0.012), (0.036, 0.022), (0, 0.024)], m.brass, (x, 0.015, 0.095), steps=60)
        lathe([(0.075, 0), (0.088, 0), (0.09, 0.004), (0.075, 0.004)], m.bright, (x, 0.015, 0.093), steps=70)
        for k in range(4):
            a = k * math.pi / 2 + math.pi / 4
            tube([(x + math.cos(a) * 0.115, 0.015 + math.sin(a) * 0.115, 0.094), (x + math.cos(a) * 0.11, 0.015 + math.sin(a) * 0.11, 0.13), (x + math.cos(a) * 0.04, 0.015 + math.sin(a) * 0.04, 0.132)], 0.0045, m.iron, smooth=False)
        ring(0.113, 0.0045, m.iron, (x, 0.015, 0.098), steps=60)
        lathe([(0, 0), (0.022, 0), (0.019, 0.02), (0, 0.022)], m.black, (x, -0.18, 0.06), (90, 0, 0), 40)


def iron_press(m):
    """The heavy iron of a tailor."""
    verts = [(-0.05, 0.09), (0.05, 0.09), (0.055, 0.0), (0.035, -0.08), (0.0, -0.13), (-0.035, -0.08), (-0.055, 0.0)]
    for z, k, mat in ((0.006, 1.0, m.bright), (0.032, 0.93, m.iron)):
        me = bpy.data.meshes.new("sole")
        n = len(verts)
        t = 0.006 if mat is m.bright else 0.022
        me.from_pydata([(x * k, y * k, z + e * t) for e in (-1, 1) for x, y in verts], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n)), *[(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]])
        me.uv_layers.new(name="UVMap")
        own(me, "sole", mat, 0.004)
    tube([(0, -0.07, 0.05), (0, -0.06, 0.11), (0, 0.0, 0.125), (0, 0.06, 0.11), (0, 0.065, 0.05)], 0.011, m.black)


# ---------------------------------------------------------------- furniture

def almirah(m, glass):
    """A steel cupboard with two doors."""
    w, d, h = 0.92, 0.48, 1.9
    box((w, d, h - 0.1), (0, 0, 0.1 + (h - 0.1) / 2), m.paint, 0.012)
    for x in (-1, 1):
        for y in (-1, 1):
            box((0.05, 0.05, 0.1), (x * (w / 2 - 0.04), y * (d / 2 - 0.04), 0.05), m.black, 0.004)
    box((w + 0.02, d + 0.02, 0.05), (0, 0, h - 0.02), m.paint, 0.012)
    y = -d / 2
    for s in (-1, 1):
        box((w / 2 - 0.022, 0.014, h - 0.24), (s * w / 4, y - 0.004, 0.99), m.paint, 0.006)
        for z in (0.32, 0.99, 1.66):
            box((0.012, 0.02, 0.09), (s * (w / 2 - 0.006), y - 0.008, z), m.steel, 0.003)
        for a, b, c, e in ((0, 0.72, 0.3, 0.012), (0, -0.72, 0.3, 0.012), (0.15, 0, 0.012, 1.44), (-0.15, 0, 0.012, 1.44)):
            if not (glass and s > 0):
                box((c, 0.008, e), (s * w / 4 + a, y - 0.013, 0.99 + b), m.paint, 0.003)
    if glass:
        box((0.3, 0.006, 1.45), (w / 4, y - 0.013, 0.99), m.mirror, 0.001)
        for a, b, c, e in ((0, 0.735, 0.33, 0.02), (0, -0.735, 0.33, 0.02), (0.158, 0, 0.016, 1.45), (-0.158, 0, 0.016, 1.45)):
            box((c, 0.012, e), (w / 4 + a, y - 0.015, 0.99 + b), m.steel, 0.003)
    lathe([(0, 0), (0.02, 0), (0.018, 0.012), (0.008, 0.016), (0.008, 0.03), (0, 0.03)], m.bright, (-0.035, y - 0.01, 1.02), (90, 0, 0), 36)
    box((0.016, 0.03, 0.15), (-0.035, y - 0.034, 1.0), m.bright, 0.006)
    box((0.03, 0.004, 0.05), (-0.035, y - 0.012, 1.13), m.brass, 0.001)


def cupboard(m):
    """A wooden wardrobe with panelled doors and a drawer below."""
    w, d, h = 1.0, 0.52, 1.95
    box((w, d, h - 0.08), (0, 0, 0.08 + (h - 0.08) / 2), m.plank, 0.008)
    box((w + 0.07, d + 0.05, 0.05), (0, -0.01, h - 0.01), m.plank, 0.014)
    box((w + 0.03, d + 0.03, 0.09), (0, -0.005, 0.05), m.plank, 0.01)
    y = -d / 2
    for s in (-1, 1):
        box((w / 2 - 0.02, 0.022, 1.42), (s * w / 4, y - 0.008, 1.16), m.plank, 0.006)
        for z, a in ((1.52, 0.56), (0.83, 0.6)):
            box((0.3, 0.02, a), (s * w / 4, y - 0.018, z), m.plank, 0.013)
        lathe([(0, 0), (0.014, 0), (0.008, 0.012), (0.015, 0.026), (0, 0.03)], m.brass, (s * 0.04, y - 0.018, 1.13), (90, 0, 0), 40)
        box((w / 2 - 0.02, 0.022, 0.28), (s * w / 4, y - 0.008, 0.27), m.plank, 0.006)
        tube([(s * w / 4 - 0.05, y - 0.02, 0.28), (s * w / 4 - 0.04, y - 0.045, 0.265), (s * w / 4 + 0.04, y - 0.045, 0.265), (s * w / 4 + 0.05, y - 0.02, 0.28)], 0.005, m.brass)


def bed(m):
    """A double bed of new wood with a carved board at its head; its foot looks to -y."""
    w, d = 1.5, 1.95
    for x in (-1, 1):
        lathe([(0.03, 0), (0.045, 0.02), (0.04, 0.3), (0.045, 0.95), (0.055, 0.98), (0.03, 1.02), (0.045, 1.06), (0, 1.1)], m.pale, (x * w / 2, d / 2, 0), steps=44)
        lathe([(0.03, 0), (0.045, 0.02), (0.04, 0.3), (0.045, 0.5), (0.055, 0.53), (0.03, 0.56), (0.04, 0.59), (0, 0.62)], m.pale, (x * w / 2, -d / 2, 0), steps=44)
        box((0.035, d - 0.06, 0.16), (x * w / 2, 0, 0.34), m.pale, 0.006)
    n = 14
    top = [(-w / 2 + 0.03 + i / n * (w - 0.06), 0.82 + 0.2 * math.sin(i / n * math.pi)) for i in range(n + 1)]
    for i in range(n):
        (x0, a), (x1, b) = top[i], top[i + 1]
        me = bpy.data.meshes.new("head")
        me.from_pydata([(x, d / 2 + y, z) for y in (-0.015, 0.015) for x, z in ((x0, 0.32), (x1, 0.32), (x1, b), (x0, a))], [], [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7)])
        me.uv_layers.new(name="UVMap")
        own(me, "head", m.pale, smooth=False)
        tube([(x0, d / 2 - 0.004, a), (x1, d / 2 - 0.004, b)], 0.022, m.pale)
    for x in (-0.42, 0, 0.42):
        box((0.3, 0.012, 0.3), (x, d / 2 - 0.02, 0.62), m.pale, 0.012)
        lathe([(0.0, 0.0), (0.03, 0.006), (0.07, 0.004), (0.085, 0.01), (0.1, 0.0)], m.pale, (x, d / 2 - 0.026, 0.62), (90, 0, 0), 60, wobble=lambda a, z: 0.12 * math.cos(a * 8))
    box((w - 0.05, 0.03, 0.24), (0, -d / 2, 0.38), m.pale, 0.008)
    for k in range(9):
        box((w - 0.04, 0.1, 0.018), (0, -d / 2 + 0.14 + k * 0.21, 0.4), m.pale, 0.003)


def cot(m):
    """A folding steel cot with woven tape."""
    w, d, h = 0.75, 1.85, 0.36
    for x in (-1, 1):
        rod(0.016, (x * w / 2, -d / 2, h), (x * w / 2, d / 2, h), m.steel, 30)
        for y in (-0.62, 0.0, 0.62):
            tube([(x * w / 2, y - 0.13, 0.01), (x * w / 2, y - 0.1, 0.1), (x * w / 2, y, h)], 0.012, m.steel)
    for y in (-0.75, -0.13, 0.49):
        rod(0.012, (-w / 2, y, 0.02), (w / 2, y, 0.02), m.steel, 24)
    for y in (-1, 1):
        rod(0.016, (-w / 2, y * d / 2, h), (w / 2, y * d / 2, h), m.steel, 30)
    for k in range(22):
        y = -d / 2 + 0.05 + k * (d - 0.1) / 21
        card(w + 0.03, 0.062, (0, y, h + 0.012), m.quilt if k % 3 else m.ticking, (-90, 0, 0), 2)
    for k in range(9):
        x = -w / 2 + 0.05 + k * (w - 0.1) / 8
        card(d + 0.02, 0.06, (x, 0, h + 0.016), m.quilt if k % 2 else m.ticking, (-90, 0, 90), 2)


def roll(m):
    """A cotton mattress rolled up and tied; it lies along x."""
    pts = []
    n = 46
    for i in range(n + 1):
        a = i / n * TAU * 2.6
        pts.append((0.03 + 0.175 * i / n, a))
    verts, faces = [], []
    half = 0.45
    for r, a in pts:
        verts += [(-half, r * math.sin(a), 0.21 + r * math.cos(a)), (half, r * math.sin(a), 0.21 + r * math.cos(a))]
    for i in range(n):
        faces.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
    lathe([(0, -half), (0.19, -half), (0.205, -half + 0.03), (0.21, 0), (0.205, half - 0.03), (0.19, half), (0, half)], m.quilt, (0, 0, 0.21), (0, 90, 0), 70, wobble=lambda a, z: 0.012 * math.sin(a * 6 + z * 14))
    for s in (-1, 1):
        for t in (0.06, 0.11, 0.155):
            ring(t, 0.006, m.ticking, (s * (half + 0.001), 0, 0.21), (0, 90, 0), 50)
        ring(0.212, 0.007, m.wood, (s * 0.24, 0, 0.21), (0, 90, 0), 60)


def booth(m):
    """A padded bench for a restaurant, 1.2 m wide, with buttons in its back."""
    w = 1.2
    box((w, 0.5, 0.28), (0, 0, 0.14), m.wood, 0.01)
    q = box((w, 0.5, 0.17), (0, -0.02, 0.37), m.couch, 0.05, cuts=5)
    box((w, 0.13, 0.86), (0, 0.24, 0.43), m.wood, 0.01)
    nx, nz = 24, 12
    W, H = w - 0.02, 0.62

    def pad(u, v):
        x, z = u * 6, v * 3
        dent = min((x - round(x - (0.5 if j % 2 else 0)) - (0.5 if j % 2 else 0)) ** 2 + (z - j) ** 2 * 1.2 for j in range(4))
        edge = min(1, min(u, 1 - u) * 14, min(v, 1 - v) * 10)
        return (0, -0.07 * edge ** 0.5 * (0.45 + 0.55 * min(1, dent * 4.5) ** 0.5), 0)

    card(W, H, (0, 0.18, 0.76), m.couch, (-5, 0, 0), max(nx, nz), pad)
    box((w, 0.16, 0.06), (0, 0.225, 1.08), m.couch, 0.028)
    box((w, 0.1, 0.62), (0, 0.25, 0.77), m.couch, 0.03)


def table_plate(m):
    """An eating house table: a laminated board with a steel rim on steel legs."""
    box((1.1, 0.68, 0.028), (0, 0, 0.745), m.paint, 0.004)
    for x, y, a, b in ((0, 0.342, 1.11, 0.01), (0, -0.342, 1.11, 0.01), (0.552, 0, 0.01, 0.69), (-0.552, 0, 0.01, 0.69)):
        box((a, b, 0.034), (x, y, 0.745), m.steel, 0.003)
    legs(m, 0.48, 0.28, 0.73, 0.016)
    for y in (-1, 1):
        rod(0.01, (-0.47, y * 0.27, 0.2), (0.47, y * 0.27, 0.2), m.steel, 22)
        box((0.94, 0.02, 0.05), (0, y * 0.27, 0.7), m.steel, 0.003)
    for x in (-1, 1):
        box((0.02, 0.54, 0.05), (x * 0.46, 0, 0.7), m.steel, 0.003)


def table_high(m):
    lathe([(0, 0), (0.26, 0), (0.265, 0.01), (0.1, 0.03), (0.035, 0.05), (0, 0.05)], m.iron, steps=70)
    rod(0.032, (0, 0, 0.04), (0, 0, 1.02), m.steel, 40)
    lathe([(0, 1.02), (0.12, 1.02), (0.31, 1.045), (0.33, 1.052), (0.33, 1.07), (0.322, 1.076), (0, 1.076)], m.paint, steps=90)
    ring(0.329, 0.008, m.steel, (0, 0, 1.062), steps=90)


def safe(m):
    """A small iron strong room with a wheel and a brass keyhole."""
    w, d, h = 0.62, 0.55, 0.95
    box((w, d, h), (0, 0, h / 2 + 0.05), m.paint, 0.016)
    for x in (-1, 1):
        for y in (-1, 1):
            box((0.09, 0.09, 0.06), (x * 0.23, y * 0.2, 0.03), m.black, 0.01)
    y = -d / 2
    box((w - 0.1, 0.03, h - 0.12), (0, y - 0.006, h / 2 + 0.05), m.paint, 0.012)
    for x, z, a, b in ((0, 0.4, 0.44, 0.01), (0, -0.4, 0.44, 0.01), (0.22, 0, 0.01, 0.8), (-0.22, 0, 0.01, 0.8)):
        box((a, 0.006, b), (x, y - 0.023, h / 2 + 0.05 + z), m.brass, 0.002)
    for z in (0.26, 0.8):
        rod(0.02, (-w / 2 + 0.03, y - 0.012, z - 0.06), (-w / 2 + 0.03, y - 0.012, z + 0.06), m.steel, 34)
    lathe([(0, 0), (0.03, 0), (0.026, 0.05), (0, 0.055)], m.brass, (0.1, y - 0.02, 0.6), (90, 0, 0), 44)
    ring(0.085, 0.008, m.brass, (0.1, y - 0.065, 0.6), (90, 0, 0), 66)
    for k in range(5):
        a = k * TAU / 5
        rod(0.005, (0.1, y - 0.065, 0.6), (0.1 + math.sin(a) * 0.085, y - 0.065, 0.6 + math.cos(a) * 0.085), m.brass, 14)
    lathe([(0, 0), (0.024, 0), (0.02, 0.006), (0, 0.008)], m.brass, (-0.09, y - 0.021, 0.6), (90, 0, 0), 40)
    box((0.13, 0.004, 0.05), (0, y - 0.022, 0.86), m.brass, 0.001)


def throne(m):
    """The carved chair in which wedding pictures are taken."""
    box((0.66, 0.6, 0.12), (0, 0, 0.36), m.gold, 0.02)
    q = box((0.6, 0.52, 0.12), (0, -0.02, 0.46), m.couch, 0.045, cuts=4)
    for x in (-1, 1):
        lathe([(0.02, 0), (0.035, 0.03), (0.022, 0.1), (0.045, 0.2), (0.04, 0.32)], m.gold, (x * 0.29, -0.26, 0), steps=40)
        lathe([(0.02, 0), (0.03, 0.03), (0.03, 0.32)], m.gold, (x * 0.29, 0.26, 0), steps=34)
        tube([(x * 0.33, 0.25, 0.72), (x * 0.36, 0.0, 0.74), (x * 0.36, -0.22, 0.72), (x * 0.34, -0.29, 0.66), (x * 0.33, -0.25, 0.56), (x * 0.32, -0.24, 0.4)], 0.026, m.gold)
        box((0.07, 0.34, 0.05), (x * 0.355, 0.0, 0.755), m.couch, 0.02)
        tube([(x * 0.32, 0.27, 0.4), (x * 0.35, 0.29, 0.8), (x * 0.33, 0.32, 1.18), (x * 0.2, 0.34, 1.36), (0, 0.35, 1.45)], 0.03, m.gold)
        lathe([(0, 0), (0.035, 0.01), (0.045, 0.04), (0.02, 0.07), (0.03, 0.09), (0, 0.13)], m.gold, (x * 0.33, 0.32, 1.2), steps=36)
    lathe([(0, 0), (0.05, 0.012), (0.08, 0.05), (0.05, 0.1), (0.03, 0.12), (0.05, 0.15), (0, 0.21)], m.gold, (0, 0.35, 1.43), steps=48, wobble=lambda a, z: 0.1 * math.cos(a * 6))
    card(0.6, 0.86, (0, 0.27, 0.9), m.couch, (-5, 0, 0), 12, lambda u, v: (-(u - 0.5) * 0.24 * max(0, v - 0.6), -0.07 * (max(0, math.sin(u * math.pi)) * max(0, math.sin(v * math.pi))) ** 0.4 + 0.012 * abs(math.sin(u * 9.4) * math.sin(v * 12.5)), -0.1 * abs(u - 0.5) * 2 * v))
    box((0.6, 0.04, 0.8), (0, 0.32, 0.82), m.gold, 0.015)


# ---------------------------------------------------------------- cycles and wheels

def spoked(m, r, at, count=24, tyre=0.019, rim=None):
    """A cycle wheel that rolls along y."""
    x, y, z = at
    ring(r - tyre * 0.8, tyre, m.rubber, at, (0, 90, 0), 96)
    lathe([(r - tyre * 2.2, -0.012), (r - tyre * 1.3, -0.014), (r - tyre * 1.3, 0.014), (r - tyre * 2.2, 0.012), (r - tyre * 2.2, -0.012)], rim or m.bright, at, (0, 90, 0), 96)
    lathe([(0, -0.045), (0.02, -0.045), (0.02, -0.032), (0.011, -0.028), (0.011, 0.028), (0.02, 0.032), (0.02, 0.045), (0, 0.045)], m.bright, at, (0, 90, 0), 36)
    for k in range(count):
        a = k * TAU / count
        b = a + (0.5 if k % 4 < 2 else -0.5)
        s = 0.034 if k % 2 else -0.034
        thin((x + s, y + math.cos(b) * 0.018, z + math.sin(b) * 0.018), (x + s * 0.1, y + math.cos(a) * (r - tyre * 2), z + math.sin(a) * (r - tyre * 2)), 0.0014, m.bright)


def crank(m, y, z, r=0.09, arm=0.165):
    lathe([(r * 0.62, -0.002), (r, -0.002), (r, 0.002), (r * 0.62, 0.002), (r * 0.62, -0.002)], m.bright, (0.045, y, z), (0, 90, 0), 70)
    for k in range(5):
        a = k * TAU / 5
        thin((0.045, y, z), (0.045, y + math.cos(a) * r * 0.65, z + math.sin(a) * r * 0.65), 0.006, m.bright)
    rod(0.014, (-0.055, y, z), (0.055, y, z), m.bright, 24)
    for s in (-1, 1):
        rod(0.008, (s * 0.06, y, z), (s * 0.066, y - s * arm * 0.9, z - s * arm * 0.42), m.bright, 18)
        box((0.09, 0.065, 0.02), (s * 0.115, y - s * arm * 0.9, z - s * arm * 0.42), m.black, 0.004)


def saddle(m, at=(0, 0, 0), k=1.0):
    x, y, z = at
    n = 14
    verts, faces = [], []
    for i in range(n + 1):
        t = i / n
        w = (0.022 + 0.085 * max(0, (t - 0.35) / 0.65) ** 1.3) * k
        for j in range(9):
            a = math.pi * j / 8
            verts.append((x + math.cos(a) * w, y + (-0.14 + t * 0.27) * k, z + (math.sin(a) ** 0.6 * (0.04 + 0.012 * math.cos(t * 6.3)) - 0.012 * math.sin(t * math.pi)) * k))
    for i in range(n):
        for j in range(8):
            p = i * 9 + j
            faces.append((p, p + 1, p + 10, p + 9))
    faces += [tuple(range(8, -1, -1)), tuple(range(n * 9, n * 9 + 9))]
    me = bpy.data.meshes.new("saddle")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    own(me, "saddle", m.hide)
    for s in (-1, 1):
        ring(0.02 * k, 0.005 * k, m.steel, (x + s * 0.05 * k, y + 0.09 * k, z - 0.012 * k), steps=30, fat=2.2)
        thin((x + s * 0.02 * k, y - 0.1 * k, z + 0.004), (x + s * 0.035 * k, y + 0.09 * k, z - 0.012), 0.004, m.steel)


def bicycle(m):
    """A roadster with mudguards, carrier and bell; it rides to -y."""
    r, f, b = 0.335, -0.56, 0.52
    for y in (f, b):
        spoked(m, r, (0, y, r))
        pts = [(0, y + math.cos(a) * (r + 0.022), r + math.sin(a) * (r + 0.022)) for a in [math.radians(q) for q in (range(25, 200, 25) if y < 0 else range(-5, 170, 25))]]
        tube(pts, 0, m.paint, flat=(0.026, 0.0025))
    bb, seat, head, neck = (0, 0.06, 0.29), (0, 0.24, 0.8), (0, -0.4, 0.86), (0, -0.435, 0.72)
    rod(0.016, (0, bb[1], bb[2]), (0, seat[1], seat[2]), m.paint, 30)
    rod(0.015, (0, seat[1] - 0.012, 0.77), head, m.paint, 30)
    rod(0.017, bb, neck, m.paint, 30)
    rod(0.02, (0, -0.445, 0.68), (0, -0.392, 0.89), m.paint, 32)
    for s in (-1, 1):
        rod(0.009, (s * 0.02, bb[1], bb[2]), (s * 0.055, b, r), m.paint, 20)
        rod(0.008, (s * 0.018, seat[1], 0.75), (s * 0.055, b, r), m.paint, 20)
        tube([(s * 0.03, -0.45, 0.67), (s * 0.045, -0.47, 0.6), (s * 0.05, f + 0.02, 0.42), (s * 0.052, f, r)], 0.011, m.paint)
        tube([(0, -0.38, 0.97), (s * 0.1, -0.4, 0.975), (s * 0.24, -0.33, 0.985), (s * 0.27, -0.17, 0.96)], 0.011, m.bright)
        rod(0.016, (s * 0.268, -0.24, 0.967), (s * 0.271, -0.13, 0.955), m.black, 24)
        for y in (0.42, 0.62):
            thin((s * 0.06, b, r), (s * 0.06, y, 0.74), 0.0045, m.black)
        thin((s * 0.055, 0.3, 0.745), (s * 0.06, 0.72, 0.745), 0.0055, m.black)
        thin((s * 0.06, 0.22, 0.97), (s * 0.05, -0.36, 0.93), 0.0001, m.black)
    for k in range(6):
        thin((-0.058, 0.36 + k * 0.07, 0.746), (0.058, 0.36 + k * 0.07, 0.746), 0.0045, m.black)
    rod(0.012, (0, -0.392, 0.88), (0, -0.375, 0.975), m.bright, 24)
    rod(0.011, (0, 0.24, 0.79), (0, 0.262, 0.9), m.bright, 24)
    saddle(m, (0, 0.26, 0.9))
    crank(m, bb[1], bb[2])
    for z0, z1 in ((0.09, 0.035), (-0.09, -0.035)):
        thin((0.045, bb[1], bb[2] + z0), (0.045, b, r + z1), 0.004, m.iron)
    box((0.006, 0.42, 0.075), (0.056, 0.27, 0.325), m.paint, 0.002, (6, 0, 0))
    lathe([(0, 0), (0.026, 0), (0.022, 0.014), (0, 0.02)], m.bright, (0.12, -0.38, 0.985), steps=36)
    lathe([(0, 0), (0.034, 0), (0.028, 0.03), (0.01, 0.045), (0, 0.045)], m.bright, (0, -0.44, 0.9), (-90, 0, 0), 40)
    box((0.045, 0.012, 0.03), (0, 0.845, 0.52), m.red, 0.005)


def cycle_kid(m):
    """A child's cycle with small wheels at its sides."""
    r, f, b = 0.19, -0.33, 0.3
    for y in (f, b):
        spoked(m, r, (0, y, r), 14, 0.02, m.white)
        tube([(0, y + math.cos(math.radians(q)) * (r + 0.018), r + math.sin(math.radians(q)) * (r + 0.018)) for q in range(20, 170, 25)], 0, m.paint, flat=(0.03, 0.002))
    rod(0.018, (0, 0.03, 0.2), (0, 0.13, 0.46), m.paint, 30)
    tube([(0, 0.03, 0.2), (0, -0.1, 0.33), (0, -0.23, 0.5)], 0.022, m.paint)
    rod(0.02, (0, -0.265, 0.42), (0, -0.225, 0.56), m.paint, 30)
    for s in (-1, 1):
        rod(0.009, (s * 0.02, 0.03, 0.2), (s * 0.045, b, r), m.paint, 18)
        rod(0.009, (s * 0.02, 0.12, 0.43), (s * 0.045, b, r), m.paint, 18)
        rod(0.011, (s * 0.04, -0.26, 0.41), (s * 0.045, f, r), m.paint, 18)
        tube([(0, -0.215, 0.6), (s * 0.06, -0.21, 0.66), (s * 0.2, -0.17, 0.7)], 0.01, m.bright)
        rod(0.017, (s * 0.14, -0.187, 0.688), (s * 0.23, -0.158, 0.708), m.red, 24)
        for k in range(4):
            thin((s * 0.23, -0.158, 0.708), (s * (0.25 + 0.012 * k), -0.15 + 0.02 * k, 0.6 - 0.02 * (k % 2)), 0.003, m.blue if k % 2 else m.red)
        tube([(s * 0.05, b, r), (s * 0.11, b, 0.16), (s * 0.12, b, 0.065)], 0.007, m.bright)
        lathe([(0, -0.012), (0.05, -0.012), (0.056, 0), (0.05, 0.012), (0, 0.012)], m.black, (s * 0.135, b, 0.056), (0, 90, 0), 44)
    rod(0.012, (0, 0.13, 0.45), (0, 0.145, 0.53), m.bright, 22)
    saddle(m, (0, 0.14, 0.53), 0.85)
    crank(m, 0.03, 0.2, 0.05, 0.1)
    box((0.2, 0.12, 0.12), (0, -0.33, 0.62), m.white, 0.014)
    for k in range(3):
        box((0.204, 0.124, 0.008), (0, -0.33, 0.585 + k * 0.035), m.blue, 0.001)


def tricycle(m):
    """A tin tricycle with a basket behind the seat."""
    spoked(m, 0.15, (0, -0.24, 0.15), 10, 0.022, m.white)
    for s in (-1, 1):
        spoked(m, 0.11, (s * 0.2, 0.22, 0.11), 8, 0.02, m.white)
        rod(0.011, (s * 0.035, -0.24, 0.15), (s * 0.03, -0.2, 0.36), m.paint, 18)
        tube([(0, -0.185, 0.44), (s * 0.08, -0.18, 0.49), (s * 0.17, -0.13, 0.5)], 0.01, m.bright)
        rod(0.016, (s * 0.12, -0.155, 0.5), (s * 0.19, -0.12, 0.5), m.red, 22)
        rod(0.008, (0, -0.24, 0.15), (s * 0.08, -0.24 + s * 0.06, 0.15 + s * 0.03), m.bright, 14)
        box((0.07, 0.05, 0.02), (s * 0.1, -0.24 + s * 0.06, 0.15 + s * 0.03), m.red, 0.004)
    rod(0.011, (-0.2, 0.22, 0.11), (0.2, 0.22, 0.11), m.bright, 20)
    rod(0.014, (0, -0.2, 0.34), (0, -0.185, 0.45), m.bright, 24)
    tube([(0, -0.19, 0.36), (0, -0.08, 0.27), (0, 0.08, 0.2), (0, 0.22, 0.15)], 0.02, m.paint)
    box((0.2, 0.2, 0.035), (0, 0.08, 0.3), m.paint, 0.014)
    box((0.2, 0.025, 0.16), (0, 0.18, 0.39), m.paint, 0.01, (-10, 0, 0))
    rod(0.015, (0, 0.08, 0.2), (0, 0.08, 0.29), m.bright, 22)
    box((0.26, 0.17, 0.012), (0, 0.29, 0.2), m.white, 0.003)
    for x, y, a, b in ((0, 0.205, 0.26, 0.01), (0, 0.375, 0.26, 0.01), (0.13, 0.29, 0.01, 0.17), (-0.13, 0.29, 0.01, 0.17)):
        box((a, b, 0.1), (x, y, 0.25), m.white, 0.003)


def wheel_cycle(m):
    """A new cycle wheel with its tyre; it hangs from its hub, its axle along y."""
    r = 0.33
    ring(r - 0.015, 0.018, m.rubber, (0, 0, 0), (90, 0, 0), 96)
    lathe([(r - 0.042, -0.012), (r - 0.025, -0.014), (r - 0.025, 0.014), (r - 0.042, 0.012), (r - 0.042, -0.012)], m.bright, (0, 0, 0), (90, 0, 0), 96)
    lathe([(0, -0.045), (0.02, -0.045), (0.02, -0.032), (0.011, -0.028), (0.011, 0.028), (0.02, 0.032), (0.02, 0.045), (0, 0.045)], m.bright, (0, 0, 0), (90, 0, 0), 36)
    for k in range(28):
        a = k * TAU / 28
        b, s = a + (0.5 if k % 4 < 2 else -0.5), 0.034 if k % 2 else -0.034
        thin((math.cos(b) * 0.018, s, math.sin(b) * 0.018), (math.cos(a) * (r - 0.04), s * 0.1, math.sin(a) * (r - 0.04)), 0.0014, m.bright)


def alloy(m, r=0.22):
    """A car's alloy wheel; it hangs from its hub and looks to -y."""
    lathe([(r * 0.9, 0.09), (r, 0.085), (r, 0.07), (r * 0.9, 0.05), (r * 0.88, -0.02), (r, -0.055), (r, -0.07), (r * 0.93, -0.075), (r * 0.86, -0.05), (r * 0.84, 0.05), (r * 0.9, 0.09)], m.paint, (0, 0, 0), (-90, 0, 0), 100)
    for k in range(5):
        a = k * TAU / 5
        for o in (-0.16, 0.16):
            p, q = (math.sin(a) * 0.03, -0.045, math.cos(a) * 0.03), (math.sin(a + o) * r * 0.87, -0.055, math.cos(a + o) * r * 0.87)
            tube([p, ((p[0] + q[0]) / 2, -0.062, (p[2] + q[2]) / 2), q], 0, m.paint, flat=(0.014, 0.011))
        lathe([(0, 0), (0.008, 0), (0.008, 0.01), (0, 0.012)], m.bright, (math.sin(a + 0.63) * 0.035, -0.05, math.cos(a + 0.63) * 0.035), (90, 0, 0), 20)
    lathe([(0, 0.02), (0.05, 0.02), (0.05, -0.0), (0.03, -0.012), (0, -0.014)], m.paint, (0, -0.045, 0), (-90, 0, 0), 60)
    lathe([(0, 0), (0.09, 0), (0.1, 0.02), (0, 0.02)], m.iron, (0, 0.02, 0), (-90, 0, 0), 60)


def car_tyre(m, r=0.31, w=0.19):
    """A new car tyre lying on its side."""
    h = w / 2
    lathe([(r * 0.62, -h * 0.72), (r * 0.7, -h), (r * 0.88, -h), (r * 0.975, -h * 0.82), (r, -h * 0.6), (r, h * 0.6), (r * 0.975, h * 0.82), (r * 0.88, h), (r * 0.7, h), (r * 0.62, h * 0.72), (r * 0.66, 0), (r * 0.62, -h * 0.72)], m.rubber, (0, 0, h), steps=100)
    for k in range(44):
        a = k * TAU / 44
        for z, t in ((-0.052, 18), (0.052, -18), (0, 0)):
            box((0.012, 0.03, 0.038), (math.cos(a + (0.07 if z else 0)) * (r + 0.001), math.sin(a + (0.07 if z else 0)) * (r + 0.001), h + z), m.rubber, 0, (t, 0, math.degrees(a)))
    ring(r * 0.8, 0.003, m.rubber, (0, 0, w + 0.001), steps=80)


# ---------------------------------------------------------------- small goods

def bucket(m):
    """A plastic bucket with a steel handle, 0.3 high."""
    lathe([(0, 0.006), (0.105, 0.006), (0.108, 0), (0.115, 0.004), (0.148, 0.27), (0.162, 0.272), (0.163, 0.292), (0.15, 0.294), (0.142, 0.27), (0.11, 0.014), (0, 0.014)], m.plastic, steps=80)
    for z in (0.09, 0.2):
        ring(0.108 + z * 0.128 + 0.003, 0.003, m.plastic, (0, 0, z), steps=70)
    tube([(-0.158, 0, 0.275), (-0.14, -0.08, 0.2), (0, -0.165, 0.15), (0.14, -0.08, 0.2), (0.158, 0, 0.275)], 0.003, m.steel)


def coil(m):
    """A coil of new electric wire, hanging."""
    for k, (r, y) in enumerate(((0.1, 0.0), (0.113, 0.006), (0.106, -0.02), (0.095, -0.012), (0.12, -0.012), (0.115, -0.028))):
        q = ring(r, 0.0075, m.plastic, (0.002 * k, y, -0.12), (90, 0, 0), 66)
    for a in (0.6, 2.6, 4.7):
        box((0.045, 0.055, 0.02), (math.sin(a) * 0.107, -0.011, -0.12 + math.cos(a) * 0.107), m.white, 0.004, (0, math.degrees(a) + 90, 0))


def padlock(m):
    box((0.05, 0.02, 0.05), (0, 0, 0.025), m.brass, 0.005)
    tube([(-0.016, 0, 0.045), (-0.016, 0, 0.068), (0, 0, 0.084), (0.016, 0, 0.068), (0.016, 0, 0.045)], 0.0042, m.bright)
    disc(0.004, (0, -0.0105, 0.016), m.black, steps=24)


def tap(m):
    """A brass tap for a wall; its pipe goes in at y = 0."""
    tube([(0, 0, 0), (0, -0.05, 0), (0, -0.085, -0.004), (0, -0.1, -0.03), (0, -0.1, -0.05)], 0.0105, m.bright)
    lathe([(0, -0.004), (0.022, -0.004), (0.02, 0.004), (0, 0.004)], m.bright, (0, -0.004, 0), (90, 0, 0), 36)
    rod(0.009, (0, -0.045, 0.0), (0, -0.045, 0.035), m.bright, 24)
    tube([(-0.032, -0.045, 0.042), (0, -0.045, 0.036), (0.032, -0.045, 0.042)], 0.006, m.bright)


def exhaust(m):
    """A fan for a wall; its back at y = 0."""
    for x, z, a, b in ((0, 0.18, 0.38, 0.02), (0, -0.18, 0.38, 0.02), (0.18, 0, 0.02, 0.36), (-0.18, 0, 0.02, 0.36)):
        box((a, 0.1, b), (x, -0.05, z), m.paint, 0.004)
    lathe([(0.155, 0), (0.172, 0), (0.172, 0.03), (0.155, 0.03), (0.155, 0)], m.paint, (0, -0.04, 0), (90, 0, 0), 70)
    lathe([(0, 0), (0.042, 0), (0.045, 0.05), (0, 0.055)], m.iron, (0, -0.02, 0), (90, 0, 0), 46)
    for k in range(4):
        a = k * TAU / 4 + 0.4
        card(0.1, 0.12, (math.sin(a) * 0.09, -0.06, math.cos(a) * 0.09), m.steel, (0, math.degrees(a), 0), 4, lambda u, v: ((u - 0.5) * 0.05 * v, 0.045 * (u - 0.5), 0))
        rod(0.006, (0, -0.03, 0), (math.sin(a + 0.8) * 0.165, -0.03, math.cos(a + 0.8) * 0.165), m.iron, 14)


def fan(m):
    """A new ceiling fan as it hangs in a shop, its hook at the origin."""
    rod(0.011, (0, 0, -0.24), (0, 0, 0), m.paint, 22)
    lathe([(0.012, 0), (0.05, -0.035), (0.052, -0.05), (0.012, -0.05)], m.paint, (0, 0, -0.02), steps=40)
    lathe([(0, 0.02), (0.045, 0.02), (0.1, 0.0), (0.115, -0.03), (0.1, -0.065), (0.05, -0.082), (0, -0.085)], m.paint, (0, 0, -0.25), steps=60)
    ring(0.114, 0.004, m.gold, (0, 0, -0.28), steps=60)
    for k in range(3):
        a = k * TAU / 3
        c = lambda r, o=0.0, z=0.0: (math.cos(a) * r - math.sin(a) * o, math.sin(a) * r + math.cos(a) * o, -0.285 + z)
        me = bpy.data.meshes.new("blade")
        me.from_pydata([c(0.17, -0.045, -0.008), c(0.17, 0.045, 0.006), c(0.35, 0.062, 0.008), c(0.35, -0.062, -0.012), c(0.58, 0.066, 0.008), c(0.58, -0.066, -0.012), c(0.6, 0.0, -0.002)], [], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6)])
        me.uv_layers.new(name="UVMap")
        own(me, "blade", m.paint)
        box((0.12, 0.05, 0.006), c(0.15), m.steel, 0.001, (0, 0, math.degrees(a)))


def battery(m):
    box((0.42, 0.19, 0.24), (0, 0, 0.12), m.dark, 0.01)
    box((0.43, 0.2, 0.05), (0, 0, 0.262), m.plastic, 0.012)
    for s in (-1, 1):
        rod(0.011, (s * 0.17, 0.05, 0.28), (s * 0.17, 0.05, 0.305), m.steel, 24)
        tube([(s * 0.21, -0.04, 0.27), (s * 0.235, -0.04, 0.2), (s * 0.235, 0.04, 0.2), (s * 0.21, 0.04, 0.27)], 0.005, m.black)
    for i in range(6):
        lathe([(0, 0), (0.016, 0), (0.014, 0.01), (0, 0.011)], m.black, (-0.125 + i * 0.05, -0.03, 0.287), steps=30)
    box((0.3, 0.003, 0.13), (0, -0.096, 0.13), m.plastic, 0.001)
    box((0.26, 0.004, 0.035), (0, -0.097, 0.155), m.white, 0.001)


def router(m):
    box((0.21, 0.13, 0.026), (0, 0, 0.018), m.plastic, 0.009)
    for x in (-0.085, 0, 0.085):
        rod(0.0055, (x, 0.066, 0.02), (x * 1.15, 0.085, 0.19), m.plastic, 20)
    for i in range(5):
        box((0.006, 0.002, 0.003), (-0.04 + i * 0.02, -0.066, 0.02), m.green, 0)


def printer(m):
    box((0.44, 0.34, 0.13), (0, 0, 0.075), m.plastic, 0.02)
    box((0.42, 0.3, 0.035), (0, 0.01, 0.155), m.dark, 0.012)
    box((0.3, 0.02, 0.2), (0, 0.17, 0.24), m.dark, 0.006, (-14, 0, 0))
    card(0.21, 0.25, (0, 0.155, 0.28), m.page, (-14, 0, 0), 2)
    box((0.3, 0.14, 0.01), (0, -0.22, 0.035), m.dark, 0.004)
    card(0.21, 0.2, (0, -0.21, 0.045), m.page, (-90, 0, 0), 3, lambda u, v: (0, 0.012 * v, 0))
    box((0.32, 0.01, 0.05), (0, -0.169, 0.075), m.black, 0.002)
    box((0.09, 0.004, 0.03), (0.15, -0.172, 0.125), m.screen, 0.001)


def copier(m):
    """An office copier on its castors with trays and a glass top under a lid."""
    w, d = 0.62, 0.62
    box((w, d, 0.72), (0, 0, 0.42), m.white, 0.018)
    for i in range(3):
        box((w - 0.05, 0.014, 0.15), (0, -d / 2 - 0.004, 0.16 + i * 0.165), m.cream, 0.006)
        box((0.16, 0.014, 0.024), (0, -d / 2 - 0.012, 0.2 + i * 0.165), m.dark, 0.004)
    box((w - 0.12, 0.1, 0.1), (-0.03, -d / 2 + 0.045, 0.7), m.black, 0.004)
    box((w + 0.03, d + 0.02, 0.1), (0, 0.01, 0.83), m.cream, 0.016)
    box((0.5, 0.45, 0.006), (-0.03, 0.04, 0.882), m.screen, 0.001)
    box((0.58, 0.52, 0.06), (-0.01, 0.16, 1.08), m.white, 0.02, (48, 0, 0))
    box((0.56, 0.11, 0.05), (0.02, -d / 2 - 0.05, 0.865), m.dark, 0.012, (16, 0, 0))
    box((0.15, 0.06, 0.004), (-0.08, -d / 2 - 0.05, 0.894), m.blue, 0.001, (16, 0, 0))
    for i in range(12):
        box((0.016, 0.014, 0.008), (0.06 + i % 4 * 0.028, -d / 2 - 0.075 + i // 4 * 0.024, 0.888 + i // 4 * 0.007), m.white if i else m.green, 0.002, (16, 0, 0))
    box((0.02, 0.4, 0.02), (w / 2 + 0.13, 0, 0.55), m.cream, 0.004)
    box((0.28, 0.36, 0.012), (w / 2 + 0.13, 0, 0.6), m.cream, 0.004, (0, -14, 0))
    for x in (-1, 1):
        for y in (-1, 1):
            lathe([(0, -0.015), (0.028, -0.015), (0.03, 0), (0.028, 0.015), (0, 0.015)], m.black, (x * 0.25, y * 0.25, 0.03), (0, 90, 0), 36)


def plotter(m):
    """A wide printer for banners on its stand."""
    w = 1.7
    for s in (-1, 1):
        box((0.06, 0.09, 0.78), (s * 0.66, 0, 0.42), m.iron, 0.008)
        box((0.07, 0.62, 0.05), (s * 0.66, 0, 0.06), m.iron, 0.01)
        box((0.24, 0.36, 0.3), (s * (w / 2 - 0.1), 0, 0.98), m.blue if s < 0 else m.dark, 0.03)
    box((1.3, 0.05, 0.05), (0, 0, 0.3), m.iron, 0.006)
    box((w - 0.4, 0.3, 0.1), (0, 0.02, 0.87), m.white, 0.02)
    box((w - 0.4, 0.2, 0.1), (0, 0.08, 1.07), m.dark, 0.03)
    rod(0.012, (-w / 2 + 0.2, -0.06, 1.0), (w / 2 - 0.2, -0.06, 1.0), m.bright, 24)
    box((0.13, 0.12, 0.13), (0.22, -0.07, 0.99), m.white, 0.015)
    rod(0.06, (-w / 2 + 0.22, 0.24, 0.72), (w / 2 - 0.22, 0.24, 0.72), m.page, 50)
    card(w - 0.46, 0.9, (0, -0.2, 0.55), m.page, (0, 0, 0), 10, lambda u, v: (0, 0.09 * v * v - 0.05 * math.sin(v * 3), 0))


def binder(m):
    """Three office files side by side."""
    for i in range(3):
        x = (i - 1) * 0.078
        box((0.072, 0.26, 0.31), (x, 0, 0.156), m.plastic, 0.004)
        box((0.056, 0.004, 0.1), (x, -0.131, 0.2), m.page, 0.001)
        lathe([(0.009, 0), (0.014, 0), (0.014, 0.003), (0.009, 0.003)], m.bright, (x, -0.13, 0.07), (90, 0, 0), 30)
        box((0.05, 0.24, 0.02), (x, 0.004, 0.303), m.page, 0.002)


def satchel(m):
    """A school bag with a pocket and straps, hanging from its loop at the origin."""
    q = box((0.3, 0.15, 0.4), (0, 0, -0.25), m.couch, 0.055, cuts=4)
    q = box((0.24, 0.07, 0.19), (0, -0.09, -0.33), m.couch, 0.03, cuts=3)
    tube([(-0.12, -0.078, -0.09), (-0.06, -0.08, -0.05), (0.06, -0.08, -0.05), (0.12, -0.078, -0.09)], 0.0035, m.black)
    for x, z, a in ((0, -0.24, 0.2), (0, -0.13, 0.27)):
        box((a, 0.006, 0.008), (x, -0.127 if z < -0.2 else -0.079, z), m.black, 0.001)
    box((0.09, 0.005, 0.035), (0, -0.127, -0.32), m.white, 0.001)
    tube([(-0.03, 0.02, -0.05), (0, 0.02, 0.0), (0.03, 0.02, -0.05)], 0.005, m.black)
    for s in (-1, 1):
        tube([(s * 0.06, 0.05, -0.06), (s * 0.09, 0.13, -0.2), (s * 0.1, 0.07, -0.42)], 0, m.black, flat=(0.02, 0.004))


def globe(m):
    lathe([(0, 0), (0.07, 0), (0.072, 0.008), (0.02, 0.02), (0.01, 0.05), (0, 0.05)], m.wood, steps=50)
    tube([(0.02, 0, 0.05), (0.1, 0, 0.1), (0.13, 0, 0.2), (0.07, 0, 0.31), (0.03, 0, 0.32)], 0.005, m.brass)
    n = 16
    lathe([(0.105 * math.sin(k * math.pi / n), 0.19 - 0.105 * math.cos(k * math.pi / n)) for k in range(n + 1)], m.sea, steps=70)
    for a, b, r in ((0.3, 0.4, 0.05), (1.4, 0.2, 0.06), (1.9, -0.3, 0.04), (3.0, 0.5, 0.055), (4.3, 0.1, 0.045), (4.9, 0.5, 0.05), (5.4, -0.4, 0.035)):
        way = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))
        q = lathe([(0, 0.0045), (r * 0.6, 0.0005), (r, -0.011)], m.land, steps=36, wobble=lambda t, z: 0.25 * math.sin(t * 3 + a * 5))
        q.rotation_mode = "QUATERNION"
        q.rotation_quaternion = way.to_track_quat("Z", "Y")
        q.location = Vector((0, 0, 0.19)) + way * 0.103


def helmet(m):
    n = 12
    lathe([(0.0 if k == 0 else 0.135 * math.sin(k / n * 1.95), 0.13 + 0.135 * math.cos(k / n * 1.95)) for k in range(n + 1)], m.paint, (0, 0, 0), steps=74, wobble=lambda a, z: 0.09 * math.sin(a) ** 2)
    ring(0.127, 0.007, m.black, (0, 0, 0.08), steps=66)
    verts, faces = [], []
    for i in range(13):
        a = math.pi * (1.18 + 0.64 * i / 12)
        for z, r in ((0.1, 0.149), (0.13, 0.155), (0.185, 0.145)):
            verts.append((math.cos(a) * r, math.sin(a) * r * 1.09, z))
    for i in range(12):
        for j in range(2):
            faces.append((i * 3 + j, i * 3 + 3 + j, i * 3 + 4 + j, i * 3 + 1 + j))
    me = bpy.data.meshes.new("visor")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    own(me, "visor", m.clear)
    for s in (-1, 1):
        lathe([(0, 0), (0.02, 0), (0.017, 0.006), (0, 0.007)], m.black, (s * 0.136, -0.02, 0.14), (0, s * 90, 0), 30)


def giftbox(m):
    box((0.24, 0.24, 0.15), (0, 0, 0.075), m.plastic, 0.003)
    box((0.252, 0.252, 0.04), (0, 0, 0.15), m.plastic, 0.003)
    for a, b in ((0.026, 0.256), (0.256, 0.026)):
        box((a, b, 0.174), (0, 0, 0.087), m.gold, 0.001)
    for k in range(4):
        a = k * TAU / 4 + 0.5
        x, y = math.cos(a), math.sin(a)
        tube([(0, 0, 0.174), (x * 0.05, y * 0.05, 0.215), (x * 0.085, y * 0.085, 0.2), (x * 0.045, y * 0.045, 0.178), (0, 0, 0.176)], 0, m.gold, flat=(0.011, 0.0012))


def wrap(m):
    """A roll of printed paper, 0.7 long, standing."""
    rod(0.024, (0, 0, 0), (0, 0, 0.7), m.plastic, 44)
    for z in (0.002, 0.698):
        disc(0.017, (0, 0, z + (0.0005 if z > 0.1 else -0.0005)), m.page, (0, 0, 0), steps=34)
    for k in range(9):
        ring(0.0243, 0.0014, m.gold, (0, 0, 0.05 + k * 0.075), steps=36)


def bat(m):
    """A cricket bat, standing on its toe."""
    verts, faces = [], []
    rows = ((0.0, 0.046, 0.012), (0.03, 0.054, 0.03), (0.2, 0.054, 0.042), (0.42, 0.053, 0.03), (0.5, 0.048, 0.024), (0.55, 0.018, 0.018))
    for z, w, t in rows:
        verts += [(-w, -0.008, z), (w, -0.008, z), (w, 0.006, z), (0, t, z), (-w, 0.006, z)]
    for j in range(len(rows) - 1):
        for i in range(5):
            faces.append((j * 5 + i, j * 5 + (i + 1) % 5, j * 5 + 5 + (i + 1) % 5, j * 5 + 5 + i))
    faces.append((4, 3, 2, 1, 0))
    me = bpy.data.meshes.new("bat")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    own(me, "bat", m.willow, smooth=False)
    lathe([(0, 0), (0.016, 0), (0.0165, 0.27), (0.019, 0.29), (0, 0.292)], m.plastic, (0, 0.002, 0.53), steps=40)
    box((0.07, 0.002, 0.16), (0, -0.0092, 0.36), m.plastic, 0.0005)


def rings(m):
    lathe([(0, 0), (0.07, 0), (0.07, 0.02), (0, 0.02)], m.pale, steps=50)
    for k, mat in enumerate((m.red, m.cheese, m.green, m.sea, m.flower)):
        ring(0.052 - k * 0.0065, 0.0135, mat, (0, 0, 0.034 + k * 0.026), steps=56)
    lathe([(0, 0), (0.016, 0.006), (0.019, 0.02), (0, 0.036)], m.red, (0, 0, 0.158), steps=36)


def train(m):
    """A wooden engine with two wagons; it drives to -x."""
    for i, mat in enumerate((m.red, m.sea, m.green)):
        x = -0.17 + i * 0.17
        box((0.14, 0.075, 0.022), (x, 0, 0.036), m.pale, 0.004)
        if i == 0:
            rod(0.026, (x - 0.065, 0, 0.074), (x + 0.02, 0, 0.074), mat, 36)
            box((0.05, 0.07, 0.085), (x + 0.045, 0, 0.09), mat, 0.004)
            box((0.066, 0.084, 0.01), (x + 0.045, 0, 0.137), m.cheese, 0.003)
            lathe([(0.008, 0), (0.008, 0.03), (0.014, 0.04), (0, 0.04)], m.cheese, (x - 0.045, 0, 0.096), steps=30)
        else:
            box((0.126, 0.068, 0.05), (x, 0, 0.072), mat, 0.005)
            for k in range(3):
                rod(0.018, (x - 0.04 + k * 0.04, -0.028, 0.106), (x - 0.04 + k * 0.04, 0.028, 0.106), m.pale, 24)
        for a in (-0.042, 0.042):
            for s in (-1, 1):
                lathe([(0, 0), (0.021, 0), (0.021, 0.009), (0, 0.01)], m.cheese, (x + a, s * 0.038, 0.021), (-s * 90, 0, 0), 34)


def lantern(m):
    """A paper lantern that hangs from the origin."""
    n = 14
    lathe([(0.03 + 0.12 * math.sin(k / n * math.pi) ** 0.8, -0.05 - k / n * 0.26) for k in range(n + 1)], m.quilt, steps=70)
    for k in range(1, n, 2):
        ring(0.031 + 0.12 * math.sin(k / n * math.pi) ** 0.8, 0.0018, m.white, (0, 0, -0.05 - k / n * 0.26), steps=60)
    for z in (-0.05, -0.31):
        lathe([(0.028, 0), (0.036, 0), (0.036, 0.012), (0.028, 0.012), (0.028, 0)], m.gold, (0, 0, z - 0.006), steps=40)
    thin((0, 0, 0), (0, 0, -0.05), 0.002, m.black)
    lathe([(0, 0), (0.012, 0.0), (0.005, 0.09), (0, 0.1)], m.red, (0, 0, -0.42), steps=30)


def garland(m):
    """One metre of marigolds on a thread, hanging down from the origin."""
    n, seg = 27, 7
    for k in range(n):
        z = -0.02 - k * 0.037
        mat = m.flower if k % 9 < 6 else m.flower2
        q = lathe([(0, -0.016), (0.022, -0.013), (0.031, -0.001), (0.024, 0.012), (0, 0.016)], mat, (0.003 * math.sin(k * 2.1), 0.003 * math.cos(k * 1.7), z), (6 * math.sin(k), 6 * math.cos(k * 1.3), k * 50), 30, wobble=lambda a, z: 0.13 * math.cos(a * 4))
    lathe([(0, 0), (0.014, 0.01), (0.026, 0.05), (0, 0.055)], m.leaf, (0, 0, -1.07), steps=30, wobble=lambda a, z: 0.2 * math.cos(a * 3))


def slippers(m):
    """A pair of rubber slippers, lying, their toes to -y."""
    for s in (-1, 1):
        n = 26
        out = []
        for k in range(n):
            a = k * TAU / n
            y = -math.cos(a) * 0.13
            w = 0.045 + 0.007 * math.cos(a) - 0.006 * math.exp(-((y - 0.02) / 0.04) ** 2)
            out.append((s * 0.055 + math.sin(a) * w, y))
        me = bpy.data.meshes.new("sole")
        me.from_pydata([(x, y, z) for z in (0, 0.017) for x, y in out], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n)), *[(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]])
        me.uv_layers.new(name="UVMap")
        own(me, "sole", m.plastic)
        me.materials.append(m.white)
        me.polygons[1].material_index = 1
        for e in (-1, 1):
            tube([(s * 0.055, -0.075, 0.018), (s * 0.055 + e * 0.02, -0.04, 0.045), (s * 0.055 + e * 0.042, 0.035, 0.012)], 0.0055, m.plastic)


def bust(m):
    """A velvet bust with a gold necklace."""
    verts, faces = [], []
    rows = ((0.0, 0.1, 0.05, 0.0), (0.02, 0.115, 0.055, 0.0), (0.1, 0.125, 0.05, 0.0), (0.17, 0.1, 0.042, 0.004), (0.205, 0.05, 0.034, 0.012), (0.25, 0.036, 0.032, 0.014), (0.28, 0.038, 0.034, 0.014))
    seg = 24
    for z, a, b, y in rows:
        verts += [(math.cos(i * TAU / seg) * a, y + math.sin(i * TAU / seg) * b, z) for i in range(seg)]
    for j in range(len(rows) - 1):
        for i in range(seg):
            faces.append((j * seg + i, j * seg + (i + 1) % seg, j * seg + seg + (i + 1) % seg, j * seg + seg + i))
    faces.append(tuple(range((len(rows) - 1) * seg, len(rows) * seg)))
    me = bpy.data.meshes.new("bust")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    own(me, "bust", m.velvet)
    for r, low, size, n in ((1.0, 0.115, 0.0052, 23), (0.8, 0.15, 0.004, 21)):
        for k in range(n):
            t = -1 + 2 * k / (n - 1)
            x, z = t * 0.062 * r, low + 0.1 * abs(t) ** 2.2 * r * (1.05 if r < 1 else 1)
            y = -0.052 + 0.03 * t * t
            lathe([(0, -size), (size * 0.8, -size * 0.55), (size, 0), (size * 0.8, size * 0.55), (0, size)], m.gold, (x, y, z), steps=18)
    lathe([(0, -0.02), (0.009, -0.012), (0.013, 0), (0.007, 0.012), (0, 0.015)], m.gold, (0, -0.058, 0.098), steps=30)
    lathe([(0, 0), (0.006, 0.002), (0, 0.005)], m.red, (0, -0.07, 0.098), (90, 0, 0), 24)
    for s in (-1, 1):
        lathe([(0, 0), (0.007, 0.004), (0.004, 0.016), (0, 0.02)], m.gold, (s * 0.046, -0.02, 0.215), steps=24)


def tray_rings(m):
    """A velvet tray with rows of rings and ear studs, 0.24 x 0.18."""
    box((0.24, 0.18, 0.012), (0, 0, 0.006), m.wood, 0.003)
    box((0.225, 0.165, 0.008), (0, 0, 0.013), m.velvet, 0.002)
    for j in range(4):
        rod(0.007, (-0.105, -0.06 + j * 0.04, 0.017), (0.105, -0.06 + j * 0.04, 0.017), m.velvet, 20)
        for i in range(7):
            x, y = -0.09 + i * 0.03, -0.06 + j * 0.04
            if j % 2:
                ring(0.0085, 0.0014, m.gold, (x, y, 0.026), (90, 0, 90), 40)
                lathe([(0, 0), (0.0045, 0.002), (0, 0.006)], (m.red, m.bright, m.green, m.bright)[i % 4], (x, y, 0.035), steps=18)
            else:
                lathe([(0, 0), (0.008, 0.001), (0.005, 0.005), (0, 0.007)], m.gold, (x, y, 0.024), (12, 0, 0), 24, wobble=lambda a, z: 0.2 * math.cos(a * 5))


# ---------------------------------------------------------------- working machines

def ghani(m):
    """An oil press driven by a belt: a bowl of iron, a heavy pestle and its frame."""
    lathe([(0, 0), (0.58, 0), (0.6, 0.04), (0.56, 0.3), (0.42, 0.42), (0.4, 0.62), (0.62, 0.86), (0.66, 0.9), (0.66, 0.94), (0.6, 0.94), (0.42, 0.74), (0.2, 0.6), (0, 0.56)], m.iron, steps=100)
    ring(0.645, 0.02, m.paint, (0, 0, 0.94), steps=90)
    lathe([(0.0, 0.0), (0.14, 0.02), (0.17, 0.12), (0.12, 0.3), (0.085, 0.5), (0.08, 1.05), (0.11, 1.1), (0.11, 1.18), (0, 1.2)], m.steel, (0.1, 0, 0.6), (0, -9, 0), 60)
    for x in (-1, 1):
        box((0.1, 0.12, 2.1), (x * 0.82, 0.12, 1.05), m.paint, 0.01)
        box((0.3, 0.34, 0.03), (x * 0.82, 0.12, 0.015), m.paint, 0.004)
        for k in range(3):
            lathe([(0, 0), (0.016, 0), (0.016, 0.012), (0, 0.014)], m.steel, (x * 0.82, 0.055, 0.7 + k * 0.5), (90, 0, 0), 20)
    box((1.76, 0.14, 0.12), (0, 0.12, 2.12), m.paint, 0.01)
    box((1.66, 0.08, 0.08), (0, 0.12, 1.84), m.paint, 0.008)
    rod(0.03, (-0.12, 0.05, 1.7), (-0.12, 0.05, 2.1), m.steel, 34)
    lathe([(0.03, -0.03), (0.24, -0.03), (0.26, 0), (0.24, 0.03), (0.03, 0.03)], m.red, (-0.12, 0.05, 1.96), steps=80)
    for k in range(22):
        a = k * TAU / 22
        box((0.03, 0.022, 0.055), (-0.12 + math.cos(a) * 0.262, 0.05 + math.sin(a) * 0.262, 1.96), m.red, 0.003, (0, 0, math.degrees(a)))
    tube([(0.5, -0.4, 0.75), (0.56, -0.52, 0.7), (0.58, -0.56, 0.6)], 0.028, m.steel)
    lathe([(0, 0.62), (0.3, 0.68), (0.46, 0.8), (0.44, 0.8), (0, 0.7)], m.brass, steps=60, wobble=lambda a, z: 0.05 * math.sin(a * 7))


def huller(m):
    """A rice huller: hopper, drum, sieve and pulley on an iron stand."""
    for x in (-0.24, 0.24):
        for y in (-0.16, 0.16):
            tube([(x * 1.2, y * 1.3, 0), (x, y, 0.55)], 0, m.paint, flat=(0.025, 0.01))
    box((0.62, 0.42, 0.04), (0, 0, 0.56), m.paint, 0.006)
    rod(0.16, (-0.3, 0, 0.74), (0.26, 0, 0.74), m.paint, 60)
    for x in (-0.3, -0.02, 0.26):
        ring(0.165, 0.012, m.paint, (x, 0, 0.74), (0, 90, 0), 66)
    lathe([(0.03, -0.03), (0.2, -0.03), (0.19, 0), (0.2, 0.03), (0.03, 0.03)], m.iron, (0.4, 0, 0.74), (0, 90, 0), 80)
    rod(0.02, (0.2, 0, 0.74), (0.46, 0, 0.74), m.steel, 30)
    verts = [(x * w - 0.14, y * w, z) for z, w in ((0.88, 0.07), (1.0, 0.08), (1.26, 0.24), (1.32, 0.24)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = bpy.data.meshes.new("hopper")
    me.from_pydata(verts, [], [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(3) for i in range(4)])
    me.uv_layers.new(name="UVMap")
    own(me, "hopper", m.steel, smooth=False)
    box((0.16, 0.34, 0.012), (0.1, -0.28, 0.56), m.steel, 0.002, (34, 0, 0))
    for s in (-1, 1):
        box((0.012, 0.34, 0.06), (0.1 + s * 0.08, -0.28, 0.585), m.steel, 0.002, (34, 0, 0))
    box((0.09, 0.012, 0.05), (-0.16, -0.17, 0.74), m.brass, 0.002)


def weigher(m):
    """A platform scale for sacks with its lit box on a post."""
    box((0.56, 0.56, 0.05), (0, 0, 0.1), m.steel, 0.008)
    for k in range(6):
        for j in range(6):
            box((0.05, 0.012, 0.003), (-0.22 + k * 0.088, -0.22 + j * 0.088, 0.1265), m.steel, 0, (0, 0, 45 if (k + j) % 2 else -45))
    box((0.5, 0.5, 0.05), (0, 0, 0.05), m.paint, 0.006)
    for x in (-1, 1):
        for y in (-1, 1):
            rod(0.022, (x * 0.2, y * 0.2, 0), (x * 0.2, y * 0.2, 0.03), m.black, 24)
    rod(0.02, (0, 0.31, 0.06), (0, 0.31, 0.98), m.steel, 30)
    box((0.1, 0.1, 0.03), (0, 0.29, 0.06), m.steel, 0.004)
    box((0.28, 0.09, 0.19), (0, 0.29, 1.05), m.white, 0.014, (-12, 0, 0))
    box((0.2, 0.004, 0.06), (0, 0.246, 1.085), m.screen, 0.001, (-12, 0, 0))
    for i in range(5):
        box((0.026, 0.006, 0.02), (-0.08 + i * 0.04, 0.236, 1.0), m.blue, 0.002, (-12, 0, 0))


def oven(m):
    """A wood fired baker's oven of brick, 1.5 wide; the fire is behind its mouth."""
    w, h, r, y = 1.5, 1.75, 0.34, -0.45
    n = 14
    arch = [(-r, 0.9)] + [(-r * math.cos(k * math.pi / n), 1.02 + r * math.sin(k * math.pi / n)) for k in range(n + 1)] + [(r, 0.9)]
    outer = [(-w / 2, 0.9)] + [(max(-w / 2, min(w / 2, -w * 0.75 * math.cos(k * math.pi / n))), min(h, 1.02 + 1.4 * math.sin(k * math.pi / n))) for k in range(n + 1)] + [(w / 2, 0.9)]
    c = len(arch)
    me = bpy.data.meshes.new("face")
    me.from_pydata([(x, y, z) for x, z in arch + outer] + [(x, y + 0.4, z) for x, z in arch], [], [(c + i, i, i + 1, c + i + 1)[::-1] for i in range(c - 1)] + [(i, 2 * c + i, 2 * c + i + 1, i + 1)[::-1] for i in range(c - 1)])
    me.uv_layers.new(name="UVMap")
    own(me, "face", m.brick, smooth=False)
    box((w, 0.9, 0.9), (0, 0, 0.45), m.brick, 0.004)
    for s in (-1, 1):
        box((0.02, 0.9, h - 0.9), (s * (w / 2 - 0.01), 0, 0.9 + (h - 0.9) / 2), m.brick, 0.002)
    box((w, 0.9, 0.02), (0, 0, h - 0.01), m.brick, 0.002)
    for k in range(13):
        a = (k + 0.5) / 13 * math.pi
        box((0.085, 0.05, 0.13), (-math.cos(a) * (r + 0.065), y - 0.02, 1.02 + math.sin(a) * (r + 0.065)), m.brick, 0.008, (0, math.degrees(a) - 90, 0))
    box((w + 0.06, 0.26, 0.06), (0, y - 0.09, 0.9), m.stone, 0.014)
    box((0.74, 0.02, 0.8), (0, y + 0.41, 1.1), m.ash, 0)
    box((0.7, 0.4, 0.012), (0, y + 0.2, 0.932), m.ash, 0)
    for x, t in ((-0.14, 20), (0.02, -14), (0.12, 38)):
        rod(0.035, (x - 0.13, y + 0.3, 0.97), (x + 0.13, y + 0.26, 0.99), m.ash, 26)
        box((0.09, 0.06, 0.05), (x, y + 0.26, 0.965), m.fire, 0.014, (0, 0, t))
    box((w + 0.05, 0.95, 0.05), (0, -0.0, h + 0.02), m.stone, 0.012)
    box((0.5, 0.5, 0.75), (0, 0.12, h + 0.42), m.brick, 0.004)
    box((0.58, 0.58, 0.06), (0, 0.12, h + 0.8), m.stone, 0.01)


def pizza(m):
    lathe([(0, 0), (0.14, 0), (0.155, 0.008), (0.155, 0.022), (0.142, 0.026), (0.132, 0.014), (0, 0.014)], m.dough, steps=66, wobble=lambda a, z: 0.012 * math.sin(a * 7))
    lathe([(0, 0.0155), (0.12, 0.0155), (0.133, 0.013)], m.cheese, steps=60, wobble=lambda a, z: 0.05 * math.sin(a * 5) + 0.02 * math.sin(a * 13))
    lathe([(0.1, 0.0145), (0.134, 0.0145)], m.sauce, steps=60)
    for k in range(11):
        a, r = k * 2.4, 0.028 + 0.0082 * k
        mat = (m.sauce, m.leaf, m.sauce)[k % 3]
        lathe([(0, 0), (0.0145, 0), (0.0145, 0.004), (0, 0.005)], mat, (math.cos(a) * r, math.sin(a) * r, 0.016), steps=30)


def thali(m):
    """A steel plate with rice, dal, vegetables, bread and a pickle."""
    lathe([(0, 0.004), (0.13, 0.004), (0.15, 0.02), (0.158, 0.022), (0.156, 0.018), (0.132, 0), (0, 0)], m.bright, steps=80)
    for k, (mat, r) in enumerate(((m.cheese, 0.034), (m.dough, 0.034), (m.sauce, 0.026))):
        a = 0.5 + k * 0.75
        x, y = math.cos(a) * 0.1, math.sin(a) * 0.1
        lathe([(0, 0.002), (r * 0.8, 0.002), (r, 0.026), (r * 1.05, 0.027), (r * 0.98, 0.02), (0, 0.02)], m.bright, (x, y, 0.004), steps=46)
        disc(r * 0.97, (x, y, 0.0245), mat, (0, 0, 0), steps=40)
    lathe([(0.055, 0), (0.05, 0.016), (0.03, 0.034), (0, 0.042)], m.page, (-0.055, -0.035, 0.004), steps=44, wobble=lambda a, z: 0.09 * math.sin(a * 4 + z * 90))
    for k in range(3):
        lathe([(0, 0.002), (0.052, 0.001), (0.054, 0.0), (0, 0)], m.dough, (0.05 + k * 0.004, -0.06 + k * 0.005, 0.006 + k * 0.004), (2, 3, 0), 44, wobble=lambda a, z: 0.03 * math.sin(a * 5 + k))


def mortar(m):
    """An iron mortar with its pestle."""
    lathe([(0, 0), (0.09, 0), (0.095, 0.015), (0.06, 0.04), (0.075, 0.08), (0.11, 0.2), (0.12, 0.21), (0.11, 0.215), (0.095, 0.2), (0.05, 0.07), (0, 0.06)], m.iron, steps=66)
    lathe([(0, 0), (0.026, 0.01), (0.024, 0.05), (0.012, 0.09), (0.013, 0.3), (0.022, 0.33), (0, 0.35)], m.iron, (0.02, 0, 0.07), (0, 14, 0), 36)


def jack(m):
    """A trolley jack."""
    for s in (-1, 1):
        box((0.02, 0.5, 0.09), (s * 0.09, 0, 0.085), m.paint, 0.006)
        lathe([(0, -0.02), (0.045, -0.02), (0.045, 0.02), (0, 0.02)], m.iron, (s * 0.12, -0.2, 0.045), (0, 90, 0), 40)
        lathe([(0, -0.012), (0.03, -0.012), (0.03, 0.012), (0, 0.012)], m.iron, (s * 0.09, 0.24, 0.03), (0, 90, 0), 36)
    rod(0.04, (0, -0.02, 0.09), (0, 0.22, 0.1), m.steel, 40)
    tube([(0, 0.05, 0.12), (0, -0.12, 0.2), (0, -0.22, 0.22)], 0, m.paint, flat=(0.05, 0.02))
    lathe([(0, 0), (0.055, 0), (0.06, 0.02), (0, 0.02)], m.iron, (0, -0.22, 0.235), steps=44)
    rod(0.014, (0, 0.22, 0.12), (0, 0.72, 0.72), m.steel, 26)
    rod(0.02, (0, 0.62, 0.6), (0, 0.72, 0.72), m.black, 26)


def drawers(m):
    """A block of small steel drawers for nuts and bolts, 0.6 x 0.3 x 0.55."""
    w, d, h = 0.6, 0.28, 0.55
    box((w, d, h), (0, 0, h / 2), m.iron, 0.006)
    for j in range(5):
        for i in range(5):
            x, z = -w / 2 + 0.06 + i * 0.12, 0.057 + j * 0.108
            box((0.11, 0.016, 0.097), (x, -d / 2 - 0.004, z), m.paint, 0.004)
            box((0.05, 0.004, 0.026), (x, -d / 2 - 0.013, z + 0.022), m.page, 0.001)
            lathe([(0, 0), (0.008, 0), (0.006, 0.008), (0.01, 0.016), (0, 0.018)], m.bright, (x, -d / 2 - 0.011, z - 0.018), (90, 0, 0), 24)


# ---------------------------------------------------------------- the studio

def tripod_legs(m, high, spread=0.42):
    for k in range(3):
        a = k * TAU / 3 + math.pi / 2
        c = lambda r, z: (math.cos(a) * r, math.sin(a) * r, z)
        rod(0.011, c(0.02, high), c(spread * 0.55, high * 0.45), m.black, 20)
        rod(0.008, c(spread * 0.5, high * 0.5), c(spread, 0.0), m.steel, 18)
        thin(c(0.0, high * 0.5), c(spread * 0.5, high * 0.5), 0.004, m.black)


def camera_stand(m):
    """A camera on its three legs, looking to -y; its middle is 1.4 high."""
    tripod_legs(m, 1.2)
    rod(0.016, (0, 0, 1.1), (0, 0, 1.32), m.black, 26)
    box((0.09, 0.07, 0.03), (0, 0, 1.33), m.black, 0.006)
    rod(0.006, (0.03, 0.02, 1.33), (0.09, 0.28, 1.2), m.black, 18)
    box((0.145, 0.065, 0.1), (0, 0, 1.4), m.hide, 0.014)
    box((0.06, 0.06, 0.035), (0, 0, 1.46), m.black, 0.012)
    lathe([(0, 0), (0.033, 0), (0.036, 0.03), (0.036, 0.09), (0.043, 0.095), (0.043, 0.12), (0.036, 0.12), (0.03, 0.1)], m.black, (0, -0.03, 1.395), (90, 0, 0), 60)
    disc(0.034, (0, -0.128, 1.395), m.clear, steps=40)
    ring(0.037, 0.0016, m.red, (0, -0.11, 1.395), (90, 0, 0), 50)


def softbox(m):
    """A studio lamp behind a sheet of white cloth, 2 m up, looking to -y and down."""
    stand(m)
    a, z0 = math.radians(22), 1.98
    turn = lambda x, y, z: (x, y * math.cos(a) + z * math.sin(a), z0 - y * -math.sin(a) + z * math.cos(a))
    pts = [turn(sx * w, y, sz * h) for w, h, y in ((0.06, 0.06, 0.0), (0.32, 0.4, -0.3)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = bpy.data.meshes.new("softbox")
    me.from_pydata(pts, [], [(i, 4 + i, 4 + (i + 1) % 4, (i + 1) % 4) for i in range(4)] + [(0, 1, 2, 3)])
    me.uv_layers.new(name="UVMap")
    own(me, "softbox", m.black, smooth=False)
    front = bpy.data.meshes.new("front")
    front.from_pydata([turn(sx * 0.315, -0.292, sz * 0.395) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(0, 1, 2, 3)])
    front.uv_layers.new(name="UVMap")
    own(front, "front", m.page, smooth=False)
    box((0.12, 0.22, 0.13), (0, 0.11, 2.02), m.dark, 0.015, (22, 0, 0))


def stand(m):
    for k in range(3):
        a = k * TAU / 3 + 0.4
        c = lambda r, z: (math.cos(a) * r, math.sin(a) * r, z)
        rod(0.009, c(0.02, 0.5), c(0.4, 0.0), m.black, 18)
        thin(c(0, 0.2), c(0.22, 0.24), 0.005, m.black)
    rod(0.013, (0, 0, 0.15), (0, 0, 1.2), m.black, 24)
    rod(0.009, (0, 0, 1.2), (0, 0, 1.95), m.steel, 22)
    lathe([(0, 0), (0.02, 0), (0.02, 0.05), (0, 0.05)], m.black, (0, 0, 1.18), steps=30)


def umbrella(m):
    """A flash that shines into a silver umbrella; the light falls to -y."""
    stand(m)
    n, seg = 5, 8
    verts, faces = [], []
    for j in range(n + 1):
        t = j / n
        for i in range(seg):
            a = i * TAU / seg
            r = 0.48 * math.sin(t * 1.15) / math.sin(1.15)
            verts.append((math.cos(a) * r, 0.34 - 0.24 * (1 - math.cos(t * 1.15)) / (1 - math.cos(1.15)), 2.02 + math.sin(a) * r))
    for j in range(n):
        for i in range(seg):
            faces.append((j * seg + i, j * seg + (i + 1) % seg, j * seg + seg + (i + 1) % seg, j * seg + seg + i))
    for mat, back in ((m.reflect, False), (m.black, True)):
        me = bpy.data.meshes.new("umbrella")
        me.from_pydata([(x, y + (0.004 if back else 0), z) for x, y, z in verts], [], [f if back else f[::-1] for f in faces])
        me.uv_layers.new(name="UVMap")
        own(me, "umbrella", mat, smooth=False)
    for i in range(seg):
        thin(verts[i], verts[n * seg + i], 0.003, m.steel)
    rod(0.005, (0, 0.38, 2.02), (0, -0.2, 2.02), m.steel, 16)
    box((0.11, 0.26, 0.12), (0, -0.05, 2.0), m.dark, 0.016)
    lathe([(0, 0), (0.05, 0), (0.07, 0.05), (0.06, 0.05), (0, 0.02)], m.bright, (0, 0.08, 2.0), (-90, 0, 0), 46)


def framed(m, i, face):
    """A photograph behind a narrow frame; its back at y = 0, its middle at the origin."""
    w, h = (0.26, 0.325) if face else (0.56, 0.35)
    q = card(w, h, (0, -0.012, 0), m.faces if face else m.views)
    tile(q, i % 4, 1 - i // 4, 4, 2)
    wood = (m.wood, m.black, m.gold, m.pale)[i % 4]
    for x, z, a, b in ((0, h / 2, w + 0.04, 0.02), (0, -h / 2, w + 0.04, 0.02), (w / 2, 0, 0.02, h), (-w / 2, 0, 0.02, h)):
        box((a, 0.022, b), (x, -0.011, z), wood, 0.004)


def poster(m, i):
    """A printed portrait without a frame, a little curled at its foot."""
    q = card(0.4, 0.5, (0, -0.004, 0), m.faces, (0, 0, 0), 4, lambda u, v: (0, -0.012 * max(0, 0.3 - v) * 3, 0))
    tile(q, i % 4, 1 - i // 4, 4, 2)


def backdrop(m, i):
    """The cloth behind the sitter, with a photographed garden or field on it, 2.4 wide and 2.1 high."""
    q = card(2.4, 2.1, (0, -0.03, 1.1), m.scene, (0, 0, 0), 12, lambda u, v: (0, 0.018 * math.sin(u * 15 + 2 * v) * (1 - 0.6 * v), 0))
    tile(q, i % 4, 1 - i // 4, 4, 2)
    rod(0.03, (-1.25, -0.03, 2.17), (1.25, -0.03, 2.17), m.wood, 34)
    rod(0.02, (-1.2, -0.03, 0.05), (1.2, -0.03, 0.05), m.wood, 30)


def extinguisher(m):
    lathe([(0, 0.01), (0.06, 0.01), (0.066, 0.02), (0.066, 0.33), (0.05, 0.38), (0.02, 0.4), (0.018, 0.43), (0, 0.43)], m.red, steps=60)
    lathe([(0.055, 0), (0.068, 0), (0.068, 0.03), (0.055, 0.03)], m.black, steps=50)
    box((0.1, 0.004, 0.12), (0, -0.066, 0.2), m.page, 0.001)
    box((0.03, 0.09, 0.014), (0, -0.03, 0.455), m.black, 0.003, (12, 0, 0))
    box((0.03, 0.08, 0.012), (0, -0.03, 0.432), m.steel, 0.003)
    lathe([(0, 0), (0.016, 0), (0.016, 0.01), (0, 0.012)], m.bright, (0.02, 0, 0.44), (0, 90, 0), 26)
    tube([(0, 0.02, 0.43), (0.08, 0.02, 0.42), (0.1, 0.01, 0.3), (0.085, 0, 0.12)], 0.009, m.black)


def speaker(m):
    box((0.34, 0.3, 0.56), (0, 0, 0.28), m.dark, 0.01)
    for z, r in ((0.2, 0.125), (0.45, 0.05)):
        lathe([(0, -0.02), (r * 0.3, 0.0), (r * 0.34, -0.012), (r * 0.85, 0.012), (r * 0.9, 0.018), (r, 0.012), (r, 0)], m.black, (0, -0.151, z), (90, 0, 0), 70)
        ring(r, 0.006, m.steel, (0, -0.158, z), (90, 0, 0), 66)


def steamer(m):
    """A tall steamer for idlis on its burner."""
    lathe([(0, 0), (0.2, 0), (0.21, 0.02), (0.2, 0.09), (0.12, 0.1), (0, 0.1)], m.iron, steps=70)
    lathe([(0, 0.1), (0.185, 0.1), (0.195, 0.12), (0.195, 0.5), (0.205, 0.505), (0.205, 0.52), (0.19, 0.56), (0.08, 0.61), (0, 0.62)], m.bright, steps=84)
    for z in (0.23, 0.36):
        ring(0.197, 0.005, m.bright, (0, 0, z), steps=80)
    for s in (-1, 1):
        tube([(s * 0.195, -0.05, 0.4), (s * 0.245, -0.035, 0.4), (s * 0.245, 0.035, 0.4), (s * 0.195, 0.05, 0.4)], 0.007, m.bright)
    lathe([(0, 0), (0.012, 0), (0.01, 0.02), (0.02, 0.035), (0, 0.045)], m.black, (0, 0, 0.62), steps=34)


SCANS = {
    # name in the game: scan, height, faces, turn, only the parts called so, bleached
    "ladder-wood": ("wooden_ladder", 1.7, 1200, 0, None, False),
    "ladder-steel": ("ladder_sectioned_01", 2.6, 1800, 0, None, False),
    "lamp-arm": ("desk_lamp_arm_01", 0.5, 1500, 0, None, True),
    "hose": ("garden_hose_wall_mounted_01", 0.42, 1800, 0, "garden_hose", True),
    "plane": ("hand_plane_no4", 0.13, 1000, 0, None, False),
    "stapler": ("vintage_stapler", 0.07, 700, 0, None, True),
    "cabinet-old": ("painted_wooden_cabinet", 0.95, 1400, 0, None, False),
    "clock-tall": ("vintage_grandfather_clock_01", 1.9, 2200, 0, None, False),
    "hammer-claw": ("wooden_hammer_01", 0.3, 600, 0, None, False),
    "table-round": ("round_wooden_table_01", 0.74, 1300, 0, None, False),
    "broom": ("plastic_broom", 1.3, 800, 0, None, False),
    "circuit": ("circuit_board", 0.035, 1400, 0, None, False),
    "meter": ("retro_multimeter", 0.2, 1200, 0, "LOD0", False),
    "magnifier": ("magnifying_glass_01", 0.02, 600, 0, None, False),
    "teaset": ("tea_set_01", 0.15, 1900, 0, None, False),
    "alarm": ("alarm_clock_01", 0.15, 1200, 0, None, False),
    "wheelchair": ("wheelchair_01", 0.92, 3000, 0, None, False),
    "lamp-oil": ("vintage_oil_lamp", 0.42, 1200, 0, None, False),
    "lamp-work": ("hanging_industrial_lamp", 0.75, 1400, 0, None, True),
    "chair-lounge": ("mid_century_lounge_chair", 0.98, 1800, 0, None, False),
}


def scan(name, scans=SCANS):
    file, high, faces, turn, only, white = scans[name]
    obs = fetch(file, high, (0, 0, turn), faces=faces, only=only)
    for ob in obs:
        panes = {i for i, mat in enumerate(ob.data.materials) if mat and mat.name.split(".")[0].endswith(("glass", "flame", "film"))}
        if panes and ob.data.polygons:
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in panes], context="FACES")
            bm.to_mesh(ob.data)
            bm.free()
    if white:
        coated(obs)


def make(out, px=4096, samples=12):
    lib = Library()
    m = Mats()
    for name in SCANS:
        lib.item(name, lambda name=name: scan(name), 0.7 if SCANS[name][1] > 0.5 else 1.2, 0.12)
    large = {
        "washer-front": lambda: washer(m, False), "washer-top": lambda: washer(m, True), "cooler": lambda: cooler(m), "fridge-home": lambda: fridge_home(m), "almirah": lambda: almirah(m, False), "almirah-mirror": lambda: almirah(m, True),
        "cupboard": lambda: cupboard(m), "bed": lambda: bed(m), "cot": lambda: cot(m), "booth": lambda: booth(m), "table-plate": lambda: table_plate(m), "table-high": lambda: table_high(m), "throne": lambda: throne(m), "copier": lambda: copier(m), "plotter": lambda: plotter(m),
        "ghani": lambda: ghani(m), "huller": lambda: huller(m), "oven-brick": lambda: oven(m), "camera-stand": lambda: camera_stand(m), "softbox": lambda: softbox(m), "umbrella-light": lambda: umbrella(m), "bicycle": lambda: bicycle(m),
    }
    for name, build in large.items():
        lib.item(name, build, 0.5 if name in ("oven-brick", "ghani", "bed", "cupboard") else 0.6, 0.12)
    middle = {
        "stove-gas": lambda: stove(m), "roll": lambda: roll(m), "safe": lambda: safe(m), "cycle-kid": lambda: cycle_kid(m), "tricycle": lambda: tricycle(m), "wheel-cycle": lambda: wheel_cycle(m), "alloy": lambda: alloy(m), "tyre-new": lambda: car_tyre(m), "bucket-new": lambda: bucket(m), "exhaust": lambda: exhaust(m), "fan-new": lambda: fan(m),
        "battery": lambda: battery(m), "printer": lambda: printer(m), "binder": lambda: binder(m), "satchel": lambda: satchel(m), "helmet": lambda: helmet(m), "giftbox": lambda: giftbox(m), "wrap": lambda: wrap(m), "bat": lambda: bat(m), "lantern": lambda: lantern(m), "weigher": lambda: weigher(m), "mortar": lambda: mortar(m), "jack": lambda: jack(m), "drawers": lambda: drawers(m), "extinguisher": lambda: extinguisher(m), "speaker": lambda: speaker(m), "steamer": lambda: steamer(m),
    }
    for name, build in middle.items():
        lib.item(name, build, 0.85, 0.12)
    small = {
        "iron": lambda: iron_press(m), "coil": lambda: coil(m), "padlock": lambda: padlock(m), "tap": lambda: tap(m), "router": lambda: router(m), "globe": lambda: globe(m), "rings": lambda: rings(m), "train": lambda: train(m), "garland": lambda: garland(m), "slippers": lambda: slippers(m), "bust": lambda: bust(m), "tray-rings": lambda: tray_rings(m), "pizza": lambda: pizza(m), "thali": lambda: thali(m), "saddle": lambda: saddle(m),
    }
    for name, build in small.items():
        lib.item(name, build, 1.25, 0.15)
    for i in range(8):
        lib.item(f"view{i}", lambda i=i: framed(m, i, False), 1.6, 0.4)
        lib.item(f"portrait{i}", lambda i=i: framed(m, i, True), 2.0, 0.4)
        lib.item(f"poster{i}", lambda i=i: poster(m, i), 1.3, 0.4)
    for i in (0, 7):
        lib.item(f"backdrop{i % 6}", lambda i=i: backdrop(m, i), 1.0, 0.2)
    lib.make(out, "machines", px, samples)
