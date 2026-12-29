"""What stands around and hangs in shops besides the goods: lamps, plants, trunks, instruments, games, baskets, umbrellas.

Metres; a thing stands in the middle of the ground and its front looks to -y. Things that hang have their hook at the origin.
"""
import math

import bpy
from mathutils import Vector

import kit
import machines
from fittings import legs
from kit import box, card, cloth, disc, lathe, own, plain, rod, rubber, tube, worn
from library import Library
from machines import TAU, ring, thin
from stalls import WHITE, told


class Mats(machines.Mats):
    def __init__(self):
        super().__init__()
        self.cane = told(worn("cane", WHITE, 0.3, 0.6, chips=0.0, dirt=0.45, vary=0.45, grain=0.8))
        self.reed = worn("reed", "#c49a58", 0.3, 0.6, chips=0.0, dirt=0.4, vary=0.45, grain=0.8)
        self.rope = cloth("rope", "#b99a62", 0.2, 120, soil=0.35)
        self.shell = worn("shell", "#5d3d22", 0.2, 0.9, chips=0.0, dirt=0.4, vary=0.6, grain=1.0)
        self.husk = worn("husk", "#7d9440", 0.3, 0.5, chips=0.0, dirt=0.3, vary=0.4, grain=0.3)
        self.gourd = worn("gourd", "#b8702a", 0.3, 0.45, chips=0.0, dirt=0.35, vary=0.6, grain=0.2)
        self.leatherish = worn("drumskin", "#e2d3b4", 0.3, 0.6, chips=0.0, dirt=0.35, vary=0.25)
        self.ivory, self.jet = plain("ivory", "#ece6d6", 0.3), plain("jet", "#101012", 0.2)
        self.plume, self.beak = plain("plume", "#4f9a3a", 0.7), plain("beak", "#c8321e", 0.4)
        self.flex = told(rubber("flex", 0.4, WHITE, 0.2))


def rounded(r, mat, at=(0, 0, 0), sx=1.0, sy=1.0, sz=1.0, n=16, steps=70):
    """A ball, or an egg."""
    ob = lathe([(r * math.sin(k * math.pi / n), -r * math.cos(k * math.pi / n)) for k in range(n + 1)], mat, at, steps=steps)
    ob.scale = (sx, sy, sz)
    return ob


def patch(centre, r, sides, mat, big, turn=0.0):
    """A flat-edged patch lying on a ball of radius big."""
    way = Vector(centre).normalized()
    side = way.orthogonal().normalized()
    up = way.cross(side)
    rows = 4
    verts = [tuple(way * (big + 0.0008))]
    faces = []
    for j in range(1, rows + 1):
        for i in range(sides * 3):
            a = turn + i * TAU / (sides * 3)
            edge = math.cos(math.pi / sides) / math.cos((a - turn) % (TAU / sides) - math.pi / sides)
            q = way * big + (side * math.cos(a) + up * math.sin(a)) * r * edge * j / rows
            verts.append(tuple(q.normalized() * (big + 0.0008)))
    m = sides * 3
    faces += [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]
    for j in range(rows - 1):
        faces += [(1 + j * m + i, 1 + (j + 1) * m + i, 1 + (j + 1) * m + (i + 1) % m, 1 + j * m + (i + 1) % m) for i in range(m)]
    me = bpy.data.meshes.new("patch")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    own(me, "patch", mat)


def football(m):
    """White with twelve dark patches and stitched seams."""
    r = 0.11
    rounded(r, m.white, (0, 0, 0), n=22, steps=90)
    g = (1 + math.sqrt(5)) / 2
    spots = [Vector(v) for a in (-1, 1) for b in (-g, g) for v in ((0, a, b), (a, b, 0), (b, 0, a))]
    for v in spots:
        patch(v, r * 0.33, 5, m.jet, r)
        for w in spots:
            if 0.1 < (v - w).length < 2.1 and tuple(v) < tuple(w):
                a, b = v.normalized(), w.normalized()
                points = [(a.lerp(b, t)).normalized() * (r + 0.0006) for t in (0.3, 0.42, 0.58, 0.7)]
                for p, q in zip(points, points[1:]):
                    thin(p, q, 0.0011, m.dark)
    for ob in list(bpy.context.scene.objects):
        if ob.parent is None and not ob.get("lifted"):
            ob.location.z += r
            ob["lifted"] = True


def beachball(m):
    """A rubber ball with a white belt, in the colour the game wants."""
    r = 0.105
    n = 20
    for a, b, mat in ((0, 8, m.flex), (8, 12, m.white), (12, 20, m.flex)):
        lathe([(r * math.sin(k * math.pi / n), r - r * math.cos(k * math.pi / n)) for k in range(a, b + 1)], mat, steps=90)
    for z in (-0.031, 0.031):
        ring(math.sqrt(r * r - z * z), 0.0022, m.flex, (0, 0, r + z), steps=80)


def mattress(m):
    """Filled cotton mattress, 0.9 by 1.9, buttoned and piped."""
    q = box((0.9, 1.9, 0.12), (0, 0, 0.062), m.quilt, 0.05, cuts=9)
    for v in q.data.vertices:
        if abs(v.co.z) > 0.03:
            v.co.z *= 1.0 - 0.28 * (math.cos(v.co.x * 21) * math.cos(v.co.y * 20)) ** 8
    for z in (0.03, 0.095):
        tube([(-0.43, -0.93, z), (0.43, -0.93, z), (0.44, 0.93, z), (-0.44, 0.93, z)], 0.006, m.white, True, False)
    for i in range(4):
        for j in range(8):
            lathe([(0, 0.004), (0.01, 0.002), (0.012, 0)], m.white, (-0.33 + i * 0.22, -0.82 + j * 0.234, 0.112), steps=16)


def brolly_open(m):
    """An open umbrella that hangs from its tip, eight panels between thin ribs."""
    n, rows, r = 8, 6, 0.46
    verts, faces = [(0, 0, -0.03)], []
    for j in range(1, rows + 1):
        t = j / rows
        for i in range(n * 4):
            a = i * TAU / (n * 4)
            sagging = 1 - 0.075 * t * math.sin((i % 4) / 4 * math.pi)
            verts.append((math.cos(a) * r * t * sagging, math.sin(a) * r * t * sagging, -0.03 - 0.2 * t ** 2.1 + 0.012 * math.sin((i % 4) / 4 * math.pi) * t))
    w = n * 4
    faces += [(0, 1 + i, 1 + (i + 1) % w) for i in range(w)]
    for j in range(rows - 1):
        faces += [(1 + j * w + i, 1 + (j + 1) * w + i, 1 + (j + 1) * w + (i + 1) % w, 1 + j * w + (i + 1) % w) for i in range(w)]
    me = bpy.data.meshes.new("panels")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    own(me, "panels", m.quilt)
    for i in range(n):
        a = i * TAU / n
        x, y = math.cos(a), math.sin(a)
        for q in range(4):
            t, u = q / 4, (q + 1) / 4
            thin((x * r * t, y * r * t, -0.036 - 0.2 * t ** 2.1), (x * r * u, y * r * u, -0.036 - 0.2 * u ** 2.1), 0.0026, m.steel)
        thin((0, 0, -0.3), (x * r * 0.5, y * r * 0.5, -0.09), 0.0022, m.steel)
        lathe([(0, 0.008), (0.005, 0.004), (0.004, -0.008), (0, -0.01)], m.black, (x * r, y * r, -0.23), steps=12)
    rod(0.006, (0, 0, 0), (0, 0, -0.62), m.steel, 20)
    tube([(0, 0, -0.6), (0, 0, -0.72), (0.02, 0, -0.76), (0.055, 0, -0.76), (0.07, 0, -0.73)], 0.011, m.wood)


