"""What the shops are furnished with: chairs, scales, screens, machines, tools and dummies. Many are scans from Poly Haven.

Metres; a thing stands in the middle of the ground and its front looks to -y. The game paints those that are made in white.
"""
import math

import bpy
from mathutils import Vector

from kit import box, brass, card, cloth, disc, lathe, own, picture, place, plain, rod, rubber, steel, tube, worn
from library import Library, coated, fetch
from stalls import WHITE, tile, told


class Mats:
    """All materials, each made once."""

    def __init__(self):
        self.paint = told(worn("paint", WHITE, 0.8, 0.35, chip="#5a4a3a", chips=0.3, dirt=0.45, vary=0.2))
        self.plastic = told(worn("plastic", WHITE, 0.4, 0.38, chips=0.0, dirt=0.4, vary=0.2, grain=0.08))
        self.white, self.cream = worn("white", "#e9e7df", 0.6, 0.32, chips=0.1, dirt=0.4, vary=0.15), worn("cream", "#ddd2b4", 0.5, 0.4, chips=0.1, dirt=0.5)
        self.black, self.dark = plain("black", "#141416", 0.45), worn("dark", "#26282c", 0.5, 0.42, chips=0.05, dirt=0.35)
        self.iron = worn("iron", "#34373a", 0.8, 0.45, 0.7, chips=0.3, dirt=0.5, chip="#6a4a35")
        self.steel, self.bright = steel("steel", 0.6, "#c0c4c6", 0.22, 0.08), steel("bright", 0.4, "#d6d9db", 0.13, 0.02)
        self.brass, self.rubber = brass("brass", 0.3), rubber("rubber", 0.5, dust=0.35)
        self.hide = worn("hide", "#1c1a1a", 0.6, 0.34, chips=0.0, dirt=0.3, vary=0.3, grain=0.35)
        self.towel = cloth("towel", "#c98a6a", 0.5, 160, soil=0.3)
        self.cotton = told(cloth("cotton", WHITE, 0.6, 330, soil=0.12))
        self.zari, self.under = cloth("zari", "#c79a3a", 0.2, 200, soil=0.1), cloth("under", "#efe8da", 0.5, 300, soil=0.1)
        self.skin = plain("skin", "#c99a78", 0.42)
        self.screen, self.mirror = plain("screen", "#0b0d11", 0.08), plain("mirror", "#e8eef0", 0.02, 1.0)
        self.red, self.green, self.blue = plain("red", "#b3201a", 0.35), plain("green", "#1f7a43", 0.4), worn("blue", "#2a72a8", 0.4, 0.4, chips=0.1, dirt=0.45)
        self.wood = worn("wood", "#6b4426", 0.8, 0.5, chips=0.15, dirt=0.5, vary=0.5, grain=0.4)
        self.stone = worn("stone", "#a49c8e", 0.6, 0.9, chips=0.0, dirt=0.5, vary=0.4, grain=0.8)
        self.dial, self.dates = picture("dial", "dial.png", 0.4, age=0.12, size=0.6), picture("dates", "calendars.png", 0.5, age=0.12, size=0.6)
        self.paper = plain("paper", "#eee8d8", 0.8)
        self.lit = told(plain("glass", "#dfeeee", 0.03), "glass")


def legs(m, w, d, h, r=0.013, mat=None):
    for x in (-1, 1):
        for y in (-1, 1):
            rod(r, (x * w, y * d, 0), (x * w * 0.94, y * d * 0.94, h), mat or m.steel, 24)


def office_chair(m):
    """The shopkeeper's swivel chair, with a towel over its back."""
    for k in range(5):
        a = k * math.tau / 5 + 0.3
        box((0.3, 0.04, 0.03), (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.085), m.black, 0.012, (0, 5, math.degrees(a)))
        lathe([(0, -0.014), (0.026, -0.014), (0.028, 0), (0.026, 0.014), (0, 0.014)], m.black, (math.cos(a) * 0.29, math.sin(a) * 0.29, 0.028), (90, 0, math.degrees(a)), 40)
    rod(0.026, (0, 0, 0.09), (0, 0, 0.42), m.steel, 30)
    q = box((0.5, 0.5, 0.1), (0, 0, 0.47), m.hide, 0.045, cuts=4)
    q = box((0.48, 0.09, 0.66), (0, 0.27, 0.87), m.hide, 0.04, (-9, 0, 0), cuts=5)
    for v in q.data.vertices:
        v.co.y += 0.06 * (v.co.x / 0.24) ** 2 * -1
    for s in (-1, 1):
        tube([(s * 0.24, 0.19, 0.5), (s * 0.31, 0.19, 0.6), (s * 0.31, 0.12, 0.69), (s * 0.31, -0.13, 0.7), (s * 0.3, -0.19, 0.62), (s * 0.25, -0.15, 0.48)], 0.019, m.black)
    drape = lambda side: lambda u, v: (0.012 * math.sin(v * 7 + side), 0.012 * math.sin(u * 13 + v * 3) - 0.05 * ((u - 0.5) * 1.6) ** 2, 0.01 * math.sin(u * 8))
    card(0.4, 0.4, (0, 0.225, 1.0), m.towel, (-9, 0, 0), 11, drape(0))
    card(0.4, 0.34, (0.01, 0.36, 1.05), m.towel, (-7, 0, 0), 11, drape(2))
    card(0.4, 0.1, (0, 0.31, 1.215), m.towel, (-94, 0, 0), 8, lambda u, v: (0, -0.02 * math.sin(math.pi * v), 0))


