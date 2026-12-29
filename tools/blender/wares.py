"""What stands on the shelves of the shops: groceries, medicines, cloth, shoes, books, pots, sweets, tools and toys.

Metres; a thing stands in the middle of the ground and its front looks to -y. The game paints those that are made in white.
"""
import math
import random

import bpy
from mathutils import Vector

from kit import box, card, cloth, lathe, own, picture, place, plain, rod, steel, tube, worn
from library import Library, drop
from stalls import WHITE, skin, tile, told, two


class Mats:
    """All materials, each made once."""

    def __init__(self):
        self.print = picture("wares", "wares.png", 0.42, age=0.1, size=0.4, coat=0.25)
        self.screen = picture("screens", "screens.png", 0.12, age=0.0, size=0.3, coat=0.6)
        self.board = worn("board", "#b98f5c", 0.6, 0.85, chips=0.0, dirt=0.5, vary=0.35, grain=0.3)
        self.paper = worn("paper", "#efe9da", 0.3, 0.85, chips=0.0, dirt=0.35, vary=0.2, grain=0.2)
        self.paint = told(worn("paint", WHITE, 0.4, 0.35, chips=0.2, dirt=0.35, vary=0.15))
        self.plastic = told(worn("plastic", WHITE, 0.3, 0.32, chips=0.0, dirt=0.3, vary=0.15, grain=0.06))
        self.cotton = told(cloth("cotton", WHITE, 0.4, 330, soil=0.12))
        self.leather = told(worn("leather", WHITE, 0.2, 0.38, chips=0.0, dirt=0.4, vary=0.3, grain=0.35))
        self.zari = cloth("zari", "#c79a3a", 0.2, 200, soil=0.15)
        self.steel, self.bright = steel("steel", 0.4, "#c4c8ca", 0.2, 0.04), steel("bright", 0.3, "#d9dcde", 0.14, 0.01)
        self.alu, self.black = steel("alu", 0.3, "#b9bcbd", 0.34, 0.05), plain("black", "#17171a", 0.5)
        self.white, self.dark = plain("white", "#e9e7e0", 0.4), plain("dark", "#2b2d31", 0.35)
        self.gold = plain("gold", "#d8a93a", 0.22, 1.0)
        self.sole = worn("sole", "#3a2a1e", 0.2, 0.75, chips=0.0, dirt=0.4)
        self.brown, self.oil = plain("brown", "#5a2410", 0.12), plain("oil", "#d99a1a", 0.1)
        self.rose, self.green = plain("rose", "#a3142e", 0.12), plain("green", "#1f7a43", 0.2)
        self.woven = worn("woven", "#e4e2da", 0.5, 0.6, chips=0.0, dirt=0.45, vary=0.25, grain=0.35)
        self.poly = told(plain("poly", "#e6ecec", 0.2), "glass")
        self.loose = told(skin("loose", two("#d6d6d6", "#ffffff", spots="#8a8a8a", much=0.55), 0.85, 1.0, 14))
        self.cola, self.lime = plain("cola", "#241008", 0.08), plain("lime", "#2f7d3a", 0.08)
        self.clear = told(plain("clear", "#dfeeee", 0.03), "glass")
        self.orange = skin("orange", two("#d9721a", "#f09a2e", spots="#a84a10", much=0.6), 0.5, 0.5, 3)
        self.cream = skin("cream", two("#f3ead2", "#e6d6b0"), 0.6, 0.3, 3)
        self.khoya = skin("khoya", two("#c98f4a", "#a86a2e", spots="#e8c88a", much=0.4), 0.55, 0.4, 3)
        self.jamun = skin("jamun", two("#4a1c0c", "#6d2f14"), 0.12, 0.15, 3)
        self.pista, self.pink = skin("pista", two("#9fb05a", "#7f9a3f", spots="#dfe6b0"), 0.6, 0.4, 3), skin("pink", two("#e0a0a8", "#d07f8c", spots="#f6dfe0"), 0.6, 0.4, 3)
        self.silver = plain("silver", "#dfe2e4", 0.25, 0.9)
        self.fried = skin("fried", two("#e07a14", "#c25a0c", spots="#f6b04a", much=0.5), 0.14, 0.2, 3)
        self.crust = skin("crust", two("#b8722e", "#8a4a1a", spots="#dfa860", much=0.5), 0.5, 0.35, 2)
        self.crumb = skin("crumb", two("#efdcae", "#dcc08a"), 0.85, 0.5, 3)
        self.icing = {k: plain(f"icing-{k}", c, 0.4) for k, c in (("white", "#f6f1ea"), ("pink", "#e79ab0"), ("choc", "#3b1c10"), ("yellow", "#f0cc5a"))}
        self.spice = [skin(f"spice{i}", two(a, b, spots=c, much=0.6), 0.8, 0.6, 6) for i, (a, b, c) in enumerate((("#c98a2e", "#e0b04a", "#8a5a1a"), ("#a8301a", "#c4482a", "#6d1a0c"), ("#e8dcc0", "#cdbb92", "#8f7a52"), ("#5a3a1e", "#7a5430", "#2f1c0e")))]


def at(ob, col, row):
    """Shows a field of the sheet of labels, counted from the top left."""
    me = ob.data
    if not me.uv_layers:
        # Each side of a box shows the whole field, upright.
        layer = me.uv_layers.new(name="UVMap")
        half = [max(abs(v.co[k]) for v in me.vertices) * 2 for k in range(3)]
        for p in me.polygons:
            n = p.normal
            for k in p.loop_indices:
                x, y, z = (me.vertices[me.loops[k].vertex_index].co[q] / half[q] for q in range(3))
                u, v = (x, y) if abs(n.z) > 0.5 else (-x if n.y > 0 else x, z) if abs(n.y) > 0.5 else (y if n.x > 0 else -y, z)
                layer.data[k].uv = (u + 0.5, v + 0.5)
    return tile(ob, col, 5 - row, 8, 6)


