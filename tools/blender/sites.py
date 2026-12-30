"""Landmarks too fine to be put together by the game itself: the terracotta tower that has stood at Kargil Chowk since 2025.

Metres. Its shape follows press photographs of 2025 and 2026; the measures are estimated from the plan of about 36 feet.
"""
import math

import bpy

import kit
from kit import box, lathe, plain, rod, slab, steel, tube, worn
from library import Library, photo

# Half the width of the tower at the foot and at the top of each stage, with the heights where they begin and end.
STAGES = ((1.42, 1.34, 0.62, 5.0), (1.16, 1.08, 5.32, 7.9), (0.92, 0.84, 8.14, 9.9))
RAIL = 1.92


def ring(n, r, z=0.0, at=0.0):
    return [(r * math.cos(at + math.tau * i / n), z + r * math.sin(at + math.tau * i / n)) for i in range(n)]


def arch(half, z0, z1, n=14):
    """An outline with a round head, from its foot z0 to its top z1."""
    return [(half, z0)] + [(half * math.cos(math.pi * i / n), z1 - half + half * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-half, z0)]


def band(inner, outer, z0, z1, n=16):
    """The raised frame that follows an arch."""
    a, b = arch(outer, z0, z1 + outer - inner, n), arch(inner, z0, z1, n)
    return a + b[::-1]


class Mats:
    def __init__(self):
        self.brick = photo("terracotta brick", "red_brick_03", 1.15, "#c4604a", dirt=0.3, rough=0.85, bump=0.9, light=0.95)
        self.clay = worn("terracotta", "#8c3a26", 1.6, 0.72, chip="#b0674e", chips=0.35, dirt=0.75, dust="#a08064", vary=0.4, grain=0.5, chip_metal=0.0, streaks=0.35)
        self.pale = worn("pale terracotta", "#a5543a", 1.0, 0.7, chip="#c98a6c", chips=0.3, dirt=0.7, dust="#a08064", vary=0.35, grain=0.4, chip_metal=0.0)
        self.dark = worn("shade", "#3a1a12", 1.0, 0.9, chips=0.0, chip_metal=0.0)
        self.granite = worn("granite", "#1d1d20", 0.8, 0.22, chip="#4a4a4e", chips=0.12, dirt=0.4, dust="#6b6258", vary=0.15, grain=0.1, chip_metal=0.0)
        self.steel = steel("railing", 0.6, "#b5b8ba", 0.3, 0.12)
        self.iron = worn("gun", "#26282a", 0.3, 0.38, 0.8, chips=0.2)
        self.wood = worn("stock", "#4a2a18", 0.3, 0.5, chips=0.15, chip_metal=0.0)
        self.helmet = worn("helmet", "#46503a", 0.3, 0.6, chips=0.2, dirt=0.4)
        self.case = worn("lamp case", "#2c2e31", 0.3, 0.5, 0.6, chips=0.25)
        self.lens = plain("lens", "#dfe6e6", 0.12)


def sides(build):
    """Builds one side towards -y and repeats it for the other three."""
    for i in range(4):
        before = set(bpy.context.scene.objects)
        build()
        bpy.context.view_layer.update()
        turn = kit.Matrix.Rotation(i * math.pi / 2, 4, "Z")
        for ob in set(bpy.context.scene.objects) - before:
            ob.matrix_world = turn @ ob.matrix_world


def rosette(m, x, y, z, r, mat=None):
    """A round flower in relief on a wall that faces -y: rim, eight petals and a boss."""
    lathe([(r, 0), (r, 0.035), (r * 0.94, 0.05), (r * 0.84, 0.05), (r * 0.79, 0.022), (0, 0.022)], mat or m.pale, (x, y, z), (90, 0, 0), 54)
    for i in range(8):
        a = i * math.tau / 8
        petal = lathe([(r * 0.17, 0), (r * 0.15, 0.02), (r * 0.08, 0.034), (0, 0.038)], mat or m.pale, (x + math.cos(a) * r * 0.5, y - 0.018, z + math.sin(a) * r * 0.5), (90, 0, 0), 24)
        petal.scale = (1.0, 1.5, 1.0)
        petal.rotation_euler = (math.radians(90), math.pi / 2 - a, 0)
    lathe([(r * 0.2, 0.02), (r * 0.18, 0.045), (r * 0.1, 0.06), (0, 0.064)], m.clay, (x, y, z), (90, 0, 0), 30)


def courses(m, half, z, steps, rise=0.075, out=0.055):
    """Rows of bricks that each stand out a little farther than the one below, with teeth under the last."""
    for i in range(steps):
        w = half + out * (i + 1)
        box((w * 2, w * 2, rise), (0, 0, z + rise * (i + 0.5)), m.clay if i % 2 else m.brick, 0.008)
    w = half + out * steps
    count = int(w * 2 / 0.19)

    def teeth():
        for i in range(count):
            box((0.085, 0.07, 0.08), (-w + (i + 0.5) * w * 2 / count, -w - 0.02, z + rise * steps - 0.05), m.pale, 0.006)
    sides(teeth)
    box(((w + 0.05) * 2, (w + 0.05) * 2, 0.07), (0, 0, z + rise * steps + 0.035), m.clay, 0.012)


