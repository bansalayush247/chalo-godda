"""House fronts of Godda, 16 bays by 8 storeys, photographed straight on into one sheet that all houses share.

Rows 0-3 are homes, 4-6 shops, 7 bare walls: plaster in bays 0-8, brick in 9-15. A bay is 3 m wide and 3.1 m high.
Three pictures come out: colours, the way each spot faces, and one that tells what takes the paint of the house (red),
how smooth a spot is (green) and what shines at night (blue).
"""
import math
import random

import bpy

import kit
from kit import Nodes, box, card, lathe, rgb, rod, tube

W, H, COLS, ROWS = 3.0, 3.1, 16, 8
PHOTOS = kit.TEXTURES.parent / "photos"
GRILLES = ["#d8d3c4", "#3f4a4d", "#6b2f22", "#2f5d50", "#8a8f90"]
WOODS = ["#5b3a22", "#2f5d50", "#3e6288", "#7a3426", "#8a7a5c", "#256a66", "#4a3324"]
METALS = ["#4a7f9f", "#6f8a62", "#96553c", "#8b9094", "#b08a3c", "#4d8482", "#5b6d9a", "#a34a3a"]
GOODS = ["#c9542f", "#e0b03a", "#4a8a5c", "#d8d2c0", "#3d6e9f", "#b23a5a", "#e6e1d2", "#7d4a86", "#2f7f8a", "#d97a34"]


class Photo(Nodes):
    """A material that takes its surface from photographs laid over the wall in metres."""

    def __init__(self, name, tint=0.0, gloss=0.1, lit=0.0):
        super().__init__(name)
        self.mat["tint"], self.mat["gloss"], self.mat["lit"] = tint, gloss, lit
        self.where = self.add("ShaderNodeNewGeometry").outputs["Position"]

    def photo(self, name, kind="Diffuse", size=2.0, shift=0.0, turn=0):
        path = next((PHOTOS / name).glob(f"{kind}.*"))
        spot = self.add("ShaderNodeMapping", {"Vector": self.where, "Scale": (1 / size, 1 / size, 1 / size), "Location": (shift, 0, shift * 0.7), "Rotation": (math.radians(90), math.radians(turn), 0)})
        n = self.add("ShaderNodeTexImage", {"Vector": spot.outputs["Vector"]})
        n.image = bpy.data.images.load(str(path), check_existing=True)
        if kind != "Diffuse":
            n.image.colorspace_settings.name = "Non-Color"
        return n.outputs["Color"]

    def grey(self, color):
        return self.add("ShaderNodeRGBToBW", {"Color": color}).outputs["Val"]

    def relief(self, name, size, strength=1.0, shift=0.0, turn=0):
        """Bumps from the brightness of the normal picture's slopes would be wrong, so its slopes are used as they are."""
        n = self.add("ShaderNodeSeparateColor", {"Color": self.photo(name, "nor_gl", size, shift, turn)})
        x = self.math("MULTIPLY", self.math("SUBTRACT", n.outputs["Red"], 0.5), 2 * strength)
        z = self.math("MULTIPLY", self.math("SUBTRACT", n.outputs["Green"], 0.5), 2 * strength)
        side = self.add("ShaderNodeCombineXYZ", {"X": x, "Y": 0.0, "Z": z}).outputs[0]
        total = self.add("ShaderNodeVectorMath", {0: self.add("ShaderNodeNewGeometry").outputs["Normal"], 1: side}, operation="ADD").outputs[0]
        return self.add("ShaderNodeVectorMath", {0: total}, operation="NORMALIZE").outputs[0]


