"""The town in the interface: the player's toto and home, the Kargil Chowk tower and the train. Metres; the front of a vehicle looks to -y."""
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


def toto_icon():
    toto()
    kit.ground()
    kit.daylight(2.2, turn=200)
    kit.camera(320, 320, (15, -38), 70)


# ---------------------------------------------------------------- tower

def tower():
    """The Kargil Chowk tower after photographs of 2024; the clock is the game's own idea."""
    def coat(name, c):
        return worn(name, c, 4.0, 0.55, chip="#b7ae9e", chips=0.6, chip_metal=0.0, dirt=0.75, dust="#8a7a62", vary=0.45, grain=0.5, streaks=0.65)

    green, white, saffron, navy = coat("green", "#0f6a45"), coat("white", "#e9e6dc"), coat("saffron", "#d4491f"), coat("navy", "#222848")
    stone = coat("stone", "#9a9080")
    wire = plain("wire", "#1c1c1e", 0.6)

    def ring(r, z, h, mat):
        lathe([(0, z), (r - 0.05, z), (r, z + 0.05), (r, z + h - 0.03), (r - 0.03, z + h), (0, z + h)], mat, steps=128)

    ring(2.05, 0, 0.2, stone)
    box((3, 3, 0.16), (0, 0, 0.24), stone, 0.03)
    for x in (-0.95, 0.95):
        for y in (-0.95, 0.95):
            for mat, a, b, r, k in ((green, 0.3, 1.26, 0.22, 1), (white, 1.26, 2.4, 0.22, 1), (saffron, 2.4, 3.5, 0.22, 1), (green, 3.84, 6.3, 0.22, 1), (white, 6.75, 8.95, 0.2, 0.93), (saffron, 9.3, 10.75, 0.18, 0.8)):
                rod(r, (x * k, y * k, a), (x * k, y * k, b), mat, 48)
    box((2.75, 2.75, 0.42), (0, 0, 3.64), navy, 0.02)
    ring(1.78, 6.28, 0.5, green)
    ring(1.8, 8.92, 0.42, white)
    lathe([(0, 10.7), (1.22, 10.7), (1.3, 10.85), (1.36, 11.0), (1.36, 11.28), (1.3, 11.34), (1.15, 11.34), (1.12, 11.2), (0, 11.2)], saffron, steps=128)

    def arch(half, z0, z1):
        return [(half, z0)] + arc(0, z1 - half, half, 0, 180, 20) + [(-half, z0)]

    dial = picture("dial", "dial.png", 0.45, age=0.35, size=1.0)
    hand = plain("hand", "#101116", 0.4)
    for i in range(4):
        a = i * math.pi / 2
        turn = math.degrees(a)

        def at(depth, x=0.0, z=0.0):
            return (math.sin(a) * depth + math.cos(a) * x, -math.cos(a) * depth + math.sin(a) * x, z)

        slab([(-0.95, 3.85), (0.95, 3.85), (0.95, 6.3), (-0.95, 6.3)], [arch(0.62, 3.95, 5.95)], 0.2, green, at(0.98), (90, 0, turn), 0.012)
        slab([(-0.88, 6.78), (0.88, 6.78), (0.88, 8.94), (-0.88, 8.94)], [arch(0.5, 6.84, 7.36), [(-0.47, 7.73), (0.47, 7.73), (0.47, 8.67), (-0.47, 8.67)]], 0.16, white, at(0.92), (90, 0, turn), 0.012)
        slab([(-0.76, 9.34), (0.76, 9.34), (0.76, 10.75), (-0.76, 10.75)], [arch(0.55, 9.4, 10.6)], 0.15, saffron, at(0.8), (90, 0, turn), 0.012)
        card(0.94, 0.94, at(0.9, 0, 8.2), dial, (0, 0, turn))
        for angle, long, w, d in ((-55, 0.24, 0.022, 0.93), (60, 0.37, 0.014, 0.94)):
            slab([(-w, -0.05), (w, -0.05), (w, long), (-w, long)], [], 0.012, hand, at(d, 0, 8.2), (90, 0 + angle, turn))
        card(2.6, 0.37, at(1.382, 0, 3.64), picture("chowk", "chowk.png", 0.5, age=0.35, size=2.0), (0, 0, turn))
    rnd = random.Random(3)
    for _ in range(9):
        a, b = rnd.uniform(0, math.tau), rnd.uniform(0, math.tau)
        z = rnd.uniform(6.9, 8.6)
        p, q = (math.cos(a) * 1.15, math.sin(a) * 1.15, z), (math.cos(b) * 1.12, math.sin(b) * 1.12, z + rnd.uniform(-0.8, 0.5))
        mid = tuple((u + v) / 2 * 1.5 for u, v in zip(p[:2], q[:2])) + (min(p[2], q[2]) - 0.3,)
        if math.hypot(*mid[:2]) > 0.9:
            tube([p, mid, q], 0.011, wire)


