"""Things of the town that the game shows: totos, the player's home and the train. Metres; the front of a vehicle looks to -y."""
import math
import random

import bpy

import kit
from kit import Nodes, box, card, glass, lathe, leather, picture, place, plain, rgb, rod, rubber, slab, steel, tube, worn


def arc(cx, cy, r, a, b, n=12):
    return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def side_slab(outline, width, mat, x=0.0, bevel=0.012, holes=()):
    """An outline in y and z, as wide as width along x."""
    return slab(outline, holes, width, mat, (x - 0, 0, 0), (90, 0, 90), bevel)


# ---------------------------------------------------------------- toto

def _wheel(x, y, tyre, rim, r=0.25, w=0.055):
    prof = [(r - 0.075, -w * 0.8), (r - 0.05, -w), (r - 0.018, -w * 0.95), (r - 0.004, -w * 0.6), (r, 0), (r - 0.004, w * 0.6), (r - 0.018, w * 0.95), (r - 0.05, w), (r - 0.075, w * 0.8)]
    parts = [lathe(prof, tyre, steps=96), lathe([(r - 0.07, -w * 0.8), (r - 0.06, -w * 0.9), (r - 0.075, -w * 0.45), (r - 0.09, 0), (r - 0.075, w * 0.45), (r - 0.06, w * 0.9), (r - 0.07, w * 0.8)], rim, steps=96)]
    for k in range(0 if kit.LEAN else 56):
        a = k * math.tau / 56
        parts.append(box((0.012, 0.011, w * 1.5), (math.cos(a) * r, math.sin(a) * r, 0), tyre, 0.003, (14 if k % 2 else -14, 0, math.degrees(a))))
    parts.append(lathe([(0, -0.07), (0.028, -0.07), (0.045, -0.04), (0.05, 0), (0.045, 0.04), (0.028, 0.07), (0, 0.07)], rim, steps=48))
    for k in range(10):
        a, b = k * math.tau / 10, (k + 0.45) * math.tau / 10
        parts.append(rod(0.008, (math.cos(a) * 0.04, math.sin(a) * 0.04, 0.035), (math.cos(b) * (r - 0.075), math.sin(b) * (r - 0.075), 0.02), rim, 10))
        parts.append(rod(0.008, (math.cos(b) * 0.04, math.sin(b) * 0.04, -0.035), (math.cos(a) * (r - 0.075), math.sin(a) * (r - 0.075), -0.02), rim, 10))
    hub = bpy.data.objects.new("wheel", None)
    bpy.context.collection.objects.link(hub)
    for p in parts:
        p.parent = hub
    place(hub, (x, y, r), (0, 90, 0))