def plaster():
    """Lime wash in white, for the game to tint, with rain streaks, damp at the foot and old repairs."""
    n = Photo("plaster", tint=1.0, gloss=0.08)
    fine, stain = n.photo("painted_plaster_wall", size=2.4), n.photo("white_plaster_02", size=5.3, shift=0.31)
    moss = n.photo("worn_mossy_plasterwall", size=6.0, shift=0.13)
    level = n.ramp(n.grey(fine), 0.42, 0.7, 0.72, 0.9)
    level = n.math("MULTIPLY", level, n.ramp(n.grey(stain), 0.22, 0.5, 0.72, 1.03))
    old = n.ramp(n.grey(moss), 0.05, 0.36, 0.78, 1.0)
    level = n.math("MULTIPLY", level, old)
    part = n.add("ShaderNodeSeparateXYZ", {"Vector": n.where}).outputs
    up = n.math("FRACT", n.math("DIVIDE", part["Z"], H))
    # Water runs down in thin dark lines from each floor slab.
    run = n.noise(1.0, 8, 0.62, (7.0, 1, 0.35), n.where)
    streak = n.math("MULTIPLY", n.ramp(run, 0.5, 0.72, 0, 0.42), n.ramp(up, 0.2, 1.0))
    foot = n.math("MULTIPLY", n.ramp(up, 0.16, 0.0), n.ramp(n.noise(2.2, 6, 0.6, None, n.where), 0.35, 0.65, 0, 0.22))
    col = n.mix(streak, n.add("ShaderNodeCombineColor", {"Red": level, "Green": level, "Blue": level}).outputs[0], rgb("#4b463c"))
    col = n.mix(foot, col, rgb("#8a7558"))
    return n.done(Base_Color=col, Roughness=0.9, Normal=n.relief("white_plaster_02", 2.4, 0.7))


def brick():
    n = Photo("brick", gloss=0.08)
    col = n.photo("red_brick_03", size=1.15)
    warm = n.mix(0.62, col, n.mix(1.0, n.add("ShaderNodeCombineColor", dict.fromkeys(("Red", "Green", "Blue"), n.ramp(n.grey(col), 0.02, 0.32, 0.35, 1.5))).outputs[0], rgb("#a8573a"), "MULTIPLY"))
    stain = n.ramp(n.noise(0.7, 8, 0.6, (1, 1, 0.5), n.where), 0.5, 0.75, 0, 0.5)
    return n.done(Base_Color=n.mix(stain, warm, rgb("#5a4a3a")), Roughness=0.9, Normal=n.relief("red_brick_03", 1.15, 1.4))


def concrete(name="concrete", shade=1.0):
    n = Photo(name, tint=0.0, gloss=0.1)
    col = n.mix(1.0, n.photo("dirty_concrete", size=2.2), rgb("#fff6e6", 1.5 * shade), "MULTIPLY")
    return n.done(Base_Color=col, Roughness=0.9, Normal=n.relief("dirty_concrete", 2.2))


def enamel(name, color, gloss=0.35, wear=0.5):
    """Oil paint on wood or iron, faded and chipped."""
    n = Photo(name, gloss=gloss)
    peel = n.ramp(n.grey(n.photo("wood_peeling_paint_weathered", size=1.7, turn=90)), 0.09, 0.16)
    fade = n.ramp(n.noise(3.0, 6, 0.6, None, n.where), 0.3, 0.7, 0, 0.35)
    col = n.mix(fade, rgb(color), n.mix(0.5, rgb(color), rgb("#cfc4ae")))
    return n.done(Base_Color=n.mix(n.math("MULTIPLY", peel, wear), col, rgb("#6a4a30")), Roughness=1 - gloss)


def rolled(name, color):
    """A rolling shutter: the photographed ribs, painted over by hand."""
    n = Photo(name, gloss=0.4)
    pic = n.photo("rusty_metal_shutter", size=1.9, shift=len(name) * 0.17)
    level = n.ramp(n.grey(pic), 0.05, 0.32, 0.25, 1.25)
    col = n.mix(1.0, rgb(color), n.add("ShaderNodeCombineColor", dict.fromkeys(("Red", "Green", "Blue"), level)).outputs[0], "MULTIPLY")
    rust = n.ramp(n.noise(1.6, 10, 0.72, (1, 1, 1.6), n.where), 0.58, 0.68, 0, 0.7)
    return n.done(Base_Color=n.mix(rust, col, rgb("#6b3d24")), Roughness=0.6, Metallic=0.0, Normal=n.relief("rusty_metal_shutter", 1.9, 1.5, len(name) * 0.17))


def flat(name, color, gloss=0.2, lit=0.0, wear=0.3):
    n = Photo(name, gloss=gloss, lit=lit)
    dull = n.ramp(n.noise(4.0, 6, 0.65, None, n.where), 0.35, 0.7, 0, wear)
    return n.done(Base_Color=n.mix(dull, rgb(color), rgb("#5d5040")), Roughness=1 - gloss)