def flat_tv(m, w=0.98):
    h = w * 0.575
    box((w, 0.045, h), (0, 0.01, h / 2 + 0.07), m.black, 0.008)
    box((w * 0.975, 0.004, h * 0.93), (0, -0.0135, h / 2 + 0.078), m.screen, 0.001)
    for s in (-1, 1):
        tube([(s * w * 0.32, -0.09, 0.008), (s * w * 0.3, 0, 0.07), (s * w * 0.32, 0.09, 0.008)], 0.008, m.black)
    box((0.05, 0.006, 0.008), (0, -0.014, 0.085), m.steel, 0.001)


def computer(m):
    """A monitor with its keyboard and mouse."""
    box((0.5, 0.035, 0.31), (0, 0.06, 0.29), m.black, 0.008)
    box((0.475, 0.003, 0.272), (0, 0.0412, 0.297), m.screen, 0.001)
    box((0.06, 0.03, 0.15), (0, 0.09, 0.11), m.black, 0.006)
    box((0.22, 0.17, 0.014), (0, 0.09, 0.007), m.black, 0.005)
    box((0.42, 0.14, 0.018), (0, -0.12, 0.01), m.dark, 0.005, (3, 0, 0))
    for j in range(4):
        for i in range(14):
            box((0.024, 0.024, 0.008), (-0.187 + i * 0.0288, -0.165 + j * 0.03, 0.021 + j * 0.0015), m.black, 0)
    q = lathe([(0, -0.016), (0.022, -0.012), (0.028, 0), (0.02, 0.016), (0, 0.02)], m.black, (0.28, -0.12, 0.015), steps=40)
    q.scale = (1, 1.6, 0.9)


def fridge(m):
    """The glass-doored cooler with its rows of bottles left to the game."""
    w, d, h = 0.6, 0.6, 1.75
    box((w, d, 0.24), (0, 0, 0.12), m.paint, 0.01)
    box((w, 0.03, h), (0, d / 2 - 0.015, h / 2), m.white, 0.005)
    for s in (-1, 1):
        box((0.035, d - 0.04, h - 0.24), (s * (w / 2 - 0.0175), 0.02, 0.24 + (h - 0.24) / 2), m.paint, 0.006)
    box((w, d - 0.02, 0.2), (0, 0.01, h - 0.1), m.paint, 0.012)
    for x, z, a, b in ((-w / 2 + 0.025, 0.9, 0.045, 1.3), (w / 2 - 0.025, 0.9, 0.045, 1.3), (0, 0.27, w, 0.045), (0, 1.53, w, 0.045)):
        box((a, 0.035, b), (x, -d / 2 + 0.018, z), m.dark, 0.005)
    box((w - 0.09, 0.004, 1.22), (0, -d / 2 + 0.016, 0.9), m.lit, 0)
    box((0.02, 0.03, 0.4), (w / 2 - 0.03, -d / 2 - 0.018, 0.95), m.steel, 0.006)
    for z in (0.3, 0.6, 0.9, 1.2):
        for k in range(8):
            rod(0.0028, (-w / 2 + 0.04, -0.2 + k * 0.06, z), (w / 2 - 0.04, -0.2 + k * 0.06, z), m.bright, 12)
    for k in range(7):
        box((w * 0.7, 0.004, 0.009), (0, -d / 2 - 0.001, 0.06 + k * 0.02), m.dark, 0.001)


def freezer(m):
    """A chest freezer with two sliding lids."""
    w, d, h = 1.1, 0.62, 0.84
    box((w, d, h - 0.1), (0, 0, 0.07 + (h - 0.14) / 2), m.white, 0.02)
    box((w + 0.012, d + 0.012, 0.05), (0, 0, h - 0.045), m.paint, 0.01)
    for s in (-1, 1):
        box((w * 0.5, d * 0.92, 0.028), (s * w * 0.245, 0, h - 0.012 + 0.012 * (s > 0)), m.white, 0.008)
        box((0.02, 0.2, 0.018), (s * w * 0.44, 0, h + 0.012 + 0.012 * (s > 0)), m.steel, 0.004)
        for y in (-1, 1):
            lathe([(0, 0), (0.024, 0), (0.026, 0.07), (0, 0.07)], m.black, (s * w * 0.44, y * d * 0.4, 0), steps=36)
    for k in range(8):
        box((0.2, 0.004, 0.008), (w * 0.33, -d / 2 - 0.001, 0.14 + k * 0.02), m.dark, 0.001)