def stage(m, low, high, z0, z1, holes, hollow=None, thick=0.24):
    """Four leaning walls with openings; hollow is the dark inside behind openings that do not go through."""
    lean = math.degrees(math.atan2(low - high, z1 - z0))

    def wall():
        ob = slab([(-low, z0), (low, z0), (high, z1), (-high, z1)], holes, thick, m.brick, (0, 0, 0), (90, 0, 0), 0.006)
        bpy.context.view_layer.update()
        ob.matrix_world = kit.Matrix.Translation((0, -low + thick / 2, z0)) @ kit.Matrix.Rotation(math.radians(-lean), 4, "X") @ kit.Matrix.Translation((0, 0, -z0)) @ ob.matrix_world
    sides(wall)
    if hollow:
        w = low - thick * 0.62
        box((w * 2, w * 2, z1 - z0), (0, 0, (z0 + z1) / 2), hollow, 0.0)
    return lambda z: low + (high - low) * (z - z0) / (z1 - z0)


def pilasters(m, face, z0, z1, wide=0.2):
    """Raised strips on both edges of every side."""
    a, b = face(z0), face(z1)

    def pair():
        for s in (-1, 1):
            slab([(s * (a + 0.03), z0), (s * (a - wide), z0), (s * (b - wide), z1), (s * (b + 0.03), z1)], [], 0.07, m.clay, (0, -(a + b) / 2 - 0.005, 0), (90, 0, 0), 0.008)
    sides(pair)


def memorial(m):
    """A soldier's rifle standing on its muzzle with the helmet on the butt, on a black stone."""
    box((0.95, 0.95, 0.22), (0, 0, 0.74), m.granite, 0.012)
    box((0.66, 0.66, 0.5), (0, 0, 1.1), m.granite, 0.012)
    z = 1.35
    rod(0.011, (0, 0, z), (0, 0, z + 0.42), m.iron, 24)
    rod(0.02, (0, 0, z + 0.36), (0, 0, z + 0.62), m.wood, 24)
    box((0.045, 0.075, 0.24), (0, 0, z + 0.72), m.iron, 0.008)
    slab([(0.03, 0), (0.09, -0.02), (0.13, -0.15), (0.075, -0.17)], [], 0.026, m.iron, (0, 0, z + 0.72), (90, 0, 90), 0.003)
    slab([(0.03, 0.09), (0.075, 0.08), (0.11, 0.17), (0.075, 0.18)], [], 0.03, m.wood, (0, 0, z + 0.72), (90, 0, 90), 0.004)
    slab([(-0.035, 0.12), (0.035, 0.12), (0.055, 0.44), (-0.06, 0.44)], [], 0.04, m.wood, (0, 0, z + 0.72), (90, 0, 90), 0.006)
    lathe([(0.165, -0.02), (0.158, 0.03), (0.145, 0.09), (0.11, 0.14), (0.06, 0.165), (0, 0.172), (0, 0.15), (0.1, 0.12), (0.14, 0.03), (0.15, -0.015)], m.helmet, (0, 0, z + 1.12), steps=70).scale = (0.9, 1.12, 1)
    tube([(0.02, 0, z + 0.95), (0.13, 0.02, z + 0.7), (0.02, 0.0, z + 0.45)], 0.008, m.helmet)


def wheel(m, x, y, z, r):
    """The spoked wheel of the railing, facing -y."""
    tube([(x + a, y, z + b) for a, b in ring(20, r)], 0.014, m.steel, closed=True)
    tube([(x + a, y, z + b) for a, b in ring(8, r * 0.24)], 0.011, m.steel, closed=True)
    for i in range(8):
        a = i * math.tau / 8
        rod(0.007, (x + math.cos(a) * r * 0.24, y, z + math.sin(a) * r * 0.24), (x + math.cos(a) * r, y, z + math.sin(a) * r), m.steel, 14)


def railing(m):
    for x in (-1, 1):
        for y in (-1, 1):
            rod(0.034, (x * RAIL, y * RAIL, 0), (x * RAIL, y * RAIL, 0.94), m.steel, 36)
            lathe([(0, -0.045), (0.032, -0.032), (0.045, 0), (0.032, 0.032), (0, 0.045)], m.steel, (x * RAIL, y * RAIL, 0.97), steps=34)

    def side():
        for z in (0.16, 0.86):
            rod(0.02, (-RAIL, -RAIL, z), (RAIL, -RAIL, z), m.steel, 24)
        for x in (-0.64, 0.64):
            rod(0.022, (x, -RAIL, 0), (x, -RAIL, 0.86), m.steel, 24)
        for x in (-1.28, 0, 1.28):
            wheel(m, x, -RAIL, 0.51, 0.3)
            for s in (-1, 1):
                rod(0.009, (x + s * 0.42, -RAIL, 0.16), (x + s * 0.42, -RAIL, 0.86), m.steel, 14)
    sides(side)