def lettering(index):
    """One of the 24 painted boards."""
    n = Photo(f"sign{index}", gloss=0.3, lit=0.12)
    uv = n.add("ShaderNodeTexCoord").outputs["UV"]
    c, r = index % 4, index // 4
    spot = n.add("ShaderNodeMapping", {"Vector": uv, "Scale": (0.25, 1 / 6, 1), "Location": (c / 4, 1 - (r + 1) / 6, 0)}).outputs["Vector"]
    tex = n.add("ShaderNodeTexImage", {"Vector": spot})
    tex.image = bpy.data.images.load(str(kit.TEXTURES / "signs.png"), check_existing=True)
    sun = n.ramp(n.noise(1.2, 8, 0.65, None, n.where), 0.4, 0.75, 0, 0.45)
    return n.done(Base_Color=n.mix(sun, tex.outputs["Color"], rgb("#a89a80")), Roughness=0.6)


class Town:
    def __init__(self):
        self.r = random.Random(8141)
        self.wall, self.brick, self.slab = plaster(), brick(), concrete()
        self.known = {}
        self.dark = flat("room", "#14110e", 0.1)
        self.pane = [flat("pane", "#1b252b", 0.95, 0.0, 0.15), flat("pane lit", "#4d4638", 0.9, 1.0, 0.1)]
        self.iron = flat("iron", "#2e2c2a", 0.35)

    def one(self, options):
        return self.r.choice(options)

    def paint(self, color, gloss=0.35, wear=0.5):
        key = (color, gloss, wear)
        if key not in self.known:
            self.known[key] = enamel(f"enamel{len(self.known)}", color, gloss, wear)
        return self.known[key]

    def plain(self, color, gloss=0.2, lit=0.0):
        key = ("flat", color, gloss, lit)
        if key not in self.known:
            self.known[key] = flat(f"flat{len(self.known)}", color, gloss, lit)
        return self.known[key]

    def shutter(self, color):
        key = ("rolled", color)
        if key not in self.known:
            self.known[key] = rolled(f"rolled{'x' * len(self.known)}", color)
        return self.known[key]


def pane_wall(t, x, z, holes, mat):
    """The wall of one bay with real openings in it."""
    ring = [(x, z), (x + W, z), (x + W, z + H), (x, z + H)]
    cut = [[(x + a, z + c), (x + b, z + c), (x + b, z + d), (x + a, z + d)] for a, b, c, d in holes]
    kit.slab(ring, cut, 0.24, mat, (0, 0.12, 0), (90, 0, 0))