def table_fan(m):
    lathe([(0, 0), (0.11, 0), (0.115, 0.012), (0.09, 0.03), (0.03, 0.045), (0.02, 0.06), (0, 0.06)], m.plastic, steps=66)
    rod(0.015, (0, 0.02, 0.05), (0, 0.03, 0.27), m.plastic, 26)
    lathe([(0, -0.06), (0.04, -0.055), (0.052, -0.02), (0.05, 0.05), (0, 0.055)], m.plastic, (0, 0.055, 0.31), (90, 0, 0), 50)
    for k in range(3):
        a = k * math.tau / 3
        q = card(0.1, 0.13, (math.sin(a) * 0.085, -0.03, 0.31 + math.cos(a) * 0.085), m.blue, (0, math.degrees(a), 0), 5, lambda u, v: ((u - 0.5) * 0.05 * v, 0.03 * (u - 0.5), 0))
    for r, y in ((0.17, -0.02), (0.165, -0.055), (0.11, -0.075), (0.05, -0.083), (0.165, 0.012)):
        lathe([(r - 0.0025, 0), (r, 0.0025), (r + 0.0025, 0), (r, -0.0025), (r - 0.0025, 0)], m.bright, (0, y, 0.31), (90, 0, 0), 76)
    for k in range(16):
        a = k * math.tau / 16
        c = lambda r, y: (math.sin(a) * r, y, 0.31 + math.cos(a) * r)
        w = tube([c(0.03, -0.085), c(0.11, -0.076), c(0.165, -0.055), c(0.17, -0.02), c(0.165, 0.012)], 0.0014, m.bright)
        w.data.bevel_resolution = 0


def sewing(m):
    """The black sewing machine on its treadle table."""
    box((1.0, 0.46, 0.03), (0, 0, 0.735), m.wood, 0.006)
    for s in (-1, 1):
        for y in (-0.17, 0.17):
            tube([(s * 0.36, y, 0.72), (s * 0.3, y * 0.55, 0.45), (s * 0.31, y * 0.5, 0.25), (s * 0.37, y * 1.1, 0.015)], 0.013, m.iron, flat=(0.02, 0.008))
        for z in (0.2, 0.42, 0.62):
            rod(0.008, (s * 0.31, -0.1, z), (s * 0.31, 0.1, z), m.iron, 16)
    rod(0.01, (-0.33, 0, 0.12), (0.33, 0, 0.12), m.iron, 18)
    box((0.36, 0.26, 0.014), (0, -0.02, 0.13), m.iron, 0.004, (10, 0, 0))
    lathe([(0.13, -0.01), (0.15, -0.01), (0.155, 0), (0.15, 0.01), (0.13, 0.01), (0.13, -0.01)], m.iron, (0.27, 0.0, 0.32), (0, 90, 0), 76)
    for k in range(4):
        a = k * math.pi / 4
        rod(0.006, (0.27, math.cos(a) * 0.14, 0.32 + math.sin(a) * 0.14), (0.27, -math.cos(a) * 0.14, 0.32 - math.sin(a) * 0.14), m.iron, 12)
    x = 0.1
    box((0.4, 0.17, 0.035), (x, 0.03, 0.768), m.black, 0.01)
    tube([(x + 0.13, 0.03, 0.78), (x + 0.13, 0.03, 0.9), (x + 0.11, 0.03, 0.985), (x + 0.03, 0.03, 1.005), (x - 0.1, 0.03, 1.0), (x - 0.15, 0.03, 0.985)], 0.034, m.black)
    box((0.055, 0.06, 0.14), (x - 0.155, 0.03, 0.965), m.black, 0.014)
    rod(0.005, (x - 0.155, 0.03, 0.79), (x - 0.155, 0.03, 0.91), m.bright, 14)
    lathe([(0, -0.012), (0.05, -0.012), (0.066, -0.008), (0.066, 0.008), (0.05, 0.012), (0, 0.012)], m.bright, (x + 0.2, 0.03, 0.96), (0, 90, 0), 66)
    box((0.13, 0.002, 0.03), (x - 0.02, -0.005, 0.995), m.brass, 0.0005)
    box((0.07, 0.09, 0.003), (x - 0.15, 0.02, 0.787), m.bright, 0.001)
    lathe([(0, 0), (0.014, 0), (0.011, 0.006), (0.011, 0.034), (0.014, 0.04), (0, 0.04)], m.red, (x + 0.06, 0.03, 1.035), steps=40)
    tube([(0.27, 0.0, 0.47), (0.29, 0.02, 0.7), (0.3, 0.03, 0.9)], 0.003, m.wood)