def brolly_shut(m):
    """A closed umbrella that hangs by its hooked handle."""
    tube([(0.035, 0, -0.045), (0.03, 0, -0.012), (0.0, 0, 0.0), (-0.03, 0, -0.012), (-0.035, 0, -0.05), (-0.03, 0, -0.16)], 0.011, m.wood)
    rod(0.006, (-0.03, 0, -0.14), (-0.03, 0, -0.86), m.steel, 20)
    lathe([(0.012, 0), (0.026, -0.05), (0.04, -0.2), (0.034, -0.42), (0.014, -0.58), (0.007, -0.62)], m.quilt, (-0.03, 0, -0.18), steps=66, wobble=lambda a, z: 0.22 * math.sin(a * 8 + z * 6))
    ring(0.034, 0.005, m.quilt, (-0.03, 0, -0.32), steps=36)


def star(m):
    """A folded paper star with five points; the lamp inside is the game's."""
    verts = [(0, -0.055, 0), (0, 0.055, 0)]
    for k in range(10):
        a, q = k * TAU / 10, 0.25 if k % 2 == 0 else 0.1
        verts.append((math.sin(a) * q, 0, math.cos(a) * q))
    faces = [f for k in range(10) for f in ((0, 2 + k, 2 + (k + 1) % 10), (1, 2 + (k + 1) % 10, 2 + k))]
    me = bpy.data.meshes.new("star")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    ob = own(me, "star", m.quilt, smooth=False)
    ob.location.z = -0.3
    for k in range(10):
        a, q = k * TAU / 10, 0.25 if k % 2 == 0 else 0.1
        for s in (-1, 1):
            thin((0, s * 0.056, -0.3), (math.sin(a) * q, 0, -0.3 + math.cos(a) * q), 0.0016, m.gold)
    for k in range(5):
        a = k * TAU / 5 + math.pi / 5
        for s in (-1, 1):
            lathe([(0, 0.003), (0.014, 0.002), (0.017, 0)], m.white, (math.sin(a) * 0.055, s * 0.026, -0.3 + math.cos(a) * 0.055), (s * 72, 0, 0), steps=16)
    thin((0, 0, 0), (0, 0, -0.06), 0.002, m.white)
    for e in (-1, 0, 1):
        thin((math.sin(math.pi) * 0.1, 0, -0.4), (e * 0.025, 0, -0.52), 0.002, m.gold)


def cage(m):
    """A domed cage with a green parrot on its perch."""
    n, r = 22, 0.155
    lathe([(0, 0), (r + 0.012, 0), (r + 0.012, 0.03), (r, 0.032), (0, 0.032)], m.brass, (0, 0, -0.55), steps=60)
    for z in (-0.38, -0.24):
        ring(r, 0.0026, m.brass, (0, 0, z), steps=56)
    for k in range(n):
        a = k * TAU / n
        x, y = math.cos(a), math.sin(a)
        thin((x * r, y * r, -0.52), (x * r, y * r, -0.24), 0.0022, m.brass)
        for i in range(5):
            b, c = i * math.pi / 10, (i + 1) * math.pi / 10
            thin((x * r * math.cos(b), y * r * math.cos(b), -0.24 + math.sin(b) * 0.17), (x * r * math.cos(c), y * r * math.cos(c), -0.24 + math.sin(c) * 0.17), 0.0022, m.brass)
    ring(0.024, 0.003, m.brass, (0, 0, -0.045), (90, 0, 0), steps=30)
    rod(0.006, (-r, 0, -0.42), (r, 0, -0.42), m.wood, 20)
    body = rounded(0.042, m.plume, (0.02, 0, -0.355), 0.85, 0.85, 1.45, 12, 44)
    body.rotation_euler = (0.25, 0, 0)
    rounded(0.028, m.plume, (0.02, -0.02, -0.285), n=12, steps=40)
    lathe([(0, -0.02), (0.007, -0.012), (0.011, 0.004), (0, 0.012)], m.beak, (0.02, -0.049, -0.288), (30, 0, 0), steps=24)
    ring(0.0265, 0.0035, m.beak, (0.02, -0.014, -0.306), (24, 0, 0), steps=34)
    tube([(0.02, 0.02, -0.4), (0.02, 0.04, -0.47), (0.02, 0.05, -0.51)], 0, m.plume, flat=(0.012, 0.003))
    for s in (-1, 1):
        lathe([(0, 0.0015), (0.004, 0.001), (0.0045, 0)], m.jet, (0.02 + s * 0.024, -0.034, -0.28), (0, s * 70, 0), steps=14)
        q = rounded(0.03, m.plume, (0.02 + s * 0.03, 0.008, -0.365), 0.32, 0.8, 1.6, 10, 30)
        q.rotation_euler = (0.3, 0, 0)
    for x in (-0.1, 0.1):
        lathe([(0, 0.004), (0.022, 0.004), (0.026, 0.03), (0.03, 0.03), (0.028, 0)], m.steel, (x, -0.06, -0.515), steps=30)


def harmonium(m):
    """The box organ of every singing evening: keys in front, bellows behind."""
    w, d = 0.56, 0.26
    box((w, d, 0.13), (0, 0, 0.066), m.wood, 0.006)
    box((w + 0.02, d + 0.02, 0.014), (0, 0, 0.007), m.pale, 0.004)
    box((w - 0.02, 0.11, 0.07), (0, 0.06, 0.165), m.wood, 0.006)
    box((w - 0.06, 0.105, 0.014), (0, -0.065, 0.136), m.pale, 0.002)
    n = 21
    a = (w - 0.08) / n
    for i in range(n):
        x = -w / 2 + 0.04 + (i + 0.5) * a
        box((a - 0.0015, 0.1, 0.011), (x, -0.07, 0.148), m.ivory, 0.0015)
        if i % 7 not in (2, 6) and i < n - 1:
            box((a * 0.55, 0.062, 0.013), (x + a / 2, -0.05, 0.156), m.jet, 0.002)
    for i in range(7):
        x = -0.21 + i * 0.07
        lathe([(0, 0.018), (0.008, 0.016), (0.009, 0.004), (0.005, 0)], m.ivory, (x, 0.003, 0.162), (90, 0, 0), steps=24)
    for k in range(7):
        t = k / 6
        box((w - 0.05, 0.014, 0.16 + 0.05 * t), (0, 0.13 + k * 0.012, 0.13 + 0.02 * t), m.red if k % 2 else m.jet, 0.001, (-8 * t, 0, 0))
    box((w - 0.03, 0.014, 0.23), (0, 0.222, 0.145), m.wood, 0.005, (-10, 0, 0))
    for s in (-1, 1):
        tube([(s * (w / 2 + 0.004), -0.05, 0.07), (s * (w / 2 + 0.03), -0.03, 0.08), (s * (w / 2 + 0.03), 0.04, 0.08), (s * (w / 2 + 0.004), 0.06, 0.07)], 0.005, m.brass)
        for y in (-0.118, 0.118):
            box((0.03, 0.03, 0.03), (s * (w / 2 - 0.01), y, 0.12), m.brass, 0.004)