def window(t, x, z, a, b, c, d, style=None):
    """An opening from a to b and c to d with whatever people here put into it."""
    style = style or t.one(["bars", "bars", "slide", "leaves", "leaves", "rings", "louvre"])
    w, h, mx, mz = b - a, d - c, x + (a + b) / 2, z + (c + d) / 2
    frame, lit = t.paint(t.one(WOODS)), t.r.random() < 0.42
    f = 0.06
    for px in (a + f / 2, b - f / 2):
        box((f, 0.09, h), (x + px, 0.1, mz), frame, 0.006)
    for pz in (c + f / 2, d - f / 2):
        box((w, 0.09, f), (mx, 0.1, z + pz), frame, 0.006)
    box((w, 0.02, h), (mx, 0.24, mz), t.pane[lit], 0)
    if t.r.random() < 0.55:
        cloth, share = t.plain(t.one(["#b9603f", "#d8c9a0", "#7d9a8c", "#a34a5c", "#5d7597", "#c9a24a"]), 0.05, 0.75 if lit else 0), t.r.uniform(0.3, 1)
        card(w * share, h, (x + a + w * share / 2, 0.21, mz), cloth, cuts=40, shape=lambda u, v: (0, 0.012 * math.sin(u * share * w * 55), 0))
    if style == "slide":
        for i in range(2):
            box((0.035, 0.05, h), (x + a + w * (0.5 if i else 0.02), 0.13, mz), t.plain("#aeb3b5", 0.6), 0.004)
    if style == "leaves":
        half = w / 2 - 0.03
        for s in (0, 1):
            wide = t.r.uniform(0.2, 1.0) * half if t.r.random() < 0.6 else half
            cx = x + (a + f + wide / 2 if s == 0 else b - f - wide / 2)
            box((wide, 0.035, h - 0.1), (cx, 0.06, mz), frame, 0.004)
            for pz in (-0.25, 0.25):
                box((wide * 0.68, 0.02, h * 0.36), (cx, 0.038, mz + pz * (h - 0.1)), frame, 0.008)
    if style == "louvre":
        for i in range(int(h / 0.085)):
            box((w - 0.1, 0.05, 0.012), (mx, 0.12, z + c + 0.08 + i * 0.085), t.plain("#93a6a8", 0.85), 0.002, (35, 0, 0))
    grille = t.paint(t.one(GRILLES), 0.4, 0.35)
    if style in ("bars", "slide", "louvre"):
        for i in range(1, max(3, round(w / 0.115))):
            rod(0.008, (x + a + i * w / max(3, round(w / 0.115)), 0.02, z + c), (x + a + i * w / max(3, round(w / 0.115)), 0.02, z + d), grille, 8)
        for q in (0.0, 0.33, 0.67, 1.0):
            box((w, 0.008, 0.028), (mx, 0.012, z + c + 0.02 + (h - 0.04) * q), grille, 0.002)
    if style == "rings":
        n = max(2, round(w / 0.24))
        m = max(2, round(h / 0.24))
        for i in range(n):
            for j in range(m):
                p, q, r = x + a + (i + 0.5) * w / n, z + c + (j + 0.5) * h / m, min(w / n, h / m) * 0.48
                tube([(p + r * math.cos(k * math.tau / 12), 0.015, q + r * math.sin(k * math.tau / 12)) for k in range(12)], 0.007, grille, True)
    if t.r.random() < 0.8:
        box((w + 0.36, 0.5, 0.075), (mx, -0.23, z + d + 0.16), t.slab, 0.008, (5, 0, 0))
        box((w + 0.36, 0.03, 0.05), (mx, -0.475, z + d + 0.12), t.slab, 0.004)
    box((w + 0.16, 0.14, 0.05), (mx, -0.04, z + c - 0.03), t.slab, 0.008)


def door(t, x, z, a, b, d, balcony=False):
    frame, leaf = t.paint(t.one(WOODS)), t.paint(t.one(WOODS), 0.3, 0.7)
    w, mx = b - a, x + (a + b) / 2
    for px in (a + 0.04, b - 0.04):
        box((0.08, 0.1, d), (x + px, 0.09, z + d / 2), frame, 0.008)
    box((w, 0.1, 0.08), (mx, 0.09, z + d - 0.04), frame, 0.008)
    if w > 1.0 and t.r.random() < 0.4:
        # A folding gate of flat iron with the dark passage behind.
        box((w - 0.16, 0.02, d - 0.1), (mx, 0.24, z + d / 2), t.dark, 0)
        iron = t.paint(t.one(["#6a6f70", "#7a3b2c", "#2f5d50"]), 0.3, 0.5)
        n = round(w / 0.13)
        for i in range(n + 1):
            box((0.018, 0.02, d - 0.12), (x + a + 0.08 + i * (w - 0.16) / n, 0.07, z + d / 2), iron, 0.002)
        for i in range(n):
            for j in range(6):
                p, q = x + a + 0.08 + i * (w - 0.16) / n, z + 0.1 + j * (d - 0.2) / 6
                rod(0.006, (p, 0.06, q), (p + (w - 0.16) / n, 0.06, q + (d - 0.2) / 6), iron, 6)
                rod(0.006, (p, 0.055, q + (d - 0.2) / 6), (p + (w - 0.16) / n, 0.055, q), iron, 6)
    else:
        n = 2 if w > 0.85 else 1
        for i in range(n):
            wide = (w - 0.16) / n
            cx = x + a + 0.08 + wide * (i + 0.5)
            box((wide - 0.012, 0.04, d - 0.1), (cx, 0.12, z + d / 2 - 0.03), leaf, 0.004)
            for q, tall in ((0.18, 0.24), (0.5, 0.26), (0.81, 0.22)):
                box((wide * 0.68, 0.03, d * tall), (cx, 0.092, z + d * q), leaf, 0.012)
        rod(0.012, (mx + 0.05, 0.06, z + 0.95), (mx + 0.05, 0.06, z + 1.1), t.plain("#b99a4a", 0.7), 8)
        box((0.34, 0.02, 0.03), (mx, 0.07, z + 1.22), t.iron, 0.004)
    if not balcony:
        box((w + 0.5, 0.55, 0.08), (mx, -0.25, z + d + 0.14), t.slab, 0.008, (5, 0, 0))