def switchboard(m):
    """Switches, sockets and a meter on a wooden board; hangs on a wall, its back at y = 0."""
    box((0.3, 0.035, 0.24), (0, -0.0175, 0), m.cream, 0.005)
    for i in range(4):
        box((0.05, 0.008, 0.062), (-0.105 + i * 0.062, -0.039, 0.055), m.white, 0.003)
        box((0.02, 0.012, 0.034), (-0.105 + i * 0.062, -0.044, 0.055), m.white, 0.004, (9 if i % 2 else -9, 0, 0))
    for i in range(2):
        box((0.075, 0.008, 0.075), (-0.075 + i * 0.1, -0.039, -0.045), m.white, 0.004)
        for x, z, r in ((0, 0.018, 0.006), (-0.014, -0.012, 0.0045), (0.014, -0.012, 0.0045)):
            disc(r, (-0.075 + i * 0.1 + x, -0.0435, -0.045 + z), m.black, steps=30)
    lathe([(0, 0), (0.021, 0), (0.024, 0.012), (0, 0.014)], m.plastic, (0.105, -0.036, -0.045), (90, 0, 0), 46)
    box((0.022, 0.016, 0.9), (0.08, -0.008, 0.57), m.cream, 0.003)


def calendar(m, i):
    """A calendar from a wedding house; it hangs from its nail at the origin."""
    q = card(0.3, 0.45, (0, -0.006, -0.25), m.dates, (0, 0, 0), 8, lambda u, v: (0, -0.018 * (1 - v) ** 2 * (1 + 0.6 * math.sin(u * 5 + i)), 0))
    tile(q, i, 0, 4, 1)
    for z in (-0.028, -0.47):
        box((0.306, 0.012, 0.014), (0, -0.008 if z > -0.1 else -0.026, z), m.steel, 0.002)
    tube([(-0.05, -0.008, -0.025), (0, -0.003, 0), (0.05, -0.008, -0.025)], 0.0012, m.black)


def clock(m, i):
    """A wall clock without hands, which the game puts on; its middle is at the origin and its back at y = 0."""
    lathe([(0, 0), (0.142, 0), (0.155, 0.01), (0.155, 0.032), (0.147, 0.04), (0.139, 0.034), (0.139, 0.026)], m.plastic if i == 0 else m.brass, (0, 0, 0), (90, 0, 0), 90)
    disc(0.14, (0, -0.0255, 0), m.dial, steps=90)