def tabla(m):
    """A pair of hand drums on their rings."""
    for x, r, h, mat in ((-0.15, 0.13, 0.24, m.steel), (0.15, 0.085, 0.27, m.wood)):
        ring(r * 0.8, 0.022, m.red, (x, 0, 0.022), steps=50)
        shape = [(0, 0.02), (r * 0.6, 0.025), (r * 0.98, h * 0.42), (r * 1.02, h * 0.75), (r * 0.95, h)] if x < 0 else [(0, 0.02), (r * 0.95, 0.025), (r * 1.12, h * 0.4), (r, h)]
        lathe(shape, mat, (x, 0, 0), steps=70)
        lathe([(r * 1.0, h - 0.012), (r * 1.03, h - 0.002), (r * 0.97, h + 0.007), (r * 0.7, h + 0.004), (0, h + 0.004)], m.leatherish, (x, 0, 0), steps=70)
        lathe([(0, 0.004), (r * 0.36, 0.003), (r * 0.4, 0)], m.jet, (x + (0.03 if x < 0 else 0), 0, h + 0.003), steps=44)
        for k in range(16):
            a = k * TAU / 16
            b = a + TAU / 32
            thin((x + math.cos(a) * r * 1.03, math.sin(a) * r * 1.03, h - 0.01), (x + math.cos(b) * r * 0.86, math.sin(b) * r * 0.86, 0.06), 0.0035, m.leatherish)
        if x > 0:
            for k in range(8):
                a = k * TAU / 8
                rod(0.012, (x + math.cos(a) * r * 1.13 - math.sin(a) * 0.024, math.sin(a) * r * 1.13 + math.cos(a) * 0.024, h * 0.44), (x + math.cos(a) * r * 1.13 + math.sin(a) * 0.024, math.sin(a) * r * 1.13 - math.cos(a) * 0.024, h * 0.44), m.pale, 16)


def dholak(m):
    """A barrel drum laced with cord, lying across; it hangs from the origin by its strap."""
    n = 14
    lathe([(0.085 + 0.045 * math.sin(k / n * math.pi), -0.23 + 0.46 * k / n) for k in range(n + 1)], m.wood, (0, 0, -0.32), (0, 90, 0), steps=70)
    for s in (-1, 1):
        lathe([(0, 0.006), (0.08, 0.004), (0.094, 0), (0.094, -0.022), (0.086, -0.022)], m.leatherish, (s * 0.23, 0, -0.32), (0, s * 90, 0), steps=60)
        lathe([(0, 0.0075), (0.034, 0.0065), (0.038, 0.004)], m.jet, (s * 0.231, 0, -0.32), (0, s * 90, 0), steps=40)
        tube([(s * 0.18, 0, -0.21), (s * 0.12, 0, -0.1), (0, 0, 0)], 0, m.red, flat=(0.014, 0.002))
    for k in range(12):
        for e, f in ((0, 0.5), (0.5, 1)):
            a, b = (k + e) * TAU / 12, (k + f) * TAU / 12
            x = -0.215 if e == 0 else 0.0
            thin((x, math.cos(a) * (0.094 if e == 0 else 0.133), -0.32 + math.sin(a) * (0.094 if e == 0 else 0.133)), (x + 0.215, math.cos(b) * (0.133 if e == 0 else 0.094), -0.32 + math.sin(b) * (0.133 if e == 0 else 0.094)), 0.0028, m.rope)


def carrom(m):
    """The carrom board, 0.74 square, lying, with its men in the middle."""
    w = 0.74
    box((w - 0.06, w - 0.06, 0.012), (0, 0, 0.02), m.pale, 0.001)
    for s in (-1, 1):
        box((w, 0.045, 0.046), (0, s * (w / 2 - 0.022), 0.023), m.wood, 0.006)
        box((0.045, w - 0.09, 0.046), (s * (w / 2 - 0.022), 0, 0.023), m.wood, 0.006)
        for t in (-1, 1):
            disc(0.026, (s * 0.297, t * 0.297, 0.0268), m.jet, (0, 0, 0), steps=34)
        for q in (0.2, 0.235):
            box((0.46, 0.0025, 0.0008), (0, s * q, 0.0265), m.jet, 0)
            box((0.0025, 0.46, 0.0008), (s * q, 0, 0.0265), m.jet, 0)
        for t in (-1, 1):
            disc(0.017, (s * 0.2175, t * 0.23, 0.0269), m.red, (0, 0, 0), steps=30)
            thin((s * 0.1, t * 0.1, 0.0266), (s * 0.255, t * 0.255, 0.0266), 0.0011, m.jet)
    for q in (0.085, 0.078):
        ring(q, 0.0012, m.jet if q > 0.08 else m.red, (0, 0, 0.0264), steps=60)
    for i in range(19):
        k = 0 if i == 0 else (1 if i < 7 else 2)
        a = i * TAU / (6 if k == 1 else 12) + 0.2 * k
        q = 0.032 * k
        lathe([(0, 0), (0.014, 0), (0.0155, 0.002), (0.0155, 0.006), (0.014, 0.008), (0, 0.0075)], m.red if i == 0 else m.ivory if i % 2 else m.jet, (math.cos(a) * q, math.sin(a) * q, 0.0262), steps=30)
    lathe([(0, 0), (0.019, 0), (0.0205, 0.003), (0.0205, 0.008), (0.018, 0.0105), (0, 0.01)], m.ivory, (0.06, -0.218, 0.0262), steps=36)


