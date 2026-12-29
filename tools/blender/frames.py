"""Frames and plates of the interface, seen straight from the front. The page cuts them in nine, so their corners never stretch.

One unit is 100 pixels. Every picture here is drawn for a border of the width given in its docstring.
"""
import math

import kit
from kit import box, brass, card, lathe, slab, wood, worn

PIXELS = 100


def _finish(w, h, power=1.0):
    """Straight view of a w by h picture, light from the upper left."""
    import bpy
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = round(w * PIXELS), round(h * PIXELS)
    data = bpy.data.cameras.new("camera")
    cam = bpy.data.objects.new("camera", data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    data.type, data.ortho_scale = "ORTHO", max(w, h)
    cam.location, cam.rotation_euler = (0, -20, 0), (math.radians(90), 0, 0)
    kit.daylight(3, "interior.exr", 0.7 * power, 0, 0)
    kit.light("AREA", (-5, -6, 7), (0, 0, 0), 1100 * power, 3, "#ffddb0")


def _screw(x, z, y, mat, dark, turn):
    lathe([(0, -0.035), (0.03, -0.032), (0.052, -0.018), (0.058, 0)], mat, (x, y, z), (-90, 0, 0), steps=40)
    box((0.085, 0.012, 0.014), (x, y - 0.035, z), dark, 0.002, (0, turn, 0))


def _rails(w, h, t, deep=0.16):
    """Four lengths of rosewood with mitred corners and an inlaid line of brass."""
    across, up = wood("across", "#5d3018", "#1d0d06", 2.6, "x"), wood("up", "#5d3018", "#1d0d06", 2.6, "y")
    line = brass("line", 1.6, "#a57c33", rough=0.3)
    a, b = w / 2, h / 2
    for s in (-1, 1):
        top = [(-a, b * s), (a, b * s), (a - t, (b - t) * s), (-a + t, (b - t) * s)]
        slab(top if s < 0 else top[::-1], [], deep, across, (0, 0, 0), (90, 0, 0), 0.022)
        side = [(a * s, -b), (a * s, b), ((a - t) * s, b - t), ((a - t) * s, -b + t)]
        slab(side if s > 0 else side[::-1], [], deep, up, (0, 0, 0), (90, 0, 0), 0.022)
    m = t * 0.72
    slab([(-a + m, -b + m), (a - m, -b + m), (a - m, b - m), (-a + m, b - m)], [[(-a + m + 0.035, -b + m + 0.035), (a - m - 0.035, -b + m + 0.035), (a - m - 0.035, b - m - 0.035), (-a + m + 0.035, b - m - 0.035)]], 0.02, line, (0, -deep / 2 - 0.002, 0), (90, 0, 0), 0.006)


def _corners(w, h, size, y, seed=3):
    """Cut brass at the four corners, each held by three screws."""
    metal, dark = brass("corner", 1.2, "#a27a34", rough=0.32), kit.plain("slot", "#1a1008", 0.8)
    a, b, s = w / 2 - 0.02, h / 2 - 0.02, size
    k = s * 0.36
    for sx in (-1, 1):
        for sz in (-1, 1):
            # A leaf shaped foot runs along each side.
            pts = [(0, 0), (s, 0), (s + 0.09, k * 0.5), (s, k), (k + 0.12, k), (k, k + 0.12), (k, s), (k * 0.5, s + 0.09), (0, s)]
            pts = [((a - x) * sx, (b - z) * sz) for x, z in pts]
            slab(pts if sx * sz > 0 else pts[::-1], [], 0.03, metal, (0, y, 0), (90, 0, 0), 0.008)
            for i, (x, z) in enumerate(((k * 0.5, k * 0.5), (s * 0.86, k * 0.5), (k * 0.5, s * 0.86))):
                _screw((a - x) * sx, (b - z) * sz, y - 0.014, metal, dark, seed * 37 * (i + 1) * (sx + 2 * sz))


def bezel():
    """The frame of the small map. 496 px, border 38 px."""
    w = 4.96
    _rails(w, w, 0.4)
    _corners(w, w, 0.72, -0.095)
    _finish(w, w)


def plaque():
    """The dark wooden board behind numbers and buttons. 480 x 200 px, border 36 px."""
    w, h = 4.8, 2.0
    box((w - 0.1, 0.06, h - 0.1), (0, 0.07, 0), wood("board", "#3c2011", "#1a0c06", 3.2, "x", 0.5, 0.1), 0.01)
    _rails(w, h, 0.24, 0.14)
    metal, dark = brass("screw", 0.5, "#a27a34"), kit.plain("slot", "#1a1008", 0.8)
    for sx in (-1, 1):
        for sz in (-1, 1):
            _screw((w / 2 - 0.13) * sx, (h / 2 - 0.13) * sz, -0.07, metal, dark, 40 * sx + 25 * sz)
    _finish(w, h)


def sign():
    """A yellow enamel station plate, chipped down to the iron at its holes. 480 x 200 px, border 34 px."""
    w, h = 4.8, 2.0
    face = worn("enamel", "#e0a81c", 4.0, 0.28, chip="#5a3a26", chips=0.12, dirt=0.35, dust="#a8781c", vary=0.35, grain=0.1, coat=0.6, chip_metal=0.2)
    line = worn("line", "#1c1a18", 3.0, 0.3, chips=0.1, coat=0.5)

    def rounded(x, z, r):
        return [(sx * (x - r) + r * math.cos(math.radians(a)), sz * (z - r) + r * math.sin(math.radians(a))) for sx, sz, start in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in range(start, start + 91, 15)]

    slab(rounded(w / 2 - 0.03, h / 2 - 0.03, 0.14), [], 0.09, face, (0, 0, 0), (90, 0, 0), 0.03)
    slab(rounded(w / 2 - 0.13, h / 2 - 0.13, 0.09), [rounded(w / 2 - 0.175, h / 2 - 0.175, 0.07)[::-1]], 0.006, line, (0, -0.047, 0), (90, 0, 0))
    rust = worn("rust", "#5b301c", 0.4, 0.95, 0.2, chips=0, dirt=0.2, vary=0.7)
    metal, dark = kit.steel("screw", 0.4, "#8f8b84", 0.4, 0.8), kit.plain("slot", "#1a1008", 0.8)
    from mathutils import Vector, noise
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = (w / 2 - 0.27) * sx, (h / 2 - 0.27) * sz
            lathe([(0, 0), (0.085, 0), (0.09, 0.004)], rust, (x, -0.047, z), (-90, 0, 0), steps=64, wobble=lambda a, _z, k=sx + 2 * sz: 0.35 * noise.noise(Vector((math.cos(a) * 2, math.sin(a) * 2, k * 3.0))))
            _screw(x, z, -0.05, metal, dark, 50 * sx - 20 * sz)
    _finish(w, h)


def placard():
    """Handmade paper in a rosewood frame. 760 x 960 px, border 52 px."""
    w, h = 7.6, 9.6
    n = kit.Nodes("paper")
    big, mid = n.noise(0.6, 8, 0.65), n.noise(5, 10, 0.75)
    fibre = n.noise(16, 4, 0.7, (1, 1, 0.22))
    sep = n.add("ShaderNodeSeparateXYZ", {0: n.pos})
    rim = n.math("MAXIMUM", n.ramp(n.math("ABSOLUTE", sep.outputs[0]), w / 2 - 1.5, w / 2 - 0.35), n.ramp(n.math("ABSOLUTE", sep.outputs[2]), h / 2 - 1.5, h / 2 - 0.35))
    old = n.math("ADD", n.ramp(big, 0.45, 0.75, 0, 0.3), n.math("MULTIPLY", rim, n.ramp(mid, 0.3, 0.7, 0.2, 0.75)))
    col = n.mix(n.math("MINIMUM", old, 1.0), kit.rgb("#f2dcae"), kit.rgb("#a97c40"))
    col = n.mix(n.ramp(n.noise(22, 3, 0.5, (1, 1, 0.35)), 0.7, 0.76, 0, 0.35), col, kit.rgb("#8c6a3e"))
    paper = n.done(Base_Color=col, Roughness=0.95, Normal=n.bump(n.math("ADD", mid, fibre), 0.3, 0.02))
    card(w - 0.3, h - 0.3, (0, 0.05, 0), paper)
    _rails(w, h, 0.4, 0.2)
    _corners(w, h, 0.95, -0.115)
    _finish(w, h)