def dummy(m, kind):
    """A shop dummy in a kurta, a shirt or a sari, 1.62 high."""
    seg = 26

    def loft(rings, mat, waves=0.0, n=7):
        verts, faces = [], []
        for j, (z, a, b, y) in enumerate(rings):
            for i in range(seg):
                t = i * math.tau / seg
                k = 1 + waves * max(0, 1 - z / rings[-1][0]) * math.sin(t * n + j * 0.25)
                verts.append((math.cos(t) * a * k, y + math.sin(t) * b * k, z))
        for j in range(len(rings) - 1):
            for i in range(seg):
                p, q = j * seg + i, j * seg + (i + 1) % seg
                faces.append((p, q, q + seg, p + seg))
        me = bpy.data.meshes.new("dummy")
        me.from_pydata(verts, [], faces)
        layer = me.uv_layers.new(name="UVMap")
        for l in me.loops:
            c = me.vertices[l.vertex_index].co
            layer.data[l.index].uv = (math.atan2(c.y, c.x) * 0.16, c.z)
        return own(me, "dummy", mat)

    lathe([(0, 0), (0.15, 0), (0.155, 0.008), (0.02, 0.022), (0.013, 0.03), (0.013, 0.72), (0, 0.72)], m.bright, steps=60)
    loft([(1.33, 0.06, 0.055, 0.012), (1.38, 0.05, 0.05, 0.008), (1.42, 0.048, 0.052, 0.0), (1.45, 0.06, 0.074, -0.012), (1.5, 0.073, 0.092, -0.012), (1.56, 0.076, 0.096, -0.002), (1.61, 0.055, 0.074, 0.006), (1.635, 0.012, 0.016, 0.01)], m.skin)
    lathe([(0, -0.02), (0.009, -0.012), (0.012, 0), (0.007, 0.022), (0, 0.03)], m.skin, (0, -0.1, 1.51), steps=24)
    body = [(0.84, 0.165, 0.115, 0.0), (0.95, 0.155, 0.105, 0.0), (1.04, 0.13, 0.092, 0.0), (1.14, 0.148, 0.11, -0.006), (1.22, 0.165, 0.115, -0.006), (1.3, 0.172, 0.095, 0.004), (1.345, 0.12, 0.075, 0.01), (1.365, 0.062, 0.058, 0.012)]
    sleeve = {"kurta": 0.42, "shirt": 0.24, "sari": 0.16}[kind]
    for s in (-1, 1):
        lathe([(0.033, 0), (0.036, 0.1), (0.045, 0.3), (0.05, 0.5), (0.03, 0.53)], m.skin, (s * 0.235, -0.02, 0.8), (0, -s * 5, 0), 40)
        q = lathe([(0.052, 0), (0.056, 0.05), (0.064, sleeve * 0.8), (0.055, sleeve), (0.02, sleeve + 0.03)], m.cotton, (s * (0.185 + 0.02 * sleeve / 0.4 + 0.012), -0.01, 1.335 - sleeve), (0, -s * 7, 0), 44, wobble=lambda a, z: 0.04 * math.sin(a * 3 + z * 40))
    if kind == "kurta":
        loft([(0.5, 0.245, 0.17, 0.0), (0.6, 0.225, 0.155, 0.0), (0.72, 0.195, 0.135, 0.0), *body], m.cotton, 0.09, 6)
        loft([(0.497, 0.249, 0.173, 0.0), (0.535, 0.243, 0.169, 0.0)], m.zari)
        loft([(0.12, 0.13, 0.09, 0), (0.3, 0.15, 0.1, 0), (0.55, 0.17, 0.11, 0)], m.under, 0.12, 5)
        card(0.05, 0.2, (0, -0.121, 1.22), m.zari, (3, 0, 0), 3)
        for s in (-1, 1):
            card(0.13, 0.8, (s * 0.115, -0.128, 0.98), m.under, (2, 0, s * 8), 11, lambda u, v: (0.012 * math.sin(v * 6), 0.012 * math.sin(u * 17) - 0.015 * math.sin(v * 3), 0))
    elif kind == "shirt":
        loft([(0.76, 0.185, 0.128, 0.0), *body], m.cotton, 0.05, 6)
        box((0.026, 0.004, 0.52), (0, -0.124, 1.06), m.cotton, 0.001, (-2, 0, 0))
        for k in range(6):
            lathe([(0, 0), (0.0055, 0), (0.0055, 0.002), (0, 0.002)], m.white, (0, -0.127, 0.84 + k * 0.085), (90, 0, 0), 26)
        for s in (-1, 1):
            card(0.085, 0.05, (s * 0.04, -0.062, 1.345), m.cotton, (-22, s * 26, s * 20), 3)
            lathe([(0.072, 0), (0.078, 0.2), (0.092, 0.55), (0.1, 0.72)], m.dark, (s * 0.085, 0, 0.06), steps=46, wobble=lambda a, z: 0.03 * math.sin(a * 3 + z * 22))
    else:
        loft([(0.03, 0.25, 0.2, 0.0), (0.2, 0.235, 0.185, 0.0), (0.5, 0.205, 0.155, 0.0), (0.75, 0.18, 0.13, 0.0), *body], m.cotton, 0.12, 9)
        loft([(0.027, 0.256, 0.205, 0.0), (0.085, 0.251, 0.2, 0.0)], m.zari, 0.0)
        for k in range(5):
            card(0.05, 0.82, (-0.05 + k * 0.026, -0.155 - 0.006 * k, 0.45), m.cotton, (-4, 0, 0), 4, lambda u, v: (0, 0.02 * abs(u - 0.5), 0))
        run = [(0.17, -0.05, 0.86), (0.1, -0.145, 0.98), (0.0, -0.155, 1.12), (-0.1, -0.125, 1.27), (-0.155, -0.03, 1.365), (-0.17, 0.09, 1.28), (-0.185, 0.15, 1.05), (-0.19, 0.165, 0.7), (-0.19, 0.17, 0.42)]
        verts, faces = [], []
        for i, p in enumerate(run):
            t = Vector(run[min(i + 1, len(run) - 1)]) - Vector(run[max(i - 1, 0)])
            out = Vector((p[0] * 0.5, p[1], 0)).normalized()
            across = t.cross(out).normalized()
            for k in range(8):
                f = (k / 7 - 0.5) * 0.2
                verts.append(tuple(Vector(p) + across * f + out * (0.007 * math.sin(k * 2.2 + i * 0.4) + 0.01)))
        for i in range(len(run) - 1):
            for k in range(7):
                faces.append((i * 8 + k, i * 8 + k + 1, i * 8 + k + 9, i * 8 + k + 8))
        me = bpy.data.meshes.new("pallu")
        me.from_pydata(verts, [], faces)
        layer = me.uv_layers.new(name="UVMap")
        for l in me.loops:
            layer.data[l.index].uv = (l.vertex_index % 8 * 0.03, l.vertex_index // 8 * 0.2)
        ob = own(me, "pallu", m.cotton)
        me.materials.append(m.zari)
        for p in me.polygons:
            p.material_index = 1 if p.index % 7 in (0, 6) or p.index >= 7 * 7 else 0


def scales(m):
    """Beam scales with blue pans on a post, as in every small shop."""
    box((0.2, 0.14, 0.02), (0, 0, 0.01), m.iron, 0.004)
    rod(0.01, (0, 0, 0.02), (0, 0, 0.5), m.iron, 24)
    tube([(-0.21, 0, 0.478), (-0.1, 0, 0.49), (0, 0, 0.496), (0.1, 0, 0.49), (0.21, 0, 0.478)], 0, m.iron, flat=(0.01, 0.005))
    lathe([(0.012, -0.004), (0.018, 0), (0.012, 0.004)], m.iron, (0, 0, 0.52), (90, 0, 0), 30)
    for s in (-1, 1):
        z = 0.06 if s < 0 else 0.075
        lathe([(0, 0), (0.05, 0.002), (0.09, 0.012), (0.115, 0.03), (0.118, 0.031), (0.09, 0.015), (0, 0.005)], m.blue, (s * 0.21, 0, z), steps=70)
        for k in range(3):
            a = k * math.tau / 3 + 0.5
            rod(0.0018, (s * 0.21, 0, 0.475), (s * 0.21 + math.cos(a) * 0.112, math.sin(a) * 0.112, z + 0.03), m.iron, 6)
    for i, r in enumerate((0.022, 0.018, 0.014)):
        lathe([(0, 0), (r, 0), (r, r * 1.2), (r * 0.4, r * 1.3), (r * 0.4, r * 1.8), (0, r * 1.8)], m.iron, (-0.05 + i * 0.05, -0.12, 0), steps=36)


def mill(m):
    """A flour mill: the hopper, the case with its stones, the motor and its belt."""
    for x in (-1, 1):
        for y in (-1, 1):
            box((0.06, 0.06, 0.55), (x * 0.3, y * 0.24, 0.275), m.paint, 0.006)
    box((0.7, 0.58, 0.05), (0, 0, 0.56), m.paint, 0.008)
    lathe([(0, -0.17), (0.27, -0.17), (0.3, -0.15), (0.3, 0.15), (0.27, 0.17), (0, 0.17)], m.paint, (0, 0, 0.88), (90, 0, 0), 90)
    lathe([(0.06, 0), (0.1, 0), (0.1, 0.012), (0.06, 0.012)], m.steel, (0, -0.172, 0.88), (90, 0, 0), 60)
    for k in range(6):
        a = k * math.tau / 6
        lathe([(0, 0), (0.014, 0), (0.014, 0.012), (0, 0.014)], m.steel, (math.sin(a) * 0.24, -0.17, 0.88 + math.cos(a) * 0.24), (90, 0, 0), 20)
    verts = [(x * w, y * w * 0.9, z) for z, w in ((1.15, 0.09), (1.28, 0.1), (1.62, 0.3), (1.7, 0.3)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = bpy.data.meshes.new("hopper")
    me.from_pydata(verts, [], [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(3) for i in range(4)])
    me.uv_layers.new(name="UVMap")
    own(me, "hopper", m.steel, smooth=False)
    box((0.13, 0.3, 0.09), (0.1, -0.3, 0.66), m.steel, 0.006, (28, 0, 0))
    lathe([(0, 0), (0.11, 0), (0.12, 0.03), (0.12, 0.3), (0.1, 0.34), (0, 0.34)], m.iron, (0.55, 0.05, 0.16), (90, 0, 0), 70)
    for y, z, r in ((0.24, 0.88, 0.2), (0.24, 0.16, 0.07)):
        lathe([(0, -0.02), (r, -0.02), (r * 0.93, 0), (r, 0.02), (0, 0.02)], m.iron, (0 if z > 0.5 else 0.55, y, z), (90, 0, 0), 76)


def tandoor(m):
    q = lathe([(0, 0), (0.36, 0), (0.4, 0.06), (0.41, 0.4), (0.37, 0.68), (0.27, 0.8), (0.2, 0.83), (0.185, 0.81), (0.2, 0.7), (0.26, 0.4), (0, 0.3)], m.stone, steps=90, wobble=lambda a, z: 0.012 * math.sin(a * 5 + z * 9))
    lathe([(0.2, 0.815), (0.215, 0.835), (0.2, 0.845), (0.187, 0.83), (0.2, 0.815)], m.iron, steps=80)


def bike_tyre(m, r=0.3):
    """A new tyre with its tread, standing."""
    lathe([(r * 0.73, -0.03), (r * 0.8, -0.043), (r * 0.92, -0.046), (r * 0.985, -0.03), (r, 0), (r * 0.985, 0.03), (r * 0.92, 0.046), (r * 0.8, 0.043), (r * 0.73, 0.03), (r * 0.76, 0.0), (r * 0.73, -0.03)], m.rubber, (0, 0, r), (90, 0, 0), 100)
    for k in range(26):
        a = k * math.tau / 26
        for s in (-1, 1):
            box((0.034, 0.026, 0.008), (math.sin(a) * (r - 0.0005), s * 0.017, r + math.cos(a) * (r - 0.0005)), m.rubber, 0, (0, math.degrees(a), s * 24))


def glassbox(m):
    """The box of glass in a steel frame that stands on the end of a counter, 0.6 x 0.35 x 0.45."""
    w, d, h = 0.3, 0.175, 0.45
    for x in (-1, 1):
        for y in (-1, 1):
            box((0.018, 0.018, h), (x * w, y * d, h / 2), m.steel, 0.002)
        for z in (0.009, h - 0.009):
            box((0.018, d * 2, 0.018), (x * w, 0, z), m.steel, 0.002)
    for y in (-1, 1):
        for z in (0.009, h - 0.009):
            box((w * 2, 0.018, 0.018), (0, y * d, z), m.steel, 0.002)
    box((w * 2, d * 2, 0.006), (0, 0, 0.006), m.white, 0.001)
    box((w * 2, 0.004, h), (0, -d, h / 2), m.lit, 0)
    for x in (-1, 1):
        box((0.004, d * 2, h), (x * w, 0, h / 2), m.lit, 0)


def mirror(m):
    """A framed mirror; its back at y = 0, its middle at the origin."""
    box((0.6, 0.012, 0.9), (0, -0.008, 0), m.mirror, 0.001)
    for x, z, a, b in ((0, 0.46, 0.66, 0.045), (0, -0.46, 0.66, 0.045), (-0.31, 0, 0.045, 0.9), (0.31, 0, 0.045, 0.9)):
        box((a, 0.03, b), (x, -0.016, z), m.wood, 0.008)


def tubelight(m):
    """The holder of a tube light, 1.24 m; the game adds the tube. Its back at y = 0."""
    box((1.24, 0.032, 0.045), (0, -0.016, 0.02), m.white, 0.005)
    for s in (-1, 1):
        box((0.022, 0.055, 0.04), (s * 0.6, -0.045, 0.004), m.white, 0.006)
    lathe([(0, 0), (0.011, 0), (0.011, 0.03), (0, 0.032)], m.cream, (0.36, -0.03, 0.02), (90, 0, 0), 30)


SCANS = {
    # name in the game: scan, height, faces, turn, only the parts called so, bleached
    "chair-plastic": ("plastic_monobloc_chair_01", 0.86, 1100, 0, None, True),
    "chair-wood": ("painted_wooden_chair_01", 0.92, 724, 0, None, False),
    "chair-school": ("SchoolChair_01", 0.86, 1200, 0, None, False),
    "chair-barber": ("BarberShopChair_01", 1.3, 3000, 0, None, False),
    "stool-metal": ("metal_stool_01", 0.7, 900, 0, None, False),
    "stool-wood": ("wooden_stool_01", 0.44, 900, 0, None, False),
    "sofa": ("Sofa_01", 0.8, 2200, 0, None, True),
    "bench-old": ("painted_wooden_bench", 0.86, 630, 0, None, False),
    "table-wood": ("WoodenTable_01", 0.55, 952, 0, None, False),
    "desk": ("metal_office_desk", 0.77, 2200, 0, None, False),
    "camera": ("Camera_01", 0.09, 1800, 0, "Camera_01", False),
    "tv-old": ("Television_01", 0.46, 1300, 0, None, False),
    "tv-small": ("television_02", 0.41, 1300, 0, None, False),
    "laptop": ("classic_laptop", 0.28, 1800, 0, None, False),
    "radio": ("boombox", 0.3, 1800, 0, None, False),
    "cassette": ("cassette_player", 0.2, 900, 0, None, False),
    "oven": ("vintage_microwave", 0.36, 1500, 0, None, False),
    "kettle-electric": ("vintage_electric_kettle", 0.25, 1300, 0, None, False),
    "fan-ceiling": ("ceiling_fan", 0.42, 2200, 0, None, False),
    "drill": ("Drill_01", 0.19, 1000, 0, None, False),
    "wrench": ("adjustable_wrench", 0.25, 700, 0, None, False),
    "spanner": ("combination_wrench", 0.02, 500, 0, None, False),
    "pipe-wrench": ("pipe_wrench", 0.38, 900, 0, None, False),
    "hammer": ("cross_pein_hammer", 0.31, 600, 0, None, False),
    "saw": ("handsaw_wood", 0.16, 600, 90, None, False),
    "pliers": ("pliers", 0.18, 700, 0, None, False),
    "screwdriver": ("screwdriver", 0.21, 500, 0, None, True),
    "tape": ("measuring_tape_01", 0.07, 600, 90, None, False),
    "vice": ("bench_vice_01", 0.25, 1400, 0, "bench_vice", False),
    "toolbox": ("metal_toolbox", 0.32, 1800, 90, None, False),
    "toolcart": ("tool_cart", 0.94, 3000, 0, None, False),
    "toolchest": ("metal_tool_chest", 0.9, 2200, 0, "metal_tool_chest", False),
    "compressor": ("old_military_compressor", 0.8, 3500, 0, None, False),
    "footpump": ("tire_pump", 0.58, 1200, 0, None, False),
    "tyre-car": ("old_tyre", 0.6, 1500, 0, None, False),
    "rim": ("rusted_wheel_rim_01", 0.4, 1500, 0, None, False),
    "cement": ("cement_bag", 0.17, 844, 90, None, False),
    "oilcan": ("small_oil_can_01", 0.22, 1000, 0, None, False),
    "oiltin": ("oil_tin", 0.22, 800, 90, None, False),
    "lubricant": ("lubricant_spray", 0.17, 700, 0, None, False),
    "spraycan": ("spray_paint_bottles", 0.2, 900, 0, "bottles", False),
    "cleaner0": ("all_purpose_cleaner", 0.29, 800, 90, None, False),
    "cleaner1": ("bleach_bottle", 0.27, 800, 0, None, False),
    "cleaner2": ("multi_cleaner_bottle", 0.23, 800, 0, None, False),
    "cleaner3": ("multi_cleaner_5_litre", 0.29, 900, 0, None, False),
    "gallon": ("plastic_bottle_gallon", 0.27, 1100, 0, None, False),
    "thermos": ("plastic_thermos", 0.31, 900, 0, None, False),
    "jug": ("metal_jug", 0.26, 1000, 0, None, False),
    "bulb": ("lightbulb_led", 0.11, 600, 0, None, False),
    "goblets": ("brass_goblets", 0.2, 1500, 0, None, False),
    "vase0": ("brass_vase_01", 0.5, 1300, 0, None, False),
    "vase1": ("brass_vase_02", 0.4, 1100, 0, None, False),
    "vase2": ("ceramic_vase_01", 0.32, 900, 0, None, False),
    "pan-brass": ("brass_pan_01", 0.05, 800, 0, None, False),
    "duck": ("rubber_duck_toy", 0.16, 800, 0, None, False),
    "ball": ("football", 0.2, 700, 0, "football_inflated", False),
    "pens": ("stationery_supplies", 0.16, 1300, 0, None, False),
    "firstaid": ("medical_box", 0.12, 900, 0, None, False),
    "cushions": ("throw_pillows_01", 0.4, 1500, 0, None, True),
    "suitcase": ("vintage_suitcase", 0.52, 1800, 0, "suitcase_01", False),
    "plant": ("potted_plant_04", 0.32, 2200, 0, None, False),
    "croissant": ("croissant", 0.055, 500, 0, None, False),
}


def scan(name):
    file, high, faces, turn, only, white = SCANS[name]
    obs = fetch(file, high, (0, 0, turn), faces=faces, only=only)
    if white:
        coated(obs)


def make(out, px=4096, samples=12):
    lib = Library()
    m = Mats()
    for name in SCANS:
        lib.item(name, lambda name=name: scan(name), 0.8 if SCANS[name][1] > 0.5 else 1.3, 0.12)
    add = lib.item
    add("chair-office", lambda: office_chair(m), 0.8, 0.12)
    add("tv-flat", lambda: flat_tv(m), 0.6, 0.3)
    add("computer", lambda: computer(m), 1.0, 0.15)
    add("fridge", lambda: fridge(m), 0.6, 0.25)
    add("freezer", lambda: freezer(m), 0.7, 0.3)
    add("fan-table", lambda: table_fan(m), 1.1, 0.15)
    add("sewing", lambda: sewing(m), 0.9, 0.15)
    add("switchboard", lambda: switchboard(m), 1.3, 0.15)
    for i in range(4):
        add(f"calendar{i}", lambda i=i: calendar(m, i), 1.3, 0.2)
    for i in range(2):
        add(f"clock{i}", lambda i=i: clock(m, i), 1.3, 0.2)
    for kind in ("kurta", "shirt", "sari"):
        add(f"dummy-{kind}", lambda kind=kind: dummy(m, kind), 0.7, 0.12)
    add("scales-blue", lambda: scales(m), 1.1, 0.15)
    add("mill", lambda: mill(m), 0.6, 0.15)
    add("tandoor", lambda: tandoor(m), 0.7, 0.2)
    add("tyre-bike", lambda: bike_tyre(m), 0.9, 0.08)
    add("glassbox", lambda: glassbox(m), 0.8, 0.3)
    add("mirror", lambda: mirror(m), 0.7, 0.4)
    add("tubelight", lambda: tubelight(m), 0.8, 0.3)
    lib.make(out, "fittings", px, samples)