def trunk(m):
    """The tin trunk that keeps the winter things."""
    w, d, h = 0.8, 0.46, 0.4
    box((w, d, h * 0.72), (0, 0, h * 0.36), m.paint, 0.012)
    box((w + 0.012, d + 0.012, h * 0.26), (0, 0, h * 0.86), m.paint, 0.018)
    box((w + 0.016, d + 0.016, 0.012), (0, 0, h * 0.735), m.steel, 0.003)
    for x in (-0.24, 0.24):
        box((0.045, 0.006, h * 0.68), (x, -d / 2 - 0.002, h * 0.36), m.steel, 0.002)
        box((0.05, 0.016, 0.1), (x, -d / 2 - 0.012, h * 0.72), m.brass, 0.005)
        lathe([(0, 0.006), (0.012, 0.005), (0.014, 0)], m.brass, (x, -d / 2 - 0.02, h * 0.66), (90, 0, 0), steps=24)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for z in (0.03, h * 0.955):
                box((0.07, 0.07, 0.055), (sx * (w / 2 - 0.027), sy * (d / 2 - 0.027), z), m.steel, 0.012)
        tube([(sx * (w / 2 + 0.004), -0.07, h * 0.46), (sx * (w / 2 + 0.03), -0.06, h * 0.42), (sx * (w / 2 + 0.03), 0.06, h * 0.42), (sx * (w / 2 + 0.004), 0.07, h * 0.46)], 0.007, m.iron)


def inverter(m):
    """The battery on its trolley with the inverter on top, for the hours without current."""
    box((0.56, 0.3, 0.05), (0, 0, 0.1), m.iron, 0.01)
    for x in (-0.22, 0.22):
        for y in (-0.11, 0.11):
            lathe([(0, -0.015), (0.03, -0.015), (0.034, 0), (0.03, 0.015), (0, 0.015)], m.rubber, (x, y, 0.036), (0, 90, 0), steps=30)
    box((0.5, 0.22, 0.27), (0, 0, 0.26), m.dark, 0.012)
    box((0.51, 0.23, 0.05), (0, 0, 0.405), m.red, 0.012)
    for i in range(6):
        lathe([(0, 0), (0.02, 0), (0.018, 0.016), (0, 0.018)], m.white, (-0.17 + i * 0.068, -0.05, 0.43), steps=30)
    box((0.3, 0.003, 0.12), (0, -0.112, 0.27), m.plastic, 0.001)
    for s in (-1, 1):
        rod(0.012, (s * 0.22, 0.06, 0.42), (s * 0.22, 0.06, 0.45), m.bright, 20)
        tube([(s * 0.22, 0.06, 0.45), (s * 0.26, 0.09, 0.5), (s * 0.16, 0.13, 0.56), (s * 0.08, 0.1, 0.6)], 0.006, m.red if s > 0 else m.black)
    box((0.42, 0.24, 0.16), (0, 0.0, 0.54), m.white, 0.022)
    box((0.3, 0.004, 0.06), (0, -0.121, 0.56), m.dark, 0.001)
    for i, c in enumerate((m.green, m.green, m.red)):
        lathe([(0, 0.003), (0.004, 0.002), (0.005, 0)], c, (-0.09 + i * 0.03, -0.124, 0.56), (90, 0, 0), steps=16)
    for k in range(6):
        box((0.004, 0.12, 0.05), (0.211, 0, 0.51 + k * 0.0 + 0.012 * k), m.dark, 0.001)


def purifier(m):
    """The steel water filter in two parts with its tap."""
    for z, h in ((0.0, 0.3), (0.31, 0.26)):
        lathe([(0, z + 0.006), (0.12, z), (0.128, z + 0.01), (0.128, z + h - 0.012), (0.134, z + h - 0.006), (0.13, z + h), (0.122, z + h)], m.bright, steps=80)
    lathe([(0.134, 0.57), (0.13, 0.584), (0.1, 0.6), (0.03, 0.612), (0.014, 0.616), (0.014, 0.63), (0.022, 0.638), (0, 0.65)], m.bright, steps=80)
    rod(0.012, (0, -0.128, 0.05), (0, -0.17, 0.05), m.steel, 24)
    tube([(0, -0.165, 0.052), (0, -0.182, 0.045), (0, -0.184, 0.02)], 0.009, m.steel)
    box((0.045, 0.01, 0.012), (0, -0.165, 0.074), m.red, 0.004)
    box((0.09, 0.002, 0.05), (0, -0.1285, 0.17), m.blue, 0.0005)


def heater(m):
    """A bar heater in a bright bowl; the glow is the game's."""
    box((0.5, 0.14, 0.035), (0, 0, 0.03), m.paint, 0.012)
    box((0.5, 0.03, 0.26), (0, 0.055, 0.17), m.paint, 0.012)
    verts, faces = [], []
    for j in range(2):
        for i in range(13):
            a = math.pi * (0.1 + 0.8 * i / 12)
            verts.append((-0.22 + j * 0.44, 0.04 - math.sin(a) * 0.055 + 0.0, 0.17 - math.cos(a) * 0.1))
    faces = [(i, i + 1, 14 + i, 13 + i) for i in range(12)]
    me = bpy.data.meshes.new("bowl")
    me.from_pydata([(x, 0.075 - y, z) for x, y, z in verts], [], faces)
    me.uv_layers.new(name="UVMap")
    own(me, "bowl", m.reflect)
    for z in (0.13, 0.21):
        rod(0.011, (-0.2, 0.0, z), (0.2, 0.0, z), m.ivory, 24)
        for k in range(26):
            ring(0.0118, 0.0014, m.fire, (-0.19 + k * 0.0152, 0, z), (0, 90, 0), steps=18)
    for k in range(9):
        thin((-0.23 + k * 0.0575, -0.03, 0.055), (-0.23 + k * 0.0575, -0.03, 0.29), 0.0022, m.bright)
    for z in (0.055, 0.29):
        thin((-0.23, -0.03, z), (0.23, -0.03, z), 0.003, m.bright)
    for s in (-1, 1):
        box((0.02, 0.09, 0.26), (s * 0.245, 0.015, 0.17), m.paint, 0.006)


def aircon(m):
    """The indoor part of a split air conditioner; its back at y = 0, its middle at the origin."""
    box((0.86, 0.2, 0.26), (0, -0.1, 0.0), m.white, 0.045)
    box((0.8, 0.02, 0.012), (0, -0.2, -0.045), m.dark, 0.002)
    box((0.78, 0.09, 0.01), (0, -0.165, -0.118), m.cream, 0.004, (-28, 0, 0))
    for k in range(5):
        box((0.76, 0.1, 0.003), (0, -0.1, 0.127 + k * 0.0002), m.dark, 0.0, (0, 0, 0)) if k == 0 else box((0.76, 0.006, 0.006), (0, -0.15 + k * 0.022, 0.131), m.white, 0.001)
    box((0.06, 0.003, 0.014), (0.32, -0.2015, 0.02), m.green, 0.0005)
    tube([(0.4, -0.05, -0.1), (0.42, -0.03, -0.2), (0.42, -0.02, -0.34)], 0.018, m.white)