def crest():
    """Kargil Chowk as it stands: the tower and a toto waiting at its foot on a worn piece of road."""
    toto()
    kit.group((0, 0, -26), (2.6, -2.2, 0.0), 1.12)
    tower()
    kit.ground()
    kit.daylight(9, turn=200)
    kit.camera(560, 760, (4, -20), 60)


# ---------------------------------------------------------------- home

def home():
    """The player's house near the chowk: faded plaster, a black water tank, washing on the roof, rods left for the next floor."""
    wall = worn("wall", "#6d9391", 6.0, 0.8, chip="#a78a70", chips=0.75, chip_metal=0.0, dirt=0.8, dust="#b7a488", vary=0.5, grain=0.6, streaks=1.0)
    trim = worn("trim", "#e4d9bf", 6.0, 0.75, chip="#a78a70", chips=0.6, chip_metal=0.0, dirt=0.7, streaks=0.7)
    slab_mat = worn("concrete", "#8f887c", 5.0, 0.9, chips=0, dirt=0.8, grain=0.8, streaks=0.8)
    door, iron = worn("door", "#1e6146", 2.5, 0.5, chips=0.9), worn("iron", "#3a2f2a", 1.5, 0.6, 0.5, chip="#7a4326", chips=1)
    dark, tank = plain("dark", "#0f1012", 0.6), rubber("tank", 1.5, "#1a1a1c", 0.4)
    brick = Nodes("brick")
    b = brick.add("ShaderNodeTexBrick", {"Vector": brick.add("ShaderNodeMapping", {"Vector": brick.pos, "Rotation": (math.radians(90), 0, 0)}).outputs["Vector"], "Color1": rgb("#8f3f26"), "Color2": rgb("#a8553a"), "Mortar": rgb("#a79b88"), "Scale": 4.5, "Mortar Size": 0.018})
    bricks = brick.done(Base_Color=b.outputs["Color"], Roughness=0.9, Normal=brick.bump(b.outputs["Fac"], -0.6, 0.02))

    box((5.2, 4.4, 0.35), (0, 0, 0.17), slab_mat, 0.03)
    box((4.8, 4.0, 3.0), (0, 0, 1.85), wall, 0.02)
    box((4.86, 4.06, 0.5), (0, 0, 0.6), worn("skirt", "#7b4a35", 5.0, 0.8, chip="#a78a70", chips=0.6, chip_metal=0.0, dirt=0.8, streaks=0.5), 0.01)
    box((5.3, 4.6, 0.16), (0, -0.05, 3.42), slab_mat, 0.02)
    for s in (-1, 1):
        box((0.12, 4.3, 0.62), (s * 2.42, 0, 3.8), trim, 0.015)
        box((5.0, 0.12, 0.62), (0, s * 2.1, 3.8), trim, 0.015)
    box((5.12, 0.22, 0.07), (0, -2.1, 4.14), slab_mat, 0.01)
    for i in range(8):
        slab(arc(0, 0, 0.17, 0, 360, 20), [arc(0, 0, 0.12, 0, 360, 20)], 0.05, slab_mat, (-1.9 + i * 0.543, -2.18, 3.8), (90, 0, 0), 0.006)
    # Door with a step and a shade above it.
    box((1.25, 0.06, 2.15), (-1.15, -2.0, 1.42), trim, 0.015)
    for s in (-1, 1):
        box((0.5, 0.06, 2.0), (-1.15 + s * 0.255, -2.03, 1.36), door, 0.012)
        for z in (0.85, 1.75):
            box((0.34, 0.04, 0.6), (-1.15 + s * 0.255, -2.055, z), door, 0.02)
        lathe([(0.03, -0.008), (0.045, 0), (0.03, 0.008)], kit.brass("ring", 0.3), (-1.15 + s * 0.07, -2.09, 1.35), (0, 90, 90), steps=24)
    box((1.6, 0.5, 0.17), (-1.15, -2.4, 0.09), slab_mat, 0.03)
    for x, w in ((-1.15, 1.6), (1.15, 1.7)):
        box((w, 0.6, 0.09), (x, -2.25, 2.72), slab_mat, 0.015, (6, 0, 0))
    # Window with bars and open shutters.
    box((1.35, 0.06, 1.25), (1.15, -2.0, 1.95), trim, 0.015)
    box((1.15, 0.05, 1.05), (1.15, -2.02, 1.95), dark, 0.002)
    for i in range(8):
        rod(0.015, (0.64 + i * 0.146, -2.06, 1.42), (0.64 + i * 0.146, -2.06, 2.48), iron, 10)
    for z in (1.7, 2.2):
        box((1.15, 0.015, 0.03), (1.15, -2.06, z), iron, 0.003)
    for s in (-1, 1):
        box((0.56, 0.045, 1.05), (1.15 + s * 0.84, -2.2, 1.95), door, 0.012, (0, 0, s * 52))
    # Unfinished brick on the roof, rods, tank and washing.
    box((1.7, 1.6, 1.5), (1.35, 1.1, 4.2), bricks, 0.01)
    box((1.9, 1.8, 0.1), (1.35, 1.1, 5.0), slab_mat, 0.015)
    rust = worn("rust", "#6b3a22", 1.0, 0.9, 0.3, chips=0)
    for x, y in ((-2.25, -1.95), (2.25, -1.95), (-2.25, 1.95)):
        box((0.26, 0.26, 0.5), (x, y, 4.3), slab_mat, 0.015)
        for dx in (-0.07, 0.07):
            for dy in (-0.07, 0.07):
                rod(0.013, (x + dx, y + dy, 4.5), (x + dx * 1.7, y + dy * 1.5, 5.15), rust, 8)
    r = 0.52
    prof = [(0, 0), (r, 0)] + [p for i in range(6) for p in ((r, 0.05 + i * 0.15), (r + 0.025, 0.08 + i * 0.15), (r + 0.025, 0.13 + i * 0.15), (r, 0.16 + i * 0.15))] + [(r, 0.98), (0.4, 1.1), (0.22, 1.16), (0.22, 1.22), (0, 1.24)]
    lathe(prof, tank, (1.35, 1.1, 5.05), steps=96)
    rod(0.012, (-2.2, -1.2, 5.0), (0.5, 0.6, 5.0), rust, 8)
    for x, y in ((-2.2, -1.2), (0.5, 0.6)):
        rod(0.03, (x, y, 3.5), (x, y, 5.08), rust, 12)
    for t, c, w, h in ((0.24, "#c33a2a", 0.75, 0.95), (0.55, "#e0a324", 0.55, 0.7), (0.82, "#efe9da", 0.6, 0.85)):
        card(w, h, (-2.2 + 2.7 * t, -1.2 + 1.8 * t, 5.0 - h / 2), kit.cloth(f"wash{t}", c, 0.8, 160), (0, 0, 33.7), 40, lambda u, v: (0, 0.05 * math.sin(u * 17 + v * 2) * (1 - v), 0))
    pot, leaf = worn("pot", "#a9552f", 0.6, 0.85, chips=0, grain=0.6), Nodes("leaf").done(Base_Color=rgb("#2f6b2a"), Roughness=0.5, Subsurface_Weight=0.1)
    rnd = random.Random(5)
    for x in (0.2, 2.15):
        lathe([(0, 0), (0.16, 0), (0.22, 0.32), (0.25, 0.33), (0.25, 0.39), (0.2, 0.39), (0.19, 0.33), (0, 0.33)], pot, (x, -2.45, 0.02), steps=48)
        for _ in range(150):
            a, up = rnd.uniform(0, math.tau), rnd.uniform(0.4, 1.0)
            d = rnd.uniform(0.02, 0.3) * math.sin(up * 2.8)
            card(0.075, 0.13, (x + math.cos(a) * d, -2.45 + math.sin(a) * d, up), leaf, (rnd.uniform(-70, 20), rnd.uniform(-50, 50), math.degrees(a)), 4, lambda u, v: ((0.5 - u) * 0.075 * (abs(2 * v - 0.8) ** 1.5), 0.01 * math.sin(v * 3), 0))
    kit.ground()
    kit.daylight(6, turn=200)
    kit.camera(256, 256, (17, -32), 70)