def railing(t, x, z):
    style, iron = t.r.randrange(4), t.paint(t.one(GRILLES + ["#a8323a", "#3f6f9a"]), 0.4, 0.3)
    box((W, 0.9, 0.12), (x + W / 2, -0.4, z + 0.03), t.slab, 0.01)
    if style == 0:
        box((W, 0.1, 0.1), (x + W / 2, -0.8, z + 0.95), t.wall, 0.01)
        for i in range(14):
            lathe([(0.03, 0), (0.05, 0.05), (0.03, 0.12), (0.065, 0.3), (0.05, 0.5), (0.03, 0.62), (0.05, 0.72), (0.03, 0.8)], t.wall, (x + (i + 0.5) * W / 14, -0.8, z + 0.1), steps=14)
    elif style == 1:
        box((W, 0.09, 0.86), (x + W / 2, -0.8, z + 0.5), t.wall, 0.01)
        for i in range(5):
            box((0.38, 0.03, 0.5), (x + (i + 0.5) * W / 5, -0.85, z + 0.5), t.slab, 0.02)
    else:
        for q in (0.14, 0.52, 0.95) if style == 2 else (0.14, 0.95):
            box((W, 0.03, 0.03), (x + W / 2, -0.8, z + q), iron, 0.004)
        for i in range(25):
            rod(0.007, (x + i * W / 25, -0.8, z + 0.12), (x + i * W / 25, -0.8, z + 0.95), iron, 8)
        if style == 3:
            for i in range(6):
                tube([(x + (i + 0.5) * W / 6 + 0.13 * math.cos(k * math.tau / 10), -0.815, z + 0.54 + 0.13 * math.sin(k * math.tau / 10)) for k in range(10)], 0.009, iron, True)


def washing(t, x, z, y=-0.86):
    at = t.r.uniform(0.15, 0.6)
    for _ in range(t.r.randint(2, 4)):
        w, h = t.r.uniform(0.28, 0.75), t.r.uniform(0.35, 0.85)
        if at + w > W - 0.1:
            break
        card(w, h, (x + at + w / 2, y, z - h / 2), t.plain(t.one(GOODS + ["#ece7da", "#8fb0c4"]), 0.03), cuts=24, shape=lambda u, v: (0, 0.02 * math.sin(u * w * 38) * (1.1 - v), 0.03 * math.sin(u * 3.1)))
        at += w + t.r.uniform(0.03, 0.2)


def extras(t, x, z):
    """Pipes, wires, a meter, a cooler: what gets fixed to a wall over the years."""
    k = t.r.random()
    if k < 0.32:
        px = x + t.one([0.14, W - 0.14])
        rod(0.045, (px, -0.05, z), (px, -0.05, z + H), t.plain(t.one(["#8f9496", "#5a4a40", "#b9b4a6"]), 0.35), 16)
        for q in (0.4, 1.9):
            box((0.13, 0.03, 0.03), (px, -0.09, z + q), t.iron, 0.004)
        lathe([(0.045, 0), (0.06, 0.01), (0.06, 0.09), (0.045, 0.1)], t.plain("#8f9496", 0.35), (px, -0.05, z + 1.3), steps=16)
    if 0.2 < k < 0.55:
        pts = [(x, -0.03, z + H - 0.42)] + [(x + i * W / 5, -0.03, z + H - 0.42 - 0.07 * math.sin(i * math.pi / 5) - t.r.uniform(0, 0.03)) for i in range(1, 5)] + [(x + W, -0.03, z + H - 0.42)]
        tube(pts, 0.008, t.plain("#1c1b1a", 0.2))
    if k > 0.86:
        px, pz = x + t.one([0.45, W - 0.45]), z + 0.52
        case = t.plain("#d9d6cb", 0.4)
        box((0.78, 0.3, 0.52), (px, -0.17, pz), case, 0.02)
        for i in range(15):
            box((0.44, 0.012, 0.012), (px - 0.1, -0.33, pz - 0.2 + i * 0.029), t.plain("#8f8d85", 0.3), 0.002)
        rod(0.02, (px + 0.3, -0.05, pz + 0.2), (px + 0.3, -0.05, pz + 1.1), t.plain("#e4e0d4", 0.3), 10)
    if 0.62 < k < 0.72:
        px = x + t.one([0.3, W - 0.3])
        box((0.24, 0.1, 0.32), (px, -0.05, z + 1.65), t.plain("#6f7a7d", 0.4), 0.01)
        box((0.13, 0.012, 0.09), (px, -0.105, z + 1.71), t.pane[0], 0.002)
        tube([(px, -0.03, z + 1.8), (px + 0.03, -0.03, z + 2.3), (px - 0.02, -0.03, z + H)], 0.009, t.plain("#1c1b1a", 0.2))