def tower(m):
    # Two steps carry it.
    box((RAIL * 2 + 0.24, RAIL * 2 + 0.24, 0.16), (0, 0, 0.02), m.clay, 0.02)
    box((3.3, 3.3, 0.2), (0, 0, 0.18), m.clay, 0.02)
    box((3.08, 3.08, 0.26), (0, 0, 0.4), m.brick, 0.015)
    box((3.16, 3.16, 0.09), (0, 0, 0.575), m.clay, 0.015)

    low, high, z0, z1 = STAGES[0]
    niches = [[(x + s * 1.075, y) for x, y in arch(0.135, a, a + 0.62, 8)] for s in (-1, 1) for a in (1.15, 2.15, 3.15)]
    face = stage(m, low, high, z0, z1, [arch(0.8, z0 + 0.001, 4.0)], thick=0.3)
    memorial(m)

    def front():
        slab(band(0.8, 0.93, z0, 4.0), [], 0.09, m.pale, (0, -face(2.4) - 0.03, 0), (90, 0, 0), 0.01)
        slab(band(0.99, 1.05, z0, 4.06), [], 0.05, m.clay, (0, -face(2.4) - 0.02, 0), (90, 0, 0), 0.008)
        for ring_ in niches:
            x, z = sum(p[0] for p in ring_) / len(ring_), min(p[1] for p in ring_)
            y = -face(z + 0.3)
            slab([(p[0], p[1]) for p in ring_], [], 0.02, m.dark, (0, y - 0.006, 0), (90, 0, 0))
            slab([(x + a, z + b) for a, b in band(0.125, 0.17, 0, 0.62, 8)], [], 0.075, m.pale, (0, y - 0.02, 0), (90, 0, 0), 0.008)
            box((0.36, 0.1, 0.045), (x, y - 0.03, z - 0.02), m.pale, 0.008)
        for x in (-1.05, 1.05):
            rosette(m, x * 0.96, -face(4.35), 4.36, 0.17)
        for x in (-0.36, 0, 0.36):
            rosette(m, x, -face(4.6) - 0.01, 4.62, 0.13)
    sides(front)
    box((1.9, 1.9, 0.14), (0, 0, 4.78), m.dark, 0.0)
    courses(m, high, z1 - 0.02, 4)

    low, high, z0, z1 = STAGES[1]
    face = stage(m, low, high, z0, z1, [[(-0.72, 6.0), (0.72, 6.0), (0.7, 7.5), (-0.7, 7.5)]], m.brick, 0.2)
    pilasters(m, face, z0, z1)

    def middle():
        for z in (6.38, 7.1):
            for x in (-0.36, 0.36):
                rosette(m, x, -face(z) + 0.11, z, 0.27)
        rosette(m, 0, -face(6.74) + 0.11, 6.74, 0.13, m.clay)
        for z, w in ((5.86, 0.86), (7.62, 0.8)):
            box((w * 2, 0.07, 0.09), (0, -face(z) - 0.01, z), m.pale, 0.01)
    sides(middle)
    courses(m, high, z1 - 0.02, 3)

    low, high, z0, z1 = STAGES[2]
    face = stage(m, low, high, z0, z1, [arch(0.36, 8.62, 9.5, 12)], m.dark, 0.2)
    pilasters(m, face, z0, z1, 0.15)

    def top():
        slab(band(0.36, 0.44, 8.62, 9.5, 12), [], 0.07, m.pale, (0, -face(9.0) - 0.015, 0), (90, 0, 0), 0.008)
        rosette(m, 0, -face(9.0) + 0.14, 8.98, 0.24)
        for x in (-0.56, 0.56):
            rosette(m, x, -face(9.55), 9.56, 0.1)
    sides(top)
    courses(m, high, z1 - 0.02, 3, 0.07, 0.05)
    for i, (w, h) in enumerate(((0.86, 0.14), (0.66, 0.14), (0.46, 0.16), (0.3, 0.2))):
        box((w * 2, w * 2, h), (0, 0, 10.13 + sum((0.14, 0.14, 0.16)[:i]) + h / 2), m.brick if i % 2 else m.clay, 0.012)

    def lamps():
        for x in (-0.95, 0.95):
            z, y = 5.46, -1.5
            box((0.03, 0.03, 0.16), (x, y, z), m.case, 0.003)
            box((0.3, 0.09, 0.22), (x, y, z + 0.17), m.case, 0.012, (-38, 0, 0))
            box((0.25, 0.012, 0.17), (x, y - 0.042, z + 0.205), m.lens, 0.002, (-38, 0, 0))
    sides(lamps)
    railing(m)


def make(out, px=3072, samples=14):
    lib = Library()
    m = Mats()
    lib.item("chowk-tower", lambda: tower(m), 1.0, 0.16)
    lib.make(out, "sites", px, samples)