def dispenser(m):
    """The upturned water jar on its stand."""
    box((0.32, 0.32, 0.9), (0, 0, 0.46), m.white, 0.02)
    box((0.26, 0.03, 0.2), (0, -0.152, 0.72), m.dark, 0.01)
    box((0.24, 0.1, 0.02), (0, -0.19, 0.62), m.cream, 0.006)
    for x, c in ((-0.06, m.blue), (0.06, m.red)):
        box((0.028, 0.05, 0.03), (x, -0.185, 0.78), c, 0.006)
        rod(0.007, (x, -0.2, 0.765), (x, -0.2, 0.745), m.white, 14)
    box((0.26, 0.004, 0.36), (0, -0.162, 0.32), m.cream, 0.004)
    water = plain("water", "#6fa8c9", 0.05)
    lathe([(0.03, 0.9), (0.035, 0.93), (0.13, 0.98), (0.138, 1.0), (0.138, 1.08), (0.132, 1.09), (0.138, 1.1), (0.138, 1.2), (0.132, 1.21), (0.138, 1.22), (0.136, 1.28), (0.1, 1.31), (0, 1.3)], water, steps=70)


def kite(m):
    """A paper kite with its bow and tail, flat against the wall; its middle at the origin."""
    a = 0.26
    me = bpy.data.meshes.new("kite")
    n = 8
    verts = [((i - j) / n * a, -0.012 - 0.03 * (1 - (abs(i - j) / n) ** 2), ((i + j) / n - 1) * a) for j in range(n + 1) for i in range(n + 1)]
    me.from_pydata(verts, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
    me.uv_layers.new(name="UVMap")
    own(me, "kite", m.quilt)
    me.materials.append(m.gold)
    for p in me.polygons:
        i, j = p.index % n, p.index // n
        p.material_index = 1 if (i >= n // 2) == (j >= n // 2) and (i + j) % 7 in (0, 6) else 0
    rod(0.0028, (0, -0.045, -a), (0, -0.045, a), m.reed, 9)
    tube([(-a, -0.013, 0), (-a * 0.5, -0.04, a * 0.3), (0, -0.046, a * 0.38), (a * 0.5, -0.04, a * 0.3), (a, -0.013, 0)], 0.0028, m.reed)
    for k in range(6):
        q = box((0.05, 0.002, 0.03), (0.012 * math.sin(k * 1.7), -0.02, -a - 0.04 - k * 0.055), m.gold if k % 2 else m.quilt, 0, (0, 40 * math.cos(k * 2.0), 0))
        q.name = "tail"
    thin((0, -0.02, -a), (0.0, -0.02, -a - 0.34), 0.0015, m.white)


def handfan(m):
    """A palm-leaf hand fan, flat against the wall, its handle down; hangs at the origin."""
    n = 30
    verts, faces = [(0, -0.012, -0.06)], []
    for i in range(n + 1):
        a = -0.35 + (math.pi + 0.7) * i / n
        verts.append((math.cos(a) * 0.155, -0.012 - 0.006 * (i % 2), -0.1 + math.sin(a) * 0.14))
    faces = [(0, 1 + i, 2 + i) for i in range(n)]
    me = bpy.data.meshes.new("leaf")
    me.from_pydata([(x, y, z - 0.05) for x, y, z in verts], [], [f[::-1] for f in faces])
    me.uv_layers.new(name="UVMap")
    own(me, "leaf", m.cane, smooth=False)
    tube([(math.cos(-0.35 + (math.pi + 0.7) * i / 12) * 0.156, -0.016, -0.15 + math.sin(-0.35 + (math.pi + 0.7) * i / 12) * 0.141) for i in range(13)], 0.005, m.red)
    rod(0.008, (0, -0.018, -0.02), (0, -0.018, -0.42), m.reed, 16)


def hamper(m):
    """A deep woven basket with a rim and two ears; tinted cane."""
    r, h, rows = 0.17, 0.2, 11
    for k in range(rows):
        t = k / (rows - 1)
        ring(r * (0.72 + 0.28 * t), 0.0095, m.cane if k % 3 else m.reed, (0, 0, 0.01 + h * t), steps=64)
    for k in range(24):
        a = k * TAU / 24
        x, y = math.cos(a), math.sin(a)
        tube([(x * r * 0.73, y * r * 0.73, 0.004), (x * r * 0.88, y * r * 0.88, h * 0.5), (x * r * 1.02, y * r * 1.02, h + 0.004)], 0, m.reed, flat=(0.007, 0.002))
    disc(r * 0.72, (0, 0, 0.012), m.reed, (0, 0, 0), steps=40)
    ring(r * 1.02, 0.013, m.reed, (0, 0, h + 0.006), steps=70)
    for s in (-1, 1):
        tube([(s * r * 1.0, -0.06, h), (s * r * 1.12, -0.04, h + 0.055), (s * r * 1.12, 0.04, h + 0.055), (s * r * 1.0, 0.06, h)], 0.008, m.reed)


def gramophone(m):
    """The old horn gramophone."""
    box((0.36, 0.34, 0.14), (0, 0, 0.09), m.wood, 0.008)
    for z, w in ((0.012, 0.41), (0.165, 0.385)):
        box((w, w - 0.02, 0.022), (0, 0, z), m.wood, 0.008)
    lathe([(0, 0.01), (0.135, 0.01), (0.138, 0.004), (0.138, 0)], m.jet, (0.0, -0.02, 0.178), steps=70)
    for q in (0.06, 0.08, 0.1, 0.12):
        ring(q, 0.0008, m.dark, (0, -0.02, 0.1885), steps=60)
    lathe([(0, 0.0125), (0.04, 0.0115), (0.042, 0.01)], m.red, (0, -0.02, 0.178), steps=40)
    lathe([(0, 0), (0.02, 0), (0.02, 0.24), (0.014, 0.25), (0, 0.25)], m.brass, (0.0, 0.145, 0.17), steps=30)
    tube([(0.0, 0.145, 0.41), (0.0, 0.1, 0.45), (0.02, 0.03, 0.36), (0.07, -0.04, 0.24), (0.075, -0.05, 0.205)], 0.012, m.brass)
    lathe([(0, -0.01), (0.028, -0.01), (0.028, 0.01), (0, 0.01)], m.brass, (0.075, -0.052, 0.21), (0, 78, 0), steps=34)
    n = 12
    lathe([(0.014 + 0.19 * (k / n) ** 2.4, 0.34 * k / n) for k in range(n + 1)] + [(0.212, 0.335), (0.2, 0.33)], m.brass, (0.0, 0.14, 0.41), (52, 0, -14), steps=84, wobble=lambda a, z: 0.035 * abs(math.sin(a * 4)) * (z / 0.34) ** 2)
    tube([(0.19, 0, 0.09), (0.235, 0, 0.09), (0.235, 0.0, 0.04), (0.265, 0, 0.04)], 0.006, m.steel)


def typewriter(m):
    """A portable typewriter with a sheet in it."""
    box((0.33, 0.3, 0.05), (0, 0.0, 0.03), m.paint, 0.016)
    box((0.33, 0.13, 0.09), (0, 0.085, 0.09), m.paint, 0.02)
    box((0.3, 0.1, 0.025), (0, 0.0, 0.078), m.paint, 0.01, (-24, 0, 0))
    rod(0.021, (-0.19, 0.09, 0.158), (0.19, 0.09, 0.158), m.jet, 44)
    for s in (-1, 1):
        lathe([(0, -0.012), (0.024, -0.012), (0.024, 0.012), (0, 0.012)], m.jet, (s * 0.2, 0.09, 0.158), (0, 90, 0), steps=30)
        lathe([(0, 0.004), (0.034, 0.003), (0.038, 0), (0.038, -0.008)], m.steel, (s * 0.08, 0.055, 0.142), steps=36)
    tube([(-0.2, 0.08, 0.17), (-0.225, 0.02, 0.18), (-0.225, -0.02, 0.185)], 0.004, m.bright)
    card(0.2, 0.2, (0, 0.118, 0.26), m.page, (-12, 0, 0), 4)
    for i in range(5):
        box((0.14 - (i % 2) * 0.03, 0.0012, 0.003), (-0.01 - (i % 2) * 0.012, 0.112 + i * 0.0022, 0.318 - i * 0.014), m.jet, 0, (-12, 0, 0))
    for j in range(4):
        for i in range(10):
            x, y, z = (i - 4.5) * 0.026 + j * 0.006, -0.03 - j * 0.026, 0.078 - j * 0.008
            lathe([(0, 0.004), (0.0085, 0.0035), (0.0095, 0), (0.0085, -0.002)], m.ivory if (i + j) % 11 else m.red, (x, y, z), steps=18)
            thin((x, y, z), (x, y + 0.012, z - 0.022), 0.0016, m.steel)
    box((0.13, 0.014, 0.008), (0, -0.142, 0.05), m.jet, 0.003)


def trophy(m):
    lathe([(0, 0), (0.055, 0), (0.055, 0.045), (0.048, 0.05), (0, 0.05)], m.jet, steps=40)
    lathe([(0.03, 0.05), (0.014, 0.075), (0.012, 0.12), (0.02, 0.135), (0.05, 0.16), (0.068, 0.21), (0.072, 0.27), (0.076, 0.274), (0.068, 0.272), (0.05, 0.18), (0, 0.16)], m.brass, steps=60)
    for s in (-1, 1):
        tube([(s * 0.066, 0, 0.255), (s * 0.115, 0, 0.26), (s * 0.115, 0, 0.21), (s * 0.055, 0, 0.175)], 0.006, m.brass)
    box((0.06, 0.003, 0.022), (0, -0.0555, 0.024), m.brass, 0.0005)


def rocker(m):
    """A wooden rocking horse; it looks to +x."""
    body = rounded(0.12, m.paint, (0, 0, 0.42), 1.75, 0.8, 0.86, 14, 50)
    body.name = "body"
    neck = rounded(0.075, m.paint, (0.2, 0, 0.56), 0.9, 0.62, 1.9, 12, 40)
    neck.rotation_euler = (0, 0.55, 0)
    head = rounded(0.06, m.paint, (0.3, 0, 0.67), 1.75, 0.68, 0.85, 12, 40)
    head.rotation_euler = (0, 0.55, 0)
    for s in (-1, 1):
        for x, e in ((0.16, 0.13), (-0.16, -0.13)):
            tube([(x, s * 0.06, 0.38), (x + e * 0.4, s * 0.075, 0.24), (x + e, s * 0.09, 0.1)], 0.021, m.paint)
        tube([(0.42, s * 0.1, 0.13), (0.3, s * 0.1, 0.07), (0, s * 0.1, 0.028), (-0.3, s * 0.1, 0.07), (-0.42, s * 0.1, 0.13)], 0, m.wood, flat=(0.014, 0.022))
        lathe([(0, 0.02), (0.012, 0.014), (0.016, 0)], m.paint, (0.27, s * 0.03, 0.735), (s * -14, 14, 0), steps=16)
        lathe([(0, 0.003), (0.008, 0.002), (0.009, 0)], m.jet, (0.32, s * 0.04, 0.68), (s * -90, 0, 0), steps=18)
        rod(0.011, (0.25, 0, 0.6), (0.25, s * 0.1, 0.6), m.wood, 16)
    for x in (-0.24, 0.24):
        box((0.04, 0.23, 0.018), (x, 0, 0.082), m.wood, 0.004)
    for k in range(7):
        t = k / 6
        q = rounded(0.026, m.rope, (0.16 + 0.12 * t - 0.02, 0, 0.55 + 0.19 * t), 0.7, 0.7, 1.4, 8, 20)
        q.rotation_euler = (0, 0.6, 0)
    tube([(-0.2, 0, 0.46), (-0.28, 0, 0.44), (-0.31, 0, 0.32), (-0.29, 0, 0.24)], 0.022, m.rope)
    box((0.2, 0.18, 0.02), (-0.01, 0, 0.525), m.red, 0.009)
    box((0.05, 0.16, 0.05), (-0.1, 0, 0.545), m.red, 0.015)
    ring(0.09, 0.005, m.red, (0.185, 0, 0.53), (0, 118, 0), steps=40)


def ironing(m):
    """An ironing table with a cloth on it."""
    out = [(-0.52, -0.17), (0.28, -0.17), (0.44, -0.12), (0.52, 0), (0.44, 0.12), (0.28, 0.17), (-0.52, 0.17)]
    kit.slab(out, [], 0.036, m.quilt, (0, 0, 0.87), (0, 0, 0), 0.012)
    kit.slab([(x * 0.98, y * 0.96) for x, y in out], [], 0.012, m.steel, (0, 0, 0.845), (0, 0, 0), 0.002)
    for s in (-1, 1):
        rod(0.012, (-0.4 * s, 0.03 * s - 0.1, 0.02), (0.3 * s, 0.03 * s - 0.1, 0.84), m.iron, 18)
        rod(0.012, (-0.4 * s, 0.03 * s + 0.1, 0.02), (0.3 * s, 0.03 * s + 0.1, 0.84), m.iron, 18)
        rod(0.013, (-0.4 * s, -0.2, 0.014), (-0.4 * s, 0.2, 0.014), m.iron, 18)


def cane_shade(m):
    """A woven lampshade on its flex; the lamp is the game's."""
    rod(0.0035, (0, 0, 0), (0, 0, -0.36), m.jet, 10)
    lathe([(0, 0), (0.02, 0), (0.022, -0.05), (0, -0.06)], m.jet, (0, 0, -0.34), steps=26)
    n = 13
    for k in range(n):
        t = k / (n - 1)
        ring(0.05 + 0.15 * math.sin(t * math.pi * 0.56), 0.0062, m.cane if k % 4 else m.reed, (0, 0, -0.36 - 0.17 * t), steps=66)
    for k in range(20):
        a = k * TAU / 20
        thin((math.cos(a) * 0.05, math.sin(a) * 0.05, -0.36), (math.cos(a) * 0.165, math.sin(a) * 0.165, -0.43), 0.003, m.reed)
        thin((math.cos(a) * 0.165, math.sin(a) * 0.165, -0.43), (math.cos(a) * 0.2, math.sin(a) * 0.2, -0.53), 0.003, m.reed)


def cloth_shade(m):
    """A pleated cloth lampshade on its flex."""
    rod(0.0035, (0, 0, 0), (0, 0, -0.36), m.jet, 10)
    lathe([(0.09, 0), (0.18, -0.2)], m.quilt, (0, 0, -0.33), steps=84, wobble=lambda a, z: 0.02 * math.sin(a * 30))
    for r, z in ((0.09, -0.33), (0.18, -0.53)):
        ring(r, 0.005, m.gold, (0, 0, z), steps=70)
    for k in range(3):
        a = k * TAU / 3
        thin((0, 0, -0.34), (math.cos(a) * 0.09, math.sin(a) * 0.09, -0.33), 0.002, m.brass)


def coconut(m):
    rounded(0.075, m.husk, (0, 0, 0.082), 0.95, 0.95, 1.12, 12, 44)
    for k in range(4):
        a = k * TAU / 4
        q = rounded(0.022, m.shell, (math.cos(a) * 0.018, math.sin(a) * 0.018, 0.162), 1, 1, 0.35, 8, 20)
        q.rotation_euler = (0, 0.4, a)
    rounded(0.052, m.shell, (0.14, -0.03, 0.052), n=12, steps=44)
    tube([(0.14, -0.03, 0.1), (0.143, -0.03, 0.125), (0.15, -0.032, 0.14)], 0.009, m.shell)


def pumpkin(m):
    lathe([(0, 0.02), (0.07, 0.0), (0.14, 0.03), (0.165, 0.09), (0.14, 0.155), (0.07, 0.178), (0.025, 0.166), (0, 0.16)], m.gourd, steps=90, wobble=lambda a, z: -0.09 * abs(math.cos(a * 5)) ** 6)
    tube([(0, 0, 0.158), (0.005, 0, 0.19), (0.025, 0, 0.215)], 0.013, m.leaf)


def dumbbells(m):
    for y, a in ((-0.07, 0.1), (0.09, -0.2)):
        c, s = math.cos(a), math.sin(a)
        rod(0.014, (-0.07 * c, y - 0.07 * s, 0.065), (0.07 * c, y + 0.07 * s, 0.065), m.bright, 24)
        for e in (-1, 1):
            lathe([(0, -0.03), (0.05, -0.03), (0.064, -0.018), (0.064, 0.018), (0.05, 0.03), (0, 0.03)], m.plastic, (e * 0.1 * c, y + e * 0.1 * s, 0.065), (0, 90, math.degrees(a)), steps=24)


def oilcan(m):
    """A one-litre pouring can of engine oil with a printed label."""
    box((0.115, 0.055, 0.2), (0, 0, 0.1), m.plastic, 0.012)
    box((0.09, 0.05, 0.03), (0.01, 0, 0.207), m.plastic, 0.01, (0, 10, 0))
    box((0.02, 0.03, 0.09), (-0.052, 0, 0.17), m.plastic, 0.007)
    lathe([(0, 0.03), (0.014, 0.03), (0.0155, 0)], m.jet, (0.034, 0, 0.21), (0, 10, 0), steps=26)
    box((0.095, 0.0565, 0.09), (0.004, 0, 0.085), m.white, 0.001)
    box((0.096, 0.0575, 0.034), (0.004, 0, 0.1), m.red, 0.0005)
    lathe([(0, 0.0005), (0.017, 0)], m.gold, (0.004, -0.0292, 0.1), (90, 0, 0), steps=24)


def charpai(m):
    """The rope cot with turned legs, 0.9 by 1.85, seat at 0.42."""
    w, d, z = 0.86, 1.8, 0.4
    for x in (-1, 1):
        for y in (-1, 1):
            lathe([(0, 0), (0.02, 0), (0.03, 0.08), (0.022, 0.14), (0.036, 0.24), (0.036, 0.42), (0.026, 0.45), (0, 0.46)], m.wood, (x * w / 2, y * d / 2, 0), steps=36)
        rod(0.024, (x * w / 2, -d / 2, z), (x * w / 2, d / 2, z), m.wood, 24)
    for y in (-1, 1):
        rod(0.024, (-w / 2, y * d / 2, z), (w / 2, y * d / 2, z), m.wood, 24)
    n, k = 13, 26
    for i in range(n):
        x = (i + 0.5) / n - 0.5
        tube([(x * (w - 0.04), -d / 2, z + 0.024), (x * (w - 0.04), 0, z - 0.035), (x * (w - 0.04), d / 2, z + 0.024)], 0, m.rope, flat=(0.02, 0.0035))
    for j in range(k):
        y = (j + 0.5) / k - 0.5
        dip = 0.055 * (1 - (2 * y) ** 2)
        tube([(-w / 2, y * (d - 0.05), z + 0.024), (0, y * (d - 0.05), z + 0.012 - dip), (w / 2, y * (d - 0.05), z + 0.024)], 0, m.rope if j % 4 else m.red, flat=(0.02, 0.0035))


def curtain(m):
    """A door curtain that hangs from its rod in folds: 0.95 wide, 2 high; the rod's middle at the origin."""
    nx, nz = 60, 6
    verts = [((i / nx - 0.5) * 0.95 * (1 + 0.04 * (j / nz)), -0.045 + 0.026 * math.sin(i / nx * math.pi * 15 + 0.4 * math.sin(j)) * (0.55 + 0.45 * j / nz), -0.02 - 2.0 * j / nz) for j in range(nz + 1) for i in range(nx + 1)]
    me = bpy.data.meshes.new("curtain")
    me.from_pydata(verts, [], [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(nz) for i in range(nx)])
    me.uv_layers.new(name="UVMap")
    own(me, "curtain", m.quilt)
    me.materials.append(m.zari)
    for p in me.polygons:
        p.material_index = 0
    rod(0.012, (-0.53, -0.045, 0), (0.53, -0.045, 0), m.brass, 24)
    for s in (-1, 1):
        rounded(0.024, m.brass, (s * 0.545, -0.045, 0), n=10, steps=26)
        box((0.02, 0.045, 0.02), (s * 0.5, -0.022, 0), m.brass, 0.003)
    for i in range(9):
        ring(0.019, 0.0024, m.brass, ((i / 8 - 0.5) * 0.9, -0.045, -0.006), (0, 90, 0), steps=24)


def pump(m):
    """A petrol dispenser that serves both sides, with meters, nozzles in their holsters and hanging hoses."""
    lcd, ink = plain("lcd", "#a9bfa0", 0.35), plain("digits", "#15180f", 0.6)
    box((0.9, 0.5, 0.1), (0, 0, 0.05), m.dark, 0.012)
    box((0.6, 0.42, 0.88), (-0.14, 0, 0.53), m.white, 0.02)
    box((0.58, 0.36, 0.52), (-0.14, 0, 1.22), m.white, 0.03)
    box((0.92, 0.46, 0.12), (0, 0, 1.55), m.paint, 0.035)
    box((0.26, 0.42, 1.44), (0.3, 0, 0.8), m.paint, 0.025)
    for s in (-1, 1):
        box((0.54, 0.012, 0.66), (-0.14, s * 0.212, 0.47), m.steel, 0.006)
        rod(0.012, (0.08, s * 0.214, 0.5), (0.08, s * 0.226, 0.5), m.bright, 20)
        for k in range(6):
            box((0.4, 0.008, 0.009), (-0.16, s * 0.219, 0.24 + k * 0.024), m.dark, 0.002)
        box((0.6, 0.012, 0.13), (-0.14, s * 0.213, 0.9), m.paint, 0.004)
        box((0.52, 0.014, 0.4), (-0.14, s * 0.182, 1.25), m.black, 0.012)
        for k, (w, n) in enumerate(((0.32, 6), (0.32, 6), (0.22, 4))):
            z = 1.375 - k * 0.095
            box((w, 0.006, 0.072), (-0.2, s * 0.189, z), lcd, 0.004)
            for i in range(n):
                x = -0.2 + s * (i - (n - 1) / 2) * 0.047
                for dx, dz, a, b in ((0, 0.024, 0.024, 0.006), (0, 0, 0.024, 0.006), (0, -0.024, 0.024, 0.006), (0.013, 0.012, 0.006, 0.02), (-0.013, -0.012, 0.006, 0.02), (0.013, -0.012, 0.006, 0.02))[: 6 - (i * 2 + k) % 3]:
                    box((a, 0.003, b), (x + dx, s * 0.1925, z + dz), ink, 0.0)
        for i in range(12):
            box((0.022, 0.008, 0.018), (0.05 + (i % 3) * 0.028, s * 0.19, 1.36 - (i // 3) * 0.026), m.cream, 0.003)
        box((0.15, 0.05, 0.3), (0.3, s * 0.222, 1.08), m.dark, 0.014)
        box((0.17, 0.02, 0.1), (0.3, s * 0.214, 1.32), m.white, 0.004)
        tube([(0.3, s * 0.262, 0.93), (0.3, s * 0.285, 1.02), (0.3, s * 0.275, 1.12), (0.3, s * 0.24, 1.18)], 0.018, m.jet)
        tube([(0.3, s * 0.3, 0.98), (0.3, s * 0.335, 1.04), (0.3, s * 0.32, 1.12), (0.3, s * 0.275, 1.15)], 0.006, m.bright)
        tube([(0.3, s * 0.24, 1.18), (0.3, s * 0.225, 1.2)], 0.012, m.bright)
        tube([(0.4, s * 0.1, 1.61), (0.405, s * 0.16, 1.72), (0.41, s * 0.29, 1.66), (0.42, s * 0.35, 1.3), (0.43, s * 0.36, 0.8), (0.4, s * 0.35, 0.42), (0.35, s * 0.34, 0.36), (0.31, s * 0.33, 0.46), (0.3, s * 0.3, 0.72), (0.3, s * 0.262, 0.93)], 0.013, m.jet)


SCANS = {
    # name in the game: scan, height, faces, turn, only the parts called so, bleached
    "elephant": ("carved_wooden_elephant", 0.3, 1900, 0, None, False),
    "horse": ("horse_statue_01", 0.32, 1600, 0, None, False),
    "chandelier": ("Chandelier_03", 0.72, 3800, 0, None, False),
    "chandelier-plain": ("Chandelier_01", 0.6, 2600, 0, None, False),
    "lamp-modern": ("modern_ceiling_lamp_01", 0.5, 1200, 0, None, True),
    "lantern-old": ("Lantern_01", 0.34, 1500, 0, None, False),
    "clock-mantel": ("mantel_clock_01", 0.32, 1500, 0, None, False),
    "phone-wall": ("vintage_telephone_wall_clock", 0.6, 2000, 0, None, False),
    "dartboard": ("dartboard", 0.45, 1000, 0, None, False),
    "chess": ("chess_set", 0.1, 3400, 0, None, False),
    "guitar": ("Ukulele_01", 0.86, 1500, 0, None, False),
    "genset": ("portable_generator", 0.52, 3400, 0, None, False),
    "wicker-deep": ("wicker_basket_02", 0.26, 1700, 0, None, False),
    "crate-wood": ("wooden_crate_02", 0.36, 900, 0, None, False),
    "dustbin": ("metal_trash_can", 0.42, 900, 0, None, False),
    "watering": ("watering_can_metal_01", 0.34, 1300, 0, None, False),
    "handtruck": ("hand_truck", 1.15, 2000, 0, None, False),
    "plant-tall": ("potted_plant_01", 1.05, 4200, 0, None, False),
    "plant-bushy": ("potted_plant_02", 0.62, 4200, 0, None, False),
    "diya-lamp": ("brass_diya_lantern", 0.4, 1700, 0, None, False),
    "candles": ("brass_candleholders", 0.3, 1500, 0, None, False),
    "projector": ("filmstrip_projector_8mm", 0.32, 1900, 0, None, False),
    "hat": ("fishermans_hat", 0.13, 900, 0, None, True),
    "charkha": ("spinning_wheel_01", 0.95, 2600, 0, None, False),
    "crutches": ("vintage_crutches_01", 1.2, 900, 0, None, False),
    "claypot-plant": ("planter_pot_clay", 0.3, 700, 0, None, False),
    "cctv": ("security_camera_01", 0.16, 900, 0, None, False),
    "gamepad": ("gamepad", 0.06, 900, 0, None, False),
}


BUILT = {
    "football": (football, 1.3), "beachball": (beachball, 1.0), "mattress": (mattress, 0.5), "brolly-open": (brolly_open, 0.7), "brolly-shut": (brolly_shut, 0.7), "star": (star, 0.8), "cage": (cage, 1.0), "harmonium": (harmonium, 1.1),
    "tabla": (tabla, 1.0), "dholak": (dholak, 1.0), "carrom": (carrom, 0.9), "trunk": (trunk, 0.7), "inverter": (inverter, 0.8), "purifier": (purifier, 0.8), "heater": (heater, 0.8), "aircon": (aircon, 0.6), "dispenser": (dispenser, 0.6),
    "kite": (kite, 0.7), "handfan": (handfan, 0.8), "hamper": (hamper, 0.8), "gramophone": (gramophone, 1.0), "typewriter": (typewriter, 1.1), "trophy": (trophy, 1.0), "rocker": (rocker, 0.7), "ironing": (ironing, 0.6), "shade-cane": (cane_shade, 0.7),
    "shade-cloth": (cloth_shade, 0.7), "coconut": (coconut, 1.0), "pumpkin": (pumpkin, 0.9), "dumbbells": (dumbbells, 0.9), "oil-litre": (oilcan, 1.4), "charpai": (charpai, 0.6), "curtain": (curtain, 0.4), "pump": (pump, 0.75),
}


def make(out, px=4096, samples=12):
    lib = Library()
    m = Mats()
    for name in SCANS:
        lib.item(name, lambda name=name: machines.scan(name, SCANS), 0.75 if SCANS[name][1] > 0.5 else 1.1, 0.12)
    for name, (build, detail) in BUILT.items():
        lib.item(name, lambda build=build: build(m), detail, 0.12)
    lib.make(out, "decor", px, samples)