def home(t, x, z):
    kind = t.r.random()
    band = t.r.random() < 0.5
    if kind < 0.3:
        holes = [(0.85, 2.15, 0.95, 2.25)]
    elif kind < 0.48:
        holes = [(0.5, 2.5, 0.95, 2.2)]
    elif kind < 0.6:
        holes = [(0.35, 1.15, 0.95, 2.2), (1.85, 2.65, 0.95, 2.2)]
    elif kind < 0.72:
        holes = [(0.95, 2.05, 0.06, 2.15)]
    elif kind < 0.88:
        holes = [(0.5, 1.35, 0.14, 2.2), (1.75, 2.6, 0.95, 2.2)]
    else:
        holes = [(1.1, 1.9, 1.75, 2.2)]
    pane_wall(t, x, z, holes, t.wall)
    for h in holes:
        if h[2] < 0.2:
            door(t, x, z, h[0], h[1], h[3], kind >= 0.72)
        else:
            window(t, x, z, *h)
    if 0.72 <= kind < 0.88:
        railing(t, x, z)
        if t.r.random() < 0.6:
            washing(t, x, z + 0.97)
    elif t.r.random() < 0.6:
        extras(t, x, z)
    if band:
        box((W, 0.1, 0.13), (x + W / 2, -0.04, z + H - 0.065), t.wall, 0.006)