def toto(fine=True):
    """The blue battery rickshaw of Godda: steel tubes, a tin roof, facing benches, marigolds on the windscreen."""
    paint = worn("blue", "#1a56a8", 2.2, 0.3, chips=0.75, dirt=0.7, coat=0.35, vary=0.35, streaks=0.2)
    roof = worn("roof", "#2766b6", 2.2, 0.42, chips=0.6, dirt=0.4, vary=0.45, streaks=0.35)
    cream = worn("cream", "#e5dcc4", 2.0, 0.45, chips=0.6)
    tubes, rim = steel("tubes", 1.6, "#c6c8c8", 0.2, 0.4), steel("rim", 0.8, "#b9bcbc", 0.26, 0.5)
    tyre, black = rubber("tyre", 0.6, dust=0.7), rubber("black", 1.0, "#1b1b1d", 0.3)
    seat = leather("seat", "#7c1f1a", 1.2, 0.42, "#b98a6a")
    lamp, amber, red = glass("lamp", "#fff6dc"), plain("amber", "#d9730d", 0.15), plain("red", "#a81713", 0.15)
    mirror = plain("mirror", "#dfe5e8", 0.03, 1.0)
    floor_mat = worn("tread", "#6f7375", 1.4, 0.5, 0.8, chips=0.3, dirt=0.8)

    box((0.9, 2.05, 0.07), (0, 0.22, 0.38), paint, 0.015)
    box((0.86, 1.95, 0.012), (0, 0.22, 0.42), floor_mat, 0.002)
    for i in range(18):
        box((0.8, 0.012, 0.008), (0, -0.7 + i * 0.105, 0.427), floor_mat, 0.003)
    # Front: an apron that leans back, a nose and the windscreen above.
    apron = [(-0.86, 0.34), (-1.0, 0.5), (-1.045, 0.72), (-1.0, 0.93), (-0.94, 0.99), (-0.88, 0.99), (-0.93, 0.9), (-0.975, 0.72), (-0.94, 0.52), (-0.8, 0.4)]
    side_slab(apron, 0.82, paint, bevel=0.012)
    box((0.86, 0.03, 0.035), (0, -0.925, 1.0), tubes, 0.012, (12, 0, 0))
    card(0.62, 0.14, (0, -1.043, 0.84), picture("name", "toto.png", 0.35, age=0.25, size=0.8, coat=0.3), (-9, 0, 0))
    card(0.34, 0.085, (0, -1.043, 0.5), picture("plate", "plate.png", 0.4, age=0.25, size=0.6), (17, 0, 0))
    for x in (-0.31, 0.31):
        lathe([(0, 0.02), (0.05, 0.015), (0.062, 0), (0.05, -0.02), (0.02, -0.036), (0, -0.04)], amber, (x, -1.05, 0.69), (-90, 0, 0), steps=32)
        lathe([(0.055, -0.012), (0.07, -0.008), (0.072, 0.01)], tubes, (x, -1.05, 0.69), (-90, 0, 0), steps=48)
    lathe([(0, 0.09), (0.09, 0.07), (0.125, 0.02), (0.13, 0), (0.118, -0.012), (0.108, -0.004), (0.085, 0.045), (0, 0.075)], tubes, (0, -1.08, 0.67), (-90, 0, 0), steps=64)
    lathe([(0, -0.025), (0.06, -0.02), (0.108, -0.002)], lamp, (0, -1.08, 0.67), (-90, 0, 0), steps=64)
    lathe([(0, 0.0), (0.014, -0.012), (0.018, 0.03), (0, 0.04)], plain("bulb", "#ffe9a8", 0.2, 0, 1.5), (0, -1.05, 0.67), (-90, 0, 0), steps=24)
    lean = 11
    card(0.8, 0.62, (0, -0.86, 1.33), glass("screen", "#eef6f4", 0.01), (-lean, 0, 0), 8, lambda u, v: (0, -0.03 * (1 - (2 * u - 1) ** 2), 0))
    ends = [((x, -0.92, 1.0), (x, -0.8, 1.68)) for x in (-0.42, 0.42)]
    for a, b in ends:
        rod(0.017, a, b, tubes)
    rod(0.014, (-0.42, -0.82, 1.62), (0.42, -0.82, 1.62), black)
    rod(0.006, (0.05, -0.94, 1.03), (0.24, -0.9, 1.4), black, 12)
    # Posts, rails and roof.
    for x in (-0.44, 0.44):
        for y in (-0.42, 0.2, 1.18):
            rod(0.016, (x, y, 0.4), (x, y, 1.72), tubes)
        tube([(x, -0.42, 0.95), (x, -0.1, 0.95), (x, 0.0, 0.88), (x, 0.0, 0.42)], 0.013, tubes)
        tube([(x, 1.18, 1.12), (x, 0.62, 1.12), (x, 0.52, 1.02), (x, 0.52, 0.42)], 0.013, tubes)
        for z in (0.62, 0.78):
            rod(0.008, (x, 0.53, z), (x, 1.17, z), tubes, 12)
        box((0.03, 1.02, 0.2), (x * 1.03, 0.72, 0.5), paint, 0.01)
        box((0.012, 0.98, 0.03), (x * 1.075, 0.72, 0.52), cream, 0.004)
        box((0.12, 0.42, 0.03), (x * 1.12, 0.12, 0.3), tubes, 0.01)

    def tin(u, v):
        s, t = 2 * u - 1, 2 * v - 1
        return (0, 0.055 * (1 - s * s) * (1 - 0.35 * t * t) + 0.0045 * math.sin(v * 95), 0)

    sheet = card(1.06, 2.36, (0, 0.18, 1.74), roof, (90, 180, 0), 90, lambda u, v: (0, -tin(u, v)[1], 0))
    m = sheet.modifiers.new("thick", "SOLIDIFY")
    m.thickness = 0.012
    for x in (-0.53, 0.53):
        rod(0.017, (x, -1.0, 1.735), (x, 1.36, 1.735), cream)
    for y in (-1.0, 1.36):
        rod(0.017, (-0.53, y, 1.735), (0.53, y, 1.735), cream)
    if fine:
        # The luggage rail on the roof.
        for y in (-0.2, 0.45, 1.1):
            for x in (-0.4, 0.4):
                rod(0.008, (x, y, 1.75), (x, y, 1.87), tubes, 12)
        tube([(-0.4, -0.2, 1.87), (0.4, -0.2, 1.87), (0.4, 1.1, 1.87), (-0.4, 1.1, 1.87)], 0.011, tubes, True, False)
    # Fringe along the roof.
    fringe = kit.cloth("fringe", "#d8a21f", 0.8, 200, soil=0.25)
    for x in (-0.52, 0.52):
        card(2.3, 0.1, (x, 0.18, 1.685), fringe, (0, 0, 90), 80, lambda u, v: (0, 0.012 * math.sin(u * 110) * (1 - v), 0.022 * abs(math.sin(u * 48)) * (1 - v)))
    # Benches.
    for y, z, d in ((-0.3, 0.72, 0.34), (0.22, 0.74, 0.34), (1.0, 0.74, 0.36)):
        box((0.8, d - 0.03, z - 0.5), (0, y, 0.42 + (z - 0.5) / 2), paint, 0.01)
        box((0.84, d, 0.11), (0, y, z), seat, 0.045)
    for y, lean_back in ((0.03, -8), (1.2, 8)):
        box((0.84, 0.08, 0.36), (0, y, 1.0), seat, 0.036, (-lean_back, 0, 0))
    # Steering.
    rod(0.02, (0, -0.86, 0.45), (0, -0.7, 1.05), black)
    tube([(-0.33, -0.52, 1.08), (-0.2, -0.64, 1.08), (0, -0.7, 1.05), (0.2, -0.64, 1.08), (0.33, -0.52, 1.08)], 0.013, tubes)
    for s in (-1, 1):
        rod(0.02, (s * 0.25, -0.6, 1.08), (s * 0.35, -0.5, 1.08), black)
        tube([(s * 0.42, -0.88, 1.2), (s * 0.55, -0.93, 1.26), (s * 0.57, -0.93, 1.34)], 0.007, tubes)
        box((0.13, 0.03, 0.17), (s * 0.58, -0.93, 1.4), black, 0.012, (0, 0, s * -12))
        card(0.11, 0.15, (s * 0.58, -0.912, 1.4), mirror, (0, 0, 180 + s * -12))
    # Wheels, fork and mudguards.
    _wheel(0, -0.98, tyre, rim)
    for x in (-0.4, 0.4):
        _wheel(x, 0.86, tyre, rim)
    for s in (-1, 1):
        rod(0.016, (s * 0.075, -0.98, 0.25), (s * 0.075, -0.9, 0.62), black)
    for x, y, r in ((0, -0.98, 0.29), (-0.42, 0.86, 0.3), (0.42, 0.86, 0.3)):
        outer, inner = arc(y, 0.25, r, 15, 165), arc(y, 0.25, r - 0.012, 165, 15)
        side_slab(outer + inner, 0.15, paint, x, 0.003)
    for x in (-0.36, 0.36):
        box((0.1, 0.02, 0.07), (x, 1.26, 0.5), red, 0.012)
    if fine:
        petal = [Nodes(f"petal{i}").done(Base_Color=rgb(c), Roughness=0.8, Subsurface_Weight=0.2, Subsurface_Radius=(0.02, 0.01, 0.005)) for i, c in enumerate(("#f08a0a", "#f6b416"))]
        rnd = random.Random(8)
        for i in range(27):
            t = i / 26
            x = -0.4 + 0.8 * t
            z = 1.6 - 0.17 * math.sin(t * math.pi)
            y = -0.865 - 0.03 - (1.6 - z) * 0.2 - 0.03 * math.sin(t * math.pi)
            head = lathe([(0, -0.02), (0.016, -0.014), (0.023, 0), (0.016, 0.014), (0, 0.02)], petal[(i // 3) % 2], (x, y, z), (rnd.uniform(0, 360), rnd.uniform(0, 360), 0), steps=18, wobble=lambda a, z: 0.16 * math.sin(a * 6))
            d = head.modifiers.new("ruffle", "SUBSURF")
            d.levels = d.render_levels = 0 if kit.LEAN else 1