# ---------------------------------------------------------------- train

def train():
    """A white and red electric locomotive in the manner of the WAP-7, dusty from the line."""
    white = worn("white", "#e6e3da", 6.0, 0.4, chips=0.35, dirt=0.7, dust="#8b6e4c", vary=0.5, streaks=0.55)
    red = worn("red", "#b01c16", 6.0, 0.38, chips=0.4, dirt=0.7, dust="#6b4a34", vary=0.35, streaks=0.35)
    under, iron = worn("under", "#2c2926", 4.0, 0.8, 0.2, chips=0.2, dust="#7a5a3c", vary=0.8), steel("iron", 2.0, "#6d6b68", 0.45, 0.8)
    black, grey = rubber("black", 2.0, "#141416", 0.35), worn("grey", "#8d9092", 5.0, 0.5, chips=0.3, streaks=0.6)
    pane = Nodes("pane").done(Base_Color=rgb("#0d1418"), Roughness=0.06, Coat_Weight=1.0)
    lamp, bulb = glass("lamp", "#fff8e0"), plain("bulb", "#fff0c0", 0.2, 0, 6.0)
    # Side view of the cab front: the lower half leans out, the upper half leans back.
    y0, y1, w = -4.6, 4.5, 3.0
    body = [(y0 + 0.12, 1.15), (y0 - 0.08, 1.5), (y0 - 0.12, 2.25), (y0 + 0.62, 3.75), (y0 + 0.95, 3.98), (y1, 3.98), (y1, 1.15)]
    side_slab(body, w, white, bevel=0.07)
    band = [(y0 + 0.1, 1.13), (y0 - 0.105, 1.5), (y0 - 0.14, 2.05), (y0 - 0.14, 2.2), (y1 - 0.01, 2.2), (y1 - 0.01, 1.13)]
    side_slab(band, w + 0.03, red, bevel=0.06)
    side_slab([(y0 - 0.145, 2.02), (y0 - 0.15, 2.1), (y1 - 0.02, 2.1), (y1 - 0.02, 2.02)], w + 0.05, white, bevel=0.015)
    lean = -26.3
    for x in (-0.66, 0.66):
        box((1.2, 0.05, 0.92), (x, y0 + 0.215, 2.96), black, 0.02, (lean, 0, 0))
        box((1.08, 0.05, 0.8), (x, y0 + 0.2, 2.96), pane, 0.02, (lean, 0, 0))
        rod(0.012, (x, y0 - 0.02, 2.52), (x + 0.28, y0 + 0.28, 3.15), black, 8)
        # Lamps in pairs.
        box((0.62, 0.1, 0.3), (x * 1.42, y0 - 0.12, 1.82), black, 0.05, (3, 0, 0))
        for dx in (-0.14, 0.14):
            lathe([(0.12, -0.02), (0.13, 0), (0.11, 0.05), (0, 0.06)], iron, (x * 1.42 + dx, y0 - 0.18, 1.82), (-90, 0, 0), steps=48)
            lathe([(0, -0.035), (0.07, -0.025), (0.115, 0)], lamp, (x * 1.42 + dx, y0 - 0.18, 1.82), (-90, 0, 0), steps=48)
            lathe([(0, -0.01), (0.04, -0.005), (0.04, 0.02), (0, 0.02)], bulb, (x * 1.42 + dx, y0 - 0.16, 1.82), (-90, 0, 0), steps=24)
        # Buffers.
        rod(0.13, (x * 1.45, y0 + 0.1, 1.02), (x * 1.45, y0 - 0.38, 1.02), under, 32)
        lathe([(0, -0.03), (0.2, -0.02), (0.23, 0), (0.22, 0.05), (0, 0.06)], iron, (x * 1.45, y0 - 0.42, 1.02), (-90, 0, 0), steps=64)
    box((0.7, 0.08, 0.26), (0, y0 + 0.66, 3.77), black, 0.03, (lean, 0, 0))
    lathe([(0, -0.03), (0.09, -0.02), (0.11, 0.01)], bulb, (0, y0 + 0.6, 3.77), (-90 + lean, 0, 0), steps=32)
    box((2.9, 0.35, 0.36), (0, y0 + 0.12, 1.0), under, 0.03)
    slab([(-1.4, 0.32), (1.4, 0.32), (1.45, 0.82), (-1.45, 0.82)], [], 0.06, red, (0, y0 - 0.02, 0), (90, 0, 0), 0.01)
    for i in range(9):
        box((0.12, 0.02, 0.5), (-1.2 + i * 0.3, y0 - 0.056, 0.57), white if i % 2 else red, 0.003, (0, 24, 0))
    box((0.3, 0.5, 0.3), (0, y0 - 0.25, 0.98), iron, 0.06)
    for s in (-1, 1):
        tube([(s * 0.42, y0 - 0.06, 1.05), (s * 0.46, y0 - 0.3, 0.75), (s * 0.3, y0 - 0.34, 0.62)], 0.03, black)
        # Side windows, louvres, handrails.
        x = s * (w / 2 + 0.005)
        box((0.05, 0.62, 0.66), (x, y0 + 1.25, 2.9), black, 0.02)
        box((0.06, 0.5, 0.54), (x, y0 + 1.25, 2.9), pane, 0.02)
        box((0.045, 0.72, 1.9), (x, y0 + 2.1, 2.3), grey, 0.02)
        for yy in (y0 + 1.67, y0 + 2.53):
            rod(0.018, (x + s * 0.06, yy, 1.4), (x + s * 0.06, yy, 2.9), iron, 10)
        for k in range(4):
            yy = y0 + 3.35 + k * 1.45
            box((0.05, 1.2, 0.8), (x, yy, 3.1), under, 0.015)
            for j in range(9):
                box((0.05, 1.1, 0.03), (x + s * 0.02, yy, 2.78 + j * 0.08), grey, 0.006, (0, s * 35, 0))
    # Roof with its arm up.
    box((1.9, 6.4, 0.16), (0, 0.9, 4.02), grey, 0.05)
    pot = worn("insulator", "#6b2f1d", 0.4, 0.25, chips=0, coat=0.8)
    for x in (-0.5, 0.5):
        for y in (-2.0, -0.9):
            lathe([(0, 0)] + [p for i in range(4) for p in ((0.05, i * 0.07), (0.09, i * 0.07 + 0.025), (0.05, i * 0.07 + 0.05))] + [(0, 0.28)], pot, (x, y, 4.08), steps=32)
    arm = worn("arm", "#a3271c", 1.5, 0.5, 0.3)
    for y in (-2.0, -0.9):
        rod(0.04, (-0.6, y, 4.38), (0.6, y, 4.38), arm)
    for s in (-1, 1):
        rod(0.04, (s * 0.5, -2.0, 4.38), (s * 0.5, -0.9, 4.38), arm)
        rod(0.028, (s * 0.35, -0.95, 4.4), (s * 0.12, -2.3, 5.0), arm, 16)
        rod(0.022, (s * 0.12, -2.3, 5.0), (s * 0.42, -1.2, 5.62), arm, 16)
    for y in (-1.32, -1.08):
        tube([(-1.0, y, 5.45), (-0.75, y, 5.63), (0.75, y, 5.63), (1.0, y, 5.45)], 0.026, iron)
    # Bogies, rails and sleepers on ballast.
    for y in (-2.6, 2.6):
        for s in (-1, 1):
            box((0.12, 3.6, 0.34), (s * 1.12, y, 0.68), under, 0.05)
            for d in (-1.35, 0, 1.35):
                lathe([(0, 0.06), (0.5, 0.06), (0.54, 0.02), (0.56, -0.05), (0.5, -0.06), (0, -0.04)], iron, (s * 0.86, y + d, 0.56), (0, s * 90, 0), steps=64)
                box((0.2, 0.34, 0.3), (s * 1.2, y + d, 0.56), under, 0.04)
                for e in (-0.32, 0.32):
                    lathe([(0.05, 0)] + [p for i in range(5) for p in ((0.09, i * 0.055 + 0.01), (0.06, i * 0.055 + 0.04))], iron, (s * 1.2, y + d + e, 0.6), steps=24)
    for s in (-1, 1):
        box((0.07, 11.0, 0.14), (s * 0.84, 0, -0.07), iron, 0.02)
        box((0.15, 11.0, 0.03), (s * 0.84, 0, -0.14), iron, 0.01)
    sleeper = worn("sleeper", "#8e877b", 3.0, 0.9, chips=0, dirt=0.6)
    for i in range(17):
        box((2.6, 0.26, 0.16), (0, -5.2 + i * 0.65, -0.24), sleeper, 0.03)
    kit.ground(-0.32)
    kit.daylight(7, turn=200)
    kit.camera(320, 256, (13, -36), 60)