def shelves(t, x, z, a, b, top):
    """An open shop seen from the street: goods on boards, sacks and jars in front, a bulb inside."""
    w = b - a
    box((w, 0.02, top), (x + (a + b) / 2, 1.0, z + top / 2), t.plain("#6d5a40", 0.1, 0.5), 0)
    kind = t.r.randrange(4)
    rows = 5
    for j in range(rows):
        q = z + 0.75 + j * (top - 0.95) / rows
        box((w, 0.3, 0.025), (x + (a + b) / 2, 0.82, q), t.plain("#8a6a44", 0.2, 0.3), 0.002)
        at = a + 0.05
        while at < b - 0.1:
            if kind == 0:
                s = t.r.uniform(0.08, 0.16)
                lathe([(0, 0), (s * 0.45, 0), (s * 0.45, s * 1.5), (s * 0.3, s * 1.7), (0, s * 1.7)], t.plain(t.one(GOODS), 0.6, 0.45), (x + at + s / 2, 0.76, q + 0.012), steps=14)
            elif kind == 1:
                s = t.r.uniform(0.2, 0.34)
                for k in range(t.r.randint(3, 6)):
                    box((s * 0.95, 0.2, 0.034), (x + at + s / 2, 0.76, q + 0.03 + k * 0.036), t.plain(t.one(GOODS), 0.05, 0.4), 0.012)
            else:
                s = t.r.uniform(0.07, 0.2)
                box((s * 0.94, 0.18, t.r.uniform(0.12, 0.26)), (x + at + s / 2, 0.76, q + 0.1), t.plain(t.one(GOODS), 0.35, 0.45), 0.004)
            at += s + 0.008
    if kind == 3:
        for i in range(9):
            card(0.24, t.r.uniform(0.4, 0.8), (x + a + 0.2 + i * (w - 0.4) / 8, 0.12, z + top - 0.35), t.plain(t.one(GOODS), 0.1, 0.25), cuts=8, shape=lambda u, v: (0, 0.015 * math.sin(u * 14), 0))
    else:
        for i in range(12):
            for j in range(t.r.randint(3, 7)):
                box((0.075, 0.012, 0.1), (x + a + 0.15 + i * (w - 0.3) / 11, 0.1, z + top - 0.12 - j * 0.105), t.plain(t.one(GOODS), 0.7, 0.2), 0.006)
    front = t.paint(t.one(WOODS), 0.3, 0.6)
    box((w * 0.72, 0.4, 0.85), (x + a + w * 0.38, 0.3, z + 0.43), front, 0.01)
    box((w * 0.72 + 0.04, 0.46, 0.03), (x + a + w * 0.38, 0.29, z + 0.87), t.plain("#a9a498", 0.6, 0.2), 0.004)
    for i in range(5):
        lathe([(0, 0), (0.07, 0), (0.075, 0.02), (0.075, 0.17), (0.055, 0.2), (0.06, 0.24), (0, 0.24)], t.plain(t.one(GOODS), 0.85, 0.25), (x + a + 0.18 + i * 0.2, 0.2, z + 0.885), steps=18)
    for i in range(t.r.randint(0, 3)):
        lathe([(0, 0), (0.2, 0), (0.26, 0.12), (0.25, 0.42), (0.21, 0.5), (0.24, 0.53), (0.2, 0.5), (0.15, 0.47), (0, 0.5)], t.plain(t.one(["#cdbd97", "#e2ddcd", "#b99f6a"]), 0.05), (x + b - 0.32 - i * 0.44, -0.05, z), steps=24, wobble=lambda a, q: 0.04 * math.sin(a * 5 + q * 8))
    lathe([(0, 0), (0.03, 0.02), (0.045, 0.06), (0.03, 0.1), (0, 0.12)], t.plain("#fff1cf", 0.5, 1.0), (x + (a + b) / 2, 0.35, z + top - 0.45), steps=16)


def shop(t, x, z, index):
    a, b, top = 0.14, 2.86, 2.32
    pane_wall(t, x, z, [(a, b, 0.0, top)], t.wall)
    k = t.r.random()
    if k < 0.5:
        color = t.one(METALS)
        box((b - a, 0.03, top), (x + W / 2, 0.1, z + top / 2), t.shutter(color), 0)
        box((b - a, 0.06, 0.09), (x + W / 2, 0.07, z + 0.045), t.paint(color, 0.4, 0.6), 0.006)
        for px in (-0.55, 0.55):
            box((0.12, 0.05, 0.05), (x + W / 2 + px, 0.02, z + 0.09), t.iron, 0.006)
    else:
        shelves(t, x, z, a, b, top)
        lathe([(0, 0), (0.1, 0), (0.1, b - a), (0, b - a)], t.shutter(t.one(METALS)), (x + a, 0.0, z + top - 0.1), (0, 90, 0), steps=24)
    for px in (a - 0.02, b + 0.02):
        box((0.06, 0.08, top), (x + px, 0.03, z + top / 2), t.iron, 0.004)
    card(W - 0.12, 0.62, (x + W / 2, -0.12, z + 2.74), lettering(index % 24))
    box((W - 0.08, 0.1, 0.66), (x + W / 2, -0.06, z + 2.74), t.paint("#54483a", 0.2, 0.4), 0.006)
    if k > 0.78:
        cloth = t.plain(t.one(["#3f6fa3", "#b8653a", "#c9b98d", "#3f7a55"]), 0.1)
        card(W - 0.1, 0.5, (x + W / 2, -0.5, z + 2.3), cloth, (-58, 0, 0), 30, lambda u, v: (0, 0, 0.03 * math.sin(u * 40) * (1 - v)))


def bare(t, x, z, col):
    pane_wall(t, x, z, [], t.brick if col > 8 else t.wall)
    if col > 8 and col % 2:
        box((W, 0.03, 0.22), (x + W / 2, -0.005, z + H - 0.11), t.slab, 0.004)