def carton(m, i, w=0.13, h=0.19, d=0.06, x=0.0, y=0.0, z=0.0, turn=0.0):
    return at(box((w, d, h), (x, y, z + h / 2), m.print, 0.0015, (0, 0, turn)), i % 8, i // 8)


def pouch(m, i, w=0.17, h=0.24, fat=0.04):
    """A filled bag with pinched ends."""
    round_ = lambda t: max(0.0, math.sin(math.pi * t)) ** 0.5
    low = lambda v: 0.55 + 0.45 * min(1, v * 6) if v < 0.5 else 1.0
    crease = lambda u, v: 0.004 * math.sin(u * 23 + i) * (1 - abs(2 * v - 1)) + 0.006 * math.sin(v * 9 + i * 2) * u
    for side, turn in ((-1, 0), (1, 180)):
        shape = lambda u, v: ((u - 0.5) * -0.02 * math.sin(math.pi * v), -fat * round_(u) * (round_(min(1, v * 1.03)) if v > 0.12 else 0.75) * low(v) + crease(u, v), 0)
        q = card(w, h, (0, 0, h / 2), m.print, (0, 0, turn), 9, shape)
        at(q, i % 8, i // 8)


def heap_of(m, seed):
    """Medicine boxes as they are pushed onto a shelf: piles of the same kind, some lying across."""
    r = random.Random(seed)
    x = -0.13
    while x < 0.1:
        kind, wide, deep, high = r.randrange(16, 24), r.uniform(0.05, 0.075), r.uniform(0.09, 0.13), r.uniform(0.022, 0.038)
        for k in range(r.randint(2, max(2, int(0.16 / high)))):
            at(box((wide, deep, high), (x + wide / 2 + r.uniform(-0.003, 0.003), r.uniform(-0.008, 0.008), high * (k + 0.5)), m.print, 0.001, (0, 0, r.uniform(-3, 3))), kind % 8, kind // 8)
        x += wide + 0.005


def label(m, i, r, z0, z1, steps=60):
    q = lathe([(r, z0), (r, z1)], m.print, steps=steps)
    # Twice around, so that one word always looks to the front.
    for loop in q.data.uv_layers[0].data:
        loop.uv = ((loop.uv[0] * 2 + 0.75) % 1.0001, loop.uv[1])
    for p in q.data.polygons:
        us = [q.data.uv_layers[0].data[k].uv for k in p.loop_indices]
        if max(u[0] for u in us) - min(u[0] for u in us) > 0.5:
            for u in us:
                u[0] = 1 if u[0] < 0.5 else u[0]
    return at(q, i % 8, i // 8)


def syrup(m, i):
    lathe([(0, 0), (0.026, 0), (0.029, 0.004), (0.029, 0.085), (0.024, 0.1), (0.013, 0.108), (0.013, 0.118), (0, 0.118)], m.brown, steps=60)
    lathe([(0, 0.112), (0.0155, 0.112), (0.0155, 0.132), (0.013, 0.134), (0, 0.134)], m.white, steps=60)
    label(m, i, 0.0294, 0.018, 0.076)


def bottle(m, i, fill, r=0.04, h=0.27, cap=None):
    lathe([(0, 0), (r * 0.9, 0), (r, 0.008), (r, h * 0.3), (r * 0.93, h * 0.36), (r, h * 0.42), (r, h * 0.62), (r * 0.72, h * 0.78), (r * 0.36, h * 0.86), (r * 0.34, h * 0.92), (0, h * 0.92)], fill, steps=66)
    lathe([(0, h * 0.89), (r * 0.42, h * 0.89), (r * 0.42, h * 0.985), (r * 0.36, h), (0, h)], cap or m.white, steps=50)
    label(m, i, r * 1.012, h * 0.12, h * 0.6)


def shampoo(m, i):
    q = lathe([(0, 0), (0.032, 0), (0.036, 0.006), (0.036, 0.13), (0.028, 0.15), (0.014, 0.155), (0, 0.155)], m.plastic, steps=60)
    q.scale = (1, 0.62, 1)
    q = label(m, i, 0.0365, 0.02, 0.12)
    q.scale = (1, 0.62, 1)
    lathe([(0, 0.15), (0.016, 0.15), (0.016, 0.185), (0, 0.188)], m.white, steps=50)


def tin(m, i, r=0.05, h=0.13):
    lathe([(0, 0.002), (r * 0.94, 0.002), (r * 1.03, 0), (r * 1.03, 0.005), (r, 0.007), (r, h - 0.007), (r * 1.03, h - 0.005), (r * 1.03, h), (r * 0.94, h - 0.003), (0, h - 0.004)], m.bright, steps=76)
    label(m, i, r * 1.008, 0.009, h - 0.009, 76)


def paintcan(m):
    """A can of paint with its handle; the game chooses the shade."""
    r, h = 0.085, 0.19
    lathe([(0, 0), (r, 0), (r * 1.03, 0.004), (r, 0.01), (r, h - 0.01), (r * 1.04, h - 0.005), (r * 1.04, h), (r * 0.92, h), (r * 0.9, h - 0.008), (0, h - 0.008)], m.bright, steps=76)
    lathe([(r * 1.006, 0.02), (r * 1.006, h - 0.055)], m.paint, steps=76)
    label(m, 29, r * 1.01, 0.05, 0.125, 76)
    tube([(-r, 0, h - 0.035), (-r * 1.12, -0.03, h - 0.05), (-r * 0.6, -0.085, h - 0.09), (0, -0.1, h - 0.1), (r * 0.6, -0.085, h - 0.09), (r * 1.12, -0.03, h - 0.05), (r, 0, h - 0.035)], 0.0022, m.bright)


def jar(m, kind):
    """A square-shouldered plastic jar with a screwed lid."""
    r, top = 0.074, 0.185
    if kind < 4:
        lathe([(0, 0.004), (r - 0.003, 0.004), (r - 0.003, 0.15), (r * 0.6, 0.162 + 0.006 * kind), (0, 0.172)], m.spice[kind], steps=60, wobble=lambda a, z: 0.012 * math.sin(a * 5 + z * 60))
    elif kind == 4:
        for i, (x, y, z) in enumerate(drop(60, 0.014, 0.05, 3, 0.1)):
            lathe([(0, -0.014), (0.01, -0.01), (0.014, 0), (0.01, 0.01), (0, 0.014)], (m.orange, m.cream, m.jamun)[i % 3], (x, y, z), steps=16)
    else:
        r2 = random.Random(kind)
        for i in range(26):
            a = i * 2.4
            lathe([(0, 0), (0.026, 0), (0.028, 0.004), (0.026, 0.008), (0, 0.008)], m.crust, (math.cos(a) * 0.034, math.sin(a) * 0.034, 0.008 + i * 0.0058), (r2.uniform(-25, 25), r2.uniform(-25, 25), 0), 36)
    lathe([(0, 0.001), (r - 0.004, 0.001), (r, 0.006), (r, 0.165), (r * 0.8, top), (r * 0.8, top + 0.01)], m.clear, steps=66)
    lathe([(0, top), (r * 0.86, top), (r * 0.88, top + 0.004), (r * 0.88, top + 0.034), (r * 0.82, top + 0.04), (0, top + 0.04)], m.plastic, steps=66)


def sheet(m, points, wide, thick=0.004, mat=None, cuts=3):
    """A band of cloth that follows a line of (y, z) points, wide along x."""
    pts = [Vector((0, *p)) for p in points]
    verts, faces = [], []
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        n = Vector((0, -(b - a).z, (b - a).y)).normalized() * thick / 2
        for k in range(cuts + 1):
            x = (k / cuts - 0.5) * wide
            ripple = 0.0014 * math.sin(k * 2.1 + i * 0.7)
            verts += [(x, *(p + n)[1:]), (x, *(p - n)[1:])]
            verts[-2] = (x, verts[-2][1], verts[-2][2] + ripple)
    row = (cuts + 1) * 2
    for i in range(len(pts) - 1):
        for k in range(cuts):
            a = i * row + k * 2
            faces += [(a, a + 2, a + row + 2, a + row), (a + 1, a + row + 1, a + row + 3, a + 3)]
        for k in (0, cuts):
            a = i * row + k * 2
            faces.append((a, a + row, a + row + 1, a + 1))
    me = bpy.data.meshes.new("band")
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        v = me.vertices[loop.vertex_index].co
        layer.data[loop.index].uv = (v.x, v.y + v.z)
    return own(me, "band", mat or m.cotton)


def fold(m, wide=0.32, deep=0.27, layers=4, zari=False, high=0.05):
    """A folded length of cloth: soft bends to the front, open ends behind."""
    step = high / layers
    points = []
    for k in range(layers):
        z = (k + 0.5) * step
        back, front = deep / 2, -deep / 2 + 0.004 * (k % 2)
        run = [(back - (back - front) * t / 3, z + 0.0012 * math.sin(t * 2 + k)) for t in range(4)]
        bend = [(front - step * 0.45, z + step * 0.25), (front - step * 0.55, z + step * 0.5), (front - step * 0.45, z + step * 0.75)] if k % 2 == 0 and k < layers - 1 else []
        points += (run if k % 2 == 0 else run[::-1]) + bend
        if k % 2 and k < layers - 1:
            points += [(back + 0.004, z + step * 0.5)]
    sheet(m, points, wide, step * 0.8)
    if zari:
        for x in (-0.36, 0.3):
            q = sheet(m, [(-deep / 2 - step * 0.72, high * 0.06), (-deep / 2 - step * 0.8, high * 0.5), (-deep / 2 - step * 0.62, high * 0.97), (-deep / 4, high + 0.002), (deep / 2, high + 0.002)], wide * 0.09, 0.0012, m.zari, 2)
            q.location.x = x * wide


def shirt(m, folded=True):
    """A folded shirt with its collar and buttons, as it lies in a showcase."""
    fold(m, 0.24, 0.31, 3, False, 0.03)
    for s in (-1, 1):
        q = card(0.085, 0.035, (s * 0.04, 0.115, 0.043), m.cotton, (-62, 0, s * 24), 4, lambda u, v: (0, 0.004 * math.sin(math.pi * u), 0))
        q.name = "collar"
    lathe([(0.04, 0), (0.045, 0.02), (0.04, 0.024), (0.036, 0.004)], m.cotton, (0, 0.13, 0.026), (12, 0, 0), 40)
    box((0.022, 0.24, 0.002), (0, -0.02, 0.0318), m.cotton, 0.0005)
    for k in range(4):
        lathe([(0, 0), (0.005, 0), (0.005, 0.0015), (0, 0.0015)], m.white, (0, 0.07 - k * 0.055, 0.0328), steps=30)


def garment(m, kind):
    """Clothes on a hanger; the hook is at the origin."""
    tube([(0.0, 0, 0.0), (0.012, 0, 0.012), (0.018, 0, -0.004), (0.004, 0, -0.022), (0, 0, -0.035), (0, 0, -0.05)], 0.0018, m.bright)
    tube([(-0.19, 0, -0.105), (-0.1, 0, -0.07), (0, 0, -0.05), (0.1, 0, -0.07), (0.19, 0, -0.105)], 0.005, m.dark)
    long = {"shirt": 0.66, "kurta": 0.95, "frock": 0.75, "sweater": 0.6}[kind]
    flare = {"shirt": 0.0, "kurta": 0.05, "frock": 0.17, "sweater": -0.02}[kind]
    rows, seg, verts, faces, uvs = 13, 28, [], [], []
    for j in range(rows + 1):
        t = j / rows
        z = -0.06 - t * long
        half = 0.07 + 0.15 * min(1, t * 6) ** 0.7 if t < 0.17 else 0.222 + flare * (t - 0.17) - 0.012 * math.sin(math.pi * t)
        deep = 0.028 + 0.028 * min(1, t * 4)
        for i in range(seg):
            a = i * math.tau / seg
            wave = 1 + (0.05 + 0.3 * t * (0.6 if flare > 0.1 else 0.25)) * math.sin(a * (7 if flare > 0.1 else 5) + 1.3 * math.sin(t * 5)) * t
            verts.append((math.copysign(abs(math.cos(a)) ** 0.8, math.cos(a)) * half, math.sin(a) * deep * wave, z + 0.008 * math.sin(a * 3) * t - (0.05 * abs(math.cos(a)) * (1 - t * 6) if t < 0.17 else 0)))
            uvs.append((i / seg * 0.9, z))
    for j in range(rows):
        for i in range(seg):
            a, b = j * seg + i, j * seg + (i + 1) % seg
            faces.append((a, a + seg, b + seg, b))
    me = bpy.data.meshes.new("garment")
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new(name="UVMap")
    for f in me.polygons:
        us = [uvs[me.loops[k].vertex_index] for k in f.loop_indices]
        wrap = max(u for u, _ in us) - min(u for u, _ in us) > 0.45
        for k, (u, v) in zip(f.loop_indices, us):
            layer.data[k].uv = (u + 0.9 if wrap and u < 0.45 else u, v)
    own(me, "garment", m.cotton)
    arm = 0.0 if kind == "frock" else 0.5 if kind != "shirt" else 0.3
    for s in (-1, 1) if arm else ():
        prof = [(0.058, 0), (0.062, 0.05), (0.052, arm * 0.6), (0.047, arm)]
        q = lathe(prof, m.cotton, (s * 0.19, 0, -0.125), (0, 180 - s * 14, 0), 44, wobble=lambda a, z: 0.09 * math.sin(a * 3 + z * 26))
        q.scale = (1, 0.55, 1)
    if kind in ("shirt", "kurta"):
        for s in (-1, 1):
            card(0.075, 0.04, (s * 0.032, -0.036, -0.07), m.cotton, (-24, s * 32, s * 14), 3)
        box((0.024, 0.003, long * (0.92 if kind == "shirt" else 0.35)), (0, -0.0585, -0.1 - long * (0.46 if kind == "shirt" else 0.18)), m.cotton, 0.001)
        for k in range(6 if kind == "shirt" else 3):
            lathe([(0, 0), (0.0055, 0), (0.0055, 0.002), (0, 0.002)], m.white, (0, -0.0605, -0.13 - k * 0.09), (90, 0, 0), 26)
    if kind == "shirt":
        box((0.09, 0.004, 0.1), (0.1, -0.056, -0.27), m.cotton, 0.002)
    if kind in ("kurta", "frock"):
        q = lathe([(0.24 + flare, 0), (0.24 + flare, 0.035)], m.zari, (0, 0, -0.06 - long + 0.004), steps=80)
        q.scale = (0.93, 0.27, 1)


def drape(m):
    """A sari hung over a rod at the origin, in long folds with a golden border."""
    w, long = 0.36, 1.0
    for s, mat in ((-1, m.cotton), (1, m.cotton)):
        q = card(w, long * (1 if s < 0 else 0.86), (0, s * 0.02, -long / 2 if s < 0 else -long * 0.43), mat, (0, 0, 0), 12, lambda u, v: (0.02 * math.sin(v * 3) * (u - 0.5), 0.017 * math.sin(u * 21) * (1 - 0.6 * v) - 0.006 * math.sin(u * 47), 0.012 * math.sin(u * 9) * (1 - v)))
        q.name = "fall"
    card(w * 1.01, 0.1, (0, -0.0225, -long + 0.055), m.zari, (0, 0, 0), 12, lambda u, v: (0, 0.017 * math.sin(u * 21) - 0.006 * math.sin(u * 47), 0.012 * math.sin(u * 9)))
    q = card(w, 0.05, (0, 0, 0.004), m.cotton, (-90, 0, 0), 12, lambda u, v: (0, -0.012 * math.sin(math.pi * v), 0))
    q.name = "ridge"


def shoebox(m, i, lift=0.0):
    at(box((0.19, 0.3, 0.078), (0, 0, 0.039), m.print, 0.002), i, 4)
    at(box((0.196, 0.306, 0.03), (0, 0, 0.095 + lift), m.print, 0.002), i, 4)


def sole_line(k=1.0):
    return [(-0.03 * k, 0.12), (-0.036 * k, 0.09), (-0.034 * k, 0.05), (-0.03 * k, 0.0), (-0.04 * k, -0.06), (-0.045 * k, -0.095), (-0.034 * k, -0.13), (-0.008 * k, -0.146), (0.022 * k, -0.135), (0.036 * k, -0.1), (0.036 * k, -0.06), (0.028 * k, 0.0), (0.031 * k, 0.06), (0.034 * k, 0.1), (0.024 * k, 0.128), (0, 0.137)]


def shoe(m, kind, x=0.0):
    """One shoe, its tip to the front."""
    line, side = sole_line(), 1 if x < 0 else -1
    high = {"formal": 0.024, "sport": 0.034, "sandal": 0.02, "heel": 0.012}[kind]
    lift = (lambda y: 0.05 * max(0, (y + 0.02) / 0.15) ** 1.2) if kind == "heel" else (lambda y: 0.008 * max(0, -(y + 0.09) / 0.05) ** 2)

    def ring(k, z, shrink=1.0, lean=0.0):
        return [(px * k * side + x + lean, py * shrink, z + lift(py)) for px, py in line]

    def loft(rings, mat, close=True):
        n = len(line)
        verts = [p for q in rings for p in q]
        faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]
        if close:
            faces += [tuple(range(n))[::-1], tuple(range((len(rings) - 1) * n, len(rings) * n))]
        me = bpy.data.meshes.new("shoe")
        me.from_pydata(verts, [], faces)
        me.uv_layers.new(name="UVMap")
        for l in me.loops:
            v = me.vertices[l.vertex_index].co
            me.uv_layers[0].data[l.index].uv = (v.x + v.z, v.y)
        ob = own(me, "shoe", mat)
        b = ob.modifiers.new("round", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = 0.002, 1, "ANGLE", 0.9
        return ob

    loft([ring(1.02, 0), ring(1.08, high * 0.3), ring(1.06, high)], m.white if kind == "sport" else m.sole)
    if kind in ("sandal", "heel"):
        loft([ring(1.03, high), ring(1.03, high + 0.004)], m.leather)
        for y, wide, up in ((-0.075, 0.042, 0.046), (-0.04, 0.03, 0.05)):
            q = sheet(m, [(-0.05, 0), (-0.04, up * 0.75), (0, up), (0.04, up * 0.75), (0.05, 0)], wide, 0.003, m.leather, 4)
            place(q, (x, y, high * 0.6), (0, 0, 90 + side * 6))
        q = sheet(m, [(-0.036, 0), (-0.044, 0.045), (-0.02, 0.066), (0.02, 0.066), (0.044, 0.045), (0.036, 0)], 0.014, 0.003, m.leather, 2)
        place(q, (x, 0.07, high * 0.6 + lift(0.07)), (22, 0, 90))
        if kind == "heel":
            lathe([(0, 0), (0.009, 0), (0.011, 0.03), (0.022, 0.056), (0, 0.056)], m.sole, (x, 0.1, 0), steps=40)
        return
    # The upper narrows to the opening for the foot, which is open at the heel's side.
    rings = [ring(1.0, high), ring(1.02, high + 0.018), ring(0.96, high + 0.034)]
    for t, k, back in ((0.052, 0.82, 0.0), (0.066, 0.62, 0.02), (0.076, 0.56, 0.035)):
        rings.append([(px * k * side + x, (py if py > 0.0 else py * (1 - back * 14 * (0.4 if t < 0.06 else 1.0)) if py > -0.3 else py), high + t * (1 if py > -0.02 else max(0.5, 1 + (py + 0.02) * 4.2)) + lift(py)) for px, py in line])
    loft(rings, m.leather, False)
    box((0.036, 0.13, 0.004), (x, 0.055, high + 0.058), m.black, 0.001)
    for k in range(4):
        rod(0.0022, (x - 0.018, -0.02 - k * 0.015, high + 0.072 - k * 0.008), (x + 0.018, -0.024 - k * 0.015, high + 0.072 - k * 0.008), m.white if kind == "sport" else m.black, 8)
    if kind == "sport":
        for s in (-1, 1):
            for k in range(3):
                card(0.009, 0.034, (x + s * 0.0385, -0.03 + k * 0.022, high + 0.027), m.white, (18, 0, 90 * s), 1)


def book_row(m, seed):
    """Books side by side, their backs to the front, some leaning."""
    r, x = random.Random(seed), -0.14
    while x < 0.115:
        thick, high, kind = r.uniform(0.012, 0.034), r.uniform(0.17, 0.235), r.randrange(8)
        lean = r.uniform(0, 7) if r.random() < 0.18 else 0
        q = at(box((thick, 0.15, high), (x + thick / 2, 0, high / 2), m.print, 0.002, (0, lean, 0)), kind, 5)
        # The spine shows a narrow band of the cover, and the pages their paper.
        for p in q.data.polygons:
            if abs(p.normal.y) > 0.9:
                for k in p.loop_indices:
                    u = q.data.uv_layers[0].data[k].uv
                    u[0] = (kind + 0.42 + (u[0] * 8 % 1) * 0.16) / 8
        q = box((thick * 0.8, 0.146, high * 0.965), (x + thick / 2, 0.004, high / 2 + 0.0035), m.paper, 0.0005, (0, lean, 0))
        x += thick + 0.0015 + (0.012 if lean else 0)


def book_pile(m, seed, count=7):
    r, z = random.Random(seed), 0.0
    for i in range(count):
        thick = r.uniform(0.01, 0.026)
        place(at(box((0.15, 0.21, thick), (0, 0, 0), m.print, 0.0015), r.randrange(8), 5), (r.uniform(-0.008, 0.008), r.uniform(-0.008, 0.008), z + thick / 2), (0, 0, r.uniform(-9, 9)))
        z += thick


def vessel(m, kind, mat=None):
    mat = mat or m.bright
    shapes = {
        "patila": [(0, 0), (0.1, 0.0), (0.112, 0.012), (0.114, 0.11), (0.13, 0.118), (0.13, 0.121), (0.11, 0.115), (0.107, 0.014), (0, 0.006)],
        "handi": [(0, 0), (0.06, 0), (0.105, 0.035), (0.118, 0.08), (0.1, 0.125), (0.076, 0.142), (0.09, 0.158), (0.09, 0.161), (0.072, 0.146), (0.095, 0.122), (0.112, 0.08), (0, 0.01)],
        "lota": [(0, 0), (0.035, 0), (0.032, 0.008), (0.055, 0.03), (0.062, 0.06), (0.05, 0.09), (0.032, 0.105), (0.03, 0.115), (0.048, 0.13), (0.046, 0.131), (0.026, 0.114), (0, 0.1)],
        "glass": [(0, 0.001), (0.026, 0), (0.027, 0.004), (0.036, 0.11), (0.037, 0.112), (0.034, 0.11), (0.025, 0.006), (0, 0.006)],
        "katori": [(0, 0), (0.028, 0), (0.044, 0.012), (0.05, 0.034), (0.053, 0.036), (0.047, 0.034), (0.04, 0.013), (0, 0.004)],
        "thali": [(0, 0), (0.13, 0), (0.142, 0.004), (0.15, 0.022), (0.156, 0.023), (0.146, 0.021), (0.138, 0.006), (0, 0.003)],
        "dabba": [(0, 0), (0.07, 0), (0.072, 0.003), (0.072, 0.15), (0, 0.15)],
        "kadhai": [(0, 0), (0.06, 0.0), (0.12, 0.03), (0.152, 0.075), (0.165, 0.08), (0.148, 0.077), (0.115, 0.034), (0, 0.008)],
        "bowl": [(0, 0), (0.04, 0), (0.075, 0.03), (0.09, 0.06), (0.094, 0.061), (0.085, 0.058), (0.07, 0.031), (0, 0.006)],
    }
    return lathe(shapes[kind], mat, steps=76)


def stack(m, kind, count, step, mat=None, shrink=0.0):
    for k in range(count):
        q = vessel(m, kind, mat)
        place(q, (0.002 * math.sin(k * 2.3), 0.002 * math.cos(k * 1.7), k * step), (1.2 * math.sin(k * 3), 0, k * 41))
        q.scale = (1 - k * shrink,) * 3


def dabba(m):
    """Steel boxes with lids, one on another."""
    z = 0.0
    for k, s in enumerate((1.0, 0.86, 0.72)):
        q = vessel(m, "dabba")
        q.scale, q.location.z = (s, s, s * 0.72), z
        high = 0.15 * s * 0.72
        lathe([(0.074 * s, high - 0.02), (0.075 * s, high + 0.002), (0.05 * s, high + 0.006), (0, high + 0.006)], m.steel, (0, 0, z), steps=76)
        z += high + 0.006


def cooker(m):
    lathe([(0, 0), (0.09, 0), (0.102, 0.01), (0.102, 0.12), (0.108, 0.126), (0.108, 0.136), (0.098, 0.15), (0.04, 0.166), (0, 0.168)], m.alu, steps=76)
    for z, long in ((0.115, 0.17), (0.148, 0.2)):
        box((0.026, long, 0.02), (0, -0.1 - long / 2 + 0.03, z), m.black, 0.007)
    box((0.03, 0.04, 0.018), (0, 0.118, 0.115), m.black, 0.006)
    lathe([(0, 0), (0.012, 0), (0.014, 0.02), (0.006, 0.03), (0, 0.03)], m.steel, (0, 0, 0.166), steps=40)


def kadhai(m, mat=None):
    vessel(m, "kadhai", mat or m.alu)
    for s in (-1, 1):
        tube([(s * 0.15, -0.035, 0.07), (s * 0.185, -0.03, 0.09), (s * 0.192, 0, 0.095), (s * 0.185, 0.03, 0.09), (s * 0.15, 0.035, 0.07)], 0.005, mat or m.alu)


def corrugated(m, i, w=0.4, h=0.28, d=0.32):
    """A brown carton closed with tape."""
    box((w, d, h), (0, 0, h / 2), m.board, 0.004)
    box((w + 0.0012, 0.05, 0.0012), (0, 0, h), m.paper, 0.0003)
    for s in (-1, 1):
        box((0.0012, 0.05, h * 0.28), (s * w / 2, 0, h * 0.86), m.paper, 0.0003)
    at(card(min(w, h) * 0.72, min(w, h) * 0.72, (0, -d / 2 - 0.0007, h / 2), m.print), i % 8, i // 8)


def tray(m, kind):
    """A steel tray heaped with one kind of sweet, 0.3 x 0.36."""
    w, d = 0.3, 0.38
    box((w, d, 0.004), (0, 0, 0.004), m.bright, 0.001)
    for s in (-1, 1):
        box((w, 0.004, 0.022), (0, s * d / 2, 0.013), m.bright, 0.001, (s * 12, 0, 0))
        box((0.004, d, 0.022), (s * w / 2, 0, 0.013), m.bright, 0.001, (0, -s * 12, 0))
    r = random.Random(len(kind))
    ball = lambda k: [(0, -k), (k * 0.5, -k * 0.87), (k * 0.87, -k * 0.5), (k, 0), (k * 0.87, k * 0.5), (k * 0.5, k * 0.87), (0, k)]
    if kind in ("laddu", "gulab", "rasgulla"):
        mat, k = {"laddu": (m.orange, 0.026), "gulab": (m.jamun, 0.022), "rasgulla": (m.cream, 0.024)}[kind]
        layers = 3 if kind == "laddu" else 1
        for z in range(layers):
            nx, ny = int((w - 0.03 - z * 0.05) / (k * 2)), int((d - 0.03 - z * 0.05) / (k * 2))
            for i in range(nx):
                for j in range(ny):
                    lathe(ball(k), mat, ((i - (nx - 1) / 2) * k * 2 + r.uniform(-0.001, 0.001), (j - (ny - 1) / 2) * k * 2, 0.006 + k + z * k * 1.45), (r.uniform(0, 90), 0, 0), 30, wobble=lambda a, h: (0.03 if kind == "laddu" else 0.01) * math.sin(a * 4 + h * 200))
        return
    if kind == "jalebi":
        for i in range(15):
            x, y, z = (i % 3 - 1) * 0.09 + r.uniform(-0.01, 0.01), (i // 3 % 5 - 2) * 0.07, 0.016 + (i % 2) * 0.012 + (0.018 if i > 11 else 0)
            tube([(x + math.cos(a * 0.62) * (0.008 + a * 0.0021), y + math.sin(a * 0.62) * (0.008 + a * 0.0021), z + 0.004 * math.sin(a * 1.9)) for a in range(0, 18, 2)], 0.0055, m.fried, smooth=False)
        return
    if kind == "peda":
        for z in range(2):
            for i in range(5 - z):
                for j in range(6 - z):
                    x, y = (i - (4 - z) / 2) * 0.056, (j - (5 - z) / 2) * 0.058
                    lathe([(0, 0), (0.022, 0), (0.026, 0.008), (0.022, 0.017), (0.008, 0.014), (0, 0.013)], m.khoya, (x, y, 0.007 + z * 0.017), steps=36)
        return
    mat, top, wide = {"barfi": (m.cream, None, 0.045), "kaju": (m.cream, m.silver, 0.05), "pista": (m.pista, m.silver, 0.045), "pink": (m.pink, None, 0.045), "khoya": (m.khoya, None, 0.045)}[kind]
    for z in range(3):
        nx, ny = int((w - 0.03 - z * 0.03) / (wide + 0.002)), int((d - 0.03 - z * 0.05) / (wide + 0.002))
        for i in range(nx):
            for j in range(ny):
                x, y = (i - (nx - 1) / 2) * (wide + 0.002), (j - (ny - 1) / 2) * (wide + 0.002)
                box((wide, wide, 0.018), (x, y, 0.016 + z * 0.019), mat, 0.002, (0, 0, r.uniform(-4, 4)))
                if top:
                    box((wide * 0.9, wide * 0.9, 0.0008), (x, y, 0.0254 + z * 0.019), top, 0.0002, (0, 0, r.uniform(-4, 4)))


def sweetbox(m):
    """The carton in which sweets are carried home."""
    box((0.2, 0.15, 0.06), (0, 0, 0.03), m.paint, 0.002)
    box((0.203, 0.153, 0.02), (0, 0, 0.053), m.gold, 0.002)
    q = card(0.1, 0.1, (0, 0, 0.0637), m.print, (-90, 0, 0))
    at(q, 0, 0)


def bread(m, kind):
    if kind == "loaf":
        q = box((0.12, 0.24, 0.1), (0, 0, 0.055), m.crust, 0.03, cuts=3)
        for p in q.data.vertices:
            p.co.z += 0.018 * max(0, p.co.z / 0.05) * math.cos(p.co.x * 18)
        q = card(0.125, 0.07, (0, -0.1215, 0.05), m.print, (0, 0, 0))
        at(q, 0, 1)
    elif kind == "buns":
        for i in range(6):
            lathe([(0, 0), (0.034, 0), (0.043, 0.012), (0.038, 0.034), (0.02, 0.046), (0, 0.049)], m.crust, ((i % 3 - 1) * 0.082, (i // 3 - 0.5) * 0.084, 0), (0, 0, i * 50), 50, wobble=lambda a, z: 0.02 * math.sin(a * 3))
    elif kind == "biscuits":
        r = random.Random(4)
        for i in range(34):
            q = lathe([(0, 0), (0.024, 0), (0.027, 0.004), (0.024, 0.009), (0, 0.011)], m.khoya if i % 3 else m.crust, ((i % 6 - 2.5) * 0.045 + r.uniform(-0.005, 0.005), (i // 6 % 6 - 2.5) * 0.052, 0.01 + (0.012 if i > 28 else 0)), (r.uniform(-30, 5), 0, 0), 34)
        box((0.3, 0.34, 0.004), (0, 0, 0.002), m.bright, 0.001)
    elif kind == "patties":
        for i in range(8):
            q = box((0.075, 0.075, 0.035), ((i % 2 - 0.5) * 0.1, (i // 2 - 1.5) * 0.09, 0.024), m.crust, 0.012, (0, 0, 8 * math.sin(i * 3)), cuts=2)
        box((0.24, 0.38, 0.004), (0, 0, 0.002), m.bright, 0.001)


def cake(m, base, trim):
    """A round cake on its board, with piped cream and cherries."""
    lathe([(0, 0), (0.135, 0), (0.135, 0.005), (0, 0.005)], m.gold, steps=76)
    lathe([(0, 0.005), (0.11, 0.005), (0.113, 0.02), (0.113, 0.085), (0.106, 0.093), (0, 0.094)], m.icing[base], steps=76, wobble=lambda a, z: 0.004 * math.sin(a * 9))
    for r0, z, n, k in ((0.112, 0.012, 20, 0.011), (0.094, 0.098, 13, 0.014)):
        for i in range(n):
            a = i * math.tau / n
            lathe([(0, -k * 0.6), (k, -k * 0.4), (k * 0.75, k * 0.3), (0, k * 1.2)], m.icing[trim], (math.cos(a) * r0, math.sin(a) * r0, z), steps=22, wobble=lambda b, y: 0.14 * math.sin(b * 5))
    for i in range(5):
        a = i * math.tau / 5
        lathe([(0, -0.009), (0.007, -0.006), (0.0095, 0), (0.007, 0.007), (0, 0.009)], m.rose, (math.cos(a) * 0.045, math.sin(a) * 0.045, 0.102), steps=26)


def pastry(m, base, trim):
    for k, (mat, z, h) in enumerate(((m.crumb if base != "choc" else m.sole, 0.0, 0.02), (m.icing[trim], 0.02, 0.008), (m.crumb if base != "choc" else m.sole, 0.028, 0.02), (m.icing[base], 0.048, 0.01))):
        box((0.05, 0.095, h), (0, 0, z + h / 2 + 0.003), mat, 0.0015)
    lathe([(0, 0), (0.014, 0.002), (0.01, 0.014), (0, 0.022)], m.icing[trim], (0, 0.02, 0.06), steps=26, wobble=lambda b, y: 0.16 * math.sin(b * 5))
    lathe([(0, -0.008), (0.006, -0.005), (0.008, 0), (0.006, 0.006), (0, 0.008)], m.rose, (0, 0.02, 0.086), steps=24)


def phone(m, i):
    box((0.075, 0.0085, 0.158), (0, 0, 0.079), m.dark, 0.004)
    tile(card(0.069, 0.148, (0, -0.0046, 0.079), m.screen), i, 0, 4, 1)


def bear(m):
    """A soft toy; the game chooses its colour."""
    def lump(k, at_, sz=(1, 1, 1)):
        q = lathe([(0, -k), (k * 0.5, -k * 0.87), (k * 0.87, -k * 0.5), (k, 0), (k * 0.87, k * 0.5), (k * 0.5, k * 0.87), (0, k)], m.cotton, at_, steps=44)
        q.scale = sz
    lump(0.075, (0, 0, 0.08), (1, 0.85, 1.08)), lump(0.06, (0, -0.008, 0.195), (1.08, 0.95, 0.95))
    for s in (-1, 1):
        lump(0.022, (s * 0.048, 0, 0.245), (1, 0.6, 1)), lump(0.028, (s * 0.075, -0.03, 0.115), (0.9, 1.5, 0.9)), lump(0.034, (s * 0.05, -0.075, 0.034), (0.95, 1.5, 0.95))
        lathe([(0, -0.005), (0.005, 0), (0, 0.005)], m.black, (s * 0.022, -0.058, 0.208), steps=26)
    q = lathe([(0, -0.02), (0.02, -0.01), (0.024, 0), (0.018, 0.012), (0, 0.018)], m.cream, (0, -0.053, 0.185), steps=36)
    lathe([(0, -0.006), (0.007, 0), (0, 0.005)], m.black, (0, -0.077, 0.19), steps=26)


def toycar(m):
    box((0.09, 0.2, 0.035), (0, 0, 0.038), m.plastic, 0.012, cuts=2)
    q = box((0.076, 0.1, 0.036), (0, 0.012, 0.07), m.dark, 0.012, cuts=2)
    box((0.066, 0.075, 0.006), (0, 0.012, 0.089), m.plastic, 0.003)
    for s in (-1, 1):
        for y in (-0.062, 0.064):
            lathe([(0, -0.009), (0.017, -0.009), (0.021, -0.005), (0.021, 0.005), (0.017, 0.009), (0, 0.009)], m.black, (s * 0.044, y, 0.021), (0, 90, 0), 44)
            lathe([(0, 0), (0.011, 0), (0.009, 0.003), (0, 0.003)], m.bright, (s * 0.053, y, 0.021), (0, 90 * s, 0), 36)


def ledger(m):
    """The account book of the shop, lying open, with a pen."""
    box((0.44, 0.31, 0.008), (0, 0, 0.004), m.rose, 0.002)
    for s in (-1, 1):
        card(0.205, 0.285, (s * 0.103, 0, 0.012), m.paper, (-90, 0, 0), 6, lambda u, v, s=s: (0, -0.014 * math.sin(math.pi * min(1, (1 - u if s > 0 else u) * 1.1 + 0.0)) ** 0.7, 0))
        for k in range(12):
            box((0.16, 0.0012, 0.0004), (s * 0.103, 0.11 - k * 0.019, 0.0262), m.dark, 0)
    rod(0.0045, (0.03, -0.05, 0.031), (0.13, 0.03, 0.031), m.green, 16)


def bangles(m):
    """Glass bangles on a stand."""
    rod(0.026, (-0.15, 0, 0.09), (0.15, 0, 0.09), m.paper, 40)
    for s in (-1, 1):
        box((0.012, 0.07, 0.09), (s * 0.15, 0, 0.045), m.dark, 0.003)
    for i in range(24):
        lathe([(0.03, -0.0028), (0.034, 0), (0.03, 0.0028), (0.027, 0)], (m.plastic, m.gold, m.plastic, m.rose, m.plastic, m.green)[i // 2 % 6], (-0.132 + i * 0.0115, 0, 0.088), (0, 90, 0), 66)


def necklace(m):
    """A bust in velvet with a necklace and ear-rings."""
    q = lathe([(0, 0), (0.075, 0), (0.07, 0.02), (0.085, 0.07), (0.06, 0.12), (0.032, 0.14), (0.03, 0.175), (0, 0.18)], m.rose, steps=66)
    q.scale = (1, 0.55, 1)
    for k, (r, low) in enumerate(((0.05, 0.05), (0.06, 0.075))):
        pts = [(math.sin(t) * r, -0.03 - 0.014 * math.cos(t), 0.14 - low * (0.35 + 0.65 * math.cos(t))) for t in [-1.35 + i * 0.27 for i in range(11)]]
        tube(pts, 0.0024 + k * 0.001, m.gold)
        for i, p in enumerate(pts):
            lathe([(0, -0.008), (0.005, -0.004), (0.006, 0), (0, 0.007)], m.gold if i % 2 else m.rose, (p[0], p[1] - 0.003, p[2] - 0.007), steps=20)


def strip(m, i, wide=0.095, count=9):
    """A long strip of sachets of one kind, hanging from the origin."""
    r = random.Random(i)
    x = z = 0.0
    for k in range(count):
        high = wide * 1.12
        q = card(wide, high, (x, 0.004 * math.sin(k * 1.7 + i), z - high / 2 - 0.012), m.print, (r.uniform(-7, 7), 0, r.uniform(-14, 14)), 3, lambda u, v: (0, -0.011 * math.sin(math.pi * u) * math.sin(math.pi * v), 0))
        at(q, i % 8, i // 8)
        z -= high * 1.02
        x += r.uniform(-0.002, 0.002)


def bigjar(m, i):
    """The large jar with a red lid that stands on every counter, with sweets in their papers."""
    for k, (x, y, z) in enumerate(drop(46, 0.02, 0.065, i + 2, 0.1)):
        at(box((0.036, 0.022, 0.02), (x, y, z + 0.004), m.print, 0.006, (k * 47 % 180, k * 31 % 180, k * 77 % 360)), (i * 3 + k % 2) % 8, i % 2)
    prof = [(0, 0.001), (0.082, 0.001), (0.088, 0.008)]
    for k in range(5):
        prof += [(0.088, 0.03 + k * 0.042), (0.0845, 0.038 + k * 0.042), (0.088, 0.046 + k * 0.042)]
    lathe(prof + [(0.084, 0.235), (0.07, 0.25), (0.07, 0.256)], m.clear, steps=70)
    lathe([(0, 0.252), (0.077, 0.252), (0.079, 0.256), (0.079, 0.282), (0.072, 0.288), (0, 0.288)], m.plastic, steps=76)


def soda(m, fill, i):
    """A bottle of soft drink with its five feet."""
    lathe([(0, 0.004), (0.028, 0), (0.044, 0.014), (0.045, 0.1), (0.041, 0.12), (0.045, 0.14), (0.045, 0.19), (0.03, 0.245), (0.0145, 0.275), (0.0135, 0.292), (0, 0.292)], fill, steps=66, wobble=lambda a, z: 0.09 * math.cos(a * 5) * max(0, 1 - z / 0.02))
    lathe([(0, 0.288), (0.0155, 0.288), (0.0155, 0.306), (0, 0.307)], m.plastic, steps=44)
    label(m, i, 0.0458, 0.135, 0.19)


def woven(m, i):
    """A white woven sack, filled and folded over at its mouth."""
    def shape(side):
        def f(u, v):
            belly = math.sin(math.pi * u) ** 0.45 * (0.55 + 0.45 * math.sin(math.pi * min(1, v * 0.8 + 0.12)))
            return ((u - 0.5) * -0.06 * v, -0.135 * belly * (1 if v < 0.86 else max(0.25, 1 - (v - 0.86) * 5)) + 0.008 * math.sin(u * 19 + v * 13 + side), 0.012 * math.sin(u * 11 + side) * v)
        return f
    for s, turn in ((0, 0), (2, 180)):
        q = card(0.46, 0.66, (0, 0, 0.33), m.woven, (0, 0, turn), 12, shape(s))
    q = card(0.25, 0.25, (0, -0.006, 0.34), m.print, (0, 0, 0), 9, lambda u, v: (0, -0.135 * math.sin(math.pi * (0.5 + (u - 0.5) * 0.54)) ** 0.45 * (0.55 + 0.45 * math.sin(math.pi * min(1, (0.5 + (v - 0.5) * 0.38) * 0.8 + 0.12))), 0))
    at(q, i % 8, i // 8)


def polybag(m):
    """A thin bag full of puffed snacks, hung up by its handles."""
    lathe([(0, -0.42), (0.06, -0.41), (0.1, -0.36), (0.105, -0.29), (0.07, -0.2), (0.025, -0.13), (0.012, -0.08), (0.02, -0.03), (0, -0.0)], m.poly, steps=60, wobble=lambda a, z: 0.12 * math.sin(a * 5 + z * 30))
    for i, (x, y, z) in enumerate(drop(40, 0.026, 0.07, 9, 0.15)):
        lathe([(0, -0.024), (0.017, -0.014), (0.021, 0.006), (0.012, 0.02), (0, 0.023)], m.icing["yellow"], (x, y, z - 0.4), (i * 50, i * 33, 0), 18)


def grain(m):
    """What lies in an open sack: a loose heap of grain, 0.4 across, in the colour the game chooses."""
    lathe([(0.2, -0.03), (0.2, 0.0), (0.15, 0.022), (0.09, 0.045), (0.04, 0.056), (0, 0.058)], m.loose, steps=70, wobble=lambda a, z: 0.05 * math.sin(a * 3 + z * 60))


def calculator(m):
    box((0.1, 0.15, 0.018), (0, 0, 0.009), m.dark, 0.003)
    box((0.082, 0.032, 0.002), (0, 0.045, 0.0185), m.pista, 0.0005)
    for i in range(4):
        for j in range(5):
            box((0.014, 0.012, 0.004), (-0.03 + i * 0.02, 0.012 - j * 0.017, 0.019), m.white if i < 3 else m.orange, 0.001)


def make(out, px=3072, samples=16):
    lib = Library()
    m = Mats()
    add = lib.item
    for i in range(8):
        add(f"carton{i}", lambda i=i: carton(m, i), 1.5, 0.3)
        add(f"pouch{i}", lambda i=i: pouch(m, 8 + i), 1.2, 0.1)
    for i in range(6):
        add(f"pills{i}", lambda i=i: heap_of(m, i + 3), 1.1, 0.12)
    add("syrup0", lambda: syrup(m, 18), 1.8, 0.15)
    add("syrup1", lambda: syrup(m, 21), 1.8, 0.15)
    for i, (k, fill) in enumerate(((24, m.oil), (25, m.rose), (28, m.white))):
        add(f"bottle{i}", lambda k=k, fill=fill: bottle(m, k, fill), 1.3, 0.12)
    add("shampoo", lambda: shampoo(m, 26), 1.6, 0.15)
    for i, k in enumerate((30, 27, 31, 5)):
        add(f"tin{i}", lambda k=k: tin(m, k), 1.3, 0.12)
    add("paintcan", lambda: paintcan(m), 1.1, 0.1)
    for i in range(6):
        add(f"jar{i}", lambda i=i: jar(m, i), 1.1, 0.06)
    add("fold", lambda: fold(m), 1.2, 0.1)
    add("sari", lambda: fold(m, 0.3, 0.25, 4, True, 0.04), 1.3, 0.1)
    add("shirt-folded", lambda: shirt(m), 1.3, 0.12)
    for kind in ("shirt", "kurta", "frock", "sweater"):
        add(f"{kind}-hung", lambda kind=kind: garment(m, kind), 0.9, 0.1)
    add("sari-hung", lambda: drape(m), 0.8, 0.12)
    for i in range(2):
        add(f"shoebox{i}", lambda i=i: shoebox(m, i), 1.0, 0.3)
    for kind in ("formal", "sport", "sandal", "heel"):
        add(f"pair-{kind}", lambda kind=kind: (shoe(m, kind, -0.05), shoe(m, kind, 0.05)), 1.2, 0.12)
    for i in range(4):
        add(f"books{i}", lambda i=i: book_row(m, i + 5), 1.2, 0.2)
        add(f"bookpile{i}", lambda i=i: book_pile(m, i + 20), 1.2, 0.3)
    add("patilas", lambda: stack(m, "patila", 4, 0.036, None, 0.09), 1.0, 0.08)
    add("handi", lambda: vessel(m, "handi"), 1.1, 0.12)
    add("handi-brass", lambda: vessel(m, "handi", m.gold), 1.1, 0.12)
    add("lota", lambda: vessel(m, "lota"), 1.3, 0.15)
    add("lota-brass", lambda: vessel(m, "lota", m.gold), 1.3, 0.15)
    add("glasses", lambda: stack(m, "glass", 6, 0.02), 1.3, 0.08)
    add("katoris", lambda: stack(m, "katori", 9, 0.013), 1.3, 0.08)
    add("thalis", lambda: stack(m, "thali", 9, 0.012), 1.0, 0.08)
    add("bowls", lambda: stack(m, "bowl", 7, 0.018), 1.1, 0.08)
    add("dabba", lambda: dabba(m), 1.0, 0.12)
    add("cooker", lambda: cooker(m), 1.1, 0.12)
    add("kadhai", lambda: kadhai(m), 1.0, 0.12)
    for i, k in enumerate((39, 37, 36, 34)):
        add(f"box{i}", lambda k=k: corrugated(m, k), 0.8, 0.3)
    for kind in ("laddu", "gulab", "rasgulla", "jalebi", "peda", "barfi", "kaju", "pista", "pink", "khoya"):
        add(f"tray-{kind}", lambda kind=kind: tray(m, kind), 0.9, 0.1, 0.75 if kind == "laddu" else 1)
    add("sweetbox", lambda: sweetbox(m), 1.0, 0.3)
    for kind in ("loaf", "buns", "biscuits", "patties"):
        add(f"bread-{kind}", lambda kind=kind: bread(m, kind), 1.1, 0.12)
    for i, (a, b) in enumerate((("white", "pink"), ("choc", "white"), ("yellow", "white"), ("pink", "white"))):
        add(f"cake{i}", lambda a=a, b=b: cake(m, a, b), 0.9, 0.06)
        add(f"pastry{i}", lambda a=a, b=b: pastry(m, a, b), 1.4, 0.15)
    for i in range(4):
        add(f"phone{i}", lambda i=i: phone(m, i), 1.4, 0.3)
        add(f"parcel{i}", lambda i=i: carton(m, (34, 35, 36, 38)[i], 0.1, 0.17, 0.055), 1.3, 0.3)
    add("bear", lambda: bear(m), 1.0, 0.08)
    add("toycar", lambda: toycar(m), 1.2, 0.12)
    add("ledger", lambda: ledger(m), 1.0, 0.15)
    add("bangles", lambda: bangles(m), 1.1, 0.06)
    add("necklace", lambda: necklace(m), 1.3, 0.08)
    for i, k in enumerate((0, 1, 6, 10, 11, 12, 13, 14, 15, 26)):
        add(f"strip{i}", lambda i=i, k=k: strip(m, k, 0.095 if i % 3 else 0.12, 9 if i % 3 else 7), 1.3, 0.35)
    for i in range(3):
        add(f"bigjar{i}", lambda i=i: bigjar(m, i), 1.0, 0.06)
    for i, (fill, k) in enumerate(((m.cola, 16), (m.lime, 5), (m.oil, 20))):
        add(f"soda{i}", lambda fill=fill, k=k: soda(m, fill, k), 1.3, 0.1)
    for i, k in enumerate((10, 8, 14)):
        add(f"woven{i}", lambda k=k: woven(m, k), 0.8, 0.2)
    add("polybag", lambda: polybag(m), 0.9, 0.1)
    add("grain", lambda: grain(m), 1.6, 0.3)
    add("calculator", lambda: calculator(m), 1.2, 0.2)
    lib.make(out, "wares", px, samples)