def build():
    t = Town()
    for row in range(ROWS):
        for col in range(COLS):
            x, z = col * W, (ROWS - 1 - row) * H
            if row < 4:
                home(t, x, z)
            elif row < 7:
                shop(t, x, z, (row - 4) * COLS + col)
            else:
                bare(t, x, z, col)
    for x in (-0.6, COLS * W + 0.6):
        box((1.2, 0.24, ROWS * H), (x, 0.12, ROWS * H / 2), t.wall, 0)


def view(width):
    scene = bpy.context.scene
    data = bpy.data.cameras.new("camera")
    data.type, data.ortho_scale, data.clip_end = "ORTHO", COLS * W, 100
    cam = bpy.data.objects.new("camera", data)
    bpy.context.collection.objects.link(cam)
    cam.location, cam.rotation_euler = (COLS * W / 2, -40, ROWS * H / 2), (math.radians(90), 0, 0)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = width, width // 2
    # The bays are a little higher than wide, the sheet is not.
    scene.render.pixel_aspect_x, scene.render.pixel_aspect_y = 1, H / W
    world = bpy.data.worlds.new("overcast")
    scene.world = world
    world.use_nodes = True
    n = world.node_tree
    up = n.nodes.new("ShaderNodeSeparateXYZ")
    n.links.new(n.nodes.new("ShaderNodeTexCoord").outputs["Generated"], up.inputs[0])
    ramp = n.nodes.new("ShaderNodeMapRange")
    for k, v in zip(("From Min", "From Max", "To Min", "To Max"), (-1, 1, 0.6, 1.4)):
        ramp.inputs[k].default_value = v
    n.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1)
    n.links.new(up.outputs["Z"], ramp.inputs["Value"])
    n.links.new(ramp.outputs["Result"], n.nodes["Background"].inputs["Strength"])


def plainly(kind):
    """Makes every material show one of its facts instead of its looks."""
    for m in bpy.data.materials:
        if not m.use_nodes or "tint" not in m:
            continue
        tree, bsdf = m.node_tree, m.node_tree.nodes["Principled BSDF"]
        glow = tree.nodes.new("ShaderNodeEmission")
        if kind == "facts":
            glow.inputs["Color"].default_value = (m["tint"], m["gloss"], m["lit"], 1)
        else:
            link = bsdf.inputs["Normal"].links
            source = link[0].from_socket if link else tree.nodes.new("ShaderNodeNewGeometry").outputs["Normal"]
            part, join = tree.nodes.new("ShaderNodeSeparateXYZ"), tree.nodes.new("ShaderNodeCombineColor")
            tree.links.new(source, part.inputs[0])
            for axis, color, sign in (("X", "Red", 0.5), ("Z", "Green", 0.5), ("Y", "Blue", -0.5)):
                k = tree.nodes.new("ShaderNodeMath")
                k.operation = "MULTIPLY_ADD"
                k.inputs[1].default_value, k.inputs[2].default_value = sign, 0.5
                tree.links.new(part.outputs[axis], k.inputs[0])
                tree.links.new(k.outputs[0], join.inputs[color])
            tree.links.new(join.outputs[0], glow.inputs["Color"])
        out = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL")
        tree.links.new(glow.outputs[0], out.inputs["Surface"])


def shoot(path, samples, raw=False, quality=86):
    scene = bpy.context.scene
    scene.view_settings.view_transform = "Raw" if raw else "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    scene.render.film_transparent = False
    scene.cycles.samples, scene.cycles.use_denoising = samples, not raw
    scene.cycles.max_bounces = 0 if raw else 4
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.quality = quality
    scene.render.filepath = str(path)
    try:
        bpy.ops.render.render(write_still=True)
    except RuntimeError:
        scene.cycles.device = "CPU"
        bpy.ops.render.render(write_still=True)


def make(out, width=4096, samples=96):
    kit.reset()
    build()
    view(width)
    shoot(out / "walls.jpg", samples)
    plainly("facts")
    bpy.context.scene.render.resolution_percentage = 50
    shoot(out / "walls-facts.jpg", 8, True, 92)
    plainly("slopes")
    shoot(out / "walls-slopes.jpg", 8, True, 90)
